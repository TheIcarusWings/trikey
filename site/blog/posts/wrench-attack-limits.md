---
title: "Wrench Attacks: What Limits and Waiting Periods Can Do"
description: "What a wrench attack on bitcoin holders is, why privacy is the first defence, and what spending limits, waiting periods and spread-out keys can and can't do."
date: 2026-12-08
slug: wrench-attack-limits
keywords: [wrench attack bitcoin, physical attack bitcoin, bitcoin home security, spending limit, bitcoin coercion]
draft: true
queue: 34
---
Most bitcoin security advice is about software: malware, phishing, lost seed phrases. A **wrench attack** is the other kind, where someone uses threats or force to make a holder hand over coins. It takes its name from a well-known web comic about how no encryption helps if someone is willing to use a wrench. These attacks are rare compared with online theft, but they are real and reported every year. This post looks calmly at what actually reduces the risk, and at what spending limits, waiting periods and spread-out keys can and can't do.

## How often it happens

Bitcoin developer Jameson Lopp keeps a public list of known physical attacks on bitcoin and crypto holders, going back to 2014 ([Known Physical Bitcoin Attacks](https://github.com/jlopp/physical-bitcoin-attacks)). It holds hundreds of cases, from street robberies during cash trades to home invasions and kidnappings. The list itself notes that it isn't comprehensive and many attacks are never reported. (Checked December 2026.)

Two patterns stand out: many victims were known, or easy to find out, to hold crypto; and many attacks began with a meeting, a trade or a home address.

## The first defence: not being a target

No wallet setup beats not being singled out in the first place.

- **Don't talk about how much you hold**, online or in person. Usernames, photos and offhand remarks add up.
- **Be careful with data that links you to bitcoin**: exchange accounts, deliveries of hardware wallets with your name and address, public donation addresses tied to your identity.
- **Avoid in-person cash trades** with strangers.
- **Keep the setup unremarkable at home.** Devices and backups shouldn't be on display.

[Is it safe to keep bitcoin on your phone?](/blog/bitcoin-wallet-on-phone-safe) covers the phone side of the same idea: keep on it only what you'd carry.

## What technical measures can do

If someone does force you, the question becomes: how much can you hand over, right there, even if you want to? Some designs keep that small.

### Limits on what one device can send

If the device in your pocket can only send a small amount on its own, a robbery that targets that device is limited to that amount. Larger payments need another key, which isn't there. This is the same idea as a bank card's daily cash limit. [Choosing a daily spending limit](/blog/daily-spending-limit-bitcoin) covers how to pick one.

### Keys in other places

In a 2-of-3 multisig, any two keys can spend. If the second key is in another building, or held by another person, it simply isn't available on the spot. [2-of-3 multisig explained](/blog/2-of-3-multisig-explained) covers the basics. The point isn't to refuse an attacker; it's that, truthfully, you can't do more than the setup allows.

### Waiting periods

Some setups make the largest movements wait: a recovery or a large withdrawal is delayed for days, and other people are alerted. That gives time for someone else to notice and cancel. [Bitcoin timelocks explained](/blog/timelocks-explained) shows the on-chain version, and [Delay & Notify](/blog/delay-and-notify-time-locked-recovery) a co-signer version.

## What they can't do

Be honest with yourself about the limits.

- **If an attacker gets every key the setup needs, they can spend everything.** A 2-of-3 with two keys in the house protects against a robbery no better than a single key does.
- **Delays don't stop a determined attacker who has the keys,** and in principle they could make a hostage situation longer. Delays are best at catching thefts you don't know about, such as someone using a stolen device or a quiet recovery, rather than at defeating someone standing in front of you.
- **Decoy wallets and passphrases** (a small "decoy" balance on one passphrase, the real one on another) are sometimes suggested. Whether they help is debated, because an attacker who knows the trick may not believe a small balance.
- **Your safety comes first.** No amount of bitcoin is worth an injury. If you are threatened, cooperate and contact the police afterwards. A good setup is one where cooperating costs you a limited amount.

## A sensible plan

1. **Keep a low profile** about what you hold.
2. **Split spending money from savings.** Only the spending money is on the device you carry.
3. **Keep savings keys apart**: not all in the home, not all with you.
4. **Tell one trusted person** how your setup works, without telling them the secrets, so someone notices if something unusual happens.
5. **Make cooperating cheap.** If you're ever forced, you want the honest answer to be "this is all I can send".

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server. Its design takes this threat into account, and its design document is plain about the limits ([threat model](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#threat-model)).

- **The phone alone reaches only a daily limit.** The guardian co-signs phone-only payments up to a limit you set. More needs the hardware wallet ([rules the guardian enforces](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#rules-the-guardian-enforces)). Keep the hardware wallet and its seed words away from home, and a phone taken by force reaches the limit, not the vault.
- **Loosening the rules needs the hardware wallet.** Raising the limit, turning it off, shortening the waiting period or removing alert contacts can't be done from the phone alone.
- **Recoveries wait, and others are told.** A recovery started without the phone waits out 7, 14 or 30 days, with daily alerts to your devices and alert contacts, any of whom can cancel it.
- **Contacts can lock the guardian (opt-in).** If you turn it on, an alert contact who sees something you didn't do can lock the guardian with a one-word message, which stops phone-only payments until you unlock it.
- **What it doesn't solve.** If someone forces you to use both the phone and the hardware wallet, they can move everything, as with any 2-of-3. With the limit turned off, a forced phone payment can send everything at once.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### What is a wrench attack?

An attack where someone uses physical threats or force, rather than hacking, to make a bitcoin holder hand over coins or keys.

### Does multisig protect me from a wrench attack?

Only if the keys needed to spend aren't all within reach. Two keys at home are no better than one. Keys in different places, plus a small daily allowance on the device you carry, limit what can be taken on the spot.

### Should I keep a decoy wallet?

Some people do. It's debated, because an attacker who expects one may not believe it. Low profile and spread-out keys are more reliable.

### What should I do if I'm threatened?

Put your safety first: cooperate, and contact the police when you are safe. Afterwards, move whatever remains with keys the attacker didn't reach.

### Do waiting periods help against a robbery?

Less than against quiet theft. A delay protects against someone using a stolen device or starting a recovery you don't know about. Against someone standing in front of you, what helps is that the keys for large amounts aren't there.
