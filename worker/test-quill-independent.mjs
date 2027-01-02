import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from './src/quilllearn.js';
import * as H from './src/quillhome.js';
import { dug } from './src/quilldoes.js';

const NOW = 1000;
const ready = () => ({ paws: { press: { n: 3, ok: 2, at: NOW } } });
const frog = { crafted: { house: 1, flake: 1, cord: 1, carve: 1, knot: 1 } };

test('material observations do not depend on Mizzle or a linear ladder', () => {
  for (const [material, way] of [['leaves', 'fold'], ['sticks', 'gnaw'], ['ivy', 'tie']]) {
    const q = ready(), before = structuredClone(q);
    const a = P.notices(q, {}, 'press', [material], NOW, () => 0.1);
    assert.deepEqual(a, P.notices(q, frog, 'press', [material], NOW, () => 0.1));
    assert.deepEqual(Object.keys(a.q.paws).sort(), ['press', way].sort());
    assert.deepEqual(a.q.paws[way], { n: 0, ok: 0, at: NOW });
    assert.ok(P.mayTry(a.q, way)); assert.ok(!P.knows(a.q, way));
    assert.deepEqual(q, before, 'a discovery is an immutable update');
  }
  assert.equal(P.notices({}, frog, 'press', ['grass'], NOW, () => 0), null);
  assert.equal(P.notices(ready(), frog, 'press', ['stone'], NOW, () => 0), null);
  assert.equal(P.notices(ready(), {}, 'press', ['grass'], NOW, () => 0.99), null);
  const noticed = P.notices(ready(), {}, 'press', ['ivy'], NOW, () => 0);
  assert.equal(P.notices(noticed.q, {}, 'press', ['ivy'], NOW + 1, () => 0), null);
  assert.ok(P.knows(P.practised(P.practised(noticed.q, 'tie', true, NOW), 'tie', true, NOW), 'tie'));
});

test('stick-assisted digging is independently earned, and impossible ground cannot teach it', () => {
  const explore = (q, world, roll, where = 'wood', frost = false) =>
    dug({ ...q, holes: {} }, where, 'dig with a stick', { m: world, now: NOW, rnd: () => roll, frost });
  let q = {};
  for (let i = 0; i < 4; i++) {
    const a = explore(q, {}, 0), b = explore(q, frog, 0);
    assert.deepEqual(a, b);
    assert.equal(a.sc.held, undefined); q = a.q;
  }
  const poor = explore(q, {}, 0.99), good = explore(q, {}, 0);
  assert.equal(poor.sc.held, 'slips'); assert.equal(good.sc.held, 'digs');
  assert.equal(good.q.holes.wood, 2); assert.equal(good.q.paws.stick.ok, 1);
  assert.equal(explore(q, {}, 0, 'wood', true).q.paws.stick.n, 4);
  for (const place of ['pond', 'marsh', 'shore', 'ridge']) assert.equal(explore(q, {}, 0, place).q.paws.stick.n, 4);
});

test('building progression uses Quill’s own propping and tying practice', () => {
  let q = { den: 2, paws: { prop: { n: 3, ok: 0, at: NOW } }, built: [
    { kind: 'log', use: 'log', side: 'back', n: 1, how: '' },
    { kind: 'sticks', use: 'sticks', side: 'over', n: 2, how: '' },
  ] };
  const build = (q, at, raised = false) => H.work({ ...q, idea: H.readIdea('sticks | over | lid') }, at, { raises: raised }, () => 0);
  for (let i = 0; i < 5; i++) q = build(q, NOW + i).q;
  assert.equal(q.built.find((b) => b.kind === 'sticks').n, 3);
  assert.ok(!P.raises(q, frog), 'a Mizzle shelter is not a substitute for Quill tying');
  q = { ...q, paws: { ...q.paws, tie: { n: 4, ok: 2, at: NOW } } };
  assert.ok(P.raises(q, {})); assert.ok(P.raises(q, frog));
  const roof = build(q, NOW + 6, P.raises(q));
  assert.ok(roof.q.built.some((b) => b.side === 'over' && b.up));
});
