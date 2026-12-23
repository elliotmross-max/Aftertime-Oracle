# Oracle host routing

## Current behavior

The released Oracle module is an Overtake generator. Schwung renders generator output into a deferred buffer and adds it to the Move mailbox mix. Taking over the display and pads does not guarantee that stock Move audio is muted. Oracle currently has no supported switch that disables the stock instruments.

## Proposed operating modes

- **Oracle only** should be the default for a future mix-host build. Render Oracle's four tracks and replace the incoming final mix with Oracle audio. This would also suppress other Schwung sources in that mix. Clearly show that scope.
- **Move input** should be opt-in. Feed the incoming stereo mix through an input gain and into Oracle's master filter, delay and reverb alongside Oracle tracks. Use a wet/dry balance, peak meters and headroom. Avoid a second copy of the input reaching the output.
- **Bypass** should pass the incoming mix unchanged and silence Oracle's own tracks. Provide an immediate way to exit Overtake and restore normal operation.

Schwung's local source supports Overtake audio effects with the end_of_chain capability. The host invokes process_block on the final Move plus Schwung mix. A future Oracle build could expose the audio FX entry point instead of the generator entry point, render its own rack inside process_block and select which incoming samples to retain. The existing host loader prefers the generator entry point if both are exported. This is a proposed integration, not a feature of the current package.

## Hosting other instruments

Schwung exposes separate generator, audio FX and MIDI FX interfaces. Its Signal Chain host already manages module discovery, instances, parameter metadata and lifecycle. A clean integration would request a supported host service for slot loading and MIDI routing, or build a carefully scoped compatible host layer. Do not load or destroy plugins on the real-time audio thread. Preserve per-slot state and handle unavailable plugins when restoring a project.

Each of the four Oracle slots could select Oracle Synth, Oracle Drums or a compatible Schwung generator. MIDI FX would precede the generator and audio inserts would follow it. Keep the shared master effects after the slot mixer. External plugin support needs capability checks and integration tests for note-off, clock, parameter recall and CPU limits.

The stock Move instruments are not documented as loadable Schwung plugins. The final stereo mix is a possible input, but individual stock devices cannot be assumed to be available as independent Oracle slots. Investigate supported routing with Schwung maintainers before promising per-track access.

## Validation before release

1. Confirm the installed Schwung build supports end-of-chain Overtake FX and test both entry and exit.
2. Play stock Move audio and Oracle notes together. Verify Oracle only suppresses the incoming mix and Move input passes it exactly once.
3. Verify bypass and project restore, including note-offs and input mode persistence.
4. Compare audible output with the Remote Studio analyzer and exported MP4. The inspected host source builds its capture snapshot before end-of-chain Overtake FX, so the existing mirror stream may omit those effects. A post-FX capture path or host-supported equivalent is needed.
5. Profile four active instruments with inserts and verify recovery if a requested module is missing.

## Source references

- Schwung src/schwung_shim.c, generator render and end-of-chain FX processing
- Schwung src/shadow/shadow_ui.js, end_of_chain capability handling
- Schwung src/host/audio_fx_api_v2.h and midi_fx_api_v1.h, plugin interfaces
- Schwung docs/MODULES.md, Signal Chain and Overtake documentation

## Experimental adapter

An uninstalled prototype in dsp/oracle_mix_host.c exposes the audio FX ABI and renders the Oracle rack into the end-of-chain output. The regular package still uses the generator ABI. To try the adapter in a separate build, compile oracle_mix_host.c and gematria_reverb.c as the shared library in place of aftertime_oracle_dsp.c, and set capabilities.end_of_chain to true in the test module manifest. The adapter accepts host_input_mode values 0 (Oracle only), 1 (input plus Oracle), and 2 (bypass), and host_input_gain from 0 to 1. These are runtime controls and are not yet saved in project files or exposed in the UI.

The local test tests/test_oracle_mix_host.c exercises the three modes. Hardware validation, host version checks, capture routing, control integration and persistence remain outstanding. Bypass pauses rack processing, so note and transport recovery also need testing before release.
