/* Recovered navigation optics for underwater and subterranean travel. */
(() => {
  'use strict';
  const forms={
    diver:['#293c48','#78b9c0','DIVER OPTICS'],mermaid:['#397b85','#b7cfac','PELAGIC OPTICS'],
    shark:['#667d89','#b4c9c8','PREDATOR OPTICS'],whale:['#394b67','#8da2b9','ACOUSTIC OPTICS'],
    squid:['#79657c','#d4a7bd','CEPHALOPOD OPTICS'],sea_dragon:['#426e65','#b5ca92','XENOPELAGIC OPTICS'],
    mole:['#594c4a','#c3a995','SUBSURFACE OPTICS'],earth_worm:['#866c69','#ceb3a1','SEISMIC OPTICS'],
    crystal_wyrm:['#62527f','#c0a6e5','CRYSTALLINE OPTICS']
  };
  function draw(c,w,h,frame,s){
    const f=forms[s.mode];if(!f)return;
    const [base,light,label]=f,W=960,H=540,t=frame/60,swim=Math.sin(t*2.4),follow=s.pose!=='cockpit';
    const water=['diver','mermaid','shark','whale','squid','sea_dragon'].includes(s.mode);
    const creature=s.perspective==='creature';
    function poly(pts,col,stroke){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.3;c.stroke();}}
    function line(pts,col,width){c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
    function oval(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
    const finish=()=>{c.restore();};
    c.save();c.scale(w/W,h/H);
    if(follow){
      const x=W/2,y=H*(s.pose==='survey'?.56:.66);
      c.translate(x,y);c.scale(s.pose==='survey'?.7:1,s.pose==='survey'?.7:1);
      if(s.mode==='earth_worm'||s.mode==='crystal_wyrm'){
        for(let j=12;j>=0;j--){
          const yy=j*7,xx=Math.sin(j*.45+t*2)*j*.8,r=18-j*.8;
          oval(xx,yy,r,r*.78,base);c.strokeStyle=light;c.lineWidth=1.3;c.beginPath();c.ellipse(xx,yy,r,r*.78,0,0,Math.PI);c.stroke();
          if(s.mode==='crystal_wyrm'&&j%2===0)poly([[xx-5,yy],[xx,yy-12],[xx+5,yy]],light);
        }
        oval(0,-6,20,19,base);
      }else if(s.mode==='squid'){
        for(let i=0;i<10;i++){
          const a=(i-4.5)*7;
          line([[a*.3,5],[a*.7,29],[a+swim*9,49],[a*1.3+swim*17,74]],base,4);
        }
        poly([[0,-62],[-22,-16],[-13,17],[13,17],[22,-16]],base,light);
        oval(-10,0,5,6,light);oval(10,0,5,6,light);
      }else if(s.mode==='mermaid'){
        poly([[-12,6],[-17,32],[-8+swim*5,63],[0,75],[10+swim*6,44],[13,8]],base,light);
        poly([[0,69],[-28,82+swim*4],[-15,65],[0,75],[15,65],[28,82-swim*4]],base,light);
        oval(0,-10,14,23,base);oval(0,-35,12,14,light);
        oval(0,-39,14,13,base);
        for(const side of [-1,1])line([[side*11,-35],[side*22,-14],[side*18,7]],base,6);
      }else{
        if(s.mode!=='diver'){
          poly([[-16,20],[-14,52],[0,72],[14,52],[16,20]],base,light);
          poly([[0,69],[-31,76+swim*6],[-13,87],[0,79],[13,87],[31,76-swim*6]],base,light);
        }
        oval(0,0,s.mode==='diver'?15:26,s.mode==='diver'?39:48,base);oval(0,-32,16,19,light);
        if(water&&s.mode!=='diver'){
          for(const side of [-1,1])poly([[side*14,-8],[side*49,15+swim*5],[side*20,12]],base,light);
          if(s.mode==='shark')poly([[-4,0],[0,-23],[6,0]],light);
          if(s.mode==='sea_dragon')for(let j=0;j<5;j++)poly([[-5,j*8],[0,j*8-10],[5,j*8]],light);
        }
        if(s.mode==='diver'){oval(0,1,12,27,'#9eaa9e');line([[-20,-7],[-35,18],[-29,33]],base,7);line([[20,-7],[35,18],[29,33]],base,7);}
        if(s.mode==='mole')for(const side of [-1,1])poly([[side*10,-12],[side*31,0],[side*25,19],[side*13,12]],light);
      }
      return finish();
    }
    if(s.mode==='diver'){
      // Mask edges remain open in the center so the scene stays visible.
      for(const side of [0,1]){
        const X=x=>side?W-x:x;
        poly([[X(0),0],[X(90),0],[X(28),55],[X(18),H*.77],[X(100),H],[X(0),H]],'#111f27','#64848c');
      }
      poly([[0,0],[W,0],[W,10],[W*.68,20],[W*.5,12],[W*.32,20],[0,10]],'#14252d',light);
      poly([[0,H],[W*.38,H],[W*.47,H*.94],[W*.53,H*.94],[W*.62,H],[W,H]],'#152831',base);
    }else if(s.mode==='shark'||s.mode==='whale'||s.mode==='sea_dragon'){
      const span=s.mode==='whale'?180:130;
      for(const side of [0,1]){
        const X=x=>side?W-x:x;
        poly([[X(0),H],[X(0),H*.69],[X(span*.5),H*.80+swim*9],[X(span*1.6),H*.96],[X(span),H]],base,light);
      }
      oval(W/2,H*1.10,145,83,base);
    }else if(s.mode==='mermaid'){
      for(let i=0;i<10;i++){
        const x=W*.5+(i-4.5)*9;
        line([[x,H],[x+swim*13,H*.94],[x+swim*26,H*.88]],i%2?base:light,3);
      }
    }else if(s.mode==='squid'||s.mode==='earth_worm'||s.mode==='crystal_wyrm'){
      for(let i=0;i<6;i++){
        const side=i<3?-1:1,j=i%3,x=side<0?0:W;
        const a=x-side*(35+j*20),b=x-side*(75+j*40);
        line([[x,H],[a,H*(.86+j*.025)+swim*8],[b,H*(.8+j*.04)-swim*8]],base,13-j*2);
        line([[a,H*(.86+j*.025)+swim*8],[b,H*(.8+j*.04)-swim*8]],light,2);
      }
    }else if(s.mode==='mole'){
      for(const side of [0,1]){
        const X=x=>side?W-x:x;
        poly([[X(0),H],[X(0),H*.77],[X(55),H*.70+swim*8],[X(130),H*.9],[X(180),H]],base,light);
        for(let j=0;j<3;j++)poly([[X(38+j*22),H*.79],[X(51+j*22),H*.74],[X(61+j*22),H*.85]],light);
      }
    }
    if(s.view!=='cinema'){
      c.font='11px monospace';c.fillStyle=light;c.fillText('AT / RECOVERED NAV ARRAY',18,H-18);
      c.textAlign='right';c.fillText(label+' / '+(water?'BATHYMETRIC':'SEISMIC'),W-18,H-18);
    }
    c.restore();
  }
  window.aftertimeAquatic={draw};
})();
