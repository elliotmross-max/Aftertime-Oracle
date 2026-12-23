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
    let pos=0,anchor=0,phase=0,wet=0,prior=-1,elapsed=0;
    const bp=[0,0];
    node.onaudioprocess=e=>{
      const src=[e.inputBuffer.getChannelData(0),e.inputBuffer.numberOfChannels>1?e.inputBuffer.getChannelData(1):e.inputBuffer.getChannelData(0)];
      const dst=[e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1)],ev=event,id=ev?.id??-1,m=ev?.m||Array(8).fill(0);
      if(id!==prior&&id>=0){phase=0;elapsed=0;anchor=pos;}prior=id;
      const mode=id>=0?id%8:0,variant=id>=0?Math.floor(id/8)%4:0,div=[.0625,.125,.25,.5,1,2,4,8][Math.min(7,Math.floor(m[0]*7.999))];
      const len=Math.max(8,Math.min(N-2,Math.floor(ctx.sampleRate*60/Math.max(40,ev?.bpm||120)*div)));
      for(let i=0;i<src[0].length;i++){
        wet+=.008*((id>=0?m[1]:0)-wet);
        const off=Math.floor(phase)%len,frac=off/len;
        for(let ch=0;ch<2;ch++){
          const x=src[ch][i];let read=(anchor-len+off)&(N-1),y=x;
          if(id>=64&&id<112){
            const sweep=.5+.5*Math.sin(frac*Math.PI*2),tone=clamp(m[4]+(sweep-.5)*(id<96?m[2]:0)*.65);
            const g=.002+tone*tone*.85,k=1.9-1.65*m[3],drive=1+4*m[5],mask=id-96,extra=Math.floor(m[2]*15.999);
            let input=x;
            if(id>=96&&(mask&2))input=Math.tanh(input*drive)/drive;
            if(id>=96&&(mask&4)){const q=4+m[6]*60;input=Math.floor(input*q+.5)/q;}
            const band=(bp[ch]+g*(input-lp[ch]))/(1+g*(g+k)),low=lp[ch]+g*band;
            bp[ch]=2*band-bp[ch];lp[ch]=2*low-lp[ch];
            const high=input-k*band-low;
            if(id<96){
              y=[low,high,band,low+high,Math.tanh(low*drive)/drive,band+low*.35,x-low*.8,low*(.5+.5*sweep)+band*(1-sweep)][mode];
            }else{
              y=mask&1?low:input;
              if(mask&8)y=.5*y+.5*ring[ch][(pos-Math.max(1,Math.floor(len*(.2+.8*m[6]))))&(N-1)];
              if(extra&1)y*=frac<.1+.85*m[5]?1:0;
              if(extra&2)y=.5*y+.5*ring[ch][(anchor-1-off)&(N-1)];
              if(extra&4)y=Math.asin(Math.sin(y*2.5*Math.PI/2))*2/Math.PI;
              if(extra&8)y*=Math.sin(frac*100.530965);
            }
            y*=.5+.5*m[7];ring[ch][pos]=x+y*m[3]*.45;dst[ch][i]=x+(y-x)*wet;continue;
          }
          if(id>=112){ring[ch][pos]=x;dst[ch][i]=x;continue;}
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
        pos=(pos+1)&(N-1);elapsed=Math.min(2,elapsed+1/ctx.sampleRate);
        const acceleration=id>=0&&id<64&&mode===0?1+elapsed*m[5]*4:1;
        phase=(phase+(.25+m[2]*3.75)*(1+.125*variant)*acceleration)%len;
      }
    };
    input.connect(node);node.connect(output);return node;
  }
  window.aftertimeBrowserPerformance={set,attach};
})();
