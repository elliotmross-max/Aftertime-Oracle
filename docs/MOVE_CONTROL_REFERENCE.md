# Move control reference for AFTERTIME ORACLE

Aftertime should keep sound-making immediate on the physical Move surface. The browser is for the visual field, detailed editing and file management. This reference separates the host’s native actions from the commands that an Overtake module can implement itself.

## Physical controls in this module

- The four track buttons select a track; pads play notes or drum sounds.
- The 16 step buttons edit the current page. The OLED shows the selected section and eight encoder labels.
- The jog wheel moves between named sections; clicking opens or confirms the highlighted item.
- Holding Shift exposes the shortcuts that Aftertime can handle. The host still owns system setup and its escape chord.
- Double-tapping a track button opens the matching synth or kit browser. Jog through choices, audition on pads, click to load; Back cancels.
- On a drum track, playing a pad follows its sound into the current parameter section. Jog pages expose the pad’s available synth, envelope, filter, wave/fold, EQ and effects controls.
- Hold a step while turning the jog to edit note or gate length; hold a step while turning an encoder to record a lock.

## Monochrome OLED rules

Move's 128×64 display is an instrument panel. Every screen should answer, in this order, **where am I**, **what do the eight encoders do**, and **what is changing now**. Keep parameter order and label positions stable between pages. Use short text, large values, one highlighted selection, clear outlines, and sparse animated marks for the playhead, envelope, modulation or spectral orbit. Do not depend on hue, tiny diagrams, dense waveforms, high-frequency hatching or repeated flashing. A selected item can invert; other items should remain quiet. Any animation needs a static state that still explains the control.

The current source adds a **MOVE DISPLAY** page with five modes: **MASTER SCOPE**, **WAVE ART**, **ARCHIVE**, **FIELD LIVE** and **DANCE CLOCK**. Archive has eight procedural monochrome motifs; Field Live renders a compact form from the selected visual scene; Dance Clock animates simple movement silhouettes against the project tempo. Its K1–K8 labels are mode, form, amount, motion, trace, strobe response, trail and visual link. The source mapping has a regression check; the physical display still needs a real Move review for legibility, animation stability and encoder response.

### Parameter page order and Remote Studio focus

The source now orders the synth banks as **Global → Oscillators → Envelopes → LFO / Mod → Voice → Drone / Layers → Wavetable → Spectral → Spectral Orbit → Audio FX**. The drum **Global** bank is track-aware: encoders 1–3 are the selected pad's filter, 4–7 its EQ and dynamics, and 8 its send. Voice, Pad Envelope and Pad LFO pages follow the selected pad. Indexed drum voice parameters resolve to the matching Voice encoder; the synth's **Voice Mode** stays on the synth Voice page.

Remote Studio's **FOLLOW MOVE** tracks page, encoder focus and track type, including focus changes while staying on one Move page. **SHOW ON MOVE** sends the clicked control to its page and encoder. Move's audio and visual performance pages open the corresponding browser surface and focus the matching macro. Browser smoke checks pass at desktop and phone dimensions. These mappings are source-only until installed and exercised on the Move; knob labels, display values, physical LEDs and page navigation still need hardware acceptance.

Move's native buttons and jog should reveal deep pages without asking the user to reach for the browser: section selection, jog paging/click, Shift actions, documented multi-button chords and the directional page controls. Every chord needs a visible legend while Shift is held and an obvious Back path. The eight encoder labels must reflect the selected page immediately, and pad/step/encoder activity should remain visible while playing.

## Instrument morph and vector source

The Morpher begins from the current synth or kit sound. Click the jog on Morph to randomize eight related variations; encoders 1–8 then blend toward each variation. Pitch remains fixed, with only the existing octave/fifth-safe tuning paths allowed. Use the second page to inspect the eight levels. This workflow is separate from the vector oscillator source: vector synthesis blends multiple waveform or spectral sources across an X/Y field, with an optional orbit that scans the field at a free or tempo-synced rate.

## Sequencing model and limits

The current source defaults new patterns to one 16-step bar. Quantization defaults off; the grid and strength controls can be enabled when desired. Current project storage still uses 16-step arrays, and drum step expression is shared at track level rather than stored independently for every pad lane. Multiple pages beyond 16 steps, arbitrary time signatures, independent track lengths and full arrangement recording remain development work.

The Move LED legend is emitted through Schwung’s button-LED API. The module does not draw the printed icons. Automated source tests can verify button messages and mappings, but physical lighting, timing and button feel require a live Move acceptance test.

## Host features and module scope

The module includes tempo, groove, scale/root, arpeggiator/repeat, velocity, undo/redo, clip-length and step-edit controls where the host API permits. Device-wide Wi-Fi, firmware, MIDI setup and native Set management remain host functions. Exit Aftertime before opening system setup. The manual marks every shortcut that is host-owned or currently unavailable so a new user is not sent into a dead menu.
