/* Shared Move encoder banks. Array order is physical encoder order. */
(() => {
  'use strict';
  const pages=[
    {id:0,name:'GLOBAL',keys:['cutoff','resonance','synth_filter_mode','drive','fx_delay','fx_feedback','fx_space','fx_mix']},
    {id:25,name:'OSCILLATORS',keys:['waveform','pulse_width','sub','noise','osc2_shape','osc2_interval','osc2_mix','osc2_width']},
    {id:27,name:'ENVELOPES',keys:['attack','decay','sustain','release','filter_env','filter_decay','velocity','spread']},
    {id:28,name:'LFO / MOD',keys:['lfo1_rate','lfo1_depth','lfo1_target','lfo1_shape','lfo2_rate','lfo2_depth','lfo2_target','lfo2_shape']},
    {id:26,name:'VOICE',keys:['voice_mode','osc2_semitones','vibrato','fifth','sub','noise','spread','level']},
    {id:66,name:'DRONE / LAYERS',keys:['osc2_shape','osc2_interval','osc2_mix','fm_depth','fm_ratio','sub','fifth','spread']},
    {id:16,name:'WAVE TABLE',keys:['table_mix','table_x','table_y','orbit_depth','orbit_rate','orbit_shape','orbit_sync','osc2_mix']},
    {id:23,name:'SPECTRAL',keys:['spectral_mix','spectral_x','spectral_y','spectral_motion','spectral_rate']},
    {id:67,name:'SPECTRAL ORBIT',keys:['orbit_depth','orbit_rate','orbit_shape','orbit_sync','spectral_x','spectral_y','spectral_motion','spectral_rate']},
    {id:7,name:'AUDIO FX',keys:['fx_delay','fx_feedback','fx_space','fx_mix','fx_crush','synth_send','drum_send','drive']}
  ];
  globalThis.aftertimeSynthPages=Object.freeze(pages.map(p=>Object.freeze({...p,keys:Object.freeze(p.keys)})));
  globalThis.aftertimeDrumGlobalPage=Object.freeze({
    name:'GLOBAL',
    keys:Object.freeze(['pad_filter_cut','pad_filter_res','pad_filter_mode','pad_low','pad_high','pad_sat','pad_comp','drum_send']),
    labels:Object.freeze(['FILTER CUT','RESONANCE','FILTER TYPE','LOW EQ','HIGH EQ','SATURATION','COMPRESSION','SEND'])
  });
  // Pad sound controls keep the same eight-field serialized/automation schema.
  globalThis.aftertimeDrumPageLayout=Object.freeze({
    pad:Object.freeze({
      id:6,name:'VOICE',
      fields:Object.freeze([4,1,2,5,3,6,7,0]),
      keys:Object.freeze(['pad_level','pad_tune','pad_decay','pad_sweep','pad_tone','pad_noise','pad_pan','pad_model']),
      labels:Object.freeze(['LEVEL','TUNE','DECAY','SWEEP','TONE','NOISE','PAN','VOICE'])
    }),
    envelope:Object.freeze({id:68,name:'PAD ENVELOPE',keys:Object.freeze(['pad_env_enable','pad_env_attack','pad_env_decay','pad_env_sustain','pad_env_release','pad_env_velocity','pad_env_curve','pad_env_amount']),labels:Object.freeze(['ENV','ATTACK','DECAY','SUSTAIN','RELEASE','VELOCITY','CURVE','AMOUNT'])}),
    lfo:Object.freeze({id:69,name:'PAD LFO',keys:Object.freeze(['pad_lfo_rate','pad_lfo_depth','pad_lfo_target','pad_lfo_shape','pad_lfo_sync','pad_lfo_phase','pad_lfo_fade','pad_lfo_retrigger']),labels:Object.freeze(['RATE','DEPTH','TARGET','SHAPE','SYNC','PHASE','FADE','RETRIG'])}),
    kit:Object.freeze({
      id:20,name:'KIT',
      keys:Object.freeze(['drum_level','drum_tune','drum_decay','drum_snap','drum_body','drum_air','drum_noise','drum_send']),
      labels:Object.freeze(['LEVEL','TUNE','DECAY','SNAP','BODY','AIR','NOISE','SEND'])
    }),
    sections:Object.freeze([
      Object.freeze({id:0,name:'GLOBAL',scope:'PAD + KIT'}),
      Object.freeze({id:6,name:'VOICE',scope:'PAD'}),
      Object.freeze({id:39,name:'WAVE / FOLD',scope:'PAD'}),
      Object.freeze({id:52,name:'PAD FX / KIT EQ',scope:'PAD + KIT'}),
      Object.freeze({id:20,name:'KIT',scope:'KIT'}),
      Object.freeze({id:38,name:'KIT BUS',scope:'KIT'})
    ])
  });
})();
