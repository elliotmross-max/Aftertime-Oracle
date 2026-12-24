/* Optional Google 3D map viewer. Google imagery stays in its attributed DOM
   element and is never copied into the recording canvas. */
(() => {
  'use strict';
  let map=null,library=null,loading=null,overlay=null,last='',active=false,status=null,keyUsed='',selectOnClick=true;
  const say=s=>{if(status)status.textContent=s;};
  function load(key){
    if(library)return Promise.resolve(library);
    if(loading)return loading;
    if(!key)return Promise.reject(Error('Enter a Maps JavaScript API key.'));
    if(window.google?.maps?.importLibrary)return window.google.maps.importLibrary('maps3d').then(x=>library=x);
    keyUsed=key;
    loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script'),callback='aftertimeMapsReady';
      const timer=setTimeout(()=>reject(Error('Maps did not respond. Check the key and API settings.')),20000);
      window[callback]=async()=>{clearTimeout(timer);try{library=await google.maps.importLibrary('maps3d');resolve(library);}catch(e){reject(e);}};
      window.gm_authFailure=()=>{clearTimeout(timer);say('Google rejected the key. Check restrictions and billing.');reject(Error('Map authentication failed.'));};
      script.src='https://maps.googleapis.com/maps/api/js?'+new URLSearchParams({key,loading:'async',callback,v:'weekly'});
      script.async=true;script.onerror=()=>{clearTimeout(timer);reject(Error('Could not load Google Maps.'));};document.head.append(script);
    }).catch(e=>{loading=null;throw e;});
    return loading;
  }
  function coords(){const s=window.aftertimeFlight.state;return {lat:s.lat,lng:s.lon};}
  function sync(){
    if(!active||!map)return;
    const s=window.aftertimeFlight.state;
    const center={lat:s.lat,lng:s.lon,altitude:Math.max(0,s.altitude)};
    const signature=[s.lat.toFixed(4),s.lon.toFixed(4),s.heading,s.altitude].join('/');
    if(signature===last)return;last=signature;
    map.center=center;map.heading=s.heading;map.tilt=70;map.range=Math.max(100,Math.min(1000000,Math.abs(s.altitude)||700));
  }
  function close(){active=false;if(overlay)overlay.hidden=true;last='';}
  async function show(key){
    const record=document.getElementById('record-toggle');
    if(record?.textContent.includes('STOP'))throw Error('Stop recording before opening the map.');
    const lib=await load(key);
    if(!overlay){
      overlay=document.createElement('div');overlay.className='google-map-preview';overlay.hidden=true;
      document.getElementById('field').parentElement.append(overlay);
    }
    if(!map){
      map=new lib.Map3DElement({center:coords(),mode:'SATELLITE',tilt:70,range:700,heading:0});
      map.addEventListener('gmp-click',event=>{
        const p=event.position;
        if(!selectOnClick||!p)return;
        const lat=Number(p.lat),lon=Number(p.lng);
        if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
        event.preventDefault();
        if(window.aftertimeFlight?.goEarth(lat,lon))say('Location selected. Stargate ecosystem updated.');
      });
      map.style.cssText='display:block;width:100%;height:100%';overlay.append(map);
    }
    active=true;overlay.hidden=false;last='';sync();say('Google 3D view active. Attribution remains visible. Return to Stargate to record.');
  }
  function mount(root){
    const box=document.createElement('details');box.className='vehicle-console';
    box.innerHTML='<summary>GLOBAL 3D MAP / GOOGLE</summary><p class="source-note">Optional Google 3D imagery requires your own API key and billing. Coverage varies. The map is a separate live view and cannot be recorded by Stargate.</p><div class="flight-controls"><label>MAPS API KEY <input data-key type="password" autocomplete="off"></label><button type="button" data-open>OPEN 3D MAP</button><button type="button" data-close>RETURN TO STARGATE</button><label>LATITUDE <input data-lat type="number" min="-90" max="90" step="any"></label><label>LONGITUDE <input data-lon type="number" min="-180" max="180" step="any"></label><button type="button" data-go>GO TO COORDINATES</button><label>PLACE SEARCH <input data-query placeholder="Oregon coast"></label><button type="button" data-search>SEARCH PLACE</button><button type="button" data-center>USE MAP CENTER</button><button type="button" data-fly>FLY FROM HERE</button></div><small data-status role="status"></small>';
    root.append(box);const q=k=>box.querySelector('[data-'+k+']');status=q('status');
    const pick=document.createElement('label'),check=document.createElement('input');
    check.type='checkbox';check.checked=selectOnClick;check.onchange=()=>selectOnClick=check.checked;
    pick.append(check,document.createTextNode(' Click map to switch Stargate ecosystem'));
    box.querySelector('.flight-controls').prepend(pick);
    const fill=()=>{const p=coords();q('lat').value=p.lat.toFixed(5);q('lon').value=p.lng.toFixed(5);};
    const go=(lat,lon)=>{
      if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Enter valid latitude and longitude.');
      if(!window.aftertimeFlight.goEarth(lat,lon))throw Error('Invalid coordinates.');
      last='';fill();sync();say('Earth location set. Enable Autopilot in Travel to move the camera.');
    };
    const run=fn=>async()=>{try{await fn();}catch(e){say(e.message||'Map unavailable.');}};
    q('open').onclick=run(()=>show(q('key').value.trim()||keyUsed));q('close').onclick=close;
    q('go').onclick=run(()=>go(Number(q('lat').value),Number(q('lon').value)));
    q('center').onclick=run(()=>{if(!map)throw Error('Open the map first.');const p=map.center;go(Number(p.lat),Number(p.lng));});
    q('fly').onclick=run(()=>{
      if(map){const p=map.center;go(Number(p.lat),Number(p.lng));}
      else fill();
      const s=window.aftertimeFlight.state;
      if(!window.aftertimeFlight.goEarth(s.lat,s.lon))throw Error('Choose a location first.');
      s.auto=true;
      say('Flight started. Adjust heading and speed in Travel. Return to Stargate to see the procedural scene.');
    });
    q('search').onclick=run(async()=>{
      const query=q('query').value.trim();if(!query)throw Error('Enter a place name.');
      if(!window.google?.maps?.importLibrary)await show(q('key').value.trim());
      const {Geocoder}=await google.maps.importLibrary('geocoding');
      const result=await new Geocoder().geocode({address:query}),loc=result.results?.[0]?.geometry?.location;
      if(!loc)throw Error('No matching place found.');go(loc.lat(),loc.lng());if(!active)await show(q('key').value.trim()||keyUsed);
    });fill();
    setInterval(sync,500);
    // Recording uses the canvas, which cannot include the Google map.
    for(const id of ['record-toggle','still-capture'])document.getElementById(id)?.addEventListener('click',e=>{
      if(active){e.preventDefault();e.stopImmediatePropagation();say('Return to Stargate before recording or capturing a still.');}
    },true);
  }
  window.aftertimeMap={mount,close,isActive:()=>active};
})();
