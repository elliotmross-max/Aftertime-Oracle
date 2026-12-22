# AFTERTIME ORACLE — DSP Architecture Notes

**Status:** design contract for the first original engine milestones  
**Applies to:** `src/modules/phantom_matrix/dsp/`  
**Related:** [Product Specification](AFTERTIME_ORACLE_PRODUCT_SPEC.md), [Engineering Blueprint](AFTERTIME_ORACLE_ENGINEERING_BLUEPRINT.md)

This document translates the product identity into implementation-level boundaries. It does not imply that the described subsystems have already been implemented.

## 1. First principle: independent spectral state

A twelve-partial source must not derive every partial phase from a single wrapped fundamental phase. If an inharmonic ratio is applied as `phase * ratio`, wrapping the fundamental phase can introduce a discontinuity whenever the ratio is not an integer.

Each partial therefore owns a phase accumulator:

```c
typedef struct {
    float phase;
    float ratio;
    float amplitude;
} ao_partial_state_t;
```

For each sample, advance each partial by its own increment and wrap that accumulator independently. Keep increments bounded and derive them from the current note frequency, partial ratio, and sample rate. Do not allocate or calculate expensive transcendental functions per partial per sample unless measurement demonstrates that the cost is acceptable.

A later optimization may use block-rate increment calculation and recurrence methods, but it must preserve the same phase-continuous behavior.

## 2. Spectral distribution

The initial generator should use a deterministic amplitude model. For partial index (n), define a base harmonic amplitude, apply a tilt curve, then apply odd/even weighting and a bounded spectral envelope. Normalize or limit the resulting energy so that increasing the number of active partials does not create uncontrolled output gain.

The exact curve is an implementation choice to be evaluated by renders. The following invariants are mandatory:

- the fundamental remains identifiable at ordinary settings;
- all partial amplitudes are finite and bounded;
- changing tilt changes the spectral slope rather than only overall loudness;
- odd/even balance changes the relative energy of the two families;
- harmonic amount changes upper-partial energy in a predictable direction;
- morph changes partial ratios or another explicitly documented spectral property;
- motion is deterministic for a given state and does not cause random pitch wandering.

Use a stable control-rate update for spectral amplitudes. Smooth target values to avoid zipper noise when a control changes during a held note.

## 3. Generator state boundary

Generator A and Generator B must be represented as separate state objects. Each owns:

- twelve partial phase accumulators;
- its own spectral controls and smoothed targets;
- its own motion phase/state;
- its own output level;
- its own discrete interval relationship to the played note.

Shared immutable tables are acceptable. Shared mutable phase, envelope, or modulation state is not.

The generator should expose a narrow internal interface: initialize/reset, set target parameters, handle note lifecycle, and render a bounded block into a caller-provided buffer. It should not know about the host plugin ABI, JSON, browser UI, or preset file format.

## 4. Harmonic Matrix boundary

The matrix receives the two generator signals or their bounded spectral representations and produces one signal for the next stage. Its first implementation should be deliberately small.

A candidate first mode set:

1. **Blend:** controlled cross-combination of the two sources, with a response distinguishable from a simple linear level crossfade.
2. **Interlock:** spectral emphasis derived from the relationship between corresponding partial families.
3. **Difference:** a bounded nonlinear or phase-sensitive interaction that creates new spectral content, with explicit headroom management.

These are design candidates, not implemented modes. Before choosing a mode, prototype it offline and test whether it adds a useful sound rather than merely raising level or creating uncontrolled distortion. Do not expose a mode selector until each mode has its own test and audible example.

The matrix must not require a large dynamic spectral-analysis transform in the audio callback for its first version. Prefer bounded per-partial or oscillator-domain calculations when they produce the desired behavior.

## 5. Resonance and modulation

The Resonance Chamber is a distinct post-matrix stage. Its state and coefficients must remain finite for every legal parameter value. Smooth cutoff and resonance targets, test impulse response and sustained tones, and include high-resonance worst cases in stress renders.

The modulation engine should be a fixed-size table of sources and destinations. A destination is an explicit enum or validated index—not an arbitrary string lookup in the audio callback. Modulation depth is bounded, summed modulation is clamped to a documented range, and parameter updates are transferred safely from the control side to the audio side.

Do not create a general-purpose patch-bay framework until a small fixed architecture proves necessary. The initial two-LFO design should be easy to inspect and cheap to execute.

## 6. Voice architecture is a separate milestone

The current local implementation is a single voice. Do not describe it as polyphonic. Polyphony requires a voice allocator, per-voice generator and envelope state, note ownership, note-off matching, voice stealing, and a measured memory/CPU budget.

Before adding multiple voices:

- define maximum voice count as a compile-time bound;
- test repeated note-on, overlapping notes, note-off ordering, all-notes-off, and voice stealing;
- ensure every voice is reset without stale partial or envelope state;
- benchmark the worst-case active voice and partial count on Move.

Unison is a separate feature with its own cost model. It must not be used as a synonym for polyphony.

## 7. Parameter evolution

The current compact parameter set is a prototype, not the final public parameter ABI. When Generator B and the matrix are introduced, design the complete parameter grouping before changing parameter order. Treat generated parameter IDs as ABI-sensitive.

Recommended group direction:

- **ORIGIN:** shared performance and output controls.
- **GENERATOR A:** source A spectral structure.
- **GENERATOR B:** source B spectral structure and interval.
- **MATRIX:** interaction mode and amount.
- **CHAMBER:** filter character and response.
- **FIELD:** modulation sources and destinations.
- **TEMPORAL:** envelopes and articulation.
- **PROCESSING:** effects and stereo field.

Only create groups that contain implemented parameters. Keep the first eight hardware encoder assignments focused on the most playable controls; deep editing belongs in the Remote UI.

All discrete oscillator pitch and transpose choices must be generated from an explicit allowed set whose semitone offsets are multiples of seven or twelve. Do not approximate this with a continuous numeric slider.

## 8. Required tests for each milestone

### Spectral voice integrity
- independent partial phase remains continuous through phase wrap;
- output contains no NaN or infinity at legal extremes;
- silence after release reaches the documented noise floor;
- changing each spectral control produces the expected measurable difference;
- output remains within the clipping/headroom contract;
- pitch remains stable when morph and motion are changed.

### Dual generator
- A and B can be configured independently;
- changing B does not alter A's state;
- octave/fifth relationships produce the expected frequency ratios;
- reset and note lifecycle are deterministic.

### Harmonic Matrix
- every mode differs from simple level blending;
- amount controls are monotonic where specified;
- extreme settings remain bounded;
- matrix bypass is transparent within tolerance.

### Resonance and modulation
- filter response is stable across parameter extremes;
- modulation destinations are validated;
- modulation cannot push a parameter outside its safe domain;
- parameter changes during sustained notes do not produce pathological discontinuities.

### Device validation
Host tests and offline renders are necessary but not sufficient. Cross-compilation verifies the target build. Only measurements and listening on actual Move hardware establish device performance and playability.

## 9. Engineering decision record

Do not optimize for maximum feature count. Optimize in this order:

1. phase continuity and deterministic state;
2. a recognizable and controllable spectral voice;
3. a second genuinely independent source;
4. matrix interaction that contributes a new musical dimension;
5. resonance and temporal expression;
6. measured performance headroom;
7. polish, presets, and expanded effects.

The machine's originality must come from the way its sound is generated and controlled—not from labels, panel graphics, or a long feature list.
