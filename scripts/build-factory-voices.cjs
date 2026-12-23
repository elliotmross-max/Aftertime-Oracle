// Update native and Move factory banks from the browser recipes. Existing indices stay stable.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'src/overtake/aftertime_oracle');
const sandbox={window:{},Math,JSON};vm.runInNewContext(fs.readFileSync(path.join(dir,'preset-library.js'),'utf8'),sandbox);
const voices=sandbox.window.aftertimePresets.voices,category=sandbox.window.aftertimePresets.voiceCategory,header=path.join(dir,'dsp/factory-presets.h');
let h=fs.readFileSync(header,'utf8');
const keys=[...h.match(/factory_synth_keys\[\] = \{([^}]+)\}/)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]);
const start=h.indexOf('static const float factory_synth[]'),end=h.indexOf('static const struct {float controls[7]');
if(start<0||end<0)throw Error('Unexpected factory header format');
const original=h.slice(h.indexOf('{\n',start)+2,h.indexOf('\n};',start)).split('\n').slice(0,116);
if(original.length!==116||voices.length!==260)throw Error('Unexpected factory bank size '+voices.length);
const defaults={waveform:0,level:.72,attack:.02,decay:.48,sustain:.78,release:.35,cutoff:.78,resonance:.12,vibrato:.15,fifth:.22,sub:.08,drive:.12,fm_depth:0,fm_ratio:.34,pulse_width:.5,noise:0,osc2_shape:0,osc2_interval:.25,osc2_mix:0,osc2_width:.5,filter_env:0,filter_decay:.35,velocity:1,spread:1,table_mix:0,table_x:.35,table_y:.5,orbit_depth:0,orbit_rate:.3,orbit_shape:0};
const f=n=>Number(n).toFixed(6)+'f';
const rows=voices.slice(116).map(([,v])=>'{'+keys.map(k=>f(v[k]??defaults[k]??0)).join(',')+'},');
const profiles=voices.slice(116).map(([,v])=>'{'+v._profile.map(f).join(',')+'},');
const prefix=h.slice(0,start).replace(/#define FACTORY_SYNTH_COUNT \d+/, '#define FACTORY_SYNTH_COUNT '+voices.length);
h=prefix+'static const float factory_synth[][sizeof(factory_synth_keys)/sizeof(factory_synth_keys[0])] = {\n'+
  [...original,...rows].join('\n')+'\n};\nstatic const float factory_profile[][10] = {\n'+profiles.join('\n')+'\n};\n'+h.slice(end);
fs.writeFileSync(header,h);
const ui=path.join(dir,'ui.js');let js=fs.readFileSync(ui,'utf8');
js=js.replace(/const FACTORY_VOICES=.*?;\n/,'const FACTORY_VOICES='+JSON.stringify(voices.map(v=>[v[0]]))+';\n');
js=js.replace(/const FACTORY_VOICE_GROUPS=.*?;\n/,'');
js=js.replace(/(const FACTORY_VOICES=.*?;\n)/,'$1const FACTORY_VOICE_GROUPS='+JSON.stringify(voices.map((_,i)=>category(i)))+';\n');
fs.writeFileSync(ui,js);
console.log('Factory synth bank:',voices.length,'voices,',profiles.length,'extended profiles');
