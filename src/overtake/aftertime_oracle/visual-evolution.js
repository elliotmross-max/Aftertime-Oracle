/* Continuous browser-side modulation with occasional crossfaded scene changes. */
(() => {
  'use strict';
  const state={enabled:false,rate:30,depth:.45,complexity:.65,audio:.4,fade:5,scenes:true,keepMedia:true,seed:1};
  try{const p=JSON.parse(localStorage.getItem('aftertime-visual-evolution')||'null');
    if(p)for(const k of Object.keys(state))if(typeof p[k]===typeof state[k])state[k]=p[k];
  }catch(_){}
  const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
  const ranges={intensity:.65,warp:1,blend:.45,trail:.75,motion:1,echo:.85,hue:.65,brightness:.55,decay:.6,
    vfx_amount:.9,vfx_rate:.8,vfx_scale:.8,vfx_feedback:.8,vfx_mix:.55,vfx_phase:.9,
    touch_radius:.6,touch_strength:.65,touch_decay:.65,action_size:.7,action_power:.7,action_decay:.7,
    palette_fade:.65,palette_spread:.8};
  const layer={opacity:.5,scale:.8,rotation:1,speed:.8,warp:.8,blend:.6};
  let phase=0,last=null,next=0,transition=null,transitionStart=0,changeScene=null,serial=0;
  function hash(n){let x=Math.imul(n^0x9e3779b9,0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return ((x^(x>>>16))>>>0)/4294967296;}
  function route(k){if(k in ranges)return ranges[k];const m=/^layer_[1-4]_(.+)$/.exec(k);return m?layer[m[1]]:0;}
  function value(k,base){
    const depth=route(k);if(!state.enabled||!depth||!Number.isFinite(Number(base)))return base;
    const key=[...k].reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)|0,state.seed|0);
    const wave=f=>{const n=Math.floor(f),u=f-n,t=u*u*(3-2*u);return (hash(key^Math.imul(n+1,17389))*(1-t)+hash(key^Math.imul(n+2,17389))*t)*2-1;};
    const a=clamp(state.complexity),motion=wave(phase)*(1-a*.55)+wave(phase*2.37+19)*a*.55;
    const b=clamp(base),d=motion*depth*clamp(state.depth)*.85;
    return clamp(b+d*(d>0?1-b:b));
  }
  function renderValues(v){
    if(!state.enabled)return v;
    const out=Object.create(v);for(const k of Object.keys(ranges))if(k in v)out[k]=value(k,v[k]);return out;
  }
  function tick(canvas,now=performance.now()){
    const dt=last===null?0:Math.min(.1,Math.max(0,(now-last)/1000));last=now;
    if(!state.enabled){next=0;transition=null;return;}
    const seconds=Math.max(3,Math.min(180,Number(state.rate)||30));
    phase+=dt/seconds;
    if(!next)next=now+seconds*1000;
    if(now>=next){
      next=now+seconds*1000;
      if(state.scenes&&changeScene){
        if(state.fade>0){transition=document.createElement('canvas');transition.width=canvas.width;transition.height=canvas.height;
          transition.getContext('2d').drawImage(canvas,0,0);transitionStart=now;}
        serial++;changeScene({preserveMedia:state.keepMedia,useLibrary:!state.keepMedia});
      }
    }
  }
  function finish(ctx,w,h,now=performance.now()){
    if(!transition)return;
    const t=clamp((now-transitionStart)/Math.max(1,state.fade*1000));
    if(t>=1){transition=null;return;}
    ctx.save();ctx.globalAlpha=1-t*t*(3-2*t);ctx.drawImage(transition,0,0,w,h);ctx.restore();
  }
  function randomize(){
    state.rate=3+Math.random()*177;state.depth=Math.random();state.complexity=Math.random();
    state.audio=Math.random();state.fade=Math.random()*20;state.seed=(Math.random()*2147483647)|0;
    phase=0;next=0;
    try{localStorage.setItem('aftertime-visual-evolution',JSON.stringify(state));}catch(_){}
    const root=document.getElementById('global-video-fx');
    if(root){const ranges=root.querySelectorAll('input[type="range"]');const keys=['rate','depth','complexity','audio','fade'];ranges.forEach((el,i)=>{el.value=state[keys[i]];el.dispatchEvent(new Event('input'));});}
  }
  function mount(root,callback){
    if(!root)return;changeScene=callback;
    const box=document.createElement('section');box.className='mix-console';
    const title=document.createElement('h3');title.textContent='Visual evolution';box.append(title);
    const save=()=>{try{localStorage.setItem('aftertime-visual-evolution',JSON.stringify(state));}catch(_){}};
    for(const [key,name] of [['enabled','ENABLE EVOLUTION'],['scenes','CHANGE WORLD / SCENE'],['keepMedia','KEEP CURRENT MEDIA']]){
      const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=state[key];
      i.onchange=()=>{state[key]=i.checked;next=0;save();};l.append(i,document.createTextNode(' '+name));box.append(l);
    }
    for(const [key,name,min,max,step] of [['rate','SCENE RATE / SECONDS',3,180,1],['depth','MOVEMENT DEPTH',0,1,.01],
      ['complexity','VARIATION',0,1,.01],['audio','AUDIO INFLUENCE',0,1,.01],['fade','SCENE FADE / SECONDS',0,20,.5]]){
      const l=document.createElement('label'),i=document.createElement('input'),o=document.createElement('output');
      l.textContent=name+' ';i.type='range';i.min=min;i.max=max;i.step=step;i.value=state[key];
      const update=()=>o.textContent=key==='rate'||key==='fade'?Number(state[key]).toFixed(key==='fade'?1:0)+' s':Math.round(state[key]*100)+'%';
      i.oninput=()=>{state[key]=Number(i.value);if(key==='rate')next=0;update();save();};update();l.append(i,o);box.append(l);
    }
    const b=document.createElement('button');b.type='button';b.textContent='NEW EVOLUTION SEED';b.onclick=()=>{state.seed=(Math.random()*2147483647)|0;phase=0;next=0;save();};box.append(b);
    const note=document.createElement('small');note.textContent='Smooth movement runs continuously. Scene changes are crossfaded. Keep Current Media preserves your loaded source.';box.append(note);root.prepend(box);
  }
  window.aftertimeEvolution={state,value,renderValues,tick,finish,mount,randomize};
})();
