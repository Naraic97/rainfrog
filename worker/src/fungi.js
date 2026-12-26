// Ordinary mushrooms, the kinds that really come up in woods and on dead logs, each in its own weather. Some are good, some hurt, one is no food at all.
// He is told how they look, smell and taste, and what his belly did afterwards. Never which is which.
import * as life from '../../docs/life.js';
import { EATS } from './trip.js';
const H = 3600_000, W = (v) => Math.round((((v + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI) * 1000) / 1000;
const P = (shape, size, pos, color, rot = [0, 0, 0]) => ({ shape, size, pos, rot: rot.map(W), color, metal: 0, glow: false, seg: 10 });
const cap = (x, z, h, r, top, stem, under, o = {}) => [P('cylinder', [r * (o.st || 0.36), h, r * (o.st || 0.36)], [x, h / 2, z], stem), P('dome', [r * 1.15, r * (o.hi || 0.75), r * 1.15], [x, h - 0.01, z], top), P('cylinder', [r * 1.06, 0.018, r * 1.06], [x, h, z], under)];
// the ones that grow out of wood are only ever on wood that is really there to be seen: the fallen trunk in the deep wood (docs/wilds.js), on the side away from the flat brackets
const TRUNK = () => { const W = life.PLACES.wood; return { x: W.x + 1.9, z: W.z + 1.2, ry: 0.7 }; };
export function onTrunk(up, rnd = Math.random) {
  const T = TRUNK(), ax = Math.cos(T.ry), az = -Math.sin(T.ry), nx = -Math.sin(T.ry), nz = -Math.cos(T.ry), at = (u) => ({ x: Math.round((T.x + ax * u + nx * 0.27) * 100) / 100, z: Math.round((T.z + az * u + nz * 0.27) * 100) / 100 });
  const free = [-0.85, 0, 0.85].map(at).filter((p) => !up.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < 0.4)); if (!free.length) return null;
  const p = free[Math.floor(rnd() * free.length)]; return { ...p, place: 'wood', grows: { ...p, a: Math.round(Math.atan2(nx, nz) * 1000) / 1000 } };
}
const shelf = (y, a, s, c, u) => [P('dome', [0.42 * s, 0.12 * s, 0.3 * s], [Math.sin(a) * 0.05, y, 0.12 + Math.cos(a) * 0.03], c, [0.15, a, 0]), P('cylinder', [0.38 * s, 0.018, 0.27 * s], [Math.sin(a) * 0.05, y - 0.005, 0.12], u, [0.15, a, 0])];
export const KINDS = [
  { id: 'frill', at: ['wood', 'hill'], life: 90, when: (c) => c.t >= 4 && c.t < 21 && c.wet >= 1.5, name: 'some frilled yellow mushrooms', note: 'The colour of an egg yolk, shaped like a trumpet somebody trod on, with folds running down the stem. They smell faintly of fruit.', close: 'Under the cap there are no gills, only blunt folds that fork and run on down the stem.', taste: 'Firm, a little peppery, and then somehow like fruit.', does: 'good', belly: 15, model: [P('frustum', [0.12, 0.26, 0.34], [-0.14, 0.13, 0], '#e2a72e'), P('frustum', [0.1, 0.2, 0.28], [0.15, 0.1, 0.06], '#eab53f', [0, 0, 0.1]), P('torus', [0.33, 0.12, 0.33], [-0.14, 0.26, 0], '#efbf52', [1.5708, 0, 0]), P('torus', [0.27, 0.12, 0.27], [0.15, 0.2, 0.06], '#f3c860', [1.5708, 0, 0])] },
  { id: 'shelf', at: ['wood'], onWood: true, life: 120, when: (c) => c.t >= -2 && c.t < 16 && c.wet >= 1, name: 'soft grey shelves of mushroom', note: 'Growing one above another out of dead wood, like ears. Grey-blue on top, white and finely pleated below.', close: 'The pale gills run right down on to the short stem at the side.', taste: 'Mild and chewy, a bit like bark that has changed its mind.', does: 'good', belly: 17, model: [...shelf(0.1, 0.3, 1, '#7f909f', '#eeeae0'), ...shelf(0.24, -0.4, 0.85, '#8b9bab', '#eeeae0'), ...shelf(0.37, 0.2, 0.65, '#97a6b3', '#eeeae0')] },
  { id: 'velvet', at: ['wood'], onWood: true, life: 110, when: (c) => c.t >= -4 && c.t < 9 && c.wet >= 0.4, name: 'a tuft of slippery orange mushrooms', note: 'Small and shining as if wet, on dark stems as soft as fur. There is frost on the wood round them and they do not seem to have noticed.', close: 'The gills are pale yellow and not crowded, and the stem goes from yellow at the top to nearly black at the foot.', taste: 'Slippery on the outside, and sweet in the middle.', does: 'good', belly: 10, model: [...cap(-0.14, 0, 0.2, 0.2, '#d9822b', '#4a3020', '#f1dba6'), ...cap(0.1, 0.08, 0.26, 0.22, '#e08f35', '#4a3020', '#f1dba6'), ...cap(0.02, -0.13, 0.15, 0.15, '#cf7724', '#4a3020', '#f1dba6')] },
  { id: 'lilac', at: ['wood', 'hill'], life: 90, when: (c) => c.t >= -1 && c.t < 13 && c.wet >= 1, name: 'three stout violet mushrooms', note: 'Thick and heavy, violet all over when young and going brown on top. They smell sweet, almost like flowers.', close: 'The gills are thin and crowded, and violet like the stem. The stem is thick, streaked with paler threads and fatter at the foot. All three are made the same way.', taste: 'Meaty, with a scent that goes up the nose.', does: 'good', belly: 14, model: [...cap(-0.16, 0, 0.17, 0.3, '#8d76a6', '#a894bd', '#b8a4cc', { st: 0.45 }), ...cap(0.15, 0.06, 0.2, 0.27, '#9a7f8f', '#a894bd', '#b8a4cc', { st: 0.45 }), ...cap(0.02, -0.17, 0.12, 0.2, '#8f7ab0', '#a894bd', '#b8a4cc', { st: 0.5 })] },
  { id: 'ball', at: ['hill', 'bugpatch'], life: 130, turns: 34, when: (c) => c.t >= 7 && c.t < 24 && c.wet >= 1.5, name: 'a round white ball growing in the grass', note: 'No stem and no cap, only a ball, cool and tight like a fresh skin. Pressed, it gives and comes back.', close: 'It is the same all the way round, and there is no opening anywhere.', taste: 'Soft as a cushion and hardly tastes of anything.', does: 'good', belly: 20, model: [P('sphere', [0.42, 0.38, 0.42], [0, 0.18, 0], '#f3f0e6'), P('sphere', [0.18, 0.16, 0.18], [0.28, 0.07, 0.1], '#ebe7da')],
    later: { name: 'a brown papery ball full of dust', note: 'It was white before. Now it is dry and light as nothing, and when it is touched it breathes out a puff of brown smoke from a hole in the top.', taste: 'Dust. A whole mouthful of dust, and a long time coughing.', does: 'foul', model: [P('sphere', [0.4, 0.34, 0.4], [0, 0.16, 0], '#8a6b48'), P('torus', [0.1, 0.1, 0.1], [0, 0.33, 0], '#4b3828', [1.5708, 0, 0])] } },
  { id: 'ink', at: ['hill', 'mailbox', 'burrow'], life: 80, turns: 20, when: (c) => c.t >= 4 && c.t < 18 && c.wet >= 1.5, name: 'a tall shaggy white mushroom', note: 'Like an egg on a stick, covered in loose white scales. The very bottom edge is just going pink.', close: 'The gills are packed as tight as pages, white above and going pink at the very edge.', taste: 'Delicate, gone almost before it is chewed.', does: 'good', belly: 12, model: [P('cylinder', [0.07, 0.46, 0.07], [0, 0.23, 0], '#efece2'), P('cylinder', [0.21, 0.26, 0.21], [0, 0.38, 0], '#f4f1e8'), P('dome', [0.215, 0.13, 0.215], [0, 0.5, 0], '#e9dfc8'), P('torus', [0.215, 0.09, 0.215], [0, 0.42, 0], '#e2dccb', [1.5708, 0, 0]), P('torus', [0.2, 0.1, 0.2], [0, 0.26, 0], '#d9b3a6', [1.5708, 0, 0])],
    later: { name: 'a mushroom melting into black ink', note: 'It was white and shaggy before. Now it is dripping away from the edges into a thick black wet that stains whatever it touches and does not wash off a finger.', taste: 'Black slime. It went everywhere.', does: 'foul', model: [P('cylinder', [0.07, 0.4, 0.07], [0, 0.2, 0], '#d8d4c8'), P('dome', [0.36, 0.14, 0.36], [0, 0.36, 0], '#3a3734'), P('torus', [0.34, 0.16, 0.34], [0, 0.35, 0], '#141313', [1.5708, 0, 0]), P('cylinder', [0.4, 0.012, 0.32], [0.04, 0.008, 0.02], '#141313')] } },
  { id: 'spots', at: ['wood', 'log'], life: 100, when: (c) => c.t >= 3 && c.t < 17 && c.wet >= 2, name: 'a red mushroom with white spots', note: 'Bright as a berry. The white spots are loose and come off on a finger, and there is a frill round the stem like a collar.', close: 'The gills are white, and the foot of the stem is swollen, with rough rings round it.', taste: 'Hardly any taste. A bit sweet.', does: 'sway', after: 0.7, lasts: 6, model: [...cap(0, 0, 0.36, 0.44, '#c8301f', '#f2eee2', '#f5f1e4', { st: 0.24 }), P('torus', [0.17, 0.12, 0.17], [0, 0.26, 0], '#f2eee2', [1.5708, 0, 0]), ...[[0.3, 0.6], [1.4, 0.9], [2.5, 0.5], [3.5, 0.95], [4.4, 0.55], [5.4, 0.85], [0, 1.5], [1.9, 0.35], [5.0, 0.3], [3.0, 0.3], [0.7, 0.25]].map(([a, e]) => P('sphere', [0.06, 0.06, 0.06], [Math.cos(a) * Math.cos(e) * 0.245, 0.35 + Math.sin(e) * 0.32, Math.sin(a) * Math.cos(e) * 0.245], '#fbf8ee'))] },
  { id: 'burn', at: ['wood'], life: 90, when: (c) => c.t >= 4 && c.t < 18 && c.wet >= 1.5, name: 'a plain bright red mushroom', note: 'Red cap with no marks on it at all, clean white stem that snaps like chalk.', close: 'The gills are white and brittle, and there is no ring on the stem and nothing round its foot.', taste: 'Hot. Not warm: hot, like biting a nettle, and hotter the longer it stayed.', does: 'sick', after: 0.5, lasts: 3, model: [...cap(-0.1, 0, 0.24, 0.36, '#d6372c', '#f7f4ec', '#f3efe2'), ...cap(0.18, 0.08, 0.17, 0.24, '#dd4a3c', '#f7f4ec', '#f3efe2')] },
  { id: 'pale', at: ['wood', 'hill'], life: 90, when: (c) => c.t >= 6 && c.t < 19 && c.wet >= 2.5, name: 'a smooth pale green mushroom', note: 'Tidy and handsome, silky on top, white underneath, standing in a torn white bag at the bottom of its stem.', close: 'The gills are white, and there is a thin white skirt round the stem.', taste: 'Really quite nice.', does: 'grave', after: 8, lasts: 40, model: [...cap(0, 0, 0.4, 0.38, '#b9c08a', '#eeeede', '#f7f5ea', { st: 0.22 }), P('torus', [0.15, 0.12, 0.15], [0, 0.29, 0], '#f0eee0', [1.5708, 0, 0]), P('sphere', [0.18, 0.14, 0.18], [0, 0.05, 0], '#f4f2e8')] },
  { id: 'hoof', at: ['wood', 'log'], life: 700, gap: 400, when: () => true, name: 'a hard grey hoof off a dead tree', note: 'Shaped just like a hoof, banded grey, and as hard as wood outside. Where it broke away the inside is brown and soft as felt.', close: 'Underneath it is flat and pale brown, with holes so small that they can only just be seen.', taste: 'Bitter, and like chewing a doorstep.', does: 'none', model: [P('dome', [0.44, 0.3, 0.38], [0, 0.04, 0], '#8d8a84'), P('torus', [0.4, 0.12, 0.35], [0, 0.07, 0], '#6d675f', [1.5708, 0, 0]), P('torus', [0.31, 0.12, 0.27], [0, 0.18, 0], '#a7a29a', [1.5708, 0, 0]), P('cylinder', [0.38, 0.03, 0.32], [0, 0.02, 0], '#8a5d38')] },
];
const kind = (id) => KINDS.find((k) => k.id === id);
export const isFungus = (it) => !!(it && it.fungus && kind(it.fungus));
const face = (it) => { const k = kind(it.fungus); return it.turned && k.later ? { ...k, ...k.later } : k; };
// what is to be seen from close to, underneath and all the way round. Once it has turned there is no more to see than its note says
export const closeUp = (it) => (isFungus(it) && !it.turned && kind(it.fungus).close) || '';
export const MAX_UP = 3;
export function fungiStep(sim, m, now, place, rnd = Math.random, keep = 400) {
  const s = m.hap; if (!s) return m; const w = m.weather || {}, dt = Math.min(3, (now - (m.fungiAt || now)) / H), last = m.fungiLast || {};
  // what is up goes on ageing where it stands, and in his hands
  const age = (l) => { const k = isFungus(l) && kind(l.fungus); if (!k || !k.later || l.turned || now - (l.up || l.at) < k.turns * H) return l; const f = k.later; return { ...l, turned: true, name: f.name, note: f.note, model: { v: 1, parts: f.model } }; };
  const upd = (list) => (list || []).some((l) => age(l) !== l) ? list.map(age) : list;
  let o = { ...m, fungiAt: now, ...(m.lying ? { lying: upd(m.lying) } : {}), ...(m.out ? { out: upd(m.out) } : {}), ...(m.pack ? { pack: upd(m.pack) } : {}) };
  // one not yet found that was put down on bare ground, before they were kept to wood, goes to the trunk
  for (const l of o.lying || []) if (isFungus(l) && kind(l.fungus).onWood && !l.grows) { const spot = onTrunk((o.lying || []).filter((x) => x.grows), rnd); if (spot) o = { ...o, lying: o.lying.map((x) => (x === l ? { ...x, ...spot } : x)) }; }
  // and one he has only come across, never taken, was never his to put anywhere: it goes there too
  for (const l of o.out || []) if (l.wild && isFungus(l) && kind(l.fungus).onWood && !l.grows) { const spot = onTrunk([...(o.lying || []), ...o.out].filter((x) => x.grows), rnd); if (spot) o = { ...o, out: o.out.map((x) => (x === l ? { ...x, ...spot, at2: 'by the deep wood' } : x)) }; }
  const c = { t: Number.isFinite(w.tempC) ? w.tempC : 9, wet: s.wet || 0 }, up = (o.lying || []).filter(isFungus);
  if (up.length < MAX_UP && rnd() < dt / 16) {
    const can = KINDS.filter((k) => k.when(c) && now - (last[k.id] || 0) > (k.gap || 60) * H && !up.some((l) => l.fungus === k.id)), k = can[Math.floor(rnd() * can.length)], spot = k && (k.onWood ? onTrunk([...up, ...(o.out || []).filter((x) => x.grows)], rnd) : place({ at: k.at }, rnd, null));
    if (spot) o = { ...o, hap: { ...s, n: s.n + 1 }, fungiLast: { ...last, [k.id]: now }, lying: [...(o.lying || []), { id: `w${s.n}`, of: `fungus-${k.id}`, fungus: k.id, up: now, name: k.name, note: k.note, at: now, uses: 0, goneAt: now + k.life * H, model: { v: 1, parts: k.model }, ...spot }] };
  }
  return sickStep(o, now, keep);
}
// eaten: how it tasted is known at once, and what it does comes in its own time
export function eat(needs, m, it, now, keep = 400) {
  const f = face(it), n = { ...needs }, ill = f.does === 'sway' || f.does === 'sick' || f.does === 'grave';
  if (f.belly) n.belly = Math.min(100, n.belly + f.belly); if (f.does === 'foul') n.comfort = Math.max(0, n.comfort - 6);
  const was = (m.ateFungi || []).filter((x) => x.name !== f.name), rec = { name: f.name, at: now, taste: f.taste, came: ill ? null : f.does === 'good' ? 'sat well, and he was less hungry' : f.does === 'none' ? 'nothing, it cannot really be eaten' : 'spat it out' };
  const o = { ...m, pack: (m.pack || []).filter((p) => p.id !== it.id || f.does === 'none'), ateFungi: [...was, rec].slice(-10), events: [...(m.events || []), { t: now, kind: 'meal', label: `ate ${f.name}`, text: f.taste }].slice(-keep) };
  const worse = m.sick && !m.sick.over && ['', 'sick', 'sway', 'grave'].indexOf(m.sick.kind) >= ['', 'sick', 'sway', 'grave'].indexOf(f.does);
  return { needs: n, m: ill && !worse ? { ...o, sick: { kind: f.does, at: now, from: now + f.after * H, until: now + (f.after + f.lasts) * H, last: now } } : o };
}
const FELT = {
  sick: ['was sick, twice, and sat very still', 'His mouth was still burning and his belly wanted nothing to do with him.', 'had a burning mouth and was sick within the hour'],
  sway: ['came over heavy and strange, and the ground would not keep level', 'Sleepy and twitching both at once. Then he was sick. Then he slept as if he had been dropped.', 'the ground swayed, he was sick, and he slept like a stone'],
  grave: ['woke with his belly twisting, worse than anything he has known', 'It would not stop. He could keep nothing down and could not get warm.', 'nothing at all at first, and then, hours later, dreadfully ill for more than a day'],
};
function sickStep(m, now, keep) {
  const s = m.sick; if (!s || s.over || now < s.from) return m; const F = FELT[s.kind]; let o = m;
  if (!s.began) o = { ...o, events: [...(o.events || []), { t: now, kind: 'feeling', label: F[0], text: F[1] }].slice(-keep) };
  if (now >= s.until) return { ...o, sick: { ...s, began: true, over: now }, ateFungi: (o.ateFungi || []).map((x) => (x.at === s.at ? { ...x, came: F[2] } : x)), events: [...(o.events || []), { t: now, kind: 'feeling', label: 'felt like himself again', text: null }].slice(-keep) };
  return { ...o, sick: { ...s, began: true } };
}
// while it lasts it wears him down, never past the point of being able to rest it off
export function sickNeeds(needs, m, now) {
  const s = m.sick; if (!s || s.over || now < s.from) return { needs, m }; const dt = Math.min(1, (now - Math.max(s.last || s.from, s.from)) / H), k = { sick: 9, sway: 7, grave: 6 }[s.kind], low = s.kind === 'grave' ? 8 : 20, d = (v, r) => (v > low ? Math.max(low, v - r * dt) : v);
  return { needs: { ...needs, comfort: d(needs.comfort, k * 1.6), rest: d(needs.rest, k), belly: d(needs.belly, k) }, m: { ...m, sick: { ...s, last: now } } };
}
export const isSick = (m, now) => !!(m.sick && !m.sick.over && now >= m.sick.from);
export function fungiLines(m, now) {
  const out = [], a = (m.ateFungi || []).slice(-6), s = m.sick;
  if (isSick(m, now)) out.push(`You are ill. ${s.kind === 'sway' ? 'Everything sways and you are heavy and sleepy.' : s.kind === 'grave' ? 'Your belly is in knots, you are cold, and you want only to lie down.' : 'Your mouth burns and your belly keeps turning over.'} It is hard to care about much else.`);
  if (a.length) out.push(`Mushrooms you have eaten: ${a.map((x) => `${x.name} (${x.taste.replace(/\.$/, '')}; afterwards: ${x.came || 'you do not know yet'})`).join('; ')}.`);
  return out;
}
export { EATS };
