(() => {
  'use strict';
  // Each family selects a motion model. Variants set a distinct palette and speed.
  const groups=[
    ['Clear','clear','#ffffff',0,'Clear sky'],
    ['Rain','rain','#a9d9ed',1,'Drizzle|Monsoon|Silver Rain|Vertical Torrent|Acid Rain'],
    ['Snow','snow','#dcefff',.6,'Snowfall|Blizzard|Diamond Dust|Black Snow|Ice Crystals'],
    ['Dust','dust','#d5a06b',.7,'Desert Haze|Sandstorm|Red Dust|Lunar Regolith'],
    ['Fog','fog','#a9c5ce',.35,'Ground Mist|Sea Fog|Toxic Mist|Rolling Clouds|Heat Haze'],
    ['Ash','ash','#a28e90',.6,'Volcanic Ash|Cinder Drift|Smoke Plume|Ember Fall'],
    ['Light','aurora','#76f4c4',.4,'Aurora Borealis|Magnetic Storm|Solar Wind|Ion Curtain|Polar Glow'],
    ['Electric','lightning','#b0adff',1,'Thunderstorm|Dry Lightning|Plasma Discharge|Ball Lightning'],
    ['Space','meteor','#f7bf85',1,'Meteor Shower|Comet Dust|Micrometeorites|Starfall'],
    ['Ocean','bubble','#7ae5df',.7,'Bubble Bloom|Marine Snow|Hydrothermal Plumes|Undersea Currents'],
    ['Organic','spore','#c4f790',.45,'Pollen Drift|Spore Cloud|Fireflies|Bioluminescent Plankton'],
    ['Signal','signal','#79dbe8',.5,'Radio Static|Scanning Beams|Radar Sweep|Data Rain'],
    ['Wind','wind','#b5d5df',.75,'Jet Stream|Crosswind|Cyclone|Vortex'],
    ['Energy','plasma','#e193fc',.7,'Ion Rain|Photon Storm|Neon Sparks|Quantum Flare']
  ];
  const presets=[];
  const colors={'Acid Rain':'#9df26b','Black Snow':'#68617d','Red Dust':'#d76c51','Ember Fall':'#ff893f','Toxic Mist':'#a8db71','Ion Curtain':'#ac91ff','Dry Lightning':'#ffe0a4','Ball Lightning':'#fa86ee','Radio Static':'#d0d9e4','Fireflies':'#ffe477','Bioluminescent Plankton':'#52f3bd'};
  for(const [family,kind,color,speed,names] of groups)names.split('|').forEach((name,i)=>presets.push({name,family,kind,color:colors[name]||color,speed:speed*(.7+i*.22)}));
  const lookup=new Map(presets.map(p=>[p.name,p]));
  function paint(c,w,h,options,settings){
    const p=lookup.get(settings.name)||presets[0];if(p.kind==='clear')return;
    const alpha=Math.max(0,Math.min(1,settings.strength??.6));if(!alpha)return;
    const seed=(Number(options.seed)||1)>>>0,frame=Number(options.frame)||0,wind=Number(settings.wind)||0;
    const t=frame*(.25+p.speed*.75),r=(()=>{let s=seed;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};})();
    const wrap=(v,m)=>((v%m)+m)%m;
    c.save();c.globalAlpha*=alpha;const baseAlpha=c.globalAlpha;c.fillStyle=p.color;c.strokeStyle=p.color;
    if(p.kind==='fog'){
      const g=c.createLinearGradient(0,h*.25,0,h);g.addColorStop(0,p.color+'00');g.addColorStop(.6,p.color+'88');g.addColorStop(1,p.color+'22');c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<5;i++){const x=wrap(r()*w+t*wind*1.3,w*1.5)-w*.25,y=h*(.5+r()*.45),g2=c.createRadialGradient(x,y,0,x,y,w*.22);g2.addColorStop(0,p.color+'55');g2.addColorStop(1,p.color+'00');c.fillStyle=g2;c.fillRect(x-w*.22,y-w*.22,w*.44,w*.44);}
    }else if(p.kind==='aurora'||p.kind==='plasma'){
      for(let j=0;j<5;j++){c.beginPath();for(let x=0;x<=w;x+=Math.max(3,w/110)){const y=h*(.17+j*.085)+Math.sin(x/w*8+t*.009+j)*h*.07+Math.sin(x/w*19-t*.006)*h*.025;x?c.lineTo(x,y):c.moveTo(x,y);}c.lineWidth=h*(.008+j*.004);c.globalAlpha=baseAlpha*(.25+j*.1);c.stroke();}
    }else if(p.kind==='lightning'){
      const cycle=Math.floor(t/38),phase=t%38;if(phase<5){let x=w*(.2+r()*.6),y=0;c.lineWidth=Math.max(1,w/400);c.beginPath();c.moveTo(x,y);for(let j=0;j<12;j++){x+=(r()-.5)*w*.12;y+=h*.066;c.lineTo(x,y);}c.stroke();c.fillStyle=p.color+'33';c.fillRect(0,0,w,h);}
    }else if(p.kind==='signal'){
      c.lineWidth=Math.max(1,w/700);for(let i=0;i<16;i++){const y=wrap(i*h/16+t*1.1,h);c.globalAlpha=baseAlpha*(i%3?.25:.7);c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
    }else if(p.kind==='wind'){
      c.lineWidth=Math.max(1,w/700);for(let i=0;i<65;i++){const x=wrap(r()*w+t*(1+wind*3),w),y=wrap(r()*h+Math.sin(t*.02+i)*h*.025,h);c.globalAlpha=baseAlpha*(.2+r()*.5);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+w*.02,y-h*.015,x+w*.045,y);c.stroke();}
    }else{
      const count=Math.round(35+alpha*200),fast=['rain','meteor','ash'].includes(p.kind);
      c.lineWidth=Math.max(1,w/900);
      for(let i=0;i<count;i++){
        const z=.35+r()*.9,dx=r()*w,dy=r()*h;
        const x=wrap(dx+t*(wind*1.5+(p.kind==='meteor'?2:.2))*z,w),y=wrap(dy+t*(p.kind==='bubble'?-1:fast?2.5:p.kind==='snow'?.65:.28)*z,h);
        c.globalAlpha=baseAlpha*(.25+r()*.65);
        if(p.kind==='rain'||p.kind==='meteor'){c.beginPath();c.moveTo(x,y);c.lineTo(x-w*.006*z*(1+wind),y+h*.022*z);c.stroke();}
        else if(p.kind==='bubble'){c.beginPath();c.arc(x,y,Math.max(.7,w*.003*z),0,Math.PI*2);c.stroke();}
        else {const size=Math.max(1,w*.002*z*(p.kind==='snow'?2:1));c.fillRect(x,y,size,size);}
      }
    }
    c.restore();
  }
  window.aftertimeWeather={presets,paint};
})();
