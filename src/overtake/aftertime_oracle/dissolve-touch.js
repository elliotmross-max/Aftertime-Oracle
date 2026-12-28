/* Local, time-limited procedural dissolves painted over the Stargate field. */
(() => {
  'use strict';
  const modes=['BURN DISSOLVE','EMBER DISSOLVE','ASH DISSOLVE','INK DISSOLVE','FROST DISSOLVE','PIXEL DISSOLVE','LIQUID DISSOLVE','SPECTRAL DISSOLVE'];
  const settings={spread:.65,edge:.45,smoke:.55,returnTime:.65};
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const colors=[
    [[37,19,12],[255,92,19],[255,225,130]],
    [[42,13,19],[230,45,20],[255,174,74]],
    [[31,32,34],[125,122,115],[218,206,183]],
    [[20,15,39],[104,47,160],[217,110,238]],
    [[14,38,53],[42,173,222],[193,246,255]],
    [[20,26,33],[45,190,161],[174,255,202]],
    [[13,35,39],[28,151,146],[149,238,198]],
    [[27,14,48],[122,61,218],[246,160,255]]
  ];
  const W=320,H=180,N=256,noise=new Float32Array(N*N),field=new Float32Array(W*H),marks=[];
  function hash(x,y){let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
  function value(x,y){
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
    const a=hash(ix,iy)*(1-u)+hash(ix+1,iy)*u,b=hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u;
    return a*(1-v)+b*v;
  }
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)noise[y*N+x]=value(x/20,y/20)*.55+value(x/7,y/7)*.3+value(x/2.5,y/2.5)*.15;
  let canvas,ctx,image,last=0,serial=0;
  function stroke(x,y,mode,pressure=.5){
    const now=performance.now(),prev=marks[marks.length-1];
    if(prev&&prev.mode===mode&&now-prev.time<45&&Math.hypot(x-prev.x,y-prev.y)<.025)return;
    marks.push({x:clamp(x),y:clamp(y),mode,time:now,pressure:clamp(pressure||.5,.2,1),seed:serial++});
    if(marks.length>28)marks.shift();
  }
  function draw(out,w,h,brush){
    if(!marks.length)return;
    const now=performance.now(),life=(1.3+settings.returnTime*4)*(0.45+brush.decay*1.4);
    while(marks.length&&(now-marks[0].time)/1000>life)marks.shift();
    if(!marks.length)return;
    if(!canvas){canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d');image=ctx.createImageData(W,H);}
    if(now-last>32||!last){
      last=now;field.fill(-10);const mode=marks[marks.length-1].mode,ageFade=new Float32Array(W*H);
      for(const m of marks){
        if(m.mode!==mode)continue;
        const age=clamp((now-m.time)/1000/life),grow=1-Math.pow(1-age,2.2);
        const radius=(.025+brush.radius*.13)*(.6+m.pressure*.6)*(0.25+grow*(1.2+settings.spread*3));
        const cx=m.x*W,cy=m.y*H,rx=radius*H;
        const x0=Math.max(0,Math.floor(cx-rx*1.8)),x1=Math.min(W-1,Math.ceil(cx+rx*1.8));
        const y0=Math.max(0,Math.floor(cy-rx*1.8)),y1=Math.min(H-1,Math.ceil(cy+rx*1.8));
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const i=y*W+x,n=noise[((y+Math.floor(now*.008))&255)*N+((x+m.seed*7)&255)];
          let d=Math.hypot(x-cx,y-cy)/Math.max(1,rx);
          if(mode===3)d+=Math.sin(y*.12+now*.002)*.15;
          if(mode===5)d=Math.hypot(Math.floor((x-cx)/4)*4,Math.floor((y-cy)/4)*4)/Math.max(1,rx);
          if(mode===6)d+=Math.sin(x*.09+now*.003+y*.06)*.22;
          const f=1-d+(n-.5)*1.2;
          if(f>field[i]){field[i]=f;ageFade[i]=1-clamp((age-.56)/.44);}
        }
      }
      const data=image.data,[char,hot,bright]=colors[mode]||colors[0],edge=.035+settings.edge*.18;
      for(let i=0;i<W*H;i++){
        const f=field[i],a=ageFade[i],k=i*4;
        if(f<-.32||!a){data[k+3]=0;continue;}
        let c=char,alpha=clamp(f*9)*a*brush.strength;
        if(f>=-edge&&f<edge){const v=1-Math.abs(f)/edge;c=v>.62?bright:hot;alpha=clamp(v)*a*brush.strength;}
        else if(f<0){c=[112,112,112];alpha=clamp((f+.32)/.32)*settings.smoke*a*.38;}
        data[k]=c[0];data[k+1]=c[1];data[k+2]=c[2];data[k+3]=Math.round(clamp(alpha)*255);
      }
      ctx.putImageData(image,0,0);
    }
    out.save();out.globalCompositeOperation='source-over';out.drawImage(canvas,0,0,w,h);out.restore();
  }
  function configure(data){if(!data)return;for(const k of Object.keys(settings))if(Number.isFinite(data[k]))settings[k]=clamp(data[k]);}
  function randomize(){
    for(const k of Object.keys(settings))settings[k]=Math.random();
    document.querySelectorAll('[data-dissolve-setting]').forEach(el=>{const key=el.dataset.dissolveSetting;el.value=settings[key];el.dispatchEvent(new Event('input'));});
  }
  function mount(root){
    const title=document.createElement('h4');title.textContent='Dissolve brush';root.append(title);
    for(const [k,name] of [['spread','SPREAD'],['edge','EDGE WIDTH'],['smoke','SMOKE'],['returnTime','RETURN TIME']]){
      const l=document.createElement('label'),r=document.createElement('input'),o=document.createElement('output');
      l.textContent=name+' ';r.type='range';r.min=0;r.max=1;r.step=.01;r.value=settings[k];r.dataset.dissolveSetting=k;
      const refresh=()=>o.textContent=Math.round(settings[k]*100)+'%';
      r.oninput=()=>{settings[k]=+r.value;refresh();};refresh();l.append(r,o);root.append(l);
    }
  }
  window.aftertimeDissolve={modes,settings,stroke,draw,configure,mount,randomize};
})();
