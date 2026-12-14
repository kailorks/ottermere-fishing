// Casting: hold to swing the power meter, release to throw. The rod sets the reach, the lure how fast and how deep
// it sinks; a bobber lure hangs at the depth dial's setting, a spoon sinks to it, a fly rides the surface.
import { SKIFF_X, SURFACE_Y, pxPerMetre, SCENE } from '../config.js';
import { bedY } from '../render/lakebed.js';

export const CHARGE_PERIOD = 1.5;

/** Power meter: a triangle wave 0..1..0 over the hold time. */
export function chargePower(held) {
  const k = (held / CHARGE_PERIOD) % 1;
  return k < 0.5 ? k * 2 : 2 - k * 2;
}

export function landingX(rod, power) {
  return Math.min(SCENE.w - 40, SKIFF_X + 150 + power * rod.reach);
}

export function startCast(tip, rod, lure, power, depthSetting) {
  const tx = landingX(rod, power);
  return {
    phase: 'flying',
    from: { x: tip.x, y: tip.y },
    x: tip.x,
    y: tip.y,
    tx,
    flight: 0,
    flightTime: 0.55 + power * 0.45,
    depth: 0,
    targetDepth: lure.surface ? 0.15 : depthSetting,
    lure,
    rod,
  };
}

/** Advance the lure in flight or sinking; returns 'landed' on the frame it hits the water. */
export function updateCast(c, spot, dt) {
  if (c.phase === 'flying') {
    c.flight += dt;
    const k = Math.min(1, c.flight / c.flightTime);
    c.x = c.from.x + (c.tx - c.from.x) * k;
    const arc = Math.sin(Math.PI * k) * (90 + (c.tx - c.from.x) * 0.18);
    c.y = c.from.y + (SURFACE_Y - c.from.y) * k * k - arc;
    if (k >= 1) {
      c.phase = 'sinking';
      c.y = SURFACE_Y;
      return 'landed';
    }
    return null;
  }
  if (c.phase === 'sinking') {
    const floor = (bedY(spot, c.x) - SURFACE_Y) / pxPerMetre(spot) - 0.25;
    const goal = Math.min(c.targetDepth, floor);
    const rate = c.lure.surface ? 5 : 0.8 + c.lure.sink * 1.2;
    c.depth = Math.min(goal, c.depth + rate * dt);
    // A spoon drifts back toward the skiff a little as it flutters down.
    if (c.lure.id === 'spoon') c.x -= 6 * dt;
    c.y = SURFACE_Y + c.depth * pxPerMetre(spot);
    if (c.depth >= goal - 0.001) {
      c.phase = 'settled';
      return 'settled';
    }
  }
  if (c.phase === 'settled') {
    const floor = (bedY(spot, c.x) - SURFACE_Y) / pxPerMetre(spot) - 0.25;
    c.depth = Math.min(c.targetDepth, floor);
    c.y = SURFACE_Y + c.depth * pxPerMetre(spot);
  }
  return null;
}
