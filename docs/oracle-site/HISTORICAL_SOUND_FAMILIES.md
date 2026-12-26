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

The factory bank contains 632 synth voices and 164 drum kits. Existing categories include Subtractive Mono, Poly Vector, FM / Ratio, Formant / Voice, Spectral Texture, Additive Organ, Modular Drift, Pluck Synth, Modulated Ensemble, Early Digital, Radio / Signal, Cinematic Hybrid, Pipe Organ, Orchestral Strings, MOOG LINEAGE, ARP, Roland and Buchla. The Moog Lineage has 58 original profiles; ARP, Roland and Buchla have 24, 32 and 18. The new library pass adds these ordered groups:

| New family | Count | Sound-design focus |
| --- | ---: | --- |
| ELECTROMECHANICAL KEYS | 13 | Short FM and spectral transients for tine, reed and plucked-key characters; pickup blend, attack and decay variants |
| ELECTRO-MALLET | 8 | Bar-like inharmonic partials, damped tails, piezo-like attack and moving spectral position |
| SYNTH WINDS | 8 | Breath-shaped envelopes, reed-like filtering, overtone balance and pressure-style dynamics |
| PERCUSSION VOICES | 8 | Pitched, short synth voices with separate resonant body, click, metal and sweep recipes; these are not kits |
| PLUCKED & TAPE KEYS | 8 | Short string-like attacks plus slowly moving ensemble-keyboard recipes; the tape-key profiles do not play Mellotron or Chamberlin tapes |
| KORG DESIGN ARCHIVE | 12 | Traveler-style filtering, vector and wave-sequence motion, FM, modeled-pluck and workstation-layer ideas |
| YAMAHA DESIGN ARCHIVE | 12 | Pressure-poly, FM, physical-air, vector, wave-memory and hybrid-layer ideas |

Electromechanical Keys includes the earlier Studio Vault **Mercury Tines** profile plus 12 new recipes. Every profile is encoded using the current oscillator, spectral, wavetable, envelope, filter, drive and stereo parameters and fits the existing eight-encoder Move pages. These profiles do not include hardware firmware, ROM contents, factory patches, audio samples or component-level circuit/physical models. The appended Korg/Yamaha families are architecture studies, not exact instrument emulations. The 164 drum kits remain unchanged in this pass.

Pipe Organ and Orchestral Strings also use the current spectral/additive engine. Pipe registrations change harmonic balance and envelope; stereo registrations pan adjacent played notes to opposite sides, while mono registrations center them. Other Studio Vault families include Analog Poly, Electromechanical Keys, Transistor Organ, Vector Synth, Radio Signal, Semi-Modular, Ratio FM, Spectral Ensemble, Tape Ensemble, Formant Pipe, Mono Ladder and Additive Organ. Categories name a sound-design direction, not a hardware device. These recipe names do not imply physical tape playback, granular playback, sampled EPROM data, or acoustic-object synthesis when those mechanisms are absent.

The Studio Vault has eight additional effect-rig profiles: multihead echo plus time drift, short-delay plus phase modulation, broadcast color, a high/low filter pair, soft/edge saturation, multihead echo into a tuned comb, a phase/chorus/tone chain and warm color into a grain buffer. They load serially into the four available insert slots and use existing DSP types. Names such as “plate shadow” describe a synthetic resonant tail; no new spring or plate convolution has been implemented. These are compact routing presets, not new component-level effects.

The Plugin Alliance / Brainworx notes emphasize per-channel circuit variation and detailed component modeling. Arturia's notes emphasize a recognizable main panel with a separate advanced workspace. Those are useful product and UI references; Oracle does not yet have component-level console, transformer, tube or compressor models, 72-channel tolerance variation, or those specific product interfaces. The eight new rigs use the same existing insert stages and parameter pages as the rest of Oracle.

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
- [Minimoog Model D Reference Manual](https://api.moogmusic.com/sites/default/files/2022-11/Minimoog_Model_D_Manual.pdf)
- [Moog DFAM official product and architecture page](https://www.moogmusic.com/synthesizers/dfam/)
- [Moog Grandmother Reference Manual](https://back.moogmusic.com/sites/default/files/2022-01/Grandmother_Manual_Version_2.pdf)
- [Moog Messenger official product and architecture page](https://www.moogmusic.com/synthesizers/messenger/)
- [Absynth 5 end-of-sale notice](https://community.native-instruments.com/discussion/6034/end-of-sale-for-absynth-5-official-statement-faq)
- [Absynth 6 return](https://ra.co/news/84202)
- [Wilmering et al., “A History of Audio Effects”](https://www.mdpi.com/2076-3417/10/3/791)

Absynth is a good example of why “discontinued” needs a version-specific label: Absynth 5 was discontinued, then Absynth 6 returned. The archive families above are not named as direct Absynth presets.
