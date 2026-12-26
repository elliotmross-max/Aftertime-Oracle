/* Original performance machines. IDs are stable in saved performance clips. */
(() => {
  'use strict';
  const audio=['Stutter','Gate','Reverse','Backspin','Tape echo','Bit repeat','Stereo chop','Pulse delay'];
  const filters=['Low pass','High pass','Band pass','Notch','Drive low pass','Resonant band','Phase cut','Sweep'];
  const synth=['Filter sweep','Resonance','FM depth','Pulse width','Table mix','Spectral mix','Drive','Table orbit'];
  const stages=['Low pass','Saturation','Bit reduction','Echo','Gate','Reverse','Fold','Ring modulation'];
  const visual=['Ripple','RGB split','Mirror','Trails','Bloom','Scan','Kaleidoscope','Prism'];
  const banks=['Time A','Time B','Filters','Stacks / Synth'];
  const audioLabels=['DIVISION','WET','RATE','FEEDBACK','TONE','DRIVE / GATE','DELAY / BITS','OUTPUT'];
  const visualLabels=['AMOUNT','MIX','RATE','SCALE','FEEDBACK','COLOR','BLEND','DETAIL'];
  /* The master MIDI rack has 88 keys: 64 time effects, 16 filter variants,
     and eight original stacked-effect recipes. */
  const audioPresetForSlot=slot=>slot<64?slot:slot<80?64+slot-64:slot<88?96+slot-80:-1;
  const audioSlotForPreset=id=>id<64?id:id<80?64+id-64:id>=96&&id<104?80+id-96:-1;
  function preset(kind,id){
    const bank=Math.floor(id/32),slot=id%32,variant=Math.floor(slot/8),mode=id%8;
    let name,macro;
    if(kind){
      name=visual[mode]+' '+['I','II','III','IV'][variant];
      macro=[.75,.9,.24+variant*.15,.25+variant*.18,.45+bank*.12,.3+variant*.15,.5,.35];
    }else if(id<64){
      name=audio[mode]+' '+(bank?'B':'A')+(variant+1);
      macro=[.22+bank*.18,.86,.2+variant*.18,.25+bank*.17,.72-variant*.14,.25+variant*.18,.2+bank*.2,.75];
    }else if(id<96){
      name=filters[mode]+' '+['I','II','III','IV'][variant];
      macro=[.5,.85,.18+variant*.2,.15+variant*.19,.25+variant*.18,.3+variant*.18,.45,.8];
    }else if(id<112){
      const mask=id===96?16:id-96;
      name=stages.filter((_,i)=>mask&(1<<i)).join(' + ');
      macro=[.45,.8,id===96?1/15:0,.4,.55,.45,.5,.8];
    }else{
      name=synth[mode]+(id>=120?' • LFO':'');
      macro=[.65,1,.35,.25,.5,.4,.5,0];
    }
    return {name,macro:macro.map(v=>Math.max(0,Math.min(1,v)))};
  }
  const families=[...audio.map((name,i)=>({key:'time'+i,name,group:'Time'})),
    ...filters.map((name,i)=>({key:'filter'+i,name,group:'Filters'})),
    ...stages.map((name,i)=>({key:'stage'+i,name,group:'Stack stages'})),
    ...synth.map((name,i)=>({key:'synth'+i,name,group:'Synth modulation'}))];
  function familyKeys(id){
    if(id<64)return ['time'+id%8];
    if(id<96)return ['filter'+id%8];
    if(id<112){let m=id===96?16:id-96;return stages.flatMap((_,i)=>m&(1<<i)?['stage'+i]:[]);}
    return ['synth'+id%8];
  }
  function displayName(kind,id,macro){
    if(kind||id<96||id>=112)return preset(kind,id).name;
    const mask=(id-96)|(Math.floor(Math.max(0,Math.min(1,macro[2]))*15.999)<<4);
    return stages.filter((_,i)=>mask&(1<<i)).join(' + ')||'Empty stack';
  }
  globalThis.aftertimePerformanceBanks={displayName,banks,visualBanks:['Tight','Wide','Broken','Slow'],audioLabels,visualLabels,preset,families,familyKeys,audioPresetForSlot,audioSlotForPreset};
})();
