# Audio Bench and validation order

`npm run audio:audit -- render` calls the current Aftertime DSP directly. It writes audition WAVs, raw and preset-labeled CSV measurements, and an HTML index. `npm run audio:audit -- analyze exported.wav` accepts PCM 16/24/32-bit or float32 mono/stereo WAVs, including renders exported from other Schwung modules; it writes an audio player, a time-frequency plot, a calibrated one-twelfth-octave spectrum CSV, and summary JSON.

The spectrum test generates a 1 kHz sine at −12 dBFS peak, white noise normalized to −18 dBFS RMS, and a 40 Hz–18 kHz logarithmic sweep at −20 dBFS peak. It checks the FFT bands, their frequency track, overall peak/RMS, and integrated spectral RMS. The tool calibrates band power for its Hann window so the strongest sine band agrees with the known sine RMS. Run it with:

```sh
node tests/test-audio-spectrum.cjs
```

Calibration result: the sine reports −12.000 dBFS peak and −15.011 dBFS RMS; its strongest one-twelfth-octave band is centered at 987.0 Hz and reads −15.011 dBFS, with integrated spectrum RMS −15.011 dBFS. White-noise time-domain RMS (−18.000 dBFS) agrees with integrated spectrum RMS (−18.009 dBFS). The sweep's strongest band moves upward through the expected range, including about 415 Hz at 1.5 s, 1.97 kHz at 2.5 s, and 8.86 kHz at 3.5 s. This is a pass for the synthetic calibration signals, not a test of Move's ADC/DAC or analog output levels.

## Release validation sequence

Keep the items in this order. A render or source test does not replace listening or testing the physical Move. Keep approved WAVs as references and label any sound that has not been auditioned as **unheard**.

### 1. Move timing, callback safety, soak

- [ ] On Move, run all four instrument tracks with dense drum hits, automation and the heaviest available inserts, returns and master effects. Keep the Remote Studio open. Capture the slowest render block, average block time, CPU, underruns/dropouts, and any audio gaps while switching pages and moving controls.
- [ ] Confirm project save, sample load, sample slicing, and resample export do no file operations inside the audio callback. The inspected implementation puts `project_write`, `sample_cache_load`, and `save_resample` work in `project_worker`, but `project_request_save` calls `project_capture` and copies project state when autosave is requested in the render path. Measure that copy on the target and move it off the callback if it exceeds budget.
- [x] Enable Schwung's remote snapshot worker after auditing the state-read storage. The rack now reports `remote_snapshot_rt_safe=1`; `state` and `rui_poll` read fixed-size fields/arrays that remain allocated until instance destruction, and sample/audio buffers are not dereferenced by those serializers. Schwung's module contract serializes remote `state` on its low-priority worker and serves cached bytes to the SPI callback. A Schwung bulk-get of `state` bypasses the cache, so keep remote UI reads on the normal remote snapshot path. Regression coverage checks the capability and that a complete rack snapshot fits in 64 KB.
- [ ] Verify this path on a Move while the remote UI is open, including a dense project and repeated browser reconnects. The worker reduces serialization cost on remote snapshots; it does not replace device block-time/dropout measurement.
- [ ] Soak the Move for one hour while switching kits/projects, recording and stopping resamples, and disconnecting/reconnecting the browser. Record every dropout, stale control, stuck LED, crash, or state mismatch with the time and action.

### 2. Sound, every kit and pad

For each kit/pad, save a WAV at multiple velocities and record the raw measurements. Compare voices within their role (kick with kick, snare with snare, hat with hat), not only across the whole kit.

- [ ] **Punch and level:** peak, RMS, peak-to-RMS/transient ratio, attack, and matched-loudness comparisons within each role.
- [ ] **Velocity:** softer hits should get quieter and darker without a large unintended reduction in duration. Check at least low, middle, and maximum velocity.
- [ ] **Tails and clicks:** retrigger, choke, voice cutoff and fast parameter turns; inspect for waveform jumps and clicks.
- [ ] **Aliasing and pitch:** tune each voice at both pitch extremes, inspect its spectrum, and catch pitch movement in the wrong direction or unwanted high-frequency foldover.
- [ ] **Effect coloration:** render every effect bypassed, at its intended neutral setting, and active. A neutral state that is meant to be transparent should null against bypass. Keep the effect state/parameter values with each render.
- [ ] **Mono and DC:** measure stereo correlation, mono-sum level loss and DC offset for each voice and processed version.

### 3. State, controls, bad input

- [ ] Save and reload a project and compare renders, including p-locks, samples, kit assignments, inserts and automation.
- [ ] Try missing, corrupt, truncated and oversized sample/project files. Each must fail safely, report a useful error, and leave the prior working project/sound intact.
- [ ] Turn every parameter from Move and Remote Studio, reconnect, and verify both sides show the same stored value. Sweep each binary toggle both directions and test parameter endpoints and page changes.

### 4. Listening sign-off

Listen to pad versions at matched loudness, then in a complete beat with synths, first on headphones and then on the Move speaker. Mark each **keep**, **fix**, or **cut**. Numeric checks identify outliers; they do not decide whether a sound is musically useful.

## What the current tool covers

- It renders the actual DSP for every pad in all factory kits, all 644 synth presets, and every insert-effect type; synth notes use MIDI 60. Each insert is rendered as bypass, zero-mix neutral, and active, with one WAV per state. `effect-neutral-null.csv` measures sample-difference and residual RMS between bypass and zero-mix neutral.
- It measures peak, RMS, active/tail RMS, attack, decay-to-−60 dB, DC, stereo correlation/width and near-full-scale counts for DSP renders.
- The standalone spectrum analyzer reports input peak/RMS, calibrated band levels, strongest average band, and integrated spectrum RMS.
- The factory sweep is a baseline render at one pad velocity and one synth note. It does not yet cover every velocity/pitch/parameter combination, Move's real-time block timing, one-hour soak, sample/project corruption checks, or blinded matched-loudness listening. Those remain release gates, not completed tests.

## Current offline sweep checkpoint

The full factory render produced 15,104 events: 14,432 pad renders (164 kits × 88 pads), 644 synth presets, and 28 active insert renders. No render was silent below −90 dBFS, and no sample reached the near-full-scale or clipped thresholds. Kit peaks ranged from −37.03 to −3.95 dBFS; synth peaks ranged from −37.36 to −5.23 dBFS; active insert peaks ranged from −25.45 to −6.17 dBFS. These are engine-level measurements before a matched-loudness listening review.

The first combined bench run showed a false non-null for DRIVE after the synth sweep because it reused rack history between the bypass and neutral renders. The harness now creates an isolated rack for each effect state. The separate 28-effect pass reports exact sample identity for bypass versus zero-mix neutral on every insert (maximum difference 0 samples; residual floor −120 dBFS). This verifies the harness and transparent zero-mix path, not each effect's audible quality. Rendered files have not been listened to.
