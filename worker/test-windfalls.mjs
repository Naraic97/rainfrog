import test from 'node:test';
import assert from 'node:assert/strict';
import { windfalls, gatheredWoods } from '../docs/windfalls.js';
import { windfallSource } from '../docs/trees.js';
import { take, leftOf, stockPublic, stockStep } from './src/stock.js';
import { fewer, ofTree } from './src/sticks.js';

test('gathering removes whole visible branches and preserves the wood in a bundle', () => {
  const sources = new Map();
  for (const [place, pieces] of Object.entries(windfalls())) {
    if (place === 'blackshore') {
      assert.deepEqual(gatheredWoods(place,10,1), []);
      continue;
    }
    let m = { stockAt:1, weather:{windKmh:40} };
    assert.equal(leftOf(m,place,'sticks').n,pieces.length);
    for (let n = pieces.length, turn = 0; n > 0; turn++) {
      const ask = [1,3,8][turn%3];
      const woods = gatheredWoods(place,n,ask);
      const t = take(m,place,'sticks',ask,1);
      assert.equal(t.got,woods.length);
      assert.ok(t.got > 0);
      for (const kind of woods) {
        const tree = pieces[--n].tree;
        assert.equal(kind,tree.kind);
        assert.equal(ofTree(kind).wood,kind);
        if (!sources.has(tree.id)) sources.set(tree.id,windfallSource(tree));
        assert.equal(sources.get(tree.id)(n).length,4);
      }
      if (woods.length > 1) assert.equal(fewer({n:woods.length,woods,loose:true},woods.length-1).wood,woods[0]);
      m = t.m;
      assert.equal(Math.round(stockPublic(m)[place].sticks.share*pieces.length),n);
    }
    for (let h=1; h<=21; h++) m = stockStep(m,place,1+h*3600000);
    assert.equal(leftOf(m,place,'sticks').left,pieces.length);
  }
});

test('a fraction of a returning stick cannot enter the pack', () => {
  const m = {stock:{'wood/sticks':{left:1.75}}};
  const t = take(m,'wood','sticks',8,1);
  assert.equal(t.got,1);
  assert.equal(leftOf(t.m,'wood','sticks').left,0.75);
  assert.equal(stockPublic(t.m).wood.sticks.share,0);
});
