// Heron & Hook Tackle: rods and lures on the counter with what each changes about the cast and the bite.
import { SCENE, TOP_BAR_H } from '../config.js';
import { RODS, LURES } from '../gear/tackle.js';
import { SPECIES } from '../fish/species.js';
import { owns } from '../economy/shop.js';
import { paperCard, text, roundRect, coin, bar, INK } from './theme.js';
import { drawLure } from '../render/line-and-float.js';

const BOX = { x: 30, y: TOP_BAR_H + 20, w: SCENE.w - 60, h: 720 };

function cells() {
  const out = [];
  RODS.forEach((r, i) => out.push({ kind: 'rod', item: r, x: BOX.x + 30 + i * 280, y: BOX.y + 120, w: 262, h: 262 }));
  LURES.forEach((l, i) => out.push({ kind: 'lure', item: l, x: BOX.x + 30 + i * 168, y: BOX.y + 432, w: 158, h: 262 }));
  return out;
}

export function drawShopScreen(ctx, g) {
  ctx.fillStyle = 'rgba(8,12,20,0.55)';
  ctx.fillRect(0, TOP_BAR_H, SCENE.w, SCENE.h);
  paperCard(ctx, BOX.x, BOX.y, BOX.w, BOX.h, 14);
  drawHeron(ctx, BOX.x + BOX.w - 70, BOX.y + 70);
  text(ctx, 'HERON & HOOK TACKLE', BOX.x + 34, BOX.y + 50, 28, INK, { weight: 'bold' });
  text(ctx, '"Better tackle, better water. Coins only, no credit." — Old Quill, proprietor', BOX.x + 34, BOX.y + 78, 15, '#6a5238');
  coin(ctx, BOX.x + BOX.w - 230, BOX.y + 44, 11);
  text(ctx, `${g.coins}`, BOX.x + BOX.w - 214, BOX.y + 52, 24, '#8a4f06', { weight: 'bold' });
  text(ctx, 'RODS: how far the cast flies, how much strain the line takes', BOX.x + 34, BOX.y + 110, 15, INK, { weight: 'bold' });
  text(ctx, 'LURES: what bites, and how deep it fishes', BOX.x + 34, BOX.y + 422, 15, INK, { weight: 'bold' });

  for (const c of cells()) {
    const have = owns(g, c.kind, c.item.id);
    const equipped = c.kind === 'rod' ? g.rodId === c.item.id : g.lureId === c.item.id;
    roundRect(ctx, c.x, c.y, c.w, c.h, 10);
    ctx.fillStyle = equipped ? 'rgba(63,138,58,0.16)' : 'rgba(255,255,255,0.45)';
    ctx.fill();
    ctx.strokeStyle = equipped ? '#3f8a3a' : 'rgba(120,86,40,0.4)';
    ctx.lineWidth = equipped ? 3 : 1.5;
    ctx.stroke();
    text(ctx, c.item.name, c.x + 14, c.y + 28, 18, INK, { weight: 'bold' });
    if (c.kind === 'rod') {
      const r = c.item;
      ctx.strokeStyle = r.colour;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.x + 20, c.y + 60);
      ctx.quadraticCurveTo(c.x + 140, c.y + 40, c.x + 245, c.y + 52);
      ctx.stroke();
      const stats = [['Reach', r.reach / 640], ['Line strength', r.strength / 2.1], ['Reel speed', r.reel / 1.3], ['Flex', 0.15 + r.flex * 2]];
      stats.forEach(([n, k], i) => {
        text(ctx, n, c.x + 14, c.y + 90 + i * 23, 13.5, '#5a4630');
        bar(ctx, c.x + 112, c.y + 80 + i * 23, 136, 11, k, '#c8902c', 'rgba(0,0,0,0.12)');
      });
      drawCastReach(ctx, r, c.x + 14, c.y + 210, c.w - 28);
    } else {
      const l = c.item;
      ctx.save();
      ctx.translate(c.x + c.w / 2, c.y + 64);
      ctx.scale(2.6, 2.6);
      drawLure(ctx, l, 0, 0, 0.5);
      ctx.restore();
      text(ctx, l.surface ? 'Fishes: surface' : l.bobber ? 'Fishes: under float' : 'Fishes: sinks deep', c.x + 12, c.y + 112, 12.5, '#2f5f7a');
      const fans = SPECIES.filter((s) => (s.lures[l.id] || 0) >= 1).slice(0, 4);
      text(ctx, 'Best for:', c.x + 12, c.y + 134, 12.5, '#5a4630', { weight: 'bold' });
      fans.forEach((s, i) => {
        const known = !!g.journal[s.id];
        text(ctx, known ? s.name : '? ? ?', c.x + 12, c.y + 152 + i * 17, 12.5, '#5a4630');
      });
    }
    // Price or state.
    const label = equipped ? 'EQUIPPED' : have ? 'EQUIP' : c.item.price === 0 ? 'FREE' : `BUY ${c.item.price}c`;
    const afford = have || g.coins >= c.item.price;
    roundRect(ctx, c.x + 12, c.y + c.h - 42, c.w - 24, 30, 8);
    ctx.fillStyle = equipped ? '#3f8a3a' : have ? '#2f6f7a' : afford ? '#b4472e' : 'rgba(0,0,0,0.25)';
    ctx.fill();
    text(ctx, label, c.x + c.w / 2, c.y + c.h - 21, 15, '#fff7e0', { align: 'center', weight: 'bold' });
  }
  if (g.shopNote) text(ctx, g.shopNote, BOX.x + BOX.w / 2, BOX.y + BOX.h - 8, 15, '#a5481c', { align: 'center', weight: 'bold' });
}

/** How far this rod throws: a skiff, a dashed arc and the splash, to the same scale for every rod. */
function drawCastReach(ctx, rod, x, wy, w) {
  ctx.strokeStyle = 'rgba(47,95,122,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= w; i += 6) ctx.lineTo(x + i, wy + Math.sin(i * 0.18) * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7a5532';
  ctx.beginPath();
  ctx.moveTo(x, wy - 6);
  ctx.lineTo(x + 26, wy - 6);
  ctx.lineTo(x + 20, wy + 1);
  ctx.lineTo(x + 5, wy + 1);
  ctx.closePath();
  ctx.fill();
  const x0 = x + 22;
  const x1 = x0 + (rod.reach / 660) * (w - 40);
  const peak = 12 + rod.reach / 40;
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#b4472e';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x0, wy - 10);
  ctx.quadraticCurveTo((x0 + x1) / 2, wy - 10 - peak, x1, wy - 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#2f5f7a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x1, wy, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, `casts ~${Math.round(rod.reach / 52)} m`, (x0 + x1) / 2, wy - 16 - peak * 0.5, 12.5, '#a5481c', { align: 'center', weight: 'bold' });
}

function drawHeron(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#4a5560';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, 30);
  ctx.lineTo(-6, 56);
  ctx.moveTo(6, 30);
  ctx.lineTo(8, 56);
  ctx.stroke();
  ctx.fillStyle = '#9aa6b2';
  ctx.beginPath();
  ctx.ellipse(0, 16, 18, 22, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9aa6b2';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-6, 2);
  ctx.quadraticCurveTo(-20, -18, -6, -36);
  ctx.stroke();
  ctx.fillStyle = '#dfe5ea';
  ctx.beginPath();
  ctx.arc(-4, -40, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b33a';
  ctx.beginPath();
  ctx.moveTo(-12, -42);
  ctx.lineTo(-40, -38);
  ctx.lineTo(-12, -36);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(-6, -42, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(-2, -54, 20, 3);
  ctx.restore();
}

export function shopClick(g, x, y) {
  for (const c of cells()) {
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return c;
  }
  return null;
}
