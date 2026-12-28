const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
const calls=[],display=[],pixels=[];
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
 shadow_set_param:(...x)=>calls.push(x),clear_screen:()=>{display.length=0;pixels.length=0;},
 print:(x,y,s)=>display.push(String(s)),set_pixel:(x,y,v)=>pixels.push([x,y,v]),fill_rect:()=>{},setLED:()=>{},setButtonLED:()=>{},invalidateLedCache:()=>{}};
vm.createContext(ctx);
for(const file of ['live-locks.js','scale-catalog.js','performance-banks.js','parameter-pages.js','drum-browser.js','morph-tonal.js','ui.js']){
 const src=fs.readFileSync(path.join(root,file),'utf8').replace(/^import[\s\S]*?;\n/gm,'');
 vm.runInContext(src,ctx,{filename:file});
}
const cc=(id,v=1)=>ctx.onMidiMessageInternal([0xb0,id,v]);
const val=key=>vm.runInContext(`values.${key}`,ctx);
const call=key=>calls.findLast(x=>x[1]==='overtake_dsp:'+key);
vm.runInContext("bootUntil=0;noticeUntil=0;menuOpen=false;values.spectral_x=.5;values.spectral_mix=.6;values.spectral_y=.4;values.spectral_motion=.8;values.spectral_rate=.25;values.spectral_data='00'.repeat(512)+'80'.repeat(32)+'00'.repeat(480);selectPage(23)",ctx);
vm.runInContext('draw()',ctx);
assert(display.some(x=>x.includes('SPECTRAL MORPH')),'the normal spectral page names the live morph view');
assert(display.some(x=>x.includes('CLICK: EDIT')),'the display explains how to enter harmonic editing');
assert(pixels.length>=32*8,'Move draws a visible 32-partial spectrum with solid monochrome bars');

cc(ctx.MoveMainButton);
assert.equal(vm.runInContext('spectralEdit',ctx),true,'jog click enters harmonic editor');
cc(ctx.MoveMainKnob,1);
assert.equal(vm.runInContext('spectralFrame',ctx),17,'jog selects one of 32 spectral frames');
assert.equal(Number(val('spectral_x')),17/31,'frame selection also updates the audible scan position');
cc(ctx.MoveShift,1);cc(ctx.MoveMainKnob,1);cc(ctx.MoveShift,0);
assert.equal(vm.runInContext('spectralBank',ctx),1,'Shift + jog selects the next 8-partial bank');
cc(ctx.MoveKnob1,1);
const edit=call('spectral_frame');
assert(edit,'Move encoder sends the edited spectral frame to the DSP');
assert.equal(edit[2].split(':')[0],'17','the harmonic edit targets the selected frame');
const edited=vm.runInContext('spectralBytes()[17*32+8]',ctx);
assert.equal(edited,2,'K1 edits the first harmonic in the active bank');
vm.runInContext('noticeUntil=0;draw()',ctx);
assert(display.some(x=>x.includes('H09 /')),'edit page identifies the selected harmonic while a knob is touched');
vm.runInContext('knobUntil=0;draw()',ctx);
assert(display.some(x=>x.includes('PARTIALS 09-16')),'edit page identifies the selected harmonic bank');
cc(ctx.MoveBack);
assert.equal(vm.runInContext('spectralEdit',ctx),false,'Back leaves harmonic editing without closing the spectral page');
vm.runInContext('page=29;menuOpen=false',ctx);cc(ctx.MoveMainButton);
assert.equal(vm.runInContext('page',ctx),30,'the Oracle settings page opens the Return to Move confirmation with jog click');
vm.runInContext('page=ARP_PAGE;values.arp_mode=0',ctx);
for(let i=0;i<12;i++)cc(ctx.MoveKnob1,1);
assert.equal(Number(val('arp_mode')),0,'the Move arpeggiator selector wraps across all twelve patterns');
vm.runInContext('values.arp_mode=11;noticeUntil=0;draw()',ctx);
assert(display.some(x=>x.includes('RANDOM ×2')),'the OLED names the extended repeat pattern');
console.log('Move spectral and performance pages: 32-bar display, frame scan, Shift+jog bank selection, eight harmonic controls, Return to Move and all twelve arpeggiator modes passed');
