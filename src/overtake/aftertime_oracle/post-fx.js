(() => {
  'use strict';
  const modes=['OFF','BURN DISSOLVE','GAUSSIAN BLUR','BOX BLUR','RADIAL BLUR','TILT SHIFT',
    'FALSE COLOR','FILM GRAIN','HALATION','GLOW','LIGHT RAYS','CAMERA SHAKE','VORTEX',
    'EDGE DETECT','LUMA KEY','STOP MOTION','MOTION TRAILS','SEPIA','VIGNETTE'];
  const ids=[0,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41];
  const state={mode:0,amount:.5,rate:.35,scale:.5,feedback:.45,mix:1,beatSync:false};
  let gpu,shot,shotCtx,previous=-1,started=0,seconds=0,playing=false,renderUI;
  const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
  function trigger(){started=performance.now();playing=true;state.amount=0;previous=-1;renderUI?.();}
  function capture(canvas){
    if(!shot){shot=document.createElement('canvas');shotCtx=shot.getContext('2d');}
    shot.width=960;shot.height=540;shotCtx.drawImage(canvas,0,0,960,540);
  }
  function draw(ctx,w,h,{frame=0,energy=0}={}){
    if(!state.mode||!state.mix){previous=state.mode;return;}
    if(previous!==state.mode){capture(ctx.canvas);gpu?.reset();previous=state.mode;}
    if(playing){
      const clock=window.aftertimeVisualAutomation?.clock(),now=performance.now();
      const duration=state.beatSync?60000/(clock?.bpm||120)*4:Math.max(.25,8*(1-state.rate));
      state.amount=clamp((now-started)/duration);if(state.amount>=1)playing=false;
      renderUI?.();
    }
    gpu||=window.aftertimeCreateVideoShader?.();
    const clock=window.aftertimeVisualAutomation?.clock();
    const time=state.beatSync&&clock?.running?clock.beat:undefined;
    const result=gpu?.draw(ctx.canvas,{mode:ids[state.mode],amount:state.amount,rate:state.rate,scale:state.scale,
      feedback:state.feedback,phase:state.reveal?1:0,react:0,energy,frame,time,snapshot:state.mode===1?shot:null});
    if(result){ctx.save();ctx.globalAlpha=state.mix;ctx.drawImage(result,0,0,w,h);ctx.restore();return;}
    // Canvas fallback for burn and common optical filters when WebGL is unavailable.
    if(state.mode===1&&shot){
      const mask=document.createElement('canvas');mask.width=192;mask.height=108;const m=mask.getContext('2d');
      const im=m.createImageData(192,108),a=im.data,cut=1.15-state.amount*1.3;
      for(let y=0;y<108;y++)for(let x=0;x<192;x++){
        const n=(Math.sin(x*.13+Math.sin(y*.16)*3)+Math.cos(y*.19+x*.08)+Math.sin(x*.41-y*.27)+3)/6;
        const i=(y*192+x)*4;a[i]=255;a[i+1]=125;a[i+2]=35;a[i+3]=Math.abs(n-cut)<.045?180:0;
      }
      m.putImageData(im,0,0);
      const layer=document.createElement('canvas');layer.width=192;layer.height=108;const l=layer.getContext('2d');
      l.drawImage(shot,0,0,192,108);
      const pix=l.getImageData(0,0,192,108);
      for(let y=0;y<108;y++)for(let x=0;x<192;x++){
        const n=(Math.sin(x*.13+Math.sin(y*.16)*3)+Math.cos(y*.19+x*.08)+Math.sin(x*.41-y*.27)+3)/6;
        pix.data[(y*192+x)*4+3]=n<cut?255:0;
      }
      l.putImageData(pix,0,0);ctx.save();ctx.globalAlpha=state.mix;ctx.drawImage(layer,0,0,w,h);ctx.drawImage(mask,0,0,w,h);ctx.restore();
    }else{
      const filters={2:'blur('+state.amount*16+'px)',3:'blur('+state.amount*10+'px)',6:'saturate('+ (1+state.amount*3)+')',9:'brightness('+(1+state.amount)+')',17:'sepia('+state.amount+')',18:'brightness('+ (1-state.amount*.25)+')'};
      if(filters[state.mode]){const tmp=document.createElement('canvas');tmp.width=960;tmp.height=540;const g=tmp.getContext('2d');g.drawImage(ctx.canvas,0,0,960,540);ctx.save();ctx.globalAlpha=state.mix;ctx.filter=filters[state.mode];ctx.drawImage(tmp,0,0,w,h);ctx.restore();}
    }
  }
  function mount(root){
    if(!root)return;
    root.innerHTML='<p class="source-note">Global finishing processes the complete Stargate field. Burn captures the current frame and reveals the live field.</p><div class="visual-seq-tools" data-post-controls></div>';
    const row=root.querySelector('[data-post-controls]'),sel=document.createElement('select');sel.setAttribute('aria-label','Global finishing effect');
    modes.forEach((name,i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;sel.append(o);});sel.value=state.mode;
    sel.onchange=()=>{state.mode=Number(sel.value);playing=false;previous=-1;};row.append(sel);
    const outputs=[];
    for(const [key,label] of [['amount','AMOUNT'],['rate','RATE'],['scale','SCALE'],['feedback','FEEDBACK'],['mix','MIX']]){
      const l=document.createElement('label'),i=document.createElement('input'),o=document.createElement('output');
      l.textContent=label+' ';i.type='range';i.min=0;i.max=1;i.step=.01;i.value=state[key];
      const update=()=>o.textContent=Math.round(state[key]*100)+'%';
      i.oninput=()=>{state[key]=clamp(i.value);if(key==='amount')playing=false;update();};l.append(i,o);row.append(l);outputs.push([key,i,o]);update();
    }
    const sync=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=state.beatSync;check.onchange=()=>state.beatSync=check.checked;sync.append(check,document.createTextNode(' BEAT SYNC'));row.append(sync);
    const target=document.createElement('label'),reveal=document.createElement('input');reveal.type='checkbox';reveal.checked=Boolean(state.reveal);
    reveal.onchange=()=>state.reveal=reveal.checked;target.append(reveal,document.createTextNode(' REVEAL LIVE INSTEAD OF CHAR'));row.append(target);
    const go=document.createElement('button');go.textContent='CAPTURE / BURN';go.onclick=()=>{state.mode=1;sel.value=1;trigger();};row.append(go);
    renderUI=()=>{for(const [key,i,o] of outputs){i.value=state[key];o.textContent=Math.round(state[key]*100)+'%';}};
  }
  window.aftertimePostFx={draw,mount};
})();
