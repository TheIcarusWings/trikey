/**
 * The signet test guardian's page (site/test-guardian.html, docs/design/public-test-guardian.md): the vendored QR
 * encoder is the locked `qr` package byte for byte, the page passes the site checks, and the link it builds is an
 * invite the app accepts.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decodeInviteUri, generatePairingSecret } from '@trikey/protocol';
import { npubEncode } from 'nostr-tools/nip19';
import { SITE_DIR } from '../../../tools/site/build-blog.mjs';
import { checkPage } from '../../../tools/site/check-site.mjs';

const require = createRequire(import.meta.url);

describe('site/test-guardian.html', () => {
  it('vendors qr 0.7.2 unchanged', () => {
    const lock = JSON.parse(readFileSync(join(SITE_DIR, '..', 'package-lock.json'), 'utf8'));
    expect(lock.packages['node_modules/qr'].version).toBe('0.7.2');
    const upstream = readFileSync(require.resolve('qr'), 'utf8');
    const vendored = readFileSync(join(SITE_DIR, 'js/vendor/qr-0.7.2.js'), 'utf8');
    expect(vendored.slice(vendored.indexOf('*/\n') + 3)).toBe(upstream);
  });

  it('passes the site checks', () => {
    expect(checkPage(SITE_DIR, 'test-guardian.html', readFileSync(join(SITE_DIR, 'test-guardian.html'), 'utf8'))).toEqual([]);
  });

  it('builds an invite the app accepts, on a test network only', async () => {
    const config = JSON.parse(readFileSync(join(SITE_DIR, 'test-guardian.json'), 'utf8'));
    expect(['signet', 'testnet']).toContain(config.network);
    const src = readFileSync(join(SITE_DIR, 'js/test-guardian.js'), 'utf8');
    // The page's own link builder, run against a filled-in config.
    const build = new Function(`${src.slice(src.indexOf('const TTL_SEC'), src.indexOf('const ready'))}; return inviteLink;`)() as (
      c: unknown,
      now: number,
    ) => string;
    const now = 1_800_000_000;
    const pub = 'a'.repeat(64);
    const secret = generatePairingSecret();
    const link = build({ ...config, npub: npubEncode(pub), relays: ['wss://relay.trikey.app'], secret }, now);
    const p = decodeInviteUri(link, now);
    expect(p).toMatchObject({ guardianPubkey: pub, secret, network: config.network, relays: ['wss://relay.trikey.app'] });
    expect(p.expiresAt - now).toBeLessThan(24 * 3600);
  });
});
