(() => {
  'use strict';
  const names=['OFF','ION PORTAL','VAPOR','ARC FIELD','LIQUID GLASS','PHOSPHOR HUD','VHS SYNC','FILM GRAIN','LIGHT LEAK','HALFTONE','DUST WAVE'];
  const state={mode:0,amount:.55,speed:.5,blend:'screen',react:true};
  const tau=Math.PI*2;
  const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
  let noiseCanvas,noiseCtx,noiseFrame=-1;
  function noise(t){
    const f=Math.floor(t*12);
    if(f!==noiseFrame){
      noiseFrame=f;
      if(!noiseCanvas){noiseCanvas=document.createElement('canvas');noiseCanvas.width=320;noiseCanvas.height=180;noiseCtx=noiseCanvas.getContext('2d');}
      const im=noiseCtx.createImageData(320,180);
      for(let i=0;i<im.data.length;i+=4){const v=hash(i+f*731)*255;im.data[i]=v;im.data[i+1]=v;im.data[i+2]=v;im.data[i+3]=255;}
      noiseCtx.putImageData(im,0,0);
    }
    return noiseCanvas;
  }
  function draw(ctx,w,h,{frame=0,hue=180,energy=0}={}){
    if(!state.mode||!state.amount)return;
    const t=frame/60*(.15+state.speed*2), e=state.react?Math.max(0,Math.min(1,Number(energy)||0)):0;
    const cx=w/2,cy=h/2,u=Math.min(w,h),a=state.amount;
    ctx.save();ctx.globalAlpha=a;ctx.globalCompositeOperation=state.blend;
    const stroke=(hue2,alpha=.7)=>{ctx.strokeStyle=`hsla(${hue2},85%,65%,${alpha})`;};
    if(state.mode===1){
      for(let i=0;i<24;i++){
        const p=(i/24+t*.09)%1,r=u*(.04+p*.49)*(1+e*.12);
        ctx.beginPath();
        for(let j=0;j<=160;j++){const q=j/160*tau,rr=r*(1+.045*Math.sin(q*8+t*2+p*8)+.025*Math.sin(q*19-t));const x=cx+Math.cos(q)*rr*1.32,y=cy+Math.sin(q)*rr;if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
        stroke(hue+p*65,.15+Math.sin(p*Math.PI)*.55);ctx.lineWidth=1+2*p;ctx.stroke();
      }
    }else if(state.mode===2||state.mode===10){
      for(let i=0;i<65;i++){
        const x=((hash(i+1)*w+t*(12+hash(i+8)*38))%(w+300))-150;
        const y=hash(i+70)*h+Math.sin(t*.7+i*.65)*h*.045;
        const r=(.025+hash(i+150)*.075)*u*(1+e*.2);
        const g=ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,`hsla(${hue+i%4*8},55%,70%,${state.mode===2?.24:.4})`);g.addColorStop(1,`hsla(${hue},55%,50%,0)`);
        ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
      }
    }else if(state.mode===3){
      const tick=Math.floor(t*8);
      for(let k=0;k<4;k++){
        let x=w*(.12+k*.25),y=h*.12;ctx.beginPath();ctx.moveTo(x,y);
        for(let j=1;j<=22;j++){x=w*(.12+k*.25)+(hash(j*13+k*57+tick*37)-.5)*w*.13;y=h*(.12+j*.035);ctx.lineTo(x,y);}
        stroke(hue+35,.6+e*.3);ctx.lineWidth=2+e*4;ctx.shadowColor=`hsl(${hue} 90% 65%)`;ctx.shadowBlur=14;ctx.stroke();
      }
    }else if(state.mode===4){
      for(let i=0;i<18;i++){
        ctx.beginPath();for(let j=0;j<=140;j++){const p=j/140,x=p*w,y=h*(.08+i*.052)+h*(.025+e*.03)*Math.sin(p*17+t*2+i*.37)+h*.02*Math.cos(p*9-t+i*.2);if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
        stroke(hue+i*2,.45);ctx.lineWidth=2;ctx.stroke();
      }
    }else if(state.mode===5){
      stroke(hue,.55);ctx.lineWidth=1;
      for(let x=w*.1;x<w*.95;x+=w*.05){ctx.beginPath();ctx.moveTo(x,h*.12);ctx.lineTo(x,h*.14);ctx.moveTo(x,h*.86);ctx.lineTo(x,h*.88);ctx.stroke();}
      for(let y=h*.2;y<h*.85;y+=h*.07){ctx.beginPath();ctx.moveTo(w*.08,y);ctx.lineTo(w*.1,y);ctx.moveTo(w*.9,y);ctx.lineTo(w*.92,y);ctx.stroke();}
      ctx.font=`${Math.round(u*.022)}px monospace`;ctx.fillStyle=`hsl(${hue} 85% 65%)`;ctx.fillText(`FIELD / ${String(Math.floor(t*10)%10000).padStart(4,'0')}`,w*.1,h*.1);
      ctx.beginPath();ctx.arc(cx,cy,u*.16,0,tau);ctx.moveTo(cx-u*.04,cy);ctx.lineTo(cx+u*.04,cy);ctx.moveTo(cx,cy-u*.04);ctx.lineTo(cx,cy+u*.04);ctx.stroke();
    }else if(state.mode===6||state.mode===7){
      ctx.imageSmoothingEnabled=state.mode===7;ctx.drawImage(noise(t),0,0,w,h);
      if(state.mode===6){ctx.globalAlpha=a*.7;for(let i=0;i<32;i++){const y=((hash(i+2)*h+t*35)%h);ctx.fillStyle=i%3?'#77c9d5':'#e8588e';ctx.fillRect(hash(i+22)*w,y,w*(.02+hash(i+66)*.25),1+i%4);}}
    }else if(state.mode===8){
      const x=w*(.1+.8*(.5+.5*Math.sin(t*.45))),y=h*(.5+.3*Math.cos(t*.32));
      const g=ctx.createRadialGradient(x,y,0,x,y,u*.8);g.addColorStop(0,`hsla(${hue+35},95%,75%,.9)`);g.addColorStop(.4,`hsla(${hue},90%,60%,.4)`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }else if(state.mode===9){
      const gap=Math.max(8,u/75);
      for(let y=0;y<h;y+=gap)for(let x=0;x<w;x+=gap){const r=gap*(.12+.3*(.5+.5*Math.sin(x/w*10+y/h*7+t)));ctx.fillStyle=`hsla(${hue},80%,65%,.65)`;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();}
    }
    ctx.restore();
  }
  function mount(container){
    if(!container)return;
    const row=document.createElement('div');row.className='video-layer';
    function select(label,items,key){const wrap=document.createElement('label');wrap.textContent=label;const el=document.createElement('select');items.forEach(([v,n])=>{const opt=document.createElement('option');opt.value=v;opt.textContent=n;el.append(opt);});el.value=String(state[key]);el.addEventListener('change',()=>{state[key]=key==='mode'?Number(el.value):el.value;});wrap.append(el);row.append(wrap);}
    select('TEXTURE',names.map((n,i)=>[i,n]),'mode');select('BLEND',['screen','lighter','source-over','difference','multiply'].map(n=>[n,n]),'blend');
    for(const key of ['amount','speed']){const label=document.createElement('label');label.textContent=key.toUpperCase();const el=document.createElement('input');el.dataset.textureSetting=key;el.type='range';el.min=0;el.max=1;el.step=.01;el.value=state[key];el.addEventListener('input',()=>{state[key]=Number(el.value);});label.append(el);row.append(label);}
    const label=document.createElement('label');label.textContent='AUDIO REACT';const check=document.createElement('input');check.dataset.textureSetting='react';check.type='checkbox';check.checked=state.react;check.addEventListener('change',()=>{state.react=check.checked;});label.append(check);row.append(label);container.append(row);
  }
  function randomize(){
    state.mode=Math.floor(Math.random()*names.length);state.amount=.2+Math.random()*.7;state.speed=.1+Math.random()*.8;
    state.blend=['screen','lighter','source-over','difference','multiply'][Math.floor(Math.random()*5)];state.react=Math.random()<.75;
    document.querySelectorAll('[data-texture-setting]').forEach(el=>{const key=el.dataset.textureSetting;key==='react'?el.checked=state[key]:el.value=state[key];el.dispatchEvent(new Event(key==='react'?'change':'input'));});
  }
  window.aftertimeTextures={draw,mount,state,randomize};
})();
