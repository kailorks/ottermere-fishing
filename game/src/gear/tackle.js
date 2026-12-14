// Rods and lures from Heron & Hook Tackle. A rod sets how far the cast flies and how much strain the line takes;
// a lure sets what bites, how deep it fishes and whether a bobber shows the bite.

export const RODS = [
  { id: 'reed', name: 'Reed Rod', price: 0, reach: 360, strength: 1.0, reel: 1.0, flex: 0.0, colour: '#b98b4e',
    blurb: 'Light willow-reed rod. Short casts, soft line.' },
  { id: 'ash', name: 'Ash Rod', price: 110, reach: 500, strength: 1.5, reel: 1.15, flex: 0.2, colour: '#7a5233',
    blurb: 'Springy ash. Reaches the bridge stones, holds a pike.' },
  { id: 'heron', name: 'Heron Carbon', price: 300, reach: 640, strength: 2.1, reel: 1.3, flex: 0.4, colour: '#2d3540',
    blurb: 'Long, stiff and strong. Casts to the far drop-off.' },
];

export const LURES = [
  { id: 'worm', name: 'Garden Worm', price: 0, bobber: true, sink: 1.0, lure: 1.0, colour: '#d77a7a',
    blurb: 'Takes almost anything that feeds.' },
  { id: 'dough', name: 'Honey Dough', price: 35, bobber: true, sink: 0.8, lure: 1.1, colour: '#f2cf72',
    blurb: 'Sweet bait. Carp and sunfish adore it.' },
  { id: 'spoon', name: 'Silver Spoon', price: 60, bobber: false, sink: 2.2, lure: 1.5, colour: '#dfe6ee',
    blurb: 'Flashes as it sinks. Draws pike and trout from far off.' },
  { id: 'fly', name: 'Mayfly', price: 50, bobber: false, sink: 0, lure: 1.2, surface: true, colour: '#e8e2c0',
    blurb: 'Rides the surface film. Trout rise to it.' },
  { id: 'jig', name: 'Glow Jig', price: 80, bobber: true, sink: 1.4, lure: 1.3, glow: true, colour: '#b8ff7a',
    blurb: 'Glows in the dark. Night fish come to its light.' },
];

export const ROD_BY_ID = Object.fromEntries(RODS.map((r) => [r.id, r]));
export const LURE_BY_ID = Object.fromEntries(LURES.map((l) => [l.id, l]));
