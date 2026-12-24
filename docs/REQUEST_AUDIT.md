# AFTERTIME ORACLE request audit

This consolidates the recurring requests from the conversation into testable work areas. “Implemented in source” means the project contains the behavior; automated tests and a manifest check do not prove the physical controls work. v0.20.18 is installed at `/data/UserData/schwung/modules/overtake/aftertime-oracle` and Move was restarted. The scanned Overtake folder now has exactly one AFTERTIME ORACLE manifest; rollback copies are kept under `/data/UserData/schwung/module-backups/`, outside the module scan. This shell cannot operate the user's authenticated browser session or the Move's physical controls, so live GUI, audible and recording checks are still required.

## Addressed in the current source change

- [x] Resume the last saved project automatically. New Project is an explicit action.
- [x] Play and Record no longer create a blank project as a side effect.
- [x] If Play is pressed while the last project is still loading, queue transport until that load completes.
- [x] Shift + Record starts / stops Schwung’s host WAV sampler, saves the full Move output under `aftertime-oracle-recordings`, and lights Record red while recording.
- [x] Remove the separate pitch-only page; keep oscillator tuning with the oscillator controls.
- [x] Keep the control model organized as named sound sections with up to eight parameters per encoder bank.
- [x] Update the canonical manual so its project-start instructions match this workflow.
- [x] Add automated checks for step shortcut LEDs, Shift actions, no accidental project creation on Play / Record, and oscillator-bank layout.
- [x] Add a selectable PHYSICAL MODEL drum engine with six decaying resonators and membrane, stretched-skin, plate and struck-bar profiles; calibrate its output and check that physical-model hits leave peak headroom in the sweep.
- [x] Put TRAVEL at the top level of Stargate navigation and expose Flying, Driving, Riding, Underwater, Underground, Space, Lunar and Exploring directly. Selecting a mode activates its scene.
- [x] Keep MP4 video on the Stargate canvas track only, pass one selected audio stream, show a capture peak meter and apply a recording-only compressor without changing the live Move mix.
- [x] Add automated checks for travel mode activation and the MP4/stems track composition, peak-safety audio graph and save flow. These tests mock browser recording; they do not encode or play a real MP4.
- [x] Put the Environment / World Generator panel inside Stargate's page-switcher root so WORLD can mount and show its controls; add a regression check for panel ownership and initial page visibility.
- [x] Show the exact module build number on the Move startup screen by injecting the version from `module.json` during packaging; finish the logo animation with a short pixel ember, smoke and drip dissolve.
- [x] Keep the wavetable drum engine, per-pad table selectors, scan selector, DRUM WAVES page and DRUM FOLD page in the current build. Factory kits can choose these voices; the Wavetable engine is an explicit selection and is not the default for every kit.
- [x] Expose all 43 global Stargate shader effects (including burn dissolve, film damage, glow, rays, camera shake, stop motion, motion trails and vignette), and add an audio-reactive Psychedelic Overdrive composite with its own preset.

## Still requires physical Move verification

- [ ] Confirm Shift illuminates the actual Move step-button legends and that each intended shortcut is reachable without taking over ordinary host functions.
- [ ] Confirm Shift + Setup / Workflow / Tempo / Metronome / Groove / Key & Scale / Repeat behave as expected in Overtake. Host Wi-Fi and firmware settings remain in Schwung or stock Move.
- [ ] Confirm jog rotation and click, Shift + jog, Back, held Loop, held step, track buttons and Sample all land on the expected pages and actions.
- [ ] Confirm Play starts the restored sequence immediately; Record, live pad input, quantization-off, step LEDs, automation record and delete behave correctly on-device.
- [ ] Confirm Shift + Record starts and stops the host sampler on the installed Schwung version and leaves the resulting WAV in the recordings directory.
- [ ] Confirm the jog/encoder mappings feel like Move’s device-bank navigation, and a drum pad jumps to that voice’s controls without needless page traversal.
- [ ] Confirm the master Volume touch/turn does not leave Overtake or power down Move. The Shift + Volume-touch + jog-click escape chord is host-owned and must remain intentional.
- [ ] Confirm master and per-track meters, peak hold, track gain, mute / solo, audio returns and actual output routing with sound running.
- [ ] Confirm saved-project restore and queued Play with a real project on the device, then check explicit New Project and Load Last.
- [ ] Listen to drum and synth presets on Move at matched loudness. Code sweeps can check signal level and stability but cannot establish that a kit sounds musical, punchy or sufficiently varied.

## Requested areas that remain incomplete or need a defined acceptance test

### Move workflow and control surface

- [ ] Reproduce more of stock Move’s Set / Session / Note / device-chain behavior, including clip slots, multi-bar clips, clip launch and retrospective Capture MIDI. Oracle currently owns a simpler sequencer and does not provide all native Move modes.
- [ ] Expand sequencing beyond the current 16-step storage limit while preserving per-track loop lengths, trig length, probability, conditions, ratchets, unquantized recording and parameter locks.
- [ ] Verify all Shift combinations against the exact current Move / Schwung host behavior. An Overtake cannot replace host-owned settings or redraw hardware legends; shortcut LEDs and key routing depend on the installed host ABI.
- [ ] Make undo / redo cover every edit class consistently, including presets, samples, automation, visual clips and project operations.
- [ ] Confirm the project browser, preset audition and kit/sound swap flow is as predictable as Move: browse silently, tap pads to audition, click the wheel to load, and keep drum roles organized by category.
- [ ] Finish listening through the user's Ableton, Native Instruments, SoundIron and Moongriffin libraries. The T7 Music inventory and a stratified sample / Ableton-rack study exist, but this is not a complete listening audit of every library preset. The separate T7 video and image folders have not all been visually reviewed frame by frame; only selected assets and folder groups informed current visuals.

### Synth, drums, sampler and effects

- [ ] Improve and audition the sound engines against the requested tonal spectral / wavetable synth and varied, non-tonal percussion character. Current engines are original procedural approximations; no code-only test can guarantee the requested sound.
- [ ] The wavetable and fold controls exist, but the user still reports drums as unusable. Tune and listen to complete kits for transient/body/tail and distinct voice roles; passing the automated energy/fold sweeps is not sound-quality approval.
- [ ] Verify wavetable, folding, spectral drawing / image-to-spectrum, oscillator shapes and waveform modulation on Move, including the optional semitone mode and default fifth / octave intervals.
- [ ] Validate all modulation sources and destinations, including LFO and envelope targets, drum sidechain routes, master effects and visual targets.
- [ ] Verify the two drum engines, distinct kits, per-pad sound browsing, sample rack, transient chopping, BPM slicing, resampling and per-track insert stacks end-to-end on hardware.
- [ ] Compare the available mix, EQ, filter, compressor, limiter and sends with the requested Move-style gain staging; measure true-peak safety and export loudness on supported browsers.
- [ ] Test importing samples from the Move library and determine which Schwung sample / resample APIs are available in the installed host. Browser file selection alone does not prove a file has been installed on Move.
- [ ] Decide which requested borrowed Schwung generators, MIDI FX and audio FX can be hosted by the Overtake. External VST3 plugins cannot run inside Move’s Schwung module ABI; compatible modules require an explicit host routing / integration API.
- [ ] Define the behavior for stock Move sounds when Oracle opens: either keep Oracle as the exclusive instrument mix or provide a deliberate, level-controlled passthrough route into its FX/visualizer. Do not let stock Move and Oracle layers play unexpectedly together.

### Stargate and Remote Studio

- [ ] Review the full Remote Studio at desktop, phone and tablet sizes after the latest changes. Check that Stargate remains visible while section tabs switch controls, that the layout uses space well, and that resize / pop-out / fullscreen work in the actual Schwung webview.
- [ ] Verify all visual parameters, touch gestures, visual clip automation, follow actions, global randomization, palette cycling, layer transforms, title / signage, still capture and visual-only 16:9 recording.
- [ ] Record and play back a real MP4 containing only the Stargate picture plus the selected Move audio source. Verify synchronization, no cursor in the image, audio level, browser download and separate audio/video ZIP export.
- [ ] Verify INFO hover behavior and idle-closing menus with mouse, touch and pencil. The old Find Synth Parameter control and Cockpit Skins selector were requested for removal and should stay absent.
- [ ] Confirm camera behavior is either removed or clearly available only in secure browser contexts; webcam capture is not supported from every `http://move.local` context.
- [ ] Recheck color palettes, touch-expression variety, procedural scene art direction and rendering performance. Procedural art is not photorealistic terrain.
- [ ] Add or verify art-history direction controls (for example impressionist, abstract and other visual treatments) separately from named artist imitation; retain original rendered assets and manageable GPU load.

### Travel, maps, history and external media

- [ ] Define the supported real-world map provider, coordinate search, terrain resolution and licensing path. High-resolution Google Earth 3D cannot simply be embedded as a downloadable/offline canvas without using its licensed API; MapTiler needs a user API key. Current planetary, underwater and underground scenes are procedural.
- [ ] Make location selection visibly change the active terrestrial ecosystem and camera path. Verify satellite / terrain tile loading and fallback behavior.
- [ ] Rework Time Travel around visual media (images and video) instead of text results. Wayback Machine snapshots can be searched, but it does not guarantee a clean, relevant image/video for every location and date.
- [ ] Validate the file player, local video layers and audio-to-sampler flow. YouTube iframe pixels/audio are cross-origin and provider-controlled, so they cannot be reliably read, processed or sampled as if they were a local file.
- [ ] Decide whether ambient location audio can use an authorized provider; do not assume map tiles include reusable live environmental sound.

### Comparison against shared references

- Ableton Move: the current work follows the one-bar / 16-step start, selected-track focus, Shift shortcut row, tempo, metronome, groove, key/scale, full velocity, repeat/arp, and jog/encoder pages. The module is still not a full implementation of Move's Set, Session and Note modes or retrospective Capture MIDI; this remains a known gap.
- Schwung docs/API: Overtake controls and separate button LEDs use Schwung's module input/LED route. The unit test checks that Oracle emits the expected step legend LED calls. Only a live Overtake can prove that the host's physical lower legends stay lit across its redraws. Volume CC remains host-owned; Oracle declares `claims_master_knob: false`.
- Machinemodule and DR32: the reference workflow is one pad per voice and immediate page focus follows the last played pad. Oracle has corresponding pad focus and per-pad pages, but the original Machinedrum DSP is not embedded; its engines are original procedural designs, including the physical-model bank.
- Schwung Breakbeat / Fever Dream / Ableton Sampler: the project has an 88-pad rack, transient and BPM slicing, manual marker editing, pad mapping and a break lab. The break lab is an offline render-and-transfer tool, not a live eight-slice randomizer. Sample import and playback still require device checks.
- TinyVisuals / RemoteFM1: Remote Studio has named pages, a pinned Stargate panel, resize/fullscreen/pop-out options, touch mapping, file deck and browser embeds. A provider iframe such as YouTube cannot be sampled or composited into the canvas because its pixels/audio are cross-origin; local media is the full-effect path. Popup behavior depends on the host webview allowing a new top-level window.
- Audio references (CyDrums, Machinedrum, Sophie/Forge, SP-ETC/Esspee, AKWF and the user's sample libraries) inform the original spectral/wavetable/folding, physical-model, transient, saturation and per-voice designs. Proprietary or third-party DSP is not copied. DSP sweeps measure headroom and signal difference, not whether a preset sounds good to the user.

### Release and related projects

- [x] Build v0.20.16 for AArch64, pass the full automated suite, install it to Move over SSH, restart Move, then verify the remote manifest is `0.20.16` and the deployed DSP SHA-256 matches the build.
- [x] Build v0.20.17 for AArch64, pass the full automated suite, install it to Move over SSH, restart Move, then verify the startup build label, remote manifest and deployed DSP SHA-256.
- [x] Install v0.20.18 with the expanded Stargate effects on Move and verify the device manifest and UI asset versions.
- [x] Remove the stale `aftertime-oracle.previous` copy from the scanned Overtake folder, reinstall v0.20.18 once, restart Move and verify one matching manifest remains. Preserve rollback copies outside the scanned module folder.
- [ ] Open AFTERTIME ORACLE from the restarted Move Overtake menu and verify the actual Move display, physical controls, remote UI and capture flow. The Manager endpoint redirects this shell to sign-in; no browser-session UI automation is available here.
- [ ] Publish the updated manual and package to GitHub Pages. A local file update is not a GitHub Pages deployment.
- [ ] Review package contents and credits, check supported Schwung ABI conventions, and create a review branch / pull request for Charles only after the user has reviewed the actual installed build. No PR has been submitted.
- [ ] The sibling projects Moon DS800, DubStarMoonicon, MooniVibe and Gematria have not received Remote Studio work in this repository.
- [ ] Browser-only and VST versions were explicitly parked by the user; do not start them as part of this Move release.

## Current conclusion

The full automated suite passes for v0.20.18. It includes DSP sweeps across 10 drum engines and four roles, ladder/noise checks, mastering/routing/return tests, sequencer/workflow/morph tests, sample/BPM chop tests, Travel renderer/activation tests, the Stargate WORLD panel regression, startup-version injection and dissolve checks, a 43-mode Stargate FX selector / preset check, Shift LED call tests, and a mocked canvas-only MP4/stems capture test. The AArch64 build is installed on Move, Move has restarted, the device manifest and startup UI report `0.20.18`, and the deployed DSP hash matches the built artifact (`c0dbb002811302e25b99fda62d6aa052541d069bb685e6d6c900fcfd7a3ceb6e`). The mock capture test does not prove real browser codec output, final file playback, level balance, or audio synchronization. The actual Stargate browser page has not been visually checked from this shell (the Manager UI returned 401 without its browser session). Physical Shift legends, mixer meters, screen layout and sound quality still need live Overtake verification. GitHub Pages has not been published, and no review PR has been submitted.
