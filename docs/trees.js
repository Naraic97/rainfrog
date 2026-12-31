// Every tree on the island: where it stands, what kind it is, and how it looks, standing, cut into, fallen, or growing back.
// The same list is used by the page and by the island's own rules (worker/src/timber.js). Plain scenery from fixed seeds. The frog cannot change this file.
import { leafy, lit, white } from './handmade.js?v=20261221zzzzzzzzzzzzt';
import { drawn, heightAt as groundAt, lakeOut, brookAt, streamAt, HEATH, ALDER, PEAK, peakWay } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { DRAWN as PLACES, PLACES as NOW, CAFE_DRAWN as CAFE } from './life.js?v=20261221zzzzzzzzzzzzt';
import { narrow, moved, inland } from './widen.js?v=20261221zzzzzzzzzzzzt';
import { sheds, leafOn, turned, buds, catkins, leafShape, AUTUMN } from './leaves.js?v=20261221zzzzzzzzzzzzt';
import { branches } from './branches.js?v=20261221zzzzzzzzzzzzt';
const { heightAt, plainHeight, sandy, nearWater, underBuilding, STREAM } = drawn; // the dice were thrown on the first drawing of the island, so that every tree is still the same tree. They are moved to where they stand now at the end (TREES)
export const AIR = { blob: { lean: 0.17, flutter: 0.022 }, strand: { lean: 0.17, hang: 0.34, up: -1 }, bare: { hang: 0.17, up: -1 }, tail: { hang: 0.05, up: -1 }, cone: { lean: 0.06, hang: 0.3, flutter: 0.012 } }; // what of a tree gives in the wind (breeze.js)
// the paths people (and frogs) wear: from the middle to each place that is used
export const PATHS = [['burrow'], ['bugpatch'], ['puddle'], ['hill'], ['mailbox'], ['pond']].map(([id]) => ({ a: { x: 0, z: 0 }, b: PLACES[id] })).concat([{ a: { x: 0, z: 0 }, b: CAFE.doorOut }]); // the cafe path ends at its door
export function pathDistance(x, z) {
  let best = 9;
  for (const { a, b } of PATHS) {
    const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
    const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / L2));
    best = Math.min(best, Math.hypot(x - (a.x + dx * u), z - (a.z + dz * u)));
  }
  return best;
}
export const pathHere = (x, z) => { const p = narrow(x, z); return pathDistance(p.x, p.z); }; // the same for a spot on the island as it is
const near = (x, z, p) => Math.hypot(x - p.x, z - p.z);
const spots = Object.values(PLACES).filter((p) => p !== PLACES.cafe && p !== PLACES.nook && p !== PLACES.antheap).concat([{ x: CAFE.c.x, z: CAFE.c.z }, { x: CAFE.c.x, z: CAFE.c.z }]);
export const free = (x, z, pad = 2.6) => Math.hypot(x, z) < 15.2 && Math.hypot(x, z) > 2.6 && !nearWater(x, z, 1.6) && pathDistance(x, z) > 0.9 && spots.every((p) => Math.hypot(p.x - x, p.z - z) > pad) && Math.hypot(x - CAFE.c.x, z - CAFE.c.z) >= 5.2;
export const dice = (seed) => { const f = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; f.seed = () => seed; return f; };

// how each kind stands. wide: how thick the trunk is for its height
export const KINDS = {
  pine: { wide: 1, h: 1.5, heart: 0xdcb981 }, yew: { wide: 1.55, h: 1.0, heart: 0xc9743f }, oak: { wide: 2.0, h: 1.45, heart: 0xb98d5c },
  ash: { wide: 1.15, h: 1.9, heart: 0xe6d3ac }, birch: { wide: 0.85, h: 2.0, heart: 0xead9b8 }, hazel: { wide: 0.42, h: 1.3, heart: 0xe2cda4 }, willow: { wide: 1.35, h: 1.25, heart: 0xe0cfb0 },
  beech: { wide: 1.7, h: 2.0, heart: 0xdcb594 }, lime: { wide: 1.5, h: 1.7, heart: 0xf0e4c8 },
};
const waterside = (t) => near(t.x, t.z, PLACES.marsh) < 9 || near(t.x, t.z, PLACES.pond) < 7.5 || (t.x < 5 && t.z > -5 && STREAM.some((p) => near(t.x, t.z, p) < 3));
// a few that are neither oak nor birch nor ash after all: beeches, mostly in the deep wood, and limes
const BEECH = new Set([53, 57, 61, 80, 43, 90, 106]), LIME = new Set([59, 72, 27, 12, 109, 101]);
function kindFor(t, i) {
  if (BEECH.has(i)) return 'beech'; if (LIME.has(i)) return 'lime';
  const h = (Math.imul(i + 7, 2654435761) >>> 0) / 4294967296, high = near(t.x, t.z, PLACES.ridge) < 8;
  if (t.pine) return high || h > 0.24 ? 'pine' : 'yew';
  if (waterside(t)) return h < 0.6 ? 'willow' : h < 0.8 ? 'hazel' : 'birch';
  if (t.big) return h < 0.42 ? 'oak' : h < 0.68 ? 'ash' : h < 0.86 ? 'birch' : 'hazel';
  return h < 0.28 ? 'birch' : h < 0.54 ? 'hazel' : h < 0.74 ? 'ash' : 'oak';
}
// the home ground, then the rough ground and the wood. The order of the dice matters: everything else on the island was placed after them
export const homeDice = dice(11), wildDice = dice(4242);
export const HOME_TREES = (() => {
  const trees = [], rand = homeDice; let guard = 0;
  while (trees.length < 46 && guard++ < 4000) {
    const a = rand() * Math.PI * 2, r = 4 + Math.sqrt(rand()) * 11.2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!free(x, z, 3.4)) continue;
    const h = plainHeight(x, z);
    if (h < 0.55 && rand() > 0.25) continue; // mostly up on the hills
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 1.5)) continue;
    trees.push({ x, z, y: heightAt(x, z), s: 0.8 + rand() * 0.9, pine: rand() > 0.5, rot: rand() * 6, up: 0 });
  }
  for (const t of trees) { const close = Math.hypot(t.x - CAFE.c.x, t.z - CAFE.c.z) < 7.8 || Math.hypot(t.x - PLACES.workshop.x, t.z - PLACES.workshop.z) < 5; t.off = underBuilding(t.x, t.z, 0.35) || (close && Math.floor(t.rot * 1000) % 5 < 3); } // some room round the cafe and the shed
  return trees;
})();
export const WILD_TREES = (() => {
  const P = PLACES, rand = wildDice, trees = [];
  const tryTree = (x, z, big) => {
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < (big ? 1.25 : 2.1))) return;
    const y = heightAt(x, z); if (plainHeight(x, z) < -0.15) return;
    trees.push({ x, z, y, off: sandy(x, z) > 0.12, s: big ? 1.45 + rand() * 0.95 : 0.8 + rand() * 0.8, pine: rand() > (big ? 0.42 : 0.55), rot: rand() * 6, big, up: big ? (1.35 + rand() * 0.3) : 0 }); // in the wood the branches start high, so there is a floor to walk on
  };
  for (let i = 0; i < 900 && trees.length < 34; i++) { const a = rand() * 6.283, r = 2.7 + rand() * 4.6; const x = P.wood.x + Math.cos(a) * r, z = P.wood.z + Math.sin(a) * r, d = Math.hypot(x, z); if (d > 23.2 || d < 15.4) continue; if (Math.abs(x * P.wood.z - z * P.wood.x) / Math.hypot(P.wood.x, P.wood.z) < 1.35) continue; /* a way through between the trunks */ tryTree(x, z, true); }
  const wild = (x, z) => near(x, z, P.shore) > 6 && near(x, z, P.marsh) > 6.5 && near(x, z, P.ridge) > 5.5;
  for (let i = 0; i < 1600 && trees.length < 84; i++) { const a = rand() * 6.283, r = 15.6 + rand() * 7, x = Math.cos(a) * r, z = Math.sin(a) * r; if (near(x, z, P.wood) < 7 || !wild(x, z)) continue; if (Math.sin(a * 5 + 1) + rand() < 0.5) continue; tryTree(x, z, false); }
  return trees;
})();
for (let i = 0; i < WILD_TREES.length; i++) wildDice(); // (one throw each that used to pick their greens)
export const TREES = [...HOME_TREES.map((t, i) => ({ ...t, id: `t${i + 1}` })), ...WILD_TREES.map((t, i) => ({ ...t, id: `t${i + 47}` }))].filter((t) => !t.off).map((t) => {
  const kind = kindFor(t, Number(t.id.slice(1))), k = KINDS[kind], s = kind === 'hazel' ? Math.min(t.s, 1.25) : t.s, up = kind === 'hazel' ? 0 : kind === 'yew' || kind === 'willow' ? t.up * 0.6 : t.up;
  const at = moved(t); return { ...at, y: groundAt(at.x, at.z), kind, s, up, thick: 0.26 * s * k.wide, tall: (k.h + up) * s };
});
// and on the ground that was not on that drawing, given as they stand now, with dice of their own: the wood goes on to the north, willows and birches stand by the lake and along the
// brooks, a few small pines and birches on the heath where the wind lets them, and here and there one between
{
  const rand = dice(90001), W = NOW.wood, pick = (l) => l[Math.floor(rand() * l.length)];
  for (let i = 0, n = 0; i < 6000 && n < 48; i++) {
    const a = rand() * 6.283, r = 24 + rand() * 9, x = -5 + Math.cos(a) * r, z = Math.sin(a) * r, old = narrow(x, z), y = groundAt(x, z), d = near(x, z, HEATH), lake = lakeOut(x, z), brook = brookAt(x, z).d, wet = lake < 3.6 || brook < 2.6, wood = near(x, z, W) < 9.5, open = d < HEATH.r + 1.5;
    const roll = [rand(), rand(), rand(), rand()]; if (Math.hypot(old.x, old.z) < 22.4 || inland(x, z) < 2.6 || (x > 14 && Math.abs(z) < 19) || y < -0.05 || lake < 1.1 || brook < 1.1 || streamAt(x, z).d < 1.4) continue;
    if (d < 3.4 || near(x, z, NOW.lake) < 4.6 || near(x, z, ALDER) < 3.2 || near(x, z, NOW.marsh) < 7 || (open && roll[0] > 0.12) || (!wood && !wet && Math.sin(a * 7 + 2) + roll[0] < 0.35)) continue;
    if (TREES.some((t) => near(x, z, t) < (wood ? 1.7 : 2.4))) continue;
    const kind = wood ? pick(['oak', 'beech', 'pine', 'ash', 'lime', 'pine']) : open ? pick(['pine', 'birch']) : wet ? pick(['willow', 'birch', 'hazel', 'willow']) : pick(['birch', 'pine', 'ash', 'oak', 'hazel', 'yew']), k = KINDS[kind], s = open ? 0.6 + roll[1] * 0.25 : kind === 'hazel' ? 0.8 + roll[1] * 0.45 : (wood ? 1.4 : 0.85) + roll[1] * 0.8, up = wood ? 1.35 + roll[2] * 0.3 : 0;
    TREES.push({ x, z, y, s, pine: kind === 'pine' || kind === 'yew', rot: roll[3] * 6, up, ...(wood ? { big: true } : {}), id: `t${201 + n++}`, kind, thick: 0.26 * s * k.wide, tall: (k.h + up) * s });
  }
}
// the trees of the deep wood are not so tall that a mountain looks small beside them
for (const t of TREES) if (t.big) for (const k of ['s', 'thick', 'tall']) t[k] *= 0.72;
// none on the bare rock of the high peak, nor in the middle of the way up it
{ const gone = TREES.filter((t) => (near(t.x, t.z, PEAK) < PEAK.r + 1 && (t.y > 4 || peakWay(t.x, t.z).d < 0.95)) || (t.kind !== "beech" && near(t.x, t.z, PEAK) < PEAK.r + 2.2) || near(t.x, t.z, ALDER) < 1.6); for (const t of gone) TREES.splice(TREES.indexOf(t), 1); } // (the foot of the mountain is kept clear, to walk round)
export const treeById = (id) => TREES.find((t) => t.id === id) || null;

// ---------- how they look ----------
const G = 6.2832;
function parts(t) { // everything about one tree standing at its foot, before its size
  const K = KINDS[t.kind], out = [], H = K.h + t.up, w = K.wide, r = dice(Number(t.id.slice(1)) * 977 + 13), a0 = t.rot, P = (geo, x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => out.push({ geo, x, y, z, sx, sy, sz, c, rx, ry, rz }), pick = (l) => l[Math.floor(r() * l.length)];
  const limb = (a, y, len, lean, th, c) => P('limb', 0, y, 0, th, len, th, c, 0, a, -lean); // leans out along angle a
  const tip = (a, y, len, lean) => [Math.cos(a) * Math.sin(lean) * len, y + Math.cos(lean) * len, -Math.sin(a) * Math.sin(lean) * len];
  if (t.kind === 'pine') { P('trunk', 0, 0, 0, w, H + 0.3, w, 0x8f5a38, 0, a0); const c = pick([0x346a4b, 0x3b7452, 0x2f5f47]); for (let k = 0; k < 4; k++) P('cone', 0, 0.98 + t.up + k * 0.4, 0, 1.05 - k * 0.22, 1 - k * 0.08, 1.05 - k * 0.22, c, 0.04 * Math.sin(k * 3 + a0), a0 + k, 0); for (let k = 0; k < 3; k++) limb(a0 + k * 2.3, 0.6 + t.up * 0.8 + k * 0.08, 0.16, 1.4, 0.3, 0x6e4a33); }
  if (t.kind === 'yew') { P('trunk', 0, 0, 0, w, H, w, 0x7d4431, 0, a0); for (let k = 0; k < 3; k++) { P('limb', Math.cos(k * 2.1) * 0.07 * w, 0, Math.sin(k * 2.1) * 0.07 * w, 0.8, H * 0.9, 0.8, 0x8c4f38, 0.05, k * 2.1 + a0, 0.05); } const c = pick([0x24482f, 0x2a5235, 0x20422c]); for (let k = 0; k < 6; k++) { const a = a0 + k * 1.05, q = k < 5 ? 0.42 : 0; P('blob', Math.cos(a) * q, H * 0.95 + (k === 5 ? 0.45 : 0.08 * (k % 2)), Math.sin(a) * q, 0.78, 0.66, 0.78, c, 0, a); } for (let k = 0; k < 12; k++) { const a = r() * G, y = r() * 0.5; P('wedge', Math.cos(a) * 0.85, H * 0.8 + y, Math.sin(a) * 0.85, 0.034, 0.034, 0.034, 0xc2352d); } }
  if (t.kind === 'oak') { P('trunk', 0, 0, 0, w, H, w, 0x5b4838, 0, a0); for (let k = 0; k < 5; k++) P('limb', Math.cos(k * 1.257) * 0.12 * w, -0.03, Math.sin(k * 1.257) * 0.12 * w, 0.9, 0.24, 0.9, 0x54412f, 0, -k * 1.257, 0.75); for (let k = 0; k < 4; k++) limb(a0 + k * 1.57, H * 0.72, 0.62, 0.85, 1.0, 0x5b4838); const c = pick([0x4d7a3a, 0x567f3d, 0x466f37]); for (let k = 0; k < 7; k++) { const a = a0 + k * 1.05, q = k < 6 ? 0.62 : 0; P('blob', Math.cos(a) * q, H + (k === 6 ? 0.42 : 0.08 + 0.12 * (k % 2)), Math.sin(a) * q, 0.82, 0.68, 0.82, c, 0, a); } }
  if (t.kind === 'ash') { P('trunk', 0, 0, 0, w, H * 0.85, w, 0x9a9a8c, 0, a0); const c = pick([0x7ea253, 0x88ab5c, 0x769a50]); for (let k = 0; k < 4; k++) { const a = a0 + k * 1.57, l = 0.62 + 0.1 * (k % 2); limb(a, H * 0.62, l, 0.5, 0.75, 0x9a9a8c); const [x, y, z] = tip(a, H * 0.62, l, 0.5); P('blob', x * 1.15, y + 0.12, z * 1.15, 0.62, 0.72, 0.62, c, 0, a); } P('blob', 0, H + 0.12, 0, 0.6, 0.78, 0.6, c); }
  if (t.kind === 'beech') { // a smooth grey pillar that flares at the foot, long limbs going up, and flat layers of leaves
    P('trunk', 0, 0, 0, w, H * 0.96, w * 0.96, 0xa3a7a4, 0, a0); for (let k = 0; k < 4; k++) P('limb', Math.cos(k * 1.57 + a0) * 0.1 * w, -0.02, -Math.sin(k * 1.57 + a0) * 0.1 * w, 1.15, 0.2, 1.15, 0x999d9a, 0, k * 1.57 + a0, 0.55); const c = pick([0x5f8f3e, 0x689a44, 0x588639]);
    for (let k = 0; k < 6; k++) { const a = a0 + k * 1.05, l = 0.66 + 0.1 * (k % 2), y = H * (0.6 + 0.05 * (k % 3)); limb(a, y, l, 0.72, 0.85, 0xa3a7a4); const [x, yy, z] = tip(a, y, l, 0.72); P('blob', x * 1.12, yy + 0.06, z * 1.12, 0.66, 0.4, 0.66, k % 2 ? c : 0x74a34c, 0, a); }
    P('blob', 0, H + 0.02, 0, 0.8, 0.5, 0.8, c); P('blob', 0.08, H + 0.32, -0.05, 0.56, 0.42, 0.56, 0x74a34c, 0, a0); }
  if (t.kind === 'lime') { // a tall round head on a fluted stem, and a ruff of thin red shoots at its foot
    P('trunk', 0, 0, 0, w, H * 0.94, w, 0x77705c, 0, a0); for (let k = 0; k < 9; k++) { const a = a0 + k * 0.7; P('limb', Math.cos(a) * 0.098 * w, 0.02, -Math.sin(a) * 0.098 * w, 0.42, H * 0.7, 0.42, k % 2 ? 0x6a634f : 0x857d67, 0, a, 0.03); }
    for (let k = 0; k < 4; k++) limb(a0 + k * 1.57, H * 0.66, 0.6, 0.6, 0.8, 0x77705c); const c = pick([0x86ad4a, 0x8fb553, 0x7ca244]); for (let k = 0; k < 6; k++) { const a = a0 + k * 1.05; P('blob', Math.cos(a) * 0.4, H * 0.86 + 0.1 * (k % 2), Math.sin(a) * 0.4, 0.62, 0.62, 0.62, k % 2 ? c : 0x99bd5e, 0, a); } P('blob', 0, H + 0.24, 0, 0.74, 0.76, 0.74, c); P('blob', 0, H * 0.98, 0, 0.86, 0.6, 0.86, c);
    for (let k = 0; k < 13; k++) { const a = r() * G, q = 0.13 * w + r() * 0.06; P('limb', Math.cos(a) * q, 0, -Math.sin(a) * q, 0.26, 0.3 + r() * 0.26, 0.26, 0x9a4a3a, 0, a, -0.12 - r() * 0.3); if (k % 3 === 0) P('blob', Math.cos(a) * (q + 0.1), 0.38, -Math.sin(a) * (q + 0.1), 0.13, 0.13, 0.13, c, 0, a); } }
  if (t.kind === 'birch') { // a white stem that thins away to nothing inside its own leaves, fine branches going up, and thin twigs hanging from the ends of them
    const top = H * 1.05, deep = Math.min(1.5, H * 0.56), lo = top - deep, stem = top - deep * 0.42, wide = (y) => w * (1.02 - 0.37 * (y / stem)); P('trunk', 0, 0, 0, w, stem, w, 0xe9e6dc, 0, a0); P('limb', 0, stem - 0.02, 0, w * 1.78, deep * 0.44, w * 1.78, 0xdcd8cb, 0, a0);
    for (let y = 0.12, k = 0; y < stem - 0.12; y += 0.17 + 0.06 * (k % 3), k++) P('ring', 0, y, 0, wide(y), 1 + (k % 3), wide(y), 0x3a3632, 0, r() * G);
    const c = pick([0x9dc05f, 0xa9c866, 0x93b657]), n = 9; for (let k = 0; k < n; k++) { const u = k / (n - 1), a = a0 + k * 2.4, y = lo + 0.2 + u * (deep - 0.14), q = k === n - 1 ? 0 : 0.38 * Math.sin(Math.PI * (0.28 + 0.62 * u)), z = 0.36 + 0.16 * Math.sin(Math.PI * (0.25 + 0.6 * u)); if (q > 0.1) limb(a, y - 0.3, 0.42, 0.75, 0.55, 0xcfcabb); P('blob', Math.cos(a) * q, y, -Math.sin(a) * q, z, z * 1.12, z, c, 0, a); for (let j = 0; j < 2; j++) { const b = a + (j - 0.5) * 1.1; if (q > 0.1) P('strand', Math.cos(b) * (q + z * 0.4), y + 0.02, -Math.sin(b) * (q + z * 0.4), 0.7, 0.36 + 0.14 * r(), 0.7, c); } } }
  if (t.kind === 'hazel') { const c = pick([0x86ab52, 0x7da24c, 0x90b25a]); for (let k = 0; k < 8; k++) { const a = a0 + k * 0.785, lean = 0.14 + 0.16 * (k % 3) / 2; P('limb', Math.cos(a) * 0.09, 0, -Math.sin(a) * 0.09, 0.62, H * (0.9 + 0.12 * (k % 2)), 0.62, k % 2 ? 0x8b7253 : 0x9a8060, 0, a, -lean); const [x, y, z] = tip(a, 0, H, lean); if (k % 2) P('blob', x * 1.1, y * 0.96, z * 1.1, 0.5, 0.44, 0.5, c, 0, a); } P('blob', 0, H + 0.14, 0, 0.55, 0.46, 0.55, c); }
  if (t.kind === 'willow') { P('trunk', 0, 0, 0, w, H, w, 0x7f7462, 0, a0); for (let k = 0; k < 4; k++) limb(a0 + k * 1.57, H * 0.75, 0.55, 0.8, 0.8, 0x7f7462); const c = pick([0xa9ba72, 0x9fb169, 0xb2c17c]); for (let k = 0; k < 5; k++) { const a = a0 + k * 1.57, q = k < 4 ? 0.4 : 0; P('blob', Math.cos(a) * q, H + (k === 4 ? 0.34 : 0.14), Math.sin(a) * q, 0.68, 0.46, 0.68, c, 0, a); } for (let k = 0; k < 26; k++) { const a = a0 + k * 0.2417, q = 0.5 + 0.1 * (k % 3); P('strand', Math.cos(a) * q, H + 0.06 - 0.06 * (k % 3), Math.sin(a) * q, 1, 0.75 + 0.4 * ((k * 7) % 5) / 5, 1, k % 2 ? c : 0x93a660); } }
  return out;
}
// One that the lightning struck, and that burned from the inside afterwards. The fire went up one side of it: there the bark is off in a long pale strip,
// the wood is black, and the branches are dead. The other side lives. k: how far the burning has got, 0 to 1; days: how long ago it was
export const BURNS_H = 3;
export const burntBy = (S, now) => (S && S.struck ? { k: Math.min(1, Math.max(0, (now - S.struck) / (BURNS_H * 3600_000))), days: Math.max(0, (now - S.struck) / 86400_000) } : null);
export const burntSide = (t) => Math.atan2(-t.x, -t.z) + 0.5 * Math.sin(t.rot * 7); // toward the middle of the island, more or less: x is the sine of it and z the cosine
const CHAR = 0x1d1a18, mixed = (c, d, k) => { const f = (sh) => Math.round(((c >> sh) & 255) * (1 - k) + ((d >> sh) & 255) * k) << sh; return f(16) | f(8) | f(0); }, dark = (c, k) => mixed(c, CHAR, k);
const reach = (x) => { const l = x.geo === 'limb' || x.geo === 'twig' ? x.sy : 0, lean = -(x.rz || 0); return [x.x + Math.cos(x.ry || 0) * Math.sin(lean) * l, x.z - Math.sin(x.ry || 0) * Math.sin(lean) * l]; }; // where the far end of it is
// a part of it as the fire left it, or null if it is gone
export function scorched(t, x, b) {
  if (x.geo === 'trunk') return { ...x, c: dark(x.c, 0.3 * b.k) }; if (x.geo === 'ring') return x;
  if (x.geo === 'cone') { const n = Math.round((x.y - 0.98 - t.up) / 0.4); return b.k < 0.3 || n > 1 ? x : n < 1 ? null : { ...x, c: mixed(x.c, 0x6b4a2c, 0.75 * b.k) }; } // a pine: the lowest of it burned off, and the next went brown
  const a = burntSide(t), [ex, ez] = reach(x), side = Math.sin(a) * ex + Math.cos(a) * ez, off = Math.hypot(ex, ez), into = off > 0.05 ? side / off : 0, wood = x.geo === 'limb' || x.geo === 'twig';
  if (into < 0.3 || b.k < 0.3) return x;
  return wood ? { ...x, c: dark(x.c, 0.9 * b.k) } : null; // no leaf, bud or tail on that side
}
// what the fire added: the strip, the black, the hollow at the foot, and the ash round it until the rain has taken it
export function burnMarks(t, b, ground) {
  const K = KINDS[t.kind], H = K.h + t.up, w = K.wide, a0 = burntSide(t), r = dice(Number(t.id.slice(1)) * 331 + 5), out = [], R = (y) => w * (0.135 - 0.05 * Math.min(1, y / H));
  const on = (a, y, sx, sy, sink, c) => { const q = R(y) - sink; out.push({ geo: 'wedge', x: Math.sin(a) * q, y, z: Math.cos(a) * q, sx, sy, sz: sx, c }); };
  if (b.k > 0.15) for (let i = 0; i < 15; i++) { const u = i / 14, a = a0 + (u - 0.5) * 3.6, mid = 1 - Math.abs(u - 0.5) * 2, tall = b.k * (0.12 + 0.62 * mid * mid + 0.16 * r()) * Math.min(H, 2.2) * 0.62; on(a, tall * 0.75, w * 0.045, tall, w * 0.034, i % 3 ? CHAR : 0x2b2522); } // tongues of black, highest in the middle
  const n = Math.ceil(H / 0.045), twist = (y) => a0 + 0.55 * (y / H) + 0.05 * Math.sin(y * 9); for (let i = 0; i <= n; i++) { const y = 0.3 + (H * 0.94 - 0.3) * (i / n), a = twist(y), thin = 0.6 + 0.4 * Math.sin(i * 0.61); on(a, y, w * 0.036 * (0.8 + 0.3 * thin), 0.24, w * 0.017, b.k > 0.3 ? 0x2b2522 : 0x6d5236); on(a, y, w * 0.025 * (0.85 + 0.25 * thin), 0.2, w * 0.003, y < 0.9 && b.k > 0.5 ? dark(K.heart, 0.55) : K.heart); } // the bark off from top to foot, turning a little as it comes down
  if (b.k > 0.3 && t.kind === 'pine') for (let i = 0; i < 7; i++) { const a = a0 + (r() - 0.5) * 2.4, y = 0.72 + t.up + 0.09 * i; out.push({ geo: 'limb', x: 0, y, z: 0, sx: 0.45, sy: 0.3 + 0.3 * r(), sz: 0.45, ry: a - Math.PI / 2, rz: -(1.15 + 0.3 * r()), c: 0x2b2522 }); } // dead boughs, where the needles were
  if (b.k > 0.5) { on(a0, 0.16, w * 0.062, 0.24, w * 0.036, 0x080706);
    const left = Math.max(0, 1 - b.days / 14); if (left > 0.05) for (let i = 0; i < 46; i++) { const a = a0 + (r() - 0.5) * (i < 26 ? 2.4 : 6), q = w * 0.14 + r() * 0.34, x = Math.sin(a) * q, z = Math.cos(a) * q, size = (0.018 + 0.036 * r()) * (0.5 + 0.5 * left); out.push({ geo: 'wedge', x, y: ground(x, z), z, sx: size, sy: 0.008, sz: size * (0.6 + 0.4 * r()), c: i % 3 ? 0x34302d : 0x85817b }); } }
  return out;
}
export function makeTrees(THREE, scene, windy = null) {
  const up = (g) => { g.translate(0, 0.5, 0); return g; };
  const geos = { trunk: up(new THREE.CylinderGeometry(0.085, 0.135, 1, 14)), limb: up(new THREE.CylinderGeometry(0.028, 0.048, 1, 6)), blob: leafy(THREE, [[0, 0, 0, 0.6]], 84, 0.15, 3), cone: lit(THREE, new THREE.ConeGeometry(0.55, 0.95, 16, 3), 0.62, 1.12), strand: new THREE.CylinderGeometry(0.026, 0.006, 1, 5).translate(0, -0.5, 0), ring: new THREE.CylinderGeometry(0.1335, 0.1345, 0.022, 9, 1, true, 0, 2.2), stump: up(new THREE.CylinderGeometry(0.125, 0.14, 1, 11)), face: new THREE.CylinderGeometry(0.112, 0.112, 1, 11), wedge: new THREE.SphereGeometry(1, 9, 6), twig: up(new THREE.CylinderGeometry(0.72, 1, 1, 5, 1, true)), bud: new THREE.OctahedronGeometry(1), bare: new THREE.CylinderGeometry(0.026, 0.006, 1, 5).translate(0, -0.5, 0), tail: new THREE.CylinderGeometry(0.026, 0.006, 1, 5).translate(0, -0.5, 0), leaf: leafShape(THREE) };
  for (const k of Object.keys(geos)) if (!geos[k].attributes.color) white(THREE, geos[k]);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, vertexColors: true, side: THREE.DoubleSide }), airy = {}, look = new Map(TREES.map((t) => [t.id, parts(t)])); if (windy) for (const k of Object.keys(AIR)) airy[k] = windy(mat.clone(), AIR[k]);
  const m = new THREE.Matrix4(), tm = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), ax = new THREE.Vector3(), col = new THREE.Color(), col2 = new THREE.Color();
  let near = 1, meshes = [], state = {}, sig = null, first = true, season = -1; const falling = new Map(), stood = { at: -1, of: new Map() };
  // the ones that shed: their leaves turn, come away the thick of it first and then one by one until there is none, and the bare wood under them shows (branches.js). In spring buds, then leaves
  const mixc = (a, b, k) => col.set(a).lerp(col2.set(b), Math.min(1, Math.max(0, k))).getHex(), sixHours = (now) => Math.floor((now > 1e11 ? now : Date.now()) / 21600_000), wood = new Map();
  const TWIG = { willow: 0xb59a4a, birch: 0x5a3f3a }, BUD = { ash: 0x2a2624, lime: 0xa23f36, beech: 0x9a6238, oak: 0x94663c, birch: 0x7a5a3c, hazel: 0x8f9a4c, willow: 0xb08a3c }, YOUNG = 0xa4c659, some = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  // the twigs hold still in the wind, so what hangs from the end of one swings from there ('bare', and 'tail' for a hazel's) and is not blown along with the leaves
  function crown(t, all, when, size, add) {
    const on = leafOn(t.kind, when), turn = turned(t.kind, when), leafC = (all.find((x) => x.geo === 'blob') || {}).c, small = 1 / t.s; if (on < 0.98 && !wood.has(t.id)) wood.set(t.id, branches(t.kind, t.id, all)); const B = wood.get(t.id);
    all.forEach((x, i) => {
      if (x.geo === 'blob') { if (on > 0.8 + 0.17 * some(i, 3)) add(t, { ...x, c: mixc(x.c, AUTUMN[t.kind], turn) }, size); }
      else if (x.geo === 'strand') { if (on > 0.8 + 0.17 * some(i, 5)) add(t, { ...x, c: mixc(x.c, AUTUMN[t.kind], turn) }, size); }
      else if (i === 0 && on < 0.98) add(t, { ...x, sy: x.sy * B.stop }, size); else add(t, x, size);
    });
    if (on > 0.98) return;
    const [bud, green] = buds(t.kind, when), [tail, gold] = catkins(t.kind, when);
    for (const x of B.wood) add(t, x, size);
    B.tips.forEach(({ p: [x, y, z], d }, i) => {
      const R = (k) => some(i + 1, k), a = R(1) * G;
      if (TWIG[t.kind]) { const long = t.kind === 'willow' ? 0.35 + 0.5 * R(2) : 0.12 + 0.2 * R(2); add(t, { geo: 'bare', x, y, z, sx: 0.24, sy: Math.min(long, y - 0.12), sz: 0.24, c: mixc(TWIG[t.kind], turn > 0 ? AUTUMN[t.kind] : leafC, on) }, size); }
      if (bud && on < 0.6) { const b = (0.009 + 0.011 * bud) * small ** 0.5, c = mixc(BUD[t.kind], YOUNG, green); for (let k = 0; k < 2; k++) add(t, { geo: 'bud', x: x - d[0] * 0.07 * k, y: y - d[1] * 0.07 * k, z: z - d[2] * 0.07 * k, sx: b, sy: b * 1.9, sz: b, ry: Math.atan2(-d[2], d[0]), rz: -Math.acos(Math.max(-1, Math.min(1, d[1]))), c }, size); }
      if (tail > 0.02 && t.kind === 'hazel' && R(4) < 0.6) for (let k = 0; k < 2; k++) add(t, { geo: 'tail', x: x + 0.02 * k, y, z: z - 0.015 * k, sx: 0.5, sy: (0.05 + 0.13 * tail) * (0.8 + 0.4 * R(5 + k)), sz: 0.5, c: mixc(0x8f7d55, 0xe0cc58, gold) }, size);
      if (tail > 0.02 && t.kind === 'willow') for (let k = 0; k < 2; k++) add(t, { geo: 'bud', x: x + 0.012, y: y - 0.1 - 0.13 * k, z, sx: 0.017 * tail, sy: 0.03 * tail, sz: 0.017 * tail, c: mixc(0xd9dad4, 0xe6d35a, gold) }, size);
      for (let k = 0; k < 8; k++) if (on > 0.02 + 0.85 * R(10 + k)) { const u = 0.045 * k, open = Math.min(1, 0.4 + on), l = 0.125 * small ** 0.4 * (0.75 + 0.5 * R(20 + k)) * (turn > 0 ? 1 : open); add(t, { geo: 'leaf', x: x - d[0] * u + 0.13 * (R(30 + k) - 0.5), y: y - d[1] * u - 0.02, z: z - d[2] * u + 0.13 * (R(40 + k) - 0.5), sx: l * (t.kind === 'willow' ? 0.45 : 1), sy: l, sz: l * (t.kind === 'willow' ? 1.5 : 1), rx: 0.5 + 0.9 * R(50 + k), ry: a + k * 1.7, c: mixc(mixc(leafC, YOUNG, turn > 0 ? 0 : 1 - on), AUTUMN[t.kind], turn) }, size); }
    });
  }
  // a pine or a yew out in the open has branches down to the ground, so he keeps further off; in the wood they start over his head
  const solids = TREES.map((t) => ({ x: t.x, z: t.z, r: t.kind === 'hazel' ? 0.28 : t.thick * 0.62 + 0.06 + (!t.big && (t.kind === 'yew' || t.kind === 'pine') ? 0.35 : 0), id: t.id, r0: 0, home: Math.hypot(t.x, t.z) < 15.4 }));
  const tall = TREES.map((t) => ({ x: t.x, z: t.z, r: t.big ? 0.16 * t.s : 0.62 * t.s, id: t.id, top: t.y + t.tall + 0.5 * t.s })); for (const o of [...solids, ...tall]) { o.r0 = o.r; o.x0 = o.x; }
  // (measured on the ground as it is now, not as it was first drawn: that once pulled the hazel stems down and out from under their own twigs)
  // on a bank the foot of the trunk goes down to the ground on the low side: how far, in the tree's own measure
  const deep = new Map(TREES.map((t) => { const r = 0.15 * t.s * KINDS[t.kind].wide; let d = 0; for (let i = 0; i < 8; i++) d = Math.max(d, t.y - groundAt(t.x + Math.cos(i * 0.785) * r, t.z + Math.sin(i * 0.785) * r)); return [t.id, d / t.s]; }));
  const rooted = (t, x) => { if (!(x.geo === 'trunk' || x.geo === 'stump' || x.geo === 'limb') || x.y > 0.05) return x; const d = deep.get(t.id) || 0; if (Math.abs(x.rz || 0) > 0.35) return { ...x, y: x.y + (groundAt(t.x + x.x * t.s, t.z + x.z * t.s) - t.y) / t.s }; if (d <= 0.01) return x; const l = -(x.rz || 0), a = x.ry || 0, k = Math.tan(l) * d; return { ...x, x: x.x - Math.cos(a) * k, y: x.y - d, z: x.z + Math.sin(a) * k, sy: x.sy + d / Math.cos(l) }; }; // it is made longer along its own line, so that the top of it stays where the twigs begin
  // a felled one lies along the ground where it fell, up the bank or down it
  const fallen = (t, dir) => { const L = t.tall * 0.75; return 1.53 - Math.atan((groundAt(t.x + Math.sin(dir) * L, t.z + Math.cos(dir) * L) - t.y) / L); };
  function draw(now) {
    let lists = {}; const add = (t, part0, size, tilt, dir) => { const part = tilt ? part0 : rooted(t, part0); // tilt: how far over it has gone, toward dir
      const z = size * t.s; tm.compose(p.set(t.x, t.y - 0.02, t.z), tilt ? q.setFromAxisAngle(ax.set(Math.cos(dir), 0, -Math.sin(dir)), tilt) : q.identity(), s.set(z, z, z));
      m.compose(p.set(part.x, part.y, part.z), q2.setFromEuler(e.set(part.rx || 0, part.ry || 0, part.rz || 0, 'YXZ')), s.set(part.sx, part.sy, part.sz)); (lists[part.geo] = lists[part.geo] || []).push([tm.clone().multiply(m), part.c]); }, when = now > 1e11 ? now : Date.now(), at6 = sixHours(when);
    if (stood.at !== at6) { stood.at = at6; stood.of.clear(); }
    // a crown standing as it was is not worked out again: there are thousands of twigs, and a tree coming down is drawn many times over
    const stand = (t, all, add, key) => { let had = stood.of.get(key); if (!had) { const was = lists; lists = {}; crown(t, all, when, 1, add); had = lists; lists = was; stood.of.set(key, had); } for (const [g, l] of Object.entries(had)) { const to = lists[g] = lists[g] || []; for (const x of l) to.push(x); } };
    for (const t of TREES) {
      const S = state[t.id], K = KINDS[t.kind], all = look.get(t.id);
      if (!S || !S.down) {
        const b = burntBy(S, when), put = b ? (o, x, size) => { const y = scorched(o, x, b); if (y) add(o, y, size); } : add;
        if (sheds(t.kind)) stand(t, all, put, b ? `${t.id}/${b.k.toFixed(2)}` : t.id); else for (const x of all) put(t, x, 1);
        if (b) for (const x of burnMarks(t, b, (dx, dz) => (groundAt(t.x + dx * t.s, t.z + dz * t.s) - t.y + 0.022) / t.s)) add(t, x, 1);
        if (S && S.cut > 0.02) { const d = 0.135 * K.wide, a = S.side || 0, k = Math.min(1, S.cut); add(t, { geo: 'wedge', x: Math.sin(a) * d * 0.52, y: 0.3 / t.s + 0.1, z: Math.cos(a) * d * 0.52, sx: d * 0.6, sy: 0.03 + 0.1 * k, sz: d * 0.6, c: K.heart }, 1); }
        if (S && S.bare) { const a = (S.side || 0) + 0.9, d = 0.12 * K.wide; add(t, { geo: 'wedge', x: Math.sin(a) * d * 0.62, y: 0.62, z: Math.cos(a) * d * 0.62, sx: d * 0.75, sy: 0.2, sz: d * 0.75, c: K.heart }, 1); }
        if (S && S.low) { const a = S.low.side || 0, d = 0.135 * K.wide, n = Math.min(3, S.low.n || 1); add(t, { geo: 'wedge', x: Math.sin(a) * d * 0.56, y: 0.13 + 0.03 * n, z: Math.cos(a) * d * 0.56, sx: d * 0.62, sy: 0.07 + 0.035 * n, sz: d * 0.62, c: K.under || 0x8a5a38 }, 1); } // the bark is off low down, and what was under it is darker and redder than the wood
        continue;
      }
      // what is left standing, and what lies on the ground
      const h = 0.24 / t.s, bark = S.struck ? dark(all[0].c, 0.7) : all[0].c; if (t.kind === 'hazel') for (let k = 0; k < 7; k++) add(t, { geo: 'stump', x: Math.cos(k * 0.9) * 0.1, y: 0, z: Math.sin(k * 0.9) * 0.1, sx: 0.3, sy: h * (0.7 + 0.1 * (k % 3)), sz: 0.3, c: K.heart }, 1);
      else { add(t, { geo: 'stump', x: 0, y: 0, z: 0, sx: K.wide, sy: h, sz: K.wide, c: bark }, 1); add(t, { geo: 'face', x: 0, y: h, z: 0, sx: K.wide, sy: 0.012, sz: K.wide, c: K.heart }, 1); }
      const f = falling.get(t.id), u = f ? Math.min(1, (now - f) / 1900) : 1, dir = S.dir || 0, tilt = fallen(t, dir) * u * u, left = S.logs0 ? S.logs / S.logs0 : 0;
      if (left > 0) { const had = S.down > 1e11 ? S.down : when, bareNow = sheds(t.kind) && leafOn(t.kind, had) < 0.6, leafy = (u < 1 || now - S.down < 40 * 3600_000) && !bareNow; if (bareNow && left >= 1) { if (!wood.has(t.id)) wood.set(t.id, branches(t.kind, t.id, all)); for (const x of wood.get(t.id).wood) add(t, { ...x, y: x.y + 0.14 }, 1, tilt, dir); } for (const x of all) { const solid = x.geo === 'trunk' || x.geo === 'limb' || x.geo === 'ring'; if (!solid && (!leafy || left < 1)) continue; if (x.geo === 'ring' && x.y > (K.h + t.up) * left) continue; if (x.geo === 'limb' && left < 1) continue; add(t, { ...x, x: x.x, y: x.y + 0.14, ...(x.geo === 'trunk' ? { c: bark, sy: x.sy * left * (bareNow && left >= 1 ? wood.get(t.id).stop : 1) } : {}), ...(!solid && u >= 1 ? { sx: x.sx * 0.8, sy: x.sy * 0.8, sz: x.sz * 0.55 } : {}) }, 1, tilt, dir); } }
      // it comes again: shoots from the root, or a seedling beside it
      if (S.grown > 0.03) { const o = { ...t, x: t.x + (S.seedling ? 0.45 : 0), z: t.z + (S.seedling ? 0.3 : 0) }; const z = Math.max(0.1, S.grown); if (sheds(t.kind)) crown(o, all, when, z, add); else for (const x of all) add(o, x, z); }
    }
    for (const x of meshes) { scene.remove(x); x.dispose(); } meshes = [];
    for (const [geo, l] of Object.entries(lists)) { const im = new THREE.InstancedMesh(geos[geo], airy[geo] || mat, l.length); l.forEach(([mm, c], i) => { im.setMatrixAt(i, mm); im.setColorAt(i, col.set(c)); }); im.frustumCulled = false; scene.add(im); meshes.push(im); }
    for (const l of [solids, tall]) for (const o of l) { const S = state[o.id], gone = S && S.down && S.grown < 0.5; o.x = gone ? 9999 : o.x0; }
  }
  draw(0);
  return {
    solids, tall, others: [],
    // the view never sits inside a tree or right up against one: it comes in past it, along the line to him, and eases out again after
    keepOut(camera, to, dt, over = false) { // over: it is up above the tops of them, where there is nothing to come past
      const dx = camera.position.x - to.x, dz = camera.position.z - to.z, L = Math.hypot(dx, dz) || 1; let most = 1;
      if (!over) for (const o of tall.concat(this.others)) { const ox = o.x - to.x, oz = o.z - to.z, u = (ox * dx + oz * dz) / (L * L), off = Math.hypot(ox - dx * u, oz - dz * u), R = o.r + 0.55; if (off < R && u * L > L - 2.4 - R && u * L < L + R) most = Math.min(most, (u * L - Math.sqrt(R * R - off * off)) / L); }
      const want = Math.max(Math.min(1, 3.4 / L), most); near += (want - near) * (want < near ? 1 - Math.exp(-dt * 14) : 1 - Math.exp(-dt * 1.6)); if (near < 0.999) camera.position.lerp(to, 1 - near);
    },
    set(next, now) { const s2 = JSON.stringify(next || {}) + sixHours(now) + Object.values(next || {}).map((S) => { const b = burntBy(S, now); return b ? `/${Math.floor(b.k * 8)}` : ''; }).join(''); if (s2 === sig) return; season = sixHours(now); for (const [id, S] of Object.entries(next || {})) if (S.down && !first && !(state[id] && state[id].down)) falling.set(id, now); sig = s2; first = false; state = next || {}; draw(now); },
    update(now) { if (sixHours(now) !== season) { season = sixHours(now); draw(now); } if (!falling.size) return; draw(now); for (const [id, at] of falling) if (now - at > 2100) falling.delete(id); },
  };
}

// Sample a fork from the same seeded crown used when the leaves come off.
// Return four joined segments so stock changes always remove one whole fork.
export function windfallSource(t) {
  const all = parts(t);
  if (t.kind === 'pine' || t.kind === 'yew') {
    const limbs = all.filter(p => p.geo === 'limb');
    return i => {
      const limb = limbs[i % limbs.length];
      return Array.from({length:4}, (_, j) => ({
        a:[j/4,0], b:[(j+1)/4,0], c:limb.c, radius:0.048 * (1 - j * 0.1) * (0.6 + limb.sx * 0.6)
      }));
    };
  }
  const wood = branches(t.kind, t.id, all).wood;
  const key = (x,y,z) => [x,y,z].map(n => Math.round(n*1e6)).join('/');
  const starts = new Map(), end = p => {
    const len = p.sy / 1.03, h = -Math.sin(p.rz)*len;
    return [p.x + h*Math.cos(p.ry), p.y + len*Math.cos(p.rz), p.z - h*Math.sin(p.ry)];
  };
  for (const p of wood) {
    const k = key(p.x,p.y,p.z);
    if (!starts.has(k)) starts.set(k,[]);
    starts.get(k).push(p);
  }
  const children = p => starts.get(key(...end(p))) || [];
  const forks = wood.filter(p => children(p).length >= 2 && children(p).some(q => children(q).length));
  return i => {
    const first = forks[i % forks.length], pair = children(first);
    const next = pair.find(q => children(q).length), side = pair.find(q => q !== next);
    const last = children(next)[0];
    // Lay the fork flat, retaining the angles between adjacent segments.
    const scale = 1 / (first.sy + next.sy + last.sy);
    const turn = (p,q) => Math.acos(Math.min(1,Math.max(-1,
      Math.cos(p.rz)*Math.cos(q.rz) + Math.sin(p.rz)*Math.sin(q.rz)*Math.cos(p.ry-q.ry))));
    const segment = (p,a,angle) => ({
      a, b:[a[0]+Math.cos(angle)*p.sy*scale,a[1]+Math.sin(angle)*p.sy*scale],
      c:p.c, radius:Math.max(0.013,Math.min(0.06,p.sx*scale))
    });
    const sign = i%2 ? -1 : 1, angle = sign*turn(first,next);
    const root = segment(first,[0,0],0), arm = segment(next,root.b,angle);
    return [root,arm,segment(side,root.b,-sign*turn(first,side)),segment(last,arm.b,angle-sign*turn(next,last))];
  };
}

// Reproduce the original layout without consuming the shared tree generator.
const clearingSeed = homeDice.seed();
export function clearingLayout() {
  const rand = dice(clearingSeed);
  let guard;
  const rocks = [];
  guard = 0;
  while (rocks.length < 34 && guard++ < 3000) {
    const a = rand() * Math.PI * 2, r = 3 + Math.sqrt(rand()) * 12;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!free(x, z, 2.2)) continue;
    rocks.push({ x, z, y: heightAt(x, z), s: 0.35 + rand() * rand() * 1.6, rot: rand() * 6 });
  }
  // The old renderer rolled two tilts per rock before scattering flowers.
  for (const rock of rocks) { rock.tiltX = rand() * 0.6; rock.tiltZ = rand() * 0.6; }
  // flower patches in the low, open ground
  const cols = [0, 1, 2, 3, 4]; // one kind of flower to a patch: see FLOWERS
  const flowers = [];
  guard = 0;
  while (flowers.length < 200 && guard++ < 6000) {
    const cx = Math.cos(rand() * 6.28) * (3 + rand() * 11), cz = Math.sin(rand() * 6.28) * (3 + rand() * 11);
    const col = cols[Math.floor(rand() * cols.length)];
    for (let k = 0; k < 7; k++) {
      const x = cx + (rand() - 0.5) * 1.6, z = cz + (rand() - 0.5) * 1.6;
      if (!free(x, z, 1.8) || heightAt(x, z) > 1.1) continue;
      flowers.push({ x, z, y: heightAt(x, z), col, patch: guard });
    }
  }
  return { rocks, flowers };
}
