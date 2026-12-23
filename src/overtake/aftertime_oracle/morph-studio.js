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
    let last=0,tail=null;
    function send(x,y,force=false){const now=performance.now();tail=[x,y];if(force||now-last>=32){api.send('morph_xy',x.toFixed(4)+','+y.toFixed(4));last=now;tail=null;}}
    const pad=surface(root,'INSTRUMENT MORPH','Eight snapshots of the selected track. Drag to blend; tap a corner to recall. Notes and sequences stay intact.',(x,y)=>send(x,y));
    pad.box.querySelector('.morph-pad').addEventListener('pointerup',()=>{if(tail)send(...tail,true);});
    const rows=el('div',null,'morph-slots'),status=el('p','Select a track to edit its bank.','source-note');root.append(rows,status);
    let current=-1,kind=-1;
    function rebuild(){
      current=api.track();kind=api.mode();rows.replaceChildren();
      const presets=kind?api.presets?.kits:api.presets?.voices;
      const choices=kind?globalThis.aftertimeTonalMorph.kits:globalThis.aftertimeTonalMorph.voices;
      const select=el('select');select.setAttribute('aria-label','Factory preset for morph slot');
      choices.forEach(i=>{const o=el('option',presets[i][0]);o.value=i;select.append(o);});
      const tools=el('div',null,'morph-tools');
      tools.append(select,button('FILL 8 FROM FACTORY',()=>{if(!presets?.length)return;
        for(let i=0;i<8;i++)api.send('morph_factory',i+','+kind+','+choices[Math.floor(i*(choices.length-1)/7)]);}));
      rows.append(tools);
      for(let i=0;i<8;i++){
        const row=el('div',null,'morph-slot');row.append(el('span','SLOT '+(i+1),'morph-slot-label'));
        row.append(button('CAPTURE CURRENT',()=>api.send('morph_capture',i)),
          button('LOAD SELECTED',()=>api.send('morph_factory',i+','+kind+','+select.value)));
        rows.append(row);
      }
    }
    rebuild();let lastStatus='';
    setInterval(()=>{
      if(current!==api.track()||kind!==api.mode()){rebuild();lastStatus='';}
      const s=api.status();if(!s||s===lastStatus)return;lastStatus=s;
      const [mask,x,y]=s.split(',').map(Number);
      rows.querySelectorAll('.morph-slot').forEach((r,i)=>r.classList.toggle('filled',!!(mask&(1<<i))));
      status.textContent='Track '+(current+1)+' · '+(kind?'Drum kit':'Synth')+' · '+Array.from({length:8},(_,i)=>!!(mask&(1<<i))).filter(Boolean).length+'/8 snapshots';
      if(Number.isFinite(x)&&Number.isFinite(y))pad.position(x,y);
    },400);
  }
  let visual=null,transition=null;
  function mountVisual(root,adapter){
    if(!root)return;
    const storage='aftertime-visual-morph-v1';let slots=Array(8).fill(null),dominant=-1,active=false,x=.5,y=.5,mixed={};
    try{const data=JSON.parse(localStorage.getItem(storage)||'null');if(Array.isArray(data)&&data.length===8)slots=data;}catch(_){}
    const save=()=>{try{localStorage.setItem(storage,JSON.stringify(slots));}catch(_){}};
    function set(a,b){
      x=a;y=b;const w=weights(x,y,i=>!!slots[i]);if(!w.some(Boolean))return;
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
    const rows=el('div',null,'morph-slots');root.append(rows,button('RELEASE MORPH',stop),
      el('p','Imported media stays available for this browser session. Capture again after reopening to reconnect media.','source-note'));
    function refresh(){rows.replaceChildren();for(let i=0;i<8;i++){
      const row=el('div',null,'morph-slot');row.classList.toggle('filled',!!slots[i]);row.append(el('span','SCENE '+(i+1),'morph-slot-label'),
        button('CAPTURE SCENE',()=>{slots[i]=clone(adapter.capture());save();refresh();}),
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
