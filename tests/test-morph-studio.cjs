const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/overtake/aftertime_oracle/morph-studio.js'),'utf8');

class Node{
  constructor(tag){
    this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.attributes={};this.style={};
    this.value='';this.className='';this.textContent='';this.disabled=false;
    this.classList={
      add:name=>{if(!this.classList.contains(name))this.className=(this.className+' '+name).trim();},
      contains:name=>this.className.split(/\s+/).includes(name),
      toggle:(name,on)=>{const yes=on===undefined?!this.classList.contains(name):on;if(yes)this.classList.add(name);else this.className=this.className.split(/\s+/).filter(x=>x!==name).join(' ');return yes;}
    };
  }
  append(...nodes){for(const node of nodes){if(node){node.parentNode=this;this.children.push(node);}}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  setAttribute(name,value){this.attributes[name]=String(value);}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  querySelectorAll(selector){
    const result=[],match=node=>selector[0]==='.'?node.classList.contains(selector.slice(1)):node.tagName===selector.toUpperCase();
    const walk=node=>{for(const child of node.children){if(match(child))result.push(child);walk(child);}};walk(this);return result;
  }
}
const document={activeElement:null,createElement:tag=>new Node(tag)};
const root=new Node('main'),sent=[],timers=[];
const api={send:(key,value)=>sent.push([key,String(value)]),track:()=>2,mode:()=>0,
  status:()=>"255,0.0000,0.0000",weights:()=>"2,0,0,0,0,0,0,0,0"};
const window={};
vm.runInNewContext(source,{window,document,performance:{now:()=>100},setInterval:fn=>{timers.push(fn);return timers.length;},
  globalThis:{aftertimeTonalMorph:{voices:[],kits:[]}},Number,Math,String,Array,Object,JSON});
window.aftertimeMorph.mountAudio(root,api);
const buttons=root.querySelectorAll('button');
assert.equal(buttons.filter(b=>b.textContent==='RANDOMIZE 8 VARIATIONS').length,1,'the audio morpher has one clear randomize action');
assert.equal(root.querySelectorAll('input').length,8,'all eight variation levels are exposed');
assert.equal(root.querySelectorAll('.morph-orbit-anchor').length,8,'the spectrum orbit labels all eight variations');
assert.match(root.querySelector('section').children[1].textContent,/pitch, notes and sequence stay fixed/i);
buttons.find(b=>b.textContent==='RANDOMIZE 8 VARIATIONS').onclick();
assert.deepEqual(sent.splice(0),[['morph_randomize','1']],'randomize creates eight variations from the current sound');
const levels=root.querySelectorAll('input');levels[7].value='.73';levels[7].oninput();
assert.deepEqual(sent.splice(0),[['morph_weight_7','.73']],'variation eight is directly blended by its own amount control');
assert.equal(root.querySelectorAll('button').some(b=>/CAPTURE|LOAD \+ RECALL|FILL 8/.test(b.textContent)),false,
  'the primary workflow no longer asks the user to fill or capture eight presets manually');
timers[0]();assert.match(root.querySelectorAll('p').at(-1).textContent,/TRACK 3 · SYNTH · 8\/8 VARIATIONS/);
console.log('Instrument morph randomizer, eight variation controls and accessible status passed');
