// The small live things: what is at the bug patch, and what has turned up somewhere else for a while. They are only
// drawn here; what there is and where, which one he hunts and whether the snap lands comes from life.js (bugsAt, bugsOut, huntAt). When he hunts, the one he is after drifts in, or climbs a
// stem, to where his tongue will reach, and is gone if it is caught.
import { FLIES, BUGS, PLACES, standAt, flyAt, crawlAt } from './life.js?v=20261221zzzzzzzzzzzzt';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';

const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const CROWD = 60;
// the clover lies a little above the bare ground, and whatever goes about on it has to stand on it
const footing = (x, z) => heightAt(x, z) + 0.034 * (1 - smooth(1.5, 1.75, Math.hypot(x - PLACES.bugpatch.x, z - PLACES.bugpatch.z)));
// the smallest are drawn bigger than they are, or nobody would see them
const BIG = { ants: 1.35, woodlice: 1.4, worms: 1.5, specks: 2.2 };

export function makeFlies(THREE, scene) {
  const ball = new THREE.SphereGeometry(0.035, 8, 6), wingG = new THREE.CircleGeometry(0.055, 8), std = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
  const wingM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }), mothM = std(0xc9b999, 1); mothM.side = THREE.DoubleSide;
  const M = { flies: std(0x1d1d1d), ants: std(0x2a1712, 0.4), beetles: std(0x23252b, 0.25), crickets: std(0x7d6a3a), moths: std(0x9c8b6c, 1), grubs: std(0xeadfc4, 0.5), woodlice: std(0x74787f, 0.5), worms: std(0xb5736a, 0.4), specks: std(0xc3c9cd), swarm: std(0x2a1712, 0.4) }, dark = std(0x3a2a20);
  // the parts of each sort: [x, y, z, how wide, how high, how long], its nose toward +z
  const PARTS = {
    flies: [[0, 0, 0, 1, 0.8, 1.6]], moths: [[0, 0, 0, 0.9, 0.9, 2]], swarm: [[0, 0, 0.035, 0.6, 0.6, 0.8], [0, 0, -0.03, 0.75, 0.75, 1.3]],
    ants: [[0, 0.02, 0.05, 0.62, 0.55, 0.65], [0, 0.02, 0, 0.45, 0.42, 0.7], [0, 0.025, -0.06, 0.75, 0.68, 1.05]], beetles: [[0, 0.03, -0.01, 1.35, 0.95, 1.8], [0, 0.025, 0.07, 0.8, 0.6, 0.6]],
    crickets: [[0, 0.045, 0, 0.8, 0.85, 2.1], [0, 0.05, 0.085, 0.75, 0.8, 0.7]], grubs: Array.from({ length: 5 }, (_, k) => [Math.sin(k * 0.75) * 0.045, 0.03, (k - 2) * 0.038, 1.05, 0.95, 0.85]),
    woodlice: Array.from({ length: 5 }, (_, k) => [0, 0.018, (k - 2) * 0.026, 1.3 - Math.abs(k - 2) * 0.2, 0.85 - Math.abs(k - 2) * 0.12, 0.6]), worms: Array.from({ length: 9 }, (_, k) => [0, 0.016, (k - 4) * 0.034, 0.5, 0.45, 0.75]), specks: [[0, 0.012, 0, 0.35, 0.32, 0.55]],
  };
  function dress(f, kind) {
    f.g.clear(); f.kind = kind; f.parts = PARTS[kind].map(([x, y, z, a, b, c]) => { const o = new THREE.Mesh(ball, M[kind]); o.position.set(x, y, z); o.scale.set(a, b, c); f.g.add(o); return o; });
    if (kind === 'grubs' || kind === 'crickets') { const h = new THREE.Mesh(ball, dark); h.scale.setScalar(kind === 'grubs' ? 0.7 : 0.25); h.position.set(kind === 'grubs' ? Math.sin(3) * 0.045 + 0.02 : 0.02, kind === 'grubs' ? 0.03 : 0.065, kind === 'grubs' ? 0.105 : 0.1); f.g.add(h); }
    if (kind === 'crickets') for (const s of [-1, 1]) { const leg = new THREE.Mesh(ball, M.crickets); leg.scale.set(0.28, 0.3, 1.9); leg.position.set(s * 0.045, 0.07, -0.05); leg.rotation.x = 0.7; f.g.add(leg); }
    f.wings = BUGS[kind].air ? [-1, 1].map((s) => { const w = new THREE.Mesh(wingG, kind === 'moths' ? mothM : wingM), k = kind === 'moths' ? 1.5 : 1; w.scale.set(k, k, k); w.position.set(s * 0.03 * k, 0.03, 0); w.rotation.x = Math.PI / 2; f.g.add(w); return { w, s }; }) : [];
  }
  // six of one sort, about one spot
  function some() {
  const flies = [];
  for (let i = 0; i < FLIES; i++) { const g = new THREE.Group(); scene.add(g); const f = { g, wings: [], vis: 1 }; dress(f, 'flies'); flies.push(f); }
  // the stem that one of the crawling ones is after when his tongue gets to it
  const stemG = new THREE.CylinderGeometry(0.008, 0.016, 1, 5); stemG.translate(0, 0.5, 0); const stem = new THREE.Mesh(stemG, std(0x6f8a45, 1)); stem.visible = false; scene.add(stem);
  // the swarm: too many to be drawn one by one
  const crowd = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.028, 0), new THREE.MeshBasicMaterial({ color: 0x4a3a34, transparent: true, opacity: 0.85 }), CROWD), mat = new THREE.Matrix4(); crowd.frustumCulled = false; crowd.visible = false; scene.add(crowd);
  const strike = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  let held = null;
  // kind and c: which sort and where, or null when there is nothing. hunt: how his hunt stands, if it is these he is after
  return (now, t, frog, kind, c, hunt) => {
      if (!kind) { stem.visible = crowd.visible = false; for (const f of flies) { f.g.visible = false; f.vis = 0; } return; }
      const ts = now / 1000, air = !!BUGS[kind].air, rise = Math.max(0, heightAt(c.x, c.z)); // on a slope they fly higher
      if (hunt && (air || hunt.stage === 'stalk' || held !== hunt.k)) { // a stem stays where it grows while he lunges at it, and stands a little way off from his chin
        frog.strikePoint(strike); held = hunt.k;
        if (!air) { const b = frog.group.position, dx = strike.x - b.x, dz = strike.z - b.z, d = Math.hypot(dx, dz) || 1; strike.x += (dx / d) * 0.32; strike.z += (dz / d) * 0.32; strike.y -= 0.2; }
      }
      stem.visible = !!hunt && !air && hunt.stage !== 'rest'; if (stem.visible) { const y = heightAt(strike.x, strike.z); stem.position.set(strike.x, y, strike.z); stem.scale.y = Math.max(0.1, strike.y - y + 0.12); }
      crowd.visible = kind === 'swarm';
      if (crowd.visible) { const y0 = heightAt(c.x, c.z); for (let i = 0; i < CROWD; i++) { const u = (ts * (0.05 + (i % 7) * 0.006) + i * 0.618) % 1, a = i * 2.4 + ts * 0.4 * (i % 2 ? 1 : -1), r = 0.25 + (i % 9) * 0.13 + u * 1.3; mat.makeTranslation(c.x + Math.cos(a) * r, y0 + 0.05 + u * 4.2 + Math.sin(ts * 5 + i) * 0.05, c.z + Math.sin(a) * r); crowd.setMatrixAt(i, mat); } crowd.instanceMatrix.needsUpdate = true; }
      for (let i = 0; i < FLIES; i++) {
        const f = flies[i], mine = !!hunt && hunt.fly === i;
        if (f.kind !== kind) dress(f, kind);
        let x, y, z, want = 1, climbing = false;
        if (air) { ({ x, y, z } = flyAt(i, ts, c)); y += rise; } else { ({ x, z } = crawlAt(i, ts, c)); y = footing(x, z); if (kind === 'crickets' || kind === 'specks') y += Math.max(0, Math.sin(ts * 1.3 + i * 2.2) - 0.86) * (kind === 'specks' ? 1.4 : 2.6); }
        if (mine && air) {
          const u = hunt.u;
          if (hunt.stage === 'stalk') {
            const w = smooth(0.15, 0.55, u);
            x += (strike.x - x) * w; y += (strike.y - y) * w; z += (strike.z - z) * w;
          } else if (hunt.stage === 'snap') {
            const v = (u - 0.55) / 0.13;
            if (hunt.hit) { x = strike.x; y = strike.y; z = strike.z; if (v > 0.42) want = 0; }
            else { const w = 1 - smooth(0.4, 0.9, v); x += (strike.x - x) * w; y += (strike.y - y) * w; z += (strike.z - z) * w; }
          } else if (hunt.hit) { x = strike.x; y = strike.y; z = strike.z; want = 0; }
        } else if (mine && hunt.stage !== 'rest') { // over to the stem and up it, and if he misses it lets go, drops and goes off again
          const low = footing(strike.x, strike.z), v = (hunt.u - 0.55) / 0.13, up = hunt.stage === 'stalk' ? smooth(0.2, 0.52, hunt.u) : hunt.hit ? 1 : hunt.stage === 'snap' ? 1 - smooth(0.4, 0.9, v) : 0;
          const over = hunt.stage === 'stalk' ? smooth(0, 0.2, hunt.u) : hunt.stage === 'miss' ? 1 - smooth(0.7, 0.9, hunt.u) : 1; climbing = up > 0.02;
          x += (strike.x - x) * over; z += (strike.z - z) * over; y = up > 0 ? low + (strike.y - low) * up : footing(x, z); if (hunt.hit && (hunt.stage === 'gulp' || v > 0.42)) want = 0;
        }
        f.vis += (want - f.vis) * (want ? 0.08 : 0.6);
        f.g.visible = f.vis > 0.05;
        f.g.scale.setScalar(Math.max(0.01, f.vis) * (BIG[kind] || 1) * (c.small || 1)); // at the ant heap they are nearer the size of the others there
        f.g.position.set(x, y, z);
        if (!(mine && hunt.stage !== 'rest') || (!air && !climbing)) { const nb = air ? flyAt(i, ts + 0.05, c) : crawlAt(i, ts + 0.5, c); ahead.set(nb.x, air ? nb.y + rise : y, nb.z); f.g.lookAt(ahead); }
        else if (!air) f.g.rotation.set(-Math.PI / 2, 0, 0); // head up the stem
        if (kind === 'worms') f.parts.forEach((o, k) => { o.position.x = Math.sin(k * 0.8 - t * 2.2 + i) * 0.022; });
        const flap = Math.sin(t * (kind === 'moths' ? 24 : 70) + i * 2) * 0.9;
        for (const wing of f.wings) { if (kind === 'moths') wing.w.rotation.y = wing.s * (0.2 + flap * 0.8); else wing.w.rotation.z = wing.s * (0.3 + flap); }
        // a little buzzing wobble
        if (air) f.g.position.y += Math.sin(t * 23 + i) * 0.012;
      }
  };
  }
  const patch = some(), roam = some(), log = some(), wood = some();
  // beside the old log, clear of it, and in the leaves of the wood
  const BY_LOG = { ...standAt('log'), k: 0.4 }, IN_WOOD = { x: PLACES.wood.x, z: PLACES.wood.z, k: 0.8 };
  return {
    // now in ms, t in seconds of animation, p the frog's pose, frog the model
    update(now, t, p, frog) {
      const hunt = p.use === 'feed' ? p.hunt : null, ok = (k) => (BUGS[k] ? k : 'flies'), b = p.roam ? { kind: ok(p.bugs), x: p.roam.x, z: p.roam.z, small: Number.isFinite(p.roam.face) ? 0.42 : 1 } : p.bugsOut;
      patch(now, t, frog, ok(hunt && !p.roam ? p.bugs : p.patch), PLACES.bugpatch, p.roam ? null : hunt);
      roam(now, t, frog, b ? ok(b.kind) : null, b, p.roam ? hunt : null);
      const by = (q) => Math.hypot(p.x - q.x, p.z - q.z) < 16; // these are too small to be seen from any further
      log(now, t, frog, by(BY_LOG) ? 'woodlice' : null, BY_LOG, null); wood(now, t, frog, by(IN_WOOD) ? 'beetles' : null, IN_WOOD, null);
    },
  };
}
