/* Procedural perspective scenes for Stargate navigation. Coordinates are artistic,
   not surveyed bathymetry or geological data. */
(() => {
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), fract=x=>x-Math.floor(x);
  const hash=(a,b=0)=>fract(Math.sin(a*127.1+b*311.7+19.19)*43758.5453);
  const TAU=Math.PI*2, lunarHeights=new Map();
  function draw(ctx,w,h,frame,s,mode){
    if(!['submarine','underground','space','lunar'].includes(mode))return false;
    const W=960,H=540,t=frame/60,water=mode==='submarine',cave=mode==='underground',space=mode==='space',lunar=mode==='lunar';
    const travel=s.travel||0,pose=s.pose||'cockpit',view=s.view||'cinema',detail=s.detail??.65;
    const pitch=(s.pitch||0)*Math.PI/180,roll=(s.roll||0)*Math.PI/180;
    const cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    const zoom=s.zoom||1, focal=440*zoom, heading=(s.heading||0)*Math.PI/180;
    const depth=Math.max(0,-(s.altitude||0)), seed=space?271:Math.floor((s.lat+90)/5)*73+Math.floor((s.lon+180)/5);
    const cx=Math.sin(travel*.031+heading)*.45,cy=Math.sin(travel*.043)*.24;
    function project(x,y,z){
      if(pose==='chase'){z+=7;y-=1.4;}
      if(pose==='survey'){z+=4;y-=4;}
      x-=cx;y-=cy;
      if(pose==='survey'){const yy=y*.72-z*.22,zz=y*.22+z*.72;y=yy;z=zz;}
      const yy=y*cp-z*sp,zz=y*sp+z*cp;if(zz<.35)return null;
      const xx=x*cr-yy*sr,yr=x*sr+yy*cr;
      return [W*.5+focal*xx/zz,H*.49-focal*yr/zz,zz];
    }
    const poly=(pts,color,stroke)=>{if(pts.some(p=>!p))return;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.65;ctx.stroke();}};
    const line=(a,b,color,width=1)=>{if(!a||!b)return;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();};
    const dot=(p,r,col)=>{if(!p)return;ctx.fillStyle=col;ctx.beginPath();ctx.arc(p[0],p[1],clamp(r/p[2],.4,22),0,TAU);ctx.fill();};
    ctx.save();ctx.scale(w/W,h/H);
    const bg=ctx.createLinearGradient(0,0,0,H);
    const colors=lunar?['#02030a','#080b15','#181923']:water?(depth>2000?['#081423','#051323','#01060f']:depth>500?['#103449','#052237','#020914']:['#12536b','#073448','#020d20']):cave?['#1d172c','#302333','#080911']:['#020416','#090d24','#070615'];
    colors.forEach((c,i)=>bg.addColorStop(i/2,c));ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    if(lunar){
      // Continuous, seeded regolith terrain. This is a fictional surface survey.
      for(let i=0;i<310;i++){
        const x=hash(i,31)*W,y=hash(i,74)*H*.56,r=.35+hash(i,19)*1.15;
        ctx.fillStyle='rgba(204,220,246,'+(.25+hash(i,12)*.65)+')';
        ctx.fillRect(x,y,r,r);
      }
      const ex=W*.72+Math.sin(heading)*35,ey=H*.17+pitch*55,er=25;
      const rim=ctx.createRadialGradient(ex,ey,er*.85,ex,ey,er*1.27);
      rim.addColorStop(0,'#68b4ff55');rim.addColorStop(1,'#68b4ff00');
      ctx.fillStyle=rim;ctx.beginPath();ctx.arc(ex,ey,er*1.27,0,TAU);ctx.fill();
      ctx.save();ctx.beginPath();ctx.arc(ex,ey,er,0,TAU);ctx.clip();
      const globe=ctx.createRadialGradient(ex-er*.55,ey-er*.6,1,ex+er*.4,ey+er*.4,er*1.7);
      globe.addColorStop(0,'#a3e0ed');globe.addColorStop(.4,'#27659a');globe.addColorStop(1,'#09162e');
      ctx.fillStyle=globe;ctx.fillRect(ex-er,ey-er,2*er,2*er);
      for(let i=0;i<14;i++){
        ctx.fillStyle=i%3?'#a4bca788':'#e2e9e477';ctx.beginPath();
        ctx.ellipse(ex+(hash(i,8)-.5)*er*1.8,ey+(hash(i,9)-.5)*er*1.8,2+hash(i,10)*7,2+hash(i,11)*4,i,0,TAU);ctx.fill();
      }
      ctx.restore();
      const siteOffset=({tranquility:0,tycho:137,shackleton:271,storms:419})[s.lunarSite]||0;
      const noise=(x,z)=>{
        const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;
        const f=u*u*(3-2*u),g=v*v*(3-2*v);
        return (hash(a,b)*(1-f)+hash(a+1,b)*f)*(1-g)+(hash(a,b+1)*(1-f)+hash(a+1,b+1)*f)*g;
      };
      const rawHeight=(x,z)=>{
        x+=siteOffset;z+=siteOffset*.73;
        let y=(noise(x*.037,z*.037)-.5)*4.8+(noise(x*.15,z*.15)-.5)*.9+(noise(x*.65,z*.65)-.5)*.19;
        const gx=Math.floor(x/13),gz=Math.floor(z/13);
        for(let a=gx-1;a<=gx+1;a++)for(let b=gz-1;b<=gz+1;b++){
          const dx=x-(a+.18+hash(a,b)*.64)*13,dz=z-(b+.18+hash(b,a+13)*.64)*13;
          const d=Math.hypot(dx,dz)/(2+hash(a+17,b)*4);
          if(d<1.35)y+=-Math.max(0,1-d*d)*1.15+Math.exp(-Math.pow((d-1)*7,2))*.48;
        }
        return y;
      };
      const sampleHeight=(x,z)=>{
        const key=siteOffset+':'+x+':'+z;
        if(lunarHeights.has(key))return lunarHeights.get(key);
        const y=rawHeight(x,z);
        if(lunarHeights.size>30000)lunarHeights.clear();
        lunarHeights.set(key,y);return y;
      };
      const height=(x,z)=>{
        const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;
        return (sampleHeight(a,b)*(1-u)+sampleHeight(a+1,b)*u)*(1-v)
          +(sampleHeight(a,b+1)*(1-u)+sampleHeight(a+1,b+1)*u)*v;
      };
      const base=Math.floor(travel/1.6),offset=travel-base*1.6,rows=[];
      const cols=Math.round(28+detail*20),steps=Math.round(28+detail*14);
      for(let j=0;j<=steps;j++){
        const z=1+j*1.6-offset;if(z<.4){rows.push(null);continue;}
        const row=[];
        for(let k=0;k<=cols;k++){
          const x=(k-cols/2)*2.1,wx=x*Math.cos(heading)+z*Math.sin(heading);
          const wz=travel+z*Math.cos(heading)-x*Math.sin(heading);
          const y=height(wx,wz);
          row.push({p:project(x,-4.1+y,z),y,x});
        }
        rows.push(row);
      }
      for(let j=rows.length-2;j>=0;j--){
        const a=rows[j],b=rows[j+1];if(!a||!b)continue;
        for(let k=0;k<cols;k++){
          const slope=(a[k+1].y-a[k].y)*.46+(b[k].y-a[k].y)*.32;
          const light=clamp(112+slope*105-j/steps*38+hash(k,base+j)*8,38,183);
          const v=Math.round(light),col='rgb('+Math.round(v*1.03)+','+v+','+Math.round(v*.96)+')';
          poly([a[k].p,a[k+1].p,b[k+1].p,b[k].p],col,view==='signal'?'#64dedb66':col);
        }
      }
      for(let i=0;i<105*detail;i++){
        const z=2+fract(hash(i,52)-travel/65)*65,x=(hash(i,53)-.5)*52;
        const y=-4.1+height(x*Math.cos(heading)+z*Math.sin(heading),travel+z*Math.cos(heading)-x*Math.sin(heading));
        const p=project(x,y,z),r=(.12+hash(i,54)*.55);
        if(!p)continue;
        poly([project(x-r,y,z),project(x-r*.25,y+r*.7,z),project(x+r*.65,y+r*.5,z),project(x+r,y,z)],'#69635f');
        poly([project(x-r,y,z),project(x-r*.25,y+r*.7,z),project(x+r*.15,y+r*.18,z)],'#a19b93');
      }
      if(s.auto)for(let i=0;i<24;i++){
        const age=fract(t*.3+hash(i,90)),x=(hash(i,91)-.5)*3;
        dot(project(x*age,-3.7+Math.sin(age*Math.PI)*.8,3+age*8),1.8*(1-age),'#ada59a77');
      }
      if(pose==='chase'&&['astronaut','lunar_alien'].includes(s.mode)){
        {
          const alien=s.mode==='lunar_alien',z=5.5,walk=Math.sin(t*(s.auto?3:1))*.24;
          const body=project(0,-.35,z),head=project(0,.55,z);
          line(body,head,alien?'#7f9972':'#acaaa2',13);dot(head,alien?135:105,alien?'#a3b78c':'#c8c4ad');
          for(const side of [-1,1]){
            const shoulder=project(side*.24,.26,z),elbow=project(side*.53,-.14,z+side*walk),hand=project(side*.5,-.5,z+side*walk);
            line(shoulder,elbow,'#aaa69b',8);line(elbow,hand,'#d0c8b4',6);
            const knee=project(side*.19,-.79,z+side*walk),foot=project(side*.21,-1.16,z-side*walk);
            line(body,knee,'#a39e90',9);line(knee,foot,'#bcb5a4',8);
          }
        }
      }
      if(pose==='chase'&&['lunar_rover','lunar_hopper'].includes(s.mode)){
        const z=5.2,body=[project(-.8,-.65,z),project(-.55,-.05,z),project(.55,-.05,z),project(.8,-.65,z)];
        poly(body,'#a49b82','#d4c7a5');
        for(const side of [-1,1]){
          const wheel=project(side*.72,-.76,z);dot(wheel,23,'#292929');dot(wheel,11,'#8d8b80');
        }
        line(project(.15,-.05,z),project(.15,.46,z),'#c1b9a5',3);
        dot(project(.15,.46,z),12,'#d2cbb8');
      }
    }else if(space){
      // A fixed distant sky and a volume of stars give continuous forward parallax.
      ctx.save();ctx.globalCompositeOperation='screen';
      for(let i=0;i<26;i++){
        const x=W*(.08+hash(i+80,seed)*.9),y=H*(.12+hash(i+20,seed)*.75);
        const radius=55+hash(i+48,seed)*180;
        const haze=ctx.createRadialGradient(x,y,0,x,y,radius);
        haze.addColorStop(0,i%3?'#42327620':'#266c8c28');haze.addColorStop(1,'#15102a00');
        ctx.fillStyle=haze;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
      ctx.restore();
      // Planets have a shaded limb, atmospheric rim and bands.
      for(let n=0;n<3;n++){
        const x=W*(.17+hash(n,seed)*.69),y=H*(.14+hash(n+30,seed)*.55),r=22+hash(n+40,seed)*80;
        const rim=ctx.createRadialGradient(x,y,r*.92,x,y,r*1.15);
        rim.addColorStop(0,'#74caff50');rim.addColorStop(1,'#74caff00');
        ctx.fillStyle=rim;ctx.beginPath();ctx.arc(x,y,r*1.15,0,TAU);ctx.fill();
        ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.clip();
        const g=ctx.createRadialGradient(x-r*.45,y-r*.5,1,x+r*.38,y+r*.38,r*1.55);
        g.addColorStop(0,n%2?'#e6b792':'#96b9da');g.addColorStop(.43,n%2?'#925669':'#45698a');g.addColorStop(1,'#070918');
        ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
        for(let j=0;j<22;j++){
          const yy=y-r+j*r/11;ctx.strokeStyle=j%3?'#ffffff0d':'#09102d24';ctx.lineWidth=1+hash(j,n)*r*.07;
          ctx.beginPath();ctx.moveTo(x-r,yy);ctx.quadraticCurveTo(x,yy+r*.17,x+r,yy-r*.08);ctx.stroke();
        }
        ctx.restore();
        if(n===1){ctx.strokeStyle='#bf9e8b70';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,r*1.55,r*.32,-.25,0,TAU);ctx.stroke();}
      }
      // Stars occupy fixed world positions. As the pilot advances their
      // projected positions expand toward the edges of the windshield.
      const distance=travel/110,turn=(heading-Math.PI/2)*.35,ct=Math.cos(turn),st=Math.sin(turn);
      for(let i=0;i<Math.round(550+detail*950);i++){
        const x=(hash(i+8,seed)-.5)*190,y=(hash(i+12,seed)-.5)*112;
        const z=1+fract(hash(i+40,seed)-distance/100)*100;
        const xx=x*ct-z*st,zz=x*st+z*ct;
        const p=project(xx,y,zz);if(!p||p[0]<-12||p[0]>W+12||p[1]<-12||p[1]>H+12)continue;
        const light=clamp(1-zz/120,.18,1),col=i%7===0?'#f4cb9e':'#c7e6ff';
        if(zz<22&&s.auto){
          const prior=project(xx+st*.7,y,zz+ct*.7);
          line(p,prior,'rgba(167,214,255,'+(light*.55)+')',clamp(3/zz,.5,2));
        }
        dot(p,1.4+hash(i+9,seed)*5,col);
      }
    }else{
      if(cave){
        // Solid, faceted tunnel walls wrap around the camera.
        const tubes=[];
        for(let j=0;j<30;j++){
          const z=1+j*2-(travel%2),id=Math.floor(travel/2)+j;
          const ring=[];
          for(let k=0;k<=18;k++){
            const a=k/18*TAU,r=8+Math.sin(id*.47+k*.91+seed)*1.2+hash(k,id)*.55;
            ring.push(project(Math.cos(a)*r,Math.sin(a)*r*.78,z));
          }
          tubes.push(ring);
        }
        for(let j=tubes.length-2;j>=0;j--)for(let k=0;k<18;k++){
          const v=hash(k+seed,Math.floor(travel/2)+j),fog=j/30;
          const light=clamp(.22+v*.26+Math.sin(k*.7)*.09-fog*.12,0,1);
          const rgb=[34+light*109,27+light*78,42+light*91];
          poly([tubes[j][k],tubes[j][k+1],tubes[j+1][k+1],tubes[j+1][k]],
            'rgb('+rgb.map(Math.round).join(',')+')',view==='signal'?'#60d9df55':null);
        }
      }
      // Perspective mesh, lit by an off-axis light, fades into the distance.
      const base=Math.floor(travel/2),offset=travel-base*2;
      const height=(x,z)=>Math.sin(x*.49+z*.19+seed)*.8+Math.cos(x*.27-z*.37)*.6+Math.sin(x*1.17+z*.71)*.25;
      const rows=[];
      for(let j=0;j<=26;j++){
        const z=1+j*2-offset;if(z<.4){rows.push(null);continue;}
        const row=[];
        for(let k=0;k<=18;k++){
          const x=(k-9)*2.2,hh=height(x,z+travel);
          row.push(project(x,-3.8+hh*(water?.85:1.1),z));
        }
        rows.push(row);
      }
      for(let j=rows.length-2;j>=0;j--){
        const a=rows[j],b=rows[j+1];if(!a||!b)continue;
        for(let k=0;k<18;k++){
          const light=hash(k+seed,base+j)*.13+Math.sin(k*.8+(base+j)*.5)*.08;
          const fog=j/27, v=clamp(.37+light-fog*.22,0,1);
          const rgb=water?[28+v*38,58+v*100,70+v*100]:[65+v*85,49+v*64,63+v*75];
          poly([a[k],a[k+1],b[k+1],b[k]],'rgb('+rgb.map(Math.round).join(',')+')',view==='signal'?'#60d9df55':null);
        }
      }
      if(cave){
        // Rock arches and ceiling strata advance through the camera.
        for(let j=20;j>=0;j--){
          const z=2+j*3-(travel%3);if(z<.5)continue;
          const id=Math.floor(travel/3)+j;
          const ring=[];
          for(let k=0;k<=12;k++){
            const a=Math.PI*k/12,rr=8+hash(k,id+seed)*2;
            ring.push(project(Math.cos(a)*rr,-4+Math.sin(a)*rr*.95,z));
          }
          for(let k=0;k<12;k++)line(ring[k],ring[k+1],view==='signal'?'#6fd7d5aa':'#785f70'+(j<8?'bb':'55'),2+(20-j)*.19);
        }
      }
      const count=Math.round(90+detail*190);
      const objects=[];
      for(let i=0;i<count;i++){
        const z=1+fract(hash(i+3,seed)-travel/54)*54;
        const x=(hash(i+7,seed)-.5)*32,y=-3.2+height(x,z+travel)*.6;
        objects.push({i,z,x,y});
      }
      objects.sort((a,b)=>b.z-a.z);
      for(const {i,z,x,y} of objects){
        if(water){
          // Curved branching coral with a lit edge and translucent tips.
          const ht=.7+hash(i+12,seed)*2.6,sway=Math.sin(t*.8+i)*.24;
          const root=project(x,y,z),tip=project(x+sway,y+ht,z);
          if(!root||!tip)continue;
          const col=i%3?'#327e72':'#a36c92',hi=i%3?'#68b49c':'#e4a9c2';
          line(root,tip,col,clamp(14/z,1,6));
          for(let k=0;k<4;k++){
            const sign=k%2?-1:1,at=.3+k*.15;
            const a=project(x+sway*at,y+ht*at,z),b=project(x+sign*(.22+k*.10)+sway,y+ht*(at+.25),z);
            line(a,b,col,clamp(10/z,1,4));dot(b,5,hi);
          }
          dot(tip,7,hi);
        }else{
          const ht=.4+hash(i+18,seed)*2.1,basep=project(x,y,z),tip=project(x+.12,y+ht,z);
          const l=project(x-.36,y+ht*.62,z),r=project(x+.35,y+ht*.6,z),mid=project(x,y+ht*.65,z);
          poly([basep,l,tip,mid],'#867ca5');poly([basep,mid,tip,r],'#4f517b');
        }
      }
      if(water)for(let i=0;i<180*detail;i++){
        const z=2+fract(hash(i+55,seed)-travel/48)*48;
        const y=(hash(i+21,seed)-.5)*16+Math.sin(t*.4+i)*.15;
        dot(project((hash(i+91,seed)-.5)*27,y,z),2+hash(i+8,seed)*8,i%5?'#84d3d680':'#b7fff2');
      }
      if(water){
        // Soft sun shafts fade with depth and drift across the water column.
        if(depth<2000){
          ctx.save();ctx.globalCompositeOperation='screen';
          for(let i=0;i<8;i++){
            const x=hash(i+80,seed)*W+Math.sin(t*.2+i)*18;
            const g=ctx.createLinearGradient(x,0,x+90,H*.85);
            g.addColorStop(0,'#7fdbdf24');g.addColorStop(.7,'#48a9bb09');g.addColorStop(1,'#48a9bb00');
            poly([[x-9,0,1],[x+12,0,1],[x+150,H*.9,1],[x+54,H*.9,1]],g);
          }
          ctx.restore();
        }
        // A school of small fish, moving in coordinated paths.
        for(let i=0;i<24*detail;i++){
          const z=12+hash(i+41,seed)*19,xx=Math.sin(t*.3+i*.08)*7+(hash(i+19,seed)-.5)*5;
          const yy=1.5+Math.sin(i*.5)*.8+hash(i+30,seed)*.8,p=project(xx,yy,z);
          if(!p)continue;
          const r=clamp(24/z,1,5);ctx.fillStyle=i%3?'#80b7c0aa':'#a9d2ceaa';
          ctx.beginPath();ctx.ellipse(p[0],p[1],r*1.7,r*.55,0,0,TAU);ctx.fill();
          poly([[p[0]-r*1.4,p[1],1],[p[0]-r*2.5,p[1]-r*.7,1],[p[0]-r*2.5,p[1]+r*.7,1]],'#80b7c0aa');
        }
        const haze=ctx.createLinearGradient(0,0,W,H*.65);haze.addColorStop(0,'#93f1e52a');haze.addColorStop(.5,'#5dc5dd08');haze.addColorStop(1,'#5dc5dd00');
        ctx.fillStyle=haze;ctx.fillRect(0,0,W,H);
      }
    }
    if(pose==='chase'&&!lunar){
      // An articulated survey pilot, with pose driven by travel and time.
      const a=Math.sin(t*2)*.24, z=5.4;
      const body=project(0,-.2,z),head=project(0,.75,z);
      line(body,head,'#91a8b5',12);dot(head,95,'#b9d4da');
      for(const side of [-1,1]){
        const shoulder=project(side*.27,.42,z),elbow=project(side*(.62+a),.04,z+.15),hand=project(side*(.75+a),-.35,z+.2);
        line(shoulder,elbow,'#6e8c9e',8);line(elbow,hand,'#a1b8c6',6);
        const knee=project(side*.2,-.78,z+side*a),foot=project(side*.24,-1.15,z+side*a);
        line(body,knee,'#667c8d',9);line(knee,foot,'#a1b8c6',7);
      }
    }
    if(view!=='cinema'){
      ctx.save();ctx.strokeStyle=view==='signal'?'#66f3d9aa':'#c8e2e6a0';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=1;
      if(view==='signal'){
        for(let i=0;i<7;i++){ctx.beginPath();ctx.ellipse(W/2,H/2,30+i*54,12+i*27,0,0,TAU);ctx.stroke();}
        const y=(t*55)%H;ctx.fillStyle='#58e2d72a';ctx.fillRect(0,y,W,2);
      }else{
        for(let i=0;i<12;i++){const x=32+i*80;ctx.beginPath();ctx.moveTo(x,H-30);ctx.lineTo(x,H-(i%3?24:18));ctx.stroke();}
        ctx.strokeRect(W*.38,H*.3,W*.24,H*.36);
      }
      ctx.font='13px monospace';ctx.fillText((lunar?'LUNAR SURVEY':water?'BATHYMETRY':cave?'GEOLOGICAL':'ASTRONOMICAL')+' / '+view.toUpperCase(),24,28);
      ctx.fillText((lunar?'LUNAR REGOLITH':'DEPTH '+Math.round(depth)+' M')+'  /  PITCH '+Math.round(s.pitch||0)+'°',24,H-42);
      ctx.restore();
    }
    ctx.restore();return true;
  }
  window.aftertimeExploration={draw};
})();
