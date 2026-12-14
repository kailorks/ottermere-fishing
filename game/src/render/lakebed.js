// The lake bed under each spot: its slope from the skiff out to deep water, sand, stones and swaying weed,
// plus the spot's own landmark (bridge stones, the cold spring's vent, pier pilings, reed roots).
import { SCENE, SURFACE_Y, pxPerMetre, VIEW_H } from '../config.js';

/** Bed height in px at x for a spot: shallower by the skiff, full depth further out. */
export function bedY(spot, x) {
  const full = spot.depth * pxPerMetre(spot);
  const shelf = 0.55 + 0.45 * Math.min(1, Math.max(0, (x - 40) / 420));
  const bumps = Math.sin(x * 0.021 + spot.depth) * 8 + Math.sin(x * 0.067) * 4;
  return Math.min(VIEW_H - 6, SURFACE_Y + full * shelf + bumps);
}

export function drawLakebed(ctx, spot, pal, t) {
  const { sand, dark, weed } = spot.bed;
  // Back weed row, dim.
  drawWeeds(ctx, spot, t, weed, 0.35, 11, 0.6);

  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= SCENE.w; x += 10) ctx.lineTo(x, bedY(spot, x));
  ctx.lineTo(SCENE.w, VIEW_H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, SURFACE_Y + 100, 0, VIEW_H);
  g.addColorStop(0, sand);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fill();
  // Sunlit rim along the top of the bed.
  ctx.strokeStyle = `rgba(255,236,180,${0.18 + 0.25 * pal.light})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= SCENE.w; x += 10) x ? ctx.lineTo(x, bedY(spot, x) + 1) : ctx.moveTo(x, bedY(spot, x) + 1);
  ctx.stroke();

  // Pebbles and stones.
  for (let i = 0; i < 40; i++) {
    const x = (i * 97.3) % SCENE.w;
    const y = bedY(spot, x) + 6 + (i % 5) * 5;
    ctx.fillStyle = i % 3 === 0 ? dark : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + (i % 4) * 3, 2.5 + (i % 3) * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (spot.shore === 'bridge') drawBridgeStones(ctx, spot);
  if (spot.shore === 'pines') drawSpring(ctx, spot, t);
  if (spot.shore === 'pier') drawPilings(ctx, spot, pal);
  if (spot.shore === 'reeds') drawLilyStems(ctx, spot, t);

  drawWeeds(ctx, spot, t, weed, 0.9, 7, 1);

  // Dim with depth light, toward the deep-water colour after dark.
  ctx.globalAlpha = 0.65 * (1 - pal.light);
  ctx.fillStyle = pal.deep;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= SCENE.w; x += 10) ctx.lineTo(x, bedY(spot, x) - 2);
  ctx.lineTo(SCENE.w, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawWeeds(ctx, spot, t, colour, alpha, step, scale) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    const x = (i * step * 9.7 + spot.depth * 31) % SCENE.w;
    if (spot.shore === 'pines' && Math.abs(x - 640) < 60) continue;
    const base = bedY(spot, x) + 4;
    const h = (30 + ((i * 37) % 70)) * scale * (spot.shore === 'reeds' ? 1.3 : 1);
    ctx.lineWidth = 3 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, base);
    const sway = Math.sin(t * 1.2 + i) * 10 * scale;
    ctx.bezierCurveTo(x + sway * 0.3, base - h * 0.4, x - sway * 0.5, base - h * 0.7, x + sway, base - h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBridgeStones(ctx, spot) {
  // A fallen arch: dressed blocks half sunk in silt, moss on their tops.
  const blocks = [[470, 0, 60, 40], [535, -8, 54, 48], [600, -2, 70, 42], [560, -52, 50, 36], [505, -44, 48, 34], [700, 4, 46, 30]];
  for (const [x, dy, w, h] of blocks) {
    const y = bedY(spot, x + w / 2) + dy - h + 10;
    ctx.fillStyle = '#5d5c55';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = '#4b7a3e';
    ctx.fillRect(x + 4, y - 3, w - 10, 4);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }
  // A toppled column lying across the stones.
  const ax = 640;
  const ay = bedY(spot, ax) - 30;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#6b6a62';
  ctx.fillRect(-70, -12, 140, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(-70, -12, 140, 6);
  ctx.fillStyle = '#4b7a3e';
  ctx.fillRect(-60, -15, 50, 4);
  ctx.restore();
}

function drawSpring(ctx, spot, t) {
  const x = 640;
  const y = bedY(spot, x);
  ctx.fillStyle = '#2a3238';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 42, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200,240,255,0.55)';
  for (let i = 0; i < 18; i++) {
    const k = ((t * 0.25 + i / 18) % 1);
    const bx = x + Math.sin(i * 2.7 + t * 2) * (8 + k * 20);
    const by = y - k * (y - SURFACE_Y - 10);
    ctx.beginPath();
    ctx.arc(bx, by, 1.5 + (i % 3) + k * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPilings(ctx, spot, pal) {
  for (const x of [700, 790, 880]) {
    const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    g.addColorStop(0, '#3c2c20');
    g.addColorStop(0.5, '#5e4532');
    g.addColorStop(1, '#2e2219');
    ctx.fillStyle = g;
    ctx.fillRect(x - 10, SURFACE_Y - 60, 20, bedY(spot, x) - SURFACE_Y + 70);
    ctx.fillStyle = 'rgba(90,140,80,0.45)';
    ctx.fillRect(x - 10, SURFACE_Y + 6, 20, 26);
  }
}

function drawLilyStems(ctx, spot, t) {
  ctx.strokeStyle = 'rgba(80,120,60,0.8)';
  ctx.lineWidth = 2;
  for (const x of [520, 600, 760, 840]) {
    const base = bedY(spot, x);
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + Math.sin(t + x) * 12, (base + SURFACE_Y) / 2, x + 6, SURFACE_Y + 2);
    ctx.stroke();
  }
}
