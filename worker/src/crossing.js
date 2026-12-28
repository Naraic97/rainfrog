// The sea, what lies over it, and how anybody gets there. Nobody tells him that there is other land. What there is to go by comes about by itself: a thing on the tide line that
// does not belong here, a low grey line on the clearest of days, a word let fall by somebody who has been further than he has. What he goes on is up to him, and so is whether it holds together.
// The water runs from the far side toward this one. That is why things wash up here, why a poor go always brings him home again, and why he can never be stuck over there.
import { wide } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
import { atTop } from './peak.js';
import { nearWater } from '../../docs/terrain.js';
import { atSea } from './salt.js';
import { wetOf } from './weathering.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, ''), the = (n) => (/^(the|my|his)\b/i.test(n || '') ? n : `the ${bare(n)}`);
// where a thing that floats is pulled up out of the reach of the water, on either side, and the bank of the pond
export const LANDING = { home: wide(21.4, 6.4), isle: { x: 71.4, z: 17.6 }, pond: wide(9.6, -3.95) };
const MARKS = ['pumice', 'gourd', 'cut-cane']; // what washes up from over there (happenings.js)

// ---------- what he goes on ----------
const CRAFT = /\b(rafts?|boats?|canoes?|coracles?|kayaks?|punts?|dugouts?|catamarans?|floats?|floating \w+)\b/i, LOOSE = /\b(logs?|trunk|driftwood|planks?|gourds?|bundle of (?:\w+ )?(?:reeds?|rushes|canes?|sticks?|bamboo)|canes?|bamboo)\b/i;
const LIGHT = /\b(logs?|wood\w*|driftwood|sticks?|branch\w*|poles?|planks?|trunks?|reeds?|rush\w*|bulrush\w*|canes?|bamboo|gourds?|bark|cork|willow|withy|withies|wicker|hazel|pine|twigs?)\b/i, DENSE = /\b(stones?|slate|clay|mud|rocks?|iron|flint)\b/i;
const BOUND = /\b(lash\w*|cords?|cordage|ropes?|tie|tied|ties|tying|bound|bind\w*|twine\w*|woven|wove|weav\w*|knot\w*|vines?|withies|sinew|bast|rawhide|stitch\w*|sewn|pegged|strapped|hitched)\b/i, WHOLE = /\b(dugout|hollowed|hollow log|coracle)\b/i;
const SEALED = /\b(resin|tar|tarred|pitch|tallow|wax\w*|greased)\b/i, SAIL = /\bsails?\b/i, DRIVE = /\b(paddles?|oars?|poles?|sculls?|sails?|flat (?:stick|wood|board)|boards?|planks?)\b/i, LEGS = /\b(kick\w*|(?:my|his) (?:legs|feet|hands)|swim\w* behind)\b/i;
const GO = /\b(sail\w*|set (?:off|out)|put out|cross\w*|paddl\w*|row(?:ing)?|push\w* (?:off|out)|rid(?:e|ing)|drift(?:ing)?|float\w* (?:out|off|over|across|away|on|home|back|to)|go (?:out|over|across|home|back|to)|get (?:on|onto|aboard|across|over|home)|climb\w* (?:on|onto|aboard)|sit on|take (?:it|the \w+) (?:out|over|across|to sea)|head (?:out|over|back|home)|reach)\b/i;
const FLOAT = /\b(float\w*|(?:hold|bear|carry|take)s? (?:me|him|my|his|the) ?(?:up|weight)?|(?:put|set|push|launch|slide|drag|try|lay)\w*\b.*\b(?:water|sea|pond|waves?)|launch\w*)\b/i, SWIM = /\bswim\w* (?:\w+ ){0,3}?(?:out|over|across|home|back|to|toward|for)\b/i, SEA = /\b(sea|waves?|tide|ocean|over there|other side|across|horizon|far (?:shore|side|land|line)|grey line|smudge|shore|home)\b/i, POND = /\b(pond|shallows)\b/i;
const wordsOf = (i) => [i.name, i.note, i.desc, i.for, ...(i.used || []).map((u) => (typeof u === 'string' ? u : (u && u.name) || '')), ...(i.changed || []).map((c) => c.now), ...(i.done || []).map((d) => d.now)].filter(Boolean).join('. ');
// How each wood sits in the water. Light ones ride high, heavy ones lie awash, and one of them drinks until it is no more than a thing that is wet. A skin over a frame, or bark sewn and
// sealed, weighs next to nothing; the same with its seams open lets the sea in. He finds that out by looking at it in the water.
const RIDES = { pine: ['high', 0.1], lime: ['high', 0.08], willow: ['high', 0.05], birch: ['even', 0], hazel: ['even', 0], ash: ['low', -0.06], yew: ['low', -0.1], oak: ['low', -0.14], beech: ['drinks', -0.2] }, NAMED = Object.keys(RIDES);
export const woodsIn = (thing, t = '') => { const l = [...(thing.woods || []), thing.wood].filter((k) => RIDES[k]); return l.length ? l : NAMED.filter((k) => new RegExp(`\\b${k}\\b(?! ?bark)`, 'i').test(t)); };
const SKINNED = /\b(bark|hides?|rawhide|skins?|leather)\b[^.]*\b(boat|canoe|coracle|kayak|punt|over|round|stretched|sewn|stitched|cover\w*|hull|frame)\b|\b(boat|canoe|coracle|kayak|punt|frame|hull)\b[^.]*\b(bark|hides?|rawhide|skins?|leather)\b/i;
function ridesOf(thing, t) {
  if (SKINNED.test(t) && !/\braft\b/i.test(thing.name || '')) return SEALED.test(t) || thing.tarred ? ['skin', 0.16] : ['leaks', -0.5];
  const l = woodsIn(thing, t); if (!l.length) return ['', 0]; const n = l.reduce((a, k) => a + RIDES[k][1], 0) / l.length; return [l.filter((k) => k === 'beech').length > l.length / 2 ? 'drinks' : n >= 0.045 ? 'high' : n <= -0.05 ? 'low' : 'even', r2(n)];
}
const SITS = {
  high: 'It is very light, and sat high, and slid about on the top like a leaf.', even: '', low: 'It is heavy wood. It lay so low that the smallest wave ran right over the top of it.', drinks: 'It sat a little lower every time he looked. The wood drinks: the wet had crept up all the ends of it, dark.',
  skin: 'It is hardly heavier than the air in it. It sat on the very top of the water, and he put his nose down inside, and it was dry.', leaks: 'Along every seam stood a row of drops, and then a row of threads of water, and before long his feet were in it.',
};
// what it is like, from what it is made of and what has been done to it
export function build(thing, made = '') {
  const t = `${wordsOf(thing)}. ${made}`, craft = CRAFT.test(thing.name || ''), light = LIGHT.test(t), one = !craft && /\b(log|trunk)\b/i.test(thing.name || '');
  const [rides, ride] = ridesOf(thing, t); return { rides, ride, id: thing.id, name: thing.name || 'what he made', craft, sinks: !light && DENSE.test(t), single: one, holds: BOUND.test(t) || WHOLE.test(t), sealed: SEALED.test(t), sail: SAIL.test(t), drive: /\b(paddles?|oars?|sails?|sculls?)\b/i.test(t), sodden: !thing.kind && wetOf(thing) > 88 };
}
// is this go about being on the water? Which thing he means to be on, and what he means to do
export function meaning(req, items, targets, madeOf = () => '') {
  const said = String((req && req.intent) || ''), stood = targets.filter((t) => t.type === 'made' && t.c && t.c.kind !== 'plant').map((t) => ({ ...t.c, x: t.c.x, z: t.c.z, stood: true })), all = [...stood, ...items], words = `${said} ${((req && req.on) || []).join(' ')}`;
  const wet = SEA.test(words) || POND.test(words) || /\bwater\b/i.test(words), craft = all.find((i) => CRAFT.test(i.name || '')), loose = craft ? null : wet && (GO.test(said) || FLOAT.test(said)) && (/\b(me|my|myself|him|i|on it|on them)\b/i.test(said) || (SEA.test(words) && /\b(sail\w*|paddl\w*|rid(?:e|ing)|cross|float (?:out|over|across))\b/i.test(said))) ? all.find((i) => LOOSE.test(i.name || '')) : null, on = craft || loose;
  if (/\b(make|making|build|lash|tie|bind|cut|carve|mend|repair|finish)\b/i.test(said) && !/\b(sail|cross|set out|set off|paddle|launch|float|swim)\w*\b/i.test(said)) return null; // still at work on it
  if (on && (GO.test(said) || FLOAT.test(said))) { const go = GO.test(said) && !/\b(if|whether) (?:it|this|they)(?: will| would| can| could)? (?:floats?|holds?|sinks?|bears?)\b/i.test(said); return { on, go, pond: POND.test(words) && !/\bsea\b/i.test(words), said, thing: build(on, madeOf(on)) }; }
  if (SWIM.test(said) && SEA.test(words) && !POND.test(words)) return { on: null, go: true, swim: true, said };
  return null;
}
const atPond = (p) => !life.ashore(p) && nearWater(p.x, p.z, 1.7);
// where it wants doing, when that is not here: a place he can walk to (brain.js, whereTo). What stands somewhere is gone to first, and hauled from there
export function whereWet(sim, m, req, items, targets, here) {
  const M = meaning(req, items, targets); if (!M || (M.on && M.on.stood)) return null;
  if (M.pond) return atPond(here) || life.ashore(here) ? null : 'pond';
  if (atSea(here) || (!M.go && atPond(here))) return null; return ['shore', 'blackshore'].find((id) => life.canReach(sim, id)) || (!M.go && !life.ashore(here) ? 'pond' : null);
}
// one go at it. What can be seen at once is settled here. If he gets away from the land, how it goes after that is settled as he goes (launch)
export function work(m, sim, req, items, targets, p, now, madeOf) {
  const M = meaning(req, items, targets, madeOf); if (!M) return null;
  const R = (o) => ({ used: [], edit: {}, made: [], ...o }), T = M.thing, w = sim.weather || m.weather || {}, wind = Number(w.windKmh) || 0, sea = atSea(p), pond = atPond(p) && !sea;
  if (M.on && M.on.stood && !sea && !(pond && (M.pond || !M.go))) {
    const to = M.pond ? 'pond' : life.ashore(p) ? 'isle' : life.knows(sim, 'shore') ? 'home' : !M.go ? 'pond' : null; if (!to || (to === 'pond' && life.ashore(p))) return R({ fact: `He got his shoulder against ${the(T.name)}, and it moved. But the only water he knows of is too small to go anywhere on, and he let it stand.` });
    return R({ haul: { id: M.on.id, to }, fact: `He got his shoulder against ${the(T.name)} and it moved. It went a little way, and stuck, and went again. There is a flat trail in the grass behind it.` });
  }
  if (!sea && !pond) return R({ fact: 'There was no water here to do it in.' });
  if (T && T.sinks) return R({ fact: `${cap(the(T.name))} went under as if it had been waiting to, and lay on the bottom looking up at him. He had to feel about for it with his feet to get it back.` });
  if (!M.go || pond) {
    const f = T.single ? 'It floats, and floats well. But it is round, and it does not care which side is up: every time he got on top it turned over, slowly, and put him in the water.' : !T.holds ? 'Every piece of it floats. But nothing keeps them to each other, and when he put his weight on the middle they moved apart to let him through.' : T.sodden ? 'It floats, only just. It has drunk so much that the top of it was under water before he was on it.' : `It floats. ${SITS[T.rides] ? `${SITS[T.rides]} ` : ''}${T.rides === 'low' || T.rides === 'leaks' ? '' : 'When he leaned on it, it went down and came up again. '}${T.rides === 'high' || T.rides === 'skin' ? 'With the whole of him on it there was still a good deal of it dry.' : T.rides === 'leaks' ? 'He got off it while there was still something to get off.' : 'With the whole of him on it the water came nearly to the top, and stopped there.'}`;
    return R({ curiosity: 1, fact: pond && M.go && T.holds && !T.single ? `${f} He went out on it to the middle, and it began to turn, ${T.drive || DRIVE.test(items.map((i) => i.name).join(' ')) ? 'until he pushed at the water on one side and it went the other way.' : 'and he found that being on the water and going somewhere on it are two different things.'}` : f });
  }
  if (life.daylight(now) < 0.3) return R({ fact: 'It was too dark to see where one wave stopped and the next began. He stood with his feet in it for a while, and it kept pulling at them.' });
  if (w.kind === 'storm') return R({ fact: `The first wave took ${T ? the(T.name) : 'him'} and threw ${T ? 'it' : 'him'} back up the stones. So did the second. There was no getting past them.` });
  if (sim.needs.rest < 22) return R({ fact: 'He got as far as his knees. His arms were too tired to lift, and he sat down in the edge of it instead.' });
  const tools = [...items, ...(m.pack || [])].map((i) => i.name).join(' | '), drive = !!T && (T.drive || DRIVE.test(tools)), legs = LEGS.test(M.said);
  return R({ sail: { at: now, craft: T ? T.id : null, name: T ? T.name : null, single: !!T && T.single, holds: !!T && T.holds, sealed: !!T && T.sealed, ...(T && T.rides ? { rides: T.rides, ride: T.ride } : {}), sail: !!T && (T.sail || SAIL.test(tools)), drive, legs, swim: !T, wind }, fact: T ? `He pushed ${the(T.name)} out until it stopped touching the stones, and got on. The ground went away from under him.` : 'He went in, and further in, until there was nothing under his feet.' });
}
const cap = (t) => t[0].toUpperCase() + t.slice(1);

// ---------- out there ----------
export const SEEN_FAR = (m) => ((m.oversea || {}).marks || []).some((x) => x.how === 'smudge');
// what comes of it, once he is off. `roll` is the luck of the sea
export function outcome(s, m, w, onIsle, roll) {
  if (onIsle) return 'home';
  if (s.swim) return 'tired'; if (s.single) return 'rolled'; if (!s.holds) return 'apart'; if (s.rides === 'leaks') return 'filled'; if ((Number(w.windKmh) || 0) >= 32) return 'swamped'; if (!s.drive && !s.legs) return 'carried';
  const O = m.oversea || {}, p = (s.drive ? 0.28 : 0.12) + Math.min(4, O.goes || 0) * 0.13 + (SEEN_FAR(m) ? 0.16 : 0) + Math.min(3, (O.marks || []).length) * 0.03 + (s.sail ? 0.12 : 0) + (s.sealed ? 0.08 : 0) + (s.ride || 0) - (w.kind === 'fog' ? 0.4 : 0);
  return roll < Math.max(0.04, Math.min(0.94, O.crossed ? Math.max(p, 0.8 + (s.ride || 0) / 2) : p)) ? 'over' : 'turned';
}
const FAR = { rolled: 5, filled: 7, apart: 9, swamped: 10, carried: 8, tired: 11, turned: 18 }, WET = ['rolled', 'filled', 'apart', 'swamped', 'tired'];
export const TOLD = {
  over: ['came to land on the other side of the water', 'The low grey thing got edges, and then it got colours, and they were the wrong ones. The bottom scraped on sand, and the sand was black. Behind him, where he had come from, there was only a line.'],
  home: ['came home over the water', 'It was easier this way. The water was going there already, and he had only to stay on. The grey stones came up out of the haze one at a time, and he knew every one of them.'],
  rolled: ['went out on the sea, and it rolled over with him', 'It was round, and it turned over as soon as a wave asked it to. He got on again and it did it again. He came in beside it, holding on.'],
  apart: ['went out on the sea, and it came apart under him', 'It was all there, and it was still floating, but it was not one thing any more. The pieces went off side by side and he swam in between them.'],
  filled: ['went out on the sea, and it filled under him', 'It came in along the seams. At first he scooped it out with his hands, and then it was coming faster than his hands, and then there was as much sea in it as round it. He swam in, pulling it behind him.'],
  swamped: ['went out on the sea, and the waves came over', 'With the wind behind them they did not go under him, they went over. He was thrown off and came in on his back with his mouth full of salt.'],
  carried: ['went out on the sea, and it took him where it liked', 'It held him, and it held together. But he had nothing to push with. The water went along the stones and in again, and it took him with it and set him down not far from where he had begun.'],
  tired: ['swam out into the sea, and came back', 'Whichever way he swam, the water was coming the other way. It was not fierce about it. When he stopped, it carried him back in, a good deal faster than he had gone.'],
  turned: ['went a long way out on the sea, and it brought him back', 'He got further than he had ever been from anything. The stones were a thin line behind him. Out there the water runs all one way, and it is this way, and in the end his arms were slower than it was.'],
};
export function legsFor(how, s, from) {
  const on = s.swim ? 'swimming out through the waves' : `out on the water, on ${the(s.name)}`, S = life.PLACES.shore;
  if (how === 'over') return { over: true, after: 'standing on black sand, looking', legs: [{ x: 47, z: r2((from.z + 15.3) / 2), minutes: 13, doing: on }, { x: 69.6, z: 15, minutes: 13, doing: 'a long way out on the water, with something dark ahead' }, { x: life.PLACES.blackshore.x, z: life.PLACES.blackshore.z, minutes: 1, swim: s.swim, doing: 'coming in to land' }] };
  if (how === 'home') { const swim = !s.craft && !s.name; return { over: false, after: 'getting his breath back on the grey stones', legs: [{ x: 47, z: r2((from.z + S.z) / 2), minutes: swim ? 16 : 10, swim, doing: swim ? 'going with the water, floating mostly, swimming a little' : `on the water, going home on ${the(s.name)}` }, { ...wide(23.4, 5), minutes: swim ? 16 : 10, swim, doing: swim ? 'going with the water, with grey stones ahead' : 'on the water, with grey stones ahead' }, { x: S.x, z: S.z, minutes: 1, swim, doing: 'coming in to land' }] }; }
  const d = FAR[how], a = Math.atan2(0.21, 0.98), wet = WET.includes(how), out = { x: r2(from.x + Math.cos(a) * d), z: r2(from.z + Math.sin(a) * d) };
  return { over: false, after: wet ? 'lying on the stones, getting his breath back' : 'sitting on the stones, looking at the water', legs: [{ ...out, minutes: Math.max(2, d * 0.55), swim: s.swim, doing: on }, { x: S.x, z: r2(S.z + 1.2), minutes: Math.max(2, d * 0.4), swim: wet, doing: wet ? 'swimming in to the shore' : 'being carried back in to the shore' }] };
}
const mark = (m, how, text, now) => ({ ...m, oversea: { ...(m.oversea || {}), marks: [...((m.oversea || {}).marks || []), { how, text, at: now }].slice(-12) } });
const say = (m, now, kind, label, text) => ({ ...m, events: [...(m.events || []), { t: now, kind, label, text }].slice(-400) });
const learn = (m, now, text) => ({ ...m, lessons: [...(m.lessons || []).filter((l) => l.text !== text), { at: now, by: 'hands', times: ((m.lessons || []).find((l) => l.text === text) || { times: 0 }).times + 1, text }].slice(-200) });
// what he went on is pulled up where he landed, wherever it was before
function land(m, id, side, now) {
  if (!id) return m; const L = LANDING[side], near2 = life.PLACES[side === 'isle' ? 'blackshore' : 'shore'].name, it = (m.pack || []).find((i) => i.id === id);
  if (it) return { ...m, pack: m.pack.filter((i) => i !== it), out: [...(m.out || []), { ...it, ...L, y: 0, place: side === 'isle' ? 'blackshore' : 'shore', at2: `pulled up on ${near2}`, leftAt: now, seen: { key: 'landed', text: 'as you left it, pulled up out of the water', at: now } }] };
  return { ...m, out: (m.out || []).map((o) => (o.id === id ? { ...o, ...L, y: 0, place: side === 'isle' ? 'blackshore' : 'shore', at2: `pulled up on ${near2}`, leftAt: now } : o)), creations: (m.creations || []).map((c) => (c.id === id ? { ...c, ...L, y: undefined, near: near2 } : c)) };
}
export function launch(sim, m, s, now, rnd = Math.random) {
  const p = life.pose(sim, now), onIsle = life.ashore(p), how = outcome(s, m, sim.weather || m.weather || {}, onIsle, rnd()), L = legsFor(how, s, p);
  return { sim: life.setSail({ ...sim, pos: { x: p.x, z: p.z } }, { a: 'sail', ...L, craft: s.craft }, now), m: { ...m, setOut: null, sailing: { at: now, how, craft: s.craft, name: s.name, from: onIsle ? 'isle' : 'home' }, oversea: { ...(m.oversea || {}), goes: ((m.oversea || {}).goes || 0) + (onIsle ? 0 : 1) } } };
}
// he is off the moment he has pushed out, before anything else can take his mind off it
export function putOut(sim, m, now, rnd = Math.random) {
  if (!m.setOut || life.atSail(sim)) return { sim, m }; const p = life.pose(sim, now);
  return now - m.setOut.at > 10 * 60_000 || p.sleeping || !atSea(p) ? { sim, m: { ...m, setOut: null } } : launch(sim, m, m.setOut, now, rnd);
}
const floaty = (m) => [...(m.creations || []), ...(m.out || []), ...(m.pack || [])].filter((i) => CRAFT.test(i.name || '')), raftOver = (m) => floaty(m).find((i) => (Number.isFinite(i.x) ? life.ashore(i) : true));
const FIRST = 'Where the sea stops there was a low grey line, no longer than his thumb held up. Clouds move and change. He looked away and looked back, and it had not.', AGAIN = 'The low grey line was there again, in the same place, where the sea stops. Today a thread of white went up from one end of it.';
export function crossingStep(sim, m, now, rnd = Math.random) {
  const p = life.pose(sim, now), out = life.atSail(sim);
  // he has come in: what it was like, and what became of what he went on
  if (m.sailing && !out) {
    const s = m.sailing, [label, text] = TOLD[s.how] || TOLD.turned, to = s.how === 'over' ? 'isle' : 'home', first = s.how === 'over' && !(m.oversea || {}).crossed; let o = say({ ...land(m, s.craft, to, now), sailing: null }, now, s.how === 'over' ? 'found' : 'weathered', label, text); o = learn(o, now, `Out on the sea${s.name ? ` on ${the(s.name)}` : ''}: ${text}`);
    if (s.how === 'over') o = { ...o, oversea: { ...(o.oversea || {}), crossed: (o.oversea || {}).crossed || now, landed: now }, nextThinkAt: Math.min(o.nextThinkAt || now, now + 60_000) };
    const wet = WET.includes(s.how) || (s.how === 'home' && !s.name), take = { over: 14, home: wet ? 30 : 6 }[s.how] || (wet ? 16 : 9), n = sim.needs;
    return { sim: { ...sim, needs: { ...n, rest: Math.max(12, n.rest - take), curiosity: Math.min(100, n.curiosity + (first ? 40 : 12)), comfort: Math.max(10, n.comfort - (wet ? 14 : 4)) } }, m: wet ? { ...o, dipAt: now } : o };
  }
  if (out) return { sim, m };
  // hauling it down to the water, a bit at a time
  if (m.haul) {
    const h = m.haul, L = LANDING[h.to], c = (m.creations || []).find((x) => x.id === h.id); if (!c || now - h.at > 60 * 60_000 || p.sleeping) return { sim, m: { ...m, haul: null } };
    if (!h.on) return { sim: { ...sim, queue: [{ a: 'work', x: L.x - 0.9, z: L.z - 0.5, face: L, minutes: 2, doing: `hauling ${the(c.name || 'it')} down to the water` }, ...(sim.queue || []).filter((q) => q.a !== 'work')].slice(0, 8) }, m: { ...m, haul: { ...h, on: true } } };
    if (near(p, L) < 2.2) return { sim, m: { ...say(m, now, 'make', `got ${the(c.name || 'it')} down to the water`, null), haul: null, creations: m.creations.map((x) => (x === c ? { ...x, ...L, near: h.to === 'pond' ? 'the pond' : life.PLACES[h.to === 'isle' ? 'blackshore' : 'shore'].name } : x)), tryAt: 0, pendingTry: { req: h.req, at: now, place: h.to === 'pond' ? 'pond' : h.to === 'isle' ? 'blackshore' : 'shore', x: r2(L.x - 0.9), z: r2(L.z - 0.5), spot: 'the edge of the water' } } };
    return p.mode === 'walk' && near(p, c) < 9 ? { sim, m: { ...m, creations: m.creations.map((x) => (x === c ? { ...x, x: r2(p.x - Math.sin(p.yaw) * 1.1), z: r2(p.z - Math.cos(p.yaw) * 1.1) } : x)) } } : { sim, m };
  }
  if (p.sleeping) return { sim, m };
  const O = m.oversea || {}, marks = O.marks || [];
  // over there he does not stay for ever: when he has heard nobody for long enough he goes down to the water, and it is going his way
  if (life.ashore(p)) {
    const since = now - (O.landed || now); if (!O.landed) return { sim, m: { ...m, oversea: { ...O, landed: now, crossed: O.crossed || now } } };
    if (since > 30 * H && (sim.needs.social < 8 || since > 80 * H) && life.daylight(now) > 0.5 && sim.needs.rest > 40 && (sim.weather || {}).kind !== 'storm') { const c = raftOver(m); if (!atSea(p)) return (sim.queue || [])[0] && sim.queue[0].homing ? { sim, m } : { sim: { ...sim, queue: [{ a: 'work', x: life.PLACES.blackshore.x, z: life.PLACES.blackshore.z, minutes: 3, homing: true, doing: 'down at the edge of the water, looking the way he came' }] }, m }; return launch(sim, say(m, now, 'feeling', (m.far || {}).met ? 'began to think of his own burrow' : 'had enough of hearing nobody', 'He went down to the water without having quite decided to.'), { craft: c ? c.id : null, name: c ? c.name : null }, now, rnd); }
    return { sim, m };
  }
  // the tide line: something that is not from here
  { const d = (m.out || []).concat(m.pack || []).find((i) => MARKS.includes(i.of) && !marks.some((x) => x.of === i.of)); if (d) return { sim, m: { ...m, oversea: { ...O, marks: [...marks, { how: 'drift', of: d.of, text: `${d.name}, washed up out of the sea, and nothing like it grows or lies anywhere he has been`, at: now }].slice(-12) } } }; }
  // the clearest days, from the shore, from up on the ridge or from the top of the mountain
  if (life.farClear(now, sim.seed || 1337, sim.weather) && (['shore', 'ridge'].some((id) => life.knows(sim, id) && near(p, life.PLACES[id]) < 4.5) || atTop(p)) && now - (O.sawAt || 0) > 40 * H) {
    const again = SEEN_FAR(m), text = again ? AGAIN : FIRST, o = learn(say(mark(m, 'smudge', again ? 'the same low grey line, in the same place, with a thread of white going up from it' : 'a low grey line where the sea stops, that did not move the way cloud does', now), now, 'found', again ? 'saw the low grey line over the sea again' : 'saw something very low and very far off, out over the sea', text), now, `Looking out over the sea on a very clear day: ${text}`);
    return { sim, m: { ...o, oversea: { ...o.oversea, sawAt: now }, nextThinkAt: Math.min(o.nextThinkAt || now, now + 90_000) } };
  }
  return { sim, m };
}

// ---------- what a few of the others know ----------
// Only somebody who has come by and talked a couple of times, only now and then, and only once each. It is something that happened to them, not something for him to do.
const TALES = {
  robin: 'once a wind took it a long way out over the water, further than it could have got back, and it came down on something black and warm and sat there until morning',
  toad: 'after a very bad storm a whole tree came in on the tide with a small dark lizard sitting on it, not a lizard from here, and it looked at everybody and would not say',
  turtle: 'on the way here it slept beside a hill that stands up out of the sea and smokes, with black sand round its feet, and the water there was as warm as a pond in summer',
  crab: 'if it goes along the bottom with the cold side always on the same claw, then after a very long way the water is warm and the sand under it is black, and if it comes back the cold is on the other claw',
};
export const tale = (k, talks, m, now, seed = 1337) => (k === 'turtle' && !((m.oversea || {}).told || []).includes(k) ? TALES[k] : TALES[k] && talks >= 2 && !((m.oversea || {}).told || []).includes(k) && now - ((m.oversea || {}).toldAt || 0) > 100 * H && life.rnd(seed, now, 2411) < 0.16 ? TALES[k] : null);
export const heardTale = (m, k, who, now) => { const o = mark(m, 'told', `${who} said that ${TALES[k]}`, now); return { ...o, oversea: { ...o.oversea, told: [...((m.oversea || {}).told || []), k], toldAt: now } }; };

// ---------- how it is over there ----------
// Warm ground and black rock: milder than at home, whatever the sky is doing
export const airOver = (sim, w) => (w && life.ashore(sim.pos) && !life.atSail(sim) ? { ...w, tempC: Math.round((Number(w.tempC) + 8 + (Number(w.tempC) < 2 ? 2 : 0)) * 10) / 10, ...(w.kind === 'snow' ? { kind: 'drizzle' } : {}), over: true } : w);
// what comes out of the ground there is hot enough to cook on
export const steamAt = (p) => (!life.ashore(p) ? null : near(p, life.PLACES.vents) < 3.6 ? 'vents' : near(p, life.PLACES.springs) < 3.2 ? 'springs' : null);
const COOK = /\b(cook\w*|steam\w*|boil\w*|heat\w*|bak\w*|roast\w*|hot|warm\w*|hold|put|lay|dip\w*|set|lower|hang)\b/i;
export function steam(sim, req, items, p, isFood) {
  const at = steamAt(p), said = String(req.intent || ''), f = at && COOK.test(said) && !/\b(eat|taste|swallow)\w*\b/i.test(said) ? items.find((i) => isFood(i) && !i.cooked && !(i.marks || []).includes('rotten')) : null; if (!f) return null;
  const soft = at === 'springs';
  return { used: [], made: [], edit: { [f.id]: { cooked: true, wet: soft ? 90 : 72, name: `${/^some\b/i.test(f.name) ? 'some' : 'a'} steamed ${bare(f.name).replace(/^raw\s+/i, '')}`.slice(0, 60), note: `${soft ? 'It lay in the hottest of the pools' : 'It lay in the hot breath between the stones'} until it was soft all the way through. ${f.note || ''}`.slice(0, 200) } }, fact: soft ? 'The smallest pool is the hottest. He let it down in a leaf and waited, and when he drew it up again it had changed colour and was soft, and it burned his fingers. There was no fire anywhere.' : 'He laid it over a crack and the hot breath came up round it. It hissed, and dripped, and by and by it was soft and smelled quite different. There was no fire anywhere.' };
}
const WAYS = { north: 'north', northeast: 'north-east', east: 'east', southeast: 'south-east', south: 'south', southwest: 'south-west', west: 'west', northwest: 'north-west' };
// what he is told of all this. Only what he has seen, felt or been told himself
export function seaLines(sim, m, now) {
  const p = life.pose(sim, now), O = m.oversea || {}, out = []; if (life.atSail(sim)) return [`You are ${p.label}. There is water all round you, and until you come to land you can do nothing but stay on it. Think, or speak, but anything you plan waits until you are ashore.`];
  if (life.ashore(p)) {
    const c = raftOver(m), H0 = life.PLACES.blackshore;
    out.push(`You are on other ground, over the water from everywhere you know. Your burrow, your workshop, the radio, the cafe and everybody ${(m.far || {}).met ? 'else ' : ''}you talk to are on the other side, and you cannot walk to any of them. The sea is all round. Home lies over the water to the west.${c ? ` ${cap(the(c.name))} ${Number.isFinite(c.x) ? `is pulled up on ${near(c, H0) < 6 ? 'the black sand' : 'the shore'}` : 'is with you'}.` : ' You have nothing here that you came on.'} The water you can see is running that way too: whatever floats off this beach goes toward home.`);
    const at = steamAt(p); if (at === 'vents') out.push('The stones here are too hot to stand on for long, and the breath that comes up between them hisses on wet things. Some of the heavy stones have a bright green skin, and where one is broken there is a dull red-gold glint inside.'); else if (at === 'springs') out.push('The big pool is as warm as the inside of a mouth. The smallest one is far hotter, and bubbles. The mud between them is yellow, red and white, as fine as anything, and it is warm.');
    if (near(p, life.PLACES.hollow) < 4) out.push('Somebody made the ring of stones, and it was not you. The charcoal in it is cold and has moss on it. The marks on the wall go in rows, five and a gap and five and a gap, and the last row is not finished.');
    if (near(p, life.PLACES.grove) < 4) out.push('There is a small clear pool in among the canes, cold and sweet. The gourds are light when you knock on them, and the old dry ones rattle.');
    if (near(p, H0) < 4) out.push('The dark glassy stone here breaks with an edge finer than any flint, and light comes through the thin part of it. The grey stones full of holes weigh nothing, and float.');
    return out;
  }
  const M = (O.marks || []).slice(-4); if (M.length) out.push(`Things you have noticed about the sea: ${M.map((x) => x.text).join('; ')}.`);
  if (O.crossed) { const c = floaty(m).find((i) => Number.isFinite(i.x) && !life.ashore(i) && near(i, LANDING.home) < 6); out.push(`You have been over the water, to the black ground on the other side, east and a little south of the grey stones. The way there is against the water, and the way back is with it.${(m.far || {}).met ? ' The round one with the pale brow lives there, under the tall canes. It is made as you are.' : ''}${c ? ` ${cap(the(c.name))} is pulled up at the shore.` : ''}`); }
  else if ((O.goes || 0) > 0) out.push(`You have been out on the sea ${O.goes === 1 ? 'once' : `${O.goes} times`}, and each time it has brought you back.`);
  return out;
}
export const wayWords = (d) => WAYS[d] || d;
// nothing is reached for across the sea: which thing of a go is on the other side, or null
export function overThere(sim, m, req, now) {
  if (!req) return null; if (life.atSail(sim)) return 'TRY: you are out on the water, and need both hands to stay on it'; const here = life.pose(sim, now), side = life.ashore(here), shelf = ((m.workshop && m.workshop.items) || []);
  for (const id of req.ids || []) { if ((m.pack || []).some((i) => i.id === id)) continue; const o = (m.out || []).find((i) => i.id === id), s = !o && shelf.find((i) => i.id === id); if ((o && Number.isFinite(o.x) && life.ashore(o) !== side) || (s && side)) return `TRY: ${(o || s).name} is on the other side of the water`; }
  for (const w of req.on || []) { const c = (m.creations || []).find((x) => x.id === String(w).toLowerCase() || String(x.name || '').toLowerCase() === String(w).toLowerCase()); if (c && Number.isFinite(c.x) && life.ashore(c) !== side) return `TRY: ${c.name} is on the other side of the water`; }
  return null;
}
// what the page needs to draw it: whether the far line shows today, and how he is getting on
export const seaPublic = (m) => { const O = m.oversea || {}; return { goes: O.goes || 0, crossed: O.crossed || null, marks: (O.marks || []).map((x) => ({ how: x.how, text: x.text, at: x.at })), ...(m.sailing ? { sailing: { craft: m.sailing.craft, name: m.sailing.name, from: m.sailing.from } } : {}) }; };
