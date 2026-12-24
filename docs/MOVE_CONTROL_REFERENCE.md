# Move control reference

Study reference for AFTERTIME ORACLE Overtake. The [Ableton Move manual](https://www.ableton.com/en/move/manual/) covers setup, hardware, Sets, instruments, playing, editing, recording, sampling, mixing, Session Mode, Control Live, USB and the control reference. The [Schwung API](https://github.com/charlesvestal/schwung/blob/main/docs/API.md) and [module guide](https://github.com/charlesvestal/schwung/blob/main/docs/MODULES.md) describe the host contract.

## Stock Move workflow

- Sets contain four tracks. Each track has an instrument and two audio effects. Note Mode plays and edits a selected clip. Session Mode arranges up to eight clips per track and launches scenes.
- Turn the wheel to select a device. Click to browse and load. Autoload can be disabled in Workflow. Shift + wheel click opens secondary parameter banks where supported. Touch an encoder to inspect its assignment.
- Melodic instruments use 32 pads. Drum Racks use 16 pads, with optional 16 Pitches on the right. In chromatic mode, adjacent pads rise one semitone and vertically adjacent pads rise five semitones. In-Key supports octave and fourth layouts.
- At the default 1/16 grid, 16 steps make one bar. Hold a pad and press a step, or hold a step and press a pad. A drum selection changes the displayed step lane. White steps contain notes, track-colored steps are empty, and green shows the playing position.
- Hold a step and turn Volume for velocity, the wheel for length, or arrows for timing. Plus/minus transpose held notes. Hold steps and turn encoders for per-step automation. Delete + encoder touch removes automation; Mute + encoder touch toggles it.
- Loop mode displays bars. Hold Loop and turn the wheel to change length, or choose start and end with steps. Arrows navigate bars. Shift + 15 doubles notes and automation. Shift + 16 quantizes.
- Record starts recording on the selected track, with an optional count-in. Play stops transport. Capture recovers recently played notes and automation. Shift + Capture clears capture input. Undo reverses an edit and Shift + Undo redoes it.
- In Oracle, Record arms notes and parameter locks. Shift + Record starts / stops Schwung’s host sampler and saves the full Move output as a WAV under `/data/UserData/schwung/aftertime-oracle-recordings`. This depends on the host sampler API. Oracle’s Sampler step 1 is a separate short resample of the Oracle mix into the selected pad.
- Hold a track and turn Volume for its level. Mute + track toggles mute. Shift + Mute + track toggles solo. Hold a drum pad and turn Volume to change its gain. Shift + Play retriggers playback.
- Sampling can use mic, line, resampling or USB-C. The selected pad starts and stops capture. Sample banks include start, envelope, playback effects, filter, choke, velocity and pan. Sampling and device management require host support.
- Control Live uses USB-C and Live’s device and session views. USB-A MIDI behavior differs in this mode. Move Manager transfers files over the local network.

## AFTERTIME ORACLE launch and encoder sections

- At launch, Oracle restores the last saved project in the background. Play starts it immediately; a Play press during restore waits for the load. New Project is an explicit command in Project, not a startup question.
- Select one of the four track buttons to focus its instrument and sequence. The selected track type determines the pad layout and which instrument banks are available. A drum pad changes the focused voice; it should not force a trip through unrelated pages.
- Use the jog to move between named sections. The eight small encoders edit the selected section. Encoder touch displays its label/value. A click opens or confirms the highlighted section. Back returns to the previous view. Track, preset, sample and loop actions should each land on their relevant controls directly.
- Synth section names are **Oscillators**, **Wave Table**, **Spectral**, **Filter**, **Amplitude**, **Modulation**, and **Audio FX**. Pitch range and the optional semitone setting stay with Oscillators; there is no pitch-only page. This follows Move’s device / parameter-bank model and keeps the Knifonium-like oscillator, ladder-filter, envelope and modulation controls grouped by what they shape.
- Drum editing is voice-first: choose a pad, then edit its voice and processing; the step row follows that pad. Engine, kit, sound browser, EQ, wavefold, sample and insert controls are separate relevant sections. A sound can be auditioned from pads while browsing; it should only replace the selected sound when the browser selection is confirmed.
- The Remote Studio holds deep visual authoring, maps, media, extended modulation and export controls. The Move display is a concise performance surface: transport, four instruments, steps, sound sections, mixer and immediate visual macros. It does not need a hardware page for every Remote Studio feature.

## Shift and steps

| Step | Stock function | Oracle approach |
| --- | --- | --- |
| 1 | Set Overview | Project |
| 2 | Setup | Oracle settings, with host setup in Schwung or Move |
| 3 | Workflow | Workflow controls |
| 4 | Unassigned | Unassigned |
| 5 | Tempo | Tempo, wheel click to confirm |
| 6 | Metronome | Toggle click |
| 7 | Groove | Swing |
| 8 | 16 Pitches (Drum Rack only) | Toggle drum pitch mode; unassigned on synth tracks |
| 9 | Keys and Scales | Keyboard settings |
| 10 | Full Velocity | Toggle full velocity |
| 11 | Repeat / Arpeggiator | Arp and repeat |
| 12 | No standard standalone action | Oracle Hold toggle |
| 13 | No standard standalone action | Reserved for Schwung Overtake resume (long-press Shift + Step 13) |
| 14 | No standard standalone action | Unassigned |
| 15 | Double Loop | Double within the current 16-step capacity |
| 16 | Quantize | Quantize selected track |

Shift + Menu opens Oracle settings. Shift + Step 2 opens Oracle’s compact workflow/settings view; it cannot replace Move’s host Setup menu for Wi-Fi, firmware or system configuration. Sample opens the selected drum track’s sampler. Shift + wheel rotation adjusts fine values in supported views. Shift + wheel click opens contextual navigation. Shift + Back returns home. Shift + Volume touch + wheel click is the host’s universal Overtake close command; Shift + Volume touch + Back suspends the tool. Shift + Step 13 remains available to the host’s resume shortcut. Host settings such as Wi-Fi and firmware remain host functions.

## Implementation boundaries

Oracle is an Overtake module and owns the pad and step layout. Its current note engine stores 16 steps per track. It supports per-trig gate lengths up to 16 steps. Hold Loop and turn the wheel to change loop length within the 16-step capacity. Full multi-bar clips, retrospective capture, stock sampling, host setup and Live control require further integration.

The sixteen small legend lamps beneath the step buttons use Schwung’s button-LED CC channel (`MoveStep1UI` through `MoveStep16UI`). The large step pads use a separate note-LED channel (`MoveStep1` through `MoveStep16`), even though each pair shares the same numeric ID. Oracle paints those channels independently: available Shift functions light their legend lamps bright white; step state and playhead stay on the large RGB step pads. Step 8’s legend only lights on drum tracks, where 16 Pitches applies. Step 13 is not claimed, so Schwung can use its long-press resume gesture. The metronome icon stays dimly lit after Shift is released when the click is enabled. Hardware confirmation remains part of the on-device audit.

[Move Anything](https://github.com/bobbydigitales/move-anything) describes a separate control-surface framework with access to pads, encoders, buttons, display and audio. Its published license and contribution terms explicitly restrict AI-created adaptations and contributions. Oracle uses its existing implementation and the Schwung API. No code from Move Anything is included.
