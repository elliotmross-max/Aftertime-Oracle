(() => {
  'use strict';
  const state={enabled:false,playing:false,seconds:12,fade:3,index:0,items:[]};
  let started=0,buffer=null,ctx=null,enableButton=null,playButton=null;
  const envs=()=>window.aftertimeEnvironments?.environments||[];
  function manual(){
    state.enabled=false;state.playing=false;
    if(enableButton)enableButton.textContent='PLAYLIST OFF';
    if(playButton)playButton.textContent='RUN';
    for(const item of state.items)if(item.type==='video')item.el.pause();
  }
  function reset(){started=performance.now();state.index%=Math.max(1,state.items.length);}
  function advance(d=1){state.index=(state.index+d+Math.max(1,state.items.length))%Math.max(1,state.items.length);reset();}
  function addEnvironment(id){const e=envs().find(x=>x.id===id);if(e){state.items.push({type:'env',id,name:e.name});reset();}}
  function addFiles(files){
    for(const file of files){
      if(!file.type.startsWith('image/')&&!file.type.startsWith('video/'))continue;
      const url=URL.createObjectURL(file),video=file.type.startsWith('video/');
      const el=video?document.createElement('video'):new Image();
      if(video){el.muted=true;el.loop=true;el.playsInline=true;el.preload='auto';}
      el.src=url;state.items.push({type:video?'video':'image',name:file.name,el,url});
    }
    reset();
  }
  function paint(c,w,h,item,opts){
    if(item.type==='env'){window.aftertimeEnvironments?.draw(c,w,h,{...opts,id:item.id});return;}
    const el=item.el,iw=el.videoWidth||el.naturalWidth,ih=el.videoHeight||el.naturalHeight;
    if(!iw||!ih)return;
    const scale=Math.max(w/iw,h/ih);c.drawImage(el,(w-iw*scale)/2,(h-ih*scale)/2,iw*scale,ih*scale);
  }
  function source(w,h,opts){
    if(!state.enabled||!state.items.length){for(const item of state.items)if(item.type==='video'&&!item.el.paused)item.el.pause();return null;}
    if(!buffer){buffer=document.createElement('canvas');ctx=buffer.getContext('2d');}
    if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h;}
    if(!started)reset();
    const duration=Math.max(1,state.seconds)*1000;
    let elapsed=performance.now()-started;
    if(state.playing&&elapsed>=duration){const n=Math.floor(elapsed/duration);state.index=(state.index+n)%state.items.length;started+=n*duration;elapsed%=duration;}
    const fade=Math.min(state.fade,state.seconds)*1000;
    const amount=state.playing&&fade>0?Math.max(0,Math.min(1,(elapsed-(duration-fade))/fade)):0;
    const next=(state.index+1)%state.items.length;
    state.items.forEach((item,i)=>{
      if(item.type!=='video')return;
      if(i===state.index||(amount>0&&i===next)){if(item.el.paused)item.el.play().catch(()=>{});}
      else if(!item.el.paused)item.el.pause();
    });
    ctx.globalAlpha=1;ctx.fillStyle='#080c10';ctx.fillRect(0,0,w,h);
    paint(ctx,w,h,state.items[state.index],opts);
    if(amount>0&&next!==state.index){ctx.globalAlpha=amount;paint(ctx,w,h,state.items[next],opts);ctx.globalAlpha=1;}
    return buffer;
  }
  function mount(root){
    if(!root)return;
    const row=document.createElement('div');row.className='rack-options';
    const button=(name,fn)=>{const b=document.createElement('button');b.textContent=name;b.onclick=fn;row.append(b);return b;};
    const list=document.createElement('ol');list.className='playlist-list';
    function refresh(){list.replaceChildren();state.items.forEach((item,i)=>{const li=document.createElement('li');li.textContent=(i===state.index?'▶ ':'')+item.name;list.append(li);});}
    const enable=button('PLAYLIST OFF',()=>{state.enabled=!state.enabled;enable.textContent=state.enabled?'PLAYLIST ON':'PLAYLIST OFF';reset();refresh();});
    enableButton=enable;
    const play=button('RUN',()=>{state.playing=!state.playing;play.textContent=state.playing?'PAUSE':'RUN';reset();});
    playButton=play;
    button('PREV',()=>{advance(-1);refresh();});button('NEXT',()=>{advance();refresh();});
    const select=document.createElement('select');envs().forEach(e=>{const o=document.createElement('option');o.value=e.id;o.textContent=e.name;select.append(o);});row.append(select);
    button('ADD ENV',()=>{addEnvironment(select.value);refresh();});
    const input=document.createElement('input');input.type='file';input.accept='image/*,video/*';input.multiple=true;input.onchange=()=>{addFiles(input.files);input.value='';refresh();};
    const label=document.createElement('label');label.textContent='ADD MEDIA ';label.append(input);row.append(label);
    for(const [key,min,max] of [['seconds',2,60],['fade',0,15]]){
      const l=document.createElement('label');l.textContent=key.toUpperCase()+' ';
      const n=document.createElement('input');n.type='number';n.min=min;n.max=max;n.value=state[key];n.onchange=()=>{state[key]=Math.max(min,Math.min(max,Number(n.value)||min));n.value=state[key];reset();};l.append(n);row.append(l);
    }
    button('CLEAR LIST',()=>{state.items.forEach(x=>{if(x.type==='video')x.el.pause();if(x.url)URL.revokeObjectURL(x.url);});state.items=[];state.index=0;reset();refresh();});
    root.append(row,list);
    setInterval(()=>{if(state.enabled&&state.playing)refresh();},500);
  }
  window.aftertimePlaylist={state,source,mount,manual,resume(enabled,playing){
    state.enabled=enabled;state.playing=playing;reset();
    if(enableButton)enableButton.textContent=enabled?'PLAYLIST ON':'PLAYLIST OFF';
    if(playButton)playButton.textContent=playing?'PAUSE':'RUN';
  }};
})();
