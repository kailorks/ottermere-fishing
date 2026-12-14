// The side panel beside the lake: today's catch ledger with each fish's weight and price, what the day is worth,
// the purse, what is biting here now, and the tackle in hand.
import { PANEL } from '../config.js';
import { paletteAt, formatClock } from '../world/clock.js';
import { bitingAt } from '../world/spots.js';
import { weatherNow } from '../world/weather.js';
import { drawFishIcon } from '../render/fish-painter.js';
import { spotOf, rodOf, lureOf } from '../session.js';
import { text, roundRect, coin, INK, SERIF } from './theme.js';

export function drawLedgerPanel(ctx, g) {
  const x = PANEL.x;
  const w = PANEL.w;
  // Wood frame and paper sheet.
  const wood = ctx.createLinearGradient(x, 0, x + w, 0);
  wood.addColorStop(0, '#4a3020');
  wood.addColorStop(1, '#3a2418');
  ctx.fillStyle = wood;
  ctx.fillRect(x, 0, w, PANEL.h);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x, 0, 6, PANEL.h);
  const px = x + 14;
  const pw = w - 26;
  roundRect(ctx, px, 12, pw, PANEL.h - 24, 10);
  const paper = ctx.createLinearGradient(0, 12, 0, PANEL.h);
  paper.addColorStop(0, '#f8eed6');
  paper.addColorStop(1, '#e8d6ae');
  ctx.fillStyle = paper;
  ctx.fill();
  // Ruled lines.
  ctx.strokeStyle = 'rgba(120,150,190,0.18)';
  ctx.lineWidth = 1;
  for (let y = 98; y < 452; y += 42) {
    ctx.beginPath();
    ctx.moveTo(px + 8, y);
    ctx.lineTo(px + pw - 8, y);
    ctx.stroke();
  }

  const L = g.ledger;
  text(ctx, 'CATCH LEDGER', px + 16, 46, 22, INK, { weight: 'bold' });
  text(ctx, `Day ${g.day} · ${formatClock(g.minutes)}`, px + pw - 14, 46, 14, '#6a5238', { align: 'right' });
  ctx.fillStyle = '#b4472e';
  ctx.fillRect(px + 16, 56, pw - 32, 2.5);

  // Catch rows, newest last; the most recent eight show.
  const rows = L.catches.slice(-8);
  const hidden = L.catches.length - rows.length;
  let y = 64;
  if (rows.length === 0) {
    text(ctx, 'No fish yet today.', px + 18, 100, 17, '#7a6448', { font: SERIF });
    text(ctx, 'Cast, wait for the float to plunge,', px + 18, 126, 15, '#7a6448');
    text(ctx, 'strike, then reel while it rests.', px + 18, 148, 15, '#7a6448');
  }
  if (hidden > 0) text(ctx, `… ${hidden} earlier`, px + pw - 16, y + 8, 13, '#8a7458', { align: 'right' });
  for (const c of rows) {
    const ry = y + 14;
    drawFishIcon(ctx, c.species, px + 44, ry + 18, c.species.look.tail === 'eel' ? 64 : 54);
    text(ctx, c.species.name, px + 82, ry + 16, 16, INK, { weight: 'bold' });
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.cm} cm${c.isNew ? '  ★ new' : ''}`, px + 82, ry + 34, 13.5, c.isNew ? '#a5481c' : '#6a5238');
    text(ctx, `+${c.value}`, px + pw - 30, ry + 26, 19, '#7a4a0a', { align: 'right', weight: 'bold' });
    coin(ctx, px + pw - 19, ry + 20, 7);
    y += 42;
  }

  // Totals.
  const ty = 452;
  roundRect(ctx, px + 10, ty, pw - 20, 96, 10);
  ctx.fillStyle = 'rgba(122,74,10,0.1)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,74,10,0.35)';
  ctx.stroke();
  text(ctx, 'FISH CAUGHT', px + 24, ty + 26, 13, '#6a5238', { weight: 'bold' });
  text(ctx, `${L.catches.length}`, px + 24, ty + 66, 40, INK, { weight: 'bold' });
  text(ctx, "DAY'S WORTH", px + pw - 24, ty + 26, 13, '#6a5238', { weight: 'bold', align: 'right' });
  text(ctx, `${L.worth}`, px + pw - 46, ty + 66, 40, '#8a4f06', { weight: 'bold', align: 'right' });
  coin(ctx, px + pw - 32, ty + 54, 11);
  text(ctx, `Purse ${g.coins}c   ·   lost ${L.lost + L.snapped}`, px + 24, ty + 86, 13.5, '#6a5238');

  // What bites here now.
  const spot = spotOf(g);
  const pal = paletteAt(g.minutes);
  const by = 566;
  text(ctx, `${spot.name} · ${spot.depth} m`, px + 16, by, 16, INK, { weight: 'bold' });
  text(ctx, `${pal.name} · ${weatherNow().name}: biting now`, px + 16, by + 20, 13.5, '#6a5238');
  const biting = bitingAt(spot.id, g.minutes, g.lureId).slice(0, 3);
  if (biting.length === 0) text(ctx, 'Nothing feeding. Try another spot.', px + 16, by + 44, 14, '#a5481c');
  biting.forEach((b, i) => {
    const yy = by + 32 + i * 30;
    const known = !!g.journal[b.species.id];
    drawFishIcon(ctx, b.species, px + 40, yy + 12, 44, known ? {} : { silhouette: 'rgba(40,30,20,0.55)' });
    text(ctx, known ? b.species.name : 'Unknown fish', px + 72, yy + 17, 14.5, INK);
    const pips = Math.max(1, Math.round(Math.min(1, b.score) * 3));
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = k < pips ? '#3f8a3a' : 'rgba(0,0,0,0.15)';
      ctx.beginPath();
      ctx.arc(px + pw - 70 + k * 12, yy + 12, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, b.lure > 0 ? '✓' : '✗', px + pw - 24, yy + 18, 16, b.lure > 0 ? '#3f8a3a' : '#b4472e', { weight: 'bold' });
  });

  // Tackle in hand.
  const gy = 690;
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(px + 10, gy - 4, pw - 20, 1.5);
  const rod = rodOf(g);
  const lure = lureOf(g);
  text(ctx, `Rod: ${rod.name}`, px + 16, gy + 18, 14.5, INK, { weight: 'bold' });
  text(ctx, `Lure: ${lure.name}`, px + 16, gy + 38, 14.5, INK, { weight: 'bold' });
  text(ctx, lure.surface ? 'Depth: surface' : `Depth: ${g.depth} m`, px + pw - 16, gy + 18, 14.5, '#2f5f7a', { align: 'right' });
  text(ctx, `Line ${Math.round(rod.strength * 4)} kg`, px + pw - 16, gy + 38, 14.5, '#2f5f7a', { align: 'right' });
  text(ctx, 'Hold click: cast · Click: strike · Hold: reel', px + pw / 2, gy + 64, 12.5, '#7a6448', { align: 'center' });
  text(ctx, 'W/S depth · Q/E lure · M map · T tackle · J journal', px + pw / 2, gy + 81, 12.5, '#7a6448', { align: 'center' });
}
