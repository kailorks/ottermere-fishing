// The card that lands with each catch: the fish at size, its weight on a scale, length, price and journal note.
import { SCENE, TOP_BAR_H } from '../config.js';
import { drawFish } from '../render/fish-painter.js';
import { SPOT_BY_ID } from '../world/spots.js';
import { formatClock } from '../world/clock.js';
import { paperCard, text, coin, INK, roundRect } from './theme.js';

export function drawCatchCard(ctx, g) {
  const c = g.card.entry;
  const k = Math.min(1, g.card.t / 0.25);
  const w = 560;
  const h = 400;
  const x = SCENE.w / 2 - w / 2;
  const y = TOP_BAR_H + 40 + (1 - k) * 40;
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(8,12,20,0.35)';
  ctx.fillRect(0, TOP_BAR_H, SCENE.w, SCENE.h);
  paperCard(ctx, x, y, w, h, 16);

  // Ribbon.
  const ribbon = c.isNew ? 'NEW SPECIES!' : c.isRecord ? 'PERSONAL BEST!' : 'CAUGHT!';
  roundRect(ctx, x + w / 2 - 120, y - 18, 240, 40, 8);
  ctx.fillStyle = c.isNew ? '#b4472e' : '#2f6f7a';
  ctx.fill();
  text(ctx, ribbon, x + w / 2, y + 9, 22, '#fff7e0', { align: 'center', weight: 'bold' });

  text(ctx, c.species.name, x + w / 2, y + 60, 34, INK, { align: 'center', weight: 'bold' });
  // The fish at size over a measuring board.
  const by = y + 178;
  roundRect(ctx, x + 40, by + 34, w - 80, 22, 4);
  ctx.fillStyle = '#d9b77a';
  ctx.fill();
  ctx.fillStyle = '#6a4a22';
  for (let i = 0; i <= 20; i++) ctx.fillRect(x + 48 + i * ((w - 96) / 20), by + 34, 1.5, i % 5 === 0 ? 12 : 6);
  const len = Math.min(w - 150, 170 + c.cm * 3.2);
  drawFish(ctx, c.species, x + w / 2, by + 4, len * (c.species.look.ratio > 0.4 ? 0.82 : 1), g.t * 2, { wag: 0.6 });

  text(ctx, `${c.kg.toFixed(2)} kg`, x + 90, by + 110, 30, INK, { align: 'center', weight: 'bold' });
  text(ctx, 'weight', x + 90, by + 130, 14, '#6a5238', { align: 'center' });
  text(ctx, `${c.cm} cm`, x + w / 2, by + 110, 30, INK, { align: 'center', weight: 'bold' });
  text(ctx, 'length', x + w / 2, by + 130, 14, '#6a5238', { align: 'center' });
  text(ctx, `+${c.value}`, x + w - 104, by + 110, 30, '#8a4f06', { align: 'center', weight: 'bold' });
  coin(ctx, x + w - 52, by + 100, 11);
  text(ctx, 'market price', x + w - 96, by + 130, 14, '#6a5238', { align: 'center' });

  if (c.bonus) text(ctx, `ORDER FILLED · +${c.bonus}c bonus from the fishmonger`, x + w / 2, y + h - 58, 15, '#2f7a3a', { align: 'center', weight: 'bold' });
  text(ctx, `${c.species.blurb}`, x + w / 2, y + h - 34, 15, '#5a4630', { align: 'center' });
  text(ctx, `${SPOT_BY_ID[c.spotId].name} · ${formatClock(c.minutes)} · click to keep fishing`, x + w / 2, y + h - 14, 13, '#8a7458', { align: 'center' });
  ctx.globalAlpha = 1;
}
