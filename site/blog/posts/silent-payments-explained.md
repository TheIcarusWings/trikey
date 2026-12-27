---
title: "Silent Payments: A Reusable Address Without Address Reuse"
description: "What bitcoin silent payments are: one static address you can publish, a fresh on-chain address for every payment, how scanning works, and the trade-offs."
date: 2026-12-10
slug: silent-payments-explained
keywords: [silent payments bitcoin, bip 352, static bitcoin address, address reuse, bitcoin donation address privacy]
draft: true
queue: 36
---
Bitcoin's privacy advice has always been "use a new address for every payment". That's easy when you can hand someone a fresh address each time, and awkward when you can't: a donation page, a profile, an invoice template, a friend who sends you something every month. People end up reusing one address, and anyone can then see every payment it ever received. **Silent payments** fix this. You publish one static address, and every payment to it lands at a different, unlinkable address on the blockchain. This post explains how they work, what they cost, and where they're supported.

## The problem with one address

When you post a normal bitcoin address publicly:

- **everyone can see every payment to it**, and the total;
- **every payment is linked to the others**, and to you, if the address is tied to your name;
- **when you spend those coins together**, you link them to your other coins as well.

Earlier fixes asked the sender to talk to you first (to get a fresh address), or used an extra "notification" transaction on the blockchain that itself leaked information. [Address reuse](https://en.bitcoin.it/wiki/Address_reuse) explains why reuse hurts.

## How silent payments work

Silent payments are specified in [BIP 352](https://github.com/bitcoin/bips/blob/master/bip-0352.mediawiki). In the BIP's words, it's "a protocol for static payment addresses in Bitcoin without on-chain linkability of payments or a need for on-chain notifications".

In plain terms:

1. **You publish a silent payment address.** It starts with `sp1` (or `tsp1` on test networks) and contains two public keys: a **scan key** and a **spend key**.
2. **The sender's wallet works out a fresh address** from your scan key and the private keys of the coins it is spending. Only the sender and you can calculate it. It's an ordinary taproot address (`bc1p…`).
3. **The payment goes to that fresh address.** To everyone else, it looks like any other taproot payment. Nothing links it to your published address, or to other payments you received.
4. **Your wallet finds it by scanning.** It checks transactions on the blockchain with your scan key, recognises the ones meant for you, and can spend them with your spend key.

No interaction, no notification transaction, and a different address every time.

## What it costs

Nothing is free, and silent payments move the work to the receiver.

- **Scanning is heavier than an ordinary wallet sync.** Your wallet (or a server you trust with the scan key) has to examine every eligible transaction since you started, not just look up known addresses. Light clients can do it with help from a server, at some cost in privacy to that server.
- **The scan key reveals what you receive.** Whoever holds it can see your incoming payments, though they can't spend them. Keep it on hardware you control.
- **Not every input type works.** The fresh address is derived from the sender's input keys, and only single-key input types count: the BIP lists taproot, native segwit, nested segwit and legacy single-key inputs. A payment that spends only multisig coins can't make a silent payment by itself.
- **Hardware wallets mostly can't verify it yet.** The device sees a plain taproot output, not your `sp1` address, so it can't confirm the output really belongs to the address you typed. The wallet app should show both so you can compare.
- **Support is still growing.** Both sender and receiver need wallets that implement BIP 352.

## Labels: telling payers apart

Silent payments support **labels**: variants of your address that share the same scan key but let your wallet see which variant a payment used. You might give one label to your employer and another to a donation page, and know which payments came from where, without scanning separately for each.

Labels are for your own bookkeeping, not for privacy between payers. BIP 352 notes that anyone can tell that labelled addresses belong to the same person, because they share the scan key. If you need two identities that can't be linked, use two separate wallets.

## Backing up a silent payment wallet

BIP 352 is designed to use existing seed phrase or descriptor methods for backup and recovery: the scan and spend keys derive from your wallet's seed. Two extra details make a restore smoother:

- **The wallet's start date** (often called its birthday). Scanning starts from there instead of from the beginning of the blockchain, which saves a lot of time.
- **The labels you handed out**, so the restored wallet knows which ones to look for.

As with any wallet, rehearse a restore on a test network before you rely on it.

## Good uses

- **A donation address** on a website or profile.
- **A long-term payment address** you give to an employer, a client or a family member.
- **Anywhere you'd otherwise reuse one address** because asking for a new one each time is impractical.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server. **Receiving silent payments** is built, and for now it is in the separate Trikey Test app, not the public app ([feature stages](https://github.com/TheIcarusWings/trikey/blob/main/docs/design/public-release.md)). As designed in [silent payments](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#silent-payments):

- **Checked against the BIP's test vectors.** Trikey's implementation of BIP 352 passes every case in the BIP's official test vectors.
- **Your guardian scans, not a public server.** The guardian reads each block from your own node and finds payments to you. It can do this while locked, after a power cut, because the scan key can find payments but not spend them.
- **Received coins move into the vault one by one.** Each coin found is swept into the vault separately, to its own address, so the sweeps don't link your payments to each other. Moving them needs your biometric prompt.
- **Sending uses a small helper coin.** A multisig vault has no eligible input on its own, so the phone keeps a small single-key "helper coin" and spends it alongside the vault coins. The design lists the privacy trade-off plainly: it links the helper coin to the vault on chain.
- **The device shows a taproot address.** As with other wallets, the hardware wallet can't verify the `sp1` recipient itself, so the app shows both addresses for you to compare. [How to check a bitcoin address on your hardware wallet](/blog/verify-bitcoin-address-hardware-wallet) covers that check.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Is a silent payment address safe to post publicly?

Yes, that's what it's for. Posting it reveals no balance and no payments. Each payment to it lands at a fresh address that only you can recognise.

### Can someone see how much I've received?

Not from the address alone. Only whoever holds the scan key can find the payments. That's you, or a server you choose to trust with it.

### Do I need a special wallet to send to a silent payment address?

Yes, the sender's wallet must support BIP 352 to work out the fresh address. Ordinary wallets can't pay an `sp1` address.

### Is it the same as a reusable payment code?

Both aim at a reusable identifier, but earlier payment-code schemes needed a notification transaction on the blockchain first. Silent payments need no notification at all; the receiver finds payments by scanning.

### Why does my hardware wallet show a bc1p address instead of sp1?

Because the payment really goes to a taproot (`bc1p`) address derived from the `sp1` one. Most devices can't do that derivation themselves yet, so compare the taproot address on the device with the one your wallet app shows.
