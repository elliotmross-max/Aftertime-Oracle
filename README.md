# AFTERTIME ORACLE

**An original audiovisual instrument for Ableton Move and Schwung, by Moongriffin.**

Four playable tracks combine custom synthesis, drum machines, sampling, sequencing and audio effects with **Stargate Field**, a live visual instrument and performance recorder. Aftertime Oracle is its own project and engine; Move and Schwung are its hardware and workflow foundation.

## Current build

**Version 0.20.36 · development preview**

The current source branch builds 632 synth voices and 164 drum kits. It includes wavetable and wavefold drum voices, per-pad sound editing, audio input and sampling tools, track and master processing, MIDI and modulation routing, visual scenes and effects, and browser-based capture. Historical instrument profiles are original recipes in the Oracle engine, not copied factory patches or circuit-perfect hardware replicas.

- [Open the current source branch](https://github.com/elliotmross-max/Aftertime-Oracle/tree/aftertime-oracle/standalone)
- [Download the Move Overtake package](https://github.com/elliotmross-max/Aftertime-Oracle/blob/aftertime-oracle/standalone/docs/oracle-site/aftertime-oracle-v0.20.36.tar.gz)
- [Package checksum](https://github.com/elliotmross-max/Aftertime-Oracle/blob/aftertime-oracle/standalone/docs/oracle-site/aftertime-oracle-v0.20.36.tar.gz.sha256)
- [Performance manual](https://github.com/elliotmross-max/Aftertime-Oracle/blob/aftertime-oracle/standalone/docs/AFTERTIME_ORACLE_MANUAL.md)
- [Request audit and known gaps](https://github.com/elliotmross-max/Aftertime-Oracle/blob/aftertime-oracle/standalone/docs/REQUEST_AUDIT.md)
- [Current build and Pages workflow](https://github.com/elliotmross-max/Aftertime-Oracle/actions/workflows/standalone.yml)

The **0.20.36 package is a test build**. GitHub Actions passed the regression suite, ARM cross-build and tarball check for the current source branch. The Pages deployment job failed before it started any steps, so the public visual guide has not yet been verified against this build. [See the latest workflow run](https://github.com/elliotmross-max/Aftertime-Oracle/actions/runs/52008704893). Listening and control acceptance on a physical Move still need to happen before treating this as a finished release.

## What it is

- **Audio:** four synth or drum tracks, sampled audio, sequencing, per-step locks, modulation and insert/return/master processing.
- **Visuals:** Stargate Field with visual scenes, FX, automation, source overlays and canvas-only video recording.
- **Move workflow:** compact instrument pages, Shift shortcuts, step and pad navigation, preset browsing and physical control mapping.
- **Remote Studio:** detailed sound editing, mixer visibility, visual control and recording in a browser.

See the [visual guide and manuals](https://elliotmross-max.github.io/Aftertime-Oracle/oracle-site/) for the current public documentation once the Pages workflow finishes.

## Build and test

Use Node 22 or later, a C compiler and the AArch64 cross compiler, Zig or Docker. Run `npm test` for the regression suite and `npm run build` to package the Move module. See the [development workflow](https://github.com/elliotmross-max/Aftertime-Oracle/blob/aftertime-oracle/standalone/README.md#development) for details.

## Provenance

Aftertime Oracle is an original Moongriffin project. See [NOTICE.md](https://github.com/elliotmross-max/Aftertime-Oracle/blob/aftertime-oracle/standalone/NOTICE.md) for dependencies and attribution. The earlier repository scaffold remains in [history](https://github.com/elliotmross-max/Aftertime-Oracle/tree/main).
