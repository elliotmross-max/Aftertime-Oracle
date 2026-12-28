/* Low-cost hand-painted marks for Stargate touch FX. */
(() => {
  'use strict';
  const shapes=['OFF','SOFT ROUND','INK WASH','BRISTLE FAN','DRY BRUSH','STIPPLE','SPLATTER','RIBBON','CALLIGRAPHY','CONTOUR RINGS','CIRCUIT TRACE','PIPE BRANCH','WAVEFORM','STARBURST','GLYPH SEAL','MESH'];
  const targets=['SPECTRUM','COLOR PALETTE','PARTICLES','WORLD MOTION','ORBIT / GEOMETRY','ALL VISUALS'];
  const defaults={shape:'OFF',target:'ALL VISUALS',size:.52,opacity:.54,influence:.48,fade:.66};
  const state={...defaults};
  try{const stored=JSON.parse(localStorage.getItem('aftertime-paintbrushes')||'null');if(stored)for(const k of Object.keys(defaults))if(typeof stored[k]===typeof defaults[k]&&(typeof stored[k]!=='number'||Number.isFinite(stored[k])))state[k]=stored[k];}catch(_){}
  const points=new Map(),marks=[];let serial=0;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number(x)||0));
  const now=()=>performance.now();
  function persist(){try{localStorage.setItem('aftertime-paintbrushes',JSON.stringify(state));}catch(_){}}
  function input(id,x,y,pressure,down){
    const p=points.get(id),time=now(),press=clamp(pressure||.5,.12,1);
    if(state.shape!=='OFF'&&(down||!p||time-p.time>20)){
      marks.push({x,y,px:p?.x??x,py:p?.y??y,pressure:press,time,shape:state.shape,seed:++serial});
      if(marks.length>260)marks.splice(0,marks.length-260);
    }
    points.set(id,{x,y,time,pressure:press});
  }
  function release(id){points.delete(id);}
  function targetHas(name){return state.target==='ALL VISUALS'||state.target===name;}
  function influence(){
    if(state.shape==='OFF'||!marks.length)return {hue:0,motion:0,density:0,orbit:0,spectrum:0,energy:0};
    const t=now(),life=900+state.fade*4100;let heat=0;
    for(let i=marks.length-1;i>=0&&i>=marks.length-80;i--){const m=marks[i],a=1-(t-m.time)/life;if(a<=0)break;heat=Math.max(heat,a*m.pressure);}
    const v=heat*state.influence*.42;
    return {hue:targetHas('COLOR PALETTE')?v*72:0,motion:targetHas('WORLD MOTION')?v*.34:0,
      density:targetHas('PARTICLES')?v*.9:0,orbit:targetHas('ORBIT / GEOMETRY')?v*.55:0,
      spectrum:targetHas('SPECTRUM')?v*.8:0,energy:targetHas('ALL VISUALS')?v*.65:0};
  }
  function draw(c,w,h,{frame=0,link=null}={}){
    if(state.shape==='OFF'||!marks.length)return;
    const t=now(),life=900+state.fade*4100,unit=Math.max(1,Math.min(w,h)),sync=link||{};
    while(marks.length&&t-marks[0].time>life)marks.shift();
    c.save();c.globalCompositeOperation='screen';c.lineCap='round';c.lineJoin='round';
    for(let i=Math.max(0,marks.length-170);i<marks.length;i++){
      const m=marks[i],age=clamp((t-m.time)/life),alpha=(1-age)*state.opacity*(.55+m.pressure*.45),x=m.x*w,y=m.y*h,px=m.px*w,py=m.py*h;
      if(alpha<.015)continue;
      const dx=x-px,dy=y-py,length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),
        radius=unit*(.004+state.size*.025)*(.68+m.pressure*.72)*(1+clamp(sync.brushScale||0)*.6),
        hue=(177+(sync.hueShift||0)+m.seed*13)%360;
      c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=alpha;
      c.strokeStyle=`hsla(${hue},72%,68%,${alpha})`;c.fillStyle=`hsla(${hue},72%,60%,${alpha*.6})`;c.lineWidth=Math.max(1,radius*.12);
      if(m.shape==='SOFT ROUND'||m.shape==='INK WASH'){
        const g=c.createRadialGradient(0,0,0,0,0,radius*(m.shape==='INK WASH'?2.2:1.5));g.addColorStop(0,`hsla(${hue},76%,67%,${alpha*.48})`);g.addColorStop(1,`hsla(${hue},78%,46%,0)`);c.fillStyle=g;c.beginPath();c.arc(0,0,radius*(m.shape==='INK WASH'?2.2:1.5),0,Math.PI*2);c.fill();
      }else if(m.shape==='BRISTLE FAN'){
        for(let n=-5;n<=5;n++){c.globalAlpha=alpha*(.48+Math.abs(n)*.035);c.lineWidth=Math.max(1,radius*.075);c.beginPath();c.moveTo(-Math.max(3,length*.25),n*radius*.16);c.quadraticCurveTo(length*.15,n*radius*.3,length+radius*.28,n*radius*.72);c.stroke();}
      }else if(m.shape==='DRY BRUSH'){
        for(let n=-3;n<=3;n++){c.beginPath();c.moveTo(-length*.2,n*radius*.2);c.lineTo(length*.65+(n%2)*radius,n*radius*.2);c.stroke();}
      }else if(m.shape==='STIPPLE'||m.shape==='SPLATTER'){
        const count=m.shape==='STIPPLE'?12:18;for(let n=0;n<count;n++){const a=((m.seed*17+n*137.5)%360)*Math.PI/180,r=radius*(.18+((m.seed+n*31)%100)/100*(m.shape==='STIPPLE'?1:2.4));c.globalAlpha=alpha*(.28+((n*19+m.seed)%70)/100);c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r,radius*(m.shape==='STIPPLE'?.035:.045+(n%3)*.025),0,Math.PI*2);c.fill();}
      }else if(m.shape==='RIBBON'||m.shape==='CALLIGRAPHY'){
        c.lineWidth=radius*(m.shape==='CALLIGRAPHY'?.18:.72)*(0.45+m.pressure);c.beginPath();c.moveTo(-dx,-dy);c.quadraticCurveTo(-dx*.35,-dy*.35,0,0);c.stroke();
        if(m.shape==='RIBBON'){c.globalAlpha*=.45;c.lineWidth=radius*.18;c.beginPath();c.moveTo(-dx,-dy-radius*.35);c.quadraticCurveTo(-dx*.35,-dy*.35-radius*.35,0,-radius*.35);c.stroke();}
      }else if(m.shape==='CONTOUR RINGS'){
        for(let n=0;n<5;n++){c.globalAlpha=alpha*(.8-n*.11);c.beginPath();c.ellipse(0,0,radius*(.35+n*.27),radius*(.21+n*.17),0,0,Math.PI*2);c.stroke();}
      }else if(m.shape==='CIRCUIT TRACE'||m.shape==='PIPE BRANCH'){
        const thick=m.shape==='PIPE BRANCH';c.lineWidth=radius*(thick?.24:.1);c.beginPath();c.moveTo(-radius*1.5,0);c.lineTo(-radius*.45,0);c.lineTo(0,-radius*.55);c.lineTo(radius*1.6,-radius*.55);c.moveTo(0,-radius*.55);c.lineTo(radius*.65,radius*.55);c.lineTo(radius*1.55,radius*.55);c.stroke();
        if(thick){c.lineWidth=radius*.36;c.strokeStyle=`hsla(${hue},45%,78%,${alpha*.7})`;c.beginPath();c.moveTo(-radius*1.5,0);c.lineTo(-radius*.45,0);c.lineTo(0,-radius*.55);c.lineTo(radius*1.6,-radius*.55);c.stroke();}
        for(const [nx,ny] of [[-radius*.45,0],[0,-radius*.55],[radius*.65,radius*.55]]){c.beginPath();c.arc(nx,ny,radius*.13,0,Math.PI*2);c.fill();}
      }else if(m.shape==='WAVEFORM'){
        c.lineWidth=Math.max(1,radius*.13);c.beginPath();for(let n=0;n<=24;n++){const xx=(n/24-.5)*radius*3,yy=Math.sin(n/24*Math.PI*4+frame*.04+m.seed)*radius*.34;n?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.stroke();
      }else if(m.shape==='STARBURST'||m.shape==='GLYPH SEAL'){
        c.beginPath();for(let n=0;n<(m.shape==='STARBURST'?12:8);n++){const a=n*Math.PI/(m.shape==='STARBURST'?6:4),r=(m.shape==='STARBURST'?radius*(n%2?.45:1.1):radius);c.moveTo(0,0);c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.stroke();
        c.beginPath();c.arc(0,0,radius*(m.shape==='GLYPH SEAL'?.75:.2),0,Math.PI*2);c.stroke();
      }else if(m.shape==='MESH'){
        c.lineWidth=Math.max(1,radius*.07);for(let n=-3;n<=3;n++){c.beginPath();c.moveTo(-radius,n*radius*.3);c.lineTo(radius,-n*radius*.3);c.moveTo(n*radius*.3,-radius);c.lineTo(-n*radius*.3,radius);c.stroke();}
      }
      c.restore();
    }
    c.restore();
  }
  function mount(root){
    if(!root)return;const box=document.createElement('section');box.className='mix-console touch-brush-panel';
    const title=document.createElement('h3');title.textContent='PAINTBRUSH SHAPES / VISUAL ROUTING';box.append(title);
    function select(label,key,choices){const l=document.createElement('label');l.textContent=label+' ';const s=document.createElement('select');s.dataset.paintbrush=key;
      choices.forEach((name,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=name;s.append(o);});
      s.value=String(Math.max(0,choices.indexOf(state[key])));s.onchange=()=>{state[key]=choices[Number(s.value)];persist();};l.append(s);box.append(l);}
    select('BRUSH','shape',shapes);select('INFLUENCE','target',targets);
    for(const [key,label] of [['size','SIZE'],['opacity','INK'],['influence','ROUTE DEPTH'],['fade','FADE']]){
      const l=document.createElement('label');l.textContent=label+' ';const r=document.createElement('input'),o=document.createElement('output');r.type='range';r.min='0';r.max='1';r.step='.01';r.value=state[key];r.dataset.paintbrush=key;o.textContent=Math.round(state[key]*100)+'%';
      r.oninput=()=>{state[key]=Number(r.value);o.textContent=Math.round(state[key]*100)+'%';persist();};l.append(r,o);box.append(l);
    }
    const help=document.createElement('small');help.textContent='Brushes stamp over the selected touch FX. Route strokes into spectrum gain, palette hue, particles, world motion, orbital geometry, or all visual layers.';box.append(help);root.append(box);
  }
  function configure(data){if(!data||typeof data!=='object')return;for(const k of Object.keys(defaults)){if(typeof data[k]===typeof defaults[k])state[k]=typeof defaults[k]==='number'?clamp(data[k]):(k==='shape'?shapes.includes(data[k]):targets.includes(data[k]))?data[k]:state[k];}
    document.querySelectorAll('[data-paintbrush]').forEach(el=>{const k=el.dataset.paintbrush;el.value=typeof state[k]==='number'?String(state[k]):String(shapes.indexOf(state[k])>=0?shapes.indexOf(state[k]):targets.indexOf(state[k]));el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input'));});persist();marks.length=0;}
  function randomize(){state.shape=shapes[1+Math.floor(Math.random()*(shapes.length-1))];state.target=targets[Math.floor(Math.random()*targets.length)];state.size=.22+Math.random()*.7;state.opacity=.2+Math.random()*.7;state.influence=.2+Math.random()*.75;state.fade=.2+Math.random()*.75;configure(state);}
  window.aftertimePaintbrush={shapes,targets,state,input,release,draw,influence,configure,randomize,mount,snapshot:()=>({...state})};
})();
