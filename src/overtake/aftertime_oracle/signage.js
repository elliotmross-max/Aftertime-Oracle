/* Procedural title treatments. All rendering stays inside the captured canvas. */
(() => {
  'use strict';
  const styles=[['plain','Plain title'],['neon','Neon tube'],['broken','Failing neon'],['marquee','Vintage cinema marquee'],['cinema','Cinematic title'],['smoke','Smoke signals'],['cartoon','Illustrated smoke']];
  const state={style:'plain',flicker:.65,wear:.35,atmosphere:.55,rate:.45};
  let cache=null,layer,ctx;
  function mount(root){
    if(!root)return;
    const box=document.createElement('fieldset');box.className='signage-controls';
    const legend=document.createElement('legend');legend.textContent='SIGNAGE / TITLE FX';box.append(legend);
    const label=document.createElement('label');label.textContent='TREATMENT ';
    const select=document.createElement('select');select.dataset.signageSetting='style';
    for(const [value,name] of styles){const o=document.createElement('option');o.value=value;o.textContent=name;select.append(o);}
    select.value=state.style;select.onchange=()=>{state.style=select.value;cache=null;};label.append(select);box.append(label);
    for(const [key,name] of [['flicker','FLICKER'],['wear','WEAR'],['atmosphere','SMOKE / HALO'],['rate','ANIMATION RATE']]){
      const l=document.createElement('label'),i=document.createElement('input'),out=document.createElement('output');
      l.textContent=name+' ';i.dataset.signageSetting=key;i.type='range';i.min=0;i.max=1;i.step=.01;i.value=state[key];
      const update=()=>{state[key]=Number(i.value);out.textContent=Math.round(state[key]*100)+'%';};
      i.oninput=update;update();l.append(i,out);box.append(l);
    }
    const hint=document.createElement('small');hint.textContent='Type a title above. Treatments appear in the preview and recordings.';box.append(hint);root.append(box);
  }
  function random(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  function hash(s){let h=2166136261;for(const ch of s){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
  function makeMask(title,font,size,spacing,width,height,pad){
    const key=[title,font,size,spacing,width,height,pad].join('|');
    if(cache?.key===key)return cache;
    const mask=document.createElement('canvas');mask.width=width;mask.height=height;
    const c=mask.getContext('2d',{willReadFrequently:true});c.font=font;c.textBaseline='middle';c.fillStyle='#fff';
    let x=pad;for(const ch of Array.from(title)){c.fillText(ch,x,height/2);x+=c.measureText(ch).width+spacing;}
    const data=c.getImageData(0,0,width,height).data,points=[],rng=random(hash(title));
    for(let i=0;i<Math.min(3500,width*height/3);i++){
      const xx=Math.floor(rng()*width),yy=Math.floor(rng()*height);
      if(data[(yy*width+xx)*4+3]>140)points.push([xx,yy,rng(),rng()]);
    }
    cache={key,mask,points};return cache;
  }
  function draw(target,w,h,frame,energy,title){
    if(state.style==='plain')return false;
    if(!title.text.trim()||title.opacity<=0)return true;
    if(!layer){layer=document.createElement('canvas');ctx=layer.getContext('2d');}
    const c=ctx,t=frame*(.002+state.rate*.035),chars=Array.from(title.text);
    let size=28+title.size*130;
    const cinema=state.style==='cinema'||state.style==='marquee';
    const family=cinema?'Georgia, "Times New Roman", serif':title.font.startsWith('ATUser')?JSON.stringify(title.font)+', sans-serif':JSON.stringify(title.font)+', system-ui';
    const font=()=>`${title.italic?'italic ':''}${title.weight} ${size}px ${family}`;
    const measure=document.createElement('canvas').getContext('2d');measure.font=font();
    let spacing=title.tracking*size*.22+(cinema?size*.045:0);
    const width=()=>chars.reduce((n,ch)=>n+measure.measureText(ch).width,0)+Math.max(0,chars.length-1)*spacing;
    let tw=width();if(tw>w*.82){const k=w*.82/tw;size*=k;spacing*=k;measure.font=font();tw=width();}
    const pad=Math.ceil(size*.42+24),lw=Math.ceil(tw+pad*2),lh=Math.ceil(size*2.6+pad);
    if(layer.width!==lw||layer.height!==lh){layer.width=lw;layer.height=lh;}
    c.clearRect(0,0,lw,lh);
    const glyph=makeMask(title.text,font(),size,spacing,lw,lh,pad);
    const cx=lw/2,cy=lh/2,base=title.color,rng=random(hash(title.text));
    function letters(action){
      c.font=font();c.textBaseline='middle';c.textAlign='left';let x=pad;
      chars.forEach((ch,i)=>{const cw=c.measureText(ch).width;action(ch,x,cy,i,cw);x+=cw+spacing;});
    }
    if(state.style==='neon'||state.style==='broken'){
      const broken=state.style==='broken';
      for(let i=0;i<1;i++){
        // Dim backing tube remains visible during a power failure.
        c.lineJoin='round';c.lineWidth=Math.max(2,size*.075);c.strokeStyle='#292b34';
        letters((ch,x,y)=>c.strokeText(ch,x,y));
      }
      letters((ch,x,y,i)=>{
        const phase=Math.sin(t*(3+(i%3))+i*7.31)+.45*Math.sin(t*19+i*2.2);
        const drop=broken&&((i*13+7)%11<Math.ceil(state.wear*5));
        const level=Math.max(.04,Math.min(1,1-(drop?.78:0)-state.flicker*Math.max(0,phase-.32)*.85));
        c.save();c.globalAlpha=level;c.strokeStyle=base;c.shadowColor=base;c.shadowBlur=12+state.atmosphere*35;
        c.lineWidth=Math.max(2,size*.055);c.strokeText(ch,x,y);
        c.shadowBlur=4;c.lineWidth=Math.max(1,size*.022);c.strokeStyle='#fff2e4';c.strokeText(ch,x,y);c.restore();
      });
    }else if(state.style==='smoke'||state.style==='cartoon'){
      const cartoon=state.style==='cartoon';
      // Advected translucent puffs rise from sampled points inside the glyphs.
      for(const [x,y,a,b] of glyph.points.slice(0,650)){
        const age=(a+t*.095)%1,xx=x+Math.sin(t*.8+b*18+age*5)*age*size*.25,
          yy=y-age*size*(.35+state.atmosphere*1.3),r=size*(.025+age*.10)*(0.7+b*.6);
        c.globalAlpha=(1-age)*(.14+state.atmosphere*.25);
        if(cartoon){c.fillStyle=base;c.strokeStyle='#26333b';c.lineWidth=Math.max(1,size*.012);c.beginPath();c.arc(xx,yy,r,0,Math.PI*2);c.fill();c.stroke();}
        else {const g=c.createRadialGradient(xx,yy,0,xx,yy,r);g.addColorStop(0,base);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(xx-r,yy-r,r*2,r*2);}
      }
      c.globalAlpha=1;c.save();c.globalAlpha=cartoon?.8:.48;c.fillStyle=base;c.globalCompositeOperation='source-over';
      // Tint the cached glyph alpha without affecting the surrounding field.
      if(!glyph.tint||glyph.tintColor!==base){
        const tint=document.createElement('canvas');tint.width=lw;tint.height=lh;const tc=tint.getContext('2d');
        tc.drawImage(glyph.mask,0,0);tc.globalCompositeOperation='source-in';tc.fillStyle=base;tc.fillRect(0,0,lw,lh);
        glyph.tint=tint;glyph.tintColor=base;
      }
      c.drawImage(glyph.tint,0,0);c.restore();
    }else if(state.style==='marquee'){
      const left=pad-size*.20,right=lw-left,top=cy-size*.68,bottom=cy+size*.68;
      c.fillStyle='#261c19';c.strokeStyle='#be8b4d';c.lineWidth=Math.max(2,size*.035);
      c.fillRect(left,top,right-left,bottom-top);c.strokeRect(left,top,right-left,bottom-top);
      const count=Math.max(4,Math.floor((right-left)/(size*.20)));
      for(let i=0;i<=count;i++)for(const yy of [top+size*.07,bottom-size*.07]){
        const xx=left+(right-left)*i/count,lit=1-state.flicker*.65*(.5+.5*Math.sin(t*5+i*2));
        c.save();c.globalAlpha=lit;c.shadowColor='#ffbd62';c.shadowBlur=state.atmosphere*16;c.fillStyle='#ffe3a4';
        c.beginPath();c.arc(xx,yy,Math.max(1.5,size*.027),0,Math.PI*2);c.fill();c.restore();
      }
      c.fillStyle=base;letters((ch,x,y)=>c.fillText(ch,x,y));
    }else{
      const gradient=c.createLinearGradient(0,cy-size*.5,0,cy+size*.5);
      gradient.addColorStop(0,'#fff5d8');gradient.addColorStop(.35,base);gradient.addColorStop(.56,'#75644e');gradient.addColorStop(1,base);
      c.fillStyle=gradient;c.shadowColor='#08080e';c.shadowBlur=8+state.atmosphere*18;c.shadowOffsetY=size*.035;
      letters((ch,x,y)=>c.fillText(ch,x,y));c.shadowBlur=0;c.shadowOffsetY=0;
    }
    // Small deterministic chips and scratches age the title without random frame noise.
    if(state.wear>0&&state.style!=='smoke'&&state.style!=='cartoon'){
      c.save();c.globalCompositeOperation='destination-out';c.fillStyle='#000';
      for(let i=0;i<Math.floor(state.wear*180);i++){
        const x=pad+rng()*tw,y=cy+(rng()-.5)*size;
        c.globalAlpha=.18+rng()*.6;c.fillRect(x,y,1+rng()*size*.045,1+rng()*size*.012);
      }c.restore();
    }
    let x=w*title.x,y=h*title.y;
    if(title.motion==='DRIFT'){x+=Math.sin(t*.38)*w*.08;y+=Math.cos(t*.3)*h*.035;}
    if(title.motion==='SCROLL')x=((x+frame*3)%(w*1.7))-w*.35;
    target.save();target.globalAlpha=title.opacity;const scale=title.react?1+Math.max(0,Math.min(1,Number(energy)||0))*.18:1;target.translate(x,y);target.scale(scale,scale);target.drawImage(layer,-cx,-cy);target.restore();return true;
  }
  function randomize(){state.style=styles[1+Math.floor(Math.random()*(styles.length-1))][0];state.flicker=Math.random();state.wear=Math.random();state.atmosphere=Math.random();state.rate=Math.random();cache=null;
    document.querySelectorAll('[data-signage-setting]').forEach(el=>{const k=el.dataset.signageSetting;el.value=state[k];});}
  window.aftertimeSignage={mount,draw,state,randomize};
})();
