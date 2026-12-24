const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const nodes=new Map();
class Track{
  constructor(kind,id){this.kind=kind;this.id=id;this.stopped=false;}
  stop(){this.stopped=true;}
  clone(){return new Track(this.kind,this.id+'-clone');}
}
class Stream{
  constructor(tracks=[]){this.tracks=[...tracks];}
  getTracks(){return this.tracks;}
  getVideoTracks(){return this.tracks.filter(t=>t.kind==='video');}
  getAudioTracks(){return this.tracks.filter(t=>t.kind==='audio');}
}
class Element{
  constructor(id){this.id=id;this.listeners={};this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.textContent='';this.classList={toggle(){}};this.open=false;}
  addEventListener(type,fn){this.listeners[type]=fn;}
  click(){this.listeners.click?.({preventDefault(){}});}
  append(){} appendChild(){} remove(){}
  showModal(){this.open=true;}close(){this.open=false;}
  replaceChildren(){}
  setAttribute(){}
}
for(const id of ['field','capture-status','audio-device','record-toggle','still-capture','capture-save-dialog','capture-filename','capture-save-note','capture-zip','capture-stems','capture-save-form','capture-download','capture-discard','capture-audio-source','audio-input','audio-output-mode','audio-monitor-level','audio-monitor-status','capture-safety','capture-peak-meter','capture-peak-readout'])nodes.set(id,new Element(id));
const canvas=nodes.get('field');let captureRate=0;
canvas.captureStream=fps=>{captureRate=fps;return new Stream([new Track('video','stargate-canvas')]);};
canvas.toBlob=fn=>fn(new Blob(['still'],{type:'image/png'}));
const sourceAudio=new Track('audio','file-deck-mix'),sourceStream=new Stream([sourceAudio]);
const window={isSecureContext:false,addEventListener(){},aftertimeFileDeck:{stream:()=>sourceStream},aftertimeCaptureZip:{startAudio:async input=>({input,stop:async()=>new Blob(['wav'],{type:'audio/wav'})}),zip:async()=>new Blob(['zip'])}};
let audioSourceInput=null,compressorNode=null;
class AudioContextMock{
  constructor(){this.destination={};this.currentTime=0;}
  createMediaStreamSource(input){audioSourceInput=input;return {connect(){}};}
  createDynamicsCompressor(){compressorNode={threshold:{},knee:{},ratio:{},attack:{},release:{},connect(){}};return compressorNode;}
  createAnalyser(){return {fftSize:0,getFloatTimeDomainData(data){data.fill(0);}};}
  createMediaStreamDestination(){return {stream:new Stream([new Track('audio','record-peak-safe')])};}
  resume(){return Promise.resolve();}close(){return Promise.resolve();}
}
window.AudioContext=AudioContextMock;
const recorders=[];
class MediaRecorderMock{
  static isTypeSupported(type){return type.startsWith('video/mp4');}
  constructor(stream,options){this.stream=stream;this.options=options;this.state='inactive';recorders.push(this);}
  start(){this.state='recording';}
  stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['mp4'],{type:'video/mp4'})});this.onstop?.();}
}
const document={body:{append(){}},getElementById:id=>nodes.get(id),createElement:tag=>new Element(tag),addEventListener(){}};
const sandbox={window,document,navigator:{},MediaRecorder:MediaRecorderMock,MediaStream:Stream,Blob,URL,Date,Math,Float32Array,requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout(){}};
vm.createContext(sandbox);
nodes.get('capture-audio-source').value='deck';nodes.get('capture-stems').checked=true;nodes.get('capture-safety').checked=true;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/overtake/aftertime_oracle/capture.js'),'utf8'),sandbox,{filename:'capture.js'});
(async()=>{
  await nodes.get('record-toggle').listeners.click();
  assert.equal(captureRate,30,'capture runs at 30 fps');
  assert.equal(audioSourceInput,sourceStream,'selected file deck is the recording source');
  assert.equal(compressorNode.threshold.value,-2,'recording peak safety is configured');
  assert.equal(compressorNode.ratio.value,20,'recording peaks receive strong ratio compression');
  const [stemVideo,combined]=recorders;
  assert.equal(stemVideo.stream.getVideoTracks().length,1,'separate video stem contains Stargate');
  assert.equal(stemVideo.stream.getAudioTracks().length,0,'separate video stem contains no audio');
  assert.equal(combined.stream.getVideoTracks().length,1,'combined MP4 contains exactly the Stargate canvas video');
  assert.equal(combined.stream.getVideoTracks()[0].id,'stargate-canvas','Move/UI screen and cursor cannot enter MP4 video');
  assert.equal(combined.stream.getAudioTracks().length,1,'combined MP4 contains one selected stereo audio track');
  assert.equal(combined.stream.getAudioTracks()[0].id,'record-peak-safe-clone','MP4 uses the recording-only safety output');
  assert.equal(stemVideo.stream.getAudioTracks().length,0,'ZIP video stem stays visualizer-only');
  await combined.onstop();
  assert.match(nodes.get('capture-status').textContent,/CAPTURE READY/,'stopping recording opens the save flow');
  assert.equal(sourceAudio.stopped,false,'ending a capture does not stop the File Deck playback source');
  assert.match(nodes.get('record-toggle').textContent,/RECORD MP4/,'record control returns to ready state');
  console.log('MP4 canvas-only video, selected audio, peak safety, stems and save flow passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
