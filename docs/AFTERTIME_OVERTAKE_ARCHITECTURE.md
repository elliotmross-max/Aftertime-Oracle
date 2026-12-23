# AFTERTIME ORACLE Overtake Architecture

**Product:** AFTERTIME ORACLE — tactile Ableton Move performance module plus browser Remote Studio
**Platform:** Schwung for Ableton Move
**Status:** Local v0.5.0 dual-lane synth/drum implementation; ARM64 package builds, Move/UI validation pending

## Product boundary

AFTERTIME ORACLE is the Overtake module. It turns Move's encoders, pads, step buttons, display, transport, and LEDs into a focused audiovisual performance controller. The Remote Studio is the browser companion: a larger canvas for images, visual composition, camera input where supported, scenes, mappings, and recording/export.

PHANTOM MATRIX is a different project and instrument. It remains a distinct sound generator with its own musical and technical identity. It may be one instrument a performer controls through a shared workflow, but it is not the AFTERTIME engine, a subsystem, or a reason to merge product repositories.

The local Moveforge checkout is development infrastructure containing multiple modules. Its presence does not define AFTERTIME's product boundary.

## Control conventions and first-use flow

The control map follows Move conventions so a musician can start without learning a new pad grammar: the 4×8 pad grid is chromatic left-to-right by semitone and rises by a perfect fourth per row; press pads then a step to enter a note or chord, or hold a step and press pads to edit its chord. Up/Down transposes the pad range by octave. No scale snapping is active. Play toggles transport, Rec arms parameter locks, and Left/Right pages through clearly named instrument banks. Shift plus a step is the direct page jump.

The browser keeps the same pad and step order, makes the current lane and note names visible, and says what to do next when a chord is staged. The knob pages show their parameter names in the same order as the eight hardware encoders. This borrows RemoteFM1's useful rule that a control surface must label every physical control for the currently running instrument, while keeping AFTERTIME's own audio and visual mappings.

Schwung Overtake modules own the display and input surface, so this implementation uses progressive LED writes capped at eight per tick, stable page/state labels, and direct encoder assignments. The pad LEDs show selected notes, the step LEDs show lane activity, and the active playhead is shown during playback. The compact display prioritizes page, selected step/chord, and the current action. These choices follow Schwung's Overtake API and the module examples' explicit pad maps and status labels.

## Runtime shape

```text
Move hardware (encoders, pads, steps, display, transport, LEDs)
                         |
                         v
AFTERTIME Overtake JavaScript running in Schwung Shadow UI
                         |
               documented Schwung APIs
                         |
                         v
Schwung Manager Tool tab <----> Remote Studio page (`web_ui.html`)
                                  canvas and visual engine
                                  image library / camera input
                                  AFTERIMAGE temporal visuals
                                  scenes, mappings, capture/export
```

Schwung documentation describes Overtake tools as full-screen Shadow UI modules. The module should use the host's documented lifecycle and APIs, such as module initialization, tick/input callbacks, focus/slot operations, and parameter or MIDI routing where needed. Escape behavior remains with the host. Do not invent another device transport when the host already provides a supported operation.

The inspected local Schwung checkout (`v1.7.3-9-g586aebd4`) supports browser Remote UI for Overtake tools in its Manager Tool tab, auto-discovered from module `web_ui.html`. Confirm compatibility with the installed Move version before relying on this path.

## Move performance surface

The current module uses seven pages: PLAY, SEQ, SYNTH A, SYNTH B, VISUAL, SCOPE, and DRUMS. Left/Right move between pages; Shift plus Step 1–7 jumps directly. Each page has an explicit eight-encoder bank, labelled on the OLED. Up/Down shifts the chromatic keyboard octave. Play starts/stops both sequence lanes; Rec arms parameter-lock recording. Pads play the synth on PLAY, enter/edit notes on SEQ, or select/audition the four synthesized drum voices on DRUMS. Step LEDs represent sequence state; pad LEDs identify selected/staged notes. LED writes are spread over ticks to respect the host's output budget.

The page set is intentionally task-shaped: get sound immediately on PLAY; sequence notes and drums in SEQ; edit synthesis on SYNTH A/B; shape the visual field on VISUAL; inspect oscillators on SCOPE; perform percussion on DRUMS. Image import, camera setup, and high-detail visualization remain browser tasks.

## Remote Studio

The v0.5.0 work adds a 32-pad chromatic performance keyboard, independent oscillator shapes, level/ADSR/filter/vibrato/fifth controls, and two independently sized sequencer lanes on a shared clock. The synth lane supports up to eight notes per step and Move-style chord editing. The synth lane has note steps and locks for every mapped synth/visual parameter. The new synthesized drum lane has kick, snare, hat, and tom voices, five sound controls, independent trigger masks/length, and per-step locks. The Move UI has a direct DRUMS page; Remote Studio has lane selectors, track focus, lane length, locks, browser skins, a local shell background, and canvas gestures that map XY position into field, synth, or drum controls. The four-trace OLED scope and 1920×1080 canvas remain. The ARM64 cross-build has passed; hardware behavior still needs a Move reload and listening session.

The next instrument direction is a synthesized percussion engine. Use the interaction pattern of [schwung-breakbeat](https://github.com/mestela/schwung-breakbeat)—clocked triggers, pattern variation, per-step editing, live status, and a focused performance UI—without its WAV slicing or sample-loading engine. Generate kick, snare, hats, and tom/percussion voices directly with pitch envelopes, noise, resonators, filters, and decay controls. Give synth and percussion lanes their own pattern lengths and lock maps, but a shared transport/clock. A restrained probability, fill, retrigger, and accent layer can make the grooves generative while keeping every step editable.

[schwung-machinemodule](https://github.com/sd88me/schwung-machinemodule) is a useful Move interaction reference: 16 pads select drum tracks, the UI follows the last manually hit pad, and pages group machine, amp/filter, mix, modulation, and effects. Its engine emulates the Machinedrum in a separate process and requires user-supplied firmware; neither its emulation nor its proprietary firmware belongs in AFTERTIME. For AFTERTIME, adopt the pad-following focus and concise named pages, with original synthesized voices and visual mappings. To match Move's four-instrument workflow, the long-term packaging should offer an AFTERTIME synth sound generator and a synthesized drum sound generator as separate track-slot choices, while the Overtake/Remote Studio surface handles visual performance and shared audiovisual capture. Whether one Overtake instance can directly edit all four slots needs confirmation against the installed Schwung slot-control API.

The browser surface is intended to grow into spectral scanning, image-derived timbre, visual memory/time effects, scene and preset management, mappings, and audiovisual capture/export. It should present real module state and make control authority clear when Move and browser are both active.

### Music, spectrum, and image mapping

Treat sound and image as one performance system. A practical mapping graph is:

```text
Move MIDI notes / velocity / timing + oscillator state + supported audio analysis
                           |
                           v
              feature and harmony descriptors
                           |
             mappings, scenes, modulation lanes
                           |
                           v
      hue / brightness / movement / shape / image FX
                           |
                           v
           source image + trails + scope overlays
```

The current prototype extracts pitch class, a basic open/fifth/minor/major/cluster label, voice count, and velocity from incoming MIDI. It sends a compact set of oscillator samples to the browser. An Overtake instrument does not receive the mixed audio output from other modules. Schwung's audio-FX API does receive an in-place stereo audio buffer, and Schwung has master-FX slots. A companion AFTERTIME analysis FX can therefore measure the master mix (or a selected track's insert) and publish bounded envelope/band-energy snapshots for Remote Studio. Keep the analyzer's audio callback lightweight and fixed-cost; send compact data through the existing parameter/remote-state path. This is the cleanest path to visuals reacting to percussion and effect tails without coupling each synth to the full mix. Live master analysis is not yet implemented.

### Reference projects studied

- [modV](https://github.com/vcync/modV) is a JavaScript/Electron visual environment. Its application sets up audio and video devices, uses Meyda plus Web Audio analyser data for spectral/time features, transfers camera frames with `ImageCapture`, and sends work to an OffscreenCanvas worker. Its worker loop resolves linked feature/state inputs and composes enabled modules in ordered groups with alpha and pipeline buffers. The useful lesson is an inspectable signal-to-mapping-to-render graph and a worker-based visual pipeline. The Manager page on plain `http://move.local` is not a secure browser context, so its camera capture path is currently blocked there.
- [Modul8_Modules](https://github.com/LeipeLeon/Modul8_Modules) is a catalog of `.m8m` patch modules spanning layer, global, master, DMX, MIDI, and OSC roles. The names include motion path, shake, scratch/time/random-frame playback, perspective transform, chromakey, BPM/LFO routers, quick FX, and clip control. The `.m8m` files are serialized plist-like containers with encoded payloads, so their underlying scripts are not plainly readable from the repository view. Their useful lesson is composable, scoped operators and performance routing; the repository is an example catalog, not an AFTERTIME dependency.
- [GCS Spectral Synthesizer](https://gulfcoastsynthesis.com/spectral-synth.html) and its [architecture deep dive](https://gulfcoastsynthesis.com/deep-dive.html) describe hand-drawn additive partials, spectrally shaped noise, image/audio resynthesis, harmonic modes, generated patterns, and analog-style motion. The deep dive adds useful interaction ideas: a 32-partial bi-polar mixer (add/remove harmonics), independent tonal/noise layers, retrigger modes, tempo-aware modulation, and a scan/animation speed tied to modulation. For AFTERTIME, these suggest a later image-to-timbre instrument mode: map a reduced image brightness profile to a small partial bank, keep tonal and noisy components separately controllable, and send a compact parameter set to Move. This transport and DSP path does not exist yet. The desktop VST/AU/AAX plugin cannot run on Move; its local VST bundle was inspected for metadata and exposed strings only, not executed or incorporated.
- The [Knifonium manual](https://files.plugin-alliance.com/products/knif_audio_knifonium/knif_audio_knifonium_manual.pdf) describes a contrasting subtractive instrument: two oscillators, sync/FM, noise and ring modulation, a 4-pole ladder filter, envelopes, LFO routing, and modeled per-voice variation. The useful AFTERTIME lesson is to expose a few understandable signal sources and modulation destinations, with stable per-voice character, rather than accumulating disconnected effects. Treat it as an interaction and synthesis reference only; do not reproduce its circuit model, preset content, or branded design. Its chromatic and fine-tuning controls are not a musical template for PHANTOM MATRIX, whose octave/fifth pitch rule remains separate.
- Moog Animoog/Animoog Z's XY timbre field is a useful performance reference: arrange evolving timbres in a two-dimensional space, let a voice move through that space under a path/orbit or modulation source, and make the movement legible as a trail. AFTERTIME could use its own XY **Visual/Timbre Field** in Remote Studio, with the Move's pads selecting or nudging a path and encoders adjusting orbit, scan speed, and persistence. Cells can hold waveform frames or paired visual treatments; position can crossfade neighboring frames while each note's path leaves a colored trace. Start with a small grid and deterministic interpolation rather than copying Animoog's interface, timbres, or proprietary assets.
- [Adventure Kid Waveforms (AKWF)](https://www.adventurekid.se/akrt/waveforms/adventure-kid-waveforms/) is a large set of single-cycle waves dedicated to the public domain to the extent possible under law (CC0). It may provide a practical source for a curated, documented wavetable bank, subject to checking the exact upstream files and retaining provenance. Do not bundle the entire collection blindly: select a small set, normalize and band-limit it for Move CPU, and define interpolation/morphing rules. These waves could populate a timbre field and also drive the existing scope visual, so the waveform drawn on screen corresponds to the audible oscillator. Keep waveform selection independent of PHANTOM MATRIX's separate pitch-design rules.
- [RemoteFM1](https://github.com/Quixotic7/RemoteFM1) is a host-and-panel system, not a way for an Overtake module to load arbitrary M-VAVE firmware. Its host runs compatible FM-1 firmware builds and maps the hardware controls/display to the host. The demonstrated FM-1 Player can run firmware instances and route their tracks through Schwung's Mixer/FX panel. Adapt the clear device/screen views, named control banks, module-style focus, per-firmware visual identity, and user-customizable shell. Keep external FM-1 and Schwung sound generators/effects in Schwung's existing slots and FX returns; the Overtake remote API exposes the active Overtake DSP parameters, not a slot browser or loader. A future analysis FX or host-supported audio telemetry bridge is required before their audio/effect tails can drive STARGATE.
- Fever Dream is a standalone-tool benchmark for lane-oriented sequencing, pattern variations, focused source selection, and clear performance transport. The current AFTERTIME implementation adapts the lane/clock pattern with an internal synth lane and a separately sized synthesized drum lane; it does not copy Fever Dream source, assets, or firmware, and it does not claim Fever Dream's standalone runtime or external slot-routing behavior.
- [TinyKaraoke](https://github.com/fleshinachair/tinykaraoke) provides a useful Remote UI workflow reference. Its README documents browser import/drop for song files, and its actual `module.json` declares a persistent `songs` asset directory plus accepted extensions. The browser remote puts import, library/search, queue, transport, lyrics, meters, and controls in one synchronized workspace. For AFTERTIME, use the same user-facing pattern for image/preset import and a persistent browser-visible library, but define our own file API and lifecycle: the present image upload only creates a browser-session object URL and the Overtake state channel is for small parameter snapshots, not image bytes. TinyKaraoke is GPL-3.0-only; this review draws design lessons and does not copy its code or assets.

For AFTERTIME, preserve an editable effects graph: harmony and feature inputs should feed named mappings, which drive explicit image operators such as warp, trails, color, blend, and scope. Keep user-facing controls meaningful instead of hiding arbitrary mappings behind a single opaque effect.

### Effect tails as visual memory

Time-based audio effects should have a visual counterpart. Echo can emit repeated, delayed wave contours or image silhouettes; reverb can spread a form into a diffuse field of smoke, particles, or spectral color that gradually loses brightness and detail. The visual decay should follow the audible wet tail and decay time, so the image remembers the sound after the note ends. Feedback can add successive layers or increase persistence, while damping/filtering can darken and soften later visual repetitions. Keep a deliberate control for visual intensity so long audio tails do not automatically overwhelm the canvas.

Prefer driving this from effect state when AFTERTIME owns the delay/reverb: expose a compact wet-energy envelope, delay tap timing/levels, and decay/damping values alongside the audio output. That gives the renderer stable, low-cost events and avoids pretending the values are an audio FFT. For external audio or third-party effects, derive the tail from supported audio analysis instead; this requires an audio source/bridge and synchronization. The current prototype has neither an audio time-effect engine nor this tail telemetry, so this is a planned mapping layer, not a current feature.

Full audio-reactive graphics and spectral analysis require a supported audio source. The module now exposes MIDI and oscillator state, but this is not a substitute for a live audio FFT. Browser camera access on the current plain HTTP Manager URL is blocked by browser secure-context rules; image import works. The intended recording output is a 16:9 1920×1080 MP4 combining Move audio and the Remote Studio canvas on one timeline. Current Schwung remote API usage in this module exposes parameters/state but no audio stream or recording/muxing API. A practical interim capture workflow is OBS with the Remote UI's canvas-only capture view as a browser source plus Move audio from its USB audio connection; the 128×64 mirror can be an optional inset, not the main visual. Native export still needs a supported audio capture path, clock alignment, browser/host H.264 and AAC muxing support, and an offline fallback if the browser cannot encode MP4.

AFTERIMAGE in the current product vision is a visual-memory system: image persistence, temporal trails, decay, transformation, and time-based composition. The existing `AFTERIMAGE_FEATURE_SPEC.md` describes an earlier audio spectral-memory effect and is preserved as historical material pending a deliberate product decision.

## Fever Dream lessons

The supplied Fever Dream beta-27 archive is a useful benchmark for Move interaction depth, state handling, and a browser/host relationship. Its own manifest calls it a standalone tool, not an Overtake module; the README describes replacing Move's software. It therefore demonstrates what one developer achieved in a broader standalone product, not the exact runtime boundary AFTERTIME must fit.

Useful patterns to study:

- One state model with an authoritative engine and browser/device views that mirror commands and revisions.
- A coherent Move input grammar and immediate visual feedback.
- Shared core behavior across browser and device builds where that genuinely fits the product.
- A browser editor for workflows that exceed the Move display.

Treat the archive as inspiration only. Do not copy source, presets, samples, or visual assets into AFTERTIME; respect the archive's separate source and content license terms.

## Implementation sequence

1. Build v0.5.0 and reload it on Move. Confirm chromatic pad mapping, pad-first and held-step note entry, octave changes, independent lane lengths, parameter locks, OLED scope, and browser synchronization.
2. Refine user-controlled harmony, velocity, rhythm, modulation, spectrum, and image mappings.
3. Resolve secure camera access and supported live audio acquisition before promising camera and spectral features.
4. Add persistence and audiovisual capture/export after the performance loop proves reliable.
5. Keep PHANTOM MATRIX development, validation, and release planning independent.
