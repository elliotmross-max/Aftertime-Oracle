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
  for(int t=0;t<4;t++)for(int s=0;s<16;s++)assert(!r->track[t]->seq_on[s]&&!r->track[t]->drum_pattern[s]);
  rack_set(r,"mixer_pan_0",".25");rack_set(r,"mixer_solo_0","1");
  rack_set(r,"mixer_output_0","2");rack_set(r,"mastering_param_44",".9");
  rack_set(r,"insert_0_0","8,1,.4,.5,0,0");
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
  rack_set(r,"perf_visual","2,.5,.5,.5,.5,.5,.5,.5,.5");
  assert(r->perf_manual[1].preset==2);
  rack_set(r,"perf_visual","-1");
  project_capture(r);r->mixer_pan[0]=.5f;project_apply(r);
  assert(r->mixer_pan[0]==.25f&&r->mixer_solo[0]&&r->mixer_output[0]==2);
  char *json=malloc(200000);assert(json);int n=rack_get(r,"state",json,200000);assert(n>0);
  FILE *f=fopen("/tmp/aftertime-state-test.json","w");assert(f);fputs(json,f);fclose(f);free(json);
  rack_destroy(r);puts("Mastering, routing, input loops, insert locks and project roundtrip passed");return 0;
}
