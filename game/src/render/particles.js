// Splash droplets, surface ripples, rising bubbles and floating coin pop-ups.
import { SURFACE_Y } from '../config.js';

export function makeParticles() {
  return { drops: [], ripples: [], bubbles: [], pops: [] };
}

export function splash(p, x, size, rand = Math.random) {
  for (let i = 0; i < 10 + size * 18; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.8;
    const v = 120 + rand() * 260 * size;
    p.drops.push({ x, y: SURFACE_Y - 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9 + rand() * 0.5, r: 1.5 + rand() * 2.5 * size });
  }
  ripple(p, x, 1 + size);
  ripple(p, x, 0.6 + size, 0.15);
}

export function ripple(p, x, strength = 1, delay = 0) {
  p.ripples.push({ x, age: -delay, life: 1.6, strength });
}

export function bubble(p, x, y, rand = Math.random) {
  p.bubbles.push({ x, y, r: 1.5 + rand() * 2.5, vy: -30 - rand() * 30, life: 2.5, wob: rand() * 6 });
}

export function popText(p, x, y, text, colour = '#ffe07a') {
  p.pops.push({ x, y, text, colour, age: 0, life: 1.8 });
}

export function updateParticles(p, dt) {
  for (const d of p.drops) {
    d.vy += 700 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.life -= dt;
    if (d.y > SURFACE_Y + 2 && d.vy > 0) d.life = 0;
  }
  p.drops = p.drops.filter((d) => d.life > 0);
  for (const r of p.ripples) r.age += dt;
  p.ripples = p.ripples.filter((r) => r.age < r.life);
  for (const b of p.bubbles) {
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.y < SURFACE_Y + 2) b.life = 0;
  }
  p.bubbles = p.bubbles.filter((b) => b.life > 0);
  for (const q of p.pops) q.age += dt;
  p.pops = p.pops.filter((q) => q.age < q.life);
}

export function drawParticles(ctx, p, t) {
  for (const r of p.ripples) {
    if (r.age < 0) continue;
    const k = r.age / r.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(r.x, SURFACE_Y + 1, 8 + k * 60 * r.strength, 2 + k * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(225,245,255,0.85)';
  for (const d of p.drops) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(220,245,255,0.6)';
  ctx.lineWidth = 1;
  for (const b of p.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(t * 4 + b.wob) * 2, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const q of p.pops) {
    const k = q.age / q.life;
    ctx.globalAlpha = 1 - k * k;
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,20,30,0.7)';
    ctx.strokeText(q.text, q.x, q.y - k * 50);
    ctx.fillStyle = q.colour;
    ctx.fillText(q.text, q.x, q.y - k * 50);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}
