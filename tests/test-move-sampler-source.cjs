const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
const calls=[],display=[];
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
 decodeDelta:v=>v===127?-1:v,
 shadow_set_param:(...x)=>calls.push(x),clear_screen:()=>display.length=0,
 print:(x,y,s)=>display.push(String(s)),set_pixel:()=>{},fill_rect:()=>{},setLED:()=>{},setButtonLED:()=>{},invalidateLedCache:()=>{}};
vm.createContext(ctx);
for(const file of ['live-locks.js','scale-catalog.js','performance-banks.js','parameter-pages.js','drum-browser.js','morph-tonal.js','ui.js']){
 const src=fs.readFileSync(path.join(root,file),'utf8').replace(/^import[\s\S]*?;\n/gm,'');
 vm.runInContext(src,ctx,{filename:file});
}
const cc=(id,v=1)=>ctx.onMidiMessageInternal([0xb0,id,v]);
const step=(n)=>{ctx.onMidiMessageInternal([0x90,ctx.MoveSteps[n],100]);ctx.onMidiMessageInternal([0x80,ctx.MoveSteps[n],0]);};
const last=(key)=>calls.findLast(x=>x[1]==='overtake_dsp:'+key);
vm.runInContext("bootUntil=0;noticeUntil=0;menuOpen=false;trackMode=true;track=2;selectedDrum=17;page=SAMPLER_PAGE;values.sample_catalog='one.wav|two.wav';values.sample_map='-1|-1|-1';values.sample_status=0",ctx);

assert.equal(vm.runInContext('MOVE_RESAMPLE_SOURCES.length',ctx),12,'Move has every supported capture source');
assert.equal(vm.runInContext('MOVE_RESAMPLE_SOURCES[8]',ctx),'LOOP 1 / BUFFER','the first completed loop buffer is named clearly');
assert.equal(vm.runInContext('MOVE_RESAMPLE_SOURCES[11]',ctx),'LOOP 4 / BUFFER','the fourth loop buffer is available');
cc(ctx.MoveKnob1+1,1);
assert.equal(vm.runInContext('resampleSource',ctx),1,'K2 selects the capture source');
for(let i=0;i<7;i++)cc(ctx.MoveKnob1+1,1);
assert.equal(vm.runInContext('resampleSource',ctx),8,'K2 can select a recorded loop buffer after the live input sources');
cc(ctx.MoveKnob1+1,127);
assert.equal(vm.runInContext('resampleSource',ctx),7,'K2 scrolls backward and wraps across all sources');
cc(ctx.MoveKnob1+1,1);
assert.equal(vm.runInContext('resampleSource',ctx),8,'K2 returns to the selected loop buffer');

vm.runInContext('noticeUntil=0;draw()',ctx);
assert(display.some(line=>line.includes('K1 SAMPLE / K2 SOURCE')),'the OLED labels the source selector');
assert(display.some(line=>line.includes('LOOP 1 / BUFFER')),'the OLED shows which source will be captured');
step(0);
assert.equal(last('resample_start')[2],'2,17,8','Move Step 1 sends track, selected pad and loop source to DSP');
vm.runInContext('values.sample_status=3',ctx);
const prior=vm.runInContext('resampleSource',ctx);
cc(ctx.MoveKnob1+1,1);
assert.equal(vm.runInContext('resampleSource',ctx),prior,'source cannot silently change during capture');
step(0);
assert(last('resample_stop'),'Move Step 1 stops the active capture');
vm.runInContext('values.sample_status=-1;noticeUntil=0;draw()',ctx);
assert(display.some(line=>line.includes('SOURCE EMPTY / BUSY')),'an empty loop or busy capture has a visible OLED error state');

vm.runInContext("page=SAMPLER_PAGE;values.sample_status=0;sampleCursor=0",ctx);
cc(ctx.MoveKnob1,1);assert.equal(vm.runInContext('sampleCursor',ctx),1,'K1 still browses the cached sample catalog');
cc(ctx.MoveMainButton,1);assert.equal(last('sample_assign_2_17')[2],'1','jog click assigns the highlighted sample to the selected pad');
vm.runInContext("page=52;values.pad_fx_values='0.5,0.5,0.5,0.5'",ctx);
cc(ctx.MoveKnob1,1);assert(Number(last('padfx_0')[2])>.5,'pad processing K1 reaches the focused pad low EQ');
cc(ctx.MoveKnob1+4,1);assert(last('drum_fx_0'),'pad processing K5 reaches the first kit bus control');

vm.runInContext("page=53;track=2;values.mixer_data='0.5,0,0|0.5,0,0|0.5,0,0|0.5,0,0';values.oracle_sends='0,0,0,0,0,0,0,0'",ctx);
cc(ctx.MoveKnob1,1);assert(last('mixer_pan_2'),'K1 reaches the selected track pan');
cc(ctx.MoveKnob1+1,1);assert(last('mixer_output_2'),'K2 reaches the selected track output routing');
cc(ctx.MoveKnob1+2,1);assert(last('oracle_send_2_0'),'K3 reaches Return A send');
cc(ctx.MoveKnob1+3,1);assert(last('oracle_send_2_1'),'K4 reaches Return B send');
cc(ctx.MoveKnob1+4,1);assert(last('track_gain_2'),'K5 reaches the selected track level');
step(4);assert(last('track_mute_2'),'Step 5 still toggles track mute on the mixer page');
step(5);assert(last('mixer_solo_2'),'Step 6 still toggles track solo on the mixer page');

vm.runInContext("page=54;values.loop_data='0,0,0,0,0|0,0,0,0,0|0,0,0,0,0|0,0,0,0,0'",ctx);
cc(ctx.MoveKnob1,1);assert(last('loop_mode_2'),'Looper K1 changes the selected track loop mode');
cc(ctx.MoveKnob1+1,1);assert(last('loop_source_2'),'Looper K2 changes the selected track capture source');
step(4);assert(last('loop_record_2'),'Looper Step 5 toggles record');
step(5);assert(last('loop_play_2'),'Looper Step 6 toggles playback');
step(6);assert(last('loop_clear_2'),'Looper Step 7 clears the loop');

vm.runInContext("trackMode=true;selectedDrum=17;recordLocks=false;values.seq_running=0;page=PAD_ENV_PAGE;padEnvSettings[17]=[0,0,.35,1,0,0,0,.5]",ctx);
assert(vm.runInContext('menuPages().includes(PAD_ENV_PAGE)&&menuPages().includes(PAD_LFO_PAGE)',ctx),'pad envelope and LFO are reachable on the drum page wheel');
assert.equal(vm.runInContext('PARAM_BANKS[PAD_ENV_PAGE].length',ctx),8,'the selected pad envelope fills all eight encoders');
assert.equal(vm.runInContext('PARAM_BANKS[PAD_LFO_PAGE].length',ctx),8,'the selected pad LFO fills all eight encoders');
cc(ctx.MoveKnob1,1);assert.equal(last('padenv_17_0')[2],'1','PAD ENVELOPE K1 toggles the envelope on for only the selected pad');
cc(ctx.MoveKnob1+1,1);assert(Number(last('padenv_17_1')[2])>0,'PAD ENVELOPE K2 edits the selected pad attack');
vm.runInContext('recordLocks=true;selectedStep=5',ctx);cc(ctx.MoveKnob1+2,1);
assert(last('padenvlock_5_17_2'),'PAD ENVELOPE writes a per-pad step lock while record is armed');
cc(ctx.MoveKnob1+6,1);assert(Number(last('padenv_17_6')[2])===.5,'PAD ENVELOPE K7 selects a discrete contour curve');
cc(ctx.MoveKnob1+7,1);assert(Number(last('padenv_17_7')[2])>.5,'PAD ENVELOPE K8 edits envelope amount');
vm.runInContext("page=PAD_LFO_PAGE;padLfoSettings[17]=[.35,0,0,0,0,0,0,1]",ctx);
cc(ctx.MoveKnob1,1);assert(Number(last('padlfo_17_0')[2])>.35,'PAD LFO K1 edits rate');
cc(ctx.MoveKnob1+2,1);assert(Math.abs(Number(last('padlfo_17_2')[2])-1/3)<.002,'PAD LFO K3 selects a discrete modulation target');
cc(ctx.MoveKnob1+3,1);assert(Math.abs(Number(last('padlfo_17_3')[2])-1/3)<.002,'PAD LFO K4 selects a discrete waveform');
cc(ctx.MoveKnob1+1,1);assert(last('padlfolock_5_17_1'),'PAD LFO writes an independent per-pad step lock');
cc(ctx.MoveKnob1+4,1);assert.equal(Number(last('padlfo_17_4')[2]),1,'PAD LFO K5 toggles tempo sync');
cc(ctx.MoveKnob1+5,1);assert(Number(last('padlfo_17_5')[2])>0,'PAD LFO K6 sets phase');
cc(ctx.MoveKnob1+6,1);assert(Number(last('padlfo_17_6')[2])>0,'PAD LFO K7 sets fade time');
cc(ctx.MoveKnob1+7,1);assert.equal(Number(last('padlfo_17_7')[2]),0,'PAD LFO K8 toggles retrigger');

vm.runInContext("page=55;values.mastering_data=Array(48).fill(.25).join(',')",ctx);
cc(ctx.MoveKnob1,1);assert.equal(last('mastering_param_33')[2],'1','Master dynamics K1 enables the compressor');
cc(ctx.MoveKnob1+1,1);assert(Number(last('mastering_param_34')[2])>.25,'Master dynamics K2 changes threshold');
cc(ctx.MoveKnob1+7,1);assert(last('mastering_param_44'),'Master dynamics K8 reaches the ceiling control');
console.log('Move sampler source selection: all 12 capture sources and loop-to-pad tested; mixer, looper, master dynamics encoder and step controls passed');
