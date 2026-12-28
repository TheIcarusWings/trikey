---
title: "Trying a Bitcoin Wallet on Signet or Testnet4"
description: "How to try a bitcoin wallet on signet or testnet4: what test networks are, how to get free test coins, which to pick, and the mistakes that cost real money."
date: 2026-12-10
updated: 2026-12-28
slug: signet-testnet4-guide
keywords: [signet faucet, testnet4 wallet, bitcoin test network, signet vs testnet4, test bitcoin wallet]
draft: false
---
Before you trust a new wallet, a new hardware wallet or a new recovery plan with real money, you can try all of it with bitcoin that's worth nothing. Bitcoin has **test networks** for exactly that: they work like the real network, use the same kinds of addresses and transactions, and their coins have no value. This post explains the two you're most likely to use, **signet** and **testnet4**, how to get coins on them, and how to avoid the few mistakes that turn a test into a real loss.

## What a test network is

A test network is a separate bitcoin blockchain, with its own blocks, its own coins and its own nodes. Software treats it as a different network: test addresses usually start with `tb1` instead of `bc1`, and wallets keep test wallets apart from real ones. Nothing you do there touches the main network ("mainnet"), and nobody pays anything for test coins.

That makes test networks the right place to:

- learn how a wallet works before using it with savings;
- check that a hardware wallet signs what you expect;
- rehearse a recovery, including the parts you'd never risk on real money, like losing a device on purpose;
- try software that's new or experimental, or not yet audited ([what "not audited" means](/blog/not-audited-what-it-means)).

## Signet

**Signet** ([BIP 325](https://github.com/bitcoin/bips/blob/master/bip-0325.mediawiki)) adds a signature to every block: on the default signet, only a small set of signers can produce blocks. The BIP's own phrase for the goal is "reliably unreliable". Blocks arrive at a steady pace, without the sudden bursts and long gaps older test networks were known for.

- **Pros:** predictable block times, small and quick to sync, and wide support in wallets and node software.
- **Cons:** block production depends on its signers, so it's less like mainnet's open mining.

## Testnet4

**Testnet4** ([BIP 94](https://github.com/bitcoin/bips/blob/master/bip-0094.mediawiki)) is the newest public proof-of-work test network. It replaced testnet3, whose difficulty rules had a quirk that kept resetting difficulty to 1, causing "block storms" and an absurdly high block height. Testnet4 keeps the rule that lets a block be mined at minimum difficulty after 20 minutes without one, but fixes the way that used to reset the whole period. Bitcoin Core supports it with the `-testnet4` option, from version 28.0 ([release notes](https://github.com/bitcoin/bitcoin/blob/master/doc/release-notes/release-notes-28.0.md)).

- **Pros:** mined like mainnet, so it's closer to how the real network behaves.
- **Cons:** blocks can still be uneven, and some software supports only signet or the old testnet3.

## Which to pick

- **For trying a wallet or a recovery:** either works. Pick the one your wallet, your hardware wallet and your node all support. Signet is usually the easiest, because it syncs quickly.
- **If you run your own node and Electrum server:** they must be on the same test network as your wallet. A signet wallet can't see testnet4 coins, or the other way round.
- **Avoid testnet3** for new setups. Most tools have moved on.

## Getting test coins

Test coins come from **faucets**: websites that send a small amount of signet or testnet4 bitcoin to an address you paste in.

1. Create a wallet on the test network you chose, and copy a receive address (`tb1…`).
2. Search for a faucet for that network ("signet faucet", "testnet4 faucet"), and paste the address.
3. Wait for a confirmation. A block explorer that supports the network shows the payment.

Some rules worth keeping:

- **Never pay for test coins**, and never enter anything but a test address. A "faucet" that asks for a seed phrase, a mainnet address or money is a scam.
- **Take only what you need.** Faucets are run by volunteers and their supply is limited.
- **Send them back** to the faucet's return address when you're done, if it lists one.

## Hardware wallets on test networks

Most hardware wallets support test networks, but each does it differently: some have a separate test app or mode, some a setting, some use a separate test derivation path. Follow the device's own documentation. A few things hold for all of them:

- The device should show test addresses (`tb1…`) when it's on a test network.
- **You can use the same seed** for testing, because test networks use different derivation paths and addresses, but many people prefer a separate test device or a separate seed to keep things simple.
- **Never type a real seed into a test wallet app** on a phone or computer. Test or not, the words are the words.

## Mistakes that cost real money

- **Sending real bitcoin to a test address**, or the other way round. Wallets should refuse, because the address formats differ, but check that you're on the network you think you are.
- **Mixing up two wallets in one app.** Name the test wallet clearly, "TEST - signet", so you never send savings from it by mistake.
- **Trusting a test as proof of mainnet safety.** A test shows that the steps work. It doesn't prove the software is free of bugs that only show with real coins and real fees.

## Rehearse what matters

A test network is where to practise the things you hope never to do for real:

- restore a wallet from its seed and check the first address matches;
- for multisig, import the descriptor into another app and sign with two keys;
- lose a device on purpose and recover without it.

[Rehearse your recovery](/blog/rehearse-bitcoin-recovery) walks through that safely, and [recovering a multisig wallet without the app that made it](/blog/recover-multisig-without-app) covers the descriptor route.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server. It's built to be tried on test networks first.

- **Signet and testnet4 in the published app.** Release builds offer mainnet, testnet4 and signet. The separate Trikey Test app adds regtest and the simulator for developers ([mobile app](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#mobile-app-react-native)).
- **The guardian on the same network.** The guardian reads the chain from your own node and Electrum server, which must run on the same test network as your wallet. Signet is the quickest to sync ([testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md)).
- **Everything can be rehearsed.** A payment inside the daily limit, one over it with the hardware wallet, restoring the phone from its backup, and a full recovery after "losing" the phone, which waits out the 7-day minimum delay with alerts, as it would for real. The testers guide lists each step.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Are signet or testnet4 coins worth anything?

No, and they're meant not to be. If someone offers to buy or sell test coins, ignore it. Their value comes only from being free.

### Can I use my real seed phrase on a test network?

Technically yes, since test networks derive different addresses. But it puts your real words on more devices and apps, so most people use a separate seed for testing.

### Why does my test wallet show no balance after using a faucet?

Check that the wallet, the faucet and the explorer are all on the same network (signet vs testnet4), that the address starts with `tb1`, and that a block has confirmed the payment.

### What's regtest?

A private test network you run on your own computer, where you mine blocks on demand. It's for developers. Signet and testnet4 are shared public networks, better for trying a wallet as a user.

### Is testnet3 still usable?

It still exists, but its difficulty quirk makes it erratic, and newer software prefers signet or testnet4. Use one of those for anything new.
