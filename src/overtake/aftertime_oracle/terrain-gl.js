// Optional elevation and satellite imagery renderer. Network requests start on opt-in.
(() => {
  'use strict';
  const state={enabled:false,provider:'global',key:'',detail:12};
  const C=40075016.68557849,rad=Math.PI/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const cache=new Map(),pending=new Set(),queue=[];
  let gl=null,canvas=null,program=null,grid=null,index=null,count=0,serial=0,status=null,creditText='',lastKey='',lastFrame=-1,ready=false;
  function tilePosition(lat,lon,z){
    const n=2**z,a=clamp(lat,-85.05112878,85.05112878)*rad;
    return {x:(lon+180)/360*n,y:(1-Math.asinh(Math.tan(a))/Math.PI)/2*n};
  }
  function image(url){
    return new Promise((resolve,reject)=>{
      const im=new Image(),timer=setTimeout(()=>{im.src='';reject(Error('Tile timeout'));},18000);
      im.crossOrigin='anonymous';im.onload=()=>{clearTimeout(timer);resolve(im);};
      im.onerror=()=>{clearTimeout(timer);reject(Error('Tile unavailable'));};im.src=url;
    });
  }
  function shader(type,source){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
  }
  function init(){
    if(gl&&!gl.isContextLost())return true;
    try{
      canvas=document.createElement('canvas');gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});
      if(!gl)return false;
      const vs=shader(gl.VERTEX_SHADER,`
        attribute vec4 a; uniform vec2 origin; uniform float size; uniform mat4 vp;
        varying vec2 uv; varying float light; varying float dist;
        uniform vec3 eye;
        void main(){vec3 p=vec3(origin.x+a.x*size,a.z,origin.y+a.y*size);
          uv=a.xy;light=a.w;dist=distance(p,eye);gl_Position=vp*vec4(p,1.0);}`);
      const fs=shader(gl.FRAGMENT_SHADER,`
        precision highp float; varying vec2 uv;varying float light;varying float dist;
        uniform sampler2D tex;uniform float fog;
        void main(){vec3 c=texture2D(tex,uv).rgb*light;
          float f=1.0-exp(-dist/fog);gl_FragColor=vec4(mix(c,vec3(.61,.73,.79),clamp(f,0.0,.88)),1.0);}`);
      program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
      gl.deleteShader(vs);gl.deleteShader(fs);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('WebGL link failed');
      grid=gl.createBuffer();index=gl.createBuffer();const indices=[],n=33;
      for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const a=y*n+x;indices.push(a,a+n,a+1,a+1,a+n,a+n+1);}
      count=indices.length;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;cache.clear();lastKey='';});
      return true;
    }catch(_){gl=null;return false;}
  }
  function dispose(tile){if(!gl||!tile)return;gl.deleteBuffer(tile.buffer);gl.deleteTexture(tile.texture);}
  function clear(){
    serial++;queue.length=0;pending.clear();for(const t of cache.values())dispose(t);cache.clear();lastKey='';ready=false;
  }
  function imagery(z,x,y){
    if(state.provider==='usgs')return 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/'+z+'/'+y+'/'+x;
    if(state.provider==='maptiler')return 'https://api.maptiler.com/tiles/satellite-v2/'+z+'/'+x+'/'+y+'.jpg?key='+encodeURIComponent(state.key);
    const zz=Math.min(8,z),f=2**(z-zz);
    return 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/'+zz+'/'+Math.floor(y/f)+'/'+Math.floor(x/f)+'.jpeg';
  }
  async function load(job,gen){
    const {z,x,y,key}=job,n=2**z,xx=((x%n)+n)%n;
    try{
      const [dem,sat]=await Promise.all([
        image('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+z+'/'+xx+'/'+y+'.png'),
        image(imagery(z,xx,y))
      ]);
      if(gen!==serial||!gl)return;
      const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});
      g.drawImage(dem,0,0,256,256);const px=g.getImageData(0,0,256,256).data;
      const heights=new Float32Array(33*33),vertices=new Float32Array(33*33*4);
      for(let j=0;j<33;j++)for(let i=0;i<33;i++){
        const k=(Math.min(255,j*8)*256+Math.min(255,i*8))*4;
        heights[j*33+i]=Math.max(0,px[k]*256+px[k+1]+px[k+2]/256-32768);
      }
      const meters=C*Math.cos(job.lat*rad)/n,step=meters/32;
      for(let j=0;j<33;j++)for(let i=0;i<33;i++){
        const k=j*33+i,dx=(heights[j*33+Math.min(32,i+1)]-heights[j*33+Math.max(0,i-1)])/(2*step);
        const dz=(heights[Math.min(32,j+1)*33+i]-heights[Math.max(0,j-1)*33+i])/(2*step);
        const light=clamp((.8+dx*.45+dz*.35)/Math.sqrt(1+dx*dx+dz*dz),.4,1.2);
        vertices.set([i/32,j/32,heights[k],light],k*4);
      }
      if(state.provider==='global'&&z>8){
        const f=2**(z-8),sx=((xx%f)+f)%f,sy=y%f;
        g.clearRect(0,0,256,256);g.drawImage(sat,sx*sat.width/f,sy*sat.height/f,sat.width/f,sat.height/f,0,0,256,256);
      }else{g.clearRect(0,0,256,256);g.drawImage(sat,0,0,256,256);}
      const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
      cache.set(key,{buffer,texture,heights,used:performance.now()});
    }catch(_){if(gen===serial)cache.set(key,{failed:Date.now()});}
  }
  function pump(){
    while(pending.size<4&&queue.length){
      const job=queue.shift();if(pending.has(job.key)||cache.has(job.key))continue;
      const token=serial;pending.add(job.key);
      load(job,token).finally(()=>{if(token===serial){pending.delete(job.key);pump();}});
    }
  }
  function normalize(v){const m=Math.hypot(...v)||1;return v.map(x=>x/m);}
  function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function dot(a,b){return a.reduce((s,x,i)=>s+x*b[i],0);}
  function multiply(a,b){
    const o=new Float32Array(16);
    for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];
    return o;
  }
  function camera(eye,heading,pitch,roll,aspect,far,zoom){
    const h=heading*rad,p=pitch*rad,r=roll*rad;
    const f=normalize([Math.sin(h)*Math.cos(p),Math.sin(p),-Math.cos(h)*Math.cos(p)]);
    const right=normalize(cross(f,[0,1,0])),up=normalize(cross(right,f));
    const u=up.map((x,i)=>x*Math.cos(r)+right[i]*Math.sin(r)),s=normalize(cross(f,u));
    const view=new Float32Array([s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-dot(s,eye),-dot(u,eye),dot(f,eye),1]);
    const q=1/Math.tan(65*rad/(2*zoom)),near=.5;
    const proj=new Float32Array([q/aspect,0,0,0,0,q,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
    return multiply(proj,view);
  }
  function draw(ctx,w,h,frame,flight,mode){
    ready=false;
    if(!state.enabled||!flight.enabled||['space','lunar','submarine','underground'].includes(mode))return false;
    if(!init()){if(status)status.textContent='WebGL unavailable. Using procedural terrain.';return false;}
    const z=state.detail,n=2**z,pos=tilePosition(flight.lat,flight.lon,z),cx=Math.floor(pos.x),cy=Math.floor(pos.y);
    const key=[z,cx,cy,state.provider].join('/');
    const jobs=[];
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const x=cx+dx,y=cy+dy;if(y<0||y>=n)continue;
      const k=[z,((x%n)+n)%n,y,state.provider].join('/');
      const entry=cache.get(k);if(entry?.failed&&Date.now()-entry.failed>60000)cache.delete(k);
      if(!cache.has(k)&&!pending.has(k))jobs.push({z,x,y,key:k,lat:flight.lat,d:dx*dx+dy*dy});
    }
    jobs.sort((a,b)=>a.d-b.d);
    const wanted=new Set(jobs.map(j=>j.key));
    for(let i=queue.length-1;i>=0;i--)if(!wanted.has(queue[i].key))queue.splice(i,1);
    const queued=new Set(queue.map(j=>j.key));for(const j of jobs)if(!queued.has(j.key))queue.push(j);
    pump();
    const center=cache.get([z,((cx%n)+n)%n,cy,state.provider].join('/'));
    if(!center?.buffer){if(status)status.textContent=center?.failed?'Tiles unavailable. Check provider, coverage and connection.':'Loading elevation and imagery…';return false;}
    const size=C*Math.cos(clamp(flight.lat,-85,85)*rad)/n;
    const u=clamp((pos.x-cx)*32,0,31.999),v=clamp((pos.y-cy)*32,0,31.999),ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,H=center.heights;
    const ground=(H[iy*33+ix]*(1-fx)+H[iy*33+ix+1]*fx)*(1-fy)+(H[(iy+1)*33+ix]*(1-fx)+H[(iy+1)*33+ix+1]*fx)*fy;
    const aerial=mode==='aircraft'||['bird','dragon','griffin','sky_manta'].includes(mode),eye=[0,ground+(aerial?Math.max(120,flight.altitude):2.5),0];
    const rw=Math.min(1280,Math.round(w)),rh=Math.round(rw*h/w);
    if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh;lastKey='';}
    const viewKey=[key,pos.x.toFixed(5),pos.y.toFixed(5),flight.heading,flight.pitch,flight.roll,flight.zoom,flight.altitude,mode,cache.size].join('/');
    if(viewKey!==lastKey||frame-lastFrame>=4){
      lastKey=viewKey;lastFrame=frame;gl.viewport(0,0,rw,rh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.useProgram(program);
      const uniform=(name)=>gl.getUniformLocation(program,name);
      gl.uniformMatrix4fv(uniform('vp'),false,camera(eye,flight.heading,(aerial?-12:-2)+flight.pitch,flight.roll,rw/rh,size*10,flight.zoom));
      gl.uniform3fv(uniform('eye'),eye);gl.uniform1f(uniform('size'),size);gl.uniform1f(uniform('fog'),size*4);
      const attr=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(attr);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const x=cx+dx,y=cy+dy;if(y<0||y>=n)continue;
        const t=cache.get([z,((x%n)+n)%n,y,state.provider].join('/'));if(!t?.buffer)continue;t.used=performance.now();
        gl.uniform2f(uniform('origin'),(x-pos.x)*size,(y-pos.y)*size);
        gl.bindBuffer(gl.ARRAY_BUFFER,t.buffer);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
        gl.bindTexture(gl.TEXTURE_2D,t.texture);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
      }
    }
    if(cache.size>90){
      const old=[...cache.entries()].filter(([k,t])=>t.failed||t.buffer&&t!==center&&performance.now()-t.used>15000).sort((a,b)=>(a[1].used||0)-(b[1].used||0));
      for(const [k,t] of old){if(cache.size<=70)break;dispose(t);cache.delete(k);}
    }
    ctx.save();const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#304d70');sky.addColorStop(.55,'#9cb9c9');sky.addColorStop(1,'#c2d0d5');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);ctx.drawImage(canvas,0,0,w,h);ctx.restore();
    ready=true;creditText='Terrain: Mapzen / USGS and contributors · '+(state.provider==='usgs'?'USGS':state.provider==='maptiler'?'© MapTiler © OpenStreetMap contributors':'NASA GIBS');
    if(status)status.textContent='Elevation view active / '+state.detail+' zoom';
    return true;
  }
  function credit(ctx,w,h){
    if(!ready)return;
    ctx.save();ctx.font=Math.max(11,Math.round(w/100))+'px sans-serif';ctx.textAlign='right';
    const width=ctx.measureText(creditText).width+16;ctx.fillStyle='#071018bb';ctx.fillRect(w-width-6,h-26,width,22);
    ctx.fillStyle='#fff';ctx.fillText(creditText,w-14,h-10);ctx.restore();
  }
  function mount(root){
    if(!root)return;
    const box=document.createElement('details');box.className='vehicle-console';
    box.innerHTML='<summary>3D TERRAIN / SATELLITE</summary><p class="source-note">Optional GPU terrain for Earth travel. Downloads elevation and imagery tiles. NASA is global at limited resolution. USGS covers the US. MapTiler requires a key.</p>'+
      '<div class="flight-controls"><label><input data-enable type="checkbox"> ENABLE 3D TERRAIN</label><label>IMAGERY <select data-provider><option value="global">NASA / GLOBAL</option><option value="usgs">USGS / UNITED STATES</option><option value="maptiler">MAPTILER / GLOBAL</option></select></label>'+
      '<label>MAPTILER KEY <input data-key type="password" autocomplete="off"></label><label>DETAIL <select data-detail><option value="11">LOW</option><option value="12" selected>MEDIUM</option><option value="13">HIGH</option><option value="14">VERY HIGH</option></select></label></div>'+
      '<small data-status role="status"></small><p class="source-note"><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Elevation</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain source credits</a> · <a href="https://www.earthdata.nasa.gov/eosdis/science-system-description/eosdis-components/gibs" target="_blank" rel="noopener">NASA GIBS</a> · <a href="https://www.usgs.gov/" target="_blank" rel="noopener">USGS</a> · <a href="https://www.maptiler.com/" target="_blank" rel="noopener">MapTiler</a></p>';
    root.append(box);const q=k=>box.querySelector('[data-'+k+']');status=q('status');
    const update=()=>{state.provider=q('provider').value;state.key=q('key').value.trim();state.detail=Number(q('detail').value);
      if(q('enable').checked&&state.provider==='maptiler'&&!state.key){q('enable').checked=false;status.textContent='Enter a MapTiler key first.';}
      state.enabled=q('enable').checked;clear();if(!state.enabled)status.textContent='Procedural terrain active.';};
    for(const k of ['enable','provider','key','detail'])q(k).onchange=update;
  }
  window.aftertimeTerrain={mount,draw,credit,state,tilePosition,hide(){ready=false;}};
})();
