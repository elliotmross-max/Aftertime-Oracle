(() => {
  const names=['KICKS','SNARES / CLAPS','HATS / CYMBALS','PERCUSSION','GLITCH / NOISE','MATTER / MOTION'];
  const labels=[
    ['Sub Drop','Short Punch','FM Knock','Driven Boom','Metal Thud','Soft 808','Tight Attack','Deep Sweep'],
    ['Dry Snap','Wire Snare','Hand Clap','Metal Snare','Dust Burst','Tight Rim','Wide Clap','Shell Hit'],
    ['Closed Tick','Open Air','Ring Hat','Steel Ride','Shaker Dust','Bright Slice','Short Alloy','Noise Wash'],
    ['Low Tom','Wood Block','Glass Bell','Noise Tom','Hollow Skin','Metal Mallet','High Tom','Ceramic Hit'],
    ['Bit Scatter','Noise Spike','Broken Ring','Grain Pop','Static Click','Digital Dust','Metal Shard','Circuit Snap'],
    ['Rubber Bounce','Dice Tumble','Steel Ball Roll','Glass Marble','Wood Drop','Cup Break','Keys Down Stairs','Bucket Splash']
  ];
  // Keep eight distinct voice recipes in every browser category. The old
  // i%4 mapping silently recycled the same four machines in slots 5–8, so
  // browsing sounded like four voices transposed/recolored. Machine identity
  // and circuit variant now both participate in the recipe; the DSP still
  // owns the actual voice and remains independently editable per pad.
  const recipes=[
    [[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[2,2],[3,3]],
    [[4,0],[5,0],[6,0],[7,0],[4,1],[5,2],[6,3],[7,1]],
    [[8,0],[9,0],[10,0],[11,0],[8,1],[9,2],[10,3],[11,1]],
    [[12,0],[13,0],[14,0],[12,1],[13,2],[14,3],[15,0],[15,3]],
    [[15,0],[15,1],[15,2],[15,3],[7,3],[10,2],[13,1],[14,2]],
    [[0,0],[1,1],[2,0],[3,1],[4,0],[5,2],[7,1],[13,0]]
  ];
  const sounds=names.map((_,g)=>labels[g].map((name,i)=>({
    name,model:recipes[g][i][0],variant:recipes[g][i][1],
    pitch:[.35,.53,.42,.66,.28,.48,.72,.39][i],
    tail:[.55,.18,.38,.48,.24,.72,.12,.62][i],
    color:[.45,.68,.77,.82,.92,.32,.57,.88][i]
  })));
  const category=(model,variant=0,engine=0)=>engine===11?5:(model===15&&variant===3?4:Math.max(0,Math.min(3,Math.floor(model/4))));
  const encode=(pad,g,i)=>{const q=sounds[g][i];return [pad,q.model,q.variant,q.pitch,q.tail,q.color].join(',');};
  const nearest=(g,model)=>Math.max(0,sounds[g].findIndex(q=>q.model===model));
  // These are original voice renderers. ORACLE RACK uses one of the 16
  // per-pad machine models at a time, following Machinemodule's pad workflow;
  // it does not contain Machinedrum code or firmware.
  const engines=['CIRCUIT','MODAL','WAVETABLE','NOISE BURST','FM MEMBRANE','RING METAL','GRAIN CLOUD','PULSE TRAIN','IMPACT / NOISE','PHYSICAL MODEL','ORACLE RACK','IMPACT LAB'];
  const foleyObjects=['Rubber Bounce','Dice Tumble','Steel Ball Roll','Glass Marble','Wood Drop','Cup Break','Tin Can Roll','Keys Down Stairs','Toolbox Fall','Glass Shards','Stone Impact','Drum Crash','Water Drop','Bucket Splash','Pool Plunge','Gravel Cascade'];
  const roles=['Sub kick','Driven kick','Metal impact','Digital zap','Snare','Clap','Rim','Brush','Closed hat','Open hat','Ride','Shaker','Wood','Bell','Tom','Glitch'];
  // Color banks preserve the same sound-role mapping across kits while
  // offering several hardware-inspired palettes. Values are Move LED colors;
  // the matching CSS colors are used by the remote performance pads.
  const colorPalettes=[
    {id:'relay',name:'RELAY',led:[[38,37,39,3],[1,36,24,65],[33,16,47,48],[44,43,12,53],[56,55,18,59],[38,1,33,12]],hex:[['#d8a35d','#c88748','#e5c783','#ef7b35'],['#ef5560','#d58b83','#b95878','#8c394d'],['#4794d0','#58badb','#78d1ef','#9ad9ee'],['#55bf8e','#9bd59a','#28aa9a','#92d6c2'],['#9aa3a6','#617887','#8368be','#bd829e'],['#d8a35d','#ef5560','#4794d0','#28aa9a']],key:{white:'#d4d6cf',black:'#202829',root:'#377fa9',scale:'#d4d6cf',outside:'#52615f',active:'#ffffff',staged:'#69d5cf'}},
    {id:'tape',name:'TAPE / OLIVE',led:[[39,38,37,3],[24,1,65,36],[43,44,53,12],[56,39,38,37],[55,18,59,65],[37,39,38,3]],hex:[['#d1b476','#b4874e','#dcbf85','#9d6339'],['#ba6b5d','#df8060','#a94943','#e8aa8a'],['#7e9b72','#a2b782','#a9b99b','#618b70'],['#a6a28a','#cfb879','#d7a25e','#b47a49'],['#687277','#887694','#a16d75','#857d6b'],['#c49a60','#d7b270','#e0c98f','#ad7548']],key:{white:'#d8cfb8',black:'#29281f',root:'#bd744e',scale:'#b5b18d',outside:'#5f6758',active:'#f3e5c7',staged:'#d2a65d'}},
    {id:'british',name:'BLUE / AMBER',led:[[38,39,37,3],[1,65,36,24],[44,43,53,12],[33,16,47,48],[56,55,59,18],[38,33,44,1]],hex:[['#daa966','#e8c77e','#c18b50','#ee7b42'],['#dd5460','#bc3f50','#ec8d72','#aa525d'],['#55b991','#9fd389','#6ecdb2','#278a78'],['#5582b5','#81a9cf','#5fb6ca','#a1c6d5'],['#7d898c','#adb8b8','#9381ab','#67737c'],['#daa966','#5582b5','#55b991','#dd5460']],key:{white:'#d7ded9',black:'#242c31',root:'#61bca0',scale:'#d7ded9',outside:'#5a7481',active:'#ffffff',staged:'#e2b66e'}},
    {id:'american',name:'PRIMARY / DESK',led:[[38,37,39,3],[1,36,65,24],[33,16,47,48],[44,43,12,53],[56,55,59,18],[38,1,33,44]],hex:[['#e2b94f','#d79a43','#f2d475','#ca7036'],['#e54a52','#f17c67','#bb3544','#e9a08a'],['#367db5','#4cafd2','#74c5e4','#8aa8d0'],['#54aa70','#a4c86a','#42b7a2','#a9d7b8'],['#a4aaad','#687783','#b4a4ba','#657167'],['#e2b94f','#e54a52','#367db5','#54aa70']],key:{white:'#d9ddd7',black:'#242a2d',root:'#e2b94f',scale:'#d9ddd7',outside:'#657783',active:'#ffffff',staged:'#ee6d55'}},
    {id:'phosphor',name:'PHOSPHOR',led:[[44,43,53,12],[38,39,37,3],[16,33,47,48],[43,44,12,53],[55,56,18,59],[44,38,16,33]],hex:[['#43a76b','#79c878','#a5dc8c','#247448'],['#d2943b','#efbd64','#b67527','#ef7c39'],['#4d9fc1','#78cbbd','#a2dfd0','#367a9d'],['#8caf58','#b9d579','#659b59','#d1d99b'],['#667f72','#93a59a','#7183a6','#3c5c4f'],['#43a76b','#d2943b','#4d9fc1','#8caf58']],key:{white:'#d4e2c8',black:'#102217',root:'#74d782',scale:'#b8d9a4',outside:'#476b52',active:'#efffe2',staged:'#f0b852'}},
    {id:'spectral',name:'SPECTRAL GLASS',led:[[18,59,24,39],[24,65,36,18],[16,47,48,33],[53,12,44,43],[55,59,18,56],[18,16,24,44]],hex:[['#9272ce','#b194e1','#c9a1c9','#7151a4'],['#cc668f','#e99891','#b24e7e','#8b4caa'],['#568bca','#69c4d1','#8eb7e8','#4b6daa'],['#47a991','#8dd5b1','#4f7fa8','#a6ca96'],['#7d8491','#b59ac8','#756b9d','#69777f'],['#9272ce','#568bca','#cc668f','#47a991']],key:{white:'#ddd9e8',black:'#272235',root:'#b18bdf',scale:'#ddd9e8',outside:'#6b6481',active:'#ffffff',staged:'#70d7cf'}}
  ];
  globalThis.aftertimeDrumBrowser={names,sounds,category,encode,nearest,engines,roles,foleyObjects,colorPalettes};
})();
