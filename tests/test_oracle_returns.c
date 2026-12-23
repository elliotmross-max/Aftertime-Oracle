#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include "aftertime_oracle_dsp.c"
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
    free(s);
    oracle_grey_state_t *g=calloc(1,sizeof(*g));assert(g);
    oracle_grey_cfg_t c={0,.5f,.6f};float l=.4f,r=-.2f;
    or_grey_tick(g,&c,120,&l,&r);assert(fabsf(l-.4f)<.0001f&&fabsf(r+.2f)<.0001f);
    free(g);
    rack_t *rack=rack_create("/tmp","");assert(rack);
    rack_set(rack,"oracle_return_0","3,.8,.25,.6,.5,.75,.4,.7,.9");
    rack_set(rack,"oracle_send_2_0",".6");rack_set(rack,"oracle_color_0",".8,.5,.3");
    rack_set(rack,"oracle_grey",".7,.3,.4");project_capture(rack);
    assert(rack->project->version==18);
    oracle_fx_defaults(rack);project_apply(rack);
    assert(rack->oracle_fx.returns[0].mode==3);
    assert(fabsf(rack->oracle_fx.sends[2][0]-.6f)<.001f);
    assert(fabsf(rack->oracle_fx.color[0][0]-.8f)<.001f);
    assert(fabsf(rack->oracle_fx.grey.amount-.7f)<.001f);
    rack_set(rack,"oracle_return_0","99,0,0,0,0,0,0,0,0");
    assert(rack->oracle_fx.returns[0].mode==3);
    rack_destroy(rack);puts("Oracle returns, grey and persistence passed");
}
