(() => {
  'use strict';
  const banks=window.aftertimePerformanceBanks;
  const instances=[null,null];
  let local=null,remote='-1',lastRelease=0,frameBuffer=null,feedback=null;
  const clamp=v=>Math.max(0,Math.min(1,v));
  function parse(s){const a=String(s||'-1').split(',').map(Number);return a.length===9&&a[0]>=0&&a[0]<128&&a.every(Number.isFinite)?{id:a[0],m:a.slice(1)}:null;}
  function mount(root,kind,send,values){
    if(!root||!banks)return;
    const el=(tag,s)=>{const e=document.createElement(tag);if(s!==undefined)e.textContent=s;return e;};
    const section=el('section');section.className='mix-console';section.dataset.performanceKind=kind?'1':'0';root.append(section);
    section.append(el('h3',kind?'Visual performance pads':'Audio performance pads / FX machines'),el('p','Hold a pad to engage. Release to return to the mix. Record while playing to store hits on the 16-step lane.'));
    const bank=el('div'),grid=el('div'),mac=el('div'),steps=el('div');
    bank.className=steps.className='mix-buttons';grid.className='performance-grid';mac.className='master-controls';
    section.append(bank,grid,mac);
    let b=0,selected=0,held=new Map(),inputs=[],ghostRender=()=>{},currentNote=-1,ghostEdit=null;
    const storageKey='aftertime-perf-'+kind+'-v2';
    let config={enabled:{},macros:{}};
    try{config={...config,...JSON.parse(localStorage.getItem(storageKey)||'{}')};}catch(_){}
    const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(config));}catch(_){}};
    const macrosDefault=Array.from({length:128},(_,i)=>banks.preset(kind,i).macro);
    const enabled=key=>config.enabled[key]!==false;
    const macros=macrosDefault.map((m,i)=>Array.isArray(config.macros[i])&&config.macros[i].length===8?config.macros[i].map(v=>clamp(Number(v)||0)):m.slice());
    function remember(id){config.macros[id]=macros[id].slice();save();}
    function transmit(){
      const last=[...held.values()].pop(),id=last?.id,macro=id===undefined?null:macros[id].slice();
      if(kind&&last)macro[0]*=Math.max(1,Math.min(127,last.velocity||127))/127;
      const data=id===undefined?'-1':[id,...macro].join(',');
      if(kind){local=id===undefined?null:{id,m:macro};if(id===undefined)lastRelease=performance.now();send('perf_visual',data);}
      else if(last){if(currentNote>=0&&currentNote!==last.note)send('master_fx_note',currentNote+',0');currentNote=last.note;send('master_fx_note',[last.note,last.velocity||127,id,...macro].join(','));window.aftertimeBrowserPerformance?.set(data,Number(values.tempo)||120);}
      else {if(currentNote>=0)send('master_fx_note',currentNote+',0');currentNote=-1;window.aftertimeBrowserPerformance?.set('-1',Number(values.tempo)||120);}
    }
    function down(id,token,note=21+id,velocity=127){ghostEdit=null;selected=id;held.set(token,{id,note,velocity:Math.max(1,Math.min(127,Math.floor(Number(velocity)||127)))});transmit();renderMacros();ghostRender();}
    function up(token){if(held.delete(token)){transmit();renderPads();}}
    function release(){if(held.size){held.clear();transmit();renderPads();}}
    window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
    function renderPads(){
      grid.replaceChildren();
      for(let j=0;j<32;j++){
        const slot=b*32+j,id=kind?slot:banks.audioPresetForSlot(slot),button=el('button',id>=0?banks.displayName(kind,id,macros[id]):'—');button.type='button';button.disabled=id<0;
        button.classList.toggle('active',selected===id);
        if(!kind&&id>=0)button.title=`MIDI NOTE ${21+slot} / ${banks.displayName(kind,id,macros[id])}`;
        button.onpointerdown=e=>{if(id<0)return;e.preventDefault();button.setPointerCapture(e.pointerId);down(id,e.pointerId,21+slot);button.classList.add('held');};
        button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{up(e.pointerId);button.classList.remove('held');};
        button.onkeydown=e=>{if(id>=0&&(e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();down(id,'key',21+slot);button.classList.add('held');}};
        button.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();up('key');button.classList.remove('held');}};
        grid.append(button);
      }
    }
    function renderMacros(){
      mac.replaceChildren();inputs=[];
      const labels=kind?banks.visualLabels:selected>=112?['DEPTH','MIX','LFO RATE','RESERVE','RESERVE','RESERVE','RESERVE','TRACK']:selected>=96?['DIVISION','WET','EXTRA STAGES','FEEDBACK','CUTOFF','DRIVE / GATE','DELAY / BITS','OUTPUT']:selected>=64?['DIVISION','WET','SWEEP','RESONANCE','CUTOFF','DRIVE','DELAY / BITS','OUTPUT']:banks.audioLabels;
      const currentMacros=ghostEdit&&ghostEdit.id===selected?ghostEdit.values:macros[selected];
      labels.forEach((label,i)=>{
        const w=el('label',label),r=el(!kind&&selected>=112&&i===7?'select':'input');
        if(r.tagName==='SELECT'){
          for(let t=0;t<4;t++){const opt=el('option','Track '+(t+1));opt.value=t/4;r.append(opt);}
        }else{r.type='range';r.min=0;r.max=1;r.step=!kind&&selected>=96&&selected<112&&i===2?1/15:.01;}
        r.value=currentMacros[i];r.dataset.performanceMacro=String(i);
        w.append(r);mac.append(w);inputs.push(r);
        r.oninput=()=>{
          if(ghostEdit&&ghostEdit.id===selected){
            ghostEdit.values[i]=+r.value;
            const key=kind?'ghost_visual_data':'ghost_data',rows=String(values[key]||'').split('|'),event=rows[ghostEdit.step]?.split(',').map(Number);
            if(event?.length===9&&event[0]===selected){event[i+1]=+r.value;rows[ghostEdit.step]=event.join(',');values[key]=rows.join('|');send('ghost_clip_macro',[kind?1:0,ghostEdit.slot,ghostEdit.step,i,+r.value].join(','));ghostRender();}
            return;
          }
          macros[selected][i]=+r.value;remember(selected);if(!kind&&selected>=96&&selected<104)renderPads();if([...held.values()].some(item=>item.id===selected))transmit();
        };
      });
    }
    function renderSteps(){
      steps.replaceChildren();
      const grid=String(values.perf_grid||'').split(',').map(Number);
      for(let j=0;j<16;j++){
        const id=grid[kind*16+j],button=el('button',String(j+1).padStart(2,'0'));
        button.title=id>=0?banks.preset(kind,id).name:'Empty step';button.classList.toggle('active',id>=0);
        button.classList.toggle('playing',!!Number(values.seq_running)&&Number(values.seq_step)===j);
        button.onclick=e=>{send('perf_step',[kind,j,...(e.shiftKey?[-1]:[selected,...macros[selected]])].join(','));};
        steps.append(button);
      }
    }
    const tools=el('div');tools.className='mix-buttons';section.append(tools);
    const arm=el('button','RECORD LOCKS'),clear=el('button','CLEAR LANE');tools.append(arm,clear);
    arm.onclick=()=>send('record_armed',Number(values.record_armed)?0:1);
    clear.onclick=()=>send('perf_clear',kind);
    if(!kind){
      const library=el('details'),title=el('summary','RANDOM PAD LIBRARY');library.append(title);
      const list=el('div');list.className='master-controls';library.append(list);
      let group='';
      for(const f of banks.families){
        if(group!==f.group){group=f.group;list.append(el('strong',group));}
        const label=el('label'),check=el('input');check.type='checkbox';check.checked=enabled(f.key);
        check.onchange=()=>{config.enabled[f.key]=check.checked;save();};
        label.append(check,document.createTextNode(' '+f.name));list.append(label);
      }
      const random=el('button','RANDOM ENABLED PAD'),stack=el('button','RANDOM FX STACK'),reset=el('button','RESET PAD');
      library.append(random,stack,reset);section.append(library);
      const choose=a=>a[Math.floor(Math.random()*a.length)];
      function randomize(id){
        release();selected=id;b=Math.floor((banks.audioSlotForPreset(id)>=0?banks.audioSlotForPreset(id):id)/32);
        const base=macrosDefault[id];
        macros[id]=base.map((v,i)=>id>=112&&i===7?Math.floor(Math.random()*4)/4:clamp(v+(Math.random()-.5)*.65));
        if(!kind&&id>=96&&id<112){
          let extra=0;for(let j=0;j<4;j++)if(enabled('stage'+(j+4))&&Math.random()<.5)extra|=1<<j;
          if(id===96&&!extra)extra=1;
          macros[id][2]=extra/15;
        }
        remember(id);renderBank();renderPads();renderMacros();
      }
      random.onclick=()=>{const ids=[...Array.from({length:80},(_,i)=>i),...Array.from({length:8},(_,i)=>96+i)].filter(id=>banks.familyKeys(id).every(enabled));if(ids.length)randomize(choose(ids));};
      stack.onclick=()=>{
        const bits=Array.from({length:8},(_,i)=>i).filter(i=>enabled('stage'+i));
        if(!bits.length)return;
        let mask=0;for(const i of bits)if(Math.random()<.65)mask|=1<<i;
        if(!mask)mask=1<<choose(bits);
        const id=96+(mask&7);randomize(id);macros[id][2]=(mask>>4)/15;remember(id);renderMacros();
      };
      reset.onclick=()=>{macros[selected]=macrosDefault[selected].slice();remember(selected);renderMacros();};
    }
    section.append(el('p',kind?'Hold a pad for a visual effect.':'Move pads send MIDI notes 21–108 to the master FX rack. Hold a pad for an effect; Shift+pad runs the selected ghost clip until release.'));
    {
      const ghost=el('section');ghost.className='ghost-clip-editor';
      const title=el('h3',kind?'Visual ghost clips / effect steps + modulation':'Ghost clips / MIDI FX notes + modulation');
      const help=el('p',kind?'Each step stages one visual effect and its macro values. Hold RUN to play the sequence; releasing stops it.':'Each step triggers one master FX MIDI note with its own eight macro values. Hold RUN to play the chain; releasing stops it.');
      const clipRow=el('div');clipRow.className='mix-buttons ghost-clip-slots';
      const ghostSteps=el('div');ghostSteps.className='ghost-clip-steps';
      const options=el('div');options.className='mix-buttons ghost-clip-tools';
      const lengthLabel=el('label','CLIP STEPS');const length=el('select');
      for(let i=1;i<=16;i++){const option=el('option',String(i));option.value=String(i);length.append(option);}
      lengthLabel.append(length);
      const run=el('button','HOLD TO RUN'),clearClip=el('button','CLEAR GHOST CLIP'),ghostArm=kind?null:el('button','RECORD MACRO AUTOMATION');
      const editLabel=el('label','EDIT STEP');const editStep=el('select');
      for(let i=0;i<16;i++){const option=el('option','STEP '+String(i+1).padStart(2,'0'));option.value=String(i);editStep.append(option);}
      editLabel.append(editStep);const editButton=el('button','EDIT STEP MACROS');
      if(ghostArm)options.append(lengthLabel,editLabel,editButton,ghostArm,run,clearClip);else options.append(lengthLabel,editLabel,editButton,run,clearClip);
      ghost.append(title,help,clipRow,ghostSteps,options);section.append(ghost);
      let ghostSlot=0,ghostLength=16,ghostActive=false,ghostPointer=null;const ghostLane=kind?1:0,ghostBase=kind?4:0;
      function ghostMeta(){const a=String(values.ghost_meta||'0,16,0,0,0,16,0,0').split(',').map(Number);return a.length===8&&a.every(Number.isFinite)?a:[0,16,0,0,0,16,0,0];}
      function ghostEvents(){const raw=kind?String(values.ghost_visual_data||''):String(values.ghost_data||'');if(!raw)return Array.from({length:16},()=>[-1]);return raw.split('|').map(row=>row.split(',').map((value,i)=>i===0&&value===''?-1:Number(value)));}
      function selectGhost(slot){ghostSlot=slot;const meta=ghostMeta();meta[ghostBase]=slot;values.ghost_meta=meta.join(',');send('ghost_clip_select',[ghostLane,slot].join(','));renderGhost();}
      function renderGhost(){
        const meta=ghostMeta(),base=ghostBase;ghostSlot=meta[base]||0;ghostLength=Math.max(1,Math.min(16,meta[base+1]||16));ghostActive=!!meta[base+2];
        if(ghostEdit&&ghostEdit.slot!==ghostSlot)ghostEdit=null;
        editButton.textContent=ghostEdit?'STOP STEP EDIT':'EDIT STEP MACROS';
        if(ghostArm){const armed=!!Number(values.ghost_record_armed);ghostArm.textContent=armed?'MACRO REC ARMED':'RECORD MACRO AUTOMATION';ghostArm.classList.toggle('active',armed);ghostArm.setAttribute('aria-pressed',String(armed));}
        clipRow.replaceChildren();for(let i=0;i<8;i++){const b=el('button','GHOST '+String(i+1).padStart(2,'0'));b.type='button';b.classList.toggle('active',ghostSlot===i);b.onclick=()=>selectGhost(i);clipRow.append(b);}
        length.value=String(ghostLength);run.classList.toggle('active',ghostActive);run.textContent=ghostActive?'GHOST CLIP RUNNING':'HOLD TO RUN';
        const events=ghostEvents();ghostSteps.replaceChildren();for(let i=0;i<16;i++){
          const event=events[i]||[-1],id=Number(event[0]??-1),slot=kind?-1:banks.audioSlotForPreset(id),b=el('button',String(i+1).padStart(2,'0'));b.type='button';b.classList.toggle('active',id>=0);b.classList.toggle('playing',ghostActive&&meta[base+3]===i);b.classList.toggle('editing',ghostEdit?.step===i);b.title=id>=0?`${banks.displayName(kind,id,macros[id])} / MIDI ${kind?'visual':21+slot}`:'Empty trigger step';
          b.onclick=e=>{if(e.shiftKey)send('ghost_clip_step',[kind?1:0,ghostSlot,i,-1].join(','));else send('ghost_clip_step',[kind?1:0,ghostSlot,i,selected,...macros[selected]].join(','));};ghostSteps.append(b);
        }
      }
      ghostRender=renderGhost;
      if(ghostArm)ghostArm.onclick=()=>{values.ghost_record_armed=Number(values.ghost_record_armed)?0:1;send('ghost_record_armed',values.ghost_record_armed);renderGhost();};
      editButton.onclick=()=>{
        if(ghostEdit){ghostEdit=null;editButton.textContent='EDIT STEP MACROS';renderMacros();renderGhost();return;}
        const step=Number(editStep.value),event=ghostEvents()[step]||[-1],id=Number(event[0]??-1);
        if(id<0||event.length!==9){editButton.textContent='SELECT AN FX STEP';return;}
        const slot=kind?-1:banks.audioSlotForPreset(id);if(!kind&&slot<0){editButton.textContent='FX STEP UNAVAILABLE';return;}
        selected=id;b=Math.floor((kind?id:slot)/32);ghostEdit={step,slot:ghostSlot,id,values:event.slice(1).map(clamp)};
        editButton.textContent='STOP STEP EDIT';renderBank();renderPads();renderMacros();renderGhost();
      };
      length.onchange=()=>send('ghost_clip_length',[kind?1:0,length.value].join(','));
      clearClip.onclick=()=>{ghostEdit=null;send('ghost_clip_clear',[kind?1:0,ghostSlot].join(','));renderMacros();renderGhost();};
      const runDown=e=>{e.preventDefault();if(ghostPointer!==null)return;ghostPointer=e.pointerId??'key';send('ghost_clip_trigger',[kind?1:0,ghostSlot,1].join(','));};
      const runUp=e=>{if(ghostPointer===null||((e.pointerId??'key')!==ghostPointer))return;send('ghost_clip_trigger',[kind?1:0,ghostSlot,0].join(','));ghostPointer=null;};
      run.onpointerdown=e=>{run.setPointerCapture?.(e.pointerId);runDown(e);};run.onpointerup=run.onpointercancel=run.onlostpointercapture=runUp;
      run.onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();runDown(e);}};run.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();runUp(e);}};
      window.addEventListener('blur',()=>{if(ghostPointer!==null){send('ghost_clip_trigger',[kind?1:0,ghostSlot,0].join(','));ghostPointer=null;}});
      renderGhost();
    }
    function renderBank(){bank.replaceChildren();(kind?banks.visualBanks:['TIME / TRANSIENT','FILTER / TONE','STACK / CHAOS']).forEach((name,i)=>{
      const button=el('button',name);button.classList.toggle('active',i===b);
      button.onclick=()=>{release();b=i;selected=kind?b*32:banks.audioPresetForSlot(b*32);renderBank();renderPads();renderMacros();};bank.append(button);
    });}
    let prior='',ghostPrior='';
    function sync(){
      const state=[values.perf_grid,values.seq_running,values.seq_step,values.record_armed,values.ghost_record_armed].join('|');
      if(state!==prior){prior=state;renderSteps();arm.classList.toggle('active',!!Number(values.record_armed));ghostRender();}
      const g=[values.ghost_meta,kind?values.ghost_visual_data:values.ghost_data].join('|');if(g!==ghostPrior){ghostPrior=g;ghostRender();}
    }
    renderBank();renderPads();renderMacros();renderSteps();
    instances[kind?1:0]={trigger:(pad,on,token,velocity=127)=>{
      pad=Math.max(0,Math.floor(Number(pad)||0));
      const id=kind?pad:banks.audioPresetForSlot(pad);
      if(id<0||id>=128||(!kind&&pad>=88))return;
      if(!on){up(token);return;}
      b=Math.floor(pad/32);renderBank();down(id,token,21+pad,velocity);renderPads();
    }};
    return sync;
  }
  function draw(ctx,w,h,{frame,remote:raw}){
    remote=raw||'-1';
    const e=local||(performance.now()-lastRelease>350?parse(remote):null);
    if(!e)return;
    if(!frameBuffer){frameBuffer=document.createElement('canvas');feedback=document.createElement('canvas');}
    if(frameBuffer.width!==w||frameBuffer.height!==h){frameBuffer.width=feedback.width=w;frameBuffer.height=feedback.height=h;}
    const f=frameBuffer.getContext('2d'),g=feedback.getContext('2d'),m=e.m,mode=e.id%8;
    f.clearRect(0,0,w,h);f.drawImage(ctx.canvas,0,0);
    const a=m[0]*m[1],t=frame*.03*(.2+m[2]*3),scale=1+m[3]*.25;
    ctx.save();ctx.globalAlpha=m[1];ctx.translate(w/2,h/2);
    if(mode===0){ctx.translate(Math.sin(t*2)*w*a*.06,Math.cos(t)*h*a*.04);ctx.scale(scale,scale);}
    if(mode===1){ctx.filter='hue-rotate('+a*90+'deg)';ctx.translate(a*w*.04*Math.sin(t),0);}
    if(mode===2){ctx.scale(-1,1);}
    if(mode===3){ctx.drawImage(feedback,-w/2,-h/2);ctx.globalAlpha=a*.65;ctx.scale(scale,scale);}
    if(mode===4){ctx.scale(1+a*(.5+.5*Math.sin(t)),1+a*(.5+.5*Math.cos(t)));ctx.filter='brightness('+(1+a)+')';}
    if(mode===5){ctx.filter='contrast('+(1+a)+')';}
    if(mode===6){ctx.rotate(Math.sin(t)*a*Math.PI/3);ctx.scale(scale,scale);}
    if(mode===7){ctx.filter='hue-rotate('+m[5]*180+'deg) saturate('+(1+a)+')';ctx.rotate(a*.12*Math.sin(t));}
    ctx.drawImage(frameBuffer,-w/2,-h/2);ctx.restore();
    if(mode===5||mode===1){
      ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=a*.35;
      if(mode===1){ctx.drawImage(frameBuffer,w*.025*a,0);ctx.drawImage(frameBuffer,-w*.025*a,0);}
      else{ctx.fillStyle='#77f0df';for(let y=0;y<h;y+=Math.max(2,Math.round(8-6*m[7])))ctx.fillRect(0,y,w,1);}
      ctx.restore();
    }
    g.clearRect(0,0,w,h);g.drawImage(ctx.canvas,0,0);
  }
  function midiTrigger(destination,pad,on,token,velocity=127){
    const targets=destination==='both'?[0,1]:[destination==='visual'?1:0];
    for(const i of targets)instances[i]?.trigger(pad,on,String(token),velocity);
  }
  window.aftertimePerformance={mount,draw,midiTrigger};
})();
