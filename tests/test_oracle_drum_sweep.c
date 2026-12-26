#include <assert.h>
#include <math.h>
#include <stdio.h>
#include "aftertime_oracle_dsp.c"
int main(void){
 rack_t *r=rack_create("/tmp","");assert(r);
 rack_load_kit(r,2,1);aftertime_state_t *base=r->track[2];
 const int pads[]={0,1,2,3};double fingerprints[12][4],engine_peak[12]={0};
 for(int e=0;e<12;e++)for(int role=0;role<4;role++){
   aftertime_state_t *s=malloc(sizeof(*s));assert(s);memcpy(s,base,sizeof(*s));
   memset(s->drums,0,sizeof(s->drums));s->engine_mode=e+1;
   for(int i=0;i<DRUM_PADS;i++)s->sample_data[i]=NULL;
   int pad=pads[role];trigger_drum(s,pad,.9f);
   double energy=0,peak=0,rough=0,hash=0,prev=0;int16_t block[128];
   for(int b=0;b<100;b++){
     core_render_block(s,block,64);
     for(int i=0;i<128;i+=2){double x=block[i]/32768.0;
       energy+=x*x;rough+=(x-prev)*(x-prev);prev=x;
       peak=fmax(peak,fabs(x));hash+=x*(1+(b*64+i/2)%113);}
   }
   double rms=sqrt(energy/6400);assert(isfinite(rms)&&rms>.0002&&peak<=1);
   if(peak>engine_peak[e])engine_peak[e]=peak;
   if(e==9)assert(peak<.98); /* physical resonator engine leaves bus headroom */
   fingerprints[e][role]=hash;
   printf("engine=%d role=%d peak=%.3f rms=%.3f diff_ratio=%.3f\n",e,role,peak,rms,rough/energy);
   free(s);
 }
 assert(engine_peak[9]>.50); /* physical model is audible beside the other kits */
 for(int e=1;e<12;e++){int differs=0;for(int j=0;j<4;j++)differs+=fabs(fingerprints[e][j]-fingerprints[0][j])>.01;assert(differs>0);}
 /* The tenth engine is a real resonator model. Verify that its four material
    families yield finite, non-identical strikes when the noise exciter is off. */
 double material_fingerprint[4];
 for(int material=0;material<4;material++){
   aftertime_state_t *s=malloc(sizeof(*s));assert(s);memcpy(s,base,sizeof(*s));
   memset(s->drums,0,sizeof(s->drums));s->engine_mode=10;s->drum_noise=0;
   for(int i=0;i<DRUM_PADS;i++)s->sample_data[i]=NULL;
   s->drum_model[0]=material;s->drum_ext.variant[0]=0;s->drum_pitch[0]=.5f;
   s->drum_tail[0]=.5f;s->drum_color[0]=.55f;s->pad_extra[0][1]=0;s->pad_extra[0][2]=0;
   trigger_drum(s,0,.85f);double hash=0,energy=0;int16_t block[128];
   for(int b=0;b<16;b++){core_render_block(s,block,64);for(int j=0;j<64;j++){
     double x=block[j*2]/32768.0;assert(isfinite(x));energy+=x*x;hash+=x*(1+(b*64+j)%127);
   }}
   assert(energy>0.0001);material_fingerprint[material]=hash;free(s);
 }
 for(int a=0;a<4;a++)for(int b=a+1;b<4;b++)assert(fabs(material_fingerprint[a]-material_fingerprint[b])>.01);
 /* IMPACT LAB assigns separate modal recipes and collision timing to each event. */
 double object_fingerprint[16];
 for(int object=0;object<16;object++){
   aftertime_state_t *s=malloc(sizeof(*s));assert(s);memcpy(s,base,sizeof(*s));
   memset(s->drums,0,sizeof(s->drums));s->engine_mode=12;s->drum_noise=.4f;
   for(int i=0;i<DRUM_PADS;i++)s->sample_data[i]=NULL;
   s->drum_model[0]=object;s->drum_pitch[0]=.5f;s->drum_tail[0]=.5f;s->drum_color[0]=.55f;
   s->pad_extra[0][1]=.5f;s->pad_extra[0][2]=.2f;
   trigger_drum(s,0,.85f);double hash=0,energy=0;int16_t block[128];
   for(int b=0;b<48;b++){core_render_block(s,block,64);for(int j=0;j<64;j++){double x=block[j*2]/32768.0;assert(isfinite(x));energy+=x*x;hash+=x*(1+(b*64+j)%127);}}
   assert(energy>0.00001);object_fingerprint[object]=hash;free(s);
 }
 for(int a=0;a<16;a++)for(int b=a+1;b<16;b++)assert(fabs(object_fingerprint[a]-object_fingerprint[b])>.005);
 /* Factory banks should contain distinct role settings and produce distinct hits. */
 double first_bank[16][1024],bank_energy[16];
 for(int pad=0;pad<16;pad++){
   aftertime_state_t *s=malloc(sizeof(*s));assert(s);memcpy(s,base,sizeof(*s));
   memset(s->drums,0,sizeof(s->drums));
   for(int i=0;i<DRUM_PADS;i++)s->sample_data[i]=NULL;
   trigger_drum(s,pad,.9f);double energy=0;int16_t block[128];
   for(int b=0;b<16;b++){
     core_render_block(s,block,64);
     for(int j=0;j<64;j++){double x=block[j*2]/32768.0;first_bank[pad][b*64+j]=x;energy+=x*x;}
   }
   bank_energy[pad]=energy;assert(energy>.001);free(s);
 }
 for(int a=0;a<16;a++)for(int b=a+1;b<16;b++){
   double dot=0;for(int i=0;i<1024;i++)dot+=first_bank[a][i]*first_bank[b][i];
   double correlation=dot/sqrt(bank_energy[a]*bank_energy[b]);
   assert(correlation<.9999);
 }
 rack_destroy(r);puts("Drum engine and 16-event Matterworks differentiation sweep passed");
}
