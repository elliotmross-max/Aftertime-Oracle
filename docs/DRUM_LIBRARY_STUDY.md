# Drum library study

## Method and limits

A local inventory of the user's T7 Music folder covered 471,861 files. A stratified selection of 703 candidate drum files was submitted to a waveform analyzer. 546 decoded and 157 did not. Some Ableton AIFF-C files use an unsupported encoding. The selection used path and filename labels, which can be inaccurate. No source audio or private filenames are included here. Native Instruments and Ableton labels were inferred from paths, including third-party content. A separate SoundIron collection could not be identified reliably.

A structural scan examined 3,999 candidate Ableton .adg files. It found 761 drum racks with branch presets, including 503 with 16 branches and 22 with 32. These are branch counts, not proof of the number of populated MIDI notes in each rack. Thirteen files could not be read. The scan also counted 7,308 AudioEffectGroupDevice tags and 901 SFZ files with 23,327 region tags. Tags can include nested devices and layers.

The Samples From Mars labeled subset had 24 decodable hits per category. Median time to peak was about 3.2 ms for kicks, 2.4 ms for snares and 1.8 ms for hats. Cymbals had a median measured duration near the 600 ms analysis cap. These measurements describe this selection and cannot establish a machine's complete behavior.

## Design implications

Build complementary kits around a shared character. Give each role its own excitation, attack, decay and spectral balance. Reserve most of the first 16 pads for different jobs and use later banks for useful articulations. Keep pitch movement in percussion envelopes where it helps the hit, and avoid tuning every pad as a melodic oscillator. Listen to the kit in a beat and check peak levels.

Samples From Mars describes both clean and processed recordings and the character added by sampling one machine through another. See [SP 1200 From Mars](https://samplesfrommars.com/collections/drum-samplers/products/sp-1200-from-mars), [SP 909 From Mars](https://samplesfrommars.com/collections/fl-studio/products/sp-909-from-mars), and [Lo-Fi Drum Machines](https://samplesfrommars.com/collections/recent-releases-1/products/lo-fi-drum-machines-from-mars). These are references for organizing and shaping sounds. Oracle's voices use its own synthesis code.

## Current implementation

Factory kits share a consistent first-bank role layout and use additional banks for alternate articulations. Thirty-two role profiles feed the 88-pad rack. Kits select different synthesis engines and processing settings. The roles include kicks, snares, claps, hats, cymbals, wood, bells, toms and digital percussion. Further sound-design work can add genuinely different physical models and audition comparisons.

The automated drum sweep checks signal energy and differentiation across engines and compares first-bank waveforms. These checks do not establish musical quality or substitute for listening on Move. Load a kit, play the first bank and compare the alternate banks at a safe listening level.
