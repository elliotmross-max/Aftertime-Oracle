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
  let entries=[],active=-1,opacity=.8,blend='source-over',frame=null,video=null,field=null,layer=null,status=null;
  try{
    const saved=JSON.parse(localStorage.getItem('aftertime-web-video-v1')||'[]');
    if(Array.isArray(saved))entries=saved.filter(e=>typeof e.url==='string'&&parse(e.url)).slice(0,50);
  }catch(_){}
  const save=()=>{try{localStorage.setItem('aftertime-web-video-v1',JSON.stringify(entries));}catch(_){}};
  function message(s){if(status)status.textContent=s;}
  function stop(){
    if(video){video.pause();video.removeAttribute('src');video.load();video=null;}
    if(frame){frame.remove();frame=null;}
    if(layer)layer.hidden=true;
    active=-1;message('Web video stopped.');
  }
  function fit(){
    if(!layer||!field)return;
    const wrap=field.parentElement.getBoundingClientRect(),r=field.getBoundingClientRect();
    const style=getComputedStyle(field).objectFit,ratio=field.width/field.height;
    let x=r.left,y=r.top,w=r.width,h=r.height;
    if(style==='contain'||style==='scale-down'){
      if(w/h>ratio){const nw=h*ratio;x+=(w-nw)/2;w=nw;}
      else {const nh=w/ratio;y+=(h-nh)/2;h=nh;}
    }
    Object.assign(layer.style,{left:(x-wrap.left)+'px',top:(y-wrap.top)+'px',width:w+'px',height:h+'px',opacity:String(opacity),mixBlendMode:blend==='source-over'?'normal':blend});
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
      if(!layer)return;
      frame=document.createElement('iframe');frame.title='External video player';
      frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src=embed(p);layer.append(frame);layer.hidden=false;fit();
      message('Provider player requested. Use the player controls if autoplay is blocked. Embedded video is excluded from exports.');
    }
  }
  function draw(c,w,h){
    if(!video||video.readyState<2||!video.videoWidth||!opacity)return;
    c.save();c.globalAlpha=opacity;c.globalCompositeOperation=blend;
    const scale=Math.max(w/video.videoWidth,h/video.videoHeight),vw=video.videoWidth*scale,vh=video.videoHeight*scale;
    c.drawImage(video,(w-vw)/2,(h-vh)/2,vw,vh);c.restore();
  }
  function mount(root){
    if(!root)return;
    field=document.getElementById('field');if(!field)return;
    layer=document.createElement('div');layer.className='web-video-layer';layer.hidden=true;field.parentElement.append(layer);
    if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(fit);ro.observe(field);ro.observe(field.parentElement);}
    window.addEventListener('resize',fit);
    const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;};
    const box=el('section');box.className='mix-console web-video-panel';root.append(box);
    box.append(el('h3','Web Video'),el('p','Add a YouTube or Vimeo link, or a direct HTTPS video URL. Provider players stay muted by default.'));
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
    playBtn.onclick=()=>play(Number(list.value));stopBtn.onclick=stop;
    remove.onclick=()=>{if(list.value==='')return;const i=Number(list.value);if(active===i)stop();else if(active>i)active--;entries.splice(i,1);save();refresh();};
    const row=el('div');row.className='web-video-row';row.append(url,name,add);box.append(row);
    const controls=el('div');controls.className='web-video-row';controls.append(list,playBtn,stopBtn,remove);box.append(controls);
    const lab=el('label','LAYER OPACITY '),range=el('input');range.type='range';range.min=0;range.max=1;range.step=.01;range.value=opacity;
    range.oninput=()=>{opacity=clamp(range.value);fit();};lab.append(range);box.append(lab);
    const bl=el('label','BLEND '),sel=el('select');
    for(const v of ['source-over','screen','multiply','lighten','difference']){const o=el('option',v);o.value=v;sel.append(o);}
    sel.onchange=()=>{blend=sel.value;fit();};bl.append(sel);box.append(bl,status,
      el('small','Direct videos can enter Stargate and exports when the server permits cross-origin access. YouTube and Vimeo frames cannot be sampled, warped or included in canvas recordings.'));
    refresh();
  }
  window.aftertimeWebVideo={parse,mount,draw,stop};
})();
