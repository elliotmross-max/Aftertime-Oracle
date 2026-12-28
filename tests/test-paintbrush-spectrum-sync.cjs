const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const base=path.join(__dirname,'../src/overtake/aftertime_oracle');
let now=1000;
const ctx={window:{},document:{querySelectorAll:()=>[]},localStorage:{getItem:()=>null,setItem:()=>{}},
  performance:{now:()=>now},Math,Number,JSON,Map,Set,Float32Array,Uint8Array,Event,console};
function load(file){vm.runInNewContext(fs.readFileSync(path.join(base,file),'utf8'),ctx,{filename:file});}
load('touch-brushes.js');
const brush=ctx.window.aftertimePaintbrush;
assert.ok(brush.shapes.length>=16,'the touch FX has a broad brush set');
for(const shape of ['INK WASH','BRISTLE FAN','STIPPLE','RIBBON','CIRCUIT TRACE','PIPE BRANCH','WAVEFORM','MESH'])assert.ok(brush.shapes.includes(shape),shape+' brush is available');
brush.configure({shape:'PIPE BRANCH',target:'SPECTRUM',size:.7,opacity:.65,influence:1,fade:.8});
brush.input(1,.42,.58,1,true);
const routed=brush.influence();
assert.ok(routed.spectrum>0&&routed.motion===0&&routed.hue===0,'paint strokes follow the chosen target');
brush.state.target='ALL VISUALS';
assert.ok(brush.influence().energy>0,'all-visual routing affects the whole scene');
now+=6000;
assert.equal(brush.influence().energy,0,'brush influence fades after the selected hold time');

load('spectral-visuals.js');
const spectrum=ctx.window.aftertimeSpectralVisuals;
spectrum.state.syncSource='LOW END';spectrum.state.syncTarget='FIELD MOTION';spectrum.state.syncDepth=.9;
const levels=Array.from({length:32},(_,i)=>i<8?.95:.02),linked=spectrum.link(levels);
assert.ok(linked.motion>0,'low-frequency spectrum drives field motion');
assert.equal(linked.hueShift,0,'selected field target leaves color untouched');
spectrum.state.syncTarget='ALL VISUALS';
const all=spectrum.link(levels);
assert.ok(all.hueShift>0&&all.motion>0&&all.density>0&&all.orbit>0&&all.spectrumGain>1,'all-visual target fans spectral energy to every routed layer');
const priorLevel=all.level;now+=1000;spectrum.state.syncSource='OFF';
const off=spectrum.link(levels);
assert.ok(off.level<priorLevel,'disabling the sync source smoothly releases its effect');

const noop=()=>{},canvas={save:noop,restore:noop,beginPath:noop,lineTo:noop,moveTo:noop,stroke:noop,fill:noop,arc:noop,translate:noop,rotate:noop,quadraticCurveTo:noop,ellipse:noop,closePath:noop};
brush.configure({shape:'PIPE BRANCH',target:'ALL VISUALS'});
brush.draw(canvas,640,360,{frame:4,link:{hueShift:15,brushScale:.2}});
assert.ok(true,'plumbing brush renders without browser-only dependencies');
console.log('Paintbrush routing, fade, spectrum sync and visual target fan-out passed.');
