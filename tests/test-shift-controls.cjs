const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
const uiSource=fs.readFileSync(path.join(root,'ui.js'),'utf8');
const calls=[],stepLeds=new Map(),buttonLeds=new Map(),samplerCalls=[],displayLines=[];let invalidations=0,hostRecording=false,hostRecordingPath='';
const ctx={console,Date,Math,Set,Map,Uint8Array,Float32Array,
 MoveWhiteLeds:[],MovePads:Array.from({length:32},(_,i)=>68+i),MoveSteps:Array.from({length:16},(_,i)=>16+i),
 MoveStep1UI:16,MoveStep2UI:17,MoveStep3UI:18,MoveStep4UI:19,MoveStep5UI:20,MoveStep6UI:21,MoveStep7UI:22,MoveStep8UI:23,
 MoveStep9UI:24,MoveStep10UI:25,MoveStep11UI:26,MoveStep12UI:27,MoveStep13UI:28,MoveStep14UI:29,MoveStep15UI:30,MoveStep16UI:31,
 MoveShift:49,MoveMasterTouch:8,MoveMainKnob:14,MoveMainButton:3,MoveRow1:43,MoveRow2:42,MoveRow3:41,MoveRow4:40,
 MoveKnob1:71,MoveKnob8:78,MoveLeft:62,MoveRight:63,MoveUp:55,MoveDown:54,MovePlay:85,MoveRec:86,
 MoveCopy:60,MoveDelete:119,MoveUndo:56,MoveMute:88,MoveMenu:50,MoveBack:51,MoveLoop:58,
 Blue:33,DarkGrey:119,LightAmber:38,LightGrey:118,White:120,Black:0,MintGreen:44,GreyBlue:55,BrightRed:1,DarkGreen:83,
 LightOrange:37,Sand:39,BrightOrange:3,PaleSalmon:36,DeepRed:65,Rose:24,AzureBlue:16,SkyBlue:47,LightBlue:48,
 PaleGreen:43,TealGreen:12,PaleSeaGreen:53,SteelGrey:56,BlueViolet:18,MauveGrey:59,
 WhiteLedOff:0,WhiteLedDim:16,WhiteLedBright:124,
 shadow_set_param:(...x)=>calls.push(x),decodeDelta:x=>x===127?-1:x,
 clear_screen:()=>displayLines.length=0,print:(x,y,text)=>displayLines.push(String(text)),set_pixel:()=>{},fill_rect:()=>{},draw_rect:()=>{},
 host_ensure_dir:()=>true,
 host_sampler_start:p=>{samplerCalls.push(['start',p]);hostRecordingPath=p;hostRecording=true;return true;},
 host_sampler_stop:()=>{samplerCalls.push(['stop']);hostRecording=false;return true;},
 host_sampler_is_recording:()=>hostRecording,
 setLED:(n,c)=>stepLeds.set(n,c),setButtonLED:(n,c)=>buttonLeds.set(n,c),invalidateLedCache(){invalidations++}};
vm.createContext(ctx);
for(const file of ['live-locks.js','scale-catalog.js','performance-banks.js','parameter-pages.js','drum-browser.js','morph-tonal.js','ui.js']){
 const src=fs.readFileSync(path.join(root,file),'utf8').replace(/^import[\s\S]*?;\n/gm,'');
 vm.runInContext(src,ctx,{filename:file});
}
const colorFor=(voice,model,variant)=>{
 const chars=Array(88).fill('0');chars[voice]=String(variant);
 vm.runInContext(`voiceSettings[${voice}][0]=${model};values.pad_variants='${chars.join('')}'`,ctx);
 return vm.runInContext(`drumRoleColor(${voice})`,ctx);
};
assert.equal(colorFor(0,0,0),ctx.LightAmber,'kick bank begins in warm amber');
assert.equal(colorFor(1,4,0),ctx.BrightRed,'snare/clap bank begins in red');
assert.equal(colorFor(2,8,0),ctx.Blue,'hat/cymbal bank begins in blue');
assert.equal(colorFor(3,12,0),ctx.MintGreen,'percussion bank begins in green');
assert.equal(colorFor(15,15,0),ctx.MauveGrey,'glitch voice has a distinct cool-metal cue');
assert.notEqual(colorFor(0,0,0),colorFor(0,0,1),'nearby circuit variants use a shade from the same warm family');
assert.notEqual(colorFor(1,4,0),colorFor(1,4,1),'snare variations keep their role color family while changing shade');
assert.notEqual(colorFor(2,8,0),colorFor(2,8,1),'hat variations keep their role color family while changing shade');
assert.notEqual(colorFor(3,12,0),colorFor(3,12,1),'percussion variations keep their role color family while changing shade');
vm.runInContext("for(let i=0;i<88;i++)voiceSettings[i]=[(i%4)*4,.5,.42,.55,.75,.5,.5,.5];values.pad_variants=''",ctx);
const oscillatorPage=ctx.aftertimeSynthPages.find(p=>p.id===25);
assert(oscillatorPage,'oscillator bank is present');
assert.deepEqual(Array.from(oscillatorPage.keys),['waveform','pulse_width','sub','noise','osc2_shape','osc2_interval','osc2_mix','osc2_width']);
assert.deepEqual(Array.from(ctx.aftertimeSynthPages.find(p=>p.id===26).keys),['voice_mode','osc2_semitones','vibrato','fifth','sub','noise','spread','level']);
const droneLayers=ctx.aftertimeSynthPages.find(p=>p.id===66);
assert.deepEqual(Array.from(droneLayers.keys),['osc2_shape','osc2_interval','osc2_mix','fm_depth','fm_ratio','sub','fifth','spread']);
assert.equal(vm.runInContext('PAGE_NAMES[66]',ctx),'DRONE / LAYERS','the new layer page is named on the Move OLED');
assert.equal(vm.runInContext('PAGE_NAMES[67]',ctx),'SPECTRAL ORBIT','spectral orbit keeps its own page label');
assert.equal(vm.runInContext('PAGE_NAMES[30]',ctx),'EXIT TO MOVE','synth page ids do not shadow the Move exit action');
assert(vm.runInContext('menuPages().includes(66)&&menuPages().includes(67)',ctx),'jog navigation reaches drone layers and spectral orbit');
assert(!ctx.aftertimeSynthPages.some(p=>p.name==='PITCH TUNING'),'pitch controls stay with the voice controls instead of a dedicated tuning page');
const cc=(id,v=127)=>ctx.onMidiMessageInternal([0xb0,id,v]);
function flushStepOutputs(){
 vm.runInContext('paintStepLeds()',ctx);
 for(let i=0;i<8;i++)vm.runInContext('frame+=2;paintStepOutputBatch()',ctx);
}
cc(ctx.MoveShift);flushStepOutputs();
vm.runInContext('draw()',ctx);
assert(displayLines.includes('SHIFT / QUICK ACCESS'),'Shift overview uses a compact high-contrast heading');
assert.equal(displayLines.length,6,'Shift overview fits six clear lines on the 128x64 OLED');
assert(displayLines.every(line=>line.length<=21),'Shift overview labels fit the Move OLED text width');
for(const i of [0,1,2,3,4,5,6,8,9,10,11,14,15])assert.equal(buttonLeds.get(16+i),ctx.WhiteLedBright,'legend lamp for Shift + Step '+(i+1));
for(const i of [7,12,13])assert.equal(buttonLeds.get(16+i),ctx.WhiteLedOff,'host-owned or inapplicable legend lamp for Step '+(i+1));
cc(ctx.MoveSteps[3]);cc(ctx.MoveSteps[3],0);
assert.equal(vm.runInContext('page===24',ctx),true,'Shift + Step 4 opens the mixer directly');
assert.equal(stepLeds.get(ctx.MoveSteps[0]),ctx.LightAmber,'RGB step lamp remains independent from its legend lamp');
const pageBeforeSynthLayout=vm.runInContext('page',ctx);
cc(ctx.MoveSteps[7]);cc(ctx.MoveSteps[7],0);
assert.equal(vm.runInContext('page',ctx),pageBeforeSynthLayout,'Shift + Step 8 does not change synth layout');
assert.equal(vm.runInContext('drumPitches',ctx),true,'Shift + Step 8 has no synth-side effect');
vm.runInContext('trackMode=1;stepLedsDirty=true',ctx);flushStepOutputs();
assert.equal(buttonLeds.get(23),ctx.WhiteLedBright,'Step 8 legend appears for drum tracks');
cc(ctx.MoveSteps[7]);cc(ctx.MoveSteps[7],0);
assert.equal(vm.runInContext('drumPitches',ctx),false,'Shift + Step 8 toggles 16 Pitches on drum tracks');
vm.runInContext('trackMode=0',ctx);cc(ctx.MoveShift);flushStepOutputs();
cc(ctx.MoveSteps[5]);cc(ctx.MoveSteps[5],0);assert(calls.some(x=>x[1]==='overtake_dsp:click_on'&&x[2]==='1'));
assert.equal(vm.runInContext('shiftHeld&&page===31&&!shiftOverview',ctx),true,'Shift + Step 6 jumps to its parameter page without releasing Shift');
vm.runInContext('draw()',ctx);assert(displayLines.some(line=>line.startsWith('TEMPO ')),'the destination page replaces the Shift cheat sheet immediately');
assert(displayLines.every(line=>!line.includes('SHIFT / QUICK ACCESS')),'the cheat sheet no longer covers the selected controls');
flushStepOutputs();assert.equal(buttonLeds.get(21),ctx.WhiteLedBright,'shortcut legend lamps stay lit on the destination page');
cc(ctx.MoveSteps[11]);cc(ctx.MoveSteps[11],0);assert(calls.some(x=>x[1]==='overtake_dsp:hold'&&x[2]==='1'));
cc(ctx.MoveSteps[12]);cc(ctx.MoveSteps[12],0);assert.equal(vm.runInContext('page===CLEAR_TRACK_PAGE',ctx),false,'Shift + Step 13 stays available to Schwung resume');
assert.equal(ctx.aftertimeDrumBrowser.engines[9],'PHYSICAL MODEL','physical-model drum engine is named in the browser');
assert.equal(ctx.aftertimeDrumBrowser.engines[10],'ORACLE RACK','Machinemodule-style rack is the eleventh selectable drum engine');
assert.equal(ctx.aftertimeDrumBrowser.engines[11],'IMPACT LAB','physical-action synthesis is directly selectable');
assert.equal(ctx.aftertimeDrumBrowser.foleyObjects[1],'Dice Tumble','physical-event voices have action names in the Move UI');
vm.runInContext('trackMode=1;values.drum_engine=11;voiceSettings[0][0]=13;selectPage(32)',ctx);
vm.runInContext('soundGroup=4;soundIndex=0',ctx);cc(ctx.MoveKnob1,1);
assert.equal(vm.runInContext('soundIndex',ctx),1,'Move encoder CCs pass through the overlapping pad-ID range on the sound browser');
vm.runInContext('soundGroup=5;soundIndex=7',ctx);
assert.equal(vm.runInContext('soundGroup',ctx),5,'selecting a water-entry sound lands in Matter / Motion');
assert.equal(vm.runInContext('soundIndex',ctx),7,'selected-object focus follows the active engine');
vm.runInContext('soundGroup=4;browseSound(1,true)',ctx);
assert.equal(vm.runInContext('soundGroup',ctx),5,'jog category browsing reaches Matter / Motion');
vm.runInContext('trackMode=1;page=6',ctx);
assert.equal(vm.runInContext("PAGE_NAMES[40]",ctx),'ORACLE RETURN','the drum-fold page no longer collides with the Oracle return page');
assert.equal(vm.runInContext('PAGE_NAMES[FOLD_PAGE]',ctx),'DRUM FOLD','the pad fold page has its own page id');
for(const p of [6,20,39,52,7,8])assert.equal(vm.runInContext(`PARAM_BANKS[${p}].length`,ctx),8,'Move drum section '+p+' fills all eight encoders');
assert([6,20,39,52,7,8].every(p=>vm.runInContext(`menuPages().includes(${p})`,ctx)),'jog navigation includes the Oracle Rack encoder banks');
assert.deepEqual(Array.from(vm.runInContext('menuPages().slice(1,9)',ctx)),[6,68,69,39,vm.runInContext('FOLD_PAGE',ctx),52,20,38],'pad voice, envelope, LFO, wave/fold, pad FX and kit pages are grouped in the jog menu');
assert.equal(vm.runInContext('PARAM_BANKS[PAD_ENV_PAGE].length',ctx),8,'pad envelope has a full eight-encoder Move page');
assert.equal(vm.runInContext('PARAM_BANKS[PAD_LFO_PAGE].length',ctx),8,'pad LFO has a full eight-encoder Move page');
function packedHitMask(count,index){const digits=Array(Math.ceil(count/4)).fill(0);if(index>=0&&index<count)digits[index>>2]|=1<<(index&3);return digits.map(n=>n.toString(16)).join('');}
let transportReply='';ctx.shadow_get_param=(slot,key)=>key==='overtake_dsp:rui_poll'?transportReply:'';
const noteZero=vm.runInContext('padNote(0)',ctx),noteTop=vm.runInContext('padNote(31)',ctx);
transportReply=`1:1:0:120:0:0:${packedHitMask(128,noteZero)}:${packedHitMask(88,0)}:${packedHitMask(73,36)}`;
vm.runInContext('trackMode=0;page=0;values.seq_running=0;ledIndex=0;ledDirty=false;frame=1;tick()',ctx);
assert.equal(stepLeds.get(ctx.MovePads[0]),ctx.BrightRed,'the real Move tick paints an actual sequencer note hit immediately');
transportReply=`2:1:0:120:0:0:${packedHitMask(128,noteTop)}:${packedHitMask(88,0)}:${packedHitMask(73,36)}`;
vm.runInContext('ledIndex=28;pollTransport()',ctx);
assert.equal(vm.runInContext('ledIndex',ctx),28,'new note hits do not rewind the paced LED scan');
assert.equal(stepLeds.get(ctx.MovePads[31]),ctx.BrightRed,'upper pads receive sequenced notes during a changing pattern');
transportReply=`3:0:0:120:0:0:${packedHitMask(128,noteZero)}:${packedHitMask(88,4)}:${packedHitMask(73,37)}`;
vm.runInContext('trackMode=1;page=0;selectedDrum=0;drumPitches=true;drumPitchOctave=0;voiceSettings[4][0]=4;values.seq_running=1;ledIndex=0;ledDirty=false;pollTransport()',ctx);
assert.equal(vm.runInContext('values.seq_running',ctx),0,'transport poll reports its stopped state independently of a recent hit');
assert.equal(stepLeds.get(ctx.MovePads[1]),ctx.White,'a snare hit flashes white so it is visible over its red role color');
assert.equal(stepLeds.get(ctx.MovePads[5]),ctx.BrightRed,'the matching 16 Pitches pad flashes for the selected drum voice and pitch');
transportReply=`3:0:0:120:0:0:${packedHitMask(128,-1)}:${packedHitMask(88,-1)}:${packedHitMask(73,-1)}`;
vm.runInContext('pollTransport()',ctx);
assert.equal(stepLeds.get(ctx.MovePads[1]),ctx.BrightRed,'the snare role color returns after its hit flash expires');
assert.equal(stepLeds.get(ctx.MovePads[5]),ctx.LightGrey,'the 16 Pitches pad returns to its pitch-layout color after the hit expires');
transportReply=`3:0:0:120:0:0:${packedHitMask(128,-1)}:${packedHitMask(88,4)}:${packedHitMask(73,-1)}`;
vm.runInContext('selectedDrum=4;pollTransport()',ctx);
assert.equal(stepLeds.get(ctx.MovePads[1]),ctx.BrightRed,'the selected white drum pad flashes red so the hit remains visible');
transportReply=`3:0:0:120:0:0:${packedHitMask(128,-1)}:${packedHitMask(88,-1)}:${packedHitMask(73,-1)}`;
vm.runInContext('pollTransport()',ctx);
assert.equal(stepLeds.get(ctx.MovePads[1]),ctx.White,'the selected drum pad returns to white after its hit flash expires');
transportReply=`4:1:0:120:0:0:${packedHitMask(128,noteZero)}:${packedHitMask(88,0)}:${packedHitMask(73,36)}`;
vm.runInContext('trackMode=1;selectedDrum=0;drumPitches=true;values.seq_running=1;pollTransport()',ctx);
assert.equal(stepLeds.get(ctx.MovePads[4]),ctx.BrightRed,'C pitch activity maps to the center pitch pad on the 16 Pitches layout');
assert(uiSource.includes('seq_note_hits')&&uiSource.includes('seq_pad_hits'),'live sequenced-hit masks are consumed by the Move UI');
assert(uiSource.includes('seq_pitch_hits')&&uiSource.includes('paintAllMovePads(priorHits)'),'pitch hit masks use the immediate Move LED path and restore previous pads');
cc(ctx.MoveShift,0);
vm.runInContext('page=20;focusPlayedDrum(4)',ctx);
assert.equal(vm.runInContext('page',ctx),0,'playing a pad from the kit-level page opens that pad’s global sound controls');
vm.runInContext('page=39;focusPlayedDrum(5)',ctx);
assert.equal(vm.runInContext('page',ctx),39,'playing another pad keeps the current pad-specific wavetable/fold page');
vm.runInContext('page=PAD_ENV_PAGE;focusPlayedDrum(6)',ctx);
assert.equal(vm.runInContext('page',ctx),vm.runInContext('PAD_ENV_PAGE',ctx),'playing another pad keeps the current envelope page');
vm.runInContext('page=PAD_LFO_PAGE;focusPlayedDrum(7)',ctx);
assert.equal(vm.runInContext('page',ctx),vm.runInContext('PAD_LFO_PAGE',ctx),'playing another pad keeps the current LFO page');
vm.runInContext('page=39;selectedDrum=5',ctx);
displayLines.length=0;vm.runInContext('bootUntil=0;noticeUntil=0;draw()',ctx);
assert(displayLines.some(line=>line.includes('PAD 6 / DRUM WAVES / FOLD')),'OLED identifies the selected pad on its sound-design page');
vm.runInContext('trackMode=1;page=9;values.drum_engine=8',ctx);calls.length=0;cc(ctx.MoveKnob1+3,1);
assert(calls.some(x=>x[1]==='overtake_dsp:drum_engine'&&x[2]==='9'),'Move K4 selects the physical-model engine');
assert.equal(vm.runInContext('drumModelName(2,0)',ctx),'PLATE','Move shows physical material labels for the selected voice');
cc(ctx.MoveShift);
for(const [step,expr] of [[1,'page===29'],[2,'page===WORKFLOW_PAGE'],[4,'page===31'],[6,'page===GROOVE_PAGE'],[8,'page===21'],[10,'page===ARP_PAGE']]){
 cc(ctx.MoveSteps[step]);cc(ctx.MoveSteps[step],0);assert.equal(vm.runInContext(expr,ctx),true,'Shift + step '+(step+1));
}
cc(ctx.MoveSteps[15]);cc(ctx.MoveSteps[15],0);assert(calls.some(x=>x[1]==='overtake_dsp:quantize_clip'));
cc(ctx.MoveShift,0);flushStepOutputs();assert.equal(invalidations,0,'Shift changes update legend LEDs without invalidating the RGB step LED cache');
assert.equal(buttonLeds.get(21),ctx.WhiteLedDim,'enabled metronome remains dimly indicated after Shift is released');
calls.length=0;displayLines.length=0;
for(const status of [0x90,0x80,0xb0])ctx.onMidiMessageInternal([status,ctx.MoveMasterTouch,status===0x90?127:0]);
assert.equal(calls.length,0,'volume touch/release remains host-owned and cannot invoke the Oracle exit/menu path');
cc(ctx.MoveRow1);cc(79,1);
assert(calls.some(x=>x[1]==='overtake_dsp:track_gain_0'),'holding Track 1 and turning Move Volume adjusts only that track gain');
cc(ctx.MoveRow1,0);
calls.length=0;
vm.runInContext('values.project_active=0;values.seq_running=0',ctx);
cc(ctx.MovePlay);
assert(calls.some(x=>x[1]==='overtake_dsp:seq_running'&&x[2]==='1'),'Play starts without opening a new project');
assert(!calls.some(x=>x[1]==='overtake_dsp:project_new'),'Play never replaces the remembered project');
cc(ctx.MovePlay);
calls.length=0;
vm.runInContext('values.project_active=0;values.seq_running=0;recordLocks=false',ctx);
cc(ctx.MoveRec);
assert(!calls.some(x=>x[1]==='overtake_dsp:project_new'),'Record does not replace the remembered project');
assert(calls.some(x=>x[1]==='overtake_dsp:seq_running'&&x[2]==='1'),'Record starts the current sequence');
cc(ctx.MoveShift);cc(ctx.MoveRec);
assert.equal(samplerCalls[0]?.[0],'start','Shift + Record starts Schwung host resampling');
assert.match(hostRecordingPath,/aftertime-oracle-recordings\/AFTERTIME_ORACLE_\d+\.wav$/);
vm.runInContext('paintControlButtons()',ctx);
assert.equal(buttonLeds.get(ctx.MoveRec),ctx.BrightRed,'host resampling lights Record red');
cc(ctx.MoveRec);
assert.equal(samplerCalls[1]?.[0],'stop','Shift + Record stops Schwung host resampling');
cc(ctx.MoveShift,0);
cc(ctx.MoveMenu);cc(ctx.MoveShift);cc(ctx.MoveMenu);assert.equal(vm.runInContext('page===29',ctx),true);
cc(ctx.MoveShift,0);
vm.runInContext('trackMode=1',ctx);cc(118);assert.equal(vm.runInContext('page===SAMPLER_PAGE',ctx),true);
// A normal track button selects and opens its track page on the press edge;
// holding it still routes Volume to that track, and release completes cleanly.
calls.length=0;
vm.runInContext('track=0;trackMode=0;trackModes[1]=1;page=24;menuOpen=false;lastTrackClick=-1;lastTrackTime=0',ctx);
cc(ctx.MoveRow2);
assert.equal(vm.runInContext('track',ctx),1,'Track 2 selects immediately on button down');
assert.equal(vm.runInContext('page',ctx),6,'Track 2 opens its drum sound page immediately');
assert(calls.some(x=>x[1]==='overtake_dsp:track_select'&&x[2]==='1'),'immediate track selection reaches DSP');
cc(79,1);assert(calls.some(x=>x[1]==='overtake_dsp:track_gain_1'),'holding the newly selected track still enables per-track volume');
cc(ctx.MoveRow2,0);
// Double-tap Track 1 to open its kit browser. Jog movement only previews the
// highlighted kit; a pad uses the same visible 4x4 drum mapping as playback.
calls.length=0;
vm.runInContext('track=0;trackMode=1;trackModes[0]=1;menuOpen=false;values.kit_preset=0;lastTrackClick=-1;lastTrackTime=0',ctx);
cc(ctx.MoveRow1);cc(ctx.MoveRow1,0);cc(ctx.MoveRow1);cc(ctx.MoveRow1,0);
assert.equal(vm.runInContext('page===12&&browserFromTrack',ctx),true,'double-tapping a drum track opens its kit browser');
assert(calls.some(x=>x[1]==='overtake_dsp:browser_request'&&x[2]==='1'),'opening the kit browser requests its kit list');
assert.match(uiSource,/CLICK=LOAD\s+BACK=CANCEL/,'Move display tells users how to commit or cancel a preset preview');
calls.length=0;cc(ctx.MoveMainKnob,1);
assert.equal(vm.runInContext('patchIndex',ctx),1,'jog turn highlights the next kit');
assert(calls.some(x=>x[1]==='overtake_dsp:browser_cursor'&&x[2]==='1'),'highlight is sent to the preview cursor');
assert(!calls.some(x=>x[1]==='overtake_dsp:kit_preset'),'jogging never commits a kit');
calls.length=0;ctx.onMidiMessageInternal([0x90,ctx.MovePads[8],100]);
assert(calls.some(x=>x[1]==='overtake_dsp:preview_key'&&String(x[2]).startsWith('1,1,1,')),'kit audition maps the second physical row to drum voice 1');
calls.length=0;ctx.onMidiMessageInternal([0x90,ctx.MovePads[4],100]);
assert(!calls.some(x=>x[1]==='overtake_dsp:preview_key'),'non-drum pads do not audition duplicated kit voices');
cc(ctx.MoveMainButton);
assert(calls.some(x=>x[1]==='overtake_dsp:kit_preset'&&x[2]==='1'),'Jog Click commits the highlighted kit');
assert.equal(vm.runInContext('page===0',ctx),true,'committing a kit returns to the playing page');
calls.length=0;vm.runInContext('values.kit_preset=1;selectPage(12)',ctx);cc(ctx.MoveMainKnob,1);cc(ctx.MoveBack);
assert.equal(vm.runInContext('page===0&&!browserFromTrack',ctx),true,'Back exits the kit browser');
assert(!calls.some(x=>x[1]==='overtake_dsp:kit_preset'),'Back cancels without changing the loaded kit');
calls.length=0;
cc(ctx.MoveDelete);cc(ctx.MoveDelete,0);
assert.deepEqual(calls.filter(x=>x[1]==='overtake_dsp:track_clear').map(x=>x[2]),['0','1','2','3'],'pressing X alone clears the current sequence across all four tracks');
calls.length=0;
cc(ctx.MoveDelete);cc(ctx.MovePlay);cc(ctx.MoveDelete,0);
assert.deepEqual(calls.filter(x=>x[1]==='overtake_dsp:track_clear').map(x=>x[2]),['0','1','2','3'],'X + Play is also a four-track clear gesture');
calls.length=0;
cc(ctx.MoveDelete);cc(ctx.MoveRow3);cc(ctx.MoveRow3,0);cc(ctx.MoveDelete,0);
assert.deepEqual(calls.filter(x=>x[1]==='overtake_dsp:track_clear').map(x=>x[2]),['2'],'X + track button still clears only that track');
calls.length=0;
vm.runInContext("page=47;shiftHeld=false;values.ghost_record_armed=0;values.ghost_meta='0,16,1,4,0,16,0,0';values.ghost_data=Array.from({length:16},(_,i)=>i===4?'3,0.500,0.400,0.300,0.200,0.100,0.600,0.700,0.800':'-1,0,0,0,0,0,0,0,0').join('|')",ctx);
cc(ctx.MoveRec);
assert.equal(vm.runInContext('Number(values.ghost_record_armed)',ctx),1,'Record on the audio performance page arms ghost macro recording');
assert(calls.some(x=>x[1]==='overtake_dsp:ghost_record_armed'&&x[2]==='1'));
assert.equal(vm.runInContext('page===47&&perfKind()===0&&decodeDelta(1)===1',ctx),true,'test is on audio performance page with a nonzero encoder delta');
vm.runInContext('paintControlButtons()',ctx);
assert.equal(buttonLeds.get(ctx.MoveRec),ctx.BrightRed,'ghost macro record arm lights Move Record red');
cc(ctx.MoveKnob1,1);
const macroWrite=calls.find(x=>x[1]==='overtake_dsp:ghost_clip_macro');
assert(macroWrite,'turning a master macro encoder writes into the active ghost clip');
assert.match(macroWrite[2],/^0,0,4,0,/,'encoder automation is written to the current audio ghost step');
assert(Number(vm.runInContext("values.ghost_data.split('|')[4].split(',')[1]",ctx))>.5,'the live ghost step macro value changes with the encoder');
cc(ctx.MoveRec);
assert.equal(vm.runInContext('Number(values.ghost_record_armed)',ctx),0,'Record disarms ghost macro recording');
console.log('Shift LEDs, navigation, four-track/targeted deletion, drum preview mapping, kit load/cancel, HOLD and host resampler passed');
