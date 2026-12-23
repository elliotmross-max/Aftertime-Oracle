/* Stereo mastering chain. Parameters are normalized for the host ABI. */
#define MK_BANDS 8
#define MK_KEYS (MK_BANDS*4+14)
typedef struct {float b0,b1,b2,a1,a2,z1[2],z2[2];} mk_biquad_t;
typedef struct {
    float p[MK_KEYS], applied[MK_KEYS],extra[4];
    mk_biquad_t eq[MK_BANDS];
    float env,side_lp[2],comp_gain,lim_gain,peak[4],hold[4];
    unsigned hold_frames[4];
    atomic_int meter[6];
    int ready;
} mastering_t;
static float mk_db(float db){return powf(10.0f,db/20.0f);}
static float mk_freq(float x){return 20.0f*powf(1000.0f,clamp01(x));}
static void mastering_defaults(mastering_t *m){
    memset(m,0,sizeof(*m));
    for(int i=0;i<6;i++)atomic_init(&m->meter[i],0);
    const float hz[8]={30,80,250,650,1600,3500,9000,16000};
    for(int b=0;b<8;b++){
      m->p[b*4]=0; /* band bypass */
      m->p[b*4+1]=logf(hz[b]/20.0f)/logf(1000.0f);
      m->p[b*4+2]=.5f; m->p[b*4+3]=.4f;
    }
    /* EQ on, compressor off, threshold, ratio, attack, release, makeup,
       mix, sidechain HP, knee, saturation, limiter on, ceiling, release. */
    float defaults[14]={1,0,.6f,.35f,.35f,.35f,.5f,1,.15f,.4f,0,1,.95f,.35f};
    memcpy(m->p+32,defaults,sizeof(defaults));m->extra[3]=.5f;m->comp_gain=m->lim_gain=1;
}
static void mk_coeff(mk_biquad_t *q,int type,float hz,float gain,float quality){
    float w=6.283185307f*fminf(19000,fmaxf(20,hz))/44100.0f;
    float c=cosf(w),s=sinf(w),a=powf(10,gain/40),alpha=s/(2*quality);
    float b0,b1,b2,a0,a1,a2;
    if(type==1||type==2){ /* low/high shelf */
      float t=2*sqrtf(a)*alpha;
      if(type==1){b0=a*((a+1)-(a-1)*c+t);b1=2*a*((a-1)-(a+1)*c);b2=a*((a+1)-(a-1)*c-t);
        a0=(a+1)+(a-1)*c+t;a1=-2*((a-1)+(a+1)*c);a2=(a+1)+(a-1)*c-t;}
      else {b0=a*((a+1)+(a-1)*c+t);b1=-2*a*((a-1)+(a+1)*c);b2=a*((a+1)+(a-1)*c-t);
        a0=(a+1)-(a-1)*c+t;a1=2*((a-1)-(a+1)*c);a2=(a+1)-(a-1)*c-t;}
    }else if(type==3||type==4){ /* high/low pass */
      b0=(1+(type==3?c:-c))*.5f;b1=(type==3?-2:2)*b0;b2=b0;
      a0=1+alpha;a1=-2*c;a2=1-alpha;
    }else{
      b0=1+alpha*a;b1=-2*c;b2=1-alpha*a;
      a0=1+alpha/a;a1=-2*c;a2=1-alpha/a;
    }
    q->b0=b0/a0;q->b1=b1/a0;q->b2=b2/a0;q->a1=a1/a0;q->a2=a2/a0;
}
static float mk_filter(mk_biquad_t *q,int ch,float x){
    float y=q->b0*x+q->z1[ch];
    q->z1[ch]=q->b1*x-q->a1*y+q->z2[ch];
    q->z2[ch]=q->b2*x-q->a2*y;return y;
}
static void mastering_process(mastering_t *m,float *mix,int frames){
    if(!m->ready||memcmp(m->p,m->applied,sizeof(m->p))){
      for(int b=0;b<8;b++){
        int type=(int)roundf(m->p[b*4]*5)-1;
        mk_coeff(&m->eq[b],type,mk_freq(m->p[b*4+1]),(m->p[b*4+2]-.5f)*24,
            .25f+powf(m->p[b*4+3],2)*11.75f);
      }
      memcpy(m->applied,m->p,sizeof(m->p));m->ready=1;
    }
    const float *p=m->p+32;
    float threshold=-48+48*p[2],ratio=1+19*p[3],knee=12*p[9];
    float attack=.0005f+.0995f*p[4]*p[4],release=.02f+1.48f*p[5]*p[5];
    float ac=1-expf(-1/(44100*attack)),rc=1-expf(-1/(44100*release));
    float makeup=mk_db((p[6]-.5f)*24),hp=20+380*p[8],hc=1-expf(-6.2831853f*hp/44100);
    float ceiling=mk_db(-12+12*p[12]),lr=1-expf(-1/(44100*(.01f+.49f*p[13]*p[13])));
    float circuit=floorf(clamp01(m->extra[0])*3.999f),domain=floorf(clamp01(m->extra[1])*2.999f);
    /* Circuit-inspired responses: clean VCA, soft tube, fast FET, slow opto. */
    if(circuit==1){ac*=.65f;rc*=.8f;}
    if(circuit==2){ac=fminf(1,ac*3);rc=fminf(1,rc*1.5f);}
    if(circuit==3){ac*=.35f;rc*=.4f;}
    float sat=1+4*p[10],peaks[4]={0};
    for(int i=0;i<frames;i++){
      float x[2]={mix[2*i]/32768,mix[2*i+1]/32768};
      peaks[0]=fmaxf(peaks[0],fmaxf(fabsf(x[0]),fabsf(x[1])));
      if(p[0]>.5f)for(int b=0;b<8;b++)if(m->p[b*4]>.125f)
        for(int ch=0;ch<2;ch++)x[ch]=mk_filter(&m->eq[b],ch,x[ch]);
      if(p[1]>.5f){
        float mid=(x[0]+x[1])*.5f,side=(x[0]-x[1])*.5f;
        float det[2]={domain?mid:x[0],domain?side:x[1]},detector=0;
        for(int ch=0;ch<2;ch++){
          m->side_lp[ch]+=hc*(det[ch]-m->side_lp[ch]);
          float d=fabsf(det[ch]-m->side_lp[ch]);
          if(!domain||(domain==1&&ch==0)||(domain==2&&ch==1))detector=fmaxf(detector,d);
        }
        m->env+=(detector-m->env)*(detector>m->env?ac:rc);
        float over=20*log10f(fmaxf(m->env,1e-8f))-threshold,red=0;
        if(knee>0&&over> -knee*.5f&&over<knee*.5f)
          red=(1-1/ratio)*(over+knee*.5f)*(over+knee*.5f)/(2*knee);
        else if(over>=knee*.5f)red=(1-1/ratio)*over;
        m->comp_gain=mk_db(-red);
        float gain=(1-p[7])+p[7]*m->comp_gain*makeup;
        if(!domain){x[0]*=gain;x[1]*=gain;}
        else {if(domain==1)mid*=gain;else side*=gain;x[0]=mid+side;x[1]=mid-side;}
        if(circuit==1||circuit==2){
          float drive=circuit==1?1.15f:1.08f;
          for(int ch=0;ch<2;ch++)x[ch]=tanhf(x[ch]*drive)/drive;
        }
      }else m->comp_gain=1;
      if(m->extra[2]!=.5f){
        float mid=(x[0]+x[1])*.5f,side=(x[0]-x[1])*.5f*mk_db((m->extra[2]-.5f)*12);
        x[0]=mid+side;x[1]=mid-side;
      }
      if(p[10]>.001f)for(int ch=0;ch<2;ch++)x[ch]=(1-p[10])*x[ch]+p[10]*tanhf(x[ch]*sat)/tanhf(sat);
      float trim=mk_db((m->extra[3]-.5f)*12);x[0]*=trim;x[1]*=trim;
      float pre=fmaxf(fabsf(x[0]),fabsf(x[1]));peaks[1]=fmaxf(peaks[1],pre);
      if(p[11]>.5f){
        float need=pre>ceiling?ceiling/pre:1;
        m->lim_gain=fminf(need,m->lim_gain+lr*(1-m->lim_gain));
      }else m->lim_gain=1;
      for(int ch=0;ch<2;ch++){
        x[ch]*=m->lim_gain;mix[2*i+ch]=x[ch]*32768;
      }
      peaks[2]=fmaxf(peaks[2],fmaxf(fabsf(x[0]),fabsf(x[1])));
      peaks[3]=fmaxf(peaks[3],fmaxf(1-m->comp_gain,1-m->lim_gain));
    }
    for(int j=0;j<4;j++){
      if(peaks[j]>=m->hold[j]){m->hold[j]=peaks[j];m->hold_frames[j]=33075;}
      else if(m->hold_frames[j]>(unsigned)frames)m->hold_frames[j]-=(unsigned)frames;
      else {m->hold_frames[j]=0;m->hold[j]=fmaxf(peaks[j],m->hold[j]*.997f);}
      atomic_store(&m->meter[j],(int)(fminf(4,m->hold[j])*1000));
    }
    atomic_store(&m->meter[4],(int)(-20*log10f(fmaxf(1e-6f,m->comp_gain))*100));
    atomic_store(&m->meter[5],(int)(-20*log10f(fmaxf(1e-6f,m->lim_gain))*100));
}
