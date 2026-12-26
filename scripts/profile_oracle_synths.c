#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../src/overtake/aftertime_oracle/dsp/aftertime_oracle_dsp.c"

/* Non-listening sweep of the full factory synth bank. This catches silent or
   non-finite presets, records the intentional noise amount, and makes output
   level/crest outliers easy to inspect before listening on Move. */
#define PROFILE_FRAMES 15400

int main(void) {
    static const int notes[] = {48, 60, 72};
    rack_t *rack = rack_create("/tmp", "");
    if (!rack) return 2;
    puts("preset,note,rms,peak,crest,noise,attack,level");
    for (unsigned preset = 0; preset < FACTORY_SYNTH_COUNT; preset++) {
        for (size_t n = 0; n < sizeof(notes) / sizeof(notes[0]); n++) {
            aftertime_state_t *state = rack->track[0];
            factory_synth_apply(state, preset);
            memset(state->voices, 0, sizeof(state->voices));
            memset(state->ladder, 0, sizeof(state->ladder));
            state->filter_l = state->filter_r = 0;
            note_on(state, notes[n], .85f, 0);
            double energy = 0.0, peak = 0.0;
            int16_t block[128];
            for (int pos = 0; pos < PROFILE_FRAMES;) {
                core_render_block(state, block, 64);
                const int count = PROFILE_FRAMES - pos < 64 ? PROFILE_FRAMES - pos : 64;
                for (int i = 0; i < count; i++) {
                    const double sample = (block[2 * i] + block[2 * i + 1]) / 65536.0;
                    energy += sample * sample;
                    if (fabs(sample) > peak) peak = fabs(sample);
                }
                pos += count;
            }
            const double rms = sqrt(energy / PROFILE_FRAMES);
            if (!isfinite(rms) || !isfinite(peak)) {
                fprintf(stderr, "non-finite output for preset %u note %d\n", preset, notes[n]);
                rack_destroy(rack);
                return 3;
            }
            printf("%u,%d,%.8f,%.8f,%.4f,%.4f,%.4f,%.4f\n", preset, notes[n], rms, peak,
                   peak / (rms + 1e-12), state->noise, state->attack, state->level);
        }
    }
    rack_destroy(rack);
    return 0;
}
