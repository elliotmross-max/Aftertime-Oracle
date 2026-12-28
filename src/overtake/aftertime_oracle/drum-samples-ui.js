// Local break analysis and explicit transfer to the Move sample cache.
(function(root){
  const kitKinds=['KICK','SNARE','CLAP','CLOSED HAT','OPEN HAT','CYMBAL','TOM','PERCUSSION','BASS','MELODY','OTHER'];
  function sampleKind(file){
    const name=String(file?.webkitRelativePath||file?.name||'').toLowerCase().replace(/[_-]+/g,' ');
    if(/\b(kick|bd|bass drum|kickdrum)\b/.test(name))return 'KICK';
    if(/\b(snare|snr|side stick|sidestick)\b/.test(name))return 'SNARE';
    if(/\b(clap|handclap)\b/.test(name))return 'CLAP';
    if(/\b(open hat|openhat|ohat|ride hat)\b/.test(name))return 'OPEN HAT';
    if(/\b(closed hat|closedhat|ch|hihat|hi hat|hat|hh)\b/.test(name))return 'CLOSED HAT';
    if(/\b(cymbal|crash|ride|china|splash)\b/.test(name))return 'CYMBAL';
    if(/\b(tom|timbale|conga|bongo)\b/.test(name))return 'TOM';
    if(/\b(shaker|tambourine|perc|percussion|woodblock|rim|cowbell|clave)\b/.test(name))return 'PERCUSSION';
    if(/\b(sub|bass|808)\b/.test(name))return 'BASS';
    if(/\b(piano|keys|synth|lead|chord|melody|note|organ)\b/.test(name))return 'MELODY';
    return 'OTHER';
  }
  function orderedSampleFiles(files){
    const supported=/\.(wav|wave|aif|aiff|flac|mp3|m4a|ogg|opus)$/i;
    const order=new Map(kitKinds.map((kind,index)=>[kind,index]));
    return Array.from(files||[]).filter(file=>file&&supported.test(file.name||'')&&file.size>0)
      .map(file=>({file,kind:sampleKind(file)}))
      .sort((a,b)=>(order.get(a.kind)-order.get(b.kind))||String(a.file.webkitRelativePath||a.file.name).localeCompare(String(b.file.webkitRelativePath||b.file.name),undefined,{numeric:true,sensitivity:'base'}));
  }
  function kitFiles(files,limit=88){
    return orderedSampleFiles(files).slice(0,Math.max(1,Math.min(88,Number(limit)||88)));
  }
  function transients(samples,rate,sensitivity=0.5,max=88){
    const hop=Math.max(1,Math.round(rate*.005)), energy=[], flux=[];
    let previous=0;
    for(let i=0;i<samples.length;i+=hop){
      let e=0;
      for(let j=i;j<Math.min(i+hop,samples.length);j++){const d=samples[j]-previous;previous=samples[j];e+=d*d+.15*samples[j]*samples[j];}
      energy.push(Math.sqrt(e/hop));
    }
    for(let i=0;i<energy.length;i++)flux.push(Math.max(0,energy[i]-(energy[i-1]||0)));
    const peak=Math.max(0,...flux), threshold=peak*(.48-.43*Math.max(0,Math.min(1,sensitivity)));
    const candidates=[];
    for(let i=1;i<flux.length-1;i++)if(flux[i]>=threshold&&flux[i]>=flux[i-1]&&flux[i]>flux[i+1]&&peak>1e-5)
      candidates.push({pos:Math.max(0,(i-1)*hop),strength:flux[i]});
    candidates.sort((a,b)=>b.strength-a.strength);
    const positions=[0],gap=Math.round(rate*.06);
    for(const c of candidates)if(c.pos>=gap&&c.pos<samples.length-gap&&positions.every(p=>Math.abs(p-c.pos)>=gap)){
      positions.push(c.pos);if(positions.length>=max)break;
    }
    return positions.sort((a,b)=>a-b);
  }
  function estimateBpm(samples,rate){
    if(!samples||samples.length<rate*.8)return null;
    const hop=Math.max(1,Math.round(rate*.01)),energy=[];
    for(let i=0;i<samples.length;i+=hop){
      let e=0,prev=0;
      for(let j=i;j<Math.min(i+hop,samples.length);j++){const x=samples[j],d=x-prev;prev=x;e+=d*d+.1*x*x;}
      energy.push(Math.sqrt(e/hop));
    }
    const onset=energy.map((e,i)=>Math.max(0,e-(energy[i-1]||0)));
    const fps=rate/hop,min=Math.round(fps*60/200),max=Math.min(Math.round(fps*60/60),Math.floor(onset.length/2));
    let best=0,lag=0;
    for(let d=min;d<=max;d++){
      let score=0;for(let i=d;i<onset.length;i++)score+=onset[i]*onset[i-d];
      // Prefer a plausible beat over octave-related peaks with equal strength.
      score*=Math.exp(-.08*Math.abs(Math.log2((60*fps/d)/120)));
      if(score>best){best=score;lag=d;}
    }
    return lag&&best>1e-8?Math.round(60*fps/lag*10)/10:null;
  }
  function beatGrid(length,rate,bpm,division,max=88){
    if(!(length>0&&rate>0&&bpm>=30&&bpm<=300&&division>0))return [0];
    const step=rate*60/bpm*4/division,points=[];
    for(let i=0;i<max;i++){const p=Math.round(i*step);if(p>=length)break;if(!points.length||p>points[points.length-1])points.push(p);}
    return points.length?points:[0];
  }
  function wav(samples,rate){
    const n=samples.length,buffer=new ArrayBuffer(44+n*2),v=new DataView(buffer);
    function str(at,s){for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));}
    str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);
    v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);
    v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);
    for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);
    return buffer;
  }
  function mount(parent,bridge){
    if(!parent)return;
    parent.innerHTML='<details class="sample-rack"><summary>SAMPLER</summary><p class="source-note">Load one sample, slice a break across the kit, or choose a folder to build a kit from named samples. The browser sorts recognized kick, snare, hat and percussion names into stable pad banks. Audio is converted to mono for Move.</p><div class="seq-toolbar"><label>FILE <input type="file" accept="audio/*,.wav,.aif,.aiff,.flac"></label><label>PAD <select data-pad></select></label><label>BANK <select data-bank></select></label></div><div class="seq-toolbar sample-folder-tools"><label>SELECT KIT FOLDER <input data-folder type="file" webkitdirectory directory multiple accept="audio/*,.wav,.aif,.aiff,.flac"></label><label>KIT SIZE <select data-kit-size><option>16</option><option>32</option><option>48</option><option>64</option><option selected>88</option></select></label><button type="button" data-random-sample>RANDOM SAMPLE / AUTO SLICE</button><button type="button" data-folder-kit>LOAD FOLDER AS KIT</button><output data-folder-status role="status">No sample folder selected.</output></div><canvas width="800" height="140" aria-label="Sample waveform and slice markers"></canvas><div class="seq-toolbar"><label>SLICE MODE <select data-mode><option value="transient">TRANSIENTS</option><option value="grid">EVEN GRID</option></select></label><label>SENSITIVITY <input data-sensitivity type="range" min="0" max="1" step=".01" value=".5"></label><label>MAX SLICES <select data-count><option>4</option><option>8</option><option selected>16</option><option>32</option><option>64</option><option>88</option></select></label><button data-detect>RESET MARKERS</button></div><p class="source-note">Click the waveform to add a marker. Click near a marker to remove it. The first marker stays at the start. MAP SLICES TO RACK uploads the source and transfers every detected slice together.</p><div class="seq-toolbar"><button data-preview>PREVIEW SLICE</button><button data-import>IMPORT TO PAD</button><button data-slice>MAP SLICES TO RACK</button></div><div class="seq-toolbar"><label>LOADED SAMPLE <select data-library></select></label><button data-assign>ASSIGN TO PAD</button><button data-synth>USE SYNTH VOICE</button><label>CAPTURE SOURCE <select data-resample-source><option value="0">MASTER / POST FX</option><option value="1">TRACK 1 / POST INSERTS</option><option value="2">TRACK 2 / POST INSERTS</option><option value="3">TRACK 3 / POST INSERTS</option><option value="4">TRACK 4 / POST INSERTS</option><option value="5">RETURN A / POST FX</option><option value="6">RETURN B / POST FX</option><option value="7">MOVE AUDIO IN / MIC · LINE · USB-C</option><option value="8">LOOP BUFFER / TRACK 1</option><option value="9">LOOP BUFFER / TRACK 2</option><option value="10">LOOP BUFFER / TRACK 3</option><option value="11">LOOP BUFFER / TRACK 4</option></select></label><button data-resample>COPY TO PAD</button></div><p data-status role="status" class="source-note">Choose an audio source and pad, then copy the capture into the sampler. Move input is pre-fader; track and master sources include their listed processing. Captures last up to 8 seconds.</p></details>';
    const samplerRoot=parent.querySelector('details');samplerRoot.open=true;
    samplerRoot.querySelector(':scope > summary').textContent='SAMPLER';
    const sliceToolbar=parent.querySelector('[data-mode]').closest('.seq-toolbar');
    const sliceHelp=sliceToolbar.nextElementSibling,sliceActions=sliceHelp?.nextElementSibling;
    if(sliceHelp&&sliceActions){
      const breakSlicer=document.createElement('details');breakSlicer.className='sample-break-module';
      const breakSummary=document.createElement('summary');breakSummary.textContent='BREAK SLICER';
      breakSlicer.append(breakSummary);sliceToolbar.before(breakSlicer);breakSlicer.append(sliceToolbar,sliceHelp,sliceActions);
    }
    const q=s=>parent.querySelector(s),file=q('input:not([data-folder])'),folder=q('[data-folder]'),pad=q('[data-pad]'),bank=q('[data-bank]'),canvas=q('canvas'),ctx=canvas.getContext('2d'),status=q('[data-status]'),folderStatus=q('[data-folder-status]');
    file.accept='audio/*,video/*,.wav,.aif,.aiff,.flac';
    const trim=document.createElement('div');trim.className='seq-toolbar';
    trim.innerHTML='<label>START (SEC) <input data-start type="number" min="0" step=".01" value="0"></label><label>LENGTH (SEC) <input data-duration type="number" min=".06" max="30" step=".01" value="8"></label><button data-trim>APPLY REGION</button>';
    canvas.before(trim);
    const timing=document.createElement('div');timing.className='seq-toolbar';
    timing.innerHTML='<label>SOURCE BPM <input data-bpm type="number" min="30" max="300" step=".1" value="120"></label>'+
      '<button data-estimate>DETECT BPM</button><button data-project-bpm>USE PROJECT BPM</button>'+
      '<label>DIVISION <select data-division><option value="4">1/4</option><option value="8">1/8</option><option value="16" selected>1/16</option><option value="32">1/32</option></select></label>'+
      '<label><input data-snap type="checkbox" checked> SNAP EDITS TO BEATS</label>'+
      '<label><input data-quantize type="checkbox"> QUANTIZE AUTO TRANSIENTS</label>';
    canvas.before(timing);
    const lab=document.createElement('details');lab.className='sample-rack';
    lab.innerHTML='<summary>ORACLE BREAK LAB</summary><p class="source-note">Arrange the current slices with a second break, anchored positions and randomized effects. Rendered slices can be mapped to the rack.</p>'+
      '<div class="seq-toolbar"><label>BREAK B <input data-b type="file" accept="audio/*"></label><label>CYCLES <select data-cycles><option>1</option><option>2</option><option>4</option><option>8</option></select></label></div>'+
      '<div data-lab-controls class="seq-toolbar"></div><details><summary>POSITION ANCHORS</summary><div data-anchors class="seq-toolbar"></div></details>'+
      '<div class="seq-toolbar"><button data-lab-render>RENDER BREAK</button><button data-lab-preview>PREVIEW ARRANGEMENT</button><button data-lab-restore>RESTORE ORIGINAL</button></div>';
    q('[data-preview]').parentElement.before(lab);
    const controls={shuffle:.55,repeatChance:.18,reverse:.08,grainChance:.12,bChance:1,attack:0.005,release:.012};
    const labels={shuffle:'REORDER',repeatChance:'RETRIGGER',reverse:'REVERSE',grainChance:'GRAIN',bChance:'B CHANCE',attack:'ATTACK',release:'RELEASE'};
    const anchors=Array(8).fill(0);
    function slider(host,label,value,max,change){
      const l=document.createElement('label'),n=document.createElement('input');l.textContent=label+' ';
      n.type='range';n.min=0;n.max=max;n.step=.001;n.value=value;n.oninput=()=>change(Number(n.value));l.append(n);host.append(l);
    }
    for(const key of Object.keys(controls))slider(lab.querySelector('[data-lab-controls]'),labels[key],controls[key],['attack','release'].includes(key)?.25:1,v=>controls[key]=v);
    anchors.forEach((v,i)=>slider(lab.querySelector('[data-anchors]'),'POSITION '+(i+1),v,1,n=>anchors[i]=n));
    for(let i=0;i<16;i++){const o=document.createElement('option');o.value=i;o.textContent='Pad '+(i+1);pad.append(o);}
    for(let i=0;i<6;i++){const o=document.createElement('option');o.value=i;o.textContent='Bank '+(i+1);bank.append(o);}
    let samples=null,rate=44100,points=[],audio=null,source=null,uploaded='',loading=0,decoded=null,original=null,breakB=null,labSeed=1,folderFiles=[],sampleWaiter=null;
    const lq=s=>lab.querySelector(s);
    lq('[data-b]').onchange=async()=>{
      const f=lq('[data-b]').files[0];if(!f)return;
      try{
        if(f.size>100000000)throw Error('Break B must be under 100 MB.');
        audio=audio||new (root.AudioContext||root.webkitAudioContext)();
        const b=await audio.decodeAudioData(await f.arrayBuffer());
        if(b.duration>30)throw Error('Break B must be at most 30 seconds.');
        breakB=b;status.textContent='Break B loaded.';
      }catch(e){breakB=null;status.textContent=e.message||'Could not decode Break B.';}
    };
    function restore(){
      if(!original)return;
      stop();samples=original.samples;points=original.points.slice();rate=original.rate;uploaded='';original=null;draw();
      status.textContent='Original break restored.';
    }
    lq('[data-lab-restore]').onclick=restore;
    lq('[data-lab-render]').onclick=()=>{
      try{
        if(original)restore();
        if(!samples)throw Error('Load Break A in the file control first.');
        let b=null;
        if(breakB){
          const len=Math.max(1,Math.round(breakB.duration*rate));b=new Float32Array(len);
          for(let c=0;c<breakB.numberOfChannels;c++){
            const ch=breakB.getChannelData(c);
            for(let i=0;i<len;i++){const x=i*breakB.sampleRate/rate,j=Math.min(ch.length-1,Math.floor(x)),f=x-j;
              b[i]+=(ch[j]*(1-f)+(ch[Math.min(j+1,ch.length-1)]||0)*f)/breakB.numberOfChannels;}
          }
        }
        const cycles=Number(lq('[data-cycles]').value);
        if(points.length*cycles>88)throw Error('Reduce cycles or slice count to fit 88 pads.');
        const result=root.aftertimeBreakLab.render(samples,points,rate,{...controls,anchors,cycles,seed:labSeed++},b);
        original={samples,points:points.slice(),rate};samples=result.samples;points=result.points;uploaded='';stop();draw();
        status.textContent='Rendered '+points.length+' slices. Map Slices to Rack to transfer.';
      }catch(e){status.textContent=e.message;}
    };
    lq('[data-lab-preview]').onclick=async()=>{
      if(!samples||!audio)return;stop();await audio.resume();
      const b=audio.createBuffer(1,samples.length,rate);b.copyToChannel(samples,0);
      source=audio.createBufferSource();source.buffer=b;source.connect(audio.destination);source.start();
    };
    function stop(){if(source){try{source.stop();}catch(_){}source=null;}}
    function draw(){
      ctx.fillStyle='#0b1417';ctx.fillRect(0,0,canvas.width,canvas.height);if(!samples)return;
      const w=canvas.width,h=canvas.height;
      ctx.strokeStyle='#30454c';ctx.beginPath();
      for(const p of beatGrid(samples.length,rate,bpm(),division(),1024)){
        const x=p/samples.length*w;ctx.moveTo(x,0);ctx.lineTo(x,h);
      }ctx.stroke();ctx.strokeStyle='#67d6c6';ctx.beginPath();
      for(let x=0;x<w;x++){let a=Math.floor(x*samples.length/w),b=Math.max(a+1,Math.floor((x+1)*samples.length/w)),lo=0,hi=0;
        for(let j=a;j<b&&j<samples.length;j++){lo=Math.min(lo,samples[j]);hi=Math.max(hi,samples[j]);}
        ctx.moveTo(x,h/2-lo*h*.43);ctx.lineTo(x,h/2-hi*h*.43);
      }ctx.stroke();ctx.font='12px monospace';
      points.forEach((p,i)=>{const x=p/samples.length*w;ctx.strokeStyle='#ffc467';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();ctx.fillStyle='#ffc467';ctx.fillText(String(i+1),Math.min(w-20,x+3),14);});
    }
    function detect(){
      if(!samples)return;
      const n=Number(q('[data-count]').value);
      const mode=q('[data-mode]').value;
      points=mode==='manual'?[0]:mode==='grid'?beatGrid(samples.length,rate,bpm(),division(),n):
        transients(samples,rate,Number(q('[data-sensitivity]').value),n);
      if(mode==='transient'&&q('[data-quantize]').checked)points=[...new Set(points.map(snap))].sort((a,b)=>a-b);
      draw();status.textContent=points.length+' slices detected. Map slices to the rack starting at pad 1.';
    }
    function applyRegion(){
      if(!decoded)return;
      original=null;
      const start=Math.max(0,Number(q('[data-start]').value)||0);
      const duration=Math.max(.06,Math.min(30,Number(q('[data-duration]').value)||8));
      const a=Math.floor(start*decoded.sampleRate),b=Math.min(decoded.length,a+Math.floor(duration*decoded.sampleRate));
      if(a>=b||b-a<decoded.sampleRate*.06)throw Error('Choose a region inside the file.');
      stop();uploaded='';rate=decoded.sampleRate;samples=new Float32Array(b-a);
      for(let c=0;c<decoded.numberOfChannels;c++){const ch=decoded.getChannelData(c);for(let i=a;i<b;i++)samples[i-a]+=ch[i]/decoded.numberOfChannels;}
      detect();
    }
    async function loadFile(f){
      if(!f)return;const token=++loading;stop();uploaded='';decoded=null;samples=null;original=null;draw();
      try{
        if(f.size>100000000)throw Error('Choose a file smaller than 100 MB.');
        audio=audio||new (root.AudioContext||root.webkitAudioContext)();
        const b=await audio.decodeAudioData(await f.arrayBuffer());if(token!==loading)return;
        if(b.duration<.06)throw Error('Sample is too short.');
        decoded=b;q('[data-start]').value=0;q('[data-duration]').value=Math.min(30,b.duration).toFixed(2);
        applyRegion();
        const estimated=estimateBpm(samples,rate);if(estimated!==null)q('[data-bpm]').value=estimated;
        if(q('[data-mode]').value==='grid'||(q('[data-mode]').value==='transient'&&q('[data-quantize]').checked))detect();else draw();
        parent.querySelector('details').open=true;
        status.textContent=f.name+' / '+b.duration.toFixed(2)+' s. Adjust the region and apply to trim.';
      }catch(e){status.textContent=e.message||'Could not decode audio. The video codec may be unsupported.';throw e;}
    }
    file.onchange=()=>{if(file.files[0])loadFile(file.files[0]).catch(()=>{});};
    folder.onchange=()=>{
      folderFiles=orderedSampleFiles(folder.files).map(row=>row.file);
      if(!folderFiles.length){folderStatus.textContent='No supported audio samples found in that folder.';return;}
      const counts=new Map();for(const f of folderFiles){const kind=sampleKind(f);counts.set(kind,(counts.get(kind)||0)+1);}
      folderStatus.textContent=`${folderFiles.length} samples · `+[...counts].map(([kind,count])=>`${kind} ${count}`).join(' · ');
    };
    q('[data-random-sample]').onclick=async()=>{
      if(!folderFiles.length){folderStatus.textContent='Choose a sample folder first.';return;}
      const file=folderFiles[Math.floor(Math.random()*folderFiles.length)];
      try{await loadFile(file);status.textContent=`RANDOM SAMPLE / ${file.name} · ${points.length} slices detected. Choose MAP SLICES TO RACK to load them together.`;}
      catch(e){status.textContent=e.message||'Could not load the random sample.';}
    };
    q('[data-trim]').onclick=()=>{try{applyRegion();}catch(e){status.textContent=e.message;}};
    for(const key of ['sensitivity','count'])q('[data-'+key+']').oninput=()=>{if(q('[data-mode]').value!=='manual')detect();};
    q('[data-mode]').onchange=()=>{if(q('[data-mode]').value!=='manual')detect();else status.textContent='Manual mode. Add, remove or drag markers.';};
    // Manual mode starts with the first marker and preserves edits until reset.
    q('[data-mode]').replaceChildren(...[['transient','AUTO / TRANSIENTS'],['grid','AUTO / BEAT GRID'],['manual','MANUAL']].map(([v,n])=>{
      const o=document.createElement('option');o.value=v;o.textContent=n;return o;
    }));
    const bpm=()=>Math.max(30,Math.min(300,Number(q('[data-bpm]').value)||120));
    const division=()=>Number(q('[data-division]').value)||16;
    function snap(p){
      if(!q('[data-snap]').checked)return Math.round(p);
      const step=rate*60/bpm()*4/division();
      return Math.max(0,Math.min(samples.length-1,Math.round(Math.round(p/step)*step)));
    }
    q('[data-bpm]').onchange=()=>{q('[data-bpm]').value=bpm();if(q('[data-mode]').value==='grid'||(q('[data-mode]').value==='transient'&&q('[data-quantize]').checked))detect();else draw();};
    q('[data-division]').onchange=()=>{if(q('[data-mode]').value==='grid'||(q('[data-mode]').value==='transient'&&q('[data-quantize]').checked))detect();else draw();};
    q('[data-quantize]').onchange=()=>{if(q('[data-mode]').value==='transient')detect();};
    q('[data-estimate]').onclick=()=>{
      const n=estimateBpm(samples,rate);if(n===null){status.textContent='Could not estimate BPM from this region.';return;}
      q('[data-bpm]').value=n;if(q('[data-mode]').value==='grid'||(q('[data-mode]').value==='transient'&&q('[data-quantize]').checked))detect();status.textContent='Estimated '+n+' BPM. Adjust by ear if needed.';
    };
    q('[data-project-bpm]').onclick=()=>{
      const n=Number(bridge.tempo?.());if(!Number.isFinite(n)||n<30||n>300){status.textContent='Project tempo unavailable.';return;}
      q('[data-bpm]').value=n;if(q('[data-mode]').value==='grid'||(q('[data-mode]').value==='transient'&&q('[data-quantize]').checked))detect();status.textContent='Beat grid set to project tempo.';
    };
    q('[data-detect]').onclick=detect;
    canvas.style.touchAction='none';let drag=null;
    function pointerPos(e){const r=canvas.getBoundingClientRect();return Math.max(0,Math.min(samples.length-1,Math.round((e.clientX-r.left)/r.width*(samples.length-1))));}
    canvas.onpointerdown=e=>{
      if(!samples)return;const p=pointerPos(e),at=points.findIndex(x=>Math.abs(x-p)<samples.length*.012);
      drag={id:e.pointerId,at,start:p,moved:false};canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId||!samples)return;
      const p=pointerPos(e);if(Math.abs(p-drag.start)>samples.length*.004)drag.moved=true;
      if(drag.moved&&drag.at>0){
        const lo=points[drag.at-1]+1,hi=(points[drag.at+1]??samples.length)-1;
        points[drag.at]=Math.max(lo,Math.min(hi,snap(p)));draw();
      }
    };
    canvas.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId||!samples)return;
      if(!drag.moved){
        if(drag.at>0)points.splice(drag.at,1);
        else if(drag.at<0&&points.length<88){const p=snap(pointerPos(e));if(p>0&&!points.includes(p))points.push(p);}
      }
      drag=null;points.sort((a,b)=>a-b);q('[data-mode]').value='manual';draw();status.textContent=points.length+' editable slice markers.';
    };
    canvas.onpointercancel=()=>drag=null;
    q('[data-preview]').onclick=async()=>{
      if(!samples)return;stop();await audio.resume();const i=Math.min(Number(pad.value),points.length-1),a=points[i],b=points[i+1]||samples.length;
      const buffer=audio.createBuffer(1,b-a,rate);buffer.copyToChannel(samples.subarray(a,b),0);source=audio.createBufferSource();source.buffer=buffer;source.connect(audio.destination);source.start();
    };
    async function transfer(){
      if(uploaded)return uploaded;if(!samples)throw Error('Choose an audio file first.');
      let health;try{health=await (await fetch('/__aftertime/health')).json();}catch(_){}
      if(!health?.sampleTransfer)throw Error('Open the localhost relay with AFTERTIME_SSH_TARGET configured for sample transfer.');
      const res=await fetch('/__aftertime/sample',{method:'POST',headers:{'Content-Type':'audio/wav'},body:wav(samples,rate)});
      if(!res.ok)throw Error(await res.text()||'Transfer failed.');
      uploaded=(await res.json()).name;return uploaded;
    }
    function waitForSampleLoad(timeout=25000){
      return new Promise((resolve,reject)=>{
        if(sampleWaiter){clearTimeout(sampleWaiter.timer);sampleWaiter.reject(Error('Another sample transfer is already active.'));}
        const waiter={seenBusy:false,resolve,reject,timer:null};
        waiter.timer=setTimeout(()=>{if(sampleWaiter===waiter)sampleWaiter=null;reject(Error('Move did not confirm the sample load. Check the sample status before continuing.'));},timeout);
        sampleWaiter=waiter;
      });
    }
    q('[data-folder-kit]').onclick=async event=>{
      const button=event.currentTarget;
      if(!folderFiles.length){folderStatus.textContent='Choose a sample folder first.';return;}
      const size=Number(q('[data-kit-size]').value)||88;
      const rows=kitFiles(folderFiles,size);
      if(!rows.length){folderStatus.textContent='No supported audio samples found.';return;}
      const track=Number(bridge.track());button.disabled=true;
      try{
        bridge.send('track_mode',1);
        for(let i=0;i<rows.length;i++){
          const {file:sample,kind}=rows[i];
          folderStatus.textContent=`Loading ${i+1}/${rows.length} · PAD ${i+1} · ${kind} / ${sample.name}`;
          await loadFile(sample);
          const name=await transfer();
          const completed=waitForSampleLoad();
          bridge.send('sample_load',[track,i,name].join(','));
          await completed;
        }
        folderStatus.textContent=`KIT READY · ${rows.length} samples on Track ${track+1}. Order: kick, snare, clap, hats, cymbals, percussion, tonal, then other.`;
      }catch(error){folderStatus.textContent=error.message||'Kit import stopped.';}
      finally{button.disabled=false;}
    };
    async function assign(slice){
      try{
        const track=bridge.track(),dest=Number(bank.value)*16+Number(pad.value);
        if(dest>=88)throw Error('Choose a pad within the final bank.');
        status.textContent='Transferring audio…';const name=await transfer();
        bridge.send('track_mode',1);
        const completed=waitForSampleLoad();
        if(slice){
          const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
          const markers=points.slice(0,88).map(x=>{const n=Math.min(4095,Math.round(x/samples.length*4095));return alphabet[n>>6]+alphabet[n&63];}).join('');
          bridge.send('sample_slice_load',[track,name,0,'~'+markers].join(','));
        }else bridge.send('sample_load',[track,dest,name].join(','));
        await completed;
        status.textContent=slice?`Loaded ${Math.min(88,points.length)} slices across the drum rack on Track ${track+1}.`:`Loaded ${name} on pad ${dest+1} of Track ${track+1}.`;
      }catch(e){status.textContent=e.message;}
    }
    q('[data-import]').onclick=()=>assign(false);q('[data-slice]').onclick=()=>assign(true);
    q('[data-assign]').onclick=()=>{const n=Number(q('[data-library]').value);if(n>=0){bridge.send('track_mode',1);bridge.send('sample_assign_'+bridge.track()+'_'+(Number(bank.value)*16+Number(pad.value)),n);status.textContent='Sample assigned.';}};
    let recording=false,lastJob=0;
    q('[data-resample]').onclick=()=>{
      const dest=Number(bank.value)*16+Number(pad.value);
      if(dest>=88)return;
      if(recording){bridge.send('resample_stop',1);status.textContent='Saving resample…';}
      else {bridge.send('resample_start',bridge.track()+','+dest+','+Number(q('[data-resample-source]').value));status.textContent='Recording '+q('[data-resample-source]').selectedOptions[0].textContent+', up to 8 seconds.';}
      recording=!recording;q('[data-resample]').textContent=recording?'STOP AND ASSIGN':'RESAMPLE TO PAD';
    };
    q('[data-synth]').onclick=()=>{bridge.send('sample_assign_'+bridge.track()+'_'+(Number(bank.value)*16+Number(pad.value)),-1);status.textContent='Synth voice selected.';};
    return {loadFile,sync(catalog,job){const select=q('[data-library]'),old=select.value,names=String(catalog||'').split('|');
      if(sampleWaiter){if(job===1)sampleWaiter.seenBusy=true;else if(sampleWaiter.seenBusy&&(job===2||job===-1)){const waiter=sampleWaiter;sampleWaiter=null;clearTimeout(waiter.timer);job===2?waiter.resolve():waiter.reject(Error('Move rejected a sample while loading the kit. Check available sample memory.'));}}
      const signature=names.join('|');if(select.dataset.signature!==signature){select.dataset.signature=signature;select.replaceChildren();
        names.forEach((name,i)=>{if(!name)return;const o=document.createElement('option');o.value=i;o.textContent=name;select.append(o);});if(old&&select.querySelector('option[value="'+old+'"]'))select.value=old;}
      if(job===3){recording=true;q('[data-resample]').textContent='STOP AND ASSIGN';}
      if(lastJob===3&&job!==3){recording=false;q('[data-resample]').textContent='RESAMPLE TO PAD';}
      if(job!==lastJob&&job===-1)status.textContent='Move could not load the sample. Check transfer, cache capacity and file format.';
      else if(job!==lastJob&&job===2)status.textContent='Sample loaded on Move.';lastJob=job;
    }};
  }
  root.aftertimeDrumSamples={mount,transients,wav,estimateBpm,beatGrid,sampleKind,orderedSampleFiles,kitFiles,kitKinds};
})(typeof window==='undefined'?globalThis:window);
