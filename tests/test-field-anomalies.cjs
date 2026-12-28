const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/overtake/aftertime_oracle/field-anomalies.js'),'utf8');
const window={};
const noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(target,key)=>key in target?target[key]:noop});
const document={createElement:()=>({getContext:()=>ctx})};
vm.runInNewContext(source,{window,document,Math,Number,JSON,localStorage:{getItem:()=>null,setItem:noop}});
const engine=window.aftertimeAnomalies;
assert.ok(engine.groups['LASER ENGINE'].includes('Lissajous cage'));
assert.ok(engine.groups['ELEMENTS & WEATHER'].includes('Tornado vortex'));
assert.ok(engine.themes['Laser cathedral'].includes('Tunnel scan'));
assert.ok(engine.themes['Elemental vortex'].includes('Lightning forks'));
engine.restore({enabled:{'Laser fan':true,'Lissajous cage':true,'Tunnel scan':true,'Laser grid':true,
  'Orbiting laser emitters':true,'Lightning forks':true,'Heavy rain':true,'Crosswind':true,
  'Fire front':true,'Lava flow':true,'Ash and smoke':true,'Tornado vortex':true,'Hail sparks':true},
  laserPower:.9,laserRate:.7,laserCount:.8,elementPower:.85});
assert.equal(engine.snapshot().laserPower,.9);
assert.equal(engine.snapshot().elementPower,.85);
assert.doesNotThrow(()=>engine.draw(ctx,960,540,{frame:41,seed:17},['#080a12','#172537','#335066','#63a0b9','#b7e0df','#5e79a4','#a6b8bd','#ffffff']));
engine.randomArt();
const randomized=engine.snapshot();
assert.ok(['CINEMATIC','PULP COMIC'].includes(randomized.style));
assert.ok(randomized.speed>=.1&&randomized.speed<=2);
for(const key of ['laserPower','laserRate','laserCount','elementPower'])assert.ok(randomized[key]>=0&&randomized[key]<=1);
assert.ok(Object.values(randomized.enabled).filter(Boolean).length>=1&&Object.values(randomized.enabled).filter(Boolean).length<=3);
console.log('Laser, elemental-weather themes, persisted controls and mixed scene render passed');
