const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
const html=fs.readFileSync(path.join(root,'web_ui.html'),'utf8');
const studio=fs.readFileSync(path.join(root,'remote-studio.js'),'utf8');
const css=fs.readFileSync(path.join(root,'module-panels.css'),'utf8');
const gearCss=fs.readFileSync(path.join(root,'studio-gear-library.css'),'utf8');
const gearSource=fs.readFileSync(path.join(root,'studio-gear-library.js'),'utf8');
const presetSource=fs.readFileSync(path.join(root,'preset-library.js'),'utf8');
const source=fs.readFileSync(path.join(root,'module-panels.js'),'utf8');
const gearWindow={};
vm.runInNewContext(gearSource,{window:gearWindow,Number,Math,String,Array,Object});
const gear=gearWindow.aftertimeStudioGearLibrary;
const presetWindow={};
vm.runInNewContext(presetSource,{window:presetWindow,Math,Number,String,Array,Object,Float32Array,Uint8Array});
vm.runInNewContext(gearSource,{window:presetWindow,Math,Number,String,Array,Object});
assert.equal(presetWindow.aftertimePresets.voices.length,644,'Vault, historical profiles, and the drone family join the standard browser and Move factory bank');
assert.ok(gear.devices.filter(d=>d.kind==='kit').every(d=>presetWindow.aftertimePresets.kits.some(kit=>kit[0]===d.kitName)),'every Vault kit resolves to a real factory kit');
assert.ok(gear.devices.length>=45,'Studio Vault contains a substantial curated device set');
assert.equal(new Set(gear.devices.map(d=>d.id)).size,gear.devices.length,'Studio Vault IDs are unique');
assert.ok(gear.devices.filter(d=>d.kind==='synth').every(d=>d.pages.every(page=>page[1].length<=8)),'synth pages fit the Move encoder bank');
assert.ok(gear.devices.filter(d=>d.kind==='rig').every(d=>d.chain.length<=4),'amp and strip rigs fit the four available insert slots');
assert.equal(gear.devices.filter(d=>d.kind==='rig'&&d.family.startsWith('FX /')).length,8,'new compound studio FX profiles are available');
assert.ok(gear.devices.filter(d=>d.kind==='rig'&&d.family.startsWith('FX /')).every(d=>d.chain.every(stage=>stage[0]>=1&&stage[0]<=27)),'new FX rigs use supported insert DSP types');
assert.ok(gear.devices.filter(d=>d.kind==='insert').every(d=>d.chain[0][0]>=1&&d.chain[0][0]<=27),'insert profiles use supported DSP types');
assert.equal(gear.devices.filter(d=>d.kind==='kit').length,6);
assert.ok(gear.devices.some(d=>d.kind==='sampler'&&gear.categoryFor(d)==='SAMPLER / BREAKS'),'sampler is a separate browser instrument category');
assert.ok(gear.devices.some(d=>d.kind==='midi-fx'&&gear.categoryFor(d)==='MIDI FX'),'MIDI note tools have their own category');
assert.ok(gear.categories.includes('SYNTH INSTRUMENTS')&&gear.categories.includes('DRUM KITS')&&gear.categories.includes('INSERT FX')&&gear.categories.includes('RETURNS / MASTER'),'browser separates instruments, kits and effect routing');
assert.match(gear.devices.find(d=>d.kind==='sampler').description,/separate from the synthesized drum engine/);
const window={};
const document={readyState:'loading',addEventListener(){}};
vm.runInNewContext(source,{window,document,URL,URLSearchParams,Number,Math,String,Array,Object});
const profiles=window.aftertimeModulePanels.profiles;
assert.deepEqual(Object.keys(profiles).sort(),['dubstarmoonicon','gematria','moonds800','moonivibe']);
for(const id of Object.keys(profiles)){
  assert.ok(profiles[id].pages.length>=2,`${id} has parameter sections`);
  assert.ok(profiles[id].pages.every(page=>page[1].length<=8),`${id} follows the Move eight-encoder bank`);
}
assert.match(html,/id="page-modules"/);
assert.match(html,/module-panels\.css/);
assert.match(html,/module-panels\.js/);
assert.match(html,/studio-gear-library\.css/);
assert.match(html,/studio-gear-library\.js/);
assert.match(studio,/\['modules','INSTRUMENTS \/ DRUM ENGINES'\]/,'synth browser includes melodic instruments and synthesized drum engines under one work area');
assert.doesNotMatch(studio,/\{id:'drum',label:'DRUM'/,'drums do not take a separate top-level work area');
assert.match(studio,/aftertimeModuleBridge=\{values,send,sendKey,openPage:openStudioPage\}/);
assert.match(studio,/aftertimeModulePanels\?\.sync\(values\)/);
assert.match(source,/searchParams\.set\('modulePanel',id\)/);
assert.match(source,/\['synth','SYNTH INSTRUMENTS'\],\['effect','AUDIO EFFECTS'\]/);
assert.match(source,/MAIN \/ PERFORMANCE/);
assert.doesNotMatch(source,/\['ROOT'/);
assert.match(source,/send\('oracle_return_'\+bus/);
assert.match(source,/send\('oracle_color_'\+bus/);
assert.match(source,/send\(key,options\?Math\.round\(mapped\):clamp\(v,min,max\)\)/);
assert.match(profiles.moonds800.note,/DSP engine itself is not loaded/);
assert.match(profiles.dubstarmoonicon.note,/DSP engine itself is not loaded/);
assert.match(profiles.moonivibe.note,/MooniVibe inside the selected shared return/);
assert.match(profiles.gematria.note,/not fully ported/);
assert.match(css,/body\.module-interface-popout/);
assert.match(css,/@media\(max-width:860px\)/);
class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.dataset={};this.attributes={};this.value='';this.className='';this.textContent='';this.classList={add:n=>{if(!this.classList.contains(n))this.className=(this.className+' '+n).trim();},contains:n=>this.className.split(/\s+/).includes(n),toggle:(n,on)=>{const yes=on===undefined?!this.classList.contains(n):on;if(yes)this.classList.add(n);else this.className=this.className.split(/\s+/).filter(x=>x!==n).join(' ');return yes;}};}
  append(...nodes){for(const node of nodes){if(!node)continue;node.parentNode=this;this.children.push(node);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  setAttribute(name,value){this.attributes[name]=String(value);}
  contains(target){return this===target||this.children.some(child=>child.contains(target));}
  querySelector(selector){const match=n=>selector[0]==='.'?n.classList.contains(selector.slice(1)):selector==='[data-load-status]'?n.dataset.loadStatus!==undefined:false;for(const child of this.children){if(match(child))return child;const found=child.querySelector(selector);if(found)return found;}return null;}
  before(node){this.beforeNode=node;}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(child=>child!==this);}
}
const moduleHost=new Node('section');
const kitNames=['EARLY DIGITAL RHYTHMS / Tight','LO-FI SYNTH RACK / Tight','HYBRID STAGE / Tight','MODAL OBJECTS / Tight','CIRCUIT BENT / Tight','ROOM OF METAL / Tight'];
const mountedWindow={location:{href:'http://move.local:7700/remote-ui?schwungStandalone=1'},aftertimePresets:{kits:kitNames.map(name=>[name]),voices:[]},aftertimeModuleBridge:{values:{track_select:0,rack_types:'SSDD',oracle_returns:'0,0.65,0.5,0.55,0.45,0.5,0.65,0.7,0.7|2,0.55,0.35,0.48,0.35,0.5,0.4,0.8,0.8',oracle_colors:'0.35,0.25,0.35|0.35,0.25,0.35'},sent:[],send(key,value){this.sent.push([key,value]);this.values[key]=Number(value);},openPage(page){this.page=page;}}};
const mountedDocument={readyState:'complete',activeElement:null,body:{classList:{add(){}}},title:'',getElementById(){return moduleHost;},createElement(tag){return new Node(tag);},querySelectorAll(){return [];}};
vm.runInNewContext(gearSource,{window:mountedWindow,document:mountedDocument,URL,URLSearchParams,Number,Math,String,Array,Object});
vm.runInNewContext(source,{window:mountedWindow,document:mountedDocument,URL,URLSearchParams,Number,Math,String,Array,Object});
assert.equal(moduleHost.dataset.active,'moonds800');
const collect=(node,tag,out=[])=>{if(node.tagName===tag)out.push(node);node.children.forEach(child=>collect(child,tag,out));return out;};
assert.equal(collect(moduleHost,'DETAILS').length,3,'synth, effect and Studio Vault sections fold independently');
assert.match(gearCss,/skin-walnut/);
assert.match(gearCss,/skin-ceramic/);
assert.match(gearCss,/max-width:540px/);
const selects=collect(moduleHost,'SELECT');assert.ok(selects.length>0);
selects[0].value='2';selects[0].onchange();
assert.deepEqual(mountedWindow.aftertimeModuleBridge.sent.at(-1),['waveform',2]);
const profileTab=collect(moduleHost,'BUTTON').find(button=>button.dataset.profile==='moonivibe');assert.ok(profileTab);
profileTab.onclick();assert.equal(moduleHost.dataset.active,'moonivibe');
const ranges=collect(moduleHost,'INPUT');assert.ok(ranges.length>0);ranges[0].value='.8';ranges[0].oninput();
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key])=>key==='oracle_return_0'));
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key])=>key==='oracle_color_0'));
const kitCard=collect(moduleHost,'BUTTON').find(button=>button.dataset.gearId==='kit-modal-objects-tight');assert.ok(kitCard,'physical-percussion card is present');
kitCard.onclick();
collect(moduleHost,'BUTTON').find(button=>button.className==='vault-load').onclick();
const expectedKit=mountedWindow.aftertimePresets.kits.findIndex(kit=>kit[0]==='MODAL OBJECTS / Tight');
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key,value])=>key==='kit_preset'&&value===expectedKit),'vault kit loads its matching factory kit');
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key,value])=>key==='track_mode'&&value===1),'vault kit switches the selected instrument to drums');
const selectVaultCard=id=>collect(moduleHost,'BUTTON').find(button=>button.dataset.gearId===id);
selectVaultCard('amber-filter').onclick();collect(moduleHost,'BUTTON').find(button=>button.className==='vault-load').onclick();
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key])=>key==='insert_0_0'),'track insert profile is routed to the selected track and insert slot');
selectVaultCard('return-clock-grain').onclick();collect(moduleHost,'BUTTON').find(button=>button.className==='vault-load').onclick();
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key])=>key==='oracle_return_0'),'return profile writes to the selected shared bus');
selectVaultCard('master-night-print').onclick();collect(moduleHost,'BUTTON').find(button=>button.className==='vault-load').onclick();
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key])=>key==='mastering_param_32'),'master curve enables the master EQ');
selectVaultCard('selenite-poly').onclick();collect(moduleHost,'BUTTON').find(button=>button.className==='vault-load').onclick();
const vaultVoiceIndex=mountedWindow.aftertimePresets.voices.findIndex(voice=>voice[0]==='ANALOG POLY / Selenite Poly');
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key,value])=>key==='synth_preset'&&value===vaultVoiceIndex),'Vault synth loads through the standard preset browser index');
console.log('module control surfaces and pop-out routes OK');
