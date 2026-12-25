#include <assert.h>
#include <stdio.h>
#include <string.h>
#include "aftertime_oracle_dsp.c"
int main(void){
 rack_t *r=rack_create("/tmp","");assert(r);
 rack_set(r,"track_select","2");
 for(int n=0;n<11;n++){
   char v[12],state[65536],needle[32];snprintf(v,sizeof(v),"%d",n);
   rack_set(r,"drum_engine",v);assert(r->track[2]->engine_mode==n+1);
   rack_set(r,"track_mode","0");assert(!r->track[2]->engine_mode);
   rack_set(r,"track_mode","1");assert(r->track[2]->engine_mode==n+1);
   int len=rack_get(r,"state",state,sizeof(state));assert(len>0);
   snprintf(needle,sizeof(needle),"\"drum_engine\":\"%d\"",n);assert(strstr(state,needle));
 }
 rack_set(r,"track_select","0");aftertime_state_t *s=r->track[0];
 rack_set(r,"hold","1");rack_set(r,"play_note","60");rack_set(r,"play_release","60");
 assert(s->live_latched[60]&&!s->live_pressed[60]);
 rack_set(r,"arp_mode","1");assert(s->arp_held[60]);
 rack_set(r,"hold","0");assert(!s->arp_held[60]&&!s->live_latched[60]);
 uint8_t on[]={0x90,64,100},off[]={0x80,64,0},panic[]={0xb0,123,0};
 rack_set(r,"hold","1");core_on_midi(s,on,3,1);core_on_midi(s,off,3,1);
 assert(s->arp_held[64]);core_on_midi(s,panic,3,1);assert(!s->arp_held[64]);
 rack_destroy(r);puts("Engine selection, track switching, HOLD, arp and panic passed");
}
