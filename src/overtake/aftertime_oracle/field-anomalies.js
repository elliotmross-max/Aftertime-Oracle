/* Original animated illustrations for the recovered-field world generator. */
(() => {
  'use strict';
  const groups={
    'SKY ANOMALIES':['Flying saucers','UFO formation','Comets','Shooting stars','Mothership','Atmospheric rifts'],
    'FLIGHT & WRECKAGE':['Shuttle launches','Re-entry craft','Survey probes','Crash debris'],
    'CRASH SITE':['Downed craft','Impact scar','Ion smoke','Hull sparks','Emergency beacon'],
    'FIELD SIGNALS':['Crop geometry','Beacon pulses','Orbital debris','Sky jellyfish'],
    'OCEAN ANOMALIES':['Abyssal tendrils','Bioluminescent shoal','Hydrothermal plume'],
    'TIME ARTIFACTS':['Clock echoes','Temporal fractures','Residual silhouettes'],
    'BIOLOGICAL SIGNALS':['Spore bloom','Mycelium web','Cell division'],
    'ATMOSPHERIC EVENTS':['Plasma curtains','Ball lightning','Gravity rain'],
    'LASER ENGINE':['Laser fan','Lissajous cage','Tunnel scan','Laser grid','Orbiting laser emitters'],
    'PLASMA / ORBS':['Plasma orbs','Arc lattice','Orbital plasma swarm','Liquid-light eclipse'],
    'ELEMENTS & WEATHER':['Lightning forks','Heavy rain','Crosswind','Fire front','Lava flow','Ash and smoke','Tornado vortex','Hail sparks'],
    'MECHANICAL ENGINES':['Radar sweep','Walking relay','Burning circuitry','Piston drive','Crankshaft cathedral','Autonomous assembly rig'],
    'CONSTRUCTION / AUTOMATA':['Self-assembling tower','Town assembly','Turning archive','Autonomous crane'],
    'IMPOSSIBLE TRAFFIC':['Skeletons driving','Animals at the wheel','Alien taxi convoy','Mythic night freight'],
    'OPTICAL PHENOMENA':['Mirror aperture','Prism fan','Interference rings'],
    'OCEAN LIFE':['Blue whale passage','Manta ray ballet','Shark silhouettes','Sea turtle migration','Seahorse garden','Octopus intelligence','Nautilus drift','Lanternfish shoal','Anglerfish beacon','Coral polyps','Kelp forest','Plankton bloom'],
    'LAND & SKY LIFE':['Heron flight','Eagle thermals','Owl passage','Bat cloud','Butterfly migration','Wolf pack','Fox crossing','Elk herd','Elephant procession','Frog chorus','Firefly meadow'],
    'PLANTS & FUNGAL WORLDS':['Old-growth canopy','Mangrove roots','Giant fern grove','Lotus pond','Orchid lanterns','Mushroom ring','Mycelium forest','Carnivorous blooms','Pollen storm','Root cathedral'],
    'EXTRATERRESTRIAL ECOLOGIES':['Star manta','Glassback crawler','Spore kite','Ring-eyed observer','Violet reef colony','Floating seedship','Living monolith','Many-limbed surveyor'],
    'CRYPTIDS & FOLKLORE':['Bigfoot / Sasquatch trace','Yeti ridge silhouette','Mothman watch','Lake serpent wake','Thunderbird storm pass','Night road eyes','Will-o-wisp trail'],
    'GREEK & EGYPTIAN MYTH':['Pegasus ascent','Chimera constellation','Hydra heads','Cerberus gate','Greek labyrinth','Bennu sun bird','Apep coil','Khepri scarab orbit','Sphinx horizon','Lotus of the Nile'],
    'WORLD MYTHIC FORMS':['Jörmungandr world coil','Fenrir eclipse','Kelpie water horse','Selkie tide skin','Qilin cloud walk','Fenghuang firebird','Kitsune foxfire','Tengu mountain pass','Nāga river coil','Garuda sky guardian','Simurgh feather storm','Quetzalcoatl sky serpent','Taniwha deep-water trace'],
    'ABSTRACT ART':['Spectral ribbons','Glass torus','Ink currents','Contour field','Folded lattice','Chromatic caustics','Kinetic moiré','Cellular glass']
  };
  const enabled=Object.fromEntries(Object.values(groups).flat().map(n=>[n,false]));
  const themes={
    'Crash site':['Downed craft','Impact scar','Ion smoke','Hull sparks','Emergency beacon','Crash debris'],
    'Deep ocean':['Abyssal tendrils','Bioluminescent shoal','Hydrothermal plume'],
    'Living ocean':['Blue whale passage','Manta ray ballet','Shark silhouettes','Sea turtle migration','Seahorse garden','Octopus intelligence','Nautilus drift','Lanternfish shoal','Anglerfish beacon','Coral polyps','Kelp forest','Plankton bloom'],
    'Ancient ocean':['Lake serpent wake','Jörmungandr world coil','Nāga river coil','Taniwha deep-water trace','Kelpie water horse','Selkie tide skin'],
    'Wildlife passage':['Heron flight','Eagle thermals','Owl passage','Bat cloud','Butterfly migration','Wolf pack','Fox crossing','Elk herd','Elephant procession','Frog chorus','Firefly meadow'],
    'Living earth':['Old-growth canopy','Mangrove roots','Giant fern grove','Lotus pond','Orchid lanterns','Mushroom ring','Mycelium forest','Carnivorous blooms','Pollen storm','Root cathedral'],
    'First contact':['Star manta','Glassback crawler','Spore kite','Ring-eyed observer','Violet reef colony','Floating seedship','Living monolith','Many-limbed surveyor'],
    'Cryptid signal':['Bigfoot / Sasquatch trace','Yeti ridge silhouette','Mothman watch','Lake serpent wake','Thunderbird storm pass','Night road eyes','Will-o-wisp trail'],
    'Mediterranean myth':['Pegasus ascent','Chimera constellation','Hydra heads','Cerberus gate','Greek labyrinth'],
    'Nile myth':['Bennu sun bird','Apep coil','Khepri scarab orbit','Sphinx horizon','Lotus of the Nile'],
    'Mythic atlas':['Jörmungandr world coil','Fenrir eclipse','Kelpie water horse','Selkie tide skin','Qilin cloud walk','Fenghuang firebird','Kitsune foxfire','Tengu mountain pass','Nāga river coil','Garuda sky guardian','Simurgh feather storm','Quetzalcoatl sky serpent','Taniwha deep-water trace'],
    'Time rupture':['Clock echoes','Temporal fractures','Residual silhouettes'],
    'Living signal':['Spore bloom','Mycelium web','Cell division'],
    'Storm encounter':['Plasma curtains','Ball lightning','Gravity rain','Lightning forks','Heavy rain','Crosswind'],
    'Laser cathedral':['Laser fan','Lissajous cage','Tunnel scan','Laser grid','Orbiting laser emitters'],
    'Plasma weather':['Plasma curtains','Ball lightning','Plasma orbs','Arc lattice','Orbital plasma swarm','Lightning forks','Heavy rain'],
    'Engine room':['Piston drive','Crankshaft cathedral','Autonomous assembly rig','Burning circuitry','Radar sweep','Walking relay'],
    'Construction night shift':['Self-assembling tower','Town assembly','Turning archive','Autonomous crane','Piston drive','Autonomous assembly rig'],
    'Impossible traffic':['Skeletons driving','Animals at the wheel','Alien taxi convoy','Mythic night freight','Flying saucers','Plasma orbs'],
    'Twilight transmission':['Flying saucers','Atmospheric rifts','Plasma curtains','Plasma orbs','Skeletons driving','Alien taxi convoy','Temporal fractures','Clock echoes'],
    'Elemental vortex':['Lightning forks','Heavy rain','Crosswind','Fire front','Lava flow','Ash and smoke','Tornado vortex'],
    'Volcanic storm':['Lightning forks','Ash and smoke','Lava flow','Crosswind','Heavy rain'],
    'Machine burial':['Radar sweep','Walking relay','Burning circuitry','Crash debris'],
    'Optical laboratory':['Mirror aperture','Prism fan','Interference rings'],
    'Orbital encounter':['Mothership','UFO formation','Orbital debris','Survey probes'],
    'Spectral gallery':['Spectral ribbons','Chromatic caustics'],
    'Impossible geometry':['Glass torus','Folded lattice'],
    'Liquid pigment':['Ink currents','Contour field'],
    'Kinetic optics':['Kinetic moiré','Cellular glass']
  };
  let style='CINEMATIC',speed=1,laserPower=.72,laserRate=.48,laserCount=.58,elementPower=.7;
  function snapshot(){return {enabled:{...enabled},style,speed,laserPower,laserRate,laserCount,elementPower};}
  function restore(data){
    if(!data||typeof data!=='object')return;
    for(const k of Object.keys(enabled))if(typeof data.enabled?.[k]==='boolean')enabled[k]=data.enabled[k];
    if(['CINEMATIC','PULP COMIC'].includes(data.style))style=data.style;
    if(Number.isFinite(data.speed))speed=Math.max(.1,Math.min(2,data.speed));
    if(Number.isFinite(data.laserPower))laserPower=Math.max(0,Math.min(1,data.laserPower));
    if(Number.isFinite(data.laserRate))laserRate=Math.max(0,Math.min(1,data.laserRate));
    if(Number.isFinite(data.laserCount))laserCount=Math.max(0,Math.min(1,data.laserCount));
    if(Number.isFinite(data.elementPower))elementPower=Math.max(0,Math.min(1,data.elementPower));
    sync();
  }
  let sync=()=>{};
  try{restore(JSON.parse(localStorage.getItem('aftertime-field-phenomena')||'null'));}catch(_){}
  function save(){try{localStorage.setItem('aftertime-field-phenomena',JSON.stringify(snapshot()));}catch(_){}}
  const TAU=Math.PI*2;
  let smokeSprites;
  function smokeTextures(){
    if(smokeSprites)return smokeSprites;
    smokeSprites=['104,119,128','121,150,155'].map(rgb=>{
      const c=document.createElement('canvas');c.width=c.height=64;
      const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,31);
      r.addColorStop(0,'rgba('+rgb+',1)');r.addColorStop(1,'rgba('+rgb+',0)');
      g.fillStyle=r;g.fillRect(0,0,64,64);return c;
    });return smokeSprites;
  }
  function shape(c,pts,fill,ink){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();}
  function oval(c,x,y,a,b,fill,ink){c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fillStyle=fill;c.fill();if(ink){c.strokeStyle=ink;c.lineWidth=1.4;c.stroke();}}
  function saucer(c,p,comic){
    const ink='#111727',metal=p[3],light=p[4];
    oval(c,0,5,42,10,ink,ink);
    shape(c,[[-43,1],[-23,-6],[23,-6],[43,1],[25,8],[-25,8]],metal,ink);
    c.beginPath();c.moveTo(-23,-5);c.bezierCurveTo(-17,-26,15,-28,23,-5);c.closePath();c.fillStyle=p[1];c.fill();c.strokeStyle=ink;c.stroke();
    c.strokeStyle=light;c.beginPath();c.moveTo(-13,-10);c.quadraticCurveTo(-3,-20,10,-14);c.stroke();
    for(let j=-3;j<=3;j++)oval(c,j*10,4,2.6,1.8,light);
    if(comic){c.strokeStyle=ink;c.lineWidth=.7;for(let j=0;j<9;j++){c.beginPath();c.moveTo(-32+j*7,1);c.lineTo(-26+j*7,-3);c.stroke();}}
  }
  function draw(ctx,w,h,options,p){
    if(!Object.values(enabled).some(Boolean))return;
    const t=(Number(options.frame)||0)*.012*speed,seed=Number(options.seed)||1,comic=style==='PULP COMIC';
    const ink='#111727';
    ctx.save();ctx.scale(w/960,h/540);
    const wrap=(v,n)=>((v%n)+n)%n;
    const rnd=i=>{const v=Math.sin((i+seed)*127.1)*43758.5453;return v-Math.floor(v);};
    const glow=(x,y,r)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,p[4]+'99');g.addColorStop(1,p[4]+'00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);};
    const craft=(x,y,s,angle=0)=>{ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s);saucer(ctx,p,comic);ctx.restore();};
    if(enabled['Flying saucers'])for(let i=0;i<3;i++)craft(wrap(rnd(i+1)*1120+t*(12+i*3),1120)-80,65+i*39+Math.sin(t*.6+i)*9,.65+i*.19,Math.sin(t*.4+i)*.08);
    if(enabled['UFO formation']){const x=wrap(t*14+seed,1200)-110,y=115+Math.sin(t*.3)*12;for(const [dx,dy] of [[0,0],[-42,21],[42,21],[-77,38],[77,38]])craft(x+dx,y+dy,.48);}
    if(enabled.Mothership){const x=wrap(t*4+seed,1300)-170;ctx.save();ctx.translate(x,95);ctx.scale(2.8,1.7);saucer(ctx,p,comic);ctx.restore();}
    for(const [name,count,fast] of [['Comets',2,false],['Shooting stars',9,true],['Orbital debris',5,false]]){
      if(!enabled[name])continue;
      for(let i=0;i<count;i++){
        const x=wrap(rnd(i+30)*1200+t*(fast?95:24),1200)-90,y=30+rnd(i+50)*220,len=fast?45:100;
        ctx.save();ctx.translate(x,y);ctx.rotate(-.32);
        const g=ctx.createLinearGradient(-len,0,0,0);g.addColorStop(0,p[4]+'00');g.addColorStop(1,p[4]+'cc');
        shape(ctx,[[-len,0],[-7,-5],[2,0],[-7,5]],g,ink);
        glow(0,0,fast?9:20);oval(ctx,0,0,fast?2:7,fast?2:6,p[4],ink);ctx.restore();
      }
    }
    if(enabled['Shuttle launches']||enabled['Re-entry craft']){
      const launch=enabled['Shuttle launches'],f=wrap(t*.055+seed*.013,1),x=launch?180+f*540:790-f*570,y=launch?480-f*430:55+f*380;
      ctx.save();ctx.translate(x,y);ctx.rotate(launch?-.65:2.5);
      const g=ctx.createLinearGradient(-125,0,0,0);g.addColorStop(0,p[4]+'00');g.addColorStop(1,'#ffb64c');
      shape(ctx,[[-125,0],[-15,-8],[0,0],[-15,8]],g,ink);
      shape(ctx,[[-24,-5],[-5,-7],[17,0],[-5,7],[-24,5],[-15,0]],p[4],ink);
      shape(ctx,[[-16,-4],[-27,-16],[0,-4],[0,4],[-27,16],[-16,4]],p[3],ink);ctx.restore();
    }
    if(enabled['Atmospheric rifts'])for(let i=0;i<2;i++){
      const x=230+i*470,y=90+i*45;ctx.save();ctx.translate(x,y);ctx.rotate(-.18);
      for(let j=0;j<5;j++){ctx.strokeStyle=p[4]+(j===0?'cc':'66');ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<=60;k++){const a=k/60*TAU,rr=1+.08*Math.sin(a*7+t+j);const xx=Math.cos(a)*(52+j*5)*rr,yy=Math.sin(a)*(13+j*2)*rr;k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}ctx.stroke();}ctx.restore();
    }
    if(enabled['Survey probes'])for(let i=0;i<4;i++){const x=wrap(rnd(i+80)*1000+t*7,1040)-20,y=170+Math.sin(t*.7+i)*22;oval(ctx,x,y,8,5,p[3],ink);shape(ctx,[[x-3,y-4],[x,y-12],[x+4,y-4]],p[4],ink);}
    if(enabled['Crash debris'])for(let i=0;i<9;i++){const x=90+rnd(i+110)*770,y=420+rnd(i+130)*100,s=5+rnd(i+150)*16;shape(ctx,[[x-s,y],[x-s*.4,y-s*.7],[x+s,y-s*.35],[x+s*.5,y+s*.25]],p[3],ink);}
    if(enabled['Crop geometry'])for(let j=0;j<4;j++){ctx.strokeStyle=p[4]+'aa';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(480,460,30+j*18,5+j*3,0,0,TAU);ctx.stroke();}
    if(enabled['Beacon pulses'])for(let i=0;i<3;i++){const x=150+i*300,y=412+i*17;for(let j=0;j<3;j++){const f=wrap(t*.13+j/3,1);ctx.strokeStyle=p[4]+Math.round((1-f)*190).toString(16).padStart(2,'0');ctx.beginPath();ctx.ellipse(x,y,5+f*42,2+f*13,0,0,TAU);ctx.stroke();}oval(ctx,x,y,3,3,p[4],ink);}
    if(enabled['Sky jellyfish'])for(let i=0;i<3;i++){const x=wrap(180+i*310+Math.sin(t*.4+i)*30,960),y=75+i*35;glow(x,y,25);oval(ctx,x,y,15,8,p[3],ink);for(let j=-2;j<=2;j++){ctx.strokeStyle=p[4];ctx.beginPath();ctx.moveTo(x+j*5,y+4);ctx.quadraticCurveTo(x+j*8+Math.sin(t+i)*7,y+20,x+j*6,y+35+Math.sin(t+j)*8);ctx.stroke();}}
    // Each event uses the scene palette and the shared animation clock.
    const line=(pts,color,width=1.5)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();};
    const ring=(x,y,rx,ry,color)=>{ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);ctx.stroke();};
    // The laser engine is a bounded 2D beam renderer. It uses layered line
    // passes and small glow stamps instead of per-pixel shader work.
    const fieldClock=t*(.22+laserRate*1.45);
    const laserOn=['Laser fan','Lissajous cage','Tunnel scan','Laser grid','Orbiting laser emitters'].some(n=>enabled[n]);
    if(laserOn){
      const beams=2+Math.round(laserCount*10),scan=fieldClock,alpha=Math.round(36+laserPower*185).toString(16).padStart(2,'0');
      if(enabled['Laser fan'])for(let i=0;i<beams;i++){
        const a=-.92+i/(Math.max(1,beams-1))*1.84+Math.sin(scan+i*.22)*.12;
        const x=480+Math.cos(a)*850,y=270+Math.sin(a)*500;
        line([[480,270],[x,y]],p[5+i%3]+alpha,1+laserPower*1.5);
        if(i%3===0){line([[480,270],[x,y]],'#ffffff'+Math.round(laserPower*95).toString(16).padStart(2,'0'),.7);glow(x,y,4+laserPower*8);}
      }
      if(enabled['Lissajous cage'])for(let pass=0;pass<3;pass++){
        const pts=[];for(let i=0;i<=96;i++){const q=i/96*TAU;
          pts.push([480+Math.sin(q*3+scan+pass*.65)*(120+pass*45),270+Math.sin(q*2+scan*.77+pass)*150]);}
        line(pts,p[5+pass]+alpha,1+laserPower);
      }
      if(enabled['Tunnel scan'])for(let i=0;i<Math.min(18,5+Math.round(laserCount*13));i++){
        const phase=wrap(scan*.42+i/18,1),rx=24+phase*520,ry=14+phase*280;
        ring(480+Math.sin(scan+i*.1)*25,270+Math.cos(scan*.7+i*.12)*12,rx,ry,p[5+i%3]+Math.round((1-phase)*(45+laserPower*160)).toString(16).padStart(2,'0'));
      }
      if(enabled['Laser grid']){
        const drift=Math.sin(scan*.38)*24;
        for(let i=-4;i<=4;i++){
          const xx=480+i*44+drift,yy=270+i*20;
          line([[xx,30],[xx+Math.sin(scan+i)*58,510]],p[5+(i+4)%3]+alpha,1);
          line([[55,yy],[905,yy+Math.cos(scan+i)*32]],p[5+(i+5)%3]+Math.round(laserPower*110).toString(16).padStart(2,'0'),.8);
        }
      }
      if(enabled['Orbiting laser emitters'])for(let i=0;i<Math.min(8,2+Math.round(laserCount*6));i++){
        const a=scan*.62+i*TAU/8,x=480+Math.cos(a)*260,y=270+Math.sin(a*.83)*145;
        const tx=480-Math.cos(a+scan*.13)*440,ty=270-Math.sin(a+scan*.13)*245;
        glow(x,y,7+laserPower*10);oval(ctx,x,y,3,3,'#ffffff');line([[x,y],[tx,ty]],p[5+i%3]+alpha,1.2+laserPower);
      }
    }
    // Element layers can be mixed independently. Particle counts are capped
    // and deterministic so a full storm remains predictable on Move browsers.
    const weatherAlpha=Math.round(55+elementPower*165).toString(16).padStart(2,'0');
    if(enabled['Lava flow']){
      const flow=wrap(fieldClock*.2,1),base=510;
      for(let band=0;band<3;band++){
        const pts=[[0,base]];for(let i=0;i<=40;i++){const x=i*24,y=base-28-band*13-Math.sin(i*.33+flow*TAU+band)*12-Math.sin(i*.09+t*.15)*9;pts.push([x,y]);}
        pts.push([960,540],[0,540]);shape(ctx,pts,band===0?'#ff6a1c88':band===1?'#e8321488':'#ffb51e55',band===0?'#ff9a32aa':'#51231aaa');
      }
      for(let i=0;i<18;i++){const x=wrap(rnd(i+3010)*1100+t*(5+rnd(i+3030)*12),1100)-70,y=455+rnd(i+3050)*72;
        glow(x,y,4+rnd(i+3070)*9);oval(ctx,x,y,2,3,'#ffe285');}
    }
    if(enabled['Fire front'])for(let i=0;i<Math.round(18+elementPower*24);i++){
      const x=rnd(i+3100)*960,y=500-rnd(i+3130)*210,phase=t*(.8+rnd(i+3160)*.7)+i;
      const h=18+rnd(i+3190)*55+Math.sin(phase)*10,w=4+rnd(i+3220)*11;
      ctx.globalAlpha=.22+elementPower*.45;shape(ctx,[[x-w,y],[x-w*.65,y-h*.58],[x+Math.sin(phase)*w,y-h],[x+w*.7,y-h*.4],[x+w,y]],i%3?'#ff4b20aa':'#ffc04baa','#7a251588');
      ctx.globalAlpha=1;
    }
    if(enabled['Heavy rain'])for(let i=0;i<Math.round(36+elementPower*90);i++){
      const x=wrap(rnd(i+3300)*1000+t*(10+rnd(i+3330)*18),1020)-30,y=wrap(rnd(i+3360)*650+t*(45+rnd(i+3390)*100),620)-40;
      line([[x,y],[x-5,y+11+rnd(i+3420)*15]],p[5]+weatherAlpha,.7+rnd(i+3450)*.8);
    }
    if(enabled['Crosswind'])for(let i=0;i<Math.round(5+elementPower*9);i++){
      const y=55+i*43+Math.sin(t*.22+i)*18,pts=[];for(let j=0;j<=18;j++){const x=j*57-30;pts.push([x,y+Math.sin(j*.42+t*.7+i)*11]);}
      line(pts,p[4]+Math.round(70+elementPower*100).toString(16).padStart(2,'0'),1+elementPower*.7);
    }
    if(enabled['Ash and smoke']){
      for(let i=0;i<20;i++){
        const f=wrap(t*.055+i/20,1),x=480+Math.sin(t*.16+i*1.7)*90+f*170,y=510-f*420,r=5+f*27;
        ctx.globalAlpha=(.1+elementPower*.2)*(1-f*.48);ctx.drawImage(smokeTextures()[i%3?0:1],x-r,y-r,r*2,r*2);
      }ctx.globalAlpha=1;
    }
    if(enabled['Lightning forks'])for(let bolt=0;bolt<3;bolt++){
      const phase=wrap(t*.17+bolt*.39,1),active=phase>.08&&phase<.31;
      if(!active)continue;
      const x=120+bolt*355+Math.sin(seed+bolt)*48,pts=[[x,0]];let xx=x,yy=0;
      for(let j=0;j<10;j++){xx+=(rnd(bolt*80+j+3500)-.5)*58;yy+=28+rnd(bolt*90+j+3540)*26;pts.push([xx,yy]);}
      ctx.globalAlpha=.4+elementPower*.6;line(pts,'#d9f7ff',2.6);line(pts,p[4]+'dd',1.1);
      const forks=pts.slice(2,8);for(let j=0;j<forks.length;j+=2){const [fx,fy]=forks[j];line([[fx,fy],[fx+Math.sin(seed+j)*28,fy+35],[fx+Math.sin(seed+j)*58,fy+55]],'#b8e9ff99',.9);}
      ctx.globalAlpha=1;
    }
    if(enabled['Tornado vortex']){
      const cx=480+Math.sin(t*.22)*125,turn=fieldClock*.5;
      for(let strand=0;strand<7;strand++){
        const pts=[];for(let j=0;j<=42;j++){const f=j/42,yy=30+f*475,r=(25+f*205)*(1-.26*Math.sin(turn+strand));
          const a=turn+strand*TAU/7+f*TAU*1.65;pts.push([cx+Math.cos(a)*r,yy]);}
        line(pts,p[5+strand%3]+Math.round((.35+elementPower*.5)*150).toString(16).padStart(2,'0'),1+elementPower);
      }
      const cloud=ctx.createRadialGradient(cx,60,6,cx,60,180);cloud.addColorStop(0,'#303847aa');cloud.addColorStop(1,'#30384700');ctx.fillStyle=cloud;ctx.fillRect(cx-180,0,360,170);
    }
    if(enabled['Hail sparks'])for(let i=0;i<38;i++){
      const x=wrap(rnd(i+3700)*1020+t*(42+rnd(i+3730)*40),1020)-30,y=wrap(rnd(i+3760)*600+t*(60+rnd(i+3790)*70),600)-30;
      oval(ctx,x,y,1.2+rnd(i+3820)*1.8,1.2+rnd(i+3850)*1.8,p[4]+weatherAlpha);
    }
    // A damaged craft uses a single geometric design and a bounded
    // particle budget. All lighting stays in the visual canvas.
    const wreckX=480,wreckY=430;
    if(enabled['Impact scar']){
      const pts=[];for(let i=0;i<42;i++){const a=i*TAU/42,r=.78+rnd(i+1200)*.28;pts.push([wreckX+Math.cos(a)*236*r,wreckY+20+Math.sin(a)*40*r]);}
      const scorch=ctx.createRadialGradient(wreckX,wreckY+18,4,wreckX,wreckY+18,205);
      scorch.addColorStop(0,'#15151ae0');scorch.addColorStop(.7,'#302522a0');scorch.addColorStop(1,'#50433b30');
      shape(ctx,pts,scorch,'#332b28aa');
      for(let i=0;i<17;i++){const x=250+rnd(i+1260)*450,y=wreckY+12+rnd(i+1280)*42;
        line([[x,y],[x+9,y+2],[x+18+rnd(i+1290)*14,y+3]],'#29221f99',1.4);}
    }
    if(enabled['Downed craft']){
      ctx.save();ctx.translate(wreckX,wreckY-18);ctx.rotate(-.13);
      const metal=ctx.createLinearGradient(0,-38,0,28);
      metal.addColorStop(0,'#a5b0b1');metal.addColorStop(.23,'#687579');metal.addColorStop(.46,'#38444b');metal.addColorStop(.52,'#77848a');metal.addColorStop(1,'#202a30');
      shape(ctx,[[-153,1],[-115,-14],[-72,-25],[18,-30],[79,-18],[113,-12],[139,4],[118,14],[47,23],[-79,20],[-132,12]],metal,'#20282c');
      const dome=ctx.createLinearGradient(-25,-48,20,-12);
      dome.addColorStop(0,'#b8d1d3');dome.addColorStop(.28,'#637b86');dome.addColorStop(1,'#293943');
      ctx.beginPath();ctx.moveTo(-65,-18);ctx.bezierCurveTo(-46,-55,3,-53,29,-23);ctx.lineTo(10,-19);ctx.lineTo(-15,-24);ctx.closePath();ctx.fillStyle=dome;ctx.fill();
      ctx.strokeStyle='#b0c5c4';ctx.lineWidth=1.4;ctx.stroke();
      shape(ctx,[[23,-28],[42,-32],[51,-18],[72,-22],[88,-9],[61,-13],[45,-6]],'#24282b','#9c7f6c');
      for(let i=0;i<10;i++){const x=-122+i*24;line([[x,-7],[x+9,-2],[x+14,7]],'#273237',1.2);}
      for(let i=0;i<8;i++){const x=-100+i*24;oval(ctx,x,10+Math.sin(i*.5)*3,5,2,i===5?'#ffb760':'#38464d');}
      line([[38,-18],[28,-10],[40,-3],[27,5],[35,13]],'#e99a55',2.2);
      line([[-142,2],[-74,5],[-12,3],[16,5]],'#b5c0be',1.2);
      if(comic)for(let i=0;i<15;i++)line([[-118+i*13,5],[-113+i*13,11]],'#17202799',.7);
      ctx.restore();
    }
    if(enabled['Ion smoke']){
      ctx.save();
      for(let i=0;i<34;i++){
        const f=wrap(t*.075+i/34,1),x=wreckX+36+f*95+Math.sin(f*8+i*.21)*f*22,y=wreckY-28-f*175;
        const r=5+f*26;
        ctx.globalAlpha=(1-f)*.28;ctx.drawImage(smokeTextures()[i%3?0:1],x-r,y-r,2*r,2*r);
      }ctx.restore();
    }
    if(enabled['Hull sparks'])for(let i=0;i<36;i++){
      const f=wrap(t*(.45+rnd(i+1340)*.5)+rnd(i+1380),1),a=rnd(i+1420)*TAU;
      const x=wreckX+33+Math.cos(a)*f*(12+rnd(i+1460)*38),y=wreckY-26+Math.sin(a)*f*24+f*f*20;
      line([[x,y],[x-Math.cos(a)*4*(1-f),y-Math.sin(a)*4*(1-f)]],i%3?'#ffb65b':'#d6f9ff',1.4);
    }
    if(enabled['Emergency beacon']){
      const x=wreckX-31,y=wreckY-48,f=(Math.sin(t*4)+1)/2;
      glow(x,y,8+f*12);oval(ctx,x,y,2.7,2.7,f>.3?'#ffe0a0':'#895436');
    }
    if(enabled['Abyssal tendrils'])for(let i=0;i<9;i++){
      const x=70+i*103;ctx.strokeStyle=p[3]+'cc';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,540);
      ctx.bezierCurveTo(x-32,460,x+45*Math.sin(t*.5+i),365,x+22*Math.cos(t+i),320+rnd(i+201)*80);ctx.stroke();
    }
    if(enabled['Bioluminescent shoal'])for(let i=0;i<45;i++){
      const x=wrap(rnd(i+220)*1100+t*(8+rnd(i+270)*8),1100)-70,y=100+rnd(i+320)*285+Math.sin(t+i*.3)*12;
      if(i%8===0)glow(x,y,18);
      shape(ctx,[[x-5,y],[x-9,y-4],[x-8,y+4],[x-4,y],[x+6,y-3],[x+9,y],[x+4,y+3]],p[4],ink);
    }
    if(enabled['Hydrothermal plume'])for(let i=0;i<3;i++){
      const x=180+i*300;for(let j=0;j<18;j++){const f=wrap(j/18+t*.09,1),xx=x+Math.sin(f*9+t+i)*f*36,yy=515-f*240;
        oval(ctx,xx,yy,3+f*18,3+f*11,p[3]+Math.round((1-f)*110).toString(16).padStart(2,'0'));}glow(x,510,24);
    }
    if(enabled['Clock echoes'])for(let i=0;i<3;i++){
      const x=180+i*300,y=160+i%2*65,r=27+i*5;ring(x,y,r,r,p[4]);
      for(let j=0;j<12;j++){const a=j*TAU/12;line([[x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8],[x+Math.cos(a)*r,y+Math.sin(a)*r]],p[4]);}
      line([[x+Math.cos(t*.5+i)*r*.7,y+Math.sin(t*.5+i)*r*.7],[x,y],[x+Math.cos(t*.13)*r*.5,y+Math.sin(t*.13)*r*.5]],p[4],2);
    }
    if(enabled['Temporal fractures'])for(let i=0;i<4;i++){
      const x=100+i*245,pts=[];for(let j=0;j<12;j++)pts.push([x+(rnd(i*20+j+400)-.5)*45+Math.sin(t+j)*5,j*48]);
      line(pts,p[4]+'99',4);line(pts,'#ffffff',1);
    }
    if(enabled['Residual silhouettes'])for(let i=0;i<5;i++){
      const x=90+i*185+Math.sin(t*.4+i)*14,y=420+rnd(i+460)*55;
      for(let j=0;j<4;j++){ctx.globalAlpha=.12+j*.12;oval(ctx,x-j*5,y-42,8,11,p[4]);
        shape(ctx,[[x-8-j*5,y-31],[x+8-j*5,y-31],[x+11-j*5,y],[x-10-j*5,y]],p[4],ink);}ctx.globalAlpha=1;
    }
    if(enabled['Spore bloom'])for(let i=0;i<16;i++){
      const x=rnd(i+510)*960,y=360+rnd(i+540)*150,r=8+rnd(i+570)*16;line([[x,y],[x+3,y-r]],p[3],2);
      glow(x,y-r,r*1.5);oval(ctx,x,y-r,r,r*.55,p[4],ink);
      for(let j=0;j<3;j++){const f=wrap(t*.12+j/3+rnd(i),1);oval(ctx,x+Math.sin(f*8+i)*r*f,y-r-f*65,1.5,1.5,p[4]);}
    }
    if(enabled['Mycelium web'])for(let i=0;i<36;i++){
      const x=rnd(i+600)*960,y=370+rnd(i+640)*160;
      for(let j=0;j<3;j++)line([[x,y],[x+Math.cos(i+j)*12,y-8],[x+Math.cos(i+j)*26,y-15]],p[4]+'88',1);
    }
    if(enabled['Cell division'])for(let i=0;i<10;i++){
      const x=rnd(i+680)*960,y=70+rnd(i+700)*300,r=9+rnd(i+720)*14,f=(Math.sin(t*.8+i)+1)/2;
      for(const d of [-1,1]){oval(ctx,x+d*r*f,y,r*(1-f*.3),r,p[3]+'88',p[4]);oval(ctx,x+d*r*f,y,r*.3,r*.3,p[4]);}
    }
    if(enabled['Plasma curtains'])for(let i=0;i<30;i++){
      const x=i*34,pts=[];for(let j=0;j<10;j++)pts.push([x+Math.sin(t*.4+j*.5+i*.2)*16,20+j*18]);
      line(pts,p[4]+'66',2);
    }
    if(enabled['Ball lightning'])for(let i=0;i<4;i++){
      const x=wrap(rnd(i+750)*960+t*(12+i*2),960),y=80+i*65+Math.sin(t+i)*20;
      glow(x,y,35);oval(ctx,x,y,5,5,'#ffffff');ring(x,y,11+Math.sin(t*3+i)*3,9,p[4]);
    }
    if(enabled['Plasma orbs'])for(let i=0;i<7;i++){
      const a=t*(.18+i*.013)+i*TAU/7,x=480+Math.cos(a)*((125+i*11)+Math.sin(t*.4+i)*18),y=260+Math.sin(a*.83)*((70+i*5)+Math.cos(t*.31+i)*13),r=8+(Math.sin(t*1.7+i)+1)*5;
      const halo=ctx.createRadialGradient(x,y,1,x,y,r*4);halo.addColorStop(0,p[4]+'dd');halo.addColorStop(.22,p[5]+'88');halo.addColorStop(1,p[5]+'00');ctx.fillStyle=halo;ctx.fillRect(x-r*4,y-r*4,r*8,r*8);
      ring(x,y,r*1.7,r*.72,p[4]+'bb');oval(ctx,x,y,r,r,p[0],p[4]);oval(ctx,x-r*.25,y-r*.25,r*.36,r*.36,'#f4ffff');
      line([[x-r*2,y],[x-r*.8,y+Math.sin(t+i)*r],[x,y],[x+r*1.8,y-r*.4]],p[4]+'cc',.8);
    }
    if(enabled['Arc lattice'])for(let i=0;i<9;i++){
      const x=90+i*98,y=75+Math.sin(t*.42+i*.7)*45,phase=t*1.3+i;
      const points=[[x,y]];for(let j=1;j<=9;j++)points.push([x+j*7+Math.sin(phase+j*1.8)*14,y+j*39]);
      ctx.globalAlpha=.34+elementPower*.52;line(points,i%2?p[4]+'dd':'#dffaffcc',.8+elementPower*.7);glow(x,y,8+elementPower*11);ctx.globalAlpha=1;
    }
    if(enabled['Orbital plasma swarm'])for(let i=0;i<24;i++){
      const a=t*(.08+rnd(i+7300)*.12)+i*TAU/24,r=95+rnd(i+7330)*210,x=480+Math.cos(a)*r,y=260+Math.sin(a*.81)*r*.53,phase=wrap(t*.12+i/24,1);
      line([[x-Math.cos(a)*18,y-Math.sin(a)*10],[x,y]],p[5+i%3]+Math.round((.16+phase*.32)*220).toString(16).padStart(2,'0'),1.1);
      if(i%3===0){glow(x,y,6+phase*8);oval(ctx,x,y,2+phase,2+phase,p[4]);}
    }
    if(enabled['Liquid-light eclipse']){
      const x=480+Math.sin(t*.17)*150,y=205+Math.cos(t*.21)*38,r=72+Math.sin(t*.7)*8;
      const orb=ctx.createRadialGradient(x-r*.4,y-r*.45,1,x,y,r*1.5);orb.addColorStop(0,'#f0e5ffdd');orb.addColorStop(.22,p[4]+'bb');orb.addColorStop(.65,p[5]+'77');orb.addColorStop(1,p[5]+'00');ctx.fillStyle=orb;ctx.fillRect(x-r*2,y-r*2,r*4,r*4);
      for(let j=0;j<6;j++){ctx.beginPath();ctx.ellipse(x,y,r*(1.1+j*.12),r*(.24+j*.055),-.18+t*.04,0,TAU);ctx.strokeStyle=p[4]+Math.round(90-j*9).toString(16).padStart(2,'0');ctx.lineWidth=1.4;ctx.stroke();}
    }
    if(enabled['Gravity rain'])for(let i=0;i<65;i++){
      const x=rnd(i+780)*960,y=wrap(rnd(i+850)*540-t*(30+rnd(i+920)*45),540);
      line([[x,y],[x+3,y-11]],p[4]+'88',1);
    }
    if(enabled['Radar sweep']){
      const x=480,y=390,a=t*.45;for(let r=30;r<=150;r+=30)ring(x,y,r,r*.38,p[4]+'66');
      line([[x,y],[x+Math.cos(a)*150,y+Math.sin(a)*57]],p[4],3);
    }
    if(enabled['Walking relay'])for(let i=0;i<3;i++){
      const x=180+i*300+Math.sin(t*.3+i)*15,y=420+i%2*35;
      shape(ctx,[[x-16,y-30],[x-10,y-45],[x+12,y-45],[x+18,y-29]],p[3],ink);
      for(const d of [-1,1])line([[x+d*8,y-30],[x+d*20,y-16],[x+d*15+Math.sin(t+i)*4,y]],p[4],3);
      oval(ctx,x,y-37,4,3,p[4]);
    }
    if(enabled['Piston drive']||enabled['Crankshaft cathedral']||enabled['Autonomous assembly rig']){
      const count=enabled['Crankshaft cathedral']?5:3;
      for(let i=0;i<count;i++){
        const x=150+i*(660/Math.max(1,count-1)),top=160+(i%2)*18,travel=30+Math.sin(t*2.2+i*.8)*24,crankY=top+210;
        const casing=ctx.createLinearGradient(x-28,0,x+28,0);casing.addColorStop(0,'#131a20');casing.addColorStop(.22,'#647177');casing.addColorStop(.45,'#202a30');casing.addColorStop(.78,'#859096');casing.addColorStop(1,'#11181e');
        ctx.fillStyle=casing;ctx.fillRect(x-30,top,60,215);ctx.strokeStyle=p[4]+'88';ctx.lineWidth=1.4;ctx.strokeRect(x-30,top,60,215);
        ctx.fillStyle='#0b1015';ctx.fillRect(x-20,top+12,40,176);
        const pistonY=top+24+travel,piston=ctx.createLinearGradient(x,pistonY,x,pistonY+38);piston.addColorStop(0,'#c4c9c5');piston.addColorStop(.48,'#657176');piston.addColorStop(1,'#252e33');
        ctx.fillStyle=piston;ctx.fillRect(x-18,pistonY,36,32);ctx.strokeStyle='#d1d6d0';ctx.strokeRect(x-18,pistonY,36,32);
        line([[x,pistonY+32],[x+Math.sin(t*2.2+i)*45,crankY]],p[4],5);
        const crankX=x+Math.sin(t*2.2+i)*45;ctx.beginPath();ctx.arc(crankX,crankY,27,0,TAU);ctx.strokeStyle='#849196';ctx.lineWidth=8;ctx.stroke();ring(crankX,crankY,8,8,p[4]);
        line([[x-24,top+8],[x+24,top+8]],'#d2d8d788',1);oval(ctx,x,top+2,5,3,p[4]);
        for(let bolt=0;bolt<4;bolt++)oval(ctx,x-22+(bolt%2)*44,top+42+Math.floor(bolt/2)*132,2.5,2.5,'#c5c8b8');
      }
    }
    if(enabled['Self-assembling tower']||enabled['Town assembly']||enabled['Autonomous crane']){
      const n=enabled['Town assembly']?9:5;
      for(let i=0;i<n;i++){
        const x=85+i*(790/Math.max(1,n-1)),phase=wrap(t*.085+i*.14,1),height=42+((i*37)%115),build=enabled['Town assembly']?Math.max(0,Math.min(1,(phase*1.25-(i%n)*.07))):.45+.35*Math.sin(t*.22+i);
        const built=height*build,y=478-built;
        ctx.fillStyle='#121b20';ctx.fillRect(x-18,y,36,built);ctx.strokeStyle=p[4]+'88';ctx.strokeRect(x-18,y,36,built);
        for(let row=0;row<Math.floor(built/15);row++)for(let col=0;col<2;col++){
          const lit=(row+col+i)%3===0;ctx.fillStyle=lit?p[4]+'bb':'#8d989722';ctx.fillRect(x-13+col*15,y+7+row*15,7,6);
        }
        if(build<.92){const blockY=480-(height*build);ctx.fillStyle=p[5]+'bb';ctx.fillRect(x-18,blockY-10,36,8);line([[x,blockY-30],[x,blockY-12]],p[4]+'99',1);}
      }
      if(enabled['Autonomous crane']){
        const swing=Math.sin(t*.34)*120,craneX=480+swing;
        line([[craneX-160,92],[craneX+150,92],[craneX+150,124],[craneX-160,124],[craneX-160,92]],'#aeb6b388',4);
        line([[craneX,124],[craneX,380+Math.sin(t*.55)*45]],p[4]+'bb',1.4);
        shape(ctx,[[craneX-21,382],[craneX+21,382],[craneX+14,404],[craneX-14,404]],'#283239',p[4]+'aa');
      }
    }
    if(enabled['Turning archive']){
      const x=480,y=345;
      for(let i=0;i<11;i++){
        const turn=t*.45+i*.11,wide=125+Math.sin(turn)*72,yy=y+i*5;
        ctx.save();ctx.translate(x,yy);ctx.rotate(Math.sin(turn)*.22);
        shape(ctx,[[-wide,0],[0,-3],[wide,Math.sin(turn)*4],[wide*.86,34],[0,27],[-wide*.91,32]],i%2?'#24252a':'#443c31',p[4]+'66');
        line([[-wide*.75,7],[wide*.62,14]],p[4]+'66',.8);ctx.restore();
      }
    }
    function driverVehicle(x,y,s,kind,phase){
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);
      const hull=ctx.createLinearGradient(0,-40,0,25);hull.addColorStop(0,'#78878a');hull.addColorStop(.3,'#29353a');hull.addColorStop(.75,'#11181d');hull.addColorStop(1,'#59656a');
      shape(ctx,[[-62,4],[-48,-17],[20,-20],[47,-12],[62,3],[52,20],[-52,20]],hull,'#a1aaa5');
      shape(ctx,[[-30,-17],[-20,-37],[20,-37],[36,-17]],'#0c1419',p[4]+'bb');
      for(const wx of [-38,38]){ctx.beginPath();ctx.arc(wx,20,11,0,TAU);ctx.fillStyle='#090d11';ctx.fill();ctx.strokeStyle='#818d8d';ctx.lineWidth=2;ctx.stroke();ring(wx,20,5,5,p[4]+'99');}
      if(kind==='skeleton'){
        oval(ctx,1,-43,10,12,'#c4c0ad','#13191d');oval(ctx,-3,-44,2,3,'#090b0d');oval(ctx,5,-44,2,3,'#090b0d');line([[-6,-36],[8,-36]],'#302e29',1.2);
        line([[0,-31],[0,-14],[-12,-6],[0,-14],[12,-7]],'#c5c0ae',2);
        for(let rib=0;rib<4;rib++)line([[-8,-28+rib*3],[8,-28+rib*3]],'#c5c0ae',1.2);
        line([[0,-21],[-17,-12],[-29,-14]],'#c5c0ae',2);line([[0,-21],[17,-12],[28,-15]],'#c5c0ae',2);
        line([[-3,-14],[-11,-4],[-20,0]],'#c5c0ae',2);line([[3,-14],[10,-4],[18,0]],'#c5c0ae',2);
      }else if(kind==='alien'){
        ctx.beginPath();ctx.ellipse(0,-43,12,17,0,0,TAU);ctx.fillStyle='#243934';ctx.fill();ctx.strokeStyle=p[4]+'bb';ctx.lineWidth=1.5;ctx.stroke();
        oval(ctx,-6,-45,3,5,p[4]);oval(ctx,6,-45,3,5,p[4]);line([[0,-27],[0,-12],[-11,-5],[0,-12],[11,-5]],'#708987',2);
        line([[0,-23],[-16,-17],[-28,-14]],'#708987',2);line([[0,-23],[16,-17],[28,-15]],'#708987',2);
      }else{
        oval(ctx,0,-41,15,12,'#293431',p[4]+'99');oval(ctx,-11,-49,4,8,'#202b29',p[4]+'88');oval(ctx,11,-49,4,8,'#202b29',p[4]+'88');oval(ctx,0,-38,4,2,'#b4a27b');line([[0,-29],[0,-12],[-10,-4]],'#68736e',2);line([[0,-18],[17,-12],[26,-14]],'#68736e',2);
      }
      // Every driver reaches toward a steering ring so the impossible activity reads at thumbnail size.
      ctx.beginPath();ctx.arc(29,-11,7,0,TAU);ctx.strokeStyle=p[4];ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
    }
    if(enabled['Skeletons driving']||enabled['Animals at the wheel']||enabled['Alien taxi convoy']||enabled['Mythic night freight']){
      const types=[];if(enabled['Skeletons driving'])types.push('skeleton');if(enabled['Animals at the wheel'])types.push('animal');if(enabled['Alien taxi convoy'])types.push('alien');if(enabled['Mythic night freight'])types.push('animal','alien');
      types.forEach((kind,i)=>{const x=((t*(19+i*7)+i*285+seed)%1180+1180)%1180-110,y=424+(i%2)*48+Math.sin(t*.7+i)*9;
        if(i%2===0){ctx.globalAlpha=.25;line([[x-115,y+26],[x+125,y+26]],p[4],1);ctx.globalAlpha=1;}
        driverVehicle(x,y,.76,kind,t+i);
        if(i%2===1){const lamp=6+Math.sin(t*3+i)*2;glow(x-49,y+4,lamp*2);oval(ctx,x-49,y+4,lamp*.45,lamp*.4,p[4]);}
      });
    }
    if(enabled['Burning circuitry'])for(let i=0;i<22;i++){
      const x=rnd(i+960)*960,y=350+rnd(i+990)*180;
      line([[x,y],[x+12,y],[x+20,y-8],[x+32,y-8]],p[4]+'aa',2);glow(x,y,4+Math.abs(Math.sin(t+i))*5);
    }
    if(enabled['Mirror aperture'])for(let j=0;j<6;j++){
      const r=28+j*9;ring(480,240,r,r*.7,p[4]+(j%2?'66':'cc'));
    }
    if(enabled['Prism fan'])for(let i=0;i<7;i++){
      const a=-.8+i*.13+Math.sin(t*.3)*.06;
      shape(ctx,[[170,360],[170+Math.cos(a)*650,360+Math.sin(a)*650],[170+Math.cos(a+.04)*650,360+Math.sin(a+.04)*650]],p[5+i%3]+'55',p[4]+'44');
    }
    if(enabled['Interference rings'])for(let i=0;i<12;i++){
      const r=12+wrap(i*15+t*8,180);ring(320,240,r,r*.8,p[4]+'88');ring(600,260,r,r*.8,p[3]+'88');
    }
    // Layered, animated curves use bounded geometry and the scene palette.
    if(enabled['Spectral ribbons']||enabled['Ink currents']){
      const inkMode=enabled['Ink currents'];
      for(let band=0;band<12;band++){
        ctx.beginPath();
        for(let j=0;j<=90;j++){
          const u=j/90,x=u*1080-60;
          const y=270+(band-5.5)*9+Math.sin(u*8+t*.42+band*.16)*(45+band*3)
            +Math.sin(u*19-t*.3+band*.28)*(inkMode?23:9);
          j?ctx.lineTo(x,y):ctx.moveTo(x,y);
        }
        ctx.strokeStyle=p[5+band%3]+(inkMode?'55':'aa');ctx.lineWidth=inkMode?2+band*.35:1.6;ctx.stroke();
      }
    }
    if(enabled['Glass torus']){
      const project=(u,v)=>{
        const r=85+30*Math.cos(v),x=r*Math.cos(u),y=r*Math.sin(u),z=30*Math.sin(v);
        const a=t*.18+.65,yy=y*Math.cos(a)-z*Math.sin(a),zz=y*Math.sin(a)+z*Math.cos(a),k=320/(320+zz);
        return [480+x*k,265+yy*k];
      };
      for(let v=0;v<14;v++){
        const pts=[];for(let j=0;j<=80;j++)pts.push(project(j*TAU/80,v*TAU/14));
        line(pts,p[5+v%3]+(v%3?'77':'dd'),1.5);
      }
    }
    if(enabled['Contour field']||enabled['Chromatic caustics']){
      for(let i=0;i<24;i++){
        const pts=[];
        for(let j=0;j<=100;j++){
          const x=j*10-20,y=100+i*15+Math.sin(x*.012+t*.35+i*.11)*28+
            Math.cos(x*.021-t*.23+i*.18)*18;
          pts.push([x,y]);
        }
        line(pts,p[5+i%3]+(enabled['Chromatic caustics']?'88':'55'),i%4===0?2:1);
      }
    }
    if(enabled['Folded lattice']){
      for(let i=0;i<18;i++){
        const pts=[];for(let j=0;j<26;j++){
          const x=125+j*28,y=135+i*15+Math.sin(j*.29+i*.18+t*.35)*45;
          pts.push([x,y]);
        }line(pts,p[4]+'77',1);
      }
    }
    if(enabled['Kinetic moiré']){
      for(let i=0;i<22;i++){
        const r=12+i*8;
        ring(430+Math.sin(t*.25)*25,260,r,r*.72,p[5]+'77');
        ring(530,260+Math.cos(t*.3)*12,r,r*.72,p[6]+'66');
      }
    }
    if(enabled['Cellular glass']){
      for(let i=0;i<28;i++){
        const x=rnd(i+1800)*960,y=rnd(i+1840)*540,r=10+rnd(i+1880)*22;
        const pts=[];for(let j=0;j<=6;j++){const a=j*TAU/6+t*.08;
          pts.push([x+Math.cos(a)*r,y+Math.sin(a)*r*.72]);}
        line(pts,p[5+i%3]+'aa',1.5);
      }
    }
    // A small set of reusable silhouettes gives the new biodiversity library
    // an unmistakable subject without loading image assets or adding a 3D cost.
    // Positions are seeded, so each element keeps its identity while animating.
    const bioColor=i=>p[5+(i%3)],bioNames=Object.values(groups).flat();
    const aquatic=name=>/whale|manta|shark|turtle|seahorse|octopus|nautilus|fish|angler|coral|kelp|plankton|serpent|nāga|taniwha|selkie|lake serpent|apep|ape?p|water horse/i.test(name);
    const plant=name=>/canopy|mangrove|fern|lotus|orchid|mushroom|mycelium|bloom|pollen|root|coral|kelp|reef|seedship/i.test(name);
    const bird=name=>/heron|eagle|owl|bat|butterfly|thunderbird|bennu|fenghuang|garuda|simurgh|phoenix|pegasus/i.test(name);
    let bioDrawn=0;
    for(let n=0;n<bioNames.length&&bioDrawn<18;n++){
      const name=bioNames[n];if(!enabled[name])continue;
      bioDrawn++;
      const key=n+2400,x=45+rnd(key)*870,y=80+rnd(key+30)*370,sz=.42+rnd(key+60)*.68,phase=t*.6+rnd(key+90)*TAU;
      const col=bioColor(n),ink=comic?'#101522':col+'bb';ctx.save();ctx.translate(x+Math.sin(phase)*8,y+Math.cos(phase*.7)*5);ctx.scale(sz,sz);
      if(plant(name)){
        const aquaticPlant=/kelp|mangrove|coral|reef|sea|water|nile|lotus|plankton/i.test(name);
        ctx.strokeStyle=col+'cc';ctx.fillStyle=col+'55';ctx.lineWidth=2;
        const stem=70+rnd(key+3)*66;ctx.beginPath();ctx.moveTo(0,35);
        ctx.bezierCurveTo(-15,10,Math.sin(phase)*15,-stem*.45,Math.sin(phase*.7)*20,-stem);ctx.stroke();
        for(let j=0;j<6;j++){
          const yy=20-j*stem/7,side=j%2?1:-1,lean=side*(10+8*Math.sin(phase+j));
          ctx.beginPath();ctx.ellipse(lean,yy,4,13,side*.62,0,TAU);ctx.fill();ctx.strokeStyle=col+'88';ctx.stroke();
          if(aquaticPlant&&j%2===0){ctx.globalAlpha=.45;ctx.beginPath();ctx.arc(lean+side*5,yy-10,2,0,TAU);ctx.fillStyle=p[4];ctx.fill();ctx.globalAlpha=1;}
        }
        if(/mushroom|fungal|mycelium/i.test(name)){ctx.beginPath();ctx.ellipse(0,-stem,24,10,0,Math.PI,TAU);ctx.fillStyle=col+'99';ctx.fill();ctx.stroke();}
      }else if(aquatic(name)){
        const large=/whale|turtle|manta|serpent|nāga|taniwha|nautilus/i.test(name),count=large?2:5;
        for(let j=0;j<count;j++){
          const dx=(j-(count-1)/2)*(large?72:35),dy=Math.sin(phase+j*1.7)*(large?12:18),scale=large?.58:.33;
          ctx.save();ctx.translate(dx,dy);ctx.scale(scale,scale);ctx.fillStyle=col+'99';ctx.strokeStyle=ink;ctx.lineWidth=2;
          if(/manta|ray/i.test(name)){
            ctx.beginPath();ctx.moveTo(-55,0);ctx.quadraticCurveTo(-25,-38,0,-16);ctx.quadraticCurveTo(25,-38,55,0);ctx.quadraticCurveTo(20,13,0,8);ctx.quadraticCurveTo(-20,13,-55,0);ctx.closePath();ctx.fill();ctx.stroke();
            ctx.beginPath();ctx.moveTo(0,5);ctx.lineTo(Math.sin(phase)*12,37);ctx.stroke();
          }else if(/whale/i.test(name)){
            ctx.beginPath();ctx.ellipse(0,0,53,23,0,0,TAU);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-46,0);ctx.lineTo(-66,-18);ctx.lineTo(-62,0);ctx.lineTo(-67,16);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(35,-4,2,0,TAU);ctx.fillStyle=p[0];ctx.fill();
          }else if(/jelly|plankton|shoal|fish|shark|angler/i.test(name)){
            ctx.beginPath();ctx.ellipse(0,0,27,12,0,0,TAU);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-23,0);ctx.lineTo(-39,-12);ctx.lineTo(-38,12);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(15,-2,2,0,TAU);ctx.fillStyle=p[0];ctx.fill();
            if(/jelly|angler/i.test(name)){for(let q=-2;q<=2;q++){ctx.beginPath();ctx.moveTo(q*7,9);ctx.quadraticCurveTo(q*10,26+Math.sin(phase+q)*5,q*8,38);ctx.stroke();}ctx.beginPath();ctx.arc(0,0,34,Math.PI,TAU);ctx.stroke();}
          }else{
            ctx.beginPath();ctx.ellipse(0,0,31,19,0,0,TAU);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-30,0);ctx.lineTo(-45,-14);ctx.lineTo(-44,14);ctx.closePath();ctx.fill();ctx.stroke();
            for(let q=0;q<5;q++){ctx.beginPath();ctx.moveTo(12+q*5,12);ctx.quadraticCurveTo(30+q*3,25+Math.sin(phase+q)*7,18+q*4,38);ctx.stroke();}
          }
          ctx.restore();
        }
      }else if(bird(name)){
        for(let j=0;j<3;j++){
          const dx=(j-1)*70,flap=Math.sin(phase+j)*16;
          ctx.strokeStyle=col+'cc';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(dx-24,flap);ctx.quadraticCurveTo(dx-5,-23-flap,dx+3,-3);ctx.quadraticCurveTo(dx+12,-24+flap,dx+27,-5);ctx.stroke();
          ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(dx+2,0,8,4,0,0,TAU);ctx.fill();
        }
      }else if(/alien|observer|crawler|surveyor|monolith|star manta/i.test(name)){
        ctx.strokeStyle=col+'bb';ctx.fillStyle=col+'66';ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(0,0,25,35,Math.sin(phase)*.1,0,TAU);ctx.fill();ctx.stroke();
        for(let j=0;j<8;j++){const a=j*TAU/8+phase*.15;ctx.beginPath();ctx.moveTo(Math.cos(a)*18,Math.sin(a)*26);ctx.quadraticCurveTo(Math.cos(a)*45,Math.sin(a)*44,Math.cos(a+Math.sin(phase)*.1)*58,Math.sin(a)*58);ctx.stroke();}
        ctx.fillStyle=p[4];ctx.beginPath();ctx.ellipse(-8,-5,4,7,0,0,TAU);ctx.ellipse(8,-5,4,7,0,0,TAU);ctx.fill();
      }else{
        // Mythic and cryptid figures use an emblem silhouette: a body, paired
        // wings/horns, and a moving constellation trail. It avoids false claims
        // of museum-grade reconstruction while making the motif readable.
        ctx.strokeStyle=col+'bb';ctx.fillStyle=col+'66';ctx.lineWidth=2.2;
        const serpent=/coil|hydra|dragon|serpent|apep|nāga|taniwha|j.rmungandr|quetzalcoatl/i.test(name);
        const many=/hydra|chimera|many-limbed/i.test(name);
        const flap=Math.sin(phase)*16;
        if(serpent){const pts=[];for(let j=0;j<=44;j++){const u=j/44,a=u*TAU*1.65+phase*.18,r=12+u*64;pts.push([Math.cos(a)*r,Math.sin(a)*r*.58]);}line(pts,col+'dd',4);ctx.beginPath();ctx.arc(pts.at(-1)[0],pts.at(-1)[1],7,0,TAU);ctx.fillStyle=p[4];ctx.fill();}
        else{
          ctx.beginPath();ctx.ellipse(0,4,26,14,0,0,TAU);ctx.fill();ctx.stroke();ctx.beginPath();ctx.ellipse(26,-2,12,10,0,0,TAU);ctx.fill();ctx.stroke();
          for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(-8,0);ctx.quadraticCurveTo(-42,-44+side*flap,side*51,-30+flap);ctx.quadraticCurveTo(side*26,-5,-7,4);ctx.closePath();ctx.fill();ctx.stroke();
            ctx.beginPath();ctx.moveTo(30,-9);ctx.lineTo(38,-24+Math.sin(phase)*4);ctx.lineTo(43,-10);ctx.stroke();}
          if(many)for(let j=0;j<4;j++){ctx.beginPath();ctx.moveTo(4+j*5,12);ctx.quadraticCurveTo(22+j*4,38,8+j*8,50);ctx.stroke();}
        }
        ctx.globalAlpha=.6;for(let j=0;j<5;j++){const q=phase+j*1.17;ctx.fillStyle=p[4];ctx.beginPath();ctx.arc(Math.cos(q)*(52+j*7),Math.sin(q)*34,1.8,0,TAU);ctx.fill();}ctx.globalAlpha=1;
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function mount(root,apply){
    if(!root)return;
    const box=document.createElement('details');box.className='anomaly-controls';box.open=true;
    const summary=document.createElement('summary');summary.textContent='FIELD PHENOMENA / ART & SIGNALS';box.append(summary);root.append(box);
    const select=document.createElement('select');for(const name of ['CINEMATIC','PULP COMIC']){const o=document.createElement('option');o.textContent=name;select.append(o);}select.onchange=()=>{style=select.value;save();apply();};const label=document.createElement('label');label.textContent='ART DIRECTION ';label.append(select);box.append(label);
    const rate=document.createElement('input');rate.type='range';rate.min='.1';rate.max='2';rate.step='.1';rate.value='1';rate.oninput=()=>{speed=Number(rate.value);save();apply();};const rl=document.createElement('label');rl.textContent='FIELD MOTION ';rl.append(rate);box.append(rl);
    const control=(name,get,set,min=0,max=1,step=.01)=>{const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step;input.value=String(get());input.oninput=()=>{set(Number(input.value));save();apply();};const label=document.createElement('label');label.textContent=name+' ';label.append(input);box.append(label);return input;};
    const laserPowerInput=control('LASER POWER',()=>laserPower,v=>laserPower=v),laserRateInput=control('LASER SCAN RATE',()=>laserRate,v=>laserRate=v),laserCountInput=control('LASER BEAM COUNT',()=>laserCount,v=>laserCount=v),elementPowerInput=control('ELEMENT ENERGY',()=>elementPower,v=>elementPower=v);
    for(const [name,items] of Object.entries(groups)){
      const field=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=name;field.append(legend);
      for(const item of items){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=enabled[item];i.onchange=()=>{enabled[item]=i.checked;save();apply();};l.append(i,document.createTextNode(item));field.append(l);}box.append(field);
    }
    sync=()=>{select.value=style;rate.value=String(speed);laserPowerInput.value=String(laserPower);laserRateInput.value=String(laserRate);laserCountInput.value=String(laserCount);elementPowerInput.value=String(elementPower);
      box.querySelectorAll('input[type=checkbox]').forEach((el,i)=>el.checked=enabled[Object.values(groups).flat()[i]]);};
    const themeLabel=document.createElement('label');themeLabel.textContent='PHENOMENA THEME ';
    const theme=document.createElement('select');const custom=document.createElement('option');custom.textContent='Choose a scene';custom.value='';theme.append(custom);
    for(const name of Object.keys(themes)){const o=document.createElement('option');o.value=name;o.textContent=name;theme.append(o);}
    theme.onchange=()=>{const list=themes[theme.value];if(!list)return;
      for(const k of Object.keys(enabled))enabled[k]=list.includes(k);sync();save();apply();};
    themeLabel.append(theme);box.prepend(themeLabel);sync();
    const preset=document.createElement('button');preset.type='button';preset.textContent='CRASH SITE SCENE';preset.onclick=()=>{for(const k of Object.keys(enabled))enabled[k]=themes['Crash site'].includes(k);style='PULP COMIC';save();select.value=style;box.querySelectorAll('input[type=checkbox]').forEach((el,i)=>el.checked=enabled[Object.values(groups).flat()[i]]);apply();};box.append(preset);
  }
  function randomArt(){
    const art=Object.values(groups).flat();
    for(const k of Object.keys(enabled))enabled[k]=false;
    const shuffled=art.slice().sort(()=>Math.random()-.5);
    for(const k of shuffled.slice(0,1+Math.floor(Math.random()*3)))enabled[k]=true;
    style=Math.random()<.5?'CINEMATIC':'PULP COMIC';
    speed=.1+Math.random()*1.9;
    laserPower=Math.random();laserRate=Math.random();laserCount=Math.random();elementPower=Math.random();
    save();sync();
  }
  window.aftertimeAnomalies={draw,mount,snapshot,restore,themes,randomArt,groups};
})();
