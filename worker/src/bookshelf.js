// The bookcase in the reading nook, and how he reads from it. Which book he takes down is his own choice, by what he said he wanted to read.
// If it has hold of him he stays and reads on, a piece at a time, and what has struck him in a book is kept with it, so that the next time he knows where he was.
import { bookInMind } from './tomind.js';
import * as life from '../../docs/life.js';
import * as mind from '../../engine/mind.mjs';
import { SHELF, bookOf, titled } from '../../engine/books.mjs';
import { bookIn, unread, notHis } from './present.js';
import { CASE, BOARDS, ROOM, wideOf } from '../../docs/covers.js';
import { conditionOf } from './weathering.js';
import * as frombook from './frombook.js';
const H = 3600_000, MIN = 60_000, STRETCH = 8 * MIN;
const LONG = 3; // from this many pieces it was a proper sitting, and he leaves the nook alone for a good while after it. Shorter ones close together are counted as one
export const BREAK = 60 * MIN, FOUL_BREAK = 45 * MIN; // how long that is, and when there is little to do out of doors
const foul = (w) => !!w && (['storm', 'snow'].includes(w.kind) || (['rain', 'drizzle'].includes(w.kind) && Number(w.tempC) < 6) || Number(w.windKmh) >= 38);
const breakOf = (m) => (foul(m.weather) ? FOUL_BREAK : BREAK);
export const restsTill = (m) => (m.sat && m.sat.n >= LONG ? m.sat.end + breakOf(m) : 0);
export const MOST = 6; // pieces at one sitting, the first one with them: about three quarters of an hour
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), low = (s) => String(s || '').toLowerCase();

// ---- which book he means ----
const NOT_NOW = /\b(can wait|will wait|will keep|leave .{0,40}\b(?:for now|alone)|not (?:now|today|yet)|finished with|have finished|do not want|don't want|instead of)\b/i;
const PLAIN = new Set('Quill Mizzle Christmas Radio The This That These Those There They Then After Before When While What Where Which And But His Her Its Not Now For From With One Two All Some Once Also Still Maybe Perhaps Even Just Today Tonight Tomorrow'.split(' '));
// names inside a sentence (the Crocodile, the Elephant): not its first word, which has a capital anyway
const namesIn = (s) => [...new Set([...s.matchAll(/[A-Z][a-z]{3,}/g)].filter((x) => x.index > 0 && !PLAIN.has(x[0])).map((x) => x[0]))];
const ON = /\b(?:read(?:ing)? on|(?:go|going|carry|carrying) on (?:with|reading)|keep reading|read (?:some )?more of (?:it|the book)|(?:from )?where I (?:stopped|left off|got to))\b/i, wordsIn = (t) => new Set(low(t).match(/[a-z]{3,}/g)?.filter((w) => !COMMON.has(w)) || []);
const COMMON = new Set('the and for with from that this then than them they there have has had was were will would could into out not but what when where which who how its his her him you your are all any some more most very just only also about after before over under one two see says said say book read reading cafe stopped going want find'.split(' '));
const KEYS = (b) => low(b.title).replace(/^the (?:tale|book|story) of |^(?:the|an?) /, '').split(/[^a-z-]+/).filter((w) => w.length > 5 && !/^(?:natural|history|children|stories|animal)$/.test(w));
function scoreOf(b, s, told, held) {
  const t = low(s); if (t.includes(low(b.title).replace(/^(?:the|an?) /, ''))) return 10;
  let n = 0; const last = String(b.by || '').split(' ').at(-1), booky = /\b(?:read\w*|books?|story|stories|page|chapter)\b/.test(t);
  if (last.length > 4 && new RegExp(`\\b${esc(last)}\\b`).test(s)) n += held ? 6 : 4;
  if (booky) n += 3 * KEYS(b).filter((w) => t.includes(w.replace(/s$/, ''))).length;
  if (told) n += 3 * namesIn(s).filter((w) => new RegExp(`\\b${esc(w)}`).test(told)).length;
  if (held && /\bbooks?\b/.test(t) && b.kind) n += 3 * [...new Set(low(b.kind).match(/[a-z]{4,}/g))].filter((w) => !/^(?:book|about|making|living|using)$/.test(w) && new RegExp(`\\b${esc(w.replace(/(?:ing|s)$/, ''))}`).test(t)).length;
  return n;
}
// Out of his last few thoughts, the newest that speaks of a book. If it speaks of two, the first of them that he has not sat down with since
export function wanted(m, now) {
  const R = m.reading || {}, own = [...(m.pack || []), ...(m.out || []), ...((m.workshop && m.workshop.items) || [])].map(bookIn).filter(Boolean), ids = new Set([...Object.keys(R), ...own.map((b) => String(b.id))]);
  const all = [...own, ...SHELF.filter((b) => !own.includes(b)), ...Object.entries(R).filter(([id]) => !bookOf(id)).map(([id, r]) => ({ id, title: r.title }))].filter((b) => b.title && (ids.has(String(b.id)) || SHELF.includes(b)));
  const told = Object.fromEntries(all.filter((b) => R[b.id]).map((b) => [b.id, [R[b.id].soFar || '', ...(m.browsed || []).filter((x) => String(x.title || '').startsWith(b.title)).map((x) => x.extract), ...(m.lessons || []).filter((l) => String(l.text).startsWith(b.title)).map((l) => l.text)].join(' ')]));
  for (const th of (m.thoughts || []).slice(-3).reverse()) {
    if (now - th.at > 3 * H) break; const hits = [];
    for (const s of String(th.text || '').split(/(?<=[.!?])\s+/)) {
      if (NOT_NOW.test(s)) continue;
      for (const part of s.split(/\b(?:and then|then|after that)\b/i)) { const best = all.map((b) => [scoreOf(b, part, told[b.id], ids.has(String(b.id))), (R[b.id] || {}).at || 0, b]).filter(([n]) => n >= 3).sort((x, y) => y[0] - x[0] || y[1] - x[1])[0]; if (best && !hits.includes(best[2])) hits.push(best[2]); }
    }
    if (hits.length) return hits.find((b) => !(((R[b.id] || {}).at || 0) > th.at)) || hits.at(-1);
    // "I will read on from where I stopped", and no title: it is the book that what he says comes out of, and if that is not plain, the one he last had open
    if (String(th.text || '').split(/(?<=[.!?])\s+/).some((s) => ON.test(s) && !NOT_NOW.test(s))) { const mine = [...wordsIn(th.text)], had = all.filter((b) => R[b.id] && !R[b.id].done && R[b.id].at <= th.at).map((b) => { const t = wordsIn(told[b.id]); return [mine.filter((w) => t.has(w)).length, R[b.id].at, b]; }).sort((x, y) => (Math.abs(x[0] - y[0]) >= 2 ? y[0] - x[0] : y[1] - x[1])); if (had[0]) return had[0][2]; }
  }
  return null;
}

// He is sitting with one book, and has had a thought since he sat down that names another: the next page he turns is in that one
export function changedTo(m, act, now) {
  const b = m.browsing; if (!b || !b.book || !act) return null; const T = (m.thoughts || []).filter((t) => t.at > act.start); if (!T.length) return null;
  const w = wanted({ ...m, thoughts: T }, now); return w && String(w.id) !== String(b.book.id) && !(((m.reading || {})[w.id] || {}).at > T.at(-1).at) ? w : null;
}
// the one he means to open next, by his own latest words, for whoever looks on: null when he has said nothing of it, or has opened it since
export function nextBook(m, now) { const w = wanted(m, now), at = w && ((m.reading || {})[w.id] || {}).at, last = ((m.thoughts || []).at(-1) || {}).at || 0; return w && !(at > last) ? String(w.id) : null; }

// ---- a book is where it is ----
// One of his own can only be read where he has it: with him, or on the bookcase. If it lies somewhere else he goes and gets it before he sits down
export const onCase = (i) => i.place === 'nook' && !!bookIn(i);
const isIt = (id) => (i) => String((bookIn(i) || {}).id) === String(id), shed = (m) => (m.workshop && m.workshop.items) || [];
const withHim = (m, id) => (m.pack || []).find(isIt(id)) || shed(m).find((i) => i.where === 'carried' && isIt(id)(i)) || null;
export const atHand = (m, id) => !!withHim(m, id) || (m.out || []).some((i) => onCase(i) && isIt(id)(i)) || ![...shed(m), ...(m.out || [])].some(isIt(id));
export const bookTrip = (ids, at, now) => ({ step: { a: 'work', x: at.x, z: at.z, minutes: 1.5, doing: FETCH }, run: { ids: ids.map(String), at: now } });
const FETCH = 'getting his book to take it to the nook', nook = (s) => !!s && ['use', 'go'].includes(s.a) && s.place === 'nook';
export function bookStep(sim, m, now) {
  const act = sim.act, seg = act && (act.segs || []).at(-1), run = m.bookRun;
  if (run && now - run.at > 30 * MIN) return { sim, m: { ...m, bookRun: null } };
  if (run && seg && seg.doing === FETCH && now >= seg.start) { // he has got to it: it is with him from now on
    const [id, ...rest0] = run.ids || [run.id], lies = (m.out || []).find(isIt(id)), kept = shed(m).find(isIt(id)), it = lies || kept, left = rest0.length ? { ...run, ids: rest0 } : null; if (!it || !m.workshop) return left ? bookStep(sim, { ...m, bookRun: left }, now) : { sim, m: { ...m, bookRun: null } };
    const { x, z, y, up, place, home, at2, leftAt, ...rest } = it, n = m.workshop.nextId || 1, mine = { ...rest, where: 'carried', looked: it.looked || 0, ignored: 0, ...(lies ? { id: `o${n}` } : {}) };
    const got = { ...m, bookRun: left, out: (m.out || []).filter((i) => i !== lies), workshop: { ...m.workshop, nextId: lies ? n + 1 : n, items: kept && !lies ? shed(m).map((i) => (i === kept ? mine : i)) : [...shed(m), mine] }, events: [...(m.events || []), { t: now, kind: 'make', label: `went and got ${it.name}, to take it to the nook`, text: null }].slice(-400) }; return left ? bookStep(sim, got, now) : { sim, m: got };
  }
  if (!(sim.abilities || []).includes('library') || run || m.loanRun) return { sim, m };
  const home = !!seat(sim) && seat(sim).seg.place === 'burrow';
  { const at = seat(sim); if (at && !home && now >= at.seg.start && now < at.seg.end) for (const b of [...(m.pack || []), ...shed(m).filter((i) => i.where === 'carried')].map(bookIn).filter(Boolean)) m = shelve(m, b.id, now); } // he has brought them, and stands them on the bookcase as he sits down
  // for a while after a proper sitting he does not go back to a book. One he had meant to look something up in waits until then, and the cafe screen is free for other things
  const till = seat(sim) ? 0 : restsTill(m), resting = now < till;
  if (resting && /^\s*library\s*:/i.test((m.pendingLookup || {}).topic || '')) { const { more = [], ...l } = m.pendingLookup; m = { ...m, bookAsk: l, pendingLookup: more.length ? { ...l, topic: more[0], more: more.slice(1) } : null }; }
  else if (!resting && m.bookAsk && !m.pendingLookup) m = { ...m, bookAsk: null, ...(now - m.bookAsk.at < 6 * H ? { pendingLookup: { ...m.bookAsk, at: now } } : {}) };
  const L = m.pendingLookup, asked = L && now - L.at < 3 * H && /^\s*library\s*:/i.test(L.topic || '') ? titled(L.topic) : null; let q = sim.queue || [];
  if (asked && q[0] && q[0].a === 'use' && q[0].place === 'cafe') { q = [{ a: 'use', place: 'nook' }, ...q.slice(1).filter((s) => !nook(s))]; sim = { ...sim, queue: q }; } // a book is read in the nook, and not off the screen
  // going to the nook while he is sitting in it is the same visit, and not another one after it. How long he has sat is kept, so that getting up and straight down again does not begin a new count
  { const at = seat(sim), b = m.browsing; if (at && b && b.actStart === at.act.start && !(m.sat && m.sat.end === at.seg.end && m.sat.n === (b.pieces || 1))) m = { ...m, sat: { end: at.seg.end, n: b.pieces || 1 } };
    if ((at && !home && !asked) || resting) { let k = 0; while (nook(q[k])) k++; if (k) { q = q.slice(k); sim = { ...sim, queue: q }; } } }
  { const t = restsTill(m), rest = now < t ? t : 0; if ((sim.bookRest || 0) !== rest) sim = { ...sim, bookRest: rest }; } // known while he still sits there, so that he does not get up and go straight back
  if (home) return { sim, m };
  const s = seat(sim), sits = s && s.act.segs[0].k !== undefined && !(m.browsing && m.browsing.actStart === s.act.start) && now < s.seg.end; if (!sits && !nook(q[0])) return { sim, m };
  const want = asked || wanted(m, now) || unread(m); if (!want || atHand(m, want.id)) return { sim, m };
  if ((m.out || []).some((i) => i.loan && i.place === 'burrow' && isIt(want.id)(i)) && !sits) return { sim: { ...sim, queue: [{ a: 'stay', what: 'book', said: 'reading my book' }, ...q.slice(1)] }, m }; // the one he means is at home, so that is where he reads it
  const lies = (m.out || []).find(isIt(want.id)), p = life.pose(sim, now), W = life.PLACES.workshop, at = lies ? life.reachFor(lies, p) : { x: W.x, z: W.z }; if (life.ashore(p) !== life.ashore(at)) return { sim, m };
  const { step: go, run: bookRun } = bookTrip([want.id], at, now), m2 = { ...m, bookRun };
  if (!sits) return { sim: { ...sim, queue: [go, ...q].slice(0, 8) }, m: m2 };
  const r = sim.recent || [], k = r.lastIndexOf('use:nook'); return { sim: { ...sim, act: null, pos: { x: p.x, z: p.z }, recent: r.filter((_, i) => i !== k), queue: [go, { a: 'use', place: 'nook' }, ...q].slice(0, 8) }, m: m2 };
}

// ---- his own books stand on the bookcase ----
// He reads them in the nook, so that is where they stay when he gets up: standing on the shelves of the bookcase, side by side. The first time, he puts them there himself
// four shelves, from the bottom one up. Where a book stands is kept as the shelf (`up`) and how far along it is; the page (docs/bookcase.js) stands them close together
export const r2 = (v) => Math.round(v * 100) / 100, NZ = life.CAFE.local(life.CAFE.nook).z;
const alongOf = (o) => life.CAFE.local(o).z, at = (row, along) => { const p = life.CAFE.w(CASE.x, NZ + along); return { x: p.x, z: p.z, up: BOARDS[row] }; };
// (his first two lay on top of it, before there was room inside: they stand at the front of the third shelf now)
const rowOf = (o) => ((o.up || 0) >= 1.5 || !o.up ? 2 : BOARDS.reduce((b, y, i) => (Math.abs(o.up - y) < Math.abs(o.up - BOARDS[b]) ? i : b), 0)), keyOf = (o) => ((o.up || 0) >= 1.5 || !o.up ? -9 : alongOf(o));
export const shelves = (out) => BOARDS.map((_, i) => (out || []).filter((o) => onCase(o) && rowOf(o) === i).sort((a, b) => keyOf(a) - keyOf(b) || (a.leftAt || 0) - (b.leftAt || 0)));
export const longOf = (l) => l.reduce((n, o) => n + wideOf(o.name), 0);
export const fits = (row, l, name) => longOf(l) + wideOf(name) <= ROOM[row];
// he fills the shelves at the height of his eyes first, and leaves some room on each before he begins the next
const ORDER = [2, 1, 3, 0], WIDE = 0.12 * 0.335;
export function freeTop(m, name = '') {
  const S = shelves(m.out), W = name ? wideOf(name) : WIDE, i = ORDER.find((k) => longOf(S[k]) + W <= ROOM[k] * 0.7) ?? [...ORDER].sort((a, b) => ROOM[b] - longOf(S[b]) - ROOM[a] + longOf(S[a]))[0]; return at(i, longOf(S[i]) - CASE.half + W / 2);
}
export const roomLeft = (m, name) => shelves(m.out).some((l, i) => fits(i, l, name));
// each where it stands now: when one is taken out, those after it move up
export function stand(out, S) { const to = new Map(); S.forEach((l, i) => { let n = -CASE.half; for (const o of l) { const w = wideOf(o.name); to.set(o, at(i, n + w / 2)); n += w; } }); return to.size ? out.map((o) => { const p = to.get(o); return p && (p.x !== o.x || p.z !== o.z || p.up !== o.up) ? { ...o, ...p } : o; }) : out; }
export const tidied = (out) => stand(out, shelves(out));
export function shelve(m, id, now) {
  const it = withHim(m, id); if (!it || it.loan) return m; // one he has borrowed goes back when he means it to (loans.js)
  const spot = freeTop(m, it.name), n = m.packNext || 1, fresh = !/^p\d/.test(it.id);
  const { where, looked, ignored, y, place, home, ...rest } = it, away = (l) => (l || []).filter((i) => i !== it);
  return { ...m, pack: away(m.pack), ...(m.workshop ? { workshop: { ...m.workshop, items: away(m.workshop.items) } } : {}), ...(fresh ? { packNext: n + 1 } : {}),
    out: [...away(m.out), { ...rest, id: fresh ? `p${n}` : it.id, ...spot, place: 'nook', at2: 'on the bookcase in the reading nook', leftAt: now, seen: { key: conditionOf(it).key, text: conditionOf(it).text, at: now } }],
    events: [...(m.events || []), { t: now, kind: 'make', label: `stood ${it.name} on the bookcase in the reading nook`, text: null }].slice(-400) };
}

// ---- reading on ----
const seat = (sim) => { const act = sim.act, seg = act && (act.segs || []).at(-1); return seg && seg.k === 'do' && seg.use === 'readbook' ? { act, seg } : null; };
// under this there is a chill on him (life.js), and it does not go off by itself where he sits: he looks up from the book and thinks what to do about it
const CHILLED = 46;
// what his body says as he comes to the end of a page. He is only told how it is, and turns the page or not as he likes
const bodyNow = (sim, m) => { const n = sim.needs || {}, w = m.warm ?? 60; return [w < life.SHIVERS ? 'You are cold, and shivering.' : w < CHILLED ? m.warming ? 'There is a chill on you, and it is slowly going off while you sit here.' : 'There is a chill on you, and it is not going off while you sit here.' : '', (n.belly ?? 60) < 40 ? 'You are hungry.' : '', (n.rest ?? 60) < 38 ? 'You are tired.' : ''].filter(Boolean).join(' '); };
// nothing in him says that he should be getting up
const easy = (sim, m) => { const n = sim.needs || {}; return (n.belly ?? 60) > 34 && (n.rest ?? 60) > 26 && (n.social ?? 60) > 22 && (n.comfort ?? 60) > 28 && ((m.warm ?? 60) >= CHILLED || (m.warming && m.warm >= life.SHIVERS)) && !life.sleepy(sim) && !(m.gifts || []).some((g) => !g.seenAt); };
export async function readEnd(sim, m, now, env, ask, addLesson) {
  const b = m.browsing; if (!b || !b.book || b.noted || !b.extract || now - b.at > 25 * MIN || now < (b.tryAt || 0) || !(env.ANTHROPIC_API_KEY || env.GEMINI_API_KEY)) return { sim, m };
  const s = seat(sim), here = s && b.actStart === s.act.start; if (here && s.seg.end - now > 75_000) return { sim, m };
  const old = (m.reading || {})[b.book.id] || { title: b.book.title }, kept = old.kept || [], n = b.pieces || 1;
  const res = await ask([`You are a small rain frog who sits ${s && s.seg.place === 'burrow' ? 'at home in his burrow' : 'in a reading nook'} with an old book. You have just read a piece of it, and you look up from the page for a moment.`, mind.NAIVE,
    'Reply in exactly this form:', 'SO FAR: <two to four plain sentences: the whole of what you have read in this book up to now, as you understand it, with who is in it or what it is about, and where it has got to>', 'KEEP: <up to three separate things from this piece worth remembering, with | between them: something that happened, how something is done and with what, a word and what it seems to mean. Particular things, in your own words, not that it was nice. Or none>', 'WONDER: <one thing it makes you want to find out, or try, or none>', 'FEEL: <one plain sentence: how you feel about this book now, and what in it makes you feel so. Whatever is true for you, liking it or not, and it may have changed since last time>', ...(m.fromBook ? [] : [frombook.ASK]), 'ON: <yes if you want to turn the page and read on now, or no if you have had enough of it for this time. Either is all right>'].join('\n'),
    `The book: ${b.title}${b.book.far ? ` (you are ${b.book.far}% of the way through)` : ''}. This is piece ${n} of this sitting.\n${old.soFar ? `What you had of it before this:\n${old.soFar}\n` : ''}${kept.length ? `What you kept from it:\n${kept.slice(-6).map((x) => `- ${x}`).join('\n')}\n` : ''}${old.feel ? `How you felt about it last time: ${old.feel}\n` : ''}\nWhat you have just read:\n${b.extract}${b.seen ? `\n\nThere was a picture on the page, and you looked at it for a while. What it showed: ${b.seen}` : ''}${here && bodyNow(sim, m) ? `\n\nHow you are, as you look up: ${bodyNow(sim, m)}` : ''}`, env);
  const line = (k) => { const x = String((res && res.text) || '').match(new RegExp(`^\\s*${k}\\s*:\\s*(.+)$`, 'im')); return x ? x[1].trim() : ''; }, soFar = mind.clip(line('SO FAR'), 700);
  if (!soFar) { const tries = (b.tries || 0) + 1; return { sim, m: { ...m, browsing: { ...b, tries, tryAt: now + 2 * MIN, ...(tries >= 3 ? { noted: now } : {}) } } }; }
  const add = line('KEEP').split('|').map((x) => mind.clip(x.trim(), 200)).filter((x) => x.length > 8 && !mind.isEmptyAnswer(x)).slice(0, 3), w = mind.clip(line('WONDER'), 200), wonder = w && !mind.isEmptyAnswer(w) ? w : null, f = mind.clip(line('FEEL'), 240), feel = f && !mind.isEmptyAnswer(f) ? f : old.feel || null, home = !!s && s.seg.place === 'burrow', swap = here && !home ? changedTo(m, s.act, now) : null, eager = /^yes/i.test(line('ON')) && !b.book.done;
  const stays = (eager || !!(swap && atHand(m, swap.id))) && here && !b.book.peek && n < MOST && (atHand(m, b.book.id) || home) && easy(sim, m), took = [...add, wonder ? `Wants to know: ${wonder}` : ''].filter(Boolean).join(' / ');
  if (here && !b.book.peek) m = frombook.take(m, b.book.title, line('TRY'), now);
  const wants = m.fromBook && m.fromBook.at === now ? m.fromBook.text : null;
  const next = { ...m, reading: { ...m.reading, [b.book.id]: { ...old, soFar: b.book.peek ? old.soFar || null : soFar, kept: [...kept, ...add].slice(-14), wonder: wonder || old.wonder || null, feel, eager } }, lessons: add.reduce((L, x) => addLesson(L, { at: now, by: 'page', text: `${b.book.title}: ${x}` }), m.lessons),
    browsing: { ...b, noted: now, tookAt: b.tookAt || now, pieces: n, ...(stays ? { turn: true } : {}) }, ...(took || wants ? { events: [...(m.events || []), { t: now, kind: 'learned', label: `took from “${b.title}”`, text: [took, wants ? `Wants to try: ${wants}` : ''].filter(Boolean).join(' / ') }].slice(-400) } : {}) };
  if (!stays) return { sim, m: here && (n >= LONG || ((m.warm ?? 60) < CHILLED && !m.warming)) ? { ...next, bookShut: now } : next }; // after a long read, or with a chill on him, he looks up and thinks what he will do now
  const end = s.seg.end + STRETCH, seg = { ...s.seg, end, planned: (s.seg.planned || STRETCH) + STRETCH };
  return { sim: { ...sim, act: { ...s.act, end, segs: [...s.act.segs.slice(0, -1), seg] } }, m: next };
}

// ---- what he knows of his books when he thinks ----
// he has closed the book after a long read, and has not thought since. If a thought failed it is not tried over and over
export const justShut = (m, now = m.bookShut) => !!m.bookShut && now - m.bookShut < 30 * MIN && (((m.thoughts || []).at(-1) || {}).at || 0) < m.bookShut && !(m.lastError && m.lastError.at > m.bookShut);
// a new sitting so soon after the last one goes on with its count
export const satBefore = (m, start) => (m.sat && start >= m.sat.end - 1000 && start - m.sat.end < breakOf(m) ? m.sat.n : 0);
export function shelfLines(m, spines, now = 0, mind = null) {
  const R = m.reading || {}, open = Object.entries(R).filter(([, r]) => r && r.title).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)), eye = spines.filter((b) => !R[b.id]);
  const rests = now > 0 && now < restsTill(m), state = (r) => (r.done ? 'read to the end' : r.far ? `${r.far}% read` : 'not finished'), out = [];
  const own = [...(m.pack || []), ...(m.out || []), ...((m.workshop && m.workshop.items) || [])].filter((i) => !notHis(i)).map((i) => [bookIn(i), onCase(i) ? 'on the bookcase' : i.where === 'carried' || (m.pack || []).includes(i) ? 'with you' : i.where ? 'in the workshop' : `left ${i.at2 || 'out on the island'}`]).filter(([b]) => b).filter(([b], i, l) => l.findIndex(([x]) => x === b) === i);
  if (own.length) out.push(`Books of your own: ${own.map(([b, c], k) => `"${b.title}"${own.length > 6 && k < own.length - 3 ? '' : `, ${b.kind || `by ${b.by}`}`} (${R[b.id] ? state(R[b.id]) : 'not opened yet'}; ${c})`).join('; ')}. You read them where you read any book, in the nook, and what stands on the bookcase is there whenever you want it. One that lies somewhere else you go and get first.`);
  out.push(`On the bookcase in the reading nook at the cafe (use nook)${eye.length ? `, at your eye level: ${eye.map((b) => `"${b.title}"`).join(', ')}` : ''}. ${open.length ? `You have opened: ${open.slice(0, 12).map(([, r]) => `"${r.title}" (${state(r)})`).join(', ')}. A book goes on from where you stopped. ` : 'You have never opened one of them. '}${rests ? 'You have not long got up from a good long read, and your eyes are tired of small print. It will be a while before they want more of it. The books will keep. ' : ''}Which one you take down is up to you: say in your thought which you want to read, and sit in the nook. You can stay with it for as long as it holds you. To find the part of a book about one thing, without losing your place in it, LOOK UP library: its title: and the thing.`);
  const [id, r] = open.find(([, x]) => x.soFar && !x.done) || [];
  if (justShut(m) && m.browsing) out.push(`You are just closing "${(m.browsing.book || m.browsing).title}", after about ${Math.round((m.browsing.pieces || 1) * 8 / 5) * 5} minutes with it. Your place in it is kept.`);
  const B = id ? bookInMind(r, m, now, mind) : null; if (id && !B.full && B.kept.length) out.push(`From "${r.title}", that comes back to you now:\n${B.kept.map((x) => `- ${x}`).join('\n')}`);
  if (id && B.full) out.push(`"${r.title}", as far as you have read: ${r.soFar}${B.kept.length ? `\nWhat you kept from it:\n${B.kept.map((x) => `- ${x}`).join('\n')}` : ''}${r.feel ? `\nHow you felt about it: ${r.feel}` : ''}${r.eager && !rests ? '\nYou wanted to read on when you put it down.' : ''}`);
  return out;
}
