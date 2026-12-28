/* Procedural projection and display-referred 3D LUT grading. */
(() => {
  'use strict';
  const looks={
    'Off':[0,0,.25,.5,.55,.65,0,0,0],
    'Liquid light / acid':[1,.85,.22,.48,.68,.8,1,.45,1],
    'Liquid light / sunset':[1,.82,.18,.62,.8,.8,2,.36,2],
    'Prism carnival':[1,.95,.48,.4,.4,.9,3,.3,3],
    'Planetarium / deep field':[2,.82,.12,.58,.72,.75,1,.25,4],
    'Planetarium / eclipse':[2,.9,.09,.45,.8,.65,2,.35,5],
    'Night survey':[4,.83,.16,.55,.76,.45,2,.55,5],
    'Phantom exposure':[3,.9,.27,.4,.85,.55,3,.65,6],
    'Ultraviolet bloom':[1,.9,.3,.7,.75,.9,1,.35,7],
    'Night survey / thermal':[4,.85,.14,.55,.68,.5,2,.4,5],
    'Acid mirror / carnival':[5,.9,.34,.55,.7,.9,1,.25,3],
    'Silver apparition':[3,.9,.1,.62,.85,.48,2,.5,6]
  };
  const styles=['Off','Liquid projector','Planetarium','Phantom exposure','Night survey','Prism mirror'];
  const overlays=['None','Projector grain','Film wear','Light leak'];
  const grades=['Neutral','Acid spectrum','Amber archive','Carnival','Deep space','Thermal night','Silver infrared','Ultraviolet','Imported LUT'];
  let state={style:0,amount:0,speed:.25,scale:.5,flow:.55,light:.65,overlay:0,wear:0,grade:0,gradeMix:.8};
  let gl,canvas,program,buffer,imageTex,lutTex,u,failed=false,lutSize=16,custom=null,activeLook='Off';
  const vertex='attribute vec2 p; varying vec2 uv; void main(){uv=(p+1.)*.5;gl_Position=vec4(p,0.,1.);}';
  const frag=`
    precision highp float;
    varying vec2 uv;
    uniform sampler2D image,lut;
    uniform float t,amount,scale,flow,light,wear,gradeMix,lutN,aspect,energy;
    uniform int style,overlay;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float fbm(vec2 p){float v=0.,a=.54;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.48;}return v;}
    vec3 src(vec2 p){return texture2D(image,clamp(p,0.,1.)).rgb;}
    vec3 palette(float x){return .5+.5*cos(6.28318*(x+vec3(.0,.33,.67)));}
    vec3 grade(vec3 c){
      c=clamp(c,0.,1.);float n=lutN;
      float z=c.b*(n-1.),z0=floor(z),z1=min(n-1.,z0+1.);
      vec2 a=vec2((c.r*(n-1.)+z0*n+.5)/(n*n),(c.g*(n-1.)+.5)/n);
      vec2 b=vec2((c.r*(n-1.)+z1*n+.5)/(n*n),(c.g*(n-1.)+.5)/n);
      return mix(texture2D(lut,a).rgb,texture2D(lut,b).rgb,fract(z));
    }
    void main(){
      vec2 p=(uv-.5)*vec2(aspect,1.);float r=length(p);
      vec3 original=src(uv),col=original;
      float a=clamp(amount*(1.+energy*.25),0.,1.);
      if(style==1){
        // Translucent moving oil films, with narrow interference at their boundaries.
        vec2 q=p*(1.5+scale*5.);
        vec2 warp=vec2(fbm(q+vec2(t*.12,-t*.08)),fbm(q+vec2(-t*.07,t*.11)+19.));
        float field=fbm(q+warp*(1.+flow*3.)+vec2(t*.09,0.));
        float second=fbm(q*1.7-warp*2.+vec2(8.,t*.07));
        float membrane=smoothstep(.36,.45,field)-smoothstep(.57,.69,field);
        float rim=1.-smoothstep(.0,.026,abs(field-.49));
        float thickness=field*2.5+second*.5+t*.015;
        vec3 oil=palette(thickness)*(.3+light*.85);
        oil+=rim*vec3(1.,.72,.36)*.35;
        vec2 bend=(warp-.5)*.045*a*flow;
        col=mix(src(uv+bend),oil,clamp(membrane*.86+rim*.14,0.,1.));
        col=mix(original,col,a);
      }else if(style==2){
        vec2 q=p*(2.+scale*4.);
        float cloud=fbm(q+vec2(fbm(q+t*.035),fbm(q+17.-t*.03))*2.);
        float filament=pow(clamp(cloud*1.2,0.,1.),3.);
        vec3 sky=vec3(.008,.015,.045)+palette(cloud*.65+.55)*filament*(.3+light);
        vec2 grid=p*(65.+scale*100.)+vec2(t*.03,0.);
        vec2 id=floor(grid),f=fract(grid)-.5;
        vec2 jitter=vec2(hash(id),hash(id+31.))*.75-.375;
        float star=(1.-smoothstep(.015,.12,length(f-jitter)))*step(.78,hash(id+7.));
        sky+=star*mix(vec3(.55,.75,1.),vec3(1.,.68,.36),hash(id+4.))*2.;
        vec2 z=p-vec2(.24*sin(t*.12),.1*cos(t*.1));float rad=.18+.08*scale;
        float d=length(z);
        if(d<rad){
          vec3 n=vec3(z/rad,sqrt(max(0.,1.-dot(z,z)/(rad*rad))));
          float surf=fbm(n.xy*5.+n.z*2.+t*.03);
          float lit=max(0.,dot(n,normalize(vec3(-.7,.5,.8))));
          sky=mix(vec3(.04,.08,.17),palette(surf*.6+.5)*.8,lit)*(.35+light);
        }
        sky+=vec3(.15,.35,.8)*exp(-abs(d-rad)*55.)*.32;
        col=mix(original,sky,a);
      }else if(style==3){
        // Low-light double exposure and sparse phosphor contours.
        float n=fbm(p*(2.+scale*5.)+vec2(t*.06,0.));
        vec2 q=uv+vec2(sin(uv.y*42.+t)*.003*flow,0.);
        float l=dot(src(q),vec3(.2126,.7152,.0722));
        float ghost=fbm(p*3.+vec2(n*3.,t*.035));
        float edge=1.-smoothstep(.0,.025,abs(ghost-.53));
        float veil=smoothstep(.43,.72,ghost);
        vec3 ir=mix(vec3(.008,.012,.018),vec3(.22,.8,.72),pow(l,1.5)*(.5+light*.5));
        ir+=vec3(.42,.12,.6)*veil*.45+vec3(.2,.85,.7)*edge*.23;
        col=mix(original,ir,a);
      }else if(style==4){
        float l=dot(original,vec3(.2126,.7152,.0722));
        float haze=fbm(p*3.+vec2(t*.02,0.));
        vec3 night=vec3(.008,.015,.026)+vec3(.07,.17,.18)*pow(l,1.6);
        night+=vec3(.025,.055,.07)*haze;
        vec2 path=vec2(.34*sin(t*.17),.15*cos(t*.13)+.03);
        float d=length(p-path);
        float halo=exp(-d*(32.+scale*55.));
        float core=1.-smoothstep(.001,.008,d);
        float wake=exp(-abs(p.y-path.y)*70.)*exp(-abs(p.x-path.x+.06)*10.);
        night+=vec3(.7,.95,1.)*(core*2.+halo*1.4+wake*.18*flow);
        vec2 grid=p*(80.+scale*90.);
        float dust=step(.995,hash(floor(grid)))*(1.-smoothstep(.02,.22,length(fract(grid)-.5)));
        night+=vec3(.3,.5,.55)*dust;
        col=mix(original,night,a);
      }else if(style==5){
        float angle=atan(p.y,p.x+.00001);
        float sector=6.28318/(4.+floor(scale*8.));
        float th=abs(mod(angle+t*.06+sector*.5,sector)-sector*.5);
        vec2 mirror=vec2(cos(th),sin(th))*r;
        float glass=fbm(mirror*(4.+flow*7.)+vec2(t*.09,-t*.04));
        vec3 prism=palette(glass*2.+r*.3+t*.015)*(.35+light*.75);
        float rim=1.-smoothstep(.0,.025,abs(glass-.52));
        prism+=rim*vec3(.45,.35,.6);
        col=mix(original,mix(src(.5+mirror/vec2(aspect,1.)),prism,.76),a);
      }
      if(overlay!=0){
        float grain=hash(gl_FragCoord.xy+vec2(mod(t*45.,113.),mod(t*31.,97.)))-.5;
        col+=grain*wear*.17;
        if(overlay==2){
          float dust=step(.996,hash(floor(uv*vec2(900.,520.))+floor(t*8.)));
          float line=1.-smoothstep(.0002,.0018,abs(fract(uv.x*7.+noise(vec2(floor(t*.7),2.)))-.5));
          col=mix(col,vec3(.08),wear*(dust*.75+line*.24));
        }else if(overlay==3){
          float leak=exp(-abs(uv.x-.06-.12*sin(t*.21))*7.);
          col+=wear*leak*vec3(.65,.16,.04);
        }
      }
      col=mix(col,grade(col),gradeMix);
      gl_FragColor=vec4(clamp(col,0.,1.),1.);
    }`;
  function gradeColor(c,id){
    const [r,g,b]=c,l=.2126*r+.7152*g+.0722*b;
    switch(id){
      case 1:return [r*1.17-.07*b,g*1.13,b*1.2-.08*r];
      case 2:return [r*1.13+.035*l,g*.98+.025*l,b*.78+.04*l];
      case 3:return [r*1.12+.09*b,g*.98+.05*r,b*1.12+.08*g];
      case 4:return [r*.82+.07*b,g*.98+.04*b,b*1.19+.035*l];
      case 5:return [Math.max(0,l*2-.35),Math.max(0,1-Math.abs(l-.58)*2),Math.max(0,.65-l*.7)];
      case 6:return [l*.88,l*1.02,l*1.08];
      case 7:return [r*1.08+b*.14,g*.83,b*1.2+.03*l];
      default:return c;
    }
  }
  function makeLut(id){
    const n=id===8&&custom?custom.n:16, data=new Uint8Array(n*n*n*4);
    for(let b=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){
      const idx=r+n*g+n*n*b;
      const col=id===8&&custom?custom.data[idx]:gradeColor([r/(n-1),g/(n-1),b/(n-1)],id);
      const pos=(g*n*n+b*n+r)*4;
      for(let k=0;k<3;k++)data[pos+k]=Math.round(Math.max(0,Math.min(1,col[k]))*255);
      data[pos+3]=255;
    }
    lutSize=n;
    if(gl){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,lutTex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n*n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,data);gl.activeTexture(gl.TEXTURE0);}
  }
  function init(){
    if(gl||failed)return;
    try{
      canvas=document.createElement('canvas');gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
      if(!gl)throw Error('WebGL unavailable');
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;failed=true;});
      canvas.addEventListener('webglcontextrestored',()=>{gl=null;failed=false;});
      const compile=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
      program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const texture=()=>{const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
        for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return tex;};
      gl.activeTexture(gl.TEXTURE0);imageTex=texture();gl.activeTexture(gl.TEXTURE1);lutTex=texture();gl.activeTexture(gl.TEXTURE0);
      u=Object.fromEntries(['image','lut','t','amount','scale','flow','light','wear','gradeMix','lutN','aspect','energy','style','overlay'].map(k=>[k,gl.getUniformLocation(program,k)]));
      makeLut(state.grade);
    }catch(e){console.warn('Projection Lab',e);gl=null;failed=true;}
  }
  function draw(ctx,w,h,{energy=0}={}){
    if(!state.style&&!state.overlay&&!state.grade)return;
    init();if(!gl)return;
    try{
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,imageTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ctx.canvas);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,lutTex);gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.image,0);gl.uniform1i(u.lut,1);gl.uniform1i(u.style,state.style);gl.uniform1i(u.overlay,state.overlay);
      const vals={t:performance.now()/1000*(.08+state.speed*1.8),amount:state.amount,scale:state.scale,flow:state.flow,light:state.light,wear:state.wear,gradeMix:state.grade?state.gradeMix:0,lutN:lutSize,aspect:w/h,energy};
      for(const [k,v] of Object.entries(vals))gl.uniform1f(u[k],v);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);ctx.drawImage(canvas,0,0,w,h);
    }catch(e){console.warn('Projection Lab render',e);failed=true;gl=null;}
  }
  function parseCube(text){
    let n=0;const data=[];
    for(const line of text.split(/\r?\n/)){
      const s=line.split('#')[0].trim();if(!s||/^TITLE\b/i.test(s))continue;
      const parts=s.split(/\s+/);
      if(parts[0]==='LUT_3D_SIZE'){n=Number(parts[1]);continue;}
      if(parts[0]==='DOMAIN_MIN'||parts[0]==='DOMAIN_MAX'){const expected=parts[0]==='DOMAIN_MIN'?0:1;if(parts.length!==4||parts.slice(1).some(x=>Number(x)!==expected))throw Error('Only the standard 0–1 LUT domain is supported');continue;}
      if(parts.length===3&&parts.every(x=>Number.isFinite(Number(x))))data.push(parts.map(Number));
      else throw Error('Unsupported LUT directive');
    }
    if(!Number.isInteger(n)||n<2||n>64||data.length!==n*n*n)throw Error('Expected a 2–64 point 3D .cube LUT');
    return {n,data};
  }
  function mount(root){
    if(!root)return;
    const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
    root.append(el('p','Choose a look, then shape the motion and color. The treatment covers the full Stargate field.'));
    const refreshers=[];
    function select(label,options,get,set){
      const l=el('label',label+' '),s=el('select');s.dataset.projectionSetting=label;options.forEach((v,i)=>{const o=el('option',v);o.value=i;s.append(o);});
      s.onchange=()=>{set(Number(s.value));update();};l.append(s);root.append(l);refreshers.push(()=>{s.value=String(get());});
    }
    function update(){refreshers.forEach(f=>f());}
    refreshUI=update;
    select('Look',[...Object.keys(looks),'Custom'],()=>activeLook==='Custom'?Object.keys(looks).length:Math.max(0,Object.keys(looks).indexOf(activeLook)),i=>{
      if(i===Object.keys(looks).length)return;activeLook=Object.keys(looks)[i];const [style,amount,speed,scale,flow,light,overlay,wear,grade]=looks[activeLook];
      Object.assign(state,{style,amount,speed,scale,flow,light,overlay,wear,grade,gradeMix:.85});makeLut(grade);
    });
    const manual=()=>{activeLook='Custom';refreshUI();};
    select('Projection',styles,()=>state.style,i=>{state.style=i;manual();});
    for(const [k,name] of [['amount','Intensity'],['speed','Motion speed'],['scale','Scale'],['flow','Flow'],['light','Light'],['wear','Overlay strength'],['gradeMix','LUT strength']]){
      const l=el('label',name+' '),s=el('input'),o=el('output');s.dataset.projectionSetting=k;s.type='range';s.min=0;s.max=1;s.step=.01;
      s.oninput=()=>{state[k]=Number(s.value);manual();o.textContent=Math.round(state[k]*100)+'%';};
      l.append(s,o);root.append(l);refreshers.push(()=>{s.value=state[k];o.textContent=Math.round(state[k]*100)+'%';});
    }
    select('Overlay',overlays,()=>state.overlay,i=>{state.overlay=i;manual();});
    select('Color LUT',grades,()=>state.grade,i=>{if(i===8&&!custom)return;state.grade=i;makeLut(i);manual();});
    const file=el('input');file.type='file';file.accept='.cube';const status=el('small','Import a 3D .cube LUT, up to 64 points.');
    file.onchange=async()=>{try{if(!file.files[0])return;custom=parseCube(await file.files[0].text());state.grade=8;makeLut(8);manual();status.textContent='Loaded '+file.files[0].name;update();}catch(e){status.textContent=e.message;}};
    root.append(file,status);update();
  }
  let refreshUI=()=>{};
  function snapshot(){return {...state,grade:state.grade===8?0:state.grade};}
  function restore(saved){
    if(!saved||typeof saved!=='object')return;
    for(const k of ['amount','speed','scale','flow','light','wear','gradeMix'])if(Number.isFinite(saved[k]))state[k]=Math.max(0,Math.min(1,saved[k]));
    for(const [k,max] of [['style',5],['overlay',3],['grade',7]])if(Number.isInteger(saved[k])&&saved[k]>=0&&saved[k]<=max)state[k]=saved[k];
    activeLook='Custom';makeLut(state.grade);refreshUI();
  }
  function randomize(){state.style=Math.floor(Math.random()*styles.length);state.amount=.2+Math.random()*.8;state.speed=Math.random();state.scale=.2+Math.random()*.8;
    state.flow=Math.random();state.light=.2+Math.random()*.8;state.overlay=Math.floor(Math.random()*overlays.length);state.wear=Math.random();state.grade=Math.floor(Math.random()*grades.length);state.gradeMix=.25+Math.random()*.75;
    activeLook='Custom';makeLut(state.grade);refreshUI();}
  window.aftertimeProjection={draw,mount,state,parseCube,snapshot,restore,randomize};
})();
