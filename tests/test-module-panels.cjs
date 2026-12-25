const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
const html=fs.readFileSync(path.join(root,'web_ui.html'),'utf8');
const studio=fs.readFileSync(path.join(root,'remote-studio.js'),'utf8');
const css=fs.readFileSync(path.join(root,'module-panels.css'),'utf8');
const source=fs.readFileSync(path.join(root,'module-panels.js'),'utf8');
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
assert.match(studio,/\['modules','MODULE DESK'\]/);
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
  querySelector(selector){const match=n=>selector[0]==='.'?n.classList.contains(selector.slice(1)):false;for(const child of this.children){if(match(child))return child;const found=child.querySelector(selector);if(found)return found;}return null;}
  before(node){this.beforeNode=node;}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(child=>child!==this);}
}
const moduleHost=new Node('section');
const mountedWindow={location:{href:'http://move.local:7700/remote-ui?schwungStandalone=1'},aftertimeModuleBridge:{values:{track_select:0,rack_types:'SSDD',oracle_returns:'0,0.65,0.5,0.55,0.45,0.5,0.65,0.7,0.7|2,0.55,0.35,0.48,0.35,0.5,0.4,0.8,0.8',oracle_colors:'0.35,0.25,0.35|0.35,0.25,0.35'},sent:[],send(key,value){this.sent.push([key,value]);this.values[key]=Number(value);},openPage(page){this.page=page;}}};
const mountedDocument={readyState:'complete',activeElement:null,body:{classList:{add(){}}},title:'',getElementById(){return moduleHost;},createElement(tag){return new Node(tag);},querySelectorAll(){return [];}};
vm.runInNewContext(source,{window:mountedWindow,document:mountedDocument,URL,URLSearchParams,Number,Math,String,Array,Object});
assert.equal(moduleHost.dataset.active,'moonds800');
const collect=(node,tag,out=[])=>{if(node.tagName===tag)out.push(node);node.children.forEach(child=>collect(child,tag,out));return out;};
assert.equal(collect(moduleHost,'DETAILS').length,2,'synth and effect selectors each fold as a group');
const selects=collect(moduleHost,'SELECT');assert.ok(selects.length>0);
selects[0].value='2';selects[0].onchange();
assert.deepEqual(mountedWindow.aftertimeModuleBridge.sent.at(-1),['waveform',2]);
const profileTab=collect(moduleHost,'BUTTON').find(button=>button.dataset.profile==='moonivibe');assert.ok(profileTab);
profileTab.onclick();assert.equal(moduleHost.dataset.active,'moonivibe');
const ranges=collect(moduleHost,'INPUT');assert.ok(ranges.length>0);ranges[0].value='.8';ranges[0].oninput();
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key])=>key==='oracle_return_0'));
assert.ok(mountedWindow.aftertimeModuleBridge.sent.some(([key])=>key==='oracle_color_0'));
console.log('module control surfaces and pop-out routes OK');
