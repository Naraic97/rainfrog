import * as life from '../../docs/life.js';
import { upNow } from './notice.js';
import { earful } from './earful.js';
// When he says that he will read about a thing, he goes and reads about it. What about is in his own words, and nothing is added to them but what he was talking of.
const WILL = /\b(?:i will|i'll|i shall|i am going to|i'm going to|let me|i want to|i mean to|i need to)\b[^.!?]*?\b(look (?:it|this|that|them) up|look up|read (?:more |up )?about|read up on|learn (?:more )?about|learn how|study)\b([^.!?]*)/i;
const SMALL = new Set("a an the it is are was were be been am to of on in at for from with by and or but so if then than that this these those there here now first before after again also just only not no nor never yet still my me i you he his him they them their we our your what how why when where which who whether does do did has have had can could will would should might may must more most much many some any every all both each other either neither alone enough really right wrong true work works working worked happen happens make makes made making get gets got go goes going take takes keep keeps know learn find guess trust idea ideas note notes say says said think thought want need needs about up out into over under one two thing things way ways something anything cafe nook screen page pages book books read reading look looking today tomorrow soon next while because decide decides rework try tries trying more bit little mean means kind kinds sort sorts is".split(/\s+/));
const STUFF = ['clay', 'leather', 'hide', 'rawhide', 'flint', 'stone', 'wood', 'cord', 'reed', 'drum', 'fire', 'bark', 'bone', 'wool', 'willow', 'shell'];
const words = (s) => [...new Set(String(s || '').toLowerCase().replace(/[^a-z' -]/g, ' ').split(/\s+/).map((w) => w.replace(/^[-']+|[-']+$/g, '')).filter((w) => w.length > 2 && !SMALL.has(w)))];
// the thing itself, as far as he names it, and not whatever else he goes on to say
const upTo = (s) => String(s || '').split(/,|;|\b(?:and|then|before|after|so that|so i|while|because|until|at the|in the|to see|instead|first|now)\b/i)[0];
export function toRead(text) {
  const all = String(text || ''), hit = WILL.exec(all); if (!hit) return null;
  const named = words(upTo(hit[2])); let w = named;
  if (!w.length && /it|this|that|them/i.test(hit[1].slice(5, 9))) { // "I will look it up": what he was asking just before
    const asked = all.slice(0, hit.index).split(/(?<=[.!?])\s+/).filter((s) => /\b(?:how|whether|why|what)\b/i.test(s)).at(-1) || ''; w = words(upTo((asked.match(/\b(?:how|whether|why|what)\b(?!.*\b(?:how|why)\b).*$/i) || [''])[0]).split(/\b(?:when|if)\b/i)[0]);
  }
  if (!w.length || w.length > 3) return null; // nothing plain enough to put to the screen: it is left to him
  const about = STUFF.map((k) => [k, (all.toLowerCase().match(new RegExp(`\\b${k}s?\\b`, 'g')) || []).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1])[0];
  if (w.length === 1 && about && w[0].replace(/s$/, '') !== about[0]) w = [...w, about[0]];
  return { topic: w.join(' ').slice(0, 70), now: /\b(now|first|before i|right away|at once)\b/i.test(hit[0]) || /\bnow\b/i.test(all.slice(hit.index, hit.index + hit[0].length + 20)) };
}
// only the cafe has anything to read: said from anywhere else, reading it "while I sit here" is for when he gets there
const HERE = /\b(look (?:it|this|that|them) up|(?:look up|read (?:up )?(?:on|about))\b[^.!?,;]*?)\s+(?:while|as) i(?: am|'m)? (?:sit|wait|rest|stay|warm|dry|sitting|waiting|resting)\b[^.!?,;]*/gi;
export const readLater = (text) => String(text || '').replace(HERE, '$1 when I am next at the cafe');
// a page that has nothing to do with what was asked is no answer
export function answers(topic, page) {
  const q = words(String(topic || '').replace(/^\s*[a-z]+\s*:/i, '')); if (q.length < 2 || !page || !page.title || (page.source && page.source !== 'wikipedia')) return true; // one plain word is what it is, and the other shelves only hold what they hold
  const st = (x) => { const y = x.replace(/(?:ing|ed|es|s)$/, ''); return y.length > 2 ? y : x; }, body = `${page.title} ${String(page.extract || '').slice(0, 2500)}`; return q.some((x) => new RegExp(`\\b${st(x)}`, 'i').test(body));
}
// one time: a page that came up only because the wrong words were typed for him
export function unread(m) {
  if (m.unread1) return m; const bad = (x) => /silicon valley/i.test(`${(x && (x.title || x.text || x.label)) || x || ''}`), f = (l) => (Array.isArray(l) ? l.filter((x) => !bad(x)) : l);
  return { ...m, unread1: 1, browsed: f(m.browsed), read: f(m.read), lessons: f(m.lessons), learned: f(m.learned), events: f(m.events), ...(m.browsing && bad(m.browsing) ? { browsing: null } : {}), ...(m.pages ? { pages: Object.fromEntries(Object.entries(m.pages).filter(([k]) => !bad(k))) } : {}) };
}
// one time: seven tests of wetting clay and hide were run where there was no water, and told him things that are not so. The one in the puddle was real, and stays
export function dryTests(m) {
  if (m.dryTests1) return m; const from = 1798080300000, to = 1798088400000, bad = (x, at) => at >= from && at <= to && /\b(clay|rawhide|hide)\b/i.test(x) && /\b(soak\w*|wet\w*|water|puddle|drizzle)\b/i.test(x) && !/\bslick\b/i.test(x), f = (l, k, say) => (Array.isArray(l) ? l.filter((x) => !bad(say(x), x[k] || 0)) : l);
  // and the lump that he did push under the puddle never took up any of the water. It has it now, and he will feel that it has gone soft
  const owed = (i) => { if (!/\bclay\b/i.test(i.name || '') || /\b(cup|bowl|drum|face|fired|baked)\b/i.test(i.name) || !(i.wet < 45)) return i; const done = (i.done || []).filter((d) => !/\b(firm|does not bend|stiff|hard)\b/i.test(d.now)), base = i.base !== undefined ? i.base : i.note || ''; return { ...i, wet: Math.max(54, i.wet + 14), ...(i.done ? { done, base, note: `${done.map((d) => `${d.now}.`).join(' ')} ${base}`.trim() } : {}) }; };
  return { ...m, dryTests1: 1, pack: (m.pack || []).map(owed), lessons: f(m.lessons, 'at', (x) => x.text || ''), tries: f(m.tries, 't', (x) => `${x.intent || ''} ${x.what || ''}`) };
}
// the walk to the cafe goes into his plan, if it is not in it already
export function goAndRead(queue, soon, max) {
  const q = queue || []; if (q.some((s) => ['use', 'go'].includes(s.a) && ['cafe', 'nook'].includes(s.place))) return q; const step = { a: 'use', place: 'cafe' }, talk = q.findIndex((s) => s.a !== 'say'), at = soon ? (talk < 0 ? q.length : talk) : Math.min(q.length, max - 1); return [...q.slice(0, at), step, ...q.slice(at)].slice(0, max);
}

// with something to look up, going to the cafe is going there to read it: he does not look round the door and leave again
// he was once told that a thing could not stand by the workshop. It can, on the grass beside it, so he is let go back to it
const NOROOM = /workshop is only for things that do a job/;
export function meantStep(sim, m, now) {
  if ((m.lastProblems || []).some((x) => NOROOM.test(x))) return { sim: upNow(sim, now), m: { ...m, lastProblems: m.lastProblems.map((x) => (NOROOM.test(x) ? 'You never got round to what you were going to make by the workshop. There is room for it on the grass beside it, and nothing in the way.' : x)), nextThinkAt: Math.min(m.nextThinkAt || now, now) } };
  if (m.leaveRadio) { const m2 = { ...m, leaveRadio: null }, on = ((sim.act || {}).segs || []).some((g) => g.use === 'listen' && now < g.end); return { sim: on ? upNow({ ...sim, queue: (sim.queue || []).filter((s) => !(s.a === 'use' && s.place === 'radio')) }, now) : sim, m: m2 }; }
  if (!m.dial && earful(m, now) && (sim.queue || []).some((s) => s.a === 'use' && s.place === 'radio')) sim = { ...sim, queue: sim.queue.filter((s) => !(s.a === 'use' && s.place === 'radio')) }; // he had it in mind before he had had enough of it
  const L = m.pendingLookup, q = sim.queue || [], reads = (s) => s.a === 'use' && s.place === 'cafe'; if (!L || now - L.at > 3 * 3600_000 || !(sim.abilities || []).includes('cafe') || q.some(reads)) return { sim, m };
  const i = q.findIndex((s) => s.a === 'go' && s.place === 'cafe'); if (i >= 0) return { sim: { ...sim, queue: q.map((s, k) => (k === i ? { a: 'use', place: 'cafe' } : s)) }, m };
  const there = ((sim.act || {}).segs || []).some((g) => g.k === 'do' && g.use === 'look' && g.place === 'cafe'); return there ? { sim: { ...sim, queue: [{ a: 'use', place: 'cafe' }, ...q] }, m } : { sim, m };
}

// sitting about is not a thing to plan. A wait stays in only when he has said that there is something to wait for, and never out in the cold or the dark
const FOR = /\b(wait(?:ing)? (?:for|until|till|and see|to see)|watch(?:ing)? (?:it|them|the|for|how|what)|listen(?:ing)? (?:for|to)|sit still|rest a while|keep still|let it (?:dry|soak|settle|cool))\b/i;
export function noIdle(steps, thought, sim, m, now) {
  const p = life.pose(sim, now), hard = (m.warm ?? 60) < 50 || (life.daylight(now) < 0.25 && !life.inHome(p) && !life.inCafe(p) && !life.inShed(p)), ok = FOR.test(thought || '') && !hard, out = []; let waits = 0;
  (steps || []).forEach((s, i, l) => {
    if (s.a === 'wait') { if (!ok || waits) return; waits += 1; out.push({ ...s, minutes: Math.min(2, s.minutes || 1) }); return; }
    if (s.a === 'think' && ((sim.cooldowns || {}).think || 0) > now) return; // he has only just sat and thought
    if (s.a === 'go' && l[i + 1] && l[i + 1].a === 'use' && l[i + 1].place === s.place) return; // he is on his way there anyway
    out.push(s);
  });
  return out;
}
