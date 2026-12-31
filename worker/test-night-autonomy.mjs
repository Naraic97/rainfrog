// Darkness affects visibility, not a rested rain frog's freedom to use familiar places.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';

const T = Date.UTC(2026, 11, 31, 18, 30);
const min = life.MIN;
const pos = p => ({ x: p.x, z: p.z });
const base = (o = {}) => ({
  ...life.initialState(T, 1337, ['cafe', 'library']),
  pos: pos(life.HOME),
  weather: { kind: 'clear', tempC: 15, windKmh: 5 },
  chill: 75, warmTo: 52,
  needs: { belly: 90, rest: 95, social: 95, curiosity: 95, comfort: 100 },
  ...o
});
const next = s => life.advance(s, s.t + 5000).state.act;
const actionLabel = a => a.segs.at(-1).doing;
const home = a => a.place === 'burrow' || life.inHome(a.segs.at(-1).at);
const free = a => !home(a) && a.kind !== 'sleep';

test('when rested and not cold, autonomous local activity does not end at dusk', () => {
  assert.ok(life.daylight(T) < 0.1);
  let outside = 0;
  let leftHome = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const out = next(base({ seed, pos: pos(life.PLACES.workshop) }));
    const inside = next(base({ seed }));
    assert.notEqual(out.kind, 'sleep');
    assert.doesNotMatch(actionLabel(out), /back in the burrow for the night/);
    if (free(out)) outside++;
    if (free(inside)) leftHome++;
  }
  assert.ok(outside >= 24, `outside ${outside}/30`);
  assert.ok(leftHome >= 15, `left home ${leftHome}/30`);
});

test('the same wet, chilly night does not forbid purposeful errands or sheltered work', () => {
  const wx = { kind: 'rain', tempC: 3, windKmh: 31 };
  const n = { belly: 49, rest: 95, social: 52, curiosity: 75, comfort: 100 };
  for (const place of ['workshop', 'cafe', 'mailbox', 'bugpatch']) {
    const a = next(base({ weather: wx, chill: 52, needs: n, queue: [{ a: 'use', place }] }));
    assert.equal(a.place, place, place);
    assert.notEqual(a.kind, 'sleep');
  }
  // With the warmth target actually reached, losing daylight is not a new warm-up hold.
  const a = next(base({ weather: wx, chill: 52, warmTo: 52, pos: pos(life.PLACES.workshop), needs: n }));
  assert.doesNotMatch(actionLabel(a), /back in the burrow for the night/);
  assert.notEqual(a.kind, 'sleep');
});

test('curiosity can lead to reading, work or touching a made thing at night', () => {
  const low = { belly: 90, rest: 95, social: 95, curiosity: 25, comfort: 100 };
  const cafe = next(base({ pos: pos(life.PLACES.cafe), needs: low }));
  assert.equal(cafe.place, 'cafe');
  const work = next(base({ pos: pos(life.PLACES.workshop), needs: low, abilities: [], cooldowns: { 'hill:lookout': T + 10 * min } }));
  assert.equal(work.place, 'workshop');
});

test('sleep, a chosen evening indoors, cold, and actual severe weather are still respected', () => {
  const cold = { kind: 'rain', tempC: 3, windKmh: 31 };
  assert.equal(next(base({ needs: { ...base().needs, rest: 30 } })).kind, 'sleep');
  assert.equal(next(base({ queue: [{ a: 'stay', what: 'sit', idle: true }] })).kind, 'stay');
  assert.ok(home(next(base({ pos: pos(life.PLACES.workshop), chill: 33, weather: cold }))));
  assert.ok(home(next(base({ pos: pos(life.PLACES.workshop), chill: 20 }))), 'shivering even after the weather changes still merits shelter');
  const storm = next(base({ pos: pos(life.PLACES.workshop), weather: { kind: 'storm', tempC: 15, windKmh: 60 } }));
  assert.ok(home(storm) || storm.place === 'cafe' || storm.place === 'nook');
});
