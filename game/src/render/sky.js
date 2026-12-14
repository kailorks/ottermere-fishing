// Sky, sun or moon, stars, clouds and the far hills, all lit by the clock's palette.
import { SCENE, SURFACE_Y, TOP_BAR_H } from '../config.js';
import { sunAt } from '../world/clock.js';

export const HORIZON_Y = SURFACE_Y - 26;

const STARS = Array.from({ length: 90 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  return { x: (a - Math.floor(a)) * SCENE.w, y: TOP_BAR_H + (b - Math.floor(b)) * (HORIZON_Y - TOP_BAR_H - 40), r: 0.6 + Math.abs((a * 7) % 1) * 1.3, p: i };
});

export function sunPosition(minutes) {
  const s = sunAt(minutes);
  return { ...s, x: 70 + s.k * (SCENE.w - 140), y: HORIZON_Y + 10 - s.lift * 250 };
}

export function drawSky(ctx, pal, minutes, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.72, pal.skyLow);
  g.addColorStop(1, pal.haze);
  ctx.fillStyle = g;
  ctx.fillRect(SCENE.x, 0, SCENE.w, HORIZON_Y + 2);

  if (pal.stars > 0.02) {
    for (const s of STARS) {
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + s.p * 1.7);
      ctx.globalAlpha = pal.stars * tw * (1 - s.y / HORIZON_Y * 0.6);
      ctx.fillStyle = '#fff8e8';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const sun = sunPosition(minutes);
  // Cloud cover veils the sun or moon.
  ctx.globalAlpha = pal.weather ? pal.weather.sun : 1;
  if (sun.kind === 'sun') {
    const low = 1 - sun.lift;
    const core = low > 0.6 ? '#ffb057' : low > 0.3 ? '#ffe08a' : '#fff6d8';
    const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 170);
    glow.addColorStop(0, `rgba(255,230,170,${0.55 + low * 0.3})`);
    glow.addColorStop(0.25, `rgba(255,190,120,${0.25 + low * 0.2})`);
    glow.addColorStop(1, 'rgba(255,180,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 180, sun.y - 180, 360, 360);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 110);
    glow.addColorStop(0, 'rgba(220,225,255,0.45)');
    glow.addColorStop(1, 'rgba(200,210,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 120, sun.y - 120, 240, 240);
    ctx.fillStyle = '#eef0ff';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160,170,210,0.55)';
    for (const [dx, dy, r] of [[-6, -4, 5], [7, 5, 4], [2, -10, 3]]) {
      ctx.beginPath();
      ctx.arc(sun.x + dx, sun.y + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalAlpha = 1;
  drawClouds(ctx, pal, t);
  if (!pal.night && !(pal.weather && pal.weather.rain)) drawBirds(ctx, pal, t);
}

function drawBirds(ctx, pal, t) {
  ctx.strokeStyle = pal.light < 0.75 ? 'rgba(40,30,50,0.7)' : 'rgba(40,50,60,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const x = ((t * 18 + i * 60) % (SCENE.w + 200)) - 100 + i * 30;
    const y = 150 + i * 14 + Math.sin(t + i) * 6;
    const flap = Math.sin(t * 6 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - flap);
    ctx.quadraticCurveTo(x - 4, y - 3, x, y);
    ctx.quadraticCurveTo(x + 4, y - 3, x + 9, y - flap);
    ctx.stroke();
  }
}

function drawClouds(ctx, pal, t) {
  const cover = pal.weather ? pal.weather.cloud : 0.5;
  const grey = pal.weather ? pal.weather.grey : 0;
  const dull = grey > 0.3 && !pal.night;
  const tint = pal.night ? 'rgba(90,100,150,0.35)' : dull ? 'rgba(212,217,224,0.85)'
    : pal.light < 0.75 ? 'rgba(255,190,170,0.55)' : 'rgba(255,255,255,0.75)';
  const shade = pal.night ? 'rgba(40,45,80,0.3)' : dull ? 'rgba(88,95,110,0.32)' : 'rgba(120,110,140,0.18)';
  const clouds = [
    [120, 120, 1.2], [420, 90, 0.9], [700, 150, 1.4], [260, 200, 0.7], [860, 80, 0.8],
    [560, 60, 1.5], [40, 70, 1.3], [980, 130, 1.1], [330, 150, 1.6], [770, 210, 0.9], [610, 190, 1.2],
  ].slice(0, Math.round(3 + cover * 4));
  if (grey > 0) {
    // A low grey deck under the scattered clouds on dull days.
    const deck = ctx.createLinearGradient(0, 0, 0, 230);
    const c = pal.night ? '40,46,66' : '150,158,168';
    deck.addColorStop(0, `rgba(${c},${0.55 * grey + 0.2})`);
    deck.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = deck;
    ctx.fillRect(SCENE.x, 0, SCENE.w, 230);
  }
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + t * 6 * s) % (SCENE.w + 300)) - 150;
    ctx.fillStyle = shade;
    blob(ctx, x + 6, cy + 8, s);
    ctx.fillStyle = tint;
    blob(ctx, x, cy, s);
  }
}

function blob(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 70 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 30 * s, y - 10 * s, 34 * s, 18 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 22 * s, y - 14 * s, 40 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function ridge(x, seed, amp) {
  return Math.sin(x * 0.006 + seed) * amp + Math.sin(x * 0.017 + seed * 2.3) * amp * 0.45 + Math.sin(x * 0.041 + seed * 5.1) * amp * 0.18;
}

/** Three hill layers, the nearest topped with pines; a cabin with a lit window sits on the middle one. */
export function drawHills(ctx, pal, t) {
  const layers = [
    { base: HORIZON_Y - 70, amp: 34, seed: 1.3, col: pal.hill[0] },
    { base: HORIZON_Y - 36, amp: 22, seed: 4.1, col: pal.hill[1] },
    { base: HORIZON_Y - 12, amp: 12, seed: 7.7, col: pal.hill[2] },
  ];
  layers.forEach((L, li) => {
    ctx.fillStyle = L.col;
    ctx.beginPath();
    ctx.moveTo(0, HORIZON_Y + 2);
    for (let x = 0; x <= SCENE.w; x += 8) ctx.lineTo(x, L.base - ridge(x, L.seed, L.amp));
    ctx.lineTo(SCENE.w, HORIZON_Y + 2);
    ctx.closePath();
    ctx.fill();
    if (li === 2) {
      for (let x = 10; x < SCENE.w; x += 23) {
        const h = 18 + ((Math.sin(x * 3.1) + 1) * 9);
        const y = L.base - ridge(x, L.seed, L.amp) + 4;
        ctx.beginPath();
        ctx.moveTo(x, y - h);
        ctx.lineTo(x - 7, y);
        ctx.lineTo(x + 7, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (li === 1) {
      const cx = 610;
      const cy = L.base - ridge(cx, L.seed, L.amp);
      ctx.fillRect(cx - 14, cy - 16, 28, 18);
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy - 15);
      ctx.lineTo(cx, cy - 28);
      ctx.lineTo(cx + 18, cy - 15);
      ctx.fill();
      ctx.fillStyle = pal.night || pal.light < 0.65 ? '#ffd27a' : 'rgba(40,40,40,0.4)';
      ctx.fillRect(cx - 5, cy - 11, 6, 6);
      if (pal.night || pal.light < 0.65) {
        const glow = ctx.createRadialGradient(cx - 2, cy - 8, 1, cx - 2, cy - 8, 26);
        glow.addColorStop(0, 'rgba(255,210,120,0.5)');
        glow.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(cx - 30, cy - 34, 56, 52);
      }
    }
  });
}
