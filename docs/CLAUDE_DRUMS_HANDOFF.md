# Drum engine handoff

AFTERTIME ORACLE’s drum synthesis needs direct listening and iteration on Move. The core issue is character: prior versions were reported as noisy, weak, harsh or too tonal. Numeric sweeps can catch level problems, but they cannot approve timbre.

## User’s sound goals

- Sixteen clearly different jobs in the first kit bank. Several kick variants are fine, but they should not be the same voice at different pitches.
- Strong transient and body with useful decay, controlled noise and enough output level to work in a mix.
- At most one or two toms; use remaining slots for distinctive percussion, digital events and playable glitches.
- Wavetable, folding, FM and physical/resonant synthesis can add color, but each should remain a deliberate option rather than a forced noisy default.
- A kit should have different presets and built-in pad processing, and every pad should expose several coherent pages of controls.
- Sampler kits and breaks should use the same 88-pad navigation. A sample rack is an instrument; Audio In is a source that can record into it or the looper.

## Source state

The factory bank has 164 kits. The first 160 use the Oracle Rack role layout and one engine mode; four event kits use Impact Lab. Twelve engine modes are selectable. The first-bank profile sweep covers all 164 kits and records energy and peak metrics. The current automated test checks each engine mode, dense-kit headroom and a minimum closed-hat transient/body ratio.

The 0.20.37 source change strengthens the closed-hat transient/body contribution. Median RMS rose from about 0.0075 to 0.0138 while the median sub-kick stayed near 0.1975. That improves measured balance from 0.038 to 0.070, but is not a listening verdict. Listen to the actual kit and compare all voices at matched perceived loudness.

## Test plan for a sound pass

1. Use the same tempo and playback level for each reference kit or source.
2. Audition every first-bank role alone, then play a basic groove.
3. Record the pad role, peak, RMS, perceived punch, tonal/noise balance and useful parameter range.
4. Test deliberate noise layers separately from tonal bodies. Check hats, cymbals, glitches and resonators at low and high parameter settings.
5. Test full-kit polyphony and master headroom; listen for masking and clipping.
6. Keep a change only if it improves the instrument at matched loudness without making unrelated pads worse.

Do not infer successful sound design from compilation, waveform differences or a high RMS number. A physical Move listening pass remains required.
