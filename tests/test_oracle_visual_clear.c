#include <assert.h>
#include <stdio.h>
#include "aftertime_oracle_dsp.c"
int main(void){
    rack_t *r=rack_create("/tmp/aftertime-clear-test","");assert(r);
    aftertime_state_t *t=r->track[0];
    rack_set(r,"video_record_intensity",".7");
    rack_set(r,"video_record_warp",".8");
    rack_set(r,"video_record_vfx_amount",".6");
    t->seq_mask[0]|=UINT64_C(1)<<0;
    t->seq_on[0]=1;t->seq_count[0]=1;t->seq_notes[0][0]=60;
    t->locked[10]=.7f;t->locked[11]=.8f;t->locked[40]=.6f;t->locked[0]=.5f;
    assert(t->seq_mask[0]&(UINT64_C(1)<<10));
    unsigned rev=r->visual_clear_rev;
    rack_set(r,"clear_automation","2");
    assert(r->visual_clear_rev==rev+1);
    assert(t->seq_mask[0]==1&&t->seq_on[0]&&t->seq_notes[0][0]==60);
    assert(t->locked[10]<0&&t->locked[11]<0&&t->locked[40]<0&&t->locked[0]==.5f);
    rack_destroy(r);puts("Visual automation clear passed");return 0;
}
