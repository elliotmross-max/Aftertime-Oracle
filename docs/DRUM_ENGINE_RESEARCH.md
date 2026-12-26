# Drum engine study and next sound pass

This note records what the references do, what Oracle's current source actually does, and what a useful next sound pass needs to prove. The reference modules are study material; their code, firmware, samples, and factory presets are not copied here.

## Main findings

1. A well organized drum instrument does not mean one generic voice with 16 pitches. It means 16 useful roles, each with its own excitation and sound controls, plus coherent kit processing and a fast path to the focused voice.
2. The Analog Rytm and Machinedrum make sound roles explicit in their machine/voice families. Their parameters change with the selected voice. A shared set of generic `pitch / tail / color` controls cannot make a role feel like a different physical instrument by itself.
3. RemoteFM1 is a host for multiple firmwares. The important lesson is dynamic pages and instrument-specific control; a drum comparison must identify which RemoteFM1 firmware it is comparing.
4. Oracle's current 160 factory kits share one engine mode and one fixed 16-role arrangement. They have parameter and processing variations, but the first 16 slots do not switch to different synthesis architectures from kit to kit. The current code's “Machine Rack” is an original bank of 16 formulas, not an emulation of Elektron Machinedrum.
5. Current offline renders show a substantial pad-level loudness gap: across all 160 factory kits, median closed-hat RMS was about 0.008 while median sub-kick RMS was about 0.198. That does not prove a mix sounds bad by ear, but it is large enough to justify a level and transient redesign before adding more presets.
6. Automated numerical tests can catch silence, clipping, broken routing, parameter lock regressions, and near-identical outputs. They cannot decide whether a kick sounds convincing or whether a kit is fun to play. The current drum sweep does not test the full 16-voice rack across multiple kits or classify roles by sound.

## What the references teach

| Reference | Useful design lesson | What it does not mean for Oracle |
| --- | --- | --- |
| [Ableton Move manual](https://www.ableton.com/en/move/manual/) | A 16-pad rack, selected-pad focus, compact parameter banks, and changing the 16 step buttons to show the currently selected drum lane make the instrument immediately legible. Sample playback controls are voice-specific. | We should not force every synthesized voice into identical controls or map a full rack to one vague page. |
| [Elektron Analog Rytm MKII](https://www.elektron.se/explore/analog-rytm-mkii) and its [manual](https://elektron.se/wp-content/uploads/2025/01/Analog-Rytm-MKII-User-Manual_ENG_OS1.72_250130.pdf) | Track machines are designed for roles. Shared sample, filter, amp, LFO, and performance control sit alongside machine-specific synthesis. Analog voice and sample layers can complement each other. Performance macros can move several sound parameters together. | The Rytm is hardware with analog circuits and a hybrid sample path; Oracle cannot claim to recreate those circuits with a CPU oscillator recipe. |
| [Machinedrum manual](https://www.elektron.se/wp-content/uploads/2024/09/machinedrum_manual_OS1.63.pdf) and [Schwung Machinemodule](https://github.com/sd88me/schwung-machinemodule) | Drum machines are families of distinct machines. Bass-drum controls differ from snare controls; machine selection changes the sound model, and the selected pad opens its own pages. Machinemodule runs the original device software/DSP in an emulator. | Oracle's “Machine Rack” is not the Machinedrum emulator and should not be presented as one. |
| [RemoteFM1](https://github.com/Quixotic7/RemoteFM1) and its [firmware catalog](https://github.com/Quixotic7/RemoteFM1FW) | It hosts different instruments/firmwares, each free to present its own labels, pages, and controls. The workspace snapshot contained 311 firmware-related records, while the current RemoteFM1 README describes about 160 entries in the browser player; those counts refer to different inventory scopes. | “RemoteFM1 drum sound” is not one engine. A valid sound comparison names and selects the firmware. |
| [Drumlab](https://github.com/pbarilla/drumlab) | A 16-voice tone-plus-noise rack has explicit sound pages, per-pad variation, and role context. Its 16 voices and 16 patterns are separated from the controls for a single selected sound. | A 16-voice editor is useful only if its voices have audible identity and sensible default levels. |
| [FM-Kick](https://github.com/davidamomusic/fm-kick) | A focused kick instrument can have several synthesis types, detailed envelopes, modulation, p-locks, and performance effects without pretending to be a whole kit. | A deep kick model is not a substitute for a diverse 16-voice kit. |
| [COLLAPSE](https://github.com/swtdr34mz-afk/COLLAPSE) | Physical-modeling sound can start with a struck body and evolve through spring-coupled masses; excitation, material, motion, and coupling are meaningful controls. Its six voices form a connected instrument. | Six resonant modes in parallel are not automatically a physical model. A resonator bank needs a clear strike/excitation and convincing damping/material behavior. |
| [Schwung libpo32](https://github.com/mestela/schwung-libpo32) | Role-aware generation constrains a kick to kick-like results and a hat to hat-like results while allowing useful variation. | Unbounded randomization tends to create random tones, noise, and near-duplicates rather than better kits. |
| [Clatter kit-generation notes](https://github.com/clickysteve/clatter/blob/main/docs/KIT_GENERATION.md) and [tuner notes](https://github.com/clickysteve/clatter/blob/main/docs/TUNER.md) | Evaluate attacks, decay, tonal/noise balance, pitch stability, and pairwise similarity. A role label needs validation. Stable notes, pitch sweeps, inharmonic hits, and unpitched sounds need different analysis. | Spectral scores are filters for bad candidates, not a replacement for listening or musical judgement. |
| [SP-ETC synthesized kits](https://github.com/tracelistener/SP-ETC) | Its kit reference organizes 143 individual machine-voice recipes into historical kits and documents neutral macro settings, voice-specific sweeps/noise, and repeated hardware listening corrections. It makes clear that one simple shared macro page can still serve a rack if each voice retains a different underlying recipe. | Do not copy its firmware patch, DSP, or voice data. The lesson is to use actual role/machine-specific recipes and validate each sound on hardware. |
| [IrakliyMOD](https://github.com/imd1982-hub/IrakliyMOD) | Separates playable synths, FM drum kits, pad sampling, bounce/resampling, and per-pad mixer/EQ/send work; sampling can turn a synthesized voice into an editable pad asset. | It is SP firmware with its own runtime and effects chip; it is a workflow reference, not code to transplant into Schwung. |
| [Open MPC TR-MPC](https://open-mpc.github.io/p/tr-mpc.html) | A single rack can combine distinct modeled machine voices while exposing pad-level controls and effects. | It is a workflow/model reference, not a source of samples or presets for Oracle. |

### Drum families found in the RemoteFM1 snapshot

The catalog's strongest use is as a map of different instrument intentions, not as one preset pack. Drum-relevant programs include:

- **Machine families:** Machinemodule for the Elektron Machinedrum and Elixir's LXR-02 port with added engines.
- **Focused synthesis:** FM-Kick is kick-only with multiple kick generators; Drumlab is a role-based 16-voice tone/noise instrument.
- **Physics and coupled voices:** COLLAPSE couples masses and springs; SIX MACHINES is a six-voice performance kit with four macros per voice.
- **Modular percussion:** RAND is a VCO/FM/sync and ladder-filter instrument with an exposed patchbay.
- **Samples and breaks:** CHOPPAH and AMENITY focus on break slicing, rolls, throws, and FX; ZP12 is a 12-bit sampler/drum machine.
- **Sequenced classics and hybrids:** X0X groups 808/909/303-style functions, while other grooveboxes combine multiple synth tracks and drum lanes.

This informs how Oracle should separate engines, kits, and sampler workflows. Neither count means all entries are drum synths, and catalog descriptions alone do not certify how they sound. The snapshot identifies authors, source commits, and license texts by program; those must be checked individually before any code reuse.

### Closer control and engine study

RemoteFM1 itself is a host/panel layer: the FM-1 sends keys, buttons, encoders, and master-pot input to the host and shows the host's returned screen and LED state. The RemoteFM1FW repository distributes separate firmware programs, each with its own author, license, source revision, interface labels, and engine behavior. The current RemoteFM1 README describes roughly 160 programs in its browser player; the larger 311-record workspace snapshot is a different source/build inventory, not 311 playable drum instruments. The practical lesson for Oracle is to adopt a stable hardware host contract while letting each instrument expose controls that genuinely fit its engine. RemoteFM1 is not itself a single drum engine or a source of a universal drum layout.

The Move and Schwung examples make the selection/focus behavior especially clear:

- Stock Move uses 16 drum pads. Pad focus selects the sound lane; the 16 step buttons edit that selected lane. The jog wheel opens a device or a related parameter bank, and encoder touch can show a value without changing it. The layout remains small because the instrument is a rack, not a stream of unrelated settings.
- Machinemodule makes the selected pad control which of sixteen actual Machinedrum tracks is visible. Its jog-page chain is **Kit → Track → Synth → Amp/Filter → Mix → LFO → Echo → Reverb → EQ → Dynamix → Master**. Importantly, the Synth page is machine-specific; track mixer/effects pages are consistent. It also exposes a voice limit and CPU load/peak meter, making engine cost visible on Move.
- Forge goes further with pad-follow pages and a selected-voice picker. Its 16 pads represent two 8-voice kits, and selecting a pad changes all voice pages to that pad. It separates performance macros, patch/morph utilities, voice synthesis, mix, effects, and EQ; its newer control design turns one-shot actions into click actions rather than scrollable enum values.
- Sophie has a deliberately narrow metallic-FM identity. Its six operator structures, independent spectral contour/tail controls, and hit/live tail modes make it a specialist. The Hit mode captures settings per trigger for p-lock clarity; Live mode lets current parameter changes affect ringing tails with smoothing.
- FM-Kick is a specialist kick engine rather than a complete kit. Its seven kick families and large parameter set are paired with per-step locks, conditions, chance, generators, and momentary performance effects. That is a better pattern for a dedicated kick sound-design tool than forcing all of its complexity onto every pad.
- Drumlab keeps sound editing, pattern work, and transfer/send work in separate views, then gives a page number and four actual controls per page. Its rack combines 16 sounds with 16 patterns/four lanes, rather than putting every setting in one long page. It also treats importing/exporting patches and samples as explicit operations.
- The Schwung API supports the technical behavior needed for this style: Move-internal MIDI callbacks, direct LED sends, and a display API. It says `tick()` runs around 344 times per second but display output defaults around 11 Hz, so the audio-rate work belongs in C/DSP and the on-device screen should remain a compact status/readout surface. The API also exposes pad blocking, MIDI injection, sampler helpers, and `host_exit_module()` in the relevant host context. UI page changes need to remain light and focused.

The design direction is therefore not “put five generic pages on every pad.” It is: (1) pad selects the voice and drum step lane immediately, (2) a first page exposes the voice's small performance controls, (3) the jog wheel advances through that voice's meaningful synthesis pages, (4) shared mix/effects pages follow, and (5) utility actions are direct clicks. A kick model should not show irrelevant modal ratios; a metallic model should not make noise amount its primary body control. If a family needs a different synthesis model, that is an instrument/voice-family choice, not a new name for a small parameter offset.

These source descriptions are documentation and repository evidence, not an audition. I have not interactively played these RemoteFM1 firmware builds or compared their audio against the Move build in this session. The next sound review still needs matched-level listening on the actual output path.

### Additional RemoteFM1 firmware study: Elixir, ZP12, and CHOPPAH

The RemoteFM1 firmware repository is useful because it exposes many independent programs with authors, licenses, and exact source revisions. It is not one uniform instrument. The firmware package format is a WebAssembly host build; the individual module still defines its own control vocabulary and sound engine. That means a useful comparison needs an exact firmware name and version, and any later code reuse needs a separate license review.

- **Elixir / LXR-02:** This has the clearest example of making deep editing navigable. Sound pages are arranged along the signal path: model, oscillator, FM, transient, amp envelope, modulation/velocity, filter, and LFOs. Drum 1–3, snare, and cymbal/hat pages expose different controls rather than displaying knobs that do nothing. Model selection also hides pages that no longer apply. Its filter/shape section gives named choices like fold, clip, asymmetric clip, and rectify. An envelope-shaped noise model is a specific sound source with controlled color/rate and gain behavior; it is not a default layer across every drum. Elixir also maps CPU by engine family and limits concurrent heavy models because the FM-1 has a tight real-time budget. Those percentages are for the FM-1, not Move, but the approach—measure the cost of each voice model, expose active load, and constrain expensive combinations—is directly useful.
- **ZP12:** This is a sampler-first contrast to synthesis. Its kit is organized around stable channel positions, with each pad's fader, mute/solo, choke, filter behavior, and processing following that position across banks. It provides on-machine and browser recording, threshold start, trim, playback-rate degradation, and a soft master ceiling. Its “chop” groups allow slices to cut one another while preserving each pad's output channel. The strong lesson is that imported audio needs a coherent pad/channel model and deliberate choke/routing, not only a list of files.
- **CHOPPAH:** This is a performance instrument built around a break, not a general-purpose drum synth. A break is divided into 16 playable slices, then a live generator rearranges them through a compact four-slot FX chain and DJ filter. That suggests a separate Break instrument mode in Oracle: preserve slice identity and phrase context, with randomization operating on slice order, repeats, and FX rather than pretending each slice is a synthesized drum voice.
- **CLATTER:** Its browser workstation keeps rhythm generation, sound generation, and destructive performance processing as independent systems. Seeded pattern generation and mutation preserve hand edits; sound-kit generation separately checks each voice; chop/roll/destruction can be switched off to return to the written pattern. It also makes synth, sample, and hybrid tracks explicit. The transferable idea is to make random generation predictable and reversible, and to test generated voices against roles instead of letting a single randomizer scramble every dimension at once.
- **libpo32:** This is a direct Schwung example of 16 distinct synthesis voices mapped to a standard drum layout. Each voice has the same concise set of playable controls (wave, pitch, decay, modulation, bend, noise, distortion, level, and noise shaping), while its role-aware randomizer constrains each pad. This is a good example of how a shared page can still work when the underlying recipe and randomizer are specialized per role.

For Oracle this argues for three clearly different paths: (1) per-pad synthesized voices with role-specific models, (2) sample racks with pad/channel behavior and sample-aware choke, and (3) break/slice performance with a phrase generator. They can share the Move track, mixer, sequencer, p-lock, and kit browser conventions without pretending they share the same sound controls. Heavy physical or modal engines should be optional and capped by measured Move CPU; a light default should remain reliable when all four tracks play.

### Practical conclusions for the next build

1. **Replace recipe labels with actual per-pad engine identity.** Keep the 16-role rack and use a small engine palette first: kick/body, membrane/snare, metallic/FM, wavetable/fold, physical resonator, and sample. Each role chooses one model whose controls are real for that model. A “kit” should combine different voices intentionally; it should not be 16 copies of one model with different pitches.
2. **Separate noise from the drum's identity.** Noise is one source type with a color, band, and short envelope, useful for hats, snare wires, and air. It should not supply the core of most sounds. Tonal/modal engines should produce their body from tuned or inharmonic resonances, with independent decays.
3. **Treat sample and break workflows as first-class instruments.** Keep sample playback parameters, slices, choke, and per-pad effects separate from synthesis controls. This gives the user familiar sampler behavior without polluting every synthesized voice with sample-only parameters.
4. **Use concise pages that follow the signal path.** The selected pad should immediately expose its voice. Put machine-specific controls on the first pages, then envelope/filter, modulation, insert/mix/send, and kit FX. Hide non-applicable controls and route the same page actions to the selected pad, as users expect from Move.
5. **Make generation seeded, role-aware, reversible, and auditionable.** Generate one voice or one kit, show the seed/name/category, preview only on explicit request or pad audition, and preserve manual edits. A generated sound must pass role and level checks before it enters a factory category.
6. **Set CPU budgets per model, not only per feature.** Elixir's model-specific CPU accounting and heavy-model concurrency limit are a stronger precedent than a global “FX count” cap. Oracle needs measurements on Move for dense patterns, all four tracks, sends, and recording. Browser render time cannot stand in for that.

## Source audit: current Oracle drums

The implementation is in `src/overtake/aftertime_oracle/dsp/aftertime_oracle_dsp.c`, with factory-kit anchors in `src/overtake/aftertime_oracle/dsp/factory-presets.h` and kit names/metadata in `src/overtake/aftertime_oracle/preset-library.js`.

- `factory_kit_apply()` sets `kit_engines` to mode 11 for all eight family profiles. Kit identity comes from shared profile settings, four anchor voices, role recipes, variations, optional wavetable/fold assignments, and effects. The named kits therefore vary, but do not choose different engine modes.
- The first 16 positions keep a fixed layout: four kick roles, snare, FM snare, clap, rim, closed hat, open hat, ride/cymbal, shaker, wood, bell, one tom, and glitch. This matches the user's preference for a purposeful 16-slot kit with at most one or two toms. The deeper banks draw from 32 recipes. The same role order makes kits easy to compare, but can make 160 preset names overstate how different the underlying kit structures are.
- Mode 11's machine formulas are distinct code branches, but share one envelope and a broad set of controls. The snare/clap/hats/glitch branches use filtered noise or high-passed noise; the kick voices are sine-centered with pitch sweeps and a few harmonic/drive differences. A shared envelope and shared processing can blur the attack/body/tail distinctions between these designs.
- In the current rendering loop, the pad amplitude envelope is decremented by a fixed amount each sample, so it is a linear fall rather than a role-specific exponential decay. Most synthesized layers then share that one amplitude envelope. Some formulas have an extra short transient pulse, but there is no general independent transient/body/tail envelope per voice. This is a concrete architectural limit for convincing kick thumps, membrane shells, hat tails, and layered snare/clap shapes.
- The noise control is not a single unconditional noise generator. Each role has a per-pad noise amount, and several modes gate or filter it. Nevertheless, the most reliable way to reduce perceived hiss is to make noise a deliberate exciter/texture layer with its own short envelope and filter, rather than raising it as the default source for unrelated voices.
- The so-called physical mode (mode 10) runs six two-state resonators with four fixed ratio sets and short excitation. It can produce inharmonic resonances. It does not implement COLLAPSE's connected-mass spring network, and its current strike pulse is not yet a full role/material exciter system.
- Each pad currently gets a compact EQ, saturation, and compression stage in `drum_pad_process()`, followed by drum-bus EQ, saturation, and linked compression. The built-in processing exists, but this is not four freely selected per-pad inserts plus a selectable return rack.
- Exact Move-facing mapping in `ui.js`: the selected pad's main sound page is `Model, Pitch, Tail, Color, Level, Sweep, Noise, Pan`. `DRUM FOLD` then exposes three wavetable selectors plus four fold controls and color; `DRUM EQ / DYNAMIX` exposes four pad processors plus four drum-bus controls. A separate `DRUM AMP / EXCITER` page exposes seven shared drum parameters and send. So the current implementation does **not** give every pad five pages of eight independent engine-specific controls. It gives one eight-field selected-pad page, a shared/general amp-exciter bank, and two effect-oriented banks. The 8-field lock structure stores model/pitch/tail/color/level/sweep/noise/pan, while fold controls have their own lock storage. Some older `drumlock_*` aliases still expose only the first four pads. This is why “five pages are available” would be misleading even though the UI has many pages overall.
- Factory-kit generation confirms a structure/variety gap: `factory_kit_apply()` sets all eight factory profile families to mode 11. The first 16 sound roles are differentiated branches in that one mode; they are not a set of separate kick, shell, FM, physical, and wavetable voice engines. The additional model IDs primarily modify shared parameters and formula branches. The architecture needs true per-voice engine identity and tailored parameters before five useful pages per drum voice can be populated honestly.

## Offline profile run

I rendered the first 16 pads from all 160 factory kits: 2,560 isolated hits at velocity 0.9, 48 kHz, with 0.5 seconds rendered through `core_render_block()`. The profiler measured RMS, sample peak, crest factor, attack RMS, tail RMS, three broad spectral bands, and spectral centroid. The full run took about 11.4 seconds on this development host; this is not a Move CPU benchmark.

| Role | Median RMS | RMS range | Median peak | Median centroid | Read of this measurement |
| --- | ---: | ---: | ---: | ---: | --- |
| Sub kick | 0.198 | 0.119–0.257 | 0.480 | 51 Hz | Strongest median body level; very low centroid as expected. |
| Punch kick | 0.123 | 0.075–0.174 | 0.502 | 103 Hz | Lower level than sub kick; most measured energy is below 200 Hz. |
| Drive kick | 0.124 | 0.058–0.224 | 0.489 | 92 Hz | Broad placement is similar to punch kick; listening must establish whether the timbral difference is enough. |
| Metal kick | 0.079 | 0.052–0.119 | 0.380 | 177 Hz | Lower level than other kicks; this does not tell whether its attack reads. |
| Shell snare | 0.104 | 0.064–0.162 | 0.400 | 240 Hz | Most measured energy is in the 200–2000 Hz band. |
| FM snare | 0.109 | 0.065–0.176 | 0.436 | 362 Hz | Mid-band placement overlaps shell snare; timbral difference needs audition. |
| Clap | 0.045 | 0.019–0.080 | 0.346 | 314 Hz | Low RMS relative to kicks and high crest factor; candidate for better transient/body balance. |
| Rim | 0.070 | 0.039–0.126 | 0.362 | 2137 Hz | Higher centroid; still needs role listening. |
| Closed hat | 0.008 | 0.005–0.051 | 0.148 | 2273 Hz | Very low median RMS and high crest factor. The raw peak alone obscures how quiet it is across the hit. |
| Open hat | 0.058 | 0.021–0.121 | 0.345 | 3452 Hz | Higher RMS than closed hat and high-band energy; decay and level need kit-context listening. |
| Cymbal | 0.079 | 0.029–0.141 | 0.333 | 1312 Hz | Mostly mid-band under these coarse bands; centroid cannot judge metallic realism. |
| Shaker | 0.054 | 0.029–0.101 | 0.332 | 2678 Hz | Higher centroid than cymbal; still needs role listening. |
| Wood | 0.058 | 0.032–0.091 | 0.434 | 565 Hz | Low-mid resonant measurement. |
| Bell | 0.111 | 0.065–0.170 | 0.456 | 1393 Hz | Higher RMS than most percussion roles; may need to sit lower in a kit. |
| Tom | 0.108 | 0.048–0.205 | 0.498 | 288 Hz | Only one conventional tom is in the first bank. |
| Glitch | 0.062 | 0.021–0.108 | 0.354 | 1295 Hz | Broad mid-band result; centroid cannot distinguish a designed glitch from a generic noisy hit. |

The closed-hat/sub-kick median RMS ratio is about 0.038. This is a clear measurement imbalance, not an objective verdict on loudness or quality: the 0.5-second window, stereo-to-mono average, engine output scale, sample rate, and absent Move playback path all matter. The raw render peaks stayed below full scale, but per-track and master behavior under simultaneous hits is not covered by this isolated test.

The diagnostic is reproducible with `scripts/profile-oracle-drums.sh` (16 representative kits) or `scripts/profile-oracle-drums.sh all` (all factory kits). It writes CSV to standard output and renders the current DSP directly; it does not exercise Move audio routing or evaluate timbre by ear.

## CPU-conscious sound architecture to try

Keep the rack compact and give each voice a true strike path. Four families are enough for a strong first pass; do not add more names until the first kit works.

| Family | Strike / transient | Body | Tail | Noise policy |
| --- | --- | --- | --- | --- |
| Analog-style punch | A short beater/click component with velocity shaping; fast pitch bend only on kick-like voices. | One low oscillator or a small, controlled harmonic stack with asymmetry/drive. | Independent exponential decay, with optional short body hold. | Optional tiny click/air layer, band-limited and separately enveloped. |
| FM / metallic | Very short high-frequency operator burst or a two-operator ratio change. | Inharmonic ratios for rim, bell, metal snare and clang; role-specific ratio presets. | Partial-dependent decay, so highs die earlier than the body. | Noise is not required for the metallic body; add a narrow burst only when useful. |
| Wavetable / fold | A bright, short table transient with envelope-swept scan; anti-alias or band-limit when folding. | Table scan and controlled wavefolding for digital percussion, not a pitch sweep as the only variation. | Separate transient decay from resonant/table tail. | Texture noise off by default except for hats/air effects. |
| Physical percussion | A velocity and strike-position impulse excites resonator state. | A small modal bank or coupled masses; choose membrane, bar, plate, pipe, spring, or hollow-body response. | Damping per mode/material; high modes die faster. | Noise can model impact friction, but must be an optional controlled exciter. |

CPU plan: keep a small number of poles/resonators per active voice, calculate material coefficients when a pad is selected/edited rather than on every sample, and cap simultaneous voices. Use dedicated, tested state per pad so a new hit does not add work for inactive pads. A connected spring network can be limited to six voices or to one selected performance group if the full 16-way network is too expensive. Benchmark on Move before adding it to factory defaults.

## Suggested first kit and controls

Use a stable 4-by-4 role layout for browsing, with visually distinct row colors and one selected-pad page that changes to the right voice's controls. The exact pads below describe the intention, not an approved finished kit.

| Pad | Role | Family | Core controls to prioritize |
| ---: | --- | --- | --- |
| 1 | Tight punch kick | Analog-style | Pitch drop, transient, body, decay, drive |
| 2 | Deep/sub kick | Analog-style | Fundamental, pitch envelope, sub/body mix, decay |
| 3 | Driven/dirty kick | Analog-style | Harmonic amount, clip/drive, punch, decay |
| 4 | Short impact kick | Wavetable/fold | Click, sweep, fold, low body, decay |
| 5 | Dry shell snare | Physical or membrane | Strike, body tuning, snap, damping, noise amount |
| 6 | FM / metal snare | FM/metallic | Ratio, index, body, transient, partial decay |
| 7 | Clap / burst | Layered transient | Burst spacing, body, high-pass, decay, width |
| 8 | Rim / side-stick | FM or bar resonator | Strike position, ratio/material, brightness, damping |
| 9 | Closed hat | Metallic FM | Bar ratios, brightness, damping, transient, level |
| 10 | Open hat | Metallic FM | Brightness, decay, partial damping, noise/air, level |
| 11 | Ride / metallic wash | FM/metallic | Partial structure, damping, strike, tone, level |
| 12 | Shaker / granular tick | Wavetable/digital | Grain rate, density, high-pass, decay, motion |
| 13 | Wood / block | Physical bar | Material, strike position, body, damping, level |
| 14 | Spring / pipe | Coupled physical model | Coupling, tension, strike, damping, feedback |
| 15 | Single tom | Membrane | Body, pitch bend, membrane stiffness, decay, transient |
| 16 | Glitch / unstable resonator | Wavetable/fold | Table, scan, fold, gate pattern, bit/sample reduction |

Make one base kit truly convincing, then make contrasting families by changing machine behavior and appropriate effects. Avoid generating dozens of variants by small parameter noise. Use role-constrained randomization, seed visibility, A/B comparison, and a reject/pass listener workflow.

## Gain staging and listening acceptance

### Gain staging

- Set each voice's trim before kit processing. Match useful loudness by role, while preserving intended differences in crest and body; do not target identical sample peaks.
- Keep per-pad EQ and drive; use a transient-aware track compressor with an explicit mix/threshold/ratio/attack/release model. Avoid a default compressor that erases attack or causes hats to disappear.
- Make bus saturation and compression optional kit color. Keep a clean default and reserve headroom for simultaneous kick/snare plus long tails.
- Meter per-pad peak and short RMS, drum-track peak/RMS, and master peak/RMS. Include a clip latch and show gain reduction. Verify a dense full-kit pattern and multiple tracks through the final recorder path.

### Listening gate (required in addition to numeric checks)

1. Audition one voice at a time at matched perceived loudness, first dry and then with kit processing. Compare attack/body/tail at velocity 40, 90, and 127.
2. Audition all 16 pads in their physical row/column order at normal velocity, then in a simple beat at a fixed tempo. Listen for the closed hat disappearing, the clap failing to speak, the bells dominating, and the kicks collapsing into one sound.
3. A/B against one named reference at a time (for example a known Move kit or one selected RemoteFM1 firmware), matching loudness and tempo. Record which firmware/kit/voice was used so the comparison is repeatable.
4. Play the kit against a bass and synth. Confirm the low kick has enough weight without masking the bass, and the hats/snare remain audible without turning the master harsh.
5. Test velocity, pad aftertouch if routed, p-lock steps, probability, ratchets, and 1-bar and long patterns. Automation must be audible, stable, and not cause level jumps or runaway feedback.
6. Listen on Move hardware and in browser output. A clean C render is not an end-to-end audio-path test.

Acceptance is not “the RMS is high” or “the waveforms differ.” Each pad must be identifiable by role, the three kick roles must not read as one transposed oscillator, most voices must avoid persistent hiss, and the kit must remain punchy with headroom when played as a pattern. The user must audition and approve the sound before calling the drum work done.

## Implementation order

1. **Freeze the target and baseline.** Keep one exact current kit and the profile report; audition it on Move and name the RemoteFM1 firmware if using that source. Capture audio or notes for each role and an 8-bar beat.
2. **Fix first-bank gain and role identity.** Rework the quiet hat/clap and the four similar kicks first. Add role-specific transient, body, and tail controls; make noise a separate, bounded layer. Do not increase every voice globally.
3. **Rebuild physical percussion.** Make one pad a convincing membrane/bar/pipe/spring family first, then test the actual coupled model. Do not label the existing six-mode bank as an emulation of COLLAPSE or Machinedrum.
4. **Create one memorable wavetable/folded kit and one physical kit.** Verify their contrast in a full kit before generating more variants.
5. **Make factory variation honest.** Retain 160 only if the kits are audibly distinct. Otherwise reduce/organize into fewer named families, and classify generated variants by actual synthesis behavior rather than name.
6. **Align parameters and p-locks.** Give selected pads immediate, role-aware pages and ensure every displayed control is a real DSP target across all intended pad indices. Add per-step probability/ratchet/microtiming only after dependable voice locks and lane playback.
7. **Keep sample rack first-class.** Treat user samples as a separate instrument path with preview, slicing, pad mapping, per-pad trim/filter/amp, and an independent audition gate. This gives users usable drum kits while synthesis is being refined.
8. **Run machine tests, then listening tests.** Keep CPU, finite-output, no-silence, safe-headroom, state/sequence, kit-switch, and lock regression checks. Do not make automated spectral tests a proxy for approval.

## License and attribution notes

The research is architectural and descriptive. Check a source repository's current `LICENSE` before borrowing or adapting any implementation. For example, the cited COLLAPSE repository is MPL-2.0 and Drumlab is GPL-3.0-only; the references do not authorize copying their code into this project. The Machinemodule is an emulator and depends on user-supplied firmware. No reference samples, firmware, presets, or source code are included in this note.
