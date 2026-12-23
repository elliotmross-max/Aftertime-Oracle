(() => {
  'use strict';
  // Palette stops describe sky, horizon, shadow, ground and emission.
  const families=[
    ['Alpine',['#20354e','#a8c6d1','#344d65','#7995a4','#e6ebd8'],'Granite Alps|Glacier Pass|Cloud Peaks|Dolomite Ridge|High Sierra|Himalayan Dawn|Basalt Highlands|Snow Cirque|Knife Ridge|Silver Summit'],
    ['Desert',['#472641','#e6a46c','#70434c','#b97649','#f3cb80'],'Dune Sea|Salt Flats|Red Mesa|Glass Desert|Dry Arroyo|Saffron Basin|Lunar Badlands|Painted Canyon|Sandstone Arches|Dust Ocean'],
    ['Jungle',['#102b33','#88a783','#163e35','#39704d','#a8db83'],'Emerald Canopy|Mangrove Maze|Moss Temple|Rainforest Floor|Giant Ferns|Cloud Forest|Bamboo Gorge|Orchid Wilds|Jungle Ruins|Bioluminescent Grove'],
    ['Ocean',['#10233e','#63afbc','#124c68','#288b9b','#a3e5d5'],'Abyssal Shelf|Coral Lagoon|Kelp Forest|Open Pelagic|Midnight Trench|Ice Ocean|Volcanic Reef|Tidal Pools|Hydrothermal Vent|Sunken Atoll'],
    ['City',['#17152f','#9c5474','#252c46','#48546c','#62d4d2'],'Neon Megacity|Tokyo Rain|Industrial Harbor|Brutalist District|Floating Market|Midnight Subway|Solar Arcology|Abandoned Mall|Cyber Alley|Elevated Rail'],
    ['Orbit',['#070919','#49366b','#171f42','#414b74','#c294dd'],'Saturn Rings|Binary Stars|Nebula Drift|Orbital Station|Lunar Relay|Comet Tail|Pulsar Field|Exoplanet Dawn|Asteroid Belt|Deep Space Void'],
    ['Cavern',['#100e29','#51406d','#292440','#5d527a','#80d0c5'],'Crystal Grotto|Lava Tube|Ice Cavern|Subterranean Lake|Obsidian Vault|Salt Cathedral|Fungal Hollows|Geode Chamber|Underground Sea|Echo Tunnel'],
    ['Alien',['#1d1232','#c15e83','#492d58','#815482','#8fe2c0'],'Xenobiome|Floating Islands|Sentient Forest|Titan Plateau|Alien Landing|Spore Planet|Living Geometry|Ancient Gate|Purple Expanse|Organic Machine'],
    ['Wetland',['#243e45','#9cbbab','#31534e','#598077','#d7d995'],'Reed Marsh|River Delta|Cypress Swamp|Floodplain|Peat Bog|Lotus Marsh|Foggy Estuary|Salt Marsh|Bayou Twilight|Floating Garden'],
    ['Tundra',['#172b49','#81a4bb','#344861','#67899d','#b2edca'],'Polar Night|Aurora Icefield|Permafrost|Blue Glacier|Frozen Fjord|Snow Plains|Frost Forest|Ice Spires|Whiteout Ridge|Arctic Shelf'],
    ['Volcanic',['#241728','#bd6049','#402932','#764339','#ffb34e'],'Magma Lake|Ashfall Plains|Lava Cascade|Sulfur Crater|Obsidian Coast|Caldera Rim|Ember Fields|Volcanic Island|Basalt Columns|Furnace Vent'],
    ['Abstract',['#171329','#795995','#342952','#63518a','#72e5d6'],'Chromatic Grid|Impossible Fold|Frequency Garden|Liquid Chrome|Soft Geometry|Signal Cathedral|Recursive Plane|Spectral Ink|Vector Abyss|Quantum Foam'],
    ['Grassland',['#30475a','#d1ae77','#48553a','#78854c','#e7cf86'],'Savanna Gold|Prairie Wind|Steppe Basin|Rolling Downs|Wildflower Meadow|Serengeti Dusk|High Grass|Harvest Fields|Pampas Sky|Clover Hills'],
    ['Coast',['#29395a','#de9277','#314d65','#547c88','#f3cd94'],'Cliffside Bay|Black Sand Beach|Mediterranean Port|Sea Stacks|Storm Coast|Sunset Pier|Lighthouse Point|Shingle Shore|Tropical Archipelago|Bioluminescent Surf'],
    ['Microscopic',['#172538','#5c7991','#354f66','#697e89','#a5f0d3'],'Cell Culture|Neural Tissue|Pollen Macro|Crystal Slide|Protozoan Sea|Mycelium Network|Chromosome Field|Microfluidic Channel|Bacterial Bloom|Synaptic Space'],
    ['Surreal',['#30214d','#b276a3','#51406a','#8a6288','#ffd4a2'],'Clockwork Garden|Upside Down City|Mirror Desert|Floating Library|Ribbon Mountains|Dream Terminal|Paper Ocean|Impossible Stair|Velvet Sky|Memory Palace']
  ];
  const engines=[
    ['Scene',['PIGMENT','VECTOR','WIREFRAME','POINT CLOUD','PIXEL','THERMAL','SCANLINE','HALFTONE']],
    ['Signal',['LUMA DITHER','RGB OFFSET','SPECTRAL PRISM','CHROMA KEY','FEEDBACK SPIRAL','OSCILLOSCOPE','INTERFERENCE','MOIRÉ']],
    ['Math',['VORONOI','CONTOUR MAP','DOMAIN WARP','FRACTAL NOISE','SINE FIELD','RADIAL WAVE','HEX FIELD','TRIANGLE MESH']],
    ['Simulation',['REACTION DIFFUSION','CELLULAR LIFE','PARTICLE FLOW','LENS FIELD','CRT PHOSPHOR','GLITCH MEMORY','ASCII DISPLAY','TUNNEL']]
  ];
  function hash(str){let n=2166136261;for(const ch of str)n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0;}
  function rotate(hex,shift){
    const n=parseInt(hex.slice(1),16),r=(n>>16)/255,g=((n>>8)&255)/255,b=(n&255)/255;
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
    if(!d)return hex;
    let h=(max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4)/6;
    h=(h+shift/360+1)%1;const sat=d/(1-Math.abs(2*l-1)),c=(1-Math.abs(2*l-1))*sat,x=c*(1-Math.abs((h*6)%2-1)),m=l-c/2;
    const a=h<1/6?[c,x,0]:h<2/6?[x,c,0]:h<3/6?[0,c,x]:h<4/6?[0,x,c]:h<5/6?[x,0,c]:[c,0,x];
    return '#'+a.map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('');
  }
  function worldPalette(base,seed){
    // Preserve the original five semantic colors and add three scene accents.
    const direction=seed%2?1:-1;
    return [...base,rotate(base[3],direction*28),rotate(base[1],-direction*24),rotate(base[4],direction*38)];
  }
  const biomes=[];
  for(const [family,palette,names] of families)names.split('|').forEach((name,i)=>{
    const shift=i===0?0:(hash(name)%81)-40;
    biomes.push({id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,family,palette:worldPalette(palette.map(c=>rotate(c,shift)),hash(name))});
  });
  window.aftertimeAtlas={biomes,engines,hash};
})();
