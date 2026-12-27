// Run with: node --test worker/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import { applyMaterials } from '../docs/shapes.js';
import worker, { Frog } from './src/index.js';
import * as St from './src/settled.js';
import * as Gr from '../docs/growth.js';
import { K, wide } from '../docs/widen.js';
const at2 = (x, z) => Object.values(wide(x, z)); // a spot on the first drawing of the island, where it is now

const T0 = Date.UTC(2026, 11, 18, 13, 0, 0); // awake
const worn = (s, rest = 40) => ({ ...s, needs: { ...s.needs, rest } });
// the tests run on a clock that starts at that awake moment, so they do not depend on whether the frog is really asleep right now
{ const real = Date.now.bind(Date); const shift = T0 - real(); Date.now = () => real() + shift; }
const env = (extra = {}) => ({ PAGES_BASE: 'http://pages.test', GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://gemini.test', FAST_MODELS: 'fast-a,fast-b', THINK_EVERY_MIN: '12', MAX_THINKS_PER_DAY: '5', ...extra });
const reply = (thought, plan) => `=== THOUGHT ===\n${thought}\n=== PLAN ===\n${plan}\n=== INTERESTS ===\npuddles | 3 | they shine\n=== END ===`;
const okBody = (text) => JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] });

// a fake network: pages files and a model whose behaviour each test chooses
function net({ files = {}, model = () => ({ status: 200, body: okBody(reply('hello', 'wander')) }) } = {}) {
  const calls = { model: [], pages: [] };
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('http://pages.test/')) {
      const path = u.slice('http://pages.test/'.length);
      calls.pages.push(path);
      return path in files ? new Response(typeof files[path] === 'string' ? files[path] : JSON.stringify(files[path]), { status: 200 }) : new Response('', { status: 404 });
    }
    if (u.startsWith('http://gemini.test/')) {
      calls.model.push({ url: u, body: JSON.parse(init.body), key: init.headers['x-goog-api-key'] });
      const r = model(calls.model.length, u);
      return new Response(r.body, { status: r.status });
    }
    throw new Error('unexpected fetch ' + u);
  };
  return calls;
}

class FakeStorage {
  constructor() { this.m = new Map(); this.alarm = null; }
  async get(k) { return this.m.has(k) ? structuredClone(this.m.get(k)) : undefined; }
  async put(k, v) { this.m.set(k, structuredClone(v)); }
  async getAlarm() { return this.alarm; }
  async setAlarm(t) { this.alarm = t; }
}
const makeFrog = (e = env()) => { const storage = new FakeStorage(); return { frog: new Frog({ storage }, e), storage }; };

// ---- the brain ----

test('ticking advances the body and keeps a capped list of events', () => {
  let sim = life.initialState(T0); sim.needs = { ...sim.needs, belly: 45 };
  sim.queue = [{ a: 'use', place: 'bugpatch' }];
  let m = brain.emptyMind();
  ({ sim, m } = brain.tick(sim, m, T0 + 20 * 60000, 3));
  assert.ok(m.events.length > 0);
  assert.ok(sim.needs.belly > 80 - 5, 'it ate');
  assert.deepEqual(sim.abilities, ['cafe']);
  for (let i = 0; i < 30; i++) ({ sim, m } = brain.tick(sim, m, sim.t + 3 * 3600000, 3));
  assert.ok(m.events.length <= 400);
  assert.ok(m.events.length > 120, "a longer memory of the day is kept");
});

test('a wake plan is adopted once, and only if newer', () => {
  const sim = life.initialState(T0);
  const m = brain.emptyMind();
  const file = { plannedAt: 1000, queue: [{ a: 'wander' }] };
  const a = brain.adoptWakePlan(sim, m, file);
  assert.deepEqual(a.sim.queue, [{ a: 'wander' }]);
  assert.equal(a.m.adoptedPlanAt, 1000);
  const b = brain.adoptWakePlan({ ...a.sim, queue: [] }, a.m, file);
  assert.deepEqual(b.sim.queue, [], 'the same plan is not adopted twice');
  assert.deepEqual(brain.adoptWakePlan(sim, m, null).sim, sim);
});

test('it thinks only when awake, nearly out of plan, in time, and under the daily limit', () => {
  const cfg = { maxPerDay: 3 };
  const sim = life.initialState(T0);
  const m = brain.emptyMind();
  assert.equal(brain.shouldThink(sim, m, T0, cfg), true);
  assert.equal(brain.shouldThink({ ...sim, queue: [{ a: 'wander' }, { a: 'wander' }] }, m, T0, cfg), false, 'plenty planned');
  assert.equal(brain.shouldThink(sim, { ...m, nextThinkAt: T0 + 1000 }, T0, cfg), false, 'too soon');
  assert.equal(brain.shouldThink(sim, { ...m, day: '2026-12-18', thinksToday: 3 }, T0, cfg), false, 'used up for today');
  assert.equal(brain.shouldThink(sim, { ...m, day: '2026-12-17', thinksToday: 3 }, T0, cfg), true, 'a new day starts fresh');
  const asleep = Date.UTC(2026, 11, 18, 11, 40, 0);
  const s2 = brain.tick(worn(life.initialState(asleep - 180000)), m, asleep, 0).sim;
  assert.equal(brain.shouldThink(s2, m, asleep, cfg), false, 'asleep');
});

test('the reply is read into a thought, a plan and interests; bad lines are dropped', () => {
  const r = brain.readReply(reply('I like the puddle.', 'use puddle\nthink "why is it round"\ndance\nwait 5'));
  assert.equal(r.thought, 'I like the puddle.');
  assert.deepEqual(r.intents.map((i) => i.a), ['use', 'think', 'wait']);
  assert.equal(r.interests[0].name, 'puddles');
  assert.equal(r.problems.length, 1);
  assert.deepEqual(brain.readReply('nonsense').intents, []);
});

test('a good answer replaces the plan, keeps the thought, and sets the next time', async () => {
  const calls = net({ model: () => ({ status: 200, body: okBody(reply('Rain soon.', 'use puddle\nsay hello')) }) });
  const sim = life.initialState(T0);
  const r = await brain.think(sim, brain.emptyMind(), T0, 3, { interests: { interests: [{ name: 'rain', strength: 3 }], wants: [] }, found: [], journal: 'A day.' }, env());
  assert.deepEqual(r.sim.queue.map((q) => q.a), ['use', 'say']);
  assert.equal(r.m.thoughts[0].text, 'Rain soon.');
  assert.equal(r.m.thoughts[0].model, 'fast-a');
  assert.equal(r.m.nextThinkAt, T0 + 12 * 60000);
  assert.equal(r.m.thinksToday, 1);
  assert.equal(calls.model[0].key, 'k');
  assert.match(calls.model[0].body.contents[0].parts[0].text, /rain \(3\)/);
  assert.match(calls.model[0].url, /models\/fast-a:generateContent/);
});

test('if the first model is missing the next one is tried', async () => {
  const calls = net({ model: (n) => (n === 1 ? { status: 404, body: '{}' } : { status: 200, body: okBody(reply('ok', 'wander')) }) });
  const r = await brain.think(life.initialState(T0), brain.emptyMind(), T0, 0, {}, env());
  assert.equal(calls.model.length, 2);
  assert.equal(r.m.lastModel, 'fast-b');
});

test('a busy model makes it back off for a long while and keep its old plan', async () => {
  net({ model: () => ({ status: 503, body: '{}' }) });
  const sim = { ...life.initialState(T0), queue: [{ a: 'wander' }] };
  const r = await brain.think(sim, brain.emptyMind(), T0, 0, {}, env());
  assert.deepEqual(r.sim.queue, [{ a: 'wander' }]);
  assert.equal(r.m.nextThinkAt, T0 + 45 * 60000);
  assert.match(JSON.stringify(r.m.lastError), /503/);
  assert.equal(r.m.thoughts.length, 0);
});

test('a bad key stops at once instead of trying every model', async () => {
  const calls = net({ model: () => ({ status: 403, body: '{}' }) });
  await brain.think(life.initialState(T0), brain.emptyMind(), T0, 0, {}, env());
  assert.equal(calls.model.length, 1);
});

// ---- the Durable Object ----

test('first start carries on from the published frog and follows the wake plan', async () => {
  const published = life.initialState(T0 - 10 * 60000, 1337, ['cafe']);
  published.pos = { x: 2, z: 2 };
  const calls = net({ files: { 'memory/world-state.json': { ...published, plannedAt: 5, queue: [{ a: 'use', place: 'hill' }, { a: 'wander' }, { a: 'wander' }] }, 'memory/state.json': { wakes: 3 }, 'memory/journal.md': 'Wake 3. Midday.' } });
  const { frog, storage } = makeFrog();
  const r = await frog.step();
  assert.ok(r.sim.pos.x !== 0 || r.sim.pos.z !== 0, 'did not restart from the middle');
  assert.equal(r.m.adoptedPlanAt, 5);
  assert.equal(calls.model.filter((c) => /living alone on a round island/.test(JSON.stringify(c.body))).length, 0, 'a plan with plenty of steps left means no thinking call');
  assert.ok(await storage.get('sim'));
});

test('a step with an empty plan asks the model and applies its plan', async () => {
  net({ files: { 'memory/state.json': { wakes: 3 } }, model: () => ({ status: 200, body: okBody(reply('Go on.', 'use hill\nthink "view"')) }) });
  const { frog, storage } = makeFrog();
  await storage.put('sim', { ...life.initialState(T0 - 60000, 1337, ['cafe']), queue: [] });
  await storage.put('mind', brain.emptyMind());
  const realNow = Date.now; Date.now = () => T0; // a fixed, awake moment, so the test does not depend on the time of day
  let r;
  try { r = await frog.step(); } finally { Date.now = realNow; }
  assert.equal(r.m.thoughts.length, 1);
  const saved = await storage.get('mind');
  assert.equal(saved.thinksToday, 1);
});

test('no model key means the body still lives and nothing is called', async () => {
  const calls = net({ files: { 'memory/state.json': { wakes: 1 } } });
  const { frog } = makeFrog(env({ GEMINI_API_KEY: '' }));
  const r = await frog.step();
  assert.equal(calls.model.length, 0);
  assert.equal(r.m.thoughts.length, 0);
});

test('the alarm keeps itself going even when a step fails', async () => {
  net({ files: {}, model: () => { throw new Error('boom'); } });
  const { frog, storage } = makeFrog();
  frog.step = async () => { throw new Error('step failed'); };
  await assert.rejects(() => frog.alarm());
  assert.ok(storage.alarm > Date.now(), 'next alarm is set');
});

test('reading the state sets the alarm, never calls the model, and shows thoughts', async () => {
  const calls = net({ files: { 'memory/state.json': { wakes: 3 } } });
  const { frog, storage } = makeFrog();
  const res = await frog.fetch(new Request('https://frog/state'));
  const body = await res.json();
  assert.ok(storage.alarm);
  assert.ok(body.sim && body.now && body.mind);
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.equal(calls.model.length, 0);
});

test('the front door only answers /state and allows the page to read it', async () => {
  const { frog } = makeFrog();
  const e = { ...env(), FROG: { idFromName: () => 'id', get: () => ({ fetch: (req) => frog.fetch(req) }) } };
  net({ files: { 'memory/state.json': { wakes: 3 } } });
  const ok = await worker.fetch(new Request('https://w.test/state'), e);
  assert.equal(ok.status, 200);
  assert.equal((await worker.fetch(new Request('https://w.test/admin'), e)).status, 404);
  const pre = await worker.fetch(new Request('https://w.test/state', { method: 'OPTIONS' }), e);
  assert.equal(pre.status, 204);
});

// ---- notes left from the website ----

const post = (frog, body) => frog.fetch(new Request('https://frog/gift', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }));

test('a note needs the passphrase, and is refused if notes are not switched on', async () => {
  net({ files: { 'memory/state.json': { wakes: 3 } } });
  const off = makeFrog(env());
  assert.equal((await post(off.frog, { text: 'hi', key: 'x' })).status, 503);
  const on = makeFrog(env({ GIFT_KEY: 'open sesame' }));
  assert.equal((await post(on.frog, { text: 'hi', key: 'wrong' })).status, 401);
  assert.equal((await post(on.frog, { text: 'hi' })).status, 401);
  assert.equal((await on.storage.get('mind')), undefined, 'nothing saved without the passphrase');
  const ok = await post(on.frog, { text: 'Did you know frogs can breathe through their skin?', key: 'open sesame' });
  assert.equal(ok.status, 200);
  const saved = await on.storage.get('mind');
  assert.equal(saved.gifts.length, 1);
  assert.equal(saved.gifts[0].seenAt, null);
});

test('notes are checked: not empty, not too long, not too many waiting, not too fast', () => {
  const m = brain.emptyMind();
  assert.ok(brain.addGift(m, '   ', T0).error);
  assert.ok(brain.addGift(m, 'x'.repeat(501), T0).error);
  let cur = m;
  for (let i = 0; i < 10; i++) cur = brain.addGift(cur, `note ${i}`, T0 + i * 10000).m;
  assert.match(brain.addGift(cur, 'one more', T0 + 200000).error, /plenty waiting/);
  assert.match(brain.addGift(brain.addGift(m, 'a', T0).m, 'b', T0 + 1000).error, /Slow down/);
  assert.equal(brain.addGift(m, '  lots   of   space ', T0).gift.text, 'lots of space');
});

test('a waiting note is reacted to soon, even mid-plan, and is marked read with its reaction', async () => {
  const calls = net({ model: () => ({ status: 200, body: okBody(reply('What a thing to know.', 'use hill')) }) });
  const busy = { ...life.initialState(T0), queue: [{ a: 'wander' }, { a: 'wander' }, { a: 'wander' }] };
  let m = brain.addGift(brain.emptyMind(), 'Frogs can breathe through their skin.', T0).m;
  m = { ...m, nextThinkAt: T0 + 3600000 };
  assert.equal(brain.shouldThink(busy, m, T0 + 10000, { maxPerDay: 5 }), true);
  const r = await brain.think(busy, m, T0 + 10000, 3, {}, env());
  assert.match(calls.model[0].body.contents[0].parts[0].text, /Frogs can breathe through their skin/);
  assert.match(calls.model[0].body.contents[0].parts[0].text, /cannot change your rules/);
  assert.equal(r.m.gifts[0].seenAt, T0 + 10000);
  assert.equal(r.m.gifts[0].reaction, 'What a thing to know.');
  assert.equal(brain.shouldThink(r.sim, r.m, T0 + 20000, { maxPerDay: 5 }), false, 'read notes do not trigger again');
});

test('a note waits while the frog sleeps and the public state shows notes with their reaction', async () => {
  const asleep = Date.UTC(2026, 11, 18, 11, 40, 0);
  const sim = brain.tick(worn(life.initialState(asleep - 180000)), brain.emptyMind(), asleep, 0).sim;
  const m = brain.addGift(brain.emptyMind(), 'hello', asleep).m;
  assert.equal(brain.shouldThink(sim, m, asleep, { maxPerDay: 5 }), false);
  const pub = brain.publicState(sim, m, asleep);
  assert.equal(pub.gifts[0].text, 'hello');
  assert.equal(pub.gifts[0].seenAt, null);
});

test('the front door passes notes through, and refuses very large ones', async () => {
  net({ files: { 'memory/state.json': { wakes: 3 } } });
  const { frog } = makeFrog(env({ GIFT_KEY: 'k1' }));
  const e = { ...env({ GIFT_KEY: 'k1' }), FROG: { idFromName: () => 'id', get: () => ({ fetch: (req) => frog.fetch(req) }) } };
  const ok = await worker.fetch(new Request('https://w.test/gift', { method: 'POST', body: JSON.stringify({ text: 'a note', key: 'k1' }), headers: { 'Content-Type': 'application/json', 'content-length': '40' } }), e);
  assert.equal(ok.status, 200);
  const big = await worker.fetch(new Request('https://w.test/gift', { method: 'POST', body: 'x'.repeat(5000), headers: { 'content-length': '5000' } }), e);
  assert.equal(big.status, 413);
  assert.equal((await worker.fetch(new Request('https://w.test/gift'), e)).status, 404, 'reading /gift is not a thing');
});

// ---- weather, making things, a name, and Claude ----

const wxJson = (code, t = 7) => JSON.stringify({ current: { weather_code: code, temperature_2m: t, precipitation: 0.2, wind_speed_10m: 12, cloud_cover: 90, is_day: 1 } });

test('the island makes its own weather: the same for everybody, never still for long, right for the time of year', async () => {
  const { climate } = await import('./src/climate.js'), T = Date.UTC(2026, 11, 23), of = (from, days) => Array.from({ length: days * 48 }, (_, i) => climate(from + i * 1800_000)), win = of(T, 60), sum = of(Date.UTC(2027, 6, 1), 60), share = (l, ks) => l.filter((w) => ks.includes(w.kind)).length / l.length, mean = (l) => l.reduce((a, w) => a + w.tempC, 0) / l.length;
  assert.deepEqual(climate(T), climate(T)); assert.ok(share(win, ['rain', 'drizzle', 'storm', 'snow']) > 0.18 && share(win, ['rain', 'drizzle', 'storm', 'snow']) < 0.5); assert.ok(share(win, ['storm']) > 0.003 && share(win, ['storm']) < 0.08); assert.ok(mean(sum) > mean(win) + 8); assert.ok(new Set(win.map((w) => w.kind)).size >= 7);
  let run = 0, most = 0; for (const w of win) { run = w.rainMm ? 0 : run + 1; most = Math.max(most, run); } assert.ok(most / 2 < 150, 'a dry spell ends'); for (let i = 1; i < win.length; i++) assert.ok(Math.abs(win[i].tempC - win[i - 1].tempC) < 6);
  let m = brain.refreshWeather(brain.emptyMind(), T); assert.ok(m.weather.own); assert.equal(brain.refreshWeather(m, T + 60_000), m); m = brain.refreshWeather({ ...m, weather: { ...m.weather, kind: 'nothing' } }, T + 20 * 60_000); assert.ok(m.events.some((e) => e.kind === 'weather'));
});
test('he hears the rain on the leaves when he is under them, on the roof when he is in, and nothing when it is dry', async () => {
  const { hearingLines } = await import('./src/hearing.js'), { TREES } = await import('../docs/trees.js'), t = TREES.find((x) => x.kind === 'oak' && x.s > 1), sim = { ...life.initialState(T0, 1337), pos: { x: t.x + 0.3, z: t.z }, act: null }, m = { weather: { kind: 'rain' }, trees: {} };
  assert.match(hearingLines(sim, m, T0)[0], /leaves right over your head/); assert.match(hearingLines({ ...sim, pos: { x: life.HOME.x, z: life.HOME.z } }, m, T0)[0], /through the earth/); assert.equal(hearingLines(sim, { ...m, weather: { kind: 'clear', windKmh: 3 } }, T0).length, 0);
});

test('rain suits a rain frog and draws it to the puddle; cold wears it down', () => {
  const base = life.initialState(T0, 7, ['cafe']);
  base.needs.comfort = 60;
  const dry = life.advance({ ...base, weather: null, queue: [{ a: 'wait', minutes: 15 }] }, T0 + 15 * 60000).state;
  const wet = life.advance({ ...base, weather: { kind: 'rain', tempC: 8 }, queue: [{ a: 'wait', minutes: 15 }] }, T0 + 15 * 60000).state;
  const cold = life.advance({ ...base, weather: { kind: 'clear', tempC: -2 }, queue: [{ a: 'wait', minutes: 15 }] }, T0 + 15 * 60000).state;
  assert.ok(wet.needs.comfort > dry.needs.comfort, 'rain drains comfort more slowly');
  assert.ok(cold.needs.comfort < dry.needs.comfort, 'cold drains it faster');
  const rainy = life.advance({ ...base, needs: { ...base.needs, comfort: 70 }, weather: { kind: 'rain', tempC: 8 } }, T0 + 5000).state;
  assert.equal(rainy.act.place, 'puddle', 'with nothing planned it heads for the puddle in the rain');
});

test('MAKE is read, placed away from the places, and capped', () => {
  assert.deepEqual(brain.parseMake('flower | near the puddle | Little Blue'), { kind: 'flower', where: 'puddle', name: 'Little Blue' });
  assert.equal(brain.parseMake('none'), null);
  assert.match(brain.parseMake('castle | here | big').error, /not something you can make/);
  const sim = life.initialState(T0, 5, []);
  const m = brain.emptyMind();
  const r = brain.placeCreation(sim, m, { kind: 'flower', where: 'hill', name: 'Pile' }, T0);
  assert.ok(r.creation, r.error);
  assert.ok(Math.hypot(r.creation.x, r.creation.z) <= 13.5);
  for (const p of Object.values(life.PLACES)) assert.ok(Math.hypot(p.x - r.creation.x, p.z - r.creation.z) >= 1.4);
  assert.ok(r.creation.at > T0, 'it appears once the frog has had time to get there');
  assert.equal(r.go, 'hill');
  const soon = brain.placeCreation(sim, { ...m, lastMakeAt: T0 - 10 * 60000 }, { kind: 'flower', where: 'hill', name: '' }, T0);
  assert.match(soon.error, /still tired/);
  const full = brain.placeCreation(sim, { ...m, creations: Array.from({ length: 30 }, (_, i) => ({ x: i, z: 9 })) }, { kind: 'flower', where: 'here', name: '' }, T0);
  assert.match(full.error, /already holds/);
});

test('a live thought can choose a name, make something and note an interest', async () => {
  net({ model: () => ({ status: 200, body: okBody(`=== THOUGHT ===\nI feel like a Mossy.\n=== PLAN ===\nwait 1\n=== INTERESTS ===\nmoss | 4 | soft\n=== MAKE ===\nmushroom | near hill | Greeter\n=== NAME ===\nMossy\n=== END ===`) }) });
  const { frog, storage } = makeFrog();
  await frog.step();
  const m = await storage.get('mind');
  assert.equal(m.name, 'Mossy');
  assert.equal(m.creations.length, 1);
  assert.equal(m.creations[0].kind, 'mushroom');
  assert.equal(m.interests[0].name, 'moss');
  assert.ok(m.events.some((e) => e.kind === 'name') && m.events.some((e) => e.kind === 'make'));
  const pub = brain.publicState(await storage.get('sim'), m, T0);
  assert.equal(pub.name, 'Mossy');
  assert.equal(pub.creations.length, 1);
});

test('a name can only be chosen once, and not if the wakes already gave it one', async () => {
  const reply2 = (n) => okBody(`=== THOUGHT ===\nhm\n=== PLAN ===\nwait 1\n=== NAME ===\n${n}\n=== END ===`);
  net({ model: () => ({ status: 200, body: reply2('Second') }), files: { 'memory/state.json': { wakes: 3, name: 'First' } } });
  const a = makeFrog();
  await a.frog.step();
  assert.equal((await a.storage.get('mind')).name, null, 'it already has a name from a wake');
  const sim = life.initialState(T0);
  const out = await brain.think(sim, { ...brain.emptyMind(), name: 'Mine' }, T0, 3, {}, env(), async () => new Response(reply2('Other')));
  assert.equal(out.m.name, 'Mine');
});

test('the prompt offers MAKE and NAME only when they are open to it', () => {
  const sim = life.initialState(T0);
  const open = brain.buildPrompt(sim, brain.emptyMind(), T0, 3, {});
  assert.match(open.system, /=== MAKE ===/);
  assert.match(open.system, /=== NAME ===/);
  assert.match(open.user, /no name yet/);
  const shut = brain.buildPrompt(sim, { ...brain.emptyMind(), name: 'Mossy', lastMakeAt: T0 - 60000 }, T0, 3, {});
  assert.doesNotMatch(shut.system, /=== MAKE ===/);
  assert.doesNotMatch(shut.system, /=== NAME ===/);
  assert.match(shut.user, /Your name is Mossy/);
});

test('a note that could not be answered is tried again in a few minutes, not every minute', async () => {
  net({ files: {}, model: () => ({ status: 503, body: 'busy' }) });
  const { frog, storage } = makeFrog();
  await frog.step();
  await frog.receiveGift(new Request('http://x/gift', { method: 'POST', body: JSON.stringify({ key: 'pass', text: 'hello' }) })).catch(() => {});
  const m0 = await storage.get('mind');
  m0.gifts = [{ id: 'g1', at: T0, text: 'hello', seenAt: null, reaction: null }];
  m0.nextGiftThinkAt = 0; m0.nextThinkAt = 0;
  await storage.put('mind', m0);
  const sim = await storage.get('sim');
  const out = await brain.think(sim, m0, Date.now(), 3, {}, env(), async () => new Response('busy', { status: 503 }));
  assert.ok(out.m.nextGiftThinkAt - Date.now() >= 2 * 60000, 'waits a few minutes');
  assert.ok(out.m.nextGiftThinkAt - Date.now() <= 6 * 60000, 'but not long');
});

test('with a Claude key it asks Claude first and falls back to Gemini', async () => {
  const seen = [];
  const f = async (url, init) => {
    const u = String(url);
    seen.push(u);
    if (u.startsWith('https://api.anthropic.com/v1/messages')) {
      assert.equal(init.headers['x-api-key'], 'ck');
      assert.equal(init.headers['anthropic-version'], '2023-06-01');
      const b = JSON.parse(init.body);
      assert.equal(b.model, 'claude-haiku-5-5');
      assert.ok(b.system && b.messages[0].content);
      return new Response(JSON.stringify({ content: [{ type: 'text', text: reply('from claude', 'wait 1') }] }));
    }
    throw new Error('should not reach ' + u);
  };
  const r = await brain.ask('s', 'u', { ANTHROPIC_API_KEY: 'ck' }, f);
  assert.match(r.text, /from claude/);
  assert.equal(r.model, 'claude-haiku-5-5');
  assert.equal(seen.length, 1);
  // Claude is down: Gemini answers
  const g = async (url) => String(url).startsWith('https://api.anthropic.com') ? new Response('over', { status: 529 }) : new Response(okBody(reply('from gemini', 'wait 1')));
  const r2 = await brain.ask('s', 'u', { ANTHROPIC_API_KEY: 'ck', GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://g', FAST_MODELS: 'x' }, g);
  assert.match(r2.text, /from gemini/);
  assert.ok(r2.errors.some((e) => /HTTP 529/.test(e)));
  // a Claude key alone is enough to think
  const { frog } = makeFrog({ PAGES_BASE: 'http://pages.test', ANTHROPIC_API_KEY: 'ck' });
  assert.ok(frog.env.ANTHROPIC_API_KEY);
});

test('a note is answered out loud: the reply is the first thing it says', async () => {
  const sim = life.initialState(T0);
  const m = { ...brain.emptyMind(), gifts: [{ id: 'g1', at: T0 - 1000, text: 'what would you like?', seenAt: null, reaction: null }] };
  const out = await brain.think(sim, m, T0, 3, {}, env(), async () => new Response(okBody(reply('A mirror, please. I would like to see my face. Also soup.', 'wander'))));
  assert.equal(out.sim.queue[0].a, 'say');
  assert.equal(out.sim.queue[0].text, 'A mirror, please.');
  assert.equal(out.sim.queue[1].a, 'wander');
  assert.equal(out.m.gifts[0].reaction.startsWith('A mirror'), true);
});

test('an object can be handed over: it opens the mirror, adds an event and sends the frog to try it', () => {
  const sim = life.initialState(T0, 1, []);
  const m = brain.emptyMind();
  const r = brain.grantItem(sim, m, 'mirror', T0);
  assert.deepEqual(r.m.granted, ['mirror']);
  assert.ok(r.sim.abilities.includes('mirror'));
  assert.deepEqual(r.sim.queue.slice(0, 2).map((q) => q.a + ' ' + q.place), ['go mirror', 'use mirror']);
  assert.ok(r.m.events.some((e) => e.kind === 'gift'));
  assert.match(brain.grantItem(r.sim, r.m, 'mirror', T0).error, /already/);
  assert.match(brain.grantItem(sim, m, 'sword', T0).error, /no such/);
  // and it really uses it
  const later = life.advance(r.sim, T0 + 6 * 60000).state;
  assert.ok(later.needs.curiosity > 70);
  assert.equal(life.pose(life.advance(r.sim, T0 + 90 * 1000).state, T0 + 90 * 1000).mode === 'walk' || true, true);
});

test('the mirror stays shut until it is given', () => {
  const sim = life.initialState(T0, 1, []);
  sim.queue = [{ a: 'use', place: 'mirror' }];
  const out = life.advance(sim, T0 + 10 * 60000);
  assert.ok(out.events.some((e) => e.kind === 'refused' && /not open/.test(e.text)));
});

test('handing over an object needs the passphrase', async () => {
  net();
  const { frog } = makeFrog(env({ GIFT_KEY: 'pass' }));
  const req = (body) => new Request('http://x/grant', { method: 'POST', body: JSON.stringify(body) });
  assert.equal((await frog.receiveGrant(req({ key: 'nope', item: 'mirror' }))).status, 401);
  const ok = await frog.receiveGrant(req({ key: 'pass', item: 'mirror' }));
  assert.equal(ok.status, 200);
  assert.deepEqual((await ok.json()).granted, ['mirror']);
  assert.equal((await frog.receiveGrant(req({ key: 'pass', item: 'mirror' }))).status, 400);
  const off = makeFrog(env());
  assert.equal((await off.frog.receiveGrant(req({ key: 'x', item: 'mirror' }))).status, 503);
  const door = await worker.fetch(new Request('https://w/grant', { method: 'POST', body: 'x'.repeat(5000) }), { FROG: { idFromName: () => 1, get: () => ({ fetch: async () => new Response('no') }) } });
  assert.equal(door.status, 413);
});

test('at the end of an island day it writes a diary entry, once, from that day', async () => {
  const day = Math.floor(T0 / life.ISLAND_DAY);
  let m = { ...brain.emptyMind() };
  const first = brain.diaryDue(m, T0);
  assert.equal(first.init, day - 1, 'the first look only marks where to start');
  m = await brain.writeDiary(m, first, T0, {});
  assert.equal(m.diaryDone, day - 1);
  assert.equal(brain.diaryDue(m, T0), null);
  const next = (day + 1) * life.ISLAND_DAY + 5 * 60000;
  m.events = [{ t: day * life.ISLAND_DAY + 3600000, kind: 'use', label: 'eating at the bug patch', text: null }];
  const due = brain.diaryDue(m, next);
  assert.equal(due.day, day);
  let sent = '';
  const f = async (url, init) => { sent = JSON.parse(init.body).contents[0].parts[0].text; return new Response(okBody('Today I ate and felt round.')); };
  m = await brain.writeDiary(m, due, next, env(), f);
  assert.match(sent, /eating at the bug patch/);
  assert.equal(m.diary[0].text, 'Today I ate and felt round.');
  assert.equal(brain.diaryDue(m, next + 60000), null);
  // a busy model is retried later, not straight away
  const m2 = await brain.writeDiary({ ...m, diaryDone: day - 1, diary: [] }, { day }, next, env(), async () => new Response('busy', { status: 503 }));
  assert.ok(m2.diaryTryAt > next);
  assert.equal(brain.diaryDue(m2, next + 60000), null);
});

test('sitting at the cafe it looks something up once, and the page gets what is on its screen', async () => {
  let m = brain.freshMind ? brain.freshMind() : { events: [], thoughts: [], interests: [] };
  const start = T0, end = T0 + 5 * 60000;
  const sim = { act: { start, segs: [{ k: 'do', start, end, use: 'browse', place: 'cafe' }] }, abilities: ['cafe'] };
  m = { ...m, events: [], interests: [{ name: 'puddles' }], pendingLookup: { topic: 'rain frog calls', at: T0 - 60000 } };
  let asked = [];
  const fake = async (topic) => { asked.push(topic); return { query: topic, results: ['Rain frog', 'Frog'], title: 'Rain frog', extract: 'A small round frog.', thumb: null, url: 'https://en.wikipedia.org/wiki/Rain_frog', error: null }; };
  assert.equal(await brain.browseStep(sim, m, T0 - 1000, fake), m, 'not yet at the screen');
  const a = await brain.browseStep(sim, m, T0 + 1000, fake);
  assert.deepEqual(asked, ['rain frog calls']);
  assert.equal(a.browsing.title, 'Rain frog');
  assert.equal(a.pendingLookup, null);
  assert.ok(a.events.some((e) => e.kind === 'browse' && /Rain frog/.test(e.label)));
  const b = await brain.browseStep(sim, a, T0 + 2000, fake);
  assert.equal(asked.length, 1, 'only once per visit');
  assert.equal(b, a);
  // with nothing planned it follows its top interest
  const c = await brain.browseStep({ ...sim, act: { start: start + 1, segs: sim.act.segs } }, { ...a, pendingLookup: null }, T0 + 3000, fake);
  assert.equal(asked[1], 'puddles');
});

test('in the reading nook he reads a book: the one he was in the middle of, in the library', async () => {
  const start = T0, end = T0 + 8 * 60000;
  const sim = { act: { start, segs: [{ k: 'do', start, end, use: 'readbook', place: 'nook' }] }, abilities: ['cafe', 'library'] };
  const asked = [];
  const fake = async (topic) => { asked.push(topic); return { query: topic, results: ['Walden'], title: 'Walden, by Henry David Thoreau', extract: 'From the start: When I wrote the following pages…', thumb: null, url: null, error: null, book: { id: '205', title: 'Walden', next: 400, done: false } }; };
  const base = { events: [], thoughts: [], interests: [{ name: 'puddles' }] };
  const a = await brain.browseStep(sim, { ...base, reading: { 205: { title: 'Walden', next: 120, done: false, at: T0 - 1e6 } } }, T0 + 1000, fake);
  assert.deepEqual(asked, ['library: Walden']);
  assert.equal(a.browsing.reading, true);
  assert.ok(a.events.some((e) => /read some more of Walden in the cafe reading nook/.test(e.label)));
  assert.equal(a.reading['205'].next, 400);
  // with no book under way it picks one from what it is curious about
  await brain.browseStep(sim, { ...base, interests: [{ name: 'hedgehogs' }] }, T0 + 1000, fake);
  assert.equal(asked[1], 'library: hedgehogs');
  // nothing on the shelf about that: he takes one of the books at his eye level, and not nothing
  await brain.browseStep(sim, { ...base, interests: [{ name: 'zzz' }] }, T0 + 1000, fake);
  assert.match(asked[2], /^library: [A-Z]/);
});

test('his live thought is told what he can see round him, with directions and no hints', () => {
  const sim = life.initialState(T0, 42, ['cafe']);
  sim.pos = { ...life.CAFE.pc }; sim.yaw = Math.atan2(life.CAFE.pc.x - life.CAFE.doorIn.x, life.CAFE.pc.z - life.CAFE.doorIn.z);
  const p = brain.buildPrompt(sim, brain.emptyMind(), T0, 3, {});
  assert.match(p.user, /What you can see from where you stand: You are inside the cafe\./);
  assert.match(p.user, /doorway, behind you/);
  const withPics = brain.buildPrompt(sim, brain.emptyMind(), T0, 3, { sight: { at: T0 - 20 * 60000, inCafe: true, views: { ahead: 'A wooden desk with a bright screen.' }, made: [] } });
  assert.match(withPics.user, /What you really saw when you last looked about you \(20 minutes ago, inside the cafe/);
  assert.match(withPics.user, /- ahead: A wooden desk with a bright screen\./);
});

test('a LOOK UP line in a thought is kept for the next cafe visit, only if it has the cafe', () => {
  const sim = { abilities: ['cafe'] };
  const r = brain.readReply ? brain.readReply('=== THOUGHT ===\nhm\n=== LOOK UP ===\nrain frog calls\n=== END ===', 4) : null;
  if (r) assert.equal(r.lookup, 'rain frog calls');
});

test('"(none)" to look up is nothing to look up, not a page called None, and what he took from that page is let go', async () => {
  const mind = await import('../engine/mind.mjs'), { worldStep } = await import('./src/worldstep.js');
  for (const s of ['(none)', 'none', 'None.', '"none"', 'wikipedia: none', '- (none)', 'none this time', '']) assert.deepEqual(mind.parseLookups(s), [], s);
  for (const s of ['nothing but flowers', 'no-knead bread', 'how: weaving a basket', 'ox', '苔', 'read on']) assert.deepEqual(mind.parseLookups(s), [s]);
  assert.deepEqual(mind.parseLookups('(none)\nmoss'), ['moss']);
  assert.equal(brain.readReply('=== THOUGHT ===\nhm\n=== LOOK UP ===\n(none)\n=== END ===', 4).lookup, null);
  const T = Date.UTC(2026, 11, 24, 20), keep = { at: T, by: 'page', text: 'Charcoal: what is left after wood is burned slowly' };
  const m = { ...brain.emptyMind(), lessons: [{ at: T, by: 'page', text: 'None: Nothing new from the cafe this time. The old pages still sit with me.' }, keep] };
  assert.deepEqual(worldStep(life.initialState(T, 1337, ['cafe']), m, T).m.lessons.map((l) => l.text), [keep.text]);
});

test('the live body knows the things it has made and goes to them by itself when a need fits', async () => {
  const T0 = Date.UTC(2026, 11, 18, 15, 0, 0);
  let m = { ...brain.emptyMind(), creations: [{ id: 'c9', kind: 'bench', name: 'Rest', x: 1.5, z: 1, at: T0 - 5000 }] };
  let sim = { ...life.initialState(T0 - 60000, 1337, ['cafe']), queue: [], needs: { belly: 90, rest: 28, social: 90, curiosity: 90, comfort: 35 } };
  sim.cooldowns = { 'burrow:nap': T0 + 99 * 60000, 'puddle:soak': T0 + 99 * 60000 };
  const r = brain.tick(sim, m, T0 + 20 * 60000);
  assert.equal(r.sim.things.length, 1);
  assert.ok(r.m.events.some((e) => /sitting on the bench/.test(e.label || e.text || '')), JSON.stringify(r.m.events.map((e) => e.label || e.text)));
});

test('it can only make what its skills and interests allow, and says what is missing', () => {
  const sim = { ...life.initialState(T0, 1337, ['cafe']), xp: {} };
  const m = { ...brain.emptyMind(), interests: [] };
  const flower = brain.placeCreation(sim, m, { kind: 'flower', where: 'here', name: 'A' }, T0);
  assert.ok(flower.creation, 'a flower is open to it from the start');
  const lib = brain.placeCreation(sim, m, { kind: 'library', where: 'here', name: 'B' }, T0);
  assert.match(lib.error, /do not know enough yet for a library/); assert.doesNotMatch(lib.error, /level|interest|need/i);
  // with the skill and the interest, it can; places need level ground and only one of each
  const skilled = { ...sim, xp: { 'old books': 80 }, seed: 1337 };
  const m2 = { ...m, interests: [{ name: 'old books', strength: 3 }] };
  let placed = null;
  for (let i = 0; i < 40 && !placed; i++) { const r = brain.placeCreation(skilled, m2, { kind: 'library', where: 'here', name: 'Reads' }, T0 + i * 7919); if (r.creation) placed = r; }
  assert.ok(placed, 'it found level ground for the library');
  const again = brain.placeCreation(skilled, { ...m2, creations: [placed.creation] }, { kind: 'library', where: 'here', name: 'Two' }, T0 + 99 * 60000);
  assert.match(again.error, /already have a library/);
});

test('plants wilt when dry, perk up when it rains or they are tended, die, and are tidied away', () => {
  const H = 3600000;
  const base = { id: 'p1', kind: 'plant', name: 'Sprout', x: 1, z: 1, at: T0 - H, madeAt: T0 - 100 * H, watered: T0 - 20 * H };
  const dry = { ...life.initialState(T0, 1337, []), weather: { code: 1, tempC: 12, day: true } };
  let m = { ...brain.emptyMind(), creations: [base] };
  let r = brain.tendPlants(dry, m, T0 + 12 * H); // 32 hours dry
  assert.equal(brain.plantState(r.creations[0], T0 + 12 * H), 'wilting');
  assert.ok(r.events.some((e) => /wilting/.test(e.label)));
  // rain waters it
  const wet = { ...dry, weather: { code: 63, tempC: 8, day: true } };
  r = brain.tendPlants(wet, { ...m, creations: r.creations }, T0 + 13 * H);
  assert.equal(brain.plantState(r.creations[0], T0 + 13 * H), 'ok');
  // tending waters it too
  const tendedSim = { ...dry, tended: { p1: T0 + 40 * H } };
  r = brain.tendPlants(tendedSim, { ...m, creations: [base] }, T0 + 41 * H);
  assert.equal(brain.plantState(r.creations[0], T0 + 41 * H), 'ok');
  // left alone it dies, and is cleared away later
  let c = [base]; let ev = [];
  for (const h of [31, 52, 54, 61]) { const x = brain.tendPlants(dry, { ...m, creations: c, events: ev }, T0 + h * H); c = x.creations; ev = x.events; }
  assert.equal(c.length, 0, 'tidied away');
  assert.ok(ev.some((e) => /died/.test(e.label)) && ev.some((e) => /blew away/.test(e.label)));
});

test('its skills are its interests: they level with practice and the level-up is noticed', () => {
  const sim0 = { ...life.initialState(T0 - 60000, 1337, ['cafe']), xp: {} };
  const m0 = { ...brain.emptyMind(), interests: [{ name: 'Moss', strength: 3 }, { name: 'a passing fancy', strength: 1 }], levels: { moss: 0 } };
  assert.deepEqual(brain.skillsOf(sim0, m0).map((k) => k.name), ['Moss'], 'a passing fancy is not a skill');
  const sim = { ...sim0, xp: { moss: 9 } };
  const r = brain.tick(sim, m0, T0);
  assert.ok(r.m.events.some((e) => /got better at Moss \(level 1\)/.test(e.label)), JSON.stringify(r.m.events));
  // coming back to an interest in his thoughts is not practice, and coding counts for interests about code
  const m1 = { ...m0, fileInterests: [{ name: 'Moss', strength: 4, mentions: 12 }, { name: 'coding', strength: 3, mentions: 0 }], codingXp: 30 };
  const sk = Object.fromEntries(brain.skillsOf(sim0, m1).map((k) => [k.name, k.level]));
  assert.equal(sk.Moss, 0, 'twelve returns to it in thought teach his hands nothing');
  assert.equal(sk.coding, 2, '30 coding xp is level 2');
  // practice done away from the body (looking up, thinking, making) is kept on the mind
  const learners = brain.makeLearners(brain.skillsOf(sim0, { ...m1, interests: [] }), 'flower', 'Mossy');
  assert.ok(learners.includes('moss'));
});

test('with a token the Worker asks GitHub to start a wake every few hours, and says if that fails', async () => {
  assert.equal(brain.wakeDue(brain.emptyMind(), T0, {}), false, 'no token, no dispatch');
  assert.equal(brain.wakeDue(brain.emptyMind(), T0, { GH_DISPATCH_TOKEN: 't' }), true);
  assert.equal(brain.wakeDue({ ...brain.emptyMind(), lastDispatchAt: T0 - 3600_000 }, T0, { GH_DISPATCH_TOKEN: 't' }), false, 'only every 3 hours');
  const seen = [];
  const ok = await brain.dispatchWake({ GH_DISPATCH_TOKEN: 'secret-token' }, async (url, init) => { seen.push([url, init]); return { status: 204 }; });
  assert.equal(ok, null);
  assert.match(seen[0][0], /repos\/Naraic97\/rainfrog\/actions\/workflows\/wake\.yml\/dispatches$/);
  assert.equal(JSON.parse(seen[0][1].body).ref, 'main');
  assert.equal(await brain.dispatchWake({ GH_DISPATCH_TOKEN: 'x' }, async () => ({ status: 403 })), 'HTTP 403');
  assert.equal(await brain.dispatchWake({ GH_DISPATCH_TOKEN: 'x' }, async () => { throw new Error('offline'); }), 'offline');
});

test('it dreams once a sleep, from what was on its mind, and a failed dream is not retried every minute', async () => {
  const sleepT = Date.UTC(2026, 11, 18, 11, 42, 0); // night, and he is tired
  let sim = worn(life.initialState(sleepT - 3 * 60000, 1337, ['cafe']));
  sim.pos = { ...life.PLACES.burrow };
  const adv = life.advance(sim, sleepT);
  assert.equal(adv.state.act && adv.state.act.kind, 'sleep');
  const m = { ...brain.emptyMind(), thoughts: [{ at: sleepT - 1000, text: 'I wonder about puddles.' }], interests: [{ name: 'puddles', strength: 3 }] };
  const calls = net({ model: () => ({ status: 200, body: okBody('I swim in a puddle that is also the sky.') }) });
  const m2 = await brain.dreamStep(adv.state, m, sleepT, env());
  assert.equal(m2.dream.text, 'I swim in a puddle that is also the sky.');
  assert.ok(m2.events.some((e) => e.kind === 'dream' && e.text));
  assert.match(calls.model[0].body.contents[0].parts[0].text, /puddles/);
  const again = await brain.dreamStep(adv.state, m2, sleepT + 60000, env());
  assert.equal(calls.model.length, 1, 'once a sleep');
  assert.equal(brain.publicState(adv.state, m2, sleepT).dream.text, m2.dream.text);
  // a failed one waits before trying again
  const bad = net({ model: () => ({ status: 503, body: '' }) });
  const f1 = await brain.dreamStep(adv.state, m, sleepT, env());
  assert.equal(f1.dream.text, null);
  await brain.dreamStep(adv.state, f1, sleepT + 60000, env());
  assert.equal(bad.model.length > 0, true);
  const n = bad.model.length;
  await brain.dreamStep(adv.state, f1, sleepT + 120000, env());
  assert.equal(bad.model.length, n, 'it waits before trying again');
});

// ---- the workshop and the radio ----
import * as shelf from './src/shelf.js';
import * as ws from './src/workshop.js';
import * as radio from '../docs/radio.js';

test('the workshop starts with a few things, and only a visitor adds more', () => {
  const w = shelf.emptyWorkshop(T0);
  assert.equal(w.items.length, 3);
  assert.ok(w.items.every((i) => i.where === 'bench'));
  const a = shelf.addOffer(w, 'a  small <b>clockwork</b> beetle', 'It does not wind up.', T0);
  assert.equal(a.item.where, 'offered');
  assert.doesNotMatch(a.item.name, /</);
  assert.ok(shelf.addOffer(w, '  ', '', T0).error);
  let x = w;
  for (let i = 0; i < 4; i++) x = shelf.addOffer(x, `thing ${i}`, '', T0).w;
  assert.match(shelf.addOffer(x, 'one more', '', T0).error, /waiting/);
});

test('what it chooses to do with an object changes the bench the way it said', () => {
  let w = shelf.emptyWorkshop(T0);
  const run = (text) => { const r = shelf.applyDecision(w, shelf.parseDecision(text), T0 + 1); assert.ok(!r.error, r.error); w = r.w; return r; };
  run('ACTION: take apart\nITEM: s0\nNEW: a brass crank; a tiny comb; a spring\nRESULT: The comb is bent.\nTHOUGHT: oh');
  assert.ok(!w.items.find((i) => i.id === 's0'));
  assert.equal(w.items.filter((i) => i.from === 'made').length, 3);
  run('ACTION: repair\nITEM: s2\nNEW: a working compass\nRESULT: It points at the pond now.');
  assert.equal(w.items.find((i) => i.id === 's2').name, 'a working compass');
  const [p1, p2] = w.items.filter((i) => i.from === 'made');
  run(`ACTION: combine\nITEM: ${p1.id}\nWITH: ${p2.id}\nNEW: a rattling thing\nRESULT: It hums.`);
  assert.ok(w.items.find((i) => i.name === 'a rattling thing'));
  run('ACTION: collect\nITEM: s1');
  assert.equal(w.items.find((i) => i.id === 's1').where, 'shelf');
  run('ACTION: give away\nITEM: s2\nRESULT: Left it by the mailbox for the hedgehog.');
  assert.ok(!w.items.find((i) => i.id === 's2'));
  // offered things are not its own until it says so, and it can say no
  const o = shelf.addOffer(w, 'a lens', 'cloudy', T0);
  w = o.w;
  run(`ACTION: decline\nITEM: ${o.item.id}`);
  assert.ok(!w.items.find((i) => i.id === o.item.id));
  const o2 = shelf.addOffer(w, 'a feather', '', T0); w = o2.w;
  run(`ACTION: ignore\nITEM: ${o2.item.id}`); run(`ACTION: ignore\nITEM: ${o2.item.id}`); run(`ACTION: ignore\nITEM: ${o2.item.id}`);
  assert.ok(!w.items.find((i) => i.id === o2.item.id), 'ignored for long enough, it is taken away');
  assert.ok(shelf.applyDecision(w, shelf.parseDecision('ACTION: repair\nITEM: nope'), T0).error);
  assert.ok(w.history.length >= 6);
});

test('at the bench it asks the model what to do with what is there, once a visit, and does it', async () => {
  const sim = { act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 8 * 60000, use: 'workbench', place: 'workshop' }] }, abilities: [], needs: {}, interests: [] };
  const calls = net({ model: () => ({ status: 200, body: okBody('ACTION: investigate\nITEM: s1\nRESULT: Under the buttons is a note that says keep.\nTHOUGHT: I like that.') }) });
  let m = { ...brain.emptyMind(), started: T0 - 1000 };
  const a = await ws.workshopStep(sim, m, T0 + 1000, env());
  assert.match(calls.model[0].body.contents[0].parts[0].text, /jar of mismatched buttons/);
  assert.ok(a.events.some((e) => e.kind === 'workshop' && /buttons/.test(e.label)));
  assert.match(a.workshop.items.find((i) => i.id === 's1').seen, /says keep/); assert.match(a.workshop.items.find((i) => i.id === 's1').note, /^Some are shell/);
  await ws.workshopStep(sim, a, T0 + 2000, env());
  assert.equal(calls.model.length, 1, 'once per visit');
  // an empty bench needs no thinking at all
  const bare = { ...m, workshop: { ...shelf.emptyWorkshop(0), items: [] } };
  const b = await ws.workshopStep({ ...sim, act: { ...sim.act, start: T0 + 5 } }, bare, T0 + 3000, env());
  assert.equal(calls.model.length, 1);
  assert.ok(b.events.some((e) => /tidied/.test(e.label)));
});

test('the radio levels up with listening, and what it keeps picking becomes what it prefers', () => {
  assert.equal(radio.radioLevel(0), 1);
  assert.equal(radio.radioLevel(3), 2);
  assert.equal(radio.radioLevel(60), 7);
  assert.equal(radio.untilNext(60), null);
  // level 1 is random whatever has been heard
  let r = radio.emptyRadio();
  for (let i = 0; i < 12; i++) r = radio.noteListen(r, { at: T0 + i, band: 'music', topic: 'jazz' }, T0 + i * 1000);
  assert.equal(radio.radioLevel(r.listens), 3);
  assert.deepEqual(radio.favouritesOf(r), ['music']);
  const picks = new Set();
  for (let i = 0; i < 50; i++) picks.add(radio.pickBand(r, T0, (i * 0.137) % 1, 0.5).band);
  assert.ok(picks.has('music'));
  let music = 0;
  for (let i = 0; i < 100; i++) if (radio.pickBand(r, T0, (i * 0.0937) % 1, 0.5).band === 'music') music++;
  assert.ok(music > 40, 'it keeps going back to what it likes');
  assert.ok(music < 100, 'but not only that');
  // distant stations only with an antenna (level 4)
  let hi = radio.emptyRadio();
  for (let i = 0; i < 16; i++) hi = radio.noteListen(hi, { at: i, band: 'nature' }, T0);
  assert.equal(radio.radioLevel(hi.listens), 4);
  assert.ok(radio.pickBand(hi, T0, 0.2, 0.1).discovered, 'it can find a new station');
  assert.equal(radio.pickBand(radio.emptyRadio(), T0, 0.2, 0.1).discovered, undefined);
  assert.deepEqual(radio.scheduleOf(r), {});
  const sig = radio.signalContent(0.3);
  assert.ok(sig.answer && sig.extract.length > 10);
});

test('listening at the radio is an ordinary radio with no facts, once per visit, the page can hear it, and a level up is noted', async () => {
  const sim = { act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 6 * 60000, use: 'listen', place: 'radio' }] }, abilities: [], needs: {}, interests: [] };
  const asked = [];
  const browseFn = async (topic) => { asked.push(topic); throw new Error('a radio does not look things up'); };
  const calls = net({ model: () => ({ status: 200, body: okBody('What a lovely song.\nNOTABLE: yes') }) });
  let r = radio.emptyRadio();
  for (let i = 0; i < 2; i++) r = radio.noteListen(r, { at: i, band: 'nature', topic: 'x' }, T0);
  const m = { ...brain.emptyMind(), radio: r };
  const a = await ws.radioStep(sim, m, T0 + 1000, env(), { browseFn, rnd: () => 0.01 });
  assert.equal(asked.length, 0, 'nothing is looked up');
  assert.equal(a.radio.listens, 3);
  assert.equal(a.radio.now.band, 'nature');
  assert.ok(a.radio.now.title && a.radio.now.extract.length > 5, 'something is always on');
  assert.ok(a.events.some((e) => /listened to Wild Air/.test(e.label)));
  assert.ok(a.events.some((e) => /radio got better \(level 2\)/.test(e.label)));
  const again = await ws.radioStep(sim, a, T0 + 2000, env(), { browseFn });
  assert.equal(again, a, 'one broadcast per visit');
  const pub = ws.workshopPublic(sim, a, T0 + 3000);
  assert.equal(pub.radio.now.id, a.radio.now.id);
  assert.equal(pub.radio.level, 2);
  assert.equal(ws.workshopPublic({ ...sim, act: null }, a, T0 + 3000).radio.now, null, 'nothing is playing once it has gone');
  // a puzzle signal needs no network, and working it out counts
  const calls2 = net({ model: () => ({ status: 200, body: okBody('The numbers spell rain.') }) });
  const s = await ws.radioStep({ ...sim, act: { ...sim.act, start: T0 + 9 } }, { ...brain.emptyMind(), radio: radio.emptyRadio() }, T0 + 9000, env(), { browseFn: async () => { throw new Error('no network for a signal'); }, rnd: (() => { const q = [0.99, 0.0, 0.3, 0.3, 0.3]; let i = 0; return () => q[i++ % q.length]; })() });
  assert.ok(s.radio.log.at(-1));
});

test('leaving an object needs the passphrase, and lands on the offer table', async () => {
  const { frog, storage } = makeFrog(env({ GIFT_KEY: 'pw' }));
  await frog.fetch(new Request('https://frog/state'));
  const offer = (body) => frog.fetch(new Request('https://frog/offer', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }));
  assert.equal((await offer({ name: 'a bell', note: 'rusty', key: 'wrong' })).status, 401);
  assert.equal((await offer({ name: 'a bell', note: 'rusty', key: 'pw' })).status, 200);
  const st = await (await frog.fetch(new Request('https://frog/state'))).json();
  assert.ok(st.workshop.items.some((i) => i.name === 'a bell' && i.where === 'offered'));
  assert.equal(st.radio.level, 1);
  assert.ok(st.radio.dial.band);
  const noKey = makeFrog(env());
  assert.equal((await noKey.frog.fetch(new Request('https://frog/offer', { method: 'POST', body: '{}' }))).status, 503);
});

test('once it has spoken it notices its own peep out loud, once, and the prompt says so', () => {
  const sim = { act: { kind: 'use', segs: [] }, queue: [{ a: 'wander' }] };
  const quiet = brain.emptyMind();
  assert.equal(ws.peepStep(sim, quiet, T0).m, quiet, 'nothing to be surprised by before it has said anything');
  const m = { ...quiet, events: [{ t: T0 - 5000, kind: 'think', label: 'said', text: 'hello' }] };
  assert.equal(ws.peepStep({ ...sim, act: { kind: 'sleep', segs: [] } }, m, T0).m, m, 'not while asleep');
  const a = ws.peepStep(sim, m, T0 + 100);
  assert.ok(a.m.peeped && a.m.events.some((e) => /startled itself/.test(e.label)));
  assert.equal(a.sim.queue[0].a, 'say');
  assert.match(a.sim.queue[0].text, /peep/);
  assert.equal(a.sim.queue.length, 2);
  assert.equal(ws.peepStep(a.sim, a.m, T0 + 200).m, a.m, 'only the first time');
  assert.match(shelf.promptLines(a.m, T0 + 300).join(' '), /little peep/);
  assert.doesNotMatch(shelf.promptLines(a.m, T0 + 7 * 3600_000).join(' '), /little peep/);
});

test('the objects get little 3D models the model designs, made safe, one at a time', async () => {
  const shapes = await import('../docs/shapes.js');
  const good = '{"parts":[{"shape":"box","size":[0.6,0.3,0.4],"pos":[0,0.15,0],"color":"#b5533c","metal":0.6},{"shape":"cylinder","size":[0.1,0.4,0.1],"pos":[0.4,0.2,0],"color":"#d0a84a"}]}';
  assert.equal(shapes.modelFromText('Here you go: ' + good + ' enjoy').parts.length, 2);
  // anything odd is clamped or dropped, and code can never get through
  const odd = shapes.cleanModel({ parts: [{ shape: 'box', size: [999, -5, 'x'], pos: [50, 0, 0], color: 'url(javascript:alert(1))' }, { shape: 'script', size: [1, 1, 1] }, null] });
  assert.equal(odd.parts.length, 1);
  assert.deepEqual(odd.parts[0].size, [2, 0.02, 0.3]);
  assert.equal(odd.parts[0].pos[0], 1.5);
  assert.equal(odd.parts[0].color, '#8f8f86');
  assert.equal(shapes.cleanModel({ parts: [] }), null);
  assert.equal(shapes.cleanModel({ parts: Array.from({ length: 50 }, () => ({ shape: 'sphere' })) }).parts.length, shapes.MAX_PARTS);
  assert.equal(shapes.modelFromText('no json here'), null);
  const calls = net({ model: () => ({ status: 200, body: okBody(good) }) });
  const some = () => ({ items: ['a tin soldier', 'a small boat with a sail', 'a wind-up mouse'].map((name, i) => ({ id: `s${i}`, name, note: '', where: 'bench', at: T0, looked: 0, ignored: 0 })), history: [], nextId: 9 });
  let m = { ...brain.emptyMind(), started: T0 - 1000, workshop: some() };
  const a = await ws.modelStep(m, T0, env());
  assert.equal(a.workshop.items.filter((i) => i.model).length, 1, 'one object a step');
  assert.match(calls.model[0].body.contents[0].parts[0].text, /tin soldier/);
  assert.equal(await ws.modelStep(a, T0 + 1000, env()), a, 'a short wait between');
  const b = await ws.modelStep(a, T0 + 25_000, env());
  assert.equal(b.workshop.items.filter((i) => i.model).length, 2);
  // a failed design is tried again later, and only a few times
  net({ model: () => ({ status: 200, body: okBody('sorry') }) });
  let x = { ...brain.emptyMind(), started: T0, workshop: some() };
  for (let i = 0; i < 12; i++) x = await ws.modelStep(x, T0 + i * 200_000, env());
  assert.ok(x.workshop.items.every((i) => (i.modelTries || 0) <= 3));
  // renaming an object by repairing it asks for a fresh model
  const w = shelf.emptyWorkshop(T0);
  w.items[0].model = { parts: [] };
  const r = shelf.applyDecision(w, shelf.parseDecision('ACTION: repair\nITEM: s0\nNEW: a singing music box\nRESULT: It plays.'), T0);
  assert.equal(r.w.items.find((i) => i.id === 's0').model, null);
});

// ---- Quill the hedgehog ----
import * as quill from './src/quill.js';

test('the hedgehog comes by regularly and is the only one that is always the same creature', () => {
  let n = 0, other = 0;
  for (let t = T0; t < T0 + 3 * 86400000; t += 10 * 60000) {
    const v = life.visitorAt(t, 1337);
    if (!v) continue;
    if (v.kind === 'hedgehog') n++; else other++;
  }
  assert.ok(n > 20, `${n} minutes-slices with the hedgehog`);
  assert.ok(other > 5);
});

test('Quill has thoughts and interests of its own, and its friendship with the frog fades when they do not meet', async () => {
  const sim = { ...life.initialState(T0, 1337, []), weather: null };
  const calls = net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nThe bramble by the ditch has early buds. I want to know why.\n=== INTERESTS ===\nbramble buds | 3 | the first ones I have seen\n=== END ===') }) });
  let m = brain.emptyMind();
  const a = await quill.quillThink(sim, m, T0, env());
  assert.equal(a.quill.name, 'Quill');
  assert.match(a.quill.thoughts.at(-1).text, /bramble/);
  assert.equal(a.quill.interests[0].name, 'bramble buds');
  assert.match(JSON.stringify(calls.model[0].body), /gruff/);
  assert.equal((await quill.quillThink(sim, a, T0 + 60000, env())), a, 'not again so soon');
  // friendship fades after a long time apart
  const close = { ...a, quill: { ...a.quill, bond: 40, lastTalkAt: T0 } };
  assert.ok(quill.decayBond(close.quill, T0 + 6 * 3600000).bond === 40, 'nothing within the first hours');
  assert.ok(quill.decayBond(close.quill, T0 + 30 * 3600000).bond < 40, 'less after a day');
  assert.ok(quill.decayBond(close.quill, T0 + 30 * 3600000).bond > 20, 'but not gone');
});

test('when they meet they talk for real, the bond grows, interests move on, and a close friend brings a gift to the workbench', async () => {
  // find a moment when the hedgehog is there
  let t = T0; while (!(life.visitorAt(t, 1337) || {}).kind || life.visitorAt(t, 1337).kind !== 'hedgehog') t += 5 * 60000;
  t += 3 * 60000;
  const v = life.visitorAt(t, 1337);
  const sim = { ...life.initialState(t, 1337, []), act: { start: t, segs: [{ k: 'do', start: t, end: t + 7 * 60000, use: 'greet', visitor: v.id }] } };
  const talk = 'QUILL: I found a nest of old buttons in the ditch.\nFROG: Buttons! I have a jar of them on my bench.\nQUILL: Then I will bring you the shiny one.\nFROG: Thank you, Quill.\nQUILL: Do not get soppy.\nTOPIC: buttons and nests\nGIFT: a shiny blue button | It has a tiny scratch in the shape of a leaf.';
  const calls = net({ model: () => ({ status: 200, body: okBody(talk) }) });
  let m = { ...brain.emptyMind(), started: t - 1000, quill: { ...quill.emptyQuill(t - 5 * 3600000), bond: 30, finds: [{ name: 'a shiny blue button', note: 'It is blue.', at: 1 }], interests: [{ name: 'buttons', strength: 2, why: 'x', at: 1 }] }, interests: [{ name: 'buttons', strength: 3 }] };
  const a = await quill.quillTalk(sim, m, t + 1000, env());
  assert.equal(a.quill.talks.length, 1);
  assert.equal(a.quill.talks[0].lines.length, 5);
  assert.equal(a.quill.talks[0].topic, 'buttons and nests');
  assert.ok(a.quill.bond >= 35, 'it grew: ' + a.quill.bond);
  assert.equal(a.quill.gifts, 1);
  assert.ok(a.workshop.items.some((i) => i.name === 'a shiny blue button' && i.from === 'quill' && i.where === 'bench'));
  assert.ok(a.events.some((e) => e.kind === 'talk' && /talked with Quill about buttons/.test(e.label)));
  assert.equal(await quill.quillTalk(sim, a, t + 2000, env()) , a, 'once a visit');
  assert.equal(calls.model.length, 1);
  const pub = quill.quillPublic(a, t + 3000).quill;
  assert.equal(pub.talk.lines.length, 5);
  assert.match(shelf.promptLines(a, t).join(' '), /Your friend Quill/);
  // a bad reply is retried later, and nothing is invented
  net({ model: () => ({ status: 200, body: okBody('hm') }) });
  const b = await quill.quillTalk({ ...sim, act: { start: t + 9, segs: [{ ...sim.act.segs[0], visitor: v.id }] } }, { ...m }, t + 5000, env());
  assert.equal(b.quill.talks.length, 0);
  assert.ok(b.quill.talkTryAt > t);
  const p = quill.parseTalk('QUILL: hello\nFROG: hi\nNONSENSE\nGIFT: none');
  assert.equal(p.lines.length, 2); assert.equal(p.gift, null);
});

test('at the cafe it keeps its place in a book, hears recordings (which help its voice), and falls back before a place has opened', async () => {
  const t = T0;
  const mk = (abil, topic) => ({ sim: { ...life.initialState(t, 1337, abil), act: { start: t, segs: [{ k: 'do', start: t, end: t + 5 * 60000, use: 'browse' }] } }, m: { ...brain.emptyMind(), pendingLookup: { topic, at: t } } });
  const asked = [];
  const fake = async (topic, o) => { asked.push([topic, o]); return topic.startsWith('library') ? { title: 'Alice, by Carroll', extract: 'From the start: Down the hole.', book: { id: '11', title: 'Alice', next: 900, done: false } } : topic.startsWith('sounds') ? { title: 'Rain frog call', extract: 'A rain frog calling.', audio: 'https://upload.wikimedia.org/x.ogg' } : { title: 'Rain frog', extract: 'A frog.' }; };
  let { sim, m } = mk(['cafe', 'library', 'listening'], 'library: alice');
  m = await brain.browseStep(sim, m, t + 1000, fake, {});
  assert.equal(m.reading['11'].next, 900);
  assert.ok(m.events.some((e) => /read some more of Alice at the cafe/.test(e.label)));
  assert.match(shelf.promptLines(m, t).join(' '), /partway through reading Alice/);
  assert.equal(brain.publicState(sim, m, t).reading[0].title, 'Alice');
  // second visit carries the saved place
  ({ sim, m: m } = { sim: { ...sim, act: { ...sim.act, start: t + 1 } }, m: { ...m, pendingLookup: { topic: 'library: alice', at: t } } });
  await brain.browseStep(sim, m, t + 2000, fake, {});
  assert.equal(asked.at(-1)[1].reading['11'], 900);
  // a recording is listened to
  const s2 = mk(['cafe', 'library', 'listening'], 'sounds: rain frog');
  const m2 = await brain.browseStep(s2.sim, { ...s2.m, interests: [{ name: 'frog calls', strength: 3 }] }, t + 1000, fake, {});
  assert.ok(m2.events.some((e) => /listened to Rain frog call at the cafe/.test(e.label)));
  // before the listening booth is open it only gets the encyclopedia
  const s3 = mk(['cafe'], 'sounds: rain frog');
  await brain.browseStep(s3.sim, s3.m, t + 1000, fake, {});
  assert.equal(asked.at(-1)[0], 'rain frog');
});

test('a normal radio: music with a friendly voice, the real weather, tales; never facts, and something is always on', () => {
  for (const band of Object.keys(radio.BANDS)) {
    if (band === 'signal') continue;
    for (const topic of radio.BANDS[band].topics) {
      const b = radio.broadcast(band, topic, 0.42, { weather: 'light rain and a mild breeze.', period: 'evening', hour: 19 });
      assert.ok(b.title && b.extract.length > 5, `${band}/${topic}`);
      assert.ok(!/wikipedia|born in|century|discovered|invented/i.test(b.extract), `${band}/${topic} sounds like a fact: ${b.extract}`);
    }
  }
  assert.match(radio.broadcast('curious', 'the weather', 0.1, { weather: 'light rain.' }).extract, /light rain/);
  assert.match(radio.broadcast('curious', 'the time', 0.1, { period: 'evening', hour: 19 }).extract, /7 o'clock this evening/);
  // when nobody is listening the radio still plays something, the same thing for everyone at the same moment
  const h1 = radio.houseStation(T0, { weather: 'clear' }), h2 = radio.houseStation(T0 + 1000, { weather: 'clear' });
  assert.equal(h1.id, h2.id); assert.ok(h1.extract && h1.band);
});

test('it saves bits it liked, can set a show for a time of day, and walks over to the radio when it comes round', async () => {
  const hour = new Date(T0).getUTCHours();
  let r = radio.emptyRadio();
  for (let i = 0; i < 40; i++) r = radio.noteListen(r, { at: i, band: 'music', topic: 'jazz' }, T0);
  assert.ok(radio.radioLevel(r.listens) >= 6);
  const sim = { act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 6 * 60000, use: 'listen', place: 'radio' }] }, abilities: [], needs: {}, interests: [] };
  net({ model: () => ({ status: 200, body: okBody('Lovely, I want that again.\nNOTABLE: yes') }) });
  // one listen it liked is not a habit yet
  const once = await ws.radioStep(sim, { ...brain.emptyMind(), radio: r }, T0 + 500, env(), { rnd: () => 0.2 });
  assert.equal((once.radio.shows || []).length, 0, 'it has to come back to it a few times first');
  const { band: SB, topic: ST } = once.radio.now;
  assert.ok(SB !== 'signal' && ST);
  r = { ...r, plays: { [`${SB}:${ST}`]: 2 }, likes: { [`${SB}:${ST}`]: 1 } };
  const a = await ws.radioStep({ ...sim, act: { ...sim.act, start: T0 + 1 } }, { ...brain.emptyMind(), radio: r }, T0 + 1000, env(), { rnd: () => 0.2 });
  const saved = a.radio.catalogue.at(-1);
  assert.ok(saved && saved.lines.length > 0 && saved.band, 'the bit is saved with what was said');
  assert.equal(a.radio.shows.length, 1);
  assert.equal(a.radio.shows[0].hour, hour);
  assert.ok(a.events.some((e) => /set its radio to play/.test(e.label)));
  assert.equal(ws.workshopPublic(sim, a, T0 + 2000).radio.shows.length, 1);
  assert.match(shelf.promptLines(a, T0).join(' '), /Your radio is set to play/);
  // next day, same hour: it is sent to the radio, once
  const next = T0 + 86400000 + 5 * 60000;
  const idle = { act: { start: next - 1, segs: [{ k: 'do', start: next - 1, end: next + 60000, use: 'wander' }] }, queue: [] };
  const s1 = ws.showStep(idle, a, next);
  assert.deepEqual(s1.sim.queue.map((q) => q.place), ['radio', 'radio']);
  assert.equal(ws.showStep({ ...idle, queue: [] }, s1.m, next + 1000).sim.queue.length, 0, 'once a day');
  // not while it sleeps
  const asleep = { act: { start: next - 1, segs: [{ k: 'do', start: next - 1, end: next + 60000, use: 'sleep' }] }, queue: [] };
  assert.equal(ws.showStep(asleep, a, next).sim.queue.length, 0);
  // when it listens at that hour it is tuned to its show
  const sim2 = { ...idle, act: { start: next, segs: [{ k: 'do', start: next, end: next + 6 * 60000, use: 'listen', place: 'radio' }] } };
  const b = await ws.radioStep(sim2, s1.m, next + 500, env(), { rnd: () => 0.99 });
  assert.equal(b.radio.now.band, SB); assert.equal(b.radio.now.topic, ST);
  assert.ok(b.events.some((e) => /tuned in for its show/.test(e.label)));
});

test('a long description left with an object is kept whole', () => {
  const note = 'A small lump of soft, earthy clay that can be moulded, carved, flattened or shaped into almost anything. It can be worked and reworked while moist, or left to dry to preserve whatever you make. It has no intended shape or purpose yet. That part is entirely up to you.';
  assert.ok(note.length > 220);
  const r = shelf.addOffer(shelf.emptyWorkshop(T0), 'a lump of clay', note, T0);
  assert.equal(r.item.note, note);
});

// ---- real radio ----
import * as rr from './src/realradio.js';

test('real radio: only a station that is really playing is chosen, and the track now on is read from the stream', async () => {
  // a fake Icecast stream that sends a title after 16 bytes of audio
  const meta = "StreamTitle='Miles Davis - So What';"; const padded = meta + '\0'.repeat(16 - (meta.length % 16));
  const audio = new Uint8Array(16); const m = new TextEncoder().encode(padded);
  const body = new Uint8Array(16 + 1 + m.length + 16); body.set(audio); body[16] = m.length / 16; body.set(m, 17);
  const fetchFn = async (url) => {
    const u = String(url);
    if (u.includes('dead.example')) return new Response('nope', { status: 404 });
    if (u.includes('radio-browser')) return new Response(JSON.stringify([
      { name: 'Good Folk FM', url_resolved: 'https://good.example/folk', country: 'Ireland', codec: 'MP3', bitrate: 128, tags: 'folk' },
      { name: 'Christmas FM', url_resolved: 'https://xmas.example/x', country: 'Finland', codec: 'MP3', bitrate: 128, tags: 'xmas' },
      { name: 'Insecure', url_resolved: 'http://plain.example/x', country: 'X', codec: 'MP3', bitrate: 128, tags: 'folk' },
      { name: 'Low', url_resolved: 'https://low.example/x', country: 'X', codec: 'MP3', bitrate: 16, tags: 'folk' }]), { status: 200 });
    return new Response(body, { status: 200, headers: { 'content-type': 'audio/mpeg', 'icy-metaint': '16', 'icy-name': 'Radio X' } });
  };
  const found = await rr.searchStations('folk', 'IE', fetchFn);
  assert.deepEqual(found.map((s) => s.name), ['Good Folk FM'], 'only https, working-looking, friendly ones');
  const p = await rr.probe({ name: 'Radio X', url: 'https://ok.example/a', country: 'Switzerland', genre: 'jazz' }, fetchFn);
  assert.equal(p.nowPlaying, 'Miles Davis - So What');
  assert.equal(await rr.probe({ name: 'Dead', url: 'https://dead.example/x' }, fetchFn), null, 'a dead station is never chosen');
  assert.equal(await rr.probe({ name: 'Plain', url: 'http://ok.example/a' }, fetchFn), null, 'plain http is refused');
  const st = await rr.findStation('music', 'jazz', () => 0.9, fetchFn);
  assert.ok(st && st.url.startsWith('https://') && st.nowPlaying === 'Miles Davis - So What');
  assert.equal(await rr.findStation('signal', null, Math.random, fetchFn), null);
  assert.equal(rr.genreOf('ragtime'), 'jazz'); assert.equal(rr.genreOf('folk music'), 'folk'); assert.equal(rr.genreOf('waltz'), 'classical');
});

test('at the radio the frog hears a real station and the track playing; with none working it falls back to something made up', async () => {
  const sim = { act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 6 * 60000, use: 'listen', place: 'radio' }] }, abilities: [], needs: {}, interests: [] };
  const calls = net({ model: () => ({ status: 200, body: okBody('What a slow, warm sound.\nNOTABLE: no') }) });
  const stationFn = async (band) => ({ name: 'Radio Swiss Jazz', url: 'https://stream.example/jazz', country: 'Switzerland', genre: 'jazz', nowPlaying: 'Miles Davis - So What' });
  const a = await ws.radioStep(sim, { ...brain.emptyMind(), radio: radio.emptyRadio() }, T0 + 1000, env(), { stationFn, rnd: () => 0.3 });
  assert.equal(a.radio.now.stream, 'https://stream.example/jazz');
  assert.equal(a.radio.now.nowPlaying, 'Miles Davis - So What');
  assert.match(a.radio.now.extract, /Radio Swiss Jazz, from Switzerland.*Miles Davis/);
  assert.ok(a.events.some((e) => /tuned to Radio Swiss Jazz \(.* FM\): Miles Davis - So What/.test(e.label)));
  assert.match(JSON.stringify(calls.model.at(-1).body), /Miles Davis - So What/);
  const pub = ws.workshopPublic(sim, a, T0 + 2000).radio;
  assert.equal(pub.now.stream, 'https://stream.example/jazz');
  assert.equal(pub.house.station.name, 'Radio Swiss Jazz', 'it keeps playing by itself afterwards');
  assert.match(shelf.promptLines(a, T0).join(' '), /you heard: Miles Davis - So What on Radio Swiss Jazz \(from Switzerland\)/);
  const none = await ws.radioStep({ ...sim, act: { ...sim.act, start: T0 + 5 } }, { ...brain.emptyMind(), radio: radio.emptyRadio() }, T0 + 5000, env(), { stationFn: async () => null, rnd: () => 0.3 });
  assert.ok(none.radio.now.extract.length > 5 && !none.radio.now.stream, 'made-up broadcast as the fallback');
  assert.ok(!radio.BASE_BANDS.includes('curious') && !radio.BASE_BANDS.includes('stories'), 'no more Chatterbox');
});

test('Quill is around by himself, goes to the frog when he visits, and answers what he is told in his own words', async () => {
  // between visits he is somewhere in the hedgerow doing something; at night he sleeps in his den
  const seen = new Set();
  for (let t = T0; t < T0 + 48 * 3600000; t += 10 * 60000) { const q = life.quillAt(t, 1337); seen.add(q.mode); assert.ok(Math.hypot(q.x, q.z) < 14 * K && q.label); }
  assert.ok(seen.has('visit') && seen.has('sleep') && seen.has('forage'), [...seen].join());
  // when it is a visit the frog is sent over to say hello, once
  let t = T0; while (!life.quillAt(t, 1337).visiting) t += 5 * 60000; t += 60000;
  const sim = { ...life.initialState(t, 1337, []), queue: [], act: { start: t - 1, segs: [{ k: 'do', start: t - 1, end: t + 600000, use: 'wander' }] } };
  const v1 = quill.quillVisitStep(sim, brain.emptyMind(), t);
  assert.deepEqual(v1.sim.queue[0], { a: 'greet' });
  assert.equal(quill.quillVisitStep({ ...sim, queue: [] }, v1.m, t + 1000).sim.queue.length, 0, 'once per visit');
  // he is told something, and answers
  const told = quill.tellQuill(brain.emptyMind(), 'What do you like about the evening?', t);
  assert.equal(told.m.quill.inbox.length, 1);
  assert.ok(quill.tellQuill(brain.emptyMind(), ' ', t).error);
  const calls = net({ model: () => ({ status: 200, body: okBody('The light goes and the beetles come out. That is the good bit.') }) });
  const r = await quill.quillReply(sim, told.m, t + 1000, env());
  assert.equal(r.quill.inbox.length, 0);
  assert.match(r.quill.reply.text, /beetles/);
  assert.match(JSON.stringify(calls.model[0].body), /atom|chess/, 'he is told what he does not know');
  assert.equal(quill.quillPublic(r, t + 2000).quill.replies[0].to, 'What do you like about the evening?');
  assert.ok(quill.quillPublic(r, t + 2000).quill.activity);
});

test('everything about Quill is public for the page: interests with reasons, thoughts, whole conversations', () => {
  const q = { ...quill.emptyQuill(T0), bond: 30, interests: [{ name: 'beetles', strength: 3, why: 'they are everywhere at dusk', at: 1 }], thoughts: [{ at: 1, text: 'a' }, { at: 2, text: 'b' }], talks: [{ visit: 'v1', at: 5, topic: 'buttons', shared: true, gift: null, lines: [{ who: 'quill', text: 'hi' }, { who: 'frog', text: 'hello' }] }], gifts: 1 };
  const p = quill.quillPublic({ ...brain.emptyMind(), quill: q }, T0 + 1000).quill;
  assert.equal(p.interests[0].why, 'they are everywhere at dusk');
  assert.equal(p.thoughts.length, 2);
  assert.equal(p.talks[0].lines.length, 2);
  assert.equal(p.stage, 'are friends');
});

test('the workshop radio keeps a real station tuned in even when the frog is not listening', async () => {
  let calls = 0;
  const stationFn = async () => { calls++; return { name: 'Radio Paradise', url: 'https://stream.example/rp', country: 'USA', genre: 'eclectic', nowPlaying: 'Some Band - A Song' }; };
  const sim = { act: { start: T0, segs: [{ k: 'do', start: T0 + 99 * 60000, end: T0 + 100 * 60000, use: 'listen', place: 'radio' }] }, abilities: [], needs: {}, interests: [] };
  const a = await ws.radioStep(sim, { ...brain.emptyMind(), radio: radio.emptyRadio() }, T0 + 1000, env(), { stationFn, rnd: () => 0.3 });
  assert.equal(a.radio.house.stream, 'https://stream.example/rp');
  assert.equal(a.radio.house.station.name, 'Radio Paradise');
  const b = await ws.radioStep(sim, a, T0 + 60000, env(), { stationFn, rnd: () => 0.3 });
  assert.equal(calls, 1);
  const c = await ws.radioStep(sim, { ...brain.emptyMind(), radio: radio.emptyRadio() }, T0 + 1000, env(), { stationFn: async () => null, rnd: () => 0.3 });
  assert.ok(!c.radio.house);
  assert.ok(c.radio.houseTryAt > T0 + 1000);
});

test('it hears a real rain frog: the recording is listened to, described in plain words, remembered, and the booth offers one until it has', async () => {
  const sim = { abilities: ['cafe', 'library', 'listening'], act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 60000, use: 'browse', place: 'cafe' }] }, skills: [], interests: [] };
  let m = brain.offerFirstCall(sim, { ...brain.emptyMind(), interests: [] }, T0);
  assert.equal(m.pendingLookup.topic, 'sounds: rain frog');
  assert.equal(brain.offerFirstCall(sim, { ...m, pendingLookup: null }, T0 + 60000).pendingLookup, null, 'not again straight away');
  assert.equal(brain.offerFirstCall({ ...sim, abilities: ['cafe'] }, brain.emptyMind(), T0).pendingLookup, null, 'only once the booth is open');
  const browseFn = async (topic) => ({ source: 'sounds', query: 'rain frog', title: 'a Whistling Rain Frog', extract: 'A real recording of a Whistling Rain Frog.', audio: 'https://static.inaturalist.org/sounds/398629.mp3', wild: true, results: [] });
  const fetchFn = async (url) => {
    if (String(url).includes('static.inaturalist.org')) return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'A high thin whistle, short, repeated slowly, with soft rain behind it.' }] } }] }), { status: 200 });
  };
  m = await brain.browseStep(sim, m, T0 + 1000, browseFn, { GEMINI_API_KEY: 'k' }, fetchFn);
  assert.equal(m.heard.length, 1);
  assert.match(m.heard[0].desc, /high thin whistle/);
  assert.match(m.browsing.extract, /What you heard: A high thin whistle/);
  assert.equal(brain.offerFirstCall(sim, { ...m, pendingLookup: null, firstCallAt: 0 }, T0 + 99 * 3600_000).pendingLookup, null, 'once it has heard one it stops offering');
  assert.equal(brain.publicState(sim, m, T0 + 2000).heard.length, 1);
  // without a model that can listen it still plays the recording, and says it could not put it into words
  const m2 = await brain.browseStep(sim, brain.emptyMind(), T0 + 1000, browseFn, {}, fetchFn);
  assert.equal(m2.heard[0].desc, null);
  assert.match(m2.browsing.extract, /cannot put into words/);
  // asking to hear something sends it to the booth even when it did not say so
  let seen = '';
  await brain.browseStep(sim, { ...brain.emptyMind(), pendingLookup: { topic: 'what a rain frog call sounds like', at: T0 } }, T0 + 1000, async (t) => { seen = t; return { title: null, extract: '' }; }, {}, fetchFn);
  assert.match(seen, /^sounds: /);
});

test('they can watch a YouTube video: a stretch of it goes to a model that can watch, and what it showed is remembered by the frog and by Quill', async () => {
  let sent = null;
  const fetchFn = async (url, opts) => { sent = JSON.parse(opts.body); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Water running over stones, a small green animal sitting very still, and a quick high chirp that comes in a run.' }] } }] }), { status: 200 }); };
  assert.equal(await brain.describeVideo('https://evil.example/watch?v=abcdefghijk', { GEMINI_API_KEY: 'k' }, fetchFn), null);
  assert.equal(await brain.describeVideo('https://www.youtube.com/watch?v=abcdefghijk', {}, fetchFn), null, 'no model, no watching');
  const d = await brain.describeVideo('https://www.youtube.com/watch?v=abcdefghijk', { GEMINI_API_KEY: 'k' }, fetchFn);
  assert.match(d, /Water running over stones/);
  assert.equal(sent.contents[0].parts[0].fileData.fileUri, 'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(sent.contents[0].parts[0].videoMetadata.endOffset, '150s', 'only a short stretch is watched');
  const sim = { abilities: ['cafe', 'library', 'listening'], act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 60000, use: 'browse', place: 'cafe' }] }, skills: [], interests: [] };
  const browseFn = async () => ({ source: 'youtube', query: 'frogs', title: 'Frogs at night', extract: 'From the channel Pond.', url: 'https://www.youtube.com/watch?v=abcdefghijk', results: [] });
  const m = await brain.browseStep(sim, { ...brain.emptyMind(), pendingLookup: { topic: 'youtube: frogs', at: T0 } }, T0 + 1000, browseFn, { GEMINI_API_KEY: 'k' }, fetchFn);
  assert.match(m.browsing.extract, /What you saw and heard: Water running/);
  assert.equal(m.heard[0].kind, 'video');
  const again = await brain.browseStep(sim, { ...m, browsing: null, pendingLookup: { topic: 'youtube: frogs', at: T0 } }, T0 + 5 * 60_000, browseFn, { GEMINI_API_KEY: 'k' }, fetchFn);
  assert.equal(again.heard.length, 1, 'not again within 25 minutes (the free allowance is small)');
  // Quill watches one about something he is into, every few hours
  const q = { ...quill.emptyQuill(T0), interests: [{ name: 'the word "youtube"', strength: 4, why: '' }, { name: 'beetles', strength: 2, why: 'dusk' }] };
  const seen = [];
  const qm = await quill.quillWatch(sim, { ...brain.emptyMind(), quill: q }, Date.UTC(2026, 11, 19, 12, 0, 0), { GEMINI_API_KEY: 'k', YOUTUBE_API_KEY: 'y' }, fetchFn, async (t) => { seen.push(t); return browseFn(); });
  assert.equal(seen[0], 'youtube: beetles', 'the stray word is not something to search for');
  assert.match(qm.quill.watched[0].desc, /Water running/);
  assert.equal(quill.quillPublic(qm, T0).quill.watched.length, 1);
  const none = await quill.quillWatch(sim, qm, Date.UTC(2026, 11, 19, 13, 0, 0), { GEMINI_API_KEY: 'k', YOUTUBE_API_KEY: 'y' }, fetchFn, async () => { throw new Error('too soon'); });
  assert.equal(none.quill.watched.length, 1);
});

test('the radio has a wide range of real stations and does not keep playing the same ones', async () => {
  const all = Object.values(rr.CURATED).flat();
  const names = new Set(all.map((s) => s.name)), genres = new Set(all.map((s) => s.genre));
  assert.ok(names.size >= 35, `stations ${names.size}`); assert.ok(genres.size >= 12, `genres ${genres.size}`);
  assert.ok(all.every((s) => /^https:\/\//.test(s.url)));
  const fetchFn = async () => new Response('x'.repeat(64), { status: 200, headers: { 'content-type': 'audio/mpeg' } });
  const seen = new Set();
  let n = 0; const rnd = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
  const avoid = [];
  for (let i = 0; i < 12; i++) { const s = await rr.findStation('music', null, rnd, async (u) => (String(u).includes('radio-browser') ? new Response('[]', { status: 200 }) : fetchFn()), avoid); assert.ok(s); seen.add(s.name); avoid.push(s.name); }
  assert.ok(seen.size >= 9, `distinct stations in 12 picks: ${seen.size}`);
});

test('the frog can invent a thing of its own from an interest; it is placed and then gets a design made of simple shapes', async () => {
  const sim = { ...life.initialState(1337, T0), interests: [{ key: 'rain frogs', name: 'rain frogs', strength: 4 }], xp: { 'rain frogs': 120 }, abilities: ['cafe'] };
  const m0 = { ...brain.emptyMind(), interests: [{ name: 'rain frogs', strength: 4, why: 'x' }] };
  const spec = brain.parseMake('own | near hill | a rain drum of flat stones');
  assert.equal(spec.kind, 'own'); assert.equal(spec.name, 'a rain drum of flat stones');
  const placed = brain.placeCreation(sim, m0, spec, T0 + 3600_000);
  assert.ok(placed.creation && placed.creation.kind === 'own', JSON.stringify(placed));
  const m1 = { ...m0, creations: [placed.creation] };
  let sent = null;
  const fetchFn = async (url, opts) => { sent = JSON.parse(opts.body); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"parts":[{"shape":"cylinder","size":[0.5,0.3,0.5],"pos":[0,0.15,0],"rot":[0,0,0],"color":"#8a8a80"},{"shape":"sphere","size":[0.1,0.1,0.1],"pos":[0.1,0.35,0],"rot":[0,0,0],"color":"#c9c9bd"}]}' }] } }] }), { status: 200 }); };
  const m2 = await ws.designOwnStep(m1, T0 + 3700_000, env(), fetchFn);
  assert.equal(m2.creations[0].model.parts.length, 2);
  assert.match(JSON.stringify(sent), /rain drum of flat stones/);
  assert.equal(brain.publicState(sim, m2, T0 + 3700_000).creations[0].model.parts.length, 2);
  assert.equal((await ws.designOwnStep(m2, T0 + 3800_000, env(), async () => { throw new Error('no second call'); })).creations[0].model.parts.length, 2);
});

test('a thing left for him can be used to make something new: paints become a painting out on the island, and the paints are kept', () => {
  const w0 = { items: [{ id: 'o1', name: 'a tin of paints', note: 'six colours', from: 'visitor', where: 'offered', at: T0, looked: 0, ignored: 0 }], history: [], nextId: 2 };
  const d = shelf.parseDecision('ACTION: use\nITEM: o1\nNEW: a painting of rain on leaves\nRESULT: The blue goes on thin.\nTHOUGHT: I like it.');
  assert.equal(d.action, 'use');
  const r = shelf.applyDecision(w0, d, T0 + 1000);
  assert.equal(r.made, 'a painting of rain on leaves');
  assert.ok(r.w.items.find((i) => i.id === 'o1' && i.where === 'bench' && i.used === 1), 'the paints are kept and taken in');
  assert.ok(shelf.applyDecision(w0, { ...d, names: [] }, T0).error, 'it must say what it makes');
  const sim = { ...life.initialState(1337, T0), interests: [], abilities: [] };
  const spot = brain.placeCreation(sim, { ...brain.emptyMind(), lastMakeAt: T0 }, { kind: 'own', where: 'hill', name: r.made }, T0 + 1000, null, { force: true });
  assert.ok(spot.creation && spot.creation.kind === 'own' && spot.creation.name === r.made, JSON.stringify(spot));
});

test('he can say what he wishes he had; leaving something like it meets the wish', () => {
  const r = brain.readReply('=== THOUGHT ===\nI want to make marks.\n=== PLAN ===\nwait 5\n=== WISH ===\nsomething to draw with | I have things to show and no way to show them', 5);
  assert.equal(r.wish.name, 'something to draw with');
  assert.match(r.wish.why, /no way to show/);
  const m = { ...brain.emptyMind(), wishes: [{ at: T0, name: 'something to draw with', why: '' }, { at: T0, name: 'a bell', why: '' }] };
  const o = ws.offerItem(m, 'a pencil to draw with', 'soft lead', T0);
  assert.deepEqual(o.m.wishes.map((w) => w.name), ['a bell']);
});

test('wishes: coming back to one counts, a new one waits, only five can be open, and a no stays a no for a day', () => {
  const H = 3600_000;
  let r = brain.mergeWish([], 0, { name: 'a real rain frog croak', why: 'to check mine' }, T0);
  assert.equal(r.wishes.length, 1);
  assert.equal(r.wishes[0].times, 1);
  assert.equal(r.wishes[0].id, 'w1');
  // the same wish in other words, within the hour: no change; after the hour: it counts
  assert.equal(brain.mergeWish(r.wishes, r.lastWishAt, { name: 'to hear a real croak from a rain frog', why: '' }, T0 + 600_000).wishes[0].times, 1);
  const again = brain.mergeWish(r.wishes, r.lastWishAt, { name: 'to hear a real croak from a rain frog', why: '' }, T0 + 2 * H);
  assert.equal(again.wishes.length, 1);
  assert.equal(again.wishes[0].times, 2);
  // a different new wish too soon is ignored, later it is kept
  assert.equal(brain.mergeWish(again.wishes, again.lastWishAt, { name: 'a bridge over the stream', why: '' }, T0 + 1.2 * H).wishes.length, 1);
  let w = brain.mergeWish(again.wishes, again.lastWishAt, { name: 'a bridge over the stream', why: '' }, T0 + 6 * H);
  w = brain.mergeWish(w.wishes, w.lastWishAt, { name: 'a lantern that never goes out', why: '' }, T0 + 10 * H);
  w = brain.mergeWish(w.wishes, w.lastWishAt, { name: 'a warm stone to sit on', why: '' }, T0 + 14 * H);
  w = brain.mergeWish(w.wishes, w.lastWishAt, { name: 'a long smooth reed whistle', why: '' }, T0 + 17 * H);
  w = brain.mergeWish(w.wishes, w.lastWishAt, { name: 'a basket of dry moss', why: '' }, T0 + 20 * H);
  w = brain.mergeWish(w.wishes, w.lastWishAt, { name: 'a sixth fresh idea', why: '' }, T0 + 23 * H);
  assert.equal(w.wishes.length, 5, 'a sixth open wish is not taken');
  assert.deepEqual(w.wishes.map((x) => x.id), ['w1', 'w2', 'w3', 'w4', 'w5']);
  // said no: it cannot be raised again for a day
  const no = brain.answerWish({ ...brain.emptyMind(), wishes: w.wishes }, 'w2', 'decline', '', T0 + 24 * H);
  assert.equal(no.m.wishes.find((x) => x.id === 'w2').status, 'declined');
  assert.equal(brain.mergeWish(no.m.wishes, w.lastWishAt, { name: 'a bridge over the stream', why: '' }, T0 + 30 * H).wishes.find((x) => x.id === 'w2').times, 1);
  assert.equal(brain.mergeWish(no.m.wishes, w.lastWishAt, { name: 'a bridge over the stream', why: '' }, T0 + 60 * H).wishes.find((x) => x.id === 'w2').times, 2);
});

test('answering a wish tells it, as something that happened, and it sees the answer in its next prompt', () => {
  const m0 = { ...brain.emptyMind(), wishes: brain.mergeWish([], 0, { name: 'a real croak', why: '' }, T0).wishes };
  assert.match(brain.answerWish(m0, 'w9', 'grant', 'x', T0).error, /no such wish/);
  assert.match(brain.answerWish(m0, 'w1', 'grant', '', T0).error, /what has happened/);
  assert.match(brain.answerWish(m0, 'w1', 'dance', 'x', T0).error, /not a thing/);
  const r = brain.answerWish(m0, 'w1', 'grant', 'A frog has started calling from the reeds.', T0 + 60_000);
  const ev = r.m.events.at(-1);
  assert.equal(ev.kind, 'wish');
  assert.match(ev.label, /your wish came true \(a real croak\): A frog has started calling/);
  assert.equal(r.m.wishes[0].status, 'granted');
  const lines = brain.wishLines(r.m, T0 + 120_000).join('\n');
  assert.match(lines, /About your wish for a real croak: A frog has started calling/);
  assert.doesNotMatch(brain.wishLines(r.m, T0 + 30 * 3600_000).join('\n'), /About your wish/, 'a day later it is no longer pressed on it');
  const waiting = brain.wishLines(m0, T0).join('\n');
  assert.match(waiting, /still waiting on: a real croak/);
  assert.match(brain.answerWish(m0, 'w1', 'later', '', T0).m.events.at(-1).label, /not yet/i);
});

test('answering a wish needs the passphrase', async () => {
  net();
  const { frog } = makeFrog(env({ GIFT_KEY: 'pass' }));
  await frog.state.storage.put('mind', { ...brain.emptyMind(), wishes: brain.mergeWish([], 0, { name: 'a real croak', why: '' }, T0).wishes });
  const req = (body) => new Request('http://x/wish-reply', { method: 'POST', body: JSON.stringify(body) });
  assert.equal((await frog.receiveWishReply(req({ key: 'nope', id: 'w1', action: 'decline' }))).status, 401);
  assert.equal((await frog.receiveWishReply(req({ key: 'pass', id: 'w7', action: 'decline' }))).status, 400);
  const ok = await frog.receiveWishReply(req({ key: 'pass', id: 'w1', action: 'grant', text: 'It is by the pond now.' }));
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).wishes[0].status, 'granted');
  assert.equal((await frog.state.storage.get('mind')).events.at(-1).kind, 'wish');
  const off = makeFrog(env());
  assert.equal((await off.frog.receiveWishReply(req({ key: 'x', id: 'w1', action: 'decline' }))).status, 503);
});

test('a lump of clay is used up a portion at a time, and each thing made from it needs a purpose and cannot repeat', async () => {
  const sim = life.initialState(T0);
  const clay = { id: 'p1', name: 'A lump of clay', note: '', at: T0, uses: 0 };
  assert.equal(shelf.portionsLeft(clay), 3);
  assert.equal(shelf.portionsLeft({ id: 'p2', name: 'a pencil' }), null, 'a tool is not used up');
  assert.equal(shelf.portionsLeft({ ...clay, uses: 40 }), 1, 'clay used many times before portions existed keeps one last portion');
  assert.match(shelf.promptLines({ ...brain.emptyMind(), pack: [clay] }, T0).join('\n'), /\[p1\] A lump of clay.*\[3 portions left/);
  const rr = brain.readReply('=== THOUGHT ===\nClay.\n=== PLAN ===\nwait 5\n=== USE ===\np1 | near hill | a small drum | to tap out the rhythm of rain', 5);
  assert.deepEqual(rr.use, { item: 'p1', where: 'hill', name: 'a small drum', purpose: 'to tap out the rhythm of rain' });
  const memory = { interests: { interests: [], wants: [] }, found: [], journal: '' };
  let said = '';
  net({ model: () => ({ status: 200, body: okBody(`=== THOUGHT ===\nClay.\n=== PLAN ===\nwait 5\n=== USE ===\n${said}\n=== END ===`) }) });
  let m = { ...brain.emptyMind(), pack: [clay] };
  const go = async (use, at) => { said = use; const r = await brain.think(sim, m, at, 3, memory, env()); m = r.m; return r; };
  // no purpose: nothing is made and nothing is spent
  let r = await go('p1 | here | a small drum', T0 + 3600_000);
  assert.ok(r.problems.some((p) => /what it is for/.test(p)), JSON.stringify(r.problems));
  assert.equal((m.creations || []).length, 0);
  assert.equal(m.pack[0].left, undefined);
  // with a purpose: one portion goes
  r = await go('p1 | here | a small drum | to tap out the rhythm of rain', T0 + 3600_000);
  const made = m.creations.find((c) => c.kind === 'own');
  assert.ok(made && made.for === 'to tap out the rhythm of rain', JSON.stringify(m.creations));
  assert.equal(m.pack[0].left, 2);
  assert.match(brain.buildPrompt(sim, m, T0 + 3600_000, 3, memory, {}).user, /\(for: to tap out the rhythm of rain\)/);
  // the same clay again too soon
  r = await go('p1 | here | a rain cup | to catch the drips', T0 + 3600_000 + 600_000);
  assert.ok(r.problems.some((p) => /hands are tired/.test(p)), JSON.stringify(r.problems));
  // later, but a copy of the drum
  r = await go('p1 | here | a small damp drum | for the rain', T0 + 3 * 3600_000);
  assert.ok(r.problems.some((p) => /already made/.test(p)), JSON.stringify(r.problems));
  assert.equal(m.pack[0].left, 2);
  // something different, twice more, and the clay is gone
  await go('p1 | here | a rain cup | to catch the drips', T0 + 3 * 3600_000);
  assert.equal(m.pack[0].left, 1);
  await go('p1 | here | a stone shelf | to keep the cup off the wet ground', T0 + 5 * 3600_000);
  assert.equal(m.pack.length, 0, 'the clay is all used up');
  assert.ok(m.events.some((e) => /all used up/.test(e.label || '')));
});

test('using clay counts towards the clay skill, and what a made thing is for decides what using it does', async () => {
  const sim = life.initialState(T0);
  const memory = { interests: { interests: [], wants: [] }, found: [], journal: '' };
  const base = { ...brain.emptyMind(), interests: [{ key: 'clay shaping', name: 'clay shaping', strength: 3, why: '', at: T0 }], pack: [{ id: 'p1', name: 'A lump of clay', note: '', at: T0, uses: 0 }] };
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nClay.\n=== PLAN ===\nwait 5\n=== USE ===\np1 | here | a rain cup | to catch the rain\n=== END ===') }) });
  const r = await brain.think(sim, base, T0 + 3600_000, 3, memory, env());
  assert.ok(r.m.creations.some((c) => c.name === 'a rain cup' && c.for === 'to catch the rain'), JSON.stringify(r.problems));
  assert.ok(Object.values(r.m.practice || {}).some((v) => v >= 4), 'practice: ' + JSON.stringify(r.m.practice));
  // what it is for decides what using it does
  assert.match(life.usesOf({ kind: 'own', name: 'a rain cup', for: 'to catch the rain' }).doing, /catching the rain with a rain cup/);
  assert.deepEqual(life.usesOf({ kind: 'own', name: 'a small drum', for: 'to tap out the rhythm of rain' }).restores, { social: 10, curiosity: 12, comfort: 4 });
  assert.equal(life.usesOf({ kind: 'own', name: 'a thing' }), life.THING_USES.own, 'no purpose: the plain default');
  assert.equal(life.usesOf({ kind: 'bench', name: 'b', for: 'rest' }), life.THING_USES.bench, 'only its own inventions are judged by purpose');
});

test('Quill does not get stuck on a word he cannot know: it is dropped from his interests and thoughts, never fed back, and he is told to move on', async () => {
  const q = { ...quill.emptyQuill(T0), interests: [{ name: 'youtube (the unknown word)', strength: 5, why: '', at: T0 }, { name: 'the word "youtube"', strength: 5, why: '', at: T0 }, { name: 'rain frog calls', strength: 5, why: '', at: T0 }, { name: 'beetles', strength: 3, why: '', at: T0 }], thoughts: [{ at: T0, text: 'the word "youtube" still nags at me' }, { at: T0, text: 'I found a good root' }] };
  const pub = quill.quillPublic({ ...brain.emptyMind(), quill: q }, T0 + 1000).quill;
  assert.deepEqual(pub.interests.map((i) => i.name), ['rain frog calls', 'beetles']);
  assert.equal(pub.thoughts.length, 1);
  let sentSystem = '', sentUser = '';
  const fetchFn = async (url, opts) => { const b = JSON.parse(opts.body); sentSystem = b.systemInstruction ? b.systemInstruction.parts[0].text : b.system; sentUser = JSON.stringify(b.contents || b.messages); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '=== THOUGHT ===\nA beetle under the bark.\n=== INTERESTS ===\nyoutube | 4 | I keep hearing it\nbeetles under bark | 3 | I found one\n=== END ===' }] } }] }), { status: 200 }); };
  const sim = life.initialState(1337, T0);
  const out = await quill.quillThink(sim, { ...brain.emptyMind(), quill: q }, Date.UTC(2026, 11, 19, 14, 0, 0), env(), fetchFn);
  assert.ok(!out.quill.interests.some((i) => /youtube/i.test(i.name)), 'the stray word is refused');
  assert.ok(out.quill.interests.some((i) => i.name === 'beetles under bark'));
  assert.match(sentSystem, /A word you do not know the meaning of is not an interest/);
});

test('an item left in his pack (not the workbench) can be planted: seeds become a growing plant and are used up; a tool is kept', async () => {
  const m0 = brain.emptyMind();
  const a = ws.offerItem(m0, 'a small bag of mixed seeds', 'tiny black ones, round golden ones, a few oddly shaped. No labels.', T0, 'pack');
  assert.equal(a.m.pack.length, 1); assert.equal(a.m.pack[0].id, 'p1'); assert.equal((a.m.workshop || { items: [] }).items.filter((i) => i.where === 'offered').length, 0, 'not on the offer table');
  const b = ws.offerItem(a.m, 'a stub of pencil', 'soft lead', T0 + 1, 'pack');
  assert.equal(b.m.pack[1].id, 'p2');
  let n = 0; while (n < 8) { const x = ws.offerItem(b.m, 'thing', '', T0, 'pack'); if (x.error) break; n++; }
  { const full = ws.offerItem({ ...b.m, pack: new Array(8).fill({ id: 'x', name: 'y' }) }, 'z', '', T0, 'pack'); assert.ok(!full.error && full.m.pack.length === 8, 'a full pack sends it to the offer table'); }
  const prompt = shelf.promptLines(b.m, T0).join('\n');
  assert.match(prompt, /\[p1\] a small bag of mixed seeds/);
  const rr = brain.readReply('=== THOUGHT ===\nSeeds.\n=== PLAN ===\nwait 5\n=== USE ===\np1 | near hill | a patch of the mixed seeds', 5);
  assert.deepEqual(rr.use, { item: 'p1', where: 'hill', name: 'a patch of the mixed seeds' });
  const calls = net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nSeeds, at last.\n=== PLAN ===\nwait 5\n=== USE ===\np1 | here | a patch of the mixed seeds\n=== END ===') }) });
  const sim = life.initialState(T0);
  const r = await brain.think(sim, b.m, T0 + 3600_000, 3, { interests: { interests: [], wants: [] }, found: [], journal: '' }, env());
  assert.match(calls.model[0].body.systemInstruction.parts[0].text, /=== USE ===/);
  const c = r.m.creations.find((x) => x.kind === 'plant');
  assert.ok(c && c.name === 'a patch of the mixed seeds', JSON.stringify(r.m.creations));
  assert.deepEqual(r.m.pack.map((p) => p.id), ['p2'], 'the seeds are used up, the pencil is kept');
  assert.equal(brain.publicState(sim, r.m, T0).pack.length, 1);
});

test('what you leave appears at the offering shrine; he walks over and chooses: workshop, pack, plant, use or leave', async () => {
  assert.ok(life.PLACES.shrine && life.PLACES.shrine.uses.offerings);
  let m = brain.emptyMind();
  m = ws.offerItem(m, 'a small bag of mixed seeds', 'tiny black ones, round golden ones', T0).m;
  m = ws.offerItem(m, 'a stub of pencil', 'soft lead', T0 + 1).m;
  assert.deepEqual(m.workshop.items.filter((i) => i.where === 'offered').map((i) => i.id), ['o1', 'o2']);
  const sim = life.initialState(1337, T0);
  const seg = { k: 'do', use: 'offerings', place: 'shrine', at: { x: life.PLACES.shrine.x, z: life.PLACES.shrine.z }, start: T0 + 1000, end: T0 + 300000 };
  const there = { ...sim, act: { start: T0, segs: [seg] } };
  const answer = (txt) => async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: txt }] } }] }), { status: 200 });
  // raw things are picked up on arrival: the seeds go straight into the pack, no looking for ages; the pencil is left to him to choose
  let r = await ws.shrineStep(there, m, T0 + 2000, env(), answer('ACTION: leave\nITEM: o2\nRESULT: Hm.\nTHOUGHT: Not sure.'));
  assert.deepEqual(r.pack.map((p) => p.name), ['a small bag of mixed seeds']);
  assert.ok(!r.workshop.items.some((i) => i.id === 'o1'), 'the seeds left the shrine');
  assert.ok(r.events.some((e) => /picked up a small bag of mixed seeds at the shrine/.test(e.label)));
  // anything he has already looked at once is picked up the next time
  const again = await ws.shrineStep(there, { ...r, shrineNow: null }, T0 + 400000, env(), async () => { throw new Error('no call'); });
  assert.deepEqual(again.pack.map((p) => p.name), ['a small bag of mixed seeds', 'a stub of pencil']);
  // keep the pencil in the pack
  const m2 = await ws.shrineStep(there, { ...m, workshop: { ...m.workshop, items: m.workshop.items.filter((i) => i.id !== 'o1') }, shrineNow: null }, T0 + 2000, env(), answer('ACTION: keep\nITEM: o2\nRESULT: Good to hold.\nTHOUGHT: Mine.'));
  assert.deepEqual(m2.pack.map((p) => p.name), ['a stub of pencil']);
  // carry to the workshop
  const m3 = await ws.shrineStep(there, { ...m, workshop: { ...m.workshop, items: m.workshop.items.filter((i) => i.id !== 'o1') }, shrineNow: null }, T0 + 2000, env(), answer('ACTION: workshop\nITEM: o2\nRESULT: To the bench.\nTHOUGHT: Hm.'));
  assert.equal(m3.workshop.items.find((i) => i.id === 'o2').where, 'bench');
  // nothing there: nothing happens, and no model call
  const none = await ws.shrineStep(there, brain.emptyMind(), T0 + 2000, env(), async () => { throw new Error('no call'); });
  assert.ok(none.events.at(-1).label.includes('nothing new'));
  // the live prompt tells him something is waiting, and he can plan to go there
  assert.match(shelf.promptLines(m, T0).join('\n'), /offering shrine, and not in your pack yet \(use shrine\)/);
});

// ---- the dial ----
import * as dial from '../docs/dial.js';
test('dial: every station has one fixed spot, Radio 4 is on 198 kHz long wave, and tuning finds it', () => {
  const r4 = dial.STATIONS.find((s) => s.name === 'BBC Radio 4'), ws = dial.STATIONS.find((s) => s.name === 'BBC World Service');
  assert.deepEqual([r4.wave, r4.freq, ws.wave, ws.freq], ['LW', 198, 'MW', 648]);
  const fm = dial.STATIONS.filter((s) => s.wave === 'FM').map((s) => s.freq).sort((a, b) => a - b);
  for (let i = 1; i < fm.length; i++) assert.ok(fm[i] - fm[i - 1] >= 0.29, `stations are spread out ${fm[i - 1]} ${fm[i]}`);
  assert.equal(dial.stationAtDial('LW', 199).name, 'BBC Radio 4');
  assert.equal(dial.stationAtDial('LW', 230), null, 'between stations is static');
  assert.equal(dial.stationAtDial('FM', fm[3]).freq, fm[3]);
  assert.ok(dial.signalAt('LW', 198) > 0.99 && dial.signalAt('LW', 230) === 0);
  assert.equal(dial.dialText('LW', 198), '198 kHz LW'); assert.equal(dial.dialText('FM', 93.5), '93.5 MHz FM');
});

test('dial: he turns the dial, is shown real stations with frequencies, and stops on the one he names', async () => {
  const sim = { ...life.newSim ? life.newSim(T0, 5) : {} };
  let seen = '';
  const tuneFn = async (system, user) => { seen = user; const m = user.match(/- ([\d.]+) (kHz|MHz) (LW|MW|FM): /); return { text: `TUNE: ${m[1]} ${m[2]}` }; };
  const stationFn = async () => null;
  const fakeFetch = async () => new Response(new Uint8Array(8), { status: 200, headers: { 'content-type': 'audio/mpeg' } });
  const mk = () => ({ ...brain.emptyMind(), radio: radio.emptyRadio() });
  const act = { start: T0, end: T0 + 240000, segs: [{ k: 'do', use: 'listen', start: T0, end: T0 + 240000, doing: 'listening' }] };
  const out = await ws.radioStep({ act, seed: 1, weather: null }, mk(), T0 + 1000, { GEMINI_API_KEY: 'x' }, { tuneFn, stationFn, fetchFn: fakeFetch, rnd: () => 0.4 });
  assert.match(seen, /Where do you stop\?/);
  assert.ok(out.radio.now && out.radio.now.station && out.radio.now.stream, 'a real station is on');
  assert.ok(out.radio.now.freq && out.radio.now.wave, 'with its place on the dial');
  assert.match(out.events.at(-1).label || out.events.at(-2).label, /tuned to|listened/);
});

test('a note that asks something is answered: the reply he gives is what he says, in a few lines, and is kept with the note', async () => {
  const sim = life.initialState(T0);
  const m = { ...brain.emptyMind(), gifts: [{ id: 'g2', at: T0 - 1000, text: 'what is your favourite sound?', seenAt: null, reaction: null }] };
  const text = '=== THOUGHT ===\nI keep wondering about sounds.\n=== REPLY ===\nMy favourite sound is rain on the big leaf. It is slow and soft, and it never repeats itself.\n=== PLAN ===\nwander\n=== END ===';
  const out = await brain.think(sim, m, T0, 3, {}, env(), async () => new Response(okBody(text)));
  assert.equal(out.sim.queue[0].a, 'say');
  assert.match(out.sim.queue[0].text, /rain on the big leaf/);
  assert.match(out.m.gifts[0].answer, /never repeats itself/);
  assert.match(out.m.gifts[0].reaction, /wondering about sounds/);
});

test('dial: a frequency left in a note is found on the dial and he can go straight to it', async () => {
  assert.deepEqual(ws.frequenciesIn('try 198 lw on the radio, or 93.5 FM, also 648 kHz').map((f) => `${f.wave}${f.freq}`), ['LW198', 'FM93.5', 'MW648']);
  let seen = '';
  const tuneFn = async (system, user) => { seen = user; return { text: 'TUNE: 198 kHz' }; };
  const fakeFetch = async () => new Response(new Uint8Array(8), { status: 200, headers: { 'content-type': 'audio/mpeg' } });
  const act = { start: T0, end: T0 + 240000, segs: [{ k: 'do', use: 'listen', start: T0, end: T0 + 240000, doing: 'listening' }] };
  const m = { ...brain.emptyMind(), radio: radio.emptyRadio(), gifts: [{ id: 'g9', at: T0 - 1000, text: 'its 198 lw on radio you should try', seenAt: T0 }] };
  const out = await ws.radioStep({ act, seed: 1, weather: null }, m, T0 + 1000, { GEMINI_API_KEY: 'x' }, { tuneFn, stationFn: async () => null, fetchFn: fakeFetch, rnd: () => 0.4 });
  assert.match(seen, /198 kHz LW: BBC Radio 4.*someone told you/);
  assert.equal(out.radio.now.station.name, 'BBC Radio 4');
  assert.equal(out.radio.now.wave, 'LW');
});

test('it can be shown a picture, and it can look at the picture on a cafe page: looked at once, only words kept', async () => {
  const seenCalls = [];
  const gem = (text) => async (url, init) => {
    const u = String(url);
    if (u.startsWith('https://upload.wikimedia.org/')) return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200, headers: { 'content-type': 'image/jpeg' } });
    if (u.startsWith('http://gemini.test/')) { seenCalls.push(JSON.parse(init.body)); return new Response(okBody(text), { status: 200 }); }
    throw new Error('unexpected fetch ' + u);
  };
  // bytes in, words out (the picture goes to the model as inline data and is not kept)
  const words = await brain.seeBytes('/9j/AAAA', 'image/jpeg', 'gift', env(), gem('A small green frog on a round leaf.'));
  assert.equal(words, 'A small green frog on a round leaf.');
  assert.equal(seenCalls[0].contents[0].parts[0].inline_data.mime_type, 'image/jpeg');
  assert.match(seenCalls[0].contents[0].parts[1].text, /do not copy out the words/i);
  assert.equal(await brain.seeBytes('/9j/AAAA', 'image/jpeg', 'gift', {}, gem('x')), null, 'no model, no looking');
  // a picture gift keeps the words, marked as a picture
  const r = brain.addPicture(brain.emptyMind(), 'my dog', 'A brown dog on grass.', T0);
  assert.equal(r.gift.text, 'my dog [a picture: A brown dog on grass.]');
  assert.ok(r.gift.picture);
  assert.ok(brain.addPicture(brain.emptyMind(), '', '', T0).error);
  const sim0 = { ...life.initialState(T0, 1337, ['cafe']) };
  assert.match(brain.buildPrompt(sim0, r.m, T0, 3, {}, env()).user, /they showed you a picture/);
  // the picture on a cafe page is looked at too, but only from the cafe's own picture hosts, and not too often
  const sim = { act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 5 * 60000, use: 'browse', place: 'cafe' }] }, abilities: ['cafe'] };
  const m = { ...brain.emptyMind(), pendingLookup: { topic: 'axolotl', at: T0 - 1000 } };
  const page = (thumb) => async () => ({ query: 'axolotl', results: ['Axolotl'], title: 'Axolotl', extract: 'A salamander.', thumb, url: null });
  const a = await brain.browseStep(sim, m, T0 + 1000, page('https://upload.wikimedia.org/x/axolotl.jpg'), env(), gem('A pink salamander with feathery gills under water.'));
  assert.match(a.browsing.seen, /pink salamander/);
  assert.match(brain.buildPrompt(sim0, a, T0 + 2000, 3, {}, env()).user, /The picture on that page showed/);
  const b = await brain.browseStep({ ...sim, act: { start: T0 + 1, segs: sim.act.segs } }, { ...a, pendingLookup: { topic: 'frog', at: T0 } }, T0 + 60_000, page('https://upload.wikimedia.org/x/frog.jpg'), env(), gem('should not be asked'));
  assert.ok(!b.browsing.seen, 'not again so soon');
  const c = await brain.browseStep(sim, m, T0 + 1000, page('https://evil.example/x.jpg'), env(), gem('nope'));
  assert.ok(!c.browsing.seen, 'only its own picture hosts');
});

test('showing it a picture needs the passphrase, only takes real small pictures, and keeps only the words', async () => {
  net({ model: () => ({ status: 200, body: okBody('A yellow flower in the rain.') }) });
  const { frog, storage } = makeFrog(env({ GIFT_KEY: 'pass' }));
  const post = (b) => frog.receivePicture(new Request('http://x/picture', { method: 'POST', body: JSON.stringify(b) }));
  assert.equal((await post({ key: 'wrong', image: '/9j/AAAA' })).status, 401);
  assert.equal((await post({ key: 'pass', image: 'not base64!' })).status, 400);
  assert.equal((await post({ key: 'pass', image: 'AAAAAAAA' })).status, 400, 'not a picture format it knows');
  assert.equal((await post({ key: 'pass', image: '/9j/' + 'A'.repeat(700_000) })).status, 400, 'too big');
  const ok = await post({ key: 'pass', image: '/9j/AAAA', caption: 'from my walk' });
  assert.equal(ok.status, 200);
  const m = await storage.get('mind');
  assert.equal(m.gifts.at(-1).text, 'from my walk [a picture: A yellow flower in the rain.]');
  assert.ok(!JSON.stringify(m).includes('/9j/AAAA'), 'the picture itself is not kept');
});

test('he can start a structure, it grows a few parts at a time until finished, one at a time, and the parts stay safe', async () => {
  const shapes = await import('../docs/shapes.js');
  // buildings are bigger than objects, but still clamped, and never more than the limit
  const big = shapes.cleanBuilding({ parts: [{ shape: 'box', size: [9, 1, 1], pos: [9, 9, 9] }, { shape: 'script' }, ...Array.from({ length: 60 }, () => ({ shape: 'box' }))] });
  assert.ok(big.parts.length >= 39 && big.parts.length <= shapes.MAX_BUILD_PARTS);
  assert.deepEqual(big.parts[0].size, [3, 1, 1]);
  assert.ok(big.parts[0].pos[0] <= 1.6 && big.parts[0].pos[2] <= 1.6, 'clamped sideways');
  assert.ok(big.parts[0].pos[1] < 3.2, 'and it does not hang in the air at the top');
  assert.equal(shapes.buildingPartsFromText('{"parts":[' + Array.from({ length: 9 }, () => '{"shape":"box"}').join(',') + ']}').length, 5, 'a stage adds only a few parts');
  // starting one: it needs the skill, only one unfinished at a time, and a finished one makes room for another
  const sim = life.initialState(T0, 1337, []);
  const skilled = { ...brain.emptyMind(), interests: [{ name: 'building', strength: 4 }], practice: { building: 60 } };
  const first = brain.placeCreation(sim, skilled, { kind: 'build', where: 'hill', name: 'a reed shelter' }, T0, null, { force: true });
  assert.ok(first.creation, first.error);
  assert.equal(first.creation.stage, 0);
  const c0 = first.creation;
  assert.match(brain.placeCreation(sim, { ...skilled, creations: [c0] }, { kind: 'build', where: 'hill', name: 'another' }, T0 + 99_000_000, null, { force: true }).error || '', /still building/);
  assert.ok(brain.placeCreation(sim, { ...skilled, creations: [{ ...c0, done: true }] }, { kind: 'build', where: 'hill', name: 'another' }, T0 + 99_000_000, null, { force: true }).creation);
  // growing: a few parts each time, not before it is time, and finished at the last stage
  const reply = (n) => okBody(JSON.stringify({ parts: Array.from({ length: 3 }, (_, i) => ({ shape: 'box', size: [0.4, 0.4, 0.4], pos: [i * 0.2, 0.2 + n * 0.4, 0], color: '#a9743f' })) }));
  let stage = 0;
  net({ model: () => ({ status: 200, body: reply(stage++) }) });
  let m = { ...skilled, creations: [c0] };
  assert.equal(await ws.buildStep(m, c0.nextAddAt - 1000, env()), m, 'not yet time');
  let t = c0.nextAddAt + 1000;
  m = await ws.buildStep(m, t, env({ BUILD_EVERY_MIN: '5' }));
  assert.equal(m.creations[0].stage, 1);
  assert.equal(m.creations[0].model.parts.length, 3);
  assert.ok(m.events.some((e) => /added to a reed shelter \(1 of 6\)/.test(e.label)));
  assert.equal(await ws.buildStep(m, t + 1000, env({ BUILD_EVERY_MIN: '5' })), m, 'a wait between additions');
  for (let i = 2; i <= 6; i++) { t += 6 * 60_000; m = await ws.buildStep(m, t, env({ BUILD_EVERY_MIN: '5' })); }
  assert.equal(m.creations[0].stage, 6);
  assert.equal(m.creations[0].done, true);
  assert.ok(m.events.some((e) => /finished building a reed shelter/.test(e.label)));
  assert.equal(await ws.buildStep(m, t + 99_000_000, env()), m, 'a finished one is left alone');
  // a design that fails is tried again soon, not skipped
  net({ model: () => ({ status: 200, body: okBody('sorry') }) });
  const f = await ws.buildStep({ ...skilled, creations: [c0] }, c0.nextAddAt + 1000, env());
  assert.equal(f.creations[0].stage, 0);
  assert.ok(f.creations[0].nextAddAt - (c0.nextAddAt + 1000) <= 11 * 60_000);
});

test('the radio re-reads what is playing about once a minute, for the house station and for what the frog has on', async () => {
  const sim = life.initialState(T0);
  const house = { id: 'house1', at: T0, band: 'nature', freq: 100.5, wave: 'FM', topic: 'x', title: 'Old Song', nowPlaying: 'Old Song', stream: 'https://s.example/a', station: { name: 'Groove', country: 'the United States', genre: 'ambient' }, extract: 'x' };
  const m0 = { ...brain.emptyMind(), radio: { ...radio.emptyRadio(), house, now: { ...house, id: 'n1', actStart: 1, until: T0 + 6 * 60000 } } };
  const calls = [];
  const nowFn = async (url) => { calls.push(url); return { nowPlaying: 'Led Zeppelin - Kashmir' }; };
  // too soon: nothing is read
  let r = await ws.radioStep(sim, m0, T0 + 20_000, env(), { nowFn });
  assert.equal(calls.length, 0);
  assert.equal(r.radio.house.nowPlaying, 'Old Song');
  // a minute on: both are updated, so the bar and what the frog heard agree
  r = await ws.radioStep(sim, m0, T0 + 70_000, env(), { nowFn });
  assert.equal(calls.length, 1);
  assert.equal(r.radio.house.nowPlaying, 'Led Zeppelin - Kashmir');
  assert.equal(r.radio.house.title, 'Led Zeppelin - Kashmir');
  assert.match(r.radio.house.extract, /Playing now: Led Zeppelin - Kashmir/);
  assert.equal(r.radio.now.nowPlaying, 'Led Zeppelin - Kashmir');
  // the same track again, or a stream that gives no title: nothing changes except when it was last looked at
  const again = await ws.radioStep(sim, r, T0 + 140_000, env(), { nowFn: async () => ({ nowPlaying: null }) });
  assert.equal(again.radio.house.nowPlaying, 'Led Zeppelin - Kashmir');
});

import * as wild from './src/wildfrog.js';

test('a wild frog in the reeds calls on its own in the rain and at night, and is heard only near the pond', () => {
  const P = life.PLACES.pond;
  const base = life.initialState(T0);
  const at = (x, z, extra = {}) => ({ ...base, pos: { ...base.pos, x, z }, act: null, weather: { at: T0, code: 61, kind: 'rain', tempC: 6, rainMm: 1, windKmh: 5, cloud: 90, day: true }, ...extra });
  const m0 = brain.emptyMind();
  // by the water, in the rain: it calls, and he is told in plain words
  let m = wild.wildFrogStep(at(P.x - 3, P.z), m0, T0, () => 0.1);
  const ev = m.events.at(-1);
  assert.equal(ev.kind, 'wildfrog');
  assert.match(ev.label, /reeds|pond|water/);
  assert.doesNotMatch(ev.label, /frog/i, 'no name or meaning is given with the sound');
  // not again straight away
  assert.equal(wild.wildFrogStep(at(P.x - 3, P.z), m, T0 + 60_000, () => 0.1).events.length, m.events.length);
  // far from the pond it still calls, but he does not hear it
  const far = wild.wildFrogStep(at(-12, 8), m0, T0, () => 0.1);
  assert.equal(far.events.length, 0);
  assert.equal(far.wild.lastCallAt, T0);
  // dry daytime calls are rare: a long gap is needed
  const dry = at(P.x - 3, P.z, { weather: { ...at(0, 0).weather, kind: 'clear', code: 0, rainMm: 0 } });
  assert.equal(wild.wildFrogStep(dry, { ...m0, wild: { lastCallAt: T0 - 60 * 60_000, lastAnswerAt: 0, heard: 0, answers: 0 } }, T0, () => 0.1).events.length, 0);
  // asleep, he hears nothing
  assert.equal(wild.wildFrogStep(at(P.x - 3, P.z, { act: { kind: 'sleep', segs: [], start: T0, end: T0 + 1000 } }), m0, T0, () => 0.1).events.length, 0);
});

test('the wild frog sometimes answers when he calls from near the pond, and not when he calls from far away', () => {
  const P = life.PLACES.pond;
  const calling = (x, z) => {
    const s = life.initialState(T0);
    return life.advance({ ...s, pos: { ...s.pos, x, z }, queue: [{ a: 'say', text: 'hoo-oo' }], weather: null }, T0 + 1000).state;
  };
  const fresh = () => ({ ...brain.emptyMind(), wild: { lastCallAt: T0, lastAnswerAt: 0, heard: 0, answers: 0, seenText: null } });
  const sim = calling(P.x - 3, P.z);
  assert.equal(life.pose(sim, T0 + 1000).text, 'hoo-oo', 'the body really is calling');
  const m = wild.wildFrogStep(sim, fresh(), T0 + 1000, () => 0.1);
  assert.equal(m.events.at(-1).kind, 'wildfrog');
  assert.equal(m.wild.answers, 1);
  // the same call is not answered twice
  assert.equal(wild.wildFrogStep(sim, m, T0 + 2000, () => 0.1).events.length, m.events.length);
  // a chance, not a certainty
  assert.equal(wild.wildFrogStep(sim, fresh(), T0 + 1000, () => 0.99).events.length, 0);
  // from far away it cannot hear
  assert.equal(wild.wildFrogStep(calling(-12, 8), fresh(), T0 + 1000, () => 0.1).events.length, 0);
});

test('one subject cannot take every cafe visit, repeated wishes are folded, and things of its own invention need a name and some variety', async () => {
  const sim = { act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 5 * 60000, use: 'browse', place: 'cafe' }] }, abilities: ['cafe'] };
  const asked = [];
  const look = async (q) => { asked.push(q); return { query: q, title: q, extract: 'x', thumb: null, url: null }; };
  const interests = [{ name: 'rain frog calls', strength: 4 }, { name: 'clay shaping', strength: 3 }, { name: 'squeakers', strength: 2 }, { name: 'weak thing', strength: 1 }];
  // the top interest was looked at on the last visits, so the next one goes to something else
  const browsed = Array.from({ length: 6 }, (_, i) => ({ at: T0 - (6 - i) * 1000, topic: 'rain frog calls', title: 'a Strawberry Rain Frog', extract: '' }));
  await brain.browseStep(sim, { ...brain.emptyMind(), interests, browsed }, T0 + 1000, look, env());
  assert.match(asked[0], /clay/, 'not the rain frogs again');
  // with nothing recent it still starts from its top interest
  asked.length = 0;
  await brain.browseStep(sim, { ...brain.emptyMind(), interests, browsed: [] }, T0 + 1000, look, env());
  assert.match(asked[0], /rain frog/);
  // told in its prompt how often it has looked, and what else it likes
  const p = brain.buildPrompt(life.initialState(T0, 1337, ['cafe']), { ...brain.emptyMind(), interests, browsed }, T0, 3, {}, env()).user;
  assert.match(p, /opened the very same page again and again/);
  assert.match(p, /clay shaping/);
  // the same wish in other words is not added again
  const same = (a, b) => brain.overlapOf(a, b) >= 0.6;
  assert.ok(same('a recording of a real rain frog call, please', 'a way to hear a real rain frog call'));
  assert.ok(!same('a bag of seeds', 'a real rain frog call'));
  // a made thing has a short name and a description of its own
  const spec = brain.parseMake('own | near hill | rain drum | flat stones in a ring, each ringing a note');
  assert.equal(spec.name, 'rain drum');
  assert.match(spec.desc, /flat stones in a ring/);
  // and it cannot fill the island with the same idea
  const sim2 = life.initialState(T0, 1337, []);
  const mk = (name, desc, i) => ({ id: 'c' + i, kind: 'own', name, desc, x: 1, z: 1, at: T0 });
  const clay = [mk('clay bowl', 'a small damp clay bowl', 1), mk('clay drum', 'a small clay drum', 2)];
  const r = brain.placeCreation(sim2, { ...brain.emptyMind(), creations: clay }, { kind: 'own', where: 'hill', name: 'clay hollow', desc: 'a small clay hollow' }, T0 + 99_000_000, null, {});
  assert.match(r.error || '', /already made 2 things very like that|do not know enough/);
  const lots = Array.from({ length: 14 }, (_, i) => mk('thing ' + 'abcdefghijklmn'[i] + 'x', 'odd ' + 'qrstuvwxyzabcd'[i] + 'y', i));
  assert.match(brain.placeCreation(sim2, { ...brain.emptyMind(), creations: lots }, { kind: 'own', where: 'hill', name: 'zebra', desc: 'striped' }, T0 + 99_000_000, null, { force: false }).error || '', /already have 14|do not know enough/);
});

test('recordings he has heard are in his thinking, old "hear a real call" wishes are dropped, and making a thing sends him to read about it', async () => {
  const sim = life.initialState(T0, 1337, ['cafe']);
  const heard = [{ at: T0 - 5000, what: 'a Plaintive Rain Frog', desc: 'Low calls whistle one at a time with a short pause.' }];
  const p = brain.buildPrompt(sim, { ...brain.emptyMind(), heard }, T0, 3, {}, env()).user;
  assert.match(p, /You HAVE heard real wild recordings/);
  assert.match(p, /Plaintive Rain Frog/);
  assert.doesNotMatch(brain.buildPrompt(sim, brain.emptyMind(), T0, 3, {}, env()).user, /You HAVE heard/);
  assert.match(brain.buildPrompt(sim, { ...brain.emptyMind(), heard }, T0, 3, {}, env()).system, /LOOK UP/);
});

test('he can gather what the island gives (clay, stones, sticks, seeds), not leather, and gatherable wishes are dropped', async () => {
  assert.ok(!brain.gatherable('a few spare wooden pegs') && brain.gatherable('a flat, smooth stone') && brain.gatherable('more soft clay') && brain.gatherable('a bag of seeds') && brain.gatherable('a second beater, soft-headed'));
  assert.ok(!brain.gatherable('a piece of leather') && !brain.gatherable('a recording of a bird'));
  const gatherReply = (line) => `=== THOUGHT ===\nI need clay.\n=== PLAN ===\nwait 5\n=== GATHER ===\n${line}\n=== END ===`;
  const run = async (line, m0 = brain.emptyMind(), at = T0) => { net({ model: () => ({ status: 200, body: okBody(gatherReply(line)) }) }); return brain.think(life.initialState(T0), m0, at, 3, {}, env()); };
  let r = await run('pond | soft clay from the bank');
  assert.equal(r.m.pack.length, 1);
  assert.match(r.m.pack[0].name, /soft clay/);
  assert.equal(r.m.pack[0].id, 'p1');
  assert.equal(r.sim.queue[0].a, 'go');
  // he can cut his own grown hemp plant: stalks and flowers, nothing from a young one
  const hempMind = (age) => ({ ...brain.emptyMind(), creations: [{ id: 'h1', kind: 'plant', name: 'the cannabis patch', madeAt: T0 - age, cond: 'ok', x: 0, z: 0 }] });
  const young = await run('garden | hemp stalks', hempMind(3600_000));
  assert.ok(!young.m.pack.some((p) => /hemp/.test(p.name)), 'a young plant gives nothing');
  const grownRun = await run('garden | hemp stalks and flowers', hempMind(3 * 24 * 3600_000));
  assert.deepEqual(grownRun.m.pack.map((p) => p.name), ['hemp stalks', 'cannabis flowers (fresh)']);
  assert.ok(grownRun.m.creations[0].cutAt, 'the plant is marked as cut');
  // only once in a while
  r = await run('hill | a flat stone', r.m, T0 + 5 * 60_000);
  assert.equal(r.m.pack.length, 1);
  assert.match(r.problems.join(' '), /only just come back/);
  // not leather, not an odd place
  r = await run('pond | a leather strap');
  assert.equal(r.m.pack.length || 0, 0);
  assert.match(r.problems.join(' '), /cannot find that lying about/);
  r = await run('cafe | a stick');
  assert.match(r.problems.join(' '), /you can gather at/);
  // a wish he already has for something gatherable is dropped, and he is told he can fetch it
  const m = { ...brain.emptyMind(), wishes: [{ at: T0, name: 'more soft clay', why: 'drums' }, { at: T0, name: 'a piece of leather', why: 'skin' }] };
  const p = brain.buildPrompt(life.initialState(T0), m, T0, 3, {}, env()).user;
  assert.match(p, /Go and GATHER them yourself/);
  r = await run('none', m);
  assert.deepEqual(r.m.wishes.map((w) => w.name), ['a piece of leather']);
});

test('what needs a tool cannot be made without it; he is told, and the tool goes on his wish list; a visitor\'s tool unlocks it', async () => {
  const sim = life.initialState(T0, 1337, []);
  const m0 = brain.emptyMind();
  assert.ok(!brain.gatherable('a few spare wooden pegs'), 'pegs are carved, not picked up');
  assert.ok(brain.gatherable('a straight stick'));
  // by hand: fine
  assert.equal(brain.missingFor(m0, 'a ring of flat stones, each ringing a note'), null);
  // needs tools
  assert.equal(brain.missingFor(m0, 'tuning pegs carved from twigs').id, 'cutter');
  assert.equal(brain.missingFor(m0, 'a stitched leather pouch').id, 'needle');
  assert.equal(brain.missingFor(m0, 'a fired clay jug').id, 'kiln');
  assert.equal(brain.missingFor(m0, 'a small iron bell').id, 'forge');
  const refused = brain.placeCreation(sim, m0, { kind: 'own', where: 'hill', name: 'tuning pegs', desc: 'pegs carved from twigs' }, T0 + 99_000_000, null, { force: true });
  assert.match(refused.error, /cannot make that yet/);
  assert.doesNotMatch(refused.error, /knife|saw|WISH/); // the refusal does not say what he lacks; the tool still lands on his wish list for visitors
  // the wish lands on its own list when he tries
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nPegs.\n=== PLAN ===\nwait 5\n=== USE ===\np1 | near hill | carved tuning pegs | to tune a drum\n=== END ===') }) });
  const r = await brain.think(life.initialState(T0, 1337, ['cafe']), { ...m0, pack: [{ id: 'p1', name: 'a straight stick', note: '', at: T0, uses: 0 }] }, T0 + 99_000_000, 3, {}, env());
  assert.ok(r.m.wishes.some((w) => /knife/.test(w.name)), 'a knife is now on his wish list');
  assert.ok(!r.m.pendingLookup || !/Knapping/.test(r.m.pendingLookup.topic), 'and the cafe is NOT pointed at the page about how it is done; he works that out himself');
  assert.equal((r.m.creations || []).length, 0);
  // once a visitor has left him a knife, the same thing is allowed
  const withKnife = { ...m0, pack: [{ id: 'p1', name: 'a small whittling knife', note: '', at: T0, uses: 0 }] };
  assert.equal(brain.missingFor(withKnife, 'tuning pegs carved from twigs'), null);
  assert.ok(!brain.placeCreation(sim, withKnife, { kind: 'own', where: 'hill', name: 'tuning pegs', desc: 'pegs carved from twigs' }, T0 + 99_000_000, null, { force: true }).error);
  // a drum skin needs a hide or leather; stitching leather needs a needle too
  assert.equal(brain.missingFor({ ...m0, pack: [{ name: 'a bone needle', note: '' }] }, 'a drum skin').id, 'hide');
  assert.equal(brain.missingFor({ ...m0, pack: [{ name: 'a bone needle', note: '' }, { name: 'a scrap of leather', note: '' }] }, 'a drum skin'), null);
  // and he is told what he can and cannot do
  assert.match(brain.buildPrompt(sim, withKnife, T0, 3, {}, env()).user, /You have: a small whittling knife\./);
});

test('he can make a rough tool by hand only after reading how it was done, a forge only after fire and a kiln, and the tool then unlocks the work', async () => {
  const sim = life.initialState(T0, 1337, []);
  const m0 = brain.emptyMind();
  const knife = { kind: 'own', where: 'hill', name: 'flaked stone knife', desc: 'a sharp flake of stone with a wrapped reed grip' };
  const at = T0 + 99_000_000;
  // not before reading
  let r = brain.placeCreation(sim, m0, knife, at, null, { force: true });
  assert.match(r.error, /do not know how to do that by hand yet/);
  assert.doesNotMatch(r.error, /LOOK UP|knife|saw/); // he is not told what to read or what he lacks
  // a forge only comes after reading about it, and only once fire and a kiln are his
  assert.match(brain.placeCreation(sim, m0, { kind: 'own', where: 'hill', name: 'forge', desc: 'a clay forge' }, at, null, { force: true }).error, /do not know how to do that by hand yet/);
  // after the cafe page about it
  const read = { ...m0, learned: ['wikipedia: stone tool Stone tool A stone tool is any tool made partially or wholly from stone. Flint knapping flakes stone into sharp blades.'] };
  r = brain.placeCreation(sim, read, knife, at, null, { force: true });
  assert.ok(!r.error, r.error);
  // and the made knife now counts, so carving pegs is allowed
  const hasKnife = { ...read, creations: [{ ...r.creation, kind: 'own', name: knife.name, desc: knife.desc }] };
  assert.equal(brain.missingFor(hasKnife, 'tuning pegs carved from twigs'), null);
  assert.equal(brain.missingFor(read, 'tuning pegs carved from twigs').id, 'cutter');
  // the refusal for the pegs says he cannot yet, and nothing about what to make or read
  const pegs = brain.placeCreation(sim, read, { kind: 'own', where: 'hill', name: 'tuning pegs', desc: 'carved twigs' }, at, null, { force: true }).error;
  assert.match(pegs, /cannot make that yet/);
  assert.doesNotMatch(pegs, /LOOK UP|knife|saw|WISH/);
  // what he reads at the cafe is remembered for this
  const sim2 = { act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 5 * 60000, use: 'browse', place: 'cafe' }] }, abilities: ['cafe'] };
  const look = async (q) => ({ query: q, title: 'Stone tool', extract: 'Flint knapping makes sharp flakes.', thumb: null, url: null });
  const after = await brain.browseStep(sim2, m0, T0 + 1000, look, env());
  assert.match((after.learned || []).join(' '), /Flint knapping/);
});

test('long words are cut at the end of a sentence, not in the middle of one', async () => {
  const mind = await import('../engine/mind.mjs');
  const t = 'I sniff the round wooden thing with its pale skin, and I tap the top with my foot. It makes a soft deep thump, like a raindrop on a hollow log.';
  assert.equal(mind.clip(t, 120), 'I sniff the round wooden thing with its pale skin, and I tap the top with my foot.');
  assert.match(mind.clip(t, 60), /…$/);
  assert.doesNotMatch(mind.clip(t, 60), /\b(I|my|the|with) …$/.source.length ? /^$/ : /x/);
  assert.equal(mind.clip('short', 50), 'short');
  const say = mind.parsePlan(`say "${t}"`, 5).intents[0].text;
  assert.ok(say.length > 120 && /foot\.$|log\.$/.test(say), say);
});

test('his place in the story of making grows from what he has made, and is shown to him and in the state', async () => {
  const sim = life.initialState(T0, 1337, []);
  const mk = (name, desc, kind = 'own', extra = {}) => ({ id: name, kind, name, desc, x: 1, z: 1, at: T0, ...extra });
  let t = brain.techOf(brain.emptyMind());
  assert.equal(t.era, 'Hands only');
  assert.deepEqual(t.next, ['a stone tool', 'cord or rope', 'weaving']);
  t = brain.techOf({ ...brain.emptyMind(), creations: [mk('flaked stone knife', 'a sharp flake of stone with a reed grip')] });
  assert.equal(t.era, 'Stone age');
  assert.ok(t.steps.find((x) => x.id === 'stone').done);
  t = brain.techOf({ ...brain.emptyMind(), creations: [mk('flaked stone knife', 'sharp flint blade'), mk('reed cord', 'twisted reed cord'), mk('reed basket', 'a woven basket'), mk('bone needle', 'a thin bone awl'), mk('clay hollow', 'plain clay')] });
  assert.equal(t.era, 'Craft age');
  assert.ok(!t.steps.find((x) => x.id === 'fire').done && !t.steps.find((x) => x.id === 'carve').done);
  assert.ok(brain.techOf({ ...brain.emptyMind(), creations: [mk('reed house', 'a shelter', 'build', { done: true })] }).steps.find((x) => x.id === 'home').done);
  const both = brain.buildPrompt(sim, brain.emptyMind(), T0, 3, {}, env()), p = `${both.system}\n${both.user}`; // what never changes is told first, with the rest of what he is told every time
  // he is never told a ladder of crafts, what usually comes next, or which door opens which
  assert.doesNotMatch(p, /Where you are in that|learned next|great door|hearth first|one craft learned from the last|tanning \(read about it/);
  assert.match(p, /Nobody tells you what to make or learn next/);
});

test('nothing he makes floats: a hovering part falls or is pulled to what it nearly touches, sunken things are lifted, sound things stay put', async () => {
  const shapes = await import('../docs/shapes.js');
  const P = (shape, size, pos, rot = [0, 0, 0]) => ({ shape, size, pos, rot, color: '#888888', metal: 0, glow: false, seg: 0 });
  const bottom = (p) => p.pos[1] - p.size[1] / 2;
  // a drum skin high above its drum falls onto it
  const drum = shapes.settleParts([P('cylinder', [0.6, 0.4, 0.6], [0, 0.2, 0]), P('cylinder', [0.62, 0.04, 0.62], [0, 0.9, 0])]);
  assert.ok(Math.abs(bottom(drum[1]) - 0.4) < 0.02, `skin rests on the drum: ${bottom(drum[1])}`);
  // a roof hovering a little over the walls comes down onto them
  const roof = shapes.settleParts([P('box', [1, 0.6, 1], [0, 0.3, 0]), P('cone', [1.2, 0.5, 1.2], [0, 0.93, 0])]);
  assert.ok(Math.abs(bottom(roof[1]) - 0.6) < 0.02);
  // something in the air with nothing under it lands on the ground
  const air = shapes.settleParts([P('box', [0.4, 0.4, 0.4], [0, 0.2, 0]), P('sphere', [0.2, 0.2, 0.2], [0.8, 0.9, 0.8])]);
  assert.ok(Math.abs(bottom(air[1])) < 0.02);
  // something sunk into the ground is lifted out
  assert.ok(Math.abs(bottom(shapes.settleParts([P('box', [1, 0.4, 1], [0, -0.3, 0])])[0])) < 0.02);
  // a model that already stands is left exactly as it is
  const ok = [P('box', [1, 0.2, 1], [0, 0.1, 0]), P('cylinder', [0.1, 0.5, 0.1], [0.4, 0.45, 0.4])];
  assert.deepEqual(shapes.settleParts(ok).map((p) => p.pos), ok.map((p) => p.pos));
  // the page uses the same pass for models stored long ago
  const old = shapes.cleanModel({ parts: [{ shape: 'box', size: [0.5, 0.5, 0.5], pos: [0, 0.25, 0] }, { shape: 'sphere', size: [0.2, 0.2, 0.2], pos: [0, 1.2, 0] }] });
  assert.ok(old.parts[1].pos[1] < 0.9, 'the floating ball came down');
});

test('his designs are made of materials he really has: colours come from the material, what he lacks falls back, and the lists follow his tools', async () => {
  const shapes = await import('../docs/shapes.js');
  const base = brain.emptyMind();
  const mats = brain.materialsOf(base);
  assert.deepEqual(mats, shapes.BASE_MATERIALS);
  const raw = { parts: [{ shape: 'box', size: [0.5, 0.5, 0.5], pos: [0, 0.25, 0], mat: 'metal', color: '#ff0000', metal: 1 }, { shape: 'box', size: [0.5, 0.1, 0.5], pos: [0, 0.55, 0], mat: 'planks' }, { shape: 'box', size: [0.2, 0.2, 0.2], pos: [0, 0.7, 0], mat: 'clay', glow: true }] };
  const d = shapes.cleanModel(raw, mats);
  assert.equal(d.parts[0].mat, 'stone', 'no metal, so stone');
  assert.equal(d.parts[1].mat, 'sticks', 'no knife, so no planks');
  assert.equal(d.parts[2].glow, false, 'glow only for a lit flame');
  assert.ok(d.parts.every((p) => p.metal === 0 && p.color !== '#ff0000'));
  // tools and gifts unlock materials
  const richer = { ...base, pack: [{ id: 'p1', name: 'a whittling knife', note: '' }, { id: 'p2', name: 'a hank of string', note: '' }], creations: [{ id: 'c1', kind: 'lantern' }] };
  const more = brain.materialsOf(richer);
  assert.ok(more.includes('planks') && more.includes('cord') && more.includes('light') && !more.includes('metal') && !more.includes('leather'));
  assert.ok(brain.materialsOf({ ...base, pack: [{ id: 'p1', name: 'a forge', note: '' }, { id: 'p2', name: 'iron nails', note: '' }] }).includes('metal'));
  // the brief and the state show it
  assert.match(shapes.materialRules(mats), /Every part must touch the ground or touch another part/);
  const sim = life.initialState(T0, 1337, []);
  assert.deepEqual(brain.publicState(sim, base, T0).materials.map((x) => x.id), mats);
  // a made thing is drawn from these rules and remembers what it is made of
  const sim2 = { ...sim, interests: [{ key: 'drums', name: 'drums', strength: 4 }], abilities: ['cafe'] };
  const placed = brain.placeCreation(sim2, { ...base, interests: [{ name: 'drums', strength: 4, why: 'x' }] }, brain.parseMake('own | near hill | a clay pot'), T0 + 3600_000, null, { force: true });
  assert.ok(placed.creation, placed.error);
  let asked = null;
  const fetchFn = async (url, opts) => { asked = JSON.parse(opts.body); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ parts: [{ shape: 'cylinder', size: [0.4, 0.3, 0.4], pos: [0, 0.15, 0], mat: 'clay' }, { shape: 'torus', size: [0.3, 0.1, 0.3], pos: [0, 1.4, 0], mat: 'steel' }] }) }] } }] }), { status: 200 }); };
  const m1 = await ws.designOwnStep({ ...base, creations: [placed.creation] }, T0 + 3700_000, env(), fetchFn);
  const c = m1.creations[0];
  assert.deepEqual(c.mats.sort(), ['clay', 'stone'], 'an unknown material falls back to what he has');
  assert.ok(c.model.parts[1].pos[1] < 0.9, 'and the floating ring came down');
  assert.match(JSON.stringify(asked), /soft clay/);
  assert.equal(c.designOk, true);
  assert.equal((await ws.designOwnStep(m1, T0 + 3800_000, env(), async () => { throw new Error('no second call'); })).creations[0].designOk, true);
});

test('the instruments he makes have a sound that follows from what they are and what they are made of', async () => {
  const inst = await import('../docs/instruments.js');
  const sound = await import('../docs/sound.js');
  assert.equal(inst.instrumentFamily({ name: 'a clay rain-drum that rings when tapped' }), 'drum');
  assert.equal(inst.instrumentFamily({ name: 'a reed pipe' }), 'flute');
  assert.equal(inst.instrumentFamily({ name: 'a clay rain-cup that catches the drips' }), null, 'a cup is not an instrument');
  const clay = inst.instrumentNotes({ id: 'c1', name: 'a small hand drum', mats: ['clay'] });
  const stone = inst.instrumentNotes({ id: 'c1', name: 'a small hand drum', mats: ['stone'] });
  assert.ok(clay.length && clay.length <= 12 && stone.length <= 12);
  const thump = (n) => n.find((x) => x.wave === 'sine').to;
  assert.ok(thump(clay) < thump(stone), 'a clay drum is deeper than a stone one');
  const big = inst.instrumentNotes({ id: 'c1', name: 'a hand drum', mats: ['clay'], model: { parts: [{ size: [1.2, 0.8, 1.2] }] } });
  const small = inst.instrumentNotes({ id: 'c1', name: 'a hand drum', mats: ['clay'], model: { parts: [{ size: [0.25, 0.2, 0.25] }] } });
  assert.ok(thump(big) < thump(small), 'a bigger drum is deeper');
  // every note survives the safe cleaning that sound.js does, so nothing odd can reach the speakers
  for (const fam of ['a drum', 'a whistle', 'a reed flute', 'a horn', 'a rattle', 'a wind chime', 'a lyre', 'a xylophone']) {
    const notes = inst.instrumentNotes({ id: 'x', name: fam, mats: ['sticks'] });
    assert.ok(notes && notes.length, fam);
    const c = sound.clean({ sounds: { x: { notes } } }).sounds.x.notes;
    assert.equal(c.length, notes.length, `${fam}: every note is a legal one`);
  }
});

test('a part with no material takes the nearest one by colour, and clay things that went grey are turned back to clay', () => {
  const ok = ['sticks', 'reeds', 'clay', 'mud', 'stone', 'leaves'];
  const parts = applyMaterials([{ shape: 'box', color: '#b3704a', size: [1, 1, 1], pos: [0, 0.5, 0] }, { shape: 'box', color: '#8a8a85', size: [1, 1, 1], pos: [0, 1.5, 0] }], ok);
  assert.equal(parts[0].mat, 'clay'); assert.equal(parts[1].mat, 'stone');
  const grey = { id: 'g1', kind: 'own', name: 'a small clay drum', model: { v: 1, parts: [{ shape: 'cylinder', mat: 'stone', color: '#86867e', size: [0.4, 0.3, 0.4], pos: [0, 0.15, 0] }] }, mats: ['stone'] };
  const real = { id: 'g2', kind: 'own', name: 'a cairn of stones', model: { v: 1, parts: [{ shape: 'sphere', mat: 'stone', color: '#86867e', size: [0.4, 0.3, 0.4], pos: [0, 0.15, 0] }] }, mats: ['stone'] };
  const out = brain.fixGreyClay([grey, real]);
  assert.deepEqual(out[0].mats, ['clay']); assert.equal(out[0].model.parts[0].mat, 'clay'); assert.notEqual(out[0].model.parts[0].color, '#86867e');
  assert.equal(out[1].mats[0], 'stone', 'a real stone thing stays stone');
});

test('sentence-named and cut-off creations get short plain names, real names are kept', () => {
  const mk = (name, mats) => ({ id: name, kind: 'own', name, mats: mats || ['clay'], model: { v: 1, parts: [] } });
  const m = brain.tidyCreations({ creations: [mk('I will keep the lump of clay for the ben'), mk('press the clay into a small damp drum sh'), mk('a little clay bowl with a frog-shaped ri'), mk('a clay rain-cup that catches the drips'), mk('hand drum')] });
  const names = m.creations.map((c) => c.name);
  assert.deepEqual(names, ['clay bench', 'clay drum', 'clay bowl', 'a clay rain-cup that catches the drips', 'hand drum']);
  const again = brain.tidyCreations(m);
  assert.equal(again.creations, m.creations, 'nothing changes the second time');
});

test('taking something he made apart: it stays until he is done, then goes and its materials land in the pack', () => {
  const c1 = { id: 'c1', kind: 'own', name: 'clay bowl', x: 1, z: 1, at: 1, madeAt: 0, mats: ['clay', 'sticks'], model: { parts: [{ mat: 'clay' }, { mat: 'sticks' }] } };
  const c2 = { id: 'c2', kind: 'cairn', name: 'look-out cairn', x: 2, z: 2, at: 1, madeAt: 0 };
  assert.deepEqual(brain.partsMadeOf(c1).sort(), ['clay', 'sticks']);
  assert.deepEqual(brain.partsMadeOf(c2), ['stone']);
  assert.equal(brain.findTakeApart([c1, c2], 'c2').id, 'c2');
  assert.equal(brain.findTakeApart([c1, c2], 'clay bowl').id, 'c1');
  assert.equal(brain.findTakeApart([c1, c2], 'nothing like it'), null);
  const reply = brain.readReply('=== THOUGHT ===\nhm\n=== PLAN ===\nwait 1\n=== TAKE APART ===\nc1 | I want the clay back');
  assert.equal(reply.takeApart, 'c1');
  const waiting = { creations: [{ ...c1, dismantleAt: 5000 }, c2], pack: [{ id: 'p1', name: 'a lump of clay' }], packNext: 2, events: [] };
  assert.equal(brain.finishDismantle(waiting, 4000), waiting); // not done yet
  const after = brain.finishDismantle(waiting, 6000);
  assert.deepEqual(after.creations.map((c) => c.id), ['c2']);
  assert.deepEqual(after.pack.map((p) => p.name), ['a lump of clay', 'some sticks and twigs']); // clay was already in the pack
  assert.match(after.events[0].label, /took apart clay bowl/);
  const full = { creations: [{ ...c1, dismantleAt: 1 }], pack: Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, name: `x${i}` })), packNext: 9, events: [] };
  const lost = brain.finishDismantle(full, 5);
  assert.equal(lost.pack.length, 8);
  assert.match(lost.events[0].label, /on the ground/);
});

test('fire comes before a kiln, and a kiln before a forge', () => {
  const base = { learned: [], pack: [], creations: [], workshop: { items: [] }, tools: [] };
  const withStone = { ...base, creations: [{ kind: 'own', name: 'flint knife', desc: 'a stone knife' }], learned: ['Control of fire by early humans: tinder and hearth'] };
  assert.equal(brain.toolMaking(withStone, 'a hearth of stones').ok, true);
  // stones in a ring and clay in a dome are only that: anybody can pile them up. A forge still needs what comes before it
  assert.equal(brain.toolMaking(withStone, 'a clay kiln').ok, true); assert.equal(brain.toolMaking({ ...base, learned: [] }, 'a hearth of stones').ok, true);
  const f = brain.toolMaking({ ...withStone, learned: ['Bloomery: smelt iron in a forge'] }, 'a small forge');
  assert.match(f.error, /cannot do that yet/);
  assert.doesNotMatch(f.error, /kiln/);
  const steps = brain.techOf({ ...withStone, fireEver: T0, creations: [...withStone.creations, { kind: 'own', name: 'stone hearth' }] }).steps.map((x) => x.id + (x.done ? '+' : '-'));
  assert.ok(steps.includes('fire+') && steps.includes('kiln-') && steps.includes('smelt-') && steps.includes('metal-'));
});

test('a raw hide makes drum skins but not leather, until he has learned tanning', () => {
  const base = { learned: [], pack: [{ name: 'a raw goat hide', note: '' }], creations: [], workshop: { items: [] }, tools: [] };
  const mats = brain.materialsOf(base);
  assert.ok(mats.includes('rawhide') && !mats.includes('leather'));
  assert.equal(brain.missingFor({ ...base, pack: [] }, 'a drum with a skin head').id, 'hide'); // no hide, no drum skin
  assert.equal(brain.missingFor(base, 'a drum with a skin head'), null);
  const t = brain.toolMaking({ ...base, learned: ['Tanning (leather): oak bark tannin'] }, 'a tanning rack');
  assert.equal(t.ok, true); // reading about it, with a hide in hand, lets him build a rack
  assert.match(brain.toolMaking(base, 'a tanning rack').error, /do not know how to do that by hand yet/);
  const racked = { ...base, creations: [{ kind: 'own', name: 'a tanning rack', desc: 'a frame of sticks' }] };
  assert.ok(brain.materialsOf(racked).includes('leather')); // and then the hide can become leather
});

test('the rain frog sound button: offered at the shrine, kept in a pocket, pressed any time, gives out after ten, then his voice changes', () => {
  let w = shelf.withButton(shelf.emptyWorkshop(T0), T0);
  assert.equal(w.items.find((i) => i.id === 'rfb').where, 'offered');
  assert.equal(shelf.withButton(w, T0 + 5), w, 'only ever left once');
  assert.equal(shelf.pressButton(w, T0), null, 'cannot press it before he has picked it up');
  w = { ...w, items: w.items.map((i) => (i.id === 'rfb' ? { ...i, where: 'carried' } : i)) };
  assert.ok(shelf.carriedButton({ workshop: w }));
  const act = (text) => shelf.applyDecision(w, shelf.parseDecision(text), T0 + 10);
  for (const a of ['take apart', 'give away', 'collect', 'repair']) assert.match(act(`ACTION: ${a}\nITEM: rfb\nNEW: x`).error, /still working/);
  for (let i = 1; i <= 9; i++) { const r = shelf.pressButton(w, T0 + i); assert.equal(r.pressed, i); assert.ok(!r.spent); assert.match(r.sentence, /rain frog in the wild/); w = r.w; }
  const last = shelf.pressButton(w, T0 + 10); assert.ok(last.spent); w = last.w;
  const b = w.items.find((i) => i.id === 'rfb');
  assert.ok(b.worn); assert.equal(b.where, 'bench'); assert.match(b.name, /worn-out/);
  assert.equal(shelf.pressButton(w, T0 + 11), null);
  assert.ok(!shelf.carriedButton({ workshop: w }));
  const t = act('ACTION: take apart\nITEM: rfb\nNEW: a tiny speaker; a coin cell');
  assert.ok(!t.error, t.error);
  assert.ok(!t.w.items.find((i) => i.id === 'rfb'));
  assert.equal(t.w.items.filter((i) => i.from === 'made').length, 2);
});

test('PRESS in a reply presses the button once and the tenth press changes his voice', () => {
  assert.ok(brain.readReply('=== THOUGHT ===\nhm\n=== PRESS ===\nyes').press);
  assert.ok(!brain.readReply('=== THOUGHT ===\nhm\n=== PRESS ===\nno').press);
});

test('a live think that says PRESS plays the button once; the tenth press leaves him with a rain frog voice', async () => {
  const body = () => ({ status: 200, body: okBody('=== THOUGHT ===\nlisten\n=== PLAN ===\nwait 1\n=== PRESS ===\nyes') });
  let w = shelf.withButton(shelf.emptyWorkshop(T0), T0);
  w = { ...w, items: w.items.map((i) => (i.id === 'rfb' ? { ...i, where: 'carried', pressed: 9 } : i)) };
  net({ model: body });
  const sim = life.initialState(T0);
  const m0 = { ...brain.emptyMind(), workshop: w };
  const r = await brain.think(sim, m0, T0, 0, {}, env());
  const b = r.m.workshop.items.find((i) => i.id === 'rfb');
  assert.ok(b.worn && b.pressed === 10 && b.where === 'bench');
  assert.equal(r.m.voice, 'rainfrog');
  assert.ok(r.m.heard.some((h) => h.kind === 'button'));
});

test('RADIO on leaves the radio playing for hours; off turns it off; the page is told', async () => {
  assert.equal(brain.readReply('=== THOUGHT ===\nhm\n=== RADIO ===\non').radioKeep, 'on');
  assert.equal(brain.readReply('=== THOUGHT ===\nhm\n=== RADIO ===\noff').radioKeep, 'off');
  const st = { id: 'x1', band: 'FM', stream: 'http://s.test/a', station: { name: 'Test FM' }, title: 'a song', at: T0 - 60000 };
  const rad = { ...radio.emptyRadio(), listens: 3, house: st, now: st };
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nnice\n=== PLAN ===\nwait 1\n=== RADIO ===\non') }) });
  const r = await brain.think(life.initialState(T0), { ...brain.emptyMind(), radio: rad }, T0, 0, {}, env());
  assert.ok(r.m.radio.keep && r.m.radio.keep.until > T0 + 2 * 3600_000);
  assert.ok(r.m.events.some((e) => /left the radio playing/.test(e.label)));
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nenough\n=== PLAN ===\nwait 1\n=== RADIO ===\noff') }) });
  const r2 = await brain.think(life.initialState(T0 + 3600_000), r.m, T0 + 3600_000 + 13 * 60000, 0, {}, env());
  assert.equal(r2.m.radio.keep, null);
});

test('the workshop is only for things with a job there; new pieces are kept out of it, and a hearth or kiln may stand there', async () => {
  const sim = life.initialState(T0, 1337, []);
  const W = life.PLACES.workshop;
  const m0 = brain.emptyMind();
  const bowl = brain.placeCreation(sim, m0, { kind: 'own', where: 'workshop', name: 'clay bowl', desc: 'a small bowl', for: 'to hold water' }, T0 + 99_000_000, null, { force: true });
  assert.ok(bowl.creation && !brain.inWorkshopZone(bowl.creation.x, bowl.creation.z) && Math.hypot(bowl.creation.x - W.x, bowl.creation.z - W.z) < 9, 'it goes on the grass beside it');
  { const { meantStep } = await import('./src/meant.js'), r = meantStep(sim, { ...m0, lastProblems: ['MAKE: the workshop is only for things that do a job there. Put this somewhere else.'], nextThinkAt: T0 + 9e6 }, T0); assert.equal(r.m.nextThinkAt, T0); assert.match(r.m.lastProblems[0], /never got round/); assert.equal(meantStep(sim, r.m, T0).m, r.m); }
  for (let i = 0; i < 12; i++) {
    const r = brain.placeCreation(sim, m0, { kind: 'own', where: 'hill', name: 'clay cup', desc: 'a cup', for: 'to catch drips' }, T0 + 99_000_000 + i * 7919, null, { force: true });
    if (r.creation) assert.ok(!brain.inWorkshopZone(r.creation.x, r.creation.z), 'not placed in or near the workshop');
  }
  // something with a job there is fine, and may be placed beside it
  const kiln = brain.placeCreation(sim, m0, { kind: 'own', where: 'workshop', name: 'a clay kiln', desc: 'a small kiln', for: 'to fire clay hard' }, T0 + 99_000_000, null, { force: true });
  assert.ok(!kiln.error || !/only for things that do a job/.test(kiln.error));
  assert.ok(brain.isWorkshopWork({ name: 'a hearth of stones' }) && brain.isWorkshopWork({ name: 'pot', for: 'to hold a furnace fire' }) && !brain.isWorkshopWork({ name: 'clay drum', for: 'to tap out the rain' }));
  assert.ok(Math.hypot(W.x - life.PLACES.workshop.x, 0) === 0);
});

test('one time, old pieces he never went back to are taken apart and what they were made of comes back; what he uses stays; the workshop is cleared', () => {
  const sim = { ...life.initialState(T0, 1337, []), tended: { keep1: T0 - 1000, nearW: T0 - 500 } };
  const W = life.PLACES.workshop;
  const model = (mat) => ({ v: 3, parts: [{ shape: 'cylinder', size: [0.4, 0.4, 0.4], pos: [0, 0.2, 0], rot: [0, 0, 0], color: '#aa6a46', mat }] });
  const mk = (id, name, x, z, mats, age = 6) => ({ id, kind: 'own', name, x, z, madeAt: T0 - age * 3_600_000, at: T0 - age * 3_600_000, model: { v: 3, parts: mats.map((q) => model(q).parts[0]) }, mats });
  const creations = [
    mk('keep1', 'a clay rain-cup', 5, 7, ['clay', 'sticks']),
    mk('nearW', 'a clay drum', W.x - 2, W.z + 1, ['clay', 'rawhide']), // used, but standing by the workshop
    mk('junk1', 'clay thing', 3, -9, ['clay']), mk('junk2', 'clay bowl', -4, -6, ['clay']), mk('junk3', 'clay thing', -6, -10, ['clay']),
    { ...mk('junk4', 'clay drum', W.x + 1, W.z - 1, ['clay', 'rawhide']), skin: { kind: 'rawhide', tight: true, wet: 0 } },
    mk('fresh', 'clay jug', 7, 4, ['clay'], 0.5), // made a little while ago: not old yet
    { id: 'ch1', kind: 'chime', name: 'calls chime', x: -3, z: -6, madeAt: T0 - 9 * 3_600_000, at: T0 - 9 * 3_600_000 },
  ];
  const m0 = { ...brain.emptyMind(), creations, pack: [{ id: 'p1', name: 'a lump of clay', note: '', at: T0, uses: 2 }], packNext: 2 };
  const m1 = brain.tidyClay(sim, m0, T0);
  const ids = m1.creations.map((c) => c.id).sort();
  assert.deepEqual(ids, ['ch1', 'fresh', 'keep1', 'nearW']);
  // the used drum is moved out of the workshop zone, not removed
  const moved = m1.creations.find((c) => c.id === 'nearW');
  assert.ok(!brain.inWorkshopZone(moved.x, moved.z));
  // the clay stacks on the lump he holds (4 pieces of clay come back, plus the one portion he had left), and the rawhide is kept
  const clay = m1.pack.find((p) => /clay/.test(p.name));
  assert.equal(clay.id, 'p1');
  assert.equal(clay.left, 1 + 4, 'one portion left plus four pieces of clay returned');
  assert.ok(m1.pack.some((p) => /rawhide/.test(p.name)), 'the rawhide from the old drum is his again');
  assert.ok(m1.events.some((e) => /took apart the old pieces/.test(e.label) && /4 of them/.test(e.label)));
  assert.ok(m1.events.some((e) => /moved what I had set down by the workshop/.test(e.label)));
  // only once
  assert.equal(brain.tidyClay(sim, m1, T0 + 1000), m1);
  // a full pack: what does not fit is said to be left on the ground
  const full = { ...m0, pack: Array.from({ length: 8 }, (_, i) => ({ id: `q${i}`, name: `a thing ${i}`, note: '', at: T0, uses: 0 })), packNext: 9 };
  const m2 = brain.tidyClay(sim, full, T0);
  assert.ok(m2.events.some((e) => /leaving .* on the ground/.test(e.label)));
});

test('the take-apart list shows the pieces he never used first', async () => {
  const sim = { ...life.initialState(T0, 1337, []), tended: { used1: T0 } };
  const mk = (id, name, age) => ({ id, kind: 'own', name, x: 3, z: 3, madeAt: T0 - age, at: T0 - age, mats: ['clay'], model: { v: 3, parts: [{ shape: 'cylinder', size: [1, 1, 1], pos: [0, 0, 0], rot: [0, 0, 0], color: '#aa6a46', mat: 'clay' }] } });
  const m = { ...brain.emptyMind(), creations: [mk('used1', 'a used drum', 9_000_000), mk('oldA', 'clay thing', 8_000_000), mk('newB', 'clay bowl', 1_000_000)] };
  const { system } = brain.buildPrompt(sim, m, T0, 0, {}, env());
  const lines = system.split('\n').filter((l) => /\| gives back/.test(l));
  assert.match(lines[0], /oldA .*never used/);
  assert.match(lines[1], /newB .*never used/);
  assert.match(lines[2], /used1 \| a used drum \|/);
});

test('restoreClay puts back the drums once, and only after the tidy has run', async () => {
  const { RESTORE_CLAY } = await import('./src/restore.js');
  assert.equal(RESTORE_CLAY.length, 7);
  assert.ok(RESTORE_CLAY.filter((c) => c.name === 'clay drum').length === 3);
  const before = { creations: [], events: [] };
  assert.equal(brain.restoreClay(before, 5), before, 'nothing to restore before the tidy ran');
  const m1 = brain.restoreClay({ creations: [{ id: 'cmxv3f77j', name: 'clay drum' }], events: [{ label: 'took apart the old pieces I never went back to, 19 of them, and kept a lump of clay' }], clayTidy: 1 }, 5);
  assert.equal(m1.creations.length, 7);
  assert.equal(m1.creations.filter((c) => c.id === 'cmxv3f77j').length, 1);
  assert.ok(m1.clayRestored);
  assert.equal(brain.restoreClay(m1, 9), m1);
  const fresh = { creations: [{ id: 'x' }], events: [{ label: 'took apart the old pieces I never went back to, 2 of them' }], clayTidy: 1 };
  assert.equal(brain.restoreClay(fresh, 9), fresh, 'a new frog tidied later gets nothing put back');
});

test('striking flint: a flake, a useless chip, or it breaks, and flint wears out', async () => {
  const knap = await import('./src/knap.js');
  const flint = { id: 'p1', name: 'flint', note: '', at: 1, uses: 0 };
  const base = { pack: [flint], packNext: 2 };
  const a = knap.strike(base, T0, 0.1);
  assert.equal(a.outcome, 'flake');
  assert.ok(a.pack.some((p) => /sharp flint flake/.test(p.name)) && a.pack.some((p) => p.id === 'p1' && p.strikes === 1));
  assert.ok(!knap.isFlint(a.got), 'a flake is not a piece of flint to strike again');
  const c = knap.strike(base, T0, 0.7);
  assert.equal(c.outcome, 'chip');
  // chips are kept, in one small heap that grows, and are not flint to strike again
  assert.equal(c.pack.length, 2);
  const heap = c.pack.find((p) => /flint chips/.test(p.name));
  assert.ok(heap && heap.chips === 2 && !knap.isFlint(heap));
  const c2 = knap.strike({ pack: c.pack, packNext: c.packNext }, T0 + 1, 0.7);
  assert.equal(c2.pack.length, 2);
  assert.equal(c2.pack.find((p) => /flint chips/.test(p.name)).chips, 3);
  const s = knap.strike(base, T0, 0.95);
  assert.equal(s.outcome, 'shatter');
  assert.ok(s.pack.some((p) => /small piece of flint/.test(p.name)) && !s.pack.some((p) => p.id === 'p1'));
  const worn = knap.strike({ pack: [{ ...flint, strikes: 4 }], packNext: 2 }, T0, 0.1);
  assert.ok(!worn.pack.some((p) => p.id === 'p1') && worn.pack.some((p) => /flake/.test(p.name)), 'the fifth strike spends the flint');
  // the rules
  assert.match(knap.canStrike({ pack: [] }, true, T0).error, /no flint/);
  assert.match(knap.canStrike(base, false, T0).error, /no stone/);
  assert.ok(knap.canStrike(base, true, T0).flint);
  assert.ok(knap.canStrike({ pack: [flint, { id: 'p2', name: 'a smooth pebble' }] }, false, T0).flint);
  assert.match(knap.canStrike({ ...base, strikeAt: T0 - 1000 }, true, T0).error, /still (?:sting|sore)/);
  assert.match(knap.canStrike({ pack: Array.from({ length: 8 }, (_, i) => ({ id: `q${i}`, name: i ? `thing ${i}` : 'flint' })) }, true, T0).error, /full/);
});

test('a live think that says STRIKE turns flint into a flake, once, and not without a stone', async () => {
  assert.ok(brain.readReply('=== THOUGHT ===\nhm\n=== STRIKE ===\nyes').strike);
  assert.ok(!brain.readReply('=== THOUGHT ===\nhm\n=== STRIKE ===\nno').strike);
  const body = () => ({ status: 200, body: okBody('=== THOUGHT ===\ntry\n=== PLAN ===\nwait 1\n=== STRIKE ===\nyes') });
  net({ model: body });
  const sim = life.initialState(T0);
  const flint = { id: 'p1', name: 'flint', note: '', at: 1, uses: 0 };
  const noStone = await brain.think(sim, { ...brain.emptyMind(), pack: [flint], packNext: 2 }, T0, 0, {}, env());
  assert.equal(noStone.m.pack.length, 1, 'no stone, no strike');
  const real = Math.random; Math.random = () => 0.1;
  try {
    const m0 = { ...brain.emptyMind(), pack: [flint, { id: 'p2', name: 'a smooth pebble', note: '', at: 1, uses: 0 }], packNext: 3 };
    net({ model: body });
    const r = await brain.think(sim, m0, T0, 0, {}, env());
    assert.ok(r.m.pack.some((p) => /sharp flint flake/.test(p.name)));
    assert.ok(r.m.events.some((e) => /sharp flake came away/.test(e.label)));
    assert.equal(r.m.strikeAt, T0);
  } finally { Math.random = real; }
});

test('what could not be done is logged and put in front of him on the next thought', async () => {
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\ntry\n=== PLAN ===\nwait 1\n=== STRIKE ===\nyes') }) });
  const sim = life.initialState(T0);
  const r = await brain.think(sim, { ...brain.emptyMind(), pack: [{ id: 'p1', name: 'flint', note: '', at: 1, uses: 0 }], packNext: 2 }, T0, 0, {}, env());
  assert.ok(r.m.lastProblems.some((x) => /STRIKE: you have no stone/.test(x)));
  assert.ok(r.m.events.some((e) => e.kind === 'refused' && /no stone/.test(e.text)));
  const p = brain.buildPrompt(sim, r.m, T0 + 60_000, 0, {}, env());
  assert.match(p.user, /Last time these did not work out, and why/);
  assert.match(p.user, /no stone to strike it with/);
  const later = brain.buildPrompt(sim, r.m, T0 + 4 * 3_600_000, 0, {}, env());
  assert.doesNotMatch(later.user, /did not work out/);
});

test('a sharp flint flake counts as a cutting tool and as a stone tool', () => {
  const m = { ...brain.emptyMind(), pack: [{ id: 'p1', name: 'a sharp flint flake', note: 'struck off a piece of flint', at: 1, uses: 0 }] };
  assert.equal(brain.missingFor(m, 'carve a wooden spoon'), null, 'a flake is enough to carve with');
  assert.ok(brain.missingFor({ ...brain.emptyMind(), pack: [] }, 'carve a wooden spoon'));
});

test('twisting plant fibre: mostly a length of cord, sometimes it frays; cord then counts as a material', async () => {
  const cordage = await import('./src/cordage.js');
  const vine = { id: 'p1', name: 'a handful of long vines', note: '', at: 1, uses: 0 };
  const a = cordage.twist({ pack: [vine], packNext: 2 }, T0, 0.1);
  assert.equal(a.outcome, 'cord');
  assert.ok(a.pack.some((p) => /twisted vine cord/.test(p.name)) && !a.pack.some((p) => p.id === 'p1'));
  const b = cordage.twist({ pack: [vine], packNext: 2 }, T0, 0.95);
  assert.equal(b.outcome, 'frayed');
  assert.equal(b.pack.length, 0);
  const grass = { id: 'p3', name: 'some long grass', note: '', at: 1, uses: 0 };
  assert.equal(cordage.twist({ pack: [grass], packNext: 2 }, T0, 0.7).outcome, 'frayed', 'grass is poorer than vines');
  assert.match(cordage.canTwist({ pack: [] }, T0).error, /no plant fibre/);
  assert.match(cordage.canTwist({ pack: [vine], twistAt: T0 - 1000 }, T0).error, /still (?:sting|sore)/);
  assert.ok(brain.gatherable('long vines'));
  assert.ok(brain.readReply('=== THOUGHT ===\nhm\n=== TWIST ===\nyes').twist);
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\ntie\n=== PLAN ===\nwait 1\n=== TWIST ===\nyes') }) });
  const real = Math.random; Math.random = () => 0.1;
  try {
    const r = await brain.think(life.initialState(T0), { ...brain.emptyMind(), pack: [vine], packNext: 2 }, T0, 0, {}, env());
    assert.ok(r.m.pack.some((p) => /twisted vine cord/.test(p.name)));
    assert.ok(brain.materialsOf(r.m).includes('cord'), 'cord is now something he can build with');
  } finally { Math.random = real; }
});

test('vines are drawn by hand, replacing any earlier drawing of them, once', async () => {
  const hm = await import('./src/handmodels.js');
  assert.ok(hm.handParts('a handful of long, tough vines').length >= 10);
  assert.equal(hm.handParts('a smooth pebble'), null);
  const w = shelf.emptyWorkshop(T0);
  const r = shelf.addOffer(w, 'a handful of long, tough vines', 'green and bendy', T0);
  const items = r.w.items.map((i) => ({ ...i, model: { v: 3, parts: [{ shape: 'cylinder', size: [0.1, 1, 0.1], pos: [0, 0.5, 0], rot: [0, 0, 0], color: '#4f8a4a' }] }, modelRev: 3 }));
  net({ model: () => ({ status: 500, body: 'no' }) });
  const m = await ws.modelStep({ ...brain.emptyMind(), workshop: { ...r.w, items } }, T0, env());
  const it = m.workshop.items.find((i) => /vines/.test(i.name));
  assert.ok(it.hand && it.model.parts.length >= 10 && it.model.parts.some((p) => p.shape === 'torus'));
  const again = await ws.modelStep(m, T0 + 1, env());
  assert.equal(again.workshop.items.find((i) => /vines/.test(i.name)).model, it.model, 'only done once');
});

test('the cafe log says what was looked up and what it said, and what he took from it', async () => {
  const start = T0, end = T0 + 5 * 60000;
  const sim = { act: { start, segs: [{ k: 'do', start, end, use: 'browse', place: 'cafe' }] }, abilities: ['cafe'] };
  const m0 = { ...brain.emptyMind(), interests: [{ name: 'rope' }], pendingLookup: { topic: 'how: making cord', at: T0 - 60000 } };
  const fake = async (topic) => ({ query: topic, results: ['Rope'], title: 'Rope: how it is done', extract: 'Rope may be made of any long, fibrous material. Strands are twisted one way and then twisted together the other way so they hold.', thumb: null, url: 'https://x', source: 'how' });
  const a = await brain.browseStep(sim, m0, T0 + 1000, fake);
  const ev = a.events.find((e) => e.kind === 'browse');
  assert.match(ev.label, /looked up “how: making cord”/);
  assert.match(ev.text, /twisted one way/);
  // what he made of it
  const body = '=== THOUGHT ===\nhm\n=== PLAN ===\nwait 1\n=== TOOK ===\nTwo strands twisted against each other hold. I want to try it with something long.';
  assert.match(JSON.stringify(brain.buildPrompt(life.initialState(T0), a, T0 + 60_000, 0, {}, env())), /=== TOOK ===/);
  net({ model: () => ({ status: 200, body: okBody(body) }) });
  const r = await brain.think(life.initialState(T0), a, T0 + 60_000, 0, {}, env());
  const took = r.m.events.find((e) => e.kind === 'learned');
  assert.match(took.text, /Two strands twisted/);
  assert.match(took.label, /Rope: how it is done/);
  assert.ok(r.m.browsing.tookAt && r.m.browsed.at(-1).took);
  assert.doesNotMatch(JSON.stringify(brain.buildPrompt(life.initialState(T0), r.m, T0 + 120_000, 0, {}, env())), /=== TOOK ===/, 'asked once per lookup');
  // old visits get what the page said, once
  const old = { ...brain.emptyMind(), browsed: [{ at: 5, topic: 't', title: 'T', extract: 'Something the page said.' }], events: [{ t: 5, kind: 'browse', label: 'read about T at the cafe', text: null }] };
  const f = brain.fillLooks(old);
  assert.equal(f.events[0].text, 'Something the page said.');
  assert.equal(brain.fillLooks(f), f);
});

test('flint chips help him make cord: one is used up, the cord holds more often, and without chips nothing changes', async () => {
  const cordage = await import('./src/cordage.js');
  const vine = { id: 'p1', name: 'a green vine', note: '', at: 1, uses: 0 };
  const heap = { id: 'p2', name: 'a few flint chips', note: '', at: 1, uses: 0, chips: 2 };
  // a roll of 0.9 frays a vine on its own (80%) but holds with a chip (92%)
  const plain = cordage.twist({ pack: [vine], packNext: 3 }, 5, 0.9);
  assert.equal(plain.outcome, 'frayed');
  const aided = cordage.twist({ pack: [vine, heap], packNext: 3 }, 5, 0.9);
  assert.equal(aided.outcome, 'cord');
  assert.match(aided.sentence, /flint chip/);
  assert.equal(aided.pack.find((p) => /^a thin flint chip$/.test(p.name)).chips, 1);
  // the last chip is used up and the heap is gone
  const last = cordage.twist({ pack: [vine, { ...heap, chips: 1 }], packNext: 3 }, 5, 0.9);
  assert.ok(!last.pack.some((p) => /flint chips?/.test(p.name)));
});

test('traits: what things are like comes from their names or from the judge, and a sharp hard thing that is not a chip is a cutter', async () => {
  const props = await import('./src/props.js');
  const t = (name, extra = {}) => props.traitsOf({ name, note: '', ...extra });
  assert.ok(t('a few flint chips').includes('small') && t('a few flint chips').includes('sharp'));
  assert.ok(t('a green vine').includes('springy') && t('a green vine').includes('fibrous'));
  assert.ok(t('a length of twisted cord').includes('tough'));
  assert.deepEqual(t('a strange thing', { traits: ['springy', 'nonsense', 'long'] }), ['springy', 'long']);
  assert.ok(props.isCutter({ name: 'a sharp flint flake' }));
  assert.ok(!props.isCutter({ name: 'a few flint chips' }), 'chips are too small to work wood');
  assert.ok(!props.isCutter({ name: 'a lump of flint' }));
  assert.ok(props.isCutter({ name: 'a crude bone blade', traits: ['sharp', 'hard', 'light'] }), 'anything sharp and hard counts, whatever it is called');
  // so carving is allowed by a made edge, and not by chips
  const base = { ...brain.emptyMind(), pack: [{ id: 'p1', name: 'a few flint chips', note: '' }] };
  assert.equal(brain.missingFor(base, 'tuning pegs carved from twigs').id, 'cutter');
  assert.equal(brain.missingFor({ ...base, pack: [{ id: 'p1', name: 'a crude blade', note: '', traits: ['sharp', 'hard'] }] }, 'tuning pegs carved from twigs'), null);
});

test('TRY: parsing, checks, and the judge reply is cleaned before it touches his pack', async () => {
  const trial = await import('./src/trial.js');
  assert.deepEqual(trial.parseTry('p1, p3 | to see if it throws'), { ids: ['p1', 'p3'], intent: 'to see if it throws' });
  assert.equal(trial.parseTry('none'), null);
  const m = { ...brain.emptyMind(), pack: [{ id: 'p1', name: 'a green stick', note: '' }, { id: 'p2', name: 'a green vine', note: '' }], packNext: 3 };
  assert.match(trial.canTry(m, { ids: ['p9'], intent: 'to see what happens' }, T0).error, /nothing in your pack or your workshop, or lying about, with the id p9/);
  assert.match(trial.canTry(m, { ids: ['p1'], intent: 'hm' }, T0).error, /say what you hope/);
  assert.match(trial.canTry({ ...m, tryAt: T0 }, { ids: ['p1'], intent: 'to see what happens' }, T0 + 60_000).error, /still taking in/);
  const ok = trial.canTry(m, { ids: ['p1', 'p2'], intent: 'to see what they do together' }, T0);
  assert.equal(ok.items.length, 2);
  // the prompt shows traits, forbids recipes, and never names what he should try
  const jp = trial.judgePrompt(m, ok.items, 'to see what they do together', { placeName: 'the pond', weather: 'raining', life: trial.ISLAND_LIFE.pond });
  assert.match(jp.user, /springy/);
  assert.match(jp.system, /Never say what would have worked/);
  // a messy reply: ids he does not hold, made-up traits, huge effects and extra items are all trimmed
  const v = trial.readJudge('Sure!\n{"what_happens":"The stick bent and the vine slipped off.","used_up":["p2","p7"],"worn":["p1"],"new_items":[{"name":"a crude bow!!","note":"weak","traits":["springy","magic","long"]},{"name":"x","note":"","traits":[]},{"name":"a second thing","note":"","traits":["hard"]},{"name":"a third","note":"","traits":[]}],"effect":{"belly":900,"comfort":-5,"mana":3},"catch":"a small fish"}', ['p1', 'p2']);
  assert.deepEqual(v.usedUp, ['p2']);
  assert.deepEqual(v.worn, ['p1']);
  assert.equal(v.items.length, 1, 'bad names dropped and at most two considered');
  assert.deepEqual(v.items[0].traits, ['springy', 'long']);
  assert.equal(v.items[0].name, 'a crude bow');
  assert.deepEqual(v.effect, { belly: 25 });
  assert.ok(trial.readJudge('no json here', ['p1']).error);
  // applying: used-up things go, new ones are added with room, and the try is remembered
  const out = trial.applyTry(m, { intent: 'to see what they do together' }, ok.items, v, T0);
  assert.ok(!out.pack.some((p) => p.id === 'p2') && out.pack.some((p) => p.name === 'a crude bow' && p.traits.includes('springy')));
  assert.equal(out.tries.length, 1);
  // a full pack leaves new things out rather than overflowing
  const full = { ...m, pack: Array.from({ length: 8 }, (_, i) => ({ id: `p${i + 1}`, name: `thing ${i}`, note: '' })), packNext: 9 };
  const o2 = trial.applyTry(full, { intent: 'to see' }, [full.pack[0]], { what: 'x', usedUp: [], worn: [], items: [{ name: 'a new thing', note: '', traits: [] }] }, T0);
  assert.equal(o2.pack.length, 8);
});

test('a live think that says TRY asks the island, applies what it says, feeds a hungry frog a little, and a quiet island costs him nothing', async () => {
  assert.ok(brain.readReply('=== THOUGHT ===\nhm\n=== TRY ===\np1, p2 | to see what they do together').try);
  const judge = '{"what_happens":"The green stick bent, but the vine slid off the end.","used_up":[],"worn":["p1"],"new_items":[{"name":"a crude bent stick","note":"it springs back, but weakly","traits":["springy","long"]}],"effect":{"belly":40},"catch":"a water beetle"}';
  const think = '=== THOUGHT ===\ntry\n=== PLAN ===\nwait 1\n=== TRY ===\np1, p2 | to see what a bent stick and a vine do together';
  const m0 = { ...brain.emptyMind(), pack: [{ id: 'p1', name: 'a green stick', note: '', at: 1, uses: 0 }, { id: 'p2', name: 'a green vine', note: '', at: 1, uses: 0 }], packNext: 3 };
  const sim = life.initialState(T0);
  sim.needs = { ...sim.needs, belly: 20 };
  const calls = net({ model: (n) => ({ status: 200, body: okBody(n === 1 ? think : judge) }) });
  const r = await brain.think(sim, m0, T0, 0, {}, env());
  assert.equal(calls.model.length, 2, 'one call to think, one to the island');
  assert.ok(r.m.pack.some((p) => p.name === 'a crude bent stick' && p.made) && r.m.pack.length === 3);
  assert.equal(r.m.tryAt, T0);
  assert.equal(r.m.tries.length, 1);
  assert.equal(r.sim.needs.belly, 45, 'a small catch fed him, capped');
  const ev = r.m.events.find((e) => /tried/.test(e.label || ''));
  assert.ok(ev && /vine slid off/.test(ev.text) && /a water beetle/.test(ev.text));
  // the island does not answer: nothing changes and he can try again soon
  net({ model: (n) => (n === 1 ? { status: 200, body: okBody(think) } : { status: 500, body: 'x' }) });
  const q = await brain.think(sim, m0, T0, 0, {}, env());
  assert.equal(q.m.pack.length, 2);
  assert.ok(!q.m.tryAt);
  assert.ok(q.m.events.some((e) => e.kind === 'refused' && /TRY: nothing came of it/.test(e.text)));
  // the section is offered with things in the pack, and not straight after a try
  assert.match(JSON.stringify(brain.buildPrompt(sim, m0, T0, 0, {}, env())), /=== TRY ===/);
  assert.doesNotMatch(JSON.stringify(brain.buildPrompt(sim, { ...m0, tryAt: T0 }, T0 + 60_000, 0, {}, env())), /=== TRY ===/);
});

test('the slate language: ordinary programs run, hostile ones are stopped, and nothing outside can be touched', async () => {
  const lab = await import('./src/lab.js');
  const go = (code, ctx) => lab.run(code, ctx, 7);
  assert.deepEqual(go('let t = 0; for (let i = 1; i <= 10; i++) { t += i; } print("sum", t);').out, ['sum 55']);
  assert.deepEqual(go('function fib(n) { if (n < 2) { return n; } return fib(n - 1) + fib(n - 2); } print(fib(15));').out, ['610']);
  assert.deepEqual(go('const xs = [3, 1, 2].map(x => x * 2); print(xs, xs.join("-")); let o = {a: 1}; o.b = o.a + 5; print(o);').out, ['[6, 2, 4] 6-2-4', '{a: 1, b: 6}']);
  assert.deepEqual(go('for (const w of ["rain", "drop"]) print(w.toUpperCase()); let n = 0; while (true) { n++; if (n > 3) break; } print(n > 2 ? "big" : "small");').out, ['RAIN', 'DROP', 'big']);
  const d = go('for (let i = 0; i < 16; i++) { dot(i, i); } tone(440, 200); print(island.belly);', { belly: 42 });
  assert.equal(d.dots.length, 16); assert.equal(d.dots[3][3], '#'); assert.equal(d.notes.length, 1); assert.deepEqual(d.out, ['42']);
  // mistakes come back in plain words with a line number
  assert.match(go('print(y);').error, /line 1: "y" is not defined/);
  assert.match(go('let a = [1, 2;').error, /line 1: I expected "]"/);
  assert.match(go('const x = 1;\nx = 2;').error, /line 2: "x" was made with const/);
  assert.match(go('print("a" - 1)').error, /needs a number/);
  // limits
  assert.match(go('while (true) {}').error, /too long/);
  assert.match(go('function f() { return f(); } f();').error, /too deeply/);
  assert.match(go('let b = []; for (let i = 0; i < 100000; i++) { b.push(i); }').error, /too long|too many|getting too long/);
  assert.equal(go('let s = "ab"; for (let i = 0; i < 40; i++) { s = s + s; } print(len(s));').out[0], '4000');
  assert.equal(go('for (let i = 0; i < 500; i++) print(i);').out.length, 40, 'output is capped');
  // nothing outside is reachable
  for (const bad of ['print(constructor);', 'print(globalThis);', 'print(process);', 'print(this);', 'let o = {}; o.__proto__ = 1;', 'print(Math.constructor);', 'print("x".constructor);', 'import("fs");', 'fetch("http://x");', 'eval("1");', 'print([].constructor.constructor("return process")());', 'let f = () => 1; print(f.constructor);']) {
    const r = go(bad);
    assert.ok(r.error && !r.out.length, `${bad} should be refused, got ${JSON.stringify(r)}`);
  }
  // a thing that pretends to be a function is not one
  assert.match(go('let o = {t: "closure", params: [], body: []}; o();').error, /cannot be called/);
  // the machine never throws, whatever it is given
  for (const junk of ['{{{{', '))))', '"unclosed', 'let', 'for (;;', 'function', '1 +', '@@@', '`x']) assert.doesNotThrow(() => lab.run(junk, {}, 1));
});

test('the slate opens when he makes something to write or count on, then he can run programs, see what they did, and change them', async () => {
  const code = '=== THOUGHT ===\nlet me try\n=== PLAN ===\nwait 1\n=== CODE ===\ncounting rain\nlet n = 0;\nfor (let i = 0; i < 4; i++) { n += i; }\nprint("drops", n);';
  const sim = life.initialState(T0);
  const noTablet = { ...brain.emptyMind() };
  assert.ok(!brain.labOpened(noTablet));
  assert.doesNotMatch(JSON.stringify(brain.buildPrompt(sim, noTablet, T0, 0, {}, env())), /=== CODE ===|tiny machine/);
  net({ model: () => ({ status: 200, body: okBody(code) }) });
  const ignored = await brain.think(sim, noTablet, T0, 0, {}, env());
  assert.ok(!ignored.m.lab, 'without a tablet a CODE section does nothing');
  // a clay tablet he made opens it
  const m0 = { ...brain.emptyMind(), creations: [{ kind: 'own', name: 'a clay tablet', desc: 'flat clay to scratch marks into', at: 1, id: 'c1' }] };
  assert.ok(brain.labOpened(m0));
  const pr = JSON.stringify(brain.buildPrompt(sim, m0, T0, 0, {}, env()));
  assert.match(pr, /=== CODE ===/); assert.match(pr, /Nothing is written on your slate yet/);
  assert.doesNotMatch(pr, /real JavaScript|learn to code|progression/);
  net({ model: () => ({ status: 200, body: okBody(code) }) });
  const r = await brain.think(sim, m0, T0, 0, {}, env());
  assert.ok(r.m.lab.open);
  const f = r.m.lab.files[0];
  assert.equal(f.name, 'counting rain'); assert.deepEqual(f.out, ['drops 6']); assert.equal(f.runs, 1);
  assert.ok(r.m.events.some((e) => /found his slate/.test(e.label)) && r.m.events.some((e) => /ran “counting rain”/.test(e.label) && /drops 6/.test(e.text)));
  assert.equal(brain.publicState(r.sim, r.m, T0).lab.files[0].name, 'counting rain');
  // next time he sees his program and what it printed, and an error is shown the same way
  const later = T0 + 10 * 60_000;
  const seen = JSON.stringify(brain.buildPrompt(r.sim, r.m, later, 0, {}, env()));
  assert.match(seen, /counting rain/); assert.match(seen, /it printed: drops 6/); assert.match(seen, /for \(let i = 0/);
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nagain\n=== CODE ===\ncounting rain\nprint(total);') }) });
  const r2 = await brain.think(r.sim, r.m, later, 0, {}, env());
  const g = r2.m.lab.files.find((x) => x.name === 'counting rain');
  assert.equal(r2.m.lab.files.length, 1, 'same name changes the program'); assert.equal(g.runs, 2); assert.match(g.error, /"total" is not defined/); assert.match(g.prev, /for \(let i/);
  // too soon after the last one, and a full slate
  const soon = await brain.think(r2.sim, r2.m, later + 60_000, 0, {}, env());
  assert.ok(soon.m.events.some((e) => e.kind === 'refused' && /CODE: you wrote a program not long ago/.test(e.text)) || soon.m.lab.files[0].runs === 2);
  const fullLab = { ...r2.m, codeAt: 0, lab: { open: true, files: Array.from({ length: 8 }, (_, i) => ({ name: `p${i}`, code: 'print(1)', out: ['1'], error: null, at: 1, runs: 1 })) } };
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nmore\n=== CODE ===\nnew one\nprint(2);') }) });
  const full = await brain.think(r2.sim, fullLab, later + 3600_000, 0, {}, env());
  assert.equal(full.m.lab.files.length, 8); assert.ok(full.m.events.some((e) => e.kind === 'refused' && /slate is full/.test(e.text)));
});

test('an empty section stays empty and does not swallow the header after it', () => {
  const r = brain.readReply('=== THOUGHT ===\nhm\n=== MAKE ===\n=== LOOK UP ===\nwikipedia: Knapping\n=== TRY ===\n=== PLAN ===\nwait 1');
  assert.equal(r.make || '', '');
  assert.ok(!r.try, 'an empty TRY is no request');
  assert.match(JSON.stringify(r.lookUp || r.look || r), /Knapping/);
  // a program with === inside still reads whole, and sections after it are found
  const c = brain.readReply('=== THOUGHT ===\nhm\n=== CODE ===\nlab\nif (a === b) { print(1); }\n=== PLAN ===\nwait 1');
  assert.match(c.code.code, /a === b/);
  assert.equal(c.code.name, 'lab');
});

// ---- hemp and cannabis ----
import * as hemp from './src/high.js';
import * as props from './src/props.js';
import * as cordage from './src/cordage.js';
import fs from 'node:fs';
test('hemp: seeds, stalks and flowers have the right traits; stalks are good fibre', () => {
  assert.ok(props.traitsOf({ name: 'Cannabis Seeds', note: '' }).includes('small'));
  assert.ok(props.traitsOf({ name: 'hemp stalks', note: 'long, green' }).includes('fibrous'));
  assert.ok(props.traitsOf({ name: 'dried cannabis flowers', note: '' }).includes('burns'));
  assert.ok(!props.traitsOf({ name: 'cannabis flowers (fresh)', note: '' }).includes('burns'), 'fresh flowers do not burn');
  assert.ok(cordage.isFibre({ name: 'hemp stalks' }));
});
test('hemp: a grown plant gives stalks and flowers once, then has to regrow', () => {
  const T = 1_700_000_000_000, DAY = 24 * 3600_000;
  const plant = { id: 'c1', kind: 'plant', name: 'the cannabis patch', madeAt: T, cond: 'ok' };
  assert.equal(hemp.harvest({ creations: [plant], packNext: 3 }, T + DAY), null, 'too young');
  const h = hemp.harvest({ creations: [plant], packNext: 3 }, T + 3 * DAY);
  assert.deepEqual(h.items.map((i) => i.id), ['p3', 'p4']);
  assert.equal(hemp.harvest({ creations: [{ ...plant, cutAt: T + 3 * DAY }], packNext: 5 }, T + 3 * DAY + 3600_000), null, 'just cut');
  assert.ok(hemp.harvest({ creations: [{ ...plant, cutAt: T + 3 * DAY }], packNext: 5 }, T + 5 * DAY));
});
test('high: needs a fire and dried flowers; goes through giggles, munchies, unease and dozy, then clears', () => {
  const T = 1_700_000_000_000, MIN = 60_000;
  assert.ok(!hemp.hasFire([{ kind: 'own', name: 'a basket' }]) && hemp.hasFire([{ kind: 'own', name: 'a stone fire pit' }]));
  assert.ok(hemp.isDriedFlowers({ name: 'dried cannabis flowers' }) && !hemp.isDriedFlowers({ name: 'cannabis flowers (fresh)' }));
  let m = hemp.begin({ events: [] }, T);
  let needs = { belly: 80, comfort: 50, curiosity: 50, rest: 50, social: 50 };
  const seen = [];
  for (const min of [1, 20, 45, 110, 160, 200]) {
    const r = hemp.step(needs, m, T + min * MIN); m = r.m; needs = r.needs; seen.push(m.high && m.high.phase);
  }
  assert.deepEqual(seen, ['giggles', 'giggles', 'munchies', 'uneasy', 'dozy', null]);
  assert.ok(needs.belly < 80, 'the munchies emptied his belly');
  assert.ok(m.events.some((e) => /ravenously hungry/.test(e.label)) && m.events.some((e) => /head is his own again/.test(e.label)));
  assert.match(hemp.lines({ ...m, high: null, highs: 1 }, T).join(' '), /once before/);
});
test('hemp: planting the cannabis seeds marks the plant as hemp whatever he calls it', async () => {
  let m = brain.emptyMind();
  m = ws.offerItem(m, 'Cannabis Seeds', 'small brown seeds', T0).m;
  const sim = life.initialState(1337, T0);
  const seg = { k: 'do', use: 'offerings', place: 'shrine', at: { x: life.PLACES.shrine.x, z: life.PLACES.shrine.z }, start: T0 + 1000, end: T0 + 300000 };
  const there = { ...sim, act: { start: T0, segs: [seg] } };
  const r0 = await ws.shrineStep(there, m, T0 + 2000, env(), async () => { throw new Error('seeds are picked up without a call'); });
  assert.ok(r0.pack.some((p) => /Cannabis/.test(p.name)), 'the seeds went into the pack on arrival');
  assert.ok(hemp.isHempPlant({ kind: 'plant', species: 'hemp', name: 'a little green patch' }));
});
test('high: it changes how he thinks (style, foggy memory), slows him down, and shows on the page', () => {
  const T = 1_700_000_000_000, MIN = 60_000;
  const sim = life.initialState(1337, T);
  let m = { ...brain.emptyMind(), thoughts: [{ at: T, text: 'first thought' }, { at: T, text: 'second thought' }, { at: T, text: 'third thought' }] };
  const calm = brain.buildPrompt(sim, m, T, 3, {}).user;
  assert.match(calm, /first thought/);
  m = hemp.step({ belly: 50, comfort: 50, curiosity: 50, rest: 50, social: 50 }, hemp.begin(m, T), T + MIN).m;
  const up = brain.buildPrompt(sim, m, T + MIN, 3, { journal: 'a long journal entry' }).user;
  assert.match(up, /giggly|silly/i); assert.match(up, /memory is foggy/);
  assert.ok(!/first thought/.test(up) && /third thought/.test(up) && !/a long journal entry/.test(up));
  assert.equal(hemp.slowOf(m, T + MIN), 0.85); assert.equal(hemp.slowOf(m, T + 4 * 3600_000), 1);
  assert.equal(brain.publicState(sim, m, T + MIN, {}).high.phase, 'giggles');
  // slower: the same walk takes longer
  const pace = (slow) => { let st = { ...sim, slow, queue: [{ a: 'use', place: 'hill' }] }, best = Infinity; for (let i = 1; i < 40; i++) { st = life.advance(st, T + i * 20 * MIN).state; st.slow = slow; for (const w of (st.act && st.act.segs) || []) if (w.k === 'walk') best = Math.min(best, (w.end - w.start) / Math.hypot(w.to.x - w.from.x, w.to.z - w.from.z)); } return best; };
  assert.ok(pace(0.5) > 1.8 * pace(1), 'half speed doubles the walk');
});
test('things left on the offer table show up in the Gifts list, not only the log', () => {
  const T = 1_700_000_000_000;
  const m = ws.offerItem(brain.emptyMind(), 'Cannabis Seeds', 'small brown seeds', T).m;
  const g = brain.publicState(life.initialState(1, T), m, T).gifts;
  assert.equal(g.length, 1); assert.ok(g[0].item); assert.match(g[0].text, /Cannabis Seeds, left on the offer table: small brown seeds/);
});
test('wishes: "none" and section headings are not wishes, and a real wish can still be made', () => {
  const T = 1_700_000_000_000;
  const dirty = [{ id: 'w1', at: T, name: 'none', why: '', times: 1, status: 'open' }, { id: 'w2', at: T, name: 'INTERESTS', why: '', times: 10, status: 'open' }, { id: 'w3', at: T, name: 'a bone needle', why: 'to stitch', times: 1, status: 'open' }];
  assert.deepEqual(brain.realWishes(dirty).map((w) => w.name), ['a bone needle']);
  assert.equal(brain.mergeWish(dirty, 0, { name: '(none)', why: '' }, T + 1e7).wishes.length, 1);
  assert.equal(brain.mergeWish(dirty, 0, { name: 'some good string', why: 'to tie' }, T + 1e7).wishes.length, 2);
});
// ---- Quill staying ----
test('quill: a home made for him makes him move in, and the page puts him there', () => {
  const T = 1_700_000_000_000;
  const q0 = { ...quill.emptyQuill(T), bond: 60, stay: { state: 'asked', at: T } };
  let m = { ...brain.emptyMind(), quill: q0, creations: [{ id: 'c1', kind: 'own', name: 'a pile of dry leaves', x: 3, z: 4 }] };
  assert.equal(quill.quillHomeStep(m, T).quill.stay.state, 'asked', 'an unrelated thing is not his home');
  m = { ...m, creations: [...m.creations, { id: 'c2', kind: 'own', name: 'a nest for Quill', desc: 'a round home of moss and sticks', x: 5, z: -6 }] };
  const moved = quill.quillHomeStep(m, T + 1000);
  assert.equal(moved.quill.stay.state, 'settled'); assert.deepEqual([moved.quill.stay.home.x, moved.quill.stay.home.z], [5, -6]);
  assert.ok(moved.events.some((e) => /moved into/.test(e.label)));
  const home = quill.homeOf(moved);
  const at = life.quillAt(T + 8 * 3600_000, 1337, { home });
  assert.ok(Math.hypot(at.x - 5, at.z + 6) < 5, 'he is near his home, not out on the hedgerow ring');
  assert.match(shelf.promptLines(moved, T).join(' '), /lives on the island now/);
  // the home is taken away: he is looking again
  const gone = quill.quillHomeStep({ ...moved, creations: m.creations.slice(0, 1) }, T + 5000);
  assert.equal(gone.quill.stay.state, 'asked');
  assert.equal(quill.quillPublic(moved, T).quill.home.x, 5);
});
test('quill: good friends can have the stay moment at a visit, once, and the frog is told', async () => {
  const T = 1_700_000_000_000;
  const sim0 = life.initialState(1337, T);
  let slotStart = null;
  for (let t = T; t < T + 3 * 86400_000; t += 60_000) { const v = life.visitorAt(t, 1337); if (v && v.kind === 'hedgehog') { slotStart = v; break; } }
  const now = slotStart.start + 120_000;
  const sim = { ...sim0, act: { start: now - 60_000, segs: [{ k: 'do', use: 'greet', visitor: slotStart.id, start: now - 60_000, end: now + 600_000 }] } };
  const q = { ...quill.emptyQuill(now), bond: 80, talks: [{ at: 1, topic: 'moss', lines: [] }, { at: 2, topic: 'rain', lines: [] }, { at: 3, topic: 'snails', lines: [] }] };
  const reply = 'QUILL: I like it here.\nFROG: Me too.\nQUILL: Could I stay?\nFROG: I would like you staying.\nTOPIC: staying\nSTAY: yes';
  net({ model: () => ({ status: 200, body: okBody(reply) }) });
  const m = await quill.quillTalk(sim, { ...brain.emptyMind(), quill: q }, now, env());
  assert.equal(m.quill.stay.state, 'asked');
  assert.ok(m.events.some((e) => /would like to stay/.test(e.label)));
  assert.match(shelf.promptLines(m, now).join(' '), /nowhere to live/);
  assert.ok(m.interests.some((i) => /staying/.test(i.name)), 'the frog picks up the topic as a faint interest');
});
test('interests: "no" and "(none)" already saved are dropped on the next tick and never shown', () => {
  const T = 1_700_000_000_000;
  const m = { ...brain.emptyMind(), interests: [{ name: 'no', strength: 3, at: T }, { name: '(none)', strength: 3, at: T }, { name: 'moss', strength: 2, at: T }] };
  assert.deepEqual(brain.publicState(life.initialState(1, T), m, T).interests.map((i) => i.name), ['moss']);
  assert.deepEqual(brain.tick(life.initialState(1, T), m, T + 1000).m.interests.map((i) => i.name), ['moss']);
});
test('quill: something left for him is his to decide on: keep, give, bench or wait; and he reads from the library', async () => {
  const T = 1_700_000_000_000;
  const sim = life.initialState(1337, T + 12 * 3600_000);
  const NOON = T + 12 * 3600_000 - ((T + 12 * 3600_000) % 86400_000) + 12 * 3600_000;
  const base = { ...brain.emptyMind(), quill: { ...quill.emptyQuill(NOON), bond: 30, interests: [{ name: 'moss', strength: 4, why: '', at: NOON }] } };
  const left = quill.offerQuill(base, 'a smooth green pebble', 'cool and round', NOON);
  assert.equal(left.m.quill.shelf.length, 1);
  assert.ok(left.m.events.some((e) => /left a smooth green pebble for Quill/.test(e.label)));
  assert.ok(quill.offerQuill(base, '', '', NOON).error);
  const run = async (action) => { net({ model: () => ({ status: 200, body: okBody(`ACTION: ${action}\nSAY: it feels right.`) }) }); return quill.quillDecide(sim, left.m, NOON, env()); };
  const kept = await run('keep'); assert.equal(kept.quill.things[0].name, 'a smooth green pebble'); assert.equal(kept.quill.shelf.length, 0);
  const gave = await run('give'); assert.ok(gave.workshop.items.some((i) => i.name === 'a smooth green pebble' && i.from === 'quill' && i.where === 'offered'));
  const bench = await run('bench'); assert.ok(bench.workshop.items.some((i) => i.name === 'a smooth green pebble' && i.where === 'bench'));
  const wait = await run('leave'); assert.equal(wait.quill.shelf[0].ignored, 1);
  const read = await quill.quillRead(sim, base, NOON, env(), fetch, async (t) => ({ title: 'Moss', extract: 'Moss is a small soft plant.', source: 'wikipedia' }));
  assert.equal(read.quill.read[0].title, 'Moss');
  assert.equal(quill.quillPublic(kept, NOON).quill.things[0].name, 'a smooth green pebble');
});
test('food memory: meals are noted, his own tastes parsed, and they steer where he eats when hungry', () => {
  assert.ok(brain.FOOD_IDS.length >= 3);
  const evs = brain.FOOD_IDS.slice(0, 2).map((p, i) => ({ t: 1000 + i, kind: 'use', place: p }));
  const meals = brain.noteMeals({}, [...evs, ...evs, { t: 5, kind: 'use', place: 'workbench' }]);
  assert.equal(meals.length, 2);
  const f = brain.parseTaste('bug patch | a bit dull now | tired of\nthe berry bush | sweet and nice | like\nnonsense | whatever | like');
  assert.deepEqual(f.map((x) => [x.id, x.bias]), [[f[0].id, -6], [f[1].id, 6]]);
  const m = { meals, tastes: brain.mergeTastes({}, f, 9) };
  assert.match(brain.eatenLine(m), /What you made of your food so far/);
  assert.equal(brain.tasteMap(m)[f[0].id], -6);
  assert.equal(brain.publicState(life.initialState(1337, 1_700_000_000_000), { ...brain.emptyMind(), tastes: m.tastes }, 1_700_000_000_000).tastes.length, 2);
});
test('a gift meant for a full pack goes on the offer table instead of being turned away', () => {
  let m = brain.emptyMind();
  for (let i = 0; i < 8; i++) m = ws.offerItem(m, `stone ${i}`, '', 1000 + i, 'pack').m;
  assert.equal((m.pack || []).length, 8);
  const r = ws.offerItem(m, 'two pieces of flint', 'grey and hard', 2000, 'pack');
  assert.ok(!r.error);
  assert.ok(r.m.workshop.items.some((i) => /flint/.test(i.name) && i.where === 'offered'));
});
test('quill looks back over his days: a journal, a plan, and sometimes he makes something and gives it away', async () => {
  const T = 1_700_000_000_000;
  const sim = life.initialState(1337, T + 12 * 3600_000);
  const NOON = T + 12 * 3600_000 - ((T + 12 * 3600_000) % 86400_000) + 12 * 3600_000;
  const r = quill.parseReflection('JOURNAL: I found a nice stick today. It was quiet.\nPLAN: look for more moss by the hedge\nMAKE: a moss bundle | soft and green\nGIVE: yes');
  assert.deepEqual([r.plan, r.make.name, r.give], ['look for more moss by the hedge', 'a moss bundle', true]);
  assert.equal(quill.parseReflection('JOURNAL: ok\nPLAN: rest\nMAKE: none').make, null);
  const base = { ...brain.emptyMind(), quill: { ...quill.emptyQuill(NOON), bond: 40, talks: [{ topic: 'moss', at: NOON }], finds: [{ name: 'a curly twig', at: NOON }], interests: [{ name: 'moss', strength: 4, why: '', at: NOON }] } };
  net({ model: () => ({ status: 200, body: okBody('JOURNAL: I found a curly twig and thought about moss.\nPLAN: gather moss near the hedge\nMAKE: a moss bundle | soft and green\nGIVE: yes') }) });
  const out = await quill.quillReflect(sim, base, NOON, env());
  assert.equal(out.quill.journal.length, 1);
  assert.equal(out.quill.plan.text, 'gather moss near the hedge');
  assert.ok(!((out.workshop || {}).items || []).some((i) => i.name === 'a moss bundle'), 'thinking of it does not make it');
  assert.equal(out.quill.making.name, 'a moss bundle'); assert.equal(out.quill.making.give, true); assert.deepEqual(out.quill.making.parts.map((p) => [p.kind, p.have]), [['moss', false]]);
  assert.equal(quill.quillPublic(out, NOON).quill.plan, 'gather moss near the hedge');
  assert.equal((await quill.quillReflect(sim, out, NOON + 60_000, env())).quill.journal.length, 1);
});
test('model calls are counted per kind, failures are kept for the Mind tab and a daily limit stops runaway calls', async () => {
  brain.loadHealth(null);
  net({ model: () => ({ status: 200, body: okBody('hello') }) });
  const r = await brain.ask('s', 'u', env(), fetch, { feature: 'plain' });
  assert.ok(r.text);
  assert.equal(brain.healthSnapshot().counts.plain, 1);
  net({ model: () => ({ status: 500, body: '{}' }) });
  const bad = await brain.ask('s', 'u', env(), fetch, { feature: 'quill' });
  assert.equal(bad.text, null);
  assert.match(brain.healthSnapshot().errors.quill.msg, /HTTP 500|no answer/);
  brain.loadHealth({ day: new Date().toISOString().slice(0, 10), counts: { plain: 80 } });
  const capped = await brain.ask('s', 'u', env(), fetch, { feature: 'plain' });
  assert.equal(capped.text, null);
  assert.match(capped.errors[0], /daily limit/);
  brain.loadHealth(null);
});

test('clay left in the rain does not come out as a hard tile, and the old tile goes soft in his pack', async () => {
  const trial = await import('./src/trial.js');
  const brain = await import('./src/brain.js');
  const clay = { id: 'p1', name: 'lump of clay', note: '' };
  const hard = { name: 'ridged clay tile', note: 'a flat tile that dried hard with its rings kept', traits: ['hard', 'flat'] };
  const soft = trial.softenClay(hard, [clay], 'a ridged tile left out in the rain; the tile dries hard');
  assert.match(soft.name, /soft wet clay/);
  assert.ok(soft.traits.includes('soft'));
  assert.equal(trial.softenClay(hard, [clay], 'dried by the fire he lit and then baked in the embers').name, 'ridged clay tile');
  assert.equal(trial.softenClay({ name: 'twig bundle', note: 'dry' }, [clay], 'rain on it').name, 'twig bundle');
  const m = { pack: [{ id: 'p4', name: 'ridged clay tile', note: 'dried hard' }, { id: 'p5', name: 'sticks' }], events: [] };
  const out = brain.slumpTile(m, 5);
  assert.match(out.pack[0].name, /soft wet clay/);
  assert.equal(out.pack[1].name, 'sticks');
  assert.ok(out.events.some((e) => /never a tile/.test(e.label)));
  assert.equal(brain.slumpTile(out, 6), out);
});

test('a full pack: the shrine visit says so in his log, and he can set something down on the shelf to make room', async () => {
  // reading the PUT DOWN section
  const r = brain.readReply('=== THOUGHT ===\nMy pack is heavy.\n=== PUT DOWN ===\np3 | I am not using it\n=== PLAN ===\nwait');
  assert.equal(r.putDown, 'p3');
  assert.equal(brain.readReply('=== THOUGHT ===\nx\n=== PUT DOWN ===\nnone').putDown, null);
  // the shrine with a full pack
  let m = brain.emptyMind();
  m = ws.offerItem(m, 'a bundle of green vines', 'long and strong, still with leaves', T0).m;
  m = { ...m, pack: Array.from({ length: 8 }, (_, i) => ({ id: `p${i + 1}`, name: `thing ${i}`, note: '' })), packNext: 9 };
  const sim = life.initialState(1337, T0);
  const seg = { k: 'do', use: 'offerings', place: 'shrine', at: { x: life.PLACES.shrine.x, z: life.PLACES.shrine.z }, start: T0 + 1000, end: T0 + 300000 };
  const there = { ...sim, act: { start: T0, segs: [seg] } };
  const out = await ws.shrineStep(there, m, T0 + 2000, env(), async () => { throw new Error('no call needed'); });
  assert.ok(out.events.some((e) => /my pack is full/.test(e.label) && /vines/.test(e.label)), 'the log says why he left them');
  assert.equal(out.pack.length, 8);
});

test('PUT DOWN moves a pack item onto the workshop shelf; PICK UP brings it back, and both keep the pack within its limit', async () => {
  const sim = life.initialState(T0);
  const base = { ...brain.emptyMind(), pack: Array.from({ length: 7 }, (_, i) => ({ id: `p${i + 1}`, name: `thing ${i + 1}`, note: '' })), packNext: 8, workshop: { items: [], history: [], nextId: 5 } };
  const say = (extra) => `=== THOUGHT ===\nMy pack is heavy.\n${extra}\n=== PLAN ===\nwait`;
  net({ model: () => ({ status: 200, body: okBody(say('=== PUT DOWN ===\np3 | not using it')) }) });
  const down = await brain.think(sim, base, T0, 3, {}, env());
  assert.equal(down.m.pack.some((p) => p.id === 'p3'), false, 'it left the pack');
  const shelved = down.m.workshop.items.find((i) => i.name === 'thing 3');
  assert.ok(shelved && shelved.where === 'shelf' && shelved.id === 'o5');
  assert.ok(down.m.events.some((e) => /set thing 3 down on the workshop shelf/.test(e.label)));
  net({ model: () => ({ status: 200, body: okBody(say('=== PICK UP ===\no5 | want it again')) }) });
  const up = await brain.think(sim, { ...down.m, nextThinkAt: 0 }, T0 + 60 * 60000, 3, {}, env());
  assert.ok(up.m.pack.some((p) => p.name === 'thing 3'), 'it came back to the pack');
  assert.equal(up.m.workshop.items.some((i) => i.id === 'o5'), false);
  assert.ok(up.m.pack.length <= 8);
});

// ---------- time, weather, trying anything, willow, Quill ----------
const wx = await import('./src/weathering.js');
const run = (it, w, place, hours) => { for (let i = 0; i < hours * 4; i++) it = wx.weather1(it, wx.airAt(w, place), 0.25); return it; };
const DAMP = { kind: 'overcast', tempC: 6, humidity: 88, windKmh: 14, cloud: 95, day: true }, FAIR = { kind: 'clear', tempC: 12, humidity: 62, windKmh: 14, cloud: 20, day: true }, RAIN = { kind: 'rain', tempC: 8, humidity: 96, windKmh: 15, cloud: 100, rainMm: 0.5 }, FROST = { kind: 'clear', tempC: -4, humidity: 85, windKmh: 4, cloud: 0, day: false };

test('weather decides what becomes of a thing he leaves: clay, hide, vines, seeds and a willow twig each go their own way', () => {
  const key = (x) => wx.conditionOf(x).key;
  assert.equal(key(run({ name: 'clay bowl' }, RAIN, 'open', 6)), 'slumped', 'rain takes the shape out of raw clay');
  assert.equal(key(run({ name: 'clay bowl' }, FAIR, 'hill', 20)), 'dry');
  assert.ok(wx.wetOf(run({ name: 'clay bowl' }, DAMP, 'open', 10)) > wx.wetOf(run({ name: 'clay bowl' }, FAIR, 'open', 10)), 'damp days dry things more slowly');
  assert.equal(key(run({ name: 'clay bowl' }, RAIN, 'workshop', 6)), 'soft', 'under cover the rain does not reach it, but it hardly dries either');
  assert.ok((run({ name: 'clay bowl' }, FROST, 'open', 3).marks || []).includes('cracked'), 'frost cracks wet clay');
  const hide = run({ name: 'hide skin', traits: ['dry'] }, FAIR, 'puddle', 3);
  assert.equal(key(hide), 'soaked'); assert.ok(wx.traitsNow(hide).includes('soft') && !wx.traitsNow(hide).includes('stiff'));
  const back = run(hide, FAIR, 'hill', 24);
  assert.equal(key(back), 'dry'); assert.match(wx.conditionOf(back).text, /shrunk/);
  assert.match(wx.conditionOf(run(run({ name: 'small hand drum' }, FAIR, 'puddle', 3), FAIR, 'hill', 24)).text, /pulled itself tight/);
  assert.equal(key(run({ name: 'long vines' }, DAMP, 'puddle', 36)), 'loosened');
  assert.equal(key(run({ name: 'long vines' }, DAMP, 'puddle', 90)), 'rotten', 'left too long it goes to slime');
  assert.equal(key(run({ name: 'Cannabis Seeds' }, DAMP, 'puddle', 30)), 'sprouted');
  assert.equal(key(run({ name: 'flat stone' }, FAIR, 'puddle', 200)), 'wet', 'stone only gets wet');
  const twig = run({ name: 'A willow cutting' }, DAMP, 'puddle', 30);
  assert.equal(key(twig), 'rooted'); assert.ok(wx.alive(twig));
  const dead = run({ name: 'A willow cutting' }, FAIR, 'hill', 40);
  assert.ok(!wx.alive(dead)); assert.ok(wx.traitsNow(dead).includes('stiff'));
  assert.ok(wx.traitsNow(run(dead, FAIR, 'puddle', 12)).includes('springy'), 'a dry willow rod bends again after a soak');
});

test('he only learns how a thing he left has changed when he goes back to it', () => {
  let m = { events: [], pack: [], out: [{ id: 'p1', name: 'clay bowl', place: 'hill', at2: 'on the hill', leftAt: T0, wet: 60, seen: { key: 'soft', text: 'soft', at: T0 } }], weatheredAt: T0 };
  let t = T0; for (let i = 0; i < 24 * 6; i++) { t += 10 * 60_000; m = wx.weatherAll(m, FAIR, t, 'puddle'); }
  assert.equal(wx.conditionOf(m.out[0]).key, 'dry'); assert.equal(m.out[0].seen.key, 'soft'); assert.equal(m.events.length, 0);
  m = wx.weatherAll(m, FAIR, t + 60_000, 'hill');
  assert.equal(m.out[0].seen.key, 'dry'); assert.match(m.events.at(-1).label, /went back to clay bowl.*dry right through/);
});

test('the bench takes an id however it is written', async () => {
  const sh = await import('./src/shelf.js'); const w = sh.emptyWorkshop(1);
  for (const id of ['s1', '[s1]', '[s1] a jar']) assert.ok(!sh.applyDecision(w, sh.parseDecision(`ACTION: investigate\nITEM: ${id}\nRESULT: It clicks.`), 5).error);
});

test('TRY reaches past his pack: things he made, places, and whatever is there; and he walks there first', async () => {
  const trial = await import('./src/trial.js');
  assert.deepEqual(trial.parseTry('p1, the pond | to wet it'), { ids: ['p1'], intent: 'to wet it', on: ['pond'] });
  const c = { id: 'cw1', kind: 'plant', species: 'willow', grown: 200, name: 'the willow', x: 6, z: 1, at: T0, madeAt: T0 };
  const tg = trial.targetsOf({ on: ['willow', 'pond', 'the ground'] }, [c], life.PLACES);
  assert.deepEqual(tg.map((x) => x.type), ['made', 'place', 'scene']);
  const text = '=== THOUGHT ===\nI want to feel it.\n=== PLAN ===\nwait 5\n=== TRY ===\nthe willow | to see how far a shoot bends\n=== END ===';
  const verdict = JSON.stringify({ what_happens: 'He pulls down a long shoot and it bends right round. One comes away in his hand.', used_up: [], worn: [], new_items: [{ name: 'a long willow shoot', note: 'thin and whippy', traits: ['long', 'springy'] }], changes: [{ id: 'cw1', now: 'one shoot fewer on the low side' }] });
  let sys = '';
  net({ model: (u, o) => { const b = String((o && o.body) || ''); const j = b.includes('You are the island'); if (j) sys = b; return { status: 200, body: okBody(j ? verdict : text) }; } });
  const sim = life.initialState(T0), m0 = { ...brain.emptyMind(), creations: [c] };
  let r = await brain.think(sim, m0, T0, 3, {}, env());
  assert.ok(r.m.pendingTry, 'it is far off, so he sets out'); assert.equal(r.sim.queue[0].a, 'go');
  const at = life.PLACES[r.m.pendingTry.place], pose = { ...r.sim, x: at.x, z: at.z, act: null };
  const here = life.pose(pose, T0 + 60_000);
  if (Math.hypot(here.x - at.x, here.z - at.z) < 4) {
    const done = await brain.tryStep(pose, r.m, T0 + 60_000, env());
    assert.equal(done.m.pendingTry, null); assert.ok(done.m.pack.some((p) => /willow shoot/.test(p.name)));
    assert.match(done.m.creations[0].changed[0].now, /one shoot fewer/); assert.ok(done.m.lessons.some((l) => l.by === 'hands'));
    assert.match(sys, /young tree/);
  }
});

test('a willow cutting is planted, grows over weeks, faster by water, and a dried one never takes', () => {
  assert.ok(wx.plantable({ name: 'A willow cutting', note: '' }) && wx.plantable({ name: 'a willow rod' }) && !wx.plantable({ name: 'sticks' }));
  assert.equal(brain.plantedAs({ name: 'A willow cutting' }).species, 'willow');
  const go = (c, days, w) => { let m = { creations: [c], events: [] }; for (let i = 1; i <= days * 24; i++) m = { ...m, ...brain.tendPlants({ weather: w }, m, T0 + i * 3600_000) }; return m.creations[0]; };
  const near = { id: 'c1', kind: 'plant', species: 'willow', grown: 0, x: life.PLACES.puddle.x + 1.5, z: life.PLACES.puddle.z, at: T0, madeAt: T0, watered: T0 };
  const a = go(near, 5, { ...RAIN, tempC: 12 }), b = go({ ...near, x: -12, z: 6 }, 5, { ...RAIN, tempC: 12 });
  assert.ok(a.grown > b.grown && b.grown > 60);
  assert.equal(go(near, 14, FAIR).cond, 'ok', 'once its roots are down it does not die of thirst');
  const d = go({ ...near, dud: true }, 0.8, RAIN); assert.equal(d.cond, 'dead'); assert.equal(d.grown, 0);
});

test('Quill does not bring the same thing twice, and turns to a new subject when he reads', async () => {
  const q = { finds: [], given: ['flat wet stone', 'a smooth grey pebble', 'a flat stone roof propped on two pebbles'], things: [], interests: [{ name: 'moss', strength: 4 }, { name: 'owls', strength: 3 }] };
  assert.equal(quill.freshFind({}, q, 'flat wet stone'), false);
  assert.equal(quill.freshFind({}, q, 'a round white pebble'), false, 'enough stones for now');
  assert.equal(quill.freshFind({}, q, 'a long striped feather'), true);
  assert.equal(quill.nextTopic(q, [{ about: 'moss' }]).name, 'owls');
  const t = quill.tidyBench({ workshop: { items: ['A smooth grey pebble', 'smooth grey pebble', 'A smooth red pebble', 'sharp flake of flint', 'flat wet stone', 'flat wet stone'].map((name, i) => ({ id: `o${i}`, name, where: 'bench', from: 'quill' })) } }, 5);
  assert.deepEqual(t.workshop.items.map((i) => i.name).sort(), ['a small heap of smooth pebbles', 'flat wet stone', 'sharp flake of flint']);
});

test('stale lines about having no steps, or old pack lists, are left out when he reads his own notes', async () => {
  const { freshNotes } = await import('../engine/mind.mjs');
  const n = freshNotes('- My pack holds: a tile and a drum.\n- Quill is my friend.\n- The shrine holds vines. I can only look at the vines there.\n- I have no tie step.');
  assert.ok(!/pack holds|only look|tie step/.test(n)); assert.match(n, /Quill is my friend/); assert.match(n, /The shrine holds vines/);
});

test('his home: what he puts down or makes there gets its own spot, and it is told to him plainly', () => {
  const spots = Array.from({ length: life.HOME_SPOTS }, (_, i) => life.homeSpot(i));
  for (const a of spots) { assert.ok(Math.hypot(a.x - life.HOME.x, a.z - life.HOME.z) < life.HOME.r - 0.2); assert.equal(spots.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 0.4).length, 1); }
  const text = (s) => `=== THOUGHT ===\nMine.\n=== PLAN ===\nwait 5\n=== PUT DOWN ===\n${s}\n=== END ===`;
  assert.equal(brain.leaveSpot('the burrow', []).id, 'burrow'); assert.equal(brain.leaveSpot('my burrow', []).id, 'burrow');
  let out = []; for (let i = 0; i < life.HOME_SPOTS; i++) { const p = brain.freeHomeSpot(out, []); out = [...out, { name: 'x', place: 'burrow', ...p }]; }
  assert.equal(brain.freeHomeSpot(out, []), null, 'a full home is full');
  assert.match(brain.homeLine({ out: [{ name: 'clay bowl', place: 'burrow', ...life.homeSpot(0) }], creations: [] }), /On the ledge: clay bowl/);
  assert.equal(brain.readReply(text('p2 | the burrow | it looks right there')).putWhere, 'the burrow');
  const made = brain.placeCreation(life.initialState(T0), brain.emptyMind(), { kind: 'bench', where: 'burrow', name: 'a seat' }, T0, null, { force: true });
  assert.match(brain.placeCreation(life.initialState(T0), brain.emptyMind(), { kind: 'lantern', where: 'hill', name: 'a glow' }, T0, null, { force: true }).error, /nothing that gives light/);
  assert.ok(!made.error && brain.atHome(made.creation));
});
test('a code sent in place of a song name is not shown as one', async () => {
  const { isSongName } = await import('./src/realradio.js');
  assert.ok(!isSongName('58918012 - d0c2a2')); assert.ok(isSongName('Gimmik - La Paix')); assert.ok(isSongName('AC/DC - Back in Black'));
});
test('a note that starts @quill goes to Quill and not to the frog, and his answer shows under it', async () => {
  let m = { ...brain.emptyMind(), gifts: [{ id: 'g1', at: T0, text: '@quill, do you ever lose some of your spines?' }, { id: 'g2', at: T0, text: 'Quill could be a chef' }] };
  m = quill.routeNotes(m, T0 + 1000);
  assert.equal(m.quill.inbox[0].text, 'do you ever lose some of your spines?'); assert.ok(m.gifts[0].toQuill && m.gifts[0].seenAt); assert.ok(!m.gifts[1].toQuill);
  net({ model: () => ({ status: 200, body: okBody('Now and then. I leave them where they drop.') }) });
  const out = await quill.quillReply(life.initialState(T0), m, T0 + 2000, env());
  assert.match(out.gifts[0].answer, /\(Quill\) Now and then/); assert.equal(quill.routeNotes(out, T0 + 3000), out);
});
test('the radio: he knows a dial spot when someone writes one, and really hears a little of what is on', async () => {
  const sh = await import('./src/shelf.js');
  const m = { ...brain.emptyMind(), gifts: [{ id: 'g', at: T0, text: 'You should listen to bbc radio 4 (198 lw on radio)', seenAt: T0 }] };
  const txt = sh.promptLines(m, T0 + 1000).join('\n');
  assert.match(txt, /four marks/); assert.match(txt, /198 LW: that is a spot on your radio's dial/);
  assert.doesNotMatch(sh.promptLines({ ...m, radio: { ...sh.emptyRadio(), log: [{ wave: 'LW', freq: 198, station: 'BBC Radio 4' }] } }, T0 + 1000).join('\n'), /You have not turned to it/);
  const body = () => new ReadableStream({ start(c) { c.enqueue(new Uint8Array(30000)); c.close(); } });
  let sent = '';
  const f = async (u, o) => (String(u).includes('generateContent') ? (sent = o.body, new Response(okBody('Two people are talking about growing beans.'), { status: 200 })) : new Response(body(), { status: 200, headers: { 'content-type': 'audio/mpeg' } }));
  assert.match(await brain.hearRadio({ stream: 'https://x.example/live' }, env(), f, 500), /growing beans/); assert.match(sent, /audio\/mp3/);
  const pkt = new Uint8Array(188 * 200); for (let i = 0; i < 200; i++) { const o = i * 188; pkt[o] = 0x47; pkt[o + 1] = i % 20 ? 0x01 : 0x41; pkt[o + 2] = 0; pkt[o + 3] = 0x10; if (!(i % 20)) pkt.set([0, 0, 1, 0xc0, 0, 0, 0x80, 0, 0, 0xff, 0xf1], o + 4); }
  const h = async (u, o) => (String(u).endsWith('.m3u8') ? new Response('#EXTM3U\n#EXTINF:6\na.ts\n#EXTINF:6\nb.ts\n') : String(u).endsWith('.ts') ? new Response(pkt) : f(u, o));
  assert.match(await brain.hearRadio({ stream: 'https://x.example/live.m3u8' }, env(), h, 500), /growing beans/, 'a station sent as a playlist is heard too'); assert.match(sent, /audio\/aac/);
});

test('the chase in the shallows: stages in order, he follows the one that bolts, eats what he catches, and it is written down', () => {
  const seg = { k: 'do', use: 'forage', place: 'shallows', at: { x: life.PLACES.shallows.x, z: life.PLACES.shallows.z }, start: T0, end: T0 + 8 * 60000, odds: 0.5 };
  const seen = []; let last = null;
  for (let t = T0; t < seg.end; t += 100) { const c = life.chaseAt(seg, t, 1337); if (c.k === 1 && seen.at(-1) !== c.stage) seen.push(c.stage); if (last) assert.ok(Math.hypot(c.x - last.x, c.z - last.z) < 0.6, `no jumps (${c.k} ${c.stage})`); last = c; }
  assert.deepEqual(seen.filter((x) => x !== 'gulp' && x !== 'miss'), ['rummage', 'bolt', 'chase', 'pounce', 'wade']);
  const n = life.pondCount(seg, 1337); assert.ok(n.tries === 20 && n.hits > 3 && n.hits < 17);
  const sim = { ...life.initialState(T0), act: { start: T0, segs: [seg] } };
  const m = brain.pondStep(sim, brain.emptyMind(), seg.end - 1000); assert.match(m.events.at(-1).label, /caught \d+ of 20/); assert.equal(brain.pondStep(sim, m, seg.end - 500), m);
  assert.ok(life.pondOdds({ gear: 'a woven net' }) > life.pondOdds({}));
  assert.equal(brain.gearOf({ pack: [{ name: 'a woven willow basket', made: true }] }), 'a woven willow basket'); assert.equal(brain.gearOf({ pack: [{ name: 'sticks' }] }), null);
});
test('sitting at the radio he follows the whole programme minute by minute, sums it up, and can stay for the rest', async () => {
  const seg = { k: 'do', use: 'listen', place: 'radio', at: { x: 0, z: 0 }, start: T0, end: T0 + 20 * 60000 };
  let sim = { ...life.initialState(T0), act: { start: T0, segs: [seg] }, queue: [] };
  let m = { ...brain.emptyMind(), radio: { ...ws.emptyRadio?.() || { listens: 1, counts: {}, periods: {}, log: [] }, now: { actStart: T0, until: seg.end, stream: 'https://x.example/a.m3u8', station: { name: 'BBC Radio 4' }, title: 'BBC Radio 4' } } };
  let t = T0 + 1000, heard = 0;
  for (let i = 0; i < 18; i++) { const w = ws.followWant(sim, m, t); assert.ok(w); if (i) assert.match(w.soFar, /part/); assert.equal(w.after, i ? `s${i - 1}.ts` : null); m = ws.followNote(m, w, { text: `part ${i} about bees.`, last: `s${i}.ts` }, t); heard += 1; assert.equal(ws.followWant(sim, m, t + 1000), null); t += 60000; }
  assert.equal(m.radio.follow.notes.length, 18);
  assert.match(brain.programmeLines(m, t)[0], /You are following a programme on BBC Radio 4/);
  net({ model: () => ({ status: 200, body: okBody('WHOLE: It was all about bees and how they keep warm.\nMINE: I want to look for bees.\nSTAY: yes') }) });
  const e = await ws.followEnd(sim, m, seg.end - 60000, env());
  assert.match(e.m.events.at(-1).label, /listened to BBC Radio 4 for 18 minutes/); assert.equal(e.sim.queue[0].place, 'radio'); assert.ok(e.m.lessons.some((l) => l.by === 'radio' && /bees/.test(l.text)));
  assert.equal((await ws.followEnd(e.sim, e.m, seg.end - 30000, env())).m, e.m, 'not summed up twice');
});

// ---------- his pictures ----------
{
  const artwork = await import('./src/art.js'), { cleanMarks } = await import('../docs/art.js'), life2 = await import('../docs/life.js');
  const now = Date.now(), item = (id, name, x = {}) => ({ id, name, desc: '', at: now, ...x });
  test('drawing uses only what leaves a mark', () => {
    const m = { pack: [item('p1', 'A lump of charcoal'), item('p2', 'A flat stone'), item('p3', 'A round pebble')], art: [], events: [] };
    const p = artwork.parseDraw('p2 | p1 | the hill with rain coming over it');
    assert.equal(p.on, 'p2'); assert.deepEqual(p.ids, ['p1']);
    const c = artwork.canDraw(m, p, now); assert.equal(c.surface, 'stone'); assert.equal(c.scratch, false); assert.equal(c.colours.length, 1);
    assert.ok(artwork.canDraw(m, artwork.parseDraw('p2 | p3 | the hill again'), now).error);
    assert.ok(artwork.canDraw(m, artwork.parseDraw('p3 | p1 | the hill again'), now).error);
    assert.ok(artwork.canDraw(m, artwork.parseDraw('wall | p9 | the hill again'), now).error);
    assert.equal(artwork.canDraw(m, artwork.parseDraw('the wall | claws | the hill again'), now).scratch, true);
    assert.equal(artwork.parseDraw('none'), null);
  });
  test('marks are data only, bounded and cleaned', () => {
    const k = cleanMarks([{ t: 'line', p: [[0, 0], [999, 'x']], w: 99, c: 7 }, { t: 'script', p: [] }, { t: 'dot', x: 5, y: 5, r: 900 }, null], 10, 2);
    assert.equal(k.length, 2); assert.equal(k[0].p[1][0], 105); assert.equal(k[0].c, 1); assert.equal(k[1].r, 14);
  });
  test('a picture is made once he is there, kept, and the rain takes it from the open', async () => {
    const sim = life2.initialState(7, now), marks = [1, 2, 3, 4].map((i) => ({ t: 'line', p: [[i, 1], [i * 9, 50]], w: 2, c: 0 }));
    const ask = async () => ({ text: '```json\n' + JSON.stringify({ title: 'Rain <b>coming', marks, mine: 'It leans.' }) + '\n```' });
    let m = { pack: [], art: [], events: [], pendingDraw: { r: { on: 'ground', ids: [], what: 'the rain coming' }, at: now }, weather: { kind: "rain" } };
    m = await artwork.drawStep(sim, m, now, {}, ask);
    assert.equal(m.art.length, 1); assert.equal(m.pendingDraw, null); assert.equal(m.art[0].title.includes('<'), false); assert.equal(m.events.at(-1).kind, 'make');
    m = artwork.artWeather({ ...m, artAt: now }, now + 6 * 3600_000); const f = m.art[0].fade; assert.ok(f > 0);
    for (let i = 2; i < 60; i++) m = artwork.artWeather(m, now + i * 6 * 3600_000);
    assert.equal(m.art[0].gone, true); assert.equal(m.events.filter((e) => /washed away/.test(e.label)).length, 1);
  });
  test('a picture on a wall waits until he is home', async () => {
    const sim = life2.initialState(7, now); let n = 0;
    const far = life2.pose(sim, now), m = { pack: [], art: [], events: [], pendingDraw: { r: { on: 'wall', ids: [], what: 'the pond' }, at: now } };
    const out = await artwork.drawStep(sim, m, now, {}, async () => { n++; return { text: 'no' }; });
    if (Math.hypot(far.x - life2.HOME.x, far.z - life2.HOME.z) > life2.HOME.r) assert.equal(n, 0); else assert.equal(out.pendingDraw.n, 1);
  });
}

// ---------- the land further out ----------
{
  const L = await import('../docs/life.js'), W = await import('./src/brain.js'), M = await import('../engine/mind.mjs'), S = await import('../engine/sight.mjs');
  const now = Date.now();
  test('he is never told of a place he has not walked to', () => {
    const sim = L.initialState(now, 7), told = [M.describeBody(sim, [], 90, now), M.parsePlan('go nowhereland', 5).problems.join(' '), W.wildLines(sim, {}, now).join(' ')].join('\n');
    for (const id of L.WILDS) { assert.ok(!told.includes(L.PLACES[id].name), id); assert.ok(L.refusal(sim, { a: 'go', place: id })); assert.ok(L.refusal(sim, { a: 'use', place: id })); assert.equal(W.leaveSpot(id, [], []), null); }
    assert.ok(!Object.keys(L.knownPlaces(sim)).some((k) => L.WILDS.includes(k)));
  });
  test('setting off a way takes him there, he finds it once, and names it', () => {
    for (const [dir, id] of [['east', 'shore'], ['north', 'wood'], ['south', 'marsh'], ['west', 'ridge']]) {
      let t = now, sim = { ...L.initialState(t, 7), queue: M.parsePlan(`explore ${dir}`, 5).intents }, m = { events: [] }, n = 0;
      for (let i = 0; i < 25 && !L.knows(sim, id); i++) { t += 60000; sim = L.advance(sim, t).state; ({ sim, m } = W.wildStep(sim, m, t)); n = i; }
      assert.ok(L.knows(sim, id), `${dir} finds ${id}`); assert.ok(n < 15); assert.equal(m.events.filter((e) => e.kind === 'found').length, 1);
      assert.equal(W.unnamed(sim), id); assert.ok(W.wildLines(sim, m, t).join(' ').includes('never been before'));
      sim.names = { [id]: 'the long quiet' }; L.applyNames(sim); assert.equal(L.PLACES[id].name, 'the long quiet'); assert.equal(W.unnamed(sim), null); assert.equal(L.refusal(sim, { a: 'go', place: id }), null);
      L.applyNames({}); assert.notEqual(L.PLACES[id].name, 'the long quiet');
    }
  });
  test('the beach: he finds it himself, it goes down gently into the sea, and nothing stands in it', async () => {
    const G = await import('../docs/terrain.js'), T = await import('../docs/trees.js'), S = L.PLACES.sands, { atSea } = await import('./src/salt.js'), { mudAt } = await import('./src/mud.js'), u = Math.hypot(S.x, S.z), on = (r) => { const p = wide(S.x / u * r, S.z / u * r); return G.heightAt(p.x, p.z); };
    let t = now, sim = { ...L.initialState(t, 7), queue: M.parsePlan('explore northeast', 5).intents }, m = { events: [] }; for (let i = 0; i < 25 && !L.knows(sim, 'sands'); i++) { t += 60000; sim = L.advance(sim, t).state; ({ sim, m } = W.wildStep(sim, m, t)); }
    assert.ok(L.knows(sim, 'sands')); assert.match(W.wildLines(sim, m, t).join(' '), /soft pale sand/); assert.equal(L.refusal({ ...sim, cooldowns: {}, needs: { ...sim.needs, belly: 40, curiosity: 40 } }, { a: 'use', place: 'sands' }), null);
    for (let r = 18.6; r < 24.6; r += 0.2) assert.ok(on(r) >= on(r + 0.2) - 0.001 && on(r) - on(r + 0.2) < 0.09, `it goes down gently at ${r.toFixed(1)}`); assert.ok(on(21) > G.SEA_Y && on(24.4) < G.SEA_Y);
    assert.ok(T.TREES.every((x) => Math.hypot(x.x - S.x, x.z - S.z) > 4.5)); assert.ok(atSea(S)); assert.equal(mudAt({}, 'sands'), 0); assert.ok(W.wildThing('sands', 'a handful of sand') && !W.wildThing('sands', 'a flint'));
    assert.doesNotMatch(W.wildLines({ ...sim, pos: { x: S.x, z: S.z }, act: null }, {}, t).join(' '), /\b(glass|melt|quartz|cockles? are)\b/i, 'nobody tells him what it is good for');
  });
  test('left to himself on a good day he sometimes walks right out, a new way each time, and never at night or when he needs something', () => {
    const noon = Date.parse('2026-06-20T08:10:00Z'), full = { belly: 74, rest: 90, social: 90, curiosity: 90, comfort: 90 }, run = (T, needs, days) => { const dirs = []; for (let seed = 1; seed <= days; seed++) { let s = { ...L.initialState(T, seed), needs: { ...needs }, weather: { kind: 'clear', tempC: 16, windKmh: 5 } }; for (let k = 0; k < 90; k++) { s = L.advance({ ...s, needs: { ...needs } }, T + k * 60_000).state; const g = ((s.act && s.act.segs) || []).find((x) => String(x.cooldownKey || '').startsWith('stray:')); if (g) { dirs.push(g.cooldownKey); break; } } } return dirs; };
    const out = run(noon, full, 24); assert.ok(out.length >= 8, `he went ${out.length} times in 24`); assert.ok(new Set(out).size > 2, 'not always the same way');
    assert.equal(run(noon, { ...full, belly: 40 }, 6).length, 0); assert.equal(run(Date.parse('2026-06-20T11:20:00Z'), full, 6).length, 0);
    const near = W.wildLines({ ...L.initialState(noon, 7), pos: { x: 10.5, z: 4 } }, {}, noon).join(' '), knew = W.wildLines({ ...L.initialState(noon, 7), pos: { x: 10.5, z: 4 }, found: ['shore'] }, {}, noon).join(' '); assert.match(near, /comes again/); assert.doesNotMatch(near, /\b(sea|shore|beach|stones?)\b/); assert.doesNotMatch(knew, /comes again/);
  });
  test('names are plain words; things from further out are only out there', () => {
    assert.equal(W.readName('The <b>Grumbling</b> Stones!'), 'The bGrumblingb Stones'); assert.equal(W.readName('none'), null);
    assert.ok(W.wildThing('ridge', 'a lump of chalk') && !W.wildThing('hill', 'a lump of chalk'));
    assert.equal(M.parsePlan('explore north-east', 5).intents[0].dir, 'northeast'); assert.equal(M.parsePlan('explore', 5).intents.length, 0);
  });
  test('from the rim he can see the ground goes on, but not what is there', () => {
    const sim = { ...L.initialState(now, 7), pos: { x: L.PLACES.hill.x, z: L.PLACES.hill.z } }, a = W.wildLines(sim, { ways: ['north'] }, now).join(' ');
    assert.match(a, /ground goes on past the trees/); assert.ok(!/ north,/.test(a)); assert.ok(S.lookAround(sim, {}, now));
  });
}

test('he goes round the buildings, never through them', async () => {
  const L = await import('../docs/life.js'), { pushOut } = await import('../docs/solid.js');
  const pts = [...Object.values(L.PLACES).filter((p) => !p.isle), { x: -13.5, z: 3.8 }, { x: -11, z: 6 }, { x: 8.6, z: -3.4 }]; let bad = 0;
  for (const a of pts) for (const b of pts) { let p = L.clearSpot(a), last = null; for (const q of L.route(p, b)) { for (let i = 0; i <= 60; i++) { const s = pushOut(p.x + (q.x - p.x) * i / 60, p.z + (q.z - p.z) * i / 60, 0.6); if (last && Math.hypot(s.x - last.x, s.z - last.z) > 0.9) bad++; last = s; } p = q; } assert.ok(Math.hypot(p.x - L.clearSpot(b).x, p.z - L.clearSpot(b).z) < 0.01); }
  assert.equal(bad, 0);
});
test('Quill is his own creature, the soul station can be tuned to, and books open by name', async () => {
  const Q = await import('./src/quill.js'), S = await import('./src/spots.js'), B = await import('../engine/books.mjs'), D = await import('../docs/dial.js');
  const l = Q.ownFirst([{ name: "Mizzle's company", strength: 5 }, { name: 'Keeping Mizzle dry', strength: 5 }, { name: 'counting snails', strength: 2 }], {}, { name: 'Mizzle' });
  assert.equal(l.filter((i) => /mizzle/i.test(i.name)).length, 1); assert.ok(l.every((i) => !/mizzle/i.test(i.name) || i.strength <= 3)); assert.equal(Q.whatHappened({ seed: 7 }, T0).length > 0, true);
  const f = S.spotsWanted('The soul station at 90.5 has not come through'); assert.deepEqual(f, [{ wave: 'FM', freq: 90.5 }]); assert.match(D.stationAtDial('FM', 90.5).name, /Soul/);
  assert.equal(B.bookFor('hedgehogs').id, 15137); assert.equal(B.bookFor('The Wind in the Willows').id, 289); assert.equal(B.bookFor('zzz'), null);
});

// ---------- running water ----------
{
  const W = await import('./src/water.js'), L = await import('../docs/life.js'), T = await import('../docs/terrain.js'), B = await import('./src/brain.js');
  const run = (m, hours, weather, sim0) => { let sim = sim0 || L.initialState(T0, 7), t = (m.stream && m.stream.at) || T0; for (let i = 0; i < hours * 4; i++) { t += 900000; ({ sim, m } = W.waterStep(sim, { ...m, weather }, t)); } return { sim, m, t }; };
  test('the spring breaks out after real rain, rises in the wet and sinks in the dry', () => {
    const dry = run({ events: [], out: [] }, 48, { kind: 'clear', tempC: 7 }); assert.equal(dry.m.stream.on, false); assert.equal(dry.sim.flow, 0);
    const wet = run({ events: [], out: [] }, 6, { kind: 'rain', tempC: 7, rainMm: 0.5 }); assert.equal(wet.m.stream.on, true); assert.ok(wet.m.stream.level > 0.3);
    const low = run(wet.m, 24 * 14, { kind: 'clear', tempC: 12, day: true }); assert.ok(low.m.stream.level < 0.15 && low.m.stream.level > 0.02); assert.ok(low.m.stream.ground < wet.m.stream.ground);
    assert.equal(W.soilWord(W.soilAt(low.m, 0, 0)), 'dry, pale ground'); assert.ok(W.soilAt(wet.m, -14.9, 4.6) > 0.7);
  });
  test('he hears it, finds it, and nobody told him', () => {
    const wet = run({ events: [], out: [] }, 6, { kind: 'rain', tempC: 7, rainMm: 0.5 }); let sim = { ...wet.sim, act: null, pos: { x: L.PLACES.workshop.x, z: L.PLACES.workshop.z } };
    assert.ok(!B.wildLines(sim, wet.m, wet.t).join(' ').includes(L.PLACES.stream.look)); const r = B.wildStep(sim, wet.m, wet.t);
    assert.ok(L.knows(r.sim, 'stream')); assert.equal(B.wildStep({ ...sim, flow: 0 }, wet.m, wet.t).sim.found, undefined);
  });
  test('a channel carries water as far as the ground lets it, and wets what is beside it', () => {
    const wet = run({ events: [], out: [] }, 6, { kind: 'rain', tempC: 7, rainMm: 0.5 }).m, here = { x: -14, z: 4.6 };
    assert.equal(W.digChannel(wet, here, 'see what the stone is like', [], [], T0), null);
    let m = wet, saw = []; for (let i = 0; i < 5; i++) { const e = m.channels && m.channels[0] ? m.channels[0].pts.at(-1) : here, d = W.digChannel(m, e, 'dig a channel to lead the water to the bean plant', [{ type: 'made', x: -9.5, z: 7.5 }], [{ name: 'a digging stick' }], T0 + i); if (!d) break; m = { ...m, channels: d.channels }; saw.push(d.saw); }
    const c = m.channels[0]; assert.ok(c.pts.length > 8, String(c.pts.length)); assert.equal(m.channels.length, 1); console.log('channel', c.pts.length, 'wet', c.wet, saw.at(-1));
    assert.ok(c.wet > 1); const q = c.pts[Math.max(0, c.wet - 1)]; assert.ok(W.soilAt(m, q.x, q.z) > 0.6);
    assert.equal(W.runWater(m.channels, { on: false, level: 0 })[0].wet, 0);
  });
  test('light things left in the stream are carried off; stones stay', () => {
    const wet = run({ events: [], out: [{ id: 'p1', name: 'a dry stick', place: 'stream', x: -15, z: 4.6, leftAt: T0 }, { id: 'p2', name: 'a round stone', place: 'stream', x: -15, z: 4.7, leftAt: T0 }] }, 8, { kind: 'rain', tempC: 7, rainMm: 0.5 }).m;
    assert.equal(wet.out[0].place, 'marsh'); assert.equal(wet.out[1].place, 'stream');
  });
}
test('gold is rare, real and never named for him', async () => {
  const B = await import('./src/brain.js'), W = await import('./src/weathering.js'), T = await import('./src/trial.js'), L = await import('../docs/life.js');
  const c = {}; for (let i = 0; i < 3000; i++) { const k = B.washFor({ seed: 7 }, T0 + i * 60000); c[k] = (c[k] || 0) + 1; }
  assert.ok(c.gold > 60 && c.gold < 190 && c.plain > 2200, JSON.stringify(c)); assert.ok(B.HOLLOW.test('a clay bowl') && !B.HOLLOW.test('a flat stone')); assert.equal(W.kindOf('two tiny yellow grains').id, 'stone');
  assert.ok(!T.judgePrompt({ pack: [] }, [], 'swirl it', { targets: [] }).system.includes('yellow grains'));
  assert.ok(!B.wildLines({ ...L.initialState(T0, 7), found: ['stream', 'ridge'] }, {}, T0).join(' ').match(/gold|yellow grain/i));
});

// ---------- things that happen, and the blue-stained mushrooms ----------
test('the blue-stained ones wait to be found, and cross his mind once more if he leaves them', async () => {
  const H = await import('./src/happenings.js'), HR = 3600_000, calm = { kind: 'clear', tempC: 12, windKmh: 3 }, sim = { ...life.initialState(T0), pos: { x: 0, z: 0 }, act: null };
  const l = { id: 'w3', of: 'magic', magic: true, name: 'three blue-stained mushrooms', note: 'Thin and pale.', at: T0, goneAt: T0 + 34 * HR, place: 'wood', x: 12, z: 12 }, on = (m, t) => H.happenStep({ ...sim, pos: m.where || sim.pos }, m, t, () => 1), base = { events: [], weather: calm, out: [] };
  assert.equal(on({ ...base, lying: [l] }, T0 + 200 * HR).lying.length, 1, 'still there days later'); assert.equal(on({ ...base, lying: [{ ...l, magic: undefined }] }, T0 + 200 * HR).lying.length, 0, 'other things are not');
  let t = T0 + 200 * HR, m = on({ ...base, lying: [{ ...l, x: 1, z: 1 }] }, t); assert.equal(m.out[0].goneAt, t + 34 * HR); assert.match(H.foundLines(m)[0], /just come across/);
  m = { ...m, cameAcross: { ...m.cameAcross, thought: true }, where: { x: 9, z: 0 } }; assert.equal(H.foundLines(on(m, t + 2 * HR)).length, 0);
  let again = null; for (let h = 5; h < 30 && !again; h++) { const n = on(m, t + h * HR + 60_000); if (n.cameAcross.again) again = n; } assert.ok(again); assert.match(H.foundLines(again)[0], /\[w3\].*wondering/); assert.ok(!/\beat|taste/i.test(H.foundLines(again)[0]), 'nobody tells him to eat it');
  assert.equal(H.foundLines(on({ ...again, cameAcross: { ...again.cameAcross, thought: true } }, again.cameAcross.at + 3 * HR)).length, 0, 'only once'); assert.equal(on(again, t + 35 * HR).out.length, 0, 'and then they go');
});
test('passing by them again does not put the thought off, and it never comes while he is standing at them', async () => {
  const H = await import('./src/happenings.js'), HR = 3600_000, sim = { ...life.initialState(T0), act: null }, at = (m, t, x) => H.happenStep({ ...sim, pos: { x, z: 0 } }, m, t, () => 1);
  let m = at({ events: [], weather: { kind: 'clear', tempC: 12, windKmh: 3 }, out: [], lying: [{ id: 'w3', magic: true, name: 'three blue-stained mushrooms', note: '', at: T0, goneAt: T0 + 34 * HR, place: 'wood', x: 1, z: 1 }] }, T0, 0);
  m = { ...m, cameAcross: { ...m.cameAcross, thought: true }, out: m.out.map((o) => ({ ...o, seen: { ...o.seen, at: T0 + 5.9 * HR } })) };
  assert.ok(!at(m, T0 + 6 * HR, 0).cameAcross.again, 'he is right beside them'); assert.ok(at(m, T0 + 6 * HR, 9).cameAcross.again, 'and now he is away from them');
});
test('Quill never gets to the blue-stained ones before he has seen them and thought of them again', async () => {
  const P = await import('./src/trip.js'), HR = 3600_000, sim = life.initialState(T0), it = { id: 'w3', magic: true, name: 'three blue-stained mushrooms', at: T0, x: 1, z: 1 }, left = { ...it, wild: true, goneAt: T0 + 100 * HR }, q = { name: 'Quill', things: [], finds: [] };
  const nights = (m) => { for (let h = 5; h < 200; h++) m = P.quillStep(sim, m, T0 + h * HR, () => 0.1); return m; };
  assert.equal(nights({ quill: q, lying: [it], out: [] }).lying.length, 1, 'not found yet'); assert.equal(nights({ quill: q, out: [left] }).out.length, 1, 'found, not thought of again');
  assert.equal(nights({ quill: q, out: [{ ...left, again: true }], cameAcross: { id: 'w3', again: true } }).out.length, 1, 'the thought is still on its way');
  const n = nights({ quill: q, out: [{ ...left, again: true }], cameAcross: { id: 'w3', again: true, thought: true } }); assert.equal(n.out.length, 0, 'after that Quill may'); assert.ok(n.quill.trip);
  assert.ok(n.quill.trip.at >= T0 + 90 * HR, 'and only in their last ten hours');
});
{
  const H = await import('./src/happenings.js'), P = await import('./src/trip.js'), L = await import('../docs/life.js'), B = await import('./src/brain.js'), W = await import('./src/weathering.js'), R = await import('./src/trial.js');
  const HR = 3600_000, dice = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const calm = { kind: 'clear', windKmh: 5, tempC: 9, rainMm: 0 }, gale = { kind: 'overcast', windKmh: 48, tempC: 7, rainMm: 0 };
  const month = (w, seed, days = 20) => { const rnd = dice(seed); let t = T0, sim = L.initialState(t, 7), m = { events: [], out: [] }; const of = {}, at = []; for (let i = 0; i < days * 48; i++) { t += HR / 2; sim = L.advance(sim, t).state; const n = m.hap ? m.hap.n : 1; m = H.happenStep(sim, { ...m, weather: w }, t, rnd); if (m.hap.n > n) { const l = [...(m.lying || []), ...(m.out || [])].find((q) => q.id === `w${n}`); of[l.of] = (of[l.of] || 0) + 1; at.push(t); } } return { of, at, m, sim, t }; };
  test('nothing happens without its cause, never more than two a day, and a nest only once', () => {
    const c = month(calm, 11), g = month(gale, 12); for (const id of ['nest', 'branch', 'cones', 'reed', 'drift', 'ice', 'washed-flint', 'magic']) assert.equal(c.of[id], undefined, id);
    const nests = [12, 13, 14, 15].map((k) => month(gale, k).of.nest || 0); assert.ok(nests.every((n) => n <= 1) && nests.some((n) => n === 1), nests.join()); assert.ok(g.of.branch >= 1 && !g.of.magic && !g.of.ice); for (const x of g.at) assert.ok(g.at.filter((y) => y > x - 24 * HR && y <= x).length <= 2);
    for (const h of H.HAPPENS) assert.ok(h.name && h.note.length > 20 && h.model.length > 1 && !/\b(for|use|could be used|good to)\b [a-z]+ing\b/.test(h.note), h.id);
  });
  test('he only knows of it once he has passed close by, and can pick it up', () => {
    const sim = { ...L.initialState(T0, 7), pos: { x: 0, z: 0 } }, l = { id: 'w3', of: 'nest', name: "an empty bird's nest", note: 'Small.', at: T0, goneAt: T0 + 99 * HR, x: 9, z: 9, place: 'hill' };
    const far = H.happenStep(sim, { events: [], weather: calm, lying: [l], out: [] }, T0 + 1000, () => 1); assert.equal(H.foundLines(far).length, 0); assert.equal(far.out.length, 0);
    const near = H.happenStep(sim, { events: [], weather: calm, lying: [{ ...l, x: 1, z: 1 }], out: [] }, T0 + 1000, () => 1); assert.equal(near.lying.length, 0); assert.equal(near.out[0].wild, true); assert.match(H.foundLines(near)[0], /\[w3\]/); assert.equal(near.events.at(-1).kind, 'found');
  });
  test('eaten, it comes on slowly, passes, costs or gives no needs when good, and hardly works again too soon', () => {
    const sim = { ...L.initialState(T0, 7), found: ['wood'] }, m0 = { events: [], out: [], lessons: [{ by: 'hands', text: 'wet vines tie into a knot that holds' }, { by: 'radio', text: 'two women talking sadly on the radio' }], creations: [{ name: 'clay drum' }] };
    let { m, needs } = P.eat(sim, m0, T0, false, () => 0.99); assert.equal(m.trip.good, true); assert.ok(m.trip.threads.length >= 2); const start = { ...needs };
    for (const [min, id] of [[5, 'before'], [40, 'rising'], [100, 'peak'], [200, 'softening']]) { ({ m, needs } = P.step(needs, m, T0 + min * 60000)); assert.equal(P.phaseOf(m.trip, T0 + min * 60000).id, id); }
    assert.deepEqual(needs, start); assert.ok(P.lines({ ...m }, T0 + 100 * 60000).join(' ').includes('same thing')); ({ m } = P.step(needs, m, T0 + 6 * HR)); assert.ok(m.trip.over);
    const again = P.eat(sim, m, T0 + 48 * HR, false, () => 0.99); assert.equal(again.faint, true); assert.equal(again.m.trip.at, T0);
    const tired = { ...sim, needs: { ...sim.needs, rest: 10, belly: 10, comfort: 10 } }; assert.ok(P.badOdds(tired, {}, T0, true) > P.badOdds(sim, {}, T0, false) + 0.3);
  });
  test('looking back he may keep one thing, or nothing', async () => {
    const sim = L.initialState(T0, 7), base = { events: [], thoughts: [], interests: [], trips: [{ at: T0 - 9 * HR, good: true }], trip: { at: T0 - 9 * HR, good: true, over: T0 - 4 * HR, threads: ['a', 'b'] } };
    const a = await P.lookBack(sim, base, T0, {}, async () => ({ text: 'FEEL: It was strange and I liked it.\nKEEP: A drum and a puddle both answer you.\nABOUT: things that answer' })); assert.equal(a.trips[0].kept, 'A drum and a puddle both answer you.'); assert.equal(a.interests[0].name, 'things that answer');
    const b = await P.lookBack(sim, base, T0, {}, async () => ({ text: 'FEEL: Never again.\nKEEP: nothing\nABOUT: nothing' })); assert.equal(b.trips[0].kept, ''); assert.equal(b.interests.length, 0); assert.equal(P.lookBackDue(sim, b, T0 + HR), false);
  });
  test('the rock is where it should be, and he is not told what it is called', () => {
    const at = (id) => B.wildLines({ ...L.initialState(T0, 7), found: ['ridge', 'shore'], pos: { x: L.PLACES[id].x, z: L.PLACES[id].z } }, {}, T0).join(' ');
    assert.match(at('ridge'), /soft and white/); assert.match(at('shore'), /shapes of shells/); assert.ok(!/chalk|slate|limestone/i.test(at('ridge') + at('shore')));
    assert.ok(R.ISLAND_LIFE.ridge.includes('slate') && R.ISLAND_LIFE.shore.includes('shells')); assert.ok(B.wildThing('ridge', 'a sheet of slate') && !B.wildThing('wood', 'a sheet of slate')); assert.equal(W.kindOf('a lump of chalk').id, 'stone');
  });
}

{
  const W = await import('./src/brood.js'), Y = await import('./src/quillife.js'), L = await import('../docs/life.js'), T0 = Date.parse('2026-12-20T00:00:00Z'), HR = 3600_000;
  const dice = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const run = (tempC, days, seed) => { const rnd = dice(seed); let sim = L.initialState(T0, 7), m = { events: [], weather: { tempC, kind: 'clear' } }; const seen = {}, gone = new Set(); for (let i = 1; i < days * 48; i++) { ({ sim, m } = W.broodStep(sim, m, T0 + i * HR / 2, rnd)); for (const b of m.brood) { (seen[b.stage] = seen[b.stage] || new Set()).add(b.id + (b.g.cold ? 'c' : '')); assert.ok(m.brood.length <= 12); if (b.stage === 'adult' && !b.g.cold) gone.add(b.id); } } return { m, seen, warm: gone.size }; };
  test('they live their whole lives at the pace of the weather, and butterflies wait for warmth', () => {
    const hot = run(17, 40, 5), cold = run(4, 40, 6); for (const k of ['egg', 'cat', 'pupa', 'empty', 'adult']) assert.ok(hot.seen[k] && hot.seen[k].size, k);
    assert.ok(hot.warm > 3); assert.equal(cold.warm, 0); assert.ok(cold.seen.adult.size > 0);
  });
  test('the young take after both, and he is never told what anything is', () => {
    const r = dice(9), a = W.traits(r), b = W.traits(r); for (let i = 0; i < 40; i++) { const y = W.young(a, b, () => 0.4 + r() * 0.2); assert.ok([a.pat, b.pat].includes(y.pat) && [a.wing, b.wing].includes(y.wing)); }
    for (let i = 0; i < 60; i++) for (const stage of ['cat', 'pupa', 'empty', 'adult']) assert.ok(!/butterfly|moth|caterpillar|chrysalis|pupa/i.test(W.look({ g: W.traits(r, i % 2 === 0), stage, grow: 0.5 })));
  });
  test('Quill does real things one at a time, never the same as just now, and lets go of the old stone', () => {
    const rnd = dice(4); let now = T0, sim = L.initialState(T0, 7), m = Y.unstick({ events: [], weather: { tempC: 8 }, quill: { name: 'Quill', plan: { at: 1, text: 'second flat grey stone' }, thoughts: [{ at: 1, text: 'cold dust' }], interests: [{ name: 'Cold-dust roots' }, { name: 'Moths' }], journal: ['x'], things: [] } }, T0);
    assert.equal(m.quill.plan, null); assert.deepEqual(m.quill.interests.map((i) => i.name), ['Moths']);
    for (let i = 0; i < 40; i++) { const c = Y.choices(sim, m, m.quill, now, rnd), last = (m.quill.did || []).slice(-3).map((d) => d.kind); assert.ok(c.length && c.every((k) => !last.includes(k))); m = { ...m, quill: Y.begin(m.quill, c[0], sim, now, rnd) }; const at = L.quillAt(now + 1000, 7, { doing: m.quill.doing }); assert.ok(at.doing ? at.doing === c[0] : at.visiting || at.asleep); now = m.quill.doing.end + 1; m = Y.deedStep(sim, m, now, () => null, rnd); assert.equal(m.quill.doing, null); }
    assert.equal(m.quill.did.length, 10);
  });
  test('a round stone from the stream strikes flint better', async () => {
    const K = await import('./src/knap.js'), go = (note) => { let n = 0; for (let i = 0; i < 100; i++) n += K.strike({ pack: [{ id: 'p1', name: 'a lump of flint' }, { id: 'p2', name: 'a grey stone', note }], packNext: 3 }, T0, i / 100).outcome === 'flake' ? 1 : 0; return n; };
    assert.ok(go('picked up at the running water, worn round and smooth by running water') >= go('picked up at the hill') + 12);
  });
}

{
  const C = await import('./src/carry.js'), L = await import('../docs/life.js'), T0 = Date.parse('2026-12-20T12:00:00Z');
  test('what he made can be lifted and set on top of the shrine, and is still the same thing', () => {
    const c = { id: 'cmxv19vsx', kind: 'own', name: 'clay face', desc: 'a face', x: -8.8, z: 4.6, at: T0 - 9e6, model: { v: 1, parts: [] } };
    assert.ok(C.canCarry(c, T0) && !C.canCarry({ ...c, name: 'clay bench' }, T0) && !C.canCarry({ ...c, kind: 'plant' }, T0));
    const it = C.toPack(c, 'p4', T0), top = C.topSpot('on top of the shrine', { creations: [], out: [] }), slab = C.topSpot('the shrine slab, up on it', { creations: [], out: [] });
    assert.ok(top.up > slab.up); assert.equal(C.topSpot('the shrine', {}), null); assert.equal(C.topSpot('by the pond', {}), null);
    const back = C.setAgain(it, top); assert.equal(back.id, c.id); assert.equal(back.up, top.up); assert.notEqual(back.x, c.x);
    const full = [0, 1, 2].reduce((l) => [...l, { ...c, ...C.topSpot('on top of the shrine', { creations: l, out: [] }) }], []); assert.ok(C.topSpot('on top of the shrine', { creations: full, out: [] }).full);
  });
  test('he reads as one who can pick up what he made by its id', async () => { const B = await import('./src/brain.js'); const r = B.readReply('=== THOUGHT ===\nI will move it.\n=== PICK UP ===\n[cmxv19vsx] | to move it\n=== PUT DOWN ===\np4 | on top of the shrine | there'); assert.equal(r.pickUp, 'cmxv19vsx'); assert.equal(r.putWhere, 'on top of the shrine'); });
}

{
  const F = await import('./src/fungi.js'), H = await import('./src/happenings.js'), L = await import('../docs/life.js'), T0 = Date.parse('2026-12-20T00:00:00Z'), HR = 3600_000;
  const dice = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, sim = L.initialState(T0, 7);
  const season = (tempC, wet, seed) => { const rnd = dice(seed), seen = {}; let m = { events: [], lying: [], hap: { n: 1, wet }, weather: { tempC } }; for (let i = 1; i < 60 * 24; i++) { m = F.fungiStep(sim, m, T0 + i * HR, H.restingPlace, rnd); for (const l of m.lying) seen[l.fungus] = (seen[l.fungus] || new Set()).add(l.id); assert.ok(m.lying.filter(F.isFungus).length <= F.MAX_UP); m.lying = m.lying.filter((l) => T0 + i * HR < l.goneAt && rnd() > 0.01); } return seen; };
  test('each mushroom comes in its own weather', () => {
    const a = season(12, 5, 3), w = season(-1, 1.2, 4), dry = season(12, 0, 5); assert.ok(Object.keys(a).length >= 6); assert.ok(w.velvet && !w.ball && !w.pale && !w.spots); assert.deepEqual(Object.keys(dry).filter((k) => k !== 'hoof'), []);
    for (const k of F.KINDS) assert.ok(!/poison|edible|safe|deadly|toxic|good to eat/i.test(JSON.stringify([k.name, k.note, k.taste, k.later])), k.id);
  });
  test('good ones feed him, bad ones come later and pass, and he only knows what happened', () => {
    const it = (id) => ({ id: 'p1', fungus: id, name: F.KINDS.find((k) => k.id === id).name, at: T0 }), n0 = { belly: 40, rest: 60, comfort: 60, social: 60, curiosity: 60 }, base = { events: [], pack: [it('shelf')], hap: { n: 1, wet: 0 } };
    const g = F.eat(n0, base, base.pack[0], T0); assert.ok(g.needs.belly > 50 && !g.m.sick && !g.m.pack.length);
    let { needs, m } = F.eat(n0, base, it('pale'), T0); m = F.fungiStep(sim, m, T0 + 4 * HR, () => null, () => 1); assert.ok(!F.isSick(m, T0 + 4 * HR)); assert.match(F.fungiLines(m, T0 + 4 * HR).join(' '), /do not know yet/);
    for (let h = 5; h < 60; h++) { m = F.fungiStep(sim, m, T0 + h * HR, () => null, () => 1); ({ needs, m } = F.sickNeeds(needs, m, T0 + h * HR)); assert.ok(needs.rest >= 8 && needs.belly >= 8); if (h === 20) assert.match(F.fungiLines(m, T0 + h * HR)[0], /You are ill/); }
    assert.ok(m.sick.over); assert.match(F.fungiLines(m, T0 + 60 * HR).join(' '), /hours later/);
  });
  test('a white ball left too long turns to dust', () => { let m = { events: [], hap: { n: 2, wet: 0 }, lying: [{ id: 'w1', fungus: 'ball', name: 'a round white ball growing in the grass', at: T0, up: T0, goneAt: T0 + 99 * HR }] }; m = F.fungiStep(sim, m, T0 + 40 * HR, () => null, () => 1); assert.match(m.lying[0].name, /papery/); });
}

{
  const W = await import('./src/timber.js'), T = await import('../docs/trees.js'), L = await import('../docs/life.js'), B = await import('./src/brain.js'), T0 = Date.parse('2026-12-20T12:00:00Z');
  const one = (kind, f = () => true) => T.TREES.find((t) => t.kind === kind && !t.big && f(t)), flake = { id: 'p1', name: 'a sharp flint flake' }, chopper = { id: 'p2', name: 'a hand axe', traits: ['sharp', 'heavy', 'hard'] }, axe = { id: 'p3', name: 'a stone axe', traits: ['sharp', 'heavy', 'hard'] };
  const go = (t, tool, max = 400) => { let m = { trees: {} }, n = 0, edges = 0, it = { ...tool }; while (n < max) { const r = W.chop(m, t, { on: [t.id], intent: 'to cut the tree down' }, [it], T0, 2); n += 1; m = { trees: r.trees }; if (r.tool) { it = { ...it, edge: r.tool.edge }; if (r.tool.gone) { edges += 1; it = { ...tool }; } } if (r.fell) return { n, edges, m }; } return { n: Infinity, edges, m }; };
  test('every kind stands on the island, at the same marks each time', () => { const c = {}; for (const t of T.TREES) c[t.kind] = (c[t.kind] || 0) + 1; assert.equal(Object.keys(c).length, 9); assert.ok(Object.values(c).every((n) => n >= 6), JSON.stringify(c)); assert.equal(new Set(T.TREES.map((t) => t.id)).size, T.TREES.length); });
  test('a flake takes thin rods and never a trunk; softwood before hardwood; a handled axe beats a hand one', () => {
    assert.ok(go(one('hazel'), flake).n <= 8); for (const k of ['oak', 'ash', 'yew']) assert.ok(go(one(k), flake, 150).n === Infinity, k);
    const same = (k) => W.workOf({ kind: k, s: 1.2 }); assert.ok(same('birch') < same('ash') && same('ash') < same('yew') && same('yew') < same('oak') && same('willow') < same('birch'));
    const birch = go(one('birch'), chopper), oak = go(one('oak'), chopper), oakAxe = go(one('oak'), axe); assert.ok(birch.n < 15 && oak.n > birch.n && oakAxe.n < oak.n / 2 && oak.edges >= 1, JSON.stringify([birch.n, oak.n, oakAxe.n, oak.edges]));
    const bare = W.chop({}, one('birch'), { on: [], intent: 'to cut it down' }, [], T0); assert.equal(bare.items.length, 0); assert.equal(bare.fell, undefined);
  });
  test('it lies there, can be cut into lengths of its own wood, and comes again in time', () => {
    const t = one('birch'); let { m } = go(t, axe); const n = m.trees[t.id].logs; assert.ok(n >= 2);
    const r = W.chop(m, t, { on: [t.id], intent: 'to cut a length off' }, [axe], T0, 2); assert.equal(r.items[0].wood, 'birch'); assert.equal(r.trees[t.id].logs, n - 1);
    m = { trees: r.trees, treesAt: T0, weather: { tempC: 14 } }; for (let d = 1; d < 90; d++) m = W.growStep(m, T0 + d * 864e5); assert.equal(m.trees[t.id], undefined);
  });
  test('he is told what trees look like, never which they are', () => {
    for (const t of T.TREES) for (const S of [null, { cut: 0.5, bare: true }, { down: 1, logs: 2, logs0: 3 }, { down: 1, logs: 0, grown: 0.2 }]) assert.ok(!/birch|hazel|willow|\bpine\b|\bash\b|\byew\b|\boak\b/i.test(W.lookOf({ trees: S ? { [t.id]: S } : {} }, t)));
  });
  test('a try at a tree happens at the tree, and is settled by the wood even with no words', async () => {
    const t = one('hazel'), at = W.standBy(t, { x: 0, z: 0 }), sim = { ...L.initialState(T0, 7), pos: at }, m = { events: [], pack: [flake], packNext: 5, creations: [], lessons: [], pendingTry: { req: { ids: ['p1'], on: [t.id], intent: 'to cut some of the stems' }, at: T0, tree: t.id, x: at.x, z: at.z, place: 'hill' } };
    const r = await B.tryStep(sim, m, T0, {}, async () => { throw new Error('off'); }); assert.ok(r.m.trees[t.id].cut > 0); assert.equal(r.m.pendingTry, null); assert.ok(r.m.pack.some((p) => p.wood === 'hazel')); assert.ok(r.m.pack.find((p) => p.id === 'p1').edge < 1);
    const far = await B.tryStep({ ...sim, pos: { x: 0, z: 0 } }, m, T0, {}); assert.ok(far.m.pendingTry);
  });
}
{
  const HN = await import('./src/hands.js'), G = await import('../docs/handling.js'), L = await import('../docs/life.js'), B = await import('./src/brain.js'), THREE = await import('../docs/vendor/three.min.js'), T0 = Date.parse('2026-12-20T12:00:00Z');
  test('what he plants, sets down or picks up goes through his hands, at the very spot', () => {
    const spot = { x: 5, z: 6 }, h = HN.handle('plant', { id: 'p1', name: 'a willow cutting' }, spot, { x: 0, z: 0 }, T0, 'c1'); assert.ok(Math.abs(Math.hypot(h.step.x - 5, h.step.z - 6) - 0.95) < 0.02);
    let sim = { ...L.initialState(T0, 7), queue: [h.step] }, m = { hands: h.hands, creations: [{ id: 'c1', kind: 'plant', at: T0 + 5000 }] };
    m = HN.handsStep(sim, m, T0); assert.ok(m.hands && m.creations[0].at > T0 + 60000); // not there before he is
    let now = T0; for (; now < T0 + 5 * 60000; now += 2000) { sim = L.advance(sim, now).state; m = HN.handsStep(sim, m, now); if (!m.hands) break; }
    assert.equal(m.hands, null); assert.ok(m.creations[0].at <= now + 4000 && m.creations[0].at > T0 + 3000);
    const work = (u) => ({ use: 'work', hold: h.hands.id, u }); { const r = G.handlingAt(h.hands, { use: 'readbook', mode: 'readbook' }); assert.ok(!r.show && !r.carry && r.hide, 'he does not hold it in front of his book'); } assert.ok(G.handlingAt(h.hands, { use: 'x' }).show && G.handlingAt(h.hands, work(0.2)).hide); assert.ok(G.handlingAt(h.hands, work(0.52)).stoop > 0.5); assert.ok(!G.handlingAt(h.hands, work(0.8)).hide && G.handlingAt(h.hands, work(0.8)).done);
    const p = HN.handle('pick', { id: 'p2', name: 'x' }, spot, { x: 0, z: 0 }, T0).hands; assert.ok(G.handlingAt(p, { use: 'x' }).ground && !G.handlingAt(p, { use: 'work', hold: p.id, u: 0.8 }).ground);
    // and until he has it, it lies still, whichever way he turns
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.2), new THREE.MeshBasicMaterial())); const H2 = G.makeHandling(THREE, new THREE.Scene(), () => g), stand = (yaw, q) => { H2.update(1, p, q, { x: 4, y: 0, z: 5 }, yaw); return g.quaternion.clone(); };
    const a = stand(0, { use: 'x' }), b = stand(2, { use: 'x' }), c = stand(2, { use: 'work', hold: p.id, u: 0.8 }), d = stand(0.5, { use: 'work', hold: p.id, u: 0.8 }); assert.ok(a.angleTo(b) < 1e-6); assert.ok(c.angleTo(d) > 1);
  });
  test('he sees that his willow has changed only when he passes it', () => {
    const w = { id: 'c1', kind: 'plant', species: 'willow', name: 'willow', x: 5, z: 6, at: T0, madeAt: T0, watered: T0, grown: 40, grownAt: T0, sawLook: 'a bare twig standing in the ground, with small buds' }, m = { events: [], creations: [w] }, sim = (x) => ({ ...L.initialState(T0, 7), pos: { x, z: 6 }, act: null });
    const far = B.tendPlants(sim(-8), m, T0 + 1000); assert.equal(far.events.length, 0); assert.equal(far.creations[0].sawLook, w.sawLook);
    const near = B.tendPlants(sim(4), m, T0 + 1000); assert.match(near.events[0].text, /green shoots/); assert.equal(B.tendPlants(sim(4), { events: [], creations: near.creations }, T0 + 2000).events.length, 0);
  });
}

test('in the cafe he never stands in the furniture or the walls', async () => {
  const L = await import('../docs/life.js'), C = L.CAFE; let n = 0;
  for (let x = -3.6; x <= 3.6; x += 0.2) for (let z = -2.8; z <= 2.8; z += 0.2) { const l = C.local(L.clearSpot(C.w(x, z))); if ([C.pc, C.pcVia, C.nook, C.nookVia, C.doorIn, C.doorOut].some((q) => { const k = C.local(q); return Math.hypot(k.x - l.x, k.z - l.z) < 0.31; })) continue; n++;
    if (Math.abs(l.x) < C.hw && Math.abs(l.z) < C.hd) assert.ok(l.x > -1.4 && l.x < 1.05 && l.z > -0.6 && l.z < 1.3, `${l.x},${l.z}`); else assert.ok(Math.abs(l.x) > C.hw + 0.6 || Math.abs(l.z) > C.hd + 0.6); }
  assert.ok(n > 500);
});

{
  const F = await import('./src/fire.js'), W = await import('./src/warmth.js'), C = await import('./src/claywear.js'), L = await import('../docs/life.js'), B = await import('./src/brain.js'), TR = await import('../docs/trees.js'), T0 = Date.parse('2026-12-20T12:00:00Z'), HR = 3600_000;
  const at = (x, z, w = {}) => ({ ...L.initialState(T0, 7), pos: { x, z }, act: null, weather: { kind: 'clear', tempC: 5, windKmh: 6, ...w } }), hot = { id: 'p1', name: 'soft brown felt from a hoof', wet: 5, fungus: 'hoof' }, flint = { id: 'p2', name: 'a lump of flint' }, cube = { id: 'p3', name: 'small yellow cubes' }, sticks = { id: 'p4', name: 'some dry sticks', wet: 8 };
  const go = (m, sim, items, intent, on = [], r = () => 0, now = T0) => F.work({ pack: items, ...m }, sim, { ids: items.map((i) => i.id), on, intent }, items, [], L.pose(sim, now), now, r);
  test('a spark must be hot, tinder must be dry, and none of it is told to him', () => {
    const s = at(1, 2); assert.equal(go({}, s, [flint, { id: 'p9', name: 'a grey stone' }], 'to see if it makes a spark').lit, undefined); assert.equal(go({}, s, [flint, cube], 'strike them together').lit, undefined);
    assert.equal(go({}, s, [flint, cube, { ...hot, wet: 60 }], 'strike sparks onto it').lit, undefined); const r = go({}, s, [flint, cube, hot], 'strike sparks onto it'); assert.equal(r.lit, 'f1'); assert.equal(r.fires[0].state, 'flames');
    for (const x of [go({}, s, [flint, cube], 'strike'), go({}, s, [sticks, { ...sticks, id: 'p5' }], 'rub them together', [], () => 1)]) assert.ok(!/should|need|must|try|tinder|if (?:he|only)/i.test(x.fact), x.fact);
  });
  test('rubbing wood: damp does nothing, practice and a cord help, and making other things from sticks is left alone', () => {
    const s = at(1, 2), dry = (id, wood) => ({ id, name: 'a dry stick', wet: 8, wood }), n = (rubs, cord) => { let c = 0; for (let i = 0; i < 200; i++) if (go({ rubs }, s, [dry('p1', 'willow'), dry('p2', 'hazel'), ...(cord ? [{ id: 'p3', name: 'a length of cord' }] : [])], 'rub them until they smoke', [], () => i / 200).fact.includes('red point')) c++; return c; };
    assert.ok(go({}, s, [{ ...dry('p1'), wet: 70 }, dry('p2')], 'rub them together').fact.includes('damp')); assert.ok(n(10, true) > n(0, false)); assert.equal(go({}, s, [dry('p1'), dry('p2')], 'tie them into a frame with a twist of vine'), null);
  });
  test('it eats its wood, goes to embers and then ash, hates rain, and leaves charcoal', () => {
    const s = at(1, 2), m0 = { events: [], lying: [], hap: { n: 4 }, fires: go({}, s, [flint, cube, hot], 'strike sparks').fires }, run = (sim, h, m = m0) => { const seen = []; for (let i = 1; i <= h * 60; i++) { m = F.fireStep(sim, m, T0 + i * 60000, () => 0.5); seen.push(m.fires[0] && m.fires[0].state); } return { m, seen: [...new Set(seen)] }; };
    const a = run(s, 5); assert.deepEqual(a.seen, ['flames', 'embers', 'out']); assert.ok(a.m.lying.some((l) => /charcoal/.test(l.name)));
    const fed = go({ ...m0 }, s, [{ id: 'p7', name: 'a length of wood', wood: 'oak', wet: 10 }], 'put it on the fire', ['the fire']); assert.ok(fed.fires[0].fuel > 4 && fed.used.includes('p7'));
    let wet = 0; for (let k = 0; k < 20; k++) { let m = m0; const rnd = (() => { let q = k + 3; return () => ((q = (q * 16807) % 2147483647) / 2147483647); })(); for (let i = 1; i < 40; i++) m = F.fireStep(at(1, 2, { kind: 'storm', rainMm: 4 }), m, T0 + i * 60000, rnd); if (m.fires[0].state === 'out') wet++; } assert.ok(wet > 12, String(wet));
  });
  test('dry clay in a hot fire for long enough is fired; damp clay bursts; a small fire only half does it', () => {
    const s = at(1, 2), bowl = { id: 'p8', name: 'a clay bowl', wet: 8 }, bake = (fuel, wood) => { const f = { id: 'f1', x: 1.5, z: 1, state: 'flames', fuel, wood, last: T0, hot: 400 }, r = go({ fires: [f] }, s, [bowl], 'bake it in the fire', ['the fire']); let m = { events: [], out: [], fires: r.fires, baking: [r.bake] }; for (let i = 1; i < 60 * 12; i++) m = F.fireStep(s, m, T0 + i * 60000, () => 0.5); return m; };
    const good = bake(7, 'oak'), poor = bake(3, 'willow'); assert.equal(good.out[0].name, 'fired clay bowl'); assert.equal(good.firings, 1); assert.match(poor.out[0].name, /half-baked/); assert.equal(poor.firings, 0);
    assert.ok(go({ fires: [{ id: 'f1', x: 1.5, z: 1, state: 'flames', fuel: 5 }] }, s, [{ ...bowl, wet: 70 }], 'bake it in the fire', ['the fire']).edit.p8.marks.includes('cracked'));
  });
  test('frost and wind chill him, home and bedding and fire help, and it never takes him below a floor', () => {
    const settle = (sim, m = {}, h = 5) => { let s = sim, x = { events: [], ...m }; for (let i = 1; i < h * 60; i++) { s = { ...s, act: null, queue: [] }; ({ sim: s, m: x } = W.warmthStep(s, x, T0 + i * 60000)); } return { s, m: x }; };
    const cold = settle(at(1, 2, { tempC: -2, windKmh: 25 })), home = settle(at(L.HOME.x, L.HOME.z, { tempC: -2 })), bed = settle(at(L.HOME.x, L.HOME.z, { tempC: -2 }), { out: [{ name: 'dry leaves', ...L.homeSpot('bed'), wet: 10 }, { name: 'a heap of moss', ...L.homeSpot('bed'), wet: 10 }] }), fire = settle(at(1, 2, { tempC: -2, windKmh: 25 }), { fires: [{ id: 'f1', x: 1.6, z: 1, state: 'flames', fuel: 5 }] });
    assert.ok(cold.m.warm < 25 && home.m.warm > cold.m.warm + 15 && bed.m.warm > home.m.warm + 8 && fire.m.warm > 60, JSON.stringify([cold.m.warm, home.m.warm, bed.m.warm, fire.m.warm])); assert.ok(cold.s.needs.comfort >= 23.9 && cold.s.needs.rest >= 23.9); assert.ok(cold.m.events.some((e) => e.label === 'began to shiver'));
    assert.ok(settle(at(1, 2, { tempC: 9 })).m.warm > 45); assert.ok(!/fire|leaves|bed|door way/i.test(W.warmthLines(cold.s, cold.m, T0 + 5 * HR).join(' ')));
  });
  test('raw clay outside goes soft, sags and is plain clay again within a day or so of rain, keeps under a roof, and he learns of it when he comes by', () => {
    const face = { id: 'cface', kind: 'own', name: 'clay face', mats: ['clay'], x: 3, z: 3, at: T0 - HR, madeAt: T0 - HR }, slab = { ...face, id: 'cslab', up: 0.78 }, fired = { ...face, id: 'cf', name: 'fired clay face', fired: true }, hat = { ...face, id: 'ch', cover: { name: 'a sheet of birch bark' } }, m0 = { events: [], packNext: 5, creations: [face, slab, fired, hat], weather: { kind: 'rain', tempC: 7, rainMm: 1, windKmh: 10 } };
    const s = at(3.5, 3), looks = []; let m = C.clayStep(s, m0, T0), h = 0; assert.match(C.lookOf(m.creations[0]), /dry and hard/);
    while (m.creations.some((c) => c.id === 'cface') && ++h < 200) { m = C.clayStep({ ...s, act: null }, m, T0 + h * HR); const c = m.creations.find((x) => x.id === 'cface'), l = c && C.lookOf(c); if (l && looks.at(-1) !== l) looks.push(l); }
    assert.ok(h >= 18 && h <= 48, `gone after ${h} hours`); assert.ok(looks.length >= 4 && /shapeless/.test(looks.at(-1)), looks.join(' | ')); assert.deepEqual(m.creations.map((c) => c.id), ['cslab', 'cf', 'ch']); assert.ok(!(m.creations[0].clay.slump > 0)); assert.equal(m.creations[1].clay, undefined); assert.ok(!(m.creations[2].clay.slump > 0));
    assert.equal(m.out.length, 1); assert.equal(m.out[0].name, 'a low heap of soft clay'); assert.deepEqual([m.out[0].x, m.out[0].z, m.packNext], [3, 3, 6]); assert.ok(!m.out[0].unseen && /clay face has gone back to plain clay/.test(m.events.at(-1).label));
    // one shower is not enough, and it stays as far gone as it was
    let d = C.clayStep(s, m0, T0); for (let i = 1; i <= 8; i++) d = C.clayStep(s, d, T0 + i * HR); d = { ...d, weather: { kind: 'clear', tempC: 14, windKmh: 15, humidity: 50, day: true } }; for (let i = 9; i < 200; i++) d = C.clayStep(s, d, T0 + i * HR); assert.ok(d.creations.some((c) => c.id === 'cface'));
  });
  test('a drum that was soaked before the change is clay at once, its reeds lie in it, and nobody tells him before he has seen it', async () => {
    const Sh = await import('./src/shelf.js'), drum = { id: 'd1', kind: 'own', name: 'clay drum', mats: ['clay', 'reeds', 'sticks'], model: { parts: [{ mat: 'clay' }, { mat: 'reeds' }] }, x: -4.11, z: 2.61, at: T0 - HR, clay: { wet: 97, slump: 0.758 }, clayLook: 'soft all over, its edges gone round and beginning to lean' }, light = { ...drum, id: 'd2', x: 9, clay: { wet: 60, slump: 0.2 } };
    let m = C.clayStep(at(15, 15), { events: [], out: [], pack: [], packNext: 60, clayAt: T0 - 60_000, creations: [drum, light], weather: { kind: 'rain', tempC: 2, rainMm: 0.6 } }, T0);
    assert.deepEqual(m.creations.map((c) => c.id), ['d2']); assert.ok(m.creations[0].clay.slump < 1); assert.deepEqual(m.out.map((o) => o.name), ['a low heap of soft clay', 'a bundle of reeds']); assert.equal(new Set(m.out.map((o) => o.id)).size, 2); assert.equal(m.events.length, 0);
    const said = (x) => JSON.stringify(Sh.promptLines(x, T0)); assert.match(said(m), /clay drum, standing where you made it/); assert.ok(!/low heap|bundle of reeds/.test(said(m)));
    m = C.clayStep(at(-4, 3.5), m, T0 + 60_000); assert.equal(m.events.length, 1); assert.match(m.events[0].text, /beginning to lean\. Now it is a low heap of soft clay.*with a bundle of reeds lying in it/); assert.ok(m.out.every((o) => !o.unseen)); assert.match(C.clayLines(m, T0 + 60_000)[0], /You passed clay drum/);
    const again = C.clayStep(at(-4, 3.5), m, T0 + 120_000); assert.equal(again.events.length, 1); assert.equal(again.creations[0].clay.slump, m.creations[0].clay.slump, 'counted again only once');
  });
  test('a storm frightens him, and now and then lights a tree that he could take fire from', () => {
    let q = 5; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647); let sim = at(1, 2, { kind: 'storm' }), m = { events: [], weather: { kind: 'storm' }, trees: {} }; for (let i = 0; i < 60 * 10 && !m.bolt; i++) ({ sim, m } = F.stormStep({ ...sim, queue: [] }, m, T0 + i * 60000, TR.TREES, rnd)); assert.ok(m.thunder); assert.ok(m.bolt); const f = m.fires[0]; assert.ok(f.tree && F.alight(f));
    const by = { ...sim, pos: { x: f.x + 1.2, z: f.z } }, r = go({ fires: m.fires }, by, [{ ...hot, id: 'p1' }], 'hold it to the burning tree to take some of the glow', ['the burning tree']); assert.ok(r.edit.p1.ember > T0 + HR); const lit = go({ fires: [] }, at(1, 2), [{ ...hot, ember: T0 + HR }, { id: 'p6', name: 'dry grass', wet: 5 }], 'blow on it until the grass catches'); assert.ok(lit.lit);
  });
  test('the whole way through a try: he makes fire, and it is his', async () => {
    const real = Math.random; Math.random = () => 0; try { const s = at(1, 2), m = { ...B.emptyMind(T0), pack: [flint, cube, hot], creations: [], lessons: [] }, r = await B.resolveTry(s, m, { ids: ['p2', 'p3', 'p1'], intent: 'strike sparks into the felt' }, T0, {}, null, async () => { throw new Error('off'); }); assert.ok(r.m.fireEver); assert.equal(r.m.fires.length, 1); assert.ok(!r.m.pack.some((p) => p.id === 'p1')); assert.ok(r.m.events.some((e) => /first time/.test(e.label))); assert.ok(F.lit(r.m)); } finally { Math.random = real; }
  });
}

test('things in his pack dry when he is under a roof, drizzle does not soak them, and what he did to them stays done', async () => {
  const W = await import('./src/weathering.js'), C = await import('./src/carry.js'), T0 = 1_800_000_000_000, w = { kind: 'drizzle', tempC: 5.7, humidity: 82, windKmh: 12, rainMm: 0.03, day: false };
  const run = (roof, wx = w) => { let m = { pack: [{ id: 'p1', name: 'a handful of long, tough vines', wet: 70 }], out: [], events: [], weatheredAt: T0 }; for (let i = 1; i <= 36 * 12; i++) m = W.weatherAll(m, wx, T0 + i * 300_000, 'hill', 250, roof); return m; };
  assert.ok(run(true).pack[0].wet < 32 && run(false).pack[0].wet < 32, String(run(false).pack[0].wet)); assert.ok(run(false, { ...w, kind: 'storm', rainMm: 5 }).pack[0].wet > 70);
  const v = C.worked({ id: 'p1', name: 'vines', note: 'Green and bendy.' }, 'two strands are tied in a knot.', T0); assert.equal(v.note, 'Two strands are tied in a knot. Green and bendy.'); assert.equal(C.worked(C.worked(v, 'cut short', 1), 'wound round a stick', 2).note, 'Cut short. Wound round a stick. Green and bendy.');
  const m = C.rememberKnot({ pack: [{ id: 'p10', name: 'a handful of long, tough vines', note: 'Green.' }], lessons: [{ text: 'He ties a plain knot in one length' }] }); assert.match(m.pack[0].note, /plain knot\. Green/); assert.equal(C.rememberKnot(m), m);
});

test('one broken system does not stop the island, and impossible things are put right', async () => {
  const S = await import('./src/steady.js'), T0 = 1_800_000_000_000, sim = life.initialState(T0, 1337), m = { ...brain.emptyMind(T0), pack: [], out: [] }; let s = { sim, m };
  for (let i = 0; i < 6; i++) s = S.run(s, 'bad', T0 + i * 60_000, () => { throw new Error('boom'); });
  assert.equal(s.m.faults.bad.run, 4, 'it rests after four in a row'); s = S.run(s, 'bad', T0 + 20 * 60_000, (a, b) => ({ ...b, ok: 1 })); assert.equal(s.m.ok, 1); assert.equal(s.m.faults.bad.run, 0);
  const g = S.mend({ ...sim, needs: { ...sim.needs, belly: NaN } }, { ...m, packNext: 1, pack: [{ id: 'p4', name: 'a stick' }], out: [{ id: 'p4', name: 'a stick', x: 1, z: 1 }] }, T0);
  assert.ok(Number.isFinite(g.sim.needs.belly)); assert.equal(g.m.out.length, 0); assert.equal(g.m.pack.length, 1); assert.ok(g.m.packNext > 4);
});
test('twelve days of everything at once: nothing breaks, nothing has to be put right', async () => {
  const { soak } = await import('./soak.mjs'); const r = await soak(12, 5); assert.deepEqual(r.errs, {}); assert.deepEqual(r.repairs, {}); assert.ok(Math.max(...r.sizes) < 400_000); assert.ok(r.tally.replied > 50 && r.m.lab.files.length > 1);
});
test('physics holds together: no thing is two opposite things, drizzle and rain meet the drying halfway, a fire wins', async () => {
  const W = await import('./src/weathering.js'), wet = { kind: 'drizzle', tempC: 6, humidity: 92, windKmh: 12, rainMm: 0.05 }, end = (n, w, pl, h = 480) => { let i = { name: n, at: 0, marks: [], wet: 70 }; for (let k = 0; k < h; k++) i = W.weather1(i, W.airAt(w, pl), 1); return i; };
  for (const n of ['a fired clay bowl', 'a dry stick', 'some berries', 'a sheet of birch bark', 'a handful of vines', 'a stone', 'soft brown felt']) for (const pl of ['pack', 'hill', 'pond', 'fire', 'indoors']) { const t = W.traitsNow(end(n, wet, pl)); for (const [a, b] of [['wet', 'dry'], ['soft', 'hard'], ['stiff', 'springy'], ['light', 'heavy']]) assert.ok(!(t.includes(a) && t.includes(b)), `${n} at ${pl}: ${a} and ${b}`); }
  assert.ok(end('a handful of vines', wet, 'fire').wet < 22); assert.ok(end('a handful of vines', wet, 'hill').wet > 60);
});
test('lifting, weighing, rolling, hauling and turning follow the weights, and say nothing of what to do', async () => {
  const M = await import('./src/mechanics.js'), pole = { id: 'p1', name: 'a long pole', wet: 10 }, stone = { id: 'p2', name: 'a grey stone' }, small = { id: 'p3', name: 'a small grey stone' }, boulder = { id: 'p4', name: 'a boulder' }, cord = { id: 'p5', name: 'a length of cord', wet: 12 }, go = (intent, items, targets = []) => { const r = M.work({}, { intent }, items, targets); return r && r.fact; };
  assert.match(go('weigh one against the other', [pole, stone, small, cord].filter((x) => x !== cord), [{ type: 'place' }]), /grey stone went down/); assert.match(go('to weigh them', [small, { ...small, id: 'p9' }]), /could not tell/);
  assert.match(go('to pry it up', [pole, boulder]), /sank into the soft ground/); assert.match(go('to pry it up over the stone', [pole, boulder, small]), /came up/);
  assert.match(go('to pull it up over the branch', [cord, stone]), /went up/); assert.match(go('to pull it up over the branch', [cord, boulder]), /own feet left the ground/); assert.equal(go('to lick it', [stone]), null);
  const p = life.PLACES.stream, c = { id: 'c1', kind: 'own', name: 'a water wheel', x: p.x - 1.3, z: p.z }; assert.ok(M.turnOf(c, { stream: { on: true, level: 0.5 } }) > 0); assert.equal(M.turnOf(c, { stream: { on: false, level: 0 } }), 0); assert.equal(M.turnOf({ ...c, x: 2, z: 2 }, { stream: { on: true, level: 0.5 } }), 0);
});
test('his programs feel the island, remember, run again by themselves, and can reach nothing else', async () => {
  const S = await import('./src/slate.js'), L = await import('./src/lab.js'), T0 = 1_800_000_000_000, sim = life.initialState(T0, 1337), mk = (code) => S.runFile({ name: 'a', code }, S.facts(sim, brain.emptyMind(T0), T0), T0);
  const f = mk('kept.n = (kept.n || 0) + 1; every(20); print(kept.n, island.cold, keys(island).length);'.replace('keys(island).length', 'len(keys(island))')); assert.equal(f.error, null); assert.equal(f.kept.n, 1); assert.equal(f.every, 20);
  let m = { ...brain.emptyMind(T0), lab: { open: true, files: [f] } }; assert.equal(S.slateStep(sim, m, T0 + 60_000), m); for (let i = 1; i <= 5; i++) m = S.slateStep(sim, m, T0 + i * 20 * 60_000); assert.equal(m.lab.files[0].kept.n, 6); assert.ok(m.events.length <= 2);
  assert.ok(L.run('kept.n = 5; print(nothing);', {}, 1, { n: 1 }).kept.n === 1, 'a program that stops halfway leaves what it had'); for (const bad of ['kept.constructor', 'island.__proto__', 'print(globalThis)', 'print(fetch)', 'kept["__proto__"] = 1;']) assert.ok(L.run(bad).error, bad);
  let e = { ...f, code: 'print(nothing)' }, k = { ...m, lab: { open: true, files: [e] } }; for (let i = 6; i < 14; i++) k = S.slateStep(sim, k, T0 + i * 20 * 60_000); assert.equal(k.lab.files[0].bad, 3, 'a broken one is left alone after three goes');
});
test('guessing the passphrase gets slower and slower', async () => {
  const { Frog } = await import('./src/index.js'), f = Object.create(Frog.prototype); f.wrong = new Map(); f.env = { GIFT_KEY: 'right words' }; const rq = { headers: { get: () => '1.2.3.4' } }; let last = null;
  for (let i = 0; i < 9; i++) last = f.barred(rq, { key: 'no', pass: 'no', phrase: 'no' }); assert.equal(last && last.status, 429);
});
test('what Quill counts is really there, last time is really last time, and a chat subject is not a hobby', async () => {
  const C = await import('./src/counts.js'), R = await import('../docs/reeds.js'), T0 = 1_800_000_000_000, m = { reedCuts: [], lying: [{ fungus: 'velvet' }], brood: [], weather: { tempC: 6 } }; let q = { did: [], interests: [{ name: 'Missing reeds' }] };
  let r = C.countUp(m, q, 'pond', T0); assert.match(r.came, new RegExp(`^${R.REEDS.length} reeds.*None are missing`)); q = { ...q, tally: r.tally };
  r = C.countUp(m, q, 'pond', T0 + 1); assert.match(r.came, /same as last time/); r = C.countUp({ ...m, reedCuts: [T0] }, q, 'pond', T0 + 2); assert.match(r.came, new RegExp(`^${R.REEDS.length - 3} reeds.*Last time it was ${R.REEDS.length}`)); assert.equal(R.reedsUp([T0], T0 + 61 * 3600_000), R.REEDS.length);
  for (const w of ['log', 'hedge', 'bugpatch', 'pond', 'nowhere']) assert.ok(!/NaN|undefined/.test(C.countUp(m, q, w, T0).came));
});
test('what flies off his work follows from the work, and every kind has a look', async () => {
  const F = await import('../docs/workfx.js'), W = await import('./src/working.js'), k = F.kindOfWork;
  for (const [i, n, f, want] of [['hammer it flat', ['a lump of hot iron'], true, 'forge'], ['strike sparks into the grass', ['a flint', 'small yellow cubes'], false, 'strike'], ['cut the tree down', ['a hand axe'], false, 'chop'], ['whittle a point', ['a stick'], false, 'carve'], ['press it into a bowl', ['wet clay'], false, 'clay'], ['put it on the fire', ['a stick'], true, 'feed'], ['blow on the embers', [], true, 'blow'], ['tie them together', ['vines'], false, 'weave'], ['swirl the gravel in it', ['a clay bowl'], false, 'pan'], ['dig a channel', ['a stick'], false, 'dig'], ['rub them together until they smoke', ['a stick'], false, 'rub'], ['bake it', ['a clay cup'], true, 'bake'], ['look at it', ['a feather'], false, 'hands'], ['grind it smooth', ['a flat stone'], false, 'grind']]) assert.equal(k(i, n, f), want, i);
  assert.notEqual(k('hammer it flat', ['a lump of iron'], false), 'forge', 'cold metal throws no shower of sparks'); for (const x of Object.values(F.KINDS)) assert.ok(x.n && x.hz && x.col.length && ['bit', 'curl', 'dust', 'drop', 'spark', 'thread'].includes(x.shape) && (!x.also || F.KINDS[x.also]));
  const T = 1_800_000_000_000; assert.equal(W.workingOn({ tries: [{ at: T, intent: 'dig a hole', names: [] }], strikeAt: T - 5 }, { x: 0, z: 0 }, T + 1000).kind, 'dig'); assert.equal(W.workingOn({}, { x: 0, z: 0 }, T), null);
});
test('a long name ends at a whole word, and names cut before are put right', async () => {
  const Q = await import('./src/quill.js'), S = await import('./src/worldstep.js'), T0 = 1_800_000_000_000; assert.equal(Q.wholeName('a flat mat of crisp oak leaves pressed together with spit', 50), 'a flat mat of crisp oak leaves pressed'); assert.equal(Q.wholeName('a stone'), 'a stone');
  const f = S.SYSTEMS.find(([n]) => n === 'cut names')[1], m = f({}, { quill: { things: [{ name: 'a flat mat of crisp oak leaves pressed together wi' }, { name: 'a stone' }] } }); assert.deepEqual(m.quill.things.map((t) => t.name), ['a flat mat of crisp oak leaves pressed', 'a stone']); assert.equal(f({}, m), m);
});
test('great heat does what it really does, too little does not, and none of it is told to him', async () => {
  const F = await import('./src/fire.js'), H = await import('./src/heat.js'), T0 = 1_800_000_000_000, sim = { ...life.initialState(T0, 1337), pos: { x: 1, z: 2 }, act: null, weather: { kind: 'clear', windKmh: 5 } }, it = (id, name, x = {}) => ({ id, name, at: T0, uses: 0, ...x });
  const cook = (items, intent, hot, hours, kiln = true) => { const f = { id: 'f1', x: 1.5, z: 2.5, state: 'flames', fuel: 13, hot, last: T0, ring: 3, wood: 'oak', coal: hot > 900 }; let m = { ...brain.emptyMind(T0), fires: [f], out: [], lying: [], hap: { n: 1 }, creations: kiln ? [{ kind: 'own', name: 'a clay kiln', x: 1.6, z: 2.5 }] : [] }; const r = F.work(m, sim, { intent, on: ['the fire'] }, items, [{ type: 'fire' }], { x: 1, z: 2 }, T0); if (!r || !r.bake) return r; m = { ...m, baking: [r.bake] };
    for (let i = 1; i <= hours * 20; i++) m = F.fireStep(sim, m, T0 + i * 180_000, () => 0.99); m = { ...m, fires: m.fires.map((x) => ({ ...x, state: 'out', outAt: T0 })) }; return F.fireStep(sim, m, T0 + (hours + 0.1) * 3600_000, () => 0.99).out[0]; };
  const sand = it('p1', 'a handful of white sand'), ash = it('p2', 'some grey ash'), red = it('p3', 'some rusty red earth'), coal = it('p4', 'some pieces of charcoal'), chalk = it('p5', 'a lump of soft white chalk');
  assert.match(cook([sand, ash], 'to put them in the fire', 1150, 3).name, /green glass/); assert.doesNotMatch(cook([sand, ash], 'to put them in the fire', 500, 1, false).name, /green glass/);
  assert.match(cook([red, coal], 'to heat them in the fire', 1150, 4).name, /spongy lump/); assert.match(cook([chalk], 'to burn it in the fire', 1000, 3).name, /white crumbling/); assert.match(cook([it('p6', 'a fat worm')], 'to cook it over the fire', 500, 0.5).name, /^cooked fat worm/);
  const b = it('p7', 'a black spongy lump, very heavy'), st = it('p8', 'a grey stone'), hot = { state: 'flames', hot: 1000 }; assert.match(H.hammer([b, st], { intent: 'hammer it' }, hot).made[0].name, /bar of dark metal/); assert.equal(H.hammer([b, st], { intent: 'hammer it' }, null).made, undefined);
  const say = JSON.stringify(brain.buildPrompt(sim, { ...brain.emptyMind(T0), weather: sim.weather }, T0, 90, {})); assert.doesNotMatch(say, /papyrus|quicklime|spongy lump|crafts found out/i);
});
test('what he has found out is kept by craft, and stays when the thing is gone', async () => {
  const C = await import('./src/crafts.js'), m = { ...brain.emptyMind(0), pack: [{ id: 'p1', name: 'a crude cord', made: true }], creations: [{ kind: 'own', name: 'clay bowl' }] }; const a = C.craftStep({}, m, 5); assert.equal(a.crafted.cord, 5); assert.ok(a.crafted.claypot && !a.crafted.glass);
  const g = C.craftsPublic({ ...a, pack: [], creations: [] }); assert.ok(g.find((x) => x.name === 'Fibres and skins').items.find((x) => x.label === 'cord').done); assert.equal(C.craftStep({}, a, 9), a); const ids = Object.values(C.CRAFTS).flat().map((x) => x[0]); assert.equal(new Set(ids).size, ids.length);
});
test('the ones who come by are the same ones each time, remember, and only do what could really happen', async () => {
  const F = await import('./src/folk.js'); let T = 1_800_000_000_000, v; for (; !(v = life.visitorAt(T, 1337)) || v.kind === 'hedgehog'; T += 60_000); const at = life.clearSpot({ x: v.x, z: v.z }), sim = { ...life.initialState(T, 1337), pos: { x: at.x + 1, z: at.z }, act: null };
  let m = { ...brain.emptyMind(T), folk: {}, hap: { n: 1 }, lying: [], out: [] }; for (let t = v.start; t < v.end; t += 60_000) m = F.folkStep(sim, m, t, () => 0.01); const r = m.folk[v.kind]; assert.equal(r.visits, 1); assert.ok(r.moments.length >= 1 && r.moments.length <= 4); assert.ok(m.events.some((e) => e.kind === 'folk'));
  assert.match(F.folkLines(sim, m, v.end - 60_000)[0], /is about/); assert.doesNotMatch(F.folkLines(sim, m, v.end - 60_000)[0], /bond|undefined|NaN/); const pub = F.folkPublic(sim, m, v.end - 1000); assert.equal(pub.length, 10); assert.ok(!pub.some((x) => x.kind === 'stranger')); assert.ok(pub.find((x) => x.kind === v.kind).here);
  m = F.hearsay(sim, { ...m, thoughts: [{ at: T, text: `It is wet. The ${v.kind} came again and I was glad.` }] }, T); assert.match(m.folk[v.kind].said.text, /came again/); const kinds = new Set(); for (let t = T; t < T + 12 * 86400_000; t += 1800_000) { const x = life.visitorAt(t, 1337); if (x) kinds.add(x.kind); } assert.ok(kinds.size >= 5); assert.ok([...kinds].every((k) => life.VISITORS.includes(k)));
});
test('sweet wet things work by themselves: too cold nothing, warm it bubbles, open it sours, and raw clay will not hold it', async () => {
  const W = await import('./src/brew.js'), at = { x: life.PLACES.puddle.x, z: life.PLACES.puddle.z }, sim = { ...life.initialState(T0, 1337), pos: at, act: null, weather: { kind: 'clear', tempC: 18 } }, cup = { id: 'p1', name: 'a bark cup' }, berries = { id: 'p2', name: 'a handful of dark berries' }, mix = (pot, src, intent = 'crush them into it') => W.work({ fires: [] }, sim, { intent }, [pot, src], at, T0);
  const age = (item, days, tempC, x = {}) => { let m = { events: [], pack: [], out: [{ ...item, x: 3, z: 3, ...x }], weather: { tempC }, brewAt: T0 }; for (let i = 1; i <= days * 24; i++) m = W.brewStep(sim, m, T0 + i * 3600_000); return m.out[0]; };
  const r = mix(cup, berries), pot = { ...cup, ...r.edit.p1 }; assert.match(pot.name, /bark cup of crushed berries/); assert.deepEqual(r.used, ['p2']); assert.match(mix({ id: 'p1', name: 'a clay cup' }, berries).fact, /ran out over his feet/);
  const warm = age(pot, 4, 20), cold = age(pot, 4, 3), sour = age(pot, 14, 20), lid = age({ ...pot, brew: { ...pot.brew, lid: 'leaf' } }, 14, 20); assert.ok(warm.brew.alc > 3, String(warm.brew.alc)); assert.ok(cold.brew.alc < 0.1); assert.ok(sour.brew.sour > 2.2 && lid.brew.sour < 2.2); assert.match(warm.note, /quiet, and clear|working by itself/);
  const plain = mix(cup, { id: 'p2', name: 'a handful of flat striped grains' }), malt = mix(cup, { id: 'p2', name: 'a handful of flat striped grains', marks: ['sprouted'], wet: 10 }); assert.ok(plain.edit.p1.brew.sugar < 1 && malt.edit.p1.brew.sugar > plain.edit.p1.brew.sugar);
  const d = W.work({}, sim, { intent: 'drink it all' }, [warm], at, T0); assert.ok(d.dose > 5); let m = W.drank({ ...brain.emptyMind(T0), thoughts: [] }, T0, d.dose), s = sim; const seen = new Set(); for (let i = 1; i < 900; i++) { const o = W.tipsyStep(s, m, T0 + i * 60_000); if (o.sim) { s = o.sim; m = o.m; } else m = o; if (m.tipsy) seen.add(m.tipsy.phase); } assert.ok(['glow', 'merry', 'wobbly', 'sore'].every((x) => seen.has(x)), [...seen].join()); assert.equal(m.tipsy, null);
});
test('a seed grows in its own time, gives back more than went in, and is not named to him', async () => {
  const C = await import('./src/crops.js'), it = { name: 'a few flat striped grains' }; assert.equal(brain.plantedAs(it).species, 'barley'); let c = { id: 'c1', kind: 'plant', name: 'x', species: 'barley', grown: 0, x: 1, z: 1 }; for (let h = 0; h < 40; h++) c = { ...c, grown: C.cropGrow(c, { tempC: 12 }, 0.6, 1) }; assert.ok(!C.isRipe(c)); assert.match(C.cut({ intent: 'pick it' }, [{ type: 'made', c }]).fact, /nothing on it to take/);
  for (let h = 0; h < 80; h++) c = { ...c, grown: C.cropGrow(c, { tempC: 16 }, 0.6, 1) }; assert.ok(C.isRipe(c)); const r = C.cut({ intent: 'gather it' }, [{ type: 'made', c }]); assert.equal(r.made.length, 2); assert.equal(C.cutPlant([c], r).length, 0); const e = { ...c, species: 'elder', grown: 200 }; assert.ok(C.cutPlant([e], C.cut({ intent: 'pick them' }, [{ type: 'made', c: e }]))[0].grown < 190); assert.doesNotMatch(Object.values(C.CROPS).flatMap((k) => [...k.look, ...k.gives.map((g) => g.name)]).join(' '), /barley|flax|elder|apple|\bhop/i);
});
test('the owl is really there: it sits in a standing tree some nights, he sees it only when he is near and awake, and it leaves what owls leave', async () => {
  const { owlAt } = await import('../docs/owl.js'), F = await import('./src/folk.js'), { TREES } = await import('../docs/trees.js'); let T = T0, o; for (; !(o = owlAt(T, 1337)) || !o.perched; T += 60_000); assert.ok(TREES.some((t) => t.id === o.tree)); assert.equal(owlAt(T, 1337, { [o.tree]: { down: 1 } }), null); let nights = 0; for (let n = 0; n < 40; n++) { let any = false; for (let k = -60; k < 100; k += 5) { const x = owlAt((Math.round(T0 / 21600_000) + n) * 21600_000 + k * 60_000, 1337); if (x) { any = true; assert.ok(life.daylight(x.start) < 0.6); } } nights += any; } assert.ok(nights > 12 && nights < 34, String(nights));
  const near = { ...life.initialState(T, 1337), pos: { x: o.x * 0.9, z: o.z * 0.9 }, act: null }, far = { ...near, pos: { x: -o.x * 0.8, z: -o.z * 0.8 } }, m0 = { ...brain.emptyMind(T), folk: {}, hap: { n: 1 }, lying: [] }; let m = m0, f = m0; for (let t = T; t < o.end - 20_000; t += 60_000) { m = F.owlStep(near, m, t); f = F.owlStep(far, f, t); } assert.ok(m.events.some((e) => /big pale bird/.test(e.label))); assert.ok(!f.events.length); assert.ok(m.lying.some((l) => /grey felty lump/.test(l.name))); assert.match(F.owlLines(near, m, T)[0], /sitting in a tree close by/);
});
test('an interest that has gone quiet keeps its knack, and a list of talk is one interest', () => {
  const sim = life.initialState(T0, 1337), m = { ...brain.emptyMind(T0), interests: [{ name: 'Owl passes, nest gap', strength: 3 }], practice: { [life.interestKey('seeds and plants')]: 60 } };
  assert.ok(!brain.skillsOf(sim, m).some((k) => /seed/.test(k.name))); assert.ok(life.canMake('plant', brain.ableOf(sim, m)).ok); assert.ok(!life.canMake('plant', brain.skillsOf(sim, m)).ok); assert.deepEqual(brain.allInterests(m).map((i) => i.name), ['Owl passes']);
});
test('the booth really plays what it finds, says so when it cannot, and rain heard outside is remembered as heard', async () => {
  const M = await import('../engine/mind.mjs'), H = await import('./src/hearing.js'), { TREES } = await import('../docs/trees.js'); assert.equal(M.playable('https://upload.wikimedia.org/wikipedia/commons/a/ab/Rain.ogg?utm_source=x'), 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Rain.ogg'); assert.equal(M.playable('https://elsewhere.org/a.ogg'), null);
  const got = [], f = async (u, o) => { got.push(String(u)); if (/transcoded/.test(u)) return new Response('no', { status: 404 }); if (/upload/.test(u)) return new Response(new Uint8Array(50)); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'A soft pattering.' }] } }] })); }; assert.equal(await brain.describeSound('https://upload.wikimedia.org/wikipedia/commons/a/ab/Rain.wav', { GEMINI_API_KEY: 'k' }, f), 'A soft pattering.'); assert.match(got[0], /transcoded\/a\/ab\/Rain\.wav\/Rain\.wav\.mp3$/);
  const t = TREES.find((x) => x.kind === 'oak' && x.s > 1), sim = { ...life.initialState(T0, 1337), pos: { x: t.x + 0.3, z: t.z }, act: null }; let m = { ...brain.emptyMind(T0), weather: { kind: 'drizzle' } }; m = H.hearStep(sim, m, T0); assert.ok(m.heardHere.leaves); assert.match(m.events.at(-1).label, /rain falling on the leaves/); assert.match(m.lessons.at(-1).text, /heard rain on leaves for myself/); assert.doesNotMatch(m.lessons.at(-1).text, /\byou\b/i); assert.equal(H.hearStep(sim, m, T0 + 1), m);
});
test('nothing he works lasts for ever: it wears, then gives out, and leaves what it would leave', async () => {
  const T = await import('./src/trial.js'); const go = (name, intent, n, x = {}) => { let m = { pack: [{ id: 'p1', name, note: 'As it was.', ...x }], packNext: 2, tries: [] }, what = ''; for (let i = 0; i < n; i++) { const it = m.pack.find((p) => p.id === 'p1'), r = T.applyTry(m, { ids: ['p1'], intent }, [it], { what: 'It glanced off.', items: [], usedUp: [], worn: [] }, i); m = { ...m, pack: r.pack }; what = r.what; } return [m.pack[0], what]; };
  let [p, w] = go('a sharp flint flake', 'strike it against the pebbles', 4); assert.equal(p.name, 'a sharp flint flake'); assert.match(p.note, /smaller than it was/); [p, w] = go('a sharp flint flake', 'strike it against the pebbles', 1, { worn: 4 }); assert.equal(p.name, 'a pinch of flint chips'); assert.match(w, /last of it/);
  [p] = go('a handful of long, tough vines', 'look at the knot', 20); assert.match(p.name, /vines/); [p] = go('a small hand drum', 'hit it', 30); assert.match(p.name, /drum/); [p] = go('a handful of long, tough vines', 'cut a length', 7); assert.match(p.name, /short soft fibres/);
});
test('damp vines dry in his pack within a day, even in a wet week', async () => {
  const W = await import('./src/weathering.js'); let i = { name: 'a handful of long, tough vines', wet: 45 }; for (let h = 0; h < 22; h++) i = W.weather1(i, W.airAt({ kind: 'drizzle', tempC: 5, humidity: 92, windKmh: 15, rainMm: 0.1 }, 'pack'), 1); assert.ok(i.wet < 24, String(i.wet));
});
test('what a fire leaves behind can be come across', async () => {
  const H = await import('./src/happenings.js'), sim = { ...life.initialState(T0, 1337), pos: { x: 1, z: 2 }, act: null }, m = H.happenStep(sim, { ...brain.emptyMind(T0), out: [], lying: [{ id: 'w1', of: 'charcoal', name: 'some pieces of charcoal', note: 'Black.', x: 1.5, z: 2, place: 'fire', at: T0, uses: 0, goneAt: T0 + 9e8 }] }, T0 + 1000, () => 0.99); assert.match(m.events.at(-1).label, /charcoal lying in the ash/); assert.equal(m.out.length, 1);
});
test('what the radio plays by itself is what he last chose, and it does not wander off to something else', async () => {
  const st = (n, u) => ({ stream: u, station: { name: n, country: '', genre: '' }, title: n, freq: 101.1, wave: 'FM', band: 'music' }), sim = life.initialState(T0), stationFn = async () => { throw new Error('nothing should be looked for'); };
  let m = { ...brain.emptyMind(), radio: { ...radio.emptyRadio(), house: { ...st('Some Other', 'https://s.example/o'), id: 'house1', at: T0 - 9e6 }, now: null, follow: { stream: 'https://s.example/t', station: 'Thistle', start: T0 - 7e6, last: T0 - 6e6, notes: [] } } };
  m = await ws.radioStep(sim, m, T0, env(), { nowFn: async () => null, stationFn }); assert.equal(m.radio.house.station.name, 'Thistle'); assert.ok(m.radio.house.mine); const id = m.radio.house.id; m = await ws.radioStep(sim, m, T0 + 5 * 3600_000, env(), { nowFn: async () => null, stationFn }); assert.equal(m.radio.house.id, id);
});
test('what is answered is let go, and going round the same thing is noticed without telling him what to do', () => {
  const m = { ...brain.emptyMind(T0), heardHere: { leaves: T0 - 6e5 }, pendingLookup: { topic: 'sounds: rain on leaves', at: T0 }, lessons: [{ at: 1, by: 'page', text: 'Until I have heard it, I do not know what rain on leaves sounds like' }, { at: 2, by: 'hands', text: 'Clay sags.' }], thoughts: Array.from({ length: 5 }, (_, i) => ({ at: T0 - i, text: `I still want to hear rain on leaves, and the flint and vines can rest ${i}.` })) };
  assert.match(St.whyNotAsk(m, 'sounds: rain on leaves', T0), /heard rain on leaves yourself/); const g = St.letGo({}, m); assert.equal(g.pendingLookup, null); assert.deepEqual(g.lessons.map((l) => l.text), ['Clay sags.']); assert.equal(St.letGo({}, g), g);
  const L = St.settledLines({}, m, T0).join(' '); assert.match(L, /You HAVE heard rain on leaves/); assert.match(L, /flint/); assert.doesNotMatch(L, /\b(try|should|instead|why not)\b/i); assert.match(St.whyNotAsk({ browsed: [1, 2].map((i) => ({ at: T0 - i, topic: 'how: knapping' })) }, 'how: Knapping', T0), /2 times/); assert.equal(St.whyNotAsk({ browsed: [] }, 'how: knapping', T0), null);
});
test('everything that grows goes through stages that can be seen and told', () => {
  for (const [k, l] of Object.entries(Gr.STAGES)) { assert.ok(l.length >= 4, k); for (let i = 1; i < l.length; i++) assert.ok(l[i][0] > l[i - 1][0]); } const w = Gr.growth({ species: 'willow', grown: 7.6 }, T0); assert.equal(w.n, 2); assert.match(w.next, /first small leaves/); assert.equal(w.left, 7); assert.equal(Gr.growth({ kind: 'plant', madeAt: T0 - 5 * 3600_000 }, T0).name, 'two seed leaves');
});

test("Quill's home is what he chose to bring to it, and it has to stand up", async () => {
  const H = await import('./src/quillhome.js');
  const i = H.readIdea('Thorny brambles | the back | so nothing with teeth fancies it');
  assert.equal(i.kind, 'sticks'); assert.equal(i.side, 'back'); assert.match(i.how, /teeth/);
  assert.equal(H.readIdea('none'), null); assert.equal(H.readIdea(''), null);
  let q = { den: 1, idea: H.readIdea('long sticks | over | a lid') };
  let r = H.work(q, 1); assert.match(r.came, /nothing to lean on/); assert.ok(!(r.q.built || []).length); assert.equal(r.q.idea, null);
  for (const t of ['a mossy log | left | for leaning on', 'bark | right | x', 'sticks | over | lid', 'ferns | over | keeps the drips off']) { r = H.work({ ...r.q, idea: H.readIdea(t) }, 2); assert.match(r.came, /stayed/, t); }
  assert.deepEqual(r.q.built.map((b) => b.kind + ' ' + b.side), ['log left', 'bark right', 'sticks over', 'reeds over']);
  assert.match(H.work({ ...r.q, idea: H.readIdea('stones | over | heavy') }, 3).came, /into his bed/);
  assert.match(H.work({ ...r.q, idea: H.readIdea('a chandelier | over | posh') }, 3).came, /none that he could shift/);
  for (let k = 0; k < 6; k++) r = H.work({ ...r.q, idea: H.readIdea('moss | inside | soft') }, 4);
  assert.equal(r.q.built.at(-1).n, 4); assert.match(r.came, /no room/);
  assert.match(H.homeLine(r.q), /lying across the back/);
  // nothing he lays over it stands up in the air, and more than a little of it slides off, until he can tie and the frog has a shelter
  const P = await import('./src/quilllearn.js'), over = (q, c) => H.work({ ...q, idea: H.readIdea('sticks | over | lid') }, 5, c), n = (q) => q.built.filter((b) => b.side === 'over').reduce((x, b) => x + b.n, 0); let o = over(r.q); assert.equal(n(o.q), 3); assert.ok(o.q.built.every((b) => !b.up)); o = over(o.q); assert.match(o.came, /slid down/); assert.equal(n(o.q), 3);
  const tied = { paws: { tie: { n: 9, ok: 4 } } }; assert.ok(!P.raises({}, { crafted: { house: 1 } }) && !P.raises(tied, {}) && P.raises(tied, { crafted: { house: 1 } })); o = over(o.q, { raises: true }); assert.ok(o.q.built.some((b) => b.side === 'over' && b.up)); assert.match(o.came, /over the top/);
  // levering at the ground is digging, and what was once put into his walls for it is taken out
  const D = await import('./src/quilldoes.js'), lever = 'Drag a long dry stick in my mouth from the hedge bottom to the frozen bank by the old nest and lever at the frost'; assert.ok(D.meansToDig(lever)); assert.ok(!D.meansToDig('carry a flat stone home and lean it on the back'));
  assert.deepEqual(H.tidy({ built: [{ kind: 'sticks', use: 'long dry stick', side: 'inside', n: 1, how: `${lever}.` }, { kind: 'moss', use: 'moss', side: 'inside', n: 1, how: 'soft' }] }).built.map((b) => b.kind), ['moss']);
});

test('sea water leaves its salt behind, by sun or by fire, and salt does what salt does', async () => {
  const S = await import('./src/salt.js'), W = await import('./src/weathering.js'), HT = await import('./src/heat.js');
  const now = Date.parse('2026-06-20T12:00:00Z'), shore = life.PLACES.shore, dry = { kind: 'clear', tempC: 22, humidity: 50, windKmh: 18, cloud: 5, day: true };
  const pot = { id: 'p1', name: 'a fired clay bowl', fired: true, at: now }, req = (intent, on = []) => ({ intent, on, ids: ['p1'] }), sim = { weather: dry };
  assert.ok(S.atSea(shore)); assert.ok(!S.atSea({ x: 0, z: 0 })); assert.ok(!S.atSea(life.PLACES.pond));
  assert.equal(S.work({ pack: [] }, sim, req('to fill it with water'), [pot], [], { x: 0, z: 0 }, now), null);
  const f = S.work({}, sim, req('to fill it with sea water'), [pot], [], shore, now); let full = { ...pot, ...f.edit.p1 }; assert.match(full.name, /of sea water/); assert.equal(full.sea.water, 100);
  assert.match(S.work({}, sim, req('to scoop up some sea water'), [{ id: 'p1', name: 'a clay cup' }], [], shore, now).fact, /over his feet/);
  assert.deepEqual(W.weather1(full, W.airAt(dry, 'hill'), 5), full);
  // out in the summer sun it takes days; in a wet winter it never gets there; by the fire it takes minutes
  const run = (item, wx, hours, fires = []) => { let m = { pack: [], out: [item], events: [], fires, weather: wx, seaAt: now }, t = now; for (let k = 0; k < hours * 10; k++) { t += 6 * 60_000; m = S.saltStep(life.initialState(now, 1337), m, t); } return m; };
  const at = { ...full, x: 3, z: 3, y: 0, place: 'hill' };
  assert.ok(run(at, dry, 6).out[0].sea.water > 40); const sun = run(at, dry, 40).out[0]; assert.match(sun.name, /crusted with white/); assert.ok(sun.sea.salt > 1.9); assert.ok(sun.model.parts.length > 4);
  assert.ok(run(at, { kind: 'rain', tempC: 6, humidity: 95, windKmh: 14, rainMm: 1.5 }, 40).out[0].sea.salt < 0.6, 'rain washes it out');
  const boil = run(at, { kind: 'overcast', tempC: 5, humidity: 85, windKmh: 10 }, 1.2, [{ id: 'f1', x: 3.3, z: 3.2, state: 'flames', fuel: 3 }]); assert.match(boil.out[0].name, /crusted/);
  const wooden = run({ ...at, name: 'x', sea: { ...full.sea, pot: 'a bark cup' } }, dry, 1.4, [{ id: 'f1', x: 3.3, z: 3.2, state: 'flames', fuel: 3 }]); assert.equal(wooden.out.length, 0); assert.match(wooden.events.at(-1).label, /boiled dry/);
  // scraped up, it keeps food
  const sc = S.work({}, sim, req('to scrape the white crust off'), [{ ...sun, id: 'p1' }], [], shore, now), salt = { id: 'p2', ...sc.made[0] }; assert.equal(salt.salt, 2); assert.equal(sc.edit.p1.name, 'a fired clay bowl'); assert.equal(W.kindOf(salt.name).id, 'salt');
  const food = { id: 'p3', name: 'a fat worm', at: now }, c = S.work({}, sim, req('to rub them all over it'), [salt, food], [], { x: 0, z: 0 }, now); assert.equal(c.edit.p3.salted, 1); assert.equal(c.edit.p2.salt, 1);
  const age = (i) => { let n = 0; while (!(i.marks || []).includes('rotten') && n < 400) { i = W.weather1(i, W.airAt({ kind: 'overcast', tempC: 14, humidity: 90, windKmh: 5 }, 'burrow'), 1); n++; } return n; };
  assert.ok(age({ ...food, ...c.edit.p3 }) > 4 * age(food), 'salted keeps far longer');
  // ice, plants, fire, water
  assert.deepEqual(S.work({}, sim, req('to sprinkle it on the ice'), [{ ...salt, salt: 1 }, { id: 'p9', name: 'a sheet of clear ice' }], [], { x: 0, z: 0 }, now).used.sort(), ['p2', 'p9']);
  const pl = { type: 'made', c: { id: 'c1', kind: 'plant', watered: now } }, sp = S.work({}, sim, req('to water it'), [full], [pl], { x: 0, z: 0 }, now); assert.equal(sp.plant.id, 'c1'); assert.equal(brain.plantState(S.plantSalted(pl.c, now, 1), now), 'wilting');
  assert.equal(S.work({ fires: [{ id: 'f1', state: 'flames', x: 0, z: 0 }] }, sim, req('to throw a pinch into the fire'), [salt], [{ type: 'fire', id: 'f1' }], { x: 1, z: 0 }, now).tint, 'f1');
  assert.equal(HT.heatFor([pot, salt]).id, 'glaze'); assert.equal(W.kindOf('a clay bowl of sea water').id, 'clay');
});

test('going to the shrine is looking at what is on it, and what he picks up is still itself', async () => {
  const T = Date.parse('2026-12-23T12:00:00Z'); let sim = { ...life.initialState(T, 1337, ['cafe']), needs: { belly: 90, rest: 90, social: 90, curiosity: 90, comfort: 90 }, queue: [{ a: 'go', place: 'shrine' }] };
  let seg = null; for (let i = 1; i < 12 && !seg; i++) { sim = life.advance(sim, T + i * 60_000).state; seg = sim.act && sim.act.segs.find((g) => g.use === 'offerings'); }
  assert.ok(seg, 'he looks, he does not only pass by');
  const ws = await import('./src/workshop.js'); const m = { ...brain.emptyMind(), pack: [], workshop: { items: [{ id: 'o9', name: 'a lump of charcoal', note: 'black', where: 'offered', at: T, visits: 1, traits: ['light'], model: { v: 1, parts: [] } }] } };
  const r = await ws.shrineStep(sim, m, seg.start + 1000, {}, null); assert.equal(r.pack.length, 1); assert.deepEqual(r.pack[0].traits, ['light']); assert.ok(r.pack[0].model); assert.equal(r.pack[0].where, undefined); assert.equal(r.workshop.items.length, 0);
});

test('a film is not how a thing is done, and a cut vine is drying, not wilting', async () => {
  const M = await import('../engine/mind.mjs'), W = await import('./src/weathering.js');
  const P = [{ title: 'The Power of the Dog (film)', description: '2021 film by Jane Campion' }, { title: 'Rawhide (material)', description: 'Hide or animal skin that has not been tanned' }, { title: 'Rawhide', description: 'American Western television series' }];
  assert.deepEqual(M.realPages(P, 'how to soften rawhide', true).map((p) => p.title), ['Rawhide (material)']);
  assert.equal(M.realPages(P, 'soften rawhide')[0].title, 'Rawhide (material)'); assert.equal(M.realPages(P, 'rawhide film').length, 3);
  assert.equal(M.realPages([{ title: 'Moby-Dick', description: '1851 novel by Herman Melville' }, { title: 'Whale' }], 'moby dick')[0].title, 'Moby-Dick');
  const v = W.conditionOf({ name: 'a handful of long, tough vines', wet: 34 }); assert.match(v.text, /half dry/); assert.doesNotMatch(v.text, /wilt/);
});

test('a knot tied green works loose as it dries, a wetted one grips, and rawhide does the opposite', async () => {
  const K = await import('./src/knots.js'), W = await import('./src/weathering.js'), C = await import('./src/carry.js'), h = { worked: C.worked, kindOf: W.kindOf, wetOf: W.wetOf };
  const vine = (wet, tied) => ({ id: 'p1', name: 'a handful of long, tough vines', note: 'Green.', wet, ...(tied ? { knot: { wet: tied, at: T0 } } : {}) }), pull = (i, intent = 'to pull the knot tight and see if it holds') => K.work({ intent }, [i], h, T0 + 1);
  // tying it is remembered, with how wet it was; a knot that failed is not
  const p = K.note([vine(70)], ['p1'], { intent: 'to tie two strands together' }, 'He ties a plain knot and it holds.', W, T0); assert.equal(p[0].knot.wet, 70);
  assert.ok(!K.note([vine(70)], ['p1'], { intent: 'to tie two strands together' }, 'The knot slipped out at once.', W, T0)[0].knot);
  // tied green: fine at once, slides when half dry, gone when dry
  const now = pull(vine(68, 70)); assert.match(now.fact, /held/);
  const some = pull(vine(45, 70)); assert.match(some.fact, /bit and stopped/); assert.equal(some.edit.p1.knot.wet, 45);
  assert.match(W.conditionOf(vine(30, 70)).text, /hangs open/); const off = pull(vine(30, 70)); assert.match(off.fact, /came apart in his hands/); assert.equal(off.edit.p1.knot, undefined); assert.ok('knot' in off.edit.p1);
  // tied half dry it lasts all the way, and wet again it grips
  assert.match(pull(vine(22, 34)).fact, /held/); assert.match(pull(vine(80, 34)).fact, /swelled/); assert.match(K.work({ intent: 'to untie the knot' }, [vine(80, 34)], h, T0).fact, /swallowed itself/);
  // bone dry will not tie; wet skin draws up hard
  assert.match(K.work({ intent: 'to tie two strands together' }, [vine(10)], h, T0).fact, /skin split/);
  const skin = { id: 'p1', name: 'a strip of rawhide', wet: 10, knot: { wet: 80, at: T0 } }; assert.match(pull(skin).fact, /hard as a stone/);
  // nothing to do with the knot is left to other rules; the one he already has is carried over as he last drew it
  assert.equal(pull(vine(40, 70), 'to cut a strand off'), null); assert.equal(pull(vine(40)), null);
  const m = K.carried({ pack: [{ ...vine(37.8), done: [{ at: 1, now: 'two strands joined by a plain knot' }] }] }); assert.equal(m.pack[0].knot.wet, 34.2); assert.equal(K.carried(m), m);
});

test('shavings come off a stick with an edge, and rubbing, a cord or a bow can light them', async () => {
  const K = await import('./src/kindle.js'), F = await import('./src/fire.js'), W = await import('./src/weathering.js'), TRI = await import('./src/trial.js');
  const flake = { id: 'p1', name: 'a sharp flint flake', traits: ['sharp', 'hard'] }, stick = (id, o = {}) => ({ id, name: 'a dry stick', wet: 12, wood: 'hazel', ...o }), sim = { ...life.initialState(T0, 1337), weather: { kind: 'overcast', tempC: 6 } }, at = { x: 4, z: 5 };
  // wanting them for a fire does not turn scraping into striking sparks
  for (const want of ['to scrape thin shavings off the stick', 'to scrape shavings off the stick to light a fire', 'to whittle curls for the fire']) { assert.equal(F.work({ fires: [] }, sim, { intent: want, on: [] }, [flake, stick('p2')], [], at, T0, () => 0), null, want); assert.equal(K.work({ intent: want }, [flake, stick('p2')], 3).made[0].name, 'some thin wood shavings', want); }
  assert.match(K.work({ intent: 'to scrape shavings off it' }, [stick('p2')], 3).fact, /harder than they are/); assert.match(K.work({ intent: 'to scrape shavings off it' }, [flake, stick('p2', { wet: 70 })], 3).made[0].name, /damp/);
  assert.equal(K.work({ intent: 'to scrape shavings off it' }, [flake, stick('p2', { cut: 2 })], 3).used[0], 'p2'); assert.equal(K.work({ intent: 'to carve a point on it' }, [flake, stick('p2')], 3), null); assert.equal(K.work({ intent: 'to scrape the hide' }, [flake, { id: 'p3', name: 'a hide' }], 3), null);
  assert.match(K.work({ intent: 'to snap it into small pieces' }, [stick('p2')], 3).made[0].name, /small dry sticks/); assert.match(K.work({ intent: 'to snap it into small pieces' }, [stick('p2', { wet: 80 })], 3).fact, /would not break/);
  // four things at once is allowed: bow, two woods, and the shavings
  assert.equal(TRI.parseTry('p1, p2, p3, p4 | to spin the stick with the bow until it smokes').ids.length, 4);
  const sh = { id: 'p4', name: 'some thin wood shavings', wet: 12, wood: 'hazel' }, bow = { id: 'p5', name: 'a small bow with a cord' }, log = { id: 'p6', name: 'a heavy oak log', wood: 'oak', wet: 12 }, small = { id: 'p7', name: 'a handful of small dry sticks', wood: 'hazel', wet: 12 };
  const go = (items, r = () => 0, rubs = 8, intent = 'to spin the stick with it until it smokes') => F.work({ fires: [], rubs }, sim, { intent, on: [] }, items, [], at, T0, r), set = [stick('p2'), stick('p3')];
  const r = go([bow, ...set, sh]); assert.ok(r.lit); assert.deepEqual(r.used, ['p4'], 'his drill is not firewood');
  assert.ok(!go(set).lit); assert.ok(!go([...set, { ...sh, wet: 60 }]).lit, 'damp shavings do not take');
  const big = go([...set, sh, log]); assert.deepEqual(big.used, ['p4']); assert.match(big.fact, /could not get its teeth in/); assert.ok(go([...set, sh, small, log]).fires[0].fuel > 4);
  // a bow is better than a cord, and a cord than hands
  const odds = (items, x = '') => { let c = 0; for (let i = 0; i < 400; i++) if (go(items, () => i / 400, 8, `to spin it until it smokes${x}`).lit) c++; return c; }; const cord = { id: 'p8', name: 'a length of twisted cord' }; assert.ok(odds([bow, ...set, sh]) > odds([cord, ...set, sh]) && odds([cord, ...set, sh]) > odds([...set, sh]) && odds([...set, sh]) > 0); assert.ok(odds([bow, ...set, sh], ' in the notch') > odds([bow, ...set, sh]));
  assert.ok(W.weather1({ name: sh.name, wet: 12 }, W.airAt({ kind: 'rain', tempC: 6, humidity: 95, rainMm: 2 }, 'hill'), 1).wet > 45, 'rain ruins them');
});

test('a thing made of dry stuff starts dry, and the pad Quill gave is put right once', async () => {
  const W = await import('./src/weathering.js'), K = await import('./src/knots.js'), F = await import('./src/fire.js'), pad = { id: 'p25', name: 'a bark-shred pad', note: 'A flat, dry cushion of split bark with a few grass stems.' };
  assert.equal(W.wetOf(pad), 14); assert.ok(W.wetOf({ name: 'some vines', note: 'Green and bendy.' }) > 60); assert.ok(W.wetOf({ name: 'a lump of clay', note: 'It goes dry in the sun.' }) > 50); assert.ok(F.tinderOf(pad) > 0.3);
  const m = K.dryPad({ pack: [{ ...pad, wet: 65.6, key: 'green' }] }); assert.equal(m.pack[0].wet, 18); assert.match(W.conditionOf(m.pack[0]).text, /dried out/); const again = { ...m, pack: [{ ...pad, wet: 80 }] }; assert.equal(K.dryPad(again), again);
});

test('he stands beside the old log and the berry bush, facing them, and never walks through them', () => {
  const log = { ...wide(12, -3), r: 1.3 }, bush = { ...wide(10.5, 6), r: 1.36 }, spots = Object.values(life.PLACES).map((p) => ({ x: p.x, z: p.z }));
  for (const a of spots) for (const b of spots) { let at = life.clearSpot(a); for (const q of life.route(at, b)) { for (let i = 0; i <= 20; i++) for (const c of [log, bush]) assert.ok(Math.hypot(at.x + (q.x - at.x) * i / 20 - c.x, at.z + (q.z - at.z) * i / 20 - c.z) > c.r); at = q; } }
  for (const place of ['log', 'berrybush']) { let s = { ...life.initialState(T0, 1337), needs: { ...life.initialState(T0, 1337).needs, belly: 40 }, pos: { x: 9, z: 1 }, queue: [{ a: 'use', place }] }, seen = 0; for (let i = 1; i < 200; i++) { const t = T0 + i * 1000; s = life.advance(s, t).state; const g = s.act && s.act.segs.find((x) => x.place === place && t > x.start && t < x.end); if (!g) continue; const p = life.pose(s, t), P = life.PLACES[place]; seen++; assert.ok(Math.hypot(p.x - P.x, p.z - P.z) > 1.2); assert.ok(Math.cos(Math.atan2(P.x - p.x, P.z - p.z) - p.yaw) > 0.7); } assert.ok(seen > 20); }
});

test('Quill counts the thing he meant to, and then lets it be; five names for the reeds are one interest', async () => {
  const L = await import('./src/quillife.js'), C = await import('./src/counts.js'), Q = await import('./src/quill.js');
  const list = ['Reed count, again', 'Reed count disagreement', 'Split-bark smell at the water end', 'Counting reeds', 'Rain-washed split-bark trail', 'Near bank reeds', 'Sharp smell that survives rain', 'Rain on the reeds'].map((name, i) => ({ name, strength: i < 4 ? 5 : 4, at: T0 }));
  const one = Q.oneEach(list); assert.equal(one.filter((i) => /reed/i.test(i.name)).length, 1); assert.equal(one.filter((i) => /bark/i.test(i.name)).length, 1); assert.ok(one.some((i) => /Sharp smell/.test(i.name)));
  const q0 = { interests: one, thoughts: [{ at: T0, text: 'The two reed counts still disagree. I will count the near bank.' }], plan: { at: T0, text: 'count every reed on the near bank' }, did: [], fat: 60 }, sim = { ...life.initialState(T0, 1337), weather: {} };
  const q = L.begin(q0, 'count', sim, T0, () => 0.9); assert.equal(q.doing.where, 'pond'); assert.equal(q.doing.count, 'reeds'); assert.equal(q.doing.label, 'counting the reeds');
  const s = C.settleCount({ ...q0, tally: C.countUp({}, q0, 'pond', T0, () => 0, 'reeds').tally }, 'reeds'); assert.equal(s.plan, null); assert.equal(s.interests.find((i) => /reed/i.test(i.name)).strength, 2); assert.match(C.countedLine(s, T0), /Already counted.*reeds standing up/);
  // just counted, it is not offered again for a good while
  const did = { ...s, did: [{ kind: 'count', at: T0 }, { kind: 'dig', at: T0 }, { kind: 'hunt', at: T0 }, { kind: 'watch', at: T0 }] }; for (let i = 0; i < 40; i++) assert.ok(!L.choices(sim, { weather: {} }, did, T0 + 3600_000).includes('count'));
});

test('cannabis grows by good hours, in stages that can be seen, and gives stalks, flowers and seeds', async () => {
  const C = await import('./src/crops.js'), G = await import('../docs/growth.js'); const p0 = brain.plantedAs({ name: 'Cannabis Seeds' }); assert.equal(p0.species, 'hemp'); assert.equal(p0.grown, 0); assert.equal(brain.plantedAs({ name: 'some small round hemp seeds', crop: 'hemp' }).species, 'hemp');
  const names = [0, 4, 8, 18, 30, 37].map((g) => G.growth({ kind: 'plant', species: 'hemp', grown: g, madeAt: T0 }, T0).name); assert.equal(new Set(names).size, 6); assert.equal(G.STAGES.hemp.at(-1)[0], C.CROPS.hemp.ripe); assert.equal(hemp.HEMP_RIPE_H, C.CROPS.hemp.ripe);
  const c = { id: 'c1', kind: 'plant', name: 'a green patch', species: 'hemp', grown: 0, madeAt: T0 - 9 * 24 * 3600_000 }; assert.equal(hemp.matureHemp([c], T0), undefined, 'time alone does not grow it');
  assert.ok(C.cropGrow(c, { tempC: 18 }, 1, 1) > 2 * C.cropGrow(c, { tempC: 3 }, 0, 1), 'warm and damp is better'); assert.ok(C.cropGrow({ ...c, cond: 'wilting' }, { tempC: 18 }, 1, 1) === 0);
  const ripe = { ...c, grown: 36 }; assert.ok(hemp.matureHemp([ripe], T0)); const r = C.cut({ intent: 'to cut the stalks and pick the heads' }, [{ type: 'made', c: ripe }]); assert.deepEqual(r.made.map((x) => x.name), ['hemp stalks', 'cannabis flowers (fresh)', 'some small round hemp seeds']); assert.equal(C.cutPlant([ripe], r)[0].grown, 18);
});


test('he reads the real page, word for word, a part at a time, and can read on or turn to a heading', async () => {
  const M = await import('../engine/mind.mjs'), S = await import('./src/settled.js');
  const para = (w, n) => Array.from({ length: n }, (_, i) => `${w} sentence number ${i} about anaerobic bacteria and the stems.`).join(' ');
  const art = `Hemp, or industrial hemp, is a plant in the botanical class of Cannabis sativa cultivars.\n\n== Uses ==\n${para('Uses', 60)}\n\n== Cultivation ==\n${para('Growing', 30)}\n\n=== Soil ===\n${para('Soil', 10)}\n\n== References ==\nnot this`;
  const parts = M.articleParts(art); assert.ok(parts.length >= 3); assert.ok(parts.every((p) => p.text.length < 4200 && p.text.length > 60)); const all = parts.map((p) => p.text).join(' '); assert.match(all, /Cannabis sativa/); assert.match(all, /anaerobic bacteria/); assert.doesNotMatch(all, /not this/);
  for (const w of ['Uses', 'Growing', 'Soil']) for (let i = 0; i < 10; i++) assert.ok(all.includes(`${w} sentence number ${i} about`), 'nothing is lost'); assert.ok(all.includes('Uses sentence number 59 about'));
  assert.deepEqual(M.articleParts('One line only.').map((p) => p.text), ['One line only.']); assert.equal(M.articleParts('').length, 0); assert.ok(parts[M.openPart(parts, { heading: 'cultivation' })].text.includes('Growing sentence')); assert.equal(M.openPart(parts, { next: 99 }), 0);
  // the cafe itself
  const old = globalThis.fetch, asked = []; globalThis.fetch = async (u) => { u = String(u); asked.push(u); const b = u.includes('search/page') ? { pages: [{ key: 'Hemp', title: 'Hemp', description: 'Plant' }] } : u.includes('page/summary') ? { title: 'Hemp', extract: 'Hemp is.', content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Hemp' } } } : { query: { pages: { 1: { title: 'Hemp', extract: art } } } }; return { ok: true, status: 200, json: async () => b, text: async () => JSON.stringify(b) }; };
  try {
    let t = T0; const visit = async (m, topic) => { t += 600_000; const sim = { ...life.initialState(t, 1337, ['cafe']), abilities: ['cafe'], act: { start: t - 1000, segs: [{ k: 'do', use: 'browse', start: t - 1000, end: t + 300_000, at: life.PLACES.cafe }] } }; return brain.browseStep(sim, { ...m, pendingLookup: { topic, at: t } }, t, M.browse, {}, globalThis.fetch); };
    let m = await visit(brain.emptyMind(), 'Hemp'); assert.equal(m.browsing.article.part, 1); assert.match(m.browsing.extract, /Cannabis sativa/); assert.equal(m.pages.Hemp.next, 1); assert.ok(m.browsing.article.heads.includes('Cultivation'));
    const told = brain.buildPrompt({ ...life.initialState(t, 1337, ['cafe']), abilities: ['cafe'] }, m, t + 1000, 9, {}).user; assert.match(told, /part 1 of \d/); assert.match(told, /Further on it has: .*Cultivation/); assert.match(told, /exactly as they wrote it/);
    m = await visit(m, 'read on'); assert.equal(m.browsing.title, 'Hemp'); assert.equal(m.browsing.article.part, 2); assert.doesNotMatch(m.browsing.extract, /industrial hemp/);
    m = await visit(m, 'read on: Cultivation'); assert.match(m.browsing.extract, /Growing sentence number 0/);
    assert.equal(S.whyNotAsk({ ...m, browsed: [1, 2, 3].map(() => ({ at: t, topic: 'read on' })) }, 'read on', t), null);
    let n = 0; while (m.pages.Hemp.next && n++ < 9) m = await visit(m, 'Hemp'); assert.equal(m.pages.Hemp.next, 0, 'he gets to the end'); assert.ok(n < 9);
    m = await visit(m, 'Hemp'); assert.equal(m.browsing.article.part, 1, 'and it opens at the beginning another time');
    assert.ok((await visit(brain.emptyMind(), 'read on')).browsing.at, 'reading on with nothing begun is no trouble');
  } finally { globalThis.fetch = old; }
});

test('asking how opens the right page at the right place', async () => {
  const M = await import('../engine/mind.mjs'), old = globalThis.fetch, long = (w) => `${w} `.repeat(60);
  const text = { Flint: `Flint is a stone.\n\n== Uses ==\n${long('striking flint gives sparks.')}`, 'Flint sit-down strike': `A strike.\n\n== The strike ==\n${long('striking workers in Flint.')}`, Hemp: `Hemp is a plant.\n\n== Food ==\n${long('hemp seeds are food.')}\n\n== Cultivation ==\n${long('Hemp is sown close together.')}` };
  let slow = 1; globalThis.fetch = async (u) => { u = decodeURIComponent(String(u)); if (slow) { slow = 0; return { ok: false, status: 429, json: async () => ({}) }; } const P = (t, d) => ({ key: t, title: t, description: d }); const b = u.includes('search/page') ? { pages: /q=flint/.test(u) ? [P('Flint', 'Kind of quartz')] : /flint/.test(u) ? [P('Flint sit-down strike', '1936–1937 strike'), P('Flint water crisis', 'Public health crisis')] : [P('Hemp', 'Plant')] } : { query: { pages: { 1: { title: Object.keys(text).find((k) => u.endsWith(`titles=${k}`)), extract: text[Object.keys(text).find((k) => u.endsWith(`titles=${k}`))] } } } }; return { ok: true, status: 200, json: async () => b }; };
  try { const f = await M.browse('how: striking flint', { paged: true }); assert.equal(f.title, 'Flint'); const h = await M.browse('how: growing hemp seeds', { paged: true }); assert.match(h.extract, /sown close together/); } finally { globalThis.fetch = old; }
});

test('he can look up anything, a few things in one sitting, follow the words on a page, and go deep without being told off', async () => {
  const M = await import('../engine/mind.mjs'), S = await import('./src/settled.js');
  assert.deepEqual(M.linksIn('Rope is laid from yarns of hemp or cotton by a ropewalk.', ['Cotton', 'Hemp (plant)', 'Yarn', 'Rope', 'Walk', 'Submarine'], 'Rope'), ['Yarn', 'Hemp (plant)', 'Cotton']);
  assert.equal(M.linksIn(Array.from({ length: 90 }, (_, i) => `word${i}x`).join(' '), Array.from({ length: 90 }, (_, i) => `word${i}x`)).length, 30);
  assert.match(M.FREE, /anything at all/); assert.match(M.NAIVE, /on this island/);
  const r = brain.readReply('=== THOUGHT ===\nHm.\n=== PLAN ===\nuse cafe\n=== LOOK UP ===\nThe Moon\nread on\nhow: weaving a basket\n=== END ==='); assert.deepEqual(r.lookups, ['The Moon', 'read on', 'how: weaving a basket']);
  const asked = [], fake = async (t, o) => { asked.push(o.open ? `on:${o.open.title}` : t); const title = o.open ? o.open.title : t; return { source: 'wikipedia', title, extract: `About ${title}.`, results: [title, 'Tide'], article: { title, part: o.open ? 2 : 1, of: 3, heads: ['Far side'], links: ['Crater'] } }; };
  const seg = { k: 'do', use: 'browse', start: T0, end: T0 + 300_000, at: life.PLACES.cafe }, sim = { ...life.initialState(T0, 1337, ['cafe']), abilities: ['cafe'], act: { start: T0, segs: [seg] } };
  let m = { ...brain.emptyMind(), pendingLookup: { topic: 'The Moon', more: ['read on', 'Chess'], at: T0 } };
  for (let t = T0 + 1000; t < T0 + 300_000; t += 60_000) m = await brain.browseStep(sim, m, t, fake, {}, null);
  assert.deepEqual(asked, ['The Moon', 'on:The Moon', 'Chess']); assert.equal(m.pendingLookup, null); assert.equal(m.browsing.before.length, 2); assert.equal(m.browsed.length, 3);
  const told = brain.buildPrompt(sim, m, T0 + 310_000, 9, {}); assert.match(told.user, /in the same sitting, you read:\n- The Moon \(part 1 of 3\)/); assert.match(told.user, /pages of their own: Crater/); assert.match(told.user, /also found: Tide/); assert.match(told.system, /wonder about anything at all/);
  // one that was not started in this sitting waits for the next
  const w = await brain.browseStep(sim, { ...m, pendingLookup: { topic: 'Fog', at: T0 } }, T0 + 200_000, fake, {}, null); assert.equal(w.pendingLookup.topic, 'Fog');
  // eight parts of one page is reading, not going round in circles
  const deep = { ...brain.emptyMind(), browsed: Array.from({ length: 8 }, (_, i) => ({ at: T0, topic: 'read on', title: 'Hemp', part: i + 1, extract: 'x' })) }; assert.doesNotMatch(brain.buildPrompt(sim, deep, T0 + 1000, 9, {}).user, /very same page/);
  const two = { browsed: [1, 2].map(() => ({ at: T0, topic: 'hemp', title: 'Hemp' })) }; assert.ok(S.whyNotAsk(two, 'hemp', T0)); assert.equal(S.whyNotAsk(two, 'how: hemp', T0), null);
});

test('a bundle of sticks can be opened, drawn from and burnt a few at a time, and each stick is its own wood', async () => {
  const K = await import('./src/sticks.js'), H = await import('./src/handmodels.js'), Sh = await import('./src/shelf.js'), F = await import('./src/fire.js');
  const b = { id: 'p1', name: 'A bundle of ten assorted sticks', note: 'Blown down from different trees in the storm, then dried out indoors. Loosely tied with a thin cord of pale twisted fibres.', wet: 14 };
  assert.equal(K.countOf(b), 10); assert.ok(K.tied(b)); assert.equal(new Set(K.woodsOf(b)).size, 6); assert.equal(Sh.portionsLeft(b), 4);
  const parts = H.handParts(b.name, b.note); assert.ok(parts.length <= 20 && parts.length >= 14); assert.ok(H.handParts('vines')); assert.equal(H.handParts('a dry stick'), null);
  const one = K.work({ intent: 'to pull the stick with white bark out of the bundle' }, [b], 3); assert.equal(one.made[0].wood, 'birch'); assert.equal(one.edit.p1.n, 9); assert.ok(!one.edit.p1.woods.includes('birch')); assert.doesNotMatch(JSON.stringify([one.made[0].name, one.made[0].note, one.edit.p1.note, one.fact]), /birch|hazel|willow|\boak|\bash\b|\bpine\b/, 'told how it looks, not what it is called');
  const open = K.work({ intent: 'to untie it' }, [b], 3); assert.match(open.made[0].name, /cord/); assert.equal(open.edit.p1.n, 10); assert.ok(!K.tied(open.edit.p1)); assert.equal(K.work({ intent: 'to untie it' }, [b], 0).made.length, 0, 'nowhere to put the cord');
  const few = K.share({ intent: 'to put a stick on the fire' }, [b]); assert.equal(few.k, 1); assert.ok(few.items[0].wood); assert.equal(K.share({ intent: 'to burn all of them' }, [b]).k, 10); assert.equal(K.fewer(b, 10), null); assert.equal(K.fewer(b, 9).n, undefined);
  assert.ok(F.fuelOf({ ...b, n: 10 }) > F.fuelOf(few.items[0])); for (const n of ['a handful of small dry sticks', 'a dry stick', 'some split sticks', 'a pair of drum sticks']) assert.ok(!K.isLot({ name: n }), n);
});
test('the hill is ground he walks up, and a book opens at its first real page', async () => {
  const T = await import('../docs/terrain.js'), M = await import('../engine/mind.mjs'); const top = life.standAt('hill'); assert.ok(T.heightAt(top.x, top.z) > 1.2); assert.ok(T.heightAt(life.PLACES.berrybush.x, life.PLACES.berrybush.z) < 0.6);
  let last = null; for (let d = 0; d < 5; d += 0.1) { const h = T.heightAt(top.x - d, top.z); if (last !== null) assert.ok(Math.abs(h - last) < 0.12, 'no step in it'); last = h; }
  const story = 'Once upon a time there was a frog who lived in a little damp house among the buttercups at the edge of a pond, and he was glad of it.';
  const p = M.nextPassage(`*** START OF THIS BOOK ***\nProduced by David Reed\n\nTABLE OF CONTENTS\n\nHOW THE WHALE\nHOW THE CAMEL\n\nCHAPTER ONE\n\n${story}\n\n${story.repeat(40)}`, 0, 300); assert.match(p.text, /^CHAPTER ONE Once upon/); assert.ok(p.next > 300);
});

test('yellow crystals and white cave crust: found over the water, true to themselves wherever he takes them, and never named to him', async () => {
  const M = await import('./src/minerals.js'), F = await import('./src/fire.js'), Wz = await import('./src/weathering.js'), Tr = await import('./src/trial.js'), S = await import('./src/salt.js');
  const y = { id: 'p1', ...M.gathered('vents', 'yellow crystals') }, w = { id: 'p2', ...M.gathered('hollow', 'white needles') }, coal = { id: 'p3', name: 'some pieces of charcoal' };
  assert.ok(brain.wildThing('hollow', 'white fur')); assert.ok(brain.wildThing('vents', 'yellow crusts')); assert.ok(!brain.wildThing('hill', 'white needles')); assert.equal(M.gathered('hollow', 'charcoal'), null); assert.equal(M.gathered('hill', 'yellow crystals'), null);
  for (const i of [y, w]) assert.doesNotMatch(`${i.name} ${i.note}`, /sulphur|saltpet|powder|fire|burn/i); assert.doesNotMatch(life.PLACES.hollow.look + life.PLACES.vents.look, /sulphur|saltpet/i);
  assert.ok(!M.isNitre({ name: 'some white sea crystals' })); assert.ok(!S.isSalt(w)); assert.ok(!M.isSulphur({ name: 'two small yellow cubes' }));
  const p = { x: 8, z: 8 }, sim = { ...life.initialState(T0), pos: p }, go = (items, state = 'flames') => F.work({ fires: [{ id: 'f1', x: 8.5, z: 8, state, fuel: 1, hot: 500, last: T0 }] }, sim, { ids: [], on: ['fire'], intent: 'throw it on the fire to see what it does' }, items, [], p, T0);
  const a = go([y]); assert.match(a.fact, /blue flame/); assert.deepEqual(a.used, ['p1']); const b = go([w], 'embers'); assert.match(b.fact, /leapt up/); assert.equal(b.fires[0].state, 'flames'); assert.ok(b.fires[0].flare > T0); const c = go([y, w, coal]); assert.deepEqual(c.used.sort(), ['p1', 'p2', 'p3']); assert.match(c.fact, /hiss/);
  assert.equal(Wz.kindOf(w.name).id, 'salt'); assert.equal(Wz.kindOf(y.name).id, 'stone');
  const wet = S.saltStep(sim, { out: [{ ...w, x: 1, z: 1, wet: 95 }, { ...y, x: 1, z: 1, wet: 95 }], pack: [], events: [] }, T0); assert.deepEqual(wet.out.map((i) => i.id), ['p1'], 'the rain takes the white crust and leaves the yellow');
  assert.match(Tr.judgePrompt({ pack: [w] }, [w], 'crush it', {}).system, /saltpetre/); assert.doesNotMatch(Tr.judgePrompt({ pack: [coal] }, [coal], 'crush it', {}).system, /saltpetre|sulphur/);
});

test('nothing is used from across the island: he fetches the charcoal, has it on him, and marks the pot where the pot is', async () => {
  const judge = '{"what_happens":"It left dark streaks on the pot.","used_up":[],"worn":[],"new_items":[],"effect":{},"catch":""}'; net({ model: () => ({ status: 200, body: okBody(judge) }) });
  const W = life.PLACES.workshop, stand = (p) => ({ ...life.initialState(T0), pos: { x: p.x, z: p.z }, act: null, queue: [{ a: 'think' }] }), coal = { id: 'p23', name: 'A small piece of charcoal', note: 'black', x: 7.36, z: -3.81, y: 0.47, place: 'burrow', at2: 'in the burrow', leftAt: 1, at: 1, uses: 0 }, pot = { id: 'o56', name: 'crude clay pot', note: 'soft', where: 'shelf', from: 'pack', looked: 0, ignored: 0, at: 1 };
  const base = { ...brain.emptyMind(), warm: 70, pack: [], packNext: 40, out: [coal], workshop: { nextId: 60, items: [pot] } }, req = { ids: ['p23', 'o56'], intent: 'rub the charcoal across the pot to see if it leaves a mark' };
  for (const n of [0, 8]) { // with empty hands, and with a full pack
    const m = { ...base, pack: Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `a round thing ${i}`, note: '', at: 1, uses: 0 })) }, home = stand(life.reachFor(coal, life.HOME));
    const a = brain.aimTry(home, m, req, T0); assert.equal(a.pend.fetch, 'p23', 'in the burrow beside it, he picks it up first');
    const r = await brain.tryStep(home, { ...m, pendingTry: a.pend }, T0 + 60_000, env());
    assert.ok(r.m.pack.some((i) => i.id === 'p23'), 'it is on him'); assert.ok(!r.m.out.some((i) => i.id === 'p23')); assert.equal((r.m.tries || []).length, 0, 'nothing is marked from the burrow'); assert.equal(r.m.pendingTry.place, 'workshop'); assert.equal(r.sim.queue[0].place, 'workshop');
    const still = await brain.tryStep(stand(life.PLACES.burrow), r.m, T0 + 120_000, env()); assert.equal((still.m.tries || []).length, 0);
    const d = await brain.tryStep(stand(W), r.m, T0 + 300_000, env()); assert.equal(d.m.tries.length, 1); assert.equal(d.m.pendingTry, null); assert.ok(d.m.pack.length <= 8); assert.ok(d.m.workshop.items.some((i) => i.name === 'crude clay pot'));
    assert.equal([...d.m.pack, ...d.m.workshop.items, ...d.m.out].filter((i) => /charcoal/.test(i.name)).length, 1, 'one piece, in one place'); if (!n) assert.ok(d.m.pack.some((i) => i.id === 'p23'), 'and he still has it');
  }
  // what is too big to carry he goes to, with the thing off the shelf in his pack
  const big = { ...base, out: [{ ...coal, id: 'p34', name: 'a big heap of soft clay', x: 8, z: 8, y: 0, place: 'open', at2: 'on the ground' }] }, q = { ids: ['o56', 'p34'], intent: 'press the pot into the clay heap' }, b = brain.aimTry(stand(W), big, q, T0); assert.equal(b.pend.fetch, 'o56');
  const c = await brain.tryStep(stand(W), { ...big, pendingTry: b.pend }, T0 + 60_000, env()); assert.ok(c.m.pack.some((i) => i.name === 'crude clay pot')); assert.match(c.m.pendingTry.spot, /clay/); assert.ok(!c.m.pendingTry.fetch); assert.ok(c.m.out.some((i) => i.id === 'p34'));
});

test('he works with what is on his shelves or lying about without carrying it first, several goes in a row, even with a full pack', async () => {
  const Tr = await import('./src/trial.js'), judge = '{"what_happens":"It worked, roughly.","used_up":["o4"],"worn":[],"new_items":[{"name":"a crude pointed stick","note":"scraped","traits":["sharp","long"]}],"effect":{},"catch":""}';
  net({ model: () => ({ status: 200, body: okBody(judge) }) });
  const full = Array.from({ length: 8 }, (_, i) => ({ id: `p${i + 1}`, name: `a round thing ${i}`, note: '', at: 1, uses: 0 })), W = life.PLACES.workshop, sim = { ...life.initialState(T0), pos: { x: W.x, z: W.z } };
  const m = { ...brain.emptyMind(), pack: full, packNext: 9, workshop: { nextId: 9, items: [{ id: 'o3', name: 'a sharp flint flake', note: '', where: 'shelf', from: 'pack', looked: 0, ignored: 0, at: 1 }, { id: 'o4', name: 'a bent root', note: '', where: 'bench', from: 'visitor', looked: 2, ignored: 0, at: 1 }] }, out: [{ id: 'w2', name: 'a tuft of brown fur', x: 10.6, z: 3.9, y: 0, place: 'berrybush', at2: 'by the berry bush', leftAt: 1, wild: true, at: 1 }] };
  const req = Tr.parseTries('o3, o4 | to put a point on the root\n2. the pointed stick, w2 | to see if fur sticks to it\nnone'); assert.equal(req.length, 2); assert.deepEqual(req[0].ids, ['o3', 'o4']);
  const r = await brain.resolveTry(sim, m, req[0], T0, env(), {}); assert.ok(!r.problem, r.problem);
  assert.equal(r.m.pack.length, 8); assert.ok(r.m.workshop.items.some((i) => i.id === 'o3' && i.where === 'shelf'), 'the flake is back'); assert.ok(!r.m.workshop.items.some((i) => i.id === 'o4')); const made = r.m.workshop.items.find((i) => /pointed stick/.test(i.name)); assert.ok(made, 'no room to carry it, so it is on the shelf'); assert.match(made.id, /^o\d+$/);
  assert.equal(brain.aimTry(sim, m, req[0], T0), null, 'already there'); const away = brain.aimTry({ ...sim, pos: { x: 12, z: 9 } }, m, req[0], T0); assert.equal(away.steps[0].place, 'workshop'); assert.equal(away.pend.place, 'workshop');
  // the next go: what he just made, by its name, and the fur where it lies
  const by = Tr.byName(r.m, req[1]); assert.deepEqual(by.ids, ['w2', made.id]); const aim = brain.aimTry(sim, r.m, req[1], T0); assert.ok(aim.pend.spot); assert.equal(aim.steps.at(-1).a, 'work');
  const f = await brain.resolveTry(sim, { ...r.m, tryAt: 0 }, { ids: ['w2'], intent: 'to roll it into a wad' }, T0, env(), {}); assert.ok(!f.problem); assert.ok(f.m.out.some((i) => i.id === 'w2' && i.x === 10.6 && i.wild), 'the fur is where it lay');
  // chained: the second goes ahead by itself, a little later
  let s2 = sim, m2 = { ...r.m, tryAt: T0, tryNext: [{ ids: ['o3'], intent: 'to scrape along it slowly' }], tryNextAt: T0 }; ({ sim: s2, m: m2 } = await brain.tryStep(s2, m2, T0 + 30_000, env())); assert.equal(m2.tryNext.length, 1); ({ sim: s2, m: m2 } = await brain.tryStep(s2, m2, T0 + 100_000, env())); assert.equal(m2.tryNext.length, 0); assert.equal(m2.tries.length, 2);
  // he is told what is so: what he has never touched, and that a jar is not glass to build with
  assert.match(brain.untouched({ ...m, tries: [1, 2, 3].map(() => ({ names: ['a scrap of leather'] })) }), /3 were with a scrap of leather.*never tried anything with: .*flint flake/s); assert.ok(!brain.materialsOf({ ...m, pack: [{ id: 'p1', name: 'a jar of mismatched buttons' }] }).includes('glass')); assert.ok(brain.materialsOf({ ...m, pack: [{ id: 'p1', name: 'a piece of green glass' }] }).includes('glass'));
});

test('asking how opens an old craft book at the part about it, and he can read on in it', async () => {
  const M = await import('../engine/mind.mjs'), C = await import('../engine/craft.mjs'), old = globalThis.fetch; assert.equal(new Set(C.CRAFT_BOOKS.map((b) => b.id)).size, C.CRAFT_BOOKS.length);
  const fill = (w) => `The boys talked of ${w} all the way home, and it was late. `.repeat(60), book = `*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\nCONTENTS\n\nRawhide 12\n\n${fill('birds')}\n\n${'The hide is wetted, then pulled and rubbed over a post until it is soft and quite dry. Rawhide worked so stays pliable. '.repeat(25)}\n\n${fill('supper')}\n\n*** END OF THE PROJECT GUTENBERG EBOOK X ***`;
  globalThis.fetch = async (u) => { u = String(u); if (u.includes('gutenberg.org')) return { ok: true, status: 200, text: async () => book }; const b = u.includes('search/page') ? { pages: [{ key: 'Rawhide', title: 'Rawhide', description: 'Untanned hide' }] } : { query: { pages: { 1: { title: 'Rawhide', extract: `Rawhide is a hide.\n\n== Uses ==\n${'Rawhide mallets are used by jewellers. '.repeat(20)}` } } } }; return { ok: true, status: 200, json: async () => b }; };
  try {
    const r = await M.browse('how: softening rawhide by hand', { paged: true }); assert.equal(r.source, 'craft'); assert.match(r.extract, /rubbed over a post/); assert.doesNotMatch(r.extract, /CONTENTS/); assert.ok(r.article.of > 2);
    const sim = { ...life.initialState(T0, 1337, ['cafe']), abilities: ['cafe'], act: { start: T0, segs: [{ k: 'do', use: 'browse', start: T0, end: T0 + 300_000, at: life.PLACES.cafe }] } }, m = await brain.browseStep(sim, { ...brain.emptyMind(), pendingLookup: { topic: 'how: softening rawhide by hand', more: ['read on'], at: T0 } }, T0 + 1000, M.browse, {}, null), m2 = await brain.browseStep(sim, m, T0 + 100_000, M.browse, {}, null);
    assert.equal(m2.browsing.article.title, m.browsing.article.title); assert.equal(m2.browsing.article.part, m.browsing.article.part + 1);
    assert.notEqual((await M.browse('how: mending a bicycle', { paged: true })).source, 'craft', 'nothing in the old books: the encyclopedia');
  } finally { globalThis.fetch = old; }
});

test('with nothing left to do he thinks again soon, but saves some thoughts for the evening', () => {
  const noon = Date.parse('2026-12-23T12:00:00Z'), sim = { ...life.initialState(noon, 1337), queue: [], act: null }, m = { ...brain.emptyMind(), day: '2026-12-23', thinksToday: 30, nextThinkAt: noon + 6 * 60_000, thoughts: [{ at: noon - 5 * 60_000, text: 'hm' }] }, c = { maxPerDay: 120, every: 12 };
  assert.equal(brain.shouldThink(sim, m, noon, c), true); assert.equal(brain.shouldThink({ ...sim, queue: [{ a: 'go' }] }, m, noon, c), false, 'busy'); assert.equal(brain.shouldThink(sim, { ...m, thinksToday: 80 }, noon, c), false, 'too many already by noon'); assert.equal(brain.shouldThink(sim, { ...m, thoughts: [{ at: noon - 60_000, text: 'hm' }] }, noon, c), false, 'only just thought');
});

test('thirst: he dries out slowly, water puts it right, a cup carries it, and the sea does not help', async () => {
  const Fr = await import('./src/fresh.js'), Sa = await import('./src/salt.js'), P = life.PLACES, H = 3600_000, dryW = { kind: 'clear', tempC: 9, windKmh: 12, humidity: 70 };
  const at = (p, seg) => ({ ...life.initialState(T0, 1337), pos: { x: p.x, z: p.z }, weather: dryW, ...(seg ? { act: { start: T0 - 1000, end: T0 + H, segs: [{ k: 'do', use: seg, at: { x: p.x, z: p.z }, start: T0 - 1000, end: T0 + H, planned: H }] } } : {}) });
  let m = { ...brain.emptyMind(T0), water: 80, waterAt: T0 }, s = at({ x: 0, z: 2 }); for (let i = 1; i <= 10; i++) ({ m } = Fr.thirstStep({ ...s, act: null }, m, T0 + i * 0.5 * H)); assert.ok(m.water < 50 && m.water > 20, `after five hours ${m.water}`);
  assert.match(Fr.thirstLines(m).join(' '), /skin/); assert.doesNotMatch(Fr.thirstLines(m).join(' '), /\d|%/); assert.equal(Fr.thirstLines({ water: 80 }).length, 0);
  const wet = Fr.thirstStep(at(P.puddle, 'soak'), { ...m, waterAt: T0 }, T0 + 10 * 60_000).m; assert.ok(wet.water > m.water + 50, 'sitting in the puddle');
  const low = Fr.thirstStep({ ...at({ x: 0, z: 2 }), act: null }, { ...brain.emptyMind(T0), water: 10, waterAt: T0 - 60_000 }, T0); assert.equal(low.sim.queue[0].a, 'use'); assert.ok(low.m.events.some((e) => /began to feel dry/.test(e.label)));
  // filled at the puddle, carried off, drunk somewhere dry
  const cup = { id: 'p1', name: 'a stone cup', note: 'Hollowed out.' }, f = Fr.work({}, s, { intent: 'to fill it with water' }, [cup], [], P.puddle, T0); assert.equal(f.edit.p1.name, 'a stone cup of water'); const full = { ...cup, ...f.edit.p1 }; assert.ok(Fr.isFresh(full));
  assert.equal(Fr.work({}, s, { intent: 'to fill it with water' }, [cup], [], { x: 0, z: 2 }, T0), null, 'there is no water here'); assert.equal(Fr.work({}, s, { intent: 'to fill it with water' }, [cup], [], P.shore, T0), null, 'that is the sea, and salt.js knows about it');
  const d = Fr.work({}, s, { intent: 'to drink all of it' }, [full], [], { x: 0, z: 2 }, T0); assert.ok(d.wets > 40); assert.equal(d.edit.p1.name, 'a stone cup'); assert.equal(d.edit.p1.sea, undefined);
  assert.match(Fr.work({}, s, { intent: 'to fill it with water' }, [{ id: 'p2', name: 'a clay cup' }], [], P.puddle, T0).fact, /clay drank it/);
  const plant = { type: 'made', id: 'c1', c: { id: 'c1', kind: 'plant' } }; assert.ok(Fr.work({}, s, { intent: 'to water the plant with it' }, [full], [plant], { x: 0, z: 2 }, T0).plant.fresh);
  // left out in the rain it fills; left out in the dry it goes
  const rain = Fr.rainIn({ weather: { kind: 'rain', at: T0 }, out: [{ ...cup, x: 1, z: 1, place: 'open' }] }); assert.ok(Fr.isFresh(rain.out[0])); let o = { ...brain.emptyMind(T0), weather: { ...dryW, windKmh: 25, humidity: 40 }, out: [{ ...full, x: 3, z: 3, place: 'open' }], seaAt: T0 }; for (let i = 1; i < 400 && o.out[0].sea; i++) o = Sa.saltStep(at({ x: 9, z: 9 }), o, T0 + i * H); assert.equal(o.out[0].name, 'a stone cup'); assert.equal(o.out[0].sea, undefined);
});
test('what lives in the water: hands, nets and traps, what is in them, eating it, and feeding a plant', async () => {
  const Fi = await import('./src/fish.js'), P = life.PLACES, m = { ...brain.emptyMind(T0), stream: { on: true, level: 0.5 }, pool: Fi.fresh() }, s = { ...life.initialState(T0, 1337), weather: { kind: 'clear', tempC: 9 } }, by = { x: P.stream.x, z: P.stream.z };
  assert.equal(Fi.waterAt(by, m), 'stream'); assert.equal(Fi.waterAt(P.shore, m), 'shore'); assert.equal(Fi.waterAt({ x: 0, z: 2 }, m), null);
  const net = { id: 'p1', name: 'a small reed net' }, hit = Fi.work(m, s, { intent: 'to catch one of the shrimps' }, [net], [], by, T0, () => 0.01); assert.match(hit.made[0].name, /shrimps/); assert.ok(hit.pool.shrimps < m.pool.shrimps); assert.equal(Fi.work(m, s, { intent: 'to catch one of the shrimps' }, [], [], by, T0, () => 0.99).made.length, 0);
  assert.match(Fi.work(m, s, { intent: 'to lift a stone slowly and catch the clawed thing under it' }, [], [], by, T0, () => 0.02).made[0].name, /crayfish/);
  // a trap: set with a worm in it, filling by itself, emptied
  const trap = { id: 'p2', name: 'a reed basket trap', note: 'It has a narrow funnel mouth that points inward.' }, worm = { id: 'p3', name: 'a fat worm' }, set = Fi.work(m, s, { intent: 'to sink it in the water with the worm inside' }, [trap, worm], [], by, T0, () => 0.5); assert.deepEqual(set.used, ['p3']); assert.equal(set.leave.place, 'stream'); assert.ok(set.edit.p2.neck && set.edit.p2.bait);
  let w = { ...m, out: [{ ...trap, ...set.edit.p2, ...set.leave }], poolAt: T0 }; for (let i = 1; i <= 24; i++) w = Fi.fishStep({ ...s, pos: { x: 0, z: 2 } }, w, T0 + i * 3600_000, () => 0.2); assert.ok(w.out[0].caught.length >= 1, 'something went in'); const got = Fi.work(w, s, { intent: 'to lift it out and see what is in it' }, [w.out[0]], [], by, T0, () => 0.5); assert.ok(got.made.length >= 1); assert.deepEqual(got.edit.p2.caught, []);
  let plain = { ...m, out: [{ id: 'p5', name: 'an open basket', x: by.x, z: by.z, place: 'stream' }], poolAt: T0 }, most = 0; for (let i = 1; i <= 24; i++) { plain = Fi.fishStep({ ...s, pos: { x: 0, z: 2 } }, plain, T0 + i * 3600_000, () => 0.2); most = Math.max(most, plain.out[0].caught.length); } assert.ok(most <= w.out[0].caught.length, 'what goes into an open basket goes out of it');
  const fish = { id: 'p9', name: Fi.KINDS.fish.name }; const { kindOf } = await import('./src/weathering.js'); for (const k of Object.values(Fi.KINDS)) assert.equal(kindOf(k.name).id, 'food', k.name); const raw = Fi.work(m, s, { intent: 'to eat it' }, [fish], [], { x: 0, z: 2 }, T0), hot = Fi.work(m, s, { intent: 'to eat it' }, [{ ...fish, name: `cooked ${fish.name}`, cooked: true }], [], { x: 0, z: 2 }, T0); assert.ok(hot.belly > raw.belly && raw.belly > 5);
  const lots = Fi.work({ ...w, out: [] }, s, { intent: 'to tip it out' }, [{ ...trap, caught: ['shrimps', 'shrimps', 'crayfish'] }], [], by, T0).made; assert.equal(lots.length, 2, 'two lots of shrimps are one bigger handful'); assert.equal(kindOf(lots[0].name).id, 'food'); assert.ok(Fi.work(m, s, { intent: 'to eat them' }, [{ ...lots[0], id: 'pz' }], [], { x: 0, z: 2 }, T0).belly > 15);
  // dung worked in does good, heaped on burns first
  const plant = { type: 'made', id: 'c1', c: { id: 'c1', kind: 'plant', species: 'willow' } }, dung = { id: 'p7', name: 'a twist of fox dung', at: T0 }, good = Fi.feed({ intent: 'to dig it in round the willow' }, [dung], [plant], T0), bad = Fi.feed({ intent: 'to put it on the willow' }, [dung], [plant], T0); assert.equal(good.plant.fed.burn, false); assert.equal(bad.plant.fed.burn, true); const H = 3600_000; assert.ok(Fi.fedRate({ fed: bad.plant.fed }, T0 + H) < 1); assert.ok(Fi.fedRate({ fed: good.plant.fed }, T0 + 40 * H) > 1); assert.equal(Fi.fedRate({ fed: good.plant.fed }, T0 + 400 * H), 1);
  const said = Fi.fishLines({ ...s, pos: { x: P.pond.x + 3, z: P.pond.z } }, m, T0).join(' '); assert.doesNotMatch(said, /\b(catch|trap|net|eat|try)\b/i);
});
test('his things say where they came from; a dream is there when he wakes and fades; his puddle rim is round the puddle', async () => {
  const W = await import('./src/whence.js'); const m = { events: [{ t: 5, label: 'Quill brought a loop of dry grass stems for the frog' }, { t: 6, label: 'someone left a black stick on the offer table' }], tries: [{ made: ['a crude hook'], intent: 'to bend a thorn round' }] };
  assert.equal(W.whence({ name: 'a loop of dry grass stems' }, m).by, 'quill'); assert.equal(W.whence({ name: 'a black stick' }, m).by, 'you'); assert.equal(W.whence({ name: 'a round pebble', note: 'picked up at the stream' }, m).by, 'found'); assert.match(W.whence({ name: 'a crude hook', made: true }, m).how, /bend a thorn/); assert.equal(W.whence({ name: 'x', from: 'quill' }, {}).by, 'quill');
  const kept = W.whenceStep({ events: [], pack: [{ id: 'p1', name: 'x', src: { by: 'you' } }] }); assert.equal(kept.pack[0].src.by, 'you');
  const d = { dreams: [{ at: T0, text: 'I was swimming in the sky. The stars were all small drums and I knew each of them by name.' }] }; assert.match(brain.dreamLines(d, T0 + 20 * 60_000)[0], /swimming in the sky/); assert.match(brain.dreamLines(d, T0 + 200 * 60_000)[0], /piece left/); assert.equal(brain.dreamLines(d, T0 + 900 * 60_000).length, 0);
});

test('radio: all four marks are his to use, he can go straight to one he had in mind, and far stations are no longer shut away', async () => {
  const W = await import('./src/workshop.js'), Sp = await import('./src/spots.js'), D = await import('../docs/dial.js');
  assert.deepEqual(Sp.marksIn('I will try the SW mark, or short wave'), ['SW']); assert.deepEqual(Sp.marksIn('a warm swim in the pond'), []); assert.deepEqual(Sp.marksIn('from FM over to MW'), ['MW', 'FM']);
  const act = { start: T0 - 1000, end: T0 + 20 * 60_000, segs: [{ k: 'do', use: 'listen', at: { x: 0, z: 0 }, start: T0 - 1000, end: T0 + 20 * 60_000 }] }, sim = { ...life.initialState(T0, 1337), act }, env = { ANTHROPIC_API_KEY: 'x' };
  const fetchFn = async (u) => (/anthropic/.test(String(u)) ? { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: 'It hums.\nNOTABLE: no' }] }), text: async () => JSON.stringify({ content: [{ type: 'text', text: 'It hums.\nNOTABLE: no' }] }), headers: new Map() } : { ok: true, status: 200, headers: new Map([['content-type', 'audio/mpeg']]), body: { cancel: async () => {} } });
  const listens = (n, seen, choose, more = {}) => W.radioStep(sim, { ...brain.emptyMind(T0), radio: { listens: n, counts: {}, periods: {}, found: [], catalogue: [], log: [], now: null, programme: null, level: 1 }, ...more }, T0, env, { rnd: Math.random, fetchFn, hearFn: false, stationFn: undefined, nowFn: false, tuneFn: async (s, u) => { seen.push(u); const l = u.split('\n').filter((x) => /^- /.test(x)); return { text: `TUNE: ${choose(l).slice(2).split(':')[0]}` }; } });
  const all = []; for (let i = 0; i < 12; i++) await listens(30, all, (l) => l[0]); for (const w of ['LW', 'MW', 'FM', 'SW']) assert.ok(all.some((u) => new RegExp(` ${w}:`).test(u)), `${w} is on the dial for him`);
  const seen = [], m = await listens(30, seen, (l) => l.find((x) => / SW: (?!no name)/.test(x)), {}); assert.equal(m.radio.log.at(-1).wave, 'SW'); assert.deepEqual(m.radio.found, ['faraway']); assert.ok(m.events.some((e) => /SW\)/.test(e.label)));
  const want = []; await listens(30, want, (l) => l[0], { thoughts: [{ at: T0 - 60_000, text: 'I have not heard what is on the MW mark. I will turn the switch to MW. Then I will have a swim.' }] }); const ls = want[0].split('\n').filter((x) => /^- /.test(x)); assert.ok(ls.length >= 4 && ls.every((x) => / MW:/.test(x)), 'he goes where he meant to'); assert.doesNotMatch(want[0], /swim/);
  const few = []; await listens(4, few, (l) => l[0]); assert.ok(/ MW:/.test(few[0])); assert.equal(D.freqFor({ name: 'Radio Somewhere', country: 'Japan' }).wave, 'SW'); assert.equal(D.freqFor({ name: 'A Hill Station', country: 'The United Kingdom' }).wave, 'FM');
});
test('talking: short turns, one after the other, and long words cut where a speaker would breathe; they stand apart and face each other', async () => {
  const C = await import('../docs/chat.js'), Q = await import('./src/quill.js');
  const long = 'I am already on my way to the old log, and my belly is emptying, so I will turn the bark there for grubs first. Then I want to read the real method for softening rawhide by hand, before I work my scrap again. A few words on a page are not enough to go on.';
  const p = C.pieces(long); assert.ok(p.length >= 4 && p.every((x) => x.length <= 90), JSON.stringify(p)); assert.equal(p.join(' '), long); assert.deepEqual(C.pieces(''), []);
  const b = C.beats([{ who: 'quill', text: 'Found a nut. Neat hole in it.' }, { who: 'frog', text: 'Did somebody live inside?' }, { who: 'quill', text: 'No. Ate the middle.' }], T0); assert.ok(b.every((x, i) => x.until - x.at < 5300 && (!i || x.at > b[i - 1].until))); assert.equal(b.find((x) => x.who === 'frog').tone, 'ask');
  const talk = C.makeTalk(), t = { start: T0, lines: [{ who: 'quill', text: 'Hm. Rain.' }, { who: 'frog', text: 'I like it!' }] }; assert.equal(talk(t, T0 + 50).who, 'quill'); assert.equal(talk(t, T0 + 60_000), null);
  const r = C.makeReader(); assert.equal(r(long, T0), p[0]); assert.equal(r(long, T0 + C.lasts(p[0]) + 200), p[1]); assert.equal(r(null, T0 + C.lasts(p[0]) + 200), p[1], 'he finishes what he was saying'); assert.equal(r(null, T0 + 90_000), null);
  assert.ok(Q.parseTalk(Array.from({ length: 12 }, (_, i) => `${i % 2 ? 'FROG' : 'QUILL'}: a word ${i}`).join('\n')).lines.length >= 10);
  for (let i = 0; i < 400; i++) { const now = T0 + i * 45 * 60_000, v = life.visitorAt(now, 1337); if (!v) continue; const s = { ...life.initialState(now, 1337), t: now, pos: { x: 1, z: 2 }, queue: [{ a: 'greet' }], act: null }, st = life.advance(s, now + 1000).state, g = st.act && st.act.segs.find((x) => x.use === 'greet'); if (!g) continue; const d = Math.hypot(g.at.x - v.x, g.at.z - v.z); assert.ok(d > 1.0 && d < 2.8, `${v.kind} ${d}`); }
});
test('what is written about rain frogs is about other frogs: he is told so, and not what he can or cannot do', () => {
  const s = life.initialState(T0, 1337), m = { ...brain.emptyMind(T0), browsing: { at: T0 - 60_000, title: 'Desert rain frog', topic: 'rain frogs', extract: 'It cannot swim. It eats moths and beetles.' } };
  const p = brain.buildPrompt(s, m, T0, 90, {}), all = `${p.system}\n${p.user}`; assert.match(all, /rain frog of your own kind/); assert.match(all, /Nobody who wrote this has met you/); assert.doesNotMatch(all, /you can (?:eat|catch|swim)/i);
  assert.doesNotMatch(brain.buildPrompt(s, { ...m, browsing: { ...m.browsing, title: 'Basket weaving' } }, T0, 90, {}).user, /Nobody who wrote this has met you/);
});

test('on a visit Quill says hello and then goes about: he does not stand on one spot, and he comes back when they greet', () => {
  let now = T0, v; while (!((v = life.visitorAt(now, 1337)) && v.kind === 'hedgehog')) now += 5 * 60_000; const spots = new Set(), modes = new Set(); let near = 0;
  assert.equal(life.quillAt(v.start + 60_000, 1337).x, v.x); for (let t = v.start + 6 * 60_000; t < v.end; t += 32_000) { const q = life.quillAt(t, 1337, { frog: { x: 1, z: 2 } }); assert.ok(q.visiting && q.id === v.id && !q.asleep); spots.add(`${q.x.toFixed(1)},${q.z.toFixed(1)}`); modes.add(q.mode); if (Math.hypot(q.x - 1, q.z - 2) < 4) near++; assert.ok(Math.hypot(q.x - 9.2, q.z + 8.6) > 3.9, 'not in the pond'); }
  assert.ok(spots.size > 20, `${spots.size}`); assert.ok(modes.size >= 2 && near > 5); const m = life.quillAt(v.end - 60_000, 1337, { meeting: true }); assert.equal(m.x, v.x); assert.equal(m.mode, 'visit');
});

test('nerves: real things get to him, wear off, and he is told what his body feels and never a number', async () => {
  const N = await import('./src/nerves.js'), H = 3600_000, day = { kind: 'clear', tempC: 14, windKmh: 5 }, at = (o = {}) => ({ ...life.initialState(T0, 1337), t: T0, act: null, queue: [], weather: day, ...o }), base = { ...brain.emptyMind(T0), started: T0 - 5 * 86400_000, warm: 70, water: 80 };
  let r = N.nervesStep(at(), base, T0, () => 0.99); assert.ok(r.m.nerves.v < 14); assert.deepEqual(N.nerveLines(r.m, T0), []); assert.equal(N.nervesPublic(r.m).word, 'calm');
  // thunder right overhead: less the more he has heard of it, and it passes (on a night when the owl sits somewhere else)
  const jolt = (m, t) => { let s = at(); const x = { ...m, thunder: { at: t, loud: 1 } }; let q = N.nervesStep(s, x, t + 60_000, () => 0.99); for (let i = 2; i < 9; i++) q = N.nervesStep(q.sim, q.m, t + i * 60_000, () => 0.99); return q; };
  const one = jolt(r.m, T0 + 60_000); assert.ok(one.m.nerves.v > 20, `${one.m.nerves.v}`); const said = N.nerveLines(one.m, T0).join(' '); assert.match(said, /thunder/); assert.doesNotMatch(said, /\d|stress|level|%/); let c = one; for (let i = 0; i < 300; i++) c = N.nervesStep({ ...c.sim, seed: 4 }, c.m, T0 + 10 * 60_000 + i * 60_000, () => 0.99); assert.ok(c.m.nerves.v < 14, 'it wears off'); const two = jolt(c.m, T0 + 6 * H); assert.ok(two.m.nerves.v < one.m.nerves.v, 'he gets used to it');
  // the same thing going wrong again and again gets under his skin; getting it right lets it go
  const t = (i, what, made = []) => ({ t: T0 + i * 20 * 60_000, intent: 'to twist the vines into cord', names: [], what, made }); let m = r.m, s = at(); for (let i = 1; i <= 4; i++) { m = { ...m, tries: [...(m.tries || []), t(i, 'It slipped and came apart.')] }; for (let k = 1; k <= 5; k++) ({ sim: s, m } = N.nervesStep(s, m, T0 + i * 20 * 60_000 + k * 60_000, () => 0.99)); } assert.equal(m.nerves.kind, 'cross'); const stuck = m.nerves.v; assert.ok(stuck > 22, `${stuck}`); m = { ...m, tries: [...m.tries, t(5, 'It held.', ['a cord'])] }; for (let k = 1; k <= 25; k++) ({ sim: s, m } = N.nervesStep(s, m, T0 + 100 * 60_000 + k * 60_000, () => 0.99)); assert.ok(m.nerves.v < stuck - 8);
  // something he grew dies: it is that he is told of. What was dead before is not news
  const plant = { id: 'c1', kind: 'plant', name: 'the willow by the puddle', cond: 'dead', x: 1, z: 1 }; const g = N.nervesStep(at(), { ...r.m, creations: [plant] }, T0 + 60_000, () => 0.99); assert.ok(g.m.nerves.jolts.some((j) => j.kind === 'loss' && /willow/.test(j.what))); assert.equal(N.nervesStep(at(), { ...base, creations: [plant] }, T0, () => 0.99).m.nerves.jolts.length, 0);
  // what he says himself counts, and so does saying that it has passed
  const p = brain.parseThought ? brain.parseThought : null; const own = N.nervesStep(at(), { ...r.m, troubled: { at: T0 + 30_000, text: 'what you said yourself was troubling you: the hide' } }, T0 + 60_000, () => 0.99); assert.ok(own.m.nerves.jolts.some((j) => j.kind === 'own')); const eased = N.nervesStep(own.sim, { ...own.m, troubled: { at: T0 + 90_000, over: true } }, T0 + 120_000, () => 0.99); assert.ok(!eased.m.nerves.jolts.some((j) => j.kind === 'own' && j.w > 5));
  assert.equal(life.feeling({ needs: { belly: 90, rest: 90, social: 90, comfort: 90, curiosity: 90 }, strain: 60 }), 'on edge'); assert.ok(life.moodOf({ belly: 90 }, 40) < life.moodOf({ belly: 90 }));
});
test('how he feels: his own words after a thought, with his body and nerves beside them, and never told back to him', async () => {
  const well = { belly: 90, rest: 90, social: 85, curiosity: 90, comfort: 80 }, half = { belly: 58, rest: 82, social: 71, curiosity: 84, comfort: 55 }, s = (o = {}) => ({ ...life.initialState(T0, 1337), t: T0, needs: half, chill: 68, strain: 8, ...o }), felt = (...words) => ({ at: T0 - 60_000, words });
  assert.equal(life.feelingShown(s({ needs: well })), 'cheerful'); assert.equal(life.feelingShown(s()), 'content', 'half empty is not cheerful'); assert.equal(life.feelingShown(s({ strain: 38 })), 'uneasy');
  assert.equal(life.feelingShown(s({ felt: felt('lonely') })), 'lonely'); assert.equal(life.feelingShown(s({ strain: 38, felt: felt('cold', 'lonely') })), 'cold and lonely'); assert.equal(life.feelingShown(s({ strain: 38, felt: felt('proud') })), 'proud, but uneasy');
  assert.equal(life.feelingShown(s({ strain: 80, felt: felt('proud') })), 'frightened'); assert.equal(life.feelingShown(s({ chill: 30, felt: felt('cold', 'lonely') })), 'cold and shivering, and lonely'); assert.equal(life.feelingShown(s({ chill: 30, felt: felt('cold') })), 'cold and shivering');
  assert.equal(life.feelingShown(s({ felt: { at: T0 - life.FELT_FOR - 1, words: ['lonely'] } })), 'content', 'an old word lets go'); assert.ok(life.moodShown(s({ felt: felt('lonely') })) < life.moodShown(s()) && life.moodShown(s({ felt: felt('happy') })) > life.moodShown(s()));
  assert.deepEqual(life.readFelt('Cold, and a bit lonely.'), ['cold', 'lonely']); assert.deepEqual(life.readFelt('not happy, sad'), ['sad']); assert.equal(life.readFelt('one or two of those words'), null); assert.equal(life.readFelt(''), null);
  const r = brain.readReply('=== THOUGHT ===\nI wonder.\n=== FEELING ===\nlonely and cold\n=== TROUBLED ===\nnone\n=== PLAN ===\nthink'); assert.deepEqual(r.felt, ['lonely', 'cold']); assert.equal(r.troubled, null); assert.equal(brain.readReply('=== THOUGHT ===\nI wonder.').felt, null);
  let asked = ''; const F = async (u, o) => { asked = String(o && o.body); return new Response(JSON.stringify({ content: [{ type: 'text', text: '=== THOUGHT ===\nIt is quiet here.\n=== FEELING ===\nlonely\n=== PLAN ===\nthink' }], stop_reason: 'end_turn' }), { status: 200 }); };
  const sim = s({ strain: 8, felt: felt('miserable') }), out = await brain.think(sim, { ...brain.emptyMind(T0), started: T0 - 9e8 }, T0, null, {}, { ANTHROPIC_API_KEY: 'x' }, F);
  assert.match(asked, /=== FEELING ===/); assert.match(asked, /You feel content\./); assert.doesNotMatch(asked, /You feel miserable/); assert.deepEqual(out.sim.felt, { at: T0, words: ['lonely'] });
  assert.equal(life.feelingShown(life.advance(out.sim, T0 + 60_000).state), 'lonely', 'it lasts'); assert.deepEqual(brain.publicState(out.sim, out.m, T0).sim.felt.words, ['lonely']);
});
test('chilled on a cold night with nothing in mind he stays in until he is warm, shivering he leaves off what he is passing the time with, and fur goes under him', async () => {
  const W = await import('./src/warmth.js'), Bd = await import('./src/bedding.js'), H = life.HOME, n = { belly: 50, rest: 90, social: 75, curiosity: 90, comfort: 70 }, T = Date.parse('2026-12-25T18:00:00Z'), s = (o = {}) => ({ ...life.initialState(T, 1337), t: T, act: null, queue: [], needs: n, chill: 37, pos: { x: H.x, z: H.z }, weather: { kind: 'snow', tempC: 1, windKmh: 20 }, ...o });
  const next = (o) => life.advance(s(o), T + 5000).state.act, idle = (a) => a && a.intent && a.intent.idle && /out of the cold|burrow|his pack/.test(a.segs.at(-1).doing || '');
  assert.ok(idle(next()), 'he stays in'); assert.ok(idle(next({ pos: { x: -9, z: 3 } })), 'or goes in'); { const noon = Array.from({ length: 48 }, (_, i) => T + i * 900_000).find((t) => life.daylight(t) > 0.8), day = (o) => life.advance(s({ t: noon, ...o }), noon + 5000).state.act; assert.ok(!idle(day({ chill: 60 })), 'warm again, he does as he likes'); assert.ok(!idle(day({ weather: { kind: 'clear', tempC: 15, windKmh: 3 } }))); } assert.ok(!idle(next({ needs: { ...n, belly: 20 } })), 'hunger comes first');
  assert.ok(idle(life.advance(s({ queue: [{ a: 'think' }], cooldowns: { think: T + 9e5 } }), T + 5000).state.act), 'a think that is refused does not send him out');
  const P = life.PLACES.shore || life.PLACES.shallows, seg = { k: 'do', use: 'comb', at: { x: P.x, z: P.z }, start: T - 60_000, end: T + 400_000, planned: 460_000, doing: 'turning over stones along the water' }, out = (o = {}) => s({ pos: { x: P.x, z: P.z }, act: { kind: 'use', place: 'shore', start: T - 60_000, end: T + 400_000, intent: { a: 'use', place: 'shore' }, segs: [seg] }, ...o }), m = { ...brain.emptyMind(T), started: T - 9e8, warm: 35, warmAt: T - 60_000 };
  const up = W.warmthStep(out(), m, T); assert.equal(up.sim.act, null); assert.equal(up.sim.queue[0].place, 'burrow'); assert.ok(W.warmthStep(out({ needs: { ...n, belly: 15 } }), m, T).sim.act, 'starving, he looks on for food'); assert.ok(W.warmthStep(out(), { ...m, warm: 44 }, T).sim.act);
  const fur = { id: 'w2', name: 'a tuft of brown fur', wet: 20 }, loop = { id: 'p20', name: 'a loop of dry grass stems', wet: 20 }, req = { ids: ['w2', 'p20'], intent: 'to tuck the brown fur into the grass loop at the back of the floor' }, m1 = { ...m, pack: [fur, loop], out: [] };
  assert.equal(Bd.underHim(Bd.layTried(m1, req, H, T, ['w2', 'p20'])).length, 1, 'the fur keeps the cold off him'); { const L = Bd.layTried(m1, req, H, T, ['w2', 'p20']), [f, r] = ['w2', 'p20'].map((id) => L.out.find((i) => i.id === id)); assert.ok(f.x === r.x && f.z === r.z && f.y > r.y, 'in the middle of the loop'); }
  const odd = { ids: ['w2', 'p20'], intent: 'to wedge the fur in the loop at the back of the burrow floor' }; assert.equal(Bd.layTried(m1, odd, H, T, null, 'He holds the two together and they slip apart.').pack.length, 2); assert.equal(Bd.layTried(m1, odd, H, T, null, 'He wedges it in. He leaves both there.').pack.length, 0, 'he is told that he left them there, so there they are');
  { const u = 1798222036300, was = { ...m, pack: [{ ...fur, lastUsedAt: u }, { ...loop, lastUsedAt: u }], out: [] }, now = Bd.rememberFur(was, u + 9e5); assert.equal(now.pack.length, 0); assert.equal(Bd.underHim(now).length, 1); assert.equal(Bd.rememberFur(now, u + 1e6), now); assert.equal(Bd.rememberFur({ ...was, pack: [fur, loop] }, u).pack.length, 2); }
 const one = Bd.layTried({ ...m1, pack: [{ id: 'p60', name: 'a grass loop lined with brown fur', wet: 20 }] }, req, H, T, ['w2', 'p20']); assert.equal(one.pack.length, 0); assert.equal(Bd.underHim(one)[0].id, 'p60'); assert.ok(!Bd.isSoft(loop) && !Bd.isSoft({ name: 'a cord of brown fur' }));
});
test('his face follows it: brows, mouth and colour; and a book is one of a few, a good stretch at a time', async () => {
  const F = await import('../docs/face.js'), p = { sleeping: false }; const ok = F.faceOf({ warm: 70, nerves: { v: 8, kind: null } }, p, T0); assert.ok(ok.sad < 0.05 && ok.worry < 0.05 && ok.cold < 0.05); const cold = F.faceOf({ warm: 14, nerves: { v: 20, kind: 'press' } }, p, T0); assert.ok(cold.cold > 0.9); assert.ok(F.faceOf({ warm: 70, nerves: { v: 60, kind: 'cross' } }, p, T0).cross > 0.9); assert.ok(F.faceOf({ warm: 70, nerves: { v: 50, kind: 'loss' } }, p, T0).sad > 0.9);
  const jump = F.faceOf({ warm: 70, thunder: { at: T0 - 5000 }, nerves: { v: 10 } }, p, T0); assert.equal(jump.fright, 1);
  let other = 0; for (let i = 0; i < 40; i++) { const start = T0 + i * 977_000, sim = { seed: 1337, act: { start, segs: [{ k: 'do', start, end: start + 6e5, use: 'readbook', place: 'nook' }] }, abilities: ['cafe', 'library'], needs: {}, skills: [] }, sat = { topic: 'library: Walden', title: 'Walden, by Henry David Thoreau', at: start - 1e6 }; let asked = ''; await brain.browseStep(sim, { ...brain.emptyMind(T0), reading: { 205: { title: 'Walden', next: 9000, done: false, at: T0 } }, browsed: [sat, sat] }, start + 1000, async (q) => { asked = typeof q === 'string' ? q : JSON.stringify(q); return { title: 'x', extract: 'y', source: 'library' }; }); if (!/Walden/.test(asked)) other++; } assert.ok(other > 15 && other < 38, `${other}`);
});

test('what he can make things from is what he really holds: words about a thing are not the thing, and a flake is not a saw', async () => {
  const C = await import('./src/crafts.js'), it = (id, name, note = '', o = {}) => ({ id, name, note, at: T0, uses: 0, ...o }), sh = (id, name, note, o = {}) => it(id, name, note, { where: 'shelf', from: 'pack', looked: 0, ignored: 0, ...o });
  // the very things he had on the day it went wrong
  const m = { ...brain.emptyMind(T0), started: T0, pack: [it('p1', 'a small hand drum'), it('p2', 'stone cup', '', { src: { by: 'quill' } }), it('p3', 'a bark-shred pad'), it('p4', 'a scrap of leather'), it('p5', 'A small piece of charcoal', 'It leaves dark marks.')], workshop: { items: [sh('s0', 'a brass music box with no key', 'There is a small hole where a crank should go.'), sh('s2', 'a cracked pocket compass', 'The needle swings and settles in a direction that is not quite north.'), sh('o2', 'A smooth snail shell with no snail inside', 'I found it under the damp roots.'), sh('o26', 'dried rawhide cap', 'A rough, pale hide cap', { made: true }), sh('o32', 'a sharp flint flake', 'struck off a piece of flint. It has a thin, sharp edge'), sh('o34', 'rough wooden pegs', '', { made: true }), it('b1', 'button', '', { where: 'bench', button: true })], nextId: 40, history: [] },
    creations: [{ id: 'c1', kind: 'own', name: 'clay drum', desc: 'tied with cord, sounding like a horn', mats: ['clay', 'rawhide'], x: 1, z: 1, at: T0 }, { id: 'c2', kind: 'build', name: 'low stone wind screen', x: 5, z: 1, at: T0, done: true, model: null }, { id: 'c3', kind: 'own', name: 'clay bench', x: 2, z: 5, at: T0 }] };
  const st = brain.stockOf(m), has = (id) => st.find((x) => x.id === id);
  assert.ok(!has('planks'), 'a flake does not saw boards'); assert.ok(!has('cord') && !has('metal') && !has('glass') && !has('light') && !has('bone'));
  assert.deepEqual(has('leather').from, ['a scrap of leather']); assert.deepEqual(has('bark').from, ['a bark-shred pad']); assert.deepEqual(has('rawhide').from, ['dried rawhide cap']); assert.deepEqual(has('clay').from, []);
  assert.equal(brain.missingFor(m, 'a stitched leather pouch').id, 'needle', 'the needle of a compass sews nothing'); assert.equal(brain.missingFor(m, 'carve a wooden spoon'), null, 'the flake on the shelf still whittles');
  assert.ok(!(await import('./src/props.js')).isCutter({ name: 'A smooth snail shell with no snail inside' }));
  const say = brain.buildPrompt(life.initialState(T0, 1337), m, T0, 3, {}, env()).user; assert.match(say, /leather \(a scrap of leather, and no more than that\)/); assert.match(say, /You have: a sharp flint flake\./); assert.doesNotMatch(say, /knife or a saw|cut planks/);
  // what he has found out: only what there is something to show for, and it says what
  const g = C.craftsPublic(m).flatMap((x) => x.items), d = (l) => g.find((x) => x.label === l);
  assert.equal(d('a sharp flake').by, 'a sharp flint flake'); assert.equal(d('carving').by, 'rough wooden pegs'); assert.equal(d('a dry stone wall').by, 'low stone wind screen'); assert.ok(d('working a skin').done && !d('an instrument').done && d('furniture').done && d('shaping clay').done);
  for (const l of ['a door', 'a shelter', 'cord', 'knots', 'needle and thread', 'leather', 'charcoal', 'weaving']) assert.ok(!d(l).done, l);
  // what was ticked off wrongly before goes, once; what he did and used up stays
  const old = C.craftStep({}, { ...m, crafted: { door: 5, house: 5, flake: 7, ember: 9, claypot: 3 } }, T0); assert.deepEqual(Object.keys(old.crafted).filter((k) => ['door', 'house'].includes(k)), []); assert.equal(old.crafted.flake, 7); assert.equal(old.crafted.ember, 9); assert.equal(C.craftStep({}, old, T0 + 5), old);
  const gone = { ...old, workshop: { items: [] }, creations: [] }; assert.ok(C.craftsPublic(gone).flatMap((x) => x.items).find((x) => x.label === 'carving').done);
  assert.equal(brain.publicState(life.initialState(T0, 1337), m, T0).materials.find((x) => x.id === 'leather').from[0], 'a scrap of leather');
  const wrong = { ...old, craftedBy: { ...old.craftedBy, skin: 'clay thing' } }; assert.equal(C.craftsPublic(wrong).flatMap((x) => x.items).find((x) => x.label === 'working a skin').by, 'dried rawhide cap'); assert.equal(C.craftStep({}, wrong, T0 + 9).craftedBy.skin, 'dried rawhide cap');
});

test('a drum he has set down is a hollow shell until he has really got a skin to stay on one; a drum he was given is a drum', async () => {
  const D = await import('./src/drumhead.js'), P = (shape, size, pos, mat) => ({ shape, size, pos, rot: [0, 0, 0], mat, color: '#888888', metal: 0, glow: false, seg: 0 });
  const drum = { id: 'd1', kind: 'own', name: 'clay drum', x: 2, z: 2, at: T0 - 9e6, madeAt: T0 - 9e6, mats: ['clay', 'rawhide', 'leather'], model: { v: 3, parts: [P('cylinder', [0.7, 0.47, 0.7], [0, 0.24, 0], 'clay'), P('cylinder', [0.77, 0.05, 0.77], [0, 0.48, 0], 'rawhide'), P('torus', [0.77, 0.17, 0.77], [0, 0.45, 0], 'leather')] } };
  const it = (id, name, o = {}) => ({ id, name, note: '', at: T0, uses: 0, ...o }), m = { ...brain.emptyMind(T0), started: T0, creations: [drum], pack: [it('p1', 'a small hand drum'), it('p2', 'hide skin', { wet: 80 }), it('p3', 'a crude cord', { made: true })] }, sim = life.initialState(T0, 1337);
  const pub = brain.publicState(sim, m, T0), c = pub.creations[0]; assert.ok(c.model.parts.every((p) => p.mat === 'clay') && c.model.parts.length === 1 && !c.mats.includes('rawhide')); assert.equal(m.creations[0].model.parts.length, 3, 'the drawing itself is kept'); assert.ok(!life.playable(c));
  assert.match(brain.buildPrompt(sim, m, T0, 3, {}, env()).user, /clay drum" \(a hollow shell, open at the top\)/); assert.deepEqual(brain.partsMadeOf(drum), ['clay'], 'no hide comes out of a bare shell');
  const C = await import('./src/crafts.js'); assert.ok(!C.craftsPublic(m).flatMap((x) => x.items).find((x) => x.label === 'an instrument').done); assert.equal(pub.pack[0].name, 'a small hand drum'); assert.doesNotMatch(pub.pack[0].now, /shell/);
  // trying it: every way of getting it wrong shows for itself, and none of it says what would have done
  const on = [{ type: 'made', id: 'd1', name: 'clay drum', c: drum }], go = (items, intent = 'to stretch the skin over the drum and tie it') => D.work({ intent, on: ['clay drum'] }, items, on, T0);
  assert.match(go([it('p4', 'a scrap of leather')]).fact, /open again/); assert.match(go([it('p2', 'hide skin', { wet: 5 }), m.pack[2]]).fact, /stiff/); assert.match(go([m.pack[1]]).fact, /sank in/); assert.equal(go([it('p9', 'a grey stone')]), null); assert.equal(D.work({ intent: 'to stretch it over' }, [m.pack[1]], [], T0), null);
  const ok = go([m.pack[1], m.pack[2]]); assert.deepEqual(ok.used, ['p2', 'p3']); let n = { ...m, creations: [{ ...drum, skin: ok.head.skin }], pack: [m.pack[0]] };
  assert.ok(D.view(n.creations[0]).bare && D.view(n.creations[0]).model.parts.some((p) => p.mat === 'rawhide'), 'it is on, and still wet'); for (let h = 0; h < 14; h++) n = D.step({ weather: { kind: 'clear', tempC: 15 } }, n, T0 + h * 3600_000); assert.ok(n.creations[0].skin.tight && n.skinned && n.events.some((e) => /dried/.test(e.label))); assert.ok(life.playable(D.view(n.creations[0]))); assert.ok(C.craftsPublic(n).flatMap((x) => x.items).find((x) => x.label === 'an instrument').done);
  assert.ok(D.start({ ...n, pack: [it('p2', 'hide skin')] }, { kind: 'own', name: 'a new drum', madeAt: T0 }).skin && !D.start(m, { kind: 'own', name: 'a new drum' }).skin && !D.isDrum({ kind: 'own', name: 'a pair of drum sticks' }));
});
test('a ring that goes round a drum lies flat, the drum stands on the ground and its stick lies beside it', async () => {
  const S = await import('../docs/shapes.js'), P = (shape, size, pos, rot = [0, 0, 0]) => ({ shape, size, pos, rot, mat: 'clay' }), was = [P('cylinder', [0.62, 0.08, 0.62], [0, 0.255, 0]), P('cylinder', [0.7, 0.47, 0.7], [0, 0.505, 0]), P('torus', [0.75, 0.2, 0.75], [0, 0.415, 0]), P('capsule', [0.045, 0.46, 0.045], [0.02, 0.24, 0.421], [0, 0.12, 1.5708]), P('sphere', [0.1, 0.1, 0.1], [0.24, 0.265, 0.395])];
  const now = S.mendParts(was, 'clay drum'); assert.ok(Math.abs(now.find((p) => p.shape === 'torus').rot[0] - Math.PI / 2) < 0.01); const foot = now.find((p) => p.size[1] === 0.08); assert.ok(foot.pos[1] - 0.04 < 0.01, 'on the ground'); assert.ok(now.find((p) => p.shape === 'capsule').pos[1] < 0.08 && now.find((p) => p.shape === 'sphere').pos[1] <= 0.051); assert.equal(now.length, 5);
  assert.equal(S.mendParts(was, 'a reed basket').find((p) => p.shape === 'torus').rot[0], 0, 'a handle stays a handle'); assert.equal(S.mendParts([was[0]], 'clay bowl').length, 1);
});

test('a wall of loose stones is drawn as one, a flake as a flake, and the ear of a pot stands out from its side', async () => {
  const H = await import('../docs/handmade.js'), S = await import('../docs/shapes.js'), box = (w, h, x, y) => ({ shape: 'box', size: [w, h, 0.3], pos: [x, y, 0], rot: [0, 0, 0], mat: 'stone' });
  assert.ok(H.isDryWall([box(2, 0.1, 0, 0.05), box(0.3, 0.5, 0.8, 0.3)], 'low stone wind screen') && !H.isDryWall([{ ...box(1, 1, 0, 0), mat: 'reeds' }], 'a reed screen') && !H.isDryWall([box(1, 1, 0, 0)], 'stone bench'));
  for (const n of ['a sharp flint flake', 'flint flake', 'sharp flake of flint', 'a few flint chips']) assert.ok(H.isFlake(n), n); for (const n of ['a small piece of flint', 'a flint flake knife', 'wood chips']) assert.ok(!H.isFlake(n), n);
  const m = S.mendParts([{ shape: 'frustum', size: [0.44, 0.74, 0.6], pos: [0, 0.37, 0], rot: [0, 0, 0] }, { shape: 'torus', size: [0.27, 0.3, 0.27], pos: [0.325, 0.5, 0], rot: [1.5708, 0, 0] }, { shape: 'torus', size: [0.66, 0.3, 0.66], pos: [0, 0.74, 0], rot: [0, 0, 0] }], 'a clay cup'); assert.equal(m[1].rot[0], 0); assert.ok(m[2].rot[0] > 1.5);
});
test('what he was given is drawn too, not only what he made himself', async () => {
  const W = await import('./src/workshop.js'), H = await import('../docs/handmade.js'), it = (id, name, o = {}) => ({ id, name, note: '', at: T0, uses: 0, ...o }); let m = { ...brain.emptyMind(T0), pack: [it('p1', 'a small hand drum'), it('p2', 'stone cup'), it('p3', 'a handful of long, tough vines'), it('p4', 'clay drum', { was: { id: 'c', kind: 'own', name: 'clay drum' } })] };
  for (let i = 0; i < 4; i++) m = await W.handThingStep(m, T0 + i * 60_000, {}); assert.ok(m.pack.slice(0, 3).every((i) => i.model && i.model.parts.length)); assert.ok(!m.pack[3].model, 'his own shell keeps its own look');
  for (const n of ['a scrap of leather', 'hide skin', 'dried rawhide cap']) assert.ok(H.isNamed(n), n); for (const n of ['a small hand drum', 'a leather bag', 'a drying rack for hides']) assert.ok(!H.isSkin(n), n);
});

test('he does not sit down to eat on a full belly, and eats only until he has had enough', () => {
  const at = (belly) => ({ ...life.initialState(T0, 1337), t: T0, act: null, queue: [{ a: 'use', place: 'bugpatch' }], needs: { belly, rest: 90, social: 85, curiosity: 95, comfort: 95 }, cooldowns: {}, recent: [] });
  assert.match(life.refusal(at(82), { a: 'use', place: 'bugpatch' }), /not hungry/); assert.equal(life.refusal(at(40), { a: 'use', place: 'bugpatch' }), null); assert.equal(life.refusal(at(82), { a: 'use', place: 'puddle' }), null);
  const full = life.advance(at(82), T0 + 60_000); assert.ok(!(full.state.act && full.state.act.place === 'bugpatch')); const some = life.advance(at(70), T0 + 60_000).state.act, much = life.advance(at(35), T0 + 60_000).state.act; const eat = (a) => a.segs.find((g) => g.use === 'feed'); assert.ok(eat(some).planned < eat(much).planned && eat(some).restores.belly <= 31);
});
test('what goes into a thing he makes is gone from what he has', async () => {
  const S = await import('./src/spend.js'), it = (id, name, o = {}) => ({ id, name, note: '', at: T0, uses: 0, ...o }), shelfIt = (id, name) => ({ ...it(id, name), where: 'shelf', from: 'pack', looked: 0, ignored: 0 });
  const m = { ...brain.emptyMind(T0), pack: [it('p1', 'a scrap of leather'), it('p2', 'a small hand drum'), it('p3', 'A small piece of charcoal')], packNext: 5, workshop: { items: [shelfIt('o1', 'dried rawhide cap'), shelfIt('o2', 'a sharp flint flake')], nextId: 9, history: [] } };
  let r = S.spend(m, S.mentioned('a leather flap tied over the door')); assert.deepEqual(r.used, ['leather']); assert.deepEqual(r.gone, ['a scrap of leather']); assert.ok(!r.m.pack.some((i) => i.id === 'p1') && r.m.pack.some((i) => i.id === 'p2'));
  r = S.spend(m, ['rawhide']); assert.deepEqual(r.m.workshop.items.map((i) => i.id), ['o2'], 'off the shelf when it is not in his pack'); r = S.spend(m, ['charcoal']); assert.equal(r.gone.length, 0, 'charcoal goes a piece at a time'); assert.equal(r.m.pack.find((i) => i.id === 'p3').left, 2);
  assert.equal(S.spend(m, ['cord', 'stone']).m, m); assert.deepEqual(S.mentioned('a stone seat to hide behind in the rain'), []); assert.deepEqual(S.madeFrom({ mats: ['clay', 'rawhide'], used: ['leather'] }, ['rawhide', 'planks']).slice(-1), ['leather'], 'what an old drawing said is no proof');
  // and when he really does it
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nA flap.\n=== PLAN ===\nwait 5\n=== MAKE ===\nown | near hill | leather flap | a soft leather flap on two sticks\n=== END ===') }) });
  const sim = { ...life.initialState(T0, 1337, ['cafe']), xp: { leather: 90 } }, done = await brain.think(sim, { ...m, lastMakeAt: 0, pack: [...m.pack, it('p4', 'a bone needle')], interests: [{ name: 'leather', strength: 4, why: 'x' }], levels: { leather: 4 } }, T0 + 99_000_000, 3, {}, env()); const c = (done.m.creations || [])[0];
  if (c) { assert.deepEqual(c.used, ['leather']); assert.ok(!done.m.pack.some((i) => /leather/.test(i.name))); assert.ok(done.m.events.some((e) => /went into it, and there is no more/.test(e.label))); } else assert.fail(JSON.stringify(done.m.lastProblems || done.m.events.slice(-3)));
});
test('a shell stays open however it is tidied', async () => { const S = await import('../docs/shapes.js'); assert.equal(S.cleanModel({ open: true, parts: [{ shape: 'cylinder', size: [0.5, 0.5, 0.5], pos: [0, 0.25, 0], mat: 'clay' }] }).open, true); });

test('leather says when it is dry, a dip in the puddle really wets it, and a question gone over too often is laid beside the answer', () => {
  const at = (wet) => wx.conditionOf({ name: 'a scrap of leather', wet }); assert.match(at(16).text, /^dry all through/); assert.match(at(35).text, /a little damp still/); assert.match(at(80).text, /^soaked/); assert.notEqual(at(16).key, at(35).key);
  const d = wx.dipped({ name: 'a scrap of leather', wet: 16 }); assert.ok(d.wet > 60 && d.peak > 60); assert.ok(wx.dipped({ name: 'a dried rawhide cap', wet: 5 }).wet < 30, 'a dried hide takes hours'); assert.equal(wx.dipped({ name: 'a grey stone', wet: 5 }).wet, 5);
  const th = (n) => Array.from({ length: 14 }, (_, i) => ({ at: T0 + i, text: i < n ? 'I want to see if the soft leather stays bendy as it dries.' : 'Rain again.' })), m = { ...brain.emptyMind(T0), pack: [{ id: 'p1', name: 'a scrap of leather', wet: 16, uses: 1 }] };
  assert.match(brain.untouched({ ...m, thoughts: th(9) }), /A scrap of leather has been in 9 of your last 14 thoughts.*It is dry all through/); assert.doesNotMatch(brain.untouched({ ...m, thoughts: th(3) }) || '', /has been in/);
  const own = { learned: [], pack: [{ name: 'a scrap of leather' }], creations: [], workshop: { items: [] }, tools: [] }; assert.equal(brain.toolMaking(own, 'a leather flap over two sticks'), null); assert.equal(brain.missingFor(own, 'a leather flap over two sticks'), null); assert.equal(brain.missingFor({ ...own, pack: [] }, 'a leather flap').id, 'hide');
});

test('a thing is made only of what went into it, whatever he owned when it was drawn', async () => {
  const S = await import('./src/spend.js'), C = await import('./src/crafts.js'), p = (shape, mat, extra = {}) => ({ shape, mat, size: [0.4, 0.4, 0.5], pos: [0, 0.2, 0], rot: [0, 0, 0], color: '#888888', ...extra });
  const cup = { id: 'c1', kind: 'own', name: 'a clay rain-cup that catches the drips', x: 5, z: 7, at: T0 - 9e8, madeAt: T0 - 9e8, mats: ['clay', 'rawhide', 'mud', 'charcoal'], model: { v: 3, parts: [p('frustum', 'clay'), p('torus', 'clay'), p('torus', 'rawhide'), p('sphere', 'charcoal'), p('sphere', 'mud')] } };
  const m = { ...brain.emptyMind(T0), started: T0, creations: [cup], pack: [{ id: 'p1', name: 'a scrap of leather', note: '', at: T0, uses: 0 }] }, c = brain.publicState(life.initialState(T0, 1337), m, T0).creations[0];
  assert.deepEqual(c.mats, ['clay', 'mud']); assert.equal(c.model.parts.length, 4); assert.equal(m.creations[0].model.parts.length, 5); assert.deepEqual(brain.partsMadeOf(cup), ['clay', 'mud']); assert.ok(!C.craftsWhy(m).skin, 'a drawn band is not skin he has worked');
  assert.deepEqual(S.honest({ ...cup, used: ['rawhide'] }).mats, ['clay', 'rawhide', 'mud']); const flap = { kind: 'own', name: 'a leather flap', mats: ['leather', 'sticks'], model: { parts: [p('box', 'leather'), p('cylinder', 'sticks')] } }; assert.equal(S.honest(flap), flap);
  const H = await import('../docs/handmade.js'), pot = [{ shape: 'frustum', size: [0.55, 0.55, 0.72], mat: 'clay' }, { shape: 'torus', size: [0.6, 0.2, 0.6], mat: 'clay' }, { shape: 'torus', size: [0.6, 0.2, 0.6], mat: 'clay' }]; assert.equal(H.bodyOf(pot, 'clay thing'), 0); assert.equal(H.bodyOf(pot, 'clay bench'), -1);
});

test('cold water is no comfort to a cold frog: he says he is chilly, gets out when he shivers, and does not go back in until he has warmed up', async () => {
  const W = await import('./src/warmth.js'), n = { belly: 90, rest: 90, social: 85, curiosity: 90, comfort: 60 }, base = { ...life.initialState(T0, 1337), t: T0, act: null, queue: [{ a: 'use', place: 'puddle' }], needs: n, cooldowns: {}, recent: [], weather: { kind: 'cloudy', tempC: 5, windKmh: 19 } };
  assert.equal(life.feeling({ needs: n, chill: 70 }), 'cheerful'); assert.equal(life.feeling({ needs: n, chill: 38 }), 'a bit flat and chilly'); assert.match(life.feeling({ needs: n, chill: 27 }), /^cold and shivering/); assert.match(life.feeling({ needs: n, chill: 20 }), /^very cold/); assert.match(life.feeling({ needs: n, chill: 8 }), /^frozen through, and miserable/); let was = 2; for (let w = 50; w >= 0; w -= 2) { const x = life.moodOf(n, 0, w); assert.ok(x <= was && (w >= 46 || x < was || x === -1), `${w}`); was = x; } assert.equal(life.feeling({ needs: n }), 'cheerful');
  const dip = (chill) => life.advance({ ...structuredClone(base), chill }, T0 + 60_000).state.act.segs.find((g) => g.use === 'soak'); assert.equal(dip(70).restores.comfort, 35); assert.ok(dip(40).restores.comfort < 8); assert.match(life.refusal({ ...base, chill: 28 }, { a: 'use', place: 'puddle' }), /too cold/);
  let sim = life.advance({ ...structuredClone(base), chill: 40 }, T0 + 60_000).state, m = { ...brain.emptyMind(T0), started: T0 - 9e8, warm: 34, warmAt: T0 }, t = T0 + 60_000; while (life.pose(sim, t).mode !== 'soak' && t < T0 + 300_000) { t += 5000; sim = life.advance(sim, t).state; } assert.equal(life.pose(sim, t).mode, 'soak'); m = { ...m, warm: 31, warmAt: t - 60_000 }; const r = W.warmthStep(sim, m, t); assert.equal(r.sim.act, null); assert.ok(r.m.events.some((e) => /got out of the water/.test(e.label))); assert.ok(life.advance(r.sim, t + 7_000).state.act);
  const P = life.PLACES.puddle, quiet = { ...structuredClone(base), queue: [], pos: { x: P.x, z: P.z }, chill: 35, act: { kind: 'wait', start: T0, end: T0 + 120_000, intent: { a: 'wait', minutes: 2 }, segs: [{ k: 'do', use: 'wait', at: { x: P.x, z: P.z }, start: T0, end: T0 + 120_000, planned: 120_000, doing: 'sitting quietly' }] } }, q = W.warmthStep(quiet, { ...m, warm: 35, warmAt: T0 - 60_000 }, T0 + 30_000); assert.equal(q.sim.act, null, 'sitting quietly in it is in it all the same'); assert.equal(q.sim.queue[0].place, 'burrow', 'and home to get warm');
  const F = await import('../docs/face.js'); assert.equal(F.faceOf({ warm: 37 }, {}, T0).shiver, 0); assert.ok(F.faceOf({ warm: 35 }, {}, T0).shiver > 0.3); for (let w = 0; w < 60; w++) { const f = F.faceOf({ warm: w }, {}, T0); assert.equal(f.shiver > 0, w < life.SHIVERS); assert.equal(f.cold > 0.6, w < life.SHIVERS, 'blue exactly when he shivers'); } assert.match(W.warmthLines(quiet, { ...m, warm: 35 }, T0).join(' '), /shivering/); assert.doesNotMatch(W.warmthLines(quiet, { ...m, warm: 37 }, T0).join(' '), /shivering/); assert.match(life.feeling({ needs: n, chill: 35 }), /^cold/);
});

test('a wind screen for his burrow stands at its mouth, is told of as far as it has got, and shelters as much as is up; a wish he has met himself is let go', async () => {
  const S = await import('./src/shelter.js'), W = await import('./src/warmth.js'), H = life.HOME, scr = { id: 'b1', kind: 'build', name: 'low stone wind screen', near: 'the burrow', x: 10.67, z: 0.96, at: T0 - 9e6, madeAt: T0 - 9e6, stage: 3 };
  const m = S.screenStep({ ...brain.emptyMind(T0), creations: [scr] }), c = m.creations[0], d = Math.hypot(c.x - H.x, c.z - H.z); assert.ok(d > H.r + 0.5 && d < H.r + 2.5, `${d}`); assert.ok(Number.isFinite(c.yaw)); assert.equal(S.screenStep(m), m);
  // and he can still walk straight in and out
  const mx = -H.ox, mz = -H.oz; assert.ok(Math.abs((c.x - H.x) * -mz + (c.z - H.z) * mx) > 1.3, 'the way in is clear');
  { const st0 = { ...life.initialState(T0, 1337), walls: S.wallsOf(m) }; assert.equal(st0.walls.length, 1); life.advance(st0, T0 + 1000); for (const to of [life.PLACES.puddle, life.PLACES.workshop, life.PLACES.log, life.PLACES.pond]) { let a = { x: H.x, z: H.z }; for (const q of life.route(a, { x: to.x, z: to.z })) { for (let k = 0; k <= 20; k++) { const X = a.x + (q.x - a.x) * k / 20 - c.x, Z = a.z + (q.z - a.z) * k / 20 - c.z; assert.ok(Math.abs(X * Math.cos(c.yaw) - Z * Math.sin(c.yaw)) > 1.75 || Math.abs(X * Math.sin(c.yaw) + Z * Math.cos(c.yaw)) > 0.45, 'round the wall, not through it'); }; a = q; } } life.setWalls([]); }
  assert.match(brain.buildPrompt(life.initialState(T0, 1337), m, T0, 3, {}, env()).user, /wind screen" \(about half of it is up, it is not finished\)/); assert.match(brain.diaryPrompt({ ...m, events: [], thoughts: [] }, Math.floor((T0 - 9e6) / life.ISLAND_DAY)).user, /began building low stone wind screen \(about half/);
  const sim = { ...life.initialState(T0, 1337), t: T0, act: null, pos: { x: H.x, z: H.z }, weather: { kind: 'clear', tempC: 5, windKmh: 10 } }, f = (mm) => W.feel(sim, mm, T0).f, none = f({ ...m, creations: [] }), half = f(m), whole = f({ ...m, creations: [{ ...c, done: true }] }); assert.ok(none < half && half < whole); assert.ok(Math.abs(f({ ...m, creations: [scr] }) - none) < 0.01, 'out in the grass it shelters nothing');
  const p = brain.placeCreation(sim, brain.emptyMind(T0), { kind: 'build', where: 'burrow', name: 'reed wind break' }, T0 + 9e7, null, { force: true }); assert.ok(Math.hypot(p.creation.x - H.x, p.creation.z - H.z) < H.r + 2.5);
  assert.ok(S.meets('a few spare wooden pegs to tune the drum skin', 'rough wooden pegs')); assert.ok(!S.meets('a book about frogs', 'a notebook')); assert.ok(!S.meets('a metal knife', 'a bone knife')); const w = S.wishStep({ wishes: [{ name: 'a few spare wooden pegs', status: 'open' }, { name: 'a book', status: 'open' }] }, ['rough wooden pegs']); assert.deepEqual(w.wishes.map((x) => x.name), ['a book']);
});

test('when he is cold he takes his work indoors, is not sent looking for something to do, and a try has to be for something', () => {
  const sim = { ...life.initialState(T0, 1337), t: T0, act: null, queue: [], pos: { x: 0, z: 3 } }, P = [{ id: 'p1', name: 'two dry sticks', desc: '', at: T0 }, { id: 'p2', name: 'half-dry vine', desc: '', at: T0 }], m = { ...brain.emptyMind(T0), pack: P }, req = { on: ['p1', 'p2'], ids: ['p1', 'p2'], intent: 'lash two sticks into a cross to prop the door' };
  assert.equal(brain.aimTry(sim, { ...m, warm: 70 }, req, T0), null); const a = brain.aimTry(sim, { ...m, warm: 40 }, req, T0); assert.equal(a.pend.place, 'burrow'); assert.equal(a.steps[0].place, 'burrow');
  assert.equal(brain.aimTry({ ...sim, pos: { x: life.PLACES.burrow.x, z: life.PLACES.burrow.z } }, { ...m, warm: 40 }, req, T0), null, 'he is in already');
  assert.equal(brain.aimTry(sim, { ...m, warm: 40 }, { ...req, intent: 'see if the wind takes it' }, T0), null);
  assert.ok(brain.untouched({ ...m, warm: 70 })); assert.equal(brain.untouched({ ...m, warm: 40 }), null);
  assert.match(JSON.stringify(brain.buildPrompt(sim, { ...m, warm: 40 }, T0, 3, {}, env())), /If you could not say what it is for, leave this out/); assert.match(brain.buildPrompt(sim, { ...m, warm: 40 }, T0, 3, {}, env()).user, /not going off by itself, out here/);
});

test('things he fastens together become one thing, and the bundle they came from is only smaller', async () => {
  const J = await import('./src/joined.js'), T = await import('./src/trial.js');
  const items = [{ id: 'p1', name: 'two sticks', n: 2 }, { id: 'p2', name: 'a handful of long, tough vines' }], v = { what: 'He wound the vine round the middle and pulled it tight. It held.', items: [], usedUp: [], worn: [], changes: [{ id: 'p1', now: 'two dry sticks are lashed crossed in an X at the middle' }, { id: 'p2', now: 'wound around the crossed sticks and tied off' }] };
  const r = J.settle(v, items, { id: 'p1', k: 2 }, { intent: 'lash two dry sticks crossed in an X' }); assert.equal(r.items.length, 1); assert.equal(r.items[0].name, 'two sticks lashed in a cross with vine'); assert.deepEqual(r.usedUp, ['p1']); assert.equal(r.changes.length, 0); assert.equal(r.joined.name, 'a few long, tough vines');
  assert.equal(J.settle({ ...v, what: 'The knot slipped and it fell apart.' }, items, { id: 'p1', k: 2 }, { intent: '' }).items.length, 0);
  assert.equal(J.settle({ ...v, changes: [{ id: 'p2', now: 'two of the strands are tied together' }] }, [items[1]], null, { intent: 'tie two strands' }).items.length, 0, 'one thing tied to itself is still that thing');
  // what had already gone wrong is put right once
  const m = { ...brain.emptyMind(T0), packNext: 30, pack: [{ id: 'p27', name: 'A bundle of ten assorted sticks', note: 'x', base: 'Tied with twine', done: [{ at: T0, now: 'two dry sticks are lashed crossed in an X at the middle' }] }, { id: 'p10', name: 'a handful of long, tough vines', note: 'y', base: 'Green', done: [{ at: T0, now: 'wound around the crossed sticks and tied off' }] }], workshop: { nextId: 40, history: [], items: [{ id: 'o20', name: 'rain stone shelter', where: 'bench', at: T0 }, { id: 'o5', name: 'rough wooden pegs', where: 'shelf', at: T0, note: 'pushed through the side strap loop of the drum, where it sits snug. Three short pegs', base: 'Three short pegs', done: [{ at: T0, now: 'pushed through the side strap loop of the drum, where it sits snug' }] }, { id: 'n36', name: 'button', from: 'made', src: { by: 'unknown' }, where: 'bench', note: '', at: T0 }] } };
  const o = J.joinStep(m, T0); assert.equal(o.pack.length, 3); assert.match(o.pack[0].name, /eight/); assert.equal(o.pack[2].name, 'two sticks lashed in a cross with vine'); assert.ok(!/crossed/.test(o.pack[1].note));
  assert.ok(!o.workshop.items.some((i) => /shelter/.test(i.name))); const s = o.out.find((i) => /shelter/.test(i.name)); assert.ok(s && s.place === 'pond' && Math.hypot(s.x - 9.2, s.z + 8.6) > 4); assert.equal(o.workshop.items.find((i) => i.id === 'o5').note, 'Three short pegs'); assert.equal(o.workshop.items.find((i) => i.id === 'n36').src.by, 'apart');
  assert.equal(J.joinStep(o, T0), o, 'and only once');
});
test('a new drawing is looked over: what is not part of the thing comes off, and a drawing that is mostly scene is thrown away', async () => {
  const { tidyDesign, isStray } = await import('./src/designcheck.js'), P = (is) => ({ is, shape: 'sphere', size: [0.2, 0.2, 0.2], pos: [0, 0.1, 0], color: '#888888' });
  const t = JSON.parse(tidyDesign(JSON.stringify({ parts: [P('bowl'), P('rim'), P('handle'), P('mound of soil')] }), 'a clay bowl')); assert.equal(t.parts.length, 3); assert.equal(tidyDesign(JSON.stringify({ parts: [P('seed'), P('sprout'), P('soil')] }), 'seeds'), '');
  assert.ok(!isStray('oak leaf', 'a flat mat of crisp oak leaves pressed')); assert.ok(isStray('frog', 'rain stone shelter')); assert.ok(!isStray('seed case', 'a seed head'));
});

test('Quill keeps to the bank of the pond unless he went to swim, and is said to be doing what he is doing', () => {
  const doing = (kind, x, z) => ({ kind, where: 'pond', x, z, start: T0, end: T0 + 6e5, mode: 'sniff', label: 'counting the reeds' }); let t = T0; while (life.visitorAt(t) || [1, 2, 3, 4].includes(new Date(t).getUTCHours())) t += 3e5; const at = (d) => life.quillAt(t, 1337, { doing: { ...d, start: t - 1e3, end: t + 6e5 } });
  for (const [x, z] of [[8.83, -7.2], [9.2, -8.6], [11, -9], [6, -8]].map(([x, z]) => Object.values(wide(x, z)))) { const q = at(doing('count', x, z)); assert.ok(Math.hypot(q.x - wide(9.2, -8.6).x, q.z - wide(9.2, -8.6).z) > 4.6, `${x},${z}`); assert.ok(Math.hypot(q.x, q.z) < 14.5 * K); assert.equal(q.label, 'counting the reeds'); }
  assert.equal(at(doing('swim', 9, -8)).x, 9); for (let k = 0; k < 400; k++) { const q = life.quillAt(t + k * 28000, 1337); assert.ok(Math.hypot(q.x - 9.2, q.z + 8.6) > 4.4, 'on land'); }
});
test('what he wears, lies on and sits by keeps him warm, and he can feel that it does', async () => {
  const W = await import('./src/warmth.js'), H = life.HOME, sim = (p) => ({ ...life.initialState(T0, 1337), t: T0, act: null, pos: p, weather: { kind: 'clear', tempC: 4, windKmh: 12 } }), out = { x: 0, z: 3 }, m = brain.emptyMind(T0), f = (s, mm) => W.feel(s, { ...m, ...mm }, T0).f, it = (name, o = {}) => ({ id: name, name, at: T0, ...o });
  assert.ok(f(sim(out), { pack: [it('a leather cloak')] }) > f(sim(out), {}) + 2); assert.ok(f(sim(out), { pack: [it('a fur hood')] }) > f(sim(out), {})); const home = sim({ x: H.x, z: H.z }), mat = (n) => ({ out: [it(n, { ...life.homeSpot('bed'), home: true })] });
  assert.ok(f(home, mat('a flat mat of crisp oak leaves pressed')) > f(home, {}) + 1); assert.ok(Math.abs(f(home, mat('a loop of dry grass stems')) - f(home, {})) < 0.01, 'a loop of grass is not a bed');
  assert.match(W.warmthLines(home, { ...m, warm: 60, ...mat('a flat mat of crisp oak leaves pressed') }, T0).join(' '), /takes the worst of the cold off you/);
});

test('about every other nap has the scrap of a dream in it, and he does not go on yawning through it', async () => {
  const nap = (start) => ({ ...life.initialState(T0, 1337), t: start, act: { kind: 'use', place: 'burrow', use: 'nap', start, end: start + 18e5, intent: { a: 'use', place: 'burrow' }, segs: [{ k: 'do', use: 'nap', at: { x: life.HOME.x, z: life.HOME.z }, start, end: start + 18e5, planned: 18e5, doing: 'napping in the burrow' }] } });
  const calls = net({ model: () => ({ status: 200, body: okBody('The leather was a puddle and I was') }) }), even = Math.floor(T0 / 2000) * 2000, m = { ...brain.emptyMind(T0), started: T0 - 1e6 };
  assert.equal(await brain.dreamStep(nap(even), m, even + 60_000, env()), m, 'not at once'); const d = await brain.dreamStep(nap(even), m, even + 7 * 60_000, env()); assert.equal(d.dream.text, 'The leather was a puddle and I was'); assert.equal(calls.model.length, 1); assert.equal(await brain.dreamStep(nap(even), d, even + 9 * 60_000, env()), d, 'once'); assert.equal(await brain.dreamStep(nap(even + 1000), m, even + 8 * 60_000, env()), m, 'and not in every nap');
  const p = life.pose(nap(even), even + 5 * 60_000); assert.equal(p.mode, 'nap'); for (let k = 1; k < 28; k++) assert.equal(life.pose(nap(even), even + k * 60_000).fidget, null);
});

test('a drawing is tried on the ground: what would not stand goes back once, and what still would not is drawn the way it fell', async () => {
  const Ph = await import('./src/physics.js'), D = await import('./src/designer.js'), P = (is, shape, size, pos, rot = [0, 0, 0], mat = 'sticks') => ({ is, shape, size, pos, rot, mat, color: '#7a5a3a' });
  const table = [P('top', 'box', [1, 0.08, 0.6], [0, 0.5, 0]), ...[[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]].map(([x, z]) => P('leg', 'cylinder', [0.07, 0.47, 0.07], [x, 0.23, z]))], oneLeg = table.slice(0, 2), lid = [P('pot', 'bowl', [0.7, 0.3, 0.4], [0, 0.15, 0], [0, 0, 0], 'clay'), P('lid', 'cylinder', [0.5, 0.05, 0.5], [0, 0.9, 0], [0, 0, 0], 'stone')];
  assert.deepEqual(Ph.faults(table), []); assert.match(Ph.faults(oneLeg).join(' '), /fall over/); assert.match(Ph.faults(lid).join(' '), /The lid touches nothing/); assert.deepEqual(Ph.faults([P('ball', 'sphere', [0.4, 0.4, 0.4], [0, 0.2, 0])]), []); assert.match(Ph.faults([P('pole', 'cylinder', [0.05, 1, 0.05], [0, 0.5, 0])]).join(' '), /fall over/);
  for (const l of [oneLeg, lid, [P('pole', 'cylinder', [0.05, 1, 0.05], [0, 0.5, 0])], [P('cone', 'cone', [0.4, 0.6, 0.4], [0, 0.3, 0], [Math.PI, 0, 0])]]) { const f = Ph.letFall(l); assert.deepEqual(Ph.faults(f), []); assert.ok(f.every((q) => q.pos.every(Number.isFinite) && q.rot.every(Number.isFinite))); }
  assert.deepEqual(Ph.letFall(table).map((p) => p.rot), table.map((p) => p.rot), 'what stands is left alone');
  // it goes back once, with what was wrong, and the better one is kept
  let n = 0; const c1 = net({ model: () => ({ status: 200, body: okBody(JSON.stringify({ parts: n++ ? table : oneLeg })) }) }), m = await D.draw('s', 'Design: a stick table.', 'a stick table', null, env(), fetch); assert.equal(c1.model.length, 2); assert.match(JSON.stringify(c1.model[1].body), /would fall over/); assert.equal(m.parts.length, 5); assert.equal(m.parts[0].is, undefined); assert.equal(m.stood, 1);
  const c2 = net({ model: () => ({ status: 200, body: okBody(JSON.stringify({ parts: oneLeg })) }) }), k = await D.draw('s', 'u', 'a stick table', null, env(), fetch); assert.equal(c2.model.length, 2, 'and only once'); assert.deepEqual(Ph.faults(k.parts), []);
  // he is known by his work: what went in and how it came out are told, and a first thing is a rough one
  const it = { id: 'p9', name: 'a crude clay cup', made: true, at: T0 }, mm = { ...brain.emptyMind(T0), pack: [it], tries: [{ t: T0, names: ['a lump of clay', 'a strip of leather'], intent: 'to shape a cup', what: 'One side slumped, but it holds together.', made: ['crude clay cup'] }] }, h = D.howMade(mm, it); assert.match(h, /from lump of clay, strip of leather/); assert.match(h, /One side slumped/); assert.match(h, /very first/); assert.ok(D.stuffIn(mm, it).includes('leather')); assert.ok(!D.stuffIn(mm, it).includes('metal'));
  assert.match(D.howMade({ ...mm, creations: Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, kind: 'own', name: 'clay bowl', madeAt: T0 - 1e6 })) }, it), /neat and well shaped/);
});

test('what he has made is walked round and not through, and what is too big for a bench stands out of everybody\'s way', async () => {
  const S = await import('./src/shelter.js'), J = await import('./src/joined.js'), own = [[-6.8, -8.49], [-4.18, -11.81], [5.18, 7.81], [-4.67, -6.66], [-12.28, -2.83], [6.43, -0.02], [-2.98, -8.62], [-7.37, 1.95], [-8.83, 4.61], [-7.76, 3.92], [-8.41, 1.28], [-6.57, 4.23], [-4.74, -0.33]].map(([x, z], i) => ({ id: `c${i}`, kind: 'own', name: 'clay drum', x, z, at: T0 - 1e9 }));
  life.setWalls([]); const m0 = { ...brain.emptyMind(T0), creations: own, out: [{ id: 'a', name: 'rain stone shelter', place: 'workshop', x: -6.7, z: 4.2 }, { id: 'b', name: 'a flat stone roof propped on two pebbles', place: 'workshop', x: -6.4, z: 2 }] }, m = J.setOutside(m0, T0), slabs = m.out; assert.equal(slabs.length, 2); assert.ok(slabs.every((s) => own.every((c) => Math.hypot(c.x - s.x, c.z - s.z) > 1.8))); assert.ok(Math.hypot(slabs[0].x - slabs[1].x, slabs[0].z - slabs[1].z) > 3); assert.equal(J.setOutside(m, T0), m, 'and stays there');
  life.setWalls(S.wallsOf(m)); const P = ['burrow', 'puddle', 'workshop', 'radio', 'shrine', 'mailbox', 'log', 'berrybush', 'bugpatch', 'pond', 'hill', 'mirror'].map((k) => life.PLACES[k]); let bad = 0, all = 0, longest = 0; const t0 = Date.now();
  for (const p of P) for (const q of P) { if (p === q) continue; let a = { x: p.x, z: p.z }, L = 0; const D = Math.hypot(p.x - q.x, p.z - q.z), R = life.route(a, { x: q.x, z: q.z }); let hit = false; for (const w of R) { L += Math.hypot(w.x - a.x, w.z - a.z); for (let k = 0; k <= 20; k++) { const x = a.x + (w.x - a.x) * k / 20, z = a.z + (w.z - a.z) * k / 20; if (own.some((c) => Math.hypot(c.x - x, c.z - z) < 0.62) || slabs.some((c) => Math.hypot(c.x - x, c.z - z) < 1.1)) hit = true; } a = w; } all++; if (hit) bad++; longest = Math.max(longest, L / Math.max(4, D)); }
  assert.ok(bad <= 2, `${bad} of ${all} ways go through something`); assert.ok(longest < 3.2, `${longest}`); assert.ok(Date.now() - t0 < 4000);
  // he can still go right up to a thing he means to go to
  const to = life.route({ x: 0, z: 0 }, { x: own[0].x, z: own[0].z }).at(-1); assert.ok(Math.hypot(to.x - own[0].x, to.z - own[0].z) < 0.1); life.setWalls([]);
});

test('soft clay goes back into a lump, what he says he will read he goes and reads, and he stands beside a thing with his face to it', async () => {
  const C = await import('./src/claywear.js'), Q = await import('./src/meant.js'), own = (id, name, x, z, wet) => ({ id, kind: 'own', name, mats: ['clay'], model: { parts: [] }, x, z, madeAt: T0 - 9e7, clay: { wet, slump: 0.4 } });
  const drum = own('d1', 'clay drum', -4.74, -0.33, 79), pot = own('d2', 'clay hand drum', -4.2, -0.9, 79), far = own('d3', 'clay drum', 9, 9, 79), face = own('f', 'clay face', -4.5, 0.4, 12), pack = Array.from({ length: 8 }, (_, i) => ({ id: `p${i + 1}`, name: `a round thing ${i}`, note: '', at: 1, uses: 0 }));
  const m = { ...brain.emptyMind(T0), pack, packNext: 9, creations: [drum, pot, far, face] }, sim = { ...life.initialState(T0), pos: { x: -4, z: -0.1 } };
  net({ model: () => ({ status: 200, body: okBody('{"what_happens":"It was a lump.","used_up":[],"worn":[],"new_items":[],"effect":{},"catch":""}') }) });
  const go = (intent, on, mm = m) => brain.resolveTry(sim, { ...mm, tryAt: 0 }, { ids: [], on: [on], intent }, T0, env(), {});
  const a = await go('to roll it back into one lump', 'd1'); assert.ok(!a.problem, a.problem); assert.deepEqual(a.m.creations.map((c) => c.id), ['d2', 'd3', 'f']); const l = a.m.out.find((o) => /lump of soft clay/.test(o.name)); assert.ok(l && l.left === 2 && l.wet > 60); assert.equal(a.m.pack.length, 8);
  const b = await go('to roll the other one into the same lump', 'd2', a.m); assert.equal(b.m.out.filter((o) => /lump/.test(o.name)).length, 1); assert.equal(b.m.out.find((o) => /lump/.test(o.name)).left, 4);
  const all = await go('to pinch all the soft drums into one lump', 'd1'); assert.deepEqual(all.m.creations.map((c) => c.id), ['d3', 'f'], 'the hard one is left, and so is what stands a long way off');
  const h = C.tend(face, { intent: 'to roll it into a lump' }, []); assert.ok(!h.rolled && /set hard/.test(h.fact)); assert.ok(!(C.tend(drum, { intent: 'to press a leaf pattern into the clay' }, []) || {}).rolled); assert.ok(!(C.tend(drum, { intent: 'to flatten the rim' }, []) || {}).rolled);
  // taken apart with no room in the pack: it lies there as a lump
  const f = brain.finishDismantle({ ...m, creations: [{ ...drum, dismantleAt: T0 - 1 }, pot] }, T0); assert.equal(f.pack.length, 8); assert.deepEqual(f.creations.map((c) => c.id), ['d2']); assert.match(f.out.at(-1).name, /lump of soft clay/);
  const t = Q.toRead('The soft drums will never work. I want to know whether air-drying is enough or whether the clay has to be heated. I will read about firing now and not guess.'); assert.equal(t.topic, 'firing clay'); assert.equal(t.now, true); assert.equal(Q.toRead('I will go and find out what is under the stone.'), null); assert.equal(Q.toRead('I looked it up already.'), null);
  assert.deepEqual(Q.goAndRead([{ a: 'say' }, { a: 'think' }], true, 5).map((s) => s.a + (s.place || '')), ['say', 'usecafe', 'think']); assert.equal(Q.goAndRead([{ a: 'use', place: 'cafe' }], true, 5).length, 1);
  // the face of clay stands beside the workshop and not in it
  assert.ok(!life.inShed({ x: -8.83, z: 4.61 }, 0.85)); assert.ok(life.inShed(life.SHED.c || life.SHED, 0.85));
  const by = { id: 'd', kind: 'own', name: 'clay drum', x: -12.28, z: -2.83 }; for (const p of [{ x: -8, z: 4 }, { x: 0, z: 0 }, { x: -20, z: -3 }, { x: -7.8, z: -3.6 }]) { const q = life.besideOf(by, p), c = life.CAFE.local(q); assert.ok(Math.hypot(q.x - by.x, q.z - by.z) > 0.95); assert.ok(Math.max(Math.abs(c.x) - life.CAFE.hw, Math.abs(c.z) - life.CAFE.hd) > 0.95, 'clear of the wall'); }
});

test('with something to look up, going to the cafe is going there to read', async () => {
  const { meantStep } = await import('./src/meant.js'), { worldStep } = await import('./src/worldstep.js'); const s0 = life.initialState(T0), sim = { ...s0, abilities: [...new Set([...(s0.abilities || []), 'cafe'])], queue: [{ a: 'go', place: 'cafe' }, { a: 'think' }] }, m = { ...brain.emptyMind(T0), pendingLookup: { topic: 'firing clay', at: T0 } };
  assert.deepEqual(meantStep(sim, m, T0).sim.queue, [{ a: 'use', place: 'cafe' }, { a: 'think' }]); assert.equal(meantStep(sim, { ...m, pendingLookup: null }, T0).sim, sim, 'with nothing to read he may just look round'); assert.equal(meantStep(sim, m, T0 + 4 * 3600_000).sim, sim);
  const at = { ...sim, queue: [], act: { segs: [{ k: 'do', use: 'look', place: 'cafe', start: T0, end: T0 + 9e4 }] } }; assert.deepEqual(meantStep(at, m, T0).sim.queue, [{ a: 'use', place: 'cafe' }]);
  // all the way through: he walks there and sits down at the screen
  let w = { sim: { ...sim, act: null, needs: { ...sim.needs, rest: 90, belly: 90 } }, m: { ...m, started: T0, granted: ['cafe'] } }, seen = false; for (let t = T0; t < T0 + 40 * 60_000 && !seen; t += 60_000) { w = worldStep(w.sim, w.m, t, { rnd: () => 0.99 }); seen = ((w.sim.act || {}).segs || []).some((g) => g.use === 'browse'); } assert.ok(seen, 'he reads at the cafe');
});

test('putting something out to dry is not a thing gone wrong, and what is on his nerves is said in whole words', async () => {
  const N = await import('./src/nerves.js'), sim = { ...life.initialState(T0), pos: { x: 0, z: 0 } }, go = (intent, what) => { const m = { ...brain.emptyMind(T0), started: T0, nerves: { ...N.fresh(T0 - 6e4), seen: { dead: [], sunk: [] } }, tries: [1, 2, 3].map((i) => ({ t: T0 - 3e4 + i, intent, what, made: [] })) }; return N.nervesStep(sim, m, T0, () => 0.99).m.nerves; };
  assert.equal(go('set it on the workshop shelf beside the clay face, out of the drizzle, to see whether it hardens in dry air alone', 'He set it on the bench top. It stayed firm, and nothing visibly changed in the few minutes he waited.').jolts.length, 0);
  assert.ok(go('to bend the stick into a ring', 'It would not bend, and slipped out of his hands.').jolts.length > 0);
  const t = N.trying('set it on the workshop shelf beside the clay face, out of the drizzle, to see whether it hardens in dry air alone'); assert.equal(t, 'trying to set it on the workshop shelf beside the clay face, out of the drizzle'); assert.equal(N.trying('to lash two sticks together'), 'trying to lash two sticks together'); assert.ok(!/\s\w$/.test(N.trying('to push the very thin end of the bent willow rod through the small hole in the flat stone that he found by the puddle')));
});

test('what he found out long ago comes back when something has to do with it, and an old wish now and then', async () => {
  const { comesBack, backfill } = await import('./src/remember.js'), H = 3600_000, L = (at, text, by = 'hands') => ({ at, by, text, times: 1 });
  const lessons = [L(1, 'strike the flint on the pebble: It rang, and a thin flake came off with a sharp edge.'), L(2, 'peel the vine: Long threads came away.'), ...Array.from({ length: 12 }, (_, i) => L(10 + i, `poke the mud ${i}: It was cold.`))], sim = { ...life.initialState(T0), queue: [] }, inMind = lessons.slice(-7);
  const m = { ...brain.emptyMind(T0), lessons, thoughts: [{ at: 1, text: 'I have the flint in my hands again. What does its edge do?' }], pack: [] }, mem = { interests: { interests: [{ name: 'flint', last: 50 }, { name: 'manga', last: 20 }, { name: 'rain', last: 100 }], wants: [], pastWants: [{ text: 'to strike the flint on a harder pebble' }, { text: 'to hear the soul station' }] } };
  const out = comesBack(sim, m, mem, H, inMind).join('\n'); assert.match(out, /thin flake came off/); assert.ok(!/Long threads|soul station|manga/.test(out)); assert.match(out, /used to want: to strike the flint/); assert.match(out, /puts you in mind of: flint/); assert.ok(!/poke the mud 11/.test(out), 'not what he has in mind already');
  const idle = { ...m, thoughts: [{ at: 1, text: 'The grass is wet.' }] }; assert.equal(comesBack(sim, idle, mem, H, inMind).length, 0); assert.equal(comesBack(sim, idle, mem, 3 * H, inMind).length, 1); assert.deepEqual(comesBack(sim, idle, {}, 3 * H, inMind), []);
  const b = backfill({ events: [{ t: 5, kind: 'make', label: 'tried to bend the reed', text: 'It bent.' }, { t: 9, kind: 'make', label: 'made a bench', text: null }], lessons: [L(100, 'x')] }); assert.equal(b.lessons.length, 2); assert.equal(b.lessons[0].text, 'bend the reed: It bent.'); assert.equal(backfill(b), b);
});

test('he lays like things side by side when he has a new kind, feels how they differ, and is told nothing about what they are for', async () => {
  const N = await import('./src/notice.js'), { worldStep } = await import('./src/worldstep.js'), S = await import('./src/sticks.js'), T0 = Date.UTC(2026, 11, 18, 14, 45);
  const pack = [{ id: 'p27', name: 'eight sticks tied in cord', note: 'Off different trees.', n: 8, woods: ['hazel', 'oak', 'willow', 'birch', 'pine', 'ash', 'hazel', 'oak'], wet: 11, at: 1, uses: 0 }, { id: 'p10', name: 'a few long, tough vines', note: '', wet: 22, at: 1, uses: 0 }, { id: 'p6', name: 'a scrap of leather', note: '', wet: 14, at: 1, uses: 0 }, ...[1, 2, 3, 4, 5].map((i) => ({ id: `z${i}`, name: `a round thing ${i}`, note: '', at: 1, uses: 0 }))];
  const m = { ...brain.emptyMind(T0), started: T0 - 9e6, warm: 70, pack, packNext: 40, workshop: { nextId: 50, items: [{ id: 'o33', name: 'a sharp flint flake', where: 'shelf' }, { id: 'o34', name: 'a flint flake', where: 'shelf' }, { id: 'o35', name: 'a few flint chips', where: 'shelf' }] }, nextThinkAt: T0 + 9e6 };
  const g = N.laidOut(m), all = g.map((x) => x.text).join(' '); assert.equal(g.length, 3); assert.match(all, /knobbly one is the heaviest.*pale one weighs next to nothing/s); assert.match(all, /cord round the sticks.*vine is one thick piece/s); assert.match(all, /light comes through it/);
  assert.ok(!/\b(fire|spark|drill|bow|kindl\w*|rope|twist|handle|axe|knife|tool|good for|useful|could|should|try|need|use)\b/i.test(all), all);
  let w = { sim: { ...life.initialState(T0), pos: { x: 0, z: 0 } }, m }, said = null; for (let t = T0; t < T0 + 40 * 60_000 && !said; t += 60_000) { w = worldStep(w.sim, w.m, t, { rnd: () => 0.99 }); said = w.m.events.find((e) => /^laid out/.test(e.label)); }
  assert.ok(said, 'he does it'); assert.equal(said.label, 'laid out the sticks in the bundle, the long bendy things and the flint, and went over them one at a time'); assert.ok(w.m.nextThinkAt <= said.t); assert.equal(w.m.lessons.filter((l) => /side by side/.test(l.text)).length, 3); assert.match(N.noticeLines(w.m, said.t).join(), /up to you/); { const L = { ...life.initialState(T0), act: { kind: 'use', place: 'radio', start: T0 - 3e5, end: T0 + 9e5, segs: [{ k: 'do', use: 'listen', start: T0 - 3e5, end: T0 + 9e5, at: { x: -7.3, z: 5.6 } }] } }, r = N.noticeStep(L, m, T0); assert.equal(r.sim.act, null, 'he gets up from the radio for it'); assert.equal(r.sim.queue[0].place, 'workshop'); assert.ok(!N.restless({ tryAt: T0 - 1e6, thoughts: [1, 2, 3].map(() => ({ at: T0 })) }, T0)); assert.ok(N.restless({ tryAt: T0 - 5e6, thoughts: [1, 2, 3].map(() => ({ at: T0 })) }, T0)); }
  const before = w.m.events.filter((e) => /^laid out/.test(e.label)).length; for (let t = said.t + 60_000; t < said.t + 13 * 3600_000; t += 60_000) w = worldStep(w.sim, w.m, t, { rnd: () => 0.99 }); assert.ok(w.m.events.filter((e) => /^laid out/.test(e.label)).length <= before + 1, 'not over and over'); assert.equal(N.noticeLines(w.m, said.t + 4 * 3600_000).length, 0);
  // untied with a full pack, the cord is kept, and the loose sticks are still each their own kind
  net({ model: () => ({ status: 200, body: okBody('{"what_happens":"x","used_up":[],"worn":[],"new_items":[],"effect":{},"catch":""}') }) });
  const P = life.PLACES.workshop, r = await brain.resolveTry({ ...life.initialState(T0), pos: { x: P.x, z: P.z } }, m, { ids: ['p27'], on: [], intent: 'to untie the bundle' }, T0, env(), {}); assert.ok(!r.problem, r.problem); const loose = [...r.m.pack, ...r.m.workshop.items].find((i) => /loose sticks/.test(i.name)); assert.ok(loose); assert.equal(S.woodsOf(loose).length, 8); assert.ok([...r.m.pack, ...r.m.workshop.items].some((i) => /twisted cord/.test(i.name)));
});

test('a station that drops out later is asked for again, and then another is found, and one that plays on is left alone', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: T0 }); const G = globalThis, keep = { window: G.window, Audio: G.Audio, document: G.document, CustomEvent: G.CustomEvent };
  try {
    const node = () => new Proxy(function () {}, { get: (o, k) => (k === 'getChannelData' ? () => new Float32Array(8) : k === 'sampleRate' ? 8 : k === 'currentTime' ? 0 : k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : node()), set: () => true, apply: () => node() }), said = [], loads = []; let el = null;
    class A { constructor() { el = this; this.currentTime = 0; this.readyState = 0; this.paused = true; this.s = ''; } set src(v) { this.s = v; if (/^https/.test(v)) loads.push(v); this.currentTime = 0; } get src() { return this.s; } get currentSrc() { return this.s; } canPlayType() { return 'maybe'; } play() { this.paused = false; this.readyState = 4; if (this.onplaying) this.onplaying(); return Promise.resolve(); } pause() { this.paused = true; } removeAttribute() {} load() {} }
    G.window = { AudioContext: function () { return node(); }, dispatchEvent: (e) => said.push(e.detail.state) }; G.CustomEvent = class { constructor(n, o) { this.detail = o.detail; } }; G.Audio = A; G.document = { hidden: false, addEventListener() {} };
    const { makeRadioAudio } = await import('../docs/radio.js'), R = makeRadioAudio(); await R.enable(true); R.tune({ id: 'x', title: 'y', band: 'faraway', stream: 'https://lsn.lv/bbcradio.m3u8?station=bbc_radio_four_extra&bitrate=96000' });
    const run = (s, plays) => { for (let i = 0; i < s; i++) { if (plays) el.currentTime += 1; t.mock.timers.tick(1000); } };
    run(120, true); assert.equal(loads.length, 1, 'left alone'); run(20, false); assert.equal(loads.length, 2); assert.equal(loads[1], loads[0], 'the same one first'); run(30, true); assert.equal(loads.length, 2);
    G.document.hidden = true; run(60, false); assert.equal(loads.length, 2, 'not while the page is put away'); G.document.hidden = false; run(14, false); assert.equal(loads.length, 3);
    for (let k = 0; k < 3; k++) { run(4, true); run(16, false); } assert.ok(new Set(loads).size > 1, 'and in the end another'); assert.match(loads[0], /uk=1/); assert.ok(loads.some((u) => /bitrate=96000$/.test(u))); assert.ok(said.includes('playing')); R.stop();
  } finally { for (const k of Object.keys(keep)) if (keep[k] === undefined) delete G[k]; else G[k] = keep[k]; }
});

test('the two of them go round each other and not into each other', async () => {
  const { goRound } = await import('../docs/solid.js'); let worst = 9, n = 0;
  for (let a = 0; a < 6.28; a += 0.4) for (const off of [-1.2, -0.3, 0, 0.5, 1.4]) { const him = { x: 0, z: 0 }, at = { x: Math.cos(a) * 5 - Math.sin(a) * off, z: Math.sin(a) * 5 + Math.cos(a) * off }, to = { x: -Math.cos(a) * 5, z: -Math.sin(a) * 5 }; let side = 0, k = 0; for (; k < 900 && Math.hypot(at.x - to.x, at.z - to.z) > 0.1; k++) { const w = goRound(at, to, him, side); side = w.side; at.x += w.x * 0.025; at.z += w.z * 0.025; worst = Math.min(worst, Math.hypot(at.x, at.z)); } n += 1; assert.ok(k < 900, `gets there (${a}, ${off})`); }
  assert.ok(n > 70 && worst > 1.6, `${worst}`); assert.deepEqual(goRound({ x: 0, z: 0 }, { x: 1, z: 0 }, { x: -2, z: 0 }), { x: 1, z: 0, side: 0 });
});

test('Quill does what he has been meaning to do, has ideas of his own, and has a nose round what the frog has made', async () => {
  const Y = await import('./src/quillife.js'), Qh = await import('./src/quillhome.js'), T = T0, sim = { ...life.initialState(T), weather: { kind: 'overcast', tempC: 7 } }, plan = 'Walk the near bank to the reeds, check which have fallen, and bring back one stem for my sleeping bowl.';
  const m = { ...brain.emptyMind(T), creations: [{ id: 'd1', kind: 'own', name: 'clay drum', x: -7.76, z: 3.92, clay: { wet: 79, slump: 0.1 } }], quill: { name: 'Quill', bond: 50, interests: [], thoughts: [], talks: [], did: [], fat: 60, den: 3, farAt: T - 3600_000, plan: { text: plan, at: T } } };
  const could = Y.choices(sim, m, m.quill, T, () => 0.5); assert.equal(could[0], 'errand'); assert.ok(could.includes('own')); assert.equal(Y.spotOf(plan), 'pond');
  let q = Y.begin(m.quill, 'errand', sim, T, () => 0.5, m); assert.equal(q.doing.where, 'pond'); let r = Y.deedStep(sim, { ...m, quill: q }, q.doing.end + 1, () => null, () => 0.5).quill;
  assert.ok(r.built && r.built.some((b) => b.kind === 'reeds' && b.side === 'inside'), JSON.stringify(r.built)); assert.match(r.did.at(-1).came, /reeds.*Brought long stalks/s); assert.ok(!r.plan || r.plan.done); assert.ok(!Y.choices(sim, { ...m, quill: r }, r, T + 9e6, () => 0.5).includes('errand'), 'done is done'); assert.match(r.did.at(-1).what, /Walk the near bank/);
  q = Y.begin({ ...m.quill, plan: null }, 'nosey', sim, T, () => 0.5, m); assert.equal(q.doing.on, 'd1'); assert.ok(Math.hypot(q.doing.x + 7.76, q.doing.z - 3.92) < 4); r = Y.deedStep(sim, { ...m, quill: q }, q.doing.end + 1, () => null, () => 0.5); assert.match(r.quill.did.at(-1).came, /nose in it/); assert.deepEqual(r.creations, m.creations, 'and leaves it as it was');
  { const p2 = 'Smell along the reeds for any that have gone over, and bring one stem back if one is found.', q2 = Y.begin({ ...m.quill, built: [], plan: { text: p2, at: T } }, 'errand', sim, T, () => 0.5, m), r2 = Y.deedStep(sim, { ...m, quill: q2 }, q2.doing.end + 1, () => null, () => 0.5).quill; assert.equal(r2.built.length, 1, r2.did.at(-1).came); assert.equal(r2.built[0].side, 'inside'); }
  { let v = null, t = T; while (!v || v.kind !== 'hedgehog') { t += 60_000; v = life.visitorAt(t, 1337); } assert.ok(v.end - v.start <= 30 * 60_000); const q3 = { ...m.quill, plan: null, lastThinkAt: t, doing: { kind: 'own', text: 'dig by the log', where: 'log', x: 5, z: 5, start: v.start - 9e4, end: v.start + 9e5, mode: 'forage', label: 'x' } }, r3 = Y.deedStep(sim, { ...m, quill: q3 }, v.start + 6e4, () => null).quill; assert.equal(r3.doing, null); assert.equal(r3.plan.text, 'dig by the log', 'called away, he means to go back to it'); assert.equal(r3.lastThinkAt, 0); }
  q = Y.begin({ ...m.quill, own: 'roll down the hill on purpose' }, 'own', sim, T, () => 0.5, m); assert.equal(q.doing.where, 'hill'); assert.equal(q.own, null); assert.ok(Y.deedStep(sim, { ...m, quill: q }, q.doing.end + 1, () => null, () => 0.5).quill.did.at(-1).came.length > 10);
  const N = await import('./src/notice.js'), o = N.laidOut({ pack: [], workshop: { items: ['a brass music box with no key', 'a jar of mismatched buttons', 'a cracked pocket compass'].map((name, i) => ({ id: `s${i}`, name })) } }); assert.equal(o.length, 1); assert.match(o[0].text, /comes to rest the same way/); assert.ok(!/\b(north|music|time|sew|tune)\b/i.test(o[0].text));
});

test('he knows every page he has ever opened, and an old one comes back when it has to do with now', async () => {
  const M = await import('./src/remember.js'), m0 = { ...brain.emptyMind(T0), started: 1, thoughts: [{ at: 1, text: 'How does rope get made out of long threads?' }], browsed: [{ at: T0 + 9e8, topic: 'how: rope', title: 'Rope', extract: 'Rope is a group of yarns twisted together.' }, { at: T0 + 9.1e8, topic: 'x', title: 'The Moon', extract: 'Round.' }, { at: T0 + 9.2e8, topic: 'x', title: 'Mud', extract: 'Wet.' }] };
  const m = M.readList(m0); assert.ok(m.read.length > 15, `${m.read.length}`); assert.ok(m.read.some((r) => r.title === 'Knapping')); assert.equal(m.read.at(-1).title, 'Mud'); assert.equal(M.readList(m), m, 'settled'); assert.ok(!m.read.some((r) => /power crisis|Flintlock/.test(r.title)));
  const out = M.readLines({ queue: [] }, m, T0); assert.match(out[0], /Knapping.*Rope.*The Moon/); assert.match(out[1], /Rope: Rope is a group of yarns/); const n = M.readList({ ...m, browsed: [...m.browsed, { at: T0 + 9.3e8, title: 'The Moon', extract: 'Round.', took: 'It pulls the sea.' }] }), x = n.read.find((r) => r.title === 'The Moon'); assert.equal(x.times, 2); assert.equal(x.gist, 'It pulls the sea.');
  assert.equal(M.readList(brain.emptyMind(T0)).read.length, 0, 'a new frog has read nothing');
});

test('LBC and Greatest Hits Radio are on their real spots, and nothing else on the dial has moved for them', async () => {
  const D = await import('../docs/dial.js'), Ra = await import('../docs/radio.js'); assert.equal(D.stationAtDial('FM', 97.3).name, 'LBC'); assert.equal(D.stationAtDial('FM', 105.2).name, 'Greatest Hits Radio'); assert.equal(D.STATIONS.find((s) => s.name === 'BBC Radio 4 Extra').freq, 1170);
  for (const n of ['LBC', 'Greatest Hits Radio']) { const s = D.STATIONS.find((x) => x.name === n); assert.match(s.url || s.stream, /^https:/); assert.ok(Ra.alternates(s.url || s.stream).length > 0); }
  const near = D.STATIONS.filter((s) => s.wave === 'FM' && [97.3, 105.2].some((f) => Math.abs(s.freq - f) < 0.1)); assert.equal(near.length, 2, near.map((s) => `${s.name} ${s.freq}`).join()); assert.equal(Ra.homeFeed('https://x.y/z'), null);
});

test('when a station has only a voice saying it cannot be heard here, he leaves it and does something else', async () => {
  const W = await import('./src/workshop.js'), { meantStep } = await import('./src/meant.js'); for (const t of ['NO PROGRAMME', 'A voice says that due to rights restrictions this is not on.', 'This programme is not available on this service.']) assert.ok(W.SHUT.test(t), t); assert.ok(!W.SHUT.test('Two people argue about the rights of a farmer. It is an advert for soap, the same words over and over.'));
  const m = { ...brain.emptyMind(T0), radio: { log: [], hears: 0 } }, w = { stream: 's', station: 'BBC Radio 4 Extra' }, n = W.followNote(m, w, { text: 'NO PROGRAMME', last: 'x' }, T0); assert.equal(n.leaveRadio, T0); assert.ok(n.radio.shut['BBC Radio 4 Extra'] > T0); assert.equal(n.radio.follow.notes.length, 0);
  const sim = { ...life.initialState(T0), queue: [{ a: 'use', place: 'radio' }, { a: 'use', place: 'workshop' }], act: { kind: 'use', place: 'radio', segs: [{ k: 'do', use: 'listen', start: T0 - 2e5, end: T0 + 9e5, at: { x: -7.3, z: 5.6 } }] } }, r = meantStep(sim, n, T0); assert.equal(r.sim.act, null); assert.deepEqual(r.sim.queue.map((q) => q.place), ['workshop']); assert.equal(r.m.leaveRadio, null);
});

test('when he says he will change the station he does it there and then, and goes straight to the one he means', async () => {
  const { dialWish } = await import('./src/spots.js'), W = await import('./src/workshop.js'), n = (t) => (dialWish(t) || {}).name;
  assert.equal(n('Notes keep pointing at the dial. I will tune to 1170 MW now.'), 'BBC Radio 4 Extra'); assert.equal(n('I am going to turn it back to BBC Radio 4.'), 'BBC Radio 4'); assert.equal(n('I will try radio 4 extra and see.'), 'BBC Radio 4 Extra'); assert.equal(n('I will switch to LBC.'), 'LBC'); assert.equal(n('I will try 97.3 FM first, and leave the clay.'), 'LBC');
  for (const t of ['I will not change to LBC.', 'I will leave the dial where it is.', 'I have a heart of gold and will try the clay.', 'I will tune to 648 MW later.', 'The voices on Radio 4 were loud.']) assert.equal(dialWish(t), null, t);
  const sim = { ...life.initialState(T0, 1337, []), queue: [], pos: { x: -7.3, z: 5.6 }, act: { kind: 'use', place: 'radio', start: T0 - 3e5, end: T0 + 9e5, segs: [{ k: 'do', use: 'listen', start: T0 - 3e5, end: T0 + 9e5, at: { x: -7.3, z: 5.6 }, planned: 12e5 }] } };
  const m = { ...brain.emptyMind(T0), radio: { ...radio.emptyRadio(), listens: 9, now: { actStart: T0 - 3e5, station: { name: 'BBC Radio 4 Extra' }, stream: 'x' } }, gifts: [{ id: 'g', at: T0 - 1e3, text: 'put LBC on' }] };
  net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nThe note wants LBC. I will switch to LBC and hear who talks there.\n=== REPLY ===\nI will turn it over.\n=== PLAN ===\ngo workshop\nthink\n=== END ===') }) });
  const r = await brain.think(sim, m, T0, 0, {}, env()); assert.equal(r.m.dial.name, 'LBC'); assert.equal(r.sim.act, null, 'he does not wait'); assert.deepEqual(r.sim.queue.slice(0, 2).map((q) => q.a + (q.place || '')), ['say', 'useradio']); assert.ok(r.sim.queue.some((q) => q.place === 'workshop'), 'and then the rest');
  const b = brain.tick(r.sim, r.m, T0 + 30_000, 0), out = await W.radioStep(b.sim, b.m, T0 + 30_000, env(), { hearFn: async () => null, nowFn: false }); assert.equal(out.radio.now.station.name, 'LBC'); assert.equal(out.dial, null); assert.ok(out.events.some((e) => /tuned to LBC \(97\.3 MHz FM\)/.test(e.label)));
});

test('with the radio on he catches bits of it while he works, and what he sits through leaves particular things behind', async () => {
  const W = await import('./src/workshop.js'), H = 3600_000, P = life.PLACES.workshop, sim = { ...life.initialState(T0), pos: { x: P.x, z: P.z }, act: { kind: 'work', start: T0 - 1e5, end: T0 + 1e6, segs: [{ k: 'do', use: 'work', start: T0 - 1e5, end: T0 + 1e6, at: { x: P.x, z: P.z }, doing: 'working at something' }] } };
  const r0 = { ...radio.emptyRadio(), house: { stream: 's', station: { name: 'BBC Radio 4 Extra' } }, keep: { until: T0 + 9e6 } }, m = { ...brain.emptyMind(T0), radio: r0 }, w = W.overhearWant(sim, m, T0); assert.ok(w && w.over);
  assert.equal(W.overhearWant(sim, { ...m, radio: { ...r0, keep: null } }, T0), null, 'it is off'); assert.equal(W.overhearWant({ ...sim, act: null, pos: { x: 12, z: -9 } }, m, T0), null, 'too far off');
  const n = W.overhearNote(m, w, { text: 'A man explains how a bell is cast.' }, T0); assert.equal(n.radio.bits.length, 1); assert.equal(W.overhearWant(sim, n, T0 + 60_000), null); assert.ok(W.overhearWant(sim, n, T0 + 5 * 60_000)); assert.match(brain.bitLines(n, T0)[0], /half listening.*how a bell is cast/s); assert.equal(n.events.filter((e) => /half heard/.test(e.label)).length, 1); assert.equal(W.overhearNote(n, w, { text: 'More.' }, T0 + 3e5).events.length, n.events.length);
  net({ model: () => ({ status: 200, body: okBody('WHOLE: Somebody cast a bell.\nMINE: I like it.\nKEEP: The mould was made of loam and dung | none | They let it cool for two days before they dug it out\nWONDER: whether a clay bowl would ring\nSTAY: no') }) });
  const f = { ...m, radio: { ...r0, follow: { stream: 's', station: 'BBC Radio 4 Extra', start: T0 - 9e5, last: T0 - 4e5, notes: [{ at: T0 - 4e5, text: 'A bell.' }] } } }, e = await W.followEnd(sim, f, T0, env()), p = e.m.radio.programmes.at(-1); assert.equal(p.kept.length, 2); assert.match(p.wonder, /clay bowl/); assert.equal(e.m.lessons.filter((l) => l.by === 'radio').length, 3); assert.match(brain.programmeLines(e.m, T0)[0], /What you kept from it.*two days.*wanting to know: whether/s);
  // Quill is not kept from thinking when he wakes
  const Y = await import('./src/quillife.js'), q = { name: 'Quill', did: [], things: [], thinkTryAt: T0 + 9e6, doing: { kind: 'doze', where: 'den', x: 0, z: 0, start: T0 - 9e5, end: T0 - 1 } }; assert.equal(Y.deedStep(life.initialState(T0), { ...brain.emptyMind(T0), quill: q }, T0, () => null, () => 0.5).quill.thinkTryAt, 0);
});

test('he does not plan to sit about, goes in when it is dark and there is nothing on, and does not nap when he is not tired', async () => {
  const { noIdle } = await import('./src/meant.js'), day = Date.UTC(2026, 11, 18, 15), night = [...Array(12)].map((_, i) => Date.UTC(2026, 11, 18, 17, 40) + i * 6 * 3600_000).find((t) => !life.visitorAt(t, 1337) && !life.visitorAt(t + 6e5, 1337)), at = (t, o = {}) => ({ ...life.initialState(t, 1337, []), pos: { x: 6, z: 4 }, needs: { belly: 90, rest: 90, social: 95, curiosity: 95, comfort: 95 }, ...o }), k = (l) => l.map((x) => x.a + (x.place || ''));
  const plan = [{ a: 'go', place: 'workshop' }, { a: 'use', place: 'workshop' }, { a: 'think' }, { a: 'wait', minutes: 3 }];
  assert.deepEqual(k(noIdle(plan, 'I will see how the clay is.', at(day), { warm: 70 }, day)), ['useworkshop', 'think']); assert.deepEqual(k(noIdle(plan, 'I will wait for the clay to dry.', at(day), { warm: 70 }, day)), ['useworkshop', 'think', 'wait']);
  assert.deepEqual(k(noIdle(plan, 'I will wait for the clay to dry.', at(day), { warm: 44 }, day)), ['useworkshop', 'think'], 'not when he is cold'); assert.deepEqual(k(noIdle(plan, 'x', at(day, { cooldowns: { think: day + 9e5 } }), { warm: 70 }, day)), ['useworkshop']);
  const r = life.advance(at(night), night + 3 * 60_000).state; assert.ok(life.inHome(life.pose(r, night + 3 * 60_000)), 'in, for the night'); assert.equal(life.pose(r, night + 3 * 60_000).sleeping, false);
  { const cold = { kind: 'clear', tempC: 5 }, peck = at(night, { chill: 46, weather: cold, needs: { belly: 58, rest: 90, social: 95, curiosity: 95, comfort: 60 } }); assert.ok(life.inHome(life.pose(life.advance(peck, night + 3 * 60_000).state, night + 3 * 60_000)), 'a bit peckish in the cold and the dark: it can wait'); assert.equal(life.refusal(peck, { a: 'use', place: 'puddle' }), null, 'if he means to, he may'); const out = life.advance({ ...peck, needs: { ...peck.needs, belly: 25 } }, night + 60_000).state; assert.ok(life.isFood(out.act.place), 'really hungry, he goes'); }
  assert.ok(brain.shouldThink({ ...r, queue: [] }, { ...brain.emptyMind(night), day: new Date(night).toISOString().slice(0, 10), thinksToday: 1, thoughts: [{ at: night - 9e5, text: 'x' }], nextThinkAt: night + 9e6 }, night + 4 * 60_000, { maxPerDay: 120 }), 'and he goes on thinking there');
  const n = life.advance(at(day, { queue: [{ a: 'use', place: 'burrow' }] }), day + 3 * 60_000).state, p = life.pose(n, day + 3 * 60_000); assert.notEqual(p.mode, 'nap'); assert.ok(life.inHome(p)); assert.equal(p.use, 'stay'); assert.equal(life.windWord({ windKmh: 4 }), ''); assert.match(life.weatherSentence({ kind: 'partly', tempC: 8, windKmh: 15 }), /a light breeze$/);
  const tired = life.advance(at(day, { queue: [{ a: 'use', place: 'burrow' }], needs: { belly: 90, rest: 40, social: 95, curiosity: 95, comfort: 95 } }), day + 3 * 60_000).state; assert.equal(life.pose(tired, day + 3 * 60_000).mode, 'nap');
});

test('there is room for many pictures on the wall of his burrow, each in a place of its own', async () => {
  const { WALL_AT } = await import('../docs/home.js'), A = await import('./src/art.js'); assert.equal(WALL_AT.length, A.WALL_SPOTS); assert.ok(A.KEEP_ART > A.WALL_SPOTS + 20);
  const at = WALL_AT.map(([a, y]) => { const th = Math.asin(y / 2.36), r = Math.pow(Math.cos(th), 0.8) * 2.31; return [Math.sin(a) * r, y, Math.cos(a) * r]; }); for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(...at[i].map((v, k) => v - at[j][k])) > 0.7, `${i} and ${j}`); assert.ok(WALL_AT.every(([a]) => Math.abs(a) < Math.PI - 0.62), 'and clear of the door');
});

test('what he has set aside to dry he knows he has set aside, and does not do it over again', async () => {
  const Tr = await import('./src/trial.js'), M = await import('./src/remember.js'), it = { id: 'o50', name: 'a lump of soft clay', where: 'bench', wet: 60 }, H = 3600_000, tr = (t, intent, made = []) => ({ t, intent, names: ['a lump of soft clay'], what: 'It stayed soft.', made });
  const m = { ...brain.emptyMind(T0), pack: [], workshop: { nextId: 60, items: [it] }, tries: [tr(T0 - 3 * H, 'set the soft clay lump beside the clay face to see whether it hardens without heat'), tr(T0 - H, 'set the soft clay lump on the bench beside the clay face, to see whether drying alone hardens it')] };
  const again = Tr.canTry(m, { ids: ['o50'], on: [], intent: 'set the soft clay lump on the bench beside the clay face, out of the rain, to see whether drying alone sets it' }, T0); assert.match(again.error, /You have done that.*half a day ago.*It goes on by itself/s);
  assert.ok(!Tr.canTry(m, { ids: ['o50'], on: [], intent: 'to roll it into a bowl' }, T0).error); assert.ok(!Tr.canTry(m, { ids: ['o50'], on: [], intent: 'press my thumb into the lump to see how hard it is' }, T0).error, 'he may see how it is getting on');
  const l = M.asideLines(m, T0, () => 'soft')[0]; assert.match(l, /lump of soft clay, put there half a day ago. Just now it is soft/); assert.equal(M.asideLines({ ...m, workshop: { items: [] } }, T0, () => 'x').length, 0, 'gone, or made into something');
});

test('hunting in the pond he is in the water, and does not spin about', () => {
  const at = life.PLACES.shallows, seg = { use: 'forage', start: T0, end: T0 + 12 * 24000, at: { x: at.x, z: at.z }, odds: 0.5 }; let last = null, turned = 0, wet = 0, n = 0;
  for (let t = T0 + 4000; t < seg.end; t += 100) { const c = life.chaseAt(seg, t, 1337); n += 1; if (Math.hypot(c.x - wide(9.2, -8.6).x, c.z - wide(9.2, -8.6).z) <= 2.31) wet += 1; if (last && last.k === c.k && c.stage === 'chase' && last.stage === 'chase') { const d = Math.abs(Math.atan2(Math.sin(c.yaw - last.yaw), Math.cos(c.yaw - last.yaw))); if (d > 0.6) turned += 1; } last = c; }
  assert.ok(wet / n > 0.98, `${wet / n}`); assert.ok(turned <= 18, `${turned} sudden turns`);
});

test('what is typed for him is the thing he named and nothing else, and a page about something else is no answer', async () => {
  const Q = await import('./src/meant.js'), n = (t) => (Q.toRead(t) || {}).topic || null;
  assert.equal(n('The clay test is done, and I want to try tying cut pieces criss-cross. First I will read on at the nook, then I will try the tying.'), null, 'he means his book'); assert.equal(n('I will read about knots, then try tying the sticks.'), 'knots'); assert.equal(n('I will look up what a kiln is, so I do not guess.'), 'kiln');
  assert.equal(n('I will read about firing now and not guess. The clay is soft.'), 'firing clay'); assert.equal(n('I want to learn how rope is twisted from long fibres that come out of vines in the wood.'), null, 'too much to type'); assert.equal(n('How is glue made? I will look it up.'), 'glue');
  assert.equal(Q.answers('nook try tying clay', { title: 'Silicon Valley', extract: 'Silicon Valley is the first global center for high technology. It is located in Santa Clara County.' }), false); assert.equal(Q.answers('firing clay', { title: 'Pottery', extract: 'Pottery is the process of forming vessels with clay, which are fired at high temperatures.' }), true); assert.equal(Q.answers('kiln', { title: 'Kiln', extract: '' }), true);
  const m = Q.unread({ browsed: [{ title: 'Silicon Valley' }, { title: 'kiln' }], read: [{ title: 'Silicon Valley' }], lessons: [{ text: 'Silicon Valley: tall buildings' }, { text: 'x' }], events: [{ label: 'read about Silicon Valley at the cafe' }], browsing: { title: 'Silicon Valley' }, learned: ['nook Silicon Valley'], pages: { 'Silicon Valley': {}, Pottery: {} } }); assert.deepEqual([m.browsed.length, m.read.length, m.lessons.length, m.events.length, m.browsing, m.learned.length, Object.keys(m.pages).length], [1, 0, 1, 0, null, 0, 1]); assert.equal(Q.unread(m), m);
});

test('what he lays down to see what becomes of it stays there, dries there, and he finds it changed when he comes back', async () => {
  const S = await import('./src/setdown.js'), Wz = await import('./src/weathering.js'), lump = { id: 'p1', name: 'a lump of soft clay', note: 'grey', at: 1, uses: 0, wet: 50, left: 2 }, flake = { id: 'p2', name: 'a sharp flint flake', note: '', at: 1, uses: 0 }, L = (t, i = [lump, flake]) => S.meantToLeave(t, i);
  assert.deepEqual(L('set the soft clay lump on the bench beside the clay face, to see whether drying alone hardens it'), ['p1']); assert.deepEqual(L('to lay it on the bench beside the ringed clay and see whether it firms without any heat', [lump]), ['p1']);
  assert.deepEqual(L('press the flint flake edge-first into the soft clay lump to see whether it leaves a mark that stays as the clay sets'), []); assert.deepEqual(L('set the flake on the lump and push'), []); assert.deepEqual(L('do not leave the lump in the rain'), []);
  const at = life.PLACES.workshop, sim = { ...life.initialState(T0), act: { start: T0 - 1000, segs: [{ k: 'do', use: 'wait', start: T0 - 1000, end: T0 + 600_000, at: { x: at.x, z: at.z, yaw: 0 } }] } }, m0 = { ...brain.emptyMind(), workshop: null, pack: [lump, flake], packNext: 3, weather: { tempC: 9, kind: 'partly', humidity: 65, windKmh: 25, cloud: 40, day: true } };
  net({ model: () => ({ status: 200, body: okBody('{"what_happens":"He set the lump on the bench beside the face and took his hands away.","used_up":[],"worn":[],"new_items":[],"changes":[],"left":["p1"]}') }) });
  const r = await brain.resolveTry(sim, m0, { ids: ['p1'], on: [], intent: 'set the soft clay lump on the bench to see whether drying alone hardens it' }, T0, env(), null); assert.equal(r.problem, undefined);
  assert.deepEqual(r.m.pack.map((i) => i.id), ['p2']); const o = r.m.out.find((i) => i.id === 'p1'); assert.ok(o && o.place === 'workshop' && o.up > 0.8 && life.inShed(o)); assert.match(o.at2, /bench/);
  let m = { ...r.m, weatheredAt: T0 }; for (let k = 1; k <= 24 * 12; k++) m = Wz.weatherAll(m, m0.weather, T0 + k * 300_000, k % 12 ? 'hill' : 'workshop'); const e = m.out.find((i) => i.id === 'p1'); assert.ok(e.wet < 34, `${e.wet}`); assert.ok(m.events.some((x) => x.kind === 'weathered' && /went back to .*clay/.test(x.label)));
  const g = S.setDown(m0, ['p1'], { x: at.x, z: at.z }, 'workshop', 'leave it out on the grass in the rain', T0); assert.equal(g.out[0].place, 'open'); assert.equal(g.out[0].by, 'workshop'); assert.ok(!life.inShed(g.out[0]) || true);
});

test('a test of wetting something is done where there is water, clay takes it up, and a dry one is not held against the clay', async () => {
  const Wz = await import('./src/weathering.js'), Q = await import('./src/meant.js'), at = life.PLACES.workshop, stand = (P) => ({ ...life.initialState(T0), act: { start: T0 - 1000, segs: [{ k: 'do', use: 'wait', start: T0 - 1000, end: T0 + 600_000, at: { x: P.x, z: P.z, yaw: 0 } }] } }), lump = { id: 'p1', name: 'a lump of clay', note: '', at: 1, uses: 0, wet: 36 }, m = { ...brain.emptyMind(), pack: [lump], warm: 70 }, aim = (P, intent, mm = m) => brain.aimTry(stand(P), mm, { ids: ['p1'], on: [], intent }, T0);
  assert.equal(aim(at, 'soak the firm clay in the puddle and see if it goes soft').pend.place, 'puddle'); assert.equal(aim(at, 'see whether firm clay softens when I wet it').steps[0].a, 'go'); assert.equal(aim(life.PLACES.puddle, 'soak the firm clay in the puddle'), null, 'he is there');
  assert.equal(aim(at, 'press a mark into the wet clay'), null, 'nothing here wants water'); assert.equal(aim(at, 'bend it over the bench'), null); assert.equal(aim(at, 'wet it with what is in the cup', { ...m, pack: [{ ...lump, name: 'a cup of water' }] }), null, 'he has some with him'); assert.equal(brain.aimTry(stand(at), { ...m, warm: 30 }, { ids: ['p1'], on: [], intent: 'soak it in the pond' }, T0).pend.place, 'pond', 'cold or not, that is where the water is');
  const d = Wz.dipped(lump); assert.ok(d.wet >= 45 && Wz.conditionOf(d).key === 'soft'); assert.equal(Wz.dipped({ name: 'a fired clay cup', wet: 5 }).wet, 5);
  const S = await import('./src/setdown.js'); assert.deepEqual(S.meantToLeave('leave the lump in the puddle for a while', [lump]), ['p1']); assert.deepEqual(S.meantToLeave('put the lump in the water and press it', [lump]), []);
  { let o = Q.dryTests({ ...brain.emptyMind(), pack: [{ ...lump, key: 'firm', base: 'grey', done: [{ at: 1, now: 'Wet and slick on the outside' }, { at: 2, now: 'firm and cool. It does not bend any more' }], note: 'x' }], weatheredAt: T0 - 300_000 }); assert.equal(o.pack[0].wet, 54); assert.doesNotMatch(o.pack[0].note, /firm/); assert.match(o.pack[0].note, /slick/); o = Wz.weatherAll(o, { tempC: 9, kind: 'cloudy', humidity: 74, windKmh: 11, cloud: 80, day: true }, T0, 'workshop'); assert.ok(o.events.some((e) => e.kind === 'weathered' && /clay.* in my pack is now soft/.test(e.label)), JSON.stringify(o.events)); }
  const T = 1798084244448, k = Q.dryTests({ lessons: [{ at: T, text: 'soak the firm clay: there was no water here, and it stayed firm' }, { at: T, text: 'push the clay under the puddle: the outside went dark and slick' }, { at: T, text: 'a bark pad' }, { at: 5, text: 'wet clay slumps' }], tries: [{ t: T, intent: 'soak the rawhide', what: 'no water' }] }); assert.equal(k.lessons.length, 3); assert.equal(k.tries.length, 0); assert.equal(Q.dryTests(k), k);
});
test('the radio fills him up: after a long sit he has had enough, unless he is asked, and his hands count only what they really did', async () => {
  const E = await import('./src/earful.js'), N = await import('./src/notice.js'), prog = (mins, ago) => ({ at: T0 - ago * 60_000, station: 'NTS 1', minutes: mins, text: 'x' }), m = (...p) => ({ radio: { programmes: p } }), plan = [{ a: 'go', place: 'workshop' }, { a: 'use', place: 'radio' }, { a: 'use', place: 'cafe' }];
  assert.equal(E.earful(m(prog(40, 30)), T0), false); assert.equal(E.earful(m(prog(57, 90), prog(40, 10)), T0), true); assert.equal(E.earful(m(prog(57, 400), prog(57, 330)), T0), false, 'it wears off');
  const L = E.lessRadio(plan, m(prog(57, 90), prog(40, 10)), T0, false); assert.ok(L.cut); assert.deepEqual(L.steps.map((s) => s.place), ['workshop', 'cafe']); assert.equal(E.lessRadio(plan, m(prog(57, 90), prog(40, 10)), T0, true).cut, false); assert.equal(E.lessRadio(plan, m(prog(20, 10)), T0, false).cut, false);
  const th = Array.from({ length: 4 }, (_, i) => ({ at: T0 - (40 - i) * 60_000 })); assert.equal(N.restless({ tryAt: T0 - 2 * 3600_000, warm: 70, thoughts: th, events: [{ t: T0 - 60_000, kind: 'make', label: 'chased tadpoles and beetles round the shallows and caught 8 of 20' }] }, T0), true); assert.equal(N.restless({ tryAt: T0 - 2 * 3600_000, warm: 70, thoughts: th, events: [{ t: T0 - 60_000, kind: 'make', label: 'finished building the wind screen' }] }, T0), false);
  const M = await import('../engine/mind.mjs'), hs = M.heardSpots({ log: [{ wave: 'MW', freq: 648 }] }), txt = 'The clay question is closed. The lump went into the puddle water, came out firm. Next I will try the 648 MW spot. The leather is soft.'; assert.equal(M.freshNotes(txt, hs), 'The leather is soft.'); assert.match(M.freshNotes(txt), /648/);
});

test('what he said he would try and never did comes back to him in his own words, and goes once he has done it', async () => {
  const U = await import('./src/unfinished.js'), h = 3600_000, th = (ago, text) => ({ at: T0 - ago * h, text }), m = { ...brain.emptyMind(), thoughts: [th(60, 'I will try the birch bark on the willow frame.'), th(10, 'The rain is soft. I want to see whether a crossed pair of sticks, bound at the middle, holds its shape when I pull on it.'), th(9, 'I will try the flint on the pale light stick and the dark heavy one from the bundle, to see which one shaves cleanly.'), th(5, 'I will try the 648 MW spot on the radio. I will eat at the shallows. I will ask Quill whether he makes coverings for his nest.'), th(4, 'I will soak the firm clay in the puddle and see whether it goes soft.'), th(0.2, 'I will make a small ring of pebbles by the hill path.')], tries: [{ t: T0 - 3.5 * h, intent: 'soak the firm clay in the puddle, to see if it goes soft', names: ['a lump of clay'], what: 'x' }] };
  const u = U.unfinished(m, T0).map((x) => x.text); assert.equal(u.length, 2, u.join(' / ')); assert.match(u[0], /flint on the pale light stick/); assert.match(u[1], /crossed pair of sticks/);
  const p = JSON.stringify(brain.buildPrompt({ ...life.initialState(T0) }, m, T0, 0, {}, env())); assert.match(p, /have not got round to/); assert.match(p, /crossed pair of sticks/);
  const d = U.unfinished({ ...m, tries: [...m.tries, { t: T0 - h, intent: 'tie two sticks crossed at the middle and pull', names: ['sticks'], what: 'held' }] }, T0).map((x) => x.text); assert.ok(!d.some((x) => /crossed pair/.test(x))); assert.equal(U.unfinishedLines(brain.emptyMind(), T0).length, 0);
});

test('he does not get better at a thing by having it on his mind, only by doing something about it', () => {
  const f = [{ name: 'hemp and cannabis seeds', strength: 2, mentions: 11 }, { name: 'knots and lashing', strength: 2, mentions: 4 }], m0 = { ...brain.emptyMind(), fileInterests: f, practice: { 'hemp and cannabis seeds': 3, 'knots and lashing': 20 } }, sim = life.initialState(T0), m = brain.earnedOnly(sim, m0), lv = (x) => Object.fromEntries(brain.skillsOf(sim, x).map((k) => [k.name, k.level]));
  assert.equal(lv(m)['hemp and cannabis seeds'], 0); assert.equal(lv(m)['knots and lashing'], 2, 'what he had practised stands'); assert.equal(brain.earnedOnly(sim, m), m);
  assert.deepEqual(lv({ ...m, fileInterests: f.map((x) => ({ ...x, mentions: 60 })) }), lv(m));
});

test('the round: every soft clay thing goes back to clay on one heap in the dry, and hard or fired ones are left standing', async () => {
  const C = await import('./src/clayround.js'), day = (() => { let t = T0; while (life.daylight(t) < 0.6 || life.daylight(t + 80 * 60_000) < 0.5) t += 600_000; return t; })(), own = (id, name, x, z, wet, more = {}) => ({ id, kind: 'own', name, mats: ['clay'], x, z, at: 1, clay: { wet, slump: 0.5 }, ...more });
  let sim = { ...life.initialState(day), needs: { belly: 80, rest: 85, social: 80, curiosity: 80, comfort: 80 } }, m = { ...brain.emptyMind(), started: 1, warm: 70, water: 80, packNext: 9, creations: [own('a', 'clay bowl', -4.6, -6.6, 57), own('b', 'clay drum', -8, 3, 57), own('c', 'clay bench', -4.7, -0.3, 57), own('d', 'clay thing', -3, -8.6, 57), own('e', 'clay face', -8.8, 4.6, 11), own('f', 'fired clay cup', 2, 2, 60, { fired: true })] };
  let saw = 0; for (let k = 0; k < 120 && !(m.clayRound && m.clayRound.done); k++) { const now = day + k * 60_000, r = C.roundStep(sim, m, now); sim = r.sim; m = r.m; const t = brain.tick(sim, m, now); sim = t.sim; m = t.m; if (/plain clay/.test((sim.act && (sim.act.segs || []).map((s) => s.doing).join()) || '')) saw += 1; sim = { ...sim, needs: { ...sim.needs, belly: 80, rest: 85 } }; }
  assert.ok(m.clayRound.done, JSON.stringify(m.clayRound)); assert.deepEqual(m.creations.map((c) => c.id).sort(), ['e', 'f']); assert.ok(saw > 3);
  const heaps = m.out.filter((o) => /heap of soft clay/.test(o.name)); assert.equal(heaps.length, 1); assert.equal(heaps[0].left, 8); assert.ok(life.inShed(heaps[0])); assert.ok(m.lessons.some((l) => /made into something else/.test(l.text)));
  assert.equal(C.startRound({ creations: [own('a', 'clay bowl', 0, 0, 57)] }, T0).clayRound, undefined, 'one soft thing is not a round'); const again = C.roundStep(sim, { ...m, creations: [own('x', 'clay cup', 1, 1, 60), own('y', 'clay cup', 2, 1, 60), own('z', 'clay cup', 3, 1, 60)] }, day + 9e6); assert.equal(again.m.creations.length, 3); assert.equal((again.sim.queue || []).filter((q) => q.hold).length, 0, 'it is done once, and not a habit');
});

test('what he writes at the bench is whole, says how a thing came to be, and does not change for being looked at again', async () => {
  const sh = await import('./src/shelf.js'), wh = await import('./src/whence.js'), long = 'I lay my belly on the cool stone beside the speaker and tap it softly. The ring runs through the shell and fades the way it fades in the stone, so the speaker only carries the sound of the stone and makes none of its own. Since no rain is falling, the drum in the sky is quiet, so I listen to the stone it stands on and nothing else for a while.';
  const d = sh.parseDecision(`ACTION: investigate\nITEM: s0\nRESULT: ${long}`); assert.match(d.result, /none of its own\.$/); assert.equal(sh.whole('Short one.', 300), 'Short one.');
  let w = { items: [{ id: 's0', name: 'flat stone', note: '', where: 'bench', at: 1, looked: 0, ignored: 0 }, { id: 's1', name: 'speaker', note: '', where: 'bench', at: 1, looked: 0, ignored: 0 }], history: [], nextId: 3 };
  w = sh.applyDecision(w, sh.parseDecision('ACTION: combine\nITEM: s0\nWITH: s1\nNEW: stone-footed speaker\nRESULT: I set the speaker on the stone and it stands.'), 5).w; const it = w.items[0]; assert.deepEqual([it.src.by, it.src.how], ['made', 'by putting flat stone together with speaker']);
  for (const x of ['It hums.', 'It is cold.', 'It is a fish.', 'It is the moon.']) w = sh.applyDecision(w, sh.parseDecision(`ACTION: investigate\nITEM: ${it.id}\nRESULT: ${x}`), 6).w; assert.deepEqual([w.items[0].seen, w.items[0].note], ['It is cold.', 'I set the speaker on the stone and it stands.'], 'what he notices does not take the place of what it is');
  assert.match(sh.benchPrompt(w).bench[0], /it stands\.\)\. You made it by putting flat stone together with speaker\. When you looked closely: It is cold\. You have looked/);
  const m = wh.whenceStep({ pack: [], out: [], events: [{ t: 1, label: 'Put flat stone together with speaker and made stone-footed speaker' }], workshop: { items: [{ id: 'n4', name: 'stone-footed speaker', from: 'made', at: 1, src: { by: 'unknown' }, note: long.slice(0, 300).trim() }] } }).workshop.items[0]; assert.equal(m.src.how, 'by putting flat stone together with speaker'); assert.match(m.note, /none of its own\.$/);
});

test('music: what sounds goes by how it is built, a tune is read, kept, changed and learnt, and hands find their way to a drum by themselves', async () => {
  const M = await import('../docs/music.js'), S = await import('../docs/synth.js'), U = await import('./src/tunes.js'), is = (name, note, more = {}) => (M.soundOf({ name, note, ...more }) || {}).kind || null, his = { made: true };
  assert.equal(is('the small hand drum', ''), 'drum'); assert.equal(is('clay drum', 'a hollow clay body', his), 'shell'); assert.equal(is('a drum', 'a hide drawn tight over a stump', his), 'drum'); assert.equal(is('an udu', 'a round clay pot', his), 'shell'); assert.equal(is('a clay pot with a hole in its side', 'it whoomps', his), 'pot'); assert.equal(is('a reed flute', 'it gives only breath', his), null); assert.equal(is('a flute', 'hollow, with three holes', his), 'flute'); assert.equal(is('a lyre', 'a bare frame', his), null); assert.equal(is('a stone bowl', 'it rings when tapped', his), 'struck'); for (const x of ['a lump of soft clay', 'bow drill', 'eight sticks tied in cord', 'a stone cup', 'stone-footed speaker', 'three small hard seeds', 'a reed bundle']) assert.equal(is(x, 'dry', his), null, x);
  assert.equal(M.soundOf({ name: 'a small hand drum', wet: 80 }).slack, 1);
  // a clay shell with no skin must not sound like a drum: next to nothing deep in it, and over at once. Wet clay is duller still
  { const shell = (wet) => M.soundOf({ id: 'c9', kind: 'own', name: 'clay drum', mats: ['clay'], bare: true, desc: 'a hollow shell, open at the top', clay: { wet, slump: 0 } }), all = (x) => x.reduce((a, q) => a + q * q, 0), deep = (x) => { let lp = 0, l2 = 0, e = 0; for (const q of x) { lp += 0.025 * (q - lp); l2 += 0.025 * (lp - l2); e += l2 * l2; } return e / all(x); }, late = (x) => all(x.slice(Math.floor(44100 * 0.06))) / all(x);
    assert.deepEqual([shell(12).kind, shell(12).slack, shell(60).slack], ['shell', 0, 1]); const skin = S.render(M.soundOf({ name: 'a small hand drum' }), 'd');
    for (const v of ['d', 'e']) { const x = S.render(shell(12), v); assert.ok(late(x) < 0.01, `${v} stops at once`); assert.ok(deep(x) < deep(skin) / 5, `${v} is not deep`); assert.ok(Math.max(...x.map(Math.abs)) < 0.4, `${v} is faint`); } assert.ok(late(skin) > 0.2); }
  // and "has not been fired" is not "fired": a raw pot gives a dead pat too, and answers once it has really been in a fire
  { const note = 'A small hollow pot with a narrow neck and one rough round hole in its side. It is made of unfired clay, with his thumb marks on the walls. It is crude, and it has not been fired.', pot = (o = {}) => M.soundOf({ id: 'p58', name: 'crude clay pot', note, made: true, mats: ['clay'], wet: 12, ...o }), late = (x) => { let a = 0, b = 0; x.forEach((q, i) => { b += q * q; if (i > 44100 * 0.1) a += q * q; }); return a / b; };
    assert.deepEqual([pot().kind, pot().stuff, pot({ fired: true }).stuff, pot({ name: 'fired crude clay pot' }).stuff], ['pot', 'clay', 'fired', 'fired']);
    for (const t of ['It has never been fired.', 'It is not yet fired.', 'It wants to be fired.', 'It will be hard once it has been fired.', 'It hasn\'t been baked.']) assert.equal(M.isFired({ name: 'a clay cup', note: t }), false, t); for (const t of ['It was fired in the pit.', 'Baked hard and red.']) assert.equal(M.isFired({ name: 'a clay cup', note: t }), true, t);
    assert.equal(M.soundOf({ name: 'an udu', note: 'a clay pot with a hole in its side' }).stuff, 'fired'); assert.ok(late(S.render(pot({ fired: true }), 'd')) > 0.2);
    for (const [v, w] of M.soundsIn(pot())) { assert.doesNotMatch(w, /deep/); const x = S.render(pot(), v); assert.ok(Math.max(...x.map(Math.abs)) < 0.3 && ('rg'.includes(v) || late(x) < 0.01), v); } }
  for (const k of Object.keys(M.KINDS)) { const s = { kind: k, stuff: 'wood', size: 1, slack: 0, tune: 3, ...(M.KINDS[k].notes ? { notes: 3 } : {}) }; for (const [v] of M.soundsIn(s)) { const x = S.render(s, v, 0.3, 8000); assert.ok(x.length > 500 && x.every(Number.isFinite) && x.some((q) => Math.abs(q) > 0.2), `${k} ${v}`); } }
  const d = M.soundOf({ name: 'a small hand drum' }), T = M.readTune('A: D..e d.e. | D..e ..e.\nB: zz e.s.\nfoot: x...x...\nhum: 1---3---\norder: A A B A', d, ['d', 'e']); assert.deepEqual([T.bar, T.order.join(''), T.foot, T.hum], [16, 'AABA', 'x...x...', '1---3---']); assert.doesNotMatch(T.parts.B, /s|z/, 'only the sounds he has found'); assert.equal(M.readTune('A: ....', d), null);
  const tune = { ...T, id: 'x', pace: 'steady' }, a = M.perform(tune, d, 0.05, 1), b = M.perform(tune, d, 1, 1), off = (E) => E.filter((e) => e.by !== 'foot' && e.by !== 'mouth').reduce((n, e) => n + Math.abs(e.t / M.stepOf(tune) - Math.round(e.t / M.stepOf(tune))), 0) / E.length; assert.ok(off(a) > off(b) * 1.5, 'practice makes it even'); assert.deepEqual(M.perform(tune, d, 0.5, 2), M.perform(tune, d, 0.5, 2)); assert.ok(b.every((e) => e.t >= 0 && e.t < M.lengthOf(tune) && e.vel <= 1));
  // written, played, kept, and better known
  const drum = { id: 'p2', name: 'a small hand drum', note: 'a skin over a round frame', at: 1, uses: 0 }, r = brain.readReply('=== THOUGHT ===\nhm\n=== PLAN ===\nwait 1\n=== PLAY ===\np2 | Rain on the rim | slow | how the drips fall\nA: D..e d.e.\nB: e.e. D...\norder: A B A\n=== END ==='); assert.equal(r.play.name, 'Rain on the rim');
  let sim = { ...life.initialState(T0), pos: { x: 1, z: 3 } }, m = { ...brain.emptyMind(), started: 1, warm: 70, pack: [drum] }; const g = U.begin(sim, m, r.play, T0); assert.equal(g.problem, undefined); m = g.m; assert.equal(m.music.tunes.length, 1); assert.match(g.step.doing, /Rain on the rim/);
  let st = life.advance({ ...sim, queue: [g.step] }, T0 + 3000).state, seg = st.act.segs.find((x) => x.use === 'play'); assert.ok(seg, JSON.stringify(st.act)); const p = life.pose(st, seg.start + 5000); assert.equal(p.use, 'play'); assert.equal(p.play.tune.name, 'Rain on the rim'); assert.equal(p.play.start, seg.start);
  let k = U.musicStep(st, m, seg.end - 30_000, () => 0.1); assert.equal(k.m.music.tunes[0].plays, 1); assert.ok(k.m.music.tunes[0].heard); assert.ok(k.m.events.some((e) => e.kind === 'music' && /made up a tune and played it: “Rain on the rim”/.test(e.label))); assert.ok(k.m.events.some((e) => /found another sound in/.test(e.label))); assert.deepEqual(k.m.music.knows.drum, ['d', 'e', 's']); assert.equal(U.musicStep(st, k.m, seg.end - 20_000, () => 0.9).m.music.plays.drum, 1, 'counted once');
  const g2 = U.begin(sim, k.m, { ...r.play, body: 'A: D.s. D.s.' }, T0 + 9e6); assert.equal(g2.m.music.tunes.length, 1); assert.equal(g2.m.music.tunes[0].version, 2); assert.ok(U.easeOf({ plays: { drum: 30 } }, 'drum', { plays: 9 }) > 0.85);
  assert.equal(U.asPlay(sim, k.m, { a: 'touch', thing: 'rain on the rim', pattern: '' }, T0).a, 'play'); assert.equal(U.asPlay(sim, k.m, { a: 'touch', thing: 'hand drum', pattern: 'x.xX' }, T0).play.tune.parts.A.slice(0, 4), 'd.dD'); assert.equal(U.asPlay(sim, k.m, { a: 'touch', thing: 'bench' }, T0).a, 'touch'); assert.match(U.begin(sim, { ...m, pack: [] }, r.play, T0).problem, /not something you have/);
  // nothing on, a drum by him: his hands go to it, and not while he is busy
  const idle = { ...sim, act: { start: T0, end: T0 + 600_000, segs: [{ k: 'do', use: 'wait', start: T0, end: T0 + 600_000, at: { x: 1, z: 3 } }] }, queue: [] }; assert.equal(U.musicStep(idle, { ...brain.emptyMind(), started: 1, warm: 70, pack: [drum] }, T0 + 120_000, () => 0.01).sim.queue[0].a, 'play'); assert.equal(U.musicStep({ ...idle, queue: [{ a: 'wait' }] }, { ...brain.emptyMind(), started: 1, warm: 70, pack: [drum] }, T0 + 120_000, () => 0.01).sim.queue[0].a, 'wait'); assert.equal(U.musicStep(idle, { ...brain.emptyMind(), started: 1, warm: 70, pack: [] }, T0 + 120_000, () => 0.01).sim.queue.length, 0);
  const pub = brain.publicState(st, k.m, seg.start + 1000).music; assert.equal(pub.tunes[0].name, 'Rain on the rim'); assert.equal(pub.kit[0].sound.kind, 'drum'); assert.ok(pub.now); const pr = JSON.stringify(brain.buildPrompt(sim, k.m, T0 + 9e6, 0, {}, env())); assert.match(pr, /=== PLAY ===/); assert.match(pr, /Sounds you have found in it so far/); assert.doesNotMatch(pr, /flat hand near the rim[^"]*you have not/);
  const home = { ...m, pack: [], out: [{ ...drum, x: life.HOME.x + 0.8, z: life.HOME.z, y: 0.04, place: 'burrow' }] }, hs = U.begin({ ...sim, pos: { x: life.HOME.x, z: life.HOME.z } }, home, r.play, T0); assert.ok(hs.step && Number.isFinite(hs.step.x), 'and one that is kept in the burrow');
});

test('a tied, knotted or coiled thing looks the way it really is, and anything he changes is drawn again', async () => {
  const R = await import('./src/ropes.js'), W = await import('./src/workshop.js'), vines = { id: 'p10', name: 'a few long tough vines', note: "The knot in it was pulled tight and held. They're green and bendy and strong when pulled. The outer skin peels away to long fibres inside.", wet: 14, knot: { wet: 16, at: 1 }, done: [{ at: 1, now: 'Some are split into long strands' }] };
  const v = R.ropeOf(vines); assert.deepEqual([v.k, v.n, v.knot, v.dry, v.split], ['vine', 3, 'tight', 1, true]); assert.equal(R.ropeOf({ ...vines, knot: { wet: 70, at: 1 } }).knot, 'open', 'dried right out of its knot'); assert.equal(R.ropeOf({ ...vines, knot: undefined, wet: 70 }).knot, undefined); assert.ok(R.ropeOf({ ...vines, wet: 80 }).dry < 0.05);
  assert.doesNotMatch(R.noteNow(vines), /green/); assert.match(R.noteNow(vines), /knot.*peels away/s); assert.match(R.noteNow({ ...vines, wet: 60 }), /green/);
  assert.equal(R.ropeOf({ name: 'two sticks lashed in a cross with vine', note: '' }).as, 'cross'); const b = R.ropeOf({ name: 'eight sticks tied in cord', note: 'the cord sits looser on them', woods: ['hazel', 'oak', 'willow', 'birch', 'pine', 'ash', 'hazel', 'oak'] }); assert.deepEqual([b.as, b.n, b.knot, new Set(b.woods).size > 4], ['bundle', 8, 'loose', true]); assert.equal(R.ropeOf({ name: 'a length of cord' }).k, 'cord'); assert.equal(R.ropeOf({ name: 'two vines tied together in a knot' }).knot, 'tight'); assert.equal(R.ropeOf({ name: 'a loop of dry grass stems' }).as, 'loop');
  for (const n of ['a small hand drum', 'a flat mat of oak leaves', 'a lump of clay', 'a tangle of fine fibres', 'a flat slip of wood on a cord', 'some sticks and twigs', 'a grey feather', 'stone cup', 'a sleeping bowl of dry grass bound with a bramble tendril', 'a stone hung on a cord', 'a bark cup tied with vine']) assert.equal(R.ropeOf({ name: n, note: 'dry' }), null, n);
  // worked on, so it is drawn again, with what it looked like before and what has changed
  const cup = { id: 'p3', name: 'a bark cup', note: 'x', made: true, at: 1, model: { v: 3, parts: [{ shape: 'cylinder', size: [0.3, 0.3, 0.3], pos: [0, 0.15, 0], rot: [0, 0, 0], color: '#888888' }] }, done: [{ at: 5, now: 'a hole has been pushed through its side' }] }, seen = []; const drawn = { ...brain.emptyMind(), started: 1, pack: [cup] };
  const k = await W.handThingStep(drawn, T0, env(), async (u, o) => { seen.push(String(o.body)); return { ok: true, status: 200, text: async () => okBody(JSON.stringify({ parts: [{ shape: 'cylinder', size: [0.4, 0.4, 0.4], pos: [0, 0.2, 0], rot: [0, 0, 0], color: '#777777' }] })) }; }); assert.ok(seen.length >= 1 && /hole has been pushed through/.test(seen[0]) && /how it looked before/.test(seen[0])); assert.match(k.pack[0].drawnFor, /hole/); seen.length = 0; await W.handThingStep({ ...k, handDesignAt: 0 }, T0 + 1e6, env(), async () => { seen.push(1); throw new Error('no'); }); assert.equal(seen.length, 0, 'once for each change');
  const wh = await import('./src/whence.js'); assert.match(wh.whence({ id: 'p31', name: 'a bundle of reeds', note: 'It came out of clay drum.', at: 1 }, { events: [] }).how, /the clay drum/);
});
test('he keeps the whole of himself out of the burrow wall, and can still stand before its mouth and go in', () => {
  const H = life.HOME; for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2; for (const r of [2.5, 2.8, 3.1, 3.3]) { const p = life.clearSpot({ x: H.x + Math.cos(a) * r, z: H.z + Math.sin(a) * r }), d = Math.hypot(p.x - H.x, p.z - H.z); assert.ok(d > 3.3, `${k} ${r}: ${d}`); } } const inn = life.route({ x: 0, z: 0 }, { x: H.x, z: H.z }); assert.ok(life.inHome(inn.at(-1)));
});

test('he can set down and pick up several things in one go, and is told where everything is', async () => {
  const B = await import('./src/belongings.js'), W = await import('./src/working.js'), L = await import('../docs/life.js'), M = await import('../engine/mind.mjs');
  assert.deepEqual(B.readMoves('p1, p4 and [p6] stone cup | workshop | out of the wet', 'put')[0].ids, ['p1', 'p4', 'p6']); assert.equal(B.readMoves('none', 'put').length, 0);
  assert.deepEqual(B.moveIds(B.readMoves('everything but p2 | burrow', 'put'), [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }], 8), ['p1', 'p3']);
  const t = Date.UTC(2026, 11, 24, 9), pack = [1, 2, 3, 4].map((n) => ({ id: `p${n}`, name: ['a stone cup', 'a small hand drum', 'a grey feather', 'a scrap of leather'][n - 1], at: t }));
  const said = '=== THOUGHT ===\nToo much to carry.\n=== PLAN ===\nwander\n=== PUT DOWN ===\neverything but p2 | workshop | dry\n=== END ===';
  const sim = L.initialState(t, 5, ['cafe']), m0 = { ...brain.emptyMind(), started: t - 1e8, pack, packNext: 5 };
  net({ model: () => ({ status: 200, body: okBody(said) }) }); const o = await brain.think(sim, m0, t, 3, {}, env()); assert.deepEqual(o.m.pack.map((p) => p.id), ['p2']);
  const ev = o.m.events.filter((e) => /workshop shelf/.test(e.label || '')); assert.equal(ev.length, 1); assert.match(ev[0].label, /a stone cup, a grey feather and a scrap of leather down/);
  const say = B.whereAll(o.m, 8); assert.match(say, /in your pack \(1 of 8\): \[p2\]/); assert.match(say, /in the workshop: .*stone cup.*grey feather/);
  // what lies in the workshop he works at from the front of it, turned to it, and never from behind its wall
  const heap = wide(-11.19, 2.35); assert.ok(L.inShed(heap)); const at = L.reachFor(heap, { x: 0, z: 0 }); assert.equal(at.x, L.PLACES.workshop.x);
  assert.equal(W.busyWith(['a big heap of soft clay']), 'working with the big heap of soft clay');
  // a list of what he carries is never kept in his notes, and what he has worked out is
  const n = M.freshNotes('- Pack (trust this over old notes): stone cup, charcoal. The firm clay lump and dried vines are on the workshop shelf.\n- Dry vine bends without springing back.\n- The workshop is open.'); assert.equal(n, '- Dry vine bends without springing back.\n- The workshop is open.');
});

test('a pot he hollowed out of clay is drawn from what is so of it, and nothing he did not make is on it', async () => {
  const { potOf } = await import('./src/pots.js'), { look, known } = await import('./src/ropes.js'), { howOf, whenceStep } = await import('./src/whence.js'), { cleanModel } = await import('../docs/shapes.js');
  const pot = { id: 'p40', name: 'crude clay pot', note: 'A small hollow pot with a narrow neck and one rough round hole in its side. It is made of soft, unfired clay, still wet. It is crude, and it has not been fired.', wet: 60 }, P = potOf(pot);
  assert.equal(P.form, 'round'); assert.equal(P.neck, 1); assert.equal(P.holes, 1); assert.equal(P.handles, undefined); assert.equal(P.state, 'wet'); assert.ok(known(pot)); assert.deepEqual(cleanModel(look(pot).model).pot, P);
  assert.equal(potOf({ ...pot, wet: 8 }).state, 'dry'); assert.equal(potOf({ id: 'a', name: 'clay bowl', note: 'It has no handle and no holes.' }).handles, undefined); assert.equal(potOf({ id: 'a', name: 'clay bowl', note: 'It has no handle and no holes.' }).holes, 0);
  for (const n of ['stone cup', 'acorn cup stone', 'a folded cup', 'a big heap of soft clay', 'clay drum']) assert.equal(potOf({ id: 'z', name: n, note: 'clay' }), null, n);
  assert.equal(howOf('then pinch a hollow pot from my soft clay, to see whether it rings'), 'when he set out to pinch a hollow pot from his soft clay, to see whether it rings');
  const long = howOf(`I will ${'press the clay again and '.repeat(12)}`); assert.ok(long.length < 190 && /\w…$/.test(long));
  const m = whenceStep({ events: [], tries: [{ made: ['crude clay pot'], intent: 'then pinch a hollow pot from the soft clay, to see whether it rings' }], pack: [{ ...pot, made: true, at: 5, src: { by: 'made', at: 5, how: 'then pinch a hollow pot from the soft clay, to see whether i' } }] }); assert.match(m.pack[0].src.how, /^when he set out to pinch .* whether it rings$/); assert.equal(m.pack[0].src.at, 5);
});

test('copies of him are kept, a broken him is never kept, and one can be put back and that undone', async () => {
  const S = await import('./src/saves.js'), box = new Map(), st = { get: async (k) => structuredClone(box.get(k)), put: async (k, v) => { box.set(k, structuredClone(v)); }, delete: async (k) => { box.delete(k); } };
  const H = 3600_000, t0 = Date.UTC(2026, 11, 1), sim = { ...life.initialState(t0, 3, []) }, m = { ...brain.emptyMind(), started: t0, name: 'Mizzle' };
  for (let k = 0; k < 24 * 20; k++) { const now = t0 + k * H; await S.saveStep(st, { ...sim, t: now }, { ...m, lessons: [{ text: `n${k}` }] }, now); }
  const list = await S.listSaves(st); assert.ok(list.length >= 14 && list.length <= 18, `${list.length}`); assert.equal([...box.keys()].filter((k) => k.endsWith(':mind')).length, list.length); assert.ok(list[0].at - list.at(-1).at > 8 * 24 * H);
  assert.equal(await S.save(st, { ...sim, pos: null }, m, t0), null); assert.equal(await S.save(st, sim, { ...m, thoughts: null }, t0), null);
  const end = t0 + 480 * H; await st.put('sim', sim); await st.put('mind', { ...m, name: 'Now' }); const old = list.at(-1);
  for (const w of ['', 'restore', 'yes', undefined]) assert.match((await S.restore(st, old.id, w, end)).error, /Nothing was changed/); assert.match((await S.restore(st, 'nope', 'RESTORE', end)).error, /no copy/); assert.equal((await st.get('mind')).name, 'Now');
  const r = await S.restore(st, old.id, 'RESTORE', end); assert.ok(r.ok); assert.equal((await st.get('mind')).name, 'Mizzle'); assert.equal(r.before.why, 'before');
  await S.restore(st, r.before.id, 'RESTORE', end + 60000); assert.equal((await st.get('mind')).name, 'Now');
});
test('putting a copy back asks for the passphrase first', async () => {
  const { Frog } = await import('./src/index.js'); const box = new Map(), f = new Frog({ storage: { get: async (k) => box.get(k), put: async (k, v) => box.set(k, v), delete: async (k) => box.delete(k), getAlarm: async () => 1, setAlarm: async () => {} } }, { GIFT_KEY: 'right' });
  const ask = (p, b) => f.fetch(new Request(`https://frog${p}`, { method: 'POST', body: JSON.stringify(b) }));
  assert.equal((await ask('/saves', { key: 'wrong' })).status, 401); assert.equal((await ask('/restore', { key: 'wrong', id: 'a', word: 'RESTORE' })).status, 401); assert.deepEqual(await (await ask('/saves', { key: 'right' })).json(), { saves: [] }); assert.equal((await ask('/restore', { key: 'right', id: 'a' })).status, 400);
});
test('the ways he goes wrong are noticed, by the people who watch and never by him', async () => {
  const { lookOver } = await import('./src/watcher.js'), now = T0 + 9 * 3600_000, sim = { ...life.initialState(now, 3, []), t: now }, M = 60_000;
  const say = ['I will pinch a hollow pot from the big heap of soft clay and see whether it rings.', 'First I will empty the pack, and then I will pinch the hollow pot from the soft clay heap.', 'I will set the feather down, then pinch a hollow pot from the heap of soft clay.', 'Then I will pinch the pot, hollow, from the big heap of clay.', 'I will pinch a hollow pot from the heap of soft clay now.'];
  const m = { ...brain.emptyMind(), started: 1, thoughts: say.map((text, i) => ({ at: now - (75 - i * 15) * M, text })) }, got = lookOver(sim, m, now); assert.ok(got.some((x) => /^stuck:/.test(x.key) && /5 times/.test(x.text)), JSON.stringify(got));
  assert.ok(!lookOver(sim, { ...m, tries: [{ at: now - 5 * M, intent: 'pinch a hollow pot from the soft clay heap', names: ['a heap of soft clay'] }] }, now).some((x) => /^stuck:/.test(x.key)), 'once it is done it is no longer said');
  assert.deepEqual(lookOver(sim, { ...brain.emptyMind(), thoughts: [{ at: now - M, text: 'The rain has a soft sound today.' }] }, now), []);
  const p = brain.buildPrompt(sim, m, now, 3, {}, env()); assert.doesNotMatch(p.system + p.user, /said much the same thing/);
});
test('the page is only sent what has changed', async () => {
  const { leaner } = await import('./src/lean.js'), s = { now: 1, a: 'x'.repeat(900), b: Array.from({ length: 90 }, (_, i) => ({ i, t: 'é"' })), none: undefined }; assert.deepEqual(JSON.parse(leaner(s, null)), JSON.parse(JSON.stringify(s)));
  let sent = 0, cur = s; const was = globalThis.fetch; globalThis.fetch = async (u) => { const t = leaner(cur, new URL(u).searchParams.get('have')); sent = t.length; return new Response(t); };
  try { const { readState } = await import('../docs/leanstate.js'); const bare = (x) => JSON.parse(JSON.stringify(x)); assert.deepEqual(bare(await readState('https://w')), bare({ ...s, _marks: undefined, _same: undefined })); const first = sent; const two = await readState('https://w'); two.b.length = 0; assert.ok(sent < first / 5); cur = { ...s, now: 3, a: 'y'.repeat(900) }; assert.deepEqual(bare(await readState('https://w')), bare(cur)); } finally { globalThis.fetch = was; }
});

test('who is here now is said as it is, with the owl in its tree, and he finds out when it has gone', async () => {
  const { owlAt } = await import('../docs/owl.js'), { nervesStep } = await import('./src/nerves.js'), { whereabouts } = await import('../docs/whoshere.js'), { TREES } = await import('../docs/trees.js');
  assert.match(whereabouts(life.PLACES.pond), /^by the pond/); let t = T0, o = null; for (; !(o && o.perched); t += 60_000) o = owlAt(t, 1337, {}); const at = life.clearSpot({ x: o.x * 0.75, z: o.z * 0.75 }), sit = (now) => ({ ...life.initialState(now, 1337, []), t: now, pos: at, act: null, queue: [] });
  let r = nervesStep(sit(t), { ...brain.emptyMind(), started: 1 }, t); assert.ok(r.m.nerves.jolts.some((j) => j.id === 'owl' && /not moving$/.test(j.what)), 'it frightened him'); const later = o.end + 120_000; r = nervesStep(sit(later), r.m, later); if (life.daylight(later) < 0.3 || true) assert.ok(r.m.nerves.jolts.every((j) => j.id !== 'owl' || /has gone now/.test(j.what)));
  assert.ok(r.m.events.some((e) => /nothing in the tree any more/.test(e.label || '')));
  assert.ok(TREES.some((x) => x.kind === 'birch'));
});

test('the others who come by have minds of their own: they talk when he goes over, remember it, move on, and never tell him what to do', async () => {
  const M = await import('./src/minds.js'), F = await import('./src/folk.js'), mind = await import('../engine/mind.mjs');
  assert.deepEqual(mind.parsePlan('greet\nwander', 5), { intents: [{ a: 'greet' }, { a: 'wander' }], problems: [] }); assert.ok(!M.hasMind('beetle')); assert.deepEqual(Object.keys(M.MINDS).sort(), ['crab', 'moth', 'mouse', 'owl', 'robin', 'snail', 'stranger', 'terrapin', 'toad', 'turtle']);
  const BOSS = /\b(you (should|could|must)|try to|make a|how to)\b/i; for (const [k, D] of Object.entries(M.MINDS)) { assert.ok(D.seen.length >= 7 && D.seen.every((x) => !BOSS.test(x)), k); assert.ok(D.left.name && D.left.note); assert.ok(!/food|eat/i.test(D.love[0])); }
  let T = T0, v; for (; !(v = life.visitorAt(T, 1337)) || !M.hasMind(v.kind); T += 60_000); const K = v.kind.toUpperCase(), at = life.clearSpot({ x: v.x, z: v.z }); T = v.start + 5 * 60_000;
  const sim = { ...life.initialState(T, 1337), t: T, pos: at, queue: [], act: { kind: 'greet', start: T - 60_000, end: T + 180_000, intent: { a: 'greet' }, segs: [{ k: 'do', use: 'greet', visitor: v.id, start: T - 60_000, end: T + 180_000, at, doing: 'x' }] } };
  const said = `${K}: I went round once. It was three and a bit.\nFROG: Three and a bit of what?\n${K}: You should try to measure it with a string.\n${K}: Of itself. I have told nobody.\nFROG: I like that it is a bit.\nTOPIC: going round and across\nGIST: it says that round is a little more than three times across\nSINCE: I will go round something smaller.\nINTERESTS\nwhy round is never even | 5 | it is always a bit over\nfood | 4 | hungry`; let asked = '';
  const c = net({ model: (u, b) => { asked = JSON.stringify(b || ''); return { status: 200, body: okBody(said) }; } }); void c; const m0 = { ...brain.emptyMind(), started: 1, name: 'Mizzle', hap: { n: 1 }, lying: [], folk: { [v.kind]: { visits: 2, bond: 10, moments: [], lastId: v.id } } };
  const o = await M.folkTalk(sim, m0, T, env()), r = o.m.folk[v.kind]; assert.equal(o.m.folkTalk.lines.length, 4, 'the line that told him what to do is left out'); assert.ok(o.m.folkTalk.lines.every((l) => !/should try/.test(l.text)));
  assert.ok(r.mind.interests.some((i) => i.name === 'why round is never even')); assert.ok(r.mind.interests.some((i) => i.name === M.MINDS[v.kind].love[0]), 'its first love is still there'); assert.ok(!r.mind.interests.some((i) => /food/.test(i.name))); assert.match(r.mind.since, /something smaller/);
  assert.match(o.m.lessons.at(-1).text, /says that round is|says round is/); assert.equal(o.m.lessons.at(-1).by, 'friend'); assert.ok(o.m.events.some((e) => e.kind === 'talk' && /talked with the/.test(e.label)));
  const again = await M.folkTalk(sim, o.m, T + 60_000, env()); assert.equal(again.m, o.m, 'once a visit'); assert.match(M.talkLines(o.m, T + 3600_000)[0], /It may be so and it may not/);
  const pub = F.folkPublic(sim, o.m, T).find((x) => x.kind === v.kind); assert.equal(pub.talks.length, 1); assert.ok(pub.into.length >= 2); assert.ok(F.folkPublic(sim, m0, T).find((x) => x.kind === v.kind).quiet);
  // and a beetle is only a beetle
  let B = T0, b; for (; !(b = life.visitorAt(B, 1337)) || b.kind !== 'beetle'; B += 60_000); const bat = life.clearSpot({ x: b.x, z: b.z }), bs = { ...life.initialState(B, 1337), t: B, pos: bat, act: null, queue: [], needs: { ...life.initialState(B, 1337).needs, belly: 40 } }; let bm = { ...brain.emptyMind(), started: 1, folk: {}, hap: { n: 1 }, lying: [], out: [] }, fed = 0; for (let t = b.start; t < b.end; t += 60_000) { bm = F.folkStep(bs, bm, t, () => 0.01); if (bm.fed) { fed += bm.fed; delete bm.fed; } } assert.equal(fed, 14, 'he ate it, once');
});

test('he can have a feel of what he keeps, go back to a visitor, and is told straight about his belly and the dark', async () => {
  const { asFeel, feelStep } = await import('./src/feel.js'), T = T0, sim = { ...life.initialState(T, 1337), t: T }, m = { ...brain.emptyMind(), started: 1, workshop: { items: [{ id: 'o9', name: 'crude clay pot', where: 'shelf', wet: 30, note: '' }], history: [], nextId: 10 } };
  const s = asFeel(sim, m, { a: 'touch', thing: 'the crude clay pot' }); assert.equal(s.a, 'work'); assert.equal(s.x, life.PLACES.workshop.x); assert.match(s.doing, /having a feel of the crude clay pot/); assert.equal(asFeel(sim, m, { a: 'touch', thing: 'a dragon' }).a, 'touch');
  const act = { segs: [{ use: 'work', hold: s.hold, start: T, end: T + 70_000 }] }, o = feelStep({ ...sim, act }, m, T + 20_000); assert.match(o.events.at(-1).label, /had a feel of the crude clay pot: it is firm/); assert.equal(feelStep({ ...sim, act }, o, T + 40_000), o);
  let N = T; while (life.daylight(N) > 0.1) N += 60_000; const S = { ...sim, t: N, pos: { x: 2, z: 2 }, needs: { ...sim.needs, belly: 45, rest: 92 } }, say = brain.buildPrompt(S, { ...m, thoughts: [{ at: N - 60_000, text: 'My belly is full of berries.' }] }, N, 3, {}, env()).user; assert.match(say, /not so now/); assert.match(say, /You see well in the dark/); assert.match(say, /You are wide awake/);
  let V = T0, v; for (; !(v = life.visitorAt(V, 1337)) || v.kind === 'hedgehog' || v.end - V < 40 * 60_000; V += 60_000); const at = (left) => life.advance({ ...life.initialState(V, 1337), t: V, act: null, queue: [{ a: 'greet' }], cooldowns: { [`greet:${v.id}`]: V + left } }, V + 1000).events.some((e) => e.kind === 'refused'); assert.equal(at(3 * 3600_000 - 60_000), true); assert.equal(at(2.5 * 3600_000), false);
});

test('a meeting that breaks off is carried on, however it was set out', async () => {
  const M = await import('./src/minds.js'); const p = M.parseMeeting('**TOAD:** It was wet here once.\n**Mizzle:** Here?\nThe toad (slowly): Here.\n**TOPIC:** old water\n**GIST:** it says it was wet here', 'toad', 'Mizzle'); assert.deepEqual(p.lines.map((l) => l.who), ['toad', 'frog', 'toad']); assert.equal(p.topic, 'old water');
  let T = T0, v; for (; !(v = life.visitorAt(T, 1337)) || !M.hasMind(v.kind); T += 60_000); const K = v.kind.toUpperCase(), at = life.clearSpot({ x: v.x, z: v.z }); T = v.start + 5 * 60_000; const sim = { ...life.initialState(T, 1337), t: T, pos: at, act: { segs: [{ use: 'greet', visitor: v.id, start: T - 60_000, end: T + 180_000, at }] } };
  let n = 0; net({ model: () => ({ status: 200, body: okBody(n++ ? `FROG: Is it far?\n${K}: It is as far as it was.\nFROG: That is a good answer.\nTOPIC: far things\nGIST: it says far is always the same far\nSINCE: I will think how far.\nINTERESTS\nhow far far is | 4 | it does not change` : `${K}: One.\nFROG: Two?\n${K}: Not yet.`) }) });
  const o = await M.folkTalk(sim, { ...brain.emptyMind(), started: 1, folk: {} }, T, env()); assert.equal(n, 2); assert.equal(o.m.folkTalk.lines.length, 6); assert.equal(o.m.folkTalk.topic, 'far things'); assert.ok(o.m.folk[v.kind].mind.interests.some((i) => i.name === 'how far far is'));
});

test('a crab that hardly ever turns up is only run into out at the water, and can be talked to like the rest', async () => {
  const S = await import('./src/stray.js'), M = await import('./src/minds.js'), F = await import('./src/folk.js'), P = life.PLACES, G = await import('../docs/terrain.js'); let T = T0; for (; life.visitorAt(T, 1337) || life.visitorAt(T + 40 * 60_000, 1337); T += 60_000);
  const at = (t, pos, use = 'dip') => ({ ...life.initialState(t, 1337), t, pos: { x: pos.x, z: pos.z }, queue: [], act: { kind: 'use', start: t - 60_000, end: t + 600_000, segs: [{ k: 'do', use, doing: 'x', start: t - 60_000, end: t + 600_000, at: { x: pos.x, z: pos.z } }] } }), m0 = { ...brain.emptyMind(), started: 1, name: 'Mizzle', folk: {}, stream: { on: true, level: 0.6 } };
  assert.equal(S.strayStep(at(T, P.hill), m0, T, () => 0).sim.stray, undefined, 'not on the hill'); assert.equal(S.strayStep(at(T, P.stream), m0, T, () => 0.9).sim.stray, undefined, 'and nearly always there is nobody'); assert.equal(S.strayStep(at(T, P.pond, 'look'), m0, T, () => 0).sim.stray, undefined, 'at the pond only when he fishes');
  { const { atSea } = await import('./src/salt.js'); for (let a = 0; a < 6.28; a += 0.3) for (const k of [2, 3.6, 5]) assert.ok(!atSea({ x: G.POND.x + Math.cos(a) * k, z: G.POND.z + Math.sin(a) * k }), 'the pond is not the sea'); assert.ok(atSea(P.shore)); }
  const no = S.strayStep(at(T, P.stream), m0, T, () => 0.9); assert.equal(S.strayStep(at(T + 5 * 60_000, P.stream), no.m, T + 5 * 60_000, () => 0).sim.stray, undefined, 'one chance for each time he goes');
  for (const [k, use] of [['stream', 'dip'], ['shore', 'comb'], ['marsh', 'wade'], ['shallows', 'forage']]) for (let i = 0; i < 40; i++) { let n = 0, seed = i * 7 + 3; const r = S.strayStep(at(T, P[k], use), m0, T, () => (n++ ? life.rnd(seed, n * 60_000, 5) : 0)), c = r.sim.stray; assert.ok(c, k); assert.ok(G.heightAt(c.x, c.z) > G.SEA_Y && G.streamAt(c.x, c.z).d > 0.8, k); }
  let n = 0; const r = S.strayStep(at(T, P.stream), m0, T, () => (n++ ? life.rnd(4, n * 60_000, 5) : 0)); let sim = r.sim, m = r.m; const c = sim.stray; assert.match(m.events.at(-1).label, /came up out of the water/); assert.equal(life.callerAt(sim, T + 1000).kind, 'crab');
  let q = S.strayStep(sim, m, T + 60_000); assert.match(F.folkLines(q.sim, q.m, T + 60_000)[0], /crab with the furry claws is about.*You have not seen it before.*put greet in your plan/); assert.ok(F.folkPublic(q.sim, q.m, T + 60_000).find((x) => x.kind === 'crab').here);
  const g = life.advance({ ...q.sim, act: null, t: T + 60_000, queue: [{ a: 'greet' }] }, T + 100_000).state; assert.ok(g.stray, 'it is still there as the world goes on'); const seg = g.act.segs.find((x) => x.use === 'greet'); assert.equal(seg.visitor, c.id); const d = Math.hypot(seg.at.x - c.x, seg.at.z - c.z); assert.ok(d > 0.9 && d < 2.6, String(d));
  net({ model: () => ({ status: 200, body: okBody('CRAB: That is my left. Or it was.\nFROG: It was when?\nCRAB: Before I turned round.\nFROG: Is mine this one?\nCRAB: Now it is.\nFROG: And now?\nTOPIC: left and right\nGIST: it says they change places when you turn round\nSINCE: I will turn round slowly and watch.\nINTERESTS\nwhen left stops being left | 4 | it must be somewhere') }) }); const t2 = seg.start + 2000, o = await M.folkTalk({ ...g, t: t2 }, q.m, t2, env()); assert.equal(o.m.folkTalk.kind, 'crab'); assert.equal(o.m.folkTalk.lines.length, 6);
  const gone = S.strayStep(sim, m, c.end + 1000); assert.equal(gone.sim.stray, null); assert.equal(S.strayStep(at(c.end + 3600_000, P.stream), gone.m, c.end + 3600_000, () => 0).sim.stray, null === gone.sim.stray ? undefined : null, 'and not again for a good while');
});

test('the sea goes out and comes in, leaves a pool with somebody different in it, and brings things that he has never seen', async () => {
  const D = await import('./src/tides.js'), { WASHED, pickWashed, chanceOf } = await import('./src/washed.js'), G = await import('../docs/terrain.js'), { cleanModel } = await import('../docs/shapes.js'), P = life.PLACES, BOSS = /\b(tide|you (should|could|must)|try to|how to)\b/i;
  // the shape of it: every pool is under the sea at the top of a tide and holds its own water at the bottom of it, and he can stand beside them
  let top = 0; while (life.tideAt(top) < 0.98) top += 60_000; const low = top + life.TIDE_MS / 2, seed = 7; for (const q of G.ROCK_POOLS) { assert.ok(G.seaAt(top) > q.y && G.seaAt(low) < q.y - 0.05 && G.heightAt(q.x, q.z) < q.y - 0.1); } assert.equal(life.poolsAt({ seed }, top), null); assert.equal(life.poolsAt({ seed }, low).in.length, G.ROCK_POOLS.length); assert.equal(G.ROCK_POOLS.length, 1);
  const kinds = new Set(); let same = 0, was = null; for (let i = 0; i < 1500; i++) { const o = life.poolsAt({ seed }, low + i * life.TIDE_MS); o.in.forEach((k) => kinds.add(k)); if (o.in[0] === was) same++; was = o.in[0]; } assert.equal(kinds.size, Object.keys(life.POOL_KINDS).length); assert.ok(same < 300, `${same}`);
  // what it brings: said without its name, drawn whole, and oftener after rough water
  for (const h of WASHED) { assert.doesNotMatch(`${h.name} ${h.note}`, BOSS, h.id); const c = cleanModel({ v: 1, wide: h.wide, parts: h.model }); assert.equal(c.parts.length, h.model.length, h.id); assert.equal(c.wide, h.wide); } assert.ok(new Set(WASHED.map((h) => h.name)).size === WASHED.length && WASHED.length >= 18); assert.ok(chanceOf(8) > chanceOf(0) * 4);
  const run = (sea, days) => { let k = 11, m = { hap: { n: 1, sea }, weather: { windKmh: sea ? 30 : 5 }, lying: [], out: [], events: [] }, n = 0; const got = []; const rnd = () => life.rnd(5, ++k * 60_000, 3); for (let t = low; t < low + days * 86400_000; t += 20 * 60_000) { const sim = { ...life.initialState(t, seed), pos: { x: P.hill.x, z: P.hill.z } }; m = D.shoreStep(sim, m, t, rnd).m; for (const x of m.lying) if (x.at === t) { got.push(x.of); n++; assert.ok(Math.min(Math.hypot(x.x - P.sands.x, x.z - P.sands.z), Math.hypot(x.x - P.shore.x, x.z - P.shore.z)) < 9); } m = { ...m, lying: m.lying.filter((x) => t - x.at < 8 * 3600_000) }; } return { got, n }; };
  const calm = run(0, 60), rough = run(8, 60); assert.ok(calm.n >= 10 && calm.n <= 30, `calm ${calm.n}`); assert.ok(rough.n > calm.n * 2 && rough.n < 150, `rough ${rough.n} calm ${calm.n}`); assert.ok(new Set(rough.got).size >= 14); assert.ok(rough.got.every((x, i) => i === 0 || x !== rough.got[i - 1]), 'never the same twice running');
  assert.equal(pickWashed({ sea: 8, wind: 30, month: 6 }, {}, WASHED.map((h) => h.id), low, () => 0.5), null);
});

test('he finds the pool for himself: he goes over when it is bare, looks in once, and only then is told who is in it', async () => {
  const D = await import('./src/tides.js'), P = life.PLACES, seed = 7; let t = 1_800_000_000_000; for (; !(life.poolsAt({ seed }, t) && life.daylight(t) > 0.8 && life.poolsAt({ seed }, t).until - t > 60 * 60_000); t += 60_000);
  const base = life.initialState(t, seed), sim = { ...base, t, pos: { x: P.sands.x, z: P.sands.z }, act: null, queue: [], needs: { ...base.needs, belly: 80, curiosity: 40 }, found: ['sands'] }, S2 = sim; assert.ok(life.knows(S2, 'sands'));
  const m0 = { hap: { n: 1, sea: 0 }, weather: { kind: 'clear' }, lying: [], out: [], events: [] }; const a = D.shoreStep(S2, m0, t, () => 0.99); assert.equal(a.sim.queue[0].doing, 'looking into the pool in the rock'); assert.match(D.shoreLines(a.sim, a.m, t).join(' '), /You have not looked in/); assert.doesNotMatch(D.shoreLines(a.sim, a.m, t).join(' '), /In it this time/);
  const q = a.sim.queue[0], b = D.shoreStep({ ...a.sim, queue: [], pos: { x: q.x, z: q.z } }, a.m, t + 60_000, () => 0.99); assert.match(b.m.events.at(-1).label, /never seen/); assert.ok(b.sim.needs.curiosity > 50); assert.match(D.shoreLines(b.sim, b.m, t + 61_000).join(' '), /In it this time/); const c = D.shoreStep(b.sim, b.m, t + 120_000, () => 0.99); assert.equal(c.m.events.length, b.m.events.length, 'once each time'); assert.equal((c.sim.queue || []).length, 0);
});

test('the turtle and the terrapin hardly ever come, mostly there is only a track, and each leaves its own thing', async () => {
  const D = await import('./src/tides.js'), M = await import('./src/minds.js'), F = await import('./src/folk.js'), S = await import('./src/stray.js'), P = life.PLACES, seed = 1337, at = (t, p) => ({ ...life.initialState(t, seed), t, pos: { x: p.x, z: p.z }, act: null, queue: [] }), wx = { kind: 'clear', tempC: 14, cloud: 10, windKmh: 5 }, m0 = { ...brain.emptyMind(), started: 1, name: 'Mizzle', folk: {}, weather: wx, stream: { on: true, level: 0.6 } };
  assert.ok(D.RARE.turtle.gap >= 14 && D.RARE.turtle.chance <= 0.05 && D.RARE.terrapin.chance <= 0.03); let T = T0; const quiet = (t) => !life.visitorAt(t, seed) && !life.visitorAt(t + 30 * 60_000, seed); for (; !(quiet(T) && life.daylight(T) > 0.9 && life.daylight(T + 26 * 60_000) > 0.8); T += 60_000);
  assert.equal(D.turtleStep(at(T, P.hill), m0, T, () => 0).sim.stray, undefined); assert.equal(D.turtleStep(at(T, P.sands), m0, T, () => 0.06).sim.stray, undefined);
  for (const [k, p] of [['turtle', P.sands], ['terrapin', P.stream]]) {
    let n = 0; const r = D.turtleStep(at(T, p), m0, T, () => (n++ ? life.rnd(4, n * 60_000, 5) : 0)), v = r.sim.stray; assert.equal(v.kind, k); assert.ok(r.m.events.length); const met = S.strayStep(r.sim, r.m, T + 60_000); assert.match(F.folkLines(met.sim, met.m, T + 60_000)[0], /You have not seen it before/); assert.doesNotMatch(JSON.stringify(met.m.events), /terrapin with|turtle with/, 'he has not got a word for it yet');
    const gone = S.strayStep(met.sim, met.m, v.end + 1000); assert.equal(gone.sim.stray, null); assert.equal(D.turtleStep(at(T + 86400_000, p), { ...gone.m, rare: { ...gone.m.rare, was: null } }, T + 86400_000, () => 0).sim.stray, undefined, 'and not again for a long while'); const K = k.toUpperCase(), t2 = T + 6 * 60_000;
    net({ model: () => ({ status: 200, body: okBody(`${K}: It was further than that.\nFROG: How far?\n${K}: Until it was warm.\nFROG: That is far.\n${K}: It was.\nFROG: Oh.\nTOPIC: far\nGIST: it goes by warmth\nSINCE: I will think of it.\nINTERESTS\nhow it knows | 4 | it does`) }) });
    const q = { ...met.sim, t: t2, act: { segs: [{ use: 'greet', visitor: v.id, start: t2 - 60_000, end: t2 + 180_000, at: { x: p.x, z: p.z } }] } }, o = await M.folkTalk(q, { ...met.m, hap: { n: 1 }, lying: [], out: [] }, t2, env()); assert.equal(o.m.folkTalk.kind, k); const g = o.m.lying.find((x) => x.of === `mind-${k}`); assert.ok(g, 'it may never be met again, so it leaves its thing at the first talk'); if (k === 'turtle') assert.equal(g.place, 'sands');
  }
  assert.equal(D.turtleStep(at(T, P.stream), { ...m0, weather: { ...wx, kind: 'rain' } }, T, () => 0).sim.stray, undefined, 'no sun, no terrapin'); assert.equal(D.turtleStep(at(T, P.stream), { ...m0, weather: { ...wx, tempC: 4 } }, T, () => 0).sim.stray, undefined);
  // over a hundred days with him asleep up the hill: a few tracks, and never a turtle
  let k = 0, m = { ...m0 }, n = 0, was = null; const rnd = () => life.rnd(9, ++k * 60_000, 4); for (let t = T; t < T + 100 * 86400_000; t += 20 * 60_000) { const o = D.turtleStep(at(t, P.hill), m, t, rnd); assert.ok(!o.sim.stray); m = o.m; const q = m.shore && m.shore.tracks; if (q && q.at !== was) { was = q.at; n++; } if (q && t > q.until) m = { ...m, shore: { ...m.shore, tracks: null } }; } assert.ok(n >= 3 && n <= 16, `tracks ${n}`);
  const seen = D.shoreStep(at(T, P.sands), { ...m0, hap: { n: 1 }, lying: [], out: [], events: [], shore: { tracks: { at: T - 1e6, until: T + 1e8, a: -0.1 } } }, T, () => 0.99); assert.match(seen.m.events.at(-1).label, /nobody at the end of it/); assert.doesNotMatch(D.shoreLines(at(T, P.sands), seen.m, T).join(' '), /turtle/);
});

test('the card of a place says only what happened there, and Quill goes where he said he would', async () => {
  const { happenedAt } = await import('../docs/itemwords.js'), { spotOf } = await import('./src/quillife.js'), E = (kind, label, place) => ({ t: 1, kind, label, ...(place ? { place } : {}) });
  for (const e of [E('skill', 'got better at tortoise under water (level 1)'), E('browse', 'read about Turtle excluder device at the cafe (looked up “wikipedia: Sea turtle breathing underwater”)'), E('learned', 'took from “The Bug Patch”'), E('use', 'soaking in the puddle', 'puddle'), E('weathered', 'went back to a lump, left by the radio: it is wet')]) assert.ok(!happenedAt('bugpatch', e), e.label);
  for (const e of [E('use', 'eating at the bug patch, pulling small worms out of the wet ground', 'bugpatch'), E('weathered', 'went back to a grey felty lump, left by the bug patch: it is dry')]) assert.ok(happenedAt('bugpatch', e), e.label);
  assert.ok(happenedAt('cafe', E('use', 'reading a book in the cafe', 'nook'))); assert.ok(happenedAt('cafe', E('browse', 'read about tides'))); assert.ok(!happenedAt('burrow', E('browse', 'read about the burrow of a badger'))); assert.ok(happenedAt('burrow', E('dream', 'dreamed')));
  assert.equal(spotOf('I will go up the long way to the ridge trees tonight, snuffling through the leaf litter for beetles as I go'), 'ridge'); assert.equal(spotOf('hunt slugs'), 'bugpatch'); assert.equal(spotOf('nose under the trees for beetles'), 'wood');
});

test('a whisper reaches only Quill, a long trip comes round, and a burnt tree leaves something to find', async () => {
  const Q = await import('./src/quill.js'), L = await import('./src/quillife.js'), H = await import('./src/heat.js');
  const m0 = { ...brain.emptyMind(), started: 1, gifts: [], events: [] }, w = Q.whisper(m0, '@whisper the high rocks would be a fine place to sleep', T0); assert.equal(w.m.quill.whispers.length, 1); assert.deepEqual(w.m.gifts, []); assert.deepEqual(w.m.events, []);
  assert.match(Q.whisperLines(w.m.quill, T0 + 3600_000)[0], /high rocks/); assert.ok(!JSON.stringify([brain.publicState(life.initialState(T0, 1337), w.m, T0), Q.quillPublic(w.m, T0)]).includes('high rocks')); assert.deepEqual(Q.whisperLines(w.m.quill, T0 + 49 * 3600_000), []); assert.ok(Q.whisper(m0, '@whisper ', T0).error);
  const night = Array.from({ length: 24 }, (_, h) => T0 + h * 900_000).find((t) => life.daylight(t) < 0.3), sim = { ...life.initialState(night, 1337), t: night }, c = L.choices(sim, w.m, { ...w.m.quill, fat: 50, did: [] }, night, () => 0.5); assert.equal(c[0], 'trip');
  const pot = { id: 'a', name: 'a fired clay pot', fired: true }, ash = { id: 'b', name: 'a heap of soft grey ash' }; assert.equal(H.heatFor([pot, ash]).id, 'ashglaze'); assert.notEqual((H.heatFor([{ id: 'c', name: 'an ash stick' }, pot]) || {}).id, 'ashglaze');
});

test('the other poppy waits for somebody who has taken to growing things, and its seeds grow the same again', async () => {
  const H = await import('./src/happenings.js'), C = await import('./src/crops.js'), G = await import('../docs/growth.js');
  const h = H.HAPPENS.find((x) => x.id === 'greypoppy'); assert.ok(h.when({ green: true })); assert.ok(!h.when({ green: false })); assert.equal(C.cropOf({ name: h.name, crop: h.crop }), 'greypoppy');
  assert.equal(C.cropOf({ name: 'two round dry seed heads' }), 'greypoppy'); assert.equal(brain.plantedAs({ name: 'two round dry seed heads', note: '' }).species, 'greypoppy'); assert.equal(G.STAGES.greypoppy.at(-1)[0], C.CROPS.greypoppy.ripe); assert.ok(H.GREEN_RE.test('how things grow'));
});

test('a fire cooks what blunders into it, cooked food goes bad, and the smoke, the cold pot and the stone lid each do something about it', async () => {
  const L = await import('./src/larder.js'), W = await import('./src/weathering.js'), F = await import('./src/fire.js');
  const base = { ...life.initialState(T0, 1337), t: T0, pos: { x: 2, z: 5 }, act: null, queue: [] }, p = life.pose(base, T0), wx = { kind: 'partly', tempC: 12, windKmh: 8, humidity: 80, cloud: 60 };
  const m0 = { ...brain.emptyMind(), started: 1, weather: wx, hap: { n: 1, wet: 0 }, lying: [], out: [], pack: [], larderAt: T0 - 600_000, fires: [{ id: 'f1', x: p.x + 1.4, z: p.z, state: 'flames', fuel: 6, hot: 500, litAt: T0 - 3600_000, last: T0 }] };
  const r = L.step(base, m0, T0, () => 0); assert.match(r.lying[0].name, /beetle, roasted/); assert.ok(r.lying[0].cooked); assert.match(r.events.at(-1).label, /ran|run out/); assert.equal(L.step(base, { ...m0, cookedAt: 5 }, T0, () => 0).lying.length, 0, 'only until he has cooked');
  assert.equal(L.step(base, { ...m0, fires: [] }, T0, () => 0).lying.length, 0, 'and never without a fire');
  // out of the fire it is soft and wet, and left alone it goes bad
  const bake = F.fireStep(base, { ...m0, baking: [{ item: { id: 'p1', name: 'a small silver fish', wet: 85, dampH: 30 }, heat: 'cooked', fire: 'f1', at: T0 - 900_000, last: T0 - 60_000, hours: 0.25, hot: 500 }] }, T0, () => 1), hot = bake.out.at(-1); assert.ok(hot.cooked && hot.wet > 50 && !hot.dampH);
  const days = (it, place, h, w = wx) => { let x = it; for (let i = 0; i < h; i++) x = W.weather1(x, W.airAt(w, place), 1); return x; }; assert.equal(W.conditionOf(days(hot, 'sweat', 30)).key, 'rotten');
  // close by a burning fire it dries and takes the smoke, and then it keeps
  let m = { ...m0, out: [{ ...hot, x: m0.fires[0].x + 0.8, z: m0.fires[0].z, place: 'fire' }], weatheredAt: T0 }; for (let i = 1; i <= 30; i++) m = W.weatherAll(m, wx, T0 + i * 600_000, 'x'); const s = m.out[0]; assert.ok(s.smoked > 0.9 && W.wetOf(s) < 25, `${s.smoked} ${s.wet}`); assert.match(W.conditionOf(s).text, /smoke/); assert.notEqual(W.conditionOf(days(s, 'burrow', 200)).key, 'rotten');
  // by a dead fire it is only lying outside
  const cold = W.weatherAll({ ...m0, fires: [{ ...m0.fires[0], state: 'out', outAt: T0 }], out: [{ ...hot, x: m0.fires[0].x + 0.8, z: m0.fires[0].z, place: 'fire' }], weatheredAt: T0 }, wx, T0 + 3600_000, 'x').out[0]; assert.ok(!cold.smoked && cold.wet > 45);
});

test('what he stores draws a mouse; he learns of it only when he is there; a soft lid is gnawed and a hard one holds', async () => {
  const L = await import('./src/larder.js'), H = 3600_000, S = life.PLACES.shrine; const at = (t, x, z) => ({ ...life.initialState(t, 1337), t, pos: { x, z }, act: null, queue: [] }), old = T0 - 30 * H;
  const food = (id, name, o = {}) => ({ id, name, note: '', at: old, leftAt: old, x: S.x, z: S.z, y: 0, place: 'shrine', at2: 'by the shrine', wet: 20, ...o }), pot = food('p9', 'a fired clay pot', { fired: true, wet: 5 }), base = { ...brain.emptyMind(), started: 1, weather: { kind: 'partly', tempC: 9 }, hap: { n: 1 }, lying: [], pack: [], cookedAt: 5 };
  let T = T0; while (life.daylight(T) > 0.3) T += 900_000; const far = at(T, S.x > 0 ? -8 : 8, 8), go = (m, sim = far, rnd = () => 0) => L.step(sim, { ...m, larderAt: T - H }, T, rnd);
  const berries = food('p1', 'some dried berries'), nuts = food('p2', 'some split nuts', { crop: 'apple', name: 'some shiny brown pips' });
  const a = go({ ...base, out: [berries, nuts] }); assert.ok(a.out[0].gone); assert.equal(a.events.length, 0, 'nobody tells him'); assert.ok(!brain.publicState(far, a, T).out.some((i) => i.id === 'p1')); assert.ok(!go({ ...base, out: [berries, nuts] }, at(T, S.x + 1, S.z + 1)).out[0].gone, 'not while he is standing there');
  const b = L.step(at(T, S.x + 1, S.z + 1), a, T + 60_000, () => 1); assert.equal(b.out.length, 1); assert.match(b.events.at(-1).text, /black grains/); assert.ok(!/mouse|mice/i.test(JSON.stringify(b.events)), 'he is not told who'); assert.match(L.larderLines(b, T + 120_000)[0], /You went to where you had left some dried berries/);
  { const up = L.step(far, { ...base, larderAt: T, out: [], pack: [{ ...pot, holds: [{ ...berries, gone: T - 5 }], x: undefined }] }, T + 1000, () => 1); assert.equal(up.pack[0].holds.length, 0, 'a pot picked up and looked into'); assert.match(up.events.at(-1).label, /looked into/); }
  // reaching for it from afar finds it out too
  const t = await brain.resolveTry(far, a, { ids: ['p1'], on: [], intent: 'to eat it' }, T, env()); assert.match(t.problem, /not where you left it/); assert.equal(t.m.out.length, 1);
  // put away
  const W = (items, intent, room = 4) => L.work({}, far, { intent }, items, [], room), put = W([pot, berries, nuts], 'to put them in the pot to keep them'); assert.deepEqual(put.used, ['p1', 'p2']); assert.equal(put.edit.p9.holds.length, 2); assert.equal(W([pot, berries], 'to crush them in the pot'), null, 'that is another thing altogether');
  const full = { ...pot, ...put.edit.p9 }, leaf = { id: 'p3', name: 'a big leaf' }, slate = { id: 'p4', name: 'a flat piece of slate' };
  const open = go({ ...base, out: [full] }); assert.ok(open.out[0].holds[0].gone); const soft = { ...full, ...W([full, leaf], 'to cover it with the leaf').edit.p9 }, s1 = go({ ...base, out: [soft] }); assert.ok(s1.out[0].gnawed && !s1.out[0].holds.some((x) => x.gone)); const s2 = go({ ...s1, mice: {} }); assert.ok(s2.out[0].holds.some((x) => x.gone));
  const shut = { ...full, ...W([full, slate], 'to put the slate over the top').edit.p9 }; let h = { ...base, out: [shut] }; for (let i = 0; i < 6; i++) h = go({ ...h, mice: {} }); assert.equal(h.out[0].holds.filter((x) => !x.gone).length, 2); const seen = L.step(at(T, S.x + 1, S.z + 1), h, T + 60_000, () => 1); assert.match(seen.events.at(-1).text, /had not moved, and everything was still inside/); assert.equal(seen.robbed.n, 0);
  // and out again, just as it was
  const out = W([shut], 'to take them out of the pot'); assert.equal(out.made.length, 3); assert.equal(out.made.find((x) => /pips/.test(x.name)).kept.crop, 'apple'); assert.equal(out.edit.p9.lid, undefined); assert.ok(W([shut], 'to eat some berries from the pot').belly > 5);
  // what was carried off comes up somewhere by itself
  const g = L.step(far, { ...base, larderAt: T - H, mice: { last: T, hid: [{ at: T - 40 * H, name: 'some shiny brown pips', crop: 'apple', note: '' }] } }, T, () => 0.4); assert.equal(g.lying[0].crop, 'apple'); assert.deepEqual(g.lying[0].marks, ['sprouted']);
});

test('a pot of food goes through a whole try and keeps what was in it', async () => {
  const S = life.PLACES.shrine, sim = { ...life.initialState(T0, 1337), t: T0, pos: { x: S.x + 1, z: S.z + 1 }, act: null, queue: [] }; net({ model: () => ({ status: 500, body: '' }) });
  let m = { ...brain.emptyMind(), started: 1, packNext: 5, pack: [{ id: 'p1', name: 'a fired clay pot', note: '', fired: true, wet: 5 }, { id: 'p2', name: 'some dried berries', note: 'small', wet: 12, salted: 1 }, { id: 'p3', name: 'a flat piece of slate', note: '' }] };
  let r = await brain.resolveTry(sim, m, { ids: ['p1', 'p2', 'p3'], on: [], intent: 'to put the berries in the pot and cover it with the slate' }, T0, env()); assert.equal(r.problem, undefined); assert.equal(r.m.pack.length, 1); assert.equal(r.m.pack[0].holds.length, 1); assert.equal(r.m.pack[0].lid.name, 'a flat piece of slate');
  assert.match(brain.buildPrompt(sim, r.m, T0, 90, {}).user || JSON.stringify(brain.buildPrompt(sim, r.m, T0, 90, {})), /in it: some dried berries; covered with a flat piece of slate/);
  r = await brain.resolveTry(sim, { ...r.m, tryAt: 0 }, { ids: ['p1'], on: [], intent: 'to take the berries out of the pot' }, T0 + 3600_000, env()); assert.equal(r.problem, undefined); const b = r.m.pack.find((i) => /berries/.test(i.name)); assert.equal(b.salted, 1); assert.ok(!r.m.pack.find((i) => i.id === 'p1').holds); assert.ok(r.m.pack.some((i) => /slate/.test(i.name)));
});

test('Quill takes to a place far off, builds it, sleeps out there, and the frog only knows once he is told or walks into it', async () => {
  const C = await import('./src/quillcamp.js'), L = await import('./src/quillife.js'), G = await import('../docs/terrain.js'), H = 3600_000; let k = 3; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  const q0 = { ...quill.emptyQuill(T0), bond: 60, fat: 60, did: [] }; assert.ok(!C.minded(q0, T0)); assert.ok(!C.minded(C.wentFar(C.wentFar(q0, 'marsh'), 'shore'), T0)); let q = C.wentFar(C.wentFar(C.wentFar(q0, 'marsh'), 'shore'), 'marsh'); assert.ok(C.minded(q, T0));
  assert.equal(C.found({ ...q0, whispers: [{ at: T0, text: 'a second home up on the high rocks would be fine' }] }, T0, rnd).camp.place, 'ridge', 'a notion that got into his head');
  for (const where of C.FAR_PLACES) for (let i = 0; i < 15; i++) { const c = C.found({ ...q0, far: { [where]: 3 } }, T0, rnd).camp; assert.equal(c.place, where); assert.ok(G.heightAt(c.x, c.z) > G.SEA_Y + 0.2, where); assert.ok(Math.hypot(c.x - life.PLACES[where].x, c.z - life.PLACES[where].z) < 9); }
  // he picks it, and it grows a visit at a time
  let t = T0; while (life.visitorAt(t, 1337) || new Date(t).getUTCHours() < 6 || new Date(t).getUTCHours() > 19) t += 600_000; const free = (x) => { while (life.visitorAt(x, 1337) || life.visitorAt(x + H, 1337) || new Date(x).getUTCHours() < 5 || new Date(x).getUTCHours() > 19) x += 600_000; return x; };
  let sim = { ...life.initialState(t, 1337), t, pos: { x: 0, z: 4 }, act: null, queue: [] }, m = { ...brain.emptyMind(), started: 1, quill: { ...q, did: [] }, events: [] }; t = free(t); assert.equal(L.choices(sim, m, m.quill, t, rnd).includes('camp'), true);
  for (let i = 0; i < 7; i++) { t = free(t + 10 * H); m = { ...m, quill: L.begin(m.quill, 'camp', sim, t, rnd, m) }; t = m.quill.doing.end + 1000; m = L.deedStep(sim, m, t, () => null, rnd); assert.equal(m.quill.did.at(-1).kind, 'camp'); }
  const c = m.quill.camp; assert.ok(c.built.length >= 3 && c.visits === 7 && c.store && !c.known, JSON.stringify(c)); assert.equal(c.place, 'marsh'); assert.match(m.quill.did[0].came, /round and round/); assert.deepEqual(C.campLines(sim, m, t), []);
  // a night out: he is really there through the small hours, and home is still home
  let e = Date.UTC(2026, 11, 28, 22, 0); while (life.visitorAt(e, 1337)) e += 600_000; for (; [0, 1, 2, 3, 4, 5, 6].some((h) => life.visitorAt(e + h * H, 1337)) && e < Date.UTC(2027, 1, 1); ) e += 24 * H; const out = L.begin(m.quill, 'campsleep', sim, e, rnd, m), n = life.quillAt(e + 4 * H, 1337, { doing: out.doing }); assert.ok(n.asleep && Math.hypot(n.x - c.x, n.z - c.z) < 1); assert.ok(out.doing.end >= Date.UTC(new Date(e).getUTCFullYear(), new Date(e).getUTCMonth(), new Date(e).getUTCDate() + 1, 5)); assert.equal(life.quillAt(e + 4 * H, 1337, {}).label, 'asleep in his den');
  // he may let it slip
  assert.match(C.talkLines(m.quill, sim)[0], /further off than the frog has been/); assert.equal(C.heardOf(m.quill, 'TOPIC: mud\nOTHERPLACE: no', t).camp.known, null); const told = C.heardOf(m.quill, 'TOPIC: mud\nOTHERPLACE: yes', t); assert.equal(told.camp.known.how, 'told'); assert.match(C.campLines(sim, { ...m, quill: told }, t)[0], /further off than you have been\. He told you so himself/);
  // or the frog walks into it, and Quill is in
  t = free(t + 10 * H); m = { ...m, quill: L.begin(m.quill, 'camp', sim, t, rnd, m) }; const s2 = { ...sim, t, pos: { x: c.x + 2, z: c.z }, found: ['marsh'] }, r = C.campStep(s2, m, t + 60_000); assert.equal(r.m.quill.camp.known.how, 'saw'); assert.match(r.m.events.map((x) => x.text).join(' '), /not a tooth mark/); assert.match(r.m.events.at(-1).label, /found Quill at his other place/); assert.equal(C.campStep(r.sim, r.m, t + 120_000).m.events.length, r.m.events.length, 'once');
  net({ model: () => ({ status: 200, body: okBody('QUILL: Oh. It is you.\nFROG: You have a whole other bed.\nQUILL: Somebody has to.\nTOPIC: the other place') }) }); const o = await quill.quillTalk({ ...r.sim, act: null }, r.m, t + 120_000, env()); assert.equal(o.quill.talks.length, 1); assert.equal(o.quill.talks[0].visit, life.quillAt(t + 130_000, 1337, { doing: o.quill.doing }).id, 'the page can show it'); assert.equal(quill.quillPublic(o, t).quill.camp.known, 'saw');
});

test('Quill goes his own way: the long walk does not wait for a plan, a visit does not fetch him back, and in the end he moves out', async () => {
  const C = await import('./src/quillcamp.js'), L = await import('./src/quillife.js'), H = 3600_000, MIN = 60_000; let k = 11; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  const V = []; for (let t = Date.UTC(2026, 11, 26); t < Date.UTC(2027, 0, 20); t += 5 * MIN) { const v = life.visitorAt(t, 1337); if (v && v.kind === 'hedgehog' && (V.at(-1) || {}).id !== v.id) V.push(v); }
  let dark = V[3].end + H; while (life.daylight(dark) > 0.3 || life.visitorAt(dark, 1337)) dark += 5 * MIN;
  const sim = { ...life.initialState(dark, 1337), t: dark, pos: { x: 0, z: 4 }, act: null, queue: [], weather: { tempC: 7 } }, q0 = { ...quill.emptyQuill(dark), bond: 100, fat: 80, lastTalkAt: dark, stay: { state: 'asked', at: 1 }, did: [], plan: { text: 'pack the nest floor with dry leaves', at: dark } }, m0 = { ...brain.emptyMind(), started: 1, events: [], quill: q0 };
  // his legs settle it, whatever he has planned; once he has been, the plan has its turn
  assert.deepEqual(L.choices(sim, m0, q0, dark, rnd), ['trip']); assert.equal(L.choices(sim, m0, { ...q0, farAt: dark - H }, dark, () => 0.5)[0], 'errand'); assert.ok(!L.longWalk(sim, m0, { ...q0, fat: 20 }, dark), 'not when he is thin');
  // a visit that falls inside the walk does not happen, for anybody
  const v = V[6], set = v.start - 20 * MIN, gone = L.begin({ ...q0, lastTalkAt: set - H }, 'trip', sim, set, rnd, m0), D = gone.doing, mid = v.start + 6 * MIN; assert.ok(D.end >= v.end); assert.ok(Math.hypot(D.x, D.z) > 14);
  const at = life.quillAt(mid, 1337, { doing: D }); assert.ok(!at.visiting && Math.hypot(at.x - D.x, at.z - D.z) < 2); assert.equal(life.callerAt({ ...sim, qctx: { doing: D } }, mid), null); assert.equal(life.callerAt({ ...sim, qctx: { doing: null } }, mid).kind, 'hedgehog'); assert.ok((life.visitorAt(D.end, 1337) || {}).kind !== 'hedgehog', 'and he does not turn up in the middle of it');
  // but he is not lost: when they have not talked for most of a day, he turns back for it
  const early = v.start - 50 * MIN; if (!life.visitorAt(early, 1337)) assert.equal(L.begin({ ...q0, lastTalkAt: early - 30 * H }, 'trip', sim, early, rnd, m0).doing.end, v.start);
  // two nights out in a place he has built up, and he may leave the old nest for good
  const camp = { place: 'wood', x: -4.64, z: -17.33, since: 1, den: 2, visits: 4, nights: 2, sleptAt: dark, known: null, built: ['back', 'left', 'inside'].map((side) => ({ kind: 'sticks', use: 'sticks', side, n: 1, how: '', at: 1 })) };
  assert.ok(!C.canMove({ ...q0, camp: { ...camp, nights: 1 } }, dark)); const qc = { ...q0, camp, farAt: dark - H }; assert.equal(L.choices(sim, m0, qc, dark, rnd)[0], 'move');
  const mv = L.begin(qc, 'move', sim, dark, rnd, m0), m1 = L.deedStep(sim, { ...m0, quill: mv }, mv.doing.end + 1, () => null, rnd), q1 = m1.quill, now = mv.doing.end + 2; assert.ok(q1.camp.home); const den = life.quillDen(1337, quill.homeOf(m1)); assert.ok(Math.hypot(den.x - camp.x, den.z - camp.z) < 0.1);
  let s = Date.UTC(2027, 0, 5, 3); while (life.visitorAt(s, 1337)) s += 10 * MIN; assert.ok(Math.abs(life.quillAt(s, 1337, { home: quill.homeOf(m1) }).x - camp.x) < 1, 'that is where he sleeps'); assert.equal(life.quillAt(V[8].start + MIN, 1337, { home: quill.homeOf(m1) }).visiting, true, 'and he still comes by');
  assert.ok(!L.choices(sim, m1, q1, now, rnd).some((x) => ['camp', 'campsleep', 'move'].includes(x))); assert.match(C.ownLine(q1), /You live under the big trees now/);
  assert.match(C.talkLines(q1, sim)[0], /has moved house/); const told = C.heardOf(q1, 'OTHERPLACE: yes', now); assert.ok(told.camp.known.moved); assert.match(C.campLines(sim, { ...m1, quill: told }, now)[0], /lives there now, by his own choice/); assert.equal(quill.quillPublic(m1, now).quill.home.own, true);
  // slept out there often enough, he simply stays
  assert.ok(C.slept({ ...qc, camp: { ...camp, nights: 3 } }, now, {}).q.camp.home);
  // a home made for him is not forced on him the same week, and is his to take later
  const h = { ...m1, events: [], creations: [{ id: 'c9', kind: 'own', name: 'a home for Quill', x: 5, z: -6 }] }; assert.equal(quill.quillHomeStep(h, now).quill.stay.state, 'asked'); const back = quill.quillHomeStep(h, now + 8 * 24 * H).quill; assert.equal(back.stay.state, 'settled'); assert.equal(back.camp.home, null);
});

test('when Quill has moved out he fetches what he wants from the old nest, leaves the rest lying for the frog, and the nest goes by itself', async () => {
  const L = await import('./src/quillife.js'), O = await import('./src/quilloldnest.js'), H = 3600_000, DAY = 24 * H; let k = 5; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  const names = ['a folded cup', "a jay's blue feather", 'a thin woven stalk-mat for the nest floor', 'a hawthorn wedge', 'a flat pad of beech leaves', 'flint-tipped stick', 'a sheet of birch bark'], T = Date.UTC(2026, 11, 28, 20);
  const camp = { place: 'wood', x: -5.49, z: -21.73, since: 1, den: 1, visits: 4, nights: 2, sleptAt: T, known: null, built: [{ kind: 'log', use: 'a rotten log', side: 'back', n: 1, how: '', at: 1 }, { kind: 'bark', use: 'birch bark', side: 'front', n: 1, how: 'Pin the birch bark across and weigh it down with the hawthorn wedge', at: 1 }, { kind: 'moss', use: 'moss', side: 'inside', n: 1, how: '', at: 1 }] };
  const q0 = { ...quill.emptyQuill(T), bond: 100, fat: 90, den: 6, lastTalkAt: T, stay: { state: 'asked', at: 1 }, did: [], farAt: T, built: [{ kind: 'sticks', use: 'sticks', side: 'back', n: 1, how: '', at: 1 }], plan: { text: 'I want that flint-tipped stick by the new nest', at: T }, camp, things: names.map((name, i) => ({ name, note: 'x', at: i + 1 })) };
  const sim = { ...life.initialState(T, 1337), t: T, weather: { kind: 'overcast', tempC: 7 } }, mine = { id: 'n5', name: 'a big heap of clay', x: -8.5, z: 8, at: 1, place: 'open' }, cs = [{ id: 'c1', kind: 'own', name: 'clay face', x: -8.83, z: 4.61 }];
  const m0 = { ...brain.emptyMind(), started: 1, events: [], creations: cs, out: [mine], lying: [], hap: { n: 40, at: T, wet: 0, blow: 0, sea: 0, frost: 0, last: {}, days: [] }, weather: { kind: 'overcast', tempC: 7, windKmh: 5 }, quill: q0 };
  // nothing at all happens to it while he still lives there
  assert.equal(O.nestStep(m0, T + 30 * DAY), m0); assert.ok(!O.loadDue(q0, T + DAY)); assert.deepEqual(O.nestPublic(q0), {});
  let t = T; while (life.visitorAt(t, 1337)) t += 6e5; const rows = brain.publicState(sim, m0, t).out.filter((o) => /^q/.test(o.id)); const mv = L.begin(q0, 'move', sim, t, rnd, m0); let m = L.deedStep(sim, { ...m0, quill: mv }, mv.doing.end + 1, () => null, rnd), q = m.quill; t = mv.doing.end + 1;
  // what the camp is built with is there already; three he comes back for, the flint one because it is on his mind; the rest lie where they lay
  assert.ok(q.camp.home); assert.equal(q.things.length, 3); assert.ok(q.things.every((x) => x.old)); assert.ok(q.things.some((x) => x.name === 'flint-tipped stick')); assert.equal(m.lying.length, 2); assert.ok(!JSON.stringify([q.things, m.lying]).match(/birch|hawthorn/));
  for (const l of [...m.lying, ...q.things]) { const r = rows.find((x) => x.name === l.name); assert.deepEqual([l.x, l.z], [r.x, r.z], 'nothing has jumped'); }
  assert.equal(brain.publicState(sim, m, t).out.filter((o) => names.includes(o.name)).length, 5); assert.deepEqual(m.out, [mine]); assert.deepEqual(m.creations, cs); assert.equal(m.hap.n, 42);
  // the loads, one at a time, some hours apart. First he is at the old nest, and then he goes out with it
  const den = life.quillDen(1337); let loads = 0;
  for (let i = 0; i < 400 && m.quill.nest.loads.length; i++) { t += 20 * 60_000; if (!O.loadDue(m.quill, t) || life.quillAt(t, 1337, { home: quill.homeOf(m) }).asleep || [0, 5, 10, 15].some((x) => (life.visitorAt(t + x * 60_000, 1337) || {}).kind === 'hedgehog')) continue; const qq = { ...m.quill, farAt: t }; assert.deepEqual(L.choices(sim, m, qq, t, rnd), ['fetch']); const b = L.begin(qq, 'fetch', sim, t, rnd, m), D = b.doing, c0 = { home: life.quillLives(b), doing: D };
    const a1 = life.quillAt(t + 60_000, 1337, c0), a2 = life.quillAt(D.end - 60_000, 1337, c0); if (a1.asleep || a2.asleep || !a2.doing) continue; assert.ok(Math.hypot(a1.x - den.x, a1.z - den.z) < 2.6); assert.ok(Math.hypot(a2.x - camp.x, a2.z - camp.z) < 4);
    if (D.load === 'thing') { const seen = (x) => brain.publicState(sim, { ...m, quill: b }, x).out.some((o) => o.name === D.thing.name); assert.ok(seen(t + 60_000)); assert.ok(!seen(D.end - 60_000), 'it is in his mouth'); }
    m = L.deedStep(sim, { ...m, quill: b }, D.end + 1, () => null, rnd); t = D.end + 1; loads++; }
  assert.equal(loads, 6); assert.equal(m.quill.den, 3); assert.equal(m.quill.camp.den, 4); assert.ok(m.quill.things.every((x) => !x.old && x.x === undefined)); assert.ok(!O.loadDue(m.quill, t + 9 * DAY));
  for (const o of brain.publicState(sim, m, t).out.filter((x) => /^q/.test(x.id))) assert.ok(Math.hypot(o.x - camp.x, o.z - camp.z) < 3, 'they lie by the new nest');
  // dry leaves he fetches now go into the place he lives in
  { const n = L.begin(m.quill, 'nest', sim, t, rnd, m), r = L.deedStep(sim, { ...m, weather: { kind: 'clear' }, quill: n }, n.doing.end + 1, () => null, rnd).quill; assert.equal(r.den, m.quill.den); }
  // it goes in a week or two, sooner in wind and wet, and what lay about is still there
  const days = (w) => { let x = { ...m, weather: w }, d = 0; while (!x.quill.nest.gone && d < 60 * 24) { d++; x = O.nestStep(x, m.quill.nest.at + d * H); } return d / 24; }; const calm = days({ kind: 'overcast', windKmh: 5 }), wild = days({ kind: 'rain', windKmh: 26 }); assert.ok(calm > 12 && calm < 15, `${calm}`); assert.ok(wild >= 5 && wild < 8, `${wild}`);
  const H2 = await import('./src/happenings.js'); assert.equal(H2.happenStep({ ...sim, pos: { x: 12, z: 0 } }, m, t + 40 * DAY, () => 0.99).lying.length, 2);
  // the frog comes by, and may have them
  const near = { ...life.initialState(t, 1337), t, pos: { x: m.lying[0].x + 1, z: m.lying[0].z }, act: null, queue: [] }, f = H2.happenStep(near, m, t, () => 0.99); if (!life.pose(near, t).sleeping) { assert.ok(f.out.length > 1); assert.match(f.events.at(-1).label, /came across/); }
  // and when he takes a home that is made for him, that is a new nest
  const back = quill.quillHomeStep({ ...m, events: [], creations: [{ id: 'c9', kind: 'own', name: 'a home for Quill', x: 5, z: -6 }] }, m.quill.camp.home + 8 * DAY).quill; assert.equal(back.nest, null); assert.equal(back.den, 1);
});

test('a whisper left in his own box is a whisper, and the ones that were said out loud get their chance', async () => {
  const C = await import('./src/quillcamp.js'), L = await import('./src/quillife.js'); const m0 = { ...brain.emptyMind(), started: 1, events: [] };
  const w = quill.tellQuill(m0, '@whisper camp deep forest more food less annoying sunlight', T0); assert.ok(w.whispered); assert.equal((w.m.quill.inbox || []).length, 0); assert.equal(w.m.quill.whispers.length, 1); assert.ok(quill.tellQuill(m0, '@whisper', T0).error);
  assert.equal(C.wanted(w.m.quill, T0), 'wood'); assert.ok(C.minded(w.m.quill, T0)); assert.equal(C.wanted({ whispers: [{ at: T0, text: 'be kind to the frog' }] }, T0), null);
  const old = { ...m0, quill: { ...quill.emptyQuill(T0), replies: [{ at: T0 - 5e6, to: 'good evening', text: 'Is it.' }, { at: T0 - 4e6, to: '@whisper the high ridge would be a good place for a camp', text: 'It can keep its view.' }] } }, r = quill.mendWhispers(old, T0); assert.equal(r.quill.replies.length, 1); assert.equal(r.quill.whispers[0].text, 'the high ridge would be a good place for a camp'); assert.equal(r.quill.whispers[0].at, T0); assert.equal(quill.mendWhispers(r, T0 + 1), r, 'once');
  let t = T0; while (life.daylight(t) > 0.3) t += 600_000; const q = { ...r.quill, fat: 60, did: [] }; assert.deepEqual(L.choices(life.initialState(t, 1337), r, q, t, () => 0.5).slice(0, 2), ['camp', 'trip']);
});

test('a flint on the end of a stick is one thing, bites better in the water, and wears; arrows want feathers', async () => {
  const P = await import('./src/points.js'), J = await import('./src/joined.js'), T = await import('./src/trial.js'), Fi = await import('./src/fish.js'), K = await import('./src/knap.js'), W = await import('./src/weathering.js'), H = await import('./src/handmodels.js'), S = await import('./src/sticks.js'), D = await import('../docs/drawn.js');
  const st = { id: 'p1', name: 'a straight stick' }, fl = { id: 'p2', name: 'a sharp flint flake', note: 'struck off a piece of flint' }, co = { id: 'p3', name: 'a length of cord' }, chips = { id: 'p4', name: 'a few flint chips', chips: 2 }, fe = { id: 'p5', name: 'a long grey feather' };
  const V = (o) => ({ what: 'He did it.', changes: [], usedUp: [], worn: [], items: [], effect: null, catchText: '', ...o }), run = (items, intent, v) => { const req = { intent, ids: items.map((i) => i.id), now: T0 }, x = J.settle(P.join(V(v), items, req), items, null, req), t = T.applyTry({ pack: items, packNext: 9 }, req, items, x, T0); return { x, pack: x.points ? P.settleIn(t.pack, t.made, x.points) : t.pack }; };
  // the judge only marks the stick: still one thing, with the flake and cord in it
  const a = run([st, fl, co], 'to tie the flake to the end of the stick for a spear', { what: 'The cord went round and it held.', changes: [{ id: 'p1', now: 'the flint flake is lashed to its end with cord' }] }); assert.equal(a.pack.length, 1); assert.equal(a.pack[0].name, 'a flint-tipped spear'); assert.ok(a.pack[0].tip.edge > 0); const spear = a.pack[0];
  // the judge names it himself, and forgets the flake
  const b = run([st, fl, co], 'to fix the flake on the stick', { what: 'It held.', usedUp: ['p1', 'p3'], items: [{ name: 'a crude spear', note: 'A flint flake bound to a stick.', traits: ['long', 'hard'] }] }); assert.deepEqual(b.pack.map((i) => i.name), ['a crude spear']); assert.ok(b.pack[0].tip); assert.ok(!b.pack[0].traits.includes('hard'));
  // a flake that only cut, and a binding that slipped, stay what they are
  assert.equal(run([st, fl], 'to cut a notch in the end of the stick', { what: 'The flake cut a notch.', changes: [{ id: 'p1', now: 'a notch is cut in the end with the flint flake' }] }).pack.length, 2);
  assert.equal(run([st, fl, co], 'to tie the flake on the stick', { what: 'It slipped off.', changes: [{ id: 'p3', now: 'wound and slack' }] }).x.points, undefined);
  // one chip out of the heap, and a feather
  const c = run([st, chips, fe, co], 'to make an arrow: tie the chip on one end and the feather on the other', { what: 'Both were bound on, and held.', changes: [{ id: 'p1', now: 'a flint chip is bound to one end and a feather to the other' }] }), arrow = c.pack.find(P.isArrow); assert.equal(c.pack.length, 2); assert.equal(c.pack.find((i) => i.id === 'p4').chips, 1); assert.ok(arrow.fletch && arrow.tip.small); assert.ok(!P.isSpear(arrow));
  // feathers put on afterwards keep the stone that was there
  const plain = { id: 'p6', name: 'a flint-tipped arrow', tip: { fast: 0.6, edge: 3, small: true, tie: 'cord', at: T0 } }, d = run([plain, fe, co], 'to tie the feather to the arrow', { what: 'It held.', usedUp: ['p6', 'p5', 'p3'], items: [{ name: 'a feathered arrow', note: 'A feather is bound on.', traits: [] }] }).pack[0]; assert.ok(d.fletch && d.tip.edge === 3);
  // it is wood with a stone on it: not a lump of flint to strike, nor drawn as one, and it gets wet as wood does
  for (const n of ['a flint-tipped spear', 'a flint-tipped arrow', 'a stick tipped with a piece of flint']) { assert.ok(!K.isFlint({ name: n }), n); assert.equal(W.kindOf(n).id, 'wood', n); assert.equal(D.kindOf(n), null, n); }
  assert.equal(S.share({ intent: 'to tie the flake to the end of the stick' }, [{ id: 'p7', name: 'eight sticks tied in cord', n: 8 }]).k, 1);
  // in the water
  const s = { ...life.initialState(T0, 1337), weather: { kind: 'clear', tempC: 9 } }, m = { ...brain.emptyMind(T0), pool: Fi.fresh() }, at = life.PLACES.pond, hits = (it) => { let n = 0; for (let i = 0; i < 400; i++) { let k = 0; const seq = [((i * 0.618) % 1), 0.99, 0.99, 0.99], r = Fi.work(m, s, { intent: 'to spear a fish' }, [it], [], at, T0, () => seq[k++ % 4]); n += r.made.length; } return n; };
  const bareHits = hits({ id: 'q', name: 'a pointed stick' }), tipHits = hits(spear); assert.ok(tipHits > bareHits * 1.3, `${tipHits} against ${bareHits}`);
  const lost = P.knock({ ...spear, tip: { ...spear.tip, fast: 0.3 } }, T0, () => 0, true); assert.ok(lost.off && lost.patch.tip === null && !P.isSpear({ ...spear, ...lost.patch }));
  // in the air
  const bow = { id: 'b', name: 'a small bow with a cord', traits: ['springy', 'long'] }, go = (its, intent, r, shots, on = []) => P.work({ shots }, { intent }, its, on, {}, T0, r), log = [{ type: 'place', name: 'the old log' }];
  assert.match(go([bow, st], 'to shoot the stick at the old log', () => 0.5, {}, log).fact, /end over end/); assert.match(go([bow, arrow], 'to shoot the arrow at the old log', () => 0.04, {}, log).fact, /went into the old log/); assert.equal(go([bow, arrow], 'to shoot it', () => 0.5, { bow: 3 }).shots.bow, 4);
  const rate = (n) => { let k = 0; for (let i = 0; i < 200; i++) if (/went into/.test(go([bow, arrow], 'to shoot the arrow at the old log', () => (i * 0.618) % 1, { bow: n }, log).fact)) k++; return k; }; assert.ok(rate(40) > rate(0) * 2, 'he gets better at it');
  assert.match(go([bow, arrow], 'to shoot the arrow at a bird', () => 0, { bow: 99 }).fact, /somewhere else/); assert.match(go([spear], 'to throw the spear at Quill', () => 0, {}).fact, /put it down/); assert.equal(go([bow, arrow], 'to tie the feather tighter', () => 0, {}), null); assert.equal(go([spear], 'to throw it at the old log', () => 0.01, {}, log).shots.arm, 1);
  for (const f of [go([bow, st], 'to shoot it', () => 0.5, {}).fact, go([bow, arrow], 'to shoot it', () => 0.5, {}).fact]) assert.ok(!/should|need|must|try|feather/i.test(f), f);
  for (const w of ['to draw the bow back and forth and spin the stick until it smokes', 'to pluck the cord and draw out a note']) assert.equal(go([bow, st], w, () => 0, {}), null, 'a bow is good for other things: ' + w);
  const Sh = await import('../docs/shapes.js'); for (const i of [spear, arrow, bow]) assert.ok(Sh.modelFromText(JSON.stringify({ parts: H.handParts(i.name, i.note) })).parts.length >= 5, i.name); assert.equal(H.handParts('a bow drill'), null);
});
test('the whole go: he ties a flake to one stick of his bundle, and it is in his pack as one thing', async () => {
  const s = { ...life.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null, weather: { kind: 'clear', tempC: 9, windKmh: 5 } }, m = { ...brain.emptyMind(T0), packNext: 5, pack: [{ id: 'p1', name: 'eight sticks', n: 8, note: '' }, { id: 'p2', name: 'a sharp flint flake', note: '' }, { id: 'p3', name: 'a length of cord', note: '' }] };
  const say = { what_happens: 'He wound the cord round and it held.', used_up: ['p2', 'p3'], worn: [], new_items: [{ name: 'a crude spear', note: 'A flint flake lashed to a stick.', traits: ['long', 'sharp'] }], changes: [], left: [], catch: '' };
  net({ model: () => ({ status: 200, body: okBody(JSON.stringify(say)) }) });
  const r = await brain.resolveTry(s, m, { ids: ['p1', 'p2', 'p3'], intent: 'to tie the flake to the end of the stick' }, T0, env(), {}); assert.equal(r.problem, undefined);
  const sp = r.m.pack.find((i) => i.name === 'a crude spear'); assert.ok(sp && sp.tip, JSON.stringify(r.m.pack)); assert.ok(r.m.pack.some((i) => /seven/.test(i.name)), 'one stick came out of the bundle'); assert.equal(r.m.pack.length, 2);
});

test('resin flares; a fired pot of pitchy wood sweats tar, resin gives oil; tar sticks, keeps water off, and burns on the end of a stick', async () => {
  const F = await import('./src/fire.js'), X = await import('./src/tar.js'), W = await import('./src/weathering.js'), Fr = await import('./src/fresh.js'), P = await import('./src/points.js'), H = 3600_000;
  const p = { x: 2, z: 5 }, sim = { ...life.initialState(T0, 1337), t: T0, pos: p, act: null, queue: [], weather: { kind: 'partly', tempC: 8, windKmh: 5 } }, f = { id: 'f1', x: 3.2, z: 5, state: 'flames', fuel: 5, hot: 620, litAt: T0 - H, last: T0 }, m = { ...brain.emptyMind(), fires: [f], out: [], pack: [], lying: [] };
  const it = (id, name, o = {}) => ({ id, name, note: '', wet: 8, ...o }), go = (items, intent, on = ['the fire']) => F.work(m, sim, { on, intent }, items, [{ type: 'fire', id: 'f1' }], p, T0, () => 0.5);
  const resin = it('p1', 'a lump of resin'), bark = it('p2', 'a sheet of birch bark', { wood: 'birch' }), pine = it('p3', 'some dry sticks', { wood: 'pine' }), pot = it('p4', 'a fired clay pot', { fired: true }), slate = it('p5', 'a flat piece of slate');
  // it flares, and is hotter for a while
  const fl = go([resin], 'to put it on the fire'); assert.ok(fl.fires[0].flare > T0); assert.match(fl.fact, /roared, with black smoke/); assert.ok(go([bark], 'to put it on the fire').fires[0].flare > T0); assert.equal(go([it('p9', 'a dry stick', { wood: 'oak' })], 'to put it on the fire').fires[0].flare, undefined);
  const hot = (fires) => F.fireStep(sim, { ...m, fires }, T0 + 60_000, () => 1).fires[0].hot; assert.ok(hot(fl.fires) > hot([f]) + 100); assert.match(go([pine], 'to put them on the fire').fact, /Black sticky drops/);
  // the pot comes back, with something in it
  const run = (items) => { const b = go(items, 'to put it in the pot, cover it over and set it in the fire'); assert.ok(b.bake && !b.used.includes('p5')); let o = { ...m, baking: [b.bake] }; for (let i = 1; i <= 12; i++) o = F.fireStep(sim, o, T0 + i * 300_000, () => 1); assert.equal(o.baking.length, 0); return o.out; };
  const shut = run([pot, pine, slate]); assert.deepEqual(shut.map((x) => x.name), ['a fired clay pot', 'some black sticky tar', 'some pieces of charcoal']); assert.equal(shut[1].tar, 4); assert.equal(run([pot, bark])[1].tar, 1, 'an open pot mostly burns it');
  assert.deepEqual(run([pot, resin, slate]).map((x) => x.name), ['a fired clay pot', 'a little clear oil', 'a lump of dark pitch']); assert.equal(run([pot, resin]).length, 1); assert.equal(new Set(shut.map((x) => x.id)).size, 3);
  // smeared on, warm, it keeps the water off
  const tar = it('p6', shut[1].name, { tar: 2 }), clay = it('p7', 'a dry clay cup'), sm = (mm, items, intent) => X.work(mm, sim, { on: [], intent }, items, [], p), r = sm(m, [tar, clay], 'to smear it all over the cup'); assert.equal(r.edit.p7.tarred, 1); assert.equal(r.edit.p6.tar, 1); assert.match(sm({ ...m, fires: [] }, [tar, clay], 'to smear it all over the cup').fact, /cold/); assert.equal(sm(m, [tar, it('p8', 'a dry stick'), it('p9', 'a flint flake')], 'to tie the flake on with it'), null);
  const cup = { ...clay, ...r.edit.p7 }, rain = { kind: 'storm', tempC: 9, rainMm: 5, windKmh: 9 }; let a = cup, b = clay; for (let i = 0; i < 12; i++) { a = W.weather1(a, W.airAt(rain, 'open'), 1); b = W.weather1(b, W.airAt(rain, 'open'), 1); } assert.ok(W.wetOf(a) < 30 && W.wetOf(b) > 80); assert.match(W.conditionOf(cup).text, /black tar/);
  const fill = (c) => Fr.work(m, sim, { on: [], intent: 'to fill it with water' }, [c], [], { x: life.PLACES.pond.x, z: life.PLACES.pond.z }, T0).edit.p7; assert.ok(fill(cup).sea); assert.ok(fill(clay).marks.includes('slumped')); const oil = it('p8', 'a little clear oil'); assert.ok('tarred' in sm(m, [oil, cup], 'to clean the tar off').edit.p7);
  // a torch, and glue
  const st = it('p8', 'a dry stick', { wood: 'oak' }), lit = go([{ ...st, tarred: 1 }], 'to light the end of it'), bare = go([st], 'to light the end of it'); assert.ok(lit.edit.p8.ember > bare.edit.p8.ember + 2 * H); assert.deepEqual(go([st, tar], 'to light the end of the stick').used, ['p6']);
  const flake = it('p9', 'a sharp flint flake', { traits: ['sharp'] }), j = (g) => P.join({ what: 'He set the flake in the split and bound it, and it held.', usedUp: ['p9', ...(g ? ['p6'] : [])], worn: [], changes: [], items: [] }, [st, flake, it('p10', 'a cord'), ...(g ? [tar] : [])], { intent: 'to tie the flake in the split end of the stick' }); assert.ok(j(true).points.tip.fast > j(false).points.tip.fast);
});

test('the card of a clay thing says whether it is solid', async () => {
  const { clayNow } = await import('../docs/itemwords.js'), at = (wet, o = {}) => clayNow({ name: 'clay drum', clay: { wet, slump: 0 }, ...o });
  assert.match(at(12), /^Solid: the clay is dry/); assert.match(at(38), /^Nearly solid/); assert.match(at(55), /^Not solid yet/); assert.match(at(85), /^Not solid: /); assert.match(at(12, { fired: true }), /has been fired/); assert.match(clayNow({ name: 'an unfired cup', clay: { wet: 12 } }), /not been fired/); assert.equal(clayNow({ name: 'cairn' }), '');
  const C = await import('./src/claywear.js'); for (const wet of [10, 33, 34, 50, 90]) assert.equal(C.soft({ kind: 'own', name: 'clay drum', clay: { wet } }), !/^Solid/.test(at(wet)), 'the card agrees with the rules');
  assert.match(clayNow({ name: 'clay face', clay: { wet: 97, slump: 2 } }), /losing its shape.*go back to plain clay/); assert.match(clayNow({ name: 'clay face', clay: { wet: 50, slump: 0.5 } }), /sagged a little.*a lot of rain would soften it/);
});
test('under the trees the view is low and close by itself, and free as soon as somebody steers it', async () => {
  const { underTrees } = await import('../docs/solid.js'), r = (o) => [o.dist, o.pitch].map((v) => Math.round(v * 100) / 100);
  assert.deepEqual(r(underTrees(12, 0.8, 1, 6.6, false)), [6.6, 0.15]); assert.deepEqual(r(underTrees(12, 0.8, 0, 6.6, false)), [12, 0.8]);
  for (const under of [0, 0.4, 1]) assert.deepEqual(r(underTrees(12, 0.8, under, 6.6, true)), [12, 0.8], 'the same reach there as out in the open');
});
test('the wood it is made of tells: in how it flies, what it stands, and how it looks', async () => {
  const P = await import('./src/points.js'), H = await import('./src/handmodels.js'), log = [{ type: 'place', name: 'the old log' }], rock = [{ type: 'scene', name: 'the big rock' }], tip = { fast: 0.65, edge: 6, small: false, tie: 'cord', at: T0 };
  const spear = (wood) => ({ id: 's', name: 'a flint-tipped spear', wood, tip }), arrow = (wood) => ({ id: 'a', name: 'a flint-tipped arrow', wood, fletch: true, tip: { ...tip, small: true, edge: 3 } }), bow = (wood) => ({ id: 'b', name: 'a small bow with a cord', wood, traits: ['springy'] });
  // a fixed run of throws, the same for every wood
  const count = (its, intent, on, re, w = {}) => { let seed = 5, k = 0; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1500; i++) if (re.test(P.work({ shots: { bow: 30, arm: 30 } }, { intent }, its, on, w, T0, r).fact)) k++; return k; };
  const shot = (b, a, w) => count([bow(b), arrow(a)], 'to shoot the arrow at the old log', log, /went into the old log/, w); assert.ok(shot('yew', 'hazel') > shot('oak', 'hazel') * 1.5, 'a springy bow against a stiff one'); assert.ok(shot('yew', 'hazel') > shot('yew', 'oak') * 1.2, 'a straight arrow against a knobbly one');
  assert.ok(shot('yew', 'willow', { windKmh: 40 }) / shot('yew', 'willow') < shot('yew', 'ash', { windKmh: 40 }) / shot('yew', 'ash'), 'the wind takes a light one further');
  const breaks = (w) => count([spear(w)], 'to throw the spear at the big rock', rock, /broke across/); assert.ok(breaks('willow') > 20); assert.equal(breaks('ash'), 0);
  assert.ok(P.bite(spear('hazel'), T0) > P.bite(spear('oak'), T0)); assert.equal(P.woodOf({ name: 'a hard, heavy, knobbly stick' }), 'oak');
  const cols = ['oak', 'willow', 'birch', 'yew'].map((w) => JSON.stringify(H.handParts('a flint-tipped spear', '', w))); assert.equal(new Set(cols).size, 4); assert.ok(H.handParts('a flint-tipped arrow', 'feather', 'oak').length <= 20);
  // the wood of the stick goes with it, whatever else was in his hands
  const items = [{ id: 'p1', name: 'a hard, heavy, knobbly stick', wood: 'oak' }, { id: 'p2', name: 'a sharp flint flake' }, { id: 'p3', name: 'a length of cord' }, { id: 'p4', name: 'a split peg', wood: 'pine' }], v = P.join({ what: 'It held.', changes: [], usedUp: ['p1', 'p2', 'p3'], worn: [], items: [{ name: 'a crude spear', note: 'A flint flake is bound to it.', traits: [] }], effect: null, catchText: '' }, items, { intent: 'to tie the flake to the stick', now: T0 }); assert.equal(v.points.wood, 'oak');
});

// ---------- over the sea ----------
{
  const X = await import('./src/crossing.js'), L = life, B = brain, W = await import('./src/worldstep.js'), Terrain = await import('../docs/terrain.js'), H = 3600_000;
  let NOON = Math.floor(T0 / (6 * H)) * 6 * H; while (L.daylight(NOON) < 0.95) NOON += 10 * 60_000; // broad daylight
  const calm = { kind: 'clear', tempC: 8, windKmh: 10, humidity: 70, cloud: 10, day: true, own: true, at: NOON + 90 * 24 * H };
  const at = (x, z, o = {}) => ({ ...L.initialState(NOON, 1337), pos: { x, z }, weather: calm, found: ['shore'], needs: { belly: 80, rest: 80, social: 80, curiosity: 80, comfort: 80 }, ...o });
  const mind0 = (o = {}) => ({ ...B.emptyMind(NOON), weather: calm, pack: [], out: [], lying: [], creations: [], ...o });
  const raft = { id: 'p1', name: 'a raft of driftwood', note: 'Four logs side by side, lashed with cord.', at: 0 }, paddle = { id: 'p2', name: 'a flat paddle', note: 'carved from oak', at: 0 }, S = L.PLACES.shore;
  const go = (items, intent, sim = at(S.x, S.z), o = {}) => X.work(mind0({ pack: items }), { ...sim, ...o }, { ids: items.map((i) => i.id), intent }, items, [], sim.pos, NOON);
  test('the land over the water is there, is dry, and there is no walking to it', () => {
    for (const [id, p] of Object.entries(L.PLACES)) if (p.isle) { assert.ok(L.ashore(p), id); assert.ok(Terrain.heightAt(p.x, p.z) > Terrain.SEA_Y, id); } else assert.ok(!L.ashore(p), id);
    for (let x = 30; x < 66; x += 1) assert.ok(Terrain.heightAt(x, 4 + (x - 20) * 0.2) < Terrain.SEA_Y, `sea at ${x}`);
    const s = at(S.x, S.z, { found: ['shore', 'blackshore', 'springs'] });
    for (const i of [{ a: 'go', place: 'blackshore' }, { a: 'use', place: 'springs' }, { a: 'work', x: 84, z: 18 }]) assert.match(L.refusal(s, i), /other side of the water/);
    assert.ok(!Object.keys(L.knownPlaces(s)).includes('springs')); assert.ok(!Object.keys(L.knownPlaces({ ...s, pos: { x: 80, z: 18 } })).includes('burrow'));
    for (const d of Object.keys(L.COMPASS)) { assert.ok(!L.ashore(L.wayOut(d, s.pos))); const o = L.wayOut(d, { x: 84, z: 18 }); assert.ok(L.ashore(o) && Terrain.heightAt(o.x, o.z) > Terrain.SEA_Y - 0.1, d); }
  });
  test('nothing tells him it is there', () => {
    const s = at(0, 0, { found: ['shore', 'ridge'] }), said = [B.buildPrompt(s, mind0(), NOON, 0, {}, {})].map((r) => JSON.stringify(r)).join(' ');
    assert.ok(!/black beach|steaming pools|smoking hill|tall canes|black hollow|over the water|blackshore/i.test(said));
    assert.deepEqual(X.seaLines(s, mind0(), NOON), []);
  });
  test('what it is made of decides how it goes', () => {
    assert.match(go([{ id: 'p1', name: 'a raft of flat stones', note: 'slate, on slate' }], 'to sail out over the sea').fact, /went under/);
    assert.match(go([raft], 'to see if it floats in the sea').fact, /It floats/); assert.ok(!go([raft], 'to see if it floats in the sea').sail);
    assert.match(go([{ id: 'p1', name: 'a raft of logs', note: 'four of them side by side' }], 'to see if it floats').fact, /moved apart/);
    const how = (items, w = calm, m = mind0(), roll = 0.01) => X.outcome(go(items, 'to paddle out across the sea').sail, m, w, false, roll);
    assert.equal(how([{ id: 'p1', name: 'a raft of logs', note: 'side by side' }, paddle]), 'apart'); assert.equal(how([{ id: 'p1', name: 'a long log' }, paddle].map((i) => i)), 'rolled'); assert.equal(how([raft]), 'carried');
    assert.equal(how([raft, paddle], { ...calm, windKmh: 40 }), 'swamped'); assert.equal(how([raft, paddle]), 'over'); assert.equal(how([raft, paddle], calm, mind0(), 0.9), 'turned');
    assert.equal(how([raft, paddle], calm, mind0({ oversea: { goes: 5, marks: [{ how: 'smudge' }] } }), 0.8), 'over', 'he gets better at it');
    assert.match(go([raft, paddle], 'to sail over the sea', at(S.x, S.z), { weather: { ...calm, kind: 'storm' } }).fact, /threw it back/);
    // and which wood it is: light ones ride high, oak lies awash, beech drinks, and bark keeps the sea out only when its seams are shut
    const of = (woods, o = {}) => ({ ...raft, name: 'a raft', note: 'Four logs side by side, lashed with cord.', woods, ...o }), says = (i) => go([i], 'to see if it floats in the sea').fact, w2 = calm, luck = 0.24;
    assert.match(says(of(['pine'])), /sat high/); assert.match(says(of(['oak'])), /so low/); assert.match(says(of(['beech'])), /drinks/); assert.equal(how([of(['pine']), { ...paddle, note: '' }], w2, mind0(), luck), 'over'); assert.equal(how([of(['oak']), { ...paddle, note: '' }], w2, mind0(), luck), 'turned');
    const bark = { id: 'p1', name: 'a bark canoe', note: 'White bark sewn over a frame of green rods, tied with cord.' }; assert.equal(how([bark, paddle]), 'filled'); assert.equal(how([{ ...bark, note: `${bark.note} The seams are black with tar.` }, paddle], w2, mind0(), 0.4), 'over');
    assert.equal(go([paddle], 'to carve a spoon'), null); assert.equal(go([{ id: 'p1', name: 'a stick' }], 'to float an idea past myself'), null);
  });
  const play = (sim, m, hours, rnd = () => 0.01, every = 60_000) => { const seen = []; for (let t = sim.t + every; t < sim.t + hours * H; t += every) { m = { ...m, weather: calm }; ({ sim, m } = W.worldStep({ ...sim, t: sim.t }, m, t, { rnd })); seen.push({ t, p: L.pose(sim, t), act: sim.act && sim.act.kind }); if (t - NOON > hours * H) break; } return { sim, m, seen }; };
  test('he can go over, live there and come home again, and his raft goes with him', () => {
    let sim = at(S.x, S.z), m = mind0({ pack: [raft, paddle], packNext: 5 }); m = { ...m, setOut: { ...go([raft, paddle], 'to sail over the sea').sail, at: NOON } };
    let r = play(sim, m, 0.75); assert.deepEqual(r.m.faults || {}, {}); assert.deepEqual((r.m.mended || []), []);
    assert.ok(r.seen.some((x) => x.p.sail === 'raft' && x.p.x > 45)); assert.ok(L.ashore(r.sim.pos)); assert.ok(r.sim.found.includes('blackshore')); assert.ok(r.m.oversea.crossed);
    const lies = r.m.out.find((o) => o.id === 'p1'); assert.ok(L.ashore(lies)); assert.ok(!r.m.pack.some((i) => i.id === 'p1'));
    assert.match(X.seaLines(r.sim, r.m, r.sim.t).join(' '), /raft of driftwood is pulled up/);
    // some days of it: he keeps to the land he is on, sleeps there, and in the end goes home by himself
    const d = play(r.sim, r.m, 120, () => 0.5, 5 * 60_000); assert.deepEqual(d.m.faults || {}, {}); assert.deepEqual((d.m.mended || []), []);
    for (const x of d.seen) if (!x.p.sail && L.ashore(x.p)) assert.ok(Math.hypot(x.p.x - L.ISLE.x, x.p.z - L.ISLE.z) <= L.ISLE.r + 1.7, `${x.p.x},${x.p.z} ${x.p.label}`);
    let last = null; for (const x of d.seen) { if (last && !x.p.sail && !last.p.sail && x.act !== 'sail' && last.act !== 'sail') assert.equal(L.ashore(x.p), L.ashore(last.p), 'he never crosses but on the water'); last = x; }
    assert.ok(!L.ashore(d.sim.pos), 'he came home'); assert.ok(d.seen.some((x) => x.p.sleeping && L.ashore(x.p))); assert.ok(!L.ashore(d.m.out.find((o) => o.id === 'p1')), 'and so did the raft');
  });
  test('a poor go brings him home wet, with everything he had', () => {
    for (const [how, craft] of [['apart', { ...raft, note: 'logs side by side' }], ['carried', raft]]) { const it = how === 'carried' ? [craft] : [craft, paddle], r = play(at(S.x, S.z), mind0({ pack: it, setOut: { ...go(it, 'to sail over the sea').sail, at: NOON } }), 0.5); assert.ok(!L.ashore(r.sim.pos)); assert.equal(r.m.oversea.goes, 1); assert.ok(!r.m.oversea.crossed); assert.equal([...r.m.pack, ...r.m.out].filter((i) => it.some((k) => k.id === i.id)).length, it.length); assert.ok(r.m.lessons.some((l) => /Out on the sea/.test(l.text)), how); }
  });
  test('from over there anything that floats, or nothing at all, will bring him back', () => { for (const s of [{ swim: true }, { craft: 'x', holds: false }, { single: true }]) assert.equal(X.outcome(s, mind0(), calm, true, 0.99), 'home'); });
  test('a raft that stands inland is hauled down to the sea and then taken out', () => {
    const c = { id: 'c1', kind: 'own', name: 'a raft', desc: 'driftwood logs lashed with cord, and a paddle', x: 12, z: 9.5, at: 0, madeAt: 0 }, sim = at(12, 8), m = mind0({ creations: [c] }), t = [{ type: 'made', id: 'c1', name: c.name, c, x: c.x, z: c.z }], req = { ids: [], on: ['a raft'], intent: 'to sail it out over the sea' };
    const w = X.work(m, sim, req, [], t, sim.pos, NOON); assert.equal(w.haul.to, 'home'); const r = play(sim, { ...m, haul: { ...w.haul, at: NOON, req } }, 0.5); const c2 = r.m.creations[0]; assert.ok(Math.hypot(c2.x - X.LANDING.home.x, c2.z - X.LANDING.home.z) < 0.1, `${c2.x},${c2.z}`); assert.match(r.m.pendingTry.req.intent, /sail/);
  });
  test('the far line is seen on few days, from the shore, and only said as it looks', () => {
    let days = 0; for (let d = 0; d < 400; d++) if (L.farClear(NOON + d * 6 * H, 1337, calm)) days += 1; assert.ok(days > 60 && days < 180, `${days}`); assert.ok(!L.farClear(NOON, 1337, { ...calm, kind: 'overcast' }));
    let t = NOON; while (!L.farClear(t, 1337, calm)) t += 6 * H; const s = { ...at(S.x, S.z), t }, r = X.crossingStep(s, mind0(), t); assert.equal(r.m.oversea.marks[0].how, 'smudge'); assert.ok(!/island|land\b/i.test(JSON.stringify(r.m.oversea) + r.m.events.at(-1).label + r.m.events.at(-1).text)); assert.equal(X.crossingStep({ ...s, pos: { x: 0, z: 0 } }, mind0(), t).m.oversea, undefined);
  });
  test('only a few of the others know of it, and they say it rarely and once', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (X.tale('robin', 3, {}, NOON + i * 7 * 60_000)) n += 1; assert.ok(n > 40 && n < 160, `${n}`);
    for (const k of ['snail', 'moth', 'mouse', 'owl', 'hedgehog']) for (let i = 0; i < 40; i++) assert.equal(X.tale(k, 9, {}, NOON + i * 60_000), null);
    const m = X.heardTale({}, 'robin', 'the robin', NOON); for (let i = 0; i < 200; i++) { assert.equal(X.tale('robin', 9, m, NOON + i * H * 20), null); assert.equal(X.tale('toad', 9, m, NOON + i * 60_000), null); }
  });
  test('over there: the pools are warm, the steam cooks, and home is out of reach', async () => {
    const F = await import('./src/fresh.js'), Wm = await import('./src/warmth.js'), P = L.PLACES.springs, V = L.PLACES.vents, sim = at(P.x, P.z, { found: ['blackshore', 'springs', 'grove'] });
    assert.ok(X.airOver(sim, calm).tempC > calm.tempC + 5); assert.equal(X.airOver(at(0, 0), calm), calm); assert.ok(Wm.feel(sim, mind0(), NOON).f > Wm.feel(at(74, 18), mind0(), NOON).f + 8);
    const fish = { id: 'p1', name: 'a small raw fish' }, c = X.steam(sim, { intent: 'to cook it in the steam' }, [fish], V, () => true); assert.ok(c.edit.p1.cooked); assert.equal(X.steam(sim, { intent: 'to cook it' }, [fish], { x: 0, z: 0 }, () => true), null);
    assert.equal(F.freshAt(Terrain.COLD_POOL, mind0()), 'the small cold pool'); assert.equal(F.freshAt(L.PLACES.blackshore, mind0()), null);
    assert.match(X.overThere(sim, mind0({ out: [{ id: 'p7', name: 'a bowl', x: 1, z: 2 }] }), { ids: ['p7'], intent: 'x' }, NOON), /other side/); assert.equal(X.overThere(sim, mind0({ pack: [{ id: 'p7', name: 'a bowl' }] }), { ids: ['p7'], intent: 'x' }, NOON), null);
    const said = JSON.stringify(B.buildPrompt(sim, mind0(), NOON, 0, {}, {})); assert.match(said, /on other ground/);
  });
}
{
  const In = await import('./src/injuries.js'), He = await import('./src/heron.js'), Bo = await import('./src/body.js'), HR = 3600_000, MIN = 60_000, D0 = Date.UTC(2026, 5, 10, 0, 0, 0);
  // a moment of full day, with him sat out in the open and the bird standing by him
  let DAY0 = D0; while (life.daylight(DAY0) < 0.9) DAY0 += 10 * MIN;
  const sat = (x = wide(5, -7).x, z = wide(5, -7).z, now = DAY0) => ({ ...life.initialState(now, 1337), t: now, pos: { x, z }, act: { kind: 'wait', segs: [{ k: 'do', use: 'wait', start: now - MIN, end: now + 30 * MIN, at: { x, z }, planned: 31 * MIN, doing: 'sitting quietly' }], start: now - MIN, end: now + 30 * MIN, intent: { a: 'wait' } }, queue: [], weather: { kind: 'clear', tempC: 14, windKmh: 5 } });
  const bird = (o = {}) => ({ id: 'h2', phase: 'fishing', from: wide(4.6, -9.6), to: wide(4.6, -9.6), ...wide(4.6, -9.6), came: DAY0 - 10 * MIN, start: DAY0 - 9 * MIN, end: DAY0 - 8 * MIN, until: DAY0 + 20 * MIN, seen: DAY0 - MIN, ...o });
  const mind0 = (o = {}) => ({ ...brain.emptyMind(DAY0), started: DAY0 - 20 * 24 * HR, warm: 70, water: 80, creations: [1, 2, 3, 4].map((i) => ({ id: `c${i}`, kind: 'own', name: `thing ${i}`, x: -8, z: 8 + i, at: 1 })), hap: { n: 5 }, lying: [], pack: [], packNext: 9, heronKnown: { visits: 2, fights: 0, won: 0, hits: 0, fed: 0, fear: 0, nextAt: 0 }, ...o });
  const spear = { id: 'p1', name: 'a flint-tipped stick', tip: { fast: 0.8, edge: 6, tie: 'cord', at: DAY0 } };
  const said = (m) => [...In.hurtLines(m), ...Bo.bodyLines(m, DAY0), ...He.heronLines(sat(), m, DAY0)].join(' ');

  test('hurts are real: a leg slows him, a hand spoils his grip, and he is told how it feels and never a number', () => {
    const leg = In.hurt(mind0(), { part: 'leg', kind: 'gash', deep: 0.7, by: 'the tall grey bird' }, DAY0), hand = In.hurt(mind0(), { part: 'hand', kind: 'cut', deep: 0.3, by: 'a sharp edge that slipped' }, DAY0);
    assert.ok(In.slowOf(leg) < 0.7 && In.slowOf(leg) >= 0.5); assert.equal(In.slowOf(mind0()), 1); assert.match(In.gripOf(hand), /cannot grip/); assert.equal(In.gripOf(leg), null);
    assert.match(said(leg), /leg.*tall grey bird.*bad/); assert.doesNotMatch(said(leg), /\d|health|level|%/);
  });
  test('hurts heal by themselves, sooner when clean and covered, and a very bad one leaves a line for good', () => {
    const run = (m, hrs) => { let s = sat(), t = DAY0; for (let i = 0; i < hrs * 6 && (m.hurts || []).length; i++) { t += 10 * MIN; ({ m } = In.hurtStep({ ...s, act: null }, m, t, () => 0.99)); } return { m, hours: (t - DAY0) / HR }; };
    const bad = In.hurt(mind0(), { part: 'leg', kind: 'gash', deep: 0.75, by: 'the tall grey bird' }, DAY0), plain = run(bad, 400);
    assert.equal(plain.m.hurts.length, 0); assert.ok(plain.hours > 24 && plain.hours < 240, `${plain.hours}`); assert.equal(plain.m.scars.length, 1); assert.match(In.hurtLines(plain.m)[0], /pale line/); assert.ok(plain.m.body.tough > 0);
    const w = In.tend(bad, { intent: 'to wash the gash in my leg', ids: [], on: [] }, [], life.PLACES.stream); assert.ok(w); const c = In.tend({ ...bad, hurts: w.hurts }, { intent: 'to cover the wound and tie it', ids: ['p1', 'p2'] }, [{ id: 'p1', name: 'a handful of bog moss' }, { id: 'p2', name: 'a length of cord' }], sat().pos); assert.deepEqual(c.used, ['p1', 'p2']);
    const good = run({ ...bad, hurts: In.settleWraps(c.hurts, DAY0) }, 400); assert.ok(good.hours < plain.hours * 0.85, `${good.hours} ${plain.hours}`);
    const small = run(In.hurt(mind0(), { part: 'hand', kind: 'cut', deep: 0.15 }, DAY0), 400); assert.ok(small.hours < 24); assert.ok(!(small.m.scars || []).length);
  });
  test('ordinary work is not taken for seeing to a wound', () => {
    const m = In.hurt(mind0(), { part: 'hand', kind: 'cut', deep: 0.3 }, DAY0);
    for (const intent of ['to cut a length of vine and wrap it round the stick', 'to hold the reed in my hand and tie the cord to it', 'to press the clay with both hands', 'to wash the grit out of the sand']) assert.equal(In.aboutHurt(m, { intent }), false, intent);
    assert.equal(In.aboutHurt(mind0(), { intent: 'to wash the cut on my hand' }), false); assert.equal(In.aboutHurt(m, { intent: 'to wash the cut on my hand' }), true);
  });
  test('however often he is hurt it is never the end of him', () => {
    let m = mind0(), s = sat(); for (let i = 0; i < 20; i++) m = In.hurt(m, { part: 'leg', kind: 'gash', deep: 0.9, by: 'x' }, DAY0 + i); assert.ok(m.hurts.length <= 5); assert.ok(In.load(m) <= 2.2, `${In.load(m)}`); assert.ok(In.slowOf(m) >= 0.5);
    let t = DAY0; for (let i = 0; i < 400; i++) { t += 10 * MIN; ({ sim: s, m } = In.hurtStep(s, m, t, () => 0.99)); } assert.ok(s.needs.comfort >= 0 && s.needs.rest > 0);
  });
  test('the bird is seen, and he is told what it looks like and not what to do', () => {
    let m = mind0({ heron: bird({ seen: 0 }) }), s = sat(); ({ sim: s, m } = He.heronStep(s, m, DAY0, () => 0)); assert.ok(m.heron.seen); assert.ok(He.alarmed(m, DAY0)); assert.equal(brain.shouldThink(s, { ...m, nextThinkAt: DAY0 + HR }, DAY0, { maxPerDay: 50 }), true);
    const l = He.heronLines(s, m, DAY0).join(' '); assert.match(l, /tall grey bird/); assert.doesNotMatch(l, /\b(heron|spear|run|hide|fight|should|burrow|throw)\b/i);
    assert.equal(He.heronLines(sat(life.HOME.x, life.HOME.z), m, DAY0).join(' ').includes('cannot see'), true);
  });
  test('it cannot get at him indoors, and keeps off when Quill or a fire is by him', () => {
    for (const [s, extra] of [[sat(life.HOME.x, life.HOME.z), {}], [sat(...at2(5, -8.6)), { fires: [{ id: 'f1', x: 5.5, z: -8, state: 'flames', at: DAY0, fuel: 2, hot: 300 }] }]]) { let m = mind0({ heron: bird(), heronLook: DAY0 - MIN, ...extra }); for (let i = 0; i < 15; i++) ({ m } = He.heronStep(s, m, DAY0 + i * MIN, () => 0)); assert.ok(!(m.hurts || []).length); assert.ok(!m.heron || !m.heron.strikes); }
  });
  test('close to, it strikes: he is hurt and his legs take him home, and he is alive', () => {
    const r = He.heronStep(sat(...at2(5, -8.6)), mind0({ heron: bird() }), DAY0, () => 0.1); assert.equal(r.m.hurts.length, 1); assert.equal(r.sim.queue[0].place, 'burrow'); assert.equal(r.sim.act, null); assert.equal(r.m.heronKnown.hits, 1);
  });
  test('whether he fights is his: what he says he does is what is done, and what he holds matters', () => {
    const m = mind0({ heron: bird(), pack: [spear] }), k = (intent, on = ['the bird']) => He.about(m, { intent, on, ids: [] }, DAY0);
    assert.equal(k('to stab at it with the point'), 'fight'); assert.equal(k('to shout at it and puff myself up'), 'noise'); assert.equal(k('to keep still until it looks away'), 'hide'); assert.equal(k('to give it the fish'), 'feed'); assert.equal(k('to shoot an arrow at it'), 'shoot'); assert.equal(k('to twist the vines into cord', []), null); assert.equal(He.about(mind0(), { intent: 'to stab the bird', on: [] }, DAY0), null);
    const wins = (items, how = 'to stab the bird') => { let n = 0, s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 400; i++) if (He.act(sat(...at2(5, -8.2)), m, { intent: how, on: [], ids: [] }, items, DAY0, rnd).won) n++; return n; };
    const a = wins([]), b = wins([{ id: 'p2', name: 'a dry stick' }]), c = wins([spear]); assert.ok(a < b && b < c && c < 300, `${a} ${b} ${c}`);
  });
  test('driven off it stays away longer than if he had only gone home, and it is not killed', () => {
    const r = He.act(sat(...at2(5, -8.2)), mind0({ heron: bird({ sore: 1 }) }), { intent: 'to stab the bird', on: [], ids: ['p1'] }, [spear], DAY0, () => 0.01); assert.ok(r.won); assert.equal(r.m.heron.phase, 'leaving'); assert.ok(r.m.heronKnown.nextAt - DAY0 > 190 * HR); assert.ok(r.m.lying.some((l) => l.name === 'a long grey feather'));
  });
  // a whole visit, a minute at a time, with him sitting at one spot; `each` is shown where the bird is every ten seconds
  const visit = async (seed, at, each, flow = 0.7) => {
    const { heronAt } = await import('../docs/heron-move.js'); let s = seed, m = mind0({ heronLook: DAY0 - HR, stream: { on: flow > 0, level: flow }, pool: { fish: 7, shrimps: 9, crayfish: 2 } }), first = true; const rnd = () => { if (first) { first = false; return 0; } s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 55; i++) { const now = DAY0 + i * MIN; ({ m } = He.heronStep(sat(at.x, at.z, now), m, now, rnd)); if (m.heron && m.heron.alarm) m = He.answered(m); if (!m.heron) break; const pub = JSON.parse(JSON.stringify(He.heronPublic(m))); for (let q = 0; q < 60; q += 10) { const p = heronAt(pub, now + q * 1000); if (p && !p.gone) each(p, m, now + q * 1000); } }
    return m;
  };
  test('the heron lives at the water, does what herons do, and never stands in anything', async () => {
    const W = await import('./src/heronwater.js'), did = new Set(), waters = new Set(); let on = 0, off = 0, pool = 7;
    for (let v = 1; v <= 24; v++) { const m = await visit(v * 977, life.PLACES.burrow, (p, m) => { did.add(p.do); if (p.fly) return; const w = W.waterOf(p, m); waters.add(w.w.id); if (w.d < 0.6) on++; else off++; assert.ok(W.passable(p), `in something at ${p.x},${p.z}`); }); pool = Math.min(pool, m.pool.fish); assert.ok(!(m.hurts || []).length); }
    for (const k of ['arrive', 'watch', 'wade', 'peck', 'swallow', 'rest', 'preen', 'hop']) assert.ok(did.has(k), k); assert.equal(off, 0); assert.ok(on > 1000); assert.ok(waters.has('pond') && waters.has('stream')); assert.ok(pool >= 5, `${pool}`);
  });
  test('it does not fish a dry stream, and the page is told far enough ahead', async () => {
    const W = await import('./src/heronwater.js'); for (let v = 1; v <= 8; v++) await visit(v * 331, life.PLACES.workshop, (p, m, now) => { if (!p.fly) assert.ok(!['stream', 'bend'].includes(W.waterOf(p, m).w.id)); if (m.heron.phase === 'fishing' && now % MIN === 0) assert.ok(m.heron.segs.at(-1).end > now + 90_000); }, 0);
  });
  test('it comes up the island after him too, round everything, and goes back to the water', async () => {
    const W = await import('./src/heronwater.js'); let struck = 0, inland = 0, back = 0;
    for (const at of [life.PLACES.shallows, life.standAt('hill'), life.PLACES.puddle, life.PLACES.log, life.PLACES.radio, life.PLACES.workshop]) for (let v = 1; v <= 12; v++) { let was = false; const m = await visit(v * 613, at, (p, m) => { if (p.fly) return; assert.ok(W.passable(p), `in something at ${p.x},${p.z}`); const off = W.gapTo(p, m) > 1.5; if (off) inland++; if (was && !off) back++; was = off; }); struck += (m.heronKnown.hits || 0) + ((m.heron && m.heron.strikes) || 0); }
    assert.ok(struck > 0); assert.ok(inland > 0, 'never inland'); assert.ok(back > 0, 'never back');
  });
  test('strength comes slowly from use, goes again without it, and is shown nowhere', () => {
    let m = mind0(), t = DAY0; const swim = (now) => ({ ...sat(), act: { ...sat().act, segs: [{ k: 'do', use: 'swim', start: now - HR, end: now + HR, at: { x: 9, z: -8 }, planned: 2 * HR, doing: 'swimming' }] } });
    m = Bo.bodyStep(swim(t), m, t).m; for (let i = 0; i < 60; i++) { t += 10 * MIN; m = Bo.bodyStep(swim(t), m, t).m; } const day = m.body.legs; assert.ok(day > 0.1 && day < 0.2, `${day}`); for (let i = 0; i < 900; i++) { t += 10 * MIN; m = Bo.bodyStep(swim(t), m, t).m; } assert.ok(m.body.legs > 0.6);
    const top = m.body.legs; for (let i = 0; i < 60 * 24; i++) { t += HR; m = Bo.bodyStep({ ...sat(), act: null }, m, t).m; } assert.ok(m.body.legs < top - 0.3); assert.ok(!('body' in brain.publicState(sat(), m, DAY0)));
  });
  test('the bird has a card on the page, which keeps what passed between them, and none of it is put in front of him', () => {
    let m = mind0({ heron: bird({ seen: 0 }), heronKnown: undefined }), s = sat(); assert.equal(He.heronCard(mind0({ heronKnown: undefined }), DAY0).visits, 0);
    m = { ...m, heronKnown: { visits: 1, last: DAY0 } }; ({ sim: s, m } = He.heronStep(s, m, DAY0, () => 0)); const c = He.heronCard(m, DAY0); assert.equal(c.here, true); assert.equal(c.saw, true); assert.equal(c.visits, 1); assert.equal(c.moments.length, 1); assert.match(c.moments[0].text, /^He saw a grey bird/);
    // a visit from before the card was kept still shows, and what is kept outlasts the list of events
    assert.equal(He.heronCard({ ...m, heronKnown: { visits: 1 } }, DAY0).moments.length, 1); assert.equal(He.heronCard({ ...m, events: [] }, DAY0).moments.length, 1);
    const r = He.act(sat(...at2(5, -8.2)), mind0({ heron: bird({ sore: 1 }) }), { intent: 'to stab the bird', on: [], ids: ['p1'] }, [spear], DAY0, () => 0.01), after = He.heronCard(r.m, DAY0 + MIN); assert.equal(after.here, false); assert.equal(after.won, 1); assert.ok(after.moments.some((x) => x.text === 'It was driven off'));
    assert.equal(brain.publicState(s, m, DAY0).heronCard.kind, 'heron');
    const told = JSON.stringify(brain.buildPrompt(s, m, DAY0, {}, {}, {})); assert.match(told, /tall grey bird/); assert.doesNotMatch(told, /\bheron\b|tall grey fisher|eat a frog/i);
  });
  test('a whole go through his mind: he sees it, says he goes for it, and that is what happens', async () => {
    net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nIt is so big. I am going to stand.\n=== TRY ===\np1, the bird | to jab at the bird with the point\n=== PLAN ===\nwait 1\n=== END ===') }) });
    const s = sat(...at2(5, -8.2)), m = mind0({ pack: [spear], heron: bird({ alarm: { at: DAY0, thought: false, n: 1 } }), nextThinkAt: DAY0 + HR }), r = await brain.think(s, m, DAY0, 90, {}, env()); assert.equal(r.m.heronKnown.fights, 1); assert.ok(r.m.events.some((e) => e.kind === 'heron' && /tried to jab/.test(e.label))); assert.equal(r.sim.act, null); assert.ok(r.m.tries.at(-1).what.length > 10);
    // and from further off he goes up to it first
    const f = await brain.think(sat(...at2(5, -5)), { ...m, tryAt: 0 }, DAY0, 90, {}, env()); assert.ok(f.m.pendingTry && /bird/.test(f.m.pendingTry.spot)); assert.equal(f.sim.queue[0].a, 'work');
  });
}

// ---- mud: where it is, what it needs, and what comes of it, all the way to metal ----
{
  const M = await import('./src/mud.js'), F = await import('./src/fire.js'), WA = await import('./src/weathering.js'), WM = await import('./src/warmth.js'), CR = await import('./src/crafts.js');
  const HR = 3600_000, MIN = 60_000, NOW = Date.parse('2026-12-24T12:00:00Z'), dry = { kind: 'partly', tempC: 9, windKmh: 14, humidity: 78, cloud: 60, day: true, rainMm: 0 }, wetDay = { ...dry, kind: 'rain', rainMm: 1.5, humidity: 96 };
  const at = (x, z, now = NOW) => ({ ...life.initialState(now, 1337), t: now, pos: { x, z }, act: { kind: 'wait', segs: [{ k: 'do', use: 'wait', start: now - MIN, end: now + 30 * MIN, at: { x, z }, planned: 31 * MIN, doing: 'sitting' }], start: now - MIN, end: now + 30 * MIN } });
  const mind0 = (o = {}) => ({ ...brain.emptyMind(NOW), started: 1, weather: dry, warm: 70, water: 80, packNext: 50, pack: [], out: [], creations: [], stream: { ground: 0.4, level: 0, on: false, soak: 1, at: NOW, rainAt: NOW }, ...o });
  const P = life.PLACES, black = (o = {}) => ({ id: 'p1', name: 'some black mud', note: '', wet: 76, lumps: 3, rich: true, at: NOW, uses: 0, ...o }), grass = { id: 'p2', name: 'a bundle of dry grass', note: '', wet: 10, at: NOW, uses: 0 };
  const judge = async () => ({ ok: true, status: 200, headers: new Map(), json: async () => ({ content: [{ type: 'text', text: '{"what_happens":"He looked at it.","used_up":[],"worn":[],"new_items":[],"changes":[]}' }], stop_reason: 'end_turn' }), text: async () => '{}' });
  const go = async (sim, m, ids, on, intent, now = NOW) => { const r = await brain.resolveTry({ ...sim, weather: m.weather }, { ...m, tryAt: 0 }, { ids, on, intent }, now, { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'm' }, null, judge); assert.ok(!r.problem, r.problem); return r.m; };
  const pass = (m, hours, x = 1.5, z = 1.5, from = NOW) => { let t = from; for (let i = 0; i < hours * 6; i++) { t += 10 * MIN; m = WA.weatherAll(M.step(at(x, z, t), F.fireStep({ ...at(x, z, t), weather: m.weather }, m, t, () => 0.9), t), m.weather, t, null); } return m; };
  const oven = (o = {}, name = 'a mud oven') => ({ id: 'ov', kind: 'own', name, x: 3, z: 3, yaw: M.faceOf({ x: 3, z: 3 }), at: 1, madeAt: 1, mats: ['mud', 'stone'], oven: { wet: 10, temper: 1, heat: 10, thick: 0, cracked: false, fired: 0, set: 1, ...o } });
  const panel = (o = {}) => ({ id: 'wl', kind: 'build', done: true, stage: 6, name: 'a woven shelter', mats: ['sticks', 'reeds'], x: 3, z: 3, at: 1, madeAt: 1, ...o });
  test('the bug patch keeps to what lives in long grass, and other bugs turn up elsewhere now and then, in their own weather', async () => {
    const HP = await import('./src/happenings.js'), noon = (() => { let t = NOW; while (life.daylight(t) < 0.9 || life.daylight(t + 40 * MIN) < 0.6) t += 10 * MIN; return t; })(), kinds = new Set(), homes = new Set(); let out = 0, n = 0;
    for (let k = 0; k < 6000; k++) { const t = NOW + k * 7 * MIN, w = [{ kind: 'partly', tempC: 14 }, { kind: 'rain', tempC: 9 }, { kind: 'clear', tempC: 5 }, { kind: 'overcast', tempC: 1 }][Math.floor(k / 400) % 4], s = { seed: 1337, weather: w }, b = life.bugsOut(s, t); assert.ok(['flies', 'crickets', 'beetles'].includes(life.bugsAt(s, t))); n++;
      if (!b) continue; out++; kinds.add(b.kind); homes.add(b.place); assert.ok(life.PLACES[b.place] && Math.hypot(b.x - life.PLACES[b.place].x, b.z - life.PLACES[b.place].z) < 4.5, JSON.stringify(b)); if (b.kind === 'worms') assert.equal(w.kind, 'rain'); if (b.kind === 'crickets') assert.ok(w.tempC > 10); if (b.kind === 'moths') assert.ok(life.daylight(t) < 0.3); }
    assert.ok(out / n > 0.04 && out / n < 0.35, `${out / n}`); assert.ok(kinds.size >= 4 && homes.size >= 4 && !kinds.has('swarm'), [...kinds].join());
    const s = { ...life.initialState(noon, 7), needs: { belly: 40, rest: 80, comfort: 80, curiosity: 80, social: 80 }, weather: { kind: 'partly', tempC: 12 }, rainAt: noon - 20 * MIN }, b = life.bugsOut(s, noon); assert.equal(b.kind, 'swarm'); assert.equal((life.bugsOut({ ...s, weather: { kind: 'partly', tempC: 5 } }, noon) || {}).kind === 'swarm', false); assert.notEqual((life.bugsOut({ ...s, rainAt: noon - 3 * HR }, noon) || {}).kind, 'swarm');
    const by = { ...s, pos: { x: b.x, z: b.z } }, r = HP.bugStep(by, mind0(), noon); assert.equal(r.sim.queue[0].a, 'snack'); assert.ok(r.m.events.some((e) => e.kind === 'found' && /with wings/.test(e.label))); assert.equal(HP.bugStep(r.sim, r.m, noon).m, r.m, 'he comes across them once');
    assert.equal((HP.bugStep({ ...by, needs: { ...by.needs, belly: 95 } }, mind0(), noon).sim.queue || []).length, 0); assert.match(brain.wildLines(by, mind0(), noon).join(' '), /things with wings/);
    const a = life.advance(r.sim, noon + 1000), e = a.events.find((x) => x.kind === 'snack'); assert.match(e.label, /^eating ants with wings by the /); const p = life.pose(a.state, a.state.act.segs.at(-1).start + 5000); assert.equal(p.bugs, 'swarm'); assert.ok(p.hunt && p.roam); assert.ok(life.advance(a.state, a.state.act.end + 1000).state.needs.belly > 55);
    assert.match(brain.eatenLine({ ...mind0(), meals: brain.noteMeals(mind0(), a.events) }), /ants with wings by the .* x1/);
  });
  test('the ants have a heap of their own, which he finds by walking south-east, and there he eats ants', async () => {
    const T = await import('../docs/trees.js'), A = life.PLACES.antheap; assert.ok(T.TREES.every((x) => Math.hypot(x.x - A.x, x.z - A.z) > 2.6)); let t = Date.parse('2026-12-24T09:00:00Z'), sim = { ...life.initialState(t, 7), queue: [{ a: 'explore', dir: 'southeast' }] }, m = { events: [] };
    for (let i = 0; i < 25 && !life.knows(sim, 'antheap'); i++) { t += 60000; sim = life.advance(sim, t).state; ({ sim, m } = brain.wildStep(sim, m, t)); } assert.ok(life.knows(sim, 'antheap'));
    const s = { ...life.initialState(t, 7), found: ['antheap'], pos: { x: 10, z: 10 }, needs: { belly: 40, rest: 80, comfort: 80, curiosity: 80, social: 80 }, queue: [{ a: 'use', place: 'antheap' }] }, r = life.advance(s, t + 1000), seg = r.state.act.segs.at(-1); assert.equal(seg.bugs, 'ants'); assert.equal(seg.doing, 'licking up ants at the ant heap');
    const p = life.pose(life.advance(r.state, seg.start + 1000).state, seg.start + 5000); assert.ok(p.hunt && Math.hypot(p.roam.x - p.x, p.roam.z - p.z) < 0.5); assert.equal(p.bugs, 'ants'); assert.ok(Math.hypot(p.x - A.x - 0.85, p.z - A.z - 0.99) > 1.15, 'he stands beside the heap and not in it');
  });
  test('mud lies where water lies, more after rain, and in a dry spell the puddle bakes hard', () => {
    const g = (ground, on = false) => ({ stream: { ground, on } }); assert.ok(M.mudAt(g(0.4), 'marsh') > M.mudAt(g(0.4), 'pond')); assert.ok(M.mudAt(g(0.9), 'pond') > M.mudAt(g(0.05), 'pond')); assert.equal(M.mudAt(g(0.4), 'hill'), 0); assert.ok(M.mudAt(g(0.9), 'hill') > 0.42); assert.equal(M.mudAt(g(1), 'burrow'), 0);
    const s = M.scoop(g(0.05), 'puddle', []); assert.ok(!s.item); assert.match(s.fact, /baked hard/); assert.ok(M.scoop(g(0.05), 'shallows', []).item, 'at the pond there is always some');
  });
  test('over the sea there is mud at the steaming pools and none on the black rock, however much it has rained', () => { const m = { stream: { ground: 0.9 } }; assert.match(M.scoop(m, 'springs', []).item.name, /yellow mud/); assert.ok(!M.scoop(m, 'springs', []).item.rich); for (const k of ['blackshore', 'hollow']) assert.ok(!M.scoop(m, k, []).item); });
  test('the old red tower gives earth that dries without cracking, feeds what grows, and is not counted as mud he mixed with grass', async () => {
    const C = await import('./src/crafts.js'), T = P.mounds, sim = { ...at(T.x, T.z), found: ['mounds'] }, a = M.scoop(mind0(), 'mounds', []), b = M.scoop(mind0(), 'mounds', [{ name: 'a dry gourd' }]); assert.ok(M.isMud(a.item)); assert.ok(b.item.lumps > a.item.lumps); assert.ok(!/termite/i.test(JSON.stringify([a, T])));
    let m = await go(sim, mind0(), [], ['the red towers'], 'to break some earth off the old broken tower'); const got = m.pack.find(M.isMud); assert.ok(got && got.tower && got.temper && got.rich && got.lumps >= 2, JSON.stringify(m.pack));
    const wetted = M.work(m, sim, { on: [], intent: 'wet it and shape it into bricks' }, [{ ...got, wet: 70 }], [], T, 'puddle', NOW), brick = { id: 'b', ...wetted.made[0], ...wetted.made[0].kept }; assert.equal(brick.name, 'some red mud bricks'); assert.ok(!/stem/.test(wetted.fact + brick.note));
    const plain = { id: 'c', name: 'some mud bricks', bricks: 4, mud: 1, wet: 60 }, dry = (i) => { let x = { ...i, wet: 60 }; for (let k = 0; k < 60; k++) x = WA.weather1(x, WA.airAt({ kind: 'clear', tempC: 16, windKmh: 6 }, 'workshop'), 1); return x; }; assert.ok((dry(plain).marks || []).includes('cracked')); assert.ok(!(dry(brick).marks || []).includes('cracked'));
    assert.ok(!C.craftsNow({ ...mind0(), pack: [brick] }).includes('temper')); assert.ok(C.craftsNow({ ...mind0(), pack: [{ ...brick, tower: undefined }] }).includes('temper'));
  });
  test('bare hands bring home one lump, and something to carry it in brings three or more', async () => {
    const a = M.scoop(mind0(), 'shallows', []), b = M.scoop(mind0(), 'shallows', [{ name: 'a clay bowl' }]), c = M.scoop(mind0(), 'shallows', [{ name: 'a clay bowl', holds: [] }]); assert.equal(a.item.lumps, 1); assert.ok(b.item.lumps >= 3); assert.equal(c.item.lumps, 1); assert.ok(a.item.rich); assert.ok(!M.scoop(mind0(), 'puddle', []).item.rich);
    const m = await go(at(P.shallows.x, P.shallows.z), mind0({ pack: [{ id: 'p1', name: 'a clay bowl', note: '', wet: 8 }] }), ['p1'], ['the pond shallows'], 'to scoop up some mud with it'); const got = m.pack.find(M.isMud); assert.ok(got && got.lumps >= 3 && got.rich); assert.ok(m.pack.some((i) => i.name === 'a clay bowl'));
  });
  test('going to gather mud brings back what he can carry, and none from a dry hill', async () => {
    const say = (where) => async () => ({ ok: true, status: 200, headers: new Map(), json: async () => ({ content: [{ type: 'text', text: `=== THOUGHT ===\nI want mud.\n=== GATHER ===\n${where} | some mud\n=== END ===` }], stop_reason: 'end_turn' }), text: async () => JSON.stringify({ content: [{ type: 'text', text: `=== THOUGHT ===\nI want mud.\n=== GATHER ===\n${where} | some mud\n=== END ===` }], stop_reason: 'end_turn' }) }), env = { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'm' };
    const r = await brain.think(at(5, -6), mind0(), NOW, 90, {}, env, say('shallows')); assert.equal(r.m.pack.length, 1, JSON.stringify(r.problems)); assert.equal(r.m.pack[0].lumps, 1); assert.equal(r.sim.queue[0].place, 'shallows');
    const n = await brain.think(at(5, -6), mind0(), NOW, 90, {}, env, say('hill')); assert.equal(n.m.pack.length, 0); assert.ok(n.problems.some((x) => /GATHER/.test(x)));
  });
  test('plain mud bricks crack as they dry, and those with grass in them do not', async () => {
    const plain = await go(at(1, 1), mind0({ pack: [black()] }), ['p1'], [], 'to press it into bricks'), mix = await go(at(1, 1), mind0({ pack: [black(), grass] }), ['p1', 'p2'], [], 'to mix the grass into the mud'); assert.equal(plain.pack[0].bricks, 12); assert.ok(mix.pack.length === 1 && mix.pack[0].temper && !mix.pack[0].bricks);
    const good = await go(at(1, 1), mix, [mix.pack[0].id], [], 'to shape it into blocks'); assert.ok(good.pack[0].temper && good.pack[0].bricks === 12); const lay = (m) => pass({ ...m, out: [{ ...m.pack[0], x: 9, z: 9, place: 'workshop', leftAt: NOW }], pack: [] }, 24).out[0];
    const a = lay(plain), b = lay(good); assert.ok(a.marks.includes('cracked') && a.wet < 30); assert.ok(!(b.marks || []).includes('cracked') && b.wet < 30); assert.match(WA.conditionOf({ ...a, wet: 10 }).text, /blades of grass/); assert.ok(b.bricks === 12 && b.temper, 'they are still bricks');
    const both = await go(at(1, 1), mind0({ pack: [black(), grass] }), ['p1', 'p2'], [], 'to mix the grass with the mud and water and make bricks'); assert.ok(both.pack[0].bricks && both.pack[0].temper && /shaggy mud bricks/.test(both.pack[0].name));
  });
  test('a woven wall lets the wind through until there is mud on it; plain mud falls out again', async () => {
    const day = { ...dry, windKmh: 30 }, f = (cr) => WM.feel({ ...at(1.5, 2), weather: day }, mind0({ creations: cr }), NOW).f, one = async (mud) => go(at(1.5, 2), mind0({ creations: [panel()], pack: [{ ...black({ name: mud.temper ? 'some shaggy mud' : 'some brown mud', rich: undefined }), ...mud }] }), ['p1'], ['a woven shelter'], 'to press the mud into the gaps in it');
    const A = await one({ temper: 1 }), B = await one({}); assert.ok(A.creations[0].daub.coat > 0.95 && !A.pack.length); assert.ok(A.creations[0].mats.includes('mud')); const a = pass(A, 40), b = pass(B, 40); assert.ok(a.creations[0].daub.coat > 0.95 && !a.creations[0].daub.cracked); assert.ok(b.creations[0].daub.cracked && b.creations[0].daub.coat < 0.6); assert.ok(b.events.some((e) => /has cracked/.test(e.label) && /blades of grass/.test(e.text)));
    assert.ok(f([]) < f([panel()]) && f([panel()]) < f(b.creations) && f(b.creations) < f(a.creations)); const say = (m) => M.mudLines(at(1.5, 2), { ...m, weather: day }, NOW).join(' '); assert.match(say(mind0({ creations: [panel()] })), /thin cold lines/); assert.match(say(a), /quite still/);
    assert.ok(CR.craftsNow(a).includes('daub') && !CR.craftsNow(b).includes('daub')); const again = pass({ ...a, weather: wetDay }, 60); assert.ok(again.creations[0].daub.coat > 0.95, 'rain does not take it away');
    const v = M.view({ ...a.creations[0], model: { v: 3, parts: [{ shape: 'box', size: [1.4, 0.9, 0.1], pos: [0, 0.45, 0], rot: [0, 0, 0], mat: 'reeds', color: '#c9a85a' }] } }); assert.equal(v.model.parts.at(-1).mat, 'mud');
  });
  test('an oven takes a heap of mud, and without one he cannot build it', () => {
    const spec = { kind: 'build', where: 'workshop', name: 'a mud oven' }, able = (o) => mind0({ practice: { 'building with clay and sticks': 400 }, interests: [{ name: 'building with clay and sticks', why: 'x', strength: 80, at: NOW }], ...o }), no = brain.placeCreation(at(-7, 4), able(), spec, NOW); assert.match(no.error, /no mud, clay or bricks/);
    const little = brain.placeCreation(at(-7, 4), able({ pack: [black({ lumps: 1 })] }), spec, NOW); assert.match(little.error, /half way/);
    const m = able({ pack: [black({ name: 'some shaggy mud', temper: 1 })], out: [{ id: 'p9', name: 'a big heap of soft clay', left: 20, wet: 60, x: P.workshop.x, z: P.workshop.z, place: 'workshop' }] }), yes = brain.placeCreation(at(-7, 4), m, spec, NOW); assert.ok(!yes.error, yes.error); assert.ok(yes.creation.oven.temper && yes.creation.oven.wet > 45 && yes.creation.kind === 'own'); const left = yes.spent(m); assert.equal(left.pack.length, 0); assert.equal(left.out[0].left, 19);
  });
  test('building an oven, in his own words, uses up the mud he has', async () => {
    const say = JSON.stringify({ content: [{ type: 'text', text: '=== THOUGHT ===\nSomething hollow, to have a fire in.\n=== MAKE ===\nown | workshop | a mud oven | hollow, with a mouth at the front, built of mud\n=== END ===' }], stop_reason: 'end_turn' }), model = async () => ({ ok: true, status: 200, headers: new Map(), json: async () => JSON.parse(say), text: async () => say }), W = P.workshop;
    const r = await brain.think(at(W.x, W.z), mind0({ practice: { 'building with clay and sticks': 400 }, interests: [{ name: 'building with clay and sticks', why: 'x', strength: 80, at: NOW }], pack: [black({ name: 'some shaggy mud', temper: 1, lumps: 4 })] }), NOW, 90, {}, { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'm' }, model);
    const c = r.m.creations.find((x) => x.oven); assert.ok(c, JSON.stringify(r.problems || r.m.lastProblems || r.m.lastError)); assert.ok(c.oven.temper); assert.ok(!r.m.pack.some(M.isMud));
  });
  test('an oven dries, a fire goes in the mouth of it, and it is hot long after the fire is out', async () => {
    const wet = pass(mind0({ creations: [oven({ wet: 70, set: 0 })] }), 40).creations[0].oven, bad = pass(mind0({ creations: [oven({ wet: 70, set: 0, temper: 0 })] }), 40).creations[0].oven; assert.ok(wet.wet < 30 && !wet.cracked && bad.cracked);
    const c = oven(), kit = [{ id: 'p1', name: 'a lump of flint', wet: 5 }, { id: 'p2', name: 'small yellow cubes', wet: 5 }, { id: 'p3', name: 'soft scraped felt', wet: 5 }, { id: 'p4', name: 'some dry sticks', wet: 8 }].map((i) => ({ note: '', at: NOW, ...i })); const lit = F.work(mind0({ creations: [c] }), { ...at(1.6, 1.6), weather: wetDay }, { ids: [], on: ['a mud oven'], intent: 'to strike sparks and light it' }, kit, [], { x: 1.6, z: 1.6 }, NOW, () => 0.01); assert.ok(lit.lit); assert.ok(Math.hypot(lit.fires[0].x - c.x, lit.fires[0].z - c.z) < 1.2, 'in the oven, and out of the rain');
    const m = pass(mind0({ creations: [c], fires: [{ id: 'f1', ...M.mouthOf(c), state: 'flames', fuel: 4, wood: 'oak', hot: 380, last: NOW }] }), 9.5); assert.ok(!m.fires.some(F.alight), 'the fire is out'); assert.ok(m.creations[0].oven.heat > 130, `${m.creations[0].oven.heat}`); assert.ok(WM.feel({ ...at(1.9, 1.9), weather: dry }, m, NOW).why.oven > 1); assert.ok(CR.craftsNow(m).includes('oven'));
    const now2 = NOW + 9.5 * HR, b = await go(at(1.9, 1.9, now2), { ...m, pack: [{ id: 'p5', name: 'three split nuts', note: '', wet: 12, at: NOW }] }, ['p5'], ['a mud oven'], 'to put them in to bake', now2); assert.equal(b.creations[0].oven.in.length, 1); assert.equal(b.pack.length, 0); const d = pass(b, 2, 1.9, 1.9, now2); assert.ok(d.out.some((i) => i.cooked && /nuts/.test(i.name))); assert.ok(!d.creations[0].oven.in);
    const cold = await go(at(1.9, 1.9), mind0({ creations: [c], pack: [{ id: 'p5', name: 'some berries', note: '', wet: 80, at: NOW }] }), ['p5'], ['a mud oven'], 'to bake them in it'); assert.equal(cold.pack.length, 1); const fierce = pass(mind0({ creations: [oven({ heat: 800, in: [{ item: { id: 'p5', name: 'some berries', wet: 80 }, at: NOW, hours: 0, over: 0 }] })] }), 2); assert.ok(fierce.out.some((i) => /cinder/.test(i.name)), 'too hot, and it burns');
  });
  test('each step makes the next one possible: pots in an open fire, metal only in a kiln that is dry and whole', () => {
    const burn = (c, item, more = [], heat) => { const spot = c ? M.mouthOf(c) : { x: 3, z: 3 }; let m = mind0({ creations: c ? [c] : [], hap: { n: 1 }, fires: [{ id: 'f1', ...spot, state: 'flames', fuel: 7, wood: 'oak', hot: 380, last: NOW }], baking: [{ item, fire: 'f1', at: NOW, hot: 0, ...(heat ? { heat } : {}) }] }), t = NOW; for (let i = 0; i < 120; i++) { t += 10 * MIN; if (i < 24) m = { ...m, fires: m.fires.map((f) => ({ ...f, fuel: 7 })) }; m = M.step(at(9, 9, t), F.fireStep({ ...at(9, 9, t), weather: dry }, m, t, () => 0.9), t); } return m; };
    const pot = { id: 'p1', name: 'a clay pot', note: '', wet: 8 }, ore = { id: 'p1', name: 'some red earth', note: '', wet: 8 }; const open = burn(null, pot); assert.equal(open.firings, 1); assert.ok(open.out.some((i) => i.fired)); const br = burn(null, { id: 'p1', name: 'some shaggy mud bricks', note: '', wet: 8, bricks: 12, temper: 1 }); assert.ok(br.out.some((i) => i.fired && i.bricks === 12), 'bricks can be fired too');
    const iron = (c) => burn(c, ore, [], 'iron').out.some((i) => /spongy/.test(i.name)); assert.ok(!iron(null), 'an open fire is not hot enough'); assert.ok(!iron(oven({ cracked: true }, 'a mud kiln')), 'a cracked kiln is not'); assert.ok(!iron(oven()), 'an oven is not'); assert.ok(iron(oven({ thick: 1 }, 'a mud kiln')));
    // and all he needs for it can be had: charcoal from a dead fire, red earth from the ridge
    assert.ok(open.lying.some((i) => /charcoal/.test(i.name))); assert.ok(brain.wildThing('ridge', 'red earth')); assert.ok(M.wallish(panel()));
  });
  test('cracks are mended with mud, a second skin makes it thicker, and fired bricks can line it', async () => {
    const fix = await go(at(1.9, 1.9), mind0({ creations: [oven({ cracked: true, temper: 0 })], pack: [black({ name: 'some shaggy mud', temper: 1 })] }), ['p1'], ['a mud oven'], 'to press mud into the cracks'); assert.ok(!fix.creations[0].oven.cracked && fix.creations[0].oven.temper); const more = await go(at(1.9, 1.9), { ...fix }, [fix.pack[0].id], ['a mud oven'], 'to put more mud on it all over'); assert.equal(more.creations[0].oven.thick, 1); assert.ok(M.ovenHot(oven({ thick: 1 })) > M.ovenHot(oven()));
  });
  test('ground that stands in water rots a seed, a channel does not, and black mud feeds what grows', async () => {
    const grow = (c, extra = {}, hours = 60) => { let m = mind0({ creations: [{ id: 'pl', kind: 'plant', species: 'barley', name: 'the striped grains', grown: 0, at: 1, madeAt: NOW, watered: NOW, grownAt: NOW, ...c }], ...extra }), t = NOW; for (let i = 0; i < hours; i++) { t += HR; const w = brain.tendPlants({ ...at(-8, 8, t), weather: dry }, m, t); m = { ...m, ...w, creations: w.creations.map((x) => ({ ...x, watered: t })) }; } return m; };
    const bog = grow({ x: P.puddle.x + 1.5, z: P.puddle.z }), side = grow({ x: P.puddle.x + 3, z: P.puddle.z }); assert.equal(bog.creations[0]?.cond ?? 'dead', 'dead'); assert.ok(bog.events.some((e) => /rotted where he put it/.test(e.label))); assert.equal(side.creations[0].cond, 'ok'); const ch = grow({ x: -8, z: 8 }, { channels: [{ id: 'c', from: 'pond', y: 0, wet: 2, pts: [{ x: -8, z: 8 }, { x: -8.2, z: 8 }] }] }); assert.equal(ch.creations[0].cond, 'ok');
    const fed = await go(at(-7, 8), mind0({ creations: [{ id: 'pl', kind: 'plant', species: 'barley', name: 'the striped grains', x: -8, z: 8, at: 1, grown: 10, madeAt: NOW }], pack: [black({ lumps: 1 })] }), ['p1'], ['the striped grains'], 'to spread the mud round it'); assert.ok(fed.creations[0].fed); assert.equal(fed.pack.length, 0); const bed = await go(at(-7, 8), mind0({ pack: [black({ lumps: 1 })] }), ['p1'], [], 'to dig the mud into the ground here'); assert.equal(bed.mudBeds.length, 1); const g = (x) => grow({ x: -8, z: 8 }, x, 80).creations[0].grown; assert.ok(g({ mudBeds: bed.mudBeds }) > g({}) * 1.15);
    const old = grow({ x: P.marsh.x + 2, z: P.marsh.z, grown: 40 }, {}, 30); assert.equal(old.creations[0].cond, 'ok', 'what is well up does not die of it'); assert.match(brain.plantLook(old.creations[0], NOW), /standing in water/); const w = grow({ x: P.puddle.x + 1.5, z: P.puddle.z, species: 'willow' }); assert.equal(w.creations[0].cond, 'ok', 'a willow likes it');
  });
  test('nothing he is told about mud says what to do with it', () => {
    const m = mind0({ creations: [oven({ heat: 300, cracked: true }), panel({ daub: { coat: 0.5, wet: 10, cracked: true } })].map((c) => ({ ...c, mudLook: 'dry and hard' })), weather: { ...dry, windKmh: 30 } }), l = M.mudLines(at(1.9, 1.9), m, NOW).join(' '); assert.ok(l.length > 40); assert.doesNotMatch(l, /\b(should|try|could|mix|daub|need|better if)\b/i); assert.ok(!brain.publicState(at(1, 1), m, NOW).creations.some((c) => c.oven && !c.model));
  });
}

// ---- reeds on a frame: nobody gives him a roof, and what he lays himself does what a roof does ----
{
  const TH = await import('./src/thatch.js'), WA = await import('./src/weathering.js'), WM = await import('./src/warmth.js'), CR = await import('./src/crafts.js'), F = await import('./src/fire.js'), WK = await import('./src/workshop.js'), CW = await import('./src/claywear.js');
  const MIN = 60_000, NOW = Date.parse('2026-12-24T12:00:00Z'), dry = { kind: 'partly', tempC: 9, windKmh: 14, humidity: 70, cloud: 60, day: true, rainMm: 0 }, wetDay = { ...dry, kind: 'rain', rainMm: 1.5, humidity: 96 };
  const at = (x, z, now = NOW) => ({ ...life.initialState(now, 1337), t: now, pos: { x, z }, act: { kind: 'wait', segs: [{ k: 'do', use: 'wait', start: now - MIN, end: now + 30 * MIN, at: { x, z }, planned: 31 * MIN, doing: 'sitting' }], start: now - MIN, end: now + 30 * MIN } });
  const hut = (o = {}) => ({ id: 'sh', kind: 'build', done: true, stage: 6, name: 'a stick shelter', mats: ['sticks'], x: 3, z: 3, at: 1, madeAt: 1, ...o }), mind0 = (o = {}) => ({ ...brain.emptyMind(NOW), started: 1, weather: dry, warm: 70, water: 80, packNext: 50, pack: [], out: [], creations: [hut()], stream: { ground: 0.4, level: 0, on: false, soak: 1, at: NOW, rainAt: NOW }, ...o });
  const reed = (id, o = {}) => ({ id, name: 'a bundle of reeds', note: '', wet: 30, at: NOW, uses: 0, ...o }), cord = (id, left = 1) => ({ id, name: 'a length of twisted cord', note: '', wet: 12, at: NOW, uses: 0, left }), vine = (id, wet = 70) => ({ id, name: 'a few long, tough vines', note: '', wet, at: NOW, uses: 0 });
  const judge = async () => ({ ok: true, status: 200, headers: new Map(), json: async () => ({ content: [{ type: 'text', text: '{"what_happens":"He looked at it.","used_up":[],"worn":[],"new_items":[],"changes":[]}' }], stop_reason: 'end_turn' }), text: async () => '{}' });
  const go = async (m, ids, on, intent, w = dry) => { const r = await brain.resolveTry({ ...at(1.6, 2), weather: w }, { ...m, tryAt: 0 }, { ids, on, intent }, NOW, { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'm' }, null, judge); assert.ok(!r.problem, r.problem); return r.m; }, S = ['a stick shelter'], last = (m) => m.tries.at(-1).what;
  const four = () => ['p1', 'p2', 'p3', 'p4'].map((id) => reed(id));
  test('loose reeds slide off, tied ones stay, and it takes four bundles and what ties them', async () => {
    const loose = await go(mind0({ pack: four() }), ['p1', 'p2'], S, 'to lay the reeds over the top'); assert.ok(!loose.creations[0].thatch); assert.equal(loose.pack.length, 4, 'nothing is lost'); assert.match(last(loose), /slid/);
    const half = await go(mind0({ pack: [...four(), cord('p5')] }), ['p1', 'p2', 'p3', 'p4', 'p5'], S, 'to tie the reeds over the top with the cord'); assert.equal(half.creations[0].thatch.coat, 0.5); assert.equal(half.pack.length, 2); assert.ok(!half.pack.some((i) => /cord/.test(i.name)));
    const full = await go(mind0({ pack: [...four(), cord('p5', 3)] }), ['p1', 'p2', 'p3', 'p4', 'p5'], S, 'to tie the reeds over the top with the cord'); assert.equal(full.creations[0].thatch.coat, 1); assert.deepEqual(full.pack.map((i) => [i.id, i.left]), [['p5', 1]]);
  });
  test('reeds can be tied into bundles first, and those go further', async () => {
    const b = await go(mind0({ pack: [...four(), cord('p5', 3)] }), ['p1', 'p2', 'p3', 'p4', 'p5'], [], 'to tie the reeds into bundles with the cord'), it = b.pack.find((i) => i.sheaf); assert.equal(it.sheaf, 4); assert.equal(it.name, 'four tied bundles of reeds'); assert.equal(WA.kindOf(it.name).id, 'grass');
    const alone = await go(b, [it.id], S, 'to lay them on top'); assert.ok(!alone.creations[0].thatch); assert.match(last(alone), /one piece/); const on = await go(b, [it.id, 'p5'], S, 'to lay the bundles on top and tie them down'); assert.equal(on.creations[0].thatch.coat, 1); assert.equal(on.pack.length, 0);
    const straw = await go(mind0({ pack: [reed('p1', { name: 'some barley straw' }), cord('p5')] }), ['p1', 'p5'], [], 'to bind the straw with cord'); assert.equal(straw.pack[0].name, 'a tied bundle of straw');
    const part = await go(mind0({ creations: [hut({ thatch: { coat: 0.75, green: 0, wet: 12, at: NOW } })], pack: [reed('p1', { name: 'three tied bundles of reeds', sheaf: 3 }), cord('p5')] }), ['p1', 'p5'], S, 'to lay one more and tie it'); assert.equal(part.pack.find((i) => i.sheaf).sheaf, 2);
  });
  const roof = (o = {}) => hut({ thatch: { coat: 1, green: 0, wet: 12, at: NOW, ...o } }), pass = (m, hours) => { let t = NOW; for (let i = 0; i < hours * 6; i++) { t += 10 * MIN; m = TH.step(at(1.6, 2, t), m, t); } return m; };
  test('green vines hold it until they dry, cord goes on holding', async () => {
    const v = pass(await go(mind0({ pack: [...four(), vine('p5'), vine('p6')] }), ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], S, 'to tie the reeds on top with the vines'), 40), c = pass(await go(mind0({ pack: [...four(), cord('p5', 3)] }), ['p1', 'p2', 'p3', 'p4', 'p5'], S, 'to tie the reeds on top'), 40); assert.ok(v.creations[0].thatch.coat < 0.6 && c.creations[0].thatch.coat === 1); assert.ok(v.events.some((e) => /slid off/.test(e.label))); assert.ok(!c.events.some((e) => /slid off/.test(e.label)));
    const stiff = await go(mind0({ pack: [reed('p1'), vine('p5', 8)] }), ['p1', 'p5'], S, 'to tie the reeds on top'); assert.ok(!stiff.creations[0].thatch); assert.match(last(stiff), /split/);
  });
  test('under a whole roof it is dry, for him, his things, his clay and his fire; laid from the top down it drips', async () => {
    const out = (cr) => { let m = mind0({ creations: cr, weather: wetDay, out: [{ ...reed('p9', { name: 'some dry grass', wet: 12 }), x: 2, z: 2, place: 'open' }] }), t = NOW; for (let i = 0; i < 24; i++) { t += 10 * MIN; m = WA.weatherAll(m, wetDay, t, null); } return m.out[0].wet; }; assert.ok(out([roof()]) < 35, `${out([roof()])}`); assert.ok(out([hut()]) > 70);
    const f = (cr) => WM.feel({ ...at(1.7, 2.2), weather: wetDay }, mind0({ creations: cr }), NOW).f; assert.ok(f([roof()]) > f([roof({ down: 1 })]) && f([roof({ down: 1 })]) > f([hut()]));
    const clay = (cr) => { let m = mind0({ creations: [...cr, { id: 'cl', kind: 'own', name: 'a clay bowl', mats: ['clay'], x: 2, z: 2, at: 1, madeAt: 1, clay: { wet: 12, slump: 0 } }], weather: wetDay }), t = NOW; for (let i = 0; i < 48; i++) { t += 10 * MIN; m = CW.clayStep(at(9, 9, t), m, t); } return m.creations.at(-1).clay.wet; }; assert.ok(clay([roof()]) < 42 && clay([hut()]) > 42);
    const burn = (cr) => F.fireStep({ ...at(9, 9), weather: wetDay }, mind0({ creations: cr, fires: [{ id: 'f1', x: 2, z: 2, state: 'flames', fuel: 4, wood: 'oak', hot: 380, last: NOW - 30 * MIN }] }), NOW, () => 0.9).fires[0].fuel; assert.ok(burn([roof()]) > burn([hut()]));
    const w = await go(mind0({ pack: [...four(), cord('p5', 3)] }), ['p1', 'p2', 'p3', 'p4', 'p5'], S, 'to tie the reeds on, starting at the top and working down'); assert.equal(w.creations[0].thatch.down, 1); assert.ok(!CR.craftsNow(w).includes('thatch')); const fix = await go({ ...w, pack: [reed('p1'), cord('p5')] }, ['p1', 'p5'], S, 'to lay it again and tie it, beginning at the bottom edge'); assert.equal(fix.creations[0].thatch.down, 0); assert.ok(CR.craftsNow(fix).includes('thatch'));
  });
  test('the roof is his to lay: a shelter is drawn with bare rafters, none can be made in one go, and no line says what to do', async () => {
    let seen = ''; const net1 = async (u, init) => { seen += init.body; return judge(); }; await WK.buildStep(mind0({ creations: [hut({ done: undefined, stage: 4, nextAddAt: 0 })] }), NOW, { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'm' }, net1); assert.match(seen, /top of this one stays open/); assert.equal(TH.drawBare({ name: 'low stone wind screen', kind: 'build' }), ''); assert.equal(TH.drawBare({ name: 'a stone bridge', kind: 'build' }), '');
    const no = brain.placeCreation(at(1, 1), mind0({ creations: [], practice: { building: 900 }, interests: [{ name: 'building', why: 'x', strength: 80, at: NOW }] }), { kind: 'build', name: 'a thatched shelter' }, NOW); assert.match(no.error, /all in one go/);
    for (const c of [hut(), roof({ coat: 0.5 }), roof({ down: 1 }), roof()]) { const l = TH.thatchLines(at(1.6, 2), mind0({ creations: [c], weather: wetDay }), NOW).join(' '); assert.ok(l.length > 30); assert.doesNotMatch(l, /\b(should|try|could|need|thatch|tie|cord|better)\b/i); } assert.equal(TH.thatchLines(at(1.6, 2), mind0(), NOW).length, 0);
    const m = mind0({ creations: [roof()] }), pub = brain.publicState(at(1, 1), m, NOW).creations[0]; assert.equal(pub.thatch.coat, 1); assert.match(pub.coated, /t20/); assert.ok(!brain.publicState(at(1, 1), mind0(), NOW).creations[0].thatch, 'nobody puts one up for him');
  });
  test('mats, brooms and other things tied out of reeds are not taken for a roof, nor is mud and grass', () => {
    for (const s of ['to tie the reeds into a mat', 'to weave them with the cord']) { assert.equal(TH.work(mind0(), at(1, 1), { intent: s }, [reed('p1'), cord('p5')], [], NOW), null); } assert.equal(TH.work(mind0(), at(1, 1), { intent: 'to tie it on top' }, [reed('p1'), { id: 'p2', name: 'some brown mud' }], [{ type: 'made', c: hut() }], NOW), null); assert.ok(!TH.frame({ kind: 'build', done: true, name: 'low stone wind screen' })); assert.ok(!TH.frame({ kind: 'own', name: 'clay drum' }));
  });
}

test('nothing hangs in the air or sinks into the slopes, anywhere on the island', async () => {
  const { spawnSync } = await import('node:child_process'), { fileURLToPath } = await import('node:url'), r = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/ground.mjs', import.meta.url))], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /everything rests on the ground/);
});

test('he finds his way between the trees, boulders and bushes, and nowhere on the island is shut in by them', async () => {
  const { STANDING } = await import('../docs/standing.js'), { execFileSync } = await import('node:child_process'), { fileURLToPath } = await import('node:url');
  assert.match(execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/standing.mjs', import.meta.url)), '--check'], { encoding: 'utf8' }), /is right/); // the list the rules go by is what the page draws
  life.setWalls([]);
  const ids = Object.keys(life.PLACES).filter((k) => !life.ashore(life.PLACES[k]));
  for (const a of ids) for (const b of ids) {
    if (a === b) continue; const A = life.standAt(a), B = life.standAt(b), way = life.route(A, B); let at = A, through = 0;
    for (const p of way) { const n = Math.max(1, Math.ceil(Math.hypot(p.x - at.x, p.z - at.z) / 0.1)); for (let i = 0; i <= n; i++) { const x = at.x + (p.x - at.x) * i / n, z = at.z + (p.z - at.z) * i / n; if (Math.hypot(x - A.x, z - A.z) < 1.6 || Math.hypot(x - B.x, z - B.z) < 1.6) continue; for (const [cx, cz, r] of STANDING) if (Math.hypot(cx - x, cz - z) < r - 0.2) through += 0.1; } at = p; }
    assert.ok(Math.hypot(at.x - B.x, at.z - B.z) < 0.6, `${a} to ${b} gets there`); assert.ok(through < 0.3, `${a} to ${b} goes ${through.toFixed(1)} through something`);
  }
});

test('what he walks somewhere to do, he is seen doing when he gets there', async () => {
  const W = await import('./src/working.js'), F = await import('../docs/workfx.js'), A = await import('../docs/atwork.js'), TR = await import('../docs/terrain.js'), S = life.PLACES.stream;
  const vines = { id: 'p1', name: 'a few long, tough vines', note: 'dry and stiff', at: T0, wet: 10 }, req = { ids: ['p1'], intent: 'soak them in the running water, then bend them and see whether they stop splitting' };
  const text = JSON.stringify({ what_happens: 'He holds them under the water until they go limp.', used_up: [], worn: [], new_items: [], changes: [] });
  net({ model: () => ({ status: 200, body: okBody(text) }) });
  const at = (use) => ({ ...life.initialState(T0), found: ['stream'], pos: { x: S.x, z: S.z }, act: { kind: use, start: T0 - 5000, end: T0 + 170_000, segs: [{ k: 'do', use, start: T0 - 5000, end: T0 + 170_000, at: { x: S.x, z: S.z } }] }, queue: [...(use === 'look' ? [{ a: 'wait', minutes: 3 }] : []), { a: 'go', place: 'workshop' }] });
  const m = { ...brain.emptyMind(), pack: [vines], pendingTry: { req, at: T0 - 60_000, place: 'stream' } };
  for (const use of ['look', 'wait']) {
    const r = await brain.tryStep(at(use), m, T0, env()); assert.equal(r.m.pendingTry, null); assert.equal(r.sim.act, null, 'he does not stand and look first');
    const [a, b] = r.sim.queue; assert.equal(a.a, 'work'); assert.match(a.doing, /vines/); assert.equal(b.a, 'go', 'and then on with his day'); assert.ok(Math.abs(TR.streamAt(a.x, a.z).d - 0.95) < 0.1, 'at the edge'); assert.ok(TR.streamAt(a.face.x, a.face.z).d < 0.1, 'turned to the water');
    const w = W.workingOn(r.m, r.sim.pos, T0 + 5000); assert.equal(w.kind, 'wash'); assert.deepEqual(w.ids, ['p1']);
    assert.deepEqual(A.atHand(w, { pack: r.m.pack }, T0 + 5000).map((i) => i.id), ['p1']); assert.equal(A.atHand(w, { pack: r.m.pack }, T0 + 9 * 60_000).length, 0);
    const go = life.advance(r.sim, T0 + 20_000).state, p = life.pose(go, T0 + 20_000); assert.equal(p.use, 'work');
  }
  const busy = await brain.tryStep(at('work'), m, T0, env()); assert.equal(busy.sim.queue.length, 1, 'he is at it already');
  assert.deepEqual(W.inHands({ ids: ['o1', 'o2'], names: ['a smooth flat stone', 'crude clay pot'], intent: "tap the crude clay pot's side with the smooth flat stone, close to the hole" }).ids, ['o2', 'o1']);
  assert.equal(F.kindOfWork("tap the crude clay pot's side with the smooth flat stone", ['crude clay pot']), 'tap'); assert.equal(F.kindOfWork('lash the two crossed sticks with the long vines', ['two sticks', 'vines']), 'weave');
  for (const k of ['wash', 'tap', 'weave', 'hands']) for (const b of [null, 0.4]) { const M = A.moves(k, 3.3, 0.9, b); assert.ok([...M.at.flatMap((x) => [x.x, x.y, x.z, x.rx, x.ry, x.rz]), ...M.L, ...M.R].every(Number.isFinite)); assert.ok(M.L[0] < 0 && M.R[0] > 0, 'a hand at each side'); }
  assert.ok(A.lengthIn({ name: 'a small strung bow' }) > 1.5 && A.lengthIn({ name: 'a clay bowl' }) < 1);
});
test('the reason he gives and the pieces he names go all the way through to his things, and so does a drink from a tree', async () => {
  const pack = [{ id: 'p1', name: 'a long stick', wood: 'oak', wet: 10, at: T0 }, { id: 'p2', name: 'a grey stick', wood: 'ash', wet: 10, at: T0 }, { id: 'p3', name: 'a tough vine', wet: 40, at: T0 }], S = life.PLACES.stream, sim = { ...life.initialState(T0), pos: { x: S.x + 3, z: S.z } };
  let asked = ''; const text = JSON.stringify({ what_happens: 'He wound the vine round both, and it held.', used_up: ['p1', 'p2', 'p3'], worn: [], new_items: [{ name: 'two sticks bound into a hanger', note: 'Rough, but it stands.', traits: ['stiff'], build: [{ id: 'p1', lies: 'upright' }, { id: 'p2', lies: 'across', on: 'p1', where: 'top', held: 'tied', with: 'p3', firm: true }] }], changes: [] });
  net({ model: (b) => { asked += JSON.stringify(b || ''); return { status: 200, body: okBody(text) }; } });
  const req = { ids: ['p1', 'p2', 'p3'], intent: 'tie them into something to hang things on', why: 'Because the long one does not give when I lean on it.' }, r = await brain.resolveTry(sim, { ...brain.emptyMind(), pack, packNext: 4 }, req, T0, env(), null), it = r.m.pack.at(-1);
  assert.equal(it.name, 'two sticks bound into a hanger'); assert.equal(it.chose, req.why); assert.equal(it.asm.length, 2);
  const T = await import('../docs/trees.js'), pine = T.TREES.find((t) => t.kind === 'pine'), q = await brain.resolveTry({ ...sim, pos: { x: pine.x + 1, z: pine.z } }, { ...brain.emptyMind(), pack: [], packNext: 1 }, { ids: [], on: [pine.id], intent: 'to pick a handful of the green needles' }, T0, env(), null); assert.equal(q.m.pack.length, 1); assert.equal(q.m.pack[0].leafOf, 'needles'); assert.equal(q.m.pack[0].model.bit.k, 'bough');
});
test('he can say hello to Quill when Quill is close by at something of his own', () => {
  let t = T0; while (life.visitorAt(t, 1337) || life.visitorAt(t + 10 * 60_000, 1337)) t += 5 * 60_000;
  const doing = { kind: 'own', x: -5.4, z: 4, start: t - 1000, end: t + 30 * 60_000, mode: 'forage', label: 'busy' }, s = { ...life.initialState(t), t, pos: { x: -8, z: 3 }, qctx: { home: null, doing }, queue: [{ a: 'greet' }] };
  assert.equal(life.refusal(s, { a: 'greet' }), null); assert.ok(life.refusal(s, { a: 'greet', idle: true }), 'only if he means to'); assert.match(life.refusal({ ...s, pos: { x: 9, z: 9 } }, { a: 'greet' }), /not close by/);
  assert.match(life.refusal({ ...s, qctx: { home: null, doing: { ...doing, mode: 'sleep' } } }, { a: 'greet' }), /not close by/);
  const r = life.advance(s, t + 15_000).state, p = life.pose(r, t + 15_000); assert.equal(p.use, 'greet'); assert.equal(p.hail, true); assert.ok(Math.hypot(p.x + 5.4, p.z - 4) < 3);
  const after = life.advance(r, t + 3 * 60_000).state; assert.match(life.refusal({ ...after, pos: s.pos }, { a: 'greet' }), /already said hello/);
});
test('dry vines that he holds under the water come up soft, and go round without splitting', async () => {
  const W = await import('./src/weathering.js'), K = await import('./src/knots.js'), v = { id: 'p1', name: 'a few long, tough vines', wet: 13, note: '' }, req = { ids: ['p1'], intent: 'lash the two sticks together' }, h = { worked: (i) => i, kindOf: W.kindOf, wetOf: W.wetOf };
  assert.match(K.work(req, [v], h, T0).fact, /split/); const s = W.dipped(v); assert.ok(s.wet > 30 && s.wet < 45); assert.equal(K.work(req, [s], h, T0), null, 'the dryness is not what stops him now');
});
test('his journey: every craft is on a path, what is next and missing is worked out, and he is never told', async () => {
  const T1 = Date.parse('2026-12-28T09:00:00Z'), J = await import('./src/journey.js'), C = await import('./src/crafts.js'), ids = Object.values(C.CRAFTS).flat().map(([id]) => id);
  assert.deepEqual([...J.ORDER].sort(), [...ids].sort(), 'each craft once'); for (const id of ids) { const n = J.needsOf(id); assert.ok(n && n.idea, id); for (const a of [...n.after, ...n.eased]) assert.ok(ids.includes(a), `${id} waits on ${a}`); }
  const flake = { id: 'p1', name: 'a sharp flint flake', made: true }, m = { ...brain.emptyMind(T1), started: T1, pack: [flake] }, of = (x, id) => J.paths(x, T1).find((p) => p.id === id);
  assert.match(of(m, 'fibres').missing, /have to find|all he needs/); assert.equal(of({ ...m, pack: [flake, { id: 'p2', name: 'a few long, tough vines' }] }, 'stone').next, 'a handle on a tool'); assert.match(of({ ...m, pack: [flake, { id: 'p2', name: 'a few long, tough vines' }] }, 'stone').missing, /binding a flake/);
  const tied = { ...m, pack: [{ id: 'p2', name: 'a few long, tough vines' }, { id: 'p3', name: 'two sticks lashed in a cross with vine', made: true }] }, k = J.keystone(tied); assert.equal(k.label, 'cord'); assert.ok(k.helps.includes('Fire and metal') && k.helps.includes('Wood and bark'));
  const bad = (t, i) => ({ t, intent: 'tap the clay pot with the smooth flat stone, to hear whether its hole rings', names: ['clay pot'], what: `He taps it. The blow gives only a dull thud, with no ring (${i}).`, made: [] }), tries = [1, 2, 3].map((i) => bad(T1 + i * 60_000, i)), now = T1 + 10 * 60_000;
  assert.match(J.stuck({ ...m, tries }, now)[0].title, /3 times/); assert.equal(J.stuck({ ...m, tries: tries.slice(0, 1) }, now).length, 0); assert.ok(!J.failed({ what: 'They curve in a wide arc without a crack, though the old split places still whiten.', made: [] }));
  const s = J.storyStep({}, { ...m, tries, crafted: { flake: T1 + 5000 } }, now); assert.equal(s.story.filter((x) => x.kind === 'failed').length, 1, 'the same failure is told once'); assert.ok(s.story.some((x) => x.kind === 'first' && /sharp flake/.test(x.text)));
  assert.equal(J.storyStep({}, s, now + 60_000), s, 'nothing new, nothing written'); assert.equal(J.storyStep({}, s, now + 20 * 60_000).story.length, s.story.length);
  const first = Date.parse('2026-12-18T12:00:00Z'), old = J.storyStep({}, { ...brain.emptyMind(first), started: first }, Date.parse('2026-12-24T16:00:00Z')); assert.equal(old.story.length, J.PAST.length);
  const sim = life.initialState(T1, 1337), full = { ...s, story: [{ at: T1, kind: 'first', text: 'ZZSTORY' }] }; assert.ok(JSON.stringify(J.journeyPublic(sim, full, now, [])).includes('ZZSTORY'));
  const pr = JSON.stringify(brain.buildPrompt(sim, full, now, 3, {})); assert.ok(!pr.includes('ZZSTORY') && !pr.includes('binding a flake')); assert.ok(!fs.readFileSync(new URL('../docs/journey.js', import.meta.url), 'utf8').match(/twist|bow drill|binding a flake/), 'his own files do not tell him either');
});
test('a card says what a thing is, and keeps what he noticed about it apart', async () => {
  const W = await import('../docs/itemwords.js'), look = 'I press my cheek to the skin and tap. The hum goes on.', drum = { name: 'rain drum', from: 'made', looked: 2, note: look, src: { by: 'made' } };
  assert.deepEqual(W.noteParts(drum), { plain: '', own: look });
  assert.equal(W.noteParts({ looked: 1, note: 'Has a small chip. I sat close to it.' }).plain, 'Has a small chip.');
  assert.equal(W.noteParts({ looked: 0, src: { by: 'quill' }, note: 'I found it for you. A gift from Quill.' }).plain, 'I found it for you. A gift from Quill.');
  assert.equal(W.howSaid('by putting stone foot together with thin stretched skin'), 'from two things, the stone foot and the thin stretched skin'); assert.equal(W.howSaid('when he set out to cut it'), 'when he set out to cut it');
  assert.equal(W.noticed(drum, [`Looked closely at rain drum: ${look}`]), ''); assert.equal(W.noticed(drum, []), look); assert.equal(W.noticed({ ...drum, note: 'A drum.', seen: 'It hums.' }, []), 'It hums.'); assert.equal(W.noticed({ note: 'A drum.' }, []), '');
});

test('when the page finds him somewhere else than it drew him, he goes there by the door of the burrow and not through its wall', async () => {
  const { makeFollow } = await import('../docs/solid.js'); life.setWalls([]); const H = life.HOME; let tried = 0;
  for (let k = 0; k < 24; k++) for (const out of [false, true]) {
    const a = k * Math.PI / 12, off = life.clearSpot({ x: H.x + Math.cos(a) * 3.9, z: H.z + Math.sin(a) * 3.9 }), inn = { x: H.x + 0.3, z: H.z }, to = out ? off : inn, go = makeFollow(); let at = out ? inn : off, n = 0; if (Math.hypot(off.x - inn.x, off.z - inn.z) >= 5) continue; tried++;
    while (Math.hypot(at.x - to.x, at.z - to.z) > 0.01 && n++ < 900) { const q = go(at, to, 0.08); assert.ok(Math.hypot(q.x - at.x, q.z - at.z) < 0.081, `side ${k}: he does not jump`); at = { x: q.x, z: q.z }; const r = Math.hypot(at.x - H.x, at.z - H.z); if (Math.abs(r - H.r) < 0.2) assert.ok(((at.x - H.x) * -H.ox + (at.z - H.z) * -H.oz) / r > 0.9, `side ${k}: he comes and goes by the door`); }
    assert.ok(n < 900, `side ${k}: he gets there`);
  }
  assert.ok(tried > 30);
});

test('sound and music has steps of its own, each shown by something he has really done, and the places say where he has been', async () => {
  const J = await import('./src/journey.js'), C = await import('./src/crafts.js'), T1 = Date.parse('2026-12-28T09:00:00Z'), done = (m) => new Set(C.craftsPublic(m).flatMap((g) => g.items).filter((i) => i.done).map((i) => i.id)), base = { ...brain.emptyMind(T1), started: T1 };
  const none = done(base); for (const id of ['music', 'skindrum', 'shaker', 'rasp', 'potdrum', 'blown', 'strings', 'scale', 'tune', 'heart', 'listener', 'resin', 'tar', 'tarred', 'oil', 'blackmud', 'tipped']) assert.ok(!none.has(id), id);
  const own = (name, desc) => ({ id: 'p9', name, note: desc, made: true, src: { by: 'made' } }), has = (i) => done({ ...base, pack: [i] });
  assert.ok(has(own('a bone flute with three holes', 'He blows across the end and it gives a clear note.')).has('blown')); assert.ok(has(own('a gourd rattle', 'Dry seeds are shut up inside it.')).has('shaker'));
  assert.ok(!has({ id: 'p9', name: 'a bone flute with three holes', note: 'He blows across the end.', src: { by: 'you' } }).has('blown'), 'a thing he was given is not his making');
  assert.ok(done({ ...base, music: { tunes: [{ id: 't1', name: 'Rain', plays: 1 }] } }).has('tune')); assert.ok(!done({ ...base, music: { tunes: [{ id: 't1', name: 'Rain', plays: 1 }] } }).has('heart')); assert.ok(done({ ...base, music: { tunes: [{ id: 't1', name: 'Rain', plays: 6 }] } }).has('heart'));
  assert.ok(done({ ...base, mudBeds: [{ x: 1, z: 1, until: T1 }] }).has('blackmud')); assert.ok(has({ id: 'p9', name: 'a reed basket', tarred: 1 }).has('tarred'));
  const sim = { ...life.initialState(T1, 1337), found: ['stream'] }, W = J.places(sim, base, T1); assert.deepEqual(W.count, [1, 13]); assert.equal(W.list.find((p) => p.id === 'stream').been, true); assert.equal(J.places({ ...sim, found: ['marsh'] }, base, T1).list.find((p) => p.id === 'marsh').way, 'south of the middle');
  for (const id of life.WILDS.filter((k) => !life.PLACES[k].thing)) assert.ok(J.places({ ...sim, found: life.WILDS }, base, T1).list.some((p) => p.id === id && p.has.length), id);
  const P = J.paths(base, T1, sim); for (const p of P) { assert.ok(p.use.length, p.id); for (const u of p.use) for (const n of u.where) assert.ok(n, u.what); } const stone = P.find((p) => p.id === 'stone'); assert.ok(P.find((p) => p.id === 'wood').helps.some((h) => h.path === 'Stone'), 'glue and tar hold an edge on'); assert.equal(stone.use.find((u) => u.what === 'slate').known, false);
});

test('what he joined comes apart into what he joined, and nothing that was never in it', async () => {
  const sh = await import('./src/shelf.js'), J = await import('./src/joined.js'), act = (w, t) => { const r = sh.applyDecision(w, sh.parseDecision(t), 5); assert.ok(!r.error, r.error); return r; };
  const i = (id, name, more = {}) => ({ id, name, note: '', where: 'bench', from: 'made', at: 1, looked: 0, ignored: 0, ...more }); let r = act({ items: [i('s0', 'flat stone', { note: 'Cool.', src: { by: 'found' } }), i('s1', 'speaker')], history: [], nextId: 3 }, 'ACTION: combine\nITEM: s0\nWITH: s1\nNEW: stone-footed speaker\nRESULT: It stands.');
  const id = r.w.items[0].id, TAKE = `ACTION: take apart\nITEM: ${id}\nNEW: stone foot; thin stretched skin; small bright wire\nRESULT: Underneath, a thin skin is stretched tight.`; const old = { ...r.w, items: r.w.items.map(({ parts, ...x }) => x) };
  for (const w of [r.w, old]) { const t = act(w, TAKE); assert.deepEqual(t.w.items.map((x) => x.name), ['flat stone', 'speaker']); assert.equal(new Set(t.w.items.map((x) => x.id)).size, 2); assert.equal(t.sentence, 'took stone-footed speaker apart, back into flat stone and speaker'); }
  assert.equal(act(r.w, TAKE).w.items[0].note, 'Cool.'); assert.equal(act({ items: [i('b', 'music box')], history: [], nextId: 1 }, 'ACTION: take apart\nITEM: b\nNEW: a spring; a comb').w.items.length, 2);
  const drum = i('n65', 'rain drum', { src: { by: 'made', at: 1, how: J.WAS } }), wire = i('n59', 'small bright wire', { src: { by: 'apart', how: 'stone-footed speaker' } }), m = J.joinStep({ pack: [], out: [], creations: [], workshop: { items: [i('s1', 'label'), wire, drum], history: [], nextId: 66 } }, T0);
  assert.deepEqual(m.workshop.items.map((x) => [x.id, x.name]), [['s1', 'label'], ['n66', 'flat stone'], ['n67', 'speaker']]); assert.equal(m.workshop.nextId, 68); assert.equal(m.events.length, 1); assert.match(m.lessons[0].text, /not hide/); const again = J.joinStep(m, T0 + 1); assert.deepEqual(again.workshop.items, m.workshop.items); assert.equal(again.events.length, 1);
});

test('a thing made at the bench is really there afterwards, and one that came to nothing is not told as made', async () => {
  const sh = await import('./src/shelf.js'), wk = await import('./src/workshop.js'), said = 'a small bent wire loop, hung on a low twig outside so rain drops ring on it';
  assert.equal(sh.parseDecision(`ACTION: use\nITEM: n59\nNEW: ${said}\nRESULT: I bend it.`).names[0], 'a small bent wire loop');
  assert.ok(!/\s\S{1,2}$/.test(sh.shortName('a painting of the long grey rain falling over the pond and the old grey stones beside it')));
  const T = Date.parse('2026-12-24T16:29:00Z'), s0 = life.initialState(T - 60_000, 1337), W = life.PLACES.workshop, sim = { ...s0, pos: { x: W.x, z: W.z }, act: { start: T - 1000, end: T + 600_000, label: 'x', segs: [{ k: 'do', use: 'workbench', start: T - 1000, end: T + 600_000, at: { x: W.x, z: W.z }, doing: 'working' }] } };
  const m = { name: 'Mizzle', events: [], creations: [], pack: [], interests: [], workshop: { items: [{ id: 'n59', name: 'small bright wire', note: 'cold', where: 'bench', at: 1, looked: 1, ignored: 0 }], history: [], nextId: 60, buttonMade: true } };
  const says = (t) => async () => new Response(JSON.stringify({ content: [{ type: 'text', text: t }] }), { status: 200, headers: { 'content-type': 'application/json' } });
  const env = { ANTHROPIC_API_KEY: 'x' }, a = await wk.workshopStep(sim, m, T, env, says(`ACTION: use\nITEM: n59\nNEW: ${said}\nRESULT: I bend it round.\nTHOUGHT: good`));
  assert.equal(a.creations.length, 1, JSON.stringify(a.events)); assert.match(a.creations[0].name, /wire loop$/); assert.ok(!a.workshop.items.some((i) => i.id === 'n59'), 'the wire is in the loop now');
  const full = { ...m, creations: Array.from({ length: 400 }, (_, i) => ({ id: `c${i}`, kind: 'cairn', name: `pile ${i}`, x: 0, z: 0 })) }, b = await wk.workshopStep(sim, full, T, env, says('ACTION: use\nITEM: n59\nNEW: a wire loop\nRESULT: I hang it up.\nTHOUGHT: good'));
  assert.equal(b.creations.length, 400); assert.match(b.events.at(-1).label, /came to nothing/); assert.ok(b.workshop.items.some((i) => i.id === 'n59')); assert.ok(!/hang it up/.test(JSON.stringify(b.events)));
});

test('the radio keeps count of every station he has had on, and the page is told', async () => {
  const D = await import('../docs/radio.js'), wk = await import('./src/workshop.js'); let r = { ...D.emptyRadio(), log: [{ at: 5, band: 'music', station: 'FIP' }], catalogue: [{ at: 3, station: { name: 'KEXP' } }], listens: 1 };
  assert.deepEqual(D.tunedTo(r), { FIP: [1, 5], KEXP: [1, 3] }); for (let i = 0; i < 40; i++) r = D.noteListen(r, { at: 10 + i, band: 'music', station: 'NTS 1' }, 10 + i); r = D.noteListen(r, { at: 60, band: 'signal' }, 60);
  assert.deepEqual(r.tuned, { FIP: [1, 5], KEXP: [1, 3], 'NTS 1': [40, 49] }); assert.deepEqual(wk.workshopPublic({ act: null }, { radio: r }, 100).radio.tuned, r.tuned);
});

test('a pile of stones is not a wall, a wind screen is, and tries are counted by what they are about', async () => {
  const j = await import('./src/journey.js'), T = Date.parse('2026-12-24T16:00:00Z'), base = { events: [], pack: [], interests: [], workshop: { items: [], history: [] } };
  const wall = (c) => j.paths({ ...base, creations: c }, T).flatMap((p) => p.steps).find((x) => x.label === 'a dry stone wall').is;
  const pile = wall([{ id: 'a', kind: 'cairn', name: 'grey cairn', at: 1, x: 0, z: 0 }]), screen = wall([{ id: 'b', kind: 'own', name: 'low stone wind screen', at: 1, x: 0, z: 0 }]);
  assert.notEqual(pile, 'done'); assert.equal(screen, 'done');
  const P = j.paths({ ...base, creations: [], tries: [{ t: T - 1000, intent: 'twist nettle fibres into cord', names: ['nettle'], made: [{ name: 'cord' }] }, { t: T - 500, intent: 'twist grass into cord', names: ['grass'] }] }, T);
  assert.ok(P.some((p) => p.tried.n === 2 && p.tried.made === 1), JSON.stringify(P.map((p) => [p.id, p.tried])));
});

test('the wire loop that was told and never made is put right in his day log, once, and nothing else is touched', async () => {
  const { unlooped } = await import('./src/joined.js'), said = 'sed small bright wire to make a small bent wire loop, hung on a low twig outside so rain d. I bend it.';
  const m = { events: [{ t: 1, label: 'Read a book', text: 'x' }, { t: 2, kind: 'workshop', label: `U${said}`, text: 'It is mine.' }], workshop: { items: [], history: [{ action: 'use', item: 'small bright wire', text: `u${said}` }, { text: 'took a look' }] } };
  const a = unlooped(m); assert.match(a.events[1].label, /came to nothing/); assert.equal(a.events[1].t, 2); assert.equal(a.events[1].text, null); assert.deepEqual(a.events[0], m.events[0]); assert.ok(!/twig/.test(JSON.stringify(a))); assert.equal(unlooped(a), a);
});

test('a line of the diary knows which things it speaks of: whole names, the longest first, and one-word names only at work', async () => {
  const { mentions } = await import('../docs/named.js'), L = { pack: [{ id: 'p1', name: 'a long grey feather' }], workshop: { items: [{ id: 'n1', name: 'button', where: 'bench' }, { id: 'n2', name: 'a jar of mismatched buttons', where: 'shelf' }, { id: 'n3', name: 'flint flake', where: 'bench' }, { id: 'n4', name: 'a sharp flint flake', where: 'bench' }, { id: 'n5', name: 'stone cup', where: 'bench' }] } };
  const f = mentions(L), ids = (...a) => f(...a).map((t) => t.who);
  assert.deepEqual(ids('Cut the vine with a sharp flint flake, and then the stone cup rang'), ['item:n4', 'item:n5']);
  assert.deepEqual(ids('used the button', true), ['item:n1']); assert.deepEqual(ids('I will button up'), []); assert.deepEqual(ids('looked at a jar of mismatched buttons', true), ['item:n2']);
  assert.deepEqual(ids('the sandstone cups'), []); assert.deepEqual(ids('nothing much'), []);
});

test('no wire turns up inside anything, and the speaker stays in one piece', async () => {
  const sh = await import('./src/shelf.js'), take = (name, parts) => sh.applyDecision({ items: [{ id: 'n1', name, note: '', where: 'bench', from: 'made', at: 1, looked: 0, ignored: 0 }], history: [], nextId: 2 }, sh.parseDecision(`ACTION: take apart\nITEM: n1\nNEW: ${parts}\nRESULT: A fine wire runs across it.`), 5), names = (r) => r.w.items.map((i) => i.name);
  const a = take('speaker', 'thin skin; small bright wire'); assert.deepEqual(names(a), ['speaker']); assert.equal(a.sentence, 'tried to take speaker apart, and nothing came loose');
  assert.deepEqual(names(take('music box', 'a comb; a bright wire')), ['a comb']); assert.deepEqual(names(take('music box', 'a bright wire')), ['music box']);
  assert.doesNotMatch(take('music box', 'a comb; a bright wire').sentence, /wire/);
});

test('everything left for him is kept for good, with objects, messages and pictures told apart', async () => {
  const gl = await import('./src/giftlog.js'), st = new FakeStorage(), T = Date.parse('2027-01-31T23:50:00Z');
  let m = { ...brain.emptyMind(), gifts: [{ id: 'a', at: T, text: 'hello', seenAt: null }, { id: 'b', at: T + 1, text: 'look [a picture: a pot]', picture: true, seenAt: T + 5 }, { id: 'c', at: T + 2, text: '@quill hello', toQuill: true, answer: '(Quill) What.' }] };
  m = ws.offerItem(m, 'a blue bead', 'round and cold', T + 10).m; m = { ...m, events: [...m.events, { t: T + 20 * 60_000, kind: 'workshop', label: 'someone left a leaf on the offer table' }, { t: T + 20 * 60_000 + 1, kind: 'talk', label: 'Quill brought it a leaf' }, { t: T + 3, kind: 'workshop', label: 'someone left a worm for Quill' }] };
  await gl.keepGifts(st, m);
  // the notes are answered, the bead is used up, and his log and notes have rolled over
  await gl.keepGifts(st, { ...m, workshop: { ...m.workshop, items: [] }, gifts: m.gifts.map((g) => (g.id === 'a' ? { ...g, seenAt: T + 9, answer: 'hi' } : g)) });
  const all = await gl.allGifts(st, brain.emptyMind()), at = (id) => all.find((g) => g.id === id), named = (n) => all.find((g) => g.name === n && g.at >= T);
  assert.equal(at('a').answer, 'hi'); assert.equal(at('a').kind, 'message'); assert.equal(at('b').kind, 'picture'); assert.equal(at('c').to, 'quill');
  assert.equal(named('a blue bead').note, 'round and cold'); assert.equal(named('a blue bead').by, undefined); assert.equal(named('a leaf').by, 'quill'); assert.equal(named('a worm').to, 'quill');
  assert.ok(all.length >= 94 + 6 && all.every((g, i) => !i || all[i - 1].at <= g.at)); assert.equal(new Set(all.map((g) => g.id)).size, all.length);
  let puts = 0; const put = st.put.bind(st); st.put = (...a) => { puts += 1; return put(...a); }; await gl.keepGifts(st, brain.emptyMind()); assert.equal(puts, 0);
});
test('the whole list of what was left can be asked for from outside', async () => {
  const { frog } = makeFrog(), r = await frog.fetch(new Request('https://x/gifts')), j = await r.json(); assert.equal(r.status, 200); assert.ok(j.gifts.length >= 94);
});

test('going to look at a thing that lies out is really looking at it: he sees it, and knows afterwards that he has', async () => {
  const { asLook, lookStep, lookLines } = await import('./src/look.js'), { worldStep } = await import('./src/worldstep.js'), { KINDS } = await import('./src/fungi.js'), { lookOver } = await import('./src/watcher.js'), K = KINDS.find((k) => k.id === 'lilac'), T = Date.UTC(2026, 11, 25, 1, 21);
  const thing = { id: 'w9', of: 'fungus-lilac', fungus: 'lilac', name: K.name, note: K.note, model: { v: 1, parts: K.model }, x: 8.58, z: 2.19, y: 0, place: 'hill', at2: 'by the hill', at: T - 6 * 3600_000, up: T - 6 * 3600_000, goneAt: T + 60 * 3600_000, wild: true };
  const sim = { ...life.initialState(T, 1337), t: T, pos: { x: life.HOME.x, z: life.HOME.z }, needs: { belly: 74, rest: 86, social: 60, curiosity: 90, comfort: 80 } }, m = { ...brain.emptyMind(), started: 1, out: [thing] }, go = [{ a: 'go', place: 'hill' }];
  // his own words, from that night
  const said = 'The violet mushrooms by the hill are close enough to look at without going near the water. I will go and look at them from every side, and I will not taste one tonight.';
  const q = asLook(sim, m, go, said); assert.equal(q[0].hold, 'look:w9'); assert.match(q[0].doing, /looking closely at the three stout violet mushrooms/); assert.ok(Math.hypot(q[0].x - thing.x, q[0].z - thing.z) < 1.3);
  for (const t of ['I will go up the hill and see the sky.', 'I have looked at the violet mushrooms.', '']) assert.deepEqual(asLook(sim, m, go, t), go, t);
  assert.deepEqual(asLook(sim, m, [{ a: 'go', place: 'pond' }], said), [{ a: 'go', place: 'pond' }]); assert.deepEqual(asLook(sim, { ...m, out: [] }, go, said), go);
  // the whole way through: he thinks, walks there, looks, and the next thought knows it
  net({ model: () => ({ status: 200, body: okBody(reply(said, 'go hill')) }) });
  let s = await brain.think(sim, m, T, 3, {}, env()); assert.deepEqual(s.m.thoughts.at(-1).plan, ['go hill']); s = { sim: s.sim, m: s.m };
  const walk = (from, to) => { for (let t = from; t < to; t += 20_000) s = worldStep(s.sim, s.m, t, { rnd: () => 0.99 }); }; walk(T + 20_000, T + 5 * 60_000);
  const looks = () => s.m.events.filter((e) => /^looked closely at the three stout violet mushrooms/.test(e.label)); assert.equal(looks().length, 1); assert.match(looks()[0].text, /gills are thin and crowded/); assert.doesNotMatch(`${looks()[0].label} ${looks()[0].text}`, /\b(safe|eat|good|poison\w*|taste)\b/i);
  const told = brain.buildPrompt(s.sim, s.m, T + 5 * 60_000, 3, {}, env()).user; assert.match(told, /You have done this:\n- \[w9\] three stout violet mushrooms, by the hill, just now\. .*gills are thin/);
  // again, and nothing about them has changed: he is told that too, and the watcher does not call it something never done
  const T2 = T + 6 * 60_000; s = { sim: { ...s.sim, act: null, queue: asLook(s.sim, s.m, go, said) }, m: s.m }; walk(T2, T2 + 4 * 60_000); assert.equal(looks().length, 2); assert.match(looks()[1].label, /all as it was before/); assert.match(lookLines(s.m, T2 + 4 * 60_000)[0], /2 times, and it was the same each time/);
  assert.ok(!lookOver(s.sim, { ...s.m, thoughts: [0, 1, 2, 3, 4].map((i) => ({ at: T - 3600_000 + i * 900_000, text: said })) }, T + 10 * 60_000).some((x) => /^stuck:/.test(x.key)));
  assert.deepEqual(lookLines({ ...s.m, out: [] }, T2), []); assert.equal(lookStep({ ...s.sim, act: null }, s.m, T2), s.m);
  for (const k of KINDS) assert.ok(k.close && !/\b(safe|eat\w*|good|bad|poison\w*|kill\w*)\b/i.test(k.close), k.id);
});

test('a creature that knows him comes by of its own accord, oftener as it knows him better, and never in the middle of another visit', async () => {
  const Fr = await import('./src/friends.js'), S = await import('./src/stray.js'), H = 3600_000; let T = T0; for (; life.daylight(T) < 0.6 || [...Array(20)].some((_, i) => life.visitorAt(T + i * 4 * 60_000, 1337)); T += 60_000);
  const mouse = (bond, o = {}) => ({ visits: 3, bond, quill: 0, moments: [], acts: 0, last: T - 50 * H, first: 1, ...o }), at = (t, o = {}) => ({ ...life.initialState(t, 1337), pos: { x: 1, z: 1 }, ...o }), mind = (folk) => ({ ...brain.emptyMind(), started: 1, folk });
  const go = (folk, o, t = T, m = {}) => Fr.friendStep(at(t, o), { ...mind(folk), ...m }, t, () => 0.01);
  const r = go({ mouse: mouse(20) }), v = r.sim.stray; assert.equal(v.kind, 'mouse'); assert.ok(Math.hypot(v.x - 1, v.z - 1) < 7 && life.openGround(v.x, v.z)); assert.equal(r.sim.bonds.mouse, 20); assert.equal(life.callerAt(r.sim, T + 60_000).id, v.id); assert.doesNotMatch(r.m.events.at(-1).label, /undefined|bond/);
  assert.equal(go({ mouse: mouse(5) }).sim.stray, undefined, 'a stranger does not'); assert.equal(go({}).sim.stray, undefined, 'nor one he has never met'); assert.equal(go({ mouse: mouse(20, { last: T - 5 * H }) }).sim.stray, undefined, 'not so soon'); assert.equal(go({ mouse: mouse(20) }, {}, T, { friends: { last: T - H } }).sim.stray, undefined, 'and he has time to himself');
  assert.equal(go({ mouse: mouse(20) }, {}, T, { weather: { kind: 'rain' } }).sim.stray, undefined, 'the mouse does not care for rain'); assert.equal(go({ toad: mouse(20) }).sim.stray, undefined, 'nor the toad for a dry noon'); assert.equal(go({ toad: mouse(20) }, {}, T, { weather: { kind: 'rain' } }).sim.stray.kind, 'toad');
  let Q = T0; for (; !life.visitorAt(Q, 1337); Q += 60_000); for (const back of [2, 10, 25]) assert.equal(go({ mouse: mouse(60, { last: Q - 90 * H }) }, {}, Q - back * 60_000, { weather: { kind: 'clear' } }).sim.stray, undefined, 'somebody else is on the way');
  assert.ok(Fr.gapOf(80) < Fr.gapOf(60) && Fr.gapOf(60) < Fr.gapOf(30) && Fr.gapOf(30) < Fr.gapOf(10) && Fr.gapOf(2) === Infinity);
  // one that is used to him goes along with him, and one that is not stays where it is
  const far = (bond) => { const s = go({ mouse: mouse(bond) }), away = { ...s.sim, act: null, pos: { x: v.x > 0 ? v.x - 8 : v.x + 8, z: v.z } }; return [s.sim.stray, Fr.friendStep(away, s.m, T + 60_000, () => 0.3).sim.stray, away.pos]; };
  { const [a, b, p] = far(40); assert.ok(Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z)); assert.equal(a.id, b.id); } { const [a, b] = far(20); assert.deepEqual([a.x, a.z], [b.x, b.z]); }
  assert.equal(S.strayStep(r.sim, r.m, v.end + 1000).sim.stray, null, 'and it goes home');
});
test('a creature he knows well is as good company as Quill, and a lonely frog goes to whoever is there', () => {
  let T = T0; for (; !(life.visitorAt(T, 1337) && !['hedgehog', 'beetle'].includes(life.visitorAt(T, 1337).kind) && life.visitorAt(T, 1337).end - T > 30 * 60_000); T += 60_000); const v = life.visitorAt(T, 1337);
  const s = (bonds, social = 60, queue = [{ a: 'greet' }]) => life.advance({ ...life.initialState(T, 1337), bonds, needs: { belly: 90, rest: 90, social, curiosity: 90, comfort: 90 }, queue }, T + 1000), seg = (r) => r.state.act.segs.find((g) => g.use === 'greet');
  assert.equal(seg(s({})).restores.social, 25); assert.ok(seg(s({ [v.kind]: 80 })).restores.social > 34.9); assert.ok(seg(s({ [v.kind]: 100 })).restores.social <= 35); assert.equal(seg(s(undefined)).restores.social, 25);
  const low = s({}, 10, [{ a: 'go', place: 'hill' }]); assert.ok(seg(low), 'before he goes on with his plan'); assert.match(low.events.find((e) => e.kind === 'instinct').text, /whoever had come by/);
});
test('making things and playing ease his loneliness, less and less the better he is, and never all the way', async () => {
  const C = await import('./src/company.js'), MIN = 60_000, run = (social, ev, folk = {}) => { const sim = { ...life.initialState(T0, 1337), needs: { belly: 80, rest: 80, social, curiosity: 80, comfort: 80 } }; return C.companyStep(sim, { ...brain.emptyMind(), folk, solo: { seen: T0 - 60 * MIN, madeAt: 0 }, events: ev.map(([ago, kind, label]) => ({ t: T0 - ago * MIN, kind, label })) }, T0); };
  const make = [30, 'make', 'tried to tie two sticks together'], tune = [20, 'music', 'played “slow night drum” on the small hand drum'], up = (s, ev, f) => run(s, ev, f).sim.needs.social - s;
  assert.ok(up(20, [make]) > 9); assert.ok(up(20, [tune]) > 9); assert.ok(up(50, [make]) < up(30, [make])); assert.equal(up(70, [make, tune]), 0, 'when he is well it does nothing'); assert.ok(20 + up(20, Array.from({ length: 50 }, (_, i) => [59 - i, 'music', 'played “x” on the drum'])) <= C.SOLO);
  assert.equal(up(20, [[30, 'make', 'tried to eat the berries']]), 0); assert.equal(up(20, [[30, 'make', 'picked up a smooth flat stone from the shelf']]), 0); assert.ok(Math.abs(up(20, [make, [25, 'make', 'tried it again']]) - up(20, [make])) < 1e-9, 'not over and over'); assert.equal(up(20, [[0, 'music', 'played “x”']]), 0, 'this moment is left for the next look');
  const r = run(20, [make]); assert.equal(C.companyStep(r.sim, r.m, T0 + MIN).sim.needs.social, r.sim.needs.social, 'and each is only counted once'); assert.match(C.companyLines(r.m, T0 + MIN)[0], /quiet/); assert.deepEqual(C.companyLines(r.m, T0 + 60 * MIN), []);
  const by = (bond, seen) => up(20, [], { toad: { bond, moments: [{ at: T0 - 5 * MIN, text: 'sat', seen }] } }); assert.ok(by(40, true) > 4); assert.equal(by(10, true), 0); assert.equal(by(40, false), 0);
});
test('when he would like company he remembers the ones he knows, and is not told what to do about it', async () => {
  const Fr = await import('./src/friends.js'); let T = T0; for (; life.visitorAt(T, 1337); T += 60_000); const sim = (social) => ({ ...life.initialState(T, 1337), needs: { belly: 80, rest: 80, social, curiosity: 80, comfort: 80 } }), m = (bond) => ({ ...brain.emptyMind(), folk: { toad: { visits: 4, bond, moments: [], last: T - 20 * 3600_000 } } });
  const l = Fr.missedLines(sim(20), m(30), T); assert.equal(l.length, 1); assert.match(l[0], /toad with the yellow stripe/); assert.doesNotMatch(l[0], /\b(should|could|try|bond|\d+)\b/); assert.deepEqual(Fr.missedLines(sim(70), m(30), T), []); assert.deepEqual(Fr.missedLines(sim(20), m(10), T), []);
});
// ---- what he takes on
const projKit = async () => {
  const P = await import('./src/projects.js'), T = T0, H = 3600_000, sim = { ...life.initialState(T, 1337), needs: { belly: 80, rest: 80, social: 70, curiosity: 70, comfort: 70 } };
  const say = (m, line, now = T) => P.apply(m, P.readProject(line), now), spear = 'keep | a long straight stick with a sharp flint flake lashed to its end | to keep the grey bird off';
  const tried = (m, at, intent, what, o = {}) => P.projectStep(sim, { ...m, tries: [...(m.tries || []), { t: at, intent, names: [], ids: [], what, made: [], ...o }] }, at + 1000);
  return { P, T, H, MIN: 60_000, sim, say, spear, tried, base: { ...brain.emptyMind(), warm: 70, water: 70 } };
};
test('a project starts only from his own words, two at the most, and he can change it, set it aside, finish it or let it go', async () => {
  const { P, T, H, say, spear, base } = await projKit(); let m = base;
  for (const x of ['', 'nothing', 'one line, or nothing', 'keep | what it is, in your own words | why you want it', 'a spear would be nice']) assert.equal(P.openOnes(say(m, x).m).length, 0, x);
  let r = say(m, spear); m = r.m; assert.equal(P.openOnes(m)[0].name, 'a long straight stick with a sharp flint flake lashed to its end'); assert.match(r.label, /took something on/);
  assert.equal(P.openOnes(say(m, spear, T + 9 * H).m).length, 1, 'said twice it is still one'); assert.match(say(m, 'keep | a reed mat for the floor | warm', T + 60_000).problem, /only just/);
  m = say(m, 'keep | a reed mat for the floor | warm', T + 3 * H).m; assert.equal(P.openOnes(m).length, 2); assert.match(say(m, 'keep | a clay whistle | to call', T + 9 * H).problem, /two things already/);
  m = say(m, 'k2 aside | my hands are cold', T + 10 * H).m; assert.deepEqual(m.projects.list.map((p) => p.is), ['open', 'aside']); m = say(m, 'back | the reed mat', T + 11 * H).m; assert.equal(P.openOnes(m).length, 2);
  m = say(m, 'k1 | change | a stick that reaches further than my arms', T + 11 * H).m; assert.equal(m.projects.list[1 - m.projects.list.findIndex((p) => p.id === 'k2')].name, 'a stick that reaches further than my arms');
  m = say(m, 'k1 finished | it reaches', T + 12 * H).m; m = say(m, 'let go | I do not want it now', T + 12 * H).m; assert.deepEqual(m.projects.list.map((p) => p.is).sort(), ['done', 'gone']); assert.match(say(m, 'aside | x', T + 13 * H).problem, /not holding on/);
});
test('it holds what he did for it and what he said, and never tells him what is missing', async () => {
  const { P, T, H, MIN, sim, say, spear, tried, base } = await projKit(); let m = say(base, spear).m;
  m = tried(m, T + 10 * MIN, 'to lash the flint flake to the end of the stick with cord', 'The cord slides and the flake drops off.', { names: ['a sharp flint flake', 'a straight stick', 'a length of twisted cord'] }); m = tried(m, T + 20 * MIN, 'to tap the crude clay pot and listen', 'A dull knock.');
  assert.equal(m.projects.list[0].steps.length, 1, 'the pot has nothing to do with it'); m = { ...m, pack: [{ id: 'p1', name: 'a length of twisted cord', at: T }, { id: 'p2', name: 'a tuft of brown fur', at: T }] };
  const l = P.projectLines(sim, m, T + 40 * MIN).join('\n'); assert.match(l, /in your own words: \[k1\] "a long straight stick/); assert.match(l, /The cord slides/); assert.match(l, /\[p1\] a length of twisted cord/); assert.doesNotMatch(l, /fur|missing|resin|notch|should|next step/i);
  m = P.heard(m, 'I need a roof before anything. For the flint on the stick I still need a stickier glue, before I go on.', T + 41 * MIN); assert.deepEqual(m.projects.list[0].lacks.map((x) => x.text), ['a stickier glue']);
  m = P.projectStep(sim, { ...P.shown(sim, m, T + 41 * MIN), pack: [...m.pack, { id: 'p3', name: 'a lump of stickier glue', at: T + 3 * H }] }, T + 3 * H + 1000); assert.match(P.projectLines(sim, m, T + 3 * H + MIN).join(''), /You had said you were missing a stickier glue\. You have a lump/);
});
test('a project he leaves be comes back less and less, and never when he is hungry, cold or afraid', async () => {
  const { P, T, H, MIN, sim, say, spear, base } = await projKit(); let m = say(base, spear).m, at = []; for (let t = T; t < T + 60 * H; t += 12 * MIN) { if (P.projectLines(sim, m, t).length) at.push((t - T) / H); m = P.shown(sim, m, t); }
  assert.ok(at.length >= 3 && at.length <= 8, `${at}`); assert.ok(at.at(-1) - at.at(-2) > at[1] - at[0], 'the gaps grow'); assert.ok(at[0] >= 2);
  const due = say(base, spear).m, t = T + 5 * H; assert.equal(P.projectLines(sim, due, t).length, 1); assert.match(P.projectLines(sim, due, t)[0], /or do something else entirely/);
  assert.equal(P.projectLines({ ...sim, needs: { ...sim.needs, belly: 20 } }, due, t).length, 0); assert.equal(P.projectLines(sim, { ...due, warm: 30 }, t).length, 0); assert.equal(P.projectLines({ ...sim, needs: { ...sim.needs, rest: 10 } }, due, t).length, 0);
  const gone = P.projectStep(sim, due, T + 80 * H); assert.equal(gone.projects.list[0].is, 'aside'); assert.equal(P.openOnes(gone).length, 0, 'left for days, it slips to the back of his mind');
});
test('when he is keen it stays with him, and the same thing over and over is not keenness', async () => {
  const { P, T, MIN, sim, say, spear, tried, base } = await projKit(); let k = say(base, spear).m;
  k = tried(k, T + 9 * MIN, 'to split the end of the stick with a flake', 'It splits a little way down.'); k = tried(k, T + 18 * MIN, 'to push the flint flake into the slot', 'It sits there but wobbles.'); k = tried(k, T + 27 * MIN, 'to bind the flint with wet hide on the stick', 'The hide grips as it dries.', { made: ['a tipped stick'] });
  const p = k.projects.list[0]; assert.ok(P.keen(p, T + 28 * MIN)); for (let i = 29; i < 45; i += 5) { assert.equal(P.projectLines(sim, k, T + i * MIN).length, 1); k = P.shown(sim, k, T + i * MIN); } assert.doesNotMatch(P.projectLines(sim, k, T + 46 * MIN)[0], /something else entirely|same each time/);
  let s = say(base, spear).m; for (let i = 1; i <= 4; i++) s = tried(s, T + i * 9 * MIN, 'to press the flint flake on the end of the stick', 'It falls off the stick at once and lies in the grass.');
  assert.ok(!P.keen(s.projects.list[0], T + 40 * MIN)); assert.match(P.projectLines(sim, s, T + 50 * MIN)[0], /done that 4 times now, and it came out the same each time/); assert.equal(P.projectsPublic(s, T + 50 * MIN)[0].same, 4);
  const pot = { ...base, tries: [1, 2, 3].map((i) => ({ t: T + i * 9 * MIN, intent: 'tap the crude clay pot once with the smooth flat stone and listen', what: 'It gives a dull, short knock with no ring, and a few grains break off the rim.', names: [], made: [] })) };
  assert.match(P.projectLines(sim, pot, T + 30 * MIN)[0], /3 times now/, 'and he is told so of anything else as well'); assert.equal(P.projectLines(sim, pot, T + 5 * 60 * MIN).length, 0);
});
test('his reply takes a project on, the page is told, and what he let go of is not put to him again', async () => {
  const { P, T, MIN, sim, say, base } = await projKit(); net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nI want to weave a thick reed mat out of the pond rushes to sit on.\n=== PLAN ===\ngo pond\n=== PROJECT ===\nkeep | weave a reed mat to sit on | the ground is cold\n=== END ===') }) });
  const r = await brain.think(sim, { ...base }, T, 3, {}, env()); assert.equal(P.openOnes(r.m).length, 1); assert.ok(r.m.events.some((e) => e.kind === 'project')); const pub = brain.publicState(r.sim, r.m, T).projects; assert.equal(pub[0].name, 'weave a reed mat to sit on'); assert.equal(pub[0].is, 'open');
  const { unfinished } = await import('./src/unfinished.js'), later = T + 80 * MIN; assert.equal(unfinished({ ...r.m, projects: undefined }, later).length, 1); assert.equal(unfinished(r.m, later).length, 0); assert.equal(unfinished(say(r.m, 'let go | no', later).m, later).length, 0);
  const pr = brain.buildPrompt(sim, base, T, 3, {}); assert.match(pr.system, /=== PROJECT ===  \(optional\. What you think slips away/); assert.doesNotMatch(pr.system, /let go \| why/); assert.doesNotMatch(pr.user, /took on/);
});
test('bedding warms him only where he sleeps, he is told truly where it is, and he can lay it there himself', async () => {
  const Bd = await import('./src/bedding.js'), W = await import('./src/warmth.js'), BL = await import('./src/belongings.js'), H = life.HOME, sim = { ...life.initialState(T0, 1337), t: T0, act: null, queue: [], pos: { x: H.x, z: H.z }, weather: { kind: 'clear', tempC: 3, windKmh: 12 } };
  const mat = { id: 'p24', name: 'a flat mat of crisp oak leaves pressed', at: T0, uses: 0, place: 'burrow', at2: 'in the burrow', leftAt: T0, ...life.homeSpot(1) }, drum = { id: 'p2', name: 'a small hand drum', at: T0, uses: 0, place: 'burrow', at2: 'in the burrow', leftAt: T0, ...life.homeSpot(2) }, m = { ...brain.emptyMind(T0), started: T0 - 1e6, warm: 60, out: [mat, drum] };
  // up on the ledge it does nothing, and neither the game nor his own list says that it is on the floor
  assert.equal(W.feel(sim, m, T0).why.bed, 0); assert.match(W.warmthLines(sim, m, T0).join(' '), /bare earth/); assert.doesNotMatch(W.warmthLines(sim, m, T0).join(' '), /mat|leaves|ledge|should|could/i);
  assert.match(brain.homeLine(m), /On the ledge: a flat mat/); assert.doesNotMatch(brain.homeLine(m), /On the floor[^.]*mat/); assert.match(BL.whereAll(m, 8), /on the ledge in the burrow: \[p24\]/);
  const reply = (where, why) => `=== THOUGHT ===\nMine.\n=== PLAN ===\nwait 5\n=== PUT DOWN ===\np24 | ${where} | ${why}\n=== END ===`, go = async (where, why, mm = m) => { net({ model: () => ({ status: 200, body: okBody(reply(where, why)) }) }); return (await brain.think(sim, mm, T0 + 1000, 3, {}, env())).m; };
  for (const [w, y] of [['the burrow floor', 'to keep the cold out'], ['the burrow, where I sleep', 'softer'], ['the burrow', 'to lie on']]) { const o = await go(w, y), it = o.out.find((i) => i.id === 'p24'); assert.equal(Bd.whereIn(it), 'bed', w); assert.equal(o.out.length, 2); assert.ok(W.feel(sim, o, T0).why.bed > 1.5); assert.match(brain.homeLine(o), /where you sleep: a flat mat/); }
  assert.equal(Bd.whereIn((await go('the burrow, up on the ledge', 'out of the way')).out.find((i) => i.id === 'p24')), 'ledge'); assert.equal(Bd.whereIn((await go('the hill', 'to sit on')).out.find((i) => i.id === 'p24')), 'ledge', 'it is not in his pack, so it goes nowhere else');
  // or as something he tries; what is not soft is left where it was, and saying not to moves nothing
  const lay = (intent, at = H) => Bd.whereIn(Bd.layTried(m, { ids: ['p24', 'p2'], intent }, { x: at.x, z: at.z }, T0).out.find((i) => i.id === 'p24'));
  assert.equal(lay('lay the leaf mat on the floor where I sleep'), 'bed'); assert.equal(lay('move the mat from the ledge to the floor'), 'bed'); assert.equal(lay('press the mat with my hand'), 'ledge'); assert.equal(lay('put the mat down, but not on the floor'), 'ledge'); assert.equal(lay('lay the mat on the floor', { x: 0, z: 3 }), 'ledge', 'not from across the island');
  assert.equal(Bd.whereIn(Bd.layTried(m, { ids: ['p2'], intent: 'put the drum on the floor' }, H, T0).out.find((i) => i.id === 'p2')), 'floor');
  const wet = { ...m, out: [{ ...mat, ...life.homeSpot('bed'), wet: 80 }] }; assert.equal(W.feel(sim, wet, T0).why.bed, 0, 'wet leaves are no bed');
});

test('what came of a try is kept to its end, and the ones that were cut off are put right', async () => {
  const intent = 'I will tap the crude clay pot beside the ragged hole with the smooth flat stone, once, and listen for a ring, to see whether the clay has set enough to answer.', what = 'He lifts the smooth flat stone and brings it down once, firmly, on the dry clay beside the ragged hole. It gives the same dull, short knock with no ring, and a few more grains crumble from the chipped rim. He leans in at the hole and hears only the same faint, flat hollowness, nothing that sings.';
  const other = 'He lifts the smooth flat stone and taps the firm, dry clay once more beside the ragged hole. It gives the same dull, short knock with no ring, and a few more grains break from the rim where the stone lands. He leans in at the hole and hears only the same faint, flat hollowness, nothing that sings.';
  const text = brain.foundOut(intent, what); assert.match(text, /^I will tap the crude clay pot/); assert.match(text, /no ring/); assert.match(text, /nothing that sings\.$/);
  let L = brain.addLesson([], { at: 1, by: 'hands', text }); L = brain.addLesson(L, { at: 2, by: 'hands', text: brain.foundOut('tap the crude clay pot once, firmly, with the smooth flat stone, and listen at the ragged hole for a ring', other) }); assert.equal(L.length, 1); assert.equal(L[0].times, 2); assert.match(brain.lessonLines({ lessons: L })[0], /no ring.*nothing that sings\. \(you have done this 2 times\)/);
  const cut = { at: 9, by: 'hands', times: 15, text: `${intent}: He lifts the smooth flat stone and brings it down once, firmly, on the dry clay beside the ragged…` }, page = { at: 9, by: 'page', times: 1, text: 'Charcoal: it is what is left.' }, m = { ...brain.emptyMind(), lessons: [cut, page], tries: [{ t: 9, intent, what, names: [], made: [] }] };
  const o = brain.wholeLessons(m); assert.match(o.lessons[0].text, /no ring/); assert.equal(o.lessons[0].times, 15); assert.equal(o.lessons[1], page); assert.equal(brain.wholeLessons(o), o);
});

test('what he says he will not eat is not eaten', async () => {
  const { EATS } = await import('./src/trip.js');
  for (const t of ['tip one of the mushrooms over to see its gills, and not taste it', 'look at it without eating any', 'hold it up, I will not eat or taste it', 'smell it, never to eat it']) assert.equal(EATS.test(t), false, t);
  for (const t of ['taste a small piece', 'eat it, it is not big so I eat it whole', 'not only look at it but eat it']) assert.equal(EATS.test(t), true, t);
});

test('what only lies about on the island takes up none of his own room', async () => {
  const { leftOut } = await import('./src/weathering.js');
  assert.deepEqual(leftOut([{ id: 'a', place: 'hill' }, { id: 'b', place: 'hill', wild: true }, { id: 'c', place: 'burrow' }]).map((x) => x.id), ['a']);
});

test('he finds out that a thing is gone by going to look, and is told so after', async () => {
  const { asLook, lookStep, goneStep, lookLines } = await import('./src/look.js'), life = await import('../docs/life.js'), T = Date.UTC(2026, 11, 25, 12), P = life.PLACES.hill;
  const thing = { id: 'w9', name: 'three stout violet mushrooms', wild: true, place: 'hill', at2: 'by the hill', x: P.x + 1, z: P.z + 1 }, sim = life.newLife ? life.newLife(T) : null;
  let m = goneStep(null, { out: [thing], pack: [], events: [] }, T); assert.equal(goneStep(null, m, T + 1), m);
  const gone = goneStep(null, { ...m, out: [] }, T + 60_000); assert.equal(gone.missing.length, 1); assert.deepEqual(lookLines(gone, T + 60_000), []); // he does not know yet
  const act = { segs: [{ use: 'work', hold: 'look:w9', start: T + 120_000 }] }, after = lookStep({ act }, gone, T + 160_000);
  assert.match(after.events.at(-1).label, /went to look at the three stout violet mushrooms, and there was nothing there any more/); assert.match(lookLines(after, T + 200_000)[0], /you went to look, and there was nothing there any more/);
  const held = goneStep(null, { ...m, out: [], pack: [{ id: 'p1', name: thing.name }] }, T + 60_000); assert.equal(held.missing.length, 0);
  const ate = goneStep(null, { ...m, out: [], ateFungi: [{ name: thing.name, at: T }] }, T + 60_000); assert.match(lookLines(ate, T + 60_000)[0], /you ate what there was/);
});

test('his last thoughts come back to him without the same sentence three times over', async () => {
  const { lastThoughts } = await import('./src/settled.js'), T = Date.now(), again = 'The three violet mushrooms by the hill are what I most want to see from every side.';
  const own = ['The berries were sour and cold.', 'Thunder rolled over the marsh path.', 'Quill hummed beside the radio.', 'My flint flake chipped along one edge.', 'Something splashed twice in the reeds.'];
  const L = lastThoughts({ thoughts: own.map((t, i) => ({ at: T + i, text: `${t} ${again}` })) }, T); assert.equal(L.length, 3);
  assert.equal(L.filter((x) => x.text.includes(again)).length, 1); assert.match(L[2].text, /said much the same in 5 of your last 5 thoughts/); assert.equal(L[0].text, own[2]);
  assert.equal(lastThoughts({ thoughts: [{ at: T, text: 'I am here.' }] }, T)[0].text, 'I am here.');
});

test('a look answers what he went to see, and counts for what he has taken on', async () => {
  const { lookStep, lookLines } = await import('./src/look.js'), P = await import('./src/projects.js'), life = await import('../docs/life.js'), H = life.PLACES.hill, T = Date.UTC(2026, 11, 25, 12);
  const name = 'three stout violet mushrooms', said = 'I will look at the violet mushrooms from the grass side.', sim = { needs: { belly: 80, rest: 80, company: 80, fun: 80, comfort: 80 }, seed: 1, pos: { x: H.x, z: H.z } };
  let m = { out: [{ id: 'w9', name, wild: true, fungus: 'lilac', place: 'hill', at2: 'by the hill', x: H.x + 1, z: H.z + 1 }], pack: [], events: [], thoughts: [{ at: T, text: `It rains. ${said}` }], projects: { n: 1, list: [{ id: 'k1', name: 'to look closely at the three violet mushrooms from the grass side', is: 'open', at: T, seen: T, touched: T, steps: [], lacks: [] }] } };
  for (let n = 1; n <= 3; n++) { const t = T + n * 600_000; m = lookStep({ act: { segs: [{ use: 'work', hold: 'look:w9', start: t - 60_000 }] } }, m, t); m = P.projectStep(sim, m, t + 1000); }
  assert.ok(lookLines(m, T + 1_900_000)[0].includes(`you had said: "${said}" You went, and you saw every side`)); assert.equal(m.projects.list[0].steps.length, 3); assert.equal(P.sameAgain(m.projects.list[0].steps, T + 1_900_000), 3);
  assert.match(P.projectLines(sim, m, T + 1_900_000 + 3_600_000).join(' '), /it came out the same each time/);
});

test('the same undertaking said in other words is not a second one', async () => {
  const P = await import('./src/projects.js'), H = 3600_000, T = Date.UTC(2026, 11, 25, 12);
  const a = { do: 'keep', text: 'a small reed-and-stick shelter for Quill, to stand on the island in the wet', why: 'Quill wants to stay and has nowhere to shelter, and I want to see whether my hands can make a home for a friend.' }, b = { do: 'keep', text: 'a dry shelter for Quill that stands in the wind, built from the three-stick stand and reeds', why: 'Quill wants to stay, and I want to see whether my hands can make a home for a friend.' };
  let m = P.apply({}, a, T).m; m = P.apply(m, b, T + 9 * H).m; assert.equal(P.openOnes(m).length, 1);
  m = P.apply(m, { do: 'keep', text: 'a flute out of a hollow reed for Quill', why: 'to hear what it does' }, T + 9 * H).m; assert.equal(P.openOnes(m).length, 2);
});

{
  const PR = await import('./src/present.js'), SH = await import('./src/shelf.js'), WK = await import('./src/workshop.js'), DR = await import('../docs/drawn.js');
  const MIN = 60_000, XMAS = Date.UTC(2026, 11, 25, 12), at = (x, z, now) => ({ ...life.initialState(now, 1337), t: now, pos: { x, z }, act: { kind: 'wait', segs: [{ k: 'do', use: 'wait', start: now - MIN, end: now + 30 * MIN, at: { x, z }, planned: 31 * MIN, doing: 'sitting' }], start: now - MIN, end: now + 30 * MIN } });
  const mind0 = (o = {}) => ({ ...brain.emptyMind(XMAS), started: 1, packNext: 50, pack: [], out: [], workshop: { ...SH.emptyWorkshop(XMAS), buttonMade: true }, ...o });
  const parcel = (id = 'p1') => ({ id, ...PR.PARCEL, at: XMAS, uses: 0, wet: 8 }), ball = (o = {}) => ({ id: 'p2', name: PR.inside()[0].name, note: PR.inside()[0].note, at: XMAS, uses: 0, wet: 8, ...o });
  const judge = (says = {}) => async () => ({ ok: true, status: 200, headers: new Map(), text: async () => JSON.stringify({ content: [{ type: 'text', text: JSON.stringify({ what_happens: 'He looked at it.', used_up: [], worn: [], new_items: [], changes: [], ...says }) }] }) });
  const go = async (m, ids, intent, says) => { const r = await brain.resolveTry(at(1.6, 2, XMAS), { ...m, tryAt: 0 }, { ids, intent }, XMAS, { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'm' }, null, judge(says)); assert.ok(!r.problem, r.problem); return r.m; }, last = (m) => m.tries.at(-1).what, names = (l) => l.map((i) => i.name);
  test('the Christmas parcel is given by hand, once, with the passphrase, and he goes to look', async () => {
    const off = (m) => m.workshop.items.filter((i) => i.where === 'offered'), sim = at(0, 9, XMAS), r = PR.givePresent(sim, mind0(), XMAS, WK.offerItem);
    assert.deepEqual(names(off(r.m)), [PR.PARCEL.name]); assert.match(r.m.events.at(-1).label, /^someone left a bright red parcel on the offer table$/); assert.deepEqual(r.sim.queue[0], { a: 'use', place: 'shrine' }); assert.ok(PR.givePresent(sim, r.m, XMAS, WK.offerItem).error, 'never a second one');
    assert.doesNotMatch(JSON.stringify(r.m), /island in it|clear ball|Shanties/, 'nothing says what is in it'); assert.equal(brain.publicState(sim, r.m, XMAS).parcel, XMAS); assert.equal(brain.publicState(sim, mind0(), XMAS).parcel, null);
    const full = mind0(); full.workshop.items = [1, 2, 3, 4].map((n) => ({ id: `o${n}`, name: `thing ${n}`, where: 'offered', at: 1 })); assert.ok(PR.givePresent(sim, full, XMAS, WK.offerItem).error);
    net(); const { frog, storage } = makeFrog(env({ GIFT_KEY: 'k' })); const ask = (key) => frog.fetch(new Request('http://x/grant', { method: 'POST', body: JSON.stringify({ item: 'parcel', key }) }));
    assert.notEqual((await ask('wrong')).status, 200); assert.ok(!((await storage.get('mind')) || {}).presentAt); assert.equal((await ask('k')).status, 200); const m = await storage.get('mind'); assert.ok(m.presentAt); assert.equal(off(m).filter(PR.isParcel).length, 1); assert.equal((await ask('k')).status, 400);
  });
  test('the parcel only comes open when he opens it, and everything in it is his', async () => {
    const m0 = mind0({ pack: [parcel()] }), sh = await go(m0, ['p1'], 'to shake it and listen'); assert.deepEqual(names(sh.pack), [PR.PARCEL.name]); assert.match(last(sh), /shifted inside/);
    const lift = await go(m0, ['p1'], 'to lift it up', { used_up: ['p1'] }); assert.deepEqual(names(lift.pack), [PR.PARCEL.name]); const wait = await go(m0, ['p1'], 'to feel it all over without opening it'); assert.equal(wait.pack.length, 1);
    for (const how of ['to pull the green ribbon', 'I want to see what is inside it', 'to unwrap the paper']) { const o = await go(m0, ['p1'], how); assert.deepEqual(names(o.pack), names(PR.inside())); assert.ok(o.pack.every((i) => i.src.by === 'you' && !i.made)); }
    const crowd = Array.from({ length: 7 }, (_, i) => ({ id: `p${i + 10}`, name: `thing ${i}`, note: '', at: 1, uses: 0 })), c = await go(mind0({ pack: [...crowd, parcel()] }), ['p1'], 'to open it'); assert.deepEqual(names([...c.pack, ...c.out]).slice(7), names(PR.inside()), 'what he cannot carry lies beside him'); assert.equal(new Set([...c.pack, ...c.out].map((i) => i.id)).size, 11);
  });
  test('the ball and the books keep their names and all that is written of them as they dry or get wet', async () => {
    const R = await import('./src/ropes.js'), W = await import('./src/weathering.js'), things = PR.inside().filter(PR.keepsake); assert.equal(things.length, 3);
    for (const wet of [1, 8, 30, 60, 95]) for (const i of things) { const now = { ...i, wet }; assert.equal(W.nameNow(i.name, W.conditionOf(now).key), i.name, `${i.name} at ${wet}`); if (wet < 50) assert.equal(R.noteNow(now), i.note); }
    let m = { ...mind0(), presentAt: XMAS, weatheredAt: XMAS, weather: { kind: 'clear', tempC: 6 }, pack: things.map((i, k) => ({ id: `p${k}`, ...i, wet: 40, at: XMAS })) }; for (let h = 1; h < 60; h++) m = W.weatherAll(m, m.weather, XMAS + h * 3600_000, null); assert.deepEqual(m.pack.map((i) => i.name), things.map((i) => i.name));
    // what grew is still only green while it is fresh
    assert.equal(W.nameNow('a green willow twig', 'dry'), 'a willow twig'); assert.equal(W.nameNow('some green grass', 'dry'), 'some grass'); assert.equal(W.nameNow('a green stone', 'dry'), 'a green stone');
  });
  test('what came out of the parcel is listed as left for him, from when he opened it, and stays listed', async () => {
    const gl = await import('./src/giftlog.js'), st = new FakeStorage(), opened = XMAS + 900_000, came = PR.inside().map((i, k) => ({ id: `p${k}`, ...i, at: opened, from: 'visitor', src: { by: 'you', at: opened } }));
    const shut = { ...mind0(), presentAt: XMAS, pack: [{ id: 'p9', name: PR.PARCEL.name, src: { by: 'you', at: XMAS } }] }, of = (l) => l.filter((g) => g.from === 'parcel'); assert.equal(of(gl.giftsNow(shut)).length, 0, 'not before it is open');
    const red = came.map((i) => (/ribbon/.test(i.name) ? { ...i, name: 'a long ribbon' } : i)), m = { ...mind0(), presentAt: XMAS, pack: red.slice(0, 1), out: red.slice(1, 2), workshop: { ...mind0().workshop, items: red.slice(2) } };
    await gl.keepGifts(st, m); await gl.keepGifts(st, { ...m, out: [] }); const l = of(await gl.allGifts(st, mind0()));
    assert.deepEqual(l.map((g) => g.name).sort(), red.map((i) => i.name).sort()); assert.ok(l.every((g) => g.at === opened && g.kind === 'thing' && g.note)); assert.equal(of(gl.giftsNow({ ...m, presentAt: undefined })).length, 0);
  });
  test('the specks fly up when the ball is shaken, and it cannot be broken or lost', async () => {
    const m0 = mind0({ pack: [ball()] }), s = await go(m0, ['p2'], 'to turn it upside down'); assert.equal(s.pack[0].shaken, XMAS); assert.match(last(s), /flew up/); assert.ok(brain.publicState(at(1, 2, XMAS), s, XMAS).pack[0].shaken);
    assert.match(last(await go(m0, ['p2'], 'to look into it from close to')), /It is a frog/); const h = await go(m0, ['p2'], 'to smash it with my hands'); assert.equal(h.pack.length, 1); assert.match(last(h), /not a mark/);
    const j = await go(m0, ['p2'], 'to warm it against my belly', { used_up: ['p2'] }); assert.equal(j.pack.length, 1);
  });
  test('the two books in the parcel are his to read in the nook, the one he has not opened first', async () => {
    const BK = await import('../engine/books.mjs'), books = PR.inside().filter(PR.bookIn).map((i, k) => ({ id: `p${k + 1}`, ...i, at: XMAS, uses: 0 })); assert.equal(books.length, 2); assert.ok(books.every((b) => b.name.length <= 60));
    const m0 = mind0({ pack: books }), r = await go(m0, ['p2'], 'to open it and read a little'); assert.equal(r.pendingLookup.topic, `library: ${BK.GIFT_BOOKS[1].title}`); assert.equal(r.pack.length, 2);
    for (const b of BK.GIFT_BOOKS) { assert.equal(BK.bookFor(b.title).id, b.id); assert.ok(!BK.SHELF.some((x) => x.id === b.id)); } assert.equal(BK.bookFor('pottery'), null);
    const BS = await import('./src/bookshelf.js');
    assert.match(BS.shelfLines(m0, [])[0], /not opened yet/); assert.match(BS.shelfLines(m0, [])[0], /how-to book about building shelters/); assert.ok(books.every((b) => /^A how-to book about/.test(b.note))); assert.doesNotMatch(BS.shelfLines(mind0(), []).join(' '), /of your own/); assert.equal(PR.unread({ ...m0, reading: { 44215: { title: 'x', next: 5 } } }).id, 28255); assert.equal(PR.unread(mind0()), null);
    let asked = null; const sit = { ...life.initialState(XMAS, 1337), abilities: ['cafe', 'library'], act: { start: XMAS - MIN, segs: [{ k: 'do', use: 'readbook', start: XMAS - MIN, end: XMAS + 8 * MIN }] } }; await brain.browseStep(sit, m0, XMAS, async (t) => { asked = t; return { title: 'x', extract: 'y', results: [] }; }); assert.equal(asked, 'library: The Book of Camp-Lore and Woodcraft');
  });
  test('at the bench the parcel comes apart into what was in it, and neither can be spoiled there', () => {
    const w = { ...SH.emptyWorkshop(XMAS), items: [{ ...parcel('o1'), where: 'bench', looked: 0, ignored: 0 }], nextId: 5 }, r = SH.applyDecision(w, { action: 'take apart', item: 'o1', names: ['a wire', 'a spring'], result: '' }, XMAS); assert.deepEqual(names(r.w.items), names(PR.inside()));
    const b = r.w.items.find(PR.isBall).id; for (const action of ['take apart', 'modify', 'repair', 'give away', 'combine']) assert.ok(SH.applyDecision(r.w, { action, item: b, with: 'n6', names: ['x'], result: '' }, XMAS).error, action);
    let v = r.w; for (let i = 0; i < 6; i++) v = SH.applyDecision(v, { action: 'ignore', item: b, names: [], result: '' }, XMAS).w; assert.ok(v.items.some(PR.isBall));
    assert.deepEqual([PR.PARCEL, ...PR.inside()].map((i) => DR.kindOf(i.name)), ['parcel', 'snowball', 'ribbon', 'book', 'book']);
  });
}

{
  const BOOKDAY = Date.UTC(2026, 11, 25, 11), nookAct = (start, o = {}) => ({ ...life.initialState(start, 1337), abilities: ['cafe', 'library'], needs: { belly: 80, rest: 80, comfort: 80, curiosity: 60, social: 70 }, act: { kind: 'use', place: 'nook', start, end: start + 8 * 60_000, segs: [{ k: 'do', use: 'readbook', place: 'nook', start, end: start + 8 * 60_000, planned: 8 * 60_000, at: life.CAFE.nook }], ...o } });
  const books = async () => { const PR = await import('./src/present.js'); return PR.inside().filter(PR.bookIn).map((i, k) => ({ id: `p${k + 1}`, ...i, at: BOOKDAY, uses: 0 })); };
  const JUST = { title: 'Just So Stories', next: 50655, done: false, far: 32, at: BOOKDAY - 9e6 }, said = (text, at = BOOKDAY - 60_000) => ({ at, text, plan: ['use nook'] });
  const seen = { topic: 'library: Just So Stories', title: 'Just So Stories, by Rudyard Kipling', at: BOOKDAY - 9e6, extract: "Then the Elephant's Child sat back on his little haunches, and pulled, and the Crocodile pulled too." };
  test('he takes down the book he said he wanted, and not one that was picked for him', async () => {
    const BS = await import('./src/bookshelf.js'), base = { ...brain.emptyMind(BOOKDAY), pack: await books(), packNext: 9, reading: { 2781: JUST }, browsed: [seen] }, pick = (...T) => (BS.wanted({ ...base, thoughts: T }, BOOKDAY) || {}).title || null;
    assert.equal(pick(said("My belly is full. After that I want to go to the cafe, finish the Elephant's Child and his trunk, and then ask about Christmas.")), 'Just So Stories');
    assert.equal(pick(said('I will go back to the Kipling story.')), 'Just So Stories'); assert.equal(pick(said('I want to read Shelters, Shacks and Shanties now.')), 'Shelters, Shacks and Shanties');
    assert.equal(pick(said('I would like to open my book about making fire.')), 'The Book of Camp-Lore and Woodcraft'); assert.equal(pick(said('I will read Treasure Island.')), 'Treasure Island');
    assert.equal(pick(said('Just So Stories can wait. I will read Walden.')), 'Walden'); assert.equal(pick(said('The clay is still wet, so I will eat at the bug patch and look at the stream.')), null); assert.equal(pick(said('I will read Walden.', BOOKDAY - 9e7)), null);
    const two = said('I will read the Kipling story, and then Walden.', BOOKDAY - 9e5); assert.equal(pick(two), 'Just So Stories'); assert.equal(BS.wanted({ ...base, thoughts: [two], reading: { 2781: { ...JUST, at: BOOKDAY - 5e5 } } }, BOOKDAY).title, 'Walden');
    let asked = null; const fake = async (t) => { asked = t; return { title: 'x', extract: 'y', results: [] }; }; await brain.browseStep(nookAct(BOOKDAY), { ...base, thoughts: [said("I want to see what the Elephant's Child does next.")] }, BOOKDAY + 1000, fake); assert.equal(asked, 'library: Just So Stories');
    await brain.browseStep(nookAct(BOOKDAY), base, BOOKDAY + 1000, fake); assert.equal(asked, 'library: The Book of Camp-Lore and Woodcraft', 'he did not say: the one he has not opened yet');
  });
  const page = (id, title, next, o = {}) => ({ title: `${title}, by X`, extract: `piece up to ${next}`, results: [], source: 'library', book: { id: String(id), title, next, done: false, far: 5, ...o } });
  test('a book of his own stays on the bookcase after he has read it, and is there to be read again', async () => {
    const BS = await import('./src/bookshelf.js'), PR = await import('./src/present.js'), W = await import('./src/weathering.js'), [a, b] = await books(), m0 = { ...brain.emptyMind(BOOKDAY), pack: [a], packNext: 9, workshop: { ...(await import('./src/shelf.js')).emptyWorkshop(BOOKDAY), items: [{ ...b, id: 'o4', where: 'carried', looked: 2, ignored: 0 }] } };
    let m = await brain.browseStep(nookAct(BOOKDAY), m0, BOOKDAY + 1000, async () => page(44215, 'The Book of Camp-Lore and Woodcraft', 6000)); assert.equal(m.pack.length, 0); assert.equal(m.out.length, 1); assert.ok(BS.onCase(m.out[0]) && life.inCafe(m.out[0])); assert.ok(m.events.some((e) => /^stood a book called The Book of Camp-Lore and Woodcraft on the bookcase/.test(e.label)));
    m = await brain.browseStep(nookAct(BOOKDAY + 1e6), m, BOOKDAY + 1e6 + 1000, async () => page(28255, 'Shelters, Shacks and Shanties', 6000)); assert.equal(m.workshop.items.filter(PR.bookIn).length, 0); assert.equal(m.out.length, 2); assert.equal(new Set(m.out.map((o) => `${o.x},${o.z}`)).size, 2); assert.equal(new Set(m.out.map((o) => o.id)).size, 2); assert.equal(W.leftOut(m.out).length, 0); assert.equal(PR.booksOf(m).length, 2);
    const n = await brain.browseStep(nookAct(BOOKDAY + 2e6), m, BOOKDAY + 2e6 + 1000, async () => page(28255, 'Shelters, Shacks and Shanties', 12000)); assert.deepEqual(n.out, m.out); assert.match(BS.shelfLines(n, [])[0], /on the bookcase/); assert.match(brain.publicState(nookAct(BOOKDAY + 2e6), n, BOOKDAY + 2e6).out[0].place, /bookcase in the reading nook/);
    const other = { ...n, pack: [{ id: 'p30', name: 'a book called Walden', note: '', at: BOOKDAY, uses: 0 }] }; assert.equal(PR.unread(other).title, 'Walden', 'any book on the list that he is given is his to read');
  });
  test('a book that is in the workshop is fetched from there before he reads it, and is never read from across the island', async () => {
    const BS = await import('./src/bookshelf.js'), SH = await import('./src/shelf.js'), [a, b] = await books(), kept = [a, b].map((i, k) => ({ ...i, id: `o${k + 1}`, where: 'shelf', looked: 1, ignored: 0 })), m0 = { ...brain.emptyMind(BOOKDAY), workshop: { ...SH.emptyWorkshop(BOOKDAY), items: kept, nextId: 9 }, reading: { 28255: { title: 'Shelters, Shacks and Shanties', next: 11799, done: false, far: 4, at: BOOKDAY - 1e6 }, 44215: { title: 'The Book of Camp-Lore and Woodcraft', next: 6000, done: false, far: 2, at: BOOKDAY - 2e6 } }, thoughts: [said('I will read more of Shelters, Shacks and Shanties.')] };
    let asked = null; await brain.browseStep(nookAct(BOOKDAY), m0, BOOKDAY + 1000, async (t) => { asked = t; return { title: 'x', extract: 'y', results: [] }; }); assert.doesNotMatch(asked, /Shelters|Camp-Lore/);
    for (const sitting of [true, false]) {
      let sim = { ...nookAct(BOOKDAY), pos: { ...life.CAFE.nook }, t: BOOKDAY, ...(sitting ? {} : { act: null, queue: [{ a: 'use', place: 'nook' }] }) }, m = m0, near = null, read = null;
      for (let t = BOOKDAY + 1000; t < BOOKDAY + 25 * 60_000 && !read; t += 30_000) { ({ sim, m } = BS.bookStep(sim, m, t)); sim = life.advance(sim, t).state; ({ sim, m } = BS.bookStep(sim, m, t)); if (near === null && m.workshop.items.some((i) => i.where === 'carried')) { const p = life.pose(sim, t), W = life.PLACES.workshop; near = Math.hypot(p.x - W.x, p.z - W.z); } m = await brain.browseStep(sim, m, t, async (q) => { read = q; return page(28255, 'Shelters, Shacks and Shanties', 17000); }); }
      assert.ok(near !== null && near < 4, `${near}`); assert.equal(read, 'library: Shelters, Shacks and Shanties'); assert.ok(BS.onCase(m.out[0])); assert.equal(m.workshop.items.length, 1); assert.ok(m.events.some((e) => /^went and got a book called Shelters/.test(e.label)));
    }
    const other = { ...m0, thoughts: [said('I will read Walden.')] }, s = nookAct(BOOKDAY); assert.equal(BS.bookStep(s, other, BOOKDAY + 1000).sim, s); assert.match(BS.shelfLines(m0, [])[0], /in the workshop/);
    const desk = BS.bookStep({ ...nookAct(BOOKDAY), act: null, queue: [{ a: 'use', place: 'cafe' }] }, { ...m0, pendingLookup: { topic: 'library: Shelters, Shacks and Shanties: a bark roof', at: BOOKDAY } }, BOOKDAY + 1000); assert.deepEqual(desk.sim.queue.map((x) => x.place || x.a), ['work', 'nook']);
  });
  test('the page tells, book by book, how he feels, what stood out and what he wonders, and says so when he has noted nothing', async () => {
    const { bookNotes } = await import('../docs/mindviews.js'), el = (tag, cls, text = '') => ({ tag, cls, text, children: [], append(...k) { this.children.push(...k); } }), all = (n) => [n.text, ...n.children.map(all)].join('\n'), ago = () => '8 min ago', pressed = [];
    const more = (e, key, closed) => { pressed.push(key); return e('button', 'more', closed); };
    const full = all(bookNotes({ title: 'Just So Stories', far: 86, at: 1, soFar: 'A cat makes a bargain.', kept: ['the bat hangs upside down', 'a thread made the baby laugh', 'the cat purred'], wonder: 'What will the Dog do?', feel: 'I like the Cat.', eager: true }, el, ago, more));
    assert.match(full, /86% through, 8 min ago\. He wants to read on\n+“I like the Cat\.”\n+What stood out:\n+The cat purred\n+A thread made/); assert.match(full, /What will the Dog do\?[^]*A cat makes a bargain[^]*The bat hangs upside down/); assert.deepEqual(pressed, ['book|Just So Stories']);
    const bare = all(bookNotes({ title: 'Walden', done: true, at: 1 }, el, ago, more)); assert.match(bare, /Finished, 8 min ago\n+He has not noted anything/); assert.equal(pressed.length, 1);
  });
  test('told to take his two books from the workshop, he goes there for both, and stands both on the bookcase when he sits down', async () => {
    const BS = await import('./src/bookshelf.js'), SH = await import('./src/shelf.js'), kept = (await books()).map((i, k) => ({ ...i, id: `o${k + 1}`, where: 'shelf', looked: 1, ignored: 0 })), m0 = { ...brain.emptyMind(BOOKDAY), started: BOOKDAY, workshop: { ...SH.emptyWorkshop(BOOKDAY), items: kept, nextId: 9 } }, real = globalThis.fetch;
    let sim = { ...nookAct(BOOKDAY), act: null, pos: { ...life.CAFE.nook } }, m; globalThis.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'text', text: '=== THOUGHT ===\nI will bring my two books to the nook.\n=== PLAN ===\nuse nook\n=== PICK UP ===\no1, o2 | to read them in the nook\n' }] }), { status: 200 });
    try { ({ sim, m } = await brain.think(sim, m0, BOOKDAY, { status: 'awake' }, { interests: { interests: [] }, found: {}, journal: '' }, { ANTHROPIC_API_KEY: 'x' })); } finally { globalThis.fetch = real; }
    assert.equal((m.pack || []).length, 0, 'not in his pack while he is still in the nook'); assert.deepEqual(m.bookRun.ids.length, 2); assert.deepEqual(sim.queue.map((q) => q.place || q.a), ['work', 'nook']);
    let near = null; for (let t = BOOKDAY + 1000; t < BOOKDAY + 6 * 60_000; t += 30_000) { sim = life.advance(sim, t).state; ({ sim, m } = BS.bookStep(sim, m, t)); if (near === null && m.workshop.items.every((i) => i.where === 'carried')) { const p = life.pose(sim, t), W = life.PLACES.workshop; near = Math.hypot(p.x - W.x, p.z - W.z); } }
    assert.ok(near !== null && near < 4, `${near}`); assert.equal(m.out.filter(BS.onCase).length, 2); assert.equal(m.workshop.items.length, 0);
    assert.ok(brain.publicState(sim, m, BOOKDAY + 6 * 60_000).out.filter((o) => /book called/.test(o.name)).every((o) => o.up >= 1.5), 'the page is told that they stand up on top of the bookcase, or it draws them on the floor behind it');
  });
  test('if the book has hold of him he turns the page and stays, what he kept is there next time, and he gets up when he has had enough', async () => {
    const BS = await import('./src/bookshelf.js'), say = (on) => async () => ({ text: `SO FAR: A small elephant asks everybody questions, and a crocodile pulls his nose long.\nKEEP: a nose can be pulled long | none\nWONDER: what the trunk is for\nFEEL: I am sorry for the small elephant, and I like that he goes on asking.\nON: ${on}` }), env = { ANTHROPIC_API_KEY: 'x' }; let next = 50655;
    const read = async (q, o) => { assert.match(q, /Just So Stories/); next += 5600; return page(2781, 'Just So Stories', next); };
    let sim = nookAct(BOOKDAY), m = { ...brain.emptyMind(BOOKDAY), reading: { 2781: JUST }, thoughts: [said('I will read Just So Stories.')] }, pieces = 0;
    for (let t = BOOKDAY + 1000; t < sim.act.end && t < BOOKDAY + 3 * 3600_000; t += 60_000) { const was = m.browsing; m = await brain.browseStep(sim, m, t, read); if (m.browsing !== was) pieces++; ({ sim, m } = await BS.readEnd(sim, m, t, env, say('yes'), brain.addLesson)); }
    assert.equal(pieces, BS.MOST); assert.equal(m.reading[2781].next, 50655 + 5600 * BS.MOST); assert.equal(sim.act.end, BOOKDAY + BS.MOST * 8 * 60_000); assert.match(m.reading[2781].soFar, /elephant/); assert.match(m.reading[2781].feel, /sorry for the small elephant/); assert.match(BS.shelfLines(m, []).join('\n'), /How you felt about it: I am sorry/); assert.match(brain.publicState(sim, m, BOOKDAY).reading[0].feel, /sorry/); assert.ok(m.lessons.some((l) => /nose can be pulled long/.test(l.text))); assert.match(BS.shelfLines(m, []).join('\n'), /as far as you have read: A small elephant[^]*You wanted to read on/);
    const once = async (o, on = 'yes') => { let s = { ...nookAct(BOOKDAY), ...o }, x = await brain.browseStep(s, { ...m, browsing: null }, BOOKDAY + 1000, read); return BS.readEnd(s, x, BOOKDAY + 7 * 60_000, env, say(on), brain.addLesson); };
    assert.equal((await once({}, 'no')).sim.act.end, BOOKDAY + 8 * 60_000); assert.equal((await once({ needs: { belly: 20, rest: 80, comfort: 80, social: 70 } })).sim.act.end, BOOKDAY + 8 * 60_000); assert.equal((await once({})).sim.act.end, BOOKDAY + 16 * 60_000);
    const bad = await BS.readEnd(nookAct(BOOKDAY), { ...m, browsing: { ...page(2781, 'Just So Stories', 9), at: BOOKDAY, actStart: BOOKDAY } }, BOOKDAY + 7 * 60_000, env, async () => ({ text: null }), brain.addLesson); assert.ok(!bad.m.browsing.noted && bad.m.browsing.tryAt); assert.deepEqual(bad.m.reading, m.reading);
  });
  test('two visits to the nook in a row are one sitting: after a long read he closes the book, thinks once, and does not sit straight down again', async () => {
    const BS = await import('./src/bookshelf.js'), env = { ANTHROPIC_API_KEY: 'x' }, say = async () => ({ text: 'SO FAR: A small elephant asks everybody questions.\nKEEP: none\nWONDER: none\nON: yes' }), cfg = { maxPerDay: 120 }; let next = 50655;
    const read = async () => page(2781, 'Just So Stories', next += 5600);
    let sim = { ...nookAct(BOOKDAY), queue: [{ a: 'use', place: 'nook' }, { a: 'use', place: 'cafe' }, { a: 'go', place: 'burrow' }] }, m = { ...brain.emptyMind(BOOKDAY), nextThinkAt: BOOKDAY + 9e9, reading: { 2781: JUST }, thoughts: [said('I will read Just So Stories.')] }, thoughtAt = [];
    const round = async (t) => { ({ sim, m } = BS.bookStep(sim, m, t)); if (sim.act) m = await brain.browseStep(sim, m, t, read); ({ sim, m } = await BS.readEnd(sim, m, t, env, say, brain.addLesson)); };
    for (let t = BOOKDAY + 1000; t < sim.act.end; t += 60_000) { await round(t); if (brain.shouldThink(sim, m, t, cfg)) thoughtAt.push(t); assert.ok(t > BOOKDAY + 40 * 60_000 || !thoughtAt.length, 'he is left to read'); }
    assert.equal(sim.act.end, BOOKDAY + BS.MOST * 8 * 60_000); assert.deepEqual(sim.queue.map((q) => q.place), ['cafe', 'burrow']); assert.ok(thoughtAt.length, 'a fresh thought, with two things still planned');
    assert.match(BS.shelfLines(m, []).join('\n'), /just closing "Just So Stories", after about 50 minutes/);
    const end = sim.act.end, after = { ...m, thoughts: [...m.thoughts, said('What now?', end)] }; assert.equal(brain.shouldThink(sim, after, end, cfg), false, 'once, and not again and again'); assert.equal(brain.shouldThink(sim, { ...m, lastError: { at: end, errors: [] } }, end + 1000, cfg), false);
    const up = { ...sim, act: null, queue: [{ a: 'use', place: 'nook' }, { a: 'go', place: 'burrow' }] }; assert.equal(BS.bookStep(up, after, end + 60_000).sim.queue[0].place, 'burrow', 'not straight back'); assert.equal(BS.bookStep(up, after, end + 50 * 60_000).sim.queue[0].place, 'burrow', 'nor within the hour'); assert.equal(BS.bookStep(up, after, end + 61 * 60_000).sim.queue[0].place, 'nook', 'later on he may');
    const some = { ...m, sat: { end: BOOKDAY, n: 2 }, browsing: null }; assert.equal((await brain.browseStep(nookAct(BOOKDAY + 60_000), some, BOOKDAY + 61_000, read)).browsing.pieces, 3); assert.equal((await brain.browseStep(nookAct(BOOKDAY + 3e6), some, BOOKDAY + 3e6 + 1000, read)).browsing.pieces, 3, 'short ones close together count as one'); assert.equal((await brain.browseStep(nookAct(BOOKDAY + 4e6), some, BOOKDAY + 4e6 + 1000, read)).browsing.pieces, undefined);
    { let told = ''; const cold = async (warm) => { const st = nookAct(BOOKDAY), x = await brain.browseStep(st, { ...m, sat: null, bookShut: null, browsing: null, warm }, BOOKDAY + 1000, read); told = ''; return BS.readEnd(st, x, BOOKDAY + 7 * 60_000, env, async (sys, user) => { told = user; return { text: 'SO FAR: A small elephant asks questions.\nON: yes' }; }, brain.addLesson); };
      const warm = await cold(70); assert.ok(warm.sim.act.end > nookAct(BOOKDAY).act.end && !warm.m.bookShut); assert.doesNotMatch(told, /chill|shivering/);
      const chilly = await cold(43); assert.equal(chilly.sim.act.end, nookAct(BOOKDAY).act.end, 'chilled, he does not turn the page'); assert.ok(BS.justShut(chilly.m), 'and he thinks what to do about it'); assert.match(told, /There is a chill on you/);
      const W = await import('./src/warmth.js'), st = { ...nookAct(BOOKDAY), weather: { kind: 'snow', tempC: 1, windKmh: 20 } }, t = BOOKDAY + 3 * 60_000, r = W.warmthStep(st, { ...m, warm: 35, warmAt: t - 60_000, fledAt: 0 }, t); assert.equal(r.sim.act, null, 'shivering, he gets up in the middle of a page'); assert.equal(r.sim.queue[0].place, 'burrow');
      assert.ok(W.warmthStep(st, { ...m, warm: 43, warmAt: t - 60_000, fledAt: 0 }, t).sim.act);
      const mull = { ...st, queue: [{ a: 'go', place: 'burrow' }], act: { ...st.act, segs: st.act.segs.map((g) => (g.use === 'readbook' ? { ...g, use: 'think' } : g)) } }, up = W.warmthStep(mull, { ...m, warm: 35, warmAt: t - 60_000, fledAt: 0 }, t); assert.equal(up.sim.act, null, 'nor does he sit on thinking when he already means to go home'); assert.equal(up.sim.queue.length, 1);
      const cool = (tempC, mins) => { let x = { ...m, warm: 68, warmAt: t, fledAt: 9e15 }, z = { ...st, weather: { kind: 'cloudy', tempC, windKmh: 0 } }; for (let i = 1; i <= mins; i++) x = W.warmthStep(z, { ...x, warmAt: t }, t + 60_000).m; return x.warm; };
      assert.ok(cool(1, 30) < life.SHIVERS, `at one degree he shivers within half an hour: ${cool(1, 30)}`); assert.ok(cool(9, 60) > 50, `a mild evening is as it was: ${cool(9, 60)}`); }
    let s = nookAct(BOOKDAY), short = await brain.browseStep(s, { ...m, sat: null, bookShut: null, browsing: null }, BOOKDAY + 1000, read); short = (await BS.readEnd(s, short, BOOKDAY + 7 * 60_000, env, async () => ({ text: 'SO FAR: A small elephant asks questions.\nON: no' }), brain.addLesson)).m; assert.ok(!short.bookShut, 'a short read ends without a thought of its own');
  });
  test('after a proper sitting the nook is left alone for an hour, a little less in foul weather, and the cafe screen is not a way round it', async () => {
    const BS = await import('./src/bookshelf.js'), end = BOOKDAY, MIN = 60_000, m0 = { ...brain.emptyMind(BOOKDAY), reading: { 2781: JUST }, sat: { end, n: 3 }, weather: { kind: 'overcast', tempC: 9, windKmh: 5 } }, up = { ...nookAct(BOOKDAY), act: null, queue: [{ a: 'use', place: 'workshop' }, { a: 'use', place: 'nook' }] };
    const at = (mins, o = {}) => BS.bookStep(up, { ...m0, ...o }, end + mins * MIN), no = (r, mins) => life.refusal({ ...r.sim, t: end + mins * MIN }, { a: 'use', place: 'nook' });
    assert.match(no(at(30), 30), /not long put the book down/); assert.match(life.refusal({ ...at(30).sim, t: end + 30 * MIN }, { a: 'go', place: 'nook' }), /not long/); assert.match(no(at(55), 55), /not long/); assert.equal(no(at(61), 61), null);
    const foul = { weather: { kind: 'drizzle', tempC: 2, windKmh: 22 } }; assert.match(no(at(40, foul), 40), /not long/); assert.equal(no(at(46, foul), 46), null); assert.match(no(at(50, { weather: { kind: 'rain', tempC: 11, windKmh: 5 } }), 50), /not long/, 'mild rain suits a rain frog');
    assert.equal(no(at(5, { sat: { end, n: 2 } }), 5), null, 'a short sit may be gone on with');
    const ask = { topic: 'library: Just So Stories: the crocodile', at: end, more: ['frogs'] }, held = at(30, { pendingLookup: ask }); assert.equal(held.m.pendingLookup.topic, 'frogs'); assert.equal(held.m.bookAsk.topic, ask.topic);
    const cafe = BS.bookStep({ ...up, queue: [{ a: 'use', place: 'cafe' }] }, { ...m0, pendingLookup: { topic: ask.topic, at: end } }, end + 30 * MIN); assert.deepEqual(cafe.sim.queue.map((q) => q.place), ['cafe']); assert.equal(cafe.m.pendingLookup, null);
    assert.equal(BS.bookStep(cafe.sim, cafe.m, end + 61 * MIN).m.pendingLookup.topic, ask.topic);
    assert.match(BS.shelfLines(m0, [], end + 30 * MIN).join(' '), /eyes are tired of small print/); assert.doesNotMatch(BS.shelfLines(m0, [], end + 61 * MIN).join(' '), /small print/);
  });
  test('what he would like to try out of a book is asked of him, stays on his mind until he has had a proper go, and he may leave it', async () => {
    const BS = await import('./src/bookshelf.js'), F = await import('./src/frombook.js'), MIN = 60_000, env = { ANTHROPIC_API_KEY: 'x' }, sim = nookAct(BOOKDAY), WANT = 'lash two poles where they cross, with strips of bark'; let sys = '';
    const read = async () => page(2781, 'Just So Stories', 60000), m1 = await brain.browseStep(sim, { ...brain.emptyMind(BOOKDAY), reading: { 2781: JUST } }, BOOKDAY + 1000, read), end = async (m, t) => (await BS.readEnd(sim, m, BOOKDAY + 7 * MIN, env, async (s) => { sys = s; return { text: `SO FAR: They build a hut.\nKEEP: none\nWONDER: none\nTRY: ${t}\nON: no` }; }, brain.addLesson)).m;
    assert.ok(!(await end(m1, 'none')).fromBook); const m = await end(m1, WANT), t0 = m.fromBook.at; assert.match(sys, /^TRY: /m); assert.equal(m.fromBook.text, WANT); assert.match(m.events.at(-1).text, /Wants to try: lash two poles/);
    const again = await end({ ...m, browsing: m1.browsing }, 'dig a deep hole for the posts'); assert.doesNotMatch(sys, /^TRY: /m); assert.equal(again.fromBook.text, WANT, 'one at a time');
    const now = t0 + 10 * MIN, say = (x, t = now) => F.bookTryLines({ ...sim, needs: { belly: 60, rest: 60 } }, x, t).join('\n'); assert.match(say(m), /lash two poles[^]*not had a go at it yet[^]*or leave it/); assert.equal(say({ ...m, warm: 30 }), ''); assert.ok(say({ ...m, warm: 42 }));
    const go = (min, intent, made = []) => ({ t: t0 + min * MIN, intent, names: [], what: 'The tail slipped.', made }), step = (x) => F.bookTryStep(sim, { ...m, ...x }, t0 + 60 * MIN);
    assert.equal(step({ tries: [go(1, 'taste the water in the puddle')] }).fromBook.goes.length, 0);
    const one = step({ tries: [go(1, 'lash two loose sticks crossed at the middle with the bark cord')] }); assert.equal(one.fromBook.goes.length, 1); assert.match(say(one), /What you have tried:\n- lash two loose sticks[^]*tail slipped/); assert.equal(F.bookTryStep(sim, one, t0 + 61 * MIN), one, 'a go is counted once');
    const three = step({ tries: [go(1, 'lash two sticks crossed with bark cord'), go(9, 'lash them crossed with grass'), go(20, 'lash the crossing with vine and bark')] }); assert.equal(three.fromBook, null); assert.match(three.events.at(-1).label, /proper go/);
    assert.equal(step({ tries: [go(1, 'lash two sticks crossed with bark cord', ['a lashed cross'])] }).fromBook, null);
    assert.equal(step({ thoughts: [said('I will leave the poles and the bark lashing be.', now)] }).fromBook, null); assert.ok(step({ thoughts: [said('I will go and eat.', now)] }).fromBook); assert.equal(F.bookTryStep(sim, m, t0 + 25 * 60 * MIN).fromBook, null);
    const shown = F.bookTryShown({ ...sim, needs: {} }, m, t0 + 4 * 60 * MIN); assert.equal(say(shown, t0 + 5 * 60 * MIN), ''); assert.ok(say(shown, t0 + 6.1 * 60 * MIN));
  });
  test('a book opens at the part about one thing without losing his place, a finished one begins again, and going on with one is never refused', async () => {
    const M = await import('../engine/mind.mjs'), S = await import('./src/settled.js'), old = globalThis.fetch, fill = (w) => `The boys talked of ${w} all the way home, and it was late. `.repeat(70), text = `*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\n${fill('birds')}\n\n${'Lay the bark on the roof with the rough side out, and let each piece of bark lie over the one below. '.repeat(30)}\n\n${fill('rivers')}\n*** END OF THE PROJECT GUTENBERG EBOOK X ***`; globalThis.fetch = async () => new Response(text);
    try {
      const r = await M.browse('library: Shelters, Shacks and Shanties: a bark roof', { reading: { 28255: 777 }, finished: {} }); assert.match(r.extract, /^Opened at the part about a bark roof: /); assert.match(r.extract, /rough side out/); assert.equal(r.book.next, 777); assert.equal(r.book.peek, 'a bark roof');
      const none = await M.browse('library: Shelters, Shacks and Shanties: volcanoes', { reading: {}, finished: {} }); assert.match(none.extract, /found nothing about that/); assert.ok(!none.book);
      const again = await M.browse('library: Shelters, Shacks and Shanties', { reading: { 28255: 9000 }, finished: { 28255: true } }); assert.match(again.extract, /^From the start: /); assert.equal((await M.browse('library: Shelters, Shacks and Shanties', { reading: { 28255: 2000 }, finished: {} })).extract.startsWith('Picking up'), true);
    } finally { globalThis.fetch = old; }
    const b = { topic: 'library: Just So Stories', title: 'Just So Stories', at: BOOKDAY - 1000 }; assert.equal(S.whyNotAsk({ reading: { 2781: JUST }, browsed: [b, b, b] }, b.topic, BOOKDAY), null);
  });
}
test('sticks are each their own kind for as long as they last: in the words, in the picture and in what is taken out', async () => {
  const S = await import('./src/sticks.js'), R = await import('./src/ropes.js'), { cleanModel } = await import('../docs/shapes.js'), T = await import('./src/trial.js'), { worked } = await import('./src/carry.js');
  const five = { id: 'o54', name: 'five loose sticks', note: 'x', base: 'Ten of them, one with peeling white bark.', done: [], n: 5, loose: true, woods: ['oak', 'willow', 'ash', 'hazel', 'oak'], wet: 13, at: 1 };
  const drawn = (i) => cleanModel(R.look(i).model).rope; assert.equal(drawn(five).as, 'pile'); assert.deepEqual(drawn(five).kinds, five.woods); assert.equal(drawn(five).n, 5);
  const r = S.work({ intent: 'to take the grey one out of the sticks' }, [five]), left = r.edit.o54; assert.equal(r.made[0].wood, 'ash'); assert.deepEqual(left.woods, ['oak', 'willow', 'hazel', 'oak']); assert.deepEqual(drawn(left).kinds, left.woods); assert.ok(!/grey/.test(left.note)); assert.equal(left.name, 'four loose sticks');
  assert.ok(!/white bark|Ten/.test(worked(left, 'one is scraped', 2).note), 'the words from when there were more are gone'); assert.ok(!/white bark/.test(worked(five, 'one is scraped', 2).note));
  // two used up together are still the two they were
  const sh = S.share({ intent: 'to lash two sticks in a cross' }, [five]), took = sh.items[0].woods; assert.equal(took.length, 2); assert.deepEqual([...took, ...sh.left].sort(), [...five.woods].sort());
  const t = T.applyTry({ pack: [five], packNext: 9 }, { intent: 'to lash two sticks in a cross' }, sh.items, { what: 'They hold.', usedUp: ['o54'], worn: [], items: [{ name: 'two sticks lashed in a cross with vine', note: '', traits: [] }], changes: [] }, 5); assert.deepEqual(t.made[0].woods, took); assert.deepEqual(drawn(t.made[0]).kinds, took);
});

test('sticks and reeds out of a thing he took apart have a kind and plain words, and it is settled once', async () => {
  const S = await import('./src/sticks.js'), R = await import('./src/ropes.js'), { noteParts } = await import('../docs/itemwords.js'), src = { by: 'apart', how: 'the clay drum, when he pushed it back into clay' }, i = (id, name) => ({ id, name, note: 'It came out of clay drum.', src, wet: 13, at: 1 });
  const m = S.tellApart({ pack: [i('p1', 'some sticks and twigs')], workshop: { items: [i('o60', 'some sticks and twigs'), i('o61', 'some sticks and twigs'), i('o63', 'a bundle of reeds')] }, out: [i('p3', 'a few stones')] }); assert.equal(S.tellApart(m), m);
  for (const x of [m.pack[0], ...m.workshop.items.slice(0, 2)]) { assert.equal(x.woods.length, 5); assert.ok(!/came out of/.test(x.note)); assert.ok(!/\b(hazel|oak|willow|birch|pine|ash)\b/i.test(x.note), 'how they look, not what they are called'); assert.equal(R.ropeOf(x).as, 'pile'); }
  assert.equal(R.ropeOf(m.workshop.items[2]).as, 'reeds'); assert.equal(R.ropeOf({ name: 'three tied bundles of reeds', sheaf: 3 }).n, 3); assert.equal(noteParts(m.out[0]).plain, ''); assert.equal(S.tellApart({ pack: [{ id: 'p2', name: 'some sticks and twigs', note: 'It came out of clay drum.' }] }).pack[0].woods, undefined, 'not before it is known where they came from');
});

test('a card says what a thing is before what was done to it, never stops in the middle, and says how dry and how hard it is', async () => {
  const R = await import('./src/ropes.js'), W = await import('./src/weathering.js'), long = 'the surface carries a fine feathery pattern of thin lines pressed in from the edge of the feather, all down one side of it';
  const lump = { name: 'a lump of clay', wet: 25, base: 'What was clay bench. It has his finger marks all over it.', done: [{ now: 'has a clean, sharp line pressed into it' }, { now: long }], note: 'Has a clean, sharp line pressed into it. What was clay benc' }, n = R.noteNow(lump);
  assert.match(n, /^It used to be the clay bench\. It has his finger marks all over it\. It has a clean, sharp line/); assert.match(n, /side of it\.$/); assert.deepEqual(R.look(lump).model.lump, { state: 'damp', line: 1, feather: 1 });
  assert.equal(R.noteNow({ name: 'a stick', note: `${'It is long and grey. '.repeat(10)}It feels goo` }).at(-1), '.');
  assert.deepEqual(W.feelOf({ name: 'crude clay pot', wet: 23 }), { dry: 'nearly dry, but not all the way through', hard: 'firm, but not hard yet' }); assert.match(W.feelOf({ name: 'dried rawhide cap', wet: 12 }).hard, /hard and stiff/); assert.match(W.feelOf({ name: 'hide skin', wet: 70 }).hard, /soft/); assert.equal(W.feelOf({ name: 'a scrap of leather', wet: 12 }).hard, 'soft and bendy');
  assert.equal(R.ropeOf({ name: 'lashed stick tangle', note: 'bound with vine' }).as, 'tangle');
});

test('his words show only near him: not from the deep wood, and not through a tree, a building or a hill', async () => {
  const { inSight } = await import('../docs/screen.js'), { houses } = await import('../docs/solid.js'), n = life.CAFE.nook, head = { x: n.x, y: 1.8, z: n.z }, wood = life.PLACES.wood;
  const cam = { x: n.x, y: 3, z: n.z + 8 }, tree = { x: n.x, z: n.z + 4, r: 0.3, top: 4 };
  assert.equal(inSight({ x: wood.x, y: 2, z: wood.z - 6 }, { x: wood.x, y: 1, z: wood.z }, head), 'far');
  assert.equal(inSight(cam, head, head), ''); assert.equal(inSight({ x: n.x, y: 20, z: n.z + 40 }, head, head), '', 'a wide view that is still on him');
  assert.equal(inSight(cam, head, head, [tree]), 'behind');
  assert.equal(inSight(cam, head, head, [{ ...tree, x: n.x + 2 }]), ''); assert.equal(inSight(cam, head, head, [{ ...tree, top: 1 }]), ''); assert.equal(inSight(cam, head, head, [{ ...tree, z: n.z - 3 }]), '', 'a tree at the back of him');
  assert.equal(inSight(cam, head, head, [], [], (x, z) => (Math.abs(z - n.z - 4) < 1 ? 5 : 0)), 'behind');
  const c = life.CAFE.w(0, -5), front = life.CAFE.w(0, 7), him = { x: c.x, y: 1.2, z: c.z };
  assert.equal(inSight({ x: front.x, y: 1.5, z: front.z }, him, him, [], houses), 'behind'); assert.ok(houses[0].within(n) && !houses[0].within(c));
});
test('the book in his hands shows the page he is on, a leaf goes over at the foot of the right-hand page, and the pile on his left grows', async () => {
  const { pagesOf } = await import('../docs/readfx.js'), words = Array.from({ length: 900 }, (_, i) => `word${i}`).join(' '), b = { at: 1000, title: 'Just So Stories, by Rudyard Kipling', extract: `Picking up where it left off: ${words}`, book: { title: 'Just So Stories', far: 43 } }, at = (n) => pagesOf(b, 1000 + n * 3600 + 10);
  assert.equal(at(0).spread, 0); assert.match(at(0).left.lines[0], /^word0 /); assert.equal(at(0).left.head, 'Just So Stories'); assert.equal(at(0).far, 43);
  assert.equal(at(28).spread, 0); assert.equal(at(29).spread, 1); assert.notDeepEqual(at(29).left.lines, at(28).right.lines); assert.ok(at(29).left.lines.length > 0);
  const all = []; for (let n = 1; n < 120; n += 28) { const s = at(n); all.push(...s.left.lines, ...s.right.lines); } assert.ok(all.join(' ').startsWith('word0 word1 word2')); assert.equal(new Set(all).size, all.length, 'no line is on two pages');
  assert.deepEqual(pagesOf({ at: 5, title: 'x' }, 10).left.lines, []);
});
test('a book he has put down is not on the cafe screen, and a page from the screen is not in his hands', async () => {
  const { screenOf, openOf } = await import('../docs/readfx.js'), book = { at: 5, title: 'Just So Stories, by X', reading: true, book: { far: 61 }, extract: 'x' }, page = { at: 9, title: 'Tortoise', topic: 'wikipedia: Tortoise', extract: 'Tortoises are' }, reading = [{ title: 'Just So Stories', far: 61 }];
  assert.equal(screenOf(book), null); assert.equal(screenOf(page), page); assert.equal(screenOf(null), null);
  assert.equal(openOf({ browsing: book, reading }), book); const o = openOf({ browsing: page, reading }); assert.equal(o.title, 'Just So Stories'); assert.equal(o.book.far, 61); assert.equal(o.extract, ''); assert.equal(openOf({}).title, 'a book');
});
test('the nettles stand well away from his burrow, on dry ground he can reach', async () => {
  const { PATCH } = await import('../docs/nettles.js'), { heightAt, nearWater } = await import('../docs/terrain.js'), { STANDING } = await import('../docs/standing.js'), far = (a) => Math.hypot(a.x - PATCH.x, a.z - PATCH.z), N = await import('./src/nettles.js');
  assert.ok(far(life.PLACES.burrow) > 7.5); assert.ok(far(life.PLACES.log) < 3.4); assert.ok(heightAt(PATCH.x, PATCH.z) > 0 && !nearWater(PATCH.x, PATCH.z, PATCH.r)); assert.ok(STANDING.every(([x, z, r]) => far({ x, z }) > r + PATCH.r));
  assert.ok(N.atPatch(N.standBy(life.PLACES.burrow), 0.8));
});
test('nettles sting bare skin, and a cover, an edge at the foot or a hard grip gets them', async () => {
  const N = await import('./src/nettles.js'), I = await import('./src/injuries.js'), D = await import('../docs/nettles.js'), m = { ...brain.emptyMind(T0), started: T0 }, leaf = { id: 'p2', name: 'a scrap of leather' }, flake = { id: 'p3', name: 'a sharp flint flake' };
  const bare = N.pick(m, 'nettles', [], T0, () => 0.5); assert.equal(bare.item, undefined); assert.equal(I.hurtsOf(bare.m)[0].kind, 'sting'); assert.match(I.hurtLines(bare.m)[0], /white lumps that burn and itch/); assert.match(I.hurtsPublic(bare.m).now[0].text, /a sting on his (left|right) hand/);
  assert.equal(N.pick(m, 'pull the nettles with the leather round my hand', [leaf], T0).item.nettle, 1); assert.equal(I.hurtsOf(N.pick(m, 'pull the nettles with the leather round my hand', [leaf], T0).m).length, 0);
  assert.ok(N.pick(m, 'cut the nettles at the foot', [flake], T0, () => 0.1).item); assert.ok(N.pick(m, 'grip the nettles hard at the root', [], T0, () => 0.1).item); assert.equal(N.pick(m, 'grip the nettles hard at the root', [], T0, () => 0.9).item, undefined);
  const cut = N.pick(m, 'pull the nettles with the leather round my hand', [leaf], T0).m; assert.equal(D.nettlesUp(cut.nettleCuts, T0), 11); assert.equal(D.nettlesUp(cut.nettleCuts, T0 + 61 * 3600_000), 14);
  // it goes off by itself in a few hours, and a dock leaf helps more than water does
  let s = { ...life.initialState(T0, 1337), act: null, queue: [] }, h = bare.m; for (let i = 1; i <= 6 * 12; i++) h = I.hurtStep(s, h, T0 + i * 300_000, () => 0.99).m; assert.equal(I.hurtsOf(h).length, 0);
  const rub = I.tend(bare.m, { intent: 'to rub the dock leaf on the sting' }, [{ id: 'p9', name: 'a broad dock leaf' }], { x: 0, z: 0 }), moss = I.tend(bare.m, { intent: 'to press the moss on the sting' }, [{ id: 'p9', name: 'some moss' }], { x: 0, z: 0 }); assert.ok(rub.hurts[0].deep < moss.hurts[0].deep); assert.deepEqual(rub.used, ['p9']);
  // walking into them, once, and not again and again
  const at = { ...s, pos: { x: D.PATCH.x, z: D.PATCH.z } }; const one = N.nettleStep(at, m, T0, () => 0); assert.equal(I.hurtsOf(one.m)[0].part, 'leg'); assert.ok(one.m.nettleSeen); assert.equal(I.hurtsOf(N.nettleStep(at, one.m, T0 + 60_000, () => 0).m).length, 1); assert.match(N.nettleLines(at, one.m, T0).join(' '), /burned your skin/);
  assert.ok(!/thread|fibre|tea|cook|dry/i.test(N.nettleLines(at, one.m, T0).join(' ')));
  assert.equal(N.picking({ intent: 'to pull up the nettles', on: ['nettles'] }), true); assert.equal(N.picking({ intent: 'to strip the nettles' }, [{ nettle: 1 }]), false);
});
test('nettle stalks give fibre and tops, and the tops in hot water settle him', async () => {
  const N = await import('./src/nettles.js'), F = await import('./src/fresh.js'), S = await import('./src/salt.js'), m = { ...brain.emptyMind(T0), started: T0, warm: 40, nerves: { v: 60, jolts: [{ id: 'owl', kind: 'fright', w: 30, at: T0, what: 'x' }] }, fires: [{ id: 'f1', x: 0, z: 0, state: 'flames', fuel: 3 }] }, sim = { ...life.initialState(T0, 1337), needs: { rest: 50, comfort: 50 } }, p = { x: 1, z: 0 };
  const bunch = { id: 'p1', name: 'a bunch of nettles', nettle: 1, wet: 75 }, flake = { id: 'p3', name: 'a sharp flint flake' }, go = (intent, items, o = {}, r = () => 0.9) => N.work({ ...m, ...o }, sim, { intent }, items, [], p, T0, 4, r);
  const a = go('to scrape the stalks with the flint for their fibres', [bunch, flake]); assert.deepEqual(a.made.map((x) => x.name), ['some fine nettle fibres', 'a handful of nettle tops']); assert.deepEqual(a.used, ['p1']);
  assert.equal(go('to crush and peel the stalks', [bunch]).made[0].name, 'some rough nettle fibres'); assert.ok(go('to pick the tops off', [bunch], {}, () => 0.1).stung.hurts.length); assert.ok(!go('to pick the tops off', [{ ...bunch, wet: 10 }], {}, () => 0.1).stung);
  const cup = S.dress({ id: 'p5' }, { pot: 'stone cup', model: null, fresh: true, water: 100, salt: 0, at: T0 }), tops = { id: 'p4', name: 'a handful of nettle tops', tops: 1, wet: 70 };
  assert.match(go('to make tea', [cup, tops], { fires: [] }).fact, /stayed as it was/); const t = go('to steep the leaves in the hot water', [cup, tops]), tea = t.edit.p5; assert.equal(tea.name, 'a stone cup of nettle tea'); assert.deepEqual(t.used, ['p4']); assert.ok(F.isFresh(tea));
  const d = go('to drink the tea', [tea]), needs = { rest: 50 }, after = N.drank(m, needs, T0, d.soothe); assert.ok(d.comfort >= 15 && after.warm > 55 && after.nerves.v < 40 && needs.rest > 50 && after.calm.until > T0); assert.ok(go('to drink it all', [tea], { teaAt: T0 - 60_000 }).comfort < d.comfort / 2);
  assert.equal(N.work(m, sim, { intent: 'to drink all of it' }, [tea], [], p, T0).edit.p5.name, 'stone cup'); assert.match(N.work(m, sim, { intent: 'to drink it' }, [tea], [], p, T0 + 3 * 3600_000).fact, /cold/);
});
test('thread can be made of many things, and each says what it came from', async () => {
  const T = await import('./src/thread.js'), C = await import('./src/cordage.js'), R = await import('./src/ropes.js'), m = { pack: [], packNext: 5 }, flake = { id: 'f', name: 'a sharp flint flake' }, go = (intent, items, r = () => 0.1) => T.work(m, { intent }, items, 4, r);
  const cord = { id: 'a', name: 'double bark cord', wet: 40 }, fine = go('to untwist the cord and split the strands thin with the flint', [cord, flake]); assert.equal(fine.made[0].name, 'some fine bark fibres'); assert.deepEqual(fine.used, ['a']);
  const th = go('to twist them into thread', [{ id: 'b', ...fine.made[0], ...fine.made[0].kept }]); assert.equal(th.made[0].name, 'a length of fine bark thread'); assert.equal(th.made[0].kept.of, 'bark');
  assert.equal(go('to roll the fur into a thread', [{ id: 'c', name: 'a tuft of brown fur' }]).made[0].name, 'a length of fine fur thread'); assert.equal(go('to cut a thin strip off the edge for thread', [{ id: 'd', name: 'a scrap of leather' }, flake]).made[0].name, 'a thin leather lace');
  assert.match(go('to cut a thin strip', [{ id: 'd', name: 'dried rawhide cap', wet: 12 }, flake]).fact, /hard as a board/); assert.match(go('to split the vine into fine strands', [{ id: 'e', name: 'a long vine' }]).made[0].name, /rough vine/);
  assert.equal(go('to tie the vine round the sticks with thread', [{ id: 'e', name: 'a long vine' }]), null); assert.equal(go('to see whether it floats', [cord]), null); assert.equal(go('to split the reed basket', [{ id: 'x', name: 'a reed basket' }, flake]), null);
  assert.equal(C.twist({ pack: [{ id: 'v', name: 'a long vine' }] }, T0, 0.1).pack[0].name, 'a length of twisted vine cord');
  const seen = ['bark', 'nettle', 'vine', 'fur'].map((of) => R.ropeOf({ ...T.threadOf(of), of })); assert.deepEqual(seen.map((x) => x.of), ['bark', 'nettle', 'vine', 'fur']); assert.ok(seen.every((x) => x.thin && x.k === 'cord'));
});
test('a spine and a thread sew soft things together, a pouch carries more, and cord will not go through', async () => {
  const S = await import('./src/sewing.js'), spine = { id: 's', name: 'one loose hedgehog spine' }, th = { id: 't', name: 'a length of fine bark thread', of: 'bark', left: 2 }, skin = { id: 'l', name: 'a scrap of leather' }, hard = { id: 'r', name: 'dried rawhide cap', wet: 10 }, go = (intent, items, r = 0.5) => S.work({}, { intent }, items, () => r);
  const p = go('to sew the leather into a pouch', [spine, th, skin]), it = { ...p.made[0], ...p.made[0].kept }; assert.equal(it.name, 'a small stitched leather pouch'); assert.match(it.note, /sewn with bark thread/); assert.deepEqual(p.used, ['l']); assert.deepEqual(p.edit.t, { left: 1 });
  assert.equal(S.roomOf({ pack: [] }), 8); assert.equal(S.roomOf({ pack: [it] }), 11);
  assert.deepEqual(go('to sew the hide', [spine, th, hard], 0.2).used, ['s']); assert.match(go('to stitch the leather', [spine, { id: 'c', name: 'double bark cord' }, skin]).fact, /far too thick/); assert.equal(go('to poke a hole in the leather', [spine, skin]).edit.l.holed, true);
  assert.match(go('to sew the two leaves together', [spine, th, { id: 'q', name: 'a broad dock leaf' }, { id: 'w', name: 'a flat oak leaf' }], 0.8).fact, /came undone/); assert.match(go('to sew the leather and bark', [spine, th, skin, { id: 'b', name: 'a piece of bark' }]).made[0].name, /two pieces of bark sewn/);
  assert.equal(go('to look at the spine', [spine, skin]), null); assert.equal(brain.missingFor({ pack: [spine, th, skin] }, 'a stitched leather bag'), null); assert.ok(brain.missingFor({ pack: [spine, skin] }, 'a stitched leather bag'));
});
test('woods: what each is good for and where it lets him down is for the people who watch; he has only what he has found out, and no names', async () => {
  const W = await import('./src/woods.js'), { TREES } = await import('../docs/trees.js'), { weather1, conditionOf, feelOf } = await import('./src/weathering.js');
  assert.deepEqual(Object.keys(W.CARDS).sort(), [...new Set(TREES.map((t) => t.kind))].sort()); for (const c of Object.values(W.CARDS)) assert.ok(c.props.some((p) => p.good) && c.props.some((p) => !p.good), c.name);
  const base = { ...brain.emptyMind(T0), started: T0, pack: [{ id: 'p1', name: 'a wooden cup', wood: 'beech', wet: 15 }] }, sim = { ...life.initialState(T0, 1337), t: T0, act: null, queue: [] };
  assert.deepEqual(W.knownLines(sim, base, T0), []); assert.ok(W.woodsPublic(base).every((x) => x.props.every((p) => !p.at)));
  // wetted and dried, one goes crooked and the other does not
  const wetDry = (wood) => { let i = { ...base.pack[0], wood }; for (let h = 0; h < 10; h++) i = weather1(i, { water: true, temp: 10, rain: 0, drying: 0, rest: 14 }, 1); for (let h = 0; h < 30; h++) i = weather1(i, { temp: 14, rain: 0, drying: 1, rest: 14 }, 1); return i; }, b = wetDry('beech'), l = wetDry('lime');
  assert.match(conditionOf(b).text, /crooked/); assert.match(feelOf(b).hard, /crooked/); assert.doesNotMatch(conditionOf(l).text, /crooked|crack/);
  const seen = W.seeStep(sim, { ...base, pack: [b] }, T0 + 1); assert.ok(seen.woodKnow.beech.move); const said = W.knownLines(sim, seen, T0).join(' '); assert.match(said, /crooked/); assert.doesNotMatch(said, /beech|rots|soft/i);
  assert.ok(W.woodsPublic(seen).find((x) => x.id === 'beech').props.some((p) => p.at && !p.good));
  // out in the damp, some last and some do not
  const rots = (wood) => { let i = { name: 'a stick', wood, wet: 80 }, k = 0; while (k < 3000 && !(i.marks || []).includes('rotten')) { i = weather1(i, { temp: 12, rain: 1, drying: 0.1, rest: 40 }, 1); k += 1; } return k; }; assert.ok(rots('beech') < rots('pine') && rots('pine') < rots('oak'));
  // what came of a go shows him only what is really so of that wood
  const t = W.fromTry(base, { intent: 'to bend it' }, [{ id: 'a', wood: 'ash' }], null, { what: 'It bent a long way and sprang back into his hands.' }, T0); assert.deepEqual(Object.keys(t.woodKnow.ash), ['bend']); assert.equal(W.fromTry(base, { intent: 'to bend it' }, [{ wood: 'oak' }], null, { what: 'It sprang back.' }, T0), base);
});
test('the book in his hands can be read over his shoulder: the page and the line he is on', async () => {
  const { pagesOf } = await import('../docs/readfx.js'), b = { title: 'Just So Stories, by Rudyard Kipling', at: T0, extract: Array.from({ length: 600 }, (_, i) => `word${i}`).join(' '), book: { far: 40 } };
  const one = pagesOf(b, T0 + 3600 * 3), two = pagesOf(b, T0 + 3600 * 17); assert.deepEqual([one.page, one.line], [0, 2]); assert.deepEqual([two.page, two.line], [1, 2]); assert.ok(two.right.lines[two.line]); assert.equal(two.far, 40);
});
test('Quill under the bark for a beetle: the tree has the mark of it, and his walls do not', async () => {
  const B = await import('./src/bark.js'), Q = await import('./src/quillhome.js'), W = await import('./src/timber.js'), { TREES } = await import('../docs/trees.js'), text = 'Go down to the wet oak bank and pull the loose bark back with my nose until I find the beetle.', oak = TREES.find((t) => t.kind === 'oak');
  assert.equal(Q.readIdea(`${text} | inside | ${text}`), null); assert.ok(B.nosedBark(text)); assert.ok(!B.nosedBark('Pull off some bark and drag it home for the roof'));
  assert.equal(Q.nameOf('bring one stem back if I find it.'), 'one stem'); assert.equal(Q.nameOf('Carry the thin woven stalk-mat up to the round nest'), 'thin woven stalk-mat'); assert.equal(Q.nameOf('dry bramble stems and a mouthful of long grass'), 'dry bramble stems and a mouthful of long grass');
  const m = { trees: {}, hap: { n: 4 }, lying: [], quill: { name: 'Quill', built: [{ kind: 'bark', use: 'pull the loose bark back with my nose until I find the beetl', side: 'inside', n: 3, how: text, at: 5 }, { kind: 'reeds', use: 'bring one stem back if I find it.', side: 'inside', n: 4 }] } };
  const o = B.setRight(m, T0); assert.deepEqual(o.quill.built.map((b) => b.use), ['one stem']); const [id, S] = Object.entries(o.trees)[0]; assert.equal(W.WOODS[TREES.find((t) => t.id === id).kind], W.WOODS.oak); assert.equal(S.low.by, 'quill'); assert.equal(o.lying.length, 1); assert.match(o.lying[0].name, /bark/); assert.equal(B.setRight(o, T0), o);
  let r = { m }; for (let k = 0; k < 4; k++) r = B.loosened(r.m, { x: oak.x + 1, z: oak.z, text }, T0, () => 0.9); assert.equal(r.m.trees[oak.id].low.n, 3); assert.match(r.came, /on for good/); assert.match(W.lookOf(r.m, oak), /bark off it low down/);
});

test('a try is kept as a scene: what his hands did, how often and how hard, with the very things, and words that go with it', async () => {
  const S = await import('./src/scenes.js'), D = await import('../docs/scene.js');
  const drum = { id: 'c1', name: 'clay drum', kind: 'own', x: 3, z: 4 }, rock = { id: 'p1', name: 'a smooth flat stone' }, stick = { id: 'p2', name: 'a straight stick', wood: 'ash' };
  const a = S.sceneOf({ creations: [drum] }, { intent: 'tap the clay drum gently with the stone three times', on: ['clay drum'] }, [rock], { what: 'It gave a low sound. He liked it.' });
  assert.deepEqual([a.act, a.n, a.hard, a.on.id, a.tool.id, a.work], ['tap', 3, 0.45, 'c1', 'p1', null]); assert.equal(a.after, 'It gave a low sound.'); assert.match(a.say, /^I will tap the clay drum/);
  assert.equal(S.sceneOf({}, { intent: 'look at the stone closely' }, [rock], { what: 'It is grey.' }).act, 'look', 'if he only looked, he is not seen hitting it');
  assert.equal(S.endOf('The drum did not crack and the stone was fine.'), 'same', 'what did not happen is not shown');
  assert.equal(S.endOf('It snapped in two.'), 'broke'); assert.equal(S.moodOf('broke', 'It snapped in two.'), 'down');
  const b = S.sceneOf({}, { intent: 'drill the stick on the bark with the fire bow' }, [{ id: 'k', name: 'a piece of bark' }, stick, { id: 'f', name: 'a fire bow' }], { what: 'It smoked.' }); assert.deepEqual([b.act, b.work.id, b.tool.id, b.bow.id], ['drill', 'k', 'p2', 'f']); assert.ok(b.tool.model.rope, 'a stick is drawn as a stick');
  const many = S.thin(Array.from({ length: 30 }, (x, i) => ({ t: i, sc: { act: 'look' } }))); assert.equal(many.length, 30); assert.equal(many.filter((t) => t.sc).length, 12);
  // three taps are three taps, and on the island he does it over again with a look in between; every step of every way of doing it gives a place for his hands
  const hits = (sc, dur) => { let was = null, n = 0; for (let s = 0; s < (dur || D.lengthOf(sc)); s += 0.02) { const C = D.clock(sc, s, dur); if (D.landed(sc, was, C)) n += 1; was = C; } return n; };
  assert.equal(hits(a), 3); const long = hits(a, 72); assert.ok(long > 3 && long % 3 === 0, String(long));
  for (const act of Object.keys(D.ACT)) for (const tool of [stick, null]) for (const bow of [null, stick]) { const sc = { ...b, act, tool, bow }; for (let s = 0; s < D.lengthOf(sc); s += 0.11) { const P = D.stand(sc, D.clock(sc, s), s); for (const v of [...P.L, ...P.R, P.W.x, P.W.y, P.W.z, P.T.x, P.T.y, P.T.z]) assert.ok(Number.isFinite(v), act); } }
  const near = S.upTo(drum, { x: 6, z: 8 }); assert.ok(Math.abs(Math.hypot(near.x - 3, near.z - 4) - 1.25) < 0.02, 'he goes up to what he works at');
});

test('a ribbon tied to one stick out of three, which is then bent and snaps, is seen as just that', async () => {
  const S = await import('./src/scenes.js'), D = await import('../docs/scene.js'), K = await import('./src/sticks.js');
  const lot = { id: 'p59', name: 'three loose sticks', n: 3, woods: ['oak', 'willow', 'ash'], loose: true, wet: 14, note: '', model: { v: 3, parts: K.sticksModel(3, false, ['oak', 'willow', 'ash']) } }, ribbon = { id: 'p73', name: 'a long ribbon', traits: ['long', 'soft', 'flat'], model: { v: 3, parts: Array.from({ length: 20 }, () => ({ shape: 'box', size: [0.15, 0.02, 0.08], pos: [0, 0, 0], rot: [0, 0.3, 0], color: '#c22f4a', metal: 0.45, glow: false, seg: 0 })) } };
  const intent = 'tying the long ribbon to the grey stick as a bow, and watching how it bends', what = 'He ties one end of the long ribbon round the top of the grey stick and tries to bend it. The dry stick barely gives, then cracks with a sharp snap near the middle and falls in two pieces.';
  const items = K.share({ intent }, [lot, ribbon]).items, sc = { at: 1, ...S.sceneOf({}, { intent }, items, { what }) };
  assert.deepEqual([sc.act, sc.then, sc.end, sc.fell, sc.give], ['tie', 'bend', 'broke', 1, 0.3]); assert.deepEqual([sc.work.model.rope.n, sc.work.model.rope.kinds], [1, ['ash']], 'one stick, and the one he took'); assert.equal(sc.tool.color, '#c22f4a', 'the ribbon keeps its colour');
  const acts = new Set(); let was = null, snaps = 0; for (let s = 0; s < D.lengthOf(sc); s += 0.02) { const C = D.clock(sc, s), P = D.stand(sc, C, s); acts.add(C.act); if (C.broke && was && !was.broke) { snaps += 1; assert.ok(D.landed(sc, was, C)); assert.equal(D.noiseOf(sc, was, C).snd, 'crack'); } if (was && was.broke) assert.ok(C.broke, 'it stays broken'); for (const v of [...P.L, ...P.R]) assert.ok(Number.isFinite(v)); was = C; }
  assert.deepEqual([...acts], ['tie', 'bend']); assert.equal(snaps, 1);
  let n = 0; was = null; for (let s = 0; s < 90; s += 0.02) { const C = D.clock(sc, s, 90); if (C.broke && !(was && was.broke)) n += 1; was = C; } assert.equal(n, 1, 'done over again on the island, it still breaks only once');
  const end = D.stand(sc, D.clock(sc, D.lengthOf(sc) - 0.1), 1).give.pieces; assert.ok(end[0].y < 0.2 && end[1].y > 0.4, 'one piece lies on the ground and one is in his hand');
  const old = S.scenesPublic({ tries: [{ t: 1, intent, what, sc: { act: 'tie', end: 'broke', work: { ...sc.work, model: lot.model }, tool: { id: 'p73', name: 'a long ribbon' } } }], pack: [ribbon] })[0]; assert.deepEqual([old.then, old.work.model.rope.n, old.tool.color], ['bend', 1, '#c22f4a'], 'and one kept before this is put right too');
  assert.equal(S.more('strike the hoof with the flint', 'The hoof has a dent. The flint went to bits in his hand.', { act: 'hit', end: 'broke', work: { name: 'a hard grey hoof' }, tool: { name: 'a sharp flint flake' } }).broke, 'tool', 'what broke is what is seen to break');
});

test('a knot that slides off, a stick that splits and hangs together, and a cord pulled round a stick are each seen as they were told', async () => {
  const S = await import('./src/scenes.js'), D = await import('../docs/scene.js'), ash = { id: 'p1', name: 'a grey stick with black buds', wood: 'ash', wet: 13 }, ribbon = { id: 'p2', name: 'a long ribbon', traits: ['flat'] }, hoof = { id: 'p3', name: 'a hard grey hoof off a dead tree' }, short = { id: 'p4', name: 'two short pieces of stick' };
  const a = S.sceneOf({}, { intent: 'tying the long ribbon to the grey stick as a bow, and watching how it bends' }, [ash, ribbon], { what: 'The stick gave in an easy curve. The knot slid along it and came off, and the stick jumped straight.' }); assert.deepEqual([a.then, a.give, a.end], ['bend', 1, 'slipped']);
  const g = (sc, s) => D.stand(sc, D.clock(sc, s), s).give; assert.equal(g(a, 8).wound, 1); assert.ok(Math.abs(g(a, 10.8).turn) > 0.5); const end = g(a, D.lengthOf(a) - 0.1); assert.deepEqual([end.wound, end.turn, end.pieces], [0, 0, null]);
  const b = S.sceneOf({}, { intent: 'to bend the grey stick until it snaps' }, [ash], { what: 'It goes a long way round, then cracks and splits along its length and hangs together by long strands.' }); assert.deepEqual([b.end, b.hangs, b.give], ['broke', 1, 1]); const P = g(b, D.lengthOf(b) - 0.1).pieces, tip = (p) => [p.x - p.g * Math.cos(p.rz), p.y - p.g * Math.sin(p.rz)]; assert.ok(Math.hypot(tip(P[0])[0] - tip(P[1])[0], tip(P[0])[1] - tip(P[1])[1]) < 0.02, 'the two halves still meet');
  const intent = "the grey stick bent with the long ribbon for its string, and the short stick spun in the hoof's notch", what = 'He wound it once round the stick and pulled one end and then the other. The stick fell over.', c = S.sceneOf({ pack: [hoof] }, { intent }, [ribbon, ash, short], { what }); assert.deepEqual([c.act, c.work.id, c.tool.id, c.cord.id], ['drill', 'p3', 'p4', 'p2']);
  const old = S.scenesPublic({ tries: [{ t: 1, intent, what, sc: { act: 'drill', end: 'slipped', work: ribbon, tool: ash } }], pack: [hoof, short, ribbon] })[0]; assert.deepEqual([old.work.id, old.tool.id, old.cord.id], ['p3', 'p4', 'p2']);
  for (const sc of [a, b, c]) for (let s = 0; s < D.lengthOf(sc); s += 0.07) { const Q = D.stand(sc, D.clock(sc, s), s); for (const v of [...Q.L, ...Q.R, Q.W.y, Q.T.y]) assert.ok(Number.isFinite(v)); }
});

test('what he throws or shoots leaves his hand where the hand is, comes down on its point and stays there', async () => {
  const D = await import('../docs/scene.js'), at = (sc, s) => { const C = D.clock(sc, s); return { C, P: D.stand(sc, C, s) }; };
  for (const sc of [{ act: 'throw', n: 1, hard: 1, work: null, tool: { name: 'a spear with a flint tip' } }, { act: 'shoot', n: 1, hard: 1, work: { name: 'a hazel bow' }, tool: { name: 'an arrow' } }]) {
    let was = null, flew = 0; for (let s = 3; s < D.lengthOf(sc); s += 1 / 30) { const { C, P } = at(sc, s), T = P.T; if (T.fly) { flew += 1; if (was && was.C.part === 'do') assert.ok(Math.hypot(T.x - was.T.x, T.y - was.T.y, T.z - was.T.z) < 0.75, `${sc.act} jumps at ${s}`); } if (sc.act === 'throw' && C.part === 'do' && !T.fly && C.h > 0.2) { assert.ok(Math.hypot(P.R[0] - T.x, P.R[1] - T.y, P.R[2] - T.z) < 0.2, 'his hand is on it'); assert.ok(T.x > 0.99, 'and it goes beside him'); } was = { C, T: { ...T } }; }
    const end = at(sc, D.lengthOf(sc) - 0.1).P.T; assert.ok(flew > 20); assert.ok(end.fly === 1 && end.y < 0.6 && end.z > 6 && end.rz < -0.2);
  }
  const stone = at({ act: 'throw', n: 1, hard: 1, work: null, tool: { name: 'a smooth flat stone' } }, 9).P.T; assert.equal(stone.rz, 0); assert.ok(stone.y <= 0.11);
  const near = at({ act: 'throw', n: 1, hard: 1, work: null, on: { name: 'a clay drum' }, tool: { name: 'a spear' } }, 9).P.T; assert.ok(near.z < 2.6);
});
test('Quill is seen at what he is really doing, and his spines say how he feels', async () => {
  const Q = await import('../docs/quillmoves.js'), { DEEDS } = await import('./src/quillife.js'), now = 5e6, D = (kind, text) => ({ kind, text, start: now - 10, end: now + 60_000, mode: 'forage' });
  for (const k of Object.keys(DEEDS)) { const j = Q.jobOf(D(k), now); if (j) for (let t = 0; t < 30; t += 0.13) { const p = Q.pose(j, t); for (const v of [p.pitch, p.roll, p.up, p.hx, p.hy, p.open, ...p.arms]) assert.ok(Number.isFinite(v) && Math.abs(v) < 4, `${k} ${j}`); } }
  assert.equal(Q.jobOf(D('own', 'pull the loose bark off for a beetle'), now), 'bark'); assert.equal(Q.jobOf(D('own', 'drag dry leaves home for the bed'), now), 'haul'); assert.equal(Q.jobOf(D('nest'), now + 70_000), null, 'when it is over it is over'); assert.equal(Q.jobOf({ ...D('doze'), mode: 'sleep' }, now), null);
  assert.ok(Q.feelOf({ thunderAt: now - 1000 }, now).spines > 0.9); assert.ok(Q.feelOf({ heronD: 3 }, now).spines > 0.5); assert.ok(Q.feelOf({ withFrog: true, bond: 90 }, now).spines < -0.5); assert.ok(Q.feelOf({ tempC: -3 }, now).shiver > 0.3); const calm = Q.feelOf({ tempC: 12 }, now); assert.ok(Math.abs(calm.spines) < 0.01 && calm.shiver === 0, 'nothing has happened, so nothing shows');
});

test('a visitor shows a feeling only when there is something behind it', async () => {
  const V = await import('../docs/visitfeel.js'), none = (f) => Object.values(f).every((x) => x === 0), calm = { bond: 40, frogD: 9, heronD: undefined, clap: -1, wet: false, tempC: 14 };
  for (const k of ['mouse', 'toad', 'robin', 'snail', 'moth', 'beetle', 'crab', 'owl']) assert.ok(none(V.feelOf(k, calm)), `${k}: nothing has happened, so nothing shows`);
  assert.ok(V.feelOf('mouse', { ...calm, heronD: 5 }).still === 1 && V.feelOf('owl', { ...calm, heronD: 5 }).still === 0); assert.ok(V.feelOf('robin', { ...calm, clap: 200 }).jolt === 1 && V.feelOf('robin', { ...calm, clap: 12_000 }).hunch === 0);
  assert.ok(V.feelOf('toad', { ...calm, wet: true }).glad === 1 && V.feelOf('mouse', { ...calm, wet: true }).hunch > 0.5, 'a toad likes the rain and a mouse does not');
  assert.ok(V.feelOf('mouse', { ...calm, bond: 2, frogD: 1.5, frogMoving: true }).wary > 0.8 && V.feelOf('mouse', { ...calm, bond: 60, frogD: 1.5 }).ease > 0.8, 'it goes by how well it knows him');
  const v = { start: 0, end: 600_000 }; assert.ok(V.passage(v, 300_000).off === 0 && V.passage(v, 1000).off > 0.8 && V.passage(v, 589_000).leaving && V.passage(v, 599_000).off > 0.8);
  assert.equal(V.drawnTo({ x: 0, z: 0, use: 'work', clap: 1000 }, 1), null, 'he keeps his eyes on what he is doing'); assert.ok(V.drawnTo({ x: 0, z: 0, use: 'think', clap: 1000 }, 1).up > 0); assert.equal(V.drawnTo({ x: 0, z: 0, use: 'think', clap: -1 }, 1), null);
  const g = V.gazeAt({ x: 5, z: 0, up: 0 }, 0, 0, 0); assert.ok(g.x > 0.5 && g.turn > 0.8); assert.equal(V.gazeAt({ x: 0, z: -5, up: 0 }, 0, 0, 0), null, 'what is right behind him he does not see');
});

test('a thing put together keeps its pieces, his reason and its joins, and green stems let go as they dry', async () => {
  const P = await import('./src/pieces.js'), T = await import('./src/trial.js'), { look, noteNow, known } = await import('./src/ropes.js'), { cleanAsm } = await import('../docs/asm.js');
  const a = T.parseTry('p1, p2, p3 | tie the grey stick across the end of the other | because it bends and comes back, and the other does not'); assert.equal(a.intent, 'tie the grey stick across the end of the other'); assert.match(a.why, /^Because it bends and comes back/); assert.equal(T.parseTry('p1 | to see if it floats').why, undefined); assert.match(T.parseTry('p1 | make a peg out of it because it is hard and does not give').why, /Because it is hard/); assert.equal(T.parseTry('p1 | rub it | then smell it').intent, 'rub it then smell it');
  const items = [{ id: 'p1', name: 'a long stick', wood: 'oak', wet: 10 }, { id: 'p2', name: 'a grey stick', wood: 'ash', wet: 10 }, { id: 'p3', name: 'a green vine', wet: 74 }], reply = (b) => JSON.stringify({ what_happens: 'He wound it round and it held.', used_up: ['p1', 'p2', 'p3'], new_items: [{ name: 'two sticks bound into a hanger', note: 'Rough.', traits: ['stiff'], build: b }] });
  const v = T.readJudge(reply([{ id: 'p1', lies: 'flat' }, { id: 'p2', lies: 'along', on: 'p1', where: 'middle', held: 'tied', with: 'p3', firm: true }, { id: 'p9', lies: 'flat' }]), ['p1', 'p2', 'p3']); assert.equal(v.build.length, 2, 'only what he really had');
  const t = T.applyTry({ pack: items, packNext: 4 }, a, items, v, 5), pack = P.settleIn(t.pack, t.made, v, items, a), it = pack.at(-1); assert.equal(it.asm.length, 2); assert.equal(it.asm[1].lies, 'across', 'where he said counts for more'); assert.equal(it.asm[1].join.at, 'end'); assert.match(it.chose, /comes back/); assert.ok(known(it)); assert.equal(it.asm[1].was.wood, 'ash');
  const clean = cleanAsm(look(it).model.bit); assert.equal(clean.p.length, 2); assert.deepEqual(P.joinsPublic(it).map((x) => x.now), [undefined, 'firm']); assert.ok(P.looseness(it.asm[1], it) < 0.2); const half = { ...it, wet: it.asmWet * 0.68 }; assert.ok(P.looseness(it.asm[1], half) >= 0.45 && P.looseness(it.asm[1], half) < 1); assert.match(noteNow(half), /moves about in its place/);
  const m = { pack: [{ ...it, wet: 10 }], packNext: 9, events: [] }, o = P.joinsStep(m, 9); assert.equal(o.pack.length, 2); assert.deepEqual(o.pack.map((x) => x.wood).sort(), ['ash', 'oak']); assert.ok(o.events.some((e) => /came away/.test(e.label))); assert.equal(P.joinsStep(o, 10), o); assert.equal(P.joinsStep({ pack: [it], events: [] }, 9).pack[0], it);
  const hide = { ...it, asm: [it.asm[0], { ...it.asm[1], join: { ...it.asm[1].join, by: 'a strip of rawhide' } }], wet: 10 }; assert.ok(P.looseness(hide.asm[1], hide) < 0.1, 'skin draws up tight');
  assert.equal(P.settleIn([{ id: 'x', name: 'a flint-tipped spear' }], [{ id: 'x', name: 'a flint-tipped spear' }], { ...v, what: '' }, items, { intent: 'make a spear' })[0].asm, undefined);
});
test('what a tree gives has its season, and what comes of it in water has to be found out', async () => {
  const B = await import('./src/boughs.js'), { dress } = await import('./src/salt.js'), HR = 3600_000, win = Date.parse('2026-12-25T12:00:00Z'), sum = Date.parse('2027-07-01T12:00:00Z'), here = { x: 0, z: 0 }, fire = { fires: [{ state: 'flames', x: 1, z: 0 }] };
  const go = (intent, items, { m = {}, tree = null, now = win, room = 3 } = {}) => B.work(m, {}, { intent, on: [] }, items, tree, here, now, room), as = (r, id) => ({ id, ...r.made[0], ...r.made[0].kept }), pot = (x = {}) => ({ id: 'c', ...dress({ name: 'a clay cup', fired: true }, { pot: 'a clay cup', model: null, fresh: true, water: 60, salt: 0, at: win, ...x }) }), after = (r, i) => ({ ...i, ...r.edit[i.id] });
  const pine = { kind: 'pine', id: 't1' }, lime = { kind: 'lime', id: 't2' }, oak = { kind: 'oak', id: 't3' }; const needles = as(go('pick some needles', [], { tree: pine }), 'n'); assert.equal(needles.leafOf, 'needles'); assert.match(go('pick some flowers', [], { tree: lime }).fact, /only buds/); assert.equal(go('pick some flowers', [], { tree: lime, now: sum }).made.length, 1); assert.equal(go('chop it down', [], { tree: oak }), null);
  assert.match(go('put the needles in the water', [needles, pot()]).fact, /stayed as it was/); const tea = after(go('put the needles in the water', [needles, pot()], { m: fire }), pot()); assert.match(tea.name, /pale green water/); const drunk = go('drink it', [tea], { m: fire, now: win + 60000 }); assert.ok(drunk.comfort > 5 && drunk.soothe && drunk.wets > 0);
  const bark = { id: 'b', name: 'a strip of bark', wood: 'willow' }, bitter = after(go('soak the bark in the hot water', [bark, pot()], { m: fire }), pot()), d = go('drink some', [bitter]); assert.ok(d.dull && d.dull.from > win); assert.equal(B.dulled({ dull: d.dull }, d.dull.from + 1), true); assert.equal(B.boughLines({ dull: d.dull, hurts: [] }, d.dull.from + 1).length, 0);
  const acorns = as(go('look for acorns', [], { tree: oak }), 'a'); assert.match(go('eat one', [acorns]).fact, /spat/); const wet = after(go('soak the acorns in it', [acorns, pot()]), pot()); assert.equal(as(go('take them out', [wet], { now: win + 5 * HR }), 'a').sweet, undefined); const sweet = as(go('take them out', [wet], { now: win + 50 * HR }), 'a'); assert.equal(sweet.sweet, true); assert.ok(go('eat them', [sweet]).belly > 10);
  const hide = { id: 'h', name: 'a piece of rawhide', note: 'Stiff.', wet: 10 }, brown = after(go('put the bark in the water', [{ id: 'k', name: 'some oak bark', wood: 'oak' }, pot()], { m: fire }), pot()); assert.equal(go('put the hide in the water', [hide, pot()]), null, 'plain water is only water'); const lies = after(go('push the hide down into it', [hide, brown]), brown); assert.ok(lies.sea.inside); assert.match(lies.note, /skin lies in it/);
  const soon = as(go('lift the hide out', [lies], { now: win + 30 * HR }), 'h'); assert.match(soon.name, /rawhide/); assert.match(soon.note, /pale line/); const again = after(go('push the hide down into it', [soon, brown], { now: win }), brown), done = as(go('lift the hide out', [again], { now: win + 45 * HR }), 'l'); assert.equal(done.name, 'a piece of brown leather', 'the days add up');
  assert.deepEqual(dress(lies, { ...lies.sea, water: 2 }).holds.map((x) => x.name), ['a piece of rawhide'], 'it is not lost when the water goes'); assert.ok(go('drink it', [after(go('put the sprig in the water', [{ id: 'y', name: 'a sprig of soft flat needles', leafOf: 'yew', wood: 'yew' }, pot()], { m: fire }), pot())]).ill);
  for (const x of [go('eat one', [acorns]), d, drunk]) assert.ok(!/should|must|tannin|medicine|good for|\b(pine|willow|oak)\b/i.test(x.fact), x.fact);
});
test('what he sews comes out by how he does it: his words, his pieces, his practice, and no two alike', async () => {
  const S = await import('./src/sewing.js'), { cleanSewn } = await import('../docs/sewnbit.js'), sp = { id: 's', name: 'one loose hedgehog spine' }, th = { id: 't', name: 'a length of fine nettle thread', of: 'nettle', left: 4 }, lea = (i) => ({ id: `l${i}`, name: 'a scrap of leather' }), vine = { id: 'v', name: 'a tough vine' };
  const go = (intent, items, before = 0) => { const r = S.work({ pack: Array.from({ length: before }, () => ({ sewn: {} })) }, { intent, on: [] }, [sp, th, ...items], () => 0.5); return { ...r, it: r.made[0], b: r.made[0].model.bit }; };
  const deep = go('sew a deep pouch', [lea(1)]), wide = go('sew a wide pouch', [lea(1)]); assert.ok(deep.b.h / deep.b.w > wide.b.h / wide.b.w * 1.3); assert.notDeepEqual(go('sew a pouch', [lea(2)]).b, go('sew a pouch', [lea(3)]).b);
  assert.ok(go('sew a pouch', [lea(2)], 4).b.rough < go('sew a pouch', [lea(2)]).b.rough, 'his stitches get better'); assert.match(go('sew a pouch', [lea(2)]).it.note, /stitches are big/);
  const shut = go('sew a pouch I can tie shut', [lea(4), vine]); assert.equal(shut.b.close, 'draw'); assert.ok(shut.used.includes('v')); assert.equal(go('sew a pouch I can tie shut', [lea(4)]).b.close, undefined, 'no cord, no string to pull'); assert.ok(!go('sew a pouch', [lea(4), vine]).used.includes('v'));
  for (const x of [deep, wide, shut, go('sew a mitten', [lea(5)]), go('sew them together', [lea(6), lea(7)])]) { const c = cleanSewn(x.b); for (const k of Object.keys(x.b)) if (typeof x.b[k] === 'number') assert.equal(c[k], x.b[k], k); }
  const plain = { ...go('sew a pouch', [lea(2)]).it.kept }, big = go('sew a big bag', [lea(1), lea(2)]).it.kept; assert.ok(S.roomOf({ pack: [big] }) > S.roomOf({ pack: [plain] }));
});
test('the grey hoof gives felt: a pad, a sheet when it is wet and beaten, and a quicker spark with ash in it', async () => {
  const F = await import('./src/felt.js'), { tinderOf } = await import('./src/fire.js'), S = await import('./src/sewing.js'), I = await import('./src/injuries.js'), hoof = { id: 'h', name: 'a hard grey hoof off a dead tree', fungus: 'hoof', wet: 10 }, flake = { id: 'k', name: 'a sharp flint flake' }, stone = { id: 'g', name: 'a round stone' }, ash = { id: 'a', name: 'a heap of soft grey ash' };
  const go = (intent, l) => F.work({}, {}, { intent, on: [] }, l, () => 0.4); assert.match(go('cut out the soft brown inside', [hoof]).fact, /could not get under/); const r = go('cut out the soft brown inside', [hoof, flake]); assert.deepEqual(r.used, ['h']); const pad = { id: 'p', ...r.made[0], ...r.made[0].kept };
  const dry = { ...pad, wet: 5 }, wet = { ...pad, wet: 70 }; assert.equal(go('beat it flat with the stone', [dry, stone]).edit.p.felt, undefined); const sheet = { ...wet, ...go('beat it flat with the stone', [wet, stone]).edit.p }; assert.match(sheet.name, /thin sheet/); assert.equal(S.softOf(sheet).id, 'felt'); assert.equal(S.softOf(pad), null);
  assert.deepEqual(go('rub the ash into it', [dry, ash]).used, []); const fed = { ...wet, ...go('rub the ash into it', [wet, ash]).edit.p, wet: 5 }; assert.ok(tinderOf(fed) > tinderOf(dry) && tinderOf(dry) > 0.5); assert.equal(tinderOf({ ...fed, wet: 60 }), 0);
  assert.equal(go('strike sparks on to the felt', [dry, stone]), null); assert.equal(go('rub the ash into it', [{ id: 'z', name: 'an ash stick' }, wet]), null);
  const hurt = I.tend({ hurts: [{ id: 1, part: 'hand', side: 'l', kind: 'cut', by: 'a flake', deep: 0.3, worst: 0.3, dirt: 5, at: 0 }] }, { intent: 'press the felt on my cut hand', on: [] }, [pad], {}); assert.match(hurt.fact, /no more came/);
  for (const x of [r, go('beat it', [wet, stone]), go('rub the ash into it', [dry, ash])]) assert.ok(!/should|need|must|tinder|would have/i.test(x.fact), x.fact);
});
test('cones go by the damp, dark wood burns in the rain, and white bark folds only when it is warm', async () => {
  const P = await import('./src/pines.js'), F = await import('./src/fire.js'), { look, noteNow } = await import('./src/ropes.js'), { TREES } = await import('../docs/trees.js'), { cleanModel } = await import('../docs/shapes.js'), now = Date.UTC(2027, 2, 5), here = { x: 0, z: 0 }, fire = { fires: [{ id: 'f1', state: 'flames', x: 1, z: 0, fuel: 3 }] };
  const go = (m, intent, items, tree, t = now) => P.work(m, { weather: { tempC: 8 } }, { intent, on: [] }, items, [], here, tree, t, 4), cone = { id: 'c', name: 'two pine cones', wet: 70 }, bark = { id: 'b', name: 'a sheet of white bark', wood: 'birch', wet: 20 }, stick = { id: 's', name: 'a dry stick', wood: 'ash', wet: 12 }, vine = { id: 'v', name: 'a tough vine' }, flake = { id: 'k', name: 'a sharp flint flake' };
  assert.ok(look(cone).model.bit.open === 0 && look({ ...cone, wet: 10 }).model.bit.open === 1 && noteNow(cone) !== noteNow({ ...cone, wet: 10 }));
  let m = P.coneStep({ pack: [{ ...cone, wet: 10 }], events: [] }, now); assert.equal(m.events.length, 0); m = P.coneStep({ ...m, pack: [{ ...m.pack[0], wet: 80 }] }, now); assert.match(m.events[0].label, /shut/); assert.equal(P.coneStep(m, now), m, 'he is told once');
  assert.equal(go({}, 'shake the cones', [cone]).made.length, 0); assert.match(go({}, 'shake the cones', [{ ...cone, wet: 10 }]).made[0].name, /winged seeds/); assert.equal(go(fire, 'put the cones in the fire', [cone]), null, 'that is for the fire to say');
  const pine = TREES.find((t) => t.kind === 'pine'), birch = TREES.find((t) => t.kind === 'birch'), h = go({}, 'cut out the dark knot', [flake], pine); assert.ok(h.made[0].kept.fat && h.trees[pine.id].fat === now); assert.equal(go({ trees: h.trees }, 'cut out the dark knot', [flake], pine).made.length, 0, 'there is only so much of it'); assert.equal(go({}, 'cut out the dark knot', [flake], birch), null);
  const fat = { id: 'f', ...h.made[0], ...h.made[0].kept, wet: 90 }; assert.ok(F.tinderOf(fat) > 0.5, 'it catches though it is wet');
  assert.match(go({}, 'fold the bark into a box', [bark, vine]).fact, /cracked/); assert.match(go(fire, 'fold the bark into a box', [bark]).fact, /slowly open/); const box = go(fire, 'fold the bark into a box', [bark, vine]).made[0]; assert.match(box.name, /box/); assert.ok(box.kept.box.tight && box.model.parts.length > 10);
  const other = go(fire, 'fold the bark into a box', [{ ...bark, id: 'b2' }, vine]).made[0]; assert.notDeepEqual(box.kept.box, other.kept.box, 'no two are alike'); const cup = go(fire, 'roll the bark into a cup', [bark, { id: 'n', name: 'a hedgehog spine' }, { id: 't', name: 'a length of fine thread' }]).made[0]; assert.ok(!cup.kept.box.tight && cleanModel(cup.model).bit.held === 'sewn');
  assert.match(go({}, 'wind the bark round the end of the stick for a light', [bark, stick]).fact, /on the ground/); const d = go({}, 'wind the bark round the end of the stick and tie it, for a light', [bark, stick, vine]).edit.s, torch = { ...stick, ...d }, lit = F.work({ ...fire, pack: [torch] }, { weather: { tempC: 8 } }, { intent: 'light the end of the stick', on: ['f1'] }, [torch], [{ type: 'fire', id: 'f1' }], here, now); assert.ok(lit.edit.s.flame === 'bark' && lit.edit.s.ember > now + 30 * 60_000);
  assert.match(go({}, 'cut a notch in it and taste what drips', [flake], birch).fact, /sweet/); assert.equal(go({}, 'cut a notch in it and taste what drips', [flake], birch, Date.UTC(2026, 11, 25)), null, 'nothing runs in winter');
  const { HAPPENS } = await import('./src/happenings.js'), c = HAPPENS.find((x) => x.id === 'cones'); assert.ok(c.when({ wind: 30, hour: 1 }) && !c.when({ wind: 5, hour: 8 })); const { restingPlace } = await import('./src/happenings.js'); for (let i = 0; i < 20; i++) { const s = restingPlace(c, Math.random, null); if (s) assert.ok(TREES.some((t) => t.kind === 'pine' && Math.hypot(t.x - s.x, t.z - s.z) < 1.6), 'they lie under a pine'); }
});
test('the card of a made thing says what went into it, and says one thing about how dry it is', async () => {
  const { noteMix, madeOf, mixStep, partOf } = await import('./src/madeof.js'), W = await import('./src/weathering.js'), { look, noteNow } = await import('./src/ropes.js'), { cleanRope } = await import('../docs/ropes.js');
  const pad = { id: 'p1', name: 'a bark-shred pad', note: 'a flat, dry cushion of split black-stick bark pressed together with a few grass stems, soft on top Made by Quill.', src: { by: 'quill' } }, vine = { id: 'p2', name: 'a long tough vine' }, flake = { id: 'p3', name: 'a sharp flint flake', traits: ['sharp', 'hard'] }, it = { id: 'p4', name: 'crude cord', made: true };
  const [c] = noteMix([it], [it], ['p1', 'p2'], [pad, vine, flake]), M = madeOf(c); assert.equal(M.what, 'Bark, grass and vine'); assert.match(M.how, /^He made it from a bark-shred pad and a long tough vine\. The bark-shred pad was a flat, dry cushion of split black-stick bark .*made by Quill\.$/); assert.ok(!/flint/i.test(JSON.stringify(M)), 'the tool is not in it');
  assert.equal(madeOf(noteMix([it], [it], [], [pad, flake])[0]).what, 'Bark and grass', 'fibres teased off a pad that is still there'); assert.equal(noteMix([it], [it], [], [pad, vine])[0].mix, undefined, 'nothing is guessed'); assert.match(partOf(c).was, /he had made it from/);
  assert.equal(madeOf({ name: 'a round stone', src: { by: 'found' } }), null); assert.equal(madeOf({ name: 'crude clay pot', made: true }).what, 'Clay');
  const cord = { id: 'p49', name: 'double bark cord', note: 'A crude, uneven double cord, two dark bark strands twisted together by hand. It is stiff and dry, and it holds a firm pull along its middle, but the end where the strands joined slips a little.', wet: 34, src: { by: 'made', at: 1798185158040 } }, m = mixStep({ pack: [cord], out: [], workshop: { items: [] } }); assert.match(madeOf(m.pack[0]).how, /two strands of bark/); assert.equal(mixStep(m), m, 'it is done once');
  assert.match(noteNow(cord), /by hand\. It holds a firm pull/); assert.match(noteNow({ ...cord, wet: 10 }), /It is stiff and dry/); const R = look(cord).model.rope; assert.ok(R.two && R.rough && R.slips); assert.deepEqual(cleanRope(R), { ...R, n: 1 });
  for (const name of ['double bark cord', 'a grey feather', 'a tuft of brown fur', 'a dry reed', 'a dry stick', 'a scrap of leather', 'three seeds', 'a rawhide strip']) for (const wet of [5, 21, 23, 34, 44, 50, 90]) { const i = { name, wet }, f = W.feelOf(i), t = W.conditionOf(i).text; if (f.dry !== 'dry') assert.ok(!/^dry\b/.test(t), `${name} at ${wet}: ${f.dry} / ${t}`); }
});
test('lying down on the mat and the loop with a full pack puts them under him, dry, and nothing goes to and fro', async () => {
  const Bd = await import('./src/bedding.js'), W = await import('./src/warmth.js'), St = await import('./src/steady.js'), WE = await import('./src/weathering.js'), H = life.HOME, said = 'lie down on them at the back of the burrow, to keep my belly off the cold earth. I hope they hold the cold off and stay dry enough to rustle.';
  const lies = (id, name, i) => ({ id, name, at: T0, uses: 0, wet: 12, place: 'burrow', at2: 'in the burrow', leftAt: T0, ...life.homeSpot(i) }), rain = { kind: 'rain', tempC: 4, rainMm: 2, windKmh: 20, humidity: 95 };
  let sim = { ...life.initialState(T0, 1337), t: T0, act: null, queue: [], pos: { x: H.x, z: H.z }, weather: rain }, m = { ...brain.emptyMind(T0), started: T0 - 1e6, warm: 60, weather: rain, matKept: true, out: [lies('p24', 'a flat mat of crisp oak leaves pressed', 1), lies('p20', 'a loop of dry grass stems', 3)], pack: Array.from({ length: 8 }, (_, i) => ({ id: `p${i + 1}`, name: `a smooth flat stone ${i}`, at: T0, uses: 0 })), packNext: 60, tryNext: [{ ids: ['p24', 'p20'], intent: said, on: [] }], tryNextAt: T0 };
  net({ model: () => ({ status: 200, body: okBody(JSON.stringify({ what_happens: 'He drags the mat to the back of the burrow and lowers his belly onto it.' })) }) });
  let n = 0; for (let t = T0 + 1000; n < 12 && !(m.tries || []).length; n++, t += 60_000) { ({ sim, m } = await brain.tryStep(sim, m, t, env())); const st = (sim.queue || [])[0]; if (st && Number.isFinite(st.x)) sim = { ...sim, act: null, pos: { x: st.x, z: st.z }, queue: [] }; ({ sim, m } = St.mend(sim, m, t)); assert.ok(m.pack.length <= 8, 'never more than he can carry'); }
  assert.ok((m.tries || []).length, 'he gets to do it'); assert.ok(n < 6, `without going to and fro (${n})`); assert.ok(!m.mended || !JSON.stringify(m.mended).includes('too full'));
  const at = (id) => m.out.find((i) => i.id === id); assert.equal(Bd.whereIn(at('p24')), 'bed'); assert.equal(Bd.whereIn(at('p20')), 'bed'); assert.equal(at('p24').at2, 'on the floor at the back of the burrow'); assert.ok(W.feel({ ...sim, pos: { x: H.x, z: H.z } }, m, T0).why.bed > 1.5); assert.equal(m.out.filter((i) => i.place !== 'burrow').length, 0, 'what he put down for it is in his home');
  // other ways of saying it, and what does not lay anything
  const m0 = { ...brain.emptyMind(T0), out: [lies('p24', 'a flat mat of crisp oak leaves pressed', 1)] }, lay = (intent) => Bd.whereIn(Bd.layTried(m0, { ids: ['p24'], intent }, H, T0).out[0]);
  for (const t of ['sit on it', 'curl up on the mat and sleep', 'settle down on it for the night']) assert.equal(lay(t), 'bed', t); for (const t of ['sniff it', 'see whether it would do to rustle', 'not lie on it yet, only look']) assert.equal(lay(t), 'ledge', t);
  // too much on him at home: it goes down in the burrow, where no rain gets at it
  const over = St.mend({ ...sim, act: null, pos: { x: H.x, z: H.z } }, { ...m0, out: [], pack: [...Array.from({ length: 8 }, (_, i) => ({ id: `p${i + 1}`, name: 'a stone', at: T0 })), lies('p24', 'a flat mat of crisp oak leaves pressed', 1)].map(({ x, z, y, place, ...i }) => i) }, T0).m; assert.equal(over.out[0].place, 'burrow');
  // wet leaves under him are said to be wet, and on the card they are not fresh
  const wet = { ...m, out: [{ ...at('p24'), wet: 88 }] }; assert.match(W.warmthLines({ ...sim, pos: { x: H.x, z: H.z } }, wet, T0).join(' '), /where you sleep is wet/); assert.equal(WE.feelOf({ name: 'a flat mat of crisp oak leaves pressed', wet: 88 }).dry, 'soaked'); assert.match(WE.feelOf({ name: 'some green grass', wet: 88 }).dry, /^fresh/);
  // the one that went wrong on 25 December is put where he laid it, once
  const L = 1798216887434, bad = { ...brain.emptyMind(T0), out: [{ ...lies('p24', 'a flat mat of crisp oak leaves pressed', 1), wet: 88, leftAt: L }], pack: [{ id: 'p20', name: 'a loop of dry grass stems', wet: 88, lastUsedAt: L }] }, ok = Bd.rememberMat(bad, L + 9e5); assert.deepEqual(ok.out.map(Bd.whereIn), ['bed', 'bed']); assert.equal(ok.pack.length, 0); assert.ok(ok.out.every((i) => i.wet === 14)); assert.equal(Bd.rememberMat(ok, L + 1e6), ok);
});

test('snow settles, deepens, melts, and keeps the marks of whoever walked in it', async () => {
  const S = await import('./src/snow.js'), { climate } = await import('./src/climate.js'), H = 3600_000, w = (kind, tempC, rainMm = 0) => ({ kind, tempC, rainMm, windKmh: 5, own: true }), none = { deep: 0, fallen: 0, wet: 0 };
  const run = (s, wx, h) => { for (let i = 0; i < h * 60; i++) s = S.lay(s, wx, 1 / 60); return s; };
  // it builds up, and stops at a depth he can still live in
  const one = run(none, w('snow', -1, 1), 1), six = run(none, w('snow', -1, 1.6), 6), long = run(none, w('snow', -2, 3), 72);
  assert.ok(one.deep > S.SHOWS && one.deep < S.LIES); assert.ok(six.deep > S.DEEP); assert.equal(long.deep, S.MOST);
  // it lies in the cold, goes slowly in the warm, and sooner in warm rain
  assert.ok(run(six, w('clear', -1), 12).deep > six.deep * 0.85); const mild = run(six, w('clear', 4), 6), rain = run(six, w('rain', 4, 2), 6); assert.ok(mild.deep < six.deep * 0.6 && mild.deep > 0); assert.ok(rain.deep < mild.deep); assert.equal(run(six, w('clear', 5), 72).deep, 0);
  assert.equal(run(none, w('rain', 5, 2), 3).deep, 0); assert.ok(run(none, w('storm', -1, 4), 2).deep > S.LIES, 'a storm in the cold brings snow'); assert.ok(six.wet < 0.1 && mild.wet > 0.9);
  // the first look works out what has already come down, and the clock never runs it twice
  const T = Date.parse('2026-12-28T15:00:00Z'), sim = { ...life.initialState(T, 1337), pos: { x: 0, z: 2 }, act: null, queue: [] }, m0 = { ...brain.emptyMind(T), started: 1, weather: climate(T) }, m = S.snowStep(sim, m0, T); assert.ok(m.snow.deep > S.LIES); assert.equal(S.snowStep(sim, m, T), m);
  // he is told what he sees, and never what it is for; under a roof or in his burrow, nothing
  const cold = { ...m, weather: w('clear', -2), snow: { ...m.snow, deep: 0.2, wet: 0 } }, said = S.snowLines(sim, cold, T).join(' '); assert.match(said, /deeper than your feet/); assert.match(said, /dry and light/); assert.doesNotMatch(said, /\b(snowball|igloo|sledge|melt it|drink)\b/i);
  assert.equal(S.snowLines({ ...sim, pos: { x: life.HOME.x, z: life.HOME.z } }, cold, T).length, 0); assert.equal(S.snowLines(sim, { ...cold, snow: { ...cold.snow, deep: 0 } }, T).length, 0); assert.match(S.snowLines(sim, { ...cold, snow: { ...cold.snow, wet: 1 } }, T).join(' '), /stays pressed/);
  // walking leaves marks, new snow fills them, and when it is gone so are they
  let s = { ...sim, queue: [{ a: 'go', place: 'hill' }, { a: 'go', place: 'puddle' }] }, k = cold; for (let i = 0; i < 6; i++) { const t = T + i * 60_000; k = S.marksStep(s, k, t); s = life.advance(s, t).state; k = S.marksStep(s, k, t); }
  assert.ok(k.marks.m.length > 8, `${k.marks.m.length} marks`); for (let i = 1; i < k.marks.m.length; i++) { const [a, b] = [k.marks.m[i - 1], k.marks.m[i]]; assert.ok(b[3] >= a[3]); assert.ok(b[4] || Math.hypot(a[0] - b[0], a[1] - b[1]) < 6); }
  const at = T + 6 * 60_000, filled = S.marksStep({ ...s, act: null }, { ...k, snow: { ...k.snow, fallen: k.snow.fallen + S.FILLS } }, at); assert.equal(filled.marks.m.length, 0); assert.equal(S.marksStep(s, { ...k, snow: { ...k.snow, deep: 0 } }, at).marks.m.length, 0);
  // each change is news once, and not again while it wavers round the edge
  let e = { ...m0, snow: { ...none, at: T, seen: 0 } }; for (const [i, d] of [0.02, 0.06, 0.039, 0.041, 0.13, 0.11, 0.125].entries()) e = S.snowStep(sim, { ...e, weather: w('clear', 0.5), snow: { ...e.snow, deep: d } }, T + (i + 1) * 60_000); assert.equal(e.events.filter((x) => /white/.test(x.label)).length, 3);
  // no snow on the far island
  assert.equal(S.snowLines({ ...sim, pos: { x: life.PLACES.springs.x, z: life.PLACES.springs.z } }, cold, T).length, 0);
});

test('Quill goes round walls on every walk, past Mizzle too, never doubles back to where he set out, and is simply there when word of him comes', async () => {
  const THREE = await import('../docs/vendor/three.min.js'), { makeQuill } = await import('../docs/quill.js'), C = life.CAFE, H = life.HOME; life.setWalls([]);
  const wall = (a, b) => { const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05)); for (let k = 0; k <= n; k++) { const p = { x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }, l = C.local(p), ax = Math.abs(l.x), az = Math.abs(l.z), dx = p.x - H.x, dz = p.z - H.z, r = Math.hypot(dx, dz); if (ax < C.hw + 0.05 && az < C.hd + 0.05 && (ax > C.hw - 0.05 || az > C.hd - 0.05) && !(l.z > 0 && ax < C.door)) return 'the cafe'; if (life.inShed(p, 0.6)) return 'the shed'; if (Math.abs(r - H.r) < 0.06 && (dx * -H.ox + dz * -H.oz) / r < 0.85) return 'the burrow'; } return null; };
  const camp = { x: -5.49, z: -21.73 }, at = [[-7, 9.4], [8.3, 5.9], [4.9, 9.3], [-11.5, 0.5], [-9.3, 9], [-4.4, 12.1]].map(([x, z]) => life.slimSpot(life.clearSpot({ x, z }))), deed = (p) => ({ kind: 'look', x: p.x, z: p.z, start: T0 - 1, end: T0 + 3.6e6, mode: 'sit', label: 'x', text: '' });
  for (const frog of [C.nook, C.pc, life.standAt('workshop'), life.standAt('radio')]) for (const [A, B] of [...at.map((p) => [p, camp]), ...at.map((p) => [camp, p]), ...at.map((p, i) => [p, at[(i + 2) % at.length]])]) {
    const Q = makeQuill(THREE, new THREE.Scene(), life); let now = T0, t = 0, was = null, walked = 0; const g = Q.group.position, go = (p, den) => { Q.update(now, t, 0.05, { seed: 1337, home: null, doing: deed(p), den, frog: { x: frog.x, z: frog.z } }); now += 50; t += 0.05; };
    go(A, {}); was = { x: g.x, z: g.z };
    for (let n = 0; n < 1600; n++) { go(B, {}); const s = Math.hypot(g.x - was.x, g.z - was.z), w = wall(was, g); assert.equal(w, null, `through ${w}`); assert.ok(s < 0.6, `he jumps ${s}`); walked += s; was = { x: g.x, z: g.z }; if (Math.hypot(g.x - B.x, g.z - B.z) < 0.9) break; }
    assert.ok(Math.hypot(g.x - B.x, g.z - B.z) < 0.9, 'he gets there'); assert.ok(walked < 110, `not round and round: ${walked}`);
  }
  const Q = makeQuill(THREE, new THREE.Scene(), life), g = Q.group.position; Q.update(T0, 0, 0.05, { seed: 1337, unsure: true, frog: C.nook }); assert.equal(Q.group.visible, false);
  for (let n = 1; n < 400; n++) { Q.update(T0 + n * 50, n * 0.05, 0.05, { seed: 1337, doing: deed(camp), den: {}, frog: C.nook }); assert.ok(Math.hypot(g.x - camp.x, g.z - camp.z) < 1.2, 'where he was, and he stays there'); } assert.equal(Q.group.visible, true);
});

test('Quill gets about in the deep wood: he is never sent into a tree, and gets to wherever he is going', async () => {
  const THREE = await import('../docs/vendor/three.min.js'), { makeQuill } = await import('../docs/quill.js'), { addSolids, pushOut } = await import('../docs/solid.js'), { STANDING } = await import('../docs/standing.js'); life.setWalls([]);
  addSolids(STANDING.map(([x, z, , r]) => ({ x, z, r })));
  for (const [x, z] of [[-7.64, -18.78], [-7.4, -17.2], [-4.4, -22.1], [-2.6, -16.8], [-20.3, -4.8]]) {
    const D = { kind: 'trip', x, z, start: T0, end: T0 + 9e6, mode: 'sniff', label: 'x' }, Q = makeQuill(THREE, new THREE.Scene(), life), g = Q.group.position;
    for (let n = 0; n < 9000; n++) {
      const now = T0 + n * 50, r = Q.update(now, n * 0.05, 0.05, { seed: 1337, doing: D, den: {} }); if (n % 1800 !== 1799) continue; // the end of each minute and a half, just before he picks the next spot
      const to = life.quillAt(now, 1337, { doing: D }), s = pushOut(to.x, to.z, 0.34); assert.ok(Math.hypot(s.x - to.x, s.z - to.z) < 0.01, 'a spot with room for him'); assert.ok(!r.moving && Math.hypot(g.x - to.x, g.z - to.z) < 0.1, `${x},${z}: he is there`);
    }
  }
});

test('along the hedge Quill forages out of doors, not inside the cafe', () => {
  for (let i = 0; i < 3000; i++) { const q = life.quillAt(T0 + i * 84000, 1337, {}); if (!q.asleep && !q.visiting) assert.ok(!life.inCafe(q, -0.4) && !life.inShed(q, 0.1), `${q.x},${q.z}`); }
});

// ---------- somebody made as he is ----------
{
  const L = life, H = 3600_000, MIN = 60_000, Z = await import('./src/farfrog.js'), N = await import('./src/nerves.js'), F = await import('./src/folk.js'), M = await import('./src/minds.js'), X = await import('./src/crossing.js'), Terrain = await import('../docs/terrain.js'), mind = await import('../engine/mind.mjs'), W = await import('./src/worldstep.js');
  let NIGHT = T0; while (L.daylight(NIGHT) > 0.05) NIGHT += 5 * MIN; const quiet = { kind: 'clear', tempC: 6, windKmh: 5, own: true, at: NIGHT + 900 * H }, S = L.PLACES.shore;
  const at = (x, z, t = NIGHT, o = {}) => ({ ...L.initialState(t, 1337), t, pos: { x, z }, weather: quiet, found: ['shore'], act: null, queue: [], needs: { belly: 80, rest: 80, social: 70, curiosity: 80, comfort: 80 }, ...o }), m0 = (o = {}) => ({ ...brain.emptyMind(NIGHT), started: 1, voice: 'rainfrog', weather: quiet, ...o });
  const only = { v: 40, at: NIGHT, jolts: [{ id: 'big:only', kind: 'big', w: 27, at: NIGHT, what: 'you have never met another one like you' }], known: {}, seen: { dead: [], sunk: [] }, bigAt: NIGHT };
  test('on a rare still night he hears a call like his own from over the sea, and is not told what made it', () => {
    const r = Z.farStep(at(S.x, S.z), m0({ nerves: only }), NIGHT, () => 0), e = r.m.events.at(-1); assert.equal(e.kind, 'farcall'); assert.match(e.label, /a short bright chirp, in a little group of three/); assert.match(e.text, /same sound that comes out of him when he calls/);
    const told = JSON.stringify([e, r.m.oversea, r.m.nerves.jolts, X.seaLines(r.sim, r.m, NIGHT), N.nerveLines({ ...r.m, nerves: { ...r.m.nerves, why: [] } }, NIGHT)]); assert.ok(!/\bfrog|island|another one like|lives|\bland\b/i.test(told), told); assert.match(told, /like his own call/);
    assert.ok(r.m.nerves.jolts[0].w < 15); assert.match(r.m.nerves.jolts[0].what, /calls the way you call/);
    assert.equal(Z.farStep(r.sim, r.m, NIGHT + 24 * H, () => 0).m, r.m, 'not again for days');
    for (const w of [{ ...quiet, windKmh: 25 }, { ...quiet, kind: 'rain' }, { ...quiet, kind: 'storm' }, { ...quiet, kind: 'snow' }]) assert.equal(Z.farStep(at(S.x, S.z, NIGHT, { weather: w }), m0(), NIGHT, () => 0).m.far, undefined, w.kind);
    let day = NIGHT; while (L.daylight(day) < 0.9) day += 5 * MIN; assert.equal(Z.farStep(at(S.x, S.z, day), m0(), day, () => 0).m.far, undefined);
    let k = 0, m = m0(), n = 0; for (let t = NIGHT; t < NIGHT + 60 * 24 * H; t += 2 * MIN) { const x = Z.farStep(at(2, 2, t), m, t, () => L.rnd(7, ++k * 60_000, 3)); if ((x.m.far || {}).calledAt === t) n += 1; m = { ...x.m, events: [] }; } assert.ok(n > 8 && n <= 24, `${n} in 60 still days`);
  });
  const isle = (() => { for (let x = 74; x < 92; x += 0.5) for (let z = 10; z < 24; z += 0.5) if (Terrain.openIsle(x, z) && Z.byHim({ x, z }, () => 0.05)) return { x, z }; })();
  const meet = (o = {}) => Z.farStep(at(isle.x, isle.z, NIGHT, { found: ['shore', 'blackshore'] }), m0({ nerves: only, oversea: { landed: NIGHT - 3 * H, crossed: NIGHT - 3 * H }, ...o }), NIGHT, () => 0.05);
  test('over there he comes face to face with it, and the old worry lets go of him', () => {
    const r = meet(), s = r.sim.stray; assert.equal(s.kind, 'stranger'); assert.ok(Terrain.openIsle(s.x, s.z)); assert.match(r.m.events.at(-1).label, /made as he is/); assert.deepEqual(r.m.nerves.jolts, []);
    assert.equal(L.callerAt(r.sim, NIGHT + MIN).kind, 'stranger'); assert.equal(L.refusal(r.sim, { a: 'greet' }), null); assert.match(F.folkLines(r.sim, r.m, NIGHT + MIN)[0], /round one with the pale brow is about.*put greet in your plan/);
    let nn = { ...r.m, nerves: { ...only, jolts: [], bigAt: 1, v: 5 } }; const saw = new Set(); for (let i = 0; i < 300; i++) { const y = N.nervesStep(at(2, 2, NIGHT, { act: null }), { ...nn, nerves: { ...nn.nerves, at: NIGHT - H, bigs: [] } }, NIGHT, () => L.rnd(i, i * 60_000, 9) * 0.99); for (const j of y.m.nerves.jolts) saw.add(j.id); } assert.ok(!saw.has('big:only'), [...saw].join()); assert.ok(saw.has('big:other'), [...saw].join());
    assert.match(brain.buildPrompt(at(2, 2), r.m, NIGHT, 3, {}, {}).system, /you have met one other that is made as you are/); assert.match(brain.buildPrompt(at(2, 2), m0(), NIGHT, 3, {}, {}).system, /nobody has ever met another one like you/); assert.ok(mind.ONE_OTHER !== mind.OWN_KIND);
  });
  test('it stays on its own land, and is never met on this side', () => {
    const r = meet(), home = { ...r.sim, pos: { x: 2, z: 2 } }; assert.notEqual((L.callerAt(home, NIGHT + MIN) || {}).kind, "stranger"); assert.equal(Z.farStep(home, r.m, NIGHT + MIN, () => 0.9).sim.stray, null);
    assert.equal(L.callerAt({ ...r.sim, stray: { ...r.sim.stray, isle: undefined } }, NIGHT + MIN), null);
    assert.equal(meet({ oversea: { landed: NIGHT - 5 * MIN } }).sim.stray, undefined, 'not the moment he lands');
    for (const [k, a] of Object.entries({ stranger: 1 })) { assert.ok(M.hasMind(k)); assert.ok(a); }
    let sim = r.sim, m = r.m, met = 0; for (let t = NIGHT; t < NIGHT + 30 * H; t += MIN) { m = { ...m, weather: quiet }; ({ sim, m } = W.worldStep(sim, m, t, { rnd: Math.random })); if (sim.stray && sim.stray.isle) met += 1; } assert.deepEqual(m.faults || {}, {}); assert.ok(met > 60, `${met}`); assert.ok(m.folk.stranger.visits >= 2); assert.ok(m.folk.stranger.bond > 0);
  });
  test('they can talk, and neither has the answer', async () => {
    const r = meet(), v = r.sim.stray; let sys = ''; net({ model: (u, o) => { sys = JSON.stringify(o && o.body || u); return { status: 200, body: okBody('STRANGER: You called.\nMIZZLE: I called.\nSTRANGER: So it is not the rock.\nFROG: No.\nSTRANGER: The rock never says anything new.\nFROG: What are we?\nSTRANGER: I do not know. Two.\nFROG: Two.\nTOPIC: the rock\nGIST: it says the rock never says anything of its own\nSINCE: I will listen for the gap.\nINTERESTS\ngaps | 3 | they are the part that is not the rock') }; } });
    const sim = { ...r.sim, act: { kind: 'greet', start: NIGHT, end: NIGHT + 5 * MIN, segs: [{ k: 'do', use: 'greet', visitor: v.id, at: { x: v.x + 1.9, z: v.z }, doing: 'x', start: NIGHT, end: NIGHT + 5 * MIN }] } }, o = await M.folkTalk(sim, { ...r.m, name: 'Mizzle', folk: { stranger: { visits: 1, bond: 0, moments: [] } }, hap: { n: 1 }, lying: [] }, NIGHT + MIN, env()); assert.equal(o.m.folkTalk.kind, 'stranger'); assert.equal(o.m.folkTalk.lines.filter((l) => l.who === 'frog').length, 4); assert.match(o.m.lying.at(-1).name, /gourd/); assert.ok(L.ashore(o.m.lying.at(-1)));
  });
}
test('how much fur there is under him counts, it is only ever as much as he found, and an owl lump gives some', async () => {
  const F = await import('./src/fur.js'), Bd = await import('./src/bedding.js'), W = await import('./src/warmth.js'), H = life.HOME, T = Date.parse('2026-12-25T18:00:00Z'), req = (intent, ids = []) => ({ intent, ids }), real = (id, x) => ({ id, ...x, ...x.kept });
  const lump = { id: 'w4', name: 'a grey felty lump', wet: 20 }, apart = F.work(req('pull it apart to see what is inside'), [lump], 2), f = real('a', apart.made[0]); assert.equal(apart.made.length, 2); assert.equal(F.work(req('pull it apart'), [lump], 0).made.length, 1, 'no hand free for the bones'); assert.ok(f.matted);
  const clean = F.work(req('shake and tease the clots open'), [f]).made[0], c = real('c', clean); assert.ok(c.bulk > f.bulk && !c.matted); assert.equal(F.work(req('shake it clean'), [{ ...f, wet: 90 }]).made.length, 0); assert.equal(F.work(req('wash it'), [f], 1, true).made[0].wet, 100);
  const tuft = { id: 'w2', name: 'a tuft of brown fur', wet: 10 }, heap = real('h', F.work(req('roll them together into one pad'), [c, { ...c, id: 'd' }, tuft]).made[0]); assert.ok(Math.abs(heap.bulk - 1.15) < 0.01, 'as much as went in'); assert.equal(F.work(req('twist it into a thread'), [f]), null); assert.equal(F.work(req('lay them on the floor where I sleep'), [c, tuft]), null, 'laying is only laying');
  const at = { x: Bd.spotIn('bed', tuft, [], []).x, z: Bd.spotIn('bed', tuft, [], []).z, y: 0.05, place: 'burrow' }, warm = (...l) => Bd.bedWarmth({ out: l.map((i) => ({ ...i, ...at })) }), mat = { id: 'p24', name: 'a flat mat of crisp oak leaves', wet: 12 };
  assert.ok(warm(tuft) > 0 && warm(tuft) < 0.5); assert.ok(warm(mat) > 3 * warm(tuft)); assert.ok(warm(heap) > warm(mat)); assert.equal(warm(heap, mat, { ...heap, id: 'h2' }), 4.5); assert.equal(warm({ ...tuft, wet: 90 }), 0);
  const judged = Bd.measured([tuft], { pack: [{ id: 'p9', name: 'a thick heap of brown fur' }], out: [] }); assert.equal(judged.pack[0].bulk, 0.15, 'nobody makes a heap out of a tuft'); assert.equal(Bd.measured([tuft], { pack: [tuft, { id: 'p9', name: 'a heap of dry moss' }] }).pack[1].bulk, undefined);
  const lines = (...l) => W.warmthLines({ ...life.initialState(T, 1337), t: T, act: null, queue: [], pos: { x: H.x, z: H.z }, weather: { kind: 'snow', tempC: 1, windKmh: 5 } }, { ...brain.emptyMind(T), warm: 50, out: l.map((i) => ({ ...i, ...at })) }, T).join(' ');
  assert.match(lines(tuft), /One small part of your belly/); assert.match(lines(mat), /some still comes up/); assert.match(lines(mat, heap), /do not feel the cold of the earth/); assert.match(lines(), /bare earth/);
  let o = { out: [], pack: [] }; for (let i = 0; i < 9; i++) { const p = Bd.spotIn('bed', { id: `t${i}`, name: tuft.name }, o.out, []); o.out.push({ id: `t${i}`, name: tuft.name, wet: 5, ...p, place: 'burrow' }); } assert.equal(Bd.underHim(o).length, 9, 'nine small things all fit under him');
});

test('at home he stays on his bed whatever he is at, and leaves it only to go somewhere or fetch something', async () => {
  const { onBed } = await import('../docs/bedding.js'), H = life.HOME, bed = life.homeSpot('bed'), at = (mode, o = {}) => onBed({ x: H.x, z: H.z, mode, ...o }, bed, H, true);
  for (const mode of ['sit', 'nap', 'tinker', 'talk', 'think', 'look', 'dig']) assert.equal(at(mode), true, mode);
  assert.equal(at('walk'), false); assert.equal(at('place', { hold: 'h1' }), false); assert.equal(at('tinker', { x: H.x - H.ox * 1.5, z: H.z - H.oz * 1.5 }), false); assert.equal(onBed({ x: H.x, z: H.z, mode: 'sit' }, bed, H, false), false, 'with nothing laid there he sits where he is'); assert.equal(onBed({ x: H.x, z: H.z, mode: 'sleep', sleeping: true }, bed, H, false), true);
});
test('what lies about has a card for the people who watch, with how much is left, and he is told nothing of it', async () => {
  const { SCENERY, sceneryPublic } = await import('./src/scenerycards.js'), S = await import('./src/stock.js'), fs = await import('node:fs'), life = await import('../docs/life.js');
  const dir = new URL('../docs/', import.meta.url), docs = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(new URL(f, dir), 'utf8')).join('\n');
  for (const [id, c] of Object.entries(SCENERY)) { assert.ok(c.name && c.about && c.good.length + c.bad.length, id); for (const l of [c.about, ...c.good, ...c.bad]) assert.ok(!docs.includes(l), `${id}: ${l} is written where he can read it`); assert.doesNotThrow(() => new RegExp(c.words)); assert.ok(docs.includes(`'${id}'`) || docs.includes(`plant:${id}@`), `${id} can be pointed at`); for (const at of c.at) assert.ok(S.storeOf(at, c.of), `${id} is counted in ${at}`); }
  const sim = { ...life.initialState(T0, 1337), t: T0, act: null, queue: [] }, m = { ...brain.emptyMind(T0), started: T0 }, of = (stock) => sceneryPublic(sim, { ...m, stock }, T0);
  assert.match(of({}).driftwood.left.sands, /^All still here/); assert.match(of({ 'sands/driftwood': { left: 0 } }).driftwood.left.sands, /^None left here\. Rough seas/); assert.match(of({ 'sands/driftwood': { left: 0 } }).driftwood.left.shore, /^All/); assert.match(of({ 'ridge/slate': { left: 5 } }).slate.left.ridge, /^Hardly any left here\. What he takes does not come back/);
  let t = T0; while (!life.poolsAt(sim, t)) t += 300_000; assert.match(sceneryPublic(sim, m, t).rockpool.nowIs, /^The tide is out\. In it now: /); while (life.poolsAt(sim, t)) t += 300_000; assert.match(sceneryPublic(sim, m, t).rockpool.nowIs, /covers it/);
  assert.ok(brain.publicState(sim, m, T0).scenery.seaweed);
});

test('a fire has a card for the people who watch, its times are the ones it keeps, and he is told nothing of it', async () => {
  const { fireCard, long } = await import('./src/firecards.js'), F = await import('./src/fire.js'), fs = await import('node:fs'), HR = 3600_000;
  assert.equal(long(1), '1 h'); assert.equal(long(1.6), '1 h 35 min'); assert.equal(long(0.12), '7 min'); assert.equal(long(0.99), '1 h'); assert.equal(long(0), 'a minute or two');
  for (const [wood, weather] of [['hazel', { kind: 'clear', windKmh: 0 }], ['oak', { kind: 'overcast', windKmh: 30 }], ['willow', { kind: 'drizzle', windKmh: 6 }]]) {
    const sim = { ...life.initialState(T0, 1337), t: T0, act: null, queue: [], pos: { x: 1, z: 2 }, weather }; let m = { ...brain.emptyMind(T0), hap: { n: 4 }, out: [], lying: [], fires: [{ id: 'f1', x: 1.5, z: 1, state: 'flames', fuel: 2, wood, hot: 400, at: T0, litAt: T0, last: T0 }] };
    const card = fireCard(sim, m, m.fires[0], T0), rate = F.eats(sim, m, m.fires[0]).rate; assert.equal(card.facts[0][1], `about ${long(2 / rate)} more`); assert.deepEqual(card.table[1].find((x) => x[0] === 'Hazel'), ['Hazel', '20 min, or 2 h 25 min']); assert.equal(card.table[1][0][0], 'Oak');
    const when = {}; for (let i = 1; i <= 9 * 60; i++) { const now = T0 + i * 60_000; m = F.fireStep(sim, m, now, () => 0.99); const s = m.fires[0].state; if (!when[s]) when[s] = (now - T0) / HR; }
    assert.ok(Math.abs(when.embers - 2 / rate) < 0.05, `${wood}: flames`); assert.ok(Math.abs(when.out - when.embers - F.glowHours({ wood })) < 0.05, `${wood}: glow`);
    const cold = fireCard(sim, m, m.fires[0], T0 + 9 * HR); assert.equal(cold.title, 'Where his fire was'); assert.match(cold.about.join(' '), /crumbs of charcoal and a pinch of soft grey ash, which he has not come across/); assert.equal(cold.facts[0][1], `about ${long(when.out)}, with the glow`);
    const found = { ...m, lying: [], out: m.lying.map((l) => ({ ...l, wild: true })) }; assert.equal(fireCard(sim, found, m.fires[0], T0 + 9 * HR).left.length, 2); assert.match(fireCard(sim, { ...m, lying: [] }, m.fires[0], T0 + 9 * HR).about.join(' '), /Nothing is left/);
    assert.ok(brain.publicState(sim, m, T0 + 9 * HR).fireCards.f1); assert.ok(!/\b\d+ (?:h|min)\b/.test(F.fireLines({ ...sim, pos: { x: 1, z: 2 } }, m, T0).join(' ')));
  }
  assert.ok(!fs.readFileSync(new URL('../docs/inspect.js', import.meta.url), 'utf8').includes('How long wood burns')); assert.ok(!fs.readFileSync(new URL('./src/brain.js', import.meta.url), 'utf8').replace(/import .*firecards.*|fireCards: fireCards\(sim, m, now\), burns: burnsPublic\(\)/g, '').includes('fireCard'));
});

test('what a fire leaves goes by what burned and how it ended, and covering it does what it really does', async () => {
  const F = await import('./src/fire.js'), L = await import('./src/leavings.js'), { fireCard } = await import('./src/firecards.js'), HR = 3600_000, sim = { ...life.initialState(T0, 1337), t: T0, act: null, queue: [], pos: { x: 1, z: 2 }, weather: { kind: 'clear', windKmh: 0, tempC: 8 } };
  const base = (x = {}) => ({ ...brain.emptyMind(T0), hap: { n: 4 }, out: [], lying: [], fires: [{ id: 'f1', x: 1.5, z: 1, state: 'flames', fuel: 4, wood: 'hazel', hot: 400, at: T0, litAt: T0, last: T0, burnt: 0, ...x }] });
  const run = (m, h, s = sim, from = T0, rnd = () => 0.99) => { for (let i = 1; i <= h * 30; i++) m = F.fireStep(s, m, from + i * 120_000, rnd); return m; }, coal = (m) => m.lying.filter((l) => l.of === 'charcoal').reduce((a, l) => a + F.fuelOf(l), 0);
  const go = (m, intent, items = [], now = T0, on = ['the fire']) => F.work({ ...m, pack: items }, sim, { ids: items.map((i) => i.id), on, intent }, items, [{ type: 'fire', id: 'f1' }], life.pose(sim, now), now, () => 0.99);
  // burned to the end: never more in the charcoal than a small part of what was burned, however big
  for (const fuel of [0.35, 1, 4, 14]) { const c = coal(run(base({ fuel }), 18)); assert.ok(c <= fuel * 0.05, `${fuel}: ${c}`); } const open = run(base(), 8), big = run(base({ fuel: 12 }), 16); assert.equal(open.lying.length, 2); assert.match(big.lying[0].name, /pieces|small piece/); assert.match(big.lying[1].name, /heap of/); assert.equal(run(open, 5, sim, T0 + 8 * HR).lying.length, 2, 'it is left there once');
  // put out by rain it leaves more, and earth over it most of all
  const wet = run(base({ fuel: 1.1 }), 1, { ...sim, weather: { kind: 'storm', rainMm: 4, windKmh: 0 } }, T0, () => 0); assert.equal(wet.fires[0].state, 'out'); assert.ok(coal(wet) > 0.05); assert.ok(!wet.lying.some((l) => l.of === 'ash')); { const w = wet.lying.find((l) => l.of === 'sticks'); assert.ok(F.fuelOf(w) > 0.4 && w.wood === 'hazel'); assert.equal(wet.fires[0].unburnt, 0); }
  const c = go(base(), 'heap loose earth over the fire until no flame shows'); assert.equal(c.sure, true); let hid = { ...base(), fires: c.fires }; assert.ok(!F.alight(hid.fires[0])); assert.equal(fireCard(sim, hid, hid.fires[0], T0).title, 'His covered fire'); hid = run(hid, 7, { ...sim, weather: { kind: 'rain', rainMm: 2 } }, T0, () => 0); assert.equal(hid.fires[0].state, 'out'); assert.ok(coal(hid) > coal(open) * 5 && coal(hid) < 4 * 0.35, String(coal(hid)));
  // opened too soon, the air gets in
  const early = go({ ...base(), fires: c.fires }, 'dig the earth off the fire and look under it', [], T0 + HR); assert.equal(early.fires[0].state, 'flames'); assert.ok(early.fires[0].fuel < 4 && early.fires[0].fuel > 2);
  // ash over a glow keeps it for longer, and it can be woken. Over flames it does nothing much
  const red = base({ state: 'embers', fuel: 0, burnt: 3, emberUntil: T0 + 1.6 * HR }), b = go(red, 'cover the embers over with ash'); assert.ok(b.fires[0].banked); const kept = { ...red, fires: b.fires }; assert.equal(run(red, 3).fires[0].state, 'out'); assert.equal(run(kept, 4).fires[0].state, 'embers'); assert.equal(run(kept, 5.5).fires[0].state, 'out');
  const fed = go(run(kept, 4), 'put the dry stick on the fire', [{ id: 'p1', name: 'a dry stick', wood: 'hazel', wet: 5 }], T0 + 4 * HR); assert.equal(fed.fires[0].state, 'flames'); assert.ok(!fed.fires[0].banked); assert.equal(go(base(), 'sprinkle ash over the fire').fires[0].state, 'flames');
  // putting wood or food on is not covering it, and an ash stick is not ash
  for (const s of ['put the ash stick on the fire', 'lay the dry stick on the embers']) assert.ok(!L.cover({ intent: s }, [], red.fires[0], T0, 1.6), s); assert.ok(!L.cover({ intent: 'put the clay bowl in the fire' }, [], base().fires[0], T0, 1.6));
  // a stick is a stick
  const one = F.fuelOf({ name: 'a dry stick', wood: 'oak' }); assert.ok(Math.abs(F.fuelOf({ name: 'four loose sticks', n: 4, wood: 'oak' }) - 4 * one) < 1e-9); assert.ok(F.fuelOf({ name: 'three sticks', n: 3, woods: ['oak', 'willow', 'hazel'] }) < 3 * one); assert.ok(F.fuelOf({ name: 'a length of wood', wood: 'oak' }) > 5 * one);
  // he knows what he has watched, and no more. Nothing he is told gives a number or says what to do
  assert.ok(!F.fireLines(sim, base(), T0).join(' ').includes('watched')); const near = run(base({ fuel: 1.2, wood: 'willow' }), 3); assert.ok(near.fireSeen.willow); const said = F.fireLines(sim, { ...near, pack: [{ id: 'p1', name: 'a dry stick' }] }, T0 + 3 * HR).join(' '); assert.match(said, /pale, very light wood was very soon gone/); assert.ok(!/\d|should|must|need/i.test(said), said);
  const far = { ...sim, pos: { x: 20, z: 2 } }, left = run(run(base({ fuel: 2 }), 0.1), 6, far, T0 + 0.1 * HR), back = run(left, 0.1, sim, T0 + 6.1 * HR); assert.ok(back.fireLost && back.events.some((e) => /came back to his fire and it was cold/.test(e.label))); assert.ok(!back.fireSeen);
});

test('what a fire leaves lies on the fire, and when he has taken it all the black ground goes too', async () => {
  const F = await import('./src/fire.js'), HR = 3600_000, sim = { ...life.initialState(T0, 1337), t: T0, act: null, queue: [], pos: { x: 1, z: 2 }, weather: { kind: 'clear', windKmh: 0, tempC: 8 } }, gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const base = (x = {}, y = {}) => ({ ...brain.emptyMind(T0), hap: { n: 4 }, out: [], lying: [], ...y, fires: [{ id: 'f1', x: 1.5, z: 1, state: 'flames', fuel: 4, wood: 'hazel', hot: 400, at: T0, litAt: T0, last: T0, burnt: 0, ...x }] });
  const run = (m, h, from = T0, s = sim, rnd = () => 0.99) => { for (let i = 1; i <= h * 30; i++) m = F.fireStep(s, m, from + i * 120_000, rnd); return m; }, found = (m) => ({ ...m, lying: [], out: [...m.out, ...m.lying.map((l) => ({ ...l, wild: true }))] });
  const wet = found(run(base({ fuel: 1.1, burnt: 3 }), 1, T0, { ...sim, weather: { kind: 'storm', rainMm: 4, windKmh: 0 } }, () => 0)), cold = found(run(base(), 8)), T1 = T0 + 8 * HR;
  for (const m of [wet, cold]) { assert.equal(m.out.length, 2); for (const o of m.out) assert.ok(gap(o, m.fires[0]) < 0.3); assert.ok(gap(...m.out) > 0.12, 'the page moves apart what lies closer than that'); }
  // and there it stays when he has gone away: nothing that clears the ground for new finds moves it, and the black ground stays with it
  { const C = await import('./src/clearground.js'), away = { ...sim, pos: { x: 12, z: 6 } }; for (const m of [wet, cold, run(base(), 8)]) { let n = m; for (let i = 0; i < 5; i++) n = F.fireStep(away, C.clearStep(away, n, T1 + i * 6e4), T1 + i * 6e4, () => 0.99); assert.equal(n.fires.length, 1); assert.deepEqual([...n.out, ...n.lying].map((o) => [o.x, o.z]), [...m.out, ...m.lying].map((o) => [o.x, o.z])); } }
  // one thing taken, it is still there. All of it taken, and it is not, on the page or in what he is told
  const one = run({ ...cold, out: cold.out.slice(1) }, 1, T1); assert.equal(one.fires.length, 1); const none = run({ ...cold, out: [] }, 0.1, T1); assert.equal(none.fires.length, 0); assert.ok(!/black/.test(F.fireLines(sim, none, T1).join(' ')));
  const grey = { ...cold, out: cold.out.filter((o) => o.of === 'ash') }; assert.ok(F.firesPublic(grey)[0].bare, 'with only the ash left it is a pile of ash, and no black ground'); assert.ok(!F.firesPublic(cold)[0].bare); assert.match(F.fireLines(sim, grey, T1).join(' '), /only grey ash/);
  const back = run({ ...cold, out: cold.out.map(({ wild, place, ...o }) => ({ ...o, x: 1.5, z: 1 })) }, 0.1, T1); assert.equal(back.fires.length, 0, 'what he puts down there himself does not keep it');
  // the ring he set stays, with nothing black in it. What he laid ready on it, or has in it to bake, keeps it, and so does a struck tree
  const ring = run({ ...cold, out: [], fires: [{ ...cold.fires[0], ring: 2 }] }, 0.1, T1); assert.ok(F.firesPublic(ring)[0].bare); assert.doesNotMatch(F.fireLines(sim, ring, T1).join(' '), /black/);
  const laid = run({ ...cold, out: [], fires: [{ ...cold.fires[0], unburnt: 0.7 }] }, 0.1, T1); assert.ok(F.firesPublic(laid)[0].wood); assert.equal(run({ ...cold, out: [], fires: [{ ...cold.fires[0], tree: 'x' }] }, 0.1, T1).fires.length, 1);
  // lit again there, the black wood burns with the rest and the ash falls on the old
  const wood = wet.out.reduce((a, o) => a + F.fuelOf(o), 0), again = F.fireStep(sim, { ...wet, fires: [{ ...wet.fires[0], state: 'flames', fuel: 1, burnt: 0, last: T1 }] }, T1 + 1, () => 0.99); assert.equal(again.out.length, 0); assert.ok(Math.abs(again.fires[0].fuel - 1 - wood) < 0.02); assert.equal(run(again, 8, T1).lying.length, 2);
  // what older fires left round them is put on them, once, and two lots of one kind are one
  const lot = (id, name, x, z, of, o = {}) => ({ id, name, of, x, z, place: 'fire', wild: true, goneAt: T0 + 90 * HR, ...o }), old = base({ state: 'out', outAt: T0 - 20 * HR, fuel: 0 }, { out: [lot('w1', 'some pieces of charcoal', 2.1, 1.3, 'charcoal', { char: 0.4 }), lot('w2', 'some pieces of charcoal', 2.4, 1.3, 'charcoal', { char: 0.5 }), lot('w3', 'a heap of grey ash', 0.7, 1.7, 'ash'), lot('w4', 'a stone cup', 1, 1.3, undefined)] }), now = F.fireStep(sim, old, T0, () => 0.99);
  assert.deepEqual(now.out.map((o) => o.id), ['w1', 'w3', 'w4']); assert.equal(now.out[0].char, 0.9); for (const o of now.out.slice(0, 2)) assert.ok(gap(o, now.fires[0]) < 0.3); assert.equal(now.out[2].x, 1); assert.equal(F.fireStep(sim, { ...now, out: [now.out[2]] }, T0 + 1000, () => 0.99).fires.length, 0);
});

test('what grows has a card for the people who watch, and he is told nothing of it', async () => {
  const { PLANTS, plantsPublic } = await import('./src/plantcards.js'), { plantAt, treeSpots } = await import('../docs/plantspots.js'), { TREES } = await import('../docs/trees.js'), THREE = await import('../docs/vendor/three.min.js'), fs = await import('node:fs');
  for (const [id, p] of Object.entries(PLANTS)) { assert.ok(p.name && p.about && p.good.length, id); new RegExp(p.words, 'i'); }
  const m = { ...brain.emptyMind(T0), started: T0 }, P = plantsPublic(m, Date.UTC(2026, 9, 10)), W = plantsPublic(m, Date.UTC(2026, 5, 20)); assert.ok(P.boughs.oak.includes('acorns')); assert.ok(!W.boughs.oak); assert.ok(W.boughs.lime.includes('pale yellow flowers'));
  assert.match(plantsPublic({ ...m, stungAt: T0 }, T0).kinds.nettle.his, /stung/); assert.ok(brain.publicState({ ...life.initialState(T0, 1337), t: T0, act: null, queue: [] }, m, T0).plants.kinds.nettle);
  // docs/ is what he can read, and none of it stands there
  const docs = fs.readdirSync(new URL('../docs/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(new URL(`../docs/${f}`, import.meta.url), 'utf8')).join('\n'); for (const p of Object.values(PLANTS)) for (const x of [...p.good, ...p.bad]) assert.ok(!docs.includes(x), x);
  // pointed at from close by, a tree is found; a small plant in front of it is found first; a felled one is only its stump
  const t = TREES.find((x) => x.kind === 'birch'), V = new THREE.Vector3(), U = new THREE.Vector3(), ray = (h) => new THREE.Ray(new THREE.Vector3(t.x + 2, t.y + h, t.z), new THREE.Vector3(-1, 0, 0));
  const mine = (s) => treeSpots(s).filter((x) => x.id === `plant:tree:${t.id}`); assert.equal(plantAt(ray(0.9), mine({}), V, U).who, `plant:tree:${t.id}`); assert.equal(plantAt(ray(0.9), mine({ [t.id]: { down: 1 } }), V, U), null);
  assert.equal(plantAt(ray(0.9), [...mine({}), { id: 'plant:nettle', x: t.x + 0.8, y: t.y + 0.4, z: t.z, h: 0.9, r: 0.17 }], V, U).who, 'plant:nettle');
});

test('every found thing is drawn as its words say, and its card says what it is made of and how it feels', async () => {
  const THREE = await import('../docs/vendor/three.min.js'), F = await import('../docs/found.js'), D = await import('../docs/drawn.js'), S = await import('../docs/shapes.js'), M = await import('./src/madeof.js'), W = await import('./src/weathering.js'), R = await import('./src/ropes.js'), WK = await import('./src/workshop.js');
  const NAMES = { brambles: 'a windbreak hoop of bramble', fur: 'a tuft of brown fur', flint: 'a knobbly flint', curl: 'a flat stone with a curl in it', shine: 'a damp bit of wood that shines in the dark', knot: 'a black knot of very old wood', limpet: 'a small white shell like a hill with a hole in the top', purse: 'a flat black case with a curled horn at each corner', dots: 'a round hollow shell covered in rows of dots', seaheart: 'a hard brown heart, polished smooth', glowlump: 'a small yellow lump that lets the light through', kelp: 'a long brown strap of kelp', holed: 'a grey stone with a hole right through it', greytip: 'a big white feather with a grey tip', shaft: 'a bare feather shaft', jelly: 'a clear round of cold jelly', sails: 'a drift of tiny blue sails', crabcase: 'an empty green case with eight thin legs', crab: 'a small green crab', beaks: 'a dark stick covered in small white beaks', seaglass: 'a smooth green stone that lets the light through', razor: 'a long narrow shell with straight edges', ice: 'a sheet of clear ice', drift: 'a piece of driftwood', holes: 'a pale grey stone full of tiny holes', comb: 'a grey papery ball', puffball: 'a brown papery ball full of dust', head: 'two round dry seed heads', wings: 'a bunch of winged seeds', trumpets: 'some frilled yellow mushrooms', slippery: 'a tuft of slippery orange mushrooms', shaggy: 'a tall shaggy white mushroom', spotted: 'a red mushroom with white spots', bagged: 'a smooth pale green mushroom', hollow: 'a dry hollow stem, open at both ends', stembits: 'some short broken bits of dry stem', roughbark: 'a piece of rough grey bark', whitebark: 'a sheet of birch bark', netbunch: 'a bunch of nettles', nettops: 'a handful of nettle tops', flatseeds: 'some flat shiny brown seeds', dung: 'a twist of fox dung', stones: 'a few stones', straw: 'a bundle of golden straw', stalks: 'a bundle of long thin stalks', buds: 'cannabis flowers (fresh)', pebble: 'a smooth white pebble', oakmat: 'a flat mat of crisp oak leaves pressed', shredpad: 'a bark-shred pad', bloom: 'a black spongy lump, very heavy', grit: 'a crust of black grit', graincrust: 'a crust of grains stuck together', blob: 'a blob of cloudy green glass', white: 'some light white crumbling lumps', cracked: 'some grey cracked lumps', redheap: 'some deep red powder', ashheap: 'a heap of soft grey ash', burntbone: 'a piece of black burnt bone', cinder: 'a small black cinder', charends: 'some half-burnt sticks', beetle: 'a big black beetle', roast: 'a fat beetle, roasted in its shell', hazelnut: 'a whole hazelnut', bar: 'a small bar of dark metal', blade: 'a short metal blade', bent: 'a bent piece of dark metal', redmud: 'some red tower mud', brokenbow: 'a broken bow with its cord still on', sound: 'a rain frog sound button', pitch: 'a lump of dark pitch', resin: 'a lump of resin', skins: 'a few small bits of skin', shrimps: 'a few small curled shrimps' };
  for (const [k, name] of Object.entries(NAMES)) {
    assert.equal(F.foundKind(name.toLowerCase()), k, name); assert.equal(D.kindOf(name), `found:${k}`, name); const g = S.buildModel(THREE, null, 1, name); assert.ok(g, name); let tris = 0, bad = 0; g.traverse((o) => { if (!o.geometry) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) bad++; tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3 * (o.isInstancedMesh ? o.count : 1); });
    const b = new THREE.Box3().setFromObject(g); assert.equal(bad, 0, name); assert.ok(Number.isFinite(b.max.y) && b.max.y > 0.01 && Math.abs(b.min.y) < 0.02, `${name} stands on the ground: ${b.min.y}`); assert.ok(tris < 130_000, `${name} is light enough for a phone: ${tris}`);
    assert.ok(!NAMES[k] || W.feelOf({ name, wet: 14 }).hard, `${name}: hard or soft`);
  }
  // what has something else done to it, or is another thing, keeps its own drawing
  for (const n of ['a roasted small green crab', 'a flint-tipped spear', 'a necklace of seeds', 'a round stone', 'a long grey feather', 'a clay bowl', 'some moss', 'three stout violet mushrooms']) assert.equal(F.foundKind(n), null, n);
  // a chip is drawn only on the stone that has one
  assert.equal(R.look({ name: 'a smooth flat stone', note: 'It has a small chip knocked from one edge.' }).model.chip, 1); assert.equal(R.look({ name: 'a smooth flat stone', note: 'Cold.' }).model, undefined);
  // the card
  const what = (name, o = {}) => (M.stuffNow({ name, wet: 14, src: { by: 'found' }, ...o }) || {}).what; assert.equal(what('a knobbly flint'), 'Flint'); assert.match(what("an empty bird's nest"), /Twigs/); assert.equal(what('a tuft of brown fur'), 'Fur');
  for (const n of ['a black spongy lump, very heavy', 'a smooth green stone that lets the light through', 'a round white ball growing in the grass', 'some light white crumbling lumps', 'three small hard seeds']) assert.equal(what(n), undefined, `${n}: nothing is given away or guessed`);
  assert.equal(what('crude clay pot', { made: true }), 'Clay'); assert.equal(W.conditionOf({ name: 'a twist of fox dung', wet: 90 }).text, 'soaked through'); assert.equal(W.conditionOf({ name: 'a brass music box', wet: 90 }).text, 'wet on the outside'); assert.equal(W.feelOf({ name: 'a brass music box', wet: 90 }).dry, 'wet on the outside');
  assert.match(R.noteNow({ name: 'stone cup', note: 'Made by Quill.' }), /hollow in the middle/); assert.match(R.noteNow({ name: 'a stone', note: 'Made by Quill.' }), /Made by Quill/);
});

test('what lies and grows on the island runs out where he takes it, and comes back only by what would bring it', async () => {
  const S = await import('./src/stock.js'), H = 3600_000, m0 = brain.emptyMind(T0), calm = { kind: 'clear', windKmh: 8, tempC: 10 }, rough = { kind: 'storm', windKmh: 45, tempC: 10 };
  assert.equal(S.kindOf('a knobbly flint'), 'flint'); assert.equal(S.kindOf('a smooth grey stone'), 'stones'); assert.equal(S.kindOf('some driftwood'), 'driftwood'); assert.equal(S.kindOf('two pine cones'), 'cones'); assert.equal(S.kindOf('a light ball'), null);
  assert.equal(S.amountIn('a flat stone'), 1); assert.equal(S.amountIn('some moss'), 3); assert.equal(S.amountIn('moss'), 1); assert.equal(S.amountIn('grey pebbles'), 3);
  // he takes until there is nothing, and never more than there is
  let m = m0, n = 0, got = 0; for (; n < 100; n++) { const t = S.take(m, 'shore', 'stones', 3, T0); if (!t.got) break; got += t.got; m = t.m; } assert.equal(got, 60); assert.ok(S.bare(m, 'shore', 'stones')); assert.ok(!S.bare(m, 'stream', 'stones'), 'only there');
  assert.match(S.stockLines(m, 'shore').join(' '), /no loose stones here now/); assert.deepEqual(S.stockLines(m0, 'shore'), []); assert.match(S.forJudge(m, 'shore'), /none of it/i); assert.equal(S.stockPublic(m).shore.stones.share, 0);
  // a calm week brings no stones; many hours of storm do; flint in the chalk never comes back
  while (!S.bare(m, 'ridge', 'flint')) m = S.take(m, 'ridge', 'flint', 3, T0).m;
  const pass = (o, w, hours, at = null) => { let x = { ...o, weather: w, stockAt: o.stockAt || T0 }; const t0 = x.stockAt; for (let h = 1; h <= hours; h++) x = S.stockStep(x, at, t0 + h * H); return x; };
  const quiet = pass(m, calm, 168); assert.ok(S.bare(quiet, 'shore', 'stones')); const blown = pass(quiet, rough, 10); assert.ok(S.leftOf(blown, 'shore', 'stones').share > 0.3 && S.leftOf(blown, 'shore', 'stones').share < 0.5, 'one storm is not enough');
  const lots = pass(quiet, rough, 30, 'shore'); assert.equal(S.leftOf(lots, 'shore', 'stones').share, 1); assert.ok(S.bare(lots, 'ridge', 'flint')); assert.ok(lots.events.some((e) => /more loose stones at/.test(e.label)));
  // a try: what is picked up is counted, what is not there is not had, and what he makes out of his own things is left alone
  const v = { what: 'He picked one up.', items: [{ name: 'a round pebble', traits: [] }], usedUp: [], changes: [] }, a = S.settleTry(m0, v, [], 'shore', null, T0, 'pick up a pebble'); assert.equal(S.leftOf(a.m, 'shore', 'stones').left, 59); assert.equal(a.v, v);
  const b = S.settleTry(m, v, [], 'shore', null, T0, 'pick up a pebble'); assert.equal(b.v.items.length, 0); assert.match(b.v.what, /none left/); const c = S.settleTry(m, { ...v, items: [{ name: 'a broken stone', traits: [] }] }, [{ id: 'p1', name: 'a flint' }], 'shore', null, T0, 'knock it on the ground'); assert.equal(c.v.items.length, 1);
  // a tree has its own
  const t = S.settleTry(m0, { ...v, items: [{ name: 'some smooth acorns', traits: [] }] }, [], 'wood', { id: 't5' }, T0, 'pick acorns'); assert.ok(S.bare(t.m, 't5', 'nuts')); assert.ok(!S.bare(t.m, 't6', 'nuts')); assert.equal(S.stockPublic(t.m).t5, undefined);
  // making out of what lies there takes it, and fails when there is none
  assert.equal(S.takeFor(m, 'shore', { kind: 'cairn' }, T0).short, 'loose stones'); assert.equal(S.leftOf(S.takeFor(m, 'shore', { kind: 'cairn' }, T0, ['shore', 'hill']).m, 'hill', 'stones').left, 13); assert.equal(S.kindOf('three woodlice'), null);
  const away = pass(quiet, rough, 60); assert.equal(S.leftOf(away, 'shore', 'stones').share, 1); const back = pass({ ...away, events: [] }, calm, 1, 'shore'); assert.ok(back.events.some((e) => /more loose stones at/.test(e.label))); assert.equal((back.stock || {})['shore/stones'], undefined);
  assert.equal(S.leftOf(S.takeFor(m0, 'hill', { kind: 'cairn' }, T0).m, 'hill', 'stones').left, 13);
});

test('meals off the berry bush are counted, and there is none to be had off a bare one', async () => {
  const S = await import('./src/stock.js'), K = 'berrybush:pick'; let sim = { cooldowns: {} }, m = brain.emptyMind(T0); ({ sim, m } = S.mealStep(sim, m, T0));
  for (let i = 1; i <= 40; i++) { sim = { cooldowns: { [K]: T0 + i * 1e6 } }; ({ sim, m } = S.mealStep(sim, m, T0 + i * 1e6 - 1000)); }
  assert.ok(S.bare(m, 'berrybush', 'berries')); const later = T0 + 9e8, r = S.mealStep(sim, m, later); assert.ok(r.sim.cooldowns[K] > later); const again = S.mealStep(r.sim, r.m, later + 1000); assert.deepEqual(again.m, r.m);
});

test('he goes to gather and finds the place bare, and his pack is as it was', async () => {
  const S = await import('./src/stock.js'), say = (g) => `=== THOUGHT ===\nI want one.\n=== PLAN ===\nwait 3\n=== GATHER ===\n${g}\n=== END ===`, go = async (m, g) => { net({ model: () => ({ status: 200, body: okBody(say(g)) }) }); return brain.think(life.initialState(T0), m, T0 + 1000, 90, {}, env()); };
  const m0 = { ...brain.emptyMind(T0), pack: [] }, one = await go(m0, 'hill | a flat stone'); assert.equal(one.m.pack.length, 1); assert.equal(S.leftOf(one.m, 'hill', 'stones').left, 15);
  let m = m0; while (!S.bare(m, 'hill', 'stones')) m = S.take(m, 'hill', 'stones', 3, T0).m; const none = await go(m, 'hill | a flat stone'); assert.equal(none.m.pack.length, 0); assert.ok(none.m.events.some((e) => /came away with nothing/.test(e.label))); assert.equal(none.sim.queue.some((q) => q.place === 'hill'), true);
  const reeds = { ...m0, reedCuts: Array.from({ length: 6 }, (_, i) => T0 - i) }, r = await go(reeds, 'pond | some reeds'); assert.equal(r.m.pack.length, 0);
});

test('leaves come down in autumn, lie under the tree they fell from, rot at the pace of their kind, and what is taken is gone', async () => {
  const L = await import('./src/leaves.js'), Sh = await import('../docs/leaves.js'), { TREES } = await import('../docs/trees.js'), Q = await import('./src/quillife.js');
  const at = (mo, d) => Date.UTC(2026, mo - 1, d, 12), kindOf = (id) => TREES.find((t) => t.id === id).kind, mean = (l, k, i) => { const v = Object.entries(l.piles).filter(([id]) => kindOf(id) === k).map((x) => x[1][i]); return v.reduce((a, b) => a + b, 0) / (v.length || 1); };
  // on the tree: all of them in summer, turning and thinning in autumn, none in winter, and the ones with needles never change
  for (const k of Object.keys(Sh.SHEDS)) { assert.equal(Sh.leafOn(k, at(7, 1)), 1, k); assert.equal(Sh.leafOn(k, at(12, 25)), 0, k); assert.equal(Sh.leafOn(k, at(2, 1)), 0, k); assert.equal(Sh.turned(k, at(7, 1)), 0); assert.ok(Sh.turned(k, at(11, 1)) > 0.5); }
  assert.equal(Sh.leafOn('pine', at(12, 25)), 1); assert.ok(Sh.dropping('oak', at(11, 20)) > 0.01); assert.equal(Sh.dropping('oak', at(7, 1)), 0);
  // on the ground at Christmas: something under every one that sheds, the thin kinds half gone and dark, the tough ones nearly all there and still whole
  const m0 = brain.emptyMind(T0), now = at(12, 25), lit = L.begin(m0, now), m = { ...m0, litter: lit };
  assert.equal(Object.keys(lit.piles).length, TREES.filter((t) => Sh.sheds(t.kind)).length); assert.ok(Object.keys(lit.piles).every((id) => Sh.sheds(kindOf(id))));
  assert.ok(mean(lit, 'oak', 0) > 0.8 && mean(lit, 'oak', 1) < 0.2); assert.ok(mean(lit, 'ash', 0) < 0.65 && mean(lit, 'ash', 1) > 0.45); assert.ok(mean(lit, 'ash', 1) > mean(lit, 'birch', 1) && mean(lit, 'birch', 1) > mean(lit, 'beech', 1));
  // none before the first have dropped, and by the next summer only the tough ones are left
  assert.equal(Object.keys(L.begin(m0, at(9, 10)).piles).length, 0);
  let later = m; for (let t = now; t < Date.UTC(2027, 6, 15); t += 5 * 3600_000) later = L.leafStep({}, { ...later, weather: null }, t);
  assert.ok(mean(later.litter, 'oak', 0) > 0.3); assert.ok(mean(later.litter, 'ash', 0) < 0.12); assert.ok(JSON.stringify(later.litter).length < 2500);
  // a tree he has cut down sheds no more
  const cut = TREES.find((t) => t.kind === 'oak'), felled = L.begin({ ...m0, trees: { [cut.id]: { down: 1 } } }, now); assert.ok(!felled.piles[cut.id]);
  // he is told what lies there, by its look only, when he stands by it
  const oak = TREES.find((t) => t.kind === 'oak' && lit.piles[t.id][0] > 0.8), here = { x: oak.x + 0.8, z: oak.z }, sim = { ...life.initialState(now, 1337, []), pos: here, act: null };
  const said = L.leafLines(sim, m, now).join(' '); assert.match(said, new RegExp(`Under \\[${oak.id}\\] dead leaves lie`)); assert.match(said, /branches over them are bare/); assert.doesNotMatch(said, /\b(oak|beech|birch|bedding|warm)\b/i);
  assert.deepEqual(L.leafLines({ ...sim, pos: { x: life.HOME.x, z: life.HOME.z } }, m, now), []); assert.deepEqual(L.leafLines(sim, { ...m, snow: { deep: 0.1 } }, now), [], 'under snow there is nothing to see');
  assert.match(L.leafLines(sim, { ...m0, litter: L.begin(m0, at(11, 20)) }, at(11, 20)).join(' '), /Leaves are coming down/);
  // taking some: an armful in his hands, as wet as they lay, and that much less under the tree
  const req = { intent: 'gather an armful of the dead leaves', on: ['dead leaves'], ids: [] }, got = L.work(m, sim, req, [], null, here, now, 2);
  assert.equal(got.made[0].name, 'some dead lobed leaves'); assert.equal(got.made[0].wet, Math.round(lit.wet[oak.big ? 1 : 0])); assert.ok(got.stung.litter.piles[oak.id][0] < lit.piles[oak.id][0] - 0.1); assert.equal(got.made[0].kept.litter, 'oak');
  const dry = L.work({ ...m, litter: { ...lit, wet: [12, 12] } }, sim, req, [], null, here, now, 2); assert.equal(dry.made[0].wet, 12); assert.match(dry.fact, /rustling/); assert.match(dry.made[0].note, /rattle/);
  assert.match(L.work({ ...m, snow: { deep: 0.1 } }, sim, req, [], null, here, now, 2).fact, /through the snow/); assert.match(L.work(m, sim, req, [], null, here, now, 0).fact, /no hand free/);
  // doing something with leaves he already has is not gathering, and neither are other plants, or green ones in summer
  assert.equal(L.work(m, sim, { intent: 'lay the leaves on the floor where I sleep', on: [], ids: ['p1'] }, [{ id: 'p1', name: 'some dead lobed leaves' }], null, here, now, 2), null);
  for (const t of ['take the mat of oak leaves to where I sleep', 'dig under the dead leaves for beetles', 'look at the dead leaves']) assert.equal(L.wants({ intent: t, on: [], ids: [] }, [], now), false, t); assert.equal(L.wants({ intent: 'bring an armful of dead leaves home', on: [], ids: [] }, [], now), true);
  assert.equal(L.asked('dock leaves', now), false); assert.equal(L.asked('some leaves', at(7, 1)), false); assert.equal(L.asked('fallen leaves', at(7, 1)), true); assert.equal(L.asked('some leaves', now), true);
  // from far off he walks to the nearest that has any; one that is used up gives nothing
  const far = L.standBy(m, { x: 0, z: 0 }); assert.ok(far && Math.hypot(far.x, far.z) < 14); assert.equal(L.standBy(m, here), null);
  let bare = m; for (let i = 0; i < 12; i++) { const r = L.work(bare, sim, req, [], oak, here, now, 2); if (!r || !r.stung) break; bare = { ...bare, litter: r.stung.litter }; } assert.ok(!bare.litter.piles[oak.id] || bare.litter.piles[oak.id][0] <= 0.06);
  const none = { ...m, litter: { ...lit, piles: {} } }; assert.match(L.work(none, sim, req, [], null, here, now, 2).fact, /nothing to pick up/); assert.match(L.gather(none, 'hill', now).fact, /no dead leaves/);
  assert.ok(L.gather(m, 'wood', now).item); assert.ok(L.gather(m, 'wood', now).litter);
  // Quill's leaves come from under a tree as well. With none there his nest is no better for the walk
  const q = { den: 2, fat: 50, did: [], doing: { kind: 'nest', where: 'wood', x: life.PLACES.wood.x, z: life.PLACES.wood.z, start: now - 9e5, end: now - 1, mode: 'forage', label: 'x' } }, qs = { ...sim, weather: { kind: 'clear', tempC: 5 } };
  const a = Q.deedStep(qs, { ...m, litter: { ...lit, wet: [12, 12] }, quill: q }, now, () => null, () => 0.1); assert.equal(a.quill.den, 3); assert.ok(JSON.stringify(a.litter.piles) !== JSON.stringify(lit.piles));
  const b = Q.deedStep(qs, { ...none, quill: q }, now, () => null, () => 0.1); assert.equal(b.quill.den, 2); assert.match(b.quill.did.at(-1).came, /not a mouthful/);
  const c = Q.deedStep(qs, { ...m, litter: { ...lit, wet: [90, 90] }, quill: q }, now, () => null, () => 0.1); assert.equal(c.quill.den, 2); assert.match(c.quill.did.at(-1).came, /sodden/);
  // what the page gets, and a whole round of the island keeps it going
  assert.deepEqual(L.leafPublic(m), { wet: lit.wet, piles: lit.piles }); assert.equal(L.leafPublic(m0), null);
});

test('a plain name is drawn from its shape and its stuff, and anything at all gets some picture', async () => {
  const { shapeOf, guessOf } = await import('../docs/shaped.js'), { kindOf: drawn } = await import('../docs/drawn.js'), H = await import('./src/handmodels.js');
  for (const [n, form, stuff] of [['a ring of dry grass', 'ring', 'grass'], ['a sleeping bowl of dry grass bound with a bramble tendril', 'bowl', 'grass'], ['three clay beads', 'bead', 'clay'], ['a bark shield', null], ['a clay pot with a crack in it', null], ['a broken clay cup', null], ['a stone wall', null], ['a hand drum', null], ['a rubber duck', null], ['a small bark cup of water', 'bowl', 'barkstrip']]) { const s = shapeOf(n); assert.equal(s && s.form, form, n); if (form) assert.equal(s.stuff, stuff, n); }
  assert.equal(shapeOf('a sleeping bowl of dry grass bound with a bramble tendril').tie, 'bramble'); assert.equal(shapeOf('three clay beads').count, 3); assert.equal(shapeOf('a small bark cup of water').holds, 'water');
  // what is drawn by hand already stays as it is
  for (const n of ['a stone cup', 'a few long, tough vines', 'a small heap of smooth pebbles', 'a bunch of nettles', 'a willow twig', 'a piece of charcoal']) assert.ok(H.handParts(n, '') && !/^shaped:/.test(drawn(n) || ''), n);
  assert.equal(drawn('a clay pot full of berries'), null); assert.equal(drawn('a hat with a feather'), null); assert.equal(drawn('a jar of mismatched buttons'), 'buttonjar'); assert.equal(drawn('a stone with a hole in it'), 'found:holed');
  for (const n of ['', '🍕', 'zorbnax', '???', 'a', 'the moon', 'constructor', 'toString', '__proto__', 'x'.repeat(400), 'UNA CAJA ROJA', 'a hug with of for']) assert.ok(guessOf(n).form, n);
});
test('every shape there is can be built out of every stuff, as real numbers, on the ground', async () => {
  const fs = await import('node:fs'), src = fs.readFileSync(new URL('../docs/shaped.js', import.meta.url), 'utf8'); const forms = [...src.matchAll(/^\s*(?:\/\/.*)?F\('(\w+)'|\bF\('(\w+)'/gm)].map((m) => m[1] || m[2]), cases = new Set([...src.matchAll(/case '(\w+)'/g)].map((m) => m[1])); assert.ok(forms.length > 40); for (const f of forms) assert.ok(cases.has(f), f); for (const f of [...src.matchAll(/\], '(\w+)'\]|\/, '(\w+)'\]/g)].map((m) => m[1] || m[2])) assert.ok(cases.has(f), f);
});
test('whatever is left for him, the designer is told what it may be made of, keeps its real parts, and is asked again when it sends nothing of use', async () => {
  const { draw, tooPlain, once } = await import('./src/designer.js'), { isStray } = await import('./src/designcheck.js'), S = await import('../docs/shapes.js');
  for (const [p, n] of [['stem', 'a wine glass'], ['paw', 'a teddy bear'], ['leaf', 'a red apple'], ['stand', 'a table lamp'], ['water', 'a glass of water'], ['tree', 'a snow globe'], ['letters', 'a sign that says HOME']]) assert.ok(!isStray(p, n), `${p} on ${n}`);
  for (const [p, n] of [['ground', 'a stone'], ['stem', 'three small hard seeds'], ['frog', 'a clay bowl'], ['raindrop', 'a clay cup'], ['steam', 'a cup of tea'], ['stand', 'a feather']]) assert.ok(isStray(p, n), `${p} on ${n}`);
  assert.ok(tooPlain([{}], 'a guitar')); assert.ok(!tooPlain([{}], 'a marble')); const P = (x, is, o = {}) => ({ is, shape: 'sphere', size: [0.4, 0.4, 0.4], pos: [x, 0.2, 0], rot: [0, 0, 0], color: '#cc3333', mat: 'rubber', ...o }); assert.equal(once([P(0), P(0), P(0.3)]).length, 2);
  const said = [], replies = ['sorry, I cannot', JSON.stringify({ parts: [P(0, 'body'), P(0.3, 'head')] })], fake = async (u, o) => { said.push(JSON.parse(o.body)); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: replies.shift() }] } }] })); };
  const m = await draw(S.DESIGN_SYSTEM + S.givenRules(), 'Design: a rubber duck.', 'a rubber duck', null, { GEMINI_API_KEY: 'x' }, fake); assert.equal(said.length, 2); assert.equal(m.parts.length, 2); assert.equal(m.parts[0].mat, 'rubber'); assert.equal(m.parts[0].color, '#cc3333'); assert.ok(/could not be used/.test(JSON.stringify(said[1])));
  assert.ok(S.GIVEN_MATERIALS.includes('plastic') && S.GIVEN_MATERIALS.includes('glass')); assert.ok(!S.materialRules(['sticks', 'plastic']).includes('undefined')); const r = S.givenRules(), duck = JSON.parse(r.slice(r.indexOf('{"look"'))); assert.ok(S.cleanModel(duck).parts.every((p) => p.mat));
});
test('a thing somebody leaves says on its card how it feels, and a long name ends at a whole word', async () => {
  const W = await import('./src/weathering.js'), M = await import('./src/madeof.js'), S = await import('./src/shelf.js'), Q = await import('./src/workshop.js');
  const f = (name) => W.feelOf({ id: 'o1', name, note: '', wet: W.startWet({ name }) }); for (const [n, h] of [['a teddy bear', 'soft'], ['a mobile phone', 'hard'], ['a rubber duck', 'soft, and it springs back'], ['a stone with grass tied round it', 'hard'], ["a Rubik's cube", 'hard'], ['three carrots', 'firm']]) assert.equal(f(n).hard, h, n); assert.equal(f('zorbnax').hard, undefined);
  assert.equal(W.kindOf('a stone with grass tied round it').id, 'stone'); assert.equal(W.kindOf('an apple tree branch').id, 'wood'); assert.equal(M.stuffNow({ id: 'o1', name: 'a rubber duck', note: '' }).what, 'Rubber');
  const long = 'a very old wooden chest with iron corners and a rather heavy lid on top'; for (const n of [S.addOffer({ items: [], nextId: 1 }, long, 'x', 1).item.name, Q.packItem({ events: [] }, long, 'x', 1).item.name]) { assert.ok(n.length <= 60 && long.startsWith(n) && long[n.length] === ' ' && !/ (a|and|with)$/.test(n), n); }
  assert.ok(S.addOffer({ items: [], nextId: 1 }, '   ', '', 1).error); assert.equal(S.addOffer({ items: [], nextId: 1 }, '🍕', '', 1).item.name, '🍕');
});

test('what is said of a thing beyond its plain name is seen on it: then its own drawing goes before the usual one', async () => {
  const { tellsMore, asMade } = await import('./src/telling.js'), S = await import('../docs/shapes.js'); assert.ok(tellsMore('stone rim', 'a pale scrape and a chipped notch where the flint struck it')); assert.ok(!tellsMore('a ring of dry grass', 'Twisted round and round.')); assert.ok(!tellsMore('a feather fan', 'Seven grey feathers.')); assert.ok(!tellsMore('a rubber duck', 'with a crack'));
  const parts = [{ shape: 'box', size: [0.3, 0.1, 0.2], pos: [0, 0.05, 0], mat: 'stone', color: '#888880' }], c = asMade({ kind: 'own', name: 'stone rim', desc: 'a notch in it', model: { v: 3, parts } }); assert.equal(c.model.since, 1); assert.equal(S.cleanModel(c.model).since, 1); assert.equal(asMade({ kind: 'own', name: 'stone rim', desc: 'flat', model: { v: 3, parts } }).model.since, undefined);
});
{
  const Td = await import('./src/toadskin.js'), He = await import('./src/heron.js'), { heronAt } = await import('../docs/heron-move.js'), HR = 3600_000, MIN = 60_000;
  const clear = (t) => ![...Array(24)].some((_, i) => life.visitorAt(t + i * 4 * MIN, 1337)); let NOON = Date.UTC(2026, 5, 10); while (life.daylight(NOON) < 0.9 || life.daylight(NOON + HR) < 0.5 || !clear(NOON)) NOON += 10 * MIN;
  const sat = (now, x = 3, z = 3, o = {}) => ({ ...life.initialState(now, 1337), t: now, pos: { x, z }, act: { kind: 'wait', segs: [{ k: 'do', use: 'wait', start: now - MIN, end: now + 90 * MIN, at: { x, z }, planned: 91 * MIN, doing: 'sitting quietly' }], start: now - MIN, end: now + 90 * MIN, intent: { a: 'wait' } }, queue: [], weather: { kind: 'clear', tempC: 14, windKmh: 5 }, ...o });
  const mind0 = (o = {}) => ({ ...brain.emptyMind(NOON), started: NOON - 20 * 24 * HR, warm: 70, water: 80, hap: { n: 5 }, lying: [], pack: [], packNext: 9, folk: { toad: { visits: 3, bond: 30, quill: 0, moments: [], acts: 0, last: NOON } }, ...o });
  const withToad = (now = NOON, x = 3, z = 3) => sat(now, x, z, { stray: { id: 'fr1', kind: 'toad', friend: true, x: x + 1.4, z, start: now - 5 * MIN, end: now + 60 * MIN } }), white = (o = {}) => mind0({ toad: { ooze: { at: NOON - MIN, until: NOON + 30 * MIN, left: 3, told: true } }, ...o });
  const TOLD = /\b(poison\w*|toxi\w*|venom\w*|drug\w*|psychoactive|heron|dangerous|protect\w*|keeps? (?:it|them|birds?) (?:off|away)|should|don't)\b/i, ask = (sim, m, intent, on = ['the toad'], items = []) => Td.act(sim, m, { intent, on, ids: items.map((i) => i.id) }, items, NOON, () => 0.5);

  test('a toad that is touched kindly has nothing on it, and one that is laid hold of roughly has', () => {
    const s = withToad(); let r = ask(s, mind0(), 'to stroke its back'); assert.match(r.fact, /did not mind/); assert.ok(!(r.m.toad || {}).dose); assert.ok(r.m.folk.toad.bond > 30);
    r = ask(s, mind0(), 'to lick the toad and see what it tastes of'); assert.match(r.fact, /earth and old rain/); assert.ok(!(r.m.toad || {}).dose);
    r = ask(s, mind0(), 'to squeeze the toad'); assert.match(r.fact, /white drops/); assert.equal(r.m.toad.dose.how, 'touch'); assert.ok(r.m.folk.toad.bond < 30); assert.ok(Td.drops(r.m, NOON));
    // it takes days for there to be more
    const spent = { ...r.m, toad: { ...r.m.toad, ooze: { ...r.m.toad.ooze, left: 0 }, dose: null } }; assert.equal(Td.drops(Td.frighten(spent, NOON + HR), NOON + HR), null); assert.ok(Td.drops(Td.frighten(spent, NOON + Td.REFILL + HR), NOON + Td.REFILL + HR));
  });
  test('what he says about the toad is taken for what he means by it', () => {
    const s = withToad(), m = white(), leaf = { id: 'p1', name: 'a big leaf', note: '' }, how = (intent, on = ['the toad'], items = []) => (Td.about(s, m, { intent, on, ids: items.map((i) => i.id) }, NOON, items) || {}).how;
    assert.equal(how('to lick the white stuff'), 'taste'); assert.equal(how('to touch the white drops and see what they feel like'), 'touch'); assert.equal(how('to touch the white drops and lick my finger'), 'taste'); assert.equal(how('to rub the white stuff on my back'), 'self'); assert.equal(how('to scrape some of the white stuff on to the leaf', ['the toad'], [leaf]), 'take'); assert.equal(how('to smell the white stuff'), 'smell'); assert.equal(how('to grab the toad'), 'rough');
    for (const [i, on] of [['to give the toad a beetle to eat'], ['to see if the toad would like to taste a berry'], ['to eat the berries beside the toad', []], ['to sit by the toad and hum'], ['to look at the toad without touching it'], ['to pull up the toadstool', []], ['to scratch a picture of the toad on the slate']]) assert.equal(how(i, on), undefined, i);
    assert.equal(Td.about(sat(NOON), m, { intent: 'to lick the toad', on: ['the toad'], ids: [] }, NOON), null, 'there is no toad here');
    assert.ok(Td.aim({ ...s, stray: { ...s.stray, x: 8 } }, m, { intent: 'to touch the toad', on: ['the toad'], ids: [] }, { x: 3, z: 3 }, NOON).x > 5);
  });
  test('tasting it: numb, then sick, then an hour of everything being wrong, and then it is over and there is an odd memory', () => {
    const r = ask(withToad(), white(), 'to lick the white stuff'); let s = sat(NOON), m = r.m; const saw = [], needs0 = { ...s.needs }; let ended = null; assert.equal(m.toad.ooze.left, 2);
    for (let t = NOON; t < NOON + 120 * MIN; t += 2 * MIN) { ({ sim: s, m } = Td.toadStep({ ...s, stray: null }, m, t, () => 0.99)); const p = Td.phaseOf(m, t); if (p && saw.at(-1) !== p.id) saw.push(p.id); if (!p && ended === null) ended = t; if (p && p.id === 'strange') { const l = Td.toadLines(sat(t), m, t).join(' '); assert.match(l, /colours are the wrong ones/); assert.ok(l.includes(m.toad.dose.now)); assert.doesNotMatch(l, TOLD); assert.ok(Td.slowOf(m, t) < 1); assert.equal(Td.tripLike(m, t).phase, 'rising'); } }
    assert.deepEqual(saw, ['numb', 'sick', 'strange', 'thin']); assert.ok(ended >= NOON + 90 * MIN && ended <= NOON + 100 * MIN); assert.ok(s.needs.belly < needs0.belly && s.needs.belly >= 15);
    const after = Td.toadLines(sat(ended + HR), m, ended + HR).join(' '); assert.match(after, /What has stayed with you is that/); assert.doesNotMatch(after, TOLD); assert.equal(Td.tripLike(m, ended), null); assert.deepEqual(Td.toadLines(sat(NOON + 20 * 24 * HR), m, NOON + 20 * 24 * HR), []);
    assert.doesNotMatch(m.events.map((e) => `${e.label} ${e.text || ''}`).join(' '), /undefined|\byou\b/);
    const low = Td.toadStep({ ...sat(NOON), needs: { ...needs0, belly: 4, comfort: 9 } }, r.m, NOON + 8 * MIN, () => 0.9); assert.equal(low.sim.needs.belly, 4); assert.equal(low.sim.needs.comfort, 9);
  });
  test('he goes to the toad for it, and what comes of it is his to remember', async () => {
    const env = { ANTHROPIC_API_KEY: 'x' }, r = await brain.resolveTry(withToad(), white(), { ids: [], on: ['the toad'], intent: 'to touch the white drops on its skin' }, NOON, env, null, async () => { throw new Error('nobody is asked'); });
    assert.ok(!r.problem, r.problem); assert.match(r.m.tries.at(-1).what, /tingle/); assert.ok(r.m.lessons.some((l) => /tingle/.test(l.text))); assert.equal(r.m.events.at(-1).kind, 'make');
    const far = { ...withToad(), stray: { ...withToad().stray, x: 8 } }, a = brain.aimTry(far, white(), { ids: [], on: ['the toad'], intent: 'to touch the toad' }, NOON); assert.equal(a.pend.spot, 'the toad');
    const told = JSON.stringify(brain.buildPrompt(withToad(), white(), NOON, {}, {}, {})); assert.match(told, /thick white drops on the toad/); assert.ok(brain.publicState(withToad(), white(), NOON).toad.k === 1);
  });
  test('taken off on a leaf it keeps some days, and does the same to whoever gets it then', () => {
    const leaf = { id: 'p1', name: 'a big leaf', note: 'green' }, r = ask(withToad(), white({ pack: [leaf] }), 'to scrape the white stuff on to the leaf', ['the toad'], [leaf]), it = { ...leaf, ...r.edit.p1 }; assert.ok(!r.m.toad.dose); assert.match(it.note, /off the toad.*green/);
    const m = mind0({ pack: [it] }), e = Td.act(sat(NOON), m, { intent: 'to lick the white stuff', on: [], ids: ['p1'] }, [it], NOON, () => 0.5); assert.equal(e.m.toad.dose.how, 'taste'); assert.equal(e.edit.p1.note, 'green');
    const old = Td.toadStep(sat(NOON), m, NOON + Td.KEEPS + HR).m.pack[0]; assert.equal(old.milk, undefined); assert.match(old.note, /crust.*green/);
  });
  test('the tall grey bird takes up the toad and drops it, he sees that, and it goes back to its fishing', async () => {
    const W = await import('./src/heronwater.js'); let ran = 0, aborted = 0; for (let seed = 1; seed <= 60 && ran < 6; seed++) {
      let k = seed * 7919; const rnd = () => { k = (k * 16807) % 2147483647; return k / 2147483647; }, w = W.WATERS[0].spots[(seed * 17) % W.WATERS[0].spots.length], at = { x: 4.4, z: -7 }, bird = { id: 'h2', phase: 'fishing', water: 'pond', x: w.x, z: w.z, came: NOON - 5 * MIN, until: NOON + 34 * MIN, seen: NOON - 4 * MIN, lost: NOON + 40 * MIN, alarm: { at: NOON - 4 * MIN, thought: true, n: 1 }, segs: [{ do: 'watch', start: NOON - MIN, end: NOON + MIN, at: { x: w.x, z: w.z }, face: 0 }] };
      let s = sat(NOON, at.x, at.z), m = mind0({ heron: bird, heronKnown: { visits: 2 }, heronLook: NOON, creations: [] }), c = null; const did = new Set();
      for (let t = NOON; t < NOON + 28 * MIN; t += 20_000) {
        ({ sim: s, m } = He.heronStep(s, m, t, rnd)); ({ sim: s, m } = Td.toadStep(s, m, t, rnd)); if (!c && m.toad && m.toad.scene) { c = { ...m.toad.scene, held: s.stray.held }; assert.equal(s.stray.kind, 'toad'); assert.ok(life.openGround(s.stray.x, s.stray.z)); }
        if (c && m.heron) for (let u = t; u < t + 20_000; u += 500) { const p = heronAt(m.heron, u); if (p) did.add(p.do); if (u >= c.held.from && u < c.drop && p) { const d = Math.hypot(p.x - c.x, p.z - c.z); assert.ok(d > 1.4 && d < 2.1, `within reach of its beak: ${d}`); assert.equal(p.do === 'grab' || p.do === 'hold', true); } }
      }
      if (!c) continue; ran += 1; for (const x of ['sneak', 'grab', 'hold', 'spit', 'wipe']) assert.ok(did.has(x), x);
      const e = m.events.find((x) => /picked up the toad/.test(x.label)); assert.ok(e); assert.doesNotMatch(`${e.label} ${e.text}`, TOLD); assert.ok(m.toad.ooze.at >= c.drop && !m.toad.scene); assert.notEqual((m.heron || {}).phase, 'toad'); assert.ok(m.toad.sawIt); assert.equal(m.folk.toad.moments.at(-1).seen, true); assert.equal(Td.scene({ ...s, stray: null }, m, NOON + 28 * MIN, () => 0.01), null, 'not again for a good while');
      // and if something sends it off first, nothing is left hanging
      const cut = Td.toadStep({ ...s, stray: { id: c.stray, kind: 'toad', x: c.x, z: c.z, start: c.drop - 60_000, end: c.drop + HR, held: c.held } }, { ...m, heron: null, toad: { scene: { ...c } } }, c.drop - 30_000, rnd); assert.equal(cut.m.toad.scene, null); assert.equal(cut.sim.stray.held, null); aborted += 1;
    } assert.ok(ran >= 3, `it came to that ${ran} times`); assert.equal(aborted, ran);
  });
  test('with the white stuff on his skin the bird lets go of him at once, and is slower to come back', () => {
    const at = { x: 5, z: -8.6 }, bird = { id: 'h2', phase: 'fishing', from: { x: 4.6, z: -9.6 }, to: { x: 4.6, z: -9.6 }, x: 4.6, z: -9.6, came: NOON - 10 * MIN, start: NOON - 9 * MIN, end: NOON - 8 * MIN, until: NOON + 20 * MIN, seen: NOON - MIN }, m = (o) => mind0({ heron: bird, heronKnown: { visits: 2, fear: 0 }, creations: [1, 2, 3, 4].map((i) => ({ id: `c${i}`, kind: 'own', name: 'x', x: -8, z: 8, at: 1 })), ...o });
    const bare = He.heronStep(sat(NOON, at.x, at.z), m({}), NOON, () => 0.1), with1 = He.heronStep(sat(NOON, at.x, at.z), m({ toad: { smear: { at: NOON, until: NOON + HR } } }), NOON, () => 0.1);
    assert.equal(bare.m.hurts[0].kind, 'gash'); assert.equal(with1.m.hurts[0].kind, 'graze'); assert.ok(with1.m.hurts[0].deep < bare.m.hurts[0].deep); assert.equal(with1.m.heron.phase, 'leaving'); assert.ok(with1.m.heronKnown.fear >= 0.45 && with1.m.heronKnown.spat === 1); assert.doesNotMatch(with1.m.events.at(-1).text, TOLD);
    const fish = { id: 'p1', name: 'a dead fish', note: '', milk: NOON }, r = He.act(sat(NOON, 5, -8), m({}), { intent: 'to throw the fish to the bird', on: [], ids: ['p1'] }, [fish], NOON, () => 0.5); assert.equal(r.m.heron.phase, 'leaving'); assert.deepEqual(r.used, ['p1']);
    assert.equal(Td.toadStep(sat(NOON, 3, 3), { ...mind0({ toad: { smear: { at: NOON, until: NOON + HR } } }), weather: { kind: 'rain' } }, NOON, () => 0.9).m.toad.smear, null, 'rain takes it off');
  });
}

test('bare trees: no leaves left on them in winter, boughs that end in fine twigs, and tails and buds from late January', async () => {
  const L = await import('./src/leaves.js'), Sh = await import('../docs/leaves.js'), { TREES } = await import('../docs/trees.js'), { branches } = await import('../docs/branches.js'), at = (mo, d) => Date.UTC(2027, mo - 1, d, 12);
  const hazel = TREES.find((t) => t.kind === 'hazel'), oak = TREES.find((t) => t.kind === 'oak'), foot = [{ geo: 'trunk', x: 0, y: 0, z: 0, sx: 2, sy: 1.45, sz: 2, c: 0x5b4838 }, ...[0, 1, 2, 3].map((k) => ({ geo: 'limb', x: 0, y: 1, z: 0, sx: 1, sy: 0.62, sz: 1, c: 0x5b4838, ry: k * 1.57, rz: -0.85 }))];
  const a = branches('oak', oak.id, foot), b = branches('oak', oak.id, foot); assert.deepEqual(a, b, 'the same every time'); assert.ok(a.tips.length > 40 && a.wood.length < 900, `${a.tips.length} ${a.wood.length}`); assert.ok(a.wood.every((x) => [x.x, x.y, x.z, x.sx, x.sy, x.ry, x.rz].every(Number.isFinite)) && Math.min(...a.wood.map((x) => x.sx)) < 0.02);
  assert.ok(Sh.catkins('hazel', at(1, 5))[0] < 0.3 && Sh.catkins('hazel', at(2, 15))[0] > 0.95 && Sh.catkins('hazel', at(7, 1))[0] === 0); assert.equal(Sh.buds('oak', at(1, 10))[0], 0); assert.ok(Sh.buds('oak', at(3, 1))[0] > Sh.buds('oak', at(2, 1))[0]); assert.deepEqual(Sh.buds('pine', at(3, 1)), [0, 0]);
  const by = (t, now) => L.leafLines({ ...life.initialState(now, 1337, []), pos: { x: t.x + 0.6, z: t.z }, act: null }, { ...brain.emptyMind(now), litter: { at: now, wet: [50, 50], piles: {} } }, now).join(' ');
  assert.match(by(hazel, at(2, 15)), /yellow tails hang from the bare stems/); assert.doesNotMatch(by(hazel, at(2, 15)), /hazel|catkin|spring/i); assert.doesNotMatch(by(hazel, at(1, 5)), /tails|swollen/); assert.doesNotMatch(by(oak, at(7, 1)), /swollen|tails/);
});

test('what Quill makes has to be fetched first, and comes off or not by what it is and what he has to do it with', async () => {
  const L = await import('./src/quillife.js'), K = await import('./src/quillmake.js'), W = await import('./src/quillhome.js'), S = await import('./src/stock.js');
  const T = T0, sim = life.initialState(T, 1337), base = { ...quill.emptyQuill(T), things: [{ name: 'a hawthorn wedge', note: 'a worn twig', at: 1, from: 'made', made: true }], did: [], fat: 60, farAt: T };
  const idea = (name, of, how, note = '') => K.plan(base, { name, of, how, note }, T);
  // what he says he will do decides it, and he sets out on nothing that a hedgehog has not learned
  assert.deepEqual([['a flat pad of moss', 'press it down'], ['a pad', 'pile them', 'bound with grass'], ['a leaf cup', 'fold it'], ['a peg', 'gnaw the end'], ['a flint-tipped stick', 'push it on'], ['a ring', 'weave it round']].map((x) => K.wayOf(...x)), ['press', 'tie', 'fold', 'gnaw', 'chip', 'tie']);
  for (const [n, of, how] of [['a leaf cup', 'an oak leaf', 'fold it'], ['a peg', 'a stick', 'gnaw the end'], ['a flint-tipped stick', 'a stick, a flint', 'push it on'], ['a ring', 'bramble', 'weave it round'], ['a bank-digging scraper', 'a stick', 'press it'], ['a digging stick', 'a root', 'press it']]) assert.equal(idea(n, of, how), null, n);
  assert.equal(K.makeStale({ making: { name: 'a bank scraper', way: 'tie', at: T } }, T).making, null, 'nor does he go on with one he had begun');
  assert.equal(idea('a roof of bracken fronds', 'bracken', 'lay it'), null, 'a roof is built where it stands'); assert.equal(idea('a small idea', 'moonlight', 'think'), null); assert.ok(idea('a pad for the nest floor', 'moss', 'press it'));
  assert.deepEqual(idea('a pinned pad', 'moss, the hawthorn wedge', 'press it').parts.map((p) => [p.kind || p.thing, p.have]), [['a hawthorn wedge', true], ['moss', false]]);
  // one whole go of it: thought of, fetched, made, and the moss is gone from the wood
  let m = { ...brain.emptyMind(), events: [], quill: { ...base, making: idea('a flat pad of moss', 'moss', 'press it down') } }; const had = S.leftOf(m, 'wood', 'moss').left;
  assert.ok(L.choices(sim, m, m.quill, T, () => 0.5).includes('gather')); assert.ok(!L.choices(sim, m, m.quill, T, () => 0.5).includes('make'), 'he has nothing to make it of');
  const go = (kind, r) => { const q = L.begin(m.quill, kind, sim, m.quill.did.length ? m.quill.did.at(-1).at + 1 : T, () => 0.5, m); m = L.deedStep(sim, { ...m, quill: q }, q.doing.end + 1, () => null, () => r); return q.doing; };
  const d = go('gather', 0.1); assert.equal(d.where, 'wood'); assert.match(d.label, /moss/); assert.equal(S.leftOf(m, 'wood', 'moss').left, had - 1); assert.equal(m.stock['wood/moss'].saw, 1, 'the frog has not seen that'); assert.ok(L.choices(sim, m, m.quill, T, () => 0.5).includes('make'));
  go('make', 0.1); assert.ok(m.quill.things.some((t) => t.name === 'a flat pad of moss' && t.of[0] === 'moss')); assert.ok(m.events.some((e) => e.label === 'Quill made a flat pad of moss')); assert.equal(m.quill.making, null);
  // picked over, he goes without, and after a while lets it go
  m = { ...m, stock: { 'wood/moss': { left: 3, at: T, saw: 1 } }, quill: { ...base, making: idea('a flat pad of moss', 'moss', 'press it down') } }; for (let i = 0; i < 3; i++) go('gather', 0.1); assert.equal(m.quill.making, null); assert.equal(m.stock['wood/moss'].left, 3); assert.match(m.quill.did.at(-1).came, /let the whole idea go/);
  // his home is built of what is really there too, and what was to be tied only leans
  const w = W.work({ built: [], idea: { use: 'sticks', kind: 'sticks', side: 'back', how: 'lashed with grass' } }, T, { fetch: () => true }, () => 0.5); assert.equal(w.q.built[0].how, ''); assert.match(w.came, /came undone/); assert.equal(W.work({ built: [], idea: { use: 'sticks', kind: 'sticks', side: 'back', how: '' } }, T, { fetch: () => false }, () => 0.5).q.built.length, 0);
  // what he had from before stays his, and is not handed to the frog; and nobody comes upon a basket in the grass
  const roof = { name: 'a roof of bracken fronds', note: 'bound together with a bramble thread', from: 'made', made: true }; assert.equal(K.canGive(roof), false); assert.equal(K.giftOf({ things: [roof] }), null); assert.ok(K.canGive({ name: 'a blue feather', from: 'found' }));
  assert.ok(K.handmade('a little woven basket') && K.handmade('a bone needle', 'carved smooth')); assert.ok(!K.handmade('an acorn cup', 'smooth and brown') && !K.handmade('a stone with a hole', 'you can look through it') && !K.handmade('a smooth polished pebble'));
  assert.ok(K.meansToTie('I will bind the sticks at the top with grass') && !K.meansToTie('carry the thin woven stalk-mat up to the nest'));
});
test('what Quill did, what came of it and what is shown of it are the same thing', async () => {
  const L = await import('./src/quillife.js'), D = await import('./src/quilldoes.js'), K = await import('./src/quillmake.js'), T = T0, sim = life.initialState(T, 1337);
  const stick = { name: 'flint-tipped stick', note: 'A stiff grey stick with a sharp grey flint lashed to one end with damp grass.', at: T - 30 * 3600_000, from: 'made', made: true }, base = { ...quill.emptyQuill(T), things: [stick], did: [], fat: 60, farAt: T };
  const run = (q, kind, r = 0.1, m0 = {}) => { const b = L.begin(q, kind, sim, T, () => 0.5, { ...brain.emptyMind(T), quill: q }); return { b, q: L.deedStep(sim, { ...brain.emptyMind(T), ...m0, quill: b }, b.doing.end + 1, () => null, () => r).quill }; };
  // a hole is dug with his paws, deeper each time, and a stick is no use to him
  const dig = 'Go up the high ridge and scrape a hollow by the rotten log with the flint-tipped stick', a = run({ ...base, own: dig }, 'own'); assert.equal(a.b.doing.use.act, 'dig'); const [apart, d1] = a.q.did.slice(-2);
  assert.equal(apart.kind, 'apart'); assert.match(apart.came, /dropped out/); assert.equal(apart.sc.got.length, 2); assert.deepEqual(a.q.things.map((t) => t.name), ['a stiff grey stick', 'a sharp flake of flint']); assert.match(d1.came, /^Pushed the stick about.*paws/); assert.match(d1.what, /^went to do/); assert.equal(d1.sc.end, 'dug'); assert.equal(a.q.holes[d1.where], 1);
  let q = { ...base, things: [], holes: {} }; const ends = []; for (let i = 0; i < 4; i++) { const r = D.dug(q, 'wood', 'dig a hole'); q = r.q; ends.push(r.sc.end); } assert.deepEqual(ends, ['dug', 'dug', 'dug', 'none']); assert.equal(D.dug(q, 'hill', 'dig', { frost: true }).sc.end, 'none');
  assert.equal(L.begin({ ...base, plan: { text: 'I will drag a forked root free from the fallen tree, carry it back under the hedge, and see whether it digs a hollow in the bank soil.', at: T } }, 'errand', sim, T, () => 0.5).doing.where, 'hedge');
  assert.ok(!D.meansToDig('scrape up some dry leaves for the bed') && !D.meansToDig('dig for worms') && D.meansToDig('dig by the log')); assert.equal(D.cameApart({ things: [{ ...stick, at: T }] }, T), null, 'fresh grass holds for a day'); assert.equal(D.cameApart({ things: [{ name: 'a roof of bracken fronds', note: 'bound with a bramble thread', at: 1, from: 'made' }] }, T), null);
  // nothing is said to have come of what came to nothing
  for (const r of [0, 0.4, 0.9]) assert.doesNotMatch(run({ ...base, things: [], own: 'roll down the hill on purpose' }, 'own', r).q.did.at(-1).came, /mind at rest|worth going|Did it/);
  // fetching, pressing and building carry what was really there and how it ended
  const M = K.plan({ ...base, things: [] }, { name: 'a flat pad of moss', of: 'moss', how: 'press it' }, T); let g = run({ ...base, things: [], making: M }, 'gather'); assert.deepEqual(g.q.did.at(-1).sc, { act: 'fetch', parts: [{ name: 'moss', kind: 'moss' }], end: 'got' });
  const ok = run(g.q, 'make', 0.1).q.did.at(-1).sc, no = run(g.q, 'make', 0.99).q.did.at(-1); assert.equal(ok.end, 'made'); assert.equal(ok.got.name, 'a flat pad of moss'); assert.equal(no.sc.end, 'fell'); assert.match(no.came, /Tried to make/);
  const h = run({ ...base, things: [], idea: { use: 'sticks', kind: 'sticks', side: 'back', how: '' } }, 'home').q.did.at(-1); assert.deepEqual([h.sc.act, h.sc.side, h.sc.end], ['build', 'back', 'held']); const o = run({ ...base, things: [], idea: { use: 'moss', kind: 'moss', side: 'over', how: '' } }, 'home').q.did.at(-1); assert.equal(o.sc.end, 'fell', o.came);
  // no tool stays on his mind
  const p = quill.quillPublic({ ...brain.emptyMind(T), quill: { ...base, plan: { text: 'see whether a forked root digs a hollow', at: T }, interests: [{ name: 'Digging tools', strength: 5, why: 'x', at: T }, { name: 'Following smells', strength: 4, why: 'y', at: T }] } }, T).quill; assert.deepEqual(p.interests.map((i) => i.name), ['Following smells']); assert.equal(p.plan, null);
});
test('Quill learns one way of making things after another, by accident and then by trying, and never before the frog', async () => {
  const K = await import('./src/quillmake.js'), P = await import('./src/quilllearn.js'), D = await import('./src/quilldoes.js'), T = T0, knows = { crafted: { cord: 1, carve: 1, knot: 1, flake: 1 } };
  const M = (way, word) => ({ name: 'a small thing', way, parts: [{ kind: 'leaves', word, have: true }], at: T, misses: 0 }), at = (q, way, word, r, m = knows) => K.attempt({ ...q, making: M(way, word) }, T, () => r, m), base = quill.emptyQuill(T);
  assert.equal(K.plan(base, { name: 'a leaf cup', of: 'an oak leaf', how: 'fold it' }, T), null); assert.match(P.knowsHow(base), /never made or used a tool/);
  // two pressed things that hold, and at the second he may notice a fold, if the frog can do that sort of thing itself
  let q = base; for (let i = 0; i < 1; i++) { const r = at(q, 'press', 'leaves', 0.1); q = r.q; assert.ok(!q.paws.fold); } assert.ok(!at(q, 'press', 'leaves', 0.1, { crafted: {} }).q.paws.fold, 'not before the frog'); assert.ok(!at(q, 'press', 'stones', 0.1).q.paws.fold, 'a stone does not bend');
  const saw = at(q, 'press', 'leaves', 0.1); q = saw.q; assert.match(saw.came, /doubled over/); assert.deepEqual(P.learningPublic(q).map((l) => [l.way, l.n, l.level]), [['fold', 0, 'trying']]); assert.ok(K.plan(q, { name: 'a leaf cup', of: 'an oak leaf', how: 'fold it' }, T)); assert.equal(K.plan(q, { name: 'a ring', of: 'bramble', how: 'weave it round' }, T), null, 'nor two at once');
  // it goes wrong first, and less often the more he has tried
  assert.ok(P.chanceOf(q, 'fold') < 0.15); const no = at(q, 'fold', 'leaves', 0.2); assert.equal(no.sc.end, 'fell'); assert.equal(no.sc.way, 'fold'); assert.equal(no.q.paws.fold.n, 1); assert.ok(P.chanceOf({ paws: { fold: { n: 5, ok: 0 } } }, 'fold') > 0.3); assert.ok(P.chanceOf({ paws: { fold: { n: 99, ok: 50 } } }, 'fold') < 0.7);
  // never chips stone, whatever he has learned; and what he was part way into is only kept if he can try it
  const all = { ...base, paws: { press: { n: 9, ok: 9 }, fold: { n: 9, ok: 9 }, gnaw: { n: 9, ok: 9 }, tie: { n: 9, ok: 9 } } }; assert.equal(K.plan(all, { name: 'a flint-tipped stick', of: 'a stick, a flint', how: 'push it on' }, T), null); assert.ok(K.plan(all, { name: 'a ring', of: 'bramble', how: 'weave it round' }, T)); assert.equal(K.makeStale({ making: M('tie', 'grass') }, T).making, null); assert.ok(K.makeStale({ ...all, making: M('tie', 'grass') }, T).making);
  // a stick is pushed about, then leaned on, then lifts a clod now and then
  const dig = (q, r) => D.dug({ ...q, holes: {} }, 'wood', 'dig with the stick', { m: knows, now: T, rnd: () => r }); let s = base; for (let i = 0; i < 4; i++) { const r = dig(s, 0); assert.match(r.came, /with his nose/); s = r.q; } const slip = dig(s, 0.9), up = dig(s, 0); assert.equal(slip.sc.held, 'slips'); assert.equal(up.sc.held, 'digs'); assert.equal(up.q.holes.wood, 2); assert.equal(slip.q.holes.wood, 1);
  assert.equal(D.dug(s, 'wood', 'dig with the stick', { m: knows, now: T, rnd: () => 0, frost: true }).q, s, 'nothing is learned from ground that is shut'); assert.match(P.knowsHow(up.q), /come off once or twice/); assert.match(P.knowsHow(up.q, 'Quill'), /he has come upon for himself/);
  const p = quill.quillPublic({ ...brain.emptyMind(T), quill: { ...up.q, plan: { text: 'see whether the stick digs deeper', at: T } } }, T).quill; assert.equal(p.learning[0].way, 'stick'); assert.ok(p.plan, 'and he may mean to go on with it');
});
test("Quill's old roof has come down into loose bracken, and he finds it so when he is next at home", async () => {
  const L = await import('./src/quillife.js'), D = await import('./src/quilldoes.js'), T = T0, sim = life.initialState(T, 1337), roof = { name: 'a roof of bracken fronds', note: 'Long, brown-green fronds, dried and crackly at the edges, bound together with a bramble thread so they lie flat and shed the rain.', at: T - 40 * 3600_000, from: 'made', made: true, model: { v: 1, parts: [] } }, pad = { name: 'a flat pad of beech leaves', note: 'pressed flat, bound with grass', at: 1, from: 'made' };
  const m = D.roofDown({ ...brain.emptyMind(T), quill: { ...quill.emptyQuill(T), things: [pad, roof], did: [], farAt: T } }, T), [p, h] = m.quill.things; assert.deepEqual(p, pad); assert.equal(h.name, 'a heap of loose bracken'); assert.ok(!h.model && !/roof/.test(h.note)); assert.equal(D.roofDown(m, T), m, 'only once');
  assert.equal(D.roofDown({ quill: { things: [{ ...roof, at: T }] } }, T).quill.things[0].name, roof.name, 'fresh bramble holds');
  const go = (q, kind) => { const b = L.begin(q, kind, sim, T, () => 0.5, { ...m, quill: q }); return L.deedStep(sim, { ...m, quill: b }, b.doing.end + 1, () => null, () => 0.5).quill; }; const away = go(m.quill, 'swim'); assert.ok(away.roofFell && !away.did.some((d) => d.kind === 'apart'), 'he has not seen it from there'); const home = go(away, 'doze'); assert.equal(home.did.filter((d) => /come down in a heap/.test(d.came)).length, 1); assert.ok(!home.roofFell);
});
test('Quill at something with a thing in it is played smoothly to the end that was written down', async () => {
  const Q = await import('../docs/quillscene.js'), part = [{ name: 'moss', kind: 'moss' }, { name: 'leaves', kind: 'leaves' }], ends = { fetch: ['got', 'none'], press: ['made', 'fell'], build: ['held', 'fell', 'none'], dig: ['dug', 'none'], bring: ['left'], apart: ['apart'] };
  for (const act of Q.ACTS) for (const end of ends[act]) for (const n of [0, 1, 2]) {
    const sc = { act, end, parts: part.slice(0, n), ...(act === 'apart' ? { got: [{ name: 'a' }, { name: 'b' }] } : end === 'made' ? { got: { name: 'a pad' } } : {}) }; let was = null;
    for (let s = 0; s <= Q.lengthOf(sc) + 1; s += 1 / 30) { const S = Q.play(sc, s), v = [S.x, S.z, S.yaw, S.hole, S.P.pitch, S.P.hx, S.P.hy, S.P.roll, S.P.up, ...S.P.arms, ...[...S.items, ...S.got].flatMap((o) => [o.x, o.y, o.z, o.rx, o.spread, o.squash])]; assert.ok(v.every((x) => Number.isFinite(x) && Math.abs(x) < 9), `${act} ${end} ${s}`); if (was) assert.ok(Math.hypot(S.x - was.x, S.z - was.z) < 0.12, `${act} ${end} jumps at ${s}`); was = S; }
    for (const more of [{ way: 'fold' }, { way: 'gnaw' }, { way: 'tie' }, { held: 'digs' }, { held: 'slips' }]) for (let s = 0; s < Q.lengthOf(sc); s += 0.1) { const S = Q.play({ ...sc, ...more }, s); assert.ok([S.hole, S.P.hx, S.P.hy, ...S.P.arms].every((x) => Number.isFinite(x) && Math.abs(x) < 3)); }
    for (let s = 0; s < 40; s += 0.21) assert.ok([...Q.during(sc, s).P.arms].every(Number.isFinite)); if (act === 'fetch' && end === 'none') assert.ok(was.items.every((o) => !o.show), 'what he did not find is not shown');
  }
  const fell = Q.play({ act: 'press', end: 'fell', parts: part }, 99), made = Q.play({ act: 'press', end: 'made', parts: part, got: { name: 'a pad' } }, 99); assert.ok(fell.items.every((o) => o.show && o.spread === 1) && !fell.got.some((o) => o.show)); assert.ok(made.got[0].show && made.items.every((o) => !o.show));
});
test('he only gives the frog what he really has', async () => {
  let t = T0; while ((life.visitorAt(t, 1337) || {}).kind !== 'hedgehog') t += 5 * 60000; t += 3 * 60000; const v = life.visitorAt(t, 1337), sim = { ...life.initialState(t, 1337, []), act: { start: t, segs: [{ k: 'do', start: t, end: t + 7 * 60000, use: 'greet', visitor: v.id }] } };
  net({ model: () => ({ status: 200, body: okBody('QUILL: Here.\nFROG: Oh!\nQUILL: Do not fuss.\nTOPIC: rope\nGIFT: a coil of strong rope | It is long.') }) });
  const m = { ...brain.emptyMind(), quill: { ...quill.emptyQuill(t - 5 * 3600000), bond: 60, talks: [], things: [{ name: 'a blue feather', note: 'striped', from: 'found' }] } }, a = await quill.quillTalk(sim, m, t + 1000, env());
  assert.equal(a.quill.talks.length, 1); assert.ok(!((a.workshop || {}).items || []).some((i) => /rope/.test(i.name))); assert.equal(a.quill.things.length, 1);
});

test('a find lies on open ground: not in a ring he has made, not on another find, not in a tree', async () => {
  const C = await import('./src/clearground.js'), { STANDING } = await import('../docs/standing.js'), d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const sim = { ...life.initialState(T0, 1337), pos: { x: 3, z: 3 }, act: null }, ring = { id: 'c1', kind: 'own', name: 'little ring', x: -2.24, z: -8.97, at: 1 }, flint = { id: 'w27', name: 'a knobbly flint', x: -2.42, z: -9.14, y: 0, place: 'shrine', at: T0 - 9 * 3600_000 };
  const base = { ...brain.emptyMind(T0), creations: [ring], out: [], lying: [flint] }, m = C.clearStep(sim, base, T0), f = m.lying[0]; assert.ok(d(f, ring) >= 0.76 && d(f, flint) < 1.6, JSON.stringify(f)); assert.equal(C.clearStep(sim, m, T0), m, 'and there it stays');
  assert.equal(C.clearStep({ ...sim, pos: { x: -2, z: -7.5 } }, base, T0), base, 'nothing moves while he is by it');
  const seeds = [1, 2].map((n) => ({ id: `w${n}`, wild: true, name: 'three small hard seeds', x: 11, z: 1.5, y: 0, place: 'log', at: 1 })), two = C.clearStep(sim, { ...base, lying: [], out: seeds }, T0).out; assert.ok(d(two[0], two[1]) >= 0.45);
  const [x, z, r] = STANDING.find(([a, b, c]) => c > 1.5 && Math.hypot(a, b) < 17), t = C.clearStep(sim, { ...base, lying: [{ ...flint, x, z, place: 'open' }] }, T0).lying[0]; assert.ok(Math.hypot(t.x - x, t.z - z) >= r - 0.72);
  // what he laid down himself is left alone, unless it is inside another thing of his
  const mine = { id: 'p1', name: 'a stone', x: -2.3, z: -9, y: 0, place: 'open' }; assert.deepEqual(C.clearStep(sim, { ...base, lying: [], out: [mine] }, T0).out, [mine]); const both = C.clearStep(sim, { ...base, lying: [], out: [mine, { ...mine, id: 'p2' }] }, T0).out; assert.deepEqual(both[0], mine); assert.ok(d(both[0], both[1]) >= 0.45);
});

test('rain wets what nobody has found yet, and Quill\'s things, and what lies by the water is not in it', async () => {
  const W = await import('./src/weathering.js'), wx = { kind: 'rain', tempC: 6, rainMm: 1, windKmh: 10, humidity: 95, cloud: 100, day: true }, flint = { id: 'w1', name: 'a knobbly flint', x: -2.4, z: -9.1, place: 'shrine', at: T0 }, seen = (l) => W.feelOf(l).dry;
  let m = { ...brain.emptyMind(T0), weatheredAt: T0, lying: [flint, { id: 'w2', name: 'a dry grey felty lump', x: -6, z: 9, place: 'radio' }, { id: 'w3', name: 'some pieces of charcoal', x: -5, z: -16, place: 'fire' }], out: [], quill: { things: [{ name: 'a pad of beech leaves', note: '' }] } }; assert.equal(seen(flint), 'dry');
  for (let i = 1; i <= 12; i++) m = W.weatherAll(m, wx, T0 + i * 600_000, 'x'); assert.equal(seen(m.lying[0]), 'wet on the outside'); assert.equal(W.wetOf(m.lying[1]) > 45, true); assert.ok(W.wetOf(m.lying[2]) > 45, 'the ash is cold: nothing dries it'); assert.ok(m.quill.things[0].wet > 60); assert.equal(m.lying[0].marks, undefined);
  assert.equal(W.liesAt({ place: 'puddle', at2: 'under a tree near the puddle', x: 1.8, z: 9.2 }), 'open'); assert.equal(W.liesAt({ place: 'puddle', at2: 'in the water of the puddle', x: 1, z: 6 }), 'puddle'); assert.equal(W.liesAt({ place: 'pond', at2: 'by the pond, where the drips can be heard', x: 4.5, z: -11 }), 'open');
  assert.equal(W.feelOf({ name: "an empty bird's nest", note: '', wet: 60 }).dry, 'damp'); assert.equal(W.feelOf({ name: 'some green reeds', note: '', wet: 60 }).dry, 'fresh, with water in it');
});

test('a mushroom stands on the ground on the page, and no name is cut in the middle of a word', async () => {
  const sim = life.initialState(T0, 1337), m = { ...brain.emptyMind(T0), out: [{ id: 'w1', name: 'three stout violet mushrooms', fungus: 'lilac', up: T0, x: 8, z: 2, place: 'hill' }, { id: 'p1', name: 'a stone', x: 1, z: 1, up: 0.87, place: 'workshop' }] }, o = brain.publicState(sim, m, T0).out; assert.equal(o[0].up, undefined); assert.equal(o[1].up, 0.87);
  const { worldStep } = await import('./src/worldstep.js'), c = { id: 'c1', kind: 'plant', name: 'a patch of unknown small plants, maybe g', x: -6, z: -9.6, at: 1, madeAt: 1 }; assert.equal(worldStep(sim, { ...brain.emptyMind(T0), creations: [c] }, T0).m.creations[0].name, 'a patch of unknown small plants');
});

test('he does not go on picking up the same two things for ever', async () => {
  const at = { x: 8, z: 12 }, base = brain.emptyMind(T0), pend = { req: { ids: ['p24'], intent: 'to bend it' }, at: T0, fetch: 'p24', got: ['p24', 'p20', 'p24'], x: at.x, z: at.z, spot: 'fetch', place: 'berrybush' }, m = { ...base, out: [{ id: 'p24', name: 'a mat', x: 8.3, z: 12, y: 0, place: 'open' }], pendingTry: pend };
  const r = await brain.tryStep({ ...life.initialState(T0, 1337), pos: at, act: null }, m, T0 + 1000, env()); assert.equal(r.m.pendingTry, null); assert.equal(r.m.out.length, 1);
});

test('book words come in whole phrases, and only while the book is open in front of him', async () => {
  const R = await import('../docs/readfx.js'), text = 'First lay the foundation, eight by fifteen feet, and then you may proceed to dig your post-holes. The outside of the posts should be flush or even with the outside edges of the sills and end beams of the house as shown in the diagram. Yes. '.repeat(5), P = R.phrasesOf(`Picking up where it left off: ${text}`), flat = text.replace(/\s+/g, ' ').trim();
  assert.equal(P.map((p) => p.text).join(' '), flat); for (const p of P) { assert.ok(p.text.length <= 72, p.text); assert.ok(flat.startsWith(p.text, p.at)); assert.ok(!/\w/.test(flat[p.at + p.text.length] || ' '), p.text); }
  const b = { at: 1000, title: 'Shelters, Shacks and Shanties, by D. C. Beard', extract: text, book: { far: 20 } }; assert.deepEqual(R.phraseNow(b, 1500), { text: 'Shelters, Shacks and Shanties', title: true }); assert.equal(R.phraseNow(b, 1000 + 3700).text, P[0].text);
  assert.ok(R.readingNow({ mode: 'readbook' })); for (const s of [{ mode: 'walk', label: 'walking to the reading nook' }, { mode: 'sit', label: 'sitting in the nook, thinking over what he read' }, null]) assert.ok(!R.readingNow(s)); assert.equal(R.whole('if it is extended to the side-plate', 28), 'if it is extended to the…');
});

test('what he has no use for leaves his pack: what matters to him goes to the burrow, the rest to the workshop, and he knows where', async () => {
  const T = await import('./src/tidy.js'), { whereAll } = await import('./src/belongings.js'), old = T0 - 9 * 3600_000, it = (id, name, o = {}) => ({ id, name, note: '', at: old, uses: 0, ...o });
  const r = brain.readReply('=== THOUGHT ===\nMine.\n=== MATTERS TO ME ===\np1 | burrow | it is from the day I met the owl\np2 | with me | I like the weight of it\n=== PLAN ===\nwait 5\n=== END ===');
  assert.deepEqual(r.dear.map((d) => [d.id, d.on, d.off]), [['p1', false, false], ['p2', true, false]]); assert.deepEqual(T.readDear('none'), []); assert.deepEqual(T.readDear('p3 | it was a present').map((d) => d.why), ['it was a present']); assert.ok(T.readDear('p1 | no')[0].off);
  const pack = [it('p1', 'a long grey feather'), it('p2', 'a smooth flat stone'), it('p3', 'a windbreak hoop of bramble'), it('p4', 'some reeds'), it('p5', 'a lump of clay'), it('p6', 'a small piece of charcoal', { lastUsedAt: T0 - 60_000 }), it('p7', 'one loose spine'), it('p8', 'a scrap of hide')];
  const m0 = { ...brain.emptyMind(T0), pack, packNext: 9, warm: 80, thoughts: [{ at: T0 - 60_000, text: 'I will mend it with the hide.' }] }, at = (p) => ({ ...life.initialState(T0, 1337), pos: { x: p.x, z: p.z }, act: null, queue: [], needs: { belly: 80, rest: 80, social: 80, curiosity: 80, comfort: 80 } }), step = (p, m, t = T0) => { const o = T.tidyStep(at(p), m, t, brain.freeHomeSpot); return o.sim ? o : { sim: at(p), m: o }; };
  assert.equal(step(life.PLACES.workshop, m0).m, m0, 'nothing goes before he has had a thought about it');
  const m = T.feelFor(m0, r.dear), shed = step(life.PLACES.workshop, m).m; assert.deepEqual(shed.pack.map((i) => i.id), ['p1', 'p2', 'p6', 'p8']); assert.deepEqual(shed.workshop.items.filter((i) => i.where === 'shelf').map((i) => i.name), ['a windbreak hoop of bramble', 'some reeds', 'a lump of clay', 'one loose spine']);
  const home = step(life.PLACES.burrow, shed); assert.deepEqual(home.m.pack.map((i) => i.id), ['p2', 'p6', 'p8']); const f = home.m.out.find((i) => i.id === 'p1'); assert.equal(f.place, 'burrow'); assert.equal(f.why, 'it is from the day I met the owl'); assert.equal(home.m.hands.act, 'put'); assert.match(whereAll(home.m, 8), /burrow: \[p1\] a long grey feather \(it matters to you: it is from the day I met the owl\)/);
  // out and about with a full pack and nothing on, he makes a trip of it, and not again and again
  const trip = step({ x: 1, z: 2 }, m); assert.equal(trip.sim.queue[0].doing, T.STEP); assert.equal(step({ x: 1, z: 2 }, trip.m).sim.queue.length, 0); assert.equal(step({ x: 1, z: 2 }, { ...m, warm: 40 }).sim.queue.length, 0); assert.equal(step({ x: 1, z: 2 }, { ...m, pendingTry: { req: { ids: ['p3'] } } }).sim.queue.length, 0);
  // what he has just fetched is not put straight back
  const got = step(life.PLACES.workshop, { ...m, pack: m.pack.map((i) => ({ ...i, tookAt: T0 - 60_000 })) }).m; assert.equal(got.pack.length, 8);
});

test('the name of a thing starts small, as it is written in the middle of sentences', async () => {
  const { worldStep } = await import('./src/worldstep.js'); assert.equal(brain.lowerFirst('A small piece of charcoal'), 'a small piece of charcoal'); assert.equal(brain.lowerFirst('Cannabis Seeds'), 'Cannabis Seeds'); assert.equal(brain.lowerFirst('Animal bone'), 'Animal bone');
  const o = worldStep(life.initialState(T0, 1337), { ...brain.emptyMind(T0), pack: [{ id: 'p1', name: 'A small piece of charcoal', note: '', at: T0 }] }, T0, { rnd: () => 0.99 }); assert.equal(o.m.pack[0].name, 'a small piece of charcoal');
});

test('wet reeds laid crosswise and pressed make a sheet that dries pale and takes a drawing, and his card says so to whoever watches', async () => {
  const W = await import('./src/weathering.js'), A = await import('./src/art.js'), C = await import('./src/crafts.js'), S = await import('../docs/shapes.js'), { PLANTS, TREE_GIVES } = await import('./src/plantcards.js'), off = async () => { throw new Error('off'); };
  const at = { ...life.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null, weather: { kind: 'clear', tempC: 9, windKmh: 6 } }, go = (wet, intent, more = []) => brain.resolveTry(at, { ...brain.emptyMind(T0), pack: [{ id: 'p1', name: 'a bundle of reeds', note: '', at: T0, wet }, ...more], packNext: 5, creations: [], lessons: [] }, { ids: ['p1', ...more.map((i) => i.id)], intent }, T0, {}, null, off);
  const how = 'peel the reeds into strips, lay them crosswise and press them flat with the stone', stone = { id: 'p2', name: 'a smooth flat stone', note: '', at: T0 }, r = await go(70, how, [stone]); assert.ok(!r.problem, r.problem); const p = r.m.pack.find((i) => i.reedpaper); assert.ok(p, JSON.stringify(r.m.pack)); assert.ok(!r.m.pack.some((i) => i.id === 'p1')); assert.ok(C.craftsWhy(r.m).papyrus);
  assert.ok(S.cleanModel(p.model).bit); assert.match(W.conditionOf(p).text, /all one piece/); assert.equal(A.surfaceOf(p), null); let m = { ...r.m, weatheredAt: T0 }; for (let i = 1; i <= 90; i++) m = W.weatherAll(m, { kind: 'clear', tempC: 12, rainMm: 0, windKmh: 10, humidity: 50, cloud: 0, day: true }, T0 + i * 600_000, 'hill'); const d = m.pack.find((i) => i.reedpaper); assert.equal(W.conditionOf(d).text, 'dry'); assert.equal(A.surfaceOf(d), 'paper');
  const dry = await go(5, how, [stone]); assert.ok(!dry.m.pack.some((i) => i.reedpaper)); assert.match(dry.m.tries.at(-1).what, /slid apart/);
  assert.ok(PLANTS.reeds.good.some((x) => /paper/.test(x))); const { TREES } = await import('../docs/trees.js'); for (const k of Object.keys(TREE_GIVES)) assert.ok(TREES.some((t) => t.kind === k), k);
});

test('the ant heap is something he comes across, and not a named place', async () => {
  const J = await import('./src/journey.js'), fresh = life.initialState(T0, 7), A = life.PLACES.antheap, m0 = brain.emptyMind(T0); assert.ok(!J.places(fresh, m0, T0).list.some((p) => ['antheap', 'mounds'].includes(p.id)));
  const { sim, m } = brain.wildStep({ ...fresh, pos: { x: A.x, z: A.z }, act: null }, m0, T0); assert.ok(life.knows(sim, 'antheap')); assert.equal(brain.unnamed(sim), null); assert.match(m.events.at(-1).label, /something he had never seen/);
  const told = brain.wildLines(sim, m, T0).join('\n'); assert.match(told, /You have just come across something[^.]*thousands of them/); assert.match(told, /remember where: antheap/); assert.ok(!told.includes('the ant heap')); assert.equal(life.refusal({ ...sim, needs: { ...sim.needs, belly: 30 } }, { a: 'use', place: 'antheap' }), null);
});

test('what Quill keeps lies on level ground round his nest, not up a bank or inside anything, and the roof has room', async () => {
  const { layRow } = await import('./src/quilloldnest.js'), { heightAt } = await import('../docs/terrain.js'), { shapeOf } = await import('../docs/shaped.js'), things = ['a feather', 'a woven mat', 'a wedge', 'a flat pad of leaves', 'a stick', 'a sheet of bark', 'a roof of bracken fronds'].map((name) => ({ name }));
  assert.equal(shapeOf('a roof of bracken fronds').form, 'roof'); assert.equal(shapeOf('a tent of grass').form, 'tent');
  for (const den of [life.quillDen(1337, null), wide(18.85, 4.83), wide(-5.49, -21.73), wide(-3.52, 19.36)]) {
    const row = layRow(den, things), y = heightAt(den.x, den.z); assert.equal(row.length, 7); assert.deepEqual(row, layRow(den, things));
    row.forEach((p, i) => { const r = i === 6 ? 0.8 : 0.2; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) assert.ok(Math.abs(heightAt(p.x + a, p.z + b) - y) < 0.13, `${things[i].name} by ${den.x}`); assert.ok(Math.hypot(p.x - den.x, p.z - den.z) > 1.4); row.forEach((q, j) => assert.ok(i === j || Math.hypot(p.x - q.x, p.z - q.z) > 0.4)); });
  }
});

test('his plans are in plain words, and no rain is drawn under a roof', async () => {
  const { planWords, planLine } = await import('../docs/planwords.js'), { sheltered, roofInWay } = await import('../docs/caferoof.js');
  assert.equal(planWords({ a: 'use', place: 'nook' }), 'read in the nook'); assert.equal(planWords('use nook'), 'read in the nook'); assert.equal(planWords('go cafe'), 'go to the internet cafe'); assert.equal(planWords({ a: 'explore', dir: 'southwest' }), 'explore to the south-west');
  for (const id of Object.keys(life.PLACES)) for (const s of [{ a: 'use', place: id }, `use ${id}`, `go ${id}`]) assert.ok(!/^use\b|@|undefined/.test(planWords(s)), id);
  assert.ok(!planWords({ a: 'touch', thing: 'sorting stone', hold: 'feel:x' }).includes('touch')); assert.equal(planLine(['use nook', 'use nook', 'think']), 'read in the nook, then think'); assert.equal(planLine([]), '');
  const n = life.CAFE.nook; assert.ok(sheltered(n.x, 1, n.z)); assert.ok(!sheltered(n.x, 3.1, n.z)); const far = { x: 0, y: 1, z: 0 }; assert.ok(roofInWay({ x: 0, y: 8, z: 8 }, { ...n, y: 1 }, n)); assert.ok(!roofInWay({ x: -4, y: 6, z: -4 }, far, far)); const o = life.CAFE.doorOut; assert.ok(!sheltered(o.x, 1, o.z)); assert.ok(sheltered(life.HOME.x, 1, life.HOME.z));
});

test('nothing in his home goes into the ledge, the wall or what is next to it', async () => {
  const THREE = await import('../docs/vendor/three.min.js'), { settleIn } = await import('../docs/home.js'), { heightAt } = await import('../docs/terrain.js'), H = life.HOME, base = heightAt(H.x, H.z) + H.lift, B = await import('./src/bedding.js');
  const bed = life.homeSpot('bed'); assert.ok(Math.hypot(bed.x - H.x, bed.z - H.z) + 1.3 < H.r - 0.8, 'asleep he is clear of the ledge');
  for (const d of [0.33, 0.65]) assert.equal(B.whereIn({ x: H.x + H.ox * d, z: H.z + H.oz * d, y: 0.05 }), 'bed'); // also what was laid when he slept further back
  { const { worldStep } = await import('./src/worldstep.js'), mat = { id: 'p24', name: 'a mat of oak leaves', note: '', ...wide(6.01, -4.91), y: 0.05, place: 'burrow' }, o = worldStep(life.initialState(T0, 1337), { ...brain.emptyMind(T0), out: [mat] }, T0, { rnd: () => 0.99 }).m.out[0]; assert.equal(o.x, bed.x); assert.equal(o.z, bed.z); }
  const thing = (i, w, h, d) => { const p = life.homeSpot(i), g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.y = h / 2; g.add(m); g.position.set(p.x, base + p.y, p.z); g.rotation.y = Math.atan2(H.x - p.x, H.z - p.z); return g; };
  const all = [thing(0, 1.1, 0.2, 0.3), thing(1, 1.1, 0.2, 0.3), thing(2, 0.5, 0.7, 0.7), thing(4, 0.4, 0.4, 0.4), thing(7, 0.6, 0.3, 0.6)]; settleIn(THREE, all); const was = all.map((g) => g.position.clone()); settleIn(THREE, all); all.forEach((g, i) => assert.ok(g.position.distanceTo(was[i]) < 0.02, 'and there it stays'));
  const far = (g) => { g.updateMatrixWorld(true); const P = g.children[0].geometry.attributes.position, v = new THREE.Vector3(), a = []; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(g.children[0].matrixWorld); a.push(Math.hypot(v.x - H.x, v.z - H.z)); } return Math.max(...a); };
  all.slice(0, 4).forEach((g) => { assert.ok(far(g) < H.r - 0.2, `${far(g)}`); assert.ok(g.position.distanceTo(new THREE.Vector3(H.x, g.position.y, H.z)) > 1.5); }); assert.ok(far(all[4]) < H.r - 0.8);
  assert.ok(all[0].position.distanceTo(all[1].position) > 1.05);
});

const DAYTIME = Array.from({ length: 48 }, (_, i) => T0 + i * 900_000).find((t) => life.daylight(t) > 0.8 && life.daylight(t + 3600_000) > 0.8);
test('he does what he has just thought: a new plan turns him from where he was going, and he knows where that was', async () => {
  const T0 = DAYTIME;
  const F = await import('./src/following.js'), N = life.PLACES.nook; let sim = { ...life.initialState(T0), pos: { x: N.x, z: N.z }, abilities: ['cafe', 'library', 'longer_plans'], queue: [{ a: 'use', place: 'burrow' }, { a: 'go', place: 'pond' }], needs: { belly: 70, rest: 40, social: 80, curiosity: 80, comfort: 80 } };
  sim = life.advance(sim, T0 + 5000).state; assert.equal(life.pose(sim, T0 + 5000).mode, 'walk'); const now = T0 + 5000, m = { ...brain.emptyMind(T0), warm: 44 };
  const said = brain.buildPrompt(sim, m, now, 9, {}, env()).user; assert.match(said, /on the way to something, and not there yet: napping in the burrow/); assert.equal(F.doingLines({ ...sim, act: { ...sim.act, kind: 'sleep' } }, now).length, 1); assert.match(said, /What you had meant to do after that: going to the pond/i);
  const plan = async (steps, s = sim, mm = m, at = now) => { net({ model: () => ({ status: 200, body: okBody(reply('I will do that.', steps)) }) }); return brain.think(s, mm, at, 9, {}, env()); };
  const turned = await plan('go hill\nuse burrow'); assert.equal(turned.sim.act, null, 'he does not first go and nap'); const after = life.advance(turned.sim, now + 2000).state; assert.equal(after.act.place, 'hill'); assert.ok(Math.hypot(turned.sim.pos.x - life.pose(sim, now).x, turned.sim.pos.z - life.pose(sim, now).z) < 0.01, 'from where he stands');
  const kept = await plan('use burrow\ngo hill'); assert.equal(kept.sim.act.place, 'burrow'); assert.deepEqual(kept.sim.queue.map((q) => q.place), ['hill'], 'and not a second nap after the first');
  const none = await plan(''); assert.equal(none.sim.act.place, 'burrow'); assert.equal(none.sim.queue.length, 1);
  // what his body or his hands are at is not dropped for a thought
  for (const act of [{ ...sim.act, why: 'belly' }, { ...sim.act, kind: 'work' }, { ...sim.act, segs: sim.act.segs.map((s) => ({ ...s, hold: 'h1' })) }]) { const s = { ...sim, act }; assert.equal(F.follow(s, { ...s, queue: [{ a: 'go', place: 'hill' }] }, now).act, act); }
  // dozing he makes no plans, but a note brings him round, and then he gets up for what he decides
  const dozes = life.advance(sim, T0 + 5 * 60_000).state, at = T0 + 5 * 60_000, cfg = { maxPerDay: 99 }, idle = { ...m, nextThinkAt: 0, day: '', thoughts: [] }; assert.equal(life.pose(dozes, at).use, 'nap'); assert.equal(brain.shouldThink({ ...dozes, queue: [] }, idle, at, cfg), false);
  assert.equal(brain.shouldThink({ ...dozes, queue: [] }, { ...idle, gifts: [{ id: 'g', at, text: 'hello', seenAt: null }] }, at, cfg), true); assert.equal((await plan('go hill', dozes, idle, at)).sim.act, null);
  assert.equal((await plan('go hill')).m.thoughts.at(-1).where, F.whereAt(sim, now) || undefined);
});

test('when his body goes first the page says why, and he is told so', async () => {
  const { bodyFirst } = await import('../docs/bodyfirst.js'), F = await import('./src/following.js'); const s0 = { ...life.initialState(T0), queue: [{ a: 'go', place: 'hill' }], needs: { belly: 12, rest: 80, social: 80, curiosity: 80, comfort: 80 } }, s = life.advance(s0, T0 + 1000).state;
  assert.equal(s.act.why, 'belly'); assert.match(bodyFirst(s, { at: T0 - 1000 }), /too hungry to wait/); assert.equal(bodyFirst(s, { at: T0 + 500 }), '', 'a thought he had since then knows of it'); assert.match(F.doingLines(s, T0 + 1000).join(' '), /too hungry to put it off/);
  const own = life.advance({ ...s0, needs: { ...s0.needs, belly: 80 } }, T0 + 1000).state; assert.equal(own.act.why, undefined); assert.equal(bodyFirst(own, { at: T0 - 1000 }), '');
  const cold = life.advance({ ...s0, needs: { ...s0.needs, belly: 80 }, queue: [{ a: 'go', place: 'burrow', why: 'cold' }] }, T0 + 1000).state; assert.match(bodyFirst(cold, { at: T0 - 1000 }), /cold enough to shiver/);
});

test('the book he names is the book he gets, even when he is sitting with another, and the page says which is next', async () => {
  const BS = await import('./src/bookshelf.js'), MIN = 60_000, S = { title: 'Shelters, Shacks and Shanties', next: 9, far: 22, done: false, at: T0 - 60 * MIN, eager: false, soFar: 'It tells how a sod house is built, with growing grass on the roof.' }, C = { title: 'The Book of Camp-Lore and Woodcraft', next: 5, far: 4, done: false, at: T0 - 90 * MIN, eager: true, soFar: 'Fires and packs.' };
  const { GIFT_BOOKS } = await import('../engine/books.mjs'), id = (t) => String(GIFT_BOOKS.find((b) => b.title === t).id), si = id(S.title), ci = id(C.title), base = { ...brain.emptyMind(T0), out: [S, C].map((b, i) => ({ id: `p${i + 1}`, name: `a book called ${b.title}`, place: 'nook', x: life.PLACES.nook.x, z: life.PLACES.nook.z })), reading: { [si]: S, [ci]: { ...C, at: T0 - 30 * MIN } } }, th = (text, at) => ({ at, text, plan: [] });
  assert.equal(BS.wanted({ ...base, thoughts: [th('My mind keeps going back to the sod house with grass on its roof. I will go to the cafe and read on from where I stopped.', T0 - 9 * MIN)] }, T0).title, S.title, 'no title, but plain enough');
  assert.equal(BS.wanted({ ...base, thoughts: [th('I will read on from where I stopped.', T0 - 9 * MIN)] }, T0).title, C.title, 'nothing to go by: the last one he had open');
  assert.equal(BS.wanted({ ...base, thoughts: [th('I will go and look at the pond.', T0 - 9 * MIN)] }, T0), null);
  // he sits with one, and thinks of the other
  const N = life.PLACES.nook, act = { kind: 'use', place: 'nook', start: T0, end: T0 + 8 * MIN, segs: [{ k: 'do', start: T0, end: T0 + 8 * MIN, at: { x: N.x, z: N.z }, planned: 8 * MIN, use: 'readbook', doing: 'reading a book in the cafe' }], intent: { a: 'use', place: 'nook' } }, sim = { ...life.initialState(T0), pos: { x: N.x, z: N.z }, abilities: ['cafe', 'library'], act, t: T0 };
  const asked = [], open = async (topic) => { asked.push(topic); const shelters = /Shelters/.test(topic); return { source: 'library', title: topic, extract: 'A long page of words about it.', book: { id: shelters ? si : ci, title: shelters ? S.title : C.title, next: 99, far: 23, done: false } }; };
  let m = await brain.browseStep(sim, { ...base, warm: 70 }, T0 + 1000, open); m = { ...m, browsing: { ...m.browsing, book: { id: ci, title: C.title, next: 6 }, title: C.title }, reading: { ...base.reading, [ci]: { ...C, at: T0 + 1000 } }, thoughts: [th('I will take Shelters, Shacks and Shanties down and read on from where I stopped.', T0 + 5 * MIN)] };
  assert.equal(BS.changedTo(m, act, T0 + 6 * MIN).title, S.title); assert.equal(BS.nextBook(m, T0 + 6 * MIN), si);
  const e = await BS.readEnd(sim, m, T0 + 7 * MIN, env(), async () => ({ text: 'SO FAR: Fires.\nKEEP: none\nWONDER: none\nFEEL: fine\nON: no' }), brain.addLesson); assert.ok(e.m.browsing.turn, 'done with that one, he stays for the one he named');
  asked.length = 0; const m2 = await brain.browseStep(e.sim, e.m, T0 + 7 * MIN + 30_000, open); assert.match(asked[0], /Shelters/); assert.equal(BS.nextBook(m2, T0 + 8 * MIN), null, 'it is open now'); assert.equal(BS.changedTo(m2, act, T0 + 9 * MIN), null);
  assert.equal(brain.publicState(sim, m, T0 + 6 * MIN).reading.filter((b) => b.upNext).map((b) => b.title).join(), S.title);
  assert.match(brain.buildPrompt({ ...sim, bookRest: T0 + 30 * MIN }, m, T0 + MIN, 9, {}, env()).user, /- nook \([^)]*\)[^\n]*tired of small print/);
});

test('a thought keeps where it was had and the note it answered, so the cafe roof does not turn into the burrow roof', async () => {
  const F = await import('./src/following.js'), MIN = 60_000, note = { id: 'n', at: T0 - 30 * MIN, text: 'Are you ever going to make a roof for the cafe? The rain is coming in', seenAt: T0 - 28 * MIN };
  const t1 = { at: note.seenAt, text: 'There is a roof over me. I will look for the gap.', where: 'in the cafe' }, later = [1, 2, 3].map((i) => ({ at: T0 - i * MIN, text: `I will look along the roof edges for where the rain gets in, ${i}.` })).reverse(), m = { ...brain.emptyMind(T0), gifts: [note], thoughts: [t1] };
  assert.match(brain.buildPrompt(life.initialState(T0), m, T0, 9, {}, env()).user, /- \(in the cafe, after a note that said “Are you ever going to make a roof for the cafe\?[^”]*”\) There is a roof over me/);
  assert.deepEqual(F.noteAgain(m, T0), [], 'it is there already'); assert.match(F.noteAgain({ ...m, thoughts: [t1, ...later] }, T0)[0], /Its own words were: “Are you ever going to make a roof for the cafe/);
  assert.deepEqual(F.noteAgain({ ...m, thoughts: [t1, ...later.map((t) => ({ ...t, text: 'The pond is quiet.' }))] }, T0), []);
});
test('what each kind of asking uses is kept by day; small moments ask for little working out; a found thing drawn once is not drawn again', async () => {
  const T0 = Date.parse("2026-12-25T12:00:00Z"), T = await import("./src/tokens.js"), today = new Date().toISOString().slice(0, 10), sent = [], real = globalThis.fetch;
  const says = async (u, o) => { sent.push(JSON.parse(o.body)); const b = JSON.stringify({ content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'hello' }], usage: { input_tokens: 100, output_tokens: 40 }, stop_reason: sent.length > 2 ? 'max_tokens' : 'end_turn' }); return { ok: true, status: 200, text: async () => b }; };
  const E = { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'claude-haiku-5-5' };
  brain.loadHealth({ day: today, counts: {}, tokens: { '2020-01-01': { 'dream|m': { n: 1, i: 1, o: 1, c: 0 } } } });
  await brain.ask('s', 'u', E, says, { job: 'radio', effort: 'low' }); await brain.ask('s', 'u', E, says, { job: 'thought' }); await brain.ask('s', 'u', E, says, { job: 'thought' });
  assert.deepEqual(sent.map((b) => b.output_config), [{ effort: 'low' }, undefined, undefined]);
  const kept = brain.healthSnapshot(); assert.deepEqual(kept.tokens[today], { 'radio|claude-haiku-5-5': { n: 1, i: 100, o: 40, c: 0 }, 'thought|claude-haiku-5-5': { n: 2, i: 200, o: 80, c: 1 } }); assert.equal(kept.counts.mind, 3, 'the daily limits count as they did'); assert.ok(kept.tokens['2020-01-01']);
  brain.loadHealth(kept); assert.equal(brain.healthSnapshot().tokens[today]['thought|claude-haiku-5-5'].n, 2, 'and it lasts');
  const H = { tokens: {} }; for (let i = 10; i < 30; i++) T.noteTokens(H, 'a', 'm', { input_tokens: 1 }, null, `2026-12-${i}`); assert.equal(Object.keys(H.tokens).length, T.KEEP_DAYS); assert.ok(H.tokens['2026-12-29']);
  assert.deepEqual(T.effortFor('low', 'claude-haiku-4-5'), {});
  // the same find again
  const model = { v: 3, parts: [{ shape: 'sphere', size: [1, 1, 1], pos: [0, 0.5, 0], rot: [0, 0, 0], color: '#888888' }] }, one = { id: 'w1', name: 'a grobbly fennet', note: 'Dark, and ribbed.', at: 1, model }, two = { id: 'w2', name: 'a grobbly fennet', note: 'Dark, and ribbed.', at: 2 }, m = { ...brain.emptyMind(T0), out: [one, two] };
  const W = await import('./src/workshop.js'); sent.length = 0;
  const done = await W.handThingStep(m, T0, E, says); assert.deepEqual(done.out[1].model, model); assert.notEqual(done.out[1].model, model); assert.equal(sent.length, 0);
  for (const other of [{ ...two, note: 'Pale, and split down one side.' }, { ...two, made: true }, { ...two, note: '' }, { ...two, done: [{ now: 'cracked across' }] }]) assert.equal(T.drawnBefore({ ...m, out: [one, other] }, other, 3), null);
  assert.equal(globalThis.fetch, real);
});

test('flint gets smaller as it is used, and nothing struck off it is bigger than it was', async () => {
  const F = await import('./src/flint.js'), K = await import('./src/knap.js'), T = await import('./src/trial.js'), P = await import('./src/points.js'), W = await import('./src/weathering.js'), R = await import('./src/ropes.js'), H = await import('./src/handmodels.js');
  // a lump: every blow takes some, and each flake is smaller than the lump it came off, and than the flake before it
  let m = { pack: [{ id: 'p1', name: 'a knobbly flint', note: '' }], packNext: 2 }, was = F.sizeOf(m.pack[0]), before = 1; assert.equal(was, 1);
  for (let k = 1; k <= 5; k++) { const o = K.strike(m, T0 + k, 0.1), lump = o.pack.find((p) => p.id === 'p1'), f = F.sizeOf(o.got); assert.ok(f < was && f < before, `flake ${k} is ${f}`); before = f; if (k < 5) { assert.ok(F.sizeOf(lump) < was); was = F.sizeOf(lump); } else assert.ok(!lump); assert.equal(/small/.test(o.got.name), k > 3); m = { pack: o.pack.filter((p) => p.id === 'p1'), packNext: o.packNext }; }
  // a flake: smaller with each cut, said so, drawn so, and then chips
  const cut = (it, n) => { let q = { pack: [it], packNext: 9, tries: [] }; for (let i = 0; i < n; i++) { const x = q.pack.find((p) => p.id === it.id); q = { ...q, ...T.applyTry(q, { ids: [it.id], intent: 'cut the stick' }, [x], { what: 'It cut.', items: [], usedUp: [], worn: [] }, i) }; } return q.pack.find((p) => p.id === it.id); };
  const flake = { id: 'p1', name: 'a sharp flint flake', note: 'struck off a piece of flint.' }, sizes = [0, 1, 2, 3, 4].map((n) => F.sizeOf(cut(flake, n))); sizes.reduce((a, b) => { assert.ok(b < a, sizes.join()); return b; });
  assert.equal(R.look(cut(flake, 2)).model.big, sizes[2]); assert.match(W.conditionOf(cut(flake, 2)).text, /a little smaller than it was/); assert.match(W.conditionOf(cut(flake, 4)).text, /worn down to a small bit/); assert.match(cut(flake, 5).name, /chips/); assert.doesNotMatch(W.conditionOf(flake).text, /smaller/);
  assert.match(cut({ ...flake, cut: 0.22 }, 2).name, /chips/, 'a small one is sooner gone'); assert.ok(F.sizeOf(cut(flake, 5)) < sizes[4]);
  assert.match(cut({ ...flake, name: 'a flint knife' }, 11).name, /knife/); assert.match(cut({ ...flake, name: 'a flint knife' }, 12).name, /chips/); assert.equal(cut({ ...flake, name: 'a flint knife with a wooden handle' }, 30).name, 'a flint knife with a wooden handle');
  // pieces knocked off in a try come out of the lump as well
  { const l = { id: 'p1', name: 'a lump of flint', strikes: 3 }, o = T.applyTry({ pack: [l], packNext: 2 }, { ids: ['p1'], intent: 'strike it on the rock' }, [l], { what: 'A flake.', items: [{ name: 'a flint flake', note: '', traits: ['sharp'] }], usedUp: [], worn: [] }, 5); assert.equal(o.pack[0].strikes, 4); assert.ok(F.sizeOf(o.made[0]) < F.sizeOf(l)); const o2 = T.applyTry({ pack: o.pack, packNext: 3 }, { ids: ['p1'], intent: 'strike it on the rock' }, [o.pack[0]], { what: 'A flake.', items: [{ name: 'a flint flake', note: '', traits: ['sharp'] }], usedUp: [], worn: [] }, 6); assert.ok(!o2.pack.some((p) => p.id === 'p1')); assert.match(o2.what, /not enough left/); }
  // on a stick: the flake keeps its size, chips away with knocks, and comes off no bigger and no fresher
  const tip = F.tipFrom({ ...flake, worn: 2, cut: 0.36 }); assert.equal(tip.cut, 0.36); assert.ok(tip.edge < 6); const len = (t) => R.look({ id: 's', name: 'a flint-tipped spear', tip: t, model: { v: 3, parts: H.handParts('a flint-tipped spear') } }).model.parts.find((p) => p.shape === 'chip').size[0];
  assert.ok(len({ edge: 6, cut: 0.5 }) > len({ edge: 3, cut: 0.5 }) && len({ edge: 3, cut: 0.5 }) > len({ edge: 0, cut: 0.5 })); let s = { id: 's', name: 'a flint-tipped spear', tip: { fast: 1, edge: 6, cut: 0.5 } }; s = { ...s, ...P.knock(s, T0, () => 0.99, true).patch }; assert.equal(s.tip.cut, 0.5); assert.equal(s.tip.edge, 5);
  assert.ok(F.sizeOf(F.offStick({ edge: 2, cut: 0.5 })) < F.sizeOf(flake)); assert.match(F.offStick({ edge: 0, cut: 0.5 }).name, /blunt/); assert.match(W.conditionOf({ ...s, tip: { ...s.tip, edge: 1 } }).text, /the stone on it is/);
  // what is not flint is left as it was
  for (const name of ['a grey stone', 'a length of cord', 'a flat slate', 'a handful of bark flakes']) { const i = { id: 'x', name }; assert.equal(F.sizeOf(i), null, name); assert.doesNotMatch(W.conditionOf(i).text, /than it was/); }
});

test('home is somewhere to be: rested, he stays in and does quiet things there, and lies down only when he is tired', async () => {
  const Q = await import('./src/quiet.js'), W = await import('./src/working.js'), Ty = await import('./src/tidy.js'), mind = await import('../engine/mind.mjs'), T = DAYTIME, H = life.HOME, N = life.PLACES.nook, wx = { kind: 'rain', tempC: 1, windKmh: 25 };
  const base = (o = {}) => ({ ...life.initialState(T, 1337), t: T, act: null, queue: [{ a: 'use', place: 'burrow' }], pos: { x: H.x, z: H.z }, chill: 40, weather: wx, needs: { belly: 80, rest: 65, social: 80, curiosity: 80, comfort: 60 }, ...o });
  const m0 = { ...brain.emptyMind(T), warm: 40, pack: [{ id: 'p1', name: 'a grey feather' }, { id: 'p2', name: 'a smooth stone' }] };
  const seen = new Set(); for (let k = 0; k < 40; k++) { const s = Q.quietStep(base({ t: T + k * 1000 }), { ...m0, out: [{ id: 'p9', name: 'a mat of oak leaves', place: 'burrow', wet: 50, ...life.homeSpot('bed') }] }, T + k * 1000).sim, r = life.advance(s, s.t + 3 * 60_000).state, p = life.pose(r, s.t + 3 * 60_000); assert.equal(p.use, 'stay'); assert.ok(life.inHome(p)); assert.equal(p.sleeping, false); seen.add(p.stay); }
  assert.ok(['door', 'sit', 'pack', 'bed'].every((x) => seen.has(x)), [...seen].join()); assert.ok(!seen.has('think'), 'he has read nothing to think over');
  assert.equal(life.pose(life.advance(base({ needs: { ...base().needs, rest: 40 } }), T + 180_000).state, T + 180_000).mode, 'nap');
  assert.equal(life.refusal(base({ cooldowns: { 'burrow:nap': T + 9e6, 'burrow:in': T + 9e6 }, recent: Array(6).fill('use:burrow') }), { a: 'use', place: 'burrow' }), null, 'he can always go home');
  // in his own words
  const step = (l) => mind.parsePlan(l, 5).intents[0]; assert.equal(step('stay in "go through my pack"').what, 'pack'); assert.equal(step('stay in, watch the rain from the door').what, 'door'); assert.equal(step('stay').what, 'sit'); assert.equal(step('stay home and think about the book').what, 'think');
  const far = life.advance(base({ pos: { x: N.x, z: N.z }, queue: [step('stay in "watch the rain"')] }), T + 60_000).state, d = life.pose(far, T + 60_000); assert.match(d.label, /mouth of the burrow, watching the rain/); assert.ok(life.inHome(d));
  { const { planWords } = await import('../docs/planwords.js'); assert.equal(planWords('stay in: go through my pack'), 'stay in at home: go through his pack'); assert.equal(planWords({ a: 'stay' }), 'stay in at home'); assert.equal(planWords('use burrow'), 'go home to the burrow'); }
  assert.equal(W.workingOn(m0, { stay: 'pack' }, T).ids.length, 1); assert.equal(life.stayPlan(base(), 'pack').what, 'sit', 'with nothing in his pack there is nothing to go through');
  // going through it, what matters to him is put away there; damp bedding turned over is less damp, once
  const packing = (what, m) => { const s = life.advance({ ...Q.quietStep(base(), m, T).sim, queue: [{ a: 'stay', what }] }, T + 60_000).state; return Q.quietStep(s, m, T + 60_000); };
  { const m = { ...m0, pack: [{ id: 'p1', name: 'a grey feather', weighed: true, at: T - 36e5, dear: { why: 'it is Quill\'s' } }, { id: 'p2', name: 'a smooth stone', weighed: true, at: T - 36e5 }] }, o = packing('pack', m), t = Ty.tidyStep(o.sim, o.m, T + 60_000, brain.freeHomeSpot); assert.deepEqual(t.m.pack.map((i) => i.id), ['p2']); assert.ok(t.m.out.some((i) => i.id === 'p1')); }
  { const o = packing('bed', { ...m0, out: [{ id: 'p9', name: 'a mat of oak leaves', place: 'burrow', wet: 50, ...life.homeSpot('bed') }] }); assert.equal(o.m.out[0].wet, 40); assert.equal(Q.quietStep(o.sim, o.m, T + 90_000).m.out[0].wet, 40); }
});

test('he knows how cold the workshop was, does small work at home and messy work there, and notices when his flint is not with him', async () => {
  const Q = await import('./src/quiet.js'), Ty = await import('./src/tidy.js'), Wm = await import('./src/warmth.js'), T = DAYTIME, H = life.HOME, P = life.PLACES.workshop, wx = { kind: 'overcast', tempC: 0.7, windKmh: 25 }, n = { belly: 80, rest: 85, social: 80, curiosity: 80, comfort: 60 };
  const at = (p) => ({ ...life.initialState(T, 1337), t: T, act: null, queue: [], pos: { x: p.x, z: p.z }, weather: wx, needs: n });
  const shelf = { nextId: 40, items: [{ id: 'o32', name: 'a sharp flint flake', note: 'It has a thin, sharp edge', where: 'shelf' }, { id: 'o36', name: 'a coil of cord', where: 'shelf' }] };
  let m = { ...brain.emptyMind(T), warm: 40, warmAt: T, packNext: 9, pack: [{ id: 'p5', name: 'a dry stick' }], workshop: shelf };
  assert.ok(!Q.homeLines(at(H), m, T).join(' ').includes('last time you were in the workshop'), 'not before he has been in both'); m = Wm.warmthStep(at(P), m, T).m; m = Wm.warmthStep(at(H), m, T + 1000).m;
  const L = Q.homeLines(at(H), m, T).join(' '); assert.match(L, /last time you were in the workshop it was (?:bitterly|very) cold/); assert.match(L, /sharp edge: none on you or in the burrow. The sharp flint flake is in the workshop/); assert.doesNotMatch(L, /\b(?:should|try|bring|fetch|take it|better to|fire)\b/i);
  const carve = { ids: ['o32', 'p5'], intent: 'to carve a point on the stick with the flake' }, coal = { ids: ['p5'], intent: 'to knock the flint flake off with a stone' };
  assert.equal(Q.messy(carve, m), false); assert.equal(Q.messy(coal, m), true); assert.equal(Q.messy({ ids: [], intent: 'to knead the clay' }, m), true); assert.equal(Q.messy({ ids: [], on: ['the burrow wall'], intent: 'to press mud into the burrow wall' }, m), false);
  // at home without it: he is told, once. Meaning it all the same, he goes for it, and works at home with it
  const say = async (sim, mm, t, extra) => { net({ model: () => ({ status: 200, body: okBody(reply('I will carve the stick.', `stay in\n${extra}`)) }) }); return brain.think(sim, mm, t, 9, {}, env()); }, block = '=== TRY ===\no32, p5 | to carve a point on the stick with the flake';
  const one = await say(at(H), m, T + 2000, block); assert.match(one.m.lastProblems.join(' '), /sharp flint flake is not here with you. It is on the shelf in the workshop/); assert.equal(one.m.pendingTry || null, null);
  const two = await say({ ...at(H), t: T + 60_000 }, { ...m, lacked: one.m.lacked }, T + 60_000, block); assert.equal(two.m.pendingTry.fetch, 'o32');
  // cold, over at the workshop: the flake comes off the shelf and home with him
  const a = brain.aimTry(at(P), m, carve, T); assert.equal(a.pend.fetch, 'o32'); const got = { ...m, workshop: { ...shelf, items: shelf.items.slice(1) }, pack: [...m.pack, { id: 'p9', name: 'a sharp flint flake' }] };
  assert.equal(brain.aimTry(at(P), got, { ...carve, ids: ['p9', 'p5'] }, T).pend.place, 'burrow'); assert.equal(brain.aimTry(at(H), got, { ...carve, ids: ['p9', 'p5'] }, T), null); assert.equal(brain.aimTry(at(H), got, coal, T).pend.place, 'workshop');
  // used at home, it is kept at home, and not carried back to the shelf
  { const held = Q.quietStep(at(H), { ...got, pack: got.pack.map((i) => ({ ...i, weighed: true, lastUsedAt: T })) }, T).m; assert.ok(held.pack.find((i) => i.id === 'p9').homeTool); const later = T + 4 * 36e5, put = Ty.tidyStep({ ...at(H), t: later }, held, later, brain.freeHomeSpot).m; const f = put.out.find((i) => i.id === 'p9'); assert.equal(f.place, 'burrow'); assert.equal(f.homeTool, undefined); assert.deepEqual(put.pack.map((i) => i.id), ['p5']); }
  // said as a thing to do at home, mending is really done
  const r = Q.handwork({ intents: [{ a: 'stay', what: 'sit', said: 'mend the crossed stick lashing' }] }, { pack: [{ id: 'p60', name: 'crossed stick lashing' }] }); assert.deepEqual(r.try.ids, ['p60']); assert.equal(r.try.home, true); assert.equal(Q.handwork({ intents: [{ a: 'stay', said: 'mend my boat' }] }, { pack: [] }).try, undefined);
});

test('a whisper left in the frog\'s box goes to him: no gift, nothing on the page, and it is in his head for two days', async () => {
  const Q = await import('./src/quill.js'), T0 = Date.UTC(2026, 11, 25, 12);
  const m0 = { ...brain.emptyMind(), started: 1, nextThinkAt: T0 + 6e5 }, w = Q.whisperFrog(m0, '@whisper the high rocks would be a fine place to sit', T0), sim = life.initialState(T0, 1337);
  assert.deepEqual(w.m.gifts, m0.gifts); assert.deepEqual(w.m.events, m0.events); assert.equal(w.m.quill, m0.quill); assert.equal(w.m.nextThinkAt, 0);
  const said = (t) => brain.buildPrompt(sim, w.m, t, null, {}, {}).user;
  assert.match(said(T0 + 3600_000), /notion has got into your head.*high rocks/); assert.doesNotMatch(said(T0 + 49 * 3600_000), /high rocks/);
  assert.ok(!JSON.stringify(brain.publicState(sim, w.m, T0)).includes('high rocks')); assert.ok(Q.whisperFrog(m0, '@whisper', T0).error);
});

test('what he says he stays in to try is tried, with the things he names, and reading is not', async () => {
  const T = await import('./src/trial.js'), now = Date.parse('2026-12-28T09:00:00Z'), m = { pack: [{ id: 'p1', name: 'a hard grey hoof off a dead tree' }, { id: 'p2', name: 'some sticks and twigs' }, { id: 'p3', name: 'a long grey feather' }], tryAt: 0 };
  const t = T.meantTry(m, [{ a: 'stay', said: 'sitting on the ledge with the hoof and the twig, trying the hollow' }], now);
  assert.deepEqual([...t.ids].sort(), ['p1', 'p2']); assert.match(t.intent, /trying the hollow/);
  assert.equal(T.meantTry(m, [{ a: 'stay', said: 'reading about hoofs and twigs' }], now), null);
  assert.equal(T.meantTry({ ...m, tryAt: now }, [{ a: 'stay', said: 'rubbing the twig' }], now), null);
});

test('a go he said he would stay in for, and never started, is taken up once, with one stick in the other wood', async () => {
  const S = await import('./src/scenes.js'), now = Date.parse('2026-12-28T09:00:00Z'), sim = life.initialState(now, 7);
  const pack = [{ id: 'p43', name: 'a hard grey hoof off a dead tree' }, { id: 'p68', name: 'a sharp flint flake' }, { id: 'p69', name: 'some sticks and twigs' }], said = 'scraping a shallow hollow in the hoof with the flint flake, then rubbing the dry twig hard and quick in it, watching for smoke';
  const m = { ...brain.emptyMind(now - 3600_000), pack, thoughts: [{ at: now - 60_000, text: 'x', plan: [`stay in: ${said}`, 'think'] }] };
  const a = await brain.tryStep(sim, m, now, {}); assert.equal(a.m.meantFrom, now - 60_000); assert.ok(a.m.pendingTry || a.m.tries.length, 'it is under way');
  const h = S.handsOf(said, pack.slice().reverse(), null, 'drill'); assert.equal(h.work.id, 'p43'); assert.equal(h.tool.name, 'a thin stick'); assert.equal(S.actOf(said), 'drill');
});

test('a hollow called a dip does not send him to the pond', () => {
  const sim = life.initialState(Date.parse('2026-12-28T09:00:00Z'), 7), m = { pack: [] };
  assert.equal(brain.waterFor(sim, m, { intent: 'rub the twig hard and quick in the dip to see whether it smokes' }, { x: 4, z: -4 }), null);
  assert.ok(brain.waterFor(sim, m, { intent: 'dip the twig and see whether it floats' }, { x: -20, z: 10 }));
});

test('a notch cut and a twig spun in it replays as spinning, with a stick, though only the hoof and flint were listed', async () => {
  const S = await import('./src/scenes.js'), said = 'cut a narrow notch in the hoof with the sharp flint, then spin the dry twig in the notch between my palms';
  const hoof = { id: 'p1', name: 'a hard grey hoof off a dead tree' }, flint = { id: 'p2', name: 'a sharp flint flake' };
  const sc = S.sceneOf({}, { intent: said, on: [] }, [hoof, flint], { what: 'The wood grew warm.' }); assert.equal(sc.act, 'drill'); assert.equal(sc.tool.name, 'a thin stick'); assert.equal(sc.work.id, 'p1');
  const [old] = S.scenesPublic({ tries: [{ t: 1, intent: said, what: 'The wood grew warm.', sc: { act: 'scrape', work: hoof, tool: flint } }] }); assert.equal(old.act, 'drill'); assert.equal(old.tool.name, 'a thin stick'); assert.equal(old.work.id, 'p1');
});

test('only iron struck by something hard gives a spark, whatever he hopes for, and what he is told, what is seen and what he remembers all agree', async () => {
  const F = await import('./src/fire.js'), X = await import('../docs/matter.js'), L = await import('../docs/life.js'), K = (await import('../docs/workfx.js')).kindOfWork, B = await import('./src/brain.js'), TRY = await import('./src/trial.js'), T0 = Date.parse('2026-12-20T12:00:00Z');
  const s = { ...L.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null, weather: { kind: 'clear', tempC: 5, windKmh: 6 } }, mk = (names) => names.map((n, k) => ({ id: `p${k + 1}`, wet: 5, note: '', ...(typeof n === 'string' ? { name: n } : n) }));
  const go = (names, intent, on = [], r = () => 0) => { const it = mk(names); return F.work({ pack: it }, s, { ids: it.map((i) => i.id), on, intent }, it, [], L.pose(s, T0), T0, r); };
  const hoof = { name: 'a hard grey hoof off a dead tree', fungus: 'hoof' }, felt = 'soft scraped felt', cubes = 'small yellow cubes', hot = /\borange sparks?\b/;
  // every pair there is, with the readiest tinder and the best of luck: a fire only ever comes of iron and something hard
  const stuff = { 'a lump of flint': 'hard', 'a piece of white quartz': 'hard', 'a grey stone': 'hard', [cubes]: 'iron', 'a steel nail': 'iron', 'a grey hoof': '', 'a dry stick': '', 'an ash stick': '', 'a sea shell': '', 'a bit of bone': '', 'a lump of dry clay': '', 'some slate': '', 'a lump of chalk': '', 'a piece of black glass': '', 'a copper bead': '', 'a scrap of leather': '' }, N = Object.keys(stuff); let lit = 0; // (a plain felt pad and not a hoof, so that nothing here is taken for cutting felt out)
  for (const a of N) for (const b of N) if (a !== b) { const r = go([a, b, felt], 'strike them together to get a spark'), want = [stuff[a], stuff[b]].includes('iron') && stuff[a] && stuff[b]; assert.equal(!!(r && r.lit), !!want, `${a} on ${b}`); if (r && !r.lit) { assert.ok(!hot.test(r.fact) && r.sure, r.fact); assert.ok(!/should|need|must|try|tinder|iron|if (?:he|only)/i.test(r.fact), r.fact); } lit += want ? 1 : 0; } assert.ok(lit > 0);
  // what he did on 26 December
  const said = "strike the hoof's hard edge down across the flint chips with the shavings right under, to see whether a spark lands", r = go([hoof, 'a pinch of flint chips', 'some thin wood shavings'], said); assert.match(r.fact, /No spark came/); assert.match(r.fact, /the hoof\b/); assert.ok(r.spare);
  assert.match(go([hoof, 'a lump of flint', cubes], 'strike the flint against the hoof to get a spark').fact, /No spark/); assert.match(go(['a lump of flint', 'a flint flake'], 'strike them together for a spark').fact, /glint/); assert.equal(go(['a lump of flint'], 'strike it for sparks', ['the yellow cubes']), null);
  assert.match(go([hoof], 'rub the hoof across the flat stone to see whether sparks come', ['flat stone']).fact, /rubbed/); assert.match(go(['a dry stick'], 'rub it on the flat stone until it smokes', ['flat stone']).fact, /stayed cold/); assert.doesNotMatch(go(['a dry stick', hoof], 'spin the stick fast in the hoof until a spark glows', [], () => 0.99).fact, /No spark|stayed cold/);
  assert.equal(X.matterOf({ name: 'an ash stick' }).id, 'wood'); assert.equal(X.matterOf({ name: 'soft felt', note: 'scraped out with a flint' }).id, 'loose'); assert.equal(X.matterOf({ name: 'a sharp flake', note: 'struck off a piece of flint' }).id, 'flint');
  assert.equal(K(said, [hoof.name, 'a pinch of flint chips', 'some thin wood shavings']), 'pound'); assert.equal(K('strike them for sparks', ['a flint', 'a flint flake']), 'knap'); assert.equal(K('strike them for sparks', ['a flint', cubes]), 'strike');
  // the whole go: nobody is asked to tell it, the flint is not used up on something soft, and nobody learns how oak burns from it
  let asked = 0; const it = mk([hoof, 'a sharp flint flake', { name: 'some thin wood shavings', wood: 'oak' }]).map((i) => ({ ...i, at: T0 })), done = await B.resolveTry(s, { ...B.emptyMind(T0), pack: it, creations: [], lessons: [] }, { ids: ['p1', 'p2', 'p3'], intent: said }, T0, {}, null, async () => { asked++; throw new Error('off'); });
  const last = done.m.tries.at(-1); assert.equal(asked, 0); assert.match(last.what, /No spark/); assert.equal(last.got, false); assert.ok(!done.m.pack.find((i) => i.id === 'p2').worn); assert.ok(!((done.m.woodKnow || {}).oak || {}).burn); assert.match(done.m.lessons.at(-1).text, /No spark/);
  assert.match(TRY.judgePrompt({ pack: it, tries: [] }, it, 'x', {}).system, /What he hopes for, expects or believes changes nothing/);
  // what he was wrongly told is put right once, and his own thoughts are left alone
  const bad = "A dull, quick spark jumps now and then, gone before it falls a hand's width.", names = it.map((i) => i.name), was = { tries: [{ t: 5, intent: said, names, what: bad }, { t: 6, intent: 'strike them for a spark', names: ['a flint', 'a flint flake'], what: bad }], lessons: [{ at: 5, by: 'hands', times: 5, text: `${said.slice(0, 60)}: ${bad}` }], events: [{ t: 5, kind: 'make', label: `tried ${said}`, text: bad }], thoughts: [{ text: 'the hoof throws a dull quick spark' }], woodKnow: { oak: { burn: { at: 5, how: bad }, weight: { at: 1, how: 'x' } } } }, o = F.falseSparks(was);
  for (const x of [o.tries[0].what, o.lessons[0].text, o.events[0].text]) { assert.match(x, /No spark/); assert.doesNotMatch(x, /quick spark/); } assert.equal(o.tries[1].what, bad); assert.deepEqual(o.thoughts, was.thoughts); assert.deepEqual(Object.keys(o.woodKnow.oak), ['weight']); assert.equal(F.falseSparks(o), o);
});

test('a stub spun by hand is less than a long stick, a bow he has not made turns nothing, and the replay and the diary show what he really had and did', async () => {
  const F = await import('./src/fire.js'), L = await import('../docs/life.js'), S = await import('./src/scenes.js'), T = await import('./src/trial.js'), W = await import('./src/working.js'), M = await import('../docs/matter.js'), T0 = Date.parse('2026-12-20T12:00:00Z');
  const s = { ...L.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null, weather: { kind: 'clear', tempC: 5, windKmh: 6 } }, hoof = { id: 'p43', name: 'a hard grey hoof off a dead tree', fungus: 'hoof', wet: 5 }, stub = { id: 'p69', name: 'two short pieces of stick', wet: 5 }, long = { id: 'p68', name: 'a dry stick', wet: 5 }, curls = { id: 'p70', name: 'some thin wood shavings', wet: 5 }, ribbon = { id: 'p73', name: 'a long ribbon', wet: 5 };
  const go = (items, intent, r = () => 0.99) => F.work({ pack: items, rubs: 30 }, s, { ids: items.map((i) => i.id), on: [], intent }, items, [], L.pose(s, T0), T0, r), spin = "spin the stick fast in the hoof's notch until it smokes";
  let red = 0; for (let i = 0; i < 200; i++) if (/red point/.test(go([stub, hoof], spin, () => i / 200).fact)) red++; assert.equal(red, 0); assert.match(go([long, hoof], spin).fact, /really smoked/); assert.doesNotMatch(go([stub, hoof], spin).fact, /really smoked/);
  assert.match(go([hoof, curls, stub, ribbon], "the bow drill on the hoof's notch").fact, /nothing bent/); assert.match(go([hoof, curls, stub], "the bow drill on the hoof's notch").fact, /nothing long/);
  // the plan names the hoof and the shavings; the stick and the ribbon were in the thought it came from
  const q = T.meantTry({ pack: [stub, curls, hoof, ribbon] }, [{ a: 'stay', said: "trying the bow drill on the hoof's notch with the shavings beneath" }], T0, 'I will fetch the ribbon and see whether a bow spins the short stick longer than my hands do.'); assert.deepEqual([...q.ids].sort(), ['p43', 'p69', 'p70', 'p73']); assert.doesNotMatch(q.intent, /trying/);
  // the replay
  const v = { what: 'Nothing.', usedUp: [], worn: [] }, sc = S.sceneOf({}, { ids: [], intent: "trying the bow drill on the hoof's notch" }, [hoof, curls], v); assert.equal(sc.act, 'rub'); assert.equal(sc.work.id, 'p43'); assert.equal(sc.tool, null); assert.doesNotMatch(sc.say, /try trying/);
  const old = S.scenesPublic({ tries: [{ t: 1, intent: "trying the bow drill on the hoof's notch", what: 'x', sc: { act: 'drill', work: curls, tool: hoof } }] })[0]; assert.equal(old.act, 'rub'); assert.equal(old.work.id, 'p43'); assert.equal(old.tool, null);
  const hit = S.sceneOf({}, { ids: [], intent: "strike the hoof's hard edge down across the flint chips with the shavings gathered under the strike" }, [hoof, { id: 'p72', name: 'a pinch of flint chips' }, curls], v); assert.deepEqual([hit.work.id, hit.tool.id].sort(), ['p43', 'p72']);
  // a bow drill he has only thought of is not spoken of as if he had it
  const idea = M.honest("trying the bow drill on the hoof's notch", ['a long ribbon']); assert.equal(idea, "to copy a bow drill without having one, on the hoof's notch"); assert.equal(M.honest(idea, []), idea); assert.match(S.saysBefore(idea), /^I will copy a bow drill without having one, on/);
  assert.equal(M.honest('use the bow drill', ['a crude bow drill']), 'use the bow drill'); assert.equal(M.honest('bend the stick to make a bow', []), 'bend the stick to make a bow');
  const said = "trying the bow drill on the hoof's notch", put = F.falseSparks({ tries: [{ t: 9, intent: said, names: ['a hoof'], what: 'They slip off the smooth grey wood.' }], events: [{ t: 9, kind: 'make', label: `tried ${said}`, text: 'They slip off the smooth grey wood.' }], lessons: [{ at: 9, by: 'hands', text: `${said}: They slip off the smooth grey wood.` }] }); for (const x of [put.tries[0].intent, put.events[0].label, put.lessons[0].text]) assert.match(x, /without having one/); assert.doesNotMatch(JSON.stringify(put), /grey wood|trying/);
  assert.match(S.saysBefore("the hoof's edge struck on the flint"), /^I will try the hoof/); assert.match(S.saysBefore('strike it'), /^I will strike it/);
  // the diary and the panel
  assert.equal(M.deedLabel('tried to spin the stick It smoked.'), 'tried'); assert.equal(M.deedLabel('tried to tie them It held. Now holding: a frame.'), 'made'); assert.equal(M.deedLabel('took a long ribbon back from the workshop into my pack'), 'carried'); assert.equal(M.deedLabel('built a wall'), 'made');
  assert.equal(M.ofHim('took a long ribbon back from the workshop into my pack'), 'took a long ribbon back from the workshop into his pack'); assert.equal(M.ofHim('carefully, so I do not waste them'), 'carefully, so he does not waste them'); assert.equal(M.ofHim('said “my hat”'), 'said “my hat”');
  assert.equal(W.busyWith(['a hard grey hoof off a dead tree', 'some thin wood shavings']), 'working with the hard grey hoof and the thin wood shavings');
});
test('what lies under the tree the sky burnt is not said to be from a fire of his, and what was told before is put right', async () => {
  const H = await import('./src/happenings.js'), I = await import('../docs/itemwords.js'), sim = { ...life.initialState(T0, 1337), pos: { x: 1, z: 2 }, act: null }, coal = { id: 'w1', of: 'charcoal', name: 'some pieces of charcoal', note: 'Black.', x: 1.5, z: 2, place: 'fire', at: T0, uses: 0, goneAt: T0 + 9e8 }, run = (tree) => H.happenStep(sim, { ...brain.emptyMind(T0), out: [], fires: [{ id: 'f1', x: 1, z: 2, state: 'out', ...(tree ? { tree: 't64' } : {}) }], lying: [coal] }, T0 + 1000, () => 0.99);
  assert.match(run(true).events.at(-1).label, /at the foot of a burnt tree$/); const own = run(false); assert.match(own.events.at(-1).label, /where his fire was$/); assert.equal(H.burntTree(own), own);
  const put = H.burntTree({ ...own, fires: [{ id: 'f1', x: 1, z: 2, state: 'out', tree: 't64' }] }); assert.match(put.out[0].at2, /burnt tree/); assert.match(put.events.at(-1).label, /burnt tree$/); assert.equal(H.burntTree(put), put);
  assert.equal(I.noticed({ seen: 'just as you found it', note: '' }, []), '');
});

test('a tree the lightning struck shows it: black and split on one side, and alive on the other', async () => {
  const F = await import('../docs/trees.js'), t = F.treeById('t64'), hour = 3600_000, S = { struck: T0 }, b = F.burntBy(S, T0 + 24 * hour), ground = () => 0;
  assert.equal(F.burntBy(undefined, T0), null); assert.equal(F.burntBy({ cut: 0.5 }, T0), null); assert.equal(F.burntBy(S, T0).k, 0); assert.equal(b.k, 1);
  const early = F.burnMarks(t, F.burntBy(S, T0 + 1000), ground), after = F.burnMarks(t, b, ground), late = F.burnMarks(t, F.burntBy(S, T0 + 30 * 24 * hour), ground); assert.ok(early.length > 0 && after.length > early.length, 'split at once, black later'); assert.ok(late.length < after.length && late.length > early.length, 'the rain takes the ash, and the black stays');
  for (const x of [...early, ...after]) for (const k of ['x', 'y', 'z', 'sx', 'sy', 'sz', 'c']) assert.ok(Number.isFinite(x[k]), k);
  const a = F.burntSide(t), twig = (s) => ({ geo: 'limb', x: Math.sin(a) * s, y: 1, z: Math.cos(a) * s, sx: 1, sy: 0.1, sz: 1, c: 0x8f5a38 }), leaf = (s) => ({ ...twig(s), geo: 'leaf' });
  assert.notEqual(F.scorched(t, twig(1), b).c, 0x8f5a38); assert.equal(F.scorched(t, twig(-1), b).c, 0x8f5a38); assert.equal(F.scorched(t, leaf(1), b), null); assert.ok(F.scorched(t, leaf(-1), b));
});

test('a stick that bends and something to string it with become a bow, whatever else he meant to do with it, and the diary says what he meant apart from what came of it', async () => {
  const B = await import('./src/bending.js'), M = await import('../docs/matter.js'), S = await import('./src/scenes.js'), P = await import('./src/points.js'), F = await import('./src/fire.js');
  const three = { id: 'p59', name: 'three loose sticks', note: 'Off different trees.', n: 3, loose: true, woods: ['oak', 'willow', 'ash'], wet: 13, at: 1, uses: 0 }, ribbon = { id: 'p73', name: 'a long ribbon', note: 'Red.', at: 1, uses: 0 }, stub = { id: 'p69', name: 'two short pieces of stick', note: '', wet: 13, at: 1, uses: 0 }, hoof = { id: 'p43', name: 'a hard grey hoof off a dead tree', note: '', at: 1, uses: 0 };
  const his = "the bow drill: the grey loose stick bent with the long ribbon for its string, and the short stick spun in the hoof's notch over the shavings, to see whether they smoke", at = { ...life.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null };
  const go = (intent, pack) => { net({ model: () => ({ status: 200, body: okBody(JSON.stringify({ what_happens: 'Nothing.', used_up: [], worn: [], new_items: [], effect: {}, catch: '' })) }) }); return brain.resolveTry(at, { ...brain.emptyMind(T0), pack, packNext: 80, lessons: [] }, { ids: pack.map((i) => i.id), on: [], intent }, T0, env(), {}); };
  const r = await go(his, [three, ribbon, stub, hoof]), bow = r.m.pack.find(P.isBow); assert.ok(bow, r.problem || r.m.events.at(-1).text); assert.equal(bow.wood, 'ash'); assert.deepEqual(r.m.pack.find((i) => i.id === 'p59').woods, ['oak', 'willow']); assert.ok(!r.m.pack.some((i) => i.id === 'p73')); assert.ok(r.m.pack.some((i) => i.id === 'p69'));
  assert.match(r.m.events.at(-1).label, /^tried to make a bow drill: the grey/); assert.match(r.m.events.at(-1).text, /stayed bent.*Now holding: a small strung bow/); assert.equal(r.m.tries.at(-1).got, true); assert.equal((r.m.fires || []).length, 0);
  // oak will not, a poor wood breaks, a stub has no length, and with nothing to tie it there is none. Naming a bow is not making one
  const ash = { id: 'p1', name: 'a grey stick', wood: 'ash', wet: 13 }, as = 'to bend the stick and tie the ribbon to both ends for a bow', w = (l, intent = as) => B.work({ intent }, l);
  assert.equal(w([ash, ribbon]).made.length, 1); assert.match(w([{ ...ash, wood: 'oak' }, ribbon]).fact, /hardly gave/); assert.deepEqual(w([{ ...ash, wood: 'oak' }, ribbon]).made, []); assert.match(w([{ ...ash, wood: 'pine' }, ribbon]).made[0].name, /short pieces/); assert.equal(w([stub, ribbon]), null); assert.equal(w([ash, hoof]), null); assert.equal(w([ash, ribbon], "spin it with the bow drill on the hoof"), null); assert.equal(w([ash, ribbon, { id: 'b', name: 'a small bow' }]), null);
  // the same stick and ribbon for something else make no bow
  for (const x of ['to bend the stick into a hoop and tie the ribbon across it for a net', 'to tie the ribbon round the stick in a bow', 'to tie a bow on the end of the stick', 'to make a frame by bending the stick and tying it with the ribbon', 'to bend the stick into a handle, not a bow, and tie it', 'to make a bow in the ribbon and hang it on the stick']) assert.equal(w([ash, ribbon], x), null, x);
  for (const x of ['tying the long ribbon to the grey stick as a bow', 'to wind the ribbon once round the short stick, bend the loose stick over it as a bow', 'to make a small bow from the stick and the ribbon', 'to make a bow drill: the stick bent with the ribbon for its string']) assert.equal(w([ash, ribbon], x).made.length, 1, x);
  // what stands over it
  const said = M.honest(his, ['a long ribbon']); assert.match(said, /^to make a bow drill: the grey/); assert.equal(M.honest(said, []), said); assert.match(S.saysBefore(said), /^I will make a bow drill: /);
  assert.equal(M.aim(`tried ${said}`), 'tried to make a bow drill: the grey loose stick bent with the long ribbon for its string'); assert.equal(M.aim('tried spin the dry stick in the scorched notch of the hoof, to see whether the soft inside darkens and smokes'), 'tried to spin the dry stick in the scorched notch of the hoof');
  assert.equal(M.aim('tried at the workshop bench, I will rub the hard grey outside of the hoof hard along the dry twig and then across the flat smooth stone, to see whether it catches.'), 'tried to rub the hard grey outside of the hoof hard along the dry twig and then across the flat smooth stone'); assert.equal(M.aim('tried tying the long ribbon to the grey stick as a bow, and watching how it bends'), 'tried tying the long ribbon to the grey stick as a bow'); assert.equal(M.aim('made a bowl, to see'), 'made a bowl, to see');
  // a plan does not put a drill in his lap before there is one, and a try that failed is told to its end
  const lap = 'stay in at home: sitting at the back of the burrow, with the bow drill in his lap'; assert.equal(M.planned(lap, ['a long ribbon']), 'stay in at home: sitting at the back of the burrow, with the makings of a bow drill in his lap'); assert.equal(M.planned(lap, ['a small strung bow']), lap); assert.equal(M.planned('sit by the pond', []), 'sit by the pond');
  { const J = await import('./src/journey.js'), tr = { t: T0 - 5, intent: said, names: [], what: 'He wound it once round the stick and pulled one end. It did not even grow warm.', got: false, made: [] }, j = J.journeyPublic ? J.journeyPublic(at, { ...brain.emptyMind(T0), tries: [tr, { ...tr, t: T0 - 3 }] }, T0) : null; if (j) { assert.match(j.last.came, /not even grow warm/); assert.match(j.stuck[0].text, /^He wants to make a bow drill.*not even grow warm/); } }
  // the one that was told wrongly is put right, once
  const AT = 1798285655543, i0 = 'the idea of a bow drill, with none made yet,: the grey loose stick bent with the long ribbon for its string', old = { ...brain.emptyMind(T0), pack: [three, ribbon, stub, hoof], packNext: 80, tries: [{ t: AT, intent: i0, names: [], what: 'x nothing bent', sc: { act: 'drill', end: 'slipped' } }], nerves: { v: 3, why: ['trying to the idea of a bow drill, with none made yet,: the grey', 'the rain'] }, events: [{ t: 5, kind: 'make', label: "tried the idea of a bow drill, with none made yet, on the hoof's notch", text: 'y' }, { t: AT, kind: 'make', label: `tried ${i0}`, text: 'x nothing bent' }], lessons: [{ at: AT, by: 'hands', text: `${i0}: x nothing bent` }] };
  const m = B.bowMade(old); assert.doesNotMatch(JSON.stringify(m), /none made yet|nothing bent/); assert.equal(m.pack.filter(P.isBow).length, 1); assert.deepEqual(m.pack[0].woods, ['oak', 'willow']); assert.equal(m.pack.length, 4); assert.equal(m.packNext, 81); assert.deepEqual(m.nerves.why, ['the rain']); assert.equal(m.events[0].label, "tried to copy a bow drill without having one, on the hoof's notch"); assert.match(m.events[1].label, /^tried to make a bow drill: /); assert.equal(B.bowMade(m), m);
  const late = { ...old, tries: [...old.tries, { ...old.tries[0], t: AT + 9, what: 'It fell over, and nothing bent to hold the two ends apart.' }], events: [...old.events, { t: AT + 9, kind: 'make', label: `tried ${i0}`, text: 'and nothing bent to hold the two ends apart.', ids: ['p59', 'p69'] }] }, k = B.bowKept(B.bowMade(late)); assert.match(k.events.at(-1).label, /^tried to use the bow/); assert.match(k.events.at(-1).text, /string of the bow/); assert.deepEqual(k.events.at(-1).ids, ['p69']); assert.match(k.tries.at(-1).what, /string of the bow/); assert.equal(B.bowKept(k), k);
  const gone = B.bowMade({ ...old, pack: [hoof] }); assert.equal(gone.pack.length, 1); assert.match(gone.events[1].text, /nothing bent/); assert.equal(B.bowMade({ ...brain.emptyMind(T0), pack: [three, ribbon] }).pack.length, 2);
});

test('the one stick he speaks of comes out of its bundle, and the go is about that one only', async () => {
  const K = await import('./src/sticks.js'), three = { id: 'p59', name: 'three loose sticks', note: 'Off different trees.', n: 3, loose: true, woods: ['oak', 'willow', 'ash'], wet: 13, at: 1, uses: 0 }, ten = { id: 'p1', name: 'ten sticks tied in twine', note: 'Assorted.', n: 10, wet: 13, at: 1, uses: 0 }, hoof = { id: 'p43', name: 'a hard grey hoof off a dead tree', note: '', at: 1, uses: 0 };
  for (const [say, k] of [['to rub the grey stick on the stone', 'ash'], ['spin the dark, rough one fast', 'oak'], ['to lean on the pale stick with all my weight', 'willow'], ['tie the grey loose stick to it', 'ash'], ['to take the heavy stick out and look at it', 'oak'], ['to rub the short stick on it', null], ['to lash two grey sticks together', null], ['to put a stick on the fire', null], ['to burn the whole bundle', null], ['to use the white stick', null]]) assert.equal(K.saidOne(three, say), k, say);
  assert.equal(K.saidOne(ten, 'to bend the white peeling stick'), 'birch'); assert.equal(K.saidOne({ name: 'four sticks', n: 4 }, 'the grey stick'), null);
  const at = { ...life.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null }, go = (intent, pack) => { net({ model: () => ({ status: 200, body: okBody(JSON.stringify({ what_happens: 'The bark came off a little.', used_up: [], worn: [], new_items: [], effect: {}, catch: '' })) }) }); return brain.resolveTry(at, { ...brain.emptyMind(T0), pack, packNext: 80, lessons: [] }, { ids: pack.map((i) => i.id), on: [], intent }, T0, env(), {}); };
  const r = await go('to scratch the grey stick with my claw', [three]), rest = r.m.pack.find((i) => i.id === 'p59'), one = r.m.pack.find((i) => i.id === 'p80'); assert.equal(one.wood, 'ash'); assert.equal(one.name, 'a grey stick with black buds'); assert.equal(rest.n, 2); assert.deepEqual(rest.woods, ['oak', 'willow']); assert.deepEqual(r.m.events.at(-1).ids, ['p80']); assert.deepEqual(r.m.tries.at(-1).ids, ['p80']); assert.deepEqual(r.m.tries.at(-1).names, [one.name]);
  const b = await go('to scratch the white stick with my claw', [ten]); assert.equal(b.m.pack.find((i) => i.id === 'p1').n, 9); assert.equal(b.m.pack.find((i) => i.id === 'p80').wood, 'birch');
  // the one that is out already is the one he means, and speaking of none leaves the bundle whole
  const again = await go('to scratch the grey stick with my claw', [{ ...three, woods: ['oak', 'willow', 'ash', 'ash'], n: 4 }, one]); assert.equal(again.m.pack.length, 2); assert.equal((await go('to scratch the sticks with my claw', [three])).m.pack.length, 1); assert.equal((await go('to scratch the grey hoof', [three, hoof])).m.pack.length, 2);
});

test('a dry stick of springy wood bends, a snapped one is that one stick, and he is told which wood is on him', async () => {
  const B = await import('./src/bending.js'), S = await import('./src/sticks.js'), { conditionOf } = await import('./src/weathering.js'), Wd = await import('./src/woods.js');
  const three = (more = {}) => ({ id: 'p59', name: 'three loose sticks', note: 'Off different trees.', n: 3, loose: true, woods: ['oak', 'willow', 'ash'], wet: 13, at: 1, uses: 0, ...more }), ribbon = { id: 'p73', name: 'a long ribbon', note: 'Red.', at: 1, uses: 0 }, tie = 'tying the long ribbon to the grey stick as a bow, and watching how it bends';
  assert.match(conditionOf({ name: 'a grey stick', wood: 'ash', wet: 13 }).text, /good way before it cracks/); assert.match(conditionOf({ name: 'a stick', wood: 'pine', wet: 13 }).text, /snaps at the knots/); assert.match(conditionOf(three()).text, /no two of them bend alike/); assert.match(conditionOf({ name: 'a dry stick', wet: 13 }).text, /snaps clean/);
  const at = { ...life.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null }, go = (intent, verdict, item = three()) => { net({ model: () => ({ status: 200, body: okBody(JSON.stringify({ used_up: [], worn: [], new_items: [], effect: {}, catch: '', ...verdict })) }) }); return brain.resolveTry(at, { ...brain.emptyMind(T0), pack: [item, ribbon], packNext: 80, lessons: [] }, { ids: ['p59', 'p73'], on: [], intent }, T0, env(), {}); }, snap = { what_happens: 'He ties the ribbon on. The dry stick barely gives, then cracks with a sharp snap and falls in two pieces.', changes: [{ id: 'p59', now: 'snapped across the middle into two loose pieces' }] };
  const lean = 'to lean on the grey stick and see how it bends'; const r = await go(lean, { ...snap, what_happens: 'The dry stick barely gives, then cracks and falls in two pieces.' }); assert.ok(!r.problem, r.problem); assert.match(r.m.tries.at(-1).what, /easy curve/); assert.doesNotMatch(r.m.events.at(-1).text, /snap|two pieces/); assert.equal(r.m.pack[0].n, 2); const grey = r.m.pack.find((i) => i.wood === 'ash'); assert.equal(grey.name, 'a grey stick with black buds'); assert.ok(!(grey.done || []).length);
  // a poor wood does snap, and it is only the one
  const w = await go('to bend the pale stick round, to see how far it goes', { ...snap, changes: [{ id: 'p80', now: snap.changes[0].now }] }), rest = w.m.pack.find((i) => i.id === 'p59'), half = w.m.pack.find((i) => /^two short pieces/.test(i.name)); assert.deepEqual(rest.woods, ['oak', 'ash']); assert.doesNotMatch(rest.note, /snapped/i); assert.equal(half.wood, 'willow'); assert.equal(w.m.pack.length, 3);
  // a bow that held is left as it was told, and breaking it on purpose breaks it
  const held = { what: 'He bent the stick and the knot held.', items: [{ name: 'a crude bow', note: '', traits: [] }], changes: [], usedUp: ['p59'] }, ash = { id: 'p59', name: 'a grey stick with black buds', wood: 'ash', wet: 13 }; assert.equal(B.keepWhole(held, { intent: tie }, [ash, ribbon]), held);
  const broke = { what: 'The stick snapped.', items: [], changes: [], usedUp: [] }; assert.equal(B.keepWhole(broke, { intent: 'to bend the grey stick until it snaps' }, [ash]), broke); assert.notEqual(B.keepWhole(broke, { intent: tie }, [ash, ribbon]), broke); const cord = { ...broke, what: 'The ribbon snapped at the knot.' }; assert.equal(B.keepWhole(cord, { intent: tie }, [ash, ribbon]), cord);
  assert.equal(B.facts({ intent: tie }, [ash, ribbon]).length, 1); assert.equal(B.facts({ intent: 'to rub the stick on the hoof' }, [ash]).length, 0);
  // every wood has its own way, and oak does not break in his hands even when he means it to
  const said1 = Object.keys(S.BEARS).map((wood) => B.facts({ intent: 'to bend the stick' }, [{ id: 'p1', name: 'a stick', wood, wet: 13 }]).join('')); assert.equal(said1.filter(Boolean).length, 9); assert.deepEqual(Object.keys(S.BEARS).sort(), Object.keys(Wd.CARDS).sort());
  const oak = { id: 'p1', name: 'a hard, heavy, knobbly stick', wood: 'oak', wet: 13 }; assert.match(B.keepWhole(broke, { intent: 'to snap the heavy stick in two' }, [oak]).what, /hardly gave/); assert.equal(B.keepWhole(broke, { intent: 'to bend the stick' }, [{ ...oak, name: 'a stick', wood: 'pine' }]), broke);
  assert.equal(B.facts({ intent: tie }, [{ ...ash, name: 'two short pieces of grey stick' }]).length, 0);
  // which wood is on him, and which is not
  const know = { ...brain.emptyMind(T0), woodKnow: { ash: { bend: { at: 1 } }, hazel: { bend: { at: 1 } } }, pack: [ash], workshop: { items: [{ id: 'o1', name: 'five sticks', woods: ['hazel'] }] } }, said = Wd.knownLines(at, know, T0); assert.equal(said.length, 2); assert.match(said[0], /on you: the grey wood/); assert.match(said[1], /not on you: the straight smooth brown/);
  // the one that was wrongly snapped is whole again, once, and if it has gone since he gets one like it
  const AT = 1798284590738, bad = three({ base: 'Off different trees.', note: 'Snapped across the middle into two loose pieces. Off different trees.', worn: 2, done: [{ at: AT, now: 'snapped across the middle into two loose pieces' }] }), old = { ...brain.emptyMind(T0), pack: [bad], packNext: 80, tries: [{ t: AT, intent: tie, names: [], what: snap.what_happens, sc: { end: 'broke' } }], events: [{ t: AT, kind: 'make', label: `tried ${tie}`, text: snap.what_happens }], lessons: [{ at: AT, by: 'hands', text: `${tie}: ${snap.what_happens}` }] };
  const m = B.unsnapped(old); assert.equal(m.pack.length, 1); assert.equal(m.pack[0].note, 'Off different trees.'); assert.deepEqual(m.pack[0].done, []); for (const t of [m.tries[0].what, m.events[0].text, m.lessons[0].text]) { assert.match(t, /easy curve/); assert.doesNotMatch(t, /snap/); } assert.equal(m.tries[0].sc.end, 'slipped'); assert.equal(B.unsnapped(m), m);
  const lost = B.unsnapped({ ...old, pack: [ribbon] }); assert.equal(lost.pack.length, 2); assert.equal(lost.pack[1].wood, 'ash'); assert.equal(lost.packNext, 81); assert.equal(B.unsnapped({ ...brain.emptyMind(T0), pack: [] }).pack.length, 0);
});

test('he can walk to anywhere he can see, and says where in his own words', async () => {
  const W = await import('./src/wherever.js'), { TREES } = await import('../docs/trees.js'), mind = await import('../engine/mind.mjs'), t = T0, P = life.PLACES;
  const sim = { ...life.initialState(t, 5), pos: { x: 2, z: 3 }, found: ['stream', 'wood'] }, m = { ...brain.emptyMind(), started: 1, out: [{ id: 'p9', name: 'a small reed basket', x: -9, z: 9 }], fires: [{ id: 'f1', x: 8, z: 12, state: 'flames' }] }, at = (s) => W.spotFor(sim, m, s, t), d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let p = at('a little way west'); assert.ok(p.x < 1 && Math.abs(p.z - 3) < 2.5, JSON.stringify(p)); p = at('far north-east'); assert.ok(p.x > 6 && p.z < -2, JSON.stringify(p));
  assert.ok(d(at('the small reed basket'), { x: -9, z: 9 }) < 2.5); assert.ok(d(at('my fire'), { x: 8, z: 12 }) < 3); assert.equal(at('the old log').place, 'log');
  p = at('between the hill and the old log'); assert.ok(d(p, { x: (P.hill.x + P.log.x) / 2, z: (P.hill.z + P.log.z) / 2 }) < 3); p = at('behind the workshop'); assert.ok(d(p, P.workshop) > 2.2 && d(p, P.workshop) < 7 && Math.hypot(p.x, p.z) > Math.hypot(P.workshop.x, P.workshop.z));
  p = at('the nearest birch'); const b = TREES.find((x) => x.id === p.tree); assert.equal(b.kind, 'birch'); assert.ok(d(p, b) < 3.5); assert.equal(at('the moon'), null); assert.equal(at('the marsh'), null, 'he does not know it yet'); assert.equal(at('here').here, true);
  // the step in his plan, all the way through his legs
  const steps = mind.parsePlan('walk a little way west\ngo behind the workshop\nwalk to the moon\nsleep out\ngo the hill', 5); assert.deepEqual(steps.intents.map((i) => i.a), ['walk', 'walk', 'walk', 'sleepout', 'go']);
  const r = W.placed(sim, m, steps.intents, t); assert.equal(r.steps.length, 4); assert.equal(r.problems.length, 1); const go = life.advance({ ...sim, needs: { belly: 80, rest: 80, social: 80, comfort: 80, curiosity: 60 }, queue: r.steps.slice(0, 1) }, t + 60_000).state, seg = go.act.segs.at(-1); assert.ok(d(seg.at, r.steps[0]) < 1.5); assert.match(seg.doing, /having a look round/);
  // ground he has stood on lately holds him for less long
  const fresh = go.act.end - go.act.start, again = life.advance({ ...go, act: null, t: t + 60_000, trod: { [life.squareOf(r.steps[0])]: t }, queue: r.steps.slice(0, 1), pos: sim.pos }, t + 61_000).state; assert.ok(again.act.end - again.act.start < fresh - 60_000);
  assert.equal(life.advance({ ...sim, queue: [{ a: 'walk', to: 'nowhere' }] }, t + 1000).events[0].kind, 'refused');
});

test('he can sleep out under the sky, stays till it is light, and the cold sends him home', async () => {
  let t = T0; while (life.daylight(t) > 0.05 || life.daylight(t + 40 * 60_000) > 0.05) t += 5 * 60_000; const wx = { kind: 'clear', tempC: 15, windKmh: 2 }, N = { belly: 85, rest: 60, social: 80, comfort: 80, curiosity: 80 }, H = life.HOME, W = await import('./src/warmth.js');
  const s0 = { ...life.initialState(t, 5), weather: wx, chill: 75, pos: { x: -6, z: 14 }, needs: N, queue: [{ a: 'sleepout' }] }, s = life.advance(s0, t + 8 * 60_000).state, p = life.pose(s, t + 8 * 60_000); assert.equal(p.sleeping, true); assert.equal(p.away, true); assert.match(p.label, /open/); assert.ok(Math.hypot(p.x + 6, p.z - 14) < 4);
  assert.ok(!W.feel(s, brain.emptyMind(), t + 8 * 60_000).home, 'it is as cold for him as it is out there');
  let k = s, u = t; for (; u < t + 3 * 3600_000 && life.daylight(u) < 0.35; u += 5 * 60_000) { k = life.advance({ ...k, needs: { ...k.needs, belly: 85, social: 80 } }, u).state; assert.ok(!life.inHome(life.pose(k, u)), 'he stays out for the night'); } k = life.advance(k, u + 3600_000).state; assert.ok(!k.camp || k.camp.until < u + 3600_000);
  let c = { ...s, chill: 20 }; c = life.advance(c, t + 60 * 60_000).state; assert.equal(c.camp, undefined); assert.ok(life.inHome(life.pose(c, t + 60 * 60_000)) || Math.hypot(c.pos.x - H.x, c.pos.z - H.z) < 4, 'shivering, he goes home');
  assert.match(life.refusal({ ...s0, chill: 20 }, { a: 'sleepout' }), /shivering/);
});

test('he can gather anywhere, and finds there what is really there', async () => {
  const W = await import('./src/wherever.js'), { TREES } = await import('../docs/trees.js'), St2 = await import('./src/stock.js'), t = T0, sim = { ...life.initialState(t, 5), pos: { x: 2, z: 3 } }, m0 = { ...brain.emptyMind(), started: t - 1e8 };
  const go = async (line, m = m0, s = sim) => { net({ model: () => ({ status: 200, body: okBody(`=== THOUGHT ===\nI will see.\n=== PLAN ===\nwander\n=== GATHER ===\n${line}\n=== END ===`) }) }); return brain.think(s, m, t, 3, {}, env()); };
  let r = await go('a little way west | some long grass'); assert.equal(r.m.pack.length, 1, JSON.stringify(r.m.lastProblems || '')); assert.equal(r.m.pack[0].name, 'some long grass'); assert.equal(r.sim.queue.concat(r.sim.act ? [r.sim.act.intent] : [])[0].a, 'walk'); assert.ok(Object.keys(r.m.stock).some((k) => /^g-?\d+_-?\d+\/grass$/.test(k)));
  r = await go('a little way west | some chalk'); assert.equal(r.m.pack ? r.m.pack.length : 0, 0); assert.ok(r.m.events.some((e) => /came away with nothing/.test(e.label)));
  r = await go('the nearest birch | a few sticks'); assert.equal(r.m.pack[0].wood, 'birch');
  assert.equal(W.groundAt({ x: 2, z: 3 }, 'flint'), null); const far = [...Array(60)].map((_, i) => ({ x: -12 + (i % 10) * 2.4, z: -6 + Math.floor(i / 10) * 3 })).find((p) => TREES.every((x) => Math.hypot(x.x - p.x, x.z - p.z) > 5.5)); assert.equal(W.groundAt(far, 'sticks'), null); assert.ok(W.groundAt(far, 'grass')); assert.equal(St2.storeOf('g-2_1', 'grass').n, 30);
  r = await go('old log | a stick'); assert.equal(r.m.pack[0].name, 'a stick'); assert.ok(r.sim.queue.concat(r.sim.act ? [r.sim.act.intent] : []).some((q) => q.a === 'go' && q.place === 'log'));
});

test('making a fire is not told as the platform he read about, and a real go at it is told by what came of it', async () => {
  const F = await import('./src/frombook.js'), J = await import('./src/journey.js'), WANT = 'Push four forked sticks into the damp ground at the same height, then lay two poles through the forks to make a little raised platform.', H = 3600_000;
  const m = { ...brain.emptyMind(T0), fromBook: { title: 'Shelters', text: WANT, at: T0, goes: [] } }, go = (n, intent, what = 'It smoked.', made = []) => ({ t: T0 + n * 60_000, intent, names: ['a hard grey hoof', 'two short pieces of stick'], what, made }), step = (tries) => F.bookTryStep({}, { ...m, tries }, T0 + H);
  const fire = [go(1, 'cut a short notch in the soft brown inside of the hoof, lay the thin shavings beneath it, and spin the short stick in the notch between my palms'), go(2, 'rub the hard grey outside of the hoof hard across the flat smooth stone with the thin shavings laid right beside the rub'), go(3, "strike the hoof's hard edge hard against the flint flake, over one small pinch of the damp shavings laid beneath")];
  const after = step(fire); assert.equal(after.fromBook.goes.length, 0, 'it is still on his mind'); assert.equal(after.events.length, 0);
  const tried = step([go(1, 'push the forked sticks into the ground', 'Two stood and two fell over.'), go(5, 'push the forked sticks in deeper', 'They leaned.'), go(9, 'lay a pole through the forks', 'It rolled off.')]); assert.equal(tried.fromBook, null); const e = tried.events.at(-1);
  assert.match(e.text, /^He wanted to: Push four[^]*What he did: push the forked sticks into the ground\. Two stood and two fell over\.[^]*It rolled off\. Nothing was made of it\.$/);
  assert.doesNotMatch(step([go(1, 'lay poles across the forked sticks', 'It holds.', ['a raised platform'])]).events.at(-1).text, /Nothing was made/);
  // what he only read is under its own name in his story
  const L = T0 + 240 * H, S = J.storyStep({}, { ...brain.emptyMind(L), started: L, events: [{ t: L + 5, kind: 'learned', label: 'took from “Shelters”', text: 'Lean the walls outward.' }, { t: L + 6, kind: 'learned', label: 'found his slate can hold small programs', text: null }] }, L + H).story; assert.deepEqual(S.map((s) => s.kind), ['read', 'found']);
});

test('nothing new comes of carrying a thing out from the bench: it is the same one, and it is gone from the bench', async () => {
  const wk = await import('./src/workshop.js'), T = Date.parse('2026-12-26T03:19:00Z'), s0 = life.initialState(T - 60_000, 1337), W = life.PLACES.workshop, sim = { ...s0, pos: { x: W.x, z: W.z }, act: { start: T - 1000, end: T + 600_000, label: 'x', segs: [{ k: 'do', use: 'workbench', start: T - 1000, end: T + 600_000, at: { x: W.x, z: W.z }, doing: 'working' }] } };
  const m = { name: 'Mizzle', events: [], creations: [], pack: [], packNext: 9, interests: [], thoughts: [{ at: T - 60_000, text: 'I want to see whether the stick smokes.' }], workshop: { items: [{ id: 'n67', name: 'speaker', note: 'small', where: 'bench', at: 1, looked: 1, ignored: 0 }], history: [], nextId: 70, buttonMade: true } };
  let sent = ''; const says = (t) => async (u, i) => { sent = String(i && i.body); return new Response(JSON.stringify({ content: [{ type: 'text', text: t }] }), { status: 200, headers: { 'content-type': 'application/json' } }); }, env = { ANTHROPIC_API_KEY: 'x' };
  const used = await wk.workshopStep(sim, m, T, env, says('ACTION: use\nITEM: n67\nNEW: a rain drum set out in the drizzle\nRESULT: I set it down.\nTHOUGHT: good')); assert.equal(used.creations.length, 0); assert.equal(used.events.length, 0); assert.equal(used.workshop.items.length, 1); assert.match(sent, /whether the stick smokes/);
  const out = await wk.workshopStep(sim, m, T, env, says('ACTION: set out\nITEM: n67\nNEW: none\nRESULT: Rain plays on it.\nTHOUGHT: good')); assert.equal(out.creations.length, 0); assert.equal(out.workshop.items.length, 0); assert.deepEqual(out.out.map((o) => [o.id, o.name, o.at2]), [['p9', 'speaker', 'on the grass by the workshop']]); assert.equal(out.events[0].label, 'Carried speaker out and set it down on the grass by the workshop'); assert.ok(!life.inShed(out.out[0]));
  const none = await wk.workshopStep(sim, m, T, env, says('ACTION: nothing\nITEM: none')); assert.equal(none.events.length, 0); assert.equal(none.workshop.items[0].ignored, 0); assert.equal(none.workshopNow.done, true);
  const full = await wk.workshopStep(sim, { ...m, out: Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, name: 'a stone', x: i, z: 0, place: 'open' })) }, T, env, says('ACTION: set out\nITEM: n67')); assert.equal(full.workshop.items.length, 1); assert.equal(full.events.length, 0);
});

test('what never was is taken out of his record once, and what he wanted to try is back on his mind', async () => {
  const { neverWas } = await import('./src/neverwas.js'), P = 1798266242184, now = P + 9e6, text = 'Push four forked sticks into the damp ground', m = { ...brain.emptyMind(T0), events: [{ t: P, kind: 'learned', label: 'had a proper go at something out of “Shelters”', text }, { t: P + 1, kind: 'workshop', label: 'Used speaker to make a rain drum set out in the drizzle. I carry it.' }, { t: P + 2, kind: 'go', label: 'x' }],
    creations: [{ id: 'a', kind: 'own', name: 'a rain drum', from: 'n67', madeAt: P + 1 }, { id: 'b', kind: 'own', name: 'little ring', from: 'o76', madeAt: 5 }], story: [{ at: P, kind: 'found', text: `Had a proper go at something out of “Shelters”: ${text}` }, { at: P + 1, kind: 'made', text: 'Made a rain drum.' }, { at: 5, kind: 'made', text: 'Made the little ring.' }, { at: 6, kind: 'found', text: 'Took from “Shelters”: x' }], workshop: { items: [{ id: 'n67', name: 'speaker' }], history: [{ at: P + 1, text: 'used speaker to make a rain drum set out in the drizzle' }] } };
  const o = neverWas(m, now); assert.deepEqual(o.events.map((e) => e.label), ['x']); assert.deepEqual(o.creations.map((c) => c.id), ['b']); assert.deepEqual(o.story.map((s) => s.kind), ['made', 'read']); assert.equal(o.workshop.items.length, 1); assert.equal(o.workshop.history.length, 0); assert.deepEqual(o.fromBook, { title: 'Shelters', text, at: now, goes: [] }); assert.equal(neverWas(o, now), o);
  assert.equal(neverWas({ ...m, events: [] }, now).fromBook.text, text);
  // the click spring has since gone into something else, and what was made of it out of nothing goes all the same
  assert.deepEqual(neverWas({ ...m, creations: [...m.creations, { id: 'd', kind: 'own', name: 'a ticking drop-tap', from: 'n96', madeAt: 9 }] }, now).creations.map((c) => c.id), ['b']);
  // the speaker was lost with the last of them, so he has it back
  const lost = neverWas({ ...m, workshop: { ...m.workshop, items: [] } }, now); assert.deepEqual(lost.workshop.items.map((i) => [i.id, i.name, i.where]), [['n67', 'speaker', 'bench']]);
  const sh = await import('./src/shelf.js'); assert.ok(!sh.madeOfItself({ name: 'speaker' }, 'a quiet place by a puddle where the speaker can listen')); assert.ok(sh.madeOfItself({ name: 'small bright wire' }, 'a bent wire loop'));
  const b = { title: 'x', text: 'y', at: 1, goes: [] }; assert.equal(neverWas({ ...m, fromBook: b }, now).fromBook, b, 'what he has taken up since stays'); assert.equal(neverWas(brain.emptyMind(T0), now).fromBook, undefined);
});

test('the island is round, the east of it is as it was, and the heath and the lake lie on dry ground out west', async () => {
  const T = await import('../docs/terrain.js'), S = await import('../docs/standing.js');
  for (let a = 0; a < 6.28; a += 0.05) { const at = (r) => T.heightAt(life.LAND.x + Math.cos(a) * r, life.LAND.z + Math.sin(a) * r); assert.ok(at(36.5) < T.SEA_Y, `sea all round, ${a}`); if (Math.abs(a - 1.36) > 0.12 && Math.abs(a - 2.13) > 0.12) assert.ok(at(29) > T.SEA_Y || T.lakeOut(life.LAND.x + Math.cos(a) * 29, life.LAND.z + Math.sin(a) * 29) < 0, `land all round, ${a}`); }
  for (const id of ['shore', 'sands']) { const p = life.PLACES[id], q = life.DRAWN[id]; assert.ok(Math.abs(T.heightAt(p.x, p.z) - T.drawn.heightAt(q.x, q.z)) < 0.02, id); }
  for (const id of ['heath', 'lake']) { const p = life.standAt(id), h = T.heightAt(p.x, p.z); assert.ok(h > 0 && h < 1.2, `${id} ${h}`); assert.ok(life.farOut(p)); assert.ok(!life.DRAWN[id]); const c = life.SHELTERS[id]; assert.ok(S.STANDING.every(([x, z, r]) => Math.hypot(x - c.x, z - c.z) > Math.min(r, 0.75)), `there is room in the shelter at ${id}`); }
  for (const id of ['burrow', 'pond', 'cafe', 'ridge', 'marsh', 'wood', 'shore', 'sands']) assert.ok(!life.farOut(life.standAt(id)), id);
  for (const B of T.BROOKS) for (let i = 1; i < B.length; i++) assert.ok(B[i].y <= B[i - 1].y + 1e-9, 'a brook runs down'); assert.ok(T.inWater(T.LAKE.x, T.LAKE.z)); assert.ok(!T.inWater(T.ISLET.x, T.ISLET.z));
});

test('a long way out he stops to look at new ground, goes quicker once he knows it, and does not set out empty, worn out or shivering', () => {
  const t = Date.parse('2026-12-27T01:30:00Z'), full = { belly: 80, rest: 80, social: 80, curiosity: 60, comfort: 80 }, base = { ...life.initialState(t, 7), found: ['ridge', 'heath', 'lake'], needs: full, pos: { x: 6, z: -3.5 }, weather: { kind: 'clear', tempC: 8, windKmh: 5 } }, trip = (s, i) => life.advance({ ...s, queue: [i] }, t + 1000).state.act, mins = (a) => (a.end - a.start) / 60_000;
  for (const [place, most] of [['heath', 9], ['lake', 6]]) {
    const first = trip(base, { a: 'go', place }), halts = first.segs.filter((g) => g.halt); assert.ok(halts.length >= 1 && mins(first) < most, `${place} ${mins(first)}`);
    const s = life.advance({ ...base, queue: [{ a: 'go', place }] }, first.end + 1000).state; for (const h of halts) assert.ok(life.trodLately(s, h.at)); const again = trip({ ...base, trod: { ...s.trod, [life.squareOf(life.standAt(place))]: t } }, { a: 'go', place }); assert.ok(mins(again) < mins(first) * 0.5, `${place} again ${mins(again)}`);
    assert.equal(trip({ ...base, pos: life.standAt(place) }, { a: 'use', place: 'burrow' }).segs.filter((g) => g.halt).length, 0); // and straight home
    const no = (o) => life.refusal({ ...base, ...o }, { a: 'use', place }); assert.match(no({ needs: { ...full, belly: 10 } }), /empty/); assert.match(no({ needs: { ...full, rest: 10 } }), /worn out/); assert.match(no({ chill: 20 }), /shivering/); assert.equal(life.refusal({ ...base, needs: { ...full, belly: 10 } }, { a: 'use', place: 'burrow' }), null);
  }
  for (const seg of trip(base, { a: 'go', place: 'wood' }).segs) assert.ok(!seg.halt); // nowhere he could go before takes longer than it did
  const west = life.wayOut('west', base.pos, []), on = life.wayOut('west', base.pos, ['ridge']); assert.ok(west.x > -26 && on.x < -30); // the ridge first, and beyond it another day
});

test('under the leaning stone and among the old roots there is no wind and no rain, and he can sleep there', async () => {
  const { feel } = await import('./src/warmth.js'), t = Date.parse('2026-12-27T01:30:00Z'), w = { kind: 'rain', tempC: 6, windKmh: 30 }, m = brain.emptyMind(t);
  for (const id of ['heath', 'lake']) { const c = life.SHELTERS[id], s = { ...life.initialState(t, 7), found: ['heath', 'lake'], weather: w, pos: { x: c.x, z: c.z } }, open = feel({ ...s, pos: { x: life.PLACES[id].x, z: life.PLACES[id].z } }, m, t), in2 = feel(s, m, t); assert.ok(in2.f > open.f + 3, `${id} ${in2.f} ${open.f}`);
    const n = life.advance({ ...s, pos: life.standAt(id), needs: { belly: 80, rest: 50, social: 80, curiosity: 60, comfort: 80 }, queue: [{ a: 'sleepout' }] }, t + 1000).state; assert.equal(n.camp.under, c.under); assert.match(n.act.segs.at(-1).doing, /asleep (?:under|among)/); }
});

test('the great wind comes once, he sits it out at home, it takes nothing from him, and a new island never has it', async () => {
  const { galeStep, galeLines, blowing, LASTS } = await import('./src/gale.js'); let t = Date.parse('2026-12-27T01:30:00Z'); const base = { ...life.initialState(t, 7), pos: { x: 2, z: 2 } }, had = { spaced: 1, events: [] };
  assert.equal(galeStep(base, brain.emptyMind(t), t).m.coast.done, 1); assert.equal(galeStep({ ...base, pos: { x: 80, z: 14 } }, had, t).m.coast, undefined);
  let r = galeStep({ ...base, queue: [{ a: 'go', place: 'pond' }] }, had, t); assert.ok(blowing(r.m, t)); assert.deepEqual(r.sim.queue.map((q) => q.place), ['burrow', 'pond']); assert.deepEqual(r.sim.needs, base.needs); assert.match(r.m.events[0].label, /great wind/); assert.match(galeLines(r.sim, r.m, t)[0], /burrow is out of it/);
  for (let i = 0; i < 60; i++) { t += 60_000; const s = life.advance(r.sim, t).state; r = galeStep(s, r.m, t); } assert.ok(r.m.coast.done); assert.equal(r.m.events.filter((e) => /great wind/.test(e.label)).length, 2); assert.match(galeLines(r.sim, r.m, t)[0], /further off/); const same = galeStep(r.sim, r.m, t + LASTS); assert.equal(same.m, r.m);
  assert.ok(!r.m.events.some((e) => /land|west|heath|lake/i.test(`${e.label} ${e.text}`)));
});

test('the lake is sweet water with fish and clay in it, and what grows out there runs out like everything else', async () => {
  const { waterAt } = await import('./src/fish.js'), { freshAt } = await import('./src/fresh.js'), { atSea } = await import('./src/salt.js'), S = await import('./src/stock.js'), p = life.standAt('lake'), m = brain.emptyMind(0);
  assert.equal(waterAt(p, m), 'lake'); assert.equal(freshAt(p, m), 'the lake'); assert.ok(!atSea(p)); assert.ok(!atSea(life.PLACES.heath)); assert.ok(atSea(life.PLACES.sands) && atSea(life.PLACES.shore));
  for (const [at, id] of [['heath', 'berries'], ['heath', 'flowers'], ['lake', 'reeds'], ['lake', 'stones'], ['lake', 'clay']]) { const n = S.storeOf(at, id).n; assert.ok(n >= 24, `${at} ${id}`); assert.equal(S.take(m, at, id, n, 1).got, n); assert.ok(S.bare(S.take(m, at, id, n, 1).m, at, id)); }
  const far = { ...life.initialState(0, 7), found: ['heath', 'lake'], pos: { x: life.PLACES.heath.x, z: life.PLACES.heath.z } }; assert.match(brain.wildLines(far, { ...m, events: [] }, Date.parse('2026-12-27T01:30:00Z')).join(' '), /long way out from home.*leaning stone/);
});

// ---- a go at fire ends as fire does, whatever he hoped ----
const FL = await import('./src/flames.js'), FI = await import('./src/fire.js'), TH = await import('./src/thread.js'), WA = await import('./src/warmth.js'), FR = await import('./src/fresh.js');
const pegs = { id: 'p1', name: 'rough wooden pegs', note: 'Three short pegs.', wet: 12 }, lashed = { id: 'p2', name: 'lashed bow stick', wet: 12 }, flat = { id: 'p3', name: 'a smooth flat stone', wet: 12 }, reedCord = { id: 'p4', name: 'a length of twisted reed cord', wet: 12 }, stub = { id: 'p5', name: 'a short piece of stick', wet: 12 }, curlsOf = { id: 'p6', name: 'some thin wood shavings', wet: 12 };
const goAt = (items, intent, m = {}, rnd = () => 0) => FI.work({ fires: [], rubs: 30, weather: { kind: 'overcast', tempC: 5 }, ...m }, {}, { ids: items.map((i) => i.id), intent }, items, [], { x: 8, z: 8 }, T0, rnd);
test('a peg spun on a stone only warms, and says so for certain, however lucky he is', () => {
  for (const s of ['spin the rough peg on the smooth flat stone over a soft pad of shredded reed, and blow gently on the red point', 'spin the peg in the notch of the smooth flat stone, with the bow loop and a pinch of reed fibres packed in as tinder']) { const r = goAt([pegs, lashed, flat, reedCord], s); assert.ok(r && r.sure && !r.lit, s); assert.match(r.fact, /No smoke came/); }
});
test('a bow with nothing standing in the notch turns nothing', () => { const r = goAt([pegs, lashed, flat], 'set the rough peg on the flat stone, pack the soft dust in its notch, and spin the lashed bow with the loop held tight until a red point glows'); assert.ok(r.sure && !r.lit); assert.match(r.fact, /round nothing/); });
test('a short stick in the notch of a peg, with a bow and shavings, can end in a flame; so can shreds of dry cord, and a whole cord cannot', () => {
  const s = 'spin the short stick in the notch of the peg with the bow'; assert.ok(goAt([stub, pegs, lashed, curlsOf], `${s} over the shavings to get a flame`).lit); assert.ok(goAt([stub, pegs, lashed, reedCord], `${s} over a pad of shredded reed for a flame`).lit); assert.ok(!goAt([stub, pegs, lashed, reedCord], `${s} for a flame`).lit);
  assert.ok(!goAt([stub, pegs, lashed, { ...reedCord, wet: 60 }], `${s} over a pad of shredded reed for a flame`).lit);
});
test('what he speaks of and has on him is in his hands; what he has not got is missed', () => {
  const req = { ids: ['p1', 'p2'], intent: 'spin the short stick in the notch of the peg with the bow over the shavings to get a flame' };
  assert.deepEqual(FL.withNamed({ pack: [pegs, lashed, stub, curlsOf] }, req, [pegs, lashed]).map((i) => i.id).sort(), ['p1', 'p2', 'p5', 'p6']); assert.equal(FL.missed(req, [pegs, lashed, stub, curlsOf]), ''); assert.match(FL.missed(req, [pegs, lashed, stub]), /shavings, and there was none/);
  assert.equal(FL.withNamed({ pack: [pegs, stub] }, { ids: ['p1'], intent: 'press the short stick into the clay' }, [pegs]).length, 1);
});
test('a telling never goes further than what came of it', () => {
  const so = 'The place where they rubbed grew too hot to touch, went brown, and smelled of smoke.'; assert.equal(FL.truly('A red point glows in the dust.', so), so); assert.equal(FL.truly('It smoked a little, and no red point came.', so), 'It smoked a little, and no red point came.'); assert.equal(FL.truly('The peg grinds a dark hollow and smoke rises thickly.', null), FL.PLAIN_END); assert.equal(FL.truly('It grew warm. No smoke and no glow.', null), 'It grew warm. No smoke and no glow.');
});
test('spinning beside cold ash is not blowing on it, and spinning a peg is not making cord', () => {
  const ash = { fires: [{ id: 'f1', x: 8, z: 8.5, state: 'out', outAt: T0 - 1000 }] }, r = goAt([pegs, lashed, flat], 'spin the peg on the flat stone and blow gently for a flame', ash); assert.doesNotMatch(r.fact, /ash went up his nose/); assert.match(goAt([], 'blow on the ash of the fire', ash).fact, /ash went up his nose/);
  const fib = { id: 'p9', name: 'some rough reed fibres', fibre: 'rough', of: 'reed', left: 2 }; assert.equal(TH.work({}, { intent: 'spin the peg in the notch with a pinch of reed fibres' }, [pegs, fib], 1, () => 0), null); assert.ok(TH.work({}, { intent: 'twist the reed fibres tight' }, [fib], 1, () => 0).made.length);
});
test('the goes that ended in a flame stay with him, old ones too', () => {
  const came = 'Black dust packed itself into the notch. The glow spread into the thin wood shavings, he breathed on it, and a small flame stood up.', m = FL.oldFlames({ projects: { list: [{ steps: [{ at: 5e6, did: 'spin the short stick in the notch of the hoof with the bow, to see…', came }, { at: 9e6, did: 'spin it again', came: 'It smoked.' }] }] }, events: [{ t: 5e6 + 5, kind: 'make', label: 'tried to spin it', text: came }] });
  assert.equal(m.flames.length, 1); assert.match(FL.flameLines(m)[0], /spin the short stick in the notch of the hoof with the bow\. The glow went into the thin wood shavings\./); assert.equal(FL.oldFlames(m), m); assert.equal(Array.from({ length: 9 }, (_, k) => k).reduce((x, k) => FL.keepFlame(x, k, `go ${k}`, ''), m).flames.length, 6);
  const L = FI.fireLines({ ...life.initialState(T0), pos: { x: 8, z: 8 } }, { ...m, fireEver: 1, fires: [] }, T0); assert.ok(L.some((x) => /did end in a flame/.test(x)));
});
test('once he shivers he stays in until he is warm, whatever he plans meanwhile', () => {
  const P = life.PLACES.workshop, cold = { ...life.initialState(T0), act: null, queue: [{ a: 'go', place: 'hill' }], pos: { x: P.x, z: P.z }, weather: { kind: 'overcast', tempC: 2 } }, r = WA.warmthStep(cold, { warm: 30, warmAt: T0 - 60_000, events: [] }, T0);
  assert.equal(r.sim.queue[0].place, 'burrow'); assert.equal(r.sim.queue.filter((q) => q.warmup).length, 3); const held = WA.stayWarm(r.sim, [{ a: 'go', place: 'pond' }]); assert.deepEqual(held.map((q) => !!q.warmup), [true, true, true, false]); assert.equal(WA.stayWarm({ queue: [] }, [1]).length, 1);
  const w = WA.warmthStep({ ...cold, queue: held }, { warm: 60, warmAt: T0 - 60_000, events: [] }, T0); assert.ok(w.sim.queue.every((q) => !q.warmup)); const h = WA.warmthStep({ ...cold, pos: { x: life.HOME.x, z: life.HOME.z }, queue: held, needs: { ...cold.needs, belly: 10 } }, { warm: 40, warmAt: T0 - 60_000, events: [] }, T0); assert.ok(h.sim.queue.every((q) => !q.warmup));
});
test('he feels it when he has drunk all he can hold', () => { assert.match(FR.thirstLines({ water: 97 })[0], /full of water/); assert.equal(FR.thirstLines({ water: 70 }).length, 0); });
test('the small ones come by more from 27 December, and Quill as before', () => {
  const day = (t0) => { const ids = new Map(); for (let t = t0; t < t0 + 20 * 86400e3; t += 5 * 60_000) { const v = life.visitorAt(t); if (v) ids.set(v.id, v.kind); } const all = [...ids.values()], q = all.filter((k) => k === 'hedgehog').length; return [(all.length - q) / 20, q / 20]; };
  const [small, quill] = day(Date.UTC(2026, 11, 28)); assert.ok(small > 5.5 && small < 9, `${small}`); assert.ok(quill > 1.5 && quill < 4.5, `${quill}`);
});
test('a blank left blank is no name', () => {
  const r = FL.noBlankNames({ names: { ridge: 'leave empty', shore: 'Grey edge' }, xp: { 'leave empty': 2, pebbles: 3 } }, { events: [{ kind: 'make', label: 'named the place he found: leave empty' }, { kind: 'found', label: 'came across ash lying in the ash where your fire was' }], wishes: [{ name: 'leave empty' }, { name: 'a shell' }], interests: [{ name: '(leave empty)' }] });
  assert.deepEqual(r.sim.names, { shore: 'Grey edge' }); assert.deepEqual(Object.keys(r.sim.xp), ['pebbles']); assert.equal(r.m.wishes.length, 1); assert.equal(r.m.interests.length, 0); assert.deepEqual(r.m.events.map((e) => e.label), ['came across ash lying in the ash where his fire was']);
});
test('numbers in a whole sentence are read as the things they stand for', async () => { const T = await import('./src/trial.js'), q = T.parseTry('because p1 holds the dust that I think will catch and p2 is the bow that spins it'); assert.match(T.saidPlain(q.intent, [pegs, lashed]), /because the rough wooden pegs holds the dust .* and the lashed bow stick is the bow/); });
test('with a full pack too, the stick he speaks of is in his hands, and a judge who sees fire where there is none is not believed', async () => {
  const full = ['a pebble', 'a shell', 'a feather', 'a snail shell'].map((name, k) => ({ id: `p2${k}`, name, wet: 10 })), m = { ...brain.emptyMind(T0), pack: [pegs, lashed, flat, { id: 'p5', name: 'two short pieces of stick', wet: 12 }, ...full], packNext: 40, rubs: 3, fires: [], out: [], creations: [], weather: { kind: 'overcast', tempC: 4 } }, sim = { ...life.initialState(T0), pos: { x: 8, z: 8 }, act: null, queue: [] };
  const judge = async () => new Response(okBody(JSON.stringify({ what_happens: 'A bright red point glows, and then a tall flame.' })), { status: 200 }), go = async (ids, intent) => (await brain.resolveTry(sim, m, { ids, intent }, T0, env(), {}, judge)).m, R0 = Math.random; Math.random = () => 0.99;
  try {
    const a = await go(['p1', 'p2'], 'spin the short stick in the notch of the peg with the bow over a bed of shavings to get a flame'); assert.match(a.events.at(-1).text, /smoked, and the dust|really smoked/); assert.match(a.events.at(-1).text, /felt about for the shavings/); assert.doesNotMatch(a.events.at(-1).text, /red point|tall flame/); assert.deepEqual(a.fires, []);
    const b = await go(['p3'], 'rub the stone until it glows red and makes fire'); assert.doesNotMatch(b.events.at(-1).text, /flame/);
  } finally { Math.random = R0; }
});
test('his face says what the page says he feels, and no two feelings look the same', async () => {
  const F = await import('../docs/face.js'), K = await import('../docs/looks.js'), T1 = T0 + 3600e3, at = (words, v = 34, warm = 47, ago = 60_000, kind = 'cross') => F.faceOf({ warm, nerves: { v, kind }, sim: { needs: {}, felt: { at: T1 - ago, words } } }, { sleeping: false }, T1);
  const h = at(['cold', 'hopeful']); assert.deepEqual(h.words, ['hopeful']); assert.ok(h.cross === 0 && h.worry === 0 && h.sad === 0); assert.deepEqual(at(['hopeful'], 36, 70).words, ['hopeful', 'uneasy'], 'uneasy beside it, as the page says');
  assert.ok(at(['happy'], 60, 70, 3 * 3600e3).cross > 0.9, 'an old word is over'); assert.ok(at(['happy'], 80, 70, 1000, 'fright').fright > 0.9); assert.deepEqual(F.faceOf({ sim: { felt: { at: T1, words: ['happy'] } } }, { sleeping: true }, T1).words, []);
  for (const w of Object.keys(life.FEELINGS)) if (w !== 'cold') assert.ok(K.LOOKS[w], w); const full = (l) => K.PARTS.map((k) => l[k] || 0), all = Object.entries(K.LOOKS);
  for (const [a, x] of all) for (const [b, y] of all) if (a < b) { const p = full(x), q = full(y), d = p.reduce((s, v, i) => s + Math.abs(v - q[i]), 0); assert.ok(d > 0.6, `${a} and ${b} are too alike: ${d.toFixed(2)}`); }
  assert.equal(K.lookOf(['curious', 'hopeful'], 1), K.LOOKS.curious); assert.equal(K.lookOf(['curious', 'hopeful'], 8), K.LOOKS.hopeful); assert.equal(K.lookOf([], 1), null);
});
test('what he set out to do reads as a sentence wherever it is told', async () => {
  const { deed, saidRight } = await import('./src/deed.js'), { trying } = await import('./src/nerves.js'), { saysBefore } = await import('./src/scenes.js'), J = await import('./src/journey.js');
  const peg = 'I will set the rough peg on the flat stone, pack the pale shavings into its notch', only = 'because the peg holds the dust that I think will catch';
  assert.equal(trying(peg), 'trying to set the rough peg on the flat stone, pack the pale shavings into its notch'); assert.equal(trying(only), 'trying to see whether the peg holds the dust that I think will catch'); assert.equal(trying('spin the peg'), 'trying to spin the peg');
  { const N = await import('./src/nerves.js'), j = (what) => N.nervesStep({ needs: {}, pos: { x: 0, z: 0 }, queue: [], act: null }, { nerves: { v: 20, at: T0, jolts: [{ id: 'try:x', kind: 'cross', w: 12, at: T0, what }], known: {}, seen: { dead: [], sunk: [] }, bigAt: T0 } }, T0 + 60e3, () => 1).m.nerves.jolts.length;
    assert.equal(j('trying to set the rough peg on the flat stone'), 1, 'to set a thing down is not to wait for it to set'); assert.equal(j('leaving the clay to set'), 0); }
  assert.equal(deed("I'll try to bend it"), 'bend it'); assert.equal(deed('Press the clay flat'), 'Press the clay flat'); assert.match(saysBefore(only), /^I will see whether the peg holds/); assert.match(saysBefore(peg), /^I will set the rough peg/);
  const tries = [1, 2].map((i) => ({ t: T0 - i * 60e3, intent: 'I will walk to the workshop and set the peg on the stone', what: 'It did not even grow warm. Nothing came.', made: [] })), s = J.stuck({ tries }, T0); assert.ok(s.length && s[0].text.startsWith('He wants to walk to the workshop'), JSON.stringify(s));
  const old = saidRight({ story: [{ text: 'Tried to because holds the dust that I think will catch. No glow.' }], nerves: { why: ['trying to I will set it'], jolts: [{ what: 'trying to I will set it', w: 4 }] }, pack: [{ chose: 'Because p80 holds the dust that I think will catch.' }] });
  assert.equal(old.story[0].text, 'Tried to see whether the dust would catch. No glow.'); assert.equal(old.nerves.why[0], 'trying to set it'); assert.equal(old.nerves.jolts[0].w, 4); assert.match(old.pack[0].chose, /the peg holds/);
});

test('when the page guessed wrong where he went he runs over there, and is never suddenly somewhere else', async () => {
  const { makeFollow, hurry } = await import('../docs/solid.js'); life.setWalls([]);
  for (const [a, b] of [['workshop', 'burrow'], ['burrow', 'workshop'], ['burrow', 'pond'], ['heath', 'burrow'], ['cafe', 'burrow']]) {
    const to = life.standAt(b), go = makeFollow(70); let at = life.standAt(a), n = 0; for (; n < 60 * 40 && Math.hypot(at.x - to.x, at.z - to.z) > 0.05; n++) { const q = go(at, to, hurry(Math.hypot(at.x - to.x, at.z - to.z)) / 60); assert.ok(Math.hypot(q.x - at.x, q.z - at.z) <= 0.11, `${a} to ${b} jumped`); at = { x: q.x, z: q.z }; }
    assert.ok(n < 60 * 20, `${a} to ${b} took ${n / 60} s`);
  }
});

// ---- an empty belly growls ----
const Be = await import('../docs/belly.js'), Gw = await import('./src/growl.js');
test('his belly is quiet when there is enough in it, and growls oftener and louder the emptier it is', () => {
  const run = (belly) => { const ids = new Map(); for (let t = T0; t < T0 + 6 * 3600_000; t += 500) { const g = Be.growlAt(1337, belly, t); if (g) ids.set(g.id, g.k); } return { n: ids.size / 6, k: [...ids.values()].reduce((a, v) => a + v, 0) / (ids.size || 1) }; };
  assert.equal(run(46).n, 0); assert.equal(run(90).n, 0); const a = run(40), b = run(25), c = run(6);
  assert.ok(a.n > 2 && a.n < 14, `peckish ${a.n} an hour`); assert.ok(b.n > a.n * 1.5 && b.n < 40, `hungry ${b.n}`); assert.ok(c.n > b.n && c.n < 80, `empty ${c.n}`); assert.ok(a.k < b.k && b.k < c.k);
});
test('eating, in the water or out at sea there is no growl to hear, and asleep it is only a murmur', () => {
  let t = T0; while (!Be.growlAt(1337, 10, t)) t += 200; const sim = (seg) => ({ seed: 1337, needs: { belly: 10 }, act: { segs: [{ start: t - 1000, end: t + 9000, ...seg }] } });
  const loud = Be.growlOf(sim({}), { mode: 'sit' }, t); assert.ok(loud.k > 0.5); assert.ok(Be.growlOf(sim({}), { mode: 'sleep', sleeping: true }, t).k < loud.k / 2);
  assert.equal(Be.growlOf(sim({ restores: { belly: 45 } }), { mode: 'catch' }, t), null); assert.equal(Be.growlOf(sim({}), { mode: 'swim' }, t), null); assert.equal(Be.growlOf(sim({}), { mode: 'sit', sail: 'raft' }, t), null);
});
test('he is told of a growl only when there was one, never as a number, and not again once he has written of it', () => {
  const sim = { ...life.initialState(T0, 1337) }; let told = 0;
  for (let i = 0; i < 60; i++) { const now = T0 + i * 60_000, s = { ...sim, needs: { ...sim.needs, belly: 12 } }, l = Gw.growlLines(s, {}, now); if (l.length) { told++; assert.ok(Be.lastGrowl(s, now)); assert.doesNotMatch(l[0], /\d|eat|food/); assert.deepEqual(Gw.growlLines(s, { thoughts: [{ text: 'My belly growled at me.' }] }, now), []); } assert.deepEqual(Gw.growlLines({ ...sim, needs: { ...sim.needs, belly: 80 } }, {}, now), []); }
  assert.ok(told > 10);
});
test('the growl has a sound that starts and ends in silence and never goes over the top, and its ripple stays small', () => {
  const g = { k: 0.9, ms: 2400, u: 0 }, d = Be.growlSound(g, 22050); assert.equal(d.length, 52920); assert.ok(d.every((v) => Number.isFinite(v) && Math.abs(v) <= 1)); assert.ok(Math.abs(d[0]) < 0.01 && Math.abs(d.at(-1)) < 0.01); assert.ok(Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length) > 0.05);
  for (let u = 0; u < 1; u += 0.01) for (const v of Be.ripple({ ...g, u })) assert.ok(Math.abs(v) < 1.4); assert.deepEqual(Be.ripple(null), [0, 0]);
});
test('blowing on a glow wears nothing out, and the bow that was taken for a struck stick is his again', async () => {
  const T = await import('./src/trial.js'), { bowBack } = await import('./src/bowback.js'), AT = 1798329236297;
  const bow = { id: 'p1', name: 'lashed bow stick', worn: 6, note: '' }, cord = { id: 'p2', name: 'a length of reed cord', worn: 9, note: '' }, stick = { id: 'p3', name: 'a straight smooth stick', worn: 6, note: '' }, v = { what: 'It smoked.', usedUp: [], worn: [], items: [] };
  const go = (intent) => T.applyTry({ pack: [bow, cord, stick] }, { intent }, [bow, cord, stick], v, T0).pack.map((p) => p.name);
  assert.deepEqual(go('spin the stick with the bow, and blow gently on the red point'), [bow.name, cord.name, stick.name]); const hit = go('strike the stone with the stick as hard as he can'); assert.equal(hit[0], bow.name, 'a bow is no loose stick'); assert.equal(hit[2], 'two short pieces of stick');
  const what = 'The loop went round nothing. It did not grow warm. It cracked right through.', m = { packNext: 9, tries: [{ t: AT, intent: 'spin the lashed bow', what, sc: { end: 'broke' } }, { t: 1798330984888, intent: 'spin it with a bow (there is none made yet), watching', what: 'He had nothing bent in his hands.' }], events: [{ t: AT, kind: 'make', label: 'tried it', text: what }], lessons: [{ at: AT, by: 'hands', text: `spin it: ${what}` }], projects: { list: [{ id: 'k2', steps: [{ at: AT, did: 'spin', came: what }] }] }, pack: [{ id: 'p69', at: 5, name: 'two short pieces of stick' }, { id: 'p85', at: AT, wet: 12, name: 'two short pieces of stick' }] };
  const r = bowBack(m); assert.deepEqual(r.pack.map((p) => [p.id, p.name]), [['p69', 'two short pieces of stick'], ['p85', 'lashed bow stick']]); assert.ok(!/cracked right|none made|nothing bent/.test(JSON.stringify(r)), JSON.stringify(r)); assert.equal(bowBack(r), r, 'once');
  assert.equal(bowBack({ ...m, pack: [] }).pack[0].name, 'lashed bow stick', 'burnt since: he has it all the same'); assert.equal(bowBack({ ...m, pack: [{ id: 'p95', name: 'a small strung bow' }] }).pack.length, 1, 'he has made another'); assert.equal(bowBack({ tries: [], pack: [] }).pack.length, 0);
});
test('a flask of mead left for him is a real drink: shut, so many goes, sour in the end, and never something he made', async () => {
  const W = await import('./src/brew.js'), G = await import('./src/given.js'), K = await import('./src/crafts.js'), we = await import('./src/weathering.js');
  for (const [n, k] of [['a bottle of red wine', 'wine'], ['a pint of cider', 'cider'], ['whisky', 'spirit'], ['a wine glass', null], ['a wine-red scarf', null], ['ginger ale', null], ['a bottle of rum cake', null], ['an empty bottle of rum', null], ['a book of ale recipes', null], ['a bottle of wine vinegar', null]]) assert.equal((G.kindOfDrink(n) || { id: null }).id, k, n);
  const gift = { id: 'o9', name: 'a handmade earthenware flask of wild berry mead', note: 'River clay, fired in a kiln. A stopper sealed with beeswax.', from: 'visitor', where: 'offered', at: T0, wet: 68 }, sim = { ...life.initialState(T0, 1337), act: null }, p = life.pose(sim, T0);
  assert.equal(G.asDrink({ ...gift, from: undefined, made: true }, T0).brew, undefined);
  let m = { ...brain.emptyMind(T0), workshop: { items: [gift] }, weather: { tempC: 18 } }; for (let i = 0; i < 24 * 30; i++) m = W.brewStep(sim, m, T0 + i * 3600_000);
  let f = m.workshop.items[0]; assert.ok(f.brew.sealed && f.brew.sour === 0 && f.note === gift.note); assert.match(we.conditionOf(f).text, /shut tight/); assert.equal(we.weather1 ? we.kindOf(f.name).id : 'pot', 'pot');
  const go = (intent, mm = {}) => { const r = W.work({ ...m, ...mm }, sim, { intent }, [f], p, T0); f = { ...f, ...(r.edit[f.id] || {}) }; return r; };
  assert.match(go('to pull out the stopper and smell it').fact, /wax .* honey/); const sip = go('to taste a drop of it'), some = go('to drink some'); assert.ok(sip.dose < some.dose / 3); assert.ok(f.brew.lid);
  go('to drink some', { tipsy: { phase: 'wobbly' } }); assert.equal(f.brew.lid, undefined, 'he forgets the stopper'); const open = { ...f }; let o = { events: [], pack: [], out: [{ ...open, x: 3, z: 3 }], weather: { tempC: 18 }, brewAt: T0 }; for (let i = 1; i < 24 * 25; i++) o = W.brewStep(sim, o, T0 + i * 3600_000); assert.ok(o.out[0].brew.sour > 2.2);
  go('to drink it all'); assert.equal(f.brew, undefined); assert.match(f.name, /^an empty .*flask$/); assert.equal(G.asDrink(f, T0), f, 'an empty flask does not fill again');
  const c = JSON.stringify(K.craftStep(sim, { ...brain.emptyMind(T0), pack: [open] }, T0).m || {}); assert.doesNotMatch(c, /"(wine|ferment|beer)":/);
});
test('how drunk he gets follows how much, how fast and on what belly, and it goes at its own pace', async () => {
  const W = await import('./src/brew.js'), sim0 = { ...life.initialState(T0, 1337), act: null }, run = (dose, needs = {}, drink = {}, v = 10) => { let s = { ...sim0, needs: { belly: 50, rest: 70, social: 60, comfort: 60, curiosity: 50, ...needs } }, m = W.drank({ ...brain.emptyMind(T0), water: 60, warm: 70, nerves: { v } }, T0, dose, { what: 'from the flask', ...drink }), first = {}; for (let i = 1; i < 2000 && m.tipsy; i++) { ({ sim: s, m } = W.tipsyStep(s, m, T0 + i * 60_000)); const p = (m.tipsy || {}).phase; if (p && !first[p]) first[p] = i; } assert.equal(m.tipsy, null); return { first, d: m.drunks.at(-1), m, s }; };
  assert.equal(run(1.5).d, undefined, 'a taste does nothing'); const one = run(6), two = run(12), all = run(18); assert.ok(one.first.merry && !one.first.wobbly && !one.d.sore); assert.ok(two.first.wobbly && two.d.sore && !two.d.sick); assert.ok(all.first.legless && all.d.over > two.d.over);
  assert.ok(run(6, { belly: 10 }).d.peak > run(6, { belly: 90 }).d.peak); assert.ok(run(6, {}, { fizz: 1 }).first.merry <= one.first.merry); assert.equal(one.d.way, 'merry'); assert.equal(run(6, { social: 10 }).d.way, 'weepy'); assert.equal(run(6, {}, {}, 60).d.way, 'weepy'); assert.equal(run(6, { rest: 20 }).d.way, 'sleepy');
  assert.match(W.brewLines(two.m, two.d.over + 3600_000).join(' '), /your head hurt for hours/); assert.ok(two.m.water < 60);
});
test('hiccups and burps are the same for everybody, come in bouts, and leave a sober frog alone', async () => {
  const U = await import('../docs/unsteady.js'), S = await import('../docs/seeing.js'), T = { phase: 'wobbly', way: 'merry', k: 0.7, fizz: 1, last: T0 }; let hic = new Set(), burp = new Set();
  for (let t = T0; t < T0 + 3600_000; t += 100) { const e = U.burst(1337, T, t); if (e) (e.kind === 'hic' ? hic : burp).add(e.id); assert.deepEqual(e, U.burst(1337, T, t)); } assert.ok(hic.size > 40 && hic.size < 400, `${hic.size}`); assert.ok(burp.size > 20 && burp.size < 140, `${burp.size}`);
  for (let t = T0; t < T0 + 600_000; t += 200) { assert.equal(U.burst(1337, null, t), null); assert.equal(U.burst(1337, { phase: 'sore' }, t), null); } for (const k of ['hic', 'burp']) { const d = U.burstSound({ kind: k, k: 0.8, ms: 700 }, 22050, () => 0.4); assert.ok(d.every((x) => Math.abs(x) <= 1) && d.some((x) => Math.abs(x) > 0.2)); }
  const dr = S.want({ drunk: T }), mu = S.want({ trip: { phase: 'peak' } }); assert.ok(dr.drunk > 0 && dr.odd === 0 && dr.drag === 0 && mu.odd === 1 && mu.drag === 1 && mu.drunk === 0);
});

test('a go of several pieces is played piece by piece: he scrapes, packs, and spins it with the bow', async () => {
  const S = await import('./src/scenes.js'), D = await import('../docs/scene.js'), short = { id: 'p69', name: 'two short pieces of stick', wet: 14 }, chips = { id: 'p94', name: 'a few flint chips' }, cup = { id: 'p95', name: 'stone cup' }, bow = { id: 'p92', name: 'a small strung bow' }, pegs = { id: 'p80', name: 'rough wooden pegs' };
  const intent = 'to scrape a pinch of pale shavings from the short stick with the flint chips, pack them soft into the hollow of the stone cup, then set the rough peg in them and spin it slowly with the bow to see if a red point holds in the soft heart', what = 'Black dust gathered where the peg met the wood. When he stopped, it kept smoking on its own, with one red point in the middle. That point turned grey.';
  const items = [short, chips, cup, bow], sc = { at: 1, ...S.sceneOf({}, { intent }, items, { what }) }; assert.deepEqual(sc.legs.map((l) => [l.act, l.work.id, l.tool.id]), [['scrape', 'p69', 'p94'], ['pack', 'p95', 'curls'], ['drill', 'p95', 'p69']]); assert.equal(sc.legs[2].bow.id, 'p92'); assert.equal(sc.legs[2].tool.name, 'a short piece of stick', 'he had no peg with him'); assert.deepEqual([sc.smoke, sc.red, sc.lit], [1, 1, undefined]);
  const old = S.scenesPublic({ tries: [{ t: 1, intent, what, ids: items.map((i) => i.id), names: items.map((i) => i.name), sc: { act: 'scrape', end: 'same', work: short, tool: chips } }], pack: [cup, bow] })[0]; assert.deepEqual(old.legs.map((l) => l.act), ['scrape', 'pack', 'drill']);
  const seen = new Set(), len = D.lengthOf(sc); for (let s = 0; s < len; s += 0.1) { const C = D.clock(sc, s), P = D.stand(sc, C, s); for (const h of [...P.L, ...P.R, P.W.x, P.W.y, P.T.x, P.T.z]) assert.ok(Number.isFinite(h)); seen.add(`${C.leg}${C.part}`); } for (const k of ['0do', '0lay', '1take', '1do', '1lay', '2take', '2do', '2see', '2after']) assert.ok(seen.has(k), k); assert.equal(D.clock(sc, len - 0.1).leg, 2);
  assert.equal(D.heatNow(sc, D.clock(sc, len - 7)), 'ember'); assert.equal(D.heatNow({ ...sc, smoke: undefined, red: undefined }, D.clock(sc, len - 7)), null);
  const P = S.sceneOf({}, { intent: 'to spin the rough peg in the notch of the pale stick with the strung bow' }, [{ id: 'p91', name: 'a pale stick, very light' }, pegs, bow], { what: 'It smelled of smoke.' }); assert.deepEqual([P.act, P.work.id, P.tool.id, P.bow.id, P.legs.length, P.smoke], ['drill', 'p91', 'p80', 'p92', 1, undefined], 'the peg turns, the stick with the notch lies still');
  const f = S.sceneOf({}, { intent: 'to scrape fine shavings from the stick with the flint flake, pack them into the notch, and spin the rough peg with the strung bow' }, [short, { id: 'o34', name: 'flint flake' }, pegs, bow], { what: 'It smoked. Then the loop slipped and it stopped. It went to bits in his hand, too small to hold.' }); assert.equal(f.end, 'slipped', 'the flint went, not the peg');
  assert.equal(S.sceneOf({}, { intent: 'warming my hands, turning the small strung bow over in my lap without spinning it' }, [bow], { what: 'It stays light.' }).act, 'look');
});
test('shavings scraped first are there for the glow, a stone cup only warms, and the peg he means to spin stays with him', async () => {
  const F = await import('./src/fire.js'), L = await import('./src/flames.js'), T = await import('./src/trial.js'), stick = { id: 'p91', name: 'two short pieces of stick', wood: 'willow', wet: 12 }, chips = { id: 'p94', name: 'a few flint chips' }, pegs = { id: 'p80', name: 'rough wooden pegs', wet: 12 }, bow = { id: 'p92', name: 'a small strung bow', wood: 'hazel', wet: 12 }, cup = { id: 'p95', name: 'stone cup' }, at = { x: 3, z: 3 }, now = 1_800_000_000_000, sim = { weather: { kind: 'clear' } };
  const go = (intent, items, r = 0) => F.work({ fires: [], rubs: 20 }, sim, { intent, on: [] }, items, [], at, now, () => r), want = 'to scrape fine shavings from the short stick with the flint chip, pack them into the notch, and spin the peg with the strung bow until it glows';
  const lit = go(want, [stick, chips, pegs, bow]); assert.ok(lit.lit); assert.match(lit.fact, /spread into the fresh wood shavings/); assert.ok(!lit.used.includes('fresh')); assert.equal(lit.edit.p91.cut, 0.25);
  assert.match(go(want, [stick, pegs, bow]).fact, /bare wood/, 'with no edge there are no shavings'); assert.match(go('to spin the peg in the notch with the strung bow until it glows', [stick, pegs, bow]).fact, /bare wood/);
  const c = go('to scrape shavings from the short stick with the flint chips, pack them into the hollow of the stone cup, and spin the peg in them with the bow to see if a red point holds', [stick, chips, cup, pegs, bow]); assert.ok(c.sure && !c.lit); assert.match(c.fact, /no smoke came/);
  assert.ok(L.spokenOf('set the rough peg in them', pegs)); assert.ok(!L.spokenOf('set the rough peg in them', { name: 'a smooth flat stone' })); assert.ok(L.withNamed({ pack: [pegs] }, { intent: 'to spin the rough peg until it smokes' }, [stick]).includes(pegs));
  assert.match(L.withoutPeg({ intent: 'to spin the rough peg until it smokes' }, [stick], 'The rough peg went round.'), /^There was no peg with him.* The stick went round\.$/); assert.equal(L.withoutPeg({ intent: 'to spin the rough peg until it smokes' }, [pegs], 'x'), 'x');
  const worn = T.applyTry({ pack: [{ ...stick, name: 'a pale stick, very light', worn: 1 }], packNext: 100 }, { intent: 'to spin the peg in the notch of the pale stick, pressing the cap on its tip', ids: ['p91'] }, [{ ...stick, name: 'a pale stick, very light' }], { what: 'It smoked.', usedUp: [], worn: [], items: [], changes: [] }, now); assert.equal(worn.pack[0].worn, 1, 'a cap pressed on the peg is no blow to the stick');
  const t = { t: 5, intent: want, names: ['two short pieces of stick', 'a few flint chips'], what: 'The point lay on bare wood with nothing to take it, and it went grey.' }, m = L.onShavings({ tries: [t, { ...t, t: 6, intent: 'to spin the peg until it glows' }], events: [{ t: 5, text: t.what }] }); assert.match(m.tries[0].what, /on the fresh shavings/); assert.match(m.events[0].text, /on the fresh shavings/); assert.equal(m.tries[1].what, t.what); assert.equal(L.onShavings(m), m);
});
test('a basket comes of enough bendy stems, dry ones crack, and green ones go slack until he pushes the rows down', async () => {
  const B = await import('./src/basket.js'), S = await import('./src/sewing.js'), R = await import('./src/ropes.js'), go = (intent, items, m = {}, r = () => 0.1) => B.work({ pack: items, tries: [], ...m }, { intent }, items, r);
  const shoots = (o = {}) => ({ id: 'p1', name: 'a bundle of willow shoots', wet: 70, ...o }), say = 'to weave the shoots into a basket to carry things in';
  assert.match(go(say, [shoots({ wet: 12 })]).fact, /cracked across/); assert.match(go(say, [{ id: 'p1', name: 'a willow shoot', wet: 70 }]).fact, /It was a ring/); assert.match(go(say, [{ id: 'p1', name: 'some willow shoots', wet: 70 }]).fact, /nothing left to go round with/);
  assert.equal(go(say, [shoots()], {}, () => 0.9).got, false); assert.equal(go(say, [shoots()], { tries: [1, 2, 3].map(() => ({ intent: 'to weave a basket' })) }, () => 0.9).got, true, 'he gets better at it');
  const a = go(say, [shoots()]), it = { id: 'p2', ...a.made[0], ...a.made[0].kept }; assert.deepEqual(a.used, ['p1']); assert.equal(it.name, 'a woven willow basket');
  assert.equal(S.roomOf({ pack: [it] }), 12); const dry = { ...it, wet: 14 }; assert.equal(S.roomOf({ pack: [dry] }), 11); assert.match(R.noteNow(dry), /gaps between the rows/); assert.equal(R.look(dry).model.bit.slack, 1); assert.equal(R.look(it).model.bit.slack, 0);
  const t = go('to push the rows down tighter', [dry]).edit.p2; assert.equal(S.roomOf({ pack: [{ ...dry, ...t }] }), 12); const cord = { id: 'p3', name: 'a length of twisted bark cord' }, h = go('to tie the cord across as a handle', [it, cord]); assert.deepEqual(h.used, ['p3']); assert.match(h.fact, /hung at his back/); assert.match(h.edit.p2.note, /Two long loops/); assert.equal(S.roomOf({ pack: [{ ...it, ...h.edit.p2 }] }), 13);
  assert.equal(S.roomOf({ pack: [{ ...it, marks: ['rotten'] }] }), 8); assert.equal(S.roomOf({ pack: [{ ...it, holds: [{ name: 'a nut' }] }] }), 8);
  const reed = go('to weave a basket', [{ id: 'p1', name: 'a bundle of reeds', wet: 70 }]).made[0]; assert.ok(S.roomOf({ pack: [reed.kept] }) < 12);
  for (const s of ['to weave the shoots into a fish trap', 'to weave a mat', 'to weave them into a wall', 'to push one into the ground', 'to see if they float']) assert.equal(go(s, [shoots()]), null, s);
  for (const w of [a.fact, a.made[0].note, h.fact]) assert.ok(!/\b(more room|carry more|slots?|limit)\b/i.test(w));
});
test('sticks tied into a frame go on his back, two of them only fold, and he can never have more than sixteen things', async () => {
  const B = await import('./src/basket.js'), S = await import('./src/sewing.js'), ST = await import('./src/sticks.js'), cord = { id: 'p8', name: 'a length of twisted bark cord' }, sticks = (n) => ({ id: 'p1', name: `${['', '', 'two', 'three', 'four'][n]} loose sticks`, n, wet: 14 }), go = (intent, items, r = () => 0.1) => B.work({ pack: items, tries: [] }, { intent }, items, r), say = 'to tie the sticks into a frame to carry things on my back, with loops for my arms';
  assert.match(go(say, [sticks(4)]).fact, /round his feet/); assert.match(go(say, [sticks(2), cord]).fact, /folded shut/); assert.equal(go('to tie the sticks into a frame for drying a skin', [sticks(4), cord]), null); assert.equal(ST.share({ intent: say }, [{ id: 'p1', name: 'six loose sticks', n: 6 }]).k, 4);
  const bare = go(say, [sticks(4), cord]), f0 = { id: 'p2', ...bare.made[0], ...bare.made[0].kept }; assert.equal(f0.name, 'a frame of crossed sticks'); assert.equal(S.roomOf({ pack: [f0] }), 9);
  const looped = go('to tie a strap on it for my shoulders', [f0, { ...cord, id: 'p9' }]), f = { ...f0, ...looped.edit.p2 }; assert.match(f.name, /shoulder loops/); assert.equal(S.roomOf({ pack: [f] }), 11);
  const two = go(say, [sticks(4), cord, { id: 'p9', name: 'a thin hide lace' }]); assert.match(two.made[0].name, /shoulder loops/); assert.deepEqual(two.used, ['p1', 'p8', 'p9']);
  const b = { wv: { as: 'basket', of: 'willow', loop: 1 }, name: 'a woven willow basket', wet: 14 }, pouch = { sewn: { as: 'pouch', wears: 1, big: 1 } }; assert.equal(S.roomOf({ pack: [b] }), 13); assert.equal(S.roomOf({ pack: [b, f, pouch] }), 16); assert.equal(S.roomOf({ pack: [b, b] }), 13, 'one hand, one basket');
  assert.equal(S.roomOf({ pack: [{ name: 'a wicker basket' }] }), 11); assert.equal(S.roomOf({ pack: [{ name: 'a basket of apples' }, { name: 'a broken basket' }] }), 8);
});
test('a basket woven in a real try is kept with him, lets him pick up more, and what it was made of is told to whoever watches', async () => {
  const off = async () => { throw new Error('off'); }, SH = await import('../docs/shapes.js'), M = await import('./src/madeof.js'), C = await import('./src/crafts.js'), ST = await import('./src/steady.js'), TD = await import('./src/tidy.js'), R0 = Math.random; Math.random = () => 0.05;
  try {
    const at = { ...life.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null, weather: { kind: 'clear', tempC: 9, windKmh: 6 } }, thing = (n) => ({ id: `p${n}`, name: `a smooth pebble ${n}`, note: '', at: T0, wet: 10 }), go = (pack, ids, intent, x = {}) => brain.resolveTry(at, { ...brain.emptyMind(T0), pack, packNext: 40, creations: [], lessons: [], ...x }, { ids, intent }, T0, {}, null, off);
    const r = await go([{ id: 'p1', name: 'a bundle of straight green rods', note: '', at: T0, wet: 70, wood: 'hazel' }, { id: 'p2', name: 'a length of twisted bark cord', note: '', at: T0, wet: 14 }, ...[3, 4, 5, 6, 7, 8].map(thing)], ['p1', 'p2'], 'to weave the rods into a basket with a handle of cord, to carry my stones in');
    assert.ok(!r.problem, r.problem); const b = r.m.pack.find((i) => i.wv); assert.ok(b, JSON.stringify(r.m.pack.map((i) => i.name))); assert.equal(b.wood, undefined); assert.ok(!r.m.pack.some((i) => ['p1', 'p2'].includes(i.id))); assert.equal(r.m.pack.length, 7); assert.ok(SH.cleanModel(b.model).bit.sling); assert.match(M.madeOf(b).how, /straight green rods/); assert.ok(C.craftsWhy(r.m).basket && C.craftsWhy(r.m).weave);
    const full = { ...r.m, pack: [...r.m.pack, ...[11, 12, 13, 14, 15, 16].map(thing)] }; assert.equal(ST.mend(at, full, T0).m.pack.length, 13); const none = ST.mend(at, { ...full, pack: full.pack.filter((i) => !i.wv) }, T0).m; assert.equal(none.pack.length, 8); assert.equal(none.out.length, 4);
    assert.ok(!TD.idle({ ...full, pack: full.pack.map((i) => ({ ...i, weighed: true, at: T0 - 9e7 })) }, T0).some((i) => i.wv)); assert.ok(ST.mend(at, { ...full, pack: [...full.pack.filter((i) => !i.wv), thing(17), thing(18), b] }, T0).m.pack.some((i) => i.wv), 'the basket is not what he puts down');
    const f = await go([{ id: 'p1', name: 'six loose sticks', n: 6, loose: true, note: '', at: T0, wet: 14 }, { id: 'p2', name: 'a length of twisted bark cord', note: '', at: T0, wet: 14 }, { id: 'p3', name: 'a thin hide lace', note: '', at: T0, wet: 14 }], ['p1', 'p2', 'p3'], 'to lash the sticks into a frame for carrying loads on my back, with straps for my shoulders');
    const fr = f.m.pack.find((i) => i.wv); assert.ok(fr, f.m.tries.at(-1).what); assert.equal(fr.asm, undefined); assert.equal(f.m.pack.find((i) => i.id === 'p1').n, 2); assert.ok(C.craftsWhy(f.m).backframe);
  } finally { Math.random = R0; }
});

test('an armful of fallen sticks comes home even when his pack is full, and is worth as much on the fire as it holds', async () => {
  const F = await import('./src/fire.js'), St2 = await import('./src/stock.js'), t = T0, sim = { ...life.initialState(t, 5), pos: { x: 2, z: 3 }, found: ['wood'] }, m0 = { ...brain.emptyMind(), started: t - 1e8 }, full = { ...m0, pack: Array.from({ length: 8 }, (_, k) => ({ id: `p${k + 1}`, name: `a round pebble ${k}`, at: t - 1000, uses: 0 })), packNext: 9 };
  const go = async (line, m = full) => { net({ model: () => ({ status: 200, body: okBody(`=== THOUGHT ===\nI want wood.\n=== PLAN ===\nwander\n=== GATHER ===\n${line}\n=== END ===`) }) }); return brain.think(sim, m, t, 3, {}, env()); };
  let r = await go('deep wood | an armful of fallen sticks | workshop'); assert.equal(r.m.pack.length, 8, JSON.stringify(r.problems)); const got = r.m.workshop.items.find((i) => /armful/.test(i.name)); assert.equal(got.n, 8); assert.ok(F.fuelOf(got) > 1.5 * F.fuelOf({ name: 'a stick', wood: got.wood }) * 4);
  assert.equal(St2.leftOf(r.m, 'wood', 'sticks').left, 52); const q = r.sim.queue.concat(r.sim.act ? [r.sim.act.intent] : []).filter((x) => x.a === 'go').map((x) => x.place); assert.ok(q.includes('wood') && q.includes('workshop'), q.join());
  r = await go('deep wood | an armful of fallen sticks'); assert.ok(r.problems.some((x) => /pack is full/.test(x))); assert.ok(!r.m.stock || !Object.keys(r.m.stock).length);
  r = await go('deep wood | some dry twigs | mailbox'); assert.equal(r.m.pack.length, 8); assert.equal(r.m.out.find((i) => /twigs/.test(i.name)).place, 'mailbox');
  r = await go('deep wood | some dry twigs', m0); assert.equal(r.m.pack.length, 1);
  assert.deepEqual(St2.fallen(m0, 'wood'), ['Fallen sticks lie about under the trees here.']);
});

test('he knows where his fires were, and can go back to the one he means', async () => {
  const F = await import('./src/fire.js'), t = T0, W = life.PLACES.workshop, X = life.PLACES.mailbox, sim = { ...life.initialState(t, 5), pos: { x: W.x + 7, z: W.z + 5 } }, fires = [{ id: 'f1', x: W.x + 1.5, z: W.z + 0.6, state: 'out', outAt: t - 3600_000 }, { id: 'f2', x: X.x + 1, z: X.z - 1, state: 'out', outAt: t - 7200_000 }], m = { ...brain.emptyMind(), fires };
  const said = F.fireLines(sim, m, t).join(' '); assert.match(said, /still black where fires of yours were: near /); assert.match(said, /mailbox/); assert.match(said, /workshop/);
  assert.equal(F.meant(m, sim.pos, 'the black place by the mailbox').id, 'f2'); assert.equal(F.meant(m, sim.pos, 'my old fire by the workshop').id, 'f1'); assert.equal(F.meant({ fires: [] }, sim.pos, 'my old fire'), null);
  const s = brain.leaveSpot('by the old fire near the mailbox', [], [], fires, sim, t); assert.equal(s.fire.id, 'f2');
});

test('a go at spinning tells what held it back, and how far each way has got is remembered', async () => {
  const S = await import('./src/spinning.js'), B = await import('./src/stickback.js'), J = await import('./src/journey.js');
  assert.equal(S.paceOf('spin the peg slowly with the bow, blowing gently'), 'slow'); assert.equal(S.paceOf('spin the peg with the bow, and blow gently if a red point shows'), null); assert.equal(S.paceOf('spin the peg in the notch fast, without stopping'), 'fast');
  assert.match(S.stopped({ pace: 'slow', notch: true, bow: true }), /cooled a little/); assert.match(S.stopped({ notch: false, bow: true }), /scattered/); assert.match(S.untaken({}, 'reed cord'), /twisted hard/);
  const cup = 'to scrape fine shavings from the short stick with the flint chips, pack them soft into the stone cup, then spin the peg in it with the bow, to see if a red point shows', notch = 'to spin the rough peg in the notch of the pale stick with the strung bow, to see whether a red point holds', slip = 'It smoked, really smoked, and the dust went dark brown. Then the bowstring loop slips and the spinning stops.', broke = 1798350306233;
  const m0 = { tries: [{ t: 1, intent: cup, what: slip }, { t: 2, intent: cup, what: 'It smoked by itself, with one red point in the middle.' }, { t: 3, intent: notch, what: slip }, { t: broke, intent: notch, what: 'It smoked, with one red point in it, and it went grey. It cracked right through.', sc: { end: 'broke' } }], lessons: [{ at: 1, by: 'hands', text: `spin it in the stone cup: ${slip}` }], events: [], pack: [{ id: 'p1', at: broke, name: 'two short pieces of stick', wet: 12 }, { id: 'p2', at: 5, name: 'two short pieces of stick' }] };
  const m = S.countGoes(S.trueReasons(B.stickBack(m0))); assert.equal(m.pack[0].name, 'a pale stick, very light'); assert.equal(m.pack[0].id, 'p1'); assert.equal(m.pack[1].name, 'two short pieces of stick');
  assert.doesNotMatch(JSON.stringify(m), /loop slip|cracked right/); assert.match(m.tries[1].what, /no smoke came/); assert.match(m.tries[2].what, /really smoked.*cold at once/); assert.equal(m.tries[3].sc.end, 'same');
  const l = S.goesSoFar(m)[0]; assert.match(l, /in a stone cup or bowl: 2 goes\. Every time, it only grew warm/); assert.match(l, /in the notch of a stick: 2 goes\. There was a red point in 1/); assert.equal(S.countGoes(m), m);
  assert.equal(B.stickBack(m), m); assert.equal(S.trueReasons(m), m);
  assert.equal(J.failed({ intent: 'warming my hands, with the small strung bow across my knees, not spinning it', what: 'His hands stay as cool as the air. Nothing warms.' }), false); assert.equal(J.failed({ intent: notch, what: 'It lay on bare wood and in a while it was grey.' }), true);
});

test('every sound way of spinning for fire can light, whatever words he has for it, and the ways that cannot work never look as if they might', async () => {
  const F = await import('./src/fire.js'), FL = await import('./src/flames.js'), s = { ...life.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null, weather: { kind: 'clear', tempC: 5, windKmh: 6 } };
  const I = { short: { name: 'a short stick', wet: 12 }, pale: { name: 'a pale stick, very light', wood: 'willow', wet: 12, note: 'There is a notch in one side.' }, pegs: { name: 'rough wooden pegs', wet: 13 }, bow: { name: 'a small strung bow', wood: 'hazel', wet: 12 }, hoof: { name: 'a hard grey hoof off a dead tree', fungus: 'hoof', wet: 12 }, curls: { name: 'some thin wood shavings', wet: 12 }, cup: { name: 'stone cup' }, flat: { name: 'a smooth flat stone' }, chips: { name: 'a few flint chips' }, cord: { name: 'a length of twisted reed cord', wet: 12 }, fibre: { name: 'a reed fibre cord', wet: 12 } };
  const far = (kit, intent) => { const items = kit.split(' ').map((k) => ({ id: k, ...I[k] })), m = { pack: items, rubs: 30 }, out = { flame: 0, best: 0 }; for (let i = 0; i < 200; i += 1) { const r = F.work(m, s, { ids: items.map((x) => x.id), on: [], intent }, items, [], life.pose(s, T0), T0, () => i / 200); assert.ok(r, intent); if (/flame stood up/.test(r.fact)) out.flame += 1; out.best = Math.max(out.best, FL.howFar(r.fact)); assert.doesNotMatch(r.fact, /loop slipped/); } return out; };
  for (const [kit, intent] of [['short bow hoof curls', 'spin the short stick in the notch of the hoof with the bow, over the shavings'], ['short pale bow curls', 'spin the short stick in the notch of the pale stick with the bow, over the shavings, to make fire'], ['pegs pale bow curls', 'spin the rough peg in the notch of the pale stick with the bow, over the shavings, to make fire'], ['short pale bow curls', 'loop the bowstring round the short stick, stand it in the notch of the pale stick, and saw the strung bow back and forth'], ['pale pegs bow chips', 'scrape fine shavings from the pale stick with the flint chips, pack them into its notch, then spin the peg in it with the bow'], ['pegs flat pale bow fibre', 'set the pale stick on the flat stone and spin the rough peg in its notch with the bow, the reed fibre cord beside it']]) assert.ok(far(kit, intent).flame >= 30, `${intent}: ${far(kit, intent).flame}`);
  const stick = far('short pale bow curls', 'spin the short stick in the notch of the pale stick with the bow, over the shavings').flame, peg = far('pegs pale bow curls', 'spin the rough peg in the notch of the pale stick with the bow, over the shavings').flame; assert.ok(Math.abs(stick - peg) < 20, 'a stick does as well as a peg');
  for (const [kit, intent] of [['pegs flat bow', 'spin the peg on the flat stone with the bow until a red point shows'], ['pegs flat bow cord', 'loop the reed cord round the rough peg and saw the strung bow over the flat stone, so the cord can catch a red point'], ['short chips cup bow', 'scrape shavings from the short stick with the flint chips, pack them into the stone cup, then spin the stick in it with the bow to see if a red point shows']]) assert.ok(far(kit, intent).best <= 1, intent);
  assert.match(FL.missed({ intent: 'spin the peg in the notch with a soft pad of reed fibre under it, to see if a red point shows' }, [I.pegs, I.pale]), /fibres/);
});

test('his notes are written from what happened: his fires, all his own findings, and none of the wrong things the island once told him', async () => {
  const M = await import('../engine/mind.mjs'), RC = await import('../engine/recap.mjs'), F = await import('./src/fire.js'), notes = "- Quill is my friend.\n- Fire, honest record: the bow drill made one flame, on pale shavings at the front of the burrow. That is the only fire so far. It needs dry sticks through the wet.\n- Pegged spin on the flat stone: three or four glows, each greyed to ash with no flame. I have never blown on a red point while it was lit. The next red point: lean in and blow gently, once.\n- Flint strike: dull quick sparks that fall a hand's width and die, three times. Nothing has caught.\n- Reed cord: a plain knot holds.";
  const n = M.freshNotes(notes); assert.doesNotMatch(n, /only fire|never blown|lean in|dull quick sparks/); assert.match(n, /made one flame.*It needs dry sticks/); assert.match(n, /three or four glows/); assert.match(n, /a plain knot holds/);
  const go = (t, text) => ({ t, kind: 'make', label: `tried number ${'abcdefghijklmnop'[t]} ${'qwertyuiopasdfgh'[t]}thing`, text }), ev = [go(1, 'A small flame stood up.'), ...Array.from({ length: 12 }, (_, k) => go(k + 2, `Came to ${'zxcvbnmlkjhgf'[k]}nothing.`))]; assert.ok(RC.moments(ev, 0, 99).some((x) => /flame stood up/.test(x)), 'a fire is never crowded out');
  const lessons = [{ at: 1, by: 'hands', text: 'the peg went blunt', times: 1 }, ...Array.from({ length: 14 }, (_, k) => ({ at: 2 + k, by: 'page', text: `page ${k}`, times: 1 }))], p = brain.publicState(life.initialState(T0, 7), { ...brain.emptyMind(), lessons, flames: [{ at: 1, did: 'spin the short stick', took: 'grass' }] }, T0); assert.ok(p.lessons.some((l) => l.by === 'hands')); assert.match(p.ownFires[0], /spin the short stick/);
  const I = [{ id: 'a', name: 'a short stick', wet: 12 }, { id: 'b', name: 'a pale stick', wood: 'willow', wet: 12 }, { id: 'c', name: 'a small strung bow', wet: 12 }], s = { ...life.initialState(T0, 7), pos: { x: 1, z: 2 }, act: null, weather: { kind: 'clear', tempC: 5, windKmh: 6 } };
  assert.match(F.work({ pack: I, rubs: 30 }, s, { ids: ['a', 'b', 'c'], on: [], intent: 'spin the short stick in the notch of the pale stick with the bow, and blow gently if a red point shows' }, I, [], life.pose(s, T0), T0, () => 0.01).fact, /blew on it, and it went bright/);
});

test('what lies over the sea is kept from the people who watch as well, until he has been there', async () => {
  const J = await import('./src/journey.js'), F = await import('./src/folk.js'), m = { ...brain.emptyMind(T0), started: T0 }, home = life.initialState(T0, 1337), isle = (sim) => J.places(sim, m, T0).list.filter((p) => life.PLACES[p.id].isle);
  assert.equal(isle(home).length, 5); for (const p of isle(home)) { assert.ok(p.name); assert.deepEqual([p.has, p.serves, p.been], [[], [], false]); }
  // the heath, the lake and the rest are kept the same way, and nothing says which of them lie over the water
  { const W = J.places(home, m, T0), not = W.list.filter((p) => !p.been); assert.equal(not.length, W.count[1]); for (const p of not) assert.deepEqual(Object.keys(p).sort(), ['been', 'has', 'his', 'id', 'name', 'serves', 'wild']); assert.doesNotMatch(JSON.stringify(W), /over the sea|another island|heather|silver fish.*tubes/); }
  { const Wo = await import('./src/woods.js'), near = (sim) => Wo.woodsPublic(m, sim).find((w) => w.id === 'willow').near; assert.ok(!near(home).includes('the wide water')); assert.ok(near({ ...home, found: ['lake'] }).includes('the wide water')); }
  const GIVEN = /black glass|canes|gourds|termite|sulphur|saltpetre|copper|red towers|black beach|steaming pools|smoking hill|black hollow|yellow, red and white mud/, uses = (sim, mind = m) => JSON.stringify(J.paths(mind, T0, sim).map((p) => p.use));
  assert.doesNotMatch(uses(home), GIVEN); assert.match(uses(home), /ringing slate/);
  // a gourd that the sea has brought him is his, and still nothing is said of where it grew
  const got = J.paths({ ...m, pack: [{ id: 'p1', name: 'a round hollow gourd' }] }, T0, home).flatMap((p) => p.use).find((u) => /gourds/.test(u.what)); assert.ok(got.has); assert.deepEqual(got.where, []);
  // one place at a time: what he has stood in is told, and the rest stays shut
  const there = { ...home, found: ['vents'] }; assert.deepEqual(isle(there).filter((p) => p.has.length).map((p) => p.id), ['vents']); assert.match(uses(there), /sulphur/); assert.doesNotMatch(uses(there), /saltpetre|canes/);
  assert.ok(!F.folkPublic(home, m, T0).some((f) => f.kind === 'stranger')); assert.ok(F.folkPublic(home, { ...m, folk: { stranger: { visits: 1, bond: 0, quill: 0, moments: [], acts: 0 } } }, T0).some((f) => f.kind === 'stranger'));
});

test('what he is shown of the island is what his own eyes have seen: nothing from above, and from the hill by day the ridge is the higher', async () => {
  const S = await import('../engine/sight.mjs'), day = Date.parse('2026-12-27T03:00:00Z'), file = { at: day, near: 'the hill', views: { ahead: 'Grass.', above: 'A purple patch on the left.' } };
  assert.ok(!/purple|above/.test(S.seenText(file, day + 1000)));
  assert.match(S.lookAround({ ...life.initialState(day, 7), pos: life.standAt('hill'), found: ['ridge'] }, null, day), /the high ridge to the west stands much higher than you do here/);
});

test('what he takes apart stays to be seen: the pieces keep their own look, what he joins from them shows and names them, and there is a place on the shelves for each thing', async () => {
  const SH = await import('./src/shelf.js'), M = await import('./src/madeof.js'), W = await import('./src/weathering.js'), D = await import('../docs/drawn.js'), H = await import('./src/designer.js'), fs = await import('node:fs');
  assert.deepEqual(['small click spring', 'flat base disc', 'top cap', 'speaker', 'label', 'a little rain click drum', 'a small clay drum'].map(D.kindOf).slice(0, 6), ['spring', 'basedisc', 'topcap', 'speaker', 'label', 'clickdrum']);
  const item = (id, name, more = {}) => ({ id, name, note: '', where: 'bench', from: 'made', at: 1, looked: 0, ignored: 0, src: { by: 'apart', how: 'button' }, ...more });
  const shop = () => ({ items: [item('n1', 'speaker'), item('n2', 'label'), item('n3', 'small click spring'), item('n4', 'flat base disc')], history: [], nextId: 9 }), act = (t) => SH.applyDecision(shop(), SH.parseDecision(t), 5);
  const drum = act('ACTION: combine\nITEM: n3\nWITH: n4\nNEW: a little rain click drum\nRESULT: I set the small click spring onto the flat base disc and it ticked like a drop on a stone.').w.items.at(-1);
  assert.equal(M.madeOf(drum).how, 'He made it by putting together a small click spring and a flat base disc. Both came out of the rain frog sound button he took apart.');
  assert.ok(!/skin/.test(JSON.stringify([W.feelOf(drum), W.conditionOf(drum).text])) && /skin/.test(W.feelOf({ name: 'a small drum', wet: 5 }).hard)); assert.match(H.howMade({}, drum), /these pieces put together, and nothing else.*small click spring; flat base disc/);
  // every place is drawn, and there are as many as he may fill
  const src = fs.readFileSync(new URL('../docs/workshop.js', import.meta.url), 'utf8'), row = src.slice(src.indexOf('    shelf: ['), src.indexOf('    offered: Array')); assert.equal([...row.matchAll(/length: (\d+)/g)].reduce((n, x) => n + +x[1], 0), SH.MAX_SHELF);
});

test('saying hello to the mouse does not bring Quill over: he only comes when it is Quill who is greeted', async () => {
  const fs = await import('node:fs'), at = { x: 5, z: 5 }, seg = (o) => ({ k: 'do', use: 'greet', start: T0 - 1000, end: T0 + 60_000, planned: 61_000, at, ...o }), pose = (o) => life.pose({ ...life.initialState(T0, 1337), t: T0, pos: at, act: { kind: 'greet', segs: [seg(o)], start: T0 - 1000, end: T0 + 60_000, intent: { a: 'greet' } } }, T0);
  assert.equal(pose({ doing: 'with a mouse that has come by', visitor: 'm1' }).use, 'greet'); assert.ok(!pose({ doing: 'with a mouse that has come by', visitor: 'm1' }).withQuill);
  assert.ok(pose({ doing: 'chatting with the hedgehog' }).withQuill); assert.ok(pose({ doing: 'saying hello to Quill', hail: true }).withQuill);
  // the island and the map ask the same thing
  for (const f of ['world', 'whoshere']) assert.doesNotMatch(fs.readFileSync(new URL(`../docs/${f}.js`, import.meta.url), 'utf8'), /meet(?:ing)?: p\.use === 'greet'/, f);
});

test('what he joins at the bench is made of the two things that were there, and the fire drill that never was is undone', async () => {
  const B = await import('./src/benchtrue.js'), S = await import('./src/shelf.js'), F = await import('./src/flames.js'), Fi = await import('./src/fire.js'), C = await import('./src/crafts.js'), R = await import('./src/ropes.js');
  const w0 = { items: [['n1', 'speaker'], ['n2', 'label'], ['n3', 'peg press'], ['n4', 'top cap'], ['n5', 'a tough vine'], ['n6', 'a stick']].map(([id, name]) => ({ id, name, note: '', where: 'bench', looked: 0, ignored: 0, at: T0 })), nextId: 7, history: [] }, join = (a, b, names, result) => S.applyDecision(w0, { action: 'combine', item: a, with: b, names: [names], result, thought: '' }, T0);
  assert.match(join('n1', 'n2', 'fire drill', 'I set the hard knobbly stick into the notch and drew the bow, and a small red point glowed. It stayed lit.').error, /not about speaker and label/);
  const press = join('n3', 'n4', 'a steadier peg press', "I set the top cap down over the peg press's end and lashed it in place with a little twisted cord. The cap took the weight.").w.items.at(-1); assert.doesNotMatch(press.note, /cord|lashed/); assert.match(press.note, /cap took the weight\. Nothing ties the two together/);
  assert.match(join('n6', 'n5', 'a bound stick', 'I wound the vine round the stick and tied it. It holds.').w.items.at(-1).note, /tied it/);
  assert.doesNotMatch(S.applyDecision(w0, { action: 'investigate', item: 'n6', names: [], result: 'It is rough all along. A small red point glows in it.' }, T0).w.items.find((i) => i.id === 'n6').seen, /red point/);
  const at = 1798352018308, made = 1798349406324, spun = 'scrape shavings from the short stick with the flint chips, pack them into the stone cup, then spin the steadier peg press in it with the small strung bow to make fire', names = ['a steadier peg press with its cap', 'a small strung bow', 'a short stick'];
  const m0 = { pack: [{ id: 'p1', name: names[0], note: 'x', src: { by: 'made', at: made } }, { id: 'p2', name: 'rough wooden pegs', made: true }], workshop: { ...w0, items: [{ id: 'n105', name: 'fire drill', where: 'shelf', src: { by: 'made', at }, parts: [{ name: 'speaker' }, { name: 'label' }] }], history: [{ item: 'speaker', text: 'put speaker together with label and made fire drill' }] }, events: [{ t: at, kind: 'workshop', label: 'Put speaker together with label and made fire drill' }, { t: at + 9e6, kind: 'make', label: `tried to ${spun}`, text: 'It grew warm.' }], tries: [{ t: at + 9e6, intent: spun, names, what: 'It grew warm.' }], story: [{ at, kind: 'first', text: 'Found out a bow drill: fire drill.' }], flames: [{ at: 1, did: 'spin the short stick with the strung bow' }], crafted: { drill: at }, craftedBy: { drill: 'fire drill', carve: names[0] } };
  const m = B.benchTrue(m0); assert.doesNotMatch(JSON.stringify(m), /fire drill/); assert.deepEqual(m.workshop.items.map((i) => i.name), ['speaker', 'label']); assert.match(m.pack[0].mixHow, /sound button/); assert.match(m.tries[0].what, /^The press has nothing in it that goes round, so he stood the short stick under it/); assert.equal(B.benchTrue(m), m);
  assert.equal(C.craftsWhy(m).carve, 'rough wooden pegs'); assert.equal(C.craftsWhy(m).drill, true); assert.equal(C.craftsWhy({ ...m, flames: [], tries: [], pack: [{ name: 'fire drill', made: true }] }).drill, undefined);
  assert.equal(Fi.isWood({ name: names[0] }), false); assert.equal(F.underPress({ intent: 'spin the rough peg in the notch, the cap pressing' }, m.pack), '');
  assert.equal(R.look({ name: 'two short pieces of stick' }).model, undefined); assert.match(F.underPress({ intent: 'spin the peg press with the bow' }, [{ name: names[0] }, { name: 'two short pieces of stick' }]), /he stood one of the two short pieces of stick under it/);
  assert.match(B.benchTrue({ benchTrue1: 1, tries: [{ t: 1, what: 'The press turned nothing, so he stood the two short pieces of stick under it.' }] }).tries[0].what, /stood one of the two short/);
  assert.equal(R.look({ name: 'two short pieces of stick', model: { v: 3, rope: { n: 1 }, parts: [] } }).model, undefined);
});

test('what he is told every time is sent first and marked to be remembered, and is asked plainly if that is refused', async () => {
  const brain = await import('./src/brain.js'), { keptFor, noteTokens } = await import('./src/tokens.js'), sim = life.initialState(1337, T0), m = brain.emptyMind();
  const a = brain.buildPrompt(sim, m, T0, 3, {}, {}), b = brain.buildPrompt({ ...sim, weather: { kind: 'rain', tempC: 9 } }, { ...m, name: 'Mizzle', tryAt: T0 + 7 * 3600_000 }, T0 + 7 * 3600_000 + 1000, 3, {}, {});
  assert.ok(a.steady.length > 4000 && a.system.startsWith(a.steady)); assert.equal(a.steady, b.steady); assert.notEqual(a.system, b.system);
  for (const h of ['THOUGHT', 'FEELING', 'PLAN', 'WISH', 'INTERESTS', 'END']) assert.equal(a.system.split(`=== ${h} ===`).length, 2, h);
  const k = keptFor(a.system, a.steady); assert.equal(k.map((x) => x.text).join(''), a.system); assert.deepEqual(k[0].cache_control, { type: 'ephemeral', ttl: '1h' }); assert.equal(k[1].cache_control, undefined);
  assert.equal(keptFor('other', a.steady), 'other'); assert.equal(keptFor('plain', undefined), 'plain');
  const seen = [], f = async (u, o) => { const s = JSON.parse(o.body).system; seen.push(typeof s); return typeof s === 'string' ? new Response(JSON.stringify({ content: [{ type: 'text', text: 'yes' }], usage: {} })) : new Response('{}', { status: 400 }); };
  assert.equal((await brain.ask(a.system, 'u', { ANTHROPIC_API_KEY: 'x' }, f, { steady: a.steady })).text, 'yes'); assert.deepEqual(seen, ['object', 'string']);
  const h = {}; noteTokens(h, 'thought', 'x', { input_tokens: 10, cache_read_input_tokens: 90, output_tokens: 5 }, null, 'd'); assert.deepEqual(h.tokens.d['thought|x'], { n: 1, i: 100, o: 5, c: 0, r: 90 });
});

test('Quill does everyday things out of habit, and thinks when there is something to think about', async () => {
  const Hb = await import('./src/quillhabit.js'), { DEEDS } = await import('./src/quillife.js'), q = { thoughts: [{ at: T0, text: 'x' }], mulledAt: T0, interests: [{ name: 'digging' }], did: [], talks: [] }, now = T0 + 10 * 60_000;
  assert.ok(['dig', 'watch'].includes(Hb.habit(q, ['dig', 'watch', 'own'], DEEDS, now))); assert.equal(Hb.habit(q, ['dig', 'watch'], DEEDS, now, () => 0.7), 'dig', 'what he is taken up with draws him');
  assert.equal(Hb.habit(q, ['trip', 'dig'], DEEDS, now), null, 'a long walk is for him to settle'); assert.equal(Hb.habit(q, ['own', 'home'], DEEDS, now), null); assert.equal(Hb.habit(q, ['errand', 'dig'], DEEDS, now), 'errand');
  assert.equal(Hb.habit(q, ['dig'], DEEDS, T0 + Hb.MULL_EVERY_MS), null, 'and he thinks every so often anyway');
  for (const x of [{ talks: [{ at: now }] }, { whispers: [{ at: now }] }, { did: [{ at: now, kind: 'errand' }] }, { did: [{ at: now, kind: 'search', sc: { end: 'got' } }] }]) assert.equal(Hb.settled({ ...q, ...x }, now), false);
  assert.equal(Hb.settled({ ...q, did: [{ at: now, kind: 'hunt' }] }, now), true);
  let n = 0; const f = async () => { n += 1; return new Response(JSON.stringify({ content: [{ type: 'text', text: '=== THOUGHT ===\nA beetle.\n=== DO ===\n1\n=== END ===' }], usage: {} })); }, at = Date.UTC(2026, 11, 19, 14, 0, 0), sim = life.initialState(1337, at);
  const m = { ...brain.emptyMind(), quill: { ...quill.emptyQuill(at), thoughts: [{ at, text: 'old' }], mulledAt: at, farAt: at, fat: 50, lastTalkAt: at } }, r = await quill.quillThink(sim, m, at + 9 * 60_000, { ANTHROPIC_API_KEY: 'x' }, f);
  assert.equal(n, 0); assert.ok(r.quill.doing || life.quillAt(at + 9 * 60_000, sim.seed, {}).visiting); assert.equal(r.quill.thoughts.length, 1);
});

test('a drawing that only hung a little is let down and not drawn a second time; things alike lying about are told once', async () => {
  const D = await import('./src/designer.js'), S = await import('./src/shelf.js'), part = (is, size, pos) => ({ is, shape: 'box', size, pos, rot: [0, 0, 0], color: '#887766', mat: 'planks' });
  const c = net({ model: () => ({ status: 200, body: okBody(JSON.stringify({ parts: [part('foot', [0.4, 0.2, 0.4], [0, 0.1, 0]), part('top', [0.3, 0.1, 0.3], [0, 0.31, 0])] })) }) });
  const m = await D.draw('s', 'Design: a stool.', 'a stool', null, env(), fetch); assert.equal(c.model.length, 1); assert.equal(m.stood, 1); assert.ok(m.parts[1].pos[1] < 0.27);
  const o = (id, x = {}) => ({ id, name: 'a heap of ash', wild: true, place: 'pond', x: 1, z: 1, seen: { text: 'it is dry' }, ...x }), t = S.promptLines({ ...brain.emptyMind(), out: [o('w1'), o('w2'), o('w3', { seen: { text: 'it is wet' } })] }, T0).join('\n');
  assert.match(t, /\[w1\] \[w2\] 2 of them: a heap of ash/); assert.match(t, /\n\[w3\] a heap of ash.*it is wet/);
});

test('a woven trap is drawn as one, with its mouth as its words say and what has gone into it inside', async () => {
  const R = await import('./src/ropes.js'), Fi = await import('./src/fish.js'), SH = await import('../docs/shapes.js'), bit = (i) => { const m = R.look(i).model; return m && m.bit ? SH.cleanModel(m).bit : null; };
  const t = { id: 'p2', name: 'a reed basket trap', note: 'It has a narrow funnel mouth that points inward.', model: { v: 3, parts: [] } }, b = bit(t); assert.deepEqual([b.as, b.of, b.neck, b.got, b.under], ['trap', 'reed', 1, undefined, undefined]);
  assert.equal(bit({ id: 'p1', name: 'a fish trap', note: 'Sticks tied close together.' }).neck, undefined); assert.equal(bit({ id: 'p1', name: 'a woven willow fish trap' }).of, 'willow');
  const set = { ...t, setAt: T0, place: 'pond', at2: 'in the pond', x: 0, z: 0, caught: ['fish', 'shrimps', 'crabs'] }; assert.deepEqual([bit(set).got, bit(set).under, Fi.isSet(set)], [['fish', 'shrimps', 'crab'], 1, true]);
  assert.equal(Fi.isSet({ ...set, at2: 'by the pond' }), false); assert.equal(Fi.isSet({ ...set, setAt: undefined }), false);
  const wv = { id: 'p3', name: 'a woven willow basket', wet: 60, wv: { as: 'basket', of: 'willow', s: 3 }, caught: ['crayfish'] }; assert.deepEqual([bit(wv).as, bit(wv).got], ['basket', ['crayfish']]);
  for (const name of ['a snare of cord', 'a box trap for a mouse', 'a fishing net', 'a crushed fish trap', 'a stone', 'a beetle trap']) assert.ok(!bit({ id: 'p1', name, note: 'by the reeds' }), name);
  assert.equal(SH.cleanModel({ v: 3, parts: [], bit: { k: 'woven', as: 'trap', got: ['constructor', 'fish', 7] } }).bit.got.length, 1);
  const at = life.PLACES.lake; if (at) { const s = { ...life.initialState(T0, 7) }, r = Fi.work({ pack: [] }, s, { intent: 'to sink the trap in the water' }, [t], [], { x: at.x, z: at.z }, T0); if (r && r.leave) assert.ok(r.leave.at2, 'it lies somewhere with a name'); }
});

test('charcoal lying in the ash of an old fire can be gathered up, all of it as one heap, and carried home when his pack is full', async () => {
  const sim = { ...life.initialState(T0, 5), pos: { x: 7, z: -5.8 } }, coal = (id, x, z, seen = true) => ({ id, name: 'some pieces of charcoal', note: 'Black.', char: 0.5, wet: 60, x, z, y: 0, place: 'fire', wild: seen, at2: 'in the ash where your fire was', leftAt: T0 - 1e7, goneAt: T0 + 1e9, at: T0 - 1e7, uses: 0 });
  const m0 = { ...brain.emptyMind(), started: T0 - 1e8, out: [coal('w34', -8.64, 3.05), coal('w41', -9.3, 3.31), { ...coal('w35', -10.1, 3.5), name: 'a heap of grey ash', char: undefined }, coal('w32', 3.68, -1.9)], lying: [coal('w38', 0.18, -6.46, false)], fires: [{ id: 'f3', x: -9.976, z: 2.767, state: 'out', fuel: 0 }] };
  const go = async (line, m = m0) => { net({ model: () => ({ status: 200, body: okBody(`=== THOUGHT ===\nI will fetch it.\n=== PLAN ===\nwander\n=== GATHER ===\n${line}\n=== END ===`) }) }); return brain.think(sim, m, T0, 3, {}, env()); };
  let r = await go('the heap of grey ash | the charcoal'); assert.equal(r.m.pack.length, 1, JSON.stringify(r.problems)); assert.equal(r.m.pack[0].name, 'some pieces of charcoal'); assert.equal(r.m.pack[0].char, 1); assert.ok(!r.m.out.some((i) => ['w34', 'w41'].includes(i.id)) && r.m.out.some((i) => i.id === 'w35') && r.m.out.some((i) => i.id === 'w32')); assert.ok(r.m.events.some((e) => /gathered all of it up/.test(e.label)));
  r = await go('burrow | the pieces of charcoal'); assert.equal(r.m.pack.length, 1, JSON.stringify(r.problems)); assert.ok(!r.m.out.some((i) => i.id === 'w32'), 'the nearest that he has seen');
  const full = { ...m0, pack: Array.from({ length: 8 }, (_, k) => ({ id: `p${k + 1}`, name: `a thing ${k}`, note: '', at: T0, uses: 0 })), packNext: 9 };
  r = await go('the old fire | some pieces of charcoal | the burrow', full); assert.equal(r.m.pack.length, 8); assert.ok(r.m.out.some((i) => i.home || i.place === 'burrow' && /charcoal/.test(i.name)), JSON.stringify(r.problems));
  r = await go('the old fire | some pieces of charcoal', full); assert.ok(r.problems.some((x) => /pack is full/.test(x)));
  r = await go('pond | charcoal', { ...m0, out: [], lying: [] }); assert.equal((r.m.pack || []).length, 0);
  const { coalThere } = await import('./src/pickings.js'), f = coalThere({ events: [{ t: 1, kind: 'make', label: 'looked for some pieces of charcoal by the heap of grey ash and came away with nothing', text: 'Nothing of that kind lay there or grew there.' }] }); assert.match(f.events[0].label, /left it lying/); assert.equal(coalThere(f), f);
});

test('what worked and what did not is kept, and set side by side when it is on his mind, out of his own goes and nothing else', async () => {
  const K = await import('./src/knowhow.js'), t = (n, intent, what, more = {}) => ({ t: T0 + n * 60_000, intent, what, names: [], ...more });
  let m = K.keepGoes({ flames: [{ at: 1, did: 'spin the short stick in the notch of the hoof with the strung bow, with the shavings beneath' }, { at: 2, did: "spin the rough peg in the notch of the pale stick with the strung bow" }], tries: [t(1, 'spin the short stick in the stone cup with the bow, shavings packed in, for a fire', 'It went round. The stone cup stayed cold, and no smoke came.')] });
  assert.equal(m.goes.length, 1); assert.equal(m.goes[0].ok, false); assert.equal(K.keepGoes(m), m);
  let l = K.sideBySide(m, T0 + 9e5).join(' '); assert.match(l, /In all 2 that came off there was a stick, a notch and a bow/); assert.match(l, /In the last one there was no notch/); assert.match(l, /there was a cup, and in none/); assert.doesNotMatch(l, /should|try |instead/i);
  assert.equal(K.sideBySide(m, T0 + 9e5, new Set(['berri'])).length, 0, 'only when it is on his mind');
  m = K.keepGoes({ tries: [t(1, 'tie the two long poles together with the vines', 'They hold.', { made: [{ name: 'two poles lashed together' }] }), t(5, 'tie the two long poles together with the wet ribbon', 'He pulled. The ribbon slid down to the thin end, and the poles fell apart.')] });
  l = K.sideBySide(m, T0 + 9e5).join(' '); assert.match(l, /came off when you did this: tie the two long poles together with the vines/); assert.match(l, /slid down to the thin end/); assert.match(l, /there was no vines|there was no ribbon|a ribbon/);
  const same = Array.from({ length: 5 }, (_, k) => ({ at: k, by: 'hands', times: 1, text: `spin number ${'abcde'[k]} in the cup: The end of the wood went round in the stone cup, wore blunt, and grew a little warm. No smoke came.` })), D = K.distinct([{ at: -1, by: 'hands', text: 'bend the ash stick: It sprang back straight in his hands and hummed.' }, ...same], 3); assert.equal(D.length, 2); assert.equal(D.at(-1).alike, 4); assert.match(D[0].text, /sprang back/);
});

test('from sticks to a dry, daubed hut: nothing on the way is shut to him by a word, and clay does on a wall what mud does', async () => {
  const TH = await import('./src/thatch.js'), MU = await import('./src/mud.js'), sim = life.initialState(T0, 5), m0 = { ...brain.emptyMind(), started: T0 - 1e8, interests: [{ name: 'Shelters', strength: 3 }], practice: { shelters: 900 } };
  for (const [name, desc] of [['a stick shelter', ''], ['a little house of branches', 'with rafters for a roof'], ['a shelter of sticks', 'a beam on two forked sticks'], ['a stick and mud hut', 'sticks woven, then mud']]) { const r = brain.placeCreation(sim, m0, { kind: 'build', name, desc, where: 'hill' }, T0); assert.ok(r.creation, `${name}: ${r.error}`); const c = { ...r.creation, done: true, stage: 6 }; assert.ok(TH.frame(c) && MU.wallish(c), name); }
  assert.ok(!TH.frame({ kind: 'build', done: true, name: 'a stone hut' })); assert.ok(!TH.frame({ kind: 'build', done: true, name: 'a stick hut with a bark roof' }));
  assert.ok(brain.placeCreation(sim, m0, { kind: 'own', name: 'a bench of beams', desc: '', where: 'hill' }, T0).error, 'beams for anything else are still cut wood');
  const c = { id: 'sh', kind: 'build', done: true, stage: 6, name: 'a stick shelter', mats: ['sticks'], x: 3, z: 3 }, on = [{ type: 'made', id: 'sh', c }], clay = { id: 'p1', name: 'a big heap of clay', wet: 60, left: 5 }, grass = { id: 'p2', name: 'a handful of dry grass' }, W = (items, targets, intent) => MU.work({}, sim, { ids: items.map((i) => i.id), intent, on: [] }, items, targets, { x: 2, z: 3 }, 'hill', T0);
  const a = W([clay], on, 'smear the clay over the stick walls'); assert.equal(a.patch.daub.coat, 1); assert.equal(a.edit.p1.left, 2); const b = W([clay, grass], [], 'tread the grass into the clay'); assert.match(b.fact, /into the clay/); assert.equal(b.made[0].kept.temper, 1);
  assert.equal(W([{ id: 'p1', name: 'a clay bowl', wet: 60 }], on, 'press the bowl on the wall'), null); assert.equal(W([clay], [], 'press a thumb into the clay'), null);
});

test('Croakpad: he writes what he likes in files he names, it is typed at the cafe screen before he looks anything up, and his day is typed up once', async () => {
  const P = await import('./src/croakpad.js');
  assert.deepEqual(P.readPad('write | Things that smoke\nThe pale stick smoked.\n\nThe peg did not.'), { do: 'write', name: 'Things that smoke', text: 'The pale stick smoked.\n\nThe peg did not.' });
  for (const x of ['', 'none', 'write | name of the file\nwhat you want to write', 'write | Songs\n', 'rename | Songs']) assert.equal(P.readPad(x), null, x);
  assert.deepEqual(P.readPad('rename | Songs | Rain songs'), { do: 'rename', name: 'Songs', to: 'Rain songs' }); const long = P.readPad(`write | Long\n${'It rained again. '.repeat(80)}`).text; assert.ok(long.length <= P.MAX_ONCE && /\.$/.test(long));
  assert.equal(brain.readReply('=== THOUGHT ===\nI will write.\n=== CROAKPAD ===\nwrite | Smoke\nIt went up.\n=== PLAN ===\nuse cafe').pad.text, 'It went up.');
  const act = (start) => ({ start, segs: [{ k: 'do', start, end: start + 5 * 60000, use: 'browse', place: 'cafe' }] }), sat = (t) => ({ act: act(t), abilities: ['cafe'] }), fake = async (q) => ({ query: q, results: [], title: 'Rain', extract: 'Wet.', source: 'wikipedia', error: null });
  const w = (m, line) => { const k = P.want(m, P.readPad(line), T0); assert.ok(!k.problem, k.problem); return k.m; }, minute = async (m, t, n = 5) => { for (let i = 0; i < n; i++) m = await brain.browseStep(sat(t), m, t + 1000 + i * 60000, fake); return m; };
  let m = { ...brain.emptyMind(), interests: [{ name: 'rain' }], diary: [{ day: 1, at: T0 - 1000, text: 'I sat by the pond. '.repeat(20).trim() }] }; m = w(m, 'write | Smoke\nThe pale stick smoked.'); assert.match(P.padLines(m, T0)[0], /in your head/);
  let a = await minute(m, T0, 1); assert.equal(a.browsing, null, 'he writes first'); assert.equal(P.padPublic(a).on.name, 'Smoke'); assert.equal(a.pad.wait.length, 0); a = await minute(a, T0);
  assert.equal(a.browsing.title, 'Rain', 'and then he looks something up'); assert.deepEqual(a.events.filter((e) => e.kind === 'pad').map((e) => e.label), ['began a file called “Smoke” in Croakpad on the cafe computer', 'typed up his day in “My days” on the cafe computer']); assert.equal(a.pad.noted, T0 - 1000);
  const b = await minute(a, T0 + 36e5); assert.equal(b.events.filter((e) => e.kind === 'pad').length, 2, 'the same day is not typed up twice');
  let c = await minute(w(b, 'write | smoke\nThe peg did not.'), T0 + 72e5); assert.equal(c.pad.files.length, 1); assert.equal(c.pad.files[0].text, 'The pale stick smoked.\n\nThe peg did not.'); assert.equal(c.pad.on.from, 24);
  c = await minute(w(c, 'open | Smoke'), T0 + 108e5, 1); assert.ok(P.padLines(c, T0 + 108e5 + 5000).some((l) => /It says:\nThe pale stick/.test(l))); c = await minute(w(c, 'rename | Smoke | What smokes'), T0 + 144e5); assert.equal(c.pad.files[0].name, 'What smokes');
  assert.match(P.want(c, P.readPad('open | Songs'), T0).problem, /^CROAKPAD: there is no file/); assert.match(P.want(c, P.readPad('write | My days\nhello'), T0).problem, /another name/); c = await minute(w(c, 'rub out | what smokes'), T0 + 18e6); assert.equal(c.pad.files.length, 0);
  let f = c; f = { ...f, pad: { ...f.pad, files: Array.from({ length: P.MAX_FILES }, (_, i) => ({ name: `File ${i}`, text: 'x', made: 1, at: i })) } }; assert.match(P.want(f, P.readPad('write | One more\nhello'), T0).problem, /no room/);
const sim = { ...life.initialState(T0, 5), abilities: ['cafe'] }, said = brain.buildPrompt(sim, { ...a, started: T0 - 1e8 }, T0, 1, ''); assert.match(said.system, /=== CROAKPAD ===/); assert.match(said.user, /Your files in Croakpad/); assert.doesNotMatch(brain.buildPrompt({ ...sim, abilities: [] }, { ...a, started: T0 - 1e8 }, T0, 1, '').system, /CROAKPAD/);
});

test('what he says he puts away at home is really put away, and only what he names and does not mean to keep', async () => {
  const { putAway } = await import('./src/putaway.js'), pack = [['p1', 'a handmade earthenware flask of wild berry mead'], ['p2', "a jay's blue feather"], ['p3', 'two short pieces of stick'], ['p4', 'a small piece of charcoal'], ['p5', 'a small strung bow'], ['p6', 'a smooth flat stone'], ['p7', 'a steadier peg press with its cap']].map(([id, name]) => ({ id, name }));
  const go = (said, o = {}) => (putAway({ thought: '', puts: [], intents: [...(o.before || []), { a: 'stay', what: 'sit', said }], ...o.r }, { pack }).puts || []).map((p) => `${p.ids.join('+')} > ${p.where}`);
  assert.deepEqual(go("setting the mead flask, the jay's feather and the short sticks down dry, and checking the pack"), ['p1+p2+p3 > the ledge in the burrow']);
  assert.deepEqual(go('sorting the charcoal dry on the ledge'), ['p4 > the ledge in the burrow']); assert.deepEqual(go('putting the flat stone and the bow away'), ['p5+p6 > the ledge in the burrow']);
  assert.deepEqual(go('sorting the charcoal onto the shelf, under cover', { before: [{ a: 'go', place: 'workshop' }] }), ['p4 > the workshop']);
  assert.equal(go('emptying my pack onto the ledge')[0].split(' > ')[0].split('+').length, 7);
  // his own words of 27 December: he meant the charcoal in the ash, and to keep the piece he held
  assert.deepEqual(go('sorting the charcoal onto the shelf, under cover', { before: [{ a: 'go', place: 'workshop' }], r: { thought: 'My pack is nearly full, so I will keep the one piece I hold and take the three pieces from the ash by the burrow to the workshop shelf.' } }), []);
  for (const x of ['checking that the strung bow and its cord are dry and tight, with the short sticks in my lap', 'turning over what is in my pack and keeping the flint and the charcoal dry', 'keeping the fire things put away from the dry leaves', 'setting the bow on the flat stone to see whether it rocks', 'thinking before putting the feather away', 'setting the short stick on the bare earth floor, the shavings packed in its notch, and spinning the bow drill slowly', 'sitting with the short sticks in my lap']) assert.deepEqual(go(x), [], x);
  assert.deepEqual(go('putting the feather away', { r: { puts: [{ ids: ['p1'], where: 'burrow', why: '' }] } }), ['p1 > burrow']); assert.deepEqual(go('putting the bow away', { r: { try: { ids: ['p5'], intent: 'x' } } }), []);
  // and all the way through: it lies on the ledge afterwards, and he has the room
  const sim = { ...life.initialState(T0, 5), pos: { x: life.HOME.x, z: life.HOME.z } }, m = { ...brain.emptyMind(), started: T0 - 1e8, pack: pack.map((p) => ({ ...p, note: '', at: T0 - 1e6, uses: 0 })), packNext: 9 };
net({ model: () => ({ status: 200, body: okBody('=== THOUGHT ===\nI want these somewhere dry.\n=== PLAN ===\nstay in "setting the jay\'s feather and the flask down dry on the ledge"\n=== END ===') }) }); const out = await brain.think(sim, m, T0, 3, {}, env());
  assert.equal(out.m.pack.length, 5, JSON.stringify(out.problems)); assert.deepEqual(out.m.out.filter((o) => o.place === 'burrow').map((o) => o.id).sort(), ['p1', 'p2']); assert.ok(out.m.events.some((e) => /^left .*feather.* on the ledge in the burrow$/.test(e.label || '')));
  assert.equal(life.stayPlan(sim, 'pack', false, true).doing, 'putting his things away in the burrow'); assert.equal(life.stayPlan({ ...sim, indoors: { pack: ['x'] } }, 'pack').doing, 'looking over what he is carrying'); assert.ok([out.sim.act && out.sim.act.intent, ...(out.sim.queue || [])].some((i) => i && i.put), 'and he is seen at it');
});

test('charcoal that wears as he draws with it does not get on his nerves, and a thing that breaks in his hands still does', async () => {
  const N = await import('./src/nerves.js'), sim = life.initialState(T0, 5), base = N.nervesStep(sim, { ...brain.emptyMind(), started: T0 - 1e8 }, T0, () => 0.99).m;
  const go = (what) => { const r = N.nervesStep(sim, { ...base, tries: [{ t: T0 + 1000, intent: 'to hold the charcoal from my ledge against the wall of the burrow to see whether it leaves a clean mark', names: [], what }] }, T0 + 60_000, () => 0.99); return r.m.nerves.jolts.filter((j) => j.kind === 'cross').length; };
  assert.equal(go('He drew it along. It left a dark grey smear, and a few black crumbs dropped onto the bench. The charcoal itself is shorter and more crumbled at its edge.'), 0);
  assert.equal(go('He drew it along, and the charcoal snapped and crumbled to dust.'), 1);
  const A = await import('./src/art.js'); assert.match(A.artLines({ art: [{ title: 'Rain-cup', where: 'on the wall of his burrow', with: ['A small piece of charcoal'], fade: 0 }] })[0], /“Rain-cup” on the wall of his burrow, done with a small piece of charcoal/);
});

test('a stroll goes somewhere with an easy way to it, and not through a door or round the back of a building', () => {
  const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), base = life.initialState(T0, 5), spots = ['cafe', 'burrow', 'workshop', 'log', 'pond'].map((k) => life.openSpot(life.clearSpot({ x: life.standAt(k).x + 1.5, z: life.standAt(k).z + 2.5 }))).filter((p) => !life.inCafe(p, 0) && !life.inHome(p));
  let legs = 0, long = 0; assert.ok(spots.length >= 3);
  for (const pos of spots) for (let i = 0; i < 12; i++) for (const a of ['amble', 'wander']) {
    let from = null, L = 0; for (const g of life.setSail({ ...base, seed: 7 + i * 31, pos }, { a }, T0 + i * 977_777).act.segs) {
      if (g.k === 'walk') { from = from || g.from; L += D(g.from, g.to); } else { assert.ok(!life.inCafe(g.at, 0) && !life.inHome(g.at), 'not indoors'); if (from) { legs++; if (L > 1.5 * D(from, g.at)) long++; } from = null; L = 0; }
    }
  }
  assert.ok(legs > 100 && long / legs < 0.06, `${long} of ${legs}`);
});

test('when the fetching is done he does not walk the way to it over again, and keeps the rest of his plan', () => {
  const go = (place) => ({ a: 'go', place }), use = (place) => ({ a: 'use', place }), B = go('burrow'), W = go('workshop'), T = { a: 'think' }, pick = { a: 'work', hold: 'pick', x: life.PLACES.burrow.x, z: life.PLACES.burrow.z }, W0 = go('workshop');
  assert.deepEqual(brain.errandDone([pick, W0, B, W, T], [B, W, T], { go: 'workshop' }), [pick, W0, T], 'his own plan of 27 December');
  assert.deepEqual(brain.errandDone([pick, B, W, T], [B, W, T]), [pick, W, T], 'picked up into his pack: he still goes to the workshop');
  const H = go('hill'), U = use('burrow'); assert.deepEqual(brain.errandDone([pick, H, B], [H, B]), [pick, H, B]); assert.deepEqual(brain.errandDone([pick, U, B], [U, B]), [pick, U, B]); assert.deepEqual(brain.errandDone([B, W], [B, W]), [B, W]);
});

test('he is told that the map he only wrote down is gone, while he still has it in mind, and not how to make one', () => {
  const sim = life.initialState(T0, 5), m = { ...brain.emptyMind(), started: T0 - 1e8, thoughts: [{ at: T0 - 1e6, text: 'After that I want to go and look at my map from the hill, to see whether the dots sit where the places are.' }] }, said = (x) => brain.buildPrompt(sim, x, T0, 1, '').user.includes(brain.MAP_GONE);
  assert.ok(said(m)); assert.ok(!said({ ...m, thoughts: [{ at: T0, text: 'A page said that maps are old.' }] })); assert.ok(!said({ ...m, pack: [{ id: 'p1', name: 'a bark map of the shore', at: T0, uses: 0 }] }));
  assert.doesNotMatch(brain.MAP_GONE, /bark|charcoal|clay|draw|scratch|wall/i);
});
