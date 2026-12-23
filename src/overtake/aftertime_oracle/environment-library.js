(() => {
  'use strict';

  const environments = [
    { id: 'procedural', name: 'WORLD / GENERATOR' },
    { id: 'valley', name: 'RURAL VALLEY', sky: ['#132a32', '#5b7771', '#c6a879'], land: ['#243d34', '#38513b', '#69704a'] },
    { id: 'jungle', name: 'JUNGLE CANOPY', sky: ['#071b1b', '#16433a', '#62734a'], land: ['#061c17', '#103528', '#38714b'] },
    { id: 'underwater', name: 'ABYSSAL WATER', sky: ['#031522', '#07516a', '#148a8c'], land: ['#092b3b', '#0b5260', '#328275'] },
    { id: 'orbital', name: 'ORBITAL RELAY', sky: ['#02040d', '#0b1730', '#29394e'], land: ['#101528', '#252343', '#523d68'] },
    { id: 'desert', name: 'DESERT PLANET', sky: ['#120d20', '#743c4c', '#e59a69'], land: ['#693a42', '#a15b43', '#d59b5e'] },
    { id: 'tokyo', name: 'TOKYO / NIGHT', sky: ['#080d23', '#252849', '#67405b'], land: ['#101624', '#1a2330', '#33303b'] },
    {id:'alpine',name:'ALPINE / SNOWLINE',kind:'peaks',sky:['#18344d','#739ab0','#d4d7c9'],land:['#455d70','#8099a8','#d6e2e4']},
    {id:'canyon',name:'CANYON / DUSK',kind:'ridges',sky:['#39263b','#b86049','#f0ae70'],land:['#733e43','#a45642','#d78250']},
    {id:'aurora',name:'AURORA / TUNDRA',kind:'aurora',sky:['#041322','#17483f','#537a81'],land:['#172e39','#365365','#738c99']},
    {id:'nebula',name:'NEBULA / DEEP FIELD',kind:'nebula',sky:['#08051c','#32184d','#1b3952'],land:['#423060','#744267','#b77689']},
    {id:'volcanic',name:'VOLCANIC / CALDERA',kind:'volcano',sky:['#190f20','#633542','#c46c45'],land:['#281f29','#53303a','#854334']},
    {id:'savanna',name:'SAVANNA / GOLD',kind:'savanna',sky:['#4b3451','#d68452','#efbc78'],land:['#875e3c','#a87d42','#d1a25c']},
    {id:'alley',name:'NEON / ALLEY',kind:'alley',sky:['#12132c','#3b2651','#a24e70'],land:['#121b2b','#25364a','#477481']},
    {id:'station',name:'ORBITAL / STATION',kind:'station',sky:['#020713','#142b43','#375672'],land:['#152b42','#305470','#63939e']},
    {id:'cavern',name:'CAVERN / CRYSTALS',kind:'cavern',sky:['#090b21','#22294b','#384d67'],land:['#172235','#34365d','#62749a']},
    {id:'wetland',name:'WETLAND / MIST',kind:'wetland',sky:['#263c44','#668b86','#c0aa86'],land:['#273e3d','#46605a','#779283']},
    {id:'coast',name:'COAST / SUNSET',kind:'coast',sky:['#342951','#c36b6b','#f2af78'],land:['#23445a','#38677a','#719499']},
    {id:'glacier',name:'GLACIER / BLUE',kind:'peaks',sky:['#142947','#447799','#9bbecb'],land:['#315b77','#51869e','#a6d2d7']},
    {id:'storm',name:'STORM / PLAINS',kind:'storm',sky:['#131c2c','#39475b','#87969d'],land:['#27343a','#41534b','#687157']},
    {id:'cityday',name:'CITY / DAYBREAK',kind:'city',sky:['#466480','#91a3ac','#d4b694'],land:['#33424b','#52626b','#79898a']},
  ];
  const cache = new Map();

  function random(seed) {
    let state = (Number(seed) || 1) >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function gradient(ctx, w, h, colors) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, colors[0]); g.addColorStop(0.58, colors[1]); g.addColorStop(1, colors[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  function mountain(ctx, w, h, y, color, rnd, detail = 8) {
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let i = 0; i <= detail; i += 1) {
      const x = w * i / detail;
      const py = y + (rnd() - 0.5) * h * 0.13;
      if (i === 0) ctx.lineTo(x, py); else ctx.lineTo(x, py);
    }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }

  function proceduralWorld(ctx,w,h,env,rnd){
    const k=env.kind,land=env.land,hor=h*.58;
    const stars=['nebula','station','aurora'].includes(k);
    if(stars)for(let i=0;i<260;i++){ctx.fillStyle=`rgba(220,235,250,${.2+rnd()*.7})`;ctx.fillRect(rnd()*w,rnd()*h*.7,1+rnd()*2,1+rnd()*2);}
    if(k==='nebula'||k==='aurora'){
      for(let i=0;i<12;i++){const x=rnd()*w,y=rnd()*h*.55,r=w*(.08+rnd()*.2);
        const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k==='aurora'?'rgba(57,230,158,.20)':'rgba(205,98,227,.22)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
    }
    if(k==='station'){
      const x=w*.68,y=h*.32;ctx.fillStyle='#50718a';ctx.beginPath();ctx.arc(x,y,h*.13,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#90acb6';ctx.lineWidth=h*.012;for(let i=0;i<4;i++){ctx.beginPath();ctx.ellipse(x,y,w*(.1+i*.035),h*(.035+i*.01),-.23,0,Math.PI*2);ctx.stroke();}return;
    }
    if(k==='nebula')return;
    if(k==='city'||k==='alley'){
      for(let i=0;i<65;i++){const bw=w*(.015+rnd()*.045),bh=h*(.12+rnd()*.5),x=rnd()*w,y=h*.8-bh;
        ctx.fillStyle=land[i%3];ctx.fillRect(x,y,bw,bh);
        ctx.fillStyle=k==='alley'?'rgba(245,92,190,.65)':'rgba(225,218,182,.55)';
        for(let yy=y+7;yy<h*.78;yy+=12)for(let xx=x+4;xx<x+bw-2;xx+=8)if(rnd()>.5)ctx.fillRect(xx,yy,2,3);
      }
      ctx.fillStyle=land[0];ctx.fillRect(0,h*.8,w,h*.2);return;
    }
    if(k==='cavern'){
      ctx.fillStyle=land[0];ctx.fillRect(0,h*.77,w,h*.23);
      for(let i=0;i<45;i++){const x=rnd()*w,y=h*(.76+rnd()*.22),r=h*(.04+rnd()*.15);
        ctx.fillStyle=land[i%3];ctx.beginPath();ctx.moveTo(x-r*.3,y);ctx.lineTo(x-r*.18,y-r*.7);ctx.lineTo(x,y-r);ctx.lineTo(x+r*.3,y-r*.6);ctx.lineTo(x+r*.25,y);ctx.fill();}
      return;
    }
    if(k==='coast'||k==='wetland'){
      ctx.fillStyle=land[0];ctx.fillRect(0,hor,w,h-hor);
      for(let i=0;i<500;i++){const y=hor+rnd()*(h-hor),x=rnd()*w;ctx.fillStyle=land[1+i%2];ctx.globalAlpha=.15+rnd()*.35;ctx.fillRect(x,y,w*(.008+rnd()*.06)*(y/h),1+rnd()*2);}
      ctx.globalAlpha=1;
      if(k==='wetland')for(let i=0;i<100;i++){const x=rnd()*w,y=h*(.78+rnd()*.22);ctx.strokeStyle=land[2];ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y-h*(.01+rnd()*.06));ctx.stroke();}
      return;
    }
    for(let layer=0;layer<4;layer++){
      const y=h*(.51+layer*.115),amp=h*(k==='peaks'?.22:k==='ridges'?.15:.07);
      ctx.beginPath();ctx.moveTo(0,h);
      for(let i=0;i<=36;i++){const x=w*i/36,py=y+(rnd()-.5)*amp+Math.sin(i*.37+layer)*amp*.3;ctx.lineTo(x,py);}
      ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=land[Math.min(2,Math.floor(layer/1.5))];ctx.fill();
    }
    if(k==='volcano'){
      ctx.fillStyle='#49303a';ctx.beginPath();ctx.moveTo(w*.22,h*.72);ctx.lineTo(w*.46,h*.27);ctx.lineTo(w*.55,h*.27);ctx.lineTo(w*.78,h*.72);ctx.fill();
      ctx.strokeStyle='#e7773e';ctx.lineWidth=h*.008;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(w*(.46+i*.02),h*.28);ctx.lineTo(w*(.42+i*.04),h*.64);ctx.stroke();}
    }
    if(k==='savanna')for(let i=0;i<22;i++){const x=rnd()*w,y=h*(.63+rnd()*.25),r=h*(.012+rnd()*.035);ctx.fillStyle=land[0];ctx.fillRect(x,y-r*1.4,r*.17,r*1.4);ctx.beginPath();ctx.ellipse(x,y-r*1.5,r*1.4,r*.45,0,0,Math.PI*2);ctx.fill();}
  }

  function makeBase(env, w, h, seed) {
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d'); const rnd = random(seed);
    gradient(ctx, w, h, env.sky);
    if(env.kind){proceduralWorld(ctx,w,h,env,rnd);return canvas;}
    if (env.id === 'orbital' || env.id === 'desert') {
      for (let i = 0; i < 230; i += 1) {
        const x = rnd() * w, y = rnd() * h * 0.73, r = 0.5 + rnd() * (env.id === 'orbital' ? 2.2 : 1.1);
        ctx.fillStyle = `rgba(210,235,231,${0.22 + rnd() * 0.65})`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      const px = w * (env.id === 'orbital' ? 0.73 : 0.22), py = h * 0.29, pr = h * (env.id === 'orbital' ? 0.13 : 0.105);
      const glow = ctx.createRadialGradient(px, py, pr * 0.2, px, py, pr * 2.6);
      glow.addColorStop(0, env.id === 'orbital' ? 'rgba(106,167,228,.38)' : 'rgba(240,168,110,.36)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, pr * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = env.id === 'orbital' ? '#7696a6' : '#bd7661'; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(215,207,183,.4)'; ctx.lineWidth = Math.max(2, h * 0.007); ctx.beginPath(); ctx.ellipse(px, py, pr * 1.75, pr * 0.35, -0.2, 0, Math.PI * 2); ctx.stroke();
    }
    if (env.id === 'valley') {
      mountain(ctx, w, h, h * 0.52, '#38545a', rnd, 11); mountain(ctx, w, h, h * 0.63, '#2d493e', rnd, 13);
      const grd = ctx.createLinearGradient(0, h * .62, 0, h); grd.addColorStop(0, '#586447'); grd.addColorStop(1, '#202f27'); ctx.fillStyle = grd; ctx.fillRect(0, h * .62, w, h * .38);
      ctx.fillStyle = '#58807c'; ctx.beginPath(); ctx.moveTo(w * .47, h); ctx.bezierCurveTo(w * .54, h * .83, w * .35, h * .77, w * .56, h * .62); ctx.lineTo(w * .61, h * .62); ctx.bezierCurveTo(w * .43, h * .8, w * .68, h * .84, w * .56, h); ctx.fill();
    } else if (env.id === 'jungle') {
      mountain(ctx, w, h, h * .66, '#16372d', rnd, 10); ctx.fillStyle = '#071b15'; ctx.fillRect(0, h * .65, w, h * .35);
      for (let i = 0; i < 38; i += 1) { const x = rnd() * w, y = h * (.37 + rnd() * .42), r = h * (.035 + rnd() * .08); ctx.fillStyle = ['#123d2d','#1b5337','#286546'][i % 3]; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
    } else if (env.id === 'underwater') {
      const beam = ctx.createLinearGradient(w * .35, 0, w * .5, h * .72); beam.addColorStop(0, 'rgba(127,239,224,.18)'); beam.addColorStop(1, 'rgba(57,211,220,0)'); ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(w*.32,0);ctx.lineTo(w*.53,0);ctx.lineTo(w*.72,h*.74);ctx.lineTo(w*.46,h*.74);ctx.fill();
      ctx.fillStyle = '#103c42'; ctx.fillRect(0,h*.82,w,h*.18);
      for (let i=0;i<18;i++){const x=rnd()*w,y=h*(.82+rnd()*.18),r=4+rnd()*18;ctx.fillStyle=i%2?'#28635d':'#3d7967';ctx.beginPath();ctx.ellipse(x,y,r,r*2,rnd(),0,Math.PI*2);ctx.fill();}
    } else if (env.id === 'tokyo') {
      ctx.fillStyle = '#121a29'; ctx.fillRect(0,h*.78,w,h*.22);
      for(let i=0;i<42;i++){const bw=w*(.012+rnd()*.036),bh=h*(.14+rnd()*.44),x=rnd()*w,y=h*.78-bh;ctx.fillStyle=['#151b2a','#20233a','#28243a'][i%3];ctx.fillRect(x,y,bw,bh);ctx.fillStyle=i%3?'rgba(245,178,115,.62)':'rgba(104,205,219,.6)';for(let wy=y+8;wy<h*.77;wy+=12)for(let wx=x+4;wx<x+bw-2;wx+=8)if(rnd()>.43)ctx.fillRect(wx,wy,2,3);}
      ctx.fillStyle = '#1d2030'; ctx.fillRect(0,h*.79,w,h*.21); ctx.fillStyle = 'rgba(93,201,210,.2)'; ctx.fillRect(0,h*.83,w,h*.02);
    } else {
      mountain(ctx,w,h,h*.65,'#73434a',rnd,12); mountain(ctx,w,h,h*.74,'#a55f48',rnd,15); ctx.fillStyle='#bd7950';ctx.fillRect(0,h*.74,w,h*.26);
      for(let i=0;i<12;i++){const x=rnd()*w,y=h*(.77+rnd()*.2),r=3+rnd()*9;ctx.fillStyle='#714244';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
    }
    return canvas;
  }

  function draw(ctx, width, height, options) {
    const env = environments.find(item => item.id === options.id) || environments[0];
    if (env.id === 'procedural') { window.aftertimeWorld?.draw(ctx, width, height, options); return; }
    const seed = Number(options.seed) || 1;
    const key = `${env.id}:${seed}:${width}x${height}`;
    let base = cache.get(key);
    if (!base) { base = makeBase(env, width, height, seed); if(cache.size>=4)cache.delete(cache.keys().next().value); cache.set(key, base); }
    ctx.drawImage(base, 0, 0, width, height);
    const frame = Number(options.frame) || 0, motion = Math.max(0, Math.min(1, Number(options.motion) || 0));
    if(env.kind){
      const count=env.kind==='storm'?100:35;
      for(let i=0;i<count;i++){
        const x=(i*83+frame*(.12+motion*.5))%(width+30)-15,y=(i*47+frame*(env.kind==='storm'?1:.15))%height;
        ctx.fillStyle=env.kind==='storm'?'rgba(190,215,224,.20)':'rgba(180,220,230,.12)';
        ctx.fillRect(x,y,env.kind==='storm'?1:3,env.kind==='storm'?9:2);
      }
    }
    if (env.id === 'underwater') {
      for (let i=0;i<24;i++){const x=((i*83 + frame*(.15+motion*.8))%(width+40))-20,y=(i*47%(height*.78))+height*.08,r=2+(i%4);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=`rgba(148,235,226,${.15+(i%3)*.08})`;ctx.stroke();}
    } else if(env.id==='orbital') {
      const x=width*.73,y=height*.29;ctx.strokeStyle=`rgba(109,209,207,${.08+motion*.12})`;ctx.lineWidth=1;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(x,y,width*(.12+i*.04),height*(.035+i*.012),frame*.0004+i*.2,0,Math.PI*2);ctx.stroke();}
    } else if(env.id==='tokyo') {
      const y=height*(.77+((frame*(.0001+motion*.0004))%0.03));ctx.fillStyle='rgba(240,169,110,.15)';ctx.fillRect(0,y,width,height*.004);
    } else if(env.id==='jungle') {
      for(let i=0;i<7;i++){const x=(i*193+Math.sin(frame*.01+i)*width*.03)%width,y=height*(.45+(i%4)*.08);ctx.fillStyle=`rgba(205,230,123,${.25+Math.sin(frame*.06+i)*.18})`;ctx.beginPath();ctx.arc(x,y,2+i%3,0,Math.PI*2);ctx.fill();}
    }
    const hueShift=(Number(options.hue)||0)*.035;
    if(hueShift){ctx.fillStyle=`hsla(${options.hue},75%,55%,${hueShift})`;ctx.fillRect(0,0,width,height);}
  }

  window.aftertimeEnvironments = { environments, draw };
})();
