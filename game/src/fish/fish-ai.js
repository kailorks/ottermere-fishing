// The fish under the skiff: who swims at this spot and hour, how they cruise their depth band, and how one of them
// notices the lure, circles in, nibbles (the bobber twitches) and finally bites (the bobber plunges).
import { SCENE, SURFACE_Y, pxPerMetre, SKIFF_X } from '../config.js';
import { SPECIES, appetiteAt } from './species.js';
import { bedY } from '../render/lakebed.js';

export const BITE_WINDOW = 0.8;

function fishLen(sp, kg) {
  const base = sp.look.tail === 'eel' ? 150 : 92;
  return base * Math.cbrt(kg / ((sp.kg[0] + sp.kg[1]) / 2)) * (0.85 + sp.look.ratio * 0.3) + 12;
}

export function makeFish(sp, rng, spot) {
  const kg = +(sp.kg[0] + (sp.kg[1] - sp.kg[0]) * Math.pow(rng.next(), 1.6)).toFixed(2);
  const floorM = spot.depth - 0.3;
  const lo = Math.min(sp.depth[0], floorM - 0.3);
  const hi = Math.min(sp.depth[1], floorM);
  const depth = lo + (hi - lo) * rng.next();
  return {
    species: sp,
    kg,
    len: fishLen(sp, kg),
    x: 300 + rng.next() * (SCENE.w - 360),
    y: SURFACE_Y + depth * pxPerMetre(spot),
    homeDepth: depth,
    dir: rng.chance(0.5) ? 1 : -1,
    speed: 18 + rng.next() * 16,
    phase: rng.next() * 10,
    state: 'swim',
    t: 0,
    nibbles: 0,
    alpha: 0,
  };
}

/** Fill the water with fish suited to the spot and the hour. */
export function stockSpot(spot, minutes, rng, count = 8) {
  const weights = SPECIES.map((s) => (s.spots[spot.id] || 0) * (0.3 + appetiteAt(s, minutes)) * (s.rare ? 0.35 : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const fish = [];
  for (let i = 0; i < count && total > 0; i++) {
    let r = rng.next() * total;
    let k = 0;
    while (r > weights[k]) r -= weights[k++];
    fish.push(makeFish(SPECIES[k], rng, spot));
  }
  return fish;
}

export function mouthOf(f) {
  return { x: f.x + f.dir * f.len * 0.48, y: f.y };
}

/**
 * Move every fish; when the lure is settled, let one hungry fish come for it.
 * Returns an event: 'nibble', 'bite', 'missed' or null.
 */
export function updateFish(fish, spot, lureState, minutes, night, rng, dt) {
  let event = null;
  const busy = fish.find((f) => f.state === 'curious' || f.state === 'nibble' || f.state === 'bite');
  for (const f of fish) {
    f.t += dt;
    f.phase += dt * (f.state === 'flee' ? 2.5 : 1);
    f.alpha = Math.min(1, f.alpha + dt * 0.8);
    const floor = bedY(spot, f.x) - 12;
    if (f.state === 'swim') {
      f.x += f.dir * f.speed * dt;
      const goalY = SURFACE_Y + f.homeDepth * pxPerMetre(spot) + Math.sin(f.phase * 0.7) * 14;
      f.y += (Math.min(goalY, floor) - f.y) * Math.min(1, dt * 1.2);
      if (f.x > SCENE.w - 40 && f.dir > 0) f.dir = -1;
      if (f.x < SKIFF_X + 90 && f.dir < 0) f.dir = 1;
      if (rng.chance(dt * 0.08)) f.dir = -f.dir;
      if (lureState && lureState.phase === 'settled' && !busy && !event) {
        const sp = f.species;
        const m = mouthOf(f);
        const d = Math.hypot(m.x - lureState.x, m.y - lureState.y);
        const taste = sp.lures[lureState.lure.id] || 0;
        const glow = lureState.lure.glow && night ? 1.7 : 1;
        const sense = 140 * lureState.lure.lure * glow;
        const hunger = appetiteAt(sp, minutes);
        if (taste > 0 && hunger > 0 && d < sense && rng.chance(dt * 2.2 * taste * hunger)) {
          f.state = 'curious';
          f.t = 0;
          f.nibbles = 1 + Math.floor(rng.next() * 3);
          event = 'curious';
        }
      }
    } else if (f.state === 'curious' || f.state === 'nibble' || f.state === 'bite') {
      if (!lureState) {
        f.state = 'flee';
        continue;
      }
      // Face the lure and hold the mouth just at it.
      const want = lureState.x < f.x ? -1 : 1;
      f.dir = want;
      const tx = lureState.x - f.dir * f.len * 0.48;
      const ty = lureState.y;
      const k = f.state === 'curious' ? 1.4 : 6;
      f.x += (tx - f.x) * Math.min(1, dt * k);
      f.y += (ty - f.y) * Math.min(1, dt * k);
      if (f.state === 'curious' && Math.hypot(tx - f.x, ty - f.y) < 8 && f.t > 1.0) {
        f.state = 'nibble';
        f.t = 0;
        event = 'nibble';
      } else if (f.state === 'nibble') {
        // Each nibble pecks the bait: a short twitch, then a pause.
        const pecks = Math.floor(f.t / 1.1);
        if (f.t % 1.1 < dt) event = 'nibble';
        if (pecks >= f.nibbles) {
          f.state = 'bite';
          f.t = 0;
          event = 'bite';
        }
      } else if (f.state === 'bite' && f.t > BITE_WINDOW) {
        f.state = 'flee';
        f.t = 0;
        event = 'missed';
      }
    } else if (f.state === 'flee') {
      f.x += f.dir * 160 * dt;
      f.y += (SURFACE_Y + f.homeDepth * pxPerMetre(spot) - f.y) * dt;
      if (f.t > 2.2) {
        f.state = 'swim';
        f.speed = 18 + rng.next() * 16;
      }
    }
  }
  // Fish that swam out of view come back in from the far side.
  for (const f of fish) {
    if (f.x > SCENE.w + 120) {
      f.x = SCENE.w + 60;
      f.dir = -1;
      f.state = 'swim';
    }
  }
  return event;
}

/** How hard the bobber should dip for the current nibble or bite. */
export function bobberDip(fish) {
  const f = fish.find((x) => x.state === 'nibble' || x.state === 'bite');
  if (!f) return 0;
  if (f.state === 'bite') return 14 + Math.sin(f.t * 30) * 2;
  const k = f.t % 1.1;
  return k < 0.25 ? Math.sin((k / 0.25) * Math.PI) * 5 : 0;
}
