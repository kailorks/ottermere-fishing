// Each day on Ottermere draws its weather. It greys or clears the sky, brings rain rings or lake mist, and moves
// the feeding: a grey sky keeps the pike hunting all day, drizzle brings trout up to the fly, and in the mist the
// lantern eels and catfish feed by daylight (and the glow jig shines as if it were night).
import { mixHex } from './clock.js';

export const WEATHER = [
  {
    id: 'clear', name: 'Clear', short: 'every fish keeps its hours', note: 'Bright and still. Every fish keeps its usual hours.',
    grey: 0, cloud: 0.5, rain: 0, mist: 0, sun: 1, dim: false, bite: {}, wake: {},
  },
  {
    id: 'overcast', name: 'Overcast', short: 'pike hunt all day', note: 'Grey sky: pike hunt all day, bream and char bite harder.',
    grey: 0.4, cloud: 1.7, rain: 0, mist: 0, sun: 0.35, dim: false,
    bite: { 'needle-pike': 1.5, 'slate-bream': 1.3, 'ember-char': 1.5 }, wake: { 'needle-pike': 0.5 },
  },
  {
    id: 'drizzle', name: 'Drizzle', short: 'trout rise all day', note: 'Rain rings the water: trout rise to the fly all day, perch go mad.',
    grey: 0.55, cloud: 2, rain: 1, mist: 0.25, sun: 0.15, dim: false,
    bite: { 'spring-trout': 1.6, 'copper-sunfish': 1.3, 'reed-perch': 1.3 }, wake: { 'spring-trout': 0.55 },
  },
  {
    id: 'mist', name: 'Mist', short: 'eels and catfish feed by day', note: 'Mist on the water: eels and catfish feed by day, and the jig glows.',
    grey: 0.3, cloud: 0.5, rain: 0, mist: 1, sun: 0.45, dim: true,
    bite: { 'lantern-eel': 1.4, mudwhisker: 1.4, 'ghost-carp': 1.3 }, wake: { 'lantern-eel': 0.45, mudwhisker: 0.5 },
  },
];
export const WEATHER_BY_ID = Object.fromEntries(WEATHER.map((w) => [w.id, w]));

let today = WEATHER[0];

/** Set the weather the lake is having (the run's day weather lives here so appetite can read it anywhere). */
export function setWeather(id) {
  today = WEATHER_BY_ID[id] || WEATHER[0];
  return today;
}

export function weatherNow() {
  return today;
}

/** Tomorrow's weather: clear days are commonest, mist the rarest. */
export function rollWeather(rng) {
  const r = rng.next();
  return r < 0.38 ? 'clear' : r < 0.62 ? 'overcast' : r < 0.82 ? 'drizzle' : 'mist';
}

/** A species' appetite under today's weather: woken outside its hours, then sharpened or not. */
export function weatherAppetite(species, base) {
  const wake = today.wake[species.id] || 0;
  return Math.max(base, wake) * (today.bite[species.id] || 1);
}

/** The clock's palette, washed toward grey cloud light and carrying the weather's effects for the renderers. */
export function weatherPalette(pal, w = today) {
  const grey = w.grey * (pal.night ? 0.5 : 1);
  const cloudTop = pal.night ? '#22283a' : '#7d8794';
  const cloudLow = pal.night ? '#3a4054' : '#b9c0c6';
  const water = grey ? mixHex(toHex(pal.water), pal.night ? '#1a2a3a' : '#4f7480', grey * 0.6) : pal.water;
  return {
    ...pal,
    skyTop: grey ? mixHex(toHex(pal.skyTop), cloudTop, grey) : pal.skyTop,
    skyLow: grey ? mixHex(toHex(pal.skyLow), cloudLow, grey) : pal.skyLow,
    haze: grey || w.mist ? mixHex(toHex(pal.haze), pal.night ? '#4a5068' : '#dfe4e6', Math.max(grey, w.mist * 0.5)) : pal.haze,
    hill: grey ? pal.hill.map((c) => mixHex(toHex(c), pal.night ? '#1c2232' : '#6b7a80', grey * 0.6)) : pal.hill,
    water,
    waterRgb: water.match(/\d+/g).map(Number),
    weather: w,
  };
}

function toHex(c) {
  if (c[0] === '#') return c;
  const [r, g, b] = c.match(/\d+/g).map(Number);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
