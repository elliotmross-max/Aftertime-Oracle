/* Transform browser-owned media before it enters the Stargate effects chain. */
(() => {
  'use strict';
  const defaults={x:.5,y:.5,width:1,height:1,rotation:0,left:0,right:0,top:0,bottom:0,feather:0,opacity:1,hue:0,saturation:1,brightness:1};
  const state={...defaults};
  let surface=null,ctx=null,mask=null,maskKey='';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function sourceSize(source){return [source?.videoWidth||source?.naturalWidth||source?.width||0,source?.videoHeight||source?.naturalHeight||source?.height||0];}
  function render(source,w,h){
    const [sw,sh]=sourceSize(source);if(!sw||!sh)return null;
    if(!surface){surface=document.createElement('canvas');ctx=surface.getContext('2d');}
    if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;maskKey='';}
    const l=clamp(state.left,0,.9),r=clamp(state.right,0,.9-l),t=clamp(state.top,0,.9),b=clamp(state.bottom,0,.9-t);
    const cw=sw*(1-l-r),ch=sh*(1-t-b),dw=w*state.width,dh=h*state.height;
    ctx.clearRect(0,0,w,h);ctx.save();
    ctx.translate(w*state.x,h*state.y);ctx.rotate(state.rotation*Math.PI/180);
    ctx.globalAlpha=state.opacity;ctx.filter='hue-rotate('+state.hue+'deg) saturate('+state.saturation+') brightness('+state.brightness+')';
    // Fit the cropped source inside the transform rectangle.
    const ow=dw,oh=dh,scale=Math.max(dw/cw,dh/ch),visibleW=dw/scale,visibleH=dh/scale;
    ctx.drawImage(source,sw*l+(cw-visibleW)/2,sh*t+(ch-visibleH)/2,visibleW,visibleH,-ow/2,-oh/2,ow,oh);
    ctx.restore();
    if(state.feather>0){
      const key=[w,h,state.x,state.y,state.width,state.height,state.rotation,state.feather].join(',');
      if(key!==maskKey){
        if(!mask)mask=document.createElement('canvas');mask.width=w;mask.height=h;
        const m=mask.getContext('2d');m.translate(w*state.x,h*state.y);m.rotate(state.rotation*Math.PI/180);
        m.fillStyle='white';m.fillRect(-ow/2,-oh/2,ow,oh);
        const fx=ow*state.feather/2,fy=oh*state.feather/2;
        m.globalCompositeOperation='destination-in';
        const horizontal=m.createLinearGradient(-ow/2,0,ow/2,0);
        const vertical=m.createLinearGradient(0,-oh/2,0,oh/2);
        for(const [g,f] of [[horizontal,fx/ow],[vertical,fy/oh]]){
          g.addColorStop(0,'transparent');g.addColorStop(f,'white');g.addColorStop(1-f,'white');g.addColorStop(1,'transparent');
          m.fillStyle=g;m.fillRect(-ow/2,-oh/2,ow,oh);
        }
        maskKey=key;
      }
      ctx.save();ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);ctx.restore();
    }
    return surface;
  }
  function mount(root){
    if(!root)return;
    const box=document.createElement('details');box.className='mix-console';box.open=true;
    const title=document.createElement('summary');title.textContent='MEDIA TRANSFORM';box.append(title);
    const note=document.createElement('p');note.className='source-note';note.textContent='Applies to imported images, local videos and direct video URLs in Stargate. Provider players remain separate.';box.append(note);
    const controls=[['x','X POSITION',0,1,.01],['y','Y POSITION',0,1,.01],['width','WIDTH',.05,2,.01],['height','HEIGHT',.05,2,.01],['rotation','ROTATION',-180,180,1],
      ['left','CROP LEFT',0,.9,.01],['right','CROP RIGHT',0,.9,.01],['top','CROP TOP',0,.9,.01],['bottom','CROP BOTTOM',0,.9,.01],
      ['feather','EDGE FEATHER',0,1,.01],['opacity','OPACITY',0,1,.01],['hue','HUE',-180,180,1],['saturation','SATURATION',0,2,.01],['brightness','BRIGHTNESS',0,2,.01]];
    const grid=document.createElement('div');grid.className='media-transform-grid';const inputs={};
    for(const [key,label,min,max,step] of controls){
      const l=document.createElement('label'),out=document.createElement('output'),input=document.createElement('input');
      l.textContent=label+' ';input.dataset.transformSetting=key;input.type='range';Object.assign(input,{min,max,step,value:state[key]});
      out.textContent=state[key];input.oninput=()=>{state[key]=Number(input.value);out.textContent=input.value;};
      inputs[key]=[input,out];l.append(out,input);grid.append(l);
    }
    const move=document.createElement('button');move.type='button';move.textContent='DRAG ON PREVIEW: OFF';
    let dragging=null,enabled=false;const field=document.getElementById('field');
    function position(e){
      const r=field.getBoundingClientRect(),ratio=field.width/field.height;
      let w=r.width,h=r.height,x=r.left,y=r.top;
      if(w/h>ratio){const nw=h*ratio;x+=(w-nw)/2;w=nw;}else{const nh=w/ratio;y+=(h-nh)/2;h=nh;}
      return [(e.clientX-x)/w,(e.clientY-y)/h];
    }
    move.onclick=()=>{enabled=!enabled;move.textContent='DRAG ON PREVIEW: '+(enabled?'ON':'OFF');move.setAttribute('aria-pressed',String(enabled));};
    if(field){
      field.addEventListener('pointerdown',e=>{if(!enabled)return;const [x,y]=position(e);dragging={id:e.pointerId,dx:state.x-x,dy:state.y-y};field.setPointerCapture(e.pointerId);e.preventDefault();e.stopImmediatePropagation();},true);
      field.addEventListener('pointermove',e=>{if(!dragging||dragging.id!==e.pointerId)return;const [x,y]=position(e);
        state.x=clamp(x+dragging.dx,0,1);state.y=clamp(y+dragging.dy,0,1);
        for(const k of ['x','y']){inputs[k][0].value=state[k];inputs[k][1].textContent=state[k].toFixed(2);}
        e.preventDefault();e.stopImmediatePropagation();},true);
      for(const type of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(type,e=>{if(dragging?.id===e.pointerId){dragging=null;e.stopImmediatePropagation();}},true);
    }
    const reset=document.createElement('button');reset.textContent='RESET TRANSFORM';reset.onclick=()=>{Object.assign(state,defaults);for(const [k,[i,o]] of Object.entries(inputs)){i.value=state[k];o.textContent=state[k];}};
    box.append(grid,move,reset);root.append(box);
  }
  function randomize(){
    state.x=.15+Math.random()*.7;state.y=.15+Math.random()*.7;state.width=.45+Math.random()*1.15;state.height=.45+Math.random()*1.15;
    state.rotation=Math.round(Math.random()*360-180);state.left=Math.random()*.35;state.right=Math.random()*.35;state.top=Math.random()*.35;state.bottom=Math.random()*.35;
    state.feather=Math.random()*.45;state.opacity=.35+Math.random()*.65;state.hue=Math.round(Math.random()*360-180);state.saturation=.35+Math.random()*1.55;state.brightness=.4+Math.random()*1.4;
    document.querySelectorAll('[data-transform-setting]').forEach(el=>{const k=el.dataset.transformSetting;el.value=state[k];});
  }
  window.aftertimeMediaTransform={state,render,mount,randomize};
})();
