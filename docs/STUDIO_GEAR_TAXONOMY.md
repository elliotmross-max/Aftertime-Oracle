# Studio gear taxonomy

This guide explains the Remote Studio browser’s organization. Names and skins are original to AFTERTIME ORACLE. The sound vocabulary draws broadly from the evolution of instruments, studios and recording practice without naming a specific product as its basis.

## Browser groups

| Group | What it loads | Where to continue editing |
| --- | --- | --- |
| Synth instruments | Original oscillator, wavetable, spectral and additive voices | Synth pages on Move or the Synth window |
| Drum kits | A complete 88-pad synthesized kit | Drum pages on Move or the Drum window |
| Sampler / breaks | Sample Rack, file import, Audio In capture and break slicing | Sound / Sampler and the selected pad track |
| MIDI FX | Note-rate, scale, velocity, swing and quantization controls | Sound / MIDI FX |
| Amp / front end | Short insert chains for input color, drive and tone | Selected track’s insert slots |
| Channel strips | Compact input, tone and dynamics profiles | Track insert slots and mixer |
| Insert FX | Individual audio effects and compound insert chains | Four serial insert slots per track |
| Returns / master | Shared return colors, performance transitions and master curves | Mixer / Master |

The browser is folded by default. Search narrows the current groups; selecting a card shows its signal path and controls. Load Profile applies the selected preset to the selected track, insert slot, return or master section. **Open Sampler** and **Open MIDI FX** take the user directly to their working pages.

## Honest implementation boundaries

Synth profiles use the current Oracle oscillator, envelope, filter, spectral and modulation blocks. Drum kits use Oracle’s own drum synthesis and processing. Sample Rack plays user-loaded or recorded audio. Amp and strip profiles are short DSP chains, not measured cabinet impulses or component-level circuit simulations. Return and master profiles set existing controls; a profile does not imply a new algorithm unless the browser says so.

The current sampler supports one-shot pad samples, trimming, transient or grid slicing, pad mapping and sample transfer through the local relay. It is not yet a full multisample keyboard instrument. Audio In records into the sampler or looper; it is not itself a sampler instrument. These boundaries are repeated in the performance manual.

## Interface direction

Use clear device roles, familiar signal flow and small named parameter pages. Keep the artwork as a light skin layer so that contrast, meter visibility and parameter access remain clear. More distinct DSP and richer sample-instrument behavior can be added without changing the browser’s group structure.
