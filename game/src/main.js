// Ottermere boots here: the canvas, the frame loop, the screens and the keys that switch between them.
import { VIEW_W, VIEW_H, PANEL } from './config.js';
import { newGame, tick, travel, setDepth, nextDay, spotOf, notify, resumeRun } from './session.js';
import { saveRun, loadRun, clearRun, runSignature } from './save.js';
import { makeInput } from './input.js';
import { drawScene } from './render/scene.js';
import { drawHud } from './ui/hud.js';
import { drawLedgerPanel } from './ui/ledger-panel.js';
import { drawCatchCard } from './ui/catch-card.js';
import { drawMapScreen, mapClick } from './ui/map-screen.js';
import { drawShopScreen, shopClick } from './ui/shop-screen.js';
import { drawJournalScreen } from './ui/journal-screen.js';
import { drawDaySummary } from './ui/day-summary.js';
import { drawTitleScreen } from './ui/title-screen.js';
import { buyOrEquip } from './economy/shop.js';
import { LURE_BY_ID } from './gear/tackle.js';
import { SPOTS } from './world/spots.js';
import { unlockAudio, toggleMute, sfx } from './audio/sound-synth.js';
import { runShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function fit() {
  const s = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${VIEW_W * s}px`;
  canvas.style.height = `${VIEW_H * s}px`;
}
window.addEventListener('resize', fit);
fit();

export function render(g) {
  drawScene(ctx, g);
  drawHud(ctx, g);
  if (g.mode === 'fish' && g.phase === 'card' && g.card) drawCatchCard(ctx, g);
  if (g.mode === 'map') drawMapScreen(ctx, g);
  if (g.mode === 'shop') drawShopScreen(ctx, g);
  if (g.mode === 'journal') drawJournalScreen(ctx, g);
  if (g.mode === 'summary') drawDaySummary(ctx, g);
  if (g.mode === 'title') drawTitleScreen(ctx, g);
  drawLedgerPanel(ctx, g);
  const status = document.getElementById('status');
  if (status) status.textContent = `${g.mode} ${g.phase} day ${g.day} caught ${g.ledger.catches.length} worth ${g.ledger.worth}`;
}

function cycleLure(g, step) {
  const owned = g.owned.lures;
  const i = owned.indexOf(g.lureId);
  g.lureId = owned[(i + step + owned.length) % owned.length];
  notify(g, `Lure: ${LURE_BY_ID[g.lureId].name}`);
}

function handleKeys(g, input) {
  const k = input.keys;
  if (k.has('KeyN')) notify(g, toggleMute() ? 'Sound off' : 'Sound on');
  if (g.mode === 'title' && g.resumed && k.has('Delete')) {
    clearRun();
    location.reload();
  }
  if (g.mode === 'title' || g.mode === 'summary') return;
  const calm = g.mode !== 'fish' || g.phase === 'ready' || g.phase === 'out';
  if (k.has('Escape')) g.mode = 'fish';
  if (calm) {
    if (k.has('KeyM')) g.mode = g.mode === 'map' ? 'fish' : 'map';
    if (k.has('KeyT')) {
      g.mode = g.mode === 'shop' ? 'fish' : 'shop';
      g.shopNote = '';
    }
    if (k.has('KeyJ')) g.mode = g.mode === 'journal' ? 'fish' : 'journal';
  }
  if (g.mode === 'map') {
    SPOTS.forEach((s, i) => {
      if (k.has(`Digit${i + 1}`)) travel(g, s.id);
    });
  }
  if (g.mode === 'fish' && (g.phase === 'ready' || g.phase === 'charging')) {
    if (k.has('KeyW') || k.has('ArrowUp')) setDepth(g, g.depth - 0.25);
    if (k.has('KeyS') || k.has('ArrowDown')) setDepth(g, g.depth + 0.25);
    if (input.wheel) setDepth(g, g.depth + input.wheel * 0.25);
    if (k.has('KeyQ')) cycleLure(g, -1);
    if (k.has('KeyE')) cycleLure(g, 1);
  }
}

function handleClicks(g, input) {
  if (!input.press) return input;
  const p = input.clicked;
  if (g.mode === 'title') {
    g.mode = 'fish';
    unlockAudio();
    notify(g, 'Morning on Ottermere. Hold the mouse to cast.');
    return { ...input, press: false, held: false };
  }
  if (g.mode === 'summary') {
    nextDay(g);
    return { ...input, press: false, held: false };
  }
  if (g.mode === 'map' && p) {
    const id = mapClick(g, p.x, p.y);
    if (id) {
      travel(g, id);
      sfx('click');
    }
    return { ...input, press: false, held: false };
  }
  if (g.mode === 'shop' && p) {
    const c = shopClick(g, p.x, p.y);
    if (c) {
      g.shopNote = buyOrEquip(g, c.kind, c.item);
      sfx('coin');
    }
    return { ...input, press: false, held: false };
  }
  if (g.mode === 'journal') {
    g.mode = 'fish';
    return { ...input, press: false, held: false };
  }
  // Clicks on the ledger panel do not cast.
  if (p && p.x >= PANEL.x && g.phase === 'ready') return { ...input, press: false };
  return input;
}

function boot() {
  const params = new URLSearchParams(location.search);
  if (params.has('shot')) {
    runShot(params.get('shot'), Number(params.get('seed') || 1), render);
    return;
  }
  const game = newGame(Number(params.get('seed')) || Math.floor(Math.random() * 1e9));
  const saved = params.has('fresh') ? null : loadRun();
  if (saved) resumeRun(game, saved);
  window.ottermere = game;
  let kept = runSignature(game);
  const input = makeInput(canvas);
  canvas.addEventListener('mousedown', unlockAudio);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let fi = input.read();
    handleKeys(game, fi);
    fi = handleClicks(game, fi);
    tick(game, dt, game.mode === 'fish' ? fi : { press: false, held: false });
    // Save whenever the purse, tackle, journal, spot or day changes.
    const sig = runSignature(game);
    if (sig !== kept && game.mode !== 'title') {
      kept = sig;
      saveRun(game);
    }
    render(game);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
export { spotOf };
