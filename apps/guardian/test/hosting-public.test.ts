/**
 * Public test mode (docs/design/public-test-guardian.md): one published, reusable invite secret that opens a hosted slot
 * per phone, capped by wallets and by new slots per hour, forgotten a week after it runs out unpaired, never on mainnet.
 */
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { generatePairingSecret } from '@trikey/protocol';
import { loadConfig, parsePublicTest } from '../src/config.js';
import { HostingRegistry, PUBLIC_SLOT_FORGET_MS } from '../src/hosting/registry.js';
import { INVITE_TTL_MS, MAX_PENDING_INVITES } from '../src/hosting/types.js';
import { T0, nostrKey } from './helpers.js';

let dir: string;
let path: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'trikey-public-'));
  path = join(dir, 'hosting.json');
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const SECRET = generatePairingSecret();
const HOUR = 3_600_000;
const registry = (over: { maxWallets?: number; newPerHour?: number } = {}) =>
  new HostingRegistry(path, { secret: SECRET, maxWallets: over.maxWallets ?? 50, newPerHour: over.newPerHour ?? 20 });

describe('the public invite', () => {
  it('recognises only the published secret, and nothing outside public test mode', async () => {
    const r = registry();
    expect(r.isPublicSecret(SECRET)).toBe(true);
    expect(r.isPublicSecret(generatePairingSecret())).toBe(false);
    expect(r.isPublicSecret('')).toBe(false);
    expect(new HostingRegistry(path).isPublicSecret(SECRET)).toBe(false);
    expect(r.answering(T0)).toBe(true);
    expect(r.maxWallets).toBe(50);
  });

  it('opens one slot per phone, bound to it, under a hash that is not the public secret', async () => {
    const r = registry();
    const a = await r.openPublic(nostrKey(81), T0);
    const b = await r.openPublic(nostrKey(82), T0);
    if (!a.ok || !b.ok) throw new Error('refused');
    expect(a.slot.slotId).not.toBe(b.slot.slotId);
    expect(a.slot.invite).toMatchObject({ public: true, boundTo: nostrKey(81), expiresAt: T0 + INVITE_TTL_MS });
    // The same phone again: its own slot, not a new one.
    const again = await r.openPublic(nostrKey(81), T0 + 1000);
    expect(again.ok && again.slot.slotId).toBe(a.slot.slotId);
    expect(r.slots).toHaveLength(2);
    const file = await readFile(path, 'utf8');
    expect(file).not.toContain(SECRET);
  });

  it('check: the public secret reaches only the sender\'s own open slot', async () => {
    const r = registry();
    expect(r.check(SECRET, nostrKey(81), T0)).toEqual({ ok: false, reason: 'no_invite' });
    const a = await r.openPublic(nostrKey(81), T0);
    if (!a.ok) throw new Error(a.message);
    expect(r.check(SECRET, nostrKey(81), T0)).toMatchObject({ ok: true, slot: { slotId: a.slot.slotId } });
    expect(r.check(SECRET, nostrKey(82), T0)).toEqual({ ok: false, reason: 'no_invite' });
    expect(r.check(SECRET, nostrKey(81), T0 + INVITE_TTL_MS)).toEqual({ ok: false, reason: 'no_invite' });
  });

  it('caps the wallets: active and open slots together', async () => {
    const r = registry({ maxWallets: 3 });
    for (let i = 0; i < 3; i++) expect((await r.openPublic(nostrKey(90 + i), T0)).ok).toBe(true);
    expect(await r.openPublic(nostrKey(99), T0)).toMatchObject({ ok: false, code: 'too_many_wallets' });
    // The owner's own invites count against the same cap.
    expect(await r.createInvite('Dad', T0)).toMatchObject({ ok: false, code: 'too_many_wallets' });
    // When open slots run out unpaired, room comes back.
    expect((await r.openPublic(nostrKey(99), T0 + INVITE_TTL_MS)).ok).toBe(true);
  });

  it('limits new slots per hour', async () => {
    const r = registry({ newPerHour: 2 });
    expect((await r.openPublic(nostrKey(81), T0)).ok).toBe(true);
    expect((await r.openPublic(nostrKey(82), T0 + 1)).ok).toBe(true);
    expect(await r.openPublic(nostrKey(83), T0 + 2)).toMatchObject({ ok: false, code: 'too_many_new' });
    // A phone that has a slot still gets it back.
    expect((await r.openPublic(nostrKey(81), T0 + 3)).ok).toBe(true);
    expect((await r.openPublic(nostrKey(83), T0 + HOUR + 1)).ok).toBe(true);
  });

  it("does not use up the owner's four pending invites", async () => {
    const r = registry();
    for (let i = 0; i < 6; i++) expect((await r.openPublic(nostrKey(90 + i), T0)).ok).toBe(true);
    for (let i = 0; i < MAX_PENDING_INVITES; i++) expect((await r.createInvite(`Guest ${i}`, T0)).ok).toBe(true);
    expect(await r.createInvite('One more', T0)).toMatchObject({ ok: false, code: 'too_many_invites' });
  });

  it('forgets an unpaired public slot a week after it ran out, and keeps the owner\'s expired invites', async () => {
    const r = registry();
    await r.openPublic(nostrKey(81), T0);
    await r.createInvite('Dad', T0);
    await r.expire(T0 + INVITE_TTL_MS);
    expect(r.slots.map((s) => s.state)).toEqual(['expired', 'expired']);
    await r.expire(T0 + INVITE_TTL_MS + PUBLIC_SLOT_FORGET_MS);
    expect(r.slots.map((s) => s.name)).toEqual(['Dad']);
  });

  it('survives a restart', async () => {
    const r = registry();
    const a = await r.openPublic(nostrKey(81), T0);
    if (!a.ok) throw new Error(a.message);
    const again = registry();
    await again.load();
    expect(again.check(SECRET, nostrKey(81), T0)).toMatchObject({ ok: true, slot: { slotId: a.slot.slotId } });
  });
});

describe('TRIKEY_PUBLIC_TEST_INVITE', () => {
  const base = { BITCOIN_NETWORK: 'signet', ELECTRUM_HOST: '127.0.0.1' };

  it('unset: off', () => {
    expect(loadConfig(base).publicTest).toBeUndefined();
  });

  it('set: the secret and the default limits, or the ones given', () => {
    expect(loadConfig({ ...base, TRIKEY_PUBLIC_TEST_INVITE: SECRET }).publicTest).toEqual({ inviteSecret: SECRET, maxWallets: 50, newPerHour: 20 });
    expect(loadConfig({ ...base, TRIKEY_PUBLIC_TEST_INVITE: SECRET, PUBLIC_TEST_MAX_WALLETS: '200', PUBLIC_TEST_NEW_PER_HOUR: '5' }).publicTest).toEqual({
      inviteSecret: SECRET,
      maxWallets: 200,
      newPerHour: 5,
    });
  });

  it('never on mainnet', () => {
    for (const net of ['bitcoin', 'mainnet', 'main'])
      expect(() => loadConfig({ ...base, BITCOIN_NETWORK: net, TRIKEY_PUBLIC_TEST_INVITE: SECRET })).toThrow(/never mainnet/);
    expect(() => parsePublicTest({ TRIKEY_PUBLIC_TEST_INVITE: SECRET }, 'bitcoin', true)).toThrow(/never mainnet/);
  });

  it('refuses a malformed secret, bad limits, limits without a secret, and FAMILY_HOSTING=false', () => {
    expect(() => loadConfig({ ...base, TRIKEY_PUBLIC_TEST_INVITE: 'hunter2' })).toThrow(/43 characters/);
    expect(() => loadConfig({ ...base, TRIKEY_PUBLIC_TEST_INVITE: SECRET, PUBLIC_TEST_MAX_WALLETS: '0' })).toThrow(/1 to 500/);
    expect(() => loadConfig({ ...base, TRIKEY_PUBLIC_TEST_INVITE: SECRET, PUBLIC_TEST_MAX_WALLETS: '501' })).toThrow(/1 to 500/);
    expect(() => loadConfig({ ...base, TRIKEY_PUBLIC_TEST_INVITE: SECRET, PUBLIC_TEST_NEW_PER_HOUR: 'many' })).toThrow(/whole number/);
    expect(() => loadConfig({ ...base, PUBLIC_TEST_MAX_WALLETS: '10' })).toThrow(/without TRIKEY_PUBLIC_TEST_INVITE/);
    expect(() => loadConfig({ ...base, TRIKEY_PUBLIC_TEST_INVITE: SECRET, FAMILY_HOSTING: 'false' })).toThrow(/FAMILY_HOSTING/);
  });
});
