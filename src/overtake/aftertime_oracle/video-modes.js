(() => {
  'use strict';
  const modes=['VEIL','TRACE','ECHO','BLOOM','LATTICE','WAVE','PRISM','VORTEX','SPECTRUM','CONTOUR','GLITCH','GHOST','RIPPLE','ORBIT','DUST','FRACTURE'];
  const shapes=['SYNTH','SCOPE','SINE','TRIANGLE','SAW','PULSE'];
  const motions=['DRIFT','ROTATE','PULSE','STILL','PAN LEFT','PAN UP','ORBIT','BREATHE','ZOOM','WOBBLE'];
  const blends=['source-over','screen','lighter','difference','multiply','overlay','soft-light','hard-light','color-dodge','color-burn','exclusion','darken','lighten'];
  const defaults=i=>({mode:i===0?-1:i+3,shape:'SYNTH',motion:'DRIFT',blend:'screen',opacity:i===0?.65:0,
    enabled:true,source:'PATTERN',fit:'COVER',x:.5,y:.5,scale:1,aspect:1,rotation:0,flipX:false,flipY:false,
    rate:1,phase:0,stroke:1,waveWidth:.5,hue:0,saturation:1,contrast:1,brightness:1,blur:0,glow:0,
    mask:'NONE',maskSize:.8,feather:.3,maskAngle:0,loopStart:0,loopEnd:1,videoRate:1,playing:true});
  const ranges={opacity:[0,1],x:[0,1],y:[0,1],scale:[.1,3],aspect:[.25,2],rotation:[-180,180],
    rate:[0,4],phase:[0,1],waveWidth:[.02,.98],stroke:[.5,6],hue:[-180,180],saturation:[0,3],
    contrast:[.25,3],brightness:[0,2],blur:[0,16],glow:[0,1],maskSize:[.05,2],feather:[0,1],
    maskAngle:[-180,180],loopStart:[0,.99],loopEnd:[.01,1],videoRate:[.25,2]};
  window.aftertimeVideoLayerParameters=ranges;
  const target=(i,key)=>'layer_'+(i+1)+'_'+key;
  function effective(l,i,parameters){
    const out={...l};
    for(const [key,[min,max]] of Object.entries(ranges)){
      const id=target(i,key),base=(Number(l[key])-min)/(max-min);
      const automated=Number(parameters?.[id]);
      const norm=Number.isFinite(automated)?automated:base;
      const value=window.aftertimeVideoMod?.value(id,norm)??norm;
      out[key]=min+value*(max-min);
    }
    return out;
  }
  const layers=Array.from({length:4},(_,i)=>defaults(i));
  const media=Array(4).fill(null),mediaLibrary=new Map();let mediaCounter=0;
  const seekInputs=Array(4).fill(null),storage='aftertime-media-layers-v2';
  try{const saved=JSON.parse(localStorage.getItem(storage)||'null');if(Array.isArray(saved)&&saved.length===4)
    saved.forEach((v,i)=>Object.assign(layers[i],v,{source:'PATTERN'}));}catch(_){}
  function save(){try{localStorage.setItem(storage,JSON.stringify(layers.map(l=>({...l,source:'PATTERN'}))));}catch(_){}}
  function release(i){const m=media[i];if(!m)return;if(m.el.tagName==='VIDEO')m.el.pause();media[i]=null;}
  function load(i,file,status){
    if(!file)return;
    if(!file.type.startsWith('image/')&&!file.type.startsWith('video/')){status.textContent='Choose an image or video file.';return;}
    release(i);const url=URL.createObjectURL(file),el=document.createElement(file.type.startsWith('video/')?'video':'img');
    const id='media-'+(++mediaCounter);media[i]={el,url,name:file.name,id};mediaLibrary.set(id,media[i]);layers[i].source=el.tagName==='VIDEO'?'VIDEO':'IMAGE';
    status.textContent=file.name;if(layers[i].opacity<=0)layers[i].opacity=1;layers[i].enabled=true;
    if(el.tagName==='VIDEO'){el.muted=true;el.playsInline=true;el.preload='auto';el.loop=true;el.playbackRate=layers[i].videoRate;el.addEventListener('loadeddata',()=>{if(layers[i].playing)el.play().catch(()=>{status.textContent=file.name+' / press Play media';});});}
    el.onerror=()=>{status.textContent='This file could not be decoded by the browser.';};el.src=url;save();
  }
  function wave(t,shape,scope,width){
    const p=((t/(Math.PI*2))%1+1)%1;
    if(shape==='SCOPE'&&scope.length&&scope[0].length>1){const a=scope[0],x=p*(a.length-1),i=Math.floor(x);return a[i]+(a[Math.min(i+1,a.length-1)]-a[i])*(x-i);}
    if(shape==='TRIANGLE')return 1-4*Math.abs(p-.5);
    if(shape==='SAW')return 2*p-1;
    if(shape==='PULSE')return p<Math.max(.08,Math.min(.92,width))?1:-1;
    return Math.sin(t);
  }
  function renderPattern(ctx,w,h,layer,state){
    if(layer.opacity<=0)return;
    const mode=layer.mode<0?Math.max(0,Math.min(15,Number(state.scene)||0)):layer.mode;
    const shape=layer.shape==='SYNTH'?['SINE','TRIANGLE','SAW','PULSE'][Number(state.waveform)||0]:layer.shape;
    const scope=state.scope||[], width=Number(state.width)||.5;
    const time=layer.motion==='STILL'?0:state.frame*(.008+Number(state.motion||0)*.018);
    const hue=(Number(state.hue)||180)+mode*19, cx=w*.5,cy=h*.5,unit=Math.min(w,h);
    const pulse=layer.motion==='PULSE'?(.62+.38*Math.sin(time*2)):1;
    ctx.save();ctx.globalAlpha=layer.opacity*pulse;ctx.globalCompositeOperation=layer.blend;
    if(layer.motion==='ROTATE'){ctx.translate(cx,cy);ctx.rotate(time*.12);ctx.translate(-cx,-cy);}
    ctx.lineWidth=Math.max(.5,unit/540*layer.stroke);
    const stroke=(i,alpha=.7)=>{ctx.strokeStyle=`hsla(${hue+i*5},82%,${58+i%4*5}%,${alpha})`;};
    const path=(count,fn,i)=>{ctx.beginPath();for(let j=0;j<=count;j++){const [x,y]=fn(j/count);if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y);}stroke(i);ctx.stroke();};
    const osc=t=>wave(t,shape,scope,width);
    if(mode===0||mode===5||mode===9||mode===11){
      for(let i=0;i<28;i++)path(100,p=>{
        const y=h*(.12+i*.028), amp=h*(mode===9?.045:.075);
        const v=mode===9?Math.sin(p*8+time*.25+i*.22)*Math.cos(p*4-i*.08):osc(p*Math.PI*2*(mode===5?3:1.5)+time+i*(mode===11?.35:.12));
        return [w*p,y+v*amp];
      },i);
    }else if(mode===1){
      for(let i=0;i<7;i++)path(180,p=>{const t=p*Math.PI*2;return [cx+unit*(.24+i*.012)*osc(t*(2+i%2)+time*.15),cy+unit*(.22+i*.01)*osc(t*3+i*.25)];},i*3);
    }else if(mode===2||mode===12){
      for(let i=0;i<22;i++)path(120,p=>{const t=p*Math.PI*2,r=unit*(.025+((i/22+time*.015)%1)*.48);const d=1+.07*osc(t*5+time);return [cx+Math.cos(t)*r*d*(mode===2?1.45:1),cy+Math.sin(t)*r*d];},i);
    }else if(mode===3){
      for(let i=0;i<12;i++)path(200,p=>{const t=p*Math.PI*2,r=unit*(.09+i*.017)*(1+.28*Math.cos(t*(5+i%3)+time));return[cx+r*Math.cos(t),cy+r*Math.sin(t)];},i*2);
    }else if(mode===4){
      for(let i=0;i<20;i++){path(70,p=>[w*p,h*i/19+osc(p*6+time+i*.2)*h*.018],i);path(60,p=>[w*i/19+osc(p*6+time+i*.2)*w*.012,h*p],i+10);}
    }else if(mode===6||mode===15){
      for(let i=0;i<32;i++)path(3,p=>{const a=Math.floor(p*3+.001)*Math.PI*2/3+time*(mode===6?.08:.02)+i*.17,r=unit*(.06+i*.012);return[cx+r*Math.cos(a),cy+r*Math.sin(a)];},i);
    }else if(mode===7||mode===13){
      for(let i=0;i<14;i++)path(150,p=>{const t=p*Math.PI*2*(mode===7?2:1)+i*.45,r=unit*(.03+(mode===7?p*.36:.08+i*.019));return[cx+Math.cos(t+time*.12)*r,cy+Math.sin(t+time*.12)*r*(mode===13?.45:1)];},i);
    }else if(mode===8){
      for(let i=0;i<64;i++){const x=w*(i+.5)/64,amp=Math.abs(osc(i*.7+time))*h*.38;ctx.fillStyle=`hsla(${hue+i*1.4},85%,62%,.7)`;ctx.fillRect(x,h*.78-amp,w/90,amp);}
    }else if(mode===10||mode===14){
      const tick=Math.floor(time*(mode===10?4:1));
      for(let i=0;i<150;i++){const a=Math.sin(i*127.1+tick*7.3)*43758.5453,b=Math.sin(i*311.7+tick*2.1)*12345.678;const x=(a-Math.floor(a))*w,y=(b-Math.floor(b))*h;ctx.fillStyle=`hsla(${hue+i%8*8},80%,65%,.65)`;ctx.fillRect(x,y,mode===10?w*(.005+i%9*.003):2+i%4,mode===10?2+i%5:2+i%4);}
    }
    ctx.restore();
  }
  // Render each source into a reusable, lower-resolution surface before compositing.
  let surface,paint;
  function prepare(){if(!surface){surface=document.createElement('canvas');surface.width=960;surface.height=540;paint=surface.getContext('2d');}return paint;}
  function maskLayer(c,w,h,l){
    if(l.mask==='NONE')return;
    c.save();c.globalCompositeOperation='destination-in';c.translate(w/2,h/2);c.rotate(l.maskAngle*Math.PI/180);
    const size=Math.max(.03,l.maskSize)*Math.min(w,h)*.72,soft=Math.max(.002,l.feather)*size;
    let g;
    if(l.mask==='LINEAR'||l.mask==='BAND'){
      g=c.createLinearGradient(-size,0,size,0);
      const e=Math.min(.49,soft/(2*size));
      if(l.mask==='LINEAR'){g.addColorStop(0,'transparent');g.addColorStop(Math.min(1,e*2),'white');g.addColorStop(1,'white');}
      else{g.addColorStop(0,'transparent');g.addColorStop(e,'white');g.addColorStop(1-e,'white');g.addColorStop(1,'transparent');}
    }else if(l.mask==='ELLIPSE'||l.mask==='RADIAL'){
      if(l.mask==='ELLIPSE')c.scale(1.5,.72);
      g=c.createRadialGradient(0,0,Math.max(0,size-soft),0,0,size);
      g.addColorStop(0,'white');g.addColorStop(1,'transparent');
    }else{
      g=c.createRadialGradient(0,0,0,0,0,size);
      g.addColorStop(0,'white');g.addColorStop(Math.max(0,1-soft/size),'white');g.addColorStop(1,'transparent');
    }
    c.fillStyle=g;c.fillRect(-w*3,-h*3,w*6,h*6);c.restore();
  }
  function renderLayer(ctx,w,h,l,state,i){
    if(!l.enabled||l.opacity<=0)return;
    const c=prepare(),sw=surface.width,sh=surface.height;c.clearRect(0,0,sw,sh);
    const t=(Number(state.frame)||0)*.014*l.rate+l.phase*Math.PI*2;
    if(l.source!=='PATTERN'&&media[i]){
      const el=media[i].el,iw=el.videoWidth||el.naturalWidth,ih=el.videoHeight||el.naturalHeight;
      if(el.tagName==='VIDEO'&&el.readyState>=2){
        const end=Math.max(.01,l.loopEnd)*el.duration,start=Math.min(l.loopStart,l.loopEnd-.01)*el.duration;
        if(Number.isFinite(end)&&Number.isFinite(start)&&el.currentTime>=end)el.currentTime=Math.max(0,start);
        if(l.playing&&el.paused)el.play().catch(()=>{});
        if(!l.playing&&!el.paused)el.pause();
        if(el.playbackRate!==l.videoRate)el.playbackRate=l.videoRate;
        const seek=seekInputs[i];if(seek&&Number.isFinite(el.duration)&&document.activeElement!==seek)seek.value=String(el.currentTime/el.duration);
      }
      if(iw&&ih){let dw=sw,dh=sh;
        if(l.fit!=='STRETCH'){const scale=l.fit==='CONTAIN'?Math.min(sw/iw,sh/ih):Math.max(sw/iw,sh/ih);dw=iw*scale;dh=ih*scale;}
        c.drawImage(el,(sw-dw)/2,(sh-dh)/2,dw,dh);
      }
    }else if(l.source==='PATTERN'){
      const m=['ROTATE','PULSE'].includes(l.motion)?'DRIFT':l.motion;
      renderPattern(c,sw,sh,{...l,motion:m,opacity:1,blend:'source-over'},
        {...state,frame:(Number(state.frame)||0)*l.rate+l.phase*100,width:l.waveWidth,hue:Number(state.hue)||0});
    }
    maskLayer(c,sw,sh,l);
    let dx=0,dy=0,rot=l.rotation*Math.PI/180,zoom=l.scale;
    if(l.motion==='ROTATE')rot+=t*.12;
    if(l.motion==='PAN LEFT')dx=Math.sin(t*.35)*w*.28;
    if(l.motion==='PAN UP')dy=Math.sin(t*.35)*h*.28;
    if(l.motion==='ORBIT'){dx=Math.cos(t*.35)*w*.15;dy=Math.sin(t*.35)*h*.15;}
    if(l.motion==='BREATHE')zoom*=1+.12*Math.sin(t);
    if(l.motion==='ZOOM')zoom*=1+((t*.12)%1)*.5;
    if(l.motion==='WOBBLE')rot+=Math.sin(t*2)*.08;
    const alpha=l.motion==='PULSE'?.62+.38*Math.sin(t*2):1;
    ctx.save();ctx.globalAlpha=l.opacity*alpha;ctx.globalCompositeOperation=l.blend;
    ctx.filter='hue-rotate('+l.hue+'deg) saturate('+l.saturation+') contrast('+l.contrast+') brightness('+l.brightness+') blur('+l.blur+'px)';
    ctx.translate(w*(l.x-.5)+w/2+dx,h*(l.y-.5)+h/2+dy);ctx.rotate(rot);
    ctx.scale(zoom*l.aspect*(l.flipX?-1:1),zoom*(l.flipY?-1:1));
    if(l.glow>0){ctx.shadowColor='rgba(150,225,255,.8)';ctx.shadowBlur=l.glow*35;}
    ctx.drawImage(surface,-w/2,-h/2,w,h);ctx.restore();
  }
  function mount(container){
    if(!container)return;
    container.replaceChildren();
    const intro=document.createElement('p');intro.className='source-note';intro.textContent='Each layer accepts a local image, video or procedural pattern. Files remain in this browser session.';container.append(intro);
    let clipboard=null;
    layers.forEach((l,i)=>{
      const box=document.createElement('details');box.className='media-layer';box.open=i===0;
      const summary=document.createElement('summary');summary.textContent='LAYER '+(i+1);box.append(summary);container.append(box);
      const body=document.createElement('div');body.className='media-layer-body';box.append(body);
      function section(name){const d=document.createElement('details');d.className='media-layer-section';const h=document.createElement('summary');h.textContent=name;d.append(h);const g=document.createElement('div');g.className='media-layer-grid';d.append(g);body.append(d);return g;}
      function select(g,label,key,opts){const wrap=document.createElement('label');wrap.textContent=label;const el=document.createElement('select');
        for(const [v,n] of opts){const o=document.createElement('option');o.value=String(v);o.textContent=n;el.append(o);}
        el.value=String(l[key]);el.onchange=()=>{l[key]=key==='mode'?Number(el.value):el.value;save();};wrap.append(el);g.append(wrap);return el;}
      function range(g,label,key,min,max,step){const wrap=document.createElement('label'),out=document.createElement('output'),el=document.createElement('input');
        wrap.textContent=label;el.type='range';el.dataset.layerKey=key;el.min=min;el.max=max;el.step=step;el.value=l[key];
        const update=()=>{out.textContent=Number(l[key]).toFixed(step<1?2:0);};el.oninput=()=>{l[key]=Number(el.value);update();save();const [a,b]=ranges[key]||[min,max];window.aftertimeVisualAutomation?.recordParam(target(i,key),(l[key]-a)/(b-a));window.aftertimeVisualClips?.recordParam(target(i,key),(l[key]-a)/(b-a));};update();wrap.append(el,out);g.append(wrap);}
      function check(g,label,key){const wrap=document.createElement('label'),el=document.createElement('input');el.type='checkbox';el.dataset.layerKey=key;el.checked=l[key];el.onchange=()=>{l[key]=el.checked;save();};wrap.append(el,document.createTextNode(label));g.append(wrap);}
      const source=section('SOURCE / MIX');source.parentElement.open=true;
      const status=document.createElement('output');status.className='media-source-status';status.textContent=media[i]?.name||'Procedural pattern';
      const file=document.createElement('input');file.type='file';file.accept='image/*,video/*';file.setAttribute('aria-label','Load media for layer '+(i+1));
      file.onchange=()=>{load(i,file.files?.[0],status);
        const opacity=box.querySelector('[data-layer-key="opacity"]');if(opacity){opacity.value=l.opacity;opacity.dispatchEvent(new Event('input'));}
        const enabled=box.querySelector('[data-layer-key="enabled"]');if(enabled)enabled.checked=l.enabled;
      };const fileLabel=document.createElement('label');fileLabel.textContent='LOAD IMAGE / VIDEO';fileLabel.append(file);source.append(fileLabel,status);
      const pattern=document.createElement('button');pattern.type='button';pattern.textContent='USE PATTERN';pattern.onclick=()=>{release(i);l.source='PATTERN';status.textContent='Procedural pattern';file.value='';save();};source.append(pattern);
      select(source,'PATTERN MODE','mode',[[-1,'MOVE'],...modes.map((m,j)=>[j,m])]);
      select(source,'WAVE SHAPE','shape',shapes.map(x=>[x,x]));select(source,'MOTION','motion',motions.map(x=>[x,x]));
      select(source,'BLEND','blend',blends.map(x=>[x,x.toUpperCase()]));range(source,'OPACITY','opacity',0,1,.01);check(source,'ENABLED','enabled');
      const transform=section('POSITION / TRANSFORM');
      for(const [n,k,a,b,st] of [['X POSITION','x',0,1,.01],['Y POSITION','y',0,1,.01],['SCALE','scale',.1,3,.01],['ASPECT','aspect',.25,2,.01],['ROTATION','rotation',-180,180,1],['MOTION RATE','rate',0,4,.01],['PHASE','phase',0,1,.01],['WAVE WIDTH','waveWidth',.02,.98,.01],['LINE WEIGHT','stroke',.5,6,.1]])range(transform,n,k,a,b,st);
      check(transform,'FLIP HORIZONTAL','flipX');check(transform,'FLIP VERTICAL','flipY');
      const color=section('COLOR / OPTICS');
      for(const [n,k,a,b,st] of [['HUE ROTATION','hue',-180,180,1],['SATURATION','saturation',0,3,.01],['CONTRAST','contrast',.25,3,.01],['BRIGHTNESS','brightness',0,2,.01],['BLUR','blur',0,16,.1],['GLOW','glow',0,1,.01]])range(color,n,k,a,b,st);
      const mask=section('MASK / MATTE');select(mask,'MATTE','mask',['NONE','RADIAL','ELLIPSE','LINEAR','BAND'].map(x=>[x,x]));
      range(mask,'SIZE','maskSize',.05,2,.01);range(mask,'FEATHER','feather',0,1,.01);range(mask,'ANGLE','maskAngle',-180,180,1);
      const video=section('MEDIA PLAYBACK');select(video,'FIT','fit',['COVER','CONTAIN','STRETCH'].map(x=>[x,x]));
      const seekLabel=document.createElement('label'),seek=document.createElement('input');seekLabel.textContent='VIDEO POSITION';
      seek.type='range';seek.min=0;seek.max=1;seek.step=.001;seek.value=0;seekInputs[i]=seek;
      seek.oninput=()=>{const el=media[i]?.el;if(el?.tagName==='VIDEO'&&Number.isFinite(el.duration))el.currentTime=Number(seek.value)*el.duration;};
      seekLabel.append(seek);video.append(seekLabel);
      range(video,'LOOP START','loopStart',0,.99,.01);range(video,'LOOP END','loopEnd',.01,1,.01);range(video,'PLAYBACK RATE','videoRate',.25,2,.01);check(video,'PLAY VIDEO','playing');
      const actions=document.createElement('div');actions.className='media-layer-actions';body.append(actions);
      function action(name,fn){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{fn();save();mount(container);};actions.append(b);}
      action('RESET CONTROLS',()=>{const src=l.source;Object.assign(l,defaults(i),{source:src});});
      action('COPY SETTINGS',()=>{clipboard={...l};});
      action('PASTE SETTINGS',()=>{if(clipboard){const src=l.source;Object.assign(l,clipboard,{source:src});}});
      action('RANDOMIZE LOOK',()=>{l.hue=Math.round(Math.random()*100-50);l.saturation=.7+Math.random()*1.1;l.rotation=Math.round(Math.random()*40-20);l.scale=.8+Math.random()*.6;l.motion=motions[Math.floor(Math.random()*motions.length)];l.mask=['NONE','RADIAL','ELLIPSE','BAND'][Math.floor(Math.random()*4)];});
    });
  }
  function snapshot(){return layers.map((l,i)=>({...l,mediaId:media[i]?.id||null}));}
  function restore(data){
    if(!Array.isArray(data)||data.length!==4)return;
    data.forEach((item,i)=>{
      if(!item||typeof item!=='object')return;
      const l=layers[i],d=defaults(i);
      for(const [k,v] of Object.entries(d)){
        if(typeof v==='boolean'&&typeof item[k]==='boolean')l[k]=item[k];
        else if(typeof v==='number'&&Number.isFinite(item[k])){
          const [lo,hi]=ranges[k]|| (k==='mode'?[-1,15]:[v,v]);l[k]=Math.max(lo,Math.min(hi,item[k]));
        }else if(typeof v==='string'&&typeof item[k]==='string'){
          const choices={shape:shapes,motion:motions,blend:blends,fit:['COVER','CONTAIN','STRETCH'],mask:['NONE','CIRCLE','BOX','HORIZONTAL','VERTICAL','LUMA'],source:['PATTERN','IMAGE','VIDEO']};
          if(choices[k]?.includes(item[k]))l[k]=item[k];
        }
      }
      release(i);media[i]=mediaLibrary.get(item.mediaId)||null;
      if(!media[i])l.source='PATTERN';
      else if(media[i].el.tagName==='VIDEO'&&l.playing)media[i].el.play().catch(()=>{});
    });save();
    const root=document.getElementById('video-layers');if(root){root.replaceChildren();mount(root);}
  }
  window.aftertimeVideo={modes,layers,mount,snapshot,restore,randomizeLook(){
    const pick=a=>a[Math.floor(Math.random()*a.length)];
    layers.forEach((l,i)=>{
      l.enabled=i===0||Math.random()<.72;
      l.mode=Math.floor(Math.random()*16);l.shape=pick(shapes);l.motion=pick(motions);l.blend=pick(blends);
      l.opacity=.28+Math.random()*.7;l.x=.2+Math.random()*.6;l.y=.2+Math.random()*.6;
      l.scale=.55+Math.random()*1.25;l.aspect=.55+Math.random()*1.2;l.rotation=Math.round(Math.random()*360-180);
      l.flipX=Math.random()<.2;l.flipY=Math.random()<.2;l.rate=.15+Math.random()*2.5;l.phase=Math.random();
      l.stroke=.6+Math.random()*4.4;l.waveWidth=.08+Math.random()*.84;
      l.hue=Math.round(Math.random()*360-180);l.saturation=.35+Math.random()*2.2;
      l.contrast=.55+Math.random()*1.8;l.brightness=.45+Math.random()*1.25;
      l.blur=Math.random()*4;l.glow=Math.random()*.8;l.mask=pick(['NONE','RADIAL','ELLIPSE','LINEAR','BAND']);
      l.maskSize=.2+Math.random()*1.4;l.feather=.08+Math.random()*.82;l.maskAngle=Math.round(Math.random()*360-180);
      l.fit=pick(['COVER','CONTAIN','STRETCH']);
      const start=Math.random()*.72;l.loopStart=start;l.loopEnd=start+.08+Math.random()*(.99-start);
      l.videoRate=.5+Math.random()*1.25;
    });
    if(!layers.some(l=>l.enabled))layers[0].enabled=true;
    save();const root=document.getElementById('video-layers');if(root)mount(root);
  },draw(ctx,w,h,state){layers.forEach((layer,i)=>renderLayer(ctx,w,h,effective(layer,i,state.parameters),state,i));}};
})();
