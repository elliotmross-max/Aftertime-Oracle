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
 const startUrl='http://127.0.0.1:'+server.address().port+'/';
 const page=await (await fetch('http://127.0.0.1:'+endpoint+'/json/new?about:blank',{method:'PUT',signal:AbortSignal.timeout(10000)})).json();
 const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{let timer=setTimeout(()=>j(Error('Chrome DevTools WebSocket open timed out')),5000);ws.onopen=()=>{clearTimeout(timer);r();};ws.onerror=e=>{clearTimeout(timer);j(e);};});
 let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}};
 const mark=label=>{if(process.env.ORACLE_PROGRESS)console.log('browser-check:',label)};
 const call=(method,params)=>new Promise((resolve,reject)=>{let n=++id,timer=setTimeout(()=>{pending.delete(n);reject(Error('Chrome DevTools call timed out: '+method));},15000);pending.set(n,m=>{clearTimeout(timer);resolve(m);});ws.send(JSON.stringify({id:n,method,params}));});
 await call('Runtime.enable',{});await call('Page.enable',{});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('aftertime-random-startup','off')"});
 await call('Emulation.setDeviceMetricsOverride',{width:Number(process.env.ORACLE_WIDTH||1440),height:Number(process.env.ORACLE_HEIGHT||900),deviceScaleFactor:1,mobile:process.env.ORACLE_MOBILE==='1'});
 await call('Page.navigate',{url:startUrl});
 const evalJS=async expression=>{let r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw Error(JSON.stringify(r.result.exceptionDetails));return r.result?.result?.value;};
 for(let i=0;i<100;i++){if(await evalJS("!!document.querySelector('.files-help-items button')"))break;await new Promise(r=>setTimeout(r,100));}
 const assert=require('node:assert/strict');
 assert.equal(await evalJS("document.querySelector('#full-studio-link').href===location.href && document.querySelector('#full-studio-link').hidden"),true,'full-page handoff points to this exact workspace and stays hidden in a top-level page');
 assert.equal(await evalJS("(()=>{let el=document.querySelector('.gate-boot.full-screen-startup'),r=el.getBoundingClientRect();return !!el&&getComputedStyle(el).position==='fixed'&&r.width>=innerWidth-1&&r.height>=innerHeight-1})()"),true,'startup overlay takes the whole browser viewport');
 for(let i=0;i<60;i++){if(await evalJS("!document.body.classList.contains('oracle-startup-active')"))break;await new Promise(r=>setTimeout(r,100));}
 const startupState=await evalJS("(()=>{let e=document.querySelector('#gate-boot');return {active:document.body.classList.contains('oracle-startup-active'),hidden:e?.hidden,opening:e?.classList.contains('opening'),signal:e?.style.getPropertyValue('--signal'),bootCopy:e?.querySelector('b')?.textContent,field:document.querySelector('#canvas-state')?.textContent}})()");
 assert.equal(await evalJS("!document.body.classList.contains('oracle-startup-active') && document.querySelector('#gate-boot').hidden"),true,'startup dissolve reveals the live workspace: '+JSON.stringify(startupState)+' / browser errors '+JSON.stringify(errors.map(e=>e.exception?.description||e.text)));
 async function click(selector){
   const point=await evalJS("(()=>{let el=document.querySelector("+JSON.stringify(selector)+");if(!el)throw Error('Missing element');el.scrollIntoView({block:'center',inline:'center'});let r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);return {x,y,hit:el.contains(h),target:{tag:el.tagName,class:el.className,rect:[r.x,r.y,r.width,r.height]},top:h&&{tag:h.tagName,id:h.id,class:h.className},scrolls:[...function*(n){while(n){yield [n.tagName,n.className,n.scrollTop,n.clientHeight,n.scrollHeight];n=n.parentElement}}(el)].slice(0,7)}})()");
   if(!point.hit){const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/tmp/oracle-covered.png',Buffer.from(shot.result.data,'base64'));}
   assert.equal(point.hit,true,'Element is covered: '+selector+' / '+JSON.stringify(point));
   if(process.env.ORACLE_MOBILE==='1'&&selector.includes('.studio-page-tabs')){
     /* Validate each target's actual in-viewport hit area above, then use the
        element's semantic activation. CDP's emulated touch/mouse coordinates
        drift while mobile scrollIntoView is settling. Keyboard/pad gestures
        continue through touch events; a real page swipe is also tested below. */
     await evalJS("document.querySelector("+JSON.stringify(selector)+")?.click()");
   }else if(process.env.ORACLE_MOBILE==='1'){
     await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y,id:1,radiusX:2,radiusY:2,force:1}]});
     await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
     await call('Input.dispatchMouseEvent',{type:'mousePressed',x:point.x,y:point.y,button:'left',clickCount:1});
     await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x,y:point.y,button:'left',clickCount:1});
   }
 }
 assert.equal(await evalJS("!!document.querySelector('.studio-audio-pane') && !!document.querySelector('.studio-visual-pane #field')"),true);
 assert.equal(await evalJS("document.querySelector('.brand p').textContent"),'AFTERTIME ORACLE Audio Visual Laboratory','brand subtitle describes the current product');
 assert.equal(await evalJS("document.querySelector('.studio-audio-pane h2').textContent==='AUDIO' && document.querySelector('.studio-visual-pane h2').textContent==='VISUAL'"),true,'workspace panels use concise AUDIO and VISUAL labels');
 assert.equal(await evalJS("document.querySelector('.studio-dual-workspace').dataset.workspaceMode"),await evalJS("matchMedia('(max-width:820px)').matches?'audio':'split'"),'Remote Studio opens in an uncluttered Audio workspace on touch-sized screens and Split on desktop');
 mark('startup and split workspace');
 await click('.studio-mode-nav [data-workspace-mode=audio]');
 mark('audio mode');
 assert.equal(await evalJS("document.querySelector('.studio-dual-workspace').dataset.workspaceMode==='audio' && getComputedStyle(document.querySelector('.studio-visual-pane')).display==='none'"),true,'AUDIO mode fills the workspace with audio controls');
 await click('.studio-mode-nav [data-workspace-mode=visual]');
 mark('visual mode');
 assert.equal(await evalJS("document.querySelector('.studio-dual-workspace').dataset.workspaceMode==='visual' && getComputedStyle(document.querySelector('.studio-audio-pane')).display==='none'"),true,'VISUAL mode fills the workspace with the visualizer');
 await click('.studio-mode-nav [data-workspace-mode=split]');
 mark('split mode restored');
 mark('audio / visual / split modes');
 assert.equal(await evalJS("document.querySelector('.studio-dual-workspace').dataset.workspaceMode==='split' && getComputedStyle(document.querySelector('.studio-audio-pane')).display!=='none' && getComputedStyle(document.querySelector('.studio-visual-pane')).display!=='none'"),true,'SPLIT mode restores both workspaces');
 assert.equal(await evalJS("typeof window.aftertimeOpenPresetBrowser==='function'"),true,'preset browser is mounted');
 assert.equal(await evalJS("document.querySelectorAll('.studio-section-tabs [data-section]').length"),3,'Remote Studio exposes the requested Synth, Sampler and Visualizer sections');
 assert.equal(await evalJS("document.querySelector('.studio-section-tabs [data-section=synth]').getAttribute('aria-selected')"),'true','Synth is the initial work area');
 assert.equal(await evalJS("document.querySelector('.studio-page-tabs [data-page=synth]').getAttribute('aria-selected')"),'true','Synth is the initial sound page');
 assert.equal(await evalJS("[...document.querySelectorAll('.studio-section-tabs [data-section]')].map(b=>b.textContent).join(',')"),'SYNTH,SAMPLER,VISUALIZER','Synth, sampler and visualizer are the only top-level work areas');
 assert.equal(await evalJS("['SYNTH / DRUM ENGINE','SEQUENCER / ARRANGE','INSTRUMENTS / DRUM ENGINES','PATCH BAY / MOD ROUTES','SAMPLER / PAD SAMPLES'].every(label=>[...document.querySelectorAll('.studio-page-tabs button')].some(b=>b.textContent===label))"),true,'Synth pages contain the drum engine, kit sequencing, pad samples and modulation routes');
 assert.equal(await evalJS("document.querySelector('.studio-visual-pane h2').textContent"),'VISUAL','visual heading stays concise while the global brand identifies the product');
 assert.equal(await evalJS("!!window.aftertimeVisualAutoReset && document.querySelector('#visual-auto-reset-disable').checked===false && Number(document.querySelector('#visual-auto-reset-minutes').value)===1"),true,'the visual reset defaults to one minute of inactivity and is enabled until explicitly disabled');
 assert.equal(await evalJS("(()=>{let r=document.querySelector('#field').getBoundingClientRect();return r.width>100&&r.height>60})()"),true);
 const navWidth=JSON.parse(await evalJS("(()=>{let p=document.querySelector('.studio-audio-pane'),n=p.querySelector('.studio-pages');return JSON.stringify({scroll:n.scrollWidth,client:n.clientWidth,pane:p.getBoundingClientRect().width,mode:document.querySelector('.studio-dual-workspace').dataset.workspaceMode})})()"));
 assert.ok(navWidth.scroll<=navWidth.client+2,'Audio navigation overflow: '+JSON.stringify(navWidth));
 if(process.env.ORACLE_MOBILE==='1'){
   const pageTabs=JSON.parse(await evalJS("(()=>{let n=document.querySelector('.studio-page-tabs'),r=n.getBoundingClientRect();return JSON.stringify({scroll:n.scrollWidth,client:n.clientWidth,buttons:[...n.querySelectorAll('button')].map(b=>{let x=b.getBoundingClientRect();return [x.left>=r.left-1,x.right<=r.right+1,x.width,x.height]})})})()"));
   assert.ok(pageTabs.scroll<=pageTabs.client+1,'Mobile audio page tabs must not be hidden in a sideways scroll strip: '+JSON.stringify(pageTabs));
   assert.ok(pageTabs.buttons.length>0&&pageTabs.buttons.every(([left,right,width,height])=>left&&right&&width>30&&height>=38),'Every mobile audio page tab must have a visible, 40 px-class touch target: '+JSON.stringify(pageTabs));
 }
 await click('.studio-section-tabs [data-section="visualizer"]');
 if(await evalJS("matchMedia('(max-width:620px)').matches"))await click('.studio-mode-nav [data-workspace-mode=visual]');
 assert.equal(await evalJS("document.querySelector('.gate-page-nav').tagName==='NAV' && !document.querySelector('.gate-reroll-button') && !!document.querySelector('.visual-randomize-button')"),true,'Stargate keeps its primary navigation and the single Randomize All action visible');
 assert.equal(await evalJS("!!document.querySelector('.visual-auto-toggle') && !!document.querySelector('.visual-reset-countdown') && !!document.querySelector('.visual-auto-options')"),true,'automatic visual randomization is visible with a countdown and settings');
 await click('.gate-section-tabs [data-gate-category=FX]');
 await click('.gate-bank-tabs [data-gate-page="GLOBAL FX"]');
 assert.equal(await evalJS("document.querySelector('.gate-page-panel:not([hidden])').dataset.gatePage==='GLOBAL FX' && document.querySelector('.gate-bank-tabs [data-gate-page=\"GLOBAL FX\"]').getAttribute('aria-pressed')==='true'"),true,'Stargate categories open visible, directly addressable control pages');
 await click('.gate-section-tabs [data-gate-category=all]');
 assert.equal(await evalJS("[...document.querySelectorAll('.gate-page-panel')].every(p=>!p.hidden)"),true,'ALL CONTROLS exposes the full visual instrument');
 await click('.gate-section-tabs [data-gate-category=CULTURE]');
 assert.equal(await evalJS("document.querySelector('.gate-page-panel:not([hidden])').dataset.gatePage==='ART / DANCE' && document.querySelectorAll('#art-direction select').length===3"),true,'art history and dance controls have a dedicated, reachable Stargate page');
 await click('.gate-section-tabs [data-gate-category=all]');
 await click('.gate-control-search');
 await evalJS("(()=>{let s=document.querySelector('.gate-control-search');s.value='midi';s.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evalJS("document.querySelectorAll('.gate-page-panel:not([hidden])').length>0 && document.querySelector('.gate-search-status').textContent.includes('match')"),true,'visual control search filters all Stargate pages');
 await evalJS("(()=>{let s=document.querySelector('.gate-control-search');s.value='';s.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evalJS("document.querySelector('.studio-skin-control select').value==='obsidian' && document.querySelector('.studio-skin-control input[type=range]').getAttribute('aria-label')==='Remote Studio interface brightness'"),true,'skin and brightness controls are visible in the Remote Studio header');
 await click('.studio-mode-nav [data-workspace-mode=visual]');
 const visualScrollState=await evalJS("(()=>({narrow:matchMedia('(max-width:820px)').matches,root:getComputedStyle(document.documentElement).overflowY,body:getComputedStyle(document.body).overflowY,params:getComputedStyle(document.querySelector('.visual-parameter-scroll')).overflowY,workspace:getComputedStyle(document.querySelector('.studio-dual-workspace')).overflow,display:getComputedStyle(document.querySelector('.studio-visual-pane')).display}))()");
 assert.equal(await evalJS("matchMedia('(max-width:820px)').matches ? (getComputedStyle(document.documentElement).overflowY==='auto' && getComputedStyle(document.querySelector('.visual-parameter-scroll')).overflowY==='visible') : (getComputedStyle(document.querySelector('.studio-visual-pane')).display==='grid' && getComputedStyle(document.querySelector('.visual-parameter-scroll')).overflowY==='auto')"),true,'Visual controls remain reachable by page scrolling on touch screens and use a dedicated pane on desktop: '+JSON.stringify(visualScrollState));
 if(await evalJS("matchMedia('(max-width:620px)').matches")){
   const before=await evalJS("({y:scrollY,max:document.documentElement.scrollHeight-innerHeight})");
   assert.ok(before.max>100,'Mobile visual studio must have a real page scroll range: '+JSON.stringify(before));
   const x=await evalJS('Math.round(innerWidth/2)'),start=await evalJS('Math.round(innerHeight*.82)'),end=await evalJS('Math.round(innerHeight*.26)');
   await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:start,id:1,radiusX:3,radiusY:3,force:1}]});
   await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:end,id:1,radiusX:3,radiusY:3,force:1}]});
   await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await new Promise(r=>setTimeout(r,180));
   const after=await evalJS("({y:scrollY,focused:document.querySelector('.visual-parameter-scroll')?.getBoundingClientRect().top})");
   assert.ok(after.y>before.y,'A finger swipe must move the actual mobile page so lower visual controls can be reached: '+JSON.stringify({before,after}));
 }
 mark('Stargate controls, randomizer, search, skin and full visual layout');
 if(await evalJS("matchMedia('(max-width:620px)').matches"))await click('.studio-mode-nav [data-workspace-mode=split]');
 assert.equal(await evalJS("document.body.dataset.studioPage==='video' && document.querySelector('.studio-visual-pane h2').textContent==='VISUAL'"),true,'visual section keeps the concise VISUAL name');
 await click('.studio-mode-nav [data-workspace-mode=audio]');
 await click('.studio-section-tabs [data-section="synth"]');
 assert.equal(await evalJS("document.body.dataset.studioPage==='synth' && document.querySelector('.studio-visual-pane h2').textContent==='VISUAL'"),true,'leaving Stargate keeps the concise visual heading');
 await click('.studio-links summary');
 assert.equal(await evalJS("document.querySelector('.studio-links').open"),true);
 mark('manual and record view');
 await evalJS("window.menuClickInfo=[];document.addEventListener('click',e=>{if(e.target.closest?.('.files-help-items'))window.menuClickInfo.push({tag:e.target.tagName,text:e.target.textContent,x:e.clientX,y:e.clientY,hit:document.elementFromPoint(e.clientX,e.clientY)?.tagName})},{capture:true})");
 await click('.files-help-items button');
 for(let i=0;i<50;i++){if(await evalJS("document.querySelector('.oracle-manual-dialog iframe').srcdoc.includes('Start here')"))break;await new Promise(r=>setTimeout(r,100));}
 const menuClickInfo=await evalJS("JSON.stringify({events:window.menuClickInfo,viewport:[innerWidth,document.documentElement.clientWidth,document.documentElement.scrollWidth],menu:(()=>{let e=document.querySelector('.studio-links'),r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})(),button:(()=>{let r=document.querySelector('.files-help-items button').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()})");
 assert.equal(await evalJS("document.querySelector('.oracle-manual-dialog').open && document.querySelector('.oracle-manual-dialog iframe').srcdoc.includes('Start here')"),true,'manual dialog opens and loads readable content / '+menuClickInfo);
 await click('.oracle-manual-dialog header button');
 await click('.studio-links summary');
 await click('.files-help-items button:nth-child(2)');
 assert.equal(await evalJS("!!document.querySelector('.inline-record-view #field')"),true);
 assert.equal(await evalJS("document.querySelector('.studio-dual-workspace').dataset.workspaceMode==='visual'"),true,'Record View expands the visual workspace');
 await click('.record-view-bar button');
 assert.equal(await evalJS("!!document.querySelector('.inline-record-view')"),false);
 assert.equal(await evalJS("document.querySelector('.studio-dual-workspace').dataset.workspaceMode==='audio'"),true,'Return to Studio restores the previous workspace');
 await click('.studio-links summary');
 await click('.files-help-items button:nth-child(3)');
 assert.equal(await evalJS("document.body.dataset.studioPage==='project' && document.querySelector('.studio-section-tabs [data-section=synth]').getAttribute('aria-selected')==='true'"),true,'Project remains reachable from File without replacing the three main sections');

 await click('.studio-section-tabs [data-section="synth"]');
 await evalJS("window.schwungRemote.setParam('overtake_dsp:track_select','2')");
 await new Promise(r=>setTimeout(r,200));
 assert.equal(await evalJS("document.querySelector('.studio-section-tabs [data-section=synth]').getAttribute('aria-selected')==='true' && document.body.dataset.studioPage==='sequence' && !document.querySelector('.studio-section-tabs [data-section=drum]')"),true,'Selecting a drum track keeps the Synth area selected and opens its shared sequencer');
 await click('.studio-section-tabs [data-section="synth"]');
 await click('.studio-page-tabs [data-page=sequence]');
 assert.equal(await evalJS("document.querySelector('.studio-page-tabs [data-page=sequence]').getAttribute('aria-selected')"),'true','Opening Play selects the sequencer page');
 await click('.quick-mixer-button');
 assert.equal(await evalJS("document.body.dataset.studioPage==='master' && document.querySelector('.studio-page-tabs [data-page=master]').getAttribute('aria-selected')==='true'"),true,'Mix opens the master mixer page');
 await click('.studio-section-tabs [data-section="synth"]');
 assert.equal(await evalJS("document.body.dataset.studioPage==='sequence'"),true,'Returning to Synth restores the shared drum sequence page');
 await click('.studio-section-tabs [data-section="synth"]');
 await click('.studio-page-tabs [data-page=sequence]');
 await click('#rack-tracks button:first-child');
 await new Promise(r=>setTimeout(r,200));
 assert.equal(await evalJS("document.querySelector('.sequence-lane-status').textContent"),'Track 1 / Synth notes');
 await click('#rack-tracks button:nth-child(3)');
 await click('.studio-section-tabs [data-section="synth"]');
 await click('.studio-page-tabs [data-page=sequence]');
 assert.equal(await evalJS("document.querySelectorAll('#drum-controls [data-pad-env]').length"),8,'the focused pad Remote Studio has eight envelope controls');
 assert.equal(await evalJS("document.querySelectorAll('#drum-controls [data-pad-lfo]').length"),8,'the focused pad Remote Studio has eight LFO controls');
 assert.equal(await evalJS("document.querySelector('#drum-controls h4').textContent.includes('FILTER')"),true,'the pad editing panel keeps its filter controls in the same sound editor');
 assert.equal(await evalJS("(()=>{let e=document.querySelector('#drum-controls [data-pad-env=\"6\"]');e.value='0.5';e.dispatchEvent(new Event('change',{bubbles:true}));return window.sent.some(([k,v])=>k==='overtake_dsp:padenv_0_6'&&v==='0.5')})()"),true,'Remote Studio envelope curve edits write the selected pad parameter');
 assert.equal(await evalJS("(()=>{let e=document.querySelector('#drum-controls [data-pad-lfo=\"4\"]');e.value='1';e.dispatchEvent(new Event('change',{bubbles:true}));return window.sent.some(([k,v])=>k==='overtake_dsp:padlfo_0_4'&&v==='1')})()"),true,'Remote Studio LFO sync edits write the selected pad parameter');

 if(process.env.ORACLE_INSPECT)console.log(await evalJS(`JSON.stringify(Object.fromEntries(['.studio','.studio-dual-workspace','.studio-audio-pane','.studio-visual-pane','.studio-pages','.operator-bar','.rack-controls','.track-tabs','.studio-pages','.live-track-meters','.rack-options','.parameter-scroll','.preview-dock','.canvas-wrap','.visual-parameter-scroll'].map(s=>{let e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return [s,[r.x,r.y,r.width,r.height,e.scrollWidth,e.clientWidth,c.display,c.overflow,c.position,c.flexDirection,c.margin,c.width,c.maxHeight]]})))`));
 if(process.env.ORACLE_SCREENSHOT){const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.ORACLE_SCREENSHOT,Buffer.from(shot.result.data,'base64'));}
 await click('.studio-section-tabs [data-section="synth"]');
 await click('#rack-tracks button:first-child');
 await new Promise(r=>setTimeout(r,200));
 await evalJS("window.aftertimeModuleBridge.openPage('sequence','synth')");
 if(process.env.ORACLE_DEBUG)console.log('KEYBOARD',await evalJS("(()=>{let k=document.querySelector('#keyboard'),p=k.parentElement,r=k.getBoundingClientRect();return JSON.stringify({page:document.body.dataset.studioPage,hidden:k.hidden,display:getComputedStyle(k).display,parent:p.className,parentHidden:p.closest('.studio-page')?.hidden,rect:[r.x,r.y,r.width,r.height],rack:document.querySelector('#rack-tracks').innerText,mode:document.querySelector('.studio-dual-workspace').dataset.workspaceMode})})()"));
 await click('#keyboard button');
 mark('instrument pages and note interaction');
 assert.equal(await evalJS("window.sent.some(([k])=>k==='overtake_dsp:play_note') && window.sent.some(([k])=>k==='overtake_dsp:play_release')"),true);
 await click('.studio-section-tabs [data-section="sampler"]');
 await click('.studio-page-tabs [data-page="sampler"]');
 const samplerOpened=await evalJS("(()=>({pageHidden:document.querySelector('#page-sampler').hidden,open:document.querySelector('#page-sampler details').open,section:document.querySelector('.studio-section-tabs [aria-selected=true]')?.dataset.section,page:document.querySelector('.studio-page-tabs [aria-selected=true]')?.dataset.page,mode:document.querySelector('.studio-dual-workspace').dataset.workspaceMode}))()");
 assert.equal(samplerOpened.pageHidden===false&&samplerOpened.open,true,'Sampler page and its import panel should open together: '+JSON.stringify(samplerOpened));
 await evalJS("(()=>{let s=document.querySelector('#synth-preset');s.value='1';s.dispatchEvent(new Event('change'));})()");
 assert.equal(await evalJS("window.sent.some(([k,v])=>k==='overtake_dsp:synth_preset' && v==='1')"),true);
 await evalJS("window.aftertimeOpenPresetBrowser(0,0)");
 assert.equal(await evalJS("Boolean(!document.querySelector('.preset-browser-panel').hidden && document.querySelector('.preset-browser-list button'))"),true,'preset browser opens with its categorized list');
 await click('.preset-browser-fold');
 const foldState=await evalJS("(()=>{let p=document.querySelector('.preset-browser-panel'),b=document.querySelector('.preset-browser-fold'),r=b.getBoundingClientRect();return {collapsed:p.classList.contains('is-collapsed'),expanded:b.getAttribute('aria-expanded'),list:getComputedStyle(document.querySelector('.preset-browser-list')).display,rect:[r.x,r.y,r.width,r.height]}})()");
 assert.equal(await evalJS("document.querySelector('.preset-browser-panel').classList.contains('is-collapsed') && document.querySelector('.preset-browser-fold').getAttribute('aria-expanded')==='false' && getComputedStyle(document.querySelector('.preset-browser-list')).display==='none'"),true,'preset browser folds without closing the current selection: '+JSON.stringify(foldState));
 await click('.preset-browser-fold');
 assert.equal(await evalJS("!document.querySelector('.preset-browser-panel').classList.contains('is-collapsed') && document.querySelector('.preset-browser-fold').getAttribute('aria-expanded')==='true'"),true,'preset browser unfolds on demand');
 await click('.preset-browser-header button:last-child');
 assert.equal(errors.length,0,'Browser exceptions: '+JSON.stringify(errors));
 mark('preset browser and final exception check');
 console.log('Files / Help, combined Play, audition, sampler and preset selection passed');
 ws.close();
 }finally{proc.kill();server.close();setTimeout(()=>fs.rmSync(profile,{recursive:true,force:true}),1000).unref();}
})().catch(e=>{console.error(e);process.exitCode=1});
