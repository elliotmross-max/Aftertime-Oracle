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
  for(int i=0;i<=100;i++){
    float v=i/100.0f,q=morph_tune(v),f=morph_fm_ratio(v);
    float st=(q-.5f)*24.0f, fm=12.0f*log2f(.25f+7.75f*f);
    assert(fabsf(st-roundf(st))<.001f);
    assert(((int)roundf(st))%7==0||((int)roundf(st))%12==0);
    assert(fabsf(fm-roundf(fm))<.001f);
    assert(((int)roundf(fm))%7==0||((int)roundf(fm))%12==0);
  }
  s->vibrato=.9f;s->noise=.9f;s->fm_ratio=.47f;s->extra[1]=.75f;s->drum_pitch[0]=.6f;
  rack_set(r,"morph_capture","1");rack_set(r,"morph_xy",".333333,0");
  assert(s->vibrato==0&&s->noise<=.08f&&s->extra[1]==1);
  assert(fabsf(s->drum_pitch[0]-morph_tune(.6f))<.001f);
  assert(!morph_factory_allowed(0,40)&&!morph_factory_allowed(0,112));
  assert(morph_factory_allowed(0,0)&&morph_factory_allowed(1,0));
  float pitch_before=s->drum_pitch[0],tune_before=s->drum_tune,cutoff_before=s->cutoff;
  rack_set(r,"morph_randomize","1");assert(r->morph_direct[0]==2&&r->morph_base[0].valid);
  for(int i=0;i<8;i++)assert(r->morph[0].slots[i].valid);
  assert(r->morph_base[0].pitch[0]==pitch_before&&r->morph_base[0].drum_tune==tune_before);
  rack_set(r,"morph_weight_0","0.5");assert(r->morph_direct[0]==2);
  assert(s->drum_pitch[0]==pitch_before&&s->drum_tune==tune_before);
  rack_set(r,"morph_weight_0","0");assert(fabsf(s->cutoff-cutoff_before)<.001f);
  /* A factory load must recall its own anchor immediately, rather than only
     filling a hidden slot and waiting for a later XY gesture. */
  rack_t *factory=rack_create("/tmp","");assert(factory);
  rack_set(factory,"morph_factory","0,0,0");
  assert(factory->morph[0].slots[0].valid);
  assert(factory->morph[0].x==0.0f&&factory->morph[0].y==0.0f);
  assert(fabsf(factory->track[0]->cutoff-factory->morph[0].slots[0].cutoff)<.001f);
  char factory_status[100];rack_get(factory,"morph_status",factory_status,sizeof(factory_status));
  assert(atoi(factory_status)==1);
  rack_destroy(factory);
  rack_set(r,"morph_xy","0,0");
  rack_set(r,"morph_weight_0",".25");rack_set(r,"morph_weight_7",".75");
  assert(r->morph_direct[0]&&fabsf(r->morph_mix[0][7]-.75f)<.001f);
  project_capture(r);assert(r->project->version==29&&r->project->morph_base[0].valid);
  memset(r->morph_mix,0,sizeof(r->morph_mix));memset(r->morph_direct,0,sizeof(r->morph_direct));
  project_apply(r);assert(r->morph_direct[0]==1&&fabsf(r->morph_mix[0][7]-.75f)<.001f);
  r->project->version=10;r->project->size=offsetof(project_t,morph_mix);
  r->project->checksum=project_checksum(r->project);project_apply(r);
  assert(!r->morph_direct[0]&&r->morph[0].slots[7].valid);
  s=r->track[0];float cutoff=s->cutoff;
  rack_set(r,"browser_request","1");assert(r->browser_request==1);
  rack_set(r,"preview_key","0,1,64,0.8");
  assert(r->preview_left>0&&r->preview->voices[0].active&&r->preview->voices[0].note==64);
  assert(s->cutoff==cutoff);
  rack_set(r,"preview_key_off","64");assert(r->preview->voices[0].released);
  rack_set(r,"preview_stop","1");assert(r->preview_left==0);
  assert(s->seq_on[2]&&s->seq_mask[2]&&s->drum_lock_mask[2]);
  char status[100];rack_get(r,"morph_status",status,sizeof(status));assert(atoi(status)==255);
  project_capture(r);memset(r->morph,0,sizeof(r->morph));project_apply(r);
  assert(r->morph[0].slots[0].valid&&r->morph[0].slots[7].valid);
  rack_set(r,"kit_preset","0");assert(r->kit_preset[0]==0);
  s=r->track[0];int loaded_model=s->drum_model[1];
  rack_set(r,"preview_key","1,1,1,0.8");
  assert(r->preview_left>0&&r->preview->drums[1].active);
  assert(r->kit_preset[0]==0&&s->drum_model[1]==loaded_model);
  rack_set(r,"preview_stop","1");assert(r->kit_preset[0]==0);
  s=r->track[0];s->seq_mask[2]=1;s->drum_lock_mask[2]=1;
  rack_set(r,"clear_automation","0");assert(s->seq_on[2]&&s->seq_mask[2]==0&&s->drum_lock_mask[2]==1);
  rack_set(r,"clear_automation","1");assert(s->seq_on[2]&&s->drum_lock_mask[2]==0);
  rack_destroy(r);puts("Morph anchors, interpolation, persistence and automation clearing passed");
}
