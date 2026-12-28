(() => {
  'use strict';
  const state={view:'off',speed:.5,figures:0,pose:'walk',opacity:.8};
  const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
  function draw(ctx,w,h,{frame=0,hue=180,energy=0}={}){
    const t=frame/60*(.1+state.speed*2),e=Math.max(0,Math.min(1,Number(energy)||0));
    ctx.save();ctx.globalAlpha=state.opacity;
    if(state.view!=='off'){
      const cx=w*(.5+.012*Math.sin(t*1.7)*(1+e)),hy=h*.53;
      const road=(p,side)=>[cx+side*w*(.012+p*.65),hy+(h-hy)*p*p];
      ctx.beginPath();ctx.moveTo(...road(0,-1));ctx.lineTo(...road(1,-1));ctx.lineTo(...road(1,1));ctx.lineTo(...road(0,1));ctx.closePath();
      const g=ctx.createLinearGradient(0,hy,0,h);g.addColorStop(0,'rgba(55,65,70,.18)');g.addColorStop(1,'rgba(18,24,28,.88)');ctx.fillStyle=g;ctx.fill();
      for(let i=0;i<32;i++){
        const p=((i/32+t*.13)%1),q=Math.min(1,p+.009+p*.014);
        for(const side of [-1,0,1]){
          const a=road(p,side*.92),b=road(q,side*.92);
          ctx.strokeStyle=side?'rgba(210,220,208,.66)':'rgba(237,191,98,.8)';ctx.lineWidth=1+p*7;
          ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
        }
      }
      for(let i=0;i<34;i++){
        const p=(i/34+t*.13)%1,side=i%2?-1:1,x=cx+side*w*(.018+p*.72),y=hy+(h-hy)*p*p;
        ctx.strokeStyle='rgba(185,202,189,.5)';ctx.lineWidth=1+p*5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-p*h*.09);ctx.stroke();
      }
      if(state.view==='bike'){
        ctx.strokeStyle='rgba(12,20,23,.9)';ctx.lineWidth=w*.014;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(w*.22,h*.91);ctx.quadraticCurveTo(w*.32,h*.80,w*.5,h*.91);ctx.quadraticCurveTo(w*.68,h*.80,w*.78,h*.91);ctx.moveTo(w*.5,h*.91);ctx.lineTo(w*.5,h);ctx.stroke();
      }else{
        ctx.fillStyle='rgba(12,19,24,.86)';ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,h*.9);ctx.quadraticCurveTo(cx,h*.77,w,h*.9);ctx.lineTo(w,h);ctx.fill();
        ctx.strokeStyle='rgba(111,194,194,.65)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(w*.34,h*1.06,h*.16,Math.PI,Math.PI*2);ctx.stroke();
      }
    }
    for(let i=0;i<state.figures;i++){
      const x=w*(.12+hash(i+17)*.76),y=h*(.67+hash(i+40)*.29),s=h*(.045+hash(i+11)*.075);
      const phase=t*3+i*1.9,walk=state.pose==='walk',pose=walk?Math.sin(phase):0;
      ctx.strokeStyle=`hsla(${hue+i*9},38%,23%,.95)`;ctx.fillStyle=`hsla(${hue+i*9},32%,20%,.95)`;ctx.lineCap='round';
      ctx.beginPath();ctx.arc(x,y-s*.88,s*.105,0,Math.PI*2);ctx.fill();
      ctx.lineWidth=s*.21;ctx.beginPath();ctx.moveTo(x,y-s*.73);ctx.lineTo(x,y-s*.42);ctx.stroke();
      ctx.lineWidth=s*.075;ctx.beginPath();
      ctx.moveTo(x,y-s*.69);ctx.lineTo(x-s*(.17+pose*.10),y-s*.48);ctx.lineTo(x-s*(.19+pose*.13),y-s*.31);
      ctx.moveTo(x,y-s*.69);ctx.lineTo(x+s*(.17-pose*.10),y-s*.48);ctx.lineTo(x+s*(.19-pose*.13),y-s*.31);
      ctx.moveTo(x,y-s*.42);ctx.lineTo(x-s*(.10-pose*.13),y-s*.2);ctx.lineTo(x-s*(.14-pose*.18),y);
      ctx.moveTo(x,y-s*.42);ctx.lineTo(x+s*(.10+pose*.13),y-s*.2);ctx.lineTo(x+s*(.14+pose*.18),y-s*.025*Math.abs(pose));ctx.stroke();
    }
    ctx.restore();
  }
  function mount(root){
    if(!root)return;
    const row=document.createElement('div');row.className='video-layer';
    function select(label,items,key,number=false){const l=document.createElement('label');l.textContent=label;const el=document.createElement('select');el.dataset.presenceSetting=key;for(const [v,n] of items){const o=document.createElement('option');o.value=v;o.textContent=n;el.append(o);}el.value=String(state[key]);el.onchange=()=>{state[key]=number?Number(el.value):el.value;};l.append(el);row.append(l);}
    select('VIEWPOINT',[['off','OFF'],['bike','BICYCLE / POV'],['drive','DRIVING / POV']],'view');
    select('FIGURES',Array.from({length:6},(_,i)=>[i,String(i)]),'figures',true);
    select('POSE',[['walk','WALK'],['still','STILL']],'pose');
    for(const key of ['speed','opacity']){const l=document.createElement('label');l.textContent=key.toUpperCase();const el=document.createElement('input');el.dataset.presenceSetting=key;el.type='range';el.min=0;el.max=1;el.step=.01;el.value=state[key];el.oninput=()=>{state[key]=Number(el.value);};l.append(el);row.append(l);}
    root.append(row);
  }
  function randomize(){
    state.view=['off','bike','drive'][Math.floor(Math.random()*3)];state.speed=Math.random();state.figures=Math.floor(Math.random()*6);
    state.pose=Math.random()<.5?'walk':'still';state.opacity=.25+Math.random()*.7;
    document.querySelectorAll('[data-presence-setting]').forEach(el=>{const key=el.dataset.presenceSetting;el.value=state[key];el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input'));});
  }
  window.aftertimePresence={draw,mount,state,randomize};
})();
