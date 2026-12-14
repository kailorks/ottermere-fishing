// Heron & Hook Tackle: buy rods and lures with the coins the catch earned, then equip them.
import { RODS, LURES } from '../gear/tackle.js';

export function shopItems() {
  return [...RODS.map((r) => ({ kind: 'rod', item: r })), ...LURES.map((l) => ({ kind: 'lure', item: l }))];
}

export function owns(game, kind, id) {
  return (kind === 'rod' ? game.owned.rods : game.owned.lures).includes(id);
}

/** Buy (if affordable) or equip an item. Returns a short message for the shop's notice line. */
export function buyOrEquip(game, kind, item) {
  if (!owns(game, kind, item.id)) {
    if (game.coins < item.price) return `Not enough coins for the ${item.name} (${item.price}c).`;
    game.coins -= item.price;
    (kind === 'rod' ? game.owned.rods : game.owned.lures).push(item.id);
  }
  if (kind === 'rod') game.rodId = item.id;
  else game.lureId = item.id;
  return `${item.name} equipped.`;
}
