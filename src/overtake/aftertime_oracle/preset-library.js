(() => {
  'use strict';
  const voices=[
    ['Clear Signal',{waveform:0,attack:.02,decay:.3,sustain:.8,release:.25,cutoff:.82,sub:.08,drive:.1,fm_depth:0}],
    ['Basalt Bass',{waveform:2,attack:.01,decay:.35,sustain:.65,release:.14,cutoff:.25,resonance:.28,sub:.8,drive:.48,fm_depth:.05}],
    ['Glass Relay',{waveform:0,attack:.005,decay:.48,sustain:.12,release:.38,cutoff:.9,sub:.02,drive:.04,fm_depth:.65,fm_ratio:.47}],
    ['Deep Current',{waveform:1,attack:.23,decay:.7,sustain:.72,release:.72,cutoff:.42,sub:.45,drive:.12,fm_depth:.22,fm_ratio:.16}],
    ['Pulse Array',{waveform:3,attack:.01,decay:.22,sustain:.62,release:.2,cutoff:.62,resonance:.22,pulse_width:.23,sub:.12,drive:.28}],
    ['Ion Bells',{waveform:0,attack:.004,decay:.65,sustain:.05,release:.65,cutoff:.9,fm_depth:.84,fm_ratio:.62,drive:.08}],
    ['Copper Wire',{waveform:2,attack:.008,decay:.25,sustain:.4,release:.18,cutoff:.5,resonance:.48,drive:.62,fm_depth:.22,fm_ratio:.27}],
    ['Canopy Pad',{waveform:1,attack:.48,decay:.7,sustain:.78,release:.78,cutoff:.57,fifth:.58,vibrato:.42,sub:.2,noise:.12}],
    ['Sand Radio',{waveform:3,attack:.025,decay:.42,sustain:.3,release:.3,cutoff:.4,pulse_width:.73,noise:.8,drive:.46}],
    ['Orbital Brass',{waveform:2,attack:.12,decay:.3,sustain:.74,release:.31,cutoff:.53,resonance:.25,fifth:.4,drive:.3}],
    ['Plasma Keys',{waveform:1,attack:.006,decay:.38,sustain:.25,release:.4,cutoff:.72,fm_depth:.46,fm_ratio:.38,sub:.22}],
    ['Void Choir',{waveform:3,attack:.62,decay:.75,sustain:.84,release:.86,cutoff:.38,pulse_width:.42,fifth:.68,vibrato:.52,noise:.08}]
  ];
  // Voice rows contain model, pitch, tail and color for kick, snare, hat and tom.
  const kits=[
    ['Field Kit',[.72,.5,.55,.55,.42,.6,.55],[[0,.5,.42,.55],[0,.5,.42,.55],[0,.5,.42,.55],[0,.5,.42,.55]]],
    ['Glass Metal',[.68,.6,.3,.8,.58,.8,.65],[[1,.56,.38,.8],[3,.72,.35,.82],[2,.74,.32,.87],[1,.64,.65,.8]]],
    ['Sub Circuit',[.76,.28,.55,.34,.55,.72,.3],[[2,.25,.72,.72],[1,.32,.3,.5],[1,.38,.18,.4],[0,.3,.7,.4]]],
    ['Dry Machine',[.72,.48,.62,.58,.22,.9,.48],[[0,.48,.18,.7],[0,.48,.16,.5],[0,.53,.12,.4],[0,.5,.2,.4]]],
    ['Clap Relay',[.7,.55,.4,.72,.39,.95,.85],[[1,.52,.4,.6],[2,.56,.65,.9],[0,.66,.24,.6],[3,.44,.4,.7]]],
    ['Iron Shell',[.68,.44,.7,.63,.65,.8,.5],[[3,.45,.65,.8],[3,.47,.55,.8],[1,.6,.45,.8],[1,.42,.72,.85]]],
    ['Water Drops',[.65,.67,.35,.45,.62,.45,.35],[[0,.61,.3,.3],[1,.67,.3,.4],[3,.62,.2,.5],[2,.7,.6,.7]]],
    ['Dust Breaks',[.72,.42,.7,.55,.33,.86,.75],[[2,.4,.4,.6],[0,.55,.36,.5],[0,.45,.26,.6],[3,.43,.4,.6]]],
    ['Solar Toms',[.7,.55,.75,.42,.68,.55,.2],[[0,.4,.6,.5],[1,.44,.5,.65],[1,.48,.3,.7],[1,.72,.85,.85]]],
    ['Neon Clang',[.62,.65,.35,.84,.7,.9,.7],[[3,.6,.5,.9],[3,.65,.6,.95],[2,.76,.5,.9],[2,.66,.8,.9]]],
    ['Soft Machines',[.68,.45,.5,.38,.55,.25,.35],[[0,.43,.65,.3],[1,.4,.4,.3],[3,.4,.32,.2],[0,.42,.65,.25]]],
    ['Broken Radio',[.63,.58,.48,.8,.48,.95,.95],[[2,.6,.45,.9],[2,.61,.4,.9],[2,.71,.3,.95],[3,.57,.5,.9]]]
  ];
  // Sound families combine oscillator, envelope, filter and stereo parameters.
  const recipes=[
    ['Subsurface','Trench|Pressure|Mantle|Rift',2,.02,.28,.66,.12,.22,.7,.48,.12,.15],
    ['Glass','Prism|Frost|Satellite|Crystal',0,.005,.6,.1,.55,.88,.08,.05,.85,.75],
    ['Pulse','Beacon|Rail|Circuit|Relay',3,.008,.22,.45,.18,.6,.25,.35,.22,.38],
    ['Brass','Solar|Copper|Titan|Signal',2,.09,.36,.73,.28,.52,.36,.36,.15,.28],
    ['Cloud','Cirrus|Stratus|Nimbus|Aurora',1,.52,.75,.8,.9,.58,.12,.22,.4,.62],
    ['Metal','Bell|Coil|Alloy|Chime',0,.004,.7,.06,.72,.84,.08,.05,.9,.95],
    ['Organ','Reed|Pipe|Hollow|Cathedral',1,.035,.3,.9,.38,.72,.06,.19,.14,.33],
    ['Noise','Ash|Radio|Static|Plasma',3,.018,.43,.31,.3,.42,.62,.65,.45,.82]
  ];
  for(const [family,names,w,a,de,su,re,cut,drive,sub,fm,ratio] of recipes){
    names.split('|').forEach((name,i)=>{
      const data={waveform:w,level:.58+i*.025,attack:a*(1+i*.16),decay:Math.min(1,de+i*.055),
        sustain:Math.max(0,su-i*.035),release:Math.min(1,re+i*.06),cutoff:Math.max(.05,cut-i*.07),
        resonance:.12+i*.12,drive:Math.min(1,drive+i*.045),sub,noise:family==='Noise'?.42+i*.12:.01*i,
        fm_depth:Math.min(1,fm+i*.06),fm_ratio:Math.min(1,ratio+i*.035),pulse_width:.2+i*.18,
        vibrato:.04+i*.12,fifth:[0,.22,.48,.65][i],osc2_shape:((w+i+1)%4)/3,
        osc2_interval:[.25,.5,.75,1][i],osc2_mix:.12+i*.14,osc2_width:.25+i*.2,
        filter_env:.1+i*.22,filter_decay:.22+i*.2,velocity:.7+i*.09,spread:.45+i*.18};
      voices.push([family+' '+name,data]);
    });
  }
  const kitNames=['Basalt','Ice Field','Orbital','Hydraulic','Jungle Coil','Crystal Reef','Neon Rail','Dust Circuit','Lunar Glass','Circuit Bent','Deep Pressure','Alien Bloom','Steel Rain','Soft Alloy','Ember Drum','Signal Noise'];
  kitNames.forEach((name,i)=>{
    const u=(i%4)/3,v=Math.floor(i/4)/3;
    kits.push([name,[.58+u*.17,.28+v*.4,.38+u*.5,.22+v*.65,.18+v*.62,.35+u*.6,.18+v*.72],
      Array.from({length:4},(_,j)=>[(i+j*3)%4,Math.min(.95,.22+((i*3+j*5)%13)/18),
        Math.min(.95,.12+((i*5+j*3)%11)/13),Math.min(.95,.22+((i*7+j*2)%13)/17)])]);
  });
  ['Trench Scan','Glass Orbit','Reed Lattice','Ion Ribbon','Granular Halo','Pulse Bloom','Lunar Choir','Alien Wire'].forEach((name,i)=>{
    voices.push([name,{waveform:i%4,level:.62,attack:i%3===0?.24:.012,decay:.48,sustain:.7,release:.45,cutoff:.55+i*.05,resonance:.18,table_mix:.85,table_x:i/7,table_y:(i%4)/3,orbit_depth:.2+i*.09,orbit_rate:.08+i*.075,orbit_shape:(i%4)/3,osc2_mix:.15,osc2_interval:.5}]);
  });

  // Original procedural patches organized by playing role and synthesis character.
  const families=[
    ['Bass',2,.008,.28,.65,.16,.25,.48,.65,.08,0],
    ['Synth Keys',1,.008,.32,.18,.32,.72,.12,.08,.32,.35],
    ['Pads',1,.48,.72,.85,.78,.55,.12,.15,.18,.45],
    ['Plucks',0,.004,.26,.03,.2,.82,.12,.03,.38,.55],
    ['Leads',2,.025,.32,.75,.25,.68,.28,.15,.12,.15],
    ['Winds',1,.16,.48,.72,.5,.5,.1,.08,.1,.4],
    ['Brass',2,.09,.3,.72,.3,.56,.26,.18,.12,.28],
    ['Bells',0,.004,.7,.04,.72,.86,.1,.03,.88,.76],
    ['Organs',1,.015,.3,.92,.24,.72,.08,.18,.15,.24],
    ['Textures',3,.35,.66,.7,.8,.48,.28,.06,.45,.7],
    ['Strings',2,.32,.64,.8,.63,.58,.12,.08,.12,.3],
    ['Mallets',0,.006,.4,.08,.27,.7,.1,.07,.5,.42],
    ['Choirs',1,.58,.7,.85,.88,.42,.1,.08,.24,.52],
    ['Metal',0,.006,.68,.12,.62,.77,.38,.08,.78,.91],
    ['Wavetable',3,.14,.5,.68,.56,.69,.16,.1,.2,.4],
    ['Noise',3,.03,.42,.26,.35,.42,.54,.12,.2,.8]
  ];
  const variations={
    Bass:['Sub Pressure','Iron Growl','Coil Bite','Rift Floor'],
    'Synth Keys':['Felt Strike','Glass Tines','Copper Keys','Velvet Reed'],
    Pads:['Polar Veil','Slow Bloom','Cloud Bank','Astral Bed'],
    Plucks:['Dry Wire','Nylon Spark','Ice Pick','Rubber Ping'],
    Leads:['Ribbon Edge','Laser Brass','Reed Solo','Pulse Crown'],
    Winds:['Air Column','Bamboo Breath','Reed Flute','Hollow Pipe'],
    Brass:['Solar Horn','Copper Section','Titan Fanfare','Muted Flare'],
    Bells:['Porcelain','Tubular','Silver Chime','Deep Alloy'],
    Organs:['Drawbar','Pipe Loft','Reed Box','Cathedral Air'],
    Textures:['Dust Sheet','Granular Veil','Static Bloom','Tidal Haze'],
    Strings:['Rosin Bow','Chamber Wire','Silk Ensemble','Low Cello'],
    Mallets:['Wood Block','Marimba Soft','Glass Bar','Steel Tongue'],
    Choirs:['Vowel Mist','Oxygen Choir','Throat Halo','Lunar Voices'],
    Metal:['Titanium Ping','Bell Plate','Iron Rail','Alloy Strike'],
    Wavetable:['Orbit Scan','Spectral Ribbon','Morph Grid','Vector Tide'],
    Noise:['Radio Ash','White Burst','Pink Hiss','Crackle Field']
  };
  for(const [family,w,a,de,su,re,cut,drive,sub,fm,ratio] of families){
    variations[family].forEach((name,i)=>{
      voices.push([family+' / '+name,{waveform:w,level:.6,attack:Math.min(1,a*(.7+i*.28)),decay:Math.min(1,de+i*.035),
        sustain:Math.max(0,su-i*.035),release:Math.min(1,re+i*.045),cutoff:Math.max(.08,cut-i*.055),
        resonance:.12+i*.13,drive:Math.min(1,drive+i*.045),sub,noise:family==='Noise'?.5+i*.12:.01*i,
        fm_depth:Math.min(1,fm+i*.035),fm_ratio:Math.min(1,ratio+i*.025),pulse_width:.22+i*.17,
        vibrato:.06+i*.1,fifth:[0,.18,.35,.52][i],osc2_shape:((w+i+1)%4)/3,
        osc2_interval:[.25,.5,.75,1][i],osc2_mix:.1+i*.12,osc2_width:.2+i*.22,
        filter_env:.1+i*.2,filter_decay:.18+i*.21,velocity:.7+i*.09,spread:.4+i*.2,
        table_mix:family==='Wavetable'?1:.12+i*.11,table_x:(i+.5)/4,table_y:i/3,
        orbit_depth:family==='Wavetable'?.65:.08+i*.1,orbit_rate:.12+i*.17,orbit_shape:i/3}]);
    });
  }
  const kitFamilies=[
    ['Analog','Round','Punch','Dry'],['Machine','Tight','Hard','Dust'],
    ['Electro','Zap','Wire','Glass'],['Hip Hop','Low','Crate','Knock'],
    ['Industrial','Steel','Forge','Rattle'],['Acoustic','Room','Brush','Wood'],
    ['Orchestral','Timpani','Stage','March'],['Hand Percussion','Skin','Clay','Seed'],
    ['Metal','Bell','Plate','Chain'],['Cinematic','Impact','Shadow','Pulse'],
    ['Glitch','Fragment','Bit','Static'],['Organic','Reed','Stone','Water']
  ];
  kitFamilies.forEach(([family,...names],f)=>names.forEach((name,i)=>{
    const u=i/2,v=f/11;
    kits.push([family+' / '+name,[.72,.28+v*.42,.28+u*.52,.25+v*.65,.12+u*.65,.3+u*.65,.15+v*.78],
      Array.from({length:4},(_,j)=>[(f+j+i)%4,Math.min(.98,.18+j*.13+v*.22),Math.min(.98,.12+u*.4+j*.1),Math.min(.98,.18+v*.5+u*.25)])]);
  }));
  // Original full-rack kit families. Four anchor voices cover bass, noise,
  // metallic and pitched circuits. The DSP expands each into 88 playable pads.
  const extendedKits=[
    ['Sub Laboratory',[0,1,0,2],.18,.12,.24,.18],
    ['Acid Circuits',[1,1,2,2],.38,.36,.48,.34],
    ['Broken Electro',[2,2,1,3],.48,.55,.36,.72],
    ['Tape Machines',[2,0,3,0],.32,.25,.58,.4],
    ['Titanium Rooms',[3,3,2,1],.76,.86,.72,.56],
    ['Ceramic Skin',[0,0,3,0],.56,.38,.28,.2],
    ['Ferro Fluid',[1,3,1,2],.68,.72,.64,.62],
    ['Dust Percussion',[0,2,3,3],.28,.42,.19,.78],
    ['Vacuum Bells',[3,1,2,2],.88,.64,.81,.12],
    ['Pressure Drums',[2,0,0,0],.65,.18,.73,.27],
    ['Micro Clatter',[1,2,3,1],.22,.8,.18,.85],
    ['Ocean Shells',[0,3,1,0],.72,.47,.69,.58]
  ];
  for(const [family,models,tone,air,tail,noise] of extendedKits){
    for(let v=0;v<4;v++){
      const label=['Close Hit','Stereo Bloom','Saturated Edge','Long Decay'][v];
      const clamp=x=>Math.min(.98,Math.max(.02,x));
      kits.push([family+' / '+label,
        [.68,clamp(tone*.7+.12+v*.045),clamp(tone),clamp(air),clamp(tail*.55+v*.12),clamp(.8-v*.13),clamp(noise)],
        models.map((m,j)=>[m,clamp(.16+j*.19+(v-1.5)*.055),clamp(tail*.7+v*.07-j*.065),clamp(tone*.65+j*.09+v*.04)])]);
    }
  }
  // Role-specific recipes for the extended factory library.
  // wave, ADSR, cutoff, resonance, sub, drive, FM, table, spectral, LFO target
  const expanded=[
    ['Sub Bass','Bedrock|Pressure Well|Deep Coil|Ocean Floor|Core Pulse|Basalt Sub',0,.008,.24,.78,.12,.23,.15,.86,.22,.08,.12,.05,1],
    ['Acid Bass','Copper Acid|Resin Bite|Acid Rail|Liquid Coil|Rubber Acid|Chrome Squash',2,.004,.28,.35,.18,.33,.72,.52,.48,.14,.22,.1,1],
    ['FM Bass','Reactor Bass|Ion Thrust|Rumble Cell|Metal Core|Flux Engine|Phase Fuel',0,.005,.32,.58,.18,.5,.25,.52,.38,.83,.1,.35,2],
    ['Piano Keys','Felt Wire|Glass Upright|Prepared Key|Soft Hammer|Tine Room|Copper Piano',0,.003,.54,.08,.35,.73,.16,.08,.15,.48,.12,.34,1],
    ['Electric Keys','Reed Tines|Velvet EP|Bell Reed|Dusk Keys|Copper Tremolo|Glass Current',0,.006,.45,.25,.32,.68,.18,.12,.23,.7,.2,.2,0],
    ['Clavinets','Wire Snap|Muted Clavi|Nylon Clack|Funk Coil|Short Reed|Bright Clack',3,.004,.22,.12,.15,.65,.3,.1,.34,.2,.22,.06,1],
    ['Synth Brass','Solar Section|Bronze Horn|Brass Swell|Low Fanfare|Copper Stack|Signal Trumpet',2,.08,.3,.75,.24,.53,.28,.26,.34,.1,.2,.12,1],
    ['Reeds & Winds','Bamboo Air|Reed Pipe|Breath Tube|Hollow Flute|Oboe Coil|Wind Chamber',1,.13,.44,.7,.4,.54,.18,.07,.12,.28,.18,.3,0],
    ['Plucked Strings','Nylon Pin|Wire Harp|Muted Lute|Glass Pluck|Silver Zither|Wood String',1,.003,.26,.06,.2,.78,.22,.03,.16,.38,.12,.22,1],
    ['Mallets','Maple Bar|Ceramic Tap|Glass Marimba|Steel Plate Resonance|Soft Vibra|Stone Gong',0,.003,.36,.04,.36,.75,.22,.03,.13,.67,.18,.52,2],
    ['Bowed Strings','Rosin Low|Glass Bow|Chamber Wire|Silk Section|Cello Air|Bowed Alloy',2,.28,.55,.78,.68,.55,.22,.08,.12,.22,.32,.42,1],
    ['Vocal Forms','Vowel Reed|Oxygen Mouth|Choir Formant|Alien Syllable|Throat Glass|Breath Choir',1,.17,.5,.72,.55,.52,.38,.06,.13,.38,.36,.85,15],
    ['Ambient Pads','Polar Shelf|Cloud Atlas|Dawn Layer|Lunar Fog|Ocean Halo|Soft Horizon',1,.62,.76,.83,.88,.56,.12,.18,.08,.22,.72,.45,15],
    ['Motion Pads','Orbit Veil|Folded Sky|Ribbon Drift|Rotating Halo|Tidal Glass|Slow Vector',3,.42,.72,.74,.79,.64,.18,.12,.19,.2,.95,.64,18],
    ['Spectral Glass','Partial Crystal|Prism Choir|Glass Spiral|Harmonic Ice|Crystal Array|Silver Spectrum',0,.018,.64,.32,.7,.81,.13,.03,.12,.46,.32,.97,15],
    ['Spectral Motion','Partial Orbit|Spectrum Sail|Harmonic Tide|Frame Scanner|Vector Ribbon|Spectrum Bloom',0,.18,.55,.7,.65,.7,.18,.07,.14,.35,.63,1,15],
    ['Wavetable Bass','Table Furnace|Morph Sub|Vector Bender|Frame Bass|Wired Rift|Scan Pressure',3,.009,.28,.6,.2,.36,.3,.68,.35,.18,1,.18,18],
    ['Wavetable Leads','Vector Torch|Ribbon Edge|Table Pilot|Scan Solo|Morph Torch|Frame Lead',3,.018,.34,.74,.3,.68,.28,.12,.25,.2,.94,.3,18],
    ['Pulse Sequences','Clock Teeth|Relay Run|Copper Steps|Gate Beacon|Pulse Lattice|Rotor Tick',3,.005,.18,.36,.16,.55,.33,.2,.22,.15,.44,.22,1],
    ['Arp Tones','Glass Sequence|Bell Steps|Quartz Run|Clock Harp|Crystal Relay|Felt Circuit',0,.004,.26,.08,.23,.74,.18,.05,.12,.52,.25,.44,15],
    ['Cinematic Drones','Deep Vessel|Dark Meridian|Ancient Engine|Vacuum Floor|Under Ice|Hollow Orbit',1,.68,.82,.79,.95,.37,.28,.35,.19,.4,.64,.75,15],
    ['Metallic FX','Steel Shower|Iron Bloom|Alloy Chime|Titanium Dust|Rail Harmonics|Coil Shards',0,.012,.72,.08,.7,.79,.43,.03,.25,.92,.18,.84,2],
    ['Noise FX','Radio Snow|Dust Front|Static Wake|Plasma Burst|Ion Wind|Crackle Bloom',3,.045,.48,.36,.65,.45,.4,.04,.14,.62,.35,.3,4],
    ['Rhythmic Textures','Phase Rain|Rotor Wash|Pulse Dust|Signal Ripple|Broken Halo|Tick Field',1,.06,.47,.55,.55,.52,.24,.15,.21,.42,.8,.55,1]
  ];
  expanded.forEach(([family,names,w,a,d,s,r,cut,res,sub,drive,fm,table,spec,target],f)=>{
    names.split('|').forEach((name,i)=>{
      const u=i/5,clamp=x=>Math.max(0,Math.min(1,x));
      const data={waveform:w,level:.56+u*.06,attack:clamp(a*(.65+u*.7)),decay:clamp(d+u*.08),
        sustain:clamp(s-u*.09),release:clamp(r+u*.12),cutoff:clamp(cut-u*.12),resonance:clamp(res+u*.16),
        sub,drive:clamp(drive+u*.12),fm_depth:clamp(fm+u*.12),fm_ratio:[.16,.25,.38,.5,.62,.75][i],
        pulse_width:.19+u*.6,noise:family==='Noise FX'?.58+u*.3:.015+u*.035,
        fifth:[0,.22,.22,.48,.48,.65][i],vibrato:.04+u*.22,
        osc2_shape:((w+i+1)%4)/3,osc2_interval:[0,.25,.5,.5,.75,1][i],osc2_mix:.08+u*.24,osc2_width:.25+u*.5,
        filter_env:.08+u*.32,filter_decay:.2+u*.5,velocity:.72+u*.2,spread:.42+u*.5,
        table_mix:clamp(table*(.8+u*.3)),table_x:u,table_y:((i*3+f)%6)/5,
        orbit_depth:clamp(table*.7+u*.15),orbit_rate:.1+u*.65,orbit_shape:(i%4)/3};
      data._profile=[clamp(spec*(.78+u*.3)),u,((i+f)%6)/5,clamp(.15+u*.7),.12+u*.7,
        .12+u*.7,.08+u*.5,target,i%4, f>=18?1:0];
      voices.push([family+' / '+name,data]);
    });
  });

  const voiceKeys=['waveform','level','attack','decay','sustain','release','cutoff','resonance','vibrato','fifth','sub','drive','fm_depth','fm_ratio','pulse_width','noise','osc2_shape','osc2_interval','osc2_mix','osc2_width','filter_env','filter_decay','velocity','spread','table_mix','table_x','table_y','orbit_depth','orbit_rate','orbit_shape','spectral_mix','spectral_x','spectral_y','spectral_motion','spectral_rate'];
  const impactNames=['Dry Room / Close','Dry Room / Driven','Industrial / Press','Industrial / Furnace',
    'Alloy / Shards','Alloy / Cymbals','Heavy Circuit / Body','Heavy Circuit / Crush',
    'Broken Radio / Static','Broken Radio / Burst','Cavern / Hollow','Cavern / Space',
    'Digital Grit / Scatter','Digital Grit / Clip','Soft Machine / Brush','Soft Machine / Dust'];
  // Keep the display indices aligned with the factory DSP bank.
  impactNames.forEach((name,i)=>{kits[i][0]=name;});
  const kitKeys=['drum_level','drum_tune','drum_body','drum_air','drum_decay','drum_snap','drum_noise'];
  function read(key){try{return JSON.parse(localStorage.getItem(key)||'[]');}catch(_){return [];}}
  function save(key,item){const list=read(key);list.push(item);localStorage.setItem(key,JSON.stringify(list));}
  function randomKit(){
    const r=()=>Math.random();
    return ['Random '+Math.floor(r()*10000),[.65,.25+r()*.5,r(),r(),r()*.8,r(),r()],Array.from({length:4},()=>[Math.floor(r()*4),r(),r(),r()])];
  }
  function voiceCategory(i){
    const original=['Signals','Bass','Bells','Pads','Pulse','Bells','Metal','Pads','Noise','Brass','Synth Keys','Choirs'];
    const recipes=['Subsurface','Glass','Pulse','Brass','Cloud','Metal','Organ','Noise'];
    if(i<12)return original[i]||'Signals';
    if(i<44)return recipes[Math.floor((i-12)/4)]||'Signals';
    if(i<52)return 'Wavetable';
    const name=voices[i]?.[0]||'';return name.includes(' / ')?name.split(' / ')[0]:'Signals';
  }
  window.aftertimePresets={voices,kits,voiceKeys,kitKeys,read,save,randomKit,voiceCategory};
})();
