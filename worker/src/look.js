// Going to look at something that lies out on the island. He goes up to it, looks at it from close to, and comes away knowing what he saw.
// He used to walk to the place, look round it for a moment and go home with nothing: nothing told him that he had seen the thing, so he set out to look at it again, over and over.
// It is only ever how the thing looks. What it is, and whether it is any good, is not said here.
import * as life from '../../docs/life.js';
import * as weathering from './weathering.js';
import { closeUp } from './fungi.js';
import { stems } from './remember.js';
const H = 3600_000, SMALL = new Set([...stems('one two three four five few old lying found')]), LOOK = /\b(?:look(?:ing)?|see|study|examine|inspect|watch)\b/i, LATER = /\b(?:not|never) (?:going to )?(?:go|look)\b|\binstead of\b|\bhave (?:already )?(?:looked|seen)\b/i;
const bare = (n) => String(n || '').toLowerCase().replace(/^(?:the|a|an|my|some|his)\s+/, ''), key = (n) => [...stems(bare(n))].filter((w) => !SMALL.has(w));
const lies = (m) => (m.out || []).filter((i) => i && i.name && !i.gone && Number.isFinite(i.x));
// the words in which he said he would look at it
const saying = (i, thought) => { const k = key(i.name); return k.length ? (String(thought || '').match(/[^.!?]+[.!?]*/g) || []).find((s) => { if (!LOOK.test(s) || LATER.test(s)) return false; const w = stems(s); return k.filter((x) => w.has(x)).length >= Math.min(2, k.length); }) || null : null; };
// the thing he says he will look at, if it lies by the place he is going to
function meant(list, place, thought) {
  const P = life.PLACES[place]; if (!P) return null; const by = list.filter((i) => i.place === place || Math.hypot(i.x - P.x, i.z - P.z) < 3.5);
  const at = by.map((i) => ({ i, n: String(thought || '').indexOf(saying(i, thought) ?? '\u0000') })).filter((x) => x.n >= 0).sort((a, b) => a.n - b.n); if (at.length) return at[0].i;
  return null;
}
export function asLook(sim, m, steps, thought) {
  let done = false; return (steps || []).map((s) => {
    if (done || s.a !== 'go') return s; const i = meant(lies(m), s.place, thought) || meant((m.missing || []).filter((x) => !x.known), s.place, thought); if (!i) return s; done = true;
    const at = life.reachFor(i, life.pose(sim, sim.t || Date.now())); return { a: 'work', x: at.x, z: at.z, face: { x: i.x, z: i.z }, minutes: 1.5, hold: `look:${i.id}`, was: `go ${s.place}`, doing: `looking closely at the ${bare(i.name)}`.slice(0, 60) };
  });
}
// Up on a high place to look out from it: he stands on top and looks, and does not only walk up and down again. Only when that is what he said he was going for
const HIGH = { hill: /\bhill\b/i, ridge: /\b(?:ridge|high (?:bare )?rocks|high ground)\b/i, peak: /\b(?:peak|mountain|summit)\b/i, vents: /\b(?:rim|black hill|vents?)\b/i }, UP = /\b(?:up there|up high|from (?:the )?(?:top|above|there)|higher up|high up)\b/i, NOT_NOW = /\b(?:not|never|no need to|instead of|already|yesterday|tomorrow|earlier)\b|\bhave (?:looked|seen)\b|\b(?:saw|looked)\b/i;
const OUTWARD = /\blook(?:ing)? (?:(?:right|all|far|carefully|properly) )?(?:out|around|round|about|over|across|down|far|for|toward|towards|west|east|north|south)\b|\b(?:a|good|long|proper) look\b|\blookout\b|\bthe view\b|\b(?:see|watch|spot|find out)\b(?! (?:Quill|him|her)\b)/i;
export function lookOut(sim, steps, said) {
  const lines = String(said || '').match(/[^.!?]+[.!?]*/g) || []; return (steps || []).map((s) => {
    if (s.a !== 'go' || s.gather || !HIGH[s.place]) return s; const n = lines.findIndex((l) => HIGH[s.place].test(l)); if (n < 0) return s;
    const means = [lines[n], lines[n + 1]].some((l, i) => l && !NOT_NOW.test(l) && OUTWARD.test(l) && (!i || UP.test(l))), use = { ...s, a: 'use' }; return means && !life.refusal(sim, use) ? use : s;
  });
}
export function lookStep(sim, m, now) {
  const g = sim.act && (sim.act.segs || []).find((s) => s.use === 'work' && /^look:/.test(s.hold || '') && now >= s.start + 30_000), k = g && `${g.hold}@${Math.round(g.start)}`; if (!g || m.lookedAt === k) return m;
  const i = lies(m).find((x) => x.id === g.hold.slice(5));
  if (!i) { const gone = (m.missing || []).find((x) => x.id === g.hold.slice(5) && !x.known); return { ...m, lookedAt: k, ...(gone ? { missing: m.missing.map((x) => (x === gone ? { ...x, known: now } : x)), events: [...(m.events || []), { t: now, kind: 'touch', label: `went to look at the ${bare(gone.name)}, and there was nothing there any more`, text: null }].slice(-400) } : {}) }; }
  const said = (m.thoughts || []).slice(-2).reverse().map((t) => saying(i, t.text)).find(Boolean), c = weathering.conditionOf(i), was = i.close, saw = [i.note, closeUp(i)].filter(Boolean).join(' '), same = !!was && was.key === c.key && was.name === i.name, close = { key: c.key, name: i.name, text: c.text, saw, at: now, said: said ? said.trim().slice(0, 220) : null, n: same ? was.n + 1 : 1 };
  return { ...m, lookedAt: k, out: m.out.map((x) => (x.id === i.id ? { ...x, close, seen: { key: c.key, text: c.text, at: now } } : x)), events: [...(m.events || []), { t: now, kind: 'touch', label: `looked closely at the ${bare(i.name)}${same ? ' from every side, and it was all as it was before' : ''}`, text: saw || null }].slice(-400) };
}
// What lay on the island and is there no longer. Nobody tells him: he finds it out by going there to look. Only what he ate himself he knows about at once
export function goneStep(sim, m, now) {
  const L = lies(m).filter((i) => i.wild), was = m.eyed || [], here = new Set(L.map((i) => i.id)), lost = was.filter((i) => !here.has(i.id)); if (!lost.length && was.length === L.length && L.every((i, n) => was[n].id === i.id && was[n].name === i.name)) return m;
  const names = new Set([...(m.pack || []), ...((m.workshop || {}).items || []), ...(m.out || []).filter((i) => !i.wild)].map((i) => i.name)), ate = (i) => (m.ateFungi || []).some((f) => f.name === i.name && now - f.at < 30 * 60_000);
  const left = lost.filter((i) => ate(i) || !names.has(i.name)).map((i) => ({ ...i, at: now, ...(ate(i) ? { ate: true, known: now } : {}) }));
  return { ...m, eyed: L.map((i) => ({ id: i.id, name: i.name, x: i.x, z: i.z, place: i.place, at2: i.at2 })), missing: [...(m.missing || []).filter((i) => now - (i.known || i.at) < 48 * H && !here.has(i.id)), ...left].slice(-8) };
}
// what he has seen from close to, for as long as it lies there and he still has it in his head
export function lookLines(m, now) {
  const L = lies(m).filter((i) => i.close && now - i.close.at < 24 * H).sort((a, b) => b.close.at - a.close.at).slice(0, 3), out = [], none = (m.missing || []).filter((i) => i.known && now - i.known < 30 * H).slice(-3);
  if (none.length) out.push(`What used to lie about on the island and is there no longer:\n${none.map((i) => `- ${i.name}, ${i.at2 || 'out on the island'}: ${i.ate ? 'you ate what there was, and there is nothing left there to look at' : 'you went to look, and there was nothing there any more'}.`).join('\n')}`);
  if (L.length) out.push(`What you have gone up to and looked at from close to, all the way round. You have done this:\n${L.map((i) => `- [${i.id}] ${i.name}, ${i.at2 || 'out on the island'}, ${now - i.close.at < 20 * 60_000 ? 'just now' : now - i.close.at < 2 * H ? 'a little while ago' : 'earlier'}${i.close.n > 1 ? ` (${i.close.n} times, and it was the same each time)` : ''}. ${i.close.saw ? `${i.close.saw} ` : ''}It is ${i.close.text}.${i.close.said ? ` The last time, you had said: "${i.close.said}" You went, and you saw every side of it then, whichever way you came at it.` : ''}`).join('\n')}`);
  return out;
}
