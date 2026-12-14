// One run of Ottermere: the day clock, the cast-wait-strike-fight loop, travel between spots and the end of day.
import { DAY_START, DAY_END, SECONDS_PER_GAME_MINUTE, SKIFF_X, SURFACE_Y } from './config.js';
import { makeRng } from './rng.js';
import { SPOT_BY_ID } from './world/spots.js';
import { paletteAt } from './world/clock.js';
import { ROD_BY_ID, LURE_BY_ID } from './gear/tackle.js';
import { chargePower, startCast, updateCast } from './gear/cast.js';
import { stockSpot, updateFish, makeFish } from './fish/fish-ai.js';
import { startFight, updateFight } from './fish/fight.js';
import { newLedger, recordCatch } from './economy/ledger.js';
import { dailyOrders } from './economy/orders.js';
import { makeParticles, updateParticles, splash, ripple, bubble, popText } from './render/particles.js';
import { sfx } from './audio/sound-synth.js';
import { setWeather, rollWeather, weatherNow } from './world/weather.js';

export function newGame(seed = 1) {
  const rng = makeRng(seed);
  const game = {
    seed, rng, mode: 'title', day: 1, minutes: DAY_START + 50, coins: 25,
    spotId: 'reeds', rodId: 'reed', lureId: 'worm',
    owned: { rods: ['reed'], lures: ['worm'] },
    depth: 1.2, phase: 'ready', hold: 0, cast: null, fish: [], fight: null,
    landing: null, card: null, ledger: newLedger(1), journal: {}, history: [],
    particles: makeParticles(), notice: null, t: 0, tip: { x: SKIFF_X + 200, y: SURFACE_Y - 200 },
    restockAt: 0, stats: { casts: 0, early: 0, missed: 0 }, weatherId: 'clear', forecast: 'clear',
  };
  // Day one is always clear; every later day draws its weather, forecast the evening before.
  setWeather('clear');
  game.forecast = rollWeather(rng);
  game.ledger.orders = dailyOrders(makeRng(seed * 977 + 131), 1);
  game.fish = stockSpot(SPOT_BY_ID[game.spotId], game.minutes, rng);
  return game;
}

export const spotOf = (g) => SPOT_BY_ID[g.spotId];
export const rodOf = (g) => ROD_BY_ID[g.rodId];
export const lureOf = (g) => LURE_BY_ID[g.lureId];

export function notify(g, text, colour = '#fff4d6') {
  g.notice = { text, colour, t: 0 };
}

export function travel(g, spotId) {
  if (spotId === g.spotId) {
    g.mode = 'fish';
    return;
  }
  const spot = SPOT_BY_ID[spotId];
  g.spotId = spotId;
  g.minutes += spot.travel;
  g.fish = stockSpot(spot, g.minutes, g.rng);
  g.phase = 'ready';
  g.cast = null;
  g.fight = null;
  g.mode = 'fish';
  notify(g, `Rowed to ${spot.name} (+${spot.travel} min)`);
}

export function setDepth(g, metres) {
  g.depth = Math.max(0.3, Math.min(spotOf(g).depth - 0.2, Math.round(metres * 4) / 4));
}

function endDay(g) {
  g.history.push({ day: g.day, worth: g.ledger.worth, count: g.ledger.catches.length });
  g.mode = 'summary';
  g.phase = 'ready';
  g.cast = null;
  g.fight = null;
  sfx('chime');
}

/** Pick up a saved run on the morning of its day: purse, tackle, journal and weather as they were. */
export function resumeRun(g, run) {
  Object.assign(g, {
    day: run.day, coins: run.coins, rodId: run.rodId, lureId: run.lureId, owned: run.owned, spotId: run.spotId,
    journal: run.journal || {}, history: run.history || [], weatherId: run.weatherId || 'clear',
    forecast: run.forecast || 'clear', depth: run.depth || 1.2, resumed: true,
  });
  g.minutes = DAY_START + 30;
  g.ledger = newLedger(g.day);
  g.ledger.orders = dailyOrders(makeRng(g.seed * 977 + g.day * 131), g.day);
  setWeather(g.weatherId);
  g.fish = stockSpot(spotOf(g), g.minutes, g.rng);
}

export function nextDay(g) {
  g.day += 1;
  g.minutes = DAY_START + 30;
  g.ledger = newLedger(g.day);
  // Orders come from their own seeded stream, so the lake's fish are the same whatever the fishmonger wants.
  g.ledger.orders = dailyOrders(makeRng(g.seed * 977 + g.day * 131), g.day);
  g.weatherId = g.forecast;
  const w = setWeather(g.weatherId);
  g.forecast = rollWeather(g.rng);
  g.fish = stockSpot(spotOf(g), g.minutes, g.rng);
  g.mode = 'fish';
  notify(g, `Day ${g.day}: ${w.name}. ${w.note}`);
}

/**
 * Advance the run by dt seconds. input: { press, held, reelIn } where press is a click or Space this frame,
 * held is the button or Space held down, reelIn is R.
 */
export function tick(g, dt, input) {
  g.t += dt;
  updateParticles(g.particles, dt);
  if (g.notice) {
    g.notice.t += dt;
    if (g.notice.t > 3.2) g.notice = null;
  }
  if (g.mode !== 'fish') return;
  const spot = spotOf(g);
  const pal = paletteAt(g.minutes);
  const weather = weatherNow();
  // Mist dims the water like dusk: the glow jig carries, by day too.
  const dim = pal.night || weather.dim;
  if (weather.rain && g.rng.chance(dt * 16 * weather.rain)) ripple(g.particles, 40 + g.rng.next() * 880, 0.22);

  if (g.phase !== 'card' && g.phase !== 'landing') g.minutes += dt / SECONDS_PER_GAME_MINUTE;
  if (g.minutes >= DAY_END && (g.phase === 'ready' || g.phase === 'out')) {
    endDay(g);
    return;
  }

  // Now and then a fish moves on and a new one swims in, suited to the hour.
  if (g.minutes > g.restockAt) {
    g.restockAt = g.minutes + 25;
    const idle = g.fish.findIndex((f) => f.state === 'swim');
    if (idle >= 0 && g.fish.length) {
      const fresh = stockSpot(spot, g.minutes, g.rng, 1)[0];
      if (fresh) g.fish[idle] = fresh;
    }
  }

  const biter = () => g.fish.find((f) => f.state === 'bite');
  const nibbler = () => g.fish.find((f) => f.state === 'nibble' || f.state === 'curious');

  switch (g.phase) {
    case 'ready':
      updateFish(g.fish, spot, null, g.minutes, dim, g.rng, dt);
      if (input.press) {
        g.phase = 'charging';
        g.hold = 0;
      }
      break;
    case 'charging':
      updateFish(g.fish, spot, null, g.minutes, dim, g.rng, dt);
      g.hold += dt;
      if (!input.held) {
        g.cast = startCast(g.tip, rodOf(g), lureOf(g), chargePower(g.hold), g.depth);
        g.phase = 'out';
        g.stats.casts += 1;
        sfx('whoosh');
      }
      break;
    case 'out': {
      const ev = updateCast(g.cast, spot, dt);
      if (ev === 'landed') {
        splash(g.particles, g.cast.x, 0.25, g.rng.next);
        sfx('plop');
      }
      const lureState = g.cast.phase === 'settled' ? g.cast : null;
      const fe = updateFish(g.fish, spot, lureState, g.minutes, dim, g.rng, dt);
      if (fe === 'nibble') {
        ripple(g.particles, g.cast.x, 0.35);
        sfx('tick');
      } else if (fe === 'bite') {
        ripple(g.particles, g.cast.x, 1.2);
        bubble(g.particles, g.cast.x, g.cast.y, g.rng.next);
        sfx('bite');
      } else if (fe === 'missed') {
        g.stats.missed += 1;
        notify(g, 'Too slow. It stole the bait and slipped away.', '#ffcf9a');
      }
      if (input.press) {
        const b = biter();
        const n = nibbler();
        if (b) {
          g.fight = startFight(b, rodOf(g), g.rng);
          b.state = 'hooked';
          g.phase = 'fight';
          splash(g.particles, g.cast.x, 0.5, g.rng.next);
          sfx('strike');
          notify(g, `Fish on! A ${b.species.name}.`, '#9af0b0');
        } else if (n && n.state === 'nibble') {
          n.state = 'flee';
          n.t = 0;
          g.stats.early += 1;
          notify(g, `Too early! The ${n.species.name} spooked. Wait for the plunge.`, '#ffb0a0');
          g.phase = 'ready';
          g.cast = null;
        } else {
          g.phase = 'ready';
          g.cast = null;
          sfx('reel');
        }
      } else if (input.reelIn) {
        g.phase = 'ready';
        g.cast = null;
      }
      break;
    }
    case 'fight': {
      updateFish(g.fish.filter((f) => f !== g.fight.fish), spot, null, g.minutes, dim, g.rng, dt);
      const out = updateFight(g.fight, { reel: input.held }, g.rng, dt);
      const fish = g.fight.fish;
      if (g.fight.mode === 'shake' && g.rng.chance(dt * 6)) bubble(g.particles, fish.x, fish.y, g.rng.next);
      if (fish.y < SURFACE_Y + 50 && g.fight.mode !== 'rest' && g.rng.chance(dt * 5)) ripple(g.particles, fish.x, 0.6);
      if (input.held && g.rng.chance(dt * 10)) sfx('reel');
      if (g.fight.changed) {
        g.fight.changed = false;
        if (g.fight.mode === 'turn') { sfx('tick'); splash(g.particles, fish.x, 0.25, g.rng.next); }
        if (g.fight.mode === 'leap') { sfx('splash'); splash(g.particles, fish.x, 0.8, g.rng.next); }
        if (g.fight.prevMode === 'leap') { sfx('splash'); splash(g.particles, fish.x, 1.1, g.rng.next); }
      }
      if (out === 'landed') {
        const entry = recordCatch(g.ledger, g.journal, fish, g.minutes, g.spotId);
        g.coins += entry.value + entry.bonus;
        g.landing = { entry, fish, t: 0 };
        g.phase = 'landing';
        splash(g.particles, fish.x, 1, g.rng.next);
        popText(g.particles, fish.x, SURFACE_Y - 60, `+${entry.value}c`);
        if (entry.bonus) {
          popText(g.particles, fish.x, SURFACE_Y - 96, `order filled +${entry.bonus}c`, '#9af0b0');
          notify(g, `Order filled: the fishmonger pays +${entry.bonus}c for that ${fish.species.name}!`, '#9af0b0');
          sfx('coin');
        }
        sfx('splash');
      } else if (out === 'snapped') {
        g.ledger.snapped += 1;
        fish.state = 'flee';
        fish.t = 0;
        g.phase = 'ready';
        g.cast = null;
        g.fight = null;
        notify(g, 'SNAP! The line broke. Ease off while it runs.', '#ff9a8a');
        sfx('snap');
      } else if (out === 'thrown') {
        g.ledger.lost += 1;
        fish.state = 'flee';
        fish.t = 0;
        g.phase = 'ready';
        g.cast = null;
        g.fight = null;
        notify(g, 'Slack line. It threw the hook. Keep reeling in its rests.', '#ffcf9a');
      }
      break;
    }
    case 'landing':
      g.landing.t += dt;
      if (g.landing.t > 1.1) {
        g.card = { entry: g.landing.entry, t: 0 };
        g.phase = 'card';
        sfx('chime');
      }
      break;
    case 'card':
      g.card.t += dt;
      if (input.press && g.card.t > 0.4) {
        const i = g.fish.indexOf(g.landing.fish);
        if (i >= 0) g.fish[i] = makeFish(stockSpot(spot, g.minutes, g.rng, 1)[0].species, g.rng, spot);
        g.card = null;
        g.landing = null;
        g.fight = null;
        g.cast = null;
        g.phase = 'ready';
      }
      break;
  }
}
