#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include "aftertime_oracle_dsp.c"
static float return_field(const oracle_return_cfg_t *q,int field){
    switch(field){case 1:return q->level;case 2:return q->time;case 3:return q->feedback;case 4:return q->grain;
      case 5:return q->pitch;case 6:return q->scatter;case 7:return q->tone;default:return q->width;}
}
typedef struct { double energy; unsigned return_tail; } return_render_result_t;
static return_render_result_t render_send(float send){
    rack_t *r=rack_create("/tmp/aftertime-return-render","");assert(r);
    rack_set(r,"track_select","0");rack_set(r,"track_mode","0");rack_set(r,"track_gain_0",".7");
    rack_set(r,"mixer_output_0","0");rack_set(r,"oracle_send_0_0",send==0?"0":"1");
    rack_set(r,"oracle_return_0","0,.8,.4,.45,.5,.5,.4,.7,.9");
    rack_set(r,"play_note","60");
    int16_t input[256]={0},out[256];return_render_result_t result={0};
    for(int block=0;block<512;block++){
        if(block==90)rack_set(r,"play_release","60");
        rack_render_input(r,out,128,input,0);
        for(int i=0;i<256;i++){double x=out[i];result.energy+=x*x;}
    }
    result.return_tail=r->return_tail[0];
    rack_destroy(r);return result;
}
int main(void) {
    oracle_return_state_t *s=calloc(1,sizeof(*s));assert(s);
    for(int mode=0;mode<4;mode++){
        memset(s,0,sizeof(*s));
        oracle_return_cfg_t c={mode,.8f,.25f,.65f,.5f,.75f,.6f,.7f,.8f};
        double energy=0;
        for(int i=0;i<45000;i++){
            float l,r;or_return_tick(s,&c,i==0?.7f:0,i==0?.4f:0,120,&l,&r);
            assert(isfinite(l)&&isfinite(r)&&fabsf(l)<2&&fabsf(r)<2);
            energy+=l*l+r*r;
        }
        assert(energy>0.00001);printf("return %d energy %.5f\n",mode,energy);
    }
    /* Full return DSP sweep: each algorithm and each continuous control at
       both endpoints must remain finite and bounded. */
    for(int mode=0;mode<4;mode++)for(int field=1;field<9;field++)for(int edge=0;edge<2;edge++){
        memset(s,0,sizeof(*s));
        oracle_return_cfg_t q={mode,.8f,.25f,.65f,.5f,.75f,.6f,.7f,.8f};
        float *controls[8]={&q.level,&q.time,&q.feedback,&q.grain,&q.pitch,&q.scatter,&q.tone,&q.width};
        *controls[field-1]=(float)edge;
        for(int i=0;i<50000;i++){
            float out_l,out_r;or_return_tick(s,&q,i==0?.7f:0,i==0?.4f:0,120,&out_l,&out_r);
            assert(isfinite(out_l)&&isfinite(out_r)&&fabsf(out_l)<2&&fabsf(out_r)<2);
        }
    }
    free(s);
    oracle_grey_state_t *g=calloc(1,sizeof(*g));assert(g);
    oracle_grey_cfg_t c={0,.5f,.6f};float l=.4f,r=-.2f;
    or_grey_tick(g,&c,120,&l,&r);assert(fabsf(l-.4f)<.0001f&&fabsf(r+.2f)<.0001f);
    free(g);
    rack_t *rack=rack_create("/tmp","");assert(rack);
    rack_set(rack,"oracle_return_0","3,.8,.25,.6,.5,.75,.4,.7,.9");
    rack_set(rack,"oracle_send_2_0",".6");rack_set(rack,"oracle_color_0",".8,.5,.3");
    rack_set(rack,"oracle_grey",".7,.3,.4");project_capture(rack);
    assert(rack->project->version==29);
    oracle_fx_defaults(rack);project_apply(rack);
    assert(rack->oracle_fx.returns[0].mode==3);
    assert(fabsf(rack->oracle_fx.sends[2][0]-.6f)<.001f);
    assert(fabsf(rack->oracle_fx.color[0][0]-.8f)<.001f);
    assert(fabsf(rack->oracle_fx.grey.amount-.7f)<.001f);
    rack_set(rack,"oracle_return_0","99,0,0,0,0,0,0,0,0");
    assert(rack->oracle_fx.returns[0].mode==3);
    /* Parameter protocol sweep: all return and color parameters on both
       buses, all four tracks' sends, and all Fade to Grey fields. */
    for(int bus=0;bus<2;bus++){
        char key[32],value[128];
        for(int mode=0;mode<4;mode++){
            snprintf(key,sizeof(key),"oracle_return_%d",bus);
            snprintf(value,sizeof(value),"%d,.2,.3,.4,.5,.6,.7,.8,.9",mode);rack_set(rack,key,value);
            assert(rack->oracle_fx.returns[bus].mode==mode);
        }
        for(int field=1;field<9;field++)for(int edge=0;edge<2;edge++){
            float q[9]={0,.2f,.3f,.4f,.5f,.6f,.7f,.8f,.9f};q[field]=(float)edge;
            snprintf(key,sizeof(key),"oracle_return_%d",bus);
            snprintf(value,sizeof(value),"%d,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f",(int)q[0],q[1],q[2],q[3],q[4],q[5],q[6],q[7],q[8]);
            rack_set(rack,key,value);assert(fabsf(return_field(&rack->oracle_fx.returns[bus],field)-q[field])<.001f);
        }
        for(int field=0;field<3;field++)for(int edge=0;edge<2;edge++){
            float q[3]={.2f,.3f,.4f};q[field]=(float)edge;
            snprintf(key,sizeof(key),"oracle_color_%d",bus);snprintf(value,sizeof(value),"%.3f,%.3f,%.3f",q[0],q[1],q[2]);rack_set(rack,key,value);
            assert(fabsf(rack->oracle_fx.color[bus][field]-q[field])<.001f);
        }
    }
    for(int track=0;track<4;track++)for(int bus=0;bus<2;bus++)for(int edge=0;edge<2;edge++){
        char key[32],value[16];snprintf(key,sizeof(key),"oracle_send_%d_%d",track,bus);snprintf(value,sizeof(value),"%d",edge);rack_set(rack,key,value);
        assert(fabsf(rack->oracle_fx.sends[track][bus]-(float)edge)<.001f);
    }
    for(int field=0;field<3;field++)for(int edge=0;edge<2;edge++){
        float q[3]={.2f,.3f,.4f};q[field]=(float)edge;char value[64];
        snprintf(value,sizeof(value),"%.3f,%.3f,%.3f",q[0],q[1],q[2]);rack_set(rack,"oracle_grey",value);
        float actual[3]={rack->oracle_fx.grey.amount,rack->oracle_fx.grey.time,rack->oracle_fx.grey.feedback};
        assert(fabsf(actual[field]-q[field])<.001f);
    }
    return_render_result_t dry=render_send(0),wet=render_send(1);
    fprintf(stderr,"return integration dry %.3f / send %.3f / tail %u\n",dry.energy,wet.energy,wet.return_tail);
    /* A return can lower total energy while filtering or diffusing the source.
       Check route activation and finite audible output, rather than assuming a
       wet signal must be louder than the dry track. */
    assert(dry.energy>1.0&&dry.return_tail==0);
    assert(wet.energy>1.0&&wet.return_tail>0);
    rack_destroy(rack);puts("Oracle returns, grey and persistence passed");
}
