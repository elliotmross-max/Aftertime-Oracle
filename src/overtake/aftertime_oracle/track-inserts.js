(() => {
  const types=['OFF','DRIVE','LOW PASS','BIT CRUSH','DELAY','MULTIHEAD DELAY','CHORUS','RING MOD','FILTER / LOW PASS','FILTER / HIGH PASS','FILTER / BAND PASS','FILTER / NOTCH','ORACLE / SLICE GRID','ORACLE / REVERSE TAPE','ORACLE / SPIN DOWN','ORACLE / TAPE DRIFT','ORACLE / METAL COMB','ORACLE / PULSE DUCK','ORACLE / PHASE SWEEP','ORACLE / GRAIN CLOUD','STRIP / SOFT CLIP','STRIP / WARM DRIVE','STRIP / EDGE DRIVE','ABYSSAL PRESSURE / OPEN WATER','ABYSSAL PRESSURE / STEEL HULL','ABYSSAL PRESSURE / GLASS TANK','ABYSSAL PRESSURE / INTAKE PIPE','ABYSSAL PRESSURE / CAVERN POOL','ORACLE / BEAT REPEAT'];
  const configs=Array.from({length:16},()=>[0,.5,.5,.5,.35,.4]);
  const repeats=Array.from({length:16},()=>[.5,.5,0,.85,.2,.28,.5,.08,.1,0,0,.72,0]);
  const stripTypes=new Set([20,21,22]);
  const underwaterTypes=new Set([23,24,25,26,27]);
  const gridNames=['1/4','1/4T','1/8','1/8T','1/16','1/16T','1/32','1/32T','1/64'];
  const intervalNames=['1/4','1/2','1 BAR','2 BAR','4 BAR'];
  const repeatDefs=[
    {key:'grid',name:'GRID',kind:'enum',items:gridNames},
    {key:'interval',name:'INTERVAL',kind:'enum',items:intervalNames},
    {key:'offset',name:'OFFSET',kind:'steps',count:16,unit:'/16'},
    {key:'chance',name:'CHANCE',kind:'percent'},
    {key:'gate',name:'GATE',kind:'steps',count:64,unit:'/16'},
    {key:'decay',name:'REPEAT DECAY',kind:'percent'},
    {key:'pitch',name:'PITCH',kind:'pitch'},
    {key:'variation',name:'VARIATION',kind:'percent'},
    {key:'pitch_decay',name:'PITCH FALL',kind:'percent'},
    {key:'mode',name:'ROUTING',kind:'enum',items:['MIX','INSERT','GATE']},
    {key:'filter',name:'FILTER',kind:'enum',items:['OFF','LOW PASS','BAND PASS','HIGH PASS']},
    {key:'filter_freq',name:'FILTER FREQ',kind:'frequency'},
    {key:'manual',name:'MANUAL TRIGGER',kind:'enum',items:['OFF','HOLD']}
  ];
  let track=0,slot=0,controls=[],repeatControls=[],root,stageLine,description,strip,repeatPanel,repeatMix;
  const channelLabels=['BLEND','INPUT DRIVE','TONE TILT','COMP THRESHOLD','COMP RATIO'];
  const genericLabels=['MIX','AMOUNT / RESONANCE','TONE / CUTOFF','RATE / DRIVE','FEEDBACK'];
  function formatRepeat(def,value){
    if(def.kind==='enum')return def.items[Math.max(0,Math.min(def.items.length-1,Math.round(value*(def.items.length-1))))];
    if(def.kind==='steps')return (1+Math.round(value*(def.count-1)))+' '+def.unit;
    if(def.kind==='percent')return Math.round(value*100)+'%';
    if(def.kind==='pitch')return ((value-.5)*24).toFixed(0)+' ST';
    if(def.kind==='frequency')return Math.round(160+value*value*14500)+' HZ';
    return String(value);
  }
  function readout(index,value,type){
    if(underwaterTypes.has(type))return index===0?Math.round(value*100)+'% wet':Math.round(value*100)+'%';
    if(!stripTypes.has(type))return Math.round(value*100)+'%';
    if(index===0)return Math.round(value*100)+'% wet';
    if(index===1)return '+'+(value*18).toFixed(1)+' dB';
    if(index===2)return ((value-.5)*12).toFixed(1)+' dB';
    if(index===3)return (-36+value*30).toFixed(1)+' dB';
    return (1.5+value*8.5).toFixed(1)+':1';
  }
  function sync(raw,repeatRaw){
    if(typeof raw==='string'){
      const rows=raw.split('|').map(s=>s.split(',').map(Number));
      if(rows.length===16&&rows.every(a=>a.length===6&&a.every(Number.isFinite)))rows.forEach((a,i)=>configs[i]=a);
    }
    if(typeof repeatRaw==='string'){
      const rows=repeatRaw.split('|').map(s=>s.split(',').map(Number));
      if(rows.length===16&&rows.every(a=>a.length===13&&a.every(Number.isFinite)))rows.forEach((a,i)=>repeats[i]=a);
    }
    if(root&&!root.contains(document.activeElement))refresh();
  }
  function refresh(){
    if(!root)return;
    const index=track*4+slot,c=configs[index],repeat=repeats[index],channel=stripTypes.has(c[0]),water=underwaterTypes.has(c[0]),isRepeat=c[0]===28;
    controls.forEach((el,i)=>el.value=String(i===0?c[0]:c[i]));
    root.classList.toggle('channel-strip-active',channel);
    strip.hidden=isRepeat;repeatPanel.hidden=!isRepeat;
    if(stageLine){
      const flavour=['SOFT CLIP','WARM DRIVE','EDGE DRIVE'][c[0]-20]||'DRIVE';
      stageLine.textContent=channel?'STRIP  ›  INPUT COLOR  ›  TONE TILT  ›  '+flavour+'  ›  LINKED COMP':'INSERT EFFECT  ›  '+types[c[0]];
      description.textContent=isRepeat?'Tempo-locked slice repeat. Grid sets the captured slice; interval and gate shape its phrase. Chance, decay, pitch fall and filtering add movement.':channel?'Compact channel-strip approximation: input color, broad tone tilt and linked compression. These three drive curves are original DSP styles, not specific hardware models. Four inserts remain serial; place this in any slot.':water?'Depth filtering with a light vessel resonance, motion and bubble texture. The five container profiles are different filter and short-reflection behaviors, not convolution models.':'Select an effect, then shape its amount with the five controls below.';
    }
    root.querySelectorAll('[data-insert-control]').forEach((label,i)=>{
      const waterLabels=['WET','WATER DEPTH','PRESSURE / EQ','BUBBLE RATE','BUOYANCY'];
      const name=label.querySelector('strong');if(name)name.textContent=(channel?channelLabels:water?waterLabels:genericLabels)[i];
      const out=label.querySelector('output');if(out)out.textContent=readout(i,c[i+1],c[0]);
    });
    repeatControls.forEach((input,i)=>{
      const def=repeatDefs[i],v=repeat[i],label=input.parentNode;
      if(def.kind==='enum'){input.max=String(def.items.length-1);input.step='1';input.value=String(Math.round(v*(def.items.length-1)));}
      else if(def.kind==='steps'){input.max=String(def.count-1);input.step='1';input.value=String(Math.round(v*(def.count-1)));}
      else {input.max='1';input.step='.01';input.value=String(v);}
      const output=label.querySelector('output');if(output)output.textContent=formatRepeat(def,v);
    });
    if(repeatMix){repeatMix.value=String(c[1]);repeatMix.parentNode.querySelector('output').textContent=Math.round(c[1]*100)+'%';}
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
    strip=el('div');strip.className='channel-strip-console';host.append(strip);
    stageLine=el('strong','INSERT EFFECT');stageLine.className='channel-strip-flow';strip.append(stageLine);
    const stages=el('div');stages.className='channel-strip-stages';
    for(const name of ['INPUT','TONE','DYNAMICS','OUTPUT']){const badge=el('span',name);stages.append(badge);}strip.append(stages);
    for(let i=0;i<genericLabels.length;i++){
      const w=el('label');w.dataset.insertControl=String(i);const name=el('strong',genericLabels[i]),input=el('input'),out=el('output','50%');
      input.type='range';input.min=0;input.max=1;input.step=.01;w.append(name,input,out);strip.append(w);controls.push(input);
      input.addEventListener('input',()=>{const c=configs[track*4+slot];c[i+1]=Number(input.value);out.textContent=readout(i,c[i+1],c[0]);send('insert_'+track+'_'+slot,c.join(','));});
    }
    repeatPanel=el('div');repeatPanel.className='beat-repeat-console';repeatPanel.hidden=true;host.append(repeatPanel);
    const repeatHeading=el('strong','CLOCK / REPEAT / TONE');repeatHeading.className='beat-repeat-heading';repeatPanel.append(repeatHeading);
    const mixLabel=el('label');mixLabel.className='beat-repeat-wet';mixLabel.append(el('strong','WET'));repeatMix=el('input');repeatMix.type='range';repeatMix.min=0;repeatMix.max=1;repeatMix.step=.01;const mixOutput=el('output','50%');mixLabel.append(repeatMix,mixOutput);repeatPanel.append(mixLabel);
    repeatMix.addEventListener('input',()=>{const c=configs[track*4+slot];c[1]=Number(repeatMix.value);mixOutput.textContent=Math.round(c[1]*100)+'%';send('insert_'+track+'_'+slot,c.join(','));});
    const grid=el('div');grid.className='beat-repeat-grid';repeatPanel.append(grid);
    repeatDefs.forEach((def,i)=>{
      const w=el('label');w.className='beat-repeat-control';w.dataset.repeatField=def.key;
      const name=el('strong',def.name),input=el('input'),out=el('output','');input.type='range';input.min=0;input.max=def.kind==='enum'?String(def.items.length-1):def.kind==='steps'?String(def.count-1):1;input.step=(def.kind==='enum'||def.kind==='steps')?'1':'.01';
      w.append(name,input,out);grid.append(w);repeatControls.push(input);
      input.addEventListener('input',()=>{
        const repeat=repeats[track*4+slot];let value=Number(input.value);
        if(def.kind==='enum')value/=def.items.length-1;else if(def.kind==='steps')value/=(def.count-1);
        repeat[i]=value;out.textContent=formatRepeat(def,value);send('insert_repeat_'+track+'_'+slot,repeat.join(','));
      });
    });
    refresh();
  }
  window.aftertimeInserts={mount,sync};
})();
