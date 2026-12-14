// The angler's journal: every species, caught or still a silhouette, with where and when it feeds and the best weight.
import { SCENE, TOP_BAR_H } from '../config.js';
import { SPECIES } from '../fish/species.js';
import { SPOT_BY_ID } from '../world/spots.js';
import { drawFish } from '../render/fish-painter.js';
import { paperCard, text, roundRect, INK } from './theme.js';

const BOX = { x: 30, y: TOP_BAR_H + 20, w: SCENE.w - 60, h: 720 };

function hoursText(s) {
  return s.hours.map(([a, b]) => `${String(Math.floor(a)).padStart(2, '0')}–${String(Math.floor(b) % 24).padStart(2, '0')}`).join(', ');
}

export function drawJournalScreen(ctx, g) {
  ctx.fillStyle = 'rgba(8,12,20,0.55)';
  ctx.fillRect(0, TOP_BAR_H, SCENE.w, SCENE.h);
  paperCard(ctx, BOX.x, BOX.y, BOX.w, BOX.h, 14);
  const found = SPECIES.filter((s) => g.journal[s.id]).length;
  text(ctx, "BRAMBLE'S JOURNAL", BOX.x + 34, BOX.y + 48, 28, INK, { weight: 'bold' });
  text(ctx, `${found} of ${SPECIES.length} species recorded`, BOX.x + BOX.w - 34, BOX.y + 46, 17, '#6a5238', { align: 'right' });
  SPECIES.forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = BOX.x + 24 + col * ((BOX.w - 48) / 2);
    const y = BOX.y + 70 + row * 128;
    const w = (BOX.w - 48) / 2 - 12;
    const rec = g.journal[s.id];
    roundRect(ctx, x, y, w, 118, 10);
    ctx.fillStyle = rec ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.06)';
    ctx.fill();
    drawFish(ctx, s, x + 100, y + 60, s.look.tail === 'eel' ? 170 : 150, 0.3, rec ? { wag: 0.3 } : { silhouette: 'rgba(50,38,26,0.55)', wag: 0.3 });
    text(ctx, rec ? s.name : '? ? ?', x + 196, y + 30, 19, INK, { weight: 'bold' });
    text(ctx, rec ? s.blurb : 'Not yet caught.', x + 196, y + 52, 12.5, '#5a4630');
    const where = Object.keys(s.spots).map((id) => SPOT_BY_ID[id].name).join(' · ');
    text(ctx, `Where: ${where}`, x + 196, y + 74, 12.5, '#2f5f7a');
    text(ctx, `Feeds: ${hoursText(s)}`, x + 196, y + 92, 12.5, '#2f5f7a');
    if (rec) text(ctx, `Best ${rec.bestKg.toFixed(2)} kg · caught ${rec.count}`, x + 196, y + 110, 12.5, '#8a4f06', { weight: 'bold' });
  });
}
