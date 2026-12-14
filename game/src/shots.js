// Screenshot scenes: ?shot=<name>&seed=<n> stages a moment of a real run (a day's ledger, a fight, a landed fish,
// the map or the shop) with the game's own state and renders it with the game's own code, then flags it ready.
import { newGame, tick } from './session.js';
import { makeFish, stockSpot } from './fish/fish-ai.js';
import { startFight } from './fish/fight.js';
import { recordCatch } from './economy/ledger.js';
import { makeOrder, dailyOrders } from './economy/orders.js';
import { makeRng } from './rng.js';
import { SPECIES_BY_ID } from './fish/species.js';
import { SPOT_BY_ID } from './world/spots.js';
import { startCast } from './gear/cast.js';
import { ROD_BY_ID, LURE_BY_ID } from './gear/tackle.js';
import { SKIFF_X, SURFACE_Y, pxPerMetre } from './config.js';
import { ripple, splash, popText } from './render/particles.js';
import { setWeather } from './world/weather.js';

const hm = (h, m = 0) => h * 60 + m;

function land(g, id, kg, minutes, spot) {
  const e = recordCatch(g.ledger, g.journal, { species: SPECIES_BY_ID[id], kg }, minutes, spot);
  g.coins += e.value + e.bonus;
  return e;
}

/** Past days, so the journal and the purse look like a run in progress. */
function history(g, days) {
  const past = [
    ['reed-perch', 0.55, hm(6, 20), 'reeds'], ['copper-sunfish', 0.31, hm(11, 5), 'reeds'], ['spring-trout', 1.2, hm(7, 40), 'spring'],
    ['slate-bream', 1.1, hm(13, 10), 'bridge'], ['mudwhisker', 3.4, hm(21, 30), 'spring'], ['needle-pike', 2.6, hm(18, 30), 'bridge'],
  ];
  for (let d = 1; d < days; d++) {
    g.ledger.day = d;
    const before = g.ledger.worth;
    const n = g.ledger.catches.length;
    for (const [id, kg, m, s] of past.slice(0, 3 + d)) land(g, id, kg * (0.8 + d * 0.15), m, s);
    g.history.push({ day: d, worth: g.ledger.worth - before, count: g.ledger.catches.length - n });
  }
  g.day = days;
  g.ledger = { day: days, catches: [], lost: 0, snapped: 0, worth: 0, orders: [], bonus: 0 };
}

function setup(seed, { day, spot, minutes, rod, lure, owned, weather = 'clear', forecast = 'clear', orders = null }) {
  const g = newGame(seed);
  g.mode = 'fish';
  g.weatherId = weather;
  g.forecast = forecast;
  setWeather(weather);
  history(g, day);
  g.ledger.orders = orders ? orders.map(([id, kg]) => makeOrder(SPECIES_BY_ID[id], kg)) : dailyOrders(makeRng(seed * 977 + day * 131), day);
  g.spotId = spot;
  g.minutes = minutes;
  g.rodId = rod;
  g.lureId = lure;
  g.owned = owned;
  g.fish = stockSpot(SPOT_BY_ID[spot], minutes, g.rng, 8);
  g.t = 12.3 + seed * 0.7;
  g.notice = null;
  return g;
}

function settle(g, seconds) {
  // Let the water, fish and particles run with no input, at a fixed step, so the frame replays exactly.
  for (let i = 0; i < seconds * 60; i++) tick(g, 1 / 60, { press: false, held: false });
}

const SCENES = {
  // Dusk at the Sunken Bridge, a Needle Pike on the line mid-run, the day's ledger filling up.
  fight(seed) {
    const g = setup(seed, { day: 3, spot: 'bridge', minutes: hm(18, 46), rod: 'ash', lure: 'spoon',
      orders: [['ghost-carp', 5.0], ['needle-pike', 3.5]],
      owned: { rods: ['reed', 'ash'], lures: ['worm', 'dough', 'spoon'] } });
    for (const [id, kg, m, s] of [
      ['reed-perch', 0.74, hm(5, 52), 'reeds'], ['copper-sunfish', 0.42, hm(9, 31), 'reeds'], ['reed-perch', 0.58, hm(10, 4), 'reeds'],
      ['slate-bream', 1.62, hm(13, 18), 'bridge'], ['slate-bream', 1.18, hm(14, 2), 'bridge'], ['ghost-carp', 5.85, hm(15, 40), 'bridge'],
      ['reed-perch', 0.81, hm(16, 47), 'bridge'], ['needle-pike', 2.24, hm(17, 55), 'bridge'],
    ]) land(g, id, kg, m, s);
    const pike = makeFish(SPECIES_BY_ID['needle-pike'], g.rng, SPOT_BY_ID.bridge);
    pike.kg = 3.86;
    pike.len = 210;
    pike.x = SKIFF_X + 70 + 360;
    pike.y = SURFACE_Y + 2.3 * pxPerMetre(SPOT_BY_ID.bridge);
    g.fish.push(pike);
    settle(g, 0.5);
    g.fight = startFight(pike, ROD_BY_ID.ash, g.rng);
    pike.state = 'hooked';
    g.phase = 'fight';
    g.fight.dist = 300;
    g.fight.startDist = 420;
    g.fight.mode = 'run';
    g.fight.modeT = 99;
    g.fight.tension = 0.8;
    g.fight.stamina = 0.52;
    pike.x = SKIFF_X + 70 + 300;
    pike.y = SURFACE_Y + 2.0 * pxPerMetre(SPOT_BY_ID.bridge);
    pike.dir = 1;
    ripple(g.particles, pike.x - 120, 1.2);
    ripple(g.particles, pike.x - 60, 0.8, 0.3);
    g.particles.ripples.forEach((r) => (r.age += 0.35));
    g.notice = { text: 'Fish on! A Needle Pike.', colour: '#9af0b0', t: 0.4 };
    return g;
  },

  // The cover: the same pike later in the fight, clear of the water mid-leap against the sunset.
  leap(seed) {
    const g = SCENES.fight(seed);
    const f = g.fight;
    const pike = f.fish;
    f.dist = 262;
    pike.x = SKIFF_X + 70 + f.dist;
    pike.y = SURFACE_Y + 40;
    f.mode = 'leap';
    f.modeLen = 1;
    f.modeT = 0.56;
    f.tension = 0.74;
    f.stamina = 0.46;
    f.leapFrom = SURFACE_Y + 40;
    for (let i = 0; i < 2; i++) tick(g, 1 / 60, { press: false, held: false });
    splash(g.particles, pike.x, 0.9, g.rng.next);
    g.particles.drops.forEach((d) => { d.x += d.vx * 0.25; d.y += d.vy * 0.25 + 20; });
    g.notice = null;
    return g;
  },

  // The bite: dawn mist at Coldspring Deep, a Spring Trout takes and the float plunges.
  bite(seed) {
    const g = setup(seed, { day: 2, spot: 'spring', minutes: hm(6, 12), rod: 'ash', lure: 'worm', weather: 'mist',
      orders: [['ember-char', 1.8], ['spring-trout', 1.5]],
      owned: { rods: ['reed', 'ash'], lures: ['worm', 'dough'] } });
    land(g, 'spring-trout', 1.34, hm(5, 41), 'spring');
    land(g, 'ember-char', 1.92, hm(5, 58), 'spring');
    g.depth = 3.0;
    g.cast = startCast(g.tip, ROD_BY_ID.ash, LURE_BY_ID.worm, 0.6, 3.0);
    g.phase = 'out';
    g.cast.phase = 'settled';
    g.cast.x = 560;
    g.cast.depth = 3.0;
    g.cast.y = SURFACE_Y + 3.0 * pxPerMetre(SPOT_BY_ID.spring);
    const trout = makeFish(SPECIES_BY_ID['spring-trout'], g.rng, SPOT_BY_ID.spring);
    trout.kg = 1.6;
    trout.len = 150;
    trout.dir = -1;
    trout.x = g.cast.x + trout.len * 0.48;
    trout.y = g.cast.y;
    trout.state = 'bite';
    trout.t = 0.2;
    trout.alpha = 1;
    g.fish.push(trout);
    ripple(g.particles, g.cast.x, 1.2);
    ripple(g.particles, g.cast.x, 0.7, 0.25);
    splash(g.particles, g.cast.x, 0.35, g.rng.next);
    for (let i = 0; i < 8; i++) tick(g, 1 / 60, { press: false, held: false });
    g.particles.ripples.forEach((r) => (r.age += 0.3));
    trout.state = 'bite';
    trout.t = 0.2;
    g.notice = null;
    return g;
  },

  // A landed Moonscale at Lantern Pier by lamplight: the catch card with its weight, length and price.
  card(seed) {
    const g = setup(seed, { day: 4, spot: 'pier', minutes: hm(21, 48), rod: 'heron', lure: 'jig',
      orders: [['mudwhisker', 5.0], ['moonscale', 1.8]],
      owned: { rods: ['reed', 'ash', 'heron'], lures: ['worm', 'dough', 'spoon', 'jig'] } });
    for (const [id, kg, m, s] of [
      ['spring-trout', 1.48, hm(6, 2), 'spring'], ['ember-char', 2.31, hm(7, 15), 'spring'], ['reed-perch', 0.66, hm(10, 40), 'reeds'],
      ['ghost-carp', 6.4, hm(14, 22), 'bridge'], ['needle-pike', 4.12, hm(18, 5), 'bridge'], ['lantern-eel', 1.35, hm(20, 40), 'pier'],
      ['mudwhisker', 4.6, hm(21, 9), 'pier'],
    ]) land(g, id, kg, m, s);
    const moon = makeFish(SPECIES_BY_ID.moonscale, g.rng, SPOT_BY_ID.pier);
    moon.kg = 1.94;
    moon.len = 120;
    const entry = land(g, 'moonscale', 1.94, hm(21, 47), 'pier');
    g.landing = { entry, fish: moon, t: 1.2 };
    g.card = { entry, t: 1 };
    g.phase = 'card';
    splash(g.particles, SKIFF_X + 160, 1, g.rng.next);
    popText(g.particles, SKIFF_X + 160, SURFACE_Y - 60, `+${entry.value}c`);
    settle(g, 0.3);
    return g;
  },

  map(seed) {
    const g = SCENES.fight(seed);
    g.fight = null;
    g.phase = 'ready';
    g.fish.forEach((f) => (f.state = 'swim'));
    g.minutes = hm(19, 2);
    // A grey evening: the map's feeding table shows the pike hunting all day under cloud.
    g.weatherId = 'overcast';
    setWeather('overcast');
    g.mode = 'map';
    return g;
  },

  shop(seed) {
    const g = SCENES.fight(seed);
    g.fight = null;
    g.phase = 'ready';
    g.fish.forEach((f) => (f.state = 'swim'));
    g.mode = 'shop';
    g.shopNote = 'Heron Carbon: reach 640, line 8 kg. Casts to the far drop-off.';
    return g;
  },

  summary(seed) {
    const g = SCENES.card(seed);
    g.card = null;
    g.landing = null;
    g.phase = 'ready';
    g.minutes = hm(23, 30);
    g.forecast = 'drizzle';
    g.history.push({ day: g.day, worth: g.ledger.worth, count: g.ledger.catches.length });
    g.mode = 'summary';
    return g;
  },

  // An ordinary noon at the shallows before a cast: the rod's reach band and the hook-depth line.
  play(seed) {
    const g = setup(seed, { day: 1, spot: 'reeds', minutes: hm(12, 10), rod: 'reed', lure: 'worm', owned: { rods: ['reed'], lures: ['worm'] },
      orders: [['copper-sunfish', 0.3], ['reed-perch', 0.7]] });
    land(g, 'reed-perch', 0.52, hm(6, 30), 'reeds');
    land(g, 'copper-sunfish', 0.33, hm(10, 2), 'reeds');
    g.depth = 1.5;
    settle(g, 1);
    return g;
  },

  title(seed) {
    const g = setup(seed, { day: 1, spot: 'reeds', minutes: hm(6, 5), rod: 'reed', lure: 'worm', owned: { rods: ['reed'], lures: ['worm'] } });
    g.mode = 'title';
    return g;
  },
};

export function runShot(name, seed, render) {
  const make = SCENES[name] || SCENES.fight;
  const g = make(seed);
  window.ottermere = g;
  render(g);
  requestAnimationFrame(() => {
    render(g);
    window.__shotReady = true;
  });
}
