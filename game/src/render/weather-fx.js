// What the day's weather adds on top of the scene: slanting rain over the water, and mist banks that hang over the
// far shore and drift low across the surface. Both are seeded by position, so a frame replays exactly.
import { SCENE, SURFACE_Y } from '../config.js';
import { HORIZON_Y } from './sky.js';

const STREAKS = Array.from({ length: 140 }, (_, i) => ({
  x: (i * 197.3) % SCENE.w,
  y: (i * 71.9) % (SURFACE_Y + 40),
  len: 14 + ((i * 37) % 13),
  v: 520 + ((i * 53) % 160),
}));

/** Thin slanting streaks from the top bar down to the surface. */
export function drawRain(ctx, pal, t) {
  const w = pal.weather;
  if (!w || !w.rain) return;
  ctx.strokeStyle = pal.night ? 'rgba(170,185,220,0.32)' : 'rgba(225,235,245,0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  const span = SURFACE_Y + 40;
  for (const s of STREAKS) {
    const y = ((s.y + t * s.v) % span) - 30;
    const x = (s.x - y * 0.18 + SCENE.w) % SCENE.w;
    if (y + s.len > SURFACE_Y) continue;
    ctx.moveTo(x, y);
    ctx.lineTo(x - s.len * 0.18, y + s.len);
  }
  ctx.stroke();
}

/** Mist over the far hills and the water line: a soft band, plus wisps that drift slowly downwind. */
export function drawMist(ctx, pal, t, layer) {
  const w = pal.weather;
  const m = w ? w.mist : 0;
  if (m <= 0) return;
  const tone = pal.night ? '120,130,160' : '236,240,242';
  if (layer === 'far') {
    const g = ctx.createLinearGradient(0, HORIZON_Y - 120, 0, SURFACE_Y + 4);
    g.addColorStop(0, `rgba(${tone},0)`);
    g.addColorStop(0.55, `rgba(${tone},${0.55 * m})`);
    g.addColorStop(1, `rgba(${tone},${0.75 * m})`);
    ctx.fillStyle = g;
    ctx.fillRect(SCENE.x, HORIZON_Y - 120, SCENE.w, SURFACE_Y + 4 - (HORIZON_Y - 120));
    return;
  }
  // Near wisps, low over the surface and in front of the shore.
  for (let i = 0; i < 7; i++) {
    const x = ((i * 173 + t * (9 + i * 2)) % (SCENE.w + 400)) - 200;
    const y = SURFACE_Y - 18 - (i % 3) * 16;
    const rx = 150 + (i % 4) * 40;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rx);
    g.addColorStop(0, `rgba(${tone},${0.32 * m})`);
    g.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.22);
    ctx.translate(-x, -y);
    ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2);
    ctx.restore();
  }
}
