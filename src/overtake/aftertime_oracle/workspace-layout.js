/* Resizable studio workspace. The preview and controls retain their live DOM nodes. */
(() => {
  'use strict';
  if(document.body.classList.contains('capture-mode'))return;
  const studio=document.querySelector('.studio'), dock=studio.querySelector('.preview-dock');
  const panel=studio.querySelector('.parameter-scroll'), bar=studio.querySelector('.operator-bar');
  if(!dock||!panel||!bar)return;
  const map=dock.querySelector('.canvas-map');
  if(map){
    const details=document.createElement('details');details.className='gesture-settings';
    const summary=document.createElement('summary');summary.textContent='GESTURE ROUTING';
    details.append(summary,map);dock.querySelector('.preview-tools').append(details);
  }
  const previewActions=dock.querySelector('.preview-actions');
  let settingsPanel;
  if(previewActions){
    const settings=document.createElement('details');settings.className='preview-settings';
    const summary=document.createElement('summary');summary.textContent='VIEW SETTINGS';
    settingsPanel=document.createElement('div');settingsPanel.className='preview-settings-panel';
    settings.append(summary,settingsPanel);
    for(const child of [...previewActions.children])settingsPanel.append(child);
    studio.querySelector('.header-actions').prepend(settings);
  }
  // Secondary field settings stay collapsed until needed.
  const toolsRow=dock.querySelector('.preview-tools');
  const fieldSettings=document.createElement('details');fieldSettings.className='field-settings';
  const fieldTitle=document.createElement('summary');fieldTitle.textContent='FIELD SETTINGS';
  fieldSettings.append(fieldTitle,toolsRow);dock.append(fieldSettings);
  const links=studio.querySelector('.header-actions .section-actions');
  if(links){
    const menu=document.createElement('details');menu.className='studio-links';
    const summary=document.createElement('summary');summary.textContent='FILES / HELP';menu.append(summary,links);
    studio.querySelector('.header-actions').prepend(menu);
  }
  const rackOptions=bar.querySelector('.rack-options');
  if(rackOptions){
    // Keep the instrument selector immediately visible. Level and mute stay alongside it.
    bar.querySelector('.rack-controls')?.append(rackOptions);
  }
  const area=document.createElement('div');
  area.className='layout-area';studio.insertBefore(area,dock);area.append(dock,panel);
  document.body.classList.add('layout-studio');
  const menu=document.createElement('div');menu.className='layout-menu';
  const tools=document.createElement('div');tools.className='layout-tools';
  const label=document.createElement('label');label.textContent='PREVIEW SIZE ';
  const select=document.createElement('select');select.setAttribute('aria-label','Stargate preview size');
  for(const [value,name] of [['mini','MINI / HEADER'],['compact','COMPACT'],['balanced','BALANCED'],['large','LARGE'],['hidden','HIDDEN']]){
    const opt=document.createElement('option');opt.value=value;opt.textContent=name;select.append(opt);
  }
  label.append(select);tools.append(label);menu.append(tools);
  studio.querySelector('.header-actions').prepend(menu);
  // The host measures this document to size its iframe. Keep the workspace
  // independent of the iframe's own height to avoid a sizing feedback loop.
  function sizeWorkspace(){
    let viewport=window.innerHeight;
    try{if(window.parent!==window)viewport=window.parent.innerHeight||viewport;}catch(_){viewport=screen.availHeight||760;}
    const height=Math.max(500,Math.min(1050,viewport-(window.parent!==window?130:20)));
    studio.style.setProperty('--studio-height',height+'px');
  }
  sizeWorkspace();window.addEventListener('resize',sizeWorkspace);
  try{if(window.parent!==window)window.parent.addEventListener('resize',sizeWorkspace);}catch(_){}
  // Fit the 16:9 field to the available aperture without cropping it.
  function fitField(){
    const field=dock.querySelector('.canvas-wrap');
    if(!field||!dock.clientWidth||!field.clientHeight||field.parentElement!==dock)return;
    const width=Math.min(dock.clientWidth-6,field.clientHeight*16/9);
    dock.style.setProperty('--field-width',Math.max(1,Math.floor(width))+'px');
  }
  if(typeof ResizeObserver==='function'){
    const observer=new ResizeObserver(fitField);observer.observe(dock);observer.observe(dock.querySelector('.canvas-wrap'));
  }
  window.addEventListener('resize',fitField);
  const shares={mini:0,compact:.36,balanced:.60,large:.73,hidden:0};
  let size='mini';
  try{const saved=localStorage.getItem('aftertime-preview-size-v2');if(saved in shares)size=saved;}catch(_){}
  const field=dock.querySelector('.canvas-wrap'),topbar=studio.querySelector('.topbar');
  const miniHost=document.createElement('div');miniHost.className='mini-aperture';miniHost.hidden=true;
  miniHost.setAttribute('aria-label','Mini Stargate preview');topbar.append(miniHost);
  const miniQuick=document.createElement('div');miniQuick.className='mini-quick';miniQuick.hidden=true;topbar.append(miniQuick);
  const quickNav=dock.querySelector('.video-quick-nav'),touchQuick=dock.querySelector('.touch-quick');
  const caption=field.querySelector('.canvas-caption');
  const enlarge=document.createElement('button');enlarge.type='button';enlarge.textContent='LARGER PREVIEW';
  enlarge.onclick=()=>{size='balanced';apply();};
  miniQuick.append(enlarge);
  const monitorActions=document.createElement('div');monitorActions.className='monitor-actions';
  for(const [label,id] of [['FULL SCREEN','preview-fullscreen'],['POP OUT','preview-popout']]){
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.onclick=()=>document.getElementById(id)?.click();monitorActions.append(button);
  }
  topbar.append(monitorActions);
  const pin=document.getElementById('pin-preview');
  if(pin){const fresh=pin.cloneNode(true);pin.replaceWith(fresh);fresh.onclick=()=>{size=size==='hidden'?'balanced':'hidden';apply();};}
  function apply(){
    area.dataset.dock=size==='hidden'?'hidden':size==='mini'?'mini':'top';
    miniHost.hidden=size!=='mini';miniQuick.hidden=size!=='mini';
    if(size==='mini'){
      caption.hidden=true;
      if(quickNav)document.getElementById('page-video')?.prepend(quickNav);
      if(touchQuick)miniQuick.append(touchQuick);
      miniQuick.append(fieldSettings);
    }else{
      caption.hidden=true;
      if(quickNav)dock.append(quickNav);
      if(touchQuick)dock.append(touchQuick);
      dock.append(fieldSettings);
    }
    if(size==='mini')miniHost.append(field);
    else if(field.parentElement!==dock)dock.prepend(field);
    topbar.classList.toggle('has-mini-preview',size==='mini');
    monitorActions.hidden=size!=='mini';
    area.style.setProperty('--share',shares[size]*100+'%');
    area.style.setProperty('--share-factor',String(shares[size]||.55));
    select.value=size;
    const button=document.getElementById('pin-preview');
    if(button){button.textContent=size==='hidden'?'SHOW PREVIEW':'HIDE PREVIEW';button.setAttribute('aria-pressed',String(size!=='hidden'));}
    try{localStorage.setItem('aftertime-preview-size-v2',size);}catch(_){}
  }
  select.onchange=()=>{size=select.value;apply();};apply();
  // The floating preview keeps the original canvas and its live event handlers.
  const floating=document.createElement('section'),handle=document.createElement('header'),grip=document.createElement('button');
  floating.className='floating-stargate';floating.hidden=true;
  handle.className='floating-handle';handle.textContent='STARGATE / LIVE PREVIEW';
  const close=document.createElement('button');close.type='button';close.textContent='CLOSE';handle.append(close);
  grip.type='button';grip.className='floating-grip';grip.setAttribute('aria-label','Resize Stargate preview');
  floating.append(handle,grip);document.body.append(floating);
  const floatButton=document.createElement('button');floatButton.type='button';floatButton.textContent='FLOAT PREVIEW';
  studio.querySelector('.header-actions').prepend(floatButton);
  const settingsFloat=document.createElement('button');settingsFloat.type='button';settingsFloat.textContent='FLOAT PREVIEW';
  settingsPanel?.append(settingsFloat);
  let floated=false,previousSize=size,rect={x:24,y:80,w:Math.min(640,window.innerWidth-32)};
  try{const saved=JSON.parse(localStorage.getItem('aftertime-float-rect')||'null');if(saved)rect={...rect,...saved};}catch(_){}
  function position(){
    const maxW=Math.max(180,window.innerWidth-12),maxH=Math.max(100,window.innerHeight-12);
    rect.w=Math.max(Math.min(240,maxW),Math.min(rect.w,maxW,(maxH-36)*16/9));
    const h=rect.w*9/16+36;
    rect.x=Math.max(0,Math.min(rect.x,window.innerWidth-rect.w));
    rect.y=Math.max(0,Math.min(rect.y,window.innerHeight-h));
    Object.assign(floating.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:h+'px'});
  }
  function remember(){try{localStorage.setItem('aftertime-float-rect',JSON.stringify(rect));}catch(_){}}
  function floatPreview(){
    if(floated)return;
    previousSize=size;size='balanced';apply();floated=true;
    floating.insertBefore(dock,grip);floating.hidden=false;area.dataset.dock='hidden';position();
    floatButton.textContent=settingsFloat.textContent='DOCK PREVIEW';
  }
  function dockPreview(){
    if(!floated)return;
    area.prepend(dock);floating.hidden=true;floated=false;size=previousSize;apply();
    floatButton.textContent=settingsFloat.textContent='FLOAT PREVIEW';remember();
  }
  floatButton.onclick=settingsFloat.onclick=()=>floated?dockPreview():floatPreview();close.onclick=dockPreview;
  window.addEventListener('aftertime-float-preview',floatPreview);
  window.addEventListener('resize',()=>{if(floated)position();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&floated)dockPreview();});
  function gesture(node,resize){
    let start=null;
    node.addEventListener('pointerdown',e=>{
      if(e.target===close||e.button!==0)return;
      e.preventDefault();node.setPointerCapture(e.pointerId);
      start={id:e.pointerId,x:e.clientX,y:e.clientY,rect:{...rect}};
    });
    node.addEventListener('pointermove',e=>{
      if(!start||e.pointerId!==start.id)return;
      const dx=e.clientX-start.x,dy=e.clientY-start.y;
      if(resize)rect.w=start.rect.w+Math.max(dx,dy*16/9);
      else{rect.x=start.rect.x+dx;rect.y=start.rect.y+dy;}
      position();
    });
    const end=()=>{if(start){start=null;remember();}};
    node.addEventListener('pointerup',end);node.addEventListener('pointercancel',end);node.addEventListener('lostpointercapture',end);
  }
  gesture(handle,false);gesture(grip,true);


  // Preset and bus controls belong to the device workspace, leaving the
  // track selector and navigation visible without horizontal overflow.
  const rackTools=document.createElement('section');rackTools.className='rack-device-tools';
  const card=panel.querySelector('.controls-card'),rack=bar.querySelector('.rack-controls');
  for(const selector of ['#synth-preset','#kit-row','#drum-bus-panel']){
    const node=selector==='#synth-preset'?document.querySelector(selector)?.closest('.preset-row'):document.querySelector(selector);
    if(node)rackTools.append(node);
  }
  if(card&&rackTools.childElementCount)card.prepend(rackTools);
  if(rack)rack.setAttribute('aria-label','Instrument tracks');
  // Device-style pages keep large routing panels within the available workspace.
  function bankDevice(host,entries,label){
    if(!host)return;
    const nav=document.createElement('nav');nav.className='device-bank-nav';nav.setAttribute('aria-label',label);
    const content=document.createElement('div');content.className='device-bank-content';
    const panels=[];
    for(const [name,node] of entries){
      if(!node)continue;
      const section=document.createElement('section');section.className='device-bank-panel';section.append(node);
      const button=document.createElement('button');button.type='button';button.textContent=name;
      const activate=()=>panels.forEach(([b,p])=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));p.hidden=b!==button;});
      button.onclick=activate;panels.push([button,section]);nav.append(button);content.append(section);
    }
    host.prepend(nav,content);
    if(panels.length)panels[0][0].click();
  }
  const master=document.querySelector('.master-fx-panel');
  if(master){
    const title=master.querySelector(':scope > h3');title?.remove();
    bankDevice(master,[['MASTER FX',master.querySelector('#master-fx')],['TRACK INSERTS',master.querySelector('#track-inserts')],['RETURNS',master.querySelector('#oracle-returns')]],'Audio effect sections');
    master.classList.add('banked-device');master.open=true;
  }
  const matrix=document.getElementById('page-matrix');
  if(matrix)bankDevice(matrix,[['MASTER MOD',matrix.querySelector('#master-mod')],['SIDECHAIN',matrix.querySelector('#sidechain-panel')],['VIDEO ROUTING',matrix.querySelector('#video-mod-matrix')]],'Modulation sections');
})();
