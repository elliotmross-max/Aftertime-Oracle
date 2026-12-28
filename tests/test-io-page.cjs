const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../docs/oracle-site');
const io=fs.readFileSync(path.join(root,'io.html'),'utf8');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
const studio=fs.readFileSync(path.join(__dirname,'../src/overtake/aftertime_oracle/remote-studio.js'),'utf8');
for(const text of ['SCHWUNG LIVE MIX','COMPUTER AUDIO INPUT','FILE DECK','LOCATION AMBIENCE','RECORD MP4','SAVE STILL','MASTER OUT','Install an Overtake archive'])
 assert(io.toLowerCase().includes(text.toLowerCase()),`IO page documents ${text}`);
assert(index.includes('href="io.html"'),'site landing page links to the IO page');
assert(!io.includes('OBS'),'capture workflow does not require OBS');
assert.match(studio,/id:'sampler',label:'SAMPLER',pages:\[\['sampler','SAMPLE RACK'\],\['audioin','AUDIO IN'\],\['deck','FILE DECK'\]/,'Sampler and Audio In are separate pages in the sampler work area');
assert.match(studio,/id:'synth',label:'SYNTH',pages:\[\['play','TRACKS \/ SESSION'\],\['synth','SYNTH \/ DRUM ENGINE'\]/,'Synth and drum controls stay in the same work area');
assert.doesNotMatch(studio,/\{id:'drum',label:'DRUM'/,'drums do not have a separate top-level work area');
assert.match(studio,/Capture up to 8 seconds into a pad on any selected instrument track/,'Audio In can record into the sampler rack');
assert.match(studio,/Capture the Move input into the selected track’s loop buffer/,'Audio In can also feed a track looper');
console.log('Audio/video/install IO, sampler placement and separate input routing passed');
