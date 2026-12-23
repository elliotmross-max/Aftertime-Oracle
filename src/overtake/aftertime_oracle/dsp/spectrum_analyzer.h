#ifndef AFTERTIME_SPECTRUM_ANALYZER_H
#define AFTERTIME_SPECTRUM_ANALYZER_H
/* Stereo input, mono FFT display. Fixed storage, no allocation in the audio callback. */
#define SP_N 256
#define SP_BANDS 32
typedef struct {
    float ring[SP_N],window[SP_N],re[SP_N],im[SP_N],co[SP_N/2],si[SP_N/2],smooth[SP_BANDS];
    unsigned pos,hop;
    atomic_uchar bands[SP_BANDS],wave[64];
} spectrum_t;
static void spectrum_init(spectrum_t *s){
    for(int i=0;i<SP_N;i++)s->window[i]=.5f-.5f*cosf(6.28318530718f*i/(SP_N-1));
    for(int i=0;i<SP_N/2;i++){
        s->co[i]=cosf(6.28318530718f*i/SP_N);s->si[i]=-sinf(6.28318530718f*i/SP_N);
    }
    for(int i=0;i<SP_BANDS;i++)atomic_init(&s->bands[i],0);
    for(int i=0;i<64;i++)atomic_init(&s->wave[i],128);
}
static void spectrum_fft(spectrum_t *s){
    for(unsigned i=0,j=0;i<SP_N;i++){
        s->re[j]=s->ring[(s->pos+i)&(SP_N-1)]*s->window[i];s->im[j]=0;
        unsigned bit=SP_N>>1;
        while(bit&&(j&bit)){j^=bit;bit>>=1;}j^=bit;
    }
    for(unsigned len=2;len<=SP_N;len<<=1){
        unsigned half=len/2,stride=SP_N/len;
        for(unsigned a=0;a<SP_N;a+=len)for(unsigned j=0;j<half;j++){
            unsigned k=j*stride,b=a+j+half,c=a+j;
            float tr=s->co[k]*s->re[b]-s->si[k]*s->im[b],ti=s->si[k]*s->re[b]+s->co[k]*s->im[b];
            s->re[b]=s->re[c]-tr;s->im[b]=s->im[c]-ti;s->re[c]+=tr;s->im[c]+=ti;
        }
    }
    unsigned lo=1;
    for(int b=0;b<SP_BANDS;b++){
        unsigned hi=(unsigned)ceilf(powf(128.0f,(b+1)/(float)SP_BANDS));
        if(hi<=lo)hi=lo+1;
        if(hi>SP_N/2+1)hi=SP_N/2+1;
        float power=0;
        for(unsigned k=lo;k<hi;k++)power=fmaxf(power,s->re[k]*s->re[k]+s->im[k]*s->im[k]);
        float db=20.0f*log10f(sqrtf(power)/(SP_N*.25f)+1e-6f);
        float target=fminf(1,fmaxf(0,(db+65)/65));
        s->smooth[b]+=(target-s->smooth[b])*(target>s->smooth[b]?.65f:.12f);
        atomic_store_explicit(&s->bands[b],(unsigned char)(s->smooth[b]*255),memory_order_relaxed);
        lo=hi;
    }
    for(int i=0;i<64;i++){
        float v=s->ring[(s->pos+i*4)&(SP_N-1)];
        atomic_store_explicit(&s->wave[i],(unsigned char)fminf(255,fmaxf(0,128+v*127)),memory_order_relaxed);
    }
}
static void spectrum_feed(spectrum_t *s,const int16_t *lr,int frames){
    for(int i=0;i<frames;i++){
        s->ring[s->pos]=((float)lr[2*i]+lr[2*i+1])/65536.0f;s->pos=(s->pos+1)&(SP_N-1);
        if(++s->hop>=512){s->hop=0;spectrum_fft(s);}
    }
}
#endif
