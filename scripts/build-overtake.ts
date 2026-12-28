#!/usr/bin/env node
import { copyFile, mkdir, cp, readFile, writeFile, readdir, unlink } from 'node:fs/promises';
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
async function compile(args: string[]): Promise<void> {
  if (await commandExists(compiler)) {
    await run(compiler, args, { cwd: root });
    return;
  }
  if (await commandExists('zig')) {
    await run('zig', ['cc', '-target', 'aarch64-linux-gnu', ...args.filter(arg => !arg.startsWith('-mtune=') && !arg.startsWith('-march=')), '-lm'], {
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
  await run('docker', ['run', '--rm', '-v', `${root}:/build`, '-w', '/build', image, compiler, ...args], { cwd: root });
}

async function main(): Promise<void> {
  await run('node', ['scripts/build-factory-voices.cjs'], { cwd: root });
  await mkdir(buildDir, { recursive: true });
  await compile(compilerArgs);
  await compile(['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-pthread', `${source}/tools/aftertime-server.c`, '-o', `${buildDir}/aftertime-server`]);
  await compile(['-DORACLE_VISUAL_ONLY', ...compilerArgs.map(arg =>
    arg === `${source}/dsp/aftertime_oracle_dsp.c` ? `${source}/dsp/oracle_mix_host.c` :
    arg === `${buildDir}/dsp.so` ? `${buildDir}/visual-only.so` : arg)]);
  await mkdir(distDir, { recursive: true });
  // Remove the retired stylesheet from prior generated builds.
  for (const dir of [distDir, 'dist/aftertime-stargate']) {
    await unlink(`${dir}/cockpit-skins.css`).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
  for (const file of ['module.json', 'ui.js', 'web_ui.html', 'remote-studio.css', 'remote-studio.js', 'manual.html', 'manual.pdf', 'environment-library.js', 'video-modes.js', 'field-textures.js', 'field-presence.js', 'field-playlist.js', 'field-palettes.js', 'palette-fade.js', 'film-finish.js', 'video-midi-map.js', 'global-video-fx.js', 'video-fx-shader.js', 'cinematic-world.js', 'field-world.js', 'field-anomalies.js', 'earth-coastlines.js', 'scale-catalog.js', 'performance-banks.js', 'performance-fx.js', 'browser-performance-audio.js', 'mastering-ui.js', 'scope-visual.js', 'capture-zip.js', 'flight-console.js', 'move-mirror.js', 'field-shapes.js', 'signal-lab.js', 'film-lab.js', 'master-fx.js', 'master-mod.js', 'field-atlas.js', 'field-weather.js', 'field-synthesis.js', 'preset-library.js', 'modulation.js', 'capture.js', 'file-deck.js', 'text-overlay.js', 'signage.js', 'field-touch.js', 'touch-brushes.js', 'touch-presets.js', 'field-action-fx.js', 'web-video.js', 'spectral-visuals.js', 'key-layouts.js', 'synth-editor.js', 'spectral-editor.js', 'visual-automation.js', 'clip-follow.js', 'field-transition.js', 'visual-clips.js', 'post-fx.js', 'world-locations.js', 'time-travel.js', 'startup-library.js', 'workspace-layout.js', 'workspace-layout.css', 'boot-effects.js', 'visual-evolution.js', 'audio-motion.js', 'video-mod-matrix.js', 'parameter-pages.js', 'live-locks.js', 'akwf-names.js', 'boot-identity.js', 'moongriffin-mark.png', 'stargate-pages.js', 'info-view.js', 'instrument-popouts.js', 'instrument-popouts.css', 'sidechain.js', 'track-inserts.js', 'drum-browser.js', 'drum-samples-ui.js', 'projection-lab.js', 'oracle-returns-ui.js', 'morph-studio.js', 'morph-tonal.js']) {
    await copyFile(`${source}/${file}`, `${distDir}/${file}`);
  }
  // Include browser assets added by the module, including their local imports.
  for (const file of await readdir(source)) {
    if (/\.(js|css)$/.test(file)) await copyFile(`${source}/${file}`, `${distDir}/${file}`);
  }
  const manifest = JSON.parse(await readFile(`${distDir}/module.json`, 'utf8')) as { version: string };
  const ui = await readFile(`${distDir}/ui.js`, 'utf8');
  if (!ui.includes("const BUILD_VERSION='__ORACLE_BUILD_VERSION__';")) {
    die('Could not inject the module version into the Move startup display.');
  }
  await writeFile(`${distDir}/ui.js`, ui.replace("const BUILD_VERSION='__ORACLE_BUILD_VERSION__';", `const BUILD_VERSION=${JSON.stringify(manifest.version)};`));
  await copyFile(`${source}/tools/aftertime-relay.mjs`, `${distDir}/aftertime-relay.mjs`);
  await copyFile(`${buildDir}/aftertime-server`, `${distDir}/aftertime-server`);
  await copyFile(`${buildDir}/dsp.so`, `${distDir}/dsp.so`);
  await copyFile(`${source}/dsp/AKWF-NOTICE.txt`, `${distDir}/AKWF-NOTICE.txt`);
  await copyFile(`${source}/dsp/GEMATRIA-LICENSE.txt`, `${distDir}/GEMATRIA-LICENSE.txt`);
  await copyFile(`${source}/dsp/MOONIVIBE-GEMATRIA-LICENSE.txt`, `${distDir}/MOONIVIBE-GEMATRIA-LICENSE.txt`);
  await run('tar', ['-czf', 'aftertime-oracle-module.tar.gz', 'aftertime-oracle'], { cwd: 'dist', env: { ...process.env, COPYFILE_DISABLE: '1' } });
  // The visual-only overtake uses an end-of-chain FX entry point and the same browser renderer.
  const visualDir = 'dist/aftertime-stargate';
  await cp(distDir, visualDir, { recursive: true });
  for (const file of ['module.json', 'visual-only-ui.js', 'visual-only.css']) {
    await copyFile(`src/overtake/aftertime_stargate/${file}`, `${visualDir}/${file}`);
  }
  await copyFile(`${buildDir}/visual-only.so`, `${visualDir}/visual-only.so`);
  const html = await readFile(`${visualDir}/web_ui.html`, 'utf8');
  await writeFile(`${visualDir}/web_ui.html`, html
    .replace('<body class="preview-pinned">', '<body class="preview-pinned visual-only">')
    .replace('</head>', '<link rel="stylesheet" href="./visual-only.css"></head>'));
  await run('tar', ['-czf', 'aftertime-stargate-module.tar.gz', 'aftertime-stargate'], { cwd: 'dist', env: { ...process.env, COPYFILE_DISABLE: '1' } });
  if (await commandExists('file')) {
    const result = await run('file', [`${distDir}/dsp.so`], { cwd: root, capture: true });
    console.log(result.stdout.trim());
  }
  console.log(`packaged ${distDir} and dist/aftertime-oracle-module.tar.gz`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
