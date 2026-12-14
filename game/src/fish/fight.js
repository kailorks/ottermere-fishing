// The fight: a hooked fish alternates runs, rests and head-shakes, and turns (a half-second tell) before every run.
// Reeling while it runs strains the line toward breaking; leaving the line idle while it rests lets it go slack and
// throw the hook. Read the fish, reel in rests.
import { SKIFF_X, SURFACE_Y } from '../config.js';

const MODE_TIME = { run: [1.2, 2.4], rest: [1.1, 2.2], shake: [0.6, 1.0], turn: [0.55, 0.7], leap: [0.9, 1.1] };

export function startFight(fish, rod, rng) {
  const sp = fish.species;
  const heft = (fish.kg - sp.kg[0]) / Math.max(0.01, sp.kg[1] - sp.kg[0]);
  const dist = Math.max(120, fish.x - SKIFF_X);
  return {
    fish,
    dist,
    startDist: dist,
    startY: fish.y,
    stamina: 1,
    mode: 'run',
    modeT: 1.4,
    tension: 0.4,
    slack: 0,
    power: sp.power * (0.55 + 0.45 * heft),
    rod,
    t: 0,
    outcome: null,
    peak: 0,
  };
}

function nextMode(f, rng) {
  // Every run is telegraphed: the fish turns its head and thrashes for half a second first. Let go on the turn.
  f.prevMode = f.mode;
  if (f.mode === 'run') f.mode = rng.chance(0.25 * f.stamina) ? 'shake' : 'rest';
  else if (f.mode === 'turn') f.mode = 'run';
  else if (f.mode === 'shake' || f.mode === 'leap') f.mode = 'rest';
  else f.mode = rng.chance(0.75) ? 'turn' : 'shake';
  // Close to the surface with fight left in it, a head-shake can become a leap clear of the water.
  if (f.mode === 'shake' && f.fish.y < SURFACE_Y + 150 && f.stamina > 0.2 && rng.chance(0.65)) f.mode = 'leap';
  f.changed = true;
  const [lo, hi] = MODE_TIME[f.mode];
  const fixed = f.mode === 'turn' || f.mode === 'leap';
  const tired = f.mode === 'rest' ? 1 + (1 - f.stamina) * 0.8 : fixed ? 1 : 0.5 + f.stamina * 0.5;
  f.modeT = (lo + (hi - lo) * rng.next()) * tired;
  f.modeLen = f.modeT;
}

/** One step of the fight. input.reel is true while the player holds reel. */
export function updateFight(f, input, rng, dt) {
  f.t += dt;
  f.modeT -= dt;
  if (f.modeT <= 0) nextMode(f, rng);
  const rod = f.rod;
  let pull;
  if (f.mode === 'run') pull = f.power * (0.75 + 0.5 * f.stamina);
  else if (f.mode === 'shake') pull = f.power * (0.45 + 0.55 * Math.abs(Math.sin(f.t * 16)));
  else if (f.mode === 'turn') pull = f.power * 0.3;
  else if (f.mode === 'leap') pull = f.power * 0.55;
  else pull = f.power * 0.16;

  // Cranking against a running fish doubles the strain: a stiffer rod buys margin, never a free pass.
  const against = f.mode === 'run' ? 1.6 * pull + 0.3 : pull + 0.24;
  const target = input.reel ? against / rod.strength : (pull * 0.42) / rod.strength;
  const response = 5 - rod.flex * 3;
  f.tension += (target - f.tension) * Math.min(1, dt * response);
  f.peak = Math.max(f.peak, f.tension);

  const reelSpeed = 95 * rod.reel;
  if (input.reel) {
    const gain = f.mode === 'rest' ? 1 : f.mode === 'shake' ? 0.35 : f.mode === 'turn' ? 0.4 : -0.25;
    f.dist -= reelSpeed * gain * dt;
  } else if (f.mode === 'run') {
    f.dist += 70 * f.stamina * dt;
  }
  f.dist = Math.min(f.dist, 760);

  const drain = (0.035 + 0.12 * f.tension) * (f.mode === 'run' ? 1.3 : 0.7) / (0.6 + f.power * 0.6);
  f.stamina = Math.max(0.08, f.stamina - drain * dt);

  // Slack only builds when the fish swims toward the boat (rests, shakes) and nobody takes up the line.
  const running = f.mode === 'run' || f.mode === 'turn' || f.mode === 'leap';
  if (f.tension < 0.1 && !running) f.slack += dt;
  else f.slack = Math.max(0, f.slack - dt * 2);

  // Where the fish is: rising toward the skiff as line comes in, diving on runs.
  const fish = f.fish;
  const k = Math.max(0, f.dist / f.startDist);
  const dive = f.mode === 'run' ? 26 : f.mode === 'shake' || f.mode === 'turn' ? 8 : 0;
  const goalY = SURFACE_Y + 34 + (f.startY - SURFACE_Y - 34) * Math.min(1, k) + dive;
  if (f.mode === 'leap') {
    // A ballistic arc out of the water and back, nose up on the way out and down on the way in.
    const p = 1 - Math.max(0, f.modeT) / f.modeLen;
    if (f.leapFrom === undefined) f.leapFrom = fish.y;
    const base = f.leapFrom + (SURFACE_Y + 20 - f.leapFrom) * Math.min(1, p * 4);
    fish.y = base - Math.sin(p * Math.PI) * (70 + 50 * f.power);
    fish.tilt = Math.cos(p * Math.PI) * 0.75;
  } else {
    f.leapFrom = undefined;
    fish.tilt = 0;
    fish.y += (goalY - fish.y) * Math.min(1, dt * 2);
  }
  fish.x = SKIFF_X + 70 + f.dist;
  fish.dir = f.mode === 'run' || f.mode === 'turn' ? 1 : -1;
  fish.phase += dt * (f.mode === 'run' ? 3 : f.mode === 'shake' ? 5 : f.mode === 'turn' ? 7 : 1);

  if (f.tension >= 1) f.outcome = 'snapped';
  else if (f.slack > 2.2) f.outcome = 'thrown';
  else if (f.dist <= 30) f.outcome = 'landed';
  return f.outcome;
}

/** What the fish is doing, for the fight banner. */
export function fightCue(f) {
  if (f.mode === 'run') return { text: 'RUNNING — ease off!', colour: '#ff7a5a' };
  if (f.mode === 'turn') return { text: 'TURNING — let go!', colour: '#ffa04a' };
  if (f.mode === 'leap') return { text: 'LEAPING — hold on!', colour: '#9fe0ff' };
  if (f.mode === 'shake') return { text: 'HEAD-SHAKE — short pulls', colour: '#ffc75a' };
  return { text: 'RESTING — reel in!', colour: '#8ef0a0' };
}
