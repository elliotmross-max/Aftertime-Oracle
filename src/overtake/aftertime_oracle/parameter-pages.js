/* Shared parameter banks. Array order is the Move encoder order. */
(() => {
  'use strict';
  const pages=[
    {id:25,name:'OSCILLATORS',keys:['waveform','pulse_width','osc2_shape','osc2_interval','osc2_mix','osc2_width','semitone_mode','osc2_semitones']},
    {id:23,name:'SPECTRAL',keys:['spectral_mix','spectral_x','spectral_y','spectral_motion','spectral_rate']},
    {id:16,name:'WAVE TABLE',keys:['table_mix','table_x','table_y','orbit_depth','orbit_rate','orbit_shape','osc2_mix','osc2_width']},
    {id:30,name:'SPECTRAL ORBIT',keys:['orbit_depth','orbit_rate','orbit_shape','orbit_sync','spectral_x','spectral_y','spectral_motion','spectral_rate']},
    {id:26,name:'FILTER',keys:['cutoff','resonance','filter_env','filter_decay','drive','velocity','spread','level']},
    {id:27,name:'AMPLITUDE',keys:['level','attack','decay','sustain','release','velocity','spread','vibrato']},
    {id:28,name:'MODULATION',keys:['lfo1_rate','lfo1_depth','lfo1_target','lfo1_shape','lfo2_rate','lfo2_depth','lfo2_target','lfo2_shape']},
    {id:7,name:'AUDIO FX',keys:['fx_delay','fx_feedback','fx_space','fx_mix','fx_crush','synth_send','drum_send','drive']}
  ];
  globalThis.aftertimeSynthPages=Object.freeze(pages.map(p=>Object.freeze({...p,keys:Object.freeze(p.keys)})));
})();
