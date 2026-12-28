/* Dedicated, embedded control surfaces for Moongriffin modules. The two synth
   profiles address Aftertime's current voice engine; MooniVibe and Gematria
   address the two existing composite return buses. */
(() => {
  'use strict';

  const lfoTargets=['Off','Filter cutoff','FM depth','Pulse / shape width','Drive','Drum tune','Color','Warp','Motion','FX return','Field intensity','Image echo','Color + cutoff','Warp + FM','Motion + FX','Global video FX','Table X','Table Y','Table mix','Orbit depth','Osc 2 mix','Spread','Table XY','Color + motion','Waveform scan'];
  const profiles={
    moonds800:{title:'MOON DS800',kind:'synth',origin:'POLY SYNTH CONTROL PROFILE',
      note:'This panel controls the selected Aftertime Oracle synth track. The DS800 DSP engine itself is not loaded by this build.',
      pages:[
        ['MAIN / PERFORMANCE', [['level','Voice level'],['cutoff','Ladder cutoff'],['resonance','Resonance'],['waveform','Oscillator shape',['Sine','Saw','Pulse','Triangle']],['sub','Sub level'],['noise','Noise level'],['osc2_mix','Oscillator 2 level'],['spread','Stereo spread']]],
        ['OSC 1', [['waveform','Waveform',['Sine','Saw','Pulse','Triangle']],['pulse_width','Pulse width'],['drive','Wavefolder / drive'],['sub','Sub level'],['fm_depth','FM amount'],['fm_ratio','FM ratio'],['noise','Noise level'],['level','Output level']]],
        ['OSC 2', [['osc2_shape','Waveform',['Sine','Triangle','Saw','Pulse']],['osc2_mix','Oscillator 2 level'],['osc2_interval','Interval',['Unison','Fifth','Octave','Oct + fifth','Two octaves']],['osc2_semitones','Semitone offset',-24,24,1],['osc2_width','Pulse width'],['fm_depth','FM amount'],['fifth','Fifth balance'],['spread','Stereo spread']]],
        ['FILTER', [['cutoff','Filter cutoff'],['resonance','Resonance'],['synth_filter_mode','Filter circuit',['GEN LP','GEN BP','GEN HP','GEN NOTCH','2045 LP24','BP+','NOTCH+','BANDSTOP+']],['filter_env','Envelope amount'],['filter_decay','Envelope decay'],['drive','Input drive'],['velocity','Velocity response'],['fm_depth','FM amount']]],
        ['AMP', [['attack','Attack'],['decay','Decay'],['sustain','Sustain'],['release','Release'],['level','Voice level'],['velocity','Velocity response'],['spread','Stereo spread'],['sub','Sub level']]],
        ['LFO 1', [['lfo1_rate','Rate'],['lfo1_depth','Depth'],['lfo1_shape','Waveform',['Sine','Triangle','Saw','Square']],['lfo1_target','Destination',lfoTargets],['lfo1_sync','Tempo sync',['Free','Sync']],['vibrato','Vibrato depth'],['fifth','Fifth balance'],['cutoff','Filter cutoff']]],
        ['LFO 2', [['lfo2_rate','Rate'],['lfo2_depth','Depth'],['lfo2_shape','Waveform',['Sine','Triangle','Saw','Square']],['lfo2_target','Destination',lfoTargets],['lfo2_sync','Tempo sync',['Free','Sync']],['fm_depth','FM amount'],['pulse_width','Pulse width'],['resonance','Resonance']]]
      ]},
    dubstarmoonicon:{title:'DUBSTAR MOONICON',kind:'synth',origin:'SUBHARMONIC SYNTH CONTROL PROFILE',
      note:'This panel controls the selected Aftertime Oracle synth track. The DubStarMooniCon divider-oscillator DSP engine itself is not loaded by this build.',
      pages:[
        ['VOICE', [['level','Voice level'],['waveform','Oscillator 1 shape',['Sine','Saw','Pulse','Triangle']],['osc2_shape','Oscillator 2 shape',['Sine','Saw','Pulse','Triangle']],['osc2_mix','Oscillator 2 level'],['sub','Sub level'],['fifth','Fifth balance'],['spread','Stereo spread'],['drive','Drive']]],
        ['OSC 1', [['waveform','Waveform',['Sine','Saw','Pulse','Triangle']],['pulse_width','Pulse width'],['sub','Sub level'],['fifth','Fifth balance'],['fm_depth','FM amount'],['fm_ratio','FM ratio'],['noise','Noise level'],['level','Voice level']]],
        ['OSC 2 / INTERVAL', [['osc2_shape','Waveform',['Sine','Triangle','Saw','Pulse']],['osc2_interval','Interval',['Unison','Fifth','Octave','Oct + fifth','Two octaves']],['osc2_semitones','Semitone offset',-24,24,1],['osc2_mix','Oscillator 2 level'],['osc2_width','Pulse width'],['fifth','Fifth balance'],['sub','Sub level'],['spread','Stereo spread']]],
        ['FILTER', [['cutoff','Filter cutoff'],['resonance','Resonance'],['synth_filter_mode','Filter circuit',['GEN LP','GEN BP','GEN HP','GEN NOTCH','2045 LP24','BP+','NOTCH+','BANDSTOP+']],['filter_env','Envelope amount'],['filter_decay','Envelope decay'],['velocity','Velocity response'],['drive','Input drive'],['attack','Filter attack']]],
        ['ENVELOPE', [['attack','Attack'],['decay','Decay'],['sustain','Sustain'],['release','Release'],['filter_env','Filter envelope amount'],['filter_decay','Filter envelope decay'],['velocity','Velocity response'],['level','Voice level']]],
        ['MOTION', [['lfo1_rate','LFO 1 rate'],['lfo1_depth','LFO 1 depth'],['lfo1_shape','LFO 1 shape',['Sine','Triangle','Saw','Square']],['lfo1_target','LFO 1 destination',lfoTargets],['lfo2_rate','LFO 2 rate'],['lfo2_depth','LFO 2 depth'],['lfo2_shape','LFO 2 shape',['Sine','Triangle','Saw','Square']],['lfo2_target','LFO 2 destination',lfoTargets]]]
      ]},
    moonivibe:{title:'MOONIVIBE',kind:'effect',origin:'STEREO PHASE / RETURN CONTROL',
      note:'Controls MooniVibe inside the selected shared return. Oracle echo controls remain available here because the return is a serial composite chain.',
      pages:[
        ['SWEEP', [['c0','Vibe depth / blend'],['c2','Lamp LFO speed'],['q1','Return level'],['q2','Echo division'],['q3','Echo feedback'],['q7','Echo tone'],['q8','Stereo width'],['c1','Gematria chamber blend']]],
        ['RETURN', [['q4','Grain size'],['q5','Pitch interval'],['q6','Scatter'],['q2','Echo division'],['q3','Feedback'],['q7','Tone'],['q8','Width'],['q1','Return level']]]
      ]},
    gematria:{title:'GEMATRIA',kind:'effect',origin:'CHAMBER / RETURN CONTROL',
      note:'Controls Gematria reverb blend and the shared Oracle return feeding it. The 48-control standalone Gematria UI/DSP is not fully ported into this build.',
      pages:[
        ['CHAMBER', [['c1','Chamber blend / decay'],['q1','Return level'],['q2','Echo division'],['q3','Feedback'],['q7','Tone'],['q8','Stereo width'],['q6','Scatter'],['q4','Grain size']]],
        ['PULSE / ECHO', [['q2','Clock division'],['q3','Feedback'],['q4','Grain size'],['q5','Pitch interval'],['q6','Scatter'],['q7','Tone'],['q8','Stereo width'],['q1','Return level']]]
      ]}
  };
  const synthProfiles=Object.keys(profiles).filter(k=>profiles[k].kind==='synth');
  let host=null,bridge=null,active='moonds800',activePage=0,bus=0,returnState=[[0,.65,.5,.55,.45,.5,.65,.7,.7],[2,.55,.35,.48,.35,.5,.4,.8,.8]],colorState=[[.35,.25,.35],[.35,.25,.35]],root=null,lastSignature='',studioVault=null;
  const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number(v)||0));
  const spec=def=>{const [key,label,third,a,b,c]=def;return {key,label,options:Array.isArray(third)?third:null,min:Array.isArray(third)?0:(typeof third==='number'?third:0),max:Array.isArray(third)?1:(typeof a==='number'?a:1),step:Array.isArray(third)?(typeof a==='number'?a:.01):(typeof b==='number'?b:.01),indexDivisor:Array.isArray(third)?Math.max(1,third.length-1):1};};
  const parseRows=(value,count,size,fallback)=>{
    if(typeof value!=='string')return fallback;
    const rows=value.split('|').map(s=>s.split(',').map(Number));
    return rows.length===count&&rows.every(r=>r.length===size&&r.every(Number.isFinite))?rows:fallback;
  };
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  function sendReturn(){bridge?.send('oracle_return_'+bus,returnState[bus].join(','));bridge?.send('oracle_color_'+bus,colorState[bus].join(','));}
  function setValue(def,value){
    const {key,options,min,max,indexDivisor}=spec(def);
    if(key[0]==='c'){
      const ix=Number(key.slice(1));colorState[bus][ix]=clamp(value);sendReturn();
    }else if(key[0]==='q'){
      const ix=Number(key.slice(1));returnState[bus][ix]=ix===0?Math.round(clamp(value,0,3)):clamp(value,min,max);sendReturn();
    }else{
      const v=Number(value),integerEnum=key==='waveform'||/^lfo[12]_(shape|target|sync)$/.test(key);
      const mapped=options&&!integerEnum?clamp(v/indexDivisor):v;
      bridge?.send(key,options?Math.round(mapped):clamp(v,min,max));
    }
  }
  function getValue(def,values){
    const {key,options,min,max,indexDivisor}=spec(def);
    if(key[0]==='c')return colorState[bus][Number(key.slice(1))]||0;
    if(key[0]==='q')return returnState[bus][Number(key.slice(1))]||0;
    const v=Number(values?.[key]);if(!Number.isFinite(v))return 0;
    const integerEnum=key==='waveform'||/^lfo[12]_(shape|target|sync)$/.test(key);
    if(options&&integerEnum)return Math.max(0,Math.min(options.length-1,Math.round(v)));
    return options?Math.round(clamp(v)*indexDivisor):clamp(v,min,max);
  }
  function render(){
    if(!root||!bridge)return;
    const profile=profiles[active];root.replaceChildren();root.dataset.active=active;
    const header=el('header');header.className='module-desk-heading';
    const titleWrap=el('div'),eyebrow=el('p',profile.origin),title=el('h2',profile.title),status=el('p',profile.note);eyebrow.className='eyebrow';status.className='module-profile-note';titleWrap.append(eyebrow,title,status);
    const pop=el('button','POP OUT ↗');pop.type='button';pop.className='module-popout';pop.dataset.modulePopout=active;
    pop.title='Open this control surface in a separate resizable browser window';
    pop.onclick=()=>openPopout(active);
    header.append(titleWrap,pop);root.append(header);
    const selector=el('div');selector.className='module-profile-groups';selector.setAttribute('aria-label','Module control surfaces');
    for(const [kind,label] of [['synth','SYNTH INSTRUMENTS'],['effect','AUDIO EFFECTS']]){
      const group=el('details');group.className='module-profile-group';group.open=true;
      const summary=el('summary',label);group.append(summary);
      const buttons=el('nav');buttons.className='module-profile-tabs';buttons.setAttribute('aria-label',label);
      for(const id of Object.keys(profiles).filter(key=>profiles[key].kind===kind)){
        const b=el('button',profiles[id].title);b.type='button';b.dataset.profile=id;b.classList.toggle('active',id===active);b.setAttribute('aria-pressed',String(id===active));
        b.onclick=()=>{active=id;activePage=0;render();};buttons.append(b);
      }
      group.append(buttons);selector.append(group);
    }
    root.append(selector);
    const pageNav=el('nav');pageNav.className='module-section-tabs';pageNav.setAttribute('aria-label',profile.title+' sections');
    profile.pages.forEach((page,i)=>{const b=el('button',page[0]);b.type='button';b.classList.toggle('active',i===activePage);b.setAttribute('aria-pressed',String(i===activePage));b.onclick=()=>{activePage=i;render();};pageNav.append(b);});
    root.append(pageNav);
    if(profile.kind==='effect'){
      const row=el('label','RETURN BUS '),select=el('select');
      [['0','A'],['1','B']].forEach(([value,label])=>{const option=el('option',label);option.value=value;select.append(option);});
      select.value=String(bus);select.onchange=()=>{bus=Number(select.value);render();};row.append(select);root.append(row);
    }
    const bank=profile.pages[activePage],grid=el('div');grid.className='module-control-grid';
    for(const def of bank[1]){
      const {key,label,options,min,max,step}=spec(def);const card=el('label');card.className='module-control';
      const top=el('span',label);top.className='module-control-label';card.append(top);
      if(options){
        const select=el('select');options.forEach((name,i)=>{const o=el('option',name);o.value=String(i);select.append(o);});
        select.value=String(Math.round(getValue(def,bridge.values)));select.onchange=()=>setValue(def,select.value);card.append(select);
      }else{
        const row=el('span');row.className='module-range-row';const input=el('input'),out=el('output');input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(getValue(def,bridge.values));
        out.value=key==='osc2_semitones'?String(Math.round(Number(input.value)))+' st':Math.round(Number(input.value)*100)+'%';out.textContent=out.value;
        input.oninput=()=>{const v=Number(input.value);out.value=key==='osc2_semitones'?String(Math.round(v))+' st':Math.round(v*100)+'%';out.textContent=out.value;setValue(def,v);};
        row.append(input,out);card.append(row);
      }
      grid.append(card);
    }
    root.append(grid);
    const foot=el('p',profile.kind==='synth'?'The active track, its sequence and parameter locks remain shared with the main Aftertime Studio.':'The selected return bus and its track sends remain shared with the main Aftertime Studio.');
    foot.className='module-desk-footnote';root.append(foot);
    updateTrackStatus();
    if(studioVault?.root)root.append(studioVault.root);
    lastSignature=signature(bridge.values);
  }
  function signature(values){
    const profile=profiles[active],parts=[active,activePage,bus,values?.track_select,values?.rack_types];
    profile.pages[activePage][1].forEach(def=>parts.push(getValue(def,values)));
    return parts.join('|');
  }
  function updateTrackStatus(){
    if(!root)return;
    const profile=profiles[active];const track=Number(bridge?.values?.track_select)||0;const types=String(bridge?.values?.rack_types||'SSDD');
    const activeType=types[track]||'S';const previous=root.querySelector('.module-track-status');previous?.remove();
    if(profile.kind!=='synth')return;
    const p=el('p',`TRACK ${track+1} · ${activeType==='D'?'DRUM TRACK — SYNTH PARAMETERS WILL NOT SOUND HERE':'AFTERTIME SYNTH'} `);p.className='module-track-status';root.append(p);
  }
  function openPopout(id){
    const url=new URL(window.location.href);url.searchParams.set('modulePanel',id);url.searchParams.delete('capture');url.searchParams.delete('previewChannel');
    const name='aftertime-module-'+id;
    let win=null;try{win=window.open(url.href,name,'popup=yes,width=1120,height=820,resizable=yes,scrollbars=yes');}catch(_){win=null;}
    if(win){win.focus();return;}
    let dialog=document.querySelector('#module-popout-fallback');
    if(!dialog){dialog=el('dialog');dialog.id='module-popout-fallback';dialog.className='module-popout-fallback';const p=el('p','The browser blocked the pop-out. Open the same live control surface in a new tab, then use the browser menu to move it to another window.');const link=el('a','OPEN MODULE TAB');link.target='_blank';link.rel='opener';const close=el('button','CLOSE');close.type='button';close.onclick=()=>dialog.close();dialog.append(p,link,close);document.body.append(dialog);}
    dialog.querySelector('a').href=url.href;dialog.showModal();
  }
  function sync(values){
    if(!root||!values)return;
    studioVault?.sync?.(values);
    returnState=parseRows(values.oracle_returns,2,9,returnState);
    colorState=parseRows(values.oracle_colors,2,3,colorState);
    if(root.contains(document.activeElement))return;
    const next=signature(values);if(next===lastSignature)return;
    render();
  }
  function mount(){
    host=document.getElementById('module-panels');if(!host)return;
    root=host;bridge=window.aftertimeModuleBridge;if(!bridge)return;
    studioVault=window.aftertimeStudioGearLibrary?.mount?.(bridge)||null;
    const requested=new URLSearchParams(window.location.search).get('modulePanel');
    if(requested&&profiles[requested]){active=requested;document.body.classList.add('module-interface-popout');bridge.openPage('modules');}
    render();sync(bridge.values);
    if(requested&&profiles[requested]){
      document.title='AFTERTIME ORACLE — '+profiles[requested].title;
      document.querySelectorAll('.studio-pages [data-page]').forEach(button=>button.hidden=button.dataset.page!=='modules');
      const heading=el('header');heading.className='module-popout-heading';const label=el('strong',profiles[requested].title+' · LIVE CONTROL SURFACE');const close=el('button','CLOSE WINDOW');close.type='button';close.onclick=()=>window.close();heading.append(label,close);root.before(heading);
    }
  }
  window.aftertimeModulePanels={mount,sync,profiles};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
