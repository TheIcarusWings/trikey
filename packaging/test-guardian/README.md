# The public signet test guardian: running it

The project's own guardian on signet that any tester can join from <https://trikey.app/test-guardian>, without an
Umbrel, a Start9 or Docker of their own. Why it exists and what it may and may not do: docs/design/public-test-guardian.md.
This is the owner's runbook for the server.

It is the plain Docker guardian (packaging/compose) with a signet node beside it, plus one setting:
`TRIKEY_PUBLIC_TEST_INVITE`, a published invite secret that gives each phone that uses it a slot of its own. The
guardian refuses that setting on mainnet. **Never run this server on mainnet, and never put real money near it.**

## What the server needs

- A small Linux VPS: 2 vCPU, 4 GB RAM, about 40 GB of disk for signet (Bitcoin Core and Electrs, `--profile node`).
  The first sync takes a few hours.
- Docker with Compose v2.
- SSH. Nothing else is published to the internet: the guardian talks to phones over nostr relays, outbound only, and
  its web UI stays on the server's `127.0.0.1`. Open it through an SSH tunnel.

## 1. Get the files of a release

On the server, in an empty folder, from the latest release on GitHub (the release must be **signed**:
docs/design/signed-releases.md):

```sh
curl -LO https://github.com/TheIcarusWings/trikey/releases/download/v<version>/trikey-guardian-compose.yml
curl -LO https://github.com/TheIcarusWings/trikey/releases/download/v<version>/trikey-guardian.env.example
curl -LO https://github.com/TheIcarusWings/trikey/releases/download/v<version>/trikey-<tag>-SHA256SUMS
curl -LO https://raw.githubusercontent.com/TheIcarusWings/trikey/v<version>/packaging/test-guardian/compose.public-test.yml
sha256sum --ignore-missing -c trikey-<tag>-SHA256SUMS
cp trikey-guardian.env.example .env
```

The override file is not a release file; take it from the same tag.

## 2. Settings (.env)

As in packaging/compose/README.md, "A node in this file", with:

```sh
BITCOIN_NETWORK=signet
ELECTRUM_HOST=electrs
BITCOIN_RPC_HOST=bitcoind
BITCOIN_RPC_PORT=38332
BITCOIN_RPC_USER=trikey
BITCOIN_RPC_PASS=<openssl rand -hex 24>
# Public test mode: a new random invite secret, made on the server.
TRIKEY_PUBLIC_TEST_INVITE=<head -c 32 /dev/urandom | base64 | tr '+/' '-_' | tr -d '='>
# Optional limits (defaults 50 wallets, 20 new testers an hour):
PUBLIC_TEST_MAX_WALLETS=
PUBLIC_TEST_NEW_PER_HOUR=
```

`TRIKEY_PUBLIC_TEST_INVITE` is meant to be public: it goes on the website in step 5. It is not a key and cannot move
coins; it only lets a phone ask for a slot. Make it on the server, not on a laptop that holds anything else.

## 3. Start it

```sh
docker compose -f trikey-guardian-compose.yml -f compose.public-test.yml --profile node up -d
docker compose -f trikey-guardian-compose.yml -f compose.public-test.yml logs guardian | grep -E 'setup.code|publicTestMaxWallets'
```

The `guardian.starting` line shows `publicTestMaxWallets` and `publicTestNewPerHour`. Not there: the override was not used.

## 4. Set it up

From your own computer:

```sh
ssh -L 3000:127.0.0.1:3000 <you>@<server>
```

Open <http://localhost:3000>, enter the setup code from the log, and set the guardian up with a **new passphrase used
nowhere else**, kept in your password manager. Pick the relays (keep `relay.trikey.app` and at least two others).

The guardian needs **no wallet of its own**: skip pairing a phone. Testers' wallets are its only ones.

## 5. Publish the invite

In the repository, fill in `site/test-guardian.json` and open a PR:

- `npub`: the guardian's npub, from the log: `logs guardian | grep nostr.listening`;
- `relays`: the relays it uses, as `wss://` URLs;
- `secret`: the value of `TRIKEY_PUBLIC_TEST_INVITE`;
- `network`: `signet`.

Once merged, <https://trikey.app/test-guardian> shows the QR code. Try it with Trikey Test before announcing it.

## Running it

- **After a restart it is locked.** Testers' payments wait until you unlock it (web UI through the tunnel, with the
  passphrase). Their recoveries and alerts go on while it is locked.
- **Updates:** take the next signed release's compose file (step 1) and run step 3 again. The data volume stays.
- **Full:** new testers are told so in the app. Raise `PUBLIC_TEST_MAX_WALLETS` (up to 500) and restart, or wipe.
- **Rotating the secret** (it leaked somewhere it should not be, or to stop new testers): change it in `.env`, restart,
  and update `site/test-guardian.json`. Testers already paired keep working: after pairing a phone is known by its
  own key, not by the invite.
- **Stopping new testers** without a new secret: empty `secret` in `site/test-guardian.json`; the page then says the
  guardian is not running. The guardian itself still takes anyone who kept the old link, within its limits.
- **Wiping it** (a fresh start, or after a bug): `docker compose ... down`, then `docker volume rm` the guardian's data
  volume, then steps 3 to 5 with a new secret. Every tester's key 3 is gone; their phone and hardware wallet still
  hold two of three keys. Say so on the page and in the testers' channel first.
- **No backups**, on purpose: it holds signet keys only, and the page tells testers it may be wiped.
