const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');

const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
const context={Math,JSON};
vm.createContext(context);
context.window=context;
for(const file of ['parameter-pages.js','preset-library.js','studio-gear-library.js','synth-editor.js']){
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
}
const pages=context.window.aftertimeSynthPages;
const drone=pages.find(page=>page.name==='DRONE / LAYERS');
assert(drone,'Move has a dedicated drone layer page');
assert.equal(drone.keys.length,8,'the drone layer page fills all eight Move encoders');
assert(!pages.some(page=>page.id===30),'synth pages leave Move’s Exit to Move command intact');
assert.equal(context.window.aftertimeSynthEditor.enums.synth_filter_mode.length,8,'remote synth editor exposes all eight filter circuits');
assert.equal(context.window.aftertimeSynthEditor.labels.synth_filter_mode,'Filter circuit');

const voices=context.window.aftertimePresets.voices;
const droneVoices=voices.filter(([name])=>name.startsWith('Fourfold Drones / '));
assert.equal(droneVoices.length,12,'drone family has twelve distinct starter patches');
const filters=new Set(),oscillatorShapes=new Set(),balances=new Set();
for(const [name,voice] of droneVoices){
  assert(name.length>0);
  for(const key of context.window.aftertimePresets.voiceKeys){
    if(voice[key]!==undefined)assert(Number.isFinite(voice[key]),`${name} has a finite ${key}`);
  }
  assert(voice.attack>=.7&&voice.sustain>=.75&&voice.release>=.8,`${name} is shaped for sustained playing`);
  assert(voice.noise<=.1,`${name} keeps noise optional and restrained`);
  filters.add(Math.round(voice.synth_filter_mode*7));
  oscillatorShapes.add(voice.osc2_shape);
  balances.add([voice.osc2_mix,voice.sub,voice.fifth,voice.spread].join(':'));
}
assert(filters.size>=8,'drone recipes explore all filter circuit choices');
assert(oscillatorShapes.size>=3,'drone recipes use different second oscillator shapes');
assert(balances.size>=10,'drone recipes vary source balance and stereo spread');
console.log('Drone layer mapping, filter options, and twelve sustained preset recipes passed');
