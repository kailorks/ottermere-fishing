// The fishing line, the bobber and the lure on the hook. Slack line sags; a strained line runs straight
// and warms from pale to red, trembling as it nears breaking.
import { surfaceAt } from './water.js';

function tensionColour(k) {
  const r = Math.round(235 + 20 * k);
  const g = Math.round(240 - 170 * k);
  const b = Math.round(235 - 190 * k);
  return `rgb(${r},${g},${b})`;
}

/** Line from a to b with sag px of droop in the middle (0 = straight), trembling with shake. */
export function drawLineSegment(ctx, a, b, sag, tension, t, shake = 0) {
  const mx = (a.x + b.x) / 2 + Math.sin(t * 60) * shake;
  const my = (a.y + b.y) / 2 + sag + Math.cos(t * 55) * shake;
  const k = Math.min(1, tension);
  // A dark edge under the coloured line keeps it readable on bright sky and dark water alike; a tight line
  // draws thicker and hotter.
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(mx, my, b.x, b.y);
  ctx.strokeStyle = `rgba(20,16,24,${0.25 + 0.3 * k})`;
  ctx.lineWidth = 3 + k * 2.2;
  ctx.stroke();
  ctx.strokeStyle = tensionColour(k);
  ctx.lineWidth = 1.5 + k * 1.4;
  ctx.stroke();
}

export function drawBobber(ctx, x, t, dip, glow) {
  const y = surfaceAt(x, t) - 6 + dip;
  if (glow) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, 24);
    g.addColorStop(0, 'rgba(190,255,130,0.55)');
    g.addColorStop(1, 'rgba(190,255,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 26, y - 26, 52, 52);
  }
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 9);
  ctx.lineTo(x, y - 17);
  ctx.stroke();
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.arc(x, y + 1, 7, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#e2412e';
  ctx.beginPath();
  ctx.arc(x, y + 1, 7, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y + 1, 7, 0, Math.PI * 2);
  ctx.stroke();
  return { x, y: y + 6 };
}

/** The lure itself at its hook point. */
export function drawLure(ctx, lure, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  switch (lure.id) {
    case 'worm':
      ctx.strokeStyle = '#d97a86';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.bezierCurveTo(-2, 6 + Math.sin(t * 6) * 2, 4, -6, 7, 3 + Math.cos(t * 5) * 2);
      ctx.stroke();
      break;
    case 'dough':
      ctx.fillStyle = '#f2cf72';
      ctx.beginPath();
      ctx.arc(0, 2, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'spoon': {
      const flash = 0.5 + 0.5 * Math.sin(t * 9);
      ctx.rotate(Math.sin(t * 5) * 0.5);
      ctx.fillStyle = `rgb(${200 + flash * 55},${210 + flash * 45},${220 + flash * 35})`;
      ctx.beginPath();
      ctx.ellipse(0, 4, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2412e';
      ctx.fillRect(-1, 10, 2, 4);
      break;
    }
    case 'fly':
      ctx.fillStyle = '#e8e2c0';
      ctx.beginPath();
      ctx.ellipse(0, -2, 6, 2.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 1;
      for (const k of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(k * 5, -9);
        ctx.stroke();
      }
      break;
    case 'jig': {
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
      g.addColorStop(0, 'rgba(190,255,130,0.7)');
      g.addColorStop(1, 'rgba(190,255,130,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-22, -22, 44, 44);
      ctx.fillStyle = '#b8ff7a';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7ad04a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-3, 2);
      ctx.quadraticCurveTo(-8, 8 + Math.sin(t * 7) * 3, -12, 6);
      ctx.stroke();
      break;
    }
  }
  // Hook glint.
  ctx.strokeStyle = '#c9ced4';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(1, 4, 3.5, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}
