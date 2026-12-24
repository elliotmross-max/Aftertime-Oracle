/* Low-resolution acquisition overlay. Burn-through reveals the live canvas underneath. */
(() => {
  'use strict';
  let canvas,ctx,mask,mctx,im,field,sparks,last=-1;
  const W=384,H=216,seed=Math.random()*10000,art=Math.floor(Math.random()*3);
  function init(){
    canvas=document.getElementById('boot-effects');if(!canvas)return false;
    canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d');
    mask=document.createElement('canvas');mask.width=W;mask.height=H;mctx=mask.getContext('2d');im=mctx.createImageData(W,H);
    field=new Float32Array(W*H);sparks=Array.from({length:48},()=>({x:Math.random()*W,y:Math.random()*H,v:Math.random()*2+1}));
    // Several scales of deterministic value noise form an irregular burn edge.
    const hash=(x,y)=>{const n=Math.sin((x+seed)*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
    function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
      const sx=u*u*(3-2*u),sy=v*v*(3-2*v);
      return (hash(a,b)*(1-sx)+hash(a+1,b)*sx)*(1-sy)+(hash(a,b+1)*(1-sx)+hash(a+1,b+1)*sx)*sy;}
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const dx=(x-W*.5)/W,dy=(y-H*.5)/H;
      field[y*W+x]=Math.min(1,Math.hypot(dx,dy)*.75+noise(x/42,y/42)*.24+noise(x/12,y/12)*.12+noise(x/4,y/4)*.05);
    }
    return true;
  }
  function draw(progress,now,noiseCanvas){
    if(!ctx&&!init())return;
    const frame=Math.floor(now/32);if(frame===last)return;last=frame;
    ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#090b0b';ctx.fillRect(0,0,W,H);
    if(noiseCanvas)ctx.drawImage(noiseCanvas,0,0,W,H);
    // Alternate optical fields give the acquisition several visual characters.
    if(art!==2){
      ctx.save();ctx.globalCompositeOperation='screen';
      for(let i=0;i<18;i++){
        ctx.beginPath();
        for(let j=0;j<=64;j++){
          const u=j/64,x=u*W,y=H*.5+(i-8.5)*7+
            Math.sin(u*(art?15:8)+now*.0012+i*.21)*(art?12:23);
          j?ctx.lineTo(x,y):ctx.moveTo(x,y);
        }
        ctx.strokeStyle=art?'rgba(132,151,255,.23)':'rgba(91,221,196,.22)';
        ctx.lineWidth=1+(i%3)*.35;ctx.stroke();
      }ctx.restore();
    }
    for(let i=0;i<(art===2?13:4);i++){
      const x=((i*73+now*(.008+i%3*.003))%(W+130))-65;
      const y=H*.5+Math.sin(now*.001+i*2.7)*H*.42;
      const r=24+(i%4)*12,g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(135,145,139,.33)');g.addColorStop(.55,'rgba(70,83,81,.20)');g.addColorStop(1,'rgba(30,38,38,0)');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    const burn=Math.max(0,Math.min(1,(progress-.74)/.26));
    const threshold=-.12+burn*1.22,d=im.data;
    for(let i=0;i<field.length;i++){
      const dist=field[i]-threshold,edge=Math.max(0,1-Math.abs(dist)/.035),j=i*4;
      d[j]=art===2?255:Math.round(85+110*edge);d[j+1]=art===2?Math.round(110+120*edge):Math.round(165+75*edge);d[j+2]=art===2?Math.round(32+100*edge):245;
      d[j+3]=dist<0?0:Math.round(255*Math.min(1,dist/.025));
    }
    mctx.putImageData(im,0,0);ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-over';
    for(let i=0;i<field.length;i++){
      const dist=field[i]-threshold,j=i*4,edge=Math.max(0,1-Math.abs(dist)/.022);
      d[j]=art===2?255:120;d[j+1]=art===2?Math.round(90+150*edge):220;d[j+2]=art===2?Math.round(30+95*edge):255;d[j+3]=Math.round(edge*210);
    }
    mctx.putImageData(im,0,0);ctx.drawImage(mask,0,0);
    // Hot, rising gases along the advancing char line.
    const heat=Math.max(0,Math.min(1,(progress-.48)/.48));
    if(art===2&&heat>0&&heat<1){
      const strength=Math.sin(heat*Math.PI);
      ctx.save();
      for(let i=0;i<34;i++){
        const life=(heat*1.7+i*.137)%1;
        const x=((i*83.7)%W)+Math.sin(now*.002+i)*8+life*12;
        const y=H*.5+Math.sin(i*2.4)*H*.36-life*38;
        const r=5+life*24,smoke=ctx.createRadialGradient(x,y,0,x,y,r);
        smoke.addColorStop(0,'rgba(112,105,94,'+(strength*(1-life)*.42)+')');
        smoke.addColorStop(1,'rgba(35,39,38,0)');
        ctx.fillStyle=smoke;ctx.fillRect(x-r,y-r,r*2,r*2);
      }
      ctx.globalCompositeOperation='lighter';
      for(let i=0;i<65;i++){
        const x=(i*47.3)%W,base=H*.5+Math.sin(i*1.8+heat*3)*H*.31;
        const flicker=.55+.45*Math.sin(now*.018+i*2.1);
        const h=(4+(i%7)*2)*flicker*strength,w=2+(i%3);
        const glow=ctx.createLinearGradient(x,base-h,x,base);
        glow.addColorStop(0,'rgba(255,64,12,0)');
        glow.addColorStop(.5,'rgba(255,100,18,'+(strength*.75)+')');
        glow.addColorStop(1,'rgba(255,218,119,'+strength+')');
        ctx.fillStyle=glow;ctx.beginPath();ctx.moveTo(x-w,base);
        ctx.quadraticCurveTo(x-w*2,base-h*.5,x+Math.sin(now*.012+i)*w,base-h);
        ctx.quadraticCurveTo(x,base-h*.4,x+w,base);ctx.closePath();ctx.fill();
      }
      ctx.restore();
    }
    window.aftertimeIdentity?.draw(progress,now);
    for(const s of sparks){
      const t=(now*.0007*s.v+s.x*.01)%1,x=(s.x+t*35)%W,y=(s.y-t*35+H)%H;
      ctx.strokeStyle='rgba(255,174,77,'+((1-progress)*(.25+.7*(1-t)))+')';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3*s.v,y+2*s.v);ctx.stroke();
    }
  }
  window.aftertimeBoot={draw};
})();
