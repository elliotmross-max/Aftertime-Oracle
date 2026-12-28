#define _POSIX_C_SOURCE 200809L
#include <errno.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

#include "../src/overtake/aftertime_oracle/dsp/aftertime_oracle_dsp.c"

typedef struct {
    FILE *file;
    uint32_t bytes;
} wav_writer_t;

typedef struct {
    double peak, rms, active_rms, dc, tail_rms, corr, width;
    double attack_ms, decay60_ms;
    unsigned near_clip, clipped;
    int frames;
} metrics_t;

static int selected_kit = -1, selected_pad = -1;
static int selected_synth = -1, selected_fx = -1;
static const char *mode = "kits";
static const char *out_dir = ".";
static double audition_seconds = .75, measure_seconds = 1.75, gate_seconds = .40;

static void put_u16(FILE *f, unsigned v) {
    fputc((int)(v & 255u), f); fputc((int)((v >> 8) & 255u), f);
}
static void put_u32(FILE *f, uint32_t v) {
    put_u16(f, v & 65535u); put_u16(f, v >> 16);
}
static int wav_begin(wav_writer_t *w, const char *path) {
    memset(w, 0, sizeof(*w)); w->file = fopen(path, "wb");
    if (!w->file) { fprintf(stderr, "cannot create %s: %s\n", path, strerror(errno)); return -1; }
    fwrite("RIFF", 1, 4, w->file); put_u32(w->file, 0); fwrite("WAVEfmt ", 1, 8, w->file);
    put_u32(w->file, 16); put_u16(w->file, 1); put_u16(w->file, 2);
    put_u32(w->file, (uint32_t)SAMPLE_RATE); put_u32(w->file, (uint32_t)SAMPLE_RATE * 4u);
    put_u16(w->file, 4); put_u16(w->file, 16); fwrite("data", 1, 4, w->file); put_u32(w->file, 0);
    return ferror(w->file) ? -1 : 0;
}
static void wav_samples(wav_writer_t *w, const int16_t *samples, int frames) {
    if (!w || !w->file || frames <= 0) return;
    for (int i = 0; i < frames * 2; i++) put_u16(w->file, (uint16_t)samples[i]);
    w->bytes += (uint32_t)frames * 4u;
}
static void wav_silence(wav_writer_t *w, int frames) {
    if (!w || !w->file || frames <= 0) return;
    static const int16_t zeros[512] = {0};
    while (frames > 0) { int n = frames > 256 ? 256 : frames; wav_samples(w, zeros, n); frames -= n; }
}
static void wav_end(wav_writer_t *w) {
    if (!w || !w->file) return;
    fseek(w->file, 4, SEEK_SET); put_u32(w->file, 36u + w->bytes);
    fseek(w->file, 40, SEEK_SET); put_u32(w->file, w->bytes);
    fclose(w->file); w->file = NULL;
}
static double dbfs(double x) { return x > 1e-12 ? 20.0 * log10(x) : -120.0; }
static void measure_audio(const int16_t *x, int frames, metrics_t *m) {
    memset(m, 0, sizeof(*m)); m->frames = frames;
    double sum = 0, sq = 0, left_sq = 0, right_sq = 0, cross = 0;
    int first = -1, peak_at = 0, last_active = 0;
    for (int i = 0; i < frames; i++) {
        double l = (double)x[2 * i] / 32768.0, r = (double)x[2 * i + 1] / 32768.0;
        double a = fmax(fabs(l), fabs(r));
        if (a > m->peak) { m->peak = a; peak_at = i; }
        if (a >= .999) m->near_clip++;
        if (abs((int)x[2 * i]) == 32768 || abs((int)x[2 * i + 1]) == 32768) m->clipped++;
        sum += l + r; sq += l*l + r*r; left_sq += l*l; right_sq += r*r; cross += l*r;
        if (a > .0001) { if (first < 0) first = i; last_active = i; }
    }
    m->rms = sqrt(sq / fmax(1.0, (double)frames * 2.0));
    m->dc = sum / fmax(1.0, (double)frames * 2.0);
    m->corr = cross / sqrt(fmax(1e-20, left_sq * right_sq));
    double mid_sq = 0;
    for (int i = 0; i < frames; i++) {
        double l = (double)x[2*i] / 32768.0, r = (double)x[2*i+1] / 32768.0;
        double d = (l-r) * .5; mid_sq += d*d;
    }
    m->width = sqrt(mid_sq / fmax(1.0, (double)frames));
    if (first >= 0) {
        double active_sq = 0;
        for (int i = first; i <= last_active; i++) {
            double l = (double)x[2*i] / 32768.0, r = (double)x[2*i+1] / 32768.0;
            active_sq += l*l + r*r;
        }
        m->active_rms = sqrt(active_sq / fmax(1.0, 2.0 * (last_active-first+1)));
        double a10 = m->peak * .1, a90 = m->peak * .9, d60 = m->peak * .001;
        int at10 = -1, at90 = -1, end60 = -1;
        for (int i = first; i < frames; i++) {
            double a = fmax(fabs((double)x[2*i]), fabs((double)x[2*i+1])) / 32768.0;
            if (at10 < 0 && a >= a10) at10 = i;
            if (at90 < 0 && a >= a90) at90 = i;
            if (a >= d60) end60 = i;
        }
        if (at10 >= 0 && at90 >= at10) m->attack_ms = 1000.0 * (double)(at90-at10) / SAMPLE_RATE;
        if (end60 >= peak_at) m->decay60_ms = 1000.0 * (double)(end60-peak_at) / SAMPLE_RATE;
    }
    int tail_frames = (int)(.20 * SAMPLE_RATE); if (tail_frames > frames) tail_frames = frames;
    double tail_sq = 0;
    for (int i = frames-tail_frames; i < frames; i++) {
        double l=(double)x[2*i]/32768.0, r=(double)x[2*i+1]/32768.0; tail_sq += l*l+r*r;
    }
    m->tail_rms = sqrt(tail_sq / fmax(1.0, 2.0 * tail_frames));
}
static void report_row(FILE *csv, const char *kind, int index, int sub, const metrics_t *m) {
    fprintf(csv, "%s,%d,%d,%.2f,%.2f,%.2f,%.2f,%.2f,%.3f,%.1f,%.1f,%.2f,%.2f,%u,%u,%.4f,%.4f\n",
        kind,index,sub,dbfs(m->peak),dbfs(m->rms),dbfs(m->active_rms),
        dbfs(m->tail_rms),dbfs(fabs(m->dc)),m->corr,m->width,m->attack_ms,m->decay60_ms,
        1000.0*(double)m->frames/SAMPLE_RATE,m->near_clip,m->clipped,m->peak,m->rms);
}
static void clear_audio_state(rack_t *r, int slot) {
    for (int t = 0; t < RACK_TRACKS; t++) {
        aftertime_state_t *s = r->track[t];
        memset(s->drums, 0, sizeof(s->drums)); memset(s->voices, 0, sizeof(s->voices));
        s->seq_running = 0; s->arp_mode = 0; s->seq_clocked = 0; s->sample_clock = 0;
        for (int p = 0; p < DRUM_PADS; p++) s->drums[p].noise_state = 0x2345u + (unsigned)(p * 7919 + t * 31337);
    }
    memset(&r->insert_state[slot * INSERT_COUNT], 0, INSERT_COUNT * sizeof(insert_state_t));
    memset(r->delay_l, 0, MASTER_DELAY * sizeof(float)); memset(r->delay_r, 0, MASTER_DELAY * sizeof(float));
    if (r->reverb) gm_rev_reset(r->reverb);
    for(int bus=0;bus<2;bus++){
        memset(&r->return_state[bus],0,sizeof(r->return_state[bus]));
        if(r->return_rev[bus])gm_rev_reset(r->return_rev[bus]);
    }
    if(r->grey_state)memset(r->grey_state,0,sizeof(*r->grey_state));
    mastering_defaults(&r->mastering);
    r->master[0] = 0.0f; r->master[8] = 0.0f; r->master_dirty = 1;
    r->master_echo_active = 0; r->delay_pos = 0; r->tone_l = r->tone_r = 0;
    r->output_limit_gain = 1.0f; r->focus = slot; r->running = 0;
    memset(r->perf_synth_smooth, 0, sizeof(r->perf_synth_smooth));
    r->perf_manual[0].preset = r->perf_manual[1].preset = -1;
}
static int render_frames(rack_t *r, int16_t *dst, int frames) {
    int16_t block[MOVEFORGE_BLOCK_FRAMES * 2]; int at = 0;
    while (at < frames) {
        int n = frames - at; if (n > MOVEFORGE_BLOCK_FRAMES) n = MOVEFORGE_BLOCK_FRAMES;
        rack_render_input(r, block, n, NULL, 0.0f);
        memcpy(dst + at * 2, block, (size_t)n * 2 * sizeof(int16_t)); at += n;
    }
    return 0;
}
static int render_hit(rack_t *r, int slot, int pad, int measure_frames, int audition_frames,
                      wav_writer_t *wav, FILE *csv, const char *kind, int index, int sub) {
    clear_audio_state(r, slot);
    trigger_drum(r->track[slot], pad, .88f);
    int16_t *buffer = calloc((size_t)measure_frames * 2, sizeof(int16_t));
    if (!buffer) return -1;
    render_frames(r, buffer, measure_frames);
    metrics_t m; measure_audio(buffer, measure_frames, &m); report_row(csv, kind, index, sub, &m);
    int keep = audition_frames < measure_frames ? audition_frames : measure_frames;
    if (wav) { wav_samples(wav, buffer, keep); wav_silence(wav, (int)(.08 * SAMPLE_RATE)); }
    free(buffer); return 0;
}
static int render_synth(rack_t *r, int slot, unsigned preset, int measure_frames, int audition_frames,
                        wav_writer_t *wav, FILE *csv) {
    clear_audio_state(r, slot);
    /* The all-mode sweep renders every kit first, which leaves this rack slot
       in drum mode. Factory patch loading only changes synth parameters, so
       select the synth engine explicitly before auditioning the preset. */
    r->track[slot]->engine_mode = 0;
    rack_load_synth(r, slot, preset);
    aftertime_state_t *s = r->track[slot];
    note_on(s, 60, .85f, 0);
    int16_t *buffer = calloc((size_t)measure_frames * 2, sizeof(int16_t)); if (!buffer) return -1;
    int gate = (int)(gate_seconds * SAMPLE_RATE); if (gate < MOVEFORGE_BLOCK_FRAMES) gate = MOVEFORGE_BLOCK_FRAMES;
    if (gate > measure_frames) gate = measure_frames;
    render_frames(r, buffer, gate);
    const uint8_t off[3] = {0x80,60,0}; core_on_midi(s, off, 3, 0);
    render_frames(r, buffer + gate * 2, measure_frames - gate);
    metrics_t m; measure_audio(buffer, measure_frames, &m); report_row(csv, "synth", (int)preset, 60, &m);
    if (wav) { int keep=audition_frames<measure_frames?audition_frames:measure_frames;wav_samples(wav,buffer,keep);wav_silence(wav,(int)(.12*SAMPLE_RATE)); }
    free(buffer); return 0;
}
static int render_effect_state(rack_t *r, int slot, int effect, int variant,
                               int measure_frames, int16_t *buffer) {
    /* Start every comparison from a new rack. Clearing active voices alone
       leaves some engine and mixer history behind after a preceding synth
       sweep, which can make the bypass and zero-mix source renders differ. */
    (void)r;
    rack_t *isolated = rack_create(NULL, NULL);
    if (!isolated) return -1;
    clear_audio_state(isolated, slot);
    rack_load_kit(isolated, slot, 0);
    if (variant == 0) isolated->inserts[slot][0] = (insert_config_t){0,0,.52f,.56f,.37f,.34f};
    else if (variant == 1) isolated->inserts[slot][0] = (insert_config_t){effect,0,.52f,.56f,.37f,.34f};
    else isolated->inserts[slot][0] = (insert_config_t){effect,.82f,.52f,.56f,.37f,.34f};
    trigger_drum(isolated->track[slot], 4, .88f);
    render_frames(isolated, buffer, measure_frames);
    rack_destroy(isolated);
    return 0;
}
static int render_effect(rack_t *r, int slot, int effect, int measure_frames, int audition_frames,
                         FILE *csv, FILE *null_csv) {
    static const char *states[] = {"bypass", "neutral", "active"};
    int16_t *buffers[3] = {0}; metrics_t metrics[3]; int fail = 0;
    for (int state = 0; state < 3; state++) {
        buffers[state] = calloc((size_t)measure_frames * 2, sizeof(int16_t));
        if (!buffers[state] || render_effect_state(r, slot, effect, state, measure_frames, buffers[state]) != 0) { fail = 1; break; }
        measure_audio(buffers[state], measure_frames, &metrics[state]);
        if (state == 2) report_row(csv, "fx", effect, 4, &metrics[state]);
        char path[1200]; snprintf(path, sizeof(path), "%s/fx-%02d-%s.wav", out_dir, effect, states[state]);
        wav_writer_t wav;
        if (wav_begin(&wav, path) != 0) { fail = 1; break; }
        int keep = audition_frames < measure_frames ? audition_frames : measure_frames;
        wav_samples(&wav, buffers[state], keep); wav_silence(&wav, (int)(.12 * SAMPLE_RATE)); wav_end(&wav);
    }
    if (!fail) {
        unsigned max_diff = 0; double diff_sq = 0;
        for (int i = 0; i < measure_frames * 2; i++) {
            int d = abs((int)buffers[0][i] - (int)buffers[1][i]);
            if ((unsigned)d > max_diff) max_diff = (unsigned)d;
            diff_sq += (double)d * (double)d;
        }
        double diff_rms = sqrt(diff_sq / fmax(1.0, 2.0 * measure_frames)) / 32768.0;
        fprintf(null_csv, "%d,%u,%.2f\n", effect, max_diff, dbfs(diff_rms));
    }
    for (int state = 0; state < 3; state++) free(buffers[state]);
    return fail ? -1 : 0;
}
static int ensure_dir(const char *path) { return mkdir(path, 0755) == 0 || errno == EEXIST ? 0 : -1; }
static int number_arg(int argc, char **argv, const char *name, int fallback) {
    for (int i=1;i+1<argc;i++) if (!strcmp(argv[i],name)) return atoi(argv[i+1]);
    return fallback;
}
static int selection_arg(int argc, char **argv, const char *name, int fallback) {
    for (int i=1;i+1<argc;i++) if (!strcmp(argv[i],name))
        return !strcmp(argv[i+1],"all") ? -1 : atoi(argv[i+1]);
    return fallback;
}
static double double_arg(int argc, char **argv, const char *name, double fallback) {
    for (int i=1;i+1<argc;i++) if (!strcmp(argv[i],name)) return atof(argv[i+1]);
    return fallback;
}
static const char *string_arg(int argc, char **argv, const char *name, const char *fallback) {
    for (int i=1;i+1<argc;i++) if (!strcmp(argv[i],name)) return argv[i+1];
    return fallback;
}
static void usage(void) {
    puts("audio-audit-engine --out DIR --mode kits|synths|fx|all [--kit N] [--pad N] [--synth N] [--fx N] [--duration SEC] [--measure SEC] [--gate SEC]");
}
int main(int argc, char **argv) {
    mode = string_arg(argc,argv,"--mode","kits"); out_dir = string_arg(argc,argv,"--out",".");
    selected_kit = selection_arg(argc,argv,"--kit",!strcmp(mode,"all")?-1:0); selected_pad = number_arg(argc,argv,"--pad",-1);
    selected_synth = selection_arg(argc,argv,"--synth",-1); selected_fx = selection_arg(argc,argv,"--fx",-1);
    audition_seconds = double_arg(argc,argv,"--duration",.75); measure_seconds = double_arg(argc,argv,"--measure",1.75);
    gate_seconds = double_arg(argc,argv,"--gate",.40);
    if (!strcmp(mode,"--help") || !strcmp(mode,"help")) { usage(); return 0; }
    if (ensure_dir(out_dir) != 0) { fprintf(stderr,"cannot create output directory %s\n",out_dir); return 2; }
    if (audition_seconds <= 0 || measure_seconds < audition_seconds || measure_seconds > 30 || gate_seconds < 0 || gate_seconds > measure_seconds) {
        fprintf(stderr,"duration must be positive; measure must be >= duration and <= 30 seconds; gate must fit within measure\n"); return 2;
    }
    char sample_dir[1024]; snprintf(sample_dir,sizeof(sample_dir),"%s/.audio-audit-samples",out_dir); mkdir(sample_dir,0755);
    setenv("AFTERTIME_SAMPLE_DIR",sample_dir,1); setenv("AFTERTIME_PROJECT_DIR",sample_dir,1);
    rack_t *r = rack_create(sample_dir, ""); if (!r) { fputs("Aftertime DSP rack failed to initialize\n",stderr); return 2; }
    r->project_active=0; r->project_dirty=0; r->project_pending_load=0; r->project_pending_new=0;
    r->running=0; r->focus=0;
    char report_path[1024]; snprintf(report_path,sizeof(report_path),"%s/metrics.csv",out_dir);
    FILE *csv=fopen(report_path,"w"); if(!csv){fprintf(stderr,"cannot write %s\n",report_path);rack_destroy(r);return 2;}
    fputs("kind,index,subindex,peak_dbfs,rms_dbfs,active_rms_dbfs,tail_rms_dbfs,dc_dbfs,stereo_correlation,stereo_width,attack_ms,decay60_ms,measured_ms,near_clip_samples,clipped_samples,peak_linear,rms_linear\n",csv);
    int measure_frames=(int)lrint(measure_seconds*SAMPLE_RATE),audition_frames=(int)lrint(audition_seconds*SAMPLE_RATE);
    int fail=0;
    if(!strcmp(mode,"kits")||!strcmp(mode,"all")){
        int first=selected_kit<0?0:selected_kit,last=selected_kit<0?FACTORY_KIT_COUNT-1:selected_kit;
        if(first<0||last>=FACTORY_KIT_COUNT){fprintf(stderr,"kit index must be 0..%d\n",FACTORY_KIT_COUNT-1);fail=1;goto done;}
        for(int k=first;k<=last;k++){
            rack_load_kit(r,0,(unsigned)k); char path[1200]; snprintf(path,sizeof(path),"%s/kit-%03d.wav",out_dir,k);
            wav_writer_t wav;if(wav_begin(&wav,path)!=0){fail=1;goto done;}
            int pfirst=selected_pad<0?0:selected_pad,plast=selected_pad<0?DRUM_PADS-1:selected_pad;
            if(pfirst<0||plast>=DRUM_PADS){fprintf(stderr,"pad index must be 0..%d\n",DRUM_PADS-1);wav_end(&wav);fail=1;goto done;}
            for(int p=pfirst;p<=plast;p++)if(render_hit(r,0,p,measure_frames,audition_frames,&wav,csv,"kit",k,p)!=0){fail=1;break;}
            wav_end(&wav);fprintf(stderr,"rendered kit %d / %d\n",k+1,FACTORY_KIT_COUNT);
        }
    }
    if(!strcmp(mode,"synths")||!strcmp(mode,"all")){
        int first=selected_synth<0?0:selected_synth,last=selected_synth<0?FACTORY_SYNTH_COUNT-1:selected_synth;
        if(first<0||last>=FACTORY_SYNTH_COUNT){fprintf(stderr,"synth index must be 0..%d\n",FACTORY_SYNTH_COUNT-1);fail=1;goto done;}
        char path[1200];snprintf(path,sizeof(path),"%s/synth-presets.wav",out_dir);wav_writer_t wav;if(wav_begin(&wav,path)!=0){fail=1;goto done;}
        for(int i=first;i<=last;i++){if(render_synth(r,0,(unsigned)i,measure_frames,audition_frames,&wav,csv)!=0){fail=1;break;}if(i%25==0)fprintf(stderr,"rendered synth %d / %d\n",i+1,FACTORY_SYNTH_COUNT);}
        wav_end(&wav);
    }
    if(!strcmp(mode,"fx")||!strcmp(mode,"all")){
        int first=selected_fx<0?1:selected_fx,last=selected_fx<0?28:selected_fx;
        if(first<1||last>28){fprintf(stderr,"effect index must be 1..28\n");fail=1;goto done;}
        char null_path[1200]; snprintf(null_path,sizeof(null_path),"%s/effect-neutral-null.csv",out_dir);
        FILE *null_csv=fopen(null_path,"w");if(!null_csv){fprintf(stderr,"cannot write %s\n",null_path);fail=1;goto done;}
        fputs("effect_index,neutral_max_abs_diff_samples,neutral_rms_diff_dbfs\n",null_csv);
        for(int i=first;i<=last;i++)if(render_effect(r,0,i,measure_frames,audition_frames,csv,null_csv)!=0)fail=1;
        fclose(null_csv);
    }
done:
    fclose(csv);rack_destroy(r);
    if(fail)return 2;
    fprintf(stderr,"wrote %s and %s in %s\n",report_path,"WAV audition renders",out_dir);
    return 0;
}
