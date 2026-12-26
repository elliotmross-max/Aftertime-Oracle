(() => {
  'use strict';
  const storage='aftertime-video-midi-map-v1';
  let bindings=[],access=null,learning=null,learningChannel='*',targets=new Map(),root,status,list,device;
  const last=new Map();
  function save(){try{localStorage.setItem(storage,JSON.stringify(bindings));}catch(_){}}
  function report(s){if(status)status.textContent=s;}
  function collect(){
    targets.clear();
    const sections=[['Master / Audio FX',document.querySelector('.master-fx-panel')],
      ['Synth',document.getElementById('page-synth')],['Drums / Sequence',document.getElementById('page-sequence')],
      ['Video',document.getElementById('page-video')],['Preview',document.getElementById('quick-palette')],
      ['Gesture',document.querySelector('.canvas-map')],['Modulation',document.getElementById('page-matrix')]];
    for(const [section,parent] of sections){
      if(!parent)continue;
      const nodes=parent.querySelectorAll('input[type=range],input[type=checkbox],select,button');
      nodes.forEach((el,i)=>{
        if(root?.contains(el)||el.disabled)return;
        const id=section+':'+i;
        const label=el.getAttribute('aria-label')||el.closest('label')?.textContent||el.textContent||el.id||'Control';
        const name=section+' / '+label.replace(/\s+/g,' ').trim().slice(0,75)+' ('+(i+1)+')';
        targets.set(id,{type:'control',el,name});
      });
    }
    for(let pad=0;pad<88;pad++)targets.set('pad:audio:'+pad,{type:'pad',destination:'audio',pad,name:'MASTER FX / PAD '+String(pad+1).padStart(2,'0')});
    for(let pad=0;pad<128;pad++)targets.set('pad:visual:'+pad,{type:'pad',destination:'visual',pad,name:'VISUAL FX / PAD '+String(pad+1).padStart(3,'0')});
    for(let pad=0;pad<88;pad++)targets.set('pad:both:'+pad,{type:'pad',destination:'both',pad,name:'AUDIO + VISUAL / PAD '+String(pad+1).padStart(2,'0')});
  }
  function apply(id,value,rising){
    const target=targets.get(id);if(!target||!target.el.isConnected)return;
    const el=target.el;
    if(el.tagName==='BUTTON'){if(rising)el.click();return;}
    if(el.type==='checkbox'){
      const checked=value>=.5;if(el.checked!==checked){el.checked=checked;el.dispatchEvent(new Event('change',{bubbles:true}));}return;
    }
    if(el.tagName==='SELECT'){
      const opts=[...el.options].filter(o=>!o.disabled&&o.value!=='');
      if(!opts.length)return;el.value=opts[Math.min(opts.length-1,Math.floor(value*opts.length))].value;
      el.dispatchEvent(new Event('change',{bubbles:true}));return;
    }
    const min=Number(el.min||0),max=Number(el.max||100),step=Number(el.step)||1;
    const n=min+Math.round(value*(max-min)/step)*step;
    el.value=String(Math.max(min,Math.min(max,n)));el.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function receive(e){
    const [s,a,b]=e.data;if(s<0x80||s>=0xf0)return;
    const type=s&0xf0,channel=s&15;
    if(![0x80,0x90,0xb0,0xe0,0xd0].includes(type))return;
    const kind=type===0x80||type===0x90?'note':type===0xb0?'cc':type===0xe0?'bend':'pressure';
    const number=kind==='cc'||kind==='note'?a:0;
    const value=kind==='bend'?((a|(b<<7))/16383):kind==='pressure'?a/127:type===0x80?0:(b||0)/127;
    const noteOn=kind==='note'&&type===0x90&&(b||0)>0,noteOff=kind==='note'&&(type===0x80||(b||0)===0);
    const port=e.currentTarget?.id||e.target?.id||'';
    const key=[port,channel,kind,number].join('|'),prev=last.get(key)||0;last.set(key,value);
    if(learning){
      if(learningChannel!=='*'&&channel!==Number(learningChannel))return;
      const target=targets.get(learning);
      if(target?.type==='pad'&&kind!=='note'){report('FX pads need a MIDI note so press and release can gate the effect.');return;}
      if(value<=0||(kind==='note'&&!noteOn))return;
      bindings=bindings.filter(x=>x.target!==learning&&![x.port,x.channel,x.kind,x.number].every((v,i)=>v===[port,channel,kind,number][i]));
      bindings.push({target:learning,port,channel,kind,number});learning=null;save();refresh();report('Mapping saved.');return;
    }
    for(const m of bindings)if(m.port===port&&m.channel===channel&&m.kind===kind&&m.number===number){
      const target=targets.get(m.target);
      if(target?.type==='pad'){
        if(kind!=='note')continue;
        window.aftertimePerformance?.midiTrigger(target.destination,target.pad,noteOn,key,b||127);
      }else if(!noteOff)apply(m.target,value,prev<.5&&value>=.5);
    }
  }
  function connect(){
    for(const input of access.inputs.values())input.onmidimessage=receive;
    if(device)device.textContent=[...access.inputs.values()].filter(p=>p.state==='connected').map(p=>p.name||p.id).join(' · ')||'No MIDI inputs connected';
  }
  function refresh(){
    list.replaceChildren();
    for(const m of bindings){
      const row=document.createElement('div'),text=document.createElement('span'),remove=document.createElement('button');
      text.textContent=(targets.get(m.target)?.name||m.target)+' / '+m.kind.toUpperCase()+' '+m.number+' / CH '+(m.channel+1);
      remove.type='button';remove.textContent='REMOVE';remove.onclick=()=>{bindings=bindings.filter(x=>x!==m);save();refresh();};
      row.append(text,remove);list.append(row);
    }
    if(!bindings.length)list.textContent='No mappings yet.';
  }
  function mount(el){
    root=el;if(!root)return;
    try{bindings=JSON.parse(localStorage.getItem(storage)||'[]');if(!Array.isArray(bindings))bindings=[];}catch(_){bindings=[];}
    const enable=document.createElement('button');enable.type='button';enable.textContent='CONNECT MIDI';
    const select=document.createElement('select');select.setAttribute('aria-label','MIDI mapping target');
    const channel=document.createElement('select');channel.setAttribute('aria-label','MIDI channel to learn');
    const auto=document.createElement('option');auto.value='*';auto.textContent='AUTO / INCOMING CHANNEL';channel.append(auto);
    for(let i=0;i<16;i++){const o=document.createElement('option');o.value=String(i);o.textContent='CHANNEL '+(i+1);channel.append(o);}
    const learn=document.createElement('button');learn.type='button';learn.textContent='LEARN MIDI';
    status=document.createElement('small');status.textContent='Connect MIDI, choose a target, then move a controller.';
    device=document.createElement('small');list=document.createElement('div');list.className='midi-map-list';
    root.append(enable,channel,select,learn,status,device,list);
    collect();
    const controls=document.createElement('optgroup');controls.label='CC / CONTROL TARGETS';
    const audio=document.createElement('optgroup');audio.label='MASTER AUDIO FX / MOMENTARY PADS';
    const visual=document.createElement('optgroup');visual.label='VISUAL FX / MOMENTARY PADS';
    const both=document.createElement('optgroup');both.label='AUDIO + VISUAL / SAME MOMENTARY PAD';
    for(const [id,t] of targets){const o=document.createElement('option');o.value=id;o.textContent=t.name;
      if(t.type==='pad')(t.destination==='audio'?audio:t.destination==='visual'?visual:both).append(o);else controls.append(o);}
    select.append(controls,audio,visual,both);
    enable.onclick=async()=>{
      if(!navigator.requestMIDIAccess){report('Web MIDI requires a supported browser and secure context.');return;}
      try{access=await navigator.requestMIDIAccess({sysex:false});connect();access.onstatechange=connect;report('MIDI ready. USB devices and OS-exposed network MIDI are available.');}
      catch(_){report('MIDI access unavailable or permission denied.');}
    };
    learn.onclick=()=>{if(!access){report('Connect MIDI first.');return;}learning=select.value;learningChannel=channel.value;const target=targets.get(learning);
      report((target?.type==='pad'?'Press and hold a MIDI note, then release it for ':'Move a knob or press a control for ')+(target?.name||'this target')+(learningChannel==='*'?' / channel learned from input.':' / CH '+(Number(learningChannel)+1)+'.'));};
    refresh();
  }
  window.aftertimeVideoMidi={mount};
})();
