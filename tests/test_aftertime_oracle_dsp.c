#include <assert.h>
#include <stdio.h>
#include <math.h>
#include "aftertime_oracle_dsp.c"
int main(void){
 printf("project v6 offset %zu, alignment %zu\n",offsetof(project_t,pad_pitches),_Alignof(project_t));
 rack_t *r=rack_create("/tmp","");assert(r);
 /* Schwung's snapshot worker requires stable state storage for the lifetime
    of the instance; the rack serializer reads fixed fields/arrays only. */
 char snapshot_cap[8];
 assert(core_get_param(r->track[0],"remote_snapshot_rt_safe",snapshot_cap,sizeof(snapshot_cap))==1);
 assert(!strcmp(snapshot_cap,"1"));
 assert(rack_get(r,"remote_snapshot_rt_safe",snapshot_cap,sizeof(snapshot_cap))==1);
 assert(!strcmp(snapshot_cap,"1"));
 char snapshot_state[65536];
 int snapshot_len=rack_get(r,"state",snapshot_state,sizeof(snapshot_state));
 assert(snapshot_len>0&&snapshot_len<(int)sizeof(snapshot_state));
 assert(snapshot_state[snapshot_len-1]=='}');
 rack_set(r,"ui_page","49");rack_set(r,"ui_focus","6");
 char ui_focus_text[16];
 assert(rack_get(r,"ui_page",ui_focus_text,sizeof(ui_focus_text))==2&&!strcmp(ui_focus_text,"49"));
 assert(rack_get(r,"ui_focus",ui_focus_text,sizeof(ui_focus_text))==1&&!strcmp(ui_focus_text,"6"));
 snapshot_len=rack_get(r,"state",snapshot_state,sizeof(snapshot_state));
 assert(snapshot_len>0&&strstr(snapshot_state,"\"ui_page\":\"49\",\"ui_focus\":\"6\""));
 rack_set(r,"ui_focus","99");
 assert(rack_get(r,"ui_focus",ui_focus_text,sizeof(ui_focus_text))==1&&!strcmp(ui_focus_text,"7"));
 rack_set(r,"ui_page","0");rack_set(r,"ui_focus","0");
 /* Sequencer LED telemetry must report actual fired notes and drum pads,
    rather than guessing from the moving step pointer. */
 rack_set(r,"track_select","0");rack_set(r,"track_mode","0");
 aftertime_state_t *led_synth=r->track[0];int16_t led_audio[128];char led_state[32768];
 core_set_param(led_synth,"seq_notes_0_0","60");core_set_param(led_synth,"seq_count_0","1");core_set_param(led_synth,"seq_on_0","1");
 core_set_param(led_synth,"seq_running","1");core_render_block(led_synth,led_audio,64);
 assert(core_get_param(led_synth,"state",led_state,sizeof(led_state))>0);
 char *note_hits=strstr(led_state,"\"seq_note_hits\":\"");assert(note_hits&&strlen(note_hits)>32);
 note_hits+=strlen("\"seq_note_hits\":\"");assert(note_hits[15]=='1'); /* MIDI 60 -> packed note LED bit */
 char led_poll[160];assert(rack_get(r,"rui_poll",led_poll,sizeof(led_poll))>0);
 assert(strstr(led_poll,":00000000000000010000000000000000:0000000000000000000000"));
 rack_set(r,"track_select","2");rack_set(r,"track_mode","1");
 aftertime_state_t *led_drums=r->track[2];core_set_param(led_drums,"drum_focus","5");core_set_param(led_drums,"padstep_0_5","1");core_set_param(led_drums,"padnote_0_5","7");
 core_set_param(led_drums,"seq_running","1");core_render_block(led_drums,led_audio,64);
 assert(core_get_param(led_drums,"state",led_state,sizeof(led_state))>0);
 char *pad_hits=strstr(led_state,"\"seq_pad_hits\":\"");assert(pad_hits&&strlen(pad_hits)>22);
 pad_hits+=strlen("\"seq_pad_hits\":\"");assert(pad_hits[1]=='2'); /* pad 5 -> packed drum LED bit */
 char *pitch_hits=strstr(led_state,"\"seq_pitch_hits\":\"");assert(pitch_hits&&strlen(pitch_hits)>19);
 pitch_hits+=strlen("\"seq_pitch_hits\":\"");assert(pitch_hits[10]=='8'); /* pitch +7 -> packed 16 Pitches LED bit */
 assert(rack_get(r,"rui_poll",led_poll,sizeof(led_poll))>0);
 assert(strstr(led_poll,":00000000000000000000000000000000:0200000000000000000000:00000000008"));
 core_set_param(led_drums,"seq_running","0");
 rack_set(r,"track_select","0");rack_set(r,"track_mode","0");
 rack_set(r,"synth_preset","404");
 aftertime_state_t *organ=r->track[0];
 assert(r->synth_preset[0]==FACTORY_PIPE_ORGAN_START&&organ->pipe_organ);
 assert(organ->spectral.bins[0][0]>organ->spectral.bins[0][1]);
 note_on(organ,60,1,0);note_on(organ,61,1,0);
 assert(fabsf(organ->voices[0].pan_l-organ->voices[0].pan_r)<.01f);
 assert(fabsf(organ->voices[1].pan_l-organ->voices[1].pan_r)<.01f);
 rack_set(r,"synth_preset","405");
 memset(organ->voices,0,sizeof(organ->voices));
 note_on(organ,60,1,0);note_on(organ,61,1,0);
 assert(r->synth_preset[0]==FACTORY_PIPE_ORGAN_START+1&&organ->pipe_organ);
 assert(organ->voices[0].pan_l>organ->voices[0].pan_r*10);
 assert(organ->voices[1].pan_r>organ->voices[1].pan_l*10);
 rack_set(r,"synth_preset","406");
 memset(organ->voices,0,sizeof(organ->voices));note_on(organ,60,1,0);
 assert(r->synth_preset[0]==FACTORY_PIPE_ORGAN_START+2&&organ->pipe_organ);
 assert(fabsf(organ->voices[0].pan_l-organ->voices[0].pan_r)<.01f);
 rack_set(r,"synth_preset","411");
 assert(r->synth_preset[0]==FACTORY_UNDERWATER_PIPE_INDEX);
 assert(r->inserts[0][0].type==23&&r->inserts[0][0].mix>.5f);
 char model_index[16];snprintf(model_index,sizeof(model_index),"%u",(unsigned)FACTORY_HISTORIC_SPRING_INDEX);
 rack_set(r,"synth_preset",model_index);assert(r->inserts[0][0].type==5);
 snprintf(model_index,sizeof(model_index),"%u",(unsigned)FACTORY_HISTORIC_STEREO_DELAY_INDEX);
 rack_set(r,"synth_preset",model_index);assert(r->inserts[0][0].type==4&&r->inserts[0][1].type==4);
 rack_set(r,"track_select","2");rack_set(r,"track_mode","1");
 double energies[12], hashes[12];
 for(int mode=0;mode<12;mode++){
  char n[16];snprintf(n,sizeof(n),"%d",mode);rack_set(r,"drum_engine",n);
  aftertime_state_t *s=r->track[2];assert(s->engine_mode==mode+1);
  memset(s->drums,0,sizeof(s->drums));trigger_drum(s,0,.85f);
  int16_t out[128];double energy=0,hash=0;
  for(int b=0;b<100;b++){core_render_block(s,out,64);for(int j=0;j<128;j++){energy+=(double)out[j]*out[j];hash+=(double)out[j]*(1+j%23);}}
  energies[mode]=energy;hashes[mode]=hash;assert(energy>1000);
  printf("engine %d energy %.0f hash %.0f\n",mode,energy,hash);
 }
 for(int i=0;i<12;i++)for(int j=0;j<i;j++)assert(fabs(hashes[i]-hashes[j])>100);
 aftertime_state_t *s=r->track[2];factory_kit_apply(s,3);
 const int first_bank_models[16]={0,1,2,3,4,5,6,7,8,9,10,11,13,14,12,15};
 for(int pad=0;pad<16;pad++)assert(s->drum_model[pad]==first_bank_models[pad]);
 for(int row=0;row<4;row++)for(int pad=row*4;pad<row*4+4;pad++)assert(s->drum_model[pad]/4==row);
 int kit_modes=0;
 for(int i=0;i<16;i++){factory_kit_apply(s,i*4);assert(s->engine_mode==11);kit_modes|=1<<s->engine_mode;}
 assert(kit_modes==(1<<11));
 core_set_param(s,"padnote_3_0","12");assert(s->pad_steps[3][0]&&s->pad_pitches[3][0]==12);
 core_set_param(s,"stepcopy_3_4","1");assert(s->pad_pitches[4][0]==12);
 core_set_param(s,"drum_pitched","0,12");assert(fabsf(s->drums[0].transpose-2)<.001f);
 factory_kit_apply(s,160);assert(s->engine_mode==12&&s->drum_engine_choice==11);
 for(int pad=0;pad<16;pad++)assert(s->drum_model[pad]==pad);
 assert(FACTORY_KIT_COUNT==164);
 core_set_param(r->track[0],"orbit_sync","1");
 s=r->track[2];s->engine_mode=1;s->drum_model[0]=0;s->drum_pitch[0]=.08f;
 rack_set(r,"drum_root_c","0");
 float rooted=drum_fundamental_at_pitch(s,0,s->drum_pitch[0])*s->drum_root_scale[0];
 assert(fabsf(12.0f*log2f(rooted/ drum_c_target_hz(rooted)))<.01f);
 memset(s->drums,0,sizeof(s->drums));trigger_drum(s,0,.8f);assert(fabsf(s->drums[0].transpose-s->drum_root_scale[0])<.001f);
 trigger_pitched_drum(s,0,.8f,12);assert(fabsf(s->drums[0].transpose-s->drum_root_scale[0]*2.0f)<.001f);
 float saved_root=s->drum_root_scale[0];s->sample_data[1]=(float*)1;rack_set(r,"drum_root_c","1");assert(s->drum_root_scale[1]==1.0f);s->sample_data[1]=NULL;
 project_capture(r);assert(r->project->version==29&&r->project->pad_pitches[2][3][0]==12);
 assert(fabsf(r->project->drum_root_scale[2][0]-saved_root)<.001f);
 project_t legacy21=*r->project;legacy21.version=21;legacy21.size=offsetof(project_t,orbit_sync);legacy21.checksum=project_checksum(&legacy21);
 assert(legacy21.size==offsetof(project_t,orbit_sync)&&legacy21.checksum==project_checksum(&legacy21));
 core_set_param(r->track[0],"orbit_sync","0");r->track[2]->drum_root_scale[0]=1;project_apply(r);assert(r->track[0]->orbit_sync==1);
 assert(fabsf(r->track[2]->drum_root_scale[0]-saved_root)<.001f);
 project_t legacy=*r->project;legacy.version=20;legacy.size=offsetof(project_t,ghost_clips);legacy.checksum=project_checksum(&legacy);
 assert(legacy.size==offsetof(project_t,ghost_clips)&&legacy.checksum==project_checksum(&legacy));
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
 assert(r->track[0]->semitone_mode&&r->track[0]->osc2_semitones==-3&&r->track[0]->orbit_sync==1);
 rack_set(r,"track_select","2");
 rack_set(r,"browse_begin","1");int original=r->track[2]->engine_mode;
 rack_set(r,"kit_preset","8");assert(r->browse_valid);
 rack_set(r,"sequence_undo","1");assert(r->browse_valid==2&&r->track[2]->engine_mode==original);
 rack_set(r,"sequence_redo","1");assert(r->kit_preset[2]==8);
 rack_set(r,"sequence_undo","1");assert(r->track[2]->engine_mode==original);
 rack_set(r,"generate_sound","1");assert(r->track[2]->engine_mode==11);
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
