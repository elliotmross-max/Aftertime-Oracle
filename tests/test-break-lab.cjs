const assert=require('node:assert/strict');
require('../src/overtake/aftertime_oracle/drum-samples-ui.js');
require('../src/overtake/aftertime_oracle/break-lab.js');
const {estimateBpm,beatGrid}=globalThis.aftertimeDrumSamples;
const {render}=globalThis.aftertimeBreakLab;
const rate=44100,signal=new Float32Array(rate*4);
for(let t=0;t<8;t++)for(let i=0;i<500;i++)
  signal[Math.round(t*rate*.5)+i]=Math.sin(i*.3)*Math.exp(-i/90);
assert(Math.abs(estimateBpm(signal,rate)-120)<2);
assert.equal(estimateBpm(new Float32Array(rate),rate),null);
const grid=beatGrid(signal.length,rate,120,4);
assert.equal(grid.length,8);assert.equal(grid[1],rate/2);
const a=render(signal,grid,rate,{seed:3,shuffle:1,repeatChance:1,reverse:1,grainChance:1,cycles:2});
const b=render(signal,grid,rate,{seed:3,shuffle:1,repeatChance:1,reverse:1,grainChance:1,cycles:2});
assert.deepEqual(a.samples,b.samples);assert.equal(a.points.length,16);
assert(a.samples.every(Number.isFinite));
assert.throws(()=>render(signal,grid,rate,{cycles:8}));
console.log('BPM grid and break rendering passed');
