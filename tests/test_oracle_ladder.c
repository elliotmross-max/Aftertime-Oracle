#include <math.h>
#include <stdio.h>
#include <assert.h>
#include "../src/overtake/aftertime_oracle/dsp/ladder_filter.h"
static double energy(float hz,float cut,float res,float drive){
    oracle_ladder_t f={{0}};double sum=0;
    for(int n=0;n<44100;n++){
        float x=.1f*sinf(6.28318530718f*hz*n/44100.f);
        float y=oracle_ladder_run(&f,x,cut,res,drive);
        assert(isfinite(y)&&fabsf(y)<4);
        if(n>22050)sum+=y*y;
    }return sum;
}
int main(void){
    float cut=logf(1000.f/20)/logf(900.f);
    double pass=energy(100,cut,0,0),stop=energy(8000,cut,0,0);
    double peak=energy(1000,cut,.85f,0),flat=energy(1000,cut,0,0);
    printf("Ladder pass/stop %.1f, resonance/flat %.2f\n",pass/stop,peak/flat);
    assert(pass>stop*1000);assert(peak>flat*2);
    for(int i=0;i<10;i++)energy(1000,i/9.f,1,1);
    return 0;
}
