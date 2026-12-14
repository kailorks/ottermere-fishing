// The four places to fish on Ottermere. Each has its own depth, lake bed, shoreline and fish.
import { SPECIES, appetiteAt } from '../fish/species.js';

export const SPOTS = [
  {
    id: 'reeds', name: 'Reedbank Shallows', depth: 3.0, travel: 20,
    note: 'Warm, weedy and shallow. Perch and sunfish all day.',
    bed: { sand: '#a08a5a', dark: '#5e4f33', weed: '#4f7a34' }, shore: 'reeds', map: { x: 0.2, y: 0.62 },
  },
  {
    id: 'bridge', name: 'Sunken Bridge', depth: 6.2, travel: 30,
    note: 'Old stones in mid water. Pike ambush here at dawn and dusk.',
    bed: { sand: '#7d7a68', dark: '#3e3d36', weed: '#3f6a3a' }, shore: 'bridge', map: { x: 0.5, y: 0.4 },
  },
  {
    id: 'spring', name: 'Coldspring Deep', depth: 8.4, travel: 40,
    note: 'Cold and clear over a spring. Trout rise; char hold deep.',
    bed: { sand: '#6f7c80', dark: '#33414a', weed: '#2f5a52' }, shore: 'pines', map: { x: 0.78, y: 0.28 },
  },
  {
    id: 'pier', name: 'Lantern Pier', depth: 5.0, travel: 30,
    note: 'Lamps glow after dark. Eels, and something rarer, by lamplight.',
    bed: { sand: '#8a7a63', dark: '#433a2f', weed: '#4a6a3e' }, shore: 'pier', map: { x: 0.74, y: 0.74 },
  },
];

export const SPOT_BY_ID = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

/** The species that feed at a spot at a clock time, hungriest first, with their pull on a given lure. */
export function bitingAt(spotId, minutes, lureId) {
  const out = [];
  for (const s of SPECIES) {
    const where = s.spots[spotId] || 0;
    const when = appetiteAt(s, minutes);
    if (where <= 0 || when <= 0) continue;
    const lure = lureId ? s.lures[lureId] || 0 : 1;
    out.push({ species: s, score: where * when, lure });
  }
  return out.sort((a, b) => b.score * (b.lure || 0.15) - a.score * (a.lure || 0.15));
}
