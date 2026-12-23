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
          const options=key==='master_filter_mode'?['LOW PASS','HIGH PASS','BAND PASS','NOTCH']:key==='master_type'?['ROOM','HALL','PLATE','SPRING']:['FREE','SYNC'];
          options.forEach((name,j)=>{const o=document.createElement('option');o.value=String(j/(options.length-1));o.textContent=name;el.append(o);});
        }else{el.type='range';el.min=0;el.max=1;el.step=.01;}
        const output=document.createElement('output');label.append(el,output);grid.append(label);controls[key]={el,output,idx};
        el.addEventListener('input',()=>{send(key,Number(el.value));update(values);});
      });
    }
    function update(v){for(const [key,{el,output,idx}] of Object.entries(controls)){
      const val=Number(v[key]??({master_filter_cut:.95,master_filter_res:.1,master_filter_mode:0,master_filter_mix:0}[key]??0));
      if(key==='master_filter_mode'){el.value=String(Math.round(val*3)/3);output.textContent=['LOW PASS','HIGH PASS','BAND PASS','NOTCH'][Math.round(val*3)];}
      else if(key==='master_type'){el.value=String(Math.round(val*3)/3);output.textContent=['ROOM','HALL','PLATE','SPRING'][Math.round(val*3)];}
      else if(key==='master_sync'){el.value=String(Math.round(val));output.textContent=val>.5?'SYNC':'FREE';}
      else{el.value=val;output.textContent=Math.round(val*100)+'%';}
    }}
    update(values);return update;
  }
  window.aftertimeMasterFx={mount};
})();
