import './live-locks.js';
import './scale-catalog.js';
import './performance-banks.js';
import './parameter-pages.js';
import './drum-browser.js';
import './morph-tonal.js';
import {
  MoveWhiteLeds, MoveMasterTouch, MoveMainKnob, MoveMainButton, MoveRow1, MoveRow2, MoveRow3, MoveRow4, MovePads, MoveSteps, MoveStep1UI, MoveStep2UI, MoveStep3UI, MoveStep4UI, MoveStep5UI, MoveStep6UI, MoveStep7UI, MoveStep8UI, MoveStep9UI, MoveStep10UI, MoveStep11UI, MoveStep12UI, MoveStep13UI, MoveStep14UI, MoveStep15UI, MoveStep16UI, MoveKnob1, MoveKnob8, MoveShift, MoveLeft, MoveRight, MoveUp, MoveDown, MovePlay, MoveRec, MoveCopy, MoveDelete, MoveUndo, MoveMute, MoveMenu, MoveBack, MoveLoop, Blue, DarkGrey, LightAmber, LightGrey, White, Black, MintGreen, GreyBlue, BrightRed, DarkGreen, LightOrange, Sand, BrightOrange, PaleSalmon, DeepRed, Rose, AzureBlue, SkyBlue, LightBlue, PaleGreen, TealGreen, PaleSeaGreen, SteelGrey, BlueViolet, MauveGrey, WhiteLedOff, WhiteLedDim, WhiteLedBright
} from '/data/UserData/schwung/shared/constants.mjs';
import { decodeDelta, invalidateLedCache, setLED, setButtonLED } from '/data/UserData/schwung/shared/input_filter.mjs';

const PARAMS = ['waveform', 'level', 'attack', 'decay', 'sustain', 'release', 'cutoff', 'resonance'];
const NAMES = ['SHAPE', 'LEVEL', 'ATTACK', 'DECAY', 'SUSTAIN', 'RELEASE', 'CUTOFF', 'RESONANCE'];
const SCENES = ['VEIL','TRACE','ECHO','BLOOM','LATTICE','WAVE','PRISM','VORTEX','SPECTRUM','CONTOUR','GLITCH','GHOST','RIPPLE','ORBIT','DUST','FRACTURE'];
const BUILD_VERSION='__ORACLE_BUILD_VERSION__';
const values = {sample_catalog:'',sample_map:'',sample_status:0,quant_grid:0,quant_strength:1,spectrum_mode:0,mixer_data:'',loop_data:'',mastering_data:'',project_startup:1,pad_fx_values:'0.5,0.5,0,0',perf_visual:'-1',perf_grid:'',ghost_meta:'0,16,0,0,0,16,0,0',ghost_data:'',ghost_visual_data:'', key_layout:0,key_octave:0,key_root:0,key_scale:0, rack_types:'SSDD',rack_mutes:'0000',pad_variants:'',project_name:'',project_active:0,project_last:0,project_job:0,project_error:0,scene: 0, intensity: 0.62, decay: 0.48, warp: 0.22, blend: 0.7, trail:0.55,motion:0.45,echo:0.3,hue:0.5,brightness:0.6,tempo:120,insert_configs:'',oracle_returns:'',oracle_colors:'',oracle_sends:'',oracle_grey:'',level:0.72, attack:0.02, sustain:0.78, release:0.35, cutoff:0.78, resonance:0.12, vibrato:0.15, fifth:0.22, waveform_id:0, seq_step:0, seq_running:0,seq_length:16,drum_step:0,drum_length:16,drum_level:0.72,drum_tune:0.5,drum_body:0.55,drum_air:0.55,drum_decay:0.42,drum_data:'0000000000000000',pulse_rev: 0, pulse_pad: 68,
  midi_root: -1, midi_quality: 0, midi_count: 0, midi_velocity: 0, midi_rev: 0, scope_voices: 0, waveform: '',seq_data:'',drum_voices:'',
  sub:0.08,drive:0.12,fm_depth:0,fm_ratio:0.34,pulse_width:0.5,noise:0,drum_snap:0.6,drum_noise:0.55 };
const GLOBAL_FX_NAMES=["OFF", "RIPPLE", "RGB SPLIT", "MIRROR", "TRAILS", "BLOOM", "SCAN", "INVERT", "KALEIDOSCOPE", "LUMA SMEAR", "CHROMA KEY", "LUMA CONTOUR", "TUNNEL", "DATAMOSH", "DOT SCREEN", "BIT PLANES", "SINE GRID", "DIFFERENCE", "PRISM", "FEEDBACK ZOOM", "WAVE FOLD", "LUMA SLICE", "TILE SHIFT", "PHOSPHOR", "BURN DISSOLVE", "PRISM BLUR", "BOX BLUR", "RADIAL BLUR", "DIRECTIONAL BLUR", "FALSE COLOR", "FILM DAMAGE", "LENS GLOW", "SOFT GLOW", "LIGHT RAYS", "CAMERA SHAKE", "VORTEX", "EDGE DETECT", "SHADOW KEY", "STOP MOTION", "MOTION TRAILS", "WARM FILM", "VIGNETTE", "PSYCHEDELIC OVERDRIVE"];
const GLOBAL_FX_MAX=GLOBAL_FX_NAMES.length-1;
// Shift shortcuts stay visible on the step row while held.

let keyScaleBank=0;
let perfBank=0;
const perfBanks=globalThis.aftertimePerformanceBanks;
const perfHeld=new Map(),perfGhostHeld=new Map(),perfMacros=Array.from({length:2},(_,kind)=>Array.from({length:128},(_,i)=>perfBanks.preset(kind,i).macro));
let perfLastAudioNote=-1,ghostClipSelected=[0,0];
function perfKind(){return page===47?0:page===48?1:-1;}
function sendPerf(kind){
  const held=[...perfHeld.values()].filter(x=>x.kind===kind),last=held[held.length-1];
  if(kind){setValue('perf_visual',last?[last.id,...perfMacros[kind][last.id]].join(','):'-1');return;}
  if(last){const note=last.note;if(perfLastAudioNote>=0&&perfLastAudioNote!==note)setValue('master_fx_note',perfLastAudioNote+',0');perfLastAudioNote=note;setValue('master_fx_note',[note,127,last.id,...perfMacros[0][last.id]].join(','));}
  else if(perfLastAudioNote>=0){setValue('master_fx_note',perfLastAudioNote+',0');perfLastAudioNote=-1;}
}
function releasePerf(){
  releaseGhostPerf();if(!perfHeld.size)return;
  const kinds=new Set([...perfHeld.values()].map(x=>x.kind));perfHeld.clear();for(const k of kinds)sendPerf(k);
}
function releaseGhostPerf(){for(const clip of perfGhostHeld.values())setValue('ghost_clip_trigger',clip.kind+','+clip.slot+',0');perfGhostHeld.clear();}
function perfBankMove(d){const count=page===47?3:4;perfBank=(perfBank+Math.sign(d)+count)%count;dirty=true;ledDirty=true;stepLedsDirty=true;}

let fullVelocity=false, drumPitches=true, drumPitchOctave=0;
const PAGE_NAMES=['PLAY','SEQ','OSC / AMP','MOD / TONE','VISUAL','SCOPE','DRUM MACHINE','AUDIO FX','LFO','TRACK','OSC 2 / FILTER','GLOBAL FX','PATCHES','SEQ SET','MASTER ECHO','SPACE','WAVE TABLE','RACK','DRUM KIT','DRUM BANK','DRUM AMP / EXCITER','KEY LAYOUT','PROJECT','SPECTRAL','MIXER','OSCILLATORS','FILTER','AMPLITUDE','MODULATION','SETTINGS','EXIT TO MOVE','GLOBAL SETTINGS','SOUND BROWSER','TRACK INSERTS','MASTER FILTER','MOD ROUTES','RACK LFO','RACK ENV','DRUM BUS','DRUM WAVES / FOLD','ORACLE RETURN','RETURN COLOR','TRACK SENDS','FADE TO GREY','CLEAR AUTOMATION','MORPH','MORPH MIX','AUDIO PERFORMANCE','VISUAL PERFORMANCE','FIELD MOTION','FIELD COLOR','FX DETAIL','DRUM EQ / DYNAMIX','ROUTING','LOOPER','MASTER DYNAMICS'];
const SPECTRUM_PAGE=PAGE_NAMES.length;PAGE_NAMES.push('SPECTRUM VIEW');
const WORKFLOW_PAGE=PAGE_NAMES.length;PAGE_NAMES.push('WORKFLOW','GROOVE','ARP / REPEAT','NEW CLIP','STEP EXPRESSION');
const GROOVE_PAGE=WORKFLOW_PAGE+1,ARP_PAGE=WORKFLOW_PAGE+2,CLEAR_TRACK_PAGE=WORKFLOW_PAGE+3,TRIG_PAGE=WORKFLOW_PAGE+4;
const SAMPLER_PAGE=PAGE_NAMES.length;PAGE_NAMES.push('SAMPLER');
const FOLD_PAGE=PAGE_NAMES.length;PAGE_NAMES.push('DRUM FOLD');
let sampleCursor=0,soundCategoryPicking=false;const heldVoicePads=new Map();
// The illuminated step above each printed icon is the hardware shortcut.
const SHIFT_PAGES=[22,29,WORKFLOW_PAGE,24,31,-1,GROOVE_PAGE,-1,21,-1,ARP_PAGE,-1,-1,-1,-1,-1];
const SHIFT_ACTIONS=new Set([5,7,9,11,14,15]);
const SHIFT_AVAILABLE=new Set(SHIFT_PAGES.flatMap((page,i)=>page>=0||SHIFT_ACTIONS.has(i)?[i]:[]));
// These CCs drive the small legend lamps below the step buttons. The step
// switches themselves use note LEDs at the same numeric IDs, so keep the two
// channels explicit instead of sending both through MoveSteps.
const MOVE_STEP_UI_CCS=[MoveStep1UI,MoveStep2UI,MoveStep3UI,MoveStep4UI,MoveStep5UI,MoveStep6UI,MoveStep7UI,MoveStep8UI,MoveStep9UI,MoveStep10UI,MoveStep11UI,MoveStep12UI,MoveStep13UI,MoveStep14UI,MoveStep15UI,MoveStep16UI];
function shiftStepAvailable(i){
  // Move's 16 Pitches shortcut only applies to Drum Rack tracks. Step 12
  // (Hold) is an Oracle addition. Step 4 is the direct Mixer shortcut;
  // Step 13 stays free for Schwung's host
  // resume shortcut (long-press Shift + Step 13).
  return SHIFT_AVAILABLE.has(i)&&(i!==7||trackMode);
}
const SPECTRUM_NAMES=['OFF','PHOSPHOR BARS','MIRROR SPECTRUM','RADIAL ANALYZER','WATERFALL','LUMINOUS RIBBONS','FREQUENCY TERRAIN','POLAR BLOOM','PARTICLE FURNACE'];
const LOCKABLE_PARAMS=['spectral_mix','spectral_x','spectral_y','spectral_motion','spectral_rate','level','attack','decay','sustain','release','cutoff','resonance','waveform','vibrato','fifth','intensity','warp','blend','trail','motion','echo','hue','brightness','sub','drive','fm_depth','fm_ratio','pulse_width','noise','fx_delay','fx_feedback','fx_space','fx_mix','fx_crush','synth_send','drum_send','osc2_shape','osc2_interval','osc2_mix','osc2_width','filter_env','filter_decay','velocity','spread','vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase','table_mix','table_x','table_y','orbit_depth','orbit_rate','orbit_shape'];
const PARAM_BANKS=[
  ['level','attack','decay','sustain','release','cutoff','resonance','vibrato'],
  ['vibrato','fifth','sub','drive','fm_depth','fm_ratio','pulse_width','noise'],
  ['waveform','level','attack','decay','sustain','release','cutoff','resonance'],
  ['vibrato','fifth','sub','drive','fm_depth','fm_ratio','pulse_width','noise'],
  ['intensity','warp','blend','trail','motion','echo','hue','brightness'],
  [],
  ['model','pitch','tail','color','drum_level','drum_snap','drum_noise','drum_air'],
  ['fx_delay','fx_feedback','fx_space','fx_mix','fx_crush','synth_send','drum_send','drive'],
  ['lfo1_rate','lfo1_depth','lfo1_target','lfo1_shape','lfo2_rate','lfo2_depth','lfo2_target','lfo2_shape'],
  ['track_mode','track_gain','track_mute'],
  ['osc2_shape','osc2_interval','osc2_mix','osc2_width','filter_env','filter_decay','velocity','spread'],
  ['vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'],
  [],[],
  ['master_echo','master_time','master_feedback','master_tone','master_width','master_sync','master_drive','master_to_space'],
  ['master_space','master_type','master_decay','master_low','master_treble','master_predelay','master_diffusion','master_spread'],
  ['table_mix','table_x','table_y','orbit_depth','orbit_rate','orbit_shape','osc2_mix','osc2_width'],
  [],['drum_level','drum_tune','drum_body','drum_air','drum_decay','drum_snap','drum_noise']
];
PARAM_BANKS[20]=['drum_level','drum_tune','drum_body','drum_air','drum_decay','drum_snap','drum_noise','drum_send'];
PARAM_BANKS[39]=['wave_a','wave_b','wave_scan','fold_drive','fold_symmetry','fold_mix','fold_velocity','drum_color'];
PARAM_BANKS[52]=['pad_low','pad_high','pad_sat','pad_comp','bus_low','bus_high','bus_sat','bus_comp'];
PARAM_BANKS[49]=['intensity','warp','blend','trail','motion','echo','vfx_amount','vfx_mix'];
PARAM_BANKS[50]=['hue','brightness','vfx_phase','vfx_react'];
PARAM_BANKS[51]=['vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase','vfx_amount','vfx_mode'];
PARAM_BANKS[34]=['master_filter_cut','master_filter_res','master_filter_mode','master_filter_mix'];
PARAM_BANKS[23]=['spectral_mix','spectral_x','spectral_y','spectral_motion','spectral_rate'];
PARAM_BANKS[25]=['waveform','pulse_width','sub','noise','osc2_shape','osc2_interval','osc2_mix','osc2_width'];
PARAM_BANKS[26]=['cutoff','resonance','filter_env','filter_decay','drive','fifth','fm_depth','fm_ratio'];
PARAM_BANKS[27]=['level','attack','decay','sustain','release','velocity','spread','vibrato'];
PARAM_BANKS[28]=['lfo1_rate','lfo1_depth','lfo1_target','lfo1_shape','lfo2_rate','lfo2_depth','lfo2_target','lfo2_shape'];
for(const section of globalThis.aftertimeSynthPages)PARAM_BANKS[section.id]=section.keys;
Object.assign(values,{spectral_mix:0,spectral_x:.5,spectral_y:.5,spectral_motion:0,spectral_rate:.25});
 // Factory patches are embedded for offline hardware browsing.
const FACTORY_VOICES=[["Clear Signal"],["Basalt Bass"],["Glass Relay"],["Deep Current"],["Pulse Array"],["Ion Bells"],["Copper Wire"],["Canopy Pad"],["Sand Radio"],["Orbital Brass"],["Plasma Keys"],["Void Choir"],["Subsurface Trench"],["Subsurface Pressure"],["Subsurface Mantle"],["Subsurface Rift"],["Glass Prism"],["Glass Frost"],["Glass Satellite"],["Glass Crystal"],["Pulse Beacon"],["Pulse Rail"],["Pulse Circuit"],["Pulse Relay"],["Brass Solar"],["Brass Copper"],["Brass Titan"],["Brass Signal"],["Cloud Cirrus"],["Cloud Stratus"],["Cloud Nimbus"],["Cloud Aurora"],["Metal Bell"],["Metal Coil"],["Metal Alloy"],["Metal Chime"],["Organ Reed"],["Organ Pipe"],["Organ Hollow"],["Organ Cathedral"],["Noise Ash"],["Noise Radio"],["Noise Static"],["Noise Plasma"],["Trench Scan"],["Glass Orbit"],["Reed Lattice"],["Ion Ribbon"],["Granular Halo"],["Pulse Bloom"],["Lunar Choir"],["Alien Wire"],["Bass / Sub Pressure"],["Bass / Iron Growl"],["Bass / Coil Bite"],["Bass / Rift Floor"],["Synth Keys / Felt Strike"],["Synth Keys / Glass Tines"],["Synth Keys / Copper Keys"],["Synth Keys / Velvet Reed"],["Pads / Polar Veil"],["Pads / Slow Bloom"],["Pads / Cloud Bank"],["Pads / Astral Bed"],["Plucks / Dry Wire"],["Plucks / Nylon Spark"],["Plucks / Ice Pick"],["Plucks / Rubber Ping"],["Leads / Ribbon Edge"],["Leads / Laser Brass"],["Leads / Reed Solo"],["Leads / Pulse Crown"],["Winds / Air Column"],["Winds / Bamboo Breath"],["Winds / Reed Flute"],["Winds / Hollow Pipe"],["Brass / Solar Horn"],["Brass / Copper Section"],["Brass / Titan Fanfare"],["Brass / Muted Flare"],["Bells / Porcelain"],["Bells / Tubular"],["Bells / Silver Chime"],["Bells / Deep Alloy"],["Organs / Drawbar"],["Organs / Pipe Loft"],["Organs / Reed Box"],["Organs / Cathedral Air"],["Textures / Dust Sheet"],["Textures / Granular Veil"],["Textures / Static Bloom"],["Textures / Tidal Haze"],["Strings / Rosin Bow"],["Strings / Chamber Wire"],["Strings / Silk Ensemble"],["Strings / Low Cello"],["Struck Bars / Wood Block"],["Struck Bars / Marimba Soft"],["Struck Bars / Glass Bar"],["Struck Bars / Steel Tongue"],["Choirs / Vowel Mist"],["Choirs / Oxygen Choir"],["Choirs / Throat Halo"],["Choirs / Lunar Voices"],["Metal / Titanium Ping"],["Metal / Bell Plate"],["Metal / Iron Rail"],["Metal / Alloy Strike"],["Wavetable / Orbit Scan"],["Wavetable / Spectral Ribbon"],["Wavetable / Morph Grid"],["Wavetable / Vector Tide"],["Noise / Radio Ash"],["Noise / White Burst"],["Noise / Pink Hiss"],["Noise / Crackle Field"],["Sub Bass / Bedrock"],["Sub Bass / Pressure Well"],["Sub Bass / Deep Coil"],["Sub Bass / Ocean Floor"],["Sub Bass / Core Pulse"],["Sub Bass / Basalt Sub"],["Acid Bass / Copper Acid"],["Acid Bass / Resin Bite"],["Acid Bass / Acid Rail"],["Acid Bass / Liquid Coil"],["Acid Bass / Rubber Acid"],["Acid Bass / Chrome Squash"],["FM Bass / Reactor Bass"],["FM Bass / Ion Thrust"],["FM Bass / Rumble Cell"],["FM Bass / Metal Core"],["FM Bass / Flux Engine"],["FM Bass / Phase Fuel"],["Piano Keys / Felt Wire"],["Piano Keys / Glass Upright"],["Piano Keys / Prepared Key"],["Piano Keys / Soft Hammer"],["Piano Keys / Tine Room"],["Piano Keys / Copper Piano"],["Electric Keys / Reed Tines"],["Electric Keys / Velvet EP"],["Electric Keys / Bell Reed"],["Electric Keys / Dusk Keys"],["Electric Keys / Copper Tremolo"],["Electric Keys / Glass Current"],["Clavi-inspired Keys / Wire Snap"],["Clavi-inspired Keys / Muted Clavi"],["Clavi-inspired Keys / Nylon Clack"],["Clavi-inspired Keys / Funk Coil"],["Clavi-inspired Keys / Short Reed"],["Clavi-inspired Keys / Bright Clack"],["Synth Brass / Solar Section"],["Synth Brass / Bronze Horn"],["Synth Brass / Brass Swell"],["Synth Brass / Low Fanfare"],["Synth Brass / Copper Stack"],["Synth Brass / Signal Trumpet"],["Reeds & Winds / Bamboo Air"],["Reeds & Winds / Reed Pipe"],["Reeds & Winds / Breath Tube"],["Reeds & Winds / Hollow Flute"],["Reeds & Winds / Oboe Coil"],["Reeds & Winds / Wind Chamber"],["Plucked Strings / Nylon Pin"],["Plucked Strings / Wire Harp"],["Plucked Strings / Muted Lute"],["Plucked Strings / Glass Pluck"],["Plucked Strings / Silver Zither"],["Plucked Strings / Wood String"],["Mallet-inspired / Maple Bar"],["Mallet-inspired / Ceramic Tap"],["Mallet-inspired / Glass Marimba"],["Mallet-inspired / Steel Plate Resonance"],["Mallet-inspired / Soft Vibra"],["Mallet-inspired / Stone Gong"],["Bowed Strings / Rosin Low"],["Bowed Strings / Glass Bow"],["Bowed Strings / Chamber Wire"],["Bowed Strings / Silk Section"],["Bowed Strings / Cello Air"],["Bowed Strings / Bowed Alloy"],["Vocal Forms / Vowel Reed"],["Vocal Forms / Oxygen Mouth"],["Vocal Forms / Choir Formant"],["Vocal Forms / Alien Syllable"],["Vocal Forms / Throat Glass"],["Vocal Forms / Breath Choir"],["Ambient Pads / Polar Shelf"],["Ambient Pads / Cloud Atlas"],["Ambient Pads / Dawn Layer"],["Ambient Pads / Lunar Fog"],["Ambient Pads / Ocean Halo"],["Ambient Pads / Soft Horizon"],["Motion Pads / Orbit Veil"],["Motion Pads / Folded Sky"],["Motion Pads / Ribbon Drift"],["Motion Pads / Rotating Halo"],["Motion Pads / Tidal Glass"],["Motion Pads / Slow Vector"],["Spectral Glass / Partial Crystal"],["Spectral Glass / Prism Choir"],["Spectral Glass / Glass Spiral"],["Spectral Glass / Harmonic Ice"],["Spectral Glass / Crystal Array"],["Spectral Glass / Silver Spectrum"],["Spectral Motion / Partial Orbit"],["Spectral Motion / Spectrum Sail"],["Spectral Motion / Harmonic Tide"],["Spectral Motion / Frame Scanner"],["Spectral Motion / Vector Ribbon"],["Spectral Motion / Spectrum Bloom"],["Wavetable Bass / Table Furnace"],["Wavetable Bass / Morph Sub"],["Wavetable Bass / Vector Bender"],["Wavetable Bass / Frame Bass"],["Wavetable Bass / Wired Rift"],["Wavetable Bass / Scan Pressure"],["Wavetable Leads / Vector Torch"],["Wavetable Leads / Ribbon Edge"],["Wavetable Leads / Table Pilot"],["Wavetable Leads / Scan Solo"],["Wavetable Leads / Morph Torch"],["Wavetable Leads / Frame Lead"],["Pulse Sequences / Clock Teeth"],["Pulse Sequences / Relay Run"],["Pulse Sequences / Copper Steps"],["Pulse Sequences / Gate Beacon"],["Pulse Sequences / Pulse Lattice"],["Pulse Sequences / Rotor Tick"],["Arp Tones / Glass Sequence"],["Arp Tones / Bell Steps"],["Arp Tones / Quartz Run"],["Arp Tones / Clock Harp"],["Arp Tones / Crystal Relay"],["Arp Tones / Felt Circuit"],["Cinematic Drones / Deep Vessel"],["Cinematic Drones / Dark Meridian"],["Cinematic Drones / Ancient Engine"],["Cinematic Drones / Vacuum Floor"],["Cinematic Drones / Under Ice"],["Cinematic Drones / Hollow Orbit"],["Metallic FX / Steel Shower"],["Metallic FX / Iron Bloom"],["Metallic FX / Alloy Chime"],["Metallic FX / Titanium Dust"],["Metallic FX / Rail Harmonics"],["Metallic FX / Coil Shards"],["Noise FX / Radio Snow"],["Noise FX / Dust Front"],["Noise FX / Static Wake"],["Noise FX / Plasma Burst"],["Noise FX / Ion Wind"],["Noise FX / Crackle Bloom"],["Rhythmic Textures / Phase Rain"],["Rhythmic Textures / Rotor Wash"],["Rhythmic Textures / Pulse Dust"],["Rhythmic Textures / Signal Ripple"],["Rhythmic Textures / Broken Halo"],["Rhythmic Textures / Tick Field"],["KEY MACHINES / Valve Room"],["KEY MACHINES / Tine Cabinet"],["KEY MACHINES / Felt Console"],["KEY MACHINES / Wire Harpsichord"],["KEY MACHINES / Reed Action"],["KEY MACHINES / Soft Hammer"],["MODULATED TEXTURES / Worn Ensemble"],["MODULATED TEXTURES / Short Pulse Keys"],["MODULATED TEXTURES / Phase Memory"],["MODULATED TEXTURES / Detuned Choir"],["MODULATED TEXTURES / Slow Drift Keys"],["MODULATED TEXTURES / Orbit Horizon"],["PATCHBAY SYNTHS / West Patch"],["PATCHBAY SYNTHS / Ring Lab"],["PATCHBAY SYNTHS / Low Pass Maze"],["PATCHBAY SYNTHS / Voltage Choir"],["PATCHBAY SYNTHS / Pulse Garden"],["PATCHBAY SYNTHS / Crossed Wires"],["EARLY DIGITAL / Operator Glass"],["EARLY DIGITAL / Phase Alloy"],["EARLY DIGITAL / Sixth Harmonic"],["EARLY DIGITAL / Metal Ratio"],["EARLY DIGITAL / Crystal Index"],["EARLY DIGITAL / Bright Algorithm"],["VECTOR MEMORY / Vector Drift"],["VECTOR MEMORY / Frame Choir"],["VECTOR MEMORY / Morph Compass"],["VECTOR MEMORY / Pixel Brass"],["VECTOR MEMORY / Scanline Pad"],["VECTOR MEMORY / Orbit Chord"],["SPECTRAL MEMORY / Dust Rewind"],["SPECTRAL MEMORY / Crate Tines"],["SPECTRAL MEMORY / Spectral Room"],["SPECTRAL MEMORY / Relay Glass"],["SPECTRAL MEMORY / Cut Glass"],["SPECTRAL MEMORY / Dust Arc"],["RESONANT TONES / Alloy Bell"],["RESONANT TONES / Tension Tone"],["RESONANT TONES / Pipe Chime"],["RESONANT TONES / Coil Pulse"],["RESONANT TONES / Wood Resonance"],["RESONANT TONES / Ceramic Voice"],["BROADCAST KEYS / Shortwave Organ"],["BROADCAST KEYS / Relay Piano"],["BROADCAST KEYS / Night Operator"],["BROADCAST KEYS / Carrier Brass"],["BROADCAST KEYS / Aerial Choir"],["BROADCAST KEYS / Station Drift"],["SUBTRACTIVE MONO / Coal Relay"],["SUBTRACTIVE MONO / Warm Circuit"],["SUBTRACTIVE MONO / Rubber Glide"],["SUBTRACTIVE MONO / Copper Glide"],["SUBTRACTIVE MONO / Night Ladder"],["SUBTRACTIVE MONO / Soft Detune"],["SUBTRACTIVE MONO / Low Beacon"],["SUBTRACTIVE MONO / Melted Key"],["POLY VECTOR / Glass Transit"],["POLY VECTOR / Blue Compass"],["POLY VECTOR / Vector Choir"],["POLY VECTOR / Split Horizon"],["POLY VECTOR / Prism Chord"],["POLY VECTOR / Orbit Memory"],["POLY VECTOR / Color Lattice"],["POLY VECTOR / Silver Map"],["FM / RATIO / Alloy Ratio"],["FM / RATIO / Bright Algorithm"],["FM / RATIO / Iron Triangle"],["FM / RATIO / Soft Operator"],["FM / RATIO / Crystalline Bell"],["FM / RATIO / Folded Tine"],["FM / RATIO / Metal Current"],["FM / RATIO / Harmonic Engine"],["FORMANT / VOICE / Vowel Lantern"],["FORMANT / VOICE / Throat Signal"],["FORMANT / VOICE / Choir Relay"],["FORMANT / VOICE / Breath Column"],["FORMANT / VOICE / Oxygen String"],["FORMANT / VOICE / Mouth of Glass"],["FORMANT / VOICE / Hollow Syllable"],["FORMANT / VOICE / Soft Formant"],["SPECTRAL TEXTURE / Dust Cabinet"],["SPECTRAL TEXTURE / Backlit Room"],["SPECTRAL TEXTURE / Fragment Pattern"],["SPECTRAL TEXTURE / Cut Memory"],["SPECTRAL TEXTURE / Amber Orbit"],["SPECTRAL TEXTURE / Cloud Cathedral"],["SPECTRAL TEXTURE / Slow Reframe"],["SPECTRAL TEXTURE / Faded Picture"],["ADDITIVE ORGAN / Partial Organ"],["ADDITIVE ORGAN / Even Harmonics"],["ADDITIVE ORGAN / Odd Lantern"],["ADDITIVE ORGAN / Pipe Grid"],["ADDITIVE ORGAN / Drawbar Signal"],["ADDITIVE ORGAN / Harmonic Choir"],["ADDITIVE ORGAN / Glass Registers"],["ADDITIVE ORGAN / Tuned Array"],["MODULAR DRIFT / Open Patch"],["MODULAR DRIFT / Control Weather"],["MODULAR DRIFT / Crossed Voltage"],["MODULAR DRIFT / Looping Cable"],["MODULAR DRIFT / Envelope Garden"],["MODULAR DRIFT / Clock Current"],["MODULAR DRIFT / Patch Horizon"],["MODULAR DRIFT / Kinetic Bay"],["PLUCK SYNTH / Tension Wire"],["PLUCK SYNTH / Maple Chamber"],["PLUCK SYNTH / Struck Membrane"],["PLUCK SYNTH / Ceramic String"],["PLUCK SYNTH / Coil Bridge"],["PLUCK SYNTH / Hollow Timber"],["PLUCK SYNTH / Metal Tongue"],["PLUCK SYNTH / Damped Stone"],["MODULATED ENSEMBLE / Phase Sweep"],["MODULATED ENSEMBLE / Slow Chorus"],["MODULATED ENSEMBLE / Bent Brass"],["MODULATED ENSEMBLE / Worn Tines"],["MODULATED ENSEMBLE / Dub Chord"],["MODULATED ENSEMBLE / Clouded Chord"],["MODULATED ENSEMBLE / Long Reflection"],["MODULATED ENSEMBLE / Soft Drift"],["EARLY DIGITAL / Pixel Brass"],["EARLY DIGITAL / Phase Lattice"],["EARLY DIGITAL / Small ROM"],["EARLY DIGITAL / Crystal Logic"],["EARLY DIGITAL / Blue Data"],["EARLY DIGITAL / Four Bit Halo"],["EARLY DIGITAL / Index Machine"],["EARLY DIGITAL / Numeric Bloom"],["RADIO / SIGNAL / Shortwave Key"],["RADIO / SIGNAL / Carrier Bloom"],["RADIO / SIGNAL / Tuned Static"],["RADIO / SIGNAL / Beacon Choir"],["RADIO / SIGNAL / Dial Tone"],["RADIO / SIGNAL / Sideband Halo"],["RADIO / SIGNAL / Moon Receiver"],["RADIO / SIGNAL / Aerial Tines"],["CINEMATIC HYBRID / Slow Monument"],["CINEMATIC HYBRID / Wide Horizon"],["CINEMATIC HYBRID / Dark Observatory"],["CINEMATIC HYBRID / Luminous Engine"],["CINEMATIC HYBRID / Pressure Choir"],["CINEMATIC HYBRID / Moving Cathedral"],["CINEMATIC HYBRID / Abyssal Signal"],["CINEMATIC HYBRID / Distant Machine"],["PIPE ORGAN / Great Principal Mono"],["PIPE ORGAN / Great Principal Stereo"],["PIPE ORGAN / Flute Rank Mono"],["PIPE ORGAN / Flute Rank Stereo"],["PIPE ORGAN / Reed Division"],["PIPE ORGAN / Quint Mixture"],["PIPE ORGAN / Cathedral Full"],["PIPE ORGAN / Underwater Stereo"],["ORCHESTRAL STRINGS / Cello Section"],["ORCHESTRAL STRINGS / Viola Ensemble"],["ORCHESTRAL STRINGS / Violin Harmonics"],["ORCHESTRAL STRINGS / Low Basses"],["ORCHESTRAL STRINGS / Tremolo Choir"],["ORCHESTRAL STRINGS / Chamber Bow"],["ORCHESTRAL STRINGS / Glass Harmonics"],["ORCHESTRAL STRINGS / Deep Orchestra"],["MOOG LINEAGE / Modular Prototype 1964 · Open Voltage"],["MOOG LINEAGE / Synthesizer 1c · Console Bus"],["MOOG LINEAGE / Synthesizer 2c · Twin Contour"],["MOOG LINEAGE / Synthesizer 3c · Three Osc Cabinet"],["MOOG LINEAGE / Synthesizer Ip · Portable Voltage"],["MOOG LINEAGE / Synthesizer IIp · Road Patch"],["MOOG LINEAGE / Synthesizer IIIp · Portable System"],["MOOG LINEAGE / Model 10 · Live Patch"],["MOOG LINEAGE / Model 12 · Stable Contour"],["MOOG LINEAGE / Sonic V · Duophonic Current"],["MOOG LINEAGE / Sonic Six · Briefcase Duet"],["MOOG LINEAGE / Model 15 · Precision Oscillator"],["MOOG LINEAGE / System 35 · Layered Bus"],["MOOG LINEAGE / System 55 · Wide Console"],["MOOG LINEAGE / Satellite · Preset Organ"],["MOOG LINEAGE / Micromoog · Ribbon Mono"],["MOOG LINEAGE / Minitmoog · Aftertouch Twin"],["MOOG LINEAGE / Polymoog · Divide Choir"],["MOOG LINEAGE / Taurus I · Pedal Sub"],["MOOG LINEAGE / Multimoog · Dual Contour"],["MOOG LINEAGE / Polymoog Keyboard 280a · Vox Layer"],["MOOG LINEAGE / Prodigy · Compact Duo"],["MOOG LINEAGE / Opus 3 · String Brass Organ"],["MOOG LINEAGE / Liberation · Keytar Split"],["MOOG LINEAGE / Rogue · Lean Mono"],["MOOG LINEAGE / Concertmate MG-1 · Twin Organ"],["MOOG LINEAGE / Taurus II · Pedal Drive"],["MOOG LINEAGE / The Source · Stored Voltage"],["MOOG LINEAGE / Minimoog Model D · Three Rail Ladder"],["MOOG LINEAGE / Memorymoog · Six Voice Unison"],["MOOG LINEAGE / Memorymoog Plus · Sequenced Memory"],["MOOG LINEAGE / Voyager · Touch Vector"],["MOOG LINEAGE / Voyager Rack Mount · Dual Filter"],["MOOG LINEAGE / Voyager Old School · Direct Contour"],["MOOG LINEAGE / Voyager XL · Patch Bay"],["MOOG LINEAGE / Little Phatty · Live Contour"],["MOOG LINEAGE / Taurus 3 · Preset Sub"],["MOOG LINEAGE / Slim Phatty · Rack Mono"],["MOOG LINEAGE / Minitaur · Sub Column"],["MOOG LINEAGE / Sub Phatty · Multidrive Bite"],["MOOG LINEAGE / Sub 37 · Paraphonic Motion"],["MOOG LINEAGE / Werkstatt-Ø1 · Bench Patch"],["MOOG LINEAGE / Mother-32 · Step Voltage"],["MOOG LINEAGE / Model D Reissue · Three Rail"],["MOOG LINEAGE / Subsequent 37 · Expanded Headroom"],["MOOG LINEAGE / Subsequent 37 CV · Driven Contour"],["MOOG LINEAGE / DFAM · Clocked Impact"],["MOOG LINEAGE / Grandmother · Spring Hall"],["MOOG LINEAGE / Moog One · Tri Layer"],["MOOG LINEAGE / Sirin · Bright Messenger"],["MOOG LINEAGE / Matriarch · Stereo Delay"],["MOOG LINEAGE / Subsequent 25 · Compact Paraphonic"],["MOOG LINEAGE / Subharmonicon · Ratio Garden"],["MOOG LINEAGE / Mavis · Folded Voltage"],["MOOG LINEAGE / Spectravox · Spectral Carrier"],["MOOG LINEAGE / Labyrinth · Chance Current"],["MOOG LINEAGE / Muse · Bi-Timbral Field"],["MOOG LINEAGE / Messenger · Folded Ladder"],["ARP / 2002 · Compact Matrix"],["ARP / 2500 · Matrix Voltage"],["ARP / Soloist · Pressure Voice"],["ARP / 2600 · Normalled Circuit"],["ARP / 2600P · Portable Circuit"],["ARP / 2601 · Orange Panel"],["ARP / Odyssey Rev 1 · White Face"],["ARP / Odyssey Rev 2 · Black Gold"],["ARP / Odyssey Rev 3 · Orange Panel"],["ARP / Pro Soloist · Touch Presets"],["ARP / Explorer I · Manual Sliders"],["ARP / Axxe · Single VCO"],["ARP / Little Brother · VCO Expander"],["ARP / Avatar · Guitar Voltage"],["ARP / Solus · Road Mono"],["ARP / String Ensemble · Triple Chorus"],["ARP / Omni · Strings Bass"],["ARP / Omni 2 · Refined Ensemble"],["ARP / String Synthesizer · Hybrid"],["ARP / Quadra · Four Section"],["ARP / Quartet · Orchestra"],["ARP / Pro DGX · Digital Presets"],["ARP / Chroma · 16 Voice Memory"],["ARP / Sequencer · Slider Motion"],["Roland / SH-1000 · Preset Rail"],["Roland / SH-5 · Dual Filter"],["Roland / SH-2 · Twin VCO Sub"],["Roland / SH-101 · Slider Sequence"],["Roland / System 100 · Semi Modular"],["Roland / System 700 · Modular Field"],["Roland / System 100M · Rack Patch"],["Roland / Jupiter-4 · Compuphonic"],["Roland / Jupiter-8 · Eight Voice"],["Roland / Jupiter-6 · Multi Filter"],["Roland / Promars · Dual VCO"],["Roland / Juno-6 · Ensemble"],["Roland / Juno-60 · Stored Ensemble"],["Roland / Juno-106 · Chorus Memory"],["Roland / JX-3P · Dual DCO"],["Roland / JX-8P · Expressive DCO"],["Roland / JX-10 · Super JX"],["Roland / TB-303 · Resonant Acid"],["Roland / D-50 · Linear Arithmetic"],["Roland / D-550 · Rack Arithmetic"],["Roland / JD-800 · Four Tone Sliders"],["Roland / JD-990 · Layer Memory"],["Roland / JV-1080 · PCM Rack"],["Roland / JV-2080 · Expansion Rack"],["Roland / JP-8000 · Supersaw Motion"],["Roland / JP-8080 · Rack Supersaw"],["Roland / V-Synth · TimeTrip"],["Roland / V-Synth GT · Dual VariPhrase"],["Roland / System-8 · Plug Out"],["Roland / JD-XA · Analog Digital"],["Roland / Fantom · Multi Engine"],["Roland / SH-4d · Four Part"],["Buchla / 100 Series · Touch Plate"],["Buchla / 200 Series · Complex Oscillator"],["Buchla / 500 Series · Programmed Voltage"],["Buchla / 300 Series · Algorithmic Cabinet"],["Buchla / Music Easel · Stored Program"],["Buchla / Touché · Poly Function"],["Buchla / 400 · Drawable Wavetable"],["Buchla / 700 · FM Touch"],["Buchla / 200e · Preset Voltage"],["Buchla / Easel Command · Modern Touch"],["Buchla / Ziggy · Folded Voice"],["Buchla / 259 · Principal Modulator"],["Buchla / 292 · Low Pass Gate"],["Buchla / 248 MARF · Arbitrary Function"],["Buchla / 266 · Source of Uncertainty"],["Buchla / 261e · Spectral Fold"],["Buchla / 259e · Morphable Spectrum"],["Buchla / 281e · Quad Function"],["ELECTROMECHANICAL KEYS / Suitcase Tine"],["ELECTROMECHANICAL KEYS / Stage Tine"],["ELECTROMECHANICAL KEYS / Barked Tine"],["ELECTROMECHANICAL KEYS / Glass Tine"],["ELECTROMECHANICAL KEYS / Soft Reed Key"],["ELECTROMECHANICAL KEYS / Reed Bark"],["ELECTROMECHANICAL KEYS / Clav Pinch"],["ELECTROMECHANICAL KEYS / Clav Dual Pickup"],["ELECTROMECHANICAL KEYS / Clav Muted"],["ELECTROMECHANICAL KEYS / Low Tine Register"],["ELECTROMECHANICAL KEYS / Stereo Reed Ensemble"],["ELECTROMECHANICAL KEYS / Tonebar Keys"],["ELECTRO-MALLET / Aluminum Bar"],["ELECTRO-MALLET / Rotating Spectrum"],["ELECTRO-MALLET / Piezo Edge"],["ELECTRO-MALLET / Magnetic Pickup"],["ELECTRO-MALLET / Split Rail Balance"],["ELECTRO-MALLET / Resonator Bloom"],["ELECTRO-MALLET / Damped Bar"],["ELECTRO-MALLET / Wide Vibe Voice"],["SYNTH WINDS / Breath Reed"],["SYNTH WINDS / Overtone Column"],["SYNTH WINDS / Diode Reed"],["SYNTH WINDS / Valve Lead"],["SYNTH WINDS / Air Pulse"],["SYNTH WINDS / Flute Harmonic"],["SYNTH WINDS / Formant Horn"],["SYNTH WINDS / Waveguide Reed Study"],["PERCUSSION VOICES / Bridged Resonance"],["PERCUSSION VOICES / Falling Impact"],["PERCUSSION VOICES / Click and Body"],["PERCUSSION VOICES / Dry Shell"],["PERCUSSION VOICES / Twin Tone Metal"],["PERCUSSION VOICES / Short Circuit Hat"],["PERCUSSION VOICES / Open Circuit Hat"],["PERCUSSION VOICES / Syncussion Sweep"],["PLUCKED & TAPE KEYS / Karplus Wire"],["PLUCKED & TAPE KEYS / Nylon Pluck"],["PLUCKED & TAPE KEYS / Steel String"],["PLUCKED & TAPE KEYS / Muted Pluck"],["PLUCKED & TAPE KEYS / Tape Choir Layer"],["PLUCKED & TAPE KEYS / Tape Brass Layer"],["PLUCKED & TAPE KEYS / Tape Flute Layer"],["PLUCKED & TAPE KEYS / Tape String Layer"],["KORG DESIGN ARCHIVE / Traveler Dual Filter"],["KORG DESIGN ARCHIVE / Poly Chorus Memory"],["KORG DESIGN ARCHIVE / Vector Crossfade A"],["KORG DESIGN ARCHIVE / Vector Crossfade B"],["KORG DESIGN ARCHIVE / Wave Sequence Rail"],["KORG DESIGN ARCHIVE / Plucked Model Study"],["KORG DESIGN ARCHIVE / Multi Engine Split"],["KORG DESIGN ARCHIVE / Traveler Resonant Sweep"],["KORG DESIGN ARCHIVE / Stored Wave Memory"],["KORG DESIGN ARCHIVE / Compact Vocoder Carrier"],["KORG DESIGN ARCHIVE / Analog Revival Mono"],["KORG DESIGN ARCHIVE / Digital Workstation Bed"],["YAMAHA DESIGN ARCHIVE / Pressure Poly Layer"],["YAMAHA DESIGN ARCHIVE / Tine FM Glass"],["YAMAHA DESIGN ARCHIVE / FM Bass Column"],["YAMAHA DESIGN ARCHIVE / Cross Mod Reed"],["YAMAHA DESIGN ARCHIVE / Physical Air Column"],["YAMAHA DESIGN ARCHIVE / Analog Model Lead"],["YAMAHA DESIGN ARCHIVE / Wave Memory Stack"],["YAMAHA DESIGN ARCHIVE / Scene Morph Pad"],["YAMAHA DESIGN ARCHIVE / Stereo Reed Organ"],["YAMAHA DESIGN ARCHIVE / Vector Stage Keys"],["YAMAHA DESIGN ARCHIVE / Hybrid Motion Brass"],["YAMAHA DESIGN ARCHIVE / Air and Spectrum Choir"],["ANALOG POLY / Selenite Poly"],["ELECTROMECHANICAL KEYS / Mercury Tines"],["TRANSISTOR ORGAN / Northstar Register"],["VECTOR SYNTH / Vector Loom"],["RADIO SIGNAL / Radio Arc"],["SEMI-MODULAR / Patchfield Arc"],["RATIO FM / Phase Archive"],["SPECTRAL ENSEMBLE / Bismuth Halo"],["TAPE ENSEMBLE / Afterimage Poly"],["FORMANT PIPE / Glass Pipe Choir"],["MONO LADDER / Moonlight Mono"],["ADDITIVE ORGAN / Phase Organ"]];
const FACTORY_VOICE_GROUPS=["Signals","Bass","Bells","Pads","Pulse","Bells","Metal","Pads","Noise","Brass","Synth Keys","Choirs","Subsurface","Subsurface","Subsurface","Subsurface","Glass","Glass","Glass","Glass","Pulse","Pulse","Pulse","Pulse","Brass","Brass","Brass","Brass","Cloud","Cloud","Cloud","Cloud","Metal","Metal","Metal","Metal","Organ","Organ","Organ","Organ","Noise","Noise","Noise","Noise","Wavetable","Wavetable","Wavetable","Wavetable","Wavetable","Wavetable","Wavetable","Wavetable","Bass","Bass","Bass","Bass","Synth Keys","Synth Keys","Synth Keys","Synth Keys","Pads","Pads","Pads","Pads","Plucks","Plucks","Plucks","Plucks","Leads","Leads","Leads","Leads","Winds","Winds","Winds","Winds","Brass","Brass","Brass","Brass","Bells","Bells","Bells","Bells","Organs","Organs","Organs","Organs","Textures","Textures","Textures","Textures","Strings","Strings","Strings","Strings","Struck Bars","Struck Bars","Struck Bars","Struck Bars","Choirs","Choirs","Choirs","Choirs","Metal","Metal","Metal","Metal","Wavetable","Wavetable","Wavetable","Wavetable","Noise","Noise","Noise","Noise","Sub Bass","Sub Bass","Sub Bass","Sub Bass","Sub Bass","Sub Bass","Acid Bass","Acid Bass","Acid Bass","Acid Bass","Acid Bass","Acid Bass","FM Bass","FM Bass","FM Bass","FM Bass","FM Bass","FM Bass","Piano Keys","Piano Keys","Piano Keys","Piano Keys","Piano Keys","Piano Keys","Electric Keys","Electric Keys","Electric Keys","Electric Keys","Electric Keys","Electric Keys","Clavi-inspired Keys","Clavi-inspired Keys","Clavi-inspired Keys","Clavi-inspired Keys","Clavi-inspired Keys","Clavi-inspired Keys","Synth Brass","Synth Brass","Synth Brass","Synth Brass","Synth Brass","Synth Brass","Reeds & Winds","Reeds & Winds","Reeds & Winds","Reeds & Winds","Reeds & Winds","Reeds & Winds","Plucked Strings","Plucked Strings","Plucked Strings","Plucked Strings","Plucked Strings","Plucked Strings","Mallet-inspired","Mallet-inspired","Mallet-inspired","Mallet-inspired","Mallet-inspired","Mallet-inspired","Bowed Strings","Bowed Strings","Bowed Strings","Bowed Strings","Bowed Strings","Bowed Strings","Vocal Forms","Vocal Forms","Vocal Forms","Vocal Forms","Vocal Forms","Vocal Forms","Ambient Pads","Ambient Pads","Ambient Pads","Ambient Pads","Ambient Pads","Ambient Pads","Motion Pads","Motion Pads","Motion Pads","Motion Pads","Motion Pads","Motion Pads","Spectral Glass","Spectral Glass","Spectral Glass","Spectral Glass","Spectral Glass","Spectral Glass","Spectral Motion","Spectral Motion","Spectral Motion","Spectral Motion","Spectral Motion","Spectral Motion","Wavetable Bass","Wavetable Bass","Wavetable Bass","Wavetable Bass","Wavetable Bass","Wavetable Bass","Wavetable Leads","Wavetable Leads","Wavetable Leads","Wavetable Leads","Wavetable Leads","Wavetable Leads","Pulse Sequences","Pulse Sequences","Pulse Sequences","Pulse Sequences","Pulse Sequences","Pulse Sequences","Arp Tones","Arp Tones","Arp Tones","Arp Tones","Arp Tones","Arp Tones","Cinematic Drones","Cinematic Drones","Cinematic Drones","Cinematic Drones","Cinematic Drones","Cinematic Drones","Metallic FX","Metallic FX","Metallic FX","Metallic FX","Metallic FX","Metallic FX","Noise FX","Noise FX","Noise FX","Noise FX","Noise FX","Noise FX","Rhythmic Textures","Rhythmic Textures","Rhythmic Textures","Rhythmic Textures","Rhythmic Textures","Rhythmic Textures","KEY MACHINES","KEY MACHINES","KEY MACHINES","KEY MACHINES","KEY MACHINES","KEY MACHINES","MODULATED TEXTURES","MODULATED TEXTURES","MODULATED TEXTURES","MODULATED TEXTURES","MODULATED TEXTURES","MODULATED TEXTURES","PATCHBAY SYNTHS","PATCHBAY SYNTHS","PATCHBAY SYNTHS","PATCHBAY SYNTHS","PATCHBAY SYNTHS","PATCHBAY SYNTHS","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","VECTOR MEMORY","VECTOR MEMORY","VECTOR MEMORY","VECTOR MEMORY","VECTOR MEMORY","VECTOR MEMORY","SPECTRAL MEMORY","SPECTRAL MEMORY","SPECTRAL MEMORY","SPECTRAL MEMORY","SPECTRAL MEMORY","SPECTRAL MEMORY","RESONANT TONES","RESONANT TONES","RESONANT TONES","RESONANT TONES","RESONANT TONES","RESONANT TONES","BROADCAST KEYS","BROADCAST KEYS","BROADCAST KEYS","BROADCAST KEYS","BROADCAST KEYS","BROADCAST KEYS","SUBTRACTIVE MONO","SUBTRACTIVE MONO","SUBTRACTIVE MONO","SUBTRACTIVE MONO","SUBTRACTIVE MONO","SUBTRACTIVE MONO","SUBTRACTIVE MONO","SUBTRACTIVE MONO","POLY VECTOR","POLY VECTOR","POLY VECTOR","POLY VECTOR","POLY VECTOR","POLY VECTOR","POLY VECTOR","POLY VECTOR","FM","FM","FM","FM","FM","FM","FM","FM","FORMANT","FORMANT","FORMANT","FORMANT","FORMANT","FORMANT","FORMANT","FORMANT","SPECTRAL TEXTURE","SPECTRAL TEXTURE","SPECTRAL TEXTURE","SPECTRAL TEXTURE","SPECTRAL TEXTURE","SPECTRAL TEXTURE","SPECTRAL TEXTURE","SPECTRAL TEXTURE","ADDITIVE ORGAN","ADDITIVE ORGAN","ADDITIVE ORGAN","ADDITIVE ORGAN","ADDITIVE ORGAN","ADDITIVE ORGAN","ADDITIVE ORGAN","ADDITIVE ORGAN","MODULAR DRIFT","MODULAR DRIFT","MODULAR DRIFT","MODULAR DRIFT","MODULAR DRIFT","MODULAR DRIFT","MODULAR DRIFT","MODULAR DRIFT","PLUCK SYNTH","PLUCK SYNTH","PLUCK SYNTH","PLUCK SYNTH","PLUCK SYNTH","PLUCK SYNTH","PLUCK SYNTH","PLUCK SYNTH","MODULATED ENSEMBLE","MODULATED ENSEMBLE","MODULATED ENSEMBLE","MODULATED ENSEMBLE","MODULATED ENSEMBLE","MODULATED ENSEMBLE","MODULATED ENSEMBLE","MODULATED ENSEMBLE","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","EARLY DIGITAL","RADIO","RADIO","RADIO","RADIO","RADIO","RADIO","RADIO","RADIO","CINEMATIC HYBRID","CINEMATIC HYBRID","CINEMATIC HYBRID","CINEMATIC HYBRID","CINEMATIC HYBRID","CINEMATIC HYBRID","CINEMATIC HYBRID","CINEMATIC HYBRID","PIPE ORGAN","PIPE ORGAN","PIPE ORGAN","PIPE ORGAN","PIPE ORGAN","PIPE ORGAN","PIPE ORGAN","PIPE ORGAN","ORCHESTRAL STRINGS","ORCHESTRAL STRINGS","ORCHESTRAL STRINGS","ORCHESTRAL STRINGS","ORCHESTRAL STRINGS","ORCHESTRAL STRINGS","ORCHESTRAL STRINGS","ORCHESTRAL STRINGS","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","MOOG LINEAGE","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","ARP","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Roland","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","Buchla","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTROMECHANICAL KEYS","ELECTRO-MALLET","ELECTRO-MALLET","ELECTRO-MALLET","ELECTRO-MALLET","ELECTRO-MALLET","ELECTRO-MALLET","ELECTRO-MALLET","ELECTRO-MALLET","SYNTH WINDS","SYNTH WINDS","SYNTH WINDS","SYNTH WINDS","SYNTH WINDS","SYNTH WINDS","SYNTH WINDS","SYNTH WINDS","PERCUSSION VOICES","PERCUSSION VOICES","PERCUSSION VOICES","PERCUSSION VOICES","PERCUSSION VOICES","PERCUSSION VOICES","PERCUSSION VOICES","PERCUSSION VOICES","PLUCKED & TAPE KEYS","PLUCKED & TAPE KEYS","PLUCKED & TAPE KEYS","PLUCKED & TAPE KEYS","PLUCKED & TAPE KEYS","PLUCKED & TAPE KEYS","PLUCKED & TAPE KEYS","PLUCKED & TAPE KEYS","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","KORG DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","YAMAHA DESIGN ARCHIVE","ANALOG POLY","ELECTROMECHANICAL KEYS","TRANSISTOR ORGAN","VECTOR SYNTH","RADIO SIGNAL","SEMI-MODULAR","RATIO FM","SPECTRAL ENSEMBLE","TAPE ENSEMBLE","FORMANT PIPE","MONO LADDER","ADDITIVE ORGAN"];
const FACTORY_KITS=[["Dry Room / Close"],["Dry Room / Driven"],["Industrial / Press"],["Industrial / Furnace"],["Alloy / Shards"],["Alloy / Cymbals"],["Heavy Circuit / Body"],["Heavy Circuit / Crush"],["Broken Radio / Static"],["Broken Radio / Burst"],["Cavern / Hollow"],["Cavern / Space"],["Digital Grit / Scatter"],["Digital Grit / Clip"],["Soft Machine / Brush"],["Soft Machine / Dust"],["Jungle Coil"],["Crystal Reef"],["Neon Rail"],["Dust Circuit"],["Lunar Glass"],["Circuit Bent"],["Deep Pressure"],["Alien Bloom"],["Steel Rain"],["Soft Alloy"],["Ember Drum"],["Signal Noise"],["Analog / Round"],["Analog / Punch"],["Analog / Dry"],["Machine / Tight"],["Machine / Hard"],["Machine / Dust"],["Electro / Zap"],["Electro / Wire"],["Electro / Glass"],["Hip Hop / Low"],["Hip Hop / Crate"],["Hip Hop / Knock"],["Industrial / Steel"],["Industrial / Forge"],["Industrial / Rattle"],["Acoustic-Style / Room"],["Acoustic-Style / Brush"],["Acoustic-Style / Wood"],["Orchestral-Style / Timpani"],["Orchestral-Style / Stage"],["Orchestral-Style / March"],["Hand Percussion-Style / Skin"],["Hand Percussion-Style / Clay"],["Hand Percussion-Style / Seed"],["Metal / Bell"],["Metal / Plate"],["Metal / Chain"],["Cinematic / Impact"],["Cinematic / Shadow"],["Cinematic / Pulse"],["Glitch / Fragment"],["Glitch / Bit"],["Glitch / Static"],["Organic / Reed"],["Organic / Stone"],["Organic / Water"],["Sub Laboratory / Close Hit"],["Sub Laboratory / Stereo Bloom"],["Sub Laboratory / Saturated Edge"],["Sub Laboratory / Long Decay"],["Acid Circuits / Close Hit"],["Acid Circuits / Stereo Bloom"],["Acid Circuits / Saturated Edge"],["Acid Circuits / Long Decay"],["Broken Electro / Close Hit"],["Broken Electro / Stereo Bloom"],["Broken Electro / Saturated Edge"],["Broken Electro / Long Decay"],["Phase Machines / Close Hit"],["Phase Machines / Stereo Bloom"],["Phase Machines / Saturated Edge"],["Phase Machines / Long Decay"],["Titanium Rooms / Close Hit"],["Titanium Rooms / Stereo Bloom"],["Titanium Rooms / Saturated Edge"],["Titanium Rooms / Long Decay"],["Ceramic Skin / Close Hit"],["Ceramic Skin / Stereo Bloom"],["Ceramic Skin / Saturated Edge"],["Ceramic Skin / Long Decay"],["Ferro Fluid / Close Hit"],["Ferro Fluid / Stereo Bloom"],["Ferro Fluid / Saturated Edge"],["Ferro Fluid / Long Decay"],["Dust Percussion / Close Hit"],["Dust Percussion / Stereo Bloom"],["Dust Percussion / Saturated Edge"],["Dust Percussion / Long Decay"],["Hollow Bells / Close Hit"],["Hollow Bells / Stereo Bloom"],["Hollow Bells / Saturated Edge"],["Hollow Bells / Long Decay"],["Pressure Drums / Close Hit"],["Pressure Drums / Stereo Bloom"],["Pressure Drums / Saturated Edge"],["Pressure Drums / Long Decay"],["Micro Clatter / Close Hit"],["Micro Clatter / Stereo Bloom"],["Micro Clatter / Saturated Edge"],["Micro Clatter / Long Decay"],["Ocean Shells / Close Hit"],["Ocean Shells / Stereo Bloom"],["Ocean Shells / Saturated Edge"],["Ocean Shells / Long Decay"],["Warm Cabinet / Close Hit"],["Warm Cabinet / Stereo Bloom"],["Warm Cabinet / Saturated Edge"],["Warm Cabinet / Long Decay"],["Patch Laboratory / Close Hit"],["Patch Laboratory / Stereo Bloom"],["Patch Laboratory / Saturated Edge"],["Patch Laboratory / Long Decay"],["Spectral Memory / Close Hit"],["Spectral Memory / Stereo Bloom"],["Spectral Memory / Saturated Edge"],["Spectral Memory / Long Decay"],["Operator Era / Close Hit"],["Operator Era / Stereo Bloom"],["Operator Era / Saturated Edge"],["Operator Era / Long Decay"],["Vector Archive / Close Hit"],["Vector Archive / Stereo Bloom"],["Vector Archive / Saturated Edge"],["Vector Archive / Long Decay"],["Resonant Objects / Close Hit"],["Resonant Objects / Stereo Bloom"],["Resonant Objects / Saturated Edge"],["Resonant Objects / Long Decay"],["EARLY DIGITAL RHYTHMS / Tight"],["EARLY DIGITAL RHYTHMS / Wide"],["EARLY DIGITAL RHYTHMS / Driven"],["EARLY DIGITAL RHYTHMS / Loose"],["LO-FI SYNTH RACK / Tight"],["LO-FI SYNTH RACK / Wide"],["LO-FI SYNTH RACK / Driven"],["LO-FI SYNTH RACK / Loose"],["HYBRID STAGE / Tight"],["HYBRID STAGE / Wide"],["HYBRID STAGE / Driven"],["HYBRID STAGE / Loose"],["MODAL OBJECTS / Tight"],["MODAL OBJECTS / Wide"],["MODAL OBJECTS / Driven"],["MODAL OBJECTS / Loose"],["CIRCUIT BENT / Tight"],["CIRCUIT BENT / Wide"],["CIRCUIT BENT / Driven"],["CIRCUIT BENT / Loose"],["ROOM OF METAL / Tight"],["ROOM OF METAL / Wide"],["ROOM OF METAL / Driven"],["ROOM OF METAL / Loose"],["Drop Tests / Dice & Desk"],["Drop Tests / Metal & Glass"],["Water Entries / Tanks & Pools"],["Debris / Impact Cascade"]];
let patchIndex=0,focusKnob=0,knobUntil=0;
const trackModes=[0,0,1,1];
let track=0, trackMode=0, trackMute=0, trackGain=1, menuOpen=false, menuIndex=0;
Object.assign(values,{vfx_mode:0,vfx_amount:.65,vfx_rate:.35,vfx_scale:.5,vfx_feedback:.55,vfx_react:0,vfx_mix:1,vfx_phase:.5});
Object.assign(values,{table_mix:0,table_x:.35,table_y:.5,orbit_depth:0,orbit_rate:.3,orbit_shape:0,orbit_sync:0});
Object.assign(values,{semitone_mode:0,osc2_semitones:0,osc2_shape:0,osc2_interval:.25,osc2_mix:0,osc2_width:.5,filter_env:0,filter_decay:.35,velocity:1,spread:1});
Object.assign(values,{master_filter_cut:.95,master_filter_res:.1,master_filter_mode:0,master_filter_mix:0,master_echo:0,master_time:.38,master_feedback:.35,master_tone:.6,master_width:.75,master_sync:0,master_drive:.1,master_to_space:.15,master_space:0,master_type:0,master_decay:.38,master_low:.5,master_treble:.5,master_predelay:.04,master_diffusion:.8,master_spread:.75});
const HW_MOD_SOURCES=['OFF','LFO 1','LFO 2','LFO 3','LFO 4','ENV 1','ENV 2','LOW BAND','MID BAND','HIGH BAND','SIDE 1','SIDE 2','SIDE 3','SIDE 4','SYN LFO 1','SYN LFO 2','AMP ENV','FILTER ENV','VIDEO LFO 1','VIDEO LFO 2','VIDEO ENV 1','VIDEO ENV 2'];
const HW_MOD_TARGETS=['ECHO RETURN','ECHO TIME','ECHO FB','ECHO TONE','CROSSFEED','ECHO SYNC','SATURATION','ECHO > SPACE','SPACE RETURN','SPACE TYPE','SPACE DECAY','BASS DECAY','TREBLE','PREDELAY','DIFFUSION','SPACE WIDTH','FILTER CUT','FILTER RES','FILTER MODE','FILTER MIX'];
const hwRoutes=Array.from({length:16},()=>[-1,0,0,0]);
const hwSources=Array.from({length:6},()=>[.25,0,1,.02,.25,.5,.3]);
let hwRoute=0,hwLfo=0,hwEnv=0;
function hwMasterEdit(knob,delta){
 const sign=Math.sign(delta),step=delta/(shiftHeld?1024:127);
 if(page===35){
  if(knob===0)hwRoute=Math.max(0,Math.min(15,hwRoute+sign));
  else {const r=hwRoutes[hwRoute];
   if(knob===1)r[0]=Math.max(-1,Math.min(20,r[0]+sign));
   if(knob===2)r[1]=Math.max(0,Math.min(19,r[1]+sign));
   if(knob===3)r[2]=Math.max(-1,Math.min(1,r[2]+step));
   if(knob===4)r[3]=clamp01(r[3]+step);
   if(knob<=4)setValue('master_route_'+hwRoute,r.join(','));
  }
 }else{
  const env=page===37,i=env?4+hwEnv:hwLfo,r=hwSources[i];
  if(knob===0){if(env)hwEnv=(hwEnv+sign+2)%2;else hwLfo=(hwLfo+sign+4)%4;}
  else{
   const k=env?[0,1,3,4,5,6][knob]:[0,0,1,2][knob];
   if(k===undefined)return;
   if(k===1){const n=env?8:3;r[k]=Math.max(0,Math.min(n,Math.round(r[k]*n)+sign))/n;}
   else if(k===2)r[k]=sign>0?1:0;
   else r[k]=clamp01(r[k]+step);
   setValue('master_src_'+i,r.join(','));
  }
 }
 dirty=true;knobUntil=frame+100;
}
let page=0, shiftHeld=false, shiftOverview=false, selectedStep=0, recordLocks=false, hostResampling=false, hostRecordPath='', selectedDrum=0, lockHeldStep=-1, lockEdited=false;
const trackSteps=[0,0,0,0],trackDrums=[0,0,0,0];
for(let i=1;i<=2;i++)Object.assign(values,{['lfo'+i+'_rate']:i===1?.35:.2,['lfo'+i+'_depth']:0,['lfo'+i+'_target']:0,['lfo'+i+'_shape']:0,['lfo'+i+'_sync']:0,['lfo'+i+'_value']:0});
Object.assign(values,{sub:.08,drive:.12,fm_depth:0,fm_ratio:.34,pulse_width:.5,noise:0,drum_snap:.6,drum_noise:.55,fx_delay:.38,fx_feedback:.28,fx_space:.18,fx_mix:.12,fx_crush:0,synth_send:.7,drum_send:.35});
const stepOn=Array(16).fill(false), stepNotes=Array.from({length:16},()=>[]), drumPattern=Array(16).fill(0);
const voiceSettings=Array.from({length:88},(_,i)=>[(i%4)*4,.5,.42,.55,.75,.5,.5,.5]);
values.pad_pitches='24242424242424242424242424242424';values.fold_data='4d800080';
let drumBank=0,padData='0000000000000000';
const MACHINE_NAMES=['Sine kick','FM kick','Drive kick','Metal kick','Noise snare','FM snare','Clap','Metal snare','Noise hat','Ring hat','FM cymbal','Shaker','Tom','Wood','Bell','Noise tom'];
const DRUM_ENGINE_NAMES=globalThis.aftertimeDrumBrowser?.engines||['CIRCUIT','MODAL','WAVETABLE','NOISE BURST','FM MEMBRANE','RING METAL','GRAIN CLOUD','PULSE TRAIN','IMPACT / NOISE','PHYSICAL MODEL','MACHINE RACK','IMPACT LAB'];
function drumModelName(model,pad=selectedDrum){
  if(Number(values.drum_engine)===11)return globalThis.aftertimeDrumBrowser?.foleyObjects?.[model]||'IMPACT EVENT';
  if(Number(values.drum_engine)!==9)return MACHINE_NAMES[model]||'DRUM VOICE';
  const variants=String(values.pad_variants||'');
  const variant=Number(variants[pad]||0);
  return ['MEMBRANE','STRETCHED SKIN','PLATE','STRUCK BAR'][(model+variant)%4];
}
const PAD_LABELS=['Model','Pitch','Tail','Color','Level','Sweep','Noise','Pan'];
let drumOffset=0;
function setDrumOffset(n){drumOffset=Math.max(0,Math.min(80,Math.floor(n/16)*16));drumBank=Math.floor(drumOffset/16);dirty=true;ledDirty=true;ledIndex=0;}
function chooseDrum(i){const prior=selectedDrum;selectedDrum=Math.max(0,Math.min(87,i));if(selectedDrum<drumOffset||selectedDrum>=drumOffset+16)setDrumOffset(Math.floor(selectedDrum/16)*16);if(prior!==selectedDrum){setValue('drum_focus',selectedDrum);padData='0000000000000000';dirty=true;ledDirty=true;}}
// Keep the current drum editing section when changing voices. Playing from
// another page opens the voice controls, unless a step is being edited.
function focusPlayedDrum(i){
  chooseDrum(i);
  // Keep pad-specific editors open while changing voices. Kit-level pages
  // (engine amp and bus) are not pad editors, so a played pad returns to its
  // sound page instead of leaving the user editing a parameter that belongs
  // to the whole kit.
  const drumPages=[6,39,52,FOLD_PAGE,32,19,SAMPLER_PAGE];
  if(!shiftHeld&&!menuOpen&&!copyHeld&&!deleteHeld&&!muteHeld&&heldStep<0&&lockHeldStep<0
     &&pressedSteps.size===0&&!drumPages.includes(page))selectPage(6);
}
function togglePadStep(step){setValue('history_begin',1);selectedStep=step;const on=padData[step]==='1';padData=padData.slice(0,step)+(on?'0':'1')+padData.slice(step+1);setValue('padstep_'+step+'_'+selectedDrum,on?0:1);}
function editPad(field,value){
  voiceSettings[selectedDrum][field]=value;
  const v=field===0?value/15:value;
  setValue('padfield_'+selectedDrum+'_'+field,v);
  if(lockHeldStep>=0){lockEdited=true;setValue('padlock_'+lockHeldStep+'_'+selectedDrum+'_'+field,v);}
  else if(recordLocks){setValue(values.seq_running?'padrecord_'+selectedDrum+'_'+field:'padlock_'+selectedStep+'_'+selectedDrum+'_'+field,v);}
}

const pressedSteps=new Set(),heldDrumPads=new Map();
let copyHeld=false,deleteHeld=false,deleteUsed=false,muteHeld=false,copySource=-1;
const slotMutes=[0,0,0,0],slotGains=[1,1,1,1];
const slotMeters=[0,0,0,0],slotPeaks=[0,0,0,0];let precisionRows=[];
function meterHeight(v){return v>0?Math.max(0,Math.min(1,(20*Math.log10(v)+60)/60)):0;}
let trigStep=0,trigRows=[],trigExtras=[],trigEdited=0,quantStrength=1;
const trigNames=['RATCHET','CHANCE','OFFSET','COND','GATE','VELOCITY'];
const condNames=['ALWAYS','1:2','2:2','1:4','2:4','3:4','4:4'];
// The existing gate byte stores 1–100% directly, then 110–1600% in 10% increments.
function decodeGate(n){return n>100?100+(n-100)*10:n||100;}
function encodeGate(n){return n>100?100+Math.round((Math.min(1600,n)-100)/10):Math.max(1,Math.round(n));}
function trigValues(step=trigStep){
 const i=(trackMode?16:0)+step;
 const read=s=>[0,2,4].map(k=>parseInt(s.slice(i*6+k,i*6+k+2),16));
 const a=read(trigRows),b=read(trigExtras);
 return [(a[0]||0)+1,Number.isFinite(a[1])?100-a[1]:100,a[2]||0,b[0]||0,decodeGate(b[1]),b[2]||100];
}
function trigChange(knob,d,increment=null){
 if(knob>5)return;
 const a=trigValues(),lo=[1,0,0,0,1,1],hi=[8,100,99,6,1600,100];
 const amount=knob===4?(shiftHeld&&a[4]<100?1:10):(increment??(shiftHeld?1:knob===0||knob===3?1:2));
 a[knob]=Math.max(lo[knob],Math.min(hi[knob],a[knob]+Math.sign(d)*amount));
 const i=(trackMode?16:0)+trigStep;
 const hex=n=>n.toString(16).padStart(2,'0'),put=(s,v)=>s.slice(0,i*6)+v.map(hex).join('')+s.slice(i*6+6);
 trigRows=put(trigRows.padEnd(192,'0'),[a[0]-1,100-a[1],a[2]]);
 trigExtras=put(trigExtras.padEnd(192,'0'),[a[3],encodeGate(a[4]),a[5]]);
 trigEdited=Date.now();setValue('trig_'+(trackMode?1:0)+'_'+trigStep,a.join(','));
}
let heldTrack=-1,trackAdjusted=false,menuDepth=0,menuSection=0;
let loopHeld=false,loopTurned=false,loopOrigin=0,loopReturnPage=0;
function loopLengthKey(){return trackMode?'drum_length':'seq_length';}
function changeLoopLength(delta){
 const key=loopLengthKey(),length=Math.max(1,Math.min(16,Number(values[key]||16)+Math.sign(delta)));
 setValue(key,length);notice('LOOP '+length+'/16 STEPS');
}
function changeHeldTrigLength(delta){
 const step=heldStep>=0?heldStep:lockHeldStep;
 if(step<0)return false;
 if(!heldStepEdited&&!lockEdited)setValue('history_begin',1);
 const oldStep=trigStep;trigStep=step;
 // Use the same stored gate as the Step Expression page.
 trigChange(4,delta,shiftHeld?1:10);
 const a=trigValues(step);
 trigStep=oldStep;
 if(heldStep>=0)heldStepEdited=true;
 if(lockHeldStep>=0)lockEdited=true;
 notice('STEP '+(step+1)+' LENGTH '+(a[4]/100).toFixed(2)+' STEPS');return true;
}
const uiSettings={startup:true,stepLights:true,padLights:true,hints:true};
Object.assign(values,{drum_wave1:255,drum_wave2:255,drum_scan:255,drum_fx_0:.65,drum_fx_1:.55,drum_fx_2:.25,drum_fx_3:.35,drum_fx_4:.65});
let automationScope=0,automationConfirm=false,morphX=.5,morphY=.5,morphSlot=0,morphAction=0;
let morphShiftUntil=0,morphMask=0,morphShiftTrack=-1;
let morphMix=Array(8).fill(0),lastTrackClick=-1,lastTrackTime=0,browserFromTrack=false;
const previewPads=new Map();
let keyField=0,keyEditing=false;
let bootUntil=0,exitPending=0,exitFailed=false,shiftUsed=false,globalReturn=0;
let clickOn=false,clickLevel=.5, soundGroup=0,soundIndex=0,insertSlot=0;
function requestExit(save=true){
  if(exitPending)return;
  if(typeof host_return_to_menu!=='function'){notice('EXIT UNAVAILABLE / USE HOST');return;}
  if(!save){host_return_to_menu();return;}
  if(values.project_active){values.project_error=0;setValue('project_save',1);exitPending=Date.now();dirty=true;}
  else host_return_to_menu();
}
function finishExit(){
  if(!exitPending)return;
  const elapsed=Date.now()-exitPending;
  if(values.project_error||elapsed>5000){exitPending=0;exitFailed=true;notice('SAVE FAILED / EXIT?');return;}
  if(elapsed>900&&Number(values.project_job||0)===0){exitPending=0;host_return_to_menu();}
}
const BOOT_LOGO_ROWS=["68b00000000000000000000000", "efd838000000000000003e07c0", "1efdc3c000000000000003e07c4", "e79c3c003000000000003e0786", "71e00007800000000003e0f87", "71e00003800000000003d0f4f", "3ec3ffff38ee0ee1ee0cc1983c0f5f", "3df3c71e3fef9e73cf98e38c3c9f4e", "78e3c71e3cef1c73cf38778e3cde40", "78e3c71e3c0f1c73cf38770f3c7e40", "78e3c71e3c0f1c73cf78770f3c7c40", "78e3c71e3c0f0e73cf78770f3c3c60", "78e3c71e3c0f06c3cf38770f3c3860", "78e3c71e3c0f0023cf38738e3c3860", "78e3c71e3c0f1ff3cf1ce38c7c1870", "79f3cf9e3c1f7ff3cf0c80d87e10f8", "7ff000000000000000", "700000000000000000", "703000000000000000", "303000000000000000", "187800000000000000", "f000000000000000"];
function drawStartup(){
  clear_screen();
  const t=Math.max(0,Math.min(1,1-(bootUntil-Date.now())/2400));
  const phase=Math.floor(t*36);
  // A damaged carrier settles into a thermal scan of the maker's mark.
  if(t<.78){
    const strength=1-t/.78;
    for(let i=0;i<Math.round(125*strength);i++){
      const x=(i*47+phase*29+i*i*3)%128;
      const y=(i*23+phase*11+i*i)%64;
      set_pixel(x,y,1);
    }
    const scan=Math.floor(t*76)-6;
    if(scan>=0&&scan<64)for(let x=0;x<128;x++)if((x+phase)%5!==0)set_pixel(x,scan,1);
  }
  if(t>.08&&t<.86){
    // Soft carrier interference and drifting smoke.
    for(let i=0;i<12;i++){
      const life=(t*1.8+i*.137)%1;
      const x=Math.round(64+Math.sin(i*2.4)*(12+life*47));
      const y=Math.round(34+Math.cos(i*2.4)*life*20-life*life*18);
      for(let j=0;j<3;j++){
        const xx=x+((i*7+j*3+phase)%7)-3,yy=y+((j*5+i)%5)-2;
        if(xx>=0&&xx<128&&yy>=0&&yy<64)set_pixel(xx,yy,1);
      }
    }
  }
  if(t>.18){
    const reveal=Math.min(1,(t-.18)/.20);
    for(let y=0;y<22;y++){
      // Hex rows keep the display asset small and avoid image decoding on Move.
      const row=BOOT_LOGO_ROWS[y];
      for(let x=0;x<120;x++){
        const digit=row.length-1-Math.floor(x/4);
        const lit=digit>=0&&(parseInt(row[digit],16)&(1<<(x%4)));
        const turbulence=t<.38?((x*13+y*19+phase*7)%37):37;
        const dx=t<.38?Math.round((1-t)*Math.sin(y*1.7+phase)*3):0;
        if(lit&&x<120*reveal&&turbulence>Math.round((1-t)*12)){
          const drift=Math.max(0,(t-.76)/.24);
          const angle=drift*2.8,rx=x-60,ry=y-11;
          const px=Math.round(64+rx*Math.cos(angle)-ry*Math.sin(angle)*2+dx+drift*24);
          const py=Math.round(32+rx*Math.sin(angle)*.22+ry*Math.cos(angle)-drift*24);
          if(px>=0&&px<128&&py>=0&&py<64&&((x*17+y*23+phase)%101)/101>drift*.92)
            set_pixel(px,py,1);
        }
      }
    }
  }
  if(t<.88){
    print(2,2,'AFTERTIME ORACLE',1);
    print(2,12,'from Moongriffin',1);
  }
  if(t>.76){
    const rise=(t-.76)/.24;
    for(let i=0;i<100;i++){
      const life=(i*.137+rise*1.3)%1;
      const x=Math.round(64+Math.sin(i*2.4+life*5)*(5+life*35)+rise*14);
      const y=Math.round(39-life*38);
      if(x>=0&&x<128&&y>=0&&y<64&&((i*13+phase)%100)>rise*80)
        set_pixel(x,y,1);
    }
  }
  if(t>.70){
    const melt=(t-.70)/.30;
    // Char the logo into drifting embers, molten drips and a psychedelic plume.
    for(let i=0;i<42;i++){
      const life=(i*.173+melt*1.45)%1;
      const sway=Math.sin(i*2.17+melt*15+life*5);
      const x=Math.round(64+sway*(5+life*48)+melt*6);
      const y=Math.round(43-life*38+Math.sin(i+melt*22)*2);
      if(x>=0&&x<128&&y>=0&&y<64&&((i*19+phase*3)%47)<Math.round(39-melt*7)){
        set_pixel(x,y,1);
        if(i%4===0&&y>3)set_pixel(x+1,y-1,1);
      }
    }
    for(let i=0;i<11;i++){
      const x=20+i*8+Math.round(Math.sin(i*1.8+melt*11)*3);
      const length=Math.round(melt*(4+(i*7)%17));
      for(let j=0;j<length;j++){
        const y=18+j;
        if(x>=0&&x<128&&y<54&&((j+i+phase)%4)!==0)set_pixel(x+Math.round(Math.sin(j*.55+i)*2),y,1);
      }
    }
    for(let i=0;i<18;i++){
      const life=(i*.211+melt*1.7)%1;
      const x=Math.round(64+Math.sin(i*2.6+life*4+melt*8)*(8+life*36));
      const y=Math.round(39-life*34);
      for(let j=0;j<3;j++){
        const px=x+j-1,py=y+((i+j+phase)%3)-1;
        if(px>=0&&px<128&&py>=0&&py<64&&((i*11+j*7+phase)%9)>2)set_pixel(px,py,1);
      }
    }
  }
  print(2,54,'BUILD '+BUILD_VERSION,1);
}
const SECTION_NAMES=['TRACKS','MIXER','PATCHES','SOUND','SEQUENCER','VISUALS','EFFECTS','SYSTEM'];
function sections(){return [
  [],[24,53,54,55],[12],trackMode?[18,6,39,FOLD_PAGE,52,20,38,19,32,SAMPLER_PAGE,8,7,33,45,46]:[25,26,27,28,23,16,45,46],
  [0,1,13,TRIG_PAGE,WORKFLOW_PAGE,CLEAR_TRACK_PAGE],[4,49,50,11,51,SPECTRUM_PAGE,48],[40,41,42,43,34,35,36,37,33,38,7,14,15,47],[21,22,29,30,31,GROOVE_PAGE,ARP_PAGE,44]
];}
function openSection(){
  const lists=sections(),list=lists[menuSection];
  if(menuSection===0){openTrack(menuIndex);menuOpen=false;return;}
  if(list&&list.length){selectPage(list[menuIndex]??list[0]);menuOpen=false;}
}
function mixerAdjust(slot,delta){
  if(slot<0||slot>3||!delta)return;
  slotGains[slot]=clamp01(slotGains[slot]+delta/127);
  setValue('track_gain_'+slot,slotGains[slot]);dirty=true;
  notice('TRACK '+(slot+1)+' LEVEL '+Math.round(slotGains[slot]*100)+'%');
}
let lastNote=60;
// Shared note maps. Rows are numbered from the bottom of the Move pad grid.
const KEY_MODES=['MOVE CHROMATIC','PIANO','IN-KEY','LINEAR CHR','DRUM','OCTAVE','ZIGZAG','SCALE 4THS','CHROMA 5TH','SCALE 3RDS','SCALE OCT','CHROMA 5+'];
const KEY_ROOTS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const KEY_SCALES=globalThis.aftertimeScales;
function rawMappedKey(index,mode,octave,root,scale){
 const row=Math.floor(index/8),col=index%8,base=(mode===0?57:48)+root+12*octave;
 if(mode===0)return base+col+row*5;
 if(mode===1){const n=(row%2?[1,3,null,6,8,10,null,null]:[0,2,4,5,7,9,11,12])[col];return n===null?-1:base+Math.floor(row/2)*12+n;}
 if(mode===2||mode===7){const notes=KEY_SCALES[scale]?.[1]||KEY_SCALES[0][1],degree=col+row*(mode===7?3:8);return base+Math.floor(degree/notes.length)*12+notes[degree%notes.length];}
 if(mode===3)return base+col+row*8;
 if(mode===5)return base+col+row*12;
 if(mode===6)return base+(row%2?7-col:col)+row*8;
 if(mode===8)return base+col+row*7;
 if(mode===9||mode===10){const notes=KEY_SCALES[scale]?.[1]||KEY_SCALES[0][1];
   const degree=col+row*(mode===9?2:notes.length);
   return base+Math.floor(degree/notes.length)*12+notes[degree%notes.length];}
 if(mode===11)return base+(row%2?7-col:col)+row*7;
 return -1;
}
function mappedKey(index,mode,octave,root,scale){const n=rawMappedKey(index,mode,octave,root,scale);return n>=0&&n<=127?n:-1;}
const KEY_LAYOUTS=KEY_MODES;
function padNote(index){return mappedKey(index,padLayout,octaveOffset,keyRoot,keyScale);}
function drumPadIndex(index){const col=index%8,row=Math.floor(index/8),i=drumOffset+col*4+row;return col<4&&i<88?i:-1;}
function drumRoleColor(voice){
  const model=Math.max(0,Math.min(15,Math.round(Number(voiceSettings[voice]?.[0]||0))));
  const variant=Number(values.pad_variants?.[voice]||0);
  // Keep the machine families legible at a glance, then use nearby hues for
  // circuit variants. Warm = kicks, red = snares/claps, blue = hats/cymbals,
  // green = percussion, cool grey = glitch. The selected pad is overpainted
  // white by paintLedBatch(), so these colors remain role cues, not selection.
  const shade=(model%4+(Number.isFinite(variant)?variant:0))%4;
  const palette=model===15
    ?[SteelGrey,GreyBlue,BlueViolet,MauveGrey]
    :[
      [LightAmber,LightOrange,Sand,BrightOrange],
      [BrightRed,PaleSalmon,Rose,DeepRed],
      [Blue,AzureBlue,SkyBlue,LightBlue],
      [MintGreen,PaleGreen,TealGreen,PaleSeaGreen]
    ][Math.floor(model/4)];
  return palette?.[shade]??GreyBlue;
}
function drumPitchAt(index){return Math.max(-36,Math.min(36,drumPitchOctave*12+Math.floor(index/8)*4+index%8-4));}
function focusedPitch(step){const n=parseInt((values.pad_pitches||'').slice(step*2,step*2+2),16);return (Number.isFinite(n)?n:36)-36;}
let padLayout=0, octaveOffset=0, keyRoot=0, keyScale=0, pendingNotes=[], heldPadNotes=new Map(), heldStep=-1, heldStepEdited=false;
const NOTE_NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
function noteName(note){return `${NOTE_NAMES[note%12]}${Math.floor(note/12)-2}`;}
let frame = 0;
let dirty = true;
let ledIndex = 0;
let ledDirty = true;
let stepUiIndex=0,stepRgbIndex=0;
const stepRgbColors=Array(16).fill(Black);

function clamp01(value) { return Math.max(0, Math.min(1, value)); }

function setValue(key, value) {
  values[key] = value;
  if(key==="waveform")values.waveform_id=Number(value);
  dirty = true;
  ledDirty = true;
  if (typeof shadow_set_param === 'function') shadow_set_param(0, `overtake_dsp:${key}`, String(value));
}

const KNOB_LABELS={
 master_filter_cut:'FILTER CUTOFF',master_filter_res:'RESONANCE',master_filter_mode:'FILTER MODE',master_filter_mix:'FILTER MIX',
 master_echo:'ECHO RETURN',master_time:'ECHO TIME',master_feedback:'ECHO FEEDBACK',master_tone:'ECHO TONE',master_width:'CROSSFEED',master_sync:'TEMPO SYNC',master_drive:'SATURATION',master_to_space:'ECHO TO SPACE',master_space:'SPACE RETURN',master_type:'SPACE TYPE',master_decay:'SPACE DECAY',master_low:'BASS DECAY',master_treble:'TREBLE',master_predelay:'PREDELAY',master_diffusion:'DIFFUSION',master_spread:'SPACE WIDTH',
 table_mix:'TABLE MIX',table_x:'TABLE X',table_y:'TABLE Y',orbit_depth:'ORBIT DEPTH',orbit_rate:'ORBIT RATE',orbit_shape:'ORBIT PATH',orbit_sync:'ORBIT CLOCK',
 waveform:'OSC 1 SHAPE',level:'OUTPUT LEVEL',attack:'AMP ATTACK',decay:'AMP DECAY',sustain:'AMP SUSTAIN',release:'AMP RELEASE',
 cutoff:'FILTER CUTOFF',resonance:'FILTER RESONANCE',vibrato:'VIBRATO',fifth:'FIFTH LEVEL',sub:'SUB LEVEL',drive:'DRIVE',
 fm_depth:'FM DEPTH',fm_ratio:'FM RATIO',pulse_width:'PULSE WIDTH',noise:'NOISE',osc2_shape:'OSC 2 SHAPE',
 osc2_interval:'OSC 2 INTERVAL',osc2_mix:'OSC 2 MIX',osc2_width:'OSC 2 WIDTH',semitone_mode:'PITCH MODE',osc2_semitones:'OSC 2 SEMITONES',filter_env:'FILTER ENV',
 filter_decay:'FILTER DECAY',velocity:'VELOCITY',spread:'STEREO SPREAD',intensity:'INTENSITY',warp:'WARP',blend:'BLEND',
 trail:'TRAIL',motion:'MOTION',echo:'ECHO',hue:'HUE',brightness:'BRIGHTNESS',
 fx_delay:'DELAY TIME',fx_feedback:'DELAY FEEDBACK',fx_space:'ROOM SIZE',fx_mix:'FX RETURN',fx_crush:'CRUSH',
 synth_send:'SYNTH SEND',drum_send:'DRUM SEND',vfx_mode:'MASTER FX MODE',vfx_amount:'FX AMOUNT',
 vfx_rate:'FX RATE',vfx_scale:'FX SCALE',vfx_feedback:'FX FEEDBACK',vfx_react:'AUDIO REACT',vfx_mix:'FX MIX',vfx_phase:'FX PHASE'
};
function showKnob(n){focusKnob=n;knobUntil=frame+100;dirty=true;}
function formatKnob(key,v){
 if(key==='waveform'||key==='osc2_shape')return ['SINE','TRIANGLE','SAW','PULSE'][Math.round(key==='waveform'?Number(v):Number(v)*3)]||'SINE';
 if(key==='osc2_interval')return ['UNISON','FIFTH','OCTAVE','OCT + FIFTH','2 OCTAVES'][Math.round(Number(v)*4)];
 if(key==='semitone_mode')return Number(v)?'SEMITONE':'FIFTH / OCT';
 if(key==='osc2_semitones')return `${Math.round(Number(v))} ST`;
 if(key==='orbit_shape')return ['CIRCLE','FIGURE 8','DIAGONAL','LISSAJOUS'][Math.round(Number(v)*3)];
 if(key==='orbit_sync')return Number(v)?'TEMPO':'FREE';
 if(key==='master_filter_mode')return ['LOW PASS','HIGH PASS','BAND PASS','NOTCH'][Math.round(Number(v)*3)];
 if(key==='master_type')return ['ROOM','HALL','PLATE','SPRING'][Math.round(Number(v)*3)];
 if(key==='master_sync')return Number(v)>.5?'SYNC':'FREE';
 if(key==='vfx_mode')return GLOBAL_FX_NAMES[Math.round(Number(v)*GLOBAL_FX_MAX)];
 return Math.round(Number(v)*100)+'%';
}
let liveRaw='',liveDisplay={locks:{},padLocks:{},drumLocks:{},meters:[],running:false};
function pollLiveDisplay(){
 if(typeof shadow_get_param!=='function')return;
 try{const raw=shadow_get_param(0,'overtake_dsp:live_ui');
 if(typeof raw==='string'&&raw!==liveRaw){
   liveRaw=raw;liveDisplay=globalThis.aftertimeLiveLocks.decode(raw);
   if(liveDisplay.meters.length===8)for(let i=0;i<4;i++){
     slotMeters[i]=liveDisplay.meters[i];slotPeaks[i]=liveDisplay.meters[i+4];}
   if(page===24||liveDisplay.running||page!==24)dirty=true;
 }}catch(_){}
}
function displayedValue(key){
 if(liveDisplay.running&&Object.prototype.hasOwnProperty.call(liveDisplay.locks,key)){
   const v=liveDisplay.locks[key];return key==='waveform'?Math.round(v*3):v;
 }
 return key==='waveform'?Number(values.waveform_id||0):Number(values[key]||0);
}
function displayedPad(field){
 const key=['model','pitch','tail','color','level','sweep','noise','pan'][field];
 if(liveDisplay.running&&Object.prototype.hasOwnProperty.call(liveDisplay.padLocks,key)){
   const v=liveDisplay.padLocks[key];return field===0?Math.round(v*15):v;
 }
 return voiceSettings[selectedDrum][field];
}
const SHORT_KNOBS={waveform:'WAV',pulse_width:'PWS',sub:'SUB',noise:'NSE',
 osc2_shape:'W2',osc2_interval:'INT',osc2_mix:'MIX',osc2_width:'WID',
 cutoff:'CUT',resonance:'RES',filter_env:'ENV',filter_decay:'DEC',drive:'DRV',
 fifth:'5TH',fm_depth:'FMD',fm_ratio:'FMR',level:'LVL',attack:'ATK',
 decay:'DEC',sustain:'SUS',release:'REL',velocity:'VEL',spread:'SPR',vibrato:'VIB',
 intensity:'INT',warp:'WRP',blend:'BLD',trail:'TRL',motion:'MOV',echo:'ECH',
 hue:'HUE',brightness:'BRT',vfx_mode:'FX',vfx_amount:'AMT',vfx_rate:'RTE',
 vfx_scale:'SCL',vfx_feedback:'FDB',vfx_react:'RCT',vfx_mix:'MIX',vfx_phase:'PHS',
 drum_level:'LVL',drum_tune:'TUN',drum_body:'BDY',drum_air:'AIR',drum_decay:'DEC',drum_snap:'SNP',drum_noise:'NSE',drum_send:'SND',
 pad_low:'PLO',pad_high:'PHI',pad_sat:'SAT',pad_comp:'CMP',bus_low:'BLO',bus_high:'BHI',bus_sat:'DRV',bus_comp:'BCM',
 wave_a:'WVA',wave_b:'WVB',wave_scan:'SCN',fold_drive:'FDR',fold_symmetry:'SYM',fold_mix:'FLD',fold_velocity:'VEL',drum_color:'COL',orbit_sync:'CLK'};
function knobScreen(keys,overrides=null){
 if(!keys?.length)return;
 if(frame<knobUntil&&keys[focusKnob]){
   const key=keys[focusKnob],raw=overrides?overrides[focusKnob]:displayedValue(key);
   fill_rect(0,0,128,11,0);
   print(2,2,((focusKnob+1)+' '+(KNOB_LABELS[key]||key.toUpperCase().replace(/_/g,' '))+' '+formatKnob(key,raw)).slice(0,21),1);
 }
 // The encoder grid follows physical order from left to right, top to bottom.
 for(let i=0;i<Math.min(8,keys.length);i++){
   const key=keys[i],x=2+(i%4)*31,y=12+Math.floor(i/4)*26;
   const raw=Number(overrides?overrides[i]:displayedValue(key))||0;
   const discrete=key==='waveform'?raw/3:raw;
   const name=SHORT_KNOBS[key]||key.replace(/^(master_|spectral_|lfo[12]_)/,'').replace(/_/g,'').toUpperCase().slice(0,3);
   const active=i===focusKnob&&frame<knobUntil;
   if(active)fill_rect(x-1,y-1,29,10,1);
   print(x,y,(i+1)+name,active?0:1);
   const value=Math.round(clamp01(discrete)*100);
   print(x,y+9,String(value),1);
   for(let dx=0;dx<26;dx++){
     set_pixel(x+dx,y+20,1);
     if(dx<Math.round(value*.26))for(let dy=0;dy<3;dy++)set_pixel(x+dx,y+16+dy,1);
   }
 }
}
function browseSelectedSound(){}
function highlightPatch(index){
  patchIndex=(index+patchList().length)%patchList().length;
  previewPads.clear();setValue('preview_stop',1);setValue('browser_cursor',patchIndex);
  dirty=true;ledDirty=true;
}
function browseSound(d,group=false){
  if(group){const count=globalThis.aftertimeDrumBrowser.names.length;soundGroup=(soundGroup+Math.sign(d)+count)%count;soundIndex=0;}
  else soundIndex=(soundIndex+Math.sign(d)+8)%8;
  browseSelectedSound();dirty=true;
}
function applySound(){
  setValue('browse_begin',1);undoAvailable=true;
  setValue('apply_sound',globalThis.aftertimeDrumBrowser.encode(selectedDrum,soundGroup,soundIndex));
  const q=globalThis.aftertimeDrumBrowser.sounds[soundGroup][soundIndex];
  voiceSettings[selectedDrum].splice(0,4,q.model,q.pitch,q.tail,q.color);
  selectPage(6);
}
function patchList(){return trackMode?FACTORY_KITS:FACTORY_VOICES;}
// Browsing only highlights a name. Click the wheel to load.
function auditionPatch(){}
function patchGroups(){return [...new Set(patchList().map((_,i)=>patchGroup(i)))];}
function patchGroup(index){if(!trackMode)return FACTORY_VOICE_GROUPS[index]||'Signals';const n=patchList()[index][0];return n.includes(' / ')?n.split(' / ')[0]:'Kits';}
function nextPatchGroup(d){const groups=patchGroups(),at=groups.indexOf(patchGroup(patchIndex)),target=groups[(at+Math.sign(d)+groups.length)%groups.length];patchIndex=patchList().findIndex((_,i)=>patchGroup(i)===target);auditionPatch();}

function loadPatch(index){

 const list=patchList();index=(index+list.length)%list.length;patchIndex=index;
 setValue('browse_begin',1);setValue(trackMode?'kit_preset':'synth_preset',index);undoAvailable=true;
 selectPage(0);
 dirty=true;knobUntil=frame+100;
}
function editValue(key,value,drum=false){
  setValue(key,value);
  if(recordLocks&&['intensity','warp','blend','trail','motion','echo','hue','brightness','vfx_mode','vfx_amount','vfx_rate','vfx_scale','vfx_feedback','vfx_react','vfx_mix','vfx_phase'].includes(key)){
    if(values.seq_running)setValue('video_record_'+key,value);
    return;
  }
  const held=lockHeldStep>=0?lockHeldStep:heldStep;
  const step=held>=0?held:selectedStep;
  if(held<0&&!recordLocks)return;
  if(heldStep>=0)heldStepEdited=true;
  if(lockHeldStep>=0)lockEdited=true;
  const val=key.startsWith('voice_model_')?Number(value)/3:value;
  if(held<0&&values.seq_running){
    setValue(key.startsWith('master_')?'masterrecord_'+key:'record_'+key,val);return;
  }
  if(drum&&key!=='drum_send')setValue('drumlock_'+step+'_'+key,val);
  else if(LOCKABLE_PARAMS.includes(key)||key.startsWith('lfo'))setValue('lock_'+step+'_'+key,val);
  else if(key.startsWith('master_'))setValue('masterlock_'+step+'_'+key,val);
}
function openTrack(index){
 if(index!==track)selectTrack(index);
 selectPage(trackMode?6:25);
}
function selectTrack(index){
  index=(index+4)%4;
  if(index!==track&&recordLocks){recordLocks=false;setValue('record_armed',0);}
  for(const note of heldPadNotes.values())setValue('play_release',note);
  heldPadNotes.clear();pendingNotes=[];heldStep=-1;lockHeldStep=-1;
  trackSteps[track]=selectedStep;trackDrums[track]=selectedDrum;
  track=index;trackMode=trackModes[index];selectedStep=trackSteps[index];selectedDrum=trackDrums[index];if(trackMode)setDrumOffset(Math.floor(selectedDrum/16)*16);trackMute=0;trackGain=1;setValue('track_select',index);
  stepNotes.forEach(n=>n.length=0);stepOn.fill(false);drumPattern.fill(0);
  dirty=true;ledDirty=true;ledIndex=0;
}
function applyKeyMode(mode){
 const next=(mode+KEY_MODES.length)%KEY_MODES.length;
 for(const note of heldPadNotes.values())setValue('play_release',note);
 heldPadNotes.clear();pendingNotes=[];
 padLayout=next;
 if(Boolean(next===4)!==Boolean(trackMode)){trackMode=next===4?1:0;trackModes[track]=trackMode;setValue('track_mode',trackMode);}
 setValue('key_layout',next);
 dirty=true;ledDirty=true;ledIndex=0;
}
function setKeyOctave(n){octaveOffset=Math.max(-2,Math.min(2,n));setValue('key_octave',octaveOffset);}
function selectPage(index){const previous=page;page=(index+PAGE_NAMES.length)%PAGE_NAMES.length;
  if(previous===32&&page!==32){soundCategoryPicking=false;setValue('preview_stop',1);}
  if(previous!==page&&(previous===47||previous===48)){releasePerf();perfBank=0;}
  if(previous===12&&page!==12&&browserFromTrack){browserFromTrack=false;setValue('browser_close',1);}
  if(page!==12&&previewPads.size){setValue('preview_stop',1);previewPads.clear();}
  if(page===21)keyScaleBank=Math.floor(keyScale/16);
  if((page===45||page===46)&&typeof shadow_get_param==='function'){
    try{const v=String(shadow_get_param(0,'overtake_dsp:morph_status')||'').split(',').map(Number);
      if(v.length===3&&v.every(Number.isFinite)){morphMask=v[0];morphX=v[1];morphY=v[2];}}catch(_){}
  }
  if(page===46&&typeof shadow_get_param==='function'){
    try{const a=String(shadow_get_param(0,'overtake_dsp:morph_weights')||'').split(',').map(Number);
      if(a.length===9&&a.every(Number.isFinite))morphMix=a.slice(1);}catch(_){}
  }
  if(page===32){const b=globalThis.aftertimeDrumBrowser;const model=voiceSettings[selectedDrum][0];soundGroup=b.category(model,Number(values.pad_variants?.[selectedDrum]||0),Number(values.drum_engine)||0);soundIndex=b.nearest(soundGroup,model);}

  if(page===12){const id=Number(values[trackMode?'kit_preset':'synth_preset']);patchIndex=id>=0?id:0;}focusKnob=0;knobUntil=0;dirty=true;ledDirty=true;stepLedsDirty=true;ledIndex=0;}
function storeNotes(index,notes){setValue('history_begin',1);stepNotes[index]=notes.slice(0,8);for(let slot=0;slot<8;slot++)setValue(`seq_notes_${index}_${slot}`,stepNotes[index][slot]??0);setValue(`seq_count_${index}`,stepNotes[index].length);stepOn[index]=stepNotes[index].length>0;setValue(`seq_on_${index}`,stepOn[index]?1:0);dirty=true;}
function toggleStep(index){selectedStep=index;const chord=[...new Set(heldPadNotes.values())];if(chord.length){storeNotes(index,chord);}else if(pendingNotes.length){storeNotes(index,pendingNotes);pendingNotes=[];}else if(stepNotes[index].length){storeNotes(index,[]);}else storeNotes(index,[lastNote]);dirty=true;}
function editHeldStep(note){const notes=stepNotes[heldStep]||[];const next=notes.includes(note)?notes.filter(n=>n!==note):[...notes,note].slice(0,8);storeNotes(heldStep,next);heldStepEdited=true;}
function toggleDrumStep(index){setValue('history_begin',1);selectedStep=index;drumPattern[index]^=1<<selectedDrum;setValue(`drum_pattern_${index}`,drumPattern[index]);dirty=true;}
function drawScope(){clear_screen();print(2,2,'AFTERTIME / SCOPE',1);const trace=String(values.waveform||'');for(let voice=0;voice<Math.min(4,Number(values.scope_voices)||0);voice++){const base=voice*32;if(trace.length<base+32)continue;let previous=0;for(let i=0;i<16;i++){const sample=(parseInt(trace.slice(base+i*2,base+i*2+2),16)-128)/127;const y=32-Math.round(sample*(18-voice*2));const x=2+i*7;if(i){const py=32-Math.round(previous*(18-voice*2));for(let s=0;s<=7;s++){const iy=Math.round(py+(y-py)*s/7);set_pixel(x-7+s,iy,1);}}previous=sample;}}print(2,54,`${values.scope_voices||0} VOICES / LIVE`,1);}

function publishPulse(pad) {
  values.pulse_rev += 1;
  values.pulse_pad = pad;
  setValue('pulse_pad', pad);
  setValue('pulse_rev', values.pulse_rev);
}

function menuPages(){
  const groups=sections();
  if([47,48].includes(page))return [page];
  if([4,49,50,11,51,SPECTRUM_PAGE,5].includes(page))return [4,49,50,11,SPECTRUM_PAGE,51,48,5];
  if([24,53,54,55].includes(page))return groups[1];
  if([1,13,TRIG_PAGE].includes(page))return [1,TRIG_PAGE,13,0];
  if([21,22,29,30,31,WORKFLOW_PAGE,GROOVE_PAGE,ARP_PAGE,CLEAR_TRACK_PAGE,44].includes(page))return [...new Set(groups[7])];
  if(page===12)return [12,32];
  if(groups[3].includes(page))return groups[3];
  if(groups[6].includes(page))return [...new Set(groups[6])];
  return trackMode?[0,18,6,39,FOLD_PAGE,52,20,38,19,32,SAMPLER_PAGE,8,7,33]:[0,...globalThis.aftertimeSynthPages.map(section=>section.id)];
}
function adjacentPage(direction){
  if(perfKind()>=0){perfBankMove(direction);return;}
  const pages=menuPages(),i=pages.indexOf(page);
  selectPage(pages[(Math.max(0,i)+Math.sign(direction)+pages.length)%pages.length]);
}
function openNavigation(context=false){
  menuOpen=true;menuDepth=0;menuIndex=0;
  const groups=sections();
  let section=groups.findIndex((g,i)=>i>0&&g.includes(page));
  if(page===0)section=3;
  if(section<0)section=4;
  menuSection=section;
  if(context&&section>0){menuDepth=1;menuIndex=Math.max(0,groups[section].indexOf(page));}
  else menuIndex=section;
  dirty=true;stepLedsDirty=true;
}

let oracleBus=0;
function oracleRows(key,fallback){
  const rows=String(values[key]||'').split('|').map(r=>r.split(',').map(Number));
  return rows.length===fallback.length&&rows.every((r,i)=>r.length===fallback[i].length&&r.every(Number.isFinite))?rows:fallback.map(r=>r.slice());
}
function oracleEdit(page,knob,d){
  const step=Math.sign(d),v=d/(shiftHeld?1024:127);
  if(page===40||page===41){
    if(knob===0){oracleBus=(oracleBus+step+2)%2;dirty=true;return;}
    if(page===40){
      const rows=oracleRows('oracle_returns',[[0,.65,.5,.55,.45,.5,.65,.7,.7],[2,.55,.35,.48,.35,.5,.4,.8,.8]]);
      const index=knob;
      rows[oracleBus][index]=index===0?(rows[oracleBus][0]+step+4)%4:clamp01(rows[oracleBus][index]+v);
      values.oracle_returns=rows.map(r=>r.join(',')).join('|');shadow_set_param(0,'overtake_dsp:oracle_return_'+oracleBus,rows[oracleBus].join(','));
    }else{
      if(knob>5)return;
      const color=oracleRows('oracle_colors',[[.35,.25,.35],[.35,.25,.35]]);
      if(knob<=2){const rows=oracleRows('oracle_returns',[[0,.65,.5,.55,.45,.5,.65,.7,.7],[2,.55,.35,.48,.35,.5,.4,.8,.8]]);
        rows[oracleBus][knob===1?7:8]=clamp01(rows[oracleBus][knob===1?7:8]+v);
        values.oracle_returns=rows.map(r=>r.join(',')).join('|');shadow_set_param(0,'overtake_dsp:oracle_return_'+oracleBus,rows[oracleBus].join(','));
      }else{color[oracleBus][knob-3]=clamp01(color[oracleBus][knob-3]+v);
        values.oracle_colors=color.map(r=>r.join(',')).join('|');shadow_set_param(0,'overtake_dsp:oracle_color_'+oracleBus,color[oracleBus].join(','));}
    }
  }else if(page===42){
    const a=String(values.oracle_sends||'0,0,0,0,0,0,0,0').split(',').map(Number);if(a.length!==8)return;
    a[knob]=clamp01(a[knob]+v);values.oracle_sends=a.join(',');
    shadow_set_param(0,'overtake_dsp:oracle_send_'+Math.floor(knob/2)+'_'+knob%2,String(a[knob]));
  }else if(page===43&&knob<3){
    const a=String(values.oracle_grey||'0,.5,.55').split(',').map(Number);
    a[knob]=clamp01(a[knob]+v);values.oracle_grey=a.join(',');shadow_set_param(0,'overtake_dsp:oracle_grey',a.join(','));
  }
  dirty=true;
}
function draw() {
  if(bootUntil>Date.now()){drawStartup();return;}
  if(Date.now()<noticeUntil){clear_screen();print(2,8,'AFTERTIME / SEQUENCE',1);print(2,30,noticeText,1);return;}
  const qualities = ['OPEN', 'FIFTH', 'MINOR', 'MAJOR', 'CLUSTER'];
  clear_screen();
  if(page===45&&(!shiftHeld||!shiftOverview)){
    print(2,2,'INSTRUMENT MORPH',1);
    print(2,18,'X '+Math.round(morphX*100)+' Y '+Math.round(morphY*100),1);
    print(2,34,'K1 X K2 Y K3 SLOT',1);
    print(2,50,['CLICK: CAPTURE','CLICK: RECALL','CLICK: FACTORY'][morphAction]+' '+(morphSlot+1),1);return;
  }
  if(page===46&&(!shiftHeld||!shiftOverview)){
    print(2,2,'MORPH / 8 SNAPSHOTS',1);
    for(let i=0;i<8;i++){
      const x=3+(i%4)*31,y=20+Math.floor(i/4)*23;
      print(x,y,(i+1)+':'+Math.round(morphMix[i]*100),1);
      for(let dx=0;dx<25;dx++)if(dx<Math.round(morphMix[i]*25))set_pixel(x+dx,y+12,1);
    }return;
  }
  if(page===44&&(!shiftHeld||!shiftOverview)){
    print(2,2,'CLEAR AUTOMATION',1);
    print(2,19,['SYNTH / TRACK','DRUMS / TRACK','STARGATE / ALL','ALL TRACK LOCKS'][automationScope],1);
    print(2,36,automationConfirm?'CLICK TO CONFIRM':'WHEEL SELECT SCOPE',1);
    print(2,52,'BACK TO CANCEL',1);return;
  }
  if(shiftHeld&&shiftOverview&&Date.now()<morphShiftUntil){
    print(2,2,'SHIFT / MORPH',1);print(2,20,'X '+Math.round(morphX*100)+' Y '+Math.round(morphY*100),1);
    print(2,38,'K1 X / K2 Y',1);print(2,52,'RELEASE SHIFT TO EXIT',1);return;
  }
  if(shiftHeld&&shiftOverview){
    // Six short, bright lines fit the Move OLED without clipping. The
    // host-rendered 128x64 font is fixed, so labels stay compact and direct.
    print(2,1,'SHIFT / QUICK ACCESS',1);
    print(2,11,'1 SET 2 SETUP 3 FLOW',1);
    print(2,21,'5 BPM 6 METRO 7 SWING',1);
    print(2,31,'8 PITCH 9 KEY 10 VEL',1);
    print(2,41,'11 ARP 12 HOLD 13 NEW',1);
    print(2,51,'15 LOOP 16 QUANTIZE',1);return;
  }
  if(menuOpen){
    const list=sections()[menuSection];
    const items=menuDepth===0?SECTION_NAMES:menuSection===0?['TRACK 1','TRACK 2','TRACK 3','TRACK 4']:list.map(i=>PAGE_NAMES[i]);
    print(2,2,menuDepth===0?'MENU / SECTIONS':SECTION_NAMES[menuSection]+' / PAGES',1);
    print(2,19,'> '+(items[menuIndex]||''),1);
    print(2,35,'NEXT '+(items[(menuIndex+1)%items.length]||''),1);
    print(2,52,menuDepth===0?'JOG / CLICK OPEN':'CLICK OPEN / BACK',1);dirty=false;return;
  }
  print(2, 2, (trackMode&&[6,39,52,FOLD_PAGE].includes(page)
    ? `T${track+1} PAD ${selectedDrum+1} / ${PAGE_NAMES[page]}`
    : `T${track+1} ${trackMode?'DRUM':'SYNTH'} / ${PAGE_NAMES[page]}`)+(recordLocks?' REC':''), 1);
  if(page===TRIG_PAGE){
    const a=trigValues();print(2,16,'STEP '+String(trigStep+1).padStart(2,'0')+' / SELECT STEP',1);
    const labels=['RAT','CHN','OFF','CND','GAT','VEL'];
    for(let i=0;i<6;i++){
      const x=2+(i%3)*42,y=31+Math.floor(i/3)*16;
      print(x,y,labels[i]+' '+(i===4?(a[i]/100).toFixed(1)+'x':a[i]),1);
    }
    return;
  } else if(page===WORKFLOW_PAGE){
    print(2,18,'K1 ARM '+(recordLocks?'ON':'OFF')+' K3 VEL '+(fullVelocity?'127':'PAD'),1);
    print(2,34,'K2 Q '+Math.round(quantStrength*100)+'% K4 '+['OFF','1/4','1/8','1/16','1/32','1/64'][Number(values.quant_grid??3)],1);
    print(2,50,'STEP 1 FREE / GRID',1);
  } else if(page===GROOVE_PAGE){
    print(2,18,'SWING '+Math.round(Number(values.groove||0)*100)+'%',1);
    print(2,34,'WHEEL / ADJUST',1);print(2,50,'CLICK / RETURN',1);
  } else if(page===ARP_PAGE){
    print(2,18,'MODE '+['OFF','UP','DOWN','RANDOM'][Number(values.arp_mode)||0],1);
    print(2,34,'RATE '+['1/4','1/8','1/16','1/32','1/64'][Number(values.arp_rate) || 0],1);
    print(2,50,'K3 HOLD '+(Number(values.hold)?'ON':'OFF')+' / STEP 12',1);
  } else if(page===CLEAR_TRACK_PAGE){
    print(2,18,'CLEAR SELECTED TRACK?',1);print(2,34,'JOG CLICK / CONFIRM',1);print(2,50,'BACK / CANCEL',1);
  } else if(page===SPECTRUM_PAGE){
    print(2,18,SPECTRUM_NAMES[Math.round(Number(values.spectrum_mode)||0)]||'OFF',1);
    print(2,34,'STEPS 1-9 / DISPLAY',1);
    print(2,50,'K1 MODE / K2-8 FIELD',1);
  }
  else if(page>=40&&page<=43){
    const labels=page===40?['RETURN','ALGORITHM','LEVEL','CLOCK','FEEDBACK','GRAIN','PITCH','SCATTER']:page===41?['RETURN','TONE','WIDTH','MOONIVIBE','GEMATRIA','VIBE RATE','','']:page===42?['T1 A','T1 B','T2 A','T2 B','T3 A','T3 B','T4 A','T4 B']:['AMOUNT','TIME','FEEDBACK','','','','',''];
    print(2,18,page===40||page===41?'RETURN '+(oracleBus+1):page===42?'POST FADER SENDS':'MASTER TRANSITION',1);
    print(2,34,(focusKnob+1)+' '+labels[focusKnob],1);
    print(2,50,page===40?'K1 SELECT / K2 TYPE':page===41?'K1 SELECT / K2-6 COLOR':page===42?'K1-8 SEND LEVELS':'K1 FADE / K2 TIME / K3 FB',1);
  }
  else if(page===SAMPLER_PAGE){
    const names=String(values.sample_catalog||'').split('|'),slot=Number(String(values.sample_map||'').split('|')[selectedDrum]);
    print(2,18,'PAD '+(selectedDrum+1)+' / '+(slot>=0?(names[slot]||'SAMPLE').slice(0,15):'SYNTH'),1);
    print(2,34,names[sampleCursor]?('K1 '+names[sampleCursor]).slice(0,21):'NO LOADED SAMPLES',1);
    print(2,50,Number(values.sample_status)===3?'1 STOP RESAMPLE':'1 REC 2 FX 3 SYNTH',1);
  }
  else if(page===32){
    const b=globalThis.aftertimeDrumBrowser;
    print(2,18,b.names[soundGroup]+' / '+(soundIndex+1),1);
    print(2,34,b.sounds[soundGroup][soundIndex].name,1);
    print(2,50,soundCategoryPicking?'JOG / CATEGORY':'PAD AUD / CLICK LOAD',1);
  }
  else if(page===38){
    if(frame<knobUntil){
      const names=['LOW EQ','HIGH EQ','SATURATION','COMPRESSION','OUTPUT'];
      print(2,18,names[focusKnob]||'DRUM BUS',1);
      print(2,34,Math.round(Number(values['drum_fx_'+focusKnob]||0)*100)+'%',1);
      print(2,50,'DRUM BUS',1);
    }else{
    print(2,18,'DRUM BUS / K1-5',1);
    print(2,34,'LOW HIGH DRIVE COMP OUT',1);
    if(uiSettings.hints)print(2,50,'K1-5 / TURN TO EDIT',1);
    }
  }
  else if(page===FOLD_PAGE){
    const names=['DRIVE','SYMMETRY','MIX','VELOCITY'];
    print(2,18,'PAD '+(selectedDrum+1)+' / WAVE FOLD',1);
    if(frame<knobUntil&&focusKnob<4)print(2,34,names[focusKnob]+' '+Math.round(parseInt(values.fold_data.slice(focusKnob*2,focusKnob*2+2),16)*100/255)+'%',1);
    else print(2,34,'K1 DRIVE K2 SYM',1);
    if(uiSettings.hints)print(2,50,'K3 MIX K4 VELOCITY',1);
  }
  else if(page===35){
    const r=hwRoutes[hwRoute];print(2,18,'ROUTE '+(hwRoute+1)+'/16 / K1',1);
    print(2,32,('K2 '+HW_MOD_SOURCES[r[0]+1]).slice(0,23),1);
    print(2,46,('K3 '+HW_MOD_TARGETS[r[1]]).slice(0,23),1);
    print(2,57,'K4 '+Math.round(r[2]*100)+' K5 '+Math.round(r[3]*100),1);
  }
  else if(page===36||page===37){
    const env=page===37,r=hwSources[env?4+hwEnv:hwLfo];
    print(2,18,env?'ENV '+(hwEnv+1)+' / K1':'LFO '+(hwLfo+1)+' / K1',1);
    print(2,34,env?'K2 GATE '+Math.round(r[1]*8):'K2 RATE '+Math.round(r[0]*100)+'%',1);
    print(2,50,env?'K3-6 ADSR':'K3 SHAPE / K4 SYNC',1);
  }
  else if(page===33){print(2,18,'FX '+(insertSlot+1)+' / K1 SLOT',1);print(2,34,'K2 TYPE / K3 MIX',1);print(2,50,'K4-7 FX CONTROLS',1);}
  else if(page===31){
    print(2,18,'TEMPO '+Number(values.tempo||120).toFixed(1)+' / '+(clickOn?'METRO ON':'METRO OFF'),1);
    print(2,34,'K1 BPM / K2 CLICK LEVEL',1);
    print(2,50,'SHIFT + WHEEL / FINE',1);
  }
  else if(page===29){
    print(2,18,'K1 STARTUP '+(uiSettings.startup?'ON':'OFF'),1);
    print(2,34,'K2 STEPS '+(uiSettings.stepLights?'ON':'OFF'),1);
    print(2,50,'K3 PADS '+(uiSettings.padLights?'ON':'OFF')+' K4 HINTS '+(uiSettings.hints?'ON':'OFF'),1);
  }
  else if(page===30){
    print(2,18,exitPending?'SAVING PROJECT...':exitFailed?'SAVE FAILED':'RETURN TO MOVE?',1);
    print(2,34,exitFailed?'STEP 2 / EXIT ANYWAY':'JOG CLICK / SAVE + EXIT',1);
    print(2,50,'BACK / CANCEL',1);
  }
  else if(page===22){
    print(2,18,String(values.project_name||'NEW PROJECT').slice(0,21),1);
    print(2,34,'1 NEW  2 LOAD LAST',1);
    print(2,50,values.project_error?'SAVE/LOAD ERROR':'3 SAVE / LAST AUTOLOAD',1);
  }
  else if(page===17){
    print(2,18,values.seq_running?'ALL TRACKS / RUN':'ALL TRACKS / STOP',1);
    print(2,34,trackModes.map((m,i)=>(i===track?'[':' ')+(i+1)+(m?'D':'S')+(i===track?']':' ')).join(''),1);
    print(2,50,'1-4 TRACK / PLAY ALL',1);
  }
  else if(page===0&&!trackMode){knobScreen(PARAM_BANKS[0]);}
  else if(page===0&&trackMode&&frame<knobUntil){
    print(2,18,'PAD '+(selectedDrum+1)+' / '+PAD_LABELS[focusKnob],1);
    print(2,34,focusKnob===0?drumModelName(displayedPad(0)):Math.round(displayedPad(focusKnob)*100)+'%',1);
    print(2,50,'K1-8 / PAD SOUND',1);
  }
  else if(page===0){
    print(2,18,'PLAY / '+(trackMode?'PAD '+(selectedDrum+1):noteName(lastNote))+(recordLocks?' / REC':''),1);
    print(2,34,trackMode?'16 DRUM / 16 PITCH':'PADS NOTES / STEPS EDIT',1);
    print(2,50,'JOG / MENU   ROW / TRACK',1);
  }
  else if(page===1&&trackMode){print(2,18,values.seq_running?'DRUM SEQ / RUN':'DRUM SEQ / STOP',1);print(2,34,`STEP ${selectedStep+1} / ${'PAD '+String(selectedDrum+1).padStart(2,'0')}`,1);print(2,50,drumPitches?'16 PITCHES / ON':(recordLocks?'NOTE + LOCK REC ON':'PAD VOICE / STEP ON'),1);}
  else if(page===1){print(2,18,values.seq_running?'SYNTH LANE / RUN':'SYNTH LANE / STOP',1);print(2,34,`STEP ${String(selectedStep+1).padStart(2,'0')} / ${(stepNotes[selectedStep].map(noteName).join('+')||'EMPTY')}`,1);print(2,50,recordLocks?'NOTE + LOCK REC ON':(pendingNotes.length?'NOTES READY / PRESS STEP':'PAD THEN STEP / HOLD STEP + PAD'),1);}
  else if(page===12){const list=patchList();print(2,18,String(patchIndex+1).padStart(2,'0')+'/'+list.length+' '+list[patchIndex][0],1);print(2,34,'PADS AUDITION / JOG',1);if(uiSettings.hints)print(2,50,'CLICK=LOAD  BACK=CANCEL',1);}
  else if(page===13){const len=Number(values[loopLengthKey()]||16);print(2,18,(trackMode?'DRUM':'SYNTH')+' / LOOP LENGTH',1);print(2,34,len===16?'1 BAR / 16 STEPS':len+' / 16 STEPS',1);print(2,50,'JOG / K1 / STEP = LEN',1);}
  else if(perfKind()>=0){
    const kind=perfKind(),held=[...perfHeld.values()].filter(x=>x.kind===kind),last=held[held.length-1];
    print(2,18,kind?'VIS FX / '+perfBanks.visualBanks[perfBank].toUpperCase():'MASTER FX / MIDI NOTES '+(21+perfBank*32)+'–'+Math.min(108,52+perfBank*32),1);
    print(2,34,last?perfBanks.displayName(kind,last.id,perfMacros[kind][last.id]):kind?'HOLD A PAD TO ENGAGE':'HOLD PAD / MIDI FX   SHIFT+PAD / GHOST '+(ghostClipSelected[kind]+1),1);
    const ghostMeta=String(values.ghost_meta||'0,16,0,0,0,16,0,0').split(',').map(Number),ghostBase=kind?4:0;
    print(2,50,last?(kind?perfBanks.visualLabels:last.id>=96?['DIVISION','WET','STAGES','FEEDBACK','CUTOFF','DRIVE / GATE','DELAY / BITS','OUTPUT']:perfBanks.audioLabels)[focusKnob]+' '+Math.round(perfMacros[kind][last.id][focusKnob]*100)+'%':kind?'JOG / BANK  K1-8 / SHAPE':'SHIFT+K1 CLIP '+(ghostClipSelected[kind]+1)+' / K2 LEN '+(ghostMeta[ghostBase+1]||16),1);
  }
  else if([49,50,51].includes(page)){knobScreen(PARAM_BANKS[page]);}
  else if(page===11){knobScreen(PARAM_BANKS[11]);}
  else if([2,3,4,7,8,10,14,15,16,23,30,34,25,26,27,28].includes(page)){knobScreen(PARAM_BANKS[page]);}
  else if(page===24){
    print(2,14,'TRACKS / MASTER',1);
    for(let i=0;i<5;i++){
      const x=3+i*25;
      const row=i<4?precisionRows[i]:null;
      const master=precisionRows.length===6?Math.max(precisionRows[4][0],precisionRows[5][0]): -9000;
      const peak=row?row[2]:(i===4?master:-9000);
      const level=row?row[0]:(i===4?master:-9000);
      const pos=db=>Math.round(Math.max(0,Math.min(1,(db+6000)/6600))*31);
      print(x,25,i===4?'M':String(i+1)+(slotMutes[i]?'m':''),1);
      for(let y=32;y<=63;y++){
        const lit=63-y<pos(level),hold=pos(peak)>0&&y===63-pos(peak);
        for(let dx=0;dx<14;dx++)if((lit&&dx>1&&dx<12&&((63-y)%3!==1))||hold)set_pixel(x+dx,y,1);
      }
    }
  }
  else if(page===9){print(2,18,`K1 ${trackMode?'DRUMS':'SYNTH'} / K2 LEVEL`,1);print(2,34,`K3 MUTE ${trackMute?'ON':'OFF'}`,1);print(2,50,trackMode?'K4 '+(globalThis.aftertimeDrumBrowser.engines[Number(values.drum_engine)]||'CIRCUIT'):'JOG / SOUND PAGES',1);}
  else if(page===6&&!trackMode){print(2,18,'DRUMS / SELECT TRACK',1);print(2,34,'JOG CLICK / TRACK',1);print(2,50,'KNOB 1 / TYPE DRUMS',1);}
  else if(page===21){
    const labels=['LAYOUT','OCTAVE','KEY','SCALE'], vals=[KEY_LAYOUTS[padLayout],String(octaveOffset),KEY_ROOTS[keyRoot],KEY_SCALES[keyScale]?.[0]||'MAJOR'];
    print(2,18,(keyEditing?'EDIT ':'> ')+labels[keyField]+' / '+vals[keyField],1);
    print(2,34,'K1 MODE K2 OCT K3 KEY',1);
    print(2,50,'SCALE BANK '+(keyScaleBank+1)+' / UP DOWN',1);
  }
  else if(page===19){print(2,18,'BANK '+(drumBank+1)+'/6 / K1',1);print(2,34,'PAD '+(selectedDrum+1)+' / K2',1);print(2,50,'K3 / GENERATE KIT',1);}
  else if(page===53){
    const m=String(values.mixer_data).split('|').map(x=>x.split(',').map(Number))[track]||[.5,0,0];
    print(2,18,'ROUTE / TRACK '+(track+1),1);
    print(2,34,'PAN '+Math.round((m[0]-.5)*200)+' / OUT '+['MASTER','RET A','RET B'][m[2]],1);
    print(2,50,'1-4 TRACK 5 M 6 SOLO',1);
  }
  else if(page===54){
    const l=String(values.loop_data).split('|').map(x=>x.split(',').map(Number))[track]||[0,0,0,0,0];
    print(2,18,'LOOPER / TRACK '+(track+1),1);
    print(2,34,['INSTR','AUDIO IN','LOOP'][l[0]]+' / '+(l[2]?'REC':l[3]?'PLAY':'STOP'),1);
    print(2,50,'5 REC 6 PLAY 7 CLEAR',1);
  }
  else if(page===55){print(2,18,'MASTER / DYNAMICS',1);print(2,34,'K1 COMP K2 THRESH',1);print(2,50,'K7 LIMIT K8 CEIL',1);}
  else if(page===52&&trackMode){
    const pad=String(values.pad_fx_values).split(',').map(Number);
    const bus=[0,1,2,3].map(i=>Number(values['drum_fx_'+i]||0));
    knobScreen(['pad_low','pad_high','pad_sat','pad_comp','bus_low','bus_high','bus_sat','bus_comp'],[...pad,...bus]);
  }
  else if(page===39&&trackMode){
    const fold=String(values.fold_data||'4d800080');
    const waves=[Number(values.drum_wave1),Number(values.drum_wave2),Number(values.drum_scan)];
    const waveValues=[waves[0]===255?0:waves[0]/31,waves[1]===255?0:waves[1]/31,waves[2]===255?0:waves[2]/7];
    const foldValues=[0,1,2,3].map(i=>(parseInt(fold.slice(i*2,i*2+2),16)||0)/255);
    knobScreen(['wave_a','wave_b','wave_scan','fold_drive','fold_symmetry','fold_mix','fold_velocity','drum_color'],[...waveValues,...foldValues,voiceSettings[selectedDrum][3]]);
  }
  else if(page===6&&trackMode){
    const keys=['model','pitch','tail','color','level','sweep','noise','pan'];
    const row=voiceSettings[selectedDrum],v=[row[0]/15,...row.slice(1,8)];
    knobScreen(keys,v);
  }
  else if(page===6){print(2,18,'DRUMS / SELECT TRACK',1);print(2,34,'PADS / PLAY',1);print(2,50,'JOG / TRACKS',1);}
  else if(page===9){
    print(2,18,'TRACK '+(track+1)+' / '+(trackMode?'DRUM':'SYNTH'),1);
    print(2,34,'K1 TYPE K2 LEVEL K3 MUTE',1);
    print(2,50,trackMode?'K4 ENGINE / '+DRUM_ENGINE_NAMES[Number(values.drum_engine)||0]:'HOLD TRACK + VOL / LEVEL',1);
  }
  else if(PARAM_BANKS[page]?.length){knobScreen(PARAM_BANKS[page]);}
  else if(page===5)drawScope();
  else {print(2,20,'JOG / NEXT PAGE',1);print(2,42,'MENU / SECTIONS',1);}
  dirty = false;
}

function paintLedBatch() {
  const ledCount = MoveSteps.length + MovePads.length;
  const end = Math.min(ledCount, ledIndex + 4);
  for (; ledIndex < end; ledIndex += 1) {
    if (ledIndex >= MoveSteps.length) {
      const index=ledIndex-MoveSteps.length,pad=MovePads[index];
      let color=Black;
      if(perfKind()>=0){
        const kind=perfKind();color=kind===0&&perfBank*32+index>=88?Black:perfHeld.has(pad)?White:perfGhostHeld.has(pad)?BrightRed:[Blue,MintGreen,LightAmber,GreyBlue][Math.floor(index/8)];
      }else if(page===21){
        const row=Math.floor(index/8),col=index%8;
        color=row===3&&col<8?(col===padLayout?White:LightAmber):row<2&&index<16?(keyScaleBank*16+index===keyScale?White:keyScaleBank*16+index<KEY_SCALES.length?GreyBlue:Black):row===2?(col===keyRoot?White:Blue):Black;
      }else if(trackMode){
        const voice=drumPadIndex(index);
        if(voice>=0)color=voice===selectedDrum?White:drumRoleColor(voice);
        else if(drumPitches&&index%8>=4)color=(drumPitchAt(index)%12===0)?Blue:LightGrey;
      }else{
        const note=padNote(index);
        if(note>=0&&note<=127){
          const held=heldPadNotes.has(pad),inStep=stepNotes[selectedStep].includes(note),staged=pendingNotes.includes(note);
          const relative=((note-keyRoot)%12+12)%12;
          const inScale=(KEY_SCALES[keyScale]?.[1]||KEY_SCALES[0][1]).includes(relative);
          color=held?White:staged||inStep?MintGreen:relative===0?Blue:padLayout===0?(inScale?LightGrey:Black):[1,3,6,8,10].includes(relative)?GreyBlue:LightGrey;
        }
      }
      setLED(pad,uiSettings.padLights?color:Black);
    }
  }
  if (ledIndex >= ledCount) { ledDirty = false; ledIndex = 0; }
}

let playhead=-1,stepLedsDirty=true,undoAvailable=false,redoAvailable=false,noticeText="",noticeUntil=0;
function notice(text){noticeText=text;noticeUntil=Date.now()+900;dirty=true;}
function toggleHostResampler(){
  if(typeof host_sampler_start!=='function'||typeof host_sampler_stop!=='function'){
    notice('SCHWUNG HOST SAMPLER UNAVAILABLE');return;
  }
  if(hostResampling){
    try{host_sampler_stop();}catch(_){notice('RESAMPLER STOP FAILED');return;}
    hostResampling=false;notice('MOVE MIX SAVED / AFTERTIME RECORDINGS');ledDirty=true;return;
  }
  const folder='/data/UserData/schwung/aftertime-oracle-recordings';
  if(typeof host_ensure_dir==='function')try{if(host_ensure_dir(folder)===false){notice('RECORDINGS FOLDER FAILED');return;}}catch(_){notice('RECORDINGS FOLDER FAILED');return;}
  hostRecordPath=folder+'/AFTERTIME_ORACLE_'+Date.now()+'.wav';
  try{
    const result=host_sampler_start(hostRecordPath);
    hostResampling=result!==false;
    if(typeof host_sampler_is_recording==='function')hostResampling=hostResampling||Boolean(host_sampler_is_recording());
  }catch(_){hostResampling=false;}
  if(hostResampling){notice('MOVE MIX REC / SHIFT+REC TO STOP');ledDirty=true;}
  else notice('RESAMPLER DID NOT START');
}
function paintStepLeds(){
 const running=Boolean(Number(values.seq_running));
 for(let i=0;i<16;i++){
  // Move has two LED channels per step: the RGB step lamp and a separate
  // white secondary-function legend lamp beneath it. Keep these independent.
  const available=shiftStepAvailable(i);
  let color=DarkGrey;
  if(shiftHeld)color=available?(i===5&&clickOn||i===7&&trackMode&&drumPitches||i===9&&fullVelocity||i===11&&Number(values.hold)?White:LightAmber):DarkGrey;
  else if(page===47||page===48)color=i===perfBank?White:DarkGrey;
  else if(page===22)color=i<3?LightAmber:DarkGrey;
  else if(page===17)color=i===track?LightAmber:DarkGrey;
  else if(page===12)color=DarkGrey;
  else if(page===TRIG_PAGE)color=i===trigStep?White:DarkGrey;
  else if(page===13)color=i<Number(values[trackMode?'drum_length':'seq_length']||16)?LightAmber:DarkGrey;
  else if(page===SPECTRUM_PAGE)color=i===Number(values.spectrum_mode)?LightAmber:DarkGrey;
  else if(page===11)color=i===Math.round(Number(values.vfx_mode||0)*15)?LightAmber:DarkGrey;
  else if(page===4)color=i===Number(values.scene)?LightAmber:DarkGrey;
  else if(page===0||page===1||page===6||page===25){
   const active=trackMode?padData[i]==='1':stepOn[i];
   color=active?BrightRed:Black;
  }else color=i===page?LightAmber:DarkGrey;
  if(!shiftHeld&&!menuOpen&&running&&(page===0||page===1||page===6||page===25)&&i===playhead)color=White;
  stepRgbColors[i]=shiftHeld||uiSettings.stepLights?color:Black;
 }
 // LED updates share the internal MIDI queue with the pads and transport.
 // Keep the output cursors moving across state refreshes: meter updates can
 // repaint frequently, and resetting here would starve the last legend LEDs.
 stepLedsDirty=false;
}
function paintStepOutputBatch(){
 if(frame%2)return;
 for(let n=0;n<2;n++){
  const i=stepUiIndex,available=shiftStepAvailable(i);
  const legend=shiftHeld&&available?WhiteLedBright:(!shiftHeld&&i===5&&clickOn?WhiteLedDim:WhiteLedOff);
  setButtonLED(MOVE_STEP_UI_CCS[i],legend);
  stepUiIndex=(stepUiIndex+1)%16;
 }
 for(let n=0;n<2;n++){
  setLED(MoveSteps[stepRgbIndex],stepRgbColors[stepRgbIndex]);
  stepRgbIndex=(stepRgbIndex+1)%16;
 }
}
function pollTransport(){
 if(typeof shadow_get_param!=='function')return;
 try{
  const raw=shadow_get_param(0,'overtake_dsp:rui_poll');
  if(typeof raw!=='string')return;
  const parts=raw.split(':').map(Number);
  if(parts.length<3||!Number.isFinite(parts[1])||!Number.isFinite(parts[2]))return;
  const running=parts[1],step=parts[2];undoAvailable=Boolean(parts[4]);redoAvailable=Boolean(parts[5]);
  if(Number(values.seq_running)!==running||playhead!==step){
   values.seq_running=running;values[trackMode?'drum_step':'seq_step']=step;
   playhead=step;stepLedsDirty=true;dirty=true;
  }
 }catch(_){}
}
function pullRemoteState() {
  if (typeof shadow_get_param !== 'function') return;
  try {
    const raw = shadow_get_param(0, 'overtake_dsp:state');
    if (!raw) return;
    const next = JSON.parse(raw);
    if(browserFromTrack&&page===12&&next.browser_open!==undefined&&!Number(next.browser_open)){
      browserFromTrack=false;selectPage(0);
    }
    if(typeof next.master_routes==='string')next.master_routes.split('|').forEach((x,i)=>{if(i<16)hwRoutes[i]=x.split(',').map(Number);});
    if(typeof next.master_sources==='string')next.master_sources.split('|').forEach((x,i)=>{if(i<6)hwSources[i]=x.split(',').map(Number);});
    let changed = false;
    for (const key of Object.keys(values)) {
      if (next[key] !== undefined && values[key] !== ((key.startsWith('oracle_')||key==='rack_meters'||key==='rack_types'||key==='rack_mutes'||key==='sample_catalog'||key==='sample_map'||key==='pad_variants'||key==='pad_pitches'||key==='mixer_data'||key==='loop_data'||key==='mastering_data'||key==='pad_fx_values'||key==='perf_visual'||key==='perf_grid'||key.startsWith('ghost_')||key==='fold_data'||key==='fold_bank'||key==='project_name'||key === 'waveform'||key==='seq_data'||key==='drum_data'||key==='drum_voices') ? String(next[key]) : Number(next[key]))) {
        values[key] = (key.startsWith('oracle_')||key==='rack_meters'||key==='rack_types'||key==='rack_mutes'||key==='sample_catalog'||key==='sample_map'||key==='pad_variants'||key==='pad_pitches'||key==='mixer_data'||key==='loop_data'||key==='mastering_data'||key==='pad_fx_values'||key==='perf_visual'||key==='perf_grid'||key.startsWith('ghost_')||key==='fold_data'||key==='fold_bank'||key==='project_name'||key === 'waveform'||key==='seq_data'||key==='drum_data'||key==='drum_voices') ? String(next[key]) : Number(next[key]);
        changed = true;
      }
    }
    if(typeof values.ghost_meta==='string'){const gm=values.ghost_meta.split(',').map(Number);if(gm.length===8&&gm.every(Number.isFinite)){ghostClipSelected[0]=Math.max(0,Math.min(7,gm[0]));ghostClipSelected[1]=Math.max(0,Math.min(7,gm[4]));}}
    if(values.seq_data.length>=272)for(let i=0;i<16;i++){const offset=i*17,count=parseInt(values.seq_data[offset],16)||0;stepNotes[i]=Array.from({length:count},(_,slot)=>parseInt(values.seq_data.slice(offset+1+slot*2,offset+3+slot*2),16)||0);stepOn[i]=count>0;}
    if(values.drum_data.length>=16)for(let i=0;i<16;i++)drumPattern[i]=parseInt(values.drum_data[i],16)||0;
    if(typeof next.pad_data==='string'&&Number(next.drum_focus)===selectedDrum){padData=next.pad_data;
      if(next.pad_editor?.length>=16)voiceSettings[selectedDrum]=Array.from({length:8},(_,j)=>j===0?Math.round(parseInt(next.pad_editor.slice(0,2),16)*15/255):parseInt(next.pad_editor.slice(j*2,j*2+2),16)/255);
    }
    if(!next.pad_editor&&values.drum_voices.length>=28)for(let i=0;i<4;i++){const off=i*7;voiceSettings[i]=[parseInt(values.drum_voices[off],16)||0,...[1,3,5].map(j=>(parseInt(values.drum_voices.slice(off+j,off+j+2),16)||0)/255)];}
    if(Date.now()-trigEdited>600){
      if(typeof next.trig_data==='string')trigRows=next.trig_data;
      if(typeof next.trig_extra==='string')trigExtras=next.trig_extra;
    }
    if(next.quant_strength!==undefined)quantStrength=Number(next.quant_strength);
    if(next.click_on!==undefined){clickOn=!!Number(next.click_on);fullVelocity=!!Number(next.full_velocity);}
    if(typeof next.rack_meters==='string'){
      const meters=next.rack_meters.split(',').map(Number);
      if(meters.length===8)for(let i=0;i<4;i++){
        slotMeters[i]=Math.max(0,meters[i])/1000;slotPeaks[i]=Math.max(0,meters[i+4])/1000;
      }
      if(page===24)dirty=true;
    }
    if(typeof next.rack_gains==='string'){
      const gains=next.rack_gains.split(',').map(Number);
      if(gains.length===4)for(let i=0;i<4;i++)if(Number.isFinite(gains[i]))slotGains[i]=clamp01(gains[i]);
    }
    if(typeof next.rack_types==='string'){
      for(let i=0;i<4;i++){
        trackModes[i]=next.rack_types[i]==='D'?1:0;slotMutes[i]=Number(next.rack_mutes?.[i])||0;
        if(typeof setButtonLED==='function')setButtonLED(MoveRow1-i,slotMutes[i]?DarkGrey:i===Number(next.track_select)?Blue:trackModes[i]?LightAmber:LightGrey);
      }
    }
    if(next.synth_preset!==undefined){values.synth_preset=Number(next.synth_preset);values.kit_preset=Number(next.kit_preset);}
    if(next.key_layout!==undefined){padLayout=Math.max(0,Math.min(11,Number(next.key_layout)));octaveOffset=Math.max(-2,Math.min(2,Number(next.key_octave)||0));keyRoot=Math.max(0,Math.min(11,Number(next.key_root)||0));keyScale=Math.max(0,Math.min(KEY_SCALES.length-1,Number(next.key_scale)||0));}
    if(next.drum_engine!==undefined)values.drum_engine=Number(next.drum_engine);
    if(next.hold!==undefined)values.hold=Number(next.hold);
    if(next.track_select!==undefined){track=Number(next.track_select);trackMode=Number(next.track_mode);trackModes[track]=trackMode;trackMute=Number(next.track_mute);slotMutes[track]=trackMute;trackGain=Number(next.track_gain);}
    if (changed) { dirty = true; ledDirty = true; stepLedsDirty=true; ledIndex = 0; }
  } catch (_) {}
}

globalThis.init = function () { bootUntil=uiSettings.startup?Date.now()+2400:0; frame = 0; dirty = true; ledDirty = true; ledIndex = 0; invalidateLedCache(); };
globalThis.onResume = function () { dirty = true; ledDirty = true; ledIndex = 0; invalidateLedCache(); };
function clearSelectedSequence(slot=track){
 setValue('track_clear',slot);undoAvailable=true;notice('TRACK '+(slot+1)+' CLEARED');
 if(slot===track){stepNotes.forEach(n=>n.length=0);stepOn.fill(false);drumPattern.fill(0);padData='0000000000000000';pendingNotes=[];heldStep=-1;}
 stepLedsDirty=true;dirty=true;ledDirty=true;
}
function paintControlButtons(){
  for(const cc of MoveWhiteLeds)setButtonLED(cc,LightGrey);
  setButtonLED(MovePlay,values.seq_running?DarkGreen:LightGrey);
  setButtonLED(MoveRec,recordLocks||hostResampling?BrightRed:LightGrey);
  setButtonLED(MoveDelete,deleteHeld?White:LightGrey);
  setButtonLED(MoveCopy,copyHeld?White:LightGrey);
  setButtonLED(MoveMute,muteHeld?White:LightGrey);
  setButtonLED(MoveShift,shiftHeld?White:LightGrey);
  setButtonLED(MoveMenu,menuOpen?White:LightGrey);
  setButtonLED(MoveLoop,page===13||loopHeld?White:LightGrey);
}
globalThis.tick = function () {
  frame += 1;
  if(frame%8===0&&typeof host_sampler_is_recording==='function')try{
    const active=Boolean(host_sampler_is_recording());
    if(active!==hostResampling){hostResampling=active;dirty=true;ledDirty=true;if(!active&&hostRecordPath)notice('MOVE MIX SAVED / AFTERTIME RECORDINGS');}
  }catch(_){}
  if(typeof shadow_get_shift_held==='function'){
    try{
      const held=Boolean(shadow_get_shift_held());
      if(held!==shiftHeld){shiftHeld=held;shiftOverview=held;morphShiftTrack=-1;stepLedsDirty=true;dirty=true;}
    }catch(_){}
  }
  if(bootUntil){dirty=true;if(Date.now()>=bootUntil)bootUntil=0;}
  if(exitPending){dirty=true;if(frame%8===0)pullRemoteState();finishExit();}
  if(frame%8===0)paintControlButtons();
  if (frame % 2 === 0) {pollTransport();pollLiveDisplay();
    if(page===24&&typeof shadow_get_param==='function')try{
      const rows=String(shadow_get_param(0,'overtake_dsp:meter_detail')||'').split('|').map(x=>x.split(',').map(Number));
      if(rows.length===6){precisionRows=rows;dirty=true;}
    }catch(_){}
  }
  if (frame % (page===24?5:15) === 0) pullRemoteState();
  if(Date.now()>=noticeUntil&&noticeUntil){noticeUntil=0;dirty=true;}
  if(stepLedsDirty||ledDirty)paintStepLeds();
  paintStepOutputBatch();
  if (ledDirty) paintLedBatch();
  if (dirty) draw();
};
globalThis.onMidiMessageInternal = function (data) {
  if (!data || data.length < 3) return;
  const status = data[0] & 0xf0;
  const id = data[1];
  const velocity = data[2];
  if((status===0x80||(status===0x90&&velocity===0))&&MovePads.includes(id))heldVoicePads.delete(id);
  // Volume touch belongs to Schwung's host escape chord. Never interpret it as exit.
  if(id===MoveMasterTouch&&(status===0x90||status===0x80||status===0xb0))return;
  // Capacitive encoder touch previews the current control without changing it.
  // The clickable jog wheel shares controller ID 3 with this compact
  // encoder-touch range. Let its button event reach the navigation handler.
  if(id>=0&&id<8&&!(status===0xb0&&id===MoveMainButton)&&(status===0x90||status===0x80||status===0xb0)){
    if(shiftHeld)shiftOverview=false;
    if((status===0x90||status===0xb0)&&velocity>63&&!menuOpen)showKnob(id);
    return;
  }
  if(id===79&&status===0xb0){
    if(heldTrack>=0&&!shiftHeld){
      const d=decodeDelta(velocity);
      if(d){mixerAdjust(heldTrack,d);trackAdjusted=true;notice('TRACK '+(heldTrack+1)+' LEVEL '+Math.round(slotGains[heldTrack]*100)+'%');}
    }
    return;
  } // Unmodified volume turns remain available to the host.
  if(id===MoveShift&&status===0xb0){
    if(velocity>0){if(!shiftHeld){shiftUsed=false;morphShiftTrack=-1;shiftOverview=true;}shiftHeld=true;stepLedsDirty=true;dirty=true;}
    else {shiftHeld=false;shiftOverview=false;morphShiftTrack=-1;stepLedsDirty=true;dirty=true;}
    dirty=true;return;
  }
  if(shiftHeld){shiftUsed=true;shiftOverview=false;}
  if(bootUntil&&id!==MoveShift){bootUntil=0;dirty=true;}
  if(status===0x90&&id<8&&velocity>0){showKnob(id);return;}
  // Schwung's Sample button is CC 118. Open the selected pad's sampler
  // directly so a drum player can return to editing without menu traversal.
  if(status===0xb0&&id===118&&velocity>0){menuOpen=false;selectPage(SAMPLER_PAGE);return;}
  if(status===0xb0&&id===MoveUndo&&velocity>0){if(shiftHeld){if(redoAvailable){setValue('sequence_redo',1);notice('REDONE');}else notice('NOTHING TO REDO');}else if(undoAvailable){setValue('sequence_undo',1);notice('UNDONE');}else notice('NOTHING TO UNDO');return;}
  if(status===0xb0&&id===MovePlay&&velocity>0){
    if(shiftHeld){setValue('transport_restart',1);values.seq_running=1;notice('RESTART');return;}
    if(deleteHeld){deleteUsed=true;clearSelectedSequence();return;}
    if(values.seq_running&&recordLocks){recordLocks=false;setValue('record_armed',0);}
    values.seq_running=values.seq_running?0:1;setValue('seq_running',values.seq_running);return;
  }
  if(status===0xb0&&id===MoveCopy){copyHeld=velocity>0;copySource=-1;return;}
  if(status===0xb0&&id===MoveDelete){
    if(shiftHeld){if(velocity>0){globalReturn=page;selectPage(44);automationConfirm=false;}return;}
    if(velocity>0){if(!deleteHeld){deleteHeld=true;deleteUsed=false;}}
    else if(deleteHeld){deleteHeld=false;if(!deleteUsed)clearSelectedSequence();}
    return;
  }
  if(status===0xb0&&id===MoveMute){muteHeld=velocity>0;return;}
  if(status===0xb0&&id===MoveBack&&velocity>0){
    if(shiftHeld){shiftOverview=false;menuOpen=false;selectPage(0);return;}
    if(page===21&&keyEditing&&!menuOpen){keyEditing=false;dirty=true;return;}
    if([31,21,44,WORKFLOW_PAGE,GROOVE_PAGE,ARP_PAGE].includes(page)&&!menuOpen){selectPage(globalReturn===page?0:globalReturn);return;}
    if(menuOpen&&menuDepth>0){menuDepth=0;menuIndex=menuSection;}
    else if(menuOpen){menuOpen=false;}else selectPage(0);
    dirty=true;return;
  }
  if(status===0xb0&&id===MoveMenu&&velocity>0){if(shiftHeld){shiftOverview=false;menuOpen=false;globalReturn=page;selectPage(29);}else if(menuOpen){menuOpen=false;dirty=true;}else openNavigation(false);return;}
  if(status===0xb0&&id===MoveLoop){
    if(velocity>0&&!loopHeld){
      loopHeld=true;loopTurned=false;loopOrigin=page;
      menuOpen=false;
      if(page!==13){loopReturnPage=page;selectPage(13);}
      dirty=true;
    }else if(velocity===0&&loopHeld){
      loopHeld=false;
      if(loopTurned)selectPage(loopOrigin);
      else if(loopOrigin===13)selectPage(loopReturnPage===13?0:loopReturnPage);
      dirty=true;ledDirty=true;
    }
    return;
  }
  if(status===0xb0&&id===MoveRec&&velocity>0){
    if(shiftHeld){toggleHostResampler();return;}
    recordLocks=!recordLocks;setValue('record_armed',recordLocks?1:0);
    if(recordLocks&&!values.seq_running)setValue('seq_running',1);
    dirty=true;return;
  }
  if(status===0xb0&&id===MoveMainButton&&velocity>0){
    if(!menuOpen&&!shiftHeld&&heldTrack>=0){
      const slot=heldTrack;trackAdjusted=true;selectTrack(slot);selectPage(12);
      browserFromTrack=true;highlightPatch(patchIndex);setValue('browser_request',1);return;
    }
    if(!menuOpen&&!shiftHeld&&trackMode&&heldVoicePads.size){
      chooseDrum([...heldVoicePads.values()].at(-1));selectPage(32);return;
    }
    if(page===SAMPLER_PAGE&&!menuOpen&&!shiftHeld){
      const names=String(values.sample_catalog||'').split('|');
      if(names[sampleCursor]){setValue('sample_assign_'+track+'_'+selectedDrum,sampleCursor);notice('SAMPLE ASSIGNED');}
      else notice('NO LOADED SAMPLES');return;
    }
    if(page===32&&shiftHeld&&!menuOpen){soundCategoryPicking=!soundCategoryPicking;notice(soundCategoryPicking?'JOG / CATEGORY':'JOG / SOUND');return;}
    if(shiftHeld&&!menuOpen){openNavigation(true);return;}
    if(page===21&&!menuOpen){keyEditing=!keyEditing;dirty=true;return;}
    if(page===46&&!menuOpen){selectPage(45);return;}
    if(page===45&&!menuOpen){
      if(morphAction===0)setValue('morph_capture',morphSlot);
      else if(morphAction===1){morphX=morphSlot%4/3;morphY=Math.floor(morphSlot/4);setValue('morph_xy',morphX+','+morphY);}
      else {
        const choices=trackMode?globalThis.aftertimeTonalMorph.kits:globalThis.aftertimeTonalMorph.voices;
        setValue('morph_factory',morphSlot+','+trackMode+','+choices[Math.floor(morphSlot*(choices.length-1)/7)]);
      }
      if(morphAction!==2)undoAvailable=false;
      notice(morphAction===0?'SNAPSHOT CAPTURED':morphAction===1?'MORPH RECALLED':'FACTORY SNAPSHOT');return;
    }
    if(page===44&&!menuOpen){
      if(!automationConfirm){automationConfirm=true;dirty=true;return;}
      setValue('clear_automation',automationScope);undoAvailable=automationScope!==2;
      notice('AUTOMATION CLEARED');selectPage(globalReturn===44?0:globalReturn);return;
    }
    if(page===12&&!menuOpen){loadPatch(patchIndex);return;}
    if(page===32&&!menuOpen){if(soundCategoryPicking){soundCategoryPicking=false;dirty=true;}else applySound();return;}
    if(page===30&&!menuOpen){requestExit(true);return;}
    if([31,WORKFLOW_PAGE,GROOVE_PAGE,ARP_PAGE,CLEAR_TRACK_PAGE].includes(page)&&!menuOpen){
      if(page===CLEAR_TRACK_PAGE)setValue('track_clear',track);
      selectPage(globalReturn===page?0:globalReturn);return;
    }
    if(!menuOpen){openNavigation(true);return;}
    else if(menuDepth===0){menuSection=menuIndex;menuDepth=1;menuIndex=0;
      if(sections()[menuSection].length===1){openSection();}}
    else openSection();
    dirty=true;return;
  }
  if(status===0xb0&&id===MoveMainKnob){
    const d=decodeDelta(velocity);if(!d)return;
    if(loopHeld){loopTurned=true;changeLoopLength(d);return;}
    if(!menuOpen&&changeHeldTrigLength(d))return;
    if(page===13&&!menuOpen){changeLoopLength(d);return;}
    if(page===GROOVE_PAGE&&!menuOpen){setValue('groove',clamp01(Number(values.groove||0)+d/(shiftHeld?1024:127)));return;}
    if(page===31&&!menuOpen){values.tempo=Math.max(40,Math.min(240,Number(values.tempo||120)+Math.sign(d)*(shiftHeld?.1:1)));setValue('tempo',values.tempo);return;}
    if(!menuOpen&&perfKind()>=0){perfBankMove(d);return;}
    if(shiftHeld&&!menuOpen&&![31,WORKFLOW_PAGE,GROOVE_PAGE,ARP_PAGE,CLEAR_TRACK_PAGE,13,21,44].includes(page)){
      openNavigation(false);
      const n=SECTION_NAMES.length;menuIndex=(menuIndex+Math.sign(d)+n)%n;dirty=true;return;
    }
    if(menuOpen){
      const n=menuDepth===0?SECTION_NAMES.length:menuSection===0?4:sections()[menuSection].length;
      if(n)menuIndex=(menuIndex+Math.sign(d)+n)%n;
      dirty=true;
    }else if(page===SAMPLER_PAGE){
      const names=String(values.sample_catalog||'').split('|');
      const available=names.map((n,i)=>n?i:-1).filter(i=>i>=0);
      if(available.length){const at=available.indexOf(sampleCursor);sampleCursor=available[(at+Math.sign(d)+available.length)%available.length];dirty=true;}
    }else if(page===32){browseSound(d,soundCategoryPicking);}
    else if(page===21){
      const dir=Math.sign(d);
      if(!keyEditing)keyField=(keyField+dir+4)%4;
      else if(keyField===0)applyKeyMode(padLayout+dir);
      else if(keyField===1)setKeyOctave(octaveOffset+dir);
      else if(keyField===2){keyRoot=(keyRoot+dir+12)%12;setValue('key_root',keyRoot);}
      else {keyScale=(keyScale+dir+KEY_SCALES.length)%KEY_SCALES.length;keyScaleBank=Math.floor(keyScale/16);setValue('key_scale',keyScale);}
      dirty=true;ledDirty=true;
    }
    else if(page===44){automationScope=(automationScope+Math.sign(d)+4)%4;automationConfirm=false;dirty=true;}
    else if(page===12){highlightPatch(patchIndex+Math.sign(d));}
    else adjacentPage(d);
    return;
  }
  if(status===0xb0&&id>=MoveRow4&&id<=MoveRow1){
    const slot=43-id;
    if(velocity>0){
      if(deleteHeld){deleteUsed=true;clearSelectedSequence(slot);return;}
      if(shiftHeld&&muteHeld){
        const m=String(values.mixer_data||'').split('|')[slot]?.split(',').map(Number);
        setValue('mixer_solo_'+slot,m?.[1]?0:1);notice('TRACK '+(slot+1)+' SOLO');return;
      }
      if(shiftHeld){selectTrack(slot);selectPage(53);return;}
      if(muteHeld){slotMutes[slot]=slotMutes[slot]?0:1;setValue('track_mute_'+slot,slotMutes[slot]);return;}
      heldTrack=slot;trackAdjusted=false;
      if(!shiftHeld&&typeof shadow_set_overtake_suppress_master_volume==='function')shadow_set_overtake_suppress_master_volume(1);
    }else if(heldTrack===slot){
      heldTrack=-1;
      if(typeof shadow_set_overtake_suppress_master_volume==='function')shadow_set_overtake_suppress_master_volume(0);
      if(!trackAdjusted&&!menuOpen){
        const now=Date.now(),double=lastTrackClick===slot&&now-lastTrackTime<350;
        openTrack(slot);
        if(double&&!shiftHeld){selectPage(12);browserFromTrack=true;highlightPatch(patchIndex);setValue('browser_request',1);lastTrackClick=-1;lastTrackTime=0;}
        else{lastTrackClick=slot;lastTrackTime=now;}
      }else lastTrackClick=-1;
    }
    return;
  }
  if((status===0x90||status===0x80||status===0xb0)&&id===MoveMasterTouch)return;
  if(status===0xb0&&id===MoveShift){shiftHeld=velocity>0;shiftOverview=shiftHeld;return;}
  if(menuOpen&&status===0xb0&&velocity>0&&(id===MoveLeft||id===MoveRight)){
    const n=menuDepth===0?SECTION_NAMES.length:menuSection===0?4:sections()[menuSection].length;
    if(n)menuIndex=(menuIndex+(id===MoveRight?1:-1)+n)%n;dirty=true;return;
  }
  if(menuOpen){
    if((status===0x80||(status===0x90&&velocity===0))&&MovePads.includes(id)){
      const note=heldPadNotes.get(id);if(note!==undefined){setValue('play_release',note);heldPadNotes.delete(id);}
    }
    return;
  }
  if(status===0xb0&&id===MoveShift){shiftHeld=velocity>0;shiftOverview=shiftHeld;return;}
  if(status===0xb0&&id===MoveLeft&&velocity>0){adjacentPage(-1);return;}
  if(status===0xb0&&id===MoveRight&&velocity>0){adjacentPage(1);return;}
  if(status===0xb0&&id===MoveUp&&velocity>0){
    if(page===21){keyScaleBank=(keyScaleBank+(1)+Math.ceil(KEY_SCALES.length/16))%Math.ceil(KEY_SCALES.length/16);dirty=true;ledDirty=true;return;}
    if(trackMode&&heldStep>=0){setValue('padnote_'+heldStep+'_'+selectedDrum,Math.min(36,focusedPitch(heldStep)+1));heldStepEdited=true;}
    else if(trackMode&&drumPitches&&!shiftHeld){drumPitchOctave=Math.min(1,drumPitchOctave+1);ledDirty=true;notice('PITCH OCT '+drumPitchOctave);}
    else if(trackMode)setDrumOffset(drumOffset+16);else setKeyOctave(octaveOffset+1);return;}
  if(status===0xb0&&id===MoveDown&&velocity>0){
    if(page===21){keyScaleBank=(keyScaleBank+(-1)+Math.ceil(KEY_SCALES.length/16))%Math.ceil(KEY_SCALES.length/16);dirty=true;ledDirty=true;return;}
    if(trackMode&&heldStep>=0){setValue('padnote_'+heldStep+'_'+selectedDrum,Math.max(-36,focusedPitch(heldStep)-1));heldStepEdited=true;}
    else if(trackMode&&drumPitches&&!shiftHeld){drumPitchOctave=Math.max(-2,drumPitchOctave-1);ledDirty=true;notice('PITCH OCT '+drumPitchOctave);}
    else if(trackMode)setDrumOffset(drumOffset-16);else setKeyOctave(octaveOffset-1);return;}

  if(MoveSteps.includes(id)&&(status===0x90||status===0x80||status===0xb0)){
    const step=MoveSteps.indexOf(id),down=status!==0x80&&velocity>0;
    if(page===TRIG_PAGE&&!shiftHeld&&down){trigStep=step;dirty=true;stepLedsDirty=true;return;}
    if(perfKind()>=0&&!shiftHeld){
      if(down&&step<(page===47?3:4)){releasePerf();perfBank=step;dirty=true;ledDirty=true;stepLedsDirty=true;}return;
    }
    if(page===SPECTRUM_PAGE&&!shiftHeld){if(down&&step<SPECTRUM_NAMES.length){setValue('spectrum_mode',step);notice(SPECTRUM_NAMES[step]);stepLedsDirty=true;}return;}
    if(down){
      if(pressedSteps.has(step))return;
      pressedSteps.add(step);
      if(deleteHeld){deleteUsed=true;setValue('stepclear',step);undoAvailable=true;notice('STEP '+(step+1)+' CLEARED');stepNotes[step]=[];stepOn[step]=false;drumPattern[step]=0;padData=padData.slice(0,step)+'0'+padData.slice(step+1);stepLedsDirty=true;dirty=true;return;}
      if(copyHeld){
        if(copySource<0)copySource=step;
        else setValue('stepcopy_'+copySource+'_'+step,1);
        return;
      }
      if(page===30&&!shiftHeld){
        if(step===0)requestExit(true);
        if(step===1&&exitFailed)requestExit(false);
        return;
      }
      if(page===22&&!shiftHeld){
        if(step===0){setValue('project_new',1);values.project_active=1;selectPage(0);}
        if(step===1&&values.project_last)setValue('project_load',1);
        if(step===2)setValue('project_save',1);
        dirty=true;return;
      }
      if(shiftHeld){
        if(!shiftStepAvailable(step))return;
        noticeUntil=0;
        shiftOverview=false;
        globalReturn=page;
        if(step===5){clickOn=!clickOn;setValue('click_on',+clickOn);selectPage(31);}
        else if(step===7&&trackMode){drumPitches=!drumPitches;ledDirty=true;selectPage(1);}
        else if(step===9){fullVelocity=!fullVelocity;setValue('full_velocity',+fullVelocity);selectPage(WORKFLOW_PAGE);}
        else if(step===11){setValue('hold',Number(values.hold)?0:1);selectPage(ARP_PAGE);}
        else if(step===14){
          const key=trackMode?'drum_length':'seq_length',len=Number(values[key]||16);
          if(len<=8){setValue('history_begin',1);for(let i=0;i<len;i++)setValue('stepcopy_'+i+'_'+(i+len),1);setValue(key,len*2);}
          selectPage(13);
        }
        else if(step===15){setValue('quantize_clip',quantStrength);selectPage(WORKFLOW_PAGE);}
        else if(SHIFT_PAGES[step]>=0){if(SHIFT_PAGES[step]===21){keyField=0;keyEditing=false;}selectPage(SHIFT_PAGES[step]);}
        return;
      }
      if(page===53||page===54){
        if(step<4){selectTrack(step);selectPage(page);return;}
        if(page===53&&step===4){slotMutes[track]=slotMutes[track]?0:1;setValue('track_mute_'+track,slotMutes[track]);}
        if(page===53&&step===5){const m=String(values.mixer_data).split('|')[track]?.split(',').map(Number);setValue('mixer_solo_'+track,m?.[1]?0:1);}
        if(page===54){
          const l=String(values.loop_data).split('|')[track]?.split(',').map(Number)||[0,0,0,0,0];
          if(step===4)setValue('loop_record_'+track,l[2]?0:1);
          if(step===5)setValue('loop_play_'+track,l[3]?0:1);
          if(step===6)setValue('loop_clear_'+track,1);
        }dirty=true;return;
      }
      if(page===17){if(step<4){selectTrack(step);selectPage(0);}return;}
      if([2,3,7,8,10,14,15,16,20].includes(page)){
        selectedStep=step;lockHeldStep=step;lockEdited=false;dirty=true;return;
      }
      if(page===SAMPLER_PAGE&&!shiftHeld){
        if(step===0){
          const recording=Number(values.sample_status)===3;
          if(recording)setValue('resample_stop',1);
          else setValue('resample_start',track+','+selectedDrum);
          notice(recording?'SAVING SAMPLE':'RESAMPLE / STOP WITH 1');
        }else if(step===1)selectPage(52);
        else if(step===2){setValue('sample_assign_'+track+'_'+selectedDrum,-1);notice('SYNTH VOICE');}
        return;
      }
      if(page===WORKFLOW_PAGE&&!shiftHeld&&step===0){
        const q=Number(values.quant_grid??3);setValue('quant_grid',q?0:3);
        notice(q?'QUANTIZE OFF / FREE':'QUANTIZE 1/16');return;
      }
      if(page===53||page===54||page===55){
      const d=decodeDelta(velocity);if(!d)return;
      if(page===53){
        if(knob===0){const m=String(values.mixer_data).split('|')[track]?.split(',').map(Number)||[.5];setValue('mixer_pan_'+track,clamp01(m[0]+d/127));}
        else if(knob===1){const m=String(values.mixer_data).split('|')[track]?.split(',').map(Number)||[0,0,0];setValue('mixer_output_'+track,Math.max(0,Math.min(2,m[2]+Math.sign(d))));}
        else if(knob===2||knob===3){const b=knob-2,a=String(values.oracle_sends||'').split(',').map(Number);setValue('oracle_send_'+track+'_'+b,clamp01((a[track*2+b]||0)+d/127));}
        else if(knob===4)mixerAdjust(track,d);
      }else if(page===54){
        const l=String(values.loop_data).split('|')[track]?.split(',').map(Number)||[0,0];
        if(knob===0)setValue('loop_mode_'+track,Math.max(0,Math.min(2,l[0]+Math.sign(d))));
        if(knob===1)setValue('loop_source_'+track,Math.sign(d)>0?1:0);
      }else{
        const ids=[33,34,35,36,37,38,43,44],a=String(values.mastering_data).split(',').map(Number),i=ids[knob];
        setValue('mastering_param_'+i,[33,43].includes(i)?(d>0?1:0):clamp01((a[i]||0)+d/127));
      }
      dirty=true;return;
    }
    if(page===SAMPLER_PAGE&&trackMode){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob===0){
        const names=String(values.sample_catalog||'').split('|'),a=names.map((n,i)=>n?i:-1).filter(i=>i>=0);
        if(a.length)sampleCursor=a[(Math.max(0,a.indexOf(sampleCursor))+Math.sign(d)+a.length)%a.length];
        dirty=true;
      }return;
    }
    if(page===52&&trackMode&&knob<4){
      const d=decodeDelta(velocity);if(!d)return;
      const a=String(values.pad_fx_values).split(',').map(Number);
      a[knob]=clamp01((a[knob]||0)+d/(shiftHeld?1024:127));
      values.pad_fx_values=a.join(',');setValue('padfx_'+knob,a[knob]);dirty=true;return;
    }
    if((page===6||page===20)&&trackMode){selectedStep=step;lockHeldStep=step;lockEdited=false;dirty=true;return;}
      if(page===21&&step<KEY_MODES.length){applyKeyMode(step);}
      else if(page===12){/* Patch loading uses the jog click. Step buttons retain their sequencing role. */return;}
      else if(page===13){const key=trackMode?'drum_length':'seq_length';setValue(key,step+1);dirty=true;ledDirty=true;}
      else if((page===0||page===1)&&trackMode){selectedStep=step;heldStep=step;heldStepEdited=false;dirty=true;}
      else if(page===0||page===1||page===25){selectedStep=step;heldStep=step;heldStepEdited=false;dirty=true;}
      else if(page===6&&trackMode)togglePadStep(step);
      else if(page===4)setValue('scene',step);
      else if(page===11)setValue('vfx_mode',(step/15));
      else if(page===2&&step<4){values.waveform_id=step;setValue('waveform',step);}
      else if(page===8&&step<2){const key='lfo'+(step+1)+'_sync';editValue(key,values[key]?0:1);}
    }else{
      pressedSteps.delete(step);
      if(lockHeldStep===step){
        if(page===6&&trackMode&&!lockEdited)togglePadStep(step);
        lockHeldStep=-1;dirty=true;return;
      }
      if((page===0||page===1)&&trackMode&&heldStep===step){
        if(!heldStepEdited)togglePadStep(step);heldStep=-1;return;
      }
      if((page===0||page===1||page===25)&&!trackMode&&heldStep===step){
        if(!heldStepEdited)toggleStep(step);
        heldStep=-1;
      }
    }
    return;
  }
  if(perfKind()>=0&&MovePads.includes(id)){
    const kind=perfKind();
    if(status===0x90&&velocity>0){
      const index=MovePads.indexOf(id),slot=perfBank*32+index,preset=kind?slot:perfBanks.audioPresetForSlot(slot);
      if(shiftHeld){const slot=ghostClipSelected[kind];perfGhostHeld.set(id,{kind,slot});setValue('ghost_clip_trigger',kind+','+slot+',1');notice((kind?'VISUAL':'MASTER FX')+' GHOST '+(slot+1)+' / HOLD TO RUN');dirty=true;ledDirty=true;return;}
      if(kind===0&&slot>=88){notice('MASTER FX MIDI NOTES / 21–108');return;}
      perfHeld.delete(id);perfHeld.set(id,{kind,id:preset,note:21+slot});sendPerf(kind);dirty=true;ledDirty=true;
    }else if(status===0x80||(status===0x90&&velocity===0)){
      if(perfGhostHeld.has(id)){const clip=perfGhostHeld.get(id);perfGhostHeld.delete(id);if(![...perfGhostHeld.values()].some(x=>x.kind===clip.kind&&x.slot===clip.slot))setValue('ghost_clip_trigger',clip.kind+','+clip.slot+',0');}
      else {perfHeld.delete(id);sendPerf(kind);}dirty=true;ledDirty=true;
    }return;
  }
  if(page===32&&MovePads.includes(id)){
    if(status===0x90&&velocity>0){
      setValue('preview_sound',globalThis.aftertimeDrumBrowser.encode(selectedDrum,soundGroup,soundIndex));
    }
    return;
  }
  if(page===12&&MovePads.includes(id)){
    if(status===0x90&&velocity>0){
      const index=MovePads.indexOf(id),note=trackMode?drumPadIndex(index):padNote(index);
      if(note>=0&&note<=127){previewPads.set(id,note);setValue('preview_key',[trackMode,patchIndex,note,fullVelocity?1:velocity/127].join(','));}
    }else if(status===0x80||(status===0x90&&velocity===0)){
      const note=previewPads.get(id);if(note!==undefined){if(!trackMode)setValue('preview_key_off',note);previewPads.delete(id);}
    }
    return;
  }
  if (status === 0x90 && velocity > 0 && MovePads.includes(id)) {
    if(deleteHeld){
      deleteUsed=true;const index=MovePads.indexOf(id);
      if(trackMode){const voice=drumPadIndex(index);if(voice>=0)setValue('delete_drum',voice);}
      else {const note=padNote(index);if(note>=0)setValue('delete_note',note);}
      undoAvailable=true;stepLedsDirty=true;notice('NOTES CLEARED');return;
    }
    publishPulse(id);
    if(page===21){const idx=MovePads.indexOf(id),row=Math.floor(idx/8),col=idx%8;
      if(row===3&&col<8){applyKeyMode(col);selectPage(0);}
      else if(row<2&&keyScaleBank*16+idx<KEY_SCALES.length){keyScale=keyScaleBank*16+idx;setValue('key_scale',keyScale);}
      else if(row===2&&col<8){keyRoot=col;setValue('key_root',col);}
      return;
    }
    if(trackMode){const index=MovePads.indexOf(id),i=drumPadIndex(index);
      if(i<0&&drumPitches&&index%8>=4&&!shiftHeld){
        const pitch=drumPitchAt(index),q=selectedDrum+','+pitch;
        setValue('play_velocity',fullVelocity?1:velocity/127);setValue('drum_pitched',q);
        if(heldStep>=0&&(page===0||page===1)){setValue('padnote_'+heldStep+'_'+selectedDrum,pitch);heldStepEdited=true;}
        else if(recordLocks&&values.seq_running)setValue('live_drum_pitch',q);
        return;
      }
      if(i>=0){
      heldVoicePads.set(id,i);
      focusPlayedDrum(i);
      if(!shiftHeld){setValue('play_velocity',fullVelocity?1:velocity/127);
       if(Number(values.arp_mode)){heldDrumPads.set(id,i);setValue('drum_hold',i+','+(fullVelocity?1:velocity/127));}
       else setValue('drum_trigger',i);
       if(heldStep>=0&&(page===0||page===1)){setValue('padnote_'+heldStep+'_'+i,0);heldStepEdited=true;}
       else if(recordLocks&&values.seq_running)setValue('live_drum',i);
      }
      }return;}
    if(!trackMode){const padIndex=MovePads.indexOf(id),note=padNote(padIndex);if(note<0||note>127)return;lastNote=note;heldPadNotes.set(id,note);setValue('play_velocity',fullVelocity?1:velocity/127);setValue('play_note',note);if(recordLocks&&values.seq_running)setValue('live_note',note);if(page===0||page===1||page===13||page===25){if(heldStep>=0)editHeldStep(note);else if(page!==0&&pendingNotes.includes(note))pendingNotes=pendingNotes.filter(n=>n!==note);else if(page!==0&&pendingNotes.length<8)pendingNotes.push(note);dirty=true;}}

    return;
  }
  if ((status===0x80||(status===0x90&&velocity===0))&&MovePads.includes(id)){if(heldDrumPads.has(id)){setValue('drum_release',heldDrumPads.get(id));heldDrumPads.delete(id);}const note=heldPadNotes.get(id);if(note!==undefined){setValue('play_release',note);heldPadNotes.delete(id);}return;}
  if (status === 0xb0 && id >= MoveKnob1 && id <= MoveKnob8) {
    const knob = id - MoveKnob1;showKnob(knob);
    if(page===TRIG_PAGE&&!menuOpen){const d=decodeDelta(velocity);if(d)trigChange(knob,d);dirty=true;return;}
    if(perfKind()>=0){
      const kind=perfKind(),held=[...perfHeld.values()].filter(x=>x.kind===kind),last=held[held.length-1],d=decodeDelta(velocity);
      if(shiftHeld&&knob===0&&!last){ghostClipSelected[kind]=(ghostClipSelected[kind]+(d>0?1:d<0?7:0))%8;setValue('ghost_clip_select',kind+','+ghostClipSelected[kind]);notice('GHOST CLIP '+(ghostClipSelected[kind]+1));dirty=true;return;}
      if(shiftHeld&&knob===1&&!last&&d){
        const meta=String(values.ghost_meta||'0,16,0,0,0,16,0,0').split(',').map(Number),base=kind?4:0;
        const length=Math.max(1,Math.min(16,(meta[base+1]||16)+Math.sign(d)));
        setValue('ghost_clip_length',kind+','+length);notice('GHOST '+(ghostClipSelected[kind]+1)+' / '+length+' STEPS');dirty=true;return;
      }
      if(last&&d){perfMacros[kind][last.id][knob]=clamp01(perfMacros[kind][last.id][knob]+d/(shiftHeld?1024:127));sendPerf(kind);dirty=true;}
      return;
    }
    if(shiftHeld&&knob<2&&[45,46].includes(page)){
      const d=decodeDelta(velocity);if(!d)return;
      // Read the focused track's bank before changing it, including after a track switch.
      if(morphShiftTrack!==track)try{
        const status=String(shadow_get_param(0,'overtake_dsp:morph_status')||'').split(',').map(Number);
        if(status.length===3&&status.every(Number.isFinite)){morphMask=status[0];morphX=status[1];morphY=status[2];morphShiftTrack=track;}
      }catch(_){}
      if(!morphMask){notice('LOAD MORPH SNAPSHOTS');return;}
      if(knob===0)morphX=clamp01(morphX+d/127);else morphY=clamp01(morphY+d/127);
      setValue('morph_xy',morphX.toFixed(4)+','+morphY.toFixed(4));
      morphShiftUntil=Date.now()+1200;dirty=true;return;
    }
    if(heldTrack>=0){const d=decodeDelta(velocity);if(d){trackAdjusted=true;mixerAdjust(heldTrack,d);}return;}
    if(page===SPECTRUM_PAGE){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob===0)setValue('spectrum_mode',Math.max(0,Math.min(8,Number(values.spectrum_mode||0)+Math.sign(d))));
      else {const k=['','intensity','warp','trail','motion','hue','brightness','blend'][knob];setValue(k,clamp01(Number(values[k]||0)+d/(shiftHeld?1024:127)));}
      focusKnob=knob;knobUntil=frame+100;return;
    }
    if(page===29){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob===0)uiSettings.startup=d>0;
      if(knob===1)uiSettings.stepLights=d>0;
      if(knob===2)uiSettings.padLights=d>0;
      if(knob===3)uiSettings.hints=d>0;
      dirty=true;ledDirty=true;stepLedsDirty=true;ledIndex=0;return;
    }
    if(page===32){const d=decodeDelta(velocity);if(d){if(knob===1)browseSound(d,true);else if(knob===2)browseSound(d);else if(knob===0)browseSound(d);}return;}
    if(page>=40&&page<=43){const d=decodeDelta(velocity);if(d)oracleEdit(page,knob,d);return;}
    if(page===33){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob===0){insertSlot=(insertSlot+Math.sign(d)+4)%4;dirty=true;return;}
      const configs=String(values.insert_configs||'').split('|').map(x=>x.split(',').map(Number));
      const q=configs[track*4+insertSlot]||[0,.5,.5,.5,.35,.4];
      const field=knob-1;if(field<0||field>5)return;
      q[field]=field===0?(q[0]+Math.sign(d)+8)%8:clamp01(q[field]+d/127);
      configs[track*4+insertSlot]=q;values.insert_configs=configs.map(x=>x.join(',')).join('|');
      setValue('insert_'+track+'_'+insertSlot,q.join(','));return;
    }
    if([WORKFLOW_PAGE,GROOVE_PAGE,ARP_PAGE].includes(page)){
      const d=decodeDelta(velocity);if(!d)return;
      if(page===WORKFLOW_PAGE){
        if(knob===0){recordLocks=!recordLocks;setValue('record_armed',+recordLocks);}
        if(knob===1){quantStrength=clamp01(quantStrength+d/(shiftHeld?1024:127));setValue('quant_strength',quantStrength);}
        if(knob===2){fullVelocity=!fullVelocity;setValue('full_velocity',+fullVelocity);}
        if(knob===3)setValue('quant_grid',Math.max(0,Math.min(5,Number(values.quant_grid??3)+Math.sign(d))));
      }else if(page===GROOVE_PAGE&&knob===0)setValue('groove',clamp01(Number(values.groove||0)+d/(shiftHeld?1024:127)));
      else if(page===ARP_PAGE){
        if(knob===0)setValue('arp_mode',(Number(values.arp_mode||0)+Math.sign(d)+4)%4);
        if(knob===1)setValue('arp_rate',(Number(values.arp_rate||0)+Math.sign(d)+5)%5);
        if(knob===2)setValue('hold',d>0?1:0);
      }
      dirty=true;return;
    }
    if(page===31){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob===0){values.tempo=Math.max(40,Math.min(240,Number(values.tempo||120)+Math.sign(d)));setValue('tempo',values.tempo);}
      if(knob===1){clickLevel=clamp01(clickLevel+d/(shiftHeld?1024:127));setValue('click_level',clickLevel);}
      dirty=true;return;
    }
    if(page===46){
      const d=decodeDelta(velocity);if(!d)return;
      if(!morphMask||!(morphMask&(1<<knob))){notice('LOAD MORPH SLOT');return;}
      morphMix[knob]=clamp01(morphMix[knob]+d/127);
      setValue('morph_weight_'+knob,morphMix[knob]);dirty=true;return;
    }
    if(page===45){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob<2){if(knob===0)morphX=clamp01(morphX+d/(shiftHeld?1024:127));else morphY=clamp01(morphY+d/(shiftHeld?1024:127));
        setValue('morph_xy',morphX.toFixed(4)+','+morphY.toFixed(4));}
      if(knob===2)morphSlot=(morphSlot+Math.sign(d)+8)%8;
      if(knob===3)morphAction=(morphAction+Math.sign(d)+3)%3;
      dirty=true;return;
    }
    if(page===38){
      const d=decodeDelta(velocity);if(!d||knob>4)return;
      const key='drum_fx_'+knob,v=clamp01(Number(values[key]??.5)+d/127);
      setValue(key,v);focusKnob=knob;knobUntil=frame+100;return;
    }
    if(page===FOLD_PAGE){
      const d=decodeDelta(velocity);if(!d||knob>3)return;
      const row=String(values.fold_data||'4d800080');
      const v=clamp01((parseInt(row.slice(knob*2,knob*2+2),16)||0)/255+d/(shiftHeld?1024:127));
      setValue('foldfield_'+selectedDrum+'_'+knob,v);
      if(lockHeldStep>=0){lockEdited=true;setValue('foldlock_'+lockHeldStep+'_'+selectedDrum+'_'+knob,v);}
      else if(recordLocks)setValue(values.seq_running?'foldrecord_'+selectedDrum+'_'+knob:'foldlock_'+selectedStep+'_'+selectedDrum+'_'+knob,v);
      values.fold_data=row.slice(0,knob*2)+Math.round(v*255).toString(16).padStart(2,'0')+row.slice(knob*2+2);
      focusKnob=knob;knobUntil=frame+100;return;
    }
    if(page===39&&trackMode){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob<3){
        const key=['drum_wave1','drum_wave2','drum_scan'][knob],max=knob===2?7:31;
        let v=Number(values[key]??255);v=v===255?0:(v+Math.sign(d)+max+1)%(max+1);
        values[key]=v;setValue('drum_wave_'+selectedDrum+'_'+knob,v);return;
      }
      if(knob<7){
        const field=knob-3,row=String(values.fold_data||'4d800080');
        const v=clamp01((parseInt(row.slice(field*2,field*2+2),16)||0)/255+d/(shiftHeld?1024:127));
        setValue('foldfield_'+selectedDrum+'_'+field,v);
        if(lockHeldStep>=0){lockEdited=true;setValue('foldlock_'+lockHeldStep+'_'+selectedDrum+'_'+field,v);}
        else if(recordLocks)setValue(values.seq_running?'foldrecord_'+selectedDrum+'_'+field:'foldlock_'+selectedStep+'_'+selectedDrum+'_'+field,v);
        values.fold_data=row.slice(0,field*2)+Math.round(v*255).toString(16).padStart(2,'0')+row.slice(field*2+2);return;
      }
      editPad(3,clamp01(voiceSettings[selectedDrum][3]+d/(shiftHeld?1024:127)));return;
    }
    if(page===24){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob<4)mixerAdjust(knob,d);
      else{const slot=knob-4;slotMutes[slot]=slotMutes[slot]?0:1;setValue('track_mute_'+slot,slotMutes[slot]);dirty=true;}
      return;
    }
    if(page===12){const d=decodeDelta(velocity);if(!d)return;
      if(knob===2){nextPatchGroup(d);highlightPatch(patchIndex);}
      else highlightPatch(patchIndex+Math.sign(d));
      dirty=true;ledDirty=true;return;}
    if(page===1){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob===0){const key=trackMode?'drum_length':'seq_length';setValue(key,Math.max(1,Math.min(16,Number(values[key]||16)+Math.sign(d))));}
      if(knob===1){values.tempo=Math.max(40,Math.min(240,Number(values.tempo||120)+Math.sign(d)));setValue('tempo',values.tempo);}
      if(knob===2){selectedStep=Math.max(0,Math.min(15,selectedStep+Math.sign(d)));dirty=true;ledDirty=true;}
      if(knob===3){recordLocks=!recordLocks;setValue('record_armed',recordLocks?1:0);dirty=true;}
      return;
    }
    if(page===13){const d=decodeDelta(velocity);if(!d)return;
      if(knob===0){const key=trackMode?'drum_length':'seq_length';setValue(key,Math.max(1,Math.min(16,Number(values[key]||16)+Math.sign(d))));}
      if(knob===1){values.tempo=Math.max(40,Math.min(240,Number(values.tempo||120)+Math.sign(d)));setValue('tempo',values.tempo);}
      if(knob===2){selectedStep=Math.max(0,Math.min(15,selectedStep+Math.sign(d)));dirty=true;}
      if(knob===3){recordLocks=!recordLocks;setValue('record_armed',recordLocks?1:0);dirty=true;}
      if(knob===4){setValue('clear_locks_step',selectedStep);dirty=true;}
      return;
    }
    if(page===9){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob===0){trackMode=(trackMode+1)%2;setValue('track_mode',trackMode);}
      if(knob===1){trackGain=clamp01(trackGain+d/127);setValue('track_gain',trackGain);}
      if(knob===2){trackMute=trackMute?0:1;setValue('track_mute',trackMute);}
        if(knob===3&&trackMode){const engine=((Number(values.drum_engine)||0)+Math.sign(d)+DRUM_ENGINE_NAMES.length)%DRUM_ENGINE_NAMES.length;setValue('drum_engine',engine);notice('DRUM ENGINE / '+DRUM_ENGINE_NAMES[engine]);}
      return;
    }
    if(page===0&&trackMode){const delta=decodeDelta(velocity);if(!delta)return;
      const old=voiceSettings[selectedDrum][knob],next=knob===0?(old+Math.sign(delta)+16)%16:clamp01(old+delta/127);
      editPad(knob,next);knobUntil=frame+100;return;
    }
    if(page===21){const d=decodeDelta(velocity);if(!d)return;
      if(knob===0)applyKeyMode(padLayout+Math.sign(d));
      if(knob===1)setKeyOctave(octaveOffset+Math.sign(d));
      if(knob===2){keyRoot=(keyRoot+Math.sign(d)+12)%12;setValue('key_root',keyRoot);}
      if(knob===3){keyScale=(keyScale+Math.sign(d)+KEY_SCALES.length)%KEY_SCALES.length;keyScaleBank=Math.floor(keyScale/16);setValue('key_scale',keyScale);}
      dirty=true;ledDirty=true;return;
    }
    if(page===19&&trackMode){const delta=decodeDelta(velocity);if(!delta)return;
      if(knob===3){const old=Number(values.pad_variants?.[selectedDrum]||0),v=(old+Math.sign(delta)+4)%4;
        const chars=(values.pad_variants||'0'.repeat(88)).split('');chars[selectedDrum]=String(v);values.pad_variants=chars.join('');
        setValue('padvariant_'+selectedDrum,v);
        if(recordLocks)setValue(values.seq_running?'padvariantrecord_'+selectedDrum:'padvariantlock_'+selectedStep+'_'+selectedDrum,v);
        notice(['CIRCUIT','STRUCK MODES','METALLIC FM','NOISE GRAINS'][v]);return;}
      if(knob===0){setDrumOffset((Math.min(5,Math.max(0,drumBank+Math.sign(delta))))*16);chooseDrum(drumOffset);}
      if(knob===1)chooseDrum((drumBank*16+Math.max(0,Math.min(15,selectedDrum%16+Math.sign(delta))))%88);
      if(knob===2)setValue('padgenerate',Math.floor(Math.random()*65535)+1);
      return;
    }
    if(page===52&&trackMode){
      const d=decodeDelta(velocity);if(!d)return;
      if(knob<4){
        const a=String(values.pad_fx_values).split(',').map(Number);
        a[knob]=clamp01((a[knob]||0)+d/(shiftHeld?1024:127));
        values.pad_fx_values=a.join(',');setValue('padfx_'+knob,a[knob]);dirty=true;return;
      }
      const fx=knob-4,key='drum_fx_'+fx,v=clamp01(Number(values[key]??.5)+d/(shiftHeld?1024:127));
      setValue(key,v);focusKnob=knob;knobUntil=frame+100;return;
    }
    if(page===6&&trackMode){
      const delta=decodeDelta(velocity);if(!delta)return;
      const field=knob,old=voiceSettings[selectedDrum][field];
      const next=field===0?(old+Math.sign(delta)+16)%16:clamp01(old+delta/(shiftHeld?1024:127));
      editPad(field,next);return;
    }
    if(page===6&&knob<4){
      const key=['model','pitch','tail','color'][knob],delta=decodeDelta(velocity);if(!delta)return;
      const value=knob===0?(voiceSettings[selectedDrum][0]+Math.sign(delta)+4)%4:clamp01(voiceSettings[selectedDrum][knob]+delta/127);
      voiceSettings[selectedDrum][knob]=value;editValue('voice_'+key+'_'+selectedDrum,value,true);return;
    }
    if(page>=35&&page<=37){const d=decodeDelta(velocity);if(d)hwMasterEdit(knob,d);return;}
    const activeParams=PARAM_BANKS[page]||[];
    if (knob >= activeParams.length) return;
    const delta = decodeDelta(velocity);
    if (delta) {
      const key=activeParams[knob];
      if(key==='semitone_mode'){editValue(key,delta>0?1:0);return;}
      if(key==='osc2_semitones'){
        if(Number(values.semitone_mode))editValue(key,Math.max(-24,Math.min(24,Number(values[key]||0)+Math.sign(delta))));
        else editValue('osc2_interval',Math.max(0,Math.min(4,Math.round(Number(values.osc2_interval)*4)+Math.sign(delta)))/4);
        return;
      }
      if(key==='waveform'){values.waveform_id=(values.waveform_id+Math.sign(delta)+4)%4;editValue(key,values.waveform_id);}
      else if(key.startsWith('lfo')&&(key.endsWith('_target')||key.endsWith('_shape'))){const max=key.endsWith('_target')?24:3;editValue(key,Math.max(0,Math.min(max,Number(values[key]||0)+Math.sign(delta))));}
      else {
        let next=key==='tempo'?Math.max(40,Math.min(240,Number(values.tempo||120)+delta*(shiftHeld?.1:1))):clamp01(Number(values[key])+(shiftHeld?delta/1024:delta/127));
        if(key==='osc2_shape'||key==='osc2_interval'||key==='vfx_mode'||key==='master_type'||key==='master_sync'||key==='master_filter_mode'||key==='orbit_shape'||key==='orbit_sync'){const n=key==='osc2_shape'?3:key==='osc2_interval'?4:key==='master_type'||key==='master_filter_mode'||key==='orbit_shape'?3:key==='master_sync'||key==='orbit_sync'?1:GLOBAL_FX_MAX;next=Math.round(clamp01(Number(values[key])+Math.sign(delta)/n)*n)/n;}
        editValue(key,next,key.startsWith('drum_')&&key!=='drum_send');
      }
    }
  }
};
globalThis.onMidiMessageExternal = function () {};
