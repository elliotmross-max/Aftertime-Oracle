#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/build-factory-voices.cjs >/dev/null
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
"${CC:-cc}" -std=c11 -O2 -I src/overtake/aftertime_oracle/dsp -I vendor \
  scripts/profile_oracle_drum_kits.c \
  src/overtake/aftertime_oracle/dsp/gematria_reverb.c \
  src/overtake/aftertime_oracle/dsp/moonivibe.c \
  -lm -pthread -o "$tmp/profile-oracle-drums"
"$tmp/profile-oracle-drums" "${1:-representative}"
