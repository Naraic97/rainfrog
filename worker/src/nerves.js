// What weighs on him. Things that really happen on the island get to him, and wear off again, faster when he is safe, warm, asleep or in company. It is never set by a clock
// or handed out for its own sake: thunder, an owl over the path, work that will not come right, something he cared for that died, a cold wet night with an empty belly.
// Now and then, when it is dark and quiet and nothing is wrong at all, it is a large question instead. What he makes of any of it is his.
// He is never told a number. He is told what a body feels, and what it is about. It wears him down a little and never past what a rest will mend.
import { K } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
import { deed } from './deed.js';
import { owlAt } from '../../docs/owl.js';
import { alight } from './fire.js';
import { isSick } from './fungi.js';
import { badly, load } from './injuries.js';
import { frightOf } from './heron.js';
import { pressOf } from './toadskin.js';
const H = 3600_000, clamp = (v) => Math.max(0, Math.min(100, v)), r2 = (v) => Math.round(v * 100) / 100, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), KEEP = 400;
export const fresh = (now) => ({ v: 8, at: now, jolts: [], known: {}, seen: null, bigAt: now });
// how long each kind of thing takes to lose half its hold on him, in hours of real time (a day on the island is six)
const HALF = { fright: 0.55, cross: 1.1, loss: 3.2, big: 1.8, own: 2.6 };
const FAILED = /\b(nothing (?:came|happened|held|caught|took|would|worked|stuck|moved)|would not|wouldn'?t|did not (?:hold|work|take|catch|stay)|slipped|snapped|came apart|fell (?:apart|over|to)|broke|crumbled|cracked|gave (?:out|up|way)|no good|went out|tore|too (?:wet|hard|stiff|soft))\b/i;
// putting a thing down to dry or to see what comes of it has not gone wrong because it is still the same a few minutes on
const WAITS = /\b(?:to|and) (?:see|watch|find out|wait|dry|set(?! (?:the|a|an|my|his|some|two|one|it|them|up|down|fire|out)\b)|harden|soak)\b|\b(?:leave|let) (?:it|them)\b/i, WENT = /\b(slipped|snapped|came apart|fell (?:apart|over|to)|broke|crumbled|cracked|tore)\b/i;
// what he was at, in whole words
export const trying = (t) => { let x = deed(String(t || '').trim().replace(/^to /, '')).replace(/[.\s]+$/, ''); if (!x) return 'what you were trying'; if (x.length > 90) { const cut = x.slice(0, 91), c = Math.max(cut.lastIndexOf(', '), cut.search(/ (?:to see|so that|because|and then) [^]*$/)); x = c > 25 ? cut.slice(0, c) : cut.slice(0, cut.lastIndexOf(' ')); } x = x.replace(/[,;: ]+$/, ''); return /^(?!bring|string|swing|sing|ring|fling|cling|sling)\w{2,}ing\b/i.test(x) ? x : `trying ${/^(?:the|a|an|my|some|two)\b/i.test(x) ? '' : 'to '}${x}`; };
const stem = (s) => new Set(String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !/^(with|from|that|into|over|them|until|some|together|little|piece)$/.test(w)).map((w) => w.slice(0, 5)));
// A thing that is used wears: charcoal that is drawn with crumbles at its edge, and that is not a thing coming to pieces in his hands
const worn = (what) => String(what || '').replace(/\b(?:(?:more|a little|slightly|a bit|further) )?crumbled(?: (?:a little|a bit|slightly|further))? (?:at|along|on|away at) (?:its|the|one) (?:\w+ )?(?:edges?|ends?|tip|corners?)\b/gi, 'worn');
const alike = (a, b) => { const A = stem(a), B = stem(b); if (!A.size || !B.size) return false; let n = 0; for (const w of A) if (B.has(w)) n++; return n >= 2 && n / Math.min(A.size, B.size) >= 0.5; };
const dead = (m) => (m.creations || []).filter((c) => c.kind === 'plant' && c.cond === 'dead'), sunk = (m) => (m.creations || []).filter((c) => c.clay && (c.clay.slump || 0) >= 1.6);
const called = (x) => { const n = String((x && x.name) || 'one of his things'); return /^(a|an|the|some|his|my)\b/i.test(n) ? n : `the ${n}`; };
// large true things about being him, for a quiet night. Only facts he could have noticed for himself, each with a test for whether it is so
const BIG = [
  ['first', (s, m, now) => { const d = Math.floor((now - (m.started || now)) / life.DAY * 4); return m.started && d >= 6 ? 'you cannot remember anything from before the first morning here, and you do not know if there was anything' : null; }],
  ['only', (s, m) => (!(m.far || {}).met ? ((m.far || {}).heard ? 'something out past the sea calls the way you call, and you have never seen what it is' : 'you have never met another one like you') : null)],
  ['other', (s, m) => ((m.far || {}).met && !life.ashore(s.pos) ? 'there is one made as you are on the other side of the water, and it is doing something at this moment, and you cannot see what' : null)],
  ['giver', (s, m) => ((m.events || []).some((e) => /^someone left /.test(e.label || '')) ? 'things are left for you at the shrine, and you have never once seen who leaves them, or been told why' : null)],
  ['gone', (s, m) => { const c = dead(m)[0]; return c ? `${called(c)} was alive and now it is not, and you do not know where that goes` : null; }],
  ['water', (s) => ((s.found || []).length >= 3 ? 'every way you have ever walked, it ends in water' : null)],
  ['quill', (s, m) => (m.quill && (m.quill.talks || []).length >= 3 ? 'Quill goes off into the dark and comes back, and nothing says he has to' : null)],
  ['dream', (s, m) => ((m.dreams || []).length >= 3 ? 'you go somewhere when you sleep, and most of it is gone when you wake, and you do not know which of the two is the real one' : null)],
  ['made', (s, m) => ((m.creations || []).length >= 6 ? 'the things you have made will still be standing there when you are not looking at them, and perhaps when you are not here at all' : null)],
];
// the same words said about him instead of to him
const VERB = { have: 'has', are: 'is', do: 'does', go: 'goes', wake: 'wakes', sleep: 'sleeps' };
const ofHim = (t) => String(t || '').replace(/\b(for|at|to|with|by|of|troubling|like) you\b/g, '$1 him').replace(/\byou (have|are|do|go|wake|sleep)\b/g, (_, v) => `he ${VERB[v]}`).replace(/\band you\b/g, 'and he').replace(/\byourself\b/g, 'himself').replace(/\byour\b/g, 'his').replace(/\byou\b/g, 'he');
const feltAs = (v) => (v >= 72 ? 'frightened' : v >= 50 ? 'badly on edge' : v >= 30 ? 'uneasy' : v >= 14 ? 'a little bothered' : 'calm');
export function nervesStep(sim, m, now, rnd = Math.random) {
  const N0 = m.nerves && Number.isFinite(m.nerves.v) ? m.nerves : fresh(now), dt = Math.max(0, Math.min(1, (now - (N0.at || now)) / H)), p = life.pose(sim, now), n = sim.needs || {}, w = sim.weather || {};
  const home = life.inHome(p), under = home || life.inCafe(p, 0) || life.inShed(p), dark = life.daylight(now) < 0.3, q = m.quill ? life.quillAt(now, sim.seed || 1337, sim.qctx || {}) : null, withQ = !!q && !q.asleep && near(q, p) < 4.5 || !!(sim.stray && sim.stray.isle && now < sim.stray.end && near(sim.stray, p) < 4.5), fire = (m.fires || []).some((f) => alight(f) && near(f, p) < 4);
  let jolts = (N0.jolts || []).filter((j) => !(j.kind === 'cross' && WAITS.test(j.what || ''))), known = { ...(N0.known || {}) }, events = m.events || [], sim2 = sim; const say = (label, text = null) => { events = [...events, { t: now, kind: 'feeling', label, text }].slice(-KEEP); };
  // what he has got used to shakes him less, and he forgets that he was used to it
  const used = (id) => { const k = known[id]; return k ? Math.max(0, k.n - (now - k.at) / (14 * H)) : 0; }, add = (id, kind, amount, what) => { const u = used(id); known[id] = { n: u + 1, at: now }; const x = amount * 0.62 ** Math.min(4, u); jolts = [...jolts.filter((j) => j.id !== id || j.what !== what), { id, kind, w: r2(x), at: now, what }].slice(-10); return x; };
  const since = N0.at || now, first = !N0.seen;
  // ---- frights ----
  if (m.thunder && m.thunder.at > since && !p.sleeping) add('thunder', 'fright', (9 + 20 * (m.thunder.loud || 0.4)) * (under ? 0.5 : 1), 'the thunder');
  const owl = dark ? owlAt(now, sim.seed || 1337, m.trees || {}) : null; let owlId = N0.owl || null;
  if (owl && owl.perched && !p.sleeping && !under && near(owl, p) < 11 && owlId !== owl.id) { owlId = owl.id; const x = add('owl', 'fright', near(owl, p) < 6 ? 38 : 26, 'something big with round eyes, sitting up in a tree and not moving');
    if (x > 20 && !life.ashore(p) && !(sim.queue || []).some((k) => k.a === 'go' && k.place === 'burrow')) { say('saw something in a tree looking at him, and went home low and quickly', 'It did not make a sound. That was the worst of it.'); sim2 = { ...sim2, queue: [{ a: 'go', place: 'burrow' }, { a: 'wait', minutes: 3 }, ...(sim.queue || [])].slice(0, 6), ...(sim.act && sim.act.segs && sim.act.segs.every((g) => !['greet', 'sleep'].includes(g.use)) ? { act: null, pos: { x: p.x, z: p.z } } : {}) }; } }
  // and once it has gone: from indoors he cannot know, but as soon as he is out under the trees he can see that the branch is empty
  if (owlId && (!owl || owl.id !== owlId) && jolts.some((j) => j.id === 'owl' && /not moving$/.test(j.what || ''))) { const shut = p.sleeping || under; if (!shut) say('looked up, and there was nothing in the tree any more'); jolts = jolts.map((j) => (j.id !== 'owl' || !/not moving$|last you saw$/.test(j.what || '') ? j : shut ? j : { ...j, w: r2(j.w * 0.4), what: 'something big with round eyes that was up in a tree. It has gone now, and you did not see it go' })); }
  // the heron: once when he sees it, and again when it comes for him. A frog that has come through worse is shaken less
  const bird = frightOf(sim, m, now), tough = (m.body && m.body.tough) || 0; let birdSeen = N0.bird || null; if (bird) { const id = `${bird.id}${bird.stalking ? 's' : ''}`; if (birdSeen !== id && !(birdSeen === `${bird.id}s`)) { birdSeen = id; add(bird.stalking ? 'heron-near' : 'heron', 'fright', bird.w * (1 - 0.4 * tough), bird.what); } }
  // ---- things that will not come right ----
  let lastTry = N0.lastTry || 0; const T = (m.tries || []).filter((t) => t && t.t > lastTry).map((t) => ({ ...t, what: worn(t.what) }));
  for (const t of T) { lastTry = Math.max(lastTry, t.t); if (first) continue; if ((t.made || []).length) { jolts = jolts.map((j) => (j.kind === 'cross' ? { ...j, w: j.w * (alike(j.what, t.intent) ? 0.15 : 0.6) } : j)); continue; } if (!FAILED.test(t.what || '') || (WAITS.test(t.intent || '') && !WENT.test(t.what || ''))) continue;
    const before = (m.tries || []).filter((x) => x && x.t < t.t && t.t - x.t < 20 * H && !(x.made || []).length && alike(x.intent, t.intent)).length; add(`try:${[...stem(t.intent)].slice(0, 2).join('')}`, 'cross', [4, 11, 17, 21][Math.min(3, before)] / 0.62 ** Math.min(4, used(`try:${[...stem(t.intent)].slice(0, 2).join('')}`)), trying(t.intent)); }
  // ---- losing something ----
  const seen = { dead: dead(m).map((c) => c.id), sunk: sunk(m).map((c) => c.id) };
  if (!first) { for (const c of dead(m)) if (!N0.seen.dead.includes(c.id)) add('died', 'loss', 24, `${called(c)}, which has died`); for (const c of sunk(m)) if (!N0.seen.sunk.includes(c.id)) add('sank', 'loss', 13, `${called(c)}, which the wet has pulled down`); }
  // ---- what he says himself is troubling him ----
  if (m.troubled && m.troubled.at > since) { if (m.troubled.over) jolts = jolts.map((j) => ({ ...j, w: j.w * (j.kind === 'own' || j.kind === 'big' ? 0.2 : 0.6) })); else add('own', 'own', 15 / 0.62 ** Math.min(4, used('own')) * 0.8 ** Math.min(3, used('own')), m.troubled.text); }
  // ---- and on a quiet night, with nothing wrong at all, something large ----
  let bigAt = N0.bigAt || now, bigs = N0.bigs || []; const body = Math.min(...['belly', 'rest', 'comfort'].map((k) => (Number.isFinite(n[k]) ? n[k] : 60)));
  if (life.daylight(now) < 0.45 && !p.sleeping && !withQ && body > 42 && !['walk', 'type', 'readbook'].includes(p.mode) && now - bigAt > 11 * H && jolts.every((j) => j.w < 8) && rnd() < dt * 1.1) {
    const can = BIG.map(([id, f]) => [id, f(sim, m, now)]).filter(([, t]) => t), left = can.filter(([id]) => !bigs.includes(id)), from = left.length ? left : can, pick = from[Math.floor(rnd() * from.length)]; if (pick) { bigAt = now; bigs = [...bigs, pick[0]].slice(-(BIG.length - 2)); add(`big:${pick[0]}`, 'big', 27, pick[1]); say('went very still for a while, and looked at nothing', null); }
  }
  // ---- wearing off: faster asleep, soaking, in company, by a fire, at home or listening to something, and slower out alone in the dark ----
  const ease = (p.sleeping ? 2.1 : 1) * (['soak', 'swim'].includes(p.mode) ? 2.2 : 1) * (withQ ? 1.8 : 1) * (fire ? 1.5 : 1) * (home ? 1.35 : 1) * (p.use === 'listen' ? 1.35 : 1) * (dark && !under && !withQ && !fire ? 0.7 : 1) * (m.calm && now < m.calm.until ? 1.6 : 1);
  jolts = jolts.map((j) => ({ ...j, w: r2(j.w * 0.5 ** ((dt / (HALF[j.kind] || 1)) * ease)) })).filter((j) => j.w > 1);
  // ---- what goes on pressing for as long as it is so ----
  const lack = (v, k, from = 40) => (Number.isFinite(v) ? Math.max(0, (from - v) / from) * k : 0), press = [];
  const put = (x, what) => { if (x > 1.5) press.push({ w: r2(x), what }); };
  put(lack(n.belly, 30), 'your empty belly'); put(lack(n.rest, 22), 'how tired you are'); put(lack(n.social, 26), 'how long it is since there was anybody'); put(lack(n.comfort, 20), 'your sore tight skin'); put(lack(m.water, 34), 'how dry you are'); put(lack(m.warm, 34, 44), 'the cold');
  { const t = pressOf(m, now); if (t) put(t.w, t.what); }
  if (isSick(m, now)) put(16, 'feeling ill'); if (badly(m)) put(16, 'how much it hurts'); else if (load(m) > 0.3) put(7, 'being sore'); if (m.trip && !m.trip.over && !m.trip.good && now - m.trip.at > 40 * 60_000) put(48, 'nothing being the shape it should be');
  if (!under && !p.sleeping) { if (w.kind === 'storm') put(15, 'being out in the storm'); else if ((Number(w.windKmh) || 0) > 45) put(8, 'the wind, which hides every other sound'); if (dark && !withQ && !fire && (life.ashore(p) ? Math.hypot(p.x - life.ISLE.x, p.z - life.ISLE.z) : Math.hypot(p.x, p.z)) > 13 * K && !life.underRoof(p)) put(10, 'being so far out in the dark'); if (owl && owl.perched && near(owl, p) < 11) put(9, 'the thing in the tree'); }
  // several small things together are more than each of them
  const all = [...jolts, ...press].sort((a, b) => b.w - a.w), sum = all.reduce((a, j, i) => a + j.w * (i < 3 ? 1 : 0.6), 0), aim = clamp(100 * (1 - Math.exp(-sum / 62)) + 5), was = N0.v, v = r2(clamp(was + (aim - was) * (1 - Math.exp(-dt * (aim > was ? 26 : 5)))));
  const why = all.slice(0, 3).filter((j) => j.w > 3).map((j) => j.what);
  // ---- what it does to him: it frets at him a little, and a bad night is a bad night ----
  let needs = sim2.needs; if (v > 45 && needs) { const bite = (v - 45) / 55, d = (k, rate) => (needs[k] > 26 ? Math.max(26, needs[k] - rate * dt * bite) : needs[k]); needs = { ...needs, comfort: d('comfort', 14), rest: d('rest', p.sleeping ? 12 : 6) }; }
  let bad = N0.bad || 0; if (!bad && v >= 50) { bad = now; if (!p.sleeping) say(v >= 72 ? 'was frightened' : 'got badly on edge', why[0] ? /^(you|things|every|Quill)\b/.test(why[0]) ? `${ofHim(why[0])[0].toUpperCase()}${ofHim(why[0]).slice(1)}.` : `It was ${ofHim(why[0])}.` : null); } else if (bad && v < 24) { if (now - bad > 15 * 60_000) say('came down from it, and breathed out', withQ ? 'It is easier with somebody there.' : home ? 'His own walls helped.' : null); bad = 0; }
  const top = jolts.slice().sort((a, b) => b.w - a.w)[0] || null;
  return { sim: { ...sim2, ...(needs !== sim2.needs ? { needs } : {}), strain: Math.round(v) }, m: { ...m, events, nerves: { v, at: now, jolts, known, seen, bigAt, bigs, lastTry, owl: owlId, bird: birdSeen, why, bad, kind: top && top.w > 5 ? top.kind : press[0] ? 'press' : null } } };
}
// what he is told of it: what his body is doing and what it is about, and never how much
export function nerveLines(m, now) {
  const N = m.nerves; if (!N || !(N.v >= 14)) return []; const about = N.why && N.why.length ? N.why : [], one = about[0], big = (N.jolts || []).find((j) => j.kind === 'big' && j.w > 5), out = [];
  if (N.v >= 72) out.push('You are frightened. Your heart is going so hard that it shakes you, and all your body wants is somewhere small and dark with its back to a wall.'); else if (N.v >= 50) out.push('You are badly on edge. You cannot settle to anything, your hands are not steady, and every small noise makes you start.'); else if (N.v >= 30) out.push('You are uneasy. Your throat is going fast and you keep looking round.'); else out.push('Something is bothering you a little.');
  const rest = about.filter((x) => !big || x !== big.what); if (rest.length) out.push(`It is ${rest.slice(0, 2).join(', and ')}.`);
  if (big) out.push(`Something has been at the edge of your mind since it got quiet: ${big.what}. There is nobody to ask.`);
  else if (!one) out.push('You could not say what it is.');
  return [out.join(' ')];
}
export const handsShake = (m) => (m.nerves && m.nerves.v >= 50 ? 'His hands are shaking a little, so anything fine or careful is likely to slip.' : null);
export const nervesPublic = (m) => { const N = m.nerves; return N ? { v: Math.round(N.v), word: feltAs(N.v), kind: N.kind || null, why: (N.why || []).map(ofHim) } : null; };
