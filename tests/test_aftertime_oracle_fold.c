#include <assert.h>
#include <stdio.h>
#include <math.h>
#include "aftertime_oracle_dsp.c"
static double hit(aftertime_state_t *s,float drive){
    memset(s->drums,0,sizeof(s->drums));s->drum_fold[0][0]=drive;s->drum_fold[0][2]=1;
    trigger_drum(s,0,.9f);int16_t out[128];double hash=0;
    for(int k=0;k<60;k++){core_render_block(s,out,64);for(int j=0;j<128;j++)hash+=out[j]*(double)(j%19+1);}
    return hash;
}
/* Render from identical state to isolate noise, table and fold changes. */
static void render_hit(const aftertime_state_t *base,int seed,int wave,float fold,int16_t *out){
    aftertime_state_t *s=malloc(sizeof(*s));assert(s);memcpy(s,base,sizeof(*s));
    memset(s->drums,0,sizeof(s->drums));
    s->drums[4].noise_state=(unsigned)seed;
    s->engine_mode=9;s->drum_model[4]=4;
    s->pad_extra[4][2]=0;s->drum_noise=0;
    s->drum_fold[4][2]=fold;s->drum_fold[4][0]=.8f;
    s->drum_waves[4][0]=(unsigned char)wave;
    s->drum_waves[4][1]=255;s->drum_waves[4][2]=0;
    trigger_drum(s,4,.85f);
    for(int i=0;i<30;i++)core_render_block(s,out+i*128,64);
    free(s);
}
int main(void){
    rack_t *r=rack_create("/tmp","");assert(r);rack_set(r,"track_select","2");rack_set(r,"track_mode","1");
    aftertime_state_t *s=r->track[2];
    int16_t clean_a[3840],clean_b[3840],table_b[3840],folded[3840];
    render_hit(s,123,0,0,clean_a);render_hit(s,987,0,0,clean_b);
    render_hit(s,123,13,0,table_b);render_hit(s,123,0,.85f,folded);
    assert(memcmp(clean_a,clean_b,sizeof(clean_a))==0);
    assert(memcmp(clean_a,table_b,sizeof(clean_a))!=0);
    assert(memcmp(clean_a,folded,sizeof(clean_a))!=0);
    double a=hit(s,0),b=hit(s,1);
    assert(fabs(a-b)>1000);
    core_set_param(s,"foldfield_0_1",".8");core_set_param(s,"foldlock_3_0_2",".4");
    assert(fabs(s->drum_fold[0][1]-.8)<.001&&fabs(s->fold_lock[3][0][2]-.4)<.001);
    assert(s->fold_mask[3][0]&4);
    char bank[705];for(int i=0;i<704;i++)bank[i]='a';bank[704]=0;
    core_set_param(s,"foldbank",bank);assert(fabs(s->drum_fold[87][3]-170.0/255)<.001);
    project_capture(r);assert(r->project->version==20);
    memset(s->drum_fold,0,sizeof(s->drum_fold));project_apply(r);
    assert(fabs(r->track[2]->drum_fold[87][3]-170.0/255)<.001);
    rack_load_kit(r,2,3);int active=0;for(int i=0;i<4;i++)active+=r->inserts[2][i].type!=0;assert(active>=2&&active<=3);
    assert(r->track[2]->drum_level>=.85f);
    rack_load_synth(r,0,1);active=0;for(int i=0;i<4;i++)active+=r->inserts[0][i].type!=0;assert(active>=2&&active<=3);
    rack_destroy(r);puts("Wavefold, locks, bank, persistence and factory insert stacks passed");
}
