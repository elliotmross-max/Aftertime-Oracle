# AFTERTIME ORACLE

An audiovisual performance instrument for Ableton Move and Schwung, by Moongriffin.

Four independent synth or drum tracks meet Stargate’s visual clips, modulation and browser-based capture.

The current source generates **632 synth voices and 164 kits**. Its historical instrument profiles include MOOG LINEAGE, ARP, Roland and Buchla studies, plus pipe organ, orchestral strings, electromechanical keys, electric mallets, synth winds, percussion voices, plucked/tape keys, and Korg/Yamaha design archives. These are original parameter recipes built from the existing Oracle engine, not copied factory patches or circuit-perfect hardware emulations. Move kit browsing supports staged selection, pad audition, jog-click loading and cancel. DSP and source-level workflow checks pass; listening and control acceptance on physical Move remain necessary.

## Test build 0.20.36

[Download the Overtake tarball](docs/oracle-site/aftertime-oracle-v0.20.36.tar.gz) · [SHA-256](docs/oracle-site/aftertime-oracle-v0.20.36.tar.gz.sha256) · [Performance manual](docs/AFTERTIME_ORACLE_MANUAL.md) · [PDF](docs/oracle-site/manual.pdf) · [Visual guide](docs/oracle-site/index.html)

[Visual-only Stargate](docs/oracle-site/aftertime-stargate-v0.20.32.tar.gz) remains the separate compatible build; this release changes the full Oracle Remote Studio.

[Historical sound family research](docs/HISTORICAL_SOUND_FAMILIES.md) documents the design references and the original preset approach.

[Request audit and remaining work](docs/REQUEST_AUDIT.md) separates implemented source behavior from items that still need Move verification or further development.

[Studio gear taxonomy](docs/STUDIO_GEAR_TAXONOMY.md) documents the implemented Vault profiles, accurate equipment families and the remaining original instrument, MIDI FX and audio FX work.

Install with the Overtake installer for your Schwung version. Back up existing projects and the previous module first. The manual covers setup, controls and recording requirements.

## Development

Use Node 22.6 or later, a C compiler and pthreads for host tests. Run `npm test`. Build the AArch64 package with `npm run build` using an AArch64 cross compiler, Zig or Docker. The archives are written to `dist/aftertime-oracle-module.tar.gz` and `dist/aftertime-stargate-module.tar.gz`.

The optional manual generator requires Python and ReportLab. Run `python3 scripts/build-oracle-manual.py` to regenerate the HTML and PDF.

## Dependencies and provenance

Oracle’s instrument and Studio live in `src/overtake/aftertime_oracle`. The full Moveforge development harness is maintained separately in the [original repository history](https://github.com/elliotmross-max/Aftertime-Oracle/tree/main). Only the host ABI headers and shared DSP helpers needed to compile Oracle are vendored under `vendor/`. See [NOTICE.md](NOTICE.md) for their provenance and existing third-party notices.

PHANTOM MATRIX remains a separate instrument.
