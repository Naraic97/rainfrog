// Going to look at something that lies out on the island. He goes up to it, looks at it from close to, and comes away knowing what he saw.
// He used to walk to the place, look round it for a moment and go home with nothing: nothing told him that he had seen the thing, so he set out to look at it again, over and over.
// It is only ever how the thing looks. What it is, and whether it is any good, is not said here.
import * as life from '../../docs/life.js';
import * as weathering from './weathering.js';
import { closeUp } from './fungi.js';
import { stems } from './remember.js';
const H = 3600_000, SMALL = new Set([...stems('one two three four five few old lying found')]), LOOK = /\b(?:look(?:ing)?|see|study|examine|inspect|watch)\b/i, LATER = /\b(?:can|will|must|have to) (?:wait|keep)(?= (?:until|till|for)\b|\s*[.,;!]|\s*$)|\b(?:not|never) (?:going to )?(?:go|look)\b|\binstead of\b|\bhave (?:already )?(?:looked|seen)\b/i;
const bare = (n) => String(n || '').toLowerCase().replace(/^(?:the|a|an|my|some|his)\s+/, ''), key = (n) => [...stems(bare(n))].filter((w) => !SMALL.has(w));
const lies = (m) => (m.out || []).filter((i) => i && i.name && !i.gone && Number.isFinite(i.x));
// the thing he says he will look at, if it lies by the place he is going to
function meant(m, place, thought) {
  const P = life.PLACES[place]; if (!P) return null; const by = lies(m).filter((i) => i.place === place || Math.hypot(i.x - P.x, i.z - P.z) < 3.5);
  for (const s of String(thought || '').match(/[^.!?]+[.!?]*/g) || []) { if (!LOOK.test(s) || LATER.test(s)) continue; const w = stems(s), hit = by.find((i) => { const k = key(i.name); return k.length && k.filter((x) => w.has(x)).length >= Math.min(2, k.length); }); if (hit) return hit; }
  return null;
}
export function asLook(sim, m, steps, thought) {
  let done = false; return (steps || []).map((s) => {
    if (done || s.a !== 'go') return s; const i = meant(m, s.place, thought); if (!i) return s; done = true;
    const at = life.reachFor(i, life.pose(sim, sim.t || Date.now())); return { a: 'work', x: at.x, z: at.z, face: { x: i.x, z: i.z }, minutes: 1.5, hold: `look:${i.id}`, was: `go ${s.place}`, doing: `looking closely at the ${bare(i.name)}`.slice(0, 60) };
  });
}
export function lookStep(sim, m, now) {
  const g = sim.act && (sim.act.segs || []).find((s) => s.use === 'work' && /^look:/.test(s.hold || '') && now >= s.start + 30_000), k = g && `${g.hold}@${Math.round(g.start)}`; if (!g || m.lookedAt === k) return m;
  const i = lies(m).find((x) => x.id === g.hold.slice(5)); if (!i) return { ...m, lookedAt: k };
  const c = weathering.conditionOf(i), was = i.close, saw = [i.note, closeUp(i)].filter(Boolean).join(' '), same = !!was && was.key === c.key && was.name === i.name, close = { key: c.key, name: i.name, text: c.text, saw, at: now, n: same ? was.n + 1 : 1 };
  return { ...m, lookedAt: k, out: m.out.map((x) => (x.id === i.id ? { ...x, close, seen: { key: c.key, text: c.text, at: now } } : x)), events: [...(m.events || []), { t: now, kind: 'touch', label: `looked closely at the ${bare(i.name)}${same ? ', and it was all as it was before' : ''}`, text: same ? null : saw || null }].slice(-400) };
}
// what he has seen from close to, for as long as it lies there and he still has it in his head
export function lookLines(m, now) {
  const L = lies(m).filter((i) => i.close && now - i.close.at < 24 * H).sort((a, b) => b.close.at - a.close.at).slice(0, 3); if (!L.length) return [];
  return [`What you have gone up to and looked at from close to, all the way round. You have done this:\n${L.map((i) => `- [${i.id}] ${i.name}, ${i.at2 || 'out on the island'}, ${now - i.close.at < 20 * 60_000 ? 'just now' : now - i.close.at < 2 * H ? 'a little while ago' : 'earlier'}${i.close.n > 1 ? ` (${i.close.n} times, and it was the same each time)` : ''}. ${i.close.saw ? `${i.close.saw} ` : ''}It is ${i.close.text}.`).join('\n')}`];
}
