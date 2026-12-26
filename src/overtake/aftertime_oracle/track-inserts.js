(() => {
  const types=['OFF','DRIVE','LOW PASS','BIT CRUSH','DELAY','SPACE','CHORUS','RING MOD','FILTER / LOW PASS','FILTER / HIGH PASS','FILTER / BAND PASS','FILTER / NOTCH','ORACLE / SLICE GRID','ORACLE / REVERSE TAPE','ORACLE / SPIN DOWN','ORACLE / TAPE DRIFT','ORACLE / METAL COMB','ORACLE / PULSE DUCK','ORACLE / PHASE SWEEP','ORACLE / GRAIN CLOUD','STRIP / SOFT CLIP','STRIP / WARM DRIVE','STRIP / EDGE DRIVE','ABYSSAL PRESSURE / OPEN WATER','ABYSSAL PRESSURE / STEEL HULL','ABYSSAL PRESSURE / GLASS TANK','ABYSSAL PRESSURE / INTAKE PIPE','ABYSSAL PRESSURE / CAVERN POOL'];
  const configs=Array.from({length:16},()=>[0,.5,.5,.5,.35,.4]);
  const stripTypes=new Set([20,21,22]);
  const underwaterTypes=new Set([23,24,25,26,27]);
  let track=0,slot=0,controls=[],root,stageLine,description;
  const channelLabels=['BLEND','INPUT DRIVE','TONE TILT','COMP THRESHOLD','COMP RATIO'];
  const genericLabels=['MIX','AMOUNT / RESONANCE','TONE / CUTOFF','RATE / DRIVE','FEEDBACK'];
  function readout(index,value,type){
    if(underwaterTypes.has(type))return index===0?Math.round(value*100)+'% wet':Math.round(value*100)+'%';
    if(!stripTypes.has(type))return Math.round(value*100)+'%';
    if(index===0)return Math.round(value*100)+'% wet';
    if(index===1)return '+'+(value*18).toFixed(1)+' dB';
    if(index===2)return ((value-.5)*12).toFixed(1)+' dB';
    if(index===3)return (-36+value*30).toFixed(1)+' dB';
    return (1.5+value*8.5).toFixed(1)+':1';
  }
  function sync(raw){
    if(typeof raw!=='string')return;
    const rows=raw.split('|').map(s=>s.split(',').map(Number));
    if(rows.length!==16||rows.some(a=>a.length!==6||a.some(v=>!Number.isFinite(v))))return;
    rows.forEach((a,i)=>configs[i]=a);
    if(root&&!root.contains(document.activeElement))refresh();
  }
  function refresh(){
    if(!root)return;
    const c=configs[track*4+slot],channel=stripTypes.has(c[0]),water=underwaterTypes.has(c[0]);
    controls.forEach((el,i)=>el.value=String(c[i]));
    root.classList.toggle('channel-strip-active',channel);
    if(stageLine){
      const flavour=['SOFT CLIP','WARM DRIVE','EDGE DRIVE'][c[0]-20]||'DRIVE';
      stageLine.textContent=channel?'STRIP  ›  INPUT COLOR  ›  TONE TILT  ›  '+flavour+'  ›  LINKED COMP':'INSERT EFFECT  ›  '+types[c[0]];
      description.textContent=channel?'Compact channel-strip approximation: input color, broad tone tilt and linked compression. These three drive curves are original DSP styles, not specific hardware models. Four inserts remain serial; place this in any slot.':water?'Depth filtering with a light vessel resonance, motion and bubble texture. The five container profiles are different filter and short-reflection behaviors, not convolution models.':'Select an effect, then shape its amount with the five controls below.';
    }
    root.querySelectorAll('[data-insert-control]').forEach((label,i)=>{
      const waterLabels=['WET','WATER DEPTH','PRESSURE / EQ','BUBBLE RATE','BUOYANCY'];
      const name=label.querySelector('strong');if(name)name.textContent=(channel?channelLabels:water?waterLabels:genericLabels)[i];
      const out=label.querySelector('output');if(out)out.textContent=readout(i,c[i+1],c[0]);
    });
  }
  function mount(host,send){
    if(!host)return;root=host;
    const el=(t,txt)=>{const n=document.createElement(t);if(txt!==undefined)n.textContent=txt;return n;};
    host.append(el('h3','Track inserts'));
    description=el('p','Four serial effects per instrument track, before the master returns.');host.append(description);
    function choose(label,options,change){
      const w=el('label',label),s=el('select');options.forEach((n,i)=>{const o=el('option',n);o.value=i;s.append(o);});
      s.onchange=()=>{change(Number(s.value));refresh();};w.append(s);host.append(w);return s;
    }
    choose('TRACK',['TRACK 1','TRACK 2','TRACK 3','TRACK 4'],n=>track=n);
    choose('INSERT',['FX 1','FX 2','FX 3','FX 4'],n=>slot=n);
    const type=choose('TYPE',types,n=>{const c=configs[track*4+slot];c[0]=n;send('insert_'+track+'_'+slot,c.join(','));});controls=[type];
    const strip=el('div');strip.className='channel-strip-console';host.append(strip);
    stageLine=el('strong','INSERT EFFECT');stageLine.className='channel-strip-flow';strip.append(stageLine);
    const stages=el('div');stages.className='channel-strip-stages';
    for(const name of ['INPUT','TONE','DYNAMICS','OUTPUT']){const badge=el('span',name);stages.append(badge);}strip.append(stages);
    for(let i=0;i<genericLabels.length;i++){
      const w=el('label');w.dataset.insertControl=String(i);const name=el('strong',genericLabels[i]),input=el('input'),out=el('output','50%');
      input.type='range';input.min=0;input.max=1;input.step=.01;w.append(name,input,out);strip.append(w);controls.push(input);
      input.addEventListener('input',()=>{
        const c=configs[track*4+slot];c[i+1]=Number(input.value);out.textContent=readout(i,c[i+1],c[0]);send('insert_'+track+'_'+slot,c.join(','));
      });
    }
    refresh();
  }
  window.aftertimeInserts={mount,sync};
})();
