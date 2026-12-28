(() => {
  'use strict';
  const families={
    Geometry:['Circle','Concentric rings','Arc','Ellipse','Triangle','Square','Hexagon','Star','Diamond','Cross','Grid','Spiral'],
    Volume:['Cube','Wire sphere','Torus','Pyramid','Octahedron','Helix','Lattice'],
    Motion:['Arrow','Chevron','Dash','Speed lines','Swish','Ribbon','Wave','Orbit','Impact','Firework','Spark','Splash'],
    Symbols:['Map marker','Target','Speech bubble','Bracket','Signal bars','Sunburst','Glyph','Music note','Bubble','Circuit'],
    Archive:['Human skeleton','Hourglass','Astrolabe','Camera obscura','Instrument bench','Tesla coil','Alien tablet','Fossil fern']
  };
  const names=Object.values(families).flat();
  const state={layers:[{shape:'Concentric rings',enabled:false},{shape:'Cube',enabled:false},{shape:'Spark',enabled:false}],
    count:.25,scale:.35,speed:.4,rotation:.3,opacity:.7,hue:.5,blend:'screen',react:true};
  const tau=Math.PI*2,rand=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
  function shape(c,name,t){
    const path=(pts,close=false)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();c.stroke();};
    const ellipse=(x,y,rx,ry,a=0,b=tau)=>{c.beginPath();c.ellipse(x,y,Math.abs(rx)||.01,Math.abs(ry)||.01,0,a,b);c.stroke();};
    const poly=(n,r=1,inner=1)=>{const pts=[];for(let j=0;j<n*(inner===1?1:2);j++){const a=j*tau/(n*(inner===1?1:2))-Math.PI/2,rr=inner!==1&&j%2?r*inner:r;pts.push([Math.cos(a)*rr,Math.sin(a)*rr]);}path(pts,true);};
    const line=(x,y,xx,yy)=>path([[x,y],[xx,yy]]);
    const curve=(fn,steps=70)=>{c.beginPath();for(let i=0;i<=steps;i++){const [x,y]=fn(i/steps);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();};
    switch(name){
      case 'Circle':ellipse(0,0,.9,.9);break;
      case 'Concentric rings':for(let i=1;i<=4;i++)ellipse(0,0,i*.23,i*.23);break;
      case 'Arc':for(let i=0;i<3;i++)ellipse(0,0,.5+i*.2,.5+i*.2,t,t+Math.PI*1.2);break;
      case 'Ellipse':ellipse(0,0,1,.48);break;
      case 'Triangle':poly(3);break;case 'Square':poly(4);break;case 'Hexagon':poly(6);break;
      case 'Star':poly(5,1,.42);break;case 'Diamond':path([[0,-1],[.65,0],[0,1],[-.65,0]],true);break;
      case 'Cross':line(-.9,0,.9,0);line(0,-.9,0,.9);break;
      case 'Grid':for(let i=-2;i<=2;i++){line(i*.35,-.7,i*.35,.7);line(-.7,i*.35,.7,i*.35);}break;
      case 'Spiral':curve(q=>[q*Math.cos(q*18+t),q*Math.sin(q*18+t)]);break;
      case 'Cube':case 'Pyramid':case 'Octahedron':{
        const a=name==='Cube'?[[-.65,-.65],[.35,-.65],[.35,.35],[-.65,.35]]:name==='Pyramid'?[[0,-1],[.9,.55],[0,.85],[-.9,.55]]:[[0,-1],[.9,0],[0,1],[-.9,0]];
        if(name==='Cube'){const b=a.map(([x,y])=>[x+.42,y+.42]);path(a,true);path(b,true);a.forEach(([x,y],i)=>line(x,y,...b[i]));}
        else{path(a,true);a.forEach(([x,y])=>line(x,y,0,name==='Pyramid'?.3:0));}break;}
      case 'Wire sphere':for(let i=1;i<=4;i++){ellipse(0,0,i*.2,.92);ellipse(0,0,.92,i*.2);}break;
      case 'Torus':for(let i=0;i<12;i++){const a=i*tau/12;ellipse(Math.cos(a)*.55,Math.sin(a)*.35,.35,.27);}break;
      case 'Helix':curve(q=>[Math.cos(q*20+t)*.65,q*1.8-.9]);break;
      case 'Lattice':for(let i=-3;i<=3;i++){line(-.8,i*.22,.8,i*.22+.3);line(i*.22,-.8,i*.22+.3,.8);}break;
      case 'Arrow':path([[-1,-.25],[.15,-.25],[.15,-.7],[1,0],[.15,.7],[.15,.25],[-1,.25]],true);break;
      case 'Chevron':for(let i=0;i<3;i++)path([[-.9+i*.48,-.7],[-.3+i*.48,0],[-.9+i*.48,.7]]);break;
      case 'Dash':line(-.9,0,.9,0);break;
      case 'Speed lines':for(let i=0;i<7;i++)line(-1+rand(i)*.5,(i-3)*.22,.3+rand(i+9)*.7,(i-3)*.22);break;
      case 'Swish':curve(q=>[q*2-1,Math.sin(q*Math.PI)*.55-.3]);break;
      case 'Ribbon':for(let i=0;i<3;i++)curve(q=>[q*2-1,Math.sin(q*7+t+i*.35)*.48+(i-1)*.15]);break;
      case 'Wave':curve(q=>[q*2-1,Math.sin(q*14+t)*.6]);break;
      case 'Orbit':ellipse(0,0,.96,.42);ellipse(Math.cos(t)*.92,Math.sin(t)*.4,.12,.12);break;
      case 'Impact':case 'Firework':case 'Spark':case 'Sunburst':{
        const n=name==='Spark'?8:name==='Impact'?12:20;for(let i=0;i<n;i++){const a=i*tau/n,r=.65+rand(i+8)*.35;line(Math.cos(a)*.18,Math.sin(a)*.18,Math.cos(a)*r,Math.sin(a)*r);}break;}
      case 'Splash':case 'Bubble':for(let i=0;i<8;i++){const a=i*tau/8;ellipse(Math.cos(a)*.64,Math.sin(a)*.64,.08+rand(i)*.14,.08+rand(i)*.14);}break;
      case 'Map marker':ellipse(0,-.27,.4,.4);path([[-.37,-.05],[0,.92],[.37,-.05]]);ellipse(0,-.27,.14,.14);break;
      case 'Target':ellipse(0,0,.7,.7);ellipse(0,0,.3,.3);line(-1,0,1,0);line(0,-1,0,1);break;
      case 'Speech bubble':ellipse(0,-.1,.92,.6);path([[-.45,.4],[-.7,.88],[-.1,.5]]);break;
      case 'Bracket':path([[-.45,-.9],[-.9,-.9],[-.9,.9],[-.45,.9]]);path([[.45,-.9],[.9,-.9],[.9,.9],[.45,.9]]);break;
      case 'Signal bars':for(let i=0;i<5;i++)line(-.8+i*.4,.8,-.8+i*.4,.8-i*.38);break;
      case 'Glyph':poly(6);line(-.65,.5,0,-.65);line(0,-.65,.65,.5);line(-.4,.05,.4,.05);break;
      case 'Music note':ellipse(-.35,.55,.4,.23);path([[.04,.5],[.04,-.9],[.8,-.6],[.8,-.2],[.04,-.45]]);break;
      case 'Circuit':path([[-1,.6],[-.4,.6],[-.4,-.3],[.4,-.3],[.4,-.8],[.9,-.8]]);ellipse(-.85,.6,.13,.13);ellipse(.9,-.8,.13,.13);break;
      case 'Human skeleton':{
        ellipse(0,-.78,.22,.19);path([[-.18,-.68],[-.16,-.49],[.16,-.49],[.18,-.68]]);
        line(0,-.49,0,.45);for(let i=0;i<6;i++){const y=-.38+i*.13,wide=.25+i*.045;
          curve(q=>[-wide*q,y-.18*Math.sin(q*Math.PI)],24);curve(q=>[wide*q,y-.18*Math.sin(q*Math.PI)],24);}
        for(let i=0;i<7;i++)ellipse(0,-.42+i*.13,.045,.04);
        path([[-.38,.52],[-.22,.36],[0,.41],[.22,.36],[.38,.52],[.2,.68],[0,.63],[-.2,.68]],true);
        line(-.29,-.26,-.68,.11);line(.29,-.26,.68,.11);line(-.68,.11,-.8,.54);line(.68,.11,.8,.54);
        line(-.15,.63,-.31,.91);line(.15,.63,.31,.91);line(-.31,.91,-.43,1);line(.31,.91,.43,1);break;
      }
      case 'Hourglass':
        path([[-.65,-.92],[.65,-.92],[.65,-.75],[.12,-.08],[.65,.75],[.65,.92],[-.65,.92],[-.65,.75],[-.12,-.08],[-.65,-.75]],true);
        line(-.55,-.75,.55,-.75);line(-.55,.75,.55,.75);path([[-.36,-.55],[.36,-.55],[.1,-.13],[-.1,-.13]],true);
        path([[-.1,.02],[.1,.02],[.39,.55],[-.39,.55]],true);line(-.09,-.04,.09,-.04);break;
      case 'Astrolabe':
        ellipse(0,0,.88,.88);ellipse(0,0,.69,.69);ellipse(0,0,.32,.32);ellipse(0,0,.08,.08);
        for(let i=0;i<12;i++){const a=i*tau/12;line(Math.cos(a)*.34,Math.sin(a)*.34,Math.cos(a)*.82,Math.sin(a)*.82);}
        ellipse(0,0,.52,.52,-.7,2.2);line(0,0,.58,-.58);line(-.75,0,.75,0);break;
      case 'Camera obscura':
        path([[-.9,-.58],[.48,-.58],[.48,.58],[-.9,.58]],true);path([[.48,-.42],[.75,-.42],[.75,.42],[.48,.42]],true);
        ellipse(.57,0,.12,.25);ellipse(.75,0,.18,.34);line(-.7,-.38,-.34,-.1);line(-.7,.38,-.34,.1);
        path([[-.34,-.1],[.15,-.28],[.15,.28],[-.34,.1]],true);line(-.34,0,.15,0);break;
      case 'Instrument bench':
        path([[-.9,.45],[-.75,.45],[-.75,-.58],[.75,-.58],[.75,.45],[.9,.45]],true);
        line(-.75,-.1,.75,-.1);for(let i=0;i<7;i++){const x=-.6+i*.2;ellipse(x,-.34,.055,.055);line(x,.02,x,.25);}
        curve(q=>[-.52+q*1.05,.72-Math.sin(q*Math.PI)*.25]);
        path([[-.65,.82],[-.55,.61],[-.36,.48],[-.23,.51],[-.2,.65],[-.31,.72],[-.49,.69]]);
        path([[.65,.82],[.55,.61],[.36,.48],[.23,.51],[.2,.65],[.31,.72],[.49,.69]]);break;
      case 'Tesla coil':
        path([[-.68,.82],[.68,.82],[.56,.57],[-.56,.57]],true);ellipse(0,.47,.5,.1);ellipse(0,.32,.4,.09);
        for(let i=0;i<6;i++){const y=.22-i*.14,rx=.38-i*.045;ellipse(0,y,rx,.09);}
        line(0,-.68,0,-.04);line(-.2,-.7,.2,-.7);
        curve(q=>[-.05+q*.5,-.22-Math.sin(q*Math.PI*4+t)*.13],32);
        curve(q=>[.05-q*.4,-.12-Math.sin(q*Math.PI*3-t)*.16],32);
        line(.05,-.12,.6,-.55);line(.05,-.12,-.56,-.49);line(0,-.1,.28,-.88);break;
      case 'Alien tablet':
        path([[-.72,-.92],[.56,-.92],[.82,-.64],[.82,.74],[.58,.92],[-.72,.92]],true);
        ellipse(0,-.2,.42,.42);ellipse(0,-.2,.19,.19);path([[-.3,-.2],[0,-.52],[.3,-.2],[0,.12]],true);
        line(-.48,.48,.48,.48);line(-.38,.63,.38,.63);line(-.28,.77,.28,.77);
        line(-.54,-.7,-.35,-.7);line(.34,-.7,.55,-.7);break;
      case 'Fossil fern':
        curve(q=>[0,q*1.75-.85]);
        for(let i=0;i<8;i++){const q=i/8,y=q*1.45-.7,wide=.18+q*.36;
          curve(u=>[-u*wide,y+Math.sin(u*Math.PI)*.2],18);curve(u=>[u*wide,y+Math.sin(u*Math.PI)*.2],18);
          line(-wide,y+.2,0,y);line(wide,y+.2,0,y);
        }break;
    }
  }
  function draw(c,w,h,{frame=0,hue=180,energy=0}={}){
    const time=frame/60*(.1+state.speed*2),e=state.react?Math.max(0,Math.min(1,energy)):0;
    c.save();c.globalCompositeOperation=state.blend;c.globalAlpha=state.opacity;
    for(let layer=0;layer<state.layers.length;layer++){
      const l=state.layers[layer];if(!l.enabled)continue;
      const count=1+Math.round(state.count*23);
      for(let i=0;i<count;i++){
        const seed=i+layer*113, x=((rand(seed+1)*w+time*w*.025*(rand(seed+4)-.5))%w+w)%w;
        const y=((rand(seed+21)*h+Math.sin(time*.7+seed)*h*.035)%h+h)%h;
        const size=Math.min(w,h)*(.012+state.scale*.13)*(.55+rand(seed+38)*.7)*(1+e*.45);
        c.save();c.translate(x,y);c.rotate(time*(state.rotation-.5)*2+rand(seed+6)*tau);
        c.scale(size,size);c.lineWidth=Math.max(.012,1.4/size);
        c.strokeStyle='hsl('+((hue+(state.hue-.5)*300+layer*42+rand(seed+2)*18+360)%360)+' 82% 67%)';
        shape(c,l.shape,time);c.restore();
      }
    }
    c.restore();
  }
  function mount(root){if(!root)return;
    function select(label,groups,value,change){const l=document.createElement('label');l.textContent=label;const s=document.createElement('select');
      for(const [g,items] of groups){const opt=document.createElement('optgroup');opt.label=g;for(const n of items){const o=document.createElement('option');o.value=n;o.textContent=n;opt.append(o);}s.append(opt);}
      s.value=value;s.onchange=()=>change(s.value);l.append(s);root.append(l);return s;}
    const groups=Object.entries(families);
    state.layers.forEach((layer,i)=>{const row=document.createElement('div');row.className='shape-row';root.append(row);
      const check=document.createElement('input');check.type='checkbox';check.checked=layer.enabled;check.dataset.shapeEnabled=String(i);check.setAttribute('aria-label','Enable shape layer '+(i+1));check.onchange=()=>layer.enabled=check.checked;row.append(check);
      const holder=document.createElement('div');row.append(holder);
      const old=root;const label=document.createElement('label');label.textContent='LAYER '+(i+1);holder.append(label);
      const s=document.createElement('select');s.dataset.shapeLayer=String(i);for(const [g,items] of groups){const opt=document.createElement('optgroup');opt.label=g;for(const n of items){const o=document.createElement('option');o.value=n;o.textContent=n;opt.append(o);}s.append(opt);}s.value=layer.shape;s.onchange=()=>layer.shape=s.value;label.append(s);
    });
    for(const key of ['count','scale','speed','rotation','opacity','hue']){
      const l=document.createElement('label');l.textContent=key.toUpperCase();const i=document.createElement('input');i.dataset.shapeSetting=key;i.type='range';i.min=0;i.max=1;i.step=.01;i.value=state[key];i.oninput=()=>state[key]=Number(i.value);l.append(i);root.append(l);
    }
    select('BLEND',[['Blend',['screen','source-over','lighter','difference','multiply']]],state.blend,v=>state.blend=v);
    const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=state.react;i.onchange=()=>state.react=i.checked;l.append(i,document.createTextNode('AUDIO REACT'));root.append(l);
  }
  function randomize(){
    const selected=Math.floor(Math.random()*state.layers.length);
    state.layers.forEach((layer,i)=>{layer.shape=names[Math.floor(Math.random()*names.length)];layer.enabled=i===selected||Math.random()<.38;});
    state.count=.08+Math.random()*.4;state.scale=.24+Math.random()*.52;state.speed=.16+Math.random()*.58;
    state.rotation=.28+Math.random()*.44;state.opacity=.24+Math.random()*.4;state.hue=Math.random();
    state.blend=['screen','source-over','lighter'][Math.floor(Math.random()*3)];state.react=true;
    document.querySelectorAll('[data-shape-enabled]').forEach(el=>el.checked=state.layers[Number(el.dataset.shapeEnabled)]?.enabled||false);
    document.querySelectorAll('[data-shape-layer]').forEach(el=>el.value=state.layers[Number(el.dataset.shapeLayer)]?.shape||'Glyph');
    document.querySelectorAll('[data-shape-setting]').forEach(el=>el.value=state[el.dataset.shapeSetting]);
  }
  window.aftertimeShapes={draw,mount,names,families,state,randomize};
})();
