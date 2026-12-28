/* Original Studio Vault profiles. Every control maps to Oracle DSP that is
   already available; skins are static CSS and add no audio/video processing. */
(() => {
  'use strict';
  const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
  const synthDefaults={waveform:0,level:.68,attack:.02,decay:.32,sustain:.58,release:.25,cutoff:.68,resonance:.12,
    vibrato:.04,fifth:0,sub:.08,drive:.12,fm_depth:.08,fm_ratio:.34,pulse_width:.5,noise:0,
    osc2_shape:.333,osc2_interval:.25,osc2_mix:.18,osc2_width:.5,filter_env:.18,filter_decay:.34,
    velocity:.82,spread:.45,table_mix:.12,table_x:.35,table_y:.5,orbit_depth:.08,orbit_rate:.22,orbit_shape:0,orbit_sync:0,
    spectral_mix:.04,spectral_x:.5,spectral_y:.5,spectral_motion:.08,spectral_rate:.2};
  const synthPages=[
    ['OSCILLATORS / SOURCE',['waveform','osc2_shape','osc2_interval','osc2_mix','osc2_width','sub','fm_depth','fm_ratio']],
    ['FILTER / AMPLIFIER',['cutoff','resonance','filter_env','filter_decay','attack','decay','sustain','release']],
    ['SPECTRUM / MOTION',['table_mix','table_x','table_y','orbit_depth','orbit_rate','orbit_shape','spectral_mix','spectral_motion']],
    ['PERFORMANCE / OUTPUT',['level','velocity','spread','drive','noise','fifth','vibrato','spectral_rate']]
  ];
  const synth=(id,name,family,skin,description,params)=>({id,name,family,kind:'synth',skin,description,
    signal:'Oracle oscillator → filter → voice envelope → stereo/output',params:{...synthDefaults,...params},pages:synthPages});
  const devices=[
    synth('selenite-poly','Selenite Poly','Polyphonic analog-inspired','console','Two oscillator layers, a driven ladder filter and a wide, slow envelope. Added spectral motion gives the vintage voice a living second plane.',
      {waveform:2,osc2_shape:.66,osc2_interval:.5,osc2_mix:.35,attack:.12,decay:.52,sustain:.7,release:.58,cutoff:.54,resonance:.18,filter_env:.32,drive:.23,sub:.14,spread:.78,table_mix:.18,orbit_depth:.16}),
    synth('mercury-tines','Mercury Tines','Electromechanical keys','ceramic','A struck-key starting point built from short FM transients and a restrained bright filter. Key tracking and spectral scan are added beyond the original instrument grammar.',
      {waveform:0,attack:.003,decay:.48,sustain:.12,release:.28,cutoff:.88,resonance:.11,fm_depth:.68,fm_ratio:.57,drive:.08,table_mix:.1,table_x:.68,spectral_mix:.28,spectral_x:.62,spread:.3}),
    synth('northstar-register','Northstar Register','Transistor organ / additive','walnut','Stable organ-like partials with fast key response, a restrained sub foundation and drawbar-style spectral controls. The timbre is synthesized; it does not use organ samples.',
      {waveform:1,attack:.006,decay:.28,sustain:.88,release:.12,cutoff:.72,resonance:.08,sub:.18,osc2_mix:.38,fifth:.24,table_mix:.3,table_x:.7,spectral_mix:.34,spectral_y:.75,spread:.55}),
    synth('vector-loom','Vector Loom','Digital vector / wavetable','glass','Two moving oscillator colors blend with a scan position and orbital rate. The XY controls are designed for the extra modulation range available in Oracle.',
      {waveform:3,osc2_shape:.0,osc2_interval:.5,osc2_mix:.52,attack:.08,decay:.44,sustain:.6,release:.42,cutoff:.64,resonance:.2,table_mix:.85,table_x:.18,table_y:.72,orbit_depth:.72,orbit_rate:.38,orbit_shape:.66,spectral_mix:.32,spectral_motion:.58,spread:.66}),
    synth('radio-arc','Radio Arc','Shortwave / signal voice','modular','A narrow pulse carrier, modest noise and moving spectral emphasis suggest a tuned receiver. Added controls let the carrier sweep in time with the performance.',
      {waveform:2,pulse_width:.28,noise:.08,attack:.02,decay:.4,sustain:.46,release:.2,cutoff:.48,resonance:.38,fm_depth:.22,fm_ratio:.22,table_mix:.24,spectral_mix:.34,spectral_x:.4,spectral_motion:.7,orbit_rate:.58}),
    synth('patchfield-arc','Patchfield Arc','Semi-modular mono','patch','A compact subtractive voice with oscillator cross-color, envelope-to-filter and two modulation-ready axes. Its graphic uses a patch-field layout; cables are still edited in Patch Bay.',
      {waveform:2,osc2_shape:1,osc2_interval:.25,osc2_mix:.31,attack:.01,decay:.38,sustain:.55,release:.2,cutoff:.42,resonance:.32,filter_env:.62,filter_decay:.44,drive:.29,fm_depth:.28,table_mix:.14,orbit_depth:.28,orbit_rate:.46}),
    synth('phase-archive','Phase Archive','Early digital / ratio FM','rack','A bright ratio-based voice with focused decay, mild drive and spectral scan. The archive adds continuous motion while keeping the source dry and playable.',
      {waveform:0,attack:.004,decay:.56,sustain:.08,release:.34,cutoff:.9,fm_depth:.79,fm_ratio:.72,drive:.12,osc2_interval:.75,osc2_mix:.32,table_mix:.22,table_x:.38,spectral_mix:.25,spectral_motion:.38,spread:.42}),
    synth('bismuth-halo','Bismuth Halo','Spectral ensemble','glass','A soft polyphonic bed combining a low-level oscillator with drawn partials and slow scan movement. Added orbit and stereo spread make it useful as a performance layer.',
      {waveform:1,attack:.42,decay:.7,sustain:.78,release:.82,cutoff:.57,resonance:.08,osc2_mix:.32,table_mix:.48,table_x:.62,table_y:.72,orbit_depth:.52,orbit_rate:.21,spectral_mix:.78,spectral_x:.5,spectral_y:.4,spectral_motion:.62,spectral_rate:.25,spread:.82}),
    synth('tape-era-poly','Afterimage Poly','Tape-era ensemble character','walnut','A stable dual-oscillator patch with slow pitch movement and rounded filtering. It evokes worn ensemble keyboards without pretending to replay magnetic tape.',
      {waveform:1,osc2_shape:.33,osc2_interval:.5,osc2_mix:.38,attack:.18,decay:.52,sustain:.68,release:.58,cutoff:.62,resonance:.12,vibrato:.16,fifth:.18,drive:.14,table_mix:.18,orbit_depth:.12,orbit_rate:.1,spread:.72}),
    synth('glass-pipe','Glass Pipe Choir','Pipe / formant-like voice','ceramic','A reed-like oscillator and resonant filter form a playable pipe/choir palette. Formant movement is an added spectral control, not a sampled vocal tract.',
      {waveform:1,osc2_shape:.66,osc2_interval:.25,osc2_mix:.42,attack:.12,decay:.58,sustain:.68,release:.56,cutoff:.56,resonance:.34,filter_env:.54,filter_decay:.62,table_mix:.32,spectral_mix:.58,spectral_x:.36,spectral_y:.72,spectral_motion:.34,spread:.62}),
    synth('moonlight-mono','Moonlight Mono','Vintage mono / ladder','console','A playable single-voice lead recipe with a low ladder cutoff, filter envelope and restrained sub. Add aftertouch, MIDI or the patch bay for modern movement.',
      {waveform:2,osc2_shape:.33,osc2_interval:.25,osc2_mix:.15,attack:.008,decay:.34,sustain:.62,release:.18,cutoff:.4,resonance:.28,filter_env:.52,filter_decay:.38,sub:.24,drive:.24,spread:.3}),
    synth('phase-organ','Phase Organ','Digital organ / additive','rack','A bright fixed-register base with controlled upper partials, short release and no sample playback. Layer a second instance or use the morph pad to change registration.',
      {waveform:0,osc2_shape:1,osc2_interval:.5,osc2_mix:.48,attack:.004,decay:.25,sustain:.92,release:.08,cutoff:.78,resonance:.06,table_mix:.35,table_x:.78,spectral_mix:.55,spectral_y:.78,spectral_motion:.12,spread:.64})
  ];

  const insertTypes={off:0,drive:1,lowpass:2,crush:3,delay:4,multihead:5,chorus:6,ring:7,filterLow:8,filterHigh:9,filterBand:10,filterNotch:11,
    slice:12,reverse:13,spin:14,tapeDrift:15,comb:16,duck:17,phase:18,grain:19,soft:20,warm:21,edge:22,
    openWater:23,steelHull:24,glassTank:25,intakePipe:26,cavernPool:27,beatRepeat:28};
  const cfg=(type,mix=.55,amount=.35,tone=.55,rate=.25,feedback=.22)=>[type,mix,amount,tone,rate,feedback];
  const insertNames=['OFF','DRIVE','LOW PASS','BIT CRUSH','DELAY','MULTIHEAD DELAY','CHORUS','RING MOD','FILTER / LOW PASS','FILTER / HIGH PASS','FILTER / BAND PASS','FILTER / NOTCH','ORACLE / SLICE GRID','ORACLE / REVERSE TAPE','ORACLE / SPIN DOWN','ORACLE / TAPE DRIFT','ORACLE / METAL COMB','ORACLE / PULSE DUCK','ORACLE / PHASE SWEEP','ORACLE / GRAIN CLOUD','STRIP / SOFT CLIP','STRIP / WARM DRIVE','STRIP / EDGE DRIVE','ABYSSAL PRESSURE / OPEN WATER','ABYSSAL PRESSURE / STEEL HULL','ABYSSAL PRESSURE / GLASS TANK','ABYSSAL PRESSURE / INTAKE PIPE','ABYSSAL PRESSURE / CAVERN POOL','ORACLE / BEAT REPEAT'];
  const insertFields={
    default:['MIX','AMOUNT / RESONANCE','TONE / CUTOFF','RATE / DRIVE','FEEDBACK'],
    1:['WET','INPUT DRIVE','TONE','PREAMP RESPONSE','OUTPUT FEEDBACK'],
    2:['WET','RESONANCE','CUTOFF','DRIVE','FEEDBACK'],
    5:['WET','HEAD CHARACTER','HEAD SPACING','TIME','REGENERATION'],
    6:['WET','MOD DEPTH','TONE','RATE','REGENERATION'],
    16:['WET','COMB DEPTH','TUNING','DENSITY','REGENERATION'],
    17:['WET','DUCK DEPTH','RELEASE','SENSITIVITY','ENVELOPE'],
    18:['WET','SWEEP DEPTH','PHASE COLOR','RATE','REGENERATION'],
    19:['WET','CLOUD DENSITY','GRAIN TONE','GRAIN RATE','REGENERATION'],
    20:['WET','INPUT COLOR','TONE TILT','COMP THRESHOLD','COMP RATIO'],
    21:['WET','INPUT COLOR','TONE TILT','COMP THRESHOLD','COMP RATIO'],
    22:['WET','INPUT COLOR','TONE TILT','COMP THRESHOLD','COMP RATIO'],
    23:['WET','WATER DEPTH','PRESSURE / EQ','BUBBLE RATE','BUOYANCY'],
    24:['WET','WATER DEPTH','PRESSURE / EQ','BUBBLE RATE','BUOYANCY'],
    25:['WET','WATER DEPTH','PRESSURE / EQ','BUBBLE RATE','BUOYANCY'],
    26:['WET','WATER DEPTH','PRESSURE / EQ','BUBBLE RATE','BUOYANCY'],
    27:['WET','WATER DEPTH','PRESSURE / EQ','BUBBLE RATE','BUOYANCY'],
    28:['WET','GRID','INTERVAL','CHANCE','GATE']
  };
  const unit=(id,name,family,skin,description,config)=>({id,name,family,kind:'insert',skin,description,signal:'Selected track → four serial insert slots → master',chain:[config]});
  devices.push(
    unit('flicker-drive','Flicker Drive','Preamp / soft clip','pedal','A compact input stage with a soft ceiling and level-aware tone. The extra feedback control acts as a second performance expression.',cfg(insertTypes.drive,.68,.24,.58,.28,.08)),
    unit('copper-strip','Copper Strip','Channel strip / warm curve','console','An original warm drive curve with broad tilt and linked compression. It is a low-cost strip color, not a component-level vintage console model.',cfg(insertTypes.warm,.8,.28,.58,.53,.4)),
    unit('blue-console','Blue Console','Channel strip / soft clip','console','A discrete-console visual grammar around the implemented soft-clip strip. Use the actual master EQ and compressor for full mix shaping.',cfg(insertTypes.soft,.72,.22,.55,.55,.32)),
    unit('edge-channel','Edge Channel','Channel strip / bright edge','console','A forward channel-strip curve with the implemented edge-drive response and linked compression.',cfg(insertTypes.edge,.68,.38,.64,.5,.48)),
    unit('twin-head-orbit','Twin Head Orbit','Multihead delay','rack','Three offset delay taps with feedback and tone control. Add an external return for more space; the insert itself stays a compact delay.',cfg(insertTypes.multihead,.52,.34,.48,.26,.38)),
    unit('glass-bbd','Glass Clock','Modulated short delay','pedal','A short, modulated delay for chorus-like width and pitch drift. The panel adds a tempo-aware macro workflow; it is not a circuit-identical BBD.',cfg(insertTypes.chorus,.58,.34,.62,.4,.28)),
    unit('magnetic-weather','Magnetic Weather','Tape-motion color','rack','A moving delay-time color with rate, tone and regeneration. Designed for gentle drift first; raise amount for unstable pitch movement.',cfg(insertTypes.tapeDrift,.42,.18,.58,.28,.24)),
    unit('alloy-choir','Alloy Choir','Metal comb / resonator','rack','A resonant comb field that turns sustained material into a pitched metallic layer. Keep the mix low when the source carries bass.',cfg(insertTypes.comb,.34,.28,.42,.22,.18)),
    unit('reverse-meteor','Reverse Meteor','Reverse buffer','pedal','A short reverse window with a controllable fade. Use it as an insert accent or capture its tail on a return.',cfg(insertTypes.reverse,.48,.22,.48,.34,.16)),
    unit('spin-relic','Spin Relic','Pitch dive / buffer','pedal','A decelerating buffer gesture inspired by turntable and tape-stop performance. Short rates make a quick throw; longer rates create a fall.',cfg(insertTypes.spin,.46,.38,.52,.18,.22)),
    unit('slice-constellation','Slice Constellation','Buffer / rhythmic slices','modular','A clockable slice reorder path with tone and feedback macros. The extra control is a lockable sequence grid, not a sample file.',cfg(insertTypes.slice,.42,.32,.5,.25,.2)),
    unit('pulse-lantern','Pulse Lantern','Envelope / duck','rack','A signal-following gain stage with adjustable release and sensitivity. This processor can make room for kick transients without adding a second compressor.',cfg(insertTypes.duck,.62,.38,.52,.32,.08)),
    unit('phase-well','Phase Well','All-pass / phase motion','modular','A swept all-pass effect with a stable dry path. Patch an LFO or envelope to its rate or depth for external motion.',cfg(insertTypes.phase,.38,.44,.54,.2,.14)),
    unit('grain-archive','Grain Archive','Buffer / overlapping taps','rack','Overlapping delay taps make a compact grain-like cloud from the live signal. It is a buffer effect, not a sample-based granular instrument.',cfg(insertTypes.grain,.34,.28,.6,.22,.22)),
    unit('amber-filter','Amber Filter','Resonant low-pass / drive','pedal','A state-variable low-pass with a nonlinear input stage. Use the dedicated master filter for the global pre-return stage.',cfg(insertTypes.filterLow,.66,.16,.62,.18,.12)),
    unit('signal-notch','Signal Notch','Notch / interference','modular','A narrow moving cut for radio and phasey textures. Rate can be sequenced through parameter locks.',cfg(insertTypes.filterNotch,.72,.24,.48,.28,.08))
    ,unit('abyssal-pressure','Abyssal Pressure','Underwater / depth and vessel','rack','Depth-dependent damping, container resonance, buoyancy motion and a restrained synthesized bubble layer. Choose Open Water, Steel Hull, Glass Tank, Intake Pipe or Cavern Pool in the insert type menu. This is an original low-cost filter and short-reflection design, not a convolution of a real underwater recording.',cfg(insertTypes.openWater,.58,.62,.45,.28,.36))
  );
  const rig=(id,name,family,skin,description,chain)=>({id,name,family,kind:'rig',skin,description,signal:chain.map(c=>insertNames[c[0]]).join(' → '),chain});
  devices.push(
    rig('saguaro-combo','Saguaro Combo','Amp / small combo color','amp','Two light stages: a soft-clip input and a speaker-style low-pass roll-off. The cabinet color is a filter approximation, not an impulse response.',[cfg(insertTypes.soft,.72,.2,.52,.5,.3),cfg(insertTypes.filterLow,.42,.12,.76,.08,.05)]),
    rig('solar-chime','Solar Chime','Amp / bright combo color','amp','A drive stage into a resonant band filter, followed by an edge strip when the input needs more bite. Use only the first two stages for lower CPU.',[cfg(insertTypes.drive,.52,.25,.68,.26,.12),cfg(insertTypes.filterBand,.36,.18,.74,.14,.08),cfg(insertTypes.edge,.3,.16,.62,.52,.28)]),
    rig('low-orbit-stack','Low Orbit Stack','Amp / bass stack color','amp','A warm strip into a controlled low-pass stage keeps the sub clean while adding upper harmonics. No convolution cabinet is running.',[cfg(insertTypes.warm,.7,.2,.42,.48,.36),cfg(insertTypes.filterLow,.38,.1,.52,.06,.02)]),
    rig('cinder-fuzz','Cinder Fuzz','Amp / saturated lead color','amp','A clipped preamp into a second asymmetric edge curve makes a compact high-gain voice. Reduce drive before adding another stage.',[cfg(insertTypes.drive,.62,.46,.48,.36,.18),cfg(insertTypes.edge,.42,.38,.58,.42,.4)]),
    rig('cassette-arc','Cassette Arc','Amp / worn modulation color','amp','Warm input color, modest tape drift and a final low-pass soften a synth or guitar input. The chain uses no tape recording model or stored impulse.',[cfg(insertTypes.warm,.46,.18,.42,.46,.28),cfg(insertTypes.tapeDrift,.2,.16,.52,.16,.12),cfg(insertTypes.filterLow,.32,.08,.68,.04,.04)]),
    rig('king-current','King Current','Sound-system / dub channel','amp','A console-color stage feeds a multihead delay and a low-pass tone stage. The extra per-step locks are the performance extension.',[cfg(insertTypes.warm,.62,.18,.42,.58,.36),cfg(insertTypes.multihead,.36,.26,.48,.18,.42),cfg(insertTypes.filterLow,.28,.12,.5,.08,.12)]),
    rig('slant-room','Slant Room Strip','Console / input, tone, dynamics','console','An intentionally compact strip profile: input color, broad tone, then linked dynamics. Its interface reads as a console channel, while its three stages remain original DSP curves.',[cfg(insertTypes.soft,.62,.22,.5,.58,.35),cfg(insertTypes.filterLow,.26,.06,.72,.1,.02),cfg(insertTypes.warm,.46,.18,.55,.48,.42)]),
    rig('black-glass-bus','Black Glass Bus','Console / glue and movement','console','A warm input, phase motion and a restrained bus strip give a send or synth bus a moving center. Bypass slots to control CPU and density.',[cfg(insertTypes.warm,.38,.18,.55,.5,.5),cfg(insertTypes.phase,.18,.2,.6,.12,.08),cfg(insertTypes.edge,.34,.12,.56,.55,.35)])
  );

  // Compact combinations built from existing insert DSP. These profiles extend
  // the library's historical studio vocabulary without claiming component-level
  // models of the named equipment that inspired the routing and panel grammar.
  devices.push(
    rig('two-head-transit','Two Head Transit','FX / multihead tape-motion','rack','Two offset echo taps feed a restrained time-drift stage. The profile uses Oracle multihead delay and tape-motion DSP; it does not model a specific tape machine.',[cfg(insertTypes.multihead,.42,.3,.48,.22,.3),cfg(insertTypes.tapeDrift,.22,.14,.56,.18,.16)]),
    rig('short-clock-doubler','Short Clock Doubler','FX / BBD-style modulation','pedal','A short modulated delay feeds a separate phase sweep for playable width and movement. It is an original compact modulation chain, not a circuit-identical BBD.',[cfg(insertTypes.chorus,.36,.28,.58,.32,.12),cfg(insertTypes.phase,.22,.2,.52,.16,.1)]),
    rig('broadcast-color','Broadcast Color','FX / preamp and leveling','console','Warm input color followed by soft clipping offers a compact broadcast-style gain path. Use the master meters and limiter for capture headroom.',[cfg(insertTypes.warm,.52,.18,.5,.36,.22),cfg(insertTypes.soft,.4,.15,.54,.42,.2)]),
    rig('program-tilt-pair','Program Tilt Pair','FX / broad tone shaping','rack','A high-pass stage and low-pass stage make a lightweight band-limited program path. This is a filter pair, not a passive inductor EQ model.',[cfg(insertTypes.filterHigh,.44,.08,.18,.08,.02),cfg(insertTypes.filterLow,.48,.12,.82,.08,.02)]),
    rig('harmonic-edge-drive','Harmonic Edge Drive','FX / saturation and presence','pedal','A soft input stage leads into the brighter edge-drive curve. Keep the first stage modest when stacking this with the master compressor.',[cfg(insertTypes.soft,.42,.16,.5,.34,.18),cfg(insertTypes.edge,.3,.24,.64,.38,.12)]),
    rig('resonant-plate-shadow','Resonant Plate Shadow','FX / metallic echo','glass','A short multihead echo excites a tuned comb stage for a bright, ringing tail. This is a low-cost synthetic resonator chain, not a physical plate reverb.',[cfg(insertTypes.multihead,.28,.22,.54,.2,.18),cfg(insertTypes.comb,.3,.2,.62,.18,.12)]),
    rig('split-phase-bus','Split Phase Bus','FX / stereo phase and tone','modular','A phase sweep, short chorus and final low-pass tone stage produce a broad but controlled stereo field.',[cfg(insertTypes.phase,.26,.3,.58,.18,.08),cfg(insertTypes.chorus,.24,.2,.64,.14,.08),cfg(insertTypes.filterLow,.28,.08,.72,.06,.02)]),
    rig('transformer-grain','Transformer Grain','FX / driven color and buffer','rack','A gentle warm stage feeds a restrained grain-cloud buffer. Its controls stay in the existing five-page insert workflow and do not allocate a sample buffer.',[cfg(insertTypes.warm,.36,.2,.44,.32,.14),cfg(insertTypes.grain,.24,.16,.56,.18,.12)])
  );

  const kitProfiles=[
    ['EARLY DIGITAL RHYTHMS / Tight','Early digital drum computer','rack','Dry, short transient profiles for a direct, compact starting kit.'],
    ['LO-FI SYNTH RACK / Tight','Synthetic rhythm machine','walnut','A driven compact profile with defined kick and snare bodies.'],
    ['HYBRID STAGE / Tight','Hybrid digital percussion','console','A denser circuit profile suited to a wider performance mix.'],
    ['MODAL OBJECTS / Tight','Physical and modal percussion','ceramic','Six resonator models combine struck bars, skins and hollow bodies.'],
    ['CIRCUIT BENT / Tight','Glitch and circuit percussion','modular','Glitches and retrigger textures sit beside the core drum roles.'],
    ['ROOM OF METAL / Tight','Metallic percussion ensemble','glass','Metallic voices and high-frequency accents for sparse industrial patterns.']
  ];
  for(const [kitName,family,skin,description] of kitProfiles)devices.push({id:'kit-'+kitName.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:kitName,family,kind:'kit',skin,description,kitName,signal:'16 distinct synthesis voices × 5 octave banks / 88 sound slots'});

  const returnProfiles=[
    {id:'return-clock-grain',name:'Orbit Chamber',family:'Return / clock and grain',skin:'rack',description:'Clock division, grain and cross-feedback create a diffuse return. Added width control keeps it useful in stereo.',cfg:[0,.58,.44,.32,.46,.5,.28,.64,.74],color:[.28,.36,.54]},
    {id:'return-reverse-cloud',name:'Reverse Cloud',family:'Return / reversed space',skin:'glass',description:'A reversed return with long scatter and soft tone. Pull send levels down before raising regeneration.',cfg:[1,.54,.5,.36,.68,.62,.7,.42,.82],color:[.62,.38,.4]},
    {id:'return-harmonic-comb',name:'Harmonic Well',family:'Return / tuned color',skin:'ceramic',description:'A tuned resonant return for pitched tails and bright percussion. The return is a shared DSP bus, not a per-track insert.',cfg:[2,.52,.27,.22,.28,.74,.34,.68,.58],color:[.35,.2,.64]},
    {id:'return-stereo-orbit',name:'Stereo Orbit',family:'Return / stereo motion',skin:'modular',description:'A moving wide return with a slow modulation profile. Added per-track sends and MIDI control extend the original return workflow.',cfg:[3,.62,.72,.56,.48,.46,.78,.58,.9],color:[.72,.56,.32]},
    {id:'return-grey',name:'Fade to Grey',family:'Master / performance transition',skin:'pedal',description:'A momentary, automatable master transition into a delayed, softened grey field. Use it on a throw rather than leaving it engaged.',grey:[.42,.58,.34]}
  ];
  returnProfiles.forEach(item=>devices.push({...item,kind:item.grey?'master-effect':'return',signal:item.grey?'Master → delayed color fade':'Track sends → shared stereo return'}));

  const masterProfiles=[
    {id:'master-night-print',name:'Night Print',family:'Master / broad mix curve',skin:'console',description:'A restrained high-pass, low shelf and air lift keep the center clean while preserving low-end weight.',bands:[[4,.13,.5,.32],[2,.27,.53,.32],[3,.78,.535,.24]]},
    {id:'master-console-bloom',name:'Console Bloom',family:'Master / broad bus curve',skin:'console',description:'Wide low support and a subtle upper lift with soft linked bus compression. Use the meter before adding makeup.',bands:[[2,.2,.53,.22],[1,.58,.515,.2],[3,.82,.53,.24]],comp:[1,1,.49,.22,.12,.3,.53,.44,.1,.18]},
    {id:'master-presence-cut',name:'Presence Cut',family:'Master / midrange control',skin:'rack',description:'A narrow upper-mid cut, broad low shelf and gentle high shelf for a less congested performance capture.',bands:[[2,.18,.52,.22],[1,.58,.47,.68],[3,.83,.52,.25]]},
    {id:'master-sub-guard',name:'Sub Guard',family:'Master / low-end cleanup',skin:'console',description:'A low-frequency high-pass and gentle compressor starting point for a clean recorded file. Check the track meters and limiter.',bands:[[4,.16,.5,.45],[2,.28,.52,.28]],comp:[1,1,.44,.18,.1,.34,.52,.42,.32,.16]}
  ];
  masterProfiles.forEach(item=>devices.push({...item,kind:'master-eq',signal:'Master EQ → Glue Compressor → Saturation → Limiter'}));

  devices.push(
    {id:'sample-rack',name:'Sample Rack',family:'Sampler / one-shots and break slices',kind:'sampler',skin:'rack',
      description:'Load a local audio file or record Move audio, detect or edit slice points, then map the result across the 88-pad rack. The sample instrument is separate from the synthesized drum engine.',
      signal:'Audio file or Move input → trim / transient or grid slices → selected track pad rack'},
    {id:'note-tools',name:'Note Tools',family:'MIDI FX / arp, scale and groove',kind:'midi-fx',skin:'modular',
      description:'Open note-processing controls for the selected track. Arpeggiator, scale, velocity, swing and quantization operate on MIDI before the instrument.',
      signal:'Pads / sequencer → MIDI note processing → selected instrument'}
  );

  const params={
    waveform:{label:'Oscillator A',options:['Sine','Saw','Pulse','Triangle']},osc2_shape:{label:'Oscillator B shape'},osc2_interval:{label:'Oscillator B interval'},osc2_mix:{label:'Oscillator B blend'},osc2_width:{label:'Oscillator B width'},sub:{label:'Sub level'},fm_depth:{label:'FM depth'},fm_ratio:{label:'FM ratio'},
    cutoff:{label:'Filter cutoff'},resonance:{label:'Resonance'},filter_env:{label:'Filter envelope'},filter_decay:{label:'Filter decay'},attack:{label:'Attack'},decay:{label:'Decay'},sustain:{label:'Sustain'},release:{label:'Release'},
    table_mix:{label:'Wavetable blend'},table_x:{label:'Table position X'},table_y:{label:'Table position Y'},orbit_depth:{label:'Orbit depth'},orbit_rate:{label:'Orbit rate'},orbit_shape:{label:'Orbit shape'},spectral_mix:{label:'Spectrum blend'},spectral_motion:{label:'Spectrum motion'},
    level:{label:'Voice level'},velocity:{label:'Velocity response'},spread:{label:'Stereo width'},drive:{label:'Drive'},noise:{label:'Noise level'},fifth:{label:'Fifth balance'},vibrato:{label:'Vibrato'},spectral_rate:{label:'Spectrum rate'}
  };
  const categories=['ALL','SYNTH INSTRUMENTS','DRUM KITS','SAMPLER / BREAKS','MIDI FX','AMP / FRONT END','CHANNEL STRIPS','INSERT FX','RETURNS / MASTER'];
  const categoryFor=d=>{
    if(d.kind==='synth')return 'SYNTH INSTRUMENTS';
    if(d.kind==='kit')return 'DRUM KITS';
    if(d.kind==='sampler')return 'SAMPLER / BREAKS';
    if(d.kind==='midi-fx')return 'MIDI FX';
    if(d.kind==='rig')return /\bfx\b|effect|echo|modulation/i.test(d.family)?'INSERT FX':/console|strip|channel|sound-system/i.test(d.family)?'CHANNEL STRIPS':'AMP / FRONT END';
    if(d.kind==='insert')return /channel strip/i.test(d.family)?'CHANNEL STRIPS':'INSERT FX';
    return d.kind==='return'||d.kind==='master-effect'||d.kind==='master-eq'?'RETURNS / MASTER':'INSERT FX';
  };
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};

  function mount(bridge){
    const shell=el('details');shell.className='studio-vault';shell.open=false;
    const summary=el('summary','INSTRUMENT & FX BROWSER');shell.append(summary);
    const intro=el('p','Choose a synth, drum kit, sample instrument, MIDI processor or audio effect. Categories keep instruments, sampler tools and effects separate. Sound profiles are original recipes shaped by broad historical instrument and studio evolution.');intro.className='studio-vault-intro';shell.append(intro);
    const bar=el('div');bar.className='vault-toolbar';
    const search=el('input');search.type='search';search.placeholder='Search instruments, effects, eras…';search.setAttribute('aria-label','Search Studio Vault');
    const cat=el('select');categories.forEach((c,i)=>{const o=el('option',c);o.value=c;if(!i)o.selected=true;cat.append(o);});cat.value='ALL';bar.append(search,cat);shell.append(bar);
    const layout=el('div');layout.className='vault-layout';const cards=el('div');cards.className='vault-cards';const face=el('section');face.className='vault-faceplate';layout.append(cards,face);shell.append(layout);
    let selected=devices[0],activePage=0,selectedStage=0,insertTrack=Number(bridge.values.track_select)||0,insertSlot=0,returnBus=0;
    const infoText=(d)=>`${d.family} · ${d.signal}`;
    function currentInsert(){
      const rows=String(bridge.values.insert_configs||'').split('|').map(s=>s.split(',').map(Number));
      const index=insertTrack*4+insertSlot;return rows[index]?.length===6&&rows[index].every(Number.isFinite)?rows[index]:cfg(0);
    }
    function writeInsert(index,row){bridge.send('insert_'+insertTrack+'_'+index,row.join(','));}
    function selectedConfig(){return selected.kind==='rig'?(selected.chain[selectedStage]||cfg(0)):selected.chain?.[0]||currentInsert();}
    function writeCurrentConfig(row){
      if(selected.kind==='rig'){selected.chain[selectedStage]=row;writeInsert(selectedStage,row);}
      else{selected.chain[0]=row;writeInsert(insertSlot,row);}
    }
    function updateCards(){
      const q=search.value.trim().toLowerCase(),c=cat.value;cards.replaceChildren();
      const visible=devices.filter(d=>(c==='ALL'||categoryFor(d)===c)&&(!q||(d.name+' '+d.family+' '+d.description).toLowerCase().includes(q)));
      for(const d of visible){
        const button=el('button');button.type='button';button.className='vault-card skin-'+d.skin;button.dataset.gearId=d.id;button.classList.toggle('active',selected.id===d.id);
        const kind=el('small',categoryFor(d));const title=el('strong',d.name);const family=el('span',d.family);button.append(kind,title,family);
        button.onclick=()=>{selected=d;activePage=0;selectedStage=0;renderFace();updateCards();};cards.append(button);
      }
      if(!visible.length)cards.append(el('p','No matching profiles.'));
    }
    function load(){
      const d=selected;
      if(d.kind==='synth'){
        bridge.send('track_mode',0);
        const index=Number.isInteger(d.voicePresetIndex)?d.voicePresetIndex:-1;
        if(index>=0)bridge.send('synth_preset',index);
        else for(const [key,value] of Object.entries(d.params))bridge.send(key,value);
        face.querySelector('[data-load-status]').textContent='VOICE LOADED TO TRACK '+((Number(bridge.values.track_select)||0)+1);
      }else if(d.kind==='kit'){
        const p=window.aftertimePresets,at=p?.kits.findIndex(k=>k[0]===d.kitName)??-1;
        if(at<0){face.querySelector('[data-load-status]').textContent='Kit unavailable in this build.';return;}
        bridge.send('track_mode',1);bridge.send('kit_preset',at);
        face.querySelector('[data-load-status]').textContent='KIT LOADED / 88 PADS';
      }else if(d.kind==='sampler'){
        bridge.openPage?.('sampler');
        face.querySelector('[data-load-status]').textContent='SAMPLER OPEN / SELECT A PAD OR AUDIO FILE';
      }else if(d.kind==='midi-fx'){
        bridge.openPage?.('midifx');
        face.querySelector('[data-load-status]').textContent='MIDI FX OPEN / ARP · SCALE · GROOVE';
      }else if(d.kind==='insert'){
        const track=Number(bridge.values.track_select)||0;bridge.send('insert_'+track+'_'+insertSlot,d.chain[0].join(','));
        face.querySelector('[data-load-status]').textContent='LOADED TO TRACK '+(track+1)+' / INSERT '+(insertSlot+1);
      }else if(d.kind==='rig'){
        const track=Number(bridge.values.track_select)||0;
        for(let i=0;i<4;i++)bridge.send('insert_'+track+'_'+i,(d.chain[i]||cfg(0)).join(','));
        face.querySelector('[data-load-status]').textContent='RIG LOADED / '+d.chain.length+' ACTIVE STAGES';
      }else if(d.kind==='return'){
        bridge.send('oracle_return_'+returnBus,d.cfg.join(','));bridge.send('oracle_color_'+returnBus,d.color.join(','));
        face.querySelector('[data-load-status]').textContent='RETURN '+String.fromCharCode(65+returnBus)+' LOADED';
      }else if(d.kind==='master-effect'){
        bridge.send('oracle_grey',d.grey.join(','));face.querySelector('[data-load-status]').textContent='MASTER TRANSITION LOADED';
      }else if(d.kind==='master-eq'){
        bridge.send('mastering_param_32',1);
        for(let band=0;band<8;band++){
          const values=d.bands[band]||[0,.5,.5,.3],offset=band*4;
          bridge.send('mastering_param_'+offset,values[0]/5);
          bridge.send('mastering_param_'+(offset+1),values[1]);
          bridge.send('mastering_param_'+(offset+2),values[2]);
          bridge.send('mastering_param_'+(offset+3),values[3]);
        }
        if(d.comp)for(let i=0;i<d.comp.length;i++)bridge.send('mastering_param_'+(33+i),d.comp[i]);
        face.querySelector('[data-load-status]').textContent='MASTER CURVE LOADED';
      }
      updateControls();
    }
    function field(key,value,onChange){
      const spec=params[key]||{label:key.replaceAll('_',' ')};const label=el('label');label.className='vault-control';
      const name=el('strong',spec.label);label.append(name);
      if(spec.options){
        const input=el('select');spec.options.forEach((x,i)=>{const o=el('option',x);o.value=String(i);input.append(o);});input.value=String(Math.max(0,Math.min(spec.options.length-1,Math.round(Number(value)||0))));
        input.onchange=()=>onChange(Number(input.value));label.append(input);
      }else{
        const row=el('span');row.className='vault-range';const input=el('input');input.type='range';input.min=0;input.max=1;input.step=.01;input.value=String(clamp(value));const out=el('output',Math.round(clamp(value)*100)+'%');input.oninput=()=>{out.textContent=Math.round(Number(input.value)*100)+'%';onChange(Number(input.value));};row.append(input,out);label.append(row);
      }
      return label;
    }
    function insertFieldsFor(type){return insertFields[type]||insertFields.default;}
    function renderFace(){
      face.replaceChildren();face.className='vault-faceplate skin-'+selected.skin;face.dataset.gear=selected.id;
      const header=el('header');header.className='vault-device-heading';const copy=el('div');const family=el('p',selected.family);family.className='eyebrow';const title=el('h3',selected.name);const note=el('p',selected.description);note.className='vault-device-note';copy.append(family,title,note);header.append(copy);
      const hardware=el('div');hardware.className='vault-device-hardware';hardware.setAttribute('aria-hidden','true');
      for(let i=0;i<8;i++){const light=el('i');light.className='vault-lamp';hardware.append(light);}header.append(hardware);face.append(header);
      const path=el('div',infoText(selected));path.className='vault-signal-path';face.append(path);
      const routing=el('div');routing.className='vault-route-controls';
      const trackLabel=el('label','TRACK '),track=el('select');for(let i=0;i<4;i++){const o=el('option','TRACK '+(i+1));o.value=String(i);track.append(o);}track.value=String(insertTrack);track.onchange=()=>{insertTrack=Number(track.value);bridge.send('track_select',insertTrack);updateControls();};trackLabel.append(track);routing.append(trackLabel);
      if(['insert','rig'].includes(selected.kind)){
        const slotLabel=el('label',selected.kind==='rig'?'EDIT STAGE ':'INSERT '),slot=el('select');
        const count=selected.kind==='rig'?selected.chain.length:4;
        for(let i=0;i<count;i++){const o=el('option',selected.kind==='rig'?'STAGE '+(i+1)+' / '+insertNames[selected.chain[i][0]]:'INSERT '+(i+1));o.value=String(i);slot.append(o);}
        slot.value=String(selected.kind==='rig'?selectedStage:insertSlot);slot.onchange=()=>{if(selected.kind==='rig')selectedStage=Number(slot.value);else insertSlot=Number(slot.value);updateControls();};slotLabel.append(slot);routing.append(slotLabel);
      }
      if(['return','master-effect'].includes(selected.kind)){
        const label=el('label','RETURN '),bus=el('select');['A','B'].forEach((x,i)=>{const o=el('option',x);o.value=String(i);bus.append(o);});bus.value=String(returnBus);bus.onchange=()=>{returnBus=Number(bus.value);updateControls();};label.append(bus);routing.append(label);
      }
      face.append(routing);face._trackSelect=track;
      const pages=el('nav');pages.className='vault-pages';const controls=el('div');controls.className='vault-controls';
      const status=el('small','READY');status.dataset.loadStatus='';const loadButton=el('button',selected.kind==='sampler'?'OPEN SAMPLER':selected.kind==='midi-fx'?'OPEN MIDI FX':'LOAD PROFILE');loadButton.type='button';loadButton.className='vault-load';loadButton.onclick=load;
      face.append(pages,controls,loadButton,status);face._pages=pages;face._controls=controls;face._status=status;
      updateControls();
    }
    function updateControls(){
      if(!face._pages||!face._controls)return;const d=selected,nav=face._pages,body=face._controls;nav.replaceChildren();body.replaceChildren();
      if(d.kind==='synth'){
        d.pages.forEach(([title],i)=>{const b=el('button',title);b.type='button';b.classList.toggle('active',activePage===i);b.onclick=()=>{activePage=i;updateControls();};nav.append(b);});
        const fields=d.pages[activePage]?.[1]||[];fields.forEach(key=>body.append(field(key,d.params[key],v=>{d.params[key]=v;bridge.send(key,v);} )));
      }else if(d.kind==='insert'||d.kind==='rig'){
        const row=selectedConfig(),names=insertFieldsFor(row[0]);
        const stageName=d.kind==='rig'?'STAGE '+(selectedStage+1)+' / '+insertNames[row[0]]:insertNames[row[0]];
        const intro=el('small',stageName+' / '+(d.kind==='rig'?'SERIAL RIG':'SELECTED INSERT'));intro.className='vault-stage-label';body.append(intro);
        for(let i=1;i<=5;i++)body.append(field(names[i-1],row[i],v=>{const next=row.slice();next[i]=v;writeCurrentConfig(next);}));
      }else if(d.kind==='kit'){
        const grid=el('div');grid.className='vault-pad-map';
        const roles=['KICK','KICK','KICK','KICK','SNARE','SNARE','CLAP','RIM','CLOSED HAT','OPEN HAT','RIDE','SHAKER','WOOD','BELL','TOM','GLITCH'];
        roles.forEach((role,i)=>{const pad=el('span',role);pad.className='vault-pad';pad.dataset.row=String(Math.floor(i/4));grid.append(pad);});body.append(grid);
        body.append(el('small','A purposeful 16-role kit repeats in five octave banks. The active bank and each selected sound remain editable on Move.'));
      }else if(d.kind==='sampler'){
        body.append(el('small','The sampler is a sample instrument on the selected pad track. Import or record audio, trim it, detect transients or place slices manually, then map slices to pads.'));
        body.append(el('small','Choose OPEN SAMPLER for the waveform, slice controls and pad map. Audio In remains a separate source that can record into this instrument or the track looper.'));
      }else if(d.kind==='midi-fx'){
        body.append(el('small','These controls process MIDI before the selected synth, sampler or drum track. Audio FX stay in track inserts, returns and master.'));
      }else if(d.kind==='return'){
        const modes=['Clock / Grain','Reverse Cloud','Harmonic Comb','Stereo Orbit'];
        const algorithm=el('label');algorithm.className='vault-control';algorithm.append(el('strong','RETURN ALGORITHM'));const s=el('select');modes.forEach((name,i)=>{const o=el('option',name);o.value=String(i);s.append(o);});s.value=String(d.cfg[0]);s.onchange=()=>{d.cfg[0]=Number(s.value);bridge.send('oracle_return_'+returnBus,d.cfg.join(','));};algorithm.append(s);body.append(algorithm);
        const names=['LEVEL','TIME / CLOCK','FEEDBACK','GRAIN','PITCH','SCATTER','TONE','WIDTH'];names.forEach((name,i)=>body.append(field(name,d.cfg[i+1],v=>{d.cfg[i+1]=v;bridge.send('oracle_return_'+returnBus,d.cfg.join(','));})));
        ['VIBE DEPTH','SPACE BLEND','VIBE RATE'].forEach((name,i)=>body.append(field(name,d.color[i],v=>{d.color[i]=v;bridge.send('oracle_color_'+returnBus,d.color.join(','));})));
      }else if(d.kind==='master-effect'){
        ['AMOUNT','DELAY','FEEDBACK'].forEach((name,i)=>body.append(field(name,d.grey[i],v=>{d.grey[i]=v;bridge.send('oracle_grey',d.grey.join(','));})));
        const hold=el('small','Momentary master transition · MIDI and automation targets');body.append(hold);
      }else if(d.kind==='master-eq'){
        const path=el('small','Eight bands · type, center frequency, gain and Q');path.className='vault-stage-label';body.append(path);
        const bands=d.bands.slice(0,4);bands.forEach((band,i)=>body.append(el('small','BAND '+(i+1)+' / '+['High pass','Low shelf','Bell','High shelf','High pass','Low pass'][band[0]])));
        body.append(el('small','Load this curve, then open Master FX / EQ to fine-tune all eight bands. The master limiter remains in the final path.'));
      }
      face._status.textContent='READY';
    }
    search.oninput=updateCards;cat.onchange=updateCards;
    updateCards();renderFace();
    return {root:shell,sync(values){
      const next=Number(values?.track_select)||0;
      if(next!==insertTrack&&!shell.contains(document.activeElement)){
        insertTrack=next;
        if(face._trackSelect)face._trackSelect.value=String(next);
      }
    }};
  }
  const presetBank=window.aftertimePresets;
  const vaultGroups={
    'selenite-poly':'ANALOG POLY','mercury-tines':'ELECTROMECHANICAL KEYS','northstar-register':'TRANSISTOR ORGAN',
    'vector-loom':'VECTOR SYNTH','radio-arc':'RADIO SIGNAL','patchfield-arc':'SEMI-MODULAR',
    'phase-archive':'RATIO FM','bismuth-halo':'SPECTRAL ENSEMBLE','tape-era-poly':'TAPE ENSEMBLE',
    'glass-pipe':'FORMANT PIPE','moonlight-mono':'MONO LADDER','phase-organ':'ADDITIVE ORGAN'
  };
  const vaultVoiceDefaults={waveform:0,level:.72,attack:.02,decay:.48,sustain:.78,release:.35,cutoff:.78,resonance:.12,
    synth_filter_mode:4/7,vibrato:.15,fifth:.22,sub:.08,drive:.12,fm_depth:0,fm_ratio:.34,pulse_width:.5,noise:0,
    osc2_shape:0,osc2_interval:.25,osc2_mix:0,osc2_width:.5,filter_env:0,filter_decay:.35,velocity:1,spread:1,
    table_mix:0,table_x:.35,table_y:.5,orbit_depth:0,orbit_rate:.3,orbit_shape:0,orbit_sync:0,
    spectral_mix:0,spectral_x:.5,spectral_y:.5,spectral_motion:0,spectral_rate:.25};
  if(Array.isArray(presetBank?.voices))for(const item of devices.filter(d=>d.kind==='synth')){
    const presetName=`${vaultGroups[item.id]||'ORIGINAL VAULT'} / ${item.name}`;
    let index=presetBank.voices.findIndex(voice=>voice[0]===presetName);
    if(index<0){
      const p={...item.params,synth_filter_mode:item.params.synth_filter_mode??4/7};
      for(const key of presetBank.voiceKeys||[])if(!Number.isFinite(p[key]))p[key]=vaultVoiceDefaults[key]??0;
      p._profile=[p.spectral_mix,p.spectral_x,p.spectral_y,p.spectral_motion,p.spectral_rate,p.orbit_rate,0,0,Math.round(p.orbit_shape*3),0];
      index=presetBank.voices.push([presetName,p])-1;
    }
    item.presetName=presetName;item.voicePresetIndex=index;
  }
  // Original drone recipes come after the established factory and vault
  // indices so adding this family never reassigns an existing preset number.
  const fourfoldDrones=[
    ['Low Meridian',0,.10,.22,.16,.05,.82,.92,.94,.16,.11,.04,.10,.12,.22,.78,.18,.04,.10,.12,.20,.92],
    ['Glass Tides',1,.38,.64,.28,.30,.88,.91,.98,.31,.18,.02,.08,.05,.24,.82,.22,.50,.18,.12,.50,.95],
    ['Rust Halo',2,.56,.48,.22,.14,.76,.88,.92,.22,.23,.10,.08,.44,.31,.58,.54,.05,.10,.22,.32,.79],
    ['Choral Relay',1,.42,.71,.43,.37,.94,.81,.99,.51,.20,.01,.06,.10,.28,.78,.34,.62,.22,.08,.67,.92],
    ['Phase Orchard',3,.62,.36,.63,.48,.84,.88,.91,.44,.28,.06,.08,.72,.22,.73,.31,.33,.20,.12,.61,.88],
    ['Subterrane',0,.14,.18,.08,.02,.96,.96,.99,.08,.09,.00,.00,.22,.18,.72,.17,.00,.05,.20,.26,.98],
    ['Turning Alloy',2,.73,.82,.57,.66,.82,.86,.96,.35,.19,.04,.08,.58,.35,.67,.59,.20,.17,.18,.72,.90],
    ['Orbit Choir',1,.48,.55,.75,.32,.91,.93,.98,.61,.16,.02,.10,.27,.24,.87,.42,.78,.25,.09,.76,.96],
    ['Bent Horizon',3,.68,.92,.31,.55,.79,.79,.89,.47,.26,.03,.08,.84,.41,.63,.61,.42,.26,.14,.49,.82],
    ['Quiet Furnace',0,.24,.29,.13,.08,.90,.88,.94,.27,.12,.00,.00,.06,.19,.76,.26,.02,.07,.16,.35,.86],
    ['Violet Pressure',2,.54,.73,.39,.51,.86,.90,.97,.53,.21,.06,.08,.63,.32,.81,.38,.91,.16,.12,.83,.94],
    ['Distant Engines',1,.32,.87,.46,.42,.98,.92,.99,.68,.17,.02,.08,.36,.28,.90,.46,.70,.31,.06,.58,.99]
  ];
  if(Array.isArray(presetBank?.voices))for(const [i,recipe] of fourfoldDrones.entries()){
    const [name,w,cut,res,sub,fifth,attack,sustain,release,interval,osc2mix,fm,noise,spread,drive,osc2shape,pulsewidth,table,tablex,tabley,orbit,orbitrate,profile=orbitrate]=recipe;
    const data={waveform:w,level:.62,attack,decay:.75,sustain,release,cutoff:cut,resonance:res,
      synth_filter_mode:i%8/7,vibrato:.05+i*.012,sub,fifth,drive,fm_depth:fm,fm_ratio:.28+interval*.54,pulse_width:pulsewidth,noise,
      osc2_shape:osc2shape,osc2_interval:interval,osc2_mix:osc2mix,osc2_width:.42+spread*.35,
      filter_env:.12,filter_decay:.72,velocity:.8,spread,table_mix:table,table_x:tablex,table_y:tabley,
      orbit_depth:orbit,orbit_rate:orbitrate,orbit_shape:(i%4)/3,orbit_sync:0,
      spectral_mix:profile*.18,spectral_x:tablex,spectral_y:tabley,spectral_motion:orbit*.55,spectral_rate:orbitrate*.3};
    // These presets are appended after preset-library's normalization pass.
    // Fill every serialized sound and FX key here so browsing a drone never
    // sends undefined values to DSP or the Remote Studio controls.
    for(const key of presetBank.voiceKeys||[])if(!Number.isFinite(data[key]))data[key]=vaultVoiceDefaults[key]??0;
    data._profile=[data.spectral_mix,data.spectral_x,data.spectral_y,data.spectral_motion,data.spectral_rate,
      data.orbit_depth,data.orbit_rate,15,data.orbit_shape,0];
    presetBank.voices.push(['Fourfold Drones / '+name,data]);
  }
  window.aftertimeStudioGearLibrary={devices,insertTypes,insertNames,categories,categoryFor,mount};
})();
