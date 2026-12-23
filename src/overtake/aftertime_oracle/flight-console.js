(() => {
  'use strict';
  const rad=Math.PI/180, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=(v,m)=>((v%m)+m)%m;
  const modes={walk:1.4,bicycle:5,drive:24,aircraft:240,submarine:4,underground:3,space:7800,
    bird:18,dragon:42,griffin:35,sky_manta:20,horse:10,mule:7,camel:8,elephant:5,
    wagon:5,stagecoach:8,steam_carriage:10,
    diver:1.1,mermaid:2.2,shark:7,whale:5,squid:3,sea_dragon:9,bathyscaphe:4,
    drill:3,mole:2,earth_worm:1.5,crystal_wyrm:6,
    lunar_rover:12,astronaut:2,lunar_hopper:80,lunar_alien:4};
  const activities={Flying:['aircraft','space','bird','dragon','griffin','sky_manta'],
    Driving:['drive','wagon','stagecoach','steam_carriage'],Riding:['horse','mule','camel','elephant','bicycle'],
    Underwater:['submarine','bathyscaphe','diver','mermaid','shark','whale','squid','sea_dragon'],
    Underground:['underground','drill','mole','earth_worm','crystal_wyrm'],
    Lunar:['lunar_rover','astronaut','lunar_hopper','lunar_alien'],Exploring:['walk']};
  const underwater=['submarine','bathyscaphe','diver','mermaid','shark','whale','squid','sea_dragon'];
  const lunar=['lunar_rover','astronaut','lunar_hopper','lunar_alien'];
  const underground=['underground','drill','mole','earth_worm','crystal_wyrm'];
  const creatureModes=['bird','dragon','griffin','sky_manta','horse','mule','camel','elephant','wagon','stagecoach'];
  const state={enabled:false,auto:false,mode:'aircraft',lat:35.68,lon:139.69,heading:90,speed:1,altitude:1800,year:2025,weather:'procedural',cockpit:true,travel:0,pose:'cockpit',lunarSite:'tranquility',view:'cinema',pitch:0,roll:0,zoom:1,detail:.65,perspective:'rider'};
  let last=0,cell='',map=null,texture=null,earth=null,earthKey='',status=null,mapCanvas=null,readout=null,weatherName='',weatherKey='',weatherTime=0,weatherBusy=false,updateScene=()=>{},updateWeather=()=>{},yearChange=()=>{},controlSync=()=>{};
  function advance(lat,lon,heading,meters){
    const d=meters/6371000,b=heading*rad,a=lat*rad,l=lon*rad;
    const n=Math.asin(clamp(Math.sin(a)*Math.cos(d)+Math.cos(a)*Math.sin(d)*Math.cos(b),-1,1));
    return [n/rad,wrap((l+Math.atan2(Math.sin(b)*Math.sin(d)*Math.cos(a),Math.cos(d)-Math.sin(a)*Math.sin(n)))/rad+180,360)-180];
  }
  function prepare(){
    if(map)return;
    map=document.createElement('canvas');map.width=720;map.height=360;
    const c=map.getContext('2d',{willReadFrequently:true});c.fillStyle='#183343';c.fillRect(0,0,720,360);
    c.fillStyle='#839878';
    for(const poly of window.aftertimeLand||[]){
      c.beginPath();
      for(const ring of poly){ring.forEach(([lon,lat],i)=>{const x=(lon+180)*2,y=(90-lat)*2;i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();}
      c.fill('evenodd');
    }
    texture=c.getImageData(0,0,720,360).data;
  }
  function isLand(lat,lon){prepare();const x=clamp(Math.floor((lon+180)*2),0,719),y=clamp(Math.floor((90-lat)*2),0,359);return texture[(y*720+x)*4]>75;}
  function layer(){
    if(lunar.includes(state.mode))return 'lunar';
    if(underwater.includes(state.mode))return 'submarine';
    if(underground.includes(state.mode))return 'underground';
    if(['aircraft','space','submarine','underground','bird','dragon','griffin','sky_manta'].includes(state.mode)){
      if(state.altitude>=100000)return 'space';
      if(state.altitude<0)return state.mode==='submarine'?'submarine':'underground';
      return state.altitude>300?'aircraft':(creatureModes.includes(state.mode)?state.mode:'walk');
    }
    return state.mode;
  }
  function scene(){
    const mode=layer();
    const key=[Math.floor(state.lat/2),Math.floor(state.lon/2),mode].join('/');
    if(key===cell)return;cell=key;
    const lat=state.lat,lon=state.lon,land=isLand(lat,lon);
    const id=mode==='lunar'?'orbital':mode==='space'?'orbital':mode==='underground'?'cavern':mode==='submarine'||!land?'underwater':
      Math.abs(lat)>62?'glacier':Math.abs(lat)<17?'jungle':Math.abs(lat)<32?'desert':'valley';
    let hash=2166136261;for(const ch of key)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
    updateScene(id,(hash>>>0)%999999+1);controlSync();
  }
  function weatherCode(code){
    if(code===0)return 'Clear sky';if(code>=95)return 'Thunderstorm';
    if(code>=71&&code<=77||code>=85&&code<=86)return 'Snowfall';
    if(code>=51&&code<=67||code>=80&&code<=82)return 'Drizzle';
    if(code>=45&&code<=48)return 'Ground Mist';return 'Clear sky';
  }
  async function weather(){
    if(state.weather!=='live'||weatherBusy)return;
    const key=state.lat.toFixed(1)+','+state.lon.toFixed(1);
    if(Date.now()-weatherTime<600000&&weatherKey)return;
    weatherBusy=true;weatherTime=Date.now();weatherKey=key;
    try{
      const r=await fetch('https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude:state.lat.toFixed(2),longitude:state.lon.toFixed(2),current:'weather_code'}));const j=await r.json();
      if(!r.ok||!Number.isFinite(j.current?.weather_code))throw Error();
      if(state.weather==='live'){weatherName=weatherCode(j.current.weather_code);updateWeather(weatherName);}
    }catch(_){weatherName='Weather unavailable';}
    finally{weatherBusy=false;controlSync();}
  }
  function tick(now){
    if(!state.enabled){last=0;return;}
    const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
    if(state.auto&&dt){state.travel+=dt*modes[state.mode]*state.speed/(lunar.includes(state.mode)?1:100);if(!lunar.includes(state.mode))[state.lat,state.lon]=advance(state.lat,state.lon,state.heading,dt*modes[state.mode]*state.speed);}
    scene();weather();
  }
  function mapDraw(){
    if(!mapCanvas)return;prepare();const c=mapCanvas.getContext('2d'),w=mapCanvas.width,h=mapCanvas.height;
    c.drawImage(map,0,0,w,h);c.strokeStyle='#b7d8d333';c.lineWidth=1;
    for(let i=1;i<12;i++){c.beginPath();c.moveTo(w*i/12,0);c.lineTo(w*i/12,h);c.stroke();}
    for(let i=1;i<6;i++){c.beginPath();c.moveTo(0,h*i/6);c.lineTo(w,h*i/6);c.stroke();}
    const x=(state.lon+180)/360*w,y=(90-state.lat)/180*h;
    c.strokeStyle='#f6c27e';c.fillStyle='#f6c27e';c.lineWidth=2;c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.stroke();
    c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.sin(state.heading*rad)*16,y-Math.cos(state.heading*rad)*16);c.stroke();
  }
  function globe(){
    const key=state.lat.toFixed(1)+','+state.lon.toFixed(1);if(earthKey===key&&earth)return earth;
    prepare();const n=360;if(!earth){earth=document.createElement('canvas');earth.width=earth.height=n;}
    const c=earth.getContext('2d'),im=c.createImageData(n,n),d=im.data,a=state.lat*rad,l=state.lon*rad,sa=Math.sin(a),ca=Math.cos(a);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=(x-(n-1)/2)/(n/2-2),v=-(y-(n-1)/2)/(n/2-2),r=u*u+v*v;if(r>1)continue;
      const z=Math.sqrt(1-r),lat=Math.asin(clamp(v*ca+z*sa,-1,1)),lon=l+Math.atan2(u,z*ca-v*sa);
      const tx=clamp(Math.floor(wrap(lon/rad+180,360)*2),0,719),ty=clamp(Math.floor((90-lat/rad)*2),0,359),s=(ty*720+tx)*4,k=(y*n+x)*4;
      const light=clamp(.36+z*.72-u*.20+v*.13,.15,1.2);
      d[k]=texture[s]*light;d[k+1]=texture[s+1]*light;d[k+2]=texture[s+2]*light;d[k+3]=255;
    }
    c.putImageData(im,0,0);earthKey=key;return earth;
  }
  const noise=i=>{const x=Math.sin(i*127.1+31.7)*43758.5453;return x-Math.floor(x);};
  function draw(c,w,h,frame){
    if(!state.enabled)return;
    const t=frame/60,mode=layer();
    if(window.aftertimeExploration?.draw(c,w,h,frame,state,mode))return;
    c.save();
    if(mode==='space'){
      c.fillStyle='#030713';c.fillRect(0,0,w,h);
      for(let i=0;i<260;i++){c.fillStyle='rgba(207,226,255,'+(.2+noise(i+10)*.7)+')';const s=1+noise(i+7)*2;c.fillRect(noise(i+200)*w,noise(i+700)*h,s,s);}
      const size=Math.min(w,h)*.77,x=w*.5-size/2,y=h*.5-size/2;
      const g=c.createRadialGradient(w/2,h/2,size*.47,w/2,h/2,size*.56);g.addColorStop(0,'#63c7f780');g.addColorStop(1,'#63c7f700');c.fillStyle=g;c.fillRect(x-size*.1,y-size*.1,size*1.2,size*1.2);
      c.drawImage(globe(),x,y,size,size);
    }else if(mode==='submarine'||mode==='underground'){
      const water=mode==='submarine',g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,water?'#20576c':'#372e43');g.addColorStop(.55,water?'#073047':'#161522');g.addColorStop(1,'#080e18');c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<16;i++){
        const x=noise(i+3)*w,y=water?h:h*.15+noise(i+77)*h*.85,s=(.035+noise(i+90)*.12)*h;
        c.fillStyle=water?'#112f3c':'#211c31';c.beginPath();c.moveTo(x-s,y);c.lineTo(x,y-s*(water?1:1.5));c.lineTo(x+s,y);c.closePath();c.fill();
        c.strokeStyle=water?'#417b83':'#765b81';c.lineWidth=2;c.stroke();
      }
      if(water)for(let i=0;i<110;i++){const x=wrap(noise(i+200)*w+Math.sin(t*.6+i)*18,w),y=wrap(noise(i+500)*h-t*(12+noise(i+800)*32),h);c.strokeStyle='#92d7df88';c.beginPath();c.arc(x,y,1+noise(i+60)*4,0,Math.PI*2);c.stroke();}
    }else if(mode==='aircraft'){
      for(let i=0;i<38;i++){
        const p=wrap(noise(i+90)+t*.07*state.speed,1),x=w/2+(noise(i+33)-.5)*w*p*1.8,y=h*.45+(noise(i+90)-.5)*h*p*1.6;
        c.strokeStyle='rgba(199,222,228,'+(p*.17)+')';c.lineWidth=1+p*2;c.beginPath();c.moveTo(x,y);c.lineTo(x+(x-w/2)*.035,y+(y-h*.45)*.035);c.stroke();
      }
    }
    if(!['space','submarine','underground'].includes(mode)){
      const latitude=Math.abs(state.lat),season=Math.sin((state.year%19)*.8+t*.003);
      const automatic=latitude>59?'Snowfall':latitude<15?(season>-.1?'Drizzle':'Ground Mist'):season>.65?'Drizzle':'Clear sky';
      const name=state.weather==='live'&&weatherName&&weatherName!=='Weather unavailable'?weatherName:automatic;
      window.aftertimeWeather?.paint(c,w,h,{frame,seed:Math.round((state.lat+90)*100+(state.lon+180)*3)},{name,strength:.48,wind:.4});
    }
    if(state.year<2000){
      c.fillStyle=state.year<1900?'rgba(117,79,42,.16)':'rgba(112,83,58,.07)';c.fillRect(0,0,w,h);
      c.fillStyle='rgba(20,15,10,.11)';for(let i=0;i<9;i++){const x=wrap(noise(i+30)*w+t*(i%2?1:-1),w);c.fillRect(x,0,1,h);}
    }
    c.restore();
  }
  function cockpit(c,w,h){
    if(!state.enabled||!state.cockpit)return;
    const s=Math.min(w,h)/540;c.save();c.scale(s,s);
    const W=w/s,H=h/s;c.fillStyle='#74d6cf';c.strokeStyle='#74d6cf99';c.lineWidth=1;
    c.font='12px monospace';c.fillText('AT / RECOVERED NAV ARRAY',18,22);
    c.textAlign='right';c.fillText(state.lat.toFixed(2)+'°  '+state.lon.toFixed(2)+'°',W-18,22);
    c.textAlign='center';c.fillText('HDG '+Math.round(state.heading)+'° / '+Math.round(state.altitude)+' M',W/2,H-12);
    c.beginPath();c.moveTo(W/2-8,H/2);c.lineTo(W/2+8,H/2);c.moveTo(W/2,H/2-8);c.lineTo(W/2,H/2+8);c.stroke();c.restore();
  }
  function mount(root,callbacks={}){
    if(!root)return;updateScene=callbacks.scene||updateScene;updateWeather=callbacks.weather||updateWeather;yearChange=callbacks.year||yearChange;
    root.innerHTML='<h3>Travel console</h3><p class="source-note">Navigate the offline geographic map. Travel changes the procedural scene by region. Lunar, space, ocean and underground views are artistic simulations. Lunar navigation uses local procedural terrain. Select a camera pose and a detail or signal view for deep travel.</p><div class="flight-console"><div><canvas data-map width="720" height="360" aria-label="World map, select a location"></canvas><small data-read role="status"></small></div><div class="flight-controls"><label><input data-enable type="checkbox"> ENABLE NAVIGATION</label><label><input data-auto type="checkbox"> AUTOPILOT</label><label><input data-cockpit type="checkbox"> NAVIGATION HUD</label><label>TRAVEL <select data-activity></select></label><label>VEHICLE / CREATURE <select data-mode></select></label><label>POINT OF VIEW <select data-perspective><option value="rider">RIDER / PILOT</option><option value="creature">CREATURE / VEHICLE</option></select></label><label>VIEW <select data-view><option value="cinema">CINEMA</option><option value="detail">DETAIL / SURVEY</option><option value="signal">SIGNAL / SONAR</option></select></label><label>CAMERA POSE <select data-pose><option value="cockpit">FIRST PERSON</option><option value="chase">FOLLOW FIGURE</option><option value="survey">SURVEY ABOVE</option></select></label><label>PITCH <input data-pitch type="range" min="-55" max="55" step="1"></label><label>ROLL <input data-roll type="range" min="-40" max="40" step="1"></label><label>ZOOM <input data-zoom type="range" min=".65" max="2.2" step=".05"></label><label>SCENE DETAIL <input data-detail type="range" min=".1" max="1" step=".05"></label><button type="button" data-forward>ADVANCE</button><button type="button" data-reset>RESET CAMERA</button><label>HEADING <input data-heading type="range" min="0" max="359" step="1"></label><label>SPEED × <input data-speed type="range" min=".25" max="4" step=".25"></label><label>ALTITUDE / DEPTH M <input data-alt type="number" min="-12000" max="1000000" step="100"></label><label>YEAR <input data-year type="number" min="1800" max="2100"></label><label>WEATHER <select data-weather><option value="procedural">PROCEDURAL</option><option value="live">LIVE / OPEN-METEO</option></select></label></div></div>';
    const q=k=>root.querySelector('[data-'+k+']');mapCanvas=q('map');readout=q('read');
    const viewport=document.createElement('label'),viewSelect=document.createElement('select');
    viewport.textContent='WINDSHIELD VIEW ';
    for(const [v,name] of [['inside','Cockpit / windshield'],['clean','Clear forward view'],['window','Open window / throw']])
      viewSelect.add(new Option(name,v));
    viewport.append(viewSelect);root.querySelector('.flight-controls').append(viewport);
    viewSelect.onchange=()=>{
      if(window.aftertimeVehicles)window.aftertimeVehicles.state.view=viewSelect.value;
      state.enabled=true;sync();
    };

    const lunarSite=document.createElement('label'),siteSelect=document.createElement('select');
    lunarSite.textContent='LUNAR REGION / PROCEDURAL ';
    for(const [id,name] of [['tranquility','Sea of Tranquility'],['tycho','Tycho crater'],['shackleton','South pole / Shackleton'],['storms','Ocean of Storms']])siteSelect.add(new Option(name,id));
    lunarSite.append(siteSelect);root.querySelector('.flight-controls').append(lunarSite);
    siteSelect.onchange=()=>{state.lunarSite=siteSelect.value;state.travel=0;state.enabled=true;sync();};
    const earthLink=document.createElement('a');earthLink.textContent='Open current Earth coordinates in Google Earth';
    earthLink.target='_blank';earthLink.rel='noopener noreferrer';root.querySelector('.flight-controls').append(earthLink);
    const lunarLink=document.createElement('a');lunarLink.textContent='Explore real lunar maps in LROC QuickMap';
    lunarLink.href='https://quickmap.lroc.asu.edu/';lunarLink.target='_blank';lunarLink.rel='noopener noreferrer';root.querySelector('.flight-controls').append(lunarLink);
    const activityFor=mode=>Object.keys(activities).find(k=>activities[k].includes(mode))||'Flying';
    for(const name of Object.keys(activities))q('activity').add(new Option(name,name));
    function fillModes(){
      const group=activityFor(state.mode);q('activity').value=group;
      if(q('mode').dataset.group===group)return;
      q('mode').replaceChildren();q('mode').dataset.group=group;
      for(const name of activities[group])q('mode').add(new Option(name.replaceAll('_',' ').toUpperCase(),name));
    }
    fillModes();
    function sync(){
      fillModes();q('perspective').value=state.perspective;
      lunarSite.style.display=lunar.includes(state.mode)?'':'none';siteSelect.value=state.lunarSite;
      lunarLink.style.display=lunar.includes(state.mode)?'':'none';earthLink.style.display=lunar.includes(state.mode)?'none':'';
      earthLink.href='https://earth.google.com/web/@'+state.lat.toFixed(5)+','+state.lon.toFixed(5)+',0a,15000d,35y,'+Math.round(state.heading)+'h,65t,0r';
      if(window.aftertimeVehicles)viewSelect.value=window.aftertimeVehicles.state.view;
      q('enable').checked=state.enabled;q('auto').checked=state.auto;q('cockpit').checked=state.cockpit;
      for(const [k,v] of Object.entries({mode:state.mode,heading:state.heading,speed:state.speed,alt:state.altitude,year:state.year,weather:state.weather,view:state.view,pose:state.pose,pitch:state.pitch,roll:state.roll,zoom:state.zoom,detail:state.detail}))if(document.activeElement!==q(k))q(k).value=String(v);
      readout.textContent=lunar.includes(state.mode)?'LUNAR SIMULATION / '+Math.round(state.travel)+' M TRAVERSED / '+Math.round(state.heading)+'°':state.lat.toFixed(3)+'°, '+state.lon.toFixed(3)+'° / '+Math.round(state.heading)+'° / '+(state.weather==='live'?(weatherName||'LIVE WEATHER PENDING'):'PROCEDURAL WEATHER');
      mapDraw();
    }
    window.aftertimeVehicles?.mount(root,kind=>{
      const mode=({ship:'space',air:'aircraft',car:'drive',water:'submarine',earth:'underground',lunar:'lunar_rover'})[kind];
      if(mode){state.mode=mode;fillModes();q('mode').value=mode;q('mode').onchange();}
      state.enabled=true;cell='';sync();
    });
    window.aftertimeMap?.mount(root);
    controlSync=sync;
    q('enable').onchange=()=>{state.enabled=q('enable').checked;cell='';last=0;sync();};
    q('auto').onchange=()=>{state.auto=q('auto').checked;sync();};
    q('cockpit').onchange=()=>{state.cockpit=q('cockpit').checked;};
    q('activity').onchange=()=>{state.mode=activities[q('activity').value][0];q('mode').dataset.group='';fillModes();q('mode').value=state.mode;q('mode').onchange();};
    q('mode').onchange=()=>{
      state.mode=q('mode').value||state.mode;state.travel=0;
      state.altitude=state.mode==='space'?200000:underwater.includes(state.mode)?-200:underground.includes(state.mode)?-80:
        ['aircraft','bird','dragon','griffin','sky_manta'].includes(state.mode)?1800:0;
      window.aftertimeVehicles?.selectForMode(state.mode);cell='';sync();
    };
    q('perspective').onchange=()=>{state.perspective=q('perspective').value;sync();};
    for(const k of ['view','pose'])q(k).onchange=()=>{state[k]=q(k).value;sync();};
    for(const k of ['pitch','roll','zoom','detail'])q(k).oninput=()=>{state[k]=Number(q(k).value);sync();};
    q('forward').onclick=()=>{state.enabled=true;state.travel+=3;if(!lunar.includes(state.mode))[state.lat,state.lon]=advance(state.lat,state.lon,state.heading,modes[state.mode]*state.speed*3);cell='';scene();sync();};
    q('reset').onclick=()=>{Object.assign(state,{pose:'cockpit',lunarSite:'tranquility',view:'cinema',pitch:0,roll:0,zoom:1,detail:.65,perspective:'rider'});sync();};
    q('heading').oninput=()=>{state.heading=Number(q('heading').value);sync();};
    q('speed').oninput=()=>{state.speed=Number(q('speed').value);sync();};
    q('alt').onchange=()=>{state.altitude=clamp(Number(q('alt').value)||0,-12000,1000000);cell='';sync();};
    q('year').onchange=()=>{state.year=clamp(Math.round(Number(q('year').value)||2025),1800,2100);yearChange(state.lat,state.lon,state.year);sync();};
    q('weather').onchange=()=>{state.weather=q('weather').value;weatherTime=0;weatherKey='';weatherName='';weather();sync();};
    mapCanvas.addEventListener('pointerdown',e=>{
      const b=mapCanvas.getBoundingClientRect();state.lon=clamp((e.clientX-b.left)/b.width*360-180,-180,180);state.lat=clamp(90-(e.clientY-b.top)/b.height*180,-90,90);
      if(lunar.includes(state.mode)){state.mode='aircraft';q('mode').dataset.group='';fillModes();q('mode').value=state.mode;q('mode').onchange();}
      state.enabled=true;cell='';weatherTime=0;weatherKey='';scene();sync();
    });
    setInterval(sync,500);sync();
  }
  function goEarth(lat,lon){
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return false;
    if(lunar.includes(state.mode)||state.mode==='space'||underwater.includes(state.mode)||underground.includes(state.mode)){
      state.mode='aircraft';state.altitude=1800;
      const root=document.querySelector('.flight-console');
      const mode=root?.parentElement?.querySelector('[data-mode]');
      if(mode){mode.dataset.group='';controlSync();mode.value='aircraft';}
      window.aftertimeVehicles?.selectForMode('aircraft');
    }
    Object.assign(state,{lat,lon,enabled:true,auto:false,travel:0});
    cell='';weatherTime=0;weatherKey='';scene();controlSync();return true;
  }
  window.aftertimeFlight={state,mount,tick,draw,cockpit,advance,isLand,goEarth,underwater,underground,weatherName:()=>weatherName};
})();
