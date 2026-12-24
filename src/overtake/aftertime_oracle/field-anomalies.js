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
    'MACHINE RELICS':['Radar sweep','Walking relay','Burning circuitry'],
    'OPTICAL PHENOMENA':['Mirror aperture','Prism fan','Interference rings'],
    'ABSTRACT ART':['Spectral ribbons','Glass torus','Ink currents','Contour field','Folded lattice','Chromatic caustics','Kinetic moiré','Cellular glass']
  };
  const enabled=Object.fromEntries(Object.values(groups).flat().map(n=>[n,false]));
  const themes={
    'Crash site':['Downed craft','Impact scar','Ion smoke','Hull sparks','Emergency beacon','Crash debris'],
    'Deep ocean':['Abyssal tendrils','Bioluminescent shoal','Hydrothermal plume'],
    'Time rupture':['Clock echoes','Temporal fractures','Residual silhouettes'],
    'Living signal':['Spore bloom','Mycelium web','Cell division'],
    'Storm encounter':['Plasma curtains','Ball lightning','Gravity rain'],
    'Machine burial':['Radar sweep','Walking relay','Burning circuitry','Crash debris'],
    'Optical laboratory':['Mirror aperture','Prism fan','Interference rings'],
    'Orbital encounter':['Mothership','UFO formation','Orbital debris','Survey probes'],
    'Spectral gallery':['Spectral ribbons','Chromatic caustics'],
    'Impossible geometry':['Glass torus','Folded lattice'],
    'Liquid pigment':['Ink currents','Contour field'],
    'Kinetic optics':['Kinetic moiré','Cellular glass']
  };
  let style='CINEMATIC',speed=1;
  function snapshot(){return {enabled:{...enabled},style,speed};}
  function restore(data){
    if(!data||typeof data!=='object')return;
    for(const k of Object.keys(enabled))if(typeof data.enabled?.[k]==='boolean')enabled[k]=data.enabled[k];
    if(['CINEMATIC','PULP COMIC'].includes(data.style))style=data.style;
    if(Number.isFinite(data.speed))speed=Math.max(.1,Math.min(2,data.speed));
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
    ctx.restore();
  }
  function mount(root,apply){
    if(!root)return;
    const box=document.createElement('details');box.className='anomaly-controls';box.open=true;
    const summary=document.createElement('summary');summary.textContent='FIELD PHENOMENA / ART & SIGNALS';box.append(summary);root.append(box);
    const select=document.createElement('select');for(const name of ['CINEMATIC','PULP COMIC']){const o=document.createElement('option');o.textContent=name;select.append(o);}select.onchange=()=>{style=select.value;save();apply();};const label=document.createElement('label');label.textContent='ART DIRECTION ';label.append(select);box.append(label);
    const rate=document.createElement('input');rate.type='range';rate.min='.1';rate.max='2';rate.step='.1';rate.value='1';rate.oninput=()=>{speed=Number(rate.value);save();apply();};const rl=document.createElement('label');rl.textContent='FLIGHT SPEED ';rl.append(rate);box.append(rl);
    for(const [name,items] of Object.entries(groups)){
      const field=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=name;field.append(legend);
      for(const item of items){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=enabled[item];i.onchange=()=>{enabled[item]=i.checked;save();apply();};l.append(i,document.createTextNode(item));field.append(l);}box.append(field);
    }
    sync=()=>{select.value=style;rate.value=String(speed);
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
    const art=groups['ABSTRACT ART'];
    for(const k of Object.keys(enabled))enabled[k]=false;
    const shuffled=art.slice().sort(()=>Math.random()-.5);
    for(const k of shuffled.slice(0,1+Math.floor(Math.random()*3)))enabled[k]=true;
    save();sync();
  }
  window.aftertimeAnomalies={draw,mount,snapshot,restore,themes,randomArt};
})();
