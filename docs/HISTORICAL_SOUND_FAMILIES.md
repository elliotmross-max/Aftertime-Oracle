# Historical sound families

AFTERTIME ORACLE uses historical instruments as broad design prompts for original patches. The named families share the Oracle engine and its existing sound controls; they do not reproduce a specific instrument, firmware, ROM, factory preset or proprietary effect.

## What the references suggest

| Reference | Useful design idea | Oracle application |
| --- | --- | --- |
| Native Instruments KORE 2 | Sound Variations were eight parameter states that could be recalled or morphed as one performance gesture. The variations could carry sound, effect and mixer changes. | Morph slots capture complete Oracle instrument snapshots and blend their mapped controls. Preset families provide named starting points for those slots. |
| Nord Modular G2 | Patch building blocks, broad signal routing and morph groups made depth navigable from a compact set of hardware controls. | Patch Bay makes audio and modulation routes visible; related sound parameters stay under named Move pages with eight encoders each. |
| Nord Drum and classic modal percussion | Percussive tone can come from resonant modes and physical excitation, from synthetic to acoustic-like. | Modal, resonant, impact and physical-object kit recipes use Oracle’s own drum engine controls, with noise treated as an optional exciter rather than the default body of every voice. |
| Vintage ROM archives | They help identify instrument families, product eras and architecture when researching discontinued hardware. | The preset naming and sound-design study use broad history and published descriptions. ROM images and firmware data are not copied into the project. |
| Schwung Melodee Move | Keeping Move’s printed control meanings and navigation conventions makes a custom instrument easier to learn. | Preset categories, track focus, jog navigation and parameter pages remain consistent between the Move display and Remote Studio. |
| Harmonic Thread | Algorithmic voices can span struck metal, bass, air and synthetic kits without depending on sample playback. | Original preset recipes cover multiple synthesis roles, including spectral, wavetable, FM, additive-like partials, resonant plucks and evolving textures. |
| The Usual Suspects | Distinct engine families, recognizable patch categories and a focused patch workflow make a broad instrument set approachable. | Oracle groups its own sound recipes by character and keeps each family inside the same browsable, eight-encoder engine. It does not copy their emulation code or patches. |
| Schwung Model-72 | Circuit modeling is a distinct implementation technique that requires circuit-specific research and validation. | Oracle uses a general analog-mono-inspired recipe family. It does not claim to emulate Model 72 or its circuit behavior. |
| L2Move and Schwung Kit Builder | Drum-rack utilities benefit from role-based organization, quick auditioning, selective replacement and predictable kit slots. | Kit families organize distinct role recipes and retain the 88-pad rack workflow. User samples can still be imported and sliced separately. |

## Preset library in this build

The factory bank contains 404 synth voices and 160 drum kits. Synth categories include Analog Mono, Poly Vector, FM / Ratio, Formant / Voice, Granular Memory, Additive Organ, Modular Drift, Physical Pluck, Tape Ensemble, Early Digital, Radio / Signal and Cinematic Hybrid. Each recipe populates the engine’s oscillator, second oscillator, envelope, filter, wavetable, spectral, modulation and stereo controls. Categories name a sound-design direction, not a hardware device.

Generated sounds use the current engine’s deterministic seed path. The Remote Studio gives the result a family-led title and stores the seed so the Move DSP can reproduce it. Factory presets use the same category list and indices on Move and in the browser. ARP Tones presets turn on the built-in arpeggiator at load. Clavi-inspired Keys and Mallet-inspired are explicitly recipe names: the current voice engine does not provide a calibrated Clavinet string or acoustic bar model.

## Research references

- [KORE 2 User Manual: Sound Variations](https://www.fullcompass.com/common/files/12789-NativeInstrumentsKore2UsersManual.pdf#page=85)
- [Nord Modular G2 specifications](https://stage.nordkeyboards.com/legacy-products/nord-modular-g2/specifications/)
- [Nord legacy products](https://www.nordkeyboards.com/legacy-products/)
- [Nord Modular G2 review and module groups](https://www.soundonsound.com/reviews/clavia-nord-modular-g2)
- [DBWBP synthesizer EPROM archive](https://dbwbp.com/index.php/9-misc/37-synth-eprom-dumps)
- [Series Circuits vintage synth ROM archive](https://seriescircuits.com/vintage-synthesizer-rom-archive/)
- [Schwung Melodee Move](https://github.com/keremimo/melodee-move)
- [Harmonic Thread](https://github.com/OnjLouis/harmonic-thread)
- [Schwung Model-72](https://github.com/sd88me/schwung-model72)
- [L2Move](https://github.com/manuz888/L2Move)
- [Schwung Kit Builder](https://github.com/sd88me/schwung-kit-builder)
- [The Usual Suspects](https://theusualsuspects.io/)
- [Absynth 5 end-of-sale notice](https://community.native-instruments.com/discussion/6034/end-of-sale-for-absynth-5-official-statement-faq)
- [Absynth 6 return](https://ra.co/news/84202)

Absynth is a good example of why “discontinued” needs a version-specific label: Absynth 5 was discontinued, then Absynth 6 returned. The archive families above are not named as direct Absynth presets.
