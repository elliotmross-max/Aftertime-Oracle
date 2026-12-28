// Update native and Move factory banks from the browser recipes. Existing indices stay stable.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'src/overtake/aftertime_oracle');
const sandbox={window:{},Math,JSON};vm.runInNewContext(fs.readFileSync(path.join(dir,'preset-library.js'),'utf8'),sandbox);
vm.runInNewContext(fs.readFileSync(path.join(dir,'studio-gear-library.js'),'utf8'),sandbox);
const voices=sandbox.window.aftertimePresets.voices,kits=sandbox.window.aftertimePresets.kits,category=sandbox.window.aftertimePresets.voiceCategory,header=path.join(dir,'dsp/factory-presets.h');
let h=fs.readFileSync(header,'utf8');
const keys=[...h.match(/factory_synth_keys\[\] = \{([^}]+)\}/)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]);
const start=h.indexOf('static const float factory_synth[]'),end=h.indexOf('static const struct {float controls[7]');
if(start<0||end<0)throw Error('Unexpected factory header format');
const original=h.slice(h.indexOf('{\n',start)+2,h.indexOf('\n};',start)).split('\n').slice(0,116);
if(original.length!==116||voices.length<116)throw Error('Unexpected factory bank size '+voices.length);
const defaults={waveform:0,level:.72,attack:.02,decay:.48,sustain:.78,release:.35,cutoff:.78,resonance:.12,synth_filter_mode:4/7,vibrato:.15,fifth:.22,sub:.08,drive:.12,fm_depth:0,fm_ratio:.34,pulse_width:.5,noise:0,osc2_shape:0,osc2_interval:.25,osc2_mix:0,osc2_width:.5,filter_env:0,filter_decay:.35,velocity:1,spread:1,table_mix:0,table_x:.35,table_y:.5,orbit_depth:0,orbit_rate:.3,orbit_shape:0};
const f=n=>Number(n).toFixed(6)+'f';
const rows=voices.slice(116).map(([,v])=>'{'+keys.map(k=>f(v[k]??defaults[k]??0)).join(',')+'},');
const profiles=voices.slice(116).map(([,v])=>'{'+v._profile.map(f).join(',')+'},');
const arpeggiatedPresetIndexes=voices.map(([name],index)=>name.startsWith('Arpeggiated Tones / ')?index:-1).filter(index=>index>=0);
const arpStart=arpeggiatedPresetIndexes.length?arpeggiatedPresetIndexes[0]:-1,arpEnd=arpeggiatedPresetIndexes.length?arpeggiatedPresetIndexes.at(-1)+1:-1;
const pipeStart=voices.findIndex(([name])=>name.startsWith('PIPE ORGAN / '));
const pipeEnd=pipeStart<0?-1:voices.findIndex(([name],index)=>index>=pipeStart&&!name.startsWith('PIPE ORGAN / '));
const underwaterPipe=voices.findIndex(([name])=>name==='PIPE ORGAN / Underwater Stereo');
const historicSpring=voices.findIndex(([name])=>name==='HISTORICAL ANALOG / Warm Spring Contour');
const historicStereoDelay=voices.findIndex(([name])=>name==='HISTORICAL ANALOG / Stereo Delay Loom');
const pipeStop=pipeStart<0?-1:(pipeEnd<0?voices.length:pipeEnd);
let prefix=h.slice(0,start).replace(/#define FACTORY_SYNTH_COUNT \d+/, '#define FACTORY_SYNTH_COUNT '+voices.length)
  .replace(/#define FACTORY_KIT_COUNT \d+/, '#define FACTORY_KIT_COUNT '+kits.length)
  .replace(/^#define FACTORY_ARPEGGIATED_PRESET_START -?\d+\n/m,'')
  .replace(/^#define FACTORY_ARPEGGIATED_PRESET_END -?\d+\n/m,'')
  .replace(/^#define FACTORY_PIPE_ORGAN_START -?\d+\n/m,'')
  .replace(/^#define FACTORY_PIPE_ORGAN_END -?\d+\n/m,'')
  .replace(/^#define FACTORY_UNDERWATER_PIPE_INDEX -?\d+\n/m,'')
  .replace(/^#define FACTORY_HISTORIC_SPRING_INDEX -?\d+\n/m,'')
  .replace(/^#define FACTORY_HISTORIC_STEREO_DELAY_INDEX -?\d+\n/m,'')
  .replace(/(#define FACTORY_KIT_COUNT \d+\n)/,`$1#define FACTORY_ARPEGGIATED_PRESET_START ${arpStart}\n#define FACTORY_ARPEGGIATED_PRESET_END ${arpEnd}\n#define FACTORY_PIPE_ORGAN_START ${pipeStart}\n#define FACTORY_PIPE_ORGAN_END ${pipeStop}\n#define FACTORY_UNDERWATER_PIPE_INDEX ${underwaterPipe}\n#define FACTORY_HISTORIC_SPRING_INDEX ${historicSpring}\n#define FACTORY_HISTORIC_STEREO_DELAY_INDEX ${historicStereoDelay}\n`);
h=prefix+'static const float factory_synth[][sizeof(factory_synth_keys)/sizeof(factory_synth_keys[0])] = {\n'+
  [...original,...rows].join('\n')+'\n};\nstatic const float factory_profile[][10] = {\n'+profiles.join('\n')+'\n};\n'+h.slice(end);
const kitStart=h.indexOf('static const struct {float controls[7];float voices[4][4];} factory_kits[] = {');
const kitBodyStart=h.indexOf('\n',kitStart)+1,kitEnd=h.indexOf('\n};',kitBodyStart);
if(kitStart<0||kitEnd<0||kits.length<112)throw Error('Unexpected factory kit header');
const originalKits=h.slice(kitBodyStart,kitEnd).trim().split('\n').slice(0,112);
if(originalKits.length!==112)throw Error('Unexpected original kit count '+originalKits.length);
const kitFloat=n=>Number(n||0).toFixed(6)+'f';
const appendedKits=kits.slice(112).map(kit=>{
  const controls=kit[1],voices=kit[2];
  if(!Array.isArray(controls)||controls.length!==7||!Array.isArray(voices)||voices.length!==4||voices.some(v=>v.length!==4))
    throw Error('Invalid factory kit recipe '+kit[0]);
  return '{{'+controls.map(kitFloat).join(',')+'},{'+voices.map(v=>'{'+v.map(kitFloat).join(',')+'}').join(',')+'}},';
});
h=h.slice(0,kitBodyStart)+[...originalKits,...appendedKits].join('\n')+h.slice(kitEnd);
fs.writeFileSync(header,h);
const ui=path.join(dir,'ui.js');let js=fs.readFileSync(ui,'utf8');
js=js.replace(/const FACTORY_VOICES=.*?;\n/,'const FACTORY_VOICES='+JSON.stringify(voices.map(v=>[v[0]]))+';\n');
js=js.replace(/const FACTORY_KITS=.*?;\n/,'const FACTORY_KITS='+JSON.stringify(kits.map(v=>[v[0]]))+';\n');
js=js.replace(/const FACTORY_VOICE_GROUPS=.*?;\n/,'');
js=js.replace(/(const FACTORY_VOICES=.*?;\n)/,'$1const FACTORY_VOICE_GROUPS='+JSON.stringify(voices.map((_,i)=>category(i)))+';\n');
fs.writeFileSync(ui,js);
console.log('Factory banks:',voices.length,'synth voices and',kits.length,'drum kits,',profiles.length,'extended synth profiles');
