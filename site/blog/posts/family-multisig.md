---
title: "Helping Family Hold Bitcoin Without Holding It for Them"
description: "How to help family hold their own bitcoin with multisig: who keeps which key, what you can and can't do as the helper, and the conversations to have first."
date: 2026-12-06
slug: family-multisig
keywords: [family bitcoin multisig, help family self custody bitcoin, collaborative custody family, multisig for parents, bitcoin family plan]
draft: true
queue: 32
---
Sooner or later, the person in the family who "knows about bitcoin" gets asked to look after someone else's. A parent wants to buy some, a sibling inherited a little, a partner wants to stop leaving it on an exchange. The easy answer is "send it to my wallet and I'll keep it safe". That's custody: if you lose your keys, get hacked, fall out, or die, their bitcoin goes with yours. There's a better middle ground, where they own their bitcoin and you help without being able to take it. This post shows how that works with multisig, and the conversations to have before you set it up.

## Three ways to help, from most to least control

1. **You hold it for them.** Their coins sit in your wallet. Simplest for them, and the worst outcome if anything happens to you, your keys or your relationship. It also makes you responsible in a way you may not want, legally and personally.
2. **They hold a single key, you teach.** They set up their own wallet and seed backup, and you're on call for questions. They're fully in control, and fully exposed: one lost or stolen seed decides everything.
3. **Shared multisig: they hold two keys, you hold one.** A 2-of-3 wallet where they keep two keys and you keep the third. They can spend without you. You alone can't spend anything. If they lose one key, your key plus their other key get them back in.

The third is what most people mean by "helping without holding". [2-of-3 multisig explained](/blog/2-of-3-multisig-explained) covers the mechanics.

## Who keeps which key

A typical family setup:

- **Their hardware wallet:** key 1. They approve larger payments on it.
- **Their phone or a second device:** key 2. Their everyday key.
- **Your key:** key 3. A hardware wallet, a seed in your safe, or a co-signer you run. It's their recovery key, not a spending key for you.

Rules that keep it fair:

- **They can always spend without you.** Two of their own keys are enough. If you're unreachable, nothing stops them.
- **You can never spend without them.** One key is not enough, whatever happens to you.
- **Write down who holds what**, and give them a copy of the wallet's descriptor, the record that lets any multisig wallet find the coins. [What a wallet descriptor is](/blog/wallet-descriptor-explained) explains why that matters.

## What you can and can't do as the helper

You can:

- help them recover if they lose one key, by signing with yours;
- check their setup and help them rehearse a recovery;
- refuse to sign something that looks like a scam, if your key is the one they reach for.

You can't, and shouldn't:

- move their coins on your own;
- see their balance, unless they share the descriptor with you (that's their choice);
- be their only backup. If your key is the only way back for them, they're depending on you more than they think.

## The conversations to have first

- **Is this help, or a loan?** Be clear that the coins are theirs. Agree on what happens if you fall out. With the 2-of-3 above, nothing needs to happen: they spend with their two keys and set up a new wallet without you.
- **What if something happens to you?** Your key is part of their safety net. Tell them where it is, or who to contact, so it isn't lost with you. [Bitcoin inheritance without a company](/blog/bitcoin-inheritance-without-a-company) covers how.
- **What if something happens to them?** Their heirs need to know about the wallet, the two keys, and you. You're one key, not the plan.
- **Scams.** Agree on one rule: nobody genuine ever asks for seed words, not even you. If someone calls claiming to be you and asks for them, it isn't you.
- **Pressure.** Talk through what each of you would do if someone tried to force a payment. A setup where one person's keys can't move everything protects both of you.

## Keep it simple enough to use

Family setups fail when they're too clever. A few habits help:

- **Same devices where possible**, so you can help them over the phone.
- **One page of plain instructions**: which key is where, how to pay, and who to call.
- **Rehearse once a year**: restore a key on a spare device and check the first address matches. [Rehearse your recovery](/blog/rehearse-bitcoin-recovery) walks through it.
- **Start small.** Use a small amount until both of you are comfortable.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server.

For families, the design includes **guardian for family**: someone who runs a guardian (the **host**) can hold key 3 for a person they know (the **guest**), who keeps their own hardware wallet and phone. It's built, and for now it is in the separate Trikey Test app, not the public app ([feature stages](https://github.com/TheIcarusWings/trikey/blob/main/docs/design/public-release.md)). As designed in [guardian for family](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#guardian-for-family):

- **Invite-only.** The host makes a single-use invite. The guest's phone accepts it only after an "I understand" step that explains what the host can and can't do.
- **The host sees little.** The guardian never learns the guest's addresses or balance. It does see each payment it co-signs (amount and recipient), and the total of a recovery.
- **The guest keeps control.** Each guest's wallet has its own rules and its own policy engine, separate from the host's wallet, and the guest can leave by moving to a new guardian (Replace guardian).
- **The trust is stated plainly.** A dishonest host, or anyone who controls the host's box, together with someone holding the guest's phone or hardware wallet, could skip the limit, the delay and the alerts. The invite screen says so word for word.

[A bitcoin co-signer on your home server](/blog/self-hosted-bitcoin-cosigner-umbrel-start9) covers what running the guardian involves.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Is it safer for me to just hold my parents' bitcoin?

Usually not. It puts all of it at the mercy of your keys, your security and your circumstances. A 2-of-3 where they hold two keys keeps it theirs, while still letting you help them recover.

### Can I see how much they have?

Only if they share the wallet's descriptor with you. Your one key doesn't reveal their balance on its own.

### What if we fall out?

With a 2-of-3 where they hold two keys, they don't need you. They can move everything to a new wallet with their own keys, and your key becomes useless.

### What if I lose my key?

They're still fine: they have two keys. Set up a new wallet together and move the coins, so they have a full backup again.

### Should my key be a hardware wallet or a seed on paper?

Either works. A hardware wallet is easier to sign with in a hurry; a seed on paper can't be hacked while it sits in a safe. What matters most is that it's kept somewhere safe, away from their keys.
