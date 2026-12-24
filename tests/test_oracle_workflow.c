#include <assert.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "aftertime_oracle_dsp.c"
int main(void){
  rack_t *r=rack_create("/tmp","");assert(r);
  assert(r->startup_last==1); /* Last saved project is the default startup behavior. */
  /* A hardware Play press during async last-project restore is retained until
     project loading has settled, rather than starting the temporary boot rack. */
  r->project_pending_load=1;
  rack_set(r,"seq_running","1");
  assert(r->project_resume_transport&&!r->running);
  r->project_pending_load=0;
  rack_render_input(r,(int16_t[256]){0},128,(int16_t[256]){0},0);
  assert(!r->project_resume_transport&&r->running);
  for(int i=0;i<4;i++)assert(r->track[i]->seq_running);
  rack_set(r,"seq_running","0");
  rack_set(r,"groove",".65");rack_set(r,"full_velocity","1");
  for(int i=0;i<4;i++){assert(fabsf(r->track[i]->groove-.65f)<.001f);assert(r->track[i]->full_velocity);}
  rack_set(r,"arp_mode","1");rack_set(r,"arp_rate","2");
  rack_set(r,"play_note","60");assert(r->track[0]->arp_held[60]);
  int16_t out[256],in[256];
  for(int i=0;i<128;i++)in[2*i]=in[2*i+1]=(int16_t)(16000*sin(2*3.141592653589793*i/32));
  for(int b=0;b<100;b++)rack_render_input(r,out,128,in,1);
  assert(r->track[0]->arp_last==60);
  char detail[256];assert(rack_get(r,"meter_detail",detail,sizeof(detail))>0);
  int peak=0,rms=0,hold=0;char *master=strrchr(detail,'|');assert(master);
  assert(sscanf(master+1,"%d,%d,%d",&peak,&rms,&hold)==3);
  assert(peak>-1500&&rms>-2000&&hold>=peak);
  rack_set(r,"play_release","60");assert(!r->track[0]->arp_held[60]);
  rack_set(r,"track_select","2");rack_set(r,"arp_mode","2");
  rack_set(r,"drum_hold","4,0.8");assert(r->track[2]->drum_held[4]);
  rack_render_input(r,out,128,in,0);assert(r->track[2]->drums[4].active);
  rack_set(r,"drum_release","4");assert(!r->track[2]->drum_held[4]);
  rack_set(r,"trig_1_3","4,65,20,2,75,90");rack_set(r,"quantize_clip","1");
  assert(r->track[2]->trig[1][3][2]==0&&r->track[2]->trig[1][3][0]==3);
  /* Extended gate lengths survive the existing project format and release
     sequenced voices independently of the next step. */
  rack_set(r,"track_select","0");
  rack_set(r,"trig_0_0","1,100,0,0,120,100");
  aftertime_state_t *gate_track=r->track[0];
  assert(gate_track->trig_ex[0][0][1]==120);
  gate_track->trig_spacing[0]=1000;
  assert(trig_duration(gate_track,0,0)==3000);
  gate_track->seq_on[0]=1;gate_track->seq_count[0]=1;
  gate_track->seq_notes[0][0]=60;gate_track->seq_velocity[0]=100;
  trigger_seq_event(gate_track,0,0);
  int gated=0;
  for(int i=0;i<VOICE_COUNT;i++)if(gate_track->voices[i].active&&gate_track->voices[i].sequenced){
    assert(gate_track->voices[i].gate_samples==3000);gated++;
  }
  assert(gated>0);
  /* Momentary synth pads target one track and release without altering the patch. */
  float cutoff=r->track[0]->cutoff;
  rack_set(r,"perf_audio","112,0.8,1,0.3,0.2,0.5,0.4,0.5,0");
  for(int b=0;b<20;b++)rack_render_input(r,out,128,in,0);
  assert(r->perf_synth_smooth[0][0]>.7f&&r->perf_synth_smooth[1][0]==0);
  assert(r->track[0]->cutoff==cutoff);
  rack_set(r,"perf_audio","-1");
  for(int b=0;b<40;b++)rack_render_input(r,out,128,in,0);
  assert(r->perf_synth_smooth[0][0]<.001f);
  /* Filter and stack pads remain finite and differ on the same input. */
  int16_t a[256],b[256];
  for(int j=0;j<30;j++)rack_render_input(r,a,128,in,1);
  rack_set(r,"perf_audio","64,0.5,1,0,0.2,0.1,0.5,0.5,0.8");
  for(int j=0;j<30;j++)rack_render_input(r,a,128,in,1);
  rack_set(r,"perf_audio","65,0.5,1,0,0.2,0.1,0.5,0.5,0.8");
  for(int j=0;j<30;j++)rack_render_input(r,b,128,in,1);
  assert(memcmp(a,b,sizeof(a))!=0);
  rack_set(r,"perf_audio","104,0.5,0.8,0.3,0.4,0.5,0.4,0.5,0.8");
  rack_render_input(r,b,128,in,1);rack_set(r,"perf_audio","-1");
  project_capture(r);project_apply(r);
  assert(r->track[0]->trig_ex[0][0][1]==120);
  assert(r->track[2]->arp_mode==2&&fabsf(r->track[0]->groove-.65f)<.001f);
  char *state=malloc(1024*1024);assert(state);
  assert(rack_get(r,"state",state,1024*1024)>0);
  assert(strstr(state,"\"meter_detail\"")&&strstr(state,"\"trig_extra\"")&&strstr(state,"\"groove\""));
  free(state);rack_destroy(r);puts("Precision meters, groove, arpeggiator, repeat and persistence passed");
}
