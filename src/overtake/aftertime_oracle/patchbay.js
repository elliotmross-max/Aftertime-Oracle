/* Live patch-cable overview for the audio, drum and Stargate modulation paths. */
(() => {
  'use strict';
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  let root,lastRendered='';
  function sourceColor(source){let hash=2166136261;for(const char of String(source||'SOURCE')){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}return `hsl(${(hash>>>0)%360} 86% 66%)`;}
  const signalState={mixer:[],sends:[],inserts:[]};
  const insertNames=['OFF','DRIVE','LOW PASS','BIT CRUSH','DELAY','MULTIHEAD DELAY','CHORUS','RING MOD','FILTER / LOW PASS','FILTER / HIGH PASS','FILTER / BAND PASS','FILTER / NOTCH','ORACLE / SLICE GRID','ORACLE / REVERSE TAPE','ORACLE / SPIN DOWN','ORACLE / TAPE DRIFT','ORACLE / METAL COMB','ORACLE / PULSE DUCK','ORACLE / PHASE SWEEP','ORACLE / GRAIN CLOUD','STRIP / SOFT CLIP','STRIP / WARM DRIVE','STRIP / EDGE DRIVE','ABYSSAL PRESSURE / OPEN WATER','ABYSSAL PRESSURE / STEEL HULL','ABYSSAL PRESSURE / GLASS TANK','ABYSSAL PRESSURE / INTAKE PIPE','ABYSSAL PRESSURE / CAVERN POOL','ORACLE / BEAT REPEAT'];
  const escapeText=value=>String(value??'').replace(/[<>]/g,'');
  function cable(kind,from,to,amount,detail='',sourceKey=from){
    const row=el('div');row.className='patch-cable';row.dataset.kind=kind;
    row.style.setProperty('--cable-color',sourceColor(sourceKey));
    const source=el('span',escapeText(from));source.className='patch-endpoint patch-source';
    const wire=document.createElementNS('http://www.w3.org/2000/svg','svg');wire.setAttribute('viewBox','0 0 120 32');wire.setAttribute('preserveAspectRatio','none');wire.setAttribute('aria-hidden','true');
    const path=document.createElementNS(wire.namespaceURI,'path');path.setAttribute('d','M 3 16 C 34 2, 85 30, 117 16');path.setAttribute('class','cable-line');wire.append(path);
    const destination=el('span',escapeText(to));destination.className='patch-endpoint patch-destination';
    const value=el('output',amount===undefined?'LIVE':`${Math.round(Number(amount)*100)}%`);value.className='patch-depth';
    row.append(source,wire,destination,value);if(detail){const note=el('small',detail);note.className='patch-detail';row.append(note);}return row;
  }
  function group(title,kind,items,host){
    const section=el('section');section.className='patch-cable-group';section.dataset.kind=kind;
    const heading=el('h4',title),content=el('div');content.className='patch-cable-list';section.append(heading,content);
    if(!items.length){const empty=el('p','NO PATCHES ACTIVE');empty.className='patch-empty';content.append(empty);}
    else items.forEach(item=>content.append(cable(kind,item.from,item.to,item.amount,item.detail,item.sourceKey||item.from)));
    host.append(section);
  }
  function routeRows(){
    const out=[];
    const outputs=['MASTER','RETURN A','RETURN B'];
    for(let track=0;track<4;track++){
      const mix=signalState.mixer[track]||[],output=outputs[Math.max(0,Math.min(2,Number(mix[2])||0))];
      const activeInserts=(signalState.inserts.slice(track*4,track*4+4)).map((row,index)=>({row,index})).filter(({row})=>Number(row?.[0])>0).map(({row,index})=>`FX${index+1} ${insertNames[Number(row[0])]||'EFFECT'}`);
      const sends=[0,1].map(bus=>Number(signalState.sends[track*2+bus])||0).filter(level=>level>.005);
      const detail=[activeInserts.length?'INSERTS '+activeInserts.join(' › '):'INSERTS CLEAN',sends.map((level,index)=>`SEND ${index?'B':'A'} ${Math.round(level*100)}%`).join(' · ')].filter(Boolean).join(' · ');
      out.push({kind:'signal',from:`TRACK ${track+1}`,to:output,amount:1,detail});
    }
    const audio=window.aftertimeMasterMod?.snapshot?.()||[];
    const audioSources=window.aftertimeMasterMod?.sourceNames||[];
    const audioTargets=window.aftertimeMasterMod?.targetNames||[];
    audio.forEach(([source,target,depth,slew],index)=>{
      if(source<0||Math.abs(depth)<.005)return;
      const from=audioSources[source]||`SOURCE ${source+1}`;
      out.push({kind:'audio',from,to:audioTargets[target]||`TARGET ${target+1}`,sourceKey:from,amount:depth,detail:`CABLE ${String(index+1).padStart(2,'0')} · SLEW ${Math.round(slew*100)}%`});
    });
    const side=window.aftertimeSidechain?.snapshot?.()||[],sideTargets=['VISUAL ONLY','FILTER CUTOFF','FM DEPTH','DRIVE','SYNTH LEVEL','PULSE WIDTH','SPECTRAL MIX'];
    side.forEach(([source,pad,destination,target,depth,attack,release],index)=>{
      if(source<0||destination<0||Math.abs(depth)<.005)return;
      const padName=pad<0?'ALL PADS':`PAD ${pad+1}`;
      const from=`TRACK ${source+1} / ${padName}`;
      out.push({kind:'drum',from,to:`TRACK ${destination+1} / ${sideTargets[target]||'TARGET'}`,sourceKey:from,amount:depth,detail:`SIDECHAIN ${index+1} · A ${Math.round(attack*100)}% · R ${Math.round(release*100)}%`});
    });
    const video=window.aftertimeVideoMod?.state;
    const videoSources=window.aftertimeVideoMod?.sourceNames||[],videoTargets=window.aftertimeVideoMod?.targets||{};
    (video?.routes||[]).forEach((route,index)=>{
      if(!route.enabled||!Number.isInteger(route.from)||!route.to)return;
      const from=videoSources[route.from]||`SOURCE ${route.from+1}`;
      out.push({kind:'visual',from,to:videoTargets[route.to]||route.to,sourceKey:from,amount:route.amount,detail:`STARGATE CABLE ${index+1} · LAG ${Math.round((Number(route.lag)||0)*1000)} ms`});
    });
    return out;
  }
  function refresh(){
    if(!root)return;
    const cables=routeRows(),signature=JSON.stringify(cables);
    if(signature===lastRendered)return;
    lastRendered=signature;root.querySelector('.patch-cable-groups')?.remove();
    const host=el('div');host.className='patch-cable-groups';
    group('TRACK SIGNAL FLOW','signal',cables.filter(x=>x.kind==='signal'),host);
    group('AUDIO MODULATION','audio',cables.filter(x=>x.kind==='audio'),host);
    group('DRUM SIDECHAIN','drum',cables.filter(x=>x.kind==='drum'),host);
    group('STARGATE MODULATION','visual',cables.filter(x=>x.kind==='visual'),host);
    root.append(host);
    const status=root.querySelector('[data-patch-status]');if(status)status.textContent=`${cables.length} LIVE CABLE${cables.length===1?'':'S'}`;
  }
  function openBank(index){
    const button=document.querySelectorAll('#page-matrix .device-bank-nav button')[index];
    if(button){button.click();button.scrollIntoView({block:'nearest',behavior:'smooth'});}
  }
  function routeBuilder(title,sources,targets,connect,kind,existingRoutes=[]){
    const box=el('section');box.className='patch-builder';box.dataset.kind=kind;
    box.append(el('h4',title));
    const moduleBar=el('div');moduleBar.className='patch-module-add';
    const sourceLabel=el('label','ADD SOURCE MODULE');sourceLabel.className='patch-module-select';
    const sourceSelect=el('select');sourceSelect.setAttribute('aria-label',title+' source module');
    sources.forEach((name,index)=>{const option=el('option',name);option.value=String(index);sourceSelect.append(option);});sourceLabel.append(sourceSelect);
    const addSource=el('button','ADD OUTPUT');addSource.type='button';addSource.className='patch-module-add-button';
    const targetLabel=el('label','ADD DESTINATION MODULE');targetLabel.className='patch-module-select';
    const targetSelect=el('select');targetSelect.setAttribute('aria-label',title+' destination module');
    targets.forEach(([key,name])=>{const option=el('option',name);option.value=String(key);targetSelect.append(option);});targetLabel.append(targetSelect);
    const addTarget=el('button','ADD INPUT');addTarget.type='button';addTarget.className='patch-module-add-button';
    moduleBar.append(sourceLabel,addSource,targetLabel,addTarget);box.append(moduleBar);
    const form=el('div');form.className='patch-jack-board';
    const sourceBank=el('div');sourceBank.className='patch-jack-bank patch-output-bank';
    const targetBank=el('div');targetBank.className='patch-jack-bank patch-input-bank';
    sourceBank.append(el('strong','SOURCE MODULES'));
    targetBank.append(el('strong','DESTINATION MODULES'));
    const outputs=[],inputs=[],outputIndices=new Set(),inputIndices=new Set();
    const depth=el('input');depth.type='range';depth.min='-1';depth.max='1';depth.step='.01';depth.value='.5';depth.setAttribute('aria-label',title+' depth');
    const amount=el('output','50%');amount.className='patch-builder-depth';depth.oninput=()=>amount.textContent=`${Math.round(Number(depth.value)*100)}%`;
    const depthField=el('label','NEW CABLE DEPTH ');depthField.className='patch-module-depth';depthField.append(depth,amount);
    const status=el('output','ADD MODULES FROM THE MENUS, THEN PATCH OUTPUT TO INPUT');status.className='patch-jack-status';
    const wirePreview=document.createElementNS('http://www.w3.org/2000/svg','svg');
    wirePreview.classList.add('patch-wire-preview');wirePreview.setAttribute('aria-hidden','true');wirePreview.style.display='none';
    const wirePath=document.createElementNS(wirePreview.namespaceURI,'path');wirePath.setAttribute('class','patch-wire-live');wirePreview.append(wirePath);
    let armedSource=-1,dragSource=-1;
    const setArmed=()=>{
      outputs.forEach(n=>n.classList.toggle('is-armed',Number(n.dataset.patchSource)===armedSource));
      status.textContent=armedSource<0?'ADD MODULES FROM THE MENUS, THEN PATCH OUTPUT TO INPUT':`PATCH ${sources[armedSource]} → CHOOSE INPUT`;
    };
    const hideWire=()=>{wirePreview.style.display='none';};
    const drawWire=e=>{
      if(dragSource<0||!e||typeof form.getBoundingClientRect!=='function'||typeof outputs[dragSource]?.getBoundingClientRect!=='function')return;
      const r=form.getBoundingClientRect(),sourceRect=outputs[dragSource].getBoundingClientRect();
      const width=Math.max(1,r.width),height=Math.max(1,r.height),x0=sourceRect.left-r.left+sourceRect.width/2,y0=sourceRect.top-r.top+sourceRect.height/2;
      const x1=Math.max(0,Math.min(width,e.clientX-r.left)),y1=Math.max(0,Math.min(height,e.clientY-r.top));
      wirePreview.setAttribute('viewBox',`0 0 ${width} ${height}`);wirePreview.setAttribute('width',String(width));wirePreview.setAttribute('height',String(height));
      wirePath.style.setProperty('--cable-color',sourceColor(sources[dragSource]));
      wirePath.setAttribute('d',`M ${x0} ${y0} C ${x0+(x1-x0)*.35} ${y0}, ${x0+(x1-x0)*.65} ${y1}, ${x1} ${y1}`);wirePreview.style.display='block';
    };
    const finish=(sourceIndex,targetIndex)=>{
      const ok=connect(Number(sourceIndex),targets[Number(targetIndex)]?.[0],Number(depth.value));
      const status=root?.querySelector('[data-patch-status]');
      if(status)status.textContent=ok?'CABLE CONNECTED':'ROUTE BANK FULL';
      armedSource=-1;setArmed();hideWire();refresh();return ok;
    };
    function addOutput(index){if(outputIndices.has(index))return;outputIndices.add(index);const module=el('div');module.className='patch-module';module.style.setProperty('--cable-color',sourceColor(sources[index]));
      const jack=el('button',sources[index]);jack.type='button';jack.className='patch-jack patch-output';jack.dataset.patchSource=String(index);jack.setAttribute('aria-label',`Output ${sources[index]}; click or drag to an input`);jack.draggable=true;
      jack.onclick=()=>{armedSource=index;setArmed();};jack.onpointerdown=e=>{dragSource=index;armedSource=index;setArmed();box.classList.add('is-cabling');drawWire(e);};
      jack.ondragstart=e=>{e.dataTransfer?.setData('text/aftertime-source',String(index));armedSource=index;setArmed();};
      module.append(jack);sourceBank.append(module);outputs.push(jack);
    }
    function addInput(index){if(inputIndices.has(index))return;inputIndices.add(index);const module=el('div');module.className='patch-module';module.style.setProperty('--cable-color',sourceColor(sources[0]));
      const jack=el('button',targets[index]?.[1]||String(targets[index]?.[0]));jack.type='button';jack.className='patch-jack patch-input';jack.dataset.patchInput=String(index);jack.setAttribute('aria-label',`Input ${targets[index]?.[1]||'target'}`);
      jack.onclick=()=>{if(armedSource>=0)finish(armedSource,index);};jack.ondragover=e=>e.preventDefault();
      jack.ondrop=e=>{e.preventDefault();const sourceIndex=Number(e.dataTransfer?.getData('text/aftertime-source'));if(Number.isInteger(sourceIndex)&&sourceIndex>=0&&sourceIndex<sources.length)finish(sourceIndex,index);};
      module.append(jack);targetBank.append(module);inputs.push(jack);
    }
    addSource.onclick=()=>addOutput(Number(sourceSelect.value));addTarget.onclick=()=>addInput(Math.max(0,targets.findIndex(([key])=>String(key)===String(targetSelect.value))));
    existingRoutes.forEach(route=>{if(Number.isInteger(route.from)&&route.from>=0&&route.from<sources.length)addOutput(route.from);const input=targets.findIndex(([key])=>String(key)===String(route.to));if(input>=0)addInput(input);});
    form.append(wirePreview);
    form.onpointermove=drawWire;
    form.onpointerup=e=>{
      if(dragSource<0)return;
      let node=e.target,targetIndex=-1;
      while(node&&node!==box){if(node.dataset&&node.dataset.patchInput!==undefined){targetIndex=Number(node.dataset.patchInput);break;}node=node.parentNode;}
      if(targetIndex>=0)finish(dragSource,targetIndex);
      else{armedSource=dragSource;setArmed();}
      dragSource=-1;hideWire();box.classList.remove('is-cabling');
    };
    form.onpointercancel=()=>{dragSource=-1;hideWire();box.classList.remove('is-cabling');};
    form.append(sourceBank,targetBank,depthField,status);box.append(form);return box;
  }
  function mount(node){
    if(!node)return;root=node;root.replaceChildren();root.className='patch-bay';
    const header=el('div');header.className='patch-bay-head';
    const copy=el('div');copy.append(el('p','ROUTING / SIGNAL ARCHITECTURE'),el('h3','Patch Bay'),el('p','Add only the source and destination modules you need, then connect their jacks. Cable color follows the source.'));
    const status=el('strong','0 LIVE CABLES');status.dataset.patchStatus='';header.append(copy,status);root.append(header);
    const controls=el('div');controls.className='patch-bay-actions';
    [['EDIT AUDIO MOD',0],['EDIT DRUM SIDECHAIN',1],['EDIT STARGATE',2]].forEach(([label,index])=>{
      const button=el('button',label);button.type='button';button.onclick=()=>openBank(index);controls.append(button);
    });
    root.append(controls);
    const audio=window.aftertimeMasterMod,video=window.aftertimeVideoMod;
    if(audio?.addRoute&&audio.sourceNames?.length&&audio.targetNames?.length){
      const destinations=audio.targetNames.map((name,index)=>[String(index),name]);
      const existingRoutes=(audio.snapshot?.()||[]).map(([from,to,depth])=>({from,to:String(to),depth})).filter(route=>route.from>=0&&Math.abs(route.depth||0)>.005);
      root.append(routeBuilder('PATCH AUDIO MODULATION',audio.sourceNames,destinations,
        (source,target,depth)=>audio.addRoute(source,Number(target),depth,.04),'audio',existingRoutes));
    }
    if(video?.addRoute&&video.sourceNames?.length&&video.targets){
      const destinations=Object.entries(video.targets);
      const existingRoutes=(video.state?.routes||[]).filter(route=>route.enabled);
      root.append(routeBuilder('PATCH STARGATE MODULATION',video.sourceNames,destinations,
        (source,target,depth)=>video.addRoute(source,target,depth,.05),'visual',existingRoutes));
    }
    const note=el('p','Cable color follows its source module. Add only the modules you need from the menus; patch by clicking an output then an input, or by dragging between jacks. Audio routes are saved with the Move project; Stargate routes stay in this browser.');note.className='patch-bay-note';root.append(note);
    refresh();
  }
  function sync(values){
    if(values&&typeof values==='object'){
      const mixer=String(values.mixer_data||'').split('|').map(x=>x.split(',').map(Number));
      if(mixer.length===4&&mixer.every(row=>row.length===3&&row.every(Number.isFinite)))signalState.mixer=mixer;
      const sends=String(values.oracle_sends||'').split(',').map(Number);
      if(sends.length===8&&sends.every(Number.isFinite))signalState.sends=sends;
      const inserts=String(values.insert_configs||'').split('|').map(x=>x.split(',').map(Number));
      if(inserts.length===16&&inserts.every(row=>row.length===6&&row.every(Number.isFinite)))signalState.inserts=inserts;
    }
    refresh();
  }
  window.aftertimePatchbay={mount,refresh,sync};
})();
