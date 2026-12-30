// What he makes of what he has seen: a line of his own about a stuff or a way of doing things, held apart from the one object he learnt it on, so that it can come to mind over another.
// It is written by him, in a thought that he is having anyway. Beside it is kept what he really saw at the time, and it counts as seen only as far as that bears it out: the rest is a hunch.
// What it might be good for is never said here.
import { clip } from '../../engine/mind.mjs';
import { stems } from './remember.js';
import { stuffIn, stuffOf } from './madeof.js';
import { wentWrong } from './journey.js';
export const KEEP_GLEANED = 40, SHOWN = 3;
const FRESH = 3 * 3600_000, OLD = 2 * 3600_000, one = (s) => String(s || '').replace(/\s+/g, ' ').trim(), box = (m) => m.gleaned || { n: 0, list: [], asked: 0 };
// the last go that is over and that he has not been asked about
const lastGo = (m, now) => { const g = (m.goes || []).at(-1); return g && g.out && !['waiting', 'unknown'].includes(g.out) && g.at > (box(m).asked || 0) && now - g.at < FRESH ? g : null; };
export function gleanSection(m, now) {
  const g = lastGo(m, now); if (!g) return [];
  // asked plainly, with the go itself in front of him: as one more optional thing among many he passed it over every time. "nothing" is as good an answer
  return [`=== NOTICED ===  (about your last go: ${clip(g.did, 110)}. What came of it: ${clip(one(g.end), 170)}${g.guess ? ` You had thought: "${g.guess}".` : ''} Write one plain line on what it showed you of the stuff itself, or of the way of doing it, that may hold for other things too. If it showed you nothing new, write: nothing. If you already hold something like it that now seems wrong, put its number first, like g2 | how it seems now)`, 'one line, or nothing'];
}
export const asked = (m, now) => (lastGo(m, now) ? { ...m, gleaned: { ...box(m), asked: lastGo(m, now).at } } : m);
const EMPTY = /^(?:none|no|nothing\b.{0,20}|n\/a|one line(?:, or nothing)?|\(?leave (?:it )?(?:empty|blank)\)?)[.!]?$/i;
export function readGlean(section) {
  let l = String(section || '').split('\n').map((x) => one(x.replace(/^\s*[-*•]\s+/, ''))).find(Boolean); if (!l) return null; const id = /^\[?(g\d+)\]?\s*[|:]\s*/i.exec(l); if (id) l = l.slice(id[0].length).trim();
  return EMPTY.test(l) || stems(l).size < 2 ? null : { ...(id ? { id: id[1].toLowerCase() } : {}), text: clip(l, 180) };
}
// Did he see it? Most of what he says has to be in what came of the go, and said the same way round. What he only meant to do does not count, nor does anything he says he only thinks
const MAYBE = /\b(?:maybe|perhaps|might|may|could|probably|i (?:think|guess|suppose|wonder|expect)|seems?|should|would)\b/i, NO = /\b(?:not|no|never|nothing|none|without|cannot|can't|won't|doesn't|didn't|hardly|stops?|stopped|fail(?:s|ed)?|less)\b/i;
export function borneOut(text, saw) {
  if (MAYBE.test(text)) return false; const A = stems(text), S = one(saw), W = stems(S); let n = 0; for (const w of A) if (W.has(w)) n++; if (n < 2 || n / A.size < 0.5) return false;
  const best = (S.match(/[^.!?;]+/g) || []).map((s) => { let k = 0; for (const w of stems(s)) if (A.has(w)) k++; return [k, s]; }).sort((a, b) => b[0] - a[0])[0][1], against = (s) => NO.test(s) || wentWrong(s);
  return against(text) === against(best);
}
const alike = (a, b) => { const A = stems(a), B = stems(b); let n = 0; for (const w of A) if (B.has(w)) n++; return !!A.size && !!B.size && n / Math.max(A.size, B.size) >= 0.7 && NO.test(a) === NO.test(b); };
export function applyGlean(m, r, now) {
  const go = r && lastGo(m, now); if (!go) return m; const t = (m.tries || []).find((x) => x && x.t === go.at) || {}, saw = one(t.what || go.end), B = box(m), how = borneOut(r.text, saw) ? 'saw' : 'hunch';
  // what it is about: the stuff he names, or, if he names none, the stuff he had in his hands
  const said = stuffIn(r.text), of = (said.length ? said : [...new Set((t.names || []).flatMap((n) => stuffIn(n)))]).slice(0, 4), old = r.id ? B.list.find((x) => x.id === r.id) : B.list.find((x) => alike(x.text, r.text));
  // said again after another go, it stands firmer. Something once seen is not made a hunch by saying it again
  const again = old && !r.id && old.from !== go.at, n = (B.n || 0) + (old ? 0 : 1), it = { id: old ? old.id : `g${n}`, at: now, from: go.at, text: r.text, how: how === 'saw' || (again && old.how === 'saw') ? 'saw' : 'hunch', of, saw: how === 'saw' || !old || r.id ? clip(saw, 200) : old.saw, n: again ? (old.n || 1) + 1 : 1, ...(old && r.id && !alike(old.text, r.text) ? { was: old.text } : {}) };
  const all = [...B.list.filter((x) => x !== old), it], worth = (x) => (x === it ? 1e3 : 0) + (x.how === 'saw' ? 2 : 0) + Math.min(5, x.n || 1), gone = all.length > KEEP_GLEANED ? [...all].sort((a, b) => worth(a) - worth(b) || a.at - b.at)[0] : null;
  return { ...m, gleaned: { ...B, n, list: gone ? all.filter((x) => x !== gone) : all } };
}
// What is at hand: what he is thinking of, means to do, has just done or has taken on, and what the things he speaks of are made of. Not everything he happens to carry
export function gleanLines(sim, m, now, taken = []) {
  const L = box(m).list; if (!L.length) return []; const p = m.pendingTry && m.pendingTry.req, last = (m.tries || []).at(-1), near = last && now - last.t < OLD ? last : null;
  const text = one([...(m.thoughts || []).slice(-2).map((t) => t.text), p && p.intent, ...(m.tryNext || []).map((r) => r.intent), ...(sim.queue || []).map((q) => q.text || q.doing || ''), near && near.intent, ...(near ? near.names || [] : []), ...taken].filter(Boolean).join('. ')), cue = stems(text), low = text.toLowerCase();
  const things = [...(m.pack || []), ...((m.workshop || {}).items || []), ...(m.out || []).filter((i) => !i.wild && !i.gone), ...(m.creations || [])].filter((i) => i && i.name && ((p && (p.ids || []).includes(i.id)) || low.includes(String(i.name).toLowerCase().replace(/^(?:an?|the|some) /, ''))));
  const stuff = new Set([...stuffIn(text), ...things.flatMap((i) => [...stuffOf(i), ...(i.mats || []).flatMap((x) => stuffIn(x))])]), many = {}; for (const x of L) for (const s of x.of) many[s] = (many[s] || 0) + 1;
  // a stuff that he holds a lot about says little by itself: the words decide between them
  const score = (x) => { let s = 0, k = 0; for (const w of x.of) if (stuff.has(w)) s += 1 / Math.sqrt(many[w]); for (const w of stems(x.text)) if (cue.has(w)) k++; return s || k >= 2 ? s + k * 0.3 + (x.how === 'saw' ? 0.1 : 0) : 0; };
  const hits = L.map((x) => [score(x), x]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0] || b[1].at - a[1].at).slice(0, SHOWN).map(([, x]) => x); if (!hits.length) return [];
  return [`What you made of things you tried, in your own words, that this puts you in mind of. It was one thing at one time, and may not hold for another:\n${hits.map((x) => `- [${x.id}] "${x.text.replace(/[.\s]+$/, '')}." ${x.how === 'saw' ? `You saw it${x.n > 1 ? `, ${x.n} times` : ''}` : 'Only a hunch of yours. What you saw'}: ${clip(x.saw, 130)}`).join('\n')}`];
}
export const gleanedPublic = (m) => box(m).list.map(({ id, at, text, how, of, n }) => ({ id, at, text, how, of, n }));
