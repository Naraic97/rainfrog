// Dead leaves. The trees that shed drop them in autumn (docs/leaves.js says when), and they lie under the tree they came from. There they get wet and dry with the
// weather, go dark, fall to bits and are gone, the thin ones in a few months and the tough ones not for most of a year. What anybody takes is gone from under that
// tree, and no more comes until the next autumn. Nobody tells him what they are good for: he is told what he sees lying there, and how it is in his hands.
import * as life from '../../docs/life.js';
import { TREES, treeById } from '../../docs/trees.js';
import { sheds, leafOn, dropping, spread, buds, catkins } from '../../docs/leaves.js';
import { climate } from './climate.js';
import { airAt } from './weathering.js';
const H = 3600_000, D = 24 * H, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r3 = (v) => Math.round(v * 1000) / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// how fast each kind goes, as a share a day when it is mild and damp
const ROTS = { ash: 0.017, lime: 0.016, willow: 0.015, hazel: 0.011, birch: 0.01, oak: 0.0032, beech: 0.0028 };
const SHED = TREES.filter((t) => sheds(t.kind)), HANDFUL = 0.12, MOUTHFUL = 0.07, LEAST = 0.05;
const standing = (m, t) => !((m.trees || {})[t.id] || {}).down;
const snowed = (m) => !!(m.snow && m.snow.deep >= 0.04);

// ---------- what time and weather do ----------
// one stretch of `h` hours of this weather
function pass(L, m, from, to, w) {
  const h = (to - from) / H, days = h / 24, wet = [0, 1].map((k) => { const a = airAt(w, k ? 'wood' : 'open'); return clamp((L.wet[k] ?? 60) + (a.rain * 10 - a.drying * (k ? 5 : 2.5)) * h, 8, 100); });
  const warm = clamp(((Number.isFinite(w.tempC) ? w.tempC : 9) + 2) / 12, 0.08, 2), piles = {};
  for (const t of SHED) {
    let [n, rot] = L.piles[t.id] || [0, 0]; const down = standing(m, t) ? Math.max(0, leafOn(t.kind, from) - leafOn(t.kind, to)) : 0;
    if (down > 0) { rot = (rot * n) / (n + down); n += down; } if (n <= 0) continue;
    const k = ROTS[t.kind] * warm * (0.35 + 0.65 * wet[t.big ? 1 : 0] / 100) * days; rot = Math.min(1, rot + k); n *= Math.exp(-1.1 * k);
    if (n > 0.02 || down > 0) piles[t.id] = [n, rot];
  }
  return { ...L, wet, piles };
}
function since(L, m, from, to) { const STEP = 6 * H; for (let t = from; t < to; t += STEP) { const b = Math.min(to, t + STEP); L = pass(L, m, t, b, climate(t + (b - t) / 2)); } return L; }
const tidy = (L, now) => ({ at: now, wet: L.wet.map(Math.round), piles: Object.fromEntries(Object.entries(L.piles).map(([id, [n, rot]]) => [id, [r3(n), r3(rot)]])) });
// the first time, it is worked out from the weather there has been since before the first of them came down
export function begin(m, now) { const d = new Date(now), y = d.getUTCFullYear() - (d.getUTCMonth() < 7 ? 1 : 0); return tidy(since({ wet: [60, 60], piles: {} }, m, Date.UTC(y, 7, 1), now), now); }
export function leafStep(sim, m, now) {
  const was = m.litter; if (!was) return { ...m, litter: begin(m, now) }; const dt = now - was.at; if (dt < 10 * 60_000) return m;
  return { ...m, litter: tidy(dt > 2 * H ? since(was, m, was.at, now) : pass(was, m, was.at, now, m.weather || climate(now)), now) };
}

// ---------- what lies where ----------
const pileOf = (m, t) => ((m.litter || {}).piles || {})[t.id] || null;
const wetAt = (m, t) => Math.max(((m.litter || {}).wet || [60, 60])[t.big ? 1 : 0], snowed(m) ? 72 : 0);
// the trees with something under them, nearest first
export const pilesNear = (m, p, within) => SHED.map((t) => [near(t, p), t]).filter(([d, t]) => d < within && (pileOf(m, t) || [0])[0] > LEAST).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const reach = (t) => spread(t) + 1.3;
const taken = (m, t, k) => { const L = m.litter, [n, rot] = L.piles[t.id], left = n - k, piles = { ...L.piles }; if (left > 0.02) piles[t.id] = [r3(left), rot]; else delete piles[t.id]; return { ...L, piles }; };

// ---------- what he has in his hands afterwards ----------
const LOOK = { oak: 'dead lobed leaves', beech: 'dead coppery leaves', birch: 'small dead yellow leaves', hazel: 'dead round leaves', ash: 'dead narrow leaves', lime: 'dead heart-shaped leaves', willow: 'long thin dead leaves' };
const HUE = { oak: ['#8a5a2b', '#a8692f', '#6f4721'], beech: ['#b5713a', '#9c5c2c', '#c98a4b'], birch: ['#b39540', '#9a7c34', '#c2a44e'], hazel: ['#9a7a3a', '#86672f', '#ad8c48'], ash: ['#6f6a40', '#5d5936', '#7f7a4c'], lime: ['#a58a3e', '#8e7434', '#b89c4c'], willow: ['#9a8d55', '#857a48', '#aa9d64'] }, BLACK = ['#33261b', '#2a1f16', '#3d2e21'];
const heap = (kind, rot) => ({ v: 3, parts: Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, d = 0.05 + 0.13 * ((i * 7) % 5) / 5, c = (rot > 0.7 || (rot > 0.3 && i % 3 === 0) ? BLACK : HUE[kind])[i % 3]; return { shape: 'cone', size: [0.11, 0.19, 0.02], pos: [r3(Math.cos(a) * d), r3(0.02 + i * 0.008), r3(Math.sin(a) * d)], rot: [1.5708 + ((i % 4) - 1.5) * 0.14, r3(a * 1.7), ((i % 3) - 1) * 0.2], color: c, mat: 'leaves', metal: 0, glow: false, seg: 0 }; }) });
function thing(m, t) {
  const [, rot] = pileOf(m, t), wet = wetAt(m, t), sog = wet >= 45, gone = rot > 0.7;
  const name = gone ? 'some black rotted leaves' : `some ${LOOK[t.kind]}`;
  const note = gone ? 'What is left of leaves: black, soft and crumbly, with a few bare ribs in it. It smells of earth and mushrooms.' : rot > 0.3 ? `Dark and soft, and stuck together in layers. Some are only a net of ribs.${sog ? ' They are cold and wet.' : ''}` : sog ? 'Whole, but limp and dark with wet, and stuck flat to one another.' : 'Whole and curled at the edges. They are light, and they rattle.';
  const fact = snowed(m) ? 'He dug down through the snow with both hands. The leaves under it were pressed flat and wet through, and so cold that they hurt his fingers.' : gone ? 'It did not come up as leaves. It came up as a black handful that fell apart, and smelled of mushrooms.' : sog ? 'They came up in one cold wet lump, stuck flat to one another. Water ran down his arms.' : rot > 0.3 ? 'The top ones were whole. Under them it was dark and soft and tore when he pulled, and things with many legs ran out of it.' : 'He pushed both arms in and came up with a rustling armful. They were so light that some blew off before he had them.';
  return { item: { name, note, traits: gone ? ['soft', 'wet'] : ['light', 'soft', 'burns'], wet: Math.round(gone ? Math.max(wet, 60) : wet), model: heap(t.kind, rot), kept: { litter: t.kind, rotn: rot } }, fact };
}
const thin = (m, t) => ((pileOf(m, t) || [0])[0] < 0.14 ? ' There is not much left under that tree now.' : '');

// ---------- his own doing ----------
const LEAF = /\b(lea(?:f|ves)|leaf[- ]?litter)\b/i, DEAD = /\b(dead|dry|dried|brown|fallen|old|crisp|rott\w+|litter|mould|last year'?s|on the ground|under (?:the|a|that|this) (?:\w+ )?tree|pile|heap|drift)\b/i, OTHER = /\b(docks?|nettles?|reeds?|grass|ferns?|ivy|mint|cress|flowers?|tea|book|page)\b/i;
const TAKE = /\b(?:pick|gather|collect|scoop|rake|take|grab|fetch|get|bring)\w*\b[^.;]{0,40}\blea(?:f|ves)\b|\b(?:armfuls?|handfuls?|heap|pile|load) of [^.;]{0,25}\blea(?:f|ves)\b/i;
const bare = (now) => SHED.reduce((a, t) => a + leafOn(t.kind, now), 0) / SHED.length < 0.3;
// does he mean the ones on the ground: he says so, or there are no others
export const asked = (text, now) => LEAF.test(text || '') && !OTHER.test(text || '') && (DEAD.test(text || '') || bare(now));
// he means to pick some up, and is not doing something with leaves he already has
export const wants = (req, items, now) => { const said = `${(req.on || []).join(' ')} ${req.intent || ''}`; return asked(said, now) && TAKE.test(said) && !/\b(?:mat|pad|cup|blanket|bed|nest|bundle|ball)s? of\b/i.test(said) && !(items || []).some((i) => LEAF.test(i.name || '')); };
// where he goes for them, if he is not standing in some
export function standBy(m, here) { if (pilesNear(m, here, 14).some((t) => near(t, here) < reach(t))) return null; const t = pilesNear(m, here, 14)[0]; if (!t) return null; const d = near(t, here) || 1, r = t.thick / 2 + 0.8; return { x: r3(t.x + ((here.x - t.x) / d) * r), z: r3(t.z + ((here.z - t.z) / d) * r), face: { x: t.x, z: t.z } }; }
export function work(m, sim, req, items, tree, here, now, room = 1) {
  if (!m.litter || !wants(req, items, now) || life.ashore(here)) return null; const R = (o) => ({ used: [], edit: {}, made: [], ...o });
  const t = (tree && sheds(tree.kind) && (pileOf(m, tree) || [0])[0] > LEAST && near(tree, here) < reach(tree) + 1 && tree) || pilesNear(m, here, 8).find((x) => near(x, here) < reach(x));
  if (!t) return SHED.some((x) => near(x, here) < reach(x)) ? R({ fact: 'He turned over what lay under it. There was bare earth, a few ribs of leaves, and nothing to pick up.' }) : null;
  if (room < 1) return R({ fact: 'He had no hand free to carry any.' });
  const got = thing(m, t), litter = taken(m, t, HANDFUL); return R({ made: [got.item], fact: got.fact + thin({ litter }, t), stung: { litter } });
}
// gathering them at a place: from under the nearest tree there that has any
export function gather(m, where, now) {
  const p = typeof where === 'string' ? life.PLACES[where] : where, t = p && m.litter && pilesNear(m, p, 9)[0];
  if (!t) return { fact: 'you looked under what stands near there, and no dead leaves lie under any of it.' };
  const got = thing(m, t), litter = taken(m, t, HANDFUL); return { ...got, fact: got.fact + thin({ litter }, t), litter };
}
// Quill takes his by the mouthful, from whatever lies nearest to where he went for them
export function quillTakes(m, at, now) {
  const t = m.litter && pilesNear(m, at, 7)[0]; if (!t) return { m, none: true };
  const [, rot] = pileOf(m, t), wet = wetAt(m, t); return { m: { ...m, litter: taken(m, t, MOUTHFUL) }, kind: t.kind, rot, dry: wet < 70 && rot < 0.7 }; // damp will do for him, sodden will not
}

// ---------- what he sees ----------
export function leafLines(sim, m, now) {
  const p = life.pose(sim, now); if (!m.litter || p.sleeping || life.inHome(p) || life.inCafe(p, 0) || life.ashore(p)) return []; const out = [];
  const by = SHED.filter((t) => standing(m, t) && near(t, p) < 4.5).sort((a, b) => near(a, p) - near(b, p)), falling = by.find((t) => dropping(t.kind, now) > 0.004);
  if (falling) out.push(`Leaves are coming down from [${falling.id}], ${dropping(falling.kind, now) > 0.02 ? 'a good many at once whenever the air moves' : 'one or two at a time'}, turning over as they fall.`);
  const bare = by.find((t) => { const [b] = buds(t.kind, now), [c] = catkins(t.kind, now); return leafOn(t.kind, now) < 0.3 && (c > 0.4 || b > 0.5); });
  if (bare) { const [c, gold] = catkins(bare.kind, now), [, green] = buds(bare.kind, now);
    out.push(c > 0.4 ? bare.kind === 'hazel' ? `Long soft ${gold > 0.5 ? 'yellow ' : ''}tails hang from the bare stems of [${bare.id}]${gold > 0.5 ? ', and a dust comes off them when they swing' : ''}.` : `There are small soft ${gold > 0.5 ? 'yellow' : 'silver'} knobs all along the bare twigs of [${bare.id}].` : `The tips of the bare twigs of [${bare.id}] have swollen${green > 0.4 ? ' and are splitting, with green showing in them' : ''}.`); }
  if (snowed(m)) return out;
  for (const t of pilesNear(m, p, 4.5).slice(0, 2)) { const [n, rot] = pileOf(m, t), sog = wetAt(m, t) >= 45;
    out.push(`Under [${t.id}] ${n > 0.7 ? 'dead leaves lie deep, up to your belly in the middle' : n > 0.35 ? 'dead leaves lie thick' : n > 0.14 ? 'a thin layer of dead leaves lies' : 'a few dead leaves lie'}: ${rot > 0.7 ? 'mostly gone to black crumbs, with the bare ribs of leaves in it' : rot > 0.3 ? `${sog ? 'wet, ' : ''}the top ones still whole, and under them dark, soft and falling to bits` : sog ? 'dark with wet, and pressed flat on one another' : 'whole and curled, and they rattle when anything moves in them'}.${leafOn(t.kind, now) < 0.1 && standing(m, t) ? ' The branches over them are bare.' : ''}`); }
  return out;
}
// what the page is given
export const leafPublic = (m) => (m.litter ? { wet: m.litter.wet, piles: m.litter.piles } : null);
export { treeById };
