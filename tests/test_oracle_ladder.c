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
    double previous=0;
    for(int i=0;i<9;i++){
        double e=energy(2000,i/8.f,0,0);
        assert(e>=previous*.97);previous=e;
    }
    /* Identical white noise through low and high cutoff settings. */
    double rough[2]={0};
    for(int j=0;j<2;j++){
        oracle_ladder_t f={{0}};unsigned seed=12345;float last=0;
        for(int n=0;n<44100;n++){
            seed=1664525u*seed+1013904223u;
            float x=(((seed>>8)&65535)/32767.5f-1)*.1f;
            float y=oracle_ladder_run(&f,x,j?.9f:.35f,0,0);
            assert(isfinite(y));if(n>22050)rough[j]+=(y-last)*(y-last);last=y;
        }
    }
    printf("Noise high/low difference energy %.1f\n",rough[1]/rough[0]);
    assert(rough[1]>rough[0]*5);
    return 0;
}
