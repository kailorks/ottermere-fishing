// The day's ledger: every fish landed with its weight, length and market price, and what the day was worth.
import { valueOf, lengthCm } from '../fish/species.js';
import { fillOrder } from './orders.js';

export function newLedger(day) {
  return { day, catches: [], lost: 0, snapped: 0, worth: 0, orders: [], bonus: 0 };
}

export function recordCatch(ledger, journal, fish, minutes, spotId) {
  const sp = fish.species;
  const entry = {
    id: sp.id,
    species: sp,
    kg: fish.kg,
    cm: lengthCm(sp, fish.kg),
    value: valueOf(sp, fish.kg),
    minutes,
    spotId,
    isNew: !journal[sp.id],
    isRecord: !journal[sp.id] || fish.kg > journal[sp.id].bestKg,
  };
  // A fish that fills one of the fishmonger's orders earns its bonus on top of the market price.
  const order = fillOrder(ledger.orders, sp, fish.kg);
  entry.bonus = order ? order.bonus : 0;
  ledger.bonus = (ledger.bonus || 0) + entry.bonus;
  ledger.catches.push(entry);
  ledger.worth += entry.value + entry.bonus;
  const j = journal[sp.id] || { count: 0, bestKg: 0, firstDay: ledger.day, spots: {} };
  j.count += 1;
  j.bestKg = Math.max(j.bestKg, fish.kg);
  j.spots[spotId] = true;
  journal[sp.id] = j;
  return entry;
}

export function bestCatch(ledger) {
  return ledger.catches.reduce((b, c) => (!b || c.value > b.value ? c : b), null);
}

/** Coins earned per hour of the day, for the summary chart. */
export function worthByHour(ledger) {
  const hours = {};
  for (const c of ledger.catches) {
    const h = Math.floor(c.minutes / 60);
    hours[h] = (hours[h] || 0) + c.value + (c.bonus || 0);
  }
  return hours;
}
