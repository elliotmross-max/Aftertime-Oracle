/* Browser-owned video sources. Provider embeds remain in their own frames. */
(() => {
  'use strict';
  const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
  function parse(input){
    let u;try{u=new URL(input);}catch(_){return null;}
    if(u.protocol!=='https:'||u.username||u.password)return null;
    const host=u.hostname.toLowerCase().replace(/^www\./,'');
    const id=s=>/^[A-Za-z0-9_-]{11}$/.test(s||'')?s:null;
    const list=s=>/^[A-Za-z0-9_-]{12,64}$/.test(s||'')?s:null;
    if(['youtube.com','m.youtube.com','youtu.be','youtube-nocookie.com'].includes(host)){
      const parts=u.pathname.split('/').filter(Boolean);
      const video=id(host==='youtu.be'?parts[0]:u.searchParams.get('v')||(['embed','shorts','live'].includes(parts[0])?parts[1]:''));
      if(video)return {kind:'youtube',id:video};
      const playlist=list(u.searchParams.get('list'));
      return playlist?{kind:'playlist',id:playlist}:null;
    }
    if(['vimeo.com','player.vimeo.com'].includes(host)){
      const parts=u.pathname.split('/').filter(Boolean),n=parts.findIndex(s=>/^\d{3,12}$/.test(s));
      if(n<0)return null;
      const hash=u.searchParams.get('h')||parts[n+1]||'';
      return {kind:'vimeo',id:parts[n],hash:/^[a-f0-9]{6,24}$/i.test(hash)?hash:''};
    }
    if(/\.(mp4|webm|ogv)$/i.test(u.pathname))return {kind:'direct',id:u.href};
    return null;
  }
  function embed(item){
    if(item.kind==='vimeo'){
      const q=new URLSearchParams({autoplay:'1',muted:'1',loop:'1',title:'0',byline:'0',portrait:'0',dnt:'1'});
      if(item.hash)q.set('h',item.hash);
      return 'https://player.vimeo.com/video/'+item.id+'?'+q;
    }
    const q=new URLSearchParams({autoplay:'1',mute:'1',playsinline:'1',controls:'1'});
    if(item.kind==='playlist'){q.set('listType','playlist');q.set('list',item.id);}
    else {q.set('loop','1');q.set('playlist',item.id);}
    return 'https://www.youtube-nocookie.com/embed/'+(item.kind==='playlist'?'videoseries':item.id)+'?'+q;
  }
  let entries=[],active=-1,opacity=.8,blend='source-over',frame=null,video=null,status=null,playerHost=null;
  try{
    const saved=JSON.parse(localStorage.getItem('aftertime-web-video-v1')||'[]');
    if(Array.isArray(saved))entries=saved.filter(e=>typeof e.url==='string'&&parse(e.url)).slice(0,50);
  }catch(_){}
  const save=()=>{try{localStorage.setItem('aftertime-web-video-v1',JSON.stringify(entries));}catch(_){}};
  function message(s){if(status)status.textContent=s;}
  function stop(){
    if(video){video.pause();video.removeAttribute('src');video.load();video=null;}
    if(frame){frame.remove();frame=null;}
    active=-1;message('Web video stopped.');
  }
  async function play(index){
    const item=entries[index],p=item&&parse(item.url);if(!p)return;
    stop();active=index;
    if(p.kind==='direct'){
      video=document.createElement('video');video.crossOrigin='anonymous';video.muted=true;video.loop=true;video.playsInline=true;
      const current=video;
      current.onerror=()=>{if(video===current)message('Video unavailable or blocked by the server. Try a local upload.');};
      current.src=p.id;
      try{await current.play();if(video===current)message('Direct video playing in the rendered field.');}
      catch(_){if(video===current)message('Playback failed. The server must allow cross-origin video access.');}
    }else{
      if(!playerHost)return;
      frame=document.createElement('iframe');frame.title='External video player';
      frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src=embed(p);playerHost.append(frame);
      message('Use the visible provider player for playback and volume. Provider video is excluded from Stargate and exports.');
    }
  }
  function draw(c,w,h){
    if(!video||video.readyState<2||!video.videoWidth||!opacity)return;
    c.save();c.globalAlpha=opacity;c.globalCompositeOperation=blend;
    const transformed=window.aftertimeMediaTransform?.render(video,w,h);
    if(transformed)c.drawImage(transformed,0,0,w,h);
    else {const scale=Math.max(w/video.videoWidth,h/video.videoHeight),vw=video.videoWidth*scale,vh=video.videoHeight*scale;
      c.drawImage(video,(w-vw)/2,(h-vh)/2,vw,vh);}
    c.restore();
  }
  function mount(root){
    if(!root)return;
    const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;};
    const box=el('section');box.className='mix-console web-video-panel';root.append(box);
    box.append(el('h3','Web Video'),el('p','YouTube and Vimeo open in a visible provider player. Direct HTTPS video can enter Stargate when its server allows cross-origin access.'));
    const url=el('input');url.type='url';url.placeholder='https://…';url.setAttribute('aria-label','Video URL');
    const name=el('input');name.placeholder='Optional name';name.setAttribute('aria-label','Video name');
    const add=el('button','ADD LINK'),list=el('select');list.setAttribute('aria-label','Saved web videos');
    const playBtn=el('button','PLAY'),stopBtn=el('button','STOP'),remove=el('button','REMOVE');
    status=el('small','Web video stopped.');status.setAttribute('role','status');
    function refresh(){list.replaceChildren();entries.forEach((e,i)=>{const o=el('option',e.name||e.url);o.value=i;list.append(o);});}
    add.onclick=()=>{const p=parse(url.value.trim());if(!p){message('Enter a supported YouTube, Vimeo, or HTTPS .mp4, .webm or .ogv URL.');return;}
      const link=url.value.trim(),existing=entries.findIndex(e=>e.url===link);
      if(existing>=0){list.value=String(existing);message('Link already saved.');return;}
      if(entries.length>=50){message('Remove a saved link first.');return;}
      entries.push({url:link,name:name.value.trim().slice(0,80)||''});save();refresh();list.value=String(entries.length-1);url.value='';name.value='';message('Link saved in this browser.');};
    playBtn.onclick=()=>{sound.textContent='DIRECT VIDEO SOUND: OFF';void play(Number(list.value));};
    stopBtn.onclick=()=>{stop();sound.textContent='DIRECT VIDEO SOUND: OFF';};
    remove.onclick=()=>{if(list.value==='')return;const i=Number(list.value);if(active===i)stop();else if(active>i)active--;entries.splice(i,1);save();refresh();};
    const row=el('div');row.className='web-video-row';row.append(url,name,add);box.append(row);
    const controls=el('div');controls.className='web-video-row';controls.append(list,playBtn,stopBtn,remove);box.append(controls);
    const lab=el('label','LAYER OPACITY '),range=el('input');range.type='range';range.min=0;range.max=1;range.step=.01;range.value=opacity;
    range.oninput=()=>{opacity=clamp(range.value);};lab.append(range);box.append(lab);
    const bl=el('label','BLEND '),sel=el('select');
    for(const v of ['source-over','screen','multiply','lighten','difference']){const o=el('option',v);o.value=v;sel.append(o);}
    sel.onchange=()=>{blend=sel.value;};bl.append(sel);
    const sample=el('button','SEND DIRECT VIDEO AUDIO TO SAMPLER');
    const sound=el('button','DIRECT VIDEO SOUND: OFF');
    sound.onclick=()=>{if(!video){message('Play a direct video first.');return;}video.muted=!video.muted;sound.textContent='DIRECT VIDEO SOUND: '+(video.muted?'OFF':'ON');};
    sample.onclick=async()=>{
      const p=entries[Number(list.value)]&&parse(entries[Number(list.value)].url);
      if(p?.kind!=='direct'){message('Choose a direct video URL or import a local video in the sampler.');return;}
      if(!window.aftertimeLoadSampleFile){message('Open the drum sampler first.');return;}
      try{message('Loading direct video…');const response=await fetch(p.id);
        if(!response.ok)throw Error('Video request failed.');
        const size=Number(response.headers.get('Content-Length'));if(size>100000000)throw Error('Video exceeds 100 MB.');
        const blob=await response.blob();if(blob.size>100000000)throw Error('Video exceeds 100 MB.');
        await window.aftertimeLoadSampleFile(new File([blob],'web-video.mp4',{type:blob.type||'video/mp4'}));
        message('Audio sent to the drum sampler. Open Drum Samples / Break Slicer to edit it.');
      }catch(e){message(e.message||'The server does not allow cross-origin access.');}
    };
    playerHost=el('div');playerHost.className='provider-player';
    box.append(bl,sound,sample,playerHost,status,
      el('small','For editable video and audio sampling, import a local file you have permission to use. YouTube and Vimeo players remain separate.'));
    refresh();
  }
  window.aftertimeWebVideo={parse,mount,draw,stop};
})();
