#define _GNU_SOURCE
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>
#include "aftertime_oracle_dsp.c"
int main(void){
  char dir[]="/tmp/oracle-sampler-test-XXXXXX";assert(mkdtemp(dir));
  rack_t *r=rack_create("/tmp","");assert(r);
  snprintf(r->sample_dir,sizeof(r->sample_dir),"%s",dir);
  assert(r->track[0]->quant_grid==0);
  aftertime_state_t *s=r->track[0];s->seq_step=2;s->seq_samples=step_duration(s,2)/3;
  assert(record_position(s,0)==2&&s->trig[0][2][2]>20);
  core_set_param(s,"quant_grid","3");assert(record_position(s,0)==2&&s->trig[0][2][2]==0);
  core_set_param(s,"quant_grid","0");
  /* Swing timing is lane-local: the drum phase must use drum_step, not seq_step. */
  s->groove=.4f;s->seq_step=0;s->drum_step=1;s->seq_samples=step_duration(s,1)/4;
  assert(record_position(s,1)==1&&s->trig[1][1][2]>=24&&s->trig[1][1][2]<=26);
  s->groove=0;s->seq_step=0;s->drum_step=0;s->seq_samples=0;
  r->samples[0]=calloc(44100,sizeof(float));assert(r->samples[0]);
  r->sample_lengths[0]=44100;strcpy(r->sample_names[0],"test.wav");
  rack_set(r,"sample_slice_load","2,test.wav,0,~AAgA");
  int16_t out[256];
  for(int i=0;i<200&&r->sample_status!=2;i++){
    rack_render_input(r,out,128,NULL,0);
    struct timespec t={0,1000000};nanosleep(&t,NULL);
  }
  assert(r->sample_status==2&&r->sample_map[2][0]==0&&r->sample_map[2][1]==0);
  assert(r->track[2]->sample_length[0]>21000&&r->track[2]->sample_length[1]>21000);
  project_capture(r);bind_sample(r,2,1,-1);project_apply(r);
  assert(r->sample_ranges[2][1][0]>4900&&r->track[2]->sample_data[1]>r->samples[0]);
  rack_set(r,"resample_start","2,3,7");assert(atomic_load(&r->resample_active));
  rack_render_input(r,out,128,NULL,0);assert(!atomic_load(&r->resample_active)&&r->sample_status==-1);
  rack_set(r,"resample_start","2,3,4");assert(r->resample_source==4&&atomic_load(&r->resample_active));
  for(int i=0;i<8;i++)rack_render_input(r,out,128,NULL,0);
  rack_set(r,"resample_stop","1");
  for(int i=0;i<300&&r->sample_status!=2;i++){
    rack_render_input(r,out,128,NULL,0);
    struct timespec t={0,1000000};nanosleep(&t,NULL);
  }
  assert(r->sample_status==2&&r->sample_map[2][3]>=0);
  int slot=r->sample_map[2][3];char file[640];snprintf(file,sizeof(file),"%s/%s",dir,r->sample_names[slot]);
  assert(r->sample_lengths[slot]>=128);
  r->loops[1].data=calloc(256,sizeof(int16_t));assert(r->loops[1].data);
  r->loops[1].frames=128;for(int i=0;i<128;i++){r->loops[1].data[2*i]=12000;r->loops[1].data[2*i+1]=8000;}
  rack_set(r,"resample_start","2,4,9");assert(atomic_load(&r->resample_active));
  rack_render_input(r,out,128,NULL,0);
  for(int i=0;i<300&&r->sample_status!=2;i++){
    rack_render_input(r,out,128,NULL,0);
    struct timespec t={0,1000000};nanosleep(&t,NULL);
  }
  assert(r->sample_status==2&&r->sample_map[2][4]>=0);
  slot=r->sample_map[2][4];assert(r->sample_lengths[slot]>=126&&r->sample_lengths[slot]<=128);
  assert(r->samples[slot][0]>.28f&&r->samples[slot][0]<.33f);
  rack_destroy(r);unlink(file);rmdir(dir);
  puts("Sampler slices, free timing, project ranges and resampling passed");
}
