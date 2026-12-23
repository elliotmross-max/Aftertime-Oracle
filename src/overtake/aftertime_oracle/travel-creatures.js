/* First-person and follow-camera creature and carriage overlays for Travel. */
(() => {
  'use strict';
  const animals={
    bird:{base:'#4d6072',light:'#b2bdc0',dark:'#263744',wing:true},
    dragon:{base:'#486b57',light:'#b0ac75',dark:'#263d36',wing:true},
    griffin:{base:'#89633e',light:'#d2b787',dark:'#493928',wing:true},
    sky_manta:{base:'#557c83',light:'#a1c6c6',dark:'#27484f',wing:true},
    horse:{base:'#805136',light:'#c59b70',dark:'#392c28'},
    mule:{base:'#726658',light:'#b2a394',dark:'#383330'},
    camel:{base:'#a27b4f',light:'#d4b783',dark:'#594735'},
    elephant:{base:'#626d70',light:'#9da6a3',dark:'#343e42'}
  };
  function draw(c,w,h,frame,s){
    const carriage=['wagon','stagecoach','steam_carriage'].includes(s.mode);
    const d=animals[carriage?'horse':s.mode];if(!d)return;
    const W=960,H=540,t=frame/60,beat=Math.sin(t*(d.wing?4:6)),sway=Math.sin(t*2.8)*5;
    const animal=s.perspective==='creature'&&!carriage,follow=s.pose==='chase'||s.pose==='survey';
    function poly(p,fill,stroke){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
    function line(p,col,width){c.strokeStyle=col;c.lineWidth=width;c.lineJoin='round';c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
    function oval(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
    function surface(x,y,rx,ry){
      const g=c.createRadialGradient(x-rx*.3,y-ry*.5,2,x,y,Math.max(rx,ry));
      g.addColorStop(0,d.light);g.addColorStop(.48,d.base);g.addColorStop(1,d.dark);oval(x,y,rx,ry,g);
    }
    c.save();c.scale(w/W,h/H);c.translate(sway*(s.pose==='survey'?.3:1),beat*2);
    if(carriage){
      // Harnessed team ahead of the wagon.
      for(const side of [-1,1]){
        const x=W/2+side*42,y=H*.70;
        surface(x,y,22,38);surface(x+side*5,y-34,11,22);
        poly([[x-9,y-48],[x-10,y-64],[x-3,y-52]],d.dark);
        poly([[x+4,y-51],[x+10,y-63],[x+12,y-48]],d.dark);
        for(const a of [-1,1])line([[x+a*13,y+18],[x+a*15,y+47+a*beat*5],[x+a*20,y+62]],d.dark,5);
        line([[x-16,y-10],[x+16,y-10]],'#302820',4);
        line([[x,y+24],[W/2+side*105,H*.96]],'#65503a',4);
      }
      const wood=c.createLinearGradient(0,H*.83,0,H);wood.addColorStop(0,'#80613e');wood.addColorStop(1,'#30251c');
      poly([[0,H],[0,H*.93],[W*.24,H*.86],[W*.76,H*.86],[W,H*.93],[W,H]],wood,'#b69965');
      if(s.mode==='stagecoach')for(const x of [0,W]){
        const sign=x? -1:1;poly([[x,0],[x+sign*34,0],[x+sign*42,H],[x,H]],'#493525','#a08254');
      }
      line([[W*.4,H*.91],[W*.46,H*.74],[W*.49,H*.65]],'#97744b',2);
      line([[W*.6,H*.91],[W*.54,H*.74],[W*.51,H*.65]],'#97744b',2);
    }else if(follow){
      const x=W/2,y=H*(s.pose==='survey'?.57:.69),scale=s.pose==='survey'?.72:1;
      c.translate(x,y);c.scale(scale,scale);
      if(d.wing){
        for(const side of [-1,1]){
          const lift=beat*28;
          const p=[[side*12,-3],[side*80,-48+lift*.4],[side*172,-58+lift],[side*260,5+lift],[side*152,-12+lift*.6],[side*83,24],[side*20,20]];
          poly(p,d.base,d.dark);
          for(let j=0;j<7;j++)line([[side*(65+j*12),-22+lift*.5],[side*(100+j*22),12+lift*(.5+j/14)]],d.light,1.5);
        }
      }
      surface(0,4,d.wing?24:32,52);surface(0,-41,17,22);
      if(!d.wing)for(const side of [-1,1])for(const z of [0,1]){
        const xx=side*22,yy=z?31:-12;
        line([[xx,yy],[xx+side*7,yy+24+beat*5],[xx+side*10,yy+40]],d.dark,7);
      }
      line([[0,38],[8,68],[beat*14,91]],d.dark,7);
      if(!d.wing&&s.perspective==='rider'){oval(0,-7,16,23,'#40505b');oval(0,-30,11,12,'#c5b19a');}
    }else if(d.wing){
      // Wing tips enter the first-person frame with each stroke.
      for(const side of [-1,1]){
        const X=x=>side<0?x:W-x,lift=beat*(animal?65:40);
        poly([[X(0),H],[X(0),H*.55+lift],[X(68),H*.68+lift*.6],[X(155),H*.83],[X(265),H],[X(130),H*.94]],d.base,d.dark);
        for(let j=0;j<6;j++)line([[X(18+j*15),H*.68+lift*.7],[X(85+j*24),H*.91]],d.light,1.4);
      }
      if(animal&&s.mode==='bird')poly([[W*.46,H],[W*.5,H*.89],[W*.54,H]],'#c6a268',d.dark);
      if(animal&&s.mode==='dragon')poly([[W*.41,H],[W*.45,H*.92],[W*.5,H*.88],[W*.55,H*.92],[W*.59,H]],d.base,d.dark);
    }else if(animal){
      surface(W/2,H*1.10,120,120);
      const long=s.mode==='mule',camel=s.mode==='camel',elephant=s.mode==='elephant';
      if(!elephant)for(const side of [-1,1]){
        const x=W/2+side*50,top=H*(long?.73:.81);
        poly([[x-13,H*.96],[x-18,top+beat*3],[x+5,top-14],[x+15,H*.96]],d.base,d.dark);
        poly([[x-7,H*.93],[x-12,top+10],[x+3,top+1],[x+8,H*.94]],d.light);
      }
      if(camel||elephant)surface(W/2,H*.98,62,42);
    }else{
      // Reins and mane from the rider's eye level.
      surface(W/2,H*1.15,140,110);
      for(const side of [-1,1]){
        const x=W/2+side*37;
        poly([[x-11,H*.99],[x-10,H*.81],[x+side*9,H*.77],[x+15,H*.98]],d.base,d.dark);
        line([[W/2+side*260,H],[W/2+side*125,H*.89],[x,H*.91]],'#70513a',3);
      }
      for(let j=0;j<14;j++)line([[W/2-8+j*1.1,H*.90],[W/2-16+j*2,H]],d.dark,1.5);
    }
    c.restore();
  }
  window.aftertimeCreatures={draw};
})();
