const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/overtake/aftertime_oracle/art-direction.js'),'utf8');
class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attributes={};this.handlers={};this.value='';this.textContent='';this.className='';this.classList={add:n=>{this.className+=' '+n}};}
  append(...nodes){this.children.push(...nodes)} replaceChildren(...nodes){this.children=[...nodes]}
  setAttribute(k,v){this.attributes[k]=String(v)} addEventListener(k,fn){this.handlers[k]=fn} dispatchEvent(e){this.handlers[e.type]?.(e)}
}
const root=new Node('section'),document={createElement:t=>new Node(t)};
const store=new Map();const window={};
vm.runInNewContext(source,{window,document,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))},Math,Number,JSON,Set,Event});
const art=window.aftertimeArtDirection;
assert.equal(art.influences.length,16,'historical, painterly, graffiti and schematic visual languages are selectable');
for(const token of ['GLOBAL ANCIENT ARCHIVE','MONET / BROKEN LIGHT','BANKSY / STENCIL & SHADOW','BASQUIAT / GESTURAL GLYPHS','POLLOCK / ALL-OVER GESTURE','O\'KEEFFE / ORGANIC CLOSE-UP','KASE 2 · DONDI · SHY 147 · SEEN · SKEME / LETTERFORM'])assert.ok(art.influences.some(row=>row[1]===token),token+' is represented as a visual influence');
for(const token of ['FLAMENCO / FOOT ACCENTS','TAP / RHYTHM FOOTWORK','CAPOEIRA / GINGA ARC','BREAKING / FLOOR ORBIT','HOUSE / CLUB FOOTWORK','SWING / PARTNER ARC','SALSA / PARTNER TURN','KHMER CLASSICAL / HAND LINE','BHARATANATYAM / GESTURE RHYTHM','FOLK PROCESSION / RING STEP','MECHANICAL / PISTON BODY'])assert.ok(art.dances.some(row=>row[1]===token),token+' is available as a tempo-driven motion study');
art.mount(root);
assert.equal(root.dataset.mounted,'1');
assert.equal(root.children.length,3,'the control face has a heading, accessible control grid and status');
const grid=root.children[1];
const selectRows=grid.children.filter(row=>row.children[1]?.tagName==='SELECT');
assert.equal(selectRows.length,3,'visual language, dance history and clock have separate controls');
const dance=selectRows[1].children[1];dance.value='breaking';dance.handlers.change();
const clock=selectRows[2].children[1];clock.value='beat';clock.handlers.change();
assert.equal(art.state.dance,'breaking');
assert.equal(JSON.parse(store.get('aftertime-art-direction-v1')).dance,'breaking','choices persist in the local UI');
function trace(tempo){
  const points=[];let last=[0,0];
  const ctx={save(){},restore(){},beginPath(){},moveTo(x,y){last=[x,y];points.push(['m',x,y])},lineTo(x,y){last=[x,y];points.push(['l',x,y])},stroke(){},fill(){},arc(){},ellipse(){},strokeRect(){},fillRect(){},fillText(){},translate(){},rotate(){}};
  art.draw(ctx,800,450,{frame:15,tempo,motion:.5,energy:.25});return points;
}
const slow=trace(60),fast=trace(120);
assert.ok(slow.length>20&&fast.length>20,'selected art and dance layers draw original marks');
assert.notDeepEqual(slow,fast,'dance motion phase follows master tempo');
art.randomize();
assert.ok(art.influences.some(row=>row[0]===art.state.influence));
assert.ok(art.dances.some(row=>row[0]===art.state.dance));
console.log('Art history, original visual marks, dance forms, persistence, tempo sync and randomization passed.');
