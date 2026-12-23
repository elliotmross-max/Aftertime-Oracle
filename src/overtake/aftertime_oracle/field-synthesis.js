(() => {
  'use strict';
  const W=320,H=180,TAU=Math.PI*2;
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const fract=x=>x-Math.floor(x), clamp=x=>Math.max(0,Math.min(1,x));
  function noise(x,y,seed){
    const ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y);
    const h=(a,b)=>fract(Math.sin(a*127.1+b*311.7+seed*.013)*43758.5453);
    const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
    return (h(ix,iy)*(1-u)+h(ix+1,iy)*u)*(1-v)+(h(ix,iy+1)*(1-u)+h(ix+1,iy+1)*u)*v;
  }
  function reaction(seed,life){
    const w=160,h=90,n=w*h;let a=new Float32Array(n).fill(1),b=new Float32Array(n),aa=new Float32Array(n),bb=new Float32Array(n);
    let s=seed>>>0;const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
    for(let j=0;j<35;j++){const x=Math.floor(rand()*w),y=Math.floor(rand()*h);for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){const i=((y+v+h)%h)*w+(x+u+w)%w;b[i]=.5+rand()*.5;a[i]=.5;}}
    for(let it=0;it<(life?35:75);it++){
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=y*w+x,l=y*w+(x+w-1)%w,r=y*w+(x+1)%w,u=((y+h-1)%h)*w+x,d=((y+1)%h)*w+x;
        if(life){let count=0;for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++)if(xx||yy)count+=b[((y+yy+h)%h)*w+(x+xx+w)%w]>.65?1:0;
          bb[i]=count===3||(b[i]>.65&&count===2)?1:0;aa[i]=1;continue;}
        const av=a[i],bv=b[i],ab=av*bv*bv;
        aa[i]=clamp(av+.9*(a[l]+a[r]+a[u]+a[d]-4*av)-ab+.0367*(1-av));
        bb[i]=clamp(bv+.45*(b[l]+b[r]+b[u]+b[d]-4*bv)+ab-(.0649+.0367)*bv);
      }
      [a,aa]=[aa,a];[b,bb]=[bb,b];
    }
    return {b,w,h};
  }
  function render(src,style,seed,palette,frame=0){
    const out=canvas(W,H),c=out.getContext('2d',{willReadFrequently:true});c.drawImage(src,0,0,W,H);
    const im=c.getImageData(0,0,W,H),pix=im.data,original=new Uint8ClampedArray(pix),p=palette.map(rgb),t=frame*.017;
    const sim=['REACTION DIFFUSION','CELLULAR LIFE'].includes(style)?reaction(seed,style==='CELLULAR LIFE'):null;
    const cell=style==='VORONOI'||style==='HEX FIELD'||style==='TRIANGLE MESH';
    const sites=[];if(cell){for(let j=-1;j<10;j++)for(let i=-1;i<17;i++)sites.push([i+noise(i,j,seed)*.8,j+noise(j,i,seed+5)*.8]);}
    const sample=(x,y,k)=>original[((Math.max(0,Math.min(H-1,y))*W+Math.max(0,Math.min(W-1,x)))*4)+k];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=(y*W+x)*4,u=x/W,v=y/H,xx=u-.5,yy=v-.5,lum=(original[i]+original[i+1]+original[i+2])/765;
      let z=0,replace=true,col=null;
      switch(style){
        case 'LUMA DITHER': {const bayer=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];z=lum>(bayer[y%4][x%4]+.5)/16?1:0;break;}
        case 'RGB OFFSET': {const off=Math.round(4+3*Math.sin(t));col=[sample(x-off,y,0),sample(x,y,1),sample(x+off,y,2)];break;}
        case 'SPECTRAL PRISM': {const off=Math.round(2+Math.abs(xx)*18);col=[sample(x-off,y,0),sample(x,y+Math.round(2*Math.sin(t)),1),sample(x+off,y,2)];break;}
        case 'CHROMA KEY': {const key=original[i+1]>original[i]*1.13;col=key?[15,18,32]:[original[i],original[i+1],original[i+2]];break;}
        case 'FEEDBACK SPIRAL': {const a=Math.atan2(yy,xx),r=Math.hypot(xx,yy);z=.5+.5*Math.sin(a*7-r*44+t+lum*5);break;}
        case 'OSCILLOSCOPE': {const wave=.5+Math.sin(u*TAU*3+t)*.22+Math.sin(u*TAU*7-t*.7)*.1;z=clamp(1-Math.abs(v-wave)*50);break;}
        case 'INTERFERENCE': z=.5+.25*Math.sin(Math.hypot(xx+.2,yy)*80-t)+.25*Math.sin(Math.hypot(xx-.2,yy)*80+t);break;
        case 'MOIRÉ': z=.5+.5*Math.sin((u*u+v*v)*155+t)*Math.cos((u-v)*100-t);break;
        case 'VORONOI': {let d1=99,d2=99;const px=u*15,py=v*8;for(const [sx,sy] of sites){const d=(px-sx)**2+(py-sy)**2;if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}z=clamp((Math.sqrt(d2)-Math.sqrt(d1))*2);break;}
        case 'CONTOUR MAP': z=1-Math.min(1,Math.abs(fract((noise(u*5,v*5,seed)+v*.45)*22)-.5)*10);break;
        case 'DOMAIN WARP': {const q=noise(u*4+t*.1,v*4,seed),r=noise(u*5,v*5+t*.1,seed+11);z=noise(u*7+q*3,v*7+r*3,seed+2);break;}
        case 'FRACTAL NOISE': {let sum=0,amp=.53;for(let k=0;k<4;k++){const f=4*(1<<k);sum+=amp*noise(u*f+t*.05,v*f,seed+k*19);amp*=.5;}z=sum;break;}
        case 'SINE FIELD': z=.5+.25*Math.sin(u*27+t)+.25*Math.cos(v*22-t);break;
        case 'RADIAL WAVE': z=.5+.5*Math.cos(Math.hypot(xx,yy)*85-t*2);break;
        case 'HEX FIELD': {const row=Math.floor(v*16),px=fract(u*28+(row%2)*.5)-.5,py=fract(v*16)-.5;z=clamp(1-Math.abs(Math.max(Math.abs(px)*.866+Math.abs(py)*.5,Math.abs(py))-.43)*16);break;}
        case 'TRIANGLE MESH': {const a=fract(u*24+v*14),b=fract(u*24-v*14);z=clamp(1-Math.min(a,1-a,b,1-b)*16);break;}
        case 'REACTION DIFFUSION':case 'CELLULAR LIFE': z=clamp(sim.b[Math.floor(y*sim.h/H)*sim.w+Math.floor(x*sim.w/W)]*1.9);break;
        case 'PARTICLE FLOW': {const a=noise(u*5+t*.12,v*5,seed)*TAU;z=clamp((Math.sin((u*Math.cos(a)+v*Math.sin(a))*150+t)+1)*.5);break;}
        case 'LENS FIELD': {const r=Math.hypot(xx,yy),f=1+.18*Math.sin(r*35-t);const sx=Math.round((xx*f+.5)*W),sy=Math.round((yy*f+.5)*H);col=[sample(sx,sy,0),sample(sx,sy,1),sample(sx,sy,2)];break;}
        case 'CRT PHOSPHOR': {const mask=(x%3),scan=y%3===0?.55:1;col=[0,1,2].map(k=>original[i+k]*scan*(k===mask?1.2:.68));break;}
        case 'GLITCH MEMORY': {const band=Math.floor(y/7),shift=Math.round(Math.sin(band*73+Math.floor(t*3))*16);col=[0,1,2].map(k=>sample((x+shift+W)%W,y,k));break;}
        case 'ASCII DISPLAY': {const gx=Math.floor(x/5),gy=Math.floor(y/7),l=sample(gx*5,gy*7,0)/255;const glyph=(Math.imul(gx+1,gy+seed)&31);z=((glyph>>((x%5+y%7)%5))&1)?l:0;break;}
        case 'TUNNEL': {const r=Math.hypot(xx,yy)+.015,a=Math.atan2(yy,xx);z=.5+.5*Math.sin(20*Math.log(r)+a*6-t*3);break;}
        default: replace=false;
      }
      if(!replace)continue;
      if(col){for(let k=0;k<3;k++)pix[i+k]=col[k];continue;}
      const q=clamp(z)*7,lo=Math.min(6,Math.floor(q)),f=q-lo,stops=[p[0],p[6],p[1],p[2],p[5],p[3],p[7],p[4]];
      for(let k=0;k<3;k++)pix[i+k]=stops[lo][k]*(1-f)+stops[lo+1][k]*f;
    }
    c.putImageData(im,0,0);return out;
  }
  window.aftertimeSynthesis={render};
})();
