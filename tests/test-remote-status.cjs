const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../src/overtake/aftertime_oracle');
const html=fs.readFileSync(path.join(root,'web_ui.html'),'utf8');
const js=fs.readFileSync(path.join(root,'remote-studio.js'),'utf8');
assert(html.includes('NOTE INPUT / WAITING'),'status names its function before notes arrive');
assert(html.includes('Move link state is shown separately'),'status tooltip separates MIDI feedback from link state');
assert(js.includes('`NOTES / ${quality} / ${values.midi_count} VOICE'),'active MIDI feedback describes note count');
assert(!js.includes("'MIDI / WAITING'"),'ambiguous waiting label is removed');
console.log('Remote MIDI status label passed');
