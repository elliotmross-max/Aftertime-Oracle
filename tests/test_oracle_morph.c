#include <assert.h>
#include <math.h>
#include <stdio.h>
#include "aftertime_oracle_dsp.c"
int main(void){
  rack_t *r=rack_create("/tmp","");assert(r);
  aftertime_state_t *s=r->track[0];
  s->seq_on[2]=1;s->seq_mask[2]=1;s->drum_lock_mask[2]=1;
  s->cutoff=.1f;rack_set(r,"morph_capture","0");
  s->cutoff=.9f;rack_set(r,"morph_capture","7");
  rack_set(r,"morph_xy","0,0");assert(fabsf(s->cutoff-.1f)<.001f);
  rack_set(r,"morph_xy","1,1");assert(fabsf(s->cutoff-.9f)<.001f);
  rack_set(r,"morph_xy",".5,.5");assert(fabsf(s->cutoff-.5f)<.001f);
  assert(s->seq_on[2]&&s->seq_mask[2]&&s->drum_lock_mask[2]);
  char status[100];rack_get(r,"morph_status",status,sizeof(status));assert(atoi(status)==129);
  project_capture(r);memset(r->morph,0,sizeof(r->morph));project_apply(r);
  assert(r->morph[0].slots[0].valid&&r->morph[0].slots[7].valid);
  s=r->track[0];s->seq_mask[2]=1;s->drum_lock_mask[2]=1;
  rack_set(r,"clear_automation","0");assert(s->seq_on[2]&&s->seq_mask[2]==0&&s->drum_lock_mask[2]==1);
  rack_set(r,"clear_automation","1");assert(s->seq_on[2]&&s->drum_lock_mask[2]==0);
  rack_destroy(r);puts("Morph anchors, interpolation, persistence and automation clearing passed");
}
