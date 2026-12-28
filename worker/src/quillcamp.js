// Quill's other place. After enough long walks he takes to one spot out there, and makes himself somewhere to lie up. He picks where; he builds it as he builds his home,
// a visit at a time; and some nights he sleeps in it. His home stays where it is and he still lives there. Nobody tells the frog: Quill may let it slip, or the frog may
// walk into it, and going out to see him there is the frog's own idea or it does not happen.
import { wide } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
import { work, STUFF, placeSaid } from './quillhome.js';
import { mayTry, knows } from './quilllearn.js';
import { spent } from './quilloldnest.js';
const H = 3600_000, MIN = 60_000, r2 = (v) => Math.round(v * 100) / 100, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const FAR_PLACES = ['shore', 'wood', 'marsh', 'ridge'];
// how he would say where it is, and what there is to build with out there
export const BY = { shore: 'above the stones by the big water', wood: 'under the big trees', marsh: 'on a dry hump in the wet ground', ridge: 'in the lee of the high rocks' };
const LOCAL = { shore: [['pale bent wood', 'sticks', 'back'], ['flat grey stones', 'stones', 'left'], ['dry weed and grass', 'reeds', 'inside'], ['pale bent wood', 'sticks', 'over']], wood: [['a rotten log', 'log', 'back'], ['slabs of bark', 'bark', 'left'], ['moss', 'moss', 'inside'], ['sticks', 'sticks', 'over']], marsh: [['long dry reeds', 'reeds', 'back'], ['sticks', 'sticks', 'back'], ['bark', 'bark', 'left'], ['reeds', 'reeds', 'inside'], ['sticks', 'sticks', 'over']], ridge: [['flat banded stones', 'stones', 'back'], ['flat banded stones', 'stones', 'left'], ['dry grass', 'reeds', 'inside'], ['wind-bent sticks', 'sticks', 'over']] };
const HINT = /\b(camps?|camping|another (?:home|nest|den|place|bed)|(?:second|other|new) (?:home|nest|den|place|bed)|(?:place|home|nest|den|bed) of (?:his|your|my) own|sleep(?:ing)? (?:out|away|somewhere else)|(?:further|farther) (?:away|out|off))\b/i, WHERE = [['shore', /\b(shore|sea|beach|stones by|big water)\b/i], ['marsh', /\b(marsh|bog|wet ground)\b/i], ['ridge', /\b(ridge|high rocks?|heights?|cliffs?)\b/i], ['wood', /\b(woods?|trees|forest)\b/i]];
const hint = (q, now) => (q.whispers || []).filter((w) => now - w.at < 48 * H && HINT.test(w.text)).at(-1) || null;
// how often he has been to each. What he remembers of his last walks counts too, from before anybody kept count
export const farOf = (q) => q.far || (q.did || []).filter((d) => d.kind === 'trip' && FAR_PLACES.includes(d.where)).reduce((a, d) => ({ ...a, [d.where]: (a[d.where] || 0) + 1 }), {});
export const wentFar = (q, where) => (FAR_PLACES.includes(where) ? { ...q, far: { ...farOf(q), [where]: (farOf(q)[where] || 0) + 1 } } : q);
const favourite = (q) => Object.entries(farOf(q)).sort((a, b) => b[1] - a[1])[0] || null;
// is it in his head at all? He has been out there often enough to have a favourite, or somebody put it there
export const minded = (q, now) => !!q.camp || !!hint(q, now) || (Object.values(farOf(q)).reduce((a, b) => a + b, 0) >= 3 && favourite(q)[1] >= 2);
export const canSleepOut = (q, now) => !!q.camp && (q.camp.built || []).length >= 2 && !q.camp.home && now - (q.camp.sleptAt || 0) > 26 * H;
// which way a notion in his head points, if there is one
export const wanted = (q, now) => { const h = hint(q, now); return h ? (WHERE.find(([, re]) => re.test(h.text)) || [])[0] || null : null; };
// He has built there and slept there, and the old nest lets the cold up through the floor: he may take himself off to live out there. Nobody has to make him a home for that
export const canMove = (q, now) => !!q.camp && !q.camp.home && (q.camp.built || []).length >= 3 && (q.camp.nights || 0) >= 2 && !(q.stay && q.stay.state === 'settled');
export const STAYS_AFTER = 4;
export const moveIn = (q, now) => ({ q: { ...q, camp: { ...q.camp, home: now } }, came: `Lay down in it, turned round twice, and did not go back to the old nest under the hedge. There are one or two things there that he will want. He lives ${BY[q.camp.place]} now.` });
export const canCamp = (q, now) => !(q.camp && q.camp.home) && minded(q, now) && now - ((q.camp || {}).workedAt || 0) > ((((q.camp || {}).built || []).length >= 4 ? (mayTry(q, 'prop') && !knows(q, 'prop') ? 14 : 30) : 9) * H);
// level, dry spots out there with nothing standing on them. The rocks are only laid out on the page (docs/wilds.js), so these were looked for there and written down
const SITES = { shore: [[18.39, 6.43], [18.85, 4.83], [17.64, 3.93], [16.83, 2.54]], wood: [[-4.64, -17.33], [-5.49, -21.73]], marsh: [[7.39, 16.03], [-3.52, 19.36], [8.4, 20.4]], ridge: [[-20.24, 0.37], [-19.82, -4.8]] };
const dry = (place, rnd) => { const l = SITES[place], s = l[Math.floor(rnd() * l.length)]; return wide(...s); };
// the day he settles on it
export function found(q, now, rnd = Math.random) {
  if (q.camp) return q; const h = hint(q, now), told = h && (WHERE.find(([, re]) => re.test(h.text)) || [])[0], f = favourite(q), order = [...new Set([told, f && f[0], ...FAR_PLACES.slice().sort(() => rnd() - 0.5)].filter(Boolean))];
  const place = order[0]; return { ...q, camp: { place, ...dry(place, rnd), since: now, den: 1, built: [], visits: 0, nights: 0, known: null } };
}
// a visit's work on it: his own idea if he had one, or else whatever lies to hand out there
export function build(q, now, c, rnd = Math.random) {
  const C = q.camp, n = C.visits, first = !n, L = LOCAL[C.place], roof = L.find((l) => l[2] === 'over'), [use, kind, side] = mayTry(q, 'prop') && n % 2 ? (knows(q, 'prop') && n % 4 === 3 ? ['bracken', 'reeds', 'over'] : roof) : L[n % L.length], mine = q.idea && STUFF.some((s) => s.id === q.idea.kind) ? q.idea : null, r = work({ ...C, paws: q.paws, idea: mine || { use, kind, side, how: '' } }, now, c, rnd), { idea, paws, ...camp } = r.q;
  let came = r.came; const next = { ...camp, visits: n + 1, workedAt: now };
  if (!first && !next.store && next.built.length >= 3) { next.store = now; came += ' Found a hollow beside it, put some nuts by in there, and shoved a flat stone over them.'; }
  return { q: spent({ ...q, idea: null, ...(paws ? { paws } : {}), camp: next }), came: first ? `Trod round and round in one spot ${BY[C.place]} until it fitted him. ${came} It will do for a night, some night.` : came };
}
export const slept = (q, now, c) => { const out = { q: { ...q, camp: { ...q.camp, nights: (q.camp.nights || 0) + 1, sleptAt: now } }, came: c.wet && q.camp.built.some((b) => b.side === 'over' && b.lean) && !q.camp.built.some((b) => b.side === 'over' && b.up) ? (q.camp.built.some((b) => b.lean && b.kind !== 'sticks') ? 'It rained. Some of it ran off behind, over what he had piled on the sticks, and some of it came in by his ear. He moved over.' : 'It rained in on him. The sticks lean over him and break the wind, and the wet comes straight between them.') : c.wet && !q.camp.built.some((b) => b.side === 'over' && b.up) ? 'It rained in on him. There is nothing out there that keeps the wet off, and he lay and thought about that.' : c.frost ? 'The cold came up through the floor of it. He was up before the light, and did not mind.' : 'Nobody went by all night. It smells of the right things out there, and he heard the whole of the dark from the inside of it.' }; if (out.q.camp.nights < STAYS_AFTER || !canMove(out.q, now)) return out; const r = moveIn(out.q, now); return { q: r.q, came: `${out.came} ${r.came}` }; }; // slept there often enough, he simply stays
const P = { over: 'lying across the back of it', inside: 'inside', front: 'by the way in', back: 'at the back', left: 'on the left', right: 'on the right' };
const lookOf = (C) => `${C.den > 2 ? 'a good round nest' : 'a small round nest'} pressed into the ground${C.built.length ? `, with ${C.built.map((b) => `${b.use} ${placeSaid(b) || P[b.side]}`).join(', ')}` : ''}`;
// in his own head
export const ownLine = (q) => (q.camp && q.camp.home ? `You live ${BY[q.camp.place]} now, a long way from the frog and from your old nest: ${lookOf(q.camp)}. You moved there by yourself and it suits you.` : q.camp ? `Your other place, ${BY[q.camp.place]}, a long way from home: ${lookOf(q.camp)}.${q.camp.nights ? ` You have slept there ${q.camp.nights === 1 ? 'once' : `${q.camp.nights} times`}.` : ' You have not slept there yet.'} Your home is still your home.` : '');
export const doText = (q) => (q.camp ? `go out to your other place, ${BY[q.camp.place]}, and do something to it (say what under HOME)` : `go back out to that spot you keep thinking of, ${BY[(favourite(q) || ['wood'])[0]]}, and make yourself somewhere to lie up there (say what with under HOME). Your home stays your home`);
export const moveText = (q) => `leave the old nest under the hedge, where the cold comes up through the floor, and go and live at your other place, ${BY[q.camp.place]}`;
export const sleepText = (q) => `go out to your other place, ${BY[q.camp.place]}, and sleep there for once`;
// when the two of them talk: he may let it slip
export const talkLines = (q, sim, there = false) => { const C = q && q.camp; if (!C) return []; const known = life.knows(sim, C.place), lives = !!C.home;
  if (there) return [`They are at Quill's other place, out ${known ? `by ${life.PLACES[C.place].name}` : 'a long way from the frog\'s home'}: ${lookOf(C)}. Quill made it himself and did not ask anybody out here. He is put out for a moment at being found, and then rather pleased, and he would sooner be asked about it than praised.`];
  if (lives) return [C.known && C.known.moved ? `Quill lives at his own place now, a long way off, and the frog knows.` : `Quill has moved house. He has left the nest under the hedge and lives a long way off now, in a place he made himself${known ? `, out by ${life.PLACES[C.place].name}` : ''}. The frog does not know that yet. Quill says so at some point in this conversation, in few words, as if it were nothing. He is not cross with anybody, he likes it out there, and he still comes by.`];
  return C.known ? [`The frog knows that Quill has another place of his own further off. It is ${lookOf(C)}.`] : [`Quill has made himself another place to lie up, a long way from his home, and the frog does not know. It is private, and he is a little proud of it. He may let it slip in his own way or keep it to himself; he does not invite anybody. ${known ? `If he does, he can say that it is out by ${life.PLACES[C.place].name}.` : 'If he does, he only says that it is further off than the frog has been.'} He still lives where he lives.`]; };
export const TOLD = 'OTHERPLACE: <yes only if Quill spoke of his other place in this conversation, otherwise no>';
export const heardOf = (q, text, now) => (q.camp && q.camp.home && !(q.camp.known || {}).moved && /^\s*OTHERPLACE\s*:\s*yes/im.test(String(text || '')) ? { ...q, camp: { ...q.camp, known: { at: now, how: 'told', ...q.camp.known, moved: now } } } : q.camp && !q.camp.known && /^\s*OTHERPLACE\s*:\s*yes/im.test(String(text || '')) ? { ...q, camp: { ...q.camp, known: { at: now, how: 'told' } } } : q);
// ---- the frog, out there ----
const atHome = (sim, m, now) => { const q = m.quill; if (!q || !q.camp || !q.camp.home) return null; const a = life.quillAt(now, sim.seed || 1337, { home: life.quillLives(q), doing: q.doing }); return !a.visiting && d2(a, q.camp) < 6 ? a : null; }; // he lives there, and he is in
const quillThere = (sim, m, now) => { const q = m.quill, D = q && q.doing; if (!q || !q.camp || !D || !['camp', 'campsleep'].includes(D.kind)) return null; const a = life.quillAt(now, sim.seed || 1337, { home: life.quillLives(q), doing: D }); return a.doing ? a : null; };
export function campStep(sim, m, now, keep = 400) {
  const q = m.quill, C = q && q.camp; if (!C) return { sim, m }; const p = life.pose(sim, now); if (p.sleeping || d2(p, C) > 6) return { sim, m };
  let camp = C, events = m.events || [], out = m, s = sim; const at = quillThere(sim, m, now), say = (label, text, kind = 'found') => { events = [...events, { t: now, kind, label, text }].slice(-keep); };
  if (!C.known || C.known.how === 'told') { say(C.known ? 'came to the place Quill had spoken of' : 'came upon a nest that he had never seen before', `${lookOf(C).replace(/^\w/, (c) => c.toUpperCase())}. ${C.known ? 'It is just like him.' : 'There was one brown spine in it, banded pale and dark. It smelled of Quill.'}${C.store ? ' Beside it a flat stone lay over a hollow. The nuts under it were dry and whole, and there was not a tooth mark on one of them.' : ''}`); camp = { ...C, known: { at: (C.known || {}).at || now, how: 'saw', ...((C.known || {}).moved ? { moved: C.known.moved } : {}) } }; out = { ...out, ...(m.nextThinkAt ? { nextThinkAt: Math.min(m.nextThinkAt, now + 90_000) } : {}) }; }
  camp = camp === C && now - (C.seenAt || 0) < 30 * MIN ? C : { ...camp, seenAt: now, seenStore: !!C.store };
  let quill = { ...q, camp };
  // and Quill is in
  if (at && q.doing.start !== C.metAt) {
    quill = { ...quill, camp: { ...quill.camp, metAt: q.doing.start } }; const N = s.needs || {}, add = at.asleep ? 4 : 12; s = { ...s, needs: { ...N, social: Math.min(100, (N.social || 0) + add) } };
    if (at.asleep) say('found Quill asleep at his other place', 'A round heap of spines, going up and down. He went away again quietly.', 'talk');
    else { say('found Quill at his other place, a long way from home', 'He stopped with something in his mouth and looked at him. Then he moved over a little.', 'talk'); quill = { ...quill, bond: Math.min(100, (q.bond || 0) + 3), meet: { id: at.id, at: now }, talkTryAt: 0, doing: { ...q.doing, end: Math.max(q.doing.end, now + 9 * MIN) } }; s = { ...s, queue: [{ a: 'wait', minutes: 7 }, ...(s.queue || [])].slice(0, 8) }; }
  }
  return camp === C && quill.camp === C ? { sim, m } : { sim: s, m: { ...out, events, quill } };
}
// they have met out there and there is something to be said: this stands in for the visit
export const meeting = (sim, m, now) => { const q = m.quill; if (!q || !q.meet || now - q.meet.at > 8 * MIN) return null; const at = quillThere(sim, m, now), p = life.pose(sim, now); return at && !at.asleep && at.id === q.meet.id && !p.sleeping && d2(p, at) < 7 ? { id: at.id, kind: 'hedgehog' } : null; };
export function campLines(sim, m, now) {
  const C = m.quill && m.quill.camp; if (!C || !C.known) return []; const p = life.pose(sim, now), at = quillThere(sim, m, now) || atHome(sim, m, now);
  if (!p.sleeping && d2(p, C) < 6) return [`You are at Quill's other place: ${lookOf(C)}.${C.home ? ' He lives here now.' : ''}${C.store ? ' Beside it is a hollow with a flat stone lying over it. Under the stone are his nuts, dry and whole, with no tooth marks on them.' : ''} ${at ? (at.asleep ? 'He is in it, asleep.' : 'He is here.') : 'He is not here just now.'} It is his, not yours.`];
  const known = life.knows(sim, C.place); return [`Quill has another place of his own ${known ? `out by ${life.PLACES[C.place].name}` : 'somewhere further off than you have been'}${C.known.how === 'told' ? '. He told you so himself, and you have not seen it' : '. You have seen it'}. ${C.home ? (C.known.moved ? 'He lives there now, by his own choice, and still comes by to see you.' : 'He is out there more and more.') : 'He goes out there now and then, and still lives at his home here.'}`];
}
export const campPublic = (q) => (q.camp ? { camp: { x: q.camp.x, z: q.camp.z, place: q.camp.place, since: q.camp.since, den: q.camp.den || 1, nights: q.camp.nights || 0, store: q.camp.store ? 1 : 0, known: q.camp.known ? q.camp.known.how : null, home: q.camp.home || null, built: q.camp.built.map((b) => ({ kind: b.kind, use: b.use, side: b.side, n: b.n, how: b.how, at: b.at, ...(b.up ? { up: true } : {}), ...(b.lean ? { lean: true } : {}) })) } } : {});
