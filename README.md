# Trikey

A 2-of-3 bitcoin wallet that feels like [Bitkey](https://bitkey.world), with no
company holding a key. Website: [trikey.app](https://trikey.app).

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/readme/keys-dark.svg">
  <img src="docs/img/readme/keys-light.svg" alt="Three keys, any two move your bitcoin. Phone and guardian: everyday payments up to your daily limit. Phone and hardware wallet: big payments and rule changes. Hardware wallet and guardian: recovery if your phone is lost." width="640">
</picture>
</p>

| Key | Where it lives | Used for |
|---|---|---|
| 1 | **Any hardware wallet** (Ledger, Trezor, Coldcard, BitBox, Jade…) | Big payments, changing rules, recovery |
| 2 | **Your phone**, backed up to your own cloud | Everyday payments |
| 3 | **Trikey Guardian** on your own Umbrel or Start9, or on plain Docker ([`packaging/compose`](packaging/compose/README.md): a Mac, a PC, Linux, a NAS) | Co-signs phone payments under a daily limit; runs a 7-day Delay & Notify recovery |

Any two keys move money. The guardian only co-signs what its rules allow, it
talks to your phone over encrypted nostr relays, and it never opens a port on
your home network.

No home server? **Recovery Key mode** keeps key 3 offline (a printed kit or a
second hardware wallet) and gives the phone a small spending balance
refilled by pre-signed, timelocked refills.

> **Status: 1.0, not independently audited.** Trikey is open source, so anyone can check
> the code, but no independent security review has been done: a bug could still lose
> what you put in. It runs on mainnet and on the test networks (testnet4, signet). On
> mainnet the app offers guardian mode only, behind a warning: use an amount you can
> afford to lose. Recovery Key mode is test networks only. Android, and iPhone built
> from source.

## How it works

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/readme/network-dark.svg">
  <img src="docs/img/readme/network-light.svg" alt="Your phone and your guardian each connect out to nostr relays, which pass end-to-end encrypted messages between them. The hardware wallet connects to the phone. The guardian reads the chain from your own Bitcoin node.">
</picture>
</p>

- Wallets are plain `wsh(sortedmulti(2, …))` descriptors on BIP48 paths, so any
  multisig-capable wallet can recover them without Trikey.
- The guardian checks every request against the descriptor, a rolling 24-hour
  limit and the rules you set with your hardware wallet.
- Losing a device starts a recovery that waits 7, 14 or 30 days and alerts you
  and your contacts every day. Any of them can cancel it.

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/readme/recovery-dark.svg">
  <img src="docs/img/readme/recovery-light.svg" alt="A recovery waits 7, 14 or 30 days. Every day you and your alert contacts are alerted, and any of them can cancel it. At the end your bitcoin moves to a new 2-of-3 with a replacement key.">
</picture>
</p>

The full design, threat model and open questions are in [DESIGN.md](DESIGN.md). What 1.0 is, and how a feature reaches
the public app only once it is tested: [docs/design/public-release.md](docs/design/public-release.md).

### In the app

<p align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="site/img/phone-home-dark.webp"><img src="site/img/phone-home.webp" width="190" alt="Home: the balance, how much the phone can still send today without the hardware wallet, the guardian online, recent activity."></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="site/img/phone-onb-limit-dark.webp"><img src="site/img/phone-onb-limit.webp" width="190" alt="Setup, Your protection: a daily limit for the phone alone and a 7-day security waiting period, approved on the Ledger."></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="site/img/phone-send-review-dark.webp"><img src="site/img/phone-send-review.webp" width="190" alt="Review before sending: signed by this phone and the guardian, within today's limit, so no hardware wallet needed."></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="site/img/phone-recovery-alert-dark.webp"><img src="site/img/phone-recovery-alert.webp" width="190" alt="Someone started a recovery: when the money would move, with Cancel recovery and This was me."></picture>
</p>

## Install

**The guardian (key 3):**

- **Umbrel:** add the community app store `https://github.com/TheIcarusWings/trikey-umbrel-store` (App Store, ⋯, Community
  App Stores), then install **Trikey Guardian**. Each release pins the image by its digest.
- **Plain Docker** (a Mac, a PC, Linux, a NAS): the `trikey-guardian-compose.yml` attached to each
  [release](https://github.com/TheIcarusWings/trikey/releases), which pins the image by its digest
  ([packaging/compose/README.md](packaging/compose/README.md)).
- **Start9:** no package is published yet; you can build it yourself ([packaging/start9](packaging/start9/README.md)).

The image is reproducible: [packaging/VERIFY.md](packaging/VERIFY.md) shows how to rebuild it and get the same digest.

**The app (key 2):**

- **iPhone:** not in the App Store, and not planned for now ([why](#why-theres-no-iphone-app-in-the-app-store)). Build
  it from source with a free Apple ID ([apps/mobile/README.md](apps/mobile/README.md)); you need a Mac with Xcode, and
  the app has to be renewed from the Mac every 7 days.
- **Android:** every [GitHub release](https://github.com/TheIcarusWings/trikey/releases) has two apps. Get them from
  [Zapstore](docs/zapstore.md) (search **Trikey**; both are listed) or with Obtainium
  (**[add to Obtainium in one tap](https://trikey.app/obtainium)**), which keep them up to date. Both are signed with the same release key; its certificate is in
  [packaging/android/release-cert.sha256](packaging/android/release-cert.sha256).
  - **Trikey** (`trikey-alpha-v<version>.apk`, `app.trikey.wallet`): the standard build, with Google's libraries.
  - **Trikey FOSS** (`trikey-alpha-foss-v<version>.apk`, `app.trikey.wallet.foss`): no Google code, for phones without
    Google Play services.
  - **Trikey Test** (`trikey-test-alpha-v<version>.apk`, `app.trikey.wallet.test`, from 0.1.31): for testing only, with
    Demo and Simulator modes and the developer settings, which the two apps above don't have
    ([docs/android-signing.md](docs/android-signing.md#two-apks-two-apps)).

  The file names keep the `alpha` they had before 1.0 (`trikey-alpha-v1.0.0.apk`): installed apps and Obtainium find
  updates by that exact name, so a new name would leave them on an old version.

Both Android apps can be on one phone, each with its own wallet. Had the no-Google APK of 0.1.21-alpha or earlier? It was the same
app as Trikey, so the new Trikey FOSS installs next to it and starts empty: restore your backup file and recovery code
in it, then uninstall the old one ([how](docs/android-signing.md#moving-from-the-no-google-apk-of-0121-alpha-or-earlier)).
Want to help test? Start with [docs/testers.md](docs/testers.md); the full steps are in the
[test plan](docs/alpha-test-plan.md).

## Repository

| Path | What it is |
|---|---|
| `packages/core` | Descriptors, BIP48 2-of-3 wallets, PSBT building and checks |
| `packages/wallet` | The phone's wallet logic: pairing, payments, recovery, hardware wallets, backups |
| `packages/protocol` | Nostr RPC between the phone and the guardian |
| `packages/recovery-key` | Recovery Key mode (key 3 offline, pre-signed refills) |
| `packages/silent-payments` | Silent payments (BIP 352) |
| `apps/guardian` | The guardian service |
| `apps/guardian-web` | The guardian's web UI |
| `apps/mobile` | The React Native app (iOS and Android) |
| `packaging/` | Docker image, Umbrel app, Start9 package, and Docker Compose for everything else (`packaging/compose/`) |
| `tools/consensus-verify` | Checks transactions with Bitcoin Core's script verifier |
| `e2e/` | End-to-end tests against regtest bitcoind and Electrs |
| `docs/`, `site/` | Design notes and guides; the website |

## Development

Node.js 22 (`.nvmrc`):

```sh
npm install
npm run typecheck
npm test
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security issues privately as
described in [SECURITY.md](SECURITY.md).

## Support

Trikey has no company behind it. It's an open source project (MIT), built in public.
Donations pay for one thing: getting Trikey into the app stores, so people can install it
like any other app. On iPhone that takes more than Apple's fee ([why](#why-theres-no-iphone-app-in-the-app-store)).
On-chain donations go to one public bitcoin
address, so anyone can see what comes in: they are public.

```
bc1qktf58cunadszkd2hq8uttrtezcm7nj3mwurw2z
```

Small amounts can also go over Lightning, to the founder's own Lightning address `icaruswings@getalby.com`, or as zaps to Trikey on nostr and
Zapstore. Lightning donations are not public: nobody can see what comes in.

Please read before donating: you get nothing in return. There are no guarantees: you're
trusting the founder to spend it on the project. Treat it as money you've lost, and only
give what you'd be fine never seeing again.

### Why there's no iPhone app in the App Store

Trikey is a non-profit project with no funding. Apple only accepts bitcoin wallets from developers enrolled as an
organization, not as a person, so publishing on the App Store means setting up and running a company just for that:
registering it, paying a certified accountant every year (required by law, even with no income), and Apple's $99 a
year. That's a fixed yearly cost the project can't cover today.

The iPhone app itself isn't held back: it's the same app as on Android, and anyone with a Mac can build it
([apps/mobile/README.md](apps/mobile/README.md)). If donations ever cover those costs, the plan is to publish Trikey on
the App Store.

## License

[MIT](LICENSE)
