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
   fingerprints[e][role]=hash;
   printf("engine=%d role=%d peak=%.3f rms=%.3f diff_ratio=%.3f\n",e,role,peak,rms,rough/energy);
   if(e==9)assert(peak<.98); /* physical resonator engine leaves bus headroom */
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
 /* The closed hat should remain present beside the kick in the first 21 ms,
    without requiring full scale or a broadband-noise boost. */
 assert(bank_energy[8]>bank_energy[0]*.005);
 for(int a=0;a<16;a++)for(int b=a+1;b<16;b++){
   double dot=0;for(int i=0;i<1024;i++)dot+=first_bank[a][i]*first_bank[b][i];
   double correlation=dot/sqrt(bank_energy[a]*bank_energy[b]);
   assert(correlation<.9999);
 }
 /* Every rack pad gets its own low-cost filter. A low-cutoff LP must remove
    a bright sample, while the matching HP preserves it; defaults remain open. */
 float tone[4096];for(int i=0;i<4096;i++)tone[i]=.24f*sinf(MOVEFORGE_TWO_PI*440.0f*i/48000.0f)+.24f*sinf(MOVEFORGE_TWO_PI*8000.0f*i/48000.0f);
 aftertime_state_t *lp=malloc(sizeof(*lp)),*hp=malloc(sizeof(*hp));assert(lp&&hp);
 memcpy(lp,base,sizeof(*lp));memcpy(hp,base,sizeof(*hp));
 aftertime_state_t *filters[2]={lp,hp};double filter_energy[2]={0};
 for(int m=0;m<2;m++){
   aftertime_state_t *s=filters[m];memset(s->drums,0,sizeof(s->drums));
   for(int i=0;i<DRUM_PADS;i++){s->sample_data[i]=NULL;s->sample_length[i]=0;}
   s->sample_data[0]=tone;s->sample_length[0]=4096;
   s->drum_fx[0]=s->drum_fx[1]=.5f;s->drum_fx[2]=s->drum_fx[3]=0;s->drum_fx[4]=.48f;s->drum_send=0;
   s->pad_filter[0][0]=.25f;s->pad_filter[0][1]=.08f;s->pad_filter[0][2]=m?2.0f/7.0f:0.0f;
   trigger_drum(s,0,.9f);int16_t block[128];
   for(int b=0;b<64;b++){core_render_block(s,block,64);for(int i=0;i<64;i++){double x=block[i*2]/32768.0;assert(isfinite(x));filter_energy[m]+=x*x;}}
 }
 assert(filter_energy[0]>0&&filter_energy[1]>filter_energy[0]*1.8);
 free(lp);free(hp);
 /* All eight filter responses stay finite at cutoff/resonance extremes. */
 double mode_energy[8]={0};
 for(int mode=0;mode<8;mode++)for(int setting=0;setting<5;setting++){
   oracle_filter8_state_t state={0};float cutoff=(float)setting/4.0f,resonance=setting==4?1.0f:(float)setting/5.0f;
   for(int i=0;i<4096;i++){
     float x=.32f*sinf(MOVEFORGE_TWO_PI*220.0f*i/SAMPLE_RATE)+.21f*sinf(MOVEFORGE_TWO_PI*3900.0f*i/SAMPLE_RATE);
     float y=oracle_filter8_run(&state,x,cutoff,resonance,mode,0);
     assert(isfinite(y)&&fabsf(y)<8.0f);mode_energy[mode]+=(double)y*y;
   }
 }
 for(int mode=0;mode<8;mode++){assert(isfinite(mode_energy[mode])&&mode_energy[mode]>.0001);printf("filter-mode=%d energy=%.5f\n",mode,mode_energy[mode]);}
 double min_mode_energy=mode_energy[0],max_mode_energy=mode_energy[0];
 for(int a=0;a<8;a++)for(int b=a+1;b<8;b++)assert(fabs(mode_energy[a]-mode_energy[b])>.01);
 for(int mode=1;mode<8;mode++){min_mode_energy=fmin(min_mode_energy,mode_energy[mode]);max_mode_energy=fmax(max_mode_energy,mode_energy[mode]);}
 assert(max_mode_energy-min_mode_energy>500.0);
 for(int mode=0;mode<8;mode++){
   char value[32],readback[32];snprintf(value,sizeof(value),"%.6f",(double)mode/7.0);
   core_set_param(base,"synth_filter_mode",value);
   assert(core_get_param(base,"synth_filter_mode",readback,sizeof(readback))>0);
   assert((int)lrintf(strtof(readback,NULL)*7.0f)==mode);
 }
 /* Current filter state and step-lock data survive the append-only schema. */
 base->filter_mode=6;base->pad_filter[7][0]=.42f;base->pad_filter[7][1]=.61f;base->pad_filter[7][2]=6.0f/7.0f;
 base->pad_filter_lock[5][7][0]=.31f;base->pad_filter_mask[5][7]=1;
 /* Every pad exposes independent ADSR and LFO values with step locks. Sweep
    every pad/field through the same parameter path used by Move and Remote UI. */
 for(int pad=0;pad<DRUM_PADS;pad++){
   for(int field=0;field<PAD_ENV_FIELDS;field++){
     char key[64],value[32];float v=(float)((pad*3+field*5)%101)/100.0f;
     snprintf(key,sizeof(key),"padenv_%d_%d",pad,field);snprintf(value,sizeof(value),"%.3f",v);core_set_param(base,key,value);
     float expected=pad_mod_quantize(v,0,field);assert(fabsf(base->pad_env[pad][field]-expected)<.002f);
   }
   for(int field=0;field<PAD_LFO_FIELDS;field++){
     char key[64],value[32];float v=(float)((pad*7+field*11)%101)/100.0f;
     snprintf(key,sizeof(key),"padlfo_%d_%d",pad,field);snprintf(value,sizeof(value),"%.3f",v);core_set_param(base,key,value);
     float expected=pad_mod_quantize(v,1,field);assert(fabsf(base->pad_lfo[pad][field]-expected)<.002f);
   }
 }
 base->pad_env[7][0]=1;base->pad_env[7][1]=.25f;base->pad_env[7][2]=.4f;base->pad_env[7][3]=.3f;base->pad_env[7][4]=.2f;
 base->pad_env_lock[5][7][1]=.8f;base->pad_env_mask[5][7]=(1u<<1);
 base->pad_lfo[7][0]=.63f;base->pad_lfo[7][1]=.77f;base->pad_lfo[7][2]=1.0f/3.0f;base->pad_lfo[7][3]=2.0f/3.0f;
 base->pad_lfo_lock[5][7][0]=.13f;base->pad_lfo_mask[5][7]=1;
 project_capture(r);assert(r->project->version==29);
 char state_json[65536];int state_len=core_get_param(base,"state",state_json,sizeof(state_json));assert(state_len>0&&(size_t)state_len<sizeof(state_json));
 const char *env_bank=strstr(state_json,"\"pad_env_bank\":\"");assert(env_bank);env_bank+=strlen("\"pad_env_bank\":\"");
 const char *env_end=strchr(env_bank,'\"');assert(env_end&&env_end-env_bank==DRUM_PADS*PAD_ENV_FIELDS*2);
 const char *lfo_bank=strstr(state_json,"\"pad_lfo_bank\":\"");assert(lfo_bank);lfo_bank+=strlen("\"pad_lfo_bank\":\"");
 const char *lfo_end=strchr(lfo_bank,'\"');assert(lfo_end&&lfo_end-lfo_bank==DRUM_PADS*PAD_LFO_FIELDS*2);
 memset(base->pad_filter,0,sizeof(base->pad_filter));memset(base->pad_filter_lock,0,sizeof(base->pad_filter_lock));memset(base->pad_filter_mask,0,sizeof(base->pad_filter_mask));
 memset(base->pad_env,0,sizeof(base->pad_env));memset(base->pad_env_lock,0,sizeof(base->pad_env_lock));memset(base->pad_env_mask,0,sizeof(base->pad_env_mask));
 memset(base->pad_lfo,0,sizeof(base->pad_lfo));memset(base->pad_lfo_lock,0,sizeof(base->pad_lfo_lock));memset(base->pad_lfo_mask,0,sizeof(base->pad_lfo_mask));
 base->filter_mode=0;project_apply(r);assert(base->filter_mode==6);
 assert(fabsf(base->pad_filter[7][0]-.42f)<.001f&&fabsf(base->pad_filter[7][1]-.61f)<.001f&&fabsf(base->pad_filter[7][2]-6.0f/7.0f)<.001f);
 assert(fabsf(base->pad_filter_lock[5][7][0]-.31f)<.001f&&base->pad_filter_mask[5][7]==1);
 assert(base->pad_env[7][0]==1&&fabsf(base->pad_env[7][1]-.25f)<.001f&&fabsf(base->pad_env[7][2]-.4f)<.001f&&fabsf(base->pad_env[7][3]-.3f)<.001f&&fabsf(base->pad_env[7][4]-.2f)<.001f);
 assert(fabsf(base->pad_env_lock[5][7][1]-.8f)<.001f&&base->pad_env_mask[5][7]==(1u<<1));
 assert(fabsf(base->pad_lfo[7][0]-.63f)<.001f&&fabsf(base->pad_lfo[7][1]-.77f)<.001f&&fabsf(base->pad_lfo[7][2]-1.0f/3.0f)<.001f&&fabsf(base->pad_lfo[7][3]-2.0f/3.0f)<.001f);
 assert(fabsf(base->pad_lfo_lock[5][7][0]-.13f)<.001f&&base->pad_lfo_mask[5][7]==1);
 base->seq_running=1;base->drum_step=5;
 assert(fabsf(pad_setting(base,7,1,0)-.8f)<.001f&&fabsf(pad_setting(base,7,0,1)-.13f)<.001f);
 base->seq_running=0;base->drum_step=9;core_set_param(base,"padenvrecord_7_4","0.66");
 assert(fabsf(base->pad_env_lock[9][7][4]-.66f)<.001f&&(base->pad_env_mask[9][7]&(1u<<4)));
 /* The contour is bypassed by default and obeys each pad's attack, decay,
    sustain and release values when enabled. */
 base->pad_env[7][0]=0;base->pad_env[7][5]=0;base->pad_env[7][6]=0;base->pad_env[7][7]=1;drum_voice_t contour_voice={.age=.001f};assert(pad_contour(base,7,&contour_voice)==1.0f);
 base->pad_env[7][0]=1;base->pad_env[7][1]=.5f;base->pad_env[7][2]=0;base->pad_env[7][3]=.25f;base->pad_env[7][4]=.5f;
 assert(pad_contour(base,7,&contour_voice)<.02f);contour_voice.age=.20f;assert(pad_contour(base,7,&contour_voice)>.20f&&pad_contour(base,7,&contour_voice)<=.25f);
 base->pad_env[7][5]=1;base->pad_env[7][6]=0;base->pad_env[7][7]=0;contour_voice.age=.2f;contour_voice.strike_velocity=.5f;
 assert(fabsf(pad_contour(base,7,&contour_voice)-.5f)<.001f); /* amount zero bypasses ADSR but retains explicit velocity sensitivity */
 base->pad_env[7][5]=0;base->pad_env[7][7]=1;base->pad_env[7][1]=.5f;contour_voice.age=.01f;contour_voice.strike_velocity=1;
 const float linear_contour=pad_contour(base,7,&contour_voice);base->pad_env[7][6]=1.0f;
 assert(pad_contour(base,7,&contour_voice)<linear_contour*.5f); /* exponential attack contour is audibly distinct */
 /* LFO depth and destination are pad-local and produce a moving bipolar signal. */
 base->pad_lfo[7][0]=.5f;base->pad_lfo[7][1]=1;base->pad_lfo[7][2]=1.0f/3.0f;base->pad_lfo[7][3]=0;base->pad_lfo[7][4]=0;base->pad_lfo[7][6]=0;base->seq_running=0;
 drum_voice_t lfo_voice={0};float lfo_min=1,lfo_max=-1;for(int i=0;i<22050;i++){float v=pad_lfo_tick(base,&lfo_voice,7);lfo_min=fminf(lfo_min,v);lfo_max=fmaxf(lfo_max,v);}
 assert(lfo_voice.pad_lfo_target==1&&lfo_max>.9f&&lfo_min<-.9f);
 base->tempo=120;base->pad_lfo[7][0]=.5f;base->pad_lfo[7][1]=1;base->pad_lfo[7][4]=1;base->pad_lfo[7][6]=.5f;
 drum_voice_t sync_voice={.age=0,.pad_lfo_phase=MOVEFORGE_TWO_PI*.25f};float fade_start=pad_lfo_tick(base,&sync_voice,7);
 assert(fabsf(fade_start)<.001f&&fabsf(sync_voice.pad_lfo_phase-(MOVEFORGE_TWO_PI*.25f+MOVEFORGE_TWO_PI*2.0f/SAMPLE_RATE))<.00001f);
 sync_voice.age=.505f;sync_voice.pad_lfo_phase=MOVEFORGE_TWO_PI*.25f;assert(pad_lfo_tick(base,&sync_voice,7)>.99f);
 base->pad_lfo[7][5]=.25f;base->pad_lfo[7][7]=1;base->engine_mode=1;drum_voice_t reset_voice={.pad_lfo_phase=.7f};trigger_drum(base,7,.8f);
 assert(fabsf(base->drums[7].pad_lfo_phase-MOVEFORGE_TWO_PI*.25f)<.001f);
 base->pad_lfo[7][7]=0;base->drums[7].pad_lfo_phase=.7f;trigger_drum(base,7,.8f);assert(fabsf(base->drums[7].pad_lfo_phase-.7f)<.001f);
 /* A v28 project ends exactly before the new pad-modulation arrays. It must
    load without reading past that prefix and restore the safe disabled state. */
 project_t legacy28=*r->project;legacy28.version=28;legacy28.size=project_version_size(28);legacy28.checksum=project_checksum(&legacy28);
 assert(legacy28.size==offsetof(project_t,pad_env)&&legacy28.checksum==project_checksum(&legacy28));
 *r->project=legacy28;memset(base->pad_env,0,sizeof(base->pad_env));memset(base->pad_lfo,0,sizeof(base->pad_lfo));project_apply(r);
 for(int pad=0;pad<DRUM_PADS;pad++)assert(base->pad_env[pad][0]==0.0f&&fabsf(base->pad_env[pad][2]-.35f)<.001f&&base->pad_env[pad][3]==1.0f&&base->pad_env[pad][7]==1.0f&&base->pad_lfo[pad][1]==0.0f&&base->pad_lfo[pad][7]==1.0f);
 /* Version 26 used LP / HP / BP / notch. Migration preserves those four
    responses in the reordered eight-mode palette for master and pads. */
 r->project->version=26;r->project->master_filter[2]=1.0f/3.0f;r->project->filter_lock[0][0][2]=2.0f/3.0f;
 r->project->pad_filter[2][7][2]=1.0f/3.0f;r->project->pad_filter_lock[2][5][7][2]=2.0f/3.0f;
 r->project->checksum=project_checksum(r->project);project_apply(r);
 assert(fabsf(r->master_filter[2]-2.0f/7.0f)<.001f&&fabsf(r->filter_lock[0][0][2]-1.0f/7.0f)<.001f);
 assert(fabsf(r->track[2]->pad_filter[7][2]-2.0f/7.0f)<.001f&&fabsf(r->track[2]->pad_filter_lock[5][7][2]-1.0f/7.0f)<.001f);
 /* A dense 16-pad hit should keep clean headroom on both the Oracle Rack
    and louder Impact Lab kit paths; isolated-pad checks cannot catch this. */
 const unsigned dense_kits[]={1,160};
 for(size_t k=0;k<sizeof(dense_kits)/sizeof(dense_kits[0]);k++){
   rack_load_kit(r,2,dense_kits[k]);
   aftertime_state_t *s=malloc(sizeof(*s));assert(s);memcpy(s,r->track[2],sizeof(*s));
   memset(s->drums,0,sizeof(s->drums));for(int i=0;i<DRUM_PADS;i++)s->sample_data[i]=NULL;
   for(int pad=0;pad<16;pad++)trigger_drum(s,pad,.9f);
   int16_t block[128];int peak=0;unsigned near_full_scale=0;
   for(int b=0;b<120;b++){
     core_render_block(s,block,64);
     for(int i=0;i<128;i++){int magnitude=abs((int)block[i]);if(magnitude>peak)peak=magnitude;if(magnitude>=32760)near_full_scale++;}
   }
   printf("dense-kit=%u peak=%.3f full_scale=%u\n",dense_kits[k],peak/32768.0,near_full_scale);
   assert(peak<32112&&near_full_scale==0);free(s);
 }
 rack_destroy(r);puts("Drum engine and 16-event Matterworks differentiation sweep passed");
}
