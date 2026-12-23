# Source provenance

AFTERTIME ORACLE is developed by Moongriffin.

The standalone source was extracted from the Oracle review snapshot at commit
746e1d6a772d394889f99288f8ab9c64022cfbca. The original repository retains the
complete Moveforge history, including work by Em D (GitHub m-dwyer). The
standalone project uses the minimal headers listed below.

- `vendor/host/plugin_api_v1.h` and `vendor/host/audio_fx_api_v2.h` are Schwung ABI headers from the Moveforge checkout.
- `vendor/modules/_shared/dsp_runtime.h` is the Moveforge shared runtime helper from that checkout. Its original identifiers and comments are retained.

The module also includes Adventure Kid waveform data, Gematria reverb and MooniVibe code. Their notices are retained in `src/overtake/aftertime_oracle/dsp/` and included in the install archive.

The full Moveforge harness is available in the original history. It is not required to build this standalone package.
