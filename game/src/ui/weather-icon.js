// The day's weather as a small glyph for the top bar, the map and the market board's forecast.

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
