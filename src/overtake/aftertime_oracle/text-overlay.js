(() => {
  'use strict';
  const state={text:'',size:.42,opacity:.9,x:.5,y:.82,color:'#d7fff1',motion:'STILL',react:false,influence:false,
    font:'system-ui',weight:'700',italic:false,tracking:0,outline:0,glow:.25};
  const families=[
    ['General',['system-ui','sans-serif','serif','monospace','cursive','fantasy']],
    ['Sans',['Arial','Helvetica','Helvetica Neue','Avenir Next','Futura','Gill Sans','Optima','Verdana','Trebuchet MS','DIN Alternate']],
    ['Serif',['Georgia','Times New Roman','Baskerville','Palatino','Didot','Hoefler Text','Copperplate']],
    ['Mono',['Menlo','Monaco','Courier New','SF Mono','Consolas']],
    ['Display',['Impact','American Typewriter','Marker Felt','Chalkboard SE','Papyrus','Luminari']],
    ['From your assets',['Malina Brush','Futura Condensed','Futura Display']]
  ];
  const aliases={'Malina Brush':['Malina','Malina Regular'],'Futura Condensed':['Futura Condensed','Futura Condensed Medium'],
    'Futura Display':['Futura Display','Futura Display Medium']};
  let serial=0,layer,layerCtx;
  const generic=new Set(['system-ui','sans-serif','serif','monospace','cursive','fantasy']);
  function fontStack(name){return generic.has(name)?name:JSON.stringify(name)+', '+(name.startsWith('ATUser')?'sans-serif':'system-ui');}
  function hash(text){let n=2166136261;for(const c of text){n^=c.codePointAt(0);n=Math.imul(n,16777619);}return n>>>0;}
  function mount(container){
    if(!container)return;
    const signage=document.createElement("div");signage.className="signage-slot";container.append(signage);
    const field=document.createElement('input');field.type='text';field.maxLength=80;field.placeholder='Artist or show name';field.setAttribute('aria-label','Title text');field.oninput=()=>state.text=field.value;container.append(field);
    for(const [label,value] of [['MOONGRIFFIN','MOONGRIFFIN'],['CLEAR','']]){const b=document.createElement('button');b.type='button';b.className='button secondary';b.textContent=label;b.onclick=()=>{state.text=value;field.value=value;};container.append(b);}
    const fontLabel=document.createElement('label');fontLabel.textContent='TITLE FONT ';
    const fonts=document.createElement('select');fonts.dataset.titleSetting='font';fonts.setAttribute('aria-label','Title font');
    function option(parent,name,value){const o=document.createElement('option');o.textContent=name;o.value=value;parent.append(o);}
    for(const [group,names] of families){const g=document.createElement('optgroup');g.label=group;fonts.append(g);for(const name of names)option(g,name,name);}
    fonts.value=state.font;fonts.onchange=()=>{state.font=fonts.value;};
    fontLabel.append(fonts);container.append(fontLabel);
    const imported=document.createElement('optgroup');imported.label='Imported this session';fonts.append(imported);
    const fileLabel=document.createElement('label');fileLabel.textContent='IMPORT FONTS ';
    const files=document.createElement('input');files.type='file';files.accept='.otf,.ttf,.woff,.woff2';files.multiple=true;
    const status=document.createElement('small');status.textContent='System fonts depend on the browser. Import your own font files for exact typography. Files stay in this browser session.';
    files.onchange=async()=>{
      for(const file of files.files){
        try{
          const name='ATUser'+(++serial),face=new FontFace(name,await file.arrayBuffer());
          await face.load();document.fonts.add(face);option(imported,file.name.replace(/\.[^.]+$/,''),name);
          fonts.value=name;state.font=name;status.textContent='Loaded '+file.name;
        }catch(_){status.textContent='Could not load '+file.name;}
      }
      files.value='';
    };
    fileLabel.append(files);container.append(fileLabel,status);
    // Asset names may be available as installed local fonts. Import is the fallback.
    for(const [alias,names] of Object.entries(aliases)){
      const face=new FontFace(alias,'local('+JSON.stringify(names[0])+'), local('+JSON.stringify(names[1])+')');
      face.load().then(f=>document.fonts.add(f)).catch(()=>{});
    }
    function slider(key,label,min,max){
      const wrap=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');
      wrap.textContent=label+' ';input.dataset.titleSetting=key;input.type='range';input.min=min;input.max=max;input.step=.01;input.value=state[key];
      const refresh=()=>out.textContent=Math.round(state[key]*100)+'%';
      input.setAttribute('aria-label','Title '+label.toLowerCase());
      input.oninput=()=>{state[key]=Number(input.value);refresh();};refresh();wrap.append(input,out);container.append(wrap);
    }
    for(const [key,label,min,max] of [['size','SIZE',0,1],['opacity','OPACITY',0,1],['x','HORIZONTAL',0,1],['y','VERTICAL',0,1],['tracking','LETTER SPACING',0,1],['outline','OUTLINE',0,1],['glow','GLOW',0,1]])slider(key,label,min,max);
    const color=document.createElement('label');color.textContent='COLOR ';const picker=document.createElement('input');picker.dataset.titleSetting='color';picker.type='color';picker.value=state.color;picker.oninput=()=>state.color=picker.value;color.append(picker);container.append(color);
    const weight=document.createElement('label');weight.textContent='WEIGHT ';const weights=document.createElement('select');weights.dataset.titleSetting='weight';
    for(const v of ['300','400','500','600','700','800','900'])option(weights,v,v);
    weights.value=state.weight;weights.onchange=()=>state.weight=weights.value;weight.append(weights);container.append(weight);
    const motion=document.createElement('label');motion.textContent='MOTION ';const select=document.createElement('select');
    select.dataset.titleSetting='motion';for(const v of ['STILL','DRIFT','PULSE','SCROLL'])option(select,v,v);
    select.onchange=()=>state.motion=select.value;motion.append(select);container.append(motion);
    for(const [key,label] of [['italic','ITALIC'],['react','REACT TO SOUND'],['influence','TEXT INFLUENCES FIELD']]){
      const wrap=document.createElement('label'),input=document.createElement('input');input.dataset.titleSetting=key;input.type='checkbox';input.onchange=()=>state[key]=input.checked;wrap.append(input,document.createTextNode(label));container.append(wrap);
    }
    window.aftertimeSignage?.mount(signage);
  }
  function influence(){return !state.influence||!state.text.trim()?0:(hash(state.text)%360)/360;}
  function draw(ctx,w,h,frame,energy){
    if(!state.text.trim()||state.opacity<=0)return;
    if(window.aftertimeSignage?.draw(ctx,w,h,frame,energy,state))return;
    if(!layer){layer=document.createElement('canvas');layerCtx=layer.getContext('2d');}
    const c=layerCtx,t=frame*.025,react=state.react?Math.min(1,Math.max(0,Number(energy)||0)):0;
    let x=w*state.x,y=h*state.y;
    if(state.motion==='DRIFT'){x+=Math.sin(t*.38)*w*.08;y+=Math.cos(t*.3)*h*.035;}
    if(state.motion==='SCROLL')x=((x+frame*3)%(w*1.7))-w*.35;
    let size=(28+state.size*130)*(1+react*.3+(state.motion==='PULSE'?Math.sin(t)*.12:0));
    const makeFont=()=>`${state.italic?'italic ':''}${state.weight} ${size}px ${fontStack(state.font)}`;
    c.font=makeFont();let spacing=state.tracking*size*.22;
    const chars=Array.from(state.text),width=()=>c.measureText(state.text).width+Math.max(0,chars.length-1)*spacing;
    let tw=width();if(tw>w*.94){const scale=w*.94/tw;size*=scale;spacing*=scale;c.font=makeFont();tw=width();}
    const pad=Math.ceil(12+state.glow*32+state.outline*5),lw=Math.ceil(tw+pad*2),lh=Math.ceil(size*1.8+pad*2);
    if(layer.width!==lw||layer.height!==lh){layer.width=lw;layer.height=lh;}
    c.clearRect(0,0,lw,lh);c.font=makeFont();c.textBaseline='middle';c.textAlign='left';
    c.fillStyle=state.color;c.strokeStyle='#10151c';c.lineWidth=state.outline*size*.06;
    c.shadowColor=state.color;c.shadowBlur=state.glow*24;
    const cy=lh/2;
    function paint(method){
      if(!spacing){c[method](state.text,pad,cy);return;}
      let xx=pad;for(const ch of chars){c[method](ch,xx,cy);xx+=c.measureText(ch).width+spacing;}
    }
    if(state.outline>0){c.shadowBlur=0;paint('stroke');c.shadowBlur=state.glow*24;}
    paint('fill');c.shadowBlur=0;
    ctx.save();ctx.globalAlpha=state.opacity;ctx.drawImage(layer,x-lw/2,y-lh/2);ctx.restore();
  }
  function randomizeStyle(){
    state.size=.22+Math.random()*.7;state.opacity=.35+Math.random()*.65;state.x=.12+Math.random()*.76;state.y=.12+Math.random()*.76;
    state.color='#'+Array.from({length:3},()=>Math.floor(Math.random()*256).toString(16).padStart(2,'0')).join('');
    state.motion=['STILL','DRIFT','PULSE','SCROLL'][Math.floor(Math.random()*4)];state.react=Math.random()<.55;state.influence=Math.random()<.4;
    state.font=families.flatMap(([,names])=>names)[Math.floor(Math.random()*families.flatMap(([,names])=>names).length)];
    state.weight=['400','500','600','700','800'][Math.floor(Math.random()*5)];state.italic=Math.random()<.25;
    state.tracking=Math.random()*.7;state.outline=Math.random()*.65;state.glow=Math.random()*.85;
    document.querySelectorAll('[data-title-setting]').forEach(el=>{const k=el.dataset.titleSetting;el.value=state[k];if(el.type==='checkbox')el.checked=state[k];});
  }
  window.aftertimeText={mount,influence,draw,randomizeStyle,state};
})();
