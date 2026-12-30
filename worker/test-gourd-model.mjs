// A washed-up intact gourd has a closed shell and a real curved stem, even if its saved drawing was a bowl.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../docs/vendor/three.min.js';
import { kindOf } from '../docs/drawn.js';
import { buildModel } from '../docs/shapes.js';

test('only intact gourds use the dedicated natural shell', () => {
  for (const n of ['A round hollow gourd', 'a dried gourd', 'a whole bottle gourd', 'a dried gourd with loose seeds inside']) assert.equal(kindOf(n), 'found:gourd', n);
  for (const n of ['a gourd bowl', 'a cut gourd', 'a gourd rattle', 'a gourd water bottle', 'a carved gourd', 'a gourd with a hole', 'a heap of gourd seeds']) assert.notEqual(kindOf(n), 'found:gourd', n);
});

test('whole gourd overrides the old generic parts in the shared model renderer', () => {
  const model = { parts: [{ shape: 'bowl', size: [0.7, 0.6, 0.4], pos: [0, 0.3, 0], color: '#a66d3e' }] };
  for (const old of [model, null]) {
    const g = buildModel(THREE, old, 1, 'A round hollow gourd');
    const meshes = []; g.traverse(o => { if (o.isMesh) meshes.push(o); });
    assert.equal(meshes.length, 3);
    assert.deepEqual(meshes.map(m => m.geometry.type), ['LatheGeometry', 'TubeGeometry', 'CircleGeometry']);
    assert.ok(meshes[0].geometry.attributes.color);
    const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    assert.ok(size.x > 0.75 && size.y > size.x && size.y <= 1.001);
    for (const mesh of meshes) assert.ok(Array.from(mesh.geometry.attributes.position.array).every(Number.isFinite));
  }
});
