// Flies buzzing above the bug patch. They are only drawn here; which fly it hunts and whether the snap lands comes from life.js (huntAt).
// When it hunts, the fly it is after drifts in to where its tongue will reach, and is gone if it is caught.
import { FLIES, flyAt } from './life.js?v=20261221zzzzzzzzo';

const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

export function makeFlies(THREE, scene) {
  const bodyG = new THREE.SphereGeometry(0.035, 8, 6);
  const wingG = new THREE.CircleGeometry(0.055, 8);
  const bodyM = new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.6 });
  const wingM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const flies = [];
  for (let i = 0; i < FLIES; i++) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(bodyG, bodyM);
    b.scale.set(1, 0.8, 1.6);
    g.add(b);
    const wings = [-1, 1].map((s) => { const w = new THREE.Mesh(wingG, wingM); w.position.set(s * 0.03, 0.03, 0); w.rotation.x = Math.PI / 2; g.add(w); return { w, s }; });
    scene.add(g);
    flies.push({ g, wings, vis: 1 });
  }
  const strike = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  return {
    // now in ms, t in seconds of animation, p the frog's pose, frog the model
    update(now, t, p, frog) {
      const ts = now / 1000;
      const hunt = p.use === 'feed' ? p.hunt : null;
      if (hunt) frog.strikePoint(strike);
      for (let i = 0; i < FLIES; i++) {
        const f = flies[i];
        const base = flyAt(i, ts);
        let x = base.x, y = base.y, z = base.z, want = 1;
        if (hunt && hunt.fly === i) {
          const u = hunt.u;
          if (hunt.stage === 'stalk') {
            const w = smooth(0.15, 0.55, u);
            x += (strike.x - x) * w; y += (strike.y - y) * w; z += (strike.z - z) * w;
          } else if (hunt.stage === 'snap') {
            const v = (u - 0.55) / 0.13;
            if (hunt.hit) { x = strike.x; y = strike.y; z = strike.z; if (v > 0.42) want = 0; }
            else { const w = 1 - smooth(0.4, 0.9, v); x += (strike.x - x) * w; y += (strike.y - y) * w; z += (strike.z - z) * w; }
          } else if (hunt.hit) { x = strike.x; y = strike.y; z = strike.z; want = 0; }
        }
        f.vis += (want - f.vis) * (want ? 0.08 : 0.6);
        f.g.visible = f.vis > 0.05;
        f.g.scale.setScalar(Math.max(0.01, f.vis));
        const nb = flyAt(i, ts + 0.05);
        ahead.set(nb.x, nb.y, nb.z);
        f.g.position.set(x, y, z);
        if (!(hunt && hunt.fly === i && hunt.stage !== 'rest')) f.g.lookAt(ahead);
        const flap = Math.sin(t * 70 + i * 2) * 0.9;
        for (const wing of f.wings) wing.w.rotation.z = wing.s * (0.3 + flap);
        // a little buzzing wobble
        f.g.position.y += Math.sin(t * 23 + i) * 0.012;
      }
    },
  };
}
