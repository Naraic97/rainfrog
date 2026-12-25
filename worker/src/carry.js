// Small things he has made and set down somewhere can be lifted again, carried, and set down somewhere else, or up on top of something.
import * as life from '../../docs/life.js';
const FIXED = /\b(bench|seat|table|rim|ring of|hearth|fire|kiln|oven|rack|channel|path|step|wall|fence|post|raft|platform|roof|shelter|hut|mound|dam|edge|ledge|pile|cairn|frame)\b/i;
export const canCarry = (c, now = Date.now()) => !!c && c.kind === 'own' && !c.dismantleAt && !c.done && (c.at || 0) <= now && !FIXED.test(c.name || '');
export const liftable = (sim, m, now) => { const p = life.pose(sim, now); return (m.creations || []).filter((c) => canCarry(c, now)).map((c) => [Math.hypot(c.x - p.x, c.z - p.z), c]).filter(([d]) => d < 7).sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => x[1]); };
export const toPack = (c, id, now) => ({ id, name: c.name, note: c.desc || 'you made it', ...(c.model ? { model: c.model } : {}), at: now, uses: 0, made: true, was: c });
// flat tops a thing can stand on. up: how far above the ground there. The shrine has its stone slab, and its little roof
const TOPS = { roof: { place: 'shrine', out: 1.15, up: 2.02, w: 0.45, at: 'on top of the shrine' }, slab: { place: 'shrine', out: 1.12, up: 0.78, w: 0.42, at: 'on the stone slab of the shrine' } };
export function topSpot(text, m) {
  const t = String(text || '').toLowerCase(); if (!/\b(shrine|altar)\b/.test(t) || !/\b(on|onto|top|roof|slab|upon)\b/.test(t)) return null;
  const T = /\b(top|roof)\b/.test(t) && !/\bslab|altar\b/.test(t) ? TOPS.roof : TOPS.slab, p = life.PLACES[T.place], r = Math.hypot(p.x, p.z), ox = p.x / r, oz = p.z / r, all = [...(m.creations || []), ...(m.out || [])];
  for (const k of [0, -1, 1]) { const x = Math.round((p.x + ox * T.out - oz * k * T.w) * 100) / 100, z = Math.round((p.z + oz * T.out + ox * k * T.w) * 100) / 100; if (!all.some((o) => o.up === T.up && Math.hypot(o.x - x, o.z - z) < 0.2)) return { x, z, up: T.up, id: T.place, go: T.place, at: T.at }; }
  return { full: true, at: T.at };
}
// set down again it is the same thing it was, in a new place. Not so if he has worked on it since: then it is a new thing, and lies where he leaves it
export const setAgain = (it, spot) => { const { y, up, ...c } = it.was; return { ...c, x: spot.x, z: spot.z, ...(spot.y ? { y: spot.y } : {}), ...(spot.up ? { up: spot.up } : {}), near: spot.near || null }; };

// what he has done to a thing he carries stays done: the last two things, before what it always was
export function worked(i, how, now) {
  const base = i.base !== undefined && !(i.woods && !(i.done || []).length) ? i.base : i.note || '', marks = [...(i.done || []), { at: now, now: String(how).replace(/[.\s]+$/, '') }].slice(-2);
  return { ...i, base, done: marks, note: `${marks.map((d) => d.now[0].toUpperCase() + d.now.slice(1)).join('. ')}. ${base}`.replace(/\s+/g, ' ').trim().slice(0, 240).replace(/^(.{200,240})$/, (t) => (/[.!?]$/.test(t) ? t : /[.!?]\s/.test(t) ? t.replace(/([.!?])\s+[^.!?]*$/, '$1') : t.replace(/\s+\S*$/, ''))) };
}
// one time: he tied two of his vines together before the things he did to them were written down, and has been waiting on that knot since
export function rememberKnot(m) {
  if (m.knotKept) return m; const v = (m.pack || []).find((i) => /\bvines\b/i.test(i.name || '') && !i.done), tied = (m.lessons || []).some((l) => /plain knot/i.test(l.text || ''));
  return { ...m, knotKept: true, ...(v && tied ? { pack: m.pack.map((i) => (i === v ? worked(i, 'Some are split into long strands, and two of those were tied together wet, in a plain knot', i.at || 0) : i)) } : {}) };
}
