(() => {
  'use strict';
  const modes=["OFF", "RIPPLE", "RGB SPLIT", "MIRROR", "TRAILS", "BLOOM", "SCAN", "INVERT", "KALEIDOSCOPE", "LUMA SMEAR", "CHROMA KEY", "LUMA CONTOUR", "TUNNEL", "DATAMOSH", "DOT SCREEN", "BIT PLANES", "SINE GRID", "DIFFERENCE", "PRISM", "FEEDBACK ZOOM", "WAVE FOLD", "LUMA SLICE", "TILE SHIFT", "PHOSPHOR", "BURN DISSOLVE", "PRISM BLUR", "BOX BLUR", "RADIAL BLUR", "DIRECTIONAL BLUR", "FALSE COLOR", "FILM DAMAGE", "LENS GLOW", "SOFT GLOW", "LIGHT RAYS", "CAMERA SHAKE", "VORTEX", "EDGE DETECT", "SHADOW KEY", "STOP MOTION", "MOTION TRAILS", "WARM FILM", "VIGNETTE", "PSYCHEDELIC OVERDRIVE", "VIEWMASTER STEREO REEL"];
  const modeMax=modes.length-1;
  const keys=['vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'];
  const labels=['MODE','AMOUNT','RATE','SCALE','FEEDBACK','AUDIO REACT','MIX','PHASE'];
  const defaults=[0,.65,.35,.5,.55,0,1,.5];
  // MODE, AMOUNT, RATE, SCALE, FEEDBACK, AUDIO REACT, MIX, PHASE
  const presets=[
    ['CLEAN FEED',0,.65,.35,.5,.55,0,1,.5],
    ['TIDAL LENS',1,.72,.25,.62,.4,.2,.85,.5],
    ['CHROMATIC DRIFT',2,.58,.23,.8,.5,.15,.8,.3],
    ['MIRROR ARRAY',8,.85,.16,.63,.3,0,1,.4],
    ['PHOSPHOR MEMORY',23,.72,.3,.45,.85,.45,.85,.5],
    ['LUMA RIBBON',9,.78,.24,.72,.5,.25,.9,.5],
    ['PRISM TRANSMISSION',18,.8,.32,.78,.5,.2,.9,.5],
    ['TAPE AFTERIMAGE',4,.7,.28,.5,.92,.4,.88,.5],
    ['CONTOUR FIELD',11,.72,.2,.56,.3,.3,.88,.5],
    ['WAVE FOLD',20,.85,.38,.7,.45,.25,.9,.5],
    ['DIFFERENCE GHOST',17,.8,.3,.55,.78,.4,.9,.5],
    ['TILE INTERFERENCE',22,.65,.42,.7,.6,.35,.8,.5],
    ['MOLTEN TRANSMISSION',24,.9,.42,.78,.78,.4,.92,.52],
    ['FILM DAMAGE / HALATION',30,.72,.28,.55,.82,.28,.9,.5],
    ['PSYCHEDELIC OVERDRIVE',42,.9,.62,.82,.78,.72,.92,.52],
    ['LUNAR LIGHT STORM',33,.82,.38,.66,.45,.8,.88,.5],
    ['VORTEX AFTERIMAGE',35,.84,.57,.78,.8,.62,.9,.49]
    ,['KALEIDOSCOPE / SPECTRAL WHEEL',8,.86,.35,.68,.42,.32,.92,.5]
    ,['VIEWMASTER / STEREO REEL',43,.78,.2,.52,.4,.12,.94,.5]
  ];
  let source,wet,scratch,history,modeBefore=0;
  function surface(){const el=document.createElement('canvas');el.width=960;el.height=540;return [el,el.getContext('2d')];}
  function init(){if(!source){source=surface();wet=surface();scratch=surface();history=surface();}}
  function effective(values){
    const mask=values.seq_running?parseInt(values.active_mask,16)||0:0;
    return keys.map((key,i)=>Math.max(0,Math.min(1,Math.floor(mask/2**(39+i))%2
      ?(parseInt(String(values.active_locks).slice((39+i)*2,(40+i)*2),16)||0)/255
      :Number(values[key]??defaults[i]))));
  }
  function draw(out,w,h,{values,frame=0,energy=0}={}){
    const [mode,baseAmount,rate,scale,feedback,react,mix,phase]=effective(values||{});
    const lfo=window.aftertimeModulation?.offset(values||{},15)||0;
    const amount=Math.max(0,Math.min(1,baseAmount+lfo));
    const m=Math.round(mode*modeMax);
    if(!m||mix<=0){modeBefore=0;window.aftertimeVideoShader?.reset();return;}
    const gpu=window.aftertimeVideoShader?.draw(out.canvas,{mode:m,amount,rate,scale,feedback,react,phase,energy,frame});
    if(gpu){out.save();out.globalAlpha=mix;out.drawImage(gpu,0,0,w,h);out.restore();modeBefore=m;return;}
    if(window.aftertimeVideoShader?.unavailable){
      const status=document.getElementById('global-fx-status');
      if(status)status.textContent='WebGL unavailable. Advanced effects require WebGL.';
    }
    if(m>7)return;
    init();
    const [src,s]=source,[dst,d]=wet,[tmp,t]=scratch,[hist,hh]=history,W=src.width,H=src.height;
    const a=Math.min(1,amount*(1+react*Math.max(0,Math.min(1,Number(energy)||0))*1.8));
    const time=frame*(.003+rate*.05)+(phase-.5)*Math.PI*2;
    s.globalAlpha=1;s.globalCompositeOperation='source-over';s.drawImage(out.canvas,0,0,W,H);
    d.globalAlpha=1;d.globalCompositeOperation='source-over';d.filter='none';d.clearRect(0,0,W,H);
    if(m===1){
      d.drawImage(src,0,0);
      const zoom=1.02+a*.12,sw=W/zoom,sh=H/zoom,sx=(W-sw)/2,sy=(H-sh)/2;
      for(let y=0;y<H;y+=6){
        const off=Math.sin(y*(.012+scale*.07)+time*2)*a*W*.045;
        d.drawImage(src,sx+Math.max(0,Math.min(W-sw,(W-sw)/2-off)),sy+y/zoom,sw,Math.min(6/zoom,H-sy-y/zoom),0,y,W,Math.min(6,H-y));
      }
    }else if(m===2){
      d.fillStyle='#000';d.fillRect(0,0,W,H);
      const channels=['#ff0000','#00ff00','#0000ff'];
      for(let i=0;i<3;i++){
        t.globalCompositeOperation='source-over';t.drawImage(src,0,0);
        t.globalCompositeOperation='multiply';t.fillStyle=channels[i];t.fillRect(0,0,W,H);
        t.globalCompositeOperation='source-over';
        d.globalCompositeOperation='lighter';d.drawImage(tmp,(i-1)*a*(2+scale*24)*Math.cos(time),0);
      }
      d.globalCompositeOperation='source-over';
    }else if(m===3){
      const tiles=scale>.65?4:2,tw=W/tiles,th=H/2;
      for(let y=0;y<2;y++)for(let x=0;x<tiles;x++){
        d.save();d.translate(x*tw+(x%2?tw:0),y*th+(y%2?th:0));d.scale(x%2?-1:1,y%2?-1:1);
        const crop=Math.max(.25,1-a*.5),cw=W*crop/tiles,ch=H*crop/2;
        d.drawImage(src,(W-cw)/2,(H-ch)/2,cw,ch,0,0,tw,th);d.restore();
      }
      if(a<1){d.globalAlpha=1-a;d.drawImage(src,0,0);d.globalAlpha=1;}
    }else if(m===4){
      if(modeBefore===4){
        const z=1+a*(.005+scale*.035),dx=Math.sin(time)*a*W*.012,dy=Math.cos(time*.7)*a*H*.012;
        d.globalAlpha=Math.min(.97,feedback*a);d.drawImage(hist,(W-W*z)/2+dx,(H-H*z)/2+dy,W*z,H*z);d.globalAlpha=1;
      }
      d.globalAlpha=modeBefore===4?1-Math.min(.97,feedback*a):1;d.drawImage(src,0,0);d.globalAlpha=1;
    }else if(m===5){
      d.drawImage(src,0,0);d.globalCompositeOperation='screen';d.globalAlpha=a;
      d.filter=`blur(${2+scale*28}px) brightness(${1+feedback})`;d.drawImage(src,0,0);d.filter='none';d.globalAlpha=1;d.globalCompositeOperation='source-over';
    }else if(m===6){
      d.drawImage(src,0,0);
      for(let y=0;y<H;y+=4){
        const shift=Math.sin(y*.055+time*3)*a*scale*W*.06;
        d.drawImage(src,0,y,W,Math.min(4,H-y),shift,y,W,Math.min(4,H-y));
        d.fillStyle=`rgba(0,0,0,${a*(.1+feedback*.45)})`;d.fillRect(0,y,W,1+scale);
      }
    }else{
      d.filter='invert(1)';d.drawImage(src,0,0);d.filter='none';
      d.globalAlpha=1-a;d.drawImage(src,0,0);d.globalAlpha=1;
    }
    out.save();out.globalAlpha=mix*(m===2||m===5?a:1);out.drawImage(dst,0,0,w,h);out.restore();
    if(m===4){hh.globalAlpha=1;hh.drawImage(dst,0,0);}
    modeBefore=m;
  }
  function mount(root,values,send){
    if(!root)return;
    const presetLabel=document.createElement('label');presetLabel.textContent='MASTER FX PRESET ';
    const presetSelect=document.createElement('select');presetSelect.setAttribute('aria-label','Master video effects preset');
    const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='CUSTOM / SELECT';presetSelect.append(placeholder);
    presets.forEach(([name],i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;presetSelect.append(o);});
    const apply=document.createElement('button');apply.type='button';apply.textContent='LOAD FX PRESET';
    apply.onclick=()=>{if(presetSelect.value==='')return;const p=presets[Number(presetSelect.value)];
      keys.forEach((key,i)=>{const v=i?p[i+1]:p[1]/modeMax;values[key]=v;send(key,v);});update(values);};
    presetLabel.append(presetSelect);root.append(presetLabel,apply);
    const row=document.createElement('div');row.className='global-fx-grid';
    const controls={};
    keys.forEach((key,i)=>{
      const label=document.createElement('label');label.textContent=labels[i];
      const el=document.createElement(i===0?'select':'input');
      if(i===0){modes.forEach((name,n)=>{const o=document.createElement('option');o.value=String(n/modeMax);o.textContent=name;el.append(o);});}
      else {el.type='range';el.min=0;el.max=1;el.step=.01;}
      const out=document.createElement('output');label.append(el,out);row.append(label);
      el.value=String(i?(values[key]??defaults[i]):Math.round(Number(values[key]??defaults[i])*modeMax)/modeMax);out.textContent=i?Math.round(Number(el.value)*100)+'%':'';
      el.addEventListener(i?'input':'change',()=>{const v=Number(el.value);values[key]=v;send(key,v);out.textContent=i?Math.round(v*100)+'%':'';});
      controls[key]={el,out};
    });
    root.append(row);
    const status=document.createElement('small');status.id='global-fx-status';
    status.textContent='Advanced effects use WebGL. Feedback samples the previous frame.';
    root.append(status);
    mounted={controls};
  }
  let mounted=null;
  function update(values){
    if(!mounted)return;
    keys.forEach((key,i)=>{
      const {el,out}=mounted.controls[key];if(document.activeElement===el)return;
      const v=Number(values[key]??defaults[i]);el.value=String(i?v:Math.round(v*modeMax)/modeMax);
      if(i)out.textContent=Math.round(v*100)+'%';
    });
  }
  window.aftertimeGlobalFx={draw,mount,update,modes};
})();
