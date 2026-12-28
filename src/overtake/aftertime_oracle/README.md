# AFTERTIME ORACLE Overtake

Four synth or drum tracks and the Stargate audiovisual Remote Studio for Schwung on Ableton Move.

Drum tracks now default to **Oracle Rack**: 16 distinct synthesized voices organized around Move's 16 pads, with per-pad machine selection and named sections for machine, amp/exciter, wavetable/fold, EQ/dynamics, LFO and audio FX. Hitting a pad follows the selected voice through the encoder pages. Oracle Rack uses its own synthesis code and does not run another instrument's operating system or firmware.

Read [the performance manual](manual.html) or [the PDF](manual.pdf). The module uses its own DSP rack. PHANTOM MATRIX remains a separate instrument.

From the repository root, run `node scripts/build-overtake.ts` with an AArch64 Linux compiler, Zig or Docker available. The resulting archive is `dist/aftertime-oracle-module.tar.gz`. Install it as an Overtake package using the installer appropriate to your Schwung version.

Remote Studio visual rendering and clips run in the browser. MP4 capture can use the Schwung mirror PCM stream or a computer audio input. See the manual for requirements and limitations.

Open the full Remote Studio through Schwung Manager at `http://move.local:7700/api/remote-ui/module-assets/aftertime-oracle/web_ui.html?schwungStandalone=1&tool=1`, or open `move.local:7700/remote-ui` and choose the Tool tab. Manager serves the page and Remote API; Aftertime starts no separate server. See [`REMOTE_UI_LOCAL_SERVER.md`](../../../docs/REMOTE_UI_LOCAL_SERVER.md) for status meanings and troubleshooting.

Remote Studio includes separate **Open Synth Window** and **Open Drum Window** editors. They open focused, resizable browser windows for detailed patch and drum-rack work while staying linked to the same Move state. The browser window can be dragged to another monitor using its title bar. If the embedded host blocks a popup, use the fallback link and move the new tab into a window.
