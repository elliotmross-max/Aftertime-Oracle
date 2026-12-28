/* Original visual art directions and tempo-synchronous motion studies. */
(() => {
  'use strict';

  const influences = [
    ['cave', 'PREHISTORY / OCHRE LEDGER'],
    ['archive', 'GLOBAL ANCIENT ARCHIVE'],
    ['nile', 'NILE / PAPYRUS LIGHT'],
    ['stone', 'MESOPOTAMIAN / TABLET GEOMETRY'],
    ['meso', 'MESOAMERICAN / STONE CALENDAR'],
    ['ink', 'EAST ASIAN / INK LANDSCAPE'],
    ['mosaic', 'BYZANTINE / MOSAIC LIGHT'],
    ['renaissance', 'RENAISSANCE / ENGRAVED SPACE'],
    ['impression', 'MONET / BROKEN LIGHT'],
    ['stencil', 'BANKSY / STENCIL & SHADOW'],
    ['expression', 'BASQUIAT / GESTURAL GLYPHS'],
    ['drip', 'POLLOCK / ALL-OVER GESTURE'],
    ['organic', "O'KEEFFE / ORGANIC CLOSE-UP"],
    ['subway', 'KASE 2 · DONDI · SHY 147 · SEEN · SKEME / LETTERFORM'],
    ['blueprint', 'MACHINE / CIRCUIT BLUEPRINT'],
    ['off', 'OFF']
  ];
  const dances = [
    ['off', 'OFF'], ['circle', 'GLOBAL CIRCLE / PROCESSION'],
    ['classical', 'CLASSICAL LINE / HAND STUDY'], ['khmer', 'KHMER CLASSICAL / HAND LINE'],
    ['bharata', 'BHARATANATYAM / GESTURE RHYTHM'], ['folk', 'FOLK PROCESSION / RING STEP'],
    ['flamenco', 'FLAMENCO / FOOT ACCENTS'], ['tap', 'TAP / RHYTHM FOOTWORK'],
    ['capoeira', 'CAPOEIRA / GINGA ARC'], ['breaking', 'BREAKING / FLOOR ORBIT'],
    ['house', 'HOUSE / CLUB FOOTWORK'], ['swing', 'SWING / PARTNER ARC'], ['salsa', 'SALSA / PARTNER TURN'],
    ['mechanical', 'MECHANICAL / PISTON BODY']
  ];
  const clocks = [['bar','BAR'],['beat','BEAT'],['half','1/2 BEAT'],['quarter','1/4 BEAT'],['free','FREE']];
  const beats = {bar:4,beat:1,half:.5,quarter:.25};
  const state = {influence:'archive',dance:'off',clock:'beat',amount:.48,seed:7109};
  let panel, controls = {};

  function choice(labelText, id, choices) {
    const label=document.createElement('label');label.className='art-direction-control';
    const title=document.createElement('span');title.textContent=labelText;
    const select=document.createElement('select');select.id=id;select.setAttribute('aria-label',labelText);
    for(const [value,text] of choices){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}
    label.append(title,select);return {label,select};
  }
  function line(ctx,x1,y1,x2,y2,color,width=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function addPanel(root){
    if(!root||root.dataset.mounted==='1')return;
    root.dataset.mounted='1';root.classList.add('art-direction-panel');
    const heading=document.createElement('div');heading.className='art-direction-heading';
    const title=document.createElement('strong');title.textContent='ART / TIME / MOTION';
    const note=document.createElement('small');note.textContent='Original graphic studies; cultural and artist references guide mark-making, not copied works.';
    heading.append(title,note);
    const grid=document.createElement('div');grid.className='art-direction-grid';
    const influence=choice('ART HISTORY / VISUAL LANGUAGE','art-influence',influences);
    const dance=choice('DANCE HISTORY / MOTION','art-dance',dances);
    const clock=choice('MOTION CLOCK','art-clock',clocks);
    const amountLabel=document.createElement('label');amountLabel.className='art-direction-control';
    const amountText=document.createElement('span');amountText.textContent='INK / MOTION AMOUNT';
    const amount=document.createElement('input');amount.type='range';amount.min='0';amount.max='1';amount.step='.01';amount.setAttribute('aria-label','Art direction and dance motion amount');
    amountLabel.append(amountText,amount);
    grid.append(influence.label,dance.label,clock.label,amountLabel);
    const status=document.createElement('output');status.className='art-direction-status';status.setAttribute('aria-live','polite');
    root.replaceChildren(heading,grid,status);panel=root;controls={influence:influence.select,dance:dance.select,clock:clock.select,amount,status};
    try{const saved=JSON.parse(localStorage.getItem('aftertime-art-direction-v1')||'{}');Object.assign(state,saved);}catch(_){}
    function sync(){
      if(!influences.some(x=>x[0]===state.influence))state.influence='archive';
      if(!dances.some(x=>x[0]===state.dance))state.dance='off';
      if(!clocks.some(x=>x[0]===state.clock))state.clock='beat';
      state.amount=Math.max(0,Math.min(1,Number(state.amount)||0));
      controls.influence.value=state.influence;controls.dance.value=state.dance;controls.clock.value=state.clock;controls.amount.value=String(state.amount);
      const danceName=dances.find(x=>x[0]===state.dance)?.[1]||'OFF';
      status.textContent=`${danceName} · ${state.clock==='free'?'FREE MOTION':'TEMPO SYNC'} · ${Math.round(state.amount*100)}%`;
      try{localStorage.setItem('aftertime-art-direction-v1',JSON.stringify(state));}catch(_){}
    }
    for(const [key,control] of [['influence',controls.influence],['dance',controls.dance],['clock',controls.clock],['amount',controls.amount]]){
      control.addEventListener(key==='amount'?'input':'change',()=>{state[key]=key==='amount'?Number(control.value):control.value;sync();});
    }
    sync();
  }
  function rng(seed){let n=(seed>>>0)||1;return()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;}
  function drawArchive(ctx,w,h,phase,energy,amount,kind){
    const a=.1+amount*.25+energy*.08,light=`rgba(225,213,169,${a})`,cool=`rgba(117,208,201,${a*.82})`;
    ctx.save();ctx.globalCompositeOperation='screen';
    if(kind==='impression'){
      for(let i=0;i<42;i++){const x=((i*97)%997)/997*w+Math.sin(phase+i)*w*.012,y=((i*53)%541)/541*h+Math.cos(phase*.72+i)*h*.012;
        ctx.beginPath();ctx.ellipse(x,y,w*(.012+(i%4)*.004),h*(.004+(i%3)*.002),phase*.2+i,0,Math.PI*1.55);ctx.strokeStyle=['rgba(247,202,119,.24)','rgba(90,199,188,.24)','rgba(184,107,149,.2)'][i%3];ctx.lineWidth=2+amount*5;ctx.stroke();}
    }else if(kind==='stencil'){
      const x=w*.18,y=h*.22;ctx.fillStyle=`rgba(6,10,13,${.18+amount*.25})`;ctx.fillRect(x,y,w*.64,h*.55);
      for(let i=0;i<65;i++){const px=x+((i*47)%100)/100*w*.64,py=y+((i*31)%100)/100*h*.55;ctx.fillStyle=`rgba(220,218,202,${.08+(i%4)*.025})`;ctx.fillRect(px,py,1.2,1.2);}
      ctx.font=`900 ${Math.max(18,h*.10)}px system-ui`;ctx.textAlign='center';ctx.fillStyle=`rgba(218,224,212,${.28+amount*.25})`;ctx.fillText('AFTER / SIGNAL',w*.5,h*.51);
    }else if(kind==='expression'){
      const marks=['△','○','╳','⌁','↗','⊙','◇','∿'];ctx.font=`bold ${Math.max(14,h*.07)}px monospace`;
      for(let i=0;i<22;i++){const x=((i*139)%997)/997*w,y=((i*71)%541)/541*h;ctx.fillStyle=i%2?cool:light;ctx.fillText(marks[(i+Math.floor(phase*2))%marks.length],x,y);}
      for(let i=0;i<8;i++)line(ctx,w*(i*.13),h*(.1+(i%3)*.24),w*(.22+i*.09),h*(.25+((i+1)%4)*.13),cool,1+amount*2);
    }else if(kind==='drip'){
      const random=rng(state.seed);for(let i=0;i<35;i++){const x=random()*w,y=random()*h*.84,len=h*(.04+random()*.24),sway=Math.sin(phase+i)*w*.006;line(ctx,x,y,x+sway,y+len, i%3?cool:light,1+random()*2);ctx.beginPath();ctx.arc(x+sway,y+len,1.2+random()*2.5,0,Math.PI*2);ctx.fillStyle=i%3?cool:light;ctx.fill();}
    }else if(kind==='organic'){
      for(let i=0;i<7;i++){const x=w*(.5+Math.sin(phase*.3+i*1.7)*.25),y=h*(.5+Math.cos(i*2.3)*.25),rx=w*(.045+i*.012),ry=h*(.08+i*.012);ctx.beginPath();ctx.ellipse(x,y,rx,ry,phase*.16+i*.38,0,Math.PI*2);ctx.strokeStyle=i%2?cool:light;ctx.lineWidth=1+amount*2;ctx.stroke();}
    }else if(kind==='subway'){
      const y=h*.39,skew=Math.sin(phase*.32)*h*.015;ctx.save();ctx.translate(w*.5,y);ctx.rotate(-.025+Math.sin(phase*.2)*.018);ctx.textAlign='center';ctx.font=`900 ${Math.max(22,h*.16)}px system-ui`;ctx.lineWidth=Math.max(2,h*.009);ctx.strokeStyle=`rgba(29,31,39,${.92})`;ctx.strokeText('AO',0,0);ctx.strokeStyle=`rgba(235,168,92,${.45+amount*.2})`;ctx.strokeText('AO',skew,-h*.012);ctx.strokeStyle=`rgba(91,212,207,${.5+amount*.18})`;ctx.strokeText('AO',-skew,h*.012);ctx.restore();
      for(let i=0;i<14;i++){const x=w*(.08+i*.065),y2=h*(.72+Math.sin(phase*.7+i*.8)*.045);line(ctx,x,y2,x+w*.025,y2-h*(.07+(i%3)*.02),i%2?cool:light,2);}
    }else if(kind==='blueprint'){
      ctx.strokeStyle=light;ctx.lineWidth=1;for(let i=0;i<8;i++){const x=w*(.08+i*.12);ctx.strokeRect(x,h*(.18+(i%2)*.09),w*.075,h*.18);line(ctx,x+w*.037,h*.36,x+w*.037,h*.67,cool,1);}
      for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(w*(.21+i*.2),h*.6,h*(.035+i*.006),0,Math.PI*2);ctx.strokeStyle=cool;ctx.stroke();}
    }else if(kind==='cave'){
      const random=rng(state.seed);for(let i=0;i<28;i++){const x=random()*w,y=h*(.22+random()*.56),length=w*(.015+random()*.07);line(ctx,x,y,x+length,y+(random()-.5)*h*.07,i%3?light:cool,1+random()*2);}
      for(let i=0;i<6;i++){const x=w*(.13+i*.14),y=h*(.42+Math.sin(i*2.2+phase*.15)*.12);ctx.beginPath();ctx.arc(x,y,h*(.018+i%3*.004),0,Math.PI*2);ctx.strokeStyle=light;ctx.stroke();}
    }else if(kind==='nile'){
      for(let band=0;band<4;band++){const y=h*(.25+band*.15);line(ctx,w*.08,y,w*.91,y,cool,1);for(let x=0;x<9;x++){const xx=w*(.1+x*.095);if(band%2)ctx.strokeRect(xx,y-h*.03,w*.045,h*.06);else{line(ctx,xx,y-h*.035,xx+w*.035,y+Math.sin(phase+x)*h*.006,light,1);line(ctx,xx+w*.035,y+Math.sin(phase+x)*h*.006,xx+w*.07,y-h*.035,light,1);}}}
      ctx.beginPath();ctx.arc(w*.5,h*.19,h*.04,0,Math.PI*2);ctx.strokeStyle=light;ctx.lineWidth=2;ctx.stroke();
    }else if(kind==='stone'){
      ctx.strokeStyle=light;ctx.lineWidth=1;for(let row=0;row<5;row++){const y=h*(.25+row*.105);for(let col=0;col<9;col++){const x=w*(.15+col*.078),l=w*(.01+((row+col)%4)*.004);line(ctx,x,y,x+l,y-h*(.012+((row*3+col)%3)*.006),row%2?cool:light,1);if((row+col)%3===0)ctx.strokeRect(x+l,y-h*.018,3,3);}}
    }else if(kind==='meso'){
      const cx=w*.5,cy=h*.5;for(let ring=0;ring<5;ring++){const rx=w*(.06+ring*.045),ry=h*(.12+ring*.065);ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,phase*.015,0,Math.PI*2);ctx.strokeStyle=ring%2?cool:light;ctx.lineWidth=1;ctx.stroke();}
      for(let i=0;i<16;i++){const a=i*Math.PI/8,x=cx+Math.cos(a)*w*.25,y=cy+Math.sin(a)*h*.39;line(ctx,x,y,x-Math.cos(a)*w*.025,y-Math.sin(a)*h*.04,light,1.2);}
    }else if(kind==='ink'){
      for(let layer=0;layer<9;layer++){const y=h*(.3+layer*.065),phase2=phase*.08+layer*.73;ctx.beginPath();for(let x=0;x<=w;x+=7){const yy=y+Math.sin(x/w*8+phase2)*h*.025+Math.sin(x/w*18-phase2)*h*.007;x?ctx.lineTo(x,yy):ctx.moveTo(x,yy);}ctx.strokeStyle=layer%2?cool:light;ctx.lineWidth=layer%3===0?1.6:.8;ctx.stroke();}
      const ridge=h*.58;ctx.beginPath();ctx.moveTo(w*.1,ridge);ctx.lineTo(w*.32,h*.29);ctx.lineTo(w*.5,h*.52);ctx.lineTo(w*.67,h*.26);ctx.lineTo(w*.9,ridge);ctx.strokeStyle=light;ctx.lineWidth=1.5;ctx.stroke();
    }else if(kind==='mosaic'){
      const colors=[light,cool,'rgba(224,170,96,.24)','rgba(193,128,167,.22)'];for(let row=0;row<5;row++)for(let col=0;col<11;col++){const x=w*(.08+col*.078),y=h*(.19+row*.13),rw=w*.064,rh=h*.095;ctx.beginPath();ctx.moveTo(x+rw*.12,y);ctx.lineTo(x+rw*.86,y+rh*.1);ctx.lineTo(x+rw,y+rh*.75);ctx.lineTo(x+rw*.2,y+rh);ctx.closePath();ctx.fillStyle=colors[(row*3+col)%colors.length];ctx.globalAlpha=.35+amount*.25;ctx.fill();ctx.globalAlpha=1;}
    }else if(kind==='renaissance'){
      const horizon=h*.64;line(ctx,w*.1,horizon,w*.9,horizon,light,1);for(let i=0;i<7;i++){const x=w*(.13+i*.12);line(ctx,x,horizon,w*.5+(x-w*.5)*.18,h*.25,cool,.8);}
      for(let i=0;i<12;i++){const x=w*(.14+i*.065),y=h*(.72+(i%3)*.025);line(ctx,x,y,x+w*.12,y-h*.075,light,.8);}
      ctx.strokeRect(w*.38,h*.27,w*.24,h*.34);ctx.strokeRect(w*.43,h*.33,w*.14,h*.24);
    }else{
      // Tablet-like registration grid: original marks, not copied glyphs.
      const columns=10,rows=6;
      ctx.strokeStyle=light;ctx.lineWidth=1;
      for(let x=0;x<=columns;x++){const px=w*(.08+x*.084);line(ctx,px,h*.18,px,h*.78,light,.7);}
      for(let y=0;y<=rows;y++){const py=h*(.18+y*.1);line(ctx,w*.08,py,w*.836,py,light,.7);}
      for(let i=0;i<20;i++){const x=w*(.11+(i%10)*.075),y=h*(.23+Math.floor(i/10)*.27),r=h*(.007+(i%4)*.002);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=i%2?cool:light;ctx.fill();}
      for(let i=0;i<5;i++)line(ctx,w*(.1+i*.17),h*.83,w*(.13+i*.17),h*.87,cool,1.2);
    }
    ctx.restore();
  }
  function drawDance(ctx,w,h,phase,energy,amount,form){
    if(form==='off'||amount<.04)return;
    const count=form==='circle'||form==='folk'?7:form==='swing'||form==='salsa'?2:form==='breaking'?3:4;
    const accent=Math.max(0,Math.cos(phase*2));
    ctx.save();ctx.globalCompositeOperation='screen';
    const color=`rgba(112,225,211,${.24+amount*.48+energy*.16})`,warm=`rgba(239,160,94,${.2+amount*.4+accent*.16})`;
    if(form==='circle'){
      const cx=w*.5,cy=h*.54,r=Math.min(w,h)*(.25+amount*.06);ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=1+amount*2;ctx.stroke();
    }
    for(let i=0;i<count;i++){
      const orbit=phase+(i/count)*Math.PI*2,spread=form==='swing'?.22:.38;
      const cx=w*(.5+Math.cos(orbit*.45)*spread),cy=h*(.56+Math.sin(orbit*.63+i)*.12);
      const bob=Math.sin(phase*2+i*Math.PI*.5),twist=Math.sin(phase+i*1.3),scale=Math.min(w,h)*(.11+amount*.025);
      let armA=twist,armB=-twist,legA=-twist*.7,legB=twist*.9;
      if(form==='flamenco'){armA=.8+Math.sin(phase)*.45;armB=-.75-Math.sin(phase)*.45;legA=Math.sin(phase*2)*.95;legB=-legA*.45;}
      if(form==='capoeira'){armA=Math.sin(phase)*1.2;armB=Math.cos(phase)*1.2;legA=Math.sin(phase+1)*1.4;legB=Math.cos(phase+1)*1.25;}
      if(form==='breaking'){armA=phase*1.15+i;armB=armA+Math.PI;legA=phase*1.6+i*.5;legB=legA+Math.PI;}
      if(form==='classical'){armA=.25+Math.sin(phase)*.18;armB=Math.PI-.25-Math.sin(phase)*.18;legA=-.38;legB=.36;}
      if(form==='khmer'){armA=.12+Math.sin(phase*.5)*.15;armB=Math.PI-.12-Math.sin(phase*.5)*.15;legA=-.3+Math.sin(phase*.5)*.08;legB=.31;}
      if(form==='bharata'){armA=.52+Math.sin(phase)*.25;armB=Math.PI-.52-Math.sin(phase)*.25;legA=-.54;legB=.54;}
      if(form==='folk'){armA=Math.sin(phase+i*.7)*.8;armB=-armA;legA=Math.sin(phase*2+i)*.65;legB=-legA;}
      if(form==='mechanical'){armA=Math.round(Math.sin(phase*2+i)*2)*.72;armB=-armA;legA=Math.round(Math.cos(phase*2+i)*2)*.52;legB=-legA;}
      if(form==='salsa'){armA=.3+twist*.55;armB=Math.PI-.3-twist*.55;legA=twist*.8;legB=-twist*.8;}
      const headX=cx,headY=cy-scale*(.75+Math.max(0,bob)*.08),shoulderY=cy-scale*.25,hipY=cy+scale*.48;
      ctx.beginPath();ctx.arc(headX,headY,scale*.13,0,Math.PI*2);ctx.strokeStyle=warm;ctx.lineWidth=1.4;ctx.stroke();
      line(ctx,cx,shoulderY,cx,hipY,color,1.4);line(ctx,cx,shoulderY,cx+Math.cos(armA)*scale*.66,shoulderY+Math.sin(armA)*scale*.6,warm,1.4);line(ctx,cx,shoulderY,cx+Math.cos(armB)*scale*.66,shoulderY+Math.sin(armB)*scale*.6,color,1.4);
      line(ctx,cx,hipY,cx+Math.cos(legA)*scale*.75,hipY+Math.sin(legA)*scale*.72,color,1.5);line(ctx,cx,hipY,cx+Math.cos(legB)*scale*.75,hipY+Math.sin(legB)*scale*.72,warm,1.5);
      const radius=scale*(.3+accent*.12);ctx.beginPath();ctx.arc(cx,cy,radius,phase*.35+i,phase*.35+i+Math.PI*(.55+accent*.2));ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();
      if(form==='breaking'){ctx.beginPath();ctx.ellipse(cx,hipY+scale*.33,scale*.55,scale*.12,phase*.55,0,Math.PI*2);ctx.strokeStyle=`rgba(224,196,151,${.17+amount*.28})`;ctx.stroke();}
    }
    if(form==='flamenco'||form==='house'||form==='breaking'||form==='tap'||form==='salsa'){
      const marks=form==='breaking'?8:form==='tap'?10:5;for(let i=0;i<marks;i++){const x=w*(.12+i*.085),y=h*(.86-(i%2)*.035);line(ctx,x,y,x,y-h*(.04+accent*(form==='tap'?.16:.12)),i%2?color:warm,1+accent*2);}
    }
    ctx.restore();
  }
  function draw(ctx,w,h,{frame=0,tempo=120,motion=.4,energy=0}={}){
    if(state.influence==='off'&&state.dance==='off')return;
    const bpm=Math.max(40,Math.min(240,Number(tempo)||120));
    const beatsPerCycle=state.clock==='free'?Math.max(.25,8-Math.max(0,Number(motion)||0)*7):beats[state.clock]||1;
    const phase=(Number(frame)||0)/60*bpm/60/beatsPerCycle*Math.PI*2;
    const amount=Math.max(0,Math.min(1,Number(state.amount)||0));
    if(state.influence!=='off')drawArchive(ctx,w,h,phase,Number(energy)||0,amount,state.influence);
    drawDance(ctx,w,h,phase,Number(energy)||0,amount,state.dance);
  }
  function randomize(){
    const pick=list=>list[Math.floor(Math.random()*list.length)][0];
    state.influence=pick(influences);state.dance=pick(dances);state.clock=pick(clocks);state.amount=.22+Math.random()*.62;state.seed=Math.floor(Math.random()*0x7fffffff)||1;
    if(controls.influence){controls.influence.value=state.influence;controls.dance.value=state.dance;controls.clock.value=state.clock;controls.amount.value=String(state.amount);controls.influence.dispatchEvent(new Event('change'));}
  }
  window.aftertimeArtDirection={influences,dances,clocks,state,mount:addPanel,draw,randomize};
})();
