const fs = require('node:fs');
const assert = require('node:assert/strict');

const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/overtake/aftertime_oracle/ui.js'), 'utf8');

assert.match(source, /const MOVE_DISPLAY_MODES=\['MASTER SCOPE','WAVE ART','ARCHIVE','FIELD LIVE','DANCE CLOCK'\]/);
assert.match(source, /const MOVE_DISPLAY_FORMS=\['ASTROLABE','HOURGLASS','CAMERA','TESLA COIL','SKELETON','INSTRUMENT','ALIEN GLYPH','ORBIT'\]/);
assert.match(source, /const MOVE_DANCE_FORMS=\['CIRCLE','CLASSICAL','FLAMENCO','GINGA','BREAKING','HOUSE','PARTNER','MECHANICAL'\]/);
assert.match(source, /else if\(page===DISPLAY_PAGE\)drawDisplaySettings\(\)/);
assert.match(source, /if\(page===5\)drawScope\(\)/);
assert.match(source, /if\(page===5\|\|page===DISPLAY_PAGE\)/);
for (const setting of [
  'moveDisplayMode=(moveDisplayMode+step+MOVE_DISPLAY_MODES.length)%MOVE_DISPLAY_MODES.length',
  'moveDisplayStyle=(moveDisplayStyle+step+MOVE_DISPLAY_FORMS.length)%MOVE_DISPLAY_FORMS.length',
  'moveDisplayAmount=clamp01',
  'moveDisplayMotion=clamp01',
  'moveDisplayTrace=clamp01',
  'moveDisplayStrobe=clamp01',
  'moveDisplayTrail=clamp01',
  'masterVisualLink=!masterVisualLink',
]) assert.ok(source.includes(setting), `missing Move display setting: ${setting}`);
assert.match(source, /function drawMoveArchive\(\)/);
assert.match(source, /function drawMoveDance\(\)/);
assert.match(source, /else if\(moveDisplayMode===4\)drawMoveDance\(\)/);
assert.match(source, /function drawMoveArt\(/);
assert.match(source, /function drawVisualField\(/);
assert.match(source, /else drawVisualField\(3,14,122,36,visualFieldForm\(false\)/);
assert.match(source, /function drawStartupField\(t,phase\)/);
assert.match(source, /drawStartupField\(t,phase\)/);
assert.match(source, /startupVisualSeed=\(Date\.now\(\)\^Math\.imul\(Number\(values\.scene\|\|0\)\+1/);
assert.match(source, /startupVisual:true/);
assert.match(source, /K5 BOOT FIELD /);
assert.match(source, /if\(knob===4\)uiSettings\.startupVisual=d>0/);
assert.match(source, /masterVisualLink\?[^:]+K8 LINK ON/);
for (const label of ['K1 MODE  K2 FORM','K3 AMT   K4 MOTION','K5 TRACE K6 STROBE','K7 TRAIL K8 LINK ON']) {
  assert.ok(source.includes(label), `missing visible encoder labels: ${label}`);
}

console.log('Move display, live visualizer field and startup visual randomizer source checks passed');
