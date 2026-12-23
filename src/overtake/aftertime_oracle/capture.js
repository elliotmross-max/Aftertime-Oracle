(() => {
  'use strict';
  const canvas=document.getElementById('field'),status=document.getElementById('capture-status');
  const device=document.getElementById('audio-device'),record=document.getElementById('record-toggle');
  let recorder=null,stream=null,parts=[],mix=null,starting=false;
  const still=document.getElementById('still-capture');
  const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-');
  const dialog=document.getElementById('capture-save-dialog'),nameField=document.getElementById('capture-filename'),saveNote=document.getElementById('capture-save-note');
  let pending=null,stems=null,stemVideo=null,stemAudio=null;
  const zipButton=document.getElementById('capture-zip'),zipOption=document.getElementById('capture-stems');
  zipButton.onclick=async()=>{
    if(!stems)return;
    try{
      zipButton.disabled=true;const blob=await window.aftertimeCaptureZip.zip(stems);
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename().replace(/\.mp4$/i,'')+'-stems.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch(_){saveNote.textContent='ZIP creation failed. The combined MP4 is still available.';}finally{zipButton.disabled=false;}
  };
  function offer(blob,extension){
    pending={blob,extension};if(zipButton)zipButton.hidden=!(extension==='mp4'&&stems);nameField.value='aftertime-stargate-'+stamp()+'.'+extension;
    saveNote.textContent=typeof window.showSaveFilePicker==='function'&&window.isSecureContext
      ?'SAVE FILE opens the system save dialog. DOWNLOAD uses browser downloads.'
      :'SAVE FILE or DOWNLOAD sends the file to browser downloads. Your browser settings control the save location.';
    if(!dialog.open)dialog.showModal();
    status.textContent='CAPTURE READY / CHOOSE SAVE OR DISCARD';
  }
  function filename(){const raw=nameField.value.trim().replace(/[\\/:*?"<>|]/g,'-')||'aftertime-stargate';return raw.toLowerCase().endsWith('.'+pending.extension)?raw:raw+'.'+pending.extension;}
  function download(){
    if(!pending)return;
    const url=URL.createObjectURL(pending.blob),a=document.createElement('a');a.href=url;a.download=filename();document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);finish('DOWNLOAD REQUESTED');
  }
  function finish(message){pending=null;stems=null;dialog.close();status.textContent=message;}
  document.getElementById('capture-save-form').addEventListener('submit',async e=>{
    e.preventDefault();if(!pending)return;
    if(!window.isSecureContext||typeof window.showSaveFilePicker!=='function'){download();return;}
    try{
      const ext=pending.extension,handle=await window.showSaveFilePicker({suggestedName:filename(),types:[{description:ext==='png'?'PNG image':'MP4 video',accept:{[ext==='png'?'image/png':'video/mp4']:['.'+ext]}}]});
      const writer=await handle.createWritable();await writer.write(pending.blob);await writer.close();finish('FILE SAVED LOCALLY');
    }catch(error){if(error.name!=='AbortError')saveNote.textContent='Could not save here. Try DOWNLOAD.';}
  });
  document.getElementById('capture-download').onclick=download;
  document.getElementById('capture-discard').onclick=()=>finish('CAPTURE DISCARDED');
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish('CAPTURE DISCARDED');});
  document.getElementById('still-capture').addEventListener('click',()=>{
    try{canvas.toBlob(blob=>{if(blob){offer(blob,'png');}else status.textContent='STILL CAPTURE FAILED';},'image/png');}
    catch(_){status.textContent='STILL CAPTURE FAILED';}
  });
  const sourceSelect=document.getElementById('capture-audio-source'),find=document.getElementById('audio-input');
  function sourceMode(){
    const external=sourceSelect.value==='device';find.hidden=!external;device.hidden=!external;
  }
  sourceSelect.onchange=sourceMode;sourceMode();
  function closeResource(resource){
    if(!resource)return;
    resource.events?.close();resource.dest?.stream.getTracks().forEach(t=>t.stop());
    resource.ctx?.close().catch(()=>{});
  }
  function closeMix(){closeResource(mix);mix=null;}
  // The host mirror carries the whole capture mix before Move master volume.
  // Monitoring is opt-in and uses the same PCM format as MP4 capture.
  async function openSchwungAudio(monitor=false,onLost=()=>{}){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)throw Error('Audio context unavailable');
    const ctx=new AC({latencyHint:'interactive'}),dest=ctx.createMediaStreamDestination();
    const resource={ctx,dest,events:null};
    const gain=monitor?ctx.createGain():null;
    if(gain){gain.gain.value=0.7;gain.connect(ctx.destination);resource.gain=gain;}
    try{await ctx.resume();}catch(e){closeResource(resource);throw e;}
    return new Promise((resolve,reject)=>{
      const events=new EventSource('/stream-auto?v=2&audio=1');resource.events=events;
      let received=false,next=0,expected=-1,failed=false;
      const fail=()=>{if(failed)return;failed=true;clearTimeout(timeout);closeResource(resource);
        if(received)onLost();else reject(Error('Schwung audio unavailable'));};
      const timeout=setTimeout(fail,7000);
      events.onerror=fail;
      events.addEventListener('pcm',e=>{
        if(failed)return;
        let p,raw;try{p=JSON.parse(e.data);raw=atob(p.d||'');}catch(_){return;}
        const n=raw.length>>2,rate=Number(p.rate)||44100;
        if(!n||rate<8000||rate>192000)return;
        if(!received){received=true;clearTimeout(timeout);resolve(resource);}
        const now=ctx.currentTime;
        if(expected>=0&&p.pos!==expected){
          const gap=p.pos-expected;next=gap>0&&gap<rate/2?next+gap/rate:0;
        }
        expected=p.pos+n;
        if(next<now+.01||next>now+.35)next=now+.06;
        const buffer=ctx.createBuffer(2,n,rate),l=buffer.getChannelData(0),r=buffer.getChannelData(1);
        for(let i=0,o=0;i<n;i++,o+=4){
          let a=raw.charCodeAt(o)|(raw.charCodeAt(o+1)<<8),b=raw.charCodeAt(o+2)|(raw.charCodeAt(o+3)<<8);
          if(a&0x8000)a-=65536;if(b&0x8000)b-=65536;l[i]=a/32768;r[i]=b/32768;
        }
        const player=ctx.createBufferSource();player.buffer=buffer;player.connect(dest);
        if(gain)player.connect(gain);player.start(next);next+=n/rate;
      });
    });
  }
  const output=document.getElementById('audio-output-mode'),level=document.getElementById('audio-monitor-level');
  const monitorStatus=document.getElementById('audio-monitor-status');
  let monitor=null,monitorRequest=0;
  function stopMonitor(){monitorRequest++;closeResource(monitor);monitor=null;level.hidden=true;}
  output?.addEventListener('change',async()=>{
    stopMonitor();
    if(output.value==='move'){monitorStatus.textContent='MOVE OUTPUT / BROWSER MONITOR OFF';return;}
    const request=monitorRequest;
    monitorStatus.textContent='CONNECTING / ENABLE MIRROR DISPLAY ON MOVE';
    try{
      const resource=await openSchwungAudio(true,()=>{
        if(request!==monitorRequest)return;
        stopMonitor();output.value='move';monitorStatus.textContent='MONITOR DISCONNECTED / CHECK MOVE LINK';
      });
      if(request!==monitorRequest){closeResource(resource);return;}
      monitor=resource;level.hidden=false;monitor.gain.gain.value=Number(level.value);
      monitorStatus.textContent=output.value==='browser'
        ?'TURN MOVE MASTER VOLUME TO ZERO FOR BROWSER ONLY'
        :'MOVE + BROWSER / NETWORK DELAY EXPECTED';
    }catch(_){
      if(request!==monitorRequest)return;
      output.value='move';monitorStatus.textContent='NO AUDIO STREAM / ENABLE MIRROR DISPLAY AND CHECK MOVE LINK';
    }
  });
  level?.addEventListener('input',()=>{if(monitor)monitor.gain.gain.setTargetAtTime(Number(level.value),monitor.ctx.currentTime,.02);});
  window.addEventListener('pagehide',()=>{stopMonitor();closeMix();});
  async function schwungAudio(){
    mix=await openSchwungAudio(false,()=>{
      if(recorder?.state==='recording'){status.textContent='SCHWUNG STREAM LOST / RECORDING STOPPED';recorder.stop();}
    });
    return mix.dest.stream;
  }
  find.addEventListener('click',async()=>{
    if(!navigator.mediaDevices?.getUserMedia){status.textContent='AUDIO INPUT REQUIRES LOCALHOST. START THE INCLUDED AFTERTIME RELAY.';return;}
    let probe;
    try{
      probe=await navigator.mediaDevices.getUserMedia({audio:true});
      const inputs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput');
      device.replaceChildren();const first=document.createElement('option');first.value='';first.textContent='SELECT AUDIO INPUT';device.append(first);
      inputs.forEach((d,i)=>{const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||'Audio input '+(i+1);device.append(o);});
      status.textContent='SELECT MOVE USB AUDIO IF AVAILABLE';
    }catch(_){status.textContent='AUDIO INPUT PERMISSION UNAVAILABLE';}
    finally{probe?.getTracks().forEach(t=>t.stop());}
  });
  record.addEventListener('click',async()=>{
    if(pending){if(!dialog.open)dialog.showModal();return;}
    if(recorder?.state==='recording'){recorder.stop();return;}
    if(starting)return;
    if(!canvas.captureStream||typeof MediaRecorder==='undefined'){status.textContent='CANVAS RECORDING IS UNAVAILABLE IN THIS BROWSER';return;}
    const mime=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mime){status.textContent='THIS BROWSER CANNOT ENCODE MP4. USE A BROWSER WITH MP4 RECORDING SUPPORT OR CAPTURE EXTERNALLY.';return;}
    if(sourceSelect.value==='device'&&(!navigator.mediaDevices?.getUserMedia||!device.value)){
      status.textContent='FIND AND SELECT THE MOVE USB AUDIO INPUT ON LOCALHOST OR HTTPS FIRST';return;
    }
    let video,combined;starting=true;
    try{
      if(sourceSelect.value==='location'){
        stream=window.aftertimeLocationAudio?.stream();
        if(!stream){status.textContent='PLAY LOCATION AMBIENCE FIRST';return;}
      }else if(sourceSelect.value==='deck'){
        stream=window.aftertimeFileDeck?.stream();
        if(!stream){status.textContent='PLAY A FILE IN THE FILE DECK FIRST';return;}
      }else if(sourceSelect.value==='schwung'){
        status.textContent='CONNECTING TO SCHWUNG MIX / ENABLE MIRROR DISPLAY ON MOVE';
        stream=await schwungAudio();
      }else{
        stream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:{exact:device.value},echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:2}});
      }
      video=canvas.captureStream(30);combined=new MediaStream([...video.getVideoTracks(),...stream.getAudioTracks()]);
      stems=null;stemVideo=null;stemAudio=null;
      let stemDone=null;
      if(zipOption?.checked){
        stemAudio=await window.aftertimeCaptureZip.startAudio(stream);
        const pieces=[];stemVideo=new MediaRecorder(new MediaStream(video.getVideoTracks()),{mimeType:mime,videoBitsPerSecond:16000000});
        stemVideo.ondataavailable=e=>{if(e.data.size)pieces.push(e.data);};
        stemDone=new Promise(resolve=>{stemVideo.onstop=()=>resolve(new Blob(pieces,{type:'video/mp4'}));stemVideo.onerror=()=>resolve(null);});
        stemVideo.start(1000);
      }
      parts=[];recorder=new MediaRecorder(combined,{mimeType:mime,videoBitsPerSecond:16000000,audioBitsPerSecond:256000});
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
      const cleanup=()=>{combined.getTracks().forEach(t=>t.stop());stream?.getTracks().forEach(t=>t.stop());stream=null;closeMix();};
      recorder.onstop=async()=>{
        still.disabled=false;
        if(stemVideo&&stemAudio){
          try{
            if(stemVideo.state!=='inactive')stemVideo.stop();
            const [v,a]=await Promise.all([stemDone,stemAudio.stop()]);
            if(v)stems=[['video.mp4',v],['audio.wav',a]];
          }catch(_){stems=null;}
        }
        offer(new Blob(parts,{type:'video/mp4'}),'mp4');cleanup();record.textContent='RECORD MP4';
      };
      recorder.onerror=()=>{still.disabled=false;cleanup();record.textContent='RECORD MP4';status.textContent='RECORDING FAILED';};
      recorder.start(1000);still.disabled=true;record.textContent='STOP RECORDING';status.textContent='RECORDING CANVAS + SELECTED AUDIO';
    }catch(_){
      video?.getTracks().forEach(t=>t.stop());stream?.getTracks().forEach(t=>t.stop());stream=null;closeMix();
      status.textContent=sourceSelect.value==='schwung'?'NO SCHWUNG AUDIO. ENABLE MIRROR DISPLAY AND CHECK YOUR CONNECTION.':'AUDIO INPUT COULD NOT START. CHECK PERMISSIONS.';
    }finally{starting=false;}
  });
})();
