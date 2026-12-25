const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Node{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.className='';this.textContent='';this.value='';}
  append(...nodes){for(const node of nodes)if(node){node.parentNode=this;this.children.push(node);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  setAttribute(key,value){this.attributes[key]=String(value);}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(child=>child!==this);}
  querySelector(selector){const match=n=>selector[0]==='.'?n.className.split(/\s+/).includes(selector.slice(1)):selector[0]==='['?Object.hasOwn(n.dataset,selector.slice(1,-1).replace(/^data-/,'').replace(/-([a-z])/g,(_,c)=>c.toUpperCase())):false;for(const child of this.children){if(match(child))return child;const found=child.querySelector(selector);if(found)return found;}return null;}
  scrollIntoView(){}
}
const root=new Node('section'),masterRows=Array.from({length:16},()=>[-1,0,0,0]);masterRows[0]=[0,16,.65,.12];
const audioCalls=[],videoCalls=[];
const window={aftertimeMasterMod:{snapshot:()=>masterRows,sourceNames:['LFO 1'],targetNames:Array.from({length:20},(_,i)=>i===16?'Filter cutoff':'Target '+i),addRoute:(...args)=>{audioCalls.push(args);return true;}},
  aftertimeSidechain:{snapshot:()=>[[2,7,0,1,.5,.1,.2],[-1,-1,0,0,0,0,0]]},
  aftertimeVideoMod:{sourceNames:['Video LFO 1'],targets:{hue:'Field / color'},addRoute:(...args)=>{videoCalls.push(args);return true;},state:{routes:[{enabled:true,from:0,to:'hue',amount:-.4,lag:.05}]}}};
const document={createElement:tag=>new Node(tag),createElementNS:(ns,tag)=>new Node(tag)};
vm.runInNewContext(fs.readFileSync('src/overtake/aftertime_oracle/patchbay.js','utf8'),{window,document,String,Number,Math,Array});
window.aftertimePatchbay.mount(root);
const insertRows=Array.from({length:16},()=>[0,.5,.5,.5,.35,.4]);insertRows[1][0]=4;
window.aftertimePatchbay.sync({mixer_data:'0.5,0,0|0.5,0,1|0.5,0,2|0.5,1,0',oracle_sends:'0.2,0,0,0,0,0,0,0',insert_configs:insertRows.map(x=>x.join(',')).join('|')});
const collect=(node,out=[])=>{out.push(node);node.children.forEach(child=>collect(child,out));return out;};
let nodes=collect(root);assert.equal(nodes.filter(n=>n.className==='patch-cable').length,7);
assert(nodes.some(n=>n.textContent==='LFO 1'));assert(nodes.some(n=>n.textContent==='TRACK 3 / PAD 8'));
assert(nodes.some(n=>n.textContent==='Video LFO 1'));assert.equal(root.querySelector('[data-patch-status]').textContent,'7 LIVE CABLES');
assert(nodes.some(n=>n.textContent==='TRACK 3')&&nodes.some(n=>n.textContent==='RETURN B'));
assert(nodes.some(n=>n.textContent.includes('INSERTS FX2 DELAY')&&n.textContent.includes('SEND A 20%')));
const buttons=nodes.filter(n=>n.tagName==='button');
const audioBuilder=nodes.find(n=>n.className==='patch-builder'&&n.dataset.kind==='audio');
const audioSelects=collect(audioBuilder).filter(n=>n.tagName==='select');audioSelects[0].value='0';audioSelects[1].value='16';
buttons.find(n=>n.textContent==='CONNECT CABLE'&&n.parentNode.parentNode.dataset.kind==='audio').onclick();
assert.deepEqual(audioCalls[0],[0,16,.5,.04]);
const videoBuilder=nodes.find(n=>n.className==='patch-builder'&&n.dataset.kind==='visual');
const videoSelects=collect(videoBuilder).filter(n=>n.tagName==='select');videoSelects[0].value='0';videoSelects[1].value='0';
buttons.find(n=>n.textContent==='CONNECT CABLE'&&n.parentNode.parentNode.dataset.kind==='visual').onclick();
assert.deepEqual(videoCalls[0],[0,'hue',.5,.05]);
masterRows[0]=[-1,0,0,0];window.aftertimePatchbay.refresh();nodes=collect(root);
assert.equal(nodes.filter(n=>n.className==='patch-cable').length,6);
console.log('Patch Bay maps track signal flow, insert FX, sends and creates modulation cables');
