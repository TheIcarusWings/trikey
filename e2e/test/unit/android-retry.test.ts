/**
 * packaging/android/retry-download.sh: the Android build runs Gradle again when, and only when, it failed on a download
 * (.github/workflows/android-build.yml). Each case runs the script with a fake command that prints what Gradle printed
 * on a real failure, counting its attempts in a file.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { E2E_DIR } from '../../src/compose.js';

const ROOT = join(E2E_DIR, '..');
const SCRIPT = join(ROOT, 'packaging', 'android', 'retry-download.sh');

/**
 * Runs the script on a fake build that fails `failures` times printing `message`, then succeeds. Returns the exit
 * status, how many times the fake build ran, and the output.
 */
function run(message: string, failures: number, waits = '0 0'): { status: number | null; attempts: number; out: string } {
  const dir = mkdtempSync(join(tmpdir(), 'trikey-retry-'));
  const count = join(dir, 'count');
  writeFileSync(count, '0');
  const fake = join(dir, 'fake-build.sh');
  writeFileSync(
    fake,
    `#!/usr/bin/env bash
n=$(( $(cat "${count}") + 1 )); echo "$n" > "${count}"
echo "> Task :app:configure"
if [ "$n" -le ${failures} ]; then printf '%s\\n' "$FAKE_MESSAGE" >&2; echo "BUILD FAILED"; exit 1; fi
echo "BUILD SUCCESSFUL"
`,
    { mode: 0o755 },
  );
  const r = spawnSync('bash', [SCRIPT, fake], {
    env: { PATH: process.env['PATH'], FAKE_MESSAGE: message, TRIKEY_RETRY_WAITS: waits },
    encoding: 'utf8',
  });
  return { status: r.status, attempts: Number(readFileSync(count, 'utf8')), out: r.stdout + r.stderr };
}

// What Gradle printed when the runners' downloads failed, word for word.
const NDK = 'com.android.builder.sdk.InstallFailedException: Failed to install the following SDK components:\n      ndk;27.1.12297006 NDK (Side by side) 27.1.12297006';
const PLUGIN = "Plugin [id: 'org.gradle.toolchains.foojay-resolver-convention', version: '1.0.0'] was not found in any of the following sources:";
const GET = "> Could not GET 'https://repo.maven.apache.org/maven2/com/facebook/react/react-android/0.88.1/react-android-0.88.1.pom'. Received status code 502 from server: Bad Gateway";
const TIMEOUT = '> Could not resolve com.google.mlkit:barcode-scanning:17.3.0.\n   > Read timed out';

describe('retry-download.sh', () => {
  it('runs the build once when it succeeds', () => {
    expect(run(NDK, 0)).toMatchObject({ status: 0, attempts: 1 });
  });

  it('runs it again after a download failure: an NDK, a plugin, a dependency, a timeout', () => {
    for (const message of [NDK, PLUGIN, GET, TIMEOUT]) {
      const r = run(message, 1);
      expect(r, message).toMatchObject({ status: 0, attempts: 2 });
      expect(r.out).toContain('::warning title=Download failed, retrying::');
    }
  });

  it('gives up after three attempts, with the build’s own exit status', () => {
    expect(run(NDK, 5)).toMatchObject({ status: 1, attempts: 3 });
    expect(run(NDK, 2)).toMatchObject({ status: 0, attempts: 3 });
  });

  it('fails at once on anything that is not a download', () => {
    for (const message of [
      "e: file:///app/src/main/java/MainActivity.kt:12:5 Unresolved reference 'foo'.",
      'Execution failed for task :app:lintVitalRelease.',
      '> Could not resolve all files for configuration :app:releaseRuntimeClasspath.\n   > Could not find com.example:missing:1.0.',
      '',
    ]) {
      expect(run(message, 1), message).toMatchObject({ status: 1, attempts: 1 });
    }
  });

  it('keeps the build’s output', () => {
    const r = run(NDK, 1);
    expect(r.out.match(/BUILD FAILED/g)).toHaveLength(1);
    expect(r.out).toContain('BUILD SUCCESSFUL');
    expect(r.out).toContain('ndk;27.1.12297006');
  });

  it('waits only as long as TRIKEY_RETRY_WAITS says, and needs a command', () => {
    expect(run(NDK, 0, '')).toMatchObject({ status: 0, attempts: 1 });
    expect(run(NDK, 1, '')).toMatchObject({ status: 1, attempts: 1 });
    expect(spawnSync('bash', [SCRIPT], { encoding: 'utf8' }).status).toBe(2);
  });
});

describe('android-build.yml', () => {
  it('builds the APK through retry-download.sh, with the Gradle command unchanged', () => {
    const wf = parse(readFileSync(join(ROOT, '.github/workflows/android-build.yml'), 'utf8')) as {
      jobs: Record<string, { steps?: { name?: string; run?: string; 'working-directory'?: string }[] }>;
    };
    const steps = Object.values(wf.jobs).flatMap((j) => j.steps ?? []).filter((s) => s.run?.includes('./gradlew assembleRelease'));
    expect(steps).toHaveLength(1);
    expect(steps[0]!['working-directory']).toBe('apps/mobile/android');
    expect(steps[0]!.run).toMatch(/^\s*\.\.\/\.\.\/\.\.\/packaging\/android\/retry-download\.sh \.\/gradlew assembleRelease --no-daemon --stacktrace \\$/m);
  });
});
