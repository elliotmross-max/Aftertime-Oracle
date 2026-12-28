#define _POSIX_C_SOURCE 200809L
#include <ctype.h>
#include <math.h>
#include <stdint.h>
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <stdatomic.h>
#include <pthread.h>
#include <dirent.h>
#include <sys/stat.h>
#include <time.h>
#include <errno.h>
#include <stddef.h>

#include "host/plugin_api_v1.h"
#include "gematria_reverb.h"
#include "akwf_tables.h"
#include "factory-presets.h"
#include "morph-tonal.h"
#include "spectral_sine.h"
#include "modules/_shared/dsp_runtime.h"

#define VOICE_COUNT 8
#define SAMPLE_RATE 44100.0f
#define SCOPE_VOICES 4
#define SCOPE_POINTS 16
#define SEQ_STEPS 16
#define PARAM_COUNT 53
#define DRUM_PARAM_COUNT 23
#define DRUM_PADS 88
#define DRUM_PITCHES 73
#define PAD_FIELDS 8
#define PAD_ENV_FIELDS 8
#define PAD_LFO_FIELDS 8
#define SPECTRAL_FRAMES 32
#define SPECTRAL_PARTIALS 32
#define FX_BUFFER 32768
#include "ladder_filter.h"
#include "spectrum_analyzer.h"
#include "precision_meter.h"

typedef struct {
    unsigned char variant[DRUM_PADS],lock[SEQ_STEPS][DRUM_PADS],mask[SEQ_STEPS][DRUM_PADS];
} drum_extension_t;

typedef struct {
    unsigned char bins[SPECTRAL_FRAMES][SPECTRAL_PARTIALS];
    float mix, x, y, motion, rate;
    float locks[SEQ_STEPS][5];
    unsigned char lock_mask[SEQ_STEPS];
} spectral_patch_t;
static const char *spectral_names[5]={"spectral_mix","spectral_x","spectral_y","spectral_motion","spectral_rate"};
static int spectral_index(const char *name){
    for(int i=0;i<5;i++)if(!strcmp(name,spectral_names[i]))return i;
    return -1;
}
static float spectral_control(const spectral_patch_t *p,int step,int running,int index){
    if(running&&step>=0&&step<SEQ_STEPS&&(p->lock_mask[step]&(1u<<index)))return p->locks[step][index];
    switch(index){case 0:return p->mix;case 1:return p->x;case 2:return p->y;case 3:return p->motion;default:return p->rate;}
}

static void spectral_init(spectral_patch_t *p) {
    memset(p,0,sizeof(*p));
    p->x=.5f;p->y=.5f;p->rate=.25f;
    for(int f=0;f<SPECTRAL_FRAMES;f++)for(int h=0;h<SPECTRAL_PARTIALS;h++){
        float a=(h==0?1.0f:(1.0f/(h+1))*(.65f+.35f*cosf(f*.20f+h*.71f)));
        p->bins[f][h]=(unsigned char)(fminf(1.0f,fmaxf(0.0f,a))*255.0f+.5f);
    }
}

static const char *param_names[PARAM_COUNT] = {"level", "attack", "decay", "sustain", "release", "cutoff", "resonance", "waveform", "vibrato", "fifth", "intensity", "warp", "blend", "trail", "motion", "echo", "hue", "brightness", "sub", "drive", "fm_depth", "fm_ratio", "pulse_width", "noise", "fx_delay", "fx_feedback", "fx_space", "fx_mix", "fx_crush", "synth_send", "drum_send", "osc2_shape", "osc2_interval", "osc2_mix", "osc2_width", "filter_env", "filter_decay", "velocity", "spread", "vfx_mode", "vfx_amount", "vfx_rate", "vfx_scale", "vfx_feedback", "vfx_react", "vfx_mix", "vfx_phase", "table_mix", "table_x", "table_y", "orbit_depth", "orbit_rate", "orbit_shape"};
static const char *drum_param_names[DRUM_PARAM_COUNT] = {"drum_level","drum_tune","drum_body","drum_air","drum_decay","drum_snap","drum_noise",
"voice_model_0","voice_pitch_0","voice_tail_0","voice_color_0",
"voice_model_1","voice_pitch_1","voice_tail_1","voice_color_1",
"voice_model_2","voice_pitch_2","voice_tail_2","voice_color_2",
"voice_model_3","voice_pitch_3","voice_tail_3","voice_color_3"};


typedef struct {
    int note;
    int active;
    int released;
    int env_stage;
    int sequenced;
    unsigned gate_samples;
    float phase;
    float phase_fifth;
    float phase_sub;
    float phase_mod, phase_extra, filter_env;
    float lfo_phase, orbit_phase, table_x, table_y,orbit_x,orbit_y;
    unsigned orbit_tick;
    float hz,pan_l,pan_r;
    float env;
    float velocity;
    unsigned age;
    unsigned noise_state;
    float spectral_phase, spectral_amp[SPECTRAL_PARTIALS];
    unsigned spectral_tick;
} voice_t;

typedef struct {
    float ic1[3],ic2[3];
    float g,k,gh;
    int cutoff_q,resonance_q,mode_q,cache_valid;
} oracle_filter8_state_t;

typedef struct {
    float phase, envelope, noise_last, age, sample_pos, sample_rate, transpose, noise_lp, grain_phase, grain_value, strike_velocity;
    float pad_env_gain,pad_lfo_phase,pad_lfo_value,pad_lfo_depth;
    int pad_lfo_target;
    float foley_next_hit,foley_hit_env;
    unsigned foley_hit_count;
    /* Compact per-hit state for six physical resonator modes. */
    float modal_y1[6],modal_y2[6];
    float eq_low,comp_env;
    float filter_cut_cached,filter_res_cached;
    oracle_filter8_state_t filter8;
    int active,gate_samples;
    unsigned noise_state;
} drum_voice_t;

typedef struct {
    float phase,rate,depth,value;
    int target,shape,sync;
} lfo_t;

static const char *lfo_names[10]={"lfo1_rate","lfo1_depth","lfo1_target","lfo1_shape","lfo1_sync","lfo2_rate","lfo2_depth","lfo2_target","lfo2_shape","lfo2_sync"};
typedef struct {
    int scene, engine_mode, pipe_organ;
    int semitone_mode;
    int voice_mode;
    int filter_mode;
    float osc2_semitones;
    float intensity, decay, warp, blend;
    float side_mod[25];
    float performance_resonance;
    float level, attack, sustain, release, cutoff, resonance, vibrato, fifth;
    float sub, drive, fm_depth, fm_ratio, pulse_width, noise;
    float fx_delay,fx_feedback,fx_space,fx_mix,fx_crush,synth_send,drum_send,fx_energy;
    float fx_l[FX_BUFFER],fx_r[FX_BUFFER],crush_l,crush_r,output_limit_gain;
    unsigned fx_pos,crush_counter;
    lfo_t lfo[2];
    float lfo_lock[SEQ_STEPS][10],lfo_active[10];
    unsigned lfo_mask[SEQ_STEPS];
    float trail,motion,echo,hue,brightness;
    int waveform;
    float filter_l, filter_r;
    oracle_ladder_t ladder[2];
    oracle_filter8_state_t synth_filter[2];
    int seq_running, seq_step, seq_length, seq_note[SEQ_STEPS], seq_notes[SEQ_STEPS][8], seq_count[SEQ_STEPS], seq_velocity[SEQ_STEPS], seq_on[SEQ_STEPS];
    int drum_step, drum_length;
    unsigned drum_pattern[SEQ_STEPS];
    unsigned char pad_steps[SEQ_STEPS][DRUM_PADS];
    signed char pad_pitches[SEQ_STEPS][DRUM_PADS];
    float drum_fold[DRUM_PADS][4],fold_lock[SEQ_STEPS][DRUM_PADS][4];
    unsigned char fold_mask[SEQ_STEPS][DRUM_PADS];
    float drum_level, drum_tune, drum_body, drum_air, drum_decay, drum_snap, drum_noise;
    float drum_lock[SEQ_STEPS][DRUM_PARAM_COUNT], drum_locked[DRUM_PARAM_COUNT];
    unsigned drum_lock_mask[SEQ_STEPS];
    drum_voice_t drums[DRUM_PADS];
    const float *sample_data[DRUM_PADS]; int sample_length[DRUM_PADS];
    int drum_model[DRUM_PADS], drum_focus;
    unsigned char drum_waves[DRUM_PADS][3]; /* OSC1, OSC2, scan; 255 = automatic */
    float drum_fx[5],drum_lp_l,drum_lp_r,drum_comp;
    float drum_pitch[DRUM_PADS], drum_tail[DRUM_PADS], drum_color[DRUM_PADS];
    float drum_root_scale[DRUM_PADS];
    float pad_fx[DRUM_PADS][4];
    float pad_extra[DRUM_PADS][4], pad_lock[SEQ_STEPS][DRUM_PADS][PAD_FIELDS];
    float pad_filter[DRUM_PADS][3],pad_filter_lock[SEQ_STEPS][DRUM_PADS][3];
    unsigned char pad_filter_mask[SEQ_STEPS][DRUM_PADS];
    float pad_env[DRUM_PADS][PAD_ENV_FIELDS],pad_env_lock[SEQ_STEPS][DRUM_PADS][PAD_ENV_FIELDS];
    unsigned char pad_env_mask[SEQ_STEPS][DRUM_PADS];
    float pad_lfo[DRUM_PADS][PAD_LFO_FIELDS],pad_lfo_lock[SEQ_STEPS][DRUM_PADS][PAD_LFO_FIELDS];
    unsigned char pad_lfo_mask[SEQ_STEPS][DRUM_PADS];
    unsigned char pad_mask[SEQ_STEPS][DRUM_PADS];
    int seq_current_note;
    float seq_lock[SEQ_STEPS][PARAM_COUNT];
    uint64_t seq_mask[SEQ_STEPS];
    float locked[PARAM_COUNT], extra[22];
    unsigned seq_samples,clock_samples;
    uint32_t sample_clock,seq_note_led_until[128],seq_pad_led_until[DRUM_PADS];
    uint32_t seq_pitch_led_until[DRUM_PADS][DRUM_PITCHES];
    int quant_grid;float quant_strength;
    float groove; int arp_mode,arp_rate,full_velocity;
    int hold_enabled,drum_engine_choice,live_pressed[128],live_latched[128],live_velocity[128];
    unsigned arp_clock,arp_index; int arp_last,arp_held[128],arp_velocity[128],drum_held[DRUM_PADS],drum_velocity[DRUM_PADS];
    /* Zero encoded defaults preserve existing sequences. */
    unsigned char trig[2][SEQ_STEPS][3],trig_ex[2][SEQ_STEPS][3];
    int trig_cycle[2],trig_gate[2],trig_note_gate;
    int trig_left[2],trig_wait[2],trig_spacing[2],trig_step[2];
    unsigned trig_rng;
    float tempo;
    int seq_clocked, clock_divider;
    int key_layout,key_octave,key_root,key_scale;
    unsigned pulse_rev, pulse_pad, rev, age;
    int midi_root, midi_quality, midi_count, scope_voices;
    /* Hardware surface focus is mirrored into the remote studio. These are
       presentation fields only; they never touch the audio signal path. */
    int ui_page, ui_focus;
    float midi_velocity;
    unsigned midi_rev;
    float scope[SCOPE_VOICES][SCOPE_POINTS];
    voice_t voices[VOICE_COUNT];
    spectral_patch_t spectral;
    drum_extension_t drum_ext;
    int orbit_sync;
} aftertime_state_t;

static void note_on(aftertime_state_t *s, int note, float velocity, int sequenced);
static void update_harmony(aftertime_state_t *s);
/* Live notes are independent of sequenced voices. HOLD feeds the same arp pool. */
static void live_note_on(aftertime_state_t *s,int note,int velocity){
    note&=127; velocity=s->full_velocity?127:velocity;
    s->live_pressed[note]=s->live_latched[note]=1;s->live_velocity[note]=velocity;
    if(s->arp_mode){s->arp_held[note]=1;s->arp_velocity[note]=velocity;}
    else note_on(s,note,velocity/127.0f,0);
}
static void live_note_release(aftertime_state_t *s,int note){
    note&=127;s->live_pressed[note]=0;
    if(s->hold_enabled)return;
    s->live_latched[note]=0;s->arp_held[note]=0;
    for(int i=0;i<VOICE_COUNT;i++)
      if(s->voices[i].active&&!s->voices[i].sequenced&&s->voices[i].note==note)s->voices[i].released=1;
}
static void live_hold(aftertime_state_t *s,int enabled){
    s->hold_enabled=!!enabled;
    if(!enabled)for(int n=0;n<128;n++)if(s->live_latched[n]&&!s->live_pressed[n])live_note_release(s,n);
}
static void live_panic(aftertime_state_t *s){
    memset(s->live_pressed,0,sizeof(s->live_pressed));memset(s->live_latched,0,sizeof(s->live_latched));
    memset(s->arp_held,0,sizeof(s->arp_held));
    for(int i=0;i<VOICE_COUNT;i++)if(!s->voices[i].sequenced)s->voices[i].released=1;
}


static void *core_create_instance(const char *module_dir, const char *json_defaults) {
    (void)module_dir; (void)json_defaults;
    aftertime_state_t *s = calloc(1, sizeof(*s));
    if (!s) return NULL;
    s->arp_last=-1;s->arp_rate=2;
    s->filter_mode=4;
    s->intensity = 0.62f; s->decay = 0.48f; s->warp = 0.22f; s->blend = 0.70f; s->pulse_pad = 68;
    s->level = 0.72f; s->attack = 0.02f; s->sustain = 0.78f; s->release = 0.35f;
    s->cutoff = 0.78f; s->resonance = 0.12f; s->vibrato = 0.15f; s->fifth = 0.22f; s->tempo = 120.0f;
    s->sub=0.08f;s->drive=0.12f;s->fm_depth=0.0f;s->fm_ratio=0.34f;s->pulse_width=0.5f;s->noise=0.0f;
    s->fx_delay=.38f;s->fx_feedback=.28f;s->fx_space=.18f;s->fx_mix=.12f;s->synth_send=.7f;s->drum_send=.35f;
    s->output_limit_gain=1.0f;
    s->extra[1]=.25f;s->extra[3]=.5f;s->extra[5]=.35f;s->extra[6]=1;s->extra[7]=1;
    s->extra[9]=.65f;s->extra[10]=.35f;s->extra[11]=.5f;s->extra[12]=.55f;s->extra[14]=1;s->extra[15]=.5f;
    s->extra[17]=.35f;s->extra[18]=.5f;s->extra[20]=.3f;
    s->lfo[0].rate=.35f;s->lfo[1].rate=.2f;
    s->trail=0.55f;s->motion=0.45f;s->echo=0.3f;s->hue=0.5f;s->brightness=0.6f;
    s->seq_length=16;s->drum_length=16;s->drum_level=0.92f;s->drum_tune=0.5f;s->drum_body=0.55f;s->drum_air=0.55f;s->drum_decay=0.42f;s->drum_snap=0.6f;s->drum_noise=0.55f;s->drum_engine_choice=10;
    for(int i=0;i<DRUM_PADS;i++){
        s->drums[i].noise_state=0x1234u+(unsigned)i*7919u;
        s->drum_model[i]=(i%4)*4+(i/4)%4;
        s->drum_fold[i][0]=.3f;s->drum_fold[i][1]=.5f;s->drum_fold[i][2]=0;s->drum_fold[i][3]=.5f;
        s->drum_pitch[i]=i==0?.35f:.25f+(float)((i*17)%60)/100.0f;
        s->drum_root_scale[i]=1.0f;
        s->drum_tail[i]=.25f+(float)((i*7)%45)/100.0f;s->drum_color[i]=.55f;
        s->pad_extra[i][0]=.75f;s->pad_extra[i][1]=.5f;s->pad_extra[i][2]=.5f;s->pad_extra[i][3]=.5f;
        s->pad_filter[i][0]=.98f;s->pad_filter[i][1]=.08f;s->pad_filter[i][2]=0.0f;
        const float env[PAD_ENV_FIELDS]={0.0f,0.0f,.35f,1.0f,0.0f,0.0f,0.0f,1.0f};
        const float lfo[PAD_LFO_FIELDS]={.35f,0.0f,0.0f,0.0f,0.0f,0.0f,0.0f,1.0f};
        memcpy(s->pad_env[i],env,sizeof(env));memcpy(s->pad_lfo[i],lfo,sizeof(lfo));
        s->pad_fx[i][0]=s->pad_fx[i][1]=.5f;s->pad_fx[i][2]=s->pad_fx[i][3]=0;
    }
    for (int i=0;i<PARAM_COUNT;i++) s->locked[i]=-1.0f;
    for(int i=0;i<10;i++)s->lfo_active[i]=-1.0f;
    for (int i=0;i<DRUM_PARAM_COUNT;i++) s->drum_locked[i]=-1.0f;
    for (int i=0;i<SEQ_STEPS;i++) { s->seq_note[i] = 60; s->seq_velocity[i] = 100;
      for(int lane=0;lane<2;lane++){s->trig_ex[lane][i][1]=100;s->trig_ex[lane][i][2]=100;}
    }
    s->trig_cycle[0]=s->trig_cycle[1]=-1;
    s->quant_grid=0;s->quant_strength=1;
    s->midi_root = -1;
    spectral_init(&s->spectral);
    memset(s->drum_waves,255,sizeof(s->drum_waves));
    s->drum_fx[0]=.65f;s->drum_fx[1]=.55f;s->drum_fx[2]=.05f;
    s->drum_fx[3]=.50f;s->drum_fx[4]=.65f;
    return s;
}

static void core_destroy_instance(void *instance) { free(instance); }

static float clamp01(float x);
static float pad_setting(const aftertime_state_t *s,int pad,int field,int lfo);
static void trigger_drum(aftertime_state_t *s, int drum, float velocity) {
    if(s->engine_mode==0||drum<0||drum>=DRUM_PADS)return;
    drum_voice_t *v=&s->drums[drum];
    v->phase=0.0f;v->age=0.0f;v->envelope=clamp01(velocity);v->active=1;v->gate_samples=0;
    v->sample_pos=0;v->sample_rate=exp2f((s->drum_pitch[drum]-.5f)*2.0f);
    v->strike_velocity=v->envelope;v->transpose=s->sample_data[drum]?1.0f:s->drum_root_scale[drum];v->noise_lp=0;v->grain_phase=0;v->grain_value=0;
    if(pad_setting(s,drum,7,1)>=.5f)v->pad_lfo_phase=MOVEFORGE_TWO_PI*pad_setting(s,drum,5,1);
    v->foley_next_hit=0;v->foley_hit_env=0;v->foley_hit_count=0;
    memset(v->modal_y1,0,sizeof(v->modal_y1));memset(v->modal_y2,0,sizeof(v->modal_y2));
    s->seq_pad_led_until[drum]=s->sample_clock+(uint32_t)(SAMPLE_RATE*.30f);
    s->midi_velocity=v->envelope;s->midi_rev++;s->pulse_rev++;s->pulse_pad=(unsigned)(68+drum);s->rev++;
}

static void trigger_pitched_drum(aftertime_state_t *s,int pad,float velocity,int semitones) {
    if(pad<0||pad>=DRUM_PADS||s->engine_mode==0)return;
    if(semitones < -36)semitones=-36;
    if(semitones > 36)semitones=36;
    trigger_drum(s,pad,velocity);
    s->seq_pitch_led_until[pad][semitones+36]=s->sample_clock+(uint32_t)(SAMPLE_RATE*.30f);
    float ratio=exp2f((float)semitones/12.0f);
    s->drums[pad].transpose=(s->sample_data[pad]?1.0f:s->drum_root_scale[pad])*ratio;s->drums[pad].sample_rate*=ratio;
}

static float clamp01(float x) { return moveforge_clampf(x, 0.0f, 1.0f); }
static int pad_mod_levels(int lfo,int field){
    if(lfo)return (field==2||field==3)?3:((field==4||field==7)?1:0);
    return field==0?1:(field==6?2:0);
}
static float pad_mod_quantize(float value,int lfo,int field){
    int levels=pad_mod_levels(lfo,field);value=clamp01(value);
    return levels?(float)lrintf(value*(float)levels)/(float)levels:value;
}
static void pad_mod_defaults(aftertime_state_t *s){
    memset(s->pad_env_lock,0,sizeof(s->pad_env_lock));memset(s->pad_env_mask,0,sizeof(s->pad_env_mask));
    memset(s->pad_lfo_lock,0,sizeof(s->pad_lfo_lock));memset(s->pad_lfo_mask,0,sizeof(s->pad_lfo_mask));
    for(int pad=0;pad<DRUM_PADS;pad++){
        const float env[PAD_ENV_FIELDS]={0.0f,0.0f,.35f,1.0f,0.0f,0.0f,0.0f,1.0f};
        const float lfo[PAD_LFO_FIELDS]={.35f,0.0f,0.0f,0.0f,0.0f,0.0f,0.0f,1.0f};
        memcpy(s->pad_env[pad],env,sizeof(env));memcpy(s->pad_lfo[pad],lfo,sizeof(lfo));
    }
}
static float pad_setting(const aftertime_state_t *s,int pad,int field,int lfo){
    if(s->seq_running&&s->drum_step>=0&&s->drum_step<SEQ_STEPS){
        const unsigned char mask=lfo?s->pad_lfo_mask[s->drum_step][pad]:s->pad_env_mask[s->drum_step][pad];
        if(mask&(1u<<field))return lfo?s->pad_lfo_lock[s->drum_step][pad][field]:s->pad_env_lock[s->drum_step][pad][field];
    }
    return lfo?s->pad_lfo[pad][field]:s->pad_env[pad][field];
}
static float pad_contour(const aftertime_state_t *s,int pad,const drum_voice_t *d){
    if(pad_setting(s,pad,0,0)<.5f)return 1.0f;
    const float attack=pad_setting(s,pad,1,0),decay=pad_setting(s,pad,2,0);
    const float sustain=pad_setting(s,pad,3,0),release=pad_setting(s,pad,4,0);
    const float velocity_sensitivity=pad_setting(s,pad,5,0),curve=pad_setting(s,pad,6,0),amount=pad_setting(s,pad,7,0);
    const float a=attack<.001f?0.0f:.001f+attack*attack*.40f;
    const float de=decay<.001f?0.0f:.002f+decay*decay*1.80f;
    const float re=release<.001f?0.0f:.002f+release*release*2.50f;
    const float age=d->age;
    const int shape=(int)lrintf(curve*2.0f);
    float contour=1.0f;
    if(a>0.0f&&age<a){float t=clamp01(age/a);if(shape==1)t=t*t*(3.0f-2.0f*t);else if(shape==2)t=t*t;contour=t;}
    else if(de>0.0f&&age<a+de){float t=clamp01((age-a)/de);if(shape==1)t=t*t*(3.0f-2.0f*t);else if(shape==2)t=1.0f-(1.0f-t)*(1.0f-t);contour=1.0f+(sustain-1.0f)*t;}
    else if(re>0.0f&&age>=a+de){float t=clamp01((age-a-de)/re);if(shape==1)t=t*t*(3.0f-2.0f*t);else if(shape==2)t=1.0f-(1.0f-t)*(1.0f-t);contour=sustain*(1.0f-t);}
    else contour=re>0.0f?0.0f:sustain;
    const float velocity=1.0f-velocity_sensitivity+velocity_sensitivity*clamp01(d->strike_velocity);
    return (1.0f+(contour-1.0f)*amount)*velocity;
}
static float pad_lfo_tick(aftertime_state_t *s,drum_voice_t *d,int pad){
    const float rate=pad_setting(s,pad,0,1),depth=pad_setting(s,pad,1,1);
    const int target=(int)lrintf(clamp01(pad_setting(s,pad,2,1))*3.0f);
    const int shape=(int)lrintf(clamp01(pad_setting(s,pad,3,1))*3.0f);
    const int sync=pad_setting(s,pad,4,1)>=.5f;const float fade=pad_setting(s,pad,6,1);
    d->pad_lfo_target=target;d->pad_lfo_depth=depth;
    if(depth<.0001f){d->pad_lfo_value=0.0f;return 0.0f;}
    const float phase=d->pad_lfo_phase/MOVEFORGE_TWO_PI;float raw;
    switch(shape){case 1:raw=1.0f-4.0f*fabsf(phase-.5f);break;case 2:raw=2.0f*phase-1.0f;break;case 3:raw=phase<.5f?1.0f:-1.0f;break;default:raw=sinf(d->pad_lfo_phase);break;}
    const float fade_seconds=.005f+fade*fade*2.0f;
    const float faded_depth=fade>0.001f?depth*clamp01(d->age/fade_seconds):depth;
    d->pad_lfo_value=raw*faded_depth;
    const float hz=sync?((s->tempo>0.0f?s->tempo:120.0f)/60.0f)*exp2f(4.0f-8.0f*rate):.05f+rate*rate*19.95f;
    d->pad_lfo_phase+=MOVEFORGE_TWO_PI*hz/SAMPLE_RATE;
    if(d->pad_lfo_phase>=MOVEFORGE_TWO_PI)d->pad_lfo_phase-=MOVEFORGE_TWO_PI;
    return d->pad_lfo_value;
}
/* Estimate the stationary fundamental used by each drum voice. This lets the
   chromatic C key establish a real tonal root for the selected synth pad;
   transient sweeps remain expressive and samples are left untouched. */
static float drum_fundamental_at_pitch(const aftertime_state_t *s,int pad,float pitch){
    int machine=s->drum_model[pad]&15,family=machine/4;
    const float tune=s->drum_tune,body=s->drum_body,air=s->drum_air;
    if(s->engine_mode==12){
        static const float base[16]={68,310,118,920,176,384,470,760,104,1380,248,92,680,290,54,430};
        return base[machine]*(.91f+pitch*.18f);
    }
    if(s->engine_mode==11){
        static const float base[16]={34,42,39,45,145,155,205,520,440,360,280,760,72,170,260,95};
        static const float slope[16]={38,42,48,52,135,190,150,650,1200,1450,1250,600,245,510,820,430};
        float offset=0;
        if(machine==0)offset=tune*7;else if(machine==1)offset=tune*6;
        else if(machine==4)offset=body*35;else if(machine==12)offset=tune*18;
        else if(machine==7)offset=s->drum_color[pad]*240;
        return base[machine]+pitch*slope[machine]+offset;
    }
    if(s->engine_mode==10){
        if(family==0)return 39.0f+pitch*96.0f;
        if(family==1)return 118.0f+pitch*270.0f;
        if(family==2)return 360.0f+pitch*1720.0f;
        return 72.0f+pitch*580.0f;
    }
    if(s->engine_mode==9){
        if(family==0)return 38.0f+pitch*42.0f+tune*8.0f;
        if(family==1)return 150.0f+pitch*190.0f;
        if(family==2)return 420.0f+pitch*920.0f;
        return 115.0f+pitch*360.0f;
    }
    if(s->engine_mode>=4){
        if(family==0)return 32.0f+pitch*62.0f;
        if(family==1)return 95.0f+pitch*260.0f;
        if(family==2)return 420.0f+pitch*1650.0f;
        return 70.0f+pitch*420.0f;
    }
    if(s->engine_mode==3){
        if(family==0)return 30.0f+pitch*60.0f;
        if(family==1)return 135.0f+pitch*210.0f;
        if(family==2)return 380.0f+pitch*1250.0f;
        return 70.0f+pitch*210.0f;
    }
    if(s->engine_mode==2){
        if(family==0)return 35.0f+pitch*75.0f;
        if(family==1)return 150.0f+pitch*230.0f;
        if(family==2)return 420.0f+pitch*1150.0f;
        return 75.0f+pitch*190.0f;
    }
    if(family==0)return 28.0f+pitch*58.0f+tune*12.0f;
    if(family==1)return 80.0f+pitch*250.0f+body*40.0f;
    if(family==2)return 350.0f+pitch*1700.0f+air*850.0f;
    return 55.0f+pitch*240.0f;
}
static float drum_pitch_for_c(const aftertime_state_t *s,int pad){
    float lo=drum_fundamental_at_pitch(s,pad,0),hi=drum_fundamental_at_pitch(s,pad,1);
    if(hi<lo){float swap=lo;lo=hi;hi=swap;}
    float center=drum_fundamental_at_pitch(s,pad,.5f),target=lo,best=1e9f;
    for(int midi=24;midi<=108;midi+=12){
        float hz=440.0f*powf(2.0f,((float)midi-69.0f)/12.0f);
        float dist=hz<lo?lo-hz:hz>hi?hz-hi:fabsf(log2f(hz/fmaxf(1.0f,center)))*center;
        if(dist<best){best=dist;target=fminf(hi,fmaxf(lo,hz));}
    }
    return hi-lo>.001f?clamp01((target-lo)/(hi-lo)):.5f;
}
static float drum_c_target_hz(float hz){
    if(!isfinite(hz)||hz<1.0f)hz=130.8128f;
    int note=(int)lrintf(69.0f+12.0f*log2f(hz/440.0f));
    int c=(int)lrintf((float)note/12.0f)*12;
    if(c<24)c=24;
    if(c>108)c=108;
    return 440.0f*powf(2.0f,((float)c-69.0f)/12.0f);
}
static float parse_float(const char *value, float fallback) {
    char *end = NULL; float parsed = strtof(value, &end); return end == value ? fallback : parsed;
}
static unsigned parse_uint(const char *value, unsigned fallback) {
    char *end = NULL; unsigned long parsed = strtoul(value, &end, 10); return end == value ? fallback : (unsigned)parsed;
}
static int spectral_hex(char c) {
    if(c>='0'&&c<='9')return c-'0';
    if(c>='a'&&c<='f')return c-'a'+10;
    if(c>='A'&&c<='F')return c-'A'+10;
    return -1;
}
static const char *state_value(const char *json, const char *key) {
    static char needle[48];
    snprintf(needle, sizeof(needle), "\"%s\":\"", key);
    const char *found = strstr(json, needle);
    return found ? found + strlen(needle) : NULL;
}

static void trigger_seq_event(aftertime_state_t *s,int lane,int step);
static void schedule_trig(aftertime_state_t *s,int lane,int step);
static void tick_trigs(aftertime_state_t *s);

static int record_position(aftertime_state_t *s,int lane);
static void core_set_param(void *instance, const char *key, const char *value) {
    aftertime_state_t *s = instance;
    if(!s||!key||!value)return;
    if(!strcmp(key,"semitone_mode")){s->semitone_mode=atoi(value)!=0;s->rev++;return;}
    if(!strcmp(key,"voice_mode")){s->voice_mode=(int)parse_uint(value,0)%4;s->rev++;return;}
    if(!strcmp(key,"orbit_sync")){s->orbit_sync=atoi(value)!=0;s->rev++;return;}
    if(!strcmp(key,"ui_page")){int v=(int)parse_uint(value,0);s->ui_page=v>127?127:v;s->rev++;return;}
    if(!strcmp(key,"ui_focus")){int v=(int)parse_uint(value,0);s->ui_focus=v>7?7:v;s->rev++;return;}
    if(!strcmp(key,"osc2_semitones")){
        int n=(int)lroundf(parse_float(value,s->osc2_semitones));
        s->osc2_semitones=(float)(n < -24 ? -24 : n > 24 ? 24 : n);s->rev++;return;
    }
    int variant_pad=-1,variant_step=-1;
    if(sscanf(key,"padvariant_%d",&variant_pad)==1&&variant_pad>=0&&variant_pad<DRUM_PADS){
        s->drum_ext.variant[variant_pad]=(unsigned char)(parse_uint(value,0)%4);s->rev++;return;
    }
    if(sscanf(key,"padvariantlock_%d_%d",&variant_step,&variant_pad)==2&&variant_step>=0&&variant_step<SEQ_STEPS&&variant_pad>=0&&variant_pad<DRUM_PADS){
        s->drum_ext.lock[variant_step][variant_pad]=(unsigned char)(parse_uint(value,0)%4);
        s->drum_ext.mask[variant_step][variant_pad]=1;s->rev++;return;
    }
    if(sscanf(key,"padvariantrecord_%d",&variant_pad)==1&&variant_pad>=0&&variant_pad<DRUM_PADS){
        char target[64];snprintf(target,sizeof(target),"padvariantlock_%d_%d",s->drum_step,variant_pad);
        core_set_param(s,target,value);return;
    }
    if(!strcmp(key,"spectral_frame")){
        char *end=NULL;long frame=strtol(value,&end,10);
        if(end==value||*end!=':'||frame<0||frame>=SPECTRAL_FRAMES||strlen(end+1)!=SPECTRAL_PARTIALS*2)return;
        unsigned char row[SPECTRAL_PARTIALS];
        for(int h=0;h<SPECTRAL_PARTIALS;h++){
            int hi=spectral_hex(end[1+h*2]),lo=spectral_hex(end[2+h*2]);
            if(hi<0||lo<0)return;
            row[h]=(unsigned char)(hi*16+lo);
        }
        memcpy(s->spectral.bins[frame],row,sizeof(row));s->rev++;return;
    }
    if(!strcmp(key,"spectral_mix")||!strcmp(key,"spectral_x")||!strcmp(key,"spectral_y")||
       !strcmp(key,"spectral_motion")||!strcmp(key,"spectral_rate")){
        float v=clamp01(parse_float(value,0));
        if(!strcmp(key,"spectral_mix"))s->spectral.mix=v;
        else if(!strcmp(key,"spectral_x"))s->spectral.x=v;
        else if(!strcmp(key,"spectral_y"))s->spectral.y=v;
        else if(!strcmp(key,"spectral_motion"))s->spectral.motion=v;
        else s->spectral.rate=v;
        s->rev++;return;
    }
    if (!s || !key || !value) return;
    if(!strcmp(key,"key_layout")||!strcmp(key,"key_octave")||!strcmp(key,"key_root")||!strcmp(key,"key_scale")){
        int v=atoi(value);
        if(!strcmp(key,"key_layout"))s->key_layout=v<0?0:v>11?11:v;
        else if(!strcmp(key,"key_octave"))s->key_octave=v< -2?-2:v>2?2:v;
        else if(!strcmp(key,"key_root"))s->key_root=v<0?0:v>11?11:v;
        else s->key_scale=v<0?0:v>127?127:v;
        s->rev++;return;
    }
    if(!strcmp(key,"synth_filter_mode")){
        s->filter_mode=(int)lrintf(clamp01(parse_float(value,4.0f/7.0f))*7.0f);s->rev++;return;
    }
    if(!strncmp(key,"record_",7)){
        const char *name=key+7;char target[80];
        int step=s->engine_mode?s->drum_step:s->seq_step;
        if((!strncmp(name,"drum_",5)&&strcmp(name,"drum_send"))||!strncmp(name,"voice_",6))
            snprintf(target,sizeof(target),"drumlock_%d_%s",step,name);
        else snprintf(target,sizeof(target),"lock_%d_%s",step,name);
        core_set_param(s,target,value);return;
    }
    for(int i=31;i<PARAM_COUNT;i++)if(!strcmp(key,param_names[i])){
        s->extra[i-31]=clamp01(parse_float(value,s->extra[i-31]));
        s->locked[i]=-1;s->rev++;return;
    }
    int lfo_index=-1;char lfo_key[20]={0};
    if(sscanf(key,"lfo%d_%19s",&lfo_index,lfo_key)==2&&lfo_index>=1&&lfo_index<=2){
        lfo_t *l=&s->lfo[lfo_index-1];
        if(!strcmp(lfo_key,"rate"))l->rate=clamp01(parse_float(value,l->rate));
        else if(!strcmp(lfo_key,"depth"))l->depth=clamp01(parse_float(value,l->depth));
        else if(!strcmp(lfo_key,"target"))l->target=(int)(parse_uint(value,0)%25);
        else if(!strcmp(lfo_key,"shape"))l->shape=(int)(parse_uint(value,0)%4);
        else if(!strcmp(lfo_key,"sync"))l->sync=(int)(parse_uint(value,0)%2);
        else return;
        for(int i=0;i<10;i++)if(!strcmp(key,lfo_names[i]))s->lfo_active[i]=-1;
        s->rev++;return;
    }
    int drum_index=-1;
    if(sscanf(key,"voice_model_%d",&drum_index)==1&&drum_index>=0&&drum_index<DRUM_PADS){int m=(int)(parse_uint(value,0)%16);s->drum_model[drum_index]=m<4&&drum_index<4?drum_index*4+m:m;s->rev++;return;}
    if(sscanf(key,"voice_pitch_%d",&drum_index)==1&&drum_index>=0&&drum_index<DRUM_PADS){s->drum_pitch[drum_index]=clamp01(parse_float(value,0.5f));s->rev++;return;}
    if(sscanf(key,"voice_tail_%d",&drum_index)==1&&drum_index>=0&&drum_index<DRUM_PADS){s->drum_tail[drum_index]=clamp01(parse_float(value,0.42f));s->rev++;return;}
    if(sscanf(key,"voice_color_%d",&drum_index)==1&&drum_index>=0&&drum_index<DRUM_PADS){s->drum_color[drum_index]=clamp01(parse_float(value,0.55f));s->rev++;return;}
    if(!strcmp(key,"padgenerate")){
        unsigned seed=parse_uint(value,1);
        for(int i=4;i<DRUM_PADS;i++){
            seed=seed*1664525u+1013904223u;s->drum_model[i]=(s->drum_model[i]/4)*4+(int)((seed>>16)%4);
            seed=seed*1664525u+1013904223u;s->drum_pitch[i]=.18f+(float)((seed>>16)%65)/100.0f;
            seed=seed*1664525u+1013904223u;s->drum_tail[i]=.12f+(float)((seed>>16)%75)/100.0f;
            seed=seed*1664525u+1013904223u;s->drum_color[i]=.15f+(float)((seed>>16)%80)/100.0f;
            s->pad_extra[i][0]=.75f;s->pad_extra[i][1]=.5f;s->pad_extra[i][2]=.5f;s->pad_extra[i][3]=.5f;
        s->pad_fx[i][0]=s->pad_fx[i][1]=.5f;s->pad_fx[i][2]=s->pad_fx[i][3]=0;
        }s->rev++;return;
    }
    if(!strcmp(key,"foldbank")){
        if(strlen(value)!=DRUM_PADS*8)return;
        unsigned char bytes[DRUM_PADS*4];
        for(int i=0;i<DRUM_PADS*4;i++){
            char pair[3]={value[i*2],value[i*2+1],0};
            if(!isxdigit((unsigned char)pair[0])||!isxdigit((unsigned char)pair[1]))return;
            bytes[i]=(unsigned char)strtoul(pair,NULL,16);
        }
        for(int i=0;i<DRUM_PADS;i++)for(int j=0;j<4;j++)s->drum_fold[i][j]=bytes[i*4+j]/255.0f;
        s->rev++;return;
    }
    int fs=-1,fp=-1,ff=-1;
    if(sscanf(key,"foldlock_%d_%d_%d",&fs,&fp,&ff)==3){
        if(fs>=0&&fs<SEQ_STEPS&&fp>=0&&fp<DRUM_PADS&&ff>=0&&ff<4){
            s->fold_lock[fs][fp][ff]=clamp01(parse_float(value,0));
            s->fold_mask[fs][fp]|=(unsigned char)(1u<<ff);s->rev++;
        }return;
    }
    if(sscanf(key,"foldrecord_%d_%d",&fp,&ff)==2){
        char k[64];snprintf(k,sizeof(k),"foldlock_%d_%d_%d",s->drum_step,fp,ff);core_set_param(s,k,value);return;
    }
    if(sscanf(key,"foldfield_%d_%d",&fp,&ff)==2){
        if(fp>=0&&fp<DRUM_PADS&&ff>=0&&ff<4){s->drum_fold[fp][ff]=clamp01(parse_float(value,0));s->rev++;}return;
    }
    int eqfield=-1;
    if(sscanf(key,"padfx_%d",&eqfield)==1&&eqfield>=0&&eqfield<4){
        s->pad_fx[s->drum_focus][eqfield]=clamp01(parse_float(value,0));s->rev++;return;
    }
    int df=-1,dw=-1,dp=-1;
    if(sscanf(key,"drum_fx_%d",&df)==1&&df>=0&&df<5){
        s->drum_fx[df]=clamp01(parse_float(value,0));s->rev++;return;
    }
    if(sscanf(key,"drum_wave_%d_%d",&dp,&dw)==2&&dp>=0&&dp<DRUM_PADS&&dw>=0&&dw<3){
        unsigned v=parse_uint(value,255);
        s->drum_waves[dp][dw]=(unsigned char)(v<= (dw==2?7u:31u)?v:255u);
        s->rev++;return;
    }
    if(!strcmp(key,"drum_focus")){s->drum_focus=(int)(parse_uint(value,0)%DRUM_PADS);s->rev++;return;}
    int pad=-1,field=-1,step=-1;
    int mod_step=-1,mod_pad=-1,mod_field=-1;
    if(sscanf(key,"padenvlock_%d_%d_%d",&mod_step,&mod_pad,&mod_field)==3){
        if(mod_step>=0&&mod_step<SEQ_STEPS&&mod_pad>=0&&mod_pad<DRUM_PADS&&mod_field>=0&&mod_field<PAD_ENV_FIELDS){
            float v=pad_mod_quantize(parse_float(value,0),0,mod_field);
            s->pad_env_lock[mod_step][mod_pad][mod_field]=v;s->pad_env_mask[mod_step][mod_pad]|=(unsigned char)(1u<<mod_field);s->rev++;
        }return;
    }
    if(sscanf(key,"padenvrecord_%d_%d",&mod_pad,&mod_field)==2){
        char target[64];snprintf(target,sizeof(target),"padenvlock_%d_%d_%d",s->drum_step,mod_pad,mod_field);core_set_param(s,target,value);return;
    }
    if(sscanf(key,"padenv_%d_%d",&mod_pad,&mod_field)==2){
        if(mod_pad<0||mod_pad>=DRUM_PADS||mod_field<0||mod_field>=PAD_ENV_FIELDS)return;
        float v=pad_mod_quantize(parse_float(value,s->pad_env[mod_pad][mod_field]),0,mod_field);
        s->pad_env[mod_pad][mod_field]=v;s->rev++;return;
    }
    if(sscanf(key,"padlfolock_%d_%d_%d",&mod_step,&mod_pad,&mod_field)==3){
        if(mod_step>=0&&mod_step<SEQ_STEPS&&mod_pad>=0&&mod_pad<DRUM_PADS&&mod_field>=0&&mod_field<PAD_LFO_FIELDS){
            float v=pad_mod_quantize(parse_float(value,0),1,mod_field);
            s->pad_lfo_lock[mod_step][mod_pad][mod_field]=v;s->pad_lfo_mask[mod_step][mod_pad]|=(unsigned char)(1u<<mod_field);s->rev++;
        }return;
    }
    if(sscanf(key,"padlforecord_%d_%d",&mod_pad,&mod_field)==2){
        char target[64];snprintf(target,sizeof(target),"padlfolock_%d_%d_%d",s->drum_step,mod_pad,mod_field);core_set_param(s,target,value);return;
    }
    if(sscanf(key,"padlfo_%d_%d",&mod_pad,&mod_field)==2){
        if(mod_pad<0||mod_pad>=DRUM_PADS||mod_field<0||mod_field>=PAD_LFO_FIELDS)return;
        float v=pad_mod_quantize(parse_float(value,s->pad_lfo[mod_pad][mod_field]),1,mod_field);
        s->pad_lfo[mod_pad][mod_field]=v;s->rev++;return;
    }
    if(sscanf(key,"padlock_%d_%d_%d",&step,&pad,&field)==3){
        if(step>=0&&step<SEQ_STEPS&&pad>=0&&pad<DRUM_PADS&&field>=0&&field<PAD_FIELDS){
            s->pad_lock[step][pad][field]=clamp01(parse_float(value,0));
            s->pad_mask[step][pad]|=(unsigned char)(1u<<field);s->rev++;
        }return;
    }
    if(sscanf(key,"padrecord_%d_%d",&pad,&field)==2){
        char target[64];snprintf(target,sizeof(target),"padlock_%d_%d_%d",s->drum_step,pad,field);
        core_set_param(s,target,value);return;
    }
    int filter_step=-1,filter_pad=-1,filter_field=-1;
    if(sscanf(key,"padfilterlock_%d_%d_%d",&filter_step,&filter_pad,&filter_field)==3){
        if(filter_step>=0&&filter_step<SEQ_STEPS&&filter_pad>=0&&filter_pad<DRUM_PADS&&filter_field>=0&&filter_field<3){
            float v=clamp01(parse_float(value,0));
            if(filter_field==2)v=(float)((int)(v*3.0f+.5f))/3.0f;
            s->pad_filter_lock[filter_step][filter_pad][filter_field]=v;
            s->pad_filter_mask[filter_step][filter_pad]|=(unsigned char)(1u<<filter_field);s->rev++;
        }return;
    }
    if(sscanf(key,"padfilterrecord_%d_%d",&filter_pad,&filter_field)==2){
        char target[64];snprintf(target,sizeof(target),"padfilterlock_%d_%d_%d",s->drum_step,filter_pad,filter_field);
        core_set_param(s,target,value);return;
    }
    if(sscanf(key,"padfilter_%d_%d",&filter_pad,&filter_field)==2){
        if(filter_pad<0||filter_pad>=DRUM_PADS||filter_field<0||filter_field>=3)return;
        float v=clamp01(parse_float(value,s->pad_filter[filter_pad][filter_field]));
        if(filter_field==2)v=(float)((int)(v*3.0f+.5f))/3.0f;
        s->pad_filter[filter_pad][filter_field]=v;s->rev++;return;
    }
    if(sscanf(key,"padfield_%d_%d",&pad,&field)==2){
        if(pad<0||pad>=DRUM_PADS||field<0||field>=PAD_FIELDS)return;
        float v=clamp01(parse_float(value,0));
        if(field==0)s->drum_model[pad]=(int)(v*15.0f+.5f);
        else if(field==1)s->drum_pitch[pad]=v;
        else if(field==2)s->drum_tail[pad]=v;
        else if(field==3)s->drum_color[pad]=v;
        else s->pad_extra[pad][field-4]=v;
        s->rev++;return;
    }
    if(sscanf(key,"padnote_%d_%d",&step,&pad)==2){
        if(step>=0&&step<SEQ_STEPS&&pad>=0&&pad<DRUM_PADS){
            long v=strtol(value,NULL,10);if(v < -36)v=-36;if(v > 36)v=36;
            s->pad_pitches[step][pad]=(signed char)v;s->pad_steps[step][pad]=1;
            if(pad<4)s->drum_pattern[step]&=~(1u<<pad);
            s->rev++;
        }return;
    }
    if(!strcmp(key,"drum_pitched")||!strcmp(key,"live_drum_pitch")){
        int p=-1,n=0;if(sscanf(value,"%d,%d",&p,&n)!=2||p<0||p>=DRUM_PADS)return;
        if(n < -36)n=-36;
        if(n > 36)n=36;
        if(!strcmp(key,"drum_pitched"))trigger_pitched_drum(s,p,s->midi_velocity>0?s->midi_velocity:.85f,n);
        else {int step=record_position(s,1);s->pad_pitches[step][p]=(signed char)n;s->pad_steps[step][p]=1;s->rev++;}
        return;
    }
    if(!strcmp(key,"drum_root_c")){
        int pad=(int)parse_uint(value,DRUM_PADS);
        if(pad<0||pad>=DRUM_PADS||s->engine_mode==0||s->sample_data[pad])return;
        s->drum_pitch[pad]=drum_pitch_for_c(s,pad);
        float current=drum_fundamental_at_pitch(s,pad,s->drum_pitch[pad]);
        s->drum_root_scale[pad]=fmaxf(.125f,fminf(8.0f,drum_c_target_hz(current)/fmaxf(current,1.0f)));
        s->rev++;
        return;
    }
    if(sscanf(key,"padstep_%d_%d",&step,&pad)==2){
        if(step>=0&&step<SEQ_STEPS&&pad>=0&&pad<DRUM_PADS){
            /* Extended triggers are stored separately from the legacy four-bit grid. */
            s->pad_steps[step][pad]=parse_uint(value,0)!=0;
            if(!s->pad_steps[step][pad])s->pad_pitches[step][pad]=0;
            if(pad<4)s->drum_pattern[step]&=~(1u<<pad);
            s->rev++;
        }return;
    }
    int copy_from=-1,copy_to=-1;
    if(sscanf(key,"stepcopy_%d_%d",&copy_from,&copy_to)==2){
        if(copy_from<0||copy_from>=SEQ_STEPS||copy_to<0||copy_to>=SEQ_STEPS||copy_from==copy_to)return;
        int a=copy_from,b=copy_to;
        for(int lane=0;lane<2;lane++){memcpy(s->trig[lane][b],s->trig[lane][a],3);memcpy(s->trig_ex[lane][b],s->trig_ex[lane][a],3);}
        s->seq_note[b]=s->seq_note[a];s->seq_count[b]=s->seq_count[a];s->seq_on[b]=s->seq_on[a];
        s->seq_velocity[b]=s->seq_velocity[a];memcpy(s->seq_notes[b],s->seq_notes[a],sizeof(s->seq_notes[b]));
        s->drum_pattern[b]=s->drum_pattern[a];memcpy(s->pad_steps[b],s->pad_steps[a],sizeof(s->pad_steps[b]));
        memcpy(s->pad_pitches[b],s->pad_pitches[a],sizeof(s->pad_pitches[b]));
        memcpy(s->fold_lock[b],s->fold_lock[a],sizeof(s->fold_lock[b]));
        memcpy(s->fold_mask[b],s->fold_mask[a],sizeof(s->fold_mask[b]));
        memcpy(s->drum_ext.lock[b],s->drum_ext.lock[a],DRUM_PADS);
        memcpy(s->drum_ext.mask[b],s->drum_ext.mask[a],DRUM_PADS);
        s->spectral.lock_mask[b]=s->spectral.lock_mask[a];memcpy(s->spectral.locks[b],s->spectral.locks[a],sizeof(s->spectral.locks[b]));
        s->seq_mask[b]=s->seq_mask[a];memcpy(s->seq_lock[b],s->seq_lock[a],sizeof(s->seq_lock[b]));
        s->drum_lock_mask[b]=s->drum_lock_mask[a];memcpy(s->drum_lock[b],s->drum_lock[a],sizeof(s->drum_lock[b]));
        s->lfo_mask[b]=s->lfo_mask[a];memcpy(s->lfo_lock[b],s->lfo_lock[a],sizeof(s->lfo_lock[b]));
        memcpy(s->pad_mask[b],s->pad_mask[a],sizeof(s->pad_mask[b]));memcpy(s->pad_lock[b],s->pad_lock[a],sizeof(s->pad_lock[b]));
        s->rev++;return;
    }
    if(!strcmp(key,"stepclear")){
        int i=(int)parse_uint(value,0)%SEQ_STEPS;
        s->seq_count[i]=0;s->seq_on[i]=0;s->seq_velocity[i]=100;s->drum_pattern[i]=0;
        for(int lane=0;lane<2;lane++){memset(s->trig[lane][i],0,3);s->trig_ex[lane][i][0]=0;s->trig_ex[lane][i][1]=s->trig_ex[lane][i][2]=100;}
        memset(s->pad_steps[i],0,sizeof(s->pad_steps[i]));memset(s->pad_pitches[i],0,sizeof(s->pad_pitches[i]));
        memset(s->fold_mask[i],0,sizeof(s->fold_mask[i]));
        memset(s->drum_ext.mask[i],0,DRUM_PADS);s->spectral.lock_mask[i]=0;s->seq_mask[i]=0;s->drum_lock_mask[i]=0;s->lfo_mask[i]=0;memset(s->pad_mask[i],0,sizeof(s->pad_mask[i]));
        s->rev++;return;
    }
    if(!strcmp(key,"clear_locks_step")){
        int step=(int)parse_uint(value,0)%SEQ_STEPS;
        memset(s->fold_mask[step],0,sizeof(s->fold_mask[step]));memset(s->drum_ext.mask[step],0,DRUM_PADS);s->spectral.lock_mask[step]=0;s->seq_mask[step]=0;s->drum_lock_mask[step]=0;s->lfo_mask[step]=0;memset(s->pad_mask[step],0,sizeof(s->pad_mask[step]));s->rev++;return;
    }
    if (strncmp(key,"drumlock_",9)==0) {
        int step=-1;char name[32]={0};
        if(sscanf(key,"drumlock_%d_%31s",&step,name)==2&&step>=0&&step<SEQ_STEPS)for(int i=0;i<DRUM_PARAM_COUNT;i++)if(!strcmp(name,drum_param_names[i])){s->drum_lock[step][i]=clamp01(parse_float(value,0));s->drum_lock_mask[step]|=1u<<i;s->rev++;return;}
        return;
    }
    if (strncmp(key, "lock_", 5) == 0) {
        int step = -1; char name[32] = {0};
        if (sscanf(key, "lock_%d_%31s", &step, name) == 2 && step >= 0 && step < SEQ_STEPS) {
            int spectral_id=spectral_index(name);
            if(spectral_id>=0){
                s->spectral.locks[step][spectral_id]=clamp01(parse_float(value,0));
                s->spectral.lock_mask[step]|=1u<<spectral_id;s->rev++;return;
            }
            for(int i=0;i<10;i++)if(!strcmp(name,lfo_names[i])){
                s->lfo_lock[step][i]=parse_float(value,0);s->lfo_mask[step]|=1u<<i;s->rev++;return;
            }
            for (int i=0;i<PARAM_COUNT;i++) if (!strcmp(name,param_names[i])) { float v=parse_float(value,0); s->seq_lock[step][i]=!strcmp(name,"waveform")?clamp01(v/3.0f):clamp01(v); s->seq_mask[step] |= UINT64_C(1)<<i; s->rev++; return; }
        }
        return;
    }
    if(!strncmp(key,"trig_",5)){
        int lane=-1,step=-1,r=1,chance=100,delay=0,cond=0,gate=100,vel=100;char tail;
        if(sscanf(key,"trig_%d_%d%c",&lane,&step,&tail)==2&&lane>=0&&lane<2&&step>=0&&step<SEQ_STEPS&&
           sscanf(value,"%d,%d,%d",&r,&chance,&delay)==3){
            if(r<1)r=1;
            if(r>8)r=8;
            if(chance<0)chance=0;
            if(chance>100)chance=100;
            if(delay<0)delay=0;
            if(delay>99)delay=99;
            s->trig[lane][step][0]=r-1;s->trig[lane][step][1]=100-chance;s->trig[lane][step][2]=delay;
            if(sscanf(value,"%*d,%*d,%*d,%d,%d,%d",&cond,&gate,&vel)==3){
              s->trig_ex[lane][step][0]=cond<0?0:cond>6?6:cond;
              s->trig_ex[lane][step][1]=gate<1?1:gate>250?250:gate;
              s->trig_ex[lane][step][2]=vel<1?1:vel>100?100:vel;
            }
            s->rev++;
        }return;
    }
    if(!strcmp(key,"quant_grid")){int q=(int)parse_uint(value,3);s->quant_grid=q<0?0:q>5?5:q;s->rev++;return;}
    if(!strcmp(key,"quant_strength")){s->quant_strength=clamp01(parse_float(value,1));s->rev++;return;}
    if(!strcmp(key,"live_note")){
        int step=record_position(s,0),note=(int)parse_uint(value,60)&127,count=s->seq_count[step];
        for(int i=0;i<count;i++)if(s->seq_notes[step][i]==note)return;
        if(count<8){s->seq_notes[step][count]=note;s->seq_count[step]=count+1;s->seq_on[step]=1;s->rev++;}
        return;
    }
    if(!strcmp(key,"live_drum")){
        int pad=(int)(parse_uint(value,0)%DRUM_PADS);
        int step=record_position(s,1);s->pad_steps[step][pad]=1;s->pad_pitches[step][pad]=0;s->rev++;return;
    }
    if (strncmp(key, "seq_notes_", 10) == 0) { int step=-1,slot=-1;if(sscanf(key,"seq_notes_%d_%d",&step,&slot)==2&&step>=0&&step<SEQ_STEPS&&slot>=0&&slot<8){s->seq_notes[step][slot]=(int)parse_uint(value,60)&127;if(slot==0)s->seq_note[step]=s->seq_notes[step][0];}return; }
    if (strncmp(key, "seq_count_", 10) == 0) { int i=atoi(key+10);if(i>=0&&i<SEQ_STEPS){s->seq_count[i]=(int)parse_uint(value,0)>8?8:(int)parse_uint(value,0);s->seq_on[i]=s->seq_count[i]>0;}return; }
    if (strncmp(key, "seq_note_", 9) == 0) { int i=atoi(key+9); if(i>=0&&i<SEQ_STEPS){s->seq_note[i]=(int)parse_uint(value,60)&127;s->seq_notes[i][0]=s->seq_note[i];s->seq_count[i]=1;s->seq_on[i]=1;} return; }
    if (strncmp(key, "seq_velocity_", 13) == 0) { int i=atoi(key+13); if(i>=0&&i<SEQ_STEPS)s->seq_velocity[i]=(int)parse_uint(value,100); return; }
    if (strncmp(key, "seq_on_", 7) == 0) { int i=atoi(key+7); if(i>=0&&i<SEQ_STEPS)s->seq_on[i]=(int)parse_uint(value,0)!=0; return; }
    if (strncmp(key, "drum_pattern_", 13) == 0) { int i=atoi(key+13); if(i>=0&&i<SEQ_STEPS)s->drum_pattern[i]=parse_uint(value,0)&15u; s->rev++; return; }
    if (strcmp(key, "seq_length") == 0) { s->seq_length=(int)parse_uint(value,16); if(s->seq_length<1)s->seq_length=1;if(s->seq_length>16)s->seq_length=16;if(s->seq_step>=s->seq_length)s->seq_step=0;s->rev++;return; }
    if (strcmp(key, "drum_length") == 0) { s->drum_length=(int)parse_uint(value,16); if(s->drum_length<1)s->drum_length=1;if(s->drum_length>16)s->drum_length=16;if(s->drum_step>=s->drum_length)s->drum_step=0;s->rev++;return; }
    if(!strcmp(key,"drum_hold")){
      int pad=-1;float velocity=.85f;
      if(sscanf(value,"%d,%f",&pad,&velocity)>=1&&pad>=0&&pad<DRUM_PADS){
        s->drum_held[pad]=1;s->drum_velocity[pad]=(int)(clamp01(velocity)*127);
        if(!s->arp_mode)trigger_drum(s,pad,velocity);
      }return;
    }
    if(!strcmp(key,"drum_release")){
      int pad=(int)parse_uint(value,0);if(pad>=0&&pad<DRUM_PADS)s->drum_held[pad]=0;return;
    }
    if (strcmp(key, "drum_trigger") == 0) { trigger_drum(s,(int)parse_uint(value,0)%DRUM_PADS,s->midi_velocity>0?s->midi_velocity:0.85f);return; }
    if (strcmp(key,"seq_running")==0) {
        s->seq_running=(int)parse_uint(value,0)!=0;s->seq_clocked=0;s->seq_samples=0;
        if(s->seq_running){s->seq_step=0;s->drum_step=0;s->clock_divider=0;char step[16];snprintf(step,sizeof(step),"%d",s->seq_step);core_set_param(s,"seq_step",step);snprintf(step,sizeof(step),"%d",s->drum_step);core_set_param(s,"drum_step",step);}
        else{s->trig_left[0]=s->trig_left[1]=0;for(int i=0;i<VOICE_COUNT;i++)if(s->voices[i].sequenced)s->voices[i].released=1;for(int i=0;i<PARAM_COUNT;i++)s->locked[i]=-1.0f;for(int i=0;i<DRUM_PARAM_COUNT;i++)s->drum_locked[i]=-1.0f;for(int i=0;i<10;i++)s->lfo_active[i]=-1;}
        s->rev++;return;
    }
    if (strcmp(key,"play_velocity")==0) { s->midi_velocity=clamp01(parse_float(value,s->midi_velocity));return; }
    if(!strcmp(key,"hold")){live_hold(s,parse_uint(value,0)!=0);update_harmony(s);s->rev++;return;}
    if(!strcmp(key,"play_note")){
      int n=(int)parse_uint(value,60)&127;
      live_note_on(s,n,(int)(127*(s->midi_velocity>0?s->midi_velocity:.85f)));
      s->midi_rev++;update_harmony(s);s->rev++;return;
    }
    if(!strcmp(key,"play_release")){
      live_note_release(s,(int)parse_uint(value,60)&127);update_harmony(s);s->rev++;return;
    }
    if(!strcmp(key,"groove")){s->groove=clamp01(parse_float(value,0));s->rev++;return;}
    if(!strcmp(key,"arp_mode")){
      int mode=(int)parse_uint(value,0)%12;
      if(mode==s->arp_mode)return;
      for(int i=0;i<VOICE_COUNT;i++)if(!s->voices[i].sequenced)s->voices[i].released=1;
      memset(s->arp_held,0,sizeof(s->arp_held));memset(s->drum_held,0,sizeof(s->drum_held));
      s->arp_mode=mode;s->arp_last=-1;s->arp_clock=0;
      for(int n=0;n<128;n++)if(s->live_latched[n]){
        if(mode){s->arp_held[n]=1;s->arp_velocity[n]=s->live_velocity[n];}
        else note_on(s,n,s->live_velocity[n]/127.0f,0);
      }
      s->rev++;return;
    }
    if(!strcmp(key,"arp_rate")){s->arp_rate=(int)parse_uint(value,2)%5;s->rev++;return;}
    if(!strcmp(key,"full_velocity")){s->full_velocity=!!parse_uint(value,0);s->rev++;return;}
    if (strcmp(key,"tempo")==0) { s->tempo=fmaxf(40.0f,fminf(240.0f,parse_float(value,s->tempo))); return; }
    if (!strcmp(key,"drum_level")||!strcmp(key,"drum_tune")||!strcmp(key,"drum_body")||!strcmp(key,"drum_air")||!strcmp(key,"drum_decay")||!strcmp(key,"drum_snap")||!strcmp(key,"drum_noise")||!strcmp(key,"drum_send")) {
        if (strcmp(key,"drum_level")==0) s->drum_level=clamp01(parse_float(value,s->drum_level));
        else if (strcmp(key,"drum_tune")==0) s->drum_tune=clamp01(parse_float(value,s->drum_tune));
        else if (strcmp(key,"drum_body")==0) s->drum_body=clamp01(parse_float(value,s->drum_body));
        else if (strcmp(key,"drum_air")==0) s->drum_air=clamp01(parse_float(value,s->drum_air));
        else if (strcmp(key,"drum_decay")==0) s->drum_decay=clamp01(parse_float(value,s->drum_decay));
        else if (strcmp(key,"drum_snap")==0) s->drum_snap=clamp01(parse_float(value,s->drum_snap));
        else if (strcmp(key,"drum_noise")==0) s->drum_noise=clamp01(parse_float(value,s->drum_noise));
        else if (strcmp(key,"drum_send")==0){s->drum_send=clamp01(parse_float(value,s->drum_send));s->locked[30]=-1.0f;}
        else return;
        s->rev++;return;
    }
    if (strcmp(key,"seq_step")==0) {
        int step=(int)parse_uint(value,0)%s->seq_length; s->seq_step=step;
        for(int i=0;i<10;i++)s->lfo_active[i]=(s->lfo_mask[step]&(1u<<i))?s->lfo_lock[step][i]:-1;
        for(int i=0;i<PARAM_COUNT;i++) if(s->seq_mask[step]&(UINT64_C(1)<<i)) s->locked[i]=s->seq_lock[step][i]; else s->locked[i]=-1.0f;
        for(int i=0;i<VOICE_COUNT;i++) if(s->voices[i].active&&s->voices[i].sequenced)s->voices[i].released=1;
        schedule_trig(s,0,step);
        s->rev++; return;
    }
    if (strcmp(key,"drum_step")==0) {
        int step=(int)parse_uint(value,0)%s->drum_length;s->drum_step=step;
        if(s->engine_mode!=0)for(int i=0;i<10;i++)s->lfo_active[i]=(s->lfo_mask[step]&(1u<<i))?s->lfo_lock[step][i]:-1;
        for(int i=0;i<DRUM_PARAM_COUNT;i++)s->drum_locked[i]=(s->drum_lock_mask[step]&(1u<<i))?s->drum_lock[step][i]:-1.0f;
        schedule_trig(s,1,step);
        s->rev++;return;
    }
    if (strcmp(key, "state") == 0) {
        const char *v;
        if ((v = state_value(value, "scene"))) s->scene = (int)parse_uint(v, (unsigned)s->scene) % 16;
        if ((v = state_value(value, "intensity"))) s->intensity = clamp01(parse_float(v, s->intensity));
        if ((v = state_value(value, "decay"))) s->decay = clamp01(parse_float(v, s->decay));
        if ((v = state_value(value, "warp"))) s->warp = clamp01(parse_float(v, s->warp));
        if ((v = state_value(value, "blend"))) s->blend = clamp01(parse_float(v, s->blend));
        if ((v = state_value(value, "pulse_rev"))) s->pulse_rev = parse_uint(v, s->pulse_rev);
        if ((v = state_value(value, "pulse_pad"))) s->pulse_pad = parse_uint(v, s->pulse_pad);
        s->rev += 1; return;
    }
    if (strcmp(key, "scene") == 0) s->scene = (int)parse_uint(value, 0) % 16;
    else if (strcmp(key, "intensity") == 0) s->intensity = clamp01(parse_float(value, s->intensity));
    else if (strcmp(key, "decay") == 0) s->decay = clamp01(parse_float(value, s->decay));
    else if (strcmp(key, "warp") == 0) s->warp = clamp01(parse_float(value, s->warp));
    else if (strcmp(key, "blend") == 0) s->blend = clamp01(parse_float(value, s->blend));
    else if (strcmp(key,"level")==0) s->level=clamp01(parse_float(value,s->level));
    else if (strcmp(key,"attack")==0) s->attack=clamp01(parse_float(value,s->attack));
    else if (strcmp(key,"sustain")==0) s->sustain=clamp01(parse_float(value,s->sustain));
    else if (strcmp(key,"release")==0) s->release=clamp01(parse_float(value,s->release));
    else if (strcmp(key,"cutoff")==0) s->cutoff=clamp01(parse_float(value,s->cutoff));
    else if (strcmp(key,"resonance")==0) s->resonance=clamp01(parse_float(value,s->resonance));
    else if (strcmp(key,"vibrato")==0) s->vibrato=clamp01(parse_float(value,s->vibrato));
    else if (strcmp(key,"fifth")==0) s->fifth=clamp01(parse_float(value,s->fifth));
    else if (strcmp(key,"sub")==0) s->sub=clamp01(parse_float(value,s->sub));
    else if (strcmp(key,"drive")==0) s->drive=clamp01(parse_float(value,s->drive));
    else if (strcmp(key,"fm_depth")==0) s->fm_depth=clamp01(parse_float(value,s->fm_depth));
    else if (strcmp(key,"fm_ratio")==0) s->fm_ratio=clamp01(parse_float(value,s->fm_ratio));
    else if (strcmp(key,"pulse_width")==0) s->pulse_width=clamp01(parse_float(value,s->pulse_width));
    else if (strcmp(key,"noise")==0) s->noise=clamp01(parse_float(value,s->noise));
    else if (strcmp(key,"fx_delay")==0) s->fx_delay=clamp01(parse_float(value,s->fx_delay));
    else if (strcmp(key,"fx_feedback")==0) s->fx_feedback=clamp01(parse_float(value,s->fx_feedback));
    else if (strcmp(key,"fx_space")==0) s->fx_space=clamp01(parse_float(value,s->fx_space));
    else if (strcmp(key,"fx_mix")==0) s->fx_mix=clamp01(parse_float(value,s->fx_mix));
    else if (strcmp(key,"fx_crush")==0) s->fx_crush=clamp01(parse_float(value,s->fx_crush));
    else if (strcmp(key,"synth_send")==0) s->synth_send=clamp01(parse_float(value,s->synth_send));
    else if (strcmp(key,"drum_send")==0) s->drum_send=clamp01(parse_float(value,s->drum_send));
    else if (strcmp(key,"trail")==0) s->trail=clamp01(parse_float(value,s->trail));
    else if (strcmp(key,"motion")==0) s->motion=clamp01(parse_float(value,s->motion));
    else if (strcmp(key,"echo")==0) s->echo=clamp01(parse_float(value,s->echo));
    else if (strcmp(key,"hue")==0) s->hue=clamp01(parse_float(value,s->hue));
    else if (strcmp(key,"brightness")==0) s->brightness=clamp01(parse_float(value,s->brightness));
    else if (strcmp(key,"waveform")==0) s->waveform=(int)parse_uint(value,0)%4;
    else if (strcmp(key, "pulse_rev") == 0) s->pulse_rev = parse_uint(value, s->pulse_rev);
    else if (strcmp(key, "pulse_pad") == 0) s->pulse_pad = parse_uint(value, s->pulse_pad);
    else return;
    for(int i=0;i<PARAM_COUNT;i++) if(!strcmp(key,param_names[i])) s->locked[i]=-1.0f;
    s->rev += 1;
}

/* Duration of a sixteenth step, including the alternating swing interval. */
static unsigned step_duration(const aftertime_state_t *s,int step){
    float base=SAMPLE_RATE*60.0f/(fmaxf(40,s->tempo)*4.0f);
    return (unsigned)fmaxf(1,base*(1+(step&1?-1:1)*s->groove*.5f));
}
/* One onset per step is shared by its chord or drum hits. */
static int record_position(aftertime_state_t *s,int lane){
    int current=lane?s->drum_step:s->seq_step;
    int length=lane?s->drum_length:s->seq_length;
    float phase=fminf(.999f,(float)s->seq_samples/step_duration(s,current));
    static const float grid[6]={0,4,2,1,.5f,.25f}; /* in sixteenth steps */
    float pos=(float)current+phase;
    if(s->quant_grid>0&&s->quant_grid<=5){
        float unit=grid[s->quant_grid],snap=roundf(pos/unit)*unit;
        pos+=(snap-pos)*s->quant_strength;
    }
    int raw=(int)floorf(pos);float fraction=pos-floorf(pos);
    int step=((raw%length)+length)%length;
    int offset=(int)roundf(fraction*100);
    if(offset>=100){step=(step+1)%length;offset=0;}
    s->trig[lane][step][2]=(unsigned char)offset;
    return step;
}
/* Gate values above 100 encode an additional 10% of a step per byte. */
static unsigned trig_duration(const aftertime_state_t *s,int lane,int step){
    int encoded=s->trig_ex[lane][step][1];
    int percent=encoded>100?100+(encoded-100)*10:encoded;
    unsigned spacing=(unsigned)s->trig_spacing[lane];
    if(percent>100)spacing*=(unsigned)(s->trig[lane][step][0]+1);
    unsigned duration=(unsigned)((uint64_t)spacing*(unsigned)percent/100u);
    return duration?duration:1;
}
static int sequence_led_recent(uint32_t until,uint32_t now){return (int32_t)(until-now)>0;}
static void sequence_led_masks(const aftertime_state_t *s,char notes[33],char pads[23],char pitches[20]){
    static const char hex[]="0123456789abcdef";
    for(int base=0;base<128;base+=4){unsigned mask=0;for(int bit=0;bit<4;bit++)if(sequence_led_recent(s->seq_note_led_until[base+bit],s->sample_clock))mask|=1u<<bit;notes[base/4]=hex[mask];}
    notes[32]='\0';
    for(int base=0;base<DRUM_PADS;base+=4){unsigned mask=0;for(int bit=0;bit<4&&base+bit<DRUM_PADS;bit++)if(sequence_led_recent(s->seq_pad_led_until[base+bit],s->sample_clock))mask|=1u<<bit;pads[base/4]=hex[mask];}
    pads[22]='\0';
    for(int base=0;base<DRUM_PITCHES;base+=4){unsigned mask=0;for(int bit=0;bit<4&&base+bit<DRUM_PITCHES;bit++)if(sequence_led_recent(s->seq_pitch_led_until[s->drum_focus][base+bit],s->sample_clock))mask|=1u<<bit;pitches[base/4]=hex[mask];}
    pitches[19]='\0';
}
static void trigger_seq_event(aftertime_state_t *s,int lane,int step){
    if(lane==0){
        if(!s->seq_on[step])return;
        int count=s->seq_count[step];if(count<1)count=1;if(count>8)count=8;
        float velocity=s->seq_velocity[step]/127.0f*s->trig_ex[0][step][2]/100.0f;
        s->trig_note_gate=(int)trig_duration(s,0,step);
        for(int i=0;i<count;i++){
          int note=s->seq_notes[step][i];note_on(s,note,velocity,1);
        }
        s->trig_note_gate=0;
        s->midi_velocity=velocity;s->midi_rev++;update_harmony(s);
    }else{
        unsigned mask=s->drum_pattern[step];
        for(int d=0;d<DRUM_PADS;d++)if((d<4&&(mask&(1u<<d)))||s->pad_steps[step][d])
            {
              trigger_pitched_drum(s,d,.85f*s->trig_ex[1][step][2]/100.0f,s->pad_pitches[step][d]);
              int gate=s->trig_ex[1][step][1];
              s->drums[d].gate_samples=gate!=100?(int)trig_duration(s,1,step):0;
            }
    }
}
static void schedule_trig(aftertime_state_t *s,int lane,int step){
    unsigned char *q=s->trig[lane][step];
    s->trig_left[lane]=0;
    s->trig_rng=s->trig_rng*1664525u+1013904223u;
    if(step==0)s->trig_cycle[lane]++;
    int cycle=s->trig_cycle[lane]<0?0:s->trig_cycle[lane];
    int cond=s->trig_ex[lane][step][0];
    static const int periods[7]={1,2,2,4,4,4,4},positions[7]={0,0,1,0,1,2,3};
    if(cond>0&&cond<7&&cycle%periods[cond]!=positions[cond])return;
    if((s->trig_rng>>16)%100<q[1])return;
    int interval=(int)step_duration(s,step);
    int count=1+q[0];s->trig_step[lane]=step;s->trig_left[lane]=count;
    s->trig_wait[lane]=interval*q[2]/100;s->trig_spacing[lane]=(interval-s->trig_wait[lane])/count;
    if(!s->trig_wait[lane]){trigger_seq_event(s,lane,step);s->trig_left[lane]--;s->trig_wait[lane]=s->trig_spacing[lane];}
}
static void tick_trigs(aftertime_state_t *s){
    if(s->trig_gate[0]>0&&--s->trig_gate[0]==0)
      for(int i=0;i<VOICE_COUNT;i++)if(s->voices[i].sequenced)s->voices[i].released=1;
    for(int lane=0;lane<2;lane++)if(s->trig_left[lane]>0&&--s->trig_wait[lane]<=0){
        trigger_seq_event(s,lane,s->trig_step[lane]);s->trig_left[lane]--;s->trig_wait[lane]=s->trig_spacing[lane];
    }
}
static void advance_patterns(aftertime_state_t *s) {
    s->seq_samples=0;
    char step[16];
    snprintf(step,sizeof(step),"%d",(s->seq_step+1)%s->seq_length);
    core_set_param(s,"seq_step",step);
    snprintf(step,sizeof(step),"%d",(s->drum_step+1)%s->drum_length);
    core_set_param(s,"drum_step",step);
}

static void note_on(aftertime_state_t *s, int note, float velocity, int sequenced) {
    if(s->engine_mode!=0)return;
    if(note>=0&&note<128)s->seq_note_led_until[note]=s->sample_clock+(uint32_t)(SAMPLE_RATE*.30f);
    const int limit=s->voice_mode==1?1:s->voice_mode==2?2:VOICE_COUNT;
    /* Paraphonic mode keeps notes on separate oscillators but retriggers their
       shared track envelope/filter plane together, like a common-voice bus. */
    if(s->voice_mode==3)for(int i=0;i<VOICE_COUNT;i++)if(s->voices[i].active){
        s->voices[i].released=0;s->voices[i].env_stage=0;s->voices[i].env=0.0f;
    }
    voice_t *voice = NULL;
    for (int i = 0; i < limit; ++i) {
        if (s->voices[i].active && s->voices[i].note == note) { voice = &s->voices[i]; break; }
        if (!s->voices[i].active && !voice) voice = &s->voices[i];
    }
    if (!voice) {
        voice = &s->voices[0];
        for (int i = 1; i < limit; ++i) if (s->voices[i].age < voice->age) voice = &s->voices[i];
    }
    voice->note = note;
    voice->active = 1;
    voice->released = 0;
    voice->env_stage = 0;
    voice->sequenced = sequenced;
    voice->gate_samples = sequenced ? (unsigned)s->trig_note_gate : 0;
    voice->phase = 0.0f;
    voice->phase_fifth = 0.0f;
    voice->phase_sub = 0.0f;
    voice->phase_mod = 0.0f;
    voice->phase_extra=0;voice->filter_env=1;voice->orbit_phase=0;voice->orbit_tick=0;voice->table_x=0;voice->table_y=0;
    voice->spectral_phase=0;voice->spectral_tick=0;
    voice->lfo_phase = 0.0f;
    voice->env = 0.0f;
    voice->velocity = clamp01(velocity);
    voice->age = ++s->age;
    voice->hz=moveforge_midi_note_to_hz((float)note);
    const float pipe_width=clamp01(s->extra[7]);
    const float pan=s->pipe_organ?.5f+((note&1)?1.0f:-1.0f)*.48f*pipe_width:
        ((float)(note%12)/11.0f)*.44f+.28f;
    voice->pan_l=cosf(pan*1.5707963f);voice->pan_r=sinf(pan*1.5707963f);
    voice->noise_state = 0x9e3779b9u ^ (unsigned)(note * 747796405u) ^ s->age;
}

static void update_harmony(aftertime_state_t *s) {
    int root = 128, count = 0, has_minor_third = 0, has_major_third = 0, has_fifth = 0;
    for (int i = 0; i < VOICE_COUNT; ++i) {
        const voice_t *v = &s->voices[i];
        if (v->active && !v->released) { if (v->note < root) root = v->note; count++; }
    }
    if (root == 128) { s->midi_root = -1; s->midi_count = 0; s->midi_quality = 0; return; }
    for (int i = 0; i < VOICE_COUNT; ++i) {
        const voice_t *v = &s->voices[i];
        if (!v->active || v->released) continue;
        const int interval = (v->note - root + 12) % 12;
        if (interval == 3) has_minor_third = 1;
        if (interval == 4) has_major_third = 1;
        if (interval == 7) has_fifth = 1;
    }
    s->midi_root = root;
    s->midi_count = count;
    if (has_minor_third && has_major_third) s->midi_quality = 4;
    else if (has_minor_third) s->midi_quality = 2;
    else if (has_major_third) s->midi_quality = 3;
    else if (has_fifth) s->midi_quality = 1;
    else s->midi_quality = 0;
}

static void core_on_midi(void *instance, const uint8_t *msg, int len, int source) {
    (void)source;
    aftertime_state_t *s = instance;
    if (!s || !msg || len < 1) return;
    if(msg[0]==0xf8){
        if(s->clock_samples>0&&s->clock_samples<SAMPLE_RATE/8){
            float bpm=60.0f*SAMPLE_RATE/(24.0f*s->clock_samples);
            if(bpm>=40&&bpm<=240)s->tempo=s->tempo*.85f+bpm*.15f;
        }
        s->clock_samples=0;s->seq_clocked=1;
        if(s->seq_running&&++s->clock_divider>=6){s->clock_divider=0;advance_patterns(s);}return;
    }
    if(msg[0]==0xfa){core_set_param(s,"seq_running","1");s->seq_clocked=1;s->clock_samples=0;s->clock_divider=0;return;}
    if(msg[0]==0xfb){s->seq_clocked=1;s->seq_running=1;s->rev++;return;}
    if(msg[0]==0xfc){s->seq_clocked=1;s->seq_running=0;s->rev++;return;}
    if(source==MOVE_MIDI_SOURCE_INTERNAL)return;
    if (len < 3) return;
    const uint8_t status = msg[0] & 0xf0;
    const int note = msg[1] & 0x7f;
    const int velocity = msg[2] & 0x7f;
    if (status == 0x90 && velocity > 0) {
        live_note_on(s,note,velocity);
        s->midi_velocity = (float)velocity / 127.0f;
        s->midi_rev += 1;
        update_harmony(s);
        s->rev += 1;
    } else if (status == 0x80 || (status == 0x90 && velocity == 0)) {
        live_note_release(s,note);
        update_harmony(s);
        s->rev += 1;
    } else if (status == 0xb0 && msg[1] == 123) {
        live_panic(s);
        update_harmony(s);
        s->rev += 1;
    }
}

static int core_get_param(void *instance, const char *key, char *buf, int len) {
    const aftertime_state_t *s = instance;
    if (!s || !key || !buf || len <= 0) return -1;
    if (strcmp(key, "module_id") == 0) return snprintf(buf, (size_t)len, "aftertime-oracle");
    /* Schwung can serialize state on its snapshot worker only when this
       instance's state/rui_poll view never points at freed or realloc'd
       storage. These serializers read fixed fields and fixed-size arrays in
       the live instance; sample/audio allocations are not dereferenced here. */
    if (strcmp(key, "remote_snapshot_rt_safe") == 0) return snprintf(buf, (size_t)len, "1");
    if (strcmp(key, "rui_poll") == 0) return snprintf(buf, (size_t)len, "%u:0:0:120", s->rev);
    if (strcmp(key, "scene") == 0) return snprintf(buf, (size_t)len, "%d", s->scene);
    if (strcmp(key, "ui_page") == 0) return snprintf(buf,(size_t)len,"%d",s->ui_page);
    if (strcmp(key, "ui_focus") == 0) return snprintf(buf,(size_t)len,"%d",s->ui_focus);
    if (strcmp(key, "synth_filter_mode") == 0) return snprintf(buf,(size_t)len,"%.3f",(double)s->filter_mode/7.0);
    if (strcmp(key, "intensity") == 0) return snprintf(buf, (size_t)len, "%.3f", (double)s->intensity);
    if (strcmp(key, "decay") == 0) return snprintf(buf, (size_t)len, "%.3f", (double)s->decay);
    if (strcmp(key, "warp") == 0) return snprintf(buf, (size_t)len, "%.3f", (double)s->warp);
    if (strcmp(key, "blend") == 0) return snprintf(buf, (size_t)len, "%.3f", (double)s->blend);
    if (strcmp(key, "pulse_rev") == 0) return snprintf(buf, (size_t)len, "%u", s->pulse_rev);
    if (strcmp(key, "pulse_pad") == 0) return snprintf(buf, (size_t)len, "%u", s->pulse_pad);
    if (strcmp(key, "state") == 0) {
        int used = snprintf(buf, (size_t)len,
            "{\"rev\":\"%u\",\"scene\":\"%d\",\"ui_page\":\"%d\",\"ui_focus\":\"%d\",\"intensity\":\"%.3f\",\"decay\":\"%.3f\",\"warp\":\"%.3f\",\"blend\":\"%.3f\",\"level\":\"%.3f\",\"attack\":\"%.3f\",\"sustain\":\"%.3f\",\"release\":\"%.3f\",\"cutoff\":\"%.3f\",\"resonance\":\"%.3f\",\"synth_filter_mode\":\"%.3f\",\"vibrato\":\"%.3f\",\"fifth\":\"%.3f\",\"trail\":\"%.3f\",\"motion\":\"%.3f\",\"echo\":\"%.3f\",\"hue\":\"%.3f\",\"brightness\":\"%.3f\",\"sub\":\"%.3f\",\"drive\":\"%.3f\",\"fm_depth\":\"%.3f\",\"fm_ratio\":\"%.3f\",\"pulse_width\":\"%.3f\",\"noise\":\"%.3f\",\"waveform_id\":\"%d\",\"seq_step\":\"%d\",\"seq_running\":\"%d\",\"seq_length\":\"%d\",\"drum_step\":\"%d\",\"drum_length\":\"%d\",\"drum_level\":\"%.3f\",\"drum_tune\":\"%.3f\",\"drum_body\":\"%.3f\",\"drum_air\":\"%.3f\",\"drum_decay\":\"%.3f\",\"drum_snap\":\"%.3f\",\"drum_noise\":\"%.3f\",\"pulse_rev\":\"%u\",\"pulse_pad\":\"%u\",\"midi_root\":\"%d\",\"midi_quality\":\"%d\",\"midi_count\":\"%d\",\"midi_velocity\":\"%.3f\",\"midi_rev\":\"%u\",\"scope_voices\":\"%d\",\"active_mask\":\"%010llx\",\"active_locks\":\"",
            s->rev, s->scene, s->ui_page, s->ui_focus, (double)s->intensity, (double)s->decay, (double)s->warp, (double)s->blend,
            (double)s->level, (double)s->attack, (double)s->sustain, (double)s->release, (double)s->cutoff, (double)s->resonance, (double)s->filter_mode/7.0, (double)s->vibrato, (double)s->fifth, (double)s->trail, (double)s->motion, (double)s->echo, (double)s->hue, (double)s->brightness,(double)s->sub,(double)s->drive,(double)s->fm_depth,(double)s->fm_ratio,(double)s->pulse_width,(double)s->noise, s->waveform, s->seq_step, s->seq_running,s->seq_length,s->drum_step,s->drum_length,(double)s->drum_level,(double)s->drum_tune,(double)s->drum_body,(double)s->drum_air,(double)s->drum_decay,(double)s->drum_snap,(double)s->drum_noise,
            s->pulse_rev, s->pulse_pad, s->midi_root, s->midi_quality, s->midi_count,
            (double)s->midi_velocity, s->midi_rev, s->scope_voices, (unsigned long long)s->seq_mask[s->seq_step]);
        for(int i=0;i<PARAM_COUNT&&used<len;i++){unsigned quant=(s->seq_mask[s->seq_step]&(UINT64_C(1)<<i))?(unsigned)(clamp01(s->seq_lock[s->seq_step][i])*255.0f+0.5f):0;used+=snprintf(buf+used,(size_t)(len-used),"%02x",quant);}
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"seq_data\":\"");
        for(int step=0;step<SEQ_STEPS&&used<len;step++){used+=snprintf(buf+used,(size_t)(len-used),"%1x",(s->seq_on[step]?s->seq_count[step]:0)&15);for(int note_index=0;note_index<8&&used<len;note_index++)used+=snprintf(buf+used,(size_t)(len-used),"%02x",s->seq_notes[step][note_index]&127);}
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"drum_data\":\"");
        for(int step=0;step<SEQ_STEPS&&used<len;step++)used+=snprintf(buf+used,(size_t)(len-used),"%01x",s->drum_pattern[step]&15u);
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"seq_note_hits\":\"");
        for(int base=0;base<128&&used<len;base+=4){
            unsigned mask=0;for(int bit=0;bit<4;bit++)if(sequence_led_recent(s->seq_note_led_until[base+bit],s->sample_clock))mask|=1u<<bit;
            used+=snprintf(buf+used,(size_t)(len-used),"%1x",mask);
        }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"seq_pad_hits\":\"");
        for(int base=0;base<DRUM_PADS&&used<len;base+=4){
            unsigned mask=0;for(int bit=0;bit<4&&base+bit<DRUM_PADS;bit++)if(sequence_led_recent(s->seq_pad_led_until[base+bit],s->sample_clock))mask|=1u<<bit;
            used+=snprintf(buf+used,(size_t)(len-used),"%1x",mask);
        }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"seq_pitch_hits\":\"");
        for(int base=0;base<DRUM_PITCHES&&used<len;base+=4){
            unsigned mask=0;for(int bit=0;bit<4&&base+bit<DRUM_PITCHES;bit++)if(sequence_led_recent(s->seq_pitch_led_until[s->drum_focus][base+bit],s->sample_clock))mask|=1u<<bit;
            used+=snprintf(buf+used,(size_t)(len-used),"%1x",mask);
        }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"drum_active_mask\":\"%01x\",\"drum_active_locks\":\"",s->drum_lock_mask[s->drum_step]);
        for(int i=0;i<DRUM_PARAM_COUNT&&used<len;i++){unsigned quant=(s->drum_lock_mask[s->drum_step]&(1u<<i))?(unsigned)(clamp01(s->drum_lock[s->drum_step][i])*255.0f+0.5f):0;used+=snprintf(buf+used,(size_t)(len-used),"%02x",quant);}
        if(used<len) used+=snprintf(buf+used,(size_t)(len-used),"\",\"waveform\":\"");
        for (int voice = 0; voice < SCOPE_VOICES && used < len; ++voice)
            for (int point = 0; point < SCOPE_POINTS && used < len; ++point)
            {
                int quantized = (int)lroundf(moveforge_clampf(s->scope[voice][point], -1.0f, 1.0f) * 127.0f) + 128;
                used += snprintf(buf + used, (size_t)(len - used), "%02x", quantized & 0xff);
            }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"drum_voices\":\"");
        for(int i=0;i<4&&used<len;i++)used+=snprintf(buf+used,(size_t)(len-used),"%1x%02x%02x%02x",s->drum_model[i]%4,(unsigned)(s->drum_pitch[i]*255.0f+0.5f),(unsigned)(s->drum_tail[i]*255.0f+0.5f),(unsigned)(s->drum_color[i]*255.0f+0.5f));
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"drum_focus\":\"%d\",\"pad_data\":\"",s->drum_focus);
        for(int step=0;step<SEQ_STEPS&&used<len;step++){
            int on=s->pad_steps[step][s->drum_focus]||(s->drum_focus<4&&(s->drum_pattern[step]&(1u<<s->drum_focus)));
            used+=snprintf(buf+used,(size_t)(len-used),"%d",!!on);
        }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"pad_editor\":\"");
        int pf=s->drum_focus;
        float pv[PAD_FIELDS]={(float)s->drum_model[pf]/15.0f,s->drum_pitch[pf],s->drum_tail[pf],s->drum_color[pf],
            s->pad_extra[pf][0],s->pad_extra[pf][1],s->pad_extra[pf][2],s->pad_extra[pf][3]};
        for(int j=0;j<PAD_FIELDS&&used<len;j++)used+=snprintf(buf+used,(size_t)(len-used),"%02x",(unsigned)(pv[j]*255.0f+.5f));
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"pad_fx_values\":\"%.3f,%.3f,%.3f,%.3f",(double)s->pad_fx[pf][0],(double)s->pad_fx[pf][1],(double)s->pad_fx[pf][2],(double)s->pad_fx[pf][3]);
        const char hex[]="0123456789abcdef";
        float filter_now[3]={s->pad_filter[pf][0],s->pad_filter[pf][1],s->pad_filter[pf][2]};
        if(s->seq_running)for(int j=0;j<3;j++)if(s->pad_filter_mask[s->drum_step][pf]&(1u<<j))filter_now[j]=s->pad_filter_lock[s->drum_step][pf][j];
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"pad_filter_values\":\"%.3f,%.3f,%.3f",(double)filter_now[0],(double)filter_now[1],(double)filter_now[2]);
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"pad_filter_bank\":\"");
        for(int i=0;i<DRUM_PADS&&used+6<len;i++)for(int j=0;j<3;j++){
            unsigned q=(unsigned)(clamp01(s->pad_filter[i][j])*255.0f+.5f);buf[used++]=hex[q>>4];buf[used++]=hex[q&15];
        }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"pad_env_values\":\"%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f\",\"pad_env_bank\":\"",
            (double)pad_setting(s,pf,0,0),(double)pad_setting(s,pf,1,0),(double)pad_setting(s,pf,2,0),(double)pad_setting(s,pf,3,0),
            (double)pad_setting(s,pf,4,0),(double)pad_setting(s,pf,5,0),(double)pad_setting(s,pf,6,0),(double)pad_setting(s,pf,7,0));
        for(int i=0;i<DRUM_PADS&&used+PAD_ENV_FIELDS*2<len;i++)for(int j=0;j<PAD_ENV_FIELDS;j++){
            unsigned q=(unsigned)(clamp01(s->pad_env[i][j])*255.0f+.5f);buf[used++]=hex[q>>4];buf[used++]=hex[q&15];
        }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"pad_lfo_values\":\"%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f\",\"pad_lfo_bank\":\"",
            (double)pad_setting(s,pf,0,1),(double)pad_setting(s,pf,1,1),(double)pad_setting(s,pf,2,1),(double)pad_setting(s,pf,3,1),
            (double)pad_setting(s,pf,4,1),(double)pad_setting(s,pf,5,1),(double)pad_setting(s,pf,6,1),(double)pad_setting(s,pf,7,1));
        for(int i=0;i<DRUM_PADS&&used+PAD_LFO_FIELDS*2<len;i++)for(int j=0;j<PAD_LFO_FIELDS;j++){
            unsigned q=(unsigned)(clamp01(s->pad_lfo[i][j])*255.0f+.5f);buf[used++]=hex[q>>4];buf[used++]=hex[q&15];
        }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"pad_bank\":\"");
        for(int i=0;i<DRUM_PADS&&used+16<len;i++){
            float v[PAD_FIELDS]={(float)s->drum_model[i]/15.0f,s->drum_pitch[i],s->drum_tail[i],s->drum_color[i],
                s->pad_extra[i][0],s->pad_extra[i][1],s->pad_extra[i][2],s->pad_extra[i][3]};
            for(int j=0;j<PAD_FIELDS;j++){unsigned q=(unsigned)(clamp01(v[j])*255.0f+.5f);buf[used++]=hex[q>>4];buf[used++]=hex[q&15];}
            buf[used]=0;
        }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"pad_grid\":\"");
        for(int pad=0;pad<DRUM_PADS&&used+4<len;pad++){
            unsigned mask=0;
            for(int step=0;step<SEQ_STEPS;step++)if(s->pad_steps[step][pad]||(pad<4&&(s->drum_pattern[step]&(1u<<pad))))mask|=1u<<step;
            for(int shift=12;shift>=0;shift-=4)buf[used++]=hex[(mask>>shift)&15];
            buf[used]=0;
        }
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"fx_delay\":\"%.3f\",\"fx_feedback\":\"%.3f\",\"fx_space\":\"%.3f\",\"fx_mix\":\"%.3f\",\"fx_crush\":\"%.3f\",\"synth_send\":\"%.3f\",\"drum_send\":\"%.3f\",\"fx_energy\":\"%.3f\",\"lfo1_rate\":\"%.3f\",\"lfo1_depth\":\"%.3f\",\"lfo1_target\":\"%d\",\"lfo1_shape\":\"%d\",\"lfo1_sync\":\"%d\",\"lfo1_value\":\"%.3f\",\"lfo2_rate\":\"%.3f\",\"lfo2_depth\":\"%.3f\",\"lfo2_target\":\"%d\",\"lfo2_shape\":\"%d\",\"lfo2_sync\":\"%d\",\"lfo2_value\":\"%.3f\"}",(double)s->fx_delay,(double)s->fx_feedback,(double)s->fx_space,(double)s->fx_mix,(double)s->fx_crush,(double)s->synth_send,(double)s->drum_send,(double)s->fx_energy,
            (double)s->lfo[0].rate,(double)s->lfo[0].depth,s->lfo[0].target,s->lfo[0].shape,s->lfo[0].sync,(double)s->lfo[0].value,
            (double)s->lfo[1].rate,(double)s->lfo[1].depth,s->lfo[1].target,s->lfo[1].shape,s->lfo[1].sync,(double)s->lfo[1].value);
        return used;
    }
    return -1;
}

static float oscillator(float phase, int scene, float pulse_width) {
    if(phase<0.0f||phase>=MOVEFORGE_TWO_PI){phase=fmodf(phase,MOVEFORGE_TWO_PI);if(phase<0.0f)phase+=MOVEFORGE_TWO_PI;}
    const float cycle = phase / MOVEFORGE_TWO_PI;
    const float saw = 2.0f * cycle - 1.0f;
    const float triangle = 1.0f - 4.0f * fabsf(cycle - 0.5f);
    const float pulse = cycle < fmaxf(0.08f,fminf(0.92f,pulse_width)) ? 1.0f : -1.0f;
    switch (scene & 3) {
        case 0: return sinf(phase);
        case 1: return triangle;
        case 2: return saw;
        default: return pulse;
    }
}

/* Periodic interpolated sine lookup. Phase is expressed in cycles. */
static float spectral_lookup(float cycles) {
    float pos=cycles*2048.0f;
    unsigned i=(unsigned)pos;
    float frac=pos-(float)i;
    return spectral_sine[i&2047u]+frac*(spectral_sine[(i+1u)&2047u]-spectral_sine[i&2047u]);
}
/* Twelve note-order patterns share the same held-note pool on synth and drum tracks. */
static int arp_pick(int mode,unsigned index,int count,int *octave){
    if(octave)*octave=0;
    if(count<=1)return 0;
    unsigned i=index;
    switch(mode){
      case 1:return (int)(i%(unsigned)count);                         /* up */
      case 2:return count-1-(int)(i%(unsigned)count);                 /* down */
      case 3:                                                         /* up then down */
      case 4:{                                                        /* down then up */
        unsigned period=(unsigned)(2*count-2),p=i%period;
        int k=p<(unsigned)count?(int)p:(int)(period-p);
        return mode==3?k:count-1-k;
      }
      case 5:return (int)((i/2u)%(unsigned)count);                    /* up, two hits each */
      case 6:return count-1-(int)((i/2u)%(unsigned)count);            /* down, two hits each */
      case 7:{                                                        /* up/down, two hits each */
        unsigned period=(unsigned)(2*count-2),p=(i/2u)%period;
        return p<(unsigned)count?(int)p:(int)(period-p);
      }
      case 8:if(octave&&i%2u)*octave=12;return (int)((i/2u)%(unsigned)count);
      case 9:if(octave&&i%2u)*octave=-12;return count-1-(int)((i/2u)%(unsigned)count);
      case 10:return (int)((i*1103515245u+12345u)%(unsigned)count);
      case 11:i/=2u;return (int)((i*1103515245u+12345u)%(unsigned)count);
      default:return 0;
    }
}
static float spectral_voice(voice_t *v,const spectral_patch_t *p,float hz,int step,int running,float orbit_x,float orbit_y) {
    float sx=clamp01(spectral_control(p,step,running,1)+orbit_x),sy=clamp01(spectral_control(p,step,running,2)+orbit_y);
    float motion=spectral_control(p,step,running,3),rate=spectral_control(p,step,running,4);
    if((v->spectral_tick++&31u)==0){
        float x=fminf(1.0f,fmaxf(0.0f,sx+spectral_lookup(v->spectral_phase)*motion*.5f));
        v->spectral_phase+=(.05f+4.0f*rate)*32.0f/SAMPLE_RATE;
        if(v->spectral_phase>=1.0f)v->spectral_phase-=1.0f;
        float at=x*(SPECTRAL_FRAMES-1);int a=(int)at,b=a+1<SPECTRAL_FRAMES?a+1:a;
        float f=at-a,power=0;
        for(int h=0;h<SPECTRAL_PARTIALS;h++){
            float amp=((1.0f-f)*p->bins[a][h]+f*p->bins[b][h])/255.0f;
            amp*=1.0f+(sy*2.0f-1.0f)*.8f*(float)h/(SPECTRAL_PARTIALS-1);
            if(hz*(float)(h+1)>=SAMPLE_RATE*.48f)amp=0;
            v->spectral_amp[h]=amp;power+=amp*amp;
        }
        float gain=power>1.0f?.85f/sqrtf(power):.85f;
        for(int h=0;h<SPECTRAL_PARTIALS;h++)v->spectral_amp[h]*=gain;
    }
    float phase=v->phase*(1.0f/MOVEFORGE_TWO_PI),out=0;
    for(int h=0;h<SPECTRAL_PARTIALS;h++)out+=v->spectral_amp[h]*spectral_lookup(phase*(float)(h+1));
    return out;
}
static float table_read(int level,int wave,float phase){
    float cycle=phase/MOVEFORGE_TWO_PI;cycle-=floorf(cycle);
    float p=cycle*256.0f;int i=(int)p&255;float f=p-floorf(p);
    return ak_tables[level][wave][i]*(1.0f-f)+ak_tables[level][wave][(i+1)&255]*f;
}
static float table_osc(float phase,float hz,float x,float y,float scan){
    int level=6;float harmonics=(SAMPLE_RATE*.45f)/fmaxf(1.0f,hz);
    while(level>0&&(float)(1<<level)>harmonics)level--;
    if(fabsf(scan)>0.00001f){
        float pos=fminf(31.0f,fmaxf(0.0f,roundf(clamp01(x)*7.0f)*4.0f+roundf(clamp01(y)*3.0f)+scan*31.0f));
        int a=(int)pos,b=a<31?a+1:a;float f=pos-a;
        return table_read(level,a,phase)*(1-f)+table_read(level,b,phase)*f;
    }
    float px=clamp01(x)*7.0f,py=clamp01(y)*3.0f;
    int xi=(int)px,yi=(int)py,x2=xi<7?xi+1:xi,y2=yi<3?yi+1:yi;
    float fx=px-xi,fy=py-yi;
    float a=table_read(level,xi*4+yi,phase)*(1-fy)+table_read(level,xi*4+y2,phase)*fy;
    float b=table_read(level,x2*4+yi,phase)*(1-fy)+table_read(level,x2*4+y2,phase)*fy;
    return a*(1-fx)+b*fx;
}
static float fold_triangle(float x){
    float u=x+1.0f;u-=4.0f*floorf(u*.25f);return 1.0f-fabsf(u-2.0f);
}
/* Eight-mode dual-filter palette used by the synth, each drum pad and the
   stereo master. Modes 0–3 are the 12 dB state-variable responses, mode 4 is
   a cascaded 24 dB low-pass, and 5–7 combine the two poles for BP+, Notch+
   and a wider Bandstop+. The first filter is deliberately shared in topology
   while each caller owns independent integrator state. */
static void oracle_svf(oracle_filter8_state_t *s,int bank,float input,float g,float k,
                       float *lp,float *bp,float *hp){
    float v3=input-s->ic2[bank];
    float a1=1.0f/(1.0f+g*(g+k)),a2=g*a1,a3=g*a2;
    float v1=a1*s->ic1[bank]+a2*v3;
    float v2=s->ic2[bank]+a2*s->ic1[bank]+a3*v3;
    s->ic1[bank]=2.0f*v1-s->ic1[bank];s->ic2[bank]=2.0f*v2-s->ic2[bank];
    *bp=v1;*lp=v2;*hp=input-k*v1-v2;
}
static float oracle_filter8_run(oracle_filter8_state_t *s,float input,float cutoff,float resonance,int mode,float drive){
    int m=mode<0?0:mode>7?7:mode;
    int cq=(int)lrintf(clamp01(cutoff)*4095.0f),rq=(int)lrintf(clamp01(resonance)*1023.0f);
    if(!s->cache_valid||cq!=s->cutoff_q||rq!=s->resonance_q||m!=s->mode_q){
        float hz=20.0f*powf(1000.0f,(float)cq/4095.0f);
        s->g=tanf(3.14159265358979323846f*fminf(19000.0f,hz)/(float)SAMPLE_RATE);
        s->k=2.0f-1.95f*((float)rq/1023.0f);
        float ratio=m==5?1.05f:m==6?2.2f:4.0f;
        s->gh=tanf(3.14159265358979323846f*fminf(19000.0f,hz*ratio)/(float)SAMPLE_RATE);
        s->cutoff_q=cq;s->resonance_q=rq;s->mode_q=m;s->cache_valid=1;
    }
    float g=s->g,k=s->k;
    if(drive>.001f){float gain=1.0f+clamp01(drive)*3.5f;input=(input*gain)/(1.0f+fabsf(input*gain));}
    float lp,bp,hp,lp24,hp_hi,unused_bp,unused_hp,unused_lp;
    oracle_svf(s,0,input,g,k,&lp,&bp,&hp);
    oracle_svf(s,1,lp,g,k,&lp24,&unused_bp,&unused_hp);
    if(m<4){switch(m){case 1:return bp;case 2:return hp;case 3:return hp+lp;default:return lp;}}
    if(m==4)return lp24;
    float gh=s->gh;
    if(m==5){ /* 2045 low-pass followed by GEN high-pass */
        float bp_plus,bp_unused,hp_plus;oracle_svf(s,2,lp24,gh,k,&bp_unused,&bp_plus,&hp_plus);
        return hp_plus;
    }
    oracle_svf(s,2,input,gh,k,&unused_lp,&unused_bp,&hp_hi);
    return .5f*(lp24+hp_hi);
}
/* Per-pad low/high shelving EQ, soft saturation and peak compression. */
static float drum_pad_process(aftertime_state_t *s,drum_voice_t *d,int pad,float x){
    const float *q=s->pad_fx[pad];
    d->eq_low+=.035f*(x-d->eq_low);
    float y=x+d->eq_low*(q[0]-.5f)*1.6f+(x-d->eq_low)*(q[1]-.5f)*1.6f;
    float cutoff=s->pad_filter[pad][0],resonance=s->pad_filter[pad][1],mode=s->pad_filter[pad][2];
    if(d->pad_lfo_target==1)cutoff=clamp01(cutoff+d->pad_lfo_value*.85f);
    if(s->seq_running){
        int step=s->drum_step;
        for(int i=0;i<3;i++)if(s->pad_filter_mask[step][pad]&(1u<<i)){
            if(i==0)cutoff=s->pad_filter_lock[step][pad][i];
            else if(i==1)resonance=s->pad_filter_lock[step][pad][i];
            else mode=s->pad_filter_lock[step][pad][i];
        }
    }
    d->filter_cut_cached=cutoff;d->filter_res_cached=resonance;
    y=oracle_filter8_run(&d->filter8,y,cutoff,resonance,(int)lrintf(clamp01(mode)*7.0f),0.0f);
    float drive=1+q[2]*4;
    y=y*drive/(1+fabsf(y*drive)*q[2]);
    float peak=fabsf(y);
    d->comp_env+=(peak>d->comp_env?.04f:.0015f)*(peak-d->comp_env);
    float threshold=1-.78f*q[3];
    if(d->comp_env>threshold)y*=threshold/(threshold+(d->comp_env-threshold)*(q[3]*.85f));
    return y;
}
static float drum_fold_sample(const aftertime_state_t *s,const drum_voice_t *d,int pad,float x){
    float f[4];for(int j=0;j<4;j++)f[j]=(s->seq_running&&(s->fold_mask[s->drum_step][pad]&(1u<<j)))?
        s->fold_lock[s->drum_step][pad][j]:s->drum_fold[pad][j];
    if(f[2]<.0001f)return x;
    float drive=clamp01(f[0]+(f[3]-.5f)*(d->strike_velocity-.5f)*2.0f);
    float gain=1.0f+drive*7.0f,bias=(f[1]-.5f)*1.25f;
    float wet=fold_triangle(x*gain+bias)-fold_triangle(bias);
    return x+(wet-x)*f[2];
}
static void core_render_block(void *instance, int16_t *output, int frames) {
    aftertime_state_t *s = instance;
    if (!s || !output || frames <= 0) return;
    float left[MOVEFORGE_BLOCK_FRAMES], right[MOVEFORGE_BLOCK_FRAMES];
    if (frames > MOVEFORGE_BLOCK_FRAMES) frames = MOVEFORGE_BLOCK_FRAMES;
    s->sample_clock+=(uint32_t)frames;
    for (int n = 0; n < frames; ++n) {
        float mod[25];memcpy(mod,s->side_mod,sizeof(mod));
        for(int i=0;i<2;i++){
            lfo_t *base=&s->lfo[i], effective=*base;
            int o=i*5;
            if(s->lfo_active[o]>=0)effective.rate=clamp01(s->lfo_active[o]);
            if(s->lfo_active[o+1]>=0)effective.depth=clamp01(s->lfo_active[o+1]);
            if(s->lfo_active[o+2]>=0)effective.target=(int)s->lfo_active[o+2]%25;
            if(s->lfo_active[o+3]>=0)effective.shape=(int)s->lfo_active[o+3]%4;
            if(s->lfo_active[o+4]>=0)effective.sync=(int)s->lfo_active[o+4]%2;
            lfo_t *l=&effective;
            if(l->depth<=0.0f){base->value=0.0f;continue;}
            static const float beats[6]={.25f,.5f,1.0f,2.0f,4.0f,8.0f};
            const float rate=l->sync?(s->tempo/60.0f)/beats[(int)(l->rate*5.999f)]:.05f+l->rate*11.95f;
            const float p=l->phase/MOVEFORGE_TWO_PI;
            const float raw=l->shape==1?1.0f-4.0f*fabsf(p-.5f):l->shape==2?2.0f*p-1.0f:l->shape==3?(p<.5f?1.0f:-1.0f):sinf(l->phase);
            l->value=raw*l->depth*.5f;if(l->target)mod[l->target]+=l->value;
            if(l->target==12){mod[1]+=l->value;mod[6]+=l->value;}
            if(l->target==13){mod[2]+=l->value;mod[7]+=l->value;}
            if(l->target==14){mod[8]+=l->value;mod[9]+=l->value;}
            l->phase+=MOVEFORGE_TWO_PI*rate/SAMPLE_RATE;if(l->phase>=MOVEFORGE_TWO_PI)l->phase-=MOVEFORGE_TWO_PI;
            base->phase=l->phase;base->value=l->value;
        }
        if(s->seq_running)tick_trigs(s);
        if(s->clock_samples<SAMPLE_RATE)s->clock_samples++;
        if(s->seq_clocked&&s->clock_samples>SAMPLE_RATE/2)s->seq_clocked=0;
        if(s->seq_running){
          ++s->seq_samples;
          if(!s->seq_clocked&&s->seq_samples>=step_duration(s,s->seq_step))advance_patterns(s);
        }
        if(s->arp_mode&&s->engine_mode!=0){
          static const float rates[5]={1,.5f,.25f,.125f,.0625f};
          unsigned period=(unsigned)(SAMPLE_RATE*60.0f/s->tempo*rates[s->arp_rate]);
          if(s->arp_clock==0){
            int pads[DRUM_PADS],count=0;for(int j=0;j<DRUM_PADS;j++)if(s->drum_held[j])pads[count++]=j;
            if(count){unsigned index=s->arp_index++;
              int k=arp_pick(s->arp_mode,index,count,NULL);
              int pad=pads[k];trigger_drum(s,pad,s->drum_velocity[pad]/127.0f);
            }
          }
          if(++s->arp_clock>=period)s->arp_clock=0;
        }
        if(s->arp_mode&&s->engine_mode==0){
          static const float rates[5]={1,.5f,.25f,.125f,.0625f};
          unsigned period=(unsigned)(SAMPLE_RATE*60.0f/s->tempo*rates[s->arp_rate]);
          if(s->arp_clock==0){
            if(s->arp_last>=0)for(int j=0;j<VOICE_COUNT;j++)if(s->voices[j].note==s->arp_last)s->voices[j].released=1;
            int notes[128],count=0;for(int j=0;j<128;j++)if(s->arp_held[j])notes[count++]=j;
            s->arp_last=-1;
            if(count){unsigned index=s->arp_index++;
              int octave=0,k=arp_pick(s->arp_mode,index,count,&octave);
              int note=notes[k]+octave;if(note<0)note=0;if(note>127)note=127;
              note_on(s,note,(s->full_velocity?127:s->arp_velocity[notes[k]])/127.0f,0);s->arp_last=note;
            }
          }
          if(++s->arp_clock>=period)s->arp_clock=0;
        }
        float mix_l = 0.0f, mix_r = 0.0f, filter_env=0.0f;
        int active = 0;
        int scope_voice = 0;
        if ((n & 7) == 0) {
            const int point = n >> 3;
            for (int v = 0; v < SCOPE_VOICES; ++v) s->scope[v][point] = 0.0f;
        }
        for (int i = 0; i < VOICE_COUNT; ++i) {
            voice_t *v = &s->voices[i];
            if (!v->active) continue;
            if(v->gate_samples&&--v->gate_samples==0)v->released=1;
            active++;
            const float attack_value=s->locked[1]>=0?s->locked[1]:s->attack;
            const float decay_value=s->locked[2]>=0?s->locked[2]:s->decay;
            const float sustain_value=s->locked[3]>=0?s->locked[3]:s->sustain;
            const float release_value=s->locked[4]>=0?s->locked[4]:s->release;
            const float attack_rate=1.0f/(SAMPLE_RATE*(0.004f+attack_value*1.2f));
            const float release_rate=1.0f/(SAMPLE_RATE*(0.06f+release_value*4.0f));
            if(v->released) v->env=fmaxf(0.0f,v->env-release_rate);
            else if(v->env_stage==0){v->env=fminf(1.0f,v->env+attack_rate);if(v->env>=1.0f)v->env_stage=1;}
            else if(v->env_stage==1){v->env=fmaxf(sustain_value,v->env-1.0f/(SAMPLE_RATE*(0.04f+decay_value*2.0f)));if(v->env<=sustain_value)v->env_stage=2;}
            else v->env=sustain_value;
            if (v->env <= 0.0001f && v->released) { v->active = 0; continue; }
            const float hz = v->hz;
            const float vib= s->locked[8]>=0?s->locked[8]:s->vibrato;
            const float fifthmix=s->locked[9]>=0?s->locked[9]:s->fifth;
            const float sub=s->locked[18]>=0?s->locked[18]:s->sub;
            const float drive=clamp01((s->locked[19]>=0?s->locked[19]:s->drive)+mod[4]);
            const float fm_depth=clamp01((s->locked[20]>=0?s->locked[20]:s->fm_depth)+mod[2]);
            const float fm_ratio=s->locked[21]>=0?s->locked[21]:s->fm_ratio;
            const float pulse_width=clamp01((s->locked[22]>=0?s->locked[22]:s->pulse_width)+mod[3]);
            const float noise=s->locked[23]>=0?s->locked[23]:s->noise;
            const float vibrato = 1.0f + vib * 0.012f * sinf(v->lfo_phase);
            const int shape=s->locked[7]>=0?(int)(s->locked[7]*3.999f):s->waveform;
            const float wave_phase=v->phase+(fm_depth>0?sinf(v->phase_mod)*fm_depth*2.4f:0);
            const float tm=clamp01((s->locked[47]>=0?s->locked[47]:s->extra[16])+mod[18]);
            const float spectral_mix=clamp01(spectral_control(&s->spectral,s->seq_step,s->seq_running,0)+mod[15]);
            float fundamental=oscillator(wave_phase,shape,pulse_width);
            if(tm>0.0001f||spectral_mix>0.0001f){
                if((v->orbit_tick++&31u)==0){
                    const float tx=clamp01((s->locked[48]>=0?s->locked[48]:s->extra[17])+mod[16]+mod[22]);
                    const float ty=clamp01((s->locked[49]>=0?s->locked[49]:s->extra[18])+mod[17]+mod[22]);
                    const float depth=clamp01((s->locked[50]>=0?s->locked[50]:s->extra[19])+mod[19]);
                    const float rate=s->locked[51]>=0?s->locked[51]:s->extra[20];
                    const float path=s->locked[52]>=0?s->locked[52]:s->extra[21];
                    int mode=(int)(path*3.999f);float q=v->orbit_phase;
                    float ox=sinf(q),oy=cosf(q);
                    if(mode==1)oy=sinf(q*2.0f);
                    if(mode==2){ox=sinf(q);oy=ox;}
                    if(mode==3){ox=sinf(q*1.71f);oy=cosf(q*2.13f);}
                    v->orbit_x=ox*depth*.5f;v->orbit_y=oy*depth*.5f;
                    v->table_x=clamp01(tx+ox*depth*.5f);v->table_y=clamp01(ty+oy*depth*.5f);
                    static const float orbit_beats[6]={.25f,.5f,1.0f,2.0f,4.0f,8.0f};
                    float orbit_hz=s->orbit_sync?(s->tempo/60.0f)/orbit_beats[(int)(clamp01(rate)*5.999f)]:.03f+rate*7.97f;
                    v->orbit_phase+=MOVEFORGE_TWO_PI*orbit_hz*32.0f/SAMPLE_RATE;
                    if(v->orbit_phase>=MOVEFORGE_TWO_PI)v->orbit_phase-=MOVEFORGE_TWO_PI;
                }
                if(tm>0.0001f)fundamental=fundamental*(1.0f-tm)+table_osc(wave_phase,hz,v->table_x,v->table_y,mod[24])*tm;
            }
            if(spectral_mix>0.0001f){
                float additive=spectral_voice(v,&s->spectral,hz*vibrato,s->seq_step,s->seq_running,v->orbit_x,v->orbit_y);
                fundamental=fundamental*(1.0f-spectral_mix)+additive*spectral_mix;
            }
            /* A just perfect fifth adds a playable second oscillator layer. */
            const float fifth = fifthmix>0?oscillator(v->phase_fifth, shape, pulse_width):0;
            const float subosc = sub>0?oscillator(v->phase_sub, shape, pulse_width):0;
            v->noise_state=v->noise_state*1664525u+1013904223u;
            const float white=((float)((v->noise_state>>8)&0xffffu)/32767.5f)-1.0f;
            float sample = (fundamental * (1.0f-fifthmix*0.45f-sub*0.42f-noise*0.2f)
                + fifth * fifthmix * 0.45f + subosc * sub * 0.42f + white * noise * 0.2f) * v->env;
            float ex[8];
            for(int e=0;e<8;e++)ex[e]=s->locked[31+e]>=0?s->locked[31+e]:s->extra[e];
            ex[2]=clamp01(ex[2]+mod[20]);ex[7]=clamp01(ex[7]+mod[21]);
            const int oscshape=(int)(ex[0]*3.0f+.5f);
            const int interval=(int)(ex[1]*4.0f+.5f);
            static const float ratios[5]={1.0f,1.4983071f,2.0f,2.9966142f,4.0f};
            if(ex[2]>0)sample=sample*(1.0f-ex[2]*.65f)+oscillator(v->phase_extra,oscshape,ex[3])*v->env*ex[2]*.65f;
            sample*=1.0f-ex[6]+ex[6]*v->velocity;
            filter_env=fmaxf(filter_env,v->filter_env);
            v->filter_env=fmaxf(0,v->filter_env-1.0f/(SAMPLE_RATE*(.025f+ex[5]*2.0f)));
            static const float chromatic_ratios[49]={0.250000000f,0.264865774f,0.280615512f,0.297301779f,0.314980262f,0.333709964f,0.353553391f,0.374576769f,0.396850263f,0.420448208f,0.445449359f,0.471937156f,0.500000000f,0.529731547f,0.561231024f,0.594603558f,0.629960525f,0.667419927f,0.707106781f,0.749153538f,0.793700526f,0.840896415f,0.890898718f,0.943874313f,1.000000000f,1.059463094f,1.122462048f,1.189207115f,1.259921050f,1.334839854f,1.414213562f,1.498307077f,1.587401052f,1.681792831f,1.781797436f,1.887748625f,2.000000000f,2.118926189f,2.244924097f,2.378414230f,2.519842100f,2.669679708f,2.828427125f,2.996614154f,3.174802104f,3.363585661f,3.563594873f,3.775497251f,4.000000000f};
            const int pitch=(int)fmaxf(-24.0f,fminf(24.0f,roundf(s->osc2_semitones)));
            float osc_ratio=ratios[interval]*chromatic_ratios[pitch+24];
            v->phase_extra+=MOVEFORGE_TWO_PI*hz*osc_ratio*vibrato/SAMPLE_RATE;
            if(v->phase_extra>=MOVEFORGE_TWO_PI)v->phase_extra=fmodf(v->phase_extra,MOVEFORGE_TWO_PI);
            sample *= 1.0f + drive * 3.5f;
            sample = sample / (1.0f + fabsf(sample) * drive * 3.5f);
            if ((n & 7) == 0 && scope_voice < SCOPE_VOICES) s->scope[scope_voice][n >> 3] = sample;
            scope_voice++;
            mix_l += sample * (0.7071068f+(v->pan_l-0.7071068f)*ex[7]);
            mix_r += sample * (0.7071068f+(v->pan_r-0.7071068f)*ex[7]);
            v->phase += MOVEFORGE_TWO_PI * hz * vibrato / SAMPLE_RATE;
            v->phase_fifth += MOVEFORGE_TWO_PI * hz * 1.5f * vibrato / SAMPLE_RATE;
            v->phase_sub += MOVEFORGE_TWO_PI * hz * 0.5f * vibrato / SAMPLE_RATE;
            v->phase_mod += MOVEFORGE_TWO_PI * hz * (0.25f+fm_ratio*7.75f) / SAMPLE_RATE;
            v->lfo_phase += MOVEFORGE_TWO_PI * 5.0f / SAMPLE_RATE;
            if (v->phase_fifth >= MOVEFORGE_TWO_PI) v->phase_fifth = fmodf(v->phase_fifth, MOVEFORGE_TWO_PI);
            if (v->phase_sub >= MOVEFORGE_TWO_PI) v->phase_sub = fmodf(v->phase_sub, MOVEFORGE_TWO_PI);
            if (v->phase_mod >= MOVEFORGE_TWO_PI) v->phase_mod = fmodf(v->phase_mod, MOVEFORGE_TWO_PI);
            if (v->lfo_phase >= MOVEFORGE_TWO_PI) v->lfo_phase -= MOVEFORGE_TWO_PI;
            if (v->phase >= MOVEFORGE_TWO_PI) v->phase = fmodf(v->phase, MOVEFORGE_TWO_PI);
        }
        const float norm = active > 1 ? 1.0f / sqrtf((float)active) : 1.0f;
        const float intensity=s->locked[10]>=0?s->locked[10]:s->intensity;
        const float master=clamp01((s->locked[0]>=0?s->locked[0]:s->level)+mod[0])*(0.18f+intensity*0.58f);
        const float filter_amount=s->locked[35]>=0?s->locked[35]:s->extra[4];
        const float cutoff=clamp01((s->locked[5]>=0?s->locked[5]:s->cutoff)+mod[1]+filter_env*filter_amount);
        const float resonance=clamp01((s->locked[6]>=0?s->locked[6]:s->resonance)+s->performance_resonance);
        const float filter_drive=clamp01((s->locked[19]>=0?s->locked[19]:s->drive)+mod[4]);
        s->filter_l=oracle_filter8_run(&s->synth_filter[0],mix_l,cutoff,resonance,s->filter_mode,filter_drive);
        s->filter_r=oracle_filter8_run(&s->synth_filter[1],mix_r,cutoff,resonance,s->filter_mode,filter_drive);
        float drum_l=0.0f,drum_r=0.0f;
        for(int drum=0;drum<DRUM_PADS;drum++) {
            drum_voice_t *d=&s->drums[drum];
            if(!d->active)continue;
            if(d->gate_samples>0&&--d->gate_samples==0){d->active=0;continue;}
            const float pad_lfo=pad_lfo_tick(s,d,drum);
            const float contour=pad_contour(s,drum,d);
            if(s->sample_data[drum]&&s->sample_length[drum]>1){
                int at=(int)d->sample_pos, count=s->sample_length[drum];
                if(at>=count-1){d->active=0;continue;}
                float frac=d->sample_pos-at;
                float v=s->sample_data[drum][at]*(1-frac)+s->sample_data[drum][at+1]*frac;
                float fade=fminf(1.0f,(float)(count-1-at)/256.0f);
                float pan=s->pad_extra[drum][3];
                v=drum_fold_sample(s,d,drum,v);
                v=drum_pad_process(s,d,drum,v);
                v*=d->envelope*contour*fade*s->pad_extra[drum][0]*1.333333f;
                if(d->pad_lfo_target==3)pan=clamp01(pan+pad_lfo*.45f);
                drum_l+=v*cosf(pan*1.5707963f);drum_r+=v*sinf(pan*1.5707963f);
                float sample_rate=d->sample_rate;
                if(d->pad_lfo_target==0)sample_rate*=exp2f(pad_lfo*2.0f/12.0f);
                d->sample_pos+=sample_rate;d->age+=1.0f/SAMPLE_RATE;continue;
            }
            d->noise_state=d->noise_state*1664525u+1013904223u;
            const float noise=((float)((d->noise_state>>8)&0xffffu)/32767.5f)-1.0f;
            const float env=d->envelope*contour;
            float hz=0.0f,sample=0.0f;
            const float drum_tune=clamp01((s->drum_locked[1]>=0?s->drum_locked[1]:s->drum_tune)+mod[5]);
            const float drum_body=s->drum_locked[2]>=0?s->drum_locked[2]:s->drum_body;
            const float drum_air=s->drum_locked[3]>=0?s->drum_locked[3]:s->drum_air;
            const float drum_decay=s->drum_locked[4]>=0?s->drum_locked[4]:s->drum_decay;
            const float drum_snap=s->drum_locked[5]>=0?s->drum_locked[5]:s->drum_snap;
            const float drum_noise=s->drum_locked[6]>=0?s->drum_locked[6]:s->drum_noise;
            float fields[PAD_FIELDS]={(float)s->drum_model[drum]/15.0f,s->drum_pitch[drum],s->drum_tail[drum],s->drum_color[drum],
                s->pad_extra[drum][0],s->pad_extra[drum][1],s->pad_extra[drum][2],s->pad_extra[drum][3]};
            if(drum<4){
                int vi=7+drum*4;
                for(int j=0;j<4;j++)if(s->drum_locked[vi+j]>=0)
                    fields[j]=j==0?s->drum_locked[vi+j]*3.0f/15.0f:s->drum_locked[vi+j];
            }
            for(int j=0;j<PAD_FIELDS;j++)if(s->seq_running&&(s->pad_mask[s->drum_step][drum]&(1u<<j)))fields[j]=s->pad_lock[s->drum_step][drum][j];
            const float pitch=fields[1],tail=fields[2];
            const float color=clamp01(fields[3]+(d->pad_lfo_target==2?pad_lfo*.5f:0.0f));
            const int machine=(int)(fields[0]*15.0f+.5f);
            const int family=machine/4,model=machine%4;
            const float sweep=fields[5]*2.0f;
            int variant=s->drum_ext.variant[drum];
            if(s->seq_running&&s->drum_ext.mask[s->drum_step][drum])variant=s->drum_ext.lock[s->drum_step][drum];
            /* Each family keeps its own excitation. Variants color the circuit
               without replacing the kick, snare, cymbal or percussion model. */
            float attack=1.0f/(1.0f+d->age*(55.0f+drum_snap*180.0f));
            float snap=1.0f/(1.0f+d->age*(180.0f+drum_snap*500.0f));
            float hiss=noise-d->noise_last;
            if(s->engine_mode==12){
                /* IMPACT LAB / MATTERWORKS: each pad is an object/material,
                   not a pitch copy. A short collision impulse excites six
                   damped modes; bounce timing shrinks like a falling object
                   settling, and water entries use a filtered splash bed. */
                static const float base_hz[16]={68,310,118,920,176,384,470,760,104,1380,248,92,680,290,54,430};
                static const float ratios[8][6]={
                    {1.00f,2.10f,3.20f,4.70f,6.30f,7.80f}, /* rubber */
                    {1.00f,1.49f,2.34f,3.72f,5.35f,7.11f}, /* dice */
                    {1.00f,1.41f,2.31f,2.87f,4.09f,5.63f}, /* metal */
                    {1.00f,1.414f,2.000f,2.720f,3.550f,4.680f}, /* glass */
                    {1.00f,2.756f,5.404f,8.933f,13.34f,18.64f}, /* wood */
                    {1.00f,1.593f,2.136f,2.296f,2.653f,3.155f}, /* ceramic */
                    {1.00f,1.390f,1.660f,2.000f,2.400f,2.830f}, /* sheet metal */
                    {1.00f,1.270f,1.880f,2.410f,3.070f,4.230f}  /* mixed debris */
                };
                static const unsigned char material[16]={0,1,2,3,4,5,6,2,7,3,5,4,3,7,0,7};
                static const unsigned char bounce_count[16]={6,7,5,6,4,3,4,7,5,8,3,2,1,5,3,9};
                static const float bounce_time[16]={.12f,.075f,.10f,.085f,.13f,.11f,.09f,.065f,.12f,.042f,.14f,.12f,.02f,.048f,.075f,.032f};
                static const float damping[16]={.18f,.32f,.66f,.82f,.30f,.48f,.59f,.72f,.48f,.78f,.62f,.36f,.44f,.28f,.18f,.20f};
                const float t=d->age,base=base_hz[machine]*(.91f+pitch*.18f);
                const int mat=material[machine];
                int event=0;
                if(d->foley_hit_count==0||t>=d->foley_next_hit){
                    if(d->foley_hit_count<bounce_count[machine]){
                        event=1;d->foley_hit_count++;
                        float interval=bounce_time[machine]*(.8f+sweep*.65f);
                        d->foley_next_hit=t+interval*powf(.70f,(float)(d->foley_hit_count-1));
                        d->foley_hit_env=1.0f;
                    }
                }
                d->foley_hit_env*=.996f;
                const float strike=event?(.35f+.45f*d->strike_velocity):0.0f;
                const float seconds=.035f+tail*(.18f+1.42f*damping[machine]);
                float modes=0.0f;
                for(int m=0;m<6;m++){
                    float ratio=ratios[mat][m];
                    ratio*=1.0f+color*.0025f*(float)(m*m);
                    float hz_mode=fminf(SAMPLE_RATE*.44f,base*ratio);
                    float omega=MOVEFORGE_TWO_PI*hz_mode/SAMPLE_RATE;
                    float decay=seconds/(1.0f+.42f*(float)m+.025f*(float)(m*m));
                    float radius=expf(-1.0f/(SAMPLE_RATE*fmaxf(.012f,decay)));
                    float r2=radius*radius;
                    float impulse=strike*(m==0?.64f:1.0f/(1.0f+.62f*(float)m));
                    float y=impulse+2.0f*radius*cosf(omega)*d->modal_y1[m]-r2*d->modal_y2[m];
                    d->modal_y2[m]=d->modal_y1[m];d->modal_y1[m]=y;
                    modes+=y/(1.0f+.30f*(float)m);
                }
                d->noise_lp+=.035f*(noise-d->noise_lp);
                const float brittle=(machine==7||machine==9||machine==15)?1.0f:0.0f;
                const float liquid=machine>=12?1.0f:0.0f;
                const float splash=(noise-d->noise_lp)*d->foley_hit_env*liquid*(.055f+.10f*fields[6]);
                const float grit=hiss*d->foley_hit_env*brittle*(.025f+.06f*fields[6]);
                const float body_gain=.54f+drum_body*.30f;
                sample=env*(modes*body_gain+splash+grit);
                hz=base;
            }else if(s->engine_mode==11){
                /* ORACLE RACK: a per-pad 16-machine voice bank. Each pad
                   owns its machine ID, pitch, decay, color, level, sweep,
                   noise and pan. The algorithms use short deterministic
                   exciters and restrained noise; no sample or firmware data
                   is required. This follows the pad/track organization of
                   Machinemodule while keeping the synthesis original. */
                const float t=d->age;
                const float bright=clamp01(.12f+color*.78f+drum_air*.10f);
                const float noise_amount=clamp01(fields[6])*clamp01(drum_noise);
                const float low_coef=.003f+.075f*bright*bright;
                d->noise_lp+=low_coef*(noise-d->noise_lp);
                const float band=d->noise_lp;
                const float high=noise-d->noise_lp;
                const float pulse=expf(-t*(430.0f+drum_snap*650.0f));
                const float vr=(float[]){.91f,1.0f,1.08f,1.16f}[variant&3];
                switch(machine){
                case 0: { /* SUB: fundamental pitch drop, almost no noise */
                    hz=(34.0f+pitch*38.0f+drum_tune*7.0f)+
                        (105.0f+165.0f*sweep)*attack*attack*attack;
                    sample=env*(sinf(d->phase)+.10f*sinf(d->phase*2.0f)*color)
                        +high*pulse*noise_amount*.018f;break;
                }
                case 1: { /* PUNCH: short fundamental with beater transient */
                    hz=(42.0f+pitch*42.0f+drum_tune*6.0f)+
                        (180.0f+150.0f*sweep)*attack*attack;
                    sample=env*(sinf(d->phase)*(.72f+.28f*env)+
                        .12f*color*sinf(d->phase*2.0f))*fminf(1.0f,env*1.45f)
                        +high*pulse*noise_amount*.055f;break;
                }
                case 2: { /* DRIVE: asymmetric soft-clipped kick body */
                    hz=(39.0f+pitch*48.0f)+120.0f*attack*attack*sweep;
                    float body=sinf(d->phase)+.16f*color*sinf(d->phase*2.0f);
                    body=body*(1.0f+drum_body*3.0f)/(1.0f+fabsf(body)*(1.0f+drum_body*2.0f));
                    sample=env*body*1.35f+high*pulse*noise_amount*.035f;break;
                }
                case 3: { /* METAL KICK: low body plus two stiff partials */
                    hz=(45.0f+pitch*52.0f)+95.0f*attack*attack*sweep;
                    sample=env*(.82f*sinf(d->phase)+.22f*color*sinf(d->phase*2.76f*vr)
                        +.10f*color*sinf(d->phase*4.13f*vr))+high*pulse*noise_amount*.045f;break;
                }
                case 4: { /* SHELL: membrane modes and a brief snare-wire bed */
                    hz=145.0f+pitch*135.0f+drum_body*35.0f;
                    const float shell=sinf(d->phase)+.34f*sinf(d->phase*1.47f*vr)
                        +.16f*color*sinf(d->phase*2.31f*vr);
                    sample=env*(shell*.52f+band*noise_amount*(.18f+.34f*pulse));break;
                }
                case 5: { /* FM SNARE: inharmonic FM with controlled wire */
                    hz=155.0f+pitch*190.0f+attack*38.0f*sweep;
                    const float index=(.35f+bright*2.4f)*attack;
                    const float shell=sinf(d->phase+index*sinf(d->phase*(2.71f*vr)));
                    sample=env*(shell*.48f+band*noise_amount*(.16f+.25f*pulse));break;
                }
                case 6: { /* CLAP: three short filtered bursts and a shell */
                    hz=205.0f+pitch*150.0f;
                    const float b1=t<.006f?1.0f:0.0f;
                    const float b2=t>.010f&&t<.016f?.72f:0.0f;
                    const float b3=t>.021f&&t<.028f?.48f:0.0f;
                    sample=env*(sinf(d->phase)*.18f+band*noise_amount*(b1+b2+b3));break;
                }
                case 7: { /* RIM: short high resonator with a dry transient */
                    hz=520.0f+pitch*650.0f+color*240.0f;
                    sample=env*(sinf(d->phase)+.28f*sinf(d->phase*2.13f*vr))*
                        (pulse*.42f+.58f)+high*pulse*noise_amount*.05f;break;
                }
                case 8: { /* CLOSED HAT: high-pass dust through inharmonic bars */
                    hz=440.0f+pitch*1200.0f;
                    const float bars=sinf(d->phase*1.0f)*sinf(d->phase*1.4142f*vr)
                        +.42f*sinf(d->phase*2.31f*vr)*sinf(d->phase*3.73f)
                        +.12f*sinf(d->phase*5.404f*vr)*pulse;
                    /* Give the short inharmonic metal body a clearer strike;
                       keep broadband dust quieter so it reads as a hat. */
                    sample=env*(bars*(.20f+.10f*pulse)+high*noise_amount*.10f)*(.55f+.45f*pulse);break;
                }
                case 9: { /* OPEN HAT: longer metallic modes with adjustable air */
                    hz=360.0f+pitch*1450.0f;
                    const float bars=sinf(d->phase*1.4142f*vr)*sinf(d->phase*2.31f)
                        +.34f*sinf(d->phase*3.73f)*sinf(d->phase*5.17f*vr);
                    sample=env*(bars*.22f+high*noise_amount*(.10f+drum_air*.16f));break;
                }
                case 10: { /* CYMBAL: six bright partials, low broadband mix */
                    hz=280.0f+pitch*1250.0f;
                    const float metal=sinf(d->phase*1.0f)+.52f*sinf(d->phase*1.593f*vr)
                        +.37f*sinf(d->phase*2.756f)+.24f*sinf(d->phase*4.13f*vr)
                        +.13f*sinf(d->phase*5.404f)+.08f*sinf(d->phase*8.933f*vr);
                    sample=env*(metal*.12f+high*noise_amount*(.12f+drum_air*.18f));break;
                }
                case 11: { /* SHAKER: tight high-passed grains, no pitched sweep */
                    hz=760.0f+pitch*600.0f;
                    const float gate=(fmodf(t*(24.0f+64.0f*sweep),1.0f)<.34f)?1.0f:.16f;
                    sample=env*(high*.26f+band*.08f)*noise_amount*gate
                        +sinf(d->phase)*env*.025f;break;
                }
                case 12: { /* TOM: damped skin modes, tuned for short body */
                    hz=72.0f+pitch*245.0f+drum_tune*18.0f;
                    sample=env*(sinf(d->phase)+.32f*sinf(d->phase*1.59f*vr)*attack
                        +.15f*sinf(d->phase*2.76f*vr)*attack)+high*pulse*noise_amount*.035f;break;
                }
                case 13: { /* WOOD: two dry, inharmonic block resonances */
                    hz=170.0f+pitch*510.0f;
                    const float block=sinf(d->phase)+.42f*sinf(d->phase*2.756f*vr)
                        +.16f*sinf(d->phase*5.404f);
                    sample=env*block*(pulse*.35f+.65f);break;
                }
                case 14: { /* BELL: glassy partials with independently dark tail */
                    hz=260.0f+pitch*820.0f;
                    const float bell=sinf(d->phase)+.48f*sinf(d->phase*1.4142f*vr)
                        +.27f*sinf(d->phase*2.71f)+.13f*sinf(d->phase*4.13f*vr);
                    sample=env*bell*(.28f+.42f*color);break;
                }
                default: { /* GLITCH: gated transient grains over a quiet body */
                    hz=95.0f+pitch*430.0f;
                    const float gate=fmodf(t*(35.0f+115.0f*sweep),1.0f)<.28f?1.0f:.08f;
                    const float steps=floorf((noise+1.0f)*4.0f)*.25f-.375f;
                    sample=env*(sinf(d->phase)*.22f+gate*(band*.18f+steps*.20f*noise_amount));break;
                }
                }
            }else if(s->engine_mode==9){
                /* Impact/noise: transient-forward voice with a restrained
                   resonant body. Noise is role-scaled instead of full-band
                   noise being added to every drum. */
                const float t=d->age,noise_amount=clamp01(fields[6])*drum_noise;
                const float vr=(float[]){.91f,1.0f,1.08f,1.16f}[variant&3];
                const float brightness=clamp01(color*.70f+drum_air*.30f);
                const float coef=.004f+.12f*brightness*brightness;
                d->noise_lp+=coef*(noise-d->noise_lp);
                const float band=noise-d->noise_lp;
                if(family==0){
                    hz=38.0f+pitch*42.0f+drum_tune*8.0f+150.0f*attack*attack*sweep;
                    sample=env*(sinf(d->phase)+.16f*color*sinf(d->phase*2.0f))+
                        band*snap*noise_amount*.11f;
                }else if(family==1){
                    hz=150.0f+pitch*190.0f+45.0f*attack*sweep;
                    const float burst=.35f+.65f*expf(-t*(45.0f+drum_snap*80.0f));
                    sample=env*(.45f*sinf(d->phase)+band*noise_amount*burst*.38f);
                }else if(family==2){
                    hz=420.0f+pitch*920.0f;
                    sample=env*(.14f*sinf(d->phase)*sinf(d->phase*1.4142f)+
                        band*noise_amount*(.22f+brightness*.16f));
                }else{
                    hz=115.0f+pitch*360.0f;
                    sample=env*(.72f*sinf(d->phase)+.22f*sinf(d->phase*2.31f*vr)+
                        band*noise_amount*.10f);
                }
            }else if(s->engine_mode==10){
                /* PHYSICAL MODEL: six lightly damped resonators driven by a
                   short membrane / mallet strike. Inharmonic mode ratios and
                   separate decay rates model skins, bars, plates and hollow
                   bodies. The material control bends the upper modes, while
                   the tail control changes resonant damping. This uses six
                   two-state resonators per active voice and no sample data. */
                static const float modal_ratio[4][6]={
                    {1.000f,1.593f,2.136f,2.296f,2.653f,3.155f}, /* membrane */
                    {1.000f,1.414f,2.000f,2.449f,3.000f,3.464f}, /* stretched skin */
                    {1.000f,1.390f,1.660f,2.000f,2.400f,2.830f}, /* plate */
                    {1.000f,2.756f,5.404f,8.933f,13.340f,18.640f} /* bar */
                };
                static const float mode_weight[6]={1.00f,.46f,.32f,.23f,.16f,.11f};
                const float t=d->age;
                const int material=(model+variant)%4;
                const float base=family==0?39.0f+pitch*96.0f:
                    family==1?118.0f+pitch*270.0f:
                    family==2?360.0f+pitch*1720.0f:72.0f+pitch*580.0f;
                const float stiffness=.58f+color*1.10f;
                const float strike=(t<.5f/SAMPLE_RATE)?(.40f+.32f*d->strike_velocity):0.0f;
                const float noise_amount=clamp01(fields[6])*drum_noise;
                const float burst_time=family==2?.011f:family==1?.018f:.006f;
                const float burst=expf(-t*(4.0f+1.0f/(burst_time+.001f)));
                const float impact_noise=hiss*noise_amount*burst*(family==1?.14f:family==2?.055f:.025f);
                float modes=0.0f;
                for(int m=0;m<6;m++){
                    const float order=(float)(m+1);
                    float ratio=modal_ratio[material][m];
                    ratio*=1.0f+stiffness*.0035f*(order-1.0f)*(order-1.0f);
                    const float hz=fminf(SAMPLE_RATE*.455f,base*ratio);
                    const float omega=MOVEFORGE_TWO_PI*hz/SAMPLE_RATE;
                    const float seconds=(family==2?.035f+tail*.40f:
                        family==1?.075f+tail*.82f:.10f+tail*1.18f)
                        /(1.0f+.26f*(float)m+.035f*color*(float)(m*m));
                    const float radius=expf(-1.0f/(SAMPLE_RATE*fmaxf(.008f,seconds)));
                    const float r2=radius*radius;
                    const float input=strike*(.30f+.22f*drum_body)*mode_weight[m]
                        +impact_noise*(.35f+.65f*color)/(1.0f+.45f*(float)m);
                    const float y=input+(2.0f*radius*cosf(omega))*d->modal_y1[m]
                        -r2*d->modal_y2[m];
                    d->modal_y2[m]=d->modal_y1[m];d->modal_y1[m]=y;
                    modes+=y*mode_weight[m];
                }
                const float click=noise*snap*drum_snap*fields[5]*
                    expf(-t*(family==2?950.0f:520.0f))*.018f;
                sample=env*(modes*(.86f+.42f*drum_body)+click)+impact_noise*.25f;
            }else if(s->engine_mode>=4){
                /* Independent exciters. Each shares the pad's pitch, decay,
                   color and sweep controls while retaining its own response. */
                const float base=family==0?32+pitch*62:family==1?95+pitch*260:
                    family==2?420+pitch*1650:70+pitch*420;
                const float t=d->age, bright=.08f+.88f*color;
                switch(s->engine_mode){
                case 4: { /* filtered noise / clap bursts */
                    hz=base;
                    float coef=.008f+.43f*bright*bright;
                    d->noise_lp+=coef*(noise-d->noise_lp);
                    float band=noise-d->noise_lp;
                    float gate=1.0f;
                    if(family==1||family==3){
                        float cycle=t*(32+95*sweep);
                        gate=(cycle<3&&cycle-floorf(cycle)<.38f)?1.0f:.25f+.75f*fminf(1,t*35);
                    }
                    sample=env*(band*(.45f+drum_noise)+d->noise_lp*(1-bright)*1.5f)*gate;
                    sample+=sinf(d->phase)*attack*env*(family==0?.5f:.10f);
                    break;
                }
                case 5: { /* FM membrane: decaying modulation index */
                    hz=base*(1+attack*attack*sweep*(family==0?3.2f:.85f));
                    float ratio=(float[]){1.0f,1.47f,2.71f,3.98f}[(model+variant)%4];
                    float index=bright*(1+8*attack);
                    sample=env*sinf(d->phase+index*sinf(d->phase*ratio))*1.05f
                        +hiss*snap*drum_noise*.25f;
                    break;
                }
                case 6: { /* ring-modulated metal bars */
                    hz=(180+pitch*1050)*(1+.09f*(model+variant));
                    float q=(float[]){1.414f,1.618f,2.31f,2.76f}[(model+variant)%4];
                    float bar=sinf(d->phase)*sinf(d->phase*q);
                    bar+=.5f*bright*sinf(d->phase*3.17f)*sinf(d->phase*4.71f);
                    sample=env*(bar*1.35f+hiss*drum_noise*.18f)+hiss*snap*.12f;
                    break;
                }
                case 7: { /* sample-and-hold noise grains */
                    hz=base;
                    float rate=18+720*sweep*sweep;
                    if(d->age==0)d->grain_value=noise;
                    d->grain_phase+=rate/SAMPLE_RATE;
                    if(d->grain_phase>=1){d->grain_phase-=1;d->grain_value=noise;}
                    float window=1-fabsf(2*d->grain_phase-1);
                    float grain=d->grain_value*window;
                    sample=env*(grain*(1.4f+2*bright)+noise*bright*.18f)
                        +env*.25f*sinf(d->phase+grain*color*4);
                    break;
                }
                default: { /* pulse train / gated oscillator */
                    hz=base*(1+attack*sweep*(family==0?2.5f:.5f));
                    float cycle=t*(12+140*sweep);
                    float gate=cycle<2+model?((cycle-floorf(cycle))<(.12f+.65f*bright)?1.0f:.08f):1.0f;
                    float ph=d->phase/MOVEFORGE_TWO_PI;
                    float pulse=(ph-floorf(ph))<(.1f+.8f*bright)?1.0f:-1.0f;
                    sample=env*gate*(pulse*.58f+sinf(d->phase)*.42f)+hiss*snap*drum_noise*.18f;
                    break;
                }}
            } else if(s->engine_mode==3){
                /* Wavetable percussion: a swept fundamental, two scanning
                   AKWF frames, and an independently decaying noise strike. */
                const int scan_mode=s->drum_waves[drum][2]<8?s->drum_waves[drum][2]:(model+variant)%8;
                hz=family==0?30+pitch*60:family==1?135+pitch*210:
                   family==2?380+pitch*1250:70+pitch*210;
                hz*=1+attack*attack*sweep*(family==0?2.1f:family==1?.65f:.18f);
                int level=6;
                while(level>0&&(float)(1<<level)>SAMPLE_RATE*.45f/fmaxf(1,hz*2))level--;
                float t=d->age*(2+18*sweep),scan;
                switch(scan_mode){
                case 0:scan=expf(-t*4);break;
                case 1:scan=fmaxf(0,1-t*2);break;
                case 2:scan=.5f+.5f*sinf(t*6.2831853f);break;
                case 3:scan=t-floorf(t);break;
                case 4:scan=1-(t-floorf(t));break;
                case 5:scan=1-fabsf(2*(t-floorf(t))-1);break;
                case 6:scan=floorf((t-floorf(t))*4)/3;break;
                default:scan=expf(-t*2);break;
                }
                float pos=clamp01(color*.55f+scan*.45f)*7;
                int a=(int)pos,b=a<7?a+1:7;
                int start=s->drum_waves[drum][0]<32?s->drum_waves[drum][0]:((model+family)%4);
                /* Scan through eight frames in the selected waveform family. */
                int row=start/4,col=start%4;
                int w1=((row+a)%8)*4+col;
                int wnext=((row+b)%8)*4+col;
                int w2=s->drum_waves[drum][1]<32?s->drum_waves[drum][1]:(model*5+variant*3+family*7)%32;
                float one=table_read(level,w1,d->phase)*(1-(pos-a))+table_read(level,wnext,d->phase)*(pos-a);
                float two=table_read(level,w2,d->phase*(1+.25f*(model%3)));
                float body=family==0?sinf(d->phase)*(.45f+drum_body*.4f):0;
                float strike=family==0?.16f:family==1?.85f:family==2?.65f:.35f;
                sample=env*(one*.65f+two*.35f+body)+hiss*snap*strike*drum_noise*1.5f;
            } else if(s->engine_mode==2){
                /* Modal bank: struck resonances decay at different rates. */
                static const float ratios[4][5]={{1,1.47f,2.11f,3.78f,5.43f},
                    {1,1.34f,1.91f,2.63f,4.16f},{1,1.414f,2.71f,4.13f,6.19f},
                    {1,1.59f,2.32f,3.87f,5.23f}};
                hz=family==0?35+pitch*75:family==1?150+pitch*230:
                   family==2?420+pitch*1150:75+pitch*190;
                hz*=1+attack*attack*sweep*(family==0?1.7f:.22f);
                float modes=0, brightness=.12f+color*.88f;
                for(int m=0;m<5;m++){
                    float loss=1.0f/(1.0f+d->age*(1+m*2)*(2.0f+12.0f*(1-tail)));
                    float weight=m==0?1.0f:brightness/(float)(m+1);
                    modes+=sinf(d->phase*ratios[(model+variant+family)%4][m])*weight*loss;
                }
                sample=modes*env*.72f+hiss*snap*env*(.05f+drum_noise*.3f);
            } else if(family==0){
                /* Sixteen kick circuits. Model and exciter select the circuit;
                   pitch, tail, color and sweep remain independently editable. */
                const int circuit=model+4*variant;
                const float base=28.0f+pitch*58.0f+drum_tune*12.0f;
                const float t=d->age, c=0.2f+color*.8f;
                float body=0,click=0,amplitude=env;
                switch(circuit){
                case 0: /* sub drop */
                    hz=base+165.0f*attack*attack*sweep;
                    body=sinf(d->phase);click=hiss*snap*.12f;break;
                case 1: /* short punch */
                    hz=base+240.0f/(1.0f+t*230.0f)*sweep;
                    body=sinf(d->phase)*(.6f+.4f*env);amplitude=env*env;
                    click=hiss*snap*.42f;break;
                case 2: /* driven boom */
                    hz=base*.82f+95.0f*attack*sweep;
                    body=sinf(d->phase)*(2.5f+6*c);
                    body=body/(1.0f+fabsf(body))*1.35f;click=hiss*snap*.12f;break;
                case 3: /* membrane */
                    hz=base*1.12f+115.0f*attack*attack*sweep;
                    body=sinf(d->phase)+.50f*c*attack*sinf(d->phase*1.59f)
                       +.24f*c*attack*sinf(d->phase*2.31f);
                    click=hiss*snap*.18f;break;
                case 4: /* FM knock */
                    hz=base+65.0f*attack*sweep;
                    body=sinf(d->phase+2.8f*c*attack*sinf(d->phase*1.99f));break;
                case 5: /* soft sine 808 */
                    hz=base*.85f+70.0f*attack*attack*attack*sweep;
                    body=sinf(d->phase)+.08f*c*sinf(d->phase*2);
                    amplitude=env*(.7f+.3f*env);click=hiss*snap*.035f;break;
                case 6: /* tight beater */
                    hz=base*1.25f+310.0f*attack*attack*attack*sweep;
                    body=sinf(d->phase)+.65f*c*attack*sinf(d->phase*3);
                    amplitude=env*env;click=hiss*snap*.65f;break;
                case 7: /* deep sweep */
                    hz=base*.72f+380.0f*attack*attack*sweep;
                    body=sinf(d->phase)+.22f*c*sinf(d->phase*.5f);
                    click=hiss*snap*.06f;break;
                case 8: /* hard clip */
                    hz=base+140.0f*attack*sweep;
                    body=sinf(d->phase)*8.0f;
                    body=body/(1.0f+fabsf(body))*1.3f;click=hiss*snap*.3f;break;
                case 9: /* tom kick */
                    hz=base*1.7f+85.0f*attack*sweep;
                    body=sinf(d->phase)+.4f*c*sinf(d->phase*1.47f)*attack;
                    amplitude=env*env;click=hiss*snap*.13f;break;
                case 10: /* metal thud */
                    hz=base+105.0f*attack*attack*sweep;
                    body=sinf(d->phase)+c*attack*(.5f*sinf(d->phase*2.76f)
                       +.4f*sinf(d->phase*4.13f));
                    click=hiss*snap*.2f;break;
                case 11: /* broken speaker */
                    hz=base*.94f+180.0f*attack*attack*sweep;
                    body=sinf(d->phase)+.38f*sinf(d->phase*3)+.19f*sinf(d->phase*5);
                    amplitude=env*env;click=hiss*snap*.45f;break;
                case 12: /* laser kick */
                    hz=base+510.0f*attack*attack*attack*sweep;
                    body=sinf(d->phase+2.8f*c*attack*sinf(d->phase*2.0f));
                    click=hiss*snap*.1f;break;
                case 13: /* double beater */
                    hz=base+125.0f*attack*sweep;
                    body=sinf(d->phase);
                    click=hiss*(snap*.25f+(t>.018f&&t<.035f?.45f*(1-(t-.018f)/.017f):0));
                    break;
                case 14: /* sub pulse */
                    hz=base*.68f+90.0f*attack*attack*sweep;
                    body=sinf(d->phase)+.36f*c*sinf(d->phase*2);
                    amplitude=env*(.4f+.6f*env);click=hiss*snap*.08f;break;
                default: /* noisy industrial */
                    hz=base*1.15f+210.0f*attack*sweep;
                    body=sinf(d->phase+3*c*attack*sinf(d->phase*1.41f));
                    click=hiss*snap*.8f;amplitude=env*env;break;
                }
                sample=body*amplitude*1.15f+click;
            } else if(family==1){
                const int circuit=model+4*variant;
                const float base=80.0f+pitch*250.0f+drum_body*40.0f;
                float shell=0,wire=0,burst=1;
                hz=base+attack*sweep*45.0f;
                switch(circuit){
                case 0: shell=sinf(d->phase)*attack*.7f;wire=.75f;break;
                case 1: shell=sinf(d->phase+2*color*attack*sinf(d->phase*1.47f))*.7f;wire=.45f;break;
                case 2: shell=sinf(d->phase*2)*snap*.3f;burst=fmodf(d->age,.012f)<.004f?1:.18f;wire=1.0f;break;
                case 3: shell=(sinf(d->phase)+.6f*color*sinf(d->phase*1.62f))*attack*.5f;wire=.55f;break;
                case 4: shell=sinf(d->phase+4*color*attack*sinf(d->phase*2.71f))*attack;wire=.2f;break;
                case 5: shell=sinf(d->phase*1.34f)*snap*.7f;wire=.28f;break;
                case 6: shell=sinf(d->phase)*attack*.35f;burst=fmodf(d->age,.018f)<.007f?1:.4f;wire=1.2f;break;
                case 7: shell=(sinf(d->phase)+sinf(d->phase*2.11f))*.4f*attack;wire=.6f;break;
                case 8: shell=sinf(d->phase)*5*attack;shell=shell/(1+fabsf(shell));wire=.38f;break;
                case 9: hz=base*.65f+attack*110*sweep;shell=sinf(d->phase)*attack*.8f;wire=.6f;break;
                case 10: shell=(sinf(d->phase*2.76f)+sinf(d->phase*4.13f))*.4f*attack;wire=.5f;break;
                case 11: shell=sinf(d->phase+color*7*sinf(d->phase*1.99f)*attack);wire=.3f;break;
                case 12: shell=sinf(d->phase)*snap;burst=fmodf(d->age,.009f)<.003f?1:.1f;wire=.9f;break;
                case 13: shell=sinf(d->phase*3)*attack*.3f;wire=1.4f;break;
                case 14: hz=base+320*attack*attack*sweep;shell=sinf(d->phase)*attack*.7f;wire=.3f;break;
                default: shell=sinf(d->phase+5*color*sinf(d->phase*1.41f))*snap;burst=fmodf(d->age,.024f)<.012f?1:.2f;wire=.8f;break;
                }
                sample=env*(shell+ hiss*burst*wire*clamp01(fields[6])*drum_noise)+noise*snap*drum_snap*clamp01(fields[6])*.22f;
            } else if(family==2){
                const int circuit=model+4*variant;
                static const float ratios[4][4]={{1,1.342f,1.593f,2.137f},{1,1.414f,2.31f,3.77f},{1,1.13f,1.73f,2.92f},{1,1.618f,2.43f,4.21f}};
                const float *q=ratios[circuit%4];
                hz=(350+pitch*1700+drum_air*850)*(1+.11f*(circuit/4));
                float metal=sinf(d->phase*q[0])*sinf(d->phase*q[1])
                          +.55f*sinf(d->phase*q[2])*sinf(d->phase*q[3]);
                float grit=(circuit&4)?(.55f+.45f*sinf(d->age*(800+color*1800))):1;
                float gate=(circuit&8)?(.3f+.7f*powf(fabsf(sinf(d->age*(90+color*190))),4)):1;
                float metallic=(circuit%3==0?.18f:circuit%3==1?.65f:1.15f);
                sample=env*gate*(metal*metallic*(.3f+color*.45f)+hiss*(.25f+drum_noise*.65f)*grit);
            } else {
                const int circuit=model+4*variant;
                static const float ratios[4][3]={{1,1.59f,2.76f},{1,2,3},{1,1.414f,3.87f},{1,2.71f,4.13f}};
                const float *q=ratios[circuit%4];
                hz=(55+pitch*240)*(1+attack*sweep*(.12f+(circuit/4)*.27f));
                float body=sinf(d->phase*q[0])*.65f+
                    sinf(d->phase*q[1])*color*attack*.5f+
                    sinf(d->phase*q[2])*color*attack*.35f;
                if(circuit&4)body=sinf(d->phase+color*4*attack*sinf(d->phase*q[1]));
                if(circuit&8)body*=.5f+.5f*sinf(d->age*(75+pitch*220));
                sample=body*env+hiss*snap*(.08f+drum_noise*((circuit&8)?.75f:.25f));
            }
            /* Dual wavetable excitation on the upper half of each circuit bank.
               Color selects a frame, sweep controls scan speed. */
            const int circuit=model+4*variant;
            if(s->engine_mode!=3 && ((s->engine_mode<4 && (circuit>=8 || s->engine_mode==2)) ||
                s->drum_waves[drum][0]<32 || s->drum_waves[drum][1]<32)){
                int level=6;float harmonics=(SAMPLE_RATE*.45f)/fmaxf(1.0f,hz);
                while(level>0&&(float)(1<<level)>harmonics)level--;
                float speed=2.0f+18.0f*sweep;
                float t=d->age*speed, scan;
                int scan_mode=s->drum_waves[drum][2]<8?s->drum_waves[drum][2]:circuit%8;
                switch(scan_mode){
                case 0: scan=1.0f/(1.0f+t*4);break;
                case 1: scan=fmaxf(0,1-t*2);break;
                case 2: scan=.5f+.5f*sinf(t*6.2831853f);break;
                case 3: scan=t-floorf(t);break;
                case 4: scan=1-(t-floorf(t));break;
                case 5: scan=1-fabsf(2*(t-floorf(t)) - 1);break;
                case 6: scan=floorf((t-floorf(t))*4)/3;break;
                default: scan=expf(-t*3);break;
                }
                scan=clamp01(color+(1.0f-color)*scan*sweep);
                float x=scan*7.0f;int a=(int)x,b=a<7?a+1:a;float f=x-a;
                int wa=a*4+((model+family)%4),wb=b*4+((model+family)%4);
                if(s->drum_waves[drum][0]<32){int start=s->drum_waves[drum][0];wa=((start/4+a)%8)*4+start%4;wb=((start/4+b)%8)*4+start%4;}
                float one=table_read(level,wa,d->phase)*(1-f)+table_read(level,wb,d->phase)*f;
                int wave2=s->drum_waves[drum][1]<32?s->drum_waves[drum][1]:(circuit*7+family*3)%32;
                float two=table_read(level,wave2,d->phase*(1.0f+.25f*(circuit%4)));
                /* Separate table and transient envelopes keep the attack editable. */
                float table_mix=s->engine_mode==10?
                    (family==0?.12f:family==1?.20f:family==2?.27f:.38f):
                    s->engine_mode==2?.48f:.32f+.12f*(circuit%4);
                if(s->drum_waves[drum][0]<32||s->drum_waves[drum][1]<32)
                    table_mix=fmaxf(table_mix,.62f);
                sample=sample*(1-table_mix)+(one*.72f+two*.28f)*env*table_mix;
            }
            /* Preserve a low kick body across exciters. Give noise and grain
               engines an inharmonic metal body for cymbal voices. */
            if(s->engine_mode<9&&family==0){
                float body=sinf(d->phase)*env*(.65f+.30f*drum_body);
                sample=body*.72f+sample*.65f;
            }
            if((s->engine_mode==4||s->engine_mode==7)&&family==2){
                float metal=sinf(d->phase)*sinf(d->phase*1.4142f)
                    +.55f*sinf(d->phase*2.31f)*sinf(d->phase*3.73f);
                sample=env*metal*.85f+sample*clamp01(fields[6])*.28f;
            }
            d->noise_last=noise;
            float pitch_ratio=1.0f;if(d->pad_lfo_target==0)pitch_ratio=exp2f(pad_lfo*2.0f/12.0f);
            d->phase+=MOVEFORGE_TWO_PI*hz*d->transpose*pitch_ratio/SAMPLE_RATE;
            if(d->phase>=MOVEFORGE_TWO_PI*256.0f)d->phase-=MOVEFORGE_TWO_PI*256.0f;
            d->age+=1.0f/SAMPLE_RATE;
            if(env>.0001f)sample=drum_fold_sample(s,d,drum,sample/env)*env;
            sample*=fields[4]*1.333333f;
            /* No implicit broadband hiss at the default setting. Engine 9
               already applies its own filtered noise exciter. */
            if(s->engine_mode<9)sample+=noise*env*color*clamp01(fields[6])*.025f;
            /* Short closed hats otherwise sit far below the bass voices over
               a full hit window. Give only this Oracle Rack role a modest
               trim lift; the pad processor and drum bus still set final gain. */
            if(s->engine_mode==11&&family==2&&model==0)sample*=1.5f;
            /* Modal resonators can sum coherently on a hit. Keep a little
               headroom before per-pad drive, but do not bury this engine
               below the synthesized racks: its six modes already spread
               energy across a wide spectrum. */
            if(s->engine_mode==10)sample*=.05f;
            sample=drum_pad_process(s,d,drum,sample);
            /* Keep resonator peaks controlled after pad drive while bringing
               the physical-model voices into the same useful kit level range
               as the other engines. The drum bus still has limiter headroom. */
            if(s->engine_mode==10)sample*=.68f;
            const float length=s->engine_mode==12?
                (family>=3?.12f+tail*.54f:.10f+tail*.96f):
                s->engine_mode==10?
                (family==2?.018f+tail*tail*1.15f:family==0?.045f+tail*.48f:.025f+tail*tail*.70f+drum_decay*.06f):
                s->engine_mode==11?
                    (family==2?.025f+tail*tail*.62f:family==0?.045f+tail*.46f:.035f+tail*tail*.92f):
                    (family==2?0.02f+drum_decay*0.22f:0.04f+drum_decay*0.45f+tail*1.3f);
            d->envelope=fmaxf(0.0f,env-1.0f/(SAMPLE_RATE*length));
            if(d->envelope<=0.0001f)d->active=0;
            float pan=fminf(1.0f,fmaxf(0.0f,fields[7]+((float)(drum%4)-1.5f)*0.10f));
            if(d->pad_lfo_target==3)pan=clamp01(pan+pad_lfo*.45f);
            drum_l+=sample*cosf(pan*1.5707963f);drum_r+=sample*sinf(pan*1.5707963f);
        }
        const float drum_level=s->drum_locked[0]>=0?s->drum_locked[0]:s->drum_level;
        const float synth_l=s->filter_l*master*norm,synth_r=s->filter_r*master*norm;
        drum_l*=drum_level*0.82f;drum_r*=drum_level*0.82f;
        /* Stereo drum bus EQ, soft saturation and linked peak compression. */
        float lowcoef=.035f;
        s->drum_lp_l+=lowcoef*(drum_l-s->drum_lp_l);
        s->drum_lp_r+=lowcoef*(drum_r-s->drum_lp_r);
        float lowgain=(s->drum_fx[0]-.5f)*2.0f,highgain=(s->drum_fx[1]-.5f)*2.0f;
        drum_l+=s->drum_lp_l*lowgain+(drum_l-s->drum_lp_l)*highgain;
        drum_r+=s->drum_lp_r*lowgain+(drum_r-s->drum_lp_r)*highgain;
        const float drive_amount=clamp01(s->drum_fx[2]);
        const float drive=1.0f+drive_amount*5.0f;
        const float shaped_l=drum_l*drive/(1.0f+fabsf(drum_l*drive));
        const float shaped_r=drum_r*drive/(1.0f+fabsf(drum_r*drive));
        /* Leave factory kits clean at low Drive settings. Blend the nonlinear
           stage in as an effect instead of silently soft-clipping every hit. */
        drum_l+=drive_amount*(shaped_l-drum_l);
        drum_r+=drive_amount*(shaped_r-drum_r);
        float peak=fmaxf(fabsf(drum_l),fabsf(drum_r));
        /* Fast peak capture avoids the first transient overshooting the bus
           before a slower RMS-like detector reacts. Release remains smooth. */
        if(peak>s->drum_comp)s->drum_comp=peak;
        else s->drum_comp+=(peak-s->drum_comp)*.0005f;
        float threshold=.55f-.38f*s->drum_fx[3];
        float comp=s->drum_comp>threshold?powf(threshold/s->drum_comp,s->drum_fx[3]*.75f):1.0f;
        /* Calibrate post-bus gain around unity for factory kits. This keeps
           clean peaks available without using saturation as hidden loudness. */
        float makeup=.46f+.98f*s->drum_fx[4];
        drum_l*=comp*makeup;drum_r*=comp*makeup;

        const float delay=s->locked[24]>=0?s->locked[24]:s->fx_delay;
        const float feedback=s->locked[25]>=0?s->locked[25]:s->fx_feedback;
        const float space=s->locked[26]>=0?s->locked[26]:s->fx_space;
        const float wet=clamp01((s->locked[27]>=0?s->locked[27]:s->fx_mix)+mod[9]);
        const float crush=s->locked[28]>=0?s->locked[28]:s->fx_crush;
        const float ss=s->locked[29]>=0?s->locked[29]:s->synth_send;
        const float ds=s->locked[30]>=0?s->locked[30]:s->drum_send;
        const unsigned tap=(unsigned)(SAMPLE_RATE*(.06f+delay*.66f));
        const unsigned pos=s->fx_pos, mask=FX_BUFFER-1u;
        const float echo_l=s->fx_l[(pos-tap)&mask],echo_r=s->fx_r[(pos-tap)&mask];
        const float room_l=s->fx_l[(pos-997u)&mask]*.35f+s->fx_r[(pos-1877u)&mask]*.28f+s->fx_l[(pos-3163u)&mask]*.22f;
        const float room_r=s->fx_r[(pos-1103u)&mask]*.35f+s->fx_l[(pos-2053u)&mask]*.28f+s->fx_r[(pos-3571u)&mask]*.22f;
        s->fx_l[pos]=synth_l*ss+drum_l*ds+echo_r*feedback*.88f;
        s->fx_r[pos]=synth_r*ss+drum_r*ds+echo_l*feedback*.88f;
        s->fx_pos=(pos+1u)&mask;
        const float wet_l=echo_l*(1.0f-space*.45f)+room_l*space;
        const float wet_r=echo_r*(1.0f-space*.45f)+room_r*space;
        float out_l=synth_l+drum_l+wet_l*wet*.65f,out_r=synth_r+drum_r+wet_r*wet*.65f;
        s->fx_energy=s->fx_energy*.9995f+fmaxf(fabsf(wet_l),fabsf(wet_r))*.0005f;
        if(crush>.01f){
            if(s->crush_counter++ >= (unsigned)(crush*23.0f)){
                s->crush_counter=0;const float steps=4096.0f-crush*4079.0f;
                s->crush_l=roundf(out_l*steps)/steps;s->crush_r=roundf(out_r*steps)/steps;
            }
            out_l=s->crush_l;out_r=s->crush_r;
        }
        float clean_l=out_l/(1.0f+fabsf(out_l)*.25f),clean_r=out_r/(1.0f+fabsf(out_r)*.25f);
        /* Keep a single synth or drum voice below digital full scale before
           it reaches the rack mixer. The rack has its own linked master
           limiter for track summing; this one catches a hot individual hit. */
        if(!(s->output_limit_gain>0.0f&&s->output_limit_gain<=1.0f))s->output_limit_gain=1.0f;
        const float voice_ceiling=.89125094f; /* -1 dBFS */
        const float voice_release=1.0f-expf(-1.0f/(SAMPLE_RATE*.08f));
        float voice_peak=fmaxf(fabsf(clean_l),fabsf(clean_r));
        float voice_target=voice_peak>voice_ceiling?voice_ceiling/voice_peak:1.0f;
        if(voice_target<s->output_limit_gain)s->output_limit_gain=voice_target;
        else s->output_limit_gain+=voice_release*(voice_target-s->output_limit_gain);
        left[n]=clean_l*s->output_limit_gain;right[n]=clean_r*s->output_limit_gain;
        if (n == frames - 1) s->scope_voices = scope_voice < SCOPE_VOICES ? scope_voice : SCOPE_VOICES;
    }
    moveforge_stereo_float_to_i16(left, right, output, frames);
    if(s->fx_energy>.0002f||s->lfo[0].depth>0||s->lfo[1].depth>0)s->rev++;
}

/* Four independent instrument engines. The focus selects the editing target. */
#define RACK_TRACKS 4
#define LOOP_FRAMES (44100*8)
typedef struct {int16_t *data;unsigned frames,pos;int mode,source,recording,playing;} loop_track_t;
static const host_api_v1_t *oracle_host;
#define MASTER_KEYS 16
#define MASTER_DELAY 131072u
#include "master_mod.h"
#include "oracle_returns.h"
#include "performance_fx.h"
#include "mastering.h"
#include "moonivibe.h"
#define GHOST_CLIPS 8
typedef struct { perf_event_t step[2][PERF_STEPS]; unsigned char length[2]; } ghost_clip_t;
static void ghost_clip_init(ghost_clip_t *clip){
    memset(clip,0,sizeof(*clip));
    for(int lane=0;lane<2;lane++){
        clip->length[lane]=PERF_STEPS;
        for(int step=0;step<PERF_STEPS;step++)clip->step[lane][step].preset=-1;
    }
}
static const char *master_names[MASTER_KEYS]={"master_echo","master_time","master_feedback","master_tone","master_width","master_sync","master_drive","master_to_space","master_space","master_type","master_decay","master_low","master_treble","master_predelay","master_diffusion","master_spread"};
/* Only persistent musical settings are copied. Oscillator phases, live voices,
   delay buffers and transport position are deliberately excluded. */
typedef struct {
    int scene,engine_mode,waveform,seq_length,drum_length,drum_focus;
    float intensity,decay,warp,blend,level,attack,sustain,release,cutoff,resonance,vibrato,fifth;
    float sub,drive,fm_depth,fm_ratio,pulse_width,noise;
    float fx_delay,fx_feedback,fx_space,fx_mix,fx_crush,synth_send,drum_send;
    float trail,motion,echo,hue,brightness,tempo,extra[22];
    lfo_t lfo[2];
    float lfo_lock[SEQ_STEPS][10];unsigned lfo_mask[SEQ_STEPS];
    int seq_note[SEQ_STEPS],seq_notes[SEQ_STEPS][8],seq_count[SEQ_STEPS],seq_velocity[SEQ_STEPS],seq_on[SEQ_STEPS];
    unsigned drum_pattern[SEQ_STEPS],drum_lock_mask[SEQ_STEPS];
    unsigned char pad_steps[SEQ_STEPS][DRUM_PADS],pad_mask[SEQ_STEPS][DRUM_PADS];
    float drum_level,drum_tune,drum_body,drum_air,drum_decay,drum_snap,drum_noise;
    float drum_lock[SEQ_STEPS][DRUM_PARAM_COUNT];
    int drum_model[DRUM_PADS];
    float drum_pitch[DRUM_PADS],drum_tail[DRUM_PADS],drum_color[DRUM_PADS];
    float pad_extra[DRUM_PADS][4],pad_lock[SEQ_STEPS][DRUM_PADS][PAD_FIELDS];
    float seq_lock[SEQ_STEPS][PARAM_COUNT];uint64_t seq_mask[SEQ_STEPS];
} project_track_t;
typedef struct {
    int source, pad, destination, target;
    float depth, attack, release;
} side_route_t;
typedef struct { int type; float mix,amount,tone,rate,feedback; } insert_config_t;
/* Beat-repeat controls live beside the generic insert macros so they can be
   exposed as a second, predictable Move bank without making other inserts'
   project state larger or changing their parameter semantics. */
typedef struct {
    float grid,interval,offset,chance,gate,decay,pitch,variation,pitch_decay;
    float mode,filter,filter_freq,manual;
} beat_repeat_cfg_t;
static beat_repeat_cfg_t beat_repeat_default(void){
    return (beat_repeat_cfg_t){.grid=.50f,.interval=.50f,.offset=0,.chance=.85f,
        .gate=.20f,.decay=.28f,.pitch=.50f,.variation=.08f,.pitch_decay=.10f,
        .mode=0,.filter=0,.filter_freq=.72f,.manual=0};
}
static beat_repeat_cfg_t beat_repeat_sanitize(beat_repeat_cfg_t q){
    q.grid=clamp01(q.grid);q.interval=clamp01(q.interval);q.offset=clamp01(q.offset);
    q.chance=clamp01(q.chance);q.gate=clamp01(q.gate);q.decay=clamp01(q.decay);
    q.pitch=clamp01(q.pitch);q.variation=clamp01(q.variation);q.pitch_decay=clamp01(q.pitch_decay);
    q.mode=clamp01(q.mode);q.filter=clamp01(q.filter);q.filter_freq=clamp01(q.filter_freq);q.manual=clamp01(q.manual);
    return q;
}
#define SAMPLE_SLOTS 128
#define SAMPLE_CACHE_BYTES (64u*1024u*1024u)
#define SAMPLE_NAME 96
#define SAMPLE_MAX (44100*30)
#define MOVE_USER_SAMPLE_ROOT "/data/UserData/UserLibrary/Samples"
#define INSERT_COUNT 4
#define INSERT_DELAY 65536
typedef struct {
    float l[INSERT_DELAY],r[INSERT_DELAY],lp_l,lp_r,bp_l,bp_r,phase,env,all_l,all_r,bubble_env;
    int16_t beat_l[INSERT_DELAY],beat_r[INSERT_DELAY];
    float beat_ic1[2],beat_ic2[2],beat_free_position,beat_play_position;
    float beat_gain,beat_rate;
    unsigned pos,hold,anchor,noise_state,beat_capture_pos,beat_slice_len,beat_gate_left,beat_repeat_index;
    long long beat_last_index;
    int beat_clock_valid,beat_active,beat_capturing,beat_manual;
    float held_l,held_r;
} insert_state_t;
#define MORPH_FLOATS(X) X(level) X(attack) X(decay) X(sustain) X(release) X(cutoff) X(resonance) X(vibrato) X(fifth) X(sub) X(drive) X(fm_depth) X(fm_ratio) X(pulse_width) X(noise) X(fx_delay) X(fx_feedback) X(fx_space) X(fx_mix) X(fx_crush) X(synth_send) X(drum_send) X(drum_level) X(drum_tune) X(drum_body) X(drum_air) X(drum_decay) X(drum_snap) X(drum_noise)
typedef struct {
    int valid,kind,engine,waveform;
#define MF(f) float f;
    MORPH_FLOATS(MF)
#undef MF
    float extra[22],lfo_values[2][5],spectral_values[5];
    unsigned char bins[SPECTRAL_FRAMES][SPECTRAL_PARTIALS];
    int model[DRUM_PADS];
    float pitch[DRUM_PADS],tail[DRUM_PADS],color[DRUM_PADS],pad_extra[DRUM_PADS][4];
    float fold[DRUM_PADS][4],bus[5];
    unsigned char waves[DRUM_PADS][3],variant[DRUM_PADS];
    insert_config_t inserts[INSERT_COUNT];
} morph_snapshot_t;
typedef struct {morph_snapshot_t slots[8];float x,y;} morph_bank_t;
typedef struct {
    char magic[8],name[48];uint32_t version,size,checksum;
    uint32_t id;
    int focus,muted[RACK_TRACKS],synth_preset[RACK_TRACKS],kit_preset[RACK_TRACKS];
    float gain[RACK_TRACKS],master[MASTER_KEYS],master_lock[RACK_TRACKS][SEQ_STEPS][MASTER_KEYS];
    unsigned master_mask[RACK_TRACKS][SEQ_STEPS];
    project_track_t tracks[RACK_TRACKS];
    int key_settings[RACK_TRACKS][4];
    spectral_patch_t spectral[RACK_TRACKS];
    drum_extension_t drum_ext[RACK_TRACKS];
    side_route_t side_routes[4];
    insert_config_t inserts[RACK_TRACKS][INSERT_COUNT];
    signed char sample_map[RACK_TRACKS][DRUM_PADS];
    char sample_names[16][SAMPLE_NAME];
    float master_filter[FILTER_KEYS];
    master_mod_config_t master_mod;
    float filter_lock[RACK_TRACKS][SEQ_STEPS][FILTER_KEYS];
    unsigned char drum_waves[RACK_TRACKS][DRUM_PADS][3];
    float drum_fx[RACK_TRACKS][5];
    signed char pad_pitches[RACK_TRACKS][SEQ_STEPS][DRUM_PADS];
    float drum_fold[RACK_TRACKS][DRUM_PADS][4],fold_lock[RACK_TRACKS][SEQ_STEPS][DRUM_PADS][4];
    unsigned char fold_mask[RACK_TRACKS][SEQ_STEPS][DRUM_PADS];
    struct { oracle_return_cfg_t returns[2]; float sends[RACK_TRACKS][2]; float color[2][3]; oracle_grey_cfg_t grey; } oracle_fx;
    morph_bank_t morph[RACK_TRACKS];
    /* Preserve the trailing alignment of the version 10 project structure. */
    _Alignas(uint64_t) float morph_mix[RACK_TRACKS][8];
    unsigned char morph_direct[RACK_TRACKS];
    _Alignas(uint64_t) perf_sequence_t performance;
    float pad_fx[RACK_TRACKS][DRUM_PADS][4];
    float mastering[MK_KEYS];
    float mixer_pan[RACK_TRACKS]; int mixer_solo[RACK_TRACKS],mixer_output[RACK_TRACKS];
    int loop_mode[RACK_TRACKS],loop_source[RACK_TRACKS];
    insert_config_t insert_lock[RACK_TRACKS][SEQ_STEPS][INSERT_COUNT]; unsigned char insert_mask[RACK_TRACKS][SEQ_STEPS];
    int semitone_mode[RACK_TRACKS];
    float osc2_semitones[RACK_TRACKS];
    unsigned char trig[RACK_TRACKS][2][SEQ_STEPS][3];
    float mastering_extras[4];
    unsigned char trig_ex[RACK_TRACKS][2][SEQ_STEPS][3];
    float groove,click_level;int click_on,full_velocity,arp_mode[RACK_TRACKS],arp_rate[RACK_TRACKS];
    int quant_grid;float quant_strength;
    _Alignas(uint64_t) uint16_t sample_ranges[RACK_TRACKS][DRUM_PADS][2];
    char extra_sample_names[SAMPLE_SLOTS-16][SAMPLE_NAME];
    _Alignas(uint64_t) float crossfade_position;
    int crossfade_enabled, crossfade_side[RACK_TRACKS];
    /* Append-only since project version 21; v20 ends at crossfade_side. */
    _Alignas(uint64_t) ghost_clip_t ghost_clips[GHOST_CLIPS];
    /* Version 22 adds the spectral-orbit clock mode without moving v21 data. */
    int orbit_sync[RACK_TRACKS];
    /* Version 23 adds per-track keyboard voice allocation. */
    int voice_mode[RACK_TRACKS];
    /* Version 24 adds an independently saved filter and filter locks per pad.
       Appended so every older project layout keeps its original offsets. */
    _Alignas(uint64_t) float pad_filter[RACK_TRACKS][DRUM_PADS][3];
    float pad_filter_lock[RACK_TRACKS][SEQ_STEPS][DRUM_PADS][3];
    unsigned char pad_filter_mask[RACK_TRACKS][SEQ_STEPS][DRUM_PADS];
    /* Version 25 appends tempo-repeat settings and recorded step locks. */
    _Alignas(uint64_t) beat_repeat_cfg_t beat_repeat[RACK_TRACKS][INSERT_COUNT];
    beat_repeat_cfg_t beat_repeat_lock[RACK_TRACKS][SEQ_STEPS][INSERT_COUNT];
    /* Version 26 appends the unified synth filter selection. */
    int voice_filter_mode[RACK_TRACKS];
    /* Version 28 appends chromatic drum-root scaling and Morpher baselines.
       Keep these at the tail so all older project offsets remain stable. */
    _Alignas(uint64_t) float drum_root_scale[RACK_TRACKS][DRUM_PADS];
    morph_snapshot_t morph_base[RACK_TRACKS];
    /* Version 29 appends per-pad ADSR/LFO settings and sequencer locks. */
    _Alignas(uint64_t) float pad_env[RACK_TRACKS][DRUM_PADS][PAD_ENV_FIELDS];
    float pad_env_lock[RACK_TRACKS][SEQ_STEPS][DRUM_PADS][PAD_ENV_FIELDS];
    unsigned char pad_env_mask[RACK_TRACKS][SEQ_STEPS][DRUM_PADS];
    float pad_lfo[RACK_TRACKS][DRUM_PADS][PAD_LFO_FIELDS];
    float pad_lfo_lock[RACK_TRACKS][SEQ_STEPS][DRUM_PADS][PAD_LFO_FIELDS];
    unsigned char pad_lfo_mask[RACK_TRACKS][SEQ_STEPS][DRUM_PADS];
} project_t;
#define PROJECT_FIELDS(X) \
 X(scene) X(engine_mode) X(waveform) X(seq_length) X(drum_length) X(drum_focus) \
 X(intensity) X(decay) X(warp) X(blend) X(level) X(attack) X(sustain) X(release) X(cutoff) X(resonance) X(vibrato) X(fifth) \
 X(sub) X(drive) X(fm_depth) X(fm_ratio) X(pulse_width) X(noise) X(fx_delay) X(fx_feedback) X(fx_space) X(fx_mix) X(fx_crush) X(synth_send) X(drum_send) \
 X(trail) X(motion) X(echo) X(hue) X(brightness) X(tempo) X(extra) X(lfo) X(lfo_lock) X(lfo_mask) \
 X(seq_note) X(seq_notes) X(seq_count) X(seq_velocity) X(seq_on) X(drum_pattern) X(drum_lock_mask) X(pad_steps) X(pad_mask) \
 X(drum_level) X(drum_tune) X(drum_body) X(drum_air) X(drum_decay) X(drum_snap) X(drum_noise) X(drum_lock) \
 X(drum_model) X(drum_pitch) X(drum_tail) X(drum_color) X(pad_extra) X(pad_lock) X(seq_lock) X(seq_mask)
static void project_capture_track(project_track_t *p,const aftertime_state_t *s){
#define COPY(f) memcpy(&p->f,&s->f,sizeof(p->f));
    PROJECT_FIELDS(COPY)
#undef COPY
}
static void project_apply_track(aftertime_state_t *s,const project_track_t *p){
    unsigned rev=s->rev;
    memset(s,0,sizeof(*s));
#define COPY(f) memcpy(&s->f,&p->f,sizeof(p->f));
    PROJECT_FIELDS(COPY)
#undef COPY
    for(int i=0;i<PARAM_COUNT;i++)s->locked[i]=-1;
    for(int i=0;i<DRUM_PARAM_COUNT;i++)s->drum_locked[i]=-1;
    for(int i=0;i<10;i++)s->lfo_active[i]=-1;
    for(int i=0;i<DRUM_PADS;i++)s->drums[i].noise_state=0x1234u+(unsigned)i*7919u;
    s->drum_engine_choice=s->engine_mode>0?s->engine_mode-1:0;
    s->rev=rev+1;
}
#undef PROJECT_FIELDS
static size_t project_version_size(uint32_t version){
    switch(version){
      case 1:return offsetof(project_t,key_settings);case 2:return offsetof(project_t,spectral);
      case 3:return offsetof(project_t,side_routes);case 4:return offsetof(project_t,master_filter);
      case 5:return offsetof(project_t,drum_waves);case 6:return offsetof(project_t,pad_pitches);
      case 7:return offsetof(project_t,drum_fold);case 8:return offsetof(project_t,oracle_fx);
      case 9:return offsetof(project_t,morph);case 10:return offsetof(project_t,morph_mix);
      case 11:return offsetof(project_t,performance);case 12:return offsetof(project_t,mastering);
      case 13:return offsetof(project_t,semitone_mode);case 14:return offsetof(project_t,trig);
      case 15:return offsetof(project_t,trig_ex);case 16:return offsetof(project_t,groove);
      case 17:return offsetof(project_t,quant_grid);case 18:return offsetof(project_t,sample_ranges);
      case 19:return offsetof(project_t,crossfade_position);case 20:return offsetof(project_t,ghost_clips);
      case 21:return offsetof(project_t,orbit_sync);case 22:return offsetof(project_t,voice_mode);
      case 23:return offsetof(project_t,pad_filter);case 24:return offsetof(project_t,beat_repeat);
      case 25:return offsetof(project_t,voice_filter_mode);
      case 26:case 27:return offsetof(project_t,drum_root_scale);
      case 28:return offsetof(project_t,pad_env);
      case 29:return sizeof(project_t);
      default:return 0;
    }
}
static uint32_t project_checksum(const project_t *p){
    const unsigned char *b=(const unsigned char *)&p->focus;
    size_t size=project_version_size(p->version);
    if(!size)return 0;
    size_t n=size- offsetof(project_t,focus);
    uint32_t hash=2166136261u;for(size_t i=0;i<n;i++)hash=(hash^b[i])*16777619u;
    return hash;
}
typedef struct {
    project_track_t track;
    spectral_patch_t spectral;
    drum_extension_t drum_ext;
    signed char pad_pitches[SEQ_STEPS][DRUM_PADS];
    float fold_lock[SEQ_STEPS][DRUM_PADS][4];
    unsigned char fold_mask[SEQ_STEPS][DRUM_PADS];
    float filter_lock[SEQ_STEPS][FILTER_KEYS];
    float master_lock[SEQ_STEPS][MASTER_KEYS];
    unsigned master_mask[SEQ_STEPS];
    unsigned char trig[2][SEQ_STEPS][3],trig_ex[2][SEQ_STEPS][3];
    insert_config_t insert_lock[SEQ_STEPS][INSERT_COUNT];
    beat_repeat_cfg_t beat_repeat_lock[SEQ_STEPS][INSERT_COUNT];
    unsigned char insert_mask[SEQ_STEPS];
    int slot;
} sequence_snapshot_t;
typedef struct {
    aftertime_state_t *track[RACK_TRACKS];
    morph_bank_t morph[RACK_TRACKS];
    morph_snapshot_t morph_base[RACK_TRACKS];
    float morph_mix[RACK_TRACKS][8];unsigned char morph_direct[RACK_TRACKS];
    unsigned visual_clear_rev;
    unsigned browser_request;int browser_cursor,browser_open,preview_kind,preview_index;
    insert_config_t insert_lock[RACK_TRACKS][SEQ_STEPS][INSERT_COUNT];
    beat_repeat_cfg_t beat_repeat[RACK_TRACKS][INSERT_COUNT];
    beat_repeat_cfg_t beat_repeat_lock[RACK_TRACKS][SEQ_STEPS][INSERT_COUNT];
    unsigned char insert_mask[RACK_TRACKS][SEQ_STEPS];
    loop_track_t loops[RACK_TRACKS]; int16_t loop_master[MOVEFORGE_BLOCK_FRAMES*2];
    mastering_t mastering;
    perf_sequence_t performance; perf_event_t perf_manual[2]; perf_audio_t perf_audio; int perf_last_step;
    ghost_clip_t ghost_clips[GHOST_CLIPS]; int ghost_selected[2],ghost_active[2],ghost_step[2]; unsigned ghost_clock[2]; int perf_note_held[2];
    int ghost_record_armed;
    float perf_synth_phase,perf_synth_smooth[RACK_TRACKS][9];
    int focus, running, record_armed, muted[RACK_TRACKS], synth_preset[RACK_TRACKS], kit_preset[RACK_TRACKS];
    double transport_seconds;
    side_route_t side_routes[4]; float side_env[4];
    insert_config_t inserts[RACK_TRACKS][INSERT_COUNT]; insert_state_t *insert_state;
    aftertime_state_t *preview; int preview_left,preview_release;
    float *samples[SAMPLE_SLOTS];int sample_lengths[SAMPLE_SLOTS];
    char sample_names[SAMPLE_SLOTS][SAMPLE_NAME],sample_dir[512],sample_request[SAMPLE_NAME];
    signed char sample_map[RACK_TRACKS][DRUM_PADS];
    uint16_t sample_ranges[RACK_TRACKS][DRUM_PADS][2],browse_ranges[DRUM_PADS][2];
    int slice_count,slice_points[89],slice_first;
    int16_t *resample_data;unsigned resample_frames;atomic_int resample_active;
    int sample_track,sample_pad,sample_result,sample_status,resample_source;atomic_int sample_job;
    int click_on, click_beat, click_left; unsigned click_clock; float click_level, click_phase;
    project_t *project;
    pthread_t project_thread;
    atomic_int project_job,project_stop,project_last,project_error;
    atomic_int startup_pref_dirty; int startup_last;
    int project_thread_started,project_active,project_dirty,project_pending_new,project_pending_load,project_resume_transport,project_seen_job,project_seen_last;
    unsigned project_wait,project_seed,project_id;
    char project_name[48],project_dir[512];
    float crossfade_position,crossfade_gain[RACK_TRACKS];
    int crossfade_enabled,crossfade_side[RACK_TRACKS];
    float gain[RACK_TRACKS],mixer_pan[RACK_TRACKS]; int mixer_solo[RACK_TRACKS],mixer_output[RACK_TRACKS];
    atomic_int meter_readout[RACK_TRACKS],meter_hold_readout[RACK_TRACKS];
    precision_meter_t precision[6];
    float meter_level[RACK_TRACKS],meter_peak[RACK_TRACKS];
    unsigned meter_hold_frames[RACK_TRACKS];
    float band_lp_low,band_lp_mid,band_env[3];
    spectrum_t spectrum;
    int spectrum_mode;
    unsigned band_counter;
    float master[MASTER_KEYS], master_effective[MASTER_KEYS], *delay_l, *delay_r, tone_l, tone_r;
    float output_limit_gain;
    int master_echo_active;
    float master_lock[RACK_TRACKS][SEQ_STEPS][MASTER_KEYS];
    unsigned master_mask[RACK_TRACKS][SEQ_STEPS];
    float master_filter[FILTER_KEYS];
    master_mod_config_t master_mod;
    master_mod_runtime_t mod_runtime;
    float filter_lock[RACK_TRACKS][SEQ_STEPS][FILTER_KEYS],undo_filter_lock[SEQ_STEPS][FILTER_KEYS];
    unsigned delay_pos;
    gm_rev_t *reverb;
    sequence_snapshot_t undo_history[16], redo_history[16];
    int undo_count, redo_count, undo_head, redo_head;
    aftertime_state_t *browse_undo;
    insert_config_t browse_inserts[INSERT_COUNT];
    signed char browse_samples[DRUM_PADS];
    int browse_valid,browse_slot,browse_synth,browse_kit;
    __typeof__(((project_t*)0)->oracle_fx) oracle_fx;
    moonivibe_t vibe[2]; gm_rev_t *return_rev[2]; int return_dirty; unsigned return_tail[2];
    oracle_return_state_t *return_state;
    oracle_grey_state_t *grey_state;
    int master_dirty;
    gm_rev_params_t reverb_params;
} rack_t;

static void ghost_clock_tick(rack_t *r,float bpm,unsigned frames){
    const float safe_bpm=fmaxf(40.0f,fminf(240.0f,bpm));
    unsigned step_frames=(unsigned)fmaxf(1.0f,(float)SAMPLE_RATE*60.0f/safe_bpm/4.0f);
    for(int lane=0;lane<2;lane++)if(r->ghost_active[lane]){
        ghost_clip_t *clip=&r->ghost_clips[r->ghost_selected[lane]];
        unsigned length=clip->length[lane];if(length<1||length>PERF_STEPS)length=PERF_STEPS;
        r->ghost_clock[lane]+=frames;
        while(r->ghost_clock[lane]>=step_frames){
            r->ghost_clock[lane]-=step_frames;
            if(lane==0&&r->ghost_record_armed&&r->perf_note_held[lane]>=0&&r->perf_manual[lane].preset>=0){
                clip->step[lane][r->ghost_step[lane]]=r->perf_manual[lane];
                if(r->project_active){r->project_dirty=1;r->project_wait=0;}
            }
            r->ghost_step[lane]=(r->ghost_step[lane]+1)%(int)length;
        }
    }
}

static void oracle_fx_defaults(rack_t *r){
    memset(&r->oracle_fx,0,sizeof(r->oracle_fx));
    r->oracle_fx.returns[0]=(oracle_return_cfg_t){0,.65f,.5f,.55f,.45f,.5f,.65f,.7f,.7f};
    r->oracle_fx.returns[1]=(oracle_return_cfg_t){2,.55f,.35f,.48f,.35f,.5f,.4f,.8f,.8f};
    r->oracle_fx.grey=(oracle_grey_cfg_t){0,.5f,.55f};
    for(int b=0;b<2;b++){r->oracle_fx.color[b][0]=.35f;r->oracle_fx.color[b][1]=.25f;r->oracle_fx.color[b][2]=.35f;}
    r->return_dirty=1;
}
/* Expand a kit deterministically across all 88 pads. Each bank retains the
   four anchor circuits, with related tuning, decay, level, sweep and pan. */
static int project_write(const char *path,const project_t *p){
    char temp[640];if(snprintf(temp,sizeof(temp),"%s.tmp",path)>=(int)sizeof(temp))return 0;
    FILE *f=fopen(temp,"wb");if(!f)return 0;
    int ok=fwrite(p,1,sizeof(*p),f)==sizeof(*p);
    if(fflush(f)!=0)ok=0;
    if(fclose(f)!=0)ok=0;
    if(ok&&rename(temp,path)==0)return 1;
    remove(temp);return 0;
}
static int sample_extension(const char *name){
    size_t n=strlen(name);if(n>=4&&!strcasecmp(name+n-4,".wav"))return 1;
    if(n>=4&&!strcasecmp(name+n-4,".aif"))return 1;
    if(n>=5&&!strcasecmp(name+n-5,".aiff"))return 1;
    return 0;
}
static int valid_sample_name(const char *name){
    size_t n=strlen(name);if(n<5||n>=SAMPLE_NAME||!sample_extension(name)||strchr(name,'|')||strchr(name,','))return 0;
    const char *relative=!strncmp(name,"user/",5)?name+5:name;
    if(!*relative||relative[0]=='/'||strstr(relative,"//"))return 0;
    const char *part=relative;
    for(size_t i=0;i<=strlen(relative);i++)if(relative[i]=='/'||relative[i]==0){
        size_t len=(size_t)(relative+i-part);if(!len||(len==2&&part[0]=='.'&&part[1]=='.'))return 0;part=relative+i+1;
    }else if(!((relative[i]>='a'&&relative[i]<='z')||(relative[i]>='A'&&relative[i]<='Z')||
        (relative[i]>='0'&&relative[i]<='9')||relative[i]=='-'||relative[i]=='_'||relative[i]=='.'||
        relative[i]==' '||relative[i]=='('||relative[i]==')'||relative[i]=='['||relative[i]==']'))return 0;
    return 1;
}
static unsigned sample_u16(const unsigned char *p){return p[0]|((unsigned)p[1]<<8);}
static unsigned sample_u32(const unsigned char *p){return sample_u16(p)|(sample_u16(p+2)<<16);}
static unsigned sample_u16_be(const unsigned char *p){return ((unsigned)p[0]<<8)|p[1];}
static unsigned sample_u32_be(const unsigned char *p){return (sample_u16_be(p)<<16)|sample_u16_be(p+2);}
static double sample_extended80(const unsigned char *p){
    unsigned se=sample_u16_be(p),exponent=se&0x7fffu;
    uint64_t mantissa=((uint64_t)sample_u32_be(p+2)<<32)|sample_u32_be(p+6);
    if(!exponent&&!mantissa)return 0;
    double value=ldexp((double)mantissa,(int)exponent-16383-63);
    return (se&0x8000u)?-value:value;
}
static int sample_path_for_name(const rack_t *r,const char *name,char *path,size_t length){
    if(!valid_sample_name(name))return 0;
    int n=!strncmp(name,"user/",5)?snprintf(path,length,"%s/%s",MOVE_USER_SAMPLE_ROOT,name+5):
        snprintf(path,length,"%s/%s",r->sample_dir,name);
    return n>=0&&(size_t)n<length;
}
static void sample_catalog_add(rack_t *r,const char *name){
    if(!valid_sample_name(name))return;
    int empty=-1;for(int i=0;i<SAMPLE_SLOTS;i++){
        if(!strcmp(r->sample_names[i],name))return;
        if(empty<0&&!r->sample_names[i][0]&&!r->samples[i])empty=i;
    }
    if(empty>=0)snprintf(r->sample_names[empty],SAMPLE_NAME,"%s",name);
}
static void sample_catalog_scan(rack_t *r,const char *root,const char *prefix,unsigned depth){
    if(depth>6)return;
    DIR *dir=opendir(root);
    if(!dir)return;
    struct dirent *entry;
    while((entry=readdir(dir))!=NULL){
        if(entry->d_name[0]=='.'||!strcmp(entry->d_name,".."))continue;
        char full[640],relative[SAMPLE_NAME];
        int n=snprintf(full,sizeof(full),"%s/%s",root,entry->d_name);
        if(n<0||(size_t)n>=sizeof(full))continue;
        struct stat st;if(lstat(full,&st)!=0)continue;
        if(S_ISDIR(st.st_mode)){
            int rn=snprintf(relative,sizeof(relative),"%s%s%s",prefix,*prefix?"/":"",entry->d_name);
            if(rn>=0&&(size_t)rn<sizeof(relative))sample_catalog_scan(r,full,relative,depth+1);
        }else if(S_ISREG(st.st_mode)&&sample_extension(entry->d_name)){
            int rn=snprintf(relative,sizeof(relative),"%s%s%s",prefix,*prefix?"/":"",entry->d_name);
            if(rn>=0&&(size_t)rn<sizeof(relative))sample_catalog_add(r,relative);
        }
    }
    closedir(dir);
}
static int sample_cache_load(rack_t *r,const char *name){
    if(!valid_sample_name(name))return -1;
    int slot=-1;
    for(int i=0;i<SAMPLE_SLOTS;i++){
        if(!strcmp(r->sample_names[i],name)){if(r->samples[i])return i;slot=i;break;}
        if(!r->samples[i]&&!r->sample_names[i][0]&&slot<0)slot=i;
    }
    if(slot<0&&!r->preview_left){
        for(int i=0;i<SAMPLE_SLOTS;i++){
            int used=0;
            for(int t=0;t<RACK_TRACKS&&!used;t++)for(int p=0;p<DRUM_PADS;p++)
                if(r->sample_map[t][p]==i){used=1;break;}
            if(r->browse_valid)for(int p=0;p<DRUM_PADS;p++)if(r->browse_samples[p]==i)used=1;
            if(!used){free(r->samples[i]);r->samples[i]=NULL;r->sample_lengths[i]=0;r->sample_names[i][0]=0;slot=i;break;}
        }
    }
    if(slot<0)return -1;
    char path[640];if(!sample_path_for_name(r,name,path,sizeof(path)))return -1;
    FILE *f=fopen(path,"rb");if(!f)return -1;
    unsigned char h[12],fmt[40];unsigned format=1,channels=0,rate=0,bits=0,data_size=0,declared_frames=0;
    long data_pos=0;int little_endian=1;
    if(fread(h,1,12,f)!=12){fclose(f);return -1;}
    if(!memcmp(h,"RIFF",4)&&!memcmp(h+8,"WAVE",4)){
      for(int chunk=0;chunk<128;chunk++){
        unsigned char ch[8];if(fread(ch,1,8,f)!=8)break;
        unsigned size=sample_u32(ch+4);long start=ftell(f);
        if(!memcmp(ch,"fmt ",4)){
            if(size<16||fread(fmt,1,16,f)!=16)break;
            format=sample_u16(fmt);channels=sample_u16(fmt+2);rate=sample_u32(fmt+4);bits=sample_u16(fmt+14);
        }else if(!memcmp(ch,"data",4)){data_pos=start;data_size=size;break;}
        if(size>0x40000000u||fseek(f,start+(long)size+(size&1),SEEK_SET))break;
      }
    }else if(!memcmp(h,"FORM",4)&&(!memcmp(h+8,"AIFF",4)||!memcmp(h+8,"AIFC",4))){
      little_endian=0;int aifc=!memcmp(h+8,"AIFC",4);
      for(int chunk=0;chunk<128;chunk++){
        unsigned char ch[8];if(fread(ch,1,8,f)!=8)break;
        unsigned size=sample_u32_be(ch+4);long start=ftell(f);
        if(size>0x40000000u)break;
        if(!memcmp(ch,"COMM",4)){
          unsigned char comm[32]={0};size_t take=size<sizeof(comm)?size:sizeof(comm);
          if(size<18||fread(comm,1,take,f)!=take)break;
          channels=sample_u16_be(comm);declared_frames=sample_u32_be(comm+2);bits=sample_u16_be(comm+6);
          double sr=sample_extended80(comm+8);if(!isfinite(sr)||sr<1||sr>192000)break;rate=(unsigned)(sr+.5);
          if(aifc){if(size<22||take<22)break;
            if(!memcmp(comm+18,"sowt",4))little_endian=1;
            else if(!memcmp(comm+18,"NONE",4))little_endian=0;
            else break;
          }
        }else if(!memcmp(ch,"SSND",4)){
          unsigned char sound[8];if(size<8||fread(sound,1,8,f)!=8)break;
          unsigned offset=sample_u32_be(sound);if(offset>size-8)break;
          data_pos=start+8+(long)offset;data_size=size-8-offset;break;
        }
        if(fseek(f,start+(long)size+(size&1),SEEK_SET))break;
      }
    }else{fclose(f);return -1;}
    int bytes=(int)bits/8;
    if(!data_pos||!rate||rate<8000||rate>192000||channels<1||channels>2||
       !((format==1&&(bits==16||bits==24||bits==32))||(format==3&&bits==32))){fclose(f);return -1;}
    unsigned frames=data_size/(channels*(unsigned)bytes);
    if(declared_frames&&frames>declared_frames)frames=declared_frames;
    unsigned max_in=(unsigned)((double)SAMPLE_MAX*rate/SAMPLE_RATE)+2;
    if(frames>max_in)frames=max_in;
    if(frames<2||fseek(f,data_pos,SEEK_SET)){fclose(f);return -1;}
    size_t retained=0;
    for(int i=0;i<SAMPLE_SLOTS;i++)retained+=(size_t)r->sample_lengths[i]*sizeof(float);
    size_t needed=(((size_t)((double)frames*SAMPLE_RATE/rate))+2)*sizeof(float);
    if(retained+needed>SAMPLE_CACHE_BYTES){fclose(f);return -1;}
    size_t size=(size_t)frames*channels*bytes;
    unsigned char *raw=malloc(size);float *mono=malloc((size_t)frames*sizeof(float));
    float *out=malloc(((size_t)((double)frames*SAMPLE_RATE/rate)+2)*sizeof(float));
    if(!raw||!mono||!out||fread(raw,1,size,f)!=size){free(raw);free(mono);free(out);fclose(f);return -1;}
    fclose(f);
    for(unsigned i=0;i<frames;i++){
        float sum=0;
        for(unsigned c=0;c<channels;c++){
            const unsigned char *v=raw+(i*channels+c)*bytes;float x=0;
            if(format==3){uint32_t u=sample_u32(v);memcpy(&x,&u,4);if(!isfinite(x))x=0;}
            else if(bits==16)x=(float)(int16_t)(little_endian?sample_u16(v):sample_u16_be(v))/32768.0f;
            else if(bits==24){int32_t n=little_endian?(int32_t)(v[0]|v[1]<<8|v[2]<<16):(int32_t)(v[2]|v[1]<<8|v[0]<<16);if(n&0x800000)n-=0x1000000;x=n/8388608.0f;}
            else x=(float)(int32_t)(little_endian?sample_u32(v):sample_u32_be(v))/2147483648.0f;
            sum+=fmaxf(-1,fminf(1,x));
        }mono[i]=sum/channels;
    }
    unsigned count=(unsigned)((double)(frames-1)*SAMPLE_RATE/rate);
    if(count>SAMPLE_MAX)count=SAMPLE_MAX;
    for(unsigned i=0;i<count;i++){
        double pos=(double)i*rate/SAMPLE_RATE;unsigned a=(unsigned)pos;float frac=(float)(pos-a);
        if(a>=frames-1)a=frames-2;
        out[i]=mono[a]*(1-frac)+mono[a+1]*frac;
    }
    free(raw);free(mono);
    if(count<2){free(out);return -1;}
    snprintf(r->sample_names[slot],SAMPLE_NAME,"%s",name);
    r->sample_lengths[slot]=(int)count;r->samples[slot]=out;return slot;
}
static void bind_sample(rack_t *r,int track,int pad,int slot){
    if(track<0||track>=RACK_TRACKS||pad<0||pad>=DRUM_PADS)return;
    if(slot<0||slot>=SAMPLE_SLOTS||!r->samples[slot])slot=-1;
    r->sample_map[track][pad]=(signed char)slot;
    r->sample_ranges[track][pad][0]=0;r->sample_ranges[track][pad][1]=10000;
    r->track[track]->sample_data[pad]=slot>=0?r->samples[slot]:NULL;
    r->track[track]->sample_length[pad]=slot>=0?r->sample_lengths[slot]:0;
}
static void bind_sample_range(rack_t *r,int track,int pad,int slot,int start,int end){
    bind_sample(r,track,pad,slot);
    if(slot<0||slot>=SAMPLE_SLOTS||!r->samples[slot]||start<0||end>10000||end<=start)return;
    int n=r->sample_lengths[slot],a=(int)((int64_t)n*start/10000),b=(int)((int64_t)n*end/10000);
    if(b-a<2){bind_sample(r,track,pad,-1);return;}
    r->sample_ranges[track][pad][0]=(uint16_t)start;r->sample_ranges[track][pad][1]=(uint16_t)end;
    r->track[track]->sample_data[pad]=r->samples[slot]+a;r->track[track]->sample_length[pad]=b-a;
}
#define RESAMPLE_FRAMES (44100*8)
static void wav_u16(FILE *f,unsigned v){fputc(v&255,f);fputc((v>>8)&255,f);}
static void wav_u32(FILE *f,unsigned v){wav_u16(f,v);wav_u16(f,v>>16);}
static int save_resample(rack_t *r){
    if(!r->resample_data||r->resample_frames<128)return -1;
    char name[SAMPLE_NAME],path[640];FILE *f=NULL;
    for(unsigned n=0;n<100;n++){
      snprintf(name,sizeof(name),"resample_%lu_%u.wav",(unsigned long)time(NULL),n);
      if(snprintf(path,sizeof(path),"%s/%s",r->sample_dir,name)>=(int)sizeof(path))return -1;
      f=fopen(path,"wbx");if(f)break;
    }
    if(!f)return -1;
    unsigned bytes=r->resample_frames*2;
    fwrite("RIFF",1,4,f);wav_u32(f,36+bytes);fwrite("WAVEfmt ",1,8,f);wav_u32(f,16);
    wav_u16(f,1);wav_u16(f,1);wav_u32(f,44100);wav_u32(f,88200);wav_u16(f,2);wav_u16(f,16);
    fwrite("data",1,4,f);wav_u32(f,bytes);
    int ok=fwrite(r->resample_data,sizeof(int16_t),r->resample_frames,f)==r->resample_frames;
    if(fclose(f)!=0)ok=0;
    return ok?sample_cache_load(r,name):-1;
}
static void *project_worker(void *arg){
    rack_t *r=arg;char last[640],named[640];
    snprintf(last,sizeof(last),"%s/last.atp",r->project_dir);
    FILE *existing=fopen(last,"rb");
    if(existing){fclose(existing);atomic_store(&r->project_last,1);}
    const struct timespec pause={0,20000000};
    while(!atomic_load(&r->project_stop)||atomic_load(&r->project_job)==1){
        if(atomic_exchange(&r->startup_pref_dirty,0)){
            char pref[640];snprintf(pref,sizeof(pref),"%s/startup.conf",r->project_dir);
            if(mkdir(r->project_dir,0755)==0||errno==EEXIST){
              FILE *f=fopen(pref,"w");if(f){fprintf(f,"%d\n",r->startup_last);fclose(f);}
            }
        }
        if(atomic_load(&r->sample_job)==4){
            r->sample_result=save_resample(r);
            atomic_store(&r->sample_job,r->sample_result>=0?2:3);
        }
        if(atomic_load(&r->sample_job)==1){
            r->sample_result=sample_cache_load(r,r->sample_request);
            atomic_store(&r->sample_job,r->sample_result>=0?2:3);
        }
        int job=atomic_load(&r->project_job);
        if(job==1){
            int ok=mkdir(r->project_dir,0755)==0||errno==EEXIST;
            snprintf(named,sizeof(named),"%s/%s-%08x.atp",r->project_dir,r->project->name,r->project->id);
            if(ok)ok=project_write(named,r->project)&&project_write(last,r->project);
            atomic_store(&r->project_error,!ok);
            if(ok)atomic_store(&r->project_last,1);
            atomic_store(&r->project_job,0);
        }else if(job==2){
            FILE *f=fopen(last,"rb");memset(r->project,0,sizeof(*r->project));
            size_t got=f?fread(r->project,1,sizeof(*r->project),f):0;
            int ok=(got==project_version_size(r->project->version));
            if(f)fclose(f);
            if(ok){
                for(size_t i=0;i<sizeof(r->project->name)&&r->project->name[i];i++){
                    char c=r->project->name[i];
                    if(!((c>='A'&&c<='Z')||(c>='a'&&c<='z')||(c>='0'&&c<='9')||c==' ')){ok=0;break;}
                }
            }
            if(ok)ok=!memcmp(r->project->magic,"ATOPROJ",8)&&
                    r->project->size==project_version_size(r->project->version)&&r->project->checksum==project_checksum(r->project)&&
                r->project->name[sizeof(r->project->name)-1]==0;
            if(ok&&r->project->version>=4){
                unsigned char used[SAMPLE_SLOTS]={0};
                for(int t=0;t<RACK_TRACKS;t++)for(int pad=0;pad<DRUM_PADS;pad++){
                    int slot=r->project->sample_map[t][pad];if(slot>=0&&slot<SAMPLE_SLOTS)used[slot]=1;
                }
                for(int i=0;i<SAMPLE_SLOTS;i++)if(used[i]){
                    const char *name=i<16?r->project->sample_names[i]:r->project->extra_sample_names[i-16];
                    if(name[0])sample_cache_load(r,name);
                }
            }
            atomic_store(&r->project_error,!ok);
            atomic_store(&r->project_job,ok?3:0);
        }
        nanosleep(&pause,NULL);
    }
    return NULL;
}
static void project_capture(rack_t *r){
    project_t *p=r->project;memset(p,0,sizeof(*p));
    memcpy(p->magic,"ATOPROJ",8);p->version=29;memcpy(p->insert_lock,r->insert_lock,sizeof(p->insert_lock));memcpy(p->insert_mask,r->insert_mask,sizeof(p->insert_mask));for(int t=0;t<RACK_TRACKS;t++){p->loop_mode[t]=r->loops[t].mode;p->loop_source[t]=r->loops[t].source;p->voice_filter_mode[t]=r->track[t]->filter_mode;}memcpy(p->mixer_pan,r->mixer_pan,sizeof(p->mixer_pan));memcpy(p->mixer_solo,r->mixer_solo,sizeof(p->mixer_solo));memcpy(p->mixer_output,r->mixer_output,sizeof(p->mixer_output));memcpy(p->mastering,r->mastering.p,sizeof(p->mastering));memcpy(p->mastering_extras,r->mastering.extra,sizeof(p->mastering_extras));p->size=sizeof(*p);p->performance=r->performance;memcpy(p->morph,r->morph,sizeof(p->morph));memcpy(p->ghost_clips,r->ghost_clips,sizeof(p->ghost_clips));memcpy(p->morph_base,r->morph_base,sizeof(p->morph_base));for(int t=0;t<RACK_TRACKS;t++)memcpy(p->drum_root_scale[t],r->track[t]->drum_root_scale,sizeof(p->drum_root_scale[t]));
    memcpy(p->morph_mix,r->morph_mix,sizeof(p->morph_mix));memcpy(p->morph_direct,r->morph_direct,sizeof(p->morph_direct));
    memcpy(&p->oracle_fx,&r->oracle_fx,sizeof(p->oracle_fx));
    memcpy(p->master_filter,r->master_filter,sizeof(p->master_filter));p->master_mod=r->master_mod;memcpy(p->filter_lock,r->filter_lock,sizeof(p->filter_lock));
    memcpy(p->side_routes,r->side_routes,sizeof(p->side_routes));
    memcpy(p->inserts,r->inserts,sizeof(p->inserts));memcpy(p->beat_repeat,r->beat_repeat,sizeof(p->beat_repeat));memcpy(p->beat_repeat_lock,r->beat_repeat_lock,sizeof(p->beat_repeat_lock));
    p->crossfade_position=r->crossfade_position;p->crossfade_enabled=r->crossfade_enabled;
    memcpy(p->crossfade_side,r->crossfade_side,sizeof(p->crossfade_side));
    memcpy(p->sample_ranges,r->sample_ranges,sizeof(p->sample_ranges));
    memcpy(p->sample_map,r->sample_map,sizeof(p->sample_map));
    memcpy(p->sample_names,r->sample_names,sizeof(p->sample_names));
    memcpy(p->extra_sample_names,r->sample_names+16,sizeof(p->extra_sample_names));
    snprintf(p->name,sizeof(p->name),"%s",r->project_name);
    p->id=r->project_id;p->focus=r->focus;
    memcpy(p->muted,r->muted,sizeof(p->muted));memcpy(p->gain,r->gain,sizeof(p->gain));
    memcpy(p->synth_preset,r->synth_preset,sizeof(p->synth_preset));memcpy(p->kit_preset,r->kit_preset,sizeof(p->kit_preset));
    memcpy(p->master,r->master,sizeof(p->master));memcpy(p->master_lock,r->master_lock,sizeof(p->master_lock));
    memcpy(p->master_mask,r->master_mask,sizeof(p->master_mask));
    for(int i=0;i<RACK_TRACKS;i++){
        aftertime_state_t *s=r->track[i];p->groove=s->groove;p->full_velocity=s->full_velocity;p->quant_grid=s->quant_grid;p->quant_strength=s->quant_strength;
        p->click_on=r->click_on;p->click_level=r->click_level;p->arp_mode[i]=s->arp_mode;p->arp_rate[i]=s->arp_rate;
        project_capture_track(&p->tracks[i],s);memcpy(p->trig[i],s->trig,sizeof(s->trig));memcpy(p->trig_ex[i],s->trig_ex,sizeof(s->trig_ex));
        p->spectral[i]=s->spectral;p->drum_ext[i]=s->drum_ext;p->orbit_sync[i]=s->orbit_sync;
        p->semitone_mode[i]=s->semitone_mode;p->osc2_semitones[i]=s->osc2_semitones;p->voice_mode[i]=s->voice_mode;
        memcpy(p->drum_waves[i],s->drum_waves,sizeof(s->drum_waves));
        memcpy(p->drum_fx[i],s->drum_fx,sizeof(s->drum_fx));
        memcpy(p->pad_fx[i],s->pad_fx,sizeof(s->pad_fx));
        memcpy(p->pad_pitches[i],s->pad_pitches,sizeof(s->pad_pitches));
        memcpy(p->drum_fold[i],s->drum_fold,sizeof(s->drum_fold));
        memcpy(p->fold_lock[i],s->fold_lock,sizeof(s->fold_lock));
        memcpy(p->fold_mask[i],s->fold_mask,sizeof(s->fold_mask));
        memcpy(p->pad_filter[i],s->pad_filter,sizeof(s->pad_filter));
        memcpy(p->pad_filter_lock[i],s->pad_filter_lock,sizeof(s->pad_filter_lock));
        memcpy(p->pad_filter_mask[i],s->pad_filter_mask,sizeof(s->pad_filter_mask));
        memcpy(p->pad_env[i],s->pad_env,sizeof(s->pad_env));
        memcpy(p->pad_env_lock[i],s->pad_env_lock,sizeof(s->pad_env_lock));
        memcpy(p->pad_env_mask[i],s->pad_env_mask,sizeof(s->pad_env_mask));
        memcpy(p->pad_lfo[i],s->pad_lfo,sizeof(s->pad_lfo));
        memcpy(p->pad_lfo_lock[i],s->pad_lfo_lock,sizeof(s->pad_lfo_lock));
        memcpy(p->pad_lfo_mask[i],s->pad_lfo_mask,sizeof(s->pad_lfo_mask));
        p->key_settings[i][0]=s->key_layout;p->key_settings[i][1]=s->key_octave;
        p->key_settings[i][2]=s->key_root;p->key_settings[i][3]=s->key_scale;
    }
    p->checksum=project_checksum(p);
}
/* Versions before 27 used the original four-mode order LP / HP / BP / notch.
   The expanded palette keeps those responses but places BP before HP. */
static float filter_mode_legacy_to_eight(float value){
    static const int remap[4]={0,2,1,3};
    int old=(int)lrintf(clamp01(value)*3.0f);
    if(old<0)old=0;
    if(old>3)old=3;
    return (float)remap[old]/7.0f;
}
static void project_apply(rack_t *r){
    r->undo_count=0;r->redo_count=0;r->browse_valid=0;
    project_t *p=r->project;
    r->crossfade_position=p->version>=20&&isfinite(p->crossfade_position)?clamp01(p->crossfade_position):.5f;
    r->crossfade_enabled=p->version>=20&&!!p->crossfade_enabled;
    for(int t=0;t<RACK_TRACKS;t++)r->crossfade_side[t]=p->version>=20&&p->crossfade_side[t]>=0&&p->crossfade_side[t]<=2?p->crossfade_side[t]:(t%2+1);
    if(p->version>=10)memcpy(r->morph,p->morph,sizeof(r->morph));else memset(r->morph,0,sizeof(r->morph));
    if(p->version>=28)memcpy(r->morph_base,p->morph_base,sizeof(r->morph_base));else memset(r->morph_base,0,sizeof(r->morph_base));
    memset(r->morph_mix,0,sizeof(r->morph_mix));memset(r->morph_direct,0,sizeof(r->morph_direct));
    if(p->version>=11){memcpy(r->morph_mix,p->morph_mix,sizeof(r->morph_mix));memcpy(r->morph_direct,p->morph_direct,sizeof(r->morph_direct));}
    if(p->version>=9)memcpy(&r->oracle_fx,&p->oracle_fx,sizeof(r->oracle_fx));
    else oracle_fx_defaults(r);
    r->return_dirty=1;memset(r->return_tail,0,sizeof(r->return_tail));for(int b=0;b<2;b++)gm_rev_reset(r->return_rev[b]);
    memset(r->return_state,0,2*sizeof(*r->return_state));memset(r->grey_state,0,sizeof(*r->grey_state));
    memset(r->insert_mask,0,sizeof(r->insert_mask));
    if(p->version>=13){memcpy(r->insert_lock,p->insert_lock,sizeof(r->insert_lock));memcpy(r->insert_mask,p->insert_mask,sizeof(r->insert_mask));}
    mastering_defaults(&r->mastering);if(p->version>=13)memcpy(r->mastering.p,p->mastering,sizeof(p->mastering));
    for(int t=0;t<RACK_TRACKS;t++){
      r->loops[t].mode=p->version>=13&&p->loop_mode[t]>=0&&p->loop_mode[t]<=2?p->loop_mode[t]:0;
      r->loops[t].source=p->version>=13?!!p->loop_source[t]:0;r->loops[t].recording=r->loops[t].playing=0;r->loops[t].frames=r->loops[t].pos=0;
      r->mixer_pan[t]=p->version>=13?clamp01(p->mixer_pan[t]):.5f;
      r->mixer_solo[t]=p->version>=13?!!p->mixer_solo[t]:0;
      r->mixer_output[t]=p->version>=13&&p->mixer_output[t]>=0&&p->mixer_output[t]<=2?p->mixer_output[t]:0;
    }
    if(p->version>=12)r->performance=p->performance;else perf_sequence_init(&r->performance);
    if(p->version>=21)memcpy(r->ghost_clips,p->ghost_clips,sizeof(r->ghost_clips));
    else for(int c=0;c<GHOST_CLIPS;c++)ghost_clip_init(&r->ghost_clips[c]);
    memset(r->ghost_active,0,sizeof(r->ghost_active));memset(r->ghost_clock,0,sizeof(r->ghost_clock));memset(r->ghost_step,0,sizeof(r->ghost_step));
    r->ghost_record_armed=0;
    for(int lane=0;lane<2;lane++){r->ghost_selected[lane]=0;r->perf_note_held[lane]=-1;}
    r->perf_manual[0].preset=r->perf_manual[1].preset=-1;
    if(p->version>=5){memcpy(r->master_filter,p->master_filter,sizeof(r->master_filter));r->master_mod=p->master_mod;memcpy(r->filter_lock,p->filter_lock,sizeof(r->filter_lock));}
    else {float f[4]={.95f,.1f,0,0};memcpy(r->master_filter,f,sizeof(f));master_mod_defaults(&r->master_mod);memset(r->filter_lock,0,sizeof(r->filter_lock));}
    if(p->version<27&&p->version>=5){
        r->master_filter[2]=filter_mode_legacy_to_eight(r->master_filter[2]);
        for(int t=0;t<RACK_TRACKS;t++)for(int step=0;step<SEQ_STEPS;step++)
            r->filter_lock[t][step][2]=filter_mode_legacy_to_eight(r->filter_lock[t][step][2]);
    }
    memset(&r->mod_runtime,0,sizeof(r->mod_runtime));
    if(p->version>=4)memcpy(r->inserts,p->inserts,sizeof(r->inserts));
    else for(int t=0;t<RACK_TRACKS;t++)for(int j=0;j<INSERT_COUNT;j++)r->inserts[t][j]=(insert_config_t){0,.5f,.5f,.5f,.35f,.4f};
    if(p->version>=25){memcpy(r->beat_repeat,p->beat_repeat,sizeof(r->beat_repeat));memcpy(r->beat_repeat_lock,p->beat_repeat_lock,sizeof(r->beat_repeat_lock));}
    else {for(int t=0;t<RACK_TRACKS;t++)for(int j=0;j<INSERT_COUNT;j++)r->beat_repeat[t][j]=beat_repeat_default();memset(r->beat_repeat_lock,0,sizeof(r->beat_repeat_lock));}
    memset(r->insert_state,0,RACK_TRACKS*INSERT_COUNT*sizeof(insert_state_t));
    if(p->version>=4)memcpy(r->side_routes,p->side_routes,sizeof(r->side_routes));
    else memset(r->side_routes,0,sizeof(r->side_routes));
    memset(r->side_env,0,sizeof(r->side_env));
    r->project_id=p->id;r->focus=(p->focus>=0&&p->focus<RACK_TRACKS)?p->focus:0;r->running=0;r->transport_seconds=0;
    memcpy(r->muted,p->muted,sizeof(r->muted));memcpy(r->gain,p->gain,sizeof(r->gain));
    memcpy(r->synth_preset,p->synth_preset,sizeof(r->synth_preset));memcpy(r->kit_preset,p->kit_preset,sizeof(r->kit_preset));
    memcpy(r->master,p->master,sizeof(r->master));memcpy(r->master_lock,p->master_lock,sizeof(r->master_lock));
    memcpy(r->master_mask,p->master_mask,sizeof(r->master_mask));
    for(int i=0;i<RACK_TRACKS;i++){
        aftertime_state_t *s=r->track[i];project_apply_track(s,&p->tracks[i]);
        if(p->version>=28)memcpy(s->drum_root_scale,p->drum_root_scale[i],sizeof(s->drum_root_scale));
        else for(int pad=0;pad<DRUM_PADS;pad++)s->drum_root_scale[pad]=1.0f;
        s->filter_mode=p->version>=26&&p->voice_filter_mode[i]>=0&&p->voice_filter_mode[i]<8?p->voice_filter_mode[i]:4;
        s->pipe_organ=r->synth_preset[i]>=FACTORY_PIPE_ORGAN_START&&r->synth_preset[i]<FACTORY_PIPE_ORGAN_END;
        if(p->version>=22)s->orbit_sync=!!p->orbit_sync[i];
        if(p->version>=15)memcpy(s->trig,p->trig[i],sizeof(s->trig));
        s->quant_grid=p->version>=18&&p->quant_grid>=0&&p->quant_grid<=5?p->quant_grid:0;s->quant_strength=p->version>=18?clamp01(p->quant_strength):1;
        s->groove=p->version>=17?clamp01(p->groove):0;s->full_velocity=p->version>=17?!!p->full_velocity:0;
        s->arp_mode=p->version>=17?p->arp_mode[i]%12:0;s->arp_rate=p->version>=17?p->arp_rate[i]%5:2;
        if(p->version>=17){r->click_on=!!p->click_on;r->click_level=clamp01(p->click_level);}
        if(p->version>=16)memcpy(s->trig_ex,p->trig_ex[i],sizeof(s->trig_ex));
        else for(int l=0;l<2;l++)for(int j=0;j<SEQ_STEPS;j++){s->trig_ex[l][j][0]=0;s->trig_ex[l][j][1]=s->trig_ex[l][j][2]=100;}
        if(p->version>=15)memcpy(r->mastering.extra,p->mastering_extras,sizeof(p->mastering_extras));
        if(p->version>=14){s->semitone_mode=!!p->semitone_mode[i];s->osc2_semitones=fmaxf(-24,fminf(24,roundf(p->osc2_semitones[i])));}s->voice_mode=p->version>=23?(p->voice_mode[i]&3):0;
        if(p->version>=12)memcpy(s->pad_fx,p->pad_fx[i],sizeof(s->pad_fx));
        else for(int j=0;j<DRUM_PADS;j++){s->pad_fx[j][0]=s->pad_fx[j][1]=.5f;s->pad_fx[j][2]=s->pad_fx[j][3]=0;}

        if(p->version>=7)memcpy(s->pad_pitches,p->pad_pitches[i],sizeof(s->pad_pitches));
        else memset(s->pad_pitches,0,sizeof(s->pad_pitches));
        if(p->version>=8){
            memcpy(s->drum_fold,p->drum_fold[i],sizeof(s->drum_fold));
            memcpy(s->fold_lock,p->fold_lock[i],sizeof(s->fold_lock));
            memcpy(s->fold_mask,p->fold_mask[i],sizeof(s->fold_mask));
        }else{
            memset(s->fold_mask,0,sizeof(s->fold_mask));
            for(int j=0;j<DRUM_PADS;j++){s->drum_fold[j][0]=.3f;s->drum_fold[j][1]=.5f;s->drum_fold[j][2]=0;s->drum_fold[j][3]=.5f;}
        }
        if(p->version>=24){
            memcpy(s->pad_filter,p->pad_filter[i],sizeof(s->pad_filter));
            memcpy(s->pad_filter_lock,p->pad_filter_lock[i],sizeof(s->pad_filter_lock));
            memcpy(s->pad_filter_mask,p->pad_filter_mask[i],sizeof(s->pad_filter_mask));
            if(p->version<27){
                for(int pad=0;pad<DRUM_PADS;pad++)s->pad_filter[pad][2]=filter_mode_legacy_to_eight(s->pad_filter[pad][2]);
                for(int step=0;step<SEQ_STEPS;step++)for(int pad=0;pad<DRUM_PADS;pad++)
                    s->pad_filter_lock[step][pad][2]=filter_mode_legacy_to_eight(s->pad_filter_lock[step][pad][2]);
            }
        }else{
            memset(s->pad_filter_lock,0,sizeof(s->pad_filter_lock));memset(s->pad_filter_mask,0,sizeof(s->pad_filter_mask));
            for(int j=0;j<DRUM_PADS;j++){s->pad_filter[j][0]=.98f;s->pad_filter[j][1]=.08f;s->pad_filter[j][2]=0;}
        }
        if(p->version>=29){
            memcpy(s->pad_env,p->pad_env[i],sizeof(s->pad_env));memcpy(s->pad_env_lock,p->pad_env_lock[i],sizeof(s->pad_env_lock));memcpy(s->pad_env_mask,p->pad_env_mask[i],sizeof(s->pad_env_mask));
            memcpy(s->pad_lfo,p->pad_lfo[i],sizeof(s->pad_lfo));memcpy(s->pad_lfo_lock,p->pad_lfo_lock[i],sizeof(s->pad_lfo_lock));memcpy(s->pad_lfo_mask,p->pad_lfo_mask[i],sizeof(s->pad_lfo_mask));
        }else pad_mod_defaults(s);
        if(p->version>=6){
            memcpy(s->drum_waves,p->drum_waves[i],sizeof(s->drum_waves));
            memcpy(s->drum_fx,p->drum_fx[i],sizeof(s->drum_fx));
        }else{
            memset(s->drum_waves,255,sizeof(s->drum_waves));
            const float defaults[5]={.65f,.55f,.25f,.35f,.65f};
            memcpy(s->drum_fx,defaults,sizeof(defaults));
        }
        if(p->version>=3){s->spectral=p->spectral[i];s->drum_ext=p->drum_ext[i];}
        else {spectral_init(&s->spectral);memset(&s->drum_ext,0,sizeof(s->drum_ext));}
        if(p->version>=2){
            const int *k=p->key_settings[i];
            s->key_layout=s->engine_mode?4:(k[0]>=0&&k[0]<=11&&k[0]!=4?k[0]:0);
            s->key_octave=k[1]>=-2&&k[1]<=2?k[1]:0;
            s->key_root=k[2]>=0&&k[2]<12?k[2]:0;s->key_scale=k[3]>=0&&k[3]<128?k[3]:0;
        }else s->key_layout=s->engine_mode?4:0;
    }
    for(int t=0;t<RACK_TRACKS;t++)for(int d=0;d<DRUM_PADS;d++){
        int old=p->version>=4?p->sample_map[t][d]:-1,slot=-1;
        if(old>=0&&old<SAMPLE_SLOTS){
            for(int k=0;k<SAMPLE_SLOTS;k++)if(r->samples[k]&&!strncmp(r->sample_names[k],old<16?p->sample_names[old]:p->extra_sample_names[old-16],SAMPLE_NAME)){slot=k;break;}
        }
        if(p->version>=19&&p->sample_ranges[t][d][1]>p->sample_ranges[t][d][0])
            bind_sample_range(r,t,d,slot,p->sample_ranges[t][d][0],p->sample_ranges[t][d][1]);
        else bind_sample(r,t,d,slot);
    }
    memset(r->delay_l,0,MASTER_DELAY*sizeof(float));memset(r->delay_r,0,MASTER_DELAY*sizeof(float));gm_rev_reset(r->reverb);
    r->master_dirty=1;snprintf(r->project_name,sizeof(r->project_name),"%s",p->name);
    r->project_active=1;r->project_dirty=0;
}
static void project_request_save(rack_t *r){
    if(!r->project_thread_started||!r->project_active||atomic_load(&r->project_job)!=0)return;
    project_capture(r);atomic_store(&r->project_error,0);atomic_store(&r->project_job,1);
    r->project_dirty=0;r->project_wait=0;
}
static unsigned project_rand(unsigned *s){*s=*s*1664525u+1013904223u;return *s>>8;}
static float kit_variation(unsigned *seed){
    *seed=*seed*1664525u+1013904223u;
    return (float)((*seed>>16)&65535u)/65535.0f;
}
static float vary_value(float value,float span,unsigned *seed){
    return clamp01(value+(kit_variation(seed)-.5f)*2.0f*span);
}
static void vary_drum_voice(aftertime_state_t *s,int pad,unsigned *seed){
    if(pad<0||pad>=DRUM_PADS)return;
    if(s->sample_data[pad]&&s->sample_length[pad]>1){
        /* Keep the imported audio intact. Variation touches playback, trim
           character, level and pan only; it never swaps or rewrites a file. */
        s->drum_pitch[pad]=vary_value(s->drum_pitch[pad],.075f,seed);
        s->drum_color[pad]=vary_value(s->drum_color[pad],.10f,seed);
        s->pad_extra[pad][0]=vary_value(s->pad_extra[pad][0],.12f,seed);
        s->pad_extra[pad][3]=vary_value(s->pad_extra[pad][3],.16f,seed);
        for(int k=0;k<3;k++)s->drum_fold[pad][k]=vary_value(s->drum_fold[pad][k],.12f,seed);
        return;
    }
    int family=s->drum_model[pad]/4;
    if(family<0||family>3)family=0;
    /* The selected voice stays in its role row while the circuit, articulation
       and timbre move. Kick noise is intentionally kept very low. */
    s->drum_model[pad]=family*4+(int)(project_rand(seed)%4u);
    s->drum_ext.variant[pad]=(unsigned char)(project_rand(seed)%4u);
    s->drum_pitch[pad]=vary_value(s->drum_pitch[pad],family==0?.11f:.16f,seed);
    s->drum_tail[pad]=vary_value(s->drum_tail[pad],.18f,seed);
    s->drum_color[pad]=vary_value(s->drum_color[pad],.20f,seed);
    s->pad_extra[pad][0]=vary_value(s->pad_extra[pad][0],.10f,seed);
    s->pad_extra[pad][1]=vary_value(s->pad_extra[pad][1],.18f,seed);
    const float noise_span=family==0?.025f:family==1?.08f:family==2?.10f:.07f;
    s->pad_extra[pad][2]=vary_value(s->pad_extra[pad][2],noise_span,seed);
    s->drum_fold[pad][0]=vary_value(s->drum_fold[pad][0],.12f,seed);
    s->drum_fold[pad][1]=vary_value(s->drum_fold[pad][1],.10f,seed);
    s->drum_fold[pad][2]=vary_value(s->drum_fold[pad][2],.13f,seed);
}
static void vary_synth_patch(aftertime_state_t *s,unsigned *seed){
    /* A sound-design variation keeps the note map, intervals and sequence,
       nudging timbre around the loaded patch rather than replacing it. */
    s->attack=vary_value(s->attack,.035f,seed);
    s->decay=vary_value(s->decay,.09f,seed);
    s->sustain=vary_value(s->sustain,.08f,seed);
    s->release=vary_value(s->release,.08f,seed);
    s->cutoff=vary_value(s->cutoff,.11f,seed);
    s->resonance=vary_value(s->resonance,.075f,seed);
    s->vibrato=vary_value(s->vibrato,.045f,seed);
    s->drive=vary_value(s->drive,.08f,seed);
    s->fm_depth=vary_value(s->fm_depth,.12f,seed);
    s->fm_ratio=vary_value(s->fm_ratio,.08f,seed);
    s->pulse_width=vary_value(s->pulse_width,.10f,seed);
    s->sub=vary_value(s->sub,.07f,seed);
    s->extra[2]=vary_value(s->extra[2],.13f,seed); /* oscillator blend */
    s->extra[3]=vary_value(s->extra[3],.10f,seed); /* oscillator width */
    s->extra[4]=vary_value(s->extra[4],.12f,seed); /* filter envelope */
    s->extra[5]=vary_value(s->extra[5],.12f,seed); /* filter envelope time */
    s->extra[16]=vary_value(s->extra[16],.12f,seed); /* spectral / table mix */
    s->extra[17]=vary_value(s->extra[17],.10f,seed);
    s->extra[18]=vary_value(s->extra[18],.10f,seed);
    s->extra[19]=vary_value(s->extra[19],.12f,seed);
    s->spectral.mix=vary_value(s->spectral.mix,.12f,seed);
    s->spectral.x=vary_value(s->spectral.x,.10f,seed);
    s->spectral.y=vary_value(s->spectral.y,.10f,seed);
    s->spectral.rate=vary_value(s->spectral.rate,.08f,seed);
}
static void spectral_family(spectral_patch_t *p,unsigned seed){
    spectral_init(p);
    unsigned z=seed*2654435761u+931u;
    int family=seed%6;
    float formant=3.0f+kit_variation(&z)*17.0f;
    p->mix=.16f+kit_variation(&z)*.58f;
    p->x=kit_variation(&z);p->y=kit_variation(&z);
    p->motion=.08f+kit_variation(&z)*.58f;p->rate=.08f+kit_variation(&z)*.58f;
    for(int f=0;f<SPECTRAL_FRAMES;f++)for(int h=0;h<SPECTRAL_PARTIALS;h++){
        float harmonic=(float)(h+1),pos=(float)f/SPECTRAL_FRAMES;
        float a=0;
        switch(family){
        case 0:a=(h%2==0?1.0f:.18f)/powf(harmonic,.85f);break;
        case 1:a=expf(-fabsf(harmonic-(formant+4*sinf(pos*6.283f)))*.46f)*.85f+.22f/harmonic;break;
        case 2:a=(h%3==0?.9f:.20f)/powf(harmonic,.55f);break;
        case 3:a=powf(harmonic,-.48f)*(0.35f+.65f*fabsf(sinf(harmonic*.61f+pos*8)));break;
        case 4:a=(h==0?.8f:0)+.7f*expf(-fabsf(harmonic-(formant+pos*5))*.7f);break;
        default:a=powf(harmonic,-1.25f)*(0.55f+.45f*cosf(harmonic*.8f-pos*7));break;
        }
        p->bins[f][h]=(unsigned char)(clamp01(a)*255.0f+.5f);
    }
}
static void factory_synth_apply(aftertime_state_t *t,unsigned index){
    if(index>=FACTORY_SYNTH_COUNT)return;
    t->pipe_organ=index>=FACTORY_PIPE_ORGAN_START&&index<FACTORY_PIPE_ORGAN_END;
    spectral_family(&t->spectral,index+1);
    char value[40];
    for(unsigned k=0;k<sizeof(factory_synth_keys)/sizeof(factory_synth_keys[0]);k++){
        snprintf(value,sizeof(value),"%.6f",(double)factory_synth[index][k]);
        core_set_param(t,factory_synth_keys[k],value);
    }
    memset(t->lfo,0,sizeof(t->lfo));
    if(index>=116u){
        const float *q=factory_profile[index-116u];
        t->spectral.mix=q[0];t->spectral.x=q[1];t->spectral.y=q[2];
        t->spectral.motion=q[3];t->spectral.rate=q[4];
        t->lfo[0]=(lfo_t){.rate=q[5],.depth=q[6],.target=(int)q[7],.shape=(int)q[8],.sync=(int)q[9]};
        if(t->pipe_organ){
            static const float registration[8][16]={
                {1,.72f,.52f,.38f,.29f,.23f,.19f,.16f,.13f,.11f,.09f,.08f,.07f,.06f,.05f,.04f},
                {1,.72f,.52f,.38f,.29f,.23f,.19f,.16f,.13f,.11f,.09f,.08f,.07f,.06f,.05f,.04f},
                {1,.28f,.12f,.07f,.04f,.025f,.018f,.014f,.011f,.009f,.007f,.006f,.005f,.004f,.003f,.002f},
                {1,.28f,.12f,.07f,.04f,.025f,.018f,.014f,.011f,.009f,.007f,.006f,.005f,.004f,.003f,.002f},
                {1,.62f,.46f,.54f,.32f,.44f,.26f,.34f,.22f,.28f,.18f,.23f,.15f,.19f,.12f,.16f},
                {.22f,.14f,.72f,.12f,.48f,.09f,.34f,.07f,.25f,.055f,.19f,.045f,.15f,.035f,.11f,.03f},
                {1,.72f,.62f,.52f,.44f,.38f,.33f,.29f,.26f,.23f,.20f,.18f,.16f,.14f,.12f,.10f},
                {1,.24f,.12f,.07f,.045f,.032f,.024f,.018f,.014f,.011f,.009f,.007f,.006f,.005f,.004f,.003f}
            };
            unsigned bank=index-FACTORY_PIPE_ORGAN_START;if(bank>7)bank=7;
            for(int f=0;f<SPECTRAL_FRAMES;f++)for(int h=0;h<SPECTRAL_PARTIALS;h++){
                float amp=h<16?registration[bank][h]:registration[bank][15]*powf(.72f,(float)(h-15));
                t->spectral.bins[f][h]=(unsigned char)(clamp01(amp)*255.0f+.5f);
            }
        }
        t->rev++;
        return;
    }
    /* Factory patches blend the oscillator, AKWF surface and partial frames. */
    t->extra[16]=.12f+(float)(index%7)*.105f;
    t->extra[17]=(float)((index*5)%8)/7.0f;
    t->extra[18]=(float)((index*3)%4)/3.0f;
    t->extra[19]=(float)(index%5)*.11f;
    t->extra[20]=.10f+(float)(index%9)*.075f;
    t->extra[21]=(float)(index%4)/3.0f;
    t->rev++;
}
static insert_config_t factory_insert_config(unsigned index,int drums,int j){
    static const int types[8][3]={{1,6,5},{2,4,0},{3,1,4},{6,5,0},{1,2,5},{7,4,0},{3,6,5},{2,7,4}};
    unsigned variant=(index+(drums?2u:0u))%8u;
    insert_config_t q={0,.0f,.4f,.55f,.35f,.35f};
    if(j<3){q.type=types[variant][j];q.mix=drums?.035f+.025f*(float)((index+j*2u)%4u):.12f+.045f*(float)((index+j*2u)%5u);
        q.amount=.25f+.07f*(float)((index/3u+j)%7u);
        q.tone=.35f+.07f*(float)((index/5u+j*2u)%7u);
        q.rate=.22f+.075f*(float)((index+j)%7u);q.feedback=.20f+.055f*(float)((index/2u+j)%7u);}
    return q;
}
static void factory_inserts(rack_t *r,int slot,unsigned index,int drums){
    for(int j=0;j<INSERT_COUNT;j++){
        insert_config_t q=factory_insert_config(index,drums,j);
        if(!drums&&index==FACTORY_UNDERWATER_PIPE_INDEX){
            if(j==0)q=(insert_config_t){23,.56f,.68f,.26f,.10f,.18f};
            else if(j==1)q=(insert_config_t){4,.16f,.18f,.32f,.22f,.10f};
            else if(j==2)q=(insert_config_t){6,.12f,.12f,.48f,.17f,.08f};
            else q=(insert_config_t){0,0,.5f,.5f,.35f,.4f};
        }else if(!drums&&index==FACTORY_HISTORIC_SPRING_INDEX){
            if(j==0)q=(insert_config_t){5,.28f,.42f,.58f,.2f,.16f};
            else q=(insert_config_t){0,0,.5f,.5f,.35f,.4f};
        }else if(!drums&&index==FACTORY_HISTORIC_STEREO_DELAY_INDEX){
            if(j==0)q=(insert_config_t){4,.24f,.62f,.42f,.34f,.34f};
            else if(j==1)q=(insert_config_t){4,.2f,.54f,.62f,.56f,.28f};
            else q=(insert_config_t){0,0,.5f,.5f,.35f,.4f};
        }
        if(r->inserts[slot][j].type!=q.type&&r->insert_state)
            memset(&r->insert_state[slot*INSERT_COUNT+j],0,sizeof(insert_state_t));
        r->inserts[slot][j]=q;
    }
}
static void rack_load_synth(rack_t *r,int slot,unsigned index){
    if(index>=FACTORY_SYNTH_COUNT)return;
    factory_synth_apply(r->track[slot],index);
    /* The Arpeggiated Tones family carries its performance mode as part of the
       preset identity, so selecting an ARP patch starts the arpeggiator. */
    if(index>=FACTORY_ARPEGGIATED_PRESET_START&&index<FACTORY_ARPEGGIATED_PRESET_END){
        aftertime_state_t *s=r->track[slot];s->arp_mode=1;if(s->arp_rate<0||s->arp_rate>4)s->arp_rate=2;
    }
    factory_inserts(r,slot,index,0);
    r->synth_preset[slot]=(int)index;
}
static void factory_kit_apply(aftertime_state_t *s,unsigned index){
    if(index>=FACTORY_KIT_COUNT)return;
    memset(s->drum_waves,255,sizeof(s->drum_waves));
    for(int pad=0;pad<DRUM_PADS;pad++)s->drum_root_scale[pad]=1.0f;
    if(index>=160){
        static const unsigned char objects[4][16]={
            {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15},
            {2,7,6,8,9,10,1,3,5,4,11,0,15,14,13,12},
            {12,13,14,15,3,5,6,7,9,10,11,8,0,1,2,4},
            {1,7,9,15,6,8,10,2,3,5,4,11,14,13,12,0}
        };
        static const float pitches[16]={.30f,.52f,.46f,.66f,.40f,.55f,.61f,.68f,.36f,.73f,.49f,.38f,.52f,.64f,.26f,.44f};
        static const float tails[16]={.36f,.26f,.65f,.75f,.32f,.49f,.58f,.72f,.45f,.70f,.62f,.40f,.28f,.36f,.52f,.31f};
        static const float colors[16]={.20f,.46f,.70f,.84f,.32f,.54f,.60f,.76f,.50f,.88f,.65f,.40f,.58f,.55f,.38f,.52f};
        unsigned kit=index-160;
        s->engine_mode=12;s->drum_engine_choice=11;s->key_layout=4;
        s->drum_level=.94f;s->drum_tune=.5f;s->drum_body=.72f;s->drum_air=.55f;
        s->drum_decay=.42f;s->drum_snap=.62f;s->drum_noise=.42f;
        s->drum_fx[0]=.55f;s->drum_fx[1]=.52f;s->drum_fx[2]=.07f;s->drum_fx[3]=.16f;s->drum_fx[4]=.48f;
        s->drum_send=.04f;s->fx_mix=.04f;
        for(int pad=0;pad<DRUM_PADS;pad++){
            unsigned model=objects[kit][pad%16],bank=(unsigned)pad/16;
            float variation=((float)((pad*13+kit*7)%11)-5.0f)*.009f;
            s->drum_model[pad]=(int)model;s->drum_ext.variant[pad]=(unsigned char)((bank+kit)%4);
            s->drum_pitch[pad]=clamp01(pitches[model]+variation);
            s->drum_tail[pad]=clamp01(tails[model]+variation*1.7f);
            s->drum_color[pad]=clamp01(colors[model]+variation);
            s->pad_extra[pad][0]=.88f+.08f*(float)((pad+kit)%3)/2.0f;
            s->pad_extra[pad][1]=.45f+.12f*(float)((model+kit)%4);
            s->pad_extra[pad][2]=(model>=12?.34f:model==7||model==9||model==15?.23f:.055f);
            s->pad_extra[pad][3]=clamp01(.5f+((float)(pad%4)-1.5f)*.10f);
            s->drum_fold[pad][0]=.12f;s->drum_fold[pad][1]=.5f;s->drum_fold[pad][2]=0;s->drum_fold[pad][3]=.5f;
        }
        s->rev++;return;
    }
    /* Start kits punchy but dry and with clear headroom. Drive and long sends
       remain available as deliberate performance choices. */
    s->drum_fx[0]=.54f+.025f*(float)(index%5);
    s->drum_fx[1]=.48f+.025f*(float)(index%4);
    s->drum_fx[2]=.06f+.025f*(float)(index%6);
    s->drum_fx[3]=.18f+.025f*(float)(index%5);
    s->drum_fx[4]=.48f+.02f*(float)(index%5);
    s->drum_send=.05f+.025f*(float)(index%7);
    s->fx_mix=.06f+.015f*(float)(index%5);
    s->fx_delay=.08f+.025f*(float)(index%8);
    s->fx_feedback=.10f+.025f*(float)(index%6);
    s->fx_space=.08f+.025f*(float)((index/2)%7);
    const char *keys[]={"drum_level","drum_tune","drum_body","drum_air","drum_decay","drum_snap","drum_noise"};
    char value[40];
    for(int i=0;i<7;i++){
        snprintf(value,sizeof(value),"%.6f",(double)(i==0?fmaxf(.85f,factory_kits[index].controls[i]):factory_kits[index].controls[i]));
        core_set_param(s,keys[i],value);
    }
    /* Keep the first 16 pads in four familiar rows: distinct kicks, snare /
       clap voices, hats / cymbals, then percussion. Extra banks offer
       alternate articulations instead of a row of near-duplicate toms. */
    static const float roles[32][8]={
        /* model, exciter, pitch, tail, color, level, sweep, noise */
        {0,0,.30f,.68f,.24f,.94f,.85f,.12f}, /* sub kick */
        {1,1,.46f,.27f,.42f,.90f,.74f,.05f}, /* short punch kick */
        {2,1,.32f,.22f,.73f,.79f,.40f,.035f}, /* driven kick */
        {3,2,.48f,.16f,.63f,.84f,.58f,.05f}, /* membrane kick */
        {4,0,.43f,.42f,.55f,.90f,.62f,.34f}, /* snare */
        {5,1,.61f,.38f,.67f,.87f,.35f,.40f}, /* FM snare */
        {6,2,.73f,.10f,.58f,.81f,.27f,.42f}, /* clap */
        {7,3,.38f,.30f,.66f,.78f,.70f,.16f}, /* rim / brush */
        {8,0,.70f,.05f,.83f,.77f,.22f,.30f}, /* closed hat */
        {9,1,.63f,.42f,.65f,.73f,.30f,.36f}, /* open hat */
        {10,2,.42f,.62f,.47f,.72f,.21f,.24f}, /* ride */
        {11,3,.58f,.30f,.71f,.75f,.41f,.24f}, /* shaker */
        {13,0,.48f,.15f,.29f,.82f,.18f,.035f}, /* wood */
        {14,1,.71f,.42f,.72f,.79f,.32f,.055f}, /* bell */
        {12,2,.37f,.32f,.41f,.86f,.42f,.08f}, /* one low tom */
        {15,3,.79f,.24f,.83f,.80f,.75f,.38f}, /* glitch */
        {1,1,.22f,.35f,.34f,.96f,.98f,.025f}, /* short rubber kick */
        {3,0,.18f,.74f,.19f,.92f,.57f,.02f}, /* long sub */
        {2,3,.39f,.42f,.80f,.89f,.70f,.035f}, /* saturated kick */
        {3,2,.52f,.13f,.66f,.84f,.75f,.04f}, /* click impact */
        {5,0,.47f,.21f,.40f,.88f,.70f,.22f}, /* tight snare */
        {7,1,.42f,.58f,.72f,.82f,.31f,.32f}, /* long snare */
        {4,2,.67f,.15f,.82f,.85f,.57f,.14f}, /* metallic rim */
        {6,3,.31f,.42f,.49f,.80f,.75f,.30f}, /* clap burst */
        {9,0,.64f,.08f,.94f,.78f,.11f,.28f}, /* closed metal */
        {8,2,.53f,.32f,.62f,.77f,.18f,.30f}, /* pedal hat */
        {11,1,.37f,.72f,.58f,.74f,.12f,.24f}, /* cymbal wash */
        {10,3,.78f,.19f,.86f,.70f,.49f,.20f}, /* shaker tick */
        {12,0,.33f,.09f,.22f,.85f,.25f,.025f}, /* low wood */
        {15,1,.62f,.55f,.63f,.78f,.38f,.05f}, /* resonant bell */
        {14,2,.29f,.36f,.31f,.85f,.65f,.05f}, /* low tom */
        {13,3,.86f,.12f,.72f,.81f,.72f,.28f}  /* digital tick */
    };
    /* Each additional bank is an alternate set of complementary roles.
       The first bank stays consistent for live playing across kits. */
    static const unsigned char bank_roles[5][16]={
        {16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31},
        {3,16,17,31,22,20,5,23,25,24,9,27,13,28,14,15},
        {18,2,19,31,21,4,6,23,8,25,26,11,12,29,30,3},
        {17,16,10,15,20,7,22,5,24,9,26,27,28,13,14,31},
        {1,18,19,3,4,21,22,23,8,25,10,27,12,29,30,15}
    };
    /* Character profiles emphasize excitation and decay rather than
       transposing a single oscillator through the kit. */
    static const float profiles[8][5]={
        {.38f,.68f,.20f,.73f,.30f}, /* dry room */
        {.62f,.88f,.30f,.81f,.52f}, /* industrial */
        {.78f,.76f,.38f,.58f,.35f}, /* bright alloy */
        {.30f,.54f,.48f,.65f,.66f}, /* heavy circuit */
        {.57f,.91f,.18f,.93f,.44f}, /* broken radio */
        {.47f,.75f,.63f,.44f,.28f}, /* cavern */
        {.82f,.83f,.24f,.89f,.62f}, /* digital grit */
        {.40f,.64f,.35f,.53f,.22f}  /* soft machine */
    };
    /* Assign a character to each named kit family. Keep adjacent variants
       together so browsing a family gives related processing choices. */
    static const unsigned char early_family[12]={1,2,6,0,2,6,5,4,2,7,3,4};
    static const unsigned char named_family[12]={0,6,1,5,1,4,6,2,3,6,5,4};
    static const unsigned char extended_family[24]={3,1,6,0,2,7,4,7,2,3,6,5,0,1,4,6,2,5,4,0,1,5,6,2};
    unsigned family=index<16?index/2:index<28?early_family[index-16]:
        index<64?named_family[(index-28)/3]:extended_family[(index-64)/4];
    unsigned kit_variant=index<16?index%2:index<28?index%4:index<64?(index-28)%3:(index-64)%4;
    const float *profile=profiles[family];
    s->drum_air=profile[0];s->drum_noise=.08f+profile[1]*.24f;s->drum_decay=profile[2];
    s->drum_snap=profile[3];s->drum_body=1-profile[0]*.55f;
    /* The kit bus starts close to clean. Per-pad distortion and bus Drive are
       deliberate colors users can add; defaults should preserve kick attack. */
    s->drum_fx[2]=clamp01(.025f+profile[4]*.08f+kit_variant*.01f);
    s->drum_fx[3]=clamp01(.48f+family*.015f+kit_variant*.01f);
    unsigned seed=0x61732u+index*7919u;
    /* Factory kits now share one track architecture: each pad chooses its
       own machine, while kit identity lives in those machines, their voice
       settings, wavetable/fold assignments and insert effects. */
    static const int kit_engines[8]={11,11,11,11,11,11,11,11};
    s->engine_mode=kit_engines[family];
    s->drum_engine_choice=s->engine_mode-1;s->key_layout=4;
    for(int pad=0;pad<DRUM_PADS;pad++){
        int bank=pad/16,cell=pad%16,col=cell%4;
        int role=bank?bank_roles[bank-1][cell]:cell;
        const float *q=roles[role];
        const float *anchor=factory_kits[index].voices[(int)q[0]/4];
        float variation=kit_variation(&seed)-.5f;
        int model=(int)q[0],variant=(int)q[1];
        if(bank>1)variant=(variant+bank/2)%4;
        s->drum_model[pad]=model;s->drum_ext.variant[pad]=(unsigned char)variant;
        s->drum_pitch[pad]=clamp01(q[2]+(anchor[1]-.5f)*.20f+variation*(bank?.18f:.035f));
        s->drum_tail[pad]=clamp01(q[3]+(anchor[2]-.5f)*.22f+variation*(bank?.22f:.04f));
        s->drum_color[pad]=clamp01(profile[0]*.40f+q[4]*.60f+variation*.08f);
        s->drum_tail[pad]=clamp01(q[3]*(.64f+profile[2])+kit_variant*.025f);
        s->drum_ext.variant[pad]=(unsigned char)((s->drum_ext.variant[pad]+index%2)%4);
        s->pad_extra[pad][0]=q[5];
        s->pad_extra[pad][1]=clamp01(q[6]+variation*.16f);
        static const float noise_levels[32]={.025f,.035f,.035f,.05f,.28f,.34f,.38f,.14f,
            .30f,.36f,.24f,.24f,.035f,.055f,.08f,.36f,
            .02f,.02f,.03f,.035f,.20f,.30f,.13f,.28f,
            .28f,.30f,.24f,.20f,.025f,.05f,.05f,.28f};
        s->pad_extra[pad][2]=clamp01(noise_levels[role]+variation*.018f);
        s->pad_extra[pad][3]=clamp01(.5f+((float)col-1.5f)*.12f+variation*.08f);
        memset(s->drum_waves[pad],255,3);
        /* Selected roles use a scanned pair of factory tables. All roles
           can be assigned tables in Drum Waves. */
        if(role%4==3||index%4==2){
            s->drum_waves[pad][0]=(unsigned char)((role*7+index)%32);
            s->drum_waves[pad][1]=(unsigned char)((role*11+index*3+5)%32);
            s->drum_waves[pad][2]=(unsigned char)((role+index)%8);
        }
        s->drum_fold[pad][0]=.15f+.065f*(float)((index+role)%9);
        s->drum_fold[pad][1]=.40f+.05f*(float)((index+col)%5);
        s->drum_fold[pad][2]=(role%4==0)?0.04f:
            .18f+.065f*(float)((index+role)%8);
        s->drum_fold[pad][3]=.35f+.05f*(float)(index%6);

    }
    s->rev++;
}
static void rack_load_kit(rack_t *r,int slot,unsigned index){
    if(index>=FACTORY_KIT_COUNT)return;
    factory_kit_apply(r->track[slot],index);
    for(int pad=0;pad<DRUM_PADS;pad++){
        r->track[slot]->sample_data[pad]=NULL;r->track[slot]->sample_length[pad]=0;
        r->sample_map[slot][pad]=-1;
    }
    factory_inserts(r,slot,index,1);
    r->kit_preset[slot]=(int)index;
}
static void project_new(rack_t *r){
    memset(r->morph,0,sizeof(r->morph));
    memset(r->morph_base,0,sizeof(r->morph_base));
    memset(r->morph_mix,0,sizeof(r->morph_mix));memset(r->morph_direct,0,sizeof(r->morph_direct));
    memset(r->beat_repeat_lock,0,sizeof(r->beat_repeat_lock));
    for(int i=0;i<RACK_TRACKS;i++)for(int j=0;j<INSERT_COUNT;j++)r->beat_repeat[i][j]=beat_repeat_default();
    oracle_fx_defaults(r);
    memset(r->return_state,0,2*sizeof(*r->return_state));
    memset(r->grey_state,0,sizeof(*r->grey_state));
    memset(r->return_tail,0,sizeof(r->return_tail));
    for(int b=0;b<2;b++)gm_rev_reset(r->return_rev[b]);
    r->undo_count=0;r->redo_count=0;r->browse_valid=0;
    static const char *first[]={"Cobalt","Quiet","Lunar","Amber","Glass","Violet","Solar","Polar","Hidden","Echo","Silver","Electric"};
    static const char *second[]={"Transit","Reef","Signal","Orbit","Delta","Chamber","Garden","Relay","Field","Circuit","Current","Bloom"};
    struct timespec now;timespec_get(&now,TIME_UTC);
    unsigned seed=++r->project_seed+(unsigned)now.tv_sec+(unsigned)now.tv_nsec;
    unsigned pick=project_rand(&seed);r->project_id=(unsigned)now.tv_nsec^(unsigned)now.tv_sec^(++r->project_seed*2654435761u);
    struct tm date;time_t seconds=now.tv_sec;localtime_r(&seconds,&date);
    char stamp[16];strftime(stamp,sizeof(stamp),"%Y%m%d",&date);
    snprintf(r->project_name,sizeof(r->project_name),"%s %s %s",first[pick%12],second[(pick/12)%12],stamp);
    r->running=0;r->focus=0;r->project_active=1;
    memset(r->master_mask,0,sizeof(r->master_mask));
    memset(r->insert_mask,0,sizeof(r->insert_mask));
    r->crossfade_position=.5f;r->crossfade_enabled=0;
    for(int t=0;t<RACK_TRACKS;t++){r->crossfade_side[t]=t%2+1;r->crossfade_gain[t]=1;}
    for(int t=0;t<RACK_TRACKS;t++){r->mixer_pan[t]=.5f;r->mixer_solo[t]=r->mixer_output[t]=0;r->loops[t].mode=r->loops[t].source=r->loops[t].recording=r->loops[t].playing=0;r->loops[t].frames=r->loops[t].pos=0;}
    mastering_defaults(&r->mastering);perf_sequence_init(&r->performance);r->perf_manual[0].preset=r->perf_manual[1].preset=-1;r->perf_last_step=-1;
    for(int c=0;c<GHOST_CLIPS;c++)ghost_clip_init(&r->ghost_clips[c]);
    memset(r->ghost_active,0,sizeof(r->ghost_active));
    r->ghost_record_armed=0;
    for(int lane=0;lane<2;lane++){r->ghost_selected[lane]=0;r->perf_note_held[lane]=-1;}
    const float master_defaults[MASTER_KEYS]={0,.38f,.35f,.6f,.75f,0,.1f,.15f,0,0,.38f,.5f,.5f,.04f,.8f,.75f};
    memcpy(r->master,master_defaults,sizeof(r->master));
    {float f[4]={.95f,.1f,0,0};memcpy(r->master_filter,f,sizeof(f));}
    memset(r->insert_mask,0,sizeof(r->insert_mask));
    r->crossfade_position=.5f;r->crossfade_enabled=0;
    for(int t=0;t<RACK_TRACKS;t++){r->crossfade_side[t]=t%2+1;r->crossfade_gain[t]=1;}
    for(int t=0;t<RACK_TRACKS;t++){r->mixer_pan[t]=.5f;r->mixer_solo[t]=r->mixer_output[t]=0;r->loops[t].mode=r->loops[t].source=r->loops[t].recording=r->loops[t].playing=0;r->loops[t].frames=r->loops[t].pos=0;}
    mastering_defaults(&r->mastering);perf_sequence_init(&r->performance);r->perf_manual[0].preset=r->perf_manual[1].preset=-1;r->perf_last_step=-1;
    for(int c=0;c<GHOST_CLIPS;c++)ghost_clip_init(&r->ghost_clips[c]);
    memset(r->ghost_active,0,sizeof(r->ghost_active));
    r->ghost_record_armed=0;
    for(int lane=0;lane<2;lane++){r->ghost_selected[lane]=0;r->perf_note_held[lane]=-1;}
    master_mod_defaults(&r->master_mod);memset(r->filter_lock,0,sizeof(r->filter_lock));memset(&r->mod_runtime,0,sizeof(r->mod_runtime));r->master_dirty=1;gm_rev_reset(r->reverb);
    memset(r->delay_l,0,MASTER_DELAY*sizeof(float));memset(r->delay_r,0,MASTER_DELAY*sizeof(float));r->delay_pos=0;
    unsigned prior_synth=FACTORY_SYNTH_COUNT,prior_kit=FACTORY_KIT_COUNT;
    for(int i=0;i<RACK_TRACKS;i++){
        aftertime_state_t *t=r->track[i];
        unsigned rev=t->rev;
        /* Clear old notes, locks and tails while keeping the allocated state. */
        aftertime_state_t *fresh=core_create_instance(NULL,NULL);
        if(!fresh)continue;
        memcpy(t,fresh,sizeof(*t));core_destroy_instance(fresh);t->rev=rev+1;
        t->engine_mode=i<2?0:11;r->muted[i]=0;r->gain[i]=.72f;
        r->synth_preset[i]=-1;r->kit_preset[i]=-1;
        if(i>=2){
            unsigned id=project_rand(&seed)%FACTORY_KIT_COUNT;if(id==prior_kit)id=(id+1)%FACTORY_KIT_COUNT;
            prior_kit=id;rack_load_kit(r,i,id);
        }else{
            unsigned id=project_rand(&seed)%FACTORY_SYNTH_COUNT;if(id==prior_synth)id=(id+1)%FACTORY_SYNTH_COUNT;
            prior_synth=id;rack_load_synth(r,i,id);
        }
        t->seq_length=16;t->drum_length=16;
        t->tempo=90+(float)(pick%51);
        /* New projects start with empty sequences and randomized instruments. */
    }
    r->project_dirty=1;r->project_wait=0;
}
static void *rack_create(const char *dir,const char *defaults) {
    rack_t *r=calloc(1,sizeof(*r));
    if(!r)return NULL;
    spectrum_init(&r->spectrum);
#ifdef ORACLE_VISUAL_ONLY
    r->spectrum_mode=1;
#else
    r->spectrum_mode=0;
#endif
    r->delay_l=calloc(MASTER_DELAY,sizeof(float));r->delay_r=calloc(MASTER_DELAY,sizeof(float));
    r->reverb=gm_rev_create(SAMPLE_RATE);
    r->return_state=calloc(2,sizeof(*r->return_state));r->grey_state=calloc(1,sizeof(*r->grey_state));
    for(int b=0;b<2;b++){
        moonivibe_init(&r->vibe[b],SAMPLE_RATE);r->return_rev[b]=gm_rev_create(SAMPLE_RATE);
        moonivibe_set_param(&r->vibe[b],"mode",1);moonivibe_set_param(&r->vibe[b],"output",1.0);
        moonivibe_set_param(&r->vibe[b],"lamp",b?3:2);moonivibe_set_param(&r->vibe[b],"spread",.75);
    }
    r->insert_state=calloc(RACK_TRACKS*INSERT_COUNT,sizeof(insert_state_t));
    for(int t=0;t<RACK_TRACKS;t++)r->loops[t].data=calloc(LOOP_FRAMES*2,sizeof(int16_t));
    r->preview=core_create_instance(dir,defaults);
    r->browse_undo=core_create_instance(dir,defaults);
    for(int t=0;t<RACK_TRACKS;t++)for(int j=0;j<INSERT_COUNT;j++){
        r->inserts[t][j]=(insert_config_t){0,.5f,.5f,.5f,.35f,.4f};r->beat_repeat[t][j]=beat_repeat_default();
    }
    r->click_level=.5f;
    for(int i=0;i<6;i++)precision_meter_init(&r->precision[i]);
    memset(r->sample_map,-1,sizeof(r->sample_map));atomic_init(&r->sample_job,0);
    atomic_init(&r->resample_active,0);r->resample_data=calloc(RESAMPLE_FRAMES,sizeof(int16_t));
    for(int t=0;t<RACK_TRACKS;t++){
        atomic_init(&r->meter_readout[t],0);atomic_init(&r->meter_hold_readout[t],0);
    }
    const char *sample_dir=getenv("AFTERTIME_SAMPLE_DIR");
    snprintf(r->sample_dir,sizeof(r->sample_dir),"%s",sample_dir?sample_dir:"/data/UserData/schwung/aftertime-oracle-samples");
    if(mkdir(r->sample_dir,0755)!=0&&errno!=EEXIST)r->sample_status=-1;
    sample_catalog_scan(r,MOVE_USER_SAMPLE_ROOT,"user",0);
    sample_catalog_scan(r,r->sample_dir,"",0);
    for(int i=0;i<4;i++){r->side_routes[i].pad=-1;r->side_routes[i].source=1;r->side_routes[i].destination=0;r->side_routes[i].attack=.01f;r->side_routes[i].release=.2f;}
    if(!r->delay_l||!r->delay_r||!r->reverb||!r->insert_state||!r->preview||!r->browse_undo||!r->return_state||!r->grey_state||!r->return_rev[0]||!r->return_rev[1]){for(int b=0;b<2;b++)gm_rev_destroy(r->return_rev[b]);
            free(r->return_state);free(r->grey_state);core_destroy_instance(r->preview);core_destroy_instance(r->browse_undo);free(r->insert_state);free(r->delay_l);free(r->delay_r);gm_rev_destroy(r->reverb);free(r);return NULL;}
    memset(r->insert_mask,0,sizeof(r->insert_mask));
    r->crossfade_position=.5f;r->crossfade_enabled=0;
    for(int t=0;t<RACK_TRACKS;t++){r->crossfade_side[t]=t%2+1;r->crossfade_gain[t]=1;}
    for(int t=0;t<RACK_TRACKS;t++){r->mixer_pan[t]=.5f;r->mixer_solo[t]=r->mixer_output[t]=0;r->loops[t].mode=r->loops[t].source=r->loops[t].recording=r->loops[t].playing=0;r->loops[t].frames=r->loops[t].pos=0;}
    mastering_defaults(&r->mastering);perf_sequence_init(&r->performance);r->perf_manual[0].preset=r->perf_manual[1].preset=-1;r->perf_last_step=-1;
    for(int c=0;c<GHOST_CLIPS;c++)ghost_clip_init(&r->ghost_clips[c]);
    memset(r->ghost_active,0,sizeof(r->ghost_active));
    r->ghost_record_armed=0;
    for(int lane=0;lane<2;lane++){r->ghost_selected[lane]=0;r->perf_note_held[lane]=-1;}
    const float master_defaults[MASTER_KEYS]={0,.38f,.35f,.6f,.75f,0,.1f,.15f,0,0,.38f,.5f,.5f,.04f,.8f,.75f};
    memcpy(r->master,master_defaults,sizeof(master_defaults));r->master_dirty=1;
    gm_rev_params_default(&r->reverb_params);
    for(int i=0;i<RACK_TRACKS;i++){
        r->track[i]=core_create_instance(dir,defaults);
        if(!r->track[i]){
            for(int j=0;j<i;j++)core_destroy_instance(r->track[j]);
            for(int b=0;b<2;b++)gm_rev_destroy(r->return_rev[b]);
            free(r->return_state);free(r->grey_state);
            core_destroy_instance(r->preview);core_destroy_instance(r->browse_undo);free(r->insert_state);free(r->delay_l);free(r->delay_r);gm_rev_destroy(r->reverb);free(r);return NULL;
        }
        r->track[i]->engine_mode=i<2?0:11;r->track[i]->drum_engine_choice=10;r->track[i]->key_layout=i>=2?4:0;
        r->synth_preset[i]=-1;r->kit_preset[i]=-1;
        if(i>=2)rack_load_kit(r,i,i==2?1:8);
        else rack_load_synth(r,i,i==0?1:3);
        r->gain[i]=1.0f;
        /* A playable four-track starter arrangement. Each track keeps its own lane. */
        aftertime_state_t *s=r->track[i];
        s->seq_length=16;s->drum_length=16;
        if(i<2){
            static const int notes[4]={48,55,60,55};
            for(int k=0;k<4;k++){int step=k*(i==2?3:4);s->seq_on[step]=1;s->seq_count[step]=1;s->seq_notes[step][0]=notes[(k+i/2)%4];}
            if(i==2){s->extra[16]=.65f;s->extra[17]=.7f;s->extra[19]=.35f;}
        }else{
            for(int k=0;k<s->drum_length;k++){
                unsigned mask=0;
                if(k%4==0)mask|=1u;
                if(k%4==2)mask|=2u;
                if(k%2==0)mask|=4u;
                if(k==s->drum_length-1)mask|=8u;
                s->drum_pattern[k]=mask;
            }
        }
    }
    r->project=calloc(1,sizeof(*r->project));
    const char *project_dir_env=getenv("AFTERTIME_PROJECT_DIR");
    snprintf(r->project_dir,sizeof(r->project_dir),"%s",project_dir_env?project_dir_env:"/data/UserData/schwung/aftertime-oracle-projects");
    atomic_init(&r->project_job,0);atomic_init(&r->project_stop,0);
    atomic_init(&r->project_last,0);atomic_init(&r->project_error,0);
    if(r->project&&pthread_create(&r->project_thread,NULL,project_worker,r)==0)r->project_thread_started=1;
    else atomic_store(&r->project_error,1);
    atomic_init(&r->startup_pref_dirty,0);
    /* Always restore the last saved project. A fresh project is an explicit
       command from the Project section, never a startup choice screen. */
    r->startup_last=1;
    char last[640];
    snprintf(last,sizeof(last),"%s/last.atp",r->project_dir);
    FILE *lf=r->startup_last?fopen(last,"rb"):NULL;
    project_new(r);
    if(lf){fclose(lf);r->project_active=0;r->project_dirty=0;r->project_pending_load=1;}
    return r;
}
static void rack_destroy(void *instance){
    rack_t *r=instance;if(!r)return;
    if(r->project_thread_started){atomic_store(&r->project_stop,1);pthread_join(r->project_thread,NULL);}
    for(int b=0;b<2;b++)gm_rev_destroy(r->return_rev[b]);
    free(r->project);free(r->insert_state);free(r->return_state);free(r->grey_state);core_destroy_instance(r->preview);core_destroy_instance(r->browse_undo);
    free(r->resample_data);
    for(int i=0;i<SAMPLE_SLOTS;i++)free(r->samples[i]);
    for(int i=0;i<RACK_TRACKS;i++)core_destroy_instance(r->track[i]);
    gm_rev_destroy(r->reverb);free(r->delay_l);free(r->delay_r);for(int t=0;t<RACK_TRACKS;t++)free(r->loops[t].data);free(r);
}
static void capture_browse_undo(rack_t *r){
    int slot=r->focus;
    memcpy(r->browse_undo,r->track[slot],sizeof(*r->browse_undo));
    memcpy(r->browse_inserts,r->inserts[slot],sizeof(r->browse_inserts));
    memcpy(r->browse_samples,r->sample_map[slot],sizeof(r->browse_samples));
    memcpy(r->browse_ranges,r->sample_ranges[slot],sizeof(r->browse_ranges));
    r->browse_slot=slot;r->browse_synth=r->synth_preset[slot];r->browse_kit=r->kit_preset[slot];
    r->browse_valid=1;r->redo_count=0;
}
/* Swap the saved preset state with the live one for undo and redo. */
static void swap_bytes(void *a,void *b,size_t n){
    unsigned char *x=a,*y=b;
    for(size_t i=0;i<n;i++){unsigned char v=x[i];x[i]=y[i];y[i]=v;}
}
static int swap_browse_history(rack_t *r,int direction){
    if(r->browse_valid!=direction)return 0;
    int slot=r->browse_slot;aftertime_state_t *t=r->track[slot];
    unsigned rev=t->rev;int running=t->seq_running;
    swap_bytes(t,r->browse_undo,sizeof(*t));
    t->rev=rev+1;t->seq_running=running;
    memset(t->voices,0,sizeof(t->voices));
    for(int i=0;i<DRUM_PADS;i++)t->drums[i].active=0;
    swap_bytes(r->inserts[slot],r->browse_inserts,sizeof(r->browse_inserts));
    memset(&r->insert_state[slot*INSERT_COUNT],0,INSERT_COUNT*sizeof(insert_state_t));
    swap_bytes(r->sample_map[slot],r->browse_samples,sizeof(r->browse_samples));
    swap_bytes(r->sample_ranges[slot],r->browse_ranges,sizeof(r->browse_ranges));
    swap_bytes(&r->synth_preset[slot],&r->browse_synth,sizeof(int));
    swap_bytes(&r->kit_preset[slot],&r->browse_kit,sizeof(int));
    r->browse_valid=direction==1?2:1;
    if(r->project_active){r->project_dirty=1;r->project_wait=0;}
    return 1;
}
static void capture_sequence_state(rack_t *r,int slot,sequence_snapshot_t *u){
    project_capture_track(&u->track,r->track[slot]);
    u->spectral=r->track[slot]->spectral;u->drum_ext=r->track[slot]->drum_ext;
    memcpy(u->pad_pitches,r->track[slot]->pad_pitches,sizeof(u->pad_pitches));
    memcpy(u->fold_lock,r->track[slot]->fold_lock,sizeof(u->fold_lock));
    memcpy(u->fold_mask,r->track[slot]->fold_mask,sizeof(u->fold_mask));
    memcpy(u->filter_lock,r->filter_lock[slot],sizeof(u->filter_lock));
    memcpy(u->master_lock,r->master_lock[slot],sizeof(u->master_lock));
    memcpy(u->master_mask,r->master_mask[slot],sizeof(u->master_mask));
    memcpy(u->trig,r->track[slot]->trig,sizeof(u->trig));
    memcpy(u->trig_ex,r->track[slot]->trig_ex,sizeof(u->trig_ex));
    memcpy(u->insert_lock,r->insert_lock[slot],sizeof(u->insert_lock));
    memcpy(u->beat_repeat_lock,r->beat_repeat_lock[slot],sizeof(u->beat_repeat_lock));
    memcpy(u->insert_mask,r->insert_mask[slot],sizeof(u->insert_mask));
    u->slot=slot;
}
static void capture_sequence_undo(rack_t *r,int slot){
    if(slot<0||slot>=RACK_TRACKS)return;
    r->browse_valid=0;r->redo_count=0;
    capture_sequence_state(r,slot,&r->undo_history[r->undo_head]);
    r->undo_head=(r->undo_head+1)%16;
    if(r->undo_count<16)r->undo_count++;
}
static void restore_sequence_state(rack_t *r,const sequence_snapshot_t *u){
    int slot=u->slot;aftertime_state_t *s=r->track[slot];const project_track_t *p=&u->track;
    s->spectral=u->spectral;s->drum_ext=u->drum_ext;
    memcpy(s->trig,u->trig,sizeof(u->trig));
    memcpy(s->trig_ex,u->trig_ex,sizeof(u->trig_ex));
    memcpy(r->insert_lock[slot],u->insert_lock,sizeof(u->insert_lock));
    memcpy(r->beat_repeat_lock[slot],u->beat_repeat_lock,sizeof(u->beat_repeat_lock));
    memcpy(r->insert_mask[slot],u->insert_mask,sizeof(u->insert_mask));
    memcpy(s->pad_pitches,u->pad_pitches,sizeof(s->pad_pitches));
    memcpy(s->fold_lock,u->fold_lock,sizeof(s->fold_lock));
    memcpy(s->fold_mask,u->fold_mask,sizeof(s->fold_mask));
#define RESTORE(f) memcpy(&s->f,&p->f,sizeof(p->f));
    s->seq_length=p->seq_length;s->drum_length=p->drum_length;
    RESTORE(seq_note) RESTORE(seq_notes) RESTORE(seq_count) RESTORE(seq_velocity) RESTORE(seq_on)
    RESTORE(drum_pattern) RESTORE(drum_lock_mask) RESTORE(drum_lock) RESTORE(pad_steps) RESTORE(pad_mask)
    RESTORE(pad_lock) RESTORE(seq_lock) RESTORE(seq_mask) RESTORE(lfo_lock) RESTORE(lfo_mask)
#undef RESTORE
    memcpy(r->filter_lock[slot],u->filter_lock,sizeof(u->filter_lock));
    memcpy(r->master_lock[slot],u->master_lock,sizeof(u->master_lock));
    memcpy(r->master_mask[slot],u->master_mask,sizeof(u->master_mask));
    s->rev++;if(r->project_active){r->project_dirty=1;r->project_wait=0;}
}
static void restore_sequence_undo(rack_t *r){
    if(!r->undo_count)return;
    r->undo_head=(r->undo_head+15)%16;
    const sequence_snapshot_t *u=&r->undo_history[r->undo_head];
    capture_sequence_state(r,u->slot,&r->redo_history[r->redo_head]);
    r->redo_head=(r->redo_head+1)%16;
    if(r->redo_count<16)r->redo_count++;
    restore_sequence_state(r,u);r->undo_count--;
}
static void restore_sequence_redo(rack_t *r){
    if(!r->redo_count)return;
    r->redo_head=(r->redo_head+15)%16;
    const sequence_snapshot_t *u=&r->redo_history[r->redo_head];
    capture_sequence_state(r,u->slot,&r->undo_history[r->undo_head]);
    r->undo_head=(r->undo_head+1)%16;
    if(r->undo_count<16)r->undo_count++;
    restore_sequence_state(r,u);r->redo_count--;
}
/* Morph pitch offsets use only whole fifths or whole octaves. */
static float morph_tune(float v){
    static const int steps[]={-12,-7,0,7,12};
    float semitones=(clamp01(v)-.5f)*24.0f;
    int best=0;
    for(int i=1;i<5;i++)if(fabsf(semitones-steps[i])<fabsf(semitones-steps[best]))best=i;
    return .5f+(float)steps[best]/24.0f;
}
static float morph_fm_ratio(float v){
    static const int steps[]={-24,-21,-14,-12,-7,0,7,12,14,21,24,28,35,36};
    float semitones=12.0f*log2f(.25f+7.75f*clamp01(v));
    int best=0;
    for(size_t i=1;i<sizeof(steps)/sizeof(steps[0]);i++)
      if(fabsf(semitones-steps[i])<fabsf(semitones-steps[best]))best=(int)i;
    return clamp01((exp2f((float)steps[best]/12.0f)-.25f)/7.75f);
}
static float morph_osc_interval(float v){
    int i=(int)(clamp01(v)*4.0f+.5f);
    /* The octave plus fifth slot is outside the permitted intervals. */
    if(i==3)i=4;
    return (float)i/4.0f;
}
/* Eight snapshots per track. Notes, locks and transport are never copied. */
static void morph_capture(rack_t *r,int slot,const aftertime_state_t *t){
    if(slot<0||slot>=8)return;
    morph_snapshot_t *m=&r->morph[r->focus].slots[slot];
    memset(m,0,sizeof(*m));m->valid=1;m->kind=t->engine_mode!=0;
    m->engine=t->engine_mode;m->waveform=t->waveform;
#define MC(f) m->f=t->f;
    MORPH_FLOATS(MC)
#undef MC
    memcpy(m->extra,t->extra,sizeof(m->extra));
    m->vibrato=0;m->noise=fminf(m->noise,.08f);m->fm_ratio=morph_fm_ratio(m->fm_ratio);
    m->extra[1]=morph_osc_interval(m->extra[1]);m->drum_tune=morph_tune(m->drum_tune);
    for(int i=0;i<2;i++){m->lfo_values[i][0]=t->lfo[i].rate;m->lfo_values[i][1]=t->lfo[i].depth;
      m->lfo_values[i][2]=t->lfo[i].target;m->lfo_values[i][3]=t->lfo[i].shape;m->lfo_values[i][4]=t->lfo[i].sync;}
    m->spectral_values[0]=t->spectral.mix;m->spectral_values[1]=t->spectral.x;m->spectral_values[2]=t->spectral.y;
    m->spectral_values[3]=t->spectral.motion;m->spectral_values[4]=t->spectral.rate;
    memcpy(m->bins,t->spectral.bins,sizeof(m->bins));
    memcpy(m->model,t->drum_model,sizeof(m->model));memcpy(m->pitch,t->drum_pitch,sizeof(m->pitch));
    for(int p=0;p<DRUM_PADS;p++)m->pitch[p]=morph_tune(m->pitch[p]);
    memcpy(m->tail,t->drum_tail,sizeof(m->tail));memcpy(m->color,t->drum_color,sizeof(m->color));
    memcpy(m->pad_extra,t->pad_extra,sizeof(m->pad_extra));memcpy(m->fold,t->drum_fold,sizeof(m->fold));
    memcpy(m->bus,t->drum_fx,sizeof(m->bus));memcpy(m->waves,t->drum_waves,sizeof(m->waves));
    memcpy(m->variant,t->drum_ext.variant,sizeof(m->variant));
    memcpy(m->inserts,r->inserts[r->focus],sizeof(m->inserts));
    if(r->project_active){r->project_dirty=1;r->project_wait=0;}
}
static float morph_rand(unsigned *seed){
    *seed=*seed*1664525u+1013904223u;
    return (float)((*seed>>8)&0x00ffffffu)/16777215.0f;
}
static float morph_jitter(float value,float amount,unsigned *seed){
    return clamp01(value+(morph_rand(seed)*2.0f-1.0f)*amount);
}
static void morph_randomize(rack_t *r){
    int track=r->focus;aftertime_state_t *t=r->track[track];morph_bank_t *bank=&r->morph[track];
    morph_capture(r,0,t);
    morph_snapshot_t *base=&r->morph_base[track];*base=bank->slots[0];
    /* A new bank starts at the exact current sound. Pitch remains fixed in
       every generated variation; users can still tune the instrument itself. */
    base->fifth=t->fifth;base->drum_tune=t->drum_tune;base->extra[1]=t->extra[1];
    base->noise=t->noise;base->vibrato=t->vibrato;base->fm_ratio=t->fm_ratio;
    memcpy(base->pitch,t->drum_pitch,sizeof(base->pitch));
    unsigned seed=(unsigned)(t->rev*2654435761u)^(unsigned)(track*2246822519u)^r->project_seed;
    if(!seed)seed=0x4f524143u;
    for(int i=0;i<8;i++){
        morph_snapshot_t *v=&bank->slots[i];*v=*base;v->valid=1;
        v->waveform=(int)(morph_rand(&seed)*6.0f)%6;
        v->attack=morph_jitter(base->attack,.20f,&seed);
        v->decay=morph_jitter(base->decay,.24f,&seed);
        v->sustain=morph_jitter(base->sustain,.18f,&seed);
        v->release=morph_jitter(base->release,.22f,&seed);
        v->cutoff=morph_jitter(base->cutoff,.28f,&seed);
        v->resonance=morph_jitter(base->resonance,.18f,&seed);
        v->sub=morph_jitter(base->sub,.20f,&seed);
        v->drive=morph_jitter(base->drive,.12f,&seed);
        v->fm_depth=morph_jitter(base->fm_depth,.25f,&seed);
        v->fm_ratio=morph_fm_ratio(morph_jitter(base->fm_ratio,.28f,&seed));
        v->pulse_width=morph_jitter(base->pulse_width,.24f,&seed);
        v->noise=fminf(.08f,morph_jitter(base->noise,.025f,&seed));
        v->fx_delay=morph_jitter(base->fx_delay,.28f,&seed);
        v->fx_feedback=morph_jitter(base->fx_feedback,.22f,&seed);
        v->fx_space=morph_jitter(base->fx_space,.28f,&seed);
        v->fx_mix=morph_jitter(base->fx_mix,.20f,&seed);
        v->fx_crush=morph_jitter(base->fx_crush,.18f,&seed);
        v->drum_send=morph_jitter(base->drum_send,.16f,&seed);
        v->synth_send=morph_jitter(base->synth_send,.16f,&seed);
        v->drum_body=morph_jitter(base->drum_body,.24f,&seed);
        v->drum_air=morph_jitter(base->drum_air,.20f,&seed);
        v->drum_decay=morph_jitter(base->drum_decay,.20f,&seed);
        v->drum_snap=morph_jitter(base->drum_snap,.18f,&seed);
        v->drum_noise=fminf(.12f,morph_jitter(base->drum_noise,.03f,&seed));
        v->fifth=base->fifth;v->drum_tune=base->drum_tune;v->extra[1]=base->extra[1];
        for(int k=0;k<22;k++)if(k!=1&&(k<8||k>15))v->extra[k]=morph_jitter(base->extra[k],.24f,&seed);
        for(int l=0;l<2;l++){
            v->lfo_values[l][0]=morph_jitter(base->lfo_values[l][0],.25f,&seed);
            v->lfo_values[l][1]=morph_jitter(base->lfo_values[l][1],.25f,&seed);
        }
        v->spectral_values[0]=morph_jitter(base->spectral_values[0],.22f,&seed);
        v->spectral_values[1]=morph_jitter(base->spectral_values[1],.35f,&seed);
        v->spectral_values[2]=morph_jitter(base->spectral_values[2],.35f,&seed);
        v->spectral_values[3]=morph_jitter(base->spectral_values[3],.28f,&seed);
        v->spectral_values[4]=morph_jitter(base->spectral_values[4],.20f,&seed);
        for(int p=0;p<DRUM_PADS;p++){
            v->pitch[p]=base->pitch[p];
            v->tail[p]=morph_jitter(base->tail[p],.20f,&seed);
            v->color[p]=morph_jitter(base->color[p],.20f,&seed);
            for(int k=0;k<4;k++){
                v->pad_extra[p][k]=morph_jitter(base->pad_extra[p][k],k==2?.04f:.20f,&seed);
                v->fold[p][k]=morph_jitter(base->fold[p][k],.20f,&seed);
            }
        }
        for(int k=0;k<5;k++)v->bus[k]=morph_jitter(base->bus[k],.16f,&seed);
        for(int j=0;j<INSERT_COUNT;j++){
            v->inserts[j]=base->inserts[j];
            v->inserts[j].mix=morph_jitter(base->inserts[j].mix,.18f,&seed);
            v->inserts[j].amount=morph_jitter(base->inserts[j].amount,.20f,&seed);
            v->inserts[j].tone=morph_jitter(base->inserts[j].tone,.22f,&seed);
            v->inserts[j].rate=morph_jitter(base->inserts[j].rate,.18f,&seed);
            v->inserts[j].feedback=morph_jitter(base->inserts[j].feedback,.16f,&seed);
        }
    }
    memset(r->morph_mix[track],0,sizeof(r->morph_mix[track]));r->morph_direct[track]=2;
    if(r->project_active){r->project_dirty=1;r->project_wait=0;}
    t->rev++;
}
static void morph_render_weights(rack_t *r,const float input[8]){
    morph_bank_t *bank=&r->morph[r->focus];aftertime_state_t *t=r->track[r->focus];
    float w[8]={0},sum=0;int best=-1;float largest=-1;
    for(int i=0;i<8;i++){
      if(!bank->slots[i].valid||bank->slots[i].kind!=(t->engine_mode!=0))continue;
      w[i]=isfinite(input[i])?clamp01(input[i]):0;sum+=w[i];
      if(w[i]>largest){largest=w[i];best=i;}
    }
    if(best<0||sum<=0)return;
    for(int i=0;i<8;i++)w[i]/=sum;
    morph_snapshot_t *b=&bank->slots[best];
#define ML(f) {float v=0;for(int i=0;i<8;i++)v+=w[i]*bank->slots[i].f;t->f=v;}
    MORPH_FLOATS(ML)
#undef ML
    /* Quantize after interpolation too, including older saved snapshots. */
    t->vibrato=0;t->noise=fminf(t->noise,.08f);t->fm_ratio=morph_fm_ratio(t->fm_ratio);
    t->drum_tune=morph_tune(t->drum_tune);
    t->engine_mode=b->engine;t->waveform=b->waveform;
    for(int k=0;k<22;k++){
      if(k>=8&&k<=15)continue; /* video controls belong to Stargate */
      if(k==0||k==1||k==21){t->extra[k]=k==1?morph_osc_interval(b->extra[k]):b->extra[k];continue;}
      float v=0;for(int i=0;i<8;i++)v+=w[i]*bank->slots[i].extra[k];t->extra[k]=v;
    }
    for(int l=0;l<2;l++){
      float rate=0,depth=0;for(int i=0;i<8;i++){rate+=w[i]*bank->slots[i].lfo_values[l][0];depth+=w[i]*bank->slots[i].lfo_values[l][1];}
      t->lfo[l].rate=rate;t->lfo[l].depth=depth;t->lfo[l].target=(int)b->lfo_values[l][2];
      t->lfo[l].shape=(int)b->lfo_values[l][3];t->lfo[l].sync=(int)b->lfo_values[l][4];
    }
    float *sp[5]={&t->spectral.mix,&t->spectral.x,&t->spectral.y,&t->spectral.motion,&t->spectral.rate};
    for(int k=0;k<5;k++){float v=0;for(int i=0;i<8;i++)v+=w[i]*bank->slots[i].spectral_values[k];*sp[k]=v;}
    for(int f=0;f<SPECTRAL_FRAMES;f++)for(int h=0;h<SPECTRAL_PARTIALS;h++){
      float v=0;for(int i=0;i<8;i++)v+=w[i]*bank->slots[i].bins[f][h];t->spectral.bins[f][h]=(unsigned char)(v+.5f);
    }
    for(int p=0;p<DRUM_PADS;p++){
      t->drum_model[p]=b->model[p];t->drum_ext.variant[p]=b->variant[p];memcpy(t->drum_waves[p],b->waves[p],3);
      float a=0,c=0,e=0;for(int i=0;i<8;i++){a+=w[i]*bank->slots[i].pitch[p];c+=w[i]*bank->slots[i].tail[p];e+=w[i]*bank->slots[i].color[p];}
      t->drum_pitch[p]=morph_tune(a);t->drum_tail[p]=c;t->drum_color[p]=e;
      for(int k=0;k<4;k++){float v=0,f=0;for(int i=0;i<8;i++){v+=w[i]*bank->slots[i].pad_extra[p][k];f+=w[i]*bank->slots[i].fold[p][k];}
        t->pad_extra[p][k]=v;t->drum_fold[p][k]=f;}
    }
    for(int k=0;k<5;k++){float v=0;for(int i=0;i<8;i++)v+=w[i]*bank->slots[i].bus[k];t->drum_fx[k]=v;}
    for(int j=0;j<INSERT_COUNT;j++){
      insert_config_t q=b->inserts[j];float *v[5]={&q.mix,&q.amount,&q.tone,&q.rate,&q.feedback};
      for(int k=0;k<5;k++){float z=0;for(int i=0;i<8;i++){insert_config_t *a=&bank->slots[i].inserts[j];
        float vals[5]={a->mix,a->amount,a->tone,a->rate,a->feedback};z+=w[i]*vals[k];}*v[k]=z;}
      if(r->inserts[r->focus][j].type!=q.type)memset(&r->insert_state[r->focus*INSERT_COUNT+j],0,sizeof(insert_state_t));
      r->inserts[r->focus][j]=q;
    }
    r->synth_preset[r->focus]=-1;r->kit_preset[r->focus]=-1;t->rev++;
    if(r->project_active){r->project_dirty=1;r->project_wait=0;}
}
static void morph_render_variations(rack_t *r){
    int track=r->focus;aftertime_state_t *t=r->track[track];morph_bank_t *bank=&r->morph[track];
    morph_snapshot_t *base=&r->morph_base[track];float *weights=r->morph_mix[track];
    float sum=0;int best=-1;float largest=-1;
    for(int i=0;i<8;i++){weights[i]=clamp01(weights[i]);sum+=weights[i];if(weights[i]>largest){largest=weights[i];best=i;}}
    if(!base->valid)return;
    float amount=fminf(1.0f,sum);
#define VAR_MIX(field) do{float avg=base->field;if(sum>0){avg=0;for(int i=0;i<8;i++)avg+=weights[i]*bank->slots[i].field;avg/=sum;}t->field=base->field+(avg-base->field)*amount;}while(0)
    VAR_MIX(attack);VAR_MIX(decay);VAR_MIX(sustain);VAR_MIX(release);VAR_MIX(cutoff);VAR_MIX(resonance);
    VAR_MIX(sub);VAR_MIX(drive);VAR_MIX(fm_depth);VAR_MIX(fm_ratio);VAR_MIX(pulse_width);VAR_MIX(noise);
    VAR_MIX(fx_delay);VAR_MIX(fx_feedback);VAR_MIX(fx_space);VAR_MIX(fx_mix);VAR_MIX(fx_crush);
    VAR_MIX(synth_send);VAR_MIX(drum_send);VAR_MIX(drum_body);VAR_MIX(drum_air);VAR_MIX(drum_decay);VAR_MIX(drum_snap);VAR_MIX(drum_noise);
#undef VAR_MIX
    /* Keep the timbre constraints after blending too: averaging two legal FM
       ratios can otherwise land between the intended octave/fifth values. */
    t->fm_ratio=morph_fm_ratio(t->fm_ratio);
    t->noise=fminf(.08f,t->noise);
    t->drum_noise=fminf(.12f,t->drum_noise);
    /* Preserve every pitch control and the user's output level. */
    t->level=base->level;t->fifth=base->fifth;t->drum_tune=base->drum_tune;t->drum_level=base->drum_level;
    t->vibrato=base->vibrato;t->engine_mode=base->engine;t->waveform=best>=0&&amount>0?bank->slots[best].waveform:base->waveform;
    for(int k=0;k<22;k++){
        if((k>=8&&k<=15)||k==1){t->extra[k]=base->extra[k];continue;}
        float avg=base->extra[k];if(sum>0){avg=0;for(int i=0;i<8;i++)avg+=weights[i]*bank->slots[i].extra[k];avg/=sum;}
        t->extra[k]=base->extra[k]+(avg-base->extra[k])*amount;
    }
    for(int l=0;l<2;l++){
        for(int k=0;k<2;k++){float avg=base->lfo_values[l][k];if(sum>0){avg=0;for(int i=0;i<8;i++)avg+=weights[i]*bank->slots[i].lfo_values[l][k];avg/=sum;}t->lfo[l].rate=k==0?base->lfo_values[l][0]+(avg-base->lfo_values[l][0])*amount:t->lfo[l].rate;if(k==1)t->lfo[l].depth=base->lfo_values[l][1]+(avg-base->lfo_values[l][1])*amount;}
        int chosen=best>=0&&amount>0?best:0;t->lfo[l].target=(int)bank->slots[chosen].lfo_values[l][2];
        t->lfo[l].shape=(int)bank->slots[chosen].lfo_values[l][3];t->lfo[l].sync=(int)bank->slots[chosen].lfo_values[l][4];
    }
    float *spectral[5]={&t->spectral.mix,&t->spectral.x,&t->spectral.y,&t->spectral.motion,&t->spectral.rate};
    for(int k=0;k<5;k++){float avg=base->spectral_values[k];if(sum>0){avg=0;for(int i=0;i<8;i++)avg+=weights[i]*bank->slots[i].spectral_values[k];avg/=sum;}*spectral[k]=base->spectral_values[k]+(avg-base->spectral_values[k])*amount;}
    for(int f=0;f<SPECTRAL_FRAMES;f++)for(int h=0;h<SPECTRAL_PARTIALS;h++){
        float avg=base->bins[f][h];if(sum>0){avg=0;for(int i=0;i<8;i++)avg+=weights[i]*bank->slots[i].bins[f][h];avg/=sum;}t->spectral.bins[f][h]=(unsigned char)fmaxf(0,fminf(255,base->bins[f][h]+(avg-base->bins[f][h])*amount+.5f));
    }
    for(int p=0;p<DRUM_PADS;p++){
        t->drum_model[p]=base->model[p];t->drum_ext.variant[p]=best>=0&&amount>0?bank->slots[best].variant[p]:base->variant[p];
        memcpy(t->drum_waves[p],best>=0&&amount>0?bank->slots[best].waves[p]:base->waves[p],3);
        t->drum_pitch[p]=base->pitch[p];
        float *dst[2]={&t->drum_tail[p],&t->drum_color[p]},basev[2]={base->tail[p],base->color[p]};
        for(int k=0;k<2;k++){float avg=basev[k];if(sum>0){avg=0;for(int i=0;i<8;i++)avg+=weights[i]*(k?bank->slots[i].color[p]:bank->slots[i].tail[p]);avg/=sum;}*dst[k]=basev[k]+(avg-basev[k])*amount;}
        for(int k=0;k<4;k++){
            float extra=base->pad_extra[p][k],fold=base->fold[p][k];
            if(sum>0){float ae=0,af=0;for(int i=0;i<8;i++){ae+=weights[i]*bank->slots[i].pad_extra[p][k];af+=weights[i]*bank->slots[i].fold[p][k];}extra=ae/sum;fold=af/sum;}
            t->pad_extra[p][k]=base->pad_extra[p][k]+(extra-base->pad_extra[p][k])*amount;
            t->drum_fold[p][k]=base->fold[p][k]+(fold-base->fold[p][k])*amount;
        }
    }
    for(int k=0;k<5;k++){float avg=base->bus[k];if(sum>0){avg=0;for(int i=0;i<8;i++)avg+=weights[i]*bank->slots[i].bus[k];avg/=sum;}t->drum_fx[k]=base->bus[k]+(avg-base->bus[k])*amount;}
    for(int j=0;j<INSERT_COUNT;j++){
        insert_config_t q=best>=0&&amount>0?bank->slots[best].inserts[j]:base->inserts[j];
        float *dst[5]={&q.mix,&q.amount,&q.tone,&q.rate,&q.feedback};
        for(int k=0;k<5;k++){
            float b[5]={base->inserts[j].mix,base->inserts[j].amount,base->inserts[j].tone,base->inserts[j].rate,base->inserts[j].feedback};
            float avg=b[k];if(sum>0){avg=0;for(int i=0;i<8;i++){insert_config_t *v=&bank->slots[i].inserts[j];float a[5]={v->mix,v->amount,v->tone,v->rate,v->feedback};avg+=weights[i]*a[k];}avg/=sum;}*dst[k]=b[k]+(avg-b[k])*amount;
        }
        if(r->inserts[track][j].type!=q.type)memset(&r->insert_state[track*INSERT_COUNT+j],0,sizeof(insert_state_t));
        r->inserts[track][j]=q;
    }
    r->synth_preset[track]=-1;r->kit_preset[track]=-1;t->rev++;
    if(r->project_active){r->project_dirty=1;r->project_wait=0;}
}
static void morph_apply(rack_t *r,float x,float y){
    morph_bank_t *bank=&r->morph[r->focus];aftertime_state_t *t=r->track[r->focus];
    x=clamp01(x);y=clamp01(y);bank->x=x;bank->y=y;
    float w[8]={0},sum=0;
    for(int i=0;i<8;i++){
      if(!bank->slots[i].valid||bank->slots[i].kind!=(t->engine_mode!=0))continue;
      float dx=x-(float)(i%4)/3.0f,dy=y-(float)(i/4),d=dx*dx+dy*dy;
      w[i]=1.0f/fmaxf(d*d,0.00000001f);sum+=w[i];
    }
    if(sum<=0)return;
    for(int i=0;i<8;i++)r->morph_mix[r->focus][i]=w[i]/sum;
    r->morph_direct[r->focus]=0;
    morph_render_weights(r,r->morph_mix[r->focus]);
}
static void morph_set_mix(rack_t *r,int slot,float value){
    if(slot<0||slot>=8||!isfinite(value))return;
    if(!r->morph[r->focus].slots[slot].valid||
       r->morph[r->focus].slots[slot].kind!=(r->track[r->focus]->engine_mode!=0))return;
    float *w=r->morph_mix[r->focus];
    if(!r->morph_direct[r->focus]){
      /* Start from the current XY blend when entering the eight-fader view. */
      morph_apply(r,r->morph[r->focus].x,r->morph[r->focus].y);
      r->morph_direct[r->focus]=1;
    }
    if(value<=0){
      float other=0;for(int i=0;i<8;i++)if(i!=slot)other+=w[i];
      if(other<=0)value=.001f;
    }
    w[slot]=clamp01(value);
    if(r->morph_direct[r->focus]==2)morph_render_variations(r);else morph_render_weights(r,w);
    if(r->project_active){r->project_dirty=1;r->project_wait=0;}
}
static void morph_read_mix(rack_t *r,float w[8]){
    int slot=r->focus; morph_bank_t *bank=&r->morph[slot];float sum=0;
    for(int i=0;i<8;i++){
      w[i]=0;
      if(!bank->slots[i].valid||bank->slots[i].kind!=(r->track[slot]->engine_mode!=0))continue;
      if(r->morph_direct[slot]){w[i]=r->morph_mix[slot][i];continue;}
      float dx=bank->x-(float)(i%4)/3.0f,dy=bank->y-(float)(i/4),d=dx*dx+dy*dy;
      w[i]=1.0f/fmaxf(d*d,0.00000001f);sum+=w[i];
    }
    if(!r->morph_direct[slot]&&sum>0)for(int i=0;i<8;i++)w[i]/=sum;
}
static void rack_set(void *instance,const char *key,const char *value){
    if(instance&&key&&value&&!strcmp(key,"spectrum_mode")){
        rack_t *r=instance;int n=atoi(value);r->spectrum_mode=n<0?0:n>8?8:n;r->track[r->focus]->rev++;return;
    }

    rack_t *r=instance;if(!r||!key||!value)return;
    int lt=-1;char lk[24];
    if(sscanf(key,"loop_%23[a-z]_%d",lk,&lt)==2&&lt>=0&&lt<RACK_TRACKS){
      loop_track_t *l=&r->loops[lt];int v=(int)parse_uint(value,0);
      if(!strcmp(lk,"mode")){l->mode=v%3;l->recording=0;l->playing=0;l->pos=0;}
      else if(!strcmp(lk,"source"))l->source=!!v;
      else if(!strcmp(lk,"play")){l->playing=!!v&&l->frames>0;l->pos=0;}
      else if(!strcmp(lk,"record")){
        if(v&&!l->recording&&l->data){l->frames=l->pos=0;l->playing=0;l->recording=1;l->mode=2;}
        else if(!v&&l->recording){l->recording=0;l->pos=0;l->playing=l->frames>0;}
      }else if(!strcmp(lk,"clear")){l->frames=l->pos=0;l->recording=l->playing=0;}
      if(r->project_active){r->project_dirty=1;r->project_wait=0;}r->track[r->focus]->rev++;return;
    }
    if(!strcmp(key,"crossfade_position")||!strcmp(key,"crossfade_enabled")||!strncmp(key,"crossfade_side_",15)){
      if(!strcmp(key,"crossfade_position"))r->crossfade_position=clamp01(parse_float(value,.5f));
      else if(!strcmp(key,"crossfade_enabled"))r->crossfade_enabled=!!parse_uint(value,0);
      else {int t=-1;char tail;if(sscanf(key,"crossfade_side_%d%c",&t,&tail)==1&&t>=0&&t<RACK_TRACKS)r->crossfade_side[t]=(int)(parse_uint(value,0)%3);}
      if(r->project_active){r->project_dirty=1;r->project_wait=0;}r->track[r->focus]->rev++;return;
    }
    int mx=-1;char mx_extra;
    if((sscanf(key,"mixer_pan_%d%c",&mx,&mx_extra)==1||sscanf(key,"mixer_solo_%d%c",&mx,&mx_extra)==1||sscanf(key,"mixer_output_%d%c",&mx,&mx_extra)==1)&&mx>=0&&mx<RACK_TRACKS){
      if(!strncmp(key,"mixer_pan_",10))r->mixer_pan[mx]=clamp01(parse_float(value,.5f));
      else if(!strncmp(key,"mixer_solo_",11))r->mixer_solo[mx]=parse_uint(value,0)!=0;
      else r->mixer_output[mx]=(int)(parse_uint(value,0)%3);
      if(r->project_active){r->project_dirty=1;r->project_wait=0;}r->track[r->focus]->rev++;return;
    }
    int mk_index=-1;char mk_extra;
    int extra_idx=-1;char extra_tail;
    if(sscanf(key,"mastering_extra_%d%c",&extra_idx,&extra_tail)==1&&extra_idx>=0&&extra_idx<4){
        float v=parse_float(value,0);if(isfinite(v)){r->mastering.extra[extra_idx]=clamp01(v);if(r->project_active){r->project_dirty=1;r->project_wait=0;}}return;
    }
    if(sscanf(key,"mastering_param_%d%c",&mk_index,&mk_extra)==1&&mk_index>=0&&mk_index<MK_KEYS){
      r->mastering.p[mk_index]=clamp01(parse_float(value,r->mastering.p[mk_index]));
      if(r->project_active){r->project_dirty=1;r->project_wait=0;}r->track[r->focus]->rev++;return;
    }
    if(!strcmp(key,"perf_audio")||!strcmp(key,"perf_visual")){
        int t=!strcmp(key,"perf_visual");r->perf_manual[t]=perf_parse(value);
        r->perf_note_held[t]=-1;
        if(r->record_armed&&r->running&&r->perf_manual[t].preset>=0){
            int step=r->track[0]->seq_step%PERF_STEPS;
            r->performance.step[t][step]=r->perf_manual[t];
            if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        }
        r->track[r->focus]->rev++;return;
    }
    if(!strcmp(key,"master_fx_note")||!strcmp(key,"visual_fx_note")){
        int lane=!strcmp(key,"visual_fx_note"),note=-1,velocity=0,id=-1;float m[PERF_MACROS]={0};int fields=sscanf(value,"%d,%d,%d,%f,%f,%f,%f,%f,%f,%f,%f",&note,&velocity,&id,&m[0],&m[1],&m[2],&m[3],&m[4],&m[5],&m[6],&m[7]);
        if(fields==11&&note>=21&&note<=108&&id>=0&&id<88&&velocity>0){
            perf_event_t event={.preset=(signed char)id};
            for(int i=0;i<PERF_MACROS;i++){if(!isfinite(m[i]))return;event.macro[i]=clamp01(m[i]);}
            r->perf_note_held[lane]=note;r->perf_manual[lane]=event;
            if(!(lane==0&&r->ghost_record_armed&&r->ghost_active[lane]))r->ghost_active[lane]=0;
            if(r->record_armed&&r->running){int step=r->track[0]->seq_step%PERF_STEPS;r->performance.step[lane][step]=event;}
            if(lane==0&&r->ghost_record_armed&&r->ghost_active[lane]){
                ghost_clip_t *clip=&r->ghost_clips[r->ghost_selected[lane]];
                clip->step[lane][r->ghost_step[lane]]=event;
            }
        }else if((fields==2||fields==3)&&velocity==0&&note>=21&&note<=108&&r->perf_note_held[lane]==note){
            r->perf_note_held[lane]=-1;r->perf_manual[lane].preset=-1;
        }
        if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        r->track[r->focus]->rev++;return;
    }
    if(!strcmp(key,"ghost_record_armed")){
        r->ghost_record_armed=!!parse_uint(value,0);
        r->track[r->focus]->rev++;return;
    }
    if(!strcmp(key,"ghost_clip_select")){
        int lane=-1,slot=-1;if(sscanf(value,"%d,%d",&lane,&slot)==2&&lane>=0&&lane<2&&slot>=0&&slot<GHOST_CLIPS){
            r->ghost_selected[lane]=slot;r->ghost_step[lane]=0;r->ghost_clock[lane]=0;r->track[r->focus]->rev++;
        }return;
    }
    if(!strcmp(key,"ghost_clip_length")){
        int lane=-1,length=0;if(sscanf(value,"%d,%d",&lane,&length)==2&&lane>=0&&lane<2&&length>=1&&length<=PERF_STEPS){
            r->ghost_clips[r->ghost_selected[lane]].length[lane]=(unsigned char)length;
            if(r->ghost_step[lane]>=length)r->ghost_step[lane]=0;
            if(r->project_active){r->project_dirty=1;r->project_wait=0;}r->track[r->focus]->rev++;
        }return;
    }
    if(!strcmp(key,"ghost_clip_step")){
        int lane=-1,slot=-1,step=-1,off=0;if(sscanf(value,"%d,%d,%d,%n",&lane,&slot,&step,&off)==3&&lane>=0&&lane<2&&slot>=0&&slot<GHOST_CLIPS&&step>=0&&step<PERF_STEPS&&off>0){
            r->ghost_clips[slot].step[lane][step]=perf_parse(value+off);
            if(step>=r->ghost_clips[slot].length[lane])r->ghost_clips[slot].length[lane]=(unsigned char)(step+1);
            if(r->project_active){r->project_dirty=1;r->project_wait=0;}r->track[r->focus]->rev++;
        }return;
    }
    if(!strcmp(key,"ghost_clip_macro")){
        int lane=-1,slot=-1,step=-1,macro=-1;float v=0;
        if(sscanf(value,"%d,%d,%d,%d,%f",&lane,&slot,&step,&macro,&v)==5&&lane>=0&&lane<2&&slot>=0&&slot<GHOST_CLIPS&&step>=0&&step<PERF_STEPS&&macro>=0&&macro<PERF_MACROS&&isfinite(v)){
            perf_event_t *event=&r->ghost_clips[slot].step[lane][step];
            if(event->preset>=0){event->macro[macro]=clamp01(v);if(r->project_active){r->project_dirty=1;r->project_wait=0;}r->track[r->focus]->rev++;}
        }return;
    }
    if(!strcmp(key,"ghost_clip_clear")){
        int lane=-1,slot=-1;if(sscanf(value,"%d,%d",&lane,&slot)==2&&lane>=0&&lane<2&&slot>=0&&slot<GHOST_CLIPS){
            ghost_clip_t *clip=&r->ghost_clips[slot];for(int step=0;step<PERF_STEPS;step++)clip->step[lane][step].preset=-1;clip->length[lane]=PERF_STEPS;
            if(r->project_active){r->project_dirty=1;r->project_wait=0;}r->track[r->focus]->rev++;
        }return;
    }
    if(!strcmp(key,"ghost_clip_trigger")){
        int lane=-1,slot=-1,on=0;if(sscanf(value,"%d,%d,%d",&lane,&slot,&on)==3&&lane>=0&&lane<2&&slot>=0&&slot<GHOST_CLIPS){
            r->ghost_selected[lane]=slot;r->ghost_active[lane]=!!on;r->ghost_step[lane]=0;r->ghost_clock[lane]=0;
            if(on){r->perf_manual[lane].preset=-1;r->perf_note_held[lane]=-1;}
            r->track[r->focus]->rev++;
        }return;
    }
    if(!strcmp(key,"perf_clear")){
        int t=(int)parse_uint(value,2);
        for(int a=0;a<2;a++)if(t==a||t==2){
          for(int j=0;j<PERF_STEPS;j++)r->performance.step[a][j].preset=-1;
          r->perf_manual[a].preset=-1;
        }
        if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        r->track[r->focus]->rev++;return;
    }
    if(!strcmp(key,"perf_step")){
        int t,step,off=0;
        if(sscanf(value,"%d,%d,%n",&t,&step,&off)==2&&t>=0&&t<2&&step>=0&&step<PERF_STEPS&&off>0){
          r->performance.step[t][step]=perf_parse(value+off);
          if(r->project_active){r->project_dirty=1;r->project_wait=0;}
          r->track[r->focus]->rev++;
        }return;
    }
    int bus=-1,track=-1;char extra;
    if(sscanf(key,"oracle_return_%d%c",&bus,&extra)==1&&bus>=0&&bus<2){
        oracle_return_cfg_t q;int n=sscanf(value,"%d,%f,%f,%f,%f,%f,%f,%f,%f",&q.mode,&q.level,&q.time,&q.feedback,&q.grain,&q.pitch,&q.scatter,&q.tone,&q.width);
        if(n==9&&q.mode>=0&&q.mode<4&&isfinite(q.level)&&isfinite(q.time)&&isfinite(q.feedback)&&isfinite(q.grain)&&isfinite(q.pitch)&&isfinite(q.scatter)&&isfinite(q.tone)&&isfinite(q.width)){
            q.level=clamp01(q.level);q.time=clamp01(q.time);q.feedback=clamp01(q.feedback);q.grain=clamp01(q.grain);
            q.pitch=clamp01(q.pitch);q.scatter=clamp01(q.scatter);q.tone=clamp01(q.tone);q.width=clamp01(q.width);
            r->return_dirty=1;r->oracle_fx.returns[bus]=q;r->track[r->focus]->rev++;if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        }return;
    }
    if(sscanf(key,"oracle_send_%d_%d%c",&track,&bus,&extra)==2&&track>=0&&track<RACK_TRACKS&&bus>=0&&bus<2){
        float v=parse_float(value,0);if(isfinite(v)){r->oracle_fx.sends[track][bus]=clamp01(v);r->track[r->focus]->rev++;if(r->project_active){r->project_dirty=1;r->project_wait=0;}}return;
    }
    if(sscanf(key,"oracle_color_%d%c",&bus,&extra)==1&&bus>=0&&bus<2){
        float a,b,c;
        if(sscanf(value,"%f,%f,%f",&a,&b,&c)==3&&isfinite(a)&&isfinite(b)&&isfinite(c)){
            r->oracle_fx.color[bus][0]=clamp01(a);r->oracle_fx.color[bus][1]=clamp01(b);r->oracle_fx.color[bus][2]=clamp01(c);
            r->return_dirty=1;r->track[r->focus]->rev++;if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        }return;
    }
    if(!strcmp(key,"oracle_grey")){
        oracle_grey_cfg_t q;
        if(sscanf(value,"%f,%f,%f",&q.amount,&q.time,&q.feedback)==3&&isfinite(q.amount)&&isfinite(q.time)&&isfinite(q.feedback)){
            q.amount=clamp01(q.amount);q.time=clamp01(q.time);q.feedback=clamp01(q.feedback);
            r->oracle_fx.grey=q;r->track[r->focus]->rev++;if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        }return;
    }
    if(!strcmp(key,"resample_start")){
        int track,pad,source=0;
        int fields=sscanf(value,"%d,%d,%d",&track,&pad,&source);
        if(fields<2||track<0||track>=RACK_TRACKS||pad<0||pad>=DRUM_PADS||source<0||source>11||
           !r->resample_data||!r->project_thread_started||atomic_load(&r->sample_job)!=0||atomic_load(&r->resample_active))return;
        if(source>=8&&(!r->loops[source-8].data||r->loops[source-8].frames<128||r->loops[source-8].recording)){
            r->sample_status=-1;return;
        }
        r->sample_track=track;r->sample_pad=pad;r->resample_source=source;r->slice_count=0;r->resample_frames=0;
        r->sample_status=3;atomic_store(&r->resample_active,1);return;
    }
    if(!strcmp(key,"resample_stop")){
        if(atomic_load(&r->resample_active)==1)atomic_store(&r->resample_active,2);
        return;
    }
    if(!strcmp(key,"sample_slice_load")){
        if(atomic_load(&r->resample_active))return;
        char text[1024],name[SAMPLE_NAME]={0};int track,first,count=0,points[88];
        if(strlen(value)>=sizeof(text))return;
        strcpy(text,value);char *save=NULL,*tok=strtok_r(text,",",&save);
        if(!tok)return;
        track=atoi(tok);tok=strtok_r(NULL,",",&save);if(!tok)return;
        snprintf(name,sizeof(name),"%s",tok);tok=strtok_r(NULL,",",&save);if(!tok)return;first=atoi(tok);
        tok=strtok_r(NULL,",",&save);
        if(tok&&tok[0]=='~'){
            const char *alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
            size_t n=strlen(tok+1);if(n%2||n>176)return;
            for(size_t j=1;j<=n;j+=2){
                const char *a=strchr(alphabet,tok[j]),*b=strchr(alphabet,tok[j+1]);
                if(!a||!b)return;
                int v=(int)(((a-alphabet)*64+(b-alphabet))*10000/4096);
                if(count&&v<=points[count-1])return;
                points[count++]=v;
            }
            tok=strtok_r(NULL,",",&save);
        }else while(tok&&count<88){
            char *end;long v=strtol(tok,&end,10);
            if(*end||v<0||v>=10000||(count&&v<=points[count-1]))return;
            points[count++]=(int)v;tok=strtok_r(NULL,",",&save);
        }
        if(tok||track<0||track>=RACK_TRACKS||first<0||first+count>DRUM_PADS||!count||
           !valid_sample_name(name)||!r->project_thread_started)return;
        int expected=0;
        if(atomic_compare_exchange_strong(&r->sample_job,&expected,-1)){
            r->sample_track=track;r->sample_pad=first;r->slice_first=first;r->slice_count=count;
            memcpy(r->slice_points,points,(size_t)count*sizeof(int));
            r->slice_points[count]=10000;
            snprintf(r->sample_request,sizeof(r->sample_request),"%s",name);
            r->sample_status=1;atomic_store(&r->sample_job,1);
        }return;
    }
    if(!strcmp(key,"sample_load")){
        if(atomic_load(&r->resample_active))return;
        char text[256],name[SAMPLE_NAME]={0};if(strlen(value)>=sizeof(text))return;snprintf(text,sizeof(text),"%s",value);
        char *p=text,*end=NULL;long track=strtol(p,&end,10);if(end==p||*end!=',')return;p=end+1;
        long pad=strtol(p,&end,10);if(end==p||*end!=',')return;p=end+1;
        while(*p==' ')p++;
        snprintf(name,sizeof(name),"%s",p);
        if(track<0||track>=RACK_TRACKS||pad<0||pad>=DRUM_PADS||!valid_sample_name(name)||!r->project_thread_started)return;
        int expected=0;
        if(atomic_compare_exchange_strong(&r->sample_job,&expected,-1)){
            r->slice_count=0;r->sample_track=(int)track;r->sample_pad=(int)pad;snprintf(r->sample_request,sizeof(r->sample_request),"%s",name);
            r->sample_status=1;atomic_store(&r->sample_job,1);
        }return;
    }
    int st=-1,sp=-1;
    if(sscanf(key,"sample_assign_%d_%d",&st,&sp)==2&&st>=0&&st<RACK_TRACKS&&sp>=0&&sp<DRUM_PADS){
        int slot=(int)strtol(value,NULL,10);
        if(slot>=0&&slot<SAMPLE_SLOTS&&r->sample_names[slot][0]&&!r->samples[slot]){
            int expected=0;if(atomic_compare_exchange_strong(&r->sample_job,&expected,-1)){
                r->sample_track=st;r->sample_pad=sp;r->slice_count=0;
                snprintf(r->sample_request,sizeof(r->sample_request),"%s",r->sample_names[slot]);
                r->sample_status=1;atomic_store(&r->sample_job,1);
            }else r->sample_status=-1;
            return;
        }
        bind_sample(r,st,sp,slot);
        if(slot>=0&&r->samples[slot]){
            /* A loaded sample is an instrument on this track. Reuse the rack's
               one-shot sample voice and pad sequencer, even from a synth track. */
            if(!r->track[st]->engine_mode){r->track[st]->engine_mode=11;r->track[st]->drum_engine_choice=10;r->track[st]->key_layout=4;}
            r->kit_preset[st]=-1;
        }else if(r->track[st]->engine_mode==11){
            int any=0;for(int pad=0;pad<DRUM_PADS;pad++)if(r->track[st]->sample_data[pad]&&r->track[st]->sample_length[pad]>1){any=1;break;}
            if(!any){r->track[st]->engine_mode=0;r->track[st]->key_layout=0;}
        }
        r->track[st]->rev++;
        if(r->project_active){r->project_dirty=1;r->project_wait=0;}return;
    }
    if(!strcmp(key,"vary_kicks")||!strcmp(key,"vary_kit")){
        /* Backward-compatible command name, now varies the complete rack. */
        aftertime_state_t *dst=r->track[r->focus];unsigned seed=r->project_seed+dst->rev+0x51u;
        capture_browse_undo(r);
        for(int pad=0;pad<DRUM_PADS;pad++)vary_drum_voice(dst,pad,&seed);
        r->kit_preset[r->focus]=-1;dst->rev++;
        if(r->project_active){r->project_dirty=1;r->project_wait=0;}return;
    }
    if(!strcmp(key,"vary_sound")){
        aftertime_state_t *dst=r->track[r->focus];unsigned seed=r->project_seed+dst->rev+0x91u;
        int pad=dst->drum_focus;unsigned supplied=0;
        if(dst->engine_mode){int got=sscanf(value,"%d,%u",&pad,&supplied);if(got==2)seed=supplied;else if(got==1)seed^=(unsigned)pad*7919u;}
        else {unsigned parsed=parse_uint(value,0);if(parsed)seed=parsed;}
        capture_browse_undo(r);
        if(dst->engine_mode)vary_drum_voice(dst,pad,&seed);
        else {vary_synth_patch(dst,&seed);r->synth_preset[r->focus]=-1;}
        dst->rev++;if(r->project_active){r->project_dirty=1;r->project_wait=0;}return;
    }
    if(!strcmp(key,"preview_key")){
        int kind,index,note;float velocity;
        if(sscanf(value,"%d,%d,%d,%f",&kind,&index,&note,&velocity)!=4||kind<0||kind>1||
           index<0||index>=(kind?FACTORY_KIT_COUNT:FACTORY_SYNTH_COUNT)||note<0||note>127||!isfinite(velocity))return;
        aftertime_state_t *dst=r->preview;
        if(r->preview_left<=0||r->preview_kind!=kind||r->preview_index!=index){
          memcpy(dst,r->track[r->focus],sizeof(*dst));memset(dst->voices,0,sizeof(dst->voices));memset(dst->drums,0,sizeof(dst->drums));
          memset(dst->fx_l,0,sizeof(dst->fx_l));memset(dst->fx_r,0,sizeof(dst->fx_r));dst->filter_l=dst->filter_r=0;memset(dst->ladder,0,sizeof(dst->ladder));dst->seq_running=0;
          dst->engine_mode=kind?1:0;
          if(kind){factory_kit_apply(dst,(unsigned)index);memset(dst->sample_data,0,sizeof(dst->sample_data));memset(dst->sample_length,0,sizeof(dst->sample_length));}
          else factory_synth_apply(dst,(unsigned)index);
          r->preview_kind=kind;r->preview_index=index;r->preview_release=0;
        }
        if(kind)trigger_drum(dst,note%DRUM_PADS,clamp01(velocity));else note_on(dst,note,clamp01(velocity),0);
        r->preview_left=(int)(SAMPLE_RATE*12.0f);return;
    }
    if(!strcmp(key,"preview_key_off")){
        int note=(int)parse_uint(value,60);
        for(int i=0;i<VOICE_COUNT;i++)if(r->preview->voices[i].active&&r->preview->voices[i].note==note)r->preview->voices[i].released=1;
        return;
    }
    if(!strcmp(key,"preview_patch")){
        int kind;unsigned index;
        if(sscanf(value,"%d,%u",&kind,&index)!=2||kind<0||kind>1||
           (kind==0?index>=FACTORY_SYNTH_COUNT:index>=FACTORY_KIT_COUNT))return;
        r->preview_kind=-1;
        aftertime_state_t *dst=r->preview;
        memcpy(dst,r->track[r->focus],sizeof(*dst));
        memset(dst->voices,0,sizeof(dst->voices));memset(dst->drums,0,sizeof(dst->drums));
        memset(dst->fx_l,0,sizeof(dst->fx_l));memset(dst->fx_r,0,sizeof(dst->fx_r));
        dst->filter_l=dst->filter_r=0;memset(dst->ladder,0,sizeof(dst->ladder));dst->seq_running=0;
        dst->engine_mode=kind?1:0;
        if(kind){
            factory_kit_apply(dst,index);
            memset(dst->sample_data,0,sizeof(dst->sample_data));
            memset(dst->sample_length,0,sizeof(dst->sample_length));
            for(int i=0;i<DRUM_PADS;i++)dst->drums[i].noise_state=0x1234u+(unsigned)i*7919u;
            trigger_drum(dst,0,.85f);
            trigger_drum(dst,4,.72f);
            trigger_drum(dst,8,.55f);
            trigger_drum(dst,15,.42f);
        }else{
            factory_synth_apply(dst,index);
            note_on(dst,60,.85f,0);note_on(dst,67,.65f,0);
        }
        r->preview_left=(int)(SAMPLE_RATE*2.0f);
        r->preview_release=kind==0;
        return;
    }
    int audition=!strcmp(key,"preview_sound"),apply=!strcmp(key,"apply_sound");
    if(audition||apply){
        int pad,model,variant;float pitch,tail,color;
        if(sscanf(value,"%d,%d,%d,%f,%f,%f",&pad,&model,&variant,&pitch,&tail,&color)!=6||
           pad<0||pad>=DRUM_PADS||model<0||model>=16||variant<0||variant>3||
           !isfinite(pitch)||!isfinite(tail)||!isfinite(color))return;
        aftertime_state_t *dst=r->track[r->focus];
        if(audition){
            r->preview_kind=-1;
            dst=r->preview;memcpy(dst,r->track[r->focus],sizeof(*dst));
            dst->engine_mode=dst->engine_mode?dst->engine_mode:1;dst->seq_running=0;
            memset(dst->voices,0,sizeof(dst->voices));memset(dst->drums,0,sizeof(dst->drums));
            memset(dst->fx_l,0,sizeof(dst->fx_l));memset(dst->fx_r,0,sizeof(dst->fx_r));
            dst->filter_l=dst->filter_r=0;memset(dst->ladder,0,sizeof(dst->ladder));
            for(int i=0;i<DRUM_PADS;i++)dst->drums[i].noise_state=0x1234u+(unsigned)i*7919u;
        }
        dst->sample_data[pad]=NULL;dst->sample_length[pad]=0;
        memset(dst->drum_waves[pad],255,sizeof(dst->drum_waves[pad]));
        if(apply)r->sample_map[r->focus][pad]=-1;
        dst->drum_model[pad]=model;dst->drum_ext.variant[pad]=(unsigned char)variant;
        dst->drum_pitch[pad]=clamp01(pitch);dst->drum_tail[pad]=clamp01(tail);dst->drum_color[pad]=clamp01(color);
        if(audition){trigger_drum(dst,pad,.85f);r->preview_release=0;r->preview_left=(int)(SAMPLE_RATE*2.0f);}
        else {dst->rev++;if(r->project_active){r->project_dirty=1;r->project_wait=0;}}
        return;
    }
    if(!strcmp(key,"preview_stop")){r->preview_left=0;return;}
    int it=-1,ix=-1;
    if(sscanf(key,"insert_repeat_%d_%d",&it,&ix)==2&&it>=0&&it<RACK_TRACKS&&ix>=0&&ix<INSERT_COUNT){
        beat_repeat_cfg_t q=r->beat_repeat[it][ix];
        if(sscanf(value,"%f,%f,%f,%f,%f,%f,%f,%f,%f,%f,%f,%f,%f",
            &q.grid,&q.interval,&q.offset,&q.chance,&q.gate,&q.decay,&q.pitch,&q.variation,
            &q.pitch_decay,&q.mode,&q.filter,&q.filter_freq,&q.manual)==13){
            q=beat_repeat_sanitize(q);r->beat_repeat[it][ix]=q;
            if(r->record_armed&&r->running){
                int step=r->track[it]->seq_step%SEQ_STEPS;
                r->beat_repeat_lock[it][step][ix]=q;
                r->insert_lock[it][step][ix]=r->inserts[it][ix];
                r->insert_mask[it][step]|=(unsigned char)(1u<<ix);
            }
            r->track[r->focus]->rev++;if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        }
        return;
    }
    if(sscanf(key,"insert_%d_%d",&it,&ix)==2&&it>=0&&it<RACK_TRACKS&&ix>=0&&ix<INSERT_COUNT){
        insert_config_t q=r->inserts[it][ix];int old=q.type;
        if(sscanf(value,"%d,%f,%f,%f,%f,%f",&q.type,&q.mix,&q.amount,&q.tone,&q.rate,&q.feedback)==6&&
           q.type>=0&&q.type<=28&&isfinite(q.mix)&&isfinite(q.amount)&&isfinite(q.tone)&&isfinite(q.rate)&&isfinite(q.feedback)){
            q.mix=clamp01(q.mix);q.amount=clamp01(q.amount);q.tone=clamp01(q.tone);q.rate=clamp01(q.rate);q.feedback=clamp01(q.feedback);
            r->inserts[it][ix]=q;
            if(old!=q.type&&q.type==28)r->beat_repeat[it][ix]=beat_repeat_default();
            if(r->record_armed&&r->running){
              int step=r->track[it]->seq_step%SEQ_STEPS;
              r->insert_lock[it][step][ix]=q;r->insert_mask[it][step]|=(unsigned char)(1u<<ix);
              if(q.type==28)r->beat_repeat_lock[it][step][ix]=r->beat_repeat[it][ix];
            }
            if(old!=q.type)memset(&r->insert_state[it*INSERT_COUNT+ix],0,sizeof(insert_state_t));
            r->track[r->focus]->rev++;if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        }return;
    }
    int route_index=-1;
    if(sscanf(key,"side_route_%d",&route_index)==1&&route_index>=0&&route_index<4){
        side_route_t q=r->side_routes[route_index];
        if(sscanf(value,"%d,%d,%d,%d,%f,%f,%f",&q.source,&q.pad,&q.destination,&q.target,&q.depth,&q.attack,&q.release)==7 &&
           q.source>=0&&q.source<RACK_TRACKS&&q.pad>=-1&&q.pad<DRUM_PADS&&q.destination>=0&&q.destination<RACK_TRACKS&&q.target>=0&&q.target<=6&&
           isfinite(q.depth)&&isfinite(q.attack)&&isfinite(q.release)){
            q.depth=fmaxf(-1,fminf(1,q.depth));q.attack=clamp01(q.attack);q.release=clamp01(q.release);
            r->side_routes[route_index]=q;r->track[r->focus]->rev++;
            if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        }
        return;
    }
    if(!strcmp(key,"master_video_mod")){
        float a,b,c,d;
        if(sscanf(value,"%f,%f,%f,%f",&a,&b,&c,&d)==4&&isfinite(a)&&isfinite(b)&&isfinite(c)&&isfinite(d)){
            r->mod_runtime.external[0]=fmaxf(-1,fminf(1,a));r->mod_runtime.external[1]=fmaxf(-1,fminf(1,b));
            r->mod_runtime.external[2]=clamp01(c);r->mod_runtime.external[3]=clamp01(d);r->mod_runtime.external_age=0;
        }return;
    }
    if(!strcmp(key,"groove")||!strcmp(key,"full_velocity")||!strcmp(key,"quant_grid")||!strcmp(key,"quant_strength")){
      for(int t=0;t<RACK_TRACKS;t++)core_set_param(r->track[t],key,value);
      if(r->project_active){r->project_dirty=1;r->project_wait=0;}
      return;
    }
    if(!strcmp(key,"arp_mode")||!strcmp(key,"arp_rate")){
      core_set_param(r->track[r->focus],key,value);return;
    }
    if(!strcmp(key,"quantize_clip")){
      float strength=clamp01(parse_float(value,1));
      aftertime_state_t *q=r->track[r->focus];
      /* Manual quantize remains available when live recording is free. */
      int grid=q->quant_grid?q->quant_grid:3;
      float unit=grid==4?.5f:grid==5?.25f:1.0f;
      for(int lane=0;lane<2;lane++)for(int st=0;st<SEQ_STEPS;st++){
        float offset=q->trig[lane][st][2]/100.0f;
        float target=fminf(.99f,roundf(offset/unit)*unit);
        q->trig[lane][st][2]=(unsigned char)roundf(100*(offset+(target-offset)*strength));
      }
      r->track[r->focus]->rev++;return;
    }
    if(!strcmp(key,"click_on")){r->click_on=parse_uint(value,0)!=0;if(r->project_active){r->project_dirty=1;r->project_wait=0;}return;}
    if(!strcmp(key,"click_level")){r->click_level=clamp01(parse_float(value,.5f));if(r->project_active){r->project_dirty=1;r->project_wait=0;}return;}

    if(!strcmp(key,"project_startup")){
        /* Retained as a compatibility key for old Remote Studio pages. */
        r->startup_last=1;return;
    }
    if(!strcmp(key,"project_new")){
        if(!r->project_active){r->project_active=1;r->project_dirty=1;r->project_wait=0;r->track[r->focus]->rev++;return;}
        if(r->project_active&&r->project_dirty){r->project_pending_new=1;return;}
        if(atomic_load(&r->project_job)!=0){r->project_pending_new=1;return;}
        project_new(r);return;
    }
    if(!strcmp(key,"project_save")){
        if(!r->project_active)r->project_active=1;
        r->project_dirty=1;project_request_save(r);return;
    }
    if(!strcmp(key,"project_load")){
        if(!r->project_thread_started)return;
        r->project_pending_load=1;return;
    }
    if(r->project_active){
        /* Transport, audition and visual pulses do not modify the project. */
        if(strncmp(key,"preview_",8)&&strncmp(key,"browser_",8)&&strcmp(key,"seq_running")&&strcmp(key,"play_note")&&strcmp(key,"play_release")&&
           strcmp(key,"play_velocity")&&strcmp(key,"drum_hold")&&strcmp(key,"drum_release")&&strcmp(key,"drum_trigger")&&strncmp(key,"pulse_",6)){
            r->project_dirty=1;r->project_wait=0;
        }
    }
    int mi=-1;
    if(sscanf(key,"master_src_%d",&mi)==1&&mi>=0&&mi<MOD_SOURCES){
        master_source_t q=r->master_mod.source[mi];
        if(sscanf(value,"%f,%f,%f,%f,%f,%f,%f",&q.rate,&q.shape,&q.sync,&q.attack,&q.decay,&q.sustain,&q.release)==7){
            q.rate=clamp01(q.rate);q.shape=clamp01(q.shape);q.sync=clamp01(q.sync);
            q.attack=clamp01(q.attack);q.decay=clamp01(q.decay);q.sustain=clamp01(q.sustain);q.release=clamp01(q.release);
            r->master_mod.source[mi]=q;r->track[r->focus]->rev++;
        }return;
    }
    if(sscanf(key,"master_route_%d",&mi)==1&&mi>=0&&mi<MOD_ROUTES){
        master_route_t q={-1,0,0,0};
        if(sscanf(value,"%d,%d,%f,%f",&q.source,&q.target,&q.depth,&q.slew)==4&&q.source>=-1&&q.source<21&&q.target>=0&&q.target<20){
            q.depth=fmaxf(-1,fminf(1,q.depth));q.slew=clamp01(q.slew);
            r->master_mod.route[mi]=q;r->mod_runtime.route_value[mi]=0;r->track[r->focus]->rev++;
        }return;
    }
    for(int i=0;i<FILTER_KEYS;i++)if(!strcmp(key,filter_names[i])){
        r->master_filter[i]=clamp01(parse_float(value,r->master_filter[i]));r->track[r->focus]->rev++;return;
    }
    if(!strncmp(key,"masterrecord_",13)){
        aftertime_state_t *focus=r->track[r->focus];const char *name=key+13;
        int step=focus->engine_mode?focus->drum_step:focus->seq_step;
        for(int i=0;i<FILTER_KEYS;i++)if(!strcmp(name,filter_names[i])){
            r->filter_lock[r->focus][step][i]=clamp01(parse_float(value,0));
            r->master_mask[r->focus][step]|=1u<<(16+i);return;
        }
        for(int i=0;i<MASTER_KEYS;i++)if(!strcmp(name,master_names[i])){
            r->master_lock[r->focus][step][i]=clamp01(parse_float(value,0));
            r->master_mask[r->focus][step]|=1u<<i;return;
        }
        return;
    }
    if(!strncmp(key,"masterlock_",11)){
        int step=-1;char name[32]={0};
        if(sscanf(key,"masterlock_%d_%31s",&step,name)==2&&step>=0&&step<SEQ_STEPS){
            for(int i=0;i<FILTER_KEYS;i++)if(!strcmp(name,filter_names[i])){
                r->filter_lock[r->focus][step][i]=clamp01(parse_float(value,0));
                r->master_mask[r->focus][step]|=1u<<(16+i);r->track[r->focus]->rev++;return;
            }
            for(int i=0;i<MASTER_KEYS;i++)if(!strcmp(name,master_names[i])){
                r->master_lock[r->focus][step][i]=clamp01(parse_float(value,0));
                r->master_mask[r->focus][step]|=1u<<i;r->track[r->focus]->rev++;return;
            }
        }
        return;
    }
    int from=-1,to=-1;
    if(sscanf(key,"stepcopy_%d_%d",&from,&to)==2){
        if(from>=0&&from<SEQ_STEPS&&to>=0&&to<SEQ_STEPS){
            r->master_mask[r->focus][to]=r->master_mask[r->focus][from];
            memcpy(r->master_lock[r->focus][to],r->master_lock[r->focus][from],sizeof(r->master_lock[0][0]));
            memcpy(r->filter_lock[r->focus][to],r->filter_lock[r->focus][from],sizeof(r->filter_lock[0][0]));
        }
        core_set_param(r->track[r->focus],key,value);return;
    }
    if(!strcmp(key,"morph_capture")){
      int slot=(int)parse_uint(value,99);
      if(slot>=0&&slot<8){
        morph_capture(r,slot,r->track[r->focus]);
        morph_apply(r,(float)(slot%4)/3.0f,(float)(slot/4));
      }
      return;
    }
    if(!strcmp(key,"morph_randomize")){morph_randomize(r);return;}
    if(!strcmp(key,"morph_factory")){
      int slot=-1,kind=-1,index=-1;
      if(sscanf(value,"%d,%d,%d",&slot,&kind,&index)==3&&slot>=0&&slot<8&&
         kind==(r->track[r->focus]->engine_mode!=0)&&index>=0&&index<(kind?FACTORY_KIT_COUNT:FACTORY_SYNTH_COUNT)&&
         morph_factory_allowed(kind,index)){
        memcpy(r->preview,r->track[r->focus],sizeof(*r->preview));r->preview_left=0;
        if(kind)factory_kit_apply(r->preview,(unsigned)index);else factory_synth_apply(r->preview,(unsigned)index);
        morph_capture(r,slot,r->preview);
        for(int j=0;j<INSERT_COUNT;j++)r->morph[r->focus].slots[slot].inserts[j]=factory_insert_config((unsigned)index,kind,j);
        /* Loading a snapshot should make it audible immediately. Otherwise
           the user can fill the bank successfully but hear no change until
           they happen to move the XY pad. */
        morph_apply(r,(float)(slot%4)/3.0f,(float)(slot/4));
      }return;
    }
    if(!strcmp(key,"browser_request")){r->browser_request++;r->browser_open=1;r->track[r->focus]->rev++;return;}
    if(!strcmp(key,"browser_close")){r->browser_open=0;r->track[r->focus]->rev++;return;}
    if(!strcmp(key,"browser_cursor")){r->browser_cursor=(int)parse_uint(value,0);r->track[r->focus]->rev++;return;}
    int mix_slot=-1;char mix_extra;
    if(sscanf(key,"morph_weight_%d%c",&mix_slot,&mix_extra)==1&&mix_slot>=0&&mix_slot<8){
        morph_set_mix(r,mix_slot,parse_float(value,0));return;
    }
    if(!strcmp(key,"morph_xy")){
      float x,y;if(sscanf(value,"%f,%f",&x,&y)==2&&isfinite(x)&&isfinite(y))morph_apply(r,x,y);return;
    }
    if(!strcmp(key,"clear_automation")){
        /* 0 synth, 1 drums, 2 picture across tracks, 3 all on focused track.
         * Leave notes, base values and the other scopes intact. */
        int scope=(int)parse_uint(value,0);
        if(scope<0||scope>3)return;
        if(scope==2){r->undo_count=0;r->redo_count=0;r->browse_valid=0;r->visual_clear_rev++;}
        else capture_sequence_undo(r,r->focus);
        const uint64_t video_mask=((UINT64_C(0xff)<<10)|(UINT64_C(0xff)<<39));
        for(int slot=0;slot<RACK_TRACKS;slot++){
            if(scope!=2&&slot!=r->focus)continue;
            aftertime_state_t *t=r->track[slot];
            for(int step=0;step<SEQ_STEPS;step++){
                if(scope==2)t->seq_mask[step]&=~video_mask;
                if(scope==0||scope==3){
                    t->seq_mask[step]&=scope==3?0:video_mask;
                    t->spectral.lock_mask[step]=0;t->lfo_mask[step]=0;
                }
                if(scope==1||scope==3){
                    t->drum_lock_mask[step]=0;
                    memset(t->pad_mask[step],0,sizeof(t->pad_mask[step]));
                    memset(t->fold_mask[step],0,sizeof(t->fold_mask[step]));
                    memset(t->drum_ext.mask[step],0,sizeof(t->drum_ext.mask[step]));
                }
                if(scope==0||scope==1||scope==3)r->insert_mask[slot][step]=0;
                if(scope==3)r->master_mask[slot][step]=0;
            }
            if(scope==2)for(int i=0;i<PARAM_COUNT;i++)if(video_mask&(UINT64_C(1)<<i))t->locked[i]=-1;
            if(scope==0||scope==3){
                for(int i=0;i<PARAM_COUNT;i++)if(scope==3||!(video_mask&(UINT64_C(1)<<i)))t->locked[i]=-1;
                for(int i=0;i<10;i++)t->lfo_active[i]=-1;
            }
            if(scope==1||scope==3)for(int i=0;i<DRUM_PARAM_COUNT;i++)t->drum_locked[i]=-1;
            t->rev++;
        }
        if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        return;
    }
    if(!strcmp(key,"browse_begin")){capture_browse_undo(r);return;}
    if(!strcmp(key,"transport_restart")){
      r->running=1;r->transport_seconds=0;r->click_clock=0;r->click_beat=0;r->click_left=0;
      for(int n=0;n<RACK_TRACKS*INSERT_COUNT;n++)r->insert_state[n].beat_clock_valid=0;
      for(int t=0;t<RACK_TRACKS;t++)core_set_param(r->track[t],"seq_running","1");
      return;
    }
    if(!strcmp(key,"history_begin")){capture_sequence_undo(r,r->focus);return;}
    if(!strcmp(key,"sequence_redo")){if(!swap_browse_history(r,2))restore_sequence_redo(r);return;}
    if(!strcmp(key,"sequence_undo")){if(!swap_browse_history(r,1)){r->browse_valid=0;restore_sequence_undo(r);}return;}
    if(!strcmp(key,"delete_note")){
        int note=(int)parse_uint(value,128);
        if(note<0||note>127)return;
        capture_sequence_undo(r,r->focus);
        aftertime_state_t *s=r->track[r->focus];
        for(int step=0;step<SEQ_STEPS;step++){
            int count=0;
            for(int i=0;i<s->seq_count[step]&&i<8;i++)if(s->seq_notes[step][i]!=note)s->seq_notes[step][count++]=s->seq_notes[step][i];
            s->seq_count[step]=count;s->seq_on[step]=count>0;
        }
        s->rev++;return;
    }
    if(!strcmp(key,"delete_drum")){
        int pad=(int)parse_uint(value,DRUM_PADS);
        if(pad<0||pad>=DRUM_PADS)return;
        capture_sequence_undo(r,r->focus);
        aftertime_state_t *s=r->track[r->focus];
        for(int step=0;step<SEQ_STEPS;step++){
            s->pad_steps[step][pad]=0;s->pad_pitches[step][pad]=0;
            if(pad<4)s->drum_pattern[step]&=~(1u<<pad);
            s->pad_mask[step][pad]=0;s->fold_mask[step][pad]=0;
        }
        s->rev++;return;
    }
    if(!strcmp(key,"track_clear")){
        int slot=(int)parse_uint(value,RACK_TRACKS);
        if(slot<0||slot>=RACK_TRACKS)return;
        capture_sequence_undo(r,slot);
        for(int step=0;step<SEQ_STEPS;step++){
            char index[16];snprintf(index,sizeof(index),"%d",step);
            core_set_param(r->track[slot],"stepclear",index);
            r->master_mask[slot][step]=0;r->insert_mask[slot][step]=0;
        }
        return;
    }
    if(!strcmp(key,"stepclear")){capture_sequence_undo(r,r->focus);r->master_mask[r->focus][(int)parse_uint(value,0)%SEQ_STEPS]=0;}
    int mute_slot=-1;
    if(sscanf(key,"track_mute_%d",&mute_slot)==1&&mute_slot>=0&&mute_slot<RACK_TRACKS){
        r->muted[mute_slot]=parse_uint(value,0)!=0;r->track[mute_slot]->rev++;return;
    }
    if(!strcmp(key,"clear_locks_step")){
        int step=(int)parse_uint(value,0)%SEQ_STEPS;
        r->master_mask[r->focus][step]=0;
    }
    for(int i=0;i<MASTER_KEYS;i++)if(!strcmp(key,master_names[i])){
        r->master[i]=clamp01(parse_float(value,r->master[i]));r->master_dirty=1;
        r->track[r->focus]->rev++;return;
    }
    int gain_slot=-1;
    if(sscanf(key,"track_gain_%d",&gain_slot)==1&&gain_slot>=0&&gain_slot<RACK_TRACKS){
        r->gain[gain_slot]=clamp01(parse_float(value,r->gain[gain_slot]));
        r->track[gain_slot]->rev++;return;
    }
    if(!strcmp(key,"track_select")){
        r->focus=(int)(parse_uint(value,0)%RACK_TRACKS);
        r->track[r->focus]->rev++;return;
    }
    aftertime_state_t *s=r->track[r->focus];
    if(!strcmp(key,"record_armed")){r->record_armed=parse_uint(value,0)!=0;return;}
    if(!strncmp(key,"video_record_",13)){
        const char *name=key+13;
        for(int i=0;i<PARAM_COUNT;i++)if(!strcmp(name,param_names[i])&&((i>=10&&i<=17)||(i>=39&&i<=46))){
            aftertime_state_t *v=r->track[0];char lock[80];
            snprintf(lock,sizeof(lock),"lock_%d_%s",v->seq_step,name);
            core_set_param(v,lock,value);return;
        }
        return;
    }
    if(!strcmp(key,"generate_sound")){
        capture_browse_undo(r);
        unsigned seed=parse_uint(value,1),z=seed;
        if(s->engine_mode){
            rack_load_kit(r,r->focus,seed%FACTORY_KIT_COUNT);
            for(int pad=0;pad<DRUM_PADS;pad++){
                if(s->sample_data[pad])continue;
                /* Preserve the kit's roles. Vary articulations within each role. */
                float u=kit_variation(&z)-.5f;
                s->drum_pitch[pad]=clamp01(s->drum_pitch[pad]+u*.20f);
                s->drum_tail[pad]=clamp01(s->drum_tail[pad]+(kit_variation(&z)-.5f)*.28f);
                s->drum_color[pad]=clamp01(s->drum_color[pad]+(kit_variation(&z)-.5f)*.28f);
                s->drum_ext.variant[pad]=(unsigned char)(project_rand(&z)%4);
            }
        }else{
            rack_load_synth(r,r->focus,seed%FACTORY_SYNTH_COUNT);
            spectral_family(&s->spectral,seed);
            s->extra[16]=.18f+.62f*kit_variation(&z);
            s->extra[17]=kit_variation(&z);s->extra[18]=kit_variation(&z);
            s->extra[19]=.15f+.65f*kit_variation(&z);
            s->extra[20]=kit_variation(&z);s->extra[21]=kit_variation(&z);
            r->synth_preset[r->focus]=-1;
        }
        for(int j=0;j<3;j++){
            insert_config_t *q=&r->inserts[r->focus][j];
            static const int choices[3][4]={{1,2,3,7},{4,5,6,0},{0,1,4,5}};
            int type=choices[j][project_rand(&z)%4];
            if(q->type!=type)memset(&r->insert_state[r->focus*INSERT_COUNT+j],0,sizeof(insert_state_t));
            q->type=type;q->mix=type?.08f+.25f*kit_variation(&z):0;
            q->amount=.2f+.55f*kit_variation(&z);q->tone=.25f+.55f*kit_variation(&z);
            q->rate=.12f+.65f*kit_variation(&z);q->feedback=.12f+.42f*kit_variation(&z);
        }
        /* Two playable modulation sources accompany each generated sound. */
        static const int synth_targets[]={1,2,3,4,16,17,18,19,20,21,22,24};
        static const int drum_targets[]={5,6,7,8,9,10,11,14};
        for(int i=0;i<2;i++){
            lfo_t *l=&s->lfo[i];
            l->rate=.08f+.72f*kit_variation(&z);l->depth=.06f+.32f*kit_variation(&z);
            l->shape=(int)(project_rand(&z)%4);l->sync=1;
            l->target=s->engine_mode?drum_targets[project_rand(&z)%(sizeof(drum_targets)/sizeof(drum_targets[0]))]:
                synth_targets[project_rand(&z)%(sizeof(synth_targets)/sizeof(synth_targets[0]))];
        }
        s->rev++;return;
    }
    if(!strcmp(key,"generate_routes")){
        unsigned z=parse_uint(value,1);
        master_mod_defaults(&r->master_mod);
        for(int i=0;i<4;i++){
            r->master_mod.source[i].rate=kit_variation(&z);
            r->master_mod.source[i].shape=kit_variation(&z);
        }
        static const int dest[]={1,2,3,8,10,11,12,16,17,18,19};
        for(int i=0;i<6;i++){
            master_route_t *q=&r->master_mod.route[i];
            q->source=(int)(project_rand(&z)%13);
            q->target=dest[project_rand(&z)%(sizeof(dest)/sizeof(dest[0]))];
            q->depth=(kit_variation(&z)-.5f)*.7f;q->slew=kit_variation(&z)*.4f;
        }
        memset(&r->mod_runtime,0,sizeof(r->mod_runtime));s->rev++;return;
    }
    if(!strcmp(key,"synth_preset")){rack_load_synth(r,r->focus,parse_uint(value,0));return;}
    if(!strcmp(key,"kit_preset")){rack_load_kit(r,r->focus,parse_uint(value,0));return;}
    if(!strcmp(key,"drum_engine")){
        unsigned mode=parse_uint(value,0);
        s->drum_engine_choice=(int)(mode>11?11:mode);
        if(s->engine_mode)s->engine_mode=1+s->drum_engine_choice;
        s->rev++;
        return;
    }
    if(!strcmp(key,"track_mode")){
        int mode=(int)(parse_uint(value,0)%2);
        if(mode!=(s->engine_mode!=0)){
            if(s->engine_mode>0)s->drum_engine_choice=s->engine_mode-1;
            s->engine_mode=mode?1+s->drum_engine_choice:0;
            live_panic(s);
            if(mode)s->key_layout=4;else if(s->key_layout==4)s->key_layout=0;
            for(int i=0;i<VOICE_COUNT;i++)s->voices[i].active=0;
            for(int i=0;i<DRUM_PADS;i++)s->drums[i].active=0;
            s->rev++;
        }
        return;
    }
    if(!strcmp(key,"track_mute")){r->muted[r->focus]=parse_uint(value,0)!=0;s->rev++;return;}
    if(!strcmp(key,"track_gain")){r->gain[r->focus]=clamp01(parse_float(value,1));s->rev++;return;}
    /* Global video controls follow the rack across track selection. */
    for(int i=39;i<47;i++)if(!strcmp(key,param_names[i])){
        for(int t=0;t<RACK_TRACKS;t++)core_set_param(r->track[t],key,value);
        return;
    }
    if(!strcmp(key,"seq_running")||!strcmp(key,"tempo")){
        if(!strcmp(key,"tempo")&&r->project_active){r->project_dirty=1;r->project_wait=0;}
        if(!strcmp(key,"seq_running")){
            int running=parse_uint(value,0)!=0;
            /* Startup restores last.atp asynchronously. A Play press during
               that read is queued, never applied to the temporary boot rack. */
            if(running&&(r->project_pending_load||atomic_load(&r->project_job)==2||atomic_load(&r->project_job)==3)){
                r->project_resume_transport=1;return;
            }
            if(!running)r->project_resume_transport=0;
            if(r->running==running)return;
            r->running=running;if(running){r->transport_seconds=0;for(int n=0;n<RACK_TRACKS*INSERT_COUNT;n++)r->insert_state[n].beat_clock_valid=0;}
            r->click_clock=0; r->click_beat=0; r->click_left=0;
        }
        for(int i=0;i<RACK_TRACKS;i++)core_set_param(r->track[i],key,value);
        return;
    }
    if(!strcmp(key,"play_note")&&s->engine_mode!=0){
        trigger_drum(s,(int)(parse_uint(value,0)%DRUM_PADS),s->midi_velocity>0?s->midi_velocity:.85f);
        return;
    }
    if(!strncmp(key,"key_",4)&&r->project_active){r->project_dirty=1;r->project_wait=0;}
    core_set_param(s,key,value);
}
static unsigned rack_revision(const rack_t *r){
    unsigned rev=0;for(int i=0;i<RACK_TRACKS;i++)rev+=r->track[i]->rev;
    return rev;
}

/* Compact UI telemetry. Masks distinguish an unlocked value from a locked zero. */
static int rack_live_ui(const rack_t *r,char *buf,int len){
    const aftertime_state_t *s=r->track[r->focus];
    int step=s->engine_mode?s->drum_step:s->seq_step;
    if(step<0||step>=SEQ_STEPS)return -1;
    uint64_t mask=r->running?s->seq_mask[step]:0;
    unsigned pm=r->running?s->pad_mask[step][s->drum_focus]:0;
    unsigned dm=r->running?s->drum_lock_mask[step]:0;
    int n=snprintf(buf,(size_t)len,"%d|%d|%llx|",r->running,step,(unsigned long long)mask);
    if(n<0||n>=len)return -1;
    for(int i=0;i<PARAM_COUNT;i++){
        unsigned q=(mask&(UINT64_C(1)<<i))?(unsigned)(clamp01(s->seq_lock[step][i])*255+.5f):0;
        int w=snprintf(buf+n,(size_t)(len-n),"%02x",q);if(w<0||n+w>=len)return -1;
        n+=w;
    }
    int w=snprintf(buf+n,(size_t)(len-n),"|%x|",pm);if(w<0||n+w>=len)return -1;
        n+=w;
    for(int i=0;i<PAD_FIELDS;i++){
        unsigned q=(pm&(1u<<i))?(unsigned)(clamp01(s->pad_lock[step][s->drum_focus][i])*255+.5f):0;
        w=snprintf(buf+n,(size_t)(len-n),"%02x",q);if(w<0||n+w>=len)return -1;
        n+=w;
    }
    w=snprintf(buf+n,(size_t)(len-n),"|%x|",dm);if(w<0||n+w>=len)return -1;
        n+=w;
    for(int i=0;i<DRUM_PARAM_COUNT;i++){
        unsigned q=(dm&(1u<<i))?(unsigned)(clamp01(s->drum_lock[step][i])*255+.5f):0;
        w=snprintf(buf+n,(size_t)(len-n),"%02x",q);if(w<0||n+w>=len)return -1;
        n+=w;
    }
    w=snprintf(buf+n,(size_t)(len-n),"|%d,%d,%d,%d,%d,%d,%d,%d",
        atomic_load(&r->meter_readout[0]),atomic_load(&r->meter_readout[1]),
        atomic_load(&r->meter_readout[2]),atomic_load(&r->meter_readout[3]),
        atomic_load(&r->meter_hold_readout[0]),atomic_load(&r->meter_hold_readout[1]),
        atomic_load(&r->meter_hold_readout[2]),atomic_load(&r->meter_hold_readout[3]));
    if(w<0||n+w>=len)return -1;
    return n+w;
}
static int rack_meter_detail(const rack_t *r,char *buf,int len){
    int n=0;
    for(int i=0;i<6;i++){
      int w=snprintf(buf+n,(size_t)(len-n),"%s%d,%d,%d",i?"|":"",
        atomic_load(&r->precision[i].peak_db),atomic_load(&r->precision[i].rms_db),atomic_load(&r->precision[i].hold_db));
      if(w<0||n+w>=len)return -1;
        n+=w;
    }
    return n;
}
static int rack_get(void *instance,const char *key,char *buf,int len){
    rack_t *r=instance;if(!r||!key||!buf||len<=0)return -1;
    aftertime_state_t *s=r->track[r->focus];
    if(!strcmp(key,"spectrum_mode"))return snprintf(buf,(size_t)len,"%d",r->spectrum_mode);
    if(!strcmp(key,"live_ui"))return rack_live_ui(r,buf,len);
    if(!strcmp(key,"meter_detail"))return rack_meter_detail(r,buf,len);
    if(!strcmp(key,"browser_request"))return snprintf(buf,(size_t)len,"%u",r->browser_request);
    if(!strcmp(key,"browser_cursor"))return snprintf(buf,(size_t)len,"%d",r->browser_cursor);
    if(!strcmp(key,"morph_weights")){
      float w[8];morph_read_mix(r,w);
      return snprintf(buf,(size_t)len,"%d,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f",r->morph_direct[r->focus],
        (double)w[0],(double)w[1],(double)w[2],(double)w[3],(double)w[4],(double)w[5],(double)w[6],(double)w[7]);
    }
    if(!strcmp(key,"morph_status")){
      int mask=0;for(int i=0;i<8;i++)if(r->morph[r->focus].slots[i].valid&&r->morph[r->focus].slots[i].kind==(s->engine_mode!=0))mask|=1<<i;
      return snprintf(buf,(size_t)len,"%d,%.4f,%.4f",mask,(double)r->morph[r->focus].x,(double)r->morph[r->focus].y);
    }
    if(!strcmp(key,"rui_poll")){
        char note_hits[33],pad_hits[23],pitch_hits[20];sequence_led_masks(s,note_hits,pad_hits,pitch_hits);
        return snprintf(buf,(size_t)len,"%u:%d:%d:%d:%d:%d:%s:%s:%s",rack_revision(r),r->running,
            s->engine_mode?s->drum_step:s->seq_step,(int)(s->tempo+.5f),(r->undo_count+(r->browse_valid==1)),(r->redo_count+(r->browse_valid==2)),note_hits,pad_hits,pitch_hits);
    }
    if(!strcmp(key,"state")){
        int n=core_get_param(s,key,buf,len);
        if(n>0&&n<len){
            char *comma=strchr(buf,',');char head[48];
            int h=snprintf(head,sizeof(head),"{\"rev\":\"%u\"",rack_revision(r));
            if(!comma||h<0||n+(h-(int)(comma-buf))>=len)return -1;
            int old=(int)(comma-buf);
            memmove(buf+h,buf+old,(size_t)(n-old+1));memcpy(buf,head,(size_t)h);n+=h-old;
        }
        if(n<=0||n>=len||buf[n-1]!='}')return -1;
        int morph_mask=0;for(int i=0;i<8;i++)if(r->morph[r->focus].slots[i].valid&&r->morph[r->focus].slots[i].kind==(s->engine_mode!=0))morph_mask|=1<<i;
        char types[RACK_TRACKS+1],mutes[RACK_TRACKS+1];
        for(int i=0;i<RACK_TRACKS;i++){types[i]=r->track[i]->engine_mode?'D':'S';mutes[i]=r->muted[i]?'1':'0';}
        types[RACK_TRACKS]=0;mutes[RACK_TRACKS]=0;
        int extra=snprintf(buf+n-1,(size_t)(len-n+1),
            ",\"track_select\":\"%d\",\"track_mode\":\"%d\",\"track_mute\":\"%d\",\"track_gain\":\"%.3f\",\"tempo\":\"%.1f\",\"synth_preset\":\"%d\",\"kit_preset\":\"%d\",\"project_name\":\"%s\",\"project_active\":\"%d\",\"project_last\":\"%d\",\"project_job\":\"%d\",\"project_error\":\"%d\",\"rack_types\":\"%s\",\"rack_mutes\":\"%s\",\"key_layout\":\"%d\",\"key_octave\":\"%d\",\"key_root\":\"%d\",\"key_scale\":\"%d\",\"semitone_mode\":\"%d\",\"osc2_semitones\":\"%.0f\",\"voice_mode\":\"%d\"}",
            r->focus,s->engine_mode!=0,r->muted[r->focus],(double)r->gain[r->focus],(double)s->tempo,r->synth_preset[r->focus],r->kit_preset[r->focus],
            r->project_name,r->project_active,atomic_load(&r->project_last),atomic_load(&r->project_job),atomic_load(&r->project_error),types,mutes,s->key_layout,s->key_octave,s->key_root,s->key_scale,s->semitone_mode,(double)s->osc2_semitones,s->voice_mode);
        if(extra<0||n-1+extra>=len)return -1;
        int wave_used=n-1+extra;
        if(wave_used<1||buf[wave_used-1]!='}')return -1;
        int pad=s->drum_focus;
        int more=snprintf(buf+wave_used-1,(size_t)(len-wave_used+1),
            ",\"drum_wave1\":\"%u\",\"drum_wave2\":\"%u\",\"drum_scan\":\"%u\","
            "\"drum_fx_0\":\"%.3f\",\"drum_fx_1\":\"%.3f\",\"drum_fx_2\":\"%.3f\",\"drum_fx_3\":\"%.3f\",\"drum_fx_4\":\"%.3f\"}",
            s->drum_waves[pad][0],s->drum_waves[pad][1],s->drum_waves[pad][2],
            (double)s->drum_fx[0],(double)s->drum_fx[1],(double)s->drum_fx[2],(double)s->drum_fx[3],(double)s->drum_fx[4]);
        if(more<0||wave_used-1+more>=len)return -1;
        extra+=more-1;
        int used=n-2+extra;
        int meter_len=snprintf(buf+used,(size_t)(len-used),
            ",\"rack_meters\":\"%d,%d,%d,%d,%d,%d,%d,%d\"}",
            atomic_load(&r->meter_readout[0]),atomic_load(&r->meter_readout[1]),
            atomic_load(&r->meter_readout[2]),atomic_load(&r->meter_readout[3]),
            atomic_load(&r->meter_hold_readout[0]),atomic_load(&r->meter_hold_readout[1]),
            atomic_load(&r->meter_hold_readout[2]),atomic_load(&r->meter_hold_readout[3]));
        if(meter_len<0||used+meter_len>=len)return -1;
        used+=meter_len-1;
        float mw[8];morph_read_mix(r,mw);
        int gain_len=snprintf(buf+used,(size_t)(len-used),
            ",\"hold\":\"%d\",\"rack_gains\":\"%.3f,%.3f,%.3f,%.3f\",\"drum_engine\":\"%d\",\"morph_status\":\"%d,%.4f,%.4f\",\"browser_request\":\"%u\",\"browser_open\":\"%d\",\"browser_cursor\":\"%d\",\"morph_weights\":\"%d,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f\"}",s->hold_enabled,(double)r->gain[0],(double)r->gain[1],(double)r->gain[2],(double)r->gain[3],s->engine_mode>0?s->engine_mode-1:s->drum_engine_choice,morph_mask,(double)r->morph[r->focus].x,(double)r->morph[r->focus].y,
            r->browser_request,r->browser_open,r->browser_cursor,r->morph_direct[r->focus],
            (double)mw[0],(double)mw[1],(double)mw[2],(double)mw[3],
            (double)mw[4],(double)mw[5],(double)mw[6],(double)mw[7]);
        if(gain_len<0||used+gain_len>=len)return -1;
        used+=gain_len-1;
        int ps=r->track[0]->seq_step%PERF_STEPS;
        perf_event_t pv=r->perf_manual[1];
        if(r->ghost_active[1])pv=r->ghost_clips[r->ghost_selected[1]].step[1][r->ghost_step[1]];
        else if(pv.preset<0&&r->running)pv=r->performance.step[1][ps];
        int mxw=snprintf(buf+used,(size_t)(len-used),",\"project_startup\":\"%d\",\"mixer_data\":\"",r->startup_last);
        if(mxw<0||used+mxw>=len)return -1;
        used+=mxw;
        for(int t=0;t<RACK_TRACKS;t++){
          mxw=snprintf(buf+used,(size_t)(len-used),"%s%.3f,%d,%d",t?"|":"",(double)r->mixer_pan[t],r->mixer_solo[t],r->mixer_output[t]);
          if(mxw<0||used+mxw>=len)return -1;
        used+=mxw;
        }
        if(used+2>=len)return -1;
        buf[used++]='"';buf[used]=0;
        mxw=snprintf(buf+used,(size_t)(len-used),",\"crossfade_data\":\"%d,%.4f,%d,%d,%d,%d\"",r->crossfade_enabled,(double)r->crossfade_position,r->crossfade_side[0],r->crossfade_side[1],r->crossfade_side[2],r->crossfade_side[3]);
        if(mxw<0||used+mxw>=len)return -1;
        used+=mxw;
        int loopw=snprintf(buf+used,(size_t)(len-used),",\"loop_data\":\"");
        if(loopw<0||used+loopw>=len)return -1;
        used+=loopw;
        for(int t=0;t<RACK_TRACKS;t++){
          loop_track_t *l=&r->loops[t];loopw=snprintf(buf+used,(size_t)(len-used),"%s%d,%d,%d,%d,%u",t?"|":"",l->mode,l->source,l->recording,l->playing,l->frames);
          if(loopw<0||used+loopw>=len)return -1;
        used+=loopw;
        }
        if(used+2>=len)return -1;
        buf[used++]='"';buf[used]=0;
        int mkw=snprintf(buf+used,(size_t)(len-used),",\"mastering_data\":\"");
        if(mkw<0||used+mkw>=len)return -1;
        used+=mkw;
        for(int i=0;i<MK_KEYS;i++){mkw=snprintf(buf+used,(size_t)(len-used),"%s%.3f",i?",":"",(double)r->mastering.p[i]);if(mkw<0||used+mkw>=len)return -1;
        used+=mkw;}
        mkw=snprintf(buf+used,(size_t)(len-used),"\",\"mastering_extra\":\"%.3f,%.3f,%.3f,%.3f",(double)r->mastering.extra[0],(double)r->mastering.extra[1],(double)r->mastering.extra[2],(double)r->mastering.extra[3]);
        if(mkw<0||used+mkw>=len)return -1;
        used+=mkw;
        mkw=snprintf(buf+used,(size_t)(len-used),"\",\"mastering_meter\":\"%d,%d,%d,%d,%d,%d\"",atomic_load(&r->mastering.meter[0]),atomic_load(&r->mastering.meter[1]),atomic_load(&r->mastering.meter[2]),atomic_load(&r->mastering.meter[3]),atomic_load(&r->mastering.meter[4]),atomic_load(&r->mastering.meter[5]));
        if(mkw<0||used+mkw>=len)return -1;
        used+=mkw;
        int pw=snprintf(buf+used,(size_t)(len-used),",\"perf_visual\":\"%d,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f\",\"perf_grid\":\"",
          (int)pv.preset,(double)pv.macro[0],(double)pv.macro[1],(double)pv.macro[2],(double)pv.macro[3],(double)pv.macro[4],(double)pv.macro[5],(double)pv.macro[6],(double)pv.macro[7]);
        if(pw<0||used+pw>=len)return -1;
        used+=pw;
        for(int t=0;t<2;t++)for(int j=0;j<PERF_STEPS;j++){
          pw=snprintf(buf+used,(size_t)(len-used),"%s%d",t||j?",":"",(int)r->performance.step[t][j].preset);
          if(pw<0||used+pw>=len)return -1;
        used+=pw;
        }
        if(used+3>=len)return -1;
        buf[used++]='"';buf[used]=0;
        int ghw=snprintf(buf+used,(size_t)(len-used),",\"ghost_meta\":\"%d,%d,%d,%d,%d,%d,%d,%d\",\"ghost_record_armed\":%d,\"ghost_data\":\"",
          r->ghost_selected[0],r->ghost_clips[r->ghost_selected[0]].length[0],r->ghost_active[0],r->ghost_step[0],
          r->ghost_selected[1],r->ghost_clips[r->ghost_selected[1]].length[1],r->ghost_active[1],r->ghost_step[1],r->ghost_record_armed);
        if(ghw<0||used+ghw>=len)return -1;
        used+=ghw;
        ghost_clip_t *audio_clip=&r->ghost_clips[r->ghost_selected[0]];
        for(int j=0;j<PERF_STEPS;j++){
          perf_event_t *e=&audio_clip->step[0][j];ghw=snprintf(buf+used,(size_t)(len-used),"%s%d,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f",j?"|":"",(int)e->preset,(double)e->macro[0],(double)e->macro[1],(double)e->macro[2],(double)e->macro[3],(double)e->macro[4],(double)e->macro[5],(double)e->macro[6],(double)e->macro[7]);
          if(ghw<0||used+ghw>=len)return -1;
          used+=ghw;
        }
        ghw=snprintf(buf+used,(size_t)(len-used),"\",\"ghost_visual_data\":\"");if(ghw<0||used+ghw>=len)return -1;used+=ghw;
        ghost_clip_t *visual_clip=&r->ghost_clips[r->ghost_selected[1]];
        for(int j=0;j<PERF_STEPS;j++){
          perf_event_t *e=&visual_clip->step[1][j];ghw=snprintf(buf+used,(size_t)(len-used),"%s%d,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f",j?"|":"",(int)e->preset,(double)e->macro[0],(double)e->macro[1],(double)e->macro[2],(double)e->macro[3],(double)e->macro[4],(double)e->macro[5],(double)e->macro[6],(double)e->macro[7]);
          if(ghw<0||used+ghw>=len)return -1;
          used+=ghw;
        }
        if(used+2>=len)return -1;
        buf[used++]='"';buf[used]=0;
        int step=r->track[0]->seq_step;
        int vn=snprintf(buf+used,(size_t)(len-used),",\"visual_clear_rev\":\"%u\",\"record_armed\":\"%d\",\"video_locks\":\"",r->visual_clear_rev,r->record_armed);
        if(vn<0||used+vn>=len)return -1;
        used+=vn;
        for(int k=0;k<16;k++){
            int idx=k<8?10+k:39+k-8;
            aftertime_state_t *v=r->track[0];
            float val=(v->seq_mask[step]&(UINT64_C(1)<<idx))?v->seq_lock[step][idx]:-1;
            vn=snprintf(buf+used,(size_t)(len-used),k?",%.3f":"%.3f",(double)val);
            if(vn<0||used+vn>=len)return -1;
        used+=vn;
        }
        vn=snprintf(buf+used,(size_t)(len-used),"\"}");if(vn<0||used+vn>=len)return -1;

        used+=vn-1;
        int tw=snprintf(buf+used,(size_t)(len-used),",\"trig_data\":\"");
        if(tw<0||used+tw>=len)return -1;
        used+=tw;
        for(int lane=0;lane<2;lane++)for(int j=0;j<SEQ_STEPS;j++){
            unsigned char *q=s->trig[lane][j];
            tw=snprintf(buf+used,(size_t)(len-used),"%02x%02x%02x",q[0]+1,100-q[1],q[2]);
            if(tw<0||used+tw>=len)return -1;
        used+=tw;
        }
        if(used+2>=len)return -1;
        buf[used++]='"';buf[used]=0;
        {int ew=snprintf(buf+used,(size_t)(len-used),",\"trig_extra\":\"");
         if(ew<0||used+ew>=len)return -1;
        used+=ew;
         for(int l=0;l<2;l++)for(int j=0;j<SEQ_STEPS;j++){
           unsigned char *q=s->trig_ex[l][j];ew=snprintf(buf+used,(size_t)(len-used),"%02x%02x%02x",q[0],q[1],q[2]);
           if(ew<0||used+ew>=len)return -1;
        used+=ew;
         }
         if(used+2>=len)return -1;
        buf[used++]='"';buf[used]=0;
        }
        { int sw=snprintf(buf+used,(size_t)(len-used),",\"spectrum_mode\":%d,\"spectrum_data\":\"",r->spectrum_mode);
        if(sw<0||used+sw>=len)return -1;
        used+=sw;
        for(int i=0;i<SP_BANDS;i++){
            sw=snprintf(buf+used,(size_t)(len-used),"%02x",(unsigned)atomic_load_explicit(&r->spectrum.bands[i],memory_order_relaxed));
            if(sw<0||used+sw>=len)return -1;
        used+=sw;
        }
        sw=snprintf(buf+used,(size_t)(len-used),"\",\"scope_hd\":\"");
        if(sw<0||used+sw>=len)return -1;
        used+=sw;
        for(int i=0;i<64;i++){
            sw=snprintf(buf+used,(size_t)(len-used),"%02x",(unsigned)atomic_load_explicit(&r->spectrum.wave[i],memory_order_relaxed));
            if(sw<0||used+sw>=len)return -1;
        used+=sw;
        }
        if(used+2>=len)return -1;
        buf[used++]='"';buf[used]=0; }
        int band_len=snprintf(buf+used,(size_t)(len-used),
            ",\"band_low\":\"%.3f\",\"band_mid\":\"%.3f\",\"band_high\":\"%.3f\"}",
            (double)r->band_env[0],(double)r->band_env[1],(double)r->band_env[2]);
        if(band_len<0||used+band_len>=len)return -1;
        used+=band_len-1;
        if(used+DRUM_PADS+24>=len)return -1;
        int pitches=snprintf(buf+used,(size_t)(len-used),",\"pad_pitches\":\"");
        if(pitches<0||used+pitches+SEQ_STEPS*2+4>=len)return -1;
        used+=pitches;
        for(int i=0;i<SEQ_STEPS;i++)used+=snprintf(buf+used,(size_t)(len-used),"%02x",(unsigned)(s->pad_pitches[i][s->drum_focus]+36));
        buf[used++]='"';buf[used++]=',';buf[used]=0;used--;
        int folds=snprintf(buf+used,(size_t)(len-used),",\"fold_data\":\"");
        if(folds<0||used+folds+8*DRUM_PADS+40>=len)return -1;
        used+=folds;
        const char *fh="0123456789abcdef";
        for(int j=0;j<4;j++){unsigned q=(unsigned)(clamp01(s->drum_fold[s->drum_focus][j])*255+.5f);buf[used++]=fh[q>>4];buf[used++]=fh[q&15];}
        buf[used++]='"';buf[used++]=',';buf[used]=0;used--;
        folds=snprintf(buf+used,(size_t)(len-used),",\"fold_bank\":\"");if(folds<0)return -1;
        used+=folds;
        for(int i=0;i<DRUM_PADS;i++)for(int j=0;j<4;j++){unsigned q=(unsigned)(clamp01(s->drum_fold[i][j])*255+.5f);buf[used++]=fh[q>>4];buf[used++]=fh[q&15];}
        buf[used++]='"';buf[used++]=',';buf[used]=0;used--;
        int variants=snprintf(buf+used,(size_t)(len-used),",\"pad_variants\":\"");
        if(variants<0)return -1;
        used+=variants;
        for(int i=0;i<DRUM_PADS;i++)buf[used++]=(char)('0'+s->drum_ext.variant[i]);
        buf[used++]='"';buf[used++]='}';buf[used]=0;used--;
        for(int i=0;i<22;i++){
            int wrote=snprintf(buf+used,(size_t)(len-used),",\"%s\":\"%.3f\"}",param_names[31+i],(double)s->extra[i]);
            /* Replace the closing brace for each subsequent field. */
            if(wrote<0||used+wrote>=len)return -1;
            used+=wrote-1;
        }
        for(int i=0;i<MASTER_KEYS;i++){
            int wrote=snprintf(buf+used,(size_t)(len-used),",\"%s\":\"%.3f\"}",master_names[i],(double)r->master[i]);
            if(wrote<0||used+wrote>=len)return -1;
            used+=wrote-1;
        }
        int wrote=snprintf(buf+used,(size_t)(len-used),
            ",\"spectral_mix\":\"%.3f\",\"spectral_x\":\"%.3f\",\"spectral_y\":\"%.3f\","
            "\"spectral_motion\":\"%.3f\",\"spectral_rate\":\"%.3f\",\"orbit_sync\":\"%d\",\"spectral_data\":\"",
            (double)s->spectral.mix,(double)s->spectral.x,(double)s->spectral.y,
            (double)s->spectral.motion,(double)s->spectral.rate,s->orbit_sync);
        if(wrote<0||used+wrote+SPECTRAL_FRAMES*SPECTRAL_PARTIALS*2+3>len)return -1;
        used+=wrote;
        const char hex[]="0123456789abcdef";
        for(int f=0;f<SPECTRAL_FRAMES;f++)for(int h=0;h<SPECTRAL_PARTIALS;h++){
            unsigned v=s->spectral.bins[f][h];buf[used++]=hex[v>>4];buf[used++]=hex[v&15];
        }
        buf[used++]='"';buf[used]=0;
        int side=snprintf(buf+used,(size_t)(len-used),",\"side_levels\":\"%.3f,%.3f,%.3f,%.3f\",\"side_routes\":\"",(double)r->side_env[0],(double)r->side_env[1],(double)r->side_env[2],(double)r->side_env[3]);
        if(side<0||used+side>=len)return -1;
        used+=side;
        for(int j=0;j<4;j++){
            side_route_t *q=&r->side_routes[j];
            int w=snprintf(buf+used,(size_t)(len-used),"%s%d,%d,%d,%d,%.4f,%.4f,%.4f",j?"|":"",q->source,q->pad,q->destination,q->target,(double)q->depth,(double)q->attack,(double)q->release);
            if(w<0||used+w>=len)return -1;
        used+=w;
        }
        if(used+3>=len)return -1;
        buf[used++]='"';buf[used]=0;
        int ins=snprintf(buf+used,(size_t)(len-used),",\"insert_configs\":\"");
        if(ins<0||used+ins>=len)return -1;
        used+=ins;
        for(int t=0;t<RACK_TRACKS;t++)for(int j=0;j<INSERT_COUNT;j++){
            insert_config_t *q=&r->inserts[t][j];
            int w=snprintf(buf+used,(size_t)(len-used),"%s%d,%.3f,%.3f,%.3f,%.3f,%.3f",(t||j)?"|":"",q->type,(double)q->mix,(double)q->amount,(double)q->tone,(double)q->rate,(double)q->feedback);
            if(w<0||used+w>=len)return -1;
        used+=w;
        }
        if(used+3>=len)return -1;
        buf[used++]='"';buf[used]=0;
        int rep=snprintf(buf+used,(size_t)(len-used),",\"insert_repeat_data\":\"");
        if(rep<0||used+rep>=len)return -1;
        used+=rep;
        for(int t=0;t<RACK_TRACKS;t++)for(int j=0;j<INSERT_COUNT;j++){
            beat_repeat_cfg_t *q=&r->beat_repeat[t][j];
            int w=snprintf(buf+used,(size_t)(len-used),"%s%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f",
                (t||j)?"|":"",(double)q->grid,(double)q->interval,(double)q->offset,(double)q->chance,
                (double)q->gate,(double)q->decay,(double)q->pitch,(double)q->variation,(double)q->pitch_decay,
                (double)q->mode,(double)q->filter,(double)q->filter_freq,(double)q->manual);
            if(w<0||used+w>=len)return -1;
            used+=w;
        }
        if(used+2>=len)return -1;
        buf[used++]='"';buf[used]=0;
        int ow=snprintf(buf+used,(size_t)(len-used),",\"oracle_returns\":\"");
        if(ow<0||used+ow>=len)return -1;
        used+=ow;
        for(int j=0;j<2;j++){oracle_return_cfg_t *q=&r->oracle_fx.returns[j];
            ow=snprintf(buf+used,(size_t)(len-used),"%s%d,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f",j?"|":"",q->mode,(double)q->level,(double)q->time,(double)q->feedback,(double)q->grain,(double)q->pitch,(double)q->scatter,(double)q->tone,(double)q->width);
            if(ow<0||used+ow>=len)return -1;
        used+=ow;
        }
        ow=snprintf(buf+used,(size_t)(len-used),"\",\"oracle_sends\":\"%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f\",\"oracle_grey\":\"%.3f,%.3f,%.3f\"",
            (double)r->oracle_fx.sends[0][0],(double)r->oracle_fx.sends[0][1],(double)r->oracle_fx.sends[1][0],(double)r->oracle_fx.sends[1][1],
            (double)r->oracle_fx.sends[2][0],(double)r->oracle_fx.sends[2][1],(double)r->oracle_fx.sends[3][0],(double)r->oracle_fx.sends[3][1],
            (double)r->oracle_fx.grey.amount,(double)r->oracle_fx.grey.time,(double)r->oracle_fx.grey.feedback);
        if(ow<0||used+ow>=len)return -1;
        used+=ow;
        ow=snprintf(buf+used,(size_t)(len-used),",\"oracle_colors\":\"%.3f,%.3f,%.3f|%.3f,%.3f,%.3f\"",
            (double)r->oracle_fx.color[0][0],(double)r->oracle_fx.color[0][1],(double)r->oracle_fx.color[0][2],
            (double)r->oracle_fx.color[1][0],(double)r->oracle_fx.color[1][1],(double)r->oracle_fx.color[1][2]);
        if(ow<0||used+ow>=len)return -1;
        used+=ow;
        int sw=snprintf(buf+used,(size_t)(len-used),",\"sample_status\":\"%d\",\"sample_catalog\":\"",r->sample_status);
        if(sw<0||used+sw>=len)return -1;
        used+=sw;
        for(int i=0;i<SAMPLE_SLOTS;i++){
            int w=snprintf(buf+used,(size_t)(len-used),"%s%s",i?"|":"",r->sample_names[i]);
            if(w<0||used+w>=len)return -1;
        used+=w;
        }
        if(used+40>=len)return -1;
        sw=snprintf(buf+used,(size_t)(len-used),"\",\"sample_map\":\"");
        if(sw<0||used+sw>=len)return -1;
        used+=sw;
        for(int i=0;i<DRUM_PADS;i++){
            sw=snprintf(buf+used,(size_t)(len-used),"%s%d",i?"|":"",(int)r->sample_map[r->focus][i]);
            if(sw<0||used+sw>=len)return -1;
        used+=sw;
        }
        if(used+3>=len)return -1;
        buf[used++]='"';buf[used]=0;
        for(int i=0;i<FILTER_KEYS;i++){
            int w=snprintf(buf+used,(size_t)(len-used),",\"%s\":\"%.3f\"",filter_names[i],(double)r->master_filter[i]);
            if(w<0||used+w>=len)return -1;
        used+=w;
        }
        int w=snprintf(buf+used,(size_t)(len-used),",\"master_sources\":\"");
        if(w<0||used+w>=len)return -1;
        used+=w;
        for(int i=0;i<MOD_SOURCES;i++){
            master_source_t *q=&r->master_mod.source[i];
            w=snprintf(buf+used,(size_t)(len-used),"%s%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f",i?"|":"",(double)q->rate,(double)q->shape,(double)q->sync,(double)q->attack,(double)q->decay,(double)q->sustain,(double)q->release);
            if(w<0||used+w>=len)return -1;
        used+=w;
        }
        w=snprintf(buf+used,(size_t)(len-used),"\",\"master_routes\":\"");
        if(w<0||used+w>=len)return -1;
        used+=w;
        for(int i=0;i<MOD_ROUTES;i++){
            master_route_t *q=&r->master_mod.route[i];
            w=snprintf(buf+used,(size_t)(len-used),"%s%d,%d,%.3f,%.3f",i?"|":"",q->source,q->target,(double)q->depth,(double)q->slew);
            if(w<0||used+w>=len)return -1;
        used+=w;
        }
        w=snprintf(buf+used,(size_t)(len-used),"\",\"master_signals\":\"");
        if(w<0||used+w>=len)return -1;
        used+=w;
        for(int i=0;i<21;i++){
            w=snprintf(buf+used,(size_t)(len-used),"%s%.3f",i?"|":"",(double)r->mod_runtime.signals[i]);
            if(w<0||used+w>=len)return -1;
        used+=w;
        }
        if(used+3>=len)return -1;
        buf[used++]='"';buf[used]=0;
        char live[512];int ln=rack_live_ui(r,live,sizeof(live));if(ln<0)return -1;
        char detail[256];if(rack_meter_detail(r,detail,sizeof(detail))<0)return -1;
        int gw=snprintf(buf+used,(size_t)(len-used),",\"groove\":\"%.3f\",\"arp_mode\":\"%d\",\"arp_rate\":\"%d\",\"full_velocity\":\"%d\",\"click_on\":\"%d\",\"click_level\":\"%.3f\"",s->groove,s->arp_mode,s->arp_rate,s->full_velocity,r->click_on,r->click_level);
        if(gw<0||used+gw>=len)return -1;
        used+=gw;
        int qw=snprintf(buf+used,(size_t)(len-used),",\"quant_grid\":\"%d\",\"quant_strength\":\"%.3f\"",s->quant_grid,(double)s->quant_strength);
        if(qw<0||used+qw>=len)return -1;
        used+=qw;
        int lw=snprintf(buf+used,(size_t)(len-used),",\"live_ui\":\"%s\",\"meter_detail\":\"%s\"}",live,detail);
        if(lw<0||used+lw>=len)return -1;
        return used+lw;
    }
    return core_get_param(s,key,buf,len);
}
static int rack_error(void *instance,char *buf,int len){
    (void)instance;if(buf&&len>0)buf[0]=0;return 0;
}
static void rack_midi(void *instance,const uint8_t *msg,int len,int source){
    rack_t *r=instance;if(!r||!msg||len<1)return;
    if(msg[0]>=0xf8){
      if(msg[0]==0xfa||msg[0]==0xfb||msg[0]==0xfc){
        r->running=msg[0]!=0xfc;if(msg[0]==0xfa){r->transport_seconds=0;for(int n=0;n<RACK_TRACKS*INSERT_COUNT;n++)r->insert_state[n].beat_clock_valid=0;}
        r->click_clock=0;r->click_beat=0;r->click_left=0;
      }
      if(msg[0]==0xf8||msg[0]==0xfa||msg[0]==0xfb||msg[0]==0xfc)
        for(int i=0;i<RACK_TRACKS;i++)core_on_midi(r->track[i],msg,len,source);
      return;
    }
    /* Surface events belong to the UI. Only external MIDI plays notes here.
       The Move step and pad note ranges must never be interpreted as external
       surface notes echoed on channel 1. */
    if(source==MOVE_MIDI_SOURCE_INTERNAL)return;
    if(len>=3&&(msg[0]&0x0f)==0&&msg[1]>=16&&msg[1]<32)return;
    aftertime_state_t *s=r->track[r->focus];
    if(s->engine_mode!=0&&len>=3){
      int status=msg[0]&0xf0,pad=(msg[1]>=21?msg[1]-21:msg[1])%DRUM_PADS;
      if(status==0x90&&msg[2]>0){
        if(s->arp_mode){s->drum_held[pad]=1;s->drum_velocity[pad]=msg[2];}
        else trigger_drum(s,pad,msg[2]/127.0f);
        return;
      }
      if(status==0x80||(status==0x90&&msg[2]==0)){s->drum_held[pad]=0;return;}
    }
    core_on_midi(s,msg,len,source);
}
static void render_beat_repeat(const insert_config_t *q,const beat_repeat_cfg_t *raw,insert_state_t *f,
                               int16_t *block,int frames,double transport_seconds,float bpm,int running){
    beat_repeat_cfg_t b=beat_repeat_sanitize(*raw);
    static const float grid_beats[9]={1.0f,2.0f/3.0f,.5f,1.0f/3.0f,.25f,1.0f/6.0f,.125f,1.0f/12.0f,.0625f};
    static const float interval_beats[5]={1,2,4,8,16};
    int grid_index=(int)lrintf(b.grid*8),interval_index=(int)lrintf(b.interval*4);
    float grid=grid_beats[grid_index],interval=interval_beats[interval_index];
    float safe_bpm=fmaxf(40.0f,fminf(240.0f,bpm));
    float seconds_per_beat=60.0f/safe_bpm;
    float gate_beats=(1.0f+lrintf(b.gate*63.0f))*.25f;
    float manual=b.manual>.5f?1.0f:0.0f;
    for(int i=0;i<frames;i++){
        float in_l=block[2*i]/32768.0f,in_r=block[2*i+1]/32768.0f;
        unsigned write=f->pos;
        f->l[write]=in_l;f->r[write]=in_r;f->pos=(write+1u)&(INSERT_DELAY-1u);
        if(f->beat_capture_pos<INSERT_DELAY)f->beat_capture_pos++;
        double beat=running?(transport_seconds+(double)i/SAMPLE_RATE)*(double)safe_bpm/60.0:(double)f->beat_free_position;
        if(!running)f->beat_free_position+=1.0f/(seconds_per_beat*SAMPLE_RATE);
        long long event_index=(long long)floor((beat-(double)(b.offset*interval))/interval);
        int schedule=0;
        if(!f->beat_clock_valid){f->beat_last_index=event_index;f->beat_clock_valid=1;}
        else if(event_index!=f->beat_last_index){f->beat_last_index=event_index;schedule=1;}
        if(manual&&!f->beat_manual)schedule=1;
        f->beat_manual=(int)manual;
        if(schedule&&f->beat_capture_pos){
            f->noise_state=f->noise_state?f->noise_state:0x51ed270bu;
            f->noise_state^=f->noise_state<<13;f->noise_state^=f->noise_state>>17;f->noise_state^=f->noise_state<<5;
            float dice=(float)(f->noise_state&0xffffu)/65535.0f;
            if(manual||dice<=b.chance){
                float slice=(float)SAMPLE_RATE*seconds_per_beat*grid;
                if(b.variation>0&&dice<b.variation){slice*=((f->noise_state&0x10000u)?2.0f:.5f);}
                unsigned n=(unsigned)fmaxf(32.0f,fminf((float)(INSERT_DELAY-1),(float)lrintf(slice)));
                if(f->beat_capture_pos>=n){
                    f->beat_slice_len=n;f->beat_capture_pos=INSERT_DELAY;
                    f->anchor=(f->pos-n)&(INSERT_DELAY-1u);f->beat_play_position=0;
                    for(unsigned k=0;k<n;k++){
                        unsigned source=(f->anchor+k)&(INSERT_DELAY-1u);
                        f->beat_l[k]=f->l[source]<=-1.0f?-32768:(int16_t)lrintf(fmaxf(-1.0f,fminf(.999969f,f->l[source]))*32768.0f);
                        f->beat_r[k]=f->r[source]<=-1.0f?-32768:(int16_t)lrintf(fmaxf(-1.0f,fminf(.999969f,f->r[source]))*32768.0f);
                    }
                    f->beat_gate_left=(unsigned)fmaxf(1.0f,fminf((float)SAMPLE_RATE*8.0f,gate_beats*seconds_per_beat*SAMPLE_RATE));
                    f->beat_repeat_index=0;f->beat_rate=powf(2.0f,((b.pitch-.5f)*24.0f)/12.0f);f->beat_gain=1.0f;
                    f->beat_active=1;
                }
            }
        }
        float wet_l=0,wet_r=0;
        if(f->beat_active&&f->beat_slice_len&&f->beat_gate_left){
            unsigned cycle=(unsigned)(f->beat_play_position/(float)f->beat_slice_len);
            if(cycle!=f->beat_repeat_index){
                f->beat_repeat_index=cycle;
                f->beat_gain=powf(fmaxf(.02f,1.0f-b.decay*.92f),(float)cycle);
                f->beat_rate=powf(2.0f,((b.pitch-.5f)*24.0f+b.pitch_decay*(float)cycle*12.0f)/12.0f);
            }
            float read=fmodf(f->beat_play_position,(float)f->beat_slice_len);
            unsigned rd=(unsigned)read,next=(rd+1u)%f->beat_slice_len;
            float frac=read-(float)rd;
            wet_l=((float)f->beat_l[rd]+((float)f->beat_l[next]-f->beat_l[rd])*frac)*(1.0f/32768.0f)*f->beat_gain;
            wet_r=((float)f->beat_r[rd]+((float)f->beat_r[next]-f->beat_r[rd])*frac)*(1.0f/32768.0f)*f->beat_gain;
            f->beat_play_position+=fmaxf(.125f,fminf(8.0f,f->beat_rate));
            f->beat_gate_left--;if(!f->beat_gate_left)f->beat_active=0;
            if(b.filter>.08f){
                int mode=(int)lrintf(b.filter*3.0f);float hz=160.0f+powf(b.filter_freq,2.0f)*14500.0f;
                float a=1.0f-expf(-MOVEFORGE_TWO_PI*hz/SAMPLE_RATE);
                f->lp_l+=a*(wet_l-f->lp_l);f->lp_r+=a*(wet_r-f->lp_r);
                float hp_l=wet_l-f->lp_l,hp_r=wet_r-f->lp_r;
                float band_a=fminf(.9f,a*2.6f);f->bp_l+=band_a*(hp_l-f->bp_l);f->bp_r+=band_a*(hp_r-f->bp_r);
                if(mode==1){wet_l=f->lp_l;wet_r=f->lp_r;}else if(mode==2){wet_l=f->bp_l;wet_r=f->bp_r;}
                else {wet_l=hp_l;wet_r=hp_r;}
            }
        }
        float out_l=in_l,out_r=in_r;
        int mode=(int)lrintf(b.mode*2.0f);
        if(f->beat_active||wet_l!=0||wet_r!=0){
            if(mode==0){out_l=in_l*(1.0f-q->mix)+wet_l*q->mix;out_r=in_r*(1.0f-q->mix)+wet_r*q->mix;}
            else if(mode==1){out_l=wet_l;out_r=wet_r;}
            else {out_l=wet_l;out_r=wet_r;}
        }else if(mode==2){out_l=out_r=0;}
        block[2*i]=(int16_t)(fmaxf(-1.0f,fminf(.99996f,out_l))*32768.0f);
        block[2*i+1]=(int16_t)(fmaxf(-1.0f,fminf(.99996f,out_r))*32768.0f);
    }
}
/* Four serial stereo inserts per instrument, before the master send effects. */
static void render_insert(const insert_config_t *q,const beat_repeat_cfg_t *repeat,insert_state_t *f,int16_t *block,int frames,double transport_seconds,float bpm,int running){
    if(!q->type||q->mix<=0)return;
    if(q->type==28){render_beat_repeat(q,repeat,f,block,frames,transport_seconds,bpm,running);return;}
    float freq=.15f+q->rate*15.0f;
    unsigned delay=(unsigned)(SAMPLE_RATE*(.012f+q->rate*.68f));
    if(delay>=INSERT_DELAY)delay=INSERT_DELAY-1;
    const int underwater=q->type>=23&&q->type<=27;
    const float water_depth=clamp01(q->amount),water_pressure=clamp01(q->tone);
    const float water_cutoff=180.0f+(1.0f-water_depth)*(1.0f-water_depth)*15820.0f;
    const float water_alpha=1.0f-expf(-MOVEFORGE_TWO_PI*water_cutoff/SAMPLE_RATE);
    const float bubble_hz=.10f+q->rate*2.7f;
    if(underwater&&!f->noise_state)f->noise_state=0x9e3779b9u+(unsigned)q->type*7919u;
    for(int i=0;i<frames;i++){
        float l=block[2*i]/32768.0f,r=block[2*i+1]/32768.0f,wl=l,wr=r;
        if(q->type==1){float g=1+q->amount*24;wl=l*g/(1+fabsf(l*g));wr=r*g/(1+fabsf(r*g));}
        else if(q->type==2){float a=.008f+q->tone*.85f;f->lp_l+=a*(l-f->lp_l);f->lp_r+=a*(r-f->lp_r);wl=f->lp_l;wr=f->lp_r;}
        else if(q->type==3){float bits=4+floorf((1-q->amount)*252);unsigned hold=1+(unsigned)(q->rate*20);
            if(!f->hold){f->held_l=roundf(l*bits)/bits;f->held_r=roundf(r*bits)/bits;f->hold=hold;}f->hold--;wl=f->held_l;wr=f->held_r;}
        else if(q->type==4||q->type==5||q->type==6){
            unsigned d=delay;
            if(q->type==5)d=(unsigned)(800+q->tone*2800);
            if(q->type==6)d=(unsigned)(SAMPLE_RATE*(.012f+.004f*sinf(f->phase)));
            if(d>=INSERT_DELAY)d=INSERT_DELAY-1;
            unsigned rd=(f->pos-d)&(INSERT_DELAY-1);
            wl=f->l[rd];wr=f->r[rd];
            if(q->type==5){unsigned a=(f->pos-1499u)&(INSERT_DELAY-1),b=(f->pos-2791u)&(INSERT_DELAY-1);wl=.5f*wl+.3f*f->r[a]+.2f*f->l[b];wr=.5f*wr+.3f*f->l[a]+.2f*f->r[b];}
            float fb=q->feedback*.94f;
            f->l[f->pos]=l+wr*fb;f->r[f->pos]=r+wl*fb;f->pos=(f->pos+1)&(INSERT_DELAY-1);
            f->phase+=MOVEFORGE_TWO_PI*freq/SAMPLE_RATE;if(f->phase>=MOVEFORGE_TWO_PI)f->phase-=MOVEFORGE_TWO_PI;
        }else if(q->type==7){float v=(1-q->amount)+q->amount*sinf(f->phase);wl=l*v;wr=r*v;
            f->phase+=MOVEFORGE_TWO_PI*freq/SAMPLE_RATE;if(f->phase>=MOVEFORGE_TWO_PI)f->phase-=MOVEFORGE_TWO_PI;}
        if(q->type>=12&&q->type<=19){
            unsigned len=64+(unsigned)(q->rate*q->rate*16000),pos=f->pos;
            if(!f->hold){f->anchor=pos;f->hold=len;}
            unsigned age=len-f->hold,read=(pos-len)&(INSERT_DELAY-1);
            float t=(float)age/(float)len;
            if(q->type==12){ /* rhythmic slice rearrangement */
              unsigned part=(unsigned)(q->tone*7.99f);
              read=(f->anchor-len+((age+part*(len/8))%len))&(INSERT_DELAY-1);
            }else if(q->type==13||q->type==14){
              float speed=q->type==14?1-t:1;
              read=(f->anchor-1-(unsigned)(age*speed))&(INSERT_DELAY-1);
            }else if(q->type==15){
              float wobble=sinf(f->phase)*q->amount*len*.25f;
              read=(pos-len+(unsigned)(len+wobble))&(INSERT_DELAY-1);
            }else if(q->type==16){
              read=(pos-(unsigned)(16+q->tone*q->tone*1800))&(INSERT_DELAY-1);
            }
            float dl=f->l[read],dr=f->r[read];
            if(q->type==17){ /* envelope-driven gain */
              float peak=fmaxf(fabsf(l),fabsf(r));
              f->env+=(peak-f->env)*(peak>f->env?.06f:.001f+.02f*q->tone);
              float gain=1/(1+f->env*q->amount*12);wl=l*gain;wr=r*gain;
            }else if(q->type==18){ /* swept all-pass phase */
              float a=.05f+.88f*(.5f+.5f*sinf(f->phase))*q->tone;
              wl=-a*l+f->all_l;wr=-a*r+f->all_r;
              f->all_l=l+a*wl;f->all_r=r+a*wr;
            }else if(q->type==19){ /* overlapping cloud taps */
              unsigned other=(pos-(len/2+(unsigned)(len*.5f*(.5f+.5f*sinf(f->phase)))))&(INSERT_DELAY-1);
              wl=.5f*dl+.5f*f->r[other];wr=.5f*dr+.5f*f->l[other];
            }else {wl=dl;wr=dr;}
            f->l[pos]=l+wr*q->feedback*.85f;f->r[pos]=r+wl*q->feedback*.85f;
            f->pos=(pos+1)&(INSERT_DELAY-1);f->hold--;
            f->phase+=MOVEFORGE_TWO_PI*(.2f+q->tone*8)/SAMPLE_RATE;
            if(f->phase>=MOVEFORGE_TWO_PI)f->phase-=MOVEFORGE_TWO_PI;
            if(q->type==12||q->type==13||q->type==14){
              float win=fminf(1,fminf(t*30,(1-t)*30));wl*=win;wr*=win;
            }
        }
        if(q->type>=8&&q->type<=11){
            /* State-variable filter with a nonlinear input and resonance. */
            float g=.0015f+q->tone*q->tone*.93f,k=1.95f-1.8f*q->amount;
            float drive=1+q->rate*3,den=1/(1+g*(g+k));
            float il=tanhf(l*drive)/drive,ir=tanhf(r*drive)/drive;
            float bl=(f->bp_l+g*(il-f->lp_l))*den,br=(f->bp_r+g*(ir-f->lp_r))*den;
            float ll=f->lp_l+g*bl,lr=f->lp_r+g*br;
            f->bp_l=2*bl-f->bp_l;f->bp_r=2*br-f->bp_r;
            f->lp_l=2*ll-f->lp_l;f->lp_r=2*lr-f->lp_r;
            float hl=il-k*bl-ll,hr=ir-k*br-lr;
            wl=q->type==8?ll:q->type==9?hl:q->type==10?bl:hl+ll;
            wr=q->type==8?lr:q->type==9?hr:q->type==10?br:hr+lr;
        }
        if(q->type>=20&&q->type<=22){
            /* Compact channel strip: input stage, broad tilt, linked
               compressor. The three circuit flavours share controls but
               use different low-cost saturation curves. */
            float drive=1.0f+q->amount*5.0f;
            float il=l*drive,ir=r*drive;
            if(q->type==20){
                il=il/(1.0f+.075f*fabsf(il));ir=ir/(1.0f+.075f*fabsf(ir));
            }else if(q->type==21){
                il=tanhf(il*.86f)/.86f;ir=tanhf(ir*.86f)/.86f;
            }else{
                il=il-.12f*il*il*il;ir=ir-.12f*ir*ir*ir;
                il=fmaxf(-1.5f,fminf(1.5f,il));ir=fmaxf(-1.5f,fminf(1.5f,ir));
            }
            float split=.035f;
            f->lp_l+=split*(il-f->lp_l);f->lp_r+=split*(ir-f->lp_r);
            float tilt=(q->tone-.5f)*.9f;
            float tl=f->lp_l*(1.0f-tilt)+(il-f->lp_l)*(1.0f+tilt);
            float tr=f->lp_r*(1.0f-tilt)+(ir-f->lp_r)*(1.0f+tilt);
            float peak=fmaxf(fabsf(tl),fabsf(tr));
            float attack=.045f,release=.0025f;
            f->env+=(peak-f->env)*(peak>f->env?attack:release);
            float threshold=powf(10.0f,(-36.0f+30.0f*q->rate)/20.0f);
            float ratio=1.5f+q->feedback*8.5f;
            float gain=f->env>threshold?powf(threshold/fmaxf(f->env,1.0e-6f),1.0f-1.0f/ratio):1.0f;
            wl=tl*gain;wr=tr*gain;
        }
        if(underwater){
            /* ABYSSAL PRESSURE: depth removes high-frequency energy, while
               the selected vessel contributes a restrained resonant body.
               A small modal bubble bed keeps this a water-space effect rather
               than a generic low-pass. It uses no convolution or extra heap. */
            const float buoyancy=1.0f+q->feedback*.18f*sinf(f->phase);
            const float a=fminf(.92f,fmaxf(.002f,water_alpha*buoyancy));
            f->lp_l+=a*(l-f->lp_l);f->lp_r+=a*(r-f->lp_r);
            const float low_l=f->lp_l,low_r=f->lp_r;
            const float high_l=l-low_l,high_r=r-low_r;
            const float band_a=.014f+.12f*water_pressure;
            f->bp_l+=band_a*(high_l-f->bp_l);f->bp_r+=band_a*(high_r-f->bp_r);
            f->phase+=MOVEFORGE_TWO_PI*bubble_hz/SAMPLE_RATE;
            if(f->phase>=MOVEFORGE_TWO_PI){f->phase-=MOVEFORGE_TWO_PI;f->bubble_env=1.0f;}
            f->bubble_env*=.99955f;
            f->noise_state=f->noise_state*1664525u+1013904223u;
            const float bubble_noise=((float)((f->noise_state>>8)&0xffffu)/32767.5f)-1.0f;
            float bubble=(bubble_noise*.58f+sinf(f->phase*2.7f)*.42f)*f->bubble_env;
            float resonance=0.0f,echo=0.0f;
            if(q->type==24)resonance=.18f+.30f*water_pressure;       /* steel hull */
            else if(q->type==25)resonance=.34f+.38f*water_pressure;  /* glass tank */
            else if(q->type==26)resonance=.20f+.28f*water_pressure;  /* intake pipe */
            else if(q->type==27)resonance=.16f+.24f*water_pressure;  /* cavern pool */
            if(q->type==26||q->type==27){
                unsigned tap=q->type==26?(unsigned)(SAMPLE_RATE*(.003f+water_pressure*.011f)):
                    (unsigned)(SAMPLE_RATE*(.014f+water_pressure*.041f));
                if(tap>=INSERT_DELAY)tap=INSERT_DELAY-1;
                unsigned rd=(f->pos-tap)&(INSERT_DELAY-1);
                echo=.20f*f->l[rd]+.20f*f->r[rd];
                f->l[f->pos]=l+echo*q->feedback*.62f;f->r[f->pos]=r+echo*q->feedback*.62f;
                f->pos=(f->pos+1)&(INSERT_DELAY-1);
            }
            float body_l=low_l+f->bp_l*resonance+echo;
            float body_r=low_r+f->bp_r*resonance+echo;
            float splash=(q->type==23?.025f:q->type==26?.035f:.018f)*bubble;
            wl=body_l+splash;wr=body_r+splash;
        }
        if(q->type==1){float a=.02f+q->tone*.95f;f->lp_l+=a*(wl-f->lp_l);f->lp_r+=a*(wr-f->lp_r);wl=f->lp_l;wr=f->lp_r;}
        float a=q->mix;
        if(q->type==2||q->type==3||q->type==4||q->type==5||q->type==6){a*=q->amount;}
        float ol=l*(1-a)+wl*a,orr=r*(1-a)+wr*a;
        block[2*i]=(int16_t)(fmaxf(-1,fminf(.99996f,ol))*32768);
        block[2*i+1]=(int16_t)(fmaxf(-1,fminf(.99996f,orr))*32768);
    }
}
static void rack_analyze(rack_t *r,const int16_t *out,int frames){
    spectrum_feed(&r->spectrum,out,frames);
    // Three overlapping bands of this rack's post-FX stereo output.
    for(int i=0;i<frames;i++){
        float mono=((float)out[2*i]+(float)out[2*i+1])/65536.0f;
        r->band_lp_low+=.0253f*(mono-r->band_lp_low);  // ~180 Hz
        r->band_lp_mid+=.248f*(mono-r->band_lp_mid);   // ~2 kHz
        float band[3]={fabsf(r->band_lp_low),fabsf(r->band_lp_mid-r->band_lp_low),fabsf(mono-r->band_lp_mid)};
        for(int j=0;j<3;j++){
            float target=fminf(1.0f,band[j]*3.0f);
            r->band_env[j]+=(target-r->band_env[j])*(target>r->band_env[j]?.0045f:.00045f);
        }
    }
    r->band_counter+=(unsigned)frames;
    if(r->band_counter>=4410u){r->band_counter=0;r->track[r->focus]->rev++;}
}
static void rack_render_input(void *instance,int16_t *out,int frames,const int16_t *input,float input_gain){
    rack_t *r=instance;if(!r||!out||frames<=0)return;
    int sj=atomic_load(&r->sample_job);
    if(sj==2||sj==3){
        if(sj==2){
            if(r->slice_count>0){
                for(int i=0;i<r->slice_count;i++)
                    bind_sample_range(r,r->sample_track,r->slice_first+i,r->sample_result,r->slice_points[i],r->slice_points[i+1]);
                if(!r->track[r->sample_track]->engine_mode)r->track[r->sample_track]->engine_mode=11;
                r->slice_count=0;
            }else {
                bind_sample(r,r->sample_track,r->sample_pad,r->sample_result);
                if(!r->track[r->sample_track]->engine_mode)r->track[r->sample_track]->engine_mode=11;
            }
            r->sample_status=2;r->track[r->sample_track]->rev++;
            if(r->project_active){r->project_dirty=1;r->project_wait=0;}
        }else r->sample_status=-1;
        atomic_store(&r->sample_job,0);
    }
    int job=atomic_load(&r->project_job),last=atomic_load(&r->project_last);
    if(job!=r->project_seen_job||last!=r->project_seen_last){
        r->project_seen_job=job;r->project_seen_last=last;r->track[r->focus]->rev++;
    }
    if(atomic_load(&r->project_error)&&(r->project_pending_new||r->project_pending_load)){
        r->project_pending_new=0;r->project_pending_load=0;r->project_dirty=1;r->project_wait=0;
        if(!r->project_active)r->project_active=1;
    }
    if(r->project_pending_load&&job==0){
        if(r->project_dirty&&r->project_active)project_request_save(r);
        else {
            r->project_pending_load=0;atomic_store(&r->project_error,0);atomic_store(&r->project_job,2);
        }
    }
    if(r->project_pending_new&&atomic_load(&r->project_job)==0){
        if(r->project_dirty&&r->project_active)project_request_save(r);
        else {r->project_pending_new=0;project_new(r);}
    }
    if(atomic_load(&r->project_job)==3){
        project_apply(r);atomic_store(&r->project_job,0);
    }
    if(r->project_resume_transport&&!r->project_pending_load&&atomic_load(&r->project_job)==0){
        r->project_resume_transport=0;r->running=1;r->transport_seconds=0;r->click_clock=0;r->click_beat=0;r->click_left=0;
        for(int n=0;n<RACK_TRACKS*INSERT_COUNT;n++)r->insert_state[n].beat_clock_valid=0;
        for(int t=0;t<RACK_TRACKS;t++)core_set_param(r->track[t],"seq_running","1");
    }
    if(r->project_dirty){
        r->project_wait+=(unsigned)frames;
        if(r->project_wait>=88200u)project_request_save(r);
    }
    if(frames>MOVEFORGE_BLOCK_FRAMES)frames=MOVEFORGE_BLOCK_FRAMES;
    float mix[MOVEFORGE_BLOCK_FRAMES*2]={0};
    float click_mix[MOVEFORGE_BLOCK_FRAMES*2]={0};
    float sample_tap[MOVEFORGE_BLOCK_FRAMES*2]={0};
    /* Source 7 is the host-selected Move sampling input (Mic, Line In or
       USB-C). Keep it pre-fader for clean sampling; track Audio In routing
       still passes through that track's insert chain below. */
    if(input&&r->resample_source==7&&atomic_load(&r->resample_active)==1)
      for(int i=0;i<frames*2;i++)sample_tap[i]=(float)input[i];
    int16_t block[MOVEFORGE_BLOCK_FRAMES*2];
    float sends[2][MOVEFORGE_BLOCK_FRAMES*2]={{0}};
    for(int t=0;t<RACK_TRACKS;t++)memset(r->track[t]->side_mod,0,sizeof(r->track[t]->side_mod));
    static const int side_targets[7]={-1,1,2,4,0,3,15};
    for(int j=0;j<4;j++){
        side_route_t *q=&r->side_routes[j];float peak=0;
        if(q->source>=0&&q->source<RACK_TRACKS){
            aftertime_state_t *src=r->track[q->source];
            if(src->engine_mode!=0){
                for(int d=0;d<DRUM_PADS;d++)if((q->pad<0||q->pad==d)&&src->drums[d].active)
                    peak=fmaxf(peak,src->drums[d].envelope);
            }
        }
        float seconds=peak>r->side_env[j]?.001f+q->attack*q->attack*.25f:.005f+q->release*q->release*2.0f;
        float coeff=1.0f-expf(-(float)frames/(SAMPLE_RATE*seconds));
        r->side_env[j]+=(peak-r->side_env[j])*coeff;
        int target=(q->target>=0&&q->target<=6)?side_targets[q->target]:-1;
        if(target>=0&&q->destination>=0&&q->destination<RACK_TRACKS)
            r->track[q->destination]->side_mod[target]+=r->side_env[j]*q->depth;
    }
    /* Momentary synth pads modulate the selected track without changing its patch. */
    int ps_step=r->track[0]->seq_step%PERF_STEPS;
    perf_event_t synthpad=r->perf_manual[0];
    if(synthpad.preset<0&&r->running)synthpad=r->performance.step[0][ps_step];
    int target_track=synthpad.preset>=112?(int)(clamp01(synthpad.macro[7])*3.999f):-1;
    float rate=synthpad.preset>=120?.25f+synthpad.macro[2]*12.0f:0;
    float wave=rate>0?sinf(r->perf_synth_phase):1.0f;
    r->perf_synth_phase+=MOVEFORGE_TWO_PI*rate*frames/SAMPLE_RATE;
    if(r->perf_synth_phase>=MOVEFORGE_TWO_PI)r->perf_synth_phase=fmodf(r->perf_synth_phase,MOVEFORGE_TWO_PI);
    if(rate==0)r->perf_synth_phase=0;
    for(int t=0;t<RACK_TRACKS;t++){
      int mode=synthpad.preset>=112?synthpad.preset%8:-1;
      float depth=target_track==t?clamp01(synthpad.macro[0])*clamp01(synthpad.macro[1])*wave:0;
      for(int j=0;j<9;j++){
        float goal=0;
        if(target_track==t&&j==mode)goal=depth;
        float *v=&r->perf_synth_smooth[t][j];*v+=(goal-*v)*.35f;
      }
      static const int targets[8]={1,-1,2,3,18,15,4,19};
      for(int j=0;j<8;j++)if(targets[j]>=0)r->track[t]->side_mod[targets[j]]+=r->perf_synth_smooth[t][j];
      r->track[t]->performance_resonance=r->perf_synth_smooth[t][1];
    }
    int any_solo=0;for(int t=0;t<RACK_TRACKS;t++)any_solo|=r->mixer_solo[t];
    for(int t=0;t<RACK_TRACKS;t++){
        loop_track_t *loop=&r->loops[t];
        if(loop->recording&&loop->data){
          const int16_t *source=loop->source?r->loop_master:input;
          for(int i=0;i<frames&&loop->frames<LOOP_FRAMES;i++){
            loop->data[2*loop->frames]=source?source[2*i]:0;
            loop->data[2*loop->frames+1]=source?source[2*i+1]:0;loop->frames++;
          }
          if(loop->frames>=LOOP_FRAMES){loop->recording=0;loop->playing=1;loop->pos=0;r->track[t]->rev++;}
        }
        core_render_block(r->track[t],block,frames);
        if(loop->mode==1){
          if(input)memcpy(block,input,frames*2*sizeof(int16_t));else memset(block,0,frames*2*sizeof(int16_t));
        }else if(loop->mode==2){
          for(int i=0;i<frames;i++){
            int play=loop->playing&&loop->frames&&!loop->recording&&loop->data;
            block[2*i]=play?loop->data[2*loop->pos]:0;block[2*i+1]=play?loop->data[2*loop->pos+1]:0;
            if(play)loop->pos=(loop->pos+1)%loop->frames;
          }
        }
        int ist=r->track[t]->seq_step%SEQ_STEPS;
        for(int j=0;j<INSERT_COUNT;j++){
          const insert_config_t *cfg=r->running&&(r->insert_mask[t][ist]&(1u<<j))?&r->insert_lock[t][ist][j]:&r->inserts[t][j];
          const beat_repeat_cfg_t *repeat=r->running&&(r->insert_mask[t][ist]&(1u<<j))?&r->beat_repeat_lock[t][ist][j]:&r->beat_repeat[t][j];
          render_insert(cfg,repeat,&r->insert_state[t*INSERT_COUNT+j],block,frames,r->transport_seconds,r->track[t]->tempo,r->running);
        }
        float peak=0.0f,energy=0.0f;
        int audible=!r->muted[t]&&(!any_solo||r->mixer_solo[t]);
        float pan=r->mixer_pan[t],gl=sqrtf(2*(1-pan)),gr=sqrtf(2*pan);
        float target=1;
        if(r->crossfade_enabled&&r->crossfade_side[t]==1)target=sqrtf(1-r->crossfade_position);
        if(r->crossfade_enabled&&r->crossfade_side[t]==2)target=sqrtf(r->crossfade_position);
        float cg=r->crossfade_gain[t],delta=(target-cg)/(float)(frames>0?frames:1);
        if(audible){
            for(int i=0;i<frames*2;i++){
                if(!(i&1))cg+=delta;
                float v=(float)block[i]*r->gain[t]*cg*((i&1)?gr:gl);
                if(r->resample_source==t+1)sample_tap[i]+=v;
                int dest=r->mixer_output[t];if(dest==0)mix[i]+=v;else sends[dest-1][i]+=v;
                for(int b=0;b<2;b++)if(dest!=b+1)sends[b][i]+=v*r->oracle_fx.sends[t][b];
                float normalized=v/32768.0f;
                peak=fmaxf(peak,fabsf(normalized));energy+=normalized*normalized;
            }
        }
        r->crossfade_gain[t]=target;
        precision_meter_update(&r->precision[t],peak,energy,frames*2,frames);
        /* Legacy post-fader meter for older clients. */
        float fall=expf(-(float)frames/(SAMPLE_RATE*.30f));
        r->meter_level[t]=!audible?0:fmaxf(peak,r->meter_level[t]*fall);
        if(!audible){r->meter_peak[t]=0;r->meter_hold_frames[t]=0;}
        else if(peak>=r->meter_peak[t]){
            r->meter_peak[t]=peak;r->meter_hold_frames[t]=(unsigned)(SAMPLE_RATE*.75f);
        }else if(r->meter_hold_frames[t]>(unsigned)frames)r->meter_hold_frames[t]-=(unsigned)frames;
        else {r->meter_hold_frames[t]=0;r->meter_peak[t]=fmaxf(peak,r->meter_peak[t]*fall);}
        atomic_store(&r->meter_readout[t],(int)(fminf(1,r->meter_level[t])*1000+.5f));
        atomic_store(&r->meter_hold_readout[t],(int)(fminf(1,r->meter_peak[t])*1000+.5f));
    }
    if(r->return_dirty){
        for(int b=0;b<2;b++){
            float *c=r->oracle_fx.color[b];
            moonivibe_set_param(&r->vibe[b],"speed",.02+3.98*c[2]);
            moonivibe_set_param(&r->vibe[b],"intensity",.15+.85*c[0]);
            moonivibe_set_param(&r->vibe[b],"mix",1.0);
            gm_rev_params_t p;gm_rev_params_default(&p);
            p.type=b?GM_REV_SPRING:GM_REV_PLATE;p.decay=.25f+.45f*c[1];
            p.diffusion=.75f;p.width=.85f;p.twang=.7f;
            gm_rev_set(r->return_rev[b],&p);
        }
        r->return_dirty=0;
    }
    for(int b=0;b<2;b++){
        int signal=0;for(int i=0;i<frames*2;i++)if(fabsf(sends[b][i])>1.0f){signal=1;break;}
        if(signal)r->return_tail[b]=44100u*12u;
        else if(r->return_tail[b]>(unsigned)frames)r->return_tail[b]-=(unsigned)frames;
        else if(r->return_tail[b]){r->return_tail[b]=0;memset(&r->return_state[b],0,sizeof(r->return_state[b]));gm_rev_reset(r->return_rev[b]);}
        if(!r->return_tail[b])continue;
        float wet_l[MOVEFORGE_BLOCK_FRAMES],wet_r[MOVEFORGE_BLOCK_FRAMES];
        float rev_l[MOVEFORGE_BLOCK_FRAMES],rev_r[MOVEFORGE_BLOCK_FRAMES];
        float *color=r->oracle_fx.color[b];
        for(int i=0;i<frames;i++){
            or_return_tick(&r->return_state[b],&r->oracle_fx.returns[b],sends[b][2*i]/32768.0f,sends[b][2*i+1]/32768.0f,r->track[r->focus]->tempo,&wet_l[i],&wet_r[i]);
            block[2*i]=(int16_t)(fmaxf(-.9999f,fminf(.9999f,wet_l[i]))*32768);
            block[2*i+1]=(int16_t)(fmaxf(-.9999f,fminf(.9999f,wet_r[i]))*32768);
        }
        if(color[0]>0)moonivibe_render(&r->vibe[b],block,frames);
        for(int i=0;i<frames;i++){
            wet_l[i]=wet_l[i]*(1-color[0])+(block[2*i]/32768.0f)*color[0];
            wet_r[i]=wet_r[i]*(1-color[0])+(block[2*i+1]/32768.0f)*color[0];
        }
        if(color[1]>.001f)gm_rev_process(r->return_rev[b],wet_l,wet_r,rev_l,rev_r,frames);
        for(int i=0;i<frames;i++){
            float return_l=color[1]>.001f?wet_l[i]*(1-color[1])+rev_l[i]*color[1]:wet_l[i];
            float return_r=color[1]>.001f?wet_r[i]*(1-color[1])+rev_r[i]*color[1]:wet_r[i];
            mix[2*i]+=32768.0f*return_l;
            mix[2*i+1]+=32768.0f*return_r;
            if(r->resample_source==5+b){sample_tap[2*i]+=32768.0f*return_l;sample_tap[2*i+1]+=32768.0f*return_r;}
        }
    }
    if(r->preview_left>0){
        if(r->preview_release && r->preview_left<=SAMPLE_RATE){
            for(int v=0;v<VOICE_COUNT;v++)r->preview->voices[v].released=1;
            r->preview_release=0;
        }
        core_render_block(r->preview,block,frames);
        for(int i=0;i<frames*2;i++)mix[i]+=block[i]*1.25f;
        r->preview_left-=frames;
    }
    /* Local performance click follows the rack transport and tempo. */
    if(r->running && r->click_on){
        unsigned beat_frames=(unsigned)(SAMPLE_RATE*60.0f/r->track[r->focus]->tempo);
        if(beat_frames<1)beat_frames=1;
        for(int i=0;i<frames;i++){
            if(r->click_clock==0){r->click_left=(int)(SAMPLE_RATE*.035f);r->click_phase=0;}
            if(r->click_left>0){
                float env=(float)r->click_left/(SAMPLE_RATE*.035f);
                float v=sinf(r->click_phase)*env*env*r->click_level*4200.0f;
                r->click_phase+=MOVEFORGE_TWO_PI*(r->click_beat==0?1760.0f:1100.0f)/SAMPLE_RATE;
                click_mix[2*i]+=v;click_mix[2*i+1]+=v;r->click_left--;
            }
            if(++r->click_clock>=beat_frames){r->click_clock=0;r->click_beat=(r->click_beat+1)%4;}
        }
    }
    if(input&&input_gain!=0)for(int i=0;i<frames*2;i++)mix[i]+=(float)input[i]*input_gain;
    /* Shared effect locks follow each track's step. Higher numbered tracks win ties. */
    float m[20];memcpy(m,r->master,sizeof(r->master));memcpy(m+16,r->master_filter,sizeof(r->master_filter));
    if(r->running)for(int t=0;t<RACK_TRACKS;t++){
        aftertime_state_t *s=r->track[t];int step=s->engine_mode?s->drum_step:s->seq_step;
        unsigned mask=r->master_mask[t][step];
        for(int i=0;i<MASTER_KEYS;i++)if(mask&(1u<<i))m[i]=r->master_lock[t][step][i];
        for(int i=0;i<FILTER_KEYS;i++)if(mask&(1u<<(16+i)))m[16+i]=r->filter_lock[t][step][i];
    }
    float peak=0;int midi=0;
    for(int i=0;i<frames*2;i++)peak=fmaxf(peak,fabsf(mix[i])/32768.0f);
    for(int t=0;t<RACK_TRACKS;t++)if(!r->muted[t]&&r->track[t]->midi_count>0)midi=1;
    float synth_mod[4]={r->track[r->focus]->lfo[0].value*2,r->track[r->focus]->lfo[1].value*2,0,0};
    for(int t=0;t<RACK_TRACKS;t++)for(int v=0;v<VOICE_COUNT;v++)if(r->track[t]->voices[v].active){
        synth_mod[2]=fmaxf(synth_mod[2],r->track[t]->voices[v].env);
        synth_mod[3]=fmaxf(synth_mod[3],r->track[t]->voices[v].filter_env);
    }
    int perf_step=r->track[0]->seq_step%PERF_STEPS;
    if(r->running&&r->record_armed&&perf_step!=r->perf_last_step){
      for(int t=0;t<2;t++){
        r->performance.step[t][perf_step]=r->perf_manual[t];
      }
      if(r->project_active){r->project_dirty=1;r->project_wait=0;}
    }
    r->perf_last_step=r->running?perf_step:-1;
    master_mod_tick(&r->master_mod,&r->mod_runtime,m,(float)frames/SAMPLE_RATE,r->track[r->focus]->tempo,peak,midi,r->band_env,r->side_env,synth_mod);
    master_filter_process(&r->mod_runtime,mix,frames,m);
    if(memcmp(m+9,r->master_effective+9,7*sizeof(float)))r->master_dirty=1;
    memcpy(r->master_effective,m,sizeof(r->master_effective));
    if(r->master_dirty){
        gm_rev_params_t *p=&r->reverb_params;
        p->type=(int)(m[9]*3.999f);p->decay=m[10];p->low_decay=m[11];
        p->treble=m[12];p->predelay=m[13];p->diffusion=m[14];
        p->width=m[15];p->mod=GM_REV_MOD_MED;p->twang=.55f;
        gm_rev_set(r->reverb,p);r->master_dirty=0;
    }
    float in_l[MOVEFORGE_BLOCK_FRAMES],in_r[MOVEFORGE_BLOCK_FRAMES],wet_l[MOVEFORGE_BLOCK_FRAMES],wet_r[MOVEFORGE_BLOCK_FRAMES];
    float bpm=r->track[r->focus]->tempo;
    const float divisions[8]={.125f,.25f,.333333f,.5f,.75f,1.0f,1.5f,2.0f};
    float seconds=m[5]>.5f?(60.0f/bpm)*divisions[(int)(m[1]*7.999f)]:.04f+m[1]*2.8f;
    if(m[0]>.001f){
      unsigned tap=(unsigned)fmaxf(1.0f,fminf((float)(MASTER_DELAY-1),seconds*SAMPLE_RATE));
      for(int i=0;i<frames;i++){
          unsigned pos=r->delay_pos,read=(pos-tap)&(MASTER_DELAY-1u);
          float l=mix[i*2]/32768.0f,rr=mix[i*2+1]/32768.0f;
          float dl=r->delay_l[read],dr=r->delay_r[read],coef=.015f+m[3]*.75f;
          r->tone_l+=coef*(dl-r->tone_l);r->tone_r+=coef*(dr-r->tone_r);
          float drive=1.0f+m[6]*4.0f;
          float fl=r->tone_l*drive,fr=r->tone_r*drive;
          fl=fl/(1.0f+fabsf(fl));fr=fr/(1.0f+fabsf(fr));
          float width=m[4],fb=m[2]*.91f;
          r->delay_l[pos]=l+fb*(fl*(1-width)+fr*width);
          r->delay_r[pos]=rr+fb*(fr*(1-width)+fl*width);
          r->delay_pos=(pos+1u)&(MASTER_DELAY-1u);
          in_l[i]=l+fl*m[7];in_r[i]=rr+fr*m[7];
          mix[i*2]=(l+fl*m[0])*32768.0f;
          mix[i*2+1]=(rr+fr*m[0])*32768.0f;
      }
      r->master_echo_active=1;
    }else{
      if(r->master_echo_active){
          memset(r->delay_l,0,MASTER_DELAY*sizeof(float));
          memset(r->delay_r,0,MASTER_DELAY*sizeof(float));
          r->tone_l=r->tone_r=0;
          r->master_echo_active=0;
      }
      r->delay_pos=(r->delay_pos+(unsigned)frames)&(MASTER_DELAY-1u);
      for(int i=0;i<frames;i++)in_l[i]=mix[2*i]/32768.0f,in_r[i]=mix[2*i+1]/32768.0f;
    }
    if(m[8]>.001f){
        gm_rev_process(r->reverb,in_l,in_r,wet_l,wet_r,frames);
        for(int i=0;i<frames;i++){mix[i*2]+=wet_l[i]*m[8]*32768.0f;mix[i*2+1]+=wet_r[i]*m[8]*32768.0f;}
    }
    perf_event_t pa=r->perf_manual[0];
    if(r->ghost_active[0])pa=r->ghost_clips[r->ghost_selected[0]].step[0][r->ghost_step[0]];
    else if(pa.preset<0&&r->running)pa=r->performance.step[0][perf_step];
    perf_audio_process(&r->perf_audio,mix,frames,pa,bpm);
    ghost_clock_tick(r,bpm,(unsigned)frames);
    for(int i=0;i<frames*2;i++){
        if((i&1)==0){
            float l=mix[i]/32768.0f,rr=mix[i+1]/32768.0f;
            or_grey_tick(r->grey_state,&r->oracle_fx.grey,r->track[r->focus]->tempo,&l,&rr);
            mix[i]=l*32768.0f;mix[i+1]=rr*32768.0f;
        }
    }
    mastering_process(&r->mastering,mix,frames);
    /* The Move metronome is a utility monitor signal. Keep it outside the
       instrument inserts, master filter, sends, performance FX and mastering
       chain so a wet or saturated patch cannot smear or distort the click. */
    for(int i=0;i<frames*2;i++)mix[i]+=click_mix[i];
    /* Last-stage linked safety limiter prevents inter-track, send and
       performance-FX summing from hard-clipping the Move DAC or recording.
       It is independent of the creative master FX so the metronome stays dry. */
    if(!(r->output_limit_gain>0.0f&&r->output_limit_gain<=1.0f))r->output_limit_gain=1.0f;
    const float output_ceiling=.89125094f; /* -1 dBFS */
    const float output_release=1.0f-expf(-1.0f/(SAMPLE_RATE*.08f));
    for(int i=0;i<frames;i++){
        float left=mix[2*i]/32768.0f,right=mix[2*i+1]/32768.0f;
        float peak=fmaxf(fabsf(left),fabsf(right));
        float target=peak>output_ceiling?output_ceiling/peak:1.0f;
        if(target<r->output_limit_gain)r->output_limit_gain=target;
        else r->output_limit_gain+=output_release*(target-r->output_limit_gain);
        mix[2*i]=left*r->output_limit_gain*32768.0f;
        mix[2*i+1]=right*r->output_limit_gain*32768.0f;
    }
    for(int ch=0;ch<2;ch++){
      float pk=0,energy=0;
      for(int i=0;i<frames;i++){float x=mix[2*i+ch]/32768.0f;pk=fmaxf(pk,fabsf(x));energy+=x*x;}
      precision_meter_update(&r->precision[4+ch],pk,energy,frames,frames);
    }
    for(int i=0;i<frames*2;i++){
        float x=mix[i]/32768.0f;
        out[i]=(int16_t)(fmaxf(-1.0f,fminf(0.999969f,x))*32768.0f);
        r->loop_master[i]=out[i];
    }
    int rec=atomic_load(&r->resample_active);
    /* Copy a completed looper buffer directly to the sample worker. This is
       an explicit transfer path, so it does not depend on playing the loop
       through a track or recording another pass in real time. */
    if(rec==1&&r->resample_source>=8&&r->resample_source<12){
      loop_track_t *loop=&r->loops[r->resample_source-8];
      unsigned n=loop->frames;
      if(!loop->data||n<128){atomic_store(&r->resample_active,0);r->sample_status=-1;rec=0;}
      else{
        if(n>RESAMPLE_FRAMES)n=RESAMPLE_FRAMES;
        for(unsigned i=0;i<n;i++)r->resample_data[i]=(int16_t)(((int)loop->data[2*i]+(int)loop->data[2*i+1])/2);
        r->resample_frames=n;atomic_store(&r->resample_active,2);rec=2;
      }
    }
    /* A missing host input should fail clearly instead of saving silence. */
    if(rec==1&&r->resample_source==7&&!input){atomic_store(&r->resample_active,0);r->sample_status=-1;rec=0;}
    if(rec){
      for(int i=0;rec==1&&i<frames&&r->resample_frames<RESAMPLE_FRAMES;i++){
        int left,right;
        if(r->resample_source==0){left=out[2*i];right=out[2*i+1];}
        else if(r->resample_source==7){left=(int)sample_tap[2*i];right=(int)sample_tap[2*i+1];}
        else {left=(int)sample_tap[2*i];right=(int)sample_tap[2*i+1];}
        r->resample_data[r->resample_frames++]=(int16_t)((left+right)/2);
      }
      if(rec==2||r->resample_frames>=RESAMPLE_FRAMES){
        atomic_store(&r->resample_active,0);r->sample_status=1;atomic_store(&r->sample_job,4);
      }
    }
    if(r->running)r->transport_seconds+=(double)frames/SAMPLE_RATE;
    rack_analyze(r,out,frames);
}
static void rack_render(void *instance,int16_t *out,int frames){
    const int16_t *input=NULL;
    if(oracle_host&&oracle_host->mapped_memory&&oracle_host->audio_in_offset>0)
      input=(const int16_t *)(oracle_host->mapped_memory+oracle_host->audio_in_offset);
    rack_render_input(instance,out,frames,input,0.0f);
}
static plugin_api_v2_t api = {
    .api_version = MOVE_PLUGIN_API_VERSION_2,
    .create_instance = rack_create,
    .destroy_instance = rack_destroy,
    .on_midi = rack_midi,
    .set_param = rack_set,
    .get_param = rack_get,
    .get_error = rack_error,
    .render_block = rack_render
};

plugin_api_v2_t *move_plugin_init_v2(const host_api_v1_t *host) { oracle_host=host; return &api; }
