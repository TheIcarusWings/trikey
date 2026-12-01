#!/usr/bin/env bash
# Runs a build command (the Gradle build in .github/workflows/android-build.yml) and runs it again when it failed only
# because a download failed: an SDK or NDK component Gradle installs, a Gradle plugin, or a dependency the server did
# not deliver. Those are the build's only network steps, and on GitHub's runners they fail now and then for a minute
# (the NDK on 2026-12-01, the foojay plugin on 2026-11-24), which failed whole release-candidate runs for nothing.
#
# Any other failure (a compile error, a failed check) fails at once: only the output of the failed attempt decides,
# and it must name one of the download failures below. At most three attempts, waiting between them.
#
#   packaging/android/retry-download.sh ./gradlew assembleRelease ...
#
# TRIKEY_RETRY_WAITS sets the waits in seconds (unset: "30 90", two retries; empty: no retry); the tests set it to "0 0".
set -uo pipefail

[ "$#" -gt 0 ] || { echo "usage: retry-download.sh <command> [args...]" >&2; exit 2; }

# What a failed download looks like in Gradle's output. Deliberately narrow: a match means the network, not the code.
DOWNLOAD_FAILURE='Failed to install the following (SDK|Android SDK) (components|packages)'
DOWNLOAD_FAILURE+='|was not found in any of the following sources'
DOWNLOAD_FAILURE+='|Could not (GET|HEAD|download) '
DOWNLOAD_FAILURE+='|Received status code 5[0-9][0-9] from server'
DOWNLOAD_FAILURE+='|(Read|Connect) timed out'
DOWNLOAD_FAILURE+='|Connection reset|Remote host terminated the handshake|Premature end of Content-Length'

read -r -a waits <<<"${TRIKEY_RETRY_WAITS-30 90}"
log="$(mktemp)"
trap 'rm -f "${log}"' EXIT

attempt=1
while true; do
  "$@" 2>&1 | tee "${log}"
  status="${PIPESTATUS[0]}"
  [ "${status}" -eq 0 ] && exit 0
  if [ "${attempt}" -gt "${#waits[@]}" ] || ! grep -qE "${DOWNLOAD_FAILURE}" "${log}"; then
    exit "${status}"
  fi
  wait_s="${waits[$((attempt - 1))]}"
  reason="$(grep -m1 -oE "${DOWNLOAD_FAILURE}" "${log}")"
  echo "::warning title=Download failed, retrying::Attempt ${attempt} failed on a download (${reason}); trying again in ${wait_s}s."
  sleep "${wait_s}"
  attempt=$((attempt + 1))
done
