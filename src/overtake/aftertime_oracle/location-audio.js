/* Local sound synthesis and optional geotagged CC0 field recordings. */
(() => {
  'use strict';
  const types=['Auto','Ocean surf','Rain','Wind','Forest','Traffic','Cavern','Space'];
  let ac=null,source=null,gain=null,analyser=null,destination=null,fft=null,features={energy:0,low:0,mid:0,high:0},lastAnalysis=0,buffer=null,started=0,kind='',root=null,status=null,selected=null,credit='',target=()=>({track:0,pad:0}),send=()=>false;
  const clamp=x=>Math.max(-1,Math.min(1,x));
  function context(){return ac||(ac=new (window.AudioContext||window.webkitAudioContext)());}
  function say(s){if(status)status.textContent=s;}
  function synth(name){
    const c=context(),rate=c.sampleRate,n=Math.floor(rate*8),b=c.createBuffer(2,n,rate);
    let seed=12345;for(const ch of name)seed=(seed*31+ch.charCodeAt(0))>>>0;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
    for(let ch=0;ch<2;ch++){
      const a=b.getChannelData(ch);let low=0,mid=0,slow=0;
      for(let i=0;i<n;i++){
        const t=i/rate,noise=rand();low+=.008*(noise-low);mid+=.11*(noise-mid);slow+=.0007*(noise-slow);
        const swell=.55+.35*Math.sin(2*Math.PI*t/4+ch*.15);
        let v=0;
        if(name==='Ocean surf')v=(low*2.8+(noise-mid)*.08)*swell;
        if(name==='Rain')v=(noise-mid)*.19+low*.25;
        if(name==='Wind')v=(low*2+slow*3)*(.7+.3*Math.sin(t*1.57));
        if(name==='Forest')v=low*.75+(noise-mid)*.025;
        if(name==='Traffic'){
          const pass=Math.pow(Math.max(0,Math.sin(t*1.57+ch*.4)),3);
          v=(low*3+mid*.3)*(.15+pass*.85);
        }
        if(name==='Cavern')v=low*2+slow*2+Math.sin(t*2*Math.PI*48)*.025;
        if(name==='Space')v=Math.sin(t*2*Math.PI*55+Math.sin(t*2*Math.PI*.25)*4)*.1+low*.6;
        a[i]=clamp(v);
      }
      // A short crossfade makes the loop boundary continuous.
      const fade=Math.floor(rate*.06);
      for(let i=0;i<fade;i++){const f=i/fade;a[n-fade+i]=a[n-fade+i]*Math.cos(f*Math.PI/2)+a[i]*Math.sin(f*Math.PI/2);}
    }
    if(name==='Forest'||name==='Cavern'){
      const rate2=b.sampleRate;
      for(let j=0;j<25;j++){
        const at=Math.floor((rand()+1)*.5*(n-rate2*.3)),dur=Math.floor(rate2*(.05+(rand()+1)*.07)),f=rand();
        for(let k=0;k<dur;k++){
          const t=k/rate2,env=Math.sin(Math.PI*k/dur)**2;
          const hz=name==='Forest'?1700+f*650:380+f*90;
          const val=Math.sin(2*Math.PI*(hz*t+110*Math.sin(t*30)*t))*env*.10;
          for(let ch=0;ch<2;ch++){const a=b.getChannelData(ch);if(at+k<n)a[at+k]=clamp(a[at+k]+val*(ch?.8:1));}
        }
      }
    }
    return b;
  }
  function auto(){
    const s=window.aftertimeFlight?.state;
    if(window.aftertimeFlight?.underwater.includes(s?.mode))return 'Ocean surf';
    if(window.aftertimeFlight?.underground.includes(s?.mode))return 'Cavern';
    if(s?.mode==='space')return 'Space';
    if(/drizzle|snowfall|thunderstorm/i.test(window.aftertimeFlight?.weatherName()||''))return 'Rain';
    if(s&&window.aftertimeFlight?.isLand(s.lat,s.lon)===false)return 'Ocean surf';
    if(s&&Math.abs(s.lat)<24)return 'Forest';
    return 'Wind';
  }
  function stop(){if(source){try{source.stop();}catch(_){}source.disconnect();source=null;}}
  async function play(b,label){
    const c=context();await c.resume();stop();buffer=b;kind=label;
    source=c.createBufferSource();source.buffer=b;source.loop=true;
    if(!gain){
      gain=c.createGain();gain.gain.value=.35;gain.connect(c.destination);
      analyser=c.createAnalyser();analyser.fftSize=1024;fft=new Uint8Array(analyser.frequencyBinCount);
      destination=c.createMediaStreamDestination();gain.connect(analyser);analyser.connect(destination);
    }
    source.connect(gain);started=c.currentTime;source.start();say('Playing '+label+(credit?' / '+credit:''));
  }
  function sample(){
    if(!source||!analyser)return {energy:0,low:0,mid:0,high:0};
    const now=performance.now();if(now-lastAnalysis<40)return features;lastAnalysis=now;
    analyser.getByteFrequencyData(fft);
    const hz=ac.sampleRate/analyser.fftSize;
    const band=(lo,hi)=>{let sum=0,n=0;for(let i=Math.max(1,Math.floor(lo/hz));i<Math.min(fft.length,Math.ceil(hi/hz));i++){sum+=fft[i]/255;n++;}return n?sum/n:0;};
    const low=band(30,180),mid=band(180,2500),high=band(2500,12000);
    return features={low,mid,high,energy:Math.min(1,(low+mid+high)*.65)};
  }
  function stream(){return source&&destination?new MediaStream(destination.stream.getAudioTracks().map(t=>t.clone())):null;}
  function wav(b,seconds=2.5){
    const rate=44100,n=Math.min(Math.floor(seconds*rate),Math.floor(b.duration*rate)),out=new ArrayBuffer(44+n*2),v=new DataView(out);
    const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
    str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);
    const pos=source&&ac?(ac.currentTime-started)%b.duration:0,channels=Array.from({length:b.numberOfChannels},(_,i)=>b.getChannelData(i));
    for(let i=0;i<n;i++){
      const p=(pos*b.sampleRate+i*b.sampleRate/rate)%b.length,a=Math.floor(p),frac=p-a;
      let x=0;for(const ch of channels)x+=(ch[a]*(1-frac)+ch[(a+1)%b.length]*frac)/channels.length;
      const env=Math.min(1,i/220,(n-1-i)/440);v.setInt16(44+i*2,Math.round(clamp(x*env)*32767),true);
    }
    return new Blob([out],{type:'audio/wav'});
  }
  function mount(parent,bridge){
    if(!parent)return;target=bridge.target;send=bridge.send;
    const box=document.createElement('details');box.className='vehicle-console';
    box.innerHTML='<summary>LOCATION SOUND / FIELD SAMPLER</summary><p class="source-note">Procedural ambience works offline. Search Freesound for nearby CC0 recordings when available. Field recordings are historical recordings, not live microphones.</p><div class="flight-controls"><label>SOUNDSCAPE <select data-type></select></label><label>VOLUME <input data-volume type="range" min="0" max="1" step=".01" value=".35"></label><button type="button" data-play>PLAY AMBIENCE</button><button type="button" data-stop>STOP</button><label>FREESOUND API KEY <input data-key type="password" autocomplete="off"></label><label>SEARCH RADIUS KM <input data-radius type="number" min="1" max="500" value="50"></label><label>SEARCH TAG <input data-query value="field recording"></label><button type="button" data-search>FIND NEARBY CC0</button><label>FIELD RECORDING <select data-results></select></label><button type="button" data-listen>PREVIEW RECORDING</button><label>DRUM TRACK <select data-track></select></label><label>DRUM PAD <input data-pad type="number" min="1" max="88" value="1"></label><button type="button" data-save>DOWNLOAD WAV</button><button type="button" data-send>ASSIGN TO MOVE PAD</button></div><small data-status role="status"></small>';
    parent.append(box);const q=k=>box.querySelector('[data-'+k+']');status=q('status');root=box;
    setInterval(async()=>{if(!source||!q('type')||q('type').value!=='Auto'||credit)return;const n=auto();if(kind!==n+' / synthesized'){try{await play(synth(n),n+' / synthesized');}catch(_){}}},5000);
    for(const n of types)q('type').add(new Option(n,n));
    for(let i=0;i<4;i++)q('track').add(new Option(String(i+1),String(i)));
    q('track').value=String(target().track||0);q('pad').value=String((target().pad||0)+1);
    const run=fn=>async()=>{try{await fn();}catch(e){say(e.message||'Audio unavailable.');}};
    q('play').onclick=run(async()=>{credit='';const n=q('type').value==='Auto'?auto():q('type').value;await play(synth(n),n+' / synthesized');});
    q('stop').onclick=()=>{stop();say('Stopped.');};
    q('volume').oninput=()=>{if(gain)gain.gain.value=+q('volume').value;};
    q('search').onclick=run(async()=>{
      const key=q('key').value.trim();if(!key)throw Error('Enter a Freesound API key.');
      const s=window.aftertimeFlight.state,r=Math.max(1,Math.min(500,Number(q('radius').value)||50));
      const params=new URLSearchParams({query:q('query').value,filter:'{!geofilt sfield=geotag pt='+s.lat+','+s.lon+' d='+r+'} license:"Creative Commons 0"',fields:'id,name,username,license,previews,url,geotag',page_size:'20',token:key});
      say('Searching nearby recordings…');const res=await fetch('https://freesound.org/apiv2/search/text/?'+params);
      if(!res.ok)throw Error('Freesound search failed ('+res.status+').');
      const data=await res.json();selected=(data.results||[]).filter(x=>/zero|creative commons 0|\/zero\//i.test(x.license||''));
      q('results').replaceChildren();for(const x of selected)q('results').add(new Option(x.name+' / '+x.username,String(x.id)));
      say(selected.length?selected.length+' CC0 recordings found. Preview to listen.':'No CC0 recordings found in this radius.');
    });
    q('listen').onclick=run(async()=>{
      const x=selected?.find(x=>String(x.id)===q('results').value);if(!x)throw Error('Search and select a recording first.');
      const url=x.previews?.['preview-hq-mp3'];if(!url)throw Error('No preview available.');
      say('Loading preview…');const res=await fetch(url);if(!res.ok)throw Error('Preview unavailable.');
      const b=await context().decodeAudioData(await res.arrayBuffer());
      credit='Freesound / '+x.username+' / CC0 / '+x.url;await play(b,x.name);
    });
    q('save').onclick=run(async()=>{
      if(!buffer)throw Error('Play an ambience or recording first.');
      const url=URL.createObjectURL(wav(buffer)),a=document.createElement('a');a.href=url;a.download='aftertime-field.wav';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
      say('WAV download requested.'+(credit?' Source: '+credit:''));
    });
    q('send').onclick=run(async()=>{
      if(!buffer)throw Error('Play an ambience or recording first.');
      const track=Number(q('track').value),pad=Number(q('pad').value)-1;
      if(!Number.isInteger(pad)||pad<0||pad>87)throw Error('Choose a pad from 1 to 88.');
      const health=await fetch('/__aftertime/health').then(r=>r.json()).catch(()=>null);
      if(!health?.sampleTransfer)throw Error('Start the localhost relay with AFTERTIME_SSH_TARGET set to enable transfer.');
      const res=await fetch('/__aftertime/sample',{method:'POST',headers:{'Content-Type':'audio/wav'},body:wav(buffer)});
      if(!res.ok)throw Error('Move transfer failed. Check the relay SSH connection.');
      const {name}=await res.json();if(!/^field_[a-f0-9]+\.wav$/.test(name))throw Error('Invalid transfer response.');
      if(!send(track,pad,name))throw Error('Schwung is not connected. WAV transferred to the sample folder.');
      say('Sample load requested for track '+(track+1)+' / pad '+(pad+1)+'.'+(credit?' Keep source credit: '+credit:''));
    });
  }
  window.aftertimeLocationAudio={mount,stop,sample,stream};
})();
