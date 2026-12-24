(() => {
  'use strict';
  const atlas=window.aftertimeAtlas;
  const biomes=Object.fromEntries(atlas.biomes.map(b=>[b.id,b.palette]));
  const styles=atlas.engines.flatMap(g=>g[1]);
  const elements=['mountains','city','aliens','vegetation','water','clouds','rings','particles','structures','roads','crystals','portals','fauna','vehicles','satellites','glyphs'];
  const artStyles=['Natural pigment','Pulp ink','Cinematic matte','Thermal plate','Copper engraving','Blueprint','Watercolor wash','Silver gelatin','Retro print','Infrared survey','Graphite study','Holographic foil',...(window.aftertimeCinematic?.movements||[])];
  const config={quality:'standard',accentSpread:.75,art:'Natural pigment',biome:'xenobiome',style:'PIGMENT',weather:'Ground Mist',weather2:'Clear sky',density:.55,strength:.6,wind:.5,keep:false,
    elements:Object.fromEntries(elements.map((n,i)=>[n,[0,2,3,5,6,7].includes(i)]))};
  let refreshWorld=()=>{},syncControls=()=>{};
  function snapshot(){return JSON.parse(JSON.stringify(config));}
  function restore(data){
    if(!data||typeof data!=='object')return;
    const allowed={quality:['standard','high','ultra'],biome:atlas.biomes.map(x=>x.id),style:styles,art:artStyles,
      weather:window.aftertimeWeather.presets.map(x=>x.name),weather2:window.aftertimeWeather.presets.map(x=>x.name)};
    for(const [k,choices] of Object.entries(allowed))if(choices.includes(data[k]))config[k]=data[k];
    for(const k of ['density','strength','wind','accentSpread'])if(Number.isFinite(data[k]))config[k]=Math.max(0,Math.min(1,data[k]));
    if(typeof data.keep==='boolean')config.keep=data.keep;
    for(const k of elements)if(typeof data.elements?.[k]==='boolean')config.elements[k]=data.elements[k];
    syncControls();
  }
  const bases=new Map(),animated=new Map();
  function rng(seed){let s=(Number(seed)||1)>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
  function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function polygon(c,points,fill){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();}
  function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);c.fill();}
  function blendAccent(a,b,t){return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*t+parseInt(b.slice(i,i+2),16)*(1-t)).toString(16).padStart(2,'0')).join('');}
  function make(seed){
    const w=960,h=540,out=canvas(w*2,h*2),c=out.getContext('2d'),r=rng((Number(seed)||1)^atlas.hash(config.biome)),p=biomes[config.biome].map((v,i)=>i<5?v:blendAccent(v,biomes[config.biome][2],config.accentSpread)),e=config.elements,d=.25+config.density*1.5;
    if(window.aftertimeCinematic?.state.enabled){
      const base=window.aftertimeCinematic.render(p,Number(seed)||1,atlas.biomes.find(b=>b.id===config.biome)?.family,config.quality);
      if(styles.indexOf(config.style)>=8)return base;
      return stylize(base,config.style,r);
    }
    c.scale(2,2);
    const detail=rng((Number(seed)||1)^0x7c1b5);
    // Blend accent colors toward the local midtone as spread is reduced.
    const blend=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
    const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,p[0]);sky.addColorStop(.34,p[6]);sky.addColorStop(.65,p[1]);sky.addColorStop(1,p[2]);c.fillStyle=sky;c.fillRect(0,0,w,h);
    if(['Orbit','Alien','Cavern','Microscopic'].includes(atlas.biomes.find(b=>b.id===config.biome)?.family))for(let i=0;i<220*d;i++)ellipse(c,r()*w,r()*h*.64,.4+r()*1.4,.4+r()*1.4,'rgba(235,225,255,.6)');
    const sx=w*(.16+r()*.68),sy=h*(.13+r()*.2),sr=h*(.045+r()*.06);
    const glow=c.createRadialGradient(sx,sy,sr*.4,sx,sy,sr*3);glow.addColorStop(0,p[7]+'aa');glow.addColorStop(1,p[7]+'00');c.fillStyle=glow;c.fillRect(sx-sr*3,sy-sr*3,sr*6,sr*6);
    ellipse(c,sx,sy,sr,sr,p[4]);
    if(e.rings){c.strokeStyle=p[1];c.lineWidth=2;for(let i=0;i<3;i++){c.beginPath();c.ellipse(sx,sy,sr*(1.6+i*.35),sr*(.28+i*.09),-.23,0,Math.PI*2);c.stroke();}}
    if(e.clouds)for(let i=0;i<22*d;i++){
      const x=r()*w,y=h*(.08+r()*.42),rx=20+r()*95,ry=2+r()*9;
      c.save();c.translate(x,y);c.scale(rx,ry);
      const mist=c.createRadialGradient(0,0,0,0,0,1);mist.addColorStop(0,p[4]+'58');mist.addColorStop(.55,p[4]+'25');mist.addColorStop(1,p[4]+'00');
      c.fillStyle=mist;c.fillRect(-1,-1,2,2);c.restore();
    }
    if(e.mountains)for(let layer=0;layer<4;layer++){
      const y=h*(.46+layer*.065),pts=[[0,h]];let v=r();
      for(let j=0;j<=48;j++){v=v*.67+r()*.33;pts.push([w*j/48,y-(v-.38)*h*(.48-layer*.055)]);}
      pts.push([w,h]);
      c.save();c.beginPath();pts.forEach(([x,yy],i)=>i?c.lineTo(x,yy):c.moveTo(x,yy));c.closePath();c.clip();
      const ridge=c.createLinearGradient(0,y-h*.14,0,h*.9);ridge.addColorStop(0,layer<2?p[3]:p[2]);ridge.addColorStop(.24,layer%2?p[5]:p[3]);ridge.addColorStop(.48,p[2]);ridge.addColorStop(1,p[0]);
      c.fillStyle=ridge;c.fillRect(0,0,w,h);
      // Fine, low-contrast striations and atmospheric separation on the ridges.
      for(let j=0;j<900;j++){
        const x=detail()*w,yy=y-h*.13+detail()*h*.42;
        c.strokeStyle=j%3?p[4]+'14':p[0]+'22';c.lineWidth=.3+detail()*.7;
        c.beginPath();c.moveTo(x,yy);c.lineTo(x+2+detail()*15,yy+detail()*3);c.stroke();
      }
      c.fillStyle=p[1]+['40','25','12','00'][layer];c.fillRect(0,0,w,h);c.restore();
    }
    const ground=c.createLinearGradient(0,h*.72,0,h);ground.addColorStop(0,p[3]);ground.addColorStop(1,p[0]);c.fillStyle=ground;c.fillRect(0,h*.74,w,h*.26);
    for(let i=0;i<4200*d;i++){
      const x=detail()*w,y=h*(.745+detail()*.255),depth=(y/h-.74)/.26;
      c.fillStyle=i%3?p[5+(i%3)]+'38':p[0]+'3a';c.fillRect(x,y,.4+depth*3.5,.35+depth*.65);
    }
    if(e.water){polygon(c,[[w*.52,h*.73],[w*.58,h*.73],[w*.9,h],[w*.16,h]],p[3]);for(let i=0;i<100*d;i++){const y=h*(.75+r()*.25),x=w*(.49+(r()-.5)*(y/h-.68)*2.1);c.fillStyle=p[4]+'66';c.fillRect(x,y,3+r()*30,1);}}
    if(e.city)for(let i=0;i<55*d;i++){
      const x=r()*w,bw=8+r()*34,bottom=h*(.7+r()*.15),bh=h*(.04+r()*.28),y=bottom-bh;
      c.fillStyle=i%2?p[0]:p[2];c.fillRect(x,y,bw,bh);c.fillStyle=p[7]+'aa';
      for(let yy=y+5;yy<bottom-3;yy+=8)for(let xx=x+3;xx<x+bw-2;xx+=6)if(r()>.42)c.fillRect(xx,yy,2,3);
    }
    if(e.roads){polygon(c,[[w*.51,h*.75],[w*.54,h*.75],[w*.86,h],[w*.18,h]],p[2]);c.strokeStyle=p[4];c.lineWidth=2;c.setLineDash([10,12]);c.beginPath();c.moveTo(w*.525,h*.75);c.lineTo(w*.52,h);c.stroke();c.setLineDash([]);}
    if(e.vegetation)for(let i=0;i<95*d;i++){const x=r()*w,y=h*(.75+r()*.25),s=(y/h-.7)*(18+r()*65);c.strokeStyle=p[0];c.lineWidth=Math.max(1,s*.13);c.beginPath();c.moveTo(x,y);c.lineTo(x,y-s);c.stroke();polygon(c,[[x-s*.55,y-s*.35],[x,y-s*1.65],[x+s*.55,y-s*.35]],i%2?p[5]:p[3]+'aa');}
    if(e.structures)for(let i=0;i<5*d;i++){const x=r()*w,y=h*(.73+r()*.19),s=12+r()*32;polygon(c,[[x-s,y],[x-s*.6,y-s*1.7],[x+s*.6,y-s*1.7],[x+s,y]],p[0]);c.strokeStyle=p[5+(i%3)];c.lineWidth=2;c.stroke();}
    if(e.aliens)for(let i=0;i<4*d;i++){const x=w*(.1+r()*.8),y=h*(.81+r()*.17),s=12+r()*22;ellipse(c,x,y-s*1.72,s*.35,s*.5,p[4]);polygon(c,[[x-s*.3,y-s*1.3],[x+s*.3,y-s*1.3],[x+s*.25,y-s*.55],[x+s*.65,y],[x+s*.45,y],[x,y-s*.53],[x-s*.45,y],[x-s*.65,y],[x-s*.25,y-s*.55]],p[0]);c.strokeStyle=p[4];c.lineWidth=2;for(const sign of [-1,1]){c.beginPath();c.moveTo(x+sign*s*.25,y-s*1.2);c.lineTo(x+sign*s*.7,y-s*.65);c.stroke();}}
    if(e.crystals)for(let i=0;i<22*d;i++){const x=r()*w,y=h*(.76+r()*.24),s=5+r()*25;
      polygon(c,[[x-s*.4,y],[x-s*.5,y-s],[x,y-s*1.8],[x+s*.45,y-s],[x+s*.3,y]],p[4]);
      polygon(c,[[x,y-s*1.8],[x+s*.45,y-s],[x+s*.3,y],[x,y]],p[3]);}
    if(e.portals)for(let i=0;i<3*d;i++){const x=w*(.15+r()*.7),y=h*(.65+r()*.2),s=15+r()*30;
      c.strokeStyle=p[4];c.lineWidth=3;c.beginPath();c.ellipse(x,y-s,s*.62,s,0,0,Math.PI*2);c.stroke();}
    if(e.fauna)for(let i=0;i<8*d;i++){const x=r()*w,y=h*(.79+r()*.18),s=8+r()*17;
      ellipse(c,x,y-s*.5,s*.6,s*.27,p[0]);c.strokeStyle=p[0];c.lineWidth=2;
      for(let j=0;j<4;j++){c.beginPath();c.moveTo(x+(j-1.5)*s*.27,y-s*.4);c.lineTo(x+(j-1.5)*s*.35,y);c.stroke();}}
    if(e.vehicles)for(let i=0;i<7*d;i++){const x=r()*w,y=h*(.64+r()*.25),s=8+r()*18;
      polygon(c,[[x-s,y],[x-s*.35,y-s*.35],[x+s*.45,y-s*.3],[x+s,y]],p[4]);}
    if(e.satellites)for(let i=0;i<4*d;i++){const x=r()*w,y=h*(.1+r()*.3);
      c.fillStyle=p[4];c.fillRect(x-4,y-4,8,8);c.fillRect(x-16,y-2,10,4);c.fillRect(x+6,y-2,10,4);}
    if(e.glyphs)for(let i=0;i<20*d;i++){const x=r()*w,y=h*(.65+r()*.32);
      c.strokeStyle=p[4];c.lineWidth=1.5;c.beginPath();c.moveTo(x-5,y+5);c.lineTo(x,y-6);c.lineTo(x+5,y+5);c.moveTo(x-3,y);c.lineTo(x+3,y);c.stroke();}
    if(styles.indexOf(config.style)>=8)return out;
    return stylize(out,config.style,r);
  }
  function stylize(src,style,r){
    if(style==='PIGMENT')return src;
    const w=src.width,h=src.height;
    if(style==='PIXEL'){const small=canvas(160,90);small.getContext('2d').drawImage(src,0,0,160,90);const out=canvas(w,h),c=out.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(small,0,0,w,h);return out;}
    if(style==='SCANLINE'){const c=src.getContext('2d');c.fillStyle='rgba(0,0,0,.32)';for(let y=0;y<h;y+=4)c.fillRect(0,y,w,1);return src;}
    const small=canvas(480,270),sc=small.getContext('2d',{willReadFrequently:true});sc.drawImage(src,0,0,480,270);
    const im=sc.getImageData(0,0,480,270),a=im.data,copy=new Uint8ClampedArray(a);
    if(style==='HALFTONE'||style==='POINT CLOUD'){
      const out=canvas(w,h),c=out.getContext('2d');c.fillStyle='#080c17';c.fillRect(0,0,w,h);
      const step=style==='HALFTONE'?5:3;
      for(let y=0;y<270;y+=step)for(let x=0;x<480;x+=step){const n=(y*480+x)*4,lum=(a[n]+a[n+1]+a[n+2])/765;if(style==='POINT CLOUD'&&r()>lum*.85)continue;ellipse(c,x*2,y*2,step*(style==='HALFTONE'?lum*.9:.35),step*(style==='HALFTONE'?lum*.9:.35),'rgb('+a[n]+','+a[n+1]+','+a[n+2]+')');}return out;
    }
    for(let y=0;y<270;y++)for(let x=0;x<480;x++){const n=(y*480+x)*4,l=(copy[n]+copy[n+1]+copy[n+2])/765;
      if(style==='THERMAL'){a[n]=Math.min(255,Math.max(0,(l-.35)*500));a[n+1]=Math.max(0,255-Math.abs(l-.65)*550);a[n+2]=Math.max(0,210-l*270);}
      else if(style==='VECTOR'){for(let k=0;k<3;k++)a[n+k]=Math.round(copy[n+k]/32)*32;}
      else {const m=(y*480+Math.min(479,x+1))*4,q=(Math.min(269,y+1)*480+x)*4,edge=Math.min(255,Math.abs(copy[n]-copy[m])+Math.abs(copy[n+1]-copy[q+1])+Math.abs(copy[n+2]-copy[m+2]));a[n]=edge*.55;a[n+1]=edge*1.4;a[n+2]=edge*1.2;}
    }
    sc.putImageData(im,0,0);const out=canvas(w,h);out.getContext('2d').drawImage(small,0,0,w,h);return out;
  }
  const artCache=new Map();
  function artDirection(src,style){
    if(window.aftertimeCinematic?.movements.includes(style))return window.aftertimeCinematic.paint(src,style);
    if(style==='Natural pigment')return src;
    const out=canvas(640,360),c=out.getContext('2d',{willReadFrequently:true});c.drawImage(src,0,0,640,360);
    const im=c.getImageData(0,0,640,360),a=im.data,orig=new Uint8ClampedArray(a);
    for(let y=0;y<360;y++)for(let x=0;x<640;x++){
      const i=(y*640+x)*4,r=orig[i],g=orig[i+1],b=orig[i+2],l=.2126*r+.7152*g+.0722*b;
      const j=(y*640+Math.min(639,x+1))*4,k=(Math.min(359,y+1)*640+x)*4;
      const edge=Math.min(255,Math.abs(r-orig[j])+Math.abs(g-orig[k+1])+Math.abs(b-orig[j+2]));
      const grain=(((Math.imul(x+13,374761393)^Math.imul(y+71,668265263))>>>8)&255)/255-.5;
      let rgb=[r,g,b];
      switch(style){
        case 'Pulp ink': {const dot=Math.sin(x*1.4)*Math.sin(y*1.4);rgb=rgb.map(v=>Math.round(v/48)*48-edge*.7+dot*18+grain*9);break;}
        case 'Cinematic matte': rgb=[r*1.05+g*.08,g*.96+b*.04,b*.83+g*.09];break;
        case 'Thermal plate': rgb=[Math.min(255,l*2),Math.max(0,255-Math.abs(l-165)*2),Math.max(0,190-l*.8)];break;
        case 'Copper engraving': {const hatch=Math.sin((x+y*1.6)*1.2)>0.5?-.32:0;rgb=[l*1.12,l*.86,l*.63].map(v=>v*(1+hatch)-edge*.45);break;}
        case 'Blueprint': rgb=[12+edge*.7,37+edge*.9,76+edge*.7];break;
        case 'Watercolor wash': rgb=rgb.map(v=>Math.round((v*.78+50+grain*12)/18)*18);break;
        case 'Silver gelatin': {const v=l*1.1+grain*20;rgb=[v,v,v*.97];break;}
        case 'Retro print': rgb=rgb.map((v,k)=>Math.round((v+Math.sin(x*.8+k)*12+grain*12)/32)*32);break;
        case 'Infrared survey': rgb=[b*1.25,r*.8,g*.8];break;
        case 'Graphite study': {const v=235-l*.65-edge*1.2+grain*18;rgb=[v,v,v];break;}
        case 'Holographic foil': {const t=Math.sin(x*.025+y*.018);rgb=[r*.8+35*t,g*.9+30*Math.cos(x*.02),b*1.1-30*t];break;}
      }
      for(let n=0;n<3;n++)a[i+n]=rgb[n];
    }
    c.putImageData(im,0,0);return out;
  }
  function draw(c,w,h,options){
    const key=JSON.stringify([Number(options.seed)||1,config.biome,config.style,config.art,config.accentSpread,config.density,config.quality,config.elements,window.aftertimeCinematic?.state.revision]);
    let base=bases.get(key);if(!base){base=make(options.seed);if(bases.size>=4)bases.delete(bases.keys().next().value);bases.set(key,base);}
    let image=base;
    if(styles.indexOf(config.style)>=8){
      const timed=['RGB OFFSET','SPECTRAL PRISM','FEEDBACK SPIRAL','OSCILLOSCOPE','INTERFERENCE','MOIRÉ','SINE FIELD','RADIAL WAVE','LENS FIELD','CRT PHOSPHOR','GLITCH MEMORY','TUNNEL'].includes(config.style);
      const tick=timed?Math.floor((Number(options.frame)||0)/12)*12:0;
      let a=animated.get(key);
      if(!a||a.tick!==tick){
        const palette=biomes[config.biome];
        a={tick,image:window.aftertimeSynthesis.render(base,config.style,(Number(options.seed)||1)^atlas.hash(config.biome),palette,tick)};
        if(animated.size>=4&&!animated.has(key))animated.delete(animated.keys().next().value);
        animated.set(key,a);
      }
      image=a.image;
    }
    if(config.art!=='Natural pigment'){
      const artKey=key+':'+(animated.get(key)?.tick||0);
      let styled=artCache.get(artKey);
      if(!styled){styled=artDirection(image,config.art);if(artCache.size>=4)artCache.delete(artCache.keys().next().value);artCache.set(artKey,styled);}
      image=styled;
    }
    c.drawImage(image,0,0,w,h);
    window.aftertimeAnomalies?.draw(c,w,h,options,biomes[config.biome]);
    window.aftertimeWeather.paint(c,w,h,options,{name:config.weather,strength:config.strength,wind:(config.wind-.5)*2});
    window.aftertimeWeather.paint(c,w,h,options,{name:config.weather2,strength:config.strength*.65,wind:(config.wind-.5)*2});
    if(config.elements.particles){
      const r=rng(options.seed),f=Number(options.frame)||0;
      c.save();c.fillStyle='rgba(220,245,242,.45)';
      for(let i=0;i<Math.round(20+config.density*90);i++){
        const x=((r()*w+f*(.15+config.wind))%w),y=((r()*h-f*.22)%h+h)%h;
        c.fillRect(x,y,Math.max(1,w/800),Math.max(1,w/800));
      }c.restore();
    }
    // Animate generated fields at a reduced rate to keep the main canvas responsive.
    if(styles.indexOf(config.style)>=8 && !['REACTION DIFFUSION','CELLULAR LIFE'].includes(config.style)){
      const phase=(Number(options.frame)||0)*.012;
      c.save();c.globalAlpha=.14;c.drawImage(image,Math.sin(phase)*w*.018,Math.cos(phase*.7)*h*.012,w,h);c.restore();
    }
    const hue=(Number(options.hue)||0)*.035;if(hue){c.fillStyle='hsla('+options.hue+',75%,55%,'+hue+')';c.fillRect(0,0,w,h);}
  }
  function biomeElements(id){
    const family=atlas.biomes.find(b=>b.id===id)?.family;
    const presets={
      Alpine:['mountains','clouds','water'],Desert:['mountains','structures','roads'],
      Jungle:['vegetation','water','clouds','particles'],Ocean:['water','fauna','particles'],
      City:['city','roads','vehicles','structures'],Orbit:['rings','satellites','particles'],
      Cavern:['crystals','water','structures'],Alien:['aliens','crystals','portals','glyphs','particles'],
      Wetland:['vegetation','water','clouds'],Tundra:['mountains','water','clouds','particles'],
      Volcanic:['mountains','water','particles'],Abstract:['glyphs','rings','portals'],
      Grassland:['vegetation','water','clouds','fauna'],Coast:['water','mountains','clouds'],
      Microscopic:['particles','crystals','glyphs'],Surreal:['city','portals','rings','structures']
    };
    const active=presets[family]||['mountains','clouds'];
    for(const name of elements)config.elements[name]=active.includes(name);
  }
  function mount(root,apply){
    if(!root)return;
    function select(label,groups,value,change){
      const l=document.createElement('label');l.textContent=label+' ';const s=document.createElement('select');
      for(const [group,items] of groups){const g=document.createElement('optgroup');g.label=group;
        for(const item of items){const o=document.createElement('option');o.value=item[0];o.textContent=item[1];g.append(o);}s.append(g);}
      s.value=value;s.onchange=()=>{change(s.value);apply();};l.append(s);root.append(l);return s;
    }
    const families=[...new Set(atlas.biomes.map(b=>b.family))];
    const quality=select('TERRAIN QUALITY',[['Render resolution',[['standard','Standard · 960 × 540'],['high','High · 1920 × 1080'],['ultra','Ultra · 3840 × 2160']]]],config.quality,v=>config.quality=v);
    const qualityNote=document.createElement('small');qualityNote.textContent='Cinematic terrain detail. High and Ultra take longer to generate and use more memory. Geographic imagery is available separately in Travel / Global 3D Map.';root.append(qualityNote);
    const biome=select('BIOME',families.map(f=>[f,atlas.biomes.filter(b=>b.family===f).map(b=>[b.id,b.name])]),config.biome,v=>{config.biome=v;if(!config.keep){biomeElements(v);refreshElements();}});
    const art=select('ART DIRECTION',[['Scene treatments',artStyles.map(x=>[x,x])]],config.art,v=>config.art=v);
    const style=select('SYNTHESIS',atlas.engines.map(([g,items])=>[g,items.map(x=>[x,x])]),config.style,v=>config.style=v);
    const wp=window.aftertimeWeather.presets,groups=[...new Set(wp.map(p=>p.family))].map(f=>[f,wp.filter(p=>p.family===f).map(p=>[p.name,p.name])]);
    const weather=select('WEATHER A',groups,config.weather,v=>config.weather=v);
    const weather2=select('WEATHER B',groups,config.weather2,v=>config.weather2=v);
    const sliders={};
    for(const key of ['density','strength','wind','accentSpread']){
      const i=document.createElement('input');i.type='range';i.min='0';i.max='1';i.step='.01';i.value=config[key];
      const l=document.createElement('label');l.textContent=(key==='accentSpread'?'ACCENT SPREAD':key.toUpperCase())+' ';l.append(i);root.append(l);sliders[key]=i;
      i.oninput=()=>{config[key]=Number(i.value);apply();};
    }
    const group=document.createElement('div');group.className='world-elements';root.append(group);
    for(const name of elements){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=config.elements[name];i.onchange=()=>{config.elements[name]=i.checked;apply();};l.append(i,document.createTextNode(name));group.append(l);}
    function refreshElements(){group.querySelectorAll('input').forEach((el,i)=>el.checked=config.elements[elements[i]]);}
    const keep=document.createElement('input');keep.type='checkbox';const kl=document.createElement('label');kl.append(keep,document.createTextNode('Keep elements when changing biome'));root.append(kl);keep.onchange=()=>config.keep=keep.checked;
    const button=document.createElement('button');button.type='button';button.className='shell-clear';button.textContent='RANDOMIZE WORLD';root.append(button);
    syncControls=()=>{quality.value=config.quality;biome.value=config.biome;style.value=config.style;art.value=config.art;weather.value=config.weather;weather2.value=config.weather2;
      for(const key of Object.keys(sliders))sliders[key].value=config[key];
      refreshElements();keep.checked=config.keep;};
    button.onclick=refreshWorld=()=>{const pick=a=>a[Math.floor(Math.random()*a.length)];config.biome=pick(atlas.biomes).id;config.style=pick(styles);config.art=pick(artStyles);config.weather=pick(wp).name;config.weather2=pick(wp).name;
      for(const key of ['density','strength','wind','accentSpread']){config[key]=Math.random();sliders[key].value=config[key];}
      if(!config.keep)biomeElements(config.biome);
      biome.value=config.biome;style.value=config.style;art.value=config.art;weather.value=config.weather;weather2.value=config.weather2;
      group.querySelectorAll('input').forEach((el,i)=>el.checked=config.elements[elements[i]]);apply(true);
    };
  }
  function direction(d){
    const lat=Math.abs(d.lat),text=d.prompt||'';
    const family=d.family||(/city|urban|street|skyline|tokyo|subway/i.test(text)?'City':/ocean|underwater|reef|sea/i.test(text)?'Ocean':/alien|xeno/i.test(text)?'Alien':/space|orbit|planet/i.test(text)?'Orbit':/desert|dune/i.test(text)?'Desert':/forest|jungle|rainforest/i.test(text)?'Jungle':/cavern|cave|underground/i.test(text)?'Cavern':/snow|ice|arctic/i.test(text)?'Tundra':lat>62?'Tundra':lat<17?'Jungle':lat<32?'Desert':'Alpine');
    const choices=atlas.biomes.filter(b=>b.family===family);
    if(choices.length){config.biome=choices[atlas.hash(d.lat+','+d.lon+','+d.year)%choices.length].id;if(!config.keep||d.replace)biomeElements(config.biome);}
    if(d.replace){
      const weather={City:'Ground Mist',Jungle:'Drizzle',Ocean:'Ground Mist',Desert:'Clear sky',Tundra:'Snowfall',Alpine:'Snowfall',Cavern:'Ground Mist',Orbit:'Clear sky'};
      config.weather=weather[family]||'Clear sky';config.weather2='Clear sky';config.keep=false;
    }
    syncControls();return config.biome;
  }
  window.aftertimeWorld={draw,mount,snapshot,restore,direction,randomize:()=>refreshWorld(),signature:seed=>(atlas.hash(JSON.stringify([seed,config.biome,config.style,config.art,config.weather,config.weather2,config.elements]))%1000000)+1};
})();
