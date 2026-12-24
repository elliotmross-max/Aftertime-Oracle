#include <assert.h>
#include <stdio.h>
#include <math.h>
#include "aftertime_oracle_dsp.c"
int main(void){
 printf("project v6 offset %zu, alignment %zu\n",offsetof(project_t,pad_pitches),_Alignof(project_t));
 rack_t *r=rack_create("/tmp","");assert(r);
 rack_set(r,"track_select","2");rack_set(r,"track_mode","1");
 double energies[9], hashes[9];
 for(int mode=0;mode<9;mode++){
  char n[16];snprintf(n,sizeof(n),"%d",mode);rack_set(r,"drum_engine",n);
  aftertime_state_t *s=r->track[2];assert(s->engine_mode==mode+1);
  memset(s->drums,0,sizeof(s->drums));trigger_drum(s,0,.85f);
  int16_t out[128];double energy=0,hash=0;
  for(int b=0;b<100;b++){core_render_block(s,out,64);for(int j=0;j<128;j++){energy+=(double)out[j]*out[j];hash+=(double)out[j]*(1+j%23);}}
  energies[mode]=energy;hashes[mode]=hash;assert(energy>1000);
  printf("engine %d energy %.0f hash %.0f\n",mode,energy,hash);
 }
 for(int i=0;i<9;i++)for(int j=0;j<i;j++)assert(fabs(hashes[i]-hashes[j])>100);
 aftertime_state_t *s=r->track[2];factory_kit_apply(s,3);
 assert(s->drum_model[0]/4==0&&s->drum_model[1]/4==1&&s->drum_model[2]/4==2&&s->drum_model[3]/4==3);
 int kit_modes=0;
 for(int i=0;i<16;i++){factory_kit_apply(s,i*4);assert(s->engine_mode>=1&&s->engine_mode<=10);kit_modes|=1<<s->engine_mode;}
 assert((kit_modes&(kit_modes-1))!=0);
 core_set_param(s,"padnote_3_0","12");assert(s->pad_steps[3][0]&&s->pad_pitches[3][0]==12);
 core_set_param(s,"stepcopy_3_4","1");assert(s->pad_pitches[4][0]==12);
 core_set_param(s,"drum_pitched","0,12");assert(fabsf(s->drums[0].transpose-2)<.001f);
 project_capture(r);assert(r->project->version==20&&r->project->pad_pitches[2][3][0]==12);
 assert(r->project->checksum==project_checksum(r->project));
 rack_set(r,"crossfade_enabled","1");rack_set(r,"crossfade_position","0.25");
 rack_set(r,"crossfade_side_2","2");project_capture(r);
 rack_set(r,"crossfade_enabled","0");rack_set(r,"crossfade_position","1");
 project_apply(r);assert(r->crossfade_enabled&&fabsf(r->crossfade_position-.25f)<.001f&&r->crossfade_side[2]==2);
 memset(s->pad_pitches,0,sizeof(s->pad_pitches));project_apply(r);assert(r->track[2]->pad_pitches[3][0]==12);
 rack_set(r,"track_select","0");
 core_set_param(r->track[0],"semitone_mode","1");core_set_param(r->track[0],"osc2_semitones","-3");
 project_capture(r);core_set_param(r->track[0],"semitone_mode","0");core_set_param(r->track[0],"osc2_semitones","99");
 assert(r->track[0]->osc2_semitones==24);project_apply(r);
 assert(r->track[0]->semitone_mode&&r->track[0]->osc2_semitones==-3);
 rack_set(r,"track_select","2");
 rack_set(r,"browse_begin","1");int original=r->track[2]->engine_mode;
 rack_set(r,"kit_preset","8");assert(r->browse_valid);
 rack_set(r,"sequence_undo","1");assert(r->browse_valid==2&&r->track[2]->engine_mode==original);
 rack_set(r,"sequence_redo","1");assert(r->kit_preset[2]==8);
 rack_set(r,"sequence_undo","1");assert(r->track[2]->engine_mode==original);
 rack_set(r,"generate_sound","1");assert(r->track[2]->engine_mode>=1&&r->track[2]->engine_mode<=10);
 rack_set(r,"sequence_undo","1");assert(r->track[2]->engine_mode==original);
 rack_set(r,"history_begin","1");s=r->track[2];int old=s->trig_ex[1][3][1];
 s->trig_ex[1][3][1]=17;
 rack_set(r,"history_begin","1");s->trig_ex[1][3][1]=29;
 rack_set(r,"sequence_undo","1");assert(s->trig_ex[1][3][1]==17);
 rack_set(r,"sequence_undo","1");assert(s->trig_ex[1][3][1]==old);
 rack_set(r,"sequence_redo","1");assert(s->trig_ex[1][3][1]==17);
 rack_set(r,"sequence_redo","1");assert(s->trig_ex[1][3][1]==29);
 char *json=malloc(200000);assert(json);int len=rack_get(r,"state",json,200000);assert(len>0);
 free(json);
 rack_destroy(r);puts("Distinct engines, roles, pitch, copy and project roundtrip passed");
}
