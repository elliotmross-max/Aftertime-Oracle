# Claude handoff: AFTERTIME ORACLE drum sound review

## The problem

AFTERTIME ORACLE has several procedural drum engines, but the drum presets still sound weak, noisy, generic, and too similar to the user. The user has repeatedly said the current drum sounds are unusable. I have not established a convincing, user-approved sound target or validated the result by listening on Move. Automated DSP sweeps have checked signal energy, headroom, and differences between engines; those checks do not establish musical quality or resemblance to a drum machine.

Please treat this as a sound-design and architecture review. Do not assume the implementation is good because it passes numerical tests or because an engine has a familiar name.

## Product and workflow

- This is an Ableton Move / Schwung Overtake module with four instrument tracks. A track can hold a synth or drum instrument.
- The drum experience should follow Move conventions: a useful 16-pad kit, role-aware browsing, pad focus that immediately opens that voice's controls, per-voice parameter locks, clear kit replacement, and kit-level processing.
- There is also an optional sample-rack direction: user-imported drum samples, transient or BPM chopping, slices mapped to pads, and up to 88 slots with octave navigation. Do not make a poor synth engine the only way to get usable drums.
- The user wants each drum instrument/kit to include practical EQ, saturation/drive, compression, and effects, with predictable gain staging. Drums should hit hard without clipping the track or master.

## Sound target the user has already described

- **Punchy and present:** louder and more impactful than the current kits, with a strong transient and useful body. Avoid thin, quiet, generic one-shots.
- **Low noise by default:** noise can be a controlled snare/hat/texture component, but should not dominate most voices. Avoid an engine where every sound is a burst of noise.
- **Distinct voices:** a kick row should contain meaningfully different kicks, not one oscillator sound transposed repeatedly. The same applies to snares, hats, and percussion. Use at most one or two toms in a kit; make the other percussion slots genuinely different.
- **Mostly non-melodic percussion:** drums should not all be strongly pitch-sensitive or compete with the synth tracks. Pitch can be a focused sound-design parameter for appropriate voices, with intentional, stable behavior.
- **Experimental range:** include designed digital, metallic, glitch, and physical-model sounds, but keep each kit organized by role and immediately playable.
- **No sample dependency:** synthesized kits should stand on their own, while sample racks remain a first-class alternative for users' own libraries.

## References supplied by the user

These are references for sound character and workflow. They are not requests to copy proprietary code, samples, presets, or DSP.

### Drum-machine and synthesis character

- **Elektron Machinedrum / Machinemodule** — [Schwung Machinemodule](https://github.com/sd88me/schwung-machinemodule). This is an authentic reference for distinct machine voices, per-track sound design, performance control, and parameter locks. It is an emulator of the original device; use it to study behavior and role differentiation, not as a source to lift code.
- **Elektron Syntakt / Analog Rytm MkII / Digitone-style FM** — the user wants the contrast of analog-style punch, FM/metallic percussion, transients, and sequenced per-hit variation. Avoid making every voice a tuned sine with a pitch envelope.
- **Sonicware CyDrums** — [product page](https://sonicware.jp/pages/cydrums), [Perfect Circuit overview](https://www.perfectcircuit.com/sonicware-cydrums-1.html), and [Gearnews overview](https://www.gearnews.com/sonicware-cydrums-groovebox-synths/). The requested inspiration is wavetable percussion, timbre scanning/morphing, folding, and sharply differentiated digital voices. Do not assume that wavetable movement should make every drum tonal.
- **Physical-model percussion** — struck membranes, bars, plates, hollow bodies, strings, and resonators. A strike should excite a decaying body with recognizable material and damping; a noise burst alone is not a physical model.
- **Other references:** [ctag MD Drum Synth](https://github.com/ctag-fh-kiel/md-drum-synth), [Sophie](https://github.com/mestela/schwung-sophie), [Forge Move](https://github.com/filliformes/forge-move), [clatter](https://github.com/clickysteve/clatter), [pythonic](https://github.com/jeromeboivin/pythonic), [Schwung libpo32](https://github.com/mestela/schwung-libpo32), and [Schwung Breakbeat](https://github.com/mestela/schwung-breakbeat).
- The user also supplied [SP-ETC](https://github.com/tracelistener/SP-ETC), [Esspee](https://github.com/draperjames/esspee), and [IrakliyMOD](https://github.com/imd1982-hub/IrakliyMOD) as references for SP-404-style effects and sampling workflows.

### Kit and sample-library organization

The user asked to study their Ableton library, Samples From Mars, Native Instruments, SoundIron, and Moongriffin production library. They specifically pointed to Samples From Mars kits as a model for having kits with historically distinct drum-machine identities. Use those collections to study role balance, transient/body/tail differences, and kit organization. Do not copy or redistribute their samples or presets. The user's broader preference is a compact, intentional kit with varied kick/snare/hat/percussion/glitch roles—not many redundant toms.

### Move/Schwung workflow references

- [Ableton Move Manual](https://www.ableton.com/en/move/manual/) — the selected track should control pad and step focus; drum steps should follow the last-selected drum pad; controls should be available in small, clearly grouped encoder pages.
- [Schwung module documentation](https://github.com/charlesvestal/schwung/blob/main/docs/MODULES.md) and [API](https://github.com/charlesvestal/schwung/blob/main/docs/API.md) — respect the Overtake/module interface and hardware control ownership.

## Voice-level targets to use when evaluating an implementation

- **Kick:** low fundamental/body, fast downward pitch envelope only where useful, a defined attack/click, tight controllable decay, and enough saturation/compression to feel solid. Noise should be optional and restrained.
- **Snare/clap:** a clear struck or resonant body plus a controlled, spectrally shaped noise/metal transient. Different snare and clap voices should have different body/decay/texture, not just different noise levels.
- **Closed/open hats and cymbals:** bright, inharmonic or metallic partials plus controlled high-frequency excitation; very different short and long decays. Keep them out of the kick's low-frequency space.
- **Percussion:** distinct struck materials and mechanisms (wood, metal, pipe, spring, membrane, glass-like or digital resonators). Limit conventional toms to one or two per kit.
- **Glitch/digital:** use deliberate timbral behaviors such as wavetable motion, folding, FM sidebands, bit/sample-rate reduction, resonator instability, retriggering, or short granular fragments. Make these sound like designed events, not generic white-noise hits.
- **Parameter locks:** variation should be meaningful and bounded—e.g., timbre, decay, filter, fold, or transient changes per hit—without making every step a random pitch change.

## Questions for Claude

### Where to inspect

The current working tree is `/Users/elliotross/Documents/Codex/2026-12-22/han/work/aftertime-standalone`. Please read the current code and manual in that tree before giving advice. Start with:

- `docs/AFTERTIME_ORACLE_MANUAL.md` — canonical current manual.
- `docs/REQUEST_AUDIT.md` — current request status and known gaps.
- `docs/DRUM_LIBRARY_STUDY.md` — existing library and kit research.
- `docs/DRUM_ENGINE_RESEARCH.md` — references, current source audit, full-bank offline profile, and proposed sound-design/listening plan.
- `src/overtake/aftertime_oracle/dsp/aftertime_oracle_dsp.c` — audio DSP implementation.
- `src/overtake/aftertime_oracle/drum-browser.js`, `drum-samples-ui.js`, `parameter-pages.js`, and `workflow-ui.js` — drum browser, sampler UI, encoder banks, and Move workflow.
- `src/overtake/aftertime_oracle/preset-library.js` and `src/overtake/aftertime_oracle/dsp/factory-presets.h` — preset metadata and factory DSP patches/kits.
- `tests/test_oracle_drum_sweep.c`, `tests/test_aftertime_oracle_dsp.c`, `tests/test_aftertime_oracle_fold.c`, `tests/test_oracle_returns.c`, `tests/test_oracle_workflow.c`, and the drum/sampler Node tests — current automated checks.

Please distinguish what the existing source actually implements from what the manual describes and from what the user has only requested. In particular, do not infer sound quality from the manual, preset names, or passing numeric tests.

1. Please inspect the current drum DSP, preset definitions, voice-role mapping, default levels, effects, and tests in the repository. Identify the concrete reasons the existing presets could sound noisy, weak, tonal, or too similar. Point to the relevant functions/parameters rather than guessing from labels.
2. Compare the current design with the references above at the level of synthesis principles and workflow. Which voice families should be retained, redesigned, or removed? Is the physical-model engine actually exciting resonant bodies convincingly, or is it just another oscillator/noise recipe?
3. Propose a CPU-conscious architecture for a small set of clearly different engines: for example, punchy analog-style kick/snare, FM/metallic, wavetable/folded digital, and physical-model percussion. Explain how each produces the transient, body, and tail, and how noise is limited.
4. Propose a first 16-pad factory kit with distinct roles and names. State what each pad should sound like, which synthesis family it uses, and which few parameters matter most. Avoid redundant kicks and cap toms at one or two.
5. Recommend a gain-staging and processing design for per-voice/track EQ, drive/saturation, compression, sends, and the master. The goal is stronger drums without clipping or simply raising every preset's peak.
6. Recommend listening tests and acceptance criteria that catch perceptual failures which numeric sweeps miss. Include level-matched comparisons, isolated voices, full-kit playback, and playback with synth tracks. Do not claim success based only on RMS, peak, or waveform-difference numbers.
7. Please return a prioritized, concrete implementation plan and flag any Schwung/Move API constraints. If you recommend code changes, keep the DSP original and compatible with the existing module architecture.

## Current build facts

- The user's attached Claude transcript includes an old `aftertime-oracle.zip` snapshot labeled 0.5.0. Do not treat that archive as the current project or source of truth. Inspect the current working tree at `/Users/elliotross/Documents/Codex/2026-12-22/han/work/aftertime-standalone` and its canonical manual at `docs/AFTERTIME_ORACLE_MANUAL.md`.

- The current source includes multiple procedural drum modes and a physical resonator mode. `tests/test_oracle_drum_sweep.c` covers 11 engine modes over four voice roles and checks energy/difference/headroom for one kit. `scripts/profile-oracle-drums.sh all` profiles all first-bank pads across 160 factory kits. Both are useful diagnostic checks, not sound approval.
- The current source tree identifies itself as v0.20.31. The installed Move version has not been verified in this research pass; do not treat an older install note or tarball as current. Do not describe the sounds as approved or usable until a live listening review.
- The sampler path includes transient and BPM-grid slicing checks. A passing slice/WAV test does not prove the end-to-end Move sample import and pad playback path.
- The user's most persistent drum feedback is that the results are unusable: too noisy, too weak, too generic, too similar, and too pitch-sensitive. Treat that feedback as the acceptance baseline.
