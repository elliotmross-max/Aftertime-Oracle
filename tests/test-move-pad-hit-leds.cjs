const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ui=fs.readFileSync(new URL('../src/overtake/aftertime_oracle/ui.js',`file://${__filename}`),'utf8');
const start=ui.indexOf('function hexMaskHas(mask,index){');
const end=ui.indexOf('function paintLedBatch() {',start);
assert.ok(start>=0&&end>start,'pad LED renderer source was not found');
const chunk=ui.slice(start,end);
const sent=[];
const ctx={
  MovePads:Array.from({length:32},(_,i)=>i+68),Black:0,White:120,BrightRed:1,DeepRed:65,
  Blue:33,MintGreen:44,LightAmber:38,GreyBlue:34,DarkGrey:119,LightGrey:118,
  trackMode:true,drumPitches:false,drumOffset:0,selectedDrum:0,drumBank:0,page:49,
  values:{seq_pad_hits:'0000000000000000000000',seq_pitch_hits:'0000000000000000000',seq_note_hits:'00000000000000000000000000000000'},
  uiSettings:{padLights:false},padPressure:new Map(),heldPadNotes:new Map(),stepNotes:[],pendingNotes:[],
  keyRoot:0,keyScale:0,padLayout:0,KEY_SCALES:[[0,[0,2,4,5,7,9,11]]],
  perfKind:()=>-1,drumPadIndex:index=>index%8<4?Math.floor(index/8)+(index%8)*4:-1,
  drumRoleColor:()=>38,drumPitchAt:()=>0,setLED:(note,color)=>sent.push([note,color]),ledIndex:21,ledDirty:false
};
vm.runInNewContext(chunk,ctx);
const targetIndex=9,targetPad=ctx.MovePads[targetIndex];
ctx.padPressure.set(targetPad,20);assert.equal(ctx.movePadLedColor(targetIndex),65,'soft physical press should use the dim pressure color');
ctx.padPressure.set(targetPad,80);assert.equal(ctx.movePadLedColor(targetIndex),1,'medium physical press should use the active pressure color');
ctx.padPressure.set(targetPad,120);assert.equal(ctx.movePadLedColor(targetIndex),120,'hard physical press should use the bright pressure color');
ctx.padPressure.clear();ctx.values.seq_pad_hits='02'+'0'.repeat(20);
assert.equal(ctx.movePadLedColor(targetIndex),1,'a sequenced drum hit must light its physical pad even when static pad lights are disabled');
ctx.paintAllMovePads();
assert.deepEqual(JSON.parse(JSON.stringify(sent)),[[targetPad,1]],'hit LEDs should be emitted before the paced full-grid pass');
assert.equal(ctx.ledIndex,21,'a hit does not rewind the slower background LED scan');assert.equal(ctx.ledDirty,true);
ctx.uiSettings.padLights=true;ctx.values.seq_pad_hits='0'.repeat(22);ctx.paintAllMovePads([targetIndex]);
assert.deepEqual(JSON.parse(JSON.stringify(sent.slice(-1))),[[targetPad,38]],'when a hit expires its pad immediately returns to its role color');
assert.equal(ctx.ledIndex,21,'restoring a pad also preserves the background scan position');
console.log('Move pad hit LEDs: sequenced pad routing, physical velocity color and priority output passed');
