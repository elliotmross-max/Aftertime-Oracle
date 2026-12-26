# AFTERTIME ORACLE studio gear and preset taxonomy

This is the naming guide for the instrument and effect browser. It separates a device's job from the sound character it offers, and separates historical reference from what Oracle actually implements. The goal is a roomy, searchable “fantasy studio” without implying that an original circuit, firmware, sample set or licensed emulation is included.

## Naming rules

1. **Name the function first.** Use categories such as `CHANNEL STRIP`, `EQ`, `COMPRESSOR`, `AMP`, `MIC COLOR`, `TAPE ECHO`, `BBD DELAY`, `SPRING REVERB`, `MODULATION`, `MIDI FX`, `SYNTH`, `DRUM ENGINE`, and `SAMPLER`.
2. **Give each Oracle device an original name.** A brand/model can appear in a “reference character” note when it helps a musician find the sound family. It should not be the product name or claim of exact emulation unless the DSP is intentionally modeled, tested and cleared for that description.
3. **Keep engine, preset family and preset name distinct.** Example: `Instrument: Vector Synth` → `Family: Wavetable Leads` → `Preset: Ribbon Torch`. A preset should not be categorized as a device.
4. **Describe the actual sound source.** “Physical Model” should mean an exciter feeding resonant modes or a delay/resonator model. A short FM tone with a noise layer is not a physical model. “Tape” should mean a tape-style time path or nonlinear/response model, not simply a warm saturation curve.
5. **Use a stable preset title pattern:** `Family / Role — Character`. Examples: `FET Dynamics / Snare Bus — Fast Crack`, `Spring Tank / Send — Surf Tail`, `Wavetable Percussion / Rim — Folded Glass`. Keep names short on Move and show the full role/category in Remote Studio.
6. **Avoid false hardware names.** `Clavinet`, `Mallet`, `U47`, `1073`, `1176`, `Space Echo`, or `AC30` should not be presented as exact Oracle instruments/effects. Use a generic role and, if useful, a reference tag such as `in the family of a discrete Class-A preamp` or `tape-head echo character`.

## Browser tree

## Implemented Studio Vault profiles

The Remote Studio Module Desk now contains a folded **Studio Vault** browser. It exposes original synth voice recipes; six curated names mapped to existing factory drum kits; short, at-most-four-stage amp and channel-color chains; individual track inserts; shared returns; master EQ/dynamics starting curves; and eight new compound effect rigs. The twelve Vault synth voices are also registered in the regular preset bank. The wider 632-voice preset bank contains the new electromechanical-key, mallet, wind, percussion-voice, plucked/tape, Korg-architecture and Yamaha-architecture families. Each item has an original title, functional family label, short signal path and plain-language note. The load action targets the selected track, insert slot, return bus or master controls. The material styles (console, walnut, ceramic, glass, modular, pedal and amp) are static CSS and add no audio processing.

The Vault is deliberately honest about the implementation boundary. Its voices and effects use the current Oracle oscillator, insert, return and mastering parameters. The amp-style profiles are short filter and saturation chains, not measured cabinet impulses. The strip profiles are the existing shared strip responses, not separate Neve, SSL, API, tube or FET circuit models. The eight new effect rigs combine existing insert DSP; the names do not imply circuit-level hardware modeling or new reverb algorithms. The six drum labels point to six actual factory kit names; they are starting kits, not six newly synthesized engines. The searchable collection is expandable as distinct DSP algorithms and parameter banks are implemented and measured.

### Instruments

- **Synth**
  - Subtractive / ladder
  - FM / phase modulation
  - Wavetable / vector
  - Spectral / additive
  - Modal / resonator
  - Granular / sample texture
  - Hybrid / modular patch
- **Drum Engine**
  - Analog-style body and transient
  - FM / inharmonic metal
  - Wavetable / wavefold digital
  - Physical / modal percussion
  - Glitch / circuit / retrigger
- **Sampler / Drum Rack**
  - One-shot rack
  - Break / transient slice
  - Chromatic multisample
  - Loop / granular source

Do not call an instrument preset `ARP` unless it enables and audibly uses an arpeggiator. Put a playable sound under its timbral family; put the arpeggiator in MIDI FX.

### MIDI FX (before the instrument)

- Arpeggiator and note repeat
- Chord and scale
- Velocity and accent
- Note length / gate
- Ratchet / retrigger
- Probability / conditional trigger
- Groove / microtiming
- Transpose / octave
- MIDI modulation and performance routing

The browser should show the order before the instrument, with each processor independently bypassable. An audio effect is not a MIDI effect: filters, compression, delay and reverb process the resulting audio after the instrument.

### Audio FX (after an instrument or audio source)

1. **Channel strip** — a chain/workflow object: preamp or input color → HPF → EQ → dynamics → output. It can be inserted on a synth, drum rack, sampler, or audio input. Its internal order should be visible and optionally reorderable.
2. **Preamp / color** — clean gain, discrete/transistor-like color, transformer-style saturation, tube-like soft saturation, console drive, tape record/playback color.
3. **EQ** — utility/high-pass/low-pass; 3-band proportional-Q; 4-band fully parametric; broad passive program EQ; mid/side EQ. Keep the EQ's shape and range apparent in the UI.
4. **Dynamics** — fast FET-style peak control; optical leveler; VCA punch/bus glue; vari-mu smooth bus leveling; multiband compression; gate/expander; de-esser; sidechain ducking. “FET” and “optical” identify different detector/gain-reduction behaviors, not generic synonyms for saturation.
5. **Amp and cabinet** — preamp, power-stage response, speaker/cabinet response, mic placement/color. Keep amp drive, power behavior and cabinet/mic treatment in distinct sections.
6. **Mic color** — source coloration and proximity/placement options. A frequency curve plus saturation can be called a mic-color filter; it is not a full microphone emulation unless polar response, off-axis behavior, proximity, transient behavior and preamp interaction are modeled.
7. **Modulation** — chorus, flanger, phaser, vibrato, tremolo, rotary speaker, ensemble, tape wow/flutter. State which signal is delayed/phase shifted and whether tempo sync is available.
8. **Time and space** — tape-head echo, BBD delay, digital delay, spring tank, plate, room, chamber, hall, diffuser, granular delay, freeze and looper. Do not group spring, plate and room under one undefined “SPACE” name when the chosen model is selectable.
9. **Performance / transformation** — stutter, gate/chop, reverse, buffer capture, pitch dive, spectral smear, feedback, freeze. Show trigger mode (latched or momentary), tail behavior and CPU cost.

### Routing positions

- **Track inserts:** serial after the track's instrument or audio source; up to four inserts per track in the current design.
- **Pad inserts:** local processing on a selected drum-rack voice where available.
- **Returns:** shared send effects (echo, space, modulation/color) that accept multiple tracks.
- **Master:** master filter, EQ, dynamics, stereo field and final peak safety. The monitor meter and the recorded signal should describe the same final audio point unless the user intentionally selects another capture tap.

This supports the user's DAW distinction: MIDI track = MIDI FX → one instrument → audio inserts; audio track = audio input/file/loop source → audio inserts. Audio In is a source; the sampler and looper are recording/playback destinations, not the same thing as the input.

## Equipment families and accurate reference language

| Family | Correct role / distinguishing idea | Useful reference families | Oracle naming direction |
| --- | --- | --- | --- |
| Discrete preamp + EQ | A preamp/EQ module, not automatically a full channel strip. The Neve 1073 family is a discrete Class-A mic/line preamp with 3-band inductor EQ and a switchable high-pass filter. | Neve 1073/1084 | `Discrete Pre-EQ / Aerial Class A` |
| Console channel strip | Integrated input, EQ, dynamics, routing/output. SSL 4000 E/G are channel-strip lineages; E and G curves/features are not interchangeable names for one generic EQ. | SSL 4000 E, 4000 G, 9000 | `Console Strip / E Curve`, `Console Strip / G Curve`, `Clean Console Strip` |
| Proportional-Q EQ | Three-band selected-frequency EQ; Q gets narrower as boost/cut gets larger. It is not a fully parametric EQ. | API 550A / 550B | `Proportional EQ / 3 Band` |
| Broad passive program EQ | Broad shelves and overlapping boost/attenuation curves; can have meaningful interaction between boost and cut at the same low-frequency selection. | Pultec EQP-1A; MEQ-5 is a separate midrange EQ | `Passive Program EQ`, `Passive Mid EQ` |
| Fast peak compressor | FET gain reduction, very fast attack/release range and ratio switching; can move from peak control to aggressive distortion. | 1176 family | `FET Peak / Fast Clamp` |
| Optical leveling amp | Light-emitting panel/photocell behavior gives program-dependent recovery, often used for smooth level control. | Teletronix LA-2A | `Optical Level / Slow Bloom` |
| VCA compressor | Controlled gain reduction with punch, firm envelope behavior or bus glue depending on detector/curve. “VCA” alone does not specify one sound. | dbx 160 family, SSL bus compression, API 2500 family | `VCA Punch`, `Bus Glue` |
| Vari-mu limiter | Tube gain-control family with program-dependent behavior; appropriate for bus density/leveling, not a generic “tube compressor” label for all tube circuits. | Fairchild 660/670 family | `Vari-Mu / Orbit Level` |
| Guitar amplifier | Separate preamp, phase/power stage, speaker and cabinet make the full guitar tone. “British,” “American,” “tweed,” “Top Boost,” or “stack” describe different archetypes, not interchangeable presets. | Fender tweed/black-panel families, VOX AC15/AC30 Top Boost, Marshall JTM/Plexi/JCM families | `American Combo`, `British Chime`, `British Stack`, `High-Gain Head` |
| Mic color | A source-specific response/drive profile, potentially with placement/proximity behavior. A curve alone is coloration, not a complete mic model. | Dynamic instrument mic; tube condenser; solid-state condenser; ribbon | `Dynamic Presence`, `Tube Condenser Glow`, `Ribbon Soft Edge` |
| Tape echo | Magnetic record/playback path, one or more heads, speed-linked pitch changes, saturation, wow/flutter and possibly a separate spring path. | Roland RE-201 type multi-head tape echo | `Multihead Tape Echo` |
| BBD delay | Bucket-brigade delay; clock-limited bandwidth/noise/aliasing character, often with modulated delay for chorus/vibrato. | EHX Deluxe Memory Man family | `BBD Echo / Modulated` |
| Spring reverb | Driver → physical spring(s) → pickup/recovery; mechanical bounce/flutter and frequency-dependent decay are part of its signature. It is not a room simulation. | Amp spring tanks; Space Echo's spring path | `Spring Tank / Short`, `Spring Tank / Long`, `Spring Crash` |

## Effects history and the design language it suggests

The audio-effects history review linked by the user is useful as a map of changing signal paths, not as a list of identical “vintage warmth” flavors. Its central progression is from acoustic spaces and electromechanical media (chambers, plates, springs, tape) to analog electronic processing (tube, transistor, FET, VCA, BBD) and then programmable digital effects. Those are different mechanisms with different controls and failure modes. Oracle should present the mechanism when it is modeled, and use a broader character name when it is not. [Wilmering et al., “A History of Audio Effects”](https://www.mdpi.com/2076-3417/10/3/791)

| Family / era | What the operator is controlling | Browser or page opportunity |
| --- | --- | --- |
| Acoustic space | Room geometry/material, early reflections, decay and damping | `SPACE`: Room, Chamber, Hall; show decay and pre-delay. Reserve `PLATE` and `SPRING` for their own models. |
| Electromechanical | Tape speed and head layout; plate or spring drive and recovery | `TAPE`, `PLATE`, `SPRING`: show the physical path as a simple diagram and expose the key mechanical controls. |
| Analog electronic | Gain stages, filtering, nonlinear response, modulation clock and detector behavior | `COLOR`, `FILTER`, `DYNAMICS`, `BBD`: expose input/output gain and a level-safe bypass. |
| Digital / DSP | Delay taps, pitch algorithms, reverb networks, buffer length and spectral transforms | `DIGITAL`, `PITCH`, `BUFFER`, `SPECTRAL`: keep time, feedback, freeze and latency controls explicit. |
| Voltage-controlled / modular | Audio and control sources routed to an effect or synthesis parameter | `PATCH`: make inputs, outputs and modulation depth visible; allow a modulation signal to target both audio FX and Stargate. |
| Performance / hybrid | Preset state, momentary control, expression, MIDI/CV and parallel paths | `PERFORMANCE`: show the trigger mode, held-state, tail behavior and recorded automation. |

Avoid treating format as sound. A rack processor, floor pedal and Eurorack module can all implement delay, but the interface and routing differ: rack gear emphasizes line-level gain staging and a channel/return position; a pedal emphasizes instrument input, bypass and momentary/tap/expression control; modular effects emphasize patchable signal/control inputs, attenuators and feedback. These should be browser roles and page layouts, not promises that Oracle reproduces a particular chassis or circuit.

## Visual direction for the studio UI

The user’s console, outboard, pedal and modular references point to a coherent visual system: “future recording room built from recognizable studio objects.” Keep the audio workbench efficient and legible first; add material cues as an optional skin layer rather than making every control look like decoration.

- **Console / mix view:** a dark, low-glare surface with color-coded track strips, long faders, clearly separated input/EQ/dynamics/send/output blocks, and meters that use familiar green → amber → red headroom colors. The 1970s branch can use restrained blue-gray and walnut accents with amber needle-style meters; the 1980s branch can use a light-gray panel, compact colored controls and fast LED bar meters. These are visual references, not hardware simulations.
- **Outboard effect panel:** one focused device panel should read like a rack unit: a dark steel or brushed-aluminum face, readable scale marks, a few high-value controls, a status lamp, and a meter when the effect has meaningful input/output or gain reduction. Avoid adding a fake VU needle to effects where it communicates nothing.
- **Pedal / momentary FX panel:** borrow the compact control grammar of modern boutique pedals: a few primary knobs, small mode switches, two clear bypass/trigger actions, tempo/status LED and a secondary-control legend. Put deeper assignments behind a labeled secondary page, not a dense wall of miniature toggles. The detailed Chase Bliss-style DIP bank is an inspiration for hidden modulation assignments, not something to copy literally; Oracle’s equivalent should be a visible, editable modulation/ramp matrix.
- **Modular patch bay:** use separate module cards with named input/output jacks, color-coded virtual cables and attenuverters. Cables should represent actual active routes. Add/remove module and choose source/destination from focused menus before drawing the route, so the patch surface stays readable on Move and touch screens.
- **2127 studio / Stargate skin:** use titanium/graphite surfaces, translucent dark glass, amber/indigo lighting, sparse luminous seams and optional spatial/acoustic motifs. A morphing wall or holographic arrangement can be a visual preset or performance layer; do not present an animated wall as an acoustics feature unless it actually changes the room model.
- **Accessibility and capture:** retain strong contrast, readable labels and a clean mode with ornament hidden. The visual capture must contain only the visual field requested by the user; controls, pointer, meters and decorative console trim stay outside the recording canvas.

The UI hierarchy can be: `Session/Mix` for strips and meters; `Instrument` for sound pages; `FX` for focused rack/pedal panels; `Patch Bay` for modular routing; `Stargate` for visual performance. Shared device state should remain the same in each view. A skin changes presentation, not audio behavior.

## High-value fantasy studio devices

These are original module concepts that can be assembled from the current or planned DSP blocks. They are not a claim that these modules already exist in the engine.

1. **MOON PRE / Discrete Input** — input trim, impedance/color mode, HPF, 3-band selectable EQ, phase, output trim. Modern additions: input/meter calibration and switchable clean/color path.
2. **CONTROL ROOM / Console Strip** — input color, HPF, four-band EQ, gate/expander, compressor, output trim. E/G-like EQ choices should be variants only if their curves are distinct and named accurately.
3. **TITAN / Three-Band EQ** — selected frequency + gain per band, shelf/bell switches, proportional-Q behavior. Modern addition: linkable stereo and optional M/S mode.
4. **DUST PROGRAM / Passive EQ** — broad low boost/attenuation interaction and high-frequency lift/attenuation. Modern addition: wet/dry, level compensation and spectrum display.
5. **FLASH / FET Peak** — input, attack, release, ratios, threshold via input, output and optional all-buttons-like mode. Modern addition: sidechain HPF, parallel blend and explicit peak meter.
6. **VELVET / Optical Leveler** — peak reduction, gain, comp/limit mode, slow photoconductive recovery model. Modern addition: sidechain filter and calibrated gain reduction view.
7. **ORBIT BUS / VCA Glue** — threshold, ratio, attack, release, knee, sidechain filter, stereo link, M/S detector choice and parallel mix.
8. **LUNAR LIMITER / Vari-Mu** — variable attack/release, threshold, recovery, linked/dual/M-S operation. Modern addition: oversampled harmonic mode and clean bypass.
9. **STARLING AMP / Amp and Cab** — independent preamp, power-stage sag/compression, tone stack, speaker/cab model and mic placement. Begin with a small number of clear archetypes rather than dozens of near-identical amp names.
10. **ORACLE MIC / Capture Color** — mic-family response, proximity, off-axis/room amount and preamp input. Label it “mic color” until a full physical/acoustic model is present.
11. **RELAY TAPE / Multihead Echo** — head pattern, tape speed, record/repro tone, saturation, wow/flutter, feedback insert and optional parallel spring.
12. **BBD DIVER / Chorus Echo** — delay, feedback, clock bandwidth, modulation rate/depth, chorus/vibrato mode and input drive.
13. **SPRING BAY / Tank Reverb** — tank profile, dwell/drive, decay, tone, crash impulse, stereo return and feedback. Tank profile must change the modeled impulse/decay, not only the color label.
14. **MOONIVIBE / Modulation** — keep the existing dedicated photocell/lamp behavior as its own effect identity; do not collapse it into generic chorus or phaser.

## Preset organization and avoiding false variety

Preset family should describe the actual device behavior; the preset name describes how a musician might use it. Examples:

- `Channel Strip / Vocal — Soft Lift`
- `Channel Strip / Drum Bus — Fast Glue`
- `FET Dynamics / Snare — Crack and Tail`
- `Passive EQ / Kick — Low Shelf Shape`
- `Amp / British Chime — Edge of Breakup`
- `Mic Color / Dynamic — Close Drum`
- `Tape Echo / Multihead — Dub Orbit`
- `BBD Modulation / Keys — Slow Drift`
- `Spring Reverb / Guitar — Short Splash`
- `MIDI FX / Arp — 16th Orbit`

Factory variants should be generated by meaningful circuit/algorithm choices and saved as distinct parameter snapshots, not by naming small random changes as new “machines.” Keep clean, medium-color and extreme variants in explicit subfamilies. Use role tags (kick, snare, vocal, bass, synth, bus, master) so browser filters can find presets without turning every role into a new effect type.

## Current source audit

- `track-inserts.js` currently exposes generic drive, filters, bit crush, delay, space, chorus, ring mod, several Oracle buffer effects and three compact strip curves.
- The three current strip variants use the same five controls and a shared signal structure: input waveshaping, broad tone tilt and linked compression. They are useful starting colors, but are not individual Neve, SSL, API, tube or FET hardware models.
- Current global Space has Room/Hall/Plate/Spring choices. Current insert `SPACE` is one generic delay/reverb-style effect rather than the detailed families above.
- Track inserts are four serial slots. Current four-track source selection is still principally synth/drum; audio input and looping are separate source/monitor paths rather than a complete first-class audio-track type with its own source clips.
- Therefore this document is the research-backed taxonomy and build plan. It does not mean all named devices, models, presets or routing positions are implemented. The immediate source correction renames the three strip curves by their actual DSP behavior so the browser does not label a waveshaper as a tube or FET emulation.

## New original family names

- **Matterworks** is the umbrella family for synthesized physical events: impacts, bounces, tumbles, breaks, rattles and water entries.
- **Impact Lab** is the concise Move engine name. The Remote Studio browser groups its event voices under **Matter / Motion** so a new user can find the sounds without knowing the engine name.
- **Drop Tests / Dice & Desk**, **Drop Tests / Metal & Glass**, **Water Entries / Tanks & Pools** and **Debris / Impact Cascade** are the first kit families. Event names such as **Dice Tumble**, **Keys Down Stairs**, **Cup Break** and **Bucket Splash** describe the audible action and object together.
- **Abyssal Pressure** names the underwater insert family. Open Water, Steel Hull, Glass Tank, Intake Pipe and Cavern Pool are its five acoustic settings.
- **Spectral Orbit** names the synth page for tempo-synced movement across wavetable and spectral XY positions.

These names are intentionally descriptive in the browser and atmospheric in the module identity. Matterworks currently uses original modal collision synthesis with damped resonances and generated transient textures; it is not field-recording playback or a claim to simulate every material with laboratory accuracy. Abyssal Pressure is a low-cost filter and reflection effect, not a sampled convolution. Spectral Orbit currently modulates the existing wavetable and spectral renderers, so it does not add a separate high-cost oscillator bank.

## Sources

- SSL, [Channel Strip Guide](https://www.solidstatelogic.com/channel-strip-guide): 4000 B/E/G and 9000 lineage and channel-strip organization.
- AMS Neve, [1073 Mic Preamp & Equaliser](https://www.ams-neve.com/outboard/1073-range/1073-mic-preamp-equaliser/) and [1073 history](https://www.ams-neve.com/consoles/history-of-1073/): discrete Class-A preamp, three-band inductor EQ and HPF.
- API, [550A product page](https://apiaudio.com/product/550a-discrete-3-band-eq/) and [550A brochure](https://www.apiaudio.com/docs/brochures/br550a.pdf): selected-frequency three-band EQ, shelf/peak options, proportional-Q behavior.
- Universal Audio, [Pultec EQ manual](https://help.uaudio.com/hc/en-us/articles/7183176266260-Pultec-Passive-EQ-Collection-Manual): EQP-1A and MEQ-5 roles, low boost/attenuation interaction.
- Universal Audio, [1176 vs. LA-2A](https://www.uaudio.com/blogs/ua/1176-vs-la-2a-understanding-two-legendary-compressors), [1176 manual](https://help.uaudio.com/hc/en-us/articles/34530260482324-1176-Classic-FET-Compressor-Manual), and [LA-2A manual](https://help.uaudio.com/hc/en-us/articles/19378009641748-LA-2A-Tube-Compressor-Manual): fast FET peak control versus program-dependent optical leveling.
- Universal Audio, [Fairchild 670 manual](https://help.uaudio.com/hc/en-us/articles/13293388042900-Fairchild-Tube-Limiter-Collection-Manual): tube limiter operation and linked/lateral-vertical modes.
- dbx, [160A overview](https://dbxpro.com/en-US/products/160a/news): OverEasy/Hard Knee selection and compressor/limiter controls.
- Drawmer, [1977 channel strip](https://www.drawmer.com/products/70s_series/1977_channel_strip.php) and [1977 manual](https://drawmer.com/uploads/manuals/1977%20operators%20manual.pdf): modern integrated preamp, EQ, compressor, saturation and wet/dry workflow.
- Marshall, [JTM45](https://www.marshall.com/mc/en/product/jtm45-2245-vintage-reissue-head?pid=1007103), and VOX, [AC30 history / Top Boost](https://voxamps.com/en-gb/product/ac30hw60/): distinguishable amplifier lineages and controls.
- Shure, [SM57 guide](https://www.shure.com/en-US/docs/guide/sm57), and Neumann, [U 47 history](https://www.neumann.com/en-gb/products/historical/u-47/) / [U 67](https://www.neumann.com/en-gb/products/microphones/u-67-set/): dynamic instrument-mic and tube-condenser examples; these are not interchangeable “mic EQ” curves.
- Roland, [RE-201 Space Echo](https://www.roland.com/us/products/rc_re-201_space_echo/) and [RE-201 manual](https://cdn.roland.com/assets/media/pdf/RE-201_OM.pdf): multihead tape echo, spring path and speed-related pitch behavior.
- Electro-Harmonix, [Deluxe Memory Man](https://www.ehx.com/products/deluxe-memory-man/): BBD analog delay with chorus/vibrato modulation.
- Amplified Parts, [Spring tanks explained](https://www.amplifiedparts.com/tech-articles/spring-reverb-tanks-explained-and-compared): practical tank variants and driver/recovery considerations.
