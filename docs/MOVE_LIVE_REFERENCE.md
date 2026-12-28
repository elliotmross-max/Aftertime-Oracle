# Move live reference check

The first section is a read-only baseline captured on 2026-12-27 while Fever Dream was loaded as a reference Tool. It is historical evidence and does not describe the current installed Aftertime version. The dated 2026-12-28 update at the end supersedes its version and server statements.

## Device and Schwung Manager

- Schwung Manager reports host version **1.12.0**.
- The Modules page contains exactly one Aftertime Oracle entry: **0.20.38**, category Overtake, author Moongriffin. The detail page labels it `up to date` relative to the Manager's available catalog. This is the installed/catalog state, not the local source version.
- A read-only SSH check confirms `/data/UserData/schwung/modules/overtake/aftertime-oracle/module.json` is **0.20.38**. The only other matching item under the active Overtake folder is an empty hidden `.aftertime-oracle-stage-0.20.26` directory; it has no manifest or files, so it is not another registered module. Older archives and backups live separately and were left untouched. No Aftertime process is loaded.
- SSH reports Linux `aarch64` on a PREEMPT_RT kernel. The device reported 1.8 GiB total memory, 1.2 GiB available, and no swap at the time of inspection. The installed v0.20.38 `dsp.so` is 1.1 MiB. There is no live Aftertime CPU measurement because the module is not loaded.
- The installed Fever Dream Tool manifest is version **0.1.0**, `component_type: tool`, `standalone: true`. Its standalone page at `http://move.local:7730/` returned HTTP 200, and its `/engine` endpoint reported host `move`, version `0.1.0`, commit `8c96501`. It is currently the loaded reference Tool; the page says it controls the Move engine. The screenshots below are captures of that remote page at 1920×992. They are reference evidence, not Aftertime screenshots or an Aftertime acceptance result.
- The RemoteFM1 Tool is installed at `/data/UserData/schwung/modules/tools/remotefm1/`, version **0.7.0**, with its own standalone UI address. A direct attempt to use Manager's `POST /api/open-in-tool` for RemoteFM1 returned HTTP 401 (`sign in required`). I left Fever Dream running and did not generate a new Manager pairing challenge.
- A browser session can reach the local Fever Dream page directly, outside the Manager page, through port **7730**. This matches the standalone-server pattern the user pointed out. Aftertime still has no equivalent direct standalone browser server.
- Files and Config pages are reachable from the same Manager. The Files page shows existing `aftertime-oracle-projects`, `aftertime-oracle-samples`, and `aftertime-oracle-backups` directories. Their contents were not opened or changed.
- Controls currently reports no external CC bindings and no custom surface pages. Its description says incoming USB-A CCs can drive parameters and lists 16 MIDI channels; this does not establish a configured Aftertime MIDI route or a wireless input path.
- Config exposes host-owned Display, Audio, Screen Reader, Set Pages and Shortcuts groups. The visible shortcut choices include Long Press, Shift+Vol and Both; these are host settings and were not changed.

## Screen mirror and physical layout

- The mirror status reports `move 1-bit` at 1 fps. Its first canvas is the physical **128×64** monochrome display; a second canvas depicts the Move controls.
- An earlier mirror snapshot showed the sparse stock-set screen `Set 11` with a document icon, before Fever Dream was loaded. This pass did not capture the OLED after loading Fever Dream.
- No physical buttons, pads, encoders or jog controls were pressed during this pass. The captured screen is a baseline for size and contrast only, not proof of any Aftertime LED or parameter behavior.

## Consequence for the release queue

The local source is 0.20.40, while the single registered build is 0.20.38. The Manager's `up to date` label means its catalog does not currently offer a later Aftertime package; it does not mean the source tree is installed. Do not use the Manager's available update action for this project before the release gate is closed. The old installed module remains in place so the current set and user data are undisturbed.

Physical acceptance is still open: load a release-candidate build only after the code, source sweeps and documentation have passed the release gate, then verify the exact build, control mappings, display, LEDs, audio, sample paths and Remote Studio against this baseline.

## Fever Dream live UI observations

The separate `7730` page uses one pixelated canvas that fills the browser viewport. Its startup screen is a monochrome, text-led machine boot with an explicit Run action. After entering the page, I observed these views and selected existing controls only; I did not start transport, edit a clip, or change parameters:

- **Session:** left browser and search/filter categories, colored clip matrix, eight track columns plus returns/master, and a lower device area that can show the selected step sequencer, drum rack/pad editor, or instrument. The top strip keeps transport, tempo/key, view switching, CPU and Move connection visible.
- **Arrangement:** horizontal bar ruler and colored track lanes, with MIDI note events drawn inside clips. The lower device/clip area is retained when open. Selecting a track header can open a context menu, so view navigation and edit gestures need distinct, generous hit zones.
- **Mix:** one tall channel strip per track/return/master with vertical level meters and faders; it occupies the clip matrix area while the browser and lower device area remain available.
- **Instrument/return detail:** the selected synth panel shows four oscillator waveform cards, a mixer, filter, and mono/duo/para voice-mode controls. The return Delay panel exposes time, feedback, tone, width and dry/wet alongside return level. Both sit beside the step editor rather than replacing the overall workspace.

These observations give Aftertime concrete layout and feedback targets: keep the browser findable, preserve the three primary work views, let users see sequencer and selected-device controls together, and make the mix view one action away. They do not imply that Aftertime has implemented Fever Dream's independent clip model, eight-track routing or module-host behavior.

![Fever Dream Session view](reference/feverdream-live/session.png)

![Fever Dream Arrangement view](reference/feverdream-live/arrangement.png)

![Fever Dream Mix view](reference/feverdream-live/mix.png)

![Fever Dream synth device view](reference/feverdream-live/synth-device.png)

![Fever Dream return Delay view](reference/feverdream-live/return-delay.png)

## Aftertime install and local-server verification, 2026-12-28

This section supersedes the earlier installed-version and “no equivalent direct server” statements above. Aftertime Oracle **0.20.43** replaced the previous active build; the Overtake manifest, DSP and service are installed under the single registered Aftertime module directory. The Schwung Manager service is enabled and running with zero restarts. User projects and sample folders were not modified.

Fever Dream remains on port 7730. Aftertime's supervised service serves `http://move.local:7731/`, a separate full-browser Remote Studio route. A fresh GET returned the expected 302 asset redirect, then HTTP 200 and the installed `web_ui.html`; the direct health endpoint returned HTTP 200. A headless Chrome session reached MOVE LINK ACTIVE at 1440×900 and 390×844 without horizontal overflow or runtime exceptions, and clicking RANDOMIZE ALL changed the world seed. The local regression separately covers session-cookie forwarding, same-origin rejection and WebSocket round trip.

Remaining acceptance is hardware and browser interaction: confirm the user's Safari/Chrome and phone/tablet behavior, Move-to-browser page/parameter feedback, popup/fullscreen/reconnect, OLED and LED behavior, sound, worst-case timing and the one-hour soak. The port-7731 response proves the page is served, not that every feature or audio path is accepted on the device.

## Build 0.20.44 install and narrow-screen verification, 2026-12-28

Aftertime Oracle 0.20.44 replaced the prior sole active Aftertime module directory. The old directory and staged transfer archive were removed after installation; exactly one `aftertime-oracle` directory remains under Schwung's Overtake module root. Schwung restarted `aftertime-serve` as PID 1337, and `http://127.0.0.1:7731/__aftertime/health` returned `{"ok":true,"service":"aftertime-oracle","port":7731,"manager_port":7700}`.

A clean headless Chrome client opened `http://move.local:7731/` at 390×844. The page loaded as AFTERTIME ORACLE — Remote Studio and reached MOVE LINK ACTIVE without JavaScript exceptions. Top-level sections were SYNTH, SAMPLER and VISUALIZER. The eight nested Synth pages displayed in two columns, each button 174.5×40 px and within the nav bounds; the navigation's scroll width equaled its client width. Safari, tablet-specific behavior and physical Move-to-browser parameter changes are still not verified.

![Installed 0.20.44 Remote Studio at phone dimensions, with its page navigation visible](oracle-site/aftertime-remote-ui-mobile-0.20.44.png)

The same clean Chrome session opened the Visualizer area at phone dimensions. Its canvas measured 344×191.75 px, the global **RANDOMIZE ALL** button and one-minute automatic reset controls were present, and a click changed the environment seed from `174193` to `654688` with no JavaScript errors.

![Installed Visualizer on a phone-size browser, with RANDOMIZE ALL in view](oracle-site/aftertime-visualizer-mobile-0.20.44.png)
