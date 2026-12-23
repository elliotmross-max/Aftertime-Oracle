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
/* Eight algorithms, four variations per bank. The ring is continuously fed
   so a trigger can immediately repeat audio preceding the press. */
static void perf_audio_process(perf_audio_t *p,float *mix,int frames,perf_event_t e,float bpm){
    int id=e.preset,mode=id>=0?id%8:0,variant=id>=0?(id/8)%4:0;
    if(id!=p->previous&&id>=0){p->phase=0;p->anchor=p->pos;}
    p->previous=id;
    float *m=e.macro;
    const float div[8]={.0625f,.125f,.25f,.5f,1,2,4,8};
    float beats=div[(int)(clamp01(m[0])*7.999f)];
    unsigned length=(unsigned)fmaxf(8,fminf(PERF_RING-2,44100.0f*60.0f/fmaxf(40,bpm)*beats));
    float rate=.25f+clamp01(m[2])*3.75f;
    float feedback=clamp01(m[3])*.88f, tone=.015f+clamp01(m[4])*.7f;
    for(int i=0;i<frames;i++){
      float x[2]={mix[2*i]/32768.0f,mix[2*i+1]/32768.0f};
      unsigned pos=p->pos;
      float target=id>=0?clamp01(m[1]):0;
      p->wet+=.008f*(target-p->wet);
      unsigned offset=(unsigned)p->phase%length;
      float fraction=(float)offset/(float)length;
      unsigned read=(p->anchor-length+offset)&(PERF_RING-1);
      if(mode==2||mode==3)read=(p->anchor-1-offset)&(PERF_RING-1);
      float gate=1;
      if(mode==1||mode==7)gate=fraction<(.08f+.88f*clamp01(m[5]))?1:0;
      if(mode==4||mode==7)read=(pos-(unsigned)fmaxf(1,(float)length*(.2f+.8f*clamp01(m[6]))))&(PERF_RING-1);
      for(int ch=0;ch<2;ch++){
        float y=p->ring[ch][read];
        if(mode==5){float steps=2+clamp01(m[5])*62;y=floorf(y*steps+.5f)/steps;}
        p->lp[ch]+=tone*(y-p->lp[ch]);y=p->lp[ch];
        if(mode==6)y*=.5f+.5f*sinf(fraction*6.2831853f+(ch?3.14159f:0));
        y*=gate*(.5f+.5f*clamp01(m[7]));
        p->ring[ch][pos]=x[ch]+y*feedback;
        mix[2*i+ch]=32768.0f*(x[ch]+(y-x[ch])*p->wet);
      }
      p->pos=(pos+1)&(PERF_RING-1);
      p->phase+=rate*(1+.125f*variant);
      if(p->phase>=(float)length)p->phase=fmodf(p->phase,(float)length);
    }
}
