---
title: "A Bitkey-Style Wallet Where You Hold All Three Keys"
description: "Bitkey's design is phone, hardware and a company server key. What that third key does, what you take on if you hold it yourself, and who should do which."
date: 2026-12-24
slug: bitkey-alternative-own-keys
keywords: [Bitkey alternative, self-hosted cosigner, 2-of-3 multisig, hold all three keys, Delay and Notify, spending limit wallet]
draft: true
queue: 39
---
[Bitkey](https://bitkey.world/) is a bitcoin wallet from Block. It made a design popular that many people like: a key on your phone, a key on a small hardware device, and a third key on a server, any two of which can move your coins. Small payments need only the phone. Big ones need the hardware. If you lose a key, you can recover after a waiting period. People who search for a "Bitkey alternative" often like all of that and want one change: **no company holding the third key.**

This post explains what Bitkey's third key does, what changes if you hold that key yourself, and what you take on in exchange. It is not a case against Bitkey, which is a careful design with open code. It is about a choice of who runs the server.

Facts about Bitkey below come from its own pages as of December 2026. Products change, so check [bitkey.world](https://bitkey.world/) for the current version.

## How Bitkey's three keys work

Bitkey is a 2-of-3 multisig wallet. Three keys exist, and any two sign a payment. Bitkey's own pages describe them like this:

- **The app key** lives in the Bitkey app on your phone, with an encrypted backup in your own cloud account ([product page](https://bitkey.world/product)).
- **The hardware key** lives on the Bitkey device, which you unlock with your fingerprint and tap to the phone over NFC ([product page](https://bitkey.world/product)).
- **The server key** is held by the company. Bitkey's home page puts it plainly: "The company holds one key, but one key alone cannot authorize a transaction" ([bitkey.world](https://bitkey.world/)).

Bitkey says the server key is meant for two jobs: recovery, and an opt-in feature called **Transfer without hardware**, "which allows you to spend up to a set daily limit of your choosing" ([How Bitkey works](https://bitkey.world/learning-hub/how-bitkey-works)). Below that limit, the phone and the server sign together, so you can pay from your phone without fetching the device. Above it, the hardware key signs.

For a lost hardware device, Bitkey runs a recovery with a **7-day security waiting period**, and sends "security notifications via SMS, email, and/or app notifications to confirm you've requested this recovery" ([How Bitkey works](https://bitkey.world/learning-hub/how-bitkey-works)). Bitkey calls this design **Delay and Notify** ([Bitkey's recovery design](https://bitkey.world/blog/sharing-our-recovery-design)). We explain the pattern in detail in [Delay & Notify: time-locked recovery](/blog/delay-and-notify-time-locked-recovery).

Bitkey also offers an **Emergency Exit Kit**: an encrypted copy of your app key in a PDF, stored in your cloud account. With it and the hardware device you can move your funds "without relying on Bitkey's server key or the availability of the Bitkey app at all" ([How Bitkey works](https://bitkey.world/learning-hub/how-bitkey-works)). So if the company went away, your coins would not go with it.

## What the third key actually decides

In any 2-of-3 wallet, the third key is what makes the convenient parts work. In Bitkey's design, the server key is the part that:

1. **Lets the phone spend alone, up to a limit.** The server checks the daily limit and signs. A thief with your unlocked phone reaches the limit, not the whole wallet.
2. **Enforces the waiting period.** During a recovery, it signs only after the delay has passed and nobody has cancelled. The delay is a rule the server keeps, not a rule of the bitcoin network.
3. **Sends the alerts.** The text messages, emails and app notifications during a recovery come from the company's systems.

None of this lets the company take your coins: one key cannot sign. But the company does see your wallet's activity, decides which rules exist, and has to be running for the limit and the recovery to work as designed. Whether that's a problem depends on you. For many people a company running the server is exactly what they want: someone else handles uptime, backups and alerts.

For others, a company in the middle is the one thing they'd rather not have. Some don't want a company to know their balance and payments. Some want to choose their own hardware wallet. Some want the rules to stay the same whatever a company later decides.

## What "hold all three keys" means

Holding all three keys yourself means the server key runs on a machine you own, usually a small home server. It does the same three jobs: it co-signs phone payments under a limit, it enforces a waiting period for recoveries, and it sends alerts. The difference is who runs it and who can see what it sees.

What you gain:

- **No company sees your wallet.** Your own server knows your balance and payments. A company doesn't.
- **No account to close.** Nobody can change the terms, end the service in your country, or freeze the co-signer.
- **Your choice of hardware wallet.** A design that uses a standard multisig script can work with many hardware wallets, not one maker's device.
- **Rules you can read.** If the co-signer is open source, you can read the rules it enforces, and nobody can change them without you running new code.

What you take on:

- **Running a server.** It has to be on, updated, backed up and connected to the internet. If it's off, the phone-only payments stop until it's back. Your phone plus hardware wallet can still spend, so your coins are never stuck.
- **Keeping it safe.** A home server is a computer on your network. If it's hacked, the attacker gets one key of three, the same exposure as a company server being breached. We cover what that means in [if your home server is hacked](/blog/home-server-hacked-bitcoin).
- **No support desk.** If you're stuck, there's documentation and a community, not a company to call.
- **Your own alerts.** Someone has to receive the warning when a recovery starts. With a company, that's its notification system. With your own server, you set up the channels and choose who else is told.

A quick comparison:

| | Bitkey (company server) | Your own co-signer |
|---|---|---|
| Who holds the third key | Block | You, on your home server |
| Who sees your payments | You and the company | You |
| Hardware wallet | Bitkey's device | Depends on the software |
| Phone-only payments | Up to a daily limit | Up to a daily limit |
| Recovery waiting period | 7 days | Depends on the software |
| If the service goes away | Emergency Exit Kit | Nothing to go away; recover with any multisig wallet |
| Upkeep | None for you | A server to keep running |

## Who should choose which

**Bitkey suits you if** you want the convenience of a phone wallet with a hardware backstop and you don't want to run anything. It is one product with one device, a company that answers questions, and an exit plan if the company stops. That's a good deal for many people, and running a server badly would be worse.

**Your own co-signer suits you if** you already run a node or a home server like Umbrel or Start9, you want your choice of hardware wallet, or you'd rather no company saw your wallet. It also suits people who want rules that only they can change.

**Plain multisig with no co-signer suits you if** you don't need phone payments at all. Three hardware wallets or seeds, kept in different places, and a coordinator such as Sparrow give you the same 2-of-3 safety with nothing online. You fetch two devices for every payment. We compare these models side by side in [collaborative custody compared](/blog/collaborative-custody-compared).

Whatever you choose, check the exit. Ask how you'd move your coins if the app, the server or the company disappeared. Then try it once with a small amount. A wallet whose exit you haven't tried is a wallet you're trusting to stay around.

## Where Trikey fits

[Trikey](/) is an open-source wallet built on exactly this idea: a Bitkey-style 2-of-3 in which every key belongs to you. Its design document starts with it: "No company runs a server, a guardian or a cosigner for anyone" ([DESIGN.md](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#trikey--design)).

- **The three keys.** A hardware wallet, a phone key in the app, and the **Trikey Guardian**, an app on your own Umbrel or Start9, or on plain Docker on a Mac, PC, Linux machine or NAS ([decisions so far](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#decisions-so-far)). Start9 is a package you build yourself for now.
- **The same jobs as Bitkey's server.** The guardian co-signs phone-only payments up to a daily limit and runs Delay & Notify recovery with a waiting period of 7, 14 or 30 days. Raising the limit or shortening the delay needs the hardware wallet ([rules the guardian enforces](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#rules-the-guardian-enforces)).
- **Alerts you choose.** Recovery alerts go to your devices and alert contacts over nostr, and can also go out by email through your own account, ntfy, a webhook or Telegram ([alerts beyond nostr](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#alerts-beyond-nostr-email-ntfy-webhook-telegram)).
- **A standard script.** The wallet is a plain `wsh(sortedmulti(2, …))` multisig, chosen because every hardware wallet can co-sign it, so other multisig software can recover it ([decisions so far](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#decisions-so-far)).
- **Which hardware wallets, today.** The public app pairs with Ledger. Trezor and several QR-code devices are at the preview stage, and others are built and for now in the separate Trikey Test app.
- **Not Bitkey's device.** Trikey checked Bitkey's hardware as one of its keys and decided against it. The newer model signs only for wallets Bitkey's server set up, and the first model can't show what it signs, which matters when the hardware wallet is the key that guards payments over the limit ([considered and not built](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#considered-and-not-built-bitkey-hardware-wallets-as-key-1-2026-11-05)).

What Trikey asks of you is what's listed above: a home server to keep running, and no company to call.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

**Can Bitkey take my bitcoin?**
Not by itself. Its server holds one key of three, and a payment needs two. Bitkey's pages say the same, and its Emergency Exit Kit lets you move funds without its server.

**Can I use my own hardware wallet with Bitkey?**
Bitkey's pages describe its own device only, and we found nothing saying another hardware wallet can take its place. Check Bitkey's current support pages if this matters to you.

**If I run my own co-signer and it breaks, are my coins stuck?**
Not in a 2-of-3. The phone key and the hardware wallet together can still sign. What stops is the convenience: phone-only payments under the limit. A standard multisig wallet can be restored in other multisig software from its wallet descriptor and two keys.

**Is running my own server safer than a company's?**
Not automatically. A company has a security team. A home server has you. What changes is who sees your wallet and who decides the rules. In both cases one key alone can't move coins, which is the point of 2-of-3.
