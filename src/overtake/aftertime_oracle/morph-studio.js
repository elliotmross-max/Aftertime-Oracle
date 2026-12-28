(() => {
  'use strict';
  const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
  const clone=v=>JSON.parse(JSON.stringify(v));
  const points=Array.from({length:8},(_,i)=>[(i%4)/3,Math.floor(i/4)]);
  function weights(x,y,valid){
    const w=points.map(([a,b],i)=>valid(i)?1/Math.max(1e-8,((x-a)**2+(y-b)**2)**2):0);
    const sum=w.reduce((a,b)=>a+b,0);return sum?w.map(v=>v/sum):w;
  }
  function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
  function button(text,fn){const b=el('button',text);b.type='button';b.onclick=fn;return b;}
  function surface(root,title,description,onMove){
    const box=el('section',null,'morph-panel'),pad=el('div',null,'morph-pad'),dot=el('i',null,'morph-dot');
    box.append(el('h3',title),el('p',description));pad.tabIndex=0;pad.setAttribute('role','group');
    pad.setAttribute('aria-label',title+' XY position. Use arrow keys to move.');
    for(let i=0;i<8;i++){const a=button(String(i+1),()=>{const [x,y]=points[i];move(x,y);});
      a.className='morph-anchor';a.style.left=(5+90*points[i][0])+'%';a.style.top=(8+84*points[i][1])+'%';pad.append(a);}
    pad.append(dot);box.append(pad);root.append(box);
    let x=.5,y=.5,drag=false;
    function move(a,b){x=clamp(a);y=clamp(b);dot.style.left=(5+90*x)+'%';dot.style.top=(8+84*y)+'%';onMove(x,y);}
    function pointer(e){const r=pad.getBoundingClientRect();move(((e.clientX-r.left)/r.width-.05)/.9,((e.clientY-r.top)/r.height-.08)/.84);}
    pad.onpointerdown=e=>{if(e.target.closest('button'))return;drag=true;pad.setPointerCapture(e.pointerId);pointer(e);};
    pad.onpointermove=e=>{if(drag)pointer(e);};pad.onpointerup=pad.onpointercancel=()=>drag=false;
    pad.onkeydown=e=>{const d={ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]}[e.key];
      if(d&&e.target===pad){e.preventDefault();move(x+d[0],y+d[1]);}};
    dot.style.left='50%';dot.style.top='50%';return {position:(a,b)=>{x=a;y=b;dot.style.left=(5+90*x)+'%';dot.style.top=(8+84*y)+'%';},move,box};
  }
  function mountAudio(root,api){
    if(!root)return;
    const box=el('section',null,'morph-panel morph-audio'),status=el('p','Select a track, then generate eight variations from its current sound.','source-note');
    box.append(el('h3','INSTRUMENT MORPH'),el('p','Generate eight playable variations from the current sound. Each encoder blends toward its own variation; pitch, notes and sequence stay fixed.'));
    const toolbar=el('div',null,'morph-tools'),randomize=button('RANDOMIZE 8 VARIATIONS',()=>{
      api.send('morph_randomize','1');levels.forEach(input=>{input.value='0';});
    });randomize.className='morph-randomize';toolbar.append(randomize);box.append(toolbar);
    const spectrum=el('div',null,'morph-orbit-spectrum');spectrum.setAttribute('role','img');
    spectrum.setAttribute('aria-label','Eight variation spectrum orbit. The eight controls blend from the current sound toward each variation.');
    for(let i=0;i<40;i++){const bar=el('i');bar.className='morph-spectrum-bar';bar.style.setProperty?.('--i',String(i));bar.style.height=(20+Math.abs(Math.sin(i*.73))*38)+'%';spectrum.append(bar);}
    const orbit=el('div',null,'morph-orbit');orbit.append(el('b','CURRENT SOUND','morph-orbit-core'));
    const anchors=[];for(let i=0;i<8;i++){const anchor=el('span','V'+(i+1),'morph-orbit-anchor');anchor.style.setProperty?.('--angle',String(i*45));orbit.append(anchor);anchors.push(anchor);}
    spectrum.append(orbit);box.append(spectrum);
    const mix=el('section',null,'morph-panel');mix.append(el('h3','EIGHT VARIATION AMOUNTS'),el('p','Zero keeps the current tone. Turn one encoder toward a variation, or combine several.'));
    const faders=el('div',null,'morph-tools morph-variation-grid'),levels=[];
    for(let i=0;i<8;i++){
      const label=el('label','VARIATION '+(i+1)),input=el('input'),readout=el('output','0%');input.type='range';input.min=0;input.max=1;input.step=.01;
      input.setAttribute('aria-label','Variation '+(i+1)+' amount');input.oninput=()=>{api.send('morph_weight_'+i,input.value);readout.textContent=Math.round(Number(input.value)*100)+'%';anchors[i].classList.toggle('active',Number(input.value)>0);};
      label.append(input,readout);faders.append(label);levels.push(input);
    }
    mix.append(faders);root.replaceChildren(box,mix,status);
    let current=-1,kind=-1;
    let lastStatus='';
    setInterval(()=>{
      if(current!==api.track()||kind!==api.mode()){current=api.track();kind=api.mode();lastStatus='';}
      const s=api.status(),weightStatus=String(api.weights?.()||'');if(!s||s+'|'+weightStatus===lastStatus)return;lastStatus=s+'|'+weightStatus;
      const [mask,x,y]=s.split(',').map(Number);
      const weights=weightStatus.split(',').map(Number);
      levels.forEach((input,i)=>{input.disabled=!(mask&(1<<i));
        if(weights.length===9&&document.activeElement!==input){input.value=String(weights[i+1]);input.parentNode.children[1].textContent=Math.round(weights[i+1]*100)+'%';}
        anchors[i].classList.toggle('loaded',!!(mask&(1<<i)));});
      status.textContent='TRACK '+(current+1)+' · '+(kind?'DRUM KIT':'SYNTH')+' · '+Array.from({length:8},(_,i)=>!!(mask&(1<<i))).filter(Boolean).length+'/8 VARIATIONS';
    },400);
  }
  let visual=null,transition=null;
  function mountVisual(root,adapter){
    if(!root)return;
    const storage='aftertime-visual-morph-v1';let slots=Array(8).fill(null),dominant=-1,active=false,x=.5,y=.5,mixed={};
    let levels=Array(8).fill(0);const faders=[];
    try{const data=JSON.parse(localStorage.getItem(storage)||'null');if(Array.isArray(data)&&data.length===8)slots=data;}catch(_){}
    const save=()=>{try{localStorage.setItem(storage,JSON.stringify(slots));}catch(_){}};
    function set(a,b,manual=false){
      x=a;y=b;
      if(!manual)levels=weights(x,y,i=>!!slots[i]);
      const raw=levels.map((v,i)=>slots[i]?v:0),sum=raw.reduce((a,b)=>a+b,0);
      if(!sum)return;const w=raw.map(v=>v/sum);
      faders.forEach((f,i)=>{f.disabled=!slots[i];if(document.activeElement!==f)f.value=String(levels[i]);});
      active=true;let best=w.indexOf(Math.max(...w));
      if(best!==dominant){
        if(adapter.canvas){const c=document.createElement('canvas');c.width=adapter.canvas.width;c.height=adapter.canvas.height;
          c.getContext('2d').drawImage(adapter.canvas,0,0);transition={canvas:c,start:performance.now()};}
        adapter.restore(slots[best]);dominant=best;
      }
      mixed={};for(const key of Object.keys(slots[best].values||{})){
        const categorical=key==='vfx_mode';mixed[key]=categorical?slots[best].values[key]:
          w.reduce((v,q,i)=>v+q*(Number(slots[i]?.values?.[key])||0),0);
      }
      const palettes=window.aftertimePalettes;
      if(palettes?.colors){
        const cs=slots.map(s=>palettes.colors[s?.palette?.preset??0]||palettes.colors[0]);
        palettes.setMorphPalette(Array.from({length:8},(_,k)=>Array.from({length:3},(_,c)=>w.reduce((v,q,i)=>v+q*cs[i][k][c],0))));
      }
    }
    function stop(){active=false;dominant=-1;transition=null;window.aftertimePalettes?.setMorphPalette(null);}
    const pad=surface(root,'STARGATE MORPH','Capture up to eight visual scenes. Drag to blend parameters and colors. The nearest scene supplies the world and media.',set);
    const mix=el('section',null,'morph-panel'),controls=el('div',null,'morph-tools');
    mix.append(el('h3','SCENE MIX'),el('p','Blend the eight captured scenes independently.'));
    for(let i=0;i<8;i++){const label=el('label','SCENE '+(i+1)),f=el('input');f.type='range';f.min=0;f.max=1;f.step=.01;f.disabled=!slots[i];
      f.setAttribute('aria-label','Visual scene '+(i+1)+' weight');f.oninput=()=>{
        if(!active)levels=weights(x,y,j=>!!slots[j]);
        levels[i]=Number(f.value);set(x,y,true);
      };label.append(f);controls.append(label);faders.push(f);}
    mix.append(controls);root.append(mix);
    const rows=el('div',null,'morph-slots');root.append(rows,button('RELEASE MORPH',stop),
      el('p','Imported media stays available for this browser session. Capture again after reopening to reconnect media.','source-note'));
    function refresh(){rows.replaceChildren();for(let i=0;i<8;i++){
      const row=el('div',null,'morph-slot');row.classList.toggle('filled',!!slots[i]);row.append(el('span','SCENE '+(i+1),'morph-slot-label'),
        button('CAPTURE SCENE',()=>{slots[i]=clone(adapter.capture());faders[i].disabled=false;save();refresh();}),
        button('RECALL',()=>{if(slots[i])pad.move(...points[i]);}));
      rows.append(row);
    }}refresh();
    visual={values:()=>active?mixed:null};
  }
  function applyVisual(base){const v=visual?.values();if(v)Object.assign(base,v);}
  function finish(ctx,w,h){if(!transition)return;const alpha=1-(performance.now()-transition.start)/450;
    if(alpha<=0){transition=null;return;}ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(transition.canvas,0,0,w,h);ctx.restore();}
  window.aftertimeMorph={mountAudio,mountVisual,applyVisual,finish};
})();
