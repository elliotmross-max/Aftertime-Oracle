# Sequencing and per-step control study

This note captures the workflow Aftertime needs from performance sequencers: live input, step entry, parameter locks, microtiming, chance and track-specific loop length should behave as one event system.

## Useful sequencing behaviors

- Separate live recording, grid entry and step editing; make quantization optional and disabled by default.
- Use a note trig, a lock-only trig or a combined view. Let a selected trig carry parameter locks without hiding the note.
- Store signed microtiming, gate length, ratchet rate, ratchet count, velocity shape, probability and cycle conditions per event.
- Allow each lane its own length and playback rate while retaining a master reset or scene boundary.
- Show the page, playhead, hit state, lock state and current lane on the Move LEDs and Remote Studio grid.
- Provide multiple 16-step pages for sequences longer than one bar. Make odd meter and uneven bar lengths explicit rather than silently rounding to 16.
- Undo, copy, clear and duplicate operations must include the same notes and automation data visible in the editor.

## Current Aftertime limits

The current source stores 16 steps per track, uses one 16-step page and supports loop length from one to sixteen steps. Ratchet, chance, timing offset, condition, gate and velocity currently attach to selected-track steps; drum events do not yet store a full independent expression record per pad lane. Multi-page patterns, arbitrary time signatures and full arrangement capture require a versioned project format shared by DSP, Move LED state, browser editor, persistence and undo.

The proposed page model should keep the same 16 physical Move buttons and change only which 16 absolute steps they represent. Page switching must not jump playback. On the browser, the sequencer and clip/arrangement views should show timing and locks together.
