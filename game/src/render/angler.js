// Bramble the otter in a sou'wester, the skiff with its stern lantern and catch bucket, and the rod,
// which bends toward whatever pulls the line. Returns the rod tip so the line can be drawn from it.
import { SKIFF_X, SURFACE_Y } from '../config.js';

const FUR = '#7a5134';
const FUR_DARK = '#5a3a25';
const BELLY = '#d2ab82';
const HAT = '#f2c230';
const SCALE = 1.3; // the otter, skiff and rod are drawn at this size

export function skiffBob(t) {
  return { dy: Math.sin(t * 1.4) * 2.2, tilt: Math.sin(t * 1.1 + 0.6) * 0.018 };
}

/**
 * rod: { angle (radians, 0 = right, negative = up), bend 0..1, pullX, pullY (where the line goes), colour }
 * catchCount draws fish tails in the bucket; night lights the lantern.
 */
export function drawAngler(ctx, t, rod, opts = {}) {
  const { dy, tilt } = skiffBob(t);
  ctx.save();
  ctx.translate(SKIFF_X, SURFACE_Y + dy);
  ctx.rotate(tilt);
  ctx.scale(SCALE, SCALE);

  // Lantern pole at the stern.
  ctx.strokeStyle = '#3b2a1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-84, -12);
  ctx.lineTo(-92, -70);
  ctx.stroke();
  ctx.fillStyle = '#2d2d2d';
  ctx.fillRect(-100, -86, 16, 4);
  ctx.fillStyle = opts.night ? '#ffd27a' : '#e8dcb0';
  ctx.fillRect(-98, -82, 12, 14);
  if (opts.night) {
    const g = ctx.createRadialGradient(-92, -75, 2, -92, -75, 90);
    g.addColorStop(0, 'rgba(255,210,120,0.55)');
    g.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-190, -170, 200, 200);
  }

  // Catch bucket with tails poking out, one per fish (up to six).
  const tails = Math.min(6, opts.catchCount || 0);
  for (let i = 0; i < tails; i++) {
    const x = -64 + i * 4;
    ctx.fillStyle = ['#c9b544', '#6f8f45', '#b9c3b4', '#ece0b8', '#9a8f72', '#f07a2c'][i];
    ctx.beginPath();
    ctx.moveTo(x, -30);
    ctx.lineTo(x - 6, -44 - (i % 2) * 4);
    ctx.lineTo(x + 6, -44 - (i % 2) * 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#4c6a7a';
  ctx.beginPath();
  ctx.moveTo(-74, -32);
  ctx.lineTo(-40, -32);
  ctx.lineTo(-44, -8);
  ctx.lineTo(-70, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6d8fa0';
  ctx.fillRect(-75, -34, 36, 4);

  // Otter body, seated on the thwart.
  const ox = 6;
  ctx.fillStyle = FUR_DARK;
  ctx.beginPath(); // tail over the stern side
  ctx.moveTo(-14, -20);
  ctx.quadraticCurveTo(-36, -14, -40, -26);
  ctx.quadraticCurveTo(-30, -24, -12, -30);
  ctx.fill();
  ctx.fillStyle = FUR;
  ctx.beginPath();
  ctx.ellipse(ox, -48, 21, 30, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BELLY;
  ctx.beginPath();
  ctx.ellipse(ox + 8, -44, 11, 22, -0.12, 0, Math.PI * 2);
  ctx.fill();

  // Head.
  const hx = ox + 8;
  const hy = -88;
  ctx.fillStyle = FUR;
  ctx.beginPath();
  ctx.arc(hx, hy, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BELLY;
  ctx.beginPath();
  ctx.ellipse(hx + 13, hy + 5, 11, 8, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath();
  ctx.ellipse(hx + 23, hy + 1, 4.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx + 7, hy - 3, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(hx + 7.8, hy - 4, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 0.9;
  for (const k of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(hx + 17, hy + 6 + k * 2);
    ctx.lineTo(hx + 34, hy + 4 + k * 5);
    ctx.stroke();
  }
  // Sou'wester hat.
  ctx.fillStyle = HAT;
  ctx.beginPath();
  ctx.ellipse(hx - 2, hy - 10, 27, 6, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy - 13, 15, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d9a91f';
  ctx.fillRect(hx - 15, hy - 15, 30, 3);

  // Skiff hull.
  const hull = new Path2D();
  hull.moveTo(-104, -16);
  hull.lineTo(98, -16);
  hull.quadraticCurveTo(86, 14, 66, 16);
  hull.lineTo(-84, 16);
  hull.quadraticCurveTo(-100, 4, -104, -16);
  hull.closePath();
  const hg = ctx.createLinearGradient(0, -16, 0, 16);
  hg.addColorStop(0, '#9a6a40');
  hg.addColorStop(1, '#5a3a22');
  ctx.fillStyle = hg;
  ctx.fill(hull);
  ctx.strokeStyle = 'rgba(40,24,12,0.5)';
  ctx.lineWidth = 1.2;
  for (const y of [-6, 4]) {
    ctx.beginPath();
    ctx.moveTo(-100, y);
    ctx.lineTo(92, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#2f6f7a';
  ctx.fillRect(-106, -20, 206, 6);
  ctx.fillStyle = '#f2ead0';
  ctx.font = 'bold 10px Georgia, serif';
  ctx.fillText('PEBBLE', 40, -3);

  // Arm and rod.
  const base = { x: ox + 26, y: -56 };
  const tip = drawRod(ctx, base, rod);
  ctx.strokeStyle = FUR;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ox + 10, -62);
  ctx.lineTo(base.x - 2, base.y + 2);
  ctx.stroke();
  ctx.fillStyle = FUR_DARK;
  ctx.beginPath();
  ctx.arc(base.x, base.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rod tip in scene space.
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  return { x: SKIFF_X + (tip.x * c - tip.y * s) * SCALE, y: SURFACE_Y + dy + (tip.x * s + tip.y * c) * SCALE };
}

function drawRod(ctx, base, rod) {
  const len = rod.length || 210;
  const a = rod.angle;
  const straight = { x: base.x + Math.cos(a) * len, y: base.y + Math.sin(a) * len };
  // Bend the tip toward the pull, in local space (the pull point arrives in scene space relative to the skiff).
  const bend = Math.min(1, rod.bend || 0);
  let tip = straight;
  if (rod.pullX !== undefined) {
    const px = (rod.pullX - SKIFF_X) / SCALE;
    const py = (rod.pullY - SURFACE_Y) / SCALE;
    const dx = px - straight.x;
    const dyy = py - straight.y;
    const d = Math.hypot(dx, dyy) || 1;
    tip = { x: straight.x + (dx / d) * bend * 70, y: straight.y + (dyy / d) * bend * 70 };
  }
  const ctrl = { x: base.x + Math.cos(a) * len * 0.6, y: base.y + Math.sin(a) * len * 0.6 };
  // Handle and reel.
  ctx.strokeStyle = '#c9a06a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(base.x - Math.cos(a) * 22, base.y - Math.sin(a) * 22);
  ctx.lineTo(base.x + Math.cos(a) * 8, base.y + Math.sin(a) * 8);
  ctx.stroke();
  ctx.fillStyle = '#8b9399';
  ctx.beginPath();
  ctx.arc(base.x - Math.cos(a) * 6 + 6, base.y - Math.sin(a) * 6 + 6, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b4146';
  ctx.beginPath();
  ctx.arc(base.x - Math.cos(a) * 6 + 6, base.y - Math.sin(a) * 6 + 6, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Blank, thick to thin.
  ctx.strokeStyle = rod.colour || '#7a5233';
  for (const [w, k] of [[5, 0.45], [3.4, 0.75], [2, 1]]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    // Partial quadratic up to k.
    const qx = base.x + (ctrl.x - base.x) * k;
    const qy = base.y + (ctrl.y - base.y) * k;
    const ex = (1 - k) * (1 - k) * base.x + 2 * (1 - k) * k * ctrl.x + k * k * tip.x;
    const ey = (1 - k) * (1 - k) * base.y + 2 * (1 - k) * k * ctrl.y + k * k * tip.y;
    ctx.quadraticCurveTo(qx, qy, ex, ey);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8e2d0';
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, 2, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}
