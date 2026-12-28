(() => {
  'use strict';
  // Independent instances keep effect history separate.
  function createShader(){
  const vertex = `
    attribute vec2 position;
    varying vec2 uv;
    void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}
  `;
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D imageTex,historyTex;
    uniform int mode;
    uniform float amount,rate,scale,feedback,phase,time,energy,ready,aspect;
    const float PI=3.14159265;
    vec2 mirrorUV(vec2 p){return 1.-abs(mod(p,2.)-1.);}
    vec3 src(vec2 p){return texture2D(imageTex,mirrorUV(p)).rgb;}
    vec3 past(vec2 p){return texture2D(historyTex,mirrorUV(p)).rgb;}
    float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      vec2 p=uv, q=p, c=p-.5, k=vec2(c.x*aspect,c.y);
      float a=clamp(amount*(1.+energy*1.5),0.,1.);
      float t=time*(.25+rate*3.)+phase*6.28318;
      float f=2.+scale*18., r=length(k), ang=atan(k.y,k.x+.00001);
      vec3 original=src(p), col=original;
      if(mode==1){
        q+=a*.09*vec2(sin(p.y*f*3.+t*2.),cos(p.x*f*2.-t));col=src(q);
      }else if(mode==2){
        vec2 d=a*(.008+.045*scale)*vec2(cos(t),sin(t*.7));
        col=vec3(src(p+d).r,src(p).g,src(p-d).b);
      }else if(mode==3){
        vec2 z=abs(c)*2.;col=mix(original,src(z),a);
      }else if(mode==4){
        q=.5+rot(a*.025*sin(t))*(c/(1.+a*.045));
        col=mix(original,past(q),ready*min(.97,feedback*a));
      }else if(mode==5){
        vec2 d=vec2(.002+.025*scale,0.);
        vec3 b=(src(p+d)+src(p-d)+src(p+d.yx)+src(p-d.yx)+src(p+2.*d)+src(p-2.*d))/6.;
        col=1.-(1.-original)*(1.-b*a*1.8);
      }else if(mode==6){
        float line=floor(p.y*(90.+scale*350.));
        q.x+=a*.08*sin(line*.08+t*3.);
        col=src(q)*(1.-a*.42*(.5+.5*cos(line*PI)));
      }else if(mode==7){col=mix(original,1.-original,a);
      }else if(mode==8){
        float sides=floor(3.+scale*10.), sector=2.*PI/sides;
        float theta=abs(mod(ang+t*.12+sector*.5,sector)-sector*.5);
        vec2 z=vec2(cos(theta),sin(theta))*r;
        col=mix(original,src(.5+vec2(z.x/aspect,z.y)),a);
      }else if(mode==9){
        float l=lum(original), threshold=.15+scale*.65;
        float mask=smoothstep(threshold-.12,threshold+.08,l);
        vec3 smear=vec3(0.);for(int i=0;i<8;i++){
          float x=float(i)/7.;smear+=src(p-vec2(x*a*.25,0.))/8.;
        }col=mix(original,smear,mask*a);
      }else if(mode==10){
        float key=smoothstep(.02,.22,abs(original.g-max(original.r,original.b)));
        col=mix(original,past(p+vec2(sin(t)*.02,0.)),(1.-key)*a*ready);
      }else if(mode==11){
        vec2 d=vec2(.001+scale*.004,0.);
        float edge=abs(lum(src(p+d))-lum(src(p-d)))+abs(lum(src(p+d.yx))-lum(src(p-d.yx)));
        col=mix(original,vec3(.05,.85,1.)*min(1.,edge*(8.+a*24.)),a);
      }else if(mode==12){
        float z=1.+a*sin(log(r+.015)*f-t*2.)*.3;
        col=src(.5+c*z);
      }else if(mode==13){
        vec2 tile=floor(p*(8.+scale*40.));
        float h=hash(tile+floor(t*2.));
        q.x+=step(1.-a*.65,h)*(h-.5)*a*.7;
        col=mix(src(q),past(q),ready*feedback*step(.58,h)*a);
      }else if(mode==14){
        float n=24.+scale*180.;vec2 z=fract(rot(.785)*p*n)-.5;
        float dotmask=1.-smoothstep(.18,.43,length(z));
        col=mix(original,vec3(lum(original)*1.55*dotmask),a);
      }else if(mode==15){
        float levels=2.+floor(scale*14.);
        vec3 quant=floor(original*levels+.5)/levels;
        col=mix(original,quant,a);
      }else if(mode==16){
        q+=a*.08*vec2(sin(p.y*f*2.+t),sin(p.x*f*2.-t));
        col=src(q);
      }else if(mode==17){
        col=mix(original,abs(original-past(p+vec2(sin(t)*.018,0.)))*2.,a*ready);
      }else if(mode==18){
        vec2 d=c*a*(.025+scale*.14);
        col=vec3(src(p+d).r,original.g,src(p-d).b);
      }else if(mode==19){
        q=.5+rot(a*.04*sin(t))*c/(1.+a*(.015+scale*.08));
        col=mix(original,past(q),ready*min(.97,feedback*a));
      }else if(mode==20){
        q.x=abs(fract(p.x*(1.+scale*4.)+sin(t)*.1)*2.-1.);
        col=mix(original,src(q),a);
      }else if(mode==21){
        float l=lum(original), slice=fract(l*(3.+scale*12.)-t*.3);
        q.y+=a*(slice-.5)*.35;col=mix(original,src(q),a);
      }else if(mode==22){
        vec2 tile=floor(p*(3.+scale*18.));
        q.x+=sin(tile.y*2.+t)*a*.12; q.y+=cos(tile.x+t)*a*.045;
        col=src(q);
      }else if(mode==23){
        float scan=.65+.35*cos(p.y*(100.+scale*550.));
        col=max(original*scan,past(p)*ready*feedback*a);
        col=mix(original,col,a);
      }else if(mode==24){
        // Fractal threshold burn with a hot, irregular edge.
        float n=0.,amp=.55;vec2 z=p*(2.+scale*13.);
        for(int i=0;i<4;i++){n+=amp*hash(floor(z*64.));z=z*2.03+13.7;amp*=.5;}
        float edge=mix(n,lum(original),feedback*.35);
        float cut=1.15-a*1.3,delta=edge-cut;
        float keep=smoothstep(-.025,.025,delta);
        vec3 ember=mix(vec3(.8,.075,.005),vec3(1.,.86,.35),1.-smoothstep(0.,.07,abs(delta)));
        vec3 old=ready>.5?past(p):original;
        col=mix(old,phase>.5?original:vec3(.015,.009,.006),keep);
        col=mix(col,ember,(1.-smoothstep(.0,.075,abs(delta)))*sin(a*3.14159));
      }else if(mode==25||mode==26||mode==27||mode==28){
        vec2 d=vec2((.001+scale*.018)*a/aspect,0.);vec3 sum=vec3(0.);float weight=0.;
        for(int i=-4;i<=4;i++){
          float f=float(i),w=mode==26?1.:exp(-f*f*.18);
          vec2 off=d*f;
          if(mode==27)off=c*f*a*(.006+scale*.035);
          if(mode==28)off=vec2(0.,d.x*f)*(smoothstep(.05,.5,abs(p.y-.5)));
          if(mode==25)off=vec2(d.x*f,d.x*float((i+4)%3-1));
          sum+=src(p+off)*w;weight+=w;
        }col=mix(original,sum/weight,a);
      }else if(mode==29){
        float l=lum(original);vec3 falseCol=mix(vec3(.08,.12,.55),vec3(.15,.95,.35),smoothstep(.1,.5,l));
        falseCol=mix(falseCol,vec3(1.,.18,.04),smoothstep(.55,.9,l));col=mix(original,falseCol,a);
      }else if(mode==30){
        float g=hash(p*vec2(1831.,1033.)+fract(time)*97.)-.5;
        float dust=step(.997-scale*.005,hash(floor(p*vec2(720.,420.))+floor(time*24.)));
        col=original+vec3(g*a*.32)-dust*a*.65;
      }else if(mode==31||mode==32){
        vec3 glow=vec3(0.);vec2 d=vec2(.002+scale*.012,0.);
        for(int i=0;i<8;i++){float ang=float(i)*.785398;vec2 off=vec2(cos(ang),sin(ang))*d.x;
          glow+=max(src(p+off)-vec3(.55),0.)/8.;}
        col=original+glow*a*(mode==31?3.:vec3(2.).r)* (mode==31?vec3(1.,.36,.12):vec3(1.));
      }else if(mode==33){
        vec3 rays=vec3(0.);vec2 dir=(.5-p)*(.03+scale*.1);
        for(int i=0;i<10;i++)rays+=max(src(p+dir*float(i))-vec3(.65),0.)/10.;
        col=original+rays*a*3.;
      }else if(mode==34){
        q=.5+rot(a*.15*sin(t))*c/(1.+a*.12*sin(t*.7));col=src(q);
      }else if(mode==35){
        q=.5+rot(a*sin(r*(4.+scale*12.)-t)*.55)*c;col=src(q);
      }else if(mode==36){
        vec2 off=vec2(.001+scale*.004,0.);float e=abs(lum(src(p+off))-lum(src(p-off)))+abs(lum(src(p+off.yx))-lum(src(p-off.yx)));
        col=mix(original,vec3(e*(4.+a*14.)),a);
      }else if(mode==37){
        float key=smoothstep(.15+scale*.5,.23+scale*.5,lum(original));
        col=mix(original,ready>.5?past(p):vec3(0.),a*(1.-key));
      }else if(mode==38){
        float hold=floor(time*(1.+rate*12.)),prev=floor((time-.0167)*(1.+rate*12.));
        col=ready>.5&&hold==prev?mix(original,past(p),a):original;
      }else if(mode==39){
        col=mix(original,past(p-c*a*.012),ready*a*feedback);
      }else if(mode==40){
        float l=lum(original);col=mix(original,vec3(l)*vec3(1.12,.91,.69),a);
      }else if(mode==41){
        float v=1.-smoothstep(.2,.78,length(k));col=original*mix(1.,v,a);
      }else if(mode==42){
        // A deliberately extravagant live-performance composite: spiral warp,
        // RGB separation, solar bloom, spectral color rotation and frame echo.
        float radius=length(k),angle=atan(k.y,k.x+.00001);
        float swirl=a*(.055+scale*.25)*sin(radius*(7.+scale*18.)-t*1.7+sin(angle*3.));
        q=.5+rot(swirl+.12*sin(t*.43))*c/(1.+.09*a*sin(t*.61));
        vec2 split=vec2((.002+scale*.018)*a/aspect,0.);
        vec3 warped=vec3(src(q+split).r,src(q).g,src(q-split).b);
        vec3 glow=max(warped-vec3(.28),0.);
        vec3 spectral=.5+.5*cos(vec3(0.,2.094,4.188)+lum(warped)*5.2+t*.48+radius*5.);
        vec3 echo=ready>.5?past(q)*feedback*.62:vec3(0.);
        col=mix(warped,warped*(.38+spectral*1.55)+glow*1.7+echo,.88*a);
      }else if(mode==43){
        // A View-Master-inspired stereo reel: paired rounded optical windows,
        // small parallax separation, dark molded mask and a tactile center bridge.
        vec2 left=(p-vec2(.25,.5))/vec2(.235,.37),right=(p-vec2(.75,.5))/vec2(.235,.37);
        float dl=length(left),dr=length(right);
        float ml=1.-smoothstep(.965,1.015,dl),mr=1.-smoothstep(.965,1.015,dr);
        float disparity=(.001+scale*.018)*a;
        vec2 lu=.5+left*vec2(.47,.47)-vec2(disparity,0.);
        vec2 ru=.5+right*vec2(.47,.47)+vec2(disparity,0.);
        vec3 l=src(lu)*vec3(1.025,1.0,.985),rr=src(ru)*vec3(.985,1.0,1.025);
        vec3 viewer=vec3(.018,.024,.031);
        viewer=mix(viewer,l,ml);viewer=mix(viewer,rr,mr);
        float outer=min(dl,dr);
        float bevel=(1.-smoothstep(.98,1.05,outer))*(1.-max(ml,mr));
        viewer+=vec3(.13,.16,.17)*bevel;
        float centerBridge=1.-smoothstep(.006,.015,abs(p.x-.5));
        viewer=mix(viewer,vec3(.22,.25,.25),centerBridge*.72);
        float topRail=1.-smoothstep(.008,.02,abs(p.y-.075));
        float bottomRail=1.-smoothstep(.008,.02,abs(p.y-.925));
        viewer=mix(viewer,vec3(.11,.14,.15),max(topRail,bottomRail)*.72);
        col=mix(original,viewer,a);
      }
      gl_FragColor=vec4(clamp(col,0.,1.),1.);
    }
  `;
  let gl,canvas,program,source,history,uniforms,ready=false,lastMode=0,failed=false;
  function compile(type,sourceText){
    const shader=gl.createShader(type);gl.shaderSource(shader,sourceText);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  function texture(){
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    return tex;
  }
  function init(w,h){
    canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    gl=canvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true,antialias:false});
    if(!gl)throw Error('WebGL unavailable');
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;ready=false;});
    program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    uniforms={};for(const n of ['mode','amount','rate','scale','feedback','phase','time','energy','ready','aspect','imageTex','historyTex'])uniforms[n]=gl.getUniformLocation(program,n);
    source=texture();history=texture();gl.uniform1i(uniforms.imageTex,0);gl.uniform1i(uniforms.historyTex,1);
  }
  function draw(input,v){
    if(failed)return null;
    try{
      const w=input.width,h=input.height;if(!w||!h)return null;
      if(!gl)init(w,h);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;ready=false;}
      if(lastMode!==v.mode)ready=false;
      gl.viewport(0,0,w,h);gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,source);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,history);
      gl.uniform1i(uniforms.mode,v.mode);
      for(const n of ['amount','rate','scale','feedback','phase','energy'])gl.uniform1f(uniforms[n],Number(n==='energy'?v.energy*v.react:v[n])||0);
      gl.uniform1f(uniforms.time,Number.isFinite(v.time)?v.time:(Number(v.frame)||0)/60);
      gl.uniform1f(uniforms.ready,ready||v.snapshot?1:0);gl.uniform1f(uniforms.aspect,w/h);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      if(v.snapshot){
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v.snapshot);
      }else gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,w,h,0);
      ready=true;lastMode=v.mode;return canvas;
    }catch(e){failed=true;return null;}
  }
  return {draw,get unavailable(){return failed;},reset(){ready=false;lastMode=0;}};
  }
  window.aftertimeCreateVideoShader=createShader;
  window.aftertimeVideoShader=createShader();
})();
