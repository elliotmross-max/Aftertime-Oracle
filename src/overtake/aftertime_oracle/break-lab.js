// Offline break arrangement. The rendered slices can be transferred by the sampler.
(function(root){
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function render(a,points,rate,options={},b=null){
    if(!a?.length||!points?.length||!Number.isFinite(rate)||rate<8000)throw Error('Load a sample first.');
    const count=points.length,cycles=clamp(Math.round(options.cycles||1),1,8);
    if(a.length*cycles>rate*30)throw Error('The result exceeds the 30-second sampler limit.');
    const out=new Float32Array(a.length*cycles),markers=[];
    let seed=(options.seed||1)>>>0;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const chance=v=>rand()<clamp(Number(v)||0,0,1);
    const starts=points.map(x=>clamp(Math.round(x),0,a.length-1));
    const end=(p,i,len)=>i+1<p.length?p[i+1]:len;
    const attack=Math.round(clamp(options.attack||0,0,.25)*rate);
    const release=Math.round(clamp(options.release||0,0,.25)*rate);
    const grain=Math.max(8,Math.round(clamp(options.grainMs||35,10,120)*rate/1000));
    for(let cycle=0;cycle<cycles;cycle++){
      const useB=!!b?.length&&cycle===cycles-1&&chance(options.bChance??1);
      for(let i=0;i<count;i++){
      const src=useB?b:a,sp=useB?Array.from({length:count},(_,j)=>Math.floor(j*src.length/count)):starts;
      const anchor=clamp(Number(options.anchors?.[i%8]??0),0,1);
      let j=i;
      if(chance(options.shuffle)&&!chance(anchor)&&count>1)j=(i+1+Math.floor(rand()*(count-1)))%count;
      const from=sp[j],to=end(sp,j,src.length),length=Math.max(1,end(starts,i,a.length)-starts[i]);
      const repeat=chance(options.repeatChance)?[2,4,8][Math.floor(rand()*3)]:1;
      const reverse=chance(options.reverse),grainOn=chance(options.grainChance);
      const offset=cycle*a.length+starts[i];markers.push(offset);
      for(let k=0;k<length&&offset+k<out.length;k++){
        const cycleLen=Math.max(1,Math.floor(length/repeat));
        const phase=k%cycleLen,span=Math.max(1,to-from);
        let pos=reverse?to-1-(phase%span):from+(phase%span);
        if(grainOn){
          const base=reverse?to-1:from;
          const drift=(phase%span)/span*Math.max(0,span-grain);
          pos=base+(reverse?-1:1)*(drift+(Math.floor(phase/grain)%2)*grain*.25+phase%grain);
          pos=clamp(pos,from,to-1);
        }
        const p=Math.floor(pos),frac=pos-p;
        const sample=src[p]*(1-frac)+(src[Math.min(p+1,to-1)]||0)*frac;
        const env=Math.min(1,attack?phase/attack:1,release?(cycleLen-phase)/release:1);
        out[offset+k]=sample*Math.max(0,env);
      }
      }
    }
    return {samples:out,points:markers,seed};
  }
  root.aftertimeBreakLab={render};
})(typeof window==='undefined'?globalThis:window);
