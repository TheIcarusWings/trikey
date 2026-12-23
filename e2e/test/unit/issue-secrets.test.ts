/**
 * .github/scripts/issue-secrets.mjs: what .github/workflows/issue-secrets.yml removes from public issues. Every sample
 * secret is made here at run time from random bytes, so none is written in the repository (the `secrets` job would
 * rightly flag it).
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bech32, createBase58check } from '@scure/base';
import { HDKey } from '@scure/bip32';
import { generateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { E2E_DIR } from '../../src/compose.js';
// @ts-expect-error: a plain .mjs script, no types
import { findSecrets, kinds, redact, warning } from '../../../.github/scripts/issue-secrets.mjs';

const ROOT = join(E2E_DIR, '..');
const base58check = createBase58check((b: Uint8Array) => createHash('sha256').update(b).digest());

const phrase = (strength = 128) => generateMnemonic(wordlist, strength);
const xprv = () => HDKey.fromMasterSeed(randomBytes(32)).privateExtendedKey;
const tprv = () => HDKey.fromMasterSeed(randomBytes(32), { private: 0x04358394, public: 0x043587cf }).privateExtendedKey;
const wif = (version: number, compressed: boolean) =>
  base58check.encode(Uint8Array.from([version, ...randomBytes(32), ...(compressed ? [1] : [])]));
const nsec = () => bech32.encode('nsec', bech32.toWords(randomBytes(32)));
const npub = () => bech32.encode('npub', bech32.toWords(randomBytes(32)));
const hex = (n: number) => randomBytes(n).toString('hex');

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function recoveryCode(): string {
  const data = [...randomBytes(24)].map((b) => CROCKFORD[b % 32]).join('');
  let factor = 2;
  let sum = 0;
  for (let i = data.length - 1; i >= 0; i--) {
    const addend = factor * CROCKFORD.indexOf(data[i]!);
    sum += Math.floor(addend / 32) + (addend % 32);
    factor = factor === 2 ? 1 : 2;
  }
  return (data + CROCKFORD[(32 - (sum % 32)) % 32]).match(/.{5}/g)!.join('-');
}

const found = (text: string): string[] => kinds(findSecrets(text));

describe('findSecrets', () => {
  it('finds a seed phrase of 12 to 24 words, written out, numbered, in a list or a table', () => {
    for (const strength of [128, 160, 192, 224, 256]) {
      const words = phrase(strength).split(' ');
      expect(found(`My seed is ${words.join(' ')}, please help`)).toEqual(['a seed phrase']);
      expect(found(words.map((w, i) => `${i + 1}. ${w}`).join('\n'))).toEqual(['a seed phrase']);
      expect(found(words.map((w) => `- ${w}`).join('\n'))).toEqual(['a seed phrase']);
      expect(found(words.map((w, i) => `| ${i + 1} | ${w.toUpperCase()} |`).join('\n'))).toEqual(['a seed phrase']);
      expect(found(words.join(', '))).toEqual(['a seed phrase']);
    }
  });

  it('finds extended private keys, WIF keys, nsecs, bunker and NWC links, and recovery codes', () => {
    expect(found(`key: ${xprv()}`)).toEqual(['an extended private key']);
    expect(found(`key: ${tprv()}`)).toEqual(['an extended private key']);
    for (const [version, compressed] of [[0x80, false], [0x80, true], [0xef, false], [0xef, true]] as const) {
      expect(found(`wif ${wif(version, compressed)} here`), `${version} ${compressed}`).toEqual(['a private key']);
    }
    expect(found(`my nsec: ${nsec()}`)).toEqual(['an nsec']);
    expect(found(`bunker://${hex(32)}?relay=wss://relay.example.com&secret=${hex(8)}`)).toEqual(['a bunker:// link']);
    expect(found(`nostr+walletconnect://${hex(32)}?relay=wss%3A%2F%2Frelay.example.com&secret=${hex(32)}`)).toEqual([
      'a Nostr Wallet Connect link',
    ]);
    expect(found(`code ${recoveryCode()}`)).toEqual(['a recovery code']);
    expect(found(`code ${recoveryCode().toLowerCase()}`)).toEqual(['a recovery code']);
  });

  it('leaves alone what controls nothing: prose, code, public keys, addresses, txids, the demo code', () => {
    const w = phrase().split(' ');
    for (const text of [
      'I can add you to the wallet, but have you tried to use all of the other options above? Any idea about this?',
      'It happened again after I opened the app, the balance was wrong and the payment never arrived.',
      w.slice(0, 11).join(' '),
      `const response = { index: spend.index, address: spend.address, message: error.message, code: this.code };`,
      'at Object.receive (index.js:12:5)\n  at Session.message (session.js:40:3)\n  at Wallet.spend (wallet.js:9:1)',
      HDKey.fromMasterSeed(randomBytes(32)).publicExtendedKey,
      npub(),
      'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq 3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy 1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2',
      hex(32),
      '02' + hex(32),
      'DEMO0-DEMO0-DEMO0-DEMO0-DEMO0',
      'GREAT-GREEN-DATES-SMART-CARDS',
      'Version 0.1.32-alpha, Android 14, guardian on Umbrel 1.2.3',
    ]) {
      expect(found(text), text).toEqual([]);
    }
  });

  it("flags nothing in the repository's own docs", () => {
    const docs = spawnSync('git', ['ls-files', '*.md'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
    expect(docs.length).toBeGreaterThan(20);
    const hits = docs.filter((f) => findSecrets(readFileSync(join(ROOT, f), 'utf8')).length > 0);
    expect(hits).toEqual([]);
  });
});

describe('redact and warning', () => {
  // A list word right next to a phrase (with only a space or line break between) goes with it: more is taken out
  // rather than less. Punctuation such as a full stop or a colon ends a phrase.
  it('takes out every secret and keeps the rest of the report', () => {
    const p = phrase();
    const n = nsec();
    const text = `The limit didn't hold.\nSeed: ${p}.\nAlso my nsec ${n}.\nVersion 0.1.32-alpha.`;
    const out = redact(text);
    expect(out).toBe("The limit didn't hold.\nSeed: [removed: a seed phrase].\nAlso my nsec [removed: an nsec].\nVersion 0.1.32-alpha.");
    expect(out).not.toContain(p.split(' ')[5]);
  });

  it('tells the reporter to move their funds, names only the kinds, and mentions the contact if one is set', () => {
    const spans = findSecrets(`${phrase()} and ${xprv()}`);
    const text = warning(spans, 'reporter', 'maintainer');
    expect(text).toMatch(/^@reporter, this held a seed phrase and an extended private key/);
    expect(text).toContain('move the funds to a new wallet now');
    expect(text).toMatch(/cc @maintainer$/);
    expect(warning(spans, 'reporter', '')).not.toContain('cc @');
  });
});

/** Runs the script on an event against a fake GitHub API; returns the API calls it made and what it printed. */
async function runOnEvent(name: string, event: object, contact = '') {
  const calls: { method: string; url: string; body: string }[] = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (d) => (body += d)).on('end', () => {
      calls.push({ method: req.method!, url: req.url!, body });
      res.writeHead(req.method === 'DELETE' ? 204 : 200, { 'content-type': 'application/json' }).end(req.method === 'DELETE' ? '' : '{}');
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const dir = mkdtempSync(join(tmpdir(), 'trikey-issue-secrets-'));
  writeFileSync(join(dir, 'event.json'), JSON.stringify(event));
  const child = spawn('node', [join(ROOT, '.github/scripts/issue-secrets.mjs')], {
    env: {
      PATH: process.env['PATH'],
      GITHUB_EVENT_PATH: join(dir, 'event.json'),
      GITHUB_EVENT_NAME: name,
      GITHUB_REPOSITORY: 'owner/repo',
      GITHUB_TOKEN: 'test-token',
      GITHUB_API_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      SECURITY_CONTACT: contact,
    },
  });
  let out = '';
  child.stdout.on('data', (d) => (out += d));
  child.stderr.on('data', (d) => (out += d));
  const status = await new Promise<number | null>((r) => child.on('close', r));
  server.close();
  return { status, calls, out };
}

describe('the workflow script', () => {
  it('replaces a comment with a redacted copy, then deletes it, and never prints or sends the secret', async () => {
    const p = phrase(256);
    const r = await runOnEvent('issue_comment', {
      issue: { number: 7, user: { login: 'someone', type: 'User' }, body: 'x' },
      comment: { id: 99, user: { login: 'reporter', type: 'User' }, body: `Still broken.\n\n${p}` },
    }, 'maintainer');
    expect(r.status, r.out).toBe(0);
    expect(r.calls.map((c) => `${c.method} ${c.url}`)).toEqual(['POST /repos/owner/repo/issues/7/comments', 'DELETE /repos/owner/repo/issues/comments/99']);
    const posted = JSON.parse(r.calls[0]!.body).body as string;
    expect(posted).toMatch(/^@reporter, this held a seed phrase/);
    expect(posted).toContain('> Still broken.');
    expect(posted).toContain('> [removed: a seed phrase]');
    expect(posted).toContain('cc @maintainer');
    for (const text of [r.out, ...r.calls.map((c) => c.body)]) expect(text).not.toContain(p.split(' ').slice(3, 7).join(' '));
  });

  it("replaces an issue's text and warns on the issue", async () => {
    const key = xprv();
    const r = await runOnEvent('issues', { issue: { number: 8, user: { login: 'reporter', type: 'User' }, body: `Here: ${key}` } });
    expect(r.status, r.out).toBe(0);
    expect(r.calls.map((c) => `${c.method} ${c.url}`)).toEqual(['PATCH /repos/owner/repo/issues/8', 'POST /repos/owner/repo/issues/8/comments']);
    expect(JSON.parse(r.calls[0]!.body)).toEqual({ body: 'Here: [removed: an extended private key]' });
    expect(JSON.parse(r.calls[1]!.body).body).not.toContain('cc @');
    for (const text of [r.out, ...r.calls.map((c) => c.body)]) expect(text).not.toContain(key.slice(4, 40));
  });

  it('does nothing for a clean comment or a bot', async () => {
    const clean = await runOnEvent('issue_comment', {
      issue: { number: 7, user: { login: 'a', type: 'User' } },
      comment: { id: 1, user: { login: 'reporter', type: 'User' }, body: 'The app crashed on Welcome.' },
    });
    expect(clean).toMatchObject({ status: 0, calls: [] });
    const bot = await runOnEvent('issue_comment', {
      issue: { number: 7, user: { login: 'a', type: 'User' } },
      comment: { id: 2, user: { login: 'github-actions[bot]', type: 'Bot' }, body: phrase() },
    });
    expect(bot).toMatchObject({ status: 0, calls: [] });
  });
});

describe('the word list and the workflow', () => {
  it('bip39-english.txt is BIP39’s English list', () => {
    const file = readFileSync(join(ROOT, '.github/scripts/bip39-english.txt'), 'utf8');
    expect(file).toBe(`${wordlist.join('\n')}\n`);
    expect(createHash('sha256').update(file).digest('hex')).toBe('2f5eed53a4727b4bf8880d8f3f199efc90e58503646d9ff8eff3a2ed3b24dbda');
  });

  it('issue-secrets.yml runs on new and edited issues and comments, with issue rights only, never interpolating text', () => {
    const raw = readFileSync(join(ROOT, '.github/workflows/issue-secrets.yml'), 'utf8');
    const wf = parse(raw) as {
      on: Record<string, { types: string[] }>;
      permissions: Record<string, string>;
      jobs: Record<string, { steps: { run?: string; with?: Record<string, unknown> }[] }>;
    };
    expect(wf.on).toEqual({ issues: { types: ['opened', 'edited'] }, issue_comment: { types: ['created', 'edited'] } });
    expect(wf.permissions).toEqual({ issues: 'write', 'pull-requests': 'write' });
    const steps = Object.values(wf.jobs).flatMap((j) => j.steps);
    expect(steps.find((s) => s.with)?.with).toMatchObject({ 'persist-credentials': false });
    expect(steps.filter((s) => s.run).map((s) => s.run!.trim())).toEqual(['node .github/scripts/issue-secrets.mjs']);
    expect(raw).not.toMatch(/github\.event\.(issue|comment)/);
  });
});
