#include <assert.h>
#include <math.h>
#include <stdio.h>
#include "aftertime_oracle_dsp.c"
int main(void){
  mastering_t m;mastering_defaults(&m);
  float a[256];for(int i=0;i<256;i++)a[i]=50000*sinf(i*.12f);
  mastering_process(&m,a,128);
  for(int i=0;i<256;i++)assert(fabsf(a[i])<=32768*mk_db(-.6f)+2);
  assert(atomic_load(&m.meter[1])>1000&&atomic_load(&m.meter[5])>0);
  m.p[32+11]=0;m.p[32+1]=1;m.p[32+2]=.3f;m.p[32+3]=.6f;
  for(int block=0;block<300;block++){
    for(int i=0;i<256;i++)a[i]=12000*sinf(i*.12f);
    mastering_process(&m,a,128);
  }
  assert(atomic_load(&m.meter[4])>100);
  rack_t *r=rack_create("/tmp/aftertime-master-test","");assert(r);
  assert(r->master[0]==0&&r->master[8]==0); /* expensive wet buses begin bypassed */
  for(int t=0;t<4;t++)for(int s=0;s<16;s++)assert(!r->track[t]->seq_on[s]&&!r->track[t]->drum_pattern[s]);
  rack_set(r,"mixer_pan_0",".25");rack_set(r,"mixer_solo_0","1");
  rack_set(r,"mixer_output_0","2");rack_set(r,"mastering_param_44",".9");
  rack_set(r,"insert_0_0","8,1,.4,.5,0,0");
  rack_set(r,"insert_0_1","22,1,.6,.45,.7,.5");
  assert(r->inserts[0][1].type==22);
  int16_t strip_block[256];insert_state_t strip_state={0};
  for(int i=0;i<128;i++){strip_block[2*i]=(int16_t)(18000*sinf(i*.13f));strip_block[2*i+1]=(int16_t)(16000*sinf(i*.13f+.2f));}
  render_insert(&r->inserts[0][1],&r->beat_repeat[0][1],&strip_state,strip_block,128,0,120,0);
  for(int i=0;i<256;i++)assert(strip_block[i]>=-32768&&strip_block[i]<=32767);
  assert(strip_state.env>0.0f);
  assert(r->mixer_pan[0]==.25f&&r->mixer_solo[0]&&r->mixer_output[0]==2);
  int16_t input[256],out[256];for(int i=0;i<256;i++)input[i]=(int16_t)(10000*sin(i*.1));
  rack_set(r,"loop_mode_0","1");rack_render_input(r,out,128,input,0);
  rack_set(r,"loop_source_0","0");rack_set(r,"loop_record_0","1");
  rack_render_input(r,out,128,input,0);rack_set(r,"loop_record_0","0");
  assert(r->loops[0].frames==128&&r->loops[0].playing);
  rack_set(r,"seq_running","1");r->record_armed=1;
  rack_set(r,"insert_0_0","12,1,.4,.5,.2,.1");
  assert(r->insert_mask[0][r->track[0]->seq_step]&1);
  rack_set(r,"clear_automation","3");assert(!r->insert_mask[0][0]);
  /* Zero-wet master paths short-circuit but preserve clean dry output and
     clear stale delay memory after the effect is switched off. */
  float dry[256];for(int i=0;i<256;i++)dry[i]=(float)(i-128)*31.0f;
  float copy[256];memcpy(copy,dry,sizeof(dry));float fm[20]={0};fm[16]=.95f;fm[17]=.1f;fm[18]=0;fm[19]=0;
  master_mod_runtime_t filter_runtime={0};filter_runtime.filter[0].ic1[0]=1;filter_runtime.filter[1].ic2[1]=1;
  master_filter_process(&filter_runtime,dry,128,fm);
  assert(!memcmp(copy,dry,sizeof(dry))&&filter_runtime.filter[0].ic1[0]==0&&filter_runtime.filter[1].ic2[1]==0);
  perf_audio_t perf={0};perf_event_t no_pad={.preset=-1};float perf_mix[256];
  for(int i=0;i<256;i++)perf_mix[i]=(float)(i-80)*13.0f;
  memcpy(copy,perf_mix,sizeof(copy));perf_audio_process(&perf,perf_mix,128,no_pad,120);
  assert(!memcmp(copy,perf_mix,sizeof(copy))&&perf.pos==128&&perf.ring[0][0]==copy[0]/32768.0f);
  r->master_echo_active=1;r->delay_l[0]=1;r->delay_r[1]=1;r->tone_l=r->tone_r=1;
  rack_set(r,"master_echo","0");rack_set(r,"master_space","0");
  rack_render_input(r,out,128,input,1);
  assert(!r->master_echo_active&&r->delay_l[0]==0&&r->delay_r[1]==0&&r->tone_l==0&&r->tone_r==0);
  rack_set(r,"perf_visual","2,.5,.5,.5,.5,.5,.5,.5,.5");
  assert(r->perf_manual[1].preset==2);
  rack_set(r,"perf_visual","-1");
  project_capture(r);r->mixer_pan[0]=.5f;project_apply(r);
  assert(r->mixer_pan[0]==.25f&&r->mixer_solo[0]&&r->mixer_output[0]==2);
  char *json=malloc(200000);assert(json);int n=rack_get(r,"state",json,200000);assert(n>0);
  FILE *f=fopen("/tmp/aftertime-state-test.json","w");assert(f);fputs(json,f);fclose(f);free(json);
  rack_destroy(r);puts("Mastering, routing, input loops, insert locks and project roundtrip passed");return 0;
}
