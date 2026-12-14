// Shared look for the interface: parchment cards, ink text, brass coin marks.
export const INK = '#2b2118';
export const PAPER = '#f3e6c8';
export const PAPER_DARK = '#e2cfa4';
export const BRASS = '#c8902c';
export const GOLD = '#ffd45a';
export const SERIF = 'Georgia, "Times New Roman", serif';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function paperCard(ctx, x, y, w, h, r = 12) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, r);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f8eed6');
  g.addColorStop(1, PAPER_DARK);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, r - 4);
  ctx.strokeStyle = 'rgba(120,86,40,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, colour = INK, opts = {}) {
  ctx.font = `${opts.weight || 'normal'} ${size}px ${opts.font || SERIF}`;
  ctx.textAlign = opts.align || 'left';
  ctx.textBaseline = opts.base || 'alphabetic';
  if (opts.stroke) {
    ctx.lineWidth = opts.strokeWidth || 4;
    ctx.strokeStyle = opts.stroke;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function coin(ctx, x, y, r = 8) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  g.addColorStop(0, '#fff2a8');
  g.addColorStop(1, BRASS);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#8a5a12';
  ctx.font = `bold ${Math.round(r * 1.2)}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('o', x, y + 0.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function bar(ctx, x, y, w, h, k, colour, back = 'rgba(0,0,0,0.35)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  if (k > 0) {
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, k)), h, h / 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
}
