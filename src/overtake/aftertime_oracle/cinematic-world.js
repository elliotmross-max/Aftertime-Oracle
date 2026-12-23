/* Original procedural terrain and paint treatments. No external imagery is fetched. */
(() => {
  'use strict';
  const state={enabled:true,lat:35.68,lon:139.69,year:2025,prompt:'',influence:.55,photo:null,revision:0};
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),fract=x=>x-Math.floor(x);
  function hash(x,y,s){let n=Math.imul(x+Math.imul(y,374761393),668265263)^s;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
  function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y);let u=fract(x),v=fract(y);u=u*u*(3-2*u);v=v*v*(3-2*v);
    return (hash(i,j,s)*(1-u)+hash(i+1,j,s)*u)*(1-v)+(hash(i,j+1,s)*(1-u)+hash(i+1,j+1,s)*u)*v;}
  function fb(x,y,s){let n=0,a=.55;for(let k=0;k<5;k++){n+=a*noise(x,y,s+k*79);x=x*2.03+13;y=y*2.03+7;a*=.48;}return n;}
  function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
  const css=a=>'rgb('+a.map(v=>Math.round(clamp(v,0,255))).join(',')+')';
  function direction(data={}){for(const k of ['lat','lon','year','influence'])if(Number.isFinite(data[k]))state[k]=data[k];
    for(const k of ['enabled','prompt'])if(typeof data[k]===typeof state[k])state[k]=data[k];state.revision++;}
  function photo(source){
    if(!source){state.photo=null;state.revision++;return false;}
    try{
      const c=canvas(64,36),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0,64,36);
      const d=g.getImageData(0,0,64,36).data,lum=new Float32Array(64*36),colors=[];
      for(let i=0;i<lum.length;i++){const j=i*4;lum[i]=(.2126*d[j]+.7152*d[j+1]+.0722*d[j+2])/255;}
      for(let n=0;n<5;n++){let sum=[0,0,0],count=0;for(let i=0;i<lum.length;i++)if(Math.min(4,Math.floor(lum[i]*5))===n){for(let k=0;k<3;k++)sum[k]+=d[i*4+k];count++;}
        colors.push(count?sum.map(v=>Math.round(v/count)):[80+n*30,90+n*30,100+n*30]);}
      state.photo={lum,colors};state.revision++;return true;
    }catch(_){return false;}
  }
  function sample(u,v){const p=state.photo;if(!p)return .5;return p.lum[Math.min(35,Math.max(0,Math.floor(v*36)))*64+Math.min(63,Math.max(0,Math.floor(u*64)))];}
  function render(palette,seed,family,quality='standard'){
    const W=960,H=540,scale=quality==='ultra'?4:quality==='high'?2:1;
    const c=canvas(W*scale,H*scale),g=c.getContext('2d');g.scale(scale,scale);
    const p=palette.map(rgb),s=seed|0;
    const era=state.year,photo=state.photo,inf=photo?state.influence:0;
    const night=/night|nocturne|dark|midnight/i.test(state.prompt),sunset=/dusk|sunset|golden|dawn/i.test(state.prompt);
    const skyTop=night?mix(p[0],[7,10,27],.65):p[0],horizon=sunset?mix(p[1],[244,147,94],.5):p[1];
    const sky=g.createLinearGradient(0,0,0,H*.7);sky.addColorStop(0,css(skyTop));sky.addColorStop(.65,css(mix(skyTop,horizon,.64)));sky.addColorStop(1,css(horizon));g.fillStyle=sky;g.fillRect(0,0,W,H);
    const sx=W*(.17+hash(7,2,s)*.65),sy=H*(.13+hash(4,9,s)*.18),rad=H*.045;
    const glow=g.createRadialGradient(sx,sy,1,sx,sy,rad*5);glow.addColorStop(0,css(mix(p[4],[255,247,219],.55)));glow.addColorStop(.22,css(p[4]));glow.addColorStop(1,'rgba(255,225,175,0)');
    g.fillStyle=glow;g.fillRect(sx-rad*5,sy-rad*5,rad*10,rad*10);
    // Soft layered cloud banks, lit from the same direction as the terrain.
    for(let layer=0;layer<3;layer++)for(let i=0;i<22;i++){
      const x=hash(i,layer,s)*W,y=H*(.13+hash(i+33,layer,s)*.35),rx=35+hash(i+71,layer,s)*150,ry=4+layer*3;
      g.save();g.translate(x,y);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);
      q.addColorStop(0,'rgba(230,230,215,'+(.035+layer*.02)+')');q.addColorStop(1,'rgba(230,230,215,0)');g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();
    }
    const flat=['Ocean','Coast','Wetland'].includes(family),urban=family==='City';
    function height(x,z){
      const n=fb(x*2.8+11,z*3.4+4,s),ridge=1-Math.abs(2*noise(x*5+5,z*5+8,s+19)-1);
      const l=flat?.32:urban?.35:.9;
      const image=inf*(sample(clamp(x),clamp(z))-.5);
      return (n*.72+ridge*.28+image*.6)*l;
    }
    // Back-to-front perspective mesh with directional slope lighting.
    const nx=Math.round(150*Math.sqrt(scale)),nz=Math.round(92*Math.sqrt(scale)),rows=[];
    for(let z=0;z<=nz;z++){
      const q=z/nz,depth=q,scale=.28+depth*2.05,points=[];
      for(let x=0;x<=nx;x++){const u=x/nx,xx=(u-.5)*scale+.5,hh=height(xx*1.5,q*2.4);
        points.push([W*xx,H*(.53+depth*.54-hh*(.11+depth*.40)),hh]);}
      rows.push(points);
    }
    for(let z=0;z<nz;z++){
      const q=z/nz,depth=q;
      for(let x=0;x<nx;x++){
        const a=rows[z][x],b=rows[z][x+1],d=rows[z+1][x],e=rows[z+1][x+1];
        const slope=(b[2]-a[2])*5+(d[2]-a[2])*8;
        const light=clamp(.53-slope,.12,.95),grain=(hash(x,z,s)-.5)*.035;
        let col=mix(p[2],p[3],clamp(a[2]*1.35+grain));
        col=mix(col,light>.5?p[4]:p[0],Math.abs(light-.5)*.9);
        if(inf)col=mix(col,photo.colors[Math.min(4,Math.floor(clamp(a[2])*5))],inf*.3);
        col=mix(col,horizon,depth*depth*.57);
        g.fillStyle=css(col);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(e[0],e[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill();
        g.strokeStyle=g.fillStyle;g.lineWidth=.65;g.stroke();
      }
    }
    if(urban){
      for(let i=0;i<85;i++){
        const x=hash(i,22,s)*W,y=H*(.53+hash(i,9,s)*.085),bw=4+hash(i,12,s)*19,bh=10+hash(i,34,s)*(era<1900?32:era<1950?56:95),side=bw*.28;
        const grad=g.createLinearGradient(x,y-bh,x+bw,y);grad.addColorStop(0,css(mix(p[3],horizon,.48)));grad.addColorStop(1,css(p[2]));g.fillStyle=grad;g.fillRect(x,y-bh,bw,bh);
        g.fillStyle=css(mix(p[0],p[2],.5));g.beginPath();g.moveTo(x+bw,y-bh);g.lineTo(x+bw+side,y-bh-side*.55);g.lineTo(x+bw+side,y-side*.55);g.lineTo(x+bw,y);g.fill();
        if(era>=1850)for(let yy=y-bh+4;yy<y-2;yy+=5)for(let xx=x+2;xx<x+bw-1;xx+=4)if(hash(Math.round(xx),Math.round(yy),s)>.38){g.fillStyle=css(mix(p[4],horizon,.3));g.fillRect(xx,yy,1.4,2);}
      }
    }
    // Camera grain is stable across frames.
    const rw=W*scale,rh=H*scale,image=g.getImageData(0,0,rw,rh),data=image.data;
    for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){const i=(y*rw+x)*4,n=(hash(x,y,s)-.5)*(era<1950?15:7);for(let k=0;k<3;k++)data[i+k]+=n;}
    g.putImageData(image,0,0);return c;
  }
  const movements=['Impressionism','Pointillism','Expressionism','Cubism','Chiaroscuro','Ukiyo-e woodcut','Color field','Drip painting'];
  function paint(src,style){
    if(!movements.includes(style))return src;
    const w=960,h=540,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,w,h);
    const d=g.getImageData(0,0,w,h).data,seed=state.revision+73;
    const at=(x,y)=>{const i=(Math.floor(clamp(y,0,h-1))*w+Math.floor(clamp(x,0,w-1)))*4;return [d[i],d[i+1],d[i+2]];};
    if(style==='Chiaroscuro'||style==='Color field'){
      const im=g.getImageData(0,0,w,h),a=im.data;
      for(let i=0;i<a.length;i+=4){const l=(a[i]+a[i+1]+a[i+2])/765;
        for(let k=0;k<3;k++)a[i+k]=style==='Chiaroscuro'?clamp((a[i+k]-100)*1.45+80,0,255):Math.round((a[i+k]*.65+l*255*.35)/42)*42;}
      g.putImageData(im,0,0);return c;
    }
    if(style==='Drip painting'){
      g.fillStyle='rgba(18,15,23,.3)';g.fillRect(0,0,w,h);
      for(let i=0;i<220;i++){const x=hash(i,1,seed)*w,y=hash(i,2,seed)*h,col=at(x,y);
        g.strokeStyle=css(mix(col,[245,220,177],hash(i,4,seed)*.65));g.lineWidth=.6+hash(i,3,seed)*3;
        g.beginPath();g.moveTo(x,y);for(let j=1;j<=12;j++)g.lineTo(x+j*7*Math.cos(i)+Math.sin(j*.7+i)*16,y+j*3*Math.sin(i)+Math.cos(j*.8)*10);g.stroke();}
      return c;
    }
    g.fillStyle='#171820';g.fillRect(0,0,w,h);
    const step=style==='Pointillism'?5:style==='Cubism'?23:style==='Ukiyo-e woodcut'?7:6;
    for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
      const j=hash(x,y,seed),xx=x+(j-.5)*step*.7,yy=y+(hash(y,x,seed)-.5)*step*.7,col=at(xx,yy);
      g.fillStyle=css(col);
      if(style==='Pointillism'){g.beginPath();g.arc(xx,yy,step*(.32+j*.25),0,Math.PI*2);g.fill();}
      else if(style==='Cubism'){g.beginPath();g.moveTo(xx-step*.6,yy);g.lineTo(xx+step*.4,yy-step*.6);g.lineTo(xx+step*.6,yy+step*.55);g.closePath();g.fill();}
      else {const angle=style==='Expressionism'?j*6.28:style==='Ukiyo-e woodcut'?.08:j*.9-.45;
        g.save();g.translate(xx,yy);g.rotate(angle);g.fillRect(-step*.9,-step*.24,step*1.8,step*.48);g.restore();}
    }return c;
  }
  function mount(root,apply,current){
    if(!root)return;
    const box=document.createElement('section');box.className='mix-console';
    const title=document.createElement('h3');title.textContent='World direction / terrain';box.append(title);
    const note=document.createElement('small');note.textContent='Procedural terrain inspired by coordinates and era. It is not a geographic reconstruction.';box.append(note);
    function field(name,type,value){const l=document.createElement('label'),i=document.createElement('input');l.textContent=name+' ';i.type=type;i.value=value;l.append(i);box.append(l);return i;}
    const lat=field('LATITUDE','number',state.lat),lon=field('LONGITUDE','number',state.lon),year=field('YEAR','number',state.year);
    lat.min=-90;lat.max=90;lon.min=-180;lon.max=180;year.min=1800;year.max=2100;
    const prompt=field('ART DIRECTION','text',state.prompt);prompt.placeholder='e.g. midnight coastal city in 1920';
    const kind=document.createElement('select');for(const k of ['any','land','ocean']){const o=document.createElement('option');o.value=k;o.textContent='Random '+k;kind.append(o);}box.append(kind);
    const status=document.createElement('small');status.setAttribute('role','status');
    function btn(name,fn){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;box.append(b);}
    function generate(){
      const a=Number(lat.value),b=Number(lon.value),y=Number(year.value);
      if(!Number.isFinite(a)||!Number.isFinite(b)||!Number.isFinite(y)||Math.abs(a)>90||Math.abs(b)>180||y<1800||y>2100){status.textContent='Enter valid coordinates and a year from 1800 to 2100.';return;}
      direction({lat:a,lon:b,year:Math.round(y),prompt:prompt.value});
      apply(state);status.textContent='Terrain direction applied / '+state.year;
    }
    btn('APPLY DIRECTION',generate);
    btn('RANDOM GLOBAL COORDINATES',()=>{const p=randomCoordinate(kind.value);lat.value=p.lat.toFixed(3);lon.value=p.lon.toFixed(3);year.value=p.year;generate();});
    const map=document.createElement('a');map.textContent=' OPEN MAP AT COORDINATES ';map.target='_blank';map.rel='noopener';
    map.onclick=()=>map.href='https://www.google.com/maps/@?api=1&map_action=map&center='+encodeURIComponent(lat.value+','+lon.value)+'&zoom=12';box.append(map);
    const on=document.createElement('input');on.type='checkbox';on.checked=!!state.photo;
    const label=document.createElement('label');label.append(on,document.createTextNode(' USE CURRENT IMAGE AS TERRAIN GUIDE'));box.append(label);
    on.onchange=()=>{const ok=photo(on.checked?current():null);if(on.checked&&!ok){on.checked=false;status.textContent='Load an image in Sources first.';}else status.textContent=on.checked?'Image guide active.':'Image guide off.';apply(state);};
    const range=field('IMAGE INFLUENCE','range',state.influence);range.min=0;range.max=1;range.step=.01;
    range.oninput=()=>{state.influence=Number(range.value);state.revision++;apply(state);};
    box.append(status);root.prepend(box);
  }
  function randomCoordinate(kind='any'){
    const map=window.aftertimeLand||[];let lat=0,lon=0;
    function inside(x,y,ring){let on=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)on=!on;}return on;}
    function land(x,y){return map.some(poly=>inside(x,y,poly[0])&&!poly.slice(1).some(r=>inside(x,y,r)));}
    for(let i=0;i<80;i++){lat=Math.asin(Math.random()*2-1)*180/Math.PI;lon=Math.random()*360-180;
      if(kind==='any'||!map.length||land(lon,lat)===(kind==='land'))break;}
    const isLand=land(lon,lat),a=Math.abs(lat);
    const family=!isLand?'Ocean':a>62?'Tundra':a<17?'Jungle':a<32?'Desert':'Alpine';
    const options=window.aftertimeAtlas.biomes.filter(b=>b.family===family);
    const biome=options[Math.floor(Math.random()*options.length)]?.id||'valley';
    return {lat,lon,biome,year:[1850,1900,1920,1945,1965,1985,2005,2025][Math.floor(Math.random()*8)]};
  }
  window.aftertimeCinematic={state,direction,photo,render,paint,movements,mount,randomCoordinate};
})();
