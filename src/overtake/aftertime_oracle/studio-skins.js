/* Selectable Remote Studio facades. These are CSS-only so changing a skin
   does not restart DSP, reload a patch, or add work to the audio thread. */
(() => {
  'use strict';
  if (document.body.classList.contains('capture-mode')) return;
  const header = document.querySelector('.header-actions');
  if (!header || header.querySelector('.studio-skin-control')) return;

  const skins = [
    ['obsidian', 'OBSIDIAN CONSOLE'],
    ['amber-crt', 'AMBER CRT'],
    ['tape-deck', 'TAPE DECK'],
    ['bismuth', 'BISMUTH BRIDGE'],
    ['liquid-light', 'LIQUID LIGHT'],
    ['deep-space', 'DEEP SPACE'],
    ['dub-console', 'DUB CONSOLE'],
    ['vector-blueprint', 'VECTOR BLUEPRINT'],
    ['clockwork-matrix', 'CLOCKWORK MATRIX'],
    ['archive-folio', 'ARCHIVE FOLIO'],
    ['subway-yard', 'SUBWAY YARD'],
    ['dance-floor', 'DANCE FLOOR'],
    ['ink-stone', 'INK / STONE']
  ];
  const valid = new Set(skins.map(([id]) => id));
  const control = document.createElement('div');
  control.className = 'studio-skin-control';
  const label = document.createElement('label');
  label.textContent = 'SKIN';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Remote Studio skin');
  for (const [id, name] of skins) {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = name;
    select.append(option);
  }
  label.append(select);
  const brightnessLabel = document.createElement('label');
  brightnessLabel.className = 'studio-brightness-control';
  brightnessLabel.textContent = 'BRIGHT';
  const brightness = document.createElement('input');
  brightness.type = 'range'; brightness.min = '75'; brightness.max = '125'; brightness.step = '5';
  brightness.setAttribute('aria-label', 'Remote Studio interface brightness');
  brightnessLabel.append(brightness);
  control.append(label, brightnessLabel);

  let current = 'obsidian';
  let currentBrightness = 100;
  let baseColors = null;
  try {
    const saved = localStorage.getItem('aftertime-remote-skin-v1');
    if (valid.has(saved)) current = saved;
    const savedBrightness = Number(localStorage.getItem('aftertime-remote-brightness-v1'));
    if (Number.isFinite(savedBrightness) && savedBrightness >= 75 && savedBrightness <= 125) currentBrightness = savedBrightness;
  } catch (_) {}
  function apply(id) {
    if (!valid.has(id)) id = 'obsidian';
    current = id;
    document.body.dataset.oracleSkin = id;
    select.value = id;
    for (const key of ['--bg','--panel','--line','--ink','--muted','--cyan','--amber']) document.body.style.removeProperty(key);
    baseColors = readThemeColors();
    applyBrightness(currentBrightness);
  }
  function readThemeColors() {
    try {
      const style = window.getComputedStyle(document.body);
      return ['--bg','--panel','--line','--ink','--muted','--cyan','--amber']
        .map(key => [key, style.getPropertyValue(key).trim()]);
    } catch (_) { return []; }
  }
  function mixColor(color, brightness) {
    const match = color.match(/^rgba?\(([^)]+)\)$/i);
    if (!match) return color;
    const rgb = match[1].split(',').slice(0,3).map(Number);
    if (rgb.length !== 3 || rgb.some(value => !Number.isFinite(value))) return color;
    const amount = Math.min(1, Math.abs(brightness - 100) / 100);
    const target = brightness > 100 ? 255 : 0;
    return 'rgb(' + rgb.map(value => Math.round(value + (target - value) * amount)).join(' ') + ')';
  }
  function applyBrightness(value) {
    currentBrightness = Math.max(75, Math.min(125, Number(value) || 100));
    brightness.value = String(currentBrightness);
    if (!baseColors) baseColors = readThemeColors();
    for (const [key, color] of baseColors) document.body.style.setProperty(key, mixColor(color, currentBrightness));
  }
  select.addEventListener('change', () => {
    apply(select.value);
    try { localStorage.setItem('aftertime-remote-skin-v1', current); } catch (_) {}
  });
  brightness.addEventListener('input', () => applyBrightness(brightness.value));
  brightness.addEventListener('change', () => {
    try { localStorage.setItem('aftertime-remote-brightness-v1', String(currentBrightness)); } catch (_) {}
  });
  apply(current);
  header.prepend(control);
  window.aftertimeStudioSkins = { skins: skins.map(([id, name]) => ({id, name})), apply, applyBrightness };
})();
