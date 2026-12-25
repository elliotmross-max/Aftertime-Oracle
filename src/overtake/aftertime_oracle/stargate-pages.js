/* Named sections retain their live controls and listeners when moved. */
(() => {
  'use strict';
  let instance;
  function mount(root){
    if(!root||root.querySelector('.gate-page-nav'))return;
    const take=s=>root.querySelector(s);
    const worldPanel=take('.environment-panel')||document.querySelector('.environment-panel');
    const hero=take('.hero-copy');
    const groups=[
      ['WORLD',[worldPanel]],
      ['TRAVEL',[take('#flight-console')]],
      ['LOCATION / TIME',[take('#world-locations'),take('#time-travel')]],
      ['SOURCES',[take('.source-card'),take('#web-video'),take('.capture-tools')]],
      ['SCENE MODES',[take('#scene-tabs')]],
      ['LAYERS',[take('#video-layers'),take('#move-mirror')]],
      ['COLOR',[take('#field-palettes')]],
      ['PROJECTION',[take('#projection-lab')]],
      ['GLOBAL FX',[take('#global-video-fx')]],
      ['TOUCH',[take('#touch-settings')]],
      ['PERFORMANCE',[take('#visual-performance')]],
      ['SCOPE OVERLAY',[take('#scope-overlay')]],
      ['IMAGE FINISH',[take('#image-finish'),take('#post-fx')]],
      ['FILM / TEXTURE',[take('#film-lab'),take('#field-textures')]],
      ['SHAPES',[take('#shape-elements')]],
      ['SIGNAL',[take('#spectrum-display'),take('#signal-lab'),take('#field-presence')]],
      ['VISUAL SEQUENCE',[take('#visual-clips'),take('#visual-automation')]],
      ['MIDI MAP',[take('#video-midi-map')]],
      ['PLAYLIST',[take('#field-playlist')]],
      ['TITLE',[take('#text-panel')]],
    ].filter(([,nodes])=>nodes.some(Boolean));
    const sections=[
      ['WORLD',['WORLD','LOCATION / TIME','PLAYLIST']],
      ['TRAVEL',['TRAVEL']],
      ['MEDIA',['SOURCES','SCENE MODES','LAYERS']],
      ['COLOR',['COLOR','IMAGE FINISH']],
      ['FX',['PROJECTION','GLOBAL FX','TOUCH','PERFORMANCE']],
      ['DETAIL',['FILM / TEXTURE','SHAPES','SIGNAL']],
      ['CONTROL',['VISUAL SEQUENCE','MIDI MAP']],
      ['DISPLAY',['SCOPE OVERLAY','TITLE']]
    ];
    const nav=document.createElement('nav');nav.className='gate-page-nav';nav.setAttribute('aria-label','Stargate sections');
    const tabs=document.createElement('div');tabs.className='gate-section-tabs';nav.append(tabs);
    const sub=document.createElement('div');sub.className='gate-bank-tabs';nav.append(sub);
    const pop=document.createElement('button');pop.type='button';pop.className='gate-popout-button';pop.textContent='POP OUT SECTION ↗';pop.title='Open the selected Stargate control section in a separate window';nav.append(pop);
    const content=document.createElement('div');content.className='gate-page-content';
    const panels=groups.map(([name,nodes])=>{
      const panel=document.createElement('section');panel.className='gate-page-panel';panel.setAttribute('aria-label',name);
      const fold=document.createElement('details');fold.className='gate-section-fold';fold.open=true;
      const summary=document.createElement('summary');summary.textContent=name;
      const body=document.createElement('div');body.className='gate-section-body';
      for(const node of nodes)if(node)body.append(node);
      fold.append(summary,body);panel.append(fold);
      content.append(panel);return panel;
    });
    hero?.remove();
    for(const node of [...root.children])if(node.tagName==='H3'||node.tagName==='P')node.remove();
    root.prepend(nav,content);
    let activeGroup=0,activePage=0;
    const pageIndex=name=>groups.findIndex(([n])=>n===name);
    const groupIndex=name=>sections.findIndex(([,names])=>names.includes(name));
    function showPage(name){
      const i=pageIndex(name);if(i<0)return;
      activePage=i;activeGroup=groupIndex(name);
      panels.forEach((p,j)=>p.hidden=j!==i);
      [...tabs.children].forEach((b,j)=>{b.classList.toggle('active',j===activeGroup);b.setAttribute('aria-pressed',String(j===activeGroup));});
      sub.replaceChildren();
      for(const n of sections[activeGroup][1]){
        if(pageIndex(n)<0)continue;
        const b=document.createElement('button');b.type='button';b.textContent=n;
        b.classList.toggle('active',n===name);b.setAttribute('aria-pressed',String(n===name));
        b.onclick=()=>showPage(n);sub.append(b);
      }
      pop.textContent='POP OUT '+name+' ↗';
    }
    sections.forEach(([name,names])=>{
      const b=document.createElement('button');b.type='button';b.textContent=name;
      b.onclick=()=>showPage(names.find(n=>pageIndex(n)>=0));tabs.append(b);
    });
    pop.onclick=()=>{
      const name=groups[activePage]?.[0];if(!name)return;
      const url=new URL(window.location.href);url.searchParams.set('gateSection',name);url.searchParams.delete('capture');
      let child=null;try{child=window.open(url.href,'aftertime-stargate-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),'popup=yes,width=1280,height=900,resizable=yes,scrollbars=yes');}catch(_){}
      if(child){child.focus();return;}
      let dialog=document.querySelector('#gate-popout-fallback');
      if(!dialog){dialog=document.createElement('dialog');dialog.id='gate-popout-fallback';dialog.className='oracle-manual-dialog';const p=document.createElement('p');p.textContent='The host blocked the separate window. Open the live Stargate section in a new tab, then move that tab to another window.';const a=document.createElement('a');a.textContent='OPEN SECTION IN NEW TAB';a.target='_blank';a.rel='opener';const close=document.createElement('button');close.type='button';close.textContent='CLOSE';close.onclick=()=>dialog.close();dialog.append(p,a,close);document.body.append(dialog);}
      const fallbackUrl=new URL(window.location.href);fallbackUrl.searchParams.set('gateSection',name);fallbackUrl.searchParams.delete('capture');dialog.querySelector('a').href=fallbackUrl.href;dialog.showModal();
    };
    panels.forEach(panel=>panel.hidden=true);
    const requested=new URLSearchParams(window.location.search).get('gateSection');
    const target=pageIndex(requested)>=0?requested:(pageIndex('WORLD')>=0?'WORLD':groups[0]?.[0]);
    if(requested&&pageIndex(requested)>=0){document.body.classList.add('gate-section-popout');const heading=document.createElement('header');heading.className='section-popout-heading';const title=document.createElement('strong');title.textContent='STARGATE / '+requested;const close=document.createElement('button');close.type='button';close.textContent='CLOSE WINDOW';close.onclick=()=>window.close();heading.append(title,close);root.prepend(heading);}
    showPage(target);
    return {open(name){if(pageIndex(name)<0)return false;showPage(name);return true;}};
  }
  window.aftertimeStargatePages={mount(root){instance=mount(root);},open(name){return instance?.open(name);}};
})();
