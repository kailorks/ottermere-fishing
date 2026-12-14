// Renders the game's own screenshot scenes in headless Chrome and saves them under screenshots/.
// Usage: node tools/shoot.mjs            (reads shots.json)
//        SHOTS_FILE=x.json SHOTS_OUT=dir node tools/shoot.mjs
// Each scene is game/index.html?shot=<name>&seed=<n>; the page sets window.__shotReady once it has painted.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';

const root = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const shotsFile = process.env.SHOTS_FILE || join(root, 'shots.json');
const outDir = process.env.SHOTS_OUT || join(root, 'screenshots');
const W = Number(process.env.SHOT_W || 1280);
const H = Number(process.env.SHOT_H || 800);
const MAX_BYTES = 256 * 1024 - 512;

const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

function serve() {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = join(root, path);
    if (!file.startsWith(root) || !existsSync(file)) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

async function cdpConnect(port) {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Chrome did not open a debugging port');
}

function client(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const waiting = new Map();
  const listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && waiting.has(msg.id)) {
      const { ok, fail } = waiting.get(msg.id);
      waiting.delete(msg.id);
      msg.error ? fail(new Error(msg.error.message)) : ok(msg.result);
    } else if (msg.method) listeners.forEach((f) => f(msg));
  };
  return new Promise((ready) => {
    ws.onopen = () =>
      ready({
        send: (method, params = {}) =>
          new Promise((ok, fail) => {
            const n = ++id;
            waiting.set(n, { ok, fail });
            ws.send(JSON.stringify({ id: n, method, params }));
          }),
        on: (f) => listeners.push(f),
        close: () => ws.close(),
      });
  });
}

async function main() {
  const shots = JSON.parse(readFileSync(shotsFile, 'utf8'));
  mkdirSync(outDir, { recursive: true });
  const server = await serve();
  const httpPort = server.address().port;
  const profile = mkdtempSync(join(tmpdir(), 'otter-shoot-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run',
    '--hide-scrollbars', '--mute-audio', `--window-size=${W},${H}`, '--force-device-scale-factor=1', 'about:blank',
  ], { stdio: 'ignore' });
  const errors = [];
  try {
    const cdp = await client(await cdpConnect(port));
    cdp.on((m) => {
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    });
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    for (const shot of shots) {
      const page = shot.page || 'game/index.html';
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${httpPort}/${page}${shot.query || ''}` });
      let ready = false;
      for (let i = 0; i < 60 && !ready; i++) {
        await new Promise((r) => setTimeout(r, 100));
        const r = await cdp.send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true }).catch(() => null);
        ready = r?.result?.value === true;
      }
      if (!ready) errors.push(`${shot.name}: scene never reported ready`);
      await new Promise((r) => setTimeout(r, 120));
      const png = shot.name.endsWith('.png');
      let quality = Number(shot.quality || 92);
      let data;
      for (;;) {
        const res = await cdp.send('Page.captureScreenshot', png ? { format: 'png' } : { format: 'jpeg', quality });
        data = Buffer.from(res.data, 'base64');
        if (png || data.length <= MAX_BYTES || quality <= 40) break;
        quality -= 3;
      }
      writeFileSync(join(outDir, shot.name), data);
      console.log(`${shot.name}  ${(data.length / 1024).toFixed(1)} KiB${png ? '' : `  q${quality}`}`);
    }
    cdp.close();
  } finally {
    chrome.kill();
    server.close();
    setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} }, 400);
  }
  if (errors.length) {
    console.error('page errors:\n  ' + errors.join('\n  '));
    process.exitCode = 1;
  }
}

main();
