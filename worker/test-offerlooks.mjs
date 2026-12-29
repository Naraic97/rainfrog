// What is left at the shrine looks like what it is called, also before its own drawing is there, and a lump of flint is always the hand-made one with the chalk on it
import test from 'node:test';
import assert from 'node:assert/strict';
import { kindOf } from '../docs/drawn.js';
import { guessOf, shapeOf } from '../docs/shaped.js';
import { flakeBack } from './src/flakeback.js';
import { sizeOf, isPiece, wearOf } from './src/flint.js';
import { addOffer } from './src/shelf.js';
const form = (n) => guessOf(n).form;
test('a lump of flint in any words is the drawing of a lump of flint, and things made of it are not', () => {
  for (const n of ['a fist-sized lump of good-quality dark flint.', 'a fist-sized lump of good-quality dark flint', 'a lump of flint', 'a nodule of flint', 'a big chunk of black flint', 'a flint cobble with a chalky crust', 'a flint nodule']) assert.equal(kindOf(n), 'found:flint', n);
  for (const n of ['a sharp flint flake', 'a flint knife', 'a spear with a piece of flint', 'a pinch of flint chips', 'a piece of string and flint', 'a piece of wood with flint']) assert.notEqual(kindOf(n), 'found:flint', n);
});
test('while it waits for its drawing it is the right kind of thing, or done up in cloth, and never a round lump of the stuff', () => {
  const is = { 'a sharp obsidian blade': 'blade', 'a whetstone': 'bar', 'a jar of honey': 'fulljar', 'a small iron axe head': 'axehead', 'a bundle of dry birch bark': 'scroll', 'a pine log': 'log', 'a deer antler': 'antler', 'a length of rope': 'coil', 'a chunk of quartz crystal': 'chunk', 'a mirror': 'lens', 'a stone axe': 'club', 'a loaf of bread': 'baked', 'a bread roll': 'baked', 'a smooth river stone': 'ball', 'a steel tap': 'wrapped', 'a wooden piano': 'wrapped' };
  for (const [n, f] of Object.entries(is)) assert.equal(form(n), f, n);
  for (const n of ['a sharp stone lashed to a stick', 'a flint axe', 'a flint adze', 'an axe with a stone head']) { assert.equal(form(n), 'club', n); assert.equal(guessOf(n).word, 'axe', n); } assert.equal(form('a flint hand axe'), 'biface'); assert.equal(guessOf('a flint knife').stuff, 'flint');
  assert.equal(guessOf('a pair of antlers').count, 2); assert.equal(form('a pair of scissors'), 'wrapped');
  assert.equal(guessOf('a clay pot with a lid').lid, 1); assert.equal(guessOf('a clay pot').lid, undefined);
  assert.deepEqual(shapeOf('a lump of clay.'), shapeOf('a lump of clay'));
});
test('a full stop at the end of a name is left off', () => {
  assert.equal(addOffer({ items: [], nextId: 1 }, 'A lump of flint.', 'x', 5).item.name, 'A lump of flint'); assert.equal(addOffer({ items: [], nextId: 1 }, 'something odd...', '', 5).item.name, 'something odd...');
});
test('his flake is his again once, half worn, and nothing else is touched', () => {
  const p = (o) => ({ id: 'p21', at: 1798557849997, chips: 3, name: 'a pinch of flint chips', wet: 15, ...o }), other = p({ id: 'p81', at: 1798556771267 }), m = { pack: [other, p()], workshop: { items: [{ id: 'o1', name: 'a lump.' }, { id: 'o2', name: 'a b' }] } };
  const o = flakeBack(m); assert.equal(o.pack[0], other); const f = o.pack[1]; assert.equal(f.name, 'a sharp flint flake'); assert.ok(isPiece(f)); assert.equal(f.chips, undefined); assert.ok(sizeOf(f) > 0.3); assert.equal(wearOf(f), 0.5); assert.equal(f.wet, 15); assert.equal(o.workshop.items[0].name, 'a lump');
  assert.equal(flakeBack(o), o); assert.deepEqual(flakeBack({ ...o, flakeBack1: 0, pack: [p({ chips: 2, at: 9 })] }).pack[0].chips, 2);
});
