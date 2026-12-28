(() => {
  'use strict';
  const modes=['RIPPLE','LENS','PLASMA BRUSH','INTERFERENCE','ORBIT','PUSH','PULL','TWIST','STRETCH X','STRETCH Y','MIRROR LENS','SMEAR','SHEAR',...(window.aftertimeActions?.modes||[])];
  const settings={radius:.5,strength:.65,decay:.55};
  const value=k=>window.aftertimeVideoMod?.value('touch_'+k,settings[k])??settings[k];
  const selected=()=>Math.round((window.aftertimeVideoMod?.value('touch_mode',mode/Math.max(1,modes.length-1))??(mode/Math.max(1,modes.length-1)))*(modes.length-1));
  const points=new Map(), marks=[];
  let mode=0,canvas=null,scratch=null,context=null;
  const limit=240,life=[1100,800,1800,1300,1600,1100,1100,1400,1100,1100,1000,1500,1200];
  function add(id,x,y,pressure,down,selectedMode=selected()){
    window.aftertimeGestures?.pointer(id,x,y,pressure,down);
    window.aftertimePaintbrush?.input(id,x,y,pressure,down);
    if(selectedMode>=13){window.aftertimeActions?.input(id,x,y,pressure,down,selectedMode-13);points.set(id,{x,y,time:performance.now(),pressure});return;}
    const now=performance.now(),p=points.get(id);
    if(down||!p||now-p.time>25){
      marks.push({x,y,px:p?.x??x,py:p?.y??y,time:now,pressure:Math.max(.25,pressure||.5),mode:selectedMode});
      if(marks.length>limit)marks.splice(0,marks.length-limit);
    }
    points.set(id,{x,y,time:now,pressure:pressure||.5});
  }
  function release(id){window.aftertimeGestures?.release(id);window.aftertimePaintbrush?.release(id);points.delete(id);window.aftertimeActions?.release(id);}
  function inject(id,x,y,pressure,down,selectedMode=selected()){add('popup-'+id,x,y,pressure,down,selectedMode);}
  function mount(el){
    canvas=el;const select=document.getElementById('touch-mode');
    if(select){modes.forEach((m,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=m;if(i===13+24){const g=document.createElement('optgroup');g.label='Dissolves';select.append(g);g.append(o);}else if(i>13+24){select.lastElementChild.append(o);}else select.append(o);});select.onchange=()=>{mode=Number(select.value);marks.length=0;};}
    const locate=e=>{const r=el.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];};
    let remote=null;try{if(document.body.classList.contains('capture-mode'))remote=window.opener?.aftertimeTouch;}catch(_){}
    el.addEventListener('pointerdown',e=>{e.preventDefault();const [x,y]=locate(e);el.setPointerCapture(e.pointerId);if(remote)remote.inject(e.pointerId,x,y,e.pressure,true);else add(e.pointerId,x,y,e.pressure,true);});
    el.addEventListener('pointermove',e=>{if(!el.hasPointerCapture(e.pointerId))return;const [x,y]=locate(e);if(remote)remote.inject(e.pointerId,x,y,e.pressure,false);else add(e.pointerId,x,y,e.pressure,false);});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(remote)remote.release(e.pointerId);else release(e.pointerId);});
    el.addEventListener('wheel',e=>{
      if(window.aftertimeGestures?.wheel(e.deltaY*(e.deltaMode===1?16:1)))e.preventDefault();
    },{passive:false});
    document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='m'&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){mode=(mode+1)%modes.length;marks.length=0;if(select)select.value=String(mode);}});
  }
  function mountSettings(root){
    if(!root)return;
    for(const [key,name] of [['radius','TOUCH RADIUS'],['strength','TOUCH STRENGTH'],['decay','TRAIL DURATION']]){
      const l=document.createElement('label'),i=document.createElement('input'),o=document.createElement('output');
      l.textContent=name+' ';i.dataset.touchSetting=key;i.type='range';i.min=0;i.max=1;i.step=.01;i.value=settings[key];
      const refresh=()=>o.textContent=Math.round(settings[key]*100)+'%';
      i.oninput=()=>{settings[key]=Number(i.value);refresh();};refresh();l.append(i,o);root.append(l);
    }
    const note=document.createElement('small');note.textContent='Choose a touch effect above the preview, then drag across the field. Pen pressure changes the brush size.';root.append(note);window.aftertimePaintbrush?.mount(root);window.aftertimeActions?.mount(root);window.aftertimeTouchPresets?.mount(root);
  }
  function distort(ctx,w,h,m,age,frame){
    if(!canvas)return;
    if(!scratch){scratch=document.createElement('canvas');scratch.width=960;scratch.height=540;context=scratch.getContext('2d');}
    if(!distort.copied){context.drawImage(ctx.canvas,0,0,960,540);distort.copied=true;}
    const x=m.x*w,y=m.y*h,dx=(m.x-m.px)*w,dy=(m.y-m.py)*h;
    const r=Math.min(w,h)*(.025+value('radius')*.17)*(.6+m.pressure*.7)*(1+age*.35);
    const a=(1-age)*value('strength');
    ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=a;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
    ctx.translate(x,y);
    if(m.mode===5)ctx.translate(dx*5,dy*5);
    if(m.mode===6)ctx.scale(1+a*.65,1+a*.65);
    if(m.mode===7)ctx.rotate(a*(.65+age*1.5));
    if(m.mode===8)ctx.scale(1+a*1.2,1);
    if(m.mode===9)ctx.scale(1,1+a*1.2);
    if(m.mode===10)ctx.scale(-1,1);
    if(m.mode===11)ctx.translate(-dx*7-a*r*.35,-dy*7);
    if(m.mode===12)ctx.transform(1,0,a*.85,1,0,0);
    ctx.drawImage(scratch,-x,-y,w,h);ctx.restore();
  }
  function draw(ctx,w,h,{frame=0,link=null}={}){
    window.aftertimeActions?.draw(ctx,w,h);
    window.aftertimePaintbrush?.draw(ctx,w,h,{frame,link});
    if(!marks.length)return;
    const now=performance.now(),unit=Math.min(w,h);
    while(marks.length&&now-marks[0].time>3600)marks.shift();
    distort.copied=false;
    ctx.save();ctx.globalCompositeOperation='screen';
    let copied=false;
    for(let i=0;i<marks.length;i++){
      const m=marks[i],age=(now-m.time)/(life[m.mode]*(.35+value('decay')*1.4));if(age>=1)continue;
      if(m.mode>=5){if(i>=marks.length-8)distort(ctx,w,h,m,age,frame);continue;}
      const a=1-age,x=m.x*w,y=m.y*h,px=m.px*w,py=m.py*h;
      const size=unit*(.015+m.pressure*.035+age*.11);
      if(m.mode===1&&age<.65&&canvas&&i>=marks.length-8){
        if(!scratch){scratch=document.createElement('canvas');scratch.width=960;scratch.height=540;context=scratch.getContext('2d');}
        if(!copied){context.drawImage(canvas,0,0,960,540);copied=true;}
        ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=a*.8;
        ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.clip();
        for(let row=-12;row<=12;row++){
          const yy=y+row*size/12,shift=Math.sin(row*.5+frame*.14)*size*.22*a;
          const sy=Math.max(0,Math.min(539,yy/h*540));
          const sx=Math.max(0,Math.min(959,(x-size+shift)/w*960));
          const sw=Math.min(960-sx,2*size/w*960);
          if(sw>0)ctx.drawImage(scratch,sx,sy,sw,1,x-size,yy,sw/960*w,size/12+1);
        }ctx.restore();
      }
      ctx.globalAlpha=a*(m.mode===2?.65:.8);ctx.strokeStyle=m.mode===3?'#e6af74':'#75e7d0';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=1.5+2*a;
      ctx.beginPath();
      if(m.mode===0||m.mode===1){ctx.arc(x,y,Math.max(2,size),0,Math.PI*2);ctx.stroke();}
      else if(m.mode===2){ctx.lineCap='round';ctx.lineWidth=unit*.016*a;ctx.moveTo(px,py);ctx.lineTo(x+.1,y+.1);ctx.stroke();}
      else if(m.mode===3){for(let j=0;j<3;j++){ctx.moveTo(x-size,y+(j-1)*size*.35);ctx.lineTo(x+size,y+(j-1)*size*.35);}ctx.stroke();}
      else {const t=frame*.08+i;ctx.ellipse(x,y,size,size*.48,t,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(x+Math.cos(t)*size,y+Math.sin(t)*size,Math.max(2,size*.1),0,Math.PI*2);ctx.fill();}
    }
    for(const p of points.values()){ctx.globalAlpha=.9;ctx.strokeStyle='#e1f9dc';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x*w,p.y*h,unit*.012,0,Math.PI*2);ctx.stroke();}
    ctx.restore();
  }
  function configure(config){
    if(!config||typeof config!=='object')return;
    if(Number.isInteger(config.mode)&&config.mode>=0&&config.mode<modes.length){
      mode=config.mode;const select=document.getElementById('touch-mode');if(select)select.value=String(mode);
    }
    for(const k of Object.keys(settings))if(Number.isFinite(config[k]))settings[k]=Math.max(0,Math.min(1,config[k]));
    if(config.action)window.aftertimeActions?.configure(config.action);
    if(config.paintbrush)window.aftertimePaintbrush?.configure(config.paintbrush);
    if(config.burn)window.aftertimeDissolve?.configure(config.burn);
    if(config.gestures)window.aftertimeGestures?.configure(config.gestures);
    document.querySelectorAll('[data-touch-setting]').forEach(i=>{const k=i.dataset.touchSetting;i.value=settings[k];i.dispatchEvent(new Event('input'));});
    marks.length=0;
  }
  function snapshot(){return {mode,...settings,action:{...window.aftertimeActions?.settings},paintbrush:window.aftertimePaintbrush?.snapshot(),burn:{...window.aftertimeDissolve?.settings},gestures:window.aftertimeGestures?.snapshot()};}
  window.aftertimeTouch={modes,settings,mount,mountSettings,draw,inject,configure,snapshot,release:id=>release('popup-'+id)};
})();
