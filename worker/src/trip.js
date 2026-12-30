// The blue-stained mushrooms. Eaten, nothing happens for a while, and then everything does: for most of an island day his mind joins up things
// that have nothing to do with each other. How it goes depends on how he is, where he is and who is with him. Afterwards, sober, he looks back
// and decides for himself what still makes sense, if anything. It feeds no need and lifts no bar, and again too soon it hardly works at all, so
// there is nothing in it to come to lean on. Nobody tells either of them what they are.
import { K } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
import { isMagic } from './happenings.js';
export { isMagic };
const MIN = 60_000, H = 3600_000, clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}` : t; };
export const TRIP_MS = 5 * H, FRESH_MS = 9 * 24 * H;
const EATING = /\b(eat|eats|eating|ate|taste|tasting|nibbl\w*|chew\w*|swallow\w*|bite|biting|lick\w*|mouth|belly|food|snack)\b/i;
// "look at it and not taste it" is not eating it. What he says he will leave alone is taken out before anything is read as a meal
const NOT_EATEN = /\b(?:not|never|without|don't|won't|rather than|instead of|nor|no)\s+(?:(?:to|going|be|even|want|ever|yet|actually|will|do|I|me)\s+){0,3}(?:eat|eating|taste|tasting|nibbl\w*|chew\w*|swallow\w*|bite|biting|lick\w*|drink\w*|sip\w*|gulp\w*)\b(?:\s+(?:or|nor|and)\s+(?:eat|eating|taste|tasting|nibbl\w*|chew\w*|swallow\w*|bite|biting|lick\w*|drink\w*|sip\w*|gulp\w*)\b)*/gi;
export const unlessNot = (t) => String(t || '').replace(NOT_EATEN, ' ');
export const EATS = { test: (t) => EATING.test(unlessNot(t)) };
export const SOWS = /\b(plant|bury|sow|grow|spread|rub|press|push|tuck|crumbl\w*|scatter)\b/i;
const PHASES = [
  { from: 0, id: 'before', slow: 1, good: ['feeling just the same as before', 'Your belly is a little uneasy. Nothing else seems any different.', ''], bad: null },
  { from: 28, id: 'rising', slow: 0.9, good: ['staring at the grass, which seems to be breathing', 'Something is beginning. Colours are too bright. The grass is moving though there is no wind, and there are patterns in things that keep their shape when you shut your eyes. You keep yawning and you want to laugh.', 'Your thoughts start plainly and then slide sideways into something else. You notice tiny things and cannot get over them.'], bad: ['staring at the grass, which will not keep still', 'Something is wrong with everything. Colours are too bright, the ground will not keep still, and your heart is going fast. You do not know when it started or whether it stops.', 'Your thoughts come too fast and turn round on themselves. You keep checking whether you are all right.'] },
  { from: 75, id: 'peak', slow: 0.6, good: ['quite still, with enormous eyes', 'It is all one thing. Sounds have shapes and colours. A minute goes on for ever and then an hour is gone. The edges of you are not where they were. Everything is alive and seems to be about to tell you something.', 'You are not sensible now. One thing IS another thing, not like it. Leap between things that have nothing to do with each other and find it perfectly obvious that they belong together. Break off. Repeat a word because it has gone strange. Say something enormous very simply. You feel tender toward everything.'], bad: ['pressed flat to the ground, with enormous eyes', 'It is too much and it will not stop. Shapes come out of the dark places. Your own hands look like somebody else\'s. You feel very small, and as if something has noticed you.', 'Short, scared, looping thoughts. The same worry comes back in different shapes. Now and then, for a moment, one thing is clear and still, and then it goes again. You want something you know: your burrow, a familiar sound, Quill.'] },
  { from: 175, id: 'softening', slow: 0.8, good: ['coming back slowly, looking at his own hands', 'It is letting go of you, gently. Things are nearly themselves again, only very clean and clear, as if it had rained on them. You are tired and calm.', 'Your thoughts are slow, warm and rather plain. You turn over what you saw and try to keep hold of it. Some of it already sounds silly.'], bad: ['coming back slowly, worn out', 'It is letting go of you. The ground is the ground again. You are shaky and very tired and so glad of ordinary things.', 'Your thoughts are slow and careful. You name ordinary things to yourself and are pleased to find each one still there.'] },
];
export const phaseOf = (t, now) => { if (!t || !t.at) return null; const min = (now - t.at) / MIN; if (min < 0 || min >= TRIP_MS / MIN) return null; let p = PHASES[0]; for (const x of PHASES) if (min >= x.from) p = x; return p; };
const said = (p, t) => (t.good || !p.bad ? p.good : p.bad);
export const slowOf = (m, now) => { const p = phaseOf(m && m.trip, now); return p ? p.slow : 1; };
export const deep = (t, now) => { const p = phaseOf(t, now); return !!p && (p.id === 'rising' || p.id === 'peak'); };

// how likely it is to turn on him: tired, hungry, cold, in the dark, away from what he knows, alone, frightened by it before
export function badOdds(sim, m, now, all) {
  const n = sim.needs || {}, p = life.pose(sim, now), q = life.quillAt(now, sim.seed || 1337, sim.qctx || {}), last = (m.trips || []).at(-1);
  let o = 0.1 + (n.rest < 40 ? 0.16 : 0) + (n.belly < 30 ? 0.1 : 0) + (n.comfort < 45 ? 0.16 : 0) + (life.daylight(now) < 0.3 ? 0.1 : 0) + (Math.hypot(p.x, p.z) > 15 * K ? 0.1 : 0) + (all ? 0.12 : 0) + (last && !last.good ? 0.08 : 0) + ((m.nerves||{}).v>=40 ? .08 : 0) + (Number.isFinite(m.water)&&m.water<30?.07:0);
  if (q && !q.asleep && Math.hypot(q.x - p.x, q.z - p.z) < 5) o -= 0.12; if (life.inHome(p)) o -= 0.06;
  return Math.max(0.04, Math.min(0.75, o));
}
// three things from his own memory that have nothing to do with each other
const words = (s) => new Set(String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !/^(that|this|with|from|have|when|what|into|they|their|there|were|very|about|would|which|whether)$/.test(w)));
export function threads(sim, m, rnd = Math.random) {
  const pools = [(m.lessons || []).filter((l) => l.by === 'hands').map((l) => l.text), (m.lessons || []).filter((l) => l.by !== 'hands').map((l) => l.text), (m.dreams || []).map((d) => d.text || d), ((m.radio && m.radio.programmes) || []).map((x) => x.mine || x.whole), (m.heard || []).map((h) => h.desc || h.what), (m.art || []).map((a) => `the picture I made: ${a.what || a.title}`), (sim.found || []).map((id) => life.PLACES[id] && life.PLACES[id].look), (m.creations || []).filter((c) => c.name).map((c) => `my ${c.name}`), ((m.quill && m.quill.talks) || []).map((t) => `talking with Quill about ${t.topic}`), Object.values(m.reading || {}).map((b) => `the book called ${b.title}`), ['the rings that rain makes', 'the dark inside the burrow', 'my own voice coming back']]
    .map((l) => l.filter(Boolean).map((x) => clip(String(x).split(/(?<=[.!?])\s/)[0], 130))).filter((l) => l.length);
  const got = []; for (const l of pools.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])) { const x = l[Math.floor(rnd() * l.length)], W = words(x); if (got.some((g) => [...words(g)].some((w) => W.has(w)))) continue; got.push(x); if (got.length === 3) break; }
  return got;
}
export function eat(sim, m, now, all = false, rnd = Math.random, keep = 400) {
  const last = (m.trips || []).at(-1), since = last ? now - last.at : Infinity;
  if (m.trip && now - m.trip.at < TRIP_MS) return { m, needs: sim.needs, faint: true };
  if (since < FRESH_MS) return { m: { ...m, events: [...m.events, { t: now + 1, kind: 'make', label: 'ate one of the blue-stained mushrooms, and this time almost nothing came of it', text: null }].slice(-keep), trips: m.trips }, needs: sim.needs, faint: true };
  const good = rnd() >= badOdds(sim, m, now, all);
  return { m: { ...m, trip: { at: now, good, phase: 'before', threads: threads(sim, m, rnd) }, trips: [...(m.trips || []), { at: now, good }].slice(-8) }, needs: sim.needs };
}
// moves him through it. Only a bad one costs him anything
export function step(needs, m, now, keep = 400) {
  const t = m.trip; if (!t || t.over) return { m, needs };
  const p = phaseOf(t, now);
  if (!p) return { m: { ...m, trip: { ...t, over: now }, events: [...m.events, { t: now, kind: 'make', label: t.good ? 'everything has gone back to being itself' : 'it is over, and everything is ordinary again', text: null }].slice(-keep), nextThinkAt: now }, needs };
  if (p.id === t.phase) return { m, needs };
  const n = { ...needs }; if (!t.good && p.id === 'peak') { n.comfort = Math.max(5, n.comfort - 25); n.rest = Math.max(5, n.rest - 12); } if(p.id==='softening'&&Number.isFinite(n.rest)) n.rest=Math.max(5,n.rest-(t.good?4:7));
  return { m: { ...m, trip: { ...t, phase: p.id }, nextThinkAt: now, events: [...m.events, { t: now, kind: 'make', label: said(p, t)[0], text: null }].slice(-keep) }, needs: n };
}
export function lines(m, now) {
  const t = m.trip, p = t && phaseOf(t, now), out = [];
  if (p && p.id !== 'before') {
    out.push(`THIS IS STRONGER THAN EVERYTHING ELSE BELOW. ${said(p, t)[1]} How your thoughts go: ${said(p, t)[2]}`);
    if (p.id === 'peak' && (t.threads || []).length > 1) out.push(`These keep coming up together in your head, and you can feel that they are the same thing: ${t.threads.map((x) => `(${x})`).join(' ')}. Follow that wherever it goes, even if it is nonsense. Do not explain it neatly.`);
  } else if (p) out.push(said(p, t)[1]);
  const k = (m.trips || []).filter((x) => x.kept || x.feel).at(-1);
  if (!p && k) out.push(`Once you ate a blue-stained mushroom and for most of a day the world came apart and went together differently. ${k.good ? 'It was mostly good.' : 'It was mostly frightening.'} ${k.feel || ''} ${k.kept ? `What you kept from it: ${k.kept}` : ''}`.trim());
  return out;
}
// a while afterwards, rested and sober, he looks back once
export function lookBackDue(sim, m, now) { const t = m.trip; return !!(t && t.over && !t.looked && now - t.over > 1.5 * H && !life.pose(sim, now).sleeping && now >= (t.tryAt || 0)); }
export async function lookBack(sim, m, now, env, ask, fetchFn = fetch, keep = 400) {
  if (!lookBackDue(sim, m, now)) return m;
  const t = m.trip, had = (m.thoughts || []).filter((x) => x.at >= t.at + 28 * MIN && x.at <= t.over).map((x) => clip(x.text, 420)).slice(-7);
  const system = ['You are a small rain frog on a small island. Some hours ago you ate a strange mushroom and your head went a long way off. Now you have slept or rested, and you are quite yourself again. You look back at what you thought while it lasted, honestly.',
    'Most of it is nonsense by daylight, and you can say so. But sometimes two things that never met before really do have something to do with each other, and that is worth keeping. Keep at most ONE thing, and only if it still makes sense to you now: a way of seeing something, or something you could really go and try with what you have. If nothing does, keep nothing. It may turn out to be wrong. You only find that out by trying.',
    t.good ? 'It was mostly a good time. You can say what was good in it, if anything was.' : 'It was mostly a frightening time. You can say so. If there was one clear moment in it, you can say that too.',
    'Plain words, first person. You do not know what the mushrooms are or what anybody else thinks of them.', 'Reply in exactly this form:', 'FEEL: <one sentence: how you feel about it now, and whether you would want it again>', 'KEEP: <one sentence, or nothing>', 'ABOUT: <two or three words for what the kept thing is about, or nothing>'].join('\n');
  const user = [`What kept coming up together: ${(t.threads || []).join(' / ')}`, had.length ? `What you thought while it lasted:\n${had.map((x) => `- ${x}`).join('\n')}` : 'You can hardly remember what you thought.', `What you have been stuck on or wondering lately: ${[...(m.fileWants || []), ...(m.fileInterests || []).slice(0, 4).map((i) => i.why)].filter(Boolean).slice(0, 5).join(' / ') || 'nothing much'}`].join('\n');
  const res = await ask(system, user, env, fetchFn, { design: true, feature: 'trip' }), txt = res && res.text;
  if (!txt) return { ...m, trip: { ...t, tryAt: now + 20 * MIN, tries: (t.tries || 0) + 1, ...((t.tries || 0) >= 4 ? { looked: now } : {}) } };
  const get = (k) => { const x = (txt.match(new RegExp(`^\\s*${k}\\s*:\\s*(.+)$`, 'im')) || [])[1] || ''; return /^(nothing|none|no|n\/a)\b[.\s]*$/i.test(x.trim()) ? '' : clip(x.replace(/[<>]/g, ''), 260); };
  const feel = get('FEEL'), kept = get('KEEP'), about = clip(get('ABOUT').replace(/[^\p{L} '\-]/gu, ''), 34);
  const trips = (m.trips || []).map((x) => (x.at === t.at ? { ...x, feel, kept } : x));
  const interests = kept && about.length > 2 && !(m.interests || []).some((i) => i.name.toLowerCase() === about.toLowerCase()) ? [...(m.interests || []), { name: about, strength: 3, why: clip(kept, 120), at: now }].slice(-12) : m.interests;
  return { ...m, trips, interests, trip: { ...t, looked: now }, events: [...m.events, { t: now, kind: 'think', label: kept ? 'thought back over it, and kept one thing' : 'thought back over it, and let it all go', text: [feel, kept].filter(Boolean).join(' ') }].slice(-keep) };
}
// ---------- growing them: slow and fussy, and only if one of them thinks of it ----------
// He has to put some of it into damp, dark, rotting ground. Weeks later, on a wet night, there may be a few there. Usually there are not.
const BEDS = { wood: 0.55, log: 0.5, marsh: 0.3 };
export function sow(sim, m, now, rnd = Math.random) { const p = life.pose(sim, now), id = Object.keys(BEDS).find((k) => Math.hypot(life.PLACES[k].x - p.x, life.PLACES[k].z - p.z) < 6); return id && !(m.beds || []).some((b) => b.place === id) ? { ...m, beds: [...(m.beds || []), { at: now, place: id, takes: rnd() < BEDS[id], ready: now + (12 + rnd() * 9) * 24 * H }].slice(-3) } : m; }
export function bedsStep(m, now, make) {
  const wet = m.hap && m.hap.wet >= 3, b = (m.beds || []).find((x) => now >= x.ready); if (!b) return m;
  if (!b.takes && now - b.ready > 2 * 24 * H) return { ...m, beds: m.beds.filter((x) => x !== b) };
  if (!b.takes || !wet || (m.lying || []).some((l) => l.magic)) return m;
  return make({ ...m, beds: m.beds.map((x) => (x === b ? { ...x, ready: now + (24 + (x.crops || 0) * 8) * 24 * H, crops: (x.crops || 0) + 1, takes: (x.crops || 0) < 2 } : x)) }, b.place);
}
// ---------- Quill, who is out at night and has a nose ----------
export function quillStep(sim, m, now, rnd = Math.random, keep = 400) {
  let q = m.quill; if (!q) return m;
  if (q.trip && !q.trip.over && now - q.trip.at >= TRIP_MS) q = { ...q, trip: { ...q.trip, over: now }, thinkTryAt: 0, lastThinkAt: 0 };
  // Mizzle comes first: Quill only finds the ones he has seen, thought of once more, and still left until their last ten hours
  const l = (m.out || []).find((x) => x.wild && x.magic && x.again && x.goneAt - now < 10 * H && !(m.cameAcross && m.cameAcross.id === x.id && !m.cameAcross.thought)), at = life.quillAt(now, sim.seed || 1337, sim.qctx || {}), fresh = !q.trip || now - q.trip.at > 21 * 24 * H;
  if (l && !at.asleep && life.daylight(now) < 0.45 && Math.floor(now / H) !== q.sniffed) {
    q = { ...q, sniffed: Math.floor(now / H) };
    if (rnd() < 0.16) { const out = m.out.filter((x) => x !== l); if (fresh && rnd() < 0.55) return { ...m, out, quill: { ...q, trip: { at: now, good: rnd() < 0.7 }, lastThinkAt: 0, thinkTryAt: now + 40 * MIN } }; return { ...m, out, quill: { ...q, finds: [...(q.finds || []), { at: now, name: l.name, note: 'They smell of wet leaves and something else. He did not like to eat them.' }].slice(-6) } }; }
  }
  return q === m.quill ? m : { ...m, quill: q };
}
export function quillLine(q, now) {
  const t = q && q.trip; if (!t) return '';
  if (now - t.at < 40 * MIN) return '';
  if (phaseOf(t, now)) return t.good ? 'You ate a blue-stained mushroom under a tree a while ago. Now every smell has a colour, the hedge is breathing, and your own feet are the funniest thing you ever saw. You are not gruff at all just now and it embarrasses you. Two things that have nothing to do with each other seem to be exactly the same thing. Your sentences come out short, wrong and enormous.' : 'You ate a blue-stained mushroom under a tree a while ago and it was a mistake. The hedge has faces, every smell is the fox, and you have rolled up and cannot tell how long ago. You are snappish and frightened and will not say so.';
  if (t.over && now - t.over < 6 * 24 * H) return `Some nights ago you ate a blue-stained mushroom and it ${t.good ? 'turned everything inside out for a while. You have not decided whether to mention it' : 'gave you the worst night you can remember. You do not trust them'}.`;
  return '';
}
