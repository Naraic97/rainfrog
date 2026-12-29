// What Quill's body does with what he is about: dragging leaves home, digging, pulling at bark, eating what he has found, and how he feels while he is at it.
// What he is really doing comes from the island (worker/src/quillife.js). This only draws it. The frog cannot change this file.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (u) => { const k = clamp(u); return k * k * (3 - 2 * k); }, hump = (u) => Math.sin(clamp(u) * Math.PI);
const JOB = { hunt: 'eat', nest: 'haul', move: 'haul', dig: 'dig', search: 'root', gather: 'root', make: 'build', home: 'build', camp: 'build', froth: 'froth', sort: 'sort', bring: 'bring', swim: 'paddle', watch: 'watch', count: 'count', nosey: 'nosey', follow: 'trail', trip: 'trail' };
const PULLS = /\b(?:pull|peel|strip|lift|tug|prise|scratch|tear|push|nose|root)\w*\b[^.]*\bbark\b/i;
export function jobOf(D, now) {
  if (!D || !(now >= D.start && now < D.end) || D.mode === 'sleep') return null; const s = String(D.text || '');
  if (D.kind === 'own' || D.kind === 'errand') return PULLS.test(s) ? 'bark' : /\b(leaves|leaf|moss|grass|litter|bedding)\b/i.test(s) && /\b(fetch|bring|drag|carry|gather|pile|stuff|line)\w*\b/i.test(s) ? 'haul' : /\b(dig|scrape|hole|hollow)\w*\b/i.test(s) ? 'dig' : /\b(beetles?|slugs?|worms?|eat|snails?)\b/i.test(s) ? 'eat' : /\b(watch|listen|wait|sit)\w*\b/i.test(s) ? 'watch' : 'root';
  if (D.kind === 'fetch') return now < D.start + (D.end - D.start) * 0.45 ? 'root' : D.load === 'thing' ? 'bring' : 'carry';
  return JOB[D.kind] || null;
}
// how he goes to and fro over it: with leaves he walks out for a mouthful and back again with it. Everybody sees him at the same place, since it goes by the clock
const TRIP = 26000;
export function roam(job, D, now) { if (job !== 'haul') return null; const u = ((now - D.start) % TRIP) / TRIP, n = Math.floor((now - D.start) / TRIP), a = n * 2.4 + (D.start % 628) / 100, out = u < 0.5; return { x: out ? Math.cos(a) * 2 : 0, z: out ? Math.sin(a) * 2 : 0, full: !out, u }; }
// t: the time in seconds. gives how he holds himself, what he has in his mouth, and whether something has just come loose (hit)
export function pose(job, t, far = 0) {
  const P = { pitch: 0, roll: 0, up: 0, hx: 0, hy: 0, hz: 0, arms: [0, 0], open: 0, soft: 0, prop: null, hit: null, sniff: 0 };
  switch (job) {
    case 'eat': { const c = (t % 9) / 9, chew = c > 0.42 && c < 0.86; if (c < 0.42) { P.pitch = 0.3; P.hx = 0.15 + Math.sin(t * 5) * 0.06; P.sniff = 1; } else { P.pitch = chew ? -0.08 : 0; P.prop = c < 0.7 ? 'beetle' : null; P.open = chew ? 0.35 + 0.35 * Math.sin(t * 13) : 0; P.hx = chew ? Math.sin(t * 13) * 0.05 : -0.12; P.arms = chew ? [-1.7, -1.7] : [0, 0]; P.soft = c > 0.75 ? 0.7 : 0.2; } break; }
    case 'haul': { const s = Math.sin(t * 6); P.pitch = 0.14; P.hx = 0.1 + s * 0.06; P.hy = Math.sin(t * 3) * 0.1; break; }
    case 'dig': { const c = t % 7; if (c < 5.2) { P.pitch = 0.36; P.hx = 0.1; P.arms = [-1.2 + Math.sin(t * 9) * 0.75, -1.2 - Math.sin(t * 9) * 0.75]; P.roll = Math.sin(t * 9) * 0.05; P.hit = { k: 'dig', n: Math.floor(t * 2.8) }; } else { P.pitch = 0.05; P.hx = 0.25; P.sniff = 1; } break; }
    case 'bark': { const c = (t % 8) / 8; P.arms = [-2.1, -2.1]; if (c < 0.6) { const tug = Math.max(0, Math.sin(t * 4)); P.pitch = 0.12 - tug * 0.24; P.hx = 0.12 - tug * 0.2; P.roll = Math.sin(t * 9) * 0.03; } else if (c < 0.68) { P.pitch = -0.28; P.hit = { k: 'peel', n: Math.floor(t / 8) }; P.prop = 'bark'; } else { P.pitch = 0.26; P.arms = [0, 0]; P.prop = c < 0.76 ? 'bark' : null; P.sniff = 1; P.hx = 0.1; } break; }
    case 'build': { const c = (t % 6) / 6, push = smooth(Math.sin(c * Math.PI * 2)); P.pitch = 0.1 + 0.18 * push; P.arms = [-1.5 - push * 0.5, -1.5 - push * 0.5]; P.prop = c < 0.5 ? 'twig' : null; P.roll = c > 0.55 ? Math.sin(t * 6) * 0.06 : 0; P.hy = Math.sin(t * 1.1) * 0.2; break; }
    case 'froth': P.hy = 1.05 + Math.sin(t * 5) * 0.14; P.hx = -0.1 + Math.sin(t * 5 + 1) * 0.12; P.roll = 0.12; P.open = 0.45 + 0.3 * Math.sin(t * 10); P.prop = 'froth'; break; // head right round, licking it on to his own back
    case 'sort': { const c = (t % 5) / 5; P.pitch = 0.2; P.hx = 0.2; P.hy = c < 0.5 ? -0.35 : 0.35; P.arms = [c < 0.5 ? -1.4 + hump(c * 2) * 0.5 : -0.5, c >= 0.5 ? -1.4 + hump(c * 2 - 1) * 0.5 : -0.5]; break; }
    case 'carry': P.prop = 'leaves'; P.hx = 0.04 + Math.sin(t * 6) * 0.03; P.pitch = 0.06; break;
    case 'bring': P.prop = 'thing'; P.hx = 0.02; P.pitch = 0.02; break;
    case 'paddle': P.arms = [-1.4 + Math.sin(t * 8) * 0.9, -1.4 - Math.sin(t * 8) * 0.9]; P.hx = -0.35; P.up = Math.sin(t * 2.2) * 0.02 - 0.2; P.roll = Math.sin(t * 4) * 0.06; break;
    case 'watch': P.hy = Math.sin(Math.floor(t / 4) * 12.9) * 0.5; P.hx = -0.03; P.sniff = 0.3; break; // still, with only his head going round
    case 'count': { const c = t % 1.6; P.hx = hump(c / 0.5) * 0.18; P.hy = Math.sin(Math.floor(t / 1.6) * 1.3) * 0.45; P.arms = [0, -1.5 * hump(c / 0.6)]; break; }
    case 'nosey': P.pitch = 0.16 + 0.1 * Math.sin(t * 0.9); P.hx = Math.sin(t * 1.7) * 0.22; P.hy = Math.sin(t * 0.8) * 0.35; P.arms = [0, Math.sin(t * 0.6) > 0.7 ? -1.6 : 0]; P.sniff = 1; break;
    case 'trail': { const c = t % 6; if (c < 4) { P.pitch = 0.26; P.hx = 0.18; P.hy = Math.sin(t * 2.4) * 0.35; } else { P.pitch = -0.08; P.hx = -0.34; P.hy = Math.sin(t * 1.2) * 0.3; } P.sniff = 1; break; } // nose to the ground, and then up into the wind
    case 'root': { const c = t % 5; P.pitch = 0.3; P.hx = c < 1 ? -hump(c) * 0.35 : 0.12; P.hy = Math.sin(t * 1.3) * 0.25; P.sniff = 1; if (c < 0.3) P.hit = { k: 'hands', n: Math.floor(t / 5) }; break; } // a toss of the nose, and the leaves fly
  }
  return P;
}
// How he feels, from what is so: spines 0..1 raised, -1..0 lying flat; shiver; soft: his eyes half shut with contentment; ears are part of his head
export function feelOf(o, now) {
  const start = o.thunderAt && now - o.thunderAt >= 0 && now - o.thunderAt < 6000 ? 1 : 0, bird = o.heronD !== null && o.heronD !== undefined && o.heronD < 7 ? clamp((7 - o.heronD) / 4) : 0, cold = Number.isFinite(o.tempC) ? clamp((4 - o.tempC) / 8) : 0, fond = o.withFrog ? clamp(((o.bond || 0) - 25) / 50) : 0, up = Math.max(start, bird);
  return { spines: up > 0.02 ? up : -0.9 * fond, shiver: Math.max(start * 0.8, Number.isFinite(o.shiver) ? o.shiver : cold * (o.byFire ? 0 : 0.7)), soft: up > 0.1 ? 0 : 0.55 * fond, alarm: up };
}
// getting up: a long stretch with his back down and his arms out, and a yawn in it. u: 0 to 1
export const waking = (u) => ({ pitch: 0.34 * hump(u * 1.6) - 0.12 * hump((u - 0.45) * 1.8), arms: [-2 * hump(u * 1.5), -2 * hump(u * 1.5)], open: hump((u - 0.35) / 0.4), hx: -0.4 * hump((u - 0.3) / 0.5), soft: 1 - smooth((u - 0.6) / 0.4) });
// the things he has in his mouth, small and plain
export function mouthfuls(THREE) {
  const std = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide }), G = {}, add = (k, ...m) => { const g = new THREE.Group(); g.add(...m); g.visible = false; G[k] = g; }, me = (geo, mat, p, s = [1, 1, 1], r = [0, 0, 0]) => { const x = new THREE.Mesh(geo, mat); x.position.set(...p); x.scale.set(...s); x.rotation.set(...r); return x; };
  const leaf = new THREE.SphereGeometry(0.1, 10, 5), stem = new THREE.CylinderGeometry(0.011, 0.014, 0.62, 6), ball = new THREE.SphereGeometry(0.04, 9, 7);
  add('leaves', ...[[-0.11, 0.0, 0.3, 0x9a6a35], [0.1, 0.02, -0.4, 0x7f5528], [-0.02, -0.05, 1.1, 0xb08243], [0.02, 0.05, 2.0, 0x8c6b3a], [-0.17, 0.03, 2.6, 0xa5793f], [0.18, -0.03, 0.9, 0x6f4a26]].map(([x, y, a, c]) => me(leaf, std(c), [x, y, 0], [1, 0.12, 0.62], [0.5, a, x * 3])));
  add('twig', me(stem, std(0x7a6248), [0, 0, 0], [1, 1, 1], [0, 0.15, Math.PI / 2])); add('bark', me(new THREE.BoxGeometry(0.34, 0.2, 0.035), std(0x54402f), [0, -0.06, 0.02], [1, 1, 1], [0.3, 0, 0.1]), ...[-0.05, 0.0, 0.05].map((y) => me(new THREE.BoxGeometry(0.32, 0.018, 0.02), std(0x7a6450), [0, -0.06 + y, 0.045], [1, 1, 1], [0.3, 0, 0.1])));
  add('beetle', me(ball, std(0x241d2b, 0.35), [0, 0, 0], [0.9, 0.65, 1.25]), ...[-1, 1].flatMap((s) => [-0.025, 0, 0.025].map((z) => me(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 4), std(0x1a141c), [s * 0.045, -0.012, z], [1, 1, 1], [0, 0, s * 1.1]))));
  add('froth', ...[[0, 0, 0, 1], [0.05, 0.01, -0.01, 0.75], [-0.05, 0, 0.01, 0.8], [0.02, -0.04, 0.02, 0.7], [-0.02, 0.035, 0.0, 0.6]].map(([x, y, z, s]) => me(ball, std(0xf4f2e8, 0.6), [x, y, z], [s, s, s])));
  return G;
}
