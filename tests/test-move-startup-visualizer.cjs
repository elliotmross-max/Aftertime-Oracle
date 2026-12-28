const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync('src/overtake/aftertime_oracle/ui.js', 'utf8');
const start = source.indexOf('const BOOT_VISUAL_FORMS=');
const end = source.indexOf('function drawStartup(){', start);
assert.ok(start >= 0 && end > start, 'startup visualizer helpers are present');

function context(seed = 0x4a17) {
  const pixels = new Set();
  const target = {
    pixels,
    values: {scene: 6, vfx_mode: .4, orbit_shape: .6, motion: .72, warp: .43,
      intensity: .62, brightness: .7, vfx_amount: .8},
    uiSettings: {startupVisual: true},
    startupVisualSeed: seed,
    set_pixel(x, y, value) { if (value) pixels.add(`${x},${y}`); },
  };
  vm.runInNewContext(source.slice(start, end) +
    '\nthis.api={startupHash,visualFieldForm,drawVisualField,drawStartupField};', target);
  return target;
}

const base = context();
assert.equal(base.api.visualFieldForm(true), base.api.visualFieldForm(true),
  'one boot selects a stable visual motif');
assert.ok(base.api.visualFieldForm(true) >= 0 && base.api.visualFieldForm(true) < 6);
assert.notEqual(base.api.startupHash(4), context(0x22c1).api.startupHash(4),
  'a different boot seed changes the startup field');

const fingerprints = new Set();
for (let form = 0; form < 6; form++) {
  const c = context(0x4a17 + form * 1709);
  c.api.drawVisualField(3, 9, 122, 43, form, 2.5, .78, form * 29);
  assert.ok(c.pixels.size > 25, `visual motif ${form} draws enough marks to read`);
  for (const point of c.pixels) {
    const [x, y] = point.split(',').map(Number);
    assert.ok(x >= 3 && x < 125 && y >= 9 && y < 52,
      `motif ${form} stays inside its drawing field`);
  }
  fingerprints.add([...c.pixels].sort().join(';'));
}
assert.equal(fingerprints.size, 6, 'six visual motifs have visibly different raster patterns');

base.api.drawStartupField(.4, 9);
assert.ok(base.pixels.size > 25, 'startup screen gets an active visualizer field');
base.pixels.clear();
base.uiSettings.startupVisual = false;
base.api.drawStartupField(.4, 9);
assert.equal(base.pixels.size, 0, 'startup field can be disabled without disabling the logo animation');

console.log('Move startup visualizer randomizer: seeded motifs, bounds, and disable control passed');
