/* Per-gesture modulation for the Stargate touch brushes. */
(() => {
  'use strict';
  const sources=['Drag X','Drag Y','Distance','Hold','Pressure','Wheel','Pinch','Twist'];
  const targets=['Size','Power','Time','Hue','Rotation'];
  const routes=[
    {on:true,source:'Distance',target:'Size',amount:.55},
    {on:true,source:'Hold',target:'Power',amount:.35},
    {on:true,source:'Drag X',target:'Hue',amount:.45},
    {on:false,source:'Drag Y',target:'Time',amount:.5},
    {on:true,source:'Wheel',target:'Size',amount:.65},
    {on:true,source:'Pinch',target:'Size',amount:.65},
    {on:true,source:'Twist',target:'Rotation',amount:.8},
    {on:false,source:'Pressure',target:'Power',amount:.5}
  ];
  const points=new Map(),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  let wheelValue=0;
  function pointer(id,x,y,pressure,down){
    const p=points.get(id);
    if(down||!p)points.set(id,{x,y,startX:x,startY:y,dist:0,time:performance.now(),pressure:pressure||.5});
    else{p.dist+=Math.hypot(x-p.x,y-p.y);p.x=x;p.y=y;p.pressure=pressure||.5;}
  }
  function release(id){points.delete(id);if(!points.size)wheelValue=0;}
  function wheel(delta){wheelValue=clamp(wheelValue-delta*.0015,-1,1);return true;}
  function sample(){
    const p=[...points.values()],v=Object.fromEntries(sources.map(k=>[k,0]));
    v.Wheel=wheelValue;
    if(p.length){
      const a=p[0];v['Drag X']=clamp((a.x-a.startX)*2,-1,1);v['Drag Y']=clamp((a.y-a.startY)*2,-1,1);
      v.Distance=clamp(a.dist*2);v.Hold=clamp((performance.now()-a.time)/2500);v.Pressure=clamp(a.pressure);
      if(p.length>1){
        const b=p[1],dx=b.x-a.x,dy=b.y-a.y,sx=b.startX-a.startX,sy=b.startY-a.startY;
        v.Pinch=clamp((Math.hypot(dx,dy)-Math.hypot(sx,sy))*3,-1,1);
        let angle=Math.atan2(dy,dx)-Math.atan2(sy,sx);
        angle=Math.atan2(Math.sin(angle),Math.cos(angle));v.Twist=angle/Math.PI;
      }
    }
    const out=Object.fromEntries(targets.map(k=>[k,0]));
    for(const r of routes)if(r.on)out[r.target]+=v[r.source]*r.amount;
    return out;
  }
  function value(target,base){const v=sample()[target]||0;return target==='Hue'||target==='Rotation'?v:clamp(base+v*.5);}
  function configure(data){
    if(!Array.isArray(data))return;
    data.slice(0,routes.length).forEach((r,i)=>{
      if(!r)return;const t=routes[i];t.on=!!r.on;
      if(sources.includes(r.source))t.source=r.source;if(targets.includes(r.target))t.target=r.target;
      if(Number.isFinite(r.amount))t.amount=clamp(r.amount,-1,1);
    });
  }
  function mount(root){
    const d=document.createElement('details'),s=document.createElement('summary');s.textContent='GESTURE MATRIX';d.append(s);root.append(d);
    const note=document.createElement('small');note.textContent='Drag, hold, roll the wheel, or use two fingers to pinch and twist. Negative amounts invert a route.';d.append(note);
    routes.forEach((r,index)=>{
      const row=document.createElement('div');row.className='mix-buttons';row.dataset.gestureIndex=String(index);
      const on=document.createElement('input');on.type='checkbox';on.checked=r.on;on.setAttribute('aria-label','Enable gesture route');on.onchange=()=>r.on=on.checked;
      const select=(items,key)=>{const el=document.createElement('select');el.setAttribute('aria-label',key);
        for(const n of items){const o=document.createElement('option');o.textContent=n;el.append(o);}el.value=r[key];el.onchange=()=>r[key]=el.value;return el;};
      const amount=document.createElement('input');amount.type='range';amount.min=-1;amount.max=1;amount.step=.01;amount.value=r.amount;amount.setAttribute('aria-label','Route amount');amount.oninput=()=>r.amount=+amount.value;
      row.append(on,select(sources,'source'),select(targets,'target'),amount);d.append(row);
    });
  }
  function randomize(){
    for(const r of routes){r.on=Math.random()<.72;r.source=sources[Math.floor(Math.random()*sources.length)];
      r.target=targets[Math.floor(Math.random()*targets.length)];r.amount=Math.random()*1.8-.9;}
    document.querySelectorAll('[data-gesture-index]').forEach(row=>{
      const r=routes[Number(row.dataset.gestureIndex)];if(!r)return;
      const [on,source,target,amount]=row.querySelectorAll('input,select');
      if(on){on.checked=r.on;source.value=r.source;target.value=r.target;amount.value=r.amount;}
    });
  }
  window.aftertimeGestures={pointer,release,wheel,value,sample,configure,randomize,mount,snapshot:()=>routes.map(r=>({...r}))};
})();
