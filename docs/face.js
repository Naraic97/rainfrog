// What shows on him. The brows, the mouth and the colour of his skin follow what weighs on him, how cold he is and what has just made him jump.
// faceOf turns what is known about him into how much of each shows; makeFace draws it. The frog cannot change this file.
import { SHIVERS, FEELINGS, feltNow, coldOf } from './life.js?v=20261221zzzzzzzzzzzza';
import { PARTS, lookOf } from './looks.js?v=20261221zzzzzzzzzzzza';
const ease = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
// The words the page has for him just now, when they are his own (feelingShown in life.js): his face says the same, and his nerves show only when the page speaks of them too
function wordsOf(L, v, now) {
  const said = feltNow({ felt: L.sim && L.sim.felt, t: now }), own = said.filter((w) => w !== 'cold'), warm = !coldOf({ chill: L.warm }); if (!own.length || v >= 72) return [];
  const good = own.every((w) => FEELINGS[w] > 0) && !(warm && said.length > own.length); return v >= 50 || (v >= 30 && good) ? [...new Set([...own, 'uneasy'])] : own;
}
let seenClap = null, jumpUntil = 0;
export function faceOf(live, p, now) {
  const L = live || {}, N = L.nerves || { v: 0, kind: null }, n = (L.sim && L.sim.needs) || {}, low = Math.min(...['belly', 'rest', 'social', 'comfort'].map((k) => (Number.isFinite(n[k]) ? n[k] : 60))), asleep = !!p.sleeping;
  const clap = (L.thunder && L.thunder.at) || 0; if (clap !== seenClap) { if (seenClap !== null && now - clap < 150_000 && !asleep) jumpUntil = now + 2600; seenClap = clap; }
  const heavy = ease(26, 58, N.v), cross = N.kind === 'cross' ? heavy : 0, down = ['loss', 'big', 'own'].includes(N.kind) ? ease(18, 46, N.v) : 0, cold = Number.isFinite(L.warm) ? (L.warm < SHIVERS ? 0.68 + 0.32 * ease(SHIVERS, 20, L.warm) : 0.3 * ease(45, SHIVERS, L.warm)) : L.chill ? 0.7 : 0; // if he shivers he is blue with it: the two go together
  const poor = ease(34, 14, low) * 0.8, jump = now < jumpUntil ? 1 : 0;
  const shiver = Number.isFinite(L.warm) ? (L.warm < SHIVERS ? 0.35 + 0.65 * ease(SHIVERS, 18, L.warm) : 0) : L.chill ? 0.6 : 0;
  const words = asleep ? [] : wordsOf(L, N.v, now), f = { shiver, cross, sad: Math.max(down, poor, N.kind === 'press' ? heavy * 0.7 : 0), worry: Math.max(heavy * (cross ? 0.3 : 1), poor * 0.6, jump, Number.isFinite(L.warm) ? ease(SHIVERS + 1, 21, L.warm) * 0.8 : 0), fright: Math.max(jump, N.kind === 'fright' ? ease(50, 78, N.v) * (asleep ? 0 : 1) : 0), cold: asleep ? cold * 0.7 : cold, asleep, words };
  const T = asleep ? null : L.tipsy, D = T && (T.phase === 'sore' ? 'thickhead' : T.phase === 'glow' ? null : { weepy: 'maudlin', sleepy: 'noddy' }[T.way] || 'squiffy'); f.flush = T && T.phase !== 'sore' ? { glow: 0.35, merry: 0.7 }[T.phase] || 1 : 0;
  if (D) return { ...f, cross: 0, sad: 0, worry: jump, fright: jump, words: T.phase === 'merry' && words.length ? [D, words[0]] : [D] };
  return words.length ? { ...f, cross: 0, sad: 0, worry: jump, fright: jump } : f;
}
export const NONE = { shiver: 0, cross: 0, sad: 0, worry: 0, fright: 0, cold: 0, flush: 0, asleep: false, words: [] };
// frame: { surfZ, normal } of his front, mats: every material that is his skin, eyes: his eyes, smile: the mouth he has when all is well
export function makeFace(THREE, body, { surfZ, normal, mats, cheeks, mouth, mouthMat, eyes = [], skin = null }) {
  const cur = { ...NONE, look: Object.fromEntries(PARTS.map((k) => [k, 0])) }, at = new THREE.Vector3();
  // the one line of his mouth in three moods, point for point, so that it can go from one to the other
  const line = (f, r = 0.02) => { const pts = [-0.34, -0.17, 0, 0.17, 0.34].map((x0) => { const [x, y] = f(x0), n = normal(x, y); return new THREE.Vector3(x, y, surfZ(x, y)).addScaledVector(n, 0.006); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 8); };
  const glad = mouth.geometry.attributes.position.array.slice(), sadG = line((x) => [x * 0.78, 1.0 - 0.1 * (x / 0.34) ** 2]).attributes.position.array, tight = line((x) => [x * 0.62, 0.955 + 0.012 * Math.sin(x * 30)]).attributes.position.array, pos = mouth.geometry.attributes.position;
  // and the ones that belong to a feeling. Each is added on top of his plain mouth by as much as it shows
  const S = { grin: line((x) => [x * 1.35, 0.895 + 0.27 * (x / 0.34) ** 2], 0.026), lop: line((x) => [x * 0.95 + 0.05, 0.955 + 0.13 * (x / 0.34) + 0.06 * (x / 0.34) ** 2]), small: line((x) => [x * 0.42, 0.94 + 0.045 * (x / 0.34) ** 2], 0.024), frown: line((x) => [x * 0.95, 1.03 - 0.17 * (x / 0.34) ** 2], 0.024), wavy: line((x) => [x * 0.85, 0.965 + 0.045 * Math.sin((x / 0.17) * Math.PI + 0.0001 + Math.PI / 2)], 0.023), flat: line((x) => [x * 0.8, 0.96], 0.024) }, shapes = Object.entries(S).map(([k, g]) => [k, g.attributes.position.array]);
  // a wide open laugh: the grin with the space above it filled, dark, from the corners down
  const NX = 18, NY = 5, laughs = [0, 1].map((o) => { const out = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = ((i / NX) * 2 - 1) * 0.42, u = (x / 0.42) ** 2, top = 1.05 + 0.06 * u, bottom = top - o * 0.23 * (1 - u) ** 0.6, y = top + (bottom - top) * (j / NY), n = normal(x, y); out.push(new THREE.Vector3(x, y, surfZ(x, y)).addScaledVector(n, 0.014)); } return out.flatMap((v) => [v.x, v.y, v.z]); });
  const laughG = new THREE.BufferGeometry(), ix = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } laughG.setAttribute('position', new THREE.Float32BufferAttribute(laughs[1].slice(), 3)); laughG.setIndex(ix); laughG.computeVertexNormals();
  const laugh = new THREE.Mesh(laughG, new THREE.MeshStandardMaterial({ color: 0x6e2a2a, roughness: 0.7, side: THREE.DoubleSide })); laugh.visible = false; body.add(laugh); let lastLaugh = -1;
  // his lids: a cap of skin over the top of each eye, and one under it
  const cap = new THREE.SphereGeometry(0.247, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lids = skin ? eyes.map(({ eye }, i) => { const top = new THREE.Mesh(cap, skin), low = new THREE.Mesh(cap, skin); for (const m of [top, low]) { m.rotation.order = 'ZXY'; m.visible = false; eye.add(m); } return { top, low, side: i ? 1 : -1 }; }) : [];
  const browM = new THREE.MeshStandardMaterial({ color: 0x6d3f26, roughness: 0.9 }), browG = new THREE.CapsuleGeometry(0.034, 0.25, 4, 12); browG.rotateZ(Math.PI / 2);
  const brows = [-1, 1].map((side) => { const g = new THREE.Group(), m = new THREE.Mesh(browG, browM); g.add(m); g.visible = false; body.add(g); return { g, side }; });
  const folds = [-1, 1].map((side) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.07, 3, 6), mouthMat), x = side * 0.045, y = 1.47; at.copy(normal(x, y)); m.position.set(x, y, surfZ(x, y)).addScaledVector(at, 0.004); m.rotation.z = side * -0.16; m.visible = false; body.add(m); return m; });
  const base = mats.map((m) => m.color.clone()), pinkAt = cheeks.color.clone(), tint = new THREE.Color(), pale = new THREE.Color(0xb4a9c9), hot = new THREE.Color(0xd8433a); let last = -1, lastMouth = '';
  return {
    get now() { return cur; },
    update(t, dt, want) {
      const w = want || NONE; for (const k of ['shiver', 'cross', 'sad', 'worry', 'fright', 'cold', 'flush']) cur[k] += ((w[k] || 0) - cur[k]) * (1 - Math.exp(-dt * (k === 'cold' || k === 'flush' ? 0.8 : k === 'fright' ? 9 : 3))); const wake = w.asleep ? 0 : 1;
      const K = cur.look, to = wake && !(w.fright > 0.4) ? lookOf(w.words, t) : null; for (const k of PARTS) K[k] += (((to && to[k]) || 0) - K[k]) * (1 - Math.exp(-dt * 5));
      const op = Math.min(1, K.open) * wake; laugh.visible = op > 0.12; mouth.visible = cur.fright * wake < 0.4 && !laugh.visible; if (laugh.visible && Math.abs(op - lastLaugh) > 0.01) { lastLaugh = op; const q = laughG.attributes.position.array; for (let i = 0; i < q.length; i++) q[i] = laughs[0][i] + (laughs[1][i] - laughs[0][i]) * op; laughG.attributes.position.needsUpdate = true; }
      // his mouth: down at the corners, or pressed thin, and it trembles when he is cold
      const down = Math.min(1, Math.max(cur.sad, cur.worry * 0.92, Math.min(1, cur.cold * 1.5) * (1 - Math.min(1, K.grin + K.lop + K.flat + K.wavy + K.small + K.frown)))) * wake * (1 - cur.fright * 0.7), thin = Math.min(1, cur.cross) * wake, shake = cur.shiver > 0.2 ? Math.sin(t * 61) * 0.011 * cur.shiver : 0, key = `${down.toFixed(2)}|${thin.toFixed(2)}|${shapes.map(([k]) => K[k].toFixed(2))}|${shake.toFixed(3)}`;
      if (key !== lastMouth) { lastMouth = key; const a = pos.array, d = down * (1 - thin * 0.6); for (let i = 0; i < a.length; i++) a[i] = glad[i] * (1 - Math.min(1, d + thin * (1 - d))) + sadG[i] * d + tight[i] * thin * (1 - d) + (i % 3 === 1 ? shake : 0); const all = shapes.reduce((s, [k]) => s + K[k], 0), by = all > 1 ? 1 / all : 1; for (const [k, s] of shapes) if (K[k] > 0.005) { const q = K[k] * by; for (let i = 0; i < a.length; i++) a[i] += (s[i] - glad[i]) * q; } pos.needsUpdate = true; mouth.geometry.computeVertexNormals(); }
      // his brows: up in the middle when he is worried or sad, down and together when it is something that will not come right
      const show = Math.min(1, Math.max(cur.worry, cur.sad, cur.cross, cur.fright, K.b)) * wake, tilt = -0.52 * Math.max(cur.worry, cur.sad) * (1 - cur.cross) + 0.5 * cur.cross;
      for (const { g, side } of brows) { g.visible = show > 0.06; if (!g.visible) continue; const own = Math.min(1, K.b), L = side < 0, fat = Math.min(1, show * 1.5) * (1 + 0.35 * own); g.scale.set(1 + 0.12 * own, fat, fat); g.position.set(side * (0.365 - 0.05 * cur.cross), 1.628 + 0.05 * cur.fright - 0.075 * cur.cross + Math.sin(t * 1.7) * 0.004, 0.765 + 0.055 * cur.cross - 0.01 * cur.fright); { const up = L ? K.bl : K.br; g.position.y += up; g.position.z -= up * 0.42; const angry = Math.max(0, L ? K.tl : K.tr); g.position.x -= side * 0.05 * angry; g.position.z += 0.13 * angry; } g.rotation.order = 'YXZ'; g.rotation.set(-0.5, side * 0.3, side * (tilt + (L ? K.tl : K.tr))); }
      for (const m of folds) { m.visible = Math.max(cur.cross, cur.worry * 0.7, (K.tl + K.tr) * 0.9) * wake > 0.45; }
      for (const { top, low, side } of lids) { const down2 = Math.min(0.95, K.lid + (side < 0 ? K.wink * 0.5 : 0)) * wake, up = Math.min(0.9, K.cheek + (side < 0 ? K.wink * 0.55 : 0)) * wake; top.visible = down2 > 0.03; low.visible = up > 0.03; // the caps lie behind the eye, and come forward over it
        top.rotation.set(-1.35 + 1.55 * down2, 0, side * K.slant); low.rotation.set(Math.PI + 1.35 - 1.2 * up, 0, 0); }
      // cold goes into his skin
      if (Math.abs(cur.cold + cur.flush * 3 - last) > 0.004) { last = cur.cold + cur.flush * 3; mats.forEach((m, i) => { const l = base[i].r * 0.3 + base[i].g * 0.59 + base[i].b * 0.11; tint.setRGB(l * 0.5, l * 0.98, l * 1.3); m.color.copy(base[i]).lerp(tint, Math.min(1, cur.cold * 1.15) * 0.9); if (m.emissive) { m.emissive.setRGB(0.02, 0.17, 0.38); m.emissiveIntensity = cur.cold * cur.cold * 0.5; /* by way of grey, not of pink */ } }); cheeks.color.copy(pinkAt).lerp(pale, cur.cold).lerp(hot, 0.8 * cur.flush); }
      return cur;
    },
  };
}
