#!/usr/bin/env node
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { commandExists, die, run } from './lib/exec.ts';

const root = process.cwd();
const source = 'src/overtake/aftertime_oracle';
const buildDir = 'build/overtake';
const distDir = 'dist/aftertime-oracle';
const compiler = 'aarch64-linux-gnu-gcc';
const compilerArgs = [
  '-std=c11', '-O3', '-Wall', '-Wextra', '-Werror',
  '-pthread', '-march=armv8-a', '-mtune=cortex-a72', '-fPIC', '-shared',
  '-Ivendor', `${source}/dsp/aftertime_oracle_dsp.c`, `${source}/dsp/gematria_reverb.c`, `${source}/dsp/moonivibe.c`, '-lm', '-o', `${buildDir}/dsp.so`
];

async function compile(): Promise<void> {
  if (await commandExists(compiler)) {
    await run(compiler, compilerArgs, { cwd: root });
    return;
  }
  if (await commandExists('zig')) {
    await run('zig', ['cc', '-target', 'aarch64-linux-gnu', ...compilerArgs.filter(arg => !arg.startsWith('-mtune=') && !arg.startsWith('-march=')), '-lm'], {
      cwd: root,
      env: { ...process.env, ZIG_GLOBAL_CACHE_DIR: process.env.ZIG_GLOBAL_CACHE_DIR || `${root}/build/zig-cache-global`, ZIG_LOCAL_CACHE_DIR: process.env.ZIG_LOCAL_CACHE_DIR || `${root}/build/zig-cache-local` }
    });
    return;
  }
  if (!(await commandExists('docker'))) die(`Need ${compiler} or Docker to cross-compile the Move DSP.`);
  const dockerfile = 'scripts/Dockerfile';
  const image = 'aftertime-overtake-cross:local';
  const inspected = await run('docker', ['image', 'inspect', image], { cwd: root, allowFailure: true, capture: true });
  if (inspected.status !== 0) await run('docker', ['build', '-t', image, '-f', dockerfile, '.'], { cwd: root });
  await run('docker', ['run', '--rm', '-v', `${root}:/build`, '-w', '/build', image, compiler, ...compilerArgs], { cwd: root });
}

async function main(): Promise<void> {
  await mkdir(buildDir, { recursive: true });
  await compile();
  await mkdir(distDir, { recursive: true });
  for (const file of ['module.json', 'ui.js', 'web_ui.html', 'remote-studio.css', 'remote-studio.js', 'manual.html', 'manual.pdf', 'environment-library.js', 'video-modes.js', 'field-textures.js', 'field-presence.js', 'field-playlist.js', 'field-palettes.js', 'palette-fade.js', 'film-finish.js', 'video-midi-map.js', 'global-video-fx.js', 'video-fx-shader.js', 'field-world.js', 'field-anomalies.js', 'earth-coastlines.js', 'scale-catalog.js', 'performance-banks.js', 'performance-fx.js', 'mastering-ui.js', 'scope-visual.js', 'capture-zip.js', 'flight-console.js', 'move-mirror.js', 'field-shapes.js', 'signal-lab.js', 'film-lab.js', 'master-fx.js', 'master-mod.js', 'field-atlas.js', 'field-weather.js', 'field-synthesis.js', 'preset-library.js', 'modulation.js', 'capture.js', 'file-deck.js', 'text-overlay.js', 'field-touch.js', 'field-action-fx.js', 'key-layouts.js', 'synth-editor.js', 'spectral-editor.js', 'visual-automation.js', 'clip-follow.js', 'field-transition.js', 'visual-clips.js', 'post-fx.js', 'world-locations.js', 'time-travel.js', 'startup-library.js', 'workspace-layout.js', 'workspace-layout.css', 'boot-effects.js', 'video-mod-matrix.js', 'parameter-pages.js', 'live-locks.js', 'akwf-names.js', 'boot-identity.js', 'moongriffin-mark.png', 'stargate-pages.js', 'info-view.js', 'sidechain.js', 'track-inserts.js', 'drum-browser.js', 'projection-lab.js', 'oracle-returns-ui.js', 'morph-studio.js', 'morph-tonal.js']) {
    await copyFile(`${source}/${file}`, `${distDir}/${file}`);
  }
  await copyFile(`${source}/tools/aftertime-relay.mjs`, `${distDir}/aftertime-relay.mjs`);
  await copyFile(`${buildDir}/dsp.so`, `${distDir}/dsp.so`);
  await copyFile(`${source}/dsp/AKWF-NOTICE.txt`, `${distDir}/AKWF-NOTICE.txt`);
  await copyFile(`${source}/dsp/GEMATRIA-LICENSE.txt`, `${distDir}/GEMATRIA-LICENSE.txt`);
  await copyFile(`${source}/dsp/MOONIVIBE-GEMATRIA-LICENSE.txt`, `${distDir}/MOONIVIBE-GEMATRIA-LICENSE.txt`);
  await run('tar', ['-czf', 'aftertime-oracle-module.tar.gz', 'aftertime-oracle'], { cwd: 'dist', env: { ...process.env, COPYFILE_DISABLE: '1' } });
  if (await commandExists('file')) {
    const result = await run('file', [`${distDir}/dsp.so`], { cwd: root, capture: true });
    console.log(result.stdout.trim());
  }
  console.log(`packaged ${distDir} and dist/aftertime-oracle-module.tar.gz`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
