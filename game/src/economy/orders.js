// The fishmonger's orders: each morning two wanted fish, each with a minimum weight and a bonus paid on top of
// the market price. Filling one means choosing the spot, the hour, the lure and the depth for that one fish.
import { SPECIES, valueOf } from '../fish/species.js';

/** Two orders for the day; the rare fish are only asked for once the angler has a few days behind them. */
export function dailyOrders(rng, day) {
  const pool = SPECIES.filter((s) => !s.rare || day >= 3);
  const picks = [];
  while (picks.length < 2) {
    const s = pool[Math.floor(rng.next() * pool.length)];
    if (!picks.includes(s)) picks.push(s);
  }
  return picks.map((s) => makeOrder(s, s.kg[0] + (s.kg[1] - s.kg[0]) * (0.3 + 0.3 * rng.next())));
}

export function makeOrder(species, minKg) {
  const kg = Math.round(minKg * 10) / 10;
  return { species, minKg: kg, bonus: Math.round(12 + valueOf(species, kg) * 0.6), filled: false };
}

/** The first open order this fish satisfies, marked filled; null when it fills none. */
export function fillOrder(orders, species, kg) {
  const o = (orders || []).find((x) => !x.filled && x.species.id === species.id && kg >= x.minKg);
  if (!o) return null;
  o.filled = true;
  return o;
}
