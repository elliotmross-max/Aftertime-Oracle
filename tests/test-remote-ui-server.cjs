const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const source = path.join(root, 'src/overtake/aftertime_oracle/tools/aftertime-server.c');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'oracle-remote-ui-'));
const binary = path.join(temp, 'aftertime-server');
const compile = spawnSync('cc', ['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-pthread', source, '-o', binary], { encoding: 'utf8' });
assert.equal(compile.status, 0, `Remote UI server compiles on the test host\n${compile.stdout}\n${compile.stderr}`);

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve(server.address().port);
    });
  });
}
function request(port, pathName, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: pathName, headers: { Host: `move.local:${port}`, ...headers } }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    req.end();
  });
}
async function waitForProxy(proc, port) {
  let errorText = '';
  proc.stderr.on('data', d => { errorText += d; });
  for (let attempt = 0; attempt < 40; attempt++) {
    if (proc.exitCode !== null) throw new Error(`server exited ${proc.exitCode}: ${errorText}`);
    try {
      const response = await request(port, '/__aftertime/health');
      if (response.status === 200) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error(`server did not start: ${errorText}`);
}
async function test() {
  let upstreamRequest;
  const upstream = http.createServer((req, res) => {
    upstreamRequest = { host: req.headers.host, origin: req.headers.origin, cookie: req.headers.cookie, url: req.url };
    if (req.url === '/echo') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(upstreamRequest));
      return;
    }
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('manager asset');
  });
  let upgradedRequest;
  upstream.on('upgrade', (req, socket) => {
    upgradedRequest = { host: req.headers.host, origin: req.headers.origin, cookie: req.headers.cookie };
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n');
    socket.on('data', data => socket.write(data));
  });
  const upstreamPort = await listen(upstream);
  const proxyPort = await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const port = probe.address().port;
      probe.close(() => resolve(port));
    });
  });
  const proc = spawn(binary, [], { env: { ...process.env, AFTERTIME_PORT: String(proxyPort), AFTERTIME_MANAGER_PORT: String(upstreamPort) }, stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    await waitForProxy(proc, proxyPort);
    const health = await request(proxyPort, '/__aftertime/health');
    assert.equal(health.status, 200);
    assert.match(health.body, /"ok":true/);
    const rootPage = await request(proxyPort, '/');
    assert.equal(rootPage.status, 302);
    assert.equal(rootPage.headers.location, '/api/remote-ui/module-assets/aftertime-oracle/web_ui.html?schwungStandalone=1&tool=1');
    const badOrigin = await request(proxyPort, '/echo', { Origin: 'http://evil.example' });
    assert.equal(badOrigin.status, 403, 'proxy rejects cross-origin requests');
    const response = await request(proxyPort, '/echo', { Origin: `http://move.local:${proxyPort}`, Cookie: 'session=kept' });
    assert.equal(response.status, 200);
    const forwarded = JSON.parse(response.body);
    assert.equal(forwarded.host, `move.local:${upstreamPort}`);
    assert.equal(forwarded.origin, `http://move.local:${upstreamPort}`);
    assert.equal(forwarded.cookie, 'session=kept');

    const raw = await new Promise((resolve, reject) => {
      const socket = net.connect(proxyPort, '127.0.0.1');
      let received = '';
      let sentPing = false;
      const timer = setTimeout(() => { socket.destroy(); reject(new Error(`websocket proxy timeout: ${received}`)); }, 3000);
      socket.on('connect', () => socket.write([
        'GET /ws/remote-ui HTTP/1.1', `Host: move.local:${proxyPort}`, 'Connection: Upgrade', 'Upgrade: websocket',
        `Origin: http://move.local:${proxyPort}`, 'Cookie: session=kept', 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Version: 13', '', ''
      ].join('\r\n')));
      socket.on('data', chunk => {
        received += chunk.toString('latin1');
        if (!sentPing && received.includes('\r\n\r\n')) {
          sentPing = true;
          socket.write('PING-FRAME');
        }
        if (received.includes('PING-FRAME')) {
          clearTimeout(timer);
          socket.end();
          resolve(received);
        }
      });
      socket.on('error', reject);
    });
    assert.match(raw, /^HTTP\/1\.1 101 Switching Protocols/);
    assert.ok(upgradedRequest, 'websocket reached Manager');
    assert.equal(upgradedRequest.origin, `http://move.local:${upstreamPort}`);
    assert.equal(upgradedRequest.cookie, 'session=kept');
    console.log('Move-local Remote Studio server: direct landing, Manager proxy, same-origin guard and WebSocket round trip passed');
  } finally {
    proc.kill('SIGTERM');
    await new Promise(resolve => proc.once('exit', resolve));
    await new Promise(resolve => upstream.close(resolve));
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

test().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
