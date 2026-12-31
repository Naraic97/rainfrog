import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { emptyMind, buildPrompt } from './src/brain.js';
import { shortTripLines, coldWindow, roundTripSeconds } from './src/warmth.js';

const now = Date.UTC(2026, 11, 31, 16, 33);
const sim = { ...life.initialState(now, 1337), t: now, act: null, queue: [], pos: life.HOME,
  weather: { kind: 'rain', tempC: 4.5, windKmh: 32 } };
const m = { ...emptyMind(now), warm: 52, warmAt: now };
test('a feasible rainy workshop errand is stated explicitly, even with a chill', () => {
  const trip = roundTripSeconds(sim, life.pose(sim, now), life.standAt('workshop'));
  assert.ok(Number.isFinite(trip));
  assert.ok(coldWindow(sim, m, now).minutes * 60 >= trip + 90);
  assert.match(shortTripLines(sim, m, now).join(' '), /enough warmth for a brief visit to the roofed workshop/);
  assert.match(shortTripLines(sim, m, now).join(' '), /covered bench and shelf are out of the rain/);
});
test('no positive errand assurance when cold or without enough reserve', () => {
  assert.doesNotMatch(shortTripLines(sim, { ...m, warm: life.SHIVERS - 1 }, now).join(' '), /enough warmth for a brief visit/);
  assert.doesNotMatch(shortTripLines(sim, { ...m, warm: life.SHIVERS + 0.1 }, now).join(' '), /enough warmth for a brief visit/);
});
test('gathering guidance distinguishes damp materials from unusable fuel', () => {
  const p = buildPrompt(sim, m, now, 3, {});
  assert.match(p.system, /Wet or damp materials may be gathered for later use/);
  assert.match(p.system, /distinguish a brief errand with a sheltered destination/);
});
