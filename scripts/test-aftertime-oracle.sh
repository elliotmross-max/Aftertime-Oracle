#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD"
dsp="$root/src/overtake/aftertime_oracle/dsp"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
node scripts/build-factory-voices.cjs
feature_flag="-D_POSIX_C_SOURCE=200809L"
if [[ "$(uname -s)" == Darwin ]]; then
  feature_flag="-D_DARWIN_C_SOURCE"
fi
for test in test_oracle_drum_sweep test_oracle_controls test_oracle_sampler test_oracle_workflow test_aftertime_oracle_dsp test_aftertime_oracle_fold test_oracle_mix_host test_oracle_returns test_oracle_morph test_oracle_visual_clear test_oracle_ladder test_oracle_mastering; do
  # The DSP file is included into test translation units after system headers;
  # expose the required platform declarations before those headers are read.
  "${CC:-cc}" -std=c11 -O2 "$feature_flag" -I "$dsp" -I "$root/vendor" "tests/$test.c" "$dsp/gematria_reverb.c" "$dsp/moonivibe.c" -lm -pthread -o "$tmp/$test"
  "$tmp/$test"
done
