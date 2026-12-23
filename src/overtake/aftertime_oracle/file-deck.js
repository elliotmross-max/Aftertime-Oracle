/* Local file player and browser audio processing for Remote Studio. */
(() => {
  'use strict';
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)||0));
  let ctx=null,audio=null,graph=null,url=null,root=null,settings={low:0,mid:0,high:0,drive:0,comp:.35,volume:.8};
  let loop=false,a=0,b=0,features={low:0,mid:0,high:0,energy:0},lastSample=0,master={},sendMaster=null;
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  function impulse(c){
    const n=Math.floor(c.sampleRate*2.5),buf=c.createBuffer(2,n,c.sampleRate);
    for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);let seed=12345+ch;
      for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=(seed/2147483648-1)*Math.pow(1-i/n,3.2);}}
    return buf;
  }
  function init(){
    if(graph)return;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Web Audio unavailable');
    ctx=new AC();audio=new Audio();audio.preload='metadata';
    const source=ctx.createMediaElementSource(audio),low=ctx.createBiquadFilter(),mid=ctx.createBiquadFilter(),high=ctx.createBiquadFilter();
    low.type='lowshelf';low.frequency.value=180;mid.type='peaking';mid.frequency.value=1100;mid.Q.value=.8;high.type='highshelf';high.frequency.value=5500;
    const drive=ctx.createWaveShaper(),comp=ctx.createDynamicsCompressor(),filter=ctx.createBiquadFilter();
    drive.oversample='2x';filter.type='lowpass';
    const delay=ctx.createDelay(2),feedback=ctx.createGain(),echo=ctx.createGain(),space=ctx.createConvolver(),wet=ctx.createGain(),out=ctx.createGain(),analyser=ctx.createAnalyser(),dest=ctx.createMediaStreamDestination();
    space.buffer=impulse(ctx);analyser.fftSize=1024;analyser.smoothingTimeConstant=.72;
    source.connect(low).connect(mid).connect(high).connect(drive).connect(comp).connect(filter);
    filter.connect(out);filter.connect(delay);delay.connect(feedback).connect(delay);delay.connect(echo).connect(out);
    filter.connect(space).connect(wet).connect(out);
    if(window.aftertimeBrowserPerformance)window.aftertimeBrowserPerformance.attach(ctx,out,analyser);else out.connect(analyser);
    analyser.connect(ctx.destination);analyser.connect(dest);
    graph={source,low,mid,high,drive,comp,filter,delay,feedback,echo,space,wet,out,analyser,dest,
      spectrum:new Uint8Array(analyser.frequencyBinCount),wave:new Uint8Array(analyser.fftSize)};
    audio.onended=()=>{if(loop){audio.currentTime=a;audio.play().catch(()=>{});}refreshTransport();};
    update();
  }
  let lastDrive=-1;
  function update(){
    if(!graph)return;
    const g=graph,t=ctx.currentTime;
    const smooth=(p,v)=>p.setTargetAtTime(v,t,.035);
    smooth(g.low.gain,settings.low);smooth(g.mid.gain,settings.mid);smooth(g.high.gain,settings.high);
    if(lastDrive!==settings.drive){
      const curve=new Float32Array(1024),k=settings.drive*45;
      for(let i=0;i<curve.length;i++){const x=i*2/(curve.length-1)-1;curve[i]=k?Math.tanh(k*x)/Math.tanh(k):x;}
      g.drive.curve=curve;lastDrive=settings.drive;
    }
    smooth(g.comp.threshold,-8-settings.comp*28);smooth(g.comp.ratio,1+settings.comp*7);
    smooth(g.out.gain,settings.volume);
    const cut=clamp(master.master_filter_cut??.95),fm=clamp(master.master_filter_mix??0);
    g.filter.type=['lowpass','highpass','bandpass','notch'][Math.min(3,Math.floor(clamp(master.master_filter_mode??0)*3+.5))];
    smooth(g.filter.frequency,Math.max(30,20000*Math.pow(cut,2)));smooth(g.filter.Q,.7+clamp(master.master_filter_res??.1)*12);
    // Blend the filter with its dry path when the shared filter is bypassed.
    if(!g.dry){g.dry=ctx.createGain();g.filtered=ctx.createGain();g.filter.disconnect();g.filter.connect(g.filtered);g.filtered.connect(g.out);g.filtered.connect(g.delay);g.filtered.connect(g.space);
      g.comp.connect(g.dry);g.dry.connect(g.out);g.dry.connect(g.delay);g.dry.connect(g.space);}
    smooth(g.filtered.gain,fm);smooth(g.dry.gain,1-fm);
    smooth(g.delay.delayTime,.04+clamp(master.master_time??.38)*1.45);
    smooth(g.feedback.gain,clamp(master.master_feedback??.35)*.78);
    smooth(g.echo.gain,clamp(master.master_echo??.12)*.65);
    smooth(g.wet.gain,clamp(master.master_space??.16)*.55);
  }
  let masterSignature='';
  function setMaster(values){
    master=values||{};
    const signature=['master_filter_cut','master_filter_res','master_filter_mode','master_filter_mix','master_time','master_feedback','master_echo','master_space'].map(k=>master[k]).join(',');
    if(signature!==masterSignature){masterSignature=signature;update();}
  }
  function sample(){
    if(!graph||!audio||audio.paused){features={low:0,mid:0,high:0,energy:0};return features;}
    const now=performance.now();if(now-lastSample<32)return features;lastSample=now;
    const g=graph;g.analyser.getByteFrequencyData(g.spectrum);g.analyser.getByteTimeDomainData(g.wave);
    const binHz=ctx.sampleRate/g.analyser.fftSize;
    function band(lo,hi){let sum=0,n=0;for(let i=Math.max(1,Math.floor(lo/binHz));i<Math.min(g.spectrum.length,Math.ceil(hi/binHz));i++){sum+=g.spectrum[i]/255;n++;}return n?sum/n:0;}
    const low=band(30,180),mid=band(180,2500),high=band(2500,12000);
    features={low,mid,high,energy:clamp((low+mid+high)/2)};
    if(loop&&b>a&&audio.currentTime>=b)audio.currentTime=a;
    if(root){
      const seek=root.querySelector('[data-seek]');if(seek&&!seek.matches(':active'))seek.value=audio.currentTime;
      const time=root.querySelector('[data-time]');if(time)time.textContent=clock(audio.currentTime)+' / '+clock(audio.duration);
      const canvas=root.querySelector('canvas'),c=canvas?.getContext('2d');
      if(c){const w=canvas.width,h=canvas.height;c.fillStyle='#081510';c.fillRect(0,0,w,h);
        c.strokeStyle='#7fe4b5';c.lineWidth=1.5;c.beginPath();
        for(let i=0;i<g.wave.length;i++){const x=i/(g.wave.length-1)*w,y=g.wave[i]/255*h;if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.stroke();
      }
    }
    return features;
  }
  function clock(t){if(!Number.isFinite(t))return '0:00';return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');}
  function refreshTransport(){
    if(!root||!audio)return;const p=root.querySelector('[data-play]');if(p)p.textContent=audio.paused?'▶ PLAY':'Ⅱ PAUSE';
  }
  function mount(host,send){
    if(!host)return;root=host;sendMaster=send;
    root.className='file-deck';root.innerHTML='<div class="deck-head"><span>MOONGRIFFIN / SIGNAL DECK</span><strong>FIELD PLAYER</strong></div>'+
      '<div class="deck-display"><canvas width="560" height="100" aria-label="Live audio waveform"></canvas><output data-name>NO FILE LOADED</output><output data-time>0:00 / 0:00</output></div>'+
      '<div class="deck-transport"><label class="deck-open">OPEN AUDIO <input type="file" accept="audio/*" data-file></label><button data-play>▶ PLAY</button><button data-stop>■ STOP</button><button data-a>A IN</button><button data-b>B OUT</button><label><input type="checkbox" data-loop> LOOP A–B</label></div>'+
      '<input data-seek type="range" min="0" max="1" step=".01" value="0" aria-label="Seek audio">'+
      '<div class="deck-fx"><h3>Deck master</h3><p>Local audio processing feeds the Stargate analyzer and the File Deck recording source.</p><div data-controls></div><h3>Shared master FX</h3><div data-shared></div></div>';
    const q=k=>root.querySelector('[data-'+k+']');
    q('file').onchange=async e=>{
      const f=e.target.files[0];if(!f)return;
      try{init();audio.pause();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);audio.src=url;
        a=0;b=0;loop=false;q('loop').checked=false;q('name').textContent=f.name;
        audio.onloadedmetadata=()=>{q('seek').max=Number.isFinite(audio.duration)?audio.duration:1;q('time').textContent='0:00 / '+clock(audio.duration);};
        audio.onerror=()=>q('name').textContent='FORMAT COULD NOT BE PLAYED';
      }catch(err){q('name').textContent=err.message;}
      e.target.value='';
    };
    q('play').onclick=async()=>{if(!audio?.src)return;try{await ctx.resume();if(audio.paused){await audio.play();}else audio.pause();refreshTransport();}catch(_){q('name').textContent='PLAYBACK UNAVAILABLE';}};
    q('stop').onclick=()=>{if(audio){audio.pause();audio.currentTime=loop?a:0;refreshTransport();}};
    q('seek').oninput=e=>{if(audio?.src)audio.currentTime=Number(e.target.value);};
    q('a').onclick=()=>{if(audio?.src){a=audio.currentTime;if(b<=a)b=audio.duration||a;q('name').textContent='LOOP '+clock(a)+' – '+clock(b);}};
    q('b').onclick=()=>{if(audio?.src){b=audio.currentTime;if(b<=a)a=0;q('name').textContent='LOOP '+clock(a)+' – '+clock(b);}};
    q('loop').onchange=e=>{loop=e.target.checked;if(loop&&audio?.src){if(b<=a){a=0;b=audio.duration||0;}if(audio.currentTime<a||audio.currentTime>=b)audio.currentTime=a;}};
    function slider(parent,label,min,max,step,value,fn){
      const l=el('label',label),o=el('output',String(value)),r=el('input');r.type='range';r.min=min;r.max=max;r.step=step;r.value=value;
      r.oninput=()=>{o.textContent=r.value;fn(Number(r.value));};l.append(r,o);parent.append(l);
    }
    for(const [k,label,min,max,step] of [['low','LOW EQ',-12,12,1],['mid','MID EQ',-12,12,1],['high','HIGH EQ',-12,12,1],['drive','SATURATION',0,1,.01],['comp','COMPRESSION',0,1,.01],['volume','OUTPUT',0,1,.01]])
      slider(q('controls'),label,min,max,step,settings[k],v=>{settings[k]=v;update();});
    for(const [k,label] of [['master_filter_cut','FILTER CUTOFF'],['master_filter_res','FILTER RES'],['master_filter_mix','FILTER MIX'],['master_echo','ECHO'],['master_time','ECHO TIME'],['master_feedback','FEEDBACK'],['master_space','SPACE']])
      slider(q('shared'),label,0,1,.01,Number(master[k]??.5),v=>{sendMaster?.(k,v);update();});
  }
  window.aftertimeFileDeck={mount,setMaster,sample,spectrum(){
    if(!graph||!audio||audio.paused)return null;
    const g=graph.spectrum,binHz=ctx.sampleRate/graph.analyser.fftSize,result=[];
    for(let i=0;i<32;i++){
      const lo=Math.max(1,Math.floor(20*Math.pow(1000,i/32)/binHz)),hi=Math.min(g.length,Math.max(lo+1,Math.ceil(20*Math.pow(1000,(i+1)/32)/binHz)));
      let peak=0;for(let j=lo;j<hi;j++)peak=Math.max(peak,g[j]/255);result.push(peak);
    }return result;
  },stream(){
    if(!graph||!audio?.src||audio.paused)return null;
    return graph.dest.stream.clone();
  }};
})();
