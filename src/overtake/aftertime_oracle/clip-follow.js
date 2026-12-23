/* Stargate visual clip follow actions. */
(() => {
  'use strict';
  const actions=['none','stop','again','previous','next','first','last','any','other','jump'];
  const labels=['No action','Stop','Play again','Previous','Next','First','Last','Any','Other','Jump'];
  const bound=(v,lo,hi,fallback)=>Number.isFinite(Number(v))?Math.max(lo,Math.min(hi,Number(v))):fallback;
  function normalize(f={}){
    if(!f||typeof f!=='object')f={};
    return {enabled:!!f.enabled,a:actions.includes(f.a)?f.a:'next',b:actions.includes(f.b)?f.b:'none',
      chance:bound(f.chance,0,100,100),linked:f.linked!==false,
      loops:Math.round(bound(f.loops,1,16,1)),beats:bound(f.beats,.25,64,4),
      jumpA:Math.round(bound(f.jumpA,0,11,0)),jumpB:Math.round(bound(f.jumpB,0,11,0))};
  }
  function duration(f,bars){return f.linked?Math.max(1,bars)*4*f.loops:f.beats;}
  function resolve(f,index,slots,random=Math.random){
    const chosenA=random()*100<f.chance,action=chosenA?f.a:f.b;
    if(action==='none'||action==='stop')return {action};
    if(action==='again')return {action,slot:index};
    if(action==='jump'){
      const slot=chosenA?f.jumpA:f.jumpB;
      return slots[slot]?{action,slot}:{action:'none'};
    }
    const group=[index];
    for(let i=index-1;i>=0&&slots[i];i--)group.unshift(i);
    for(let i=index+1;i<slots.length&&slots[i];i++)group.push(i);
    const at=group.indexOf(index);
    if(action==='previous')return {action,slot:group[(at+group.length-1)%group.length]};
    if(action==='next')return {action,slot:group[(at+1)%group.length]};
    if(action==='first')return {action,slot:group[0]};
    if(action==='last')return {action,slot:group[group.length-1]};
    const choices=action==='other'&&group.length>1?group.filter(n=>n!==index):group;
    return {action,slot:choices[Math.min(choices.length-1,Math.floor(random()*choices.length))]};
  }
  window.aftertimeClipFollow={actions,labels,normalize,duration,resolve};
})();
