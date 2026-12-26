const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../src/overtake/aftertime_oracle/drum-browser.js'),'utf8');
const ctx={globalThis:{}};
vm.runInNewContext(source,ctx);
const browser=ctx.globalThis.aftertimeDrumBrowser;
assert.equal(browser.sounds.length,6,'six clear drum sound categories, including physical events');
for(const [category,sounds] of browser.sounds.entries()){
  assert.equal(sounds.length,8,`category ${category} has eight auditionable choices`);
  const recipes=sounds.map(s=>`${s.model}:${s.variant}`);
  assert.equal(new Set(recipes).size,8,`category ${category} must not recycle four machine/variant recipes`);
}
assert.deepEqual(Array.from(browser.sounds[0],s=>s.model),[0,1,2,3,0,1,2,3]);
assert.equal(browser.sounds[0][4].variant,1,'second half of kick browser uses a distinct circuit variant');
assert.equal(browser.sounds[4][7].model,14,'glitch category offers additional non-glitch metallic/physical voices');
assert.equal(browser.names[5],'MATTER / MOTION','physical events have a readable category name');
assert.deepEqual(Array.from(browser.sounds[5],s=>s.model),[0,1,2,3,4,5,7,13]);
assert.equal(browser.engines[11],'IMPACT LAB','physical-action synth has a concise engine name');
assert.equal(browser.category(13,0,11),5,'the Impact Lab returns to its own sound category');
assert.equal(browser.nearest(5,13),7,'browser can focus a selected water-entry object');
console.log('drum browser has six categories with eight distinct machine/variant recipes each');
