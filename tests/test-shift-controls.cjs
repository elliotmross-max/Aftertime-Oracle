const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
const calls=[],stepLeds=new Map(),buttonLeds=new Map(),samplerCalls=[];let invalidations=0,hostRecording=false,hostRecordingPath='';
const ctx={console,Date,Math,Set,Map,Uint8Array,Float32Array,
 MoveWhiteLeds:[],MovePads:Array.from({length:32},(_,i)=>68+i),MoveSteps:Array.from({length:16},(_,i)=>16+i),
 MoveStep1UI:16,MoveStep2UI:17,MoveStep3UI:18,MoveStep4UI:19,MoveStep5UI:20,MoveStep6UI:21,MoveStep7UI:22,MoveStep8UI:23,
 MoveStep9UI:24,MoveStep10UI:25,MoveStep11UI:26,MoveStep12UI:27,MoveStep13UI:28,MoveStep14UI:29,MoveStep15UI:30,MoveStep16UI:31,
 MoveShift:49,MoveMasterTouch:8,MoveMainKnob:14,MoveMainButton:3,MoveRow1:43,MoveRow2:42,MoveRow3:41,MoveRow4:40,
 MoveKnob1:71,MoveKnob8:78,MoveLeft:62,MoveRight:63,MoveUp:55,MoveDown:54,MovePlay:85,MoveRec:86,
 MoveCopy:60,MoveDelete:119,MoveUndo:56,MoveMute:88,MoveMenu:50,MoveBack:51,MoveLoop:58,
 Blue:12,DarkGrey:1,LightAmber:4,LightGrey:2,White:3,Black:0,MintGreen:5,GreyBlue:6,BrightRed:7,DarkGreen:8,
 WhiteLedOff:0,WhiteLedDim:16,WhiteLedBright:124,
 shadow_set_param:(...x)=>calls.push(x),decodeDelta:x=>x===127?-1:x,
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
const oscillatorPage=ctx.aftertimeSynthPages.find(p=>p.id===25);
assert(oscillatorPage,'oscillator bank is present');
assert.deepEqual(Array.from(oscillatorPage.keys),['waveform','pulse_width','osc2_shape','osc2_interval','osc2_mix','osc2_width','semitone_mode','osc2_semitones']);
assert(!ctx.aftertimeSynthPages.some(p=>p.name==='PITCH TUNING'),'pitch controls stay in the oscillator bank');
const cc=(id,v=127)=>ctx.onMidiMessageInternal([0xb0,id,v]);
cc(ctx.MoveShift);vm.runInContext('paintStepLeds()',ctx);
for(const i of [0,1,2,4,5,6,8,9,10,11,14,15])assert.equal(buttonLeds.get(16+i),ctx.WhiteLedBright,'legend lamp for Shift + Step '+(i+1));
for(const i of [3,7,12,13])assert.equal(buttonLeds.get(16+i),ctx.WhiteLedOff,'host-owned or inapplicable legend lamp for Step '+(i+1));
assert.equal(stepLeds.get(ctx.MoveSteps[0]),ctx.LightAmber,'RGB step lamp remains independent from its legend lamp');
const pageBeforeSynthLayout=vm.runInContext('page',ctx);
cc(ctx.MoveSteps[7]);cc(ctx.MoveSteps[7],0);
assert.equal(vm.runInContext('page',ctx),pageBeforeSynthLayout,'Shift + Step 8 does not change synth layout');
assert.equal(vm.runInContext('drumPitches',ctx),true,'Shift + Step 8 has no synth-side effect');
vm.runInContext('trackMode=1;stepLedsDirty=true;paintStepLeds()',ctx);
assert.equal(buttonLeds.get(23),ctx.WhiteLedBright,'Step 8 legend appears for drum tracks');
cc(ctx.MoveSteps[7]);cc(ctx.MoveSteps[7],0);
assert.equal(vm.runInContext('drumPitches',ctx),false,'Shift + Step 8 toggles 16 Pitches on drum tracks');
vm.runInContext('trackMode=0;shiftHeld=true;paintStepLeds()',ctx);
cc(ctx.MoveSteps[5]);cc(ctx.MoveSteps[5],0);assert(calls.some(x=>x[1]==='overtake_dsp:click_on'&&x[2]==='1'));
cc(ctx.MoveSteps[11]);cc(ctx.MoveSteps[11],0);assert(calls.some(x=>x[1]==='overtake_dsp:hold'&&x[2]==='1'));
cc(ctx.MoveSteps[12]);cc(ctx.MoveSteps[12],0);assert.equal(vm.runInContext('page===CLEAR_TRACK_PAGE',ctx),false,'Shift + Step 13 stays available to Schwung resume');
assert.equal(ctx.aftertimeDrumBrowser.engines[9],'PHYSICAL MODEL','physical-model drum engine is named in the browser');
vm.runInContext('trackMode=1;page=9;values.drum_engine=8',ctx);calls.length=0;cc(ctx.MoveKnob1+3,1);
assert(calls.some(x=>x[1]==='overtake_dsp:drum_engine'&&x[2]==='9'),'Move K4 selects the physical-model engine');
assert.equal(vm.runInContext('drumModelName(2,0)',ctx),'PLATE','Move shows physical material labels for the selected voice');
for(const [step,expr] of [[1,'page===29'],[2,'page===WORKFLOW_PAGE'],[4,'page===31'],[6,'page===GROOVE_PAGE'],[8,'page===21'],[10,'page===ARP_PAGE']]){
 cc(ctx.MoveSteps[step]);cc(ctx.MoveSteps[step],0);assert.equal(vm.runInContext(expr,ctx),true,'Shift + step '+(step+1));
}
cc(ctx.MoveSteps[15]);cc(ctx.MoveSteps[15],0);assert(calls.some(x=>x[1]==='overtake_dsp:quantize_clip'));
cc(ctx.MoveShift,0);vm.runInContext('paintStepLeds()',ctx);assert.equal(invalidations,0,'Shift changes update legend LEDs without invalidating the RGB step LED cache');
assert.equal(buttonLeds.get(21),ctx.WhiteLedDim,'enabled metronome remains dimly indicated after Shift is released');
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
console.log('Shift shortcuts, step LEDs, physical-model drum selection, HOLD and host resampler passed');
