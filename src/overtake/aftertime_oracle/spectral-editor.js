(() => {
  'use strict';
  const N=32,clamp=n=>Math.max(0,Math.min(1,n));
  function mount(root,{values,send,write}){
    if(!root)return null;
    const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
    const file=root.querySelector('input[type=file]'),brush=root.querySelector('[data-brush]'),
      erase=root.querySelector('[data-erase]'),status=root.querySelector('[role=status]');
    let data=new Uint8Array(N*N),track=-1,pointer=null,last=null,history=[],pending=new Map(),scheduled=false,loaded=false;
    const hex=bytes=>Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
    function decode(text){
      if(typeof text!=='string'||!/^[0-9a-f]{2048}$/i.test(text))return null;
      return Uint8Array.from({length:N*N},(_,i)=>parseInt(text.slice(i*2,i*2+2),16));
    }
    function draw(){
      const w=canvas.width/N,h=canvas.height/N;
      for(let x=0;x<N;x++)for(let y=0;y<N;y++){
        const a=data[x*N+(N-1-y)]/255;
        ctx.fillStyle='rgb('+Math.round(10+105*a)+','+Math.round(19+205*a)+','+Math.round(21+182*a)+')';
        ctx.fillRect(x*w,y*h,w,h);
        ctx.strokeStyle='#162626';ctx.strokeRect(x*w,y*h,w,h);
      }
      const pos=clamp(Number(values.spectral_x)||0)*(N-1);
      ctx.strokeStyle='#e7bb77';ctx.lineWidth=2;ctx.beginPath();
      ctx.moveTo((pos+.5)*w,0);ctx.lineTo((pos+.5)*w,canvas.height);ctx.stroke();
    }
    function remember(){history.push(data.slice());if(history.length>12)history.shift();}
    function queue(frame){pending.set(frame,hex(data.slice(frame*N,(frame+1)*N)));if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;flush();});}}
    // Keep edits until the device echoes each frame.
    let sent=new Map();
    function flush(){
      for(const [frame,row] of pending)if(sent.get(frame)?.row!==row){
        write('spectral_frame',frame+':'+row);sent.set(frame,{row,time:performance.now(),tries:1});
      }
    }
    function replace(next,enable=true){
      data=next;for(let x=0;x<N;x++)queue(x);
      if(enable)send('spectral_mix',1);flush();draw();
    }
    function point(e){
      const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return null;
      return [Math.max(0,Math.min(31,Math.floor((e.clientX-r.left)/r.width*N))),
        Math.max(0,Math.min(31,Math.floor((e.clientY-r.top)/r.height*N)))];
    }
    function paint(p){
      const radius=Number(brush.value)||0;
      for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++){
        const x=p[0]+dx,y=p[1]+dy;if(x<0||x>=N||y<0||y>=N||dx*dx+dy*dy>radius*radius)continue;
        const i=x*N+(N-1-y);data[i]=erase.checked?0:255;queue(x);
      }
    }
    canvas.addEventListener('pointerdown',e=>{
      if(pointer!==null||!loaded)return;
      e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);remember();
      last=point(e);if(last)paint(last);send('spectral_mix',1);draw();
    });
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer)return;
      const p=point(e);if(!p)return;
      if(last){const steps=Math.max(Math.abs(p[0]-last[0]),Math.abs(p[1]-last[1]),1);
        for(let i=1;i<=steps;i++)paint([Math.round(last[0]+(p[0]-last[0])*i/steps),Math.round(last[1]+(p[1]-last[1])*i/steps)]);
      }else paint(p);
      last=p;draw();
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
      if(e.pointerId===pointer){pointer=null;last=null;flush();}
    });
    root.querySelector('[data-undo]').onclick=()=>{if(history.length){replace(history.pop());status.textContent='Previous spectrum restored.';}};
    root.querySelector('[data-clear]').onclick=()=>{remember();replace(new Uint8Array(N*N));status.textContent='Spectrum cleared.';};
    root.querySelector('[data-pattern]').onclick=()=>{
      remember();const next=new Uint8Array(N*N);
      for(let x=0;x<N;x++)for(let h=0;h<N;h++){
        const ridge=1+Math.floor(9*(1+Math.sin(x/N*Math.PI*2)));
        next[x*N+h]=Math.round(255*clamp(Math.exp(-Math.abs(h+1-ridge)*.7)/(1+h*.09)));
      }
      replace(next);status.textContent='Generated a moving harmonic pattern.';
    };
    file.onchange=async()=>{
      const image=file.files?.[0];if(!image)return;
      const startTrack=track,url=URL.createObjectURL(image);
      try{
        const img=new Image();img.src=url;await img.decode();
        if(startTrack!==track){status.textContent='Track changed during import. Choose the image again.';return;}
        const temp=document.createElement('canvas');temp.width=N;temp.height=N;
        const g=temp.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,N,N);g.drawImage(img,0,0,N,N);
        const pixels=g.getImageData(0,0,N,N).data,next=new Uint8Array(N*N);
        for(let x=0;x<N;x++)for(let y=0;y<N;y++){
          const i=(y*N+x)*4;next[x*N+(N-1-y)]=Math.round(.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]);
        }
        remember();replace(next);status.textContent='Image brightness mapped to harmonic levels.';
      }catch(_){status.textContent='Could not read that image.';}
      finally{URL.revokeObjectURL(url);file.value='';}
    };
    function update(){
      const current=Number(values.track_select)||0;
      if(current!==track){track=current;pointer=null;last=null;history=[];pending.clear();sent.clear();loaded=false;}
      const incoming=decode(values.spectral_data);
      if(incoming&&pointer===null){
        for(let x=0;x<N;x++){
          const row=hex(incoming.slice(x*N,(x+1)*N));
          if(pending.has(x)){
            if(row===pending.get(x)){pending.delete(x);sent.delete(x);}else {
              const prior=sent.get(x),wanted=pending.get(x);
              if(prior&&prior.row===wanted&&performance.now()-prior.time>750&&prior.tries<4){
                write('spectral_frame',x+':'+wanted);sent.set(x,{row:wanted,time:performance.now(),tries:prior.tries+1});
              }
              continue;
            }
          }
          data.set(incoming.slice(x*N,(x+1)*N),x*N);
        }
        loaded=true;
      }
      status.textContent=[...sent.values()].some(v=>v.tries>=4)?'Some spectrum frames were not acknowledged. Reapply the edit.':loaded?'Track '+(track+1)+' / 32 harmonics × 32 scan positions':'Waiting for spectrum from Move…';
      draw();
    }
    update();
    return {update,flush,snapshot:()=>hex(data),apply:text=>{const next=decode(text);if(next){remember();replace(next,false);return true;}return false;}};
  }
  window.aftertimeSpectral={mount};
})();
