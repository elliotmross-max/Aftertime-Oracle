/* Contextual Remote Studio help, usable with pointer, keyboard and touch. */
(() => {
  'use strict';
  const button=document.getElementById('info-toggle');if(!button)return;
  const help={
    'SOUND CONTROLS':'Show the sound workspace on a narrow screen. The Stargate preview stays visible.',
    'STARGATE CONTROLS':'Show visual controls on a narrow screen while keeping the preview visible.',
    'TRACK SETTINGS':'Open the selected track instrument type, level and mute controls.',
    'TOUCH PERFORMANCE':'Choose a touch effect and adjust its size, strength and duration beside the live preview.',
    'STARGATE PREVIEW':'The live visual output. Drag or touch the field to perform the selected touch effect and mapped XY controls. Choose a mapping in Gesture Routing. The canvas is included in recordings, while the pointer and browser controls are excluded.',
    'MIX / ROUTING':'Control each track’s level, pan, mute, solo, output destination and post-fader return sends.',
    'GLUE COMP':'Set stereo-linked compression. Threshold, ratio, attack and release shape the gain reduction.',
    'LIMITER':'Set the sample-peak ceiling and release. Watch gain reduction and lower the mix if limiting stays high.',
    'LOW EQ':'Adjust the low-frequency gain for the selected drum pad.',
    'HIGH EQ':'Adjust the high-frequency gain for the selected drum pad.',
    'REC':'Start or stop recording the selected track loop from its chosen source.',
    'INPUT MODE':'Choose the instrument, live audio input or recorded loop for this channel.',
    'RECORD SOURCE':'Choose the host audio input or the previous master output block for loop recording.',
    'INCLUDE SEPARATE VIDEO + WAV ZIP':'Also record a video-only MP4 and stereo WAV for a ZIP download. This uses extra memory and a second video encoder.',

    drum_fx_0:'Boost or cut the low frequencies of the selected drum track.',
    drum_fx_1:'Boost or cut the high frequencies of the selected drum track.',
    drum_fx_2:'Drive the drum bus into soft saturation.',
    drum_fx_3:'Increase linked drum bus compression to control peaks.',
    drum_fx_4:'Adjust drum bus makeup gain after compression.',
    drum_wave1:'Choose the first wavetable for the selected pad. Auto follows the circuit.',
    drum_wave2:'Choose the second wavetable for the selected pad.',
    drum_scan:'Choose how the first wavetable scans during the hit.',
    'LOW EQ':'Boost or cut the low frequencies of the selected drum track.',
    'HIGH EQ':'Boost or cut the high frequencies of the selected drum track.',
    'SATURATION':'Drive the drum bus into a soft saturator for more weight and grit.',
    'COMPRESSION':'Increase linked drum bus compression to control peaks.',
    'OUTPUT':'Adjust the drum bus makeup level after compression.',
    'OSC 1 WAVETABLE':'Select the first drum wavetable. Auto chooses a circuit-specific waveform.',
    'OSC 2 WAVETABLE':'Select the second drum wavetable for a layered tone.',
    'SCAN WAVETABLE':'Choose how the first wavetable moves during each hit.',
    'AUDITION':'Play the selected factory sound without replacing the track or pad.',
    'LOAD PRESET':'Apply the selected synth preset to the focused track.',
    'LOAD KIT':'Replace the focused drum track with the selected kit.',
    'LOAD INTO PAD':'Replace only the selected drum pad with the chosen sound.',
    waveform:'Select the first oscillator waveform. Sine is smooth, triangle adds odd harmonics, and saw and pulse have brighter spectra.',
    osc2_shape:'Select the second oscillator waveform. Raise Osc 2 mix to hear it.',
    osc2_interval:'Tune oscillator 2 in unison, fifths or octaves above oscillator 1.',
    osc2_mix:'Blend oscillator 2 into oscillator 1.',
    pulse_width:'Adjust the duty cycle of oscillator 1 when its pulse waveform is selected.',
    osc2_width:'Adjust the pulse duty cycle of oscillator 2.',
    cutoff:'Set the low-pass filter cutoff. Lower values darken the sound.',
    resonance:'Emphasize frequencies near the filter cutoff.',
    filter_env:'Set how strongly the filter envelope moves the cutoff.',
    filter_decay:'Set how quickly the filter envelope decays.',
    attack:'Set the time for the amplitude envelope to reach its peak.',
    decay:'Set the time for the amplitude envelope to fall from its peak to sustain.',
    sustain:'Set the held level of the amplitude envelope.',
    release:'Set how long the sound fades after a note is released.',
    level:'Set the instrument output level.',
    velocity:'Adjust how strongly note velocity affects volume.',
    spread:'Adjust stereo width of the synth voices.',
    vibrato:'Set the depth of pitch vibrato.',
    sub:'Mix in the sub oscillator below the fundamental.',
    fifth:'Mix in a perfect-fifth layer.',
    noise:'Mix noise into the oscillator signal.',
    drive:'Increase saturation before the output.',
    fm_depth:'Set the strength of frequency modulation.',
    fm_ratio:'Set the modulator frequency ratio used for FM.',
    spectral_mix:'Blend the spectral oscillator with the regular synth voice.',
    spectral_x:'Move the scan position across the spectral field.',
    spectral_y:'Adjust the balance of harmonics in the spectral scan.',
    spectral_motion:'Set the amount of automatic spectral scanning.',
    spectral_rate:'Set the speed of spectral scan motion.',
    table_mix:'Blend the wavetable engine into the synth voice.',
    table_x:'Move horizontally through the wavetable.',
    table_y:'Move vertically through the wavetable.',
    orbit_depth:'Set how far the wavetable scan moves along its orbit.',
    orbit_rate:'Set the speed of the wavetable orbit.',
    orbit_shape:'Choose the path followed by the wavetable scan.',
    intensity:'Set the visual field gain.',
    warp:'Displace and bend the visual field.',
    blend:'Set the contribution of the imported image or video.',
    trail:'Set how long previous visual frames persist.',
    motion:'Adjust the speed or amount of visual movement.',
    echo:'Set the strength of visual echoes.',
    hue:'Shift the visual color mapping.',
    brightness:'Adjust the brightness of the visual trace.',
    fx_delay:'Set the delay time for the synth effect.',
    fx_feedback:'Set how much delayed audio is fed back into the delay.',
    fx_space:'Set the room size of the audio effect.',
    fx_mix:'Adjust the audio effect return level.',
    fx_crush:'Reduce audio resolution for a distorted texture.',
    synth_send:'Set the synth level sent to the audio effects.',
    drum_send:'Set the drum level sent to the audio effects.',
    'STARGATE WORLD':'Choose a complete landscape. The selected world also loads a matching palette.',
    'STARGATE PALETTE':'Choose the color grade independently of the landscape.',
    'FADE ON':'Enable color transitions between the selected palettes.',
    'FADE OFF':'Enable color transitions between the selected palettes.',
    'FADE SETTINGS':'Open color fade rate, intensity and dissolve controls.',
    'VIEW':'Open Studio layout settings.',
    'AUDIO OUTPUT':'Choose where to monitor the Schwung audio mix.',
    'FULL SCREEN':'Expand the Stargate preview to the screen.',
    'POP OUT':'Open a separate Stargate preview window.',
    'RECORD MP4':'Start recording the Stargate canvas with the selected audio input, when supported by the browser.',
    'SAVE STILL':'Download a PNG of the current Stargate frame.',
    'PLAY ALL':'Start all four instrument sequencers.',
    'STOP ALL':'Stop all four instrument sequencers.',
    'RECORD LOCKS':'Arm parameter-lock recording on the sequencer.',
    'CLEAR TRACK':'Clear the selected track sequence.',
    'NEW PROJECT':'Create a new named project with fresh instruments and sequences.',
    'LOAD LAST':'Load the last saved project.',
    'STARGATE SECTION':'Choose a group of related visual controls.',
    'STARGATE PARAMETER BANK':'Choose a page of up to eight controls in the selected section.',
    'SYNTH PARAMETER PAGE':'Choose the synth parameter bank. Its controls follow the Move encoder order.'
  };
  for(let n=1;n<=2;n++){
    help['lfo'+n+'_rate']='Set LFO '+n+' speed. Enable tempo sync to follow the beat.';
    help['lfo'+n+'_depth']='Set the amount of modulation from LFO '+n+'.';
    help['lfo'+n+'_target']='Choose the destination for LFO '+n+'.';
    help['lfo'+n+'_shape']='Choose the waveform used by LFO '+n+'.';
  }
  const panel=document.createElement('aside');panel.className='info-view';panel.hidden=true;
  panel.setAttribute('aria-label','Contextual information');
  const head=document.createElement('div'),title=document.createElement('strong'),close=document.createElement('button'),body=document.createElement('p');
  close.type='button';close.textContent='×';close.setAttribute('aria-label','Close info view');
  head.append(title,close);panel.append(head,body);const header=document.querySelector('.studio .topbar');
  if(header)header.append(panel);else document.body.append(panel);
  let enabled=false,timer,active=null;
  function set(on){
    enabled=on;button.setAttribute('aria-pressed',String(on));button.textContent=on?'INFO ON':'INFO OFF';
    if(!on){panel.hidden=true;active=null;clearTimeout(timer);}
    try{localStorage.setItem('aftertime-info-view',on?'1':'0');}catch(_){}
  }
  function normalize(s){return String(s||'').trim().replace(/\s+/g,' ').toUpperCase();}
  function describe(target){
    if(!(target instanceof Element)||panel.contains(target)||button.contains(target))return;
    const field=target.closest('.canvas-wrap');
    const isField=field&&!target.closest('input,select,textarea,button,label,summary');
    const el=isField?field.querySelector('#field'):target.closest('input,select,textarea,button,label,summary,[data-param],[data-info]');
    if(!el)return;
    if(isField||el.id==='field'){
      title.textContent='STARGATE PREVIEW';body.textContent=help['STARGATE PREVIEW'];
      panel.hidden=false;active=el;clearTimeout(timer);return;
    }
    const card=el.closest('[data-param]'),label=el.closest('label');
    const key=card?.dataset.param;
    let name=key?(window.aftertimeSynthEditor?.labels[key]||key.replaceAll('_',' ')):
      el.getAttribute('aria-label')||el.getAttribute('data-page')||'';
    if(!name&&label){
      const copy=label.cloneNode(true);copy.querySelectorAll('input,select,textarea,output,button').forEach(n=>n.remove());
      name=copy.textContent;
    }
    if(!name)name=el.textContent;
    name=normalize(name).replace(/^\d+\s*\/\s*/,'');
    if(!name||name.length>90)return;
    const exact=el.dataset.info||help[key]||help[name]||help[Object.keys(help).find(k=>normalize(k)===name)];
    let description=exact;
    if(!description){
      if(el.matches('input[type=range]'))description='Adjust '+name.toLowerCase()+' with the slider. The change is applied to the current setting immediately.';
      else if(el.matches('input[type=checkbox]'))description='Toggle '+name.toLowerCase()+' on or off.';
      else if(el.matches('select'))description='Choose an available '+name.toLowerCase()+' option from the list.';
      else if(el.matches('button,summary'))description='Activate '+name.toLowerCase()+' in the current panel.';
      else description='Adjust '+name.toLowerCase()+' using the associated control.';
    }
    title.textContent=name;body.textContent=description;panel.hidden=false;active=el;clearTimeout(timer);
  }
  button.onclick=()=>{set(!enabled);if(enabled){title.textContent='INFO VIEW';body.textContent='Hover or focus a control for help. On touch screens, tap a control to see its description.';panel.hidden=false;}};
  close.onclick=()=>set(false);
  document.addEventListener('pointerover',e=>{if(enabled&&e.pointerType!=='touch')describe(e.target);});
  document.addEventListener('focusin',e=>{if(enabled)describe(e.target);});
  document.addEventListener('pointerdown',e=>{if(enabled&&e.pointerType==='touch'){describe(e.target);clearTimeout(timer);}});


  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&enabled)panel.hidden=true;});
  // Keep menus available while they are being used. Close them after five
  // seconds without pointer, keyboard, touch or form activity.
  const menuSelector='details.layout-menu,details.studio-links,details.audio-output-settings,details.field-settings,details.gesture-settings';
  const menuTimers=new WeakMap();
  function armMenu(menu){
    clearTimeout(menuTimers.get(menu));
    if(!menu.open)return;
    menuTimers.set(menu,setTimeout(()=>{
      if(menu.contains(document.activeElement)&&!document.activeElement.matches('summary'))document.activeElement.blur();
      menu.open=false;
    },5000));
  }
  document.addEventListener('toggle',e=>{if(e.target.matches?.(menuSelector))armMenu(e.target);},true);
  for(const event of ['pointermove','pointerdown','keydown','input','change','focusin']){
    document.addEventListener(event,e=>{
      const menu=e.target.closest?.(menuSelector);if(menu?.open)armMenu(menu);
    },true);
  }
  try{if(localStorage.getItem('aftertime-info-view')==='1'){
    set(true);title.textContent='INFO VIEW';body.textContent='Hover or focus a control for help. Tap a control on touch screens.';panel.hidden=false;
  }}catch(_){}
})();
