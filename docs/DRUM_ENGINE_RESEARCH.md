# Drum engine audit and sound design

This note documents Oracle’s current drum architecture and the offline checks used to catch level, balance and differentiation regressions. It avoids claiming that algorithmic tests prove a kit sounds musically successful; final listening on Move is still required.

## Design targets

A useful kit has clearly different jobs: several kick shapes, snare and clap, closed and open hats, cymbal, shaker, rim or wood, no more than one or two toms, and a few unusual percussion or glitch voices. Noise should be an intentional component with its own level and envelope. Each pad needs a distinct excitation, spectral balance, transient and tail; changing pitch alone is not enough. Wave tables and folding are available as timbral options, but should not turn every drum into a tonal bell or broadband hiss.

A sampler kit is a separate option. It should accept individual files, organized folders and transient or grid slices, and keep samples editable by pad. The synthesized engine and the sampler should share the same rack, sequence, pad effects, sends and mix workflow.

## Current source

The factory bank contains 164 kits. The 16-pad first bank uses fixed role positions and the 88-pad rack exposes octave pages. The **Oracle Rack** engine uses role-specific recipes and per-pad parameters; the other selectable modes include modal, wavetable, FM membrane, ring, grain, pulse and physical/resonant approaches. The first 160 kits share a common engine mode and role layout, while the final four use the separate Impact Lab event recipes. This is a large preset bank, not 164 independently designed engines.

Every kit can be loaded from the Move kit browser and the Remote Studio. Individual pad sound selection is separate from whole-kit selection. Sample Rack and break slicing are available on the Remote Studio’s Sampler page. No external factory presets, ROMs, firmware or samples are bundled.

## Per-pad channel strip and rain / surface design

Each pad now owns an independent low-pass, high-pass, band-pass or notch filter, with cutoff and resonance controls on the pad’s first Move bank. Its filter state is shared by synthesized and sampled hits; the filter parameters can be locked per step and are stored with the project. That bank also maps pad low/high EQ, saturation, compression and send. The next banks continue into the voice, wave-fold, kit and modulation sections. Synth banks begin with common filter, drive, effect-send and level controls, then move to oscillator, envelope, modulation, voice and spectral detail. This follows the Move device-bank idea while keeping the most used controls in the first eight encoders.

Default kit-bus saturation has been reduced and changed to a dry/wet blend. Low Drive values should leave the kick transient mostly intact; distortion becomes an intentional control. This is a design change, not a claim that every kit is now mastered or loudness-matched. Numeric tests can verify response and headroom, while listening on Move is still needed to judge tone.

The physical basis for a rain texture is a cluster of independent impacts with varied timing, size and strike speed, each exciting a surface-specific resonator. A metal gutter therefore needs a controlled impact stream plus short, inharmonic plate modes; droplets on water need a distinct splash layer. Sparse impacts preserve transient detail, while a quiet filtered noise layer can suggest spray. The existing Impact Lab already has water-drop, splash and sheet-metal event voices, and each can feed a per-pad filter and the shared delay / space returns. A kit can sequence those voices separately to build the impression of rainfall without laying a constant broadband noise bed over the drums. This approach is grounded in physical-rain simulation work that distributes impact events and drop characteristics across surface responses.

## Offline profile and change in 0.20.37

The complete numeric sweep covers 2,624 hits (164 kits × 16 first-bank pads), recording peak and RMS profiles. In the baseline profile, the median closed-hat RMS was about 0.0075 versus about 0.1975 for the sub-kick. After the latest closed-hat transient/body change, its median RMS is about 0.0138; the sub-kick median remains about 0.1975. That raises the measured ratio from about 0.038 to 0.070. A dense 16-pad pass measured peaks of about 0.81 for a standard kit and 0.90 for the hottest event kit. These checks show a stronger hat signal and headroom in those test cases; they do not establish tone quality or overall loudness by ear.

The current automated sweep checks energy, variation and headroom across all 12 engine modes. The expanded test also checks a dense 16-pad mix and that the closed-hat transient clears a minimum energy threshold relative to the kick. The full kit bank is profiled offline, but the regression test does not render every kit simultaneously or grade the sound against its label.

## Next sound pass

1. Listen to each first-bank voice on Move at matched playback levels, then listen to the full kit in a beat.
2. Check each kit’s role map and eliminate repeated voices that differ only by tuning.
3. Adjust noise per role; preserve short kick/snare transients and give cymbals and glitch sounds a useful tail.
4. Compare isolated and dense playback, including the master meter, and lower voices that mask the mix.
5. Keep sample-based kits easy to load and make synthesized kit generation use the same role labels and browser flow.

A measured profile can reveal imbalance and clipping. It cannot certify that a kick, snare or kit sounds good.
