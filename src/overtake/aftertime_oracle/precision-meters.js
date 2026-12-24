/* High resolution display of DSP peak, RMS and held peak in centi-dB. */
(() => {
  'use strict';
  const clamp=x=>Math.max(-90,Math.min(12,x));
  const position=db=>Math.max(0,Math.min(1,(db+60)/60));
  const text=db=>db<=-89.99?'−∞':db.toFixed(1);
  function mount(parent,label){
    const wrap=document.createElement('div');wrap.className='precision-meter';
    const canvas=document.createElement('canvas');canvas.width=32;canvas.height=240;
    canvas.setAttribute('role','meter');canvas.setAttribute('aria-label',label);
    canvas.setAttribute('aria-valuemin','-60');canvas.setAttribute('aria-valuemax','0');
    const read=document.createElement('output');read.textContent='−∞ dB';
    wrap.append(canvas,read);parent.append(wrap);
    let target=[-90,-90,-90],shown=[-90,-90,-90],last=performance.now(),clipUntil=0;
    const ctx=canvas.getContext('2d');
    function tick(now){
      if(!canvas.isConnected)return;
      const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
      for(let i=0;i<3;i++)shown[i]=target[i]>shown[i]?target[i]:Math.max(target[i],shown[i]-dt*(i===2?25:55));
      const h=canvas.height,w=canvas.width,top=4,bottom=h-4,span=bottom-top;
      const y=db=>bottom-position(db)*span;
      ctx.fillStyle='#101918';ctx.fillRect(0,0,w,h);
      const g=ctx.createLinearGradient(0,bottom,0,top);
      g.addColorStop(0,'#28a77a');g.addColorStop(.70,'#99d467');g.addColorStop(.90,'#f0ba5f');g.addColorStop(.97,'#ff604e');g.addColorStop(1,'#ff3939');
      ctx.fillStyle=g;ctx.globalAlpha=.42;ctx.fillRect(2,y(shown[0]),w-4,bottom-y(shown[0]));
      ctx.globalAlpha=1;ctx.fillRect(5,y(shown[1]),w-10,bottom-y(shown[1]));
      ctx.strokeStyle='#74827c';ctx.lineWidth=1;
      for(const db of [0,-3,-6,-12,-18,-24,-36,-48,-60]){
        ctx.beginPath();ctx.moveTo(0,y(db));ctx.lineTo(db%12===0?w:5,y(db));ctx.stroke();
      }
      if(shown[2]>-60){ctx.fillStyle='#ffe4a1';ctx.fillRect(1,y(shown[2]),w-2,2);}
      ctx.fillStyle=now<clipUntil?'#ff523e':'#34433d';ctx.fillRect(1,0,w-2,3);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return values=>{
      if(values.length!==3||!values.every(Number.isFinite))return;
      target=values.map(v=>clamp(v/100));
      if(target[2]>=0)clipUntil=performance.now()+1000;
      read.textContent=text(target[2])+' dB';
      read.title='Peak '+text(target[0])+' dBFS · RMS '+text(target[1])+' dBFS · Hold '+text(target[2])+' dBFS';
      canvas.setAttribute('aria-valuenow',String(Math.max(-60,Math.min(0,target[0]))));
    };
  }
  function decode(raw){
    const rows=String(raw||'').split('|').map(row=>row.split(',').map(Number));
    return rows.length===6&&rows.every(row=>row.length===3&&row.every(Number.isFinite))?rows:null;
  }
  window.aftertimePrecisionMeters={mount,decode};
})();
