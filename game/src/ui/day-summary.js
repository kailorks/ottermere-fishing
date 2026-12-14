// End of the day at the cabin: every fish sold at the market board, coins by the hour, the best catch,
// and the days so far.
import { SCENE, TOP_BAR_H, DAY_START, DAY_END } from '../config.js';
import { bestCatch, worthByHour } from '../economy/ledger.js';
import { drawFish, drawFishIcon } from '../render/fish-painter.js';
import { paperCard, text, roundRect, coin, INK } from './theme.js';
import { WEATHER_BY_ID } from '../world/weather.js';
import { drawWeatherIcon } from './weather-icon.js';

const BOX = { x: 30, y: TOP_BAR_H + 20, w: SCENE.w - 60, h: 720 };

export function drawDaySummary(ctx, g) {
  ctx.fillStyle = 'rgba(8,12,20,0.6)';
  ctx.fillRect(0, TOP_BAR_H, SCENE.w, SCENE.h);
  paperCard(ctx, BOX.x, BOX.y, BOX.w, BOX.h, 14);
  const L = g.ledger;
  text(ctx, `DAY ${L.day} IS DONE`, BOX.x + 34, BOX.y + 50, 30, INK, { weight: 'bold' });
  text(ctx, 'Market board, Ottermere landing', BOX.x + 34, BOX.y + 76, 16, '#6a5238');
  // Tomorrow's weather, so the evening can plan the morning's spot and lure.
  const fc = WEATHER_BY_ID[g.forecast] || WEATHER_BY_ID.clear;
  const right = BOX.x + BOX.w - 34;
  roundRect(ctx, right - 420, BOX.y + 24, 420, 66, 10);
  ctx.fillStyle = 'rgba(47,95,122,0.82)';
  ctx.fill();
  drawWeatherIcon(ctx, fc.id, right - 392, BOX.y + 50, 1.3);
  text(ctx, `TOMORROW: ${fc.name.toUpperCase()}`, right - 364, BOX.y + 52, 17, '#fff4d6', { weight: 'bold' });
  text(ctx, fc.note, right - 364, BOX.y + 74, 12.5, '#d8ecf5');

  // Sales list grouped by species.
  const groups = {};
  for (const c of L.catches) {
    const k = c.species.id;
    groups[k] = groups[k] || { species: c.species, n: 0, kg: 0, value: 0 };
    groups[k].n += 1;
    groups[k].kg += c.kg;
    groups[k].value += c.value;
  }
  let y = BOX.y + 110;
  const list = Object.values(groups).sort((a, b) => b.value - a.value);
  for (const r of list.slice(0, 8)) {
    drawFishIcon(ctx, r.species, BOX.x + 70, y + 14, r.species.look.tail === 'eel' ? 76 : 62);
    text(ctx, `${r.n} × ${r.species.name}`, BOX.x + 120, y + 20, 17, INK, { weight: 'bold' });
    text(ctx, `${r.kg.toFixed(2)} kg`, BOX.x + 340, y + 20, 15, '#6a5238');
    text(ctx, `${r.value}`, BOX.x + 470, y + 20, 18, '#8a4f06', { align: 'right', weight: 'bold' });
    coin(ctx, BOX.x + 484, y + 14, 7);
    y += 40;
  }
  if (!list.length) text(ctx, 'No fish today. Tomorrow the water will be kinder.', BOX.x + 60, y + 20, 17, '#6a5238');
  ctx.fillStyle = '#b4472e';
  ctx.fillRect(BOX.x + 50, BOX.y + 440, 450, 2.5);
  text(ctx, "DAY'S WORTH", BOX.x + 60, BOX.y + 480, 18, '#6a5238', { weight: 'bold' });
  text(ctx, `${L.worth}`, BOX.x + 470, BOX.y + 486, 42, '#8a4f06', { align: 'right', weight: 'bold' });
  coin(ctx, BOX.x + 488, BOX.y + 472, 12);
  const filled = (L.orders || []).filter((o) => o.filled).length;
  text(ctx, `${L.catches.length} fish landed · ${L.lost} thrown · ${L.snapped} snapped · orders ${filled}/${(L.orders || []).length} (+${L.bonus || 0}c)`, BOX.x + 60, BOX.y + 512, 15, '#6a5238');

  // Coins by hour.
  const cx = BOX.x + 540;
  const cw = BOX.w - 580;
  const cy = BOX.y + 130;
  const ch = 170;
  text(ctx, 'COINS BY THE HOUR', cx, cy - 14, 15, INK, { weight: 'bold' });
  const byHour = worthByHour(L);
  const hours = [];
  for (let h = Math.floor(DAY_START / 60); h <= Math.floor(DAY_END / 60); h++) hours.push(h);
  const max = Math.max(20, ...Object.values(byHour));
  const bw = cw / hours.length;
  hours.forEach((h, i) => {
    const v = byHour[h] || 0;
    const bh = (v / max) * ch;
    const night = h < 6 || h >= 20;
    ctx.fillStyle = night ? '#5a5fa8' : h < 9 || h >= 17 ? '#e0874a' : '#d9b04a';
    ctx.fillRect(cx + i * bw + 2, cy + ch - bh, bw - 4, bh);
    if (h % 3 === 0) text(ctx, `${h}`, cx + i * bw + bw / 2, cy + ch + 16, 12, '#6a5238', { align: 'center' });
  });
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(cx, cy + ch, cw, 1.5);

  // Best catch.
  const best = bestCatch(L);
  const by = BOX.y + 360;
  text(ctx, 'BEST CATCH', cx, by, 15, INK, { weight: 'bold' });
  if (best) {
    drawFish(ctx, best.species, cx + 150, by + 70, 170, 0.2, { wag: 0.4 });
    text(ctx, best.species.name, cx + 150, by + 150, 19, INK, { weight: 'bold', align: 'center' });
    text(ctx, `${best.kg.toFixed(2)} kg · ${best.cm} cm · ${best.value}c`, cx + 150, by + 172, 14, '#6a5238', { align: 'center' });
  }

  // Days so far.
  const dy = BOX.y + 560;
  text(ctx, 'DAYS ON THE LAKE', BOX.x + 60, dy, 15, INK, { weight: 'bold' });
  g.history.slice(-6).forEach((d, i) => {
    roundRect(ctx, BOX.x + 60 + i * 140, dy + 12, 128, 56, 8);
    ctx.fillStyle = i === Math.min(5, g.history.length - 1) ? 'rgba(180,71,46,0.15)' : 'rgba(0,0,0,0.06)';
    ctx.fill();
    text(ctx, `Day ${d.day}`, BOX.x + 74 + i * 140, dy + 34, 15, INK, { weight: 'bold' });
    text(ctx, `${d.count} fish · ${d.worth}c`, BOX.x + 74 + i * 140, dy + 56, 13.5, '#6a5238');
  });
  text(ctx, `Purse ${g.coins}c · click to row out on Day ${L.day + 1}`, BOX.x + BOX.w / 2, BOX.y + BOX.h - 24, 17, '#2f5f7a', { align: 'center', weight: 'bold' });
}
