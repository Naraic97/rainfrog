// His own books, on the shelves of the bookcase, and how he puts them in an order of his own. Nobody tells him to and nothing asks him to: once there are enough
// of them, and he is in the cafe beside them, it is a thing his hands can do. Which books belong together, and what he calls a shelf, is up to him.
import * as life from '../../docs/life.js';
import { clip } from '../../engine/mind.mjs';
import { onCase, shelves, stand, fits } from './bookshelf.js';
import { bookIn, notHis } from './present.js';
import { ARRIVALS } from './arrivals.js';
import { bookOf, sortOf, SHELF } from '../../engine/books.mjs';
const MIN = 60_000, ENOUGH = 8, OPENED = 5, DOING = 'putting his books in order on the shelves', low = (s) => String(s || '').toLowerCase();
const mine = (m) => (m.out || []).filter(onCase), opened = (m) => mine(m).filter((o) => (m.reading || {})[bookIn(o).id]).length;
// there are enough of them that how they lie begins to matter, he knows some from the inside, and he is in there with them
export const can = (sim, m, now) => mine(m).length >= ENOUGH && opened(m) >= OPENED && !m.caseRun && life.inCafe(life.pose(sim, now));
export const section = (sim, m, now) => (can(sim, m, now) ? ['=== BOOKCASE ===  (optional: your own books stand on four shelves of the bookcase, and you can move them about. One line for each shelf you change: a name for it | the books in it, with ; between)', 'name | book; book'] : []);
export function read(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter((l) => l.includes('|')).slice(0, 4).map((l) => { const i = l.indexOf('|'); return { name: clip(l.slice(0, i).replace(/^[-*\d.\s]+/, '').trim(), 40), books: l.slice(i + 1).split(';').map((x) => low(x).replace(/["“”.]/g, '').trim()).filter((x) => x.length > 3) }; }).filter((p) => p.name && p.books.length && !/^name$/i.test(p.name));
}
// what he means to do: he goes over to the bookcase to do it
export function mean(sim, m, want, now) {
  if (!want.length || !can(sim, m, now)) return { sim, m };
  const taken = new Set(), sets = want.map((p) => ({ name: p.name, ids: mine(m).filter((o) => { const t = low(bookIn(o).title); return !taken.has(o.id) && p.books.some((b) => t.includes(b) || b.includes(t)) && taken.add(o.id); }).map((o) => o.id) })).filter((p) => p.ids.length);
  if (!sets.length) return { sim, m, problem: 'BOOKCASE: none of those are books of yours that stand on it' };
  const at = life.CAFE.nook, minutes = Math.min(8, 1 + taken.size * 0.5);
  return { sim: { ...sim, queue: [{ a: 'work', x: at.x, z: at.z, minutes, doing: DOING }, ...(sim.queue || [])].slice(0, 8) }, m: { ...m, caseRun: { sets, at: now } } };
}
// and as he comes to the end of it, they stand as he meant, in the order he said them. The books he did not speak of stay on their shelves, and close up
export function caseStep(sim, m, now) {
  const run = m.caseRun; if (!run) return m; if (now - run.at > 40 * MIN) return { ...m, caseRun: null };
  const seg = sim.act && (sim.act.segs || []).at(-1); if (!seg || seg.doing !== DOING || now < seg.start + (seg.end - seg.start) * 0.7) return m;
  const names = [...(m.caseNames || [null, null, null, null])], free = [0, 1, 2, 3], all = new Map((m.out || []).filter(onCase).map((o) => [o.id, o])), moved = new Set(run.sets.flatMap((s) => s.ids)), was = shelves(m.out), S = was.map((l) => l.filter((o) => !moved.has(o.id)));
  if (![...moved].some((id) => all.has(id))) return { ...m, caseRun: null };
  // a shelf that has that name already is the one he means; and else one without a name, the emptiest first
  const pick = (s) => { let i = free.find((k) => names[k] && low(names[k]) === low(s.name)); if (i === undefined) i = [...free].sort((a, b) => (names[a] ? 1 : 0) - (names[b] ? 1 : 0) || S[a].length - S[b].length || b - a)[0]; free.splice(free.indexOf(i), 1); return i; };
  for (const s of run.sets) { const i = pick(s); names[i] = s.name; for (const id of s.ids) { const o = all.get(id); if (!o) continue; const to = fits(i, S[i], o.name) ? i : was.findIndex((l) => l.includes(o)); S[to].push(o); } } // one there is no more room for stays on the shelf it was on
  return { ...m, caseRun: null, caseNames: names.map((x, i) => (S[i].length ? x : null)), caseAt: now, out: stand(m.out, S), events: [...(m.events || []), { t: now, kind: 'make', label: `put his books in order on the shelves of the bookcase: ${run.sets.map((s) => s.name).join(', ')}`, text: null }].slice(-400) };
}
// how they stand, told to him with his books, once he has put them so
export function caseLine(m) {
  const N = m.caseNames; if (!N || !N.some(Boolean)) return []; const P = shelves(m.out);
  return [`How your books stand on the bookcase, as you put them: ${P.map((l, i) => (l.length ? `${N[i] ? `"${N[i]}"` : 'in no order'}: ${l.map((o) => bookIn(o).title).join(', ')}` : '')).filter(Boolean).join('. ')}.`];
}
// for the page: every book of his own, what sort it is, how far he is with it and what he has from it, and the shelf it stands on (`shelf` and `n`, from the bottom left). The cafe's own come after them
const COMES = new Set(ARRIVALS.map((a) => bookIn(a)).filter(Boolean).map((b) => String(b.id))); // one that is to come in the night, or has, is his, and not shown twice
const tookOf = (r) => ({ ...((r.kept || []).length ? { kept: r.kept.slice(-5) } : {}), ...(r.feel ? { feel: r.feel } : {}), ...(r.wonder ? { wonder: r.wonder } : {}), ...(r.pic ? { pic: r.pic } : {}) });
export const cafePublic = (m) => { const R = m.reading || {}; return SHELF.filter((b) => !COMES.has(String(b.id))).map((b) => { const r = R[b.id]; return { id: String(b.id), title: b.title, by: b.by, ...(r ? { far: r.done ? 100 : r.far || 1, at: r.at, ...tookOf(r) } : {}), ...((m.pack || []).concat(m.out || []).some((o) => o.loan && !o.loan.own && bookIn(o) === b) ? { home: true } : {}) }; }); };
export function casePublic(m) {
  const P = shelves(m.out), N = m.caseNames || [], all = [...(m.out || []), ...(m.pack || []), ...((m.workshop && m.workshop.items) || [])].filter((i) => bookIn(i) && !notHis(i)), R = m.reading || {};
  const say = (id, o, more) => { const b = bookOf(id), r = R[id]; return { id: String(id), title: b.title, by: b.by, sort: sortOf(id), ...(r ? { far: r.done ? 100 : r.far || 1, at: r.at, ...tookOf(r) } : {}), came: (o.src && o.src.at) || o.at || o.leftAt || 0, ...more }; };
  return [...all.map((o) => { const i = onCase(o) ? P.findIndex((l) => l.includes(o)) : -1; return say(bookIn(o).id, o, i >= 0 ? { shelf: i, n: P[i].indexOf(o), ...(N[i] ? { pile: N[i] } : {}) } : { away: true, ...(o.loan ? { home: true } : {}) }); }), ...(m.arrived || []).filter((x) => x.item && bookIn(x.item)).map((x) => say(bookIn(x.item).id, x.item, { waiting: true }))];
}
