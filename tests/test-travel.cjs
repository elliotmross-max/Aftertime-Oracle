const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.join(__dirname,'../src/overtake/aftertime_oracle');
const window={},sandbox={window,Math};
for(const f of ['preset-library.js','studio-gear-library.js','exploration-world.js','travel-creatures.js','travel-aquatic.js','vehicle-console.js'])
  vm.runInNewContext(fs.readFileSync(path.join(dir,f),'utf8'),sandbox,{filename:f});
const p=window.aftertimePresets;
assert.equal(p.voices.length,644);
assert(new Set(p.voices.map((v,i)=>p.voiceCategory(i))).size>=55);
assert.equal(new Set(p.voices.map(v=>v[0])).size,644);
const lineage=p.voices.filter(v=>v[0].startsWith('HISTORICAL ANALOG / '));
assert.equal(lineage.length,58);
assert.equal(new Set(lineage.map(v=>v[0])).size,58);
for(const [family,count] of [['ARCHIVE MONO',24],['ARCHIVE POLY',32],['ARCHIVE MODULAR',18]])
  assert.equal(p.voices.filter(v=>v[0].startsWith(family+' / ')).length,count,`${family} profile count`);
for(const name of ['Open Voltage','Warm Spring Contour','Stereo Delay Loom','Pedal Foundation','Divide Choir','Deep Step','Spectral Carrier','Copper Horizon'])
  assert(lineage.some(v=>v[0].includes(name)),`missing historical sound profile ${name}`);
assert.equal(p.voiceCategory(p.voices.indexOf(lineage[0])),'HISTORICAL ANALOG');
assert.equal(p.kits.length,164);
assert.equal(new Set(p.kits.map(v=>v[0])).size,164);
for(const family of ['KEY MACHINES','MODULATED TEXTURES','PATCHBAY SYNTHS','EARLY DIGITAL','VECTOR MEMORY','SPECTRAL MEMORY','RESONANT TONES','BROADCAST KEYS'])
  assert(p.voices.some(v=>v[0].startsWith(family+' / ')),`missing historical synth family ${family}`);
for(const family of ['Warm Cabinet','Patch Laboratory','Spectral Memory','Operator Era','Vector Archive','Resonant Objects'])
  assert(p.kits.some(v=>v[0].startsWith(family+' / ')),`missing historical kit family ${family}`);
for(const family of ['SUBTRACTIVE MONO','POLY VECTOR','FM / RATIO','FORMANT / VOICE','SPECTRAL TEXTURE','ADDITIVE ORGAN','MODULAR DRIFT','PLUCK SYNTH','MODULATED ENSEMBLE','EARLY DIGITAL','RADIO / SIGNAL','CINEMATIC HYBRID'])
  assert(p.voices.filter(v=>v[0].startsWith(family+' / ')).length>=8,`expanded archive family ${family}`);
for(const family of ['ANALOG POLY','ELECTROMECHANICAL KEYS','TRANSISTOR ORGAN','VECTOR SYNTH','RADIO SIGNAL','SEMI-MODULAR','RATIO FM','SPECTRAL ENSEMBLE','TAPE ENSEMBLE','FORMANT PIPE','MONO LADDER','ADDITIVE ORGAN'])
  assert(p.voices.some(v=>v[0].startsWith(family+' / ')),`missing Studio Vault voice family ${family}`);
for(const [family,count] of [['ELECTRO-MALLET',8],['SYNTH WINDS',8],['PERCUSSION VOICES',8],['PLUCKED & TAPE KEYS',8],['DIGITAL KEYBOARD ARCHIVE',12],['HYBRID KEYBOARD ARCHIVE',12]])
  assert.equal(p.voices.filter(v=>v[0].startsWith(family+' / ')).length,count,`${family} profile count`);
assert.equal(p.voices.filter(v=>v[0].startsWith('Fourfold Drones / ')).length,12,'drone layer presets are included in the factory bank');
assert.equal(p.voices.filter(v=>v[0].startsWith('ELECTROMECHANICAL KEYS / ')).length,13);
for(const family of ['ELECTROMECHANICAL KEYS','ELECTRO-MALLET','SYNTH WINDS','PERCUSSION VOICES','PLUCKED & TAPE KEYS','DIGITAL KEYBOARD ARCHIVE','HYBRID KEYBOARD ARCHIVE']){
  const rows=p.voices.filter(v=>v[0].startsWith(family+' / '));
  for(const [,voice] of rows){
    assert.equal(voice._profile.length,10,`${family} morph profile`);
    assert(voice.noise<=.08,`${family} presets should retain a defined pitched source`);
  }
}
for(const family of ['EARLY DIGITAL RHYTHMS','LO-FI SYNTH RACK','HYBRID STAGE','MODAL OBJECTS','CIRCUIT BENT','ROOM OF METAL'])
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
console.log('Travel renderers, 644 categorized synth voices, brand-neutral historical sound families and 164 factory kits passed');
