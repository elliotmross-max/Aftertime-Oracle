/* Rack-level modulation. Updated once per audio block; filter runs per sample. */
#define FILTER_KEYS 4
#define MOD_SOURCES 6
#define MOD_ROUTES 16
typedef struct {float rate,shape,sync,attack,decay,sustain,release;} master_source_t;
typedef struct {int source,target;float depth,slew;} master_route_t;
typedef struct {
    master_source_t source[MOD_SOURCES];
    master_route_t route[MOD_ROUTES];
} master_mod_config_t;
typedef struct {
    float external[4],external_age,phase[4],env[2],route_value[MOD_ROUTES],signals[21],ic1[2],ic2[2],smooth[4];
    int stage[2],gate[2],ready;
} master_mod_runtime_t;
static const char *filter_names[FILTER_KEYS]={"master_filter_cut","master_filter_res","master_filter_mode","master_filter_mix"};
static void master_mod_defaults(master_mod_config_t *c){
    memset(c,0,sizeof(*c));
    for(int i=0;i<MOD_SOURCES;i++)c->source[i]=(master_source_t){.25f,0,1,.02f,.25f,.5f,.3f};
    for(int i=0;i<MOD_ROUTES;i++)c->route[i].source=-1;
}
static void master_mod_tick(master_mod_config_t *c,master_mod_runtime_t *v,float *m,
        float dt,float bpm,float peak,int midi,const float *bands,const float *side,const float *synth){
    for(int i=0;i<4;i++){
        master_source_t *s=&c->source[i];
        static const float beats[6]={.25f,.5f,1,2,4,8};
        float hz=s->sync>.5f?(bpm/60)/beats[(int)(s->rate*5.999f)]:.03f+s->rate*s->rate*12;
        v->phase[i]=fmodf(v->phase[i]+dt*hz,1);
        float p=v->phase[i];
        v->signals[i]=s->shape<.17f?sinf(p*MOVEFORGE_TWO_PI):s->shape<.5f?1-4*fabsf(p-.5f):s->shape<.83f?2*p-1:(p<.5f?1:-1);
    }
    for(int i=0;i<2;i++){
        master_source_t *s=&c->source[4+i];
        /* Envelope gate follows the pre-FX mix, any held note, or a band/sidechain. */
        int trigger=(int)(s->shape*8.999f);
        float level=trigger==0?peak:trigger==1?(float)midi:trigger<=4?bands[trigger-2]:side[trigger-5];
        int on=level>(v->gate[i]?.008f:.015f);
        if(on&&!v->gate[i])v->stage[i]=1;
        if(!on&&v->gate[i])v->stage[i]=4;
        v->gate[i]=on;
        float e=v->env[i],a=.005f+s->attack*s->attack*3,d=.005f+s->decay*s->decay*3,rel=.005f+s->release*s->release*5;
        if(v->stage[i]==1){e+=dt/a;if(e>=1){e=1;v->stage[i]=2;}}
        else if(v->stage[i]==2){e-=(1-s->sustain)*dt/d;if(e<=s->sustain){e=s->sustain;v->stage[i]=3;}}
        else if(v->stage[i]==3)e=s->sustain;
        else if(v->stage[i]==4){e-=dt/rel;if(e<=0){e=0;v->stage[i]=0;}}
        v->env[i]=clamp01(e);v->signals[4+i]=v->env[i];
    }
    for(int i=0;i<3;i++)v->signals[6+i]=bands[i];
    for(int i=0;i<4;i++)v->signals[9+i]=side[i];
    for(int i=0;i<4;i++)v->signals[13+i]=synth[i];
    v->external_age+=dt;
    for(int i=0;i<4;i++)v->signals[17+i]=v->external_age<.3f?v->external[i]:0;
    for(int i=0;i<MOD_ROUTES;i++){
        master_route_t *q=&c->route[i];
        if(q->source<0||q->source>=21||q->target<0||q->target>=20){v->route_value[i]=0;continue;}
        float goal=v->signals[q->source]*q->depth;
        float tau=q->slew*q->slew*2;
        v->route_value[i]=tau>.001f?v->route_value[i]+(goal-v->route_value[i])*(1-expf(-dt/tau)):goal;
        m[q->target]+=v->route_value[i];
    }
    for(int i=0;i<20;i++)m[i]=clamp01(m[i]);
}
static void master_filter_process(master_mod_runtime_t *v,float *mix,int frames,const float *m){
    if(m[19]<=.001f){
        v->ic1[0]=v->ic1[1]=v->ic2[0]=v->ic2[1]=0;
        return;
    }
    float cutoff=25.0f*powf(800.0f,m[16]);
    float g=tanf(3.141592653589793f*fminf(cutoff,20000)/SAMPLE_RATE);
    float k=2.0f-1.92f*m[17],a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2;
    float mode=m[18]*3,wet=m[19];
    for(int n=0;n<frames;n++)for(int ch=0;ch<2;ch++){
        float x=mix[2*n+ch],v3=x-v->ic2[ch];
        float bp=a1*v->ic1[ch]+a2*v3,lp=v->ic2[ch]+a2*v->ic1[ch]+a3*v3;
        v->ic1[ch]=2*bp-v->ic1[ch];v->ic2[ch]=2*lp-v->ic2[ch];
        float hp=x-k*bp-lp,notch=hp+lp,y;
        if(mode<1)y=lp+(hp-lp)*mode;
        else if(mode<2)y=hp+(bp-hp)*(mode-1);
        else y=bp+(notch-bp)*(mode-2);
        mix[2*n+ch]=x+(y-x)*wet;
    }
}
