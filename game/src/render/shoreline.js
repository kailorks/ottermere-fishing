// What stands above the water at each spot: reed beds, the old bridge's last arch, spring pines, Lantern Pier.
import { SCENE, SURFACE_Y } from '../config.js';
import { HORIZON_Y } from './sky.js';

export function drawShoreline(ctx, spot, pal, t) {
  if (spot.shore === 'reeds') drawReeds(ctx, pal, t);
  if (spot.shore === 'bridge') drawBridgeArch(ctx, pal);
  if (spot.shore === 'pines') drawPines(ctx, pal);
  if (spot.shore === 'pier') drawPier(ctx, pal, t);
}

function drawReeds(ctx, pal, t) {
  const col = pal.night ? '#24331f' : '#5c7a2e';
  const head = pal.night ? '#3a2e22' : '#7a5530';
  for (let i = 0; i < 46; i++) {
    const x = 600 + (i * 7.3) % 330;
    const h = 60 + ((i * 53) % 70);
    const sway = Math.sin(t * 1.3 + i * 0.7) * 5;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y + 4);
    ctx.quadraticCurveTo(x + sway * 0.4, SURFACE_Y - h / 2, x + sway, SURFACE_Y - h);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.ellipse(x + sway, SURFACE_Y - h - 6, 3, 9, sway * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Lily pads on the surface.
  ctx.fillStyle = pal.night ? '#24402a' : '#4f8a3c';
  for (const x of [520, 600, 760, 840]) {
    ctx.beginPath();
    ctx.ellipse(x + 6, SURFACE_Y + 1, 20, 5, 0, 0.3, Math.PI * 2);
    ctx.lineTo(x + 6, SURFACE_Y + 1);
    ctx.fill();
  }
  ctx.fillStyle = '#f5d8e6';
  ctx.beginPath();
  ctx.arc(606, SURFACE_Y - 3, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBridgeArch(ctx, pal) {
  // A lone standing pier of the drowned bridge, far out.
  const stone = pal.night ? '#2c2d3a' : '#8c8476';
  const shade = pal.night ? '#1e1f2a' : '#6b6458';
  ctx.fillStyle = stone;
  ctx.fillRect(720, HORIZON_Y - 46, 34, SURFACE_Y - HORIZON_Y + 46);
  ctx.fillRect(838, HORIZON_Y - 30, 30, SURFACE_Y - HORIZON_Y + 30);
  ctx.strokeStyle = stone;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(796, HORIZON_Y - 22, 58, Math.PI * 1.02, Math.PI * 1.55);
  ctx.stroke();
  ctx.fillStyle = shade;
  ctx.fillRect(740, HORIZON_Y - 46, 14, SURFACE_Y - HORIZON_Y + 46);
  ctx.fillStyle = pal.night ? '#25402c' : '#5f8a48';
  ctx.fillRect(716, HORIZON_Y - 50, 40, 6);
}

function drawPines(ctx, pal) {
  const col = pal.night ? '#0f1a1c' : '#2f4d3a';
  for (const [x, h] of [[760, 150], [810, 190], [865, 165], [905, 130]]) {
    ctx.fillStyle = col;
    for (let k = 0; k < 5; k++) {
      const y = SURFACE_Y - 18 - h + k * (h / 5);
      const w = 14 + k * 9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - w, y + h / 4);
      ctx.lineTo(x + w, y + h / 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(x - 3, SURFACE_Y - 20, 6, 20);
  }
  ctx.fillStyle = pal.night ? '#20262a' : '#6d6a5e';
  ctx.beginPath();
  ctx.ellipse(840, SURFACE_Y - 6, 110, 18, 0, Math.PI, 0);
  ctx.fill();
}

function drawPier(ctx, pal, t) {
  // Deck from the right edge with posts and two lamps.
  ctx.fillStyle = pal.night ? '#3a2b20' : '#6e5038';
  ctx.fillRect(680, SURFACE_Y - 70, SCENE.w - 680, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(680, SURFACE_Y - 60, SCENE.w - 680, 4);
  for (const x of [700, 790, 880]) {
    ctx.fillStyle = pal.night ? '#2e2219' : '#5e4532';
    ctx.fillRect(x - 4, SURFACE_Y - 110, 8, 40);
  }
  for (const x of [700, 880]) {
    const glow = pal.night || pal.light < 0.6;
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(x - 2, SURFACE_Y - 150, 4, 40);
    ctx.fillStyle = glow ? '#ffd890' : '#d8d0b0';
    ctx.fillRect(x - 8, SURFACE_Y - 166, 16, 18);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(x - 10, SURFACE_Y - 170, 20, 4);
    if (glow) {
      const flick = 0.85 + Math.sin(t * 9 + x) * 0.08;
      const g = ctx.createRadialGradient(x, SURFACE_Y - 157, 4, x, SURFACE_Y - 157, 150);
      g.addColorStop(0, `rgba(255,214,130,${0.55 * flick})`);
      g.addColorStop(1, 'rgba(255,214,130,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 150, SURFACE_Y - 300, 300, 300);
      // Lamp light on the water.
      const r = ctx.createLinearGradient(0, SURFACE_Y, 0, SURFACE_Y + 170);
      r.addColorStop(0, `rgba(255,210,120,${0.28 * flick})`);
      r.addColorStop(1, 'rgba(255,210,120,0)');
      ctx.fillStyle = r;
      ctx.fillRect(x - 40, SURFACE_Y, 80, 170);
    }
  }
}
