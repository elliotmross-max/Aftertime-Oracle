# Device browser and routing notes

The browser should make device roles visible before the user loads anything. Keep sound sources, MIDI processors, sample instruments, track audio effects and master/return effects in separate groups, with concise descriptions and signal-flow paths.

## Current Remote Studio organization

The folded **Instrument & FX Browser** is organized into Synth Instruments, Drum Kits, Sampler / Breaks, MIDI FX, Amp / Front End, Channel Strips, Insert FX and Returns / Master. Search narrows cards without triggering preview audio. Selecting a synth or kit shows its current details. Selecting Sample Rack opens the waveform and slice page; selecting Note Tools opens MIDI FX. Load actions apply to the selected track, insert slot, return or master section.

## Audio and MIDI order

MIDI processing occurs before the instrument. The instrument can be a synth, a drum rack or Sample Rack. Audio effects follow the instrument in the track’s serial insert slots; sends feed shared returns; the mixer routes tracks to master and master processing. Audio In is a source, not an instrument: it can feed the sampler or track looper. The File Deck is a browser audio source for performance and capture.

## Clear labels and CPU

A profile should say what it changes and whether it uses existing DSP. Do not call a filter curve a modeled preamp, a short delay a tape machine, or an oscillator recipe a physical model. Hide advanced or inactive controls until they are relevant. Keep bypass states explicit and show CPU-sensitive stacks as a set of stages. A preset should never silently audition when a user scrolls through the list.

The current catalog contains original Oracle profiles and shared project instruments/effects. Separate plug-in or external instrument hosts are not part of the Move build. A later desktop version can reuse these groups while adding a desktop-specific plugin wrapper.
