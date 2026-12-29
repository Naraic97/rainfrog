// The island's own weather. Nobody's town: it is made here, by the same few things that make weather anywhere. Pressure rises and falls over hours and days, damp air and dry
// air come over, warm and cold spells follow one another, and the time of year (the real one) lies under it all. It follows from the clock alone, so it is one weather for everybody.
import * as life from '../../docs/life.js';
const H = 3600_000, YEAR = 365.25 * 24 * H, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), r1 = (v) => Math.round(v * 10) / 10;
// a smooth line that wanders between about -1 and 1, turning every `every` hours
function drift(t, every, id, seed) { const x = t / (every * H), i = Math.floor(x), f = x - i, s = f * f * f * (f * (f * 6 - 15) + 10), n = (k) => life.rnd(seed, (i + k) * 60_000, id) * 2 - 1; return n(0) * (1 - s) + n(1) * s; }
export const SKY = 684; // which of all possible skies this island has
// Bad weather comes in bands, with a gap between one and the next. Where it has blown wet for most of a stretch, there is a calm spell of about three hours somewhere in the next, in
// daylight if it can be: the wind drops and it stops falling. It stays as cold as it was. 0 is no gap and 1 the middle of one
const BLOCK = 12 * H, foul = (w) => w.rainMm > 0 && w.windKmh >= 18, gaps = new Map();
function gapIn(n, seed) {
  const key = `${seed}:${n}`; if (gaps.has(key)) return gaps.get(key); if (gaps.size > 400) gaps.clear();
  const from = n * BLOCK, all = Array.from({ length: 12 }, (_, i) => raw(from - 5 * H + i * H, seed)); let mid = null;
  if (all.filter(foul).length >= 9) for (let h = 2; h <= 10; h += 0.5) { const t = from + h * H, good = life.daylight(t - H) + life.daylight(t) + life.daylight(t + H) + life.rnd(seed, Math.round(t / 60_000), 1213) * 0.5; if (!mid || good > mid.good) mid = { t, good }; }
  gaps.set(key, mid ? mid.t : null); return gaps.get(key);
}
const lull = (t, seed) => { const mid = gapIn(Math.floor(t / BLOCK), seed); if (!mid) return 0; const u = clamp((2 * H - Math.abs(t - mid)) / (0.6 * H)); return u * u * (3 - 2 * u); };
export const climate = (t, seed = SKY) => raw(t, seed, lull(t, seed));
function raw(t, seed, calm = 0) {
  const year = ((t - Date.UTC(2026, 0, 24)) / YEAR) % 1, warm = -Math.cos(year * 2 * Math.PI); // -1 in the depth of winter, 1 in high summer
  const low = 0.95 * drift(t, 4.5, 1201, seed) + 0.75 * drift(t, 13, 1202, seed) + 0.7 * drift(t, 60, 1203, seed), damp = 0.7 * drift(t, 3.5, 1204, seed) + 0.7 * drift(t, 21, 1205, seed), before = 0.95 * drift(t - 1.5 * H, 4.5, 1201, seed) + 0.75 * drift(t - 1.5 * H, 13, 1202, seed);
  const now2 = 0.95 * drift(t, 4.5, 1201, seed) + 0.75 * drift(t, 13, 1202, seed), change = Math.abs(now2 - before), light = life.daylight(t), air = 4.5 * drift(t, 30, 1206, seed) + 2 * drift(t, 11, 1207, seed);
  const wet0 = low * 0.72 + damp * 0.66 - 0.04 * warm + 0.07, wet = wet0 - Math.max(0, wet0 - 0.2) * calm, cloud = clamp(0.53 + wet * 0.72 + 0.12 * drift(t, 2, 1208, seed)); // how likely the sky is to let go of it
  const temp = r1(10.2 + 6.8 * warm + air + (light - 0.5) * (4.2 - 2.6 * cloud) * (1 + 0.3 * warm) - (wet0 > 0.75 ? 1 : 0)), blow = clamp(7 + 9 * Math.max(0, low) + 34 * change + 6 * drift(t, 3, 1209, seed) + (wet > 1.05 ? 8 : 0), 0, 75), wind = Math.round(blow - Math.max(0, blow - 9) * calm);
  const thunder = wet > 1.02 && drift(t, 4, 1210, seed) > (warm > 0.2 ? -0.1 : 0.12);
  let kind = thunder ? 'storm' : wet > 0.62 ? 'rain' : wet > 0.42 ? 'drizzle' : cloud > 0.62 ? 'overcast' : cloud > 0.34 ? 'partly' : 'clear';
  if (['drizzle', 'rain'].includes(kind) && temp <= 1) kind = 'snow';
  if (['overcast', 'partly', 'clear'].includes(kind) && wind < 9 && damp > 0.12 && light < 0.6 && temp < 14) kind = 'fog';
  const mm = kind === 'storm' ? 3.5 + (wet - 1) * 6 : kind === 'rain' ? 0.6 + (wet - 0.62) * 5.5 : kind === 'drizzle' ? 0.08 + (wet - 0.42) * 0.8 : kind === 'snow' ? 0.4 + (wet - 0.4) * 1.5 : 0;
  return { at: t, kind, code: { clear: 0, partly: 2, overcast: 3, fog: 45, drizzle: 51, rain: 61, snow: 73, storm: 95 }[kind], tempC: temp, rainMm: Math.round(mm * 100) / 100, windKmh: wind, windFrom: Math.round((235 + 75 * drift(t, 9, 1211, seed) + 60 * drift(t, 40, 1212, seed) + 360) % 360), cloud: Math.round(cloud * 100), day: light > 0.5, humidity: Math.round(clamp(0.7 + 0.2 * wet + (kind === 'fog' ? 0.2 : 0) - (light - 0.5) * 0.12 - 0.06 * warm, 0.35, 0.99) * 100), own: true };
}
