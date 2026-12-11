// Finds what controls a wallet in the text of a public issue or comment, and removes it
// (.github/workflows/issue-secrets.yml). Bots sweep public issues for keys within minutes, so this runs as soon as
// an issue or comment is posted or edited, and the reporter is told at once to move their funds.
//
// Looks for: a run of 12 or more BIP39 English words (a seed phrase, numbered or not), an extended private key
// (xprv, tprv, yprv, zprv, uprv, vprv and their capitals), a WIF private key (checksum checked), an nsec, a
// `bunker://` link, a Nostr Wallet Connect link, and a Trikey backup recovery code (XXXXX-XXXXX-XXXXX-XXXXX-XXXXX).
// Public keys, xpubs, npubs, addresses and txids are left alone.
//
// It never prints what it found: logs and replies name only the kind.
//
//   node .github/scripts/issue-secrets.mjs            in the workflow: reads the event, acts through the API
//   import { findSecrets, redact } from '...'         in the tests
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const WORDS = new Set(readFileSync(new URL('./bip39-english.txt', import.meta.url), 'utf8').split('\n').filter(Boolean));
const MIN_PHRASE_WORDS = 12;

const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const sha256 = (b) => createHash('sha256').update(b).digest();

function base58CheckPayload(s) {
  let n = 0n;
  for (const c of s) {
    const i = BASE58.indexOf(c);
    if (i < 0) return null;
    n = n * 58n + BigInt(i);
  }
  const bytes = [];
  while (n > 0n) {
    bytes.unshift(Number(n % 256n));
    n /= 256n;
  }
  for (const c of s) {
    if (c !== '1') break;
    bytes.unshift(0);
  }
  const all = Buffer.from(bytes);
  if (all.length < 5) return null;
  const payload = all.subarray(0, -4);
  return sha256(sha256(payload)).subarray(0, 4).equals(all.subarray(-4)) ? payload : null;
}

/** A WIF key: version 0x80 (mainnet) or 0xef (test networks), 32 bytes, optionally 0x01 for a compressed key. */
const isWif = (s) => {
  const p = base58CheckPayload(s);
  return !!p && (p[0] === 0x80 || p[0] === 0xef) && (p.length === 33 || (p.length === 34 && p[33] === 1));
};

/** A Trikey backup recovery code: 24 Crockford base32 characters and a Luhn mod 32 check character
 * (packages/wallet/src/backup.ts). The check keeps five ordinary dashed groups from counting. */
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function isRecoveryCode(s) {
  const code = s.toUpperCase().replace(/-/g, '');
  let factor = 2;
  let sum = 0;
  for (let i = code.length - 2; i >= 0; i--) {
    const addend = factor * CROCKFORD.indexOf(code[i]);
    sum += Math.floor(addend / 32) + (addend % 32);
    factor = factor === 2 ? 1 : 2;
  }
  return CROCKFORD[(32 - (sum % 32)) % 32] === code.at(-1);
}

const PATTERNS = [
  { kind: 'an extended private key', re: /\b[xtyzuvXYZUV]prv[1-9A-HJ-NP-Za-km-z]{100,112}\b/g },
  { kind: 'a private key', re: /\b[59KLc][1-9A-HJ-NP-Za-km-z]{50,51}\b/g, check: isWif },
  { kind: 'an nsec', re: /\bnsec1[02-9ac-hj-np-z]{58}\b/gi },
  { kind: 'a bunker:// link', re: /bunker:\/\/[^\s<>"'`)\]]+/gi },
  { kind: 'a Nostr Wallet Connect link', re: /nostr\+walletconnect:\/\/[^\s<>"'`)\]]+/gi },
  { kind: 'a recovery code', re: /\b[0-9A-HJKMNP-TV-Z]{5}(?:-[0-9A-HJKMNP-TV-Z]{5}){4}\b/gi, check: isRecoveryCode },
];

/**
 * What may stand between two words of a written-down phrase: spaces and line breaks, commas, list numbers ("1." "12)"),
 * bullets and table bars. Code puts other things there (`.`, `(`, `=`, `{`), which is why a stack trace or a snippet
 * full of words like index, message and code is not a phrase.
 */
const PHRASE_GAP = /^(?:[\s,;|*•-]|\d{1,2}[.):]?)*$/;

/** Runs of 12 or more BIP39 words with only PHRASE_GAP between them. */
function phraseSpans(text) {
  const spans = [];
  let start = -1;
  let end = -1;
  let count = 0;
  const close = () => {
    if (count >= MIN_PHRASE_WORDS) spans.push({ kind: 'a seed phrase', start, end });
    count = 0;
  };
  for (const m of text.matchAll(/[A-Za-z]+/g)) {
    if (!WORDS.has(m[0].toLowerCase())) {
      close();
      continue;
    }
    if (count > 0 && !PHRASE_GAP.test(text.slice(end, m.index))) close();
    if (count === 0) start = m.index;
    end = m.index + m[0].length;
    count++;
  }
  close();
  return spans;
}

/** Every secret in `text`, as kinds and spans, in order. Overlapping spans are merged. */
export function findSecrets(text) {
  const spans = phraseSpans(text);
  for (const { kind, re, check } of PATTERNS) {
    for (const m of text.matchAll(re)) {
      if (check && !check(m[0])) continue;
      spans.push({ kind, start: m.index, end: m.index + m[0].length });
    }
  }
  spans.sort((a, b) => a.start - b.start);
  const merged = [];
  for (const s of spans) {
    const last = merged.at(-1);
    if (last && s.start <= last.end) last.end = Math.max(last.end, s.end);
    else merged.push({ ...s });
  }
  return merged;
}

/** `text` with every secret replaced by a note of what was there. */
export function redact(text, spans = findSecrets(text)) {
  let out = '';
  let at = 0;
  for (const s of spans) {
    out += text.slice(at, s.start) + `[removed: ${s.kind}]`;
    at = s.end;
  }
  return out + text.slice(at);
}

export const kinds = (spans) => [...new Set(spans.map((s) => s.kind))];

const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

export function warning(spans, login, contact) {
  return [
    `@${login}, this held ${list(kinds(spans))}, which controls a wallet. Treat it as exposed: **move the funds to a new wallet now.** Bots read public issues within minutes.`,
    '',
    'It has been removed here. Please never post seed words, private keys, recovery codes or nsecs, not even to help us reproduce a bug: we will never ask for them. See SECURITY.md for reporting anything that could put funds at risk.',
    ...(contact ? ['', `cc @${contact}`] : []),
  ].join('\n');
}

async function main() {
  const { GITHUB_EVENT_PATH, GITHUB_EVENT_NAME, GITHUB_REPOSITORY, GITHUB_TOKEN, SECURITY_CONTACT = '' } = process.env;
  const apiUrl = process.env.GITHUB_API_URL || 'https://api.github.com';
  const event = JSON.parse(readFileSync(GITHUB_EVENT_PATH, 'utf8'));
  const contact = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(SECURITY_CONTACT) ? SECURITY_CONTACT : '';
  const api = async (method, path, body) => {
    const r = await fetch(`${apiUrl}/repos/${GITHUB_REPOSITORY}/${path}`, {
      method,
      headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
      body: body && JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`${method} ${path}: HTTP ${r.status}`);
  };

  const issue = event.issue.number;
  const comment = GITHUB_EVENT_NAME === 'issue_comment' ? event.comment : null;
  const author = comment ? comment.user : event.issue.user;
  if (author.type === 'Bot') return console.log('Posted by a bot: nothing to check.');
  const text = (comment ? comment.body : event.issue.body) ?? '';
  const spans = findSecrets(text);
  if (!spans.length) return console.log('Nothing that controls a wallet.');
  const where = comment ? `comment ${comment.id} on #${issue}` : `#${issue}`;
  console.log(`::warning title=Secret in a public issue::${where} held ${list(kinds(spans))}; removing it.`);

  if (comment) {
    // The redacted copy first, so the report survives; then the original, which is gone once deleted (a hidden or
    // edited comment can still be read).
    const quoted = redact(text, spans).split('\n').map((l) => `> ${l}`).join('\n');
    await api('POST', `issues/${issue}/comments`, { body: `${warning(spans, author.login, contact)}\n\nThe rest of the comment:\n\n${quoted}` });
    await api('DELETE', `issues/comments/${comment.id}`);
  } else {
    // An issue can't be deleted through the API: replace its text, and ask the owner to delete the issue (its edit
    // history keeps the original).
    await api('PATCH', `issues/${issue}`, { body: redact(text, spans) });
    await api('POST', `issues/${issue}/comments`, {
      body: `${warning(spans, author.login, contact)}\n\nThe issue's earlier text is still in its edit history until a maintainer deletes the issue.`,
    });
  }
  console.log(`Removed from ${where} and warned @${author.login}.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((e) => {
    console.log(`::error title=Secret check failed::${e.message}`);
    process.exit(1);
  });
}
