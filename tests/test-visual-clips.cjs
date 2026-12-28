const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const names=['OFF','BURN DISSOLVE','LUMA SMEAR','FEEDBACK ZOOM','MOTION TRAILS','BLOOM','FALSE COLOR','KALEIDOSCOPE','DATAMOSH'];
const window={aftertimeGlobalFx:{modes:names},aftertimeClipFollow:{normalize:f=>f||{}}};
const context={window,localStorage:{getItem:()=>null,setItem:()=>{}},Math};
vm.runInNewContext(fs.readFileSync('src/overtake/aftertime_oracle/visual-clips.js','utf8'),context);
const api=window.aftertimeVisualClips;
const fx=JSON.parse(JSON.stringify(api.buildFxLocks(16,'DISSOLVE',4,names,()=>.2)));
assert.deepEqual(Object.keys(fx),['0','4','8','12']);
let prior=-1;
for(const row of Object.values(fx)){
  assert([1/(names.length-1),2/(names.length-1)].includes(row.vfx_mode));
  assert.notEqual(row.vfx_mode,prior,'adjacent generated FX steps should change effect');prior=row.vfx_mode;
  for(const key of ['vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'])
    assert(Number.isFinite(row[key])&&row[key]>=0&&row[key]<=1,`generated ${key} must be normalized`);
}
const sparse=JSON.parse(JSON.stringify(api.buildFxLocks(8,'COLOR / LIGHT',2,names,()=>.7)));
assert.deepEqual(Object.keys(sparse),['0','2','4','6']);
assert(Object.values(sparse).every(row=>[.625,.75].includes(row.vfx_mode)));
const all=JSON.parse(JSON.stringify(api.buildFxLocks(32,'ALL',16,names,()=>.1)));
assert.deepEqual(Object.keys(all),['0','16']);
assert.deepEqual(JSON.parse(JSON.stringify(api.buildFxLocks(16,'UNKNOWN',4,names,()=>.5))),{});
const remoteStudio=fs.readFileSync('src/overtake/aftertime_oracle/remote-studio.js','utf8');
assert.match(remoteStudio,/textContent='RANDOMIZE ALL'/,'global visual randomizer is directly named in the persistent action bar');
assert.match(remoteStudio,/aftertimeTouchPresets\?\.random\(\)/,'global visual randomizer also rerolls the touch effect');
const performanceUi=fs.readFileSync('src/overtake/aftertime_oracle/performance-fx.js','utf8');
assert.match(performanceUi,/RECORD MACRO AUTOMATION/,'Remote Studio can arm ghost macro recording');
assert.match(performanceUi,/EDIT STEP MACROS/,'Remote Studio exposes existing ghost step macros for editing');
assert.match(performanceUi,/send\('ghost_clip_macro'/,'editing a ghost step writes its per-step macro value');
console.log('Visual FX clips, global visual randomization and ghost macro UI wiring passed.');
