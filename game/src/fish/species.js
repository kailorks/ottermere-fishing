// The ten fish of Ottermere: where they swim, when they feed, what they take and how hard they fight.
// hours: [from, to, appetite] windows in clock hours; spots/lures: preference multipliers; depth in metres.
import { weatherAppetite } from '../world/weather.js';

export const SPECIES = [
  {
    id: 'reed-perch', name: 'Reed Perch', blurb: 'Striped shallows hunter. Bites all day in the reeds.',
    look: { ratio: 0.33, peak: 0.36, belly: 0.95, back: '#5e6b2a', side: '#c9b544', under: '#f0e7b8', fin: '#e0622c',
      pattern: 'stripes', mark: '#2f3514', tail: 'fork', dorsal: 'spiny', snout: 'normal' },
    depth: [0.4, 2.6], hours: [[6, 19, 1]], spots: { reeds: 1, bridge: 0.6 }, lures: { worm: 1, spoon: 0.7, jig: 0.3 },
    kg: [0.2, 0.9], base: 14, perKg: 18, power: 0.35, speed: 1.0,
  },
  {
    id: 'copper-sunfish', name: 'Copper Sunfish', blurb: 'Round and bold, it nibbles at noon in warm water.',
    look: { ratio: 0.62, peak: 0.42, belly: 1.0, back: '#2f6f66', side: '#b8742e', under: '#f2a03a', fin: '#5c8f86',
      pattern: 'cheek', mark: '#1f3f9a', tail: 'round', dorsal: 'soft', snout: 'normal' },
    depth: [0.3, 1.8], hours: [[9, 17, 1]], spots: { reeds: 1, pier: 0.4 }, lures: { worm: 1, dough: 1.2, fly: 0.6 },
    kg: [0.1, 0.5], base: 10, perKg: 20, power: 0.25, speed: 0.8,
  },
  {
    id: 'needle-pike', name: 'Needle Pike', blurb: 'Ambusher of the old bridge. Strikes at dawn and dusk.',
    look: { ratio: 0.19, peak: 0.55, belly: 0.9, back: '#2e4a2a', side: '#6f8f45', under: '#e6edc6', fin: '#a3863c',
      pattern: 'spots', mark: '#e9f0b8', tail: 'fork', dorsal: 'rear', snout: 'pike' },
    depth: [1.0, 4.2], hours: [[5, 8.5, 1], [17, 21, 1.2]], spots: { bridge: 1, reeds: 0.45 }, lures: { spoon: 1.5, worm: 0.3, jig: 0.5 },
    kg: [1.2, 5.5], base: 20, perKg: 16, power: 0.85, speed: 1.5,
  },
  {
    id: 'spring-trout', name: 'Spring Trout', blurb: 'Rises to a fly in cold, clear spring water.',
    look: { ratio: 0.26, peak: 0.4, belly: 0.92, back: '#4d5a36', side: '#b9c3b4', under: '#f3eee4', fin: '#8b8a63',
      pattern: 'band', mark: '#d9708a', tail: 'fork', dorsal: 'soft', snout: 'normal' },
    depth: [0.2, 5.0], hours: [[5, 11, 1], [18, 20.5, 0.8]], spots: { spring: 1, bridge: 0.2 }, lures: { fly: 1.6, spoon: 1, worm: 0.5 },
    kg: [0.4, 2.4], base: 18, perKg: 22, power: 0.6, speed: 1.3,
  },
  {
    id: 'mudwhisker', name: 'Mudwhisker Catfish', blurb: 'Bottom-dweller with long whiskers. Feeds after dark.',
    look: { ratio: 0.24, peak: 0.2, belly: 1.0, back: '#3b3530', side: '#6d6258', under: '#cfc2a8', fin: '#4a423b',
      pattern: 'mottle', mark: '#2a2420', tail: 'round', dorsal: 'small', snout: 'flat', barbels: true },
    depth: [4.0, 8.6], hours: [[18, 24, 1], [0, 6, 1], [12, 15, 0.35]], spots: { spring: 1, bridge: 0.7, pier: 0.6 }, lures: { worm: 1, dough: 0.8, jig: 1.2 },
    kg: [1.5, 7.0], base: 12, perKg: 10, power: 0.95, speed: 0.7,
  },
  {
    id: 'lantern-eel', name: 'Lantern Eel', blurb: 'Glows faintly under the pier lamps at night.',
    look: { ratio: 0.085, peak: 0.25, belly: 1.0, back: '#26332b', side: '#4e6a52', under: '#a9c39b', fin: '#3f5a46',
      pattern: 'glowdots', mark: '#c9ff8a', tail: 'eel', dorsal: 'eel', snout: 'normal', glow: '#b8ff7a' },
    depth: [2.0, 5.0], hours: [[20, 24, 1], [0, 4, 0.8]], spots: { pier: 1, spring: 0.4 }, lures: { jig: 1.6, worm: 0.6 },
    kg: [0.6, 2.2], base: 26, perKg: 18, power: 0.7, speed: 1.1,
  },
  {
    id: 'ghost-carp', name: 'Ghost Carp', blurb: 'Pale giant of the bridge stones. Loves honey dough.',
    look: { ratio: 0.36, peak: 0.4, belly: 0.95, back: '#b7a77a', side: '#ece0b8', under: '#fbf6e6', fin: '#d6a86a',
      pattern: 'scales', mark: '#a8935f', tail: 'fork', dorsal: 'long', snout: 'normal', barbels: true },
    depth: [2.0, 6.0], hours: [[10, 20, 1]], spots: { bridge: 1, reeds: 0.3 }, lures: { dough: 1.7, worm: 0.4 },
    kg: [2.0, 9.0], base: 30, perKg: 9, power: 0.9, speed: 0.8, rare: true,
  },
  {
    id: 'slate-bream', name: 'Slate Bream', blurb: 'Deep-bodied shoaler. Steady bites in mid water.',
    look: { ratio: 0.46, peak: 0.42, belly: 0.98, back: '#4c5157', side: '#9a8f72', under: '#ddd4bd', fin: '#6d6658',
      pattern: 'sheen', mark: '#c7b98f', tail: 'fork', dorsal: 'soft', snout: 'normal' },
    depth: [2.0, 6.0], hours: [[7, 20, 1]], spots: { bridge: 0.8, spring: 0.7, pier: 0.5 }, lures: { worm: 1, dough: 1.1 },
    kg: [0.5, 2.0], base: 12, perKg: 12, power: 0.5, speed: 0.9,
  },
  {
    id: 'ember-char', name: 'Ember Char', blurb: 'Cold-water jewel with a fire-orange belly.',
    look: { ratio: 0.25, peak: 0.42, belly: 0.95, back: '#2c3a40', side: '#6f7d74', under: '#f07a2c', fin: '#e8632a',
      pattern: 'pale', mark: '#f3e9c8', tail: 'fork', dorsal: 'soft', snout: 'normal', finEdge: '#ffffff' },
    depth: [5.0, 8.6], hours: [[5, 9, 1], [19, 22, 1]], spots: { spring: 1 }, lures: { spoon: 1.2, jig: 1.1 },
    kg: [0.8, 3.5], base: 34, perKg: 20, power: 0.7, speed: 1.2,
  },
  {
    id: 'moonscale', name: 'Moonscale', blurb: 'Seen only by lamplight, 21:00 to closing, off Lantern Pier.',
    look: { ratio: 0.42, peak: 0.4, belly: 0.95, back: '#5b5fa8', side: '#c9c6ef', under: '#f4f1ff', fin: '#9fa6ff',
      pattern: 'crescents', mark: '#ffffff', tail: 'crescent', dorsal: 'sail', snout: 'normal', glow: '#b9b6ff' },
    depth: [3.0, 5.0], hours: [[21, 23.5, 1]], spots: { pier: 1 }, lures: { jig: 1.4 },
    kg: [0.8, 2.6], base: 70, perKg: 30, power: 0.75, speed: 1.2, rare: true,
  },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

/** How hungry a species is at a clock time (minutes since midnight): 0 when it is not feeding. */
export function appetiteAt(species, minutes) {
  const h = (minutes / 60) % 24;
  let best = 0;
  for (const [from, to, w] of species.hours) {
    if (h >= from && h <= to) {
      // Feeding peaks in the middle of a window and eases at its edges.
      const edge = Math.min(h - from, to - h);
      best = Math.max(best, w * Math.min(1, 0.45 + edge / 1.5));
    }
  }
  return weatherAppetite(species, best);
}

/** Market value of a fish in coins: a base plus a price per kilogram. */
export function valueOf(species, kg) {
  return Math.round(species.base + species.perKg * kg);
}

/** Body length in centimetres from weight, by the species' build. */
export function lengthCm(species, kg) {
  const r = species.look.ratio;
  return Math.round(Math.cbrt((kg * 1000) / (r * r * 0.28)));
}
