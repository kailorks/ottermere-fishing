// In-scene readouts that stay in the sky or at the edge, never over the fish: the top bar, the depth dial,
// the cast meter with its landing mark, the fight gauges and the notice line.
import { SCENE, SURFACE_Y, TOP_BAR_H, pxPerMetre, SKIFF_X } from '../config.js';
import { paletteAt, formatClock, dayProgress } from '../world/clock.js';
import { weatherNow } from '../world/weather.js';
import { chargePower, landingX } from '../gear/cast.js';
import { fightCue } from '../fish/fight.js';
import { spotOf, rodOf, lureOf } from '../session.js';
import { bedY } from '../render/lakebed.js';
import { text, roundRect, bar, coin, SERIF, GOLD } from './theme.js';

export function drawHud(ctx, g) {
  drawTopBar(ctx, g);
  if (g.mode !== 'fish') return;
  drawDepthDial(ctx, g);
  if (g.phase === 'charging') drawCastMeter(ctx, g);
  if (g.phase === 'ready') drawReadyHint(ctx, g);
  if (g.phase === 'fight') drawFightGauge(ctx, g);
  drawNotice(ctx, g);
}

function drawTopBar(ctx, g) {
  const pal = paletteAt(g.minutes);
  const grad = ctx.createLinearGradient(0, 0, 0, TOP_BAR_H);
  grad.addColorStop(0, 'rgba(18,22,34,0.82)');
  grad.addColorStop(1, 'rgba(18,22,34,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE.w, TOP_BAR_H);
  text(ctx, 'OTTERMERE', 18, 31, 24, '#f6e3b0', { weight: 'bold' });
  text(ctx, `Day ${g.day}`, 196, 30, 20, '#ffffff', { weight: 'bold' });
  text(ctx, `${formatClock(g.minutes)}  ${pal.name}`, 268, 30, 20, '#ffe9b8');
  // Day progress strip with sunrise and sunset marks.
  const x0 = 444;
  const w = 150;
  bar(ctx, x0, 17, w, 10, dayProgress(g.minutes), pal.night ? '#7d86d8' : '#ffc45a', 'rgba(255,255,255,0.15)');
  text(ctx, '05', x0 - 24, 27, 13, '#cfd6e6');
  text(ctx, '23', x0 + w + 6, 27, 13, '#cfd6e6');
  const weather = weatherNow();
  drawWeatherIcon(ctx, weather.id, 652, 23, 1, pal.night);
  text(ctx, weather.name, 670, 29, 16, '#e6eef6');
  const spot = spotOf(g);
  text(ctx, spot.name, SCENE.w - 16, 30, 19, '#d8f1ff', { align: 'right', weight: 'bold' });
}

/** A small glyph for the day's weather: sun, cloud, rain cloud or mist lines. */
export function drawWeatherIcon(ctx, id, x, y, s = 1, night = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  if (id === 'clear' && night) {
    // A clear night: a crescent moon.
    ctx.fillStyle = '#eef0ff';
    ctx.beginPath();
    ctx.arc(0, 0, 8, Math.PI * 0.35, Math.PI * 1.65, false);
    ctx.arc(3.5, -1, 6.5, Math.PI * 1.45, Math.PI * 0.55, true);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'clear') {
    ctx.fillStyle = '#ffd36a';
    ctx.strokeStyle = '#ffd36a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8.5, Math.sin(a) * 8.5);
      ctx.lineTo(Math.cos(a) * 11.5, Math.sin(a) * 11.5);
      ctx.stroke();
    }
  } else if (id === 'mist') {
    ctx.strokeStyle = '#dfe6ee';
    ctx.lineWidth = 2.4;
    for (const [dx, dy, l] of [[-9, -5, 16], [-5, 0, 18], [-10, 5, 15]]) {
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx + l, dy);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = id === 'drizzle' ? '#b8c4d2' : '#d6dde6';
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(-4, -2, 5.5, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(3, -3, 6, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (id === 'drizzle') {
      ctx.strokeStyle = '#8fc4ff';
      ctx.lineWidth = 1.6;
      for (const dx of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(dx, 8);
        ctx.lineTo(dx - 2, 13);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawDepthDial(ctx, g) {
  const spot = spotOf(g);
  const x = SCENE.w - 30;
  const bottom = bedY(spot, x);
  const ppm = pxPerMetre(spot);
  // A gauge post driven into the lake bed: weathered wood above the water, painted metre bands below.
  const top = SURFACE_Y - 44;
  ctx.fillStyle = '#5e4129';
  roundRect(ctx, x - 5, top, 10, bottom - top + 8, 3);
  ctx.fill();
  ctx.fillStyle = '#3e2a1a';
  roundRect(ctx, x - 7, top - 5, 14, 7, 2);
  ctx.fill();
  for (let m = 0; m < spot.depth; m++) {
    const y0 = SURFACE_Y + m * ppm;
    if (y0 >= bottom) break;
    ctx.fillStyle = m % 2 ? '#c4553f' : '#efe4c6';
    ctx.fillRect(x - 3.5, y0, 7, Math.min(bottom, y0 + ppm) - y0);
  }
  ctx.fillStyle = 'rgba(16,52,80,0.42)';
  ctx.fillRect(x - 5, SURFACE_Y, 10, bottom - SURFACE_Y + 8);
  for (let m = 1; m <= spot.depth; m++) {
    const y = SURFACE_Y + m * ppm;
    if (y > bottom - 6) break;
    text(ctx, `${m}m`, x - 10, y + 5, 13, 'rgba(255,255,255,0.75)', { align: 'right' });
  }
  const lure = lureOf(g);
  const d = lure.surface ? 0.15 : g.depth;
  const y = SURFACE_Y + d * ppm;
  // The hook-depth tag clipped to the post.
  ctx.fillStyle = '#ffd45a';
  ctx.beginPath();
  ctx.moveTo(x + 5, y);
  ctx.lineTo(x + 16, y - 7);
  ctx.lineTo(x + 16, y + 7);
  ctx.closePath();
  ctx.fill();
  if (g.phase === 'ready' || g.phase === 'charging') {
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(255,212,90,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(SKIFF_X + 120, y);
    ctx.lineTo(x - 4, y);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, lure.surface ? 'surface fly' : `hook at ${d.toFixed(2).replace(/0$/, '')} m`, x - 18, y - 8, 14, '#ffe7a0', { align: 'right', stroke: 'rgba(0,0,0,0.5)', strokeWidth: 3 });
  }
}

function drawReadyHint(ctx, g) {
  // Reach of the rod on the water: the nearest and farthest a cast can land.
  const rod = rodOf(g);
  const near = landingX(rod, 0);
  const far = landingX(rod, 1);
  ctx.fillStyle = 'rgba(255,230,150,0.18)';
  ctx.fillRect(near, SURFACE_Y - 3, far - near, 6);
  ctx.fillStyle = 'rgba(255,230,150,0.75)';
  ctx.fillRect(far - 2, SURFACE_Y - 9, 4, 18);
  text(ctx, `${rod.name} reach`, far - 6, SURFACE_Y - 14, 13, '#fff1c4', { align: 'right', stroke: 'rgba(0,0,0,0.45)', strokeWidth: 3 });
}

function drawCastMeter(ctx, g) {
  const p = chargePower(g.hold);
  const rod = rodOf(g);
  const tx = landingX(rod, p);
  ctx.strokeStyle = 'rgba(255,240,200,0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.ellipse(tx, SURFACE_Y, 22, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const x = SKIFF_X - 110;
  const y = SURFACE_Y - 230;
  roundRect(ctx, x, y, 34, 150, 10);
  ctx.fillStyle = 'rgba(15,18,28,0.6)';
  ctx.fill();
  const h = 136 * p;
  const grad = ctx.createLinearGradient(0, y + 143, 0, y + 7);
  grad.addColorStop(0, '#7ee08a');
  grad.addColorStop(0.7, '#ffd45a');
  grad.addColorStop(1, '#ff7a4a');
  roundRect(ctx, x + 7, y + 143 - h, 20, h, 6);
  ctx.fillStyle = grad;
  ctx.fill();
  text(ctx, 'CAST', x + 17, y - 8, 14, '#fff', { align: 'center', weight: 'bold' });
}

function drawFightGauge(ctx, g) {
  const f = g.fight;
  const sp = f.fish.species;
  const x = SCENE.w - 446;
  const y = TOP_BAR_H + 12;
  roundRect(ctx, x, y, 420, 112, 12);
  ctx.fillStyle = 'rgba(14,18,30,0.72)';
  ctx.fill();
  text(ctx, `${sp.name}`, x + 16, y + 28, 21, '#ffffff', { weight: 'bold' });
  text(ctx, `${f.fish.kg.toFixed(1)} kg  ·  ${(f.dist / 22).toFixed(0)} m of line out`, x + 404, y + 28, 15, '#cfe3ee', { align: 'right' });
  // Tension: green safe, amber strain, red snap.
  const bx = x + 16;
  const by = y + 42;
  const bw = 388;
  roundRect(ctx, bx, by, bw, 20, 10);
  const zone = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  zone.addColorStop(0, '#2f9a5a');
  zone.addColorStop(0.62, '#8fd06a');
  zone.addColorStop(0.75, '#ffc94a');
  zone.addColorStop(0.9, '#ff6a3a');
  zone.addColorStop(1, '#d81e1e');
  ctx.fillStyle = zone;
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(bx, by, bw * 0.08, 20);
  const nx = bx + bw * Math.min(1, f.tension);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nx, by - 4);
  ctx.lineTo(nx - 7, by - 13);
  ctx.lineTo(nx + 7, by - 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(nx - 2, by - 2, 4, 24);
  text(ctx, 'LINE TENSION', bx + 4, by + 15, 12, 'rgba(255,255,255,0.9)', { weight: 'bold' });
  text(ctx, 'SNAP', bx + bw - 6, by + 15, 12, '#fff', { align: 'right', weight: 'bold' });
  // Fish stamina.
  text(ctx, 'FISH', bx, by + 44, 13, '#cfe3ee', { weight: 'bold' });
  bar(ctx, bx + 44, by + 34, 150, 11, f.stamina, '#6fc3ff');
  const cue = fightCue(f);
  text(ctx, cue.text, bx + bw, by + 46, 18, cue.colour, { align: 'right', weight: 'bold' });
}

function drawNotice(ctx, g) {
  if (!g.notice) return;
  const a = Math.min(1, (3.2 - g.notice.t) * 2);
  ctx.globalAlpha = Math.max(0, a);
  ctx.font = `bold 19px ${SERIF}`;
  const w = ctx.measureText(g.notice.text).width + 40;
  const x = g.phase === 'fight' ? SCENE.w - 26 - w : SCENE.w / 2 - w / 2;
  const y = g.phase === 'fight' ? TOP_BAR_H + 136 : TOP_BAR_H + 16;
  roundRect(ctx, x, y, w, 36, 18);
  ctx.fillStyle = 'rgba(14,18,30,0.75)';
  ctx.fill();
  text(ctx, g.notice.text, x + w / 2, y + 24, 19, g.notice.colour, { align: 'center', weight: 'bold' });
  ctx.globalAlpha = 1;
}

export { coin, GOLD };
