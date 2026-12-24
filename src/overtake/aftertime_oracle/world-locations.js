(() => {
  'use strict';
  // Curated coordinates and procedural scene families. No location service is contacted.
  const places=[
    ['Africa','Egypt','Cairo',30.04,31.24,'desert'],['Africa','Kenya','Nairobi',-1.29,36.82,'savanna'],
    ['Africa','Morocco','Marrakesh',31.63,-7.98,'canyon'],['Asia','Japan','Tokyo',35.68,139.69,'tokyo'],
    ['Asia','Japan','Kyoto',35.01,135.77,'valley'],['Asia','India','Mumbai',19.08,72.88,'cityday'],
    ['Asia','Thailand','Chiang Mai',18.79,98.98,'jungle'],['Asia','Indonesia','Bali',-8.41,115.19,'coast'],
    ['Asia','Singapore','Singapore',1.35,103.82,'cityday'],['Europe','France','Paris',48.86,2.35,'cityday'],
    ['Europe','Iceland','Reykjavik',64.15,-21.94,'aurora'],['Europe','Norway','Tromsø',69.65,18.96,'aurora'],
    ['Europe','Switzerland','Zermatt',46.02,7.75,'alpine'],['Europe','United Kingdom','London',51.51,-.13,'storm'],
    ['North America','United States','New York',40.71,-74.01,'cityday'],['North America','United States','Grand Canyon',36.1,-112.11,'canyon'],
    ['North America','Canada','Vancouver',49.28,-123.12,'valley'],['North America','Mexico','Mexico City',19.43,-99.13,'cityday'],
    ['South America','Brazil','Manaus',-3.12,-60.02,'jungle'],['South America','Peru','Cusco',-13.52,-71.97,'alpine'],
    ['Oceania','Australia','Sydney',-33.87,151.21,'coast'],['Oceania','New Zealand','Queenstown',-45.03,168.66,'alpine'],
    ['Antarctica','Antarctica','McMurdo Station',-77.85,166.67,'glacier']
  ];
  function seed(lat,lon){let h=2166136261;for(const c of lat.toFixed(3)+','+lon.toFixed(3))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)%999999+1;}
  // Broad artistic regions for offline scene selection, not a land-cover dataset.
  function resolve(lat,lon,land=true){
    if(!land)return {family:'Ocean',name:'Open ocean'};
    const wrap=n=>Math.abs(((n+540)%360)-180);
    let nearest=null,best=Infinity;
    for(const p of places){
      const d=Math.hypot(p[3]-lat,wrap(p[4]-lon)*Math.cos(lat*Math.PI/180));
      if(d<best){best=d;nearest=p;}
    }
    if(best<.7&&nearest){
      const families={tokyo:'City',cityday:'City',jungle:'Jungle',desert:'Desert',canyon:'Desert',
        savanna:'Grassland',alpine:'Alpine',glacier:'Tundra',aurora:'Tundra',coast:'Coast',storm:'Grassland',valley:'Grassland'};
      return {family:families[nearest[5]]||'Grassland',name:nearest[2]};
    }
    const regions=[
      [-60,-10,-80,-48,'Jungle'],[ -8,8,9,32,'Jungle'],[ -12,20,95,145,'Jungle'],
      [12,36,-18,40,'Desert'],[15,35,40,65,'Desert'],[-36,-18,115,145,'Desert'],
      [26,38,65,105,'Alpine'],[-55,8,-80,-65,'Alpine'],[35,65,-125,-105,'Alpine'],
      [42,49,5,17,'Alpine'],[-35,-15,15,35,'Grassland'],[-45,-25,-68,-50,'Grassland']
    ];
    for(const [s,n,w,e,family] of regions)if(lat>=s&&lat<=n&&lon>=w&&lon<=e)return {family,name:family+' region'};
    const family=Math.abs(lat)>60?'Tundra':Math.abs(lat)<12?'Jungle':'Grassland';
    return {family,name:family+' region'};
  }
  function mount(root,apply){
    if(!root)return;
    root.innerHTML='<h3>World coordinates</h3><p class="source-note">Choose a region or enter coordinates to generate a repeatable interpretation. Location access is optional.</p><div class="visual-seq-tools"><select data-cont aria-label="Continent"></select><select data-country aria-label="Country"></select><select data-city aria-label="City"></select><button data-use>GENERATE LOCATION</button></div><div class="visual-seq-tools"><label>LAT <input data-lat type="number" min="-90" max="90" step=".001" value="35.68"></label><label>LON <input data-lon type="number" min="-180" max="180" step=".001" value="139.69"></label><button data-coord>GENERATE COORDINATES</button><button data-locate>USE DEVICE LOCATION</button></div><small data-status role="status"></small>';
    const q=k=>root.querySelector('[data-'+k+']');
    function options(el,items){el.replaceChildren();for(const item of items){const o=document.createElement('option');o.value=item;o.textContent=item;el.append(o);}}
    const unique=a=>[...new Set(a)];
    function countries(){options(q('country'),unique(places.filter(p=>p[0]===q('cont').value).map(p=>p[1])));cities();}
    function cities(){options(q('city'),places.filter(p=>p[0]===q('cont').value&&p[1]===q('country').value).map(p=>p[2]));coords();}
    function coords(){const p=places.find(p=>p[0]===q('cont').value&&p[1]===q('country').value&&p[2]===q('city').value);if(p){q('lat').value=p[3];q('lon').value=p[4];}}
    options(q('cont'),unique(places.map(p=>p[0])));q('cont').value='Asia';countries();q('country').value='Japan';cities();
    q('cont').onchange=countries;q('country').onchange=cities;q('city').onchange=coords;
    function generate(lat,lon,place){
      if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){q('status').textContent='Enter valid latitude and longitude.';return;}
      const n=seed(lat,lon);window.aftertimeFlight?.goEarth(lat,lon);
      window.aftertimeTimeTravel?.location(lat,lon,place?.[2]);
      q('status').textContent=(place?place[2]:'Coordinates')+' / '+lat.toFixed(3)+', '+lon.toFixed(3);
    }
    q('use').onclick=()=>{const p=places.find(p=>p[0]===q('cont').value&&p[1]===q('country').value&&p[2]===q('city').value);if(p)generate(p[3],p[4],p);};
    q('coord').onclick=()=>generate(Number(q('lat').value),Number(q('lon').value));
    q('locate').onclick=()=>{
      if(!navigator.geolocation){q('status').textContent='Device location is unavailable. Enter coordinates instead.';return;}
      q('status').textContent='Requesting location permission…';
      navigator.geolocation.getCurrentPosition(p=>{q('lat').value=p.coords.latitude.toFixed(3);q('lon').value=p.coords.longitude.toFixed(3);generate(Number(q('lat').value),Number(q('lon').value));},
        ()=>{q('status').textContent='Location unavailable or denied. Enter coordinates instead.';},{timeout:10000,maximumAge:60000});
    };
  }
  window.aftertimeLocations={mount,resolve,random(){
    const p=places[Math.floor(Math.random()*places.length)];
    return {name:p[2],lat:p[3],lon:p[4],biome:p[5],seed:seed(p[3],p[4])};
  }};
})();
