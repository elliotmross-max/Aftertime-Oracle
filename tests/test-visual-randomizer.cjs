const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const base=path.join(__dirname,'../src/overtake/aftertime_oracle');
const deterministicMath=Object.create(Math);deterministicMath.random=()=>.37;
function context(){
  let now=1000;
  const window={};
  const document={querySelectorAll:()=>[],querySelector:()=>null,getElementById:()=>null,createElement:()=>({getContext:()=>({})})};
  const ctx={window,document,Math:deterministicMath,Event,Number,JSON,Map,Set,Float32Array,Uint8Array,
    localStorage:{getItem:()=>null,setItem:()=>{}},performance:{now:()=>now},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},console};
  ctx.setTime=value=>{now=value;};return ctx;
}
function load(ctx,file){vm.runInNewContext(fs.readFileSync(path.join(base,file),'utf8'),ctx,{filename:file});}

{
  const ctx=context();load(ctx,'video-modes.js');
  const engine=ctx.window.aftertimeVideo;engine.layers[1].source='IMAGE';
  engine.randomizeLook();
  assert.equal(engine.layers.length,4);
  assert.equal(engine.layers[1].source,'IMAGE','visual randomize preserves loaded layer media');
  for(const layer of engine.layers){
    assert.ok(layer.scale>=.55&&layer.scale<=1.8);
    assert.ok(layer.loopEnd>layer.loopStart&&layer.loopEnd<=1);
    assert.ok(typeof layer.enabled==='boolean');
  }
}
{
  const ctx=context();load(ctx,'visual-evolution.js');
  const before={...ctx.window.aftertimeEvolution.state};ctx.window.aftertimeEvolution.randomize();
  const after=ctx.window.aftertimeEvolution.state;
  assert.notEqual(after.rate,before.rate);assert.notEqual(after.depth,before.depth);
  assert.notEqual(after.complexity,before.complexity);assert.notEqual(after.audio,before.audio);
  assert.notEqual(after.fade,before.fade);assert.notEqual(after.seed,before.seed);
  assert.equal(after.keepMedia,true,'scene randomization keeps media policy intact');
}
{
  const ctx=context();load(ctx,'palette-fade.js');load(ctx,'field-palettes.js');
  const palettes=ctx.window.aftertimePalettes;
  palettes.selectName('EMBER');
  assert.equal(palettes.transitionState(1000).amount,0,'palette changes start from the previous palette');
  ctx.setTime(10000);
  assert.equal(palettes.transitionState().amount,.5,'palette transitions use smoothstep timing at their midpoint');
  ctx.setTime(19000);
  assert.equal(palettes.transitionState().amount,1,'palette transitions reach the new palette at their endpoint');
}
{
  const ctx=context();
  for(const file of ['film-finish.js','field-textures.js','field-presence.js','field-shapes.js','signal-lab.js','spectral-visuals.js','projection-lab.js','media-transform.js','signage.js','text-overlay.js'])load(ctx,file);
  const w=ctx.window;w.aftertimeFinish.randomize();w.aftertimeTextures.randomize();w.aftertimePresence.randomize();
  w.aftertimeShapes.randomize();
  w.aftertimeSignals.randomize();w.aftertimeSpectralVisuals.randomize();w.aftertimeProjection.randomize();
  w.aftertimeMediaTransform.randomize();
  const text='KEEP THIS TITLE';w.aftertimeText.state.text=text;w.aftertimeText.randomizeStyle();w.aftertimeSignage.randomize();
  assert.ok(['CLEAN','CINEMA','DOCUMENTARY','ARCHIVE'].includes(w.aftertimeFinish.state.mode));
  assert.ok(w.aftertimeTextures.state.mode>0);assert.ok(['off','bike','drive'].includes(w.aftertimePresence.state.view));
  assert.ok(w.aftertimeSignals.state.mode>0);assert.ok(w.aftertimeSpectralVisuals.state.mode>0);
  assert.ok(w.aftertimeProjection.state.style>=0&&w.aftertimeProjection.state.style<=5);
  assert.ok(w.aftertimeMediaTransform.state.width>.45);
  assert.ok(w.aftertimeShapes.names.includes('Human skeleton')&&w.aftertimeShapes.names.includes('Tesla coil')&&w.aftertimeShapes.names.includes('Instrument bench'));
  assert.ok(w.aftertimeShapes.state.layers.some(layer=>layer.enabled),'global visual randomize enables a new archive or craft motif');
  const noop=()=>{},canvas={save:noop,restore:noop,beginPath:noop,lineTo:noop,moveTo:noop,stroke:noop,ellipse:noop,closePath:noop,translate:noop,rotate:noop,scale:noop};
  for(const shape of w.aftertimeShapes.families.Archive){w.aftertimeShapes.state.layers=[{shape,enabled:true}];w.aftertimeShapes.draw(canvas,1280,720,{frame:60});}
  assert.equal(w.aftertimeText.state.text,text,'visual roll preserves authored title content');
  assert.notEqual(w.aftertimeText.state.font,'system-ui');assert.notEqual(w.aftertimeSignage.state.style,'plain');
}
{
  const ctx=context();
  load(ctx,'dissolve-touch.js');load(ctx,'gesture-matrix.js');load(ctx,'field-action-fx.js');load(ctx,'touch-brushes.js');load(ctx,'field-touch.js');load(ctx,'touch-presets.js');
  const {aftertimeTouch:touch,aftertimeActions:actions,aftertimeDissolve:dissolve,aftertimeGestures:gestures,aftertimeTouchPresets:presets}=ctx.window;
  presets.random();
  assert.equal(touch.settings.radius,.49);assert.equal(touch.settings.strength,.49);assert.equal(touch.settings.decay,.49);
  assert.equal(dissolve.settings.spread,.37);assert.equal(dissolve.settings.edge,.37);
  assert.equal(dissolve.settings.smoke,.37);assert.equal(dissolve.settings.returnTime,.37);
  assert.ok(actions.settings.shape!=='AUTO');assert.equal(actions.morph.enabled,true);
  assert.equal(gestures.snapshot().length,8);assert.ok(gestures.snapshot().some(route=>route.target!=='Size'));
  assert.ok(ctx.window.aftertimePaintbrush.shapes.includes('PIPE BRANCH'),'brush library includes schematic plumbing strokes');
  assert.ok(ctx.window.aftertimePaintbrush.shapes.includes('BRISTLE FAN'),'brush library includes hand-painted strokes');
  assert.notEqual(ctx.window.aftertimePaintbrush.state.shape,'OFF','touch preset randomization enables a visual brush');
}
console.log('All visual layers, evolution controls, smooth palette changes and touch FX randomize without dropping loaded media');
