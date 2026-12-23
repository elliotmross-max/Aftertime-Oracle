# AFTERTIME ORACLE
## Performance manual
Moongriffin · Version 0.19.0 · Ableton Move / Schwung Overtake

AFTERTIME ORACLE combines four instrument tracks with Stargate, a browser-based visual instrument. Each track can be a polyphonic synth or a drum machine. The Move provides pads, steps, encoders and transport. Remote Studio provides detailed editors, visual performance and capture.

## Install and open
Install the aftertime-oracle module through Schwung Manager’s Overtake module installer, or use the supplied module tarball with the installer for your Schwung version. The archive contains the aftertime-oracle directory. Keep a backup of your existing module and projects before replacing it. Select AFTERTIME ORACLE in Overtake. Shift + Volume + Jog click enters or exits Overtake through Schwung. Volume alone remains a volume control.
Open Schwung Manager at http://move.local:7700, sign in using the Move’s confirmation code if requested, then choose Remote UI and the Tool tab. Select AFTERTIME ORACLE. If the Move reports a different exit shortcut, follow the host’s displayed shortcut.

## First performance
Select Track 1 and play the pads. Tracks 1 and 2 start as synths, and 3 and 4 as drums in a new project. Select a track, then change Instrument to Synth or Drums to replace its engine type. Load a preset or kit in Patches. Use Play to start the shared transport. Each track keeps its own notes, sequence length, level, mute and inserts.
Click the jog wheel on Move to open the sections. Turn to choose a section and click to enter. Turn to browse pages and use Back to leave a menu. The eight encoders edit the current page. Touch an encoder to inspect its value where supported. The display shows the track, page and current action.

## Move sections
Tracks selects one of the four instruments. Mixer gives track levels and mutes. Patches opens the sound browser. Sound contains oscillator, filter, amplitude, modulation, spectral and wavetable pages for synths, or drum, sound browser, waves, fold, kit, bank and bus pages for drums. Sequencer contains playing and sequence settings. Visuals controls the shared visual parameters. Effects contains master processing, modulation and track inserts. System contains layout, project, settings and exit.
Page availability depends on the selected instrument. Use the jog menu to reach the pages instead of treating the 16 steps as a page selector. Shift + Step 1 opens Project, Shift + 5 opens tempo, Shift + 6 toggles the metronome, Shift + 8 toggles drum pitch mode, Shift + 9 opens key layout, and Shift + 10 toggles full velocity. Other Shift shortcuts remain available to the host or unassigned.

## Playing and keyboard layouts
In Play, the 32 pads play the selected instrument. For synths choose Key Layout and select Chromatic, In Key, fourths or another available layout. Set the root and scale there. C is the starting root. Up and Down change octave. Layout changes affect played notes and leave existing recorded notes intact.
For drums, the lower 16 pads select and play the current bank. Up and Down change banks. The upper pads can play the selected drum at pitches when the pitch layout is enabled. Each drum can have an independent pitch pattern. The drum grid is arranged with kicks toward the bottom. Sound Browser lets you select a category and audition a sound before applying it.

## Enter notes and steps
Select a track, then open Sequencer. Choose a step length with the sequence length control. For a synth, choose notes on the pads and tap a step to place them. Hold a step and tap pads to add or remove notes from that step. The step row shows the current pattern and play position. For drums, tap the sound you want to edit, then toggle its steps. Selecting another sound changes the displayed steps.
Press Play to run all four lanes. Each lane loops at its own length while the shared clock continues. Stop and restart as needed. Use Up and Down to change octave or drum bank in the playing view. Use the sequence settings page to set the selected lane’s length. A short lane against a longer lane creates evolving patterns.

## Record and edit automation
Press Record to arm locks and Play to run. Turn a mapped encoder while a step is playing to store a value for that step. Holding a step while turning an encoder edits that step directly. The active step and supported live values are shown as the sequence runs. Turn Record off to stop writing. In Remote Studio, Record Locks arms the corresponding browser edits.
To remove a step, tap its lit step in the relevant sequence view. To clear a track, use Delete with the selected track in the Overtake interface or Clear Track in the browser sequencer. Verify the selected track first. Save a project before clearing important work. Use Undo where offered to recover the last supported edit.

## Projects
Open Project to create a new set or load a saved one. New projects generate a name, two synths, two drums and starter patterns. Change any track type after creation. Save the current project before loading another. Project files live on the Move in the AFTERTIME project directory. Project storage includes instrument settings, sequences, locks, inserts and routing. Older supported project versions are read with defaults for newer settings.
Use Remote Studio’s Project page to manage projects and inspect save status. A browser visual clip library is stored separately in browser storage. Export clips before clearing browser data.

## Synth oscillators
Select a synth track and open Oscillators. Choose a waveform for each oscillator, set pulse width, sub and noise, and blend oscillator 2 with its mix control. The interval selector uses unison, fifths, octaves and combinations. The Wave Table page adds table mix, position and orbit controls. Spectral editing lets you shape partials over time and import an image to derive a patch in Remote Studio.
Use the spectral editor to draw or scan the spectrum. Move X and Y or route modulation to change the scan position. A patch can combine oscillator, wavetable and spectral sources. Preview at a moderate output level when stacking bright or dense sources.

## Filter and amplitude
Filter contains cutoff, resonance, filter envelope and decay, drive and modulation controls. Amplitude contains level, attack, decay, sustain, release, velocity response, spread and vibrato. Adjust attack and release to avoid clicks when designing sustained sounds. Use short envelopes for plucks. Spread controls stereo placement. Compare settings at similar listening levels.

## Drum engines
Select a drum track, then choose a kit or the drum engine. Eight synthesis families offer contrasting responses, including circuit, resonant, wavetable, metallic and noise-based sounds. A kit provides independent pad models and settings. Browse categories such as kicks, snares, hats, percussion and glitch sounds. Select a pad, audition alternatives, then apply the one you want.
The Drum Waves page selects source waves and scan position. Drum Fold has drive, symmetry, mix and velocity controls for each pad. The pad editor also provides pitch, tail, color, level, sweep, noise and pan. Use Record or hold a step to lock supported pad parameters. The bank extends beyond the first 16 pads, although a smaller set of distinct voices is often easier to perform.

## Drum processing and custom samples
Drum Bus provides low and high EQ, saturation, compression and output. Adjust output after adding drive or compression. Factory kits include bus settings and selected track inserts. Save User Kit to retain the pad settings, wavefold bank, bus and insert stack in the browser.
For a sample-based pad, use the sample import controls when available and choose a compatible WAV from your device. The Move-side sample library is separate from browser media. Imported samples remain associated with their pad and project. Keep the original files available when moving projects between devices.

## Presets and audition
Choose a synth preset or drum kit in Patches or Remote Studio. Selecting an item auditions the factory sound where preview is available. Use Load Preset or Load Kit to commit. For an individual drum, choose a category and sound, audition, then apply it to the selected pad. Save User Preset and Save User Kit store browser presets locally. Factory presets can include serial track effects and drum-bus processing. User presets saved in the browser include their current insert configuration when available.
Generate Sound creates a new sound on the selected track. Randomize Kit generates a kit, while the kick variation and pad mutation controls change selected aspects of a drum kit. Save a useful result before generating again.

## Mixer and inserts
Select Mixer on Move to adjust track levels and mute states. Remote Studio displays track meters and offers the same track controls. Use the Track Inserts section to select a track and one of four serial insert slots. Choose Off, Drive, Low Pass, Bit Crush, Delay, Space, Chorus or Ring Mod and adjust mix, amount, tone, rate and feedback. Inserts operate before the master effects.
Master FX contains the master filter, echo and space controls. Set filter cutoff, resonance, mode and mix before adjusting delay time, feedback, tone, width and send to space. Space controls include decay, predelay, diffusion, tone and spread. Start with modest feedback and return levels. External Schwung effect hosting is not included in this build.

## Oracle send effects
In Remote Studio open Master Audio FX, then Oracle send effects. Each of the two shared stereo returns has four algorithms, a character preset, and individual sends for all four tracks. Raise a track send and return level to hear it. Clock division follows the project tempo. Pitch selects octave and fifth ratios. Feedback, grain size, scatter, tone and width shape the repeats. MooniVibe depth and speed add phase movement. Gematria space blends a plate on return 1 and a spring on return 2.
Fade to Grey applies a band-limited master echo. Adjust Amount, Delay time and Feedback, or hold the performance button to fade temporarily. Release returns to the previous amount. The Move Effects section includes the return and grey pages. Project saves include these settings. Start with low sends and feedback, especially when several tracks are active.

## Modulation and sidechain
Open Mod Matrix or Mod Routes to assign a source and destination, depth and polarity or amount as shown. LFO and envelope controls define sources. Master modulation can target master effects. Use the video modulation panel for visual targets. Sidechain routes can follow a selected drum or track and apply an envelope to supported synth or video destinations. Raise depth gradually and listen while watching the field.
A route changes a target around its base value. If the target seems stuck, check the source level, depth and any active step locks. Disable a route to compare the unmodulated sound. MIDI mapping is available for supported video controls in the mapping panel.

## Remote Studio layout
The top bar contains preview size, help and the optional Info view. Toggle Info and hover a control to read its explanation. Select Synth, Sequencer, Stargate, Mod Matrix, Scope, Master FX or Project to open a section. Synth subsections mirror the Move’s parameter banks. The preview stays pinned while the lower parameter area scrolls.
Open Field Settings and View Settings for fullscreen and pop-out controls. Pop-out may require Schwung’s own Pop out button if the interface is embedded. Use the browser’s normal window controls to return. On smaller screens choose a comfortable preview size and use the named sections to navigate.

## Stargate worlds
Open World to choose a biome, style, weather, density and elements. Change the seed to create another repeatable composition. Randomize World changes several settings at once. World Coordinates offers a curated location list and manual latitude and longitude. Device location is optional and requires browser permission. The generator creates an artistic interpretation from settings and coordinates.
Time Travel selects a year for the chosen coordinates. Travel produces a procedural period scene. Search Archives queries Wikimedia for public-domain or CC0 images and historical links when online. Review the source and date before publishing. Search results require network access and may be unavailable. Select an image to use it in the field.

## Moongriffin File Deck
Open File Deck in Remote Studio. Open an audio file from your device and press Play. Pause, stop or drag the seek bar. Set A In and B Out at the desired positions, then enable Loop A–B. The live display shows the waveform while playing.
The deck has local low, mid and high EQ, saturation, compression and output. Shared master filter, echo and space controls also shape deck playback and update the corresponding Move master settings. The deck’s local EQ and dynamics affect browser audio only. Its spectrum drives Stargate’s audio energy and low, mid and high modulation sources.
To capture a song, keep it playing in File Deck, open Stargate, then Sources and select File Deck as the recording audio source. Record MP4 and stop to save. Files are played locally in the browser. Supported formats depend on the browser. Loading a file does not transfer it to Move.

## Random startup media
Random Stargate on Open chooses a new world, palette and visual settings. Some launches also select a location and era. To include your own photos or videos, open the Startup Media Library near Time Travel and choose files or a folder. The browser asks for access to the selected files. Set Media Chance to Procedural Only, Half of Launches or Every Launch. Media is stored in that browser’s local storage database and never uploaded by this feature.
For ongoing variation, open Field Settings and enable Auto Randomize. Set the interval in minutes. Keep Current Media retains the uploaded image or video and active playlist while the world, palette, layer look and visual effects change. Turn it off to allow the startup library to select another source. The timer changes browser visuals only and leaves the audio project alone.
The library accepts up to 100 files and 512 MB total, with a 100 MB limit per file. Large folders may only be partly imported. Remove Library deletes the browser’s stored copies. Your original files remain untouched. Media formats must be supported by your browser. Randomization does not change the audio project.

## Color and fade
Select a palette in the color section. Grade enables palette processing. Fade blends between two or three palettes. Set the colors, rate, intensity and dissolve style in Fade Settings. Automatic cycling can rotate through palettes. Dissolve width controls the spread of the transition. Adjust color spread to distribute colors across the scene. Turn Fade off to hold a palette.

## Layers and global effects
Layers provides four media or procedural layers. Select an image or video for a layer, then adjust opacity, blend, position, scale, motion and mask. Video playback and seek controls appear for video sources. Imported media stays in the browser session unless added to the Startup Media Library.
Global FX processes the combined field. Choose an effect and adjust amount, rate, scale, feedback, audio reaction, mix and phase. Use Film and texture controls for grain, glow and related finishing treatments. Test a low feedback value first to avoid obscuring the source. Title Overlay adds text such as your artist name and controls its size, opacity and position.

## Projection lab
In Stargate choose FX, then Projection. Select a Look for liquid light, a planetarium, night survey, phantom exposure or prism colors. Projection chooses the underlying treatment. Intensity blends it with the current field. Motion speed, Scale, Flow and Light shape the animation. Overlay adds projector grain, film wear or light leaks. Overlay strength controls the amount.
Color LUT selects a built-in grade. LUT strength blends the grade with the image. Import a standard 0–1 domain 3D .cube file with 2 to 64 points per axis for a custom grade. Imported LUTs remain in the current browser session and must be reimported after a reload. Built-in projection settings are captured in visual scenes. Imported LUT data is not embedded in scene exports. WebGL support is required for this lab.

## Touch performance
Choose a touch effect beside the preview. Click, drag or use a touchscreen to paint into the field. Size, Power and Time control the live response. Gesture Routing can map movement to visual or sound parameters. Pen pressure and hover are available on compatible devices. Edit Touch opens the deeper controls. Browser and device support determine multitouch and pen behavior.

## Visual clips
Open Stargate’s visual clip section. Set a slot name and length, then choose Capture Current Scene. A clip stores visual parameters, world and palette settings, and references to available session media. Select a filled slot to launch it. Enable Launch on Next Bar to queue launches during playback. Fade Beats controls the transition duration.
Enable Record Clip, then move supported visual controls while the clip plays. Changes become step automation within its one-to-four-bar length. Turn recording off when done. Arrange up to 16 positions using the 12 slots, then choose Play Chain. Stop Clips ends playback. Export or import clip JSON to transfer settings. The JSON does not embed media files; reload media if references are unavailable.

## Still images and MP4
Save Still captures the 1920 × 1080 field as PNG. Record MP4 captures the canvas and selected audio source. For Schwung Live Mix, enable Mirror Display in Schwung settings on Move and keep the browser connected to Schwung Manager. Choose Record MP4 and wait for the live stream to connect. Press Stop Recording, then Save File or Download. If a download from the embedded Tool panel is blocked, use Schwung’s Pop out button and save from the standalone window. The file is saved to the computer or tablet running the browser.
The live mix requires a Schwung version exposing the PCM mirror stream and an authenticated Manager session. Audio and video encoding support varies by browser. If the stream is unavailable, select Computer Audio Input, find the Move USB input and grant microphone permission. This route requires localhost or HTTPS. The included aftertime-relay.mjs runs a localhost proxy to the authenticated Manager. Start it with node aftertime-relay.mjs and open http://localhost:17700/remote-ui. Test a short recording for audio, timing and the 16:9 picture before a performance.
If MP4 encoding is unavailable, use a browser with MP4 MediaRecorder support or capture the clean canvas with an external recorder. No OBS installation is required for the built-in MP4 route. Save File opens a system dialog where supported. Download uses the browser’s configured downloads folder.

## Troubleshooting
If Move is silent, verify the selected track is not muted, its level is up, the instrument has notes and Play is running. Check the host’s output routing and volume. If drums are weak, check drum level, pad level, bus output and compression. Compare a factory kit with the track inserts bypassed.
If the browser shows Move Link inactive, verify the Manager connection and select the Tool tab again. If a recording cannot connect, enable Mirror Display, check that the Manager session is signed in and verify the installed Schwung version supports audio streaming. If an audio input is missing, check the computer’s audio settings and browser permission.
If visuals are slow, reduce layer count, feedback and active effects. Video rendering and clip automation run in the browser. Keep the tab visible during recording. If a pop-out is blocked, use Schwung’s Pop out control or allow the requested window. If a media file fails, try a browser-supported format.

## Development and limits
The module is an Overtake with its own four-track DSP rack. Schwung supplies hardware integration, MIDI and the Manager interface. The Remote Studio renders visual scenes in the browser. Browser-local visual clips and media do not automatically sync to another device. The live mix stream depends on Schwung’s mirror service. Hardware timing, capture synchronization and sustained CPU load should be verified on the target Move.
