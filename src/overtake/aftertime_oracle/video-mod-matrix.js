/* Browser-side modulation for the live Stargate. Base controls remain unchanged. */
(() => {
  'use strict';
  const targets={
    touch_radius:'Touch / radius',touch_strength:'Touch / strength',touch_decay:'Touch / trail duration',
    action_size:'Action FX / size',action_power:'Action FX / power',action_decay:'Action FX / time',
    touch_mode:'Touch / effect selection',intensity:'Field / intensity',warp:'Field / warp',
    blend:'Field / blend',trail:'Field / persistence',motion:'Field / motion',echo:'Field / echo',
    hue:'Field / color',brightness:'Field / brightness',vfx_amount:'Global FX / amount',
    vfx_rate:'Global FX / rate',vfx_scale:'Global FX / scale',vfx_feedback:'Global FX / feedback',
    vfx_mix:'Global FX / mix',vfx_phase:'Global FX / phase',palette_fade:'Palette / fade intensity',
    palette_spread:'Palette / screen spread'
  };
  for(let i=0;i<4;i++)for(const key of Object.keys(window.aftertimeVideoLayerParameters||{}))
    targets['layer_'+(i+1)+'_'+key]='Layer '+(i+1)+' / '+key.replace(/([A-Z])/g,' $1').toLowerCase();
  const sources=['Video LFO 1','Video LFO 2','Video envelope 1','Video envelope 2','MIDI velocity','Low band','Mid band','High band','Drum sidechain 1','Drum sidechain 2','Drum sidechain 3','Drum sidechain 4','Synth LFO 1','Synth LFO 2','Rack LFO 1','Rack LFO 2','Rack LFO 3','Rack LFO 4','Rack envelope 1','Rack envelope 2'];
  const envDefaults=()=>({trigger:'MIDI',attack:.02,decay:.25,sustain:.5,release:.3});
  let state={lfos:[{shape:'Sine',rate:.5,sync:false},{shape:'Triangle',rate:.25,sync:false}],
    envs:[envDefaults(),envDefaults()],routes:[]};
  try{const saved=JSON.parse(localStorage.getItem('aftertime-video-matrix-v1')||'null');
    if(saved&&saved.lfos?.length===2&&saved.envs?.length===2&&Array.isArray(saved.routes))state=saved;
  }catch(_){}
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number(x)||0));
  const save=()=>{try{localStorage.setItem('aftertime-video-matrix-v1',JSON.stringify(state));}catch(_){}window.aftertimePatchbay?.refresh();};
  const phases=[0,0], envelopes=[{stage:'idle',v:0,gate:false},{stage:'idle',v:0,gate:false}];
  const offsets={},slewed=new Map(), signals=Array(sources.length).fill(0), held=new Set(), pointers=new Set();
  let last=null,lastMidi=null,lastBeat=null;
  function stage(e,name){e.stage=name;e.elapsed=0;e.start=e.v;}
  function gate(i,on,retrigger=false){
    const e=envelopes[i];
    if(on&&(!e.gate||retrigger))stage(e,'attack');
    if(!on&&e.gate)stage(e,'release');
    e.gate=on;
  }
  function envelope(i,dt){
    const e=envelopes[i],p=state.envs[i];
    const seconds=k=>.005+clamp(p[k])**2*(k==='release'?5:3);
    e.elapsed=(e.elapsed||0)+dt;
    const f=k=>Math.min(1,e.elapsed/seconds(k));
    if(e.stage==='attack'){e.v=e.start+(1-e.start)*f('attack');if(f('attack')>=1)stage(e,'decay');}
    else if(e.stage==='decay'){e.v=1+(clamp(p.sustain)-1)*f('decay');if(f('decay')>=1)stage(e,'sustain');}
    else if(e.stage==='sustain')e.v=clamp(p.sustain);
    else if(e.stage==='release'){e.v=e.start*(1-f('release'));if(f('release')>=1){e.v=0;stage(e,'idle');}}
    return clamp(e.v);
  }
  function tick(values,now=performance.now()){
    const dt=last===null?0:clamp((now-last)/1000,0,.1);last=now;
    const bpm=clamp(values.tempo||120,40,240),midi=Number(values.midi_rev),beat=Number(values.seq_step);
    const hit=lastMidi!==null&&midi!==lastMidi,step=lastBeat!==null&&beat!==lastBeat&&beat%4===0&&Boolean(Number(values.seq_running));
    lastMidi=midi;lastBeat=beat;
    for(let i=0;i<2;i++){
      const l=state.lfos[i],hz=l.sync?(bpm/60)*[.25,.5,1,2,4,8][Math.min(5,Math.floor(clamp(l.rate)*6))]:.03+clamp(l.rate)**2*12;
      phases[i]=(phases[i]+dt*hz)%1;const p=phases[i];
      signals[i]=l.shape==='Triangle'?1-4*Math.abs(p-.5):l.shape==='Saw'?2*p-1:l.shape==='Pulse'?(p<.5?1:-1):Math.sin(p*Math.PI*2);
      const env=state.envs[i],tr=env.trigger;
      if(tr==='MIDI'){
        // MIDI follows the held-note gate, with a short fallback for one-shot drums.
        const e=envelopes[i],heldNotes=Number(values.midi_count)>0;
        if(hit&&!heldNotes)e.until=now+Math.max(40,60000/bpm/4);
        const on=heldNotes||now<(e.until||0);
        gate(i,on,hit&&on);
      }else if(tr==='Beat'){
        const e=envelopes[i];if(step){gate(i,true,true);e.until=now+Math.max(60,60000/bpm/4);}
        if(e.gate&&now>=(e.until||0))gate(i,false);
      }else gate(i,tr==='Touch'?pointers.size>0:held.has(i));
      signals[i+2]=envelope(i,dt);
    }
    signals[4]=clamp(values.midi_velocity);signals[5]=clamp(values.band_low);signals[6]=clamp(values.band_mid);signals[7]=clamp(values.band_high);
    const side=String(values.side_levels||"").split(",");for(let i=0;i<4;i++)signals[8+i]=clamp(side[i]);
    signals[12]=Number(values.lfo1_value)||0;signals[13]=Number(values.lfo2_value)||0;
    const rack=String(values.master_signals||"").split("|");for(let i=0;i<6;i++)signals[14+i]=Number(rack[i])||0;
    for(const k of Object.keys(offsets))delete offsets[k];
    state.routes.forEach((r,i)=>{
      if(!r.enabled||!Object.hasOwn(targets,r.to)||!Number.isInteger(r.from)||r.from<0||r.from>=signals.length)return;
      const amount=clamp(r.amount,-1,1),goal=signals[r.from]*amount;
      const tau=clamp(r.lag,0,2),old=slewed.get(i)??goal;
      const v=tau?old+(goal-old)*(1-Math.exp(-dt/tau)):goal;slewed.set(i,v);
      offsets[r.to]=(offsets[r.to]||0)+v;
    });
    const out=Object.create(values);
    for(const [key,v] of Object.entries(offsets))if(key in values)out[key]=clamp(Number(values[key])+v);
    if(meters)meters.forEach((el,i)=>el.value=signals[i].toFixed(2));
    patchMeters.forEach((el,i)=>el.value=signals[i].toFixed(2));
    return out;
  }
  const value=(key,base)=>{
    const v=clamp(Number(base)+(offsets[key]||0));
    const audio=window.aftertimeAudioMotion?.apply(key,v)??v;
    return window.aftertimeEvolution?.value(key,audio)??audio;
  };
  let meters=null,patchMeters=[];
  let renderRoutes=()=>{};
  function mount(root,canvas){
    if(!root)return;
    const el=(tag,txt)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e;};
    const heading=el('h3','Video modulation matrix'),note=el('p','Browser modulation affects Stargate and touch effects. Changes to base controls remain intact.');
    root.append(heading,note);
    const sourceGrid=el('div');sourceGrid.className='matrix-sources';root.append(sourceGrid);
    function select(label,options,current,change){
      const wrap=el('label',label+' '),s=el('select');
      options.forEach((v,i)=>{const o=el('option',v);o.value=String(i);s.append(o);});
      s.value=String(current);s.onchange=()=>{change(Number(s.value));save();};wrap.append(s);return wrap;
    }
    function range(label,current,min,max,step,change,format){
      const wrap=el('label',label+' '),input=el('input'),out=el('output',format(current));
      input.type='range';input.min=min;input.max=max;input.step=step;input.value=current;
      input.oninput=()=>{const v=Number(input.value);change(v);out.textContent=format(v);save();};wrap.append(input,out);return wrap;
    }
    const pct=v=>Math.round(v*100)+'%';meters=[];
    state.lfos.forEach((l,i)=>{
      const box=el('section');box.className='mod-panel';box.append(el('h4','LFO '+(i+1)));
      const shapes=['Sine','Triangle','Saw','Pulse'];
      box.append(select('SHAPE',shapes,Math.max(0,shapes.indexOf(l.shape)),n=>l.shape=shapes[n]));
      const clock=['Free','Tempo'];box.append(select('CLOCK',clock,l.sync?1:0,n=>l.sync=Boolean(n)));
      box.append(range('RATE',l.rate,0,1,.01,v=>l.rate=v,pct));
      const m=el('output','0.00');meters[i]=m;box.append(m);sourceGrid.append(box);
    });
    state.envs.forEach((env,i)=>{
      const box=el('section');box.className='mod-panel';box.append(el('h4','Envelope '+(i+1)));
      const triggers=['MIDI','Beat','Touch','Manual'];
      box.append(select('TRIGGER',triggers,Math.max(0,triggers.indexOf(env.trigger)),n=>env.trigger=triggers[n]));
      for(const k of ['attack','decay','sustain','release'])box.append(range(k.toUpperCase(),env[k],0,1,.01,v=>env[k]=v,pct));
      const b=el('button','HOLD GATE');b.type='button';
      b.onpointerdown=e=>{held.add(i);b.setPointerCapture(e.pointerId);};
      for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>held.delete(i));
      const m=el('output','0.00');meters[i+2]=m;box.append(b,m);sourceGrid.append(box);
    });
    const patch=el('section');patch.className='matrix-patch';root.append(el('h4','Source destinations'),patch);
    const dest=Object.keys(targets);
    sources.forEach((name,i)=>{
      const row=el('div');row.className='matrix-patch-row';row.append(el('strong',name));
      const choice=el('select');choice.setAttribute('aria-label',name+' destination');
      for(const [key,label] of [['','OFF'],...dest.map(k=>[k,targets[k]])]){
        const o=el('option',label);o.value=key;choice.append(o);
      }
      const existing=state.routes.find(r=>r.quick===i);
      choice.value=existing?.to||'';
      const amount=el('input');amount.type='range';amount.min=-1;amount.max=1;amount.step=.01;amount.value=existing?.amount??.5;
      amount.setAttribute('aria-label',name+' depth');
      const out=el('output','');const show=()=>out.textContent=Math.round(Number(amount.value)*100)+'%';show();
      function update(){
        const at=state.routes.findIndex(r=>r.quick===i);
        if(!choice.value){if(at>=0)state.routes.splice(at,1);}
        else if(at>=0)Object.assign(state.routes[at],{to:choice.value,amount:Number(amount.value),enabled:true});
        else if(state.routes.length<24)state.routes.push({quick:i,enabled:true,from:i,to:choice.value,amount:Number(amount.value),lag:.05});
        else choice.value='';
        slewed.clear();show();save();render();
      }
      choice.onchange=update;amount.oninput=update;
      const meter=el('output','0.00');meter.className='source-meter';meter.title='Current source value';row.append(choice,amount,out,meter);patch.append(row);
      patchMeters[i]=meter;
    });
    const routes=el('div');routes.className='matrix-routes';root.append(el('h4','Routes'),routes);
    function render(){
      routes.replaceChildren();
      state.routes.forEach((r,i)=>{
        const row=el('div');row.className='matrix-route';
        const enabled=el('input');enabled.type='checkbox';enabled.checked=Boolean(r.enabled);enabled.setAttribute('aria-label','Enable route '+(i+1));
        enabled.onchange=()=>{r.enabled=enabled.checked;save();};
        const dest=Object.keys(targets);
        row.append(enabled,select('FROM',sources,r.from,n=>r.from=n),
          select('TO',dest.map(k=>targets[k]),Math.max(0,dest.indexOf(r.to)),n=>r.to=dest[n]),
          range('DEPTH',r.amount,-1,1,.01,v=>r.amount=v,v=>Math.round(v*100)+'%'),
          range('LAG',r.lag,0,2,.01,v=>r.lag=v,v=>Math.round(v*1000)+' ms'));
        const remove=el('button','REMOVE');remove.type='button';remove.onclick=()=>{state.routes.splice(i,1);slewed.clear();save();render();};row.append(remove);routes.append(row);
      });
    }
    renderRoutes=render;
    const add=el('button','ADD ROUTE');add.type='button';add.onclick=()=>{
      if(state.routes.length>=24)return;
      state.routes.push({enabled:true,from:0,to:'action_power',amount:.5,lag:.05});save();render();
    };root.append(add);
    const example=el('button','ADD TOUCH EXAMPLE');example.type='button';example.onclick=()=>{
      if(state.routes.length>21)return;
      state.routes.push(
        {enabled:true,from:0,to:'touch_radius',amount:.22,lag:.05},
        {enabled:true,from:0,to:'action_size',amount:.25,lag:.05},
        {enabled:true,from:2,to:'action_power',amount:.7,lag:.02}
      );save();render();
    };root.append(example);render();
    if(canvas){
      canvas.addEventListener('pointerdown',e=>pointers.add(e.pointerId));
      for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>pointers.delete(e.pointerId));
    }
  }
  function addRoute(from,to,amount=.5,lag=.05){
    if(state.routes.length>=24||!Object.hasOwn(targets,to))return false;
    const source=Number(from);if(!Number.isInteger(source)||source<0||source>=sources.length)return false;
    state.routes.push({enabled:true,from:source,to,amount:clamp(amount,-1,1),lag:clamp(lag,0,2)});
    save();renderRoutes();return true;
  }
  window.aftertimeVideoMod={mount,tick,value,state,addRoute,signals:()=>signals.slice(0,4),sourceNames:sources,targets};
})();
