(() => {
  'use strict';
  const SLOT_COUNT=12,STEPS=16,storage='aftertime-visual-clips-v1';
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number(v)||0));
  const mod=(v,n)=>((v%n)+n)%n;
  const clone=v=>JSON.parse(JSON.stringify(v));
  const keys=['intensity','decay','warp','blend','trail','motion','echo','hue','brightness',
    'vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'];
  for(let i=1;i<=4;i++)for(const k of Object.keys(window.aftertimeVideoLayerParameters||{}))keys.push('layer_'+i+'_'+k);
  let slots=Array(SLOT_COUNT).fill(null),arrangement=Array(STEPS).fill(-1),selected=0;
  let active=-1,queued=null,sequencing=false,arrStep=-1,startBeat=0,lastBeat=0,record=false;
  const follow=window.aftertimeClipFollow;
  let fadeBeats=1,quantize=true,transitionStyle='fade',followEnabled=true,followAnchor=0,followDone=false;
  let ui=null,followUI=null,adapter=null,transition=null,liveValues=null;
  function validScene(s){
    if(!s||typeof s!=='object'||!s.values||typeof s.values!=='object')return null;
    const values={};for(const k of keys)if(Number.isFinite(s.values[k]))values[k]=clamp(s.values[k]);
    return {values,world:s.world&&typeof s.world==='object'?s.world:null,
      palette:s.palette&&typeof s.palette==='object'?s.palette:null,
      projection:s.projection&&typeof s.projection==='object'?s.projection:null,
      layers:Array.isArray(s.layers)?s.layers:null,
      anomalies:s.anomalies&&typeof s.anomalies==='object'?s.anomalies:null,
      environment:typeof s.environment==='string'?s.environment.slice(0,80):null,
      seed:clamp(s.seed,1,999999),media:typeof s.media==='string'?s.media:null};
  }
  function loadData(data){
    if(!data||data.version!==1||!Array.isArray(data.slots)||!Array.isArray(data.arrangement))return false;
    slots=Array.from({length:SLOT_COUNT},(_,i)=>{
      const s=data.slots[i];if(!s)return null;const scene=validScene(s.scene);if(!scene)return null;
      const locks={};for(const [step,row] of Object.entries(s.locks||{})){
        if(!Number.isInteger(+step)||+step<0||+step>=64||!row)continue;
        const r={};for(const k of keys)if(Number.isFinite(row[k]))r[k]=clamp(row[k]);locks[step]=r;
      }
      return {name:String(s.name||'Clip '+(i+1)).slice(0,32),bars:Math.round(clamp(s.bars,1,4)),scene,locks,follow:follow.normalize(s.follow)};
    });
    arrangement=Array.from({length:STEPS},(_,i)=>Number.isInteger(data.arrangement[i])&&data.arrangement[i]>=0&&data.arrangement[i]<SLOT_COUNT?data.arrangement[i]:-1);
    fadeBeats=clamp(data.fadeBeats,0,4);quantize=data.quantize!==false;
    transitionStyle=['fade','spectral','iris'].includes(data.transitionStyle)?data.transitionStyle:'fade';
    followEnabled=data.followEnabled!==false;stop();return true;
  }
  function clearAutomation(){
    stop();
    for(const slot of slots)if(slot)slot.locks={};
    save();refresh();
  }
  function snapshot(){return {version:1,slots,arrangement,fadeBeats,quantize,transitionStyle,followEnabled};}
  function save(){try{localStorage.setItem(storage,JSON.stringify(snapshot()));}catch(_){}}
  function buildFxLocks(stepCount,category='ALL',stride=4,modes=window.aftertimeGlobalFx?.modes||[],random=Math.random){
    const names=Array.isArray(modes)?modes:[];
    const patterns={
      'DISSOLVE':/DISSOLVE|LUMA SMEAR|LUMA SLICE|PRISM BLUR/i,
      'MOTION / FEEDBACK':/TRAIL|FEEDBACK|TUNNEL|VORTEX|SHAKE|RIPPLE|RADIAL|DIRECTIONAL|ZOOM/i,
      'COLOR / LIGHT':/RGB|BLOOM|INVERT|FALSE COLOR|GLOW|RAY|WARM FILM|PRISM|PHOSPHOR/i,
      'GEOMETRY / GLITCH':/MIRROR|SCAN|KALEIDOSCOPE|CONTOUR|KEY|DATAMOSH|DOT SCREEN|BIT PLANES|SINE GRID|EDGE|STOP MOTION|TILE|WAVE FOLD/i
    };
    if(category!=='ALL'&&!patterns[category])return {};
    let pool=names.map((name,index)=>({name,index})).filter(x=>x.index>0);
    if(patterns[category])pool=pool.filter(x=>patterns[category].test(x.name));
    if(!pool.length)return {};
    const total=Math.max(1,Math.min(64,Math.floor(Number(stepCount)||16)));
    const every=Math.max(1,Math.min(64,Math.floor(Number(stride)||1)));
    const maxIndex=Math.max(1,names.length-1),locks={};let last=-1;
    for(let step=0;step<total;step+=every){
      let pick=Math.min(pool.length-1,Math.floor(Math.max(0,Math.min(.999999,Number(random())||0))*pool.length));
      if(pool.length>1&&pool[pick].index===last)pick=(pick+1+Math.floor(Math.max(0,Math.min(.999999,Number(random())||0))*(pool.length-1)))%pool.length;
      const mode=pool[pick].index;last=mode;
      const r=()=>Math.max(0,Math.min(1,Number(random())||0));
      locks[step]={vfx_mode:mode/maxIndex,vfx_amount:.42+r()*.54,vfx_rate:.08+r()*.82,
        vfx_scale:.18+r()*.78,vfx_feedback:.12+r()*.78,vfx_react:.18+r()*.82,
        vfx_mix:.48+r()*.52,vfx_phase:r()};
    }
    return locks;
  }
  try{loadData(JSON.parse(localStorage.getItem(storage)||'null'));}catch(_){}
  function clock(){return window.aftertimeVisualAutomation?.clock()||{beat:0,running:false,bpm:120};}
  function activate(i,beat){
    if(!slots[i])return;
    if(adapter?.canvas&&fadeBeats>0){
      const c=document.createElement('canvas');c.width=adapter.canvas.width;c.height=adapter.canvas.height;
      c.getContext('2d').drawImage(adapter.canvas,0,0);transition={canvas:c,beat,duration:fadeBeats,wall:performance.now(),running:clock().running,seed:i+1,style:transitionStyle};
    }else transition=null;
    active=i;startBeat=beat;followAnchor=beat;followDone=false;liveValues={...slots[i].scene.values};adapter?.restore(slots[i].scene);
    refresh();
  }
  function launch(i){
    if(!slots[i])return;
    const c=clock();sequencing=false;arrStep=-1;
    if(quantize&&c.running){queued={slot:i,beat:(Math.floor(c.beat/4)+1)*4};}
    else{queued=null;activate(i,c.beat);}
    refresh();
  }
  function start(){
    const c=clock();if(!arrangement.some(i=>slots[i]))return;
    sequencing=true;arrStep=-1;queued=null;
    if(quantize&&c.running)queued={sequence:true,beat:(Math.floor(c.beat/4)+1)*4};
    else advanceSequence(c.beat);
    refresh();
  }
  function advanceSequence(beat){
    for(let n=0;n<STEPS;n++){
      arrStep=mod(arrStep+1,STEPS);const i=arrangement[arrStep];
      if(slots[i]){activate(i,beat);return;}
    }stop();
  }
  function stop(){active=-1;queued=null;sequencing=false;arrStep=-1;record=false;transition=null;liveValues=null;refresh();}
  function tick(base){
    const c=clock(),beat=Number(c.beat)||0;
    // Transport restarts reset the clip phase and queued launches to the new clock.
    if(beat<lastBeat-.5){if(active>=0){startBeat=followAnchor=beat;followDone=false;}if(queued)queued.beat=beat;transition=null;}
    lastBeat=beat;
    if(queued&&beat>=queued.beat){const q=queued;queued=null;if(q.sequence)advanceSequence(q.beat);else activate(q.slot,q.beat);}
    if(active>=0&&slots[active]){
      const slot=slots[active],duration=slot.bars*4;
      const f=follow.normalize(slot.follow);
      if(followEnabled&&f.enabled&&c.running){
        if(!followDone&&beat>=followAnchor+follow.duration(f,slot.bars)){
          const result=follow.resolve(f,active,slots);
          if(result.action==='stop'){stop();return base;}
          if(result.slot!==undefined&&slots[result.slot]){activate(result.slot,beat);}
          else followDone=true;
        }
        if(c.running&&beat-startBeat>=duration)startBeat+=Math.floor((beat-startBeat)/duration)*duration;
      }else if(sequencing&&c.running&&beat-startBeat>=duration){
        advanceSequence(startBeat+duration);
      }else if(c.running&&beat-startBeat>=duration)startBeat+=Math.floor((beat-startBeat)/duration)*duration;
      const s=slots[active];if(!s)return base;
      const step=Math.floor(mod((beat-startBeat)*4,s.bars*16));
      const out=Object.create(base);for(const [k,v] of Object.entries(liveValues||s.scene.values))out[k]=v;
      for(let d=0;d<s.bars*16;d++){
        const row=s.locks[mod(step-d,s.bars*16)];if(!row)continue;
        for(const [k,v] of Object.entries(row))if(!Object.prototype.hasOwnProperty.call(out,'lock_'+k)){out[k]=v;out['lock_'+k]=true;}
      }
      if(ui&&ui.step!==step){ui.step=step;refresh();}
      return out;
    }
    return base;
  }
  function finish(ctx,w,h,values={}){
    if(!transition)return;
    const c=clock(),beat=c.beat,elapsed=transition.running&&c.running?beat-transition.beat:(performance.now()-transition.wall)*c.bpm/60000,alpha=clamp(1-elapsed/transition.duration);
    if(alpha<=0){transition=null;return;}
    window.aftertimeFieldTransition?.draw(ctx,w,h,transition.canvas,1-alpha,transition.style,values.fx_energy||0,transition.seed);
  }
  function recordParam(k,v){
    if(!keys.includes(k))return;
    if(active>=0&&liveValues)liveValues[k]=clamp(v);
    if(!record||active<0||!slots[active])return;
    const s=slots[active],c=clock(),step=Math.floor(mod((c.beat-startBeat)*4,s.bars*16));
    (s.locks[step]||={})[k]=clamp(v);save();
  }
  function randomizeFxSequence(category='ALL',stride=4){
    if(!adapter?.capture)return false;
    let slot=slots[selected];
    if(!slot){
      const scene=validScene(adapter.capture());if(!scene)return false;
      slot={name:'FX Sequence '+String(selected+1).padStart(2,'0'),bars:Math.max(1,Math.min(4,Number(ui?.bars.value)||1)),scene,locks:{},follow:follow.normalize()};
      slots[selected]=slot;
    }
    const modes=window.aftertimeGlobalFx?.modes||[];
    const generated=buildFxLocks(slot.bars*16,category,stride,modes);
    if(!Object.keys(generated).length)return false;
    for(const [step,row] of Object.entries(slot.locks||{})){
      for(const key of keys)if(key.startsWith('vfx_'))delete row[key];
      if(!Object.keys(row).length)delete slot.locks[step];
    }
    for(const [step,row] of Object.entries(generated))slot.locks[step]={...(slot.locks[step]||{}),...row};
    save();refresh();
    const status=document.querySelector('[data-fx-status]');
    if(status)status.textContent='Random FX sequence saved to clip '+(selected+1)+'. Launch it or add it to PLAY CHAIN.';
    return true;
  }
  function syncFollow(){
    if(!followUI)return;
    const f=follow.normalize(slots[selected]?.follow);
    followUI.global.checked=followEnabled;followUI.style.value=transitionStyle;
    for(const [key,el] of Object.entries(followUI.fields)){
      el.disabled=!slots[selected];
      if(el.type==='checkbox')el.checked=!!f[key];
      else if(document.activeElement!==el)el.value=String(f[key]);
    }
    followUI.fields.loops.disabled=!slots[selected]||!f.linked;
    followUI.fields.beats.disabled=!slots[selected]||f.linked;
    followUI.fields.jumpA.disabled=!slots[selected]||f.a!=='jump';
    followUI.fields.jumpB.disabled=!slots[selected]||f.b!=='jump';
  }
  function mountFollow(root){
    const global=document.createElement('input');global.type='checkbox';
    const style=document.createElement('select'),fields={};
    const label=(name,el)=>{const l=document.createElement('label');l.append(document.createTextNode(name+' '),el);return l;};
    const option=(el,value,name)=>{const o=document.createElement('option');o.value=value;o.textContent=name;el.append(o);};
    for(const [v,n] of [['fade','Crossfade'],['spectral','Spectral erosion'],['iris','Iris reveal']])option(style,v,n);
    root.append(label('FOLLOW ACTIONS GLOBAL',global),label('TRANSITION',style));
    const checkbox=k=>{const e=document.createElement('input');e.type='checkbox';fields[k]=e;return e;};
    const select=(k,values)=>{const e=document.createElement('select');fields[k]=e;values.forEach(([v,n])=>option(e,v,n));return e;};
    const number=(k,min,max,step)=>{const e=document.createElement('input');e.type='number';e.min=min;e.max=max;e.step=step;fields[k]=e;return e;};
    const choices=follow.actions.map((v,i)=>[v,follow.labels[i]]);
    root.append(label('ENABLE ON CLIP',checkbox('enabled')),label('ACTION A',select('a',choices)),
      label('A CHANCE %',number('chance',0,100,1)),label('JUMP A',select('jumpA',Array.from({length:SLOT_COUNT},(_,i)=>[i,String(i+1)]))),
      label('ACTION B',select('b',choices)),label('JUMP B',select('jumpB',Array.from({length:SLOT_COUNT},(_,i)=>[i,String(i+1)]))),
      label('LINK TO CLIP LENGTH',checkbox('linked')),label('LOOPS',number('loops',1,16,1)),
      label('UNLINKED BEATS',number('beats',.25,64,.25)));
    const note=document.createElement('small');note.textContent='B uses the remaining chance. Previous, Next, First, Last, Any and Other use adjacent filled slots. Jump can target any filled slot.';root.append(note);
    followUI={global,style,fields};
    global.onchange=()=>{followEnabled=global.checked;followAnchor=clock().beat;followDone=false;save();};
    style.onchange=()=>{transitionStyle=style.value;save();};
    for(const [key,el] of Object.entries(fields))el.onchange=()=>{
      const slot=slots[selected];if(!slot)return;
      slot.follow=follow.normalize({...slot.follow,[key]:el.type==='checkbox'?el.checked:el.value});
      if(active===selected){followAnchor=clock().beat;followDone=false;}
      save();syncFollow();
    };
    syncFollow();
  }
  function refresh(){
    if(!ui)return;
    ui.slots.replaceChildren();slots.forEach((s,i)=>{
      const b=document.createElement('button');b.type='button';b.textContent=String(i+1).padStart(2,'0')+' '+(s?s.name:'EMPTY');
      b.classList.toggle('active',i===active);b.classList.toggle('selected',i===selected);
      b.onclick=()=>{selected=i;if(s)launch(i);else refresh();};ui.slots.append(b);
    });
    ui.name.value=slots[selected]?.name||'Clip '+(selected+1);ui.bars.value=String(slots[selected]?.bars||1);
    syncFollow();
    ui.rec.textContent=record?'RECORD CLIP ON':'RECORD CLIP OFF';ui.rec.setAttribute('aria-pressed',String(record));
    ui.status.textContent=(active<0?'STOPPED':'PLAYING '+(active+1))+(queued?' / QUEUED':'')+(sequencing?' / SEQUENCE '+(arrStep+1):'')+(record?' / RECORDING':'');
    ui.arr.replaceChildren();arrangement.forEach((v,i)=>{
      const l=document.createElement('label');l.textContent=String(i+1).padStart(2,'0')+' ';
      const s=document.createElement('select');s.setAttribute('aria-label','Sequence position '+(i+1));
      for(let n=-1;n<SLOT_COUNT;n++){const o=document.createElement('option');o.value=n;o.textContent=n<0?'—':String(n+1);s.append(o);}
      s.value=String(v);s.classList.toggle('active',i===arrStep);s.onchange=()=>{arrangement[i]=Number(s.value);save();};l.append(s);ui.arr.append(l);
    });
  }
  function mount(root,a){
    if(!root)return;adapter=a;
    root.innerHTML='<p class="source-note">Twelve visual clips store a scene and step automation. Select a slot to launch it. Arrange slots in the 16-position chain.</p>'+
      '<div class="visual-clip-grid" data-slots></div><div class="visual-seq-tools"><label>NAME <input data-name maxlength="32"></label>'+
      '<label>BARS <select data-bars><option>1</option><option>2</option><option>3</option><option>4</option></select></label>'+
      '<button data-capture>CAPTURE CURRENT SCENE</button><button data-delete>DELETE SLOT</button><button data-clear-locks>CLEAR CLIP AUTOMATION</button><button data-record>RECORD CLIP OFF</button></div>'+
      '<div class="visual-seq-tools"><label><input data-quant type="checkbox"> LAUNCH ON NEXT BAR</label>'+
      '<label>FADE BEATS <input data-fade type="range" min="0" max="4" step=".25"></label><button data-stop>STOP CLIPS</button></div>'+
      '<div class="visual-seq-tools"><label>FX FAMILY <select data-fx-family><option>ALL</option><option>DISSOLVE</option><option>MOTION / FEEDBACK</option><option>COLOR / LIGHT</option><option>GEOMETRY / GLITCH</option></select></label>'+
      '<label>CHANGE EVERY <select data-fx-stride><option value="1">16TH NOTE</option><option value="2">8TH NOTE</option><option value="4" selected>QUARTER NOTE</option><option value="16">1 BAR</option><option value="32">2 BARS</option></select></label>'+
      '<button data-random-fx>RANDOMIZE FX SEQUENCE</button><small data-fx-status>Effect mode and macros lock to the clip steps at the Move tempo.</small></div>'+
      '<details class="visual-seq-tools"><summary>FOLLOW ACTIONS / TRANSITIONS</summary><div class="visual-seq-tools" data-follow-panel></div></details>'+
      '<h4>Clip sequence</h4><div class="visual-clip-grid" data-arr></div><div class="visual-seq-tools"><button data-start>PLAY CHAIN</button>'+
      '<button data-save>EXPORT CLIPS</button><label>IMPORT <input data-load type="file" accept="application/json"></label></div><small data-status></small>';
    const q=k=>root.querySelector('[data-'+k+']');
    ui={slots:q('slots'),arr:q('arr'),name:q('name'),bars:q('bars'),rec:q('record'),status:q('status'),step:-1};
    mountFollow(q('follow-panel'));
    q('quant').checked=quantize;q('fade').value=fadeBeats;
    q('quant').onchange=()=>{quantize=q('quant').checked;save();};q('fade').oninput=()=>{fadeBeats=Number(q('fade').value);save();};
    ui.name.onchange=()=>{if(slots[selected]){slots[selected].name=ui.name.value.trim()||'Clip '+(selected+1);save();refresh();}};
    ui.bars.onchange=()=>{if(slots[selected]){slots[selected].bars=Number(ui.bars.value);save();refresh();}};
    q('random-fx').onclick=()=>randomizeFxSequence(q('fx-family').value,Number(q('fx-stride').value));
    q('capture').onclick=()=>{const old=slots[selected];slots[selected]={name:ui.name.value.trim()||'Clip '+(selected+1),bars:Number(ui.bars.value)||1,scene:validScene(adapter.capture()),locks:old?.locks||{},follow:follow.normalize(old?.follow)};save();refresh();};
    q('delete').onclick=()=>{if(slots[selected]&&confirm('Delete this visual clip?')){slots[selected]=null;if(active===selected)stop();save();refresh();}};
    q('clear-locks').onclick=()=>{if(slots[selected]&&confirm('Clear automation from this clip? Its scene and name stay.')){
      slots[selected].locks={};record=false;save();refresh();
    }};
    ui.rec.onclick=()=>{if(active<0){if(!slots[selected])return;activate(selected,clock().beat);}record=!record;refresh();};
    q('stop').onclick=stop;q('start').onclick=start;
    q('save').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='stargate-clips.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
    q('load').onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>4000000||!loadData(JSON.parse(await f.text())))throw Error();save();refresh();}catch(_){ui.status.textContent='Could not import clip file.';}finally{e.target.value='';}};
    refresh();
  }
  window.aftertimeVisualClips={mount,tick,finish,recordParam,clearAutomation,buildFxLocks,randomizeFxSequence,keys};
})();
