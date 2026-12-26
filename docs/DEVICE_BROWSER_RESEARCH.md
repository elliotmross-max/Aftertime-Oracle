# Device browser and two-view workflow

The expanded studio-gear taxonomy, source-grounded naming rules and current insert naming audit are in [`STUDIO_GEAR_TAXONOMY.md`](STUDIO_GEAR_TAXONOMY.md). It distinguishes instrument families, MIDI FX, audio FX and channel strips, then maps researched console/EQ/compressor/amp/mic/echo/reverb families to original Oracle names.

## Product structure

The Remote Studio has two main ways to work with the same four tracks:

- **Session** is the quick performance surface. It selects, mutes, plays and opens the current track lanes, with Audio In, Sampler and File Deck nearby.
- **Arrangement** is the detailed note and step editor for those same track patterns.
- **Sound** contains instruments, MIDI processing, module controls, morphing, Patch Bay and Scope.
- **Mix** contains track routing and master processing. **Stargate** is the visual instrument and has its own synchronized capture controls.

The Session surface in the current engine is a four-track live view, not yet Ableton Live's multi-scene clip matrix. The Arrangement surface edits the existing per-track patterns; it is not yet a long-form timeline with multiple clips per track. Keeping this distinction visible prevents the UI and manual from implying clip-slot behavior that the engine does not have.

Audio In is a source and routing page. Sampler and Looper are destinations. Break slicing belongs inside Sampler. Input selection itself remains on Move's supported hardware input controls; the Remote Studio routes the selected source into a supported sampler or loop destination.

## Browser model

Use a single device browser grouped by role, then load devices into the track or effect position that they support:

1. **Instruments:** synth, drum engine, sampler. A track holds one instrument at a time. Changing it should preserve the track's notes and independent insert chain where the current engine permits.
2. **MIDI FX:** note-rate and note-shape processors before the instrument: arpeggiator, scale/chord, velocity, groove/quantize, ratchet and probability. Show the order in a chain and retain per-track settings.
3. **Audio FX:** track inserts, per-pad inserts where supported, returns and master. Show the selected destination and processing order; avoid presenting a return effect as an instrument.

The browser should search names and sound roles, filter by category, and support pad audition. Move’s stock preset browser uses the jog wheel to browse and automatically load the highlighted preset, so pads or clips can immediately audition it; Back can return up the browser, and sample browsing identifies the pad being replaced. Oracle deliberately keeps the requested two-stage flow instead: the jog changes a highlighted kit and an isolated preview instance, Jog Click commits it, and Back cancels without touching the loaded kit. The regular Move pad map is reused for the 16 drum voices, so the other 16 pads do not double-trigger the first set. The Move UI regression test now covers double-tap entry, silent jog commit state, kit audition mapping, load and cancel. Each device exposes the same Move-shaped eight-encoder pages, with the jog choosing a parameter section and a click opening deeper controls.

The instrument browser treats **Sampler** as a track instrument, with **Break Slicer** inside its rack workflow. **Audio In** is a source page that routes the selected Move hardware input to the sampler rack or loop buffer. Move’s own tracks can each be a Drum Kit, Sampler or synth, and its sample workflow can record from the built-in mic, stereo line input or internal resampling. Its melodic sampler is also distinct from its drum pads. Oracle currently supports one-shot sample voices in an 88-pad rack, transient/beat/manual slicing and pad-level processing; it does not yet provide a sustained polyphonic sample instrument or a separate first-class audio track. Keep those limits visible in controls and documentation.

## Research patterns to translate into original designs

GreasyCratez's public catalog demonstrates several useful design families: modeled physical instruments; FM and wavetable engines; drawing, spectral, granular and sample-morph instruments; circuit-inspired drive; time and buffer effects; resonators; stereo modulation; and multi-effect chains. Examples include a six-layer drum synth with per-voice filters and transient shaping, an additive four-corner spectral morph, a four-wavetable vector instrument, a granular looper with freeze, and a compressor with several circuit behaviors. The transferable lesson is to make each device's identity clear in its sound source and top-level macro controls, then keep deeper controls in named pages. Do not reproduce their source, assets, names, presets or distinctive UI.

For Aftertime Oracle, the useful families are:

| Browser group | Original device families to prioritize | Main Move pages |
| --- | --- | --- |
| Synth | spectral/additive, wavetable/vector, FM, subtractive ladder, physical/modal, granular sample, tape/sample texture | Home, Oscillators, Filter, Envelopes, Modulation, Spectral/Wave, FX |
| Drum | distinct role-based voices, FM, wavetable/fold, modal/physical, sample rack | Kit, Voice, Exciter, Tone, Envelope, Fold/Crush, Pad FX, Bus |
| MIDI FX | arp, chord/scale, note repeat, velocity, groove/quantize, ratchet/probability | Mode, Rate, Pitch, Gate, Timing, Humanize, Routing |
| Audio FX | filter, dynamics, drive, modulation, delay, reverb, looper/granular, multi | Main, Tone, Motion, Time, Feedback, Mix, Modulation, Safety |

These names are a design roadmap, not a claim that all those engines or devices are implemented. The MIDI FX page currently surfaces the existing arpeggiator, scale, velocity, swing and quantization controls. A reorderable multi-device MIDI FX chain still requires engine support.

### GreasyCratez catalog patterns

The index has a mismatch between its headline count and its itemized entries, so this is a feature-family survey rather than a claim that each repository was built or benchmarked in Oracle. Useful examples from the itemized set:

- **Sound-source identities:** *Breathz* separates exciter from resonator; *Grandz*, *Malletz* and *Clavz* organize physical-model instruments around recognisable source families; *Vectorz*, *Wavez* and *Morphz* emphasize playable wavetable or spectral movement. This supports named engines with coherent preset families instead of a generic oscillator plus labels that promise a physical model the DSP does not deliver.
- **Percussion:** *GreasyDrumz* describes six distinct kit parts, per-voice filters and transient shapers, and kit/voice/mix/sequence organization. For Oracle, the transferable direction is each pad gets a distinct synthesis role plus its own envelope, tone and processing pages; avoid making a row of nearly identical voices by transposing one model.
- **MIDI FX:** *Tralalaz* is a scale-aware pitch-step arpeggiator and *Octavez* is a polyphonic octave/harmony generator. Their role belongs before the instrument and the browser should label them as MIDI processors, separate from sound-generating instruments and audio effects. These are references for original implementations, not devices currently available as a chain in Oracle.
- **Audio FX:** *Minicosm* makes the capture buffer, effect, modulation, reverb, filter and looper order legible; *Quad Dreamz* presents concurrent effect modules and configurations; *Prismz* combines modular routing, gesture recording, capture and global controls. Oracle can adopt a clear signal-flow diagram and page structure, while keeping its own DSP and naming.
- **Playable controls:** the repositories commonly separate performance controls, deeper parameter pages and secondary functions. On Move this maps naturally to page-one macros, jog-selected sections, and Shift encoder/button actions; in the browser it maps to a compact category picker and foldable detail panels.

### Browser taxonomy

The first browser implementation should list only devices the Oracle engine can actually load. Filter the instrument slot to Synth / Drum Engine / Sampler, the pre-instrument slot to MIDI FX, and insert/send/master slots to Audio FX. Put external Schwung compatibility in a separate “Host Modules” category only when the host can really route or load that module. Use type and role metadata for search (kick, snare, tonal percussion, bass, physical model, granular, modulation, dynamics), and make a selection load an internal device or preset only when its DSP and saved state are supported. A visual catalogue card cannot imply a DSP module is already integrated.

## Session / Arrangement implementation boundary

Fever Dream is a relevant interaction reference because it describes a Move-oriented groovebox with both Session and step sequencing, while explicitly distinguishing running features from temporary devices in its current phase documentation. Ableton Live Extensions are a different kind of integration: they can inspect and transform Live Set structure, tracks, clips and MIDI, but are not an embedded synthesizer/effects runtime for this Schwung module. Aftertime Oracle should borrow the familiar division of performance view, arrangement/editing view and device browser without claiming to host Live Extensions.

The Ziforge LiveAPI tools repository is a Remote Script for controlling a running Ableton Live session. Its coverage of scenes, clips, device browsing, MIDI notes, routing, automation and follow actions is a useful checklist for terminology and interaction expectations. It is not a plug-in API that can be called by this standalone Schwung tool. The current source inventory and the user-provided Move reference manual remain the hardware-control references; the Move surface should stay centered on its four tracks, 8 encoders, jog, pads and step row.

The GreasyCratez index is a catalog-level survey, not a source-code or license review of every linked repository. The index's headline counts do not consistently match the much longer itemized list, so this plan avoids relying on a total. A future port or reuse must check each repository's own license and dependencies. The proposed devices above are independent designs built from generic synthesis and DSP ideas.

Next engine work for true clip-oriented views:

- Add a versioned set of pattern/clip slots per track and scene launch state.
- Give Session a scene grid with quantized launch/stop and clear current/queued indicators.
- Give Arrangement a multi-track timeline referencing the same clips and shared devices.
- Preserve existing note, lane-length, parameter-lock and visual-clip data during project migration.
- Test launch timing, stop behavior, per-track lengths and project save/load before describing it as a full Session/Arrangement system.

## Sources reviewed

- GreasyCratez plugin index: <https://greasy.wtf/cratez>
- GreasyCratez source organization: <https://github.com/GreasyCratez>
- Fever Dream architecture and current scope: <https://github.com/Quixotic7/feverdream>
- Ableton Live API tools and stated coverage: <https://github.com/Ziforge/ableton-liveapi-tools>
- Ableton Move Manual, including browsing/swapping presets, sampling and pad layouts: <https://www.ableton.com/en/move/manual/>
- Ableton Move preset browsing reference: <https://help.ableton.com/hc/en-us/articles/15616909965596-Presets-on-Move-and-Note>
- Ableton Move instrument and pad-layout specifications: <https://www.ableton.com/move/tech-specs/>
- Ableton Live 12 Simpler instrument and slice modes: <https://www.ableton.com/en/live-manual/12/live-instrument-reference/>
- Ableton Live Extensions scope: <https://www.ableton.com/en/live/extensions/>
- Schwung host and module ABI: <https://github.com/charlesvestal/schwung>
