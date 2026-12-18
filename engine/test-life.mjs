// Run with: node --test engine/test-life.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, pose, initialState, PLACES, SPEED, MIN, HOUR, DAY, NEEDS, moodOf, sleepWindowAt, nextSleepStart, daylight, partOfDay, SLEEPS } from '../docs/life.js';

const T0 = Date.UTC(2026, 11, 18, 7, 0, 0); // 07:00 UTC, awake
const fresh = (abilities = []) => initialState(T0, 42, abilities);
const approx = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test('needs drain while awake at the stated rates', () => {
  const { state } = advance(fresh(), T0 + HOUR);
  // the frog does things in that hour, so compare against a frog told to sit still
  const still = fresh();
  still.queue = [{ a: 'wait', minutes: 15 }, { a: 'wait', minutes: 15 }, { a: 'wait', minutes: 15 }, { a: 'wait', minutes: 15 }];
  const r = advance(still, T0 + HOUR).state;
  approx(r.needs.belly, 80 - (80 / 6), 1e-3);
  approx(r.needs.curiosity, 80 - 80 / 5, 1e-3);
  approx(r.needs.rest, 80 - 80 / 20, 1e-3);
  assert.ok(state.needs.belly <= 80);
});

test('advancing in small steps gives exactly the same result as one big step', () => {
  const s = fresh();
  s.queue = [{ a: 'use', place: 'bugpatch' }, { a: 'think', text: 'hm' }, { a: 'use', place: 'puddle' }, { a: 'wander' }];
  const once = advance(s, T0 + 3 * HOUR).state;
  let step = s;
  for (let t = T0 + 17000; ; t += 17000) {
    const to = Math.min(t, T0 + 3 * HOUR);
    step = advance(step, to).state;
    if (to === T0 + 3 * HOUR) break;
  }
  for (const n of NEEDS) approx(step.needs[n], once.needs[n], 1e-6);
  approx(step.pos.x, once.pos.x, 1e-9);
  approx(step.pos.z, once.pos.z, 1e-9);
  assert.deepEqual(step.cooldowns, once.cooldowns);
  assert.deepEqual(step.queue, once.queue);
});

test('two viewers computing the same moment agree exactly', () => {
  const a = advance(fresh(), T0 + 5 * HOUR).state;
  const b = advance(fresh(), T0 + 5 * HOUR).state;
  assert.deepEqual(a, b);
});

test('a use walks there first, then takes the stated time, then restores the need', () => {
  const s = fresh();
  s.needs.belly = 30;
  s.queue = [{ a: 'use', place: 'bugpatch' }];
  const walk = Math.hypot(PLACES.bugpatch.x, PLACES.bugpatch.z) / SPEED * 1000;
  let r = advance(s, T0 + 2000).state;
  assert.equal(pose(r, T0 + 2000).mode, 'walk');
  r = advance(s, T0 + walk + 3 * MIN).state;
  assert.equal(pose(r, T0 + walk + 3 * MIN).mode, 'eat');
  r = advance(s, T0 + walk + 10 * MIN + 1000).state;
  assert.ok(r.needs.belly > 30 + 40 - 5, `belly ${r.needs.belly}`);
  assert.ok(r.cooldowns['bugpatch:feed'] > T0);
  approx(r.pos.x, PLACES.bugpatch.x, 1e-6);
});

test('a refused request is reported and skipped; cafe is closed until unlocked', () => {
  const s = fresh();
  s.queue = [{ a: 'use', place: 'cafe' }, { a: 'use', place: 'nowhere' }, { a: 'wait', minutes: 1 }];
  const { events } = advance(s, T0 + 60000);
  assert.equal(events.filter((e) => e.kind === 'refused').length, 2);
  assert.match(events[0].text, /not open to you yet/);
  const open = fresh(['cafe']);
  open.queue = [{ a: 'use', place: 'cafe' }];
  const r = advance(open, T0 + 1000);
  assert.ok(r.events.some((e) => e.kind === 'use' && e.place === 'cafe'));
});

test('cooldowns refuse using a place again too soon', () => {
  const s = fresh();
  s.queue = [{ a: 'use', place: 'bugpatch' }, { a: 'use', place: 'bugpatch' }];
  const { events } = advance(s, T0 + HOUR);
  assert.ok(events.some((e) => e.kind === 'refused' && /too recently/.test(e.text)));
});

test('it sleeps in the burrow during each sleep window and wakes after it', () => {
  const start = Date.UTC(2026, 11, 18, 11, 20, 0);
  let s = initialState(start, 1, []);
  s.queue = [];
  const mid = Date.UTC(2026, 11, 18, 11, 50, 0);
  const r = advance(s, mid).state;
  const p = pose(r, mid);
  assert.equal(p.sleeping, true);
  assert.equal(p.mode, 'sleep');
  assert.match(p.label, /asleep/);
  approx(p.x, PLACES.burrow.x, 1e-6);
  const later = advance(r, Date.UTC(2026, 11, 18, 12, 10, 0)).state;
  assert.equal(pose(later, later.t).sleeping, false);
});

test('nothing runs into a sleep: a long activity is cut at the sleep start', () => {
  const start = Date.UTC(2026, 11, 18, 11, 25, 0);
  const s = initialState(start, 1, []);
  s.queue = [{ a: 'wait', minutes: 15 }];
  const r = advance(s, Date.UTC(2026, 11, 18, 11, 40, 0)).state;
  assert.equal(pose(r, r.t).sleeping, true);
});

test('with an empty queue the autopilot keeps it alive and looks after its needs', () => {
  let s = fresh();
  s.needs.belly = 15;
  const r = advance(s, T0 + 40 * MIN);
  assert.ok(r.events.some((e) => e.kind === 'use' && e.place === 'bugpatch'), JSON.stringify(r.events.map((e) => e.kind + ':' + e.place)));
  const day = advance(fresh(), T0 + 24 * HOUR).state;
  for (const n of NEEDS) assert.ok(day.needs[n] > 10, `${n} ${day.needs[n]}`);
  assert.ok(moodOf(day.needs) > -0.5);
});

test('say and think carry text for a speech bubble, and a thought fades after nine seconds', () => {
  const s = fresh();
  s.queue = [{ a: 'say', text: 'hello puddle' }];
  const r = advance(s, T0 + 1000).state;
  assert.equal(pose(r, T0 + 1000).text, 'hello puddle');
  const t = fresh();
  t.queue = [{ a: 'think', text: 'what is rain made of' }];
  const early = advance(t, T0 + 5000).state;
  assert.equal(pose(early, T0 + 5000).text, 'what is rain made of');
  assert.equal(pose(early, T0 + 5000).mode, 'think');
  const late = advance(t, T0 + 30000).state;
  assert.equal(pose(late, T0 + 30000).text, null);
  assert.equal(pose(late, T0 + 30000).mode, 'think');
});

test('clock helpers', () => {
  assert.equal(partOfDay(Date.UTC(2026, 11, 18, 9)), 'morning');
  assert.equal(partOfDay(Date.UTC(2026, 11, 18, 22)), 'night');
  assert.ok(daylight(Date.UTC(2026, 11, 18, 12)) > 0.99);
  assert.ok(daylight(Date.UTC(2026, 11, 18, 2)) < 0.01);
  assert.equal(sleepWindowAt(Date.UTC(2026, 11, 18, 5, 45)).end, Date.UTC(2026, 11, 18, 6, 0));
  assert.equal(sleepWindowAt(Date.UTC(2026, 11, 18, 7)), null);
  assert.equal(nextSleepStart(Date.UTC(2026, 11, 18, 23, 45)), Date.UTC(2026, 11, 19, 5, 30));
  assert.equal(SLEEPS.length, 4);
});

test('a state that is days old is brought up to date without running away', () => {
  const r = advance(fresh(), T0 + 10 * DAY);
  assert.equal(r.state.t, T0 + 10 * DAY);
});
