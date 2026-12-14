// The lake map: the four spots with their rowing time, which fish feed there and at what hours, and the clock now.
import { SCENE, TOP_BAR_H } from '../config.js';
import { SPOTS } from '../world/spots.js';
import { SPECIES } from '../fish/species.js';
import { formatClock, paletteAt } from '../world/clock.js';
import { weatherNow } from '../world/weather.js';
import { drawWeatherIcon } from './weather-icon.js';
import { drawFishIcon } from '../render/fish-painter.js';
import { paperCard, text, roundRect, INK } from './theme.js';

const MAP = { x: 30, y: TOP_BAR_H + 20, w: SCENE.w - 60, h: 720 };
const LAKE = { x: MAP.x + 30, y: MAP.y + 70, w: 470, h: 600 };

function spotXY(s) {
  return { x: LAKE.x + s.map.x * LAKE.w, y: LAKE.y + s.map.y * LAKE.h };
}

export function drawMapScreen(ctx, g) {
  ctx.fillStyle = 'rgba(8,12,20,0.55)';
  ctx.fillRect(0, TOP_BAR_H, SCENE.w, SCENE.h);
  paperCard(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 14);
  text(ctx, 'MAP OF OTTERMERE', MAP.x + 34, MAP.y + 48, 28, INK, { weight: 'bold' });
  text(ctx, `${formatClock(g.minutes)} · ${paletteAt(g.minutes).name} · click a spot to row there`, MAP.x + MAP.w - 30, MAP.y + 46, 16, '#6a5238', { align: 'right' });

  // The lake shape in ink and wash.
  ctx.save();
  ctx.beginPath();
  const cx = LAKE.x + LAKE.w / 2;
  const cy = LAKE.y + LAKE.h / 2;
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const r = 1 + Math.sin(a * 3 + 1) * 0.08 + Math.sin(a * 5 + 2) * 0.05;
    const px = cx + Math.cos(a) * (LAKE.w / 2) * r * 0.95;
    const py = cy + Math.sin(a) * (LAKE.h / 2) * r * 0.9;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  const wash = ctx.createRadialGradient(cx, cy, 40, cx, cy, LAKE.w * 0.6);
  wash.addColorStop(0, '#6fa6b8');
  wash.addColorStop(1, '#9cc6c8');
  ctx.fillStyle = wash;
  ctx.fill();
  ctx.strokeStyle = '#3c5a62';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.2;
  for (let r = 40; r < 320; r += 36) {
    ctx.beginPath();
    ctx.ellipse(cx + 40, cy - 20, r * 1.1, r * 1.25, 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Shore trees.
  ctx.fillStyle = '#4f6e48';
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const px = cx + Math.cos(a) * (LAKE.w / 2) * 1.04;
    const py = cy + Math.sin(a) * (LAKE.h / 2) * 1.0;
    ctx.beginPath();
    ctx.moveTo(px, py - 12);
    ctx.lineTo(px - 7, py + 6);
    ctx.lineTo(px + 7, py + 6);
    ctx.fill();
  }

  // Spots.
  const here = SPOTS.find((s) => s.id === g.spotId);
  const hx = spotXY(here);
  for (const s of SPOTS) {
    const p = spotXY(s);
    if (s !== here) {
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(60,40,20,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx.x, hx.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const s of SPOTS) {
    const p = spotXY(s);
    const isHere = s.id === g.spotId;
    ctx.fillStyle = isHere ? '#b4472e' : '#2b2118';
    ctx.beginPath();
    ctx.arc(p.x, p.y, isHere ? 13 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff4d8';
    ctx.lineWidth = 3;
    ctx.stroke();
    roundRect(ctx, p.x - 92, p.y + 16, 184, 44, 8);
    ctx.fillStyle = 'rgba(248,238,214,0.92)';
    ctx.fill();
    text(ctx, s.name, p.x, p.y + 34, 16, INK, { align: 'center', weight: 'bold' });
    text(ctx, isHere ? 'you are here' : `${s.travel} min row · ${s.depth} m deep`, p.x, p.y + 52, 13, '#6a5238', { align: 'center' });
  }
  // Skiff marker.
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath();
  ctx.ellipse(hx.x, hx.y - 24, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  drawFeedingTable(ctx, g);
}

/** Who feeds where and when: a row per species with its hours on a 5:00 to 23:30 strip. */
function drawFeedingTable(ctx, g) {
  const x = LAKE.x + LAKE.w + 36;
  const w = MAP.x + MAP.w - x - 28;
  let y = MAP.y + 84;
  const weather = weatherNow();
  drawWeatherIcon(ctx, weather.id, x + 10, MAP.y + 62, 0.9, paletteAt(g.minutes).night);
  text(ctx, `${weather.name} today: ${weather.short}`, x + 28, MAP.y + 67, 14, '#2f5f7a', { weight: 'bold' });
  text(ctx, 'FEEDING TIMES', x, y, 17, INK, { weight: 'bold' });
  const sx = x + 150;
  const sw = w - 150;
  const hx = (h) => sx + ((h - 5) / 18.5) * sw;
  y += 16;
  for (const h of [6, 12, 18, 23]) text(ctx, `${h}:00`, hx(h), y, 12, '#6a5238', { align: 'center' });
  y += 2;
  const nowX = hx(g.minutes / 60);
  for (const s of SPECIES) {
    const known = !!g.journal[s.id];
    drawFishIcon(ctx, s, x + 24, y + 22, s.look.tail === 'eel' ? 52 : 42, known ? {} : { silhouette: 'rgba(40,30,20,0.5)' });
    const order = (g.ledger.orders || []).find((o) => o.species === s);
    if (order) {
      // A row the fishmonger wants is washed gold, with the order under its feeding strip.
      roundRect(ctx, x + 2, y + 2, w - 2, 46, 8);
      ctx.fillStyle = order.filled ? 'rgba(63,138,58,0.13)' : 'rgba(214,150,40,0.2)';
      ctx.fill();
    }
    const shown = known ? (s.name.length > 14 ? s.name.split(' ')[0] : s.name) : '???';
    text(ctx, shown, x + 54, y + 20, 13.5, INK, { weight: 'bold' });
    const where = Object.keys(s.spots).map((id) => SPOTS.find((p) => p.id === id).name.split(' ')[0]).join(', ');
    text(ctx, where, x + 54, y + 36, 11.5, '#6a5238');
    if (order) {
      const label = order.filled ? `order filled ✓ +${order.bonus}c` : `ORDER ≥ ${order.minKg.toFixed(1)} kg · +${order.bonus}c`;
      text(ctx, label, sx + sw, y + 41, 11.5, order.filled ? '#2f7a3a' : '#9a4a10', { align: 'right', weight: 'bold' });
    }
    roundRect(ctx, sx, y + 12, sw, 14, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fill();
    // Weather that wakes a fish outside its hours shows as a pale wash across the whole strip.
    if (weather.wake[s.id]) {
      roundRect(ctx, sx, y + 12, sw, 14, 7);
      ctx.fillStyle = 'rgba(70,140,200,0.45)';
      ctx.fill();
    }
    if ((weather.bite[s.id] || 1) > 1) text(ctx, '▲', sx + sw + 10, y + 24, 12, '#2f6fb0', { align: 'center', weight: 'bold' });
    for (const [a, b] of s.hours) {
      const fa = Math.max(5, a);
      const fb = Math.min(23.5, b);
      if (fb <= fa) continue;
      roundRect(ctx, hx(fa), y + 12, hx(fb) - hx(fa), 14, 7);
      ctx.fillStyle = s.rare ? '#7a6ad0' : '#4f8a5a';
      ctx.fill();
    }
    y += 55;
  }
  ctx.strokeStyle = '#b4472e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nowX, MAP.y + 96);
  ctx.lineTo(nowX, y);
  ctx.stroke();
  text(ctx, 'now', nowX, y + 16, 13, '#b4472e', { align: 'center', weight: 'bold' });
}

export function mapClick(g, x, y) {
  for (const s of SPOTS) {
    const p = spotXY(s);
    if (Math.hypot(x - p.x, y - (p.y + 20)) < 60) return s.id;
  }
  return null;
}
