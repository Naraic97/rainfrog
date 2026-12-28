// Run with: node --test engine/test-life.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, pose, initialState, PLACES, NEED_HOURS, SPEED, MIN, HOUR, DAY, NEEDS, moodOf, sleepy, sleepFor, daylight, partOfDay, visitorAt, quillAt, levelOf, canMake, skillList, skillExtra, mentions } from '../docs/life.js';
import { refusal, CAFE, inCafe, playable, cleanPattern } from '../docs/life.js';

const T0 = Date.UTC(2026, 11, 18, 7, 0, 0); // 07:00 UTC, awake, late in the island night
const fresh = (abilities = []) => initialState(T0, 42, abilities);
const approx = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test('needs drain while awake at the stated rates', () => {
  const { state } = advance(fresh(), T0 + HOUR);
  // the frog does things in that hour, so compare against a frog told to sit still
  const still = fresh();
  still.queue = Array.from({ length: 10 }, () => ({ a: 'wait', minutes: 6 }));
  const r = advance(still, T0 + HOUR).state;
  approx(r.needs.belly, 80 - 80 / NEED_HOURS.belly, 1e-3);
  approx(r.needs.curiosity, 80 - 80 / NEED_HOURS.curiosity, 1e-3);
  approx(r.needs.rest, 80 - 80 / NEED_HOURS.rest, 1e-3);
  assert.ok(state.needs.belly <= 100);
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
  assert.equal(pose(r, T0 + walk + 3 * MIN).mode, 'catch');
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

test('food that was just eaten is gone for a while, but nothing else makes him wait', () => {
  const s = fresh();
  s.needs = { ...s.needs, belly: 30 }; s.queue = [{ a: 'use', place: 'bugpatch' }, { a: 'use', place: 'bugpatch' }];
  const { events } = advance(s, T0 + HOUR);
  assert.ok(events.some((e) => e.kind === 'refused' && /little left there/.test(e.text)));
  const c = fresh(['cafe']); c.queue = [{ a: 'use', place: 'cafe' }, { a: 'use', place: 'cafe' }]; assert.ok(!advance(c, T0 + HOUR).events.some((e) => e.kind === 'refused'));
});

test('it sleeps because it is tired, at night, and not by the clock', () => {
  const at = (h, rest) => ({ ...initialState(Date.UTC(2026, 11, 18, 12) + h * 15 * MIN, 1, []), needs: { belly: 90, rest, social: 90, curiosity: 90, comfort: 90 } }); // h: the hour on the island
  assert.equal(sleepy(at(12.8, 95)), false, 'not in the middle of the day with nothing wrong'); assert.equal(sleepy(at(12.8, 50)), false); assert.equal(sleepy(at(12.8, 15)), true, 'worn out'); assert.equal(sleepy(at(23.5, 95)), false, 'not when he is not tired, night or no'); assert.equal(sleepy(at(23.5, 70)), false, 'rested even deep into night'); assert.equal(sleepy(at(23.5, 60)), false); assert.equal(sleepy(at(23.5, 59)), true);
  assert.equal(sleepy(at(21, 55)), false); assert.equal(sleepy(at(21, 51)), true);
  const withPlan = (rest, a = 'work') => ({ ...at(23.5, rest), queue: [{ a, x: 2, z: 3 }] });
  assert.equal(sleepy(withPlan(50)), false, 'may finish a concrete plan first'); assert.equal(sleepy(withPlan(44)), true, 'even work cannot stave off real tiredness'); assert.equal(sleepy(withPlan(50, 'wait')), true, 'idle waiting is not a reason to put sleep off');
  assert.equal(sleepy({ ...at(23.5, 55), queue: [{ a: 'go', place: 'burrow' }] }), true);
  assert.equal(sleepy({ ...at(23.5, 40), needs: { ...at(23.5, 40).needs, belly: 5 } }), false, 'extreme hunger still comes first');
  let s = at(23.2, 55); const r = advance(s, s.t + 6 * MIN).state, p = pose(r, s.t + 6 * MIN);
  assert.equal(p.sleeping, true); assert.equal(p.mode, 'sleep'); assert.match(p.label, /asleep/); approx(p.x, PLACES.burrow.x, 1e-6);
  const later = advance(r, s.t + 20 * MIN).state; assert.equal(pose(later, s.t + 20 * MIN).sleeping, false); assert.ok(later.needs.rest > 90);
  assert.equal(sleepFor(99), 10 * MIN); assert.equal(sleepFor(0), 24 * MIN);
  // A full sleep can restore more than one island day's drain. He may skip a night
  // rather than sleep just because it is dark; verify the actual rest reserve too.
  s = initialState(Date.UTC(2026, 11, 18, 14), 7, []); let sleeps = [], wakes = [], was = false, lowest = 100;
  for (let t = s.t; t < Date.UTC(2026, 11, 21, 14); t += MIN) {
    const prior = s.needs.rest; s = advance(s, t).state; const on = s.act?.kind === 'sleep';
    if (on && !was) sleeps.push([t, prior, daylight(t)]);
    if (!on && was) wakes.push(s.needs.rest);
    lowest = Math.min(lowest, s.needs.rest); was = on;
  }
  assert.ok(sleeps.length >= 4 && sleeps.length <= 9, String(sleeps.length));
  assert.ok(sleeps.every(([, rest, day]) => rest < 61 && (day < 0.3 || rest < 23)), JSON.stringify(sleeps));
  assert.ok(lowest > 35, 'he never gets worn out in ordinary life');
  assert.ok(wakes.every((rest) => rest >= 90), JSON.stringify(wakes));
  // In the reported state he is lonely but well rested: his next action is not sleep.
  const lonely = { ...at(23.5, 86), needs: { ...at(23.5, 86).needs, social: 21 }, queue: [{ a: 'use', place: 'mailbox' }] };
  assert.equal(advance(lonely, lonely.t + 1000).state.act.kind, 'use');
});

test('tired at night, he goes to bed when he has finished what he is at', () => {
  const start = Date.UTC(2026, 11, 18, 11, 40, 0);
  const s = initialState(start, 1, []); s.needs.rest = 55;
  s.queue = [{ a: 'wait', minutes: 15 }];
  const r = advance(s, Date.UTC(2026, 11, 18, 12, 0, 0)).state;
  void r; assert.equal(pose(advance(s, start + 4 * MIN).state, start + 4 * MIN).sleeping, false, 'he finishes first'); assert.equal(pose(advance(s, start + 10 * MIN).state, start + 10 * MIN).sleeping, true);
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
  assert.ok(['think', 'walk'].includes(pose(late, T0 + 30000).mode), 'it either ponders or paces slowly');
});

test('clock helpers', () => {
  assert.equal(partOfDay(Date.UTC(2026, 11, 18, 8, 30)), 'morning'); // island 10:00
  assert.equal(partOfDay(Date.UTC(2026, 11, 18, 12)), 'night'); // island midnight
  assert.ok(daylight(Date.UTC(2026, 11, 18, 9)) > 0.99); // island midday
  assert.ok(daylight(Date.UTC(2026, 11, 18, 6)) < 0.01);
  // four island days in a real day: the same light every six hours
  for (const h of [0, 7, 9, 13]) approx(daylight(Date.UTC(2026, 11, 18, h, 20)), daylight(Date.UTC(2026, 11, 18, h + 6, 20)), 1e-9);
});

test('a state that is days old is brought up to date without running away', () => {
  const r = advance(fresh(), T0 + 10 * DAY);
  assert.equal(r.state.t, T0 + 10 * DAY);
});

// ---- instincts, strolling and mannerisms ----

test('a very low need overrides the plan: it goes and deals with it first, and the plan is kept', () => {
  const s = fresh();
  s.needs.belly = 12;
  s.queue = [{ a: 'think', text: 'about clouds' }, { a: 'use', place: 'hill' }];
  const { state, events } = advance(s, T0 + 3 * MIN);
  const inst = events.find((e) => e.kind === 'instinct');
  assert.ok(inst, 'an instinct event is recorded');
  assert.match(inst.text, /hungry.*bug patch/);
  assert.equal(state.act.place, 'bugpatch');
  assert.equal(state.queue.length, 2, 'the plan is still waiting');
  const later = advance(state, T0 + 40 * MIN);
  assert.ok(later.state.needs.belly > 30, 'it ate');
  assert.ok(later.events.some((e) => e.kind === 'think'), 'then it carried on with the plan');
});

test('instinct does not fire for a need that is fine, nor loop when the place is on cooldown', () => {
  const s = fresh();
  s.needs.belly = 50;
  s.queue = [{ a: 'think' }];
  assert.ok(!advance(s, T0 + 2 * MIN).events.some((e) => e.kind === 'instinct'));
  const t = fresh();
  t.needs.belly = 10;
  t.cooldowns['bugpatch:feed'] = T0 + 60 * MIN;
  const alt = advance(t, T0 + 2 * MIN);
  const inst = alt.events.find((e) => e.kind === 'instinct');
  assert.ok(inst && alt.state.act.place !== 'bugpatch', 'bug patch was just used, so he looks for other food instead of waiting');
  assert.ok(['shallows', 'log', 'berrybush', 'pond'].includes(alt.state.act.place) || PLACES[alt.state.act.place].uses, 'a different place');
  const u = (id) => Object.values(PLACES[id].uses)[0];
  for (const id of ['shallows', 'log', 'berrybush']) assert.ok(u(id).restores.belly >= 10, id + ' is food');
  const none = fresh();
  none.needs.belly = 10;
  for (const id of ['bugpatch', 'shallows', 'log', 'berrybush']) none.cooldowns[`${id}:${Object.keys(PLACES[id].uses)[0]}`] = T0 + 90 * MIN;
  assert.ok(!advance(none, T0 + 2 * MIN).events.some((e) => e.kind === 'instinct'), 'all the food is on cooldown: no loop');
});

test('pressing physical needs and a warm-up are not displaced by automatic restlessness', () => {
  const s = fresh(['cafe']);
  s.needs = { ...s.needs, belly: 14, curiosity: 0, social: 0 };
  s.queue = [{ a: 'think', text: 'about the bow' }];
  const hungry = advance(s, T0 + 1000).state;
  assert.equal(hungry.act.why, 'belly');
  assert.equal(hungry.queue[0].a, 'think');
  const cold = fresh(['cafe']);
  cold.pos = { x: PLACES.burrow.x, z: PLACES.burrow.z };
  cold.needs = { ...cold.needs, social: 0, curiosity: 0, comfort: 5 };
  cold.chill = 24; cold.weather = { kind: 'storm', tempC: -1, windKmh: 35 };
  cold.queue = [{ a: 'stay', what: 'lie', minutes: 8, warmup: true }, { a: 'think', text: 'about the bow' }];
  const inHome = advance(cold, T0 + 1000).state;
  assert.equal(inHome.act.kind, 'stay');
  assert.equal(inHome.queue[0].a, 'think', 'his own plan waits behind the warm-up');
  const warm = advance({ ...cold, chill: 80, queue: [] }, T0 + 1000).state;
  assert.ok(['comfort', 'curiosity', 'social'].includes(warm.act.why), 'the softer instincts still work when he is warm');
});

test('with nothing to do it potters about: it moves and visits places instead of sitting', () => {
  let s = fresh();
  s.needs = { belly: 75, rest: 75, social: 75, curiosity: 75, comfort: 75 };
  const kinds = new Set();
  const spots = new Set();
  for (let i = 1; i <= 90; i++) {
    const r = advance(s, T0 + i * MIN);
    s = r.state;
    s.needs = { belly: 75, rest: 75, social: 75, curiosity: 75, comfort: 75 }; // keep it content so the autopilot potters
    for (const e of r.events) kinds.add(e.kind);
    spots.add(`${Math.round(s.pos.x)},${Math.round(s.pos.z)}`);
  }
  assert.ok(kinds.has('amble'), 'it ambles');
  assert.ok(spots.size >= 8, `it covered ground (${spots.size} spots)`);
});

test('while waiting or thinking it sits still where it is, with no hopping about', () => {
  for (const q of [{ a: 'wait', minutes: 4 }, { a: 'think', text: 'hmm' }]) {
    const s = fresh();
    s.queue = [q];
    const a = advance(s, T0 + 1000).state;
    const seg = a.act.segs.find((g) => g.k !== 'walk') || a.act.segs[0];
    const home = { x: seg.at.x, z: seg.at.z };
    for (let t = seg.start + 500; t < seg.end - 500; t += 500) {
      const p = pose(a, t);
      if (p.mode === 'walk') continue; // the walk there, before the sitting begins
      assert.ok(Math.hypot(p.x - home.x, p.z - home.z) < 0.01, 'it stays where it sat down');
      assert.notEqual(p.mode, 'walk');
    }
  }
});

test('mannerisms are decided by the clock: same for everyone, and they come and go', () => {
  const s = fresh(); s.needs = { ...s.needs, belly: 30 };
  s.queue = [{ a: 'use', place: 'bugpatch' }];
  const a = advance(s, T0 + 3 * MIN).state;
  const kinds = new Set();
  let some = 0, none = 0;
  for (let t = T0 + 3 * MIN; t < T0 + 9 * MIN; t += 400) {
    const p = pose(a, t), q = pose(structuredClone(a), t);
    assert.deepEqual(p.fidget, q.fidget);
    if (p.fidget) { some++; kinds.add(p.fidget.kind); assert.ok(p.fidget.u >= 0 && p.fidget.u <= 1); } else none++;
  }
  assert.ok(some > 10 && none > some, 'now and then, not constantly');
  assert.ok(kinds.has('snap'), 'eating at the bug patch includes the tongue flick');
  for (const k of kinds) assert.ok(['snap', 'hop', 'look', 'croak'].includes(k), `${k} suits eating`);
});

test('a tired frog yawns and a sleeping one does not fidget', () => {
  const s = fresh();
  s.queue = [{ a: 'wait', minutes: 10 }];
  const a = advance(s, T0 + 30000).state; a.needs.rest = 5;
  let yawned = false;
  for (let sd = 1; sd < 12; sd++) for (let t = T0 + 30000; t < T0 + 5 * MIN; t += 400) if (pose({ ...a, seed: sd }, t).fidget?.kind === 'yawn') yawned = true;
  assert.ok(yawned);
  const night = Date.UTC(2026, 11, 18, 21, 20);
  const z = advance({ ...initialState(night - 3 * MIN, 1337, []), needs: { ...initialState(night).needs, rest: 15 } }, night);
  assert.equal(pose(z.state, night).fidget, null);
  assert.equal(pose(z.state, night).sleeping, true);
});

test('visitors come from the clock: same for everyone, never more than an hour or so, and some slots are empty', () => {
  const seed = 1337;
  let seen = 0, empty = 0;
  for (let t = T0; t < T0 + 5 * DAY; t += 10 * MIN) {
    const v = visitorAt(t, seed);
    if (!v) { empty++; continue; }
    seen++;
    assert.deepEqual(v, visitorAt(t + 1000 < v.end ? t + 1000 : t, seed));
    assert.ok(v.end - v.start >= 18 * MIN && v.end - v.start <= 70 * MIN);
    assert.ok(Math.hypot(v.x, v.z) >= 3.4 && Math.hypot(v.x, v.z) <= 12.6 * 1.2);
  }
  assert.ok(seen > 20 && empty > 20, `${seen} present, ${empty} empty`);
});

test('a lonely frog goes to say hello to a visitor, once, and it helps its social need', () => {
  const seed = 1337;
  let t = T0;
  while (!visitorAt(t + 10 * MIN, seed)) t += 10 * MIN;
  const t0 = t + 5 * MIN; // the visitor is already there
  assert.ok(visitorAt(t0, seed));
  const s = { ...initialState(t0, seed, []), needs: { belly: 90, rest: 90, social: 30, curiosity: 90, comfort: 90 } };
  s.cooldowns = { 'mailbox:mail': t0 + DAY };
  const a = advance(s, t0 + MIN);
  assert.equal(a.state.act && a.state.act.kind, 'greet');
  const done = advance(s, t0 + 12 * MIN);
  assert.ok(done.events.some((e) => /that has come by|good look at a beetle|chatting with the/.test(e.label || '')));
  assert.ok(done.state.needs.social > 45, `social ${done.state.needs.social}`);
  const id = visitorAt(t0, seed).id;
  assert.ok(done.state.cooldowns[`greet:${id}`] > t0, 'it will not greet the same visitor twice');
});

test('it can use the things it made: sit on a bench, find them by kind or name, with a cooldown', () => {
  const T0 = Date.UTC(2026, 11, 18, 9, 0, 0), s = { ...initialState(T0, 1337, []), things: [{ id: 'c1', kind: 'bench', name: 'Rest', x: 2, z: 1, at: T0 - 1000 }, { id: 'c2', kind: 'flower', name: 'Little Blue', x: -2, z: 1, at: T0 - 1000 }, { id: 'c3', kind: 'mound', name: 'Lump', x: 3, z: 3, at: T0 + DAY }] };
  s.needs = { belly: 90, rest: 30, social: 90, curiosity: 90, comfort: 40 };
  s.queue = [{ a: 'touch', thing: 'bench' }];
  const done = advance(s, T0 + 12 * MIN);
  assert.ok(done.events.some((e) => /sitting on the bench \(Rest\)/.test(e.label || '')), JSON.stringify(done.events.map((e) => e.label)));
  assert.ok(done.state.needs.rest > 40, `rest ${done.state.needs.rest}`);
  assert.ok(done.state.cooldowns['touch:c1'] > T0);
  // by name, and things that have not arrived yet are not there
  const t1 = { ...s, queue: [{ a: 'touch', thing: 'little blue' }] };
  assert.ok(advance(t1, T0 + 8 * MIN).events.some((e) => /smelling the flower/.test(e.label || '')));
  const t2 = { ...s, queue: [{ a: 'touch', thing: 'mound' }] };
  assert.ok(advance(t2, T0 + 5 * MIN).events.some((e) => e.kind === 'refused' || /nothing called/.test(e.text || e.label || '')));
});

test('skills grow from doing things, and the things it can make depend on skills and interests', () => {
  assert.equal(levelOf(0), 0); assert.equal(levelOf(8), 1); assert.equal(levelOf(60), 3);
  assert.equal(canMake('flower', []).ok, true, 'a flower is open from the start');
  assert.equal(canMake('library', []).ok, false, 'no interests, no skills');
  assert.equal(canMake('library', [{ name: 'old books and stories', xp: 60 }]).ok, true);
  assert.equal(canMake('library', [{ name: 'snails', xp: 60 }]).ok, false, 'a skill in something unrelated does not help');
  assert.equal(canMake('library', [{ name: 'books', xp: 5 }]).ok, false, 'an interest that has not been practised is not enough');
  assert.match(canMake('workshop', [{ name: 'puddles', xp: 90 }]).missing.join(' '), /interest in something to do with code/);
  assert.equal(canMake('bench', []).ok, false);
  assert.equal(canMake('bench', [{ name: 'snails', xp: 10 }]).ok, true, 'a simple marker can be made for any interest it is good at');
  // only real interests (strength 2 or more) are skills
  const list = skillList([{ name: 'Snails', strength: 3 }, { name: 'a passing thing', strength: 1 }, { name: 'snails', strength: 2 }], { snails: 9 }, { snails: 2 });
  assert.deepEqual(list.map((k) => [k.name, k.level]), [['Snails', 1]]);
  assert.equal(skillExtra([{ name: 'coding', mentions: 2 }], {}, 10).coding, 10);
  assert.equal(mentions('I found some puddles near the burrow', 'puddle hopping'), true);
  assert.equal(mentions('a quiet day', 'puddle hopping'), false);
  // doing something about an interest teaches it; doing something unrelated teaches nothing
  const base = initialState(T0, 1337, ['cafe']);
  const withInts = { ...base, needs: { ...base.needs, belly: 30 }, interests: [{ key: 'bug hunting', name: 'bug hunting' }, { key: 'poetry', name: 'poetry' }], queue: [{ a: 'use', place: 'bugpatch' }] };
  const r = advance(withInts, T0 + 15 * MIN);
  assert.ok((r.state.xp['bug hunting'] || 0) >= 1, JSON.stringify(r.state.xp));
  assert.equal(r.state.xp.poetry, undefined, 'eating bugs says nothing about poetry');
});

test('a plant is tended by touching it, and dead plants are not there to touch', () => {
  const s = { ...initialState(T0, 1337, []), things: [{ id: 'p1', kind: 'plant', name: 'Sprout', x: 1.5, z: 1, at: T0 - 1000, state: 'wilting' }, { id: 'p2', kind: 'plant', name: 'Gone', x: -1.5, z: 1, at: T0 - 1000, state: 'dead' }] };
  s.queue = [{ a: 'touch', thing: 'plant' }];
  const r = advance(s, T0 + 8 * MIN);
  assert.ok(r.events.some((e) => /watering the wilting plant \(Sprout\)/.test(e.label || '')), JSON.stringify(r.events.map((e) => e.label)));
  assert.ok(r.state.tended.p1 > T0);
  assert.ok(!r.state.tended.p2);
});

test('writing its own sounds is earned from an interest about sound, and bad recipes are explained', async () => {
  const { canUnlock } = await import('../docs/life.js');
  const snd = await import('../docs/sound.js');
  const wake = await import('./wake.mjs');
  assert.equal(canUnlock('sound', []).ok, false);
  assert.equal(canUnlock('sound', [{ name: 'rain frog calls', xp: 5 }]).ok, false, 'not practised enough');
  assert.equal(canUnlock('sound', [{ name: 'rain frog calls', xp: 10 }]).ok, true, 'level 1 is enough to start');
  assert.equal(canUnlock('sound', [{ name: 'snails', xp: 90 }]).ok, false, 'a skill about something else does not count');
  // the file is locked until then, and the player cannot be touched
  assert.match(wake.checkPath('docs/sounds.json', ['cafe'], 3, []), /locked until/);
  assert.equal(wake.checkPath('docs/sounds.json', ['cafe'], 3, [{ name: 'songs', xp: 10 }]), null);
  assert.match(wake.checkPath('docs/sound.js', ['cafe'], 3, [{ name: 'songs', xp: 30 }]), /cannot be changed/);
  assert.match(wake.checkPath('docs/flies.js', ['cafe'], 3, []), /cannot be changed/);
  assert.match(wake.checkPath('docs/workshop.js', ['cafe'], 3, []), /cannot be changed/);
  assert.match(wake.checkPath('docs/radio.js', ['cafe'], 3, []), /cannot be changed/);
  // recipes: good ones pass, bad ones say why
  const good = { on: { say: 'croak' }, sounds: { croak: { notes: [{ wave: 'sine', from: 180, to: 300, dur: 0.25, gain: 0.6, trill: 14 }] } } };
  assert.deepEqual(snd.check(good), []);
  assert.equal(wake.checkContent('docs/sounds.json', JSON.stringify(good)), null);
  assert.match(wake.checkContent('docs/sounds.json', JSON.stringify({ sounds: { a: { notes: [{ wave: 'sine', from: 99999, dur: 1 }] } } })), /between 20 and 6000/);
  assert.match(wake.checkContent('docs/sounds.json', JSON.stringify({ on: { say: 'nope' }, sounds: {} })), /not one of your sounds/);
  assert.match(snd.check({ sounds: { a: { notes: [{ wave: 'laser', from: 200, dur: 1 }] } } }).join(' '), /wave must be one of/);
  // what it can write grows with its sound skill
  const croak = { on: {}, sounds: { croak: { notes: [{ wave: 'sine', from: 180, to: 300, dur: 0.25, trill: 14 }] } } };
  assert.match(snd.check(croak, 1).join(' '), /trill/, 'a trilling croak comes with better skill');
  assert.deepEqual(snd.check(croak, 3), []);
  assert.match(snd.check({ sounds: { a: { notes: [{ wave: 'noise', dur: 0.2 }] } } }, 2).join(' '), /only use sine and triangle/);
  assert.match(snd.check({ sounds: { a: { notes: [1, 2, 3].map(() => ({ wave: 'sine', from: 300, dur: 0.1 })) } } }, 1).join(' '), /2 notes/);
  assert.equal(wake.checkContent('docs/sounds.json', JSON.stringify(croak), 40000, [{ name: 'songs', xp: 10 }]) === null, false, 'level 1 cannot trill yet');
  assert.equal(wake.checkContent('docs/sounds.json', JSON.stringify(croak), 40000, [{ name: 'songs', xp: 55 }]), null);
  assert.ok(snd.FIRST_CALL.sounds.peep && snd.FIRST_CALL.on.say === 'peep', 'it is born able to peep');
  // playing is always clamped, whatever the file says
  const c = snd.clean({ on: { say: 'a' }, sounds: { a: { notes: [{ wave: 'sine', from: 5, dur: 99, gain: 50, trill: 999 }] } } });
  assert.deepEqual([c.sounds.a.notes[0].from, c.sounds.a.notes[0].dur, c.sounds.a.notes[0].gain, c.sounds.a.notes[0].trill], [20, 3, 1, 40]);
});

test('Quill goes to the radio only along with Mizzle: he joins most listens and never sits there on his own', () => {
  const R = PLACES.radio; let on = 0, alone = 0, joined = 0;
  for (let i = 0; i < 300; i++) {
    const tt = Date.UTC(2026, 11, 19, 10, 0, 0) + i * 6 * 60000;
    if (quillAt(tt, 1337).radio) alone++;
    const w = quillAt(tt, 1337, { frogListens: true });
    if (w.radio) { joined++; assert.ok(Math.hypot(w.x - R.x, w.z - R.z) < 2.2); assert.equal(w.mode, 'sit'); }
    on++;
  }
  assert.equal(alone, 0, 'never alone at the radio');
  assert.ok(joined > on * 0.45 && joined < on, `joined ${joined}/${on}`);
});

test('near-duplicate interests are one skill, and where a lookup came from is not part of the name', () => {
  const ints = ['rain frog calls', 'youtube: rain frog call recording', 'rain frogs', 'Strawberry rain frog calls', 'sounds: rain frog call', 'sounds', 'calls', 'soul'].map((name) => ({ name, strength: 3 }));
  const xp = { 'rain frog calls': 200, 'youtube rain frog call recording': 190, 'rain frogs': 185, 'sounds rain frog call': 181, sounds: 185, calls: 60, soul: 30 };
  const list = skillList(ints, xp, {});
  assert.deepEqual(list.map((k) => k.name), ['rain frog calls', 'sounds', 'calls', 'soul']);
  assert.equal(list[0].level, 5);
  assert.deepEqual(skillList([{ name: 'youtube: snails', strength: 3 }], { 'youtube snails': 30 }, {}).map((k) => [k.name, k.level]), [['snails', 2]]);
});

test('walking somewhere is never "too often": only repeating the same use is', () => {
  const s = initialState(1_000_000);
  s.recent = ['go', 'use:radio', 'go', 'use:hill', 'go', 'go'];
  assert.equal(refusal(s, { a: 'go', place: 'hill' }), null);
  s.recent = ['use:radio', 'use:hill', 'use:radio', 'use:radio', 'use:radio', 'go'];
  assert.match(refusal(s, { a: 'use', place: 'radio' }) || '', /too often/);
});

test('going to the internet cafe is using it, unless it is closed to him', () => {
  const run = (ab, place) => { const s = fresh(ab); s.queue = [{ a: 'go', place }]; return advance(s, T0 + 3 * MIN).events[0]; };
  const open = run(['cafe'], 'cafe');
  assert.equal(open.kind, 'use'); assert.match(JSON.stringify(open), /looking things up/);
  const closed = run([], 'cafe');
  assert.equal(closed.kind, 'go'); assert.match(JSON.stringify(closed), /having a look around/);
  assert.equal(run(['cafe'], 'hill').kind, 'go');
});

test('the cafe is a building with a door: he walks in and out through it, never through a wall', () => {
  const inside = (p) => inCafe(p, 0);
  const frontOfDoor = CAFE.doorOut, behindDoor = CAFE.doorIn;
  assert.ok(!inside(frontOfDoor) && inside(behindDoor), 'door points are outside and inside');
  assert.ok(inside(CAFE.pc) && inside(CAFE.nook), 'the desk and the nook are inside');
  // the straight line from outside to the desk would cross a wall; the plan goes through the door first
  const s = fresh(['cafe']); s.queue = [{ a: 'go', place: 'cafe' }];
  const act = advance(s, T0 + 3 * MIN);
  const walks = (act.state.act?.segs || []).filter((g) => g.k === 'walk');
  assert.ok(walks.length >= 2, 'more than one leg: via the door');
  const legIn = walks.find((g) => Math.hypot(g.to.x - CAFE.doorIn.x, g.to.z - CAFE.doorIn.z) < 0.05);
  assert.ok(legIn, 'one leg ends just inside the door');
  const first = walks.find((g) => Math.hypot(g.to.x - CAFE.doorOut.x, g.to.z - CAFE.doorOut.z) < 0.05);
  assert.ok(first, 'and one ends at the door outside');
  // every leg that starts outside and ends inside goes through the door gap
  for (const g of walks) if (!inside(g.from) && inside(g.to)) assert.ok(Math.abs(CAFE.local(g.from).x) < CAFE.door + 0.01, 'enters at the door');
});

test('the reading nook is for reading a book, and needs the library', () => {
  const run = (ab) => { const s = fresh(ab); s.queue = [{ a: 'go', place: 'nook' }]; return advance(s, T0 + 3 * MIN).events[0]; };
  const open = run(['cafe', 'library']);
  assert.equal(open.kind, 'use'); assert.match(JSON.stringify(open), /reading a book in the cafe/);
  const closed = run(['cafe']);
  assert.equal(closed.kind, 'go');
});

test('what he can see: direction and distance from where he stands and faces, inside and out', async () => {
  const { lookAround, side, far } = await import('./sight.mjs');
  const { daylight } = await import('../docs/life.js');
  let day = T0; while (daylight(day) < 0.99) day += 20 * MIN;
  assert.equal(side(0), 'straight ahead'); assert.equal(side(50), 'ahead to your right'); assert.equal(side(-90), 'off to your left'); assert.equal(side(175), 'behind you');
  assert.equal(far(0.5), 'right beside you'); assert.equal(far(9), 'a long way off');
  // standing at the door of the cafe facing the desk: the desk is ahead, the doorway behind, no talk of what anything is for
  const s = fresh(['cafe']);
  s.pos = { ...CAFE.pc }; s.yaw = Math.atan2(CAFE.pc.x - CAFE.doorIn.x, CAFE.pc.z - CAFE.doorIn.z);
  s.act = null;
  const inside = lookAround(s, null, day);
  assert.match(inside, /You are inside the cafe/);
  assert.match(inside, /doorway, behind you/);
  assert.doesNotMatch(inside, /look things up|restores|helps|unlock/i);
  // out on the grass facing the hill: the hill is ahead
  const t = fresh(['cafe']);
  t.pos = { x: 0, z: 1.2 }; t.yaw = Math.atan2(PLACES.hill.x - t.pos.x, PLACES.hill.z - t.pos.z); t.act = null;
  const outside = lookAround(t, null, day);
  assert.match(outside, /a round green hill, straight ahead/);
  assert.doesNotMatch(outside, /You are inside the cafe/);
});

test('pictures: four ways round, a close look at what he made; words kept per picture; read back as seeing', async () => {
  const { viewList, parseDescriptions } = await import('./snap.mjs');
  const { seenText } = await import('./sight.mjs');
  const now = T0;
  const views = viewList({ x: 1, z: 2, yaw: 0.5 }, [{ id: 'c1', kind: 'bench', name: 'low bench', x: -2, z: 1 }, { kind: 'hut', x: 3, z: 3, at: now + 1e6 }], now);
  assert.deepEqual(views.map((v) => v.id), ['ahead', 'to your right', 'behind you', 'to your left', 'made:low bench']);
  assert.match(views[0].q, /shot=eye&x=1\.00&z=2\.00&yaw=0\.500/);
  assert.match(views[1].q, /yaw=-1\.071/);
  assert.match(views[4].q, /shot=focus/);
  const said = parseDescriptions('### 1\nA wide green slope with a hut far off.\n### 2\nTall trees.\n### 5\nA flat wooden board on two stumps.\n### 9\nignored', views);
  assert.equal(said.ahead, 'A wide green slope with a hut far off.');
  assert.equal(said['made:low bench'], 'A flat wooden board on two stumps.');
  assert.equal(Object.keys(said).length, 3);
  const file = { at: now - 40 * 60000, inCafe: false, near: 'the hill', views: { ahead: 'A green slope.', above: 'A round island.' }, made: [{ kind: 'bench', name: 'low bench', text: 'A board on stumps.' }] };
  const text = seenText(file, now);
  assert.match(text, /40 minutes ago, near the hill/);
  assert.match(text, /- ahead: A green slope\./);
  assert.ok(!/A round island/.test(text), 'he has never seen it from above');
  assert.match(text, /your bench "low bench", close up: A board on stumps\./);
  assert.equal(seenText(file, now + 20 * 3600_000), '', 'old pictures are not offered');
  assert.equal(seenText(null, now), '');
});

test('a working drum can be played with a chosen rhythm; one with no skin cannot', () => {
  const parts = (mats) => ({ parts: mats.map((m) => ({ mat: m, size: [0.3, 0.3, 0.3] })) });
  const good = { id: 'd1', kind: 'own', name: 'clay drum', desc: 'a clay pot with a rawhide skin laced on with cord', x: 2, z: 2, mats: ['clay', 'rawhide', 'cord'], model: parts(['clay', 'rawhide', 'cord']) };
  const bare = { id: 'd2', kind: 'own', name: 'clay drum', desc: 'a hollow clay pot', x: 3, z: 3, mats: ['clay'], model: parts(['clay']) };
  assert.equal(playable(good), true);
  assert.equal(playable(bare), false);
  assert.equal(cleanPattern('x.X o-x!!'), 'x.X.o.x');
  const s = fresh();
  s.things = [good, bare];
  assert.match(String(refusal(s, { a: 'touch', thing: 'd2', pattern: 'x.x' }, s.t) || ''), /no real sound/);
  assert.equal(refusal(s, { a: 'touch', thing: 'd1', pattern: 'x.x' }, s.t), null);
});

test('every file in docs/ is either protected from him or deliberately writable (so a new module cannot be forgotten)', async () => {
  const fs = await import('node:fs');
  const wake = await import('./wake.mjs');
  const WRITABLE = new Set(['docs/world.js', 'docs/ui.js', 'docs/index.html', 'docs/sounds.json', 'docs/things.json']); // core files unlock with an ability; sounds.json with a skill
  const files = fs.readdirSync(new URL('../docs/', import.meta.url)).filter((f) => /\.(js|css|json|html|md|txt|svg)$/.test(f));
  const open = files.map((f) => `docs/${f}`).filter((p) => !p.startsWith('docs/memory') && !WRITABLE.has(p) && wake.checkPath(p) === null);
  assert.deepEqual(open, [], `these files can be changed by the frog but are not on the writable list: ${open.join(', ')}`);
});

test('hungry, he eats in more than one place, and starving he goes for what fills him', () => {
  const eaten = {}; let s = fresh(), t = T0;
  for (let i = 0; i < 40; i++) { s = { ...s, act: null, queue: [], cooldowns: {}, needs: { belly: 25, rest: 80, social: 80, curiosity: 80, comfort: 80 } }; t += 50 * MIN; s.t = t - MIN; if (sleepy(s)) continue; const r = advance(s, t); s = r.state; const e = r.events.find((x) => x.kind === 'use'); if (e) eaten[e.place] = (eaten[e.place] || 0) + 1; }
  assert.ok(Object.keys(eaten).length >= 3, JSON.stringify(eaten)); assert.ok(Math.max(...Object.values(eaten)) < 25, JSON.stringify(eaten));
  s = { ...fresh(), taste: { bugpatch: -6 }, needs: { ...s.needs, belly: 4 }, t: T0 + 20 * MIN };
  assert.equal(advance(s, s.t + MIN).events.find((x) => x.kind === 'use').place, 'bugpatch');
});

test('from the hill he sees by day which way things lie and that the ridge is higher, from the ridge that only the mountain is, and in the dark neither', async () => {
  const life = await import('../docs/life.js');
  const { lookAround } = await import('./sight.mjs'), day = Date.parse('2026-12-27T03:00:00Z'), night = Date.parse('2026-12-27T00:10:00Z');
  const at = (p, now, found, kind = 'clear') => lookAround({ ...life.initialState(now, 7), pos: p, found, weather: { kind } }, null, now), hill = life.standAt('hill'), ridge = life.standAt('ridge');
  const known = at(hill, day, ['ridge']); assert.match(known, /the high ridge to the west stands much higher than you do here/); assert.match(known, /the burrow to the north-west/); assert.match(known, /the workshop to the west/);
  assert.match(at(hill, day, []), /a high back of bare rock.* to the west stands much higher/); assert.ok(!/high ridge/.test(at(hill, day, []))); assert.ok(!/heath|wide water|heather/.test(at(hill, day, [])));
  assert.match(at(ridge, day, ['ridge']), /a great grey mountain, all bare rock, to the north stands far higher/); assert.match(at(ridge, day, ['ridge']), /a narrow path that starts up the side/); assert.match(at(hill, day, ['ridge'], 'rain'), /its top gone in the cloud/); assert.ok(!/high peak/.test(at(hill, day, ['ridge'])));
  assert.match(at(hill, night, ['ridge']), /dark, and you cannot make out how the land lies/); assert.ok(!/stands much higher/.test(at(hill, night, ['ridge'])));
  assert.match(at(hill, day, ['ridge'], 'fog'), /except fog/); assert.ok(!/up high/.test(at({ x: 1, z: 2 }, day, ['ridge'])));
});


test('burrow-mouth status and weather words describe actual snow during a cold storm', async () => {
  const life = await import('../docs/life.js');
  const s = fresh(), cold = { kind: 'storm', tempC: -1, windKmh: 38 }, warm = { ...cold, tempC: 5 };
  s.weather = cold;
  assert.match(life.stayPlan(s, 'door').doing, /watching the snow/);
  assert.match(life.weatherSentence(cold), /snowstorm/);
  assert.match(life.stayPlan({ ...s, weather: { kind: 'snow', tempC: -1 } }, 'door').doing, /watching the snow/);
  assert.match(life.stayPlan({ ...s, weather: warm }, 'door').doing, /watching the rain/);
  assert.match(life.weatherSentence(warm), /stormy/);
  s.act = { kind: 'stay', segs: [{ k: 'do', start: T0, end: T0 + MIN, at: { ...s.pos }, use: 'stay', what: 'door', doing: 'sitting in the mouth of the burrow, watching the rain' }] };
  assert.match(life.pose(s, T0 + 1).label, /watching the snow/);
  s.weather = warm;
  assert.match(life.pose(s, T0 + 1).label, /watching the rain/);
  s.weather = { kind: 'clear', tempC: 5 };
  assert.match(life.pose(s, T0 + 1).label, /looking out/);
});
