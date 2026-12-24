# Claude handoff: AFTERTIME ORACLE

## What the project is

AFTERTIME ORACLE is Moongriffin’s Ableton Move / Schwung Overtake module: a four-track audio instrument and sequencer paired with Stargate, a real-time audiovisual instrument. The four slots can hold synths or drums in any combination. Move hardware should retain familiar stock Move actions where possible: track selection, pads, 16-step sequencing, transport, Shift shortcuts, eight encoder banks, jog navigation and the host’s exit commands. Remote Studio exposes the deeper synthesis, mixing, sampler, visual and recording controls.

The instrument side is intended to combine a polyphonic spectral and wavetable synth with distinct drum synthesis, sample racks and slicing, per-track inserts, sends, master processing, automation and performance FX. The visual side is Stargate: audio-reactive procedural scenes, touch gestures, visual clips and automation, media layers, palette and global FX, environmental travel, still capture and 16:9 MP4 output with Move audio.

The design goal is a powerful experimental instrument with quick, familiar Move operation. New controls should be grouped into clear sections, each encoder bank should have a useful purpose, and the preview should stay easy to see while editing. The graphics and DSP must remain practical on Move and in a browser.

## Current build focus

Version 0.20.14 added a dedicated physical-model drum engine based on six damped resonators. It includes membrane, stretched-skin, plate and bar material responses, with pitch, decay, stiffness and restrained strike-noise controls. The engine is available in the browser selector and via K4 on the Move track page. Stargate preview sizing has Compact, Balanced, Large, Custom and Hidden choices; the bottom-right grip sets a custom size. Shift + Step 13 is reserved for the Schwung resume shortcut.

Version 0.20.15 moved Travel to its own top-level Stargate section, separated Space from Flying, and made Travel mode selection activate its visual scene. Version 0.20.16 fixes the Stargate WORLD page: the Environment / World Generator controls were outside the page switcher's search root, so no WORLD page could mount them. Version 0.20.17 puts the package version on the Move startup screen and ends the brief logo animation with a pixel ember / smoke / drip dissolve. The version is injected from `module.json` at build time. The wavetable drum engine, per-pad table selectors, Drum Fold page and parameter locks are still present; sound quality remains a listening issue rather than a missing feature. The full suite passed, v0.20.17 was installed, Move restarted, and the device manifest, build label and DSP hash were checked. Remaining source, hardware, audio, GUI and release gaps are in `docs/REQUEST_AUDIT.md`.

Automated tests cover the DSP, engine selection, sequencer, Shift legends and browser controls. They cannot replace listening to the kits on the Move or verifying LED and volume behavior on the actual hardware. The volume touch path still needs a direct hardware check after Overtake is re-entered; the desired behavior is that ordinary volume touch/turn remains volume, and only Shift + volume touch + jog click exits.

## Review question

Please review the control architecture and drum implementation for likely Schwung compatibility or usability problems. In particular, does the dedicated six-mode resonator voice provide a credible physical-model percussion foundation for this module, and what would you change first to make it more expressive without making it noisy, CPU-heavy or difficult to edit from Move’s eight encoders? Also flag any cases where our current Move-like Shift, knob, jog or LED behavior conflicts with the Overtake host.


Version 0.20.18 exposes the entire 43-mode Stargate shader bank in the browser and Move controls. It adds an audio-reactive PSYCHEDELIC OVERDRIVE composite plus presets for molten transmission, film damage, light storm and vortex afterimage. Automated coverage checks the mode range, shader branch and preset parameter dispatch. The build is installed on Move. A stale `aftertime-oracle.previous` copy was removed from the scanned Overtake folder; exactly one matching manifest remains and rollback copies are stored in the separate module-backups folder.
