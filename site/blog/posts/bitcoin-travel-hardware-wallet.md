---
title: "Travelling with a Hardware Wallet"
description: "Should you take your hardware wallet on a trip? What airport and border checks mean for it, what never to pack with it, and how to plan spending away from home."
date: 2026-12-28
slug: bitcoin-travel-hardware-wallet
keywords: [travel with hardware wallet, hardware wallet airport, bitcoin border crossing, hardware wallet customs, bitcoin travel security]
draft: true
queue: 40
---
A hardware wallet is small enough to forget in a pocket and important enough that losing it feels like a disaster. So before a trip, people ask: should it come with me? Can airport security take it? What if a border officer asks about it? This post answers those questions calmly. The short version is that **the device is rarely the problem. What you pack with it, and how you plan to spend while away, matter much more.**

Rules at airports and borders differ by country and change over time. The points below are general; check the official pages for the places you're travelling through before you go.

## First question: does it need to come at all?

Most trips don't need the hardware wallet. Ask what you'll actually do with your bitcoin while away:

- **Nothing.** Leave the device at home, somewhere safe and separate from its backup. A device that stays home can't be lost in a taxi.
- **Small payments.** A phone wallet, or a phone that can spend a limited amount on its own, covers this without the hardware wallet.
- **A large payment you can't schedule around.** Then the device has a reason to travel, and the rest of this post applies.

If you do take it, take *only* the device. Its backup stays home.

## Never pack the seed words with the device

A hardware wallet's protection depends on its secret staying split from everything else. The device holds the key behind a PIN. The **seed words** (the 12 or 24 words written down at setup) are a full copy of that key, with no PIN at all.

Carry both together and a single lost bag, a pickpocket or a hotel-room search hands someone everything. So:

- **Don't bring the seed words.** Not on paper, not on a metal plate, not as a photo on your phone, not in a notes app or an email to yourself.
- **Don't bring a passphrase written down** if your wallet uses one. A passphrase is an extra word added to the seed words, and it's only protective if it's kept apart from them.
- **If you're away for months,** think about who can reach the backup at home if something happens, without the backup leaving home. That's a planning question, covered in our post on [rehearsing a recovery](/blog/rehearse-bitcoin-recovery).

If the device is lost or stolen abroad, the seed words at home are how you get your coins back. With a PIN on the device, a thief who finds it can't sign anything, and on most devices too many wrong guesses wipe it.

## Airport security

To an airport scanner, a hardware wallet is just a small electronic gadget, like a car key fob or a USB stick. There are no special rules for it.

The rule that does apply is about **batteries**. Some hardware wallets have a small built-in lithium battery, and aviation authorities ask that devices with lithium batteries go in the cabin, not in checked bags. The US Federal Aviation Administration explains its rules on [lithium batteries in baggage](https://www.faa.gov/newsroom/lithium-batteries-baggage). Keeping the device in your carry-on is the better choice anyway: checked bags get lost.

If security asks what it is, "a hardware wallet for bitcoin" or simply "a USB security key" are both true. You don't need to switch it on or explain more than you would for any other gadget.

## Border checks

Border officers in many countries may look at electronic devices you carry. In the US, for example, Customs and Border Protection describes its rules for [border searches of electronic devices](https://www.cbp.gov/travel/cbp-search-authority/border-search-electronic-devices), and digital rights groups such as the EFF publish [checklists for preparing devices before a crossing](https://www.eff.org/deeplinks/2025/06/journalist-security-checklist-preparing-devices-travel-through-us-border). The details depend on the country, so read the current rules for yours.

What this means for a hardware wallet:

- **The device shows little.** Without its PIN it shows almost nothing, and even unlocked, most devices don't show a balance on their own: the wallet app on your phone or computer does.
- **Your phone shows much more.** A wallet app on your phone may show your balance and history to anyone who sees it unlocked. That's the device to think about before a crossing.
- **Never type your seed words for anyone,** officer or not. No legitimate check needs them, and no wallet has to be "restored" to be inspected.
- **Don't plan to lie.** Hiding or wiping data during an official search can create legal trouble of its own in some countries. Decide in advance what you'll carry, so there's less to worry about at the desk.

Some countries also have rules on declaring money or valuables when you cross. How they apply to bitcoin varies by country and is changing. If you're moving a large amount of value across a border, check the official guidance for the countries involved, or ask a professional.

## Hotels, cafés and daily life

Most risk on a trip is ordinary: theft, loss and being watched while you type a PIN.

- **Keep the device on you or in a locked bag,** not loose in a hotel room. Hotel safes are convenient, but the hotel usually has a way to open them.
- **Cover the PIN** when you enter it, as you would at a cash machine.
- **Don't talk about bitcoin amounts** with people you've just met. Being known as someone with bitcoin is the main risk, more than any device. We cover this calmly in [what limits and waiting periods can do against a wrench attack](/blog/wrench-attack-limits).
- **Be careful on public Wi-Fi** with the app you pair the device with. The device checks what it signs, but a phone on a hostile network can still show you fake prompts. Check every address on the device's own screen.

## Losing it while away

If the device goes missing:

1. **Don't panic.** Without the PIN, it can't sign anything. On most devices, too many wrong guesses wipe it.
2. **Don't restore the seed words on a borrowed or new device abroad** unless you really have to move funds before you're home. Typing seed words on an unfamiliar device in an unfamiliar place is exactly what phishing scams try to get people to do.
3. **When you're home,** restore the seed words onto a new device you bought yourself, then consider moving the funds to a new wallet with a fresh seed.

In a multisig wallet, losing one device is even less urgent, because one key can't move funds alone.

## Buying a device while travelling

Don't. A hardware wallet bought from an unknown shop, a market stall or an unofficial online seller could have been tampered with. Buy from the maker or an authorised reseller, and check it as described in [buying a hardware wallet](/blog/buying-hardware-wallet-supply-chain).

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server ([DESIGN.md](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#trikey--design)). Its design suits a trip in a few ways:

- **The hardware wallet can stay home.** The guardian co-signs payments from the phone alone up to a daily limit you set. Only more than that needs the hardware wallet ([recovery flows](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#recovery-flows)).
- **Lower the limit before you go.** Lowering the limit is a tightening, which the phone can do on its own at once. Raising it again needs the hardware wallet, so a phone stolen abroad reaches only the lowered limit ([rules the guardian enforces](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#rules-the-guardian-enforces)).
- **Lock the guardian if the phone goes missing.** From the guardian's web page you can lock it, and then nothing is co-signed until you unlock it with the passphrase ([recovery flows](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#recovery-flows)). If you've turned it on, an alert contact can lock it for you with a one-word message.
- **A lost phone isn't lost money.** A new phone restores key 2 from its encrypted backup with the recovery code. Without the backup, the hardware wallet and the guardian recover the wallet after a waiting period, with alerts to your devices and contacts ([recovery flows](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#recovery-flows)).
- **What it doesn't solve.** Your home server has to stay on and online while you're away for phone payments to work. If it's off, phone-only payments wait until it's back, and the phone plus the hardware wallet can still spend.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

**Can airport security confiscate a hardware wallet?**
It's an ordinary small electronic device, and there's no special rule against it. Keep it in your carry-on, especially if it has a built-in battery.

**Should I carry my seed words in case I lose the device?**
No. The seed words at home are how you recover if the device is lost. Carrying them with the device means one loss gives a thief everything.

**Is it safer to travel with a phone wallet instead?**
For small amounts, a phone wallet is usually the simplest choice, as long as what's on the phone is an amount you could afford to lose. Keep the larger savings on keys that stay home.

**What if a border officer asks me to unlock the device?**
Rules differ by country, so read the official guidance before you go. Whatever happens, never type or read out your seed words: no legitimate check needs them.
