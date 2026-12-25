const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.join(__dirname,'../src/overtake/aftertime_oracle');
const window={},sandbox={window,Math};
for(const f of ['preset-library.js','exploration-world.js','travel-creatures.js','travel-aquatic.js','vehicle-console.js'])
  vm.runInNewContext(fs.readFileSync(path.join(dir,f),'utf8'),sandbox,{filename:f});
const p=window.aftertimePresets;
assert.equal(p.voices.length,404);
assert(new Set(p.voices.map((v,i)=>p.voiceCategory(i))).size>=55);
assert.equal(new Set(p.voices.map(v=>v[0])).size,404);
assert.equal(p.kits.length,160);
assert.equal(new Set(p.kits.map(v=>v[0])).size,160);
for(const family of ['KEY MACHINES','TAPE SYSTEMS','PATCHBAY SYNTHS','EARLY DIGITAL','VECTOR MEMORY','SAMPLER MEMORY','PHYSICAL OBJECTS','BROADCAST KEYS'])
  assert(p.voices.some(v=>v[0].startsWith(family+' / ')),`missing historical synth family ${family}`);
for(const family of ['Valve Cabinet','Patch Laboratory','Tape Memory','Operator Era','Vector Archive','Resonant Objects'])
  assert(p.kits.some(v=>v[0].startsWith(family+' / ')),`missing historical kit family ${family}`);
for(const family of ['ANALOG MONO','POLY VECTOR','FM / RATIO','FORMANT / VOICE','GRANULAR MEMORY','ADDITIVE ORGAN','MODULAR DRIFT','PHYSICAL PLUCK','TAPE ENSEMBLE','EARLY DIGITAL','RADIO / SIGNAL','CINEMATIC HYBRID'])
  assert(p.voices.filter(v=>v[0].startsWith(family+' / ')).length>=8,`expanded archive family ${family}`);
for(const family of ['EPROM RHYTHMS','DUSTY SAMPLER','HYBRID STAGE','MODAL OBJECTS','CIRCUIT BENT','ROOM OF METAL'])
  assert.equal(p.kits.filter(v=>v[0].startsWith(family+' / ')).length,4,`expanded kit family ${family}`);
for(const [,v] of p.voices.slice(-96)){
  assert.equal(v._profile.length,10);
  for(const key of p.voiceKeys)assert(Number.isFinite(v[key]),`preset parameter ${key} must have a finite value`);
}
const gradient={addColorStop(){}};
const ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:String(k).startsWith('create')?()=>gradient:()=>{},set:(o,k,v)=>(o[k]=v,true)});
for(const mode of ['submarine','underground','space','lunar'])for(const pose of ['cockpit','chase','survey'])for(const view of ['cinema','detail','signal']){
  const s={mode:mode==='lunar'?'astronaut':mode,pose,view,travel:2,altitude:-200,lat:44,lon:-124,heading:90,detail:.65,zoom:1};
  assert.equal(window.aftertimeExploration.draw(ctx,960,540,120,s,mode),true);
}
for(const mode of ['bird','dragon','griffin','horse','mule','camel','elephant','wagon','stagecoach'])
  for(const pose of ['cockpit','chase','survey'])window.aftertimeCreatures.draw(ctx,960,540,120,{mode,pose,perspective:'creature'});
for(const mode of ['diver','mermaid','shark','whale','squid','sea_dragon','mole','earth_worm','crystal_wyrm'])
  for(const pose of ['cockpit','chase'])window.aftertimeAquatic.draw(ctx,960,540,120,{mode,pose,perspective:'creature',view:'signal'});
window.aftertimeVehicles.shatter();assert(window.aftertimeVehicles.state.shattered);
window.aftertimeVehicles.reset();assert(!window.aftertimeVehicles.state.shattered);
console.log('Travel renderers, 404 categorized synth voices and 160 factory kits passed');
