(() => {
  'use strict';
  const conditions=['Always','1 of 2','2 of 2','1 of 4','2 of 4','3 of 4','4 of 4'];
  function mount(root,send){
    if(!root)return;
    const title=document.createElement('h4'),grid=document.createElement('div');
    title.textContent='Step expression';grid.className='trig-controls';root.append(title,grid);
    let lane=0,step=0,settings=[1,100,0,0,100,100],lastEdit=0;
    const controls=[];
    const specs=[['Ratchets',1,8],['Chance',0,100],['Offset',0,99],['Condition',0,6],['Gate',1,100],['Velocity',1,100]];
    function format(i,v){return i===3?conditions[v]:i===0?String(v):v+'%';}
    function refresh(){title.textContent='Step '+String(step+1).padStart(2,'0')+' / '+(lane?'Drums':'Synth');
      controls.forEach(({input,out},i)=>{input.value=settings[i];out.textContent=format(i,settings[i]);});}
    specs.forEach(([name,min,max],i)=>{
      const label=document.createElement('label'),input=document.createElement(i===3?'select':'input'),out=document.createElement('output');
      label.textContent=name; if(i===3)conditions.forEach((c,j)=>{const o=document.createElement('option');o.value=j;o.textContent=c;input.append(o);});
      else {input.type='range';input.min=min;input.max=max;input.step=1;}
      input.oninput=()=>{settings[i]=Number(input.value);lastEdit=performance.now();out.textContent=format(i,settings[i]);send(lane,step,settings);};
      label.append(input,out);grid.append(label);controls.push({input,out});
    });
    const reset=document.createElement('button');reset.textContent='RESET STEP EXPRESSION';reset.onclick=()=>{
      settings=[1,100,0,0,100,100];lastEdit=performance.now();send(lane,step,settings);refresh();
    };root.append(reset);
    return (l,s,base,extra)=>{
      const changed=lane!==l||step!==s;lane=l;step=s;
      if(!changed&&performance.now()-lastEdit<600)return;
      const read=(str,offset)=>[0,2,4].map(i=>parseInt(String(str||'').slice(offset+i,offset+i+2),16));
      const a=read(base,(l*16+s)*6),b=read(extra,(l*16+s)*6);
      settings=[(a[0]||0)+1,Number.isFinite(a[1])?100-a[1]:100,a[2]||0,b[0]||0,b[1]||100,b[2]||100];refresh();
    };
  }
  window.aftertimeTrigEditor={mount};
})();
