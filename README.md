# AFTERTIME ORACLE

An audiovisual performance instrument for Ableton Move and Schwung, by Moongriffin.

Four independent synth or drum tracks meet Stargate’s visual clips, modulation and browser-based capture.

Build **0.20.44** is installed on Move as the single active Aftertime module. It adds a three-area Remote Studio (**SYNTH / SAMPLER / VISUALIZER**) and visible two-column page navigation on narrow screens. The supervised local-network entry point at **http://move.local:7731/** opens directly into the studio alongside Schwung Manager's port-7700 route. A clean Chrome check on Move reached MOVE LINK ACTIVE at 390×844 with all nested page buttons visible. Physical Move timing, Safari behavior, full audio workflow, visualizer performance and listening sign-off remain open. Historical instrument profiles are original parameter recipes built from the Oracle engine, not copied factory patches or circuit-perfect hardware emulations. Move kit browsing supports staged selection, pad audition, jog-click loading and cancel.

## Current review build 0.20.44

[Download the Overtake tarball](docs/oracle-site/aftertime-oracle-v0.20.44.tar.gz) · [SHA-256](docs/oracle-site/aftertime-oracle-v0.20.44.tar.gz.sha256) · [Performance manual](docs/AFTERTIME_ORACLE_MANUAL.md) · [PDF](docs/oracle-site/manual.pdf) · [Visual guide](docs/oracle-site/index.html)

[The build is installed and the local-network page is verified; the physical performance and sound acceptance gates remain open.](docs/WORK_QUEUE.md)

[Remote Studio Manager route](docs/REMOTE_UI_LOCAL_SERVER.md) documents the full-page entry point and connection-status meanings.

[Audio Bench and validation order](docs/AUDIO_AUDIT_TOOL.md) documents WAV rendering, calibrated spectra, sound checks, and the remaining Move timing/soak gates.

[Visual-only Stargate](docs/oracle-site/aftertime-stargate-v0.20.32.tar.gz) remains a separate archive.

[Historical sound family research](docs/HISTORICAL_SOUND_FAMILIES.md) documents the design references and the original preset approach.

[Request audit and remaining work](docs/REQUEST_AUDIT.md) separates implemented source behavior from items that still need Move verification or further development.

The preset and effect names describe original sound families. Reference research and open implementation work are tracked separately in the audit documents.

Install with the Overtake installer for your Schwung version. Back up existing projects and the previous module first. The manual covers setup, controls and recording requirements.

## Development

Use Node 22.6 or later, a C compiler and pthreads for host tests. Run `npm test`. Build the AArch64 package with `npm run build` using an AArch64 cross compiler, Zig or Docker. The archives are written to `dist/aftertime-oracle-module.tar.gz` and `dist/aftertime-stargate-module.tar.gz`.

The optional manual generator requires Python and ReportLab. Run `python3 scripts/build-oracle-manual.py` to regenerate the HTML and PDF.

## Dependencies and provenance

Oracle’s instrument and Studio live in `src/overtake/aftertime_oracle`. The full Moveforge development harness is maintained separately in the [original repository history](https://github.com/elliotmross-max/Aftertime-Oracle/tree/main). Only the host ABI headers and shared DSP helpers needed to compile Oracle are vendored under `vendor/`. See [NOTICE.md](NOTICE.md) for their provenance and existing third-party notices.

PHANTOM MATRIX remains a separate instrument.
