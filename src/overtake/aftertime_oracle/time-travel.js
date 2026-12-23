(() => {
  'use strict';
  let placeName='Tokyo',lat=35.68,lon=139.69,year=1945,enabled=false,credit='',generation=0,showCaption=false;
  const plain=s=>new DOMParser().parseFromString(String(s||''),'text/html').body.textContent||'';
  function seed(a,b,y){let h=2166136261;for(const c of a+','+b+','+y)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)%999999+1;}
  function mount(root,apply){
    if(!root)return;
    root.innerHTML='<h3>Time travel</h3><p class="source-note">Generate an imagined period scene from coordinates and a year. Search Wikimedia for archival images and historical context.</p>'+
      '<div class="visual-seq-tools"><label>YEAR <input data-year type="number" min="1800" max="2100" value="1945"></label><button data-generate>TRAVEL</button><button data-search>SEARCH ARCHIVES</button><a data-map target="_blank" rel="noopener">OPEN MAP</a></div>'+
      '<label><input data-caption type="checkbox"> SHOW SCENE CAPTION</label><small data-status role="status"></small><div data-results class="time-results"></div>';
    const q=k=>root.querySelector('[data-'+k+']');
    function updateMap(){q('map').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lat+','+lon);}
    updateMap();q('caption').onchange=()=>showCaption=q('caption').checked;
    function readYear(){year=Math.max(1800,Math.min(2100,Math.round(Number(q('year').value)||1945)));q('year').value=year;return year;}
    q('generate').onclick=()=>{readYear();enabled=true;credit='';apply(lat,lon,year,seed(lat,lon,year),null);q('status').textContent='Procedural period interpretation / '+year;};
    q('search').onclick=async()=>{
      readYear();const token=++generation;updateMap();q('results').replaceChildren();q('status').textContent='Searching Wikimedia…';
      const city=placeName||lat.toFixed(2)+' '+lon.toFixed(2);
      const query=city+' '+year;
      const api=(base,params)=>base+'?'+new URLSearchParams({...params,format:'json',origin:'*'});
      try{
        const urls=[api('https://commons.wikimedia.org/w/api.php',{action:'query',generator:'search',gsrsearch:query+' filetype:bitmap',gsrnamespace:'6',gsrlimit:'20',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'1280'}),
          api('https://en.wikipedia.org/w/api.php',{action:'query',list:'search',srsearch:query,srlimit:'5'})];
        const responses=await Promise.all(urls.map(u=>fetch(u).then(r=>{if(!r.ok)throw Error();return r.json();})));
        if(token!==generation)return;
        const pages=Object.values(responses[0].query?.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0));
        let count=0;
        for(const p of pages){
          const info=p.imageinfo?.[0],meta=info?.extmetadata;if(!info||!meta)continue;
          const license=plain(meta.LicenseShortName?.value),licenseId=plain(meta.License?.value);
          if(!/^(public domain|cc0(?: 1\.0)?|pd(?:[- ].*)?)$/i.test(license)&&!/^(pd(?:[-_].*)?|cc0(?:[-_].*)?)$/i.test(licenseId))continue;
          const url=info.thumburl||info.url;if(!/^https:\/\//.test(url))continue;
          const card=document.createElement('article'),img=document.createElement('img'),label=document.createElement('p'),btn=document.createElement('button'),link=document.createElement('a');
          img.loading='lazy';img.crossOrigin='anonymous';img.src=url;img.alt=p.title.replace(/^File:/,'');
          label.textContent=img.alt+' / '+license+' / '+plain(meta.Artist?.value||'');
          link.href=info.descriptionurl||'https://commons.wikimedia.org/wiki/'+encodeURIComponent(p.title);link.target='_blank';link.rel='noopener';link.textContent='SOURCE';
          btn.textContent='USE IN STARGATE';btn.onclick=()=>{
            const source=new Image();source.crossOrigin='anonymous';source.onload=()=>{enabled=true;credit=label.textContent;apply(lat,lon,year,seed(lat,lon,year),source);q('status').textContent='Archive image loaded / '+credit;};
            source.onerror=()=>q('status').textContent='Image could not load with capture permissions.';source.src=url;
          };
          card.append(img,label,btn,link);q('results').append(card);count++;
        }
        const context=document.createElement('div');context.className='time-context';
        for(const item of responses[1].query?.search||[]){
          const a=document.createElement('a');a.href='https://en.wikipedia.org/?curid='+item.pageid;a.target='_blank';a.rel='noopener';a.textContent=item.title;context.append(a);
        }
        if(context.childElementCount){const title=document.createElement('h4');title.textContent='Historical context / Wikipedia search';q('results').append(title,context);}
        q('status').textContent=count+' public-domain / CC0 candidates. Verify each source and date before publishing.';
      }catch(_){if(token===generation)q('status').textContent='Archive search unavailable. Check the network connection and try again.';}
    };
  }
  function randomScene(place){
    if(!place)return null;
    lat=place.lat;lon=place.lon;placeName=place.name;
    const years=[1850,1875,1900,1920,1945,1965,1985,2005,2025];
    year=years[Math.floor(Math.random()*years.length)];enabled=true;credit='';
    const input=document.querySelector('#time-travel [data-year]');if(input)input.value=year;
    return {year,seed:seed(lat,lon,year)};
  }
  function location(a,b,name){lat=a;lon=b;placeName=name||'';}
  function draw(ctx,w,h){
    if(!enabled)return;
    const e=year<1900?'ARCHIVE / EARLY INDUSTRIAL':year<1950?'ARCHIVE / ANALOG':'ARCHIVE / MODERN';
    ctx.save();ctx.fillStyle='rgba(30,19,10,'+(year<1900?.13:year<1950?.08:.015)+')';ctx.fillRect(0,0,w,h);
    if(!showCaption){ctx.restore();return;}
    ctx.fillStyle='rgba(5,9,9,.72)';ctx.fillRect(18,h-68,Math.min(w-36,Math.max(460,credit.length*8)),50);
    ctx.font='16px monospace';ctx.fillStyle='#c7d7ba';ctx.fillText(year+' / '+lat.toFixed(2)+' '+lon.toFixed(2)+' / '+e,30,h-46);
    if(credit){ctx.font='12px monospace';ctx.fillText(credit.slice(0,130),30,h-28);}
    ctx.restore();
  }
  function flightYear(a,b,y){lat=a;lon=b;year=y;placeName='';enabled=true;credit='';}
  window.aftertimeTimeTravel={mount,location,draw,randomScene,flightYear,clear(){enabled=false;credit='';}};
})();
