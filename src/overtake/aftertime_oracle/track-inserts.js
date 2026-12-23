(() => {
  const types=['OFF','DRIVE','LOW PASS','BIT CRUSH','DELAY','SPACE','CHORUS','RING MOD','FILTER / LOW PASS','FILTER / HIGH PASS','FILTER / BAND PASS','FILTER / NOTCH','ORACLE / SLICE GRID','ORACLE / REVERSE TAPE','ORACLE / SPIN DOWN','ORACLE / TAPE DRIFT','ORACLE / METAL COMB','ORACLE / PULSE DUCK','ORACLE / PHASE SWEEP','ORACLE / GRAIN CLOUD'];
  const configs=Array.from({length:16},()=>[0,.5,.5,.5,.35,.4]);
  let track=0,slot=0,controls=[],root;
  function sync(raw){
    if(typeof raw!=='string')return;
    const rows=raw.split('|').map(s=>s.split(',').map(Number));
    if(rows.length!==16||rows.some(a=>a.length!==6||a.some(v=>!Number.isFinite(v))))return;
    rows.forEach((a,i)=>configs[i]=a);
    if(root&&!root.contains(document.activeElement))refresh();
  }
  function refresh(){if(!root)return;const c=configs[track*4+slot];controls.forEach((el,i)=>el.value=String(c[i]));}
  function mount(host,send){
    if(!host)return;root=host;
    const el=(t,txt)=>{const n=document.createElement(t);if(txt!==undefined)n.textContent=txt;return n;};
    host.append(el('h3','Track inserts'),el('p','Four serial effects per instrument track, before the master returns.'));
    function choose(label,options,change){
      const w=el('label',label+' '),s=el('select');options.forEach((n,i)=>{const o=el('option',n);o.value=i;s.append(o);});
      s.onchange=()=>{change(Number(s.value));refresh();};w.append(s);host.append(w);return s;
    }
    choose('TRACK',['TRACK 1','TRACK 2','TRACK 3','TRACK 4'],n=>track=n);
    choose('INSERT',['FX 1','FX 2','FX 3','FX 4'],n=>slot=n);
    const type=choose('TYPE',types,()=>{});controls=[type];
    for(const label of ['MIX','AMOUNT / RESONANCE','TONE / CUTOFF','RATE / DRIVE','FEEDBACK']){
      const w=el('label',label+' '),input=el('input');input.type='range';input.min=0;input.max=1;input.step=.01;w.append(input);host.append(w);controls.push(input);
    }
    type.addEventListener('change',()=>{});
    controls.forEach((input,i)=>input.addEventListener('input',()=>{
      const c=configs[track*4+slot];c[i]=Number(input.value);send('insert_'+track+'_'+slot,c.join(','));
    }));refresh();
  }
  window.aftertimeInserts={mount,sync};
})();
