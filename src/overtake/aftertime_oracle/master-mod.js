(() => {
  'use strict';
  const sourceNames=['LFO 1','LFO 2','LFO 3','LFO 4','Envelope 1','Envelope 2','Low band','Mid band','High band','Drum sidechain 1','Drum sidechain 2','Drum sidechain 3','Drum sidechain 4','Focused synth LFO 1','Focused synth LFO 2','Rack amp envelope','Rack filter envelope','Video LFO 1 (browser)','Video LFO 2 (browser)','Video envelope 1 (browser)','Video envelope 2 (browser)'];
  const targets=['Echo return','Echo time','Echo feedback','Echo tone','Echo crossfeed','Echo sync','Echo saturation','Echo to space','Space return','Space type','Space decay','Space bass decay','Space treble','Space predelay','Space diffusion','Space width','Filter cutoff','Filter resonance','Filter mode','Filter mix'];
  const triggers=['Rack audio','Held synth notes','Low band','Mid band','High band','Drum sidechain 1','Drum sidechain 2','Drum sidechain 3','Drum sidechain 4'];
  const shapes=['Sine','Triangle','Saw','Pulse'];
  const defaults=()=>[.25,0,1,.02,.25,.5,.3];
  let sources=Array.from({length:6},defaults),routes=Array.from({length:16},()=>[-1,0,0,0]),meters=Array(21).fill(0);
  let root,send,refreshers=[];
  const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;};
  function sync(a,b,c){
    if(typeof a==='string'){const rows=a.split('|').map(x=>x.split(',').map(Number));if(rows.length===6&&rows.every(x=>x.length===7&&x.every(Number.isFinite)))sources=rows;}
    if(typeof b==='string'){const rows=b.split('|').map(x=>x.split(',').map(Number));if(rows.length===16&&rows.every(x=>x.length===4&&x.every(Number.isFinite)))routes=rows;}
    if(typeof c==='string'){const n=c.split('|').map(Number);if(n.length===21)meters=n;}
    refreshers.forEach(fn=>fn());window.aftertimePatchbay?.refresh();
  }
  function mount(node,writer){
    if(!node)return;root=node;send=writer;refreshers=[];
    root.append(el('h3','Master modulation'),el('p','Routes run on Move before the master echo and space returns. Choose a source, destination and depth. Filter and effect controls retain their base values.'));
    const grid=el('div');grid.className='master-mod-grid';root.append(grid);
    function field(box,name,opts,get,set,min=0,max=1){
      const label=el('label',name+' '),input=el(opts?'select':'input'),out=el('output');
      if(opts)opts.forEach((t,i)=>{const o=el('option',t);o.value=String(i);input.append(o);});
      else {input.type='range';input.min=min;input.max=max;input.step=.01;}
      label.append(input,out);box.append(label);
      const update=()=>{if(document.activeElement!==input)input.value=String(opts?Math.round(get()*(opts.length-1)):get());out.textContent=opts?'':Math.round(get()*100)+'%';};
      input.oninput=()=>{set(opts?Number(input.value)/(opts.length-1):Number(input.value));update();};
      refreshers.push(update);update();
    }
    for(let i=0;i<6;i++){
      const box=el('section');box.className='mod-panel';grid.append(box);box.append(el('h4',sourceNames[i]));
      const meter=el('output');box.append(meter);refreshers.push(()=>meter.textContent='Signal '+meters[i].toFixed(2));
      const write=()=>send('master_src_'+i,sources[i].join(','));
      const add=(name,k,opts)=>field(box,name,opts,()=>sources[i][k],v=>{sources[i][k]=v;write();});
      if(i<4){add('Shape',1,shapes);add('Rate',0);add('Clock',2,['Free','Tempo']);}
      else {add('Gate source',1,triggers);add('Attack',3);add('Decay',4);add('Sustain',5);add('Release',6);}
    }
    const details=el('details'),summary=el('summary','ROUTING MATRIX / 16 ROUTES'),routeGrid=el('div');routeGrid.className='master-mod-grid';details.append(summary,routeGrid);root.append(details);details.open=true;
    for(let i=0;i<16;i++){
      const box=el('section');box.className='mod-panel';box.append(el('h4','ROUTE '+(i+1)));routeGrid.append(box);
      const write=()=>{send('master_route_'+i,routes[i].join(','));window.aftertimePatchbay?.refresh();};
      function choice(name,opts,k,offset){
        const label=el('label',name+' '),s=el('select');opts.forEach((n,j)=>{const o=el('option',n);o.value=String(j+offset);s.append(o);});
        label.append(s);box.append(label);const update=()=>{if(document.activeElement!==s)s.value=String(routes[i][k]);};
        s.onchange=()=>{routes[i][k]=Number(s.value);write();};refreshers.push(update);update();
      }
      choice('Source',['Off',...sourceNames],0,-1);choice('Destination',targets,1,0);
      field(box,'Depth',null,()=>routes[i][2],v=>{routes[i][2]=v;write();},-1,1);
      field(box,'Slew',null,()=>routes[i][3],v=>{routes[i][3]=v;write();});
    }
    refreshers.forEach(fn=>fn());
  }
  function addRoute(source,target,depth=.5,slew=.04){
    const at=routes.findIndex(r=>r[0]<0);if(at<0)return false;
    routes[at]=[Number(source),Number(target),Math.max(-1,Math.min(1,Number(depth)||0)),Math.max(0,Math.min(1,Number(slew)||0))];
    if(send)send('master_route_'+at,routes[at].join(','));refreshers.forEach(fn=>fn());window.aftertimePatchbay?.refresh();return true;
  }
  window.aftertimeMasterMod={mount,sync,addRoute,needsVideo:()=>routes.some(r=>r[0]>=17),snapshot:()=>routes.map(r=>r.slice()),sourceNames,targetNames:targets};
})();
