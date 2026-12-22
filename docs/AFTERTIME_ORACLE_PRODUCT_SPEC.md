# AFTERTIME ORACLE
## Instrument Product Specification

**Document:** AO-001  
**Revision:** 0.1 — architecture definition  
**Product:** Aftertime Oracle  
**Runtime module ID:** `phantom_matrix`  
**Target:** Ableton Move through the Schwung module host

> THE FUTURE LEFT SOMETHING BEHIND.

This document defines the instrument we are building. It is the product-level source of truth for synthesis identity, subsystem boundaries, musical behavior, control semantics, interface responsibilities, and the order in which capabilities may become real. The engineering blueprint describes how to implement and validate this specification.

---

## 1. Product identity

Aftertime Oracle is an original spectral instrument: a playable harmonic machine whose sound is formed by the interaction of two evolving banks of partials. It is not intended to imitate a vintage analog synthesizer, a conventional wavetable instrument, or a particular commercial instrument.

Its musical identity is built around five ideas:

1. **Harmonic architecture:** sound is composed from controllable partial structures rather than selected from a collection of familiar oscillator waveforms.
2. **Interaction:** the two spectral sources are designed to influence one another through a dedicated harmonic interaction stage.
3. **Temporal instability under control:** motion changes the internal harmonic relationships while preserving a stable, playable fundamental.
4. **Interval logic:** discrete pitch relationships are expressed through octaves and perfect fifths, not unrestricted chromatic oscillator offsets.
5. **Instrument-like performance:** the result must remain immediate and playable from Move's pads and encoders, not become a laboratory interface that happens to emit audio.

The fiction describes a recovered apparatus. It does not describe real physics. Electrogravitics, vacuum energy, temporal displacement, and field coupling are narrative metaphors. DSP descriptions, measurements, and performance claims must remain literal and testable.

### Visual identity

- Primary surfaces: near-black graphite and dark instrument enamel.
- Primary markings: aged ivory, warm grey, restrained amber.
- Active signal: spectral cyan, used sparingly for live state.
- Secondary signal: oxidized copper or dim amber for warnings and inactive states.
- Graphic language: calibration marks, etched coordinate grids, engraved panel labels, vector field contours, instrument serials, and restrained technical annotations.
- Avoid: generic neon cyberpunk, stock laboratory photography, decorative pseudo-science readouts, and visual meters that do not represent real engine state.

The visual system should feel manufactured, documented, and used—not like a generic sci-fi dashboard.

---

## 2. Synthesis identity and signal path

The intended signal path is:

```
MIDI / performance
       |
       v
Voice and pitch interpretation
       |
       +-------------------------------+
       |                               |
       v                               v
 Spectral Generator A             Spectral Generator B
       |                               |
       +---------------+---------------+
                       |
                       v
                Harmonic Matrix
                       |
                       v
                Resonance Chamber
                       |
                       v
             Amplitude / voice stage
                       |
                       v
             Spacetime Processing
                       |
                       v
                  Stereo out
```

This is the target architecture, not a claim that every block is already implemented. A subsystem is not exposed as a control page until its signal path, parameter contract, and tests exist.

### 2.1 Spectral Generator A and B

Each generator is a bounded additive source with an initial target of twelve partials. Each partial has independent phase state so non-integer spectral ratios cannot create discontinuities when the fundamental phase wraps.

The generator's spectral shape is described by a small number of high-value controls:

- **Harmonics:** how much energy is distributed above the fundamental.
- **Tilt:** the energy slope across partial number.
- **Odd / Even:** relative emphasis of odd and even partial families.
- **Morph:** controlled movement from harmonic toward inharmonic partial relationships. The mapping must be bounded and musically useful.
- **Motion:** slow evolution of the spectral distribution, not arbitrary pitch drift.
- **Level:** independent source level.

Generator B must have independent phase, spectral, pitch-relationship, and motion state. It must not be implemented as a second copy that shares mutable oscillator state with Generator A.

Discrete generator pitch relationships are limited to octave and perfect-fifth intervals. Their semitone offsets must be multiples of 7 or 12. No fine-tuning or ordinary chromatic semitone selector belongs on these controls. Audio-rate FM or other timbral modulation is a separate concept and must be labeled accordingly.

### 2.2 Harmonic Matrix

The Harmonic Matrix is the instrument's defining interaction stage. It operates on the relationship between the two generators' spectral structures rather than acting as an ordinary mixer.

Its design goals:

- combine and redistribute spectral energy in musically legible ways;
- create interaction that cannot be achieved by simply changing the two source levels;
- retain bounded output and stable behavior at extreme settings;
- provide deterministic, testable behavior for every exposed mode and control;
- avoid expensive per-sample operations when an equivalent bounded control-rate calculation is sufficient.

The first implementation should favor a small number of clearly differentiated interaction behaviors over a large menu of vague modes. Each behavior must have a test proving that it changes the expected signal property.

### 2.3 Resonance Chamber

A resonant shaping stage follows the matrix. It should provide a coherent filter character, cutoff, resonance, drive, and key tracking. Its implementation may use a carefully selected state-variable or ladder-derived topology, but the topology is chosen for measured stability, sonic usefulness, and Move performance—not for marketing resemblance to a hardware circuit.

Resonance must remain controlled at high settings. Filter self-oscillation, if ever introduced, is a separately tested feature and not an assumed property.

### 2.4 Field Modulation

The modulation system is a bounded source-to-destination graph. The first version should support two independent low-frequency sources with explicit waveform, rate, phase, depth, and destination. Tempo sync is only exposed if the host timing information is available and reliable.

A modulation destination must correspond to an implemented DSP parameter. Routing must be inspectable, deterministic, and safe when parameters are changed during playback.

### 2.5 Temporal envelopes

The target design has two ADSR envelopes with clear roles and destinations. The amplitude envelope governs note articulation. The second envelope is assignable only to destinations that have actually been implemented. Retrigger, note-off, velocity response, and voice-stealing behavior require tests.

### 2.6 Spacetime Processing

The post-voice stage may grow to include stereo delay, dimensional reverb, chorus/phase movement, wavefolding, saturation, spectral coloration, and stereo-field control. Each effect must have a bounded CPU and memory cost, predictable bypass behavior, and headroom tests.

Do not add a large effects rack before the core dual-source instrument is musically convincing.

---

## 3. Musical behavior

Aftertime Oracle should cover a deliberate range of sounds:

- stable, pure harmonic tones;
- hollow, odd-partial focused tones;
- bright, dense metallic spectra;
- slowly shifting bell and glass-like structures;
- dissonant, inharmonic textures;
- low, weighty spectral drones;
- animated, interlocking dual-source tones;
- percussive and struck-spectrum sounds through envelope and spectral motion.

These are design targets, not preset claims. Presets should demonstrate different engine behaviors rather than merely change loudness or apply cosmetic parameter variations.

The instrument must retain a useful fundamental and clear note articulation across its practical range. Spectral complexity should not automatically mean harshness, excessive level, or loss of pitch identity.

---

## 4. Control model

The authored module definition is the single source of truth for parameter identity, range, default, unit, group, and hardware encoder priority. Parameter order is treated as an ABI.

Controls should be named for audible outcomes. A label such as **Harmonics**, **Tilt**, **Matrix**, or **Motion** is preferable to fictional labels that obscure what the control does. Lore belongs in panel details and help text, not in place of usable parameter names.

Discrete pitch controls follow the octave/perfect-fifth rule. Continuous modulation controls must not be confused with discrete pitch selection.

Every control must satisfy all of the following before release:

1. it maps to a declared parameter;
2. the DSP reads that parameter;
3. changing it produces an identifiable and documented behavior;
4. bounds and defaults are tested;
5. its units and display formatting are accurate;
6. it appears in the correct hardware and Remote UI group.

---

## 5. Interface contract

### Ableton Move

The onboard interface is the performance surface. Its first page should expose the eight most useful playable controls. Additional pages are added only when the corresponding DSP is implemented. Labels remain short and readable.

The onboard UI must not advertise polyphony, unison, arpeggiation, or other performance systems before their host and DSP behavior are real.

### Browser Remote UI

The browser interface is the detailed instrument panel. It may reveal deeper subsystem controls and explanatory diagrams, but every control must use the same parameter schema as the device.

The Remote UI must use the injected `window.schwungRemote` API. It must not invent host methods, open a second transport, or imply that unsupported preset operations exist.

Visual feedback must be real:
- parameter positions reflect current parameter values;
- modulation views reflect actual configured routes;
- waveform and spectrum views require DSP-produced telemetry;
- no decorative analyzer may be presented as a live signal measurement.

Control updates must not rebuild or replace a slider while the user is dragging it.

---

## 6. Embedded engineering constraints

- No heap allocation, blocking locks, file I/O, or unbounded loops in the audio callback.
- Keep partial count, voice count, modulation routes, and effect state bounded.
- Use independent phase accumulators for independently evolving partials.
- Smooth parameters where abrupt changes would click or destabilize a filter.
- Make note-on, note-off, all-notes-off, and voice reset behavior deterministic.
- Keep output headroom and stereo behavior measurable.
- Benchmark on the actual Move target before increasing spectral density, polyphony, or effects.
- Distinguish host tests, offline audio renders, browser tests, cross-compilation, and hardware validation. Passing one does not imply the others passed.

---

## 7. Implementation milestones

### Milestone 0 — Integration and baseline
Integrate the local Phantom Matrix implementation into this repository as a reviewable change set. Regenerate derived files using repository tasks. Run focused tests, the complete C suite, sanitizers, render/stress checks, host build, and browser build as available. Record what has and has not been tested.

### Milestone 1 — Spectral voice integrity
Audit independent partial phase continuity, envelope transitions, parameter smoothing, pitch behavior, stereo behavior, and extreme-value safety. Establish trustworthy reference renders.

### Milestone 2 — Second generator
Add Generator B with independent state and octave/fifth pitch relationships. Keep the first generator's behavior stable and add regression tests.

### Milestone 3 — Harmonic Matrix
Implement a small, musically distinct interaction set. Prove each control's effect with focused tests and renders.

### Milestone 4 — Resonance and modulation
Add the Resonance Chamber, then the two-source modulation system and second envelope. Do not create UI controls ahead of implementation.

### Milestone 5 — Performance and processing
Measure voice cost before choosing polyphony and unison limits. Add effects only within measured CPU and memory budgets.

### Milestone 6 — Instrument finish
Complete the Remote UI, genuine telemetry, useful preset library, documentation, packaging, and Move hardware validation.

---

## 8. Release criteria

Aftertime Oracle is ready only when:

- the dual-source architecture and Harmonic Matrix are implemented;
- every exposed control has a meaningful and tested effect;
- the instrument has a recognizable musical identity across its preset library;
- parameter definitions and generated artifacts are synchronized;
- Move and Remote UI expose the same real instrument state;
- audio renders pass safety and regression checks;
- the device build succeeds;
- performance has been measured on actual Move hardware;
- documentation clearly separates implemented features from future plans.

**The governing rule:** build the machine first, then let the interface reveal what the machine can truly do.
