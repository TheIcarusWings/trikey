# Releasing Trikey

How a release goes out, start to finish. The why behind each safeguard is in
[android-signing.md](android-signing.md) ("How a release is published", "The `release` environment") and
[packaging/README.md](../packaging/README.md). Releases below 1.0.0 are `x.y.z-alpha` (the tag, the
guardian image, the Umbrel version and the CHANGELOG heading); from 1.0.0 they are plain `x.y.z`, and the examples below
drop the `-alpha`. The APK files keep their `trikey-alpha-` names either way: installed apps and Obtainium find updates
by that name (DESIGN.md, "Decisions so far").

## 1. Move the version

```sh
git checkout -b release/0.1.26 origin/main
node tools/release/bump.mjs 0.1.26
```

It moves all ten places that name the version: the three package.json files, Expo's app.json, the lockfile, the guardian
image tag in the compose file, the Umbrel package and the Start9 manifest, and the Umbrel and Start9 versions. If a file
didn't name the current version it says which, and you fix that one by hand. `e2e/test/unit/release-versions.test.ts`
fails a release PR whose versions disagree.

## 2. Write the notes

- **CHANGELOG.md:** a section `## [0.1.26-alpha] - YYYY-MM-DD` above the last one, in the
  [Keep a Changelog](https://keepachangelog.com) form. `release.yml` takes the GitHub release's notes from it, and Zapstore's
  `zsp` takes the listing's notes from it. Say what changed for the people using it, with the PR numbers, and what to
  update first (the guardian, then the app).
- **packaging/umbrel/trikey-guardian/umbrel-app.yml:** `releaseNotes`, a few lines for the Umbrel App Store.
- **packaging/start9/startos/versions/current.ts:** `releaseNotes`, one paragraph.
- **docs/beta-checklist.md:** tick what this release closes.

## 3. The release PR

Commit with the usual author, push, and open a PR titled `Release 0.1.26-alpha`. Merge it when every check is green,
including the iOS and Android launch checks, with **squash** (GitHub signs the commit it writes). Nothing else should
be merged between the release PR's CI and its merge.

## 4. The pipeline: approvals and your signature

On the merge, `release.yml` sees a new version with a CHANGELOG section, tags `v0.1.26-alpha`, makes a **draft**
pre-release and dispatches the builds. The `release` environment asks the owner to approve, on the
[Actions page](https://github.com/TheIcarusWings/trikey/actions):

1. **Docker**: pushes the guardian image with `GHCR_PUSH_TOKEN`, after two clean builds give the same digest.
2. **Android test APK**: signs the three APKs (Trikey, Trikey FOSS, Trikey Test) with the release key; one approval
   covers all three.
3. **Sign the draft** (not an approval, a command on your computer), once 1 and 2 are green:

   ```sh
   node tools/release/sign-release.mjs v0.1.26-alpha
   ```

   In a checkout with `npm ci` done, `gh` signed in and python3. It downloads the draft's files, shows the manifest of
   their SHA-256, asks you to type the tag back, then asks your signer app (Amber, nsec.app) over NIP-46 for a
   signature with Trikey's publisher key (from 0.1.28-alpha the founder's npub, packaging/release-signer.npub; in Amber,
   the Icarus Wings account): paste the `bunker://` URL from the signer app (or set `TRIKEY_BUNKER`) and
   approve there, with the signer app in front. A bunker link works for one connection only, so the first time give
   the tool a new connection link (one zsp hasn't used); it keeps its connection key in `~/.config/trikey/nip46/` and
   the same link works from then on. If the signer says "already connected", make a new link. Never an nsec: the tool
   refuses one. It checks the signature, uploads
   `trikey-<tag>-SHA256SUMS` and its `.event.json` to the draft and publishes the event to relays. If no relay took it,
   `node tools/release/sign-release.mjs v0.1.26-alpha --relays-only` tries again later. Why and what it guards:
   docs/design/signed-releases.md.
4. **Publish release**, last: checks the draft's files (byte-for-byte compose files, the verified digest, both APKs'
   certificate and app id, checksums, and your signature), then publishes. The release is immutable from then on.
   Without the signature it fails with the command above: sign, then re-run its `publish` job.
5. **Umbrel store**, when `UMBREL_STORE_AUTOPUBLISH` is set: `publish-release.yml` dispatches it once the release is
   published; it checks the signature again and asks for one more approval.

Each run shows **Review deployments**: tick `release`, then **Approve and deploy**. An approval can take a minute to
show. **Approve within a few days:** the Android sign jobs fetch the APKs the build jobs kept for 7 days, and fail once
those are gone (then re-run the whole Android run and approve again). Publish release waits 3 hours for the builds and
your signature; if it ran out, re-run it once both are done. If a check fails, the release stays a draft: fix the cause and re-run that workflow. Don't publish a draft by
hand; the one time it was done (0.1.23) the checks had all passed and only the last comparison was broken.

The Android builds fetch Maven Central's libraries from Google's mirror of it, because Maven Central rate-limits
GitHub's runners (packaging/android/maven-central-mirror.gradle), and run Gradle again when a download failed
(packaging/android/retry-download.sh). A rebuild with packaging/VERIFY.md uses Maven Central itself.

## 5. After it's public

- **Umbrel store**, unless `UMBREL_STORE_AUTOPUBLISH` is set: copy `packaging/umbrel/` from the tag into
  [trikey-umbrel-store](https://github.com/TheIcarusWings/trikey-umbrel-store), pin the image to the digest the release's
  `trikey-guardian-compose.yml` names (`...:0.1.26-alpha@sha256:...`), update the version line in its README, and
  squash-merge that as a PR.
- **Zapstore:** in a checkout of `main`, `zsp check zapstore.yaml` and `zsp check packaging/zapstore/foss/zapstore.yaml`.
  If `published_version_code` hasn't reached the new version after an hour or two (it hasn't so far: Zapstore doesn't
  pick up our pre-releases, zapstore/relay#16), the owner publishes each with `zsp publish <config>`, signing with the
  Trikey key. Run them separately, not with `&&`. See [zapstore.md](zapstore.md).
- **Devices:** the guardian first, then the apps (docs/alpha-test-plan.md). An iPhone built from source needs a rebuild
  every 7 days.
