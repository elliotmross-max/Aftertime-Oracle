/* Focused synth and drum editors in ordinary, resizable browser windows. */
(() => {
  'use strict';

  const params=new URLSearchParams(window.location.search);
  const requested=params.get('instrumentEditor');
  const editor=requested==='synth'||requested==='drums'?requested:null;
  const names={synth:'Synth',drums:'Drum'};
  const urls=new Map();

  function editorUrl(kind){
    const url=new URL(window.location.href);
    url.searchParams.set('instrumentEditor',kind);
    url.searchParams.delete('capture');
    url.searchParams.delete('previewChannel');
    return url;
  }

  function fallback(kind,url){
    let dialog=document.querySelector('#instrument-editor-fallback');
    if(!dialog){
      dialog=document.createElement('dialog');dialog.id='instrument-editor-fallback';
      dialog.className='oracle-manual-dialog instrument-editor-fallback';
      const title=document.createElement('h3'),message=document.createElement('p');
      const link=document.createElement('a');link.target='_blank';link.rel='opener';link.textContent='OPEN EDITOR IN A NEW TAB';
      const copy=document.createElement('button');copy.type='button';copy.textContent='COPY EDITOR LINK';
      const close=document.createElement('button');close.type='button';close.textContent='CLOSE';
      copy.onclick=()=>{const input=dialog.querySelector('input');input.select();navigator.clipboard?.writeText(input.value).catch(()=>{});};
      close.onclick=()=>dialog.close();
      const input=document.createElement('input');input.readOnly=true;input.setAttribute('aria-label','Focused editor address');
      dialog.append(title,message,link,input,copy,close);document.body.append(dialog);
    }
    dialog.querySelector('h3').textContent=names[kind]+' editor window blocked';
    dialog.querySelector('p').textContent='The browser or host blocked a separate window. Open the editor in a tab, then use the browser menu to move that tab to a new window.';
    dialog.querySelector('a').href=url.href;dialog.querySelector('input').value=url.href;
    if(!dialog.open)dialog.showModal();
  }

  function launch(kind){
    const current=urls.get(kind);
    if(current&&!current.closed){current.focus();return;}
    const url=editorUrl(kind);
    let child=null;
    try{child=window.open(url.href,'aftertime-oracle-'+kind+'-editor',
      'popup=yes,width=1120,height=860,resizable=yes,scrollbars=yes');}catch(_){child=null;}
    if(!child){fallback(kind,url);return;}
    urls.set(kind,child);child.focus();
  }

  document.getElementById('open-synth-editor')?.addEventListener('click',()=>launch('synth'));
  document.getElementById('open-drum-editor')?.addEventListener('click',()=>launch('drums'));

  if(!editor)return;
  document.body.classList.add('instrument-popout','instrument-popout-'+editor);
  document.title='AFTERTIME ORACLE — '+(editor==='synth'?'Synth Editor':'Drum Editor');
  const nav=document.querySelector('.studio-pages');
  nav?.querySelector('[data-page="'+(editor==='synth'?'synth':'sequence')+'"]')?.click();

  const audio=document.querySelector('.studio-audio-pane');
  const operator=audio?.querySelector('.operator-bar');
  if(audio&&operator&&!audio.querySelector('.instrument-window-heading')){
    const heading=document.createElement('header');heading.className='instrument-window-heading';
    const copy=document.createElement('div'),title=document.createElement('strong'),note=document.createElement('span');
    title.textContent=editor==='synth'?'SYNTHESIS / DEEP EDITOR':'DRUM RACK / DEEP EDITOR';
    note.textContent='Live-linked to Move and the main Remote Studio · drag this window by its title bar';
    copy.append(title,note);
    const close=document.createElement('button');close.type='button';close.textContent='CLOSE WINDOW';close.onclick=()=>window.close();
    heading.append(copy,close);operator.after(heading);
  }

  if(editor==='drums'){
    const sampler=document.getElementById('drum-sample-rack');
    const sequence=document.getElementById('page-sequence');
    const controls=document.getElementById('drum-controls');
    let activeBank='VOICE';
    if(sequence&&controls){
      const empty=document.createElement('div');empty.className='instrument-editor-empty';
      empty.textContent='Choose a DRUMS track above to open its kit, pad voices, wavetable and fold controls. The selected pad and its parameters stay linked to the main Remote Studio.';
      sequence.prepend(empty);
      const sync=()=>{empty.hidden=!controls.hidden;};sync();
      new MutationObserver(sync).observe(controls,{attributes:true,attributeFilter:['hidden']});
    }
    if(sampler&&sequence&&!sequence.contains(sampler)){
      const section=document.createElement('section');section.className='instrument-sample-panel';
      const heading=document.createElement('h3');heading.textContent='SAMPLES / BREAK SLICER';
      section.append(heading,sampler);sequence.append(section);
    }
    if(sequence&&controls){
      const tabs=document.createElement('nav');tabs.className='drum-editor-bank-tabs';tabs.setAttribute('aria-label','Drum editor sections');
      const samplePanel=sequence.querySelector('.instrument-sample-panel');
      const kitPanel=document.createElement('section');kitPanel.className='drum-editor-panel drum-kit-bank';kitPanel.dataset.bank='KIT';
      kitPanel.hidden=true;
      const kitHeading=document.createElement('h3');kitHeading.textContent='KIT / BUS PROCESSING';kitPanel.append(kitHeading);
      const bus=document.getElementById('drum-bus-panel');if(bus)kitPanel.append(bus);
      const kitParams=document.createElement('div');kitParams.className='drum-editor-control-grid';kitPanel.append(kitParams);
      controls.before(tabs);controls.after(kitPanel);
      const order=['VOICE','WAVES','FOLD','PAD FX','SOUND','KIT','SAMPLES'];
      const panels=new Map();
      function choose(name){
        activeBank=name;
        for(const [key,panel] of panels)panel.hidden=key!==name;
        for(const button of tabs.querySelectorAll('button')){
          const active=button.dataset.bank===name;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));
        }
        controls.hidden=name==='SAMPLES';kitPanel.hidden=name!=='KIT';
        if(samplePanel)samplePanel.hidden=name!=='SAMPLES';
      }
      for(const name of order){
        const button=document.createElement('button');button.type='button';button.textContent=name;button.dataset.bank=name;
        button.onclick=()=>choose(name);tabs.append(button);
        if(name==='SAMPLES'){if(samplePanel){samplePanel.hidden=true;panels.set(name,samplePanel);}continue;}
        if(name==='KIT'){panels.set(name,kitPanel);continue;}
        const panel=document.createElement('section');panel.className='drum-editor-panel';panel.dataset.bank=name;panel.hidden=true;controls.append(panel);panels.set(name,panel);
      }
      const classify=node=>{
        if(node.classList.contains('sound-browser')){
          const heading=node.querySelector('h4')?.textContent.toUpperCase()||'';
          if(heading.includes('EQ + DYNAMICS'))return 'PAD FX';
          if(heading.includes('REPLACE PAD'))return 'SOUND';
          if(heading.includes('WAVETABLES'))return 'WAVES';
        }
        const label=(node.firstChild?.textContent||node.textContent||'').trim().toUpperCase();
        if(label.startsWith('FOLD '))return 'FOLD';
        if(label.startsWith('KIT '))return 'KIT';
        return 'VOICE';
      };
      function organize(){
        const nodes=Array.from(controls.children).filter(node=>node.classList.contains('sound-browser')||node.classList.contains('drum-control'));
        if(!nodes.length)return;
        const grouped=new Map(order.filter(name=>name!=='SAMPLES').map(name=>[name,[]]));
        for(const node of nodes){const key=classify(node);grouped.get(key)?.push(node);}
        controls.replaceChildren();
        for(const name of ['VOICE','WAVES','FOLD','PAD FX','SOUND','KIT']){
          const panel=name==='KIT'?kitParams:panels.get(name);panel.replaceChildren();
          for(const node of grouped.get(name)||[])panel.append(node);
          if(name==='VOICE'||name==='FOLD'||name==='KIT')panel.classList.add('drum-editor-control-grid');
        }
        for(const name of ['VOICE','WAVES','FOLD','PAD FX','SOUND'])controls.append(panels.get(name));
        choose(activeBank);
      }
      organize();new MutationObserver(organize).observe(controls,{childList:true});
      choose(activeBank);
    }
  }

  if(editor==='drums'){
    const tracks=document.getElementById('rack-tracks');
    const updateTitle=()=>{
      const active=tracks?.querySelector('button.active')?.textContent?.replace(/\s+/g,' ').trim();
      document.title='AFTERTIME ORACLE — Drum Editor'+(active?' — '+active:'');
    };
    updateTitle();
    if(tracks)new MutationObserver(updateTitle).observe(tracks,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  }
})();
