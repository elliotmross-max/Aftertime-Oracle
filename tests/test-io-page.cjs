const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../docs/oracle-site');
const io=fs.readFileSync(path.join(root,'io.html'),'utf8');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const text of ['SCHWUNG LIVE MIX','COMPUTER AUDIO INPUT','FILE DECK','LOCATION AMBIENCE','RECORD MP4','SAVE STILL','MASTER OUT','Install an Overtake archive'])
 assert(io.toLowerCase().includes(text.toLowerCase()),`IO page documents ${text}`);
assert(index.includes('href="io.html"'),'site landing page links to the IO page');
assert(!io.includes('OBS'),'capture workflow does not require OBS');
console.log('Audio/video/install IO page and landing link passed');
