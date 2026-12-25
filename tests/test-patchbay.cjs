const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Node{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.className='';this.textContent='';this.value='';this.style={setProperty:(key,value)=>{this.style[key]=String(value);}};
    this.classList={add:name=>{if(!this.className.split(/\s+/).includes(name))this.className=(this.className+' '+name).trim();},remove:name=>{this.className=this.className.split(/\s+/).filter(x=>x!==name).join(' ');},toggle:(name,on)=>{const enabled=on===undefined?!this.className.split(/\s+/).includes(name):Boolean(on);if(enabled)this.classList.add(name);else this.classList.remove(name);return enabled;}};}
  append(...nodes){for(const node of nodes)if(node){node.parentNode=this;this.children.push(node);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  setAttribute(key,value){this.attributes[key]=String(value);}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(child=>child!==this);}
  getBoundingClientRect(){return{left:10,top:10,width:240,height:120};}
  querySelector(selector){const match=n=>selector[0]==='.'?n.className.split(/\s+/).includes(selector.slice(1)):selector[0]==='['?Object.hasOwn(n.dataset,selector.slice(1,-1).replace(/^data-/,'').replace(/-([a-z])/g,(_,c)=>c.toUpperCase())):false;for(const child of this.children){if(match(child))return child;const found=child.querySelector(selector);if(found)return found;}return null;}
  scrollIntoView(){}
}
const root=new Node('section'),masterRows=Array.from({length:16},()=>[-1,0,0,0]);masterRows[0]=[0,16,.65,.12];
const audioCalls=[],videoCalls=[];
const window={aftertimeMasterMod:{snapshot:()=>masterRows,sourceNames:['LFO 1','Envelope 1'],targetNames:Array.from({length:20},(_,i)=>i===16?'Filter cutoff':i===17?'Filter resonance':'Target '+i),addRoute:(...args)=>{audioCalls.push(args);return true;}},
  aftertimeSidechain:{snapshot:()=>[[2,7,0,1,.5,.1,.2],[-1,-1,0,0,0,0,0]]},
  aftertimeVideoMod:{sourceNames:['Video LFO 1'],targets:{hue:'Field / color'},addRoute:(...args)=>{videoCalls.push(args);return true;},state:{routes:[{enabled:true,from:0,to:'hue',amount:-.4,lag:.05}]}}};
const document={createElement:tag=>new Node(tag),createElementNS:(ns,tag)=>new Node(tag)};
vm.runInNewContext(fs.readFileSync('src/overtake/aftertime_oracle/patchbay.js','utf8'),{window,document,String,Number,Math,Array});
window.aftertimePatchbay.mount(root);
const insertRows=Array.from({length:16},()=>[0,.5,.5,.5,.35,.4]);insertRows[1][0]=4;insertRows[2][0]=20;
window.aftertimePatchbay.sync({mixer_data:'0.5,0,0|0.5,0,1|0.5,0,2|0.5,1,0',oracle_sends:'0.2,0,0,0,0,0,0,0',insert_configs:insertRows.map(x=>x.join(',')).join('|')});
const collect=(node,out=[])=>{out.push(node);node.children.forEach(child=>collect(child,out));return out;};
let nodes=collect(root);assert.equal(nodes.filter(n=>n.className==='patch-cable').length,7);
assert(nodes.some(n=>n.textContent==='LFO 1'));assert(nodes.some(n=>n.textContent==='TRACK 3 / PAD 8'));
assert(nodes.some(n=>n.textContent==='Video LFO 1'));assert.equal(root.querySelector('[data-patch-status]').textContent,'7 LIVE CABLES');
assert(nodes.some(n=>n.textContent==='TRACK 3')&&nodes.some(n=>n.textContent==='RETURN B'));
assert(nodes.some(n=>n.textContent.includes('INSERTS FX2 DELAY')&&n.textContent.includes('SEND A 20%')));
assert(nodes.some(n=>n.textContent.includes('CHANNEL STRIP / CLEAN')));
const audioBuilder=nodes.find(n=>n.className==='patch-builder'&&n.dataset.kind==='audio');
const audioOutput=collect(audioBuilder).find(n=>n.dataset.patchSource==='0'),audioInput=collect(audioBuilder).find(n=>n.dataset.patchInput==='16');
const audioDepth=collect(audioBuilder).find(n=>n.tagName==='input');audioDepth.value='.25';audioDepth.oninput();
audioOutput.onpointerdown({clientX:20,clientY:20});audioBuilder.querySelector('.patch-jack-board').onpointermove({clientX:180,clientY:70});
const liveWire=collect(audioBuilder).find(n=>n.className==='patch-wire-preview');assert.equal(liveWire.style.display,'block');
audioBuilder.querySelector('.patch-jack-board').onpointerup({target:audioInput,clientX:180,clientY:70});
assert.deepEqual(audioCalls[0],[0,16,.25,.04]);
const audioSelects=collect(audioBuilder).filter(n=>n.tagName==='select');audioSelects[0].value='1';collect(audioBuilder).find(n=>n.textContent==='ADD OUTPUT').onclick();audioSelects[1].value='17';collect(audioBuilder).find(n=>n.textContent==='ADD INPUT').onclick();
const secondOutput=collect(audioBuilder).find(n=>n.dataset.patchSource==='1'),secondInput=collect(audioBuilder).find(n=>n.dataset.patchInput==='17');
assert(secondOutput&&secondInput);assert.notEqual(audioOutput.parentNode.style['--cable-color'],secondOutput.parentNode.style['--cable-color']);
secondOutput.onclick();secondInput.onclick();assert.deepEqual(audioCalls[1],[1,17,.25,.04]);
const videoBuilder=nodes.find(n=>n.className==='patch-builder'&&n.dataset.kind==='visual');
const videoOutput=collect(videoBuilder).find(n=>n.dataset.patchSource==='0'),videoInput=collect(videoBuilder).find(n=>n.dataset.patchInput==='0');
videoOutput.onclick();assert(videoOutput.className.includes('is-armed'));videoInput.onclick();
assert.deepEqual(videoCalls[0],[0,'hue',.5,.05]);
masterRows[0]=[-1,0,0,0];window.aftertimePatchbay.refresh();nodes=collect(root);
assert.equal(nodes.filter(n=>n.className==='patch-cable').length,6);
console.log('Patch Bay maps signal flow and creates click-to-patch and drag-to-patch audio/Stargate cables');
