/**
 * `hosting.json`: the slot registry and the invites (docs/design/family-hosting.md, sections 2 and 7).
 *
 * An invite is persistent (it survives restarts, unlike the host's 5-minute pairing session, because the guest is
 * somewhere else), single use, valid for 24 hours, and stored only as the SHA-256 of its 32-byte secret. Each invite
 * has its own fresh `slotId` (8 random bytes), which `trikey/key3-hosted/v1` mixes into the slot's key 3. The first
 * phone that shows the right secret (`hosted.prepare`) binds the invite: nobody else can finish that pairing. Wrong
 * answers count, and burn the invite after `INVITE_MAX_FAILURES`.
 *
 * Absent file: no guests, which is every guardian before family hosting.
 *
 * **Public test mode** (docs/design/public-test-guardian.md): the guardian also has one published invite secret,
 * reusable, which opens a slot per phone. `openPublic` makes that phone's slot at its `hosted.prepare` (bound to it from
 * the start, under a random secret hash nobody knows), and `check` with the public secret finds the sender's own open
 * slot. Capped by the number of wallets and the number of new slots per hour; never on mainnet (config.ts).
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { hex } from '@scure/base';
import { secureRandomBytes } from '@trikey/core/random';
import { generatePairingSecret } from '@trikey/protocol';
import { Mutex, readJsonFile, writeFileAtomic } from '../files.js';
import {
  INVITE_MAX_FAILURES,
  INVITE_TTL_MS,
  MAX_HOSTED_WALLETS,
  MAX_PENDING_INVITES,
  type HostingFile,
  type SlotRecord,
} from './types.js';

/** After an invite is used or runs out, strangers' requests for it still get an answer this long. */
export const INVITE_ANSWER_WINDOW_MS = 10 * 60_000;

const digest = (s: string) => createHash('sha256').update(s, 'utf8').digest();

export type InviteCheck =
  | { ok: true; slot: SlotRecord }
  | { ok: false; reason: 'no_invite' | 'expired' | 'used' | 'claimed' | 'wrong_secret' };

export type CreateInviteOutcome = { ok: true; slot: SlotRecord; secret: string } | { ok: false; code: 'invalid' | 'too_many_invites' | 'too_many_wallets'; message: string };

/** Public test mode's settings (config.ts, `publicTest`). */
export interface PublicInviteSettings {
  /** The published invite secret: 32 bytes, base64url, as in an invite link. */
  secret: string;
  /** Hosted wallets at most, active, leaving and invited together. */
  maxWallets: number;
  /** New public slots per hour at most. */
  newPerHour: number;
}

export type PublicSlotOutcome = { ok: true; slot: SlotRecord } | { ok: false; code: 'too_many_wallets' | 'too_many_new'; message: string };

/** An unpaired public slot is forgotten this long after it ran out, so the file does not grow with every visitor. */
export const PUBLIC_SLOT_FORGET_MS = 7 * 86_400_000;

export class HostingRegistry {
  private file: HostingFile = { version: 1, slots: [] };
  readonly mutex = new Mutex();
  private readonly publicHash?: Buffer;

  constructor(
    private readonly path: string,
    readonly publicInvite?: PublicInviteSettings,
  ) {
    if (publicInvite) this.publicHash = digest(publicInvite.secret);
  }

  /** Hosted wallets at most: public test mode's cap, else the family cap (decision 6). */
  get maxWallets(): number {
    return this.publicInvite?.maxWallets ?? MAX_HOSTED_WALLETS;
  }

  /** Whether `secret` is the published invite (constant time). Always false outside public test mode. */
  isPublicSecret(secret: string): boolean {
    if (!this.publicHash) return false;
    const want = digest(String(secret));
    return timingSafeEqual(this.publicHash, want);
  }

  /** The sender's own open public slot, if it has one. */
  private publicSlotOf(sender: string, now: number): SlotRecord | undefined {
    return this.file.slots.find(
      (s) => s.state === 'invited' && s.invite?.public && s.invite.boundTo === sender && s.invite.expiresAt > now && s.invite.failures < INVITE_MAX_FAILURES,
    );
  }

  /**
   * Public test mode, at `hosted.prepare` with the published secret: the sender's open slot, or a new one bound to it.
   * Call it holding `mutex` (the handler does). Refused past the wallet cap or the hourly limit for new slots.
   */
  async openPublic(sender: string, now: number): Promise<PublicSlotOutcome> {
    const settings = this.publicInvite;
    if (!settings) throw new Error('not in public test mode');
    await this.expire(now);
    const mine = this.publicSlotOf(sender, now);
    if (mine) return { ok: true, slot: mine };
    if (this.live().length + this.pending(now).length >= settings.maxWallets)
      return { ok: false, code: 'too_many_wallets', message: 'This test guardian hosts as many wallets as it can. Try again later.' };
    const recent = this.file.slots.filter((s) => s.invite?.public && s.createdAt > now - 3_600_000).length;
    if (recent >= settings.newPerHour)
      return { ok: false, code: 'too_many_new', message: 'This test guardian has taken many new testers in the last hour. Try again in an hour.' };
    let slotId: string;
    do slotId = hex.encode(secureRandomBytes(8));
    while (this.slot(slotId));
    const slot: SlotRecord = {
      slotId,
      name: `Tester ${sender.slice(0, 8)}`,
      state: 'invited',
      createdAt: now,
      invite: {
        id: hex.encode(secureRandomBytes(8)),
        // A secret nobody knows: this slot is reached only through the public secret and `boundTo` (`check`).
        secretHash: digest(generatePairingSecret()).toString('hex'),
        expiresAt: now + INVITE_TTL_MS,
        failures: 0,
        boundTo: sender,
        public: true,
      },
    };
    await this.update((f) => void f.slots.push(slot));
    return { ok: true, slot };
  }

  async load(): Promise<void> {
    const raw = (await readJsonFile(this.path)) as HostingFile | undefined;
    if (raw === undefined) return;
    if (!raw || raw.version !== 1 || !Array.isArray(raw.slots)) throw new Error('unsupported hosting.json');
    this.file = raw;
  }

  get slots(): readonly SlotRecord[] {
    return this.file.slots;
  }

  slot(slotId: string): SlotRecord | undefined {
    return this.file.slots.find((s) => s.slotId === slotId);
  }

  /** Changes the file (a copy) and writes it atomically before the change is visible. */
  async update<T>(fn: (f: HostingFile) => T): Promise<T> {
    const next = JSON.parse(JSON.stringify(this.file)) as HostingFile;
    const out = fn(next);
    await writeFileAtomic(this.path, JSON.stringify(next, null, 2));
    this.file = next;
    return out;
  }

  /** Invites that can still be accepted at `now`. */
  pending(now: number): SlotRecord[] {
    return this.file.slots.filter((s) => s.state === 'invited' && s.invite && s.invite.expiresAt > now && s.invite.failures < INVITE_MAX_FAILURES);
  }

  /** Slots that hold (or are about to hold) a guest wallet. */
  live(): SlotRecord[] {
    return this.file.slots.filter((s) => s.state === 'active' || s.state === 'leaving');
  }

  /**
   * Whether strangers' `hosted.prepare` / `hosted.pair` deserve an answer: some invite can still be accepted, or one
   * was used or ran out less than `INVITE_ANSWER_WINDOW_MS` ago (so a second phone hears "already used" rather than
   * nothing, as for the host's pairing codes). Otherwise they are dropped like any stranger's request.
   */
  answering(now: number): boolean {
    // Public test mode: the published invite is always open, so a tester always hears why a request failed.
    if (this.publicInvite) return true;
    if (this.pending(now).length > 0) return true;
    return this.file.slots.some((s) => s.invite && now < Math.max(s.invite.expiresAt <= now ? s.invite.expiresAt : 0, s.acceptedAt ?? 0) + INVITE_ANSWER_WINDOW_MS);
  }

  /** A new invite: a fresh slot id and a 32-byte secret (returned once, stored as its hash). */
  async createInvite(name: unknown, now: number): Promise<CreateInviteOutcome> {
    const n = typeof name === 'string' ? name.trim() : '';
    if (!n || n.length > 64) return { ok: false, code: 'invalid', message: 'Give the invite a name of 1 to 64 characters (only you see it).' };
    return this.mutex.run(async (): Promise<CreateInviteOutcome> => {
      await this.expire(now);
      // The owner's own invites; public test slots (one per tester) do not use up these four.
      if (this.pending(now).filter((s) => !s.invite?.public).length >= MAX_PENDING_INVITES)
        return { ok: false, code: 'too_many_invites', message: `At most ${MAX_PENDING_INVITES} invites can wait at once. Cancel one first.` };
      if (this.live().length + this.pending(now).length >= this.maxWallets)
        return { ok: false, code: 'too_many_wallets', message: `This guardian hosts at most ${this.maxWallets} wallets.` };
      const secret = generatePairingSecret();
      let slotId: string;
      do slotId = hex.encode(secureRandomBytes(8));
      while (this.slot(slotId));
      const slot: SlotRecord = {
        slotId,
        name: n,
        state: 'invited',
        createdAt: now,
        invite: { id: hex.encode(secureRandomBytes(8)), secretHash: digest(secret).toString('hex'), expiresAt: now + INVITE_TTL_MS, failures: 0 },
      };
      await this.update((f) => void f.slots.push(slot));
      return { ok: true, slot, secret };
    });
  }

  /** Cancels an invite that was not accepted (by invite id or slot id). */
  async cancelInvite(id: string): Promise<SlotRecord | undefined> {
    return this.mutex.run(async () => {
      const s = this.file.slots.find((x) => x.state === 'invited' && (x.invite?.id === id || x.slotId === id));
      if (!s) return undefined;
      return this.update((f) => {
        const t = f.slots.find((x) => x.slotId === s.slotId)!;
        t.state = 'cancelled';
        t.removedAt = undefined;
        if (t.invite) t.invite.entropy = undefined;
        return t;
      });
    });
  }

  /**
   * Marks invites past their time (or burned by failures) as expired, and forgets public slots that never paired a week
   * after that. Writes only when something changed.
   */
  async expire(now: number): Promise<void> {
    const runOut = (s: SlotRecord) => s.state === 'invited' && !!s.invite && (s.invite.expiresAt <= now || s.invite.failures >= INVITE_MAX_FAILURES);
    const forget = (s: SlotRecord) => s.state === 'expired' && !!s.invite?.public && s.createdAt + INVITE_TTL_MS + PUBLIC_SLOT_FORGET_MS <= now;
    if (!this.file.slots.some((s) => runOut(s) || forget(s))) return;
    await this.update((f) => {
      for (const s of f.slots)
        if (runOut(s)) {
          s.state = 'expired';
          s.invite!.entropy = undefined;
        }
      f.slots = f.slots.filter((s) => !forget(s));
    });
  }

  /**
   * Checks an invite secret (constant time against every stored hash) for `sender`, without using it up or binding it
   * (`bind` does). A wrong secret matches no invite, so it cannot be counted against one; strangers' refused requests
   * are bounded upstream (the answer window and the relays' own limits).
   */
  check(secret: string, sender: string, now: number): InviteCheck {
    // Public test mode: the published secret reaches only the sender's own open slot (made by `openPublic`).
    if (this.isPublicSecret(secret)) {
      const mine = this.publicSlotOf(sender, now);
      return mine ? { ok: true, slot: mine } : { ok: false, reason: 'no_invite' };
    }
    const want = digest(String(secret));
    for (const s of this.file.slots) {
      if (!s.invite) continue;
      const have = Buffer.from(s.invite.secretHash, 'hex');
      if (have.length !== want.length || !timingSafeEqual(have, want)) continue;
      if (s.state !== 'invited') return { ok: false, reason: s.state === 'active' || s.state === 'leaving' || s.state === 'ended' || s.state === 'left' ? 'used' : 'expired' };
      if (s.invite.expiresAt <= now || s.invite.failures >= INVITE_MAX_FAILURES) return { ok: false, reason: 'expired' };
      if (s.invite.boundTo && s.invite.boundTo !== sender) return { ok: false, reason: 'claimed' };
      return { ok: true, slot: s };
    }
    return { ok: false, reason: 'no_invite' };
  }

  /** `hosted.prepare` with the right secret: binds the invite to `sender` and keeps its key 3 contribution. */
  async bind(slotId: string, sender: string, entropy: string): Promise<void> {
    await this.update((f) => {
      const s = f.slots.find((x) => x.slotId === slotId);
      if (!s?.invite || s.state !== 'invited') throw new Error('not an open invite');
      if (s.invite.boundTo && s.invite.boundTo !== sender) throw new Error('the invite is bound to another phone');
      s.invite.boundTo = sender;
      s.invite.entropy = entropy;
    });
  }

  /** A refused `hosted.pair` (or a bound invite asked by another phone) counts against the invite. */
  async fail(slotId: string): Promise<void> {
    await this.update((f) => {
      const s = f.slots.find((x) => x.slotId === slotId);
      if (s?.invite && s.state === 'invited') s.invite.failures++;
    });
  }
}
