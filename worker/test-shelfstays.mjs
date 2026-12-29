// What he puts on a shelf stays there, whatever the last word of its name is. Only what is truly big stands outside.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as J from './src/joined.js';
const T = 1798556576025, shelf = (...names) => ({ out: [], creations: [], pack: [], workshop: { nextId: 200, history: [], items: names.map((name, k) => ({ id: `o${k + 1}`, name, where: k % 2 ? 'bench' : 'shelf', at: T, looked: 0, ignored: 0, wet: 45 })) } });
test('a thing named after the tree, log or boulder it came from stays on the shelf', () => {
  const m = shelf('a hard grey hoof off a dead tree', 'a strip of bark from a log', 'a curl of birch bark off a fallen tree', 'moss from the old log', 'a chip of a boulder', 'a peg for the bench', 'a pinch of dust under the workbench', 'a stone shaped like a hut', 'a pebble found by the old log');
  assert.equal(J.setOutside(m, T), m); const j = J.joinStep(m, T); assert.deepEqual(j.workshop.items.map((i) => [i.id, i.where]), m.workshop.items.map((i) => [i.id, i.where])); assert.equal((j.out || []).length, 0);
});
test('what is truly too big for a shelf still stands outside', () => {
  for (const name of ['a hollow log', 'a small dead tree', 'a rain stone shelter', 'a boulder', 'a flat stone roof propped on two pebbles', 'a boulder from the beach']) { const o = J.setOutside(shelf(name), T); assert.equal(o.workshop.items.length, 0, name); assert.equal(o.out.length, 1, name); }
});
