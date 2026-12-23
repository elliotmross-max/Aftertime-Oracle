(() => {
  'use strict';
  const families={
    Geometry:['Circle','Concentric rings','Arc','Ellipse','Triangle','Square','Hexagon','Star','Diamond','Cross','Grid','Spiral'],
    Volume:['Cube','Wire sphere','Torus','Pyramid','Octahedron','Helix','Lattice'],
    Motion:['Arrow','Chevron','Dash','Speed lines','Swish','Ribbon','Wave','Orbit','Impact','Firework','Spark','Splash'],
    Symbols:['Map marker','Target','Speech bubble','Bracket','Signal bars','Sunburst','Glyph','Music note','Bubble','Circuit']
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
      const check=document.createElement('input');check.type='checkbox';check.checked=layer.enabled;check.setAttribute('aria-label','Enable shape layer '+(i+1));check.onchange=()=>layer.enabled=check.checked;row.append(check);
      const holder=document.createElement('div');row.append(holder);
      const old=root;const label=document.createElement('label');label.textContent='LAYER '+(i+1);holder.append(label);
      const s=document.createElement('select');for(const [g,items] of groups){const opt=document.createElement('optgroup');opt.label=g;for(const n of items){const o=document.createElement('option');o.value=n;o.textContent=n;opt.append(o);}s.append(opt);}s.value=layer.shape;s.onchange=()=>layer.shape=s.value;label.append(s);
    });
    for(const key of ['count','scale','speed','rotation','opacity','hue']){
      const l=document.createElement('label');l.textContent=key.toUpperCase();const i=document.createElement('input');i.type='range';i.min=0;i.max=1;i.step=.01;i.value=state[key];i.oninput=()=>state[key]=Number(i.value);l.append(i);root.append(l);
    }
    select('BLEND',[['Blend',['screen','source-over','lighter','difference','multiply']]],state.blend,v=>state.blend=v);
    const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=state.react;i.onchange=()=>state.react=i.checked;l.append(i,document.createTextNode('AUDIO REACT'));root.append(l);
  }
  window.aftertimeShapes={draw,mount,names};
})();
