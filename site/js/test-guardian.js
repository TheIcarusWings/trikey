// The signet test guardian's invite (test-guardian.html, docs/design/public-test-guardian.md). Builds the invite link
// from test-guardian.json with a fresh expiry, because the app refuses an invite that runs out more than 24 hours ahead
// (packages/protocol/src/pairing.ts, MAX_PAIRING_TTL_SEC) or has run out. The secret is published on purpose: the
// guardian gives each phone that uses it its own slot. The QR code is made here, by the vendored `qr` encoder.
import encodeQR from './vendor/qr-0.7.2.js';

// 23 hours, not 24: room for a phone whose clock is ahead.
const TTL_SEC = 23 * 3600;

function inviteLink(c, nowSec) {
  const q = new URLSearchParams();
  q.set('v', '1');
  q.set('npub', c.npub);
  for (const r of c.relays) q.append('relay', r);
  q.set('secret', c.secret);
  q.set('exp', String(nowSec + TTL_SEC));
  q.set('net', c.network);
  if (c.label) q.set('label', c.label);
  return `trikey://invite?${q.toString()}`;
}

const ready = (c) =>
  c && /^npub1[02-9ac-hj-np-z]{58}$/.test(c.npub) && /^[A-Za-z0-9_-]{43}$/.test(c.secret) &&
  Array.isArray(c.relays) && c.relays.length > 0 && c.relays.every((r) => /^wss:\/\/[^\s]+$/.test(r)) &&
  ['signet', 'testnet', 'regtest'].includes(c.network);

async function main() {
  let config;
  try {
    const res = await fetch('test-guardian.json', { cache: 'no-store' });
    config = res.ok ? await res.json() : undefined;
  } catch {
    config = undefined;
  }
  if (!ready(config)) {
    document.getElementById('down').hidden = false;
    return;
  }
  const link = inviteLink(config, Math.floor(Date.now() / 1000));
  document.getElementById('qr').innerHTML = encodeQR(link, 'svg', { ecc: 'medium', border: 2 });
  const copy = document.getElementById('copy');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link);
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Copy failed: scan the code instead';
    }
  });
  document.getElementById('invite').hidden = false;
}

main();
