/* Resizable studio workspace. The preview and controls retain their live DOM nodes. */
(() => {
  'use strict';
  if(document.body.classList.contains('capture-mode'))return;
  const studio=document.querySelector('.studio'), dock=studio.querySelector('.preview-dock');
  const panel=studio.querySelector('.parameter-scroll'), bar=studio.querySelector('.operator-bar');
  if(!dock||!panel||!bar)return;
  const fullStudioLink=document.getElementById('full-studio-link');
  if(fullStudioLink){
    fullStudioLink.href=window.location.href;
    fullStudioLink.hidden=window.parent===window;
    fullStudioLink.title='Open the same live Aftertime Oracle workspace as a full browser page';
  }
  const map=dock.querySelector('.canvas-map');
  if(map){
    const details=document.createElement('details');details.className='gesture-settings';
    const summary=document.createElement('summary');summary.textContent='GESTURE ROUTING';
    details.append(summary,map);dock.querySelector('.preview-tools').append(details);
  }
  const previewActions=dock.querySelector('.preview-actions');
  // One View menu owns preview size and window controls. Keep touch controls live.
  const viewActions=document.createElement('div');viewActions.className='view-window-actions';
  if(previewActions){
    for(const child of [...previewActions.children]){
      if(child.id==='preview-popout')studio.querySelector('.header-actions').append(child);
      else if(child.classList.contains('touch-select'))dock.querySelector('.preview-tools').append(child);
      else viewActions.append(child);
    }
    previewActions.remove();
  }
  // Secondary field settings stay collapsed until needed.
  const toolsRow=dock.querySelector('.preview-tools');
  const fieldSettings=document.createElement('details');fieldSettings.className='field-settings';
  const fieldTitle=document.createElement('summary');fieldTitle.textContent='FIELD SETTINGS';
  fieldSettings.append(fieldTitle,toolsRow);dock.append(fieldSettings);
  const links=studio.querySelector('.header-actions .section-actions');
  if(links){
    const menu=document.createElement('details');menu.className='studio-links';
    const summary=document.createElement('summary');summary.textContent='FILES / HELP';
    const items=document.createElement('div');items.className='files-help-items';
    const manualLink=links.querySelector('a[href*="manual"]');
    const recordLink=links.querySelector('#capture-view');
    const status=links.querySelector('#musical-state');
    if(status)studio.querySelector('.header-actions').append(status);
    const menuActions=new WeakMap();
    items.addEventListener('click',event=>{
      let button=event.target.closest?.('button');
      if(!button){
        const x=event.clientX,y=event.clientY;
        button=[...items.querySelectorAll('button')].find(candidate=>{const r=candidate.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;});
      }
      const action=button&&menuActions.get(button);if(!action)return;
      action();queueMicrotask(()=>{menu.open=false;});
    });
    function menuButton(name,action){
      const button=document.createElement('button');button.type='button';button.textContent=name;
      menuActions.set(button,action);items.append(button);
    }
    const dialog=document.createElement('dialog');dialog.className='oracle-manual-dialog';
    const heading=document.createElement('header');heading.textContent='FIELD MANUAL';
    const close=document.createElement('button');close.type='button';close.textContent='CLOSE';
    close.onclick=()=>dialog.close();heading.append(close);
    const frame=document.createElement('iframe');frame.title='Aftertime Oracle field manual';
    const manualStatus=document.createElement('p');manualStatus.setAttribute('role','status');
    const manualFallback=document.createElement('a');manualFallback.textContent='Open manual directly';
    manualFallback.target='_blank';manualFallback.rel='noopener';
    manualFallback.href=manualLink?.href||new URL('./manual.html',document.baseURI).href;
    dialog.append(heading,manualStatus,frame,manualFallback);document.body.append(dialog);
    let manualLoaded=false;
    menuButton('FIELD MANUAL',()=>{
      if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
      if(manualLoaded)return;
      manualStatus.textContent='Loading manual…';
      fetch(manualFallback.href).then(response=>{
        if(!response.ok)throw new Error('Manual unavailable');return response.text();
      }).then(html=>{
        frame.srcdoc=html;manualLoaded=true;manualStatus.textContent='';
      }).catch(()=>{manualStatus.textContent='The manual could not be loaded here. Use the direct link below.';});
    });
    // The Manager may sandbox new tabs. Keep the record view usable in place.
    const recordBar=document.createElement('div');recordBar.className='record-view-bar';
    const exit=document.createElement('button');exit.type='button';exit.textContent='RETURN TO STUDIO';
    const separate=document.createElement('button');separate.type='button';separate.textContent='OPEN SEPARATE WINDOW';
    const feedback=document.createElement('span');feedback.setAttribute('role','status');
    let recordWorkspaceMode=null;
    function closeRecord(){
      dock.classList.remove('inline-record-view');recordBar.remove();
      if(recordWorkspaceMode){window.aftertimeSelectWorkspace?.(recordWorkspaceMode);recordWorkspaceMode=null;}
    }
    exit.onclick=closeRecord;
    separate.onclick=()=>{
      const url=new URL(window.location.href);url.searchParams.set('capture','1');
      let popup=null;try{popup=window.open(url.href,'aftertime-record-view','popup=yes,width=1280,height=720,resizable=yes');}catch(_){}
      feedback.textContent=popup?'Window opened.':'Pop-up blocked. The in-studio view remains available.';
    };
    recordBar.append(exit,separate,feedback);
    menuButton('16:9 RECORD VIEW',()=>{
      recordWorkspaceMode=document.querySelector('.studio-dual-workspace')?.dataset.workspaceMode||'split';
      window.aftertimeSelectWorkspace?.('visual');
      dock.classList.add('inline-record-view');dock.append(recordBar);exit.focus();
    });
    menuButton('PROJECT',()=>window.aftertimeModuleBridge?.openPage('project'));
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&dock.classList.contains('inline-record-view'))closeRecord();});
    links.remove();
    menu.append(summary,items);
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
  const menu=document.createElement('details');menu.className='layout-menu';
  const tools=document.createElement('div');tools.className='layout-tools';
  const label=document.createElement('label');label.textContent='FIELD SIZE ';
  const select=document.createElement('select');select.setAttribute('aria-label','Stargate Field size');
  for(const [value,name] of [['mini','MINI / HEADER'],['compact','COMPACT'],['balanced','BALANCED'],['large','LARGE'],['hidden','HIDDEN']]){
    const opt=document.createElement('option');opt.value=value;opt.textContent=name;select.append(opt);
  }
  label.append(select);tools.append(label,viewActions);menu.append(tools);
  const summary=document.createElement('summary');summary.textContent='VIEW';menu.prepend(summary);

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
  // Measure the dock's allocated space and its controls. Measuring the
  // aperture itself creates a shrinking resize feedback loop.
  function fitField(){
    const field=dock.querySelector('.canvas-wrap');
    if(!field||field.parentElement!==dock||!dock.clientHeight)return;
    const style=getComputedStyle(dock),gap=parseFloat(style.rowGap)||0;
    const siblings=[...dock.children].filter(el=>el!==field&&getComputedStyle(el).display!=='none');
    const used=siblings.reduce((n,el)=>n+el.getBoundingClientRect().height+gap,0)
      +(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0);
    const height=Math.max(40,dock.clientHeight-used-4);
    const width=Math.min(dock.clientWidth-6,height*16/9);
    dock.style.setProperty('--field-width',Math.max(1,Math.floor(width))+'px');
  }
  if(typeof ResizeObserver==='function'){
    const observer=new ResizeObserver(()=>requestAnimationFrame(fitField));
    observer.observe(dock);
    for(const child of dock.children)if(!child.classList.contains('canvas-wrap'))observer.observe(child);
  }
  window.addEventListener('resize',fitField);
  const shares={mini:0,compact:.36,balanced:.60,large:.73,hidden:0};
  let size='balanced';
  try{const saved=localStorage.getItem('aftertime-preview-size-v3');if(saved in shares)size=saved;}catch(_){}
  const field=dock.querySelector('.canvas-wrap'),topbar=studio.querySelector('.topbar');
  const miniHost=document.createElement('div');miniHost.className='mini-aperture';miniHost.hidden=true;
  miniHost.setAttribute('aria-label','Mini Stargate Field');topbar.append(miniHost);
  const miniQuick=document.createElement('div');miniQuick.className='mini-quick';miniQuick.hidden=true;topbar.append(miniQuick);
  const quickNav=dock.querySelector('.video-quick-nav'),touchQuick=dock.querySelector('.touch-quick');
  const caption=field.querySelector('.canvas-caption');
  const enlarge=document.createElement('button');enlarge.type='button';enlarge.textContent='LARGER FIELD';
  enlarge.onclick=()=>{size='balanced';apply();};
  miniQuick.append(enlarge);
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
    area.style.setProperty('--share',shares[size]*100+'%');
    area.style.setProperty('--share-factor',String(shares[size]||.55));
    select.value=size;requestAnimationFrame(fitField);
    try{localStorage.setItem('aftertime-preview-size-v3',size);}catch(_){}
  }
  select.onchange=()=>{size=select.value;apply();};apply();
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
  if(matrix){
    bankDevice(matrix,[['MASTER MOD',matrix.querySelector('#master-mod')],['SIDECHAIN',matrix.querySelector('#sidechain-panel')],['VIDEO ROUTING',matrix.querySelector('#video-mod-matrix')]],'Modulation sections');
    const patchBay=matrix.querySelector('#patch-cables');if(patchBay)matrix.prepend(patchBay);
  }
})();
