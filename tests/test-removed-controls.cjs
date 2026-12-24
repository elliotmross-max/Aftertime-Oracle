const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
for(const file of ['web_ui.html',...fs.readdirSync(root).filter(f=>/\.(js|css)$/.test(f))]){
 const text=fs.readFileSync(path.join(root,file),'utf8');
 assert(!/Find synth parameter|Cockpit skins/i.test(text),file+' contains retired UI');
}
console.log('Retired search and cockpit skin controls absent');
