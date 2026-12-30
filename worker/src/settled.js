import { keenWords } from './projects.js';
import { notOnHim } from './belongings.js';
import { staleBow } from './bowdry.js';
import { oldWeather, calm } from './weatherwas.js';
import { oldHand } from './putoff.js';
import { oldFire } from './fire.js';
// When he has had the answer, or has been round the same thing several times, he is told so, plainly. Never what to do instead: that is his.
const H = 3600_000, norm = (t) => String(t || '').toLowerCase().replace(/^\s*[a-z]+\s*:\s*/, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
const KNOWN = [['leaves', /\brain on (the )?leaves\b/i, 'rain on leaves'], ['roof', /\brain on (the|a) roof\b/i, 'rain on a roof'], ['needles', /\brain on (the )?(pine )?needles\b/i, 'rain on pine needles']];
const from = (t) => (/^\s*([a-z]+)\s*:/i.exec(String(t || '')) || [])[1]?.toLowerCase().replace('wikipedia', '') || ''; // the same words asked of somewhere else are another question
export const askedBefore = (m, topic, now) => { const n = norm(topic); return n ? (m.browsed || []).filter((b) => now - b.at < 12 * H && b.title !== null && norm(b.topic) === n && from(b.topic) === from(topic)).length : 0; };
// asking the cafe a third time in half a day, or for a sound he has already heard with his own ears
export function whyNotAsk(m, topic, now) {
  if (/^\s*library\s*:/i.test(topic) && Object.values(m.reading || {}).some((b) => b && b.title && norm(topic).startsWith(norm(b.title)))) return null; // a book goes on
  const own = KNOWN.find(([id, re]) => (m.heardHere || {})[id] && re.test(topic)); if (own) return `you have heard ${own[2]} yourself, out on the island, so there was nothing left to ask`;
  if (/^\s*(wikipedia\s*:\s*)?(read|go|carry) on\b/i.test(topic) || Object.entries(m.pages || {}).some(([t, p]) => p.next > 0 && norm(t) === norm(topic))) return null; // there is more of that page to read
  const n = askedBefore(m, topic, now); return n >= 2 ? `you have asked for that ${n} times today and the answer was the same each time` : null;
}
const COMMON = new Set('about after again also away back been before belly being came cafe chill cold come comfort could does done down drizzle eased fine first from full going good have hear here into just keep know last left like little long look made make many more most much need nothing once only over puddle radio rather really rest right same shall should some still such take than that them then there these they thing things think this those time today tonight until used very wait want well were what when where which while will with without work workshop would yesterday your'.split(' '));
// His last thoughts, given back to him. Whatever he said again in a newer one is left out of the older, and he is told how often he has said it: read out three times over, a sentence only got itself written a fourth time
const sentences = (t) => String(t || '').match(/[^.!?]+(?:[.!?]+["']?|$)/g) || [], gist = (s) => new Set(norm(s).split(' ').filter((w) => w.length > 3 && !COMMON.has(w)));
const alike = (a, b) => { const n = Math.min(a.size, b.size); return n >= 3 && [...a].filter((w) => b.has(w)).length / n >= 0.6; };
export function lastThoughts(m, now, show = 3, back = 8) {
  const T = (m.thoughts || []).slice(-back).map((t) => ({ t, parts: sentences(t.text).map((s) => ({ s: s.trim(), g: gist(s) })).filter((p) => p.s) })), own = [...keenWords(m, now)].filter((k) => k.length > 2), out = [], said = [];
  for (const x of T.slice(-show).reverse()) {
    const keep = x.parts.filter((p) => !said.some((q) => alike(p.g, q.g)) && !notOnHim(m, p.s).length && !staleBow(m, p.s) && !oldWeather(p.s, m.weather) && !oldHand(p.s, m) && !oldFire(p.s, m)); said.push(...keep);
    const text = keep.map((p) => { const n = own.some((k) => [...p.g].some((w) => w.startsWith(k))) ? 0 : T.filter((y) => y.parts.some((q) => alike(p.g, q.g))).length; return n >= 4 ? `${p.s} (You have said much the same in ${n} of your last ${T.length} thoughts.)` : p.s; }).join(' ');
    out.unshift({ t: x.t, text });
  }
  return out;
}
export function settledLines(sim, m, now) {
  const out = [], T = (m.thoughts || []).slice(-5), said = T.map((t) => t.text || '');
  for (const [id, re, name] of KNOWN) { const at = (m.heardHere || {})[id]; if (at && now - at < 30 * H && said.some((t) => re.test(t))) out.push(`You HAVE heard ${name}. Not a recording of it: the real thing, with your own ears, ${now - at < H ? 'a little while ago' : 'earlier'}. That question is answered.`); }
  const own = [...keenWords(m, now)].filter((k) => k.length > 2), words = {}; for (const t of said) for (const w of new Set(norm(t).split(' ').filter((x) => x.length > 3 && !COMMON.has(x)))) words[w] = (words[w] || 0) + 1; const round = Object.entries(words).filter(([w, n]) => n >= 4 && !own.some((k) => w.startsWith(k)) && !(calm(m.weather) && /^(?:wind|storm|snow|drop|ease|driv)/.test(w))).map(([w]) => w).slice(0, 5);
  if (T.length === 5 && round.length) out.push(`The same things have been in nearly every thought you have had lately: ${round.join(', ')}. You have been over them, and nothing about them has changed since. There is no need to say them again.`);
  return out;
}
// once: he wrote "(none)" to look up, and the cafe opened a page called None. What he "took" from it is not something he learned
const notRead = (l) => l.by === 'page' && /^None: Nothing new from the cafe\b/.test(l.text || '');
export const letGoNone = (m) => ((m.lessons || []).some(notRead) ? { ...m, lessons: m.lessons.filter((l) => !notRead(l)) } : m);
// once: a page's "I have not heard it" is let go when he has
export function letGo(sim, m) {
  const h = m.heardHere || {}; if (!h.leaves) return m; const stale = (l) => /\brain on leaves\b/i.test(l.text || '') && /\b(until i have|not heard|only read|do not know what)\b/i.test(l.text || ''), old = (l) => /^Rain on leaves is a sound he has heard/.test(l.text || ''), P = m.pendingLookup && KNOWN.some(([id, re]) => h[id] && re.test(m.pendingLookup.topic || ''));
  if (!(m.lessons || []).some((l) => stale(l) || old(l)) && !P) return m; return { ...m, ...(P ? { pendingLookup: null } : {}), lessons: (m.lessons || []).filter((l) => !stale(l)).map((l) => (old(l) ? { ...l, text: 'I have heard rain on leaves for myself, standing by the trees: a fine whisper from every side' } : l)) };
}
