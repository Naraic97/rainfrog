// What he puts on a shelf stays there, whatever the last word of its name is. Only what is truly big stands outside.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as J from './src/joined.js';
const T = 1798556576025, shelf = (...names) => ({ out: [], creations: [], pack: [], workshop: { nextId: 200, history: [], items: names.map((name, k) => ({ id: `o${k + 1}`, name, where: k % 2 ? 'bench' : 'shelf', at: T, looked: 0, ignored: 0, wet: 45 })) } });
test('a thing named after the tree, log or boulder it came from stays on the shelf', () => {
  const m = shelf('a hard grey hoof off a dead tree', 'a strip of bark from a log', 'a curl of birch bark off a fallen tree', 'moss from the old log', 'a chip of a boulder', 'a peg for the bench', 'a pinch of dust under the workbench', 'a stone shaped like a hut', 'a pebble found by the old log');
  assert.equal(J.setOutside(m, T), m); const j = J.joinStep(m, T); assert.deepEqual(j.workshop.items.map((i) => [i.id, i.where]), m.workshop.items.map((i) => [i.id, i.where])); assert.equal((j.out || []).length, 0);
});
test('what was thrown out by the old rule is on the shelf again, as dry as it was, and stays; a log or a thing he laid there himself is left', () => {
  const lay = (o) => ({ x: 14.4, z: 2.4, y: 0, place: 'log', at2: 'by the old log', leftAt: T, ...o }), m = { ...shelf('a small stone'), out: [lay({ id: 'o135', name: 'a hard grey hoof off a dead tree', wet: 44.6, peak: 100, src: { by: 'quill', at: 5 }, seen: { key: 'dry', text: 'standing where you left it', at: T } }), lay({ id: 'p5', name: 'a hollow log', seen: { key: 'dry', text: 'standing where you left it', at: T } }), lay({ id: 'p6', name: 'a pine cone', seen: { key: 'dry', text: 'dry', at: T } })] };
  let o = J.joinStep(m, T + 60000); const h = o.workshop.items.find((i) => /hoof/.test(i.name)); assert.equal(h.where, 'shelf'); assert.equal(h.wet, 44.6); assert.equal(h.peak, 100); assert.deepEqual(h.src, { by: 'quill', at: 5 }); assert.equal(h.x, undefined); assert.deepEqual(o.out.map((i) => i.id), ['p5', 'p6']);
  for (let k = 2; k < 6; k++) o = J.joinStep(o, T + k * 60000); assert.equal(o.workshop.items.filter((i) => /hoof/.test(i.name)).length, 1); assert.equal(o.out.length, 2);
});
test('what is truly too big for a shelf still stands outside', () => {
  for (const name of ['a hollow log', 'a small dead tree', 'a rain stone shelter', 'a boulder', 'a flat stone roof propped on two pebbles', 'a boulder from the beach']) { const o = J.setOutside(shelf(name), T); assert.equal(o.workshop.items.length, 0, name); assert.equal(o.out.length, 1, name); }
});
