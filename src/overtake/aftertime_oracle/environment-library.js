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
    {id:'strata',name:'GEOLOGICAL / STRATA',kind:'geology',sky:['#10151c','#31343a','#716957'],land:['#292724','#80583f','#c39462']},
    {id:'tectonic',name:'GEOLOGICAL / TECTONIC SCAN',kind:'tectonic',sky:['#071016','#122b31','#40564f'],land:['#14282a','#49756f','#b3a477']},
    {id:'satellite-visible',name:'SATELLITE / VISIBLE SURVEY',kind:'satellite-visible',sky:['#050b12','#12252a','#495a51'],land:['#203b35','#59735c','#a6a073']},
    {id:'satellite-thermal',name:'SATELLITE / THERMAL SIGNATURE',kind:'satellite-thermal',sky:['#10091a','#36113f','#172d4a'],land:['#221136','#9a2847','#f1a34d']},
    {id:'satellite-radar',name:'SATELLITE / RADAR ALTITUDE',kind:'satellite-radar',sky:['#080d16','#111c2b','#1c2732'],land:['#111c27','#35546a','#9ba68e']},
    {id:'lunar-survey',name:'ASTRONOMY / LUNAR SURVEY',kind:'lunar',sky:['#02040c','#090e1d','#172036'],land:['#282a30','#66666a','#c1bdb1']},
    {id:'deep-sky-survey',name:'ASTRONOMY / DEEP SKY PLATE',kind:'star-survey',sky:['#02030b','#090a21','#21183b'],land:['#111327','#263455','#756280']},
    {id:'steam-yard',name:'STEAM YARD / NIGHT SERVICE',kind:'steam-yard',sky:['#070d17','#1a2832','#624b3e'],land:['#12171a','#2c3030','#8f684b']},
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
    if(k==='steam-yard'){
      // The plate is an original night railway scene, rendered from simple
      // geometry so the moving locomotive can remain light enough for Move.
      for(let i=0;i<120;i++){const x=rnd()*w,y=rnd()*h*.52;ctx.fillStyle=`rgba(210,222,222,${.12+rnd()*.42})`;ctx.fillRect(x,y,1+rnd(),1+rnd());}
      for(let i=0;i<18;i++){const x=i*w/18,bw=w*(.025+rnd()*.035),bh=h*(.12+rnd()*.23),y=h*.71-bh;ctx.fillStyle=land[i%3];ctx.fillRect(x,y,bw,bh);ctx.fillStyle='rgba(221,173,112,.35)';for(let wx=x+5;wx<x+bw-3;wx+=9)for(let wy=y+7;wy<h*.7;wy+=13)if(rnd()>.35)ctx.fillRect(wx,wy,2,3);}
      ctx.fillStyle='#171b1b';ctx.fillRect(0,h*.72,w,h*.28);
      for(let track=0;track<3;track++){const y=h*(.77+track*.09);ctx.strokeStyle='#777268';ctx.lineWidth=Math.max(1,h*.006);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y-h*.11);ctx.stroke();ctx.beginPath();ctx.moveTo(0,y+h*.035);ctx.lineTo(w,y-h*.075);ctx.stroke();for(let x=0;x<w;x+=Math.max(14,w*.026)){const yy=y-(x/w)*h*.11;ctx.fillStyle='#594f43';ctx.fillRect(x,yy,Math.max(4,w*.01),h*.025);}}
      ctx.strokeStyle='rgba(213,177,126,.24)';ctx.lineWidth=1;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(w*(.1+i*.2),h*.23);ctx.lineTo(w*(.13+i*.19),h*.66);ctx.stroke();}
      return;
    }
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
    if(k==='geology'||k==='tectonic'||k==='satellite-visible'||k==='satellite-thermal'||k==='satellite-radar'||k==='lunar'||k==='star-survey'){
      // Survey imagery is drawn as original procedural cartography. It uses
      // contour, scan and orbital cues instead of pretending to be real data.
      const warm=k==='satellite-thermal',radar=k==='satellite-radar',lunar=k==='lunar',deep=k==='star-survey';
      if(deep){
        for(let i=0;i<430;i++){const x=rnd()*w,y=rnd()*h,r=.45+rnd()*1.7;ctx.fillStyle=`rgba(210,225,255,${.18+rnd()*.7})`;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
        for(let n=0;n<4;n++){const x=w*(.18+rnd()*.64),y=h*(.14+rnd()*.48),rx=w*(.035+rnd()*.055),ry=rx*(.48+rnd()*.3);const g=ctx.createRadialGradient(x,y,1,x,y,rx*2.8);g.addColorStop(0,'rgba(168,139,211,.28)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-rx*3,y-ry*3,rx*6,ry*6);ctx.strokeStyle='rgba(198,205,236,.32)';for(let j=0;j<3;j++){ctx.beginPath();ctx.ellipse(x,y,rx*(.55+j*.27),ry*(.55+j*.28),rnd()*.5,0,Math.PI*2);ctx.stroke();}}
      }else{
        // Broad land masses plus nested height contours.
        const palette=warm?['#29133e','#6b2050','#bf3d4c','#f7a54b','#ffe49a']:
          lunar?['#202329','#494b50','#777875','#a9a79f','#d4d0c2']:
          radar?['#172434','#284962','#417184','#83998c','#d1c49a']:
          k==='tectonic'?['#11292d','#27534e','#508479','#a09a6c','#dfbe82']:
          ['#182a25','#3c5b43','#6f8054','#b09a69','#e2c98d'];
        const cells=warm?30:48,rows=warm?20:27;
        for(let y=0;y<rows;y++)for(let x=0;x<cells;x++){
          const nx=x/cells,ny=y/rows,warp=Math.sin(nx*17+ny*9+env.id.length)*.065+Math.cos(ny*21-nx*4)*.035;
          const height=(Math.sin(nx*7+warp*10)+Math.cos(ny*8-warp*7)+Math.sin((nx+ny)*13+warp*8))/6+.5;
          const band=Math.max(0,Math.min(4,Math.floor(height*5)));
          ctx.fillStyle=palette[band];ctx.globalAlpha=.62+rnd()*.35;
          const px=x*w/cells,py=y*h/rows;ctx.fillRect(px,py,w/cells+1,h/rows+1);
        }ctx.globalAlpha=1;
        if(k==='geology'||k==='tectonic'){
          for(let layer=0;layer<9;layer++){const y=h*(.24+layer*.071),phase=rnd()*8;ctx.beginPath();for(let x=0;x<=w;x+=7){const yy=y+Math.sin(x/w*10+phase)*h*.025+Math.sin(x/w*27+phase*.6)*h*.007;x?ctx.lineTo(x,yy):ctx.moveTo(x,yy);}ctx.strokeStyle=`rgba(228,207,160,${.13+rnd()*.17})`;ctx.lineWidth=1;ctx.stroke();}
          if(k==='tectonic'){ctx.strokeStyle='rgba(255,220,165,.68)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(w*.17,h*.18);ctx.lineTo(w*.28,h*.37);ctx.lineTo(w*.42,h*.46);ctx.lineTo(w*.54,h*.62);ctx.lineTo(w*.72,h*.81);ctx.lineTo(w*.87,h*.94);ctx.stroke();}
        }
        if(lunar){for(let i=0;i<95;i++){const x=rnd()*w,y=h*(.2+rnd()*.78),r=2+rnd()*h*.035;ctx.strokeStyle='rgba(232,230,220,.26)';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();}}
        if(k==='satellite-visible'){
          const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(128,196,223,.08)');g.addColorStop(.5,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(233,191,103,.12)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
        }
        // Crosshair and registration marks make these read as survey plates.
        if(!warm&&!deep){ctx.save();ctx.strokeStyle=radar?'rgba(132,210,224,.2)':'rgba(225,226,203,.2)';ctx.lineWidth=1;for(let x=w*.1;x<w;x+=w*.1){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=h*.1;y<h;y+=h*.1){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}ctx.restore();}
      }
      return;
    }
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
      if(['geology','tectonic','satellite-visible','satellite-thermal','satellite-radar','lunar','star-survey'].includes(env.kind)){
        const scan=frame*(.001+motion*.004),thermal=env.kind==='satellite-thermal',radar=env.kind==='satellite-radar';
        ctx.save();ctx.globalAlpha=.28;
        if(thermal){const y=(scan*height*1.4)%height;const g=ctx.createLinearGradient(0,y-20,0,y+20);g.addColorStop(0,'rgba(255,191,93,0)');g.addColorStop(.5,'rgba(255,195,104,.35)');g.addColorStop(1,'rgba(255,191,93,0)');ctx.fillStyle=g;ctx.fillRect(0,y-20,width,40);}
        else if(radar){const x=(scan*width*1.2)%width;ctx.fillStyle='rgba(123,205,225,.25)';ctx.fillRect(x-2,0,4,height);}
        else {const y=(scan*height)%height;ctx.fillStyle='rgba(220,232,221,.2)';ctx.fillRect(0,y,width,1);}
        ctx.restore();
      }
      const count=env.kind==='storm'?100:35;
      for(let i=0;i<count;i++){
        const x=(i*83+frame*(.12+motion*.5))%(width+30)-15,y=(i*47+frame*(env.kind==='storm'?1:.15))%height;
        ctx.fillStyle=env.kind==='storm'?'rgba(190,215,224,.20)':'rgba(180,220,230,.12)';
        ctx.fillRect(x,y,env.kind==='storm'?1:3,env.kind==='storm'?9:2);
      }
      if(env.kind==='steam-yard'){
        const travel=(frame*(.28+motion*.86))%(width*1.7)-width*.72,base=height*.72,unit=Math.max(1,Math.min(width,height)/320);
        ctx.save();ctx.translate(travel,0);ctx.fillStyle='#17191a';ctx.strokeStyle='rgba(211,186,143,.72)';ctx.lineWidth=1.2*unit;
        for(let car=0;car<4;car++){const x=car*width*.16;ctx.fillRect(x,base-height*.16,width*.145,height*.13);ctx.strokeRect(x,base-height*.16,width*.145,height*.13);ctx.fillStyle='rgba(230,188,128,.58)';ctx.font=`bold ${Math.max(8,height*.035)}px monospace`;ctx.fillText(car===1?'AFTERTIME / NIGHT SERVICE':'ORACLE YARD',x+width*.012,base-height*.08);ctx.fillStyle='#17191a';for(const wheel of [x+width*.03,x+width*.105]){ctx.beginPath();ctx.arc(wheel,base-height*.025,height*.018,0,Math.PI*2);ctx.fill();ctx.stroke();}}
        const lx=width*.64;ctx.fillRect(lx,base-height*.19,width*.17,height*.16);ctx.strokeRect(lx,base-height*.19,width*.17,height*.16);ctx.fillRect(lx+width*.035,base-height*.27,width*.06,height*.09);ctx.fillRect(lx+width*.02,base-height*.30,width*.09,height*.035);ctx.fillRect(lx+width*.145,base-height*.25,width*.03,height*.06);ctx.beginPath();ctx.ellipse(lx+width*.14,base-height*.03,height*.025,height*.025,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        for(let puff=0;puff<7;puff++){const rise=((frame*.35+puff*13)%95)/95,px=lx+width*.08+Math.sin(frame*.015+puff)*width*.012,py=base-height*.32-rise*height*.3,rad=height*(.012+rise*.045);ctx.beginPath();ctx.arc(px,py,rad,0,Math.PI*2);ctx.fillStyle=`rgba(176,183,179,${.18*(1-rise)})`;ctx.fill();}
        ctx.restore();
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
