(() => {
  'use strict';
  const presets=[
    ['RELAY',['#071217','#16434c','#278b89','#70ded0','#e4f8df']],
    ['EMBER',['#170d1b','#602633','#bc4933','#f39a4b','#ffe0a0']],
    ['ABYSS',['#050e20','#16365c','#126d88','#48c9b0','#c5f4e8']],
    ['VIOLET SIGNAL',['#140d29','#42306f','#8054b6','#d88edd','#ffe0f4']],
    ['NEON CITY',['#110f29','#49245f','#c43286','#36c7dd','#f6ed9b']],
    ['MOSS GOLD',['#141b18','#354d2d','#718441','#c6ad57','#f5e8b1']],
    ['LUNAR',['#101724','#34465d','#728ca5','#becfd9','#f3f4e9']],
    ['OCHRE',['#251820','#694032','#ae713b','#e5ae64','#ffebc6']],
    ['ARCTIC',['#101c33','#28587e','#62aab6','#a6e0df','#efffff']],
    ['CANOPY',['#111b18','#275442','#519452','#a9c76b','#e6ecc2']],
    ['PLASMA',['#200d31','#642579','#bc3b79','#f27864','#ffda8e']],
    ['SULFUR',['#161b20','#434938','#849442','#d0ca61','#fff0ad']],
    ['OXIDE',['#1b1719','#603b34','#9d6242','#65a298','#dde0bc']],
    ['MONO PHOSPHOR',['#07130c','#17452b','#35864b','#79c77c','#e1f3bd']],
    ['ULTRAVIOLET',['#100d24','#31266b','#6145b6','#9678ef','#e2cbff']],
    ['SUNRISE',['#241528','#733956','#c66965','#f3ad78','#fff0c9']]
  ];
  // Three authored stops expand to five colors in linear display space.
  const collections=[
    ['Ocean',[
      ['Bathysphere','061326','126789','b5f6dc'],['Lagoon','082829','20a897','e5f4ba'],
      ['Midnight Tide','101128','3d4f9c','b8dcff'],['Coral Shelf','251531','d06769','ffe5b3']]],
    ['Desert',[
      ['Dune Glass','251721','ae754a','f8e4ae'],['Salt Flats','252135','b58d86','fff1d7'],
      ['Red Mesa','280e19','ba4930','ffce87'],['Saffron Dust','241b12','b8892b','ffeb9e']]],
    ['Forest',[
      ['Fern Vault','0d211b','437949','d1e9a2'],['Mosslight','1b2314','859043','efe2a4'],
      ['Rain Canopy','0c211f','23866a','a2e0b8'],['Birch Mist','172525','76937c','e5e9c9']]],
    ['Space',[
      ['Orion Haze','130d2b','654d9e','f2baf2'],['Solar Wind','280e19','da5d35','fff0a8'],
      ['Europa Ice','0b1933','5284b1','ddf9ff'],['Pulsar','160c2e','a439b6','7af9e6']]],
    ['City',[
      ['Sodium Streets','1c1920','c5833c','ffe8aa'],['Metro Glass','101c29','36798d','b4e9df'],
      ['Night Arcade','200d2d','bc327f','7ce7ed'],['Concrete Rain','141c25','687988','e1e7e6']]],
    ['Film',[
      ['Silver Gelatin','101213','777b79','f4f0e4'],['Sepia Print','211713','94734e','f8e7bf'],
      ['Faded Chrome','251923','b96b61','f6d9a9'],['Bleach Bypass','121719','71817c','e3e5d9']]],
    ['Phosphor',[
      ['Terminal Green','06160c','298e49','cbf8a9'],['Amber Tube','201306','b37822','ffe8a0'],
      ['Blue CRT','08152a','296ba7','b5ecff'],['Red Monitor','200b13','ad3047','ffc1a9']]],
    ['Mineral',[
      ['Malachite','071c19','168665','b1e5aa'],['Amethyst','1b102c','7450a7','ead1ff'],
      ['Carnelian','290e12','bb4931','ffd2a1'],['Azurite','091933','285ea5','a6d9ff']]],
    ['Botanical',[
      ['Orchid Ink','250e2c','a54282','fbd1ed'],['Pollen','211c0a','b99b25','ffed9f'],
      ['Rose Dusk','250f22','ab4f6d','ffd0bb'],['Blue Poppy','111b37','4b68ad','b7d8ff']]],
    ['Weather',[
      ['Thunderhead','11192a','53627e','c6c9d6'],['Aurora Rain','0d2231','2a9e91','b2ebc9'],
      ['Heat Mirage','2a1523','c56950','ffdb8e'],['Snow Glow','172338','819eb6','f2fbff']]],
    ['Plasma',[
      ['Ion Arc','190e2c','733fbc','90e9ff'],['Fusion','2b0b18','dc3e5b','ffda7c'],
      ['Magnetosphere','0a2030','147fa2','78f4ce'],['Corona','26120c','dc7430','fff0ae']]],
    ['Analog',[
      ['Tape Brown','221817','926447','e8c68e'],['Studio Olive','182018','667845','d5d5a2'],
      ['Console Blue','111b2a','416882','c6dbe1'],['Oxide Red','251318','a75143','e9b69b']]],
    ['Luminous',[
      ['Laser Lime','10200b','6ca823','e7ff9c'],['Electric Iris','150f36','6147cf','cbbaff'],
      ['Laser Coral','250e24','cb426c','ffbf8f'],['Laser Cyan','071a2b','008da9','8cffff']]],
    ['Underworld',[
      ['Basalt','121418','494c54','a4a09a'],['Molten Seam','210e12','a13729','ffc66a'],
      ['Cavern Blue','071a23','17637e','87c5ce'],['Sulfur Pool','191b13','82903c','e7e497']]],
    ['Ice',[
      ['Glacier','0c1c30','478eb3','d6faff'],['Frozen Violet','151730','6e78ae','e4dcff'],
      ['Polar Night','0c1724','315472','9fc4d2'],['Frost Rose','22192e','9e82a4','f6dbe3']]],
    ['Oceanic Deep',[
      ['Abyssal Blue','030d1b','123c69','65adcf'],['Vent Field','140d22','683d6e','edac7e'],
      ['Biolume','071820','087f7c','8affd0'],['Trench Violet','0c1029','51437e','a998dc']]],
    ['Analog Video',[
      ['VHS Dawn','21163a','9d537a','f2b083'],['Composite','19212c','478d8d','f1c971'],
      ['Raster Pink','2b1028','b83f7c','f9c4d6'],['Tape Drift','142337','517a9c','c3e0cb']]],
    ['Earth',[
      ['Clay Bank','28191b','a26852','e5c5a0'],['Riverstone','182324','697c76','d5ded1'],
      ['Copper Patina','182323','47897d','d6bc83'],['Terracotta','2b1519','b85c42','f2ba84']]],
    ['Signal',[
      ['Carrier','0d1a21','317e82','a9f3d9'],['Telemetry','101b25','426d96','c9e6fa'],
      ['Interference','1c1028','834d99','e8a9d3'],['Pulse Train','20140b','b37632','fce5a0']]],
    ['Pastel',[
      ['Morning Milk','2b2232','c596aa','fff1df'],['Mint Paper','1c3030','85b8a6','eff4d8'],
      ['Lilac Milk','262440','9d91c5','f1e8ff'],['Peach Paper','30212c','d49981','fff0d4']]],
    ['Monochrome',[
      ['Graphite','101217','626977','dce1e7'],['Warm Gray','1e1a18','79716a','ebe1d2'],
      ['Blue Gray','101a24','627d90','dfebee'],['Ink Gray','17141c','736b7e','e2dce6']]],
    ['Spectral',[
      ['Prism Dust','1b1430','6c64ae','f4d59c'],['Chromatic Fog','132b2d','4e9da4','f2c9a5'],
      ['Diffraction','21123a','8c4f9e','71e6d7'],['Light Split','221422','be626a','a8e6bd']]],
    ['Organic',[
      ['Shell Spiral','261b24','b88384','f7dec2'],['Cell Membrane','102824','419785','d8e9b1'],
      ['Mycelium','201e18','86855c','e7dfb5'],['Aerial Pollen','24241c','a99d55','f2e6b2']]],
    ['Cinema',[
      ['Night Exterior','091620','28546e','e5ad76'],['Desert Matinee','281919','b8754d','f6dbab'],
      ['Cold Thriller','101c25','526f7c','d3dcd5'],['Neon Noir','180e24','a42f63','65d0cd']]],
    ['Infrared',[
      ['Thermal Map','210d28','cf493d','ffe379'],['False Color Leaf','172033','b44f6a','f6b08e'],
      ['Night Vision','06130d','34724b','b5e6a0'],['Heat Echo','251429','aa4364','f5bb78']]],
    ['Minimal',[
      ['Porcelain','282c30','aeb9ba','f7f4e9'],['Ink Wash','111b23','5c7683','dce6df'],
      ['Sandstone','261e19','a1896c','f1dfc1'],['Sage Paper','1b2622','788e7a','e2e9ce']]]
  ];
  function blendHex(a,b,t){
    const aa=[0,2,4].map(i=>parseInt(a.slice(i,i+2),16)),bb=[0,2,4].map(i=>parseInt(b.slice(i,i+2),16));
    return '#'+aa.map((v,i)=>Math.round(v+(bb[i]-v)*t).toString(16).padStart(2,'0')).join('');
  }
  for(const [group,items] of collections)for(const [name,dark,mid,light] of items){
    presets.push([group+' / '+name,['#'+dark,blendHex(dark,mid,.52),'#'+mid,blendHex(mid,light,.53),'#'+light]]);
  }
  function paletteOptions(select){
    const groups=new Map();
    presets.forEach(([name],i)=>{
      const parts=name.split(' / '),group=parts.length>1?parts.shift():'Field classics';
      if(!groups.has(group)){const el=document.createElement('optgroup');el.label=group;select.append(el);groups.set(group,el);}
      const o=document.createElement('option');o.value=i;o.textContent=parts.join(' / ');groups.get(group).append(o);
    });
  }
  const state={preset:0,strength:1,lock:true,skin:false,fade:false,fadeCount:2,fadeB:1,fadeC:2,fadeSeconds:8,fadeIntensity:1,fadeSpread:.65,fadeAuto:false,dissolveType:0,dissolveStrength:1,dissolveWidth:.22,colorSpread:.25,fadeRate:4};
  const fadeClock=window.aftertimeFade.clock();
  // Eight ordered luminance stops, with restrained complementary midtone accents.
  function tint(hex,degrees){
    const [r,g,b]=rgbColor(hex),a=[r,g,b],hi=Math.max(...a),lo=Math.min(...a),d=hi-lo;
    if(d<.025)return hex;
    let h=hi===r?(g-b)/d:hi===g?(b-r)/d+2:(r-g)/d+4;
    h=((h+degrees/60)%6+6)%6;
    const x=d*(1-Math.abs(h%2-1)),v=h<1?[d,x,0]:h<2?[x,d,0]:h<3?[0,d,x]:h<4?[0,x,d]:h<5?[x,0,d]:[d,0,x];
    return '#'+v.map(n=>Math.round((n+lo)*255).toString(16).padStart(2,'0')).join('');
  }
  function expand(cs){
    const [a,b,c,d,e]=cs, mix=(x,y,t)=>blendHex(x.slice(1),y.slice(1),t);
    return [a,b,mix(b,tint(c,24),.62),c,tint(mix(c,d,.55),-18),d,mix(d,e,.56),e];
  }
  const colors=presets.map(p=>expand(p[1]).map(rgbColor));
  let morphColors=null,morphRevision=0,uploadedMorph=-1;
  let paletteTransitionFrom=0,paletteTransitionStart=null,paletteTransitionDuration=18;
  function setMorphPalette(value){morphColors=value;morphRevision++;paletteTransitionStart=null;}
  function transitionState(now=performance.now()){
    if(paletteTransitionStart===null||morphColors)return {from:state.preset,amount:1};
    const progress=Math.max(0,Math.min(1,(now-paletteTransitionStart)/(paletteTransitionDuration*1000)));
    const amount=window.aftertimeFade.ease(progress);
    if(progress>=1){paletteTransitionFrom=state.preset;paletteTransitionStart=null;return {from:state.preset,amount:1};}
    return {from:paletteTransitionFrom,amount};
  }
  function selectPreset(index,seconds=18){
    index=Math.max(0,Math.min(presets.length-1,Math.round(Number(index)||0)));
    if(index!==state.preset&&!morphColors){paletteTransitionFrom=state.preset;paletteTransitionStart=performance.now();paletteTransitionDuration=Math.max(4,Math.min(90,Number(seconds)||18));}
    else paletteTransitionStart=null;
    state.preset=index;fadeClock.reset();notify();
  }

  function rgbColor(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);}
  function fadeState(now){
    if(morphColors)return {base:morphColors,b:morphColors,c:morphColors,phase:0,count:2,auto:false,amount:0,spread:0};
    return {base:colors[state.preset],b:colors[state.fadeB],c:colors[state.fadeC],
      phase:state.fade?fadeClock.tick(now,state.fadeAuto?state.fadeRate*colors.length:state.fadeSeconds):0,
      count:state.fadeAuto?colors.length:state.fadeCount,auto:state.fadeAuto,amount:state.fade?(window.aftertimeVideoMod?.value('palette_fade',state.fadeIntensity)??state.fadeIntensity):0,spread:window.aftertimeVideoMod?.value('palette_spread',state.fadeSpread)??state.fadeSpread};
  }
  function toggleFade(on){
    state.fade=on;if(on)state.lock=true;fadeClock.reset();notify();
  }
  const listeners=[];
  function notify(){for(const fn of listeners)fn();}
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
  let gl,program,texture,paletteTexture,paletteWidth,buffer, surface,failed=false;
  function init(){
    if(gl||failed)return;
    try{
      surface=document.createElement('canvas');gl=surface.getContext('webgl',{preserveDrawingBuffer:true,alpha:false});
      if(!gl)throw Error('WebGL unavailable');
      const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
      program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){uv=(p+1.0)*0.5;gl_Position=vec4(p,0.,1.);}'));
      gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
        precision mediump float; varying vec2 uv; uniform sampler2D img;
        uniform float baseIndex, bIndex, cIndex, transitionFrom, transitionAmount;
        uniform float amount,phase,spread,count,strength,automatic,dissolveType,dissolveStrength,dissolveWidth,colorSpread,palWidth;
        uniform sampler2D paletteTex;
        vec3 pal(float i,float k){return texture2D(paletteTex,vec2((i+.5)/palWidth,(k+.5)/8.)).rgb;}
        vec3 ramp(float i,float t){float k=floor(t);return mix(pal(i,k),pal(i,min(k+1.,7.)),fract(t));}
        void main(){
          vec3 src=texture2D(img,uv).rgb;
          float offset=((uv.x*.72+(1.-uv.y)*.28-.5)+sin(uv.x*5.1+(1.-uv.y)*3.2)*.11)*spread;
          float p=fract(phase+offset/(automatic>.5?count:1.))*count;
          float t0=fract(p), f=smoothstep(0.,1.,t0), burnEdge=0.;
          if(dissolveType>.5){
            float x=uv.x,y=1.-uv.y;
            float field=dissolveType<1.5?x:dissolveType<2.5?length(vec2(x-.5,y-.5))*1.4142:
              .5+.25*sin(x*39.+y*17.)+.25*sin(x*73.-y*51.);
            float threshold=.12+.76*clamp(field,0.,1.);
            float band=.025+dissolveWidth*.43;
            f=mix(f,smoothstep(threshold-band,threshold+band,t0),dissolveStrength);
            if(dissolveType>3.5)burnEdge=(1.-smoothstep(0.,.015+dissolveWidth*.19,abs(t0-threshold)))*dissolveStrength;
          }
          float ia=baseIndex,ib=bIndex;
          if(automatic>.5){ia=floor(p);ib=mod(ia+1.,count);}
          else if(p>=1.&&p<2.&&count>2.){ia=bIndex;ib=cIndex;}
          else if(p>=1.){ia=count>2.?cIndex:bIndex;ib=baseIndex;}
          float lum=dot(src,vec3(.2126,.7152,.0722));
          float spatial=sin(uv.x*5.4+uv.y*3.7)*colorSpread*.10;
          float t=clamp(lum+spatial,0.,.9999)*7.;
          vec3 base=ramp(baseIndex,t), from=ramp(ia,t), to=ramp(ib,t);
          vec3 col=mix(base,mix(from,to,f),amount);
          col=mix(ramp(transitionFrom,t),col,transitionAmount);
          col=mix(col,vec3(1.,.48,.12),burnEdge*.65*amount);
          gl_FragColor=vec4(mix(src,col,strength),1.);
        }`));
      gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
      buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      paletteWidth=1;while(paletteWidth<colors.length+1)paletteWidth*=2;
      paletteTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,paletteTexture);
      const data=new Uint8Array(paletteWidth*8*4);
      colors.forEach((palette,i)=>palette.forEach((color,k)=>{const n=(k*paletteWidth+i)*4;for(let c=0;c<3;c++)data[n+c]=Math.round(color[c]*255);data[n+3]=255;}));
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,paletteWidth,8,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      gl.activeTexture(gl.TEXTURE0);texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    }catch(_){gl=null;failed=true;}
  }
  let fallback,fc;
  function grade(ctx,w,h){
    if((!state.lock&&!morphColors)||!state.strength)return;
    const now=performance.now(),fade=fadeState(now),transition=transitionState(now);init();
    if(gl&&morphColors&&uploadedMorph!==morphRevision){
      const data=new Uint8Array(8*4);
      morphColors.forEach((c,i)=>{for(let j=0;j<3;j++)data[i*4+j]=Math.round(c[j]*255);data[i*4+3]=255;});
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,paletteTexture);
      gl.texSubImage2D(gl.TEXTURE_2D,0,colors.length,0,1,8,gl.RGBA,gl.UNSIGNED_BYTE,data);
      uploadedMorph=morphRevision;
    }
    if(gl)try{
      if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;}
      gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,paletteTexture);gl.uniform1i(gl.getUniformLocation(program,'paletteTex'),1);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ctx.canvas);
      for(const [name,value] of [['baseIndex',morphColors?colors.length:state.preset],['bIndex',state.fadeB],['cIndex',state.fadeC],['transitionFrom',transition.from],['transitionAmount',transition.amount]])
        gl.uniform1f(gl.getUniformLocation(program,name),value);
      for(const [name,value] of [['amount',fade.amount],['phase',fade.phase],['spread',fade.spread],['count',fade.count],['strength',state.strength],['automatic',fade.auto?1:0],['dissolveType',state.dissolveType],['dissolveStrength',state.dissolveStrength],['dissolveWidth',state.dissolveWidth],['colorSpread',state.colorSpread],['palWidth',paletteWidth]])
        gl.uniform1f(gl.getUniformLocation(program,name),value);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      ctx.drawImage(surface,0,0,w,h);return;
    }catch(_){gl=null;failed=true;}
    if(!fallback){fallback=document.createElement('canvas');fallback.width=256;fallback.height=144;fc=fallback.getContext('2d',{willReadFrequently:true});}
    fc.drawImage(ctx.canvas,0,0,256,144);const im=fc.getImageData(0,0,256,144),a=im.data;
    const sequence=fade.auto?colors:fade.count===3?[fade.base,fade.b,fade.c]:[fade.base,fade.b];
    const clamp=x=>Math.max(0,Math.min(1,x));
    for(let y=0;y<144;y++)for(let x=0;x<256;x++){
      const i=(y*256+x)*4,t=Math.min(6.999,Math.max(0,(a[i]*.2126+a[i+1]*.7152+a[i+2]*.0722)/255+Math.sin(x/255*5.4+y/143*3.7)*state.colorSpread*.10)*7),j=Math.floor(t),f=t-j;
      const xx=x/255,yy=y/143,offset=((xx*.72+yy*.28-.5)+Math.sin(xx*5.1+yy*3.2)*.11)*fade.spread;
      const pos=(((fade.phase+offset/(fade.auto?sequence.length:1))%1+1)%1)*sequence.length;
      const pi=Math.floor(pos)%sequence.length,pj=(pi+1)%sequence.length;
      const mix=window.aftertimeFade.factor(pos-Math.floor(pos),xx,yy,state.dissolveType,state.dissolveStrength,state.dissolveWidth);
      const cs=fade.base.map((color,k)=>color.map((v,c)=>v+(sequence[pi][k][c]+(sequence[pj][k][c]-sequence[pi][k][c])*mix-v)*fade.amount));
      for(let k=0;k<3;k++){
        let col=cs[j][k]*(1-f)+cs[j+1][k]*f;
        if(state.dissolveType===4){
          const field=.5+.25*Math.sin(xx*39+yy*17)+.25*Math.sin(xx*73-yy*51);
          const threshold=.12+.76*clamp(field),pos=(((fade.phase+offset/(fade.auto?sequence.length:1))%1+1)%1)*sequence.length;
          const edge=(1-Math.min(1,Math.abs(pos-Math.floor(pos)-threshold)/(.015+state.dissolveWidth*.19)))*state.dissolveStrength*.65*fade.amount;
          col=col*(1-edge)+[1,.48,.12][k]*edge;
        }
        const old=colors[transition.from],oldBase=old[j][k]*(1-f)+old[j+1][k]*f;
        col=oldBase+(col-oldBase)*transition.amount;
        a[i+k]=a[i+k]*(1-state.strength)+255*col*state.strength;
      }
    }
    fc.putImageData(im,0,0);ctx.drawImage(fallback,0,0,w,h);
  }
  function draw(){}
  function mount(root){if(!root)return;
    const row=document.createElement('div');row.className='rack-options';const sw=document.createElement('div');sw.className='palette-swatches';
    function refresh(){sel.value=String(state.preset);for(const el of row.querySelectorAll('[data-palette-key]'))el.checked=state[el.dataset.paletteKey];const cs=expand(presets[state.preset][1]);sw.replaceChildren();for(const color of cs){const s=document.createElement('span');s.style.background=color;sw.append(s);}if(state.skin){document.body.style.setProperty('--cyan',cs[3]);document.body.style.setProperty('--amber',cs[4]);document.body.style.setProperty('--line',cs[1]);}else for(const k of ['--cyan','--amber','--line'])document.body.style.removeProperty(k);}
    const l=document.createElement('label');l.textContent='PALETTE ';const sel=document.createElement('select');
    paletteOptions(sel);sel.value=state.preset;sel.onchange=()=>selectPreset(sel.value);l.append(sel);row.append(l);
    for(const [key,name] of [['lock','LOCK FIELD TO PALETTE'],['skin','THEME INTERFACE']]){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=state[key];i.dataset.paletteKey=key;i.onchange=()=>{state[key]=i.checked;notify();};l.append(i,document.createTextNode(name));row.append(l);}
    const fadePanel=document.createElement('div');fadePanel.className='palette-fade-panel';root.append(fadePanel);
    const enable=document.createElement('button');enable.type='button';enable.textContent='FADE';enable.onclick=()=>toggleFade(!state.fade);fadePanel.append(enable);
    const autoLabel=document.createElement('label'),auto=document.createElement('input');auto.type='checkbox';auto.checked=state.fadeAuto;
    auto.onchange=()=>{state.fadeAuto=auto.checked;state.fade=true;state.lock=true;fadeClock.reset();notify();};
    autoLabel.append(auto,document.createTextNode('CYCLE ALL PALETTES'));fadePanel.append(autoLabel);
    const count=document.createElement('select');count.setAttribute('aria-label','Fade palette count');
    for(const n of [2,3]){const o=document.createElement('option');o.value=n;o.textContent=n+' PALETTES';count.append(o);}
    count.onchange=()=>{state.fadeCount=Number(count.value);fadeClock.reset();notify();};fadePanel.append(count);
    const targets=[];
    for(const [key,name] of [['fadeB','PALETTE B'],['fadeC','PALETTE C']]){
      const label=document.createElement('label');label.textContent=name+' ';const select=document.createElement('select');
      paletteOptions(select);select.onchange=()=>{state[key]=Number(select.value);fadeClock.reset();notify();};
      label.append(select);fadePanel.append(label);targets.push([key,select,label]);
    }
    const typeLabel=document.createElement('label');typeLabel.textContent='DISSOLVE TYPE ';
    const type=document.createElement('select');
    for(const [i,name] of ['Crossfade','Horizontal wipe','Radial wipe','Noise dissolve','Burn dissolve'].entries()){
      const opt=document.createElement('option');opt.value=i;opt.textContent=name;type.append(opt);
    }
    type.onchange=()=>{state.dissolveType=Number(type.value);notify();};typeLabel.append(type);fadePanel.append(typeLabel);
    const ranges=[];
    for(const [key,name,min,max,step] of [['fadeSeconds','CYCLE SECONDS',1,60,.5],['fadeRate','SECONDS / PALETTE',.5,30,.5],['dissolveStrength','DISSOLVE INTENSITY',0,1,.01],['dissolveWidth','DISSOLVE WIDTH',0,1,.01],['colorSpread','COLOR SPREAD',0,1,.01],['fadeIntensity','FADE INTENSITY',0,1,.01],['fadeSpread','SCREEN SPREAD',0,1,.01]]){
      const label=document.createElement('label');label.textContent=name+' ';const input=document.createElement('input'),out=document.createElement('output');
      input.type='range';input.min=min;input.max=max;input.step=step;
      input.oninput=()=>{state[key]=Number(input.value);notify();};label.append(input,out);fadePanel.append(label);ranges.push([key,input,out,label]);
    }
    const hint=document.createElement('small');hint.textContent='Cycle all blends through the entire library. Seconds per palette sets the transition rate. Dissolve intensity controls the wipe or noise edge.';fadePanel.append(hint);
    function refreshFade(){
      enable.setAttribute('aria-pressed',String(state.fade));enable.textContent=state.fade?'FADE ON':'FADE OFF';
      auto.checked=state.fadeAuto;type.value=String(state.dissolveType);count.hidden=state.fadeAuto;
      count.value=String(state.fadeCount);for(const [key,select,label] of targets){select.value=String(state[key]);label.hidden=state.fadeAuto||(key==='fadeC'&&state.fadeCount!==3);}
      for(const [key,input,out,label] of ranges){label.hidden=(key==='fadeSeconds'&&state.fadeAuto)||(key==='fadeRate'&&!state.fadeAuto);input.value=state[key];out.textContent=['fadeSeconds','fadeRate'].includes(key)?state[key].toFixed(1)+' s':Math.round(state[key]*100)+'%';}
    }
    listeners.push(refreshFade);refreshFade();
    const sl=document.createElement('label');sl.textContent='GRADE STRENGTH ';const i=document.createElement('input');i.type='range';i.min=0;i.max=1;i.step=.01;i.value=state.strength;i.oninput=()=>{state.strength=Number(i.value);notify();};sl.append(i);row.append(sl);root.append(row,sw);listeners.push(refresh);refresh();
  }
  function mountQuick(root){
    if(!root)return;
    const label=document.createElement('label');label.textContent='COLOR PALETTE ';
    const select=document.createElement('select');select.setAttribute('aria-label','Stargate color palette');
    paletteOptions(select);
    const sw=document.createElement('div');sw.className='palette-swatches';
    const lock=document.createElement('button');lock.type='button';
    const fade=document.createElement('button');fade.type='button';fade.onclick=()=>toggleFade(!state.fade);
    const settings=document.createElement('button');settings.type='button';settings.textContent='FADE SETTINGS';
    settings.onclick=()=>{const tab=document.querySelector('[data-page="video"]');if(tab)tab.click();window.aftertimeStargatePages?.open('COLOR');};
    function refresh(){select.value=String(state.preset);sw.replaceChildren();for(const color of expand(presets[state.preset][1])){const el=document.createElement('span');el.style.background=color;sw.append(el);}lock.textContent=state.lock?'GRADE ON':'GRADE OFF';lock.setAttribute('aria-pressed',String(state.lock));fade.textContent=state.fade?'FADE ON':'FADE OFF';fade.setAttribute('aria-pressed',String(state.fade));}
    select.onchange=()=>selectPreset(select.value);
    lock.onclick=()=>{state.lock=!state.lock;notify();};
    label.append(select);root.append(label,sw,lock,fade,settings);listeners.push(refresh);refresh();
  }
  function selectName(name){const i=presets.findIndex(p=>p[0]===name);if(i<0)return false;
    selectPreset(i);return true;}
  function restore(data){
    if(!data||typeof data!=='object')return;
    for(const k of Object.keys(state)){
      if(typeof state[k]==='boolean'&&typeof data[k]==='boolean')state[k]=data[k];
      else if(typeof state[k]==='number'&&Number.isFinite(data[k])){
        const ranges={preset:[0,presets.length-1],fadeB:[0,presets.length-1],fadeC:[0,presets.length-1],fadeCount:[2,3],dissolveType:[0,3],fadeSeconds:[.1,120],fadeRate:[.1,120]};
        const [lo,hi]=ranges[k]||[0,1];state[k]=Math.max(lo,Math.min(hi,data[k]));
        if(['preset','fadeB','fadeC','fadeCount','dissolveType'].includes(k))state[k]=Math.round(state[k]);
      }
    }
    paletteTransitionFrom=state.preset;paletteTransitionStart=null;fadeClock.reset();notify();
  }
  window.aftertimePalettes={state,presets,colors,setMorphPalette,draw,grade,mount,mountQuick,selectName,transitionState,snapshot:()=>({...state}),restore};
})();
