/* Thermal acquisition and granular wordmark disintegration. */
(() => {
  'use strict';
  const W=640,H=360;
  let canvas,ctx,image,title,signature,last=-1;
  const bootSeed=Math.floor(Math.random()*1000000),palette=Math.floor(Math.random()*3);
  const mark=new Image();let markReady=false;
  mark.onload=()=>{markReady=true;if(ctx)signature=stencil('signature');last=-1;};
  mark.src='./moongriffin-mark.png';
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  function stencil(kind){
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.fillStyle='#fff';g.strokeStyle='#fff';g.textAlign='center';g.textBaseline='middle';
    function text(str,y,size,spacing){
      g.font='700 '+size+'px Arial, sans-serif';
      const widths=[...str].map(ch=>g.measureText(ch).width);
      let x=(W-widths.reduce((a,b)=>a+b,0)-spacing*(str.length-1))/2;
      g.textAlign='left';[...str].forEach((ch,i)=>{g.fillText(ch,x,y);x+=widths[i]+spacing;});g.textAlign='center';
    }
    if(kind==='title'){
      // An original orbital eye emblem for the Oracle instrument.
      g.lineWidth=2;
      for(const r of [22,29,34]){
        g.beginPath();g.arc(W/2,105,r,.15,Math.PI*1.88);g.stroke();
      }
      g.beginPath();g.moveTo(291,105);g.quadraticCurveTo(320,76,349,105);
      g.quadraticCurveTo(320,134,291,105);g.stroke();
      g.beginPath();g.arc(320,105,7,0,Math.PI*2);g.fill();
      for(let i=0;i<8;i++){const a=i*Math.PI/4;g.fillRect(319+39*Math.cos(a),104+39*Math.sin(a),2,2);}
      // The opening emblem carries no second copy of the wordmark.
    }else{
      text('AFTERTIME ORACLE',105,32,2);
      text('from',142,15,2);
      if(markReady){const width=550,height=width*mark.naturalHeight/mark.naturalWidth;g.drawImage(mark,(W-width)/2,159,width,height);}
      else text('MOONGRIFFIN',205,40,3);

    }
    const data=g.getImageData(0,0,W,H).data,points=[];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const a=data[(y*W+x)*4+3];if(a<35)continue;
      const hash=Math.sin(x*127.1+y*311.7)*43758.5453;
      const grain=(hash-Math.floor(hash)+bootSeed/1000000)%1;
      const turbulence=clamp(.5+.22*Math.sin(x*.061+y*.041)+.16*Math.sin(x*.13-y*.09)+.12*(grain-.5));
      points.push([x,y,a/255,grain,turbulence]);
    }
    return points;
  }
  function init(){
    canvas=document.getElementById('boot-identity');if(!canvas)return false;
    canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d');
    image=ctx.createImageData(W,H);title=stencil('title');signature=stencil('signature');return true;
  }
  function draw(progress,now){
    if(!ctx&&!init())return;
    const tick=Math.floor(now/32);if(tick===last)return;last=tick;
    ctx.clearRect(0,0,W,H);
    const out=image.data;out.fill(0);
    const sparks=[];
    function paint(points,reveal,burn,fade){
      if(reveal<=0||fade<=0)return;
      for(const [x,y,alpha,grain,terrain] of points){
        const sweep=points===signature&&reveal>=.99?1:clamp((reveal*1.55-.15)-y/H*.48+terrain*.19);
        if(sweep<=0)continue;
        if(points===signature&&reveal>=.99&&burn===0&&fade===1){
          const j=(y*W+x)*4,colors=[[195,239,220],[255,199,120],[180,220,255]][palette];
          out[j]=colors[0];out[j+1]=colors[1];out[j+2]=colors[2];out[j+3]=Math.round(255*alpha);continue;
        }
        const front=burn*1.35-.12;
        const distance=terrain*.72+grain*.28-front;
        if(distance<-.13&&burn>0)continue;
        const edge=burn>0?clamp(1-Math.abs(distance)/.14):0;
        const broken=burn>0?clamp(distance/.10):1;
        const drift=burn>0?clamp(-distance/.13):0;
        const row=Math.sin(y*.105+now*.009)*2.4+Math.sin(y*.032-now*.005)*3;
        const curl=burn*burn,rx=x-W*.5,ry=y-H*.5,angle=curl*(1.1+terrain*2.2);
        const xx=Math.round(W*.5+rx*Math.cos(angle)-ry*Math.sin(angle)+row*(points===signature?.18+edge*2:.45+edge*2)+drift*(9+grain*24)+curl*22);
        const yy=Math.round(H*.5+rx*Math.sin(angle)+ry*Math.cos(angle)+Math.sin(x*.047+now*.006)*1.6-drift*grain*14-curl*26);
        if(xx<0||xx>=W||yy<0||yy>=H)continue;
        const isSignature=points===signature;
        const scan=isSignature?.94+.06*Math.sin(y*.9-now*.014):.72+.28*Math.sin(y*.9-now*.014);
        const heat=clamp(sweep*.65+terrain*.23+scan*.12);
        const j=(yy*W+xx)*4;
        out[j]=Math.round(70+185*heat+40*edge);
        out[j+1]=Math.round(130+120*heat-85*edge);
        out[j+2]=Math.round(150+105*heat-155*edge);
        out[j+3]=Math.max(out[j+3],Math.round(255*alpha*fade*sweep*(burn>0?Math.max(broken,drift*grain*.6):1)*scan));
        if(edge>.6&&grain>.985)sparks.push([xx,yy,grain]);
      }
    }
    paint(title,smooth((progress-.245)/.19),clamp((progress-.48)/.18),1-smooth((progress-.61)/.07));
    // Hold the signature nearly opaque for roughly 1.5 seconds.
    paint(signature,smooth((progress-.56)/.08),clamp((progress-.88)/.12),1-smooth((progress-.96)/.04));
    if(progress>.245){ctx.putImageData(image,0,0);}
    if(sparks.length){
      ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='#ffab58';
      for(const [x,y,g] of sparks){ctx.fillRect(x+Math.sin(now*.02+x)*4,y-3-g*4,1.5,1.5);}
      ctx.restore();
    }
    if((progress>.48&&progress<.72)||progress>.87){
      const p=progress>.87?clamp((progress-.87)/.13):clamp((progress-.48)/.24);
      const strength=Math.sin(p*Math.PI);
      ctx.save();ctx.globalCompositeOperation='screen';
      for(let i=0;i<48;i++){
        const life=(i*.137+p*1.5)%1;
        const x=W*.5+Math.sin(i*2.4+life*5+p*3)*(12+life*92)+life*26;
        const y=H*.61-life*H*.43;
        const r=5+life*25;
        const smoke=ctx.createRadialGradient(x,y,0,x,y,r);
        smoke.addColorStop(0,'rgba(139,150,145,'+(strength*(1-life)*.20)+')');
        smoke.addColorStop(1,'rgba(65,74,71,0)');
        ctx.fillStyle=smoke;ctx.fillRect(x-r,y-r,r*2,r*2);
      }
      ctx.restore();
    }
    if(progress>.88){
      const t=clamp((progress-.88)/.12);ctx.save();ctx.globalCompositeOperation='lighter';
      for(let i=0;i<220;i++){
        const x=(i*97.13)%W,y=(i*53.71)%H;
        ctx.fillStyle='rgba(255,155,73,'+((1-t)*.55)+')';
        ctx.fillRect(x+Math.sin(i+t*6)*t*18,y-t*(8+i%22),1+(i%3)*.4,1);
      }ctx.restore();
    }
  }
  window.aftertimeIdentity={draw};
})();
