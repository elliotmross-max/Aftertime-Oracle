import {MovePads,MoveSteps,MoveKnob1,MoveKnob8,MoveMainKnob,MoveMainButton,MoveBack,MoveShift,MoveMenu,LightGrey,White,MintGreen,DarkGrey,Blue} from '/data/UserData/schwung/shared/constants.mjs';
import {decodeDelta,setLED,setButtonLED} from '/data/UserData/schwung/shared/input_filter.mjs';

const scenes=['VEIL','TRACE','ECHO','BLOOM','LATTICE','WAVE','PRISM','VORTEX','SPECTRUM','CONTOUR','GLITCH','GHOST','RIPPLE','ORBIT','DUST','FRACTURE'];
const pages=[
  ['FIELD',['intensity','warp','blend','trail','motion','echo','hue','brightness']],
  ['GLOBAL FX',['vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase']],
  ['DISPLAY',['spectrum_mode','intensity','warp','trail','motion','hue','brightness','blend']]
];
let page=0,menu=false,shift=false,scene=0,values={},dirty=true,lastPoll=0,lastDraw=0,notice='',until=0;
const set=(k,v)=>{host_module_set_param(k,String(v));values[k]=v;dirty=true;};
function flash(s){notice=s;until=Date.now()+900;dirty=true;}
function choose(i){scene=i;set('scene',i);flash(scenes[i]);}
globalThis.onMidiMessageInternal=function(data){
  if(!data||data.length<3)return;
  const status=data[0]&0xf0,id=data[1],v=data[2];
  if(status===0xb0&&id===MoveShift){shift=v>0;dirty=true;return;}
  if(status===0xb0&&id===MoveBack&&v){if(menu)menu=false;else menu=true;dirty=true;return;}
  if(status===0xb0&&id===MoveMenu&&v){menu=!menu;dirty=true;return;}
  if(status===0xb0&&id===MoveMainButton&&v){menu=!menu;dirty=true;return;}
  if(status===0xb0&&id===MoveMainKnob){const d=decodeDelta(v);if(d){page=(page+Math.sign(d)+pages.length)%pages.length;menu=false;dirty=true;}return;}
  if(status===0xb0&&id>=MoveKnob1&&id<=MoveKnob8){
    const d=decodeDelta(v);if(!d)return;
    const k=pages[page][1][id-MoveKnob1],n=Math.max(0,Math.min(1,(Number(values[k])||0)+d/(shift?1024:127)));
    if(k==='spectrum_mode')set(k,Math.max(0,Math.min(8,(Number(values[k])||0)+Math.sign(d))));
    else if(k==='vfx_mode')set(k,Math.round(n*23)/23);
    else set(k,n);
    flash(k.replace(/_/g,' ').toUpperCase());return;
  }
  if(status===0x90&&v&&MovePads.includes(id)){choose(Math.floor(MovePads.indexOf(id)/2));return;}
  if((status===0x90||status===0xb0)&&v&&MoveSteps.includes(id)){
    set('vfx_mode',MoveSteps.indexOf(id)/23);flash('FX '+(MoveSteps.indexOf(id)+1));return;
  }
};
globalThis.onMidiMessageExternal=function(){};
globalThis.init=function(){dirty=true;};
globalThis.tick=function(){
  const now=Date.now();
  if(now-lastPoll>250){
    lastPoll=now;
    for(const k of new Set(['scene','spectrum_mode',...pages[page][1]])){
      const raw=host_module_get_param(k);if(raw!==null&&raw!==undefined&&raw!==''&&Number.isFinite(Number(raw))&&values[k]!==Number(raw)){values[k]=Number(raw);dirty=true;}
    }
    scene=Math.max(0,Math.min(15,Number(values.scene)||0));
  }
  if(until&&now>=until){until=0;dirty=true;}
  if(dirty||now-lastDraw>120){
    clear_screen();print(2,2,'AFTERTIME / STARGATE',1);
    print(2,18,menu?'JOG / '+pages[page][0]:pages[page][0]+' / '+scenes[scene],1);
    print(2,34,until?notice.slice(0,22):'PADS / SCENES',1);
    print(2,50,menu?'CLICK / CLOSE':'JOG / PAGE  BACK / MENU',1);
    for(let i=0;i<32;i++)setLED(MovePads[i],Math.floor(i/2)===scene?MintGreen:DarkGrey);
    for(let i=0;i<16;i++)setLED(MoveSteps[i],i===Math.round((values.vfx_mode||0)*23)?Blue:DarkGrey);
    setButtonLED(MoveMenu,menu?White:LightGrey);setButtonLED(MoveShift,shift?White:LightGrey);
    dirty=false;lastDraw=now;
  }
};
