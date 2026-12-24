(() => {
  'use strict';
  let placeName='Tokyo',lat=35.68,lon=139.69,year=1945,enabled=false,credit='',generation=0,showCaption=false,followTravel=true;
  let refresh=()=>{},invalidate=()=>{};
  const plain=s=>new DOMParser().parseFromString(String(s||''),'text/html').body.textContent||'';
  const valid=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180;
  function seed(a,b,y){let h=2166136261;for(const c of a+','+b+','+y)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)%999999+1;}
  function setLocation(a,b,name,fromTravel=false){
    if(!valid(a,b))return;
    const moved=Math.abs(a-lat)>.01||Math.abs(b-lon)>.01;
    if(moved){placeName=name||'';invalidate();}
    else if(name)placeName=name;
    lat=a;lon=b;refresh();
  }
  function mount(root,apply){
    if(!root)return;
    root.innerHTML='<h3>Time travel</h3><p class="source-note">Choose an era for the current Travel location. Generate an artistic scene or find historical media to load into Stargate.</p>'+
      '<div class="visual-seq-tools"><label>YEAR <input data-year type="number" min="1800" max="2100" value="1945"></label>'+
      '<button type="button" data-generate>GENERATE SCENE</button><button type="button" data-reset>RETURN TO CURRENT ERA</button></div>'+
      '<details class="vehicle-console"><summary>Location and archive options</summary><div class="visual-seq-tools"><label><input data-follow type="checkbox" checked> FOLLOW TRAVEL LOCATION</label>'+
      '<label>LAT <input data-lat type="number" min="-90" max="90" step="any"></label><label>LON <input data-lon type="number" min="-180" max="180" step="any"></label>'+
      '<label>PLACE NAME (OPTIONAL) <input data-place placeholder="e.g. Kyoto"></label>'+
      '<label>VISUAL SUBJECT <select data-subject></select></label><label>ARCHIVE <select data-provider><option value="both">Both archives</option><option value="ia">Internet Archive</option><option value="commons">Wikimedia Commons</option></select></label>'+
      '<button type="button" data-search>FIND IMAGES / VIDEO</button><a data-map target="_blank" rel="noopener noreferrer">OPEN MAP</a></div>'+
      '<p class="source-note">Wayback retrieves a saved webpage for a URL and date. It may contain text or missing media. Check the page for reusable imagery.</p>'+
      '<div class="visual-seq-tools"><label>WEBSITE URL <input data-url type="url" placeholder="https://example.org"></label><button type="button" data-wayback>FIND WAYBACK SNAPSHOT</button><a data-snapshot hidden target="_blank" rel="noopener noreferrer">OPEN SNAPSHOT</a></div></details>'+
      '<label><input data-caption type="checkbox"> SHOW SCENE CAPTION</label><small data-status role="status"></small><div data-results class="time-results"></div>';
    const q=k=>root.querySelector('[data-'+k+']');
    const subjects=[['landscapes','Landscapes / nature','landscape nature mountains coast'],
      ['architecture','Architecture / cities','architecture city streets buildings'],
      ['culture','Culture / everyday life','culture daily life people clothing traditions'],
      ['art','Art / painting / sculpture','art painting sculpture illustration'],
      ['craft','Craft / design / textiles','craft design textiles pottery'],
      ['music','Music / dance / festivals','music dance festival performance'],
      ['travel','Transport / exploration','transport travel exploration vehicles'],
      ['future','Future / speculative worlds','futuristic science fiction architecture concept art']];
    for(const [id,name] of subjects)q('subject').add(new Option(name,id));
    function sync(){
      if(document.activeElement!==q('lat'))q('lat').value=lat.toFixed(5);
      if(document.activeElement!==q('lon'))q('lon').value=lon.toFixed(5);
      if(document.activeElement!==q('place'))q('place').value=placeName;
      q('lat').readOnly=q('lon').readOnly=followTravel;
      q('follow').checked=followTravel;
      q('map').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lat+','+lon);
    }
    invalidate=()=>{generation++;q('results').replaceChildren();q('status').textContent='Location changed. Search again for this position.';};
    refresh=sync;sync();
    q('follow').onchange=()=>{
      followTravel=q('follow').checked;
      if(followTravel){const s=window.aftertimeFlight?.state;if(s&&!s.mode.startsWith('lunar')&&s.mode!=='astronaut')setLocation(s.lat,s.lon,'',true);}
      sync();
    };
    function readYear(){year=Math.max(1800,Math.min(2100,Math.round(Number(q('year').value)||1945)));q('year').value=year;return year;}
    function readPosition(){
      if(!followTravel){
        const a=Number(q('lat').value),b=Number(q('lon').value);
        if(!valid(a,b)){q('status').textContent='Enter valid coordinates.';return false;}
        setLocation(a,b,q('place').value.trim());
        const f=window.aftertimeFlight?.state;
        if(!f||Math.abs(f.lat-a)>.00001||Math.abs(f.lon-b)>.00001)window.aftertimeFlight?.goEarth(a,b);
      }else if(q('place').value.trim()!==placeName){placeName=q('place').value.trim();}
      return true;
    }
    q('caption').onchange=()=>showCaption=q('caption').checked;
    q('year').onchange=()=>{readYear();invalidate();};
    q('subject').onchange=q('provider').onchange=()=>invalidate();
    q('url').oninput=()=>{q('snapshot').hidden=true;};
    q('wayback').onclick=async()=>{
      let url;try{url=new URL(q('url').value);if(!['http:','https:'].includes(url.protocol))throw Error();}
      catch(_){q('status').textContent='Enter a complete http or https website URL.';return;}
      const token=++generation,y=readYear();q('snapshot').hidden=true;q('status').textContent='Looking up the nearest Wayback snapshot…';
      try{
        const response=await fetch('https://archive.org/wayback/available?'+new URLSearchParams({url:url.href,timestamp:y+'0701'}));
        if(!response.ok)throw Error();const data=await response.json();if(token!==generation)return;
        const snap=data.archived_snapshots?.closest;
        if(!snap?.available||!/^https?:\/\/web\.archive\.org\/web\//i.test(snap.url||'')){q('status').textContent='No accessible snapshot found for this URL.';return;}
        q('snapshot').href=snap.url.replace(/^http:/,'https:');q('snapshot').hidden=false;
        q('status').textContent='Nearest saved page / '+String(snap.timestamp||'').slice(0,8)+' / opens separately.';
      }catch(_){if(token===generation)q('status').textContent='Wayback lookup unavailable. Check your connection.';}
    };
    q('lat').onchange=q('lon').onchange=()=>{if(!followTravel)readPosition();};
    q('generate').onclick=()=>{
      if(!readPosition())return;readYear();credit='';
      apply(lat,lon,year,seed(lat,lon,year),null);
      enabled=true;
      q('status').textContent='Procedural scene / '+year+' / '+lat.toFixed(3)+', '+lon.toFixed(3);
    };
    q('reset').onclick=()=>{
      year=new Date().getFullYear();q('year').value=year;enabled=false;credit='';generation++;
      q('results').replaceChildren();q('snapshot').hidden=true;
      apply(lat,lon,year,seed(lat,lon,year),null);enabled=false;
      q('status').textContent='Current era restored. Imported media cleared.';
    };
    q('search').onclick=async()=>{
      if(!readPosition())return;readYear();
      const token=++generation,subject=subjects.find(x=>x[0]===q('subject').value)||subjects[0];
      const a=lat,b=lon,y=year,city=placeName||lat.toFixed(2)+' '+lon.toFixed(2);
      const future=y>=2030||subject[0]==='future';
      const keyword={landscapes:'landscape',architecture:'architecture',culture:'daily life',art:'art',
        craft:'craft',music:'music',travel:'transport',future:'science fiction art'}[subject[0]];
      const query=city+' '+(future?'futuristic '+keyword:keyword+' '+y);
      q('results').replaceChildren();q('status').textContent='Searching visual archives…';
      const api=params=>'https://commons.wikimedia.org/w/api.php?'+new URLSearchParams({
        action:'query',prop:'imageinfo',iiprop:'url|mime|mediatype|extmetadata',iiurlwidth:'1280',format:'json',origin:'*',...params
      });
      const searches=[api({generator:'search',gsrsearch:query,gsrnamespace:'6',gsrlimit:'30'}),
        placeName?api({generator:'search',gsrsearch:city+' '+(future?'futuristic ':'')+keyword,gsrnamespace:'6',gsrlimit:'20'}):
          api({generator:'geosearch',ggscoord:a+'|'+b,ggsradius:'10000',ggsnamespace:'6',ggslimit:'30'})];
      async function commons(){
        const responses=await Promise.allSettled(searches.map(async url=>{
          const response=await fetch(url);if(!response.ok)throw Error();return response.json();
        }));
        if(responses.every(r=>r.status==='rejected'))throw Error();
        return responses.flatMap(r=>r.status==='fulfilled'?
          Object.values(r.value.query?.pages||{}).sort((x,y)=>(x.index||0)-(y.index||0)):[]);
      }
      async function internetArchive(){
        const quote=v=>'"'+String(v).replace(/["\\]/g,' ')+'"';
        const phrase=placeName||city,term=future?'science fiction':keyword;
        const params=new URLSearchParams({q:'mediatype:(image OR movies) AND '+quote(phrase)+' AND '+quote(term),
          output:'json',rows:'16','fl[]':'identifier'});
        const response=await fetch('https://archive.org/advancedsearch.php?'+params);
        if(!response.ok)throw Error();
        const found=await response.json();
        const items=await Promise.allSettled((found.response?.docs||[]).slice(0,16).map(async item=>{
          const id=String(item.identifier||'');if(!/^[A-Za-z0-9_.-]+$/.test(id))return null;
          const res=await fetch('https://archive.org/metadata/'+encodeURIComponent(id));if(!res.ok)return null;
          const data=await res.json(),meta=data.metadata||{},license=String(meta.licenseurl||'');
          if(!/^https?:\/\/creativecommons\.org\/publicdomain\/(zero|mark)\//i.test(license))return null;
          const files=(data.files||[]).filter(f=>/\.(jpe?g|png|webp|mp4|webm)$/i.test(f.name||'')&&Number(f.size||0)<150000000);
          const video=meta.mediatype==='movies',file=files.find(f=>video?/\.(mp4|webm)$/i.test(f.name):/\.(jpe?g|png|webp)$/i.test(f.name));
          if(!file)return null;
          const ext=file.name.split('.').pop().toLowerCase(),mime=({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'})[ext];
          const url='https://archive.org/download/'+encodeURIComponent(id)+'/'+file.name.split('/').map(encodeURIComponent).join('/');
          return {title:String(meta.title||id),imageinfo:[{mime,url,thumburl:video?'':url,
            descriptionurl:'https://archive.org/details/'+encodeURIComponent(id),
            extmetadata:{LicenseShortName:{value:license.includes('/zero/')?'CC0':'Public Domain'},License:{value:license.includes('/zero/')?'cc0':'pd'}}}]};
        }));
        return items.flatMap(r=>r.status==='fulfilled'&&r.value?[r.value]:[]);
      }
      try{
        const sources=q('provider').value==='both'?[commons(),internetArchive()]:
          [q('provider').value==='ia'?internetArchive():commons()];
        const results=await Promise.allSettled(sources);if(token!==generation)return;
        if(results.every(r=>r.status==='rejected'))throw Error();
        const seen=new Set(),pages=results.flatMap(r=>r.status==='fulfilled'?r.value:[])
          .filter(p=>{if(seen.has(p.title))return false;seen.add(p.title);return true;}).slice(0,70);
        let count=0;
        for(const p of pages){
          const info=p.imageinfo?.[0],meta=info?.extmetadata;if(!info||!meta)continue;
          const mime=String(info.mime||'').toLowerCase();
          const image=/^image\/(jpeg|png|webp|gif)$/.test(mime);
          const video=/^video\/(webm|mp4|ogg|quicktime)$/.test(mime)&&!!document.createElement('video').canPlayType(mime);
          if(!image&&!video)continue;
          const license=plain(meta.LicenseShortName?.value),licenseId=plain(meta.License?.value);
          if(!/^(public domain|cc0(?: 1\.0)?|pd(?:[- ].*)?)$/i.test(license)&&!/^(pd(?:[-_].*)?|cc0(?:[-_].*)?)$/i.test(licenseId))continue;
          const src=image?(info.thumburl||info.url):info.url;
          if(!/^https:\/\//.test(src||''))continue;
          const card=document.createElement('article'),preview=document.createElement(image?'img':'video'),
            label=document.createElement('p'),btn=document.createElement('button'),link=document.createElement('a');
          preview.loading='lazy';preview.crossOrigin='anonymous';
          if(video){preview.muted=true;preview.playsInline=true;preview.preload='metadata';preview.controls=true;preview.loop=true;if(info.thumburl)preview.poster=info.thumburl;}
          preview.src=video?src:(info.thumburl||src);
          label.textContent=p.title.replace(/^File:/,'')+' / '+license+(video?' / VIDEO':' / IMAGE');
          link.href=info.descriptionurl||'https://commons.wikimedia.org/wiki/'+encodeURIComponent(p.title);
          link.target='_blank';link.rel='noopener noreferrer';link.textContent='SOURCE';
          btn.type='button';btn.textContent='USE IN STARGATE';btn.onclick=()=>{
            const source=document.createElement(image?'img':'video');source.crossOrigin='anonymous';
            const use=async()=>{
              if(token!==generation)return;
              if(video){try{await source.play();}catch(_){q('status').textContent='Video playback was blocked.';return;}}
              if(token!==generation){if(video)source.pause();return;}
              credit=label.textContent;apply(a,b,y,seed(a,b,y),source);enabled=true;
              q('status').textContent='Archive media loaded / '+credit;
            };
            source.onerror=()=>q('status').textContent='Media could not load with capture permissions.';
            if(video){source.muted=true;source.loop=true;source.playsInline=true;source.onloadeddata=use;}
            else source.onload=use;
            source.src=src;
          };
          card.append(preview,label,btn,link);q('results').append(card);count++;
        }
        q('status').textContent=count?count+' reusable media candidates. Check source dates and context.':
          'No matching reusable images or videos found. Try another subject, place name or year.';
      }catch(_){if(token===generation)q('status').textContent='Archive search unavailable. Check your network connection.';}
    };
  }
  function randomScene(place){
    if(!place)return null;
    setLocation(place.lat,place.lon,place.name);
    const years=[1850,1875,1900,1920,1945,1965,1985,2005,2025];
    year=years[Math.floor(Math.random()*years.length)];enabled=true;credit='';
    const input=document.querySelector('#time-travel [data-year]');if(input)input.value=year;
    return {year,seed:seed(lat,lon,year)};
  }
  function location(a,b,name){
    if(!valid(a,b))return;
    window.aftertimeFlight?.setPosition(a,b);
    setLocation(a,b,name);
  }
  function follow(a,b){
    if(!followTravel)return;
    const region=window.aftertimeLocations?.resolve(a,b,window.aftertimeFlight?.isLand(a,b)??true);
    const name=region&&!region.name.endsWith(' region')&&region.name!=='Open ocean'?region.name:'';
    setLocation(a,b,name,true);
  }
  function draw(ctx,w,h){
    if(!enabled)return;
    const era=year<1900?'ARCHIVE / EARLY INDUSTRIAL':year<1950?'ARCHIVE / ANALOG':year>=2030?'SPECULATIVE':'ARCHIVE / MODERN';
    ctx.save();ctx.fillStyle='rgba(30,19,10,'+(year<1900?.13:year<1950?.08:.015)+')';ctx.fillRect(0,0,w,h);
    if(showCaption){
      ctx.fillStyle='rgba(5,9,9,.72)';ctx.fillRect(18,h-68,Math.min(w-36,Math.max(460,credit.length*8)),50);
      ctx.font='16px monospace';ctx.fillStyle='#c7d7ba';ctx.fillText(year+' / '+lat.toFixed(2)+' '+lon.toFixed(2)+' / '+era,30,h-46);
      if(credit){ctx.font='12px monospace';ctx.fillText(credit.slice(0,130),30,h-28);}
    }
    ctx.restore();
  }
  function flightYear(a,b,y){setLocation(a,b,'');year=y;enabled=true;credit='';
    const input=document.querySelector('#time-travel [data-year]');if(input)input.value=y;
  }
  window.aftertimeTimeTravel={mount,location,follow,draw,randomScene,flightYear,clear(){
    enabled=false;credit='';generation++;invalidate();
  }};
})();
