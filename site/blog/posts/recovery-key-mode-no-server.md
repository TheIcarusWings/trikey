---
title: "A 2-of-3 Wallet Without a Home Server"
description: "How to run a 2-of-3 multisig without a server: where the third key can live, how daily spending works without a co-signer, and the trade-offs to weigh."
date: 2026-12-05
slug: recovery-key-mode-no-server
keywords: [multisig without a server, 2-of-3 multisig no server, multisig without coordinator server, bitcoin vault spending balance, recovery key]
draft: true
queue: 31
---
A lot of multisig advice assumes a server somewhere: a company that holds one key, or a box at home that co-signs your everyday payments. Many people want neither. They don't want to trust a company, and they don't want to run a home server. A 2-of-3 multisig works perfectly well without one. What changes is where the third key lives and how everyday spending happens. This post covers both, and the trade-offs that come with each choice.

## The keys don't need a server

A 2-of-3 multisig is three keys and a rule on the blockchain: any two can spend. [2-of-3 multisig explained](/blog/2-of-3-multisig-explained) covers how that works. Nothing about it needs a server. The keys can all be things you hold:

- **two or three hardware wallets**, ideally from different makers;
- **a phone app** holding one key;
- **a seed phrase on paper or metal**, kept somewhere safe and used only for recovery.

A server, whether a company's or your own, adds conveniences: it can co-sign everyday payments alone, enforce a daily limit, run waiting periods and send alerts. Without one, those conveniences have to come from somewhere else, or be given up.

## Where the third key can live

The usual pattern is two keys you use and one you keep for emergencies.

- **A second hardware wallet in another place**, such as a relative's home or a safe deposit box. It can sign if one of your everyday keys is lost.
- **A seed phrase you never load onto a device**, written down and stored away from the other keys. It's cheap, and it can't be hacked while it sits there. But anyone who finds it holds one key, and you need a device to use it when the time comes.
- **A key held by someone you trust**, such as a family member, who agrees to sign only in an emergency.

Whatever you choose, the rule is the same: no two keys in the same place. Two keys in one drawer, or one key plus the other's seed words, are a single point of failure again.

## Everyday spending without a co-signer

Here's the real cost of going serverless: with only the plain 2-of-3, **every payment needs two keys**, which usually means two devices in the same place at the same time. For a savings vault that's fine. For buying coffee it isn't.

Three common answers:

1. **A separate single-key spending wallet.** Keep a small amount in an ordinary phone wallet, and refill it from the vault now and then with two keys. Simple and widely used. [Single-sig or multisig](/blog/single-sig-vs-multisig) covers that split.
2. **Pre-signed refills with timelocks.** Sign a series of small payments from the vault to the spending wallet in advance, each locked so it can't confirm until a set number of blocks after the previous one. The phone broadcasts them as needed. Bitcoin itself enforces the pace, so a thief with the phone gets at most one refill per period. [Bitcoin timelocks explained](/blog/timelocks-explained) covers the rules behind it.
3. **Keep the vault for rare payments only.** If you rarely spend, you may not need daily spending from the vault at all.

## What you give up without a server

- **No waiting period on recovery.** With a co-signer, a recovery can wait out a delay with alerts, and you can cancel it if it isn't yours. Without one, any two keys move everything at once. That's simple, but it means two keys in the wrong hands leave no time to react.
- **No alerts** unless your wallet software watches the chain and tells you.
- **No daily limit**, beyond whatever a timelocked refill chain provides.
- **More ceremony.** Signing with two devices, and refreshing pre-signed refills now and then, takes discipline.

## What you gain

- **Nothing to run or maintain.** No box to update, no node to sync, no passphrase to unlock after a power cut.
- **Fewer moving parts.** Fewer things that can be hacked, broken or seized.
- **Recovery without anyone's cooperation.** Any two keys and a multisig-capable wallet are enough. [Recovering a multisig wallet without the app that made it](/blog/recover-multisig-without-app) shows how.

## Privacy without your own node

Wallet software has to ask a server about your addresses to show balances. Without your own node, that's usually a public server, which learns every address of your wallet and your IP address. It can't move your coins, but it can watch them. If privacy matters, point your wallet at your own node when you can, or at least at a server you trust.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys. Its main mode uses the Trikey Guardian on your own home server as key 3. For people without a home server, it also has **Recovery Key mode**. Recovery Key mode is built, and for now it is in the separate Trikey Test app, not the public app ([feature stages](https://github.com/TheIcarusWings/trikey/blob/main/docs/design/public-release.md)). As designed in [Recovery Key mode](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#recovery-key-mode-no-home-server):

- **The same vault.** It's the same `wsh(sortedmulti(2,…))` script as guardian mode: the hardware wallet, the phone, and a Recovery Key. The Recovery Key is either a printed Recovery Kit (12 words, a QR code and the wallet map) or a second hardware wallet.
- **A spending balance refilled by timelocks.** The phone has its own single-key spending balance, refilled from the vault by a chain of payments the phone and the hardware wallet sign in advance: by default 8 refills of 200,000 sats, at most one per 1,008 blocks (about a week), enforced by Bitcoin's own rules.
- **Recovery with any two keys, at once.** There's no waiting period: the kit with the hardware wallet, the kit with the phone, or the phone with the hardware wallet sweeps the vault.
- **The trade-offs are written down.** Keep the kit apart from the seed words, because anyone with both takes everything with no undo window. Approve new refill batches every couple of months. A thief with the phone gets the spending balance plus one refill per period until you sweep.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Do I need a server for multisig?

No. A multisig is a rule on the blockchain, and any two of your keys can satisfy it with ordinary wallet software. A server adds conveniences like co-signing, limits and alerts, not security the keys don't already have.

### Can I use a seed phrase on paper as one of the three keys?

Yes. It's a common choice for the emergency key. Keep it away from your other keys, and remember you'll need a device to sign with it.

### How do I spend small amounts without two devices every time?

Use a separate single-key spending wallet for small amounts and refill it from the vault occasionally. Some wallets can also pre-sign timelocked refills, so the spending wallet tops up on a schedule.

### What happens if someone steals two of my keys?

They can move everything, at once. Without a server there's no delay to cancel. That's why the three keys must live in three different places.

### Is a wallet without a server more private?

It can be, if your wallet talks to your own node. If it uses a public server, that server can see every address and balance, even though it can't spend.
