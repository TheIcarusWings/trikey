---
title: "Quantum Computers and Your Bitcoin: What Is Exposed Today"
description: "Is your bitcoin safe from a quantum computer? What a quantum machine would break, which coins show their public key, and what you can do now."
date: 2026-12-03
slug: quantum-computers-bitcoin-wallet
keywords: [quantum computer bitcoin wallet, is my bitcoin safe from quantum, bitcoin self-custody, output descriptor, 2-of-3 multisig, bitcoin wallet privacy]
draft: true
queue: 23
---
This week two news items put quantum computers back in front of bitcoin holders. On 2 December 2026 the NSA, CISA and the US National Cyber Director put out a joint statement. On 3 December Cloudflare said it will be fully post-quantum in 2027. If you searched "is my bitcoin safe from quantum", this post gives a calm answer: what a quantum computer would break, which coins are exposed today, what bitcoin's developers are proposing, and what you can do now. Nobody knows when, or whether, a machine big enough will exist. That is the honest starting point.

## What happened this week

According to [reporting by The Record](https://therecord.media/cisa-oncd-nsa-cryptography-warnings-quantum-resistance-guidance), the agencies said AI companies had disclosed recent discoveries that affect the security of some cryptographic systems in use. They did not say which discoveries. They also said the advances "do not present an immediate and widespread threat" to that cryptography. The NSA separately told operators of the most sensitive government networks to speed up their move to quantum-resistant encryption (as of December 2026).

[Cloudflare's post](https://blog.cloudflare.com/project-quantum-leap/) moves its target for being fully post-quantum from 2029 to 2027, and names AI-accelerated research as one reason (as of December 2026).

A third item came a few days earlier: Anthropic's theoretical work on lattice cryptography, [reported on 30 November](https://thequantuminsider.com/2026/11/30/anthropic-finds-theoretical-quantum-attack-on-math-behind-u-s-security-standards/). That work targets the math behind two new standards, ML-KEM and ML-DSA. Reviewers called it theoretical and far from practical against the standard settings. It is not an attack on bitcoin's keys, which use different math.

So: not a reason to panic, and not a reason to shrug. Governments and large companies are moving earlier. It is worth understanding what is at stake for a bitcoin wallet.

## What a quantum computer would actually break

A **quantum computer** uses quantum physics to solve some math problems much faster than an ordinary computer. It does not speed up everything. Two algorithms matter here.

**Shor's algorithm** attacks the math behind bitcoin's signatures. Bitcoin proves you own a coin with a digital signature, either ECDSA or Schnorr, both on a curve called secp256k1. The private key is a secret number, and the **public key** is a point on the curve computed from it. Today, going from the public key back to the private key is infeasible. Shor's algorithm would make it possible on a large enough quantum computer. Whoever had the private key could sign a payment as you.

A key point: Shor's algorithm needs a public key to work on. It recovers a private key from a public key. It does nothing with a key that nobody has seen.

**Grover's algorithm** is the other one. It speeds up brute-force guessing, but only by a square root. That roughly halves the strength of a hash function or a symmetric cipher, measured in bits. SHA-256, used in mining and in addresses, and symmetric encryption such as AES-256, are not meaningfully threatened by this.

How big a machine is needed? A [March 2026 estimate from Google Quantum AI](https://research.google/blog/safeguarding-cryptocurrency-by-disclosing-quantum-vulnerabilities-responsibly/) says fewer than 500,000 physical qubits could break 256-bit elliptic-curve keys. The same post puts Google's current chip at 105 physical qubits. An estimate is a design on paper. When such a machine might exist, nobody knows.

## Which coins are exposed

A coin is **exposed** when its public key is visible on the blockchain or elsewhere. Then Shor's algorithm has something to work on. The rest is a matter of how the coin was received and spent.

**Exposed already:**

- **Very old pay-to-public-key coins.** Early bitcoin outputs put the public key directly in the script.
- **Reused addresses.** When you spend from an address, the transaction reveals the public keys. If more bitcoin is received to that same address afterwards, that new bitcoin sits behind a key everyone has seen.
- **Taproot (P2TR) outputs.** A Taproot address contains the output key itself, not a hash of it. The key is public from the moment the address exists.

**Hidden until the first spend:**

- **P2PKH, P2WPKH and P2WSH, including multisig.** These addresses contain only a **hash** of the key or script. A hash cannot be reversed, and Shor's algorithm does not help against it. The public keys appear only when you spend from the address.

**The short window.** When you send a payment, its public keys are broadcast and wait in the **mempool**, the waiting room for unconfirmed transactions, until a miner includes it. Hiding keys until spend time helps against a slow attacker, who needs hours or longer to find a key. It does not help against a fast one who could derive the private key and publish a competing payment before yours confirms. Hashed addresses are a real layer of protection, but not a complete answer.

## xpubs and descriptors: keep them private

An **xpub** is an extended public key. A wallet uses it to derive a long list of public keys, one per address. A **descriptor** is the full wallet recipe, and it contains the xpubs. [What a wallet descriptor is and why you back it up](/blog/wallet-descriptor-explained) is covered in its own post.

The point for this topic: an xpub reveals the public key of every address in that wallet, including addresses that have never been used. If an xpub leaks, the hash protection described above is gone for all of them. They are not stolen today. But the keys are no longer hidden. Treat xpubs and descriptors as private data. This is also good privacy practice: whoever has your xpub can see all your addresses and balances.

## Harvest now, decrypt later

Coins are not the only thing at stake. **Harvest now, decrypt later** means someone records encrypted messages today, keeps them, and opens them years later when they have a quantum computer. It only matters for data that is still sensitive after those years.

It works against encryption that starts with an elliptic-curve or RSA key exchange, because Shor's algorithm breaks that exchange. Nostr's encrypted messages, NIP-04 and NIP-44, use a key exchange on secp256k1, the same curve as bitcoin. NIP-44 has no post-quantum mode. Symmetric encryption by itself is fine, but the key agreement in front of it is the weak link.

## Bitcoin's fix, and why it takes years

Bitcoin developers have proposals, but nothing is adopted. As of December 2026:

- [BIP-360](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki) is a draft. It proposes a new output type, called pay-to-Merkle-root, that removes the key path spend, so an output does not commit to a public key. It does not include a post-quantum signature scheme, and it says it does not by itself protect against the short-window attacks above. It has no activation date.
- [BIP-361](https://github.com/bitcoin/bips/blob/master/bip-0361.mediawiki) is also a draft. It builds on the first and proposes phasing out the old signature types in stages. It has no activation date.

A draft is a proposal under discussion, not a rule. Even a good proposal needs a long chain of steps:

1. The community agrees on a design, including which post-quantum signature scheme to use.
2. A **soft fork** activates it. That is a rule change that nodes opt into.
3. Wallets and hardware wallets add support.
4. Every holder moves their coins to the new type.

Each step takes time, and the last needs millions of people to act. This is why the discussion is happening now, long before anyone knows whether a machine is coming.

## What you can do now

This is general hygiene, not financial advice.

- **Do not reuse addresses.** Use a fresh receive address every time.
- **After you spend from an address, do not receive to it again.** Treat a spent address as finished.
- **Keep xpubs and descriptors private.** Share them only with software or people you trust, and only when needed.
- **Follow the BIP-360 and BIP-361 discussion.** When a quantum-safe output type exists, wallets will announce how to move.
- **Be wary of anyone selling a "quantum-proof" coin or product.** Bitcoin has no adopted quantum-safe standard yet, so a claim like that is ahead of the facts.

Good hygiene is not a guarantee. It shrinks the set of coins a future attacker could reach.

## What this means for Trikey

[Trikey](/) is an open-source 2-of-3 bitcoin wallet. Its wallets are plain `wsh(sortedmulti(2,…))` multisig, which is P2WSH. So every public key stays hashed until a spend, and the app shows a fresh receive address every time. Trikey stays on P2WSH as the default. A Taproot key path would put a key on-chain.

There is one place where the design is exposed in the way described above. The phone and the guardian talk over NIP-44, inside NIP-59 gift wraps. Like all nostr encryption, that is not quantum-safe: someone who records those messages today could read them with a future quantum computer. They carry wallet details such as xpubs and payments waiting for a co-signature (PSBTs). Private keys never travel in them. Whether to add a post-quantum layer to those messages is an open question in the design notes.

When bitcoin adds a quantum-safe output type, Trikey wallets move to it like any other wallet. That needs hardware wallet support too. The design notes are in [DESIGN.md, Quantum computers](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#quantum-computers).

If you want to compare setups, [single-sig vs multisig](/blog/single-sig-vs-multisig) and [2-of-3 multisig explained](/blog/2-of-3-multisig-explained) explain what the multisig structure does and does not protect.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Is my bitcoin safe from quantum computers today?

No quantum computer today can break bitcoin's keys. The open question is a future machine, and nobody knows when or whether one will exist. Coins whose public key is already visible would be reachable first.

### Does a quantum computer break SHA-256 and mining?

Not in any meaningful way. Grover's algorithm only halves the strength of a hash function. The threat is to signatures, not to hashing.

### Is a multisig wallet quantum-safe?

No. A multisig wallet uses the same signature math. It does hide its keys behind a hash until the first spend, which helps against slow attacks, but it is not a quantum fix.
