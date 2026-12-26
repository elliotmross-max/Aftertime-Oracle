const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.listeners={};this.value='';this.textContent='';this.className='';
    this.classList={toggle:(name,on)=>{const parts=this.className.split(/\s+/).filter(Boolean),has=parts.includes(name),use=on===undefined?!has:!!on;if(use&&!has)parts.push(name);if(!use&&has)parts.splice(parts.indexOf(name),1);this.className=parts.join(' ');}};}
  append(...nodes){for(const node of nodes){node.parentNode=this;this.children.push(node);}}
  addEventListener(name,fn){(this.listeners[name]??=[]).push(fn);}
  fire(name){for(const fn of this.listeners[name]||[])fn({target:this});}
  contains(){return false;}
  querySelector(selector){const test=n=>selector==='strong'?n.tagName==='strong':selector==='output'?n.tagName==='output':false;for(const child of this.children){if(test(child))return child;const result=child.querySelector(selector);if(result)return result;}return null;}
  querySelectorAll(selector){const found=[];const walk=n=>{for(const child of n.children){if(selector==='[data-insert-control]'&&child.dataset.insertControl!==undefined)found.push(child);walk(child);}};walk(this);return found;}
}
const document={activeElement:null,createElement:tag=>new Element(tag)},window={};
vm.runInNewContext(fs.readFileSync('src/overtake/aftertime_oracle/track-inserts.js','utf8'),{window,document,Number,String,Set,Array});
const host=new Element('section'),sent=[];window.aftertimeInserts.mount(host,(key,value)=>sent.push([key,value]));
const selects=host.children.filter(n=>n.tagName==='label').map(n=>n.children[0]);
const type=selects[2];assert.equal(type.children[20].textContent,'STRIP / SOFT CLIP');
type.value='20';type.onchange();type.fire('change');
assert.equal(sent.at(-1)[0],'insert_0_0');assert.equal(sent.at(-1)[1].split(',')[0],'20');
assert(host.className.includes('channel-strip-active'));
const labels=host.querySelectorAll('[data-insert-control]');
assert.deepEqual(labels.map(n=>n.children[0].textContent),['BLEND','INPUT DRIVE','TONE TILT','COMP THRESHOLD','COMP RATIO']);
const input=labels[1].children[1];input.value='.8';input.fire('input');
assert(sent.at(-1)[1].split(',')[0]==='20'&&Number(sent.at(-1)[1].split(',')[2])===.8);
type.value='21';type.onchange();type.fire('change');
assert.equal(host.children.find(n=>n.className==='channel-strip-console').children[0].textContent,'STRIP  ›  INPUT COLOR  ›  TONE TILT  ›  WARM DRIVE  ›  LINKED COMP');
type.value='25';type.onchange();type.fire('change');
assert.equal(sent.at(-1)[1].split(',')[0],'25');
assert.deepEqual(labels.map(n=>n.children[0].textContent),['WET','WATER DEPTH','PRESSURE / EQ','BUBBLE RATE','BUOYANCY']);
assert.match(host.children[1].textContent,/vessel resonance/);
console.log('Track insert browser exposes three behavior-named strip curves and maps the labeled controls');
