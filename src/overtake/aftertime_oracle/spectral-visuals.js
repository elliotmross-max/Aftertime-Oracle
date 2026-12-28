/* Original audio-driven display studies. No external presets or shaders. */
(() => {
  'use strict';
  const names=['Off','Phosphor bars','Mirror spectrum','Radial analyzer','Waterfall','Luminous ribbons','Frequency terrain','Polar bloom','Particle furnace'];
  const state={mode:1,opacity:.8,gain:.7,decay:.65,detail:.6,hue:.5,
    syncSource:'ALL BANDS',syncTarget:'ALL VISUALS',syncDepth:.58,linkRandomizer:true};
  try{const v=JSON.parse(localStorage.getItem('aftertime-spectrum-display')||'null');if(v)for(const k of Object.keys(state))if(typeof v[k]===typeof state[k]&&(typeof state[k]!=='number'||Number.isFinite(v[k])))state[k]=v[k];}catch(_){}
  const clamp=x=>Math.max(0,Math.min(1,Number(x)||0)),bands=new Float32Array(32),peaks=new Float32Array(32);
  const history=Array.from({length:48},()=>new Float32Array(32));let head=0,last=-1,particles=[],seed=19423;
  let syncLevel=0,lastSignalTime=0;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const tau=2*Math.PI;
  function read(raw){
    if(typeof raw==='string'&&raw.length>=64)return Array.from({length:32},(_,i)=>(parseInt(raw.slice(2*i,2*i+2),16)||0)/255);
    if(raw?.length>=32)return raw;
    return null;
  }
  function link(raw){
    const data=read(raw),avg=(a,b)=>{if(!data)return 0;let v=0;for(let i=a;i<b;i++)v+=Number(data[i])||0;return v/(b-a);};
    const low=avg(0,8),mid=avg(8,20),high=avg(20,32),all=avg(0,32);
    let weighted=0,total=0,peak=0;
    if(data)for(let i=0;i<32;i++){const v=Math.max(0,Number(data[i])||0);weighted+=v*i;total+=v;peak=Math.max(peak,v);}
    const centroid=total?weighted/(31*total):0,source={OFF:0,'ALL BANDS':all,'LOW END':low,'MIDRANGE':mid,'HIGH END':high,'CENTROID':centroid,'PEAK':peak};
    const target=clamp(source[state.syncSource]??all),now=performance.now(),dt=lastSignalTime?Math.min(100,now-lastSignalTime):16;lastSignalTime=now;
    const coeff=target>syncLevel?.24:Math.min(.18,dt/850);syncLevel+=(target-syncLevel)*coeff;
    const amount=(syncLevel-.08)*state.syncDepth;
    const out={level:syncLevel,source:state.syncSource,target:state.syncTarget,depth:state.syncDepth,brushScale:0,hueShift:0,motion:0,density:0,orbit:0,spectrumGain:1,energy:0};
    const has=name=>state.syncTarget==='ALL VISUALS'||state.syncTarget===name;
    if(has('BRUSH DYNAMICS'))out.brushScale=amount*1.5;
    if(has('PALETTE / COLOR'))out.hueShift=amount*110;
    if(has('FIELD MOTION'))out.motion=amount*.46;
    if(has('PARTICLE DENSITY'))out.density=amount*1.15;
    if(has('ORBIT / GEOMETRY'))out.orbit=amount*.55;
    if(has('SPECTRUM DISPLAY'))out.spectrumGain=1+amount*1.8;
    if(state.syncTarget==='ALL VISUALS')out.energy=Math.max(0,amount);
    return out;
  }
  function draw(c,w,h,{frame=0,spectrum,energy=0,link:visualLink=null}={}){
    const mode=Math.round(state.mode);if(!mode||!state.opacity)return;
    const data=read(window.aftertimeFileDeck?.spectrum?.()||spectrum);
    const linkState=visualLink||link(data),syncGain=Math.max(.35,Math.min(2.5,linkState.spectrumGain||1));
    const dt=last<0?1:Math.min(4,Math.max(1,frame-last));
    if(frame!==last){
      for(let i=0;i<32;i++){
        const target=clamp((data?.[i]||0)*(.4+state.gain*1.8)*syncGain);
        bands[i]+=(target-bands[i])*(target>bands[i]?.64:.08+.18*(1-state.decay));
        peaks[i]=Math.max(bands[i],peaks[i]-.009*dt);
      }
      head=(head+47)%48;history[head].set(bands);last=frame;
    }
    const hue=150+clamp(state.hue)*190+(linkState.hueShift||0),unit=Math.max(1,w/1000),cx=w/2,cy=h/2;
    const color=(i,a=1,light=60)=>'hsla('+((hue+i*2.4)%360)+',92%,'+light+'%,'+a+')';
    c.save();c.globalAlpha=clamp(state.opacity);c.globalCompositeOperation='screen';c.lineJoin='round';c.lineCap='round';
    function line(points,col,width=1.6){
      if(!points.length)return;c.strokeStyle=col;c.lineWidth=width*unit;c.beginPath();
      points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
    }
    if(mode===1||mode===2){
      const bw=w/32,gap=bw*.19,base=mode===1?h*.88:cy,amp=mode===1?h*.68:h*.4;
      for(let i=0;i<32;i++){
        const x=i*bw+gap/2,v=bands[i]*amp;
        const gradient=c.createLinearGradient(0,base-v,0,base+1);
        gradient.addColorStop(0,color(i,1,78));gradient.addColorStop(1,color(i,.55,35));
        c.fillStyle=gradient;c.fillRect(x,base-v,bw-gap,v);
        if(mode===2)c.fillRect(x,base,bw-gap,v);
        c.fillStyle=color(i,.9,85);c.fillRect(x,base-peaks[i]*amp-2*unit,bw-gap,2*unit);
        if(state.detail>.35){c.fillStyle='rgba(0,0,0,.25)';for(let y=base-6*unit;y>base-v;y-=7*unit)c.fillRect(x,y,bw-gap,unit);}
      }
    }else if(mode===3||mode===7){
      const r=Math.min(w,h)*.23,range=Math.min(w,h)*.23;
      for(let i=0;i<32;i++){
        const a=tau*i/32-Math.PI/2,v=bands[i],radius=r+v*range;
        line([[cx+r*Math.cos(a),cy+r*Math.sin(a)],[cx+radius*Math.cos(a),cy+radius*Math.sin(a)]],color(i,.85,65),mode===3?3:2);
      }
      for(let z=0;z<(mode===7?5:1);z++){
        const pts=[];for(let i=0;i<=32;i++){
          const j=i%32,a=tau*j/32-Math.PI/2+z*.035,radius=r*(.55+z*.13)+bands[j]*range*.55;
          pts.push([cx+radius*Math.cos(a),cy+radius*Math.sin(a)]);
        }line(pts,color(z*7,.65,72),1.8);
      }
    }else if(mode===4||mode===5||mode===6){
      const rows=mode===5?12:Math.round(12+clamp(state.detail)*32);
      for(let z=rows-1;z>=0;z--){
        const row=history[(head+z)%48],d=z/rows,pts=[];
        for(let i=0;i<32;i++){
          const x=mode===4?i*w/31:w*(.5+(i/31-.5)*(1-d*.5))+d*w*.12;
          const y=mode===4?h*.91-d*h*.78-row[i]*h*.045:h*(.77-d*.53)-row[i]*h*(mode===6?.32:.18);
          pts.push([x,y]);
        }
        line(pts,color(z*2,.16+(1-d)*.68,48+(1-d)*26),1.1+(1-d)*1.1);
      }
    }else if(mode===8){
      const strength=bands.reduce((a,b)=>a+b,0)/32;
      const count=Math.min(180,Math.floor(strength*45+clamp(energy)*10));
      for(let i=0;i<count;i++)particles.push({x:cx+(rand()-.5)*w*.25,y:h*.76,vx:(rand()-.5)*w*.003,vy:-h*(.002+rand()*.008),life:.5+rand()*.5,h:rand()*32});
      if(particles.length>1800)particles.splice(0,particles.length-1800);
      particles=particles.filter(p=>p.life>0);
      for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx+=Math.sin(p.y*.012+frame*.02)*.03*unit;p.life-=dt*(.006+(1-state.decay)*.015);
        c.fillStyle=color(p.h,p.life,45+p.life*36);c.beginPath();c.arc(p.x,p.y,(1+p.life*2.5)*unit,0,tau);c.fill();}
    }
    c.restore();
  }
  let remoteMode=null,sendMode=null;
  function syncMode(mode){if(!Number.isFinite(mode)||mode===remoteMode)return;remoteMode=mode;state.mode=Math.max(0,Math.min(8,Math.round(mode)));if(modeSelect)modeSelect.value=state.mode;}
  let modeSelect=null;
  function mount(root,send){
    if(!root)return;const box=document.createElement('section');box.className='mix-console';
    const title=document.createElement('h3');title.textContent='Spectrum display';box.append(title);
    const label=document.createElement('label');label.textContent='DISPLAY ';
    const select=document.createElement('select');modeSelect=select;sendMode=send;names.forEach((n,i)=>{const o=document.createElement('option');o.value=i;o.textContent=n;select.append(o);});
    select.dataset.spectralSetting='mode';select.value=state.mode;
    const save=()=>{try{localStorage.setItem('aftertime-spectrum-display',JSON.stringify(state));}catch(_){}};
    select.onchange=()=>{state.mode=Number(select.value);remoteMode=state.mode;sendMode?.('spectrum_mode',state.mode);save();};label.append(select);box.append(label);
    for(const [key,name] of Object.entries({opacity:'OPACITY',gain:'INPUT GAIN',decay:'RELEASE',detail:'DETAIL',hue:'COLOR'})){
      const l=document.createElement('label'),r=document.createElement('input'),o=document.createElement('output');l.textContent=name+' ';
      r.dataset.spectralSetting=key;r.type='range';r.min=0;r.max=1;r.step=.01;r.value=state[key];o.textContent=Math.round(state[key]*100)+'%';
      r.oninput=()=>{state[key]=Number(r.value);o.textContent=Math.round(state[key]*100)+'%';save();};l.append(r,o);box.append(l);
    }
    const addSelect=(label,key,items)=>{const l=document.createElement('label');l.textContent=label+' ';const s=document.createElement('select');s.dataset.spectralSetting=key;items.forEach(item=>{const o=document.createElement('option');o.value=item;o.textContent=item;s.append(o);});s.value=state[key];s.onchange=()=>{state[key]=s.value;save();};l.append(s);box.append(l);};
    addSelect('SPECTRUM → VISUAL SYNC','syncSource',['OFF','ALL BANDS','LOW END','MIDRANGE','HIGH END','CENTROID','PEAK']);
    addSelect('SYNC TARGET','syncTarget',['BRUSH DYNAMICS','PALETTE / COLOR','FIELD MOTION','PARTICLE DENSITY','ORBIT / GEOMETRY','SPECTRUM DISPLAY','ALL VISUALS']);
    const syncLabel=document.createElement('label');syncLabel.textContent='SYNC DEPTH ';const depth=document.createElement('input'),depthOut=document.createElement('output');depth.type='range';depth.min=0;depth.max=1;depth.step=.01;depth.value=state.syncDepth;depth.dataset.spectralSetting='syncDepth';depthOut.textContent=Math.round(state.syncDepth*100)+'%';depth.oninput=()=>{state.syncDepth=Number(depth.value);depthOut.textContent=Math.round(state.syncDepth*100)+'%';save();};syncLabel.append(depth,depthOut);box.append(syncLabel);
    const linkLabel=document.createElement('label'),linkCheck=document.createElement('input');linkCheck.type='checkbox';linkCheck.checked=state.linkRandomizer;linkCheck.dataset.spectralSetting='linkRandomizer';linkCheck.onchange=()=>{state.linkRandomizer=linkCheck.checked;save();};linkLabel.append(linkCheck,document.createTextNode(' LINK VISUAL RANDOMIZER ↔ SPECTRUM PATCH'));box.append(linkLabel);
    const note=document.createElement('small');note.textContent='The live synth spectrum can drive brush size, color, field motion, particles, orbital geometry or every visual layer. Linked randomization can also create a new spectrum synth patch when the visual scene is rerolled.';box.append(note);root.append(box);
  }
  function randomize(){state.mode=1+Math.floor(Math.random()*(names.length-1));state.opacity=.3+Math.random()*.7;state.gain=.25+Math.random()*.75;
    state.decay=.15+Math.random()*.8;state.detail=Math.random();state.hue=Math.random();
    state.syncSource=['ALL BANDS','LOW END','MIDRANGE','HIGH END','CENTROID','PEAK'][Math.floor(Math.random()*6)];
    state.syncTarget=['BRUSH DYNAMICS','PALETTE / COLOR','FIELD MOTION','PARTICLE DENSITY','ORBIT / GEOMETRY','SPECTRUM DISPLAY','ALL VISUALS'][Math.floor(Math.random()*7)];state.syncDepth=.25+Math.random()*.7;
    document.querySelectorAll('[data-spectral-setting]').forEach(el=>{const k=el.dataset.spectralSetting;if(el.type==='checkbox')el.checked=state[k];else el.value=state[k];});
    try{localStorage.setItem('aftertime-spectrum-display',JSON.stringify(state));}catch(_){} }
  window.aftertimeSpectralVisuals={state,draw,mount,syncMode,randomize,link};
})();
