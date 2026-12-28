(() => {
  'use strict';
  const modes=['OFF','CARDIAC SWEEP','RESPIRATORY DRIFT','DUAL TRACE','VECTOR LATTICE','PULSE RADAR','PHOSPHOR FIELD','PHASE PORTRAIT','SPECTRAL RIBBON','TRANSMISSION','BIO ORBIT','SCAN ARRAY'];
  const state={mode:0,opacity:.65,scale:.55,rate:.35,persistence:.5,grid:true,react:true};
  const tau=Math.PI*2;
  const gaussian=(x,c,w,a)=>a*Math.exp(-Math.pow((x-c)/w,2));
  function pulse(x){x=((x%1)+1)%1;return gaussian(x,.18,.045,.16)-gaussian(x,.39,.018,.22)+gaussian(x,.43,.013,1)-gaussian(x,.47,.019,.38)+gaussian(x,.70,.09,.25);}
  function draw(c,w,h,{frame=0,energy=0,scope=''}={}){
    if(!state.mode||!state.opacity)return;
    const e=state.react?Math.max(0,Math.min(1,Number(energy)||0)):0;
    const t=frame/60*(.15+state.rate*2),s=.3+state.scale*.9;
    const ink='rgb(105,230,199)';
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=state.opacity;
    const trace=(fn,alpha=1,width=1.5)=>{c.save();c.globalAlpha*=alpha;c.strokeStyle=ink;c.lineWidth=width*Math.max(1,w/900);c.beginPath();for(let i=0;i<=320;i++){const [x,y]=fn(i/320);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();c.restore();};
    if(state.grid){c.save();c.globalAlpha*=.22;c.strokeStyle=ink;c.lineWidth=Math.max(1,w/1500);c.beginPath();const step=w/24;for(let x=0;x<w;x+=step){c.moveTo(x,0);c.lineTo(x,h);}for(let y=0;y<h;y+=step){c.moveTo(0,y);c.lineTo(w,y);}c.stroke();c.restore();}
    const sweep=(fn,rows=1)=>{for(let row=0;row<rows;row++)for(let tail=0;tail<=Math.round(state.persistence*4);tail++){
      const y=h*(row+1)/(rows+1),a=h/(rows+1)*s*(.65+e*.35);
      trace(q=>[q*w,y-fn(q*3-t+tail*.035,row)*a],tail?(.24/(tail+1)):.95,tail?1:2);
    }};
    switch(state.mode){
      case 1:sweep(x=>pulse(x));break;
      case 2:sweep(x=>Math.sin(x*tau*.55)*.55+Math.sin(x*tau*1.1)*.13);break;
      case 3:sweep((x,row)=>row?Math.sin(x*tau*.7)*.55:pulse(x),2);break;
      case 7:{
        if(typeof scope==='string'&&scope.length>=32){
          const samples=Array.from({length:16},(_,i)=>(parseInt(scope.slice(i*2,i*2+2),16)-128)/127);
          const read=q=>{const p=((q%1)+1)%1*16,i=Math.floor(p),f=p-i;return samples[i]*(1-f)+samples[(i+1)%16]*f;};
          const r=Math.min(w,h)*.38*s;
          for(let k=0;k<=Math.round(state.persistence*4);k++)trace(q=>[w/2+r*read(q+t*.01+k*.003),h/2+r*read(q+.25)],k?.22:.95,2);
          break;
        }
        // Fall back to a generated phase portrait until a scope signal arrives.
      }
      case 4:case 10:{
        const cx=w/2,cy=h/2,r=Math.min(w,h)*.4*s;
        for(let k=0;k<1+Math.round(state.persistence*6);k++)trace(q=>{const a=q*tau;return state.mode===7?[cx+r*Math.sin(3*a+t+k*.1),cy+r*Math.sin(2*a)]:state.mode===10?[cx+r*Math.cos(a)*(1+.23*Math.sin(7*a+t+k*.1)),cy+r*Math.sin(a)*(1+.23*Math.cos(5*a+t))]:[cx+r*Math.sin(3*a+t+k*.18),cy+r*Math.cos(4*a+k*.2)];},k?.18:.9,1.8);
        break;}
      case 5:{const cx=w*.5,cy=h*.5,r=Math.min(w,h)*.39*s;for(let k=1;k<=5;k++)trace(q=>[cx+r*k/5*Math.cos(q*tau),cy+r*k/5*Math.sin(q*tau)],.4,1);trace(q=>[cx+q*r*Math.cos(t*tau),cy+q*r*Math.sin(t*tau)],1,3);break;}
      case 6:case 8:case 11:{const count=state.mode===11?12:18;for(let k=0;k<count;k++)trace(q=>[q*w,h*(k+1)/(count+1)+h*.045*s*Math.sin(q*(12+k*1.7)+t*2+k)*(1+e)],.25+k/count*.65,1.5);break;}
      case 9:{sweep(x=>pulse(x*2)*.7+Math.sin(x*tau*9)*.08,2);break;}
    }
    if(scope&&state.mode===7){/* Live scope remains available in the separate scope view. */}
    c.restore();
  }
  function mount(root){if(!root)return;
    function select(){const l=document.createElement('label');l.textContent='SIGNAL DISPLAY ';const s=document.createElement('select');s.dataset.signalSetting='mode';modes.forEach((m,i)=>{const o=document.createElement('option');o.value=i;o.textContent=m;s.append(o);});s.value=state.mode;s.onchange=()=>state.mode=Number(s.value);l.append(s);root.append(l);}
    select();for(const key of ['opacity','scale','rate','persistence']){const l=document.createElement('label');l.textContent=key.toUpperCase();const i=document.createElement('input');i.dataset.signalSetting=key;i.type='range';i.min=0;i.max=1;i.step=.01;i.value=state[key];i.oninput=()=>state[key]=Number(i.value);l.append(i);root.append(l);}
    for(const key of ['grid','react']){const l=document.createElement('label'),i=document.createElement('input');i.dataset.signalSetting=key;i.type='checkbox';i.checked=state[key];i.onchange=()=>state[key]=i.checked;l.append(i,document.createTextNode(key==='react'?'AUDIO RESPONSE':'GRID'));root.append(l);}
  }
  function randomize(){state.mode=1+Math.floor(Math.random()*(modes.length-1));state.opacity=.2+Math.random()*.75;state.scale=Math.random();state.rate=Math.random();state.persistence=Math.random();state.grid=Math.random()<.72;state.react=Math.random()<.78;
    document.querySelectorAll('[data-signal-setting]').forEach(el=>{const k=el.dataset.signalSetting;el.value=state[k];if(el.type==='checkbox')el.checked=state[k];});}
  window.aftertimeSignals={state,modes,draw,mount,randomize};
})();
