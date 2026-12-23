---
title: "\"Not Audited\": What It Means for Open-Source Wallets"
description: "What a security audit of a bitcoin wallet is, what \"not audited\" means for open-source wallets, what an audit doesn't prove, and how to judge the risk."
date: 2026-12-23
slug: not-audited-what-it-means
keywords: [is open source wallet safe, wallet security audit, not audited bitcoin wallet, open source bitcoin wallet security, independent security review]
draft: true
queue: 38
---
Many bitcoin wallets, especially new open-source ones, carry a warning: "not audited". It sounds alarming, and it's meant to make you careful. But what does it actually mean, what would an audit change, and how should it affect what you do? This post explains what a security audit is, what it can and can't prove, and how to weigh an unaudited wallet sensibly.

## What a security audit is

A **security audit** (or independent security review) is when people outside the project, usually a specialist firm, spend a fixed amount of time looking for weaknesses in a piece of software. For a wallet, that typically means:

- reading the code that creates and stores keys, signs payments and talks to other devices;
- checking that the cryptography is used correctly;
- trying to break the design: what happens if a device is stolen, a server is hacked, a message is replayed?
- writing a report of findings, ranked by severity, which the project then fixes.

A good audit has a clear **scope** (what was reviewed), a **version** (which code), and a **published report** that anyone can read.

## What "not audited" means

It means no independent party has done that review. It does *not* mean the code is known to be insecure, and it doesn't mean no one has looked at it. It means you're relying on the developers' own care, on anyone else who chose to read the code, and on how the software has held up in use so far.

For an open-source wallet, "not audited" is often a matter of money: professional audits are expensive, and small projects frequently can't pay for one.

## What an audit doesn't prove

An audit is valuable, but it's easy to read too much into the word.

- **It covers one version.** Code changes after the audit aren't covered. A wallet "audited in 2024" may have very different code today.
- **It covers a scope.** Firms review what they're asked to review, in the time they're paid for. Parts outside the scope weren't looked at.
- **It finds bugs; it doesn't prove there are none.** Audited software still has security bugs found later.
- **It says nothing about how you use the wallet.** Most bitcoin losses come from phishing, lost backups and stolen seed phrases, not from bugs in wallet code. [Seed phrase phishing](/blog/seed-phrase-phishing) shows the most common one.

So "audited" is a good sign, not a guarantee, and "not audited" is a reason for care, not a verdict.

## Open source helps, but isn't an audit

Open-source code can be read by anyone, which makes hidden backdoors much harder and lets independent experts check whatever they care about. But "anyone can review it" doesn't mean anyone has. Open source makes a review *possible*; an audit makes one *happen*.

What open source does guarantee, if the project is built so the published app can be traced to the published code, is that what you run is what was reviewed. [Reproducible builds](/blog/reproducible-builds-wallets) explains how that link is checked.

## How to judge an unaudited wallet

Before trusting one with real money, look at:

1. **What the project says about itself.** A clear, honest status (pre-alpha, beta, not audited) is a good sign. Claims like "bank-grade security" or "unhackable" are not.
2. **Whether the design is written down.** A public design document and threat model let others check the reasoning.
3. **How it handles reports.** Look for a security policy and a private way to report problems.
4. **Whether you can leave.** If the wallet uses standard formats (seed phrases, descriptors, PSBTs), you can recover your coins in other software if the project disappears or a bug is found. [Recovering a multisig wallet without the app that made it](/blog/recover-multisig-without-app) shows how.
5. **How much a single bug could cost you.** A multisig setup where no one device or app can move everything limits the damage any one bug can do.
6. **How long it has been used, and by whom.** A track record of real use without serious incidents counts for something. It's no proof either, but problems tend to surface once many people rely on a wallet.

## How to use an unaudited wallet sensibly

- **Start on a test network.** Signet and testnet4 coins are worthless, so a bug costs nothing. [Trying a bitcoin wallet on signet or testnet4](/blog/signet-testnet4-guide) shows how.
- **Use only an amount you can afford to lose** if you move to real bitcoin.
- **Keep your backups in standard formats**, so you can leave at any time.
- **Watch the project's releases** for security fixes, and update.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server. It is **not independently audited**, and it says so on every page and in the app wherever it offers mainnet.

- **A decision, written down.** There's no budget for a paid security review, so the code is open for anyone to review, and every release keeps saying it isn't audited ([public release plan](https://github.com/TheIcarusWings/trikey/blob/main/docs/design/public-release.md)).
- **A starting point for reviewers.** The security review brief lists the security goals, scenario by scenario, each pointing at where the design claims it, and invites reviewers at any depth ([review brief](https://github.com/TheIcarusWings/trikey/blob/main/docs/security/review-brief.md)).
- **Internal reviews are recorded, not presented as audits.** The design document notes each finding of the project's own security reviews and what changed ([threat model](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#threat-model)), and the entropy review is published in full ([entropy review](https://github.com/TheIcarusWings/trikey/blob/main/docs/security/entropy-review.md)).
- **You can leave without it.** The wallet is a plain `wsh(sortedmulti(2,…))` descriptor, so any multisig-capable wallet can recover the coins with two keys ([design decisions](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#decisions-so-far)).
- **Limits on what one bug can do.** A phone alone can only spend up to a daily limit; anything larger, and any loosening of the rules, needs the hardware wallet ([rules the guardian enforces](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#rules-the-guardian-enforces)).

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Is an open-source wallet safe without an audit?

It can be, but you're trusting the developers and whoever chose to read the code. Treat it as experimental: try it on a test network, and use only small amounts on mainnet.

### Does an audit mean a wallet is safe?

It means a specific version was reviewed, within a scope, by people outside the project. It's a strong signal, not a guarantee. Check which version and scope it covered.

### How much does a security audit cost?

It varies widely with the size of the code and the firm. For a full wallet, it's usually far more than a small open-source project can afford, which is why many aren't audited.

### Can I review a wallet's code myself?

If it's open source, yes. Even without deep expertise, reading the design document, the threat model and the security policy tells you a lot about how seriously the project takes security.

### What should I do if I find a security bug?

Report it privately, following the project's security policy, rather than in a public issue, so it can be fixed before anyone exploits it.
