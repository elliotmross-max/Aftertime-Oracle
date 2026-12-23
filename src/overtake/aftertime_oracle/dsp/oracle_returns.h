#ifndef ORACLE_RETURNS_H
#define ORACLE_RETURNS_H
#include <math.h>
#include <stdint.h>
#include <string.h>

/* Shared wet-only stereo returns. The ring length is a power of two. */
#define OR_RETURN_N 32768u
#define OR_RETURN_COUNT 2
typedef struct {
    int mode;
    float level,time,feedback,grain,pitch,scatter,tone,width;
} oracle_return_cfg_t;
typedef struct {
    float l[OR_RETURN_N],r[OR_RETURN_N],lp_l,lp_r,phase;
    unsigned pos;
} oracle_return_state_t;
static inline float or_clip(float x){return x/(1.0f+fabsf(x));}
static inline float or_read(const float *b,unsigned pos,float delay){
    if(delay<2)delay=2;
    if(delay>OR_RETURN_N-2)delay=OR_RETURN_N-2;
    float at=(float)pos-delay;
    if(at<0)at+=OR_RETURN_N;
    unsigned i=(unsigned)at;
    float f=at-(float)i;
    return b[i]*(1-f)+b[(i+1)&(OR_RETURN_N-1)]*f;
}
static inline void or_return_tick(oracle_return_state_t *s,const oracle_return_cfg_t *c,
        float in_l,float in_r,float bpm,float *out_l,float *out_r){
    const float sr=44100.0f;
    const float beats[8]={.125f,.25f,.333333f,.5f,.75f,1,1.333333f,2};
    int div=(int)(c->time*7.999f);if(div<0)div=0;if(div>7)div=7;
    float delay=fminf(OR_RETURN_N-1024,fmaxf(32,sr*60.0f/fmaxf(40,bpm)*beats[div]));
    float grain=128.0f+c->grain*c->grain*10000.0f;
    float phase=s->phase;
    float p2=phase+.5f;if(p2>=1)p2-=1;
    float w1=4.0f*phase*(1.0f-phase),w2=1-w1;
    /* Octaves and perfect fifths only. */
    const float ratios[5]={.5f,.6666667f,1,1.5f,2};
    int pi=(int)(c->pitch*4.999f);if(pi<0)pi=0;if(pi>4)pi=4;
    float ratio=ratios[pi];
    float a=delay+phase*grain*(1+ratio);
    float b=delay+p2*grain*(1+ratio);
    unsigned p=s->pos;
    float tl=or_read(s->l,p,delay),tr=or_read(s->r,p,delay*(.75f+.2f*c->scatter));
    float gl=or_read(s->l,p,a)*w1+or_read(s->l,p,b)*w2;
    float gr=or_read(s->r,p,a)*w1+or_read(s->r,p,b)*w2;
    float l,r;
    switch(c->mode){
      case 1: /* Reverse cloud */
        l=gl;r=gr;break;
      case 2: { /* Short tuned comb resonances */
        float hz=55.0f*ratios[pi]*4;
        float d=sr/hz;
        l=.65f*or_read(s->l,p,d)+.35f*or_read(s->r,p,d*1.33484f);
        r=.65f*or_read(s->r,p,d)+.35f*or_read(s->l,p,d*1.33484f);
        break;
      }
      case 3: /* Stereo orbit taps */
        l=.55f*tl+.3f*or_read(s->r,p,delay*.618f)+.15f*gl;
        r=.55f*tr+.3f*or_read(s->l,p,delay*.809f)+.15f*gr;break;
      default: /* Clock echo with pitched reverse grains */
        l=(1-c->scatter)*tl+c->scatter*gl;
        r=(1-c->scatter)*tr+c->scatter*gr;break;
    }
    float coef=.015f+.90f*c->tone;
    s->lp_l+=coef*(l-s->lp_l);s->lp_r+=coef*(r-s->lp_r);
    l=s->lp_l;r=s->lp_r;
    float cross=c->width*.75f,fb=c->feedback*.88f;
    s->l[p]=or_clip(in_l+fb*((1-cross)*l+cross*r));
    s->r[p]=or_clip(in_r+fb*((1-cross)*r+cross*l));
    s->pos=(p+1)&(OR_RETURN_N-1);
    s->phase+=1/grain;if(s->phase>=1)s->phase-=1;
    *out_l=l*c->level;*out_r=r*c->level;
}

typedef struct {
    float l[OR_RETURN_N],r[OR_RETURN_N],low_l,low_r,high_l,high_r,smoothed;
    unsigned pos;
} oracle_grey_state_t;
typedef struct {float amount,time,feedback;} oracle_grey_cfg_t;
/* A performable master transition with a band-limited, repeating tail. */
static inline void or_grey_tick(oracle_grey_state_t *s,const oracle_grey_cfg_t *c,
        float bpm,float *left,float *right){
    float l=*left,r=*right;
    s->smoothed+=.002f*(c->amount-s->smoothed);
    float a=s->smoothed;
    float delay=fminf(OR_RETURN_N-2,44100.0f*60/fmaxf(40,bpm)*(.25f+.75f*c->time));
    unsigned p=s->pos;
    float dl=or_read(s->l,p,delay),dr=or_read(s->r,p,delay);
    s->low_l+=.13f*(l-s->low_l);s->low_r+=.13f*(r-s->low_r);
    s->high_l+=.008f*(s->low_l-s->high_l);s->high_r+=.008f*(s->low_r-s->high_r);
    float bl=s->low_l-s->high_l,br=s->low_r-s->high_r;
    s->l[p]=or_clip(bl+dr*c->feedback*.86f);
    s->r[p]=or_clip(br+dl*c->feedback*.86f);
    s->pos=(p+1)&(OR_RETURN_N-1);
    *left=(1-a)*l+a*(bl*.4f+dl*.8f);
    *right=(1-a)*r+a*(br*.4f+dr*.8f);
}
#endif
