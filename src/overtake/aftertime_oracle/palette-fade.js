/* Palette interpolation, shared with the offline tests. Colors are display RGB. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.aftertimeFade=api;
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
  function sample(palettes,base,phase,intensity){
    const n=palettes.length;
    if(!n)return base;
    const pos=((phase%1)+1)%1*n, i=Math.floor(pos), t=pos-i;
    const eased=ease(t), amount=clamp(intensity);
    return base.map((color,k)=>color.map((v,c)=>{
      const a=palettes[i][k][c], b=palettes[(i+1)%n][k][c];
      return v+(a+(b-a)*eased-v)*amount;
    }));
  }
  function clock(){
    let last=null,phase=0;
    return {
      reset(){last=null;phase=0;},
      tick(now,seconds){
        if(last!==null&&now>=last)phase=(phase+(now-last)/1000/Math.max(1,Number(seconds)||1))%1;
        last=now;return phase;
      }
    };
  }
  function phaseAt(phase,x,y,spread){
    const offset=(x*.72+y*.28-.5)+Math.sin(x*5.1+y*3.2)*.11;
    return ((phase+offset*clamp(spread))%1+1)%1;
  }
  function factor(t,x,y,type,strength,width=.5){
    t=clamp(t);strength=clamp(strength);
    const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
    const cross=smooth(t);
    if(!type)return cross;
    let field=type===1?x:type===2?Math.hypot(x-.5,y-.5)*1.4142:
      .5+.25*Math.sin(x*39+y*17)+.25*Math.sin(x*73-y*51);
    const threshold=.12+.76*clamp(field);
    const band=.025+clamp(width)*.43;
    const wipe=smooth((t-threshold)/(2*band)+.5);
    return cross+(wipe-cross)*strength;
  }
    return {sample,clock,phaseAt,factor,ease};
});
