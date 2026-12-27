---
title: "Nostr for Wallets: Encrypted Messages Between Your Devices"
description: "How a bitcoin wallet can use nostr to talk between your own devices: encrypted messages through public relays, what relays see and don't, and the trade-offs."
date: 2026-12-22
slug: nostr-encrypted-wallet-messages
keywords: [nostr bitcoin wallet, nostr encrypted messages, nip-44, gift wrap nip-59, self-hosted wallet communication]
draft: true
queue: 37
---
A wallet spread across several devices has to let them talk. Your phone needs to ask your home server to co-sign a payment; your home server needs to tell you when something unusual happens. The usual answer is a company server in the middle, or opening a port on your home router. **Nostr** offers a third way: send encrypted messages through public relays that anyone can run, with no accounts and no open ports. This post explains how that works, what the relays can and can't see, and what it costs.

## What nostr is

Nostr is a simple open protocol for passing signed messages, called **events**, through servers called **relays**. Every participant has a key pair: the public key is its identity, and every event it publishes is signed with the private key. A relay stores events and forwards them to anyone who asks. That's all a relay does.

Nostr is best known for social apps, but the same pieces fit wallets well:

- **No accounts.** A device's identity is just a key. There's no sign-up, no password reset, and no company that can lock you out.
- **No inbound connections.** Your devices connect *out* to relays. A home server doesn't need an open port, a fixed IP address or a domain name.
- **Many relays, none special.** Devices can use several relays at once, and switch if one goes away. You can run your own.

## Encrypting the content: NIP-44

On its own, a nostr event is public. For wallet traffic, the content must be encrypted so that only the intended device can read it.

[NIP-44](https://github.com/nostr-protocol/nips/blob/master/44.md) is nostr's standard for encrypted payloads. In its current version, the two devices derive a shared secret from their keys (secp256k1 ECDH), then encrypt with ChaCha20 and authenticate with HMAC-SHA256. It also pads messages, though the spec itself notes that padding "only partially obscures true message length".

## Hiding who talks to whom: gift wraps (NIP-59)

Encryption hides *what* is said, but a plain event still shows *who* sent it, to whom, and when. For a wallet, that's sensitive too: anyone watching a relay could see which phone talks to which home server, and how often.

[NIP-59](https://github.com/nostr-protocol/nips/blob/master/59.md) "gift wraps" an event to hide most of that metadata. In the NIP's own terms, the message (a "rumor") is encrypted inside a "seal" signed by the real author, and the seal is encrypted again inside a "gift wrap" signed by a random, one-time key. The relay sees only the outer wrap: a throwaway sender, the recipient, and a deliberately randomised timestamp. The same layering is the basis of nostr's private direct messages ([NIP-17](https://github.com/nostr-protocol/nips/blob/master/17.md)).

## What relays can and can't see

With NIP-44 encryption inside a NIP-59 gift wrap:

- **Relays can't read the content.** Amounts, addresses and requests are encrypted to the recipient.
- **Relays can't see the real sender**, only a one-time key.
- **Relays can see the recipient's public key**, so they know a key is receiving messages, and roughly how large and how frequent they are.
- **Relays can see your IP address** when your device connects, unless you use Tor or a VPN.
- **Relays can drop or delay messages.** They can't forge them, because every inner message is signed, but they can fail to deliver. That's why apps use several relays.

## Other things a wallet protocol must handle

Encryption isn't the whole story. A message protocol for money also needs:

- **Replay protection.** An old, valid message sent again mustn't trigger the same action twice. Messages carry unique ids, and receivers remember what they've already handled.
- **Expiry.** A request that arrives hours late shouldn't still count. [NIP-40](https://github.com/nostr-protocol/nips/blob/master/40.md) adds an expiration timestamp to events.
- **Binding to what's being signed.** A co-signing request should name the exact payment, for example by its hash, so a message can't be reused for a different one.
- **Approvals on a device screen.** A message proves which *key* sent it, not that a person agreed. Anything that loosens security should also need a signature from a hardware wallet, where the person reads it on its own screen.

## Nostr Wallet Connect is something else

You may have heard of **Nostr Wallet Connect** ([NIP-47](https://github.com/nostr-protocol/nips/blob/master/47.md)). It's a standard for apps to reach a *Lightning* wallet over nostr, for example so a website can request a payment. It uses the same building blocks, but it's a different protocol with a different job.

## Trade-offs

- **Relays are third parties.** They see metadata and can censor. Use several, and consider running your own.
- **Latency.** Messages pass through a relay, so there's a short delay. That's fine for wallet requests and alerts, though not for anything real-time.
- **Keys must be kept safe.** A device's nostr key is its identity. If it leaks, someone can pose as that device, which is why a wallet design should never let that key alone move money.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server. The phone and the guardian talk over nostr ([protocol](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#protocol-nostr); [design decisions](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#decisions-so-far)):

- **Messages are JSON-RPC requests**, encrypted with NIP-44 inside NIP-59 gift wraps, addressed to the guardian's key. Relays see ciphertext, and your home server needs no open port.
- **Every request carries an id, a NIP-40 expiry, and the hash of the payment it refers to.** The guardian drops old or repeated messages.
- **Several relays**, with your own relay optional (Umbrel has a nostr relay app). The guardian's alerts can also go out by email, ntfy, a webhook or Telegram, so a relay outage doesn't silence them.
- **The phone's nostr key can't move money.** It's the phone's identity towards the guardian. A payment still needs the guardian's signature, within the daily limit, or the hardware wallet's, and loosening any rule needs the hardware wallet ([what the phone keeps, and where](https://github.com/TheIcarusWings/trikey/blob/main/docs/security/phone-storage.md)).

[A bitcoin co-signer on your home server](/blog/self-hosted-bitcoin-cosigner-umbrel-start9) covers what the guardian does with those messages.

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Is nostr a blockchain?

No. It's a protocol for signed messages passed through relays. There's no chain, no token and no consensus. Relays just store and forward events.

### Can a nostr relay steal my bitcoin?

Not by itself. It can't read encrypted messages or forge signed ones. It can drop messages or see metadata, so a wallet must never let a relay, or a nostr key alone, authorise moving money.

### Do I need a nostr account?

No accounts exist in nostr. A device makes its own key. Some wallets let you use a nostr app you already have, for example to receive alerts.

### Should I run my own relay?

It's optional. It reduces what third parties see and keeps working if public relays go down. Home-server platforms often offer one as an app.

### Is nostr private?

Encrypted, gift-wrapped messages hide content and the real sender. Relays still see the recipient's key, rough sizes and timing, and your IP address unless you use Tor or a VPN.
