(() => {
  'use strict';
  const defaults={on:0,opacity:.75,size:.65,x:.5,y:.5,hue:.5,depth:.55,rotation:.35,glow:.5};
  let p={...defaults},history=[],lastFrame=-1;
  try{const saved=JSON.parse(localStorage.getItem('aftertime-scope-visual')||'null');if(saved)for(const k in p)if(Number.isFinite(saved[k]))p[k]=Math.max(0,Math.min(1,saved[k]));}catch(_){}
  function mount(root){
    if(!root)return;
    const el=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=s;return e;};
    const box=el('section');box.className='mix-console';root.append(box);
    box.append(el('h3','Oscilloscope overlay'),el('p','A perspective trace of the instrument waveform, composited into Stargate.'));
    const check=el('input');check.type='checkbox';check.checked=!!p.on;
    const label=el('label',' ENABLE OVERLAY ');label.prepend(check);box.append(label);
    function save(){try{localStorage.setItem('aftertime-scope-visual',JSON.stringify(p));}catch(_){}}
    check.onchange=()=>{p.on=+check.checked;save();};
    const grid=el('div');grid.className='master-controls';box.append(grid);
    for(const [k,name] of Object.entries({opacity:'OPACITY',size:'SIZE',x:'X POSITION',y:'Y POSITION',hue:'COLOR',depth:'DEPTH',rotation:'PERSPECTIVE',glow:'GLOW'})){
      const l=el('label',name),r=el('input'),o=el('output',Math.round(p[k]*100)+'%');r.type='range';r.min=0;r.max=1;r.step=.01;r.value=p[k];
      r.oninput=()=>{p[k]=+r.value;o.textContent=Math.round(p[k]*100)+'%';save();};l.append(r,o);grid.append(l);
    }
  }
  function draw(c,w,h,{frame,waveform,voices}){
    if(!p.on||p.opacity<=0)return;
    const raw=String(waveform||''),count=Math.min(4,Math.floor(raw.length/32),Math.max(1,+voices||1));
    if(!count)return;
    const traces=[];
    for(let v=0;v<count;v++){
      const a=[];for(let j=0;j<16;j++){const n=parseInt(raw.slice(v*32+j*2,v*32+j*2+2),16);a.push(Number.isFinite(n)?(n-128)/127:0);}traces.push(a);
    }
    if(frame!==lastFrame){history.unshift(traces);if(history.length>18)history.pop();lastFrame=frame;}
    const cx=w*(.1+.8*p.x),cy=h*(.1+.8*p.y),span=w*(.08+.65*p.size),amp=h*(.04+.36*p.size);
    const angle=(p.rotation-.5)*1.1,dx=w*.075*p.depth,dy=h*.13*p.depth;
    c.save();c.globalCompositeOperation='screen';
    for(let z=history.length-1;z>=0;z--){
      const depth=z/18,scale=1-depth*.35;
      for(let v=0;v<history[z].length;v++){
        const a=history[z][v],ox=cx-depth*dx*4+v*dx*.35,oy=cy-depth*dy*4+v*dy*.35;
        const hue=(170+p.hue*190+z*1.5)%360,alpha=p.opacity*(1-depth*.92)*(v? .65:1);
        c.beginPath();
        for(let i=0;i<=120;i++){
          const t=i/120*15,j=Math.min(14,Math.floor(t)),u=t-j;
          const a0=a[Math.max(0,j-1)],a1=a[j],a2=a[j+1],a3=a[Math.min(15,j+2)];
          const val=.5*((2*a1)+(-a0+a2)*u+(2*a0-5*a1+4*a2-a3)*u*u+(-a0+3*a1-3*a2+a3)*u*u*u);
          const xx=(i/120-.5)*span*scale,yy=-val*amp*scale;
          const x=ox+xx*Math.cos(angle)-yy*Math.sin(angle),y=oy+xx*Math.sin(angle)+yy*Math.cos(angle);
          if(!i)c.moveTo(x,y);else c.lineTo(x,y);
        }
        c.strokeStyle='hsla('+hue+',95%,'+(65+20*(1-depth))+'%,'+alpha+')';
        c.lineWidth=(1+2*p.glow)*(1-depth*.65);c.shadowColor=c.strokeStyle;c.shadowBlur=p.glow*14*(1-depth);c.stroke();
      }
    }
    c.restore();
  }
  window.aftertimeScopeVisual={mount,draw};
})();
