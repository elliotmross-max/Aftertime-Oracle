(() => {
  'use strict';
  const dbName='aftertime-startup-media-v1', setting='aftertime-startup-media-chance';
  let database=null;
  function open(){
    if(database)return database;
    database=new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(Error('Browser storage unavailable'));return;}
      const r=indexedDB.open(dbName,1);
      r.onupgradeneeded=()=>r.result.createObjectStore('media',{keyPath:'id'});
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });
    return database;
  }
  async function transaction(mode,fn){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('media',mode), result=fn(tx.objectStore('media'));
      tx.oncomplete=()=>resolve(result?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Storage aborted'));
    });
  }
  const list=()=>transaction('readonly',s=>s.getAll());
  function chance(){try{return Math.max(0,Math.min(1,Number(localStorage.getItem(setting)??'.5'))||0);}catch(_){return .5;}}
  function mount(root){
    if(!root)return;
    root.innerHTML='<h3>Startup media library</h3><p class="source-note">Optionally store selected photos or videos in this browser for random Stargate scenes on future launches. Files stay on this device. Choose files or a folder to import.</p><div class="visual-seq-tools"><label>ADD MEDIA <input data-files type="file" accept="image/*,video/*" multiple></label><label>ADD FOLDER <input data-folder type="file" accept="image/*,video/*" multiple webkitdirectory></label><label>MEDIA CHANCE <select data-chance><option value="0">Procedural only</option><option value=".5">Half of launches</option><option value="1">Every launch</option></select></label><button data-clear>REMOVE LIBRARY</button></div><small data-status role="status"></small>';
    const q=k=>root.querySelector('[data-'+k+']'), status=q('status');
    q('chance').value=String(chance()===.5?'.5':chance());
    q('chance').onchange=()=>{try{localStorage.setItem(setting,q('chance').value);}catch(_){}};
    async function report(){try{const rows=await list();status.textContent=rows.length+' startup media files stored locally.';}catch(_){status.textContent='Browser storage unavailable.';}}
    async function add(files){
      const selected=[...files].filter(f=>/^(image|video)\//.test(f.type)&&f.size>0&&f.size<=100*1024*1024);
      try{
        const rows=await list(), total=rows.reduce((n,r)=>n+r.file.size,0);
        let used=total, count=0;
        for(const f of selected){
          if(rows.length+count>=100||used+f.size>512*1024*1024)break;
          const id=crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random();
          await transaction('readwrite',s=>s.put({id,name:f.name,file:f}));used+=f.size;count++;
        }
        status.textContent=count+' files added. Library limited to 100 files / 512 MB; each file must be 100 MB or smaller.';
      }catch(_){status.textContent='Import failed. Browser storage may be full or unavailable.';}
    }
    q('files').onchange=e=>add(e.target.files);q('folder').onchange=e=>add(e.target.files);
    q('clear').onclick=async()=>{if(!confirm('Remove all stored startup media from this browser?'))return;try{await transaction('readwrite',s=>s.clear());await report();}catch(_){status.textContent='Could not remove the library.';}};
    report();
  }
  async function choose(){
    if(Math.random()>=chance())return null;
    try{const rows=await list();return rows.length?rows[Math.floor(Math.random()*rows.length)]:null;}catch(_){return null;}
  }
  function openMedia(row){
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(row.file), video=row.file.type.startsWith('video/');
      const el=document.createElement(video?'video':'img');
      if(video){el.muted=true;el.loop=true;el.playsInline=true;el.preload='auto';}
      const ready=()=>{if(video)el.play().catch(()=>{});resolve({el,url,name:row.name});};
      if(video)el.onloadeddata=ready;else el.onload=ready;
      el.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Media could not be decoded'));};el.src=url;
    });
  }
  window.aftertimeStartupLibrary={mount,choose,openMedia};
})();
