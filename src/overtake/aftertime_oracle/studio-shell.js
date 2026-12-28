/* Two independent instruments share the transport and the available workspace. */
(() => {
  'use strict';
  if(document.body.classList.contains('capture-mode'))return;
  const studio=document.querySelector('.studio'), old=studio.querySelector('.layout-area');
  const audioControls=old?.querySelector('.parameter-scroll'), dock=old?.querySelector('.preview-dock');
  const bar=studio.querySelector('.operator-bar'), video=document.getElementById('page-video');
  if(!old||!audioControls||!dock||!bar||!video)return;
  const make=(tag,cls)=>{const el=document.createElement(tag);el.className=cls;return el;};
  const workspace=make('div','studio-dual-workspace');
  const audio=make('section','studio-audio-pane'), visual=make('section','studio-visual-pane');
  audio.setAttribute('aria-label','Audio instruments');visual.setAttribute('aria-label','Stargate visual instrument');
  visual.tabIndex=-1;
  const heading=(tag,title,subtitle)=>{
    const h=make('header','instrument-heading '+tag);
    const text=make('div','instrument-heading-text');
    const small=document.createElement('span');small.textContent=subtitle;
    const name=document.createElement('h2');name.textContent=title;text.append(small,name);h.append(text);return h;
  };
  const ah=heading('audio-heading','AUDIO','');
  const vh=heading('visual-heading','VISUAL','');
  const quickMix=document.createElement('button');quickMix.type='button';quickMix.className='quick-mixer-button';
  quickMix.textContent='MIXER';quickMix.title='Open track levels, meters, routing and master processing';
  quickMix.onclick=()=>window.aftertimeModuleBridge?.openPage('master');ah.append(quickMix);
  const visualHeading=vh.querySelector('h2');
  window.aftertimeSetVisualHeading=()=>{if(visualHeading)visualHeading.textContent='VISUAL';};
  const viewTools=make('div','visual-view-controls');
  const previewLayout=document.getElementById('preview-layout');
  if(previewLayout){
    const label=previewLayout.closest('label');
    if(label)viewTools.append(label);else viewTools.append(previewLayout);
  }
  const previewSizeLabel=document.createElement('label');previewSizeLabel.className='preview-size-label';
  previewSizeLabel.append(document.createTextNode('FIELD SIZE '));
  const previewSize=document.createElement('select');previewSize.id='studio-preview-size';
  previewSize.setAttribute('aria-label','Stargate Field size');
  for(const [value,label] of [['compact','COMPACT'],['balanced','BALANCED'],['large','LARGE'],['custom','CUSTOM'],['hidden','HIDDEN']]){
    const option=document.createElement('option');option.value=value;option.textContent=label;previewSize.append(option);
  }
  previewSizeLabel.append(previewSize);viewTools.append(previewSizeLabel);
  for(const id of ['preview-fullscreen','preview-popout']){
    const button=document.getElementById(id);if(button)viewTools.append(button);
  }
  vh.append(viewTools);
  const nav=bar.querySelector('.studio-pages');
  const videoButton=nav?.querySelector('[data-page="video"]');
  videoButton?.remove();
  if(nav)nav.setAttribute('aria-label','Audio workstation sections');
  const options=bar.querySelector('.rack-options');
  if(options&&nav){
    const settings=make('details','track-settings'),summary=document.createElement('summary');
    summary.textContent='Track settings';settings.open=window.innerWidth>760;
    settings.append(summary,options);nav.after(settings);
  }
  // Keep touch performance within reach, with the full settings in the visual pages.
  const touch=dock.querySelector('.touch-quick');
  if(touch){
    const details=make('details','touch-performance-tools'),summary=document.createElement('summary');
    summary.textContent='Touch performance';details.open=window.innerHeight>=700;
    touch.before(details);details.append(summary,touch);
  }
  const videoScroll=make('div','visual-parameter-scroll');
  video.hidden=false;videoScroll.append(video);
  const canvasWrap=dock.querySelector('.canvas-wrap');
  if(canvasWrap){
    const grip=document.createElement('button');grip.type='button';grip.className='preview-resize-grip';
    grip.setAttribute('aria-label','Resize Stargate Field');grip.title='Drag to resize Stargate Field';
    grip.innerHTML='<span aria-hidden="true"></span>';canvasWrap.append(grip);
  }
  audio.append(ah,bar,audioControls);
  visual.append(vh,dock,videoScroll);
  const divider=make('div','studio-divider');
  divider.tabIndex=0;divider.setAttribute('role','separator');divider.setAttribute('aria-label','Resize audio and visual workspaces');
  divider.setAttribute('aria-orientation','vertical');divider.setAttribute('aria-valuemin','32');divider.setAttribute('aria-valuemax','68');
  workspace.append(audio,divider,visual);old.replaceWith(workspace);
  const mobileNav=make('nav','studio-mobile-nav studio-mode-nav');mobileNav.setAttribute('aria-label','Workspace view');
  const mobileButtons=[];
  for(const [id,label] of [['audio','AUDIO'],['split','SPLIT'],['visual','FULL VISUAL']]){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.workspaceMode=id;
    b.onclick=()=>selectMobile(id);mobileNav.append(b);mobileButtons.push([id,b]);
  }
  function selectMobile(id,save=true){
    if(!['audio','split','visual'].includes(id))id='split';
    workspace.dataset.workspaceMode=id;
    workspace.dataset.mobilePanel=id==='split'?'split':id;
    workspace.classList.toggle('visual-only-workspace',id==='visual');
    for(const [key,b] of mobileButtons){b.classList.toggle('active',key===id);b.setAttribute('aria-pressed',String(key===id));}
    if(save)try{localStorage.setItem('aftertime-workspace-mode-v1',id);}catch(_){}
  }
  let initialMode=document.body.classList.contains('visual-only')?'visual':(window.matchMedia?.('(max-width: 820px)').matches?'audio':'split');
  try{const saved=localStorage.getItem('aftertime-workspace-mode-v1');if(['audio','split','visual'].includes(saved))initialMode=saved;}catch(_){}
  studio.insertBefore(mobileNav,workspace);selectMobile(initialMode,false);
  window.aftertimeSelectWorkspace=selectMobile;
  studio.querySelector('.layout-menu')?.remove();
  studio.querySelector('.mini-aperture')?.remove();studio.querySelector('.mini-quick')?.remove();
  document.body.classList.add('studio-shell');
  window.aftertimeSetVisualHeading(document.body.dataset.studioPage);
  let share=50;
  try{const n=Number(localStorage.getItem('aftertime-audio-share'));if(n>=32&&n<=68)share=n;}catch(_){}
  function setShare(n,save=false){
    share=Math.round(Math.max(32,Math.min(68,n)));
    workspace.style.setProperty('--audio-share',share+'%');divider.setAttribute('aria-valuenow',String(share));
    if(save)try{localStorage.setItem('aftertime-audio-share',String(share));}catch(_){}
  }
  setShare(share);
  let dragging=false;
  divider.addEventListener('pointerdown',e=>{if(e.button!==0)return;dragging=true;divider.setPointerCapture(e.pointerId);e.preventDefault();});
  divider.addEventListener('pointermove',e=>{
    if(!dragging)return;const r=workspace.getBoundingClientRect();
    if(r.width)setShare(100*(e.clientX-r.left)/r.width);
  });
  const finish=()=>{if(dragging){dragging=false;setShare(share,true);}};
  divider.addEventListener('pointerup',finish);divider.addEventListener('pointercancel',finish);
  divider.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setShare(share+(e.key==='ArrowLeft'?-2:2),true);}
    if(e.key==='Home'){e.preventDefault();setShare(50,true);}
  });
  const resizeGrip=canvasWrap?.querySelector('.preview-resize-grip');
  const resizeKey='aftertime-preview-width-v1';
  const widths={compact:64,balanced:82,large:100,hidden:82};
  let previewWidth=82,previewMode='balanced';
  try{
    const saved=Number(localStorage.getItem(resizeKey));
    if(saved>=45&&saved<=100){previewWidth=saved;previewMode='custom';}
    const savedMode=localStorage.getItem('aftertime-preview-mode-v1');
    if(savedMode in widths||savedMode==='hidden')previewMode=savedMode;
  }catch(_){}
  function setPreview(mode,save=false){
    previewMode=mode;
    if(mode!=='custom'&&widths[mode]!==undefined)previewWidth=widths[mode];
    if(canvasWrap){
      canvasWrap.hidden=mode==='hidden';
      dock.style.setProperty('--stargate-preview-width',previewWidth+'%');
    }
    previewSize.value=mode;
    if(save)try{
      localStorage.setItem(resizeKey,String(previewWidth));
      localStorage.setItem('aftertime-preview-mode-v1',mode);
    }catch(_){}
  }
  window.aftertimeSetPreview=setPreview;
  setPreview(previewMode);
  previewSize.addEventListener('change',()=>setPreview(previewSize.value,true));
  let previewDrag=null;
  resizeGrip?.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    const box=canvasWrap.getBoundingClientRect();
    const area=Math.max(1,dock.clientWidth);
    previewDrag={id:event.pointerId,x:event.clientX,y:event.clientY,width:box.width,area};
    resizeGrip.setPointerCapture(event.pointerId);event.preventDefault();event.stopPropagation();
  });
  resizeGrip?.addEventListener('pointermove',event=>{
    if(!previewDrag||previewDrag.id!==event.pointerId)return;
    const dx=event.clientX-previewDrag.x,dy=event.clientY-previewDrag.y;
    const width=previewDrag.width+(Math.abs(dx)>Math.abs(dy*16/9)?dx:dy*16/9);
    previewWidth=Math.round(Math.max(.45,Math.min(1,width/previewDrag.area))*100);
    previewMode='custom';canvasWrap.hidden=false;
    dock.style.setProperty('--stargate-preview-width',previewWidth+'%');previewSize.value='custom';
    event.preventDefault();event.stopPropagation();
  });
  const finishPreviewResize=event=>{
    if(!previewDrag||previewDrag.id!==event.pointerId)return;
    previewDrag=null;setPreview('custom',true);event.stopPropagation();
  };
  resizeGrip?.addEventListener('pointerup',finishPreviewResize);
  resizeGrip?.addEventListener('pointercancel',finishPreviewResize);
  resizeGrip?.addEventListener('lostpointercapture',finishPreviewResize);
  resizeGrip?.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft'||event.key==='ArrowDown'){event.preventDefault();previewWidth=Math.max(45,previewWidth-5);setPreview('custom',true);}
    if(event.key==='ArrowRight'||event.key==='ArrowUp'){event.preventDefault();previewWidth=Math.min(100,previewWidth+5);setPreview('custom',true);}
    if(event.key==='Home'){event.preventDefault();setPreview('balanced',true);}
  });
  if(document.body.classList.contains('visual-only'))workspace.classList.add('visual-only-workspace');
})();
