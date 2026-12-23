# AFTERTIME ORACLE

An audiovisual performance environment for Ableton Move and Schwung, by Moongriffin.

Four independent synth or drum tracks share a transport. The Move Overtake provides hands-on playing, sequencing, parameter locks and editing. Remote Studio adds Stargate’s visual instrument, spectral editing, a local audio file deck and capture.

## Test build 0.19.4

[Download the Overtake tarball](docs/oracle-site/aftertime-oracle-v0.19.4.tar.gz) · [SHA-256](docs/oracle-site/aftertime-oracle-v0.19.4.tar.gz.sha256) · [Installation and performance manual](docs/oracle-site/manual.html) · [PDF](docs/oracle-site/manual.pdf)

Install using the Overtake installer for your Schwung version. Back up any existing AFTERTIME ORACLE installation and projects first.

## Start here

- [Visual guide](docs/oracle-site/index.html)
- [Performance manual](docs/AFTERTIME_ORACLE_MANUAL.md)
- [Browser manual](docs/oracle-site/manual.html) and [PDF](docs/oracle-site/manual.pdf)
- [Overtake architecture](docs/AFTERTIME_OVERTAKE_ARCHITECTURE.md)
- [Spectral DSP design](docs/AFTERTIME_ORACLE_DSP_ARCHITECTURE.md)

## Build

Run `node scripts/build-overtake.ts` from the repository root with an AArch64 Linux compiler, Zig or Docker available. The output is `dist/aftertime-oracle-module.tar.gz`. Install it as an Overtake using the installer for your Schwung version. See the manual for controls and capture requirements.

For native regression tests run `bash scripts/test-aftertime-oracle.sh`. To regenerate the PDF and browser manual, install Python ReportLab and run `python3 scripts/build-oracle-manual.py`.

## Architecture and boundaries

The module lives in `src/overtake/aftertime_oracle/`. Its C DSP owns the four-track instrument rack. Schwung supplies hardware integration and the Remote UI parameter bridge. The browser renders Stargate, visual clips and the optional file deck. Capture can use Schwung’s authenticated mirror PCM stream or a computer audio input. Browser encoding and permissions vary.

PHANTOM MATRIX is a separate instrument. This Overtake does not absorb its implementation. External Schwung instrument or effect hosting inside the four-track rack is not included.

The visual guide is included in the existing GitHub Pages build under `oracle-guide/` after the deployment workflow runs. Browser-local media and visual clips remain on the user’s device.

## Validation

The native tests cover distinct drum engines, wavefolding, step locks, project round trips, mixer meters and preset inserts. Hardware testing and a short MP4 capture are still recommended for each Move and browser combination. See the manual for the workflow.
