/* Original procedural scene transitions for Stargate. */
(() => {
  'use strict';
  const W=240,H=135;
  let mask,maskCtx,layer,layerCtx,field,pixels,seed=0;
  const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
  function hash(x,y,s){
    let n=Math.imul(x+101,374761393)^Math.imul(y+37,668265263)^Math.imul(s+13,1274126177);
    n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
  }
  function noise(x,y,s){
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    const f=u*u*(3-2*u),g=v*v*(3-2*v);
    return (hash(a,b,s)*(1-f)+hash(a+1,b,s)*f)*(1-g)
      +(hash(a,b+1,s)*(1-f)+hash(a+1,b+1,s)*f)*g;
  }
  function prepare(s,mode){
    if(!mask){
      mask=document.createElement('canvas');mask.width=W;mask.height=H;
      maskCtx=mask.getContext('2d');pixels=maskCtx.createImageData(W,H);
      layer=document.createElement('canvas');layerCtx=layer.getContext('2d');
      field=new Float32Array(W*H);
    }
    seed=s;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const u=x/(W-1),v=y/(H-1),i=y*W+x;
      if(mode==='iris')field[i]=clamp(Math.hypot((u-.5)*1.35,v-.5)/.84);
      else{
        const coarse=noise(u*5,v*4,s),fine=noise(u*23,v*17,s+1);
        field[i]=clamp(u*.48+coarse*.36+fine*.12+hash(x,y,s)*.04);
      }
    }
    // Normalize the reveal field so both endpoints are reached.
    let lo=1,hi=0;for(const v of field){lo=Math.min(lo,v);hi=Math.max(hi,v);}
    for(let i=0;i<field.length;i++)field[i]=(field[i]-lo)/Math.max(.001,hi-lo);
  }
  function draw(ctx,w,h,previous,progress,mode,energy=0,s=1){
    const p=clamp(progress);
    if(p<=0){ctx.drawImage(previous,0,0,w,h);return;}
    if(p>=1)return;
    if(mode==='fade'){ctx.save();ctx.globalAlpha=1-p;ctx.drawImage(previous,0,0,w,h);ctx.restore();return;}
    const fieldSeed=(s|0)+(mode==='iris'?100000:0);
    if(!mask||seed!==fieldSeed)prepare(fieldSeed,mode);
    const edge=.025+clamp(energy)*.07;
    const data=pixels.data;
    for(let i=0;i<field.length;i++){
      const t=clamp((field[i]-(p*(1+2*edge)-edge)+edge)/(2*edge));
      const a=t*t*(3-2*t),j=i*4;
      data[j]=255;data[j+1]=255;data[j+2]=255;data[j+3]=Math.round(a*255);
    }
    maskCtx.putImageData(pixels,0,0);
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
    layerCtx.clearRect(0,0,w,h);layerCtx.globalCompositeOperation='source-over';
    layerCtx.drawImage(previous,0,0,w,h);
    layerCtx.globalCompositeOperation='destination-in';layerCtx.drawImage(mask,0,0,w,h);
    layerCtx.globalCompositeOperation='source-over';ctx.drawImage(layer,0,0);
  }
  window.aftertimeFieldTransition={draw};
})();
