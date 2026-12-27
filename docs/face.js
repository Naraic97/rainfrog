// What shows on him. The brows, the mouth and the colour of his skin follow what weighs on him, how cold he is and what has just made him jump.
// faceOf turns what is known about him into how much of each shows; makeFace draws it. The frog cannot change this file.
import { SHIVERS, FEELINGS, feltNow, coldOf } from './life.js?v=20261221zzzzzzzzzzzb';
const ease = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
// what a feeling that he names looks like on him: how much of each. hope lifts his brows, glad widens his mouth
const LOOKS = { delighted: { glad: 1, hope: 0.6 }, happy: { glad: 0.8, hope: 0.3 }, proud: { glad: 0.8, hope: 0.3 }, excited: { glad: 0.9, hope: 0.9 }, cheerful: { glad: 0.7 }, fond: { glad: 0.5 }, grateful: { glad: 0.5, hope: 0.4 }, content: { glad: 0.3 }, hopeful: { glad: 0.45, hope: 1 }, curious: { glad: 0.2, hope: 0.8 }, relieved: { glad: 0.4, hope: 0.4 }, calm: { glad: 0.15 },
  puzzled: { worry: 0.35 }, restless: { worry: 0.3 }, tired: { sad: 0.25 }, bored: { sad: 0.25 }, wistful: { sad: 0.45, hope: 0.2 }, hungry: { worry: 0.35 }, wary: { worry: 0.5 }, uneasy: { worry: 0.6 }, sore: { sad: 0.4, worry: 0.3 }, grumpy: { cross: 0.6 }, disappointed: { sad: 0.65 }, worried: { worry: 0.8 }, frustrated: { cross: 0.8 }, lonely: { sad: 0.7 }, sad: { sad: 0.85 }, frightened: { worry: 1, fright: 0.6 }, miserable: { sad: 1 } };
// his own words are what the page says of him, so his face says the same. What weighs on him shows beside them only when the page speaks of it too (feelingShown), and then as unease
function named(words, f, v, chilly) {
  const of = (k) => Math.max(0, ...words.map((w) => (LOOKS[w] || {})[k] || 0)), good = !chilly && words.every((w) => FEELINGS[w] > 0), on = v >= 50 ? 0.85 : v >= 30 && good ? 0.4 : 0;
  return { ...f, cross: of('cross'), sad: of('sad'), worry: Math.max(of('worry'), on, f.jump), fright: Math.max(of('fright'), f.fright), hope: of('hope') * (1 - on * 0.6), glad: of('glad') * (1 - on * 0.6) };
}
let seenClap = null, jumpUntil = 0;
export function faceOf(live, p, now) {
  const L = live || {}, N = L.nerves || { v: 0, kind: null }, n = (L.sim && L.sim.needs) || {}, low = Math.min(...['belly', 'rest', 'social', 'comfort'].map((k) => (Number.isFinite(n[k]) ? n[k] : 60))), asleep = !!p.sleeping;
  const clap = (L.thunder && L.thunder.at) || 0; if (clap !== seenClap) { if (seenClap !== null && now - clap < 150_000 && !asleep) jumpUntil = now + 2600; seenClap = clap; }
  const heavy = ease(26, 58, N.v), cross = N.kind === 'cross' ? heavy : 0, down = ['loss', 'big', 'own'].includes(N.kind) ? ease(18, 46, N.v) : 0, cold = Number.isFinite(L.warm) ? (L.warm < SHIVERS ? 0.68 + 0.32 * ease(SHIVERS, 20, L.warm) : 0.3 * ease(45, SHIVERS, L.warm)) : L.chill ? 0.7 : 0; // if he shivers he is blue with it: the two go together
  const poor = ease(34, 14, low) * 0.8, jump = now < jumpUntil ? 1 : 0;
  const shiver = Number.isFinite(L.warm) ? (L.warm < SHIVERS ? 0.35 + 0.65 * ease(SHIVERS, 18, L.warm) : 0) : L.chill ? 0.6 : 0;
  const f = { jump, hope: 0, glad: 0, shiver, cross, sad: Math.max(down, poor, N.kind === 'press' ? heavy * 0.7 : 0), worry: Math.max(heavy * (cross ? 0.3 : 1), poor * 0.6, jump, Number.isFinite(L.warm) ? ease(SHIVERS + 1, 21, L.warm) * 0.8 : 0), fright: Math.max(jump, N.kind === 'fright' ? ease(50, 78, N.v) * (asleep ? 0 : 1) : 0), cold: asleep ? cold * 0.7 : cold, asleep }, said = asleep ? [] : feltNow({ felt: L.sim && L.sim.felt, t: now }), own = said.filter((w) => w !== 'cold');
  return own.length && N.v < 72 ? named(own, f, N.v, said.length > own.length && !coldOf({ chill: L.warm })) : f;
}
export const NONE = { hope: 0, glad: 0, shiver: 0, cross: 0, sad: 0, worry: 0, fright: 0, cold: 0, asleep: false };
// frame: { surfZ, normal } of his front, mats: every material that is his skin, eyes: his eyes, smile: the mouth he has when all is well
export function makeFace(THREE, body, { surfZ, normal, mats, cheeks, mouth, mouthMat }) {
  const cur = { ...NONE }, at = new THREE.Vector3();
  // the one line of his mouth in three moods, point for point, so that it can go from one to the other
  const line = (f) => { const pts = [-0.34, -0.17, 0, 0.17, 0.34].map((x0) => { const [x, y] = f(x0), n = normal(x, y); return new THREE.Vector3(x, y, surfZ(x, y)).addScaledVector(n, 0.006); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.02, 8); };
  const glad = mouth.geometry.attributes.position.array.slice(), sadG = line((x) => [x * 0.78, 1.0 - 0.1 * (x / 0.34) ** 2]).attributes.position.array, wide = line((x) => [x * 1.12, 0.915 + 0.2 * (x / 0.34) ** 2]).attributes.position.array, tight = line((x) => [x * 0.62, 0.955 + 0.012 * Math.sin(x * 30)]).attributes.position.array, pos = mouth.geometry.attributes.position;
  const browM = new THREE.MeshStandardMaterial({ color: 0x6d3f26, roughness: 0.9 }), browG = new THREE.CapsuleGeometry(0.034, 0.25, 4, 12); browG.rotateZ(Math.PI / 2);
  const brows = [-1, 1].map((side) => { const g = new THREE.Group(), m = new THREE.Mesh(browG, browM); g.add(m); g.visible = false; body.add(g); return { g, side }; });
  const folds = [-1, 1].map((side) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.07, 3, 6), mouthMat), x = side * 0.045, y = 1.47; at.copy(normal(x, y)); m.position.set(x, y, surfZ(x, y)).addScaledVector(at, 0.004); m.rotation.z = side * -0.16; m.visible = false; body.add(m); return m; });
  const base = mats.map((m) => m.color.clone()), pinkAt = cheeks.color.clone(), tint = new THREE.Color(), pale = new THREE.Color(0xb4a9c9); let last = -1, lastMouth = '';
  return {
    get now() { return cur; },
    update(t, dt, want) {
      const w = want || NONE; for (const k of ['hope', 'glad', 'shiver', 'cross', 'sad', 'worry', 'fright', 'cold']) cur[k] += ((w[k] || 0) - cur[k]) * (1 - Math.exp(-dt * (k === 'cold' ? 0.8 : k === 'fright' ? 9 : 3))); const wake = w.asleep ? 0 : 1;
      mouth.visible = cur.fright * wake < 0.4;
      // his mouth: down at the corners, or pressed thin, and it trembles when he is cold
      const down = Math.min(1, Math.max(cur.sad, cur.worry * 0.92, Math.min(1, cur.cold * 1.5) * (1 - 0.75 * Math.max(cur.glad, cur.hope * 0.6)))) * wake * (1 - cur.fright * 0.7), thin = Math.min(1, cur.cross) * wake, up = Math.min(1, cur.glad) * wake * (1 - down), shake = cur.shiver > 0.2 ? Math.sin(t * 61) * 0.011 * cur.shiver : 0, key = `${down.toFixed(2)}|${thin.toFixed(2)}|${up.toFixed(2)}|${shake.toFixed(3)}`;
      if (key !== lastMouth) { lastMouth = key; const a = pos.array, d = down * (1 - thin * 0.6); for (let i = 0; i < a.length; i++) a[i] = (glad[i] + (wide[i] - glad[i]) * up) * (1 - Math.min(1, d + thin * (1 - d))) + sadG[i] * d + tight[i] * thin * (1 - d) + (i % 3 === 1 ? shake : 0); pos.needsUpdate = true; mouth.geometry.computeVertexNormals(); }
      // his brows: up in the middle when he is worried or sad, down and together when it is something that will not come right
      const show = Math.min(1, Math.max(cur.worry, cur.sad, cur.cross, cur.fright, cur.hope)) * wake, lift = cur.hope * (1 - cur.cross), tilt = -Math.max(0.52 * Math.max(cur.worry, cur.sad), 0.26 * lift) * (1 - cur.cross) + 0.5 * cur.cross; // lifted, and a little up in the middle, when he is hopeful
      for (const { g, side } of brows) { g.visible = show > 0.06; if (!g.visible) continue; g.scale.set(1, Math.min(1, show * 1.5), Math.min(1, show * 1.5)); g.position.set(side * (0.365 - 0.05 * cur.cross), 1.628 + 0.05 * Math.max(cur.fright, lift) - 0.075 * cur.cross + Math.sin(t * 1.7) * 0.004, 0.765 + 0.055 * cur.cross - 0.01 * cur.fright); g.rotation.order = 'YXZ'; g.rotation.set(-0.5, side * 0.3, side * tilt); }
      for (const m of folds) { m.visible = Math.max(cur.cross, cur.worry * 0.7) * wake > 0.45; }
      // cold goes into his skin
      if (Math.abs(cur.cold - last) > 0.004) { last = cur.cold; mats.forEach((m, i) => { const l = base[i].r * 0.3 + base[i].g * 0.59 + base[i].b * 0.11; tint.setRGB(l * 0.5, l * 0.98, l * 1.3); m.color.copy(base[i]).lerp(tint, Math.min(1, cur.cold * 1.15) * 0.9); if (m.emissive) { m.emissive.setRGB(0.02, 0.17, 0.38); m.emissiveIntensity = cur.cold * cur.cold * 0.5; /* by way of grey, not of pink */ } }); cheeks.color.copy(pinkAt).lerp(pale, cur.cold); }
      return cur;
    },
  };
}
