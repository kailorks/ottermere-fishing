// The opening card over the misty lake: the name, the story in a line and how to play.
import { SCENE, TOP_BAR_H } from '../config.js';
import { paperCard, text, INK } from './theme.js';

export function drawTitleScreen(ctx, g) {
  ctx.fillStyle = 'rgba(8,12,20,0.35)';
  ctx.fillRect(0, TOP_BAR_H, SCENE.w, SCENE.h);
  const w = 600;
  const h = 430;
  const x = SCENE.w / 2 - w / 2;
  const y = 150;
  paperCard(ctx, x, y, w, h, 16);
  text(ctx, 'OTTERMERE', x + w / 2, y + 74, 54, INK, { align: 'center', weight: 'bold' });
  text(ctx, 'a fishing day, dawn to lamplight', x + w / 2, y + 106, 19, '#6a5238', { align: 'center' });
  const lines = [
    'Bramble the otter rows the skiff Pebble out on the mere.',
    'Ten species, four spots, each fish with its own hours and weather.',
    '',
    'Hold the mouse to swing the cast meter, release to cast.',
    'Wait for the float to PLUNGE (nibbles only twitch), then strike.',
    'Reel while the fish RESTS; let go when it TURNS and RUNS.',
    "Fill the fishmonger's orders; the market buys the day at 23:30.",
    'W/S depth · Q/E lure · M map · T tackle · J journal · N mute',
  ];
  lines.forEach((l, i) => text(ctx, l, x + w / 2, y + 150 + i * 25, 16.5, INK, { align: 'center' }));
  if (g.resumed) {
    text(ctx, `Welcome back: Day ${g.day} · purse ${g.coins}c · Delete key starts afresh`, x + w / 2, y + 362, 14.5, '#2f5f7a', { align: 'center', weight: 'bold' });
  }
  const pulse = 0.6 + 0.4 * Math.sin(g.t * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Click to row out', x + w / 2, y + h - 26, 22, '#b4472e', { align: 'center', weight: 'bold' });
  ctx.globalAlpha = 1;
}
