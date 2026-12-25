(() => {
  'use strict';
  const types=['Off','Bell','Low shelf','High shelf','High pass','Low pass'];
  const labels=['EQ enabled','Compressor','Threshold','Ratio','Attack','Release','Makeup','Parallel mix','Sidechain HP','Knee','Saturation','Limiter','Ceiling','Limiter release'];
  const hz=v=>20*Math.pow(1000,v);
  const db=v=>v>0?20*Math.log10(v):-Infinity;
  const dbText=v=>Number.isFinite(v)?v.toFixed(1)+' dB':'−∞ dB';
  const freq=v=>hz(v)>=1000?(hz(v)/1000).toFixed(2)+' kHz':Math.round(hz(v))+' Hz';
  function mount(root,values,send){
    if(!root)return;
    const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
    const mixer=el('section');mixer.className='mix-console';root.append(mixer);
    mixer.append(el('h3','Mixer'),el('p','Track and master levels in dBFS. Red indicates peaks at or above 0 dBFS. Audio In uses the Move input selected before Aftertime Oracle opens: built-in mic, rear line input or USB-C. The same stereo input can feed any or all tracks.'));
    const history=el('div');history.className='mix-buttons';
    for(const [label,key] of [['UNDO','sequence_undo'],['REDO','sequence_redo']]){
      const button=el('button',label);button.type='button';button.onclick=()=>send(key,1);history.append(button);
    }
    mixer.append(history);
    const cross=el('section');cross.className='mix-console';mixer.append(cross);
    cross.append(el('h3','Track crossfader'),el('p','Assign tracks to A, B or bypass. The fader uses equal-power gain and preserves each track’s level.'));
    const active=el('input');active.type='checkbox';const enableLabel=el('label','ENABLE CROSSFADE ');enableLabel.append(active);cross.append(enableLabel);
    active.onchange=()=>send('crossfade_enabled',+active.checked);
    const crossFader=el('input');crossFader.type='range';crossFader.min=0;crossFader.max=1;crossFader.step=.001;crossFader.value=.5;
    const crossLabel=el('label','A / B '),crossValue=el('output','50%');crossLabel.append(crossFader,crossValue);cross.append(crossLabel);
    crossFader.oninput=()=>{crossValue.textContent=Math.round(+crossFader.value*100)+'%';send('crossfade_position',crossFader.value);};
    const sides=[];
    for(let t=0;t<4;t++){
      const label=el('label','TRACK '+(t+1)+' '),s=el('select');
      ['Bypass','A','B'].forEach((n,i)=>{const o=el('option',n);o.value=i;s.append(o);});
      s.value=String(t%2+1);s.onchange=()=>send('crossfade_side_'+t,s.value);label.append(s);cross.append(label);sides.push(s);
    }
    const strips=el('div');strips.className='mix-strips';mixer.append(strips);
    const trackControls=[],precision=[];
    for(let t=0;t<4;t++){
      const strip=el('div');strip.className='mix-strip';strips.append(strip);strip.append(el('strong','TRACK '+(t+1)));
      const meter=el('div');meter.className='mix-meter legacy-meter';const fill=el('i'),peak=el('b');meter.append(fill,peak);strip.append(meter);
      precision.push(window.aftertimePrecisionMeters?.mount(strip,'Track '+(t+1)+' peak and RMS'));
      const read=el('output','−∞ dB');strip.append(read);
      let controlsParent=strip;
      const buttons=el('div');buttons.className='mix-buttons';strip.append(buttons);
      const mute=el('button','M'),solo=el('button','S');mute.title='Mute track';solo.title='Solo track';buttons.append(mute,solo);
      const range=(name,key,initial,change)=>{
        const label=el('label',name),input=el('input');input.type='range';input.min=0;input.max=1;input.step=.01;input.value=initial;
        label.append(input);controlsParent.append(label);input.oninput=()=>{change?.(+input.value);send(key,input.value);};return input;
      };
      const gain=range('LEVEL','track_gain_'+t,values['gain'+t]??.72);
      const pan=range('PAN','mixer_pan_'+t,.5);
      const mode=el('select');
      ['Instrument / Drum','Audio In','Loop'].forEach((n,i)=>{const o=el('option',n);o.value=i;mode.append(o);});
      const modeLabel=el('label','TRACK INPUT');modeLabel.className='mix-track-input';modeLabel.append(mode);strip.append(modeLabel);
      mode.title='Choose the selected instrument, Move Audio In, or this track’s recorded loop.';
      mode.onchange=()=>send('loop_mode_'+t,mode.value);
      const details=el('details'),summary=el('summary','ROUTING / LOOPER');details.append(summary);strip.append(details);controlsParent=details;
      const output=el('select');['Master','Return A','Return B'].forEach((n,i)=>{const o=el('option',n);o.value=i;output.append(o);});
      const outLabel=el('label','OUTPUT');outLabel.append(output);controlsParent.append(outLabel);output.onchange=()=>send('mixer_output_'+t,output.value);
      const sends=[0,1].map(b=>range('SEND '+(b?'B':'A'),'oracle_send_'+t+'_'+b,0));
      const source=el('select'),loopState=el('output','No loop');
      ['Audio input','Master resample'].forEach((n,i)=>{const o=el('option',n);o.value=i;source.append(o);});
      const sl=el('label','LOOP RECORD SOURCE');sl.append(source);controlsParent.append(sl);
      source.onchange=()=>send('loop_source_'+t,source.value);
      const loopButtons=el('div');loopButtons.className='mix-buttons';controlsParent.append(loopButtons);
      const rec=el('button','REC'),play=el('button','PLAY'),clear=el('button','CLEAR');loopButtons.append(rec,play,clear,loopState);
      let recording=false,playing=false;
      rec.onclick=()=>{send('loop_record_'+t,recording?0:1);recording=!recording;rec.classList.toggle('active',recording);};
      play.onclick=()=>send('loop_play_'+t,playing?0:1);clear.onclick=()=>send('loop_clear_'+t,1);
      let m=false,s=false;
      mute.onclick=()=>{m=!m;send('track_mute_'+t,+m);mute.classList.toggle('active',m);};
      solo.onclick=()=>{s=!s;send('mixer_solo_'+t,+s);solo.classList.toggle('active',s);};
      trackControls.push({fill,peak,read,gain,pan,output,sends,mute,solo,mode,source,rec,play,loopState,
        loopSync:a=>{if(a.length!==5)return;mode.value=a[0];source.value=a[1];recording=!!a[2];playing=!!a[3];rec.classList.toggle('active',recording);play.classList.toggle('active',playing);loopState.textContent=(a[4]/44100).toFixed(2)+' s';},set:(mm,ss)=>{m=mm;s=ss;mute.classList.toggle('active',m);solo.classList.toggle('active',s);}});
    }
    const master=el('section');master.className='mix-console';root.append(master);
    master.append(el('h3','Master / mastering'),el('p','EQ → compression → saturation → peak limiter. Meters show peak, RMS and peak hold in dBFS.'));
    const masterStrip=el('div');masterStrip.className='mix-strip mix-master-strip';strips.append(masterStrip);masterStrip.append(el('strong','MASTER OUT'));
    const masterStatus=el('output','WAITING FOR SIGNAL');masterStatus.className='master-status';masterStrip.append(masterStatus);
    const meterLine=el('div');meterLine.className='master-meter-line';masterStrip.append(meterLine);
    const masterMeter=el('div');masterMeter.className='mix-meter master-output-meter';
    masterMeter.setAttribute('role','meter');masterMeter.setAttribute('aria-label','Master output sample peak');
    masterMeter.setAttribute('aria-valuemin','-60');masterMeter.setAttribute('aria-valuemax','0');
    const masterFill=el('i'),masterPeak=el('b');masterMeter.append(masterFill,masterPeak);
    const stereo=el('div');stereo.className='master-stereo-meters';meterLine.append(stereo);
    for(const ch of ['L','R']){const cell=el('div');cell.append(el('strong',ch));stereo.append(cell);precision.push(window.aftertimePrecisionMeters?.mount(cell,'Master '+ch));}
    const meterRead=el('output','Waiting for Move');meterLine.append(masterMeter);master.append(meterRead);
    const graph=el('canvas');graph.width=640;graph.height=160;graph.className='eq-graph';graph.setAttribute('aria-label','Approximate EQ response');master.append(graph);
    const tabs=el('div');tabs.className='mix-buttons';master.append(tabs);
    const body=el('div');body.className='master-controls';master.append(body);
    let data=Array(46).fill(0),extra=[0,0,.5,.5],page=0,ready=false,inputs=[];
    const sections=['EQ 1–4','EQ 5–8','COMPRESSOR','SATURATION','LIMITER'];
    const set=(i,v)=>{data[i]=Math.max(0,Math.min(1,+v));send('mastering_param_'+i,data[i]);draw();};
    function draw(){
      const c=graph.getContext('2d'),w=graph.width,h=graph.height;c.clearRect(0,0,w,h);
      c.fillStyle='#0b1113';c.fillRect(0,0,w,h);c.strokeStyle='#344247';c.lineWidth=1;
      for(let y=20;y<h;y+=30){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
      c.beginPath();
      for(let x=0;x<w;x++){
        const f=hz(x/(w-1));let gain=0;
        if(data[32]>.5)for(let b=0;b<8;b++){
          const k=b*4,type=Math.round(data[k]*5),center=hz(data[k+1]),g=(data[k+2]-.5)*24,q=.25+data[k+3]**2*11.75;
          const d=Math.log2(f/center),bell=Math.exp(-d*d*q*q*.35);
          if(type===1)gain+=g*bell;
          if(type===2)gain+=g/(1+Math.exp(d*4));
          if(type===3)gain+=g/(1+Math.exp(-d*4));
          if(type===4&&d<0)gain+=Math.max(-24,d*12);
          if(type===5&&d>0)gain-=Math.min(24,d*12);
        }
        const y=h/2-Math.max(-24,Math.min(24,gain))*h/52;
        if(x===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.strokeStyle='#66d5ce';c.lineWidth=2;c.stroke();
    }
    function format(i,v){
      if(i<32){switch(i%4){case 0:return types[Math.round(v*5)];case 1:return freq(v);case 2:return ((v-.5)*24).toFixed(1)+' dB';default:return (.25+v*v*11.75).toFixed(2)+' Q';}}
      const j=i-32;
      if([0,1,11].includes(j))return v>.5?'On':'Off';
      if(j===2)return (-48+48*v).toFixed(1)+' dB';
      if(j===3)return (1+19*v).toFixed(1)+':1';
      if(j===4)return ((.0005+.0995*v*v)*1000).toFixed(1)+' ms';
      if(j===5)return ((.02+1.48*v*v)*1000).toFixed(0)+' ms';
      if(j===6)return ((v-.5)*24).toFixed(1)+' dB';
      if(j===8)return (20+380*v).toFixed(0)+' Hz';
      if(j===9)return (12*v).toFixed(1)+' dB';
      if(j===12)return (-12+12*v).toFixed(1)+' dBFS';
      if(j===13)return ((.01+.49*v*v)*1000).toFixed(0)+' ms';
      return Math.round(v*100)+'%';
    }
    function control(i,name){
      const label=el('label',name),input=el(i<32&&i%4===0?'select':'input'),out=el('output',format(i,data[i]||0));
      if(input.tagName==='SELECT')types.forEach((n,j)=>{const o=el('option',n);o.value=j/5;input.append(o);});
      else {input.type='range';input.min=0;input.max=1;input.step=(i>=32&&[32,33,43].includes(i))?1:.001;}
      input.value=data[i]||0;label.append(input,out);body.append(label);inputs.push({i,input,out});
      input.oninput=()=>{set(i,input.value);out.textContent=format(i,data[i]);};
    }
    function extraControl(i,name,choices){
      const l=el('label',name),input=el(choices?'select':'input'),o=el('output');
      if(choices)choices.forEach((n,j)=>{const opt=el('option',n);opt.value=(j+.1)/choices.length;input.append(opt);});
      else {input.type='range';input.min=0;input.max=1;input.step=.01;}
      const refresh=()=>{input.value=choices?String((Math.min(choices.length-1,Math.floor(extra[i]*choices.length))+.1)/choices.length):extra[i];
        o.textContent=choices?'':((extra[i]-.5)*12).toFixed(1)+' dB';};
      input.oninput=()=>{extra[i]=Number(input.value);send('mastering_extra_'+i,extra[i]);refresh();};
      l.append(input,o);body.append(l);refresh();
    }
    function render(){
      body.replaceChildren();inputs=[];[...tabs.children].forEach((b,i)=>b.classList.toggle('active',i===page));
      if(page<2){
        control(32,'EQ enabled');
        for(let b=page*4;b<page*4+4;b++)for(let k=0;k<4;k++)control(b*4+k,'Band '+(b+1)+' / '+['Type','Frequency','Gain','Q'][k]);
      }else for(const j of page===2?[1,2,3,4,5,6,7,8,9]:page===3?[10]:[11,12,13])control(32+j,labels[j]);
      if(page===2){
        extraControl(0,'Circuit',['VCA / clean','Tube','FET','Opto']);
        extraControl(1,'Compression domain',['Stereo linked','Mid only','Side only']);
        extraControl(2,'Side trim');
      }
      if(page===4)extraControl(3,'Limiter input trim');
    }
    sections.forEach((n,i)=>{const b=el('button',n);b.onclick=()=>{page=i;render();};tabs.append(b);});
    function sync(v){
      const cf=String(v.crossfade_data||'').split(',').map(Number);
      if(cf.length===6&&cf.every(Number.isFinite)){
        active.checked=!!cf[0];if(document.activeElement!==crossFader){crossFader.value=cf[1];crossValue.textContent=Math.round(cf[1]*100)+'%';}
        sides.forEach((s,t)=>{if(document.activeElement!==s)s.value=String(cf[t+2]);});
      }
      const detail=window.aftertimePrecisionMeters?.decode(v.meter_detail);
      if(detail){
        precision.forEach((update,i)=>update?.(detail[i]));
        const peak=Math.max(detail[4][2],detail[5][2])/100;
        masterStatus.textContent=peak<=-89?'SILENT':peak>=0?'RED / CLIP  '+peak.toFixed(1)+' dBFS':peak>=-3?'HOT  '+peak.toFixed(1)+' dBFS':'PEAK  '+peak.toFixed(1)+' dBFS';
        masterStrip.classList.toggle('master-hot',peak>=-3);
        masterStrip.classList.toggle('master-clipped',peak>=0);
      }
      root.classList.toggle('has-precision-meters',!!detail);
      const raw=String(v.mastering_data||'').split(',').map(Number);
      if(raw.length===46&&raw.every(Number.isFinite)){
        data=raw;ready=true;
        for(const {i,input,out} of inputs)if(document.activeElement!==input){input.value=data[i];out.textContent=format(i,data[i]);}
        draw();
      }
      const ex=String(v.mastering_extra||'').split(',').map(Number);
      if(ex.length===4&&ex.every(Number.isFinite)&&ex.some((n,i)=>Math.abs(n-extra[i])>.001)){
        extra=ex;if(page===2||page===4){if(!body.contains(document.activeElement))render();}
      }
      const met=String(v.mastering_meter||'').split(',').map(Number);
      if(met.length===6){
        const [pre,lim,post,,comp,gr]=met;
        const level=db(post/1000),pos=Math.max(0,Math.min(100,(level+60)/60*100))||0;
        masterFill.style.height=pos+'%';masterPeak.style.bottom=pos+'%';
        masterMeter.setAttribute('aria-valuenow',String(Math.max(-60,Math.min(0,Number.isFinite(level)?level:-60))));
        masterMeter.classList.toggle('clipping',pre>=1000||lim>=1000);
        meterRead.textContent='INPUT '+dbText(db(pre/1000))+' · PRE LIMIT '+dbText(db(lim/1000))+' · OUT '+dbText(db(post/1000))+' · COMP GR '+(comp/100).toFixed(1)+' dB · LIMIT GR '+(gr/100).toFixed(1)+' dB';
        meterLine.classList.toggle('clipping',pre>=1000||lim>=1000);
      }
      const gains=String(v.rack_gains||'').split(',').map(Number),mutes=String(v.rack_mutes||''),mx=String(v.mixer_data||'').split('|').map(s=>s.split(',').map(Number)),sendData=String(v.oracle_sends||'').split(',').map(Number),meters=String(v.rack_meters||'').split(',').map(Number);
      trackControls.forEach((c,t)=>{
        const loops=String(v.loop_data||'').split('|').map(s=>s.split(',').map(Number));if(loops[t])c.loopSync(loops[t]);
        const a=mx[t];if(a?.length===3){if(document.activeElement!==c.pan)c.pan.value=a[0];c.output.value=a[2];c.set(mutes[t]==='1',!!a[1]);}
        if(gains.length===4&&document.activeElement!==c.gain)c.gain.value=gains[t];
        if(sendData.length===8)c.sends.forEach((el,b)=>{if(document.activeElement!==el)el.value=sendData[t*2+b];});
        if(meters.length>=8){const level=meters[t]/1000,peak=meters[t+4]/1000;
          const pos=x=>Math.max(0,Math.min(100,(db(x)+60)/60*100))||0;
          c.fill.style.height=pos(level)+'%';c.peak.style.bottom=pos(peak)+'%';c.read.textContent=dbText(db(peak));}
      });
    }
    render();draw();return sync;
  }
  window.aftertimeMastering={mount};
})();
