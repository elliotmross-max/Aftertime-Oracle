const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'aftertime-audio-audit-render-'));
try {
  const run = spawnSync(process.execPath, [
    'scripts/audio-audit.cjs', 'render', '--mode', 'all',
    '--kit', '0', '--pad', '0', '--synth', '1', '--fx', '1',
    '--duration', '0.75', '--measure', '1.75', '--gate', '0.40',
    '--out', out,
  ], { encoding: 'utf8', timeout: 30000 });
  assert.equal(run.status, 0, `audio bench render failed:\n${run.stderr}\n${run.stdout}`);
  for (const file of ['kit-000.wav', 'synth-presets.wav', 'fx-01-bypass.wav', 'fx-01-neutral.wav', 'fx-01-active.wav', 'metrics-labeled.csv', 'effect-neutral-null.csv', 'index.html'])
    assert.ok(fs.statSync(path.join(out, file)).size > 44, `${file} was not rendered`);

  const lines = fs.readFileSync(path.join(out, 'metrics.csv'), 'utf8').trim().split(/\r?\n/);
  const rows = lines.slice(1).map(line => line.split(','));
  const byKind = kind => rows.find(row => row[0] === kind);
  for (const kind of ['kit', 'synth', 'fx']) {
    const row = byKind(kind);
    assert.ok(row, `missing ${kind} measurement`);
    assert.ok(Number(row[3]) > -100, `${kind} render was silent; peak=${row[3]} dBFS`);
  }
  const nullRows = fs.readFileSync(path.join(out, 'effect-neutral-null.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
  assert.equal(nullRows.length, 1, 'the selected effect should have one neutral-null measurement');
  const [effectId, maxDiff, diffRms] = nullRows[0].split(',');
  assert.equal(effectId, '1');
  assert.equal(Number(maxDiff), 0, 'a zero-mix insert must be sample-identical to bypass');
  assert.equal(Number(diffRms), -120, 'the neutral-versus-bypass null residual should be at the report floor');
} finally {
  fs.rmSync(out, { recursive: true, force: true });
}
console.log('Audio bench mixed kit→synth→FX render passes without a silent synth-mode transition.');
