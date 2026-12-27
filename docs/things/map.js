import { PLACES } from '../life.js?v=20261221zzzzzzzzzzzv';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzv';

export default function (ctx) {
  const { THREE, scene, onFrame } = ctx;
  // a small table map of the island, on a post by the burrow. Its centre is the middle of the island; each dot is a place, drawn to scale.
  const b = PLACES.burrow || { x: 0, z: 0 };
  const bx = b.x + 2.6, bz = b.z;
  const K = 2 / 28;

  const g = new THREE.Group();
  g.position.set(bx, heightAt(bx, bz), bz);
  scene.add(g);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 0.9, 6),
    new THREE.MeshStandardMaterial({ color: 0x6b5a44, roughness: 1 })
  );
  post.position.y = 0.45;
  g.add(post);

  const board = new THREE.Mesh(
    new THREE.CircleGeometry(2, 40),
    new THREE.MeshStandardMaterial({ color: 0xb8a88a, roughness: 1, side: THREE.DoubleSide })
  );
  board.rotation.x = -Math.PI / 2;
  board.position.y = 0.92;
  g.add(board);

  for (const [name, p] of Object.entries(PLACES)) {
    if (!p || typeof p.x !== 'number' || typeof p.z !== 'number') continue;
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x4f7a5a, roughness: 0.8 })
    );
    dot.position.set(p.x * K, 0.98, p.z * K);
    dot.name = name;
    g.add(dot);
  }

  // my own dot, moved to wherever I am
  const me = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xc0523a, roughness: 0.6 })
  );
  me.position.y = 1.0;
  g.add(me);

  onFrame(() => {
    const pose = ctx.getPose && ctx.getPose();
    if (pose && typeof pose.x === 'number' && typeof pose.z === 'number') {
      me.position.set(pose.x * K, 1.0, pose.z * K);
    }
  });
}
