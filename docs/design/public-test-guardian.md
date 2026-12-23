# The public signet test guardian

Status: built (guardian public test mode, the site page, the server runbook). Not yet running: the owner deploys it
(packaging/test-guardian/README.md).

## Why

Trying Trikey today takes an Umbrel, a Start9 or Docker, and a signet node, before a tester sees a single payment. Most
people who would test it stop there. A guardian the project runs on signet lets anyone with a hardware wallet and
Trikey Test try the whole 2-of-3 (payments, the daily limit, Delay & Notify, a recovery) in a few minutes, and only
then decide whether to run their own.

## What it is

The ordinary guardian with family hosting (docs/design/family-hosting.md), plus **public test mode**:

- `TRIKEY_PUBLIC_TEST_INVITE` holds one invite secret, **published** on trikey.app/test-guardian. Any phone that
  shows it in `hosted.prepare` gets **its own slot**, bound to that phone's nostr key from the start, with its own
  `slotId` and so its own key 3 (`trikey/key3-hosted/v1`). Nothing else changes: the same hosted engine, rules,
  limits, recovery and alerts as a family guest.
- The slot is stored under the hash of a random secret nobody knows (`invite.public`); only the published secret
  together with the bound phone reaches it (`HostingRegistry.check`). After pairing, the phone is known by its own key,
  as every guest is, so rotating or withdrawing the secret never touches testers already paired.
- Limits: `PUBLIC_TEST_MAX_WALLETS` hosted wallets (default 50, at most 500; active and open slots together) and
  `PUBLIC_TEST_NEW_PER_HOUR` new slots an hour (default 20). An open slot runs out after 24 hours like any invite, and
  one never paired is forgotten a week later, so the file does not grow with every visitor. A request that would fail
  anyway (locked, wrong network, a phone already known here, broken entropy) uses up no slot. The owner's own four
  pending invites are separate.
- The guardian needs no wallet of its own.
- **No app change.** The app already joins someone else's guardian from an invite (the `family-hosting` feature, at the
  `test` stage, so in Trikey Test only). The site builds the invite link in the browser with a fresh expiry (the app
  refuses one more than 24 hours ahead) and shows its QR code, made by the vendored `qr` encoder; the site still loads
  nothing from other sites.

## Never on mainnet

The guardian refuses to start with `TRIKEY_PUBLIC_TEST_INVITE` on mainnet (config.ts), and the hosting service ignores
the setting on mainnet even in a config built by hand (service.ts). This is the line that matters: on signet the
project holding key 3 is a demo of the product; on mainnet it would be the custodial-adjacent service Trikey exists not
to be ("no company holds a key", DESIGN.md). A hosted guardian for real money, if it ever comes, is a separate decision
with its own design.

## What testers are told

The page says, before the code: signet only and worthless coins; it may be wiped at any time, and then key 3 is gone
(the phone and the hardware wallet still hold two of three); the project holds key 3 here and sees the test wallet's
coins and payments, as any guardian sees its wallet's; limited room. The app's own invite screen then says what a host
can and cannot do, as for any family invite.

## Threats, and what limits them

| Threat | Limit |
|---|---|
| Someone fills every slot | The wallet cap and the hourly limit; open slots run out in 24 hours. The owner can raise the cap, rotate the secret or wipe. Signet only, so the cost is testers waiting. |
| Someone floods the disk with slots | One slot per phone key, the hourly limit, and unpaired slots forgotten after a week. |
| A tester reaches another tester's wallet | The same isolation as family guests: each slot has its own engine and key 3, and requests route by the phone's key. Covered by the family-hosting tests and hosting-public.e2e.test.ts. |
| The published secret leaks | It is public by design and cannot move coins; it only opens a slot. |
| The server is compromised | Signet keys only. The owner wipes it and tells testers. |
| Testers treat it as a real service | The page's disclosure, signet only, no backups, and the guardian refuses mainnet. |

## Code

- `apps/guardian/src/config.ts`: `parsePublicTest` (the settings, mainnet refusal).
- `apps/guardian/src/hosting/registry.ts`: `openPublic`, `isPublicSecret`, the public branch of `check`, forgetting
  unpaired public slots in `expire`, `maxWallets`.
- `apps/guardian/src/hosting/handlers.ts`: `hosted.prepare` opens the phone's slot after the usual checks;
  `hosted.pair` uses the configurable cap.
- `site/test-guardian.html`, `site/js/test-guardian.js`, `site/test-guardian.json` (filled in by the owner).
- `packaging/test-guardian/`: the runbook and the compose override.
- Tests: `apps/guardian/test/hosting-public.test.ts`, `hosting-public.e2e.test.ts`,
  `e2e/test/unit/site-test-guardian.test.ts`.
