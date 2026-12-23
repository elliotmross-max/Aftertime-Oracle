/* Non-destructive, smoothed audio modulation for the browser renderer. */
(() => {
  'use strict';
  const state={enabled:true,amount:.35,sensitivity:.55,lag:.35};
  try{const v=JSON.parse(localStorage.getItem('aftertime-audio-motion')||'null');
    if(v)for(const k of Object.keys(state))if(typeof v[k]===typeof state[k])state[k]=typeof v[k]==='number'?Math.max(0,Math.min(1,v[k])):v[k];
  }catch(_){}
  const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
  const signals={low:0,mid:0,high:0,level:0,hit:0};
  // Source and depth are chosen per destination to keep the picture readable.
  const routes={
    intensity:['level',.7],warp:['low',.8],blend:['mid',.35],trail:['low',-.45],
    motion:['hit',.75],echo:['low',.6],hue:['mid',.32],brightness:['high',.55],decay:['level',.3],
    vfx_amount:['level',.65],vfx_rate:['high',.45],vfx_scale:['low',.5],vfx_feedback:['mid',.5],
    vfx_mix:['level',.4],vfx_phase:['mid',.35],vfx_react:['hit',.5],pulse_width:['mid',.3],
    touch_radius:['low',.45],touch_strength:['level',.5],touch_decay:['mid',.4],
    action_size:['low',.6],action_power:['level',.65],action_decay:['mid',.4],
    palette_fade:['level',.35],palette_spread:['high',.4]
  };
  const layerRoutes={opacity:['level',.4],scale:['low',.45],rotation:['mid',.3],speed:['high',.35],warp:['low',.5],blend:['mid',.35]};
  let last=null;
  function tick(v,now=performance.now()){
    const dt=last===null?0:Math.min(.1,Math.max(0,(now-last)/1000));last=now;
    const gain=1+state.sensitivity*8;
    const raw=[clamp(Number(v.band_low)*gain),clamp(Number(v.band_mid)*gain),clamp(Number(v.band_high)*gain)];
    const target={low:raw[0],mid:raw[1],high:raw[2],level:Math.max(...raw,clamp(Number(v.fx_energy)*gain))};
    target.hit=clamp((target.low-signals.low)*4+Number(v.midi_velocity||0)*.12*(target.level>0?1:0));
    for(const k of Object.keys(signals)){
      const tau=k==='hit'?.12:(.025+state.lag*.6)*(target[k]>signals[k]?.45:1);
      signals[k]+=(target[k]-signals[k])*(1-Math.exp(-dt/tau));
    }
  }
  function route(key){
    if(routes[key])return routes[key];
    const m=/^layer_[1-4]_(.+)$/.exec(key);return m?layerRoutes[m[1]]:null;
  }
  function apply(key,base){
    const r=route(key);if(!state.enabled||!r||!Number.isFinite(Number(base)))return base;
    const b=clamp(base),delta=signals[r[0]]*r[1]*state.amount;
    return clamp(b+delta*(delta>0?1-b:b));
  }
  function renderValues(v){
    const out=Object.create(v);
    for(const key of Object.keys(routes))if(key in v)out[key]=apply(key,v[key]);
    return out;
  }
  function mount(root){
    if(!root)return;
    const box=document.createElement('section');box.className='mix-console';
    const title=document.createElement('h3');title.textContent='Automatic audio motion';box.append(title);
    const save=()=>{try{localStorage.setItem('aftertime-audio-motion',JSON.stringify(state));}catch(_){}};
    const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=state.enabled;
    c.onchange=()=>{state.enabled=c.checked;save();};l.append(c,document.createTextNode(' REACT TO AUDIO'));box.append(l);
    for(const [key,name] of [['amount','RESPONSE'],['sensitivity','SENSITIVITY'],['lag','SMOOTHING']]){
      const row=document.createElement('label'),i=document.createElement('input'),o=document.createElement('output');
      row.textContent=name+' ';i.type='range';i.min=0;i.max=1;i.step=.01;i.value=state[key];
      const update=()=>o.textContent=Math.round(state[key]*100)+'%';
      i.oninput=()=>{state[key]=Number(i.value);update();save();};update();row.append(i,o);box.append(row);
    }
    const note=document.createElement('small');note.textContent='Audio bands gently move continuous visual controls around their saved values. World and effect selections stay fixed.';box.append(note);root.prepend(box);
  }
  window.aftertimeAudioMotion={state,tick,apply,renderValues,mount};
})();
