(() => {
  'use strict';
  const state={enabled:false,fx:false,size:.32,opacity:.85,position:'bottom-right',endpoint:'http://move.local:7681/stream-auto'};
  let stream=null, surface=null, pixels=null, last=0, watchdog=0, status=null;
  function report(s){if(status&&status.textContent!==s)status.textContent=s;}
  function decode(raw,format,d){
    if(format==='gray4'||format==='gray4_packed'){
      if(raw.length<4096)return false;
      for(let i=0;i<8192;i++){const b=raw.charCodeAt(i>>1),v=((i&1)?b&15:b>>4)*17,k=i*4;d[k]=d[k+1]=d[k+2]=v;d[k+3]=255;}
    }else{
      if(raw.length<1024)return false;
      for(let y=0;y<64;y++)for(let x=0;x<128;x++){const v=(raw.charCodeAt((y>>3)*128+x)>>(y&7))&1,k=(y*128+x)*4;d[k]=d[k+1]=d[k+2]=v*255;d[k+3]=255;}
    }
    return true;
  }
  function close(){if(stream)stream.close();stream=null;clearInterval(watchdog);last=0;}
  function connect(){
    close();if(!state.enabled)return;
    let url;try{url=new URL(state.endpoint);if(!['http:','https:'].includes(url.protocol))throw Error();}catch(_){report('Invalid stream URL');return;}
    if(!window.EventSource){report('Event streams unavailable');return;}
    if(!surface){surface=document.createElement('canvas');surface.width=128;surface.height=64;pixels=surface.getContext('2d').createImageData(128,64);}
    report('Connecting to Move display…');
    try{stream=new EventSource(url.href);}catch(_){report('Browser blocked the stream');return;}
    const current=stream;let started=Date.now();
    current.onmessage=e=>{
      if(stream!==current)return;
      try{const p=JSON.parse(e.data),raw=atob(p.data||'');if(decode(raw,p.format,pixels.data)){
        surface.getContext('2d').putImageData(pixels,0,0);last=Date.now();report('Move display connected');
      }}catch(_){report('Invalid display frame');}
    };
    current.onerror=()=>{if(stream===current)report('Disconnected / check mirroring and browser permissions');};
    watchdog=setInterval(()=>{if(Date.now()-(last||started)>12000){report('No display frames / check Move mirroring');}},3000);
  }
  function draw(ctx,w,h,affected){
    if(!state.enabled||state.fx!==affected||!last||Date.now()-last>12000)return;
    const width=w*state.size,height=width/2,pad=w*.018;
    const x=state.position.includes('right')?w-width-pad:pad,y=state.position.includes('bottom')?h-height-pad:pad;
    ctx.save();ctx.globalAlpha=state.opacity;ctx.imageSmoothingEnabled=false;
    ctx.fillStyle='#101819';ctx.fillRect(x-3,y-3,width+6,height+6);ctx.drawImage(surface,x,y,width,height);ctx.restore();
  }
  function mount(root){
    if(!root)return;
    root.innerHTML='<h3>Move display layer</h3><p class="source-note">Connect to Schwung display mirroring on your local network. Browser security may block HTTP streams from an HTTPS page.</p><div class="flight-controls"><label><input data-on type="checkbox"> ENABLE MIRROR</label><label><input data-fx type="checkbox"> INCLUDE IN GLOBAL FX</label><label>SIZE <input data-size type="range" min=".12" max=".9" step=".01" value=".32"></label><label>OPACITY <input data-opacity type="range" min="0" max="1" step=".01" value=".85"></label><label>POSITION <select data-position><option>bottom-right</option><option>bottom-left</option><option>top-right</option><option>top-left</option></select></label><label>STREAM URL <input data-url type="url"></label><button data-connect>RECONNECT</button></div><small data-status role="status">Mirror off</small>';
    const q=k=>root.querySelector('[data-'+k+']');status=q('status');q('url').value=state.endpoint;
    q('on').onchange=()=>{state.enabled=q('on').checked;if(state.enabled)connect();else{close();report('Mirror off');}};
    q('fx').onchange=()=>state.fx=q('fx').checked;
    for(const k of ['size','opacity'])q(k).oninput=()=>state[k]=Number(q(k).value);
    q('position').onchange=()=>state.position=q('position').value;
    q('connect').onclick=()=>{state.endpoint=q('url').value.trim();if(state.enabled)connect();else report('Enable mirror to connect');};
    q('url').onchange=()=>{state.endpoint=q('url').value.trim();if(state.enabled)connect();};
    window.addEventListener('pagehide',close);
  }
  window.aftertimeMirror={mount,draw,decode,state};
})();
