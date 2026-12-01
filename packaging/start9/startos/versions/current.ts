import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  // <upstream version>:<StartOS wrapper revision>. The upstream version is the Trikey
  // release, and it equals the image tag in manifest/index.ts.
  version: '1.0.0:0',
  releaseNotes: {
    en_US:
      'Trikey 1.0. Open source and not independently audited: on mainnet, Trikey works only with your own guardian, behind a warning in the app, so use an amount you can afford to lose. In the guardian, nothing changes in how it guards your wallet: its web page no longer says "pre-alpha" ("not audited, open source" instead), and its libraries are updated. Update the guardian, then the app.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
