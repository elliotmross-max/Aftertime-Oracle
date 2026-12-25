(() => {
  'use strict';
  const routes=Array.from({length:4},()=>[1,-1,0,0,0,.01,.2]);
  const names=['VIDEO ONLY','FILTER CUTOFF','FM DEPTH','DRIVE','SYNTH LEVEL','PULSE WIDTH','SPECTRAL MIX'];
  let panels=[];
  function sync(raw){
    if(typeof raw==='string')raw=raw.split('|');
    if(!Array.isArray(raw))return;
    raw.forEach((v,i)=>{
      const a=String(v).split(',').map(Number);
        if(i<4&&a.length===7&&a.every(Number.isFinite)){
        routes[i]=a;
        if(panels[i]&&!panels[i].contains(document.activeElement))panels[i].refresh();
      }
    });
    window.aftertimePatchbay?.refresh();
  }
  function mount(root,send){
    if(!root)return;
    const el=(tag,txt)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e;};
    root.append(el('h3','Drum sidechain'),el('p','Route a drum envelope to a synth track, or choose Drum sidechain 1–4 as a source in the video matrix below.'));
    panels=[];
    routes.forEach((route,i)=>{
      const box=el('section');box.className='mod-panel';box.append(el('h4','SIDECHAIN '+(i+1)));
      const inputs=[];
      function select(label,opts,start=0){
        const wrap=el('label',label+' '),input=el('select');
        opts.forEach((n,k)=>{const o=el('option',n);o.value=String(k+start);input.append(o);});
        wrap.append(input);box.append(wrap);return input;
      }
      const tracks=['TRACK 1','TRACK 2','TRACK 3','TRACK 4'];
      inputs.push(select('DRUM TRACK',tracks),select('PAD',['ALL PADS',...Array.from({length:88},(_,k)=>'PAD '+(k+1))],-1),
        select('DEST TRACK',tracks),select('SYNTH TARGET',names));
      for(const [label,min,max,step] of [['DEPTH',-1,1,.01],['ATTACK',0,1,.01],['RELEASE',0,1,.01]]){
        const wrap=el('label',label+' '),input=el('input');input.type='range';input.min=min;input.max=max;input.step=step;wrap.append(input);box.append(wrap);inputs.push(input);
      }
      box.refresh=()=>inputs.forEach((input,k)=>input.value=String(routes[i][k]));
      const update=()=>{routes[i]=inputs.map(x=>Number(x.value));send('side_route_'+i,routes[i].join(','));window.aftertimePatchbay?.refresh();};
      inputs.forEach(x=>x.addEventListener('input',update));box.refresh();panels.push(box);root.append(box);
    });
  }
  window.aftertimeSidechain={mount,sync,snapshot:()=>routes.map(r=>r.slice())};
})();
