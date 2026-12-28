const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');

const root=path.join(__dirname,'..');
const cli=path.join(root,'scripts/audio-audit.cjs');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'aftertime-spectrum-test-'));
const sampleRate=44100;
function makeWav(file,samples){
  const dataBytes=samples.length*4,header=Buffer.alloc(44);
  header.write('RIFF',0);header.writeUInt32LE(36+dataBytes,4);header.write('WAVE',8);header.write('fmt ',12);header.writeUInt32LE(16,16);
  header.writeUInt16LE(1,20);header.writeUInt16LE(2,22);header.writeUInt32LE(sampleRate,24);header.writeUInt32LE(sampleRate*4,28);
  header.writeUInt16LE(4,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(dataBytes,40);
  const data=Buffer.alloc(dataBytes);for(let i=0;i<samples.length;i++){const value=Math.max(-32768,Math.min(32767,Math.round(samples[i]*32767)));data.writeInt16LE(value,i*4);data.writeInt16LE(value,i*4+2);}
  fs.writeFileSync(file,Buffer.concat([header,data]));
}
function analyze(name,samples){
  const wav=path.join(temp,`${name}.wav`),out=path.join(temp,name);makeWav(wav,samples);
  const result=spawnSync(process.execPath,[cli,'analyze',wav,'--out',out],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.stdout);
  return {summary:JSON.parse(fs.readFileSync(path.join(out,'summary.json'),'utf8')),csv:fs.readFileSync(path.join(out,'spectrum.csv'),'utf8').trim().split(/\r?\n/).slice(1)};
}
function near(actual,expected,tolerance,label){assert.ok(Math.abs(actual-expected)<=tolerance,`${label}: expected ${expected} ± ${tolerance}, got ${actual}`);}
try{
  const sineAmp=10**(-12/20),sine=Array.from({length:sampleRate*2},(_,i)=>sineAmp*Math.sin(2*Math.PI*1000*i/sampleRate));
  const sineResult=analyze('sine-1k-minus12',sine),s=sineResult.summary;
  near(s.peakDbfs,-12,.03,'1 kHz sine peak');near(s.rmsDbfs,-15.0103,.04,'1 kHz sine RMS');
  near(s.dominantBandCenterHz,1000,20,'1 kHz strongest-band frequency');near(s.dominantBandDbfs,s.rmsDbfs,.08,'1 kHz strongest-band level');
  near(s.spectralRmsDbfs,s.rmsDbfs,.08,'1 kHz integrated spectrum level');

  let seed=7;const noise=Array.from({length:sampleRate*2},()=>{seed=(1664525*seed+1013904223)>>>0;return seed/0x100000000*2-1;});
  const noiseRms=Math.sqrt(noise.reduce((sum,x)=>sum+x*x,0)/noise.length),noiseScale=10**(-18/20)/noiseRms;
  const noiseResult=analyze('white-noise-minus18',noise.map(x=>x*noiseScale));
  near(noiseResult.summary.rmsDbfs,-18,.04,'white-noise RMS');near(noiseResult.summary.spectralRmsDbfs,-18,.12,'white-noise integrated spectrum level');
  assert.ok(noiseResult.summary.dominantBandDbfs < -24 && noiseResult.summary.dominantBandDbfs > -37,'white noise band level is plausible for one narrow band');

  const duration=4,sweep=Array.from({length:sampleRate*duration},(_,i)=>{
    const t=i/sampleRate,f0=40,f1=18000,ratio=f1/f0;
    const phase=2*Math.PI*f0*duration/Math.log(ratio)*(Math.pow(ratio,t/duration)-1);
    return 10**(-20/20)*Math.sin(phase);
  });
  const sweepResult=analyze('log-sweep-minus20',sweep),sw=sweepResult.summary;
  near(sw.peakDbfs,-20,.04,'log-sweep peak');near(sw.spectralRmsDbfs,sw.rmsDbfs,.12,'log-sweep integrated spectrum level');
  for(const target of [1.5,2.5,3.5]){
    const rows=sweepResult.csv.map(line=>line.split(','));
    const times=[...new Set(rows.map(row=>row[0]))].map(Number);
    const time=times.reduce((best,t)=>Math.abs(t+2048/sampleRate-target)<Math.abs(best+2048/sampleRate-target)?t:best,times[0]);
    const frame=rows.filter(row=>Number(row[0])===time).reduce((best,row)=>Number(row[2])>Number(best[2])?row:best);
    const centerTime=time+2048/sampleRate,expected=40*Math.pow(18000/40,centerTime/duration),measured=Number(frame[1]);
    assert.ok(Math.abs(Math.log(measured/expected))<.14,`sweep frequency at ${target}s: expected ${expected.toFixed(0)} Hz, got ${measured.toFixed(0)} Hz`);
  }
  console.log('Audio spectrum sine, white-noise and sweep calibration passed.');
}finally{fs.rmSync(temp,{recursive:true,force:true});}
