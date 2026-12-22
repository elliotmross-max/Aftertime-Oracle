# AFTERTIME ORACLE

**THE FUTURE LEFT SOMETHING BEHIND.**

An original spectral synthesizer for Ableton Move. A recovered instrument from a laboratory that should not exist: part harmonic engine, part temporal machine, part musical field instrument.

Aftertime Oracle is the product identity. It is being developed on the Schwung module framework, which provides the host integration, build pipeline, and Move deployment path. The framework is infrastructure—not the sound, interface, or creative identity of the instrument.

> **DO NOT RETURN IT TO THE TIME FROM WHICH IT CAME.**

---

## The project in one sentence

Build a distinctive, expressive, performance-ready spectral synthesizer for Ableton Move, with a compact onboard control surface and a much deeper browser-based Remote UI—both driven by the same real DSP, parameter schema, and musical design.

This repository is the shared plan and engineering home for that work. The specifications below describe the intended instrument; the roadmap and status sections distinguish the design target from what is implemented and verified today.

## Product identity

The fiction surrounding Aftertime Oracle is a creative framework for sound and interface design. The machine is imagined as a recovered experimental apparatus built to stabilize relationships between gravitational fields and vacuum fluctuations. Its operators investigated harmonic structures, temporal displacement, and resonant fields. During an experiment, the operator disappeared. The instrument remained.

Electrogravitics, zero-point energy, vacuum-field interaction, and temporal mechanics are fictional narrative language here—not claims that the instrument performs real gravitational engineering or accesses zero-point energy.

**Creative direction**
- Spectral, physical, uncanny, and musical—not a generic subtractive synth with science-fiction labels.
- A sense of recovered laboratory equipment: instrument panels, field diagrams, etched scales, calibration marks, and mysterious but legible controls.
- Graphite and near-black surfaces, aged ivory typography, spectral cyan, and restrained amber indicators.
- Sound should move between precise harmonic structures and unstable, evolving, otherworldly textures.
- The interface should feel like an instrument first and a fictional machine second. Every control must have a clear musical purpose.

## The instrument we are building

The intended architecture is a set of cooperating synthesis and performance systems. These are design targets, not a claim that every subsystem is already implemented.

### 1. Dual Spectral Generators
Two related but independently controllable additive/spectral sources. The first validated engine begins with twelve partials. The longer-term design expands this into paired generators with distinct spectral distributions, phase evolution, and interaction.

### 2. Harmonic Matrix
A system for shaping the relationship between partials and between the two generators. It should provide meaningful control over harmonic balance, spectral displacement, odd/even character, inharmonicity, and cross-source relationships. Changes must be musically audible and predictable enough to perform.

### 3. Resonance Chamber
A dedicated resonant stage that gives the spectral sources a shared acoustic identity. The target is a characterful, modulatable resonator/filter system—not a copied implementation of another instrument's circuitry.

### 4. Field Modulation
Modulation sources and routing that animate spectral shape, resonance, amplitude, and spatial behavior. Modulation must be deterministic, bounded, and efficient enough for the Move hardware target.

### 5. Temporal Envelopes and Performance
A coherent performance system for articulation, motion, velocity, note behavior, and evolving gestures. Envelopes and modulation should be designed as part of the instrument architecture rather than added as disconnected features.

### 6. Spacetime Processing
A final processing and spatial stage for width, movement, echoes, and transformations of the combined sound. Stereo and time-based features must be evaluated against actual Move CPU, memory, latency, and voice-budget constraints.

The architecture may evolve as listening tests and hardware measurements reveal better solutions. Musical usefulness, reliable real-time behavior, and a coherent instrument take priority over feature count.

## Musical and control rules

These are project-wide design constraints:

- **Pitch vocabulary:** discrete pitch and transpose controls use octave and perfect-fifth intervals only. Semitone offsets must be multiples of 7 or 12. Do not add ordinary chromatic pitch menus or fine-tuning controls. Audio-rate FM and other continuous timbral modulation are separate concepts and are not restricted by this rule.
- **Two levels of interface:** the Move screen stays compact, immediate, and playable. The browser Remote UI can expose deeper editing, visualization, routing, and preset management.
- **One source of truth:** parameter names, ranges, defaults, units, and musical meaning come from the module schema. Onboard and browser controls must not silently disagree.
- **No pretend controls:** every visible control must affect the DSP or be clearly identified as unavailable/planned. Do not ship decorative controls that imply nonexistent functionality.
- **Real visual feedback:** analyzers, scopes, meters, and field displays must be driven by actual DSP telemetry or audio data. No fabricated spectrum or fake modulation activity.
- **Performance first:** avoid unnecessary audio-thread work, allocations, locks, and UI-to-audio message floods. Coalesce and rate-limit remote updates where appropriate.
- **Preset integrity:** presets must represent useful musical states, be range-validated, and remain synchronized with the parameter schema.
- **Original work:** use other instruments as broad capability references only. Do not copy proprietary circuits, artwork, layouts, names, or distinctive interface expression.

## Interface plan

### Onboard Ableton Move UI
The onboard interface is the performance surface. It should prioritize the essential parameters, sensible encoder grouping, clear values, and fast access while playing. The first screen should not attempt to reproduce the depth of a desktop editor.

### Browser Remote UI
The Remote UI is the deeper instrument laboratory. Its intended capabilities include:
- A coherent overview of both spectral generators and their relationship.
- Detailed harmonic and spectral shaping.
- Resonance and modulation controls with understandable routing.
- Envelope and performance editing.
- Preset browsing and recall where supported by the host contract.
- Real scopes, spectrum displays, meters, and other DSP-backed telemetry.
- Responsive, low-overhead parameter updates and clear connection/engine status.

The Remote UI must be useful at laptop and tablet sizes. It should share the instrument's visual language without sacrificing readability or interaction speed. Reusable UI components are welcome where they preserve the identity and needs of each instrument.

## Engineering architecture

### Shared DSP, multiple targets
The same musical DSP core should power the host module and browser audio implementation wherever the framework permits. The target is consistent behavior between local browser audition and Ableton Move—not two independently drifting versions of the instrument.

The repository uses the Schwung module-development framework for module manifests, parameter generation, host wrappers, build targets, and device packaging. Keep Aftertime Oracle's product architecture and user-facing identity separate from framework-specific details.

### DSP implementation principles
- Keep musical behavior in the shared DSP core, not in host wrappers.
- Treat phase continuity as a correctness requirement. Inharmonic partials need independent phase accumulation; do not derive every partial's phase from a single wrapped fundamental phase.
- Smooth parameter changes where discontinuities would create clicks or unstable behavior.
- Normalize spectral energy intentionally and test behavior across the full parameter range.
- Bound all state and modulation values. Avoid NaNs, infinities, denormals, runaway feedback, and unexpected DC.
- Keep processing deterministic and real-time safe.
- Prefer small, testable subsystems with explicit interfaces over a monolithic DSP function.
- Measure CPU, memory, and latency on actual Move hardware before committing to higher voice counts or expensive processing.

### Parameter and code generation
Authored module definitions are the source of truth. Generated manifests, parameter headers/includes, preset helpers, and UI-chain files must be regenerated through the repository tasks; do not hand-edit generated outputs. Parameter order can be an ABI, so changes must be validated across the core, wrapper, presets, and UI.

### Remote UI architecture
The browser UI should be a real control surface for the instrument, not a disconnected mock-up. It should consume the same parameter definitions and host capabilities, use real DSP telemetry, and remain responsive without flooding the audio engine with updates. Shared UI infrastructure should be introduced where it reduces duplication without forcing unrelated instruments into one visual template.

## Development roadmap

The sequence below is the current working plan. We will revise it when implementation evidence, listening tests, or hardware measurements justify a change.

| Stage | Work | Exit condition |
|---|---|---|
| 0. Foundation | Establish product specification, DSP architecture, host contract, parameter schema, build/test path, and visual identity. | A reproducible baseline and documented engineering rules. |
| 1. Spectral core | Validate the twelve-partial engine, independent phase continuity, spectral weighting, normalization, note behavior, and safe parameter transitions. | Focused core/plugin tests pass; renders are finite and musically useful. |
| 2. Paired generators | Add the second spectral source and define independent source controls and interaction. | Both sources behave predictably alone and together, within measured resource limits. |
| 3. Harmonic Matrix | Implement the spectral relationship and cross-source shaping system. | Each control has a distinct, testable, audible purpose. |
| 4. Resonance Chamber | Add the resonant stage and its modulation interface. | Stable resonance across extremes, no runaway or unsafe output. |
| 5. Temporal system | Build envelopes, modulation sources, routing, and performance behavior as a coherent subsystem. | Modulation is bounded, smooth, deterministic, and playable. |
| 6. Spacetime processing | Develop stereo, spatial, and time-based processing. | Hardware measurements support the selected quality and resource budget. |
| 7. Remote UI and presets | Develop the browser editor in parallel with DSP, connecting controls and displays only as their underlying capabilities become real. | UI controls map to actual parameters; visual feedback comes from real telemetry; presets round-trip correctly. |
| 8. Hardware refinement | Profile, audition, and refine on Ableton Move; adjust voice count and processing based on evidence. | Stable device operation, responsive performance, and repeatable deployment. |
| 9. Release preparation | Finalize presets, documentation, regression fixtures, packaging, and user workflow. | Full validation passes and the instrument is ready for external use. |

**Immediate engineering priority:** complete and test the single spectral engine correctly before expanding the architecture. In particular, fix inharmonic partial phase continuity and add a regression test that proves it remains continuous across phase wraps. Do not build new synthesis layers on top of a known phase defect.

## Current implementation status

This is a deliberately conservative snapshot. A file, mock-up, or design document does not count as a completed feature.

| Area | Current position |
|---|---|
| Project identity and product direction | Defined: Aftertime Oracle. |
| Product and engineering documents | Initial specifications and architecture documents exist under `docs/`. |
| Framework integration | Schwung-based module/build structure is present. |
| Spectral engine | A twelve-partial Phantom Matrix prototype exists as the initial internal module implementation. |
| Phase continuity | Known correctness issue under review: inharmonic partials must use independent phase accumulators. |
| Onboard parameter surface | Initial module schema and compact control groups exist; continue validating musical mapping. |
| Browser Remote UI | Initial UI assets exist; audit every control and visualization against real DSP/host capabilities before calling it complete. |
| Paired generators, full matrix, resonator, modulation architecture, and spatial processing | Planned; do not represent these as implemented until code and tests demonstrate them. |
| Move hardware profiling | Required before expanding CPU-intensive features or voice count. |

The internal module ID `phantom_matrix` is retained for compatibility with the current code and build system. It is an implementation identifier, not a competing product name. The instrument and repository are **Aftertime Oracle**.

## How we build together

The development process is incremental and evidence-led:

1. Inspect the relevant source, schema, tests, and framework contract before changing code.
2. Agree on a bounded implementation step and its acceptance criteria.
3. Make the smallest coherent change; preserve existing user work and staged changes.
4. Add or update focused tests alongside DSP changes.
5. Regenerate generated files using the documented tasks.
6. Run the targeted tests first, then the wider validation suite.
7. Render audio, inspect waveforms/spectra, and listen. A passing compile is not proof that a synthesizer sounds good.
8. Profile on actual Move hardware before increasing complexity.
9. Update this status and the detailed specifications when the implementation changes.

When working through a local terminal session, request one command at a time, inspect the returned output, and never claim a command or test was run unless its result has been observed. Avoid destructive Git operations. Preserve local edits, staged work, branches, and remotes unless a change is explicitly agreed.

## Build and test workflow

This repository retains the Schwung development tasks. Common commands:

```bash
# Regenerate the module build graph
mise run gen-ninja

# Run the C DSP and plugin tests
mise run test-c

# Run the C tests with sanitizers
mise run test-c-san

# Run the broader project checks
mise run check

# Render instrument audio for listening and inspection
mise run render
mise run suite
mise run plot

# Build the browser/WASM target
mise run wasm-build

# Start the browser development environment
mise run dev

# Build the Ableton Move module package
mise run move-build
```

Use `MODULE_ID=phantom_matrix` to target the current internal module where a task supports module filtering. Check the task definition before assuming every command accepts that variable.

Schwung is an unofficial third-party framework and is not supported by Ableton. Device deployment is experimental. Back up Move sets and samples before installing experimental modules.

## Project documents

These documents hold the deeper specifications. Keep them consistent with the actual implementation and this README.

- [Product Specification](docs/AFTERTIME_ORACLE_PRODUCT_SPEC.md) — instrument identity, intended signal path, subsystem behavior, control model, and product criteria.
- [Engineering Blueprint](docs/AFTERTIME_ORACLE_ENGINEERING_BLUEPRINT.md) — implementation plan, host integration, UI architecture, and validation gates.
- [DSP Architecture](docs/AFTERTIME_ORACLE_DSP_ARCHITECTURE.md) — phase continuity, spectral distribution, generator boundaries, matrix design, and DSP invariants.
- [Phantom Matrix Engineering Notes](PHANTOM_MATRIX_Engineering_Blueprint.md) — current prototype-specific implementation notes; update or consolidate as the internal module evolves.
- [Module Index](MODULES.md) — framework module inventory and development references.
- [Schwung Device Workflow](docs/schwung-device-workflow.md) — device deployment and debugging workflow.

## Definition of done

A feature is not complete because it compiles or appears in the UI. It is complete when:

- Its musical purpose and parameter behavior are documented.
- Its DSP is implemented in the shared core and is real-time safe.
- Its parameters, defaults, ranges, and units are represented correctly in the schema.
- Onboard and Remote UI controls operate the same underlying parameters.
- Visual feedback reflects real signal or DSP state.
- Focused tests cover normal, boundary, and failure-prone behavior.
- Presets and generated files remain valid and synchronized.
- Rendered audio has been inspected and auditioned.
- CPU, memory, and latency costs are understood for the target hardware.
- The documentation and implementation status have been updated honestly.

---

**AFTERTIME ORACLE**  
*The future left something behind.*
