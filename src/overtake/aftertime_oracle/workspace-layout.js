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
  if(previewActions){
    const settings=document.createElement('details');settings.className='preview-settings';
    const summary=document.createElement('summary');summary.textContent='VIEW SETTINGS';settings.append(summary);
    for(const child of [...previewActions.children])settings.append(child);
    previewActions.prepend(settings);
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
  let size='balanced';
  try{const saved=localStorage.getItem('aftertime-preview-size');if(saved in shares&&saved!=='mini')size=saved;}catch(_){}
  const field=dock.querySelector('.canvas-wrap'),topbar=studio.querySelector('.topbar');
  const miniHost=document.createElement('div');miniHost.className='mini-aperture';miniHost.hidden=true;
  miniHost.setAttribute('aria-label','Mini Stargate preview');topbar.append(miniHost);
  const miniQuick=document.createElement('div');miniQuick.className='mini-quick';miniQuick.hidden=true;topbar.append(miniQuick);
  const quickNav=dock.querySelector('.video-quick-nav'),touchQuick=dock.querySelector('.touch-quick');
  const caption=field.querySelector('.canvas-caption');
  const enlarge=document.createElement('button');enlarge.type='button';enlarge.textContent='LARGER PREVIEW';
  enlarge.onclick=()=>{size='balanced';apply();};
  miniQuick.append(enlarge);
  const pin=document.getElementById('pin-preview');
  if(pin){const fresh=pin.cloneNode(true);pin.replaceWith(fresh);fresh.onclick=()=>{size=size==='hidden'?'balanced':'hidden';apply();};}
  function apply(){
    area.dataset.dock=size==='hidden'?'hidden':size==='mini'?'mini':'top';
    miniHost.hidden=size!=='mini';miniQuick.hidden=size!=='mini';
    if(size==='mini'){
      caption.hidden=true;
      if(quickNav)miniQuick.append(quickNav);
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
    area.style.setProperty('--share',shares[size]*100+'%');
    area.style.setProperty('--share-factor',String(shares[size]||.55));
    select.value=size;
    const button=document.getElementById('pin-preview');
    if(button){button.textContent=size==='hidden'?'SHOW PREVIEW':'HIDE PREVIEW';button.setAttribute('aria-pressed',String(size!=='hidden'));}
    try{localStorage.setItem('aftertime-preview-size',size);}catch(_){}
  }
  select.onchange=()=>{size=select.value;apply();};apply();
})();
