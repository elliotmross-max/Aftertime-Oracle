# AFTERTIME ORACLE

An audiovisual performance instrument for Ableton Move and Schwung, by Moongriffin.

Four independent synth or drum tracks meet Stargate’s visual clips, modulation and browser-based capture.

## Test build 0.19.5

[Download the Overtake tarball](docs/oracle-site/aftertime-oracle-v0.19.5.tar.gz) · [SHA-256](docs/oracle-site/aftertime-oracle-v0.19.5.tar.gz.sha256) · [Performance manual](docs/AFTERTIME_ORACLE_MANUAL.md) · [PDF](docs/oracle-site/manual.pdf) · [Visual guide](docs/oracle-site/index.html)

Install with the Overtake installer for your Schwung version. Back up existing projects and the previous module first. The manual covers setup, controls and recording requirements.

## Development

Use Node 22.6 or later, a C compiler and pthreads for host tests. Run `npm test`. Build the AArch64 package with `npm run build` using an AArch64 cross compiler, Zig or Docker. The archive is written to `dist/aftertime-oracle-module.tar.gz`.

The optional manual generator requires Python and ReportLab. Run `python3 scripts/build-oracle-manual.py` to regenerate the HTML and PDF.

## Dependencies and provenance

Oracle’s instrument and Studio live in `src/overtake/aftertime_oracle`. The full Moveforge development harness is maintained separately in the [original repository history](https://github.com/elliotmross-max/Aftertime-Oracle/tree/main). Only the host ABI headers and shared DSP helpers needed to compile Oracle are vendored under `vendor/`. See [NOTICE.md](NOTICE.md) for their provenance and existing third-party notices.

PHANTOM MATRIX remains a separate instrument.
