const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.join(__dirname,'../src/overtake/aftertime_oracle');
const window={},sandbox={window,Math};
for(const f of ['preset-library.js','exploration-world.js','travel-creatures.js','travel-aquatic.js','vehicle-console.js'])
  vm.runInNewContext(fs.readFileSync(path.join(dir,f),'utf8'),sandbox,{filename:f});
const p=window.aftertimePresets;
assert.equal(p.voices.length,260);
assert(new Set(p.voices.map((v,i)=>p.voiceCategory(i))).size>=35);
assert.equal(new Set(p.voices.map(v=>v[0])).size,260);
for(const [,v] of p.voices.slice(116))assert.equal(v._profile.length,10);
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
console.log('Travel renderers and factory categories passed');
