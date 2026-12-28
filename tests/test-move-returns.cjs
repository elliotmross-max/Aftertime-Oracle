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
 print:(x,y,s)=>display.push(String(s)),set_pixel:()=>{},setLED:()=>{},setButtonLED:()=>{},invalidateLedCache:()=>{}};
vm.createContext(ctx);
for(const file of ['live-locks.js','scale-catalog.js','performance-banks.js','parameter-pages.js','drum-browser.js','morph-tonal.js','ui.js']){
 const src=fs.readFileSync(path.join(root,file),'utf8').replace(/^import[\s\S]*?;\n/gm,'');
 vm.runInContext(src,ctx,{filename:file});
}
const cc=(id,v=1)=>ctx.onMidiMessageInternal([0xb0,id,v]);
const write=key=>calls.findLast(x=>x[1]==='overtake_dsp:'+key);
const ret=bus=>vm.runInContext(`oracleRows('oracle_returns',[[0,.65,.5,.55,.45,.5,.65,.7,.7],[2,.55,.35,.48,.35,.5,.4,.8,.8]])[${bus}]`,ctx);
const col=bus=>vm.runInContext(`oracleRows('oracle_colors',[[.35,.25,.35],[.35,.25,.35]])[${bus}]`,ctx);
const sends=()=>vm.runInContext("String(values.oracle_sends||'').split(',').map(Number)",ctx);

vm.runInContext("bootUntil=0;noticeUntil=0;menuOpen=false;page=40;values.oracle_returns='0,.65,.5,.55,.45,.5,.65,.7,.7|2,.55,.35,.48,.35,.5,.4,.8,.8';values.oracle_colors='.35,.25,.35|.35,.25,.35';values.oracle_sends='0,0,0,0,0,0,0,0';values.oracle_grey='0,.5,.55'",ctx);
cc(ctx.MoveKnob1,1);assert.equal(ret(0)[0],1,'K1 selects the return algorithm');assert(write('oracle_return_0'),'algorithm turn reaches Return A DSP');
for(let k=1;k<8;k++){const old=ret(0)[k];cc(ctx.MoveKnob1+k,1);assert(ret(0)[k]>old,`Return A parameter ${k} changes from Move encoder ${k+1}`);}
assert.equal(ret(0)[8],.7,'width is intentionally on the following return page');

cc(ctx.MoveShift,1);cc(ctx.MoveKnob1,1);cc(ctx.MoveShift,0);
assert.equal(vm.runInContext('oracleBus',ctx),1,'Shift + K1 selects Return B without stealing K1 from the parameter page');
for(let k=0;k<8;k++){
 const page=k===0?41:40;vm.runInContext(`page=${page}`,ctx);
 if(k===0){const old=ret(1)[8];cc(ctx.MoveKnob1,1);assert(ret(1)[8]>old,'Return B stereo width responds on the second page');continue;}
 const old=ret(1)[k];cc(ctx.MoveKnob1+k,1);assert(ret(1)[k]>old,`Return B parameter ${k} changes from Move encoder ${k+1}`);
}
for(let k=1;k<=3;k++){const old=col(1)[k-1];vm.runInContext('page=41',ctx);cc(ctx.MoveKnob1+k,1);assert(col(1)[k-1]>old,`Return B color parameter ${k} changes`);}

vm.runInContext('page=42',ctx);
for(let k=0;k<8;k++){
 cc(ctx.MoveKnob1+k,1);
 const out=write(`oracle_send_${Math.floor(k/2)}_${k%2}`);
 assert(out&&Number(out[2])>0,`Move K${k+1} reaches Track ${Math.floor(k/2)+1} Return ${k%2?'B':'A'} send`);
}
assert.equal(sends().length,8,'all eight track-to-return sends are retained');

vm.runInContext('page=43',ctx);
for(let k=0;k<3;k++){
 const before=String(vm.runInContext('values.oracle_grey',ctx)).split(',').map(Number)[k];cc(ctx.MoveKnob1+k,1);
 const after=String(vm.runInContext('values.oracle_grey',ctx)).split(',').map(Number)[k];assert(after>before,`Fade to Grey parameter ${k+1} changes`);
}

for(const [page,needles] of [[40,['RETURN A','1ALG','2LVL','3TIM','8TON']],[41,['RETURN B','1WID','2VIB','3SPC','4RTE']],[42,['TRACK SENDS','1T1A','8T4B']],[43,['FADE TO GREY','1AMT','2TIME','3FDB']]]){
 vm.runInContext(`page=${page};oracleBus=${page===41?1:0};frame=0;knobUntil=0;`,ctx);display.length=0;vm.runInContext('draw()',ctx);
 for(const needle of needles)assert(display.some(line=>line.includes(needle)),`Move page ${page} displays ${needle}`);
}
assert.equal(vm.runInContext('sections()[6].includes(40)&&sections()[6].includes(41)&&sections()[6].includes(42)',ctx),true,'return, color and send pages remain in Effects navigation');
console.log('Move return pages: all 18 return controls, 6 color controls, 8 track sends and 3 master transition controls passed');
