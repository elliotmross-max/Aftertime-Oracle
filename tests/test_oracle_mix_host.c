#include <assert.h>
#include <stdio.h>
#include "../src/overtake/aftertime_oracle/dsp/oracle_mix_host.c"
int main(void){
    oracle_mix_t *m=mix_create("/tmp",NULL);assert(m);
    int16_t a[256],original[256];for(int i=0;i<256;i++)a[i]=original[i]=1000;
    mix_process(m,a,128);for(int i=0;i<256;i++)assert(a[i]==0);
    mix_set(m,"host_input_mode","1");
    memcpy(a,original,sizeof(a));mix_process(m,a,128);
    int energy=0;for(int i=0;i<256;i++)energy+=abs(a[i]);assert(energy>0);
    mix_set(m,"host_input_mode","2");
    memcpy(a,original,sizeof(a));mix_process(m,a,128);
    assert(!memcmp(a,original,sizeof(a)));mix_destroy(m);
    puts("Oracle only, input and bypass modes passed");
}
