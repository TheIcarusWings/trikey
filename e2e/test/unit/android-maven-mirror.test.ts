/**
 * packaging/android/maven-central-mirror.gradle: in CI the Android build fetches Maven Central's files from Google's
 * mirror of it, because Maven Central rate-limits GitHub's runners (.github/workflows/android-build.yml). Only Maven
 * Central is mirrored, only CI installs the script, and the Gradle command stays the one in packaging/VERIFY.md.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { E2E_DIR } from '../../src/compose.js';

const ROOT = join(E2E_DIR, '..');
const SCRIPT = join(ROOT, 'packaging', 'android', 'maven-central-mirror.gradle');
const MIRROR = 'https://maven-central.storage-download.googleapis.com/maven2/';

type Step = { name?: string; run?: string; uses?: string; 'working-directory'?: string };

function buildSteps(): Step[] {
  const wf = parse(readFileSync(join(ROOT, '.github/workflows/android-build.yml'), 'utf8')) as {
    jobs: Record<string, { steps?: Step[] }>;
  };
  return Object.values(wf.jobs).flatMap((j) => j.steps ?? []);
}

describe('android-build.yml', () => {
  it('installs the mirror init script before the Gradle build, without changing the Gradle command', () => {
    const steps = buildSteps();
    const install = steps.findIndex((s) => s.run?.includes('packaging/android/maven-central-mirror.gradle'));
    const build = steps.findIndex((s) => s.run?.includes('./gradlew assembleRelease'));
    expect(install).toBeGreaterThanOrEqual(0);
    expect(build).toBeGreaterThan(install);
    expect(steps[install]!.run).toMatch(/\/init\.d/);
    expect(steps[build]!.run).not.toMatch(/init-script|maven-central-mirror|googleapis/);
  });

  it('is the only place the mirror is used: the app, VERIFY.md and the other workflows never name it', () => {
    const grep = spawnSync('git', ['grep', '-l', '-I', '-e', 'maven-central-mirror', '-e', 'storage-download.googleapis'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    const files = grep.stdout.split('\n').filter(Boolean).sort();
    expect(files.every((f) => !f.startsWith('apps/') && f !== 'packaging/VERIFY.md')).toBe(true);
    expect(files.filter((f) => f.startsWith('.github/'))).toEqual(['.github/workflows/android-build.yml']);
  });
});

describe('maven-central-mirror.gradle', () => {
  const script = readFileSync(SCRIPT, 'utf8');

  it("points Maven Central's hosts, and only those, at Google's mirror", () => {
    expect(script).toContain(`def MIRROR = '${MIRROR}'`);
    expect(script).toMatch(/def CENTRAL_HOSTS = \['repo\.maven\.apache\.org', 'repo1\.maven\.org'\] as Set/);
    expect(script).not.toMatch(/dl\.google\.com|plugins\.gradle\.org/);
  });

  const gradle = spawnSync('gradle', ['--version'], { encoding: 'utf8' }).status === 0;

  // A small composite build shaped like the app's: the app's settings declare no plugin repositories (as Expo's
  // don't) and include a plugin build that declares its own (as React Native's does: mavenCentral, google, the portal);
  // projects declare repositories in buildscript and later, after their build files ran.
  it.skipIf(!gradle)(
    'puts the mirror first, keeps the default portal for the app, and rewrites only Maven Central',
    () => {
      const dir = mkdtempSync(join(tmpdir(), 'trikey-mirror-'));
      mkdirSync(join(dir, 'sub'));
      mkdirSync(join(dir, 'plugin-build'));
      writeFileSync(
        join(dir, 'plugin-build', 'settings.gradle.kts'),
        `pluginManagement { repositories { mavenCentral(); google(); gradlePluginPortal() } }
rootProject.name = "plugin-build"
gradle.settingsEvaluated { pluginManagement.repositories.forEach { println("PLUGINS plugin-build \${(it as MavenArtifactRepository).url}") } }`,
      );
      writeFileSync(
        join(dir, 'plugin-build', 'build.gradle.kts'),
        `repositories { maven { url = uri("https://repo1.maven.org/maven2") } }
tasks.register("urls") { doLast { project.repositories.forEach { println("REPO plugin-build \${(it as MavenArtifactRepository).url}") } } }`,
      );
      writeFileSync(
        join(dir, 'settings.gradle'),
        `pluginManagement { includeBuild('plugin-build') }
include 'sub'
rootProject.name = 'app'
gradle.settingsEvaluated { s -> s.pluginManagement.repositories.each { println "PLUGINS app \${it.url}" } }`,
      );
      writeFileSync(
        join(dir, 'build.gradle'),
        `buildscript { repositories { google(); maven { url 'https://repo.maven.apache.org/maven2/' } } }
allprojects { repositories { google(); mavenCentral(); maven { url 'https://example.org/m2' } } }
subprojects { afterEvaluate { repositories { mavenCentral() } } }
tasks.register('urls') {
  dependsOn gradle.includedBuild('plugin-build').task(':urls')
  doLast {
    buildscript.repositories.each { println "REPO buildscript \${it.url}" }
    allprojects.each { p -> p.repositories.each { println "REPO \${p.path} \${it.url}" } }
  }
}`,
      );
      writeFileSync(join(dir, 'sub', 'build.gradle'), '');
      const r = spawnSync('gradle', ['-q', '--offline', '--no-daemon', '--init-script', SCRIPT, 'urls'], {
        cwd: dir,
        encoding: 'utf8',
      });
      expect(r.status, r.stderr).toBe(0);
      const lines = r.stdout.split('\n');
      const GOOGLE = 'https://dl.google.com/dl/android/maven2/';
      const PORTAL = 'https://plugins.gradle.org/m2';
      // Plugin repositories, in the order Gradle tries them.
      expect(lines.filter((l) => l.startsWith('PLUGINS app '))).toEqual([`PLUGINS app ${MIRROR}`, `PLUGINS app ${PORTAL}`]);
      expect(lines.filter((l) => l.startsWith('PLUGINS plugin-build '))).toEqual(
        [MIRROR, MIRROR, GOOGLE, PORTAL].map((u) => `PLUGINS plugin-build ${u}`),
      );
      expect(lines.filter((l) => l.startsWith('REPO ')).sort()).toEqual(
        [
          `REPO plugin-build ${MIRROR}`,
          `REPO buildscript ${GOOGLE}`,
          `REPO buildscript ${MIRROR}`,
          `REPO : ${GOOGLE}`,
          `REPO : ${MIRROR}`,
          'REPO : https://example.org/m2',
          `REPO :sub ${GOOGLE}`,
          `REPO :sub ${MIRROR}`,
          'REPO :sub https://example.org/m2',
          `REPO :sub ${MIRROR}`,
        ].sort(),
      );
    },
    180_000,
  );
});
