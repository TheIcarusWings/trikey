---
title: "Air-Gapped Signing with QR Codes: What It Protects"
description: "What an air-gapped bitcoin wallet with QR codes protects, what it doesn't, how animated QR PSBTs work, and the checks that matter on the device's screen."
date: 2026-12-09
updated: 2026-12-14
slug: air-gapped-qr-signing
keywords: [air gapped bitcoin wallet qr, air-gapped signing, animated qr psbt, BBQr, UR, hardware wallet camera]
draft: false
---
Some hardware wallets never plug into anything. They have a camera and a screen, and every payment travels between them and your phone or computer as **QR codes**: the app shows a code, the device scans it, and the device shows a code back. This is called **air-gapped signing**, because there's no cable or radio link, only light. It sounds like the most secure option, and in some ways it is. This post explains what an air gap protects, what it doesn't, and how to use one well.

## How QR signing works

A payment from a hardware wallet is usually a **PSBT**, a partially signed bitcoin transaction ([BIP 174](https://github.com/bitcoin/bips/blob/master/bip-0174.mediawiki)): the app builds it, the device signs it, the app sends it. [PSBTs explained](/blog/psbt-explained) covers the format. With QR codes, the round trip looks like this:

1. The wallet app builds the PSBT and shows it as a QR code on its screen.
2. The hardware wallet's camera scans it. The device shows what it's about to sign: each output's address and amount, and the fee.
3. You check that on the device's screen and approve.
4. The device shows the signed PSBT as a QR code, and the app scans it back.

A PSBT is often too big for one QR code, especially for multisig, which carries several keys and scripts. So it's split into a series of codes that play as an **animation**. Two formats are common:

- **UR** (Uniform Resources), from Blockchain Commons, splits data into parts the reader can collect in any order ([UR specification](https://github.com/BlockchainCommons/Research/blob/master/papers/bcr-2020-005-ur.md)).
- **BBQr**, from Coinkite, encodes PSBTs and transactions into a series of QR codes, with optional compression, designed to work on devices with very little memory ([BBQr](https://github.com/coinkite/BBQr)).

Your app and your device need to speak the same one. Many speak both.

## What an air gap protects

- **No data channel for malware.** A USB or Bluetooth connection is a two-way link that a compromised computer or phone can probe, attack, or use to send malformed data. A camera only accepts images, and the device decides what to show back. That's a much smaller surface.
- **No drivers or pairing.** Nothing to install, no Bluetooth pairing to spoof, and no cable that might carry power or data you didn't expect.
- **A clear moment of intent.** Every signature needs you to hold the device up and scan. Nothing can be signed silently in the background.
- **Easy inspection.** Anyone can read what the QR codes contain. With a cable, you'd need special tools to see what passes between the two devices.

## What it doesn't protect

An air gap removes a channel. It doesn't fix the reasons people actually lose money.

- **A swapped address is still a swapped address.** If malware on your phone builds a PSBT that pays the attacker, the QR code carries that PSBT faithfully. Only your check of the address on the device's screen catches it. [How to check a bitcoin address on your hardware wallet](/blog/verify-bitcoin-address-hardware-wallet) covers that check.
- **Change still needs proof.** In a multisig, the device can confirm that change returns to your wallet only if the wallet is registered on it. Otherwise it may show the change as an unknown output, or not check it at all.
- **The seed is the seed.** An air-gapped device whose seed words are photographed, typed into a website, or stored badly is no safer than any other. [Storing a seed phrase](/blog/seed-phrase-storage) covers that part.
- **Firmware and supply chain.** An air gap doesn't help if the device itself, or its firmware, isn't genuine. Buy from the maker and update only through its official process. [Buying a hardware wallet](/blog/buying-hardware-wallet-supply-chain) covers the checks that matter.
- **Data can leave through the screen.** In principle, malicious firmware could leak information through the QR codes it shows. Open-source, reproducible firmware and a device from a trusted source are what protect against that, not the air gap itself.

So an air gap is a real improvement against one kind of attack: a compromised computer reaching into the device over a cable. It's not a substitute for checking what you sign.

## Using an air-gapped device well

1. **Register the multisig wallet on the device** before using it, by scanning the wallet's descriptor or setup file. The device can then check addresses and change for itself.
2. **Check the first receive address** on the device's own screen against the app.
3. **On every payment, read the destination and amount on the device**, not on the phone. Check the fee too.
4. **Keep the camera's view clean.** Scan in good light, and if a scan stalls, let the animation loop rather than restarting the app. Fountain-coded formats fill in the missing parts as they loop.
5. **Update firmware from the maker's site**, usually by a microSD card for air-gapped devices, and verify the file if the maker tells you how.

## QR, USB or Bluetooth?

Each link has trade-offs, and none replaces the screen check.

- **QR:** the smallest attack surface and easy to audit. It's slower for big multisig payments, and needs a camera and decent light.
- **USB:** fast and reliable. The cable is a full data channel to the computer.
- **Bluetooth:** convenient with a phone. Adds pairing and a radio link, which the device's own security has to handle.

For a multisig vault you use a few times a year, the extra seconds of QR are rarely a burden. For a device you sign with daily, convenience matters more. [Choosing a hardware wallet for multisig](/blog/hardware-wallet-for-multisig) covers the other features to compare.

## Where Trikey fits

[Trikey](/) is an open-source 2-of-3 wallet in which you hold all three keys: a hardware wallet, your phone, and the Trikey Guardian on your own home server.

- **QR support is built.** The app signs PSBTs with air-gapped devices over animated QR, in both UR and BBQr. It also signs messages over a text QR, which the guardian uses to check approvals, on the models that can ([mobile app](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#mobile-app-react-native); [hardware wallets by feature](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#hardware-wallets-by-feature)).
- **Not in the public app yet.** The QR devices are at the `preview` stage, so the public app doesn't offer them until they've been tested on real devices. Today the public app pairs with Ledger ([feature stages](https://github.com/TheIcarusWings/trikey/blob/main/docs/design/public-release.md)).
- **Some devices only co-sign payments.** SeedSigner can't sign Trikey's approval messages at the multisig path without signing blind, so the design offers it for payments only, rather than trade a clear on-screen check for convenience ([hardware wallets by feature](https://github.com/TheIcarusWings/trikey/blob/main/DESIGN.md#hardware-wallets-by-feature)).

**Status:** Trikey is open source and has **not been independently audited**. Try it on test networks (signet, testnet4 or regtest); if you use mainnet anyway, use only an amount you can afford to lose. The [testers guide](https://github.com/TheIcarusWings/trikey/blob/main/docs/testers.md) explains how.

## FAQ

### Is an air-gapped hardware wallet more secure?

It removes one way to attack the device: a direct data link from a compromised computer or phone. It doesn't stop you approving a payment to a wrong address, so the screen check matters just as much.

### Why does the QR code keep changing?

The payment is too large for one code, so it's split into parts shown as an animation. The device collects them as they loop. With fountain-coded formats, parts can arrive in any order.

### My device won't read the animated QR. What can I try?

More light, a steadier hand, the phone's screen brightness up, and a little distance so the whole code fits in the camera's view. Check that the app and the device use the same format (UR or BBQr).

### Can a QR code contain malware?

A QR code is just data. What matters is how the device parses it, which is why firmware updates and open-source code matter. A well-built device treats every scanned code as untrusted input and shows you what it means before signing.

### Do I still need to check the address on the device?

Yes. An air gap protects the channel, not the content. If the phone built a payment to the wrong address, the device will faithfully show it, and only you can catch it.
