// Something out of a book that he would like to try for himself. It starts only from his own words, as he looks up from the page, and it stays on his mind until he has had a proper go at it.
// Nothing here tells him how it is done, what it needs or that he ought to: he may do it his own way, do something else, or say that he is leaving it.
import { clip, isEmptyAnswer } from '../../engine/mind.mjs';
import * as life from '../../docs/life.js';
import * as heron from './heron.js';
import { foggy } from './high.js';
import { words as stems } from './projects.js';
const MIN = 60_000, H = 60 * MIN;
export const GOES = 3; // this many goes is a proper go, whatever came of them. So is one that made something
const FRESH = 3 * H, AGAIN = 2 * H, FADES = 24 * H; // put to him at every thought while it is new, then now and then, and it fades after four island days
const words = (t) => new Set([...stems(t)].map((w) => w.replace(/(.)\1$/, '$1'))); // cross and crossed are one word
const share = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n += 1; return n; };

export const ASK = 'TRY: <one thing out of this piece that you would like to try for yourself with your own hands, with the sort of things there are on the island, in your own words. Or none: there is often nothing, and that is all right>';
// what he said he would like to try. One at a time: while there is one he has not had a proper go at, he is not asked for another
export function take(m, title, line, now) {
  const text = clip(String(line || '').trim(), 200); if (m.fromBook || !text || isEmptyAnswer(text) || words(text).size < 2) return m;
  return { ...m, fromBook: { title, text, at: now, goes: [] } };
}
// words that turn up in any work with the hands say nothing of which thing he is at: spinning a stick over shavings laid under it is not the platform of forked sticks
const ANY = words('stick twig stone wood lay laid push pull press hold through damp dry wet ground height hard inside outside beneath side end smooth flat short thin turn slip watch');
const telling = (t) => { const W = words(t), T = new Set([...W].filter((w) => !ANY.has(w))); return T.size >= 2 ? T : W; };
// a go at it is about the very things he named, or goes on from the last go and still has one of them in it
export const isGo = (b, text) => { const W = words(text), A = telling(b.text), last = b.goes.at(-1), n = share(A, W); return n >= Math.min(2, A.size) || (n >= 1 && (share(words(b.text), W) >= 3 || (!!last && share(words(last.did), W) >= 3))); };
// what is written down of it afterwards: what he did and what came of it, never only what he had wanted
const stop = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
export const tale = (b) => `He wanted to: ${stop(b.text)} What he did: ${b.goes.slice(-GOES).map((g) => `${stop(g.did)}${g.came ? ` ${stop(g.came)}` : ''}`).join(' Then: ')}${b.goes.some((g) => g.made) ? '' : ' Nothing was made of it.'}`;
const LEAVES = /\b(?:leav(?:e|ing) (?:it|that|this|the)\b|let(?:ting)? (?:it|that|this|the)\b.{0,40}\bgo\b|giv(?:e|ing) up on|do not want to|don't want to|no longer want|not going to|forget about)/i;
export function bookTryStep(sim, m, now) {
  let b = m.fromBook; if (!b) return m; const seen = b.seen || b.at;
  const tries = (m.tries || []).filter((t) => t && t.t > seen).map((t) => ({ at: t.t, did: clip(String(t.intent || '').replace(/^to\s+/i, ''), 140), came: clip(t.what || '', 220), made: (t.made || []).length > 0, all: `${t.intent || ''} ${(t.names || []).join(' ')}` }));
  const built = (m.creations || []).filter((c) => c.madeAt > seen && c.kind !== 'plant' && c.name).map((c) => ({ at: c.madeAt, did: `made ${c.name}`, came: '', made: true, all: `${c.name} ${c.desc || ''} ${c.for || ''}` }));
  for (const { all, ...g } of [...tries, ...built].sort((x, y) => x.at - y.at)) if (isGo(b, all)) b = { ...b, goes: [...b.goes, g] };
  const last = Math.max(seen, ...tries.map((t) => t.at), ...built.map((c) => c.at)); if (last > seen) b = { ...b, seen: last };
  if (b.goes.length >= GOES || b.goes.some((g) => g.made)) return { ...m, fromBook: null, events: [...(m.events || []), { t: now, kind: 'learned', label: `had a proper go at something out of “${b.title}”`, text: tale(b) }].slice(-400) };
  const th = (m.thoughts || []).at(-1), A = words(b.text);
  if (now - b.at > FADES || (th && th.at > b.at && (String(th.text || '').match(/[^.!?]+/g) || []).some((s) => LEAVES.test(s) && share(A, words(s)) >= Math.min(2, A.size)))) return { ...m, fromBook: null };
  return b === m.fromBook ? m : { ...m, fromBook: b };
}
// food, cold and danger come first: nothing is said of it then. A chill is not enough to put it out of his mind
const pressed = (sim, m, now) => { const n = sim.needs || {}; return n.belly < 25 || n.rest < 22 || (m.warm ?? 60) < life.SHIVERS || heron.alarmed(m, now) || foggy(m, now); };
const comes = (sim, m, now) => { const b = m.fromBook; return !!b && !pressed(sim, m, now) && (now - Math.max(b.at, ((b.goes || []).at(-1) || {}).at || 0) < FRESH || now - (b.shownAt || 0) >= AGAIN); };
export const bookTryShown = (sim, m, now) => (comes(sim, m, now) ? { ...m, fromBook: { ...m.fromBook, shownAt: now } } : m);
export function bookTryLines(sim, m, now) {
  if (!comes(sim, m, now)) return []; const b = m.fromBook, end = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
  return [`Something in "${b.title}" that you wanted to try for yourself, in your own words: "${end(b.text)}" ${b.goes.length ? `It is still on your mind. What you have tried:\n${b.goes.map((g) => `- ${end(g.did)}${g.came ? ` ${end(g.came)}` : ''}`).join('\n')}` : 'It is on your mind, and you have not had a go at it yet.'}\nYou can go about it in any way you like, or do something else, or leave it.`];
}
