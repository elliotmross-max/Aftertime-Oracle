/* Vehicle interiors and interactive window effects for the Stargate canvas. */
(() => {
  'use strict';
  const designs={
    'Orbital survey craft':{kind:'ship',metal:'#263a46',trim:'#79e1d5',panel:'#14232c',frame:1,detail:6},
    'Alien interceptor':{kind:'ship',metal:'#333140',trim:'#e9a97e',panel:'#191820',frame:2,detail:8},
    'Deep space freighter':{kind:'ship',metal:'#4a4035',trim:'#f3c36d',panel:'#252323',frame:3,detail:5},
    'Lunar lander':{kind:'ship',metal:'#57534c',trim:'#d6e4ec',panel:'#25292b',frame:4,detail:7},
    'Experimental jet':{kind:'air',metal:'#39454b',trim:'#9fe0f0',panel:'#1a252b',frame:1,detail:4},
    'Vintage prop aircraft':{kind:'air',metal:'#534638',trim:'#e9c993',panel:'#28241f',frame:3,detail:5},
    'Rally cockpit':{kind:'car',metal:'#333c41',trim:'#f28f71',panel:'#1e2328',frame:4,detail:4},
    'Grand touring car':{kind:'car',metal:'#414044',trim:'#87b7e8',panel:'#26252a',frame:2,detail:3},
    'Desert rover':{kind:'car',metal:'#534b39',trim:'#c8db8d',panel:'#262720',frame:3,detail:5}
  };
  // Variants share instrument geometry while retaining independent materials.
  const variants={
    ship:['Survey skiff','Cargo shuttle','Solar sailer','Xeno explorer','Pioneer capsule','Orbital tug','Deep sea sub','Star racer','Research cruiser','Lunar survey shuttle'],
    air:['Bush plane','Commercial airliner','Rescue helicopter','Glider','Supersonic jet','Cargo plane','Tiltrotor','Seaplane','Vintage fighter','Light propeller'],
    car:['Coastal convertible','Electric city car','Heavy truck','Vintage sedan','Off-road 4x4','Hypercar','Desert buggy','Intercity bus','Sports coupe','Cab over van','Armored rover','Classic muscle car']
  };
  const colors=['#83d5c6','#edb27c','#a5b7e5','#d7c48b','#e09bb9','#a6d88d'];
  for(const [kind,names] of Object.entries(variants))names.forEach((name,i)=>{
    const base=kind==='ship'?'Orbital survey craft':kind==='air'?'Experimental jet':'Rally cockpit';
    designs[name]={...designs[base],kind,trim:colors[i%colors.length],
      metal:['#35434b','#49403a','#343443','#41483e'][i%4],frame:1+i%4,detail:3+i%6};
  });
  for(const [i,name] of ['Abyssal bathyscaphe','Research submersible','Ocean survey pod','Deep trench crawler'].entries())
    designs[name]={kind:'water',metal:['#324d58','#34575d','#3b4952','#43564e'][i],trim:colors[i],panel:'#14252a',frame:1+i,detail:5};
  for(const [i,name] of ['Thermal bore crawler','Subterranean drill','Magma survey rig','Crystal excavation pod'].entries())
    designs[name]={kind:'earth',metal:['#554638','#4e4941','#4d3833','#403e50'][i],trim:colors[i],panel:'#29221c',frame:1+i,detail:5};
  designs['Lunar rover']={kind:'lunar',metal:'#625b4c',trim:'#e3cb94',panel:'#292820',frame:4,detail:5};
  designs['Lunar exploration buggy']={kind:'lunar',metal:'#424b51',trim:'#9cd8e3',panel:'#222a30',frame:2,detail:4};
  const objects=['Paper notes','Sparks','Flowers','Rubber duck','Crystals','Soda cans','Smoke rings','Confetti'];
  const state={vehicle:'Orbital survey craft',view:'inside',opacity:.95,instruments:true,frameWidth:1,glass:true,glassTint:.25,shatterForce:1,throwForce:1,accent:'#79e1d5',shattered:false,object:'Crystals'};
  let items=[],shards=[],counter=0,brokenAt=0,clock=0;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=n=>{const x=Math.sin(n*127.1+41.73)*43758.5453;return x-Math.floor(x);};
  function throwItem(x=.78,y=.52){
    if(state.view!=='window')state.view='window';
    for(let i=0;i<(state.object==='Confetti'?18:state.object==='Sparks'?12:1);i++){
      const n=++counter;items.push({x:clamp(x,.05,.95),y:clamp(y,.05,.95),start:clock,seed:n,kind:state.object,
        vx:(rnd(n)-.35)*.27*state.throwForce,vy:(-.12-rnd(n+4)*.18)*state.throwForce});
    }
    if(items.length>100)items=items.slice(-100);
  }
  function shatter(){
    state.shattered=true;brokenAt=clock;shards=[];
    const center=[.5,.42],rings=[.12,.27,.50,.80,1.25],n=18;
    const pts=rings.map((r,k)=>Array.from({length:n},(_,i)=>{
      const a=(i/n)*Math.PI*2+(rnd(i+k*31)-.5)*.13,rr=r*(.82+rnd(i+k*47)*.36);
      return [center[0]+Math.cos(a)*rr,center[1]+Math.sin(a)*rr*1.35];
    }));
    for(let k=0;k<pts.length;k++)for(let i=0;i<n;i++){
      const j=(i+1)%n,a=k?pts[k-1][i]:center,b=k?pts[k-1][j]:center,c=pts[k][i],d=pts[k][j];
      for(const tri of [[a,c,d],[a,d,b]]){
        const id=shards.length;shards.push({tri,vx:(rnd(id+9)-.5)*.24*state.shatterForce,vy:(rnd(id+42)-.65)*.35*state.shatterForce,spin:(rnd(id+7)-.5)*4});
      }
    }
  }
  function reset(){state.shattered=false;shards=[];items=[];}
  function shape(c,pts,fill,stroke){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}}
  function drawGlass(c,W,H){
    if(!state.glass||state.view==='clean')return;
    if(!state.shattered){
      const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#c8eff918');g.addColorStop(.4,'#e1f7ff02');g.addColorStop(.48,'#ddf7ff0d');g.addColorStop(1,'#90d5ef08');
      c.globalAlpha=state.glassTint;c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=1;return;
    }
    const age=Math.max(0,clock-brokenAt),t=clamp(age/5,0,1);
    for(let i=0;i<shards.length;i++){
      const q=shards[i],move=t*t*(.15+rnd(i)*.95),cx=q.tri.reduce((a,p)=>a+p[0],0)/3,cy=q.tri.reduce((a,p)=>a+p[1],0)/3;
      const a=q.spin*t,co=Math.cos(a),si=Math.sin(a);
      const pts=q.tri.map(([x,y])=>{const dx=x-cx,dy=y-cy;return [(cx+dx*co-dy*si+q.vx*move)*W,(cy+dx*si+dy*co+q.vy*move+move*.65)*H];});
      const alpha=Math.max(.03,1-t*.93);
      c.globalAlpha=alpha;shape(c,pts,i%3?'#b3e7f027':'#e2faff40','#c5f3ffb0');
    }
    c.globalAlpha=1;
  }
  function object(c,o,age,W,H,d){
    const scale=Math.max(.05,1-age*.17),x=(o.x+o.vx*age)*W,y=(o.y+o.vy*age+age*age*(d.kind==='space'?.008:.055))*H;
    const size=(o.kind==='Confetti'?8:26)*scale;c.save();c.translate(x,y);c.rotate(age*(rnd(o.seed)*4-2));c.scale(size,size);
    switch(o.kind){
      case 'Crystals':shape(c,[[0,-1],[.55,-.2],[.3,.8],[-.4,.6],[-.55,-.2]],'#74c7d9','#d8f7ff');shape(c,[[0,-1],[.55,-.2],[.3,.8],[0,.1]],'#5477a9');break;
      case 'Paper notes':shape(c,[[-.8,-.5],[.65,-.55],[.8,.5],[-.7,.55]],'#e9dbc0','#b7a48e');break;
      case 'Soda cans':c.fillStyle='#ce6653';c.fillRect(-.36,-.68,.72,1.3);c.fillStyle='#dce6e6';c.beginPath();c.ellipse(0,-.68,.36,.13,0,0,Math.PI*2);c.fill();break;
      case 'Rubber duck':c.fillStyle='#ffc752';c.beginPath();c.ellipse(0,.2,.75,.45,0,0,Math.PI*2);c.fill();c.beginPath();c.arc(.4,-.34,.36,0,Math.PI*2);c.fill();shape(c,[[.66,-.4],[1,-.22],[.65,-.13]],'#f38137');c.fillStyle='#242321';c.beginPath();c.arc(.49,-.42,.08,0,Math.PI*2);c.fill();break;
      case 'Flowers':c.strokeStyle='#6daf80';c.lineWidth=.14;c.beginPath();c.moveTo(0,.9);c.lineTo(0,0);c.stroke();for(let j=0;j<6;j++){const a=j*Math.PI/3;c.fillStyle='#e79ac5';c.beginPath();c.arc(Math.cos(a)*.35,Math.sin(a)*.35,.22,0,Math.PI*2);c.fill();}break;
      case 'Smoke rings':c.strokeStyle='#bac7d0aa';c.lineWidth=.18;c.beginPath();c.ellipse(0,0,.8,.45,0,0,Math.PI*2);c.stroke();break;
      default:shape(c,[[-.7,-.35],[.7,-.2],[.4,.5],[-.5,.3]],o.kind==='Sparks'?'#ffbe57':['#e97eab','#91dcd1','#e1c276'][o.seed%3]);
    }
    c.restore();
  }
  function draw(c,w,h,frame){
    clock=frame/60;const base=designs[state.vehicle];if(!base)return;const d={...base,trim:state.accent||base.trim};
    const W=960,H=540;c.save();c.scale(w/W,h/H);
    items=items.filter(o=>clock-o.start<4.5);
    for(const o of items)object(c,o,Math.max(0,clock-o.start),W,H,d);
    drawGlass(c,W,H);
    if(state.view==='window'){
      const edge=36*state.frameWidth;
      shape(c,[[0,0],[W,0],[W,9],[0,14]],d.panel,d.trim);
      shape(c,[[0,0],[edge*1.5,0],[edge,H*.73],[0,H]],d.metal,d.trim);
      shape(c,[[0,H*.91],[W*.32,H*.96],[W,H*.90],[W,H],[0,H]],d.panel,d.trim);
    }
    if(state.view==='inside'){
      c.globalAlpha=state.opacity;
      const thick=clamp(state.frameWidth,.5,1.8),car=d.kind==='car'||d.kind==='lunar',air=d.kind==='air';
      const bottom=car?H*.75:air?H*.84:H*.88,edge=34*thick;
      const g=c.createLinearGradient(0,bottom,0,H);g.addColorStop(0,d.metal);g.addColorStop(.35,d.panel);g.addColorStop(1,'#0b1015');
      shape(c,[[0,bottom+10],[W*.19,bottom-10],[W*.81,bottom-10],[W,bottom+10],[W,H],[0,H]],g,d.trim);
      const frame=c.createLinearGradient(0,0,edge*3,0);frame.addColorStop(0,'#0b1015');frame.addColorStop(.65,d.metal);frame.addColorStop(1,d.panel);
      for(const side of [0,1]){
        const X=x=>side?W-x:x,top=d.frame===2?edge*2:edge*1.25;
        shape(c,[[X(0),0],[X(top),0],[X(edge*.8),H*.28],[X(edge*1.4),bottom],[X(0),bottom+18]],frame,d.trim);
        if(d.frame===3||d.frame===4)shape(c,[[X(0),0],[X(W*.22),0],[X(edge*1.2),H*.13]],d.metal,d.trim);
      }
      shape(c,[[0,0],[W,0],[W,8*thick],[W*.7,13*thick],[W*.3,13*thick],[0,8*thick]],d.panel,d.trim);
      if(d.frame===2)shape(c,[[W*.48,0],[W*.52,0],[W*.505,35],[W*.495,35]],d.metal,d.trim);
      if(state.instruments){
        const count=d.detail;
        for(let i=0;i<count;i++){
          const x=W*.5+(i-(count-1)/2)*Math.min(100,W/(count+1)),y=bottom+(H-bottom)*.54,r=Math.min(22,(H-bottom)*.32);
          c.fillStyle='#080f14';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.strokeStyle=d.trim;c.lineWidth=1.4;c.stroke();
          for(let k=0;k<7;k++){const a=Math.PI*.8+k*Math.PI*1.4/6;c.beginPath();c.moveTo(x+Math.cos(a)*r*.72,y+Math.sin(a)*r*.72);c.lineTo(x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9);c.stroke();}
          const a=3.2+Math.sin(clock*.7+i)*.45;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65);c.stroke();
        }
      }
      c.globalAlpha=1;
    }
    c.restore();
  }
  let syncUI=()=>{};
  const preferred={ship:'Orbital survey craft',air:'Experimental jet',car:'Rally cockpit',water:'Abyssal bathyscaphe',earth:'Thermal bore crawler',lunar:'Lunar rover'};
  function selectForMode(mode){
    const kind=({aircraft:'air',space:'ship',drive:'car',submarine:'water',bathyscaphe:'water',underground:'earth',drill:'earth',lunar_rover:'lunar',lunar_hopper:'ship'})[mode];
    if(!kind)return;
    if(designs[state.vehicle]?.kind!==kind){state.vehicle=preferred[kind];state.accent=designs[state.vehicle].trim;syncUI();}
  }
  function mount(root,activate=()=>{}){
    if(!root)return;
    const box=document.createElement('details');box.className='vehicle-console';box.open=true;
    box.innerHTML='<summary>VEHICLE INTERIOR / WINDOW FX</summary><div class="flight-controls"><label>VEHICLE <select data-vehicle></select></label><label>VIEW <select data-view><option value="inside">COCKPIT / WINDSHIELD</option><option value="clean">CLEAN VIEW</option><option value="window">OPEN WINDOW / THROW</option></select></label><label>FRAME OPACITY <input data-opacity type="range" min=".1" max="1" step=".01"></label><label>FRAME WIDTH <input data-width type="range" min=".5" max="1.8" step=".05"></label><label><input data-instruments type="checkbox"> INSTRUMENTS</label><label><input data-glass type="checkbox"> GLASS</label><label>GLASS TINT <input data-tint type="range" min="0" max="1" step=".01"></label><label>INSTRUMENT COLOR <input data-accent type="color"></label><label>SHATTER FORCE <input data-force type="range" min=".25" max="2" step=".05"></label><label>THROW FORCE <input data-throwforce type="range" min=".25" max="2" step=".05"></label><label>THROW ITEM <select data-object></select></label><button type="button" data-throw>THROW</button><button type="button" data-break>SHATTER GLASS</button><button type="button" data-repair>REPAIR GLASS</button></div><small>In Open Window view, tap the Stargate preview to throw an item. Glass and objects pass through the visual FX chain.</small>';
    root.append(box);const q=k=>box.querySelector('[data-'+k+']');
    for(const v of Object.keys(designs))q('vehicle').add(new Option(v,v));
    for(const v of objects)q('object').add(new Option(v,v));
    function sync(){q('vehicle').value=state.vehicle;q('view').value=state.view;q('opacity').value=state.opacity;q('width').value=state.frameWidth;q('instruments').checked=state.instruments;q('glass').checked=state.glass;q('object').value=state.object;q('tint').value=state.glassTint;q('accent').value=state.accent;q('force').value=state.shatterForce;q('throwforce').value=state.throwForce;}
    syncUI=sync;
    for(const [k,key] of Object.entries({vehicle:'vehicle',view:'view',object:'object'}))q(k).onchange=()=>{state[key]=q(k).value;if(k==='vehicle')state.accent=designs[state.vehicle].trim;activate(k==='vehicle'?designs[state.vehicle].kind:null);sync();};
    for(const [k,key] of Object.entries({tint:'glassTint',force:'shatterForce',throwforce:'throwForce'}))q(k).oninput=()=>state[key]=+q(k).value;
    q('accent').oninput=()=>state.accent=q('accent').value;
    q('opacity').oninput=()=>state.opacity=+q('opacity').value;q('width').oninput=()=>state.frameWidth=+q('width').value;
    q('instruments').onchange=()=>state.instruments=q('instruments').checked;q('glass').onchange=()=>state.glass=q('glass').checked;
    q('throw').onclick=()=>{activate();throwItem();sync();};q('break').onclick=()=>{activate();state.glass=true;shatter();sync();};q('repair').onclick=()=>{reset();state.glass=true;sync();};
    sync();
  }
  function interact(x,y){if(state.view==='window')throwItem(x,y);}
  window.aftertimeVehicles={state,mount,draw,interact,throwItem,shatter,reset,selectForMode};
})();
