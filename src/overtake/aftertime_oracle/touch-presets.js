(() => {
  'use strict';
  const presets=[
    ['Burning Film','CIRCLE','OUTWARD','SCREEN','THERMAL','NONE',.65,.85,.7],
    ['Cold Fracture','SHARD','OUTWARD','SCREEN','ICE SIGNAL','NONE',.6,.8,.65],
    ['Ink Exposure','CIRCLE','OUTWARD','NORMAL','UV','NONE',.7,.8,.7],
    ['Quartz Garden','CRYSTAL GROWTH','RISE','SCREEN','ICE SIGNAL','TRAIL',.65,.8,.65],
    ['Event Horizon','WORMHOLE','VORTEX','ADD','UV','CHROMATIC',.7,.8,.8],
    ['Radar Bloom','RADAR','PULSE','SCREEN','ICE SIGNAL','NONE',.6,.7,.45],
    ['Ember Shards','SHARD','FALLING ARC','ADD','THERMAL','TRAIL',.5,.85,.55],
    ['Ink Garden','FERN','DRIFT','MULTIPLY','PULP INK','INK',.7,.75,.8],
    ['Plasma Coil','HELIX','SPIRAL','SCREEN','UV','CHROMATIC',.55,.8,.65],
    ['Shock Aperture','APERTURE','OUTWARD','ADD','STARGATE PALETTE','TRAIL',.55,.75,.4],
    ['Signal Lattice','WOVEN GRID','JITTER','DIFFERENCE','ICE SIGNAL','CHROMATIC',.6,.7,.45],
    ['Solar Corona','CORONA','BREATH','ADD','THERMAL','TRAIL',.7,.85,.7],
    ['Alien Spores','SPORE','TURBULENCE','SCREEN','ELEMENT','SMEAR',.65,.7,.85],
    ['Glass Fracture','FRACTURE','RICHOCHET','DIFFERENCE','ICE SIGNAL','CHROMATIC',.45,.8,.35],
    ['Liquid Echo','RIPPLE POOL','WAVE','SCREEN','STARGATE PALETTE','SMEAR',.75,.7,.9],
    ['Glyph Engine','GLYPH','ORBIT','SCREEN','UV','TRAIL',.6,.75,.65],
    ['Lightning Lace','LIGHTNING FORK','JITTER','ADD','ICE SIGNAL','CHROMATIC',.5,.9,.4]
  ];
  function apply(p){
    const t=window.aftertimeTouch,a=window.aftertimeActions;if(!t||!a)return;
    const [name,shape,motion,blend,colors,bleed,size,power,decay]=p;
    const action=a.modes.indexOf(name==='Burning Film'?'BURN DISSOLVE':name==='Cold Fracture'?'FROST DISSOLVE':name==='Ink Exposure'?'INK DISSOLVE':name==='Lightning Lace'?'LIGHTNING':name==='Liquid Echo'?'WAVES':name==='Ink Garden'?'SMOKE':name==='Ember Shards'?'FIRE':name==='Event Horizon'?'PORTAL':name==='Signal Lattice'?'GLITCH':name==='Solar Corona'?'BURST':name==='Glass Fracture'?'ROCKFALL':name==='Plasma Coil'?'SPELL':name==='Alien Spores'?'SMOKE':name==='Glyph Engine'?'SPELL':name==='Shock Aperture'?'SHOCK RING':name==='Radar Bloom'?'PORTAL':'BURST');
    const brushFor={
      'Burning Film':'SPLATTER','Cold Fracture':'DRY BRUSH','Ink Exposure':'INK WASH','Quartz Garden':'CONTOUR RINGS',
      'Event Horizon':'GLYPH SEAL','Radar Bloom':'CIRCUIT TRACE','Ember Shards':'STARBURST','Ink Garden':'CALLIGRAPHY',
      'Plasma Coil':'WAVEFORM','Shock Aperture':'RIBBON','Signal Lattice':'MESH','Solar Corona':'BRISTLE FAN',
      'Alien Spores':'STIPPLE','Glass Fracture':'DRY BRUSH','Liquid Echo':'SOFT ROUND','Glyph Engine':'GLYPH SEAL','Lightning Lace':'CIRCUIT TRACE'
    };
    t.configure({mode:13+Math.max(0,action),radius:size,strength:power,decay,
      paintbrush:{shape:brushFor[name]||'BRISTLE FAN',target:'ALL VISUALS',size,influence:power,opacity:power,fade:decay},
      action:{shape,motion:motion==='RICHOCHET'?'RICOCHET':motion,blend,colors,bleed,size,power,decay}});
    notify(name);
  }
  function random(){
    const a=window.aftertimeActions,t=window.aftertimeTouch;if(!a||!t)return;
    const pick=list=>list[1+Math.floor(Math.random()*(list.length-1))]||list[0];
    const range=()=>Math.round((.25+Math.random()*.65)*100)/100;
    const mode=13+Math.floor(Math.random()*a.modes.length);
    t.configure({mode,radius:range(),strength:range(),decay:range(),
      action:{shape:pick(a.choices.shapes),motion:pick(a.choices.motions),blend:a.choices.blends[Math.floor(Math.random()*a.choices.blends.length)],
      colors:['ELEMENT','STARGATE PALETTE','THERMAL','ICE SIGNAL','PULP INK','UV'][Math.floor(Math.random()*6)],
      bleed:['NONE','TRAIL','SMEAR','INK','CHROMATIC'][Math.floor(Math.random()*5)],size:range(),power:range(),decay:range()}});
    a.randomize?.();window.aftertimePaintbrush?.randomize?.();window.aftertimeDissolve?.randomize?.();window.aftertimeGestures?.randomize?.();
    notify('Random brush');
  }
  function notify(name){document.querySelectorAll('[data-touch-preset-status]').forEach(e=>e.textContent=name+' · ready to paint');}
  function button(){const b=document.createElement('button');b.type='button';b.textContent='RANDOM TOUCH FX';b.onclick=random;return b;}
  function mount(root){
    const box=document.createElement('section');box.className='mix-console';
    const title=document.createElement('h3');title.textContent='Touch FX presets';box.append(title);
    const select=document.createElement('select');select.setAttribute('aria-label','Touch FX preset');
    presets.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=p[0];select.append(o);});
    const load=document.createElement('button');load.type='button';load.textContent='LOAD BRUSH';load.onclick=()=>apply(presets[Number(select.value)]);
    const status=document.createElement('small');status.dataset.touchPresetStatus='';status.textContent='Choose a preset, then load it.';
    box.append(select,load,button(),status);root.prepend(box);
  }
  window.aftertimeTouchPresets={mount,button,random,apply,presets};
})();
