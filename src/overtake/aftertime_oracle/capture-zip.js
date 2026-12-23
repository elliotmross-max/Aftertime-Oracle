(() => {
  'use strict';
  const enc=new TextEncoder();
  const table=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
  function crc(bytes){let c=0xffffffff;for(const v of bytes)c=table[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
  function header(size,fields){
    const a=new Uint8Array(size),v=new DataView(a.buffer);
    for(const [off,n,width] of fields)width===2?v.setUint16(off,n,true):v.setUint32(off,n,true);
    return a;
  }
  async function zip(files){
    let offset=0,centralSize=0;const local=[],central=[];
    for(const [name,blob] of files){
      const n=enc.encode(name),data=new Uint8Array(await blob.arrayBuffer()),sum=crc(data);
      if(data.length>0xffffffff||offset+data.length+30+n.length>0xffffffff)throw Error('ZIP exceeds 4 GB');
      const h=header(30,[[0,0x04034b50,4],[4,20,2],[6,0x800,2],[14,sum,4],[18,data.length,4],[22,data.length,4],[26,n.length,2]]);
      const c=header(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x800,2],[16,sum,4],[20,data.length,4],[24,data.length,4],[28,n.length,2],[42,offset,4]]);
      local.push(h,n,data);central.push(c,n);offset+=30+n.length+data.length;centralSize+=46+n.length;
    }
    return new Blob([...local,...central,header(22,[[0,0x06054b50,4],[8,files.length,2],[10,files.length,2],[12,centralSize,4],[16,offset,4]])],{type:'application/zip'});
  }
  function wav(chunks,rate){
    const frames=chunks.reduce((n,c)=>n+c[0].length,0),channels=2,bytes=frames*channels*2;
    if(bytes>0xffffffff-36)throw Error('WAV exceeds 4 GB');
    const a=new Uint8Array(44+bytes),v=new DataView(a.buffer);
    const str=(off,s)=>{for(let i=0;i<s.length;i++)a[off+i]=s.charCodeAt(i);};
    str(0,'RIFF');v.setUint32(4,36+bytes,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);
    v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);
    v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,bytes,true);
    let off=44;for(const chunk of chunks)for(let i=0;i<chunk[0].length;i++)for(let ch=0;ch<2;ch++){
      const x=Math.max(-1,Math.min(1,(chunk[ch]||chunk[0])[i]));v.setInt16(off,Math.round(x*(x<0?32768:32767)),true);off+=2;
    }
    return new Blob([a],{type:'audio/wav'});
  }
  async function startAudio(stream){
    const AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();await ctx.resume();
    const source=ctx.createMediaStreamSource(stream),processor=ctx.createScriptProcessor(4096,2,2),silent=ctx.createGain(),chunks=[];
    silent.gain.value=0;source.connect(processor);processor.connect(silent);silent.connect(ctx.destination);
    processor.onaudioprocess=e=>{const b=e.inputBuffer;chunks.push(Array.from({length:Math.min(2,b.numberOfChannels)},(_,i)=>new Float32Array(b.getChannelData(i))));};
    return {async stop(){processor.onaudioprocess=null;source.disconnect();processor.disconnect();silent.disconnect();await ctx.close();return wav(chunks,ctx.sampleRate);}};
  }
  window.aftertimeCaptureZip={zip,wav,startAudio};
})();
