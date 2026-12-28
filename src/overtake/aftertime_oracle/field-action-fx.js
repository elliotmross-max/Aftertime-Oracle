(() => {
  'use strict';
  const modes=['BURST','PORTAL','SMOKE','SPELL','LIGHTNING','GLITCH','FIRE','FLOOD','EARTHQUAKE','ERUPTION','LAVA','ROCKFALL','EROSION','WAVES','RAIN','SHOCK RING','PRISM SHOWER','INK BLOOM','AURORA','DUST DEVIL','CRYSTAL GROWTH','STARFIELD','VAPOR RING','WATER SPLASH',...(window.aftertimeDissolve?.modes||[])];
  const shapeGroups={
    'Geometry':['CIRCLE','TRIANGLE','HEXAGON','DIAMOND','SQUARE','OCTAGON','CUBE','CROSS'],
    'Rings':['RING','DOUBLE RING','CONCENTRIC','ARC','CRESCENT','SHOCK WAVE'],
    'Crystals':['SHARD','CRYSTAL GROWTH','CRYSTAL CLUSTER','FACET','SPLINTER'],
    'Celestial':['STAR','STARBURST','CRESCENT MOON','ECLIPSE','CONSTELLATION'],
    'Botanical':['PETAL','BLOOM','FERN','VINE','SEED POD'],
    'Fluid':['DROPLET','FOAM','RIPPLE POOL','INK SPLASH','LIQUID SHEET'],
    'Energy':['RAYS','LIGHTNING FORK','PLASMA FILAMENT','CORONA','ARC FLASH'],
    'Machinery':['CIRCUIT','GEAR','CROSSHAIR','RETICLE','VENT'],
    'Optics':['LENS FLARE','PRISM','APERTURE','SPECTRAL FAN','HALO'],
    'Motion':['LINE','RIBBON','HELIX','SPEED LINES','WAVE PACKET'],
    'Patterns':['HALFTONE','LATTICE','WOVEN GRID','TESSELLATION','CONTOUR'],
    'Organic':['BLOOM','TENDRIL','CELL','MEMBRANE','SPORE'],
    'Signals':['GLYPH','RADAR','WAVEFORM','SCAN BARS','SINE LOOP'],
    'Debris':['SPLINTER','SHARD','FRACTURE','ASH','METEOR'],
    'Portal':['RING','WORMHOLE','GATE','VORTEX','MANDALA']
  };
  const shapes=['AUTO',...new Set(Object.values(shapeGroups).flat())];
  const motions=['AUTO','OUTWARD','RISE','FALL','ORBIT','VORTEX','WAVE','DRIFT','PULSE','BOUNCE','JITTER','ATTRACT','SPRING','SPIRAL','SWIRL','FAN','TURBULENCE','FALLING ARC','BREATH','RICOCHET','STREAM','MAGNETIC'];
  const blends=['SCREEN','ADD','NORMAL','LIGHTEN','DIFFERENCE','OVERLAY','MULTIPLY','SOFT LIGHT','HARD LIGHT','COLOR DODGE','COLOR BURN','EXCLUSION','HUE','COLOR'];
  const composite=['screen','lighter','source-over','lighten','difference','overlay','multiply','soft-light','hard-light','color-dodge','color-burn','exclusion','hue','color'];
  const defaults=[
    ['SHARD','OUTWARD'],['RING','ORBIT'],['CIRCLE','RISE'],['HEXAGON','PULSE'],
    ['LINE','OUTWARD'],['SQUARE','DRIFT'],['CIRCLE','RISE'],['LINE','WAVE'],
    ['SHARD','FALL'],['SHARD','RISE'],['CIRCLE','RISE'],['SHARD','FALL'],
    ['CIRCLE','DRIFT'],['LINE','WAVE'],['LINE','FALL'],['RING','OUTWARD'],
    ['DIAMOND','FALL'],['PETAL','OUTWARD'],['LINE','WAVE'],['SPIRAL','VORTEX'],
    ['HEXAGON','RISE'],['STAR','OUTWARD'],['RING','RISE'],['CIRCLE','OUTWARD']
  ];
  const settings={shape:'AUTO',motion:'AUTO',blend:'SCREEN',colors:'ELEMENT',bleed:'NONE',tint:'#62d9e8',size:.55,power:.7,decay:.55};
  const value=k=>{
    const base=window.aftertimeVideoMod?.value('action_'+k,settings[k])??settings[k];
    const target={size:'Size',power:'Power',decay:'Time'}[k];
    return target?(window.aftertimeGestures?.value(target,base)??base):base;
  };
  const elemental=[
    ['#ee7043','#ffab58','#ffe5a1','#fff6d4'],['#473fab','#4c98dc','#85f6eb','#e6eaff'],
    ['#454950','#717782','#a8aeb4','#d4d7d6'],['#8039bb','#c75cf3','#67dbe9','#f9e8ff'],
    ['#5576eb','#7edaff','#b7f7ff','#ffffff'],['#ee4169','#35c4d0','#9b73ec','#f4f5f0'],
    ['#a6291c','#ed5420','#ffb535','#fff0a1'],['#1a5677','#2c91af','#6cdae0','#c9f2f5'],
    ['#5b4439','#94765c','#c6a17b','#eee1bf'],['#a82b15','#ed6124','#ffab36','#ffe58b'],
    ['#9c210b','#e54b12','#ff8d23','#ffe070'],['#524940','#82705a','#aa9275','#d0b798'],
    ['#624c3c','#97765c','#c3a382','#e5cfb4'],['#185579','#268db3','#73d4e1','#c9f1f2'],
    ['#416d99','#7eacc8','#b9d9e8','#e5f6ff']
  ];
  const active=new Map(),particles=[],events=[];
  const morph={enabled:false,seconds:4,fade:.65,family:'All families',random:false};
  let morphStart=0,morphOrder=[],morphKey='';
  function morphShape(fallback,now){
    if(!morph.enabled)return fallback;
    const key=morph.family+'|'+morph.random;
    if(key!==morphKey||!morphOrder.length){
      morphKey=key;morphStart=now;
      morphOrder=morph.family==='All families'?[...new Set(Object.values(shapeGroups).flat())]:[...(shapeGroups[morph.family]||[])];
      if(morph.random)for(let i=morphOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[morphOrder[i],morphOrder[j]]=[morphOrder[j],morphOrder[i]];}
    }
    if(!morphOrder.length)return fallback;
    const phase=Math.max(0,now-morphStart)/(Math.max(1,morph.seconds)*1000),i=Math.floor(phase),u=phase-i;
    // Blend the distribution of newly emitted particles during the end of each cycle.
    const f=Math.max(.01,morph.fade),t=Math.max(0,Math.min(1,(u-(1-f))/f)),smooth=t*t*(3-2*t);
    return morphOrder[(i+(Math.random()<smooth?1:0))%morphOrder.length];
  }
  let serial=0,lastFrame=0,zoom=1,scratch,sc;
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const random=(a,b)=>a+Math.random()*(b-a);
  function palette(){
    const p=window.aftertimePalettes;return p?.presets[p.state.preset]?.[1]||['#172b35','#426b79','#82c8bd','#f5ba77','#f1f5dc'];
  }
  function style(mode){
    const d=defaults[mode]||defaults[0];
    return [settings.shape==='AUTO'?d[0]:settings.shape,settings.motion==='AUTO'?d[1]:settings.motion];
  }
  function shiftHue(hex,amount){
    if(!amount||!/^#[0-9a-f]{6}$/i.test(hex))return hex;
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(...rgb),min=Math.min(...rgb),d=max-min;
    if(!d)return hex;
    let h=max===rgb[0]?(rgb[1]-rgb[2])/d:max===rgb[1]?2+(rgb[2]-rgb[0])/d:4+(rgb[0]-rgb[1])/d;
    h=((h+amount*6)%6+6)%6;
    const x=d*(1-Math.abs(h%2-1)),parts=[[d,x,0],[x,d,0],[0,d,x],[0,x,d],[x,0,d],[d,0,x]][Math.floor(h)];
    return '#'+parts.map(v=>Math.round((v+min)*255).toString(16).padStart(2,'0')).join('');
  }
  function emit(p,mode,count){
    const palettes={
      'THERMAL':['#55235d','#d33e47','#ff932f','#fff1a8'],
      'ICE SIGNAL':['#234ca0','#388fc8','#74e6ed','#e6ffff'],
      'PULP INK':['#e24d41','#eaa63a','#328b9b','#f6e7b4'],
      'UV':['#5025a6','#9945e5','#ed4fba','#fbd4ff']
    };
    const colors=settings.colors==='ELEMENT'&&elemental[mode]?['#101820',...elemental[mode]]:
      settings.colors==='CUSTOM'?['#101820',settings.tint,settings.tint,'#ffffff',settings.tint]:
      palettes[settings.colors]?['#101820',...palettes[settings.colors]]:palette();
    const now=performance.now(),[shape,motion]=style(mode),power=value('power');
    const gesture=window.aftertimeGestures?.sample()||{},zoomFactor=clamp(1+(gesture.Size||0)*.5,.4,3);
    const turn=(gesture.Rotation||0)*Math.PI;
    for(let j=0;j<count&&particles.length<760;j++){
      const angle=random(0,Math.PI*2),speed=random(.025,.23)*(.4+power)*zoom;
      let vx=Math.cos(angle)*speed,vy=Math.sin(angle)*speed*1.65;
      if(motion==='RISE'){vx*=.45;vy=-Math.abs(vy)-.025;}
      if(motion==='FALL'){vx*=.5;vy=Math.abs(vy)+.03;}
      particles.push({x:clamp(p.x+random(-.012,.012)),y:clamp(p.y+random(-.02,.02)),vx,vy,
        originX:p.x,originY:p.y,angle:random(0,6.283)+turn,spin:random(-3,3),age:0,
        life:random(.55,1.65)*(.4+value('decay')*2),size:random(1.2,7)*(.35+value('size')*1.8)*zoom*zoomFactor,
        color:shiftHue(colors[1+Math.floor(Math.random()*4)],gesture.Hue||0),shape:morphShape(shape,now),motion,mode,seed:Math.random()*1000});
    }
    if([1,3,4,5,7,8,13,15,18,22].includes(mode)&&events.length<80){
      events.push({x:p.x,y:p.y,mode,age:0,life:(.6+value('decay')*2)*random(.8,1.3),
        angle:p.angle||0,scale:zoom,seed:Math.random()*1000,color:colors[3]});
    }
  }
  function input(id,x,y,pressure,down,mode){
    const now=performance.now(),old=active.get(id);
    const p={x,y,pressure:clamp(pressure||.5,.2,1),mode,time:now,lastEmit:old?.lastEmit??0,
      angle:old?Math.atan2(y-old.y,x-old.x):0};
    active.set(id,p);
    if(down||!old||now-p.lastEmit>30){
      if(mode>=24)window.aftertimeDissolve?.stroke(x,y,mode-24,pressure);
      else emit(p,mode,down?18:Math.round(2+value('power')*5));
      p.lastEmit=now;
    }
    if(down&&active.size===1)zoom=1;
  }
  function release(id){active.delete(id);if(!active.size)zoom=1;}
  function wheel(delta){if(!active.size)return false;zoom=clamp(zoom*Math.exp(-delta*.0015),.4,3);return true;}
  function polygon(ctx,shape,r,t){
    ctx.beginPath();
    // Additional brush forms are generated in local coordinates.
    const line=(pts,close=false)=>{pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();};
    const ring=(rad,x=0,y=0)=>{ctx.moveTo(x+rad,y);ctx.arc(x,y,rad,0,Math.PI*2);};
    const polar=(n,fn)=>{const pts=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,rr=r*fn(a,i);pts.push([Math.cos(a)*rr,Math.sin(a)*rr]);}line(pts,true);};
    if(['DOUBLE RING','CONCENTRIC','HALO','ECLIPSE','RIPPLE POOL'].includes(shape)){
      const n=shape==='CONCENTRIC'?5:shape==='RIPPLE POOL'?4:2;
      for(let i=0;i<n;i++)ring(r*(1-i/(n+1)));return;
    }
    if(['CRYSTAL GROWTH','CRYSTAL CLUSTER'].includes(shape)){
      for(let i=0;i<5;i++){
        const x=(i-2)*r*.32,y=r*.48,top=-r*(.45+.55*Math.abs(Math.sin(i*2.4+.8))),ww=r*.22;
        line([[x-ww,y],[x-ww,top+r*.28],[x,top],[x+ww,top+r*.28],[x+ww,y]],true);
        line([[x,top],[x+ww*.3,y],[x+ww,top+r*.28]]);
      }return;
    }
    if(['FACET','PRISM','FRACTURE','METEOR'].includes(shape)){
      line([[-r*.85,r*.55],[-r*.45,-r*.7],[r*.15,-r],[r*.85,-r*.1],[r*.55,r*.75]],true);
      line([[-r*.45,-r*.7],[0,0],[r*.15,-r]]);line([[0,0],[r*.85,-r*.1]]);line([[0,0],[r*.55,r*.75]]);return;
    }
    if(['STARBURST','CORONA','GEAR','APERTURE','MANDALA'].includes(shape)){
      const n=shape==='GEAR'?32:shape==='MANDALA'?72:48;
      polar(n,(a,i)=>shape==='GEAR'?(i%4<2?1:.8):.73+.27*Math.cos(a*(shape==='MANDALA'?12:8)));
      if(shape==='APERTURE'||shape==='GEAR'||shape==='MANDALA')ring(r*.48);
      if(shape==='MANDALA')for(let i=0;i<12;i++){const a=i*Math.PI/6;line([[Math.cos(a)*r*.48,Math.sin(a)*r*.48],[Math.cos(a+.18)*r*.8,Math.sin(a+.18)*r*.8]]);}
      return;
    }
    if(['FERN','VINE','TENDRIL','SEED POD','CELL','MEMBRANE','SPORE'].includes(shape)){
      const pts=[];for(let i=0;i<=36;i++){const q=i/36;pts.push([Math.sin(q*5)*r*.35,(q*2-1)*r]);}line(pts);
      for(let i=2;i<10;i++){const q=i/10,x=Math.sin(q*5)*r*.35,y=(q*2-1)*r;
        for(const sign of [-1,1]){ctx.moveTo(x,y);ctx.quadraticCurveTo(x+sign*r*.5,y-r*.3,x+sign*r*(.65-q*.35),y-r*.48);}}
      return;
    }
    if(['LIGHTNING FORK','PLASMA FILAMENT','ARC FLASH','SPECTRAL FAN','CONSTELLATION','RADAR','WAVEFORM','SCAN BARS','SINE LOOP','WAVE PACKET','WOVEN GRID','LATTICE','TESSELLATION','CONTOUR','WORMHOLE','GATE','VORTEX','RETICLE','VENT','CRESCENT MOON','LIQUID SHEET','ASH'].includes(shape)){
      if(['RADAR','WORMHOLE','VORTEX','CONTOUR','RETICLE'].includes(shape)){
        for(let k=1;k<=5;k++){const pts=[];for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,rr=r*k/5;pts.push([Math.cos(a+k*.15)*rr,Math.sin(a+k*.15)*rr*(shape==='WORMHOLE'?.65:1)]);}line(pts);}
      }else if(['WOVEN GRID','LATTICE','TESSELLATION','SCAN BARS','VENT'].includes(shape)){
        for(let i=-3;i<=3;i++){const q=i*r/4;line([[-r,q],[r,q]]);if(shape==='WOVEN GRID'||shape==='LATTICE')line([[q,-r],[q,r]]);}
      }else if(['LIGHTNING FORK','ARC FLASH','CONSTELLATION','ASH'].includes(shape)){
        for(let k=0;k<5;k++){const pts=[];for(let i=0;i<=8;i++){const q=i/8;pts.push([(q*2-1)*r,Math.sin(i*4.1+k*2.3)*r*.22+(k-2)*r*.22]);}line(pts);}
      }else{
        for(let k=0;k<4;k++){const pts=[];for(let i=0;i<=48;i++){const q=i/48;pts.push([(q*2-1)*r,Math.sin(q*Math.PI*4+k*.7)*r*.3+(k-1.5)*r*.22]);}line(pts);}
      }return;
    }
    if(shape==='RIBBON'||shape==='HELIX'){
      for(let i=0;i<=32;i++){const x=(i/16-1)*r,y=Math.sin(i/32*Math.PI*(shape==='HELIX'?5:2)+t)*r*.45;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}return;
    }
    if(shape==='SPEED LINES'||shape==='LENS FLARE'||shape==='CROSSHAIR'){
      const n=shape==='SPEED LINES'?7:12;
      for(let i=0;i<n;i++){const a=i/n*Math.PI*2,inner=shape==='CROSSHAIR'?.5:.13;
        ctx.moveTo(Math.cos(a)*r*inner,Math.sin(a)*r*inner);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r*.65);}
      if(shape==='CROSSHAIR'){ctx.moveTo(r*.38,0);ctx.arc(0,0,r*.38,0,Math.PI*2);}return;
    }
    if(shape==='INK SPLASH'||shape==='SHOCK WAVE'||shape==='SPLINTER'||shape==='FOAM'){
      const n=shape==='FOAM'?32:24;
      for(let i=0;i<n;i++){const a=i/n*Math.PI*2,rr=r*(i%2?.42: .72+.28*Math.abs(Math.sin(i*19+t)));
        const x=Math.cos(a)*rr,y=Math.sin(a)*rr*(shape==='SPLINTER'?1.6:1);i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();return;
    }
    if(shape==='HALFTONE'){for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const rr=r*.12*(1-Math.hypot(x,y)/4);ctx.moveTo(x*r*.36+rr,y*r*.36);ctx.arc(x*r*.36,y*r*.36,rr,0,Math.PI*2);}return;}
    if(shape==='GLYPH'||shape==='CIRCUIT'){
      ctx.moveTo(-r,0);ctx.lineTo(-r*.3,-r*.7);ctx.lineTo(r*.3,-r*.7);ctx.lineTo(r,0);ctx.lineTo(r*.3,r*.7);ctx.lineTo(-r*.3,r*.7);ctx.closePath();
      ctx.moveTo(-r*.4,0);ctx.lineTo(r*.4,0);ctx.moveTo(0,-r*.4);ctx.lineTo(0,r*.4);return;
    }
    if(shape==='CIRCLE'||shape==='RING'){ctx.arc(0,0,r,0,Math.PI*2);return;}
    if(shape==='LINE'){ctx.moveTo(-r,0);ctx.lineTo(r,0);return;}
    if(shape==='SPIRAL'){for(let i=0;i<=30;i++){const a=i/30*Math.PI*4,d=r*i/30;i?ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d):ctx.moveTo(0,0);}return;}
    if(shape==='CROSS'){ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.moveTo(0,-r);ctx.lineTo(0,r);return;}
    if(shape==='ARC'){ctx.arc(0,0,r,-Math.PI*.8,Math.PI*.5);return;}
    if(shape==='CRESCENT'){ctx.arc(0,0,r,-Math.PI*.75,Math.PI*.75);ctx.arc(r*.45,0,r*.77,Math.PI*.8,-Math.PI*.8,true);ctx.closePath();return;}
    if(shape==='RAYS'){for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.moveTo(Math.cos(a)*r*.3,Math.sin(a)*r*.3);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}return;}
    if(shape==='ARROW'){ctx.moveTo(-r,-r*.25);ctx.lineTo(r*.2,-r*.25);ctx.lineTo(r*.2,-r*.7);ctx.lineTo(r,0);ctx.lineTo(r*.2,r*.7);ctx.lineTo(r*.2,r*.25);ctx.lineTo(-r,r*.25);ctx.closePath();return;}
    if(shape==='DROPLET'){ctx.moveTo(0,-r);ctx.bezierCurveTo(r*.3,-r*.3,r,r*.15,r*.7,r*.65);ctx.bezierCurveTo(r*.3,r*1.1,-r*.8,r*.9,-r*.72,r*.22);ctx.closePath();return;}
    if(shape==='CUBE'){ctx.moveTo(0,-r);ctx.lineTo(r*.85,-r*.5);ctx.lineTo(r*.85,r*.5);ctx.lineTo(0,r);ctx.lineTo(-r*.85,r*.5);ctx.lineTo(-r*.85,-r*.5);ctx.closePath();ctx.moveTo(-r*.85,-r*.5);ctx.lineTo(0,0);ctx.lineTo(r*.85,-r*.5);ctx.moveTo(0,0);ctx.lineTo(0,r);return;}

    let n=shape==='TRIANGLE'?3:shape==='HEXAGON'?6:shape==='OCTAGON'?8:shape==='STAR'?10:shape==='PETAL'||shape==='BLOOM'?24:4;
    for(let i=0;i<n;i++){
      const a=t+i/n*Math.PI*2;
      const f=(shape==='STAR'||shape==='PETAL'||shape==='BLOOM')&&i%2?.42:shape==='SHARD'&&i%2?.32:1;
      const x=Math.cos(a)*r*f*(shape==='SHARD'?.55:1),y=Math.sin(a)*r*f*(shape==='SHARD'?1.7:1);
      i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    }ctx.closePath();
  }
  function bolt(ctx,x,y,dx,dy,seed,width,color){
    ctx.beginPath();ctx.moveTo(x,y);
    for(let i=1;i<=12;i++){
      const t=i/12,j=Math.sin(seed+i*47.13)*Math.sin(i*2.73)*Math.min(28,Math.hypot(dx,dy)*.18)*Math.sin(t*Math.PI);
      ctx.lineTo(x+dx*t+j,y+dy*t-j*.45);
    }
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function renderEvent(ctx,e,w,h,t){
    const a=e.age/e.life,x=e.x*w,y=e.y*h,r=(18+a*125)*e.scale*(.45+value('size')),opacity=(1-a)*value('power');
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=opacity;
    if(e.mode===1||e.mode===15||e.mode===22){
      ctx.rotate(e.angle*.3+t*.25);
      for(let k=0;k<4;k++){
        ctx.beginPath();ctx.ellipse(0,0,r*(1+k*.09),r*(e.mode===1?.68:1)*(1+k*.06),0,0,Math.PI*2);
        ctx.strokeStyle=k%2?'#e5faff':e.color;ctx.lineWidth=3-k*.55;ctx.stroke();
      }
      for(let i=0;i<16;i++){
        const angle=i/16*Math.PI*2+t*.6;
        ctx.beginPath();ctx.moveTo(Math.cos(angle)*r*1.3,Math.sin(angle)*r*.88);
        ctx.lineTo(Math.cos(angle)*r*1.45,Math.sin(angle)*r*.98);ctx.strokeStyle=e.color;ctx.lineWidth=1.3;ctx.stroke();
      }
    }else if(e.mode===3){
      ctx.rotate(t*.7+e.seed);for(let k=0;k<3;k++){polygon(ctx,'HEXAGON',r*(.48+k*.23),k*.3);ctx.strokeStyle=e.color;ctx.lineWidth=2;ctx.stroke();}
      polygon(ctx,'STAR',r*.55,0);ctx.strokeStyle='#f0faff';ctx.stroke();
    }else if(e.mode===4){
      const dx=Math.cos(e.seed)*r*2.5,dy=Math.sin(e.seed)*r*2.5;
      ctx.shadowColor=e.color;ctx.shadowBlur=14;bolt(ctx,0,0,dx,dy,e.seed,5,e.color);bolt(ctx,0,0,dx,dy,e.seed,1.8,'#ffffff');
      bolt(ctx,dx*.42,dy*.42,dx*.4+22,dy*.35-18,e.seed+2,1.5,'#d5faff');
    }else if([7,13,18].includes(e.mode)){
      for(let k=0;k<5;k++){
        ctx.beginPath();for(let i=-30;i<=30;i++){const xx=i/30*r*2,yy=(k-2)*r*.2+Math.sin(i*.23+t*2+k)*r*.12;i===-30?ctx.moveTo(xx,yy):ctx.lineTo(xx,yy);}
        ctx.strokeStyle=e.color;ctx.lineWidth=1.5;ctx.stroke();
      }
    }else if(e.mode===8){
      for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(0,r*.3,r*(1+k*.35),r*(.2+k*.1),0,0,Math.PI*2);ctx.strokeStyle=e.color;ctx.lineWidth=2;ctx.stroke();}
    }else{
      polygon(ctx,e.mode===5?'SQUARE':'RING',r,t);ctx.strokeStyle=e.color;ctx.lineWidth=2;ctx.stroke();
    }ctx.restore();
  }
  function draw(ctx,w,h){
    window.aftertimeDissolve?.draw(ctx,w,h,{radius:value('size'),strength:value('power'),decay:value('decay')});
    const now=performance.now(),dt=Math.min(.05,Math.max(0,(now-(lastFrame||now))/1000));lastFrame=now;
    if(!active.size&&!particles.length&&!events.length)return;
    if(active.size>=2){
      const [a,b]=[...active.values()];const dist=Math.hypot(a.x-b.x,(a.y-b.y)*h/w);
      const pinch=clamp(dist/.18,.55,2.5); // gesture spread controls the field size
      for(const p of active.values())p.angle=Math.atan2(b.y-a.y,b.x-a.x);
      for(const e of events)if(e.age<.08)e.scale=pinch;
    }
    for(const p of active.values())if(now-p.lastEmit>55){
      if(p.mode>=24)window.aftertimeDissolve?.stroke(p.x,p.y,p.mode-24,p.pressure);
      else emit(p,p.mode,Math.round(1+value('power')*3));
      p.lastEmit=now;
    }
    ctx.save();ctx.scale(w/960,h/540);ctx.globalCompositeOperation=composite[blends.indexOf(settings.blend)]||'screen';
    const t=now/1000;
    const distort=events.filter(e=>[5,7,8,13].includes(e.mode)).slice(-3);
    if(distort.length){
      if(!scratch){scratch=document.createElement('canvas');scratch.width=960;scratch.height=540;sc=scratch.getContext('2d');}
      sc.drawImage(ctx.canvas,0,0,960,540);
      ctx.save();ctx.globalCompositeOperation='source-over';
      for(const e of distort){
        const a=(1-e.age/e.life)*value('power'),cx=e.x*960,cy=e.y*540,r=(35+value('size')*180)*e.scale;
        if(e.mode===8){
          for(let y=0;y<540;y+=12){const off=Math.sin(y*.055+t*28)*a*13;ctx.drawImage(scratch,0,y,960,12,off,y,960,12);}
        }else{
          const start=e.mode===7?Math.max(0,cy-r):Math.max(0,cy-r);
          const end=e.mode===7?540:Math.min(540,cy+r);
          for(let y=Math.floor(start);y<end;y+=6){
            const strength=e.mode===7?1:Math.max(0,1-Math.abs(y-cy)/r);
            const off=e.mode===5?Math.sin(y*.14+Math.floor(t*14))*a*35*strength:Math.sin(y*.045+t*5)*a*24*strength;
            const hh=Math.min(6,540-y);if(hh>0)ctx.drawImage(scratch,0,y,960,hh,off,y,960,hh);
          }
        }
      }ctx.restore();
    }
    for(let i=events.length-1;i>=0;i--){const e=events[i];e.age+=dt;if(e.age>=e.life){events.splice(i,1);continue;}renderEvent(ctx,e,960,540,t);}
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.age+=dt;if(p.age>=p.life){particles.splice(i,1);continue;}
      const a=1-p.age/p.life;
      if(p.motion==='VORTEX'||p.motion==='ORBIT'){
        const dx=p.x-p.originX,dy=p.y-p.originY;
        p.vx+=(-dy*1.8-dx*.45)*dt;p.vy+=(dx*1.8-dy*.45)*dt;
      }
      if(p.motion==='FAN'){p.vx+=(p.x-p.originX)*dt*2;p.vy-=(p.y-p.originY)*dt*2;}
      if(p.motion==='TURBULENCE'){p.vx+=Math.sin(t*8+p.seed)*dt*.4;p.vy+=Math.cos(t*11+p.seed)*dt*.4;}
      if(p.motion==='FALLING ARC')p.vy+=dt*.65;
      if(p.motion==='BREATH')p.size=Math.max(1,p.size+Math.cos(t*4+p.seed)*dt*5);
      if(p.motion==='STREAM'){p.vx+=dt*.12;p.vy*=1-dt;}
      if(p.motion==='MAGNETIC'||p.motion==='SWIRL'){const dx=p.x-p.originX,dy=p.y-p.originY;p.vx+=(-dy*3-dx)*dt;p.vy+=(dx*3-dy)*dt;}
      if(p.motion==='RICOCHET'){if(p.x<0||p.x>1){p.x=clamp(p.x);p.vx*=-1;}if(p.y<0||p.y>1){p.y=clamp(p.y);p.vy*=-1;}}
      if(p.motion==='JITTER'){p.vx+=Math.sin(t*37+p.seed)*dt*.6;p.vy+=Math.cos(t*31+p.seed)*dt*.6;}
      if(p.motion==='ATTRACT'||p.motion==='SPRING'){const k=p.motion==='SPRING'?4:1.3;p.vx+=(p.originX-p.x)*k*dt;p.vy+=(p.originY-p.y)*k*dt;}
      if(p.motion==='SPIRAL'){const dx=p.x-p.originX,dy=p.y-p.originY;p.vx+=(-dy*3-dx)*dt;p.vy+=(dx*3-dy)*dt;}
      if(p.motion==='WAVE')p.vx+=Math.sin(t*4+p.seed)*dt*.08;
      if(p.motion==='PULSE')p.size=Math.max(1,p.size+Math.sin(t*5+p.seed)*dt*3);
      if((settings.motion==='AUTO'||settings.motion==='FALL')&&(p.mode===11||p.mode===9||p.mode===14||p.mode===23))p.vy+=dt*(p.mode===14?.9:.2);
      if(p.mode===14&&p.motion==='FALL')p.vy=Math.max(.35,p.vy);
      if(p.mode===9&&p.motion==='RISE'&&p.age<.25)p.vy-=dt*.4;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;
      if(p.motion==='BOUNCE'){if(p.x<0||p.x>1){p.x=clamp(p.x);p.vx*=-1;}if(p.y<0||p.y>1){p.y=clamp(p.y);p.vy*=-1;}}
      const x=p.x*960,y=p.y*540,r=Math.max(.5,p.size*(.4+a));
      if(settings.bleed!=='NONE'){
        const dx=p.vx*960,dy=p.vy*540;
        ctx.save();ctx.globalAlpha=clamp(a*value('power')*.55);
        ctx.strokeStyle=p.color;ctx.lineWidth=Math.max(1,r*(settings.bleed==='INK'?.7:.25));
        ctx.beginPath();ctx.moveTo(x,y);
        if(settings.bleed==='CHROMATIC'){ctx.strokeStyle='#ef4f89';ctx.moveTo(x+r*.5,y);ctx.lineTo(x-dx*.23+r*.5,y-dy*.23);}
        else if(settings.bleed==='SMEAR'){ctx.quadraticCurveTo(x-dx*.2,y-dy*.12-r,x-dx*.4,y-dy*.4);}
        else {ctx.lineTo(x-dx*.2,y-dy*.2);}
        ctx.stroke();ctx.restore();
      }
      ctx.save();ctx.translate(x,y);ctx.globalAlpha=clamp(a*value('power'));
      if(p.shape==='CIRCLE'&&[2,6,9,10,17].includes(p.mode)){
        const rad=r*(p.mode===2?3:2),g=ctx.createRadialGradient(0,0,0,0,0,rad);
        g.addColorStop(0,p.color+'bb');g.addColorStop(.45,p.color+'55');g.addColorStop(1,p.color+'00');
        ctx.fillStyle=g;ctx.fillRect(-rad,-rad,rad*2,rad*2);
      }else{
        ctx.rotate(p.shape==='LINE'?Math.atan2(p.vy*h,p.vx*w):p.angle);
        ctx.fillStyle=p.color;ctx.strokeStyle=p.color;ctx.lineWidth=Math.max(1,r*.2);
        polygon(ctx,p.shape,p.mode===14?r*1.8:r,p.angle);
        if(p.shape!=='AUTO'&&!['CIRCLE','TRIANGLE','HEXAGON','DIAMOND','SQUARE','OCTAGON','STAR','SHARD','PETAL','BLOOM','DROPLET'].includes(p.shape))ctx.stroke();else ctx.fill();
      }ctx.restore();
    }
    ctx.restore();
  }
  function mount(root){
    if(!root)return;
    window.aftertimeGestures?.mount(root);
    window.aftertimeDissolve?.mount(root);
    function select(key,name,items){
      const l=document.createElement('label'),s=document.createElement('select');l.textContent=name+' ';s.dataset.actionSetting=key;
      if(key==='shape'){for(const [group,names] of [['Brush',['AUTO']],...Object.entries(shapeGroups)]){const g=document.createElement('optgroup');g.label=group;for(const item of names){const o=document.createElement('option');o.value=item;o.textContent=item;g.append(o);}s.append(g);}}
      else for(const item of items){const o=document.createElement('option');o.value=item;o.textContent=item;s.append(o);}
      s.value=settings[key];s.onchange=()=>settings[key]=s.value;l.append(s);root.append(l);
    }
    select('shape','ACTION SHAPE',shapes);select('motion','ACTION MOTION',motions);select('blend','ACTION BLEND',blends);select('colors','COLOR SOURCE',['ELEMENT','STARGATE PALETTE','THERMAL','ICE SIGNAL','PULP INK','UV','CUSTOM']);
    select('bleed','ACTION BLEED',['NONE','TRAIL','SMEAR','INK','CHROMATIC']);
    const tintLabel=document.createElement('label'),tint=document.createElement('input');tintLabel.textContent='CUSTOM COLOR ';tint.type='color';tint.dataset.actionSetting='tint';tint.value=settings.tint;tint.oninput=()=>settings.tint=tint.value;tintLabel.append(tint);root.append(tintLabel);
    for(const [key,name] of [['size','SIZE'],['power','POWER'],['decay','TIME']]){
      const l=document.createElement('label'),s=document.createElement('input'),o=document.createElement('output');
      l.textContent=name+' ';s.dataset.actionSetting=key;s.type='range';s.min=0;s.max=1;s.step=.01;s.value=settings[key];
      const refresh=()=>o.textContent=Math.round(settings[key]*100)+'%';
      s.oninput=()=>{settings[key]=Number(s.value);refresh();};refresh();l.append(s,o);root.append(l);
    }
    const morphTitle=document.createElement('h4');morphTitle.textContent='Automatic shape morph';root.append(morphTitle);
    const toggle=document.createElement('input');toggle.type='checkbox';toggle.dataset.actionMorph='enabled';toggle.checked=morph.enabled;
    const toggleLabel=document.createElement('label');toggleLabel.append(toggle,document.createTextNode(' CYCLE SHAPES'));root.append(toggleLabel);
    toggle.onchange=()=>{morph.enabled=toggle.checked;morphKey='';};
    const family=document.createElement('select'),familyLabel=document.createElement('label');family.dataset.actionMorph='family';familyLabel.textContent='SHAPE FAMILY ';
    for(const name of ['All families',...Object.keys(shapeGroups)]){const o=document.createElement('option');o.value=name;o.textContent=name;family.append(o);}
    family.value=morph.family;family.onchange=()=>{morph.family=family.value;morphKey='';};familyLabel.append(family);root.append(familyLabel);
    const shuffle=document.createElement('input');shuffle.type='checkbox';shuffle.dataset.actionMorph='random';shuffle.checked=morph.random;
    const sl=document.createElement('label');sl.append(shuffle,document.createTextNode(' SHUFFLE ORDER'));root.append(sl);
    shuffle.onchange=()=>{morph.random=shuffle.checked;morphKey='';};
    for(const [key,name,min,max,step] of [['seconds','CYCLE SECONDS',1,20,.5],['fade','MORPH BLEND',.05,1,.01]]){
      const l=document.createElement('label'),i=document.createElement('input'),o=document.createElement('output');i.dataset.actionMorph=key;
      l.textContent=name+' ';i.type='range';i.min=min;i.max=max;i.step=step;i.value=morph[key];
      const update=()=>o.textContent=key==='seconds'?morph[key].toFixed(1)+' s':Math.round(morph[key]*100)+'%';
      i.oninput=()=>{morph[key]=Number(i.value);morphKey='';update();};update();l.append(i,o);root.append(l);
    }
    const mn=document.createElement('small');mn.textContent='New particles crossfade between forms while you hold or drag. Existing particles finish their trails.';root.append(mn);
    const help=document.createElement('small');help.textContent='Choose an action in TOUCH above the field. Hold or drag to emit. Scroll while holding to change size. Multiple touch points can shape the field.';root.append(help);
  }
  function configure(data){
    if(!data||typeof data!=='object')return;
    const choices={shape:shapes,motion:motions,blend:blends,colors:['ELEMENT','STARGATE PALETTE','THERMAL','ICE SIGNAL','PULP INK','UV','CUSTOM'],bleed:['NONE','TRAIL','SMEAR','INK','CHROMATIC']};
    for(const k of Object.keys(settings)){
      const v=data[k];
      if(choices[k]?.includes(v))settings[k]=v;
      else if(['size','power','decay'].includes(k)&&Number.isFinite(v))settings[k]=clamp(v);
      else if(k==='tint'&&typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))settings[k]=v;
    }
    document.querySelectorAll('[data-action-setting]').forEach(i=>{
      const k=i.dataset.actionSetting;i.value=settings[k];
      i.dispatchEvent(new Event(i.tagName==='SELECT'?'change':'input'));
    });
  }
  function randomize(){
    settings.shape=shapes[1+Math.floor(Math.random()*(shapes.length-1))];
    settings.motion=motions[1+Math.floor(Math.random()*(motions.length-1))];
    settings.blend=blends[Math.floor(Math.random()*blends.length)];
    settings.colors=['ELEMENT','STARGATE PALETTE','THERMAL','ICE SIGNAL','PULP INK','UV','CUSTOM'][Math.floor(Math.random()*7)];
    settings.bleed=['NONE','TRAIL','SMEAR','INK','CHROMATIC'][Math.floor(Math.random()*5)];
    settings.tint='#'+Array.from({length:3},()=>Math.floor(Math.random()*256).toString(16).padStart(2,'0')).join('');
    settings.size=.2+Math.random()*.75;settings.power=.25+Math.random()*.7;settings.decay=.15+Math.random()*.8;
    morph.enabled=Math.random()<.7;morph.seconds=1+Math.random()*19;morph.fade=.05+Math.random()*.95;
    const families=['All families',...Object.keys(shapeGroups)];morph.family=families[Math.floor(Math.random()*families.length)];morph.random=Math.random()<.5;morphKey='';
    configure(settings);
    document.querySelectorAll('[data-action-morph]').forEach(el=>{
      const key=el.dataset.actionMorph;el.value=morph[key];
      if(el.type==='checkbox')el.checked=morph[key];
      el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input'));
    });
  }
  window.aftertimeActions={modes,input,release,wheel,draw,mount,settings,configure,randomize,morph,choices:{shapes,motions,blends,shapeGroups}};
})();
