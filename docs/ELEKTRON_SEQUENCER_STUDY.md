# Elektron sequencing study for AFTERTIME ORACLE

This note records the sequencing behaviors worth borrowing from Elektron instruments and maps them to the current Aftertime code. It is a design reference, not a claim that Aftertime already implements the complete feature set.

## What the references do

### Analog Rytm MKII

- **Separate drum tracks.** Each of its 12 drum tracks owns a sound and a sequence. In Advanced Scale mode, tracks can use independent lengths and playback scales. A master length controls the point at which the pattern’s tracks restart; this lets short and long lanes drift against one another.
- **Three ways to enter events.** Grid mode places trigs on the 16-button page. Live mode records pad playing and parameter changes while transport runs, retaining performance timing unless live quantization is enabled. Step mode inserts a note at the selected step and advances.
- **Two event kinds.** Note trigs play a sound. Lock trigs apply parameter changes without retriggering it. Both can be sequenced and edited on the grid.
- **Per-trig timing and repeats.** Microtiming can move an individual trig on either side of the grid. Retrig has a rate, duration and velocity curve; a per-step retrig can override the active track’s default. The manual lists rates from 1/1 through fine subdivisions up to 1/80, including triplet-friendly values.
- **Probability and conditions.** A trig can use an X-percent chance, fill state, previous/neighbor trig result, first-cycle condition, or A:B cycle condition. A condition is evaluated at that track’s cycle, not as a random substitute for the whole sequence.
- **Deep parameter locks.** Holding a trig and moving an encoder stores parameter values on that event. The manual says the lock system covers the parameter pages and trig settings; it shows which parameter banks contain locks. Locks can also be recorded live.

### Machinedrum

- Parameter locks cover synthesis, track effects and routing. In Grid mode, hold a trig and change one or more controls; clicking an encoder can lock its current value. Lock indicators make the edited step and parameter state visible.
- A locked value is an event snapshot. It takes effect on its trig and returns to the stored base value at a later trig that does not lock that parameter. A slide can connect two locked values over the interval to the next relevant drum trig.
- The practical lesson is that automation is part of a trig’s sound and timing record. It is not a detached timeline that happens to run beside the drum sequence.

### Tonverk

Tonverk makes the long-page requirement concrete: its manual specifies up to 256 steps across 16 pages of 16, page selection, and a choice between pattern-wide and per-track length/speed. It can loop selected pages. It also separates the visible sequence lane into Notes, P-Locks, or Notes + P-Locks; note trigs and lock-only trigs have distinct LED states. It supports per-trig microtiming, ratchet rate and velocity contours, and lock changes during live recording. This is the closest reference for Aftertime’s requested long paged sequences and effect automation.

## Aftertime code audit

The current DSP has a fixed `SEQ_STEPS` value of 16. Synth notes, drum pad hits, locks, LFO locks, visual locks and project/undo snapshots index that fixed array. The drum hit grid can address many pad numbers, but the trig expression is stored as two lane-wide sets (synth and drums), not one set per drum pad.

Current expression behavior is narrower than Elektron:

- Ratchet count is 1–8 and is shared by all drum hits on the same drum-track step. There is no per-trig rate menu or velocity contour.
- Chance is stored per synth step or drum-track step, not per drum-pad lane.
- Conditions are a small cycle selector (1-of-2, 2-of-2, and positions in a four-cycle loop). Fill, PRE/NEI, and first-cycle conditions are absent.
- Timing offset is a late-only percentage of the current step. Negative microtiming is not represented.
- Gate and velocity expression are lane-wide, so two pads triggered together cannot have different gate/velocity expression on that event.
- Drum pad sound/fold/variant locks exist separately, but a complete sparse map of all instrument, insert, send, mixer and visual parameters per pad event is not present as one event object.
- Sequence lengths are 1–16. There is no absolute step index, page selector, odd meter model or arbitrary lane scale.

Current free/unquantized live recording is the right default to preserve. Grid snapping should remain optional and should be usable at recording time and as a later edit. The current project format is versioned; changing the sequence model needs a new version that maps existing 16-step patterns to page 0 and supplies neutral defaults for new event fields.

## Proposed event model

Use four independent track sequences. A synth track has a melodic lane; a drum track has one lane per pad. A lane stores a sequence length, playback scale, and its own ordered events. The project may set a master meter and restart length independently of each lane’s length. The long pattern should support at least 256 steps (16 pages of 16) with a view window on one page at a time. Avoid an arbitrary upper limit if the Move memory budget allows a compact sparse event format.

Each event should have:

1. **Kind:** note/hit, lock-only, or rest. The sequencer view can filter Notes, Locks, or both, with distinct LED states for a hit, a lock-only event, both, and the playhead.
2. **Note payload:** pitch or pad, velocity, and gate.
3. **Time:** signed micro-offset in ticks or a normalized subdivision, plus ratchet rate and duration.
4. **Repeat contour:** ratchet velocity curve and optional accent pattern.
5. **Condition:** probability plus one condition selector (`always`, `fill`, `not fill`, `previous`, `not previous`, `neighbor`, `first`, `not first`, or `A:B`). Keep probability separate from cycle conditions so they can combine.
6. **Locks:** a sparse list keyed by stable parameter ID and value, with optional slew to the next lock.

The audio engine should evaluate a condition once when it reaches the event, then schedule ratchet sub-events without rerolling chance for each sub-hit. Pattern-cycle counters belong to each lane. The previous-trig result is also per lane. Retrigger subdivisions should derive from the lane’s scaled step duration. A late or early event must not cause another lane to shift phase.

## Move and Remote Studio interaction

- Keep the existing stock-shaped 16 physical step buttons. They show the current page, note/hit state, lock state and playhead. Page switching changes only the view, never the transport cursor.
- When a drum pad is selected, the step row becomes that pad’s lane. The selected pad immediately focuses its sound pages on the eight encoders.
- A quick step tap toggles its note/hit. Hold step + encoder writes a parameter lock. Hold step + jog click opens event detail for ratchet, chance, condition, signed timing, velocity and gate. This avoids stealing Shift + step’s stock Move shortcuts.
- Shift + arrows or jog rotation changes sequence page; Shift + click can open page/meter options. The page number and current absolute bar stay visible while editing.
- Remote Studio mirrors the same lane and page. It shows a full 16-step editor, a compact lane list and per-event lock badges together. A selected event’s parameters appear in a focused inspector, with live value changes and a clear single-lock / clear-event / clear-lane action.
- Live recording stays free by default. `Record` arms events and locks. An optional grid and strength snap recorded time; a separate quantize command applies to an existing selection without changing the default recording behavior.

## Migration and acceptance checks

This feature is a sequencer rewrite, not a UI-only change. The implementation must update DSP event storage and scheduling, browser and Move editing, LED page rendering, lock telemetry, undo, project save/load and the manual in one compatible project-format migration.

Acceptance cases:

- Create a 256-step lane, navigate all 16 pages, and verify an event on step 255 survives save/reload and undo/redo.
- Set separate lengths for two synth tracks and for several drum pads; confirm each loops independently while shared transport remains aligned.
- Use 7/8 and a non-multiple lane length; verify the master cycle and lane phase behave as designed.
- Record notes and locks with quantization off, then with several snap grids and strengths; compare timestamps and ensure no accidental quantization occurs by default.
- Lock different parameters on two pads at the same absolute step; each pad must play its own sound/FX values and restore base values on the next unlocked event.
- Combine chance with a cycle condition and fill. Confirm decisions are stable within the cycle and ratchets do not reroll.
- Test early and late microtiming, ratchet rate and duration, velocity fade-in/out, gate lengths, and the interaction between adjacent steps.
- Run all four tracks at long lengths with the maximum planned locks while monitoring CPU, audio underruns and memory on Move.

## Sources

- [Elektron Analog Rytm MKII User Manual, OS 1.74](https://www.elektron.se/media/2026/10/Analog-Rytm-MKII-User-Manual_ENG_OS1.74_260930.pdf) — sections 11.3–11.12 (grid/live/step, retrig, scale, locks, conditions).
- [Elektron Machinedrum User Manual, OS 1.63](https://www.elektron.se/wp-content/uploads/2024/09/machinedrum_manual_OS1.63.pdf) — Pattern Sequencer, parameter locks, slide locks.
- [Elektron Tonverk User Manual, OS 1.5.0](https://www.elektron.se/media/2026/11/Tonverk-User-Manual_ENG_OS1.5.0_261125.pdf) — sequencer, parameter locks, trig conditions and per-track scales.
