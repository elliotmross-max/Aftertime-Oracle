(() => {
  'use strict';
  const targets=['OFF','FILTER CUTOFF','FM DEPTH','PULSE / SHAPE WIDTH','DRIVE','DRUM TUNE','COLOR','WARP','MOTION','FX RETURN','FIELD INTENSITY','IMAGE ECHO','COLOR + CUTOFF','WARP + FM','MOTION + FX','GLOBAL VIDEO FX','TABLE X','TABLE Y','TABLE MIX','ORBIT DEPTH','OSC 2 MIX','SPREAD','TABLE XY','COLOR + MOTION','WAVEFORM SCAN'];
  function mount(container,values,send){
    if(!container)return;
    for(let i=1;i<=2;i++){
      const prefix='lfo'+i+'_',panel=document.createElement('section');panel.className='mod-panel';
      const title=document.createElement('h4');title.textContent='LFO '+i;panel.append(title);
      function select(label,key,options){const wrap=document.createElement('label');wrap.textContent=label;const el=document.createElement('select');options.forEach((name,index)=>{const o=document.createElement('option');o.value=index;o.textContent=name;el.append(o);});el.value=String(values[prefix+key]||0);el.addEventListener('change',()=>send(prefix+key,Number(el.value)));wrap.append(el);panel.append(wrap);}
      select('ROUTE', 'target',targets);select('SHAPE','shape',['SINE','TRIANGLE','SAW','PULSE']);select('CLOCK','sync',['FREE','TEMPO']);
      for(const [key,label] of [['rate','RATE'],['depth','DEPTH']]){
        const wrap=document.createElement('label');wrap.textContent=label;const input=document.createElement('input');input.type='range';input.min=0;input.max=1;input.step=.01;input.value=values[prefix+key]||0;
        const out=document.createElement('output');out.textContent=Math.round(Number(input.value)*100)+'%';input.addEventListener('input',()=>{send(prefix+key,Number(input.value));out.textContent=Math.round(Number(input.value)*100)+'%';});wrap.append(input,out);panel.append(wrap);
      }
      const meter=document.createElement('output');meter.id='lfo-meter-'+i;meter.className='lfo-meter';meter.textContent='SIGNAL 0';panel.append(meter);container.append(panel);
    }
  }
  function offset(values,target){
    let sum=0;for(let i=1;i<=2;i++){const p='lfo'+i+'_',route=Number(values[p+'target']);if(route===target||(route===12&&(target===1||target===6))||(route===13&&(target===2||target===7))||(route===14&&(target===8||target===9))||(route===23&&(target===6||target===8))||(route===23&&(target===6||target===8)))sum+=Number(values[p+'value'])||0;}return sum;
  }
  function update(values){for(let i=1;i<=2;i++){const out=document.getElementById('lfo-meter-'+i);if(out)out.textContent='SIGNAL '+(Number(values['lfo'+i+'_value'])||0).toFixed(2);}}
  window.aftertimeModulation={mount,offset,update};
})();
