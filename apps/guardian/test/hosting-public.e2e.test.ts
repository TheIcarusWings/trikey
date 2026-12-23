/**
 * Public test mode end to end (docs/design/public-test-guardian.md): a guardian with no wallet of its own, one published
 * invite secret, and testers' phones that each get their own slot and key 3 through it, over real nostr RPC.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { hex } from '@scure/base';
import { getPublicKey } from 'nostr-tools/pure';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ErrorCode, RpcClient, RpcError, SimplePoolRelayPool, generatePairingSecret } from '@trikey/protocol';
import { MNEMONICS } from './helpers.js';
import { GuardianRig } from './support/rig.js';
import { fakeMap, hostedWallet, withHostedRulesApproval, type HostedFixture } from './support/hosted.js';

async function rpcError(p: Promise<unknown>): Promise<RpcError> {
  try {
    await p;
  } catch (e) {
    if (e instanceof RpcError) return e;
    throw e;
  }
  throw new Error('expected an RpcError');
}

const SECRET = generatePairingSecret();
let rig: GuardianRig;
const pool = new SimplePoolRelayPool();
const clients: RpcClient[] = [];
function phone(seed: number) {
  const key = new Uint8Array(32).fill(seed);
  const rpc = new RpcClient({ pool, relays: rig.guardian.service.get().relays, secretKey: key, peer: rig.pubkey, now: () => rig.nowSec(), defaultTimeoutMs: 5000 });
  clients.push(rpc);
  return { key, pub: getPublicKey(key), rpc };
}
const entropy = (seed: number) => hex.encode(new Uint8Array(32).map((_, i) => (i * 7 + seed) & 0xff));

async function pairParams(p: ReturnType<typeof phone>, cosignerPub: string, seed: number) {
  const fx = await hostedWallet({ cosignerPub, app: MNEMONICS.app2, hardware: MNEMONICS.hardware });
  const contact = getPublicKey(new Uint8Array(32).fill(seed + 100));
  return {
    fx,
    params: withHostedRulesApproval(
      {
        inviteSecret: SECRET,
        deviceName: 'Tester phone',
        walletLabel: 'Signet test',
        network: 'regtest' as const,
        accountPubkeys: { app: fx.accountPubkeys.app, hardware: fx.accountPubkeys.hardware },
        hardwareAuth: fx.hardwareAuth,
        hardwareAuthProof: fx.proof,
        rules: { dailyLimitSats: 100_000, recoveryDelayDays: 7, alertContacts: [contact], sweepFeeCapSats: 20_000 },
        walletMap: fakeMap(),
        phoneNostrPubkey: p.pub,
      },
      fx,
      rig.nowSec() * 1000,
    ),
  };
}

let someCosigner = '';
async function join_(p: ReturnType<typeof phone>, seed: number): Promise<{ fx: HostedFixture; cosigner: string }> {
  const prep = await p.rpc.call('hosted.prepare', { inviteSecret: SECRET, network: 'regtest', entropy: entropy(seed) });
  const { fx, params } = await pairParams(p, prep.cosignerAccountPubkey, seed);
  const res = await p.rpc.call('hosted.pair', params);
  expect(res.walletId).toBe(fx.walletId);
  someCosigner = prep.cosignerAccountPubkey;
  return { fx, cosigner: prep.cosignerAccountPubkey };
}

beforeAll(async () => {
  rig = await GuardianRig.start({ http: true, publicTest: { inviteSecret: SECRET, maxWallets: 3, newPerHour: 20 } });
}, 60_000);

afterAll(async () => {
  if (process.env['E2E_LOG']) console.log(rig.logLines.join('\n'));
  for (const c of clients) c.close();
  pool.close();
  await rig?.stop();
});

describe('public test guardian, end to end', { timeout: 60_000 }, () => {
  const a = () => phones[0]!;
  const phones: ReturnType<typeof phone>[] = [];

  it('two testers pair through the same published secret, each with its own key 3, and the guardian has no wallet of its own', async () => {
    phones.push(phone(41), phone(42));
    const one = await join_(phones[0]!, 41);
    const two = await join_(phones[1]!, 42);
    expect(one.cosigner).not.toBe(two.cosigner);
    expect(rig.guardian.engine.registration()).toBeUndefined();
    const file = JSON.parse(await readFile(join(rig.dir, 'hosting.json'), 'utf8'));
    expect(file.slots.map((s: { state: string }) => s.state)).toEqual(['active', 'active']);
    expect(JSON.stringify(file)).not.toContain(SECRET);
    const coins = await a().rpc.call('hosted.coins', {});
    expect(coins.total).toBe(0);
    // The owner's page lists the testers' wallets, the configured cap, and no invite of its own.
    const ov = await rig.api('GET', '/hosting');
    expect(ov.body).toMatchObject({ available: true, pendingInvite: null, limits: { maxWallets: 3 } });
    expect(ov.body.wallets).toHaveLength(2);
  });

  it('a paired phone cannot open a second slot', async () => {
    const e = await rpcError(a().rpc.call('hosted.prepare', { inviteSecret: SECRET, network: 'regtest', entropy: entropy(9) }));
    expect(e.code).toBe(ErrorCode.Unauthorized);
  });

  it('hosted.pair without hosted.prepare is refused; a wrong secret is refused', async () => {
    const p = phone(43);
    const e = await rpcError(p.rpc.call('hosted.pair', (await pairParams(p, someCosigner, 43)).params));
    expect(e.code).toBe(ErrorCode.PairingRejected);
    const w = await rpcError(p.rpc.call('hosted.prepare', { inviteSecret: generatePairingSecret(), network: 'regtest', entropy: entropy(43) }));
    expect(w.code).toBe(ErrorCode.PairingRejected);
  });

  it('the wrong network uses up no slot', async () => {
    const p = phone(44);
    const e = await rpcError(p.rpc.call('hosted.prepare', { inviteSecret: SECRET, network: 'signet', entropy: entropy(44) }));
    expect(e.message).toMatch(/runs on regtest/);
    const file = JSON.parse(await readFile(join(rig.dir, 'hosting.json'), 'utf8'));
    expect(file.slots).toHaveLength(2);
  });

  it('past the cap, a new tester is told the guardian is full', async () => {
    const third = phone(45);
    await third.rpc.call('hosted.prepare', { inviteSecret: SECRET, network: 'regtest', entropy: entropy(45) });
    const e = await rpcError(phone(46).rpc.call('hosted.prepare', { inviteSecret: SECRET, network: 'regtest', entropy: entropy(46) }));
    expect(e.code).toBe(ErrorCode.PairingRejected);
    expect(e.message).toMatch(/as many wallets as it can/);
  });
});
