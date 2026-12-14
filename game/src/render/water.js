// The lake: the far water strip that mirrors the sky, the cross-section under the surface with light shafts
// and drifting motes, and the moving surface line drawn last over everything below it.
import { SCENE, SURFACE_Y, VIEW_H } from '../config.js';
import { HORIZON_Y, sunPosition } from './sky.js';

export function surfaceAt(x, t) {
  return SURFACE_Y + Math.sin(x * 0.035 + t * 1.6) * 2.2 + Math.sin(x * 0.011 - t * 0.9) * 1.6;
}

/** The distant lake surface between the hills and the cross-section line. */
export function drawFarWater(ctx, pal, minutes, t) {
  const g = ctx.createLinearGradient(0, HORIZON_Y, 0, SURFACE_Y);
  g.addColorStop(0, pal.haze);
  g.addColorStop(1, pal.water);
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON_Y, SCENE.w, SURFACE_Y - HORIZON_Y + 2);
  // Reflected hill shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, HORIZON_Y, SCENE.w, 6);

  const sun = sunPosition(minutes);
  if (sun.y < HORIZON_Y) {
    const bright = sun.kind === 'sun' ? 'rgba(255,226,160,' : 'rgba(220,225,255,';
    for (let row = 0; row < 7; row++) {
      const y = HORIZON_Y + 4 + row * 3.4;
      const spread = 10 + row * 7;
      for (let k = -2; k <= 2; k++) {
        const w = 6 + ((Math.sin(t * 3 + row * 2 + k * 1.3) + 1) * 0.5) * spread * 0.5;
        const x = sun.x + k * spread * 0.45 + Math.sin(t * 2 + row + k) * 3;
        ctx.fillStyle = `${bright}${0.65 - row * 0.07})`;
        ctx.fillRect(x - w / 2, y, w, 1.6);
      }
    }
  }
}

/** Under the surface: depth gradient, light shafts and floating motes. */
export function drawUnderwater(ctx, pal, minutes, t) {
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW_H);
  g.addColorStop(0, pal.water);
  g.addColorStop(0.55, pal.deep);
  g.addColorStop(1, pal.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE_Y, SCENE.w, VIEW_H - SURFACE_Y);

  // Light shafts slant from the sun's side.
  const sun = sunPosition(minutes);
  const slant = (sun.x - SCENE.w / 2) * -0.25;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 135 + Math.sin(t * 0.4 + i * 1.9) * 24;
    const w = 26 + (i % 3) * 16;
    const a = (0.05 + 0.03 * Math.sin(t * 0.7 + i)) * pal.light;
    const sg = ctx.createLinearGradient(0, SURFACE_Y, 0, SURFACE_Y + 330);
    sg.addColorStop(0, `rgba(200,240,255,${a})`);
    sg.addColorStop(1, 'rgba(200,240,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + w, SURFACE_Y);
    ctx.lineTo(x + w * 2.2 + slant, SURFACE_Y + 330);
    ctx.lineTo(x + slant, SURFACE_Y + 330);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Drifting motes.
  ctx.fillStyle = pal.night ? 'rgba(180,220,255,0.25)' : 'rgba(230,250,255,0.35)';
  for (let i = 0; i < 60; i++) {
    const a = Math.sin(i * 91.7) * 1000;
    const bx = (a - Math.floor(a)) * SCENE.w;
    const by = SURFACE_Y + 20 + ((Math.sin(i * 13.3) + 1) / 2) * (VIEW_H - SURFACE_Y - 40);
    const x = (bx + t * (4 + (i % 5))) % SCENE.w;
    const y = by + Math.sin(t * 0.8 + i) * 6;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

/** Darkens the deep water so fish fade with depth; drawn over the fish and the bed. */
export function drawDepthFog(ctx, pal) {
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW_H);
  const [r, gg, b] = pal.waterRgb;
  g.addColorStop(0, `rgba(${r},${gg},${b},0.0)`);
  g.addColorStop(0.5, `rgba(${r >> 1},${gg >> 1},${b >> 1},0.12)`);
  g.addColorStop(1, 'rgba(0,6,14,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE_Y, SCENE.w, VIEW_H - SURFACE_Y);
}

/** The surface line: a bright wavy edge with a soft band under it. */
export function drawSurfaceLine(ctx, pal, t) {
  ctx.beginPath();
  ctx.moveTo(0, surfaceAt(0, t));
  for (let x = 6; x <= SCENE.w; x += 6) ctx.lineTo(x, surfaceAt(x, t));
  ctx.lineTo(SCENE.w, SURFACE_Y + 12);
  ctx.lineTo(0, SURFACE_Y + 12);
  ctx.closePath();
  ctx.fillStyle = pal.night ? 'rgba(120,150,200,0.14)' : 'rgba(220,245,255,0.16)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, surfaceAt(0, t));
  for (let x = 6; x <= SCENE.w; x += 6) ctx.lineTo(x, surfaceAt(x, t));
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = pal.night ? 'rgba(170,190,240,0.7)' : 'rgba(255,255,255,0.75)';
  ctx.stroke();

  // Glints riding the waves.
  ctx.fillStyle = pal.night ? 'rgba(200,210,255,0.5)' : 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 37 + t * 22) % SCENE.w;
    const w = 6 + (i % 4) * 4;
    ctx.fillRect(x, surfaceAt(x, t) + 4 + (i % 3) * 3, w, 1.2);
  }
}
