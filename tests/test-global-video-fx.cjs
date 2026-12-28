const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Element {
  constructor(tag) { this.tagName = tag; this.children = []; this.listeners = {}; this.value = ''; }
  append(...items) { this.children.push(...items); }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
}
const document = { createElement: tag => new Element(tag), activeElement: null };
const window = {};
const source = fs.readFileSync('src/overtake/aftertime_oracle/global-video-fx.js', 'utf8');
vm.runInNewContext(source, { window, document, Math, Number, String });

assert.equal(window.aftertimeGlobalFx.modes.length, 44, 'the complete shader effect range is exposed');
assert.equal(window.aftertimeGlobalFx.modes[42], 'PSYCHEDELIC OVERDRIVE');
assert.equal(window.aftertimeGlobalFx.modes[43], 'VIEWMASTER STEREO REEL');
assert.match(fs.readFileSync('src/overtake/aftertime_oracle/video-fx-shader.js', 'utf8'), /else if\(mode==42\)/);
assert.match(fs.readFileSync('src/overtake/aftertime_oracle/video-fx-shader.js', 'utf8'), /else if\(mode==43\)/);

const root = new Element('div'), values = {}, sent = [];
window.aftertimeGlobalFx.mount(root, values, (key, value) => sent.push([key, value]));
const presetSelect = root.children[0].children[0];
const loadButton = root.children[1];
assert.equal(root.children[2].children[0].children[0].children.length, 44, 'all effects are available in the selector');
presetSelect.value = '14'; // PSYCHEDELIC OVERDRIVE
loadButton.onclick();
assert.equal(Math.round(values.vfx_mode * 43), 42);
assert.equal(values.vfx_amount, .9);
assert.equal(values.vfx_react, .72);
assert.equal(sent.length, 8, 'loading a preset sends the complete FX bank');
console.log('global video FX: complete mode bank and psychedelic preset passed');
