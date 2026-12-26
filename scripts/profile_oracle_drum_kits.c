#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../src/overtake/aftertime_oracle/dsp/aftertime_oracle_dsp.c"

#define PROFILE_FFT 4096
#define PROFILE_FRAMES 24000
#define PROFILE_PI 3.14159265358979323846

static void fft(double *re, double *im, int n) {
    for (int i = 1, j = 0; i < n; i++) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
            double t = re[i]; re[i] = re[j]; re[j] = t;
            t = im[i]; im[i] = im[j]; im[j] = t;
        }
    }
    for (int len = 2; len <= n; len <<= 1) {
        const double angle = -2.0 * PROFILE_PI / len;
        const double wr0 = cos(angle), wi0 = sin(angle);
        for (int i = 0; i < n; i += len) {
            double wr = 1.0, wi = 0.0;
            for (int j = 0; j < len / 2; j++) {
                const int u = i + j, v = u + len / 2;
                const double tr = re[v] * wr - im[v] * wi;
                const double ti = re[v] * wi + im[v] * wr;
                re[v] = re[u] - tr; im[v] = im[u] - ti;
                re[u] += tr; im[u] += ti;
                const double next_wr = wr * wr0 - wi * wi0;
                wi = wr * wi0 + wi * wr0; wr = next_wr;
            }
        }
    }
}

static void profile_kit(unsigned kit) {
    static const char *roles[16] = {
        "sub-kick", "punch-kick", "drive-kick", "metal-kick",
        "snare-shell", "fm-snare", "clap", "rim", "closed-hat",
        "open-hat", "cymbal", "shaker", "wood", "bell", "tom", "glitch"
    };
    rack_t *rack = rack_create("/tmp", "");
    if (!rack) exit(2);
    rack_load_kit(rack, 2, kit);
    aftertime_state_t *base = rack->track[2];
    for (int pad = 0; pad < 16; pad++) {
        aftertime_state_t *state = malloc(sizeof(*state));
        if (!state) { rack_destroy(rack); exit(3); }
        memcpy(state, base, sizeof(*state));
        memset(state->drums, 0, sizeof(state->drums));
        for (int p = 0; p < DRUM_PADS; p++) state->sample_data[p] = NULL;
        trigger_drum(state, pad, .9f);

        double energy = 0.0, peak = 0.0, attack = 0.0, tail = 0.0;
        double window[PROFILE_FFT] = {0}, re[PROFILE_FFT] = {0}, im[PROFILE_FFT] = {0};
        int16_t block[128];
        for (int pos = 0; pos < PROFILE_FRAMES;) {
            core_render_block(state, block, 64);
            for (int j = 0; j < 64 && pos < PROFILE_FRAMES; j++, pos++) {
                const double x = (block[2 * j] + block[2 * j + 1]) / (2.0 * 32768.0);
                energy += x * x;
                if (fabs(x) > peak) peak = fabs(x);
                if (pos < PROFILE_FFT) window[pos] = x;
                if (pos < 480) attack += x * x;
                if (pos >= PROFILE_FRAMES - 4800) tail += x * x;
            }
        }
        for (int i = 0; i < PROFILE_FFT; i++) {
            const double hann = .5 - .5 * cos(2.0 * PROFILE_PI * i / (PROFILE_FFT - 1));
            re[i] = window[i] * hann;
        }
        fft(re, im, PROFILE_FFT);
        double low = 0.0, mid = 0.0, high = 0.0, weighted = 0.0, total = 0.0;
        for (int k = 1; k < PROFILE_FFT / 2; k++) {
            const double power = re[k] * re[k] + im[k] * im[k];
            const double hz = (double)k * SAMPLE_RATE / PROFILE_FFT;
            total += power; weighted += hz * power;
            if (hz < 200.0) low += power;
            else if (hz < 2000.0) mid += power;
            else high += power;
        }
        const double rms = sqrt(energy / PROFILE_FRAMES);
        const double attack_rms = sqrt(attack / 480.0);
        const double tail_rms = sqrt(tail / 4800.0);
        printf("%u,%d,%s,%.6f,%.6f,%.3f,%.6f,%.6f,%.3f,%.3f,%.3f,%.1f\n",
               kit, pad, roles[pad], rms, peak, peak / (rms + 1e-12),
               attack_rms, tail_rms, low / (total + 1e-20),
               mid / (total + 1e-20), high / (total + 1e-20),
               weighted / (total + 1e-20));
        free(state);
    }
    rack_destroy(rack);
}

int main(int argc, char **argv) {
    static const unsigned representative[] = {
        0, 1, 2, 4, 8, 11, 16, 24, 28, 31, 42, 63, 64, 80, 120, 159
    };
    puts("kit,pad,role,rms,peak,crest,attack_rms,tail_rms,low_ratio,mid_ratio,high_ratio,centroid_hz");
    if (argc > 1 && strcmp(argv[1], "all") == 0) {
        for (unsigned kit = 0; kit < FACTORY_KIT_COUNT; kit++) profile_kit(kit);
    } else {
        for (size_t i = 0; i < sizeof(representative) / sizeof(representative[0]); i++)
            profile_kit(representative[i]);
    }
    return 0;
}
