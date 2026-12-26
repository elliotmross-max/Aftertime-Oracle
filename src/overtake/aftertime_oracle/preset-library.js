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
    ['Struck Bars',0,.006,.4,.08,.27,.7,.1,.07,.5,.42],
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
    'Struck Bars':['Wood Block','Marimba Soft','Glass Bar','Steel Tongue'],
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
    ['Industrial','Steel','Forge','Rattle'],['Acoustic-Style','Room','Brush','Wood'],
    ['Orchestral-Style','Timpani','Stage','March'],['Hand Percussion-Style','Skin','Clay','Seed'],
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
    ['Phase Machines',[2,0,3,0],.32,.25,.58,.4],
    ['Titanium Rooms',[3,3,2,1],.76,.86,.72,.56],
    ['Ceramic Skin',[0,0,3,0],.56,.38,.28,.2],
    ['Ferro Fluid',[1,3,1,2],.68,.72,.64,.62],
    ['Dust Percussion',[0,2,3,3],.28,.42,.19,.78],
    ['Hollow Bells',[3,1,2,2],.88,.64,.81,.12],
    ['Pressure Drums',[2,0,0,0],.65,.18,.73,.27],
    ['Micro Clatter',[1,2,3,1],.22,.8,.18,.85],
    ['Ocean Shells',[0,3,1,0],.72,.47,.69,.58],
    ['Warm Cabinet',[0,1,2,3],.28,.22,.34,.08],
    ['Patch Laboratory',[2,3,1,0],.45,.42,.47,.28],
    ['Spectral Memory',[0,2,3,1],.33,.31,.65,.34],
    ['Operator Era',[0,1,2,3],.62,.53,.39,.24],
    ['Vector Archive',[1,3,0,2],.56,.72,.58,.18],
    ['Resonant Objects',[9,13,14,5],.78,.65,.78,.10]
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
    ['Clavi-inspired Keys','Wire Snap|Muted Clavi|Nylon Clack|Funk Coil|Short Reed|Bright Clack',3,.004,.22,.12,.15,.65,.3,.1,.34,.2,.22,.06,1],
    ['Synth Brass','Solar Section|Bronze Horn|Brass Swell|Low Fanfare|Copper Stack|Signal Trumpet',2,.08,.3,.75,.24,.53,.28,.26,.34,.1,.2,.12,1],
    ['Reeds & Winds','Bamboo Air|Reed Pipe|Breath Tube|Hollow Flute|Oboe Coil|Wind Chamber',1,.13,.44,.7,.4,.54,.18,.07,.12,.28,.18,.3,0],
    ['Plucked Strings','Nylon Pin|Wire Harp|Muted Lute|Glass Pluck|Silver Zither|Wood String',1,.003,.26,.06,.2,.78,.22,.03,.16,.38,.12,.22,1],
    ['Mallet-inspired','Maple Bar|Ceramic Tap|Glass Marimba|Steel Plate Resonance|Soft Vibra|Stone Gong',0,.003,.36,.04,.36,.75,.22,.03,.13,.67,.18,.52,2],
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
      if(family==='Arp Tones')data.arp_mode=1;
      data._profile=[clamp(spec*(.78+u*.3)),u,((i+f)%6)/5,clamp(.15+u*.7),.12+u*.7,
        .12+u*.7,.08+u*.5,target,i%4, f>=18?1:0];
      voices.push([family+' / '+name,data]);
    });
  });

  // Time Capsule is a playable history of synthesis and sampling workflows,
  // recreated with Oracle's own oscillator, spectral, wavetable and insert DSP.
  // The labels describe character and era; no factory device presets are copied.
  const timeCapsule=[
    ['KEY MACHINES','Valve Room|Tine Cabinet|Felt Console|Wire Harpsichord|Reed Action|Soft Hammer',0,.004,.44,.14,.32,.76,.14,.06,.18,.38,.12,.22,1],
    ['MODULATED TEXTURES','Worn Ensemble|Short Pulse Keys|Phase Memory|Detuned Choir|Slow Drift Keys|Orbit Horizon',1,.045,.55,.58,.62,.61,.18,.08,.20,.24,.24,.32,15],
    ['PATCHBAY SYNTHS','West Patch|Ring Lab|Low Pass Maze|Voltage Choir|Pulse Garden|Crossed Wires',3,.012,.34,.48,.24,.58,.38,.12,.24,.40,.18,.26,1],
    ['EARLY DIGITAL','Operator Glass|Phase Alloy|Sixth Harmonic|Metal Ratio|Crystal Index|Bright Algorithm',0,.003,.56,.12,.48,.80,.18,.04,.12,.82,.18,.46,2],
    ['VECTOR MEMORY','Vector Drift|Frame Choir|Morph Compass|Pixel Brass|Scanline Pad|Orbit Chord',3,.08,.50,.64,.56,.64,.20,.10,.14,.36,.92,.84,18],
    ['SPECTRAL MEMORY','Dust Rewind|Crate Tines|Spectral Room|Relay Glass|Cut Glass|Dust Arc',1,.018,.46,.24,.34,.59,.22,.12,.18,.52,.64,.55,15],
    ['RESONANT TONES','Alloy Bell|Tension Tone|Pipe Chime|Coil Pulse|Wood Resonance|Ceramic Voice',0,.002,.68,.04,.42,.73,.26,.03,.16,.64,.16,.72,2],
    ['BROADCAST KEYS','Shortwave Organ|Relay Piano|Night Operator|Carrier Brass|Aerial Choir|Station Drift',2,.02,.42,.62,.44,.48,.34,.14,.22,.28,.42,.38,4]
  ];
  timeCapsule.forEach(([family,names,w,a,d,s,r,cut,res,sub,drive,fm,table,spec,target],f)=>{
    names.split('|').forEach((name,i)=>{
      const u=i/5,clamp=x=>Math.max(0,Math.min(1,x));
      const data={waveform:w,level:.59+(i%3)*.018,attack:clamp(a*(.62+u*.82)),decay:clamp(d+u*.10),
        sustain:clamp(s-u*.08),release:clamp(r+u*.14),cutoff:clamp(cut-u*.13),resonance:clamp(res+u*.18),
        sub,drive:clamp(drive+u*.12),fm_depth:clamp(fm+u*.14),fm_ratio:[.16,.25,.38,.5,.62,.75][i],
        pulse_width:.18+u*.62,noise:family==='BROADCAST KEYS'?.02+u*.08:.01+u*.025,
        fifth:[0,.22,.22,.48,.48,.65][i],vibrato:.035+u*.24,
        osc2_shape:((w+i+1)%4)/3,osc2_interval:[0,.25,.5,.5,.75,1][i],osc2_mix:.08+u*.25,osc2_width:.24+u*.52,
        filter_env:.08+u*.34,filter_decay:.18+u*.53,velocity:.72+u*.22,spread:.4+u*.52,
        table_mix:clamp(table*(.8+u*.32)),table_x:u,table_y:((i*3+f)%6)/5,
        orbit_depth:clamp(table*.72+u*.14),orbit_rate:.08+u*.70,orbit_shape:(i%4)/3,
        spectral_mix:clamp(spec*(.78+u*.3)),spectral_x:u,spectral_y:((i*2+f)%6)/5,
        spectral_motion:clamp(.12+u*.72),spectral_rate:.1+u*.66};
      data._profile=[data.spectral_mix,data.table_x,data.table_y,data.orbit_depth,data.orbit_rate,
        .10+u*.62,.10+u*.42,target,i%4,table>.55||spec>.55?1:0];
      voices.push([family+' / '+name,data]);
    });
  });

  // Deep archive: original recipes that borrow broad synthesis ideas from
  // discontinued instruments and software, never ROM contents or factory
  // patches. Each family uses a different balance of the current engine's
  // oscillator, second voice, spectral canvas, wavetable, envelope, filter,
  // stereo and modulation controls.
  const archiveFamilies=[
    ['SUBTRACTIVE MONO','Coal Relay|Warm Circuit|Rubber Glide|Copper Glide|Night Ladder|Soft Detune|Low Beacon|Melted Key',2,.008,.27,.67,.16,.34,.24,.74,.08,.08,.02,0,0],
    ['POLY VECTOR','Glass Transit|Blue Compass|Vector Choir|Split Horizon|Prism Chord|Orbit Memory|Color Lattice|Silver Map',3,.025,.48,.62,.38,.65,.19,.34,.12,.22,.88,.62,15],
    ['FM / RATIO','Alloy Ratio|Bright Algorithm|Iron Triangle|Soft Operator|Crystalline Bell|Folded Tine|Metal Current|Harmonic Engine',0,.003,.52,.12,.48,.82,.22,.08,.09,.86,.18,.27,2],
    ['FORMANT / VOICE','Vowel Lantern|Throat Signal|Choir Relay|Breath Column|Oxygen String|Mouth of Glass|Hollow Syllable|Soft Formant',1,.075,.52,.72,.62,.48,.28,.08,.13,.32,.31,.88,15],
    ['SPECTRAL TEXTURE','Dust Cabinet|Backlit Room|Fragment Pattern|Cut Memory|Amber Orbit|Cloud Cathedral|Slow Reframe|Faded Picture',1,.12,.66,.48,.84,.56,.18,.16,.11,.24,.72,.78,15],
    ['ADDITIVE ORGAN','Partial Organ|Even Harmonics|Odd Lantern|Pipe Grid|Drawbar Signal|Harmonic Choir|Glass Registers|Tuned Array',0,.006,.36,.78,.24,.71,.14,.18,.07,.45,.08,.95,15],
    ['MODULAR DRIFT','Open Patch|Control Weather|Crossed Voltage|Looping Cable|Envelope Garden|Clock Current|Patch Horizon|Kinetic Bay',3,.055,.43,.56,.49,.58,.29,.21,.16,.48,.64,.46,1],
    ['PLUCK SYNTH','Tension Wire|Maple Chamber|Struck Membrane|Ceramic String|Coil Bridge|Hollow Timber|Metal Tongue|Damped Stone',0,.002,.62,.06,.26,.76,.22,.04,.20,.66,.14,.64,2],
    ['MODULATED ENSEMBLE','Phase Sweep|Slow Chorus|Bent Brass|Worn Tines|Dub Chord|Clouded Chord|Long Reflection|Soft Drift',2,.11,.54,.58,.78,.56,.18,.22,.09,.28,.52,.42,15],
    ['EARLY DIGITAL','Pixel Brass|Phase Lattice|Small ROM|Crystal Logic|Blue Data|Four Bit Halo|Index Machine|Numeric Bloom',3,.004,.32,.28,.33,.72,.26,.10,.12,.68,.34,.62,2],
    ['RADIO / SIGNAL','Shortwave Key|Carrier Bloom|Tuned Static|Beacon Choir|Dial Tone|Sideband Halo|Moon Receiver|Aerial Tines',2,.02,.42,.47,.51,.46,.31,.15,.20,.41,.49,.56,4],
    ['CINEMATIC HYBRID','Slow Monument|Wide Horizon|Dark Observatory|Luminous Engine|Pressure Choir|Moving Cathedral|Abyssal Signal|Distant Machine',1,.42,.72,.76,.92,.50,.20,.24,.12,.37,.73,.82,15]
  ];
  archiveFamilies.forEach(([family,names,w,a,d,s,r,cut,res,sub,drive,fm,table,spec,target],f)=>{
    const clamp=x=>Math.max(0,Math.min(1,x));
    names.split('|').forEach((name,i)=>{
      const phase=((i*5+f*3)%8)/7, sweep=((i*3+f)%8)/7;
      const tableFamily=['POLY VECTOR','SPECTRAL TEXTURE','MODULAR DRIFT','CINEMATIC HYBRID'].includes(family);
      const spectralFamily=['FORMANT / VOICE','ADDITIVE ORGAN','MODULATED ENSEMBLE','RADIO / SIGNAL','CINEMATIC HYBRID'].includes(family);
      const fifth=[0,.22,.44,.66][(i+f)%4];
      const data={waveform:w,level:.54+((i+f)%4)*.035,
        attack:clamp(a*(.55+phase*.95)),decay:clamp(d+phase*.13),sustain:clamp(s-phase*.14),release:clamp(r+sweep*.16),
        cutoff:clamp(cut-sweep*.18),resonance:clamp(res+phase*.17),vibrato:.035+((i*7+f)%8)*.047,fifth,
        sub:clamp(sub+((i+f)%3)*.08),drive:clamp(drive+phase*.14),fm_depth:clamp(fm+sweep*.13),
        fm_ratio:[.16,.25,.375,.5,.625,.75,.875,1][(i*3+f)%8],pulse_width:.14+((i*5+f)%8)*.105,
        noise:family==='RADIO / SIGNAL'?.03+phase*.24:family==='SPECTRAL TEXTURE'?.01+phase*.09:.008+((i+f)%4)*.012,
        osc2_shape:((i+f+1)%4)/3,osc2_interval:[0,.25,.5,.5,.75,1,0,.5][(i+f)%8],
        osc2_mix:.08+phase*.42,osc2_width:.18+sweep*.68,filter_env:.06+phase*.68,filter_decay:.16+sweep*.72,
        velocity:.66+((i+f)%7)*.045,spread:.28+phase*.68,
        table_mix:tableFamily?clamp(table*(.55+phase*.58)):.05+phase*.14,table_x:phase,table_y:((i*3+f*2)%8)/7,
        orbit_depth:tableFamily?clamp(.22+phase*.71):.04+phase*.18,orbit_rate:.07+sweep*.82,orbit_shape:((i+f)%4)/3,
        spectral_mix:spectralFamily?clamp(spec*(.62+phase*.62)):.025+phase*.15,spectral_x:sweep,
        spectral_y:((i*2+f*3)%8)/7,spectral_motion:spectralFamily?.12+phase*.75:.04+sweep*.28,
        spectral_rate:.06+sweep*.83};
      data._profile=[data.spectral_mix,data.spectral_x,data.spectral_y,data.orbit_depth,data.orbit_rate,
        .08+phase*.78,.08+sweep*.78,target,(i+f)%4,tableFamily||spectralFamily?1:0];
      voices.push([family+' / '+name,data]);
    });
  });

  // A second drum-kit shelf expands the available synthesis characters with
  // distinct role maps and processing profiles, rather than cloned pitch rows.
  const archiveKits=[
    ['EARLY DIGITAL RHYTHMS',[0,4,8,15],.22,.22,.27,.03],
    ['LO-FI SYNTH RACK',[1,7,9,13],.44,.38,.43,.18],
    ['HYBRID STAGE',[2,5,10,14],.61,.52,.48,.12],
    ['MODAL OBJECTS',[13,14,9,5],.76,.34,.72,.04],
    ['CIRCUIT BENT',[3,15,6,11],.42,.72,.28,.26],
    ['ROOM OF METAL',[10,13,14,2],.69,.24,.84,.08]
  ];
  for(const [family,models,tone,air,tail,noise] of archiveKits){
    for(let v=0;v<4;v++){
      const labels=['Tight','Wide','Driven','Loose'],clamp=x=>Math.min(.98,Math.max(.02,x));
      kits.push([family+' / '+labels[v],
        [.68,clamp(tone*.7+.10+v*.06),clamp(tone+(v-1)*.07),clamp(air+v*.055),clamp(tail*.55+v*.12),clamp(.82-v*.14),clamp(noise+v*.035)],
        models.map((m,j)=>[m,clamp(.14+j*.21+(v-1.5)*.045),clamp(tail*.68+v*.065-j*.06),clamp(tone*.62+j*.095+v*.04)])]);
    }
  }

  // IMPACT LAB / MATTERWORKS presets: these call up 16 distinct object and
  // water-entry voices per kit. The 4x4 preview anchors are only the first
  // four pad recipes; the DSP maps all sixteen models across the kit.
  const foleyKits=[
    ['Drop Tests / Dice & Desk',[.94,.52,.72,.55,.42,.62,.42],[[1,.52,.26,.46],[4,.40,.32,.32],[5,.55,.49,.54],[7,.68,.72,.76]]],
    ['Drop Tests / Metal & Glass',[.94,.5,.72,.55,.46,.66,.28],[[2,.46,.65,.70],[3,.66,.75,.84],[6,.61,.58,.60],[9,.73,.70,.88]]],
    ['Water Entries / Tanks & Pools',[.94,.5,.72,.55,.42,.62,.5],[[12,.52,.28,.58],[13,.64,.36,.55],[14,.26,.52,.38],[15,.44,.31,.52]]],
    ['Debris / Impact Cascade',[.94,.48,.72,.55,.38,.64,.38],[[8,.36,.45,.50],[10,.49,.62,.65],[11,.38,.40,.40],[15,.44,.31,.52]]]
  ];
  foleyKits.forEach(kit=>kits.push(kit));

  // Harmonic instruments designed for the Move synth banks. Pipe Organ uses
  // stable additive registrations; Spread selects centered mono or the
  // alternating-pipe stereo image. Strings keep a bowed envelope and ensemble
  // width while remaining light enough for the four-track rack.
  const pipeOrgan=[
    ['Great Principal Mono',0,.0,.84,.48,.015,.035,.012,.0],
    ['Great Principal Stereo',1,.0,.88,.48,.015,.035,.012,1],
    ['Flute Rank Mono',0,.08,.78,.40,.012,.025,.010,0],
    ['Flute Rank Stereo',1,.08,.84,.40,.012,.025,.010,1],
    ['Reed Division',2,.16,.78,.55,.025,.045,.020,.92],
    ['Quint Mixture',3,.12,.91,.62,.018,.032,.014,.94],
    ['Cathedral Full',4,.22,.96,.58,.022,.035,.012,1],
    ['Underwater Stereo',5,.02,.86,.28,.008,.018,.006,1]
  ];
  pipeOrgan.forEach(([name,shape,attack,spectral,tilt,motion,rate,noise,spread],i)=>{
    const data={waveform:0,level:.66,attack,decay:.72,sustain:.96,release:.24,cutoff:name==='Underwater Stereo'?.66:.88,
      resonance:.08,vibrato:.015,fifth:0,sub:.02,drive:.035,fm_depth:0,fm_ratio:.5,pulse_width:.5,noise,
      osc2_shape:0,osc2_interval:.5,osc2_mix:.04,osc2_width:.5,filter_env:.03,filter_decay:.28,velocity:.75,spread,
      table_mix:0,table_x:0,table_y:.5,orbit_depth:0,orbit_rate:.05,orbit_shape:0,
      spectral_mix:spectral,spectral_x:0,spectral_y:tilt,spectral_motion:motion,spectral_rate:rate};
    data._profile=[spectral,0,tilt,motion,rate,.015,.02,15,shape,0];
    voices.push(['PIPE ORGAN / '+name,data]);
  });
  const orchestralStrings=[
    ['Cello Section',1,.18,.58,.72,.64,.76,.28,.78,.28],
    ['Viola Ensemble',1,.14,.52,.68,.58,.72,.34,.82,.42],
    ['Violin Harmonics',0,.22,.46,.62,.72,.88,.46,.86,.55],
    ['Low Basses',2,.26,.44,.82,.72,.84,.24,.68,.18],
    ['Tremolo Choir',1,.08,.38,.76,.82,.78,.55,.88,.70],
    ['Chamber Bow',2,.20,.56,.70,.46,.62,.20,.72,.34],
    ['Glass Harmonics',0,.34,.48,.58,.90,.94,.62,.92,.82],
    ['Deep Orchestra',2,.30,.42,.90,.88,.96,.30,.78,.38]
  ];
  orchestralStrings.forEach(([name,waveform,attack,spectral,cutoff,release,spread,vibrato,tilt,motion],i)=>{
    const data={waveform,level:.61,attack,decay:.68,sustain:.82,release,cutoff,resonance:.12+i*.025,vibrato,
      fifth:[0,.22,.48,.65][i%4],sub:.06,drive:.05,fm_depth:.06,fm_ratio:.5,pulse_width:.5,noise:.008,
      osc2_shape:2,osc2_interval:.5,osc2_mix:.17,osc2_width:.5,filter_env:.08,filter_decay:.42,velocity:.82,spread,
      table_mix:.08,table_x:.5,table_y:.5,orbit_depth:.04,orbit_rate:.12,orbit_shape:.2,
      spectral_mix:spectral,spectral_x:(i%4)/3,spectral_y:tilt,spectral_motion:motion,spectral_rate:.09+i*.025};
    data._profile=[spectral,data.spectral_x,tilt,motion,data.spectral_rate,.10+i*.025,.08,15,i%4,0];
    voices.push(['ORCHESTRAL STRINGS / '+name,data]);
  });

  // Original Move presets organized around broad Moog instrument architectures.
  // Names identify the historical point of reference; all parameter recipes and
  // generated spectra are authored for Oracle and do not reproduce factory patches.
  const lineageFamilies={
    modular:{waveform:2,osc2_shape:1,osc2_interval:.5,osc2_mix:.36,sub:.14,drive:.12,fm_depth:.18,fm_ratio:.28,
      attack:.025,decay:.46,sustain:.62,release:.26,cutoff:.75,resonance:.2,vibrato:.06,spread:.48,
      table_mix:.12,spectral_mix:.24,spectral_motion:.28,spectral_rate:.14,noise:.015,filter_env:.24,filter_decay:.32},
    mono:{waveform:2,osc2_shape:.67,osc2_interval:.5,osc2_mix:.34,sub:.2,drive:.23,fm_depth:.12,fm_ratio:.32,
      attack:.012,decay:.42,sustain:.58,release:.18,cutoff:.69,resonance:.27,vibrato:.035,spread:.24,
      table_mix:.06,spectral_mix:.12,spectral_motion:.08,spectral_rate:.08,noise:.012,filter_env:.38,filter_decay:.3},
    bass:{waveform:0,osc2_shape:.34,osc2_interval:.5,osc2_mix:.22,sub:.78,drive:.2,fm_depth:.08,fm_ratio:.5,
      attack:.006,decay:.42,sustain:.62,release:.15,cutoff:.36,resonance:.14,vibrato:.015,spread:.18,
      table_mix:0,spectral_mix:.1,spectral_motion:.04,spectral_rate:.05,noise:.004,filter_env:.35,filter_decay:.22},
    poly:{waveform:2,osc2_shape:.34,osc2_interval:.5,osc2_mix:.32,sub:.08,drive:.11,fm_depth:.1,fm_ratio:.42,
      attack:.16,decay:.55,sustain:.72,release:.55,cutoff:.64,resonance:.16,vibrato:.11,spread:.88,
      table_mix:.12,spectral_mix:.2,spectral_motion:.16,spectral_rate:.1,noise:.008,filter_env:.18,filter_decay:.38},
    organ:{waveform:0,osc2_shape:0,osc2_interval:.5,osc2_mix:.12,sub:.03,drive:.04,fm_depth:.02,fm_ratio:.5,
      attack:.06,decay:.55,sustain:.92,release:.48,cutoff:.78,resonance:.08,vibrato:.025,spread:.82,
      table_mix:0,spectral_mix:.74,spectral_motion:.04,spectral_rate:.05,noise:0,filter_env:.05,filter_decay:.5},
    semimod:{waveform:2,osc2_shape:.67,osc2_interval:.5,osc2_mix:.3,sub:.12,drive:.18,fm_depth:.2,fm_ratio:.38,
      attack:.035,decay:.45,sustain:.58,release:.25,cutoff:.72,resonance:.22,vibrato:.08,spread:.56,
      table_mix:.1,spectral_mix:.22,spectral_motion:.36,spectral_rate:.18,noise:.018,filter_env:.28,filter_decay:.34},
    percussion:{waveform:0,osc2_shape:.34,osc2_interval:.5,osc2_mix:.15,sub:.26,drive:.18,fm_depth:.52,fm_ratio:.72,
      attack:.003,decay:.2,sustain:.08,release:.12,cutoff:.78,resonance:.2,vibrato:.01,spread:.42,
      table_mix:.05,spectral_mix:.15,spectral_motion:.12,spectral_rate:.18,noise:.035,filter_env:.48,filter_decay:.16},
    spectral:{waveform:1,osc2_shape:.67,osc2_interval:.5,osc2_mix:.22,sub:.06,drive:.07,fm_depth:.12,fm_ratio:.42,
      attack:.14,decay:.6,sustain:.68,release:.55,cutoff:.68,resonance:.17,vibrato:.09,spread:.82,
      table_mix:.12,spectral_mix:.48,spectral_motion:.32,spectral_rate:.2,noise:.008,filter_env:.16,filter_decay:.4},
    generative:{waveform:3,osc2_shape:.34,osc2_interval:.5,osc2_mix:.25,sub:.1,drive:.14,fm_depth:.3,fm_ratio:.6,
      attack:.035,decay:.48,sustain:.52,release:.28,cutoff:.7,resonance:.23,vibrato:.14,spread:.68,
      table_mix:.18,spectral_mix:.3,spectral_motion:.52,spectral_rate:.26,noise:.025,filter_env:.3,filter_decay:.3}
  };
  const moogLineage=[
    ['Modular Prototype 1964 · Open Voltage','modular'],['Synthesizer 1c · Console Bus','modular'],
    ['Synthesizer 2c · Twin Contour','modular'],['Synthesizer 3c · Three Osc Cabinet','modular'],
    ['Synthesizer Ip · Portable Voltage','modular'],['Synthesizer IIp · Road Patch','modular'],
    ['Synthesizer IIIp · Portable System','modular'],['Model 10 · Live Patch','modular'],
    ['Model 12 · Stable Contour','modular'],['Sonic V · Duophonic Current','poly'],
    ['Sonic Six · Briefcase Duet','poly'],['Model 15 · Precision Oscillator','modular'],
    ['System 35 · Layered Bus','modular'],['System 55 · Wide Console','modular'],
    ['Satellite · Preset Organ','organ'],['Micromoog · Ribbon Mono','mono'],
    ['Minitmoog · Aftertouch Twin','mono'],['Polymoog · Divide Choir','organ'],
    ['Taurus I · Pedal Sub','bass'],['Multimoog · Dual Contour','mono'],
    ['Polymoog Keyboard 280a · Vox Layer','organ'],['Prodigy · Compact Duo','mono'],
    ['Opus 3 · String Brass Organ','poly'],['Liberation · Keytar Split','poly'],
    ['Rogue · Lean Mono','mono'],['Concertmate MG-1 · Twin Organ','poly'],
    ['Taurus II · Pedal Drive','bass'],['The Source · Stored Voltage','mono'],
    ['Minimoog Model D · Three Rail Ladder','mono'],
    ['Memorymoog · Six Voice Unison','poly'],['Memorymoog Plus · Sequenced Memory','poly'],
    ['Voyager · Touch Vector','poly'],['Voyager Rack Mount · Dual Filter','poly'],
    ['Voyager Old School · Direct Contour','mono'],['Voyager XL · Patch Bay','modular'],
    ['Little Phatty · Live Contour','mono'],['Taurus 3 · Preset Sub','bass'],
    ['Slim Phatty · Rack Mono','mono'],['Minitaur · Sub Column','bass'],
    ['Sub Phatty · Multidrive Bite','mono'],['Sub 37 · Paraphonic Motion','mono'],
    ['Werkstatt-Ø1 · Bench Patch','semimod'],['Mother-32 · Step Voltage','semimod'],
    ['Model D Reissue · Three Rail','mono'],['Subsequent 37 · Expanded Headroom','mono'],
    ['Subsequent 37 CV · Driven Contour','mono'],
    ['DFAM · Clocked Impact','percussion'],['Grandmother · Spring Hall','semimod'],
    ['Moog One · Tri Layer','poly'],['Sirin · Bright Messenger','bass'],
    ['Matriarch · Stereo Delay','poly'],['Subsequent 25 · Compact Paraphonic','mono'],
    ['Subharmonicon · Ratio Garden','generative'],['Mavis · Folded Voltage','semimod'],
    ['Spectravox · Spectral Carrier','spectral'],['Labyrinth · Chance Current','generative'],
    ['Muse · Bi-Timbral Field','poly'],['Messenger · Folded Ladder','mono']
  ];
  moogLineage.forEach(([name,family],i)=>{
    const b=lineageFamilies[family],phase=(i%7)/6,drift=((i%5)-2)*.018;
    const data={waveform:(b.waveform+i%4)%4,level:.62+(i%4)*.025,attack:b.attack+(i%3)*.012,
      decay:Math.min(.92,b.decay+(i%4)*.045),sustain:Math.max(.04,Math.min(.96,b.sustain+((i%5)-2)*.045)),
      release:Math.min(.94,b.release+(i%4)*.04),cutoff:Math.max(.08,Math.min(.96,b.cutoff+drift+((i%7)-3)*.022)),
      resonance:Math.max(.04,Math.min(.72,b.resonance+((i%3)-1)*.045)),
      vibrato:b.vibrato+(i%4)*.022,fifth:[0,.22,.5,.75][i%4],sub:Math.min(.95,b.sub+(i%4)*.035),
      drive:Math.min(.88,b.drive+(i%3)*.055),fm_depth:Math.min(.92,b.fm_depth+(i%3)*.045),
      fm_ratio:b.fm_ratio+(i%5)*.045,pulse_width:.2+phase*.58,noise:b.noise,
      osc2_shape:(b.osc2_shape+(i%3)*.16)%1,osc2_interval:[.25,.5,.75,1][i%4],
      osc2_mix:Math.min(.92,b.osc2_mix+(i%4)*.045),osc2_width:.22+phase*.52,
      filter_env:Math.min(.92,b.filter_env+(i%4)*.045),filter_decay:Math.min(.92,b.filter_decay+(i%3)*.04),
      velocity:.68+(i%5)*.065,spread:b.spread,
      table_mix:Math.min(.72,b.table_mix+(i%4)*.035),table_x:phase,table_y:(i%4)/3,orbit_depth:family==='generative'?.12:.035,
      orbit_rate:.08+(i%5)*.055,orbit_shape:(i%4)/3,orbit_sync:family==='generative'?1:0,
      spectral_mix:b.spectral_mix+(i%3)*.035,spectral_x:phase,spectral_y:.25+(i%4)*.16,
      spectral_motion:b.spectral_motion,spectral_rate:b.spectral_rate+(i%3)*.025};
    data._profile=[data.spectral_mix,data.spectral_x,data.spectral_y,data.spectral_motion,data.spectral_rate,
      family==='generative'?.18:.07+(i%4)*.035,family==='generative'?.22:.08,family==='generative'?20:5,
      (i%4),family==='generative'?1:0];
    voices.push(['MOOG LINEAGE / '+name,data]);
  });

  // Original architecture studies for ARP, Roland and Buchla families. These
  // presets use Oracle's own oscillators, spectral bank and modulation engine;
  // model names identify the design ideas, not copied patches or circuits.
  const archiveRecipes={
    arpMono:{waveform:2,attack:.012,decay:.42,sustain:.55,release:.18,cutoff:.66,resonance:.25,sub:.16,drive:.14,fm_depth:.12,fm_ratio:.34,spread:.28,table_mix:.05,spectral_mix:.1,noise:.012},
    arpPoly:{waveform:2,attack:.13,decay:.55,sustain:.68,release:.48,cutoff:.65,resonance:.16,sub:.06,drive:.08,fm_depth:.08,fm_ratio:.42,spread:.82,table_mix:.1,spectral_mix:.2,noise:.008},
    arpStrings:{waveform:0,attack:.12,decay:.58,sustain:.84,release:.62,cutoff:.76,resonance:.08,sub:.03,drive:.04,fm_depth:.02,fm_ratio:.5,spread:.92,table_mix:.08,spectral_mix:.65,noise:.004},
    rolandDco:{waveform:2,attack:.045,decay:.48,sustain:.72,release:.4,cutoff:.7,resonance:.15,sub:.1,drive:.06,fm_depth:.06,fm_ratio:.5,spread:.8,table_mix:.08,spectral_mix:.18,noise:.006},
    rolandDigital:{waveform:3,attack:.04,decay:.5,sustain:.6,release:.42,cutoff:.68,resonance:.18,sub:.05,drive:.1,fm_depth:.26,fm_ratio:.48,spread:.7,table_mix:.55,spectral_mix:.32,noise:.01},
    rolandHybrid:{waveform:1,attack:.06,decay:.56,sustain:.65,release:.5,cutoff:.66,resonance:.18,sub:.06,drive:.09,fm_depth:.12,fm_ratio:.5,spread:.75,table_mix:.38,spectral_mix:.4,noise:.012},
    buchlaComplex:{waveform:0,attack:.025,decay:.46,sustain:.52,release:.32,cutoff:.76,resonance:.24,sub:.05,drive:.24,fm_depth:.48,fm_ratio:.42,spread:.62,table_mix:.34,spectral_mix:.25,noise:.035},
    buchlaLpg:{waveform:0,attack:.003,decay:.3,sustain:.12,release:.16,cutoff:.82,resonance:.18,sub:.08,drive:.16,fm_depth:.22,fm_ratio:.5,spread:.48,table_mix:.18,spectral_mix:.16,noise:.012},
    buchlaFunction:{waveform:3,attack:.08,decay:.5,sustain:.48,release:.34,cutoff:.72,resonance:.2,sub:.06,drive:.12,fm_depth:.36,fm_ratio:.64,spread:.68,table_mix:.3,spectral_mix:.36,noise:.02}
  };
  const historicInstruments=[
    ['ARP / 2002 · Compact Matrix','arpMono'],['ARP / 2500 · Matrix Voltage','arpMono'],
    ['ARP / Soloist · Pressure Voice','arpMono'],['ARP / 2600 · Normalled Circuit','arpMono'],
    ['ARP / 2600P · Portable Circuit','arpMono'],['ARP / 2601 · Orange Panel','arpMono'],
    ['ARP / Odyssey Rev 1 · White Face','arpMono'],['ARP / Odyssey Rev 2 · Black Gold','arpMono'],
    ['ARP / Odyssey Rev 3 · Orange Panel','arpMono'],['ARP / Pro Soloist · Touch Presets','arpMono'],
    ['ARP / Explorer I · Manual Sliders','arpMono'],['ARP / Axxe · Single VCO','arpMono'],
    ['ARP / Little Brother · VCO Expander','arpMono'],['ARP / Avatar · Guitar Voltage','arpMono'],
    ['ARP / Solus · Road Mono','arpMono'],['ARP / String Ensemble · Triple Chorus','arpStrings'],
    ['ARP / Omni · Strings Bass','arpStrings'],['ARP / Omni 2 · Refined Ensemble','arpStrings'],
    ['ARP / String Synthesizer · Hybrid','arpStrings'],['ARP / Quadra · Four Section','arpPoly'],
    ['ARP / Quartet · Orchestra','arpStrings'],['ARP / Pro DGX · Digital Presets','arpMono'],
    ['ARP / Chroma · 16 Voice Memory','arpPoly'],['ARP / Sequencer · Slider Motion','buchlaFunction'],
    ['Roland / SH-1000 · Preset Rail','arpMono'],['Roland / SH-5 · Dual Filter','arpMono'],
    ['Roland / SH-2 · Twin VCO Sub','arpMono'],['Roland / SH-101 · Slider Sequence','arpMono'],
    ['Roland / System 100 · Semi Modular','buchlaComplex'],['Roland / System 700 · Modular Field','buchlaComplex'],
    ['Roland / System 100M · Rack Patch','buchlaComplex'],['Roland / Jupiter-4 · Compuphonic','rolandDco'],
    ['Roland / Jupiter-8 · Eight Voice','rolandDco'],['Roland / Jupiter-6 · Multi Filter','rolandDco'],
    ['Roland / Promars · Dual VCO','arpMono'],['Roland / Juno-6 · Ensemble','rolandDco'],
    ['Roland / Juno-60 · Stored Ensemble','rolandDco'],['Roland / Juno-106 · Chorus Memory','rolandDco'],
    ['Roland / JX-3P · Dual DCO','rolandDco'],['Roland / JX-8P · Expressive DCO','rolandDco'],
    ['Roland / JX-10 · Super JX','rolandDco'],['Roland / TB-303 · Resonant Acid','arpMono'],
    ['Roland / D-50 · Linear Arithmetic','rolandDigital'],['Roland / D-550 · Rack Arithmetic','rolandDigital'],
    ['Roland / JD-800 · Four Tone Sliders','rolandDigital'],['Roland / JD-990 · Layer Memory','rolandDigital'],
    ['Roland / JV-1080 · PCM Rack','rolandDigital'],['Roland / JV-2080 · Expansion Rack','rolandDigital'],
    ['Roland / JP-8000 · Supersaw Motion','rolandHybrid'],['Roland / JP-8080 · Rack Supersaw','rolandHybrid'],
    ['Roland / V-Synth · TimeTrip','rolandHybrid'],['Roland / V-Synth GT · Dual VariPhrase','rolandHybrid'],
    ['Roland / System-8 · Plug Out','rolandHybrid'],['Roland / JD-XA · Analog Digital','rolandHybrid'],
    ['Roland / Fantom · Multi Engine','rolandDigital'],['Roland / SH-4d · Four Part','rolandHybrid'],
    ['Buchla / 100 Series · Touch Plate','buchlaComplex'],['Buchla / 200 Series · Complex Oscillator','buchlaComplex'],
    ['Buchla / 500 Series · Programmed Voltage','buchlaFunction'],['Buchla / 300 Series · Algorithmic Cabinet','buchlaFunction'],
    ['Buchla / Music Easel · Stored Program','buchlaComplex'],['Buchla / Touché · Poly Function','buchlaFunction'],
    ['Buchla / 400 · Drawable Wavetable','buchlaComplex'],['Buchla / 700 · FM Touch','buchlaFunction'],
    ['Buchla / 200e · Preset Voltage','buchlaComplex'],['Buchla / Easel Command · Modern Touch','buchlaComplex'],
    ['Buchla / Ziggy · Folded Voice','buchlaComplex'],['Buchla / 259 · Principal Modulator','buchlaComplex'],
    ['Buchla / 292 · Low Pass Gate','buchlaLpg'],['Buchla / 248 MARF · Arbitrary Function','buchlaFunction'],
    ['Buchla / 266 · Source of Uncertainty','buchlaFunction'],['Buchla / 261e · Spectral Fold','buchlaComplex'],
    ['Buchla / 259e · Morphable Spectrum','buchlaComplex'],['Buchla / 281e · Quad Function','buchlaFunction']
  ];
  historicInstruments.forEach(([name,recipe],i)=>{
    const b=archiveRecipes[recipe],phase=((i*5)%17)/16,cycle=((i*7)%13)/12,clamp=x=>Math.max(0,Math.min(1,x));
    const data={...b,level:.56+(i%4)*.025,waveform:(b.waveform+i%3)%4,
      attack:clamp(b.attack*(.62+phase*.8)),decay:clamp(b.decay+phase*.15),sustain:clamp(b.sustain+(cycle-.5)*.2),
      release:clamp(b.release+cycle*.18),cutoff:clamp(b.cutoff+(phase-.5)*.23),resonance:clamp(b.resonance+cycle*.16),
      vibrato:.025+((i*3)%9)*.032,fifth:[0,.22,.44,.66][i%4],sub:clamp(b.sub+cycle*.12),drive:clamp(b.drive+phase*.2),
      fm_depth:clamp(b.fm_depth+cycle*.19),fm_ratio:[.16,.25,.375,.5,.625,.75,.875][i%7],pulse_width:.16+phase*.67,
      osc2_shape:((i+1)%4)/3,osc2_interval:[0,.25,.5,.5,.75,1][i%6],osc2_mix:.1+cycle*.38,osc2_width:.2+phase*.62,
      filter_env:.08+cycle*.58,filter_decay:.18+phase*.64,velocity:.68+(i%5)*.06,spread:clamp(b.spread+(i%4)*.035),
      table_mix:clamp(b.table_mix+phase*.22),table_x:phase,table_y:cycle,orbit_depth:.08+phase*.6,orbit_rate:.07+cycle*.72,
      orbit_shape:(i%4)/3,orbit_sync:i%3===0?1:0,spectral_mix:clamp(b.spectral_mix+cycle*.22),spectral_x:phase,
      spectral_y:cycle,spectral_motion:.08+phase*.78,spectral_rate:.06+cycle*.76};
    const target=recipe==='buchlaFunction'?20:(recipe==='arpStrings'||recipe==='rolandDco'?15:5);
    data._profile=[data.spectral_mix,data.table_x,data.table_y,data.orbit_depth,data.orbit_rate,.08+phase*.65,.08+cycle*.58,target,i%4,recipe.startsWith('buchla')?1:0];
    voices.push([name,data]);
  });

  // Fresh sound studies combine the documented instrument behaviors with
  // Oracle's existing oscillator, spectrum and envelope controls. These are
  // original recipes: no hardware ROM, sample, impulse response or circuit
  // model is used. Percussion entries below are pitched synth voices, not kits.
  const soundStudies=[
    ['ELECTROMECHANICAL KEYS',
      {waveform:0,level:.6,attack:.004,decay:.48,sustain:.14,release:.3,cutoff:.86,resonance:.12,vibrato:.035,
        fifth:0,sub:.02,drive:.08,fm_depth:.36,fm_ratio:.58,pulse_width:.5,noise:.006,osc2_shape:.1,
        osc2_interval:.5,osc2_mix:.18,osc2_width:.5,filter_env:.08,filter_decay:.32,velocity:.85,spread:.42,
        table_mix:.12,table_x:.65,table_y:.65,orbit_depth:.05,orbit_rate:.12,orbit_shape:.2,orbit_sync:0,
        spectral_mix:.26,spectral_x:.62,spectral_y:.7,spectral_motion:.1,spectral_rate:.08},[
        ['Suitcase Tine',{spread:.82,vibrato:.1,fm_depth:.3,spectral_mix:.32}],
        ['Stage Tine',{spread:.18,cutoff:.78,drive:.04,spectral_mix:.22}],
        ['Barked Tine',{resonance:.28,drive:.24,cutoff:.74,fm_depth:.44}],
        ['Glass Tine',{fm_ratio:.71,fm_depth:.62,decay:.62,spectral_mix:.42}],
        ['Soft Reed Key',{waveform:1,attack:.026,decay:.4,sustain:.26,cutoff:.7,fm_depth:.18,noise:.018}],
        ['Reed Bark',{waveform:1,drive:.25,resonance:.32,filter_env:.44,filter_decay:.38}],
        ['Clav Pinch',{waveform:2,attack:.002,decay:.22,sustain:.05,release:.12,cutoff:.72,resonance:.25,fm_depth:.12,osc2_mix:.08}],
        ['Clav Dual Pickup',{waveform:2,attack:.002,decay:.34,sustain:.08,cutoff:.82,osc2_interval:.5,osc2_mix:.38,spread:.58}],
        ['Clav Muted',{waveform:2,attack:.001,decay:.12,sustain:.015,release:.06,cutoff:.48,drive:.05}],
        ['Low Tine Register',{waveform:0,decay:.58,sustain:.18,cutoff:.52,sub:.24,fm_ratio:.44,fm_depth:.24}],
        ['Stereo Reed Ensemble',{waveform:1,attack:.02,decay:.44,sustain:.42,release:.36,spread:.86,vibrato:.11,osc2_mix:.27}],
        ['Tonebar Keys',{waveform:0,attack:.003,decay:.6,sustain:.04,release:.42,fm_depth:.46,fm_ratio:.82,spectral_mix:.38}]
      ]],
    ['ELECTRO-MALLET',
      {waveform:0,level:.58,attack:.002,decay:.52,sustain:.035,release:.36,cutoff:.88,resonance:.14,vibrato:.02,
        fifth:0,sub:.015,drive:.06,fm_depth:.38,fm_ratio:.73,pulse_width:.5,noise:.008,osc2_shape:.1,
        osc2_interval:.5,osc2_mix:.12,osc2_width:.5,filter_env:.08,filter_decay:.3,velocity:.92,spread:.38,
        table_mix:.18,table_x:.72,table_y:.54,orbit_depth:.12,orbit_rate:.14,orbit_shape:.2,orbit_sync:0,
        spectral_mix:.36,spectral_x:.5,spectral_y:.72,spectral_motion:.12,spectral_rate:.1},[
        ['Aluminum Bar',{fm_depth:.3,fm_ratio:.5,spectral_mix:.28,decay:.66}],
        ['Rotating Spectrum',{orbit_depth:.48,orbit_rate:.28,spectral_motion:.46,spectral_rate:.22}],
        ['Piezo Edge',{attack:.001,cutoff:.96,resonance:.16,noise:.025,spectral_mix:.2}],
        ['Magnetic Pickup',{cutoff:.64,resonance:.08,drive:.03,spectral_mix:.28,spread:.34}],
        ['Split Rail Balance',{osc2_mix:.28,osc2_interval:.25,spread:.68,table_x:.32}],
        ['Resonator Bloom',{fm_ratio:.86,fm_depth:.54,decay:.76,release:.54,spectral_mix:.54}],
        ['Damped Bar',{decay:.24,release:.1,cutoff:.68,fm_depth:.22,spectral_mix:.2}],
        ['Wide Vibe Voice',{spread:.96,vibrato:.12,orbit_depth:.24,orbit_rate:.18,spectral_motion:.3}]
      ]],
    ['SYNTH WINDS',
      {waveform:1,level:.6,attack:.12,decay:.46,sustain:.66,release:.34,cutoff:.64,resonance:.2,vibrato:.08,
        fifth:0,sub:.04,drive:.08,fm_depth:.16,fm_ratio:.42,pulse_width:.5,noise:.02,osc2_shape:.3,
        osc2_interval:.5,osc2_mix:.18,osc2_width:.5,filter_env:.3,filter_decay:.42,velocity:.86,spread:.3,
        table_mix:.12,table_x:.42,table_y:.63,orbit_depth:.08,orbit_rate:.15,orbit_shape:.2,orbit_sync:0,
        spectral_mix:.36,spectral_x:.4,spectral_y:.62,spectral_motion:.16,spectral_rate:.12},[
        ['Breath Reed',{noise:.055,attack:.18,filter_env:.46,filter_decay:.52}],
        ['Overtone Column',{waveform:0,fm_depth:.5,fm_ratio:.66,spectral_mix:.55,cutoff:.75}],
        ['Diode Reed',{waveform:2,cutoff:.48,resonance:.38,filter_env:.58,drive:.16}],
        ['Valve Lead',{waveform:2,attack:.07,sustain:.74,vibrato:.16,filter_env:.28,spread:.36}],
        ['Air Pulse',{waveform:3,pulse_width:.32,noise:.07,attack:.08,cutoff:.72,spectral_mix:.28}],
        ['Flute Harmonic',{waveform:0,attack:.2,decay:.62,sustain:.58,release:.52,fm_depth:.2,fm_ratio:.5}],
        ['Formant Horn',{waveform:1,resonance:.36,filter_env:.5,filter_decay:.68,spectral_mix:.62,spectral_y:.78}],
        ['Waveguide Reed Study',{waveform:0,fm_depth:.32,fm_ratio:.82,decay:.52,sustain:.5,table_mix:.3,table_x:.76}]
      ]],
    ['PERCUSSION VOICES',
      {waveform:0,level:.58,attack:.001,decay:.24,sustain:.015,release:.08,cutoff:.82,resonance:.14,vibrato:0,
        fifth:0,sub:.1,drive:.1,fm_depth:.2,fm_ratio:.5,pulse_width:.5,noise:.025,osc2_shape:.1,
        osc2_interval:.5,osc2_mix:.12,osc2_width:.5,filter_env:.4,filter_decay:.2,velocity:.94,spread:.34,
        table_mix:.1,table_x:.5,table_y:.5,orbit_depth:0,orbit_rate:.08,orbit_shape:0,orbit_sync:0,
        spectral_mix:.18,spectral_x:.5,spectral_y:.5,spectral_motion:.06,spectral_rate:.08},[
        ['Bridged Resonance',{decay:.32,resonance:.24,sub:.18,fm_depth:.08,noise:.008}],
        ['Falling Impact',{decay:.28,filter_env:.72,filter_decay:.1,sub:.32,drive:.16}],
        ['Click and Body',{attack:.001,decay:.2,fm_depth:.25,fm_ratio:.35,noise:.035,cutoff:.9}],
        ['Dry Shell',{waveform:2,attack:.002,decay:.18,sustain:.01,cutoff:.56,resonance:.34,noise:.018}],
        ['Twin Tone Metal',{waveform:3,decay:.3,fm_depth:.58,fm_ratio:.82,osc2_mix:.3,noise:.012}],
        ['Short Circuit Hat',{waveform:3,decay:.07,release:.025,cutoff:.96,fm_depth:.72,fm_ratio:.93,noise:.04}],
        ['Open Circuit Hat',{waveform:3,decay:.36,release:.12,cutoff:.88,fm_depth:.62,fm_ratio:.86,noise:.055}],
        ['Syncussion Sweep',{waveform:2,decay:.42,sub:.2,filter_env:.78,filter_decay:.12,fm_depth:.38,noise:.01}]
      ]],
    ['PLUCKED & TAPE KEYS',
      {waveform:2,level:.59,attack:.003,decay:.42,sustain:.13,release:.28,cutoff:.72,resonance:.18,vibrato:.035,
        fifth:0,sub:.04,drive:.09,fm_depth:.22,fm_ratio:.5,pulse_width:.5,noise:.009,osc2_shape:.1,
        osc2_interval:.5,osc2_mix:.17,osc2_width:.5,filter_env:.2,filter_decay:.38,velocity:.86,spread:.4,
        table_mix:.12,table_x:.5,table_y:.5,orbit_depth:.06,orbit_rate:.1,orbit_shape:.12,orbit_sync:0,
        spectral_mix:.2,spectral_x:.5,spectral_y:.5,spectral_motion:.08,spectral_rate:.08},[
        ['Karplus Wire',{waveform:0,fm_depth:.16,fm_ratio:.72,decay:.6,cutoff:.86,spectral_mix:.32}],
        ['Nylon Pluck',{waveform:0,attack:.002,decay:.34,cutoff:.64,fm_depth:.12,drive:.04}],
        ['Steel String',{waveform:2,decay:.5,cutoff:.88,fm_depth:.35,fm_ratio:.67,drive:.14}],
        ['Muted Pluck',{waveform:2,decay:.18,release:.12,cutoff:.42,noise:.003}],
        ['Tape Choir Layer',{waveform:1,attack:.24,decay:.68,sustain:.72,release:.72,spread:.84,vibrato:.12,table_mix:.24}],
        ['Tape Brass Layer',{waveform:2,attack:.12,decay:.48,sustain:.58,release:.44,spread:.78,drive:.12,orbit_depth:.12}],
        ['Tape Flute Layer',{waveform:0,attack:.16,decay:.6,sustain:.64,release:.62,spread:.8,spectral_mix:.44,vibrato:.08}],
        ['Tape String Layer',{waveform:1,attack:.28,decay:.66,sustain:.76,release:.78,spread:.9,table_mix:.18,spectral_mix:.4}]
      ]],
    ['KORG DESIGN ARCHIVE',
      {waveform:2,level:.59,attack:.025,decay:.44,sustain:.56,release:.24,cutoff:.66,resonance:.24,vibrato:.04,
        fifth:0,sub:.12,drive:.14,fm_depth:.12,fm_ratio:.4,pulse_width:.5,noise:.014,osc2_shape:.67,
        osc2_interval:.5,osc2_mix:.26,osc2_width:.5,filter_env:.34,filter_decay:.36,velocity:.82,spread:.46,
        table_mix:.16,table_x:.5,table_y:.5,orbit_depth:.08,orbit_rate:.12,orbit_shape:.2,orbit_sync:0,
        spectral_mix:.22,spectral_x:.5,spectral_y:.5,spectral_motion:.1,spectral_rate:.08},[
        ['Traveler Dual Filter',{cutoff:.55,resonance:.38,filter_env:.52,filter_decay:.48}],
        ['Poly Chorus Memory',{waveform:1,attack:.08,sustain:.72,spread:.88,vibrato:.12,osc2_mix:.34}],
        ['Vector Crossfade A',{waveform:3,table_mix:.65,table_x:.2,table_y:.28,orbit_depth:.38,spread:.7}],
        ['Vector Crossfade B',{waveform:0,table_mix:.68,table_x:.78,table_y:.72,orbit_depth:.52,orbit_rate:.26}],
        ['Wave Sequence Rail',{waveform:3,table_mix:.82,table_x:.36,table_y:.64,orbit_depth:.62,orbit_rate:.22}],
        ['Plucked Model Study',{waveform:0,fm_depth:.28,fm_ratio:.78,decay:.58,table_mix:.2,spectral_mix:.32}],
        ['Multi Engine Split',{waveform:1,osc2_shape:1,osc2_interval:.5,osc2_mix:.42,table_mix:.34,spectral_mix:.28,spread:.8}],
        ['Traveler Resonant Sweep',{waveform:2,cutoff:.42,resonance:.48,filter_env:.7,filter_decay:.62,drive:.22}],
        ['Stored Wave Memory',{waveform:3,table_mix:.72,table_x:.68,table_y:.42,spectral_mix:.44,spectral_motion:.3}],
        ['Compact Vocoder Carrier',{waveform:2,attack:.01,sustain:.7,cutoff:.58,noise:.06,spectral_mix:.3}],
        ['Analog Revival Mono',{waveform:2,cutoff:.48,resonance:.34,drive:.24,sub:.18,filter_env:.55}],
        ['Digital Workstation Bed',{waveform:1,attack:.28,decay:.68,sustain:.74,release:.72,spread:.86,table_mix:.42,spectral_mix:.44}]
      ]],
    ['YAMAHA DESIGN ARCHIVE',
      {waveform:1,level:.59,attack:.08,decay:.48,sustain:.62,release:.42,cutoff:.69,resonance:.14,vibrato:.05,
        fifth:0,sub:.05,drive:.08,fm_depth:.3,fm_ratio:.5,pulse_width:.5,noise:.01,osc2_shape:.3,
        osc2_interval:.5,osc2_mix:.2,osc2_width:.5,filter_env:.18,filter_decay:.38,velocity:.84,spread:.62,
        table_mix:.24,table_x:.5,table_y:.5,orbit_depth:.12,orbit_rate:.1,orbit_shape:.12,orbit_sync:0,
        spectral_mix:.34,spectral_x:.5,spectral_y:.6,spectral_motion:.12,spectral_rate:.1},[
        ['Pressure Poly Layer',{waveform:2,attack:.12,sustain:.72,release:.54,spread:.86,velocity:.94}],
        ['Tine FM Glass',{waveform:0,attack:.003,decay:.52,sustain:.1,fm_depth:.72,fm_ratio:.62,cutoff:.9}],
        ['FM Bass Column',{waveform:0,attack:.002,decay:.32,sustain:.58,sub:.26,fm_depth:.6,fm_ratio:.42}],
        ['Cross Mod Reed',{waveform:2,fm_depth:.48,fm_ratio:.7,osc2_mix:.38,drive:.14,spectral_mix:.28}],
        ['Physical Air Column',{waveform:0,attack:.15,sustain:.62,noise:.04,filter_env:.42,spectral_mix:.38}],
        ['Analog Model Lead',{waveform:2,cutoff:.46,resonance:.32,filter_env:.52,drive:.18,sub:.12}],
        ['Wave Memory Stack',{waveform:3,table_mix:.78,table_x:.42,table_y:.72,spectral_mix:.42,spread:.72}],
        ['Scene Morph Pad',{waveform:1,attack:.38,decay:.72,sustain:.78,release:.82,table_mix:.6,orbit_depth:.44,spread:.88}],
        ['Stereo Reed Organ',{waveform:1,attack:.005,sustain:.9,release:.12,spread:.9,spectral_mix:.48,osc2_mix:.32}],
        ['Vector Stage Keys',{waveform:3,attack:.02,decay:.52,sustain:.45,release:.38,table_mix:.56,orbit_depth:.28,spread:.68}],
        ['Hybrid Motion Brass',{waveform:2,attack:.09,sustain:.68,release:.35,drive:.12,table_mix:.3,spectral_motion:.32}],
        ['Air and Spectrum Choir',{waveform:1,attack:.44,decay:.72,sustain:.78,release:.8,noise:.018,spectral_mix:.62,spread:.9}]
      ]]
  ];
  for(const [family,base,entries] of soundStudies)entries.forEach(([name,overrides],i)=>{
    const data={...base,...overrides};
    data.table_x=data.table_x??((i%4)/3);data.table_y=data.table_y??(Math.floor(i/4)/2);
    data.spectral_x=data.spectral_x??((i%4)/3);data.spectral_y=data.spectral_y??(.35+(i%3)*.15);
    data.orbit_shape=data.orbit_shape??((i%4)/3);data.orbit_sync=data.orbit_sync??0;
    data.spectral_motion=data.spectral_motion??.08;data.spectral_rate=data.spectral_rate??.08;
    data._profile=[data.spectral_mix,data.spectral_x,data.spectral_y,data.spectral_motion,data.spectral_rate,
      data.orbit_depth,data.orbit_rate,5,Math.round(data.orbit_shape*3),0];
    voices.push([family+' / '+name,data]);
  });

  const voiceKeys=['waveform','level','attack','decay','sustain','release','cutoff','resonance','vibrato','fifth','sub','drive','fm_depth','fm_ratio','pulse_width','noise','osc2_shape','osc2_interval','osc2_mix','osc2_width','filter_env','filter_decay','velocity','spread','table_mix','table_x','table_y','orbit_depth','orbit_rate','orbit_shape','orbit_sync','spectral_mix','spectral_x','spectral_y','spectral_motion','spectral_rate'];
  voices.forEach(([,voice])=>{if(!Number.isFinite(voice.orbit_sync))voice.orbit_sync=0;});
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
