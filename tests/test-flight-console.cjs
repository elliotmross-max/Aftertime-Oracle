const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
class Element{
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.options=this.children;this.dataset={};this.style={};this.listeners={};this.value='';this.checked=false;this.hidden=false;}
  add(child){this.children.push(child);}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=[...nodes];}
  addEventListener(type,fn){this.listeners[type]=fn;}
  getBoundingClientRect(){return {left:0,top:0,width:720,height:360};}
  getContext(){return canvasContext;}
}
const canvasContext=new Proxy({getImageData:()=>({data:new Uint8ClampedArray(720*360*4)}),createImageData:()=>({data:new Uint8ClampedArray(360*360*4)})},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});
class Option{constructor(text,value){this.text=text;this.textContent=text;this.value=value;}}
const keys=['map','read','enable','auto','activity','mode','perspective','view','pose','pitch','roll','zoom','detail','forward','reset','heading','speed','alt','year','weather'];
const nodes=new Map(keys.map(k=>[k,new Element(k==='map'?'canvas':'input')]));
const controls=new Element('div'),rootNode={innerHTML:'',querySelector(selector){if(selector==='.flight-controls')return controls;const key=selector.match(/^\[data-(.+)\]$/)?.[1];return nodes.get(key)||null;}};
const worldUpdates=[];
const window={aftertimeLand:[],aftertimeLocations:{resolve:(_lat,_lon,land)=>({family:land?'Grassland':'Ocean',name:'Earth'})},aftertimeTimeTravel:{follow(){}}};
const document={activeElement:null,createElement:tag=>new Element(tag)};
const sandbox={window,document,Option,Math,Date,URLSearchParams,fetch:async()=>({ok:true,json:async()=>({current:{weather_code:0}})}),setInterval(){}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,'flight-console.js'),'utf8'),sandbox,{filename:'flight-console.js'});
const flight=window.aftertimeFlight;
flight.mount(rootNode,{scene:(type,seed,details)=>worldUpdates.push({type,seed,details})});
for(const name of ['Flying','Driving','Riding','Underwater','Underground','Space','Lunar','Exploring'])assert(flight.activities[name],name+' has a Travel category');
assert.deepEqual(Array.from(nodes.get('activity').children,x=>x.value),['Flying','Driving','Riding','Underwater','Underground','Space','Lunar','Exploring']);
for(const [activity,expectedMode,expectedLayer] of [['Flying','aircraft','aircraft'],['Driving','drive','drive'],['Riding','horse','horse'],['Underwater','submarine','submarine'],['Underground','underground','underground'],['Space','space','space']]){
  const select=nodes.get('activity');select.value=activity;select.onchange();
  assert.equal(flight.state.mode,expectedMode,activity+' selects the expected craft');
  assert.equal(flight.state.enabled,true,activity+' enables the scene');
  assert.equal(flight.layer(),expectedLayer,activity+' selects the right renderer');
  flight.tick(Date.now()+1000);
  assert.equal(worldUpdates.at(-1)?.type,'procedural',activity+' updates Stargate');
}
assert.equal(flight.layer.call(null),flight.layer(),'layer mapping stays available');
const pages=fs.readFileSync(path.join(root,'stargate-pages.js'),'utf8');
assert.match(pages,/\['TRAVEL',\s*\['TRAVEL'\]\]/,'Travel is a top-level Stargate section');
console.log('Travel section visibility, activity selection and scene activation passed');
