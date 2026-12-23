/* Experimental end-of-chain Overtake FX adapter. Build separately.
 * Hide the generator entry point from the host loader, which prefers it.
 */
#define move_plugin_init_v2 oracle_private_generator_init
#include "aftertime_oracle_dsp.c"
#undef move_plugin_init_v2
#include "host/audio_fx_api_v2.h"

typedef struct {
    rack_t *rack;
    int mode; /* 0 Oracle only, 1 input plus Oracle, 2 bypass */
    float gain;
} oracle_mix_t;

static void *mix_create(const char *dir,const char *config){
    oracle_mix_t *m=calloc(1,sizeof(*m));
    if(!m)return NULL;
    m->rack=rack_create(dir,config);
    if(!m->rack){free(m);return NULL;}
    m->gain=.7f;
#ifdef ORACLE_VISUAL_ONLY
    m->mode=2;
#endif
    return m;
}
static void mix_destroy(void *instance){
    oracle_mix_t *m=instance;if(!m)return;
    rack_destroy(m->rack);free(m);
}
static void mix_process(void *instance,int16_t *audio,int frames){
    oracle_mix_t *m=instance;
    if(!m||!audio||frames<=0)return;
#ifdef ORACLE_VISUAL_ONLY
    /* The host supplies the final Move mix. Never modify its samples. */
    rack_analyze(m->rack,audio,frames);
    return;
#else
    if(m->mode==2)return;
    /* Schwung currently supplies blocks of 128 frames. Refuse larger blocks. */
    if(frames>MOVEFORGE_BLOCK_FRAMES){memset(audio,0,(size_t)frames*2*sizeof(*audio));return;}
    rack_render_input(m->rack,audio,frames,m->mode==1?audio:NULL,m->gain);
#endif
}
static void mix_set(void *instance,const char *key,const char *value){
    oracle_mix_t *m=instance;if(!m||!key||!value)return;
#ifndef ORACLE_VISUAL_ONLY
    if(!strcmp(key,"host_input_mode")){int v=atoi(value);m->mode=v>=0&&v<=2?v:0;return;}
    if(!strcmp(key,"host_input_gain")){m->gain=clamp01(parse_float(value,.7f));return;}
#endif
    rack_set(m->rack,key,value);
}
static int mix_get(void *instance,const char *key,char *buf,int len){
    oracle_mix_t *m=instance;if(!m||!key||!buf||len<=0)return -1;
    if(!strcmp(key,"host_input_mode"))return snprintf(buf,(size_t)len,"%d",m->mode);
    if(!strcmp(key,"host_input_gain"))return snprintf(buf,(size_t)len,"%.3f",m->gain);
    return rack_get(m->rack,key,buf,len);
}
static void mix_midi(void *instance,const uint8_t *msg,int len,int source){
    oracle_mix_t *m=instance;if(m)rack_midi(m->rack,msg,len,source);
}
static audio_fx_api_v2_t mix_api={AUDIO_FX_API_VERSION_2,mix_create,mix_destroy,
    mix_process,mix_set,mix_get,mix_midi};
audio_fx_api_v2_t *move_audio_fx_init_v2(const host_api_v1_t *host){(void)host;return &mix_api;}
