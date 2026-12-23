---
title: "Buying a Hardware Wallet: Supply-Chain Checks That Matter"
description: "How to buy a hardware wallet safely: where to buy, what to check when it arrives, the pre-set seed scam, and why your own setup steps matter most."
date: 2026-12-08
updated: 2026-12-14
slug: buying-hardware-wallet-supply-chain
keywords: [hardware wallet supply chain attack, buy hardware wallet safely, tampered hardware wallet, pre-seeded hardware wallet scam, hardware wallet setup]
draft: false
---
A hardware wallet is meant to be the one device you can trust when your computer and phone can't be. That trust starts before you ever turn it on: with where you bought it, what was in the box, and how you set it up. A **supply-chain attack** is any attack that happens between the factory and your first use, from a tampered package to a fake device to a "helpful" pre-written seed phrase. This post covers what those attacks look like, which checks really matter, and which worries you can drop.

## What can go wrong between factory and you

- **A pre-set seed phrase.** The box includes a card with 24 words already printed, or the device is already set up. Whoever wrote those words can empty the wallet whenever they like. This is the most common and most damaging supply-chain scam, and the easiest to avoid.
- **A fake or modified device.** A counterfeit that looks like the real thing, or a genuine device opened and altered, which could leak the seed or show you a wrong address.
- **A swapped or replayed package.** A resold device that someone else has already used, re-wrapped to look new.
- **Fake instructions.** A printed card or letter that tells you to "activate" the device on a website, scan a QR code, or type your words into an app. In 2025 Ledger users received such letters by post, and Ledger confirmed they were a scam ([The Block](https://www.theblock.co/post/352479/ledger-confirms-physical-scam-letters-requesting-seed-phrase), checked November 2026).

Notice that most of these need you to do something wrong: use words you didn't generate, type words into something, or skip a check. That's good news. Your own setup steps defend against most of them.

## Where to buy

- **From the manufacturer's own shop**, or a reseller the manufacturer lists on its own website. Find that list by typing the maker's address yourself, not through an ad or a search result.
- **Not from marketplaces or auction sites**, and never second-hand. A lower price isn't worth not knowing who handled the device.
- **Shipping to a pickup point or a different address** is reasonable if you'd rather not have a bitcoin device delivered to your home with your name on it. Some makers also offer plain packaging.

## When the box arrives

1. **Check the packaging** against the maker's own description: seals, tamper-evident tape, what should be inside. Each maker documents its own; read theirs, because the details differ from brand to brand.
2. **Look for anything that shouldn't be there.** A card with words already printed on it, a scratched-off code you didn't scratch, a letter asking you to visit a site or type your words. Any of those means: stop, don't use the device, and contact the maker through its official site.
3. **Expect blank recovery cards.** Genuine devices come with empty cards for *you* to write on.

Don't over-rely on packaging. Seals can be faked, and makers increasingly rely on checks done by the device itself rather than on the box. The next steps matter more.

## Setting it up: the checks that matter most

1. **The device must be new.** On first power-up it should ask you to set it up. If it already has a PIN, a wallet or a seed, don't use it.
2. **Let the device generate the seed itself**, on its own screen. Never use words that came with the box, from a website, or from anyone else.
3. **Use the maker's genuine-device check** if it has one. Many devices prove to the maker's app, at setup or each time they connect, that they carry genuine firmware and keys from the factory. Follow the maker's own instructions for it, from the maker's own site.
4. **Install the companion app only from the maker's site** or the store listing it links to. [Fake wallet apps](/blog/fake-wallet-apps-apk-signature) shows how to check an Android app is the real one.
5. **Update the firmware only through the official app**, and read what the device shows during the update.
6. **Write the words down on paper**, never in a photo, a note app or a cloud document. [Storing a seed phrase](/blog/seed-phrase-storage) covers where they should go.
7. **Test with a small amount first.** Receive a little, check the address on the device's own screen, and do a small payment out before moving real savings. [How to check a bitcoin address on your hardware wallet](/blog/verify-bitcoin-address-hardware-wallet) walks through that.

## What doesn't matter as much as people think

- **The exact seal.** It's one signal among several, and the device's own setup flow tells you more.
- **Buying in person.** A shop counter isn't safer than the maker's own website. What matters is the source, not the form of delivery.
- **Opening the device to inspect it.** Most people can't tell a genuine board from a modified one, and opening it may void the warranty. Rely on the maker's checks instead.

## Why one device shouldn't be everything

No checklist makes a single device certain. A subtle hardware flaw, or a weakness in how one maker's firmware generates keys, would be invisible to you. The honest defence is not to depend on one device alone.

- **Keep a separate spending wallet** on another device for daily use, so the hardware wallet holds savings and is used rarely.
- **Use multisig for larger amounts**, with keys from different makers and places, so a flaw in one device or one supply chain exposes one key, not the money. [Choosing a hardware wallet for multisig](/blog/hardware-wallet-for-multisig) covers what to look for, and [air-gapped signing with QR codes](/blog/air-gapped-qr-signing) covers devices that never plug in.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server.

- **One device is one key of three.** Even a hardware wallet with a hidden flaw holds only one of the three keys, and any payment needs two. The other two keys come from different places: the phone's and the guardian's keys are drawn from their operating systems' secure random number generators, and checked on every call ([entropy](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#entropy)).
- **The device confirms the vault.** On devices that need it, the app registers the wallet on the hardware wallet and shows the first address on its own screen for you to compare ([mobile app](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#mobile-app-react-native)).
- **Big payments go through the device's screen.** The phone pays alone only up to a daily limit you set. Anything larger, and any loosening of the rules, needs the hardware wallet, which shows the payment or the new rules for you to check ([rules the guardian enforces](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#rules-the-guardian-enforces)).

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### My hardware wallet came with a recovery phrase already written. Is that normal?

No. Never. A genuine device always makes the words itself, on its own screen, during setup. Don't use it; contact the maker through its official site.

### Is it safe to buy a hardware wallet on Amazon?

Only if the maker's own website names that listing as an official store or reseller. If you can't confirm that, buy directly from the maker.

### Can a hardware wallet be hacked in the mail?

It's possible but hard, and a device's own genuineness check and a fresh setup catch most attempts. The more common attacks are pre-set seeds and fake letters, which only work if you follow them.

### Should I buy a used hardware wallet?

No. You can't know who handled it or what was changed. The savings aren't worth it for something that guards your money.

### What should I do if my package looks opened?

Don't set the device up. Photograph the package, contact the maker through its official site, and follow its advice.
