(() => {
  const names=['KICKS','SNARES / CLAPS','HATS / CYMBALS','PERCUSSION','GLITCH / NOISE'];
  const labels=[
    ['Sub Drop','Short Punch','FM Knock','Driven Boom','Metal Thud','Soft 808','Tight Attack','Deep Sweep'],
    ['Dry Snap','Wire Snare','Hand Clap','Metal Snare','Dust Burst','Tight Rim','Wide Clap','Shell Hit'],
    ['Closed Tick','Open Air','Ring Hat','Steel Ride','Shaker Dust','Bright Slice','Short Alloy','Noise Wash'],
    ['Low Tom','Wood Block','Glass Bell','Noise Tom','Hollow Skin','Metal Mallet','High Tom','Ceramic Hit'],
    ['Bit Scatter','Noise Spike','Broken Ring','Grain Pop','Static Click','Digital Dust','Metal Shard','Circuit Snap']
  ];
  const sounds=names.map((_,g)=>labels[g].map((name,i)=>({
    name,model:g===4?12+(i%4):g*4+(i%4),
    variant:g===4?3:Math.floor(i/4),pitch:[.35,.53,.42,.66,.28,.48,.72,.39][i],
    tail:[.55,.18,.38,.48,.24,.72,.12,.62][i],color:[.45,.68,.77,.82,.92,.32,.57,.88][i]
  })));
  const category=(model,variant=0)=>model===15&&variant===3?4:Math.max(0,Math.min(3,Math.floor(model/4)));
  const encode=(pad,g,i)=>{const q=sounds[g][i];return [pad,q.model,q.variant,q.pitch,q.tail,q.color].join(',');};
  const nearest=(g,model)=>Math.max(0,sounds[g].findIndex(q=>q.model===model));
  const engines=['CIRCUIT','MODAL','WAVETABLE','NOISE BURST','FM MEMBRANE','RING METAL','GRAIN CLOUD','PULSE TRAIN','IMPACT / NOISE','PHYSICAL MODEL'];
  const roles=['Sub kick','Driven kick','Metal impact','Digital zap','Snare','Clap','Rim','Brush','Closed hat','Open hat','Ride','Shaker','Wood','Bell','Tom','Glitch'];
  globalThis.aftertimeDrumBrowser={names,sounds,category,encode,nearest,engines,roles};
})();
