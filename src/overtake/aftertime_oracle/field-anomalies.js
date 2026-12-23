/* Original animated illustrations for the recovered-field world generator. */
(() => {
  'use strict';
  const groups={
    'SKY ANOMALIES':['Flying saucers','UFO formation','Comets','Shooting stars','Mothership','Atmospheric rifts'],
    'FLIGHT & WRECKAGE':['Shuttle launches','Re-entry craft','Survey probes','Crash debris'],
    'FIELD SIGNALS':['Crop geometry','Beacon pulses','Orbital debris','Sky jellyfish']
  };
  const enabled=Object.fromEntries(Object.values(groups).flat().map(n=>[n,false]));
  let style='CINEMATIC',speed=1;
  const TAU=Math.PI*2;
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
    ctx.restore();
  }
  function mount(root,apply){
    if(!root)return;
    const box=document.createElement('details');box.className='anomaly-controls';box.open=true;
    const summary=document.createElement('summary');summary.textContent='XENO SIGNALS / SKY & WRECKAGE';box.append(summary);root.append(box);
    const select=document.createElement('select');for(const name of ['CINEMATIC','PULP COMIC']){const o=document.createElement('option');o.textContent=name;select.append(o);}select.onchange=()=>{style=select.value;apply();};const label=document.createElement('label');label.textContent='ART DIRECTION ';label.append(select);box.append(label);
    const rate=document.createElement('input');rate.type='range';rate.min='.1';rate.max='2';rate.step='.1';rate.value='1';rate.oninput=()=>{speed=Number(rate.value);apply();};const rl=document.createElement('label');rl.textContent='FLIGHT SPEED ';rl.append(rate);box.append(rl);
    for(const [name,items] of Object.entries(groups)){
      const field=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=name;field.append(legend);
      for(const item of items){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=enabled[item];i.onchange=()=>{enabled[item]=i.checked;apply();};l.append(i,document.createTextNode(item));field.append(l);}box.append(field);
    }
    const preset=document.createElement('button');preset.type='button';preset.textContent='CRASH SITE SCENE';preset.onclick=()=>{for(const k of Object.keys(enabled))enabled[k]=['Flying saucers','Comets','Crash debris','Beacon pulses','Atmospheric rifts'].includes(k);style='PULP COMIC';select.value=style;box.querySelectorAll('input[type=checkbox]').forEach((el,i)=>el.checked=enabled[Object.values(groups).flat()[i]]);apply();};box.append(preset);
  }
  window.aftertimeAnomalies={draw,mount};
})();
