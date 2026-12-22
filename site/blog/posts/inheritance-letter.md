---
title: "What to Write in a Bitcoin Inheritance Letter (No Secrets)"
description: "What to write in a bitcoin inheritance letter: a section-by-section outline with example wording, what never to put in it, where to keep it, and when to update."
date: 2026-12-07
slug: inheritance-letter
keywords: [bitcoin inheritance letter, letter of instruction bitcoin, crypto inheritance plan, bitcoin estate planning, multisig inheritance]
draft: true
queue: 33
---
If you hold your own bitcoin, the people who inherit it will need more than a will that says "my bitcoin goes to my children". They'll need to know it exists, where the keys are, what to do with them, and what *not* to do. That's the job of an **inheritance letter**, sometimes called a letter of instruction: a plain document, kept with your will or with someone you trust, that turns a pile of devices and paper into a plan. This post gives you an outline, section by section, with example wording, and the one rule that matters most: the letter holds no secrets.

## The one rule: no secrets in the letter

The letter says **where** things are and **what to do**. It never contains:

- seed words or any part of them;
- PINs or passwords;
- a passphrase ("25th word");
- a backup file's recovery code.

Why? Letters get copied, scanned, filed with lawyers, read by people you didn't intend, and sometimes lost. A letter with seed words in it is a seed backup with bad security. A letter without them can be shared widely, and that's exactly what you want: more people who know a plan exists, without more people who can take the coins.

## The outline

### 1. What this is

Start with plain context for someone who may know nothing about bitcoin.

> This letter explains how to recover my bitcoin. Bitcoin is a digital currency I hold myself, not at a bank or exchange. No company can recover it for you. Nobody genuine will ever ask you for the words written on the recovery sheets; anyone who does is trying to steal it. There is no rush: it does not expire.

### 2. Roughly what there is

Give an order of magnitude, not an exact balance, and the date you wrote it. It helps your executor and heirs judge how much care and expert help is worth paying for.

### 3. How the wallet is set up

Name the setup in plain words, and the technical words an expert will need.

> It is a 2-of-3 multisig wallet: three keys, any two of which can move the money. One key is on a hardware wallet (a small device), one on my phone, and one somewhere else. The wallet's "descriptor", a line of text that lets any multisig wallet software find the coins, is stored with the keys.

[What a wallet descriptor is](/blog/wallet-descriptor-explained) explains why that line matters so much.

### 4. Where each piece is

List each key, its backup and the descriptor copies by **location only**:

- "Hardware wallet: in the home safe. Its seed words: at [bank] safe deposit box."
- "Phone: my phone. Its backup: a file in [place], opened by a recovery code written on a card at [place]."
- "Third key: with [person], who knows to expect this letter."
- "Descriptor copies: with each of the above."

Keep any two keys in different places, and say so.

### 5. What to do, step by step

Describe the steps in the order they should happen:

1. Don't rush, and don't tell strangers what you hold.
2. Contact [trusted technical person] first.
3. Gather any two keys and the descriptor.
4. Import the descriptor into multisig-capable wallet software, and check that the first address matches the one written here: [first address].
5. Move the coins to a new wallet the heirs control, or sell through an exchange in the heir's own name.

[Recovering a multisig wallet without the app that made it](/blog/recover-multisig-without-app) covers those steps in detail.

### 6. Who can help, and who can't

Name one or two people who understand bitcoin and whom you trust, with how to reach them. Then name the rule that protects heirs from the most common scams: genuine helpers guide you, they never need to take the keys or the words away.

### 7. What not to do

> Do not type the recovery words into any website or app, or send them to anyone. Do not pay a "recovery service". Do not follow instructions from anyone who contacts you out of the blue, including people claiming to be from a wallet company. If something feels urgent, stop: urgency is how scams work.

[Seed phrase phishing](/blog/seed-phrase-phishing) shows the scripts scammers use, which is worth your heirs seeing once.

## Where to keep the letter

- **With your will**, or a copy with your lawyer or executor.
- **A copy with the person you name as technical helper.**
- **Not in the same place as any seed words.** The letter tells people where the keys are. Next to a key, it hands over a map and the treasure together.

## Keep it current

Update the letter when:

- you change devices, replace a key or create a new wallet (a new wallet means a new descriptor and a new first address);
- a key's location changes;
- your helper changes;
- every year or two otherwise, at the same time as other estate paperwork.

A good test: give the letter (and only the letter) to someone you trust and ask them to tell you what they'd do. Where they hesitate is where the letter is unclear. [Rehearse your recovery](/blog/rehearse-bitcoin-recovery) covers the hands-on part.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server. It has no dedicated inheritance feature today; its design makes a letter like this straightforward. [Bitcoin inheritance without a company](/blog/bitcoin-inheritance-without-a-company) covers the wider plan.

For a Trikey wallet, the letter's "where each piece is" section names:

- **the hardware wallet and its seed words**, kept apart;
- **the phone's backup file and its recovery code**, kept apart. The backup holds key 2 and the wallet's descriptor ([mobile app](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#mobile-app-react-native));
- **the guardian's printed "Recover on a new phone" code**, which holds no secret and is meant to be kept with the hardware wallet ([recovery flows](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#recovery-flows));
- **your alert contacts**, who are told if anyone starts a recovery and can cancel it.

Because the wallet is a plain `wsh(sortedmulti(2,…))` descriptor, heirs can recover the coins with any two keys in other multisig software, without Trikey ([design decisions](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#decisions-so-far)).

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest), and don't build an inheritance plan on it for real funds yet. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Should I put my seed phrase in my will?

No. Wills can become public records in some places, and are read by several people. Say in the will that the bitcoin exists and point to the letter; keep the words themselves in their own safe places.

### Who should hold the letter?

Your executor or lawyer, plus the person you name as technical helper. It's safe to share widely because it contains no secrets.

### What if my heirs know nothing about bitcoin?

That's who the letter is for. Write it for a careful beginner, name a person who can help, and keep the steps short. The most important line is the warning about scams.

### Do I need a lawyer?

For the will, usually yes. The letter itself is a practical document you can write yourself, and update without changing the will.

### What if I lose one key after writing the letter?

Recover with the other two, move the coins to a new wallet, and update the letter with the new descriptor and first address. An outdated letter that points to an old wallet can send heirs looking in the wrong place.
