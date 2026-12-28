(() => {
  'use strict';
  const banks=[
    ['PRE-FX MASTER FILTER',['master_filter_cut','master_filter_res','master_filter_mode','master_filter_mix'],['CUTOFF','RESONANCE','MODE','MIX']],
    ['MASTER ECHO',['master_echo','master_time','master_feedback','master_tone','master_width','master_sync','master_drive','master_to_space'],
      ['RETURN','TIME / DIVISION','FEEDBACK','TONE','CROSSFEED','TEMPO SYNC','SATURATION','TO SPACE']],
    ['GEMATRIA SPACE',['master_space','master_type','master_decay','master_low','master_treble','master_predelay','master_diffusion','master_spread'],
      ['RETURN','ROOM TYPE','DECAY','BASS DECAY','TREBLE','PREDELAY','DIFFUSION','WIDTH']]
  ];
  const defaults=[.12,.38,.35,.6,.75,0,.1,.15,.16,0,.38,.5,.5,.04,.8,.75];
  function mount(root,values,send){
    if(!root)return;
    const controls={};
    for(const [title,keys,labels] of banks){
      const titleEl=document.createElement('h3');titleEl.textContent=title;root.append(titleEl);
      const grid=document.createElement('div');grid.className='global-fx-grid';root.append(grid);
      keys.forEach((key,i)=>{
        const label=document.createElement('label');label.textContent=labels[i];const idx=key;
        const el=document.createElement(key==='master_type'||key==='master_sync'||key==='master_filter_mode'?'select':'input');
        if(key==='master_type'||key==='master_sync'||key==='master_filter_mode'){
          const options=key==='master_filter_mode'?['GEN LP','GEN BP','GEN HP','GEN NOTCH','2045 LP24','BP+','NOTCH+','BANDSTOP+']:key==='master_type'?['ROOM','HALL','PLATE','SPRING']:['FREE','SYNC'];
          options.forEach((name,j)=>{const o=document.createElement('option');o.value=String(j/(options.length-1));o.textContent=name;el.append(o);});
        }else{el.type='range';el.min=0;el.max=1;el.step=.01;}
        const output=document.createElement('output');label.append(el,output);grid.append(label);controls[key]={el,output,idx};
        el.addEventListener('input',()=>{send(key,Number(el.value));update(values);});
      });
    }
    function update(v){for(const [key,{el,output,idx}] of Object.entries(controls)){
      const val=Number(v[key]??({master_filter_cut:.95,master_filter_res:.1,master_filter_mode:0,master_filter_mix:0}[key]??0));
      if(key==='master_filter_mode'){el.value=String(Math.round(val*7)/7);output.textContent=['GEN LP','GEN BP','GEN HP','GEN NOTCH','2045 LP24','BP+','NOTCH+','BANDSTOP+'][Math.round(val*7)];}
      else if(key==='master_type'){el.value=String(Math.round(val*3)/3);output.textContent=['ROOM','HALL','PLATE','SPRING'][Math.round(val*3)];}
      else if(key==='master_sync'){el.value=String(Math.round(val));output.textContent=val>.5?'SYNC':'FREE';}
      else{el.value=val;output.textContent=Math.round(val*100)+'%';}
    }}
    update(values);return update;
  }
  function mountQuick(root,values,send){
    if(!root)return()=>{};
    root.replaceChildren();
    const title=document.createElement('h3');title.textContent='DJ MASTER FILTER';root.append(title);
    const note=document.createElement('p');note.className='source-note';note.textContent='Mixer page K5–K8 on Move. Eight filter responses, cutoff, resonance and bypass.';root.append(note);
    const grid=document.createElement('div');grid.className='global-fx-grid dj-filter-grid';root.append(grid);
    const controls={};
    for(const [key,label] of [['master_filter_cut','CUTOFF'],['master_filter_res','RESONANCE']]){
      const wrap=document.createElement('label');wrap.textContent=label;
      const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.01;
      const output=document.createElement('output');wrap.append(input,output);grid.append(wrap);controls[key]={input,output};
      input.addEventListener('input',()=>{send(key,Number(input.value));update(values);});
    }
    const modeWrap=document.createElement('label');modeWrap.textContent='FILTER TYPE';
    const mode=document.createElement('select');['GEN LP','GEN BP','GEN HP','GEN NOTCH','2045 LP24','BP+','NOTCH+','BANDSTOP+'].forEach((name,i)=>{const o=document.createElement('option');o.value=String(i/7);o.textContent=name;mode.append(o);});
    modeWrap.append(mode);grid.append(modeWrap);controls.master_filter_mode={input:mode};
    mode.addEventListener('change',()=>{send('master_filter_mode',Number(mode.value));update(values);});
    const toggle=document.createElement('button');toggle.type='button';toggle.className='button secondary';toggle.setAttribute('aria-label','Toggle master filter');grid.append(toggle);
    toggle.addEventListener('click',()=>{send('master_filter_mix',Number(values.master_filter_mix||0)>.5?0:1);update(values);});
    function update(v){
      for(const key of ['master_filter_cut','master_filter_res']){
        const c=controls[key],value=Number(v[key]??(key==='master_filter_cut'?.95:.1));
        c.input.value=value;c.output.textContent=Math.round(value*100)+'%';
      }
      const modeValue=Number(v.master_filter_mode||0),mix=Number(v.master_filter_mix||0);
      mode.value=String(Math.round(modeValue*7)/7);toggle.textContent=mix>.5?'FILTER ON · CLICK TO BYPASS':'FILTER BYPASSED · CLICK TO ENGAGE';toggle.classList.toggle('active',mix>.5);toggle.setAttribute('aria-pressed',String(mix>.5));
    }
    update(values);return update;
  }
  window.aftertimeMasterFx={mount,mountQuick};
})();
