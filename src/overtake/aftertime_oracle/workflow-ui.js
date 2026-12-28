(() => {
 'use strict';
 function mount(root,send,heading='Transport and playing'){
  if(!root)return;
  const section=document.createElement('section'),title=document.createElement('h4'),grid=document.createElement('div');
  section.className='workflow-controls';title.textContent=heading;section.append(title,grid);root.append(section);
  let strength=1,controls=[];
  function control(label,key,options,initial){
   const l=document.createElement('label'),input=document.createElement(options?'select':'input');
   l.textContent=label;
   if(options)options.forEach((name,i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;input.append(o);});
   else {input.type='range';input.min=0;input.max=1;input.step=.01;}
   input.value=initial;l.append(input);grid.append(l);controls.push({key,input});
   input.oninput=()=>send(key,Number(input.value));
  }
  control('Swing','groove',null,0);
  control('Metronome','click_on',['Off','On'],0);
  control('Click level','click_level',null,.5);
  control('Full velocity','full_velocity',['Off','On'],0);
  control('Arpeggiator / drum repeat','arp_mode',['Off','Up','Down','Up / down','Down / up','Up ×2','Down ×2','Up / down ×2','Octave up','Octave down','Random','Random ×2'],0);
  control('Rate','arp_rate',['1/4','1/8','1/16','1/32','1/64'],2);
  const quantToggle=document.createElement('label'),enabled=document.createElement('input');
  enabled.type='checkbox';enabled.checked=false;quantToggle.append(enabled,document.createTextNode(' LIVE QUANTIZATION'));
  grid.append(quantToggle);let lastGrid=3;
  enabled.onchange=()=>send('quant_grid',enabled.checked?lastGrid:0);
  control('Record quantization grid','quant_grid',['Off / free','1/4','1/8','1/16','1/32','1/64'],0);
  const l=document.createElement('label'),r=document.createElement('input'),out=document.createElement('output'),q=document.createElement('button');
  l.textContent='Quantize strength';r.type='range';r.min=0;r.max=1;r.step=.01;r.value=1;out.textContent='100%';
  r.oninput=()=>{strength=Number(r.value);out.textContent=Math.round(strength*100)+'%';send('quant_strength',strength);};l.append(r,out);
  q.textContent='QUANTIZE SELECTED TRACK';q.onclick=()=>send('quantize_clip',strength);
  grid.append(l,q);
  return values=>{if(values.quant_grid!==undefined){const n=Number(values.quant_grid);enabled.checked=n>0;if(n>0)lastGrid=n;}controls.forEach(({key,input})=>{if(document.activeElement!==input&&values[key]!==undefined)input.value=values[key];});if(values.quant_strength!==undefined&&document.activeElement!==r){strength=Number(values.quant_strength);r.value=strength;out.textContent=Math.round(strength*100)+'%';}};
 }
 window.aftertimeWorkflow={mount};
})();
