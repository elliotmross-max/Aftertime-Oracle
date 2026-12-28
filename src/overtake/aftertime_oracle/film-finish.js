/* Display-referred finishing pass. The title is composited after this pass. */
(() => {
  'use strict';
  const state={mode:'CINEMA',amount:.65,bloom:.24,grain:.12,falloff:.28,exposure:0};
  const modes={
    CLEAN:null,
    CINEMA:{amount:.65,bloom:.24,grain:.12,falloff:.28,exposure:0},
    DOCUMENTARY:{amount:.38,bloom:.08,grain:.06,falloff:.12,exposure:0},
    ARCHIVE:{amount:.8,bloom:.38,grain:.36,falloff:.48,exposure:-.12}
  };
  const vertex='attribute vec2 p; varying vec2 uv; void main(){uv=(p+1.)*.5;gl_Position=vec4(p,0.,1.);}';
  const fragment=`
    precision highp float;
    varying vec2 uv;
    uniform sampler2D image;
    uniform vec2 pixel;
    uniform float amount,bloom,grain,falloff,exposure,frame;
    vec3 readAt(vec2 p){return texture2D(image,clamp(p,vec2(0.),vec2(1.))).rgb;}
    vec3 linearize(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
    vec3 display(vec3 c){return pow(max(c,vec3(0.)),vec3(1./2.2));}
    vec3 bright(vec2 p){vec3 c=linearize(readAt(p));float l=dot(c,vec3(.2126,.7152,.0722));return c*smoothstep(.38,.85,l);}
    vec3 shoulder(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    float noise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){
      vec3 src=readAt(uv);
      vec2 d=pixel*4.;
      vec3 glow=(bright(uv+vec2(d.x,0.))+bright(uv-vec2(d.x,0.))
        +bright(uv+vec2(0.,d.y))+bright(uv-vec2(0.,d.y))
        +bright(uv+vec2(d.x*2.5,d.y*2.5))+bright(uv-vec2(d.x*2.5,d.y*2.5))
        +bright(uv+vec2(d.x*2.5,-d.y*2.5))+bright(uv+vec2(-d.x*2.5,d.y*2.5)))*.125;
      vec3 lit=linearize(src)*exp2(exposure)+glow*bloom*.45;
      vec3 mapped=shoulder(lit);
      // Preserve the original midtone exposure while gently rolling highlights.
      vec3 col=display(mix(lit,mapped,.35));
      vec2 q=(uv-.5)*1.4142;
      float vignette=1.-falloff*smoothstep(.22,1.,dot(q,q));
      col*=vignette;
      float n=noise(gl_FragCoord.xy+vec2(mod(frame,97.),mod(frame*3.,113.)))-.5;
      float lum=dot(col,vec3(.2126,.7152,.0722));
      col+=n*grain*.17*(.45+.55*(1.-abs(lum*2.-1.)));
      gl_FragColor=vec4(mix(src,clamp(col,0.,1.),amount),1.);
    }`;
  let gl,surface,program,texture,buffer,uniforms,failed=false;
  function init(){
    if(gl||failed)return;
    try{
      surface=document.createElement('canvas');
      gl=surface.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
      if(!gl)throw Error('WebGL unavailable');
      surface.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;failed=true;});
      surface.addEventListener('webglcontextrestored',()=>{gl=null;failed=false;});
      const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
      program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
      gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader link failed');
      buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
      uniforms=Object.fromEntries(['pixel','amount','bloom','grain','falloff','exposure','frame'].map(k=>[k,gl.getUniformLocation(program,k)]));
    }catch(_){gl=null;failed=true;}
  }
  function draw(ctx,w,h){
    if(state.mode==='CLEAN'||state.amount===0)return;
    init();if(!gl)return;
    try{
      if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;}
      gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
      gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ctx.canvas);
      gl.uniform2f(uniforms.pixel,1/w,1/h);
      for(const k of ['amount','bloom','grain','falloff','exposure'])gl.uniform1f(uniforms[k],state[k]);
      gl.uniform1f(uniforms.frame,Math.floor(performance.now()/42));
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);ctx.drawImage(surface,0,0,w,h);
    }catch(_){gl=null;failed=true;}
  }
  function mount(root){
    if(!root)return;
    const select=document.createElement('select');select.setAttribute('aria-label','Image finishing preset');
    for(const mode of Object.keys(modes)){const o=document.createElement('option');o.value=mode;o.textContent=mode;select.append(o);}
    select.value=state.mode;const label=document.createElement('label');label.textContent='FINISH ';label.append(select);root.append(label);
    const controls=[];
    for(const [key,name,min,max] of [['amount','FINISH MIX',0,1],['bloom','HIGHLIGHT BLOOM',0,1],['grain','FILM GRAIN',0,1],['falloff','EDGE FALLOFF',0,1],['exposure','EXPOSURE / EV',-1,1]]){
      const l=document.createElement('label'),i=document.createElement('input'),o=document.createElement('output');i.dataset.finishSetting=key;
      l.textContent=name+' ';i.type='range';i.min=min;i.max=max;i.step=.01;
      const refresh=()=>{i.value=state[key];o.textContent=key==='exposure'?state[key].toFixed(2):Math.round(state[key]*100)+'%';};
      i.oninput=()=>{state[key]=Number(i.value);if(state.mode==='CLEAN'&&key==='amount'&&state.amount>0)state.mode='CINEMA';select.value=state.mode;refresh();};
      l.append(i,o);root.append(l);controls.push(refresh);refresh();
    }
    select.onchange=()=>{state.mode=select.value;if(modes[state.mode])Object.assign(state,modes[state.mode]);controls.forEach(f=>f());};
    const note=document.createElement('small');note.textContent='GPU finishing adds subtle highlight rolloff, bloom, grain and edge shading. CLEAN bypasses the pass. WebGL is required.';root.append(note);
  }
  function randomize(){
    state.mode=['CLEAN','CINEMA','DOCUMENTARY','ARCHIVE'][Math.floor(Math.random()*4)];
    state.amount=Math.random();state.bloom=Math.random()*.7;state.grain=Math.random()*.5;
    state.falloff=Math.random()*.65;state.exposure=-.6+Math.random()*1.2;
    const select=document.querySelector('[aria-label="Image finishing preset"]');if(select)select.value=state.mode;
    document.querySelectorAll('[data-finish-setting]').forEach(el=>{const key=el.dataset.finishSetting;el.value=state[key];el.dispatchEvent(new Event('input'));});
  }
  window.aftertimeFinish={state,draw,mount,randomize};
})();
