// Material drying is a real elapsed-time process; the workshop is a useful sheltered workplace even in light winter snow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { airAt, weather1, weatherAll, conditionOf } from './src/weathering.js';
import { tinderOf } from './src/fire.js';

const H = 3600_000, T0 = Date.UTC(2026, 11, 29, 12);
const WINTER = { kind: 'snow', tempC: -0.4, humidity: 99, windKmh: 24, rainMm: 1.3, cloud: 100 };
const hoof = (wet = 75) => ({ name: 'a hard grey hoof off a dead tree', wet, peak: wet });
const age = (item, place, hours, sky = WINTER) => {
  const air = airAt(sky, place);
  for (let i = 0; i < hours * 12; i++) item = weather1(item, air, 1 / 12);
  return item;
};

test('workshop passively dries tinder in winter, faster than the burrow, without heating the air', () => {
  const a = airAt(WINTER, 'workshop');
  assert.equal(a.rain, 0);
  assert.equal(a.temp, WINTER.tempC);
  assert.ok(tinderOf(age(hoof(45), 'workshop', 6)) > 0, 'merely damp hoof becomes usable');
  assert.ok(tinderOf(age(hoof(100), 'workshop', 12)) > 0, 'even soaked hoof becomes usable');
  assert.equal(tinderOf(age(hoof(), 'burrow', 12)), 0, 'the damp burrow is still much slower');
  assert.equal(tinderOf(age(hoof(), 'open', 12)), 0, 'snow outside still wets tinder');
  assert.ok(age({ name: 'some thin wood shavings', wet: 75 }, 'workshop', 3).wet < 22, 'thin shavings dry faster');
  assert.ok(age(hoof(), 'fire', 0.5, { ...WINTER, rainMm: 0, kind: 'clear' }).wet < 22, 'fire is faster');
  const mild = { kind: 'clear', tempC: 16, humidity: 50, windKmh: 18 };
  assert.ok(age(hoof(), 'workshop', 6, mild).wet < age(hoof(), 'workshop', 6).wet, 'mild weather improves the advantage');
  const frost = { ...WINTER, tempC: -3 };
  assert.ok(age(hoof(), 'workshop', 6, frost).wet > 60, 'hard frost can still stall passive drying');
});

test('shelf and physical bench dry while he is away; grass by the workshop is not sheltered', () => {
  const it = hoof(), init = {
    weatheredAt: T0, events: [], pack: [],
    workshop: { nextId: 2, items: [{ ...it, id: 'o1', where: 'shelf' }] },
    out: [
      { ...it, id: 'p1', place: 'workshop', at2: 'on the workshop bench', x: 0, z: 0, up: 0.87 },
      { ...it, id: 'p2', place: 'open', by: 'workshop', at2: 'on the grass by the workshop', x: 1, z: 1 },
    ],
  };
  let m = weatherAll(init, WINTER, T0 + H / 12, 'workshop');
  assert.equal(m.workshop.items[0].seen.key, 'wet');
  for (let i = 2; i <= 12 * 12; i++) m = weatherAll(m, WINTER, T0 + i * H / 12, 'hill');
  assert.equal(conditionOf(m.workshop.items[0]).key, 'dry');
  assert.equal(conditionOf(m.out[0]).key, 'dry');
  assert.ok(m.out[1].wet > 75);
  assert.equal(m.workshop.items[0].seen.key, 'wet', 'he does not know before checking');
  m = weatherAll(m, WINTER, T0 + 12 * H + H / 12, 'workshop');
  assert.equal(m.workshop.items[0].seen.key, 'dry');
  assert.ok(m.events.some(e => e.kind === 'weathered' && /workshop shelf.*dry and light/.test(e.label)), 'he learns from revisiting the shelf');
});
