(() => {
  'use strict';
  const keys=['intensity','decay','warp','blend','trail','motion','echo','hue','brightness',
    'vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'];
  for(let i=1;i<=4;i++)for(const key of Object.keys(window.aftertimeVideoLayerParameters||{}))keys.push('layer_'+i+'_'+key);
  const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
  const mod=(n,m)=>((n%m)+m)%m;
  let state={length:16,follow:true,playing:true,locks:{},gestures:[],routes:[]};
  try{const saved=JSON.parse(localStorage.getItem('aftertime-visual-automation-v1')||'null');
    if(saved&&[4,8,12,16,32,64].includes(saved.length)&&saved.locks&&Array.isArray(saved.gestures))
      state={...state,...saved};
  }catch(_){}
  let anchor=performance.now(),position=0,bpm=120,running=false,lastReported=null,length=16;
  let lastHardwareArm=null,record=false,selected=0,bank=0,lastPlay=-1,active=new Set(),capturing=new Map(),lastUi=-1,ui;
  const save=()=>{try{localStorage.setItem('aftertime-visual-automation-v1',JSON.stringify(state));}catch(_){}};
  const stepMs=()=>60000/bpm/4;
  function absolute(now){return position+(running?Math.max(0,now-anchor)/stepMs():0);}
  function observe(v,now=performance.now()){
    if(v.record_armed!==undefined){
      const arm=Boolean(Number(v.record_armed));
      if(lastHardwareArm!==null&&arm!==lastHardwareArm){record=arm;if(!record){capturing.clear();save();}refresh();}
      lastHardwareArm=arm;
    }
    const nextRun=Boolean(Number(v.seq_running)),nextBpm=Math.max(40,Math.min(240,Number(v.tempo)||120));
    const midiLength=Math.max(1,Number(Number(v.track_mode)?v.drum_length:v.seq_length)||16);
    const nextLength=state.follow?midiLength:state.length;
    const reported=mod(Number(Number(v.track_mode)?v.drum_step:v.seq_step)||0,midiLength);
    if(nextRun!==running||nextBpm!==bpm||nextLength!==length){
      position=nextRun&&!running?reported:absolute(now);anchor=now;running=nextRun;bpm=nextBpm;length=nextLength;
      lastPlay=-1;releaseAll();lastReported=null;
    }
    if(running&&reported!==lastReported){
      const here=absolute(now),base=Math.floor(here/midiLength)*midiLength+reported;
      const aligned=[base-midiLength,base,base+midiLength].sort((a,b)=>Math.abs(a-here)-Math.abs(b-here))[0];
      position=aligned;anchor=now;lastReported=reported;
    }
  }
  function releaseAll(){for(const id of active)window.aftertimeTouch?.release('automation-'+id);active.clear();}
  function current(now=performance.now()){return mod(absolute(now),length);}
  function recordParam(key,value){
    if(!record||!keys.includes(key))return;
    const step=running?Math.floor(current()):selected;
    (state.locks[step]||={})[key]=clamp(value);save();refresh();
  }
  function gesture(e,canvas,type){
    if(!record||!running)return;
    const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    const id=e.pointerId,now=performance.now(),prev=capturing.get(id);
    if(type==='move'&&(!prev||now-prev<30))return;
    if(type==='down')capturing.set(id,now);
    if(type==='move')capturing.set(id,now);
    if(type==='up')capturing.delete(id);
    if(state.gestures.length>=4096){record=false;capturing.clear();save();refresh();return;}
    state.gestures.push({t:current(now),id:String(id),type,x:clamp((e.clientX-r.left)/r.width),
      y:clamp((e.clientY-r.top)/r.height),pressure:clamp(e.pressure||.5),mode:Number(document.getElementById('touch-mode')?.value)||0});
    if(type==='up')save();
  }
  function attach(canvas){
    if(!canvas)return;
    for(const [event,type] of [['pointerdown','down'],['pointermove','move'],['pointerup','up'],['pointercancel','up']])
      canvas.addEventListener(event,e=>gesture(e,canvas,type));
  }
  function tick(base,now=performance.now()){
    const t=current(now),out=Object.create(base);
    if(running&&state.playing){
      const prior=lastPlay;
      if(!record&&prior>=0){
        const distance=mod(t-prior,length);
        for(const e of state.gestures){
          const d=mod(e.t-prior,length);
          if(d<=0||d>distance||distance>length*.75)continue;
          if(e.type==='up'){window.aftertimeTouch?.release('automation-'+e.id);active.delete(e.id);}
          else{window.aftertimeTouch?.inject('automation-'+e.id,e.x,e.y,e.pressure,e.type==='down',e.mode);active.add(e.id);}
        }
      }
      const step=Math.floor(t);
      for(const key of keys){
        for(let d=0;d<length;d++){
          const row=state.locks[mod(step-d,length)];
          if(row&&Number.isFinite(row[key])){out[key]=clamp(row[key]);break;}
        }
      }
    }else if(lastPlay>=0)releaseAll();
    lastPlay=running&&state.playing?t:-1;
    // Smooth routes from the latest values received from Move.
    const dt=routeTime===null?0:Math.min(.1,Math.max(0,(now-routeTime)/1000));routeTime=now;
    state.routes.forEach((r,i)=>{
      if(!keys.includes(r.to)||!['cutoff','release','decay','spectral_x','spectral_y','lfo1_value','lfo2_value','midi_velocity','band_low','band_mid','band_high'].includes(r.from))return;
      const target=clamp(r.from.startsWith('lfo')?(Number(base[r.from])+1)*.5:base[r.from]);
      const tau=Math.max(.001,Number(r.lag)||.08),old=smoothed.get(i)??target;
      const value=old+(target-old)*(1-Math.exp(-Math.max(dt,.016)/tau));smoothed.set(i,value);
      out[r.to]=clamp((out[r.to]??0)*(1-clamp(r.depth))+value*clamp(r.depth));
    });
    const step=Math.floor(t);
    if(ui&&step!==lastUi){lastUi=step;paintGrid();}
    return out;
  }
  let routeTime=null;const smoothed=new Map();
  function refresh(){if(!ui)return;ui.follow.checked=state.follow;ui.play.checked=state.playing;ui.rec.textContent=record?'RECORD ON':'RECORD OFF';
    ui.rec.setAttribute('aria-pressed',String(record));ui.len.value=String(state.length);ui.status.textContent=state.gestures.length+' touch events / '+Object.keys(state.locks).length+' locked steps';paintGrid();}
  function paintGrid(){
    if(!ui)return;const play=Math.floor(current());
    ui.grid.replaceChildren();
    for(let i=bank*16;i<Math.min(length,bank*16+16);i++){
      const b=document.createElement('button');b.type='button';b.textContent=String(i+1);
      b.classList.toggle('active',i===selected);b.classList.toggle('locked',Boolean(state.locks[i]&&Object.keys(state.locks[i]).length));
      b.classList.toggle('playing',running&&i===play);b.onclick=()=>{selected=i;const v=state.locks[i]?.[ui.key.value];if(v!==undefined)ui.value.value=v;paintGrid();};ui.grid.append(b);
    }
    ui.bank.textContent='BANK '+(bank+1)+' / '+Math.max(1,Math.ceil(length/16));
  }
  function mount(root){
    if(!root)return;
    root.innerHTML='<h3>Visual sequencer</h3><p class="source-note">Browser playback follows Move transport. Lock values per step or record a touch gesture over the loop.</p>'+
      '<div class="visual-seq-tools"><label><input data-follow type="checkbox"> FOLLOW MIDI LENGTH</label><select data-length aria-label="Visual loop length">'+[4,8,12,16,32,64].map(n=>'<option>'+n+'</option>').join('')+'</select>'+
      '<label><input data-play type="checkbox"> PLAY AUTOMATION</label><button data-record>RECORD OFF</button><button data-clear>CLEAR VISUAL AUTOMATION</button></div>'+
      '<div class="visual-seq-tools"><button data-prev>◀</button><span data-bank></span><button data-next>▶</button></div><div class="visual-step-grid" data-grid></div>'+
      '<div class="visual-seq-tools"><select data-key aria-label="Visual parameter"></select><input data-value type="range" min="0" max="1" step=".01" value=".5"><button data-lock>LOCK SELECTED STEP</button><button data-unlock>REMOVE STEP LOCKS</button></div>'+
      '<div class="visual-seq-tools"><button data-clear-touch>CLEAR TOUCH LOOP</button><button data-save>EXPORT AUTOMATION</button><label>IMPORT <input data-load type="file" accept="application/json"></label></div><small data-status></small>'+
      '<h4>Sound to picture</h4><div class="visual-seq-tools"><select data-from aria-label="Sound source"></select><select data-to aria-label="Visual destination"></select><label>DEPTH <input data-depth type="range" min="0" max="1" step=".01" value=".7"></label><label>LAG / MS <input data-lag type="number" min="1" max="2000" value="120"></label><button data-route>ADD ROUTE</button></div><div data-routes></div>';
    const q=k=>root.querySelector('[data-'+k+']');
    ui={follow:q('follow'),play:q('play'),rec:q('record'),len:q('length'),key:q('key'),value:q('value'),grid:q('grid'),bank:q('bank'),status:q('status')};
    for(const k of keys){for(const sel of [ui.key,q('to')]){const o=document.createElement('option');o.value=k;o.textContent=k;sel.append(o);}}
    for(const k of ['cutoff','release','decay','spectral_x','spectral_y','lfo1_value','lfo2_value','midi_velocity','band_low','band_mid','band_high']){const o=document.createElement('option');o.value=k;o.textContent=k;q('from').append(o);}
    const routes=()=>{q('routes').replaceChildren();state.routes.forEach((r,i)=>{const b=document.createElement('button');b.textContent=r.from+' → '+r.to+' / REMOVE';b.onclick=()=>{state.routes.splice(i,1);smoothed.clear();save();routes();};q('routes').append(b);});};
    ui.follow.onchange=()=>{state.follow=ui.follow.checked;anchor=performance.now();position=0;length=state.follow?16:state.length;bank=0;selected=0;save();refresh();};
    ui.play.onchange=()=>{state.playing=ui.play.checked;releaseAll();lastPlay=-1;save();};
    ui.len.onchange=()=>{state.length=Number(ui.len.value);if(!state.follow){length=state.length;position=0;anchor=performance.now();}bank=0;selected=0;save();refresh();};
    ui.rec.onclick=()=>{record=!record;if(!record){capturing.clear();save();}refresh();};
    q('prev').onclick=()=>{bank=mod(bank-1,Math.max(1,Math.ceil(length/16)));selected=bank*16;paintGrid();};
    q('next').onclick=()=>{bank=mod(bank+1,Math.max(1,Math.ceil(length/16)));selected=bank*16;paintGrid();};
    q('lock').onclick=()=>{(state.locks[selected]||={})[ui.key.value]=clamp(ui.value.value);save();refresh();};
    q('unlock').onclick=()=>{delete state.locks[selected];save();refresh();};
    q('clear').onclick=()=>{if(confirm('Clear visual locks, touch recordings and clip automation?')){window.aftertimeClearVisualAutomation?.();}};
    q('clear-touch').onclick=()=>{state.gestures=[];releaseAll();save();refresh();};
    q('save').onclick=()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));a.href=url;a.download='stargate-automation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
    q('load').onchange=async e=>{try{const data=JSON.parse(await e.target.files[0].text());
      if(![4,8,12,16,32,64].includes(data.length)||!data.locks||!Array.isArray(data.gestures)||data.gestures.length>4096)throw Error();
      const locks={};for(const [step,row] of Object.entries(data.locks))if(Number.isInteger(+step)&&+step>=0&&+step<64&&row&&typeof row==='object'){
        locks[step]={};for(const k of keys)if(Number.isFinite(row[k]))locks[step][k]=clamp(row[k]);}
      const gestures=data.gestures.filter(g=>g&&Number.isFinite(g.t)&&g.t>=0&&g.t<64&&['down','move','up'].includes(g.type)&&typeof g.id==='string')
        .map(g=>({...g,x:clamp(g.x),y:clamp(g.y),pressure:clamp(g.pressure),mode:Math.max(0,Math.min(99,Math.floor(Number(g.mode)||0)))}));
      releaseAll();state={...state,length:data.length,follow:Boolean(data.follow),locks,gestures};bank=selected=0;save();refresh();
    }catch(_){ui.status.textContent='Could not import this automation file.';}finally{e.target.value='';}};
    q('route').onclick=()=>{if(state.routes.length>=16)return;state.routes.push({from:q('from').value,to:q('to').value,depth:clamp(q('depth').value),lag:Math.max(.001,Math.min(2,Number(q('lag').value)/1000))});save();routes();};
    routes();refresh();
  }
  function clear(){record=false;capturing.clear();state.locks={};state.gestures=[];lastPlay=-1;releaseAll();save();refresh();}
  window.aftertimeVisualAutomation={clear,mount,attach,observe,tick,recordParam,clock:()=>({beat:absolute(performance.now())/4,bpm,running})};
})();
