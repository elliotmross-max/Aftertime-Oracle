(() => {
  const modes=['Clock / Grain','Reverse Cloud','Harmonic Comb','Stereo Orbit'];
  const defaults=[[0,.65,.5,.55,.45,.5,.65,.7,.7],[2,.55,.35,.48,.35,.5,.4,.8,.8]];
  let returns=defaults.map(x=>x.slice()),colors=[[.35,.25,.35],[.35,.25,.35]],sends=Array(8).fill(0),grey=[0,.5,.55];
  let refresh=()=>{};
  function sync(params){
    const parse=s=>String(s).split(',').map(Number);
    if(typeof params.oracle_returns==='string'){
      const a=params.oracle_returns.split('|').map(parse);
      if(a.length===2&&a.every(x=>x.length===9&&x.every(Number.isFinite)))returns=a;
    }
    if(typeof params.oracle_colors==='string'){
      const a=params.oracle_colors.split('|').map(parse);
      if(a.length===2&&a.every(x=>x.length===3&&x.every(Number.isFinite)))colors=a;
    }
    if(typeof params.oracle_sends==='string'){const a=parse(params.oracle_sends);if(a.length===8&&a.every(Number.isFinite))sends=a;}
    if(typeof params.oracle_grey==='string'){const a=parse(params.oracle_grey);if(a.length===3&&a.every(Number.isFinite))grey=a;}
    refresh();
  }
  function mount(host,send){
    if(!host)return;
    const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
    host.append(el('p','Two shared stereo returns. Raise a track send to hear the wet signal.'));
    const fields=[];
    function range(parent,label,get,set){
      const row=el('label',label+' '),slider=el('input'),out=el('span');
      slider.type='range';slider.min=0;slider.max=1;slider.step=.01;
      slider.oninput=()=>{set(Number(slider.value));out.textContent=Math.round(slider.value*100)+'%';};
      row.append(slider,out);parent.append(row);
      fields.push(()=>{if(document.activeElement!==slider){slider.value=get();out.textContent=Math.round(get()*100)+'%';}});
    }
    const names=['Return level','Clock division','Feedback','Grain size','Pitch interval','Scatter','Tone','Stereo width'];
    for(let b=0;b<2;b++){
      const box=el('fieldset');box.append(el('legend','Oracle Return '+(b+1)));host.append(box);
      const characters={
        'Clock echoes':[[0,.65,.5,.55,.45,.5,.65,.7,.7],[.35,.25,.35]],
        'Reverse transmission':[[1,.7,.42,.74,.78,.75,.68,.42,.85],[.6,.45,.22]],
        'Tuned metal':[[2,.65,.25,.7,.22,.75,.35,.85,.55],[.3,.15,.65]],
        'Stereo drift':[[3,.7,.78,.65,.6,.5,.82,.6,.95],[.8,.7,.18]],
        'Cold spring':[[0,.6,.35,.6,.28,.5,.2,.75,.8],[.55,.9,.12]]
      };
      const preset=el('select');['Choose character',...Object.keys(characters)].forEach((n,i)=>{const o=el('option',n);o.value=i;preset.append(o);});
      const pl=el('label','Character ');pl.append(preset);box.append(pl);
      preset.onchange=()=>{const pair=Object.values(characters)[Number(preset.value)-1];if(!pair)return;
        returns[b]=pair[0].slice();colors[b]=pair[1].slice();
        send('oracle_return_'+b,returns[b].join(','));send('oracle_color_'+b,colors[b].join(','));preset.value=0;refresh();};
      const sel=el('select');modes.forEach((m,i)=>{const o=el('option',m);o.value=i;sel.append(o);});
      const lab=el('label','Algorithm ');lab.append(sel);box.append(lab);
      sel.onchange=()=>{returns[b][0]=Number(sel.value);send('oracle_return_'+b,returns[b].join(','));};
      fields.push(()=>{if(document.activeElement!==sel)sel.value=returns[b][0];});
      names.forEach((n,i)=>range(box,n,()=>returns[b][i+1],v=>{returns[b][i+1]=v;send('oracle_return_'+b,returns[b].join(','));}));
      ['MooniVibe depth','Gematria space','Vibe speed'].forEach((n,i)=>range(box,n,()=>colors[b][i],v=>{colors[b][i]=v;send('oracle_color_'+b,colors[b].join(','));}));
      for(let t=0;t<4;t++)range(box,'Track '+(t+1)+' send',()=>sends[t*2+b],v=>{sends[t*2+b]=v;send('oracle_send_'+t+'_'+b,v);});
    }
    const g=el('fieldset');g.append(el('legend','Fade to Grey'));host.append(g);
    ['Amount','Delay time','Feedback'].forEach((n,i)=>range(g,n,()=>grey[i],v=>{grey[i]=v;send('oracle_grey',grey.join(','));}));
    const hold=el('button','Hold to fade');hold.type='button';g.append(hold);
    let saved=null;
    const release=()=>{if(saved===null)return;grey[0]=saved;saved=null;send('oracle_grey',grey.join(','));refresh();};
    hold.onpointerdown=e=>{if(saved!==null)return;saved=grey[0];hold.setPointerCapture(e.pointerId);grey[0]=1;send('oracle_grey',grey.join(','));refresh();};
    hold.onpointerup=release;hold.onpointercancel=release;hold.onlostpointercapture=release;window.addEventListener('blur',release);
    refresh=()=>fields.forEach(f=>f());refresh();
  }
  window.aftertimeOracleReturns={mount,sync};
})();
