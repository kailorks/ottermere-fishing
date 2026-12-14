// Composes one frame of the lake, back to front: sky, hills, far water, shore, the cross-section with its bed and
// fish, the skiff and rod, the line, bobber and lure, the surface, then splashes.
import { SCENE, SURFACE_Y, SKIFF_X } from '../config.js';
import { paletteAt } from '../world/clock.js';
import { weatherPalette } from '../world/weather.js';
import { drawRain, drawMist } from './weather-fx.js';
import { drawSky, drawHills } from './sky.js';
import { drawFarWater, drawUnderwater, drawDepthFog, drawSurfaceLine, surfaceAt } from './water.js';
import { drawLakebed } from './lakebed.js';
import { drawShoreline } from './shoreline.js';
import { drawFish } from './fish-painter.js';
import { drawAngler } from './angler.js';
import { drawLineSegment, drawBobber, drawLure } from './line-and-float.js';
import { drawParticles } from './particles.js';
import { bobberDip } from '../fish/fish-ai.js';
import { chargePower } from '../gear/cast.js';
import { spotOf, rodOf, lureOf } from '../session.js';

export function drawScene(ctx, g) {
  const t = g.t;
  const pal = weatherPalette(paletteAt(g.minutes));
  const spot = spotOf(g);
  const rod = rodOf(g);
  const lure = lureOf(g);

  ctx.save();
  ctx.beginPath();
  ctx.rect(SCENE.x, SCENE.y, SCENE.w, SCENE.h);
  ctx.clip();

  drawSky(ctx, pal, g.minutes, t);
  drawHills(ctx, pal, t);
  drawFarWater(ctx, pal, g.minutes, t);
  drawMist(ctx, pal, t, 'far');
  drawUnderwater(ctx, pal, g.minutes, t);
  drawLakebed(ctx, spot, pal, t);
  drawShoreline(ctx, spot, pal, t);

  const hooked = g.fight ? g.fight.fish : g.landing ? g.landing.fish : null;
  for (const f of g.fish) {
    if (f === hooked) continue;
    drawFish(ctx, f.species, f.x, f.y, f.len, f.phase, { facing: f.dir, alpha: f.alpha * (f.state === 'flee' ? 0.8 : 0.92) });
  }
  drawDepthFog(ctx, pal);

  // Rod pose by phase.
  let angle = -0.95;
  let bend = 0.05;
  let pull = null;
  if (g.phase === 'charging') angle = -1.0 - chargePower(g.hold) * 1.25;
  else if (g.phase === 'out') {
    angle = g.cast.phase === 'flying' ? -0.55 : -0.75;
    pull = { x: g.cast.x, y: SURFACE_Y };
    bend = g.fish.some((f) => f.state === 'bite') ? 0.55 : 0.08;
  } else if (g.phase === 'fight') {
    angle = -1.05 + g.fight.tension * 0.25;
    bend = Math.min(1, 0.25 + g.fight.tension * 0.85);
    pull = { x: hooked.x, y: hooked.y };
  } else if (g.phase === 'landing' || g.phase === 'card') {
    angle = -1.35;
    bend = 0.2;
  }
  const tip = drawAngler(ctx, t, { angle, bend, pullX: pull?.x, pullY: pull?.y, colour: rod.colour }, {
    night: pal.night || pal.light < 0.5,
    catchCount: g.ledger.catches.length,
  });
  g.tip = tip;

  if (g.phase === 'out' && g.cast) drawCastLine(ctx, g, tip, lure, pal, t);
  if (g.phase === 'fight' && hooked) drawFightLine(ctx, g, tip, hooked, t);
  if (g.phase === 'landing' && hooked) drawLanding(ctx, g, tip, hooked, t);

  drawSurfaceLine(ctx, pal, t);
  drawParticles(ctx, g.particles, t);
  drawMist(ctx, pal, t, 'near');
  drawRain(ctx, pal, t);
  drawVignette(ctx, pal);
  ctx.restore();
}

/** Soft darkening at the frame's edges, deeper at night. */
function drawVignette(ctx, pal) {
  const cx = SCENE.w / 2;
  const cy = SCENE.h * 0.48;
  const v = ctx.createRadialGradient(cx, cy, SCENE.h * 0.38, cx, cy, SCENE.w * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(4,8,18,${0.28 + (1 - pal.light) * 0.2})`);
  ctx.fillStyle = v;
  ctx.fillRect(SCENE.x, SCENE.y, SCENE.w, SCENE.h);
}

function drawCastLine(ctx, g, tip, lure, pal, t) {
  const c = g.cast;
  if (c.phase === 'flying') {
    drawLineSegment(ctx, tip, c, 20, 0.05, t);
    drawLure(ctx, lure, c.x, c.y, t);
    return;
  }
  const dip = bobberDip(g.fish);
  if (lure.bobber) {
    const float = drawBobber(ctx, c.x, t, dip, lure.glow && pal.night);
    drawLineSegment(ctx, tip, { x: c.x, y: float.y - 16 }, 34, 0.05, t);
    ctx.strokeStyle = 'rgba(235,240,235,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.x, float.y);
    ctx.lineTo(c.x + Math.sin(t) * 2, c.y);
    ctx.stroke();
  } else {
    const entry = { x: c.x - c.depth * 18, y: surfaceAt(c.x - c.depth * 18, t) };
    drawLineSegment(ctx, tip, entry, 26, 0.05, t);
    ctx.strokeStyle = 'rgba(235,240,235,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(entry.x, entry.y);
    ctx.lineTo(c.x, c.y - 3 + dip * 0.4);
    ctx.stroke();
  }
  drawLure(ctx, lure, c.x, c.y + (lure.bobber ? dip * 0.6 : 0), t);
  if (g.fish.some((f) => f.state === 'bite')) {
    // The bite reads at a glance: a bold mark over the float.
    const y = SURFACE_Y - 60 + Math.sin(t * 20) * 3;
    ctx.fillStyle = '#ffe14a';
    ctx.strokeStyle = '#3a1a00';
    ctx.lineWidth = 5;
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', c.x, y);
    ctx.fillText('!', c.x, y);
    ctx.textAlign = 'left';
  }
}

function drawFightLine(ctx, g, tip, fish, t) {
  const f = g.fight;
  const tilt = fish.tilt || 0;
  const mouth = { x: fish.x - Math.cos(tilt) * fish.len * 0.45, y: fish.y - Math.sin(tilt) * fish.len * 0.45 };
  const entry = { x: mouth.x - (mouth.y - SURFACE_Y) * 0.35, y: SURFACE_Y };
  const sag = Math.max(0, 40 * (1 - f.tension * 1.6));
  const shake = f.tension > 0.75 ? (f.tension - 0.75) * 10 : 0;
  const airborne = mouth.y < SURFACE_Y + 4;
  if (airborne) drawLineSegment(ctx, tip, mouth, sag, f.tension, t, shake);
  else {
    drawLineSegment(ctx, tip, entry, sag, f.tension, t, shake);
    drawLineSegment(ctx, entry, mouth, sag * 0.2, f.tension, t, shake * 0.5);
  }
  // Spray where the line cuts the surface when it is tight.
  if (f.tension > 0.45 && !airborne) {
    const k = Math.min(1, (f.tension - 0.45) / 0.45);
    // Foam where the line slices the water, and on a run a fan of spray thrown off the taut line.
    ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * k})`;
    ctx.beginPath();
    ctx.ellipse(entry.x + 4, SURFACE_Y + 1, 10 + 10 * k, 2.5 + 1.5 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    const running = f.mode === 'run' || f.mode === 'turn';
    const n = running ? 12 : 5;
    for (let i = 0; i < n; i++) {
      const p = (t * 2.6 + i * 0.618) % 1;
      const reach = 0.55 + ((i * 53) % 10) / 14;
      const lift = 0.45 + ((i * 37) % 10) / 11;
      const x = entry.x + 2 + p * (running ? 46 : 16) * (0.6 + k) * reach;
      const y = SURFACE_Y - 3 - Math.sin(p * Math.PI) * (running ? 24 : 8) * (0.4 + k) * lift;
      ctx.fillStyle = `rgba(235,248,255,${(1 - p) * (0.55 + 0.4 * k)})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.6 + (1 - p) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A pale halo keeps the hooked fish readable against dark water.
  const halo = ctx.createRadialGradient(fish.x, fish.y, 10, fish.x, fish.y, fish.len * 0.75);
  halo.addColorStop(0, 'rgba(210,240,255,0.22)');
  halo.addColorStop(1, 'rgba(210,240,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(fish.x - fish.len, fish.y - fish.len, fish.len * 2, fish.len * 2);
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(tilt);
  drawFish(ctx, fish.species, 0, 0, fish.len * 1.08, fish.phase, {
    facing: -1, wag: f.mode === 'rest' ? 0.6 : f.mode === 'turn' || f.mode === 'leap' ? 2.8 : 1.8, mouthOpen: true,
  });
  ctx.restore();
  // Water streams off a leaping fish.
  if (fish.y < SURFACE_Y) {
    ctx.fillStyle = 'rgba(225,245,255,0.75)';
    for (let i = 0; i < 9; i++) {
      const p = (t * 3 + i * 0.37) % 1;
      ctx.beginPath();
      ctx.arc(fish.x + (i - 4) * fish.len * 0.09, fish.y + 8 + p * 46, 2.2 * (1 - p) + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawLure(ctx, lureOf(g), mouth.x - 4, mouth.y - 2, t);
}

function drawLanding(ctx, g, tip, fish, t) {
  const k = Math.min(1, g.landing.t / 0.9);
  const sx = fish.x;
  const sy = fish.y;
  const ex = SKIFF_X + 90;
  const ey = SURFACE_Y - 120;
  const x = sx + (ex - sx) * k;
  const y = sy + (ey - sy) * k - Math.sin(Math.PI * k) * 70;
  drawLineSegment(ctx, tip, { x: x - fish.len * 0.4, y }, 4, 0.3, t);
  drawFish(ctx, fish.species, x, y, fish.len * 1.1, t * 3, { facing: -1, wag: 2.4, mouthOpen: true });
}
