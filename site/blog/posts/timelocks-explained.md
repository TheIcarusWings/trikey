---
title: "Bitcoin Timelocks Explained: CSV, CLTV and Waiting Periods"
description: "Bitcoin timelocks explained in plain words: absolute and relative locks, CLTV and CSV, how they're used for vaults and inheritance, and their limits."
date: 2026-12-07
updated: 2026-12-28
slug: timelocks-explained
keywords: [bitcoin timelock explained, CheckLockTimeVerify, CheckSequenceVerify, nLockTime, relative timelock, bitcoin inheritance]
draft: false
---
Bitcoin can say "not yet". A payment can be valid only after a certain block or date, and a coin can be locked so it can't move until some time has passed. These **timelocks** are behind many of the safety features people want from self-custody: inheritance plans that open after a year, vaults that give you time to react to a theft, and spending limits that hold even without a server. This post explains the four kinds of timelock in plain words, how they're used, and what they can't do.

## Two questions: when, and since when

Every timelock answers one of two questions.

- **Absolute:** "not before block 950,000" or "not before 1 June 2027". The lock points at a fixed moment on the blockchain's clock.
- **Relative:** "not until 1,008 blocks after the coin was received". The lock counts from when the coin being spent was confirmed.

And each can be set in one of two places.

- **On the transaction:** the payment itself says it can't be mined before a certain time. Anyone holding the keys can simply make a different payment without the lock.
- **In the script:** the coin's spending conditions include the lock, so *every* payment from it must respect it. This is the kind that protects you from someone who has your keys.

Two places times two kinds gives the four tools below.

## Absolute locks: nLockTime and CLTV

**nLockTime** is a field every bitcoin transaction has. If it's set, the transaction can't be included in a block until the chain reaches that height or time. A value below 500,000,000 is read as a block height, and anything above it as a Unix timestamp. Wallets often set it to the current height as a small privacy and fee-sniping measure.

On its own, nLockTime doesn't lock a coin. It's a property of one signed transaction. Whoever holds the keys can sign another transaction without it.

**CHECKLOCKTIMEVERIFY (CLTV)**, added by [BIP 65](https://github.com/bitcoin/bips/blob/master/bip-0065.mediawiki), puts an absolute lock into the coin's script. The script says, in effect, "this key can only spend after block X". Any transaction spending it must carry an nLockTime at least that late, so no one can move the coin early, whatever keys they hold.

Typical use: **inheritance**. A wallet can have a normal spending path for you and a second path, say an heir's key, that only becomes valid after a date. If you're still around, you move the coins to a fresh wallet before that date to reset it.

## Relative locks: nSequence and CSV

**Relative lock-time** ([BIP 68](https://github.com/bitcoin/bips/blob/master/bip-0068.mediawiki)) reuses each input's sequence number to say "this input can't be mined until N blocks (or N × 512 seconds) after the coin it spends was confirmed". Only 16 bits are used, so the longest relative lock is 65,535 blocks, about a year and three months, or about a year in time units.

**CHECKSEQUENCEVERIFY (CSV)**, added by [BIP 112](https://github.com/bitcoin/bips/blob/master/bip-0112.mediawiki), puts that relative lock into the script, the same way CLTV does for absolute time. A coin locked with CSV can't move until it has been confirmed for long enough, however many keys you hold.

Typical uses:

- **Vaults and recovery paths:** "the backup key can spend, but only after the coin has sat still for 30 days". If someone starts using the backup key, the owner has a month to notice and move the coins first.
- **Lightning channels**, which use CSV to give each side time to respond to an old, cheating channel state.

## Which clock?

Time-based locks don't use your phone's clock, or even the latest block's own timestamp. Since [BIP 113](https://github.com/bitcoin/bips/blob/master/bip-0113.mediawiki), they use the **median time past**: the median timestamp of the last 11 blocks. It runs about an hour behind real time and can't be pushed forward by a single miner.

Block-based locks count blocks. On average a block comes every 10 minutes, about 144 a day, but the pace varies. A lock of 1,008 blocks is "about a week", not exactly a week.

## What timelocks can't do

- **They can't be undone.** A coin locked until next year stays locked until next year, even if you need it today. Test any timelocked setup with small amounts first, ideally on a test network.
- **They don't watch for you.** A recovery path that opens after 30 days only helps if someone notices within those 30 days. A lock needs alerts, or a habit of checking, to protect anything.
- **They need wallet support.** A script with timelocks has to be understood by every device that signs for it. Many wallets and hardware wallets support descriptors and [miniscript](https://bitcoin.sipa.be/miniscript/) for this today, but not all. Check every device before you rely on one.
- **Lock times are limits, not schedules.** A transaction that becomes valid after a lock still needs someone to sign it, or to have signed it in advance, and broadcast it.

## Timelocks you sign, and waiting periods a co-signer enforces

Not every "waiting period" in a bitcoin wallet is an on-chain timelock. There are two different designs:

- **A timelock in the script or in pre-signed transactions.** Bitcoin itself enforces it. Nobody can shorten it, and nobody needs to be online for it to hold. The cost is the limits above: support from every signing device, and no way to change your mind.
- **A delay enforced by a co-signer.** A key holder (a server, or a box you run) refuses to sign a recovery until a waiting period has passed, and sends alerts in the meantime. It works with the plainest multisig script, which every hardware wallet supports, and it can be cancelled. The cost is that it depends on that co-signer following its rules.

Both are useful, and they protect different things. The first is stronger against someone who compromises the co-signer. The second is more flexible, and works with every device.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server. It uses both kinds of waiting period, in different places.

- **The guardian's Delay & Notify is a co-signer delay.** If your phone is lost, a recovery waits 7, 14 or 30 days with daily alerts, and any of your devices or alert contacts can cancel it. The guardian co-signs only once three clocks agree: its own clock, the chain's median time past, and the number of blocks since the start (144 per day on public networks). So a box with a wrong clock can't shorten it ([rules the guardian enforces](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#rules-the-guardian-enforces)). The script stays plain `wsh(sortedmulti(2,…))` so every major hardware wallet can co-sign it ([design decisions](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#decisions-so-far)). [Delay & Notify](/blog/delay-and-notify-time-locked-recovery) explains the whole flow.
- **Recovery Key mode uses BIP 68 relative timelocks.** For people without a home server, the phone's spending balance is refilled from the vault by a chain of payments the phone and the hardware wallet sign in advance. Each refill carries a relative lock of 1,008 blocks, so at most one refill confirms in any 1,008-block window, whoever holds the chain ([Recovery Key mode](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#recovery-key-mode-no-home-server)). This mode is built, and for now it is in the separate Trikey Test app ([feature stages](https://github.com/TheIcarusWings/trikey/blob/main/docs/design/public-release.md)).

[Bitcoin inheritance without a company](/blog/bitcoin-inheritance-without-a-company) covers how a waiting period fits into an inheritance plan, and [what to write in an inheritance letter](/blog/inheritance-letter) covers the instructions your heirs will need to use it.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### What's the difference between CLTV and CSV?

CLTV locks a coin until a fixed block height or date. CSV locks it until a number of blocks or a length of time has passed since the coin was confirmed. Both are in the coin's script, so they bind every payment from it.

### Can I lock my own bitcoin so I can't spend it for a year?

Yes, with a CLTV script, but wallets rarely offer it, and there's no undo. If you lose access to the script details, the coins can be stuck for good. Try it with a small amount on a test network first.

### How long can a relative timelock be?

Up to 65,535 blocks (roughly 15 months) or 65,535 units of 512 seconds (roughly a year), because BIP 68 uses only 16 bits of the sequence number.

### Do timelocks cost more in fees?

A little. The script gets longer, and so does the data needed to spend it. For a few extra conditions the difference is small, but it adds up over many payments.

### Does my wallet use timelocks already?

Probably, without your noticing: many wallets set nLockTime to the current block height on every transaction. That's a small anti-fee-sniping measure, not a lock on your coins.
