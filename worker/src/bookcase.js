// His own books, in piles on top of the bookcase, and how he puts them in an order of his own. Nobody tells him to and nothing asks him to: once there are enough
// of them, and he is in the cafe beside them, it is a thing his hands can do. Which books belong together, and what he calls a pile, is up to him.
import * as life from '../../docs/life.js';
import { clip } from '../../engine/mind.mjs';
import { onCase, piles, spotIn, SPOTS } from './bookshelf.js';
import { bookIn, notHis } from './present.js';
import { bookOf, sortOf } from '../../engine/books.mjs';
const MIN = 60_000, ENOUGH = 8, OPENED = 5, DOING = 'putting his books in piles', low = (s) => String(s || '').toLowerCase();
const mine = (m) => (m.out || []).filter(onCase), opened = (m) => mine(m).filter((o) => (m.reading || {})[bookIn(o).id]).length;
// there are enough of them that how they lie begins to matter, he knows some from the inside, and he is in there with them
export const can = (sim, m, now) => mine(m).length >= ENOUGH && opened(m) >= OPENED && !m.caseRun && life.inCafe(life.pose(sim, now));
export const section = (sim, m, now) => (can(sim, m, now) ? ['=== BOOKCASE ===  (optional: your own books lie in four piles on the bookcase, and you can move them about. One line for each pile you change: a name for it | the books in it, with ; between)', 'name | book; book'] : []);
export function read(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter((l) => l.includes('|')).slice(0, 4).map((l) => { const i = l.indexOf('|'); return { name: clip(l.slice(0, i).replace(/^[-*\d.\s]+/, '').trim(), 40), books: l.slice(i + 1).split(';').map((x) => low(x).replace(/["“”.]/g, '').trim()).filter((x) => x.length > 3) }; }).filter((p) => p.name && p.books.length && !/^name$/i.test(p.name));
}
// what he means to do: he goes over to the bookcase to do it
export function mean(sim, m, want, now) {
  if (!want.length || !can(sim, m, now)) return { sim, m };
  const taken = new Set(), sets = want.map((p) => ({ name: p.name, ids: mine(m).filter((o) => { const t = low(bookIn(o).title); return !taken.has(o.id) && p.books.some((b) => t.includes(b) || b.includes(t)) && taken.add(o.id); }).map((o) => o.id) })).filter((p) => p.ids.length);
  if (!sets.length) return { sim, m, problem: 'BOOKCASE: none of those are books of yours that lie on it' };
  const at = life.CAFE.nook, minutes = Math.min(8, 1 + taken.size * 0.5);
  return { sim: { ...sim, queue: [{ a: 'work', x: at.x, z: at.z, minutes, doing: DOING }, ...(sim.queue || [])].slice(0, 8) }, m: { ...m, caseRun: { sets, at: now } } };
}
// and as he comes to the end of it, they lie as he meant. The books he did not speak of stay where they are, and the piles close up
export function caseStep(sim, m, now) {
  const run = m.caseRun; if (!run) return m; if (now - run.at > 40 * MIN) return { ...m, caseRun: null };
  const seg = sim.act && (sim.act.segs || []).at(-1); if (!seg || seg.doing !== DOING || now < seg.start + (seg.end - seg.start) * 0.7) return m;
  const names = [...(m.caseNames || [null, null, null, null])], free = [0, 1, 2, 3], where = new Map();
  // a pile that has that name already is the one he means; and else one without a name, the lowest first
  const high = piles(m.out).map((l) => l.length), pick = (s) => { let i = free.find((k) => names[k] && low(names[k]) === low(s.name)); if (i === undefined) i = [...free].sort((a, b) => (names[a] ? 1 : 0) - (names[b] ? 1 : 0) || high[a] - high[b])[0]; free.splice(free.indexOf(i), 1); return i; };
  for (const s of run.sets) { const i = pick(s); names[i] = s.name; for (const id of s.ids) where.set(id, i); }
  const out = (m.out || []).map((o) => (where.has(o.id) && onCase(o) ? { ...o, x: SPOTS[where.get(o.id)].x, z: SPOTS[where.get(o.id)].z } : o)), n = [...where.values()].length; if (!n) return { ...m, caseRun: null };
  const left = piles(out); return { ...m, caseRun: null, caseNames: names.map((x, i) => (left[i].length ? x : null)), caseAt: now, out: spotIn(out), events: [...(m.events || []), { t: now, kind: 'make', label: `put his books in piles on the bookcase: ${run.sets.map((s) => s.name).join(', ')}`, text: null }].slice(-400) };
}
// how they lie, told to him with his books, once he has put them so
export function caseLine(m) {
  const N = m.caseNames; if (!N || !N.some(Boolean)) return []; const P = piles(m.out);
  return [`How your books lie on the bookcase, as you put them: ${P.map((l, i) => (l.length ? `${N[i] ? `"${N[i]}"` : 'in no order'}: ${l.map((o) => bookIn(o).title).join(', ')}` : '')).filter(Boolean).join('. ')}.`];
}
// for the page: every book of his own, what sort it is, how far he is with it, and which of his piles it lies in
export function casePublic(m) {
  const P = piles(m.out), N = m.caseNames || [], all = [...(m.out || []), ...(m.pack || []), ...((m.workshop && m.workshop.items) || [])].filter((i) => bookIn(i) && !notHis(i)), R = m.reading || {};
  const say = (id, o, more) => { const b = bookOf(id), r = R[id]; return { id: String(id), title: b.title, by: b.by, sort: sortOf(id), ...(r ? { far: r.done ? 100 : r.far || 1, at: r.at } : {}), came: (o.src && o.src.at) || o.at || o.leftAt || 0, ...more }; };
  return [...all.map((o) => { const i = onCase(o) ? P.findIndex((l) => l.includes(o)) : -1; return say(bookIn(o).id, o, i >= 0 ? (N[i] ? { pile: N[i] } : {}) : { away: true, ...(o.loan ? { home: true } : {}) }); }), ...(m.arrived || []).filter((x) => x.item && bookIn(x.item)).map((x) => say(bookIn(x.item).id, x.item, { waiting: true }))];
}
