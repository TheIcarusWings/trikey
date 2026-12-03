# Trikey Guardian

Key 3 of a Trikey 2-of-3 wallet, running on the user's own Umbrel or Start9, or on plain
Docker (`packaging/compose/`). It
co-signs phone payments under a daily limit, runs Delay & Notify recovery, and
talks to the phone and alert contacts over nostr. See `DESIGN.md` at the repository
root for the why, `packages/protocol/PROTOCOL.md` for the wire protocol and
`apps/guardian-web/API.md` for the web UI's API.

## Do not expose it

Keep the HTTP port behind the platform's authenticating proxy (Umbrel's
`app_proxy`, Start9's interface), and do not publish it on the LAN or the
internet: a DNS-rebinding page in the user's browser would pass its same-origin
checks. The web API also has sessions of its own (since the 2026-10 security
review, because other apps' containers on the box can likely reach the port
directly): every endpoint but the reduced `GET /api/status` and first-run setup
needs a session, which only the unlock passphrase opens (`POST /api/session`;
`apps/guardian-web/API.md`): the cookie and the session's secret in `X-Trikey-Session`
together, because the browser sends the cookie to every app on the same host
(`src/http/sessions.ts`).

Until it is set up, setup also needs a one-time setup code on every platform
(`src/http/setup-code.ts`; security review 2026-11, finding 3), because the platform's login
guards only its own path and other containers on the box reach the port directly: the code
is printed in the log (new at every start), or handed in by the platform
(`TRIKEY_SETUP_CODE`, Start9's Show Setup Code action). Requests from the platform's login
proxy (`TRIKEY_TRUSTED_PROXY`, by the socket's address: `src/http/trusted-proxy.ts`) need
none, so on Umbrel the owner does not see it. A request that changes something without
`Origin` or `Sec-Fetch-Site` is accepted only from the guardian's own container or that
proxy. `packaging/compose/` publishes the port on `127.0.0.1` by default. A DNS-rebinding page reaches only what a signed-out
client does: its origin is not the guardian's, so it gets no session cookie.

Network use: outbound `wss://` to the nostr relays chosen at setup (and alert
contacts' NIP-17 inbox relays, `wss://` only), TCP or TLS to the Electrum server (plain
TCP only to a loopback, private or link-local address) and optionally HTTP to Bitcoin Core. The only inbound traffic is HTTP
on `PORT`.

## Running

```sh
node --import tsx apps/guardian/src/main.ts
```

| Variable | Default | |
|---|---|---|
| `PORT` | `3000` | HTTP (web UI and `/api`) |
| `TRIKEY_DATA_DIR` | `/data` | State, see below |
| `TRIKEY_WEB_DIR` | none | The built web UI (`apps/guardian-web/dist`) |
| `ELECTRUM_HOST`, `ELECTRUM_PORT` | none, `50001` (`50002` with TLS) | The Electrum server (Electrs, Fulcrum). Without it, recoveries cannot complete. Plain TCP goes only to an address on the box or the owner's network (loopback, 10/8, 172.16/12, 192.168/16, 100.64/10, fc00::/7, link-local), checked after resolving the name; anything else needs TLS. |
| `ELECTRUM_TLS` | `0` | `1`: TLS, the certificate checked against the public CAs (and `NODE_EXTRA_CA_CERTS`) and the host name |
| `ELECTRUM_TLS_CERT_SHA256` | none | With TLS: accept exactly the certificate with this SHA-256 fingerprint (64 hex digits, colons allowed), for self-signed certificates. Compared before anything is sent. |
| `ELECTRUM_ALLOW_PUBLIC_PLAINTEXT` | `0` | `1` allows plain TCP to an address on the internet |
| `CHAIN_SOURCE` | `electrum` | `electrum` (the Electrum server of `ELECTRUM_*`), `core` (Bitcoin Core alone through a watch-only wallet, `BITCOIN_RPC_*`; `BITCOIN_CORE_WALLET`, default `trikey-guardian`) or `public` (`PUBLIC_ELECTRUM_SERVER`: a listed id or `host:port`, default the network's first; `PUBLIC_ELECTRUM_CERT_SHA256`). The first choice: the web UI's Settings > Server overrides it (`chain-source.json`). `src/chain/source.ts` |
| `BITCOIN_RPC_ALLOW_PUBLIC` | `0` | `1` allows plain RPC to an address on the internet (Bitcoin Core's RPC has no TLS). Either way a host name is resolved at every call, every address it resolves to is checked (never link-local), the request goes to the checked address, and redirects are refused (`src/chain/bitcoind.ts`) |
| `TRIKEY_PLATFORM` | `docker` | `umbrel`, `start9` or `docker`: which platform (the words of the first-run screen). On every one, first-run setup needs the setup code, except from `TRIKEY_TRUSTED_PROXY`. The Umbrel and Start9 packages set theirs. |
| `TRIKEY_TRUSTED_PROXY` | none | The platform's login proxy, which needs no setup code and may send header-less requests: comma-separated `gateway` (the container's default gateway, where umbrelOS 2's app gateway connects from), host names (only for a platform that creates a fixed, legitimate holder of the name before the guardian starts: checked at startup, never trusted if they named no address or more than one then, afterwards resolved at every request and trusted only while they name one address in total) and IP addresses. The Umbrel package sets `gateway`; set it only to an address nothing else can connect from. |
| `TRIKEY_SETUP_CODE` | none | The setup code to ask for (16 Crockford base32 characters), instead of a new one at every start. The Start9 package sets it and shows it in an action. |
| `TRIKEY_RELAYS` | built-in list | Optional: the relays the first-run screen offers, comma-separated, 1 to 8 |
| `BITCOIN_RPC_HOST`, `_PORT`, `_USER`, `_PASS` | none | Optional: sync progress, a broadcast fallback, and the silent payment scanner (`getblock <hash> 3`; without them `sp.*` answers `1700`). Prefer a restricted `rpcauth` user with `rpcwhitelist`: the calls it needs are `RPC_METHODS` (and `RPC_METHODS_CORE_ALONE` for Bitcoin Core alone) in `src/chain/bitcoind.ts`, and DESIGN.md "The node's RPC credential" has the lines to copy |
| `BITCOIN_NETWORK` | `bitcoin` | `bitcoin`, `testnet`, `signet`, `regtest`; also `mainnet`, `main`, `testnet3`, `testnet4`, `test` |
| `TRIKEY_LOG_LEVEL` | `info` | `debug` for more |
| `TRIKEY_EXTRA_ENTROPY` | none | Optional: 32 bytes as 64 hex characters, mixed into every new setup seed with the OS draw and the browser's entropy (`trikey/guardian-seed/v1`, DESIGN.md "Entropy"). The Umbrel package sets it to the app's `APP_SEED`. Any other non-empty value is hashed to 32 bytes (SHA-256); it never stops the guardian from starting. Never logged; removed from the process environment once read. |
| `FAMILY_HOSTING` | on | `false` turns hosting guests' wallets off (docs/design/family-hosting.md): no invites in the web UI, and guests' requests are dropped like a stranger's |
| `TRIKEY_PUBLIC_TEST_INVITE` | none | Public test mode (docs/design/public-test-guardian.md): a published invite secret (32 random bytes, base64url, 43 characters) that any phone can use to have a wallet hosted here, each phone in its own slot with its own key 3. Refused on mainnet and with `FAMILY_HOSTING=false`. For the project's signet test guardian; never for a guardian with real money |
| `PUBLIC_TEST_MAX_WALLETS` | `50` | With `TRIKEY_PUBLIC_TEST_INVITE`: hosted wallets at most (1 to 500), open slots included |
| `PUBLIC_TEST_NEW_PER_HOUR` | `20` | With `TRIKEY_PUBLIC_TEST_INVITE`: new testers' slots per hour at most (1 to 1000) |
| `SP_SCAN_THREADS` | cores - 1, at least 1 | Worker threads for the silent payment scanner, 1 to 64. `1` scans in the main thread, without workers. Lower it to leave more of the box to Bitcoin Core during a first scan. |

For the web UI's dev server (`VITE_API=http`), run the guardian with `PORT=8787` or
set `GUARDIAN_API_PROXY`.

The guardian refuses to start if `BITCOIN_NETWORK` differs from the network key 3
or the paired wallet was created for.

## State

All files in `TRIKEY_DATA_DIR` are mode 0600 and written atomically.

| File | Holds |
|---|---|
| `keystore.json` | The setup seed key 3 comes from (made from the OS draw, the setup browser's entropy and `TRIKEY_EXTRA_ENTROPY`: `trikey/guardian-seed/v1`): a BIP39 seed encrypted with XChaCha20-Poly1305 under Argon2id(passphrase), m = 64 MiB, t = 3, p = 1. A wallet paired with the phone's contribution (`pair.prepare` `entropy`) gets key 3 from this seed and that contribution (`trikey/key3/v1`, `src/keystore.ts`); the contribution is kept with the registration in `guardian-state.json`. Never overwritten, except by the web UI's reset, which replaces key 3 on purpose. There is no backup, by design. |
| `nostr-identity.json` | The guardian's nostr key, **unencrypted** so a locked guardian can still answer the phone and send alerts (trade-off in `src/identity.ts`). |
| `guardian-state.json` | The policy engine, format version 2: the active wallet (registration, rules, limit accounting, recovery access grants), retired wallets, recoveries, activity. A version-1 file (one wallet) is migrated when it is loaded and written back as version 2. |
| `service.json` | Relays, the paired phone's name, co-signed sweeps and their broadcast state, the service log, recently handled request ids. (Recovery access grants used to live here; they are moved into the engine on start.) |
| `wallets.json`, `wallets/<slotId>/` | The owner's own wallets after the first (`src/wallets/`, docs/design/multi-wallet.md): the registry (each wallet's slot, BIP 48 account, name; every account ever used), and per wallet its engine state (`guardian-state.json`, the same format as the first wallet's) and co-signed sweeps (`service.json`). Key 3 of each is the first pairing's key 3 seed at the wallet's account, so nothing new is secret. Absent until the owner adds a wallet: the first wallet's files never change for it. |
| `live-wallet.json` | The live wallet (`src/live-wallet.ts`): per wallet, which transactions a `wallet_tx` alert announced (unconfirmed or confirmed), so a restart repeats none, and the alerts no relay took yet. Txids and amounts only, nothing secret. |
| `unlock-throttle.json` | Failed web unlock attempts (exponential backoff after 3, up to 1 hour). |
| `unlock-throttle-phone.json`, `reset-throttle.json`, `session-throttle.json` | The same for the phone's `guardian.unlock` (which also stops after 5 failures in a row until a web unlock), the web UI's reset and its sign-in: each entry point has its own count, so none can starve another. |
| `silent-payments.json` | The silent payment scanner: the paired phone's registration (B_spend, labels, birth height, the scan key **encrypted**), the last scanned blocks' hashes (for reorgs) and the matches. No spending key. |
| `silent-payments-key.json` | The random key the scan key is encrypted under, **not** under the passphrase, so scanning goes on while the guardian is locked (the scan key finds payments, it cannot spend them; see `src/silent/service.ts`). |
| `notifications.json` | Email, ntfy, webhook and Telegram alerts (`src/notify/`, docs/design/notifications.md): the guardian's name in messages, the owner's email account, the Telegram bot, the channels, their health, and the outbox of messages still being retried (7 days). Every secret in it (the app password, ntfy topics and tokens, webhook URLs and secrets, the Telegram bot token) is **sealed**. |
| `notifications-key.json` | The random key those secrets are sealed under, **not** under the passphrase, so alerts go out while the guardian is locked (the same trade-off as the nostr key; see `src/notify/secrets.ts`). |

After every start the guardian is locked: key 3 is decrypted only by an unlock
(web UI or `guardian.unlock` from the paired phone) and kept only in memory.

## What the mobile app needs to know

`@trikey/wallet` implements all of this; this is the contract it relies on.

- **Pairing** is `pair.prepare` then `pair` with the secret from the QR code
  (PROTOCOL.md, "Pairing"). Keys in the descriptor are in the order phone,
  hardware wallet, guardian, all at BIP 48 `m/48'/<coin>'/0'/2'`; the wallet
  id is the descriptor's `MultisigWallet.fingerprint()`.
- **The hardware authorization key** (the single-sig key that signs the
  pairing proof and every approval with BIP 137) is the hardware wallet's key
  at `m/48'/<coin>'/0'/2'/0/0`, below its multisig account by non-hardened
  steps. The guardian requires such a path (anything else is refused at
  pairing and at `hardware.confirm`) and checks that the key derives from the
  hardware xpub in the descriptor. A new phone without a backup must find the
  same key again, so the path is fixed, not chosen. High-S BIP 137 signatures
  are refused.
- **Rules**: on mainnet at least one alert contact is required (pairing, and
  every `policy.update`); test networks allow none and `policy.get` /
  `guardian.status` then carry `warnings: ["no_alert_contacts"]`.
- **Chain data** comes from the guardian, never from public servers:
  `wallet.sync`, `tx.get`, `tx.broadcast` and `fees.estimate` work while the
  guardian is locked, for the paired phone only. `tx.broadcast` relays only
  transactions that spend the wallet's own coins, or sweep the wallet it
  replaced into it (below), at most 20 per 10 minutes per phone. Alerts and
  `guardian.status` carry `atMs` (milliseconds) next to the seconds.
- **Live wallet** (`features: ["live_wallet"]`): the guardian subscribes to the
  wallet's scripts on its Electrum server (or polls Bitcoin Core's watch-only
  wallet every 5 s) and sends `wallet_tx` `{ txid, direction, amountSats,
  feeSats?, confirmations, wallet }` when a transaction touching the wallet or
  Savings first appears and once when it confirms, from any device. Show it at
  once, then `wallet.sync` for the coins (now answered in milliseconds).
- **Co-signing** (`sign`) needs `nonWitnessUtxo` on every input, the phone's
  signature alone, and an unlocked guardian; the daily limit counts outflow
  plus fee over a rolling 24 h. `guardian.status.dailyLimit` is the count.
  Change counts as change only up to 20 past the chain's high-water mark (the
  highest index seen used or co-signed; `wallet.sync` raises it to what it
  finds), so take change and self-transfer addresses from `wallet.sync`'s
  `nextChangeIndex` / `nextReceiveIndex`. The guardian refuses to co-sign while
  its clock is more than 3 h ahead of the chain (`1501`, `clock_ahead_of_chain`) or
  more than 3 h behind it (`1501`, `clock_behind_chain`).
  Refused `sign` / `recovery.start` / `recovery.update` are rate limited per
  sender (30 per 10 minutes, then `RateLimited`).
- **Recovery without the old phone or a backup**: the new phone's nostr key
  is unknown here, so the hardware wallet vouches for it with a
  `recovery.access` signature over the guardian's and the new phone's nostr
  keys. That phone may then read the wallet and start a recovery for the
  access period (at most 24 h, renewable); every grant appears in the activity
  log. When the recovery code names the wallet (`wallet=`), or when renewing,
  sign the version-2 text bound to the wallet id. The sweep must spend every
  coin and keep the surviving key; `recovery.start` needs the guardian's chain
  data (`1501` without it). Coins that arrive after the start are added with
  `recovery.update` (same destination, a superset of the inputs, the delay runs
  on). The delay ends when the guardian's clock, the chain's median time past
  and the block count (144 per day, 1 on regtest) all agree.
- **Unlocking from the phone** (`guardian.unlock`) is refused (`1101` with
  `data.reason`) after 5 wrong passphrases in a row until the web UI unlocks
  (`phone_unlock_disabled`), and while a recovery the phone did not start runs
  (`recovery_pending`). `guardian.lock` always works.
- **After a restart** a state-changing request the guardian handled before
  can come back as `1501`: re-read the state and send a new request if the
  change is not there.
- **After a recovery the guardian guards the new wallet** (PROTOCOL.md,
  "Wallet rotation"), once the sweep is broadcast: the phone that sent
  `recovery.start` is now the paired phone and gets a `wallet_adopted`
  alert; `guardian.status` carries the new `walletId`. Before any hardware
  approval the phone must send `hardware.confirm` with the authorization
  key and a fresh pairing proof over the new wallet id (until then `1209`).
  The old wallet is retired: everything for it is refused (`1004`).
- **Replace guardian**: `wallet.retire` with a `retire-wallet` approval on
  the old guardian (if it still runs), then pair the new guardian as usual
  with a new descriptor (`replacesWalletId` names the old one). Send the old
  wallet's descriptor as `replacesDescriptor` too and the new guardian
  *watches* it (no co-signing, no recovery): `wallet.sync` with
  `wallet: "replaced"` lists its coins (stray deposits included), `tx.get`
  serves their transactions, and `tx.broadcast` relays the phone's signed sweep
  of them into the new wallet when the old box is gone. The sweep must spend
  only the old wallet's coins, pay only the new wallet's addresses and stay
  under the sweep fee cap. `wallet.unwatch` ends it.
- **Rotation after a recovery**: the phone that was paired to the swept
  wallet gets `wallet_retired` (`recovered`) when another phone is adopted.
- **Remote lock**: `guardian.lock` from the paired phone, answered
  `{ state: "locked" }`, alert `guardian_locked` with reason `remote`.
- **Silent payments** (DESIGN.md, "Silent payments"; PROTOCOL.md, "Silent payments"):
  `singlekey.register` with the helper account (`m/84'/<coin>'/1'` KeyOrigin) makes
  `sign` accept one finalized P2WPKH helper input of that account in a PSBT with a
  taproot output (the limit counts only what leaves the vault) and `wallet.sync`
  serve it (`wallet: "helper"`). `sp.register` with the scan key, `B_spend`, labels
  (with 0) and the birth height starts the scanner; `sp.scan` returns matches,
  `sp_received` announces new ones, `sp.unregister` stops it. `tx.broadcast`
  relays a sweep of matches, registered coins and the helper coin into the vault
  (every output to the vault, fee within the sweep fee cap).
  `test/support/wallet-adapters.ts` is the reference for the wallet's side.
- **Recovery code**: the web UI's "Recover on a new phone" QR code is
  `trikey://recover?v=1&npub=...&relay=...&net=...&wallet=...` (`decodeRecoveryUri`),
  no secret; it gives a new phone the npub, relays and wallet id for `recovery.access`.

## Layout

```
src/
  main.ts             entry point: pins the random source, config, start, SIGTERM
  pin-random.ts       pins node:crypto's webcrypto.getRandomValues for secureRandomBytes
  config.ts           environment
  guardian.ts         the service: lifecycle, setup, lock/unlock, nostr authorization, tick
  keystore.ts         key 3 at rest (Argon2id + XChaCha20-Poly1305), the trikey/key3/v1 mix, KeystoreSigner
  unlock-throttle.ts  persistent passphrase rate limits (web unlock, phone unlock, reset, sign-in)
  rate-limit.ts       per-sender sliding-window limits (tx.broadcast, refusals)
  identity.ts         the guardian's nostr key
  pairing.ts          one-time pairing sessions
  alerts.ts           Delay & Notify alerts: protocol notifications + NIP-17 DMs (and the extra channels' queue)
  notify/             email (SMTP), ntfy, webhook and Telegram alerts: settings, sealed secrets, outbox, senders, address rules
  dm-cancel.ts        "CANCEL <id>" replies from alert contacts
  recovery-runner.ts  completing a recovery: chain time, UTXO coverage, broadcast
  service-state.ts    service.json
  observed-store.ts   read-only view of the engine's saved state
  nostr/              RPC handlers, wire conversions, NIP-17 DMs, the shared inbox (each wrap opened once)
  chain/              Electrum client, headers, Bitcoin Core RPC, ChainService
  silent/             the silent payment scanner: block scanning (scan.ts), registration, storage, reorgs (service.ts)
  singlekey.ts        the phone's single-key coins: the helper account (P2WPKH derivation, lookup)
  http/               HTTP server (headers, origin checks, sessions, static), API routes
  policy/             the policy engine (pure decisions, no I/O)
```

## Tests

`npm test -w @trikey/guardian`. `test/guardian.e2e.test.ts` runs the real service
with a temp data dir, two in-memory relays, a fake Electrs and a simulated phone
and alert contact, all on regtest with throwaway keys; `test/chain-methods.e2e.test.ts`
covers the chain methods and recovery access; `test/silent-payments.e2e.test.ts`
runs the real phone wallet (`@trikey/wallet`) against the guardian for silent payments
(co-signing with the helper coin, the scanner over a fake Bitcoin Core RPC with a
reorg, sweeps). `test/sp-perf.test.ts` measures the scanner (`SP_PERF_TXS=2000` for a
full-size block). `test/security/` holds the regression tests of the 2026-10
security review, one file per finding (`SECURITY-REVIEW.md` at the repository root).
`test/notify-*.test.ts` and `test/notify*.e2e.test.ts` cover email, ntfy, webhook and Telegram alerts against an
in-process SMTP server (`smtp-server`, dev only), local HTTP servers and a fake Telegram Bot API
(`test/support/telegram-server.ts`); the pinned-certificate tests give it
throwaway self-signed certificates made at test time (`test/support/self-signed.ts`, no key committed).

`test/support/` (exported as `@trikey/guardian/testing`) holds the fake Electrs, the
fake Bitcoin Core RPC (`FakeBitcoind`, `getblock <hash> 3` with prevouts) and
`GuardianRig` (`bitcoind: true` adds the node RPC), which runs the real service
in-process for other packages' tests (`@trikey/wallet` uses it).
