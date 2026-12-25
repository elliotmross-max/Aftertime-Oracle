const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../src/overtake/aftertime_oracle/drum-browser.js'),'utf8');
const ctx={globalThis:{}};
vm.runInNewContext(source,ctx);
const browser=ctx.globalThis.aftertimeDrumBrowser;
assert.equal(browser.sounds.length,5,'five clear drum sound categories');
for(const [category,sounds] of browser.sounds.entries()){
  assert.equal(sounds.length,8,`category ${category} has eight auditionable choices`);
  const recipes=sounds.map(s=>`${s.model}:${s.variant}`);
  assert.equal(new Set(recipes).size,8,`category ${category} must not recycle four machine/variant recipes`);
}
assert.deepEqual(Array.from(browser.sounds[0],s=>s.model),[0,1,2,3,0,1,2,3]);
assert.equal(browser.sounds[0][4].variant,1,'second half of kick browser uses a distinct circuit variant');
assert.equal(browser.sounds[4][7].model,14,'glitch category offers additional non-glitch metallic/physical voices');
console.log('drum browser has five categories with eight distinct machine/variant recipes each');
