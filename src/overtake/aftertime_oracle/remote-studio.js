(() => {
  'use strict';

  const api = window.schwungRemote;
  const query=new URLSearchParams(window.location.search);
  const captureMode = query.get('capture') === '1';
  const instrumentEditorMode=query.get('instrumentEditor');
  if (captureMode) document.body.classList.add('capture-mode');
  if(!captureMode){
    const studio=document.querySelector('.studio'),hero=document.querySelector('.hero'),workspace=document.querySelector('.workspace');
    const dock=hero.querySelector('.preview-dock'),controls=workspace.querySelector('.controls-card');
    const panel=document.createElement('section'),bar=document.createElement('div');
    panel.className='parameter-scroll';panel.setAttribute('aria-label','Instrument and visual controls');panel.tabIndex=0;
    bar.className='operator-bar';
    const nav=controls.querySelector('.studio-pages'),rack=controls.querySelector('[aria-label="Instrument tracks"]');
    const pages=controls.querySelectorAll('.studio-page'),video=controls.querySelector('#page-video');
    nav.setAttribute('aria-label','Recording workstation work areas');
    nav.innerHTML='<div class="studio-section-tabs" role="tablist" aria-label="Work areas"></div><div class="studio-page-tabs" role="tablist" aria-label="Pages in this work area"></div>';
    const pageGroups=[
      {id:'synth',label:'SYNTH',pages:[['play','TRACKS / SESSION'],['synth','SYNTH / DRUM ENGINE'],['sequence','SEQUENCER / ARRANGE'],['midifx','MIDI FX'],['modules','INSTRUMENTS / DRUM ENGINES'],['morph','MORPH'],['matrix','PATCH BAY / MOD ROUTES'],['sampler','SAMPLER / PAD SAMPLES']]},
      {id:'sampler',label:'SAMPLER',pages:[['sampler','SAMPLE RACK'],['audioin','AUDIO IN'],['deck','FILE DECK'],['sequence','SLICE SEQUENCER']]},
      {id:'visualizer',label:'VISUALIZER',pages:[['video','VISUAL'],['scope','SCOPE']]}
    ];
    const sectionTabs=nav.querySelector('.studio-section-tabs'),pageTabs=nav.querySelector('.studio-page-tabs');
    const lastPageBySection=new Map();
    let activeGroup='synth';
    const pageGroup=(page,preferred)=>pageGroups.find(group=>group.id===preferred)
      ||(['master','project'].includes(page)?pageGroups.find(group=>group.id===activeGroup):null)
      ||pageGroups.find(group=>group.id===activeGroup&&group.pages.some(([id])=>id===page))
      ||pageGroups.find(group=>group.pages.some(([id])=>id===page))||pageGroups[0];
    function renderStudioNav(page,preferred){
      const group=pageGroup(page,preferred);activeGroup=group.id;
      if(group.pages.some(([id])=>id===page))lastPageBySection.set(group.id,page);
      for(const button of sectionTabs.querySelectorAll('[data-section]')){
        const active=button.dataset.section===group.id;
        button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));
      }
      pageTabs.replaceChildren();
      const visiblePages=group.pages.slice();
      if(!visiblePages.some(([id])=>id===page))visiblePages.push([page,{master:'MIXER / MASTER',project:'PROJECT'}[page]||page.toUpperCase()]);
      for(const [id,label] of visiblePages){
        const button=document.createElement('button');button.type='button';button.dataset.page=id;button.textContent=label;
        button.setAttribute('role','tab');button.setAttribute('aria-selected',String(id===page));button.classList.toggle('active',id===page);
        button.onclick=()=>openStudioPage(id,group.id);pageTabs.append(button);
      }
      nav.dataset.section=group.id;nav.dataset.page=page;
    }
    for(const group of pageGroups){
      const button=document.createElement('button');button.type='button';button.textContent=group.label;button.dataset.section=group.id;
      button.setAttribute('role','tab');button.setAttribute('aria-selected','false');
      button.onclick=()=>openStudioPage(lastPageBySection.get(group.id)||group.pages[0][0],group.id);sectionTabs.append(button);
    }
    window.aftertimeStudioNav={render:renderStudioNav};
    const project=controls.querySelector('#project-controls'),master=controls.querySelector('.master-fx-panel');
    const makePage=(name,child)=>{
      const el=document.createElement('div');el.className='studio-page';el.id='page-'+name;el.hidden=true;el.append(child);controls.append(el);return el;
    };
    makePage('project',project);makePage('master',master);
    makePage('sampler',document.getElementById('drum-sample-rack'));
    const midiFxPage=makePage('midifx',document.createElement('section'));midiFxPage.firstElementChild.className='midi-fx-browser';
    midiFxPage.firstElementChild.innerHTML='<p class="eyebrow">MIDI PROCESSING / BEFORE THE INSTRUMENT</p><p class="source-note">Performance and note tools are shared by Session and Arrangement. Configure Arpeggiator, scale, velocity, swing and quantization here; the same settings remain available in the Move workflow.</p>';
    const audioInPage=makePage('audioin',document.createElement('section'));
    const audioInRoot=audioInPage.firstElementChild;
    audioInRoot.className='audio-input-console';
    audioInRoot.innerHTML='<header class="audio-input-head"><div><p class="eyebrow">INPUT / RECORD ROUTING</p><h3>Audio In</h3></div><span class="input-live-badge">MOVE INPUT</span></header><p class="source-note">Select the input in stock Move before opening this module: built-in microphone, line input or USB-C. Audio In is a source that can feed the Sampler instrument or a track loop buffer.</p><div class="audio-input-source"><span class="input-led" aria-hidden="true"></span><div><strong>MOVE HARDWARE INPUT</strong><small>MIC · LINE · USB-C · selected in Move</small></div></div><div class="audio-input-route"><label>DESTINATION <select data-audio-destination><option value="sampler">SAMPLER INSTRUMENT</option><option value="looper">TRACK LOOPER</option></select></label><label>TRACK <select data-audio-track></select></label><label data-audio-pad-wrap>PAD <select data-audio-pad></select></label></div><small class="audio-target-hint" data-audio-track-hint></small><section class="audio-destination-panel" data-audio-sampler><h4>Record into Sampler Instrument</h4><p>Capture up to 8 seconds into a pad on any selected instrument track. The sample becomes a one-shot voice in that track’s pad rack. Open Sound / Sampler to trim, audition, slice a break or sequence the pad. This build does not yet provide a sustained, polyphonic sample voice or a first-class audio-track type.</p><div class="audio-record-actions"><button type="button" class="audio-record-button" data-audio-sample-record>● RECORD TO PAD</button><button type="button" data-audio-open-sampler>OPEN SAMPLER</button></div></section><section class="audio-destination-panel" data-audio-looper hidden><h4>Record into Looper</h4><p>Capture the Move input into the selected track’s loop buffer. Monitor the live input, play the recorded loop, or copy the loop into the Sampler instrument from Sound / Sampler.</p><div class="audio-record-actions"><button type="button" data-audio-monitor>MONITOR INPUT</button><button type="button" class="audio-record-button" data-audio-loop-record>● RECORD LOOP</button><button type="button" data-audio-loop-play>PLAY LOOP</button><button type="button" data-audio-loop-clear>CLEAR LOOP</button></div></section><output class="audio-input-status" data-audio-status role="status">Input is ready. Choose a destination.</output>';
    const playPage=controls.querySelector('#page-play');
    const sessionSurface=document.createElement('section');sessionSurface.className='session-track-surface';
    sessionSurface.innerHTML='<header><div><p class="eyebrow">SESSION / LIVE TRACKS</p><h3>Four-track performance view</h3></div><button type="button" data-session-play>PLAY CURRENT SET</button></header><div class="session-track-grid" aria-label="Four current track lanes"></div><p class="source-note">Select, mute or focus a track here. Play Current Set starts the shared transport. This build has one active sequence per track; the multi-slot Session clip grid and recorded Arrangement timeline are still in development.</p>';
    playPage.prepend(sessionSurface);
    const arrangementNote=document.createElement('p');arrangementNote.className='source-note arrangement-status';
    arrangementNote.textContent='CURRENTLY: one editable 16-step page per track, with parameter locks. Independent Session clip slots, scene launch, and a recorded Arrangement timeline are not implemented yet.';
    controls.querySelector('#page-sequence').prepend(arrangementNote);
    const morphPage=document.createElement('div');morphPage.className='studio-page';morphPage.id='page-morph';morphPage.hidden=true;
    morphPage.innerHTML='<div id="audio-morph"></div><div id="visual-morph"></div>';controls.append(morphPage);
    master.open=true;
    const sectionNames={play:'SESSION',sequence:'ARRANGEMENT',audioin:'AUDIO IN',sampler:'SAMPLER',deck:'FILE DECK',synth:'SYNTH',midifx:'MIDI FX',modules:'MODULE DESK',morph:'MORPH',matrix:'PATCH BAY',scope:'SCOPE',master:'MIXER / MASTER',project:'PROJECT'};
    for(const page of controls.querySelectorAll('.studio-page')){
      if(page.id==='page-video'||page.id==='page-play'||page.querySelector(':scope > .studio-section-fold'))continue;
      const id=page.id.replace(/^page-/,'');const fold=document.createElement('details');fold.className='studio-section-fold';fold.open=true;
      const summary=document.createElement('summary');summary.textContent=sectionNames[id]||id.toUpperCase();
      const pop=document.createElement('button');pop.type='button';pop.className='section-popout';pop.textContent='POP OUT ↗';pop.title='Open this live control section in a separate window';
      pop.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();const url=new URL(window.location.href);url.searchParams.set('sectionPopout',id);url.searchParams.delete('capture');let child=null;try{child=window.open(url.href,'aftertime-section-'+id,'popup=yes,width=1180,height=860,resizable=yes,scrollbars=yes');}catch(_){}if(child)child.focus();else {let dialog=document.querySelector('#section-popout-fallback');if(!dialog){dialog=document.createElement('dialog');dialog.id='section-popout-fallback';dialog.className='oracle-manual-dialog';const p=document.createElement('p');p.textContent='The host blocked the separate window. Open the live section in a new tab, then move that tab to another window.';const a=document.createElement('a');a.textContent='OPEN SECTION IN NEW TAB';a.target='_blank';a.rel='opener';const close=document.createElement('button');close.type='button';close.textContent='CLOSE';close.onclick=()=>dialog.close();dialog.append(p,a,close);document.body.append(dialog);}dialog.querySelector('a').href=url.href;dialog.showModal();}});
      summary.className='studio-section-heading';summary.append(pop);
      const body=document.createElement('div');body.className='studio-section-body';while(page.firstChild)body.append(page.firstChild);
      fold.append(summary,body);page.append(fold);
    }
    const title=controls.querySelector('.section-title'),capture=controls.querySelector('.capture-tools');
    video.prepend(workspace.querySelector('.source-card'),capture,hero.querySelector('.hero-copy'));
    // Keep palette and fade controls beside the live preview.
    const links=title.querySelector('.section-actions');
    document.querySelector('.header-actions').prepend(links);
    title.remove();
    // Pads belong to the playing surface, never the track navigation bar.
    controls.querySelector('#page-play').prepend(rack.querySelector('#rack-drumpads'));
    const play=controls.querySelector('#page-play'),sequence=controls.querySelector('#page-sequence');
    const playingSurface=document.createElement('section');playingSurface.className='sequence-playing-surface';
    const playingTitle=document.createElement('h4');playingTitle.textContent='PLAY PADS';
    playingSurface.append(playingTitle);
    // Keep the Session track surface in Session. Move only the playing controls
    // into Arrangement so the same instrument can be played while editing steps.
    for(const child of Array.from(play.children))if(child!==sessionSurface)playingSurface.append(child);
    sequence.querySelector('#sequence-context').after(playingSurface);
    // The shared playing surface stages notes for the sequencer.
    sequence.querySelector('.sequence-octave').hidden=true;
    sequence.querySelector('#seq-keyboard').hidden=true;
    bar.append(rack,nav);panel.append(controls);
    studio.insertBefore(dock,hero);studio.insertBefore(bar,hero);studio.insertBefore(panel,hero);
    hero.remove();workspace.remove();
    pages.forEach(p=>p.hidden=p.id!=='page-synth');
  }

  const meterPanel=document.createElement('div');meterPanel.className='live-track-meters';
  meterPanel.setAttribute('aria-label','Track output meters');
  const meterBars=Array.from({length:4},(_,i)=>{
    const box=document.createElement('div');box.className='live-track-meter';
    const label=document.createElement('span');label.textContent='T'+(i+1);
    const rail=document.createElement('div');rail.className='live-meter-rail';
    const fill=document.createElement('i'),peak=document.createElement('b');rail.append(fill,peak);box.append(label,rail);meterPanel.append(box);
    return {fill,peak};
  });
  if(!captureMode)document.querySelector('.operator-bar')?.append(meterPanel);
  function updateLive(raw){
    const live=window.aftertimeLiveLocks?.decode(raw);if(!live)return;
    window.aftertimeLiveDisplay=live;
    const db=v=>v>0?Math.max(0,Math.min(1,(20*Math.log10(v)+60)/60)):0;
    if(live.meters.length===8)meterBars.forEach((m,i)=>{
      m.fill.style.width=(100*db(live.meters[i]))+'%';m.peak.style.left=(100*db(live.meters[i+4]))+'%';
    });
  }
  const dock=document.querySelector('.preview-dock');
  const fullscreen=document.getElementById('preview-fullscreen');
  const exitFullscreen=document.getElementById('preview-exit-fullscreen');
  const expand=()=>document.body.classList.add('expanded-preview');
  const requestFullscreen=()=>{
    if(document.querySelector('.canvas-wrap')?.hidden)window.aftertimeSetPreview?.('balanced',true);
    const target=dock.contains(document.querySelector('.canvas-wrap'))?dock:document.querySelector('.canvas-wrap');
    const fn=target.requestFullscreen||target.webkitRequestFullscreen;
    if(fn){try{Promise.resolve(fn.call(target)).catch(expand);}catch(_){expand();}}else expand();
  };
  fullscreen?.addEventListener('click',requestFullscreen);
  document.getElementById('preview-save-frame')?.addEventListener('click',()=>{
    const stamp=new Date().toISOString().replace(/[:.]/g,'-').replace('T','-').replace('Z','');
    try{
      canvas.toBlob(blob=>{
        if(!blob){if(note)note.textContent='Could not export this frame. A cross-origin media source may be blocking capture.';return;}
        const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`aftertime-stargate-${stamp}.png`;
        document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
        if(note)note.textContent=`Saved aftertime-stargate-${stamp}.png`;
      },'image/png');
    }catch(_){if(note)note.textContent='Could not export this frame. A cross-origin media source may be blocking capture.';}
  });
  function closeExpanded(){document.body.classList.remove('expanded-preview');}
  exitFullscreen?.addEventListener('click',()=>{closeExpanded();const fn=document.exitFullscreen||document.webkitExitFullscreen;if(document.fullscreenElement&&fn)fn.call(document);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeExpanded();});
  const popButton=document.getElementById('preview-popout');
  let previewWindow=null,previewChannel=null,previewStreaming=false,previewBusy=false,previewLast=0;
  const previewCanvas=document.getElementById('field');
  function streamPreview(now){
    if(!previewStreaming||!previewChannel)return;
    requestAnimationFrame(streamPreview);
    if(previewBusy||now-previewLast<42||typeof createImageBitmap!=='function')return;
    previewLast=now;previewBusy=true;
    createImageBitmap(previewCanvas).then(bitmap=>{
      try{previewChannel?.postMessage({type:'frame',bitmap});}finally{bitmap.close();}
    }).catch(()=>{}).finally(()=>{previewBusy=false;});
  }
  function previewFallback(url){
    let dialog=document.querySelector('.preview-link-dialog');
    if(!dialog){
      dialog=document.createElement('dialog');dialog.className='oracle-manual-dialog preview-link-dialog';
      const message=document.createElement('p');message.textContent='The host blocked the Stargate Field window. Open this link in another window while Studio stays open.';
      const input=document.createElement('input');input.readOnly=true;input.setAttribute('aria-label','Stargate Field address');
      const link=document.createElement('a');link.textContent='Open Stargate Field in a new tab';link.target='_blank';link.rel='opener';
      const copy=document.createElement('button');copy.textContent='COPY FIELD LINK';copy.onclick=()=>{
        input.select();navigator.clipboard?.writeText(input.value).catch(()=>{});
      };
      const close=document.createElement('button');close.textContent='CLOSE';close.onclick=()=>dialog.close();
      dialog.append(message,input,link,copy,close);document.body.append(dialog);
    }
    dialog.querySelector('input').value=url;dialog.querySelector('a').href=url;dialog.showModal();
  }
  if(popButton)popButton.title='Open the live Stargate image in a separate window';
  popButton?.addEventListener('click',()=>{
    if(previewWindow&&!previewWindow.closed){previewWindow.focus();return;}
    const url=new URL(window.location.href);url.searchParams.set('capture','1');
    url.searchParams.set('schwungStandalone','1');url.searchParams.set('tool','1');
    previewChannel?.close();previewChannel=null;previewStreaming=false;
    const channelId=globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random();
    url.searchParams.set('previewChannel',channelId);
    if(typeof BroadcastChannel==='function'){
      previewChannel=new BroadcastChannel('aftertime-preview-'+channelId);
      previewChannel.onmessage=event=>{
        if(event.data?.type==='ready'&&!previewStreaming){previewStreaming=true;requestAnimationFrame(streamPreview);}
        if(event.data?.type==='closed')previewStreaming=false;
      };
    }
    try{previewWindow=window.open(url.toString(),'aftertime-stargate-preview',
      'popup=yes,width=1280,height=720,resizable=yes,scrollbars=no,toolbar=no,menubar=no,location=no,status=no');}
    catch(_){previewWindow=null;}
    if(previewWindow)previewWindow.focus();else previewFallback(url.href);
  });
  if(captureMode){
    document.title='AFTERTIME ORACLE — Stargate Field';
    const field=document.getElementById('field');
    const toggle=()=>{if(document.fullscreenElement){document.exitFullscreen?.();return;}const fn=field.requestFullscreen||field.webkitRequestFullscreen;if(fn)Promise.resolve(fn.call(field)).catch(()=>{});};
    field.addEventListener('dblclick',toggle);document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f')toggle();});
  }
  const captureLink = document.getElementById('capture-view');
  if (captureLink) captureLink.href = `${window.location.pathname}?capture=1${window.location.hash}`;
  const synthParams = [
    ['level','OUTPUT',0.72],['attack','ATTACK',0.02],['decay','DECAY',0.48],['sustain','SUSTAIN',0.78],['release','RELEASE',0.35],['cutoff','FILTER CUTOFF',0.78],['resonance','FILTER RESONANCE',0.12],['waveform','OSC SHAPE',0],
    ['vibrato','VIBRATO DEPTH',0.15],['fifth','PERFECT FIFTH',0.22],['intensity','FIELD GAIN',0.62],['warp','IMAGE WARP',0.22],['blend','IMAGE / FIELD',0.7],['trail','IMAGE PERSISTENCE',0.55],['motion','FIELD MOTION',0.45],['echo','MEMORY ECHO',0.3],['hue','SPECTRAL OFFSET',0.5],['brightness','TRACE BRIGHTNESS',0.6]
    ,['sub','SUB OSCILLATOR',0.08],['drive','DRIVE',0.12],['fm_depth','FM DEPTH',0],['fm_ratio','FM RATIO',0.34],['pulse_width','PULSE WIDTH',0.5],['noise','NOISE',0],
    ['fx_delay','DELAY TIME',.38],['fx_feedback','FEEDBACK',.28],['fx_space','ROOM',.18],['fx_mix','FX RETURN',.12],['fx_crush','CRUSH',0],['synth_send','SYNTH SEND',.7],['drum_send','DRUM SEND',.35],
    ['osc2_shape','OSC 2 SHAPE',0],['osc2_interval','OSC 2 INTERVAL',.25],['osc2_mix','OSC 2 MIX',0],['osc2_width','OSC 2 WIDTH',.5],['filter_env','FILTER ENV',0],['filter_decay','FILTER DECAY',.35],['velocity','VELOCITY',1],['spread','STEREO SPREAD',1],
    ['vfx_mode','GLOBAL FX MODE',0],['vfx_amount','GLOBAL FX AMOUNT',.65],['vfx_rate','GLOBAL FX RATE',.35],['vfx_scale','GLOBAL FX SCALE',.5],['vfx_feedback','GLOBAL FX FEEDBACK',.55],['vfx_react','GLOBAL FX AUDIO REACT',0],['vfx_mix','GLOBAL FX MIX',1],['vfx_phase','GLOBAL FX PHASE',.5],['table_mix','TABLE MIX',0],['table_x','TABLE X',.35],['table_y','TABLE Y',.5],['orbit_depth','ORBIT DEPTH',0],['orbit_rate','ORBIT RATE',.3],['orbit_shape','ORBIT PATH',0]
  ];
  const keys = synthParams.map(item => item[0]);
  const scenes = ['VEIL','TRACE','ECHO','BLOOM','LATTICE','WAVE','PRISM','VORTEX','SPECTRUM','CONTOUR','GLITCH','GHOST','RIPPLE','ORBIT','DUST','FRACTURE'];
  const values = { sample_catalog:"",sample_status:0,drum_engine:0,hold:0, quant_grid:0,quant_strength:1,groove:0,click_on:0,click_level:.5,full_velocity:0,arp_mode:0,arp_rate:2,trig_extra:'',meter_detail:'',spectrum_mode:0,spectrum_data:'',scope_hd:'',mastering_data:'',mastering_extra:'',mastering_meter:'',mixer_data:'',crossfade_data:'',loop_data:'',rack_gains:'',rack_meters:'',oracle_sends:'',project_startup:1,pad_fx_values:'0.5,0.5,0,0',perf_grid:'',ghost_meta:'0,16,0,0,0,16,0,0',ghost_data:'',ghost_visual_data:'',ghost_record_armed:0,trig_data:'',perf_visual:'-1', browser_request:0,browser_cursor:0,morph_weights:"",morph_status:"",tempo:120,side_levels:"0,0,0,0",band_low:0,band_mid:0,band_high:0,pad_variants:'',key_layout:0,key_octave:0,key_root:0,key_scale:0, rack_types:'SSDD',rack_mutes:'0000',spectral_mix:0,spectral_x:.5,spectral_y:.5,spectral_motion:0,spectral_rate:.25,spectral_data:'',project_name:'',project_active:0,project_last:0,project_job:0,project_error:0,synth_preset:-1,kit_preset:-1,table_mix:0,table_x:.35,table_y:.5,orbit_depth:0,orbit_rate:.3,orbit_shape:0,orbit_sync:0, synth_filter_mode:4/7,master_filter_cut:.95,master_filter_res:.1,master_filter_mode:0,master_filter_mix:0,master_echo:0,master_time:.38,master_feedback:.35,master_tone:.6,master_width:.75,master_sync:0,master_drive:.1,master_to_space:.15,master_space:0,master_type:0,master_decay:.38,master_low:.5,master_treble:.5,master_predelay:.04,master_diffusion:.8,master_spread:.75, vfx_mode:0,vfx_amount:.65,vfx_rate:.35,vfx_scale:.5,vfx_feedback:.55,vfx_react:0,vfx_mix:1,vfx_phase:.5,osc2_shape:0,osc2_interval:0.25,osc2_mix:0,osc2_width:.5,filter_env:0,filter_decay:.35,velocity:1,spread:1,track_select:0,track_mode:0,track_mute:0,track_gain:1, scene: 0, intensity: 0.62, decay: 0.48, warp: 0.22, blend: 0.7, level:0.72, attack:0.02, sustain:0.78, release:0.35, cutoff:0.78, resonance:0.12, vibrato:0.15, fifth:0.22, trail:0.55,motion:0.45,echo:0.3,hue:0.5,brightness:0.6,waveform_id:0, seq_step:0, seq_running:0, seq_length:16, seq_data:'', drum_step:0, drum_length:16, drum_data:'0000000000000000', drum_level:0.72, drum_tune:0.5, drum_body:0.55, drum_air:0.55, drum_decay:0.42, drum_active_mask:'0', drum_active_locks:'0000000000',active_mask:'00000',active_locks:'', pulse_rev: 0, pulse_pad: 68,
    midi_root: -1, midi_quality: 0, midi_count: 0, midi_velocity: 0, midi_rev: 0, scope_voices: 0, waveform: '', seq_data:'',
    sub:0.08,drive:0.12,fm_depth:0,fm_ratio:0.34,pulse_width:0.5,noise:0,drum_snap:0.6,drum_noise:0.55,drum_voices:'',pad_bank:'',pad_grid:'',pad_data:'0000000000000000',fold_data:'4d800080',fold_bank:'',pad_editor:'',drum_focus:0,
    fx_delay:.38,fx_feedback:.28,fx_space:.18,fx_mix:.12,fx_crush:0,synth_send:.7,drum_send:.35,fx_energy:0,
    lfo1_rate:.25,lfo1_depth:0,lfo1_target:0,lfo1_shape:0,lfo1_sync:0,lfo2_rate:.5,lfo2_depth:0,lfo2_target:0,lfo2_shape:0,lfo2_sync:0 };
  let synthEditor=null, spectralEditor=null, synthChoicesKey='';
  for(let i=1;i<=2;i++)Object.assign(values,{['lfo'+i+'_rate']:i===1?.35:.2,['lfo'+i+'_depth']:0,['lfo'+i+'_target']:0,['lfo'+i+'_shape']:0,['lfo'+i+'_sync']:0,['lfo'+i+'_value']:0});
  Object.assign(values,{oracle_returns:'0,0.65,0.5,0.55,0.45,0.5,0.65,0.7,0.7|2,0.55,0.35,0.48,0.35,0.5,0.4,0.8,0.8',oracle_colors:'0.35,0.25,0.35|0.35,0.25,0.35'});
  const canvas = document.getElementById('field');
  const ctx = canvas.getContext('2d');
  const link = document.getElementById('link-state');
  if(link)link.textContent=api?'WAITING FOR ORACLE / CHECK THAT IT IS RUNNING ON MOVE':'REMOTE API MISSING / OPEN THROUGH MOVE MANAGER';
  const stateLabel = document.getElementById('canvas-state');
  const gateBoot = document.getElementById('gate-boot');
  if(!captureMode&&gateBoot&&!gateBoot.hidden){
    document.body.classList.add('startup-title-in-field','oracle-startup-active');
    gateBoot.classList.add('full-screen-startup');
    gateBoot.setAttribute('aria-hidden','true');
    // Keep the existing visualizer startup animation, but let it introduce the
    // whole browser workspace before it dissolves into the live controls.
    document.body.append(gateBoot);
  }
  const note = document.getElementById('source-note');
  const sceneTabs = document.getElementById('scene-tabs');
  const controls = document.getElementById('controls');
  const musicalState = document.getElementById('musical-state');
  const stepGrid = document.getElementById('step-grid');
  const seqKeyboard = document.getElementById('seq-keyboard');
  const drumControls = document.getElementById('drum-controls');
  const drumSelectors = document.getElementById('drum-selectors');
  const laneStatus=document.createElement('div');laneStatus.className='sequence-lane-status';
  laneStatus.setAttribute('role','status');document.querySelector('#sequence-context').append(laneStatus);
  const editSequenceSound=document.createElement('button');editSequenceSound.type='button';
  editSequenceSound.textContent='EDIT SYNTH';
  editSequenceSound.onclick=()=>{
    if(Number(values.track_mode))drumControls.scrollIntoView({block:'start'});
    else openStudioPage('synth');
  };
  document.querySelector('#sequence-context').append(editSequenceSound);
  const keyboard = document.getElementById('keyboard');
  const scopeCanvas = document.getElementById('scope-preview');
  const scopeCtx = scopeCanvas.getContext('2d');
  let selectedStep = 0, recordLocks = false, workflowSync=null, midiFxSync=null, sequenceTrack='synth', selectedDrum=0, trigEditor=null;
  let controlPage = 'SYNTH A';
  let keyboardLayout=0,octaveOffset=0,keyRoot=0,keyScale=0,pendingNotes=[],heldKeyboardNotes=new Set(),heldBrowserStep=-1,heldBrowserStepEdited=false;
  function keyboardNote(index){return mappedKey((3-Math.floor(index/8))*8+index%8,keyboardLayout,octaveOffset,keyRoot,keyScale);}
  const NOTE_NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  function noteName(note){return `${NOTE_NAMES[note%12]}${Math.floor(note/12)-2}`;}
  function updateOctave(){document.querySelectorAll('.octave-readout,#octave-readout').forEach(el=>el.textContent=`OCT ${octaveOffset>0?'+':''}${octaveOffset}`);}
  const controlBanks={ 'SYNTH A':synthParams.slice(0,8).map(p=>p[0]), 'SYNTH B':['vibrato','fifth','sub','drive','fm_depth','fm_ratio','pulse_width','noise'], 'STARGATE':synthParams.slice(10,18).map(p=>p[0]), 'AUDIO FX':synthParams.slice(24,31).map(p=>p[0]), 'SYNTH C':synthParams.slice(31,39).map(p=>p[0]), 'WAVETABLE':synthParams.slice(47,53).map(p=>p[0]) };
  const stepNotes = Array.from({length:16},()=>[]), stepOn = Array(16).fill(false), drumPattern=Array(16).fill(0), lockValues = Array.from({length:16},()=>({}));
  let image = null, showMedia=true;
  let mediaUrl = null, localVideoFile = null;
  const visualFolderMedia={files:[],enabled:true,chance:.3};
  let visualTransition={mode:'soft',seconds:3,blur:14},transitionSnapshot=null,transitionStarted=0;
  function beginVisualTransition(){
    if(visualTransition.mode==='off'||!canvas?.width||!canvas?.height)return;
    const prior=document.createElement('canvas');prior.width=canvas.width;prior.height=canvas.height;
    try{prior.getContext('2d').drawImage(canvas,0,0);transitionSnapshot=prior;transitionStarted=performance.now();}catch(_){transitionSnapshot=null;}
  }
  function drawVisualTransition(){
    if(!transitionSnapshot||visualTransition.mode==='off')return;
    const progress=Math.max(0,Math.min(1,(performance.now()-transitionStarted)/(Math.max(.25,visualTransition.seconds)*1000)));
    if(progress>=1){transitionSnapshot=null;return;}
    const opacity=(1-progress)*.78;
    ctx.save();ctx.globalAlpha=opacity;
    if(visualTransition.mode==='soft')ctx.filter=`blur(${Math.max(0,visualTransition.blur)*(1-progress)}px)`;
    if(visualTransition.mode==='ghost'){
      ctx.globalAlpha=opacity*.38;ctx.drawImage(transitionSnapshot,Math.sin(progress*8)*12,Math.cos(progress*7)*7,canvas.width,canvas.height);
      ctx.globalAlpha=opacity*.66;
    }
    ctx.drawImage(transitionSnapshot,0,0,canvas.width,canvas.height);ctx.restore();
  }
  let frame = 0, fieldRenderErrorLogged=false;
  let apertureOpen = 0, bootTimer = null, bootStart=performance.now(), noiseFrame=-1;
  const noiseCanvas=document.getElementById('transmission-noise');
  const noiseCtx=noiseCanvas?.getContext('2d');
  const noisePixels=noiseCtx?.createImageData(192,108);
  const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function transmissionNoise(progress,now){
    if(!noiseCtx||!noisePixels||reducedMotion)return;
    const tick=Math.floor(now/45);if(tick===noiseFrame)return;noiseFrame=tick;
    const d=noisePixels.data;
    for(let y=0;y<108;y++){
      const band=(y+tick*3)%37<3;
      for(let x=0;x<192;x++){
        const i=(y*192+x)*4,v=Math.random()*255;
        d[i]=v*.76;d[i+1]=v;d[i+2]=v*.93;d[i+3]=band?220:Math.round(135*(1-progress)+20);
      }
    }
    noiseCtx.putImageData(noisePixels,0,0);
  }
  let pulse = 0;
  let seenPulse = -1;
  let seenMidiRev = -1;
  let scopeData = [];
  const voiceSettings=Array.from({length:88},(_,i)=>[(i%4)*4,.5,.42,.55,.75,.5,.5,.5]);
  const machineNames=['Sine kick','FM kick','Drive kick','Metal kick','Noise snare','FM snare','Clap','Metal snare','Noise hat','Ring hat','FM cymbal','Shaker','Tom','Wood','Bell','Noise tom'];
  Object.assign(values,{pad_pitches:'24242424242424242424242424242424',drum_wave1:255,drum_wave2:255,drum_scan:255,drum_fx_0:.65,drum_fx_1:.55,drum_fx_2:.25,drum_fx_3:.35,drum_fx_4:.65});
  Object.assign(values,{pad_filter_values:'0.98,0.08,0',pad_filter_bank:'',pad_env_values:'0,0,0.35,1,0,0,0,1',pad_env_bank:'',pad_lfo_values:'0.35,0,0,0,0,0,0,1',pad_lfo_bank:''});
  const padLabels=['MODEL','PITCH','TAIL','COLOR','LEVEL','SWEEP','NOISE','PAN'];
  let drumBank=0,padData='0000000000000000',padBank='',padGrid='';
  function readPadGrid(i){const mask=parseInt(padGrid.slice(i*4,i*4+4),16)||0;return Array.from({length:16},(_,step)=>mask&(1<<step)?'1':'0').join('');}
  function choosePad(i){
    selectedDrum=Math.max(0,Math.min(87,i));drumBank=Math.floor(selectedDrum/16);padData=readPadGrid(selectedDrum);
    api?.setParam(paramKey('drum_focus'),String(selectedDrum));
    if(padBank.length>=1408){const row=padBank.slice(selectedDrum*16,selectedDrum*16+16);
      voiceSettings[selectedDrum]=Array.from({length:8},(_,j)=>j===0?Math.round(parseInt(row.slice(0,2),16)*15/255):parseInt(row.slice(j*2,j*2+2),16)/255);}
    const filterRow=String(values.pad_filter_bank||'').slice(selectedDrum*6,selectedDrum*6+6);
    if(filterRow.length===6)values.pad_filter_values=Array.from({length:3},(_,j)=>parseInt(filterRow.slice(j*2,j*2+2),16)/255).join(',');
    const envRow=String(values.pad_env_bank||'').slice(selectedDrum*16,selectedDrum*16+16);
    if(envRow.length===16)values.pad_env_values=Array.from({length:8},(_,j)=>parseInt(envRow.slice(j*2,j*2+2),16)/255).join(',');
    const lfoRow=String(values.pad_lfo_bank||'').slice(selectedDrum*16,selectedDrum*16+16);
    if(lfoRow.length===16)values.pad_lfo_values=Array.from({length:8},(_,j)=>parseInt(lfoRow.slice(j*2,j*2+2),16)/255).join(',');
  }
  function editPad(field,value){
    voiceSettings[selectedDrum][field]=value;
    const v=field===0?value/15:value;
    api?.setParam(paramKey('padfield_'+selectedDrum+'_'+field),String(v));
    if(recordLocks)api?.setParam(paramKey(values.seq_running?'padrecord_'+selectedDrum+'_'+field:'padlock_'+selectedStep+'_'+selectedDrum+'_'+field),String(v));
  }
  function padModLevels(isLfo,field){return isLfo?(field===2||field===3?3:field===4||field===7?1:0):field===0?1:field===6?2:0;}
  function editPadMod(isLfo,field,value){
    const key=isLfo?'pad_lfo_values':'pad_env_values',row=String(values[key]||'').split(',').map(Number),count=8;
    while(row.length<count)row.push(0);let v=Math.max(0,Math.min(1,Number(value)||0));
    const levels=padModLevels(isLfo,field);if(levels)v=Math.round(v*levels)/levels;
    row[field]=v;values[key]=row.join(',');const prefix=isLfo?'padlfo':'padenv';
    api?.setParam(paramKey(`${prefix}_${selectedDrum}_${field}`),String(v));
    if(recordLocks)api?.setParam(paramKey(values.seq_running?`${prefix}record_${selectedDrum}_${field}`:`${prefix}lock_${selectedStep}_${selectedDrum}_${field}`),String(v));
  }
  function recordValue(key,value){
    if(!recordLocks||!api)return;
    const val=key.startsWith('voice_model_')?Number(value)/3:value;
    if(values.seq_running){
      api.setParam(paramKey((key.startsWith('master_')?'masterrecord_':'record_')+key),String(val));return;
    }
    const prefix=key.startsWith('master_')?'masterlock_':key.startsWith('drum_')||key.startsWith('voice_')?'drumlock_':'lock_';
    if(prefix!=='lock_'||synthParams.some(item=>item[0]===key)||key.startsWith('lfo')||key.startsWith('spectral_'))
      api.setParam(paramKey(`${prefix}${selectedStep}_${key}`),String(val));
  }
  const startupVisual={};
  const send=(key,value)=>{
    delete startupVisual[key];
    if(key==='waveform')values.waveform_id=Number(value);else values[key]=Number(value);
    api?.setParam(paramKey(key),String(value));
    if(Number(values.record_armed)&&Number(values.seq_running)&&['intensity','warp','blend','trail','motion','echo','hue','brightness','vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'].includes(key))
      api?.setParam(paramKey('video_record_'+key),String(value));
    recordValue(key,value);window.aftertimeVisualAutomation?.recordParam(key,value);window.aftertimeVisualClips?.recordParam(key,value);
  };
  window.aftertimeFileDeck?.setMaster(values);
  window.aftertimeFileDeck?.mount(document.getElementById('file-deck'),send);
  if(!captureMode)window.aftertimeSpectralVisuals?.mount(document.getElementById('spectrum-display'),send);
  if(!captureMode)window.aftertimeWebVideo?.mount(document.getElementById('web-video'));
  if(!captureMode)window.aftertimeMediaTransform?.mount(document.getElementById('media-transform'));
  const environment = { id:'valley', seed:4107 };
  let worldCut=true, sceneRevision=0;
  const startupMediaUrls=[];
  const quickWorld=document.getElementById('quick-world');
  const envSelect=document.getElementById('environment-select'), envSeed=document.getElementById('environment-seed');
  function manualEnvironment(keepTime=false){sceneRevision++;if(!keepTime)window.aftertimeTimeTravel?.clear();worldCut=true;window.aftertimePlaylist?.manual();showMedia=false;const toggle=document.getElementById('media-overlay');if(toggle)toggle.checked=false;}
  window.aftertimeAnomalies?.mount(document.getElementById('world-anomalies'),()=>{manualEnvironment();environment.id='procedural';envSelect.value='procedural';});
  window.aftertimeWorld?.mount(document.getElementById('field-world'),(reroll)=>{manualEnvironment();environment.id='procedural';envSelect.value='procedural';if(reroll){environment.seed=1+Math.floor(Math.random()*999999);envSeed.value=String(environment.seed);}});
  if(!captureMode)window.aftertimeCinematic?.mount(document.getElementById('field-world'),d=>{
    const id=window.aftertimeWorld?.direction(d)||'valley';
    manualEnvironment(true);environment.id='procedural';
    environment.seed=window.aftertimeAtlas.hash(d.lat+','+d.lon+','+d.year+','+d.prompt)%999999+1;
    envSelect.value='procedural';envSeed.value=String(environment.seed);
    window.aftertimeTimeTravel?.flightYear(d.lat,d.lon,d.year);
  },()=>showMedia?image:null);
  if(!captureMode){
    const worldPanel=document.getElementById('field-world');
    const generate=document.createElement('button');generate.type='button';generate.textContent='RANDOMIZE PATCH + MOD ROUTES';
    generate.title='Replaces the selected instrument sound and master modulation routes. Sequences stay intact.';
    generate.onclick=()=>{
      const seed=window.aftertimeWorld?.signature(environment.seed)||environment.seed;
      spectralEditor?.flush();rackSend('generate_sound',seed);rackSend('generate_routes',seed);
    };
    worldPanel?.append(generate);
  }
  if(!captureMode&&window.aftertimeStartupLibrary){
    const panel=document.createElement('section');panel.className='startup-library';
    document.getElementById('time-travel')?.after(panel);
    window.aftertimeStartupLibrary.mount(panel);
  }
  if(!captureMode)window.aftertimeTimeTravel?.mount(document.getElementById('time-travel'),(lat,lon,year,seed,source)=>{
    const flight=window.aftertimeFlight?.state;
    if(flight&&(!flight.enabled||Math.abs(flight.lat-lat)>.00001||Math.abs(flight.lon-lon)>.00001))window.aftertimeFlight?.goEarth(lat,lon);
    const region=window.aftertimeLocations?.resolve(lat,lon,window.aftertimeFlight?.isLand(lat,lon)??true);
    window.aftertimeCinematic?.direction({lat,lon,year,enabled:true,prompt:''});
    window.aftertimeWorld?.direction({lat,lon,year,family:region?.family,replace:true});
    if(window.aftertimeFlight)window.aftertimeFlight.state.year=year;
    manualEnvironment(true);environment.id='procedural';environment.seed=seed;envSelect.value='procedural';envSeed.value=String(seed);
    image=source||null;showMedia=Boolean(source);document.getElementById('media-overlay').checked=Boolean(source);
  });
  if(!captureMode){
    const panel=document.getElementById('time-travel'),b=document.createElement('button');
    b.type='button';b.textContent='RANDOMIZE PATCH + MOD ROUTES FROM SCENE';
    b.onclick=()=>{const seed=environment.seed;spectralEditor?.flush();rackSend('generate_sound',seed);rackSend('generate_routes',seed);};
    panel?.append(b);
  }
  if(!captureMode){
    window.aftertimeMirror?.mount(document.getElementById('move-mirror'));
    window.aftertimeFlight?.mount(document.getElementById('flight-console'),{
      scene:(id,seed,region)=>{
        manualEnvironment();
        if(region){
          window.aftertimeCinematic?.photo(null);
          window.aftertimeCinematic?.direction({lat:region.lat,lon:region.lon,year:region.year,enabled:true,prompt:''});
          window.aftertimeWorld?.direction(region);
        }
        environment.id=id;environment.seed=seed;envSelect.value=id;envSeed.value=String(seed);
        if(quickWorld)quickWorld.value=id;
      },
      year:(lat,lon,year)=>window.aftertimeTimeTravel?.flightYear(lat,lon,year)
    });
    window.aftertimeLocationAudio?.mount(document.getElementById('flight-console'),{
      target:()=>({track:Number(values.track_select)||0,pad:selectedDrum}),
      send:(track,pad,name)=>{
        if(!api)return false;
        rackSend('track_select',track);rackSend('track_mode',1);
        rackSend('sample_load',track+','+pad+','+name);return true;
      }
    });
  }
  if(!captureMode)window.aftertimeLocations?.mount(document.getElementById('world-locations'),(id,seed)=>{
    manualEnvironment();environment.id=id;environment.seed=seed;envSelect.value=id;envSeed.value=String(seed);
  });
  if(envSelect&&window.aftertimeEnvironments){
    for(const item of window.aftertimeEnvironments.environments){const option=document.createElement('option');option.value=item.id;option.textContent=item.name;envSelect.append(option);}
    envSelect.value=environment.id;
    for(const item of window.aftertimeEnvironments.environments){
      const o=document.createElement('option');o.value=item.id;o.textContent=item.name;quickWorld?.append(o);
    }
    if(quickWorld){quickWorld.value=environment.id;quickWorld.onchange=()=>{envSelect.value=quickWorld.value;envSelect.dispatchEvent(new Event('change'));};}
    const grades={valley:'MOSS GOLD',jungle:'CANOPY',underwater:'ABYSS',orbital:'LUNAR',desert:'OCHRE',tokyo:'NEON CITY',alpine:'ARCTIC',canyon:'OCHRE',aurora:'ARCTIC',nebula:'ULTRAVIOLET',volcanic:'EMBER',savanna:'SUNRISE',alley:'NEON CITY',station:'LUNAR',cavern:'VIOLET SIGNAL',wetland:'MOSS GOLD',coast:'SUNRISE',glacier:'ARCTIC',storm:'OXIDE',cityday:'RELAY',strata:'OXIDE',tectonic:'MOSS GOLD','satellite-visible':'ARCTIC','satellite-thermal':'EMBER','satellite-radar':'LUNAR','lunar-survey':'ARCTIC','deep-sky-survey':'ULTRAVIOLET'};
    envSelect.addEventListener('change',()=>{manualEnvironment();environment.id=envSelect.value;
      if(quickWorld)quickWorld.value=environment.id;
      if(grades[environment.id])window.aftertimePalettes?.selectName(grades[environment.id]);
    });
    envSeed.addEventListener('change',()=>{manualEnvironment();environment.seed=Math.max(1,Math.min(999999,Number(envSeed.value)||1));envSeed.value=String(environment.seed);});
    document.getElementById('environment-reroll').addEventListener('click',()=>{manualEnvironment();environment.seed=1+Math.floor(Math.random()*999999);envSeed.value=String(environment.seed);});
  }

  if(!captureMode&&!instrumentEditorMode&&envSelect&&window.aftertimeWorld&&window.aftertimePalettes){
    const actions=document.createElement('div');actions.className='startup-random-actions';
    const label=document.createElement('label'),toggle=document.createElement('input');
    toggle.type='checkbox';let enabled=true;
    try{enabled=localStorage.getItem('aftertime-random-startup')!=='off';}catch(_){}
    toggle.checked=enabled;label.append(toggle,document.createTextNode(' RANDOM STARGATE ON OPEN'));
    toggle.onchange=()=>{enabled=toggle.checked;try{localStorage.setItem('aftertime-random-startup',enabled?'on':'off');}catch(_){}};
    const roll=document.createElement('button');roll.type='button';roll.className='visual-randomize-button';roll.textContent='RANDOMIZE ALL';
    function randomizeVisual({preserveMedia=false,useLibrary=false}={}){
      const revision=++sceneRevision;
      const priorImage=image,priorShow=showMedia,playlist=window.aftertimePlaylist?.state;
      const priorPlaylist=playlist?{enabled:playlist.enabled,playing:playlist.playing}:null;
      const pick=a=>a[Math.floor(Math.random()*a.length)];
      beginVisualTransition();
      const folderFile=visualFolderMedia.enabled&&visualFolderMedia.files.length&&Math.random()<visualFolderMedia.chance
        ?pick(visualFolderMedia.files):null;
      // Use the same world controls as the manual generator.
      window.aftertimeWorld.randomize();
      window.aftertimeAnomalies?.randomArt();
      if(Math.random()<.45&&window.aftertimeLocations&&window.aftertimeTimeTravel){
        const place=window.aftertimeLocations.random(),era=window.aftertimeTimeTravel.randomScene(place);
        environment.id=place.biome;environment.seed=era.seed;
        if(envSelect)envSelect.value=place.biome;if(quickWorld)quickWorld.value=place.biome;
      }else{
        environment.seed=1+Math.floor(Math.random()*999999);
      }
      envSeed.value=String(environment.seed);
      const coordinate=window.aftertimeCinematic?.randomCoordinate('any');
      if(coordinate){
        window.aftertimeCinematic.direction(coordinate);
        window.aftertimeTimeTravel?.flightYear(coordinate.lat,coordinate.lon,coordinate.year);
        environment.id='procedural';environment.seed=window.aftertimeAtlas.hash(coordinate.lat+','+coordinate.lon+','+coordinate.year)%999999+1;
        envSelect.value='procedural';envSeed.value=String(environment.seed);
      }
      const palettes=window.aftertimePalettes;
      const paletteName=pick(palettes.presets)[0];
      palettes.state.strength=.45+Math.random()*.55;palettes.state.lock=Math.random()<.75;palettes.state.skin=Math.random()<.35;
      palettes.state.fadeCount=2;
      palettes.state.fadeB=Math.floor(Math.random()*palettes.presets.length);
      palettes.state.fadeC=Math.floor(Math.random()*palettes.presets.length);
      palettes.state.fadeSeconds=24+Math.random()*24;
      palettes.state.fadeIntensity=.2+Math.random()*.25;
      palettes.state.fadeSpread=.08+Math.random()*.16;palettes.state.fadeRate=8+Math.random()*8;
      palettes.state.dissolveType=0;
      palettes.state.dissolveStrength=.18+Math.random()*.18;
      palettes.state.dissolveWidth=.38+Math.random()*.2;
      palettes.state.colorSpread=.25+Math.random()*.75;
      palettes.state.fade=true;
      palettes.state.fadeAuto=false;
      palettes.selectName(paletteName);
      // Only browser-side visual controls are changed here. Audio and project data stay untouched.
      const ranges={intensity:[.4,.9],warp:[.08,.65],blend:[.45,.95],trail:[.15,.85],motion:[.1,.8],echo:[.08,.7],hue:[.15,.85],brightness:[.4,.85]};
      for(const [k,[lo,hi]] of Object.entries(ranges))startupVisual[k]=values[k]=lo+Math.random()*(hi-lo);
      for(const k of ['vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'])
        startupVisual[k]=values[k]=.12+Math.random()*.7;
      // The global visual randomizer also needs to create a new touch-effect
      // brush, so live painting and the visual scene start from one coherent roll.
      window.aftertimeTouchPresets?.random();
      const globalModes=window.aftertimeGlobalFx?.modes||[];
      const globalModeMax=Math.max(1,globalModes.length-1);
      startupVisual.vfx_mode=values.vfx_mode=Math.floor(Math.random()*globalModes.length)/globalModeMax;
      window.aftertimeVideo?.randomizeLook();
      window.aftertimeFinish?.randomize?.();window.aftertimeTextures?.randomize?.();window.aftertimePresence?.randomize?.();window.aftertimeShapes?.randomize?.();
      window.aftertimeEvolution?.randomize?.();window.aftertimeArtDirection?.randomize?.();
      window.aftertimeProjection?.randomize?.();window.aftertimeSignals?.randomize?.();window.aftertimeSpectralVisuals?.randomize?.();
      if(window.aftertimeSpectralVisuals?.state.linkRandomizer&&!Number(values.track_mode))spectralEditor?.randomize?.('visual');
      window.aftertimeMediaTransform?.randomize?.();window.aftertimeText?.randomizeStyle?.();window.aftertimeSignage?.randomize?.();
      if(preserveMedia){
        image=priorImage;showMedia=priorShow;
        document.getElementById('media-overlay').checked=priorShow;
        if(priorPlaylist)window.aftertimePlaylist?.resume(priorPlaylist.enabled,priorPlaylist.playing);
      }
      worldCut=true;
      // Local media is optional. A slow decode must never replace a later manual choice.
      if(useLibrary&&!visualFolderMedia.files.length)window.aftertimeStartupLibrary?.choose().then(async row=>{
        if(!row||revision!==sceneRevision)return;
        try{
          const item=await window.aftertimeStartupLibrary.openMedia(row);
          if(revision!==sceneRevision){URL.revokeObjectURL(item.url);if(item.el.tagName==='VIDEO')item.el.pause();return;}
          startupMediaUrls.push(item.url);image=item.el;showMedia=true;
          document.getElementById('media-overlay').checked=true;
          note.textContent=item.name+' / local startup library';
          stateLabel.textContent='LOCAL MEDIA / LIVE';
        }catch(_){}
      });
      if(folderFile)activateFolderMedia(folderFile);
    }
    window.aftertimeEvolution?.mount(document.getElementById('global-video-fx'),randomizeVisual);
    roll.onclick=()=>randomizeVisual({preserveMedia:true});
    const disableLabel=document.createElement('label'),disable=document.createElement('input');
    disableLabel.className='visual-auto-toggle';disable.type='checkbox';disable.id='visual-auto-reset-disable';disableLabel.append(disable,document.createTextNode(' DISABLE AUTO RESET'));
    const intervalLabel=document.createElement('label'),minutes=document.createElement('input');
    minutes.type='number';minutes.id='visual-auto-reset-minutes';minutes.min=1;minutes.max=60;minutes.step=1;minutes.value=1;
    intervalLabel.append(document.createTextNode(' AUTO AFTER IDLE MINUTES '),minutes);
    const keepLabel=document.createElement('label'),keep=document.createElement('input');keep.type='checkbox';keep.id='visual-auto-reset-keep-media';keep.checked=false;
    keepLabel.append(keep,document.createTextNode(' KEEP CURRENT MEDIA'));
    const status=document.createElement('output');status.id='visual-auto-reset-status';status.className='visual-reset-countdown';status.setAttribute('aria-live','polite');
    const folderLabel=document.createElement('label');folderLabel.className='gate-folder-picker';folderLabel.append(document.createTextNode('LOCAL IMAGE / VIDEO FOLDER '));
    const folderInput=document.createElement('input');folderInput.type='file';folderInput.multiple=true;folderInput.accept='image/*,video/*';folderInput.setAttribute('webkitdirectory','');folderInput.setAttribute('directory','');folderInput.setAttribute('aria-label','Choose a local folder of images and videos for random visual scenes');folderLabel.append(folderInput);
    const folderUseLabel=document.createElement('label'),folderUse=document.createElement('input');folderUse.type='checkbox';folderUse.checked=true;folderUseLabel.append(folderUse,document.createTextNode(' USE OCCASIONALLY'));
    const folderChanceLabel=document.createElement('label');folderChanceLabel.append(document.createTextNode('CHANCE '));
    const folderChance=document.createElement('select');for(const [value,labelText] of [['.1','10%'],['.2','20%'],['.3','30%'],['.5','50%'],['.75','75%']]){const o=document.createElement('option');o.value=value;o.textContent=labelText;folderChance.append(o);}folderChance.value='.3';folderChanceLabel.append(folderChance);
    const folderStatus=document.createElement('output');folderStatus.className='gate-folder-status';folderStatus.setAttribute('aria-live','polite');folderStatus.textContent='No local media folder linked.';
    folderInput.onchange=()=>{
      const allowed=/\.(png|jpe?g|webp|gif|avif|bmp|mp4|m4v|mov|webm|ogv)$/i;
      visualFolderMedia.files=Array.from(folderInput.files||[]).filter(file=>allowed.test(file.name)&&file.size<=500*1024*1024).slice(0,3000);
      folderStatus.textContent=visualFolderMedia.files.length
        ?`${visualFolderMedia.files.length} local images/videos ready · ${folderInput.files?.[0]?.webkitRelativePath?.split('/')[0]||'selected folder'}`
        :'No supported image/video files found (500 MB max per file).';
      if(visualFolderMedia.files.length)folderUse.checked=true;
      visualFolderMedia.enabled=folderUse.checked;
    };
    folderUse.onchange=()=>visualFolderMedia.enabled=folderUse.checked;
    folderChance.onchange=()=>visualFolderMedia.chance=Number(folderChance.value);
    const transitionLabel=document.createElement('label');transitionLabel.append(document.createTextNode('SCENE TRANSITION '));
    const transitionSelect=document.createElement('select');
    for(const [value,labelText] of [['off','OFF'],['cross','CROSS DISSOLVE'],['soft','SOFT BLUR DISSOLVE'],['ghost','GHOST OVERLAP']]){const o=document.createElement('option');o.value=value;o.textContent=labelText;transitionSelect.append(o);}
    transitionSelect.value=visualTransition.mode;transitionSelect.onchange=()=>visualTransition.mode=transitionSelect.value;transitionLabel.append(transitionSelect);
    const durationLabel=document.createElement('label');durationLabel.append(document.createTextNode('TIME '));
    const durationInput=document.createElement('input');durationInput.type='number';durationInput.min='.25';durationInput.max='20';durationInput.step='.25';durationInput.value=String(visualTransition.seconds);durationInput.onchange=()=>visualTransition.seconds=Math.max(.25,Math.min(20,Number(durationInput.value)||3));durationLabel.append(durationInput);
    const blurLabel=document.createElement('label');blurLabel.append(document.createTextNode('BLUR '));
    const blurInput=document.createElement('input');blurInput.type='number';blurInput.min='0';blurInput.max='48';blurInput.step='1';blurInput.value=String(visualTransition.blur);blurInput.onchange=()=>visualTransition.blur=Math.max(0,Math.min(48,Number(blurInput.value)||0));blurLabel.append(blurInput);
    let resetTimer=null;
    try{const prefs=JSON.parse(localStorage.getItem('aftertime-auto-random')||'{}');
      disable.checked=typeof prefs.disabled==='boolean'?prefs.disabled:(typeof prefs.enabled==='boolean'?!prefs.enabled:false);
      minutes.value=Math.max(1,Math.min(60,Number(prefs.minutes)||1));keep.checked=Boolean(prefs.keep);
    }catch(_){}
    const idleReset=window.aftertimeIdleReset?.create({delayMs:Number(minutes.value)*60000,disabled:disable.checked,onReset:()=>{
      randomizeVisual({preserveMedia:keep.checked,useLibrary:!keep.checked});
    }});
    function persist(){
      minutes.value=String(Math.max(1,Math.min(60,Math.round(Number(minutes.value)||1))));
      idleReset?.setDelay(Number(minutes.value)*60000);idleReset?.setDisabled(disable.checked);idleReset?.activity();
      try{localStorage.setItem('aftertime-auto-random',JSON.stringify({disabled:disable.checked,minutes:Number(minutes.value),keep:keep.checked}));}catch(_){}
    }
    disable.onchange=minutes.onchange=keep.onchange=persist;persist();
    const noteActivity=()=>idleReset?.activity();
    for(const type of ['pointerdown','keydown','input','change','wheel','touchstart'])document.addEventListener(type,noteActivity,{capture:true,passive:type==='wheel'||type==='touchstart'});
    function showResetStatus(){
      if(!idleReset){status.textContent='AUTO RESET UNAVAILABLE';return;}
      if(idleReset.disabled){status.textContent='AUTO RESET DISABLED';return;}
      idleReset.tick();
      const left=Math.ceil(idleReset.remaining()/1000),mm=String(Math.floor(left/60)).padStart(2,'0'),ss=String(left%60).padStart(2,'0');
      status.textContent='AUTO RESET IN '+mm+':'+ss;
    }
    resetTimer=setInterval(showResetStatus,1000);showResetStatus();
    window.aftertimeVisualAutoReset={activity:noteActivity,remaining:()=>idleReset?.remaining()??0,disable:()=>{disable.checked=true;persist();},enable:()=>{disable.checked=false;persist();}};
    const options=document.createElement('details');options.className='visual-auto-options';
    const optionsSummary=document.createElement('summary');optionsSummary.textContent='AUTO / MEDIA / TRANSITIONS';
    const optionBody=document.createElement('div');optionBody.className='gate-randomizer-options';
    optionBody.append(disableLabel,label,intervalLabel,keepLabel,folderLabel,folderUseLabel,folderChanceLabel,folderStatus,transitionLabel,durationLabel,blurLabel);
    options.append(optionsSummary,optionBody);
    actions.append(roll,status,options);
    window.aftertimeVisualRandomizer={randomize:randomizeVisual,autoReset:window.aftertimeVisualAutoReset,folder:visualFolderMedia};
    document.querySelector('.quick-palette')?.append(actions);
    if(enabled)randomizeVisual({useLibrary:true});
  }

  const rackTracks=document.getElementById('rack-tracks'),rackMode=document.getElementById('rack-mode');
  const rackGain=document.getElementById('rack-gain'),rackMute=document.getElementById('rack-mute'),rackPads=document.getElementById('rack-drumpads');
  let lastRack=-1,lastRackMode=-1,lastRackTypes="";
  function rackSend(key,value){if(key==='track_select'||key==='track_mode'||key==='synth_preset')spectralEditor?.flush();api?.setParam(paramKey(key),String(value));}
  const projectStatus=document.getElementById('project-status');
  const projectLoad=document.getElementById('project-load');
  document.getElementById('project-new').onclick=()=>rackSend('project_new',1);
  projectLoad.onclick=()=>rackSend('project_load',1);
  document.getElementById('project-save').onclick=()=>rackSend('project_save',1);
  function renderProject(){
    const job=Number(values.project_job)||0;
    projectStatus.textContent=values.project_error?'Project save or restore failed':
      (job===2||job===3)?'Restoring last project…':job?'Saving project…':
      values.project_active?(values.project_name||'Current project')+' · auto-save on':
      'Last project auto-loads · press Play to start';
    projectLoad.disabled=!Number(values.project_last)||Boolean(Number(values.project_job));
  }
  let pendingEngine=null;
  const holdButton=document.createElement('button');
  holdButton.type='button';holdButton.className='button secondary';holdButton.textContent='LATCH';
  holdButton.title='Sustain notes after releasing the pads. Held notes are passed into the arpeggiator when ARP is enabled.';
  holdButton.setAttribute('aria-label','Latch held synth notes');
  document.querySelector('.sequence-playing-surface')?.append(holdButton);
  holdButton.onclick=()=>rackSend('hold',Number(values.hold)?0:1);
  function renderRack(){
    renderProject();
    const bpm=document.getElementById('global-tempo'),click=document.getElementById('global-click');
    if(bpm&&document.activeElement!==bpm)bpm.value=String(Number(values.tempo)||120);
    if(click){const on=Boolean(Number(values.click_on));click.textContent=on?'CLICK ON':'CLICK OFF';click.setAttribute('aria-pressed',String(on));click.classList.toggle('active',on);}
    const t=Number(values.track_select)||0,m=Number(values.track_mode)||0;
    const randomize=document.getElementById('generate-sound');
    if(randomize){randomize.textContent=m?'RANDOMIZE KIT':'RANDOMIZE PATCH';randomize.title=m?'Generate a titled kit variation in the current drum family':'Generate and save a titled synth variation in the current sound family';}
    if(t!==lastRack||m!==lastRackMode||values.rack_types!==lastRackTypes){
      lastRack=t;lastRackMode=m;lastRackTypes=values.rack_types;
      window.aftertimePresetSelection?.(Number(values.synth_preset??-1),Number(values.kit_preset??-1));
      pendingNotes=[];heldBrowserStep=-1;selectedStep=0;
      rackTracks.replaceChildren();
      for(let i=0;i<4;i++){
        const b=document.createElement('button');b.textContent='TRACK '+(i+1)+' / '+(values.rack_types?.[i]==='D'?'DRUMS':'SYNTH')+(values.rack_mutes?.[i]==='1'?' · MUTE':'');b.classList.toggle('active',i===t);
        b.onclick=()=>{
          rackSend('track_select',i);
          const type=values.rack_types?.[i];
          if(type==='D'&&document.querySelector('[data-page="synth"]')?.classList.contains('active'))openStudioPage('play');
        };rackTracks.append(b);
      }
      sequenceTrack=m?'drums':'synth';
      document.querySelectorAll('.track-tabs button[data-track]').forEach(b=>b.classList.toggle('active',b.dataset.track===sequenceTrack));
      keyboard.hidden=Boolean(m);rackPads.hidden=!m;drumSelectors.hidden=!m;drumControls.hidden=!m;seqKeyboard.hidden=true;
      document.getElementById('lane-length').value=String(m?values.drum_length:values.seq_length);
      laneStatus.textContent='Track '+(t+1)+' / '+(m?'Drum pad '+(selectedDrum+1):'Synth notes');
      editSequenceSound.textContent=m?'EDIT DRUM SOUND':'EDIT SYNTH';
      document.getElementById('seq-help').textContent=m?'Select a drum pad, then toggle its steps. Edit the selected sound below.':'Play the pads to audition. Select notes, then click a step to enter them.';
      renderSteps();renderDrumSelectors();renderDrumControls();renderControls();
    }
    const voiceRow=document.getElementById('synth-preset')?.closest('.preset-row');
    const kitRow=document.getElementById('kit-row');
    if(voiceRow)voiceRow.hidden=Boolean(m);
    if(kitRow)kitRow.hidden=!m;
    const bus=document.getElementById('drum-bus-panel');
    if(bus){bus.hidden=!m;bus.querySelectorAll('[data-drum-fx]').forEach(el=>{if(document.activeElement!==el)el.value=String(values['drum_fx_'+el.dataset.drumFx]);});}
    rackMode.value=String(m);document.getElementById('drum-engine-label').hidden=!m;
    holdButton.hidden=Boolean(m);holdButton.setAttribute('aria-pressed',String(Boolean(Number(values.hold))));
    holdButton.classList.toggle('active',Boolean(Number(values.hold)));
    if(pendingEngine&&(pendingEngine.track!==t||pendingEngine.value===Number(values.drum_engine)||Date.now()>pendingEngine.until))pendingEngine=null;
    document.getElementById('drum-engine').value=String(pendingEngine?pendingEngine.value:(Number(values.drum_engine)||0));if(document.activeElement!==rackGain)rackGain.value=String(values.track_gain);
    rackMute.textContent=Number(values.track_mute)?'UNMUTE':'MUTE';
    rackMute.classList.toggle('active',Boolean(Number(values.track_mute)));
  }
  const globalTempo=document.getElementById('global-tempo'),globalClick=document.getElementById('global-click');
  if(globalTempo)globalTempo.onchange=()=>{const bpm=Math.max(40,Math.min(240,Number(globalTempo.value)||120));values.tempo=bpm;rackSend('tempo',bpm);};
  if(globalClick)globalClick.onclick=()=>{values.click_on=Number(values.click_on)?0:1;rackSend('click_on',values.click_on);renderRack();};
  rackMode.onchange=()=>rackSend('track_mode',rackMode.value);
  const engineSelect=document.getElementById('drum-engine');
  engineSelect.replaceChildren();
  (window.aftertimeDrumBrowser?.engines||[]).forEach((name,i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;engineSelect.append(o);});
  engineSelect.onchange=e=>{
    pendingEngine={track:Number(values.track_select)||0,value:Number(e.target.value),until:Date.now()+1500};
    rackSend('drum_engine',e.target.value);
  };
  const newSeed=()=>1+Math.floor(Math.random()*1000000);
  document.getElementById('generate-sound').onclick=()=>{
    spectralEditor?.flush();const seed=newSeed(),kind=Number(values.track_mode)||0;
    rackSend('generate_sound',seed);
    window.aftertimeSaveGenerated?.(seed,kind);
  };

  rackGain.oninput=()=>rackSend('track_gain',rackGain.value);
  rackMute.onclick=()=>rackSend('track_mute',Number(values.track_mute)?0:1);
  const sampleRack=window.aftertimeDrumSamples?.mount(document.getElementById('drum-sample-rack'),{
    track:()=>Number(values.track_select)||0,tempo:()=>Number(values.tempo),send:rackSend
  });
  if(sampleRack)window.aftertimeLoadSampleFile=async file=>{
    openStudioPage('sampler');
    await sampleRack.loadFile(file);
    document.getElementById('drum-sample-rack')?.scrollIntoView({behavior:'smooth',block:'center'});
  };
  const heldBrowserDrums=new Map();
  const releaseBrowserDrum=e=>{const pad=heldBrowserDrums.get(e.pointerId);if(pad!==undefined){rackSend('drum_release',pad);heldBrowserDrums.delete(e.pointerId);}};
  window.addEventListener('pointerup',releaseBrowserDrum);window.addEventListener('pointercancel',releaseBrowserDrum);
  function renderPadRack(){
    const host=document.getElementById('pad-rack-controls');if(!host)return;
    const bank=host.querySelector('select'),grid=host.querySelector('.pad-bank-grid');
    bank.value=String(drumBank);grid.replaceChildren();
    const cats=['PERC / FX','HATS','SNARES','LOW / IMPACT'];
    for(let row=0;row<4;row++){
      const label=document.createElement('span');label.className='pad-row-label';label.textContent=cats[row];grid.append(label);
      for(let col=0;col<4;col++){
        const i=drumBank*16+col*4+(3-row),b=document.createElement('button');
        const role=window.aftertimeDrumBrowser?.roles[(3-row)*4+col];
        b.textContent=role||String(i+1).padStart(2,'0');b.disabled=i>=88;
        b.classList.toggle('active',i===selectedDrum);b.title=cats[row]+' / PAD '+(i+1);
        b.onpointerdown=e=>{choosePad(i);
          if(Number(values.arp_mode)){heldBrowserDrums.set(e.pointerId,i);rackSend('drum_hold',i+',0.85');}
          else rackSend('drum_trigger',i);if(recordLocks&&values.seq_running)rackSend('live_drum',i);renderPadRack();renderDrumSelectors();renderDrumControls();renderSteps();};
        grid.append(b);
      }
    }
  }
  const padRack=document.createElement('div');padRack.id='pad-rack-controls';padRack.className='pad-rack-controls';
  const bankLabel=document.createElement('label');bankLabel.textContent='DRUM RANGE ';
  const bankSelect=document.createElement('select');
  ['1–16','17–32','33–48','49–64','65–80','81–88'].forEach((name,i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;bankSelect.append(o);});
  bankSelect.onchange=()=>{choosePad(Number(bankSelect.value)*16);renderPadRack();renderDrumSelectors();renderDrumControls();renderSteps();};
  bankLabel.append(bankSelect);padRack.append(bankLabel);
  const padGridEl=document.createElement('div');padGridEl.className='pad-bank-grid';padRack.append(padGridEl);
  const pitchArea=document.createElement('div');pitchArea.className='sound-browser';
  const pitchTitle=document.createElement('strong');pitchTitle.textContent='16 PITCHES / SELECTED PAD';pitchArea.append(pitchTitle);
  const pitchOct=document.createElement('select');pitchOct.setAttribute('aria-label','Drum pitch octave');
  [-2,-1,0,1].forEach(n=>{const o=document.createElement('option');o.value=n;o.textContent='OCT '+n;pitchOct.append(o);});
  pitchOct.value='0';pitchArea.append(pitchOct);
  const pitchWrite=document.createElement('label'),pitchCheck=document.createElement('input');pitchCheck.type='checkbox';
  pitchWrite.append(pitchCheck,document.createTextNode(' Write to selected step'));pitchArea.append(pitchWrite);
  const pitchGrid=document.createElement('div');pitchGrid.className='drum-selectors';pitchArea.append(pitchGrid);
  for(let n=0;n<16;n++){
    const b=document.createElement('button');b.type='button';b.textContent=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][n%12]+(n>=12?' +1':'');
    b.onclick=()=>{const pitch=Number(pitchOct.value)*12+n, q=selectedDrum+','+pitch;
      api?.setParam(paramKey('drum_pitched'),q);
      if(pitchCheck.checked)api?.setParam(paramKey('padnote_'+selectedStep+'_'+selectedDrum),String(pitch));
      else if(recordLocks&&values.seq_running)api?.setParam(paramKey('live_drum_pitch'),q);
    };pitchGrid.append(b);
  }
  padRack.append(pitchArea);
  rackPads.replaceChildren(padRack);renderPadRack();
  function decodeScope(encoded, voiceCount) {
    const result = [];
    const count = Math.max(0, Math.min(4, Number(voiceCount) || 0));
    for (let voice = 0; voice < count; voice += 1) {
      const trace = [];
      for (let point = 0; point < 16; point += 1) {
        const index = (voice * 16 + point) * 2;
        const byte = parseInt(encoded.slice(index, index + 2), 16);
        trace.push(Number.isFinite(byte) ? (byte - 128) / 127 : 0);
      }
      result.push(trace);
    }
    return result;
  }

  function updateMusicalState() {
    const quality = ['OPEN', 'FIFTH', 'MINOR', 'MAJOR', 'CLUSTER'][Number(values.midi_quality)] || 'OPEN';
    musicalState.textContent = Number(values.midi_count) > 0
      ? `NOTES / ${quality} / ${values.midi_count} VOICE${Number(values.midi_count) === 1 ? '' : 'S'}`
      : 'NOTE INPUT / WAITING';
  }

  function paramKey(key) { return `overtake_dsp:${key}`; }
  function write(key, value) {
    values[key] = value;
    if (api && typeof api.setParam === 'function') api.setParam(paramKey(key), String(value));
    if(recordLocks){
      const prefix=key.startsWith('master_')?'masterlock_':key.startsWith('drum_')||key.startsWith('voice_')?'drumlock_':'lock_';
      if(prefix!=='lock_'||synthParams.some(item=>item[0]===key)||key.startsWith('lfo')||key.startsWith('spectral_')){
        const v=key.startsWith('voice_model_')?Number(value)/3:value;
        if(api)api.setParam(paramKey(`${prefix}${selectedStep}_${key}`),String(v));
      }
    }
    renderControls();
    renderScenes();
  }

  function renderScenes() {
    sceneTabs.replaceChildren();
    scenes.forEach((scene, index) => {
      const button = document.createElement('button');
      button.textContent = `${String(index + 1).padStart(2, '0')} ${scene}`;
      button.classList.toggle('active', Number(values.scene) === index);
      button.addEventListener('click', () => write('scene', index));
      sceneTabs.append(button);
    });
  }

  function renderControls() {
    if(!synthEditor && window.aftertimeSynthEditor){
      synthEditor=window.aftertimeSynthEditor.mount({
        tabs:document.querySelector('.control-banks'),controls,
        modulation:document.getElementById('synth-mod-section'),values,send
      });
    }
    synthEditor?.update();
    const drum=Boolean(Number(values.track_mode)),body=document.getElementById('synth-editor-body');
    const choices=document.getElementById('synth-track-choices');
    if(body)body.hidden=drum;
    if(choices){
      choices.hidden=!drum;
      const types=String(values.rack_types||'');
      if(drum&&types!==synthChoicesKey){
        synthChoicesKey=types;choices.replaceChildren();
        const hint=document.createElement('p');hint.textContent='Select a synth track in the rack, or change this track to SYNTH.';choices.append(hint);
        for(let i=0;i<4;i++)if(types[i]==='S'){
          const b=document.createElement('button');b.type='button';b.textContent='TRACK '+(i+1)+' / SYNTH';
          b.onclick=()=>rackSend('track_select',i);choices.append(b);
        }
        if(!types.includes('S')){
          const b=document.createElement('button');b.type='button';b.textContent='CHANGE THIS TRACK TO SYNTH';
          b.onclick=()=>rackSend('track_mode',0);choices.append(b);
        }
      }
      if(!drum)synthChoicesKey='';
    }
  }

  function renderSteps(){
    keyboard.querySelectorAll('[data-note]').forEach(b=>b.classList.toggle('staged',pendingNotes.includes(Number(b.dataset.note))));
    stepGrid.replaceChildren();
    const length=Number(sequenceTrack==='synth'?values.seq_length:values.drum_length)||16;
    for(let i=0;i<16;i++){
      const b=document.createElement('button');b.textContent=String(i+1).padStart(2,'0');
      const active=sequenceTrack==='synth'?stepOn[i]:padData[i]==='1';
      b.classList.toggle('on',active);b.classList.toggle('selected',i===selectedStep);b.classList.toggle('playing',Boolean(Number(values.seq_running))&&i===Number(sequenceTrack==='synth'?values.seq_step:values.drum_step));b.disabled=i>=length;
      if(sequenceTrack==='synth'&&stepNotes[i].length)b.title=stepNotes[i].map(noteName).join(' + ');
      b.addEventListener('pointerdown',()=>{if(sequenceTrack==='synth'){heldBrowserStep=i;heldBrowserStepEdited=false;}});b.addEventListener('click',()=>{selectedStep=i;if(sequenceTrack==='synth'){if(heldBrowserStepEdited){heldBrowserStep=-1;renderSteps();return;}if(pendingNotes.length){const notes=pendingNotes.slice(0,8);stepNotes[i]=notes;for(let slot=0;slot<8;slot++)api?.setParam(paramKey(`seq_notes_${i}_${slot}`),String(notes[slot]??0));api?.setParam(paramKey(`seq_count_${i}`),String(notes.length));stepOn[i]=true;api?.setParam(paramKey(`seq_on_${i}`),'1');pendingNotes=[];}else if(stepNotes[i].length){stepNotes[i]=[];stepOn[i]=false;api?.setParam(paramKey(`seq_count_${i}`),'0');api?.setParam(paramKey(`seq_on_${i}`),'0');}heldBrowserStep=-1;}else{const on=padData[i]!=='1';padData=padData.slice(0,i)+(on?'1':'0')+padData.slice(i+1);api?.setParam(paramKey(`padstep_${i}_${selectedDrum}`),on?'1':'0');}renderSteps();});stepGrid.append(b);
    }
    trigEditor?.(sequenceTrack==='drums'?1:0,selectedStep,values.trig_data,values.trig_extra);
    const playStep=Number(sequenceTrack==='synth'?values.seq_step:values.drum_step)||0;
    const notes=stepNotes[selectedStep].map(noteName).join(' + ')||'EMPTY';
    document.getElementById('seq-readout').textContent=sequenceTrack==='synth'?`SYNTH STEP ${String(selectedStep+1).padStart(2,'0')} · ${notes} · ${length} STEPS`:`DRUM STEP ${String(playStep+1).padStart(2,'0')} · ${'PAD '+String(selectedDrum+1).padStart(2,'0')} · ${length} STEPS`;
    document.querySelectorAll('.step-grid button')[playStep]?.classList.add('playing');
    const hint=document.getElementById('seq-help');
    if(hint&&sequenceTrack==='synth')hint.textContent=pendingNotes.length?`HELD: ${pendingNotes.map(noteName).join(' + ')} · tap a step to store this chord.`:'Choose one or more chromatic notes, then tap a step. Tap an occupied step with no notes staged to clear it.';
  }
  function renderDrumSelectors(){
    drumSelectors.replaceChildren();
    const label=document.createElement('span');label.textContent='EDITING PAD '+String(selectedDrum+1).padStart(2,'0')+' / 88';drumSelectors.append(label);
    const select=document.createElement('select');select.setAttribute('aria-label','Select drum pad');
    for(let i=0;i<88;i++){const o=document.createElement('option');o.value=String(i);o.textContent='PAD '+String(i+1).padStart(2,'0');select.append(o);}
    select.value=String(selectedDrum);select.onchange=()=>{choosePad(Number(select.value));renderPadRack();renderDrumSelectors();renderDrumControls();renderSteps();};drumSelectors.append(select);
    const audition=document.createElement('button');audition.textContent='AUDITION';audition.onpointerdown=()=>api?.setParam(paramKey('drum_trigger'),String(selectedDrum));drumSelectors.append(audition);
  }
  function renderDrumControls(){
    if(drumControls.contains(document.activeElement))return;
    drumControls.replaceChildren();
    const filterPanel=document.createElement('div');filterPanel.className='sound-browser';
    const filterTitle=document.createElement('h4');filterTitle.textContent='PAD '+(selectedDrum+1)+' / FILTER';filterPanel.append(filterTitle);
    const filterValues=String(values.pad_filter_values||'0.98,0.08,0').split(',').map(Number);
    const sendPadFilter=(field,v)=>{
      const current=String(values.pad_filter_values||'0.98,0.08,0').split(',').map(Number);
      while(current.length<3)current.push(0);
      current[field]=v;values.pad_filter_values=current.join(',');
      api?.setParam(paramKey(`padfilter_${selectedDrum}_${field}`),String(v));
      if(recordLocks)api?.setParam(paramKey(values.seq_running?`padfilterrecord_${selectedDrum}_${field}`:`padfilterlock_${selectedStep}_${selectedDrum}_${field}`),String(v));
    };
    const filterLabels=['CUTOFF','RESONANCE'];
    filterLabels.forEach((name,i)=>{
      const card=document.createElement('label');card.className='drum-control';card.textContent=name;
      const out=document.createElement('output');out.textContent=Math.round((filterValues[i]||0)*100)+'%';
      const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.01;input.value=String(filterValues[i]||0);input.dataset.padFilter=String(i);
      input.oninput=()=>{const v=Number(input.value);sendPadFilter(i,v);
        out.textContent=Math.round(v*100)+'%';};card.append(out,input);filterPanel.append(card);
    });
    const modeCard=document.createElement('label');modeCard.className='drum-control';modeCard.textContent='TYPE';
    const filterType=document.createElement('select');filterType.setAttribute('aria-label','Pad filter type');filterType.dataset.padFilter='2';
    ['GEN LP','GEN BP','GEN HP','GEN NOTCH','2045 LP24','BP+','NOTCH+','BANDSTOP+'].forEach((name,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=name;filterType.append(option);});
    filterType.value=String(Math.max(0,Math.min(7,Math.round((filterValues[2]||0)*7))));
    filterType.onchange=()=>sendPadFilter(2,Number(filterType.value)/7);
    modeCard.append(filterType);filterPanel.append(modeCard);drumControls.append(filterPanel);
    const envelopePanel=document.createElement('div');envelopePanel.className='sound-browser';
    const envelopeTitle=document.createElement('h4');envelopeTitle.textContent='PAD '+(selectedDrum+1)+' / ENVELOPE';envelopePanel.append(envelopeTitle);
    const envValues=String(values.pad_env_values||'0,0,0.35,1,0,0,0,1').split(',').map(Number);
    const addPadRange=(parent,label,field,current,isLfo)=>{
      const card=document.createElement('label');card.className='drum-control';card.textContent=label+' ';
      const out=document.createElement('output');out.textContent=Math.round((current||0)*100)+'%';
      const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.01;input.value=String(current||0);
      input.dataset[isLfo?'padLfo':'padEnv']=String(field);
      input.oninput=()=>{const v=Number(input.value);editPadMod(isLfo,field,v);out.textContent=Math.round(v*100)+'%';};
      card.append(out,input);parent.append(card);
    };
    const envOn=document.createElement('label');envOn.className='drum-control';envOn.textContent='ENVELOPE';
    const envToggle=document.createElement('input');envToggle.type='checkbox';envToggle.checked=Number(envValues[0])>=.5;envToggle.dataset.padEnv='0';
    envToggle.onchange=()=>editPadMod(false,0,envToggle.checked?1:0);envOn.append(envToggle);envelopePanel.append(envOn);
    [['ATTACK',1],['DECAY',2],['SUSTAIN',3],['RELEASE',4],['VELOCITY',5],['AMOUNT',7]].forEach(([label,field])=>addPadRange(envelopePanel,label,field,envValues[field]||0,false));
    const addPadChoice=(parent,label,field,names,current,isLfo)=>{
      const wrap=document.createElement('label');wrap.className='drum-control';wrap.textContent=label+' ';
      const select=document.createElement('select');select.setAttribute('aria-label','Pad '+(isLfo?'LFO ':'envelope ')+label.toLowerCase());select.dataset[isLfo?'padLfo':'padEnv']=String(field);
      const levels=names.length-1;names.forEach((name,i)=>{const option=document.createElement('option');option.value=String(i/levels);option.textContent=name;select.append(option);});
      select.value=String(Math.round(Number(current||0)*levels)/levels);select.onchange=()=>editPadMod(isLfo,field,Number(select.value));wrap.append(select);parent.append(wrap);
    };
    addPadChoice(envelopePanel,'CURVE',6,['LINEAR','SOFT','EXP'],envValues[6],false);
    drumControls.append(envelopePanel);
    const lfoPanel=document.createElement('div');lfoPanel.className='sound-browser';
    const lfoTitle=document.createElement('h4');lfoTitle.textContent='PAD '+(selectedDrum+1)+' / LFO';lfoPanel.append(lfoTitle);
    const lfoValues=String(values.pad_lfo_values||'0.35,0,0,0,0,0,0,1').split(',').map(Number);
    addPadRange(lfoPanel,'RATE',0,lfoValues[0]||0,true);addPadRange(lfoPanel,'DEPTH',1,lfoValues[1]||0,true);
    addPadChoice(lfoPanel,'TARGET',2,['PITCH','FILTER','TONE','PAN'],lfoValues[2],true);
    addPadChoice(lfoPanel,'SHAPE',3,['SINE','TRIANGLE','SAW','SQUARE'],lfoValues[3],true);
    addPadChoice(lfoPanel,'SYNC',4,['FREE','TEMPO'],lfoValues[4],true);
    addPadRange(lfoPanel,'PHASE',5,lfoValues[5]||0,true);addPadRange(lfoPanel,'FADE',6,lfoValues[6]||0,true);
    addPadChoice(lfoPanel,'RETRIGGER',7,['OFF','ON'],lfoValues[7],true);
    drumControls.append(lfoPanel);
    const eq=document.createElement('div');eq.className='sound-browser';
    const heading=document.createElement('h4');heading.textContent='PAD '+(selectedDrum+1)+' / EQ + DYNAMICS';eq.append(heading);
    const q=String(values.pad_fx_values||'0.5,0.5,0,0').split(',').map(Number);
    ['LOW EQ','HIGH EQ','SATURATION','COMPRESSION'].forEach((name,i)=>{
      const label=document.createElement('label'),input=document.createElement('input');label.textContent=name+' ';
      input.type='range';input.min=0;input.max=1;input.step=.01;input.value=q[i]||0;input.dataset.padFx=i;
      input.oninput=()=>api?.setParam(paramKey('padfx_'+i),input.value);label.append(input);eq.append(label);
    });drumControls.append(eq);
    const browser=window.aftertimeDrumBrowser;
    if(browser){
      const box=document.createElement('div');box.className='sound-browser';
      const title=document.createElement('h4');title.textContent='REPLACE PAD '+(selectedDrum+1);box.append(title);
      const group=document.createElement('select'),sound=document.createElement('select');
      group.setAttribute('aria-label','Sound category');sound.setAttribute('aria-label','Sound to load');
      browser.names.forEach((name,i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;group.append(o);});
      let g=browser.category(voiceSettings[selectedDrum][0],Number(values.pad_variants?.[selectedDrum]||0)),n=0;
      group.value=g;
      function list(){sound.replaceChildren();const prompt=document.createElement('option');prompt.value='';prompt.textContent='SELECT SOUND TO LOAD';sound.append(prompt);browser.sounds[g].forEach((q,i)=>{const o=document.createElement('option');o.value=i;o.textContent=q.name;sound.append(o);});sound.value='';}
      function loadSound(){rackSend('browse_begin',1);api?.setParam(paramKey('apply_sound'),browser.encode(selectedDrum,g,n));}
      group.onchange=()=>{g=Number(group.value);n=0;list();};
      sound.onchange=()=>{n=Number(sound.value);if(sound.value!==''){loadSound();renderDrumControls();}};
      const undo=document.createElement('button');undo.type='button';undo.textContent='UNDO SWAP';undo.onclick=()=>rackSend('sequence_undo',1);
      list();box.append(group,sound,undo);drumControls.append(box);
    }
    const waves=document.createElement('div');waves.className='sound-browser';
    const waveTitle=document.createElement('h4');waveTitle.textContent='WAVETABLES / PAD '+(selectedDrum+1);waves.append(waveTitle);
    const scanNames=['Decay','One shot','Sine','Ramp','Reverse','Triangle','4 steps','Exponential'];
    [['OSC 1','drum_wave1',32],['OSC 2','drum_wave2',32],['SCAN','drum_scan',8]].forEach(([label,key,count],field)=>{
      const wrap=document.createElement('label');wrap.textContent=label+' ';
      const select=document.createElement('select');select.setAttribute('aria-label',label+' wavetable');select.dataset.param=['drum_wave1','drum_wave2','drum_scan'][field];
      const auto=document.createElement('option');auto.value='255';auto.textContent='Auto';select.append(auto);
      for(let i=0;i<count;i++){const o=document.createElement('option');o.value=i;o.textContent=field===2?scanNames[i]:((i+1)+ ' / '+(window.aftertimeAkwfNames?.[i]||'Wave '+(i+1)));select.append(o);}
      select.value=String(values[key]??255);
      select.onchange=()=>{values[key]=Number(select.value);api?.setParam(paramKey('drum_wave_'+selectedDrum+'_'+field),select.value);};
      wrap.append(select);waves.append(wrap);
    });
    drumControls.append(waves);
    const model=document.createElement('label');model.className='drum-control';model.textContent='MODEL';
    const select=document.createElement('select');
    machineNames.forEach((name,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=name;select.append(o);});
    select.value=String(voiceSettings[selectedDrum][0]);select.onchange=()=>editPad(0,Number(select.value));model.append(select);drumControls.append(model);
    const variant=document.createElement('label'),choice=document.createElement('select');variant.className='drum-control';variant.textContent='EXCITER / RESONATOR';
    ['CIRCUIT','STRUCK MODES','METALLIC FM','NOISE GRAINS'].forEach((name,i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;choice.append(o);});
    choice.value=values.pad_variants?.[selectedDrum]||'0';
    choice.onchange=()=>{const v=Number(choice.value);api?.setParam(paramKey('padvariant_'+selectedDrum),String(v));
      if(recordLocks)api?.setParam(paramKey(values.seq_running?'padvariantrecord_'+selectedDrum:'padvariantlock_'+selectedStep+'_'+selectedDrum),String(v));};
    variant.append(choice);drumControls.append(variant);
    for(let field=1;field<8;field++){
      const card=document.createElement('label');card.className='drum-control';card.textContent=padLabels[field];
      const out=document.createElement('output');out.textContent=Math.round(voiceSettings[selectedDrum][field]*100)+'%';
      const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.01;input.value=voiceSettings[selectedDrum][field];
      input.oninput=()=>{editPad(field,Number(input.value));out.textContent=Math.round(Number(input.value)*100)+'%';};card.append(out,input);drumControls.append(card);
    }
    ['FOLD DRIVE','FOLD SYMMETRY','FOLD MIX','FOLD VELOCITY'].forEach((label,j)=>{
      const card=document.createElement('label');card.className='drum-control';card.textContent=label;
      const read=()=>parseInt(String(values.fold_data||'4d800080').slice(j*2,j*2+2),16)/255;
      const out=document.createElement('output');out.textContent=Math.round(read()*100)+'%';
      const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.01;input.value=read();
      input.oninput=()=>{const v=Number(input.value),key='foldfield_'+selectedDrum+'_'+j;
        api?.setParam(paramKey(key),String(v));
        if(heldBrowserStep>=0)api?.setParam(paramKey('foldlock_'+heldBrowserStep+'_'+selectedDrum+'_'+j),String(v));
        else if(recordLocks)api?.setParam(paramKey(values.seq_running?'foldrecord_'+selectedDrum+'_'+j:'foldlock_'+selectedStep+'_'+selectedDrum+'_'+j),String(v));
        out.textContent=Math.round(v*100)+'%';};
      card.append(out,input);drumControls.append(card);
    });
    [['drum_level','KIT LEVEL'],['drum_tune','KIT TUNE'],['drum_body','BODY'],['drum_air','AIR'],['drum_decay','DECAY'],['drum_snap','SNAP'],['drum_noise','NOISE']].forEach(([key,label])=>{
      const card=document.createElement('label');card.className='drum-control';card.append(document.createTextNode(label));
      const out=document.createElement('output');out.textContent=Math.round(Number(values[key])*100)+'%';
      const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.01;input.value=String(values[key]);
      input.oninput=()=>{send(key,Number(input.value));out.textContent=Math.round(Number(input.value)*100)+'%';};card.append(out,input);drumControls.append(card);
    });
  }
  function currentInsertPreset(){
    const rows=String(values.insert_configs||'').split('|');
    const start=(Number(values.track_select)||0)*4;
    return rows.slice(start,start+4).length===4?rows.slice(start,start+4):null;
  }
  function restoreInsertPreset(rows){
    if(!Array.isArray(rows)||rows.length!==4)return;
    const track=Number(values.track_select)||0;
    rows.forEach((row,i)=>{
      const fields=String(row).split(',').map(Number);
      if(fields.length===6&&fields.every(Number.isFinite)&&fields[0]>=0&&fields[0]<=7)
        rackSend('insert_'+track+'_'+i,fields.join(','));
    });
  }
  function mountPresets(){
    const p=window.aftertimePresets;if(!p)return;
    const voiceSelect=document.getElementById('synth-preset'),voiceStatus=document.getElementById('preset-status');
    const kitRow=document.createElement('div');kitRow.id='kit-row';kitRow.className='preset-row';kitRow.hidden=true;
    const voiceRow=voiceSelect.closest('.preset-row'),rackPanel=document.querySelector('.rack-controls');
    rackPanel.append(voiceRow,kitRow);
    const bus=document.createElement('section');bus.id='drum-bus-panel';bus.className='preset-row';bus.hidden=true;
    const heading=document.createElement('strong');heading.textContent='DRUM BUS';bus.append(heading);
    ['LOW EQ','HIGH EQ','SATURATION','COMPRESSION','OUTPUT'].forEach((name,i)=>{
      const wrap=document.createElement('label');wrap.textContent=name;wrap.dataset.param='drum_fx_'+i;
      const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.01;
      input.dataset.drumFx=String(i);input.value=String(values['drum_fx_'+i]);
      input.oninput=()=>{values['drum_fx_'+i]=Number(input.value);api?.setParam(paramKey('drum_fx_'+i),input.value);};
      wrap.append(input);bus.append(wrap);
    });rackPanel.append(bus);

    const kitLabel=document.createElement('label');kitLabel.textContent='DRUM KIT / 88 PADS ';const kitSelect=document.createElement('select');kitLabel.append(kitSelect);kitRow.append(kitLabel);
    const kitStatus=document.createElement('span');kitStatus.textContent='Choose a kit to replace the rack. Edit individual voices in Sound Browser.';
    function buttonIn(parent,label,action){const b=document.createElement('button');b.className='button secondary';b.textContent=label;b.addEventListener('click',action);parent.append(b);return b;}
    function button(label,action){return buttonIn(kitRow,label,action);}
    function options(el,items){
      el.replaceChildren();const first=document.createElement('option');first.value='';first.textContent='SELECT PRESET';el.append(first);
      const groups=new Map();items.forEach((item,i)=>{
        const parts=item[0].split(' / '),name=parts.length>1?parts.shift():'Originals';
        if(!groups.has(name)){const g=document.createElement('optgroup');g.label=name;groups.set(name,g);el.append(g);}
        const o=document.createElement('option');o.value=String(i);o.textContent=item[0];groups.get(name).append(o);
      });
    }
    let voices=[],kits=[];
    window.aftertimePresetSelection=(voice,kit)=>{
      voiceSelect.value=voice>=0?String(voice):'';
      kitSelect.value=kit>=0?String(kit):'';
    };
    function refresh(){voices=[...p.voices,...p.read('aftertime-user-voices')];kits=[...p.kits,...p.read('aftertime-user-kits')];options(voiceSelect,voices);options(kitSelect,kits);}
    // Generated patches retain their seed so the Move DSP can reproduce the
    // spectral, insert and modulation settings without a lossy UI snapshot.
    window.aftertimeSaveGenerated=(seed,kind)=>{
      const index=seed%(kind?p.kits.length:p.voices.length);
      const source=(kind?p.kits:p.voices)[index],sourceName=source[0];
      const kitFamilies=['Electronic','Metal','Bass','Electronic','Claps','Industrial','Organic','Electronic','Toms','Metal','Organic','Glitch'];
      let family=sourceName.includes(' / ')?sourceName.split(' / ')[0]:
        kind?(index<12?kitFamilies[index]:sourceName):
        p.voiceCategory(index);
      family=family|| (kind?'Drums':'Synth');
      const adjectives=['Silt','Violet','Copper','Lunar','Ferro','Velvet','Polar','Amber','Static','Echo','Obsidian','Solar','Quartz','Tidal','Ivory','Magnetic','Cinder','Aerial','Opal','Indigo','Clockwork','Ghost','Moss','Saffron'];
      const nouns=['Relay','Halo','Chamber','Circuit','Drift','Bloom','Signal','Prism','Vector','Pulse','Field','Arc','Archive','Current','Cabinet','Orbit','Garden','Engine','Memory','Lattice','Lantern','Weather','Choir','Transit'];
      const name=family+' / '+adjectives[seed%adjectives.length]+' '+nouns[Math.floor(seed/12)%nouns.length]+' '+seed.toString(36).toUpperCase();
      const storage=kind?'aftertime-user-kits':'aftertime-user-voices';
      try{
        const saved=p.read(storage);
        if(!saved.some(item=>item[1]?.generated_seed===seed))p.save(storage,[name,{generated_seed:seed}]);
        refresh();const items=kind?kits:voices,at=items.findIndex(item=>item[1]?.generated_seed===seed);
        (kind?kitSelect:voiceSelect).value=String(at);
        (kind?kitStatus:voiceStatus).textContent='SAVED '+(items[at]?.[0]||name);
      }catch(_){(kind?kitStatus:voiceStatus).textContent='GENERATED / BROWSER STORAGE UNAVAILABLE';}
    };
    function applyKit(kit){
      if(!kit)return;
      if(kit[1]?.generated_seed){
        rackSend('generate_sound',kit[1].generated_seed);kitStatus.textContent=kit[0];return;
      }
      const factoryIndex=p.kits.indexOf(kit);
      if(factoryIndex>=0){rackSend('kit_preset',factoryIndex);kitStatus.textContent='Kit loaded · '+kit[0];return;}
      p.kitKeys.forEach((key,i)=>send(key,kit[1][i]));
      if(Number.isInteger(kit[5]))rackSend('drum_engine',kit[5]);
      if(Array.isArray(kit[6]))kit[6].slice(0,5).forEach((v,i)=>rackSend('drum_fx_'+i,v));
      if(kit[3]&&kit[3].length===1408){
        for(let i=0;i<88;i++)for(let j=0;j<8;j++)api?.setParam(paramKey('padfield_'+i+'_'+j),String(parseInt(kit[3].slice(i*16+j*2,i*16+j*2+2),16)/255));
      }else{
        api?.setParam(paramKey('padgenerate'),String(1+Math.floor(Math.random()*65535)));
        kit[2].forEach((row,i)=>row.forEach((v,j)=>api?.setParam(paramKey('padfield_'+i+'_'+j),String(j===0?(i*4+v)/15:v))));
      }
      restoreInsertPreset(kit[8]);
      if(typeof kit[7]==='string'&&/^[0-9a-f]{704}$/i.test(kit[7]))rackSend('foldbank',kit[7]);
      if(typeof kit[4]==='string'&&/^[0-3]{88}$/.test(kit[4]))
        for(let i=0;i<88;i++)api?.setParam(paramKey('padvariant_'+i),kit[4][i]);
      kitStatus.textContent=kit[0];renderDrumControls();
    }
    function applyVoice(){const v=voices[Number(voiceSelect.value)];if(voiceSelect.value===''||!v)return;
      if(v[1]?.generated_seed){rackSend('generate_sound',v[1].generated_seed);voiceStatus.textContent=v[0];return;}
      const factoryIndex=p.voices.indexOf(v);
      if(factoryIndex>=0){rackSend('synth_preset',factoryIndex);voiceStatus.textContent=v[0];return;}
      const defaults={spectral_mix:0,spectral_x:.5,spectral_y:.5,spectral_motion:0,spectral_rate:.25,waveform:0,level:.72,attack:.02,decay:.48,sustain:.78,release:.35,cutoff:.78,resonance:.12,vibrato:.15,fifth:.22,sub:.08,drive:.12,fm_depth:0,fm_ratio:.34,pulse_width:.5,noise:0,osc2_shape:0,osc2_interval:.25,osc2_mix:0,osc2_width:.5,filter_env:0,filter_decay:.35,velocity:1,spread:1,table_mix:0,table_x:.35,table_y:.5,orbit_depth:0,orbit_rate:.3,orbit_shape:0};for(const [key,value] of Object.entries({...defaults,...v[1]}))if(key!=='spectral_data'&&key!=='insert_preset')send(key,value);if(v[1].spectral_data)spectralEditor?.apply(v[1].spectral_data);restoreInsertPreset(v[1].insert_preset);voiceStatus.textContent=v[0];renderControls();}

    function addUndo(parent){
      const undo=document.createElement('button');undo.type='button';undo.className='button secondary';undo.textContent='UNDO SWAP';
      undo.onclick=()=>rackSend('sequence_undo',1);
      parent.append(undo);
    }
    const browser=document.createElement('section');browser.className='preset-browser-panel';browser.hidden=true;
    const browserHeader=document.createElement('header');browserHeader.className='preset-browser-header';
    const browserTitle=document.createElement('strong'),browserSummary=document.createElement('span'),filter=document.createElement('input'),list=document.createElement('div');
    filter.type='search';filter.placeholder='Filter presets';filter.setAttribute('aria-label','Filter presets');
    list.className='preset-browser-list';list.setAttribute('role','listbox');list.setAttribute('aria-label','Presets');
    browserSummary.className='preset-browser-summary';
    const audition=document.createElement('button'),fold=document.createElement('button'),close=document.createElement('button');
    audition.textContent='HOLD TO AUDITION';fold.type='button';fold.className='button secondary preset-browser-fold';
    fold.textContent='FOLD';fold.setAttribute('aria-expanded','true');fold.setAttribute('aria-label','Fold preset browser');
    close.className='button secondary';close.textContent='DONE';close.setAttribute('aria-label','Close preset browser');
    browserHeader.append(browserTitle,browserSummary,fold,close);
    browser.append(browserHeader,filter,list,audition);rackPanel.append(browser);
    let browserKind=0,browserIndex=0,previewing=false;
    function browserList(){
      const items=browserKind?kits:voices,q=filter.value.trim().toLowerCase();list.replaceChildren();
      const groups=new Map();
      items.forEach(([name],i)=>{if(q&&!name.toLowerCase().includes(q))return;
        const group=browserKind?(name.includes(' / ')?name.split(' / ')[0]:'Kits'):(window.aftertimePresets.voiceCategory(i));
        if(!groups.has(group))groups.set(group,[]);groups.get(group).push([name,i]);
      });
      groups.forEach((entries,group)=>{
        const heading=document.createElement('strong');heading.textContent=group.toUpperCase();list.append(heading);
        entries.forEach(([name,i])=>{
        const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.index=String(i);
        b.setAttribute('role','option');b.onclick=()=>loadBrowser(i);list.append(b);
        });
      });markBrowser();
    }
    function markBrowser(){
      audition.disabled=browserIndex>=(browserKind?p.kits:p.voices).length;
      audition.title=audition.disabled?'User presets can be auditioned after loading':'Hold to hear the selected factory preset';
      const selected=(browserKind?kits:voices)[browserIndex];
      browserSummary.textContent=selected?selected[0]:'Select a preset';
      for(const b of list.querySelectorAll('button')){const selected=Number(b.dataset.index)===browserIndex;
        b.setAttribute('aria-selected',String(selected));if(selected)b.scrollIntoView({block:'nearest'});}
    }
    function stopAudition(){if(previewing){previewing=false;rackSend('preview_stop',1);}}
    audition.onpointerdown=e=>{if(previewing||browserIndex>=(browserKind?p.kits:p.voices).length)return;
      audition.setPointerCapture(e.pointerId);previewing=true;rackSend('preview_key',[browserKind,browserIndex,browserKind?0:60,.8].join(','));};
    audition.onpointerup=audition.onpointercancel=audition.onlostpointercapture=stopAudition;
    audition.onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!previewing&&browserIndex<(browserKind?p.kits:p.voices).length){
      e.preventDefault();previewing=true;rackSend('preview_key',[browserKind,browserIndex,browserKind?0:60,.8].join(','));}};
    audition.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();stopAudition();}};audition.onblur=stopAudition;
    function loadBrowser(index){stopAudition();browserIndex=index;(browserKind?kitSelect:voiceSelect).value=String(browserIndex);
      rackSend('browse_begin',1);if(browserKind)applyKit(kits[browserIndex]);else applyVoice();
      if(browserFollow)rackSend('browser_close',1);window.aftertimeClosePresetBrowser?.();}
    window.aftertimeClosePresetBrowser=()=>{stopAudition();browser.hidden=true;browserFollow=false;};
    close.onclick=window.aftertimeClosePresetBrowser;
    fold.onclick=()=>{
      const collapsed=browser.classList.toggle('is-collapsed');
      fold.textContent=collapsed?'UNFOLD':'FOLD';fold.setAttribute('aria-expanded',String(!collapsed));
      fold.setAttribute('aria-label',collapsed?'Unfold preset browser':'Fold preset browser');
    };
    filter.oninput=browserList;
    window.aftertimeOpenPresetBrowser=(kind,index)=>{
      // External browser actions can request a preset from another section.
      // Reveal the owning page before scrolling, or its controls stay hidden.
      openStudioPage('synth');
      const changed=browser.hidden||browserKind!==kind;browserKind=kind;browserIndex=Math.max(0,index);
      if(changed){filter.value='';browser.hidden=false;browser.classList.remove('is-collapsed');fold.textContent='FOLD';fold.setAttribute('aria-expanded','true');
        browserTitle.textContent=kind?'DRUM KIT BROWSER':'SYNTH PRESET BROWSER';browserList();}
      else if(browser.classList.contains('is-collapsed')){browser.classList.remove('is-collapsed');fold.textContent='FOLD';fold.setAttribute('aria-expanded','true');}
      (kind?kitSelect:voiceSelect).value=String(browserIndex);markBrowser();
      if(!browser.classList.contains('is-collapsed'))browser.scrollIntoView({block:'nearest'});
    };
    function openBrowser(kind){openStudioPage('synth');browserFollow=false;
      const select=kind?kitSelect:voiceSelect;window.aftertimeOpenPresetBrowser(kind,Number(select.value)||0);}
    for(const [parent,kind] of [[voiceRow,0],[kitRow,1]]){
      const b=document.createElement('button');b.type='button';b.className='button secondary';b.textContent='BROWSE';b.onclick=()=>openBrowser(kind);parent.append(b);
    }
    voiceSelect.onchange=()=>{if(voiceSelect.value!==''){rackSend('browse_begin',1);applyVoice();}};
    kitSelect.onchange=()=>{if(kitSelect.value!==''){rackSend('browse_begin',1);applyKit(kits[Number(kitSelect.value)]);}};
    buttonIn(voiceRow,'VARY PATCH',()=>{
      rackSend('vary_sound',String(Math.floor(Math.random()*4294967295)));
      voiceStatus.textContent='Patch varied · notes and sequence kept';
    });
    addUndo(voiceRow);addUndo(kitRow);
    window.aftertimeSaveCurrentVoice=(suggested='')=>{
      const name=String(suggested||window.prompt('Voice preset name')||'').trim();if(!name)return false;
      const data={};for(const key of p.voiceKeys)data[key]=key==='waveform'?values.waveform_id:Number(values[key])||0;
      if(spectralEditor)data.spectral_data=spectralEditor.snapshot();data.insert_preset=currentInsertPreset();
      try{p.save('aftertime-user-voices',[name,data]);refresh();voiceSelect.value=String(voices.length-1);voiceStatus.textContent='SAVED '+name;return true;}
      catch(_){voiceStatus.textContent='STORAGE UNAVAILABLE';return false;}
    };
    document.getElementById('save-synth-preset').addEventListener('click',()=>window.aftertimeSaveCurrentVoice());

    button('RANDOMIZE KIT',()=>applyKit(p.randomKit()));
    button('VARY ALL KIT VOICES',()=>{rackSend('vary_kit',1);kitStatus.textContent='All drum voices varied · patterns kept';renderDrumControls();});
    button('VARY SELECTED PAD',()=>{rackSend('vary_sound',`${selectedDrum},${Math.floor(Math.random()*4294967295)}`);kitStatus.textContent='Pad '+(selectedDrum+1)+' varied · pattern kept';renderDrumControls();});
    button('SAVE USER KIT',()=>{const name=window.prompt('Kit name');if(!name)return;try{p.save('aftertime-user-kits',[name,p.kitKeys.map(k=>values[k]),voiceSettings.slice(0,4).map(row=>row.slice(0,4)),padBank,values.pad_variants,Number(values.drum_engine),Array.from({length:5},(_,i)=>Number(values['drum_fx_'+i])),values.fold_bank,currentInsertPreset()]);refresh();kitStatus.textContent='SAVED '+name;}catch(_){kitStatus.textContent='STORAGE UNAVAILABLE';}});
    kitRow.append(kitStatus);refresh();renderRack();
  }
  function buildKeyboard(target,base=48){
    target.replaceChildren();
    for(let i=0;i<32;i++){
      const noteNum=keyboardNote(i),b=document.createElement('button');let sounding=false;
      if(noteNum<0||noteNum>127){b.disabled=true;b.textContent='';target.append(b);continue;}
      b.textContent=noteName(noteNum);b.classList.toggle('root',noteNum%12===keyRoot);
      b.dataset.note=String(noteNum);
      b.classList.toggle('black',[1,3,6,8,10].includes(((noteNum-keyRoot)%12+12)%12));
      b.title=`${noteName(noteNum)} · MIDI ${noteNum} · ${KEY_MODES[keyboardLayout]} keyboard`;
      function down(){
        if(sounding)return;sounding=true;b.classList.add('sounding');
        api?.setParam(paramKey('play_velocity'),'0.8');api?.setParam(paramKey('play_note'),String(noteNum));
        if(target===seqKeyboard||target===keyboard){
          if(heldBrowserStep>=0){
            const current=stepNotes[heldBrowserStep]||[],next=current.includes(noteNum)?current.filter(n=>n!==noteNum):[...current,noteNum].slice(0,8);
            stepNotes[heldBrowserStep]=next;stepOn[heldBrowserStep]=next.length>0;
            api?.setParam(paramKey(`seq_count_${heldBrowserStep}`),String(next.length));
            for(let slot=0;slot<8;slot++)api?.setParam(paramKey(`seq_notes_${heldBrowserStep}_${slot}`),String(next[slot]??0));
            api?.setParam(paramKey(`seq_on_${heldBrowserStep}`),next.length?'1':'0');heldBrowserStepEdited=true;
          }else if(pendingNotes.includes(noteNum))pendingNotes=pendingNotes.filter(n=>n!==noteNum);
          else if(pendingNotes.length<8)pendingNotes.push(noteNum);
          if(target===keyboard&&recordLocks&&values.seq_running)api?.setParam(paramKey('live_note'),String(noteNum));
          renderSteps();
        }else{
          heldKeyboardNotes.add(noteNum);
          if(recordLocks&&values.seq_running)api?.setParam(paramKey('live_note'),String(noteNum));
        }
      }
      function up(){
        if(!sounding)return;sounding=false;b.classList.remove('sounding');
        api?.setParam(paramKey('play_release'),String(noteNum));heldKeyboardNotes.delete(noteNum);
      }
      b.addEventListener('pointerdown',event=>{event.preventDefault();down();});
      b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);
      target.append(b);
    }
  }
  function drawScope(){const w=scopeCanvas.width,h=scopeCanvas.height;scopeCtx.fillStyle='#090e10';scopeCtx.fillRect(0,0,w,h);scopeData.forEach((trace,v)=>{scopeCtx.beginPath();trace.forEach((sample,i)=>{const x=i/(trace.length-1)*w,y=h/2-sample*h*.38;if(!i)scopeCtx.moveTo(x,y);else scopeCtx.lineTo(x,y);});scopeCtx.strokeStyle=`hsl(${178+v*38} 75% 65%)`;scopeCtx.lineWidth=2;scopeCtx.stroke();});requestAnimationFrame(drawScope);}

  const baseValues=values;
  let lastVideoModSent=0;
  function drawField() {
    window.aftertimeFlight?.tick(performance.now());
    const videoBase=Object.create(baseValues);
    window.aftertimeMorph?.applyVisual(videoBase);
    window.aftertimeFileDeck?.setMaster(baseValues);
    const fileSignal=window.aftertimeFileDeck?.sample();
    const locationSignal=window.aftertimeLocationAudio?.sample();
    if(fileSignal&&fileSignal.energy>0){
      videoBase.band_low=fileSignal.low;videoBase.band_mid=fileSignal.mid;videoBase.band_high=fileSignal.high;
      videoBase.fx_energy=Math.max(Number(baseValues.fx_energy)||0,fileSignal.energy);
    }
    if(locationSignal?.energy>0){
      videoBase.band_low=locationSignal.low;videoBase.band_mid=locationSignal.mid;videoBase.band_high=locationSignal.high;
      videoBase.fx_energy=Math.max(Number(videoBase.fx_energy)||0,locationSignal.energy);
    }
    const videoKeys=['intensity','warp','blend','trail','motion','echo','hue','brightness','vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'];
    if(Number(baseValues.seq_running)){
      const locks=String(baseValues.video_locks||'').split(',').map(Number);
      if(locks.length===16)videoKeys.forEach((key,i)=>{if(locks[i]>=0)videoBase[key]=locks[i];});
    }
    const status=document.getElementById('canvas-state');
    if(status&&Number(baseValues.seq_running)){
      const locks=String(baseValues.video_locks||'').split(',').map(Number);
      const live=videoKeys.flatMap((key,i)=>locks[i]>=0?[key.toUpperCase()+' '+Math.round(locks[i]*100)+'%']:[]);
      const label='VIDEO STEP '+String((Number(baseValues.seq_step)||0)+1).padStart(2,'0');
      const text=label+(live.length?' / '+live.join(' · '):' / BASE');
      if(status.textContent!==text)status.textContent=text;
    }
    const clipValues=window.aftertimeVisualClips?.tick(videoBase)||videoBase;
    const automated=window.aftertimeVisualAutomation?.tick(clipValues)||clipValues;
    window.aftertimeEvolution?.tick(canvas);
    window.aftertimeAudioMotion?.tick(automated);
    const modulated=window.aftertimeVideoMod?.tick(automated)||automated;
    const reacted=window.aftertimeAudioMotion?.renderValues(modulated)||modulated;
    const values=window.aftertimeEvolution?.renderValues(reacted)||reacted;
    const spectralLink=window.aftertimeSpectralVisuals?.link(values.spectrum_data)||{};
    const paintLink=window.aftertimePaintbrush?.influence()||{};
    const visualLink={level:spectralLink.level||0,brushScale:(spectralLink.brushScale||0),
      hueShift:(spectralLink.hueShift||0)+(paintLink.hue||0),
      motion:(spectralLink.motion||0)+(paintLink.motion||0),density:(spectralLink.density||0)+(paintLink.density||0),
      orbit:(spectralLink.orbit||0)+(paintLink.orbit||0),spectrumGain:Math.max(.35,(spectralLink.spectrumGain||1)*(1+(paintLink.spectrum||0))),
      energy:(spectralLink.energy||0)+(paintLink.energy||0)};
    if(api&&window.aftertimeMasterMod?.needsVideo()&&performance.now()-lastVideoModSent>=50){
      const signals=window.aftertimeVideoMod?.signals();if(signals){api.setParam(paramKey('master_video_mod'),signals.map(v=>v.toFixed(4)).join(','));lastVideoModSent=performance.now();}
    }
    const w = canvas.width, h = canvas.height;
    const offset=target=>window.aftertimeModulation?.offset(values,target)||0;
    const bounded=x=>Math.max(0,Math.min(1,x));
    const textInfluence=window.aftertimeText?.influence()||0;
    const hueControl=bounded(Number(values.hue)+offset(6)+visualLink.hueShift/360+(textInfluence?Math.sin(textInfluence*Math.PI*2)*.22:0));
    const intensity = bounded(Number(values.intensity)+offset(10)+visualLink.density*.18);
    const decay = Math.max(0, Math.min(1, Number(values.decay)));
    const warp = bounded(Number(values.warp)+offset(7));
    const blend = Number(values.blend);
    const trail=Number(values.trail), motionControl=bounded(Number(values.motion)+offset(8)+visualLink.motion), echoAmount=bounded(Number(values.echo)+offset(11));
    if(quickWorld&&quickWorld.value!==environment.id)quickWorld.value=environment.id;
    if(worldCut){ctx.clearRect(0,0,w,h);worldCut=false;}
    ctx.fillStyle = `rgba(7, 10, 12, ${Math.max(0.025, 0.48 - trail * 0.43)})`;
    ctx.fillRect(0, 0, w, h);
    const rawFieldSource=window.aftertimePlaylist?.source(w,h,{...environment,frame,motion:motionControl,hue:(hueControl-0.5)*100})||(showMedia?image:null);
    const fieldSource=rawFieldSource?(window.aftertimeMediaTransform?.render(rawFieldSource,w,h)||rawFieldSource):null;
    if(!window.aftertimePlaylist?.state.enabled||!window.aftertimePlaylist?.state.items.length){
      if(window.aftertimeEnvironments) window.aftertimeEnvironments.draw(ctx,w,h,{...environment,frame,motion:motionControl,hue:(hueControl-0.5)*100});
    }
    window.aftertimeFlight?.draw(ctx,w,h,frame);
    window.aftertimePresence?.draw(ctx,w,h,{frame,hue:178+(hueControl-.5)*180,energy:pulse});
    const sourceWidth=fieldSource&&(fieldSource.videoWidth||fieldSource.naturalWidth||fieldSource.width),sourceHeight=fieldSource&&(fieldSource.videoHeight||fieldSource.naturalHeight||fieldSource.height);
    if (fieldSource&&sourceWidth&&sourceHeight) {
      const scale = Math.max(w / sourceWidth, h / sourceHeight);
      const iw = sourceWidth * scale, ih = sourceHeight * scale;
      const ox = (w - iw) / 2, oy = (h - ih) / 2;
      const motion = 8 + warp * 44 + motionControl*40;
      const slices = 30;
      ctx.save();
      ctx.filter = `saturate(${0.8 + warp * 1.6}) contrast(${1 + warp * 0.22}) hue-rotate(${(hueControl-.5)*120+Math.sin(frame * 0.006) * warp * 24}deg)`;
      ctx.globalAlpha = 0.16 + blend * 0.82;
      for (let slice = 0; slice < slices; slice += 1) {
        const sy = sourceHeight * slice / slices;
        const sh = Math.min(sourceHeight-sy,sourceHeight / slices + 1);
        const y = h * slice / slices;
        const wave = Math.sin(frame * (0.006 + warp * 0.018 + motionControl*.03) + slice * (0.18 + warp * 0.055));
        const secondary = Math.sin(frame * 0.009 - slice * 0.31) * warp * 12;
        const x = ox + wave * motion + secondary;
        const stretch = 1 + Math.abs(wave) * warp * 0.12;
        ctx.drawImage(fieldSource, 0, sy, sourceWidth, sh, x, y, iw * stretch, h / slices + 2);
      }
      // Decay leaves offset image echoes so the uploaded image feels like a
      // memory in motion rather than a static background plate.
      if (echoAmount > 0.04) {
        ctx.globalAlpha = (0.06 + echoAmount * 0.25) * blend;
        for (let echoIndex = 1; echoIndex <= 1+Math.round(echoAmount*4); echoIndex += 1) {
          const drift = Math.sin(frame * 0.004 + echoIndex) * warp * 24 * echoIndex;
          ctx.drawImage(fieldSource, ox + drift, oy - echoIndex * (3 + echoAmount * 13), iw, ih);
        }
      }
      ctx.restore();
    }
    window.aftertimeVideo?.draw(ctx,w,h,{parameters:values,scene:values.scene,waveform:values.waveform_id,width:bounded(Number(values.pulse_width)+offset(3)),scope:scopeData,frame,motion:motionControl,hue:178+(hueControl-.5)*180,energy:values.fx_energy});
    window.aftertimeTextures?.draw(ctx,w,h,{frame,hue:178+(hueControl-.5)*180,energy:Math.max(pulse,Number(values.fx_energy)||0)});
    const cx = w * (0.5 + Math.sin(frame * (0.002+motionControl*.009) + warp) * (0.04+motionControl*0.12));
    const cy = h * (0.5 + Math.cos(frame * (0.001+motionControl*.006)) * (0.04+motionControl*0.13));
    const base = Math.min(w, h) * (0.10 + intensity * 0.12);
    const sceneHue = [178,198,32,148,220,265,345,290,48,115,8,190,170,240,25,320][Number(values.scene) % 16] || 178;
    const harmonyHue = [sceneHue, 194, 274, 38, 326][Number(values.midi_quality)] || sceneHue;
    const hue = (Number(values.midi_root) >= 0 ? (harmonyHue + (Number(values.midi_root) % 12) * 7) : sceneHue) + (hueControl-.5)*180;
    const velocityLight = 28 + Number(values.brightness)*36 + Number(values.midi_velocity)*14;
    for (let ring = 0; ring < 9; ring += 1) {
      const radius = base + ring * (8 + decay * 7) + ((frame * (0.15 + intensity * 0.35)) % (18 + decay * 24));
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * (1 + warp * 1.7), radius * (0.52 + blend * 0.3), warp * Math.sin(frame * 0.002), 0, Math.PI * 2);
      const fieldMix = image ? Math.max(0.12, 1 - blend * 0.76) : 1;
      ctx.strokeStyle = `hsla(${hue + ring * 2}, 70%, ${Math.max(25, velocityLight - ring * 2)}%, ${Math.max(0.04, (0.28 - ring * 0.025) * intensity * fieldMix)})`;
      ctx.lineWidth = 1 + (ring % 3 === 0 ? 1 : 0);
      ctx.stroke();
    }
    scopeData.forEach((trace, index) => {
      if (trace.length < 2) return;
      const spread = 0.5 + index * 0.19;
      const amp = base * (0.7 + warp * 1.4) * (0.4 + Number(values.midi_velocity) * 0.8);
      ctx.beginPath();
      trace.forEach((sample, point) => {
        const x = cx - base * 1.65 + point / (trace.length - 1) * base * 3.3;
        const breathing = Math.sin(frame * (0.012 + warp * 0.018) + index) * warp * 16;
        const y = cy + sample * amp * spread + breathing;
        if (point === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = `hsla(${(hue + index * 38) % 360}, 92%, ${velocityLight}%, ${0.38 + blend * 0.46})`;
      ctx.lineWidth = 1.5 + intensity * 1.7;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 4 + intensity * 13;
      ctx.stroke();
      ctx.shadowBlur = 0;
    });
    if (pulse > 0) {
      const r = (1 - pulse) * Math.max(w, h) * 0.55;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(230, 171, 102, ${pulse * 0.8})`; ctx.lineWidth = 2; ctx.stroke();
      pulse = Math.max(0, pulse - 0.012 - decay * 0.014);
    }
    window.aftertimeWebVideo?.draw(ctx,w,h);
    window.aftertimeSpectralVisuals?.draw(ctx,w,h,{frame,spectrum:values.spectrum_data,energy:values.fx_energy,link:visualLink});
    window.aftertimePalettes?.draw(ctx,w,h,{frame,energy:Math.max(pulse,Number(values.fx_energy)||0)+visualLink.energy});
    window.aftertimeSignals?.draw(ctx,w,h,{frame,energy:Math.max(pulse,Number(values.fx_energy)||0)+visualLink.energy,scope:values.waveform});
    window.aftertimeShapes?.draw(ctx,w,h,{frame,hue:178+(hueControl-.5)*180,energy:Math.max(pulse,Number(values.fx_energy)||0)+visualLink.energy+visualLink.density});
    window.aftertimeFilm?.draw(ctx,w,h,{frame,energy:Math.max(pulse,Number(values.fx_energy)||0)+visualLink.energy});
    window.aftertimeMirror?.draw(ctx,w,h,true);
    if(window.aftertimeFlight?.state.enabled){
      const flight=window.aftertimeFlight.state;
      window.aftertimeAquatic?.draw(ctx,w,h,frame,flight);
      window.aftertimeCreatures?.draw(ctx,w,h,frame,flight);
    }
    window.aftertimeGlobalFx?.draw(ctx,w,h,{values,frame,energy:Math.max(pulse,Number(values.fx_energy)||0)+visualLink.energy});
    window.aftertimeArtDirection?.draw(ctx,w,h,{frame,tempo:Number(values.tempo)||120,motion:motionControl,energy:Math.max(pulse,Number(values.fx_energy)||0)+visualLink.energy,low:Number(values.band_low)||0,mid:Number(values.band_mid)||0,high:Number(values.band_high)||0});
    window.aftertimePerformance?.draw(ctx,w,h,{frame,remote:values.perf_visual});
    window.aftertimeTouch?.draw(ctx,w,h,{frame,link:visualLink});
    window.aftertimePalettes?.grade(ctx,w,h);
    window.aftertimeProjection?.draw(ctx,w,h,{energy:Math.max(pulse,Number(values.fx_energy)||0)});
    window.aftertimeFinish?.draw(ctx,w,h);
    window.aftertimePostFx?.draw(ctx,w,h,{frame,energy:Math.max(pulse,Number(values.fx_energy)||0)});
    window.aftertimeTimeTravel?.draw(ctx,w,h);
    window.aftertimeMirror?.draw(ctx,w,h,false);
    window.aftertimeScopeVisual?.draw(ctx,w,h,{frame,waveform:values.waveform,voices:values.scope_voices});
    window.aftertimeText?.draw(ctx,w,h,frame,Math.max(pulse,Number(values.midi_velocity)||0,Number(values.fx_energy)||0));
    window.aftertimeVisualClips?.finish(ctx,w,h,values);
    window.aftertimeMorph?.finish(ctx,w,h);
    window.aftertimeEvolution?.finish(ctx,w,h);
    window.aftertimeTerrain?.credit(ctx,w,h);
    drawVisualTransition();
    if(apertureOpen<1){
      const now=performance.now();
      apertureOpen=Math.min(1,(now-bootStart)/(reducedMotion?350:3200));
      gateBoot.style.setProperty('--signal',String(Math.max(0,1-apertureOpen)));
      gateBoot.style.setProperty('--boot-copy',String(Math.max(0,Math.min(1,(.85-apertureOpen)/.24))));
      transmissionNoise(apertureOpen,now);
      if(!reducedMotion){window.aftertimeBoot?.draw(apertureOpen,now,noiseCanvas);}
      const phase=apertureOpen<.18?'FIELD / INITIALIZING':apertureOpen<.27?'CARRIER FAILURE':apertureOpen<.57?'THERMAL SIGNATURE / SCANNING':apertureOpen<.86?'SIGNATURE CORROSION':'PARTICLE FIELD / ACQUIRED';
      gateBoot.querySelector('b').textContent=phase;
      const radius=Math.min(w,h)*(0.015+apertureOpen*0.54);
      ctx.save();ctx.fillStyle=`rgba(3,6,7,${Math.max(0,0.92-apertureOpen*0.85)})`;ctx.fillRect(0,0,w,h);
      ctx.beginPath();ctx.ellipse(w/2,h/2,radius,radius*.62,0,0,Math.PI*2);ctx.strokeStyle=`rgba(91,207,200,${0.18+apertureOpen*.42})`;ctx.lineWidth=2+apertureOpen*3;ctx.shadowColor='#62d1ca';ctx.shadowBlur=18*apertureOpen;ctx.stroke();ctx.shadowBlur=0;
      for(let ring=1;ring<=3;ring++){ctx.beginPath();ctx.ellipse(w/2,h/2,radius*(1+ring*.12),radius*(.62+ring*.12),0,0,Math.PI*2);ctx.strokeStyle=`rgba(142,154,143,${.18/ring})`;ctx.lineWidth=1;ctx.stroke();}
      const sweep=(frame*7)%h;ctx.fillStyle='rgba(101,208,202,.16)';ctx.fillRect(0,sweep,w,3);ctx.restore();
      if(apertureOpen>=1&&!bootTimer){gateBoot.classList.add('opening');bootTimer=window.setTimeout(()=>{gateBoot.hidden=true;document.body.classList.remove('startup-title-in-field','oracle-startup-active');bootTimer=null;},reducedMotion?150:820);stateLabel.textContent='SIGNAL WINDOW / ACQUIRED';}
    }
    frame += 1;
    requestAnimationFrame(drawFieldSafe);
  }
  function drawFieldSafe(){
    try{drawField();}
    catch(error){
      if(!fieldRenderErrorLogged){
        fieldRenderErrorLogged=true;
        const message=String(error&&error.message||error||'UNKNOWN').replace(/\\s+/g,' ').slice(0,100);
        console.error('Aftertime Stargate frame failed:',error);
        if(stateLabel)stateLabel.textContent='FIELD ERROR / '+message;
      }
      // A failing visual layer must not trap the user behind the startup
      // takeover. Keep retrying the frame so layers can recover after state
      // changes, and release the overlay even when the normal fade did not run.
      if(gateBoot&&!gateBoot.hidden&&!bootTimer){
        gateBoot.classList.add('opening');
        bootTimer=window.setTimeout(()=>{gateBoot.hidden=true;document.body.classList.remove('startup-title-in-field','oracle-startup-active');bootTimer=null;},reducedMotion?150:820);
      }
      requestAnimationFrame(drawFieldSafe);
    }
  }

  document.getElementById('media-overlay').addEventListener('change',e=>{sceneRevision++;showMedia=e.target.checked;});
  function enableMedia(){showMedia=true;document.getElementById('media-overlay').checked=true;}
  function activateFolderMedia(file){
    if(!file)return;
    window.aftertimePlaylist?.manual();
    const isVideo=/\.(mp4|m4v|mov|webm|ogv)$/i.test(file.name)||String(file.type||'').startsWith('video/');
    const url=URL.createObjectURL(file);
    if(isVideo){
      const clip=document.getElementById('media-clip');
      if(mediaUrl){URL.revokeObjectURL(mediaUrl);mediaUrl=null;}
      clip.pause();clip.src=url;clip.loop=true;clip.muted=true;mediaUrl=url;localVideoFile=file;
      clip.onloadeddata=()=>{image=clip;enableMedia();stateLabel.textContent='FOLDER VIDEO / LIVE';note.textContent=file.name+' · local randomizer media';};
      clip.play().then(()=>{image=clip;enableMedia();stateLabel.textContent='FOLDER VIDEO / LIVE';note.textContent=file.name+' · local randomizer media';})
        .catch(()=>{stateLabel.textContent='VIDEO READY / PRESS PLAY';note.textContent=file.name+' · local video is ready';});
      return;
    }
    const nextImage=new Image();
    nextImage.onload=()=>{image=nextImage;enableMedia();stateLabel.textContent='FOLDER IMAGE / LIVE';note.textContent=file.name+' · local randomizer media';URL.revokeObjectURL(url);};
    nextImage.onerror=()=>{stateLabel.textContent='FOLDER IMAGE COULD NOT OPEN';URL.revokeObjectURL(url);};
    nextImage.src=url;
  }
  document.getElementById('image-file').addEventListener('change', event => {
    sceneRevision++;
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if(mediaUrl){URL.revokeObjectURL(mediaUrl);mediaUrl=null;}
    document.getElementById('media-clip').pause();
    const url = URL.createObjectURL(file);
    const nextImage = new Image();
    nextImage.onload = () => { image = nextImage; enableMedia(); stateLabel.textContent = 'IMAGE SOURCE / LIVE'; note.textContent = `${file.name} · stored in this browser session`; URL.revokeObjectURL(url); };
    nextImage.onerror = () => { stateLabel.textContent = 'IMAGE COULD NOT OPEN'; URL.revokeObjectURL(url); };
    nextImage.src = url;
  });
  document.getElementById('clip-file').addEventListener('change',async event=>{
    sceneRevision++;
    const file=event.target.files&&event.target.files[0];if(!file)return;
    localVideoFile=file;
    const clip=document.getElementById('media-clip');if(mediaUrl)URL.revokeObjectURL(mediaUrl);
    mediaUrl=URL.createObjectURL(file);clip.src=mediaUrl;
    try{await clip.play();image=clip;enableMedia();stateLabel.textContent='VIDEO SOURCE / LIVE';note.textContent=file.name+' / looping locally';}
    catch(_){note.textContent='This video format could not be played.';}
  });
  document.getElementById('clip-to-sampler').onclick=async()=>{
    if(!localVideoFile){note.textContent='Import a video first.';return;}
    try{await window.aftertimeLoadSampleFile?.(localVideoFile);}
    catch(e){note.textContent=e.message||'Could not decode video audio.';}
  };

  window.aftertimeVideoMod?.mount(captureMode?null:document.getElementById('video-mod-matrix'),canvas);
  window.aftertimeTouch?.mount(canvas);
  if(!captureMode){
    const mediaScenes=new Map();let mediaSceneId=0;
    const clipKeys=window.aftertimeVisualClips?.keys||[];
    const sceneAdapter={canvas,capture(){
      const vals={};for(const k of clipKeys){if(k.startsWith('layer_'))continue;if(Number.isFinite(Number(values[k])))vals[k]=Number(values[k]);}
      const layers=window.aftertimeVideo?.snapshot()||[];
      for(let i=0;i<layers.length;i++)for(const [k,[lo,hi]] of Object.entries(window.aftertimeVideoLayerParameters||{}))
        vals['layer_'+(i+1)+'_'+k]=Math.max(0,Math.min(1,(Number(layers[i][k])-lo)/(hi-lo)));
      const id='scene-media-'+(++mediaSceneId);
      const list=window.aftertimePlaylist?.state,entry=list?.enabled?list.items[list.index]:null;
      if(entry?.el)mediaScenes.set(id,entry.el);else if(showMedia&&image)mediaScenes.set(id,image);
      return {values:vals,anomalies:window.aftertimeAnomalies?.snapshot(),projection:window.aftertimeProjection?.snapshot(),world:window.aftertimeWorld?.snapshot(),palette:window.aftertimePalettes?.snapshot(),layers,
        environment:entry?.type==='env'?entry.id:environment.id,seed:environment.seed,media:mediaScenes.has(id)?id:null};
    },restore(scene){
      manualEnvironment();
      if(scene.environment&&Array.from(envSelect.options).some(o=>o.value===scene.environment))environment.id=scene.environment;
      environment.seed=scene.seed;envSelect.value=environment.id;envSeed.value=String(environment.seed);
      if(quickWorld)quickWorld.value=environment.id;
      window.aftertimeAnomalies?.restore(scene.anomalies);window.aftertimeWorld?.restore(scene.world);window.aftertimePalettes?.restore(scene.palette);window.aftertimeVideo?.restore(scene.layers);
      window.aftertimeProjection?.restore(scene.projection);
      image=scene.media?mediaScenes.get(scene.media)||null:null;if(image)enableMedia();
    }};
    window.aftertimeVisualClips?.mount(document.getElementById('visual-clips'),sceneAdapter);
    window.aftertimeArtDirection?.mount(document.getElementById('art-direction'));
    window.aftertimeMorph?.mountVisual(document.getElementById('visual-morph'),sceneAdapter);
    window.aftertimeMorph?.mountAudio(document.getElementById('audio-morph'),{
      send:(key,v)=>api?.setParam(paramKey(key),String(v)),
      mode:()=>Number(values.track_mode)||0, track:()=>Number(values.track_select)||0,
      status:()=>String(values.morph_status||''),weights:()=>String(values.morph_weights||''),presets:window.aftertimePresets
    });
    window.aftertimeVisualAutomation?.mount(document.getElementById('visual-automation'));
    window.aftertimeVisualAutomation?.attach(canvas);
    window.aftertimePostFx?.mount(document.getElementById('post-fx'));
  }
  let fieldPointer=null;
  const driveFieldControl=event=>{
    const hover=event.pointerType==='pen'&&document.getElementById('pen-hover').checked&&event.buttons===0;
    if(fieldPointer!==event.pointerId&&!hover)return;
    const rect=canvas.getBoundingClientRect();
    const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
    const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
    const mode=document.getElementById('xy-map').value;
    const routes={visual:[],spectral:[['spectral_x',x],['spectral_y',1-y]],synth:[['cutoff',x],['fifth',1-y]],drums:[['drum_tune',x],['drum_air',1-y]],
      field:[['warp',x],['intensity',1-y]],fx:[['vfx_amount',x],['vfx_scale',1-y]],
      feedback:[['vfx_rate',x],['vfx_feedback',1-y]],color:[['hue',x],['brightness',1-y]],
      motion:[['motion',x],['trail',1-y]],orbit:[['orbit_rate',x],['orbit_depth',1-y]]};
    const pairs=routes[mode]||[];
    if(mode!=='visual'&&event.pointerType==='pen'&&document.getElementById('pen-pressure').checked&&event.pressure>0){
      const key=mode==='synth'?'resonance':mode==='drums'?'drum_air':'intensity';
      const index=pairs.findIndex(p=>p[0]===key);if(index>=0)pairs[index]=[key,event.pressure];else pairs.push([key,event.pressure]);
    }
    for(const [key,value] of pairs){values[key]=value;api?.setParam(paramKey(key),String(value));
    if(Number(values.record_armed)&&Number(values.seq_running)&&['intensity','warp','blend','trail','motion','echo','hue','brightness','vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'].includes(key))
      api?.setParam(paramKey('video_record_'+key),String(value));
    recordValue(key,value);window.aftertimeVisualAutomation?.recordParam(key,value);window.aftertimeVisualClips?.recordParam(key,value);}
    if(mode==='drums')renderDrumControls();else renderControls();
  };
  canvas.addEventListener('pointerdown',event=>{if(captureMode&&window.opener)return;if(fieldPointer!==null)return;fieldPointer=event.pointerId;canvas.setPointerCapture(event.pointerId);driveFieldControl(event);});
  canvas.addEventListener('pointermove',driveFieldControl);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,event=>{if(event.pointerId===fieldPointer)fieldPointer=null;});

  const scrollToPanel=el=>{
    const panel=document.querySelector('.parameter-scroll');
    if(panel){panel.scrollTop=0;return;}
    el?.scrollIntoView({block:'start'});
  };
  let browserFollow=false,lastBrowserRequest=0,lastBrowserCursor=-1,lastBrowserKind=-1;
  function openStudioPage(page,section){
    if(page==='video'&&document.body.classList.contains('studio-shell')){
      document.body.dataset.studioPage='video';window.aftertimeStudioNav?.render?.('video','visualizer');window.aftertimeSetVisualHeading?.('video');
      document.querySelectorAll('.studio-page').forEach(p=>p.hidden=p.id!=='page-video');
      window.aftertimeSelectWorkspace?.('visual');document.querySelector('.studio-visual-pane')?.focus({preventScroll:true});return;
    }
    /* The audio navigation lives inside its pane. If Stargate currently has
       the full-width workspace, reveal the audio pane before selecting one of
       its sections so the section change cannot land behind the visual field. */
    if(document.body.classList.contains('studio-shell')&&document.querySelector('.studio-dual-workspace')?.dataset.workspaceMode==='visual')
      window.aftertimeSelectWorkspace?.('audio');
    browserFollow=false;
    document.body.dataset.studioPage=page;
    window.aftertimeStudioNav?.render?.(page,section);
    window.aftertimeSetVisualHeading?.(page);
    document.querySelectorAll('.studio-pages [data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
    document.querySelectorAll('.studio-page').forEach(p=>p.hidden=p.id!==`page-${page}`);
    scrollToPanel(document.getElementById('page-'+page));
  }
  const moveFocusMap=window.aftertimeMoveFocus;
  const moveNav=document.querySelector('.studio-pages');
  const moveFocusTools=document.createElement('div');moveFocusTools.className='move-focus-tools';
  const followMoveButton=document.createElement('button');followMoveButton.type='button';followMoveButton.className='move-focus-toggle';
  const showMoveButton=document.createElement('button');showMoveButton.type='button';showMoveButton.className='move-focus-show';showMoveButton.textContent='SHOW ON MOVE';
  let followMove=true,lastFocusedMoveTarget=null,lastObservedMovePage=-1,lastObservedMoveFocus=-1,lastObservedTrackMode=-1;
  try{followMove=localStorage.getItem('aftertime-follow-move')!=='off';}catch(_){}
  const paintMoveFocusTools=()=>{followMoveButton.textContent=`FOLLOW MOVE: ${followMove?'ON':'OFF'}`;followMoveButton.setAttribute('aria-pressed',String(followMove));};
  paintMoveFocusTools();moveFocusTools.append(followMoveButton,showMoveButton);moveNav?.append(moveFocusTools);
  followMoveButton.onclick=()=>{followMove=!followMove;try{localStorage.setItem('aftertime-follow-move',followMove?'on':'off');}catch(_){}paintMoveFocusTools();};
  function moveFocusTarget(target){
    if(!(target instanceof Element))return null;
    const performanceMacro=target.closest('[data-performance-macro]');
    if(performanceMacro){
      const kind=Number(performanceMacro.closest('[data-performance-kind]')?.dataset.performanceKind)||0;
      const page=kind?48:47,focus=Number(performanceMacro.dataset.performanceMacro)||0;
      return {key:`performance_macro_${focus}`,page,focus,visual:Boolean(kind)};
    }
    const owner=target.closest('[data-param]');let key=owner?.dataset.param||target.dataset.param||'';
    let pageHint=-1,focusHint=0;
    if(target.dataset.padFilter!==undefined){const i=Number(target.dataset.padFilter);key=['pad_filter_cut','pad_filter_res','pad_filter_mode'][i]||'pad_filter_cut';}
    if(target.dataset.padEnv!==undefined){pageHint=68;focusHint=Number(target.dataset.padEnv)||0;key='pad_env_'+(['enable','attack','decay','sustain','release','velocity','curve','amount'][focusHint]||'enable');}
    if(target.dataset.padLfo!==undefined){pageHint=69;focusHint=Number(target.dataset.padLfo)||0;key='pad_lfo_'+(['rate','depth','target','shape','sync','phase','fade','retrigger'][focusHint]||'rate');}
    if(target.dataset.drumFx!==undefined){pageHint=52;focusHint=Number(target.dataset.drumFx)||0;key=['pad_low','pad_high','pad_sat','pad_comp','bus_low','bus_high','bus_sat','bus_comp'][focusHint]||'pad_low';}
    const visual=Boolean(target.closest('#page-video,.studio-visual-pane'));
    if(!key&&visual)key='intensity';
    if(!key&&target.closest('.master-fx-panel'))key='master_filter_cut';
    if(!key)return null;
    const mapped=moveFocusMap?.pageForParameter(key,{visual,drum:Boolean(Number(values.track_mode))})||{page:visual?49:0,focus:0};
    return {key,page:pageHint>=0?pageHint:mapped.page,focus:pageHint>=0?focusHint:mapped.focus,visual};
  }
  function sendMoveFocus(target=lastFocusedMoveTarget){
    const request=target?.page!==undefined?target:moveFocusTarget(target);
    if(!request)return false;
    lastFocusedMoveTarget=request;
    api?.setParam(paramKey('ui_page'),String(request.page));
    api?.setParam(paramKey('ui_focus'),String(Math.max(0,Math.min(7,request.focus||0))));
    showMoveButton.textContent='SENT TO MOVE';window.setTimeout(()=>{showMoveButton.textContent='SHOW ON MOVE';},850);
    return true;
  }
  showMoveButton.onclick=()=>sendMoveFocus();
  function focusControlFromMove(page,focus,trackMode){
    if(page===47||page===48){
      const kind=page===48?1:0;
      if(kind)openStudioPage('video');
      else{
        openStudioPage('play');
        const masterPanel=document.querySelector('.master-fx-panel');if(masterPanel)masterPanel.open=true;
      }
      const control=document.querySelector(`[data-performance-kind="${kind}"] [data-performance-macro="${Math.max(0,Math.min(7,focus))}"]`);
      if(control){
        const owner=control.closest('label')||control;
        owner.scrollIntoView({block:'nearest',inline:'nearest'});control.focus({preventScroll:true});
        owner.classList.add('move-focus-highlight');window.setTimeout(()=>owner.classList.remove('move-focus-highlight'),1000);
      }
      return;
    }
    const remotePage=moveFocusMap?.remotePageForMove(page,trackMode)||'synth';
    if(remotePage!==document.body.dataset.studioPage)openStudioPage(remotePage);
    const key=moveFocusMap?.keysForPage(page,trackMode)?.[focus];
    if(!key)return;
    const owner=[...document.querySelectorAll('[data-param]')].find(el=>el.dataset.param===key);
    if(!owner)return;
    const control=owner.matches('input,select,textarea,button')?owner:owner.querySelector('input,select,textarea,button');
    owner.scrollIntoView({block:'nearest',inline:'nearest'});
    control?.focus({preventScroll:true});
    owner.classList.add('move-focus-highlight');window.setTimeout(()=>owner.classList.remove('move-focus-highlight'),1000);
  }
  document.addEventListener('pointerdown',event=>{
    const target=event.target.closest?.('input,select,textarea,[data-param]');if(!target)return;
    const request=moveFocusTarget(target);if(request){lastFocusedMoveTarget=request;if(followMove)sendMoveFocus(request);}
  },true);
  document.addEventListener('focusin',event=>{
    const request=moveFocusTarget(event.target);if(request){lastFocusedMoveTarget=request;if(followMove)sendMoveFocus(request);}
  },true);
  const sectionPopout=query.get('sectionPopout');
  if(sectionPopout&&document.getElementById('page-'+sectionPopout)){
    openStudioPage(sectionPopout);document.body.classList.add('section-popout-mode');
    const target=document.getElementById('page-'+sectionPopout),heading=document.createElement('header');
    heading.className='section-popout-heading';const title=document.createElement('strong');title.textContent=(target.querySelector('.studio-section-heading')?.childNodes[0]?.textContent||sectionPopout).replace('POP OUT ↗','').trim();
    const close=document.createElement('button');close.type='button';close.textContent='CLOSE WINDOW';close.onclick=()=>window.close();heading.append(title,close);target.prepend(heading);
    const fold=target.querySelector('.studio-section-fold');if(fold)fold.open=true;
  }
  document.body.dataset.studioPage=sectionPopout|| (document.body.classList.contains('visual-only')?'video':'synth');
  document.querySelectorAll('.studio-pages [data-page]').forEach(b=>b.onclick=()=>openStudioPage(b.dataset.page));
  if(Number(values.track_mode)&&['synth','midifx','morph'].includes(document.body.dataset.studioPage))openStudioPage('sequence','synth');
  else window.aftertimeStudioNav?.render?.(document.body.dataset.studioPage,'synth');
  function sendKey(key,value){values[key]=value;api?.setParam(paramKey(key),String(value));}
  window.aftertimeModuleBridge={values,send,sendKey,openPage:openStudioPage};
  const sessionGrid=document.querySelector('.session-track-grid'),sessionCards=[];
  if(sessionGrid){
    for(let track=0;track<4;track++){
      const card=document.createElement('article');card.className='session-track-card';
      const head=document.createElement('header'),name=document.createElement('strong'),type=document.createElement('small');
      name.textContent='TRACK '+(track+1);head.append(name,type);
      const launch=document.createElement('button');launch.type='button';launch.className='session-launch';launch.textContent='FOCUS + PLAY';
      launch.title='Select this track and start the shared transport; all unmuted tracks play';
      launch.onclick=()=>{sendKey('track_select',track);sendKey('seq_running',1);};
      const actions=document.createElement('div');actions.className='session-track-actions';
      const select=document.createElement('button');select.type='button';select.textContent='SELECT';select.onclick=()=>sendKey('track_select',track);
      const mute=document.createElement('button');mute.type='button';mute.textContent='MUTE';mute.onclick=()=>{
        const state=String(values.rack_mutes||'0000');const on=state[track]!=='1';
        const next=state.padEnd(4,'0').slice(0,track)+(on?'1':'0')+state.padEnd(4,'0').slice(track+1);
        values.rack_mutes=next;api?.setParam(paramKey('track_mute_'+track),on?'1':'0');renderSessionTracks();
      };
      const edit=document.createElement('button');edit.type='button';edit.textContent='EDIT';edit.onclick=()=>{sendKey('track_select',track);openStudioPage('sequence');};
      actions.append(select,mute,edit);card.append(head,launch,actions);sessionGrid.append(card);sessionCards.push({card,type,mute,track});
    }
  }
  function renderSessionTracks(){
    const types=String(values.rack_types||'SSDD'),mutes=String(values.rack_mutes||'0000'),focus=Number(values.track_select)||0;
    const playButton=document.querySelector('[data-session-play]'),running=Boolean(Number(values.seq_running));
    if(playButton){playButton.textContent=running?'STOP CURRENT SET':'PLAY CURRENT SET';playButton.classList.toggle('active',running);}
    for(const item of sessionCards){const isDrum=types[item.track]==='D';item.type.textContent=isDrum?'DRUM RACK':'SYNTH';item.mute.classList.toggle('active',mutes[item.track]==='1');item.card.classList.toggle('selected',item.track===focus);}
  }
  document.querySelector('[data-session-play]')?.addEventListener('click',()=>sendKey('seq_running',Number(values.seq_running)?0:1));
  renderSessionTracks();
  const inputTrack=document.querySelector('[data-audio-track]'),inputPad=document.querySelector('[data-audio-pad]');
  for(let t=0;t<4;t++){const option=document.createElement('option');option.value=String(t);inputTrack?.append(option);}
  for(let p=0;p<88;p++){const option=document.createElement('option');option.value=String(p);option.textContent='PAD '+String(p+1).padStart(2,'0');inputPad?.append(option);}
  if(inputTrack){const initialTypes=String(values.rack_types||'SSDD');inputTrack.value=String(Math.max(0,initialTypes.indexOf('D')));}
  if(inputPad)inputPad.value=String(selectedDrum);
  const destination=document.querySelector('[data-audio-destination]'),sampleTarget=document.querySelector('[data-audio-sampler]'),loopTarget=document.querySelector('[data-audio-looper]'),padWrap=document.querySelector('[data-audio-pad-wrap]'),audioStatus=document.querySelector('[data-audio-status]');
  destination?.addEventListener('change',()=>{const sampler=destination.value==='sampler';sampleTarget.hidden=!sampler;loopTarget.hidden=sampler;padWrap.hidden=!sampler;updateAudioInputTarget();});
  inputTrack?.addEventListener('change',()=>{sendKey('track_select',Number(inputTrack.value));updateAudioInputTarget();});
  inputPad?.addEventListener('change',()=>{selectedDrum=Number(inputPad.value)||0;sendKey('drum_focus',selectedDrum);});
  let audioSampleRecording=false,audioLoopRecording=false,audioLoopPlaying=false,audioMonitor=false;
  const sampleRecord=document.querySelector('[data-audio-sample-record]');
  const audioTrackHint=document.querySelector('[data-audio-track-hint]');
  function updateAudioInputTarget(){
    const types=String(values.rack_types||'SSDD');
    for(let i=0;i<4;i++)if(inputTrack?.options[i])inputTrack.options[i].textContent=`TRACK ${i+1} / ${types[i]==='D'?'DRUM':'SYNTH'}`;
    const sampler=destination?.value==='sampler';
    if(sampleRecord){sampleRecord.disabled=false;sampleRecord.title='Record to the selected pad. A sample turns the selected track into a sample rack.';}
    if(audioTrackHint)audioTrackHint.textContent=sampler?'The selected track becomes a sample rack when the recording is assigned.':'Looper is available on any track.';
  }
  updateAudioInputTarget();
  sampleRecord?.addEventListener('click',()=>{
    const track=Number(inputTrack?.value)||0,pad=Number(inputPad?.value)||0;
    if(audioSampleRecording){api?.setParam(paramKey('resample_stop'),'1');audioStatus.textContent='Capture stopped; assigning the recording to Pad '+(pad+1)+'.';sampleRecord.textContent='● RECORD TO PAD';sampleRecord.classList.remove('recording');audioSampleRecording=false;return;}
    sendKey('track_select',track);sendKey('drum_focus',pad);api?.setParam(paramKey('resample_start'),`${track},${pad},7`);
    audioStatus.textContent='Recording Move Audio In to Track '+(track+1)+' / Pad '+(pad+1)+' (up to 8 seconds).';sampleRecord.textContent='■ STOP AND ASSIGN';sampleRecord.classList.add('recording');audioSampleRecording=true;
  });
  document.querySelector('[data-audio-open-sampler]')?.addEventListener('click',()=>{openStudioPage('sampler');});
  document.querySelector('[data-audio-monitor]')?.addEventListener('click',event=>{
    const track=Number(inputTrack?.value)||0;audioMonitor=!audioMonitor;api?.setParam(paramKey('loop_mode_'+track),audioMonitor?'1':'0');
    event.currentTarget.classList.toggle('active',audioMonitor);event.currentTarget.textContent=audioMonitor?'STOP MONITOR':'MONITOR INPUT';
    audioStatus.textContent=audioMonitor?'Track '+(track+1)+' is monitoring live Move Audio In.':'Live input monitoring is off.';
  });
  document.querySelector('[data-audio-loop-record]')?.addEventListener('click',event=>{
    const track=Number(inputTrack?.value)||0;
    if(audioLoopRecording){api?.setParam(paramKey('loop_record_'+track),'0');audioLoopRecording=false;event.currentTarget.textContent='● RECORD LOOP';event.currentTarget.classList.remove('recording');audioStatus.textContent='Loop recording stopped. The captured loop is ready to play or copy into Sampler.';return;}
    api?.setParam(paramKey('loop_source_'+track),'0');api?.setParam(paramKey('loop_record_'+track),'1');audioLoopRecording=true;event.currentTarget.textContent='■ STOP LOOP';event.currentTarget.classList.add('recording');audioStatus.textContent='Recording Move Audio In into Track '+(track+1)+' loop buffer.';
  });
  document.querySelector('[data-audio-loop-play]')?.addEventListener('click',event=>{
    const track=Number(inputTrack?.value)||0;audioLoopPlaying=!audioLoopPlaying;api?.setParam(paramKey('loop_play_'+track),audioLoopPlaying?'1':'0');
    event.currentTarget.classList.toggle('active',audioLoopPlaying);event.currentTarget.textContent=audioLoopPlaying?'STOP LOOP':'PLAY LOOP';
    audioStatus.textContent=audioLoopPlaying?'Playing the recorded loop on Track '+(track+1)+'.':'Loop playback stopped.';
  });
  document.querySelector('[data-audio-loop-clear]')?.addEventListener('click',()=>{
    const track=Number(inputTrack?.value)||0;api?.setParam(paramKey('loop_clear_'+track),'1');audioLoopRecording=audioLoopPlaying=false;
    document.querySelector('[data-audio-loop-record]').textContent='● RECORD LOOP';document.querySelector('[data-audio-loop-record]').classList.remove('recording');
    document.querySelector('[data-audio-loop-play]').textContent='PLAY LOOP';document.querySelector('[data-audio-loop-play]').classList.remove('active');audioStatus.textContent='Track '+(track+1)+' loop buffer cleared.';
  });
  function refreshKeys(){
    for(const note of heldKeyboardNotes)api?.setParam(paramKey('play_release'),String(note));
    heldKeyboardNotes.clear();pendingNotes=[];
    keyboardLayout=Number(values.key_layout)||0;octaveOffset=Number(values.key_octave)||0;
    keyRoot=Number(values.key_root)||0;keyScale=Number(values.key_scale)||0;
    document.querySelectorAll('.key-mode-select').forEach(e=>e.value=String(keyboardLayout));
    document.querySelectorAll('.key-root-select').forEach(e=>e.value=String(keyRoot));
    document.querySelectorAll('.key-scale-select').forEach(e=>e.value=String(keyScale));
    updateOctave();buildKeyboard(keyboard);buildKeyboard(seqKeyboard);
  }
  document.querySelectorAll('.octave-control').forEach(row=>{
    for(const [title,cls,items,key] of [
      ['LAYOUT','key-mode-select',KEY_MODES,'key_layout'],
      ['ROOT','key-root-select',KEY_ROOTS,'key_root'],
      ['SCALE','key-scale-select',KEY_SCALES.map(s=>s[0]),'key_scale']
    ]){
      const label=document.createElement('label');label.textContent=title+' ';
      const select=document.createElement('select');select.className=cls;
      items.forEach((name,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=name;select.append(o);});
      select.onchange=()=>{const v=Number(select.value);
        if(key==='key_layout'&&Boolean(v===4)!==Boolean(Number(values.track_mode)))sendKey('track_mode',v===4?1:0);
        sendKey(key,v);refreshKeys();
      };
      label.append(select);row.append(label);
    }
  });
  const midiKeyMap=document.createElement('section');midiKeyMap.className='midi-key-map';
  midiKeyMap.innerHTML='<p class="eyebrow">PITCH INPUT / SHARED TRACK SETUP</p><h4>Keyboard and scale</h4><p class="source-note">These settings shape note input before it reaches the selected instrument. They are shared with the Session and Arrangement playing pads.</p>';
  const midiKeyControls=document.createElement('div');midiKeyControls.className='midi-key-controls';
  for(const [labelText,className,items,key] of [['LAYOUT','key-mode-select',KEY_MODES,'key_layout'],['ROOT','key-root-select',KEY_ROOTS,'key_root'],['SCALE','key-scale-select',KEY_SCALES.map(item=>item[0]),'key_scale']]){
    const label=document.createElement('label');label.textContent=labelText;
    const select=document.createElement('select');select.className=className;
    items.forEach((name,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=name;select.append(option);});
    select.value=String(Number(values[key])||0);
    select.onchange=()=>{const value=Number(select.value);if(key==='key_layout'&&Boolean(value===4)!==Boolean(Number(values.track_mode)))sendKey('track_mode',value===4?1:0);sendKey(key,value);refreshKeys();};
    label.append(select);midiKeyControls.append(label);
  }
  midiKeyMap.append(midiKeyControls);document.querySelector('#page-midifx .midi-fx-browser')?.append(midiKeyMap);
  document.querySelectorAll('[data-octave]').forEach(button=>button.addEventListener('click',()=>{
    sendKey('key_octave',Math.max(-2,Math.min(2,octaveOffset+Number(button.dataset.octave))));refreshKeys();
  }));
  document.getElementById('lane-length').addEventListener('change',event=>{const key=sequenceTrack==='synth'?'seq_length':'drum_length';values[key]=Number(event.target.value);api?.setParam(paramKey(key),String(values[key]));renderSteps();});
  const globalPlay=document.getElementById('global-play');
  function transport(){
    values.seq_running=values.seq_running?0:1;api?.setParam(paramKey('seq_running'),String(values.seq_running));
    document.getElementById('seq-play').textContent=values.seq_running?'STOP ALL':'PLAY ALL';
    if(globalPlay)globalPlay.textContent=values.seq_running?'STOP ALL':'PLAY ALL';
  }
  globalPlay?.addEventListener('click',transport);
  document.getElementById('seq-play').addEventListener('click',transport);
  let lastVisualClearRev=null,pendingVisualClear=false;
  function clearVisualAutomation(sendToMove=true){
    window.aftertimeVisualAutomation?.clear();
    window.aftertimeVisualClips?.clearAutomation();
    if(sendToMove&&api){pendingVisualClear=true;api.setParam(paramKey('clear_automation'),'2');}
  }
  window.aftertimeClearVisualAutomation=()=>clearVisualAutomation(true);
  const clearVisual=document.createElement('button');clearVisual.type='button';clearVisual.textContent='CLEAR STARGATE AUTOMATION';
  clearVisual.onclick=()=>{
    if(confirm('Clear Stargate step locks, touch recordings and automation in all visual clips? Clip scenes and names stay. This cannot be undone.'))
      clearVisualAutomation();
  };
  document.getElementById('visual-automation')?.before(clearVisual);
  const clearLocks=document.createElement('button');clearLocks.type='button';clearLocks.className='button secondary';clearLocks.textContent='CLEAR TRACK AUTOMATION';
  clearLocks.onclick=()=>{
    const drums=Boolean(Number(values.track_mode));
    if(confirm('Clear '+(drums?'drum':'synth')+' automation on the selected track? Notes and base settings stay.')){
      api?.setParam(paramKey('clear_automation'),drums?'1':'0');
    }
  };
  document.getElementById('seq-record').after(clearLocks);
  document.getElementById('seq-clear').addEventListener('click',()=>{api?.setParam(paramKey('track_clear'),String(values.track_select));pendingNotes=[];renderSteps();});
  document.getElementById('seq-record').addEventListener('click',event=>{recordLocks=!recordLocks;if(recordLocks&&!values.seq_running)transport();event.currentTarget.textContent=`RECORD LOCKS: ${recordLocks?'ON':'OFF'}`;event.currentTarget.classList.toggle('active',recordLocks);renderControls();});
  document.getElementById('tempo').addEventListener('change',event=>api?.setParam(paramKey('tempo'),String(Math.max(40,Math.min(240,Number(event.target.value)||120)))));
  window.aftertimeProjection?.mount(document.getElementById('projection-lab'));
  window.aftertimeShapes?.mount(document.getElementById('shape-elements'));window.aftertimeFilm?.mount(document.getElementById('film-lab'));
  const masterRoot=document.createElement('div');(document.getElementById('page-master')||document.querySelector('.master-fx-panel')).prepend(masterRoot);
  const masterSync=window.aftertimeMastering?.mount(masterRoot,values,(k,v)=>api?.setParam(paramKey(k),String(v)));
  const perfSync=[];
  for(let kind=0;kind<2;kind++){
    const el=document.createElement('div');
    if(kind){el.id='visual-performance';document.getElementById('page-video').append(el);}
    else document.querySelector('.master-fx-panel').append(el);
    perfSync.push(window.aftertimePerformance?.mount(el,kind,(k,v)=>api?.setParam(paramKey(k),String(v)),values));
  }
  const scopeOverlay=document.createElement('div');scopeOverlay.id='scope-overlay';
  document.getElementById('page-video').append(scopeOverlay);window.aftertimeScopeVisual?.mount(scopeOverlay);
  window.aftertimeMasterMod?.mount(document.getElementById('master-mod'),(key,v)=>api?.setParam(paramKey(key),String(v)));
  window.aftertimePatchbay?.mount(document.getElementById('patch-cables'));
  window.aftertimeOracleReturns?.mount(document.getElementById('oracle-returns'),(key,v)=>api?.setParam(paramKey(key),String(v)));
  const updateMaster=window.aftertimeMasterFx?.mount(document.getElementById('master-fx'),values,send);
  // Keep the two most-used master controls on the first Mixer screen. The
  // detailed master device remains in its own bank below this quick strip.
  const quickMasterRoot=document.createElement('section');
  quickMasterRoot.className='master-quick-strip';
  quickMasterRoot.setAttribute('aria-label','Quick master filter');
  document.getElementById('page-master')?.prepend(quickMasterRoot);
  const updateQuickMaster=window.aftertimeMasterFx?.mountQuick(quickMasterRoot,values,send);
  window.aftertimeAudioMotion?.mount(document.getElementById('global-video-fx'));
  window.aftertimeGlobalFx?.mount(document.getElementById('global-video-fx'),values,(key,val)=>{
    send(key,val);

  });window.aftertimeTouch?.mountSettings(document.getElementById('touch-settings'));window.aftertimeFinish?.mount(document.getElementById('image-finish'));window.aftertimeSignals?.mount(document.getElementById('signal-lab'));window.aftertimePlaylist?.mount(document.getElementById('field-playlist'));window.aftertimePalettes?.mount(document.getElementById('field-palettes'));window.aftertimePalettes?.mountQuick(document.getElementById('quick-palette'));window.aftertimeVideo?.mount(document.getElementById('video-layers'));window.aftertimeTextures?.mount(document.getElementById('field-textures'));window.aftertimePresence?.mount(document.getElementById('field-presence'));window.aftertimeInserts?.mount(document.getElementById('track-inserts'),(key,v)=>api?.setParam(paramKey(key),String(v)));window.aftertimeSidechain?.mount(document.getElementById('sidechain-panel'),(key,v)=>api?.setParam(paramKey(key),String(v)));window.aftertimeModulation?.mount(document.getElementById('modulation'),values,send);window.aftertimeText?.mount(document.getElementById('text-panel'));mountPresets();
  window.aftertimeVideoMidi?.mount(document.getElementById('video-midi-map'));
  spectralEditor=window.aftertimeSpectral?.mount(document.getElementById('spectral-editor'),{
    values,send,write:(key,value)=>api?.setParam(paramKey(key),String(value))
  });
  if(!captureMode)window.aftertimeStargatePages?.mount(document.getElementById('page-video'));
  if(!captureMode){
    const quick=document.createElement('nav');quick.className='video-quick-nav';quick.setAttribute('aria-label','Video controls');
      const dock=document.querySelector('.preview-dock');dock?.append(quick);
    const names=[['WORLD','WORLD'],['COLOR','COLOR'],['LAYERS','LAYERS'],['GLOBAL FX','GLOBAL FX'],['TOUCH','TOUCH'],['SIGNAL','SIGNAL']];
    const buttons=names.map(([label,section])=>{
      const b=document.createElement('button');b.type='button';b.textContent=label;
      b.onclick=()=>{openStudioPage('video');window.aftertimeStargatePages?.open(section);buttons.forEach(x=>x.classList.toggle('active',x===b));};
      quick.append(b);return b;
    });
  }
  if(!captureMode){
    const quick=document.createElement('div');quick.className='touch-quick';quick.setAttribute('aria-label','Live touch effects');
    const touchSelect=document.getElementById('touch-mode');
    const touchLabel=touchSelect?.closest('label');
    if(touchLabel)quick.append(touchLabel);
    for(const [key,label] of [['radius','SIZE'],['strength','POWER'],['decay','TIME']]){
      const wrap=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');
      wrap.textContent=label+' ';input.type='range';input.min=0;input.max=1;input.step=.01;
      input.dataset.touchSetting=key;input.value=window.aftertimeTouch?.settings[key]??.5;
      const update=()=>{output.textContent=Math.round(Number(input.value)*100)+'%';if(window.aftertimeTouch)window.aftertimeTouch.settings[key]=Number(input.value);};
      input.oninput=update;update();wrap.append(input,output);quick.append(wrap);
    }
    const more=document.createElement('button');more.type='button';more.textContent='EDIT TOUCH';
    more.onclick=()=>{openStudioPage('video');window.aftertimeStargatePages?.open('TOUCH');};
    quick.append(more);const randomTouch=window.aftertimeTouchPresets?.button();if(randomTouch)quick.append(randomTouch);document.querySelector('.preview-dock').append(quick);
  }
  workflowSync=window.aftertimeWorkflow?.mount(document.getElementById('workflow-controls'),(key,value)=>api?.setParam(paramKey(key),String(value)),'SEQUENCER WORKFLOW');
  midiFxSync=window.aftertimeWorkflow?.mount(document.querySelector('#page-midifx .midi-fx-browser'),(key,value)=>api?.setParam(paramKey(key),String(value)),'MIDI FX / NOTE PROCESSING');
  trigEditor=window.aftertimeTrigEditor?.mount(document.getElementById('trig-editor'),(lane,step,data)=>{
    api?.setParam(paramKey('trig_'+lane+'_'+step),data.join(','));
  });
  renderSteps();renderDrumSelectors();renderDrumControls();buildKeyboard(keyboard,48);buildKeyboard(seqKeyboard,48);updateOctave();renderScenes(); renderControls();
  if(!instrumentEditorMode)requestAnimationFrame(drawScope);
  if (api && typeof api.onParamChange === 'function') {
    api.onParamChange(params => {
      if(link&&params[paramKey('rev')]!==undefined)link.textContent='MOVE LINK ACTIVE';
      const priorTrackContext=`${Number(values.track_select)||0}:${Number(values.track_mode)||0}`;
      const movePage=Number(params[paramKey('ui_page')]??values.ui_page);
      const moveFocus=Number(params[paramKey('ui_focus')]??values.ui_focus)||0;
      const trackMode=Number(params[paramKey('track_mode')]??values.track_mode)||0;
      if(Number.isFinite(movePage)&&Number.isFinite(moveFocus)){
        const moveFocusChanged=movePage!==lastObservedMovePage||moveFocus!==lastObservedMoveFocus||trackMode!==lastObservedTrackMode;
        if(moveFocusChanged){
          lastObservedMovePage=movePage;lastObservedMoveFocus=moveFocus;lastObservedTrackMode=trackMode;
          if(followMove)focusControlFromMove(movePage,moveFocus,trackMode);
        }
      }
      const clearRev=params[paramKey('visual_clear_rev')];
      if(clearRev!==undefined){
        const rev=Number(clearRev);
        if(lastVisualClearRev!==null&&rev!==lastVisualClearRev){
          if(!pendingVisualClear)clearVisualAutomation(false);
          pendingVisualClear=false;
        }
        lastVisualClearRev=rev;
      }
      window.aftertimeOracleReturns?.sync(Object.fromEntries(['oracle_returns','oracle_colors','oracle_sends','oracle_grey'].map(k=>[k,params[paramKey(k)]])));
      window.aftertimeSidechain?.sync(params[paramKey('side_routes')]);
      if(typeof params[paramKey('insert_configs')]==='string')values.insert_configs=params[paramKey('insert_configs')];
      if(typeof params[paramKey('insert_repeat_data')]==='string')values.insert_repeat_data=params[paramKey('insert_repeat_data')];
      window.aftertimeInserts?.sync(params[paramKey('insert_configs')],params[paramKey('insert_repeat_data')]);
      const request=params[paramKey('browser_request')],cursor=params[paramKey('browser_cursor')];
      if(cursor!==undefined)values.browser_cursor=Number(cursor);
      if(request!==undefined&&Number(request)!==lastBrowserRequest){
        lastBrowserRequest=Number(request);
        if(lastBrowserRequest>0){openStudioPage('synth');browserFollow=true;lastBrowserCursor=-1;lastBrowserKind=-1;}
      }
      if(browserFollow&&params[paramKey('browser_open')]!==undefined&&!Number(params[paramKey('browser_open')]))
        window.aftertimeClosePresetBrowser?.();
      const browserKind=Number(params[paramKey('track_mode')]??values.track_mode)||0;
      if(browserFollow&&(Number(values.browser_cursor)!==lastBrowserCursor||browserKind!==lastBrowserKind)){
        lastBrowserCursor=Number(values.browser_cursor);
        lastBrowserKind=browserKind;window.aftertimeOpenPresetBrowser?.(browserKind,lastBrowserCursor);
      }
      const play=params[paramKey('rui_play')];
      if(typeof play==='string'){
        const [on,tick,bpm]=play.split(':').map(Number);
        values.seq_running=on;values.tempo=bpm;
        values[Number(values.track_mode)?'drum_step':'seq_step']=tick;
        window.aftertimeVisualAutomation?.observe(values);
      }
      if(params[paramKey('drum_focus')]!==undefined&&Number(params[paramKey('drum_focus')])!==selectedDrum){
        selectedDrum=Number(params[paramKey('drum_focus')]);drumBank=Math.floor(selectedDrum/16);renderPadRack();renderDrumSelectors();renderDrumControls();
      }
      const priorWaves=[values.drum_wave1,values.drum_wave2,values.drum_scan].join(',');
      const priorStep=Number(values.seq_step)||0;
      const priorDrumStep=Number(values.drum_step)||0;
      updateLive(params[paramKey('live_ui')]);
      let received = false, idleParamChanged=false;
      const priorKeys=[keyboardLayout,octaveOffset,keyRoot,keyScale].join(',');
      const idleTelemetry=/^(?:seq_step|drum_step|seq_running|pulse_rev|pulse_pad|midi_rev|midi_velocity|scope_voices|waveform|scope_hd|meter_detail|spectrum_data|mastering_data|mastering_extra|trig_data|mastering_meter|mixer_data|crossfade_data|loop_data|active_mask|active_locks|drum_active_mask|drum_active_locks|seq_data|drum_data|rui_play|playhead|meter|cpu|sample_status)$/;
      Object.keys(values).forEach(key => {
        const remoteKey = paramKey(key);
        if (params[remoteKey] !== undefined && !(key in startupVisual)) {
          const incoming=String(params[remoteKey]);
          if(String(values[key])!==incoming&&!idleTelemetry.test(key))idleParamChanged=true;
          values[key] = ['trig_extra','meter_detail','spectrum_data','scope_hd','mastering_data','mastering_extra','trig_data','mastering_meter','mixer_data','crossfade_data','loop_data','pad_fx_values','pad_filter_values','pad_filter_bank','pad_env_values','pad_env_bank','pad_lfo_values','pad_lfo_bank','perf_grid','perf_visual','ghost_meta','ghost_data','ghost_visual_data','rack_gains','oracle_sends','oracle_returns','oracle_colors','video_locks','rack_types','rack_mutes','project_name','waveform','seq_data','drum_data','drum_voices','drum_active_mask','drum_active_locks','active_mask','active_locks','pad_data','pad_editor','pad_bank','pad_grid','spectral_data','pad_variants','pad_pitches','fold_data','fold_bank','side_levels','morph_status','morph_weights','sample_catalog'].includes(key) ? incoming : Number(params[remoteKey]);
          received = true;
        }
      });
      if(idleParamChanged)window.aftertimeVisualAutoReset?.activity();
      sampleRack?.sync(values.sample_catalog,Number(values.sample_status));
      if(typeof params[paramKey('meter_detail')]==='string') values.meter_detail=params[paramKey('meter_detail')];
      window.aftertimeSpectralVisuals?.syncMode(Number(params[paramKey('spectrum_mode')]));
      values.master_signals=params[paramKey('master_signals')]||'';
      window.aftertimeMasterMod?.sync(params[paramKey('master_sources')],params[paramKey('master_routes')],params[paramKey('master_signals')]);
      window.aftertimePatchbay?.sync(values);
      if (received) {
        if(priorWaves!==[values.drum_wave1,values.drum_wave2,values.drum_scan].join(',')&&!drumControls.contains(document.activeElement))renderDrumControls();
        window.aftertimeVisualAutomation?.observe(values);
        if(!drumControls.contains(document.activeElement)){
          const q=String(values.pad_fx_values||'').split(',').map(Number);
          drumControls.querySelectorAll('[data-pad-fx]').forEach(el=>{if(q.length===4)el.value=q[Number(el.dataset.padFx)];});
          const f=String(values.pad_filter_values||'').split(',').map(Number);
          if(f.length===3)drumControls.querySelectorAll('[data-pad-filter]').forEach(el=>{const i=Number(el.dataset.padFilter);el.value=String(i===2?Math.round(f[i]*7):f[i]);});
          const env=String(values.pad_env_values||'').split(',').map(Number),lfo=String(values.pad_lfo_values||'').split(',').map(Number);
          if(env.length===8)drumControls.querySelectorAll('[data-pad-env]').forEach(el=>{const i=Number(el.dataset.padEnv);if(i===0)el.checked=env[i]>=.5;else el.value=String(i===6?Math.round(env[i]*2)/2:env[i]);});
          if(lfo.length===8)drumControls.querySelectorAll('[data-pad-lfo]').forEach(el=>{const i=Number(el.dataset.padLfo),levels=padModLevels(true,i);el.value=String(levels?Math.round(lfo[i]*levels)/levels:lfo[i]);});
        }
        workflowSync?.(values);midiFxSync?.(values);masterSync?.(values);perfSync.forEach(fn=>fn?.());
        spectralEditor?.update();
        if([Number(values.key_layout)||0,Number(values.key_octave)||0,Number(values.key_root)||0,Number(values.key_scale)||0].join(',')!==priorKeys)refreshKeys();
        if(padBank.length===1408){const row=padBank.slice(selectedDrum*16,selectedDrum*16+16);voiceSettings[selectedDrum]=Array.from({length:8},(_,j)=>j===0?Math.round(parseInt(row.slice(0,2),16)*15/255):parseInt(row.slice(j*2,j*2+2),16)/255);}
        updateMaster?.(values);updateQuickMaster?.(values);
        renderRack();renderSessionTracks();updateAudioInputTarget();
        const trackContext=`${Number(values.track_select)||0}:${Number(values.track_mode)||0}`;
        if(trackContext!==priorTrackContext&&document.querySelector('.studio-pages')?.dataset.section==='synth'
          &&Number(values.track_mode)&&['synth','midifx','morph'].includes(document.body.dataset.studioPage))
          openStudioPage('sequence','synth');
        link.textContent = 'MOVE LINK ACTIVE';
        const rev = Number(values.pulse_rev);
        if (rev !== seenPulse) { pulse = 1; seenPulse = rev; }
        const midiRev = Number(values.midi_rev);
        if (midiRev !== seenMidiRev) { pulse = Math.max(pulse, 0.45 + Number(values.midi_velocity) * 0.55); seenMidiRev = midiRev; }
        scopeData = decodeScope(values.waveform, values.scope_voices);
        if(typeof params[paramKey('pad_bank')]==='string')padBank=params[paramKey('pad_bank')];
        if(typeof params[paramKey('pad_grid')]==='string'){padGrid=params[paramKey('pad_grid')];padData=readPadGrid(selectedDrum);}
        if(typeof params[paramKey('pad_data')]==='string'&&Number(params[paramKey('drum_focus')])===selectedDrum)padData=params[paramKey('pad_data')];
        if(values.seq_data.length>=272)for(let i=0;i<16;i++){const offset=i*17,count=parseInt(values.seq_data[offset],16)||0;stepNotes[i]=Array.from({length:count},(_,slot)=>parseInt(values.seq_data.slice(offset+1+slot*2,offset+3+slot*2),16)||0);stepOn[i]=count>0;}
        if(values.drum_data.length>=16)for(let i=0;i<16;i++)drumPattern[i]=parseInt(values.drum_data[i],16)||0;
        // Keep the edited step selected while the playhead advances.
        void priorStep;void priorDrumStep;
        renderSteps();
        renderDrumControls();
        document.getElementById('seq-play').textContent=values.seq_running?'STOP ALL':'PLAY ALL';
        if(globalPlay)globalPlay.textContent=values.seq_running?'STOP ALL':'PLAY ALL';
        updateOctave();
        updateMusicalState();
        window.aftertimeModulation?.update(values);window.aftertimeGlobalFx?.update(values);
        renderScenes(); renderControls();
      }
      window.aftertimeModulePanels?.sync(values);
    });
  } else {
    link.textContent = 'REMOTE API MISSING / OPEN THROUGH MOVE MANAGER';
  }
  if(document.body.classList.contains('visual-only')&&!captureMode)openStudioPage('video');
  if(captureMode){
    const notice=document.createElement('div');notice.className='preview-connection-notice';notice.hidden=true;
    notice.textContent='Stargate Field disconnected. Keep the original Studio window open, then reopen Pop Out.';
    document.body.append(notice);
    const channelId=new URLSearchParams(window.location.search).get('previewChannel');
    let receiver=null,remoteFrame=false,lastFrame=0,requested=false;
    if(channelId&&typeof BroadcastChannel==='function'){
      receiver=new BroadcastChannel('aftertime-preview-'+channelId);
      receiver.onmessage=event=>{
        if(event.data?.type==='frame'&&event.data.bitmap){
          const bitmap=event.data.bitmap;
          try{ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);remoteFrame=true;lastFrame=performance.now();notice.hidden=true;}
          finally{bitmap.close();}
        }
      };
      window.addEventListener('pagehide',()=>{receiver.postMessage({type:'closed'});receiver.close();});
    }
    function mirror(){
      let source=null;
      try{source=window.opener&&!window.opener.closed?window.opener.document.getElementById('field'):null;}catch(_){}
      if(source){
        try{ctx.drawImage(source,0,0,canvas.width,canvas.height);notice.hidden=true;}
        catch(_){notice.hidden=false;}
      }else{
        if(receiver&&(!requested||performance.now()-lastFrame>3000)){
          receiver.postMessage({type:'ready'});requested=true;lastFrame=performance.now();
        }
        notice.hidden=remoteFrame&&performance.now()-lastFrame<5000;
      }
      requestAnimationFrame(mirror);
    }
    requestAnimationFrame(mirror);
  }else if(!instrumentEditorMode)requestAnimationFrame(drawFieldSafe);
})();
