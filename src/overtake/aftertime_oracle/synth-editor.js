(() => {
  'use strict';
  const pages=window.aftertimeSynthPages;
  const banks=Object.fromEntries(pages.map(p=>[p.name,p.keys]));
  const enums={
    waveform:['Sine','Triangle','Saw','Pulse'],
    osc2_shape:['Sine','Triangle','Saw','Pulse'],
    osc2_interval:['Unison','Fifth','Octave','Oct + fifth','Two octaves'],
    orbit_shape:['Circle','Figure 8','Diagonal','Lissajous'],
    orbit_sync:['Free rate','Tempo sync'],
    lfo1_shape:['Sine','Triangle','Saw','Pulse'],lfo2_shape:['Sine','Triangle','Saw','Pulse'],
    lfo1_target:['Off','Filter cutoff','FM depth','Pulse / shape width','Drive','Drum tune','Color','Warp','Motion','FX return','Field intensity','Image echo','Color + cutoff','Warp + FM','Motion + FX','Global video FX','Table X','Table Y','Table mix','Orbit depth','Osc 2 mix','Spread','Table XY','Color + motion','Waveform scan'],
    lfo2_target:['Off','Filter cutoff','FM depth','Pulse / shape width','Drive','Drum tune','Color','Warp','Motion','FX return','Field intensity','Image echo','Color + cutoff','Warp + FM','Motion + FX','Global video FX','Table X','Table Y','Table mix','Orbit depth','Osc 2 mix','Spread','Table XY','Color + motion','Waveform scan']
  };
  const labels={semitone_mode:'Enable chromatic tuning',osc2_semitones:'Osc 2 semitones',lfo1_rate:'LFO 1 rate',lfo1_depth:'LFO 1 depth',lfo1_target:'LFO 1 target',lfo1_shape:'LFO 1 shape',lfo2_rate:'LFO 2 rate',lfo2_depth:'LFO 2 depth',lfo2_target:'LFO 2 target',lfo2_shape:'LFO 2 shape',waveform:'Oscillator 1',osc2_shape:'Oscillator 2',osc2_interval:'Osc 2 interval',
    osc2_mix:'Osc 2 mix',osc2_width:'Osc 2 pulse width',pulse_width:'Osc 1 pulse width',
    spectral_mix:'Spectral mix',spectral_x:'Scan position',spectral_y:'Harmonic tilt',spectral_motion:'Scan motion',spectral_rate:'Scan rate',
    table_mix:'Wavetable mix',table_x:'Table X',table_y:'Table Y',orbit_depth:'Orbit depth',
    orbit_rate:'Orbit rate',orbit_shape:'Orbit path',orbit_sync:'Orbit clock',cutoff:'Ladder cutoff',resonance:'Ladder resonance',
    filter_env:'Filter envelope',filter_decay:'Filter decay',fm_depth:'FM depth',fm_ratio:'FM ratio',
    sub:'Sub oscillator',fifth:'Fifth layer',noise:'Noise',drive:'Drive',vibrato:'Vibrato',
    attack:'Attack',decay:'Decay',sustain:'Sustain',release:'Release',velocity:'Velocity response',
    spread:'Stereo spread',level:'Output level',fx_delay:'Delay time',fx_feedback:'Feedback',
    fx_space:'Room',fx_mix:'FX return',fx_crush:'Crush',synth_send:'Synth send',drum_send:'Drum send',
    intensity:'Field gain',warp:'Image warp',blend:'Image blend',trail:'Persistence',motion:'Motion',
    echo:'Image echo',hue:'Spectral offset',brightness:'Trace brightness'};
  const integerEnum=key=>key==='waveform'||key==='orbit_sync'||/^lfo[12]_(target|shape)$/.test(key);
  const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
  function index(key,v){return integerEnum(key)?Math.max(0,Math.min(enums[key].length-1,Math.round(Number(v)||0))):Math.round(clamp(v)*(enums[key].length-1));}
  function format(key,v){
    if(key==='semitone_mode')return Number(v)?'ON':'OFF';
    if(key==='osc2_semitones')return (v>0?'+':'')+Math.round(v)+' st';
    if(enums[key])return enums[key][index(key,v)];
    if(key==='fm_ratio')return (0.25+clamp(v)*7.75).toFixed(2)+'×';
    if(key==='attack')return Math.round(4+clamp(v)*1200)+' ms';
    if(key==='decay')return Math.round(40+clamp(v)*2000)+' ms';
    if(key==='release')return (0.06+clamp(v)*4).toFixed(2)+' s';
    if(key==='filter_decay')return (0.025+clamp(v)*2).toFixed(2)+' s';
    return Math.round(clamp(v)*100)+'%';
  }
  function mount({tabs,controls,modulation,values,send,onBank}){
    let bank=pages[0].name,rows=[],visuals,activeTrack;
    const get=k=>{
      const live=window.aftertimeLiveDisplay;
      if(live?.running&&Object.prototype.hasOwnProperty.call(live.locks,k))return k==='waveform'?Math.round(live.locks[k]*3):live.locks[k];
      return k==='waveform'?Number(values.waveform_id)||0:Number(values[k])||0;
    };
    function change(k,v){if(k==='waveform')values.waveform_id=v;else values[k]=v;send(k,v);update();}
    function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
    function canvas(label){
      const box=element('div','synth-visual');box.append(element('small','',label));
      const c=element('canvas');c.width=440;c.height=120;box.append(c);visuals.append(box);return c;
    }
    function draw(){
      if(!visuals)return;
      for(const c of controls.querySelectorAll('.synth-visual canvas')){
        const ctx=c.getContext('2d');if(!ctx)continue;
        const w=c.width,h=c.height;ctx.clearRect(0,0,w,h);ctx.strokeStyle='#243c3c';ctx.lineWidth=1;
        for(let x=0;x<w;x+=22){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
        for(let y=0;y<h;y+=20){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
        ctx.strokeStyle='#69d8cf';ctx.lineWidth=2;ctx.beginPath();
        if(c.dataset.kind==='envelope'){
          const a=20+get('attack')*85,d=15+get('decay')*80,r=15+get('release')*85;
          const points=[[8,h-10],[8+a,10],[8+a+d,h-10-get('sustain')*(h-20)],[w-r-8,h-10-get('sustain')*(h-20)],[w-8,h-10]];
          points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
        }else if(c.dataset.kind==='filter'){
          const cutoff=20*Math.pow(900,clamp(get('cutoff'))),k=4.25*clamp(get('resonance'));
          for(let x=0;x<w;x++){
            const hz=20*Math.pow(1000,x/(w-1)),r=hz/cutoff;
            // Small-signal analog four-pole response with feedback.
            const re=1-6*r*r+r*r*r*r,im=4*r-4*r*r*r;
            const mag=1/Math.sqrt((re+k)*(re+k)+im*im);
            const db=Math.max(-36,Math.min(6,20*Math.log10(Math.max(.00001,mag))));
            const y=8+(6-db)/42*(h-16);if(!x)ctx.moveTo(x,y);else ctx.lineTo(x,y);
          }
        }else if(c.dataset.kind==='table'){
          const waves=window.aftertimeAkwfSamples||[],x=clamp(get('table_x'))*7,y=clamp(get('table_y'))*3;
          const xi=Math.floor(x),yi=Math.floor(y),x2=Math.min(7,xi+1),y2=Math.min(3,yi+1),fx=x-xi,fy=y-yi;
          for(let i=0;i<w;i++){
            const pos=i/(w-1)*128,at=Math.floor(pos)%128,next=(at+1)%128,f=pos-Math.floor(pos);
            const read=n=>waves[n]?waves[n][at]*(1-f)+waves[n][next]*f:0;
            const a=read(xi*4+yi)*(1-fy)+read(xi*4+y2)*fy;
            const b=read(x2*4+yi)*(1-fy)+read(x2*4+y2)*fy;
            const yy=h/2-(a*(1-fx)+b*fx)*(h/2-12);
            i?ctx.lineTo(i,yy):ctx.moveTo(i,yy);
          }
        }else{
          const second=c.dataset.kind==='osc2',shape=second?index('osc2_shape',get('osc2_shape')):index('waveform',get('waveform')),width=Math.max(.08,Math.min(.92,get(second?'osc2_width':'pulse_width')));
          for(let x=0;x<w;x++){const p=(x/w*3)%1;const v=shape===0?Math.sin(p*2*Math.PI):shape===1?1-4*Math.abs(p-.5):shape===2?2*p-1:p<width?1:-1;
            const y=h/2-v*(h/2-12);if(!x)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
        }ctx.stroke();
      }
    }
    function update(){
      const track=(Number(values.track_select)||0)+1,drum=Boolean(Number(values.track_mode));
      if(activeTrack)activeTrack.textContent='TRACK '+track+' / '+(drum?'DRUMS · SELECT A SYNTH TRACK TO EDIT':'POLYPHONIC SYNTH');
      for(const row of rows){
        const v=get(row.key),locked=Boolean(window.aftertimeLiveDisplay?.running&&Object.prototype.hasOwnProperty.call(window.aftertimeLiveDisplay.locks,row.key));
        row.out.textContent=format(row.key,v)+(locked?' · LOCK':'');
        if(row.input&&document.activeElement!==row.input)row.input.value=String(v);
        if(row.checkbox)row.checkbox.checked=Boolean(v);
        if(row.key==='osc2_semitones'&&row.input)row.input.disabled=!get('semitone_mode');
        if(row.select)row.select.value=String(index(row.key,v));
        if(row.buttons)row.buttons.forEach((b,i)=>{b.classList.toggle('active',i===index(row.key,v));b.setAttribute('aria-pressed',String(i===index(row.key,v)));});
      }
      const wavePicker=controls.querySelector('.akwf-picker select');
      if(wavePicker)wavePicker.value=String(Math.round(get('table_x')*7)*4+Math.round(get('table_y')*3));
      draw();
      const xy=controls.querySelector('.synth-xy-marker');
      if(xy){xy.style.left=(get('table_x')*100)+'%';xy.style.bottom=(get('table_y')*100)+'%';}
    }
    const spectralPanel=document.getElementById('spectral-editor');
    const modulationSection=document.getElementById('synth-mod-section');
    const modulationParent=modulationSection?.parentElement;
    const spectralParent=spectralPanel?.parentElement;
    function render(){
      if(spectralPanel&&spectralParent)spectralParent.append(spectralPanel);
      if(modulationSection&&modulationParent)modulationParent.append(modulationSection);
      rows=[];controls.replaceChildren();
      const selected=bank,seen=new Set();
      const groups=[selected];
      for(const group of groups){
        bank=group;
        let target=controls;
        visuals=element('div','synth-visuals');
      if(bank==='OVERVIEW'||bank==='OSCILLATORS'){const c=canvas('OSC 1 / waveform');c.dataset.kind='osc';}
      if(bank==='OSCILLATORS'){const c=canvas('OSC 2 / waveform');c.dataset.kind='osc2';}
      if(bank==='OVERVIEW'||bank==='FILTER'||bank==='AMPLITUDE'){const c=canvas('AMPLITUDE / envelope schematic');c.dataset.kind='envelope';}
      if(bank==='FILTER'){const c=canvas('FILTER / static response · 20 Hz–20 kHz');c.dataset.kind='filter';}
      if(visuals.childElementCount)target.append(visuals);
      if(bank==='WAVE TABLE'){
        const chooser=element('label','akwf-picker','ADVENTURE KID / WAVEFORM ');
        const selectWave=element('select');selectWave.setAttribute('aria-label','Adventure Kid waveform');
        const waves=window.aftertimeAkwfNames||[];
        waves.forEach((name,i)=>{const o=element('option','',name);o.value=String(i);selectWave.append(o);});
        const current=()=>Math.round(get('table_x')*7)*4+Math.round(get('table_y')*3);
        selectWave.value=String(current());
        selectWave.onchange=()=>{const n=Number(selectWave.value);change('table_x',Math.floor(n/4)/7);change('table_y',(n%4)/3);change('table_mix',1);};
        chooser.append(selectWave);target.append(chooser);
        const plot=element('div','synth-visual');plot.append(element('small','','ADVENTURE KID / INTERPOLATED WAVEFORM'));
        const waveCanvas=element('canvas');waveCanvas.width=640;waveCanvas.height=120;waveCanvas.dataset.kind='table';
        plot.append(waveCanvas);target.append(plot);
        const xy=element('div','synth-xy');xy.tabIndex=0;xy.setAttribute('aria-label','Wavetable position. Use the Table X and Y sliders for keyboard control.');
        const marker=element('span','synth-xy-marker');xy.append(marker);
        const move=e=>{const r=xy.getBoundingClientRect();if(!r.width||!r.height)return;change('table_x',clamp((e.clientX-r.left)/r.width));change('table_y',clamp(1-(e.clientY-r.top)/r.height));};
        xy.addEventListener('pointerdown',e=>{xy.setPointerCapture(e.pointerId);move(e);});
        xy.addEventListener('pointermove',e=>{if(xy.hasPointerCapture(e.pointerId))move(e);});
        target.append(element('small','synth-xy-label','TABLE POSITION / drag to scan'),xy);
      }
      const grid=element('div','synth-control-grid');target.append(grid);
      for(const key of banks[bank].filter(key=>!seen.has(key))){
        seen.add(key);
        const card=element('div','synth-control');card.dataset.param=key;const head=element('div','synth-control-head');
        const label=element('span','',String(banks[bank].indexOf(key)+1).padStart(2,'0')+' / '+(labels[key]||key)),out=element('output');head.append(label,out);card.append(head);
        const row={key,out};
        if(key==='semitone_mode'){
          const input=element('input');input.type='checkbox';input.setAttribute('aria-label',labels[key]);
          input.onchange=()=>change(key,input.checked?1:0);row.checkbox=input;card.append(input);
        }else if(key==='osc2_semitones'){
          const input=element('input');input.type='range';input.min='-24';input.max='24';input.step='1';
          input.setAttribute('aria-label',labels[key]);input.oninput=()=>change(key,Number(input.value));row.input=input;card.append(input);
        }else if(enums[key]&&enums[key].length>8){
          const input=element('select');input.setAttribute('aria-label',key);
          enums[key].forEach((name,i)=>{const o=element('option','',name);o.value=i;input.append(o);});
          input.onchange=()=>change(key,Number(input.value));row.select=input;row.key=key;row.out=out;card.append(input);
        }else if(enums[key]){
          const choices=element('div','synth-choices');row.buttons=enums[key].map((name,i)=>{
            const b=element('button','',name);b.type='button';b.onclick=()=>change(key,integerEnum(key)?i:i/(enums[key].length-1));choices.append(b);return b;
          });card.append(choices);
        }else{
          const input=element('input');input.type='range';input.min='0';input.max='1';input.step='.01';
          input.setAttribute('aria-label',labels[key]||key);input.oninput=()=>change(key,Number(input.value));row.input=input;card.append(input);
        }
        rows.push(row);grid.append(card);
      }
      }
      bank=selected;
      if(bank==='MODULATION'){
        const sync=element('div','synth-sync');
        for(let i=1;i<=2;i++){
          const key='lfo'+i+'_sync',label=element('label','','LFO '+i+' tempo sync '),box=element('input');
          box.type='checkbox';box.checked=Boolean(Number(values[key]));box.onchange=()=>change(key,box.checked?1:0);label.append(box);sync.append(label);
        }
        controls.append(sync);
      }
      if(modulationSection)modulationSection.hidden=true;
      const spectral=document.getElementById('spectral-editor');if(spectral)spectral.hidden=bank!=='SPECTRAL'&&bank!=='ALL';
      tabs.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.bank===bank);b.setAttribute('aria-pressed',String(b.dataset.bank===bank));});
      update();onBank?.(bank);
    }
    function select(name){if(!banks[name])return;bank=name;render();}
    tabs.replaceChildren();tabs.hidden=true;

    const nav=document.createElement('div');nav.className='synth-page-nav';
    nav.setAttribute('aria-label','Synth sections');
    pages.forEach(p=>{const b=element('button','',p.name);b.type='button';b.dataset.bank=p.name;b.onclick=()=>select(p.name);nav.append(b);});
    const sync=()=>nav.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.bank===bank);b.setAttribute('aria-pressed',String(b.dataset.bank===bank));});
    tabs.before(nav);
    const oldSelect=select;
    select=name=>{oldSelect(name);sync();};
    activeTrack=document.getElementById('synth-instrument-status');render();sync();
    return {update,select,bankFor:key=>Object.keys(banks).find(b=>banks[b].includes(key))};
  }
  window.aftertimeSynthEditor={mount,banks,labels};
})();
