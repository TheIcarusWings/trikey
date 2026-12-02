/**
 * From 1.0, nothing Trikey shows or publishes calls it "pre-alpha": not the apps, the guardian's page, the site and
 * its blog, the store listings or the release notes. The word may stay only where it is history or 0.x behaviour,
 * listed below with the reason. A new mention anywhere else fails here, so a status line copied from an old post or
 * an old screen can't bring it back.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { E2E_DIR } from '../../src/compose.js';

const ROOT = join(E2E_DIR, '..');

/** Files that may say it, and why. Each must still say it (a stale entry fails), so the list stays short. */
const ALLOWED_FILES: Record<string, string> = {
  'CHANGELOG.md': 'the sections of the 0.x releases, which were pre-alpha',
  'docs/beta-checklist.md': 'the pre-1.0 plan, kept as a record',
  'docs/design/family-hosting.md': 'a design record written during the pre-alpha',
  'docs/design/redesign-review.md': 'a design review written during the pre-alpha',
  'docs/design/savings-and-limit-off.md': 'a design record written during the pre-alpha',
  'packaging/android/apk-release-notes.sh': 'the notes a 0.x build still writes (below 1.0.0)',
  'e2e/test/unit/release-workflows.test.ts': 'tests of those 0.x notes, and that 1.0 notes never say it',
  'e2e/test/unit/no-pre-alpha.test.ts': 'this test',
  // The closing line is also spoken and burned into the video: it changes when the films are re-exported.
  'site/media/films/v1-three-keys.vtt': 'captions of a film that says it on screen',
  'site/media/films/v2-stolen-phone.vtt': 'captions of a film that says it on screen',
  'site/media/films/v3-lost-phone.vtt': 'captions of a film that says it on screen',
};
/** Folders of dated reports. */
const ALLOWED_PREFIXES: Record<string, string> = {
  'docs/seo/': 'weekly SEO reports, each dated',
};

const mentions = (): string[] => {
  // git grep: every tracked file (no node_modules, no build output); -I skips binaries such as the films themselves.
  let out = '';
  try {
    out = execFileSync('git', ['grep', '-I', '-i', '-l', 'pre-alpha'], { cwd: ROOT, encoding: 'utf8' });
  } catch (e) {
    if ((e as { status?: number }).status !== 1) throw e; // 1 means no match
  }
  return out.split('\n').filter(Boolean);
};

describe('"pre-alpha"', () => {
  const found = mentions();

  it('appears only in history and 0.x files', () => {
    const allowed = (f: string) => f in ALLOWED_FILES || Object.keys(ALLOWED_PREFIXES).some((p) => f.startsWith(p));
    expect(found.filter((f) => !allowed(f))).toEqual([]);
  });

  it('is still in every file allowed to say it (remove an entry once its file no longer does)', () => {
    for (const f of Object.keys(ALLOWED_FILES)) {
      expect(readFileSync(join(ROOT, f), 'utf8').toLowerCase(), f).toContain('pre-alpha');
    }
  });

  it('is not in what the apps show, the site or the store listings, whatever the list above says', () => {
    const shown = /^(apps\/|packages\/[^/]+\/src\/|site\/(?!media\/films\/)|zapstore\.yaml$|packaging\/zapstore\/|packaging\/umbrel\/|packaging\/start9\/|README\.md$|SECURITY\.md$)/;
    expect(found.filter((f) => shown.test(f))).toEqual([]);
  });
});
