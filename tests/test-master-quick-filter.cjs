const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');

class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.listeners={};this.attrs={};this.classList={values:new Set(),toggle:(name,on)=>on?this.classList.values.add(name):this.classList.values.delete(name)};this.value='';this.textContent='';this.dataset={};}
  append(...nodes){for(const node of nodes){if(!node)continue;node.parentNode=this;this.children.push(node);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  setAttribute(key,value){this.attrs[key]=String(value);}
  addEventListener(name,fn){this.listeners[name]=fn;}
}
const document={createElement(tag){return new Element(tag);}};
const window={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/overtake/aftertime_oracle/master-fx.js'),'utf8'),{window,document,Number,Math,String,Array,Object});
const root=new Element('section');
const values={master_filter_cut:.8,master_filter_res:.2,master_filter_mode:0,master_filter_mix:0};
const sent=[];
const refresh=window.aftertimeMasterFx.mountQuick(root,values,(key,value)=>{sent.push([key,value]);values[key]=value;});
const walk=node=>[node,...node.children.flatMap(walk)];
const nodes=walk(root);
assert.equal(root.children[0].textContent,'DJ MASTER FILTER');
const ranges=nodes.filter(node=>node.tagName==='INPUT');
assert.equal(ranges.length,2,'cutoff and resonance are visible directly in the quick strip');
ranges[0].value='.45';ranges[0].listeners.input();
assert.deepEqual(sent.at(-1),['master_filter_cut',.45]);
const mode=nodes.find(node=>node.tagName==='SELECT');
assert.equal(mode.children.length,8,'the filter offers the full eight-response circuit palette');
mode.value=String(2/3);mode.listeners.change();
assert.deepEqual(sent.at(-1),['master_filter_mode',2/3]);
const toggle=nodes.find(node=>node.tagName==='BUTTON');
toggle.listeners.click();
assert.deepEqual(sent.at(-1),['master_filter_mix',1]);
assert.equal(toggle.attrs['aria-pressed'],'true','filter state updates immediately after the toggle');
values.master_filter_mix=0;refresh(values);
assert.equal(toggle.attrs['aria-pressed'],'false','Move state can restore the bypass state');

const remote=fs.readFileSync(path.join(__dirname,'../src/overtake/aftertime_oracle/remote-studio.js'),'utf8');
assert.match(remote,/className='master-quick-strip'/,'quick filter is part of the visible Mixer page');
assert.match(remote,/mountQuick\(quickMasterRoot,values,send\)/,'quick filter controls share the normal parameter send path');
assert.match(remote,/updateMaster\?\.\(values\);updateQuickMaster\?\.\(values\)/,'Move updates are reflected in the quick filter');
console.log('Quick master filter controls, immediate state, and Move synchronization passed');
