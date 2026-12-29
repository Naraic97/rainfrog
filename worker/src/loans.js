// A book from the cafe can go home with him, one at a time, as from a library, and is read in the burrow. Whether he borrows one, which, and when it goes back are all
// his own doing. One off the cafe's shelves goes back to them; one of his own goes back onto its shelf.
import * as life from '../../docs/life.js';
import { clip } from '../../engine/mind.mjs';
import { bookOf, titled, SHELF } from '../../engine/books.mjs';
import { onCase, freeTop, restsTill } from './bookshelf.js';
import { bookIn } from './present.js';
import { roomOf } from './sewing.js';
const MIN = 60_000, DAY = 86_400_000, TAKE = 'taking a book down to borrow it', GIVE = 'putting back the book he borrowed', FETCH = 'getting the book he borrowed, to take it back';
const DO = new Set([TAKE, GIVE, FETCH]), foul = (w) => !!w && (['storm', 'snow', 'rain', 'drizzle'].includes(w.kind) || Number(w.tempC) < 5 || Number(w.windKmh) >= 30);
const inPack = (m) => (m.pack || []).find((i) => i.loan) || null, atHome = (m) => (m.out || []).find((i) => i.loan && i.place === 'burrow') || null, astray = (m) => [...(m.out || []), ...((m.workshop && m.workshop.items) || [])].find((i) => i.loan) || null;
export const loanOf = (m) => inPack(m) || atHome(m) || astray(m);
// the one he can open where he lives: with him, or lying in the burrow
export const homeBook = (m) => { const it = inPack(m) || atHome(m); return it ? bookIn(it) : null; };
export const readsAtHome = (sim, now) => { const act = sim.act, seg = act && (act.segs || []).at(-1); return !!seg && seg.use === 'readbook' && seg.place === 'burrow' && now >= seg.start && now < seg.end; };

// ---- his to choose ----
export function section(sim, m, now) {
  const p = life.pose(sim, now), it = loanOf(m); if (!(sim.abilities || []).includes('library') || m.loanRun || p.sleeping || life.ashore(p) || !(it || life.inCafe(p) || foul(m.weather))) return [];
  return it ? [`=== BORROW ===  (optional: write back if you want to take "${bookIn(it).title}" back to the cafe now, or the title of another book to change it for)`, 'back, or a title']
    : ['=== BORROW ===  (optional: a book from the bookcase in the cafe can go home with you, one at a time, as people do with a library, and you can read it in your burrow, whatever it is like outside. If you want one, you go to the bookcase and take it)', 'the title of the book'];
}
export function read(text) { const t = clip(String(text || '').split('\n').map((l) => l.replace(/^[-*"“\s]+|["”.\s]+$/g, '')).find((l) => l && !/^(?:none|no|nothing|the title of the book|back, or a title)$/i.test(l)) || '', 120); return !t ? null : /^(?:back|return|take it back|bring it back)\b/i.test(t) ? { back: true } : { title: t }; }
const step = (at, minutes, doing) => ({ a: 'work', x: at.x, z: at.z, minutes, doing }), put = (sim, steps) => ({ ...sim, queue: [...steps, ...(sim.queue || [])].slice(0, 8) });
export function mean(sim, m, want, now) {
  if (!want || m.loanRun || !(sim.abilities || []).includes('library')) return { sim, m }; const it = loanOf(m), N = life.CAFE.nook, H = life.PLACES.burrow;
  const first = it && it !== inPack(m) ? [step(it.place === 'burrow' ? H : it.x !== undefined && it.place !== 'nook' ? life.reachFor(it, life.pose(sim, now)) : life.PLACES.workshop, 1, FETCH)] : [];
  if (want.back) return it ? { sim: put(sim, [...first, step(N, 1, GIVE)]), m: { ...m, loanRun: { back: true, at: now } } } : { sim, m, problem: 'BORROW: you have no book from the cafe to take back' };
  const b = titled(want.title) || SHELF.find((x) => x.title.toLowerCase().includes(want.title.toLowerCase())); if (!b) return { sim, m, problem: `BORROW: there is no book called "${want.title}" on the bookcase` };
  if (it && String(bookIn(it).id) === String(b.id)) return { sim, m, problem: `BORROW: you have "${b.title}" from the cafe already` };
  if (!SHELF.includes(b) && !(m.out || []).some((o) => onCase(o) && String(bookIn(o).id) === String(b.id))) return { sim, m, problem: `BORROW: "${b.title}" is not on the bookcase` };
  if (!it && (m.pack || []).length >= roomOf(m)) return { sim, m, problem: 'BORROW: your pack is full, and there is no room in it for a book' };
  return { sim: put(sim, [...first, step(N, 1.5, TAKE)]), m: { ...m, loanRun: { id: String(b.id), at: now } } };
}

// ---- and as he does it ----
const say = (m, now, label) => ({ ...m, events: [...(m.events || []), { t: now, kind: 'make', label, text: null }].slice(-400) });
// back where it came from: his own onto its shelf, one of the cafe's in among the others
export function giveBack(m, now) {
  const it = inPack(m); if (!it) return m; const { loan, ...rest } = it, pack = m.pack.filter((i) => i !== it), b = bookIn(it);
  return say({ ...m, pack, ...(loan.own ? { out: [...(m.out || []), { ...rest, ...freeTop(m, it.name), place: 'nook', at2: 'on the bookcase in the reading nook', leftAt: now }] } : {}) }, now, `took “${b.title}” back to the bookcase in the cafe`);
}
export function loanStep(sim, m, now) {
  const act = sim.act, seg = act && (act.segs || []).at(-1), p = life.pose(sim, now);
  if (!m.loanRun) { const it = inPack(m); return it && ((m.reading || {})[bookIn(it).id] || {}).done && seg && seg.use === 'readbook' && seg.place === 'nook' && now >= seg.start ? giveBack(m, now) : m; } // read to the end, and he is back in the nook with it: it goes home too
  const run = m.loanRun; if (now - run.at > 60 * MIN) return { ...m, loanRun: null };
  if (!seg || !DO.has(seg.doing) || run.did === act.start || now < seg.start + (seg.end - seg.start) * 0.6 || p.mode === 'walk') return m;
  if (seg.doing === FETCH) { // it is up off the floor, or down off the shelf, and in his pack again
    const o = loanOf(m); if (!o || o === inPack(m)) return { ...m, loanRun: { ...run, did: act.start } }; const { x, z, y, up, place, at2, leftAt, where, looked, ignored, ...it } = o, n = m.packNext || 1, fresh = !/^p\d/.test(it.id);
    return { ...m, pack: [...(m.pack || []), { ...it, id: fresh ? `p${n}` : it.id }], ...(fresh ? { packNext: n + 1 } : {}), out: (m.out || []).filter((i) => i !== o), ...(m.workshop ? { workshop: { ...m.workshop, items: (m.workshop.items || []).filter((i) => i !== o) } } : {}), loanRun: { ...run, did: act.start } };
  }
  if (loanOf(m) && !inPack(m)) return { ...m, loanRun: null }; // it is not with him after all, so there is nothing to give back
  m = { ...giveBack(m, now), loanRun: null }; if (run.back || seg.doing === GIVE) return m;
  const b = bookOf(run.id), mine = (m.out || []).find((o) => onCase(o) && String(bookIn(o).id) === run.id); if (!b || (!mine && !SHELF.includes(b))) return m;
  const n = m.packNext || 1, { x, z, y, up, place, at2, leftAt, ...own } = mine || {}, kind = b.kind || (b.about ? `a book by ${b.by}` : `a book by ${b.by}`);
  const it = mine ? { ...own, loan: { at: now, own: true } } : { id: `p${n}`, name: `a book called ${b.title}`, note: `${kind[0].toUpperCase()}${kind.slice(1)}. It belongs on the bookcase in the cafe.`, at: now, uses: 0, loan: { at: now } };
  return say({ ...m, pack: [...(m.pack || []), it], ...(mine ? { out: m.out.filter((o) => o !== mine) } : { packNext: n + 1 }) }, now, `took “${b.title}” from the bookcase in the cafe, to read at home`);
}

// ---- what he knows of it, and what the page shows ----
export function line(m, now) {
  const it = loanOf(m); if (!it) return []; const b = bookIn(it), d = Math.floor((now - it.loan.at) / DAY), rests = now < restsTill(m), r = (m.reading || {})[b.id] || {};
  return [`You have "${b.title}" from the bookcase in the cafe${d >= 1 ? `, and have had it for ${d} day${d === 1 ? '' : 's'}` : ''}. It is ${it === inPack(m) ? 'with you' : it.place === 'burrow' ? 'in your burrow' : 'somewhere out of the burrow'}${r.done ? ', and you have read it to the end' : r.far ? `, and you are ${r.far}% of the way through` : ''}. ${rests ? 'Your eyes are tired of small print for now.' : r.done ? '' : 'You can read it at home, by staying in to read.'}`.trim()];
}
export const loanPublic = (m) => { const it = loanOf(m); return it ? { id: String(bookIn(it).id), title: bookIn(it).title, at: it.loan.at, own: !!it.loan.own, home: it.place === 'burrow' } : null; };
