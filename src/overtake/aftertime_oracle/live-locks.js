/* Shared read-only playback overlay. Base knob settings remain editable. */
(() => {
  const names=["level","attack","decay","sustain","release","cutoff","resonance","waveform","vibrato","fifth","intensity","warp","blend","trail","motion","echo","hue","brightness","sub","drive","fm_depth","fm_ratio","pulse_width","noise","fx_delay","fx_feedback","fx_space","fx_mix","fx_crush","synth_send","drum_send","osc2_shape","osc2_interval","osc2_mix","osc2_width","filter_env","filter_decay","velocity","spread","vfx_mode","vfx_amount","vfx_rate","vfx_scale","vfx_feedback","vfx_react","vfx_mix","vfx_phase","table_mix","table_x","table_y","orbit_depth","orbit_rate","orbit_shape"];
  const pad=['model','pitch','tail','color','level','sweep','noise','pan'];
  const drum=['drum_level','drum_tune','drum_body','drum_air','drum_decay','drum_snap','drum_noise',
    ...Array.from({length:4},(_,i)=>['model','pitch','tail','color'].map(k=>'voice_'+k+'_'+i)).flat()];
  function decode(raw){
    const p=String(raw||'').split('|'), locks={},padLocks={},drumLocks={};
    if(p.length!==9)return {locks,padLocks,drumLocks,meters:[],running:false};
    function unpack(mask,hex,keys,out){let m;try{m=BigInt('0x'+(mask||'0'));}catch(_){return;}
      keys.forEach((k,i)=>{if(m&(1n<<BigInt(i))){const v=parseInt(hex.slice(i*2,i*2+2),16)/255;if(Number.isFinite(v))out[k]=v;}});
    }
    unpack(p[2],p[3],names,locks);unpack(p[4],p[5],pad,padLocks);unpack(p[6],p[7],drum,drumLocks);
    return {running:p[0]==='1',step:Number(p[1]),locks,padLocks,drumLocks,meters:p[8].split(',').map(x=>Number(x)/1000)};
  }
  globalThis.aftertimeLiveLocks={decode,names};
})();
