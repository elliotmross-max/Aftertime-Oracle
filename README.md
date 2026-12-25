# AFTERTIME ORACLE

An audiovisual performance instrument for Ableton Move and Schwung, by Moongriffin.

Four independent synth or drum tracks meet Stargate’s visual clips, modulation and browser-based capture.

Version 0.20.28 keeps the 404 synth voices and 160 kits. The Remote Studio Patch Bay now uses compact menus to add only the needed source and destination modules, then shows colored, source-coded virtual cables with click-to-connect or drag-to-connect. Stargate visual targets are included. Synth patches, the selected drum pad, or all kit voices can be varied without changing the sequence. The first drum bank is arranged in four role rows with distinct voices and lower default noise and send levels. DSP sweep tests check output level and voice differentiation; physical Move listening is still needed to judge the sound.

## Test build 0.20.28

[Download the Overtake tarball](docs/oracle-site/aftertime-oracle-v0.20.28.tar.gz) · [SHA-256](docs/oracle-site/aftertime-oracle-v0.20.28.tar.gz.sha256) · [Performance manual](docs/AFTERTIME_ORACLE_MANUAL.md) · [PDF](docs/oracle-site/manual.pdf) · [Visual guide](docs/oracle-site/index.html)

[Visual-only Stargate](docs/oracle-site/aftertime-stargate-v0.20.28.tar.gz) follows the final Move mix on compatible Schwung builds.

[Historical sound family research](docs/HISTORICAL_SOUND_FAMILIES.md) documents the design references and the original preset approach.

[Request audit and remaining work](docs/REQUEST_AUDIT.md) separates implemented source behavior from items that still need Move verification or further development.

Install with the Overtake installer for your Schwung version. Back up existing projects and the previous module first. The manual covers setup, controls and recording requirements.

## Development

Use Node 22.6 or later, a C compiler and pthreads for host tests. Run `npm test`. Build the AArch64 package with `npm run build` using an AArch64 cross compiler, Zig or Docker. The archives are written to `dist/aftertime-oracle-module.tar.gz` and `dist/aftertime-stargate-module.tar.gz`.

The optional manual generator requires Python and ReportLab. Run `python3 scripts/build-oracle-manual.py` to regenerate the HTML and PDF.

## Dependencies and provenance

Oracle’s instrument and Studio live in `src/overtake/aftertime_oracle`. The full Moveforge development harness is maintained separately in the [original repository history](https://github.com/elliotmross-max/Aftertime-Oracle/tree/main). Only the host ABI headers and shared DSP helpers needed to compile Oracle are vendored under `vendor/`. See [NOTICE.md](NOTICE.md) for their provenance and existing third-party notices.

PHANTOM MATRIX remains a separate instrument.
