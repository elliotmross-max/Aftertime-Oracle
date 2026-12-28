const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const base=path.join(__dirname,'../src/overtake/aftertime_oracle');
const context={};
vm.runInNewContext(fs.readFileSync(path.join(base,'parameter-pages.js'),'utf8'),context);
vm.runInNewContext(fs.readFileSync(path.join(base,'move-focus.js'),'utf8'),context);
const map=context.aftertimeMoveFocus;
const pages=context.aftertimeSynthPages;
for(const page of pages){
  assert.deepEqual(JSON.parse(JSON.stringify(map.keysForPage(page.id))),JSON.parse(JSON.stringify(page.keys)),`page ${page.name} resolves its physical encoder order`);
  for(const [focus,key] of page.keys.entries()){
    const expected=pages.find(candidate=>candidate.keys.includes(key));
    if(expected===page)assert.deepEqual(JSON.parse(JSON.stringify(map.pageForParameter(key))),{page:page.id,focus},`${key} returns to the same Move encoder`);
  }
}
assert.deepEqual(JSON.parse(JSON.stringify(map.pageForParameter('pad_env_release'))),{page:68,focus:4});
assert.deepEqual(JSON.parse(JSON.stringify(map.pageForParameter('pad_lfo_retrigger'))),{page:69,focus:7});
assert.deepEqual(JSON.parse(JSON.stringify(map.pageForParameter('pad_filter_mode',{drum:true}))),{page:0,focus:2});
assert.deepEqual(JSON.parse(JSON.stringify(map.pageForParameter('voice_mode'))),{page:26,focus:0},'synth voice mode must not be mistaken for an indexed drum voice');
assert.deepEqual(JSON.parse(JSON.stringify(map.pageForParameter('voice_pitch_42'))),{page:6,focus:1},'indexed drum pitch follows to the selected pad tune encoder');
assert.deepEqual(JSON.parse(JSON.stringify(map.keysForPage(0,1))),JSON.parse(JSON.stringify(context.aftertimeDrumGlobalPage.keys)));
assert.equal(map.remotePageForMove(49,0),'video');
assert.equal(map.remotePageForMove(5,0),'video','Move display controls follow to Stargate');
assert.equal(map.remotePageForMove(56,0),'video','Move display settings follow to Stargate');
assert.equal(map.remotePageForMove(55,0),'scope','spectrum display follows to the audio scope');
assert.equal(map.remotePageForMove(47,0),'play','master performance macros follow to audio performance');
assert.equal(map.remotePageForMove(48,0),'video','visual performance macros follow to visual performance');
assert.equal(map.remotePageForMove(7,0),'play','audio effect page follows to master effects');
assert.equal(map.remotePageForMove(33,0),'play','track insert page follows to the effect controls');
assert.equal(map.remotePageForMove(0,1),'sequence','drum global controls live with the drum editor');
assert.equal(map.remotePageForMove(68,1),'sequence');
assert.equal(map.remotePageForMove(28,0),'synth');
assert.equal(map.keysForPage(25)[0],'waveform');
const c=fs.readFileSync(path.join(base,'dsp/aftertime_oracle_dsp.c'),'utf8');
assert.match(c,/if\(!strcmp\(key,"ui_page"\)\)/);
assert.ok(c.includes('\\"ui_page\\":\\"%d\\",\\"ui_focus\\":\\"%d\\"'));
const remote=fs.readFileSync(path.join(base,'remote-studio.js'),'utf8');
assert.match(remote,/FOLLOW MOVE/);
assert.match(remote,/SHOW ON MOVE/);
assert.match(remote,/focusControlFromMove/);
assert.match(remote,/moveFocusChanged=movePage!==lastObservedMovePage\|\|moveFocus!==lastObservedMoveFocus/,'focus changes on the same Move page must follow into Remote Studio');
assert.match(remote,/keysForPage\(page,trackMode\)/,'Move follow must resolve the selected track context');
assert.match(remote,/performanceMacro=target\.closest\('\[data-performance-macro\]'\)/,'performance macro controls can be sent back to their Move bank');
assert.match(remote,/page===47\|\|page===48/,'performance macro focus has a dedicated Move-to-browser route');
const perf=fs.readFileSync(path.join(base,'performance-fx.js'),'utf8');
assert.match(perf,/dataset\.performanceKind/);assert.match(perf,/dataset\.performanceMacro/);
console.log('Move encoder banks, drum/synth context, visual/performance routing and two-way focus passed');
