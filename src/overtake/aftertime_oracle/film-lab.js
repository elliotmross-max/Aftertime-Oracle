(() => {
  'use strict';
  const presets={
    'Off':{},'Fine 35mm':{grain:.22,size:.2},'16mm grain':{grain:.5,size:.55,weave:.12},
    'Super 8':{grain:.72,size:.8,weave:.55,dust:.5,leak:.35},'Silver nitrate':{grain:.6,size:.55,dust:.65,scratch:.7,flicker:.4},
    'Expired stock':{grain:.5,size:.65,leak:.7,flicker:.5},'Push process':{grain:.85,size:.45,halation:.4},
    'Bleach bypass':{grain:.38,size:.35,halation:.25},'Projector gate':{weave:.8,dust:.5,scratch:.4,flicker:.55},
    'Archival dust':{dust:.85,scratch:.5,grain:.2},'Hairline scratches':{scratch:.9,dust:.3},
    'Halation bloom':{halation:.8,grain:.18},'Burning frame':{leak:.9,flicker:.3,grain:.3},
    'CRT raster':{scan:.8,noise:.3},'VHS tracking':{scan:.55,noise:.55,weave:.4},
    'Broadcast snow':{noise:.9,scan:.25},'Chromatic noise':{noise:.65,grain:.3},
    'Digital sensor':{noise:.2,grain:.15},'Analog interference':{noise:.55,scan:.6,flicker:.3}
  };
  const effects=['grain','size','dust','scratch','weave','flicker','leak','halation','scan','noise'];
  const state={preset:'Off',amount:.7,speed:.5,react:false,...Object.fromEntries(effects.map(k=>[k,0]))};
  const hash=n=>{const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a);};
  let grainCanvas,grainCtx,grainKey='',source,sourceCtx;
  function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function grain(t,size,color){
    const frame=Math.floor(t*12),w=Math.round(640-size*440),h=Math.round(w*9/16),key=[frame,w,color].join(':');
    if(key!==grainKey){
      if(!grainCanvas){grainCanvas=surface(w,h);grainCtx=grainCanvas.getContext('2d');}
      if(grainCanvas.width!==w){grainCanvas.width=w;grainCanvas.height=h;}
      const im=grainCtx.createImageData(w,h),p=im.data;
      for(let i=0;i<p.length;i+=4){const n=hash(i+frame*701)*255;p[i]=n;p[i+1]=color?hash(i+frame*809)*255:n;p[i+2]=color?hash(i+frame*907)*255:n;p[i+3]=255;}
      grainCtx.putImageData(im,0,0);grainKey=key;
    }
    return grainCanvas;
  }
  function draw(c,w,h,{frame=0,energy=0}={}){
    const a=Math.min(1,state.amount*(1+(state.react?energy*.6:0)));if(!a||!effects.some(k=>k!=='size'&&state[k]>0))return;
    const t=frame/60*(.15+state.speed*2),tick=Math.floor(t*12);
    c.save();
    if(state.weave>0||state.halation>0){
      if(!source){source=surface(960,540);sourceCtx=source.getContext('2d');}
      sourceCtx.drawImage(c.canvas,0,0,960,540);
      if(state.weave>0){const z=1+state.weave*.025*a,dx=Math.sin(t*19)*w*.006*state.weave*a,dy=Math.cos(t*15)*h*.006*state.weave*a;
        c.drawImage(source,(w-w*z)/2+dx,(h-h*z)/2+dy,w*z,h*z);}
      if(state.halation>0){c.globalCompositeOperation='screen';c.globalAlpha=a*state.halation*.38;c.filter='blur('+Math.max(2,w*.006)+'px) sepia(.5)';c.drawImage(source,0,0,w,h);c.filter='none';}
    }
    if(state.grain>0||state.noise>0){
      c.globalCompositeOperation='soft-light';c.globalAlpha=a*Math.max(state.grain,state.noise)*.8;
      c.imageSmoothingEnabled=state.grain>0;c.drawImage(grain(t,state.size,state.noise>state.grain),0,0,w,h);
    }
    c.globalCompositeOperation='source-over';
    if(state.dust>0){
      c.globalAlpha=a*state.dust*.8;
      for(let i=0;i<60;i++){const n=i+tick*83,x=hash(n+1)*w,y=hash(n+19)*h,r=(.4+hash(n+37)*2)*w/960;
        c.fillStyle=i%4?'#342b2d':'#e6dcca';c.beginPath();c.ellipse(x,y,r,r*(.4+hash(n+8)),0,0,Math.PI*2);c.fill();}
    }
    if(state.scratch>0){c.globalAlpha=a*state.scratch*.65;c.lineWidth=Math.max(1,w/1200);
      for(let i=0;i<5;i++){const x=hash(i+Math.floor(t*2)*37)*w;c.strokeStyle=i%2?'#d4cbbb':'#392e36';c.beginPath();c.moveTo(x,0);c.lineTo(x+Math.sin(t*4+i)*w*.002,h);c.stroke();}}
    if(state.scan>0){c.globalAlpha=a*state.scan*.65;c.fillStyle='#11121a';const step=Math.max(3,h/220);for(let y=0;y<h;y+=step)c.fillRect(0,y,w,step*.32);}
    if(state.leak>0){c.globalCompositeOperation='screen';c.globalAlpha=a*state.leak;
      const x=w*(.5+.65*Math.sin(t*.22)),y=h*(.5+.4*Math.cos(t*.31)),r=w*.75,g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(255,100,45,.8)');g.addColorStop(.45,'rgba(218,38,72,.24)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);}
    if(state.flicker>0){c.globalCompositeOperation='source-over';c.globalAlpha=a*state.flicker*(.04+.04*Math.sin(t*28)+hash(tick)*.06);c.fillStyle='#08070a';c.fillRect(0,0,w,h);}
    c.restore();
  }
  function mount(root){
    if(!root)return;const select=document.createElement('select'),label=document.createElement('label');label.textContent='FILM STOCK';label.append(select);root.append(label);
    for(const name of Object.keys(presets)){const o=document.createElement('option');o.value=name;o.textContent=name;select.append(o);}
    const sliders={};
    select.onchange=()=>{state.preset=select.value;for(const key of effects){state[key]=presets[state.preset][key]||0;sliders[key].value=state[key];}};
    for(const key of ['amount','speed',...effects]){
      const l=document.createElement('label');l.textContent=key.toUpperCase();const i=document.createElement('input');i.type='range';i.min=0;i.max=1;i.step=.01;i.value=state[key];
      i.oninput=()=>{state[key]=Number(i.value);};l.append(i);root.append(l);sliders[key]=i;
    }
    const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=state.react;i.onchange=()=>state.react=i.checked;l.append(i,document.createTextNode('AUDIO REACT'));root.append(l);
  }
  window.aftertimeFilm={draw,mount};
})();
