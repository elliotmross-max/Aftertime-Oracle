# AFTERTIME ORACLE
## Performance manual
Moongriffin · Version 0.20.18 · Ableton Move / Schwung Overtake

AFTERTIME ORACLE combines four instrument tracks with Stargate, a browser-based visual instrument. Each track can be a polyphonic synth or a drum machine. The Move provides pads, steps, encoders and transport. Remote Studio provides detailed editors, visual performance and capture.

## Start here · your first ten minutes
1. Connect Move to your network and open the Schwung Manager. Select Remote UI, then Tools and AFTERTIME ORACLE. If requested, complete the host sign-in on Move. Keep the Move and browser connected.
2. The Move display briefly shows the AFTERTIME ORACLE startup animation, Moongriffin credit and installed build number. The last saved project loads automatically when AFTERTIME ORACLE opens. Press Play to start its sequence immediately. Use New Project only when you want an empty set. Select Track 1, then choose a named section such as Oscillators or Filter. Turn a control and play a pad to hear the change.
3. Open Synth or the preset selector. Select a preset in the dropdown to load it immediately. Select Track 3 and choose a kit to replace its drum rack. Play the lower drum pads. Adjust track levels in Mixer if needed.
4. Open Play / Sequencer and select the track you want to edit. Choose notes on the keyboard, then tap a step. On a drum track select a pad and tap steps. Press Play All and watch the playhead. Change Lane Length on one track to hear the loops drift.
5. Use the Stargate workspace. Choose World and Color, then drag in the preview with a touch effect selected. Resize the desktop divider or use Full Screen and Pop Out in the Stargate heading. Change visual sections using their names.
6. Open Morph to blend sounds or visual scenes. Fill the instrument bank from factory or capture your own settings, then drag the XY surface. Play a note or start the sequence to hear the blend.
7. Save the project in Project. For a video, select Schwung Live Mix in the capture controls, enable Mirror Display on Move, leave Record Peak Safety on, and press Record MP4. The capture meter reports the processed output peak. Stop Recording and choose Save File or Download. Check a short test file before a long performance.

## Move walkthrough · playing and navigation
1. Enter Overtake through Schwung with Shift + Volume + Jog click. Use the same host combination to leave. Volume alone is reserved for output volume. The System section also provides Exit to Move.
2. Select one of the four track buttons. Click the jog to open Sections, turn to highlight a section and click to enter. Turn the jog to move through pages. Back returns to the previous view.
3. Open Mixer to see meters. Encoders 1–4 adjust the four levels. Hold a track button and turn an encoder for that track’s level. Use the mixer’s mute controls to isolate a track.
4. Open Sound for the selected instrument. Synth pages group oscillators, filter, amplitude, modulation, spectral and wavetable controls. Drum pages provide pad, kit, wave, fold and bus editing. Each page maps up to eight encoders.
5. Open Sequencer or Play. For a synth, use pads to choose notes and tap steps to place them. Hold a step and tap pads to edit its notes. For drums, select a pad and toggle its steps. The bottom row follows the selected lane.
6. Press Play to run all tracks. Record arms parameter locks. Turn an encoder during playback, or hold a step while turning it. Watch the step indicator and parameter readouts. Press Record again to disarm. Hold Shift + Record to record the full Move mix through Schwung’s host sampler to `/data/UserData/schwung/aftertime-oracle-recordings`; press the same shortcut to stop and save the WAV.
7. Press Loop to open the selected track’s loop controls. Hold Loop and turn the jog right or left to lengthen or shorten the loop immediately. Release Loop to return to the previous page. You can also turn the jog or encoder 1 in Loop view, or press a step to set the length. Shift + Step 5 opens tempo and Shift + Step 6 toggles the metronome. Shift + Step 9 opens key layout. Shift + Step 11 opens arpeggiator or drum repeat. See the full shortcut map below. The host retains its own global shortcuts outside Overtake.

## Browse presets from a track
Double-tap a track selector on Move to open its synth or drum kit browser. The Remote Studio opens the corresponding searchable list when connected. Turn the jog wheel to highlight a preset silently. Encoder 3 jumps between categories. Tap the pads to audition the highlighted sound. Synth pads play notes and drum pads trigger kit voices. Click the jog wheel to load the highlighted preset. Back closes the browser without loading.
In Remote Studio, choose a name in the preset dropdown to load it immediately. Browse opens a searchable list where clicking a name loads it. Hovering or scrolling the list stays silent. Undo Swap restores the previous supported selection.

## Move walkthrough · morph and clear
1. Select a synth or drum track, open Sound and choose Morph. Encoder 1 moves X and encoder 2 moves Y. Encoder 3 selects a slot and encoder 4 selects Capture, Recall or Factory.
2. Choose Capture and click the jog to store the current sound in the selected slot. Choose Factory and click to populate that slot from a spread of tonal factory presets. Repeat for other slots. Recall moves to that slot’s corner.
3. Hold Shift and turn encoder 1 for X or encoder 2 for Y from any page. Release Shift to restore normal encoder assignments. The Morph page also provides X and Y without Shift. Load at least two snapshots for an audible blend. Shift with these two encoders takes priority over other shortcuts. Open Morph Mix in Sound to use all eight encoders as independent snapshot weights. Each encoder controls the corresponding loaded slot. At least one weight stays above zero. Return to Morph or use Shift + encoders 1 and 2 for XY blending. Move X or Y to blend the available snapshots. Save the project to retain the track’s morph bank. Morphing changes the sound and its inserts while keeping notes and locks.
4. To clear recorded locks, hold Shift and press Delete. Turn the jog to choose Synth, Drums, Stargate or All Track Locks. Click to review, then click again to clear. Back cancels. Save before clearing important work.

## Remote Studio walkthrough · sounds and sequences
1. Select a track using the rack at the top. Use its instrument selector to change between synth and drums. Select the named editor section for the controls you need.
2. In Synth, open oscillator and wavetable sections. Choose a source and adjust its blend. Open Spectral to draw or import an image, then move the scan controls while playing a note. Use Filter and Amplitude to shape the result.
3. For drums, select a pad and open its sound controls. Choose a category, then select a kick, snare, hat or percussion sound to load it into the pad. Shape it with waves, fold and pad controls. Drum Bus provides EQ, saturation, compression and output.
4. In Sequencer choose the lane length, add notes or drum hits, then press Play All. Enable Record Locks and move a supported control during playback. Turn recording off before editing other settings.
5. Clear Track Automation removes locks on the focused synth or drum lane while retaining notes. Clear Stargate Automation removes native visual locks and browser visual automation. Clip locks have their own Clear Clip Automation button. Confirm the scope before clearing.
6. Open Master FX for shared effects and Track Inserts for the four serial slots per track. Raise an individual send and return gradually. Open Mod Matrix to assign a source, destination and depth, or Sidechain to follow a drum or track.

## Remote Studio walkthrough · morph
1. Select the instrument track you want to edit and open Morph. Fill 8 From Factory creates a spread of tonal factory snapshots for that instrument type. Alternatively select a factory sound and Load Selected into a slot, or Capture Current.
2. Drag the instrument XY surface or tap a numbered point. Arrow keys move the focused surface. The nearest snapshot supplies discrete choices such as waveform or effect type. Continuous controls blend between snapshots. Morphing quantizes the oscillator interval, FM ratio and drum tuning controls to unison, fifths or octaves. Vibrato is disabled and synth noise is limited in morph snapshots. Percussion can still contain noise and pitch envelopes. Played MIDI notes and normal editing retain their usual behavior.
3. Use the eight snapshot sliders for independent audio weights. Stargate also has eight scene sliders for direct visual blending. Moving either XY pad resumes spatial blending. Save the Move project to retain audio mix weights.
4. For visuals, capture scenes into the Stargate slots. Change the world, palette or effects between captures. Drag the visual surface to blend values and palette colors. The nearest scene selects the world and media with a short crossfade.
5. Release Morph returns control to the current scene settings. Visual slots are stored in this browser. Imported media references work during the current session and need to be captured again after reopening. Instrument banks are saved with the Move project.

## Remote Studio walkthrough · audio and capture
1. Open Audio Output. Move Only keeps browser monitoring off. Move + Browser plays the Schwung stream on both devices. Browser requires turning the physical Move master volume down to zero for silent hardware output.
2. Enable Mirror Display in Schwung and keep the Manager session authenticated. The stream contains the complete captured mix before the hardware volume. Network monitoring can lag. This control does not independently mute stock Move tracks.
3. Choose File Deck to play an audio file locally. Set A and B and enable Loop for a repeating excerpt. Select File Deck as the capture source to include its audio.
4. In the capture controls choose Save Still for a PNG. For video choose Schwung Live Mix, Computer Audio Input or File Deck. Press Record MP4, perform, then Stop Recording and save. Browser encoding and permissions determine availability.
5. If the embedded frame blocks saving, use Schwung’s Pop out control. The browser or operating system chooses the download location. For USB input, use a secure context and grant audio permission.

## Install and open
Install the aftertime-oracle module through Schwung Manager’s Overtake module installer, or use the supplied module tarball with the installer for your Schwung version. The archive contains the aftertime-oracle directory. Keep a backup of your existing module and projects before replacing it. Select AFTERTIME ORACLE in Overtake. Shift + Volume + Jog click enters or exits Overtake through Schwung. Volume alone remains a volume control.
Open Schwung Manager at http://move.local:7700, choose Remote UI and the Tool tab, then select AFTERTIME ORACLE. No Manager login is needed on the local Move connection. If the Move reports a different exit shortcut, follow the host’s displayed shortcut.

## First performance
Select Track 1 and play the pads. Tracks 1 and 2 start as synths, and 3 and 4 as drums in a new project. Select a track, then change Instrument to Synth or Drums to replace its engine type. Load a preset or kit in Patches. Use Play to start the shared transport. Each track keeps its own notes, sequence length, level, mute and inserts.
Click the jog wheel on Move to open the sections. Turn to choose a section and click to enter. Turn to browse pages and use Back to leave a menu. The eight encoders edit the current page. Touch an encoder to inspect its value where supported. The display shows the track, page and current action.

## Move sections
Tracks selects one of the four instruments. Mixer gives track levels and mutes. Patches opens the sound browser. Sound contains oscillator, filter, amplitude, modulation, spectral and wavetable pages for synths, or drum, sound browser, waves, fold, kit, bank and bus pages for drums. Sequencer contains playing and sequence settings. Visuals controls the shared visual parameters. Effects contains master processing, modulation and track inserts. System contains layout, project, settings and exit.
Page availability depends on the selected instrument. Use the jog menu to reach the pages instead of treating the 16 steps as a page selector. Shift + Step 1 opens Project, Shift + Step 2 opens Oracle Settings, Shift + Step 3 opens Workflow, Shift + Step 5 opens Tempo, Shift + Step 6 toggles the metronome, and Shift + Step 7 opens Groove. Shift + Step 8 toggles 16 Pitches only on drum tracks; it has no synth-side keyboard-layout action, matching Move. Shift + Step 9 opens key and scale, Step 10 toggles full velocity and Step 11 opens Arp / Repeat. Oracle adds HOLD on Shift + Step 12. Step 13 is kept for Schwung’s long-press resume shortcut. Shift + Step 15 doubles the current loop and Step 16 quantizes it. Shift + Delete opens Clear Automation. Turn the jog to choose the scope, click once to review and click again to confirm. Back cancels. Hold Loop and turn the wheel to change the loop length within the current 16-step capacity. Hold a drum pad and click the wheel to browse its sounds. Press Sample on a drum track to open its sampler. System settings remain in the host.

## Playing and keyboard layouts
In Play, the 32 pads play the selected instrument. For synths choose Key Layout and select Chromatic, In Key, fourths or another available layout. Set the root and scale there. C is the starting root. Up and Down change octave. Layout changes affect played notes and leave existing recorded notes intact.
For drums, the lower 16 pads select and play the current bank. Up and Down change banks. The upper pads can play the selected drum at pitches when the pitch layout is enabled. Each drum can have an independent pitch pattern. The drum grid is arranged with kicks toward the bottom. Sound Browser lets you select a category and sound. Click the jog to apply it, then tap the pad to hear it.

## Enter notes and steps
Select a track, then open Sequencer. Choose a step length with the sequence length control. For a synth, choose notes on the pads and tap a step to place them. Hold a step and tap pads to add or remove notes from that step. The step row shows the current pattern and play position. For drums, tap the sound you want to edit, then toggle its steps. Selecting another sound changes the displayed steps.
Press Play to run all four lanes. Each lane loops at its own length while the shared clock continues. Stop and restart as needed. Use Up and Down to change octave or drum bank in the playing view. Use the sequence settings page to set the selected lane’s length. A short lane against a longer lane creates evolving patterns.

## Record and edit automation
Press Record to arm locks and Play to run. Turn a mapped encoder while a step is playing to store a value for that step. Holding a step while turning an encoder edits that step directly. The active step and supported live values are shown as the sequence runs. Turn Record off to stop writing. In Remote Studio, Record Locks arms the corresponding browser edits.
To remove a step, tap its lit step in the relevant sequence view. To clear a track, use Delete with the selected track in the Overtake interface or Clear Track in the browser sequencer. Verify the selected track first. Save a project before clearing important work. Use Undo where offered to recover the last supported edit.

## Projects
AFTERTIME ORACLE restores the last saved project automatically. Play starts that project without opening Project or choosing a startup mode. If restoration is still finishing when Play is pressed, transport starts as soon as the saved set has loaded. Use New Project only when you deliberately want a blank set; Load Last and Save remain available in Project. New projects generate a name, two synths, two drums and starter patterns. Project files live on the Move in the AFTERTIME project directory. Project storage includes instrument settings, sequences, locks, inserts and routing. Older supported project versions are read with defaults for newer settings.
Use Remote Studio’s Project page to manage projects and inspect save status. A browser visual clip library is stored separately in browser storage. Export clips before clearing browser data.

## Synth oscillators
Select a synth track and open Oscillators. Choose a waveform for each oscillator, set pulse width, sub and noise, and blend oscillator 2 with its mix control. The interval selector uses unison, fifths, octaves and combinations. The Wave Table page adds table mix, position and orbit controls. Spectral editing lets you shape partials over time and import an image to derive a patch in Remote Studio.
Use the spectral editor to draw or scan the spectrum. Move X and Y or route modulation to change the scan position. A patch can combine oscillator, wavetable and spectral sources. Preview at a moderate output level when stacking bright or dense sources.

## Filter and amplitude
Filter contains cutoff, resonance, filter envelope and decay, drive and modulation controls. Amplitude contains level, attack, decay, sustain, release, velocity response, spread and vibrato. Adjust attack and release to avoid clicks when designing sustained sounds. Use short envelopes for plucks. Spread controls stereo placement. Compare settings at similar listening levels.

## Drum engines
Select a drum track, then choose a kit or the drum engine. Ten synthesis families offer contrasting responses, including circuit, resonant, wavetable, metallic, noise-based and physical-model sounds. Choose **PHYSICAL MODEL** for six damped resonators driven by a short impact. Its voice models cover membrane, stretched skin, plate and struck bar character; pitch sets the resonant range, tail controls damping, color changes stiffness, and the noise control adds a restrained strike texture. A kit provides independent pad models and settings. Browse categories such as kicks, snares, hats, percussion and glitch sounds. Select a pad, audition alternatives, then apply the one you want.
On Move, select the drum track and open Sound, then choose DRUM WAVES or DRUM FOLD from its named sections. DRUM WAVES selects two wavetable sources and a scan shape for the selected pad. Factory kits assign tables to selected voices, including glitch and percussion sounds. DRUM FOLD has drive, symmetry, mix and velocity controls for each pad. In Remote Studio, select WAVETABLE in the Drum Engine selector to use the wavetable drum family. The Noise encoder controls the noise exciter on the factory percussion engine. Reload a factory kit to apply the updated noise and fold settings to an existing project. The pad editor also provides pitch, tail, color, level, sweep, noise and pan. Use Record or hold a step to lock supported pad parameters. The bank extends beyond the first 16 pads, although a smaller set of distinct voices is often easier to perform.

## Drum processing and custom samples
Drum Bus provides low and high EQ, saturation, compression and output. Adjust output after adding drive or compression. Factory kits include bus settings and selected track inserts. Save User Kit to retain the pad settings, wavefold bank, bus and insert stack.

In Remote Studio select a drum track and open Drum Samples / Break Slicer. Choose a local audio file and send it to the sample library. The optional localhost SSH relay transfers files to Move. Start it from the extracted module directory with `AFTERTIME_SSH_TARGET=ableton@move.local node aftertime-relay.mjs http://move.local:7700`. This requires SSH access and Node.js. The browser converts audio to mono WAV, up to 30 seconds. The relay accepts files up to 8 MB. The Move sample cache holds up to 128 sources with a 64 MiB memory limit.

Choose a destination bank and pad, then assign a cached sample or return the pad to its synth voice. Choose Auto / Transients to detect attacks with Sensitivity. Auto / Beat Grid places markers at the selected beat division using Source BPM. The browser estimates BPM when a file loads. Use Detect BPM to repeat the estimate or Use Project BPM to copy the current Move tempo. Check the estimate by ear and trim the region to begin on a downbeat. Quantize Auto Transients optionally snaps detected markers to the grid and can move a marker away from an attack.
Choose Manual to retain the current markers. Click empty space in the waveform to add one, click a marker to remove it, or drag it to adjust its position. Snap Edits to Beats controls manual snapping. The first marker stays at zero. Reset Markers in Manual clears the others. Slice positions follow source BPM. Playback follows sequencer notes. Continuous time warping is unavailable.
Open Sampler / Breaks in the main navigation. Open Oracle Break Lab inside the slicer for an offline arrangement. Load a second break if desired. Set reorder, retrigger, reverse and grain probabilities, attack and release, and the chance of using B on the final cycle. Position Anchors protect matching positions from reordering. Render Break, preview the arrangement, then map the rendered slices to the rack. Restore Original returns to the source. Results must fit 88 pads and 30 seconds. Effects are rendered into the transferred audio. The lab does not run as a live random slicer on Move. Send the slices to the first pads of the rack. Up to 88 pads can share one source. Existing assignments at those pads are replaced. Save the project to preserve the mapping and keep the source files in the Move sample folder.

On Move open the Sampler section with the jog. Select a cached source and click to assign it to the selected pad. Use the octave buttons to move through banks of 16. Step 1 starts or stops a resample of the Oracle mix, up to eight seconds. The result is assigned to the selected pad. Step 2 opens pad processing for EQ, saturation and compression. The track's four insert slots and master FX also process the sample. Step 3 returns to synthesis. Oracle's pad resampler captures its own mix; Shift + Record uses Schwung's host sampler to save the full Move mix as a WAV in the AFTERTIME recordings folder.

For host-wide recording, Schwung documents its own Quantized Sampler and Skipback shortcuts. Check the installed Schwung manual for the available host controls.

## Presets and audition
Choose a synth preset or drum kit in Patches or Remote Studio. Browsing a name stays silent. On Move double-tap a track button or hold it and click the jog to open the browser. Turn the jog to browse, play pads to audition the highlighted sound, and click the jog to load. Hold a drum pad and click the jog to browse that sound. Use the category selector to change the sound family. In Remote Studio select a name from the preset or kit dropdown to apply it immediately.

Save User Preset and Save User Kit store browser presets locally. Factory presets can include serial track effects and drum-bus processing. Randomize Patch + Mod Routes generates a new sound and modulation routes on the selected track without clearing its sequence. Randomize Kit generates a kit. Save a useful result before generating again.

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
Remote Studio has two workspaces. Sound Studio contains the four tracks, Play / Sequencer, Sampler / Breaks, File Deck, Synth, Morph, Mod Matrix, Scope, Mixer / Master and Project. Stargate stays visible alongside it. Select its named sections to edit worlds, media, color, effects, modulation and clips. Touch performance sits directly below the preview. On narrow screens, use Sound Controls or Stargate Controls to switch the lower panel. The preview stays visible above it.

Drag the divider between the workspaces to adjust their widths on desktop. Focus the divider and use the left or right arrow keys for keyboard resizing. Full Screen and Pop Out are in the Stargate header. Pop Out depends on the host allowing new windows. Files / Help opens the manual and record view. Toggle Info to inspect controls.

## Stargate worlds
Open the WORLD section in Stargate to see Environment, World Seed, Reroll Seed and the World Generator controls together. Choose a biome, style, weather, density and elements. Change the seed to create another repeatable composition. Randomize World changes several settings at once. World Coordinates offers a curated location list and manual latitude and longitude. Device location is optional and requires browser permission. The generator creates an artistic interpretation from settings and coordinates.
Click the Travel map to switch the whole procedural ecosystem, including biome, elements and weather. The optional Google 3D map has a Click map to switch Stargate ecosystem toggle. Geographic choices use broad artistic regions and curated places, so they are approximate. Selecting a new location clears the previous media and archive scene.
In Time Travel, enter a year and select Generate Scene for an artistic interpretation. Return to Current Era clears imported media. Open Location and Archive Options for separate coordinates, a place name, subject and archive search. Find Images / Video searches Wikimedia Commons and Internet Archive for public-domain or CC0 media. Select Use in Stargate to load a result. Check its source and date before publishing. Future scenes are speculative and historical results can be sparse. Network access and browser media permissions are required.
For a saved website, enter its URL in Location and Archive Options and select Find Wayback Snapshot. Open Snapshot opens the nearest saved page separately. Wayback pages may contain text or missing media and cannot reliably be captured by Stargate. Use a directly licensed image or video from the media search or your own files for the visual layer.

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
Global FX processes the combined field. Choose an effect and adjust amount, rate, scale, feedback, audio reaction, mix and phase. The expanded menu includes Burn Dissolve, Film Damage, Glow, Light Rays, Camera Shake, Vortex, Stop Motion, Motion Trails and other optical treatments. **PSYCHEDELIC OVERDRIVE** layers a spiral warp, RGB split, solar bloom, spectral color motion and frame echo, with strong audio reaction. Load it from Global FX Preset for a high-energy starting point, then reduce Amount or Feedback if the image gets too dense. The Move global-FX page spreads the full effect range across its 16 step buttons; the Remote Studio dropdown exposes every effect directly. Title Overlay adds text such as your artist name and controls its size, opacity and position.

## Projection lab
In Stargate choose FX, then Projection. Select a Look for liquid light, a planetarium, night survey, phantom exposure or prism colors. Projection chooses the underlying treatment. Intensity blends it with the current field. Motion speed, Scale, Flow and Light shape the animation. Overlay adds projector grain, film wear or light leaks. Overlay strength controls the amount.
Color LUT selects a built-in grade. LUT strength blends the grade with the image. Import a standard 0–1 domain 3D .cube file with 2 to 64 points per axis for a custom grade. Imported LUTs remain in the current browser session and must be reimported after a reload. Built-in projection settings are captured in visual scenes. Imported LUT data is not embedded in scene exports. WebGL support is required for this lab.

## Touch performance

Choose the Dissolves group in the Touch selector for Burn, Ember, Ash, Ink, Frost, Pixel, Liquid and Spectral brushes. Drag over Stargate to paint a temporary dissolving edge. The image returns as the effect fades. Adjust Size, Power and Time in Action settings, then use Spread, Edge Width, Smoke and Return Time in Dissolve Brush. The brush works with mouse, touch and pen pressure. Burning Film, Cold Fracture and Ink Exposure are ready-made touch presets.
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

## Projects and startup
The last saved project loads automatically at startup. Press Play on Move or Play All in Remote Studio to run it without a startup menu. If the saved project is still loading, the Play press is held until the load finishes. To start fresh, open Project and explicitly choose New Project. Load Last restores the saved project and Save writes the current set. New projects create a dated name and four editable instrument tracks. The Project section does not contain a startup preference toggle.
Changes to an active project are saved automatically after a short idle period. Named .atp files and last.atp are stored in /data/UserData/schwung/aftertime-oracle-projects. The last-project button loads last.atp. The current format stores settings and sequences, including mixer routing and mastering. Live loop recordings and browser media are session-only. Keep copies of important recordings.

## Move · focused drum editing
Select a drum track and open Sound / Drums. Playing a pad selects that voice. The Sound page shows its model and pitch. Turn the jog one detent or click it to open Drum EQ. Encoders 1 and 2 shape low and high EQ, 3 adds saturation and 4 controls compression. Turn the jog again for additional voice controls. Play another pad to edit that sound on the same page. Use Sound Browser to replace the selected voice or Drum Kit to replace the kit. In Sequencer, the bottom steps follow the selected drum voice.

## Mix and routing
Open Master FX in Studio to see the Mix console. Each channel has mute, solo, level, pan, an output destination and post-fader sends A and B. Choose Master for the dry output or route the entire channel to Return A or B. Solo excludes other channels from the mix. Mute takes priority. The return controls live under Returns. The meter and peak marker show the channel level after its fader and pan.
On Move, open Mixer and turn the jog to Routing. Steps 1–4 select a channel, step 5 mutes and step 6 solos. Encoders 1–5 adjust pan, output destination, send A, send B and level. The Mixer page also shows channel meters. Open Looper with the next jog detent.

## Mastering and clean recording
In Master FX, use EQ 1–4 and EQ 5–8 to select bell, shelf, high-pass or low-pass bands. Each band has frequency, gain and Q. The graph is an approximate response display. Enable Glue Comp for stereo-linked compression, then set threshold, ratio, attack, release, makeup, parallel mix, sidechain high-pass and knee. Saturation adds optional color. Limiter sets a sample-peak ceiling and release. Start with the limiter on and a ceiling below 0 dBFS. Reduce levels if the pre-limit indicator turns red or gain reduction stays high. The meter shows input, pre-limit and output peaks plus compressor and limiter reduction. The limiter controls sample peaks and does not measure intersample true peaks.
Track Inserts offers low-pass, high-pass, band-pass and notch filters. For these modes Amount controls resonance, Tone controls cutoff and Rate adds input drive. Additional Oracle effects include Slice Grid, Reverse Tape, Spin Down, Tape Drift, Metal Comb, Pulse Duck, Phase Sweep and Grain Cloud. Use Mix and the remaining controls to shape each effect. Record Locks during playback to capture track insert settings on the selected track’s steps. Clear Track Automation removes those locks.

## Audio input and looping
Before entering Schwung, select the desired audio input in Move’s stock interface. Schwung supplies the selected input when available. Open Master FX / Mix and choose Audio in on any channel to route that input through its inserts, sends, pan and level. Start with low monitoring levels to avoid feedback. The visualizer responds to the resulting mix.
For a loop, choose Loop on a channel and select Audio input or Master resample as the recording source. Press REC to start, then REC again to finish and play. A recording stops automatically at eight seconds. PLAY toggles playback and CLEAR removes the in-memory loop. Master resampling uses the preceding output block and mutes the recording channel while capturing to avoid recursive playback. On Move, open Mixer / Looper, use steps 1–4 to select the channel, encoders 1 and 2 for mode and source, and steps 5–7 for record, play and clear. Track inserts and master effects process loop playback. Loop audio is not saved in project files.

## Momentary performance effects

Audio Performance includes time effects, filters, FX stacks and synth modulation. On Move, open Audio Performance and turn the jog wheel to change banks. Hold a pad and turn the eight encoders to shape it. The Stacks / Synth bank includes combinations of low pass, saturation, bit reduction, echo, gate, reverse, fold and ring modulation, followed by synth modulation pads. Encoder 8 on a synth pad selects the destination track. The modulation is temporary and leaves the patch intact. The second row of synth pads uses an LFO. Release the pad to return to the original sound.

In Remote Studio, open Master FX and expand Random Pad Library. Enable the effect families or individual stack stages you want included in random choices. Random Enabled Pad selects an eligible pad and varies its controls. Random FX Stack chooses a combination of enabled stages. On stack pads, encoder 3 selects the additional stage combinations. The pad remains available for editing and recording with Record Locks. Reset Pad restores its factory controls. These library choices and edited pad controls are stored in the browser. Recorded step events store their own parameter values in the project.

Start with modest wet and feedback values. Filter pads offer cutoff, resonance, sweep and drive controls. Stutter rate can accelerate while held using the drive/gate control. The browser file player can process audio FX pads. Synth modulation acts on the selected Move instrument track.

Design references include the public descriptions of [The Finger](https://www.native-instruments.com/products/the-finger), [SP-404MKII effects](https://static.roland.com/assets/media/pdf/SP-404MK2_v4_reference_eng02_W.pdf), [IrakliyMOD](https://github.com/imd1982-hub/IrakliyMOD), [SP-ETC](https://github.com/tracelistener/SP-ETC) and [stutter editing](https://en.wikipedia.org/wiki/Stutter_edit). The performance processors use original implementations. No firmware or commercial plugin code is included.
Open Audio Performance from Effects or Visual Performance from Visuals on Move. The jog changes banks. Hold a pad to engage its effect and turn encoders to shape the eight macros. Release the pad to stop the live effect. In Studio, use Master FX for audio pads and Stargate / FX / Performance for visual pads. Record Locks while the sequence runs to capture hits on the 16-step performance lane. Click a step to place the selected effect or Shift-click to erase it. Clear Lane removes that lane’s events. Performance effects can also be recorded while a loop plays.

## Factory voices and gesture routing

The synth browser contains 260 factory voices grouped by sound family. Select a voice to load it. Play the pads to audition the loaded voice. The Move browser uses the same family groups and preset indices. Expanded voices include spectral and modulation settings.

In Stargate / Touch, open Gesture Matrix. Enable a route, choose a gesture and target, and set its amount. Drag X and Y, distance, hold, pressure, wheel, pinch and twist can control size, power, time, hue or rotation. Two simultaneous touch points are needed for pinch and twist. Pressure depends on the input device. Dissolve brushes include Burn, Ember, Ash, Ink, Frost, Pixel, Liquid and Spectral. Adjust spread, edge, smoke and return time in the touch settings.

## Travel and recovered navigation

Open Stargate and select the top-level TRAVEL section. The TRAVEL MODE selector contains Flying, Driving, Riding, Underwater, Underground, Space, Lunar and Exploring. Choosing a mode immediately enables its scene; choose a craft, creature or spacecraft in the second selector. Underwater, Underground and Space are direct travel modes, not effects that depend on altitude. Set an Earth location by clicking the map or entering coordinates in Global 3D Map. Autopilot advances the position. Advance moves a short distance manually. Heading, speed, altitude or depth, year and weather control the journey. Live weather is optional and sends coordinates to Open-Meteo.

Flying includes aircraft, birds, dragons, griffins and sky mantas. Space switches to the globe and starfield simulation. Driving includes cars and horse-drawn wagons and stagecoaches. Riding includes horses, mules, camels and elephants. Underwater includes divers, mermaids, sharks, whales, squid, sea dragons and submersibles. Underground includes drills, moles, worms and crystal wyrms. Use Rider / Pilot or Creature / Vehicle for the point of view. Follow Figure and Survey Above change the camera pose. Pitch, roll, zoom and scene detail adjust the composition. Detail and Signal show navigation markings. Reset Camera restores the default view.

For a Moon expedition, choose Lunar and select Lunar Rover, Astronaut, Lunar Hopper or Lunar Alien. Enable Navigation and Autopilot, or press Advance. Choose a lunar region for a different procedural surface. Follow Figure shows the explorer or vehicle from behind. The regions are artistic interpretations. Open LROC QuickMap for real lunar mapping.

For Earth travel, click the world map or enter latitude and longitude in Global 3D Map / Google. Open current Earth coordinates in Google Earth opens the selected location in a separate tab. In the Google map, Use Map Center adopts the camera location and Fly From Here starts navigation. Return to Stargate to see the procedural scene. Photorealistic 3D coverage varies by location.

Travel uses a clear first-person view, a follow view or a survey view. No vehicle interior or windshield overlay is drawn over Stargate.

Ocean, cavern, creature and space scenes are artistic simulations. The procedural terrain is not a survey of the selected coordinates. Move Mirror can overlay the hardware screen when Schwung’s display stream is reachable. Adjust its position, size and opacity and choose whether it passes through global FX.

## Global 3D map

In Travel, expand Global 3D Map / Google. Enter a Google Maps JavaScript API key configured for the required APIs and permitted website origin, then select Open 3D Map. The Google Cloud project may require billing. Enter latitude and longitude or search a place name. Use Map Center to adopt the position after moving the map. Coverage and detail vary by region. The key stays in the current page session.

The Google view is a separate attributed map element. Return to Stargate before recording or saving a still. The map is not copied into the Stargate canvas or processed by its effects. The procedural travel view remains available without a key. Check Google Maps Platform terms before using imagery in other outputs.

## Location sound and field samples

Expand Location Sound / Field Sampler in Travel. Play Ambience starts a synthesized soundscape. Auto follows the travel mode and available weather information. Select ocean, rain, wind, forest, traffic, cavern or space for a fixed sound. Volume controls playback. The sound feeds visual analysis and can be selected as Location Ambience in the MP4 recording source menu.

For real field recordings, enter a Freesound API key, search a radius around the current coordinates and preview a CC0 result. Availability depends on contributors and the network. These are past recordings, not live microphones. Source and creator information appears in the status line. Keep that information with exported work. Check Freesound’s API terms for your use.

Download WAV saves up to 2.5 seconds from the current playback position as mono PCM. To assign the same segment to a Move drum pad, run the included localhost relay with AFTERTIME_SSH_TARGET=ableton@move.local node aftertime-relay.mjs http://move.local:7700. This requires working SSH key authentication and permission to write the Oracle sample folder. Open the localhost address printed by the relay, select the drum track and pad, then choose Assign to Move Pad. The chosen pad is replaced with the sample. The relay transfers a new uniquely named WAV into /data/UserData/schwung/aftertime-oracle-samples and requests a load on the selected pad. Check the drum pad and sequence it normally. The relay must be running with the SSH target configured. A failed load can leave the transferred WAV in that folder.

In Stargate / Display / Scope Overlay, enable the perspective oscilloscope. Adjust opacity, size, XY position, color, depth, perspective and glow. The trace interpolates the available waveform samples and retains short visual trails. Scope settings are stored in this browser.

## Floating preview and recording
The preview stays visible beside the sound workspace. Drag the divider to resize the workspaces. Use the Preview menu to choose Compact, Balanced, Large or Hidden, or drag the lower-right grip on the image to choose a custom size. On small screens, switch the lower panel with Sound Controls or Stargate Controls. Full Screen expands the preview, and Pop Out opens a separate window when the browser permits it. If a pop-up is blocked, allow it for the Move address or use Schwung’s Pop out to open the Studio. The preview can also be hidden for more editing space.
Select Schwung Live Mix for the Move mix, or File Deck or Computer Audio Input for another source. Enable Mirror Display for the Schwung audio stream. Record Peak Safety is on by default. It applies a recording-only compressor just below full scale and shows the resulting capture peak; it does not change the live Move mix or normalize quiet performances. Balance the tracks and master in Mixer / Master before recording. Choose Record MP4, perform, then Stop Recording. Save File or Download saves the combined video. The video track comes only from the Stargate canvas, so browser pointers, controls and the Move screen are excluded. Deliberate touch effects drawn into Stargate remain visible.
To obtain separate files, enable Include Separate Video + WAV ZIP before recording. After stopping, choose Download ZIP Stems for a video-only MP4 and stereo PCM WAV. This option uses a second video encoder and additional memory. ZIP files are limited to 4 GB. Browser MP4 support and audio permissions are required. Test a short recording first.

## References and implementation
The master controls draw on the general workflows of Ableton Live EQ and compression and the Drawmer 1977 channel strip. The rhythmic effects take inspiration from the public Esspee project’s effect categories. Oracle’s implementations use original DSP and have their own names. They do not reproduce proprietary firmware or claim exact hardware emulation.

## Chromatic oscillator tuning

In Synth / Oscillators, encoders 1–6 shape the two oscillators. Encoder 7 toggles Chromatic Tuning and encoder 8 sets Oscillator 2 pitch. With Chromatic Tuning off, encoder 8 selects Unison, Fifth, Octave, Octave + Fifth or Two Octaves. When it is on, encoder 8 sets a semitone interval from −24 to +24. This affects only Oscillator 2; it does not change the keyboard layout, scale or incoming MIDI notes. The same controls appear together in the Remote Studio Oscillators section.


## Visual clip follow actions and transitions

Open Stargate / Visual Sequence. Capture at least two scenes into adjacent clip slots. Select a filled slot, expand Follow Actions / Transitions, and check Enable on Clip. Follow Actions Global must also be checked. Start the Move transport and launch the clip. Its action runs on the shared beat clock.

Choose Action A and Action B. A Chance sets the percentage for A and B receives the remaining probability. No Action lets the clip keep looping. Stop stops clip playback. Play Again restarts the current clip. Previous, Next, First and Last navigate the contiguous group of filled slots. Any chooses from that group and Other excludes the current slot when alternatives exist. Jump targets a chosen slot anywhere in the grid. An empty jump target leaves the clip looping.

With Link to Clip Length checked, Loops sets how many full clip cycles pass before the action. Uncheck it to set an independent duration in beats, in quarter-beat increments. One bar is four beats. Follow actions take precedence over the clip chain while enabled for the playing clip. Turn off the global switch to edit or run the manual chain without follow jumps. Changing a running clip’s follow settings restarts its follow timer.

Choose Crossfade, Spectral erosion or Iris reveal for transitions. Fade Beats controls the transition duration. Spectral erosion uses an original procedural reveal field with a soft edge that responds to audio energy. The transition settings and follow actions are saved with the exported clip JSON and in browser storage.

## Move · Shift shortcuts
Hold Shift to illuminate the available step buttons. The small lamps directly beneath the buttons show which shortcuts are available in Oracle; they are driven through Schwung’s separate button-LED CC channel. The larger RGB step pads continue to show sequence state. Step 8 lights only for a drum track because 16 Pitches is not a synth shortcut. Release Shift to return to the current page. The printed legends beneath the row are physical markings and cannot be redrawn by the module.
Step 1 opens Project. Step 2 opens Oracle Settings. Step 3 opens Workflow. Step 5 opens Tempo. Turn the jog to adjust it, hold Shift for fine increments and click to return. Step 6 toggles the metronome. Step 7 opens Groove for swing. Step 8 toggles 16 Pitches on drum tracks and does nothing on synth tracks. Step 9 opens key and scale. Step 10 toggles full velocity. Step 11 opens Arp / Repeat.
New sequences start at one bar of 16 steps. Live recording defaults to free timing. In Workflow, set the record quantization grid to Off for unquantized recording. On Move use Shift + Step 3 and turn encoder 4 to Off, or use the Workflow grid control in Remote Studio. Existing saved projects retain their quantization setting. Shift + Step 16 quantizes the selected sequence on demand.
Step 15 doubles the selected loop when its doubled length fits the 16-step limit. Use Delete + Play to clear the selected sequence, or hold Delete and press an individual step to clear it. Step 16 quantizes the selected track’s timing offsets using the Workflow strength. Steps without assigned actions remain dark. Move’s Wi-Fi, firmware and system settings belong to the host and remain available in stock Move or Schwung settings.
In Workflow, encoder 1 toggles automation arm, encoder 2 sets quantize strength, encoder 3 toggles full velocity and encoder 4 selects the live quantization grid. In Groove, turn the jog or encoder 1 to adjust swing. In Arp / Repeat, encoder 1 selects Off, Up, Down or Random, encoder 2 selects the rate, and encoder 3 switches HOLD. Remote Studio also has a Hold Notes button on synth tracks. Hold notes or drum pads to hear the pattern. Arpeggiation applies to live playing. Sequenced notes retain their programmed timing.
On the Morph pages, Shift + encoders 1 and 2 control the current sound’s morph X and Y. Elsewhere Shift + encoders makes fine adjustments. Use the Morph page for independent snapshot weights. Click the jog to open the section menu and turn it to navigate pages. Back closes a menu or returns to the previous view.

## Step expression
On Move, open Sequencer / Step Expression with the jog. Press a step to select it without changing its notes. Encoders 1–6 set ratchet count, chance, timing offset, condition, gate and velocity. Conditions use the current loop cycle. Press Play to hear the changes. Return to the sequence page to add or remove notes.
In Remote Studio, open Sequencer and select a step. The Step Expression controls below the row edit that step in the selected lane. Reset Step Expression restores its defaults. The selected step stays selected while the playhead moves. Drum expression applies to the selected drum lane.

## Mixer meters
Open Mixer / Master in Remote Studio. The four track meters and stereo master meters appear together. The bright bar is RMS, the dim extension is the fast peak and the line holds the recent peak. Readouts are in dBFS. The top indicator lights for peaks at or above 0 dBFS. Track meters measure the post-fader signal. Master L and R measure the output after mastering. Open Routing / Looper under a track for sends, input and loop controls. On Move, open Mixer to see the four tracks and a combined master meter on the OLED.
Meter data is measured in the DSP and displayed at the rate supported by the Schwung connection. Browser animation smooths the display between updates. The readings are sample peak and RMS, not oversampled true peak or loudness measurements. Check levels during a short recording before exporting a full performance.

## Stargate visual-only build
The separate AFTERTIME STARGATE Overtake follows the final Move mix on Schwung versions supporting end-of-chain Overtake audio FX. Install its own archive and select it from Overtake. The adapter passes audio through unchanged and analyzes the mix for visual response. It does not replace the stock instruments. Only one Overtake can be active at a time. Use the full Oracle build for the four-track synth and drum rack.
In Studio, open Stargate / Signal to select a spectral display. The spectrum uses the rack output or the visual-only input. The scope and spectrum respond to audio. On Move, open Spectrum View in Visuals and use step buttons to choose the display. Browser file playback can also drive the browser display. The visual-only build requires a compatible Schwung host for final-mix routing.

## Web video and visual development
In Stargate’s media controls, add a supported direct video URL or an official YouTube or Vimeo embed. Embedded players remain separate browser elements and cannot be captured into the canvas or warped by its shader effects. Direct video requires a server permitting cross-origin canvas access for recording. Local uploads remain the most reliable capture source. Use the visual evolution and touch preset controls to vary the field while audio plays. Test performance and recording on the device you intend to use.

## Crash site scene

In Stargate / World, open Field Phenomena and choose Crash Site or the Crash Site Scene button. The Downed Craft, Impact Scar, Ion Smoke, Hull Sparks and Emergency Beacon layers can also be switched independently. Choose Cinematic or Pulp Comic for the illustration treatment. The scene is rendered into the visual canvas and can be captured with the video.

## Separate preview window

Choose Pop Out on the Stargate preview. On desktop, drag the new window by its title bar to another monitor and resize it from the window edges. Keep the original Studio open to feed the preview. Double-click the image or press F for fullscreen. Browser popup settings can block the window. Some browsers open a tab instead, and mobile devices may not support separate windows.


## Move control reference

The complete control study and implementation limits are in [Move control reference](MOVE_CONTROL_REFERENCE.md).

Start on the Play page. Select a track with its track button. Press Record, play the pads and press Record again to stop overdubbing. Play stops the transport and disarms recording. The Record LED is red while armed. To enter notes by step, hold a pad and press a step, or hold a step and press a pad. Tap a populated step to remove it. On a drum track, the steps follow the last selected drum pad. Hold a step and turn the jog right to lengthen its trig or left to shorten it. Each detent changes length by 10% of a step, up to 16 steps. Hold Shift for 1% increments below one step and 10% increments above it. The step remains in place when you release it. Synth notes release when their length expires. Drum gates shorten or extend the voice where the sound supports it. Hold a step and turn an encoder to edit its parameter lock. Undo reverses supported edits and Shift + Undo redoes them.

Hold a track button and turn the volume encoder to adjust its level. Hold Mute and press a track to mute it. Hold Shift + Mute and press a track to solo it. Click the jog for navigation, turn it to move through choices and click to open one. Back closes the menu. The host escape chord remains Shift + touch Volume + jog click.

The current engine stores up to 16 steps per track. Loop length is adjustable from 1 to 16 steps. At 1/16 resolution this is one bar maximum. Multi-bar loop selection and doubling operate within that limit. Multi-bar clip editing, stock Move’s full capture workflow and system settings are not implemented in Oracle. Use Schwung or stock Move for host settings.


## Move drum pad focus

Select a drum track and play a pad. The display opens that pad’s Sound page and the eight encoders control its model, pitch, tail, color, level, sweep, noise and pan. Play a different pad to switch its controls immediately. If you are already editing Drum EQ, Fold, Waves or another drum section, playing a pad keeps that section open and selects the new voice. Hold a step while pressing a pad to enter a note without leaving the sequencer. Use Shift + Back to return home, or click the jog for section navigation.

## Media transform and video sampling

In Stargate, choose Media, then Sources to find Media Transform. Import an image or video at the preview, or play a direct HTTPS video under Web Video. X, Y, Width, Height and Rotation position the source. Crop removes edges of the source. Edge Feather softens the transformed boundary. Opacity, Hue, Saturation and Brightness change the source before the global video effects. Enable Drag on Preview to move it with a pointer or touch. Disable it to use the normal touch effects. Reset Transform restores the defaults.

YouTube and Vimeo links open in a visible provider player. Use its own playback and volume controls. These frames do not enter the Stargate canvas or recordings. YouTube’s API policies prohibit modifying or separating its audiovisual content, and browser isolation prevents reading the iframe’s pixels or audio. Use a local file you have permission to use for transform, effects and sampling. Direct video URLs need server permission for cross-origin access.

Import a local video, then select Video Audio to Sampler, or choose the video directly in Drum Samples / Break Slicer. A supported browser codec is required. Set Start and Length in seconds and apply the region. The sampler accepts up to 30 seconds per region and detects transients or divides the region into equal slices. Edit markers on the waveform, then import to a pad or map slices to the rack. The local relay with SSH configured is required to transfer audio to Move. The selected sample can use the normal drum insert and master effects.


## Crossfading
In Master FX / Mix, enable Track Crossfader. Assign each track to A, B or Bypass and move the A/B fader. The DSP uses equal-power gains and preserves the track faders. Settings are saved with the project.
In Stargate, open Environment Playlist and add environments or local media. Enable Manual A/B, choose Source A and Source B, and move the crossfade fader. Smooth and Linear curves are available. Turn Manual A/B off to use the timed playlist transitions.

## Earth terrain and abstract art
Open Travel, enable navigation, then open 3D Terrain / Satellite and enable it. Select NASA Global, USGS United States or MapTiler Global. MapTiler needs your own key. Terrain downloads elevation and imagery tiles and uses WebGL in the browser. NASA global imagery has limited resolution, especially when enlarged. USGS coverage is regional. If tiles or WebGL are unavailable, the procedural scene remains visible. Space, lunar, underwater and underground views remain procedural. Terrain credits are shown in the preview and export. Review the source terms and https://github.com/tilezen/joerd/blob/master/docs/attribution.md before publishing.
Open Field Phenomena / Art & Signals for spectral ribbons, glass torus, ink currents, contours, folded lattice, chromatic caustics, kinetic moiré and cellular glass. Choose an art theme or enable individual elements. Randomize Visuals can select abstract elements. Crash Site remains an optional theme.

## Drum engine selection and kit design
Select a drum track, then choose Drum Engine in Remote Studio or use K4 on the Move Track page. The choice is retained when changing the track type. Loading a kit selects that kit's own engine and insert settings. Play a pad to focus its sound controls. Sound Browser lets you swap the individual voice or load a whole kit from Patches.
The Drum Kit menu replaces the complete 88-pad rack. Sound Browser replaces an individual pad. Kits use distinct kick, snare, clap, hat, cymbal, wood, bell and glitch roles, with related variations in later banks. The engines vary the excitation and resonances. Use the Noise control sparingly for body-focused sounds, and select Drum Waves or Drum Fold for a more synthetic character. Listen at a comfortable level and use the mixer meters to check headroom.

## Shift lights and host controls
Hold Shift and look at the small legend lamps beneath the 16 step buttons. They use Schwung’s button-LED channel, separate from the larger RGB step lamps above. Available Oracle shortcuts light bright white; the sequence state remains on the step pads. Step 8 lights only for drum tracks. The printed icons cannot be redrawn by an Overtake module. Host Wi-Fi, firmware and global MIDI settings remain in Schwung or stock Move. The host escape chord is Shift + touch Volume + jog click.

## Remote sequencer and Files / Help

Open Play / Sequencer and select a track in the rack. The playing pads and sequence editor follow that track automatically. Use the instrument selector in the rack to change a track between synth and drums. Changing an instrument replaces its engine settings, so save the project first if needed.

On a synth track, press and hold a labeled note pad to hear it. Click a note to stage it, then click a step to store the staged notes. With no notes staged, clicking an occupied step clears it. Hold a step and press notes to add or remove notes on that step. Select a step to edit its ratchets, chance, condition, offset, gate and velocity in Step Expression. On a drum track, choose the pad, then toggle its steps. Use the drum controls to change its sound and processing. Play All runs the shared transport.

Files / Help opens Field Manual in a Studio dialog. Close it to return to your controls. 16:9 Record View enlarges the visual field in the Studio. Return to Studio closes it. Open Separate Window is available there when the browser permits pop-ups. Recording is started from the video capture controls.
