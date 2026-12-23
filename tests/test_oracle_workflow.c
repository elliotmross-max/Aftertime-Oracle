#include <assert.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "aftertime_oracle_dsp.c"
int main(void){
  rack_t *r=rack_create("/tmp","");assert(r);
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
  project_capture(r);project_apply(r);
  assert(r->track[2]->arp_mode==2&&fabsf(r->track[0]->groove-.65f)<.001f);
  char *state=malloc(1024*1024);assert(state);
  assert(rack_get(r,"state",state,1024*1024)>0);
  assert(strstr(state,"\"meter_detail\"")&&strstr(state,"\"trig_extra\"")&&strstr(state,"\"groove\""));
  free(state);rack_destroy(r);puts("Precision meters, groove, arpeggiator, repeat and persistence passed");
}
