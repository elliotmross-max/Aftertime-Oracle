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

## Sequencing model informed by Elektron

Elektron’s Analog Rytm separates Grid, Live and Step recording. A selected note trig can hold parameter locks; live entry preserves played timing and can be quantized later; step entry advances after each note. A separate lock trig applies parameter changes without triggering a hit. A trig can also carry a repeat rate, repeat length and velocity curve, microtiming, probability, and a cycle condition. Advanced scale settings give individual tracks their own lengths and playback scales while a master length controls when the pattern resets. The Machinedrum describes parameter locks as snapshots: the locked value is used on that trig, then the base sound returns on the next trig without that lock. Locks can address synthesis, effects and routing, and may slide between locked values. This is the right reference for making sequencing and automation one integrated performance system.

For Oracle, use a paged 16-step view backed by absolute steps. Each of the four Move tracks needs an independent sequence. Within a drum track, every pad is its own lane with its own length, clock scale, page position, hit trigs, and trig data. Project meter and lane length stay separate: a 7/8 project can contain a 13-step lane, and a 3:2 lane scale can cross the master loop without rewriting its stored events. A 16-step window is only a view into the sequence; changing pages must not reset playback or alter event addresses.

Every event should keep its musical actions together: note/hit or lock-only type; velocity and gate; signed microtiming; ratchet rate and length; velocity contour; probability; cycle/fill/previous/neighbor condition; and a sparse map of parameter locks. The lock map should be able to target the selected synth voice or drum pad, its inserts and sends, track mixer settings, and Stargate parameters. Live recording should write timestamped events without a grid by default; optional snap applies a chosen grid and strength at record time or later. Step editing should expose the same event fields without forcing users into a separate automation system. A lock-only event can animate a parameter between hits. Optional slide/slew controls make a locked value move toward the next lock instead of jumping.

The physical Move view should keep its familiar 16 step buttons. The window/page is changed with arrows or the jog; page and absolute bar position stay visible. Selecting a drum pad selects its lane and immediately maps that voice's eight controls. Holding a step and turning an encoder edits a lock; holding a step and pressing the jog opens the event detail overlay for ratchet, chance, condition, microtiming, gate and velocity. The Remote Studio can show the same 16-step page and a compact lane overview, while the separate editor handles deeper lock maps and longer sequences. Current playback position, page, lock indicators and active values should update together on both surfaces.

Before implementing this model, current limitations must remain explicit: DSP uses `SEQ_STEPS = 16`; drum hits can be stored per pad, but their ratchet/chance/condition/offset/gate/velocity bytes are shared across the drum track; offset is late-only; condition choices are a small set of cycle divisions; and ratchets have no per-step velocity contour. The project format and undo snapshots also store fixed 16-step arrays. The design above therefore requires a versioned project migration and consistent changes to event storage, DSP playback, UI paging, Move LEDs, automation telemetry, project save/load and undo. Increasing the constant alone is not sufficient. Tonverk’s manual documents 256 steps over 16 pages and separates pattern-wide from per-track length and speed. That directly supports the requested 16-button page model; it is not implemented in Oracle yet.

Sources: [Analog Rytm MKII User Manual, sequencer](https://www.elektron.se/media/2026/10/Analog-Rytm-MKII-User-Manual_ENG_OS1.74_260930.pdf), [Machinedrum User Manual, pattern sequencer](https://www.elektron.se/wp-content/uploads/2024/09/machinedrum_manual_OS1.63.pdf), and [Elektron Tonverk User Manual, sequencer](https://www.elektron.se/media/2026/11/Tonverk-User-Manual_ENG_OS1.5.0_261125.pdf).

## Implementation boundaries

Oracle is an Overtake module and owns the pad and step layout. Its current note engine stores 16 steps per track. It supports ratchet count, chance, cycle condition, offset, velocity and per-trig gate lengths up to 16 steps, but drum expression is shared per drum-track step. Hold Loop and turn the wheel to change loop length within the 16-step capacity. The requested pages beyond 128 steps, arbitrary meter, independent per-pad lane lengths and expressions, retrospective capture, stock sampling, host setup and Live control require further integration.

The sixteen small legend lamps beneath the step buttons use Schwung’s button-LED CC channel (`MoveStep1UI` through `MoveStep16UI`). The large step pads use a separate note-LED channel (`MoveStep1` through `MoveStep16`), even though each pair shares the same numeric ID. Oracle paints those channels independently: available Shift functions light their legend lamps bright white; step state and playhead stay on the large RGB step pads. Step 8’s legend only lights on drum tracks, where 16 Pitches applies. Step 13 is not claimed, so Schwung can use its long-press resume gesture. The metronome icon stays dimly lit after Shift is released when the click is enabled. Hardware confirmation remains part of the on-device audit.

[Move Anything](https://github.com/bobbydigitales/move-anything) describes a separate control-surface framework with access to pads, encoders, buttons, display and audio. Its published license and contribution terms explicitly restrict AI-created adaptations and contributions. Oracle uses its existing implementation and the Schwung API. No code from Move Anything is included.
