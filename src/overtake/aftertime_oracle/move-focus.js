/* Shared map between Remote Studio controls and the Move OLED page banks. */
(() => {
  'use strict';
  const visualPages = {
    scene: 4,
    intensity: 49, warp: 49, blend: 49, trail: 49, motion: 49, echo: 49,
    hue: 50, brightness: 50,
    vfx_mode: 51, vfx_amount: 51, vfx_rate: 51, vfx_scale: 51,
    vfx_feedback: 51, vfx_react: 51, vfx_mix: 51, vfx_phase: 51
  };
  const visualBanks = {
    49: ['intensity','warp','blend','trail','motion','echo','vfx_amount','vfx_mix'],
    50: ['hue','brightness','vfx_phase','vfx_react'],
    51: ['vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase','vfx_amount','vfx_mode']
  };
  const specialBanks = {
    0: ['cutoff','resonance','synth_filter_mode','drive','fx_delay','fx_feedback','fx_space','fx_mix'],
    34: ['master_filter_cut','master_filter_res','master_filter_mode','master_filter_mix','master_drive','master_to_space','master_echo','master_space'],
    39: ['wave_a','wave_b','wave_scan','fold_drive','fold_symmetry','fold_mix','fold_velocity','drum_color'],
    52: ['pad_low','pad_high','pad_sat','pad_comp','bus_low','bus_high','bus_sat','bus_comp'],
    68: ['pad_env_enable','pad_env_attack','pad_env_decay','pad_env_sustain','pad_env_release','pad_env_velocity','pad_env_curve','pad_env_amount'],
    69: ['pad_lfo_rate','pad_lfo_depth','pad_lfo_target','pad_lfo_shape','pad_lfo_sync','pad_lfo_phase','pad_lfo_fade','pad_lfo_retrigger']
  };
  const keysByPage = new Map(Object.entries(specialBanks).map(([page, keys]) => [Number(page), keys]));
  keysByPage.set(4,['scene']);
  for (const [page, keys] of Object.entries(visualBanks)) keysByPage.set(Number(page), keys);
  for (const page of globalThis.aftertimeSynthPages || []) keysByPage.set(page.id, page.keys);
  const drum = globalThis.aftertimeDrumPageLayout;
  const drumGlobalKeys = globalThis.aftertimeDrumGlobalPage?.keys || [];
  if (drum) {
    keysByPage.set(drum.pad.id, drum.pad.keys);
    keysByPage.set(drum.envelope.id, drum.envelope.keys);
    keysByPage.set(drum.lfo.id, drum.lfo.keys);
    keysByPage.set(drum.kit.id, drum.kit.keys);
  }

  function pageForParameter(key, context = {}) {
    key = String(key || '');
    if (context.drum) {
      const drumGlobalFocus=drumGlobalKeys.indexOf(key);
      if(drumGlobalFocus>=0)return {page:0,focus:drumGlobalFocus};
      const fxIndex=/^pad_fx_(\d+)$/.exec(key);
      if(fxIndex)return {page:0,focus:Math.min(6,3+Number(fxIndex[1]))};
    }
    if (visualPages[key] !== undefined) return { page: visualPages[key], focus: Math.max(0, keysByPage.get(visualPages[key]).indexOf(key)) };
    if (/^pad_(?:env|lfo)_/.test(key)) {
      const page = key.startsWith('pad_env_') ? 68 : 69;
      const focus = keysByPage.get(page).indexOf(key);
      return { page, focus: Math.max(0, focus) };
    }
    if (/^pad_(?:filter_cut|filter_res|filter_mode|low|high|sat|comp|tune|decay|sweep|tone|noise|pan|level|model)/.test(key)) {
      const page = /^(pad_(?:tune|decay|sweep|tone|noise|pan|level|model))/.test(key) ? 6 : 0;
      const keyList = keysByPage.get(page) || [];
      return { page, focus: Math.max(0, keyList.indexOf(key)) };
    }
    const indexedPadVoice=/^voice_(model|pitch|tail|color)_\d+$/.exec(key);
    if(indexedPadVoice){
      const field={model:'pad_model',pitch:'pad_tune',tail:'pad_decay',color:'pad_tone'}[indexedPadVoice[1]];
      return {page:6,focus:Math.max(0,keysByPage.get(6).indexOf(field))};
    }
    for (const [page, keys] of keysByPage) {
      const focus = keys.indexOf(key);
      if (focus >= 0) return { page, focus };
    }
    if (key.startsWith('master_echo') || key.startsWith('master_space')) return { page: 14, focus: 0 };
    if (key.startsWith('master_')) return { page: 34, focus: 0 };
    if (key.startsWith('drum_')) return { page: 20, focus: Math.max(0, keysByPage.get(20)?.indexOf(key) ?? 0) };
    if (context.visual) return { page: 49, focus: 0 };
    return { page: 0, focus: 0 };
  }

  function remotePageForMove(page, trackMode = 0) {
    page = Number(page);
    if ([4, 5, 48, 49, 50, 51, 56].includes(page)) return 'video';
    if ([1, 13, 31, 44, 53].includes(page) || (Number(trackMode) && [0, 6, 18, 19, 20, 32, 38, 39, 52, 68, 69].includes(page))) return 'sequence';
    if ([7, 14, 15, 29, 33, 34, 40, 41, 42, 43, 47, 54].includes(page)) return 'play';
    if (page === 55) return 'scope';
    return 'synth';
  }
  function keysForPage(page, trackMode = 0) {
    page = Number(page);
    // Drum GLOBAL is a different eight-knob bank from synth GLOBAL. Keep the
    // context when following the Move so focus lands on the control actually
    // shown by the selected track type.
    if (page === 0 && Number(trackMode)) return drumGlobalKeys;
    return keysByPage.get(page) || [];
  }
  globalThis.aftertimeMoveFocus = Object.freeze({ pageForParameter, remotePageForMove, keysForPage });
})();
