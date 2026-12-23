/* Shared names and initial macro values for momentary performance pads. */
(() => {
  'use strict';
  const audio=['Stutter','Gate','Reverse','Backspin','Tape echo','Bit repeat','Stereo chop','Pulse delay'];
  const visual=['Ripple','RGB split','Mirror','Trails','Bloom','Scan','Kaleidoscope','Prism'];
  const banks=['Tight','Wide','Broken','Slow'];
  const audioLabels=['DIVISION','WET','RATE','FEEDBACK','TONE','GATE','DELAY','LEVEL'];
  const visualLabels=['AMOUNT','MIX','RATE','SCALE','FEEDBACK','COLOR','BLEND','DETAIL'];
  function preset(kind,id){
    const bank=Math.floor(id/32),slot=id%32,variant=Math.floor(slot/8),mode=slot%8;
    const name=(kind?visual:audio)[mode]+' '+['I','II','III','IV'][variant];
    const a=kind?[.75,.9,.24+variant*.15,.25+variant*.18,.45+bank*.12,.3+variant*.15,.5,.35]:
      [.22+bank*.18,.86,.2+variant*.18,.25+bank*.17,.72-variant*.14,.25+variant*.18,.2+bank*.2,.75];
    return {name,macro:a.map(v=>Math.max(0,Math.min(1,v)))};
  }
  globalThis.aftertimePerformanceBanks={banks,audioLabels,visualLabels,preset};
})();
