const assert=require('node:assert/strict');
require('../src/overtake/aftertime_oracle/drum-samples-ui.js');
const {transients,wav}=globalThis.aftertimeDrumSamples;
const rate=44100,a=new Float32Array(rate*2);
for(const start of [0,.5,1,1.5])for(let i=0;i<800;i++)a[Math.round(start*rate)+i]=Math.sin(i*.3)*Math.exp(-i/150);
const hits=transients(a,rate,.8,88);
assert.equal(hits.length,4);assert.equal(hits[0],0);
assert.equal(new DataView(wav(a,rate)).getUint32(40,true),a.length*2);
console.log('Transient detection and WAV encoding passed');
