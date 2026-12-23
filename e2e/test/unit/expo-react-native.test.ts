/**
 * The app's React Native is the version its Expo SDK is built for. A React Native minor release changes native APIs,
 * so a mismatch fails only deep in the iOS and Android builds (an AppDelegate method that no longer overrides, a
 * library that wants a newer compile SDK). Here it fails with the reason. A React Native upgrade comes with an Expo SDK
 * upgrade, in its own PR; .github/dependabot.yml leaves React Native's minor releases out of its grouped bumps.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { E2E_DIR } from '../../src/compose.js';

const ROOT = join(E2E_DIR, '..');
const require = createRequire(join(ROOT, 'apps', 'mobile', 'package.json'));
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;

describe('Expo and React Native', () => {
  it("the app pins the React Native version its Expo SDK is built for, and that's the one installed", () => {
    const expoDir = dirname(require.resolve('expo/package.json'));
    const expo = json(join(expoDir, 'package.json')) as { version: string };
    const expected = (json(join(expoDir, 'bundledNativeModules.json')) as Record<string, string>)['react-native'];
    const app = json(join(ROOT, 'apps', 'mobile', 'package.json')) as { dependencies: Record<string, string> };
    const installed = (json(require.resolve('react-native/package.json')) as { version: string }).version;
    const why = `Expo ${expo.version} is built for React Native ${expected}: upgrade the two together (npx expo install --fix after an Expo SDK bump)`;
    expect(app.dependencies['react-native'], why).toBe(expected);
    expect(installed, why).toBe(expected);
  });
});
