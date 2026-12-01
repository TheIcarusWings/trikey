/**
 * Every file that names the release version names the same one, and tools/release/bump.mjs moves them all, changing
 * nothing else (docs/releasing.md). A release PR that misses one fails here instead of shipping, say, an Umbrel package
 * that pulls the previous image.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { E2E_DIR } from '../../src/compose.js';

const ROOT = join(E2E_DIR, '..');
const FILES = [
  'package.json',
  'apps/guardian/package.json',
  'apps/mobile/package.json',
  'apps/mobile/app.json',
  'package-lock.json',
  'packaging/compose/docker-compose.yml',
  'packaging/umbrel/trikey-guardian/docker-compose.yml',
  'packaging/umbrel/trikey-guardian/umbrel-app.yml',
  'packaging/start9/startos/manifest/index.ts',
  'packaging/start9/startos/versions/current.ts',
];

function versionsIn(root: string): Record<string, string[]> {
  const read = (p: string) => readFileSync(join(root, p), 'utf8');
  const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
  // The image tag and the Umbrel version carry the release label: `-alpha` below 1.0.0, nothing from 1.0.0 (checked below).
  const image = /ghcr\.io\/theicaruswings\/trikey-guardian:(\d+\.\d+\.\d+(?:-alpha)?)(?![\w.-])/g;
  return {
    'package.json': [(JSON.parse(read('package.json')) as { version: string }).version],
    'apps/guardian/package.json': [(JSON.parse(read('apps/guardian/package.json')) as { version: string }).version],
    'apps/mobile/package.json': [(JSON.parse(read('apps/mobile/package.json')) as { version: string }).version],
    'apps/mobile/app.json': [(JSON.parse(read('apps/mobile/app.json')) as { expo: { version: string } }).expo.version],
    'package-lock.json': [lock.version, lock.packages['']!.version!, lock.packages['apps/guardian']!.version!, lock.packages['apps/mobile']!.version!],
    'packaging/compose/docker-compose.yml': [...read('packaging/compose/docker-compose.yml').matchAll(image)].map((m) => m[1]!),
    'packaging/umbrel/trikey-guardian/docker-compose.yml': [...read('packaging/umbrel/trikey-guardian/docker-compose.yml').matchAll(image)].map((m) => m[1]!),
    'packaging/umbrel/trikey-guardian/umbrel-app.yml': [/^version: "(\d+\.\d+\.\d+(?:-alpha)?)"$/m.exec(read('packaging/umbrel/trikey-guardian/umbrel-app.yml'))![1]!],
    'packaging/start9/startos/manifest/index.ts': [...read('packaging/start9/startos/manifest/index.ts').matchAll(image)].map((m) => m[1]!),
    'packaging/start9/startos/versions/current.ts': [/version: '(\d+\.\d+\.\d+):0'/.exec(read('packaging/start9/startos/versions/current.ts'))![1]!],
  };
}

/** The name a version is released under (tools/release/bump.mjs, release.yml): 0.x.y-alpha below 1.0.0, then plain. */
const label = (v: string) => (v.startsWith('0.') ? `${v}-alpha` : v);
/** The files whose version is the release label rather than the bare version. */
const LABELLED = new Set([
  'packaging/compose/docker-compose.yml',
  'packaging/umbrel/trikey-guardian/docker-compose.yml',
  'packaging/umbrel/trikey-guardian/umbrel-app.yml',
  'packaging/start9/startos/manifest/index.ts',
]);

function expectAt(root: string, version: string) {
  for (const [file, found] of Object.entries(versionsIn(root))) {
    expect(found.length, file).toBeGreaterThan(0);
    for (const x of found) expect(x, file).toBe(LABELLED.has(file) ? label(version) : version);
  }
}

function bumpCopy(next: string): string {
  const copy = mkdtempSync(join(tmpdir(), 'trikey-bump-'));
  for (const f of [...FILES, 'CHANGELOG.md']) cpSync(join(ROOT, f), join(copy, f), { recursive: true });
  execFileSync('node', [join(ROOT, 'tools/release/bump.mjs'), next], { env: { ...process.env, TRIKEY_ROOT: copy }, stdio: 'pipe' });
  return copy;
}

describe('the release version', () => {
  const current = versionsIn(ROOT)['package.json']![0]!;

  it('is the same in every file that names it', () => {
    expectAt(ROOT, current);
  });

  it('moves everywhere with tools/release/bump.mjs, and nothing else changes', () => {
    const [maj, min, patch] = current.split('.').map(Number);
    const next = `${maj}.${min}.${patch! + 1}`;
    const copy = bumpCopy(next);
    try {
      expectAt(copy, next);
      // Line by line, not by masking the version everywhere: from 1.0.0 the version also names dependencies in the
      // lockfile ("^1.0.0"), which a mask would hide or invent. A line may change only by the version moving on it.
      const moved = (line: string) => line.split(label(current)).join(label(next)).split(current).join(next);
      for (const f of FILES) {
        const before = readFileSync(join(ROOT, f), 'utf8').split('\n');
        const after = readFileSync(join(copy, f), 'utf8').split('\n');
        expect(after.length, f).toBe(before.length);
        const changed = before.flatMap((line, i) => (after[i] === line ? [] : [{ line: i + 1, before: line, after: after[i] }]));
        expect(changed.length, f).toBeGreaterThan(0);
        for (const c of changed) expect(c.after, `${f}:${c.line}`).toBe(moved(c.before));
      }
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  });

  it('drops -alpha from the image and the Umbrel version from 1.0.0', () => {
    // From a 0.x version, the bump to 1.0.0; once at 1.0.0 or later, the bump to the next major.
    const target = current.startsWith('0.') ? '1.0.0' : `${Number(current.split('.')[0]) + 1}.0.0`;
    const copy = bumpCopy(target);
    try {
      expectAt(copy, target);
      expect(readFileSync(join(copy, 'packaging/umbrel/trikey-guardian/umbrel-app.yml'), 'utf8')).toContain(`\nversion: "${target}"\n`);
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  });

  it('is tagged by release.yml with the same rule', () => {
    const workflow = readFileSync(join(ROOT, '.github/workflows/release.yml'), 'utf8');
    expect(workflow).toContain('[[ "${version}" == 0.* ]] && label="${version}-alpha"');
    expect(workflow).toContain('tag="v${label}"');
    expect(workflow).toContain('awk -v v="## [${label}] "');
  });
});

describe('the workspace packages', () => {
  // A range such as ^0.1.0 on one of our own packages stops matching when bump.mjs moves it past 0.x: npm ci then
  // looks for @trikey/guardian on the public registry and every CI job fails (the 1.0.0 release PR, #367). "*" always
  // means "the one in this workspace".
  it('depend on each other with "*", in every package.json and in the lockfile', () => {
    const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8')) as {
      packages: Record<string, Record<string, unknown>>;
    };
    const kinds = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] as const;
    const found: string[] = [];
    for (const [where, pkg] of Object.entries(lock.packages)) {
      if (where.includes('node_modules/')) continue; // the workspaces themselves, not installed packages
      for (const kind of kinds) {
        for (const [name, range] of Object.entries((pkg[kind] ?? {}) as Record<string, string>)) {
          if (name.startsWith('@trikey/')) found.push(`${where || '(root)'} ${kind} ${name}@${range}`);
        }
      }
    }
    expect(found.length).toBeGreaterThan(10);
    expect(found.filter((f) => !f.endsWith('@*'))).toEqual([]);
    for (const where of Object.keys(lock.packages).filter((w) => w && !w.includes('node_modules/'))) {
      const pkg = JSON.parse(readFileSync(join(ROOT, where, 'package.json'), 'utf8')) as Record<string, unknown>;
      for (const kind of kinds) {
        for (const [name, range] of Object.entries((pkg[kind] ?? {}) as Record<string, string>)) {
          if (name.startsWith('@trikey/')) expect(range, `${where}/package.json ${kind} ${name}`).toBe('*');
        }
      }
    }
  });
});
