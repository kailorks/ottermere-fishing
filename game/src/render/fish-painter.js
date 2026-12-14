// Paints every species from its look: a bending body outline, fins and tail by type, colour bands and markings.
// Fish are drawn facing right in local space; facing -1 mirrors them.

const SAMPLES = 26;

function seeded(n) {
  let s = n >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function hashId(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Half-height of the body at u (0 nose, 1 tail root) for a build. */
function profile(look, u) {
  const k = Math.log(0.5) / Math.log(look.peak);
  const blunt = look.snout === 'flat' ? 0.5 : look.snout === 'pike' ? 1.05 : 0.72;
  const core = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, k))), blunt);
  return core * (1 - 0.12 * u) + 0.13 * Math.pow(u, 3);
}

/**
 * Draw one fish. len is the full length in px (tail included); t drives the swimming wave;
 * opts: { facing, alpha, glow, silhouette, wag (0..2), mouthOpen }.
 */
export function drawFish(ctx, species, x, y, len, t = 0, opts = {}) {
  const look = species.look;
  const facing = opts.facing ?? 1;
  const eel = look.tail === 'eel';
  const L = len;
  const bodyL = eel ? L * 0.98 : L * 0.8;
  const H = L * look.ratio * 0.5;
  const wagAmp = (opts.wag ?? 1) * (eel ? 0.09 : 0.05) * L;
  const phase = t * (eel ? 7 : 9) * (species.speed || 1);
  const nose = L * 0.5;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha *= opts.alpha ?? 1;

  // Spine points with their swim bend.
  const top = [];
  const bot = [];
  const mid = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const u = i / SAMPLES;
    const px = nose - u * bodyL;
    const bend = Math.sin(phase - u * (eel ? 7 : 3.2)) * wagAmp * u * u;
    const h = profile(look, u) * H;
    mid.push([px, bend]);
    top.push([px, bend - h]);
    bot.push([px, bend + h * look.belly]);
  }
  const tailRoot = mid[SAMPLES];
  const tailBend = Math.sin(phase - (eel ? 7.4 : 3.6)) * wagAmp * 1.3;

  if (opts.glow || look.glow) {
    ctx.shadowColor = opts.glow || look.glow;
    ctx.shadowBlur = L * 0.25;
  }

  const finFill = opts.silhouette ? opts.silhouette : look.fin;

  // Tail fin.
  if (!eel) drawTail(ctx, look, tailRoot, tailBend, L, H, finFill);

  // Dorsal and anal fins sit behind the body.
  drawBackFins(ctx, look, top, bot, H, L, finFill, phase);

  // Body outline, kept as one path for the fill, the clip and the stroke.
  const body = new Path2D();
  body.moveTo(top[0][0], top[0][1]);
  for (let i = 1; i <= SAMPLES; i++) body.lineTo(top[i][0], top[i][1]);
  if (eel) {
    body.quadraticCurveTo(tailRoot[0] - L * 0.03, tailRoot[1], bot[SAMPLES][0], bot[SAMPLES][1]);
  }
  for (let i = SAMPLES; i >= 0; i--) body.lineTo(bot[i][0], bot[i][1]);
  body.closePath();
  ctx.shadowBlur = opts.glow || look.glow ? L * 0.25 : 0;
  if (opts.silhouette) {
    ctx.fillStyle = opts.silhouette;
    ctx.fill(body);
    ctx.restore();
    return;
  }
  const g = ctx.createLinearGradient(0, -H, 0, H);
  g.addColorStop(0, look.back);
  g.addColorStop(0.45, look.side);
  g.addColorStop(1, look.under);
  ctx.fillStyle = g;
  ctx.fill(body);
  ctx.shadowBlur = 0;

  // Markings, clipped to the body.
  ctx.save();
  ctx.clip(body);
  drawPattern(ctx, species, mid, H, L, bodyL, nose);
  // Soft top-light sheen.
  const sheen = ctx.createLinearGradient(0, -H, 0, H * 0.2);
  sheen.addColorStop(0, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.16)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-L, -H * 1.2, L * 2, H * 1.4);
  ctx.restore();

  // Outline.
  ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.strokeStyle = 'rgba(20,24,28,0.55)';
  ctx.stroke(body);

  // Gill arc, eye and mouth.
  const gi = Math.round(SAMPLES * (look.snout === 'pike' ? 0.2 : 0.24));
  const gx = mid[gi][0];
  const gy = mid[gi][1];
  const gh = profile(look, gi / SAMPLES) * H;
  ctx.beginPath();
  ctx.moveTo(gx + gh * 0.1, gy - gh * 0.75);
  ctx.quadraticCurveTo(gx - gh * 0.35, gy, gx + gh * 0.1, gy + gh * 0.8);
  ctx.strokeStyle = 'rgba(30,30,30,0.45)';
  ctx.lineWidth = Math.max(1, L * 0.014);
  ctx.stroke();

  const ei = look.snout === 'pike' ? 0.09 : look.snout === 'flat' ? 0.07 : 0.1;
  const ep = mid[Math.round(SAMPLES * ei)];
  const eh = profile(look, ei) * H;
  const er = Math.max(1.6, Math.min(H * 0.22, L * 0.045));
  const ex = ep[0];
  const ey = ep[1] - eh * (look.snout === 'flat' ? 0.45 : 0.3);
  ctx.fillStyle = '#f5efd8';
  ctx.beginPath();
  ctx.arc(ex, ey, er, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.arc(ex + er * 0.2, ey, er * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(ex + er * 0.35, ey - er * 0.3, er * 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Mouth.
  ctx.strokeStyle = 'rgba(25,20,18,0.7)';
  ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.beginPath();
  const mo = opts.mouthOpen ? H * 0.18 : 0;
  ctx.moveTo(nose - L * 0.005, mid[0][1] + H * 0.08);
  ctx.lineTo(nose - L * (look.snout === 'pike' ? 0.09 : 0.045), mid[0][1] + H * 0.12 + mo);
  ctx.stroke();

  if (look.barbels) {
    ctx.strokeStyle = look.snout === 'flat' ? '#2b2623' : '#8a7a52';
    ctx.lineWidth = Math.max(1, L * 0.01);
    const wave = Math.sin(phase * 0.6);
    for (const [dy, len2] of [[0.05, 0.22], [0.14, 0.16], [0.2, 0.12]]) {
      if (look.snout !== 'flat' && len2 < 0.2) continue;
      ctx.beginPath();
      ctx.moveTo(nose - L * 0.02, mid[0][1] + H * dy);
      ctx.quadraticCurveTo(nose + L * len2 * 0.4, mid[0][1] + H * (dy + 0.5) + wave * 2, nose + L * len2 * 0.15, mid[0][1] + H * (dy + 1.1) + wave * 3);
      ctx.stroke();
    }
  }

  // Pectoral fin on top of the body.
  const pi = mid[Math.round(SAMPLES * 0.3)];
  ctx.fillStyle = look.fin;
  ctx.globalAlpha *= 0.82;
  ctx.beginPath();
  const flap = Math.sin(phase * 0.8) * 0.25;
  ctx.moveTo(pi[0] + H * 0.1, pi[1] + H * 0.25);
  ctx.quadraticCurveTo(pi[0] - H * 0.7, pi[1] + H * (0.55 + flap), pi[0] - H * 0.95, pi[1] + H * (0.25 + flap));
  ctx.quadraticCurveTo(pi[0] - H * 0.4, pi[1] + H * 0.15, pi[0] + H * 0.1, pi[1] + H * 0.25);
  ctx.fill();
  ctx.restore();
}

function drawTail(ctx, look, root, bend, L, H, fill) {
  const [rx, ry] = root;
  const tl = L * 0.22;
  const spread = Math.max(H * 0.9, L * 0.08);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(rx + L * 0.01, ry - H * 0.12);
  if (look.tail === 'fork' || look.tail === 'crescent') {
    const notch = look.tail === 'crescent' ? 0.55 : 0.4;
    ctx.quadraticCurveTo(rx - tl * 0.5, ry - spread * 0.5 + bend * 0.5, rx - tl, ry - spread + bend);
    ctx.quadraticCurveTo(rx - tl * notch, ry + bend * 0.8, rx - tl, ry + spread + bend);
    ctx.quadraticCurveTo(rx - tl * 0.5, ry + spread * 0.5 + bend * 0.5, rx + L * 0.01, ry + H * 0.12);
  } else {
    // Rounded paddle tail.
    ctx.quadraticCurveTo(rx - tl * 0.6, ry - spread * 0.9 + bend, rx - tl * 0.95, ry + bend * 0.9);
    ctx.quadraticCurveTo(rx - tl * 0.6, ry + spread * 0.9 + bend, rx + L * 0.01, ry + H * 0.12);
  }
  ctx.closePath();
  ctx.fill();
  // Fin rays.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = Math.max(0.6, L * 0.006);
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - tl * 0.85, ry + (spread * k) / 2.4 + bend * 0.9);
    ctx.stroke();
  }
  if (look.finEdge) {
    ctx.strokeStyle = look.finEdge;
    ctx.lineWidth = Math.max(1, L * 0.012);
    ctx.beginPath();
    ctx.moveTo(rx - tl, ry - spread + bend);
    ctx.lineTo(rx - tl * 0.8, ry - spread * 0.7 + bend);
    ctx.stroke();
  }
}

function finShape(ctx, pts, from, to, height, up, spiny, phase) {
  const a = pts[from];
  const b = pts[to];
  ctx.beginPath();
  ctx.moveTo(a[0], a[1] + (up ? 2 : -2));
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const p = pts[Math.round(from + (to - from) * k)];
    const rise = Math.sin(Math.PI * Math.pow(k, 0.7)) * height * (1 + Math.sin(phase + k * 4) * 0.06);
    const sp = spiny && i % 2 === 0 ? 1.25 : 1;
    ctx.lineTo(p[0], p[1] + (up ? -rise * sp : rise * sp));
  }
  ctx.lineTo(b[0], b[1]);
  ctx.closePath();
  ctx.fill();
}

function drawBackFins(ctx, look, top, bot, H, L, fill, phase) {
  ctx.fillStyle = fill;
  const N = SAMPLES;
  const at = (u) => Math.round(N * u);
  switch (look.dorsal) {
    case 'spiny':
      finShape(ctx, top, at(0.28), at(0.55), H * 0.75, true, true, phase);
      finShape(ctx, top, at(0.6), at(0.8), H * 0.5, true, false, phase);
      break;
    case 'rear':
      finShape(ctx, top, at(0.72), at(0.92), H * 0.9, true, false, phase);
      finShape(ctx, bot, at(0.74), at(0.93), H * 0.8, false, false, phase);
      return;
    case 'long':
      finShape(ctx, top, at(0.3), at(0.85), H * 0.45, true, false, phase);
      break;
    case 'sail':
      finShape(ctx, top, at(0.25), at(0.75), H * 0.95, true, false, phase);
      break;
    case 'small':
      finShape(ctx, top, at(0.3), at(0.42), H * 0.5, true, false, phase);
      finShape(ctx, top, at(0.75), at(0.86), H * 0.25, true, false, phase);
      break;
    case 'eel':
      finShape(ctx, top, at(0.35), at(1), H * 0.55, true, false, phase);
      finShape(ctx, bot, at(0.45), at(1), H * 0.5, false, false, phase);
      return;
    default:
      finShape(ctx, top, at(0.32), at(0.6), H * 0.6, true, false, phase);
  }
  // Anal fin.
  finShape(ctx, bot, at(0.62), at(0.82), H * 0.45, false, false, phase);
  // Pelvic fin.
  finShape(ctx, bot, at(0.34), at(0.44), H * 0.4, false, false, phase);
}

function drawPattern(ctx, species, mid, H, L, bodyL, nose) {
  const look = species.look;
  const rnd = seeded(hashId(species.id));
  const at = (u) => mid[Math.min(SAMPLES, Math.max(0, Math.round(u * SAMPLES)))];
  ctx.fillStyle = look.mark;
  ctx.strokeStyle = look.mark;
  switch (look.pattern) {
    case 'stripes': {
      ctx.globalAlpha *= 0.75;
      for (let i = 0; i < 6; i++) {
        const u = 0.28 + i * 0.11;
        const p = at(u);
        ctx.beginPath();
        ctx.moveTo(p[0] + L * 0.025, p[1] - H * 1.1);
        ctx.quadraticCurveTo(p[0] - L * 0.015, p[1] - H * 0.1, p[0] + L * 0.01, p[1] + H * 0.45);
        ctx.lineTo(p[0] - L * 0.02, p[1] + H * 0.45);
        ctx.quadraticCurveTo(p[0] - L * 0.045, p[1] - H * 0.1, p[0] - L * 0.02, p[1] - H * 1.1);
        ctx.fill();
      }
      break;
    }
    case 'spots': {
      ctx.globalAlpha *= 0.85;
      for (let i = 0; i < 46; i++) {
        const u = 0.15 + rnd() * 0.82;
        const p = at(u);
        const yy = p[1] + (rnd() - 0.6) * H * 1.5;
        ctx.beginPath();
        ctx.ellipse(p[0], yy, L * (0.012 + rnd() * 0.01), H * (0.08 + rnd() * 0.05), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'band': {
      ctx.globalAlpha *= 0.7;
      ctx.lineWidth = H * 0.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 2; i <= SAMPLES; i++) {
        const p = mid[i];
        if (i === 2) ctx.moveTo(p[0], p[1] + H * 0.05);
        else ctx.lineTo(p[0], p[1] + H * 0.05);
      }
      ctx.stroke();
      ctx.globalAlpha /= 0.7;
      ctx.fillStyle = '#1d1f1a';
      for (let i = 0; i < 40; i++) {
        const p = at(0.12 + rnd() * 0.85);
        ctx.beginPath();
        ctx.arc(p[0], p[1] - H * (0.2 + rnd() * 0.75), Math.max(0.8, L * 0.007), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'cheek': {
      const p = at(0.18);
      ctx.beginPath();
      ctx.ellipse(p[0], p[1] - H * 0.05, H * 0.2, H * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha *= 0.35;
      ctx.fillStyle = '#ffd07a';
      for (let i = 0; i < 30; i++) {
        const q = at(0.25 + rnd() * 0.7);
        ctx.beginPath();
        ctx.arc(q[0], q[1] + (rnd() - 0.5) * H * 1.4, H * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'mottle': {
      ctx.globalAlpha *= 0.55;
      for (let i = 0; i < 26; i++) {
        const p = at(0.08 + rnd() * 0.9);
        ctx.beginPath();
        ctx.ellipse(p[0], p[1] - H * rnd() * 0.9, L * (0.02 + rnd() * 0.03), H * (0.1 + rnd() * 0.15), rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'glowdots': {
      ctx.shadowColor = look.glow;
      ctx.shadowBlur = 6;
      for (let i = 0; i < 18; i++) {
        const p = at(0.08 + i * 0.05);
        ctx.beginPath();
        ctx.arc(p[0], p[1] + H * 0.05, Math.max(1, H * 0.22), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      break;
    }
    case 'scales':
    case 'crescents':
    case 'sheen': {
      ctx.globalAlpha *= look.pattern === 'sheen' ? 0.25 : 0.5;
      ctx.lineWidth = Math.max(0.7, L * 0.006);
      const r = H * (look.pattern === 'scales' ? 0.2 : 0.15);
      for (let row = -3; row <= 3; row++) {
        for (let u = 0.2; u < 0.97; u += r / bodyL * 1.6) {
          const p = at(u);
          const yy = p[1] + row * r * 1.1 + ((Math.round(u * 50) % 2) * r * 0.5);
          ctx.beginPath();
          ctx.arc(p[0], yy, r, Math.PI * 0.6, Math.PI * 1.4);
          ctx.stroke();
        }
      }
      if (look.pattern === 'crescents') {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = look.glow;
        ctx.shadowBlur = 8;
        for (let i = 0; i < 5; i++) {
          const p = at(0.3 + i * 0.12);
          ctx.beginPath();
          ctx.arc(p[0], p[1] - H * 0.25, H * 0.12, 0.3, Math.PI - 0.3);
          ctx.lineWidth = Math.max(1, H * 0.06);
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      }
      break;
    }
    case 'pale': {
      ctx.globalAlpha *= 0.8;
      for (let i = 0; i < 34; i++) {
        const p = at(0.14 + rnd() * 0.83);
        ctx.beginPath();
        ctx.arc(p[0], p[1] - H * (rnd() * 0.85), Math.max(0.9, L * 0.009), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default:
      break;
  }
}

/** A small side-on icon for ledgers and journals. */
export function drawFishIcon(ctx, species, x, y, w, opts = {}) {
  drawFish(ctx, species, x, y, w, 0.35, { wag: 0.2, ...opts });
}
