/* File Deck performance processor. Schwung's live mix is already processed on Move. */
(() => {
  'use strict';
  let event=null;
  const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
  function set(data,bpm=120){
    const a=String(data||'-1').split(',').map(Number);
    event=a.length===9&&a[0]>=0&&a[0]<128?{id:a[0],m:a.slice(1).map(clamp),bpm}:null;
  }
  function attach(ctx,input,output){
    if(!ctx.createScriptProcessor){input.connect(output);return null;}
    const node=ctx.createScriptProcessor(1024,2,2),N=32768,ring=[new Float32Array(N),new Float32Array(N)],lp=[0,0];
    let pos=0,anchor=0,phase=0,wet=0,prior=-1;
    node.onaudioprocess=e=>{
      const src=[e.inputBuffer.getChannelData(0),e.inputBuffer.numberOfChannels>1?e.inputBuffer.getChannelData(1):e.inputBuffer.getChannelData(0)];
      const dst=[e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1)],ev=event,id=ev?.id??-1,m=ev?.m||Array(8).fill(0);
      if(id!==prior&&id>=0){phase=0;anchor=pos;}prior=id;
      const mode=id>=0?id%8:0,variant=id>=0?Math.floor(id/8)%4:0,div=[.0625,.125,.25,.5,1,2,4,8][Math.min(7,Math.floor(m[0]*7.999))];
      const len=Math.max(8,Math.min(N-2,Math.floor(ctx.sampleRate*60/Math.max(40,ev?.bpm||120)*div)));
      for(let i=0;i<src[0].length;i++){
        wet+=.008*((id>=0?m[1]:0)-wet);
        const off=Math.floor(phase)%len,frac=off/len;
        for(let ch=0;ch<2;ch++){
          const x=src[ch][i];let read=(anchor-len+off)&(N-1),y=x;
          if(mode===0)y=ring[ch][read];
          if(mode===1)y=x*(frac<.08+.88*m[5]?1:0);
          if(mode===2)y=ring[ch][(anchor-1-off)&(N-1)];
          if(mode===3)y=ring[ch][(anchor-1-Math.floor(off*(1+frac*.8)))&(N-1)];
          if(mode===4||mode===7)y=ring[ch][(pos-Math.max(1,Math.floor(len*(.2+.8*m[6]))))&(N-1)];
          if(mode===5){const q=2+m[5]*62;y=Math.round(x*q)/q;}
          if(mode===6)y=x*(.5+.5*Math.sin(frac*Math.PI*2+ch*Math.PI));
          if(mode===7)y*=frac<.08+.88*m[5]?1:0;
          lp[ch]+=(.015+m[4]*.7)*(y-lp[ch]);y=lp[ch]*(.5+.5*m[7]);
          ring[ch][pos]=x+y*m[3]*.88;dst[ch][i]=x+(y-x)*wet;
        }
        pos=(pos+1)&(N-1);phase=(phase+(.25+m[2]*3.75)*(1+.125*variant))%len;
      }
    };
    input.connect(node);node.connect(output);return node;
  }
  window.aftertimeBrowserPerformance={set,attach};
})();
