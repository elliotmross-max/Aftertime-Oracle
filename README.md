# AFTERTIME ORACLE

An audiovisual performance instrument for Ableton Move and Schwung, by Moongriffin.

Four independent synth or drum tracks meet Stargate’s visual clips, modulation and browser-based capture.

Version 0.20.26 keeps the 404 synth voices and 160 kits and improves the Remote Studio and Move navigation: audio sections can fold or open separately, Stargate sections can fold or pop out, and the mixer is one click away on the browser and Shift + Step 4 away on Move. Module Desk now separates synth profiles from audio effects. A final linked -1 dB output safety stage protects against summing peaks. New projects start with master echo and space off; zero-wet echo, filter, reverb and inactive performance-pad DSP paths are bypassed. The ARP Tones family enables the arpeggiator when loaded; Clavi and mallet-inspired families are labeled as inspirations rather than physical models.

## Test build 0.20.26

[Download the Overtake tarball](docs/oracle-site/aftertime-oracle-v0.20.26.tar.gz) · [SHA-256](docs/oracle-site/aftertime-oracle-v0.20.26.tar.gz.sha256) · [Performance manual](docs/AFTERTIME_ORACLE_MANUAL.md) · [PDF](docs/oracle-site/manual.pdf) · [Visual guide](docs/oracle-site/index.html)

[Visual-only Stargate](docs/oracle-site/aftertime-stargate-v0.20.26.tar.gz) follows the final Move mix on compatible Schwung builds.

[Historical sound family research](docs/HISTORICAL_SOUND_FAMILIES.md) documents the design references and the original preset approach.

[Request audit and remaining work](docs/REQUEST_AUDIT.md) separates implemented source behavior from items that still need Move verification or further development.

Install with the Overtake installer for your Schwung version. Back up existing projects and the previous module first. The manual covers setup, controls and recording requirements.

## Development

Use Node 22.6 or later, a C compiler and pthreads for host tests. Run `npm test`. Build the AArch64 package with `npm run build` using an AArch64 cross compiler, Zig or Docker. The archives are written to `dist/aftertime-oracle-module.tar.gz` and `dist/aftertime-stargate-module.tar.gz`.

The optional manual generator requires Python and ReportLab. Run `python3 scripts/build-oracle-manual.py` to regenerate the HTML and PDF.

## Dependencies and provenance

Oracle’s instrument and Studio live in `src/overtake/aftertime_oracle`. The full Moveforge development harness is maintained separately in the [original repository history](https://github.com/elliotmross-max/Aftertime-Oracle/tree/main). Only the host ABI headers and shared DSP helpers needed to compile Oracle are vendored under `vendor/`. See [NOTICE.md](NOTICE.md) for their provenance and existing third-party notices.

PHANTOM MATRIX remains a separate instrument.
