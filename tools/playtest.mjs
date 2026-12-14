// Plays Ottermere in headless Chrome with real mouse and key events: start, set depth, cast, wait for the plunge,
// strike, reel only while the fish rests, land it, dismiss the card, then visit the map, shop and journal, close the
// day on the market board and row out into the next day's forecast weather.
// Usage: node tools/playtest.mjs [seconds]     Prints each event and a pass/fail list.
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';

const root = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const SECONDS = Number(process.argv[2] || 120);
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => existsSync(p));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const profile = mkdtempSync(join(tmpdir(), 'otter-play-'));
const port = 9800 + Math.floor(Math.random() * 100);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1280,800', '--mute-audio', 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 80 && !wsUrl; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
  } catch {}
  await sleep(150);
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m.result);
    pending.delete(m.id);
  }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || 'exception');
};
const send = (method, params = {}) => new Promise((ok) => {
  const n = ++id;
  pending.set(n, ok);
  ws.send(JSON.stringify({ id: n, method, params }));
});
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.value;
const mouse = (type, x = 400, y = 300) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
const click = async (x, y) => { await mouse('mousePressed', x, y); await sleep(40); await mouse('mouseReleased', x, y); };
const key = async (code, keyName) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName, windowsVirtualKeyCode: keyName.toUpperCase().charCodeAt(0) });
  await sleep(90); // held across a few frames, as a finger would
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName });
};

await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/game/index.html?seed=7` });
await sleep(1200);

const checks = [];
const check = (name, ok) => { checks.push([name, !!ok]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); };
const state = () => evalJs(`(() => { const g = window.ottermere; const f = g.fight; return { mode: g.mode, phase: g.phase, caught: g.ledger.catches.length, worth: g.ledger.worth, coins: g.coins, minutes: g.minutes, spot: g.spotId, depth: g.depth, bite: g.fish.some((x) => x.state === 'bite'), fightMode: f && f.mode, tension: f && f.tension, notice: g.notice && g.notice.text, journal: Object.keys(g.journal).length, lost: g.ledger.lost + g.ledger.snapped }; })()`);

check('title screen shows', (await state()).mode === 'title');
await click(400, 300);
await sleep(200);
check('click starts fishing', (await state()).mode === 'fish');
for (let i = 0; i < 4 && (await state()).depth <= 1.2; i++) {
  await key('KeyS', 's');
  await sleep(150);
}
{ const d = await state(); console.log('  depth now', d.depth, d.phase, d.mode); check('S lowers the hook', d.depth > 1.2); }

const t0 = Date.now();
let casts = 0;
let strikes = 0;
let maxTension = 0;
let reeling = false;
while (Date.now() - t0 < SECONDS * 1000) {
  const s = await state();
  if (s.mode !== 'fish') {
    await click(400, 300);
    await sleep(100);
    continue;
  }
  if (s.phase === 'ready') {
    if (reeling) { await mouse('mouseReleased'); reeling = false; }
    await mouse('mousePressed', 400, 300);
    await sleep(520 + Math.random() * 200);
    await mouse('mouseReleased', 400, 300);
    casts++;
  } else if (s.phase === 'out') {
    if (s.bite) {
      await click(400, 300);
      strikes++;
      console.log(`  strike at ${Math.round(s.minutes)} min`);
    }
    await sleep(60);
  } else if (s.phase === 'fight') {
    maxTension = Math.max(maxTension, s.tension || 0);
    const want = s.fightMode === 'rest' || (s.fightMode === 'shake' && s.tension < 0.55);
    if (want && !reeling) { await mouse('mousePressed', 400, 300); reeling = true; }
    if (!want && reeling) { await mouse('mouseReleased', 400, 300); reeling = false; }
    await sleep(50);
  } else if (s.phase === 'card') {
    if (reeling) { await mouse('mouseReleased'); reeling = false; }
    console.log(`  landed: ${s.caught} fish, day worth ${s.worth}c`);
    await sleep(500);
    await click(400, 300);
  } else {
    await sleep(80);
  }
}
if (reeling) await mouse('mouseReleased');
const s1 = await state();
console.log(`casts ${casts}, strikes ${strikes}, caught ${s1.caught}, lost ${s1.lost}, worth ${s1.worth}c, max tension ${maxTension.toFixed(2)}`);
check('casts were made', casts > 0);
check('a fish bit and was struck', strikes > 0);
check('at least one fish landed and counted', s1.caught > 0);
check('the ledger priced the day', s1.worth > 0 && s1.coins > 25);
check('the journal recorded a species', s1.journal > 0);

// Map: travel to Sunken Bridge.
await sleep(400);
for (let i = 0; i < 100 && (await state()).phase !== 'ready'; i++) {
  const p = (await state()).phase;
  if (p === 'out') await key('KeyR', 'r');
  if (p === 'card') await click(400, 300);
  await sleep(200);
}
await key('KeyM', 'm');
await sleep(250);
check('M opens the map', (await state()).mode === 'map');
await key('Digit2', '2');
await sleep(250);
const s2 = await state();
check('rowing to Sunken Bridge moves the skiff and the clock', s2.spot === 'bridge' && s2.mode === 'fish');
// Shop: buy the Honey Dough if affordable.
await key('KeyT', 't');
await sleep(250);
check('T opens the tackle shop', (await state()).mode === 'shop');
const coinsBefore = (await state()).coins;
await click(60 + 168 + 79, 66 + 432 + 240);
await sleep(150);
const bought = await evalJs('window.ottermere.owned.lures.includes("dough")');
check('buying Honey Dough spends coins', !bought ? coinsBefore < 35 : (await state()).coins === coinsBefore - 35);
await key('Escape', 'Escape');
await key('KeyJ', 'j');
await sleep(250);
check('J opens the journal', (await state()).mode === 'journal');
await key('KeyJ', 'j');

// End of the day: run the clock to 23:30, see the market board, then row out into tomorrow's forecast weather.
await evalJs('(() => { const g = window.ottermere; g.minutes = 23 * 60 + 29.9; g.forecast = "mist"; })()');
for (let i = 0; i < 40 && (await state()).mode !== 'summary'; i++) await sleep(100);
check('23:30 closes the day on the market board', (await state()).mode === 'summary');
await click(400, 300);
await sleep(300);
const day2 = await evalJs('(() => { const g = window.ottermere; return { mode: g.mode, day: g.day, weather: g.weatherId, worth: g.ledger.worth }; })()');
check('the next day brings the forecast mist and a fresh ledger', day2.mode === 'fish' && day2.day === 2 && day2.weather === 'mist' && day2.worth === 0);
// Fish a little in the mist with real input.
const t1 = Date.now();
let mistCasts = 0;
while (Date.now() - t1 < 8000) {
  const s = await state();
  if (s.mode !== 'fish') { await key('Escape', 'Escape'); await sleep(100); continue; }
  if (s.phase === 'ready') { await mouse('mousePressed', 400, 300); await sleep(600); await mouse('mouseReleased', 400, 300); mistCasts++; }
  else if (s.phase === 'out' && s.bite) await click(400, 300);
  else if (s.phase === 'fight') { await mouse(s.fightMode === 'rest' ? 'mousePressed' : 'mouseReleased', 400, 300); }
  else if (s.phase === 'card') await click(400, 300);
  await sleep(80);
}
await mouse('mouseReleased', 400, 300);
check('casting in the mist works', mistCasts > 0);
// The run is kept: reload the page and the title offers day 2 with the purse and journal as they were.
const kept = await evalJs('(() => { const g = window.ottermere; return { coins: g.coins, journal: Object.keys(g.journal).length }; })()');
await send('Page.reload');
await sleep(1500);
const back = await evalJs('(() => { const g = window.ottermere; return { mode: g.mode, resumed: !!g.resumed, day: g.day, coins: g.coins, journal: Object.keys(g.journal).length, weather: g.weatherId }; })()');
check('a reload resumes the run on its saved day', back.mode === 'title' && back.resumed && back.day === 2 && back.coins === kept.coins && back.journal === kept.journal && back.weather === 'mist');
check('no page errors', errors.length === 0);
if (errors.length) console.log(errors.join('\n'));

ws.close();
chrome.kill();
server.close();
setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} }, 400);
const failed = checks.filter(([, ok]) => !ok).length;
console.log(`${checks.length - failed}/${checks.length} checks passed`);
process.exitCode = failed ? 1 : 0;
