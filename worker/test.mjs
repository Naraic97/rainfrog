// Run with: node --test worker/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import worker, { Frog } from './src/index.js';

const T0 = Date.UTC(2026, 11, 18, 13, 0, 0); // midday UTC, awake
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
  let sim = life.initialState(T0);
  sim.queue = [{ a: 'use', place: 'bugpatch' }];
  let m = brain.emptyMind();
  ({ sim, m } = brain.tick(sim, m, T0 + 20 * 60000, 3));
  assert.ok(m.events.length > 0);
  assert.ok(sim.needs.belly > 80 - 5, 'it ate');
  assert.deepEqual(sim.abilities, ['cafe']);
  for (let i = 0; i < 30; i++) ({ sim, m } = brain.tick(sim, m, sim.t + 3 * 3600000, 3));
  assert.ok(m.events.length <= 120);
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
  const s2 = brain.tick(life.initialState(asleep - 2 * 3600000), m, asleep, 0).sim;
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
  assert.equal(calls.model.length, 0, 'a plan with plenty of steps left means no model call');
  assert.ok(await storage.get('sim'));
});

test('a step with an empty plan asks the model and applies its plan', async () => {
  net({ files: { 'memory/state.json': { wakes: 3 } }, model: () => ({ status: 200, body: okBody(reply('Go on.', 'use hill\nthink "view"')) }) });
  const { frog, storage } = makeFrog();
  await storage.put('sim', { ...life.initialState(T0 - 60000, 1337, ['cafe']), queue: [] });
  await storage.put('mind', brain.emptyMind());
  const r = await frog.step();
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
  const sim = brain.tick(life.initialState(asleep - 7200000), brain.emptyMind(), asleep, 0).sim;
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
