# AFTERTIME ORACLE Overtake

Four synth or drum tracks and the Stargate audiovisual Remote Studio for Schwung on Ableton Move.

Drum tracks now default to **Machine Rack**: 16 distinct synthesized voices organized around Move's 16 pads, with per-pad machine selection and named sections for machine, amp/exciter, wavetable/fold, EQ/dynamics, LFO and audio FX. The pad-following workflow takes cues from [Schwung Machinemodule](https://github.com/sd88me/schwung-machinemodule); its Machinedrum engine, firmware and OS are not included or emulated by this original renderer.

Read [the performance manual](manual.html) or [the PDF](manual.pdf). The module uses its own DSP rack. PHANTOM MATRIX remains a separate instrument.

From the repository root, run `node scripts/build-overtake.ts` with an AArch64 Linux compiler, Zig or Docker available. The resulting archive is `dist/aftertime-oracle-module.tar.gz`. Install it as an Overtake package using the installer appropriate to your Schwung version.

Remote Studio visual rendering and clips run in the browser. MP4 capture can use the Schwung mirror PCM stream or a computer audio input. See the manual for requirements and limitations.

Remote Studio includes separate **Open Synth Window** and **Open Drum Window** editors. They open focused, resizable browser windows for detailed patch and drum-rack work while staying linked to the same Move state. The browser window can be dragged to another monitor using its title bar. If the embedded host blocks a popup, use the fallback link and move the new tab into a window.
