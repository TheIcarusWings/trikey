---
title: "Stuck Bitcoin Payment? Fee Bumping Explained"
description: "Why a bitcoin payment gets stuck, and how to speed it up: RBF and CPFP explained in plain words, who can use each, and the mistakes that make it worse."
date: 2026-12-09
slug: fee-bumping-rbf-cpfp
keywords: [rbf cpfp explained, stuck bitcoin transaction, replace by fee, child pays for parent, speed up bitcoin transaction]
draft: true
queue: 35
---
You sent a bitcoin payment and it's sitting there, unconfirmed, for hours. Your money isn't lost, but it isn't where it should be either. Almost always the cause is a fee that was too low for how busy the network became. There are two standard ways to fix it: **Replace-By-Fee (RBF)** and **Child-Pays-For-Parent (CPFP)**. This post explains why payments get stuck, how each fix works, who can use which, and what not to do while you wait.

## Why payments get stuck

Every bitcoin payment pays a fee, measured in satoshis per virtual byte (sat/vB). Miners fill each block with the payments that pay the most per byte. When many people are sending at once, the fee rate needed to get into the next block rises. A payment sent at a rate that was fine an hour ago can drop to the back of the line.

Until it confirms, the payment waits in the **mempool**, the pool of unconfirmed payments each node keeps. It can wait there a long time, and if fees stay high, some nodes eventually drop it. Then the coins are simply back in your wallet, as if the payment never happened.

So a stuck payment has three possible endings: fees fall and it confirms; it's dropped and you can send again; or you bump its fee.

## RBF: send it again, with a higher fee

**Replace-By-Fee** means making a new version of the same payment that pays a higher fee, and broadcasting it to replace the old one. It spends the same coins, so only one of the two can ever confirm.

- **Who can do it:** the sender, because only the sender can sign a payment from those coins.
- **How the fee rises:** usually by taking more out of the sender's change.
- **The rules:** nodes accept a replacement only if it pays more in total and enough more per byte to be worth relaying. [BIP 125](https://github.com/bitcoin/bips/blob/master/bip-0125.mediawiki) describes the original "opt-in" rules: a payment signals that it may be replaced. Bitcoin Core 28.0 changed its default to accept replacements of any unconfirmed payment, signalled or not ([release notes](https://github.com/bitcoin/bitcoin/blob/master/doc/release-notes/release-notes-28.0.md)). Many wallets still signal it to be safe.

Most wallets that support it call it "Speed up", "Bump fee" or "Increase fee". With a hardware wallet, you sign the replacement on the device just as you signed the original, and the device shows the same recipient and amount, with a higher fee.

## CPFP: a child payment that pays for both

**Child-Pays-For-Parent** works from the other side. If a stuck payment has an output you control (the change, if you sent it; the payment itself, if you received it), you can spend that output in a new "child" payment with a high fee. Miners can't include the child without the parent, so they look at the two together. If the pair's average fee rate is high enough, both get mined.

- **Who can do it:** anyone who controls an output of the stuck payment, sender or receiver.
- **Cost:** you pay for both payments' size at the higher rate, so it costs more than RBF.
- **Useful when:** you're the receiver and can't change the sender's payment, or the original can't be replaced.

## Which to use

- **You sent it and your wallet offers "Speed up":** use RBF. It's cheaper and cleaner.
- **You're receiving and the sender won't bump it:** use CPFP from your wallet, if it supports spending unconfirmed coins.
- **Neither is possible:** wait. Fees usually fall within hours or days. If the payment is dropped, the coins come back.

## What not to do

- **Don't send the same payment again as a new transaction.** If both confirm, you've paid twice. Use your wallet's bump feature, which replaces the original instead.
- **Don't pay a "transaction accelerator" website** that asks for your seed or wallet file. Speeding up never needs your seed words.
- **Don't panic about lost money.** A stuck payment can't confirm partially. It either confirms in full, gets replaced, or disappears and the coins return.

## Fee bumping in a multisig wallet

Everything above works the same for a multisig wallet, with two differences worth knowing.

- **Bigger payments, bigger bumps.** A multisig input carries several public keys and signatures, so it's larger than a single-key one: about 105 virtual bytes for a 2-of-3 native segwit input against about 68 for a single key. At the same fee rate, the bump costs more in satoshis.
- **The replacement needs the same signatures as the original.** If two devices signed the payment, two devices sign the replacement. Plan for that if the payment is urgent and one device is far away.

[Single-sig or multisig](/blog/single-sig-vs-multisig) covers that size difference and what it costs over time.

## Avoiding it next time

- **Look at the fee estimate before sending** and pick a speed that fits how soon it must arrive.
- **Keep change outputs** in payments that matter: without change, RBF has nothing to take the extra fee from, and CPFP has nothing to spend.
- **For a deadline, pay a bit more.** A small extra fee costs less than a stuck payment.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server. It has a "Speed up" for outgoing payments ([speed up (RBF)](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#speed-up-rbf-of-a-spending-payment)):

- **Every payment signals RBF.** The replacement spends the same coins and pays the same amount to the same recipient. Only the fee changes, taken from the change.
- **The phone checks the replacement before signing:** that it is a real replacement of the original, paying the same people the same amounts.
- **Signed like any payment.** The phone and the guardian sign it while it fits in what's left of the daily limit; otherwise the hardware wallet signs. A speed-up of a payment the guardian co-signed counts only the extra fee against the limit. [Choosing a daily spending limit](/blog/daily-spending-limit-bitcoin) covers the limit.
- **Where it can't help.** A payment with no change (send max), a silent payment and a recovery sweep can't be sped up this way, and the app says why. CPFP for incoming payments is listed as not built yet.

[PSBTs explained](/blog/psbt-explained) shows how a replacement passes between the phone and the hardware wallet.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Is my bitcoin lost if a payment is stuck?

No. It either confirms, gets replaced by a bumped version, or is dropped from the mempool, and then the coins are back in your wallet.

### How long can a payment stay unconfirmed?

It depends on fees and on each node's settings. Bitcoin Core drops an unconfirmed payment after two weeks by default, or sooner if its mempool fills up and the payment's fee is among the lowest.

### Can the receiver speed up my payment?

Yes, with CPFP, if their wallet can spend an unconfirmed incoming payment. They pay the extra fee.

### Why can't I bump a "send max" payment?

There's no change to take the extra fee from. Some wallets can lower the amount sent instead, but that changes what the recipient gets.

### Does fee bumping work with a hardware wallet?

Yes. You sign the replacement on the device like any payment, and it shows the recipient, the amount and the new fee.
