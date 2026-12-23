# Oracle control model

## Hardware boundary

Use the Move manual as the reference for standalone gestures. Oracle owns its four tracks, instruments and sequence state in Overtake. Move owns its native Sets, system Setup, connectivity and Control Live mode. Exit Oracle to access native system settings. The module does not call the Live API.

Shift + Step 1 opens Oracle projects, 5 tempo, 6 metronome, 9 key/layout, and 10 full velocity for played pads. The remaining Shift steps are unassigned. The jog menu contains Oracle-specific sound, mixer, sequence, visual and settings pages. Shift + jog adjusts tempo in tenths on the Tempo page. Do not assign native shortcuts to unrelated Oracle features.

## References

The [Move manual](https://www.ableton.com/en/move/manual/) describes standalone behavior. The [unofficial Live 12 Move control surface reference](https://midiremotescripts.structure-void.com/reference/live12/Move/) lists device banking, note editing, transport, track lists, repeat and LED components. It describes the Live control surface, not a standalone firmware API.

The [legacy Live Object Model](https://docs.cycling74.com/legacy/max5/refpages/m4l-ref/m4l_live_object_model.html) describes Live 8.1b7. Its parameter metadata and get/set/observe pattern are useful models for a shared Oracle control registry. The Live API requires Live and does not grant Overtake access to Move's native projects or settings. Any future Live bridge should be a separate integration.
