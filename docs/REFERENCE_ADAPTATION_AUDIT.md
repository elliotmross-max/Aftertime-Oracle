# Reference adaptation audit

This is a source-review ledger, not a claim that every linked project has already been read line by line. A catalog listing, README review and DSP/source review are separate states.

## Current source findings

### GreasyCratez Spoolz: tape keyboard path

Reviewed the current README and the engine, effect and parameter source headers. Spoolz 0.2 is explicitly a **recorded-tape instrument**, not an all-synth Mellotron clone: it loads user WAVs or its own credited factory recordings, prints a tape map, then models one tape strip and playback transport per key. It has three selectable tape tracks, spring return, start lag, motor sag, wow/flutter/drift, wear/dropouts, hiss, bleed, mechanical clunks, and after-engine chorus/echo/reverb and other processing. Its 0.1 synthesised build was discarded because those sounds did not convince. The repository says the audio callback does no allocation, locking or file access; printing runs on a worker and hands completed audio over to the render thread. The project is MIT licensed, but its factory recordings and included dependencies have their own credits/licenses.

**Aftertime direction:** use this as evidence for a tape-keyboard *behavior and signal chain*, not as proof that every Open MPC tool is sample-free. Build an original tape-replay instrument from our own generated/recorded source material: the organ pipe bank, string ensemble, choir, winds, mallet or other sound generator can create a source; render or prepare key zones outside the realtime callback; then play them through a per-note tape transport with Start/Return, wow/flutter, speed drift, head tone, wear, bleed, tape compression and the existing delay/reverb/ensemble effects. Keep user's sample printing and sample import as separate supported source paths. A selectable tape/pitch mode, multiple layers per note, per-key pan/stereo pipe placement and keyboard range should carry the organ and other acoustic families into this instrument. Do not bundle protected recordings or copy Spoolz's sound assets.

### TinyVisuals: audio-reactive VJ architecture

The current README describes 24 scenes, 888 MilkDrop presets, two-scene mixing, many transition types, pad painting, a Virtual VJ, and a phone remote. Its visual runtime includes a Butterchurn sidecar and third-party MilkDrop presets with separate licenses; it is an Overtake app, not a set of graphics that can simply be nested unchanged inside another Overtake module.

**Aftertime direction:** carry over the workflow concepts: two independent visual decks, preview-before-launch, bar-synced transition, transition families, automatic VJ/scene sequencer, searchable/filterable/favorite preset banks, pad painting, beat/kick/drop following, and a standalone fullscreen browser view. Recreate the look in original Aftertime visual fields and original preset definitions. Review the runtime and preset licenses before any direct code or preset reuse. Keep reduced-motion and no-flash options easy to find.

### RemoteFM1: hundreds of firmware builds, catalog runner, and Move control model

RemoteFM1 on Move is a **Schwung Tool**, not an Overtake module. Its [`remoteFM14Move`](https://github.com/Quixotic7/remoteFM14Move) manifest declares `component_type: tool` and `standalone: true`; selecting it stops Move's own software, runs its standalone host, then brings Move's software back when the tool exits. It translates `.rfm1` WebAssembly firmware to native Move code with `wasm2c`, runs it through an in-process firmware runtime, and has a signed online catalog with verified downloads. The [`RemoteFM1FW current release`](https://github.com/Quixotic7/RemoteFM1FW/releases/tag/current) currently lists **313 firmware files**. The [`RemoteFM1 player repository`](https://github.com/Quixotic7/RemoteFM1) separately describes about 160 experiences across `.rfm1`, native-core, and `.fwsc` emulator formats; those counts describe different catalog layers and should not be conflated. Recheck both live counts before publishing a user-facing number.

RemoteFM14Move has three engine slots that can each hold either a firmware or an installed Schwung sound generator. It also loads installed Schwung MIDI FX in a three-module serial chain and audio FX on three send/return buses; the Move controls and its own page configure them. Its FX host reads each module's `module.json`, builds eight-knob pages from `ui_hierarchy` / `chain_params`, scales and sends module parameter values, and preserves module state by project. Instruments are loaded as modules too, with their own page map, state and trial-load refusal path. The project keeps firmware and module identities separately. The Tool is MPL-2.0; firmware packages carry their own licenses and source references. This is the direct precedent for the user's request: Aftertime should be able to select a Schwung generator into a track, put MIDI FX before it, put audio FX after it, and use track and return/master routing around it.

**Aftertime direction:** first build Schwung module loading, because the existing Tool proves that exact capability on Move. Decide the host boundary explicitly: either keep Aftertime as Overtake and implement module lifecycle/audio/parameter calls through Schwung's API-v2 from that host, or prototype an Aftertime Schwung Tool that owns the Move audio/control loop like RemoteFM14Move. Do not assume a Tool host can be embedded in an Overtake process. For the Tool route, reuse or adapt RemoteFM14Move patterns for discovery, separate module instances, project state, eight-knob hierarchy mapping, worker-thread load/probe, CPU limits, failure messaging and exact MIDI/audio placement. For the Overtake route, verify that its host API and realtime constraints permit those module lifecycles before building the UI around it. Then add external sound generators to Aftertime's four SYNTH slots, MIDI FX before them, and audio FX as inserts or on the two requested returns/master. Test one low-cost generator, one MIDI FX and one audio FX before making catalog-wide claims. Firmware support remains a separate later adapter: `.rfm1` is not the Schwung module ABI, and the RemoteFM1 firmware runner does not make its firmware library directly loadable by Aftertime. Each firmware/module entry needs per-item source/license/credit metadata; do not copy protected artwork or assets.

### Melodee Move, RemoteFM1 and Fever Dream: control and hosting comparison

This comparison is limited to the [Melodee Move repository](https://github.com/keremimo/melodee-move) and its checked control, UI, guide, parity and MIDI documents plus its Schwung integration code; the README says the bulk of the current instrument/sequencer implementation moved to `melodee-sample` and `ellic-core`, which were not treated as contents of this repository. Fever Dream's current README says beta 31; its browser and design/architecture documents were checked against selected registry and device-host code. RemoteFM1 was checked through the public [Move module repository](https://github.com/Quixotic7/remoteFM14Move) and [player repository](https://github.com/Quixotic7/RemoteFM1). The user-linked `remotefm1.com/move/guide/` page could not be opened by the web reader or search index, so claims below attributed to RemoteFM1 are supported by its public GitHub source/docs rather than that page. These repositories' design documents include draft sections and explicit TODOs; a proposal is not treated as shipped behavior.

| Area | Melodee Move | RemoteFM1 Move | Fever Dream | Aftertime Oracle now |
|---|---|---|---|---|
| Move-facing product | Stock Move controls plus a native Schwung host; 4-at-a-time track selection and a track/pad browser. | Standalone Schwung Tool (not Overtake): three firmware-or-Schwung-instrument slots plus a sequencer side, with firmware-specific displays and controls. | Standalone Overtake groovebox; eight tracks, shown in two banks on Move. | Standalone Overtake app; four internal instrument tracks and custom Move pages. |
| Instrument/track model | Native sampler/kit engine and installed Schwung modules. The inspected module host loads Schwung API-v2 sound generators and FX. | Slots 1–3 each run one firmware or one Schwung sound generator; the separate sequencer can feed them. Three MIDI FX are serial; audio FX run on three buses. | Track is an ordered device chain: sequencer, MIDI FX, instrument, audio FX and mix. It has synth, sampler, kits, MIDI and audio-loop track types. External devices use Fever Dream's own C/WASM device ABI. | DSP selects internal synth or drum behavior per instrument track. No general third-party module graph or first-class MIDI/audio track type yet; audio capture can assign a short recording to a pad or loop buffer. |
| Clips and arrangement | Parity docs specify up to 128 patterns and other sequence features, but those documents are a mixture of implemented claims and remaining hands/ears checks. | Firmware and sequencer state are project-aware, but it is a firmware performance host, not an eight-track Session/Arrangement workstation. | Session clip grid/scenes, arrangement timeline, per-clip length/rate, per-parameter automation and multiple audio-loop operations are present in its product/core. Its docs still identify unfinished areas (notably some bus/return behavior); check feature status by beta/source before copying. | A single 16-step sequence page per track. Independent clips/scenes and an arrangement recording timeline are still open. Ghost macro controls have source paths but have not passed Move/browser round-trip acceptance. |
| Display and feedback | Detailed stock-compatible 128×64 mapping and button/LED conventions; eight-encoder pages use each module's parameter hierarchy. Physical acceptance counts are not equivalent to every parity-doc claim. | Firmware-specific page/screen data, state, pads, LEDs and controls are bridged into Move; project and firmware browser matter as much as the sound. | Its strongest transferable pattern: same gesture grammar everywhere, live parameter identity/value on touch, named eight-parameter pages, visible modulation, meaningful LED states, modifier hints, and a one-purpose monochrome screen. | Parameter page order is already standardized and the remote has custom hardware-style panels, but Move display/LED behavior and browser mapping still have notable unfinished acceptance checks. |
| Plug-in formats | The inspected repository is a Schwung host, not a Windows VST host. Its integration loads Move-native Schwung module binaries. It does not establish that Windows VST plugins run on Move. | Hosts firmware compiled for Move and Schwung modules; it is not a generic Windows VST host. | Built-in and external Fever Dream devices use its native device interface. Its repo does not establish Windows VST compatibility on Move. | No module loader for external generators or FX is integrated. The user-provided Open MPC adapter remains a research/porting path, not a verified host. |

#### What these projects expose that Aftertime has been neglecting

1. **Treat a sound as a chain with stable identities.** Fever Dream's device-instance IDs let clips, automation and macros keep referring to the same device after reordering; device zones distinguish MIDI-before-instrument from audio-after-instrument. Aftertime currently has rich built-in DSP pages, but no equivalent general chain graph. First-class track type/source, device instance identity, pre/post zones, bypass, and saved state should be designed together before adding lots of separate module profiles.
2. **Make clip/session behavior a project model, not a remote-UI imitation.** Fever Dream stores scenes and clip slots separately from arrangement-only clips and allows automation to address device parameters. That explains why Aftertime's one 16-step sequencer page cannot grow into the requested Session and Arrangement workflow by adding more buttons alone. The project model, Move gestures and remote views must agree.
3. **Keep each knob/page contract discoverable.** Fever Dream's page definitions use parameter IDs as the source of truth, expose pages of eight, explain the page count and show live modulation. Melodee contributes concrete stock Move gestures: jog selection/depth, track/pad browsing, modifiers, and Shift+Step affordances. Aftertime has the desired synth page order, but duplicate or special-purpose mappings and dead/missing shortcuts still need a single audited contract.
4. **Use a tested adapter boundary for outside engines.** Melodee proves how a host discovers and pages Schwung modules. RemoteFM14Move's Tool loads Schwung generators and MIDI/audio FX alongside its separate firmware runtime, with project state, parameter-page mapping, load probes, CPU limits and MIDI/audio routing. Fever Dream proves a device chain with instance IDs and explicit MIDI/audio placement. These are useful models, not one interchangeable binary format. Before enabling broad browsing, Aftertime needs a Schwung module host boundary, realtime-safe calls, persistence, unload/replacement, MIDI/audio routing, failure containment, per-module attribution and measured CPU limits.
5. **Make the module browser useful without the computer.** The references make browser selection and audition part of the hardware workflow: selected source previews on the pads, a deliberate jog click commits, and the displayed page belongs to the selected module. Aftertime's Move browser path and selected sound audition still need acceptance testing; its remote browser alone does not meet the user's Move-first requirement.
6. **Tie visual feedback to the data being played.** Fever Dream makes modulation and automation visibly move while the hand value remains clear. Aftertime's current Move lights/display and remote automation presentation need live playback tests for notes, locks, encoder brightness, transport and recording states; static control presence is not sufficient.
7. **Separate what is shipped from what is documented as a plan.** Fever Dream's `README` identifies beta 31, while its architecture document still describes beta 18 and its detailed design calls itself a proposal in places. Melodee's parity page also includes explicit physical-test gaps. Aftertime should use its own release gate to require a source pointer and test result for each claimed feature, rather than inherit a reference's plan as evidence.

#### What to adopt, and what not to conflate

- Adopt Fever Dream's **device identity + chain zones + parameter-ID automation**, Session/Arrangement data separation, input feedback grammar, and maintainable self-test discipline. Preserve Aftertime's four-track format, original synthesis and visual identity rather than copying Fever Dream's eight-track layout or exact visuals.
- Adopt Melodee's **stock Move mapping as the baseline**, Schwung API-v2 host patterns, per-module parameter hierarchy, state handling and hardware controls. Its reviewed code does not support a claim of Windows VST execution; a Windows VST would need an actual compatible runtime and cannot be inferred from the name “plugin.”
- Adopt RemoteFM14Move's **Schwung Tool module-host architecture** as the direct generator/FX reference: installed Schwung modules can be loaded into its slots, pages are derived from module metadata, module state is project-scoped, and runtime load/probe/CPU failure paths are explicit. Its three slots are firmware-or-module slots, with three MIDI FX and three send/return audio FX buses. Aftertime does not yet have this host capability. Decide whether to keep the Overtake boundary or prototype a Tool before translating its patterns; the two host types have different ownership and lifecycle.
- Treat the RemoteFM1 **firmware** runner as an additional source, not as a Schwung module: `.rfm1` firmware is translated and hosted with a separate API, state format and catalog. It is not directly interchangeable with the Schwung module ABI.
- Do not import reference branding, firmware images, factory samples, themes or preset files into Aftertime without source/license review. Reimplement the useful workflow and DSP behavior with original Aftertime assets.

#### Immediate Aftertime priorities from the comparison

1. Finish the audio-track/instrument-source model and sampler path before building a generic plug-in browser. Define how the four Move tracks select synth, drum kit, sampler instrument, MIDI output or recorded audio, and how MIDI FX/instruments/audio FX route. Today `project_track_t` persists an `engine_mode`, not a source/chain graph, and the binary project layout is at version 28 with append-only migration offsets; the source kind, stable device IDs, chain zones and old-project migration need to be specified and round-trip tested together.
2. Add independent per-pad envelope and LFO controls to the drum source, then add per-pad parameter automation and persistence. Per-pad filtering already exists; copying the global synth LFO page onto the kit is not enough.
3. Replace the one-page 16-step clip assumption with a clip/scene/arrangement project model, then wire Move navigation and remote editing to that model.
4. Use a shared parameter schema for Move pages, remote controls, preset state, automation, MIDI mapping and pop-out panels. Keep one consistent eight-encoder page order per source.
5. Before any third-party or firmware slot is exposed, prototype one compatible module and test load/unload, state, note/CC/audio path, CPU, crash behavior and UI restore on the target Move.

### Source and test practices worth transferring

- Fever Dream keeps browser parts generated from smaller sources, checks shared-variable ownership, has a headless command layer, simulator screenshots, sequencer/audio/device tests, deterministic sound comparisons and explicit physical Move checks. Aftertime can copy the **test structure**: one executable contract per control and feature, state restored after each browser self-test, plus separately recorded hardware/audio acceptance.
- RemoteFM1 signs the firmware catalog and verifies file hashes before installation, builds each firmware in a sandboxed/catalog pipeline, checks the firmware's screen/audio output, and records license/source metadata. Use that for a future Aftertime module catalog; do not add a network downloader until module provenance and safe unpacking are designed.
- Melodee's module manager and parameter hierarchy show how to page external Schwung modules on hardware. Use its module API discovery as a candidate adapter boundary, and profile every setter/process call for audio-thread safety.

### Open MPC and Schwung: what is portable

Open MPC is a source/tooling and catalog ecosystem around MPC-native plugin builds and the MPC Plugin SDK. Its repositories include instruments and effects with different DSP, sample, UI and licensing choices. Linux or a shared audio-block shape does not make binaries interchangeable. A source engine can be adapted when its source/license and realtime behavior permit it; UI skins and host-specific project objects require a Move/Aftertime mapping. The user's supplied reverse-adapter sketch is a starting point for eligible mpc_engine() cores only; it is not proof that a plugin has no sample files or can safely call its setters on the audio thread.

Schwung's catalog snapshot below had catalog version 2, host version 1.12.0, and 218 entries when read. Inventory is complete for this snapshot; per-repository source, sound, UI, license and device checks are still queued. Work through the actual source and manuals, not names alone.

## User-provided instrument and studio histories

These are design inputs for original instruments, effects, visual interfaces and parameter organization. The history should drive the actual sound-generating mechanism and gesture model, not only preset names:
- Synth histories: modular and semi-modular, subtractive mono/poly, additive and divide-down organs, FM/digital, vector/spectral, paraphonic, drone and hybrid systems.
- Acoustic/electromechanical histories: pipe organs, strings/orchestral sections, plucked and bowed strings, reed/wind families, mallet and vibraphone, electric pianos, tape keyboards and sampled-key instruments.
- Percussion histories: analog and digital drum machines, resonant/modal/physical percussion, drum racks, individual pad processing and parameter-lock sequencing.
- FX and recording histories: filters and patch systems, tape/vinyl, spring and plate spaces, echo/delay, phasers/modulators, consoles/channel strips, compressors/EQ, preamps, amps/cabinets/microphones, dub routing, sound systems and crossovers.
- Graphic/UI histories: compact stompbox controls, modular patchbays, large recording consoles, meter bridges, illuminated performance controls, sci-fi instrument panels, liquid-light/CRT and audio-reactive visualizer traditions.

For Move, translate these into a 128×64 monochrome instrument display: stable page position, large labels, inverted selection, strong shape/line hierarchy, concise encoder labels, meaningful state animations, and low flicker. For Remote Studio, provide several independently selectable original skins with vintage/future console surfaces, modular cable color, functional meters, purposeful parameter grouping and readable controls. Do not rely on a hardware logo, product photo or copied trade dress to explain the tool.

## Schwung catalog inventory and source-review queue

Status legend: queued means catalog metadata is inventoried but repository source/manual and sound/device behavior have not been reviewed. The three references listed as reviewed below have only the scope stated in the comparison section; that does not close the whole catalog, sound-quality or physical-device review. Replace status after examining source, not from catalog text alone.

### audio fx (63)

| ID | Module | Area | Source |
|---|---|---|---|
| `4k-eq` | 4K EQ | filter-eq, vintage-emulation | [athousanddetails/schwung-4keq](https://github.com/athousanddetails/schwung-4keq) · queued |
| `fivefold` | 5Fold | distortion-saturation | [legsmechanical/schwung-fivefold](https://github.com/legsmechanical/schwung-fivefold) · queued |
| `clap` | Airwindows | multi-fx | [charlesvestal/schwung-airwindows](https://github.com/charlesvestal/schwung-airwindows) · queued |
| `ambiotica` | Ambiotica | multi-fx, granular | [charlesvestal/schwung-ambiotica](https://github.com/charlesvestal/schwung-ambiotica) · queued |
| `beat_repeat` | Beet Repeat | looper-sampler-fx | [inpoliteco/beetrepeet](https://github.com/inpoliteco/beetrepeet) · queued |
| `belt` | Belt | utility, vocal | [timncox/schwung-belt](https://github.com/timncox/schwung-belt) · queued |
| `granular` | Boris Granular | granular-spectral, granular | [filliformes/boris-move](https://github.com/filliformes/boris-move) · queued |
| `busdriver` | Bus Driver | distortion-saturation | [legsmechanical/schwung-busdriver](https://github.com/legsmechanical/schwung-busdriver) · queued |
| `capicola` | Capicola | granular-spectral | [charlesvestal/schwung-capicola](https://github.com/charlesvestal/schwung-capicola) · queued |
| `chord-display` | Chord Display | utility, chord | [Nipheon/schwung-chord-display](https://github.com/Nipheon/schwung-chord-display) · queued |
| `chowtape` | CHOWTape | distortion-saturation, tape | [charlesvestal/schwung-chowtape](https://github.com/charlesvestal/schwung-chowtape) · queued |
| `cloudseed` | CloudSeed | reverb | [charlesvestal/schwung-cloudseed](https://github.com/charlesvestal/schwung-cloudseed) · queued |
| `comp` | Comp | dynamics | [torgeir/schwung-extra](https://github.com/torgeir/schwung-extra) · queued |
| `crest-fx` | Crest FX | multi-fx | [klaine/crest-fx](https://github.com/klaine/crest-fx) · queued |
| `dissolver` | Dissolver | granular-spectral, spectral | [filliformes/dissolver-move](https://github.com/filliformes/dissolver-move) · queued |
| `double-tap` | Double Tap | delay-echo | [torgeir/schwung-extra](https://github.com/torgeir/schwung-extra) · queued |
| `dragonfly-hall` | Dragonfly Hall | reverb | [wolfrenegade1976/move-anything-dragonfly-hall](https://github.com/wolfrenegade1976/move-anything-dragonfly-hall) · queued |
| `ducker` | Ducker | dynamics | [charlesvestal/schwung-ducker](https://github.com/charlesvestal/schwung-ducker) · queued |
| `elusive-muse` | Elusive Muse | utility | [kliegsablaze/elusive-muse](https://github.com/kliegsablaze/elusive-muse) · queued |
| `filter` | Filter | filter-eq | [charlesvestal/schwung-filter](https://github.com/charlesvestal/schwung-filter) · queued |
| `forgetful` | Forgetful | looper-sampler-fx, tape | [kliegsablaze/forgetful](https://github.com/kliegsablaze/forgetful) · queued |
| `gate` | Gate | dynamics | [charlesvestal/schwung-gate](https://github.com/charlesvestal/schwung-gate) · queued |
| `gresil` | Gresil | granular-spectral, granular, lo-fi, tape | [filliformes/gresil-move](https://github.com/filliformes/gresil-move) · queued |
| `hatchet-amp` | Hatchet AMP | distortion-saturation, vintage-emulation | [legsmechanical/schwung-hatchet](https://github.com/legsmechanical/schwung-hatchet) · queued |
| `haze` | Haze | reverb | [torgeir/schwung-extra](https://github.com/torgeir/schwung-extra) · queued |
| `junologue-chorus` | Junologue Chorus | modulation, vintage-emulation | [charlesvestal/schwung-junologue-chorus](https://github.com/charlesvestal/schwung-junologue-chorus) · queued |
| `keydetect` | Key Detect | utility | [charlesvestal/schwung-keydetect](https://github.com/charlesvestal/schwung-keydetect) · queued |
| `lozzy` | Lozzy | granular-spectral | [torgeir/schwung-extra](https://github.com/torgeir/schwung-extra) · queued |
| `magneto` | Magneto | looper-sampler-fx, tape | [filliformes/magneto-move](https://github.com/filliformes/magneto-move) · queued |
| `midiverb` | Midiverb | reverb, lo-fi, needs-assets, vintage-emulation | [charlesvestal/schwung-midiverb](https://github.com/charlesvestal/schwung-midiverb) · queued |
| `moonivibe` | MooniVibe | modulation | [elliotmross-max/MooniVibe](https://github.com/elliotmross-max/MooniVibe) · queued |
| `munchi-delay` | Munchi Delay | delay-echo | [charlesvestal/schwung-munchi-delay](https://github.com/charlesvestal/schwung-munchi-delay) · queued |
| `mverb` | MVerb | reverb | [charlesvestal/schwung-mverb](https://github.com/charlesvestal/schwung-mverb) · queued |
| `nam` | NAM | distortion-saturation, needs-assets | [charlesvestal/schwung-nam](https://github.com/charlesvestal/schwung-nam) · queued |
| `octaver` | Octaver | utility | [torgeir/schwung-extra](https://github.com/torgeir/schwung-extra) · queued |
| `orbit-rooms` | Orbit Rooms | reverb | [OnjLouis/orbit-rooms](https://github.com/OnjLouis/orbit-rooms) · queued |
| `ottx` | OTTx | dynamics | [legsmechanical/schwung-ottx](https://github.com/legsmechanical/schwung-ottx) · queued |
| `palette` | PALETTE | multi-fx | [filliformes/palette-move](https://github.com/filliformes/palette-move) · queued |
| `para-eq` | Para EQ | filter-eq | [torgeir/schwung-extra](https://github.com/torgeir/schwung-extra) · queued |
| `plank-amp` | Plank AMP | distortion-saturation, bass, vintage-emulation | [legsmechanical/schwung-plank](https://github.com/legsmechanical/schwung-plank) · queued |
| `psxverb` | PSX Verb | reverb, lo-fi, vintage-emulation | [charlesvestal/schwung-psxverb](https://github.com/charlesvestal/schwung-psxverb) · queued |
| `punchfx` | Punch-In FX | looper-sampler-fx | [filliformes/punchfx-move](https://github.com/filliformes/punchfx-move) · queued |
| `pushnpull` | PushNPull | dynamics | [legsmechanical/schwung-pushnpull](https://github.com/legsmechanical/schwung-pushnpull) · queued |
| `rrverb10` | RRVerb-10 | reverb, lo-fi, needs-assets, vintage-emulation | [legsmechanical/schwung-rrverb10](https://github.com/legsmechanical/schwung-rrverb10) · queued |
| `ruminant` | Ruminant | delay-echo | [mestela/schwung-ruminant](https://github.com/mestela/schwung-ruminant) · queued |
| `shimmerwash` | Shimwash | reverb | [twinpowers/schwung-shimwash](https://github.com/twinpowers/schwung-shimwash) · queued |
| `smack` | Smack | looper-sampler-fx | [timncox/schwung-smack](https://github.com/timncox/schwung-smack) · queued |
| `spectra` | Spectra | filter-eq, spectral | [filliformes/spectra-move](https://github.com/filliformes/spectra-move) · queued |
| `stereoid` | Stereoid | utility | [legsmechanical/schwung-stereoid](https://github.com/legsmechanical/schwung-stereoid) · queued |
| `structor` | Structor | granular-spectral, granular | [filliformes/structor-move](https://github.com/filliformes/structor-move) · queued |
| `superboom` | Super Boom | distortion-saturation | [filliformes/super-boom-move](https://github.com/filliformes/super-boom-move) · queued |
| `tape-echo2` | Tape Echo 2 | delay-echo, tape, vintage-emulation | [athousanddetails/schwung-tape-echo2](https://github.com/athousanddetails/schwung-tape-echo2) · queued |
| `tapedelay` | TapeDelay | delay-echo, tape | [charlesvestal/schwung-space-delay](https://github.com/charlesvestal/schwung-space-delay) · queued |
| `tapescam` | TAPESCAM | distortion-saturation, lo-fi, tape | [charlesvestal/schwung-tapescam](https://github.com/charlesvestal/schwung-tapescam) · queued |
| `tinyvoice` | TinyVoice | utility, needs-line-in, vocal | [fleshinachair/TinyVoice](https://github.com/fleshinachair/TinyVoice) · queued |
| `trance-gate` | Trance Gate | modulation | [graebe/neon-ingvy-audio-plugins](https://github.com/graebe/neon-ingvy-audio-plugins) · queued |
| `usefulity` | Usefulity | utility | [charlesvestal/schwung-usefulity](https://github.com/charlesvestal/schwung-usefulity) · queued |
| `verglas` | Verglas | granular-spectral, granular | [filliformes/verglas-move](https://github.com/filliformes/verglas-move) · queued |
| `viz` | Viz | utility | [kliegsablaze/viz](https://github.com/kliegsablaze/viz) · queued |
| `vocoder` | Vocoder | utility, needs-line-in, vocal | [charlesvestal/schwung-vocoder](https://github.com/charlesvestal/schwung-vocoder) · queued |
| `war_bells` | War Bells | multi-fx, granular | [seajaysec/war-bells](https://github.com/seajaysec/war-bells) · queued |
| `wayward` | Wayward | looper-sampler-fx | [kliegsablaze/wayward](https://github.com/kliegsablaze/wayward) · queued |
| `work` | Work | multi-fx | [timncox/schwung-work](https://github.com/timncox/schwung-work) · queued |

### midi fx (17)

| ID | Module | Area | Source |
|---|---|---|---|
| `acid` | Acid | sequencer, bass, generative | [sd88me/schwung-acid](https://github.com/sd88me/schwung-acid) · queued |
| `beatbank` | Beat Bank | sequencer, drums | [mestela/beatbank](https://github.com/mestela/beatbank) · queued |
| `branchage` | Branchage | sequencer, drums, generative | [broduoliviercontact-web/Schwung-Midi-Fx-branchages-Multi-Random-generator](https://github.com/broduoliviercontact-web/Schwung-Midi-Fx-branchages-Multi-Random-generator) · queued |
| `eucalypso` | Eucalypso | sequencer, euclidean, generative | [handcraftedcc/move-everything-eucalypso](https://github.com/handcraftedcc/move-everything-eucalypso) · queued |
| `euclidrum` | Euclidrum | sequencer, drums, euclidean, generative | [filliformes/euclidrum-move](https://github.com/filliformes/euclidrum-move) · queued |
| `fork` | Fork | routing-utility | [andree182/schwung-fork](https://github.com/andree182/schwung-fork) · queued |
| `genera` | Genera | sequencer, generative | [filliformes/genera-move](https://github.com/filliformes/genera-move) · queued |
| `groovebank` | Groove Bank | chord-harmony | [mission-minnow/groovebank](https://github.com/mission-minnow/groovebank) · queued |
| `hatchet-player` | Hatchet PLAYER | arpeggiator, chord, generative | [legsmechanical/schwung-hatchet](https://github.com/legsmechanical/schwung-hatchet) · queued |
| `impressive-chords` | Impressive Chords | chord-harmony | [mestela/schwung-impressive-chords](https://github.com/mestela/schwung-impressive-chords) · queued |
| `maze_seq_lite` | Maze Lite | sequencer, generative | [sd88me/schwung-maze](https://github.com/sd88me/schwung-maze) · queued |
| `midi-player` | MIDI Player | sequencer, needs-assets | [charlesvestal/schwung-midi-player](https://github.com/charlesvestal/schwung-midi-player) · queued |
| `pixel-walkers` | Pixel Walkers | sequencer, generative | [mestela/schwung-pixel-walkers](https://github.com/mestela/schwung-pixel-walkers) · queued |
| `plank-player` | Plank PLAYER | arpeggiator, bass, generative | [legsmechanical/schwung-plank](https://github.com/legsmechanical/schwung-plank) · queued |
| `play-it-cat` | Play it, Cat! | sequencer, generative | [Justananomaly/play-it-cat](https://github.com/Justananomaly/play-it-cat) · queued |
| `superarp` | Super Arp | arpeggiator | [handcraftedcc/move-everything-superarp](https://github.com/handcraftedcc/move-everything-superarp) · queued |
| `velocity_scale` | Velocity Scale | routing-utility | [charlesvestal/schwung-velocity-scale](https://github.com/charlesvestal/schwung-velocity-scale) · queued |

### overtake (24)

| ID | Module | Area | Source |
|---|---|---|---|
| `juno_control` | Alpha Juno 2 Ctrl | controller, vintage-emulation | [madeinspace/move-juno-controller](https://github.com/madeinspace/move-juno-controller) · queued |
| `arranger` | Arranger | sequencer | [chaolue/schwung-arranger](https://github.com/chaolue/schwung-arranger) · queued |
| `bloom` | Bloom | sequencer, bass, chord, generative, polyphonic | [bondobd/schwung-bloom](https://github.com/bondobd/schwung-bloom) · queued |
| `control` | Custom MIDI Control | controller | [chaolue/move-anything-control](https://github.com/chaolue/move-anything-control) · queued |
| `efos` | EFOS Terminal | sequencer, drums, euclidean, generative | [episodesfromouterspace/efos-terminal](https://github.com/episodesfromouterspace/efos-terminal) · queued |
| `kit-builder` | Kit Builder | utility, drums, generative, needs-assets, sample-based | [sd88me/schwung-kit-builder](https://github.com/sd88me/schwung-kit-builder) · queued |
| `loopex` | Loopex | sampler-looper, lo-fi, sample-based, tape | [filliformes/loopex-move](https://github.com/filliformes/loopex-move) · queued |
| `m8` | M8 LPP Emulator | controller | [charlesvestal/schwung-m8](https://github.com/charlesvestal/schwung-m8) · queued |
| `macros` | Macros | performance-fx, has-remote-ui | [samircaus/schwung-macros](https://github.com/samircaus/schwung-macros) · queued |
| `mark` | Mark | sampler-looper | [timncox/schwung-mark](https://github.com/timncox/schwung-mark) · queued |
| `mono` | Mono | sequencer | [timncox/schwung-mono](https://github.com/timncox/schwung-mono) · queued |
| `move-bitwig` | Move Bitwig | controller | [pi43r/move-bitwig](https://github.com/pi43r/move-bitwig) · queued |
| `moveless` | moveless | sequencer, chord, drums, euclidean, generative, polyphonic | [eboblin/moveless](https://github.com/eboblin/moveless) · queued |
| `oversmack` | Oversmack | sampler-looper | [timncox/schwung-smack](https://github.com/timncox/schwung-smack) · queued |
| `overwork` | Overwork | sampler-looper | [timncox/schwung-overwork](https://github.com/timncox/schwung-overwork) · queued |
| `overwork-mix` | Overwork Mix | sampler-looper | [timncox/schwung-overwork-mix](https://github.com/timncox/schwung-overwork-mix) · queued |
| `performance-fx` | Performance FX | performance-fx | [charlesvestal/schwung-performance-fx](https://github.com/charlesvestal/schwung-performance-fx) · queued |
| `piano-keys` | Piano Keys | controller | [chrgthb/Schwung_Piano_keys](https://github.com/chrgthb/Schwung_Piano_keys) · queued |
| `s3g-thru` | s3g Thru | sampler-looper, granular, polyphonic, sample-based | [s3g/s3g-thru](https://github.com/s3g/s3g-thru) · queued |
| `sidcontrol` | SID Control | controller | [charlesvestal/schwung-sidcontrol](https://github.com/charlesvestal/schwung-sidcontrol) · queued |
| `snake` | Snake | utility, chord | [samircaus/move-anything-snake](https://github.com/samircaus/move-anything-snake) · queued |
| `tinykaraoke` | TinyKaraoke | performance-fx, has-remote-ui, needs-assets, vocal | [fleshinachair/tinykaraoke](https://github.com/fleshinachair/tinykaraoke) · queued |
| `tinyvisuals` | TinyVisuals | utility, has-remote-ui | [fleshinachair/tinyvisuals](https://github.com/fleshinachair/tinyvisuals) · queued |
| `twinsampler` | TwinSampler | sampler-looper, sample-based | [jrucho/schwung-twinsampler](https://github.com/jrucho/schwung-twinsampler) · queued |

### sound generator (87)

| ID | Module | Area | Source |
|---|---|---|---|
| `303` | 303 | mono-bass, bass, vintage-emulation | [charlesvestal/schwung-303](https://github.com/charlesvestal/schwung-303) · queued |
| `6w6` | 6W6 | drum-machine, vintage-emulation | [athousanddetails/schwung-6W6](https://github.com/athousanddetails/schwung-6W6) · queued |
| `8w8` | 8W8 | drum-machine, vintage-emulation | [athousanddetails/schwung-8W8](https://github.com/athousanddetails/schwung-8W8) · queued |
| `9w9` | 9W9 | drum-machine, vintage-emulation | [athousanddetails/schwung-9W9](https://github.com/athousanddetails/schwung-9W9) · queued |
| `airplay` | AirPlay | streaming-live-input | [charlesvestal/schwung-airplay](https://github.com/charlesvestal/schwung-airplay) · queued |
| `amino` | Amino | wavetable, has-remote-ui, lo-fi, polyphonic | [klaine/amino](https://github.com/klaine/amino) · queued |
| `aphex` | Aphex | mono-bass, vintage-emulation | [filliformes/aphex-move](https://github.com/filliformes/aphex-move) · queued |
| `belt-in` | Belt In | streaming-live-input, needs-line-in, vocal | [timncox/schwung-belt](https://github.com/timncox/schwung-belt) · queued |
| `bizar` | Bizar | macro-hybrid, has-remote-ui, polyphonic, wavetable | [klaine/bizar](https://github.com/klaine/bizar) · queued |
| `bouba-kiki` | Bouba-Kiki | fm | [charlesvestal/schwung-bouba-kiki](https://github.com/charlesvestal/schwung-bouba-kiki) · queued |
| `braids` | Braids | macro-hybrid, mono | [charlesvestal/schwung-braids](https://github.com/charlesvestal/schwung-braids) · queued |
| `breakbeat` | Breakbeat | sampler-rompler, drums | [mestela/schwung-breakbeat](https://github.com/mestela/schwung-breakbeat) · queued |
| `chiptune` | Chiptune | chiptune-retro, lo-fi, vintage-emulation | [charlesvestal/schwung-chiptune](https://github.com/charlesvestal/schwung-chiptune) · queued |
| `chordism` | Chordism | polysynth, chord | [charlesvestal/schwung-chordism](https://github.com/charlesvestal/schwung-chordism) · queued |
| `clementine-xt` | Clementine-XT | wavetable, has-remote-ui, needs-assets, polyphonic | [sd88me/schwung-clementineXT](https://github.com/sd88me/schwung-clementineXT) · queued |
| `concat` | Concat | granular, has-remote-ui, polyphonic, sample-based | [filliformes/concat-move](https://github.com/filliformes/concat-move) · queued |
| `crest` | Crest | polysynth, has-remote-ui, wavetable | [klaine/crest](https://github.com/klaine/crest) · queued |
| `denis` | Denis | west-coast, mono | [filliformes/denis-move](https://github.com/filliformes/denis-move) · queued |
| `dexed` | Dexed | fm, needs-assets, polyphonic, vintage-emulation | [charlesvestal/schwung-dx7](https://github.com/charlesvestal/schwung-dx7) · queued |
| `dr32` | DrumRack32 | drum-machine | [legsmechanical/schwung-dr32](https://github.com/legsmechanical/schwung-dr32) · queued |
| `dubstarmoonicon` | DubStarMooniCon | polysynth | [elliotmross-max/dubstarmoonicon](https://github.com/elliotmross-max/dubstarmoonicon) · queued |
| `essaim` | Essaim | macro-hybrid, generative, polyphonic | [filliformes/essaim-move](https://github.com/filliformes/essaim-move) · queued |
| `fizzik` | Fizzik | physical-modeling, polyphonic | [filliformes/fizzik-move](https://github.com/filliformes/fizzik-move) · queued |
| `flukedrums` | FlukeDrums | drum-machine, generative, sample-based | [aTanguay/Schwung_FlukeDrums](https://github.com/aTanguay/Schwung_FlukeDrums) · queued |
| `forge` | Forge | drum-machine, fm | [filliformes/forge-move](https://github.com/filliformes/forge-move) · queued |
| `frodhes` | Frodhes | physical-modeling, polyphonic, vintage-emulation | [leonardoMirabal/frodhes](https://github.com/leonardoMirabal/frodhes) · queued |
| `granny` | Granny | granular, sample-based | [handcraftedcc/move-everything-granny](https://github.com/handcraftedcc/move-everything-granny) · queued |
| `hank` | Hank | fm | [charlesvestal/schwung-hank](https://github.com/charlesvestal/schwung-hank) · queued |
| `harmonic-thread` | Harmonic Thread | polysynth, drums | [OnjLouis/harmonic-thread](https://github.com/OnjLouis/harmonic-thread) · queued |
| `hatchet` | Hatchet | physical-modeling, polyphonic | [legsmechanical/schwung-hatchet](https://github.com/legsmechanical/schwung-hatchet) · queued |
| `helm` | Helm | polysynth | [andree182/schwung-helm](https://github.com/andree182/schwung-helm) · queued |
| `hera` | Hera | polysynth, vintage-emulation | [charlesvestal/schwung-hera](https://github.com/charlesvestal/schwung-hera) · queued |
| `hush1` | HUSH ONE | mono-bass, bass, vintage-emulation | [charlesvestal/schwung-hush1](https://github.com/charlesvestal/schwung-hush1) · queued |
| `jp8000` | JE-8086 | polysynth, needs-assets, vintage-emulation | [charlesvestal/schwung-je8086](https://github.com/charlesvestal/schwung-je8086) · queued |
| `krautdrums` | KrautDrums | drum-machine, vintage-emulation | [filliformes/krautdrums-move](https://github.com/filliformes/krautdrums-move) · queued |
| `po32-drum` | Libpo32 | drum-machine | [mestela/schwung-libpo32](https://github.com/mestela/schwung-libpo32) · queued |
| `machinemodule` | Machinemodule | drum-machine, cpu-heavy, needs-assets, vintage-emulation | [sd88me/schwung-machinemodule](https://github.com/sd88me/schwung-machinemodule) · queued |
| `maze-voice` | Maze Voice | west-coast, mono | [sd88me/schwung-maze](https://github.com/sd88me/schwung-maze) · queued |
| `minijv` | Mini-JV | sampler-rompler, needs-assets, vintage-emulation | [charlesvestal/schwung-jv880](https://github.com/charlesvestal/schwung-jv880) · queued |
| `model-72` | Model-72 | mono-bass, polyphonic, vintage-emulation | [sd88me/schwung-model72](https://github.com/sd88me/schwung-model72) · queued |
| `monksynth` | MonkSynth | physical-modeling, mono, vocal | [charlesvestal/schwung-monksynth](https://github.com/charlesvestal/schwung-monksynth) · queued |
| `mono-voice` | Mono Voice | macro-hybrid, mono | [timncox/schwung-mono](https://github.com/timncox/schwung-mono) · queued |
| `moonds800` | MOON DS800 | polysynth | [elliotmross-max/MOONDS800](https://github.com/elliotmross-max/MOONDS800) · queued |
| `moonbow` | Moonbow | physical-modeling, mono | [izzieg-byte/schwung-moonbow](https://github.com/izzieg-byte/schwung-moonbow) · queued |
| `move-it-cat` | Move it, Cat! | drum-machine | [Justananomaly/move-it-cat](https://github.com/Justananomaly/move-it-cat) · queued |
| `mrdrums` | MrDrums | drum-machine, sample-based | [handcraftedcc/move-everything-mrdrums](https://github.com/handcraftedcc/move-everything-mrdrums) · queued |
| `freak` | MrHyde | macro-hybrid, mono | [handcraftedcc/move-everything-mrhyde](https://github.com/handcraftedcc/move-everything-mrhyde) · queued |
| `mrsample` | MrSample | sampler-rompler, needs-assets | [charlesvestal/schwung-mrsample](https://github.com/charlesvestal/schwung-mrsample) · queued |
| `sfz` | Multisampler | sampler-rompler, needs-assets | [charlesvestal/schwung-sfz](https://github.com/charlesvestal/schwung-sfz) · queued |
| `noisemaker` | Noisemaker | polysynth | [legsmechanical/schwung-noisemaker](https://github.com/legsmechanical/schwung-noisemaker) · queued |
| `nusaw` | NuSaw | polysynth | [charlesvestal/schwung-nusaw](https://github.com/charlesvestal/schwung-nusaw) · queued |
| `obxd` | OB-Xd | polysynth, vintage-emulation | [charlesvestal/schwung-obxd](https://github.com/charlesvestal/schwung-obxd) · queued |
| `omega` | Omega | drum-machine, euclidean, generative | [james-fish/schwung-omega](https://github.com/james-fish/schwung-omega) · queued |
| `osirus` | Osirus | polysynth, needs-assets, vintage-emulation | [charlesvestal/schwung-virus](https://github.com/charlesvestal/schwung-virus) · queued |
| `pianoteq` | Pianoteq | physical-modeling, needs-assets, polyphonic | [pdubucq/schwung-pianoteq](https://github.com/pdubucq/schwung-pianoteq) · queued |
| `plaits` | Plaits | macro-hybrid, mono | [j3threejay/move-anything-plaits](https://github.com/j3threejay/move-anything-plaits) · queued |
| `plank` | Plank | physical-modeling, bass, mono | [legsmechanical/schwung-plank](https://github.com/legsmechanical/schwung-plank) · queued |
| `quark` | Quark | polysynth, chord, fm, wavetable | [james-fish/schwung-quark](https://github.com/james-fish/schwung-quark) · queued |
| `quilt` | Quilt | physical-modeling, polyphonic | [kliegsablaze/quilt](https://github.com/kliegsablaze/quilt) · queued |
| `radiogarden` | Radio Garden | streaming-live-input | [charlesvestal/schwung-radiogarden](https://github.com/charlesvestal/schwung-radiogarden) · queued |
| `moog` | RaffoSynth | mono-bass, vintage-emulation | [charlesvestal/schwung-moog](https://github.com/charlesvestal/schwung-moog) · queued |
| `rex` | REX Player | sampler-rompler, needs-assets | [charlesvestal/schwung-rex](https://github.com/charlesvestal/schwung-rex) · queued |
| `slicer` | Sample Slicer | sampler-rompler, needs-assets | [j3threejay/move-anything-slicer](https://github.com/j3threejay/move-anything-slicer) · queued |
| `chimera` | Schimera | physical-modeling, mono, vocal | [legsmechanical/schwung-chimera](https://github.com/legsmechanical/schwung-chimera) · queued |
| `scratch` | Scratch | streaming-live-input, needs-line-in, sample-based | [mestela/schwung-scratch](https://github.com/mestela/schwung-scratch) · queued |
| `setbfree-organ` | setBfree Tonewheel Organ | physical-modeling, polyphonic, vintage-emulation | [pdubucq/schwung-setbfree](https://github.com/pdubucq/schwung-setbfree) · queued |
| `sf2` | SF2 Synth | sampler-rompler, needs-assets | [charlesvestal/schwung-sf2](https://github.com/charlesvestal/schwung-sf2) · queued |
| `signal` | Signal | drum-machine, generative | [filliformes/signal-move](https://github.com/filliformes/signal-move) · queued |
| `simian` | SIMIAN | drum-machine | [legsmechanical/schwung-simian](https://github.com/legsmechanical/schwung-simian) · queued |
| `smack-in` | Smack In | streaming-live-input, needs-line-in | [timncox/schwung-smack](https://github.com/timncox/schwung-smack) · queued |
| `sophie` | Sophie | drum-machine, fm | [mestela/schwung-sophie](https://github.com/mestela/schwung-sophie) · queued |
| `streamrtsp` | StreamRTSP | streaming-live-input | [handcraftedcc/schwung-StreamRTSP](https://github.com/handcraftedcc/schwung-StreamRTSP) · queued |
| `strut` | Strut | drum-machine, sample-based | [kliegsablaze/strut](https://github.com/kliegsablaze/strut) · queued |
| `surge` | Surge XT | macro-hybrid, fm, polyphonic, wavetable | [charlesvestal/schwung-surge](https://github.com/charlesvestal/schwung-surge) · queued |
| `tablor` | Tablor | wavetable, polyphonic | [athousanddetails/schwung-tablor](https://github.com/athousanddetails/schwung-tablor) · queued |
| `tenebrae` | Tenebrae | macro-hybrid, polyphonic, tape | [legsmechanical/schwung-tenebrae](https://github.com/legsmechanical/schwung-tenebrae) · queued |
| `tinyhouse` | TinyHouse | wavetable, granular, has-remote-ui, polyphonic, sample-based | [fleshinachair/TinyHouse](https://github.com/fleshinachair/TinyHouse) · queued |
| `tinyk` | TinyK | polysynth, vintage-emulation | [fleshinachair/TinyK](https://github.com/fleshinachair/TinyK) · queued |
| `tinypro5` | TinyPro5 | polysynth, vintage-emulation | [fleshinachair/TinyPro5](https://github.com/fleshinachair/TinyPro5) · queued |
| `tinyscratch` | TinyScratch | sampler-rompler, generative | [fleshinachair/TinyScratch](https://github.com/fleshinachair/TinyScratch) · queued |
| `tinysid` | TinySID | chiptune-retro, vintage-emulation | [fleshinachair/TinySID](https://github.com/fleshinachair/TinySID) · queued |
| `vial` | Vial | wavetable, has-remote-ui, polyphonic | [andree182/schwung-vial](https://github.com/andree182/schwung-vial) · queued |
| `webstream` | Webstream | streaming-live-input | [charlesvestal/schwung-webstream](https://github.com/charlesvestal/schwung-webstream) · queued |
| `weird-dreams` | Weird Dreams | drum-machine | [filliformes/weird-dreams-move](https://github.com/filliformes/weird-dreams-move) · queued |
| `work-in` | Work In | streaming-live-input, needs-line-in | [timncox/schwung-work-in](https://github.com/timncox/schwung-work-in) · queued |
| `wurl` | Wurl | physical-modeling, polyphonic, vintage-emulation | [filliformes/wurl-move](https://github.com/filliformes/wurl-move) · queued |
| `zikzik` | Zikzik | physical-modeling, polyphonic | [filliformes/zikzik-move](https://github.com/filliformes/zikzik-move) · queued |

### tool (27)

| ID | Module | Area | Source |
|---|---|---|---|
| `ai-assistant` | AI Assistant | assistant, ai, needs-assets | [eightfour-dev/schwung-ai-assistant](https://github.com/eightfour-dev/schwung-ai-assistant) · queued |
| `ai-manual` | AI Manual | assistant, ai, needs-assets | [eightfour-dev/schwung-ai-manual](https://github.com/eightfour-dev/schwung-ai-manual) · queued |
| `samplerobot` | AutoSample | sampling-editing, needs-assets, needs-line-in | [charlesvestal/schwung-autosample](https://github.com/charlesvestal/schwung-autosample) · queued |
| `chord-finder` | Chord Finder | tuner-analysis, chord, needs-assets | [lukeco11/chord-finder-for-move](https://github.com/lukeco11/chord-finder-for-move) · queued |
| `chorddex` | ChordDex | tuner-analysis, chord | [dony01001/ChordDex](https://github.com/dony01001/ChordDex) · queued |
| `davebox-sa` | dAVEBOx SA | sequencer | [legsmechanical/dbxhost](https://github.com/legsmechanical/dbxhost) · queued |
| `dj` | DJ Deck | performance | [djhardrich/move-anything-dj](https://github.com/djhardrich/move-anything-dj) · queued |
| `dronage-tool` | Dronage Move | performance | [boorch/dronage-move-release](https://github.com/boorch/dronage-move-release) · queued |
| `drums-practice` | Drums Practice | tuner-analysis, drums | [graebe/schwung-drums-practice](https://github.com/graebe/schwung-drums-practice) · queued |
| `g-midi-player` | G.MIDI Player | sequencer, needs-assets | [gennaropalma/G.MIDI-player](https://github.com/gennaropalma/G.MIDI-player) · queued |
| `guitar-tuner` | Guitar Tuner | tuner-analysis, needs-line-in | [eightfour-dev/schwung-guitar-tuner](https://github.com/eightfour-dev/schwung-guitar-tuner) · queued |
| `live-chopper` | LiveChopper | sampling-editing, drums, sample-based | [iankamm/livechopper-schwung](https://github.com/iankamm/livechopper-schwung) · queued |
| `maze_seq` | Maze | sequencer, generative | [sd88me/schwung-maze](https://github.com/sd88me/schwung-maze) · queued |
| `melodee-move` | Melodee | sampling-editing, drums, sample-based | [keremimo/melodee-move](https://github.com/keremimo/melodee-move) · docs + Schwung host reviewed; moved upstream engine not reviewed |
| `move-mpc-control` | Move MPC Control | performance | [ryanmgilmore/move-mpc-control](https://github.com/ryanmgilmore/move-mpc-control) · queued |
| `moveremote` | Move Remote | performance | [Quixotic7/abletonmoveremote](https://github.com/Quixotic7/abletonmoveremote) · queued |
| `movy` | Movy | sequencer | [DimaDake/schwung-movy](https://github.com/DimaDake/schwung-movy) · queued |
| `oktonik` | OKTONIK | performance, chord, polyphonic | [skerryvibe/oktonik](https://github.com/skerryvibe/oktonik) · queued |
| `piano-practice` | Piano Practice | assistant, chord | [graebe/schwung-piano-practice](https://github.com/graebe/schwung-piano-practice) · queued |
| `remotefm1` | RemoteFM1 | performance | [Quixotic7/remoteFM14Move](https://github.com/Quixotic7/remoteFM14Move) · Move README/runtime design reviewed; catalog/device sweep remains |
| `seque` | Seque | sequencer, euclidean, generative, polyphonic | [fozziedogg/schwung-seque](https://github.com/fozziedogg/schwung-seque) · queued |
| `shmove` | SHMOVE | sequencer | [ClownBaby420/schwung-shmove](https://github.com/ClownBaby420/schwung-shmove) · queued |
| `stems` | Stems | sampling-editing, cpu-heavy | [charlesvestal/schwung-stems](https://github.com/charlesvestal/schwung-stems) · queued |
| `tb3po` | TB-3PO | sequencer, bass, generative | [charlesvestal/schwung-tb3po](https://github.com/charlesvestal/schwung-tb3po) · queued |
| `stretch` | Time Stretch | sampling-editing | [charlesvestal/schwung-stretch](https://github.com/charlesvestal/schwung-stretch) · queued |
| `tuner` | Tuner | tuner-analysis, needs-line-in | [CatsAreCool710/Move-Everything-Tuner](https://github.com/CatsAreCool710/Move-Everything-Tuner) · queued |
| `waveform-editor` | Wave Edit | sampling-editing | [charlesvestal/schwung-waveform-editor](https://github.com/charlesvestal/schwung-waveform-editor) · queued |

## Completion checklist

- [x] Compare Melodee Move, RemoteFM14Move's Tool / Schwung-module hosting, the RemoteFM1 firmware runtime and Fever Dream against Aftertime's current Move mapping, module/track architecture, remote UI, persistence and tests. See the scoped findings above; upstream Melodee source, the unavailable RemoteFM1 web guide, all Fever Dream files and physical acceptance are not claimed complete.
- [ ] Review the source and manual for each catalog entry above; record synthesis/effect primitives, signal path, parameter groups, modulation, Move mappings, resource use, licensing, state and import path.
- [ ] Review the Open MPC catalog and candidate repos by family, including samples/assets and their licenses; verify any mpc_engine() adapter against real eligible engines and realtime-safe behavior.
- [ ] Compare usable algorithms with Aftertime's current DSP and add the feature once in the shared engine where that serves multiple instruments.
- [ ] Build Aftertime's module browser / runner: one Schwung generator per instrument slot, MIDI FX before it, audio FX inserts/returns/master after it, in-module Move page maps, project-scoped state, and clean unload/replace behavior. Use RemoteFM14Move's Tool host as the direct reference. Choose and document whether Aftertime remains Overtake or is prototyped as a Tool; verify runtime ownership before implementation. Keep RemoteFM1 `.rfm1` firmware as a separate later adapter because its ABI differs from Schwung modules.
- [ ] Prototype the RemoteFM1 bridge with one permissively licensed `.rfm1` firmware: native Move execution, note/control mapping, eight-knob pages, firmware display/LED mapping, project state, signed catalog metadata and safe load/unload. Then test a second firmware with a different control/screen behavior before considering bulk catalog support.
- [ ] Test loaded modules on Move for sound, encoder/page mapping, display, CPU, state save/reload, track switching, and recovery from invalid/missing files.
- [ ] For visual imports, distinguish original code, third-party engines and authored presets; document licenses and offer low-flash/reduced-motion mode.

