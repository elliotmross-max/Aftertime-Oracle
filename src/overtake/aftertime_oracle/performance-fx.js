(() => {
  'use strict';
  const banks=window.aftertimePerformanceBanks;
  let local=null,remote='-1',lastRelease=0,frameBuffer=null,feedback=null;
  const clamp=v=>Math.max(0,Math.min(1,v));
  function parse(s){const a=String(s||'-1').split(',').map(Number);return a.length===9&&a[0]>=0&&a[0]<128&&a.every(Number.isFinite)?{id:a[0],m:a.slice(1)}:null;}
  function mount(root,kind,send,values){
    if(!root||!banks)return;
    const el=(tag,s)=>{const e=document.createElement(tag);if(s!==undefined)e.textContent=s;return e;};
    const section=el('section');section.className='mix-console';root.append(section);
    section.append(el('h3',kind?'Visual performance pads':'Audio performance pads / FX machines'),el('p','Hold a pad to engage. Release to return to the mix. Record while playing to store hits on the 16-step lane.'));
    const bank=el('div'),grid=el('div'),mac=el('div'),steps=el('div');
    bank.className=steps.className='mix-buttons';grid.className='performance-grid';mac.className='master-controls';
    section.append(bank,grid,mac);
    let b=0,selected=0,held=new Map(),inputs=[];
    const storageKey='aftertime-perf-'+kind+'-v2';
    let config={enabled:{},macros:{}};
    try{config={...config,...JSON.parse(localStorage.getItem(storageKey)||'{}')};}catch(_){}
    const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(config));}catch(_){}};
    const macrosDefault=Array.from({length:128},(_,i)=>banks.preset(kind,i).macro);
    const enabled=key=>config.enabled[key]!==false;
    const macros=macrosDefault.map((m,i)=>Array.isArray(config.macros[i])&&config.macros[i].length===8?config.macros[i].map(v=>clamp(Number(v)||0)):m.slice());
    function remember(id){config.macros[id]=macros[id].slice();save();}
    function transmit(){
      const last=[...held.values()].pop(),data=last===undefined?'-1':[last,...macros[last]].join(',');
      if(kind){local=last===undefined?null:{id:last,m:macros[last].slice()};if(last===undefined)lastRelease=performance.now();}
      else window.aftertimeBrowserPerformance?.set(data,Number(values.tempo)||120);
      send(kind?'perf_visual':'perf_audio',data);
    }
    function down(id,token){selected=id;held.set(token,id);transmit();renderMacros();}
    function up(token){if(held.delete(token)){transmit();renderPads();}}
    function release(){if(held.size){held.clear();transmit();renderPads();}}
    window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
    function renderPads(){
      grid.replaceChildren();
      for(let j=0;j<32;j++){
        const id=b*32+j,button=el('button',banks.displayName(kind,id,macros[id]));button.type='button';
        button.classList.toggle('active',selected===id);
        button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);down(id,e.pointerId);button.classList.add('held');};
        button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{up(e.pointerId);button.classList.remove('held');};
        button.onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();down(id,'key');button.classList.add('held');}};
        button.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();up('key');button.classList.remove('held');}};
        grid.append(button);
      }
    }
    function renderMacros(){
      mac.replaceChildren();inputs=[];
      const labels=kind?banks.visualLabels:selected>=112?['DEPTH','MIX','LFO RATE','RESERVE','RESERVE','RESERVE','RESERVE','TRACK']:selected>=96?['DIVISION','WET','EXTRA STAGES','FEEDBACK','CUTOFF','DRIVE / GATE','DELAY / BITS','OUTPUT']:selected>=64?['DIVISION','WET','SWEEP','RESONANCE','CUTOFF','DRIVE','DELAY / BITS','OUTPUT']:banks.audioLabels;
      labels.forEach((label,i)=>{
        const w=el('label',label),r=el(!kind&&selected>=112&&i===7?'select':'input');
        if(r.tagName==='SELECT'){
          for(let t=0;t<4;t++){const opt=el('option','Track '+(t+1));opt.value=t/4;r.append(opt);}
        }else{r.type='range';r.min=0;r.max=1;r.step=!kind&&selected>=96&&selected<112&&i===2?1/15:.01;}
        r.value=macros[selected][i];
        w.append(r);mac.append(w);inputs.push(r);
        r.oninput=()=>{macros[selected][i]=+r.value;remember(selected);if(!kind&&selected>=96&&selected<112)renderPads();if([...held.values()].includes(selected))transmit();};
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
        release();selected=id;b=Math.floor(id/32);
        const base=macrosDefault[id];
        macros[id]=base.map((v,i)=>id>=112&&i===7?Math.floor(Math.random()*4)/4:clamp(v+(Math.random()-.5)*.65));
        if(!kind&&id>=96&&id<112){
          let extra=0;for(let j=0;j<4;j++)if(enabled('stage'+(j+4))&&Math.random()<.5)extra|=1<<j;
          if(id===96&&!extra)extra=1;
          macros[id][2]=extra/15;
        }
        remember(id);renderBank();renderPads();renderMacros();
      }
      random.onclick=()=>{const ids=Array.from({length:128},(_,i)=>i).filter(id=>banks.familyKeys(id).every(enabled));if(ids.length)randomize(choose(ids));};
      stack.onclick=()=>{
        const bits=Array.from({length:8},(_,i)=>i).filter(i=>enabled('stage'+i));
        if(!bits.length)return;
        let mask=0;for(const i of bits)if(Math.random()<.65)mask|=1<<i;
        if(!mask)mask=1<<choose(bits);
        const id=96+(mask&15);randomize(id);macros[id][2]=(mask>>4)/15;remember(id);renderMacros();
      };
      reset.onclick=()=>{macros[selected]=macrosDefault[selected].slice();remember(selected);renderMacros();};
    }
    section.append(el('p','Click a step to place the selected effect. Shift-click to erase a step. Synth pads modulate the chosen track while held.'));
    function renderBank(){bank.replaceChildren();(kind?banks.visualBanks:banks.banks).forEach((name,i)=>{
      const button=el('button',name);button.classList.toggle('active',i===b);
      button.onclick=()=>{release();b=i;selected=b*32;renderBank();renderPads();renderMacros();};bank.append(button);
    });}
    let prior='';
    function sync(){
      const state=[values.perf_grid,values.seq_running,values.seq_step,values.record_armed].join('|');
      if(state!==prior){prior=state;renderSteps();arm.classList.toggle('active',!!Number(values.record_armed));}
    }
    renderBank();renderPads();renderMacros();renderSteps();return sync;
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
  window.aftertimePerformance={mount,draw};
})();
