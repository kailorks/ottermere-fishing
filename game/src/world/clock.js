// The day clock and the light it casts: sky, water and hill colours blend between keyframes by the hour.
import { DAY_START, DAY_END } from '../config.js';

const KEYS = [
  { h: 0, name: 'Night', skyTop: '#060a1c', skyLow: '#1a2147', haze: '#2b3160', hill: ['#121a33', '#0d1428', '#090f1e'], water: '#13304a', deep: '#030a15', light: 0.18, stars: 1 },
  { h: 4.6, name: 'Night', skyTop: '#0a1030', skyLow: '#2a2a5a', haze: '#3a3a6a', hill: ['#161d3a', '#10172d', '#0b1122'], water: '#173650', deep: '#040c18', light: 0.22, stars: 0.9 },
  { h: 5.6, name: 'Dawn', skyTop: '#2c3a78', skyLow: '#f19a8a', haze: '#f7c7a0', hill: ['#5c5a86', '#423f6a', '#2d2b4d'], water: '#3c6a86', deep: '#0b2030', light: 0.55, stars: 0.2 },
  { h: 7.2, name: 'Morning', skyTop: '#5fa2d8', skyLow: '#fde0b8', haze: '#fff0d6', hill: ['#7d9a8e', '#5c7d6e', '#3f5d50'], water: '#3f8fa4', deep: '#0e3346', light: 0.85, stars: 0 },
  { h: 12, name: 'Noon', skyTop: '#3f8fe0', skyLow: '#bfe4f7', haze: '#e6f5fb', hill: ['#7fa78c', '#5a8a6a', '#3e6b4c'], water: '#2f97ad', deep: '#0a3a4d', light: 1, stars: 0 },
  { h: 16.5, name: 'Afternoon', skyTop: '#4a86cf', skyLow: '#f6d9a2', haze: '#fbe8c0', hill: ['#8a9a76', '#667f5c', '#475f40'], water: '#3a8aa0', deep: '#0d3445', light: 0.9, stars: 0 },
  { h: 18.6, name: 'Dusk', skyTop: '#3b3f86', skyLow: '#ff8a4c', haze: '#ffb36a', hill: ['#7a4f6e', '#57385a', '#3a2742'], water: '#3a5f80', deep: '#0b1a2c', light: 0.6, stars: 0.05 },
  { h: 20, name: 'Twilight', skyTop: '#1c1f52', skyLow: '#b45a78', haze: '#cf7a7e', hill: ['#3f2e52', '#2d2240', '#1e172e'], water: '#24405e', deep: '#060f1e', light: 0.35, stars: 0.5 },
  { h: 21.5, name: 'Night', skyTop: '#0a1030', skyLow: '#2c3570', haze: '#3d4680', hill: ['#1a2242', '#121a34', '#0c1226'], water: '#1d4466', deep: '#06142a', light: 0.26, stars: 1 },
  { h: 24, name: 'Night', skyTop: '#060a1c', skyLow: '#1a2147', haze: '#2b3160', hill: ['#121a33', '#0d1428', '#090f1e'], water: '#13304a', deep: '#030a15', light: 0.18, stars: 1 },
];

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixHex(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function mixRgb(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return A.map((v, i) => Math.round(v + (B[i] - v) * t));
}

/** Colours and light for a clock time in minutes since midnight. */
export function paletteAt(minutes) {
  const h = ((minutes / 60) % 24 + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h)));
  return {
    hour: h,
    name: t < 0.5 ? a.name : b.name,
    skyTop: mixHex(a.skyTop, b.skyTop, t),
    skyLow: mixHex(a.skyLow, b.skyLow, t),
    haze: mixHex(a.haze, b.haze, t),
    hill: a.hill.map((c, k) => mixHex(c, b.hill[k], t)),
    water: mixHex(a.water, b.water, t),
    waterRgb: mixRgb(a.water, b.water, t),
    deep: mixHex(a.deep, b.deep, t),
    light: a.light + (b.light - a.light) * t,
    stars: a.stars + (b.stars - a.stars) * t,
    night: a.light + (b.light - a.light) * t < 0.4,
  };
}

/** Sun (day) or moon (night) position across the sky, 0..1 from left to right, with its height. */
export function sunAt(minutes) {
  const h = minutes / 60;
  if (h >= 5.2 && h <= 20.3) {
    const k = (h - 5.2) / (20.3 - 5.2);
    return { kind: 'sun', k, lift: Math.sin(Math.PI * k) };
  }
  const nh = h < 5.2 ? h + 24 : h;
  const k = (nh - 20.3) / (29.2 - 20.3);
  return { kind: 'moon', k, lift: Math.sin(Math.PI * k) };
}

export function formatClock(minutes) {
  const m = Math.floor(minutes) % (24 * 60);
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/** Fraction of the fishing day gone. */
export function dayProgress(minutes) {
  return Math.min(1, Math.max(0, (minutes - DAY_START) / (DAY_END - DAY_START)));
}
