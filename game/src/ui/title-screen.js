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
    'Ten species feed at four spots, each at its own hours.',
    '',
    'Hold the mouse to swing the cast meter, release to cast.',
    'Wait for the float to PLUNGE (nibbles are only twitches),',
    'then click to strike. Hold to reel while the fish RESTS,',
    'ease off while it RUNS, or the line snaps.',
    'W/S sets the hook depth · Q/E change lure',
    'M map · T tackle shop · J journal · N mute',
  ];
  lines.forEach((l, i) => text(ctx, l, x + w / 2, y + 150 + i * 25, 16.5, INK, { align: 'center' }));
  const pulse = 0.6 + 0.4 * Math.sin(g.t * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Click to row out', x + w / 2, y + h - 26, 22, '#b4472e', { align: 'center', weight: 'bold' });
  ctx.globalAlpha = 1;
}
