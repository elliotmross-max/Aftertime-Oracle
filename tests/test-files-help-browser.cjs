const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'../src/overtake/aftertime_oracle');
const server=http.createServer((req,res)=>{
 let pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/static/schwung-remote-api.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end(`let cb,track=0,types='SSDD';window.sent=[];window.schwungRemote={onParamChange:f=>{cb=f},setParam:(key,value)=>{window.sent.push([key,value]);key=key.replace('overtake_dsp:','');if(key==='track_select')track=Number(value);if(key==='track_mode')types=types.slice(0,track)+(Number(value)?'D':'S')+types.slice(track+1);if(key==='track_select'||key==='track_mode')queueMicrotask(()=>cb?.({'overtake_dsp:track_select':track,'overtake_dsp:track_mode':types[track]==='D'?1:0,'overtake_dsp:rack_types':types}));return Promise.resolve();}};`);return;}
 let f=path.join(root,pathname==='/'?'web_ui.html':pathname);
 if(!f.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':({'.js':'application/javascript','.css':'text/css','.html':'text/html','.json':'application/json'})[path.extname(f)]||'application/octet-stream'});res.end(b);});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'oracle-chrome-'));
 const chrome=process.env.CHROME_PATH||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome');
 const proc=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank']);
 proc.on('error',e=>{server.close();fs.rmSync(profile,{recursive:true,force:true});console.error('Unable to launch Chrome at '+chrome+': '+e.message);process.exitCode=1;});
 let endpoint='';
 proc.stderr.on('data',b=>{let m=String(b).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);if(m)endpoint=m[1];});
 try{
 for(let i=0;i<100&&!endpoint;i++)await new Promise(r=>setTimeout(r,100));
 if(!endpoint)throw Error('Chrome did not start');
 const page=await (await fetch('http://127.0.0.1:'+endpoint+'/json/new?http://127.0.0.1:'+server.address().port+'/',{method:'PUT'})).json();
 const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}};
 const call=(method,params)=>new Promise(r=>{let n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method,params}));});
 const evalJS=async expression=>{let r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw Error(JSON.stringify(r.result.exceptionDetails));return r.result?.result?.value;};
 for(let i=0;i<100;i++){if(await evalJS("!!document.querySelector('.files-help-items button')"))break;await new Promise(r=>setTimeout(r,100));}

 await call('Runtime.enable',{});
 const assert=require('node:assert/strict');
 if(process.env.ORACLE_VIEWPORT)await call('Emulation.setDeviceMetricsOverride',{width:Number(process.env.ORACLE_WIDTH||1440),height:Number(process.env.ORACLE_HEIGHT||900),deviceScaleFactor:1,mobile:false});
 async function click(selector){
   const point=await evalJS("(()=>{let el=document.querySelector("+JSON.stringify(selector)+");if(!el)throw Error('Missing element');el.scrollIntoView({block:'nearest'});let r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}})()");
   if(!point.hit){const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/tmp/oracle-covered.png',Buffer.from(shot.result.data,'base64'));}
   assert.equal(point.hit,true,'Element is covered: '+selector);
   await call('Input.dispatchMouseEvent',{type:'mousePressed',x:point.x,y:point.y,button:'left',clickCount:1});
   await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x,y:point.y,button:'left',clickCount:1});
 }
 assert.equal(await evalJS("!!document.querySelector('.studio-audio-pane') && !!document.querySelector('.studio-visual-pane #field')"),true);
 assert.equal(await evalJS("typeof window.aftertimeOpenPresetBrowser==='function'"),true,'preset browser is mounted');
 assert.equal(await evalJS("document.querySelectorAll('.studio-section-tabs [data-section]').length"),6,'Remote Studio exposes six work areas');
 assert.equal(await evalJS("document.querySelector('.studio-section-tabs [data-section=sound]').getAttribute('aria-selected')"),'true','Sound is the initial work area');
 assert.equal(await evalJS("document.querySelector('.studio-page-tabs [data-page=synth]').getAttribute('aria-selected')"),'true','Synth is the initial sound page');
 assert.equal(await evalJS("[...document.querySelectorAll('.studio-section-tabs [data-section]')].map(b=>b.textContent).join(',')"),'SESSION,ARRANGEMENT,SOUND,STARGATE,MIX,PROJECT','Primary work areas stay concise and stable');
 assert.equal(await evalJS("document.querySelector('.studio-visual-pane h2').textContent"),'VISUAL FIELD','Sound pages keep the visual preview heading while the global brand stays Aftertime Oracle');
 assert.equal(await evalJS("(()=>{let r=document.querySelector('#field').getBoundingClientRect();return r.width>100&&r.height>60})()"),true);
 assert.equal(await evalJS("(()=>{let p=document.querySelector('.studio-audio-pane'),n=p.querySelector('.studio-pages');return n.scrollWidth<=n.clientWidth+2})()"),true,'Audio navigation overflow');
 if(await evalJS("matchMedia('(max-width:620px)').matches"))await click('.studio-mobile-nav button:nth-child(2)');
 await click('.gate-section-tabs button:nth-child(4)');
 assert.equal(await evalJS("!!document.querySelector('.gate-section-tabs button:nth-child(4).active')"),true);
 if(await evalJS("matchMedia('(max-width:620px)').matches"))await click('.studio-mobile-nav button:first-child');
 await click('.studio-section-tabs [data-section="stargate"]');
 assert.equal(await evalJS("document.body.dataset.studioPage==='video' && document.querySelector('.studio-visual-pane h2').textContent==='STARGATE FIELD'"),true,'Stargate Field is named when its work area is selected');
 if(await evalJS("matchMedia('(max-width:620px)').matches"))await click('.studio-mobile-nav button:first-child');
 await click('.studio-section-tabs [data-section="sound"]');
 assert.equal(await evalJS("document.body.dataset.studioPage==='synth' && document.querySelector('.studio-visual-pane h2').textContent==='VISUAL FIELD'"),true,'Leaving Stargate returns the visual preview heading');
 await click('.studio-links summary');
 assert.equal(await evalJS("document.querySelector('.studio-links').open"),true);
 await click('.files-help-items button');
 for(let i=0;i<50;i++){if(await evalJS("document.querySelector('.oracle-manual-dialog iframe').srcdoc.includes('Start here')"))break;await new Promise(r=>setTimeout(r,100));}
 assert.equal(await evalJS("document.querySelector('.oracle-manual-dialog').open && document.querySelector('.oracle-manual-dialog iframe').srcdoc.includes('Start here')"),true);
 await click('.oracle-manual-dialog header button');
 await click('.studio-links summary');
 await click('.files-help-items button:nth-child(2)');
 assert.equal(await evalJS("!!document.querySelector('.inline-record-view #field')"),true);
 await click('.record-view-bar button');
 assert.equal(await evalJS("!!document.querySelector('.inline-record-view')"),false);

 await evalJS("window.schwungRemote.setParam('overtake_dsp:track_select','2')");
 await new Promise(r=>setTimeout(r,200));
 await click('.studio-section-tabs [data-section="arrangement"]');
 assert.equal(await evalJS("document.querySelector('.studio-page-tabs [data-page=sequence]').getAttribute('aria-selected')"),'true','Opening Play selects the sequencer page');
 await click('.studio-section-tabs [data-section="mix"]');
 assert.equal(await evalJS("document.body.dataset.studioPage==='master' && document.querySelector('.studio-page-tabs [data-page=master]').getAttribute('aria-selected')==='true'"),true,'Mix opens the master mixer page');
 await click('.studio-section-tabs [data-section="project"]');
 assert.equal(await evalJS("document.body.dataset.studioPage==='project'"),true,'Project opens the project page');
 await click('.studio-section-tabs [data-section="sound"]');
 assert.equal(await evalJS("document.body.dataset.studioPage==='synth'"),true,'Returning to Sound restores its last selected page');
 await click('.studio-section-tabs [data-section="arrangement"]');
 await click('#rack-tracks button:first-child');
 await new Promise(r=>setTimeout(r,200));
 assert.equal(await evalJS("document.querySelector('.sequence-lane-status').textContent"),'Track 1 / Synth notes');

 if(process.env.ORACLE_INSPECT)console.log(await evalJS(`JSON.stringify(Object.fromEntries(['.studio','.studio-dual-workspace','.studio-audio-pane','.studio-visual-pane','.studio-pages','.operator-bar','.rack-controls','.track-tabs','.studio-pages','.live-track-meters','.rack-options','.parameter-scroll','.preview-dock','.canvas-wrap','.visual-parameter-scroll'].map(s=>{let e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return [s,[r.x,r.y,r.width,r.height,e.scrollWidth,e.clientWidth,c.display,c.overflow,c.position,c.flexDirection,c.margin,c.width,c.maxHeight]]})))`));
 if(process.env.ORACLE_SCREENSHOT){const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.ORACLE_SCREENSHOT,Buffer.from(shot.result.data,'base64'));}
 await click('#keyboard button');
 assert.equal(await evalJS("window.sent.some(([k])=>k==='overtake_dsp:play_note') && window.sent.some(([k])=>k==='overtake_dsp:play_release')"),true);
 await click('.studio-section-tabs [data-section="sound"]');
 await click('.studio-page-tabs [data-page="sampler"]');
 assert.equal(await evalJS("!document.querySelector('#page-sampler').hidden && document.querySelector('#page-sampler details').open"),true);
 await evalJS("(()=>{let s=document.querySelector('#synth-preset');s.value='1';s.dispatchEvent(new Event('change'));})()");
 assert.equal(await evalJS("window.sent.some(([k,v])=>k==='overtake_dsp:synth_preset' && v==='1')"),true);
 await evalJS("window.aftertimeOpenPresetBrowser(0,0)");
 assert.equal(await evalJS("Boolean(!document.querySelector('.preset-browser-panel').hidden && document.querySelector('.preset-browser-list button'))"),true,'preset browser opens with its categorized list');
 await click('.preset-browser-fold');
 assert.equal(await evalJS("document.querySelector('.preset-browser-panel').classList.contains('is-collapsed') && document.querySelector('.preset-browser-fold').getAttribute('aria-expanded')==='false' && getComputedStyle(document.querySelector('.preset-browser-list')).display==='none'"),true,'preset browser folds without closing the current selection');
 await click('.preset-browser-fold');
 assert.equal(await evalJS("!document.querySelector('.preset-browser-panel').classList.contains('is-collapsed') && document.querySelector('.preset-browser-fold').getAttribute('aria-expanded')==='true'"),true,'preset browser unfolds on demand');
 await click('.preset-browser-header button:last-child');
 assert.equal(errors.length,0,'Browser exceptions: '+JSON.stringify(errors));
 console.log('Files / Help, combined Play, audition, sampler and preset selection passed');
 ws.close();
 }finally{proc.kill();server.close();setTimeout(()=>fs.rmSync(profile,{recursive:true,force:true}),1000).unref();}
})().catch(e=>{console.error(e);process.exitCode=1});
