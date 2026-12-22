# AFTERTIME ORACLE — Engineering Blueprint

**Project identity:** AFTERTIME ORACLE  
**Tagline:** THE FUTURE LEFT SOMETHING BEHIND.  
**Instrument lineage:** Phantom Matrix (internal module ID: `phantom_matrix`)  
**Target:** Schwung modules for Ableton Move, with a browser-based Remote UI

## 1. Product premise

Aftertime Oracle is an instrument project built around a fictional recovered apparatus. Its original purpose was to establish a stable harmonic relationship between gravitational fields and vacuum fluctuations. During a transit event, its operator disappeared. The machine remained.

The interface should feel like a recovered scientific instrument rather than a conventional synthesizer: graphite panels, aged ivory markings, spectral cyan traces, restrained amber warnings, etched grids, field diagrams, and precise instrument typography.

Electrogravitics, zero-point modulation, and vacuum-field terminology are fictional creative framing. Engineering claims, DSP behavior, and measured performance must remain technically accurate.

> DO NOT RETURN IT TO THE TIME FROM WHICH IT CAME.

## 2. Engineering principles

1. **Real DSP before visual theatre.** Every visible control must map to a declared parameter and a real engine behavior. Every analyzer or scope must be driven by actual DSP telemetry.
2. **One parameter schema.** The authored module definition is the source of truth for parameter identity, ranges, defaults, units, encoder assignment, and generated manifests.
3. **Embedded constraints first.** Avoid allocation and blocking work in audio callbacks. Bound CPU, memory, and parameter counts. Measure on the Move target before increasing voice or spectral complexity.
4. **Two interfaces, one instrument.** The onboard UI is compact and performance-oriented. The browser Remote UI can expose deeper editing, routing, preset exploration, and meaningful visual feedback.
5. **Preserve the host contract.** Keep plugin ABI, MIDI handling, preset behavior, scope capture, packaging, and code generation compatible with the existing Schwung toolchain.
6. **No false capability.** Do not expose unimplemented engines, fake routing, invented preset APIs, or simulated telemetry as if they were live.
7. **Pitch vocabulary is intentional.** Discrete oscillator pitch and transpose controls use octave and perfect-fifth relationships only (semitone offsets divisible by 7 or 12). Do not add ordinary chromatic choices or fine-tuning controls to those pages. Audio-rate modulation remains a separate timbral domain.

## 3. Instrument architecture

The long-term instrument is organized into six cooperating systems. Build them incrementally; do not expose a panel until its engine and parameter contract exist.

### A. Dual Spectral Generators

Two related additive sources, each based on a bounded bank of partials. Each generator should provide harmonic distribution, spectral tilt, odd/even balance, level, and independent motion. Pitch relationships remain octave/fifth constrained.

Initial engineering target: 12 partials per generator. Benchmark the dual-source implementation on Move before increasing partial count or adding expensive per-partial modulation.

### B. Harmonic Matrix

A cross-domain interaction stage that blends, redistributes, or modulates the harmonic structures of Generator A and Generator B. Its controls should produce clearly distinguishable spectral results and remain stable at extreme settings.

### C. Resonance Chamber

A resonant filter stage with a coherent character model, cutoff, resonance, drive, key tracking, and spectral emphasis. Filter modulation must use the same modulation architecture as the rest of the instrument.

### D. Field Modulation

Two LFO sources with explicit waveform, rate, phase, depth, and destination assignment. Support tempo synchronization and free-running operation only where the host and implementation can represent them reliably. Modulation routing must be bounded and inspectable.

### E. Temporal Envelopes and Performance

Two full ADSR envelopes with clear destinations, retrigger behavior, and velocity response. Performance features—polyphony, voice allocation, unison, glide, arpeggiation, octave range, and rhythmic patterns—must be introduced only after their DSP and host behavior are implemented and tested.

### F. Spacetime Processing

A post-voice effects stage for stereo delay, dimensional reverb, chorus/phase movement, wavefolding, saturation, spectral coloration, and final stereo field. Each effect must have a documented CPU budget and bypass behavior.

## 4. Remote UI and onboard UI

### Onboard Move UI

- Keep the primary page compact and playable with eight hardware encoders.
- Use short labels and prioritize the parameters with the greatest musical impact.
- Add pages only when the corresponding DSP exists.
- Do not show polyphony, arpeggiator, or other performance controls before they are implemented.

### Browser Remote UI

The Remote UI is the deeper laboratory surface. It should provide:
- a distinctive Aftertime Oracle instrument identity and custom technical visual language;
- schema-driven controls grouped by actual engine subsystem;
- reliable parameter read/write through the injected `window.schwungRemote` API;
- non-disruptive updates that do not rebuild active controls while a user is dragging;
- preset browsing only when supported by the actual host API;
- signal-flow and modulation views derived from real engine state;
- waveform/spectral displays only when supplied by real DSP telemetry.

The host injects the Remote API. Do not create a second WebSocket or assume undocumented methods. Existing known methods are `component()`, `getParam(key)`, `setParam(key,value)`, `onParamChange(callback)`, `getHierarchy()`, `getChainParams()`, and `resubscribe()`.

Remote UI assets must be included in device packaging when present. Keep the optional asset list synchronized with the actual filenames in each module.

## 5. Parameter and code-generation contract

- Author parameters in `src/modules/<id>/module.def.json`.
- Generate `module.json`, parameter enums/includes, and preset includes using the repository's existing `mise` tasks.
- Treat parameter order as an ABI: C parameter IDs, schema order, encoder banks, and browser controls must remain aligned.
- Do not hand-edit generated files.
- Add tests for parameter bounds, defaults, note lifecycle, silence behavior, clipping safety, and distinctive behavior for each new engine feature.
- Preserve preset idempotence: setting an unrelated parameter must not restart or reload the active preset.

## 6. DSP implementation sequence

1. **Stabilize the spectral voice.** Audit phase continuity, envelope transitions, pitch handling, stereo behavior, and bounded partial processing.
2. **Add Generator B.** Keep per-generator state independent and provide deterministic reset/note lifecycle behavior.
3. **Implement the Harmonic Matrix.** Add focused tests and rendered fixtures proving that matrix controls alter the spectrum in expected ways.
4. **Build the Resonance Chamber.** Add filter tests for stability, cutoff movement, resonance peaks, and extreme-value safety.
5. **Unify modulation and envelopes.** Introduce explicit destinations and verify retrigger, note-off, and voice-stealing behavior.
6. **Add performance architecture.** Measure voice cost and memory before choosing polyphony/unison limits.
7. **Add effects and stereo processing.** Verify headroom, DC behavior, tails, and bypass transparency.
8. **Complete the Remote UI.** Expose only implemented features, then add real telemetry and preset workflows supported by the host.

## 7. Validation gates

For every meaningful DSP change:
- run the focused core and plugin tests;
- run the full C suite and sanitizer suite where available;
- render the preset suite and inspect waveform/spectrum plots;
- run stress renders for parameter extremes;
- listen to the generated audio, not only the plots;
- run the host build and browser build;
- cross-compile and test on Move before claiming device readiness.

A passing unit test is evidence for the tested behavior, not proof of sound quality or hardware performance. Keep those claims separate.

## 8. Current baseline and integration boundary

The repository's inherited MoveForge/Schwung framework is the baseline: its existing modules, shared DSP helpers, host wrappers, generators, tests, and device workflows should remain usable.

The initial Phantom Matrix work developed locally is not assumed to be present in the inherited upstream history. It includes a 12-partial additive voice, a plugin wrapper, generated parameter/preset/scope artifacts, tests, goldens, and an opt-in Remote UI. That work must be integrated as a distinct, reviewable change set and validated against this repository's current baseline.

The first known local Phantom Matrix parameter set is a compact spectral voice (volume, harmonics, tilt, odd/even balance, morph, motion, attack, release, velocity, and stereo spread). This is a starting point—not the final instrument architecture and not evidence that the dual-generator or later systems already exist.

## 9. Definition of done

A subsystem is complete only when:
- its DSP is implemented and bounded for the target;
- every control has a meaningful, tested effect;
- parameter metadata and generated artifacts are synchronized;
- onboard and Remote UI accurately represent the available behavior;
- preset examples demonstrate the subsystem musically;
- stress and render checks pass;
- hardware performance has been measured where relevant;
- documentation distinguishes implemented behavior from future design.
