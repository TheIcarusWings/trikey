/**
 * The real guardian service in-process, for end-to-end tests here and in other
 * packages (`@trikey/guardian/testing`): a temp data directory, in-memory nostr
 * relays (`DevRelay`), a fake Electrs over TCP, optionally a fake Bitcoin Core
 * RPC (`bitcoind: true`, for the silent payment scanner) and a hand-moved
 * clock. Regtest unless `network` says otherwise; on any network the chain is
 * the fake one, so nothing reaches a real network. Key 3 is generated fresh for
 * every rig; nothing here is a real secret.
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as btc from '@scure/btc-signer';
import { hex } from '@scure/base';
import { randomBytes } from '@noble/hashes/utils.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { encodePairingUri } from '@trikey/protocol';
import { DevRelay } from '@trikey/protocol/dev/relay';
import type { NetworkName } from '@trikey/core';
import type { GuardianConfig } from '../../src/config.js';
import { Guardian, type GuardianOptions } from '../../src/guardian.js';
import type { RateLimitOptions } from '../../src/rate-limit.js';
import { createLogger } from '../../src/log.js';
import { ManualClock } from '../../src/policy/index.js';
import { FakeElectrum } from './fake-electrum.js';
import { FakeBitcoind } from './fake-bitcoind.js';

export interface GuardianRigOptions {
  /** Default: a ManualClock at the real time. */
  clock?: ManualClock;
  /** The unlock passphrase set at setup. */
  passphrase?: string;
  /** How many in-memory relays (default 2). */
  relayCount?: number;
  /** Blocks on the fake chain at start (default 30, ten minutes apart, ending about now). */
  blocks?: number;
  /** Treat broadcasts as a mempool (default true). */
  applyBroadcasts?: boolean;
  /** An Electrs that does not see the mempool (`FakeElectrum.hideMempool`). Default false. */
  hideMempool?: boolean;
  /** The ping round trip (ms) above which the guardian finds its chain server slow (default its own, 3 s). */
  slowPingMs?: number;
  /** Also serve the web UI's HTTP API on a random local port (see `api`). Default false. */
  http?: boolean;
  /** `tx.broadcast` calls allowed per phone per window (default: the guardian's, 20 per 10 minutes). */
  broadcastLimit?: RateLimitOptions;
  /** Encrypted notes: uploads per wallet per hour (default: the guardian's, 30). */
  labelsUploadLimit?: RateLimitOptions;
  /**
   * Also run a fake Bitcoin Core RPC (`bitcoind`) and give the guardian its settings, as
   * BITCOIN_RPC_HOST/PORT/USER/PASS would. Its blocks follow the fake Electrs: `mine()` puts the
   * mempool into the next block of both. Default false (the guardian then has no node RPC).
   */
  bitcoind?: boolean;
  /** Worker threads for the silent payment scanner, as SP_SCAN_THREADS would set (default: none, the main thread scans). */
  spScanThreads?: number;
  /**
   * The guardian's BITCOIN_NETWORK (default regtest). Another network changes the keys, addresses and rules (mainnet
   * needs an alert contact) but not the chain: Electrs and the node stay the in-memory fakes.
   */
  network?: NetworkName;
  /** Set the guardian up at start (default true). `false` leaves it at first run, for the web UI's setup. */
  setup?: boolean;
  /** The guardian's TRIKEY_EXTRA_ENTROPY (32 bytes), as the config would carry it. Default none. */
  extraEntropy?: Uint8Array;
  /**
   * Let the extra alert channels (notify/) reach local test servers: ntfy and webhook receivers on 127.0.0.1, and an
   * SMTP server with a self-signed certificate. Test seams only; a real guardian refuses both. Default false.
   */
  notifyTestServers?: boolean;
  /** With `notifyTestServers`: the address of a fake Telegram Bot API (support/telegram-server.ts). */
  telegramApi?: string;
  /** Public test mode (TRIKEY_PUBLIC_TEST_INVITE and its limits), as loadConfig sets it. Default off. */
  publicTest?: GuardianConfig['publicTest'];
  /** The guardian's TRIKEY_PLATFORM, as loadConfig sets it. Default unset (no setup code), as for embedders. */
  platform?: GuardianConfig['platform'];
  /** TRIKEY_TRUSTED_PROXY (http/trusted-proxy.ts), e.g. `['127.0.0.2']` to stand for the platform's login proxy. */
  trustedProxies?: string[];
  /** TRIKEY_SETUP_CODE, canonical form (Start9 hands one in). */
  setupCode?: string;
  /** Builds the backend for a chain source the web UI chooses (Settings > Server): fakes instead of public servers. */
  chainBackend?: GuardianOptions['chainBackend'];
  /** The live wallet's options (live-wallet.ts), e.g. a short `recheckMs`; `false` turns it off. Default the guardian's. */
  liveWallet?: GuardianOptions['liveWallet'];
}

export interface FundedOutput {
  txid: string;
  vout: number;
  value: bigint;
  rawTx: string;
}

export class GuardianRig {
  readonly clock: ManualClock;
  /** The unlock passphrase: set at setup; a test that changes it (`POST /api/passphrase`) sets the new one here. */
  passphrase: string;
  readonly relays: DevRelay[] = [];
  /** Relays started later (`addRelay`), which the guardian was not set up with: for changing its relays. */
  readonly extraRelays: DevRelay[] = [];
  readonly logLines: string[] = [];
  electrs!: FakeElectrum;
  /** With `bitcoind: true`. */
  bitcoind?: FakeBitcoind;
  guardian!: Guardian;
  dir!: string;

  private constructor(private readonly opts: GuardianRigOptions) {
    this.clock = opts.clock ?? new ManualClock(Date.now());
    this.passphrase = opts.passphrase ?? 'correct horse battery staple';
  }

  /** Starts relays, Electrs and the guardian, and sets the guardian up (unlocked, not paired). */
  static async start(opts: GuardianRigOptions = {}): Promise<GuardianRig> {
    const rig = new GuardianRig(opts);
    rig.dir = await mkdtemp(join(tmpdir(), 'trikey-guardian-rig-'));
    for (let i = 0; i < (opts.relayCount ?? 2); i++) {
      const r = new DevRelay({ now: () => rig.nowSec() });
      await r.start();
      rig.relays.push(r);
    }
    const blocks = opts.blocks ?? 30;
    rig.electrs = new FakeElectrum({ blocks, startTime: rig.nowSec() - blocks * 600, spacing: 600 });
    // Mainnet's real block 0, for the guardian's network check of its Electrum server (#105).
    if ((opts.network ?? 'regtest') === 'bitcoin')
      rig.electrs.genesisHeader =
        '0100000000000000000000000000000000000000000000000000000000000000000000003ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a29ab5f49ffff001d1dac2b7c';
    rig.electrs.applyBroadcasts = opts.applyBroadcasts ?? true;
    rig.electrs.hideMempool = opts.hideMempool ?? false;
    await rig.electrs.start();
    if (opts.bitcoind) {
      rig.bitcoind = new FakeBitcoind({
        lookupTx: (txid) => rig.electrs.txs.get(txid),
        blocks,
        startTime: rig.nowSec() - blocks * 600,
        mempool: () => rig.electrs.mempoolTxids(),
        outputAt: (txid, vout) => rig.electrs.outputAt(txid, vout),
      });
      await rig.bitcoind.start();
    }
    await rig.open();
    if (opts.setup === false) return rig;
    const res = await rig.guardian.setup({ passphrase: rig.passphrase, relays: rig.relayUrls });
    if (!res.ok) throw new Error(`guardian setup failed: ${res.message}`);
    return rig;
  }

  /** The relays the guardian was set up with (not those added later). */
  get relayUrls(): string[] {
    return this.relays.map((r) => r.url);
  }

  /** Starts another in-memory relay on the rig's clock, which the guardian does not use until its relays change. */
  async addRelay(): Promise<DevRelay> {
    const r = new DevRelay({ now: () => this.nowSec() });
    await r.start();
    this.extraRelays.push(r);
    return r;
  }

  /** The guardian's nostr pubkey (hex). */
  get pubkey(): string {
    return this.guardian.identity!.pubkey;
  }

  nowSec(): number {
    return Math.floor(this.clock.now() / 1000);
  }

  private async open(): Promise<void> {
    const config: GuardianConfig = {
      port: 0,
      host: '127.0.0.1',
      dataDir: this.dir,
      network: this.opts.network ?? 'regtest',
      electrum: { host: '127.0.0.1', port: this.electrs.port },
      ...(this.bitcoind ? { bitcoinRpc: { host: '127.0.0.1', port: this.bitcoind.port, user: this.bitcoind.user, pass: this.bitcoind.pass } } : {}),
      kdf: { t: 1, m: 64, p: 1 }, // cheap Argon2 for tests only
      relayOptions: this.relayUrls.map((url) => ({ url, defaultSelected: true })),
      ...(this.opts.spScanThreads ? { spScanThreads: this.opts.spScanThreads } : {}),
      ...(this.opts.extraEntropy ? { extraEntropy: this.opts.extraEntropy } : {}),
      ...(this.opts.platform ? { platform: this.opts.platform } : {}),
      ...(this.opts.publicTest ? { publicTest: this.opts.publicTest } : {}),
      ...(this.opts.trustedProxies ? { trustedProxies: this.opts.trustedProxies } : {}),
      ...(this.opts.setupCode ? { setupCode: this.opts.setupCode } : {}),
    };
    this.guardian = await Guardian.open({
      config,
      clock: this.clock,
      log: createLogger({ level: 'debug', write: (l) => this.logLines.push(l) }),
      throttle: { freeAttempts: 3, baseDelayMs: 1000, maxDelayMs: 4000 },
      tickIntervalMs: 0,
      electrum: { minBackoffMs: 20, maxBackoffMs: 100 },
      discoverDmRelays: false,
      broadcastLimit: this.opts.broadcastLimit,
      ...(this.opts.labelsUploadLimit ? { labelsUploadLimit: this.opts.labelsUploadLimit } : {}),
      ...(this.opts.slowPingMs !== undefined ? { slowPingMs: this.opts.slowPingMs } : {}),
      ...(this.opts.chainBackend ? { chainBackend: this.opts.chainBackend } : {}),
      ...(this.opts.liveWallet !== undefined ? { liveWallet: this.opts.liveWallet } : {}),
      ...(this.opts.notifyTestServers
        ? { notify: { net: { allowLoopback: true }, smtpTest: { tls: { rejectUnauthorized: false } }, ...(this.opts.telegramApi ? { telegramApi: this.opts.telegramApi } : {}) } }
        : {}),
    });
    await this.guardian.start(this.opts.http ? { port: 0, host: '127.0.0.1' } : false);
    await this.guardian.chain.electrum!.waitReady(3000);
  }

  /** The web session cookie the rig's "browser" holds (see `api`). */
  sessionCookie?: string;
  /** The session's secret the rig's "page" holds (`sessionSecret` of the sign-in answer, sent as `X-Trikey-Session`). */
  sessionSecret?: string;

  /**
   * Calls the web UI's API (`http: true` only), as the browser would: same-origin JSON, with the session
   * cookie and the page's `X-Trikey-Session` header. Signed out, it signs in with the passphrase first (`POST /api/session`) when the guardian
   * answers 401 `unauthenticated`, unless `session: false` (to test the signed-out API).
   */
  async api(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown, opts: { session?: boolean } = {}): Promise<{ status: number; body: any }> {
    const addr = this.guardian.httpAddress;
    if (!addr) throw new Error('start the rig with http: true');
    const send = async () => {
      const res = await fetch(`http://127.0.0.1:${addr.port}/api${path}`, {
        method,
        headers: {
          ...(method === 'GET' ? {} : { 'content-type': 'application/json' }),
          ...(opts.session !== false && this.sessionCookie ? { cookie: this.sessionCookie } : {}),
          ...(opts.session !== false && this.sessionSecret ? { 'x-trikey-session': this.sessionSecret } : {}),
        },
        body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
      });
      const set = res.headers.get('set-cookie');
      if (set && opts.session !== false) this.sessionCookie = /Max-Age=0/i.test(set) ? undefined : set.split(';')[0];
      const text = await res.text();
      const parsed = text ? JSON.parse(text) : undefined;
      if (opts.session !== false && typeof parsed?.sessionSecret === 'string') this.sessionSecret = parsed.sessionSecret;
      return { status: res.status, body: parsed };
    };
    const r = await send();
    const signedOut = (r.status === 401 && r.body?.error?.code === 'unauthenticated') || (path === '/status' && r.body?.authenticated === false);
    if (signedOut && opts.session !== false && path !== '/session') {
      await this.signIn();
      return send();
    }
    return r;
  }

  /** Signs the rig's "browser" in to the web UI with the passphrase. */
  async signIn(): Promise<void> {
    const r = await this.api('POST', '/session', { passphrase: this.passphrase });
    if (r.status !== 200) throw new Error(`sign-in failed: ${JSON.stringify(r.body)}`);
  }

  /** A fresh one-time pairing URI, as the web UI's QR code would show it (with the guardian's current relays). */
  pairingUri(): string {
    const s = this.guardian.pairing.create(this.clock.now());
    return encodePairingUri(
      { guardianPubkey: this.pubkey, relays: this.guardian.service.get().relays, secret: s.secret, expiresAt: Math.floor(s.expiresAt / 1000), label: 'Test Guardian' },
      Math.floor(s.createdAt / 1000),
    );
  }

  /** Stops and re-opens the guardian on the same data directory: it comes back locked. */
  async restart(): Promise<void> {
    await this.guardian.stop();
    await this.open();
  }

  async unlock(): Promise<void> {
    const r = await this.guardian.unlock(this.passphrase, 'web');
    if (!r.ok) throw new Error(`unlock failed: ${r.code}`);
  }

  lock(): Promise<void> {
    return this.guardian.lock();
  }

  /** A funding transaction (from nowhere) paying `value` to `script`, known to Electrs, confirmed unless `confirmed: false`. */
  fund(script: Uint8Array, value: bigint, opts: { confirmed?: boolean } = {}): FundedOutput {
    const raw = btc.RawTx.encode({
      version: 2,
      segwitFlag: false,
      inputs: [{ txid: randomBytes(32), index: 0, finalScriptSig: new Uint8Array([0x51]), sequence: 0xffffffff }],
      outputs: [{ script, amount: value }],
      lockTime: 0,
    });
    const txid = hex.encode(sha256(sha256(raw)).reverse());
    const rawTx = hex.encode(raw);
    const height = opts.confirmed === false ? 0 : this.electrs.height;
    this.electrs.addUtxo(script, { txid, vout: 0, value: Number(value), height }, rawTx);
    if (height > 0) this.bitcoind?.addTx(Math.min(height, this.bitcoind.height), rawTx);
    return { txid, vout: 0, value, rawTx };
  }

  /** Mines `count` blocks up to the clock's time and confirms everything in the fake mempool in the first of them. */
  async mine(count = 1): Promise<void> {
    const first = this.electrs.height + 1;
    if (this.bitcoind) {
      // The node mines the same mempool into its next block.
      const pending = new Set<string>();
      for (const list of this.electrs.history.values()) for (const h of list) if (h.height <= 0) pending.add(h.tx_hash);
      const raws = [...pending].flatMap((id) => (this.electrs.txs.has(id) ? [this.electrs.txs.get(id)!] : []));
      this.bitcoind.mine(raws);
      for (let i = 1; i < count; i++) this.bitcoind.mine([]);
    }
    this.electrs.mine(count, this.nowSec() - (count - 1) * 600, 600);
    this.electrs.confirmMempool(first);
    const e = this.guardian.chain.electrum!;
    const want = this.electrs.height;
    for (let i = 0; i < 200 && e.tip?.height !== want; i++) await new Promise((r) => setTimeout(r, 10));
  }

  async stop(): Promise<void> {
    await this.guardian?.stop();
    await this.electrs?.stop();
    await this.bitcoind?.stop();
    for (const r of [...this.relays, ...this.extraRelays]) await r.stop();
    if (this.dir) await rm(this.dir, { recursive: true, force: true });
  }
}
