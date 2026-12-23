/* Momentary performance effects. Runtime audio buffers never enter projects. */
#define PERF_STEPS 16
#define PERF_MACROS 8
#define PERF_RING 32768u
typedef struct { signed char preset; float macro[PERF_MACROS]; } perf_event_t;
typedef struct { perf_event_t step[2][PERF_STEPS]; } perf_sequence_t;
typedef struct {
    float ring[2][PERF_RING],phase,wet,lp[2];
    unsigned pos,anchor;
    int previous;
} perf_audio_t;
static void perf_sequence_init(perf_sequence_t *p){
    memset(p,0,sizeof(*p));
    for(int t=0;t<2;t++)for(int s=0;s<PERF_STEPS;s++)p->step[t][s].preset=-1;
}
static perf_event_t perf_parse(const char *value){
    perf_event_t e={.preset=-1};int id=-1,n=0;float m[8];
    if(sscanf(value,"%d,%f,%f,%f,%f,%f,%f,%f,%f",&id,&m[0],&m[1],&m[2],&m[3],&m[4],&m[5],&m[6],&m[7])==9&&id>=0&&id<128){
      for(int i=0;i<8;i++)if(!isfinite(m[i]))return e;
      e.preset=id;for(int i=0;i<8;i++)e.macro[i]=clamp01(m[i]);
    }else if(sscanf(value,"%d%n",&id,&n)==1&&id==-1)e.preset=-1;
    return e;
}
/* Eight momentary machines. The ring is always fed, including during bypass. */
static void perf_audio_process(perf_audio_t *p,float *mix,int frames,perf_event_t e,float bpm){
    int id=e.preset,mode=id>=0?id%8:0,variant=id>=0?(id/8)%4:0;
    if(id!=p->previous&&id>=0){p->phase=0;p->anchor=p->pos;}
    p->previous=id;
    float *m=e.macro;
    const float div[8]={.0625f,.125f,.25f,.5f,1,2,4,8};
    float beats=div[(int)(clamp01(m[0])*7.999f)];
    unsigned len=(unsigned)fmaxf(8,fminf(PERF_RING-2,44100.0f*60.0f/fmaxf(40,bpm)*beats));
    float rate=(.25f+clamp01(m[2])*3.75f)*(1+.125f*variant);
    float feedback=clamp01(m[3])*.88f,tone=.015f+clamp01(m[4])*.7f;
    for(int i=0;i<frames;i++){
      unsigned pos=p->pos,off=(unsigned)p->phase%len;
      float frac=(float)off/(float)len;
      p->wet+=.012f*((id>=0?clamp01(m[1]):0)-p->wet);
      for(int ch=0;ch<2;ch++){
        float x=mix[2*i+ch]/32768.0f,y=x;
        if(id>=0){
          if(mode==0)y=p->ring[ch][(p->anchor-len+off)&(PERF_RING-1)];
          if(mode==1)y=x*(frac<.08f+.88f*clamp01(m[5])?1:0);
          if(mode==2)y=p->ring[ch][(p->anchor-1-off)&(PERF_RING-1)];
          if(mode==3)y=p->ring[ch][(p->anchor-1-(unsigned)(off*(1+frac*.8f)))&(PERF_RING-1)];
          if(mode==4||mode==7)y=p->ring[ch][(pos-(unsigned)fmaxf(1,len*(.2f+.8f*clamp01(m[6]))))&(PERF_RING-1)];
          if(mode==5){float q=2+clamp01(m[5])*62;y=floorf(x*q+.5f)/q;}
          if(mode==6)y=x*(.5f+.5f*sinf(frac*6.2831853f+(ch?3.1415926f:0)));
          if(mode==7)y*=frac<.08f+.88f*clamp01(m[5])?1:0;
          p->lp[ch]+=tone*(y-p->lp[ch]);y=p->lp[ch]*(.5f+.5f*clamp01(m[7]));
        }
        p->ring[ch][pos]=x+(id>=0?y*feedback:0);
        mix[2*i+ch]=32768.0f*(x+(y-x)*p->wet);
      }
      p->pos=(pos+1)&(PERF_RING-1);
      p->phase+=rate;if(p->phase>=(float)len)p->phase=fmodf(p->phase,(float)len);
    }
}
