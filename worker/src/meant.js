import * as life from '../../docs/life.js';
import { upNow } from './notice.js';
// When he says that he will read about a thing, he goes and reads about it. What about is in his own words, and nothing is added to them but what he was talking of.
const WILL = /\b(?:i will|i'll|i shall|i am going to|i'm going to|let me|i want to|i mean to|i need to)\b[^.!?]*?\b(look (?:it|this|that|them) up|look up|read (?:more |up )?(?:about|on)|learn (?:more )?about|study)\b([^.!?]*)/i;
const SMALL = new Set('a an the it is are was were be been am to of on in at for from with by and or but so if then than that this these those there here now first before after again also just only not no nor never yet still my me i you he his him they them their we our what how why when where which who whether does do did has have had can could will would should might may must more most much many some any every all both each other either neither alone enough really right wrong true works work working worked happens happen make makes made making get gets got go goes going take takes keep keeps know learn find guess trust idea ideas note notes says said say think thought want need about up out into over under one two thing things way ways something anything it\'s cafe screen page book read reading look looking today tomorrow soon next while because decides decide rework reworked'.split(/\s+/));
const STUFF = ['clay', 'leather', 'hide', 'rawhide', 'flint', 'stone', 'wood', 'cord', 'reed', 'drum', 'fire', 'bark', 'bone', 'wool', 'willow', 'shell'], words = (s) => String(s || '').toLowerCase().replace(/[^a-z' -]/g, ' ').split(/\s+/).map((w) => w.replace(/^[-']+|[-']+$/g, '')).filter((w) => w.length > 2 && !SMALL.has(w));
export function toRead(text) {
  const all = String(text || ''), hit = WILL.exec(all); if (!hit) return null;
  let w = words(hit[2]); if (!w.length) { const said = all.slice(0, hit.index).split(/(?<=[.!?])\s+/).filter((s) => /\b(how|whether|why|what)\b/i.test(s)).at(-1) || ''; w = words((said.match(/\b(?:how|whether|why|what)\b(?!.*\b(?:how|why)\b).*$/i) || [said])[0]); }
  if (!w.length) return null; const about = STUFF.map((k) => [k, (all.toLowerCase().match(new RegExp(`\\b${k}s?\\b`, 'g')) || []).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1])[0]; w = [...new Set(w)].slice(0, 4); if (about && !w.some((x) => x.replace(/s$/, '') === about[0])) w.push(about[0]);
  return { topic: w.join(' ').slice(0, 70), now: /\b(now|first|before i|right away|at once)\b/i.test(hit[0]) || /\bnow\b/i.test(all.slice(hit.index, hit.index + hit[0].length + 20)) };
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
