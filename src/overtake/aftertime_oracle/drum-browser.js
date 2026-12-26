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
  // These are original voice renderers. MACHINE RACK uses one of the 16
  // per-pad machine models at a time, following Machinemodule's pad workflow;
  // it does not contain Machinedrum code or firmware.
  const engines=['CIRCUIT','MODAL','WAVETABLE','NOISE BURST','FM MEMBRANE','RING METAL','GRAIN CLOUD','PULSE TRAIN','IMPACT / NOISE','PHYSICAL MODEL','MACHINE RACK','IMPACT LAB'];
  const foleyObjects=['Rubber Bounce','Dice Tumble','Steel Ball Roll','Glass Marble','Wood Drop','Cup Break','Tin Can Roll','Keys Down Stairs','Toolbox Fall','Glass Shards','Stone Impact','Drum Crash','Water Drop','Bucket Splash','Pool Plunge','Gravel Cascade'];
  const roles=['Sub kick','Driven kick','Metal impact','Digital zap','Snare','Clap','Rim','Brush','Closed hat','Open hat','Ride','Shaker','Wood','Bell','Tom','Glitch'];
  globalThis.aftertimeDrumBrowser={names,sounds,category,encode,nearest,engines,roles,foleyObjects};
})();
