---
title: "Dust Attacks and Coin Control"
description: "What a bitcoin dust attack is, what tiny unexpected payments can reveal about your wallet, and how coin control (labels and freezing) keeps them harmless."
date: 2026-12-06
updated: 2026-12-28
slug: dust-attacks-coin-control
keywords: [bitcoin dust attack, dust attack, coin control, freeze utxo, bitcoin privacy, utxo labels]
draft: false
---
You open your wallet and see a payment you didn't expect: a few hundred satoshis from an address you don't know. It looks harmless, even generous. Often it is harmless. Sometimes it's a **dust attack**: a tiny payment sent to watch what you do with it. This post explains what dust is, what such an attack can and can't do, and how **coin control** (seeing your coins one by one, labelling them, and freezing the ones you don't want to spend) makes it a non-event.

## Coins, not a balance

A bitcoin wallet doesn't hold a balance the way a bank account does. It holds separate **coins**, called UTXOs (unspent transaction outputs). Each payment you receive is one coin. When you pay, your wallet picks one or more coins, spends them whole, and sends the leftover back to you as a new coin, the **change**.

Most wallets do this picking for you and show only the total. That's convenient, and it's why a dust attack can work: you don't see which coins your wallet chose.

## What "dust" means

**Dust** is a coin so small that spending it would cost more in fees than it's worth. Bitcoin Core, the most widely used node software, defines it that way in its relay policy: an output is dust if spending it would cost more than its value at a minimum "dust relay" fee rate. At the default rate, that comes to 546 satoshis for an old-style address and 294 for a native segwit single-key address ([Bitcoin Core's policy code](https://github.com/bitcoin/bitcoin/blob/master/src/policy/policy.cpp); checked November 2026). Nodes running that policy won't relay a new transaction that creates outputs below it.

In everyday talk, "dust" also means any coin too small to be worth spending at today's fees, which can be thousands of satoshis when fees are high.

## How a dust attack works

The attacker sends tiny coins to many addresses, and then waits.

1. **The dust lands** as a new coin in your wallet, next to your others.
2. **You make an ordinary payment** later. Your wallet, picking coins automatically, may include the dust along with your real coins to cover the amount.
3. **The attacker watches the blockchain.** A transaction that spends several coins together suggests they all belong to one owner. That common assumption is how chain-analysis companies group addresses into wallets.
4. **Your addresses are linked.** The address that got the dust is now publicly tied to the others in that payment, and to the change. If any of them is already linked to your name (an exchange withdrawal, an invoice, a donation page), the rest may be too.

The goal is information: which addresses belong together, how much they hold, and who might own them. That can feed targeted phishing, scams that know your balance, or worse.

## What a dust attack can't do

- **It can't take your coins.** Receiving a payment gives nobody any power over your wallet. Your keys are untouched.
- **It can't spend the dust for you.** Only your wallet can include it in a payment.
- **It does nothing if you never spend the dust.** An unspent coin reveals no more than the address it sits at.

So the defence is simple: don't let the dust be spent together with your other coins.

## Look-alike dust: a different trick

Some tiny payments aren't about privacy at all. In **address poisoning**, the attacker sends dust from an address that starts and ends like one you use, so it shows up in your history. Later, you copy "the usual address" from that list and pay the attacker. [Address poisoning and clipboard malware](/blog/address-poisoning-clipboard-malware-daily-limit) covers that attack. The fix there is never to copy an address from your transaction history.

## Coin control: the defence

**Coin control** means managing your coins individually instead of letting the wallet pick blindly. Three tools do most of the work.

### Labels

Give each coin a short note when it arrives: "salary", "exchange withdrawal", "from Alex", "unknown dust". Labels show you at a glance which coins are safe to spend together and which aren't. [BIP 329](https://github.com/bitcoin/bips/blob/master/bip-0329.mediawiki) is a standard format for exporting labels, so they can move with you between wallets that support it.

### Freezing

**Freeze** a coin you don't want to spend: unexpected dust, or a coin whose history you'd rather keep apart from the rest. A frozen coin stays in your wallet, but automatic selection skips it. This is the main defence against a dust attack: freeze the dust and forget it.

### Choosing coins by hand

For a payment where privacy matters, pick the coins yourself. Avoid spending coins with different origins together, such as a coin from a KYC exchange alongside one you received privately, because the payment will link them on-chain for good.

## What to do when unexpected dust arrives

1. **Don't spend it, and don't send it back.** Returning it is a transaction that links your coin publicly, which is exactly what the sender wants.
2. **Freeze it** if your wallet supports coin control, and label it "unknown dust".
3. **Don't trust any address it came from.** Never copy that address, or anything that looks like one of yours, from your history.
4. **Ignore any message that comes with it.** A transaction can carry text, and some dust arrives with "claim your reward" links. They lead to phishing sites. [Seed phrase phishing](/blog/seed-phrase-phishing) shows the scripts they follow.

If the dust is large enough to be worth having one day, you can spend it later on its own, to an address you don't mind linking. Most of the time, leaving it frozen is the right answer.

## Consolidating small coins, carefully

Lots of small coins of your own cost more to spend, because each one adds an input to a payment. **Consolidating** them (sending them together to yourself in one transaction, when fees are low) saves fees later. If a consolidation sent at a low fee sits unconfirmed for too long, it can be sped up ([fee bumping explained](/blog/fee-bumping-rbf-cpfp)). Just remember it also links every coin you include, so leave out frozen dust and coins you want to keep apart. In a multisig wallet this matters more: a 2-of-3 native segwit input is about 105 virtual bytes against about 68 for a single key, so each extra coin costs more to spend.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server. The app has coin control built in ([coin control](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#coin-control-decided-2026-11-05-built)):

- **A coin list** with each coin's amount, confirmations and where it came from (a payment you made, one you received, or change), and a label you set.
- **Freeze.** A frozen coin is skipped by automatic selection, "Send max" and Consolidate, and the app refuses a manual pick of it until you unfreeze it.
- **Pick coins on Send.** If the coins you pick carry different labels, the review screen warns that spending them together links them on-chain.
- **Consolidate**, by default at the slow fee speed, and the app says whether fees are low right now. A consolidation counts against the daily limit only by its fee, because its output returns to the wallet as change.
- **Labels travel with you.** Labels and freezes live on the phone and in its encrypted backup, and export and import in BIP 329.

- **Dust doesn't block a recovery.** If you recover through the guardian ([Delay & Notify](/blog/delay-and-notify-time-locked-recovery)), coins that arrive after the recovery starts, dust or a late deposit, can be added to the sweep to the same destination ([rules the guardian enforces](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#rules-the-guardian-enforces)).

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Is a dust attack dangerous?

Not to your coins directly: nobody can take anything by sending you a payment. The risk is to your privacy, if the dust is spent together with your other coins, and to your attention, if it comes with a phishing message.

### Should I send the dust back?

No. Sending it anywhere links it to your other coins, and to you, on-chain. Freeze it and leave it.

### My wallet has no coin control. What can I do?

Avoid spending until you can choose coins, or move to a wallet that offers coin control and freezing. Some wallets let you send "all coins except" particular ones; check yours.

### Can I get rid of dust?

You don't need to. A frozen coin costs nothing to keep. If you ever empty the wallet, you can spend it then, knowing it links to whatever it's spent with.

### Why did I receive a few hundred sats from a stranger?

Often because your address was public (a donation page, a forum post, an old transaction) and someone sent dust to many addresses at once. It doesn't mean your wallet was hacked.
