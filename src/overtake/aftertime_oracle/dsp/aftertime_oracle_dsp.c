Warning: truncated output (original token count: 73448)
Total output lines: 4848

#include <ctype.h>
#include <math.h>
#include <stdint.h>
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdatomic.h>
#include <pthread.h>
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
#define PAD_FIELDS 8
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
    float phase, envelope, noise_last, age, sample_pos, sample_rate, transpose, noise_lp, grain_phase, grain_value, strike_velocity;
    float foley_next_hit,foley_hit_env;
    unsigned foley_hit_count;
    /* Compact per-hit state for six physical resonator modes. */
    float modal_y1[6],modal_y2[6];
    float eq_low,comp_env;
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
    float osc2_semitones;
    float intensity, decay, warp, blend;
    float side_mod[25];
    float performance_resonance;
    float level, attack, sustain, release, cutoff, resonance, vibrato, fifth;
    float sub, drive, fm_depth, fm_ratio, pulse_width, noise;
    float fx_delay,fx_feedback,fx_space,fx_mix,fx_crush,synth_send,drum_send,fx_energy;
    float fx_l[FX_BUFFER],fx_r[FX_BUFFER],crush_l,crush_r;
    unsigned fx_pos,crush_counter;
    lfo_t lfo[2];
    float lfo_lock[SEQ_STEPS][10],lfo_active[10];
    unsigned lfo_mask[SEQ_STEPS];
    float trail,motion,echo,hue,brightness;
    int waveform;
    float filter_l, filter_r;
    oracle_ladder_t ladder[2];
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
    float pad_fx[DRUM_PADS][4];
    float pad_extra[DRUM_PADS][4], pad_lock[SEQ_STEPS][DRUM_PADS][PAD_FIELDS];
    unsigned char pad_mask[SEQ_STEPS][DRUM_PADS];
    int seq_current_note;
    float seq_lock[SEQ_STEPS][PARAM_COUNT];
    uint64_t seq_mask[SEQ_STEPS];
    float locked[PARAM_COUNT], extra[22];
    unsigned seq_samples,clock_samples;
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
    s->intensity = 0.62f; s->decay = 0.48f; s->warp = 0.22f; s->blend = 0.70f; s->pulse_pad = 68;
    s->level = 0.72f; s->attack = 0.02f; s->sustain = 0.78f; s->release = 0.35f;
    s->cutoff = 0.78f; s->resonance = 0.12f; s->vibrato = 0.15f; s->fifth = 0.22f; s->tempo = 120.0f;
    s->sub=0.08f;s->drive=0.12f;s->fm_depth=0.0f;s->fm_ratio=0.34f;s->pulse_width=0.5f;s->noise=0.0f;
    s->fx_delay=.38f;s->fx_feedback=.28f;s->fx_space=.18f;s->fx_mix=.12f;s->synth_send=.7f;s->drum_send=.35f;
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
        s->drum_tail[i]=.25f+(float)((i*7)%45)/100.0f;s->drum_color[i]=.55f;
        s->pad_extra[i][0]=.75f;s->pad_extra[i][1]=.5f;s->pad_extra[i][2]=.5f;s->pad_extra[i][3]=.5f;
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
    s->drum_fx[0]=.65f;s->drum_fx[1]=.55f;s->drum_fx[2]=.25f;
    s->drum_fx[3]=.35f;s->drum_fx[4]=.65f;
    return s;
}

static void core_destroy_instance(void *instance) { free(instance); }

static float clamp01(float x);
static void trigger_drum(aftertime_state_t *s, int drum, float velocity) {
    if(s->engine_mode==0||drum<0||drum>=DRUM_PADS)return;
    drum_voice_t *v=&s->drums[drum];
    v->phase=0.0f;v->age=0.0f;v->envelope=clamp01(velocity);v->active=1;v->gate_samples=0;
    v->sample_pos=0;v->sample_rate=exp2f((s->drum_pitch[drum]-.5f)*2.0f);
    v->strike_velocity=v->envelope;v->transpose=1;v->noise_lp=0;v->grain_phase=0;v->grain_value=0;
    v->foley_next_hit=0;v->foley_hit_env=0;v->foley_hit_count=0;
    memset(v->modal_y1,0,sizeof(v->modal_y1));memset(v->modal_y2,0,sizeof(v->modal_y2));
    s->midi_velocity=v->envelope;s->midi_rev++;s->pulse_rev++;s->pulse_pad=(unsigned)(68+drum);s->rev++;
}

static void trigger_pitched_drum(aftertime_state_t *s,int pad,float velocity,int semitones) {
    if(pad<0||pad>=DRUM_PADS||s->engine_mode==0)return;
    if(semitones < -36)semitones=-36;
    if(semitones > 36)semitones=36;
    trigger_drum(s,pad,velocity);
    float ratio=exp2f((float)semitones/12.0f);
    s->drums[pad].transpose=ratio;s->drums[pad].sample_rate*=ratio;
}

static float clamp01(float x) { return moveforge_clampf(x, 0.0f, 1.0f); }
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
    if(!strcmp(key,"orbit_sync")){s->orbit_sync=atoi(value)!=0;s->rev++;return;}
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
      int mode=(int)parse_uint(value,0)%4;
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
static void trigger_seq_event(aftertime_state_t *s,int lane,int step){
    if(lane==0){
        if(!s->seq_on[step])return;
        int count=s->seq_count[step];if(count<1)count=1;if(count>8)count=8;
        float velocity=s->seq_velocity[step]/127.0f*s->trig_ex[0][step][2]/100.0f;
        s->trig_note_gate=(int)trig_duration(s,0,step);
        for(int i=0;i<count;i++)note_on(s,s->seq_notes[step][i],velocity,1);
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
    voice_t *voice = NULL;
    for (int i = 0; i < VOICE_COUNT; ++i) {
        if (s->voices[i].active && s->voices[i].note == note) { voice = &s->voices[i]; break; }
        if (!s->voices[i].active && !voice) voice = &s->voices[i];
    }
    if (!voice) {
        voice = &s->voices[0];
        for (int i = 1; i < VOICE_COUNT; ++i) if (s->voices[i].age < voice->age) voice = &s->voices[i];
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
    if (strcmp(key, "remote_snapshot_rt_safe") == 0) return snprintf(buf, (size_t)len, "0");
    if (strcmp(key, "rui_poll") == 0) return snprintf(buf, (size_t)len, "%u:0:0:120", s->rev);
    if (strcmp(key, "scene") == 0) return snprintf(buf, (size_t)len, "%d", s->scene);
    if (strcmp(key, "intensity") == 0) return snprintf(buf, (size_t)len, "%.3f", (double)s->intensity);
    if (strcmp(key, "decay") == 0) return snprintf(buf, (size_t)len, "%.3f", (double)s->decay);
    if (strcmp(key, "warp") == 0) return snprintf(buf, (size_t)len, "%.3f", (double)s->warp);
    if (strcmp(key, "blend") == 0) return snprintf(buf, (size_t)len, "%.3f", (double)s->blend);
    if (strcmp(key, "pulse_rev") == 0) return snprintf(buf, (size_t)len, "%u", s->pulse_rev);
    if (strcmp(key, "pulse_pad") == 0) return snprintf(buf, (size_t)len, "%u", s->pulse_pad);
    if (strcmp(key, "state") == 0) {
        int used = snprintf(buf, (size_t)len,
            "{\"rev\":\"%u\",\"scene\":\"%d\",\"intensity\":\"%.3f\",\"decay\":\"%.3f\",\"warp\":\"%.3f\",\"blend\":\"%.3f\",\"level\":\"%.3f\",\"attack\":\"%.3f\",\"sustain\":\"%.3f\",\"release\":\"%.3f\",\"cutoff\":\"%.3f\",\"resonance\":\"%.3f\",\"vibrato\":\"%.3f\",\"fifth\":\"%.3f\",\"trail\":\"%.3f\",\"motion\":\"%.3f\",\"echo\":\"%.3f\",\"hue\":\"%.3f\",\"brightness\":\"%.3f\",\"sub\":\"%.3f\",\"drive\":\"%.3f\",\"fm_depth\":\"%.3f\",\"fm_ratio\":\"%.3f\",\"pulse_width\":\"%.3f\",\"noise\":\"%.3f\",\"waveform_id\":\"%d\",\"seq_step\":\"%d\",\"seq_running\":\"%d\",\"seq_length\":\"%d\",\"drum_step\":\"%d\",\"drum_length\":\"%d\",\"drum_level\":\"%.3f\",\"drum_tune\":\"%.3f\",\"drum_body\":\"%.3f\",\"drum_air\":\"%.3f\",\"drum_decay\":\"%.3f\",\"drum_snap\":\"%.3f\",\"drum_noise\":\"%.3f\",\"pulse_rev\":\"%u\",\"pulse_pad\":\"%u\",\"midi_root\":\"%d\",\"midi_quality\":\"%d\",\"midi_count\":\"%d\",\"midi_velocity\":\"%.3f\",\"midi_rev\":\"%u\",\"scope_voices\":\"%d\",\"active_mask\":\"%010llx\",\"active_locks\":\"",
            s->rev, s->scene, (double)s->intensity, (double)s->decay, (double)s->warp, (double)s->blend,
            (double)s->level, (double)s->attack, (double)s->sustain, (double)s->release, (double)s->cutoff, (double)s->resonance, (double)s->vibrato, (double)s->fifth, (double)s->trail, (double)s->motion, (double)s->echo, (double)s->hue, (double)s->brightness,(double)s->sub,(double)s->drive,(double)s->fm_depth,(double)s->fm_ratio,(double)s->pulse_width,(double)s->noise, s->waveform, s->seq_step, s->seq_running,s->seq_length,s->drum_step,s->drum_length,(double)s->drum_level,(double)s->drum_tune,(double)s->drum_body,(double)s->drum_air,(double)s->drum_decay,(double)s->drum_snap,(double)s->drum_noise,
            s->pulse_rev, s->pulse_pad, s->midi_root, s->midi_quality, s->midi_count,
            (double)s->midi_velocity, s->midi_rev, s->scope_voices, (unsigned long long)s->seq_mask[s->seq_step]);
        for(int i=0;i<PARAM_COUNT&&used<len;i++){unsigned quant=(s->seq_mask[s->seq_step]&(UINT64_C(1)<<i))?(unsigned)(clamp01(s->seq_lock[s->seq_step][i])*255.0f+0.5f):0;used+=snprintf(buf+used,(size_t)(len-used),"%02x",quant);}
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"seq_data\":\"");
        for(int step=0;step<SEQ_STEPS&&used<len;step++){used+=snprintf(buf+used,(size_t)(len-used),"%1x",(s->seq_on[step]?s->seq_count[step]:0)&15);for(int note_index=0;note_index<8&&used<len;note_index++)used+=snprintf(buf+used,(size_t)(len-used),"%02x",s->seq_notes[step][note_index]&127);}
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"drum_data\":\"");
        for(int step=0;step<SEQ_STEPS&&used<len;step++)used+=snprintf(buf+used,(size_t)(len-used),"%01x",s->drum_pattern[step]&15u);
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
        if(used<len)used+=snprintf(buf+used,(size_t)(len-used),"\",\"pad_bank\":\"");
        const char hex[]="0123456789abcdef";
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
/* Per-pad low/high shelving EQ, soft saturation and peak compression. */
static float drum_pad_process(aftertime_state_t *s,drum_voice_t *d,int pad,float x){
    const float *q=s->pad_fx[pad];
    d->eq_low+=.035f*(x-d->eq_low);
    float y=x+d->eq_low*(q[0]-.5f)*1.6f+(x-d->eq_low)*(q[1]-.5f)*1.6f;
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
              int k=s->arp_mode==1?index%count:s->arp_mode==2?count-1-index%count:(index*1103515245u+12345u)%count;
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
              int k=s->arp_mode==1?index%count:s->arp_mode==2?count-1-index%count:(index*1103515245u+12345u)%count;
              int note=notes[k];note_on(s,note,(s->full_velocity?127:s->arp_velocity[note])/127.0f,0);s->arp_last=note;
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
            float osc_ratio=s->semitone_mode?chromatic_ratios[(int)s->osc2_semitones+24]:ratios[interval];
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
        s->filter_l=oracle_ladder_run(&s->ladder[0],mix_l,cutoff,resonance,filter_drive);
        s->filter_r=oracle_ladder_run(&s->ladder[1],mix_r,cutoff,resonance,filter_drive);
        float drum_l=0.0f,drum_r=0.0f;
        for(int drum=0;drum<DRUM_PADS;drum++) {
            drum_voice_t *d=&s->drums[drum];
            if(!d->active)continue;
            if(d->gate_samples>0&&--d->gate_samples==0){d->active=0;continue;}
            if(s->sample_data[drum]&&s->sample_length[drum]>1){
                int at=(int)d->sample_pos, count=s->sample_length[drum];
                if(at>=count-1){d->active=0;continue;}
                float frac=d->sample_pos-at;
                float v=s->sample_data[drum][at]*(1-frac)+s->sample_data[drum][at+1]*frac;
                float fade=fminf(1.0f,(float)(count-1-at)/256.0f);
                float pan=s->pad_extra[drum][3];
                v=drum_fold_sample(s,d,drum,v);
                v=drum_pad_process(s,d,drum,v);
                v*=d->envelope*fade*s->pad_extra[drum][0]*1.333333f;
                drum_l+=v*cosf(pan*1.5707963f);drum_r+=v*sinf(pan*1.5707963f);
                d->sample_pos+=d->sample_rate;continue;
            }
            d->noise_state=d->noise_state*1664525u+1013904223u;
            const float noise=((float)((d->noise_state>>8)&0xffffu)/32767.5f)-1.0f;
            const float env=d->envelope;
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
            const float pitch=fields[1],tail=fields[2],color=fields[3];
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
                /* MACHINE RACK: a per-pad 16-machine voice bank. Each pad
                   owns its machine ID, pitch, decay, color, level, sweep,
                   noise and pan. The algorithms use short deterministic
                   exciters and restrained noise; no sample or firmware data
                   is required. This follows the pad/track organization of
                   Machinemodule while keeping the synthesis original. */
                const float t=d->age;
…33448 tokens truncated…,0,sizeof(dst->sample_data));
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
    if(sscanf(key,"insert_%d_%d",&it,&ix)==2&&it>=0&&it<RACK_TRACKS&&ix>=0&&ix<INSERT_COUNT){
        insert_config_t q=r->inserts[it][ix];int old=q.type;
        if(sscanf(value,"%d,%f,%f,%f,%f,%f",&q.type,&q.mix,&q.amount,&q.tone,&q.rate,&q.feedback)==6&&
           q.type>=0&&q.type<=27&&isfinite(q.mix)&&isfinite(q.amount)&&isfinite(q.tone)&&isfinite(q.rate)&&isfinite(q.feedback)){
            q.mix=clamp01(q.mix);q.amount=clamp01(q.amount);q.tone=clamp01(q.tone);q.rate=clamp01(q.rate);q.feedback=clamp01(q.feedback);
            r->inserts[it][ix]=q;
            if(r->record_armed&&r->running){
              int step=r->track[it]->seq_step%SEQ_STEPS;
              r->insert_lock[it][step][ix]=q;r->insert_mask[it][step]|=(unsigned char)(1u<<ix);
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
      morph_capture(r,(int)parse_uint(value,99),r->track[r->focus]);return;
    }
    if(!strcmp(key,"morph_factory")){
      int slot=-1,kind=-1,index=-1;
      if(sscanf(value,"%d,%d,%d",&slot,&kind,&index)==3&&slot>=0&&slot<8&&
         kind==(r->track[r->focus]->engine_mode!=0)&&index>=0&&index<(kind?FACTORY_KIT_COUNT:FACTORY_SYNTH_COUNT)&&
         morph_factory_allowed(kind,index)){
        memcpy(r->preview,r->track[r->focus],sizeof(*r->preview));r->preview_left=0;
        if(kind)factory_kit_apply(r->preview,(unsigned)index);else factory_synth_apply(r->preview,(unsigned)index);
        morph_capture(r,slot,r->preview);
        for(int j=0;j<INSERT_COUNT;j++)r->morph[r->focus].slots[slot].inserts[j]=factory_insert_config((unsigned)index,kind,j);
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
      r->running=1;r->click_clock=0;r->click_beat=0;r->click_left=0;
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
            r->running=running; r->click_clock=0; r->click_beat=0; r->click_left=0;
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
        return snprintf(buf,(size_t)len,"%u:%d:%d:%d:%d:%d",rack_revision(r),r->running,
            s->engine_mode?s->drum_step:s->seq_step,(int)(s->tempo+.5f),(r->undo_count+(r->browse_valid==1)),(r->redo_count+(r->browse_valid==2)));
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
            ",\"track_select\":\"%d\",\"track_mode\":\"%d\",\"track_mute\":\"%d\",\"track_gain\":\"%.3f\",\"tempo\":\"%.1f\",\"synth_preset\":\"%d\",\"kit_preset\":\"%d\",\"project_name\":\"%s\",\"project_active\":\"%d\",\"project_last\":\"%d\",\"project_job\":\"%d\",\"project_error\":\"%d\",\"rack_types\":\"%s\",\"rack_mutes\":\"%s\",\"key_layout\":\"%d\",\"key_octave\":\"%d\",\"key_root\":\"%d\",\"key_scale\":\"%d\",\"semitone_mode\":\"%d\",\"osc2_semitones\":\"%.0f\"}",
            r->focus,s->engine_mode!=0,r->muted[r->focus],(double)r->gain[r->focus],(double)s->tempo,r->synth_preset[r->focus],r->kit_preset[r->focus],
            r->project_name,r->project_active,atomic_load(&r->project_last),atomic_load(&r->project_job),atomic_load(&r->project_error),types,mutes,s->key_layout,s->key_octave,s->key_root,s->key_scale,s->semitone_mode,(double)s->osc2_semitones);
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
        if(mxw<0||used+mxw>=len)return -1;used+=mxw;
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
        int ghw=snprintf(buf+used,(size_t)(len-used),",\"ghost_meta\":\"%d,%d,%d,%d,%d,%d,%d,%d\",\"ghost_data\":\"",
          r->ghost_selected[0],r->ghost_clips[r->ghost_selected[0]].length[0],r->ghost_active[0],r->ghost_step[0],
          r->ghost_selected[1],r->ghost_clips[r->ghost_selected[1]].length[1],r->ghost_active[1],r->ghost_step[1]);
        if(ghw<0||used+ghw>=len)return -1;used+=ghw;
        ghost_clip_t *audio_clip=&r->ghost_clips[r->ghost_selected[0]];
        for(int j=0;j<PERF_STEPS;j++){
          perf_event_t *e=&audio_clip->step[0][j];ghw=snprintf(buf+used,(size_t)(len-used),"%s%d,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f",j?"|":"",(int)e->preset,(double)e->macro[0],(double)e->macro[1],(double)e->macro[2],(double)e->macro[3],(double)e->macro[4],(double)e->macro[5],(double)e->macro[6],(double)e->macro[7]);
          if(ghw<0||used+ghw>=len)return -1;used+=ghw;
        }
        ghw=snprintf(buf+used,(size_t)(len-used),"\",\"ghost_visual_data\":\"");if(ghw<0||used+ghw>=len)return -1;used+=ghw;
        ghost_clip_t *visual_clip=&r->ghost_clips[r->ghost_selected[1]];
        for(int j=0;j<PERF_STEPS;j++){
          perf_event_t *e=&visual_clip->step[1][j];ghw=snprintf(buf+used,(size_t)(len-used),"%s%d,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f",j?"|":"",(int)e->preset,(double)e->macro[0],(double)e->macro[1],(double)e->macro[2],(double)e->macro[3],(double)e->macro[4],(double)e->macro[5],(double)e->macro[6],(double)e->macro[7]);
          if(ghw<0||used+ghw>=len)return -1;used+=ghw;
        }
        if(used+2>=len)return -1;buf[used++]='"';buf[used]=0;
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
        r->running=msg[0]!=0xfc;r->click_clock=0;r->click_beat=0;r->click_left=0;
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
/* Four serial stereo inserts per instrument, before the master send effects. */
static void render_insert(const insert_config_t *q,insert_state_t *f,int16_t *block,int frames){
    if(!q->type||q->mix<=0)return;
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
        r->project_resume_transport=0;r->running=1;r->click_clock=0;r->click_beat=0;r->click_left=0;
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
          render_insert(cfg,&r->insert_state[t*INSERT_COUNT+j],block,frames);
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
