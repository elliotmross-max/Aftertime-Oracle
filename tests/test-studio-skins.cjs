const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../src/overtake/aftertime_oracle/studio-skins.js'),'utf8');
const css=fs.readFileSync(require('node:path').join(__dirname,'../src/overtake/aftertime_oracle/studio-skins.css'),'utf8');
const site=fs.readFileSync(require('node:path').join(__dirname,'../docs/oracle-site/index.html'),'utf8');
const gallery=fs.readFileSync(require('node:path').join(__dirname,'../docs/oracle-site/interfaces.html'),'utf8');

class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.dataset={};this.handlers={};this.value='';this.textContent='';this.className='';
    this.classList={contains:name=>this.className.split(/\s+/).includes(name)};this.style={values:{},setProperty:(key,value)=>this.style.values[key]=value,removeProperty:key=>delete this.style.values[key]};}
  append(...items){this.children.push(...items);}
  prepend(item){this.children.unshift(item);}
  setAttribute(name,value){this.attributes[name]=String(value);}
  addEventListener(name,fn){this.handlers[name]=fn;}
  querySelector(selector){return selector==='.studio-skin-control'?this.children.find(n=>n.className==='studio-skin-control')||null:null;}
}
const body=new Node('body');body.classList.contains=()=>false;
const header=new Node('div');
const document={body,documentElement:new Node('html'),querySelector:s=>s==='.header-actions'?header:null,createElement:tag=>new Node(tag)};
const storage=new Map([['aftertime-remote-skin-v1','tape-deck'],['aftertime-remote-brightness-v1','115']]);
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))};
const themes={
  'tape-deck':{'--bg':'rgb(23, 19, 14)','--panel':'rgb(40, 35, 27)','--line':'rgb(121, 107, 79)','--ink':'rgb(241, 232, 212)','--muted':'rgb(180, 168, 141)','--cyan':'rgb(155, 202, 184)','--amber':'rgb(234, 179, 107)'},
  'liquid-light':{'--bg':'rgb(9, 7, 14)','--panel':'rgb(23, 16, 29)','--line':'rgb(91, 54, 93)','--ink':'rgb(245, 234, 250)','--muted':'rgb(188, 159, 196)','--cyan':'rgb(80, 229, 209)','--amber':'rgb(241, 195, 72)'}
};
const window={getComputedStyle:node=>({getPropertyValue:key=>(themes[node.dataset.oracleSkin]||{})[key]||''})};
vm.runInNewContext(source,{document,window,localStorage,Set,Math,Number});
assert.equal(body.dataset.oracleSkin,'tape-deck','saved skin is restored');
assert.equal(header.children.length,1,'skin selector is discoverable in the remote toolbar');
const menu=header.children[0],select=menu.children[0].children[0],brightness=menu.children[1].children[0];
assert.equal(select.attributes['aria-label'],'Remote Studio skin');
assert.equal(select.children.length,13,'the original hardware and four culture-led faceplates are available');
assert.equal(brightness.attributes['aria-label'],'Remote Studio interface brightness');
assert.equal(brightness.value,'115','saved interface brightness is restored');
assert.equal(body.style.values['--bg'],'rgb(58 54 50)','brightness is applied as low-cost theme colors, not a canvas filter');
select.value='liquid-light';select.handlers.change();
assert.equal(body.dataset.oracleSkin,'liquid-light');
assert.equal(storage.get('aftertime-remote-skin-v1'),'liquid-light');
brightness.value='90';brightness.handlers.input();brightness.handlers.change();
assert.equal(storage.get('aftertime-remote-brightness-v1'),'90');
assert.equal(body.style.values['--bg'],'rgb(8 6 13)','skin changes refresh the brightness-adjusted color base');
for(const skin of ['dub-console','vector-blueprint','clockwork-matrix']){
  assert.ok(source.includes(`['${skin}'`),`${skin} can be selected from the skin menu`);
  assert.ok(css.includes(`body[data-oracle-skin="${skin}"]`),`${skin} has its own low-cost faceplate styling`);
}
for(const skin of ['archive-folio','subway-yard','dance-floor','ink-stone']){
  assert.ok(source.includes(`['${skin}'`),`${skin} can be selected from the skin menu`);
  assert.ok(css.includes(`body[data-oracle-skin="${skin}"]`),`${skin} has a distinct hardware faceplate`);
}
assert.match(site,/href="interfaces\.html"/,'the GitHub Pages landing page links to the interface gallery');
for(const label of ['Dub Console','Vector Blueprint','Clockwork Matrix','Archive Folio','Subway Yard','Dance Floor','Ink / Stone'])assert.ok(gallery.includes(label),`${label} is documented in the hosted gallery`);
console.log('Remote Studio skin and brightness selection and persistence passed');
