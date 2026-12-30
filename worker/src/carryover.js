// A thing is where it was till he has come for it, with him while he carries it, and where he puts it once he has put it there. What he decides about something out of his reach is
// a trip: go to it, take it up, go on, set it down. Each piece of it changes something only when he has really done it (life.finish keeps which), however long it was between
// two looks at the clock, so nothing jumps, is there twice, or is lost when he is called away. What is within his reach he does there and then (brain.js, moveThings).
import * as life from '../../docs/life.js';
import { moveThings, goesTo } from './brain.js';
import { inPack, keptOn, staysOn, moveIds } from './belongings.js';
import { slim } from './hands.js';
import { takesHome } from './lapwork.js';
import { roomOf } from './sewing.js';
import { bookIn } from './present.js';
const MIN = 60_000, LONG = 90 * MIN, AGAIN = 4, MARK = 'mv:', W = life.PLACES.workshop, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bare = (n) => String(n).replace(/^(?:the|a|an|my|some)\s+/i, ''), listed = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const isStep = (q) => String((q || {}).hold || '').startsWith(MARK);
const spotOf = (where) => (!where || where.id === 'workshop' ? { k: 'workshop', x: W.x, z: W.z } : where.id === 'burrow' ? { k: 'burrow', x: life.HOME.x, z: life.HOME.z } : { k: where.id, ...(({ x, z }) => ({ x, z }))(where.up ? where : where.fire || life.PLACES[where.go]) });
const lies = (o) => (o.place === 'burrow' || life.inHome(o) ? { k: 'burrow', x: life.HOME.x, z: life.HOME.z } : { k: o.id, x: o.x, z: o.z });
export const inReach = (p, s) => (s.k === 'burrow' ? life.inHome(p) : far(p, s) <= (s.k === 'workshop' ? 4 : 5));

// What he asked for, sorted: what he can do from where he is, and the trips for the rest. Whether a trip could come off at all (is there room, is it on this side of the water) is
// tried out first on a copy, so that he hears of it now and does not walk there for nothing. What he can only find out there, he finds out there.
export function asked(C, r) {
  const { sim, now, over, here } = C, puts = [], picks = [], jobs = [], onHim = new Set([...keptOn(r.puts)].map((id) => inPack(id, C.pack))), tried = new Set(r.try ? r.try.ids || [] : []);
  let S = { pack: C.pack, out: C.out, creations: C.creations, m: C.m, packNext: C.packNext, workshop: C.workshop }; const said = [], shed = () => ((S.workshop || S.m.workshop || {}).items || []);
  const quiet = (at) => ({ ...C, ...S, next: { queue: [] }, here: at, seedAt: now, problems: said, add: () => {}, inHands: () => {} });
  const go = (P, K, at) => { said.length = 0; const T = moveThings(quiet(at), P, K); S = { pack: T.pack, out: T.out, creations: T.creations, m: T.m, packNext: T.packNext, workshop: T.shelfed || S.workshop }; return T.done > 0; };
  const job = (k, s, move, it, spot = null) => { const last = jobs.findLast((j) => j.k === k && j.s.k === s.k && (k === 'take' || j.where === move.where)); if (last) { last.moves.push(move); last.names.push(it.name); } else jobs.push({ k, s, where: move.where, moves: [move], names: [it.name], item: slim(it), ...(spot ? { spot } : {}) }); };
  const where = (id) => { const o = S.out.find((x) => x.id === id) || S.creations.find((x) => x.id === id || (x.was && x.was.id === id)); return o && Number.isFinite(o.x) ? { x: o.x, z: o.z, ...(o.y ? { y: o.y } : {}), ...(o.up ? { up: o.up } : {}) } : null; };
  for (const mv of r.puts || []) for (const id of staysOn(mv.where) ? [] : moveIds([mv], C.pack, 8)) {
    if (onHim.has(id)) continue; // he said of this one that it stays with him
    const one = { ids: [id], where: mv.where, why: mv.why }, G = goesTo({ ...C, here }, mv, id, S.pack, S.out, S.creations), s = spotOf(G.where), home = !over && s.k === 'workshop' && G.where && !S.pack.some((p) => p.id === id) ? S.out.find((o) => o.id === id && o.place === 'burrow' && !o.gone) : null;
    if (home) { // from home to the workshop: he takes it up there, and has it with him on the way
      const n = jobs.filter((j) => j.k === 'take' && j.carry).reduce((a, j) => a + j.moves.length, 0); if (n >= Math.max(1, roomOf({ pack: C.pack }) - C.pack.length)) { C.problems.push(`PUT DOWN: your arms were full, and ${home.name} is still in your burrow`); continue; }
      const at = lies(home), spot = where(id), was = S; S = { ...S, pack: S.pack.filter((p) => !p.x) }; const { x, z, y, up, place, at2, leftAt, seen, ...it } = home; S = { ...S, out: S.out.filter((o) => o !== home), pack: [...S.pack, it] };
      if (!go([one], [], s)) { S = was; C.problems.push(...said); continue; } job('take', at, { ids: [id] }, home, spot); jobs.findLast((j) => j.k === 'take' && j.s.k === at.k).carry = true; job('put', s, one, home); continue;
    }
    const it = G.it; if (!it || inReach(here, s) || (life.ashore(s) !== over)) { puts.push(one); continue; }
    if (!go([one], [], s)) C.problems.push(...said); else job('put', s, one, it, where(it.was ? it.was.id : id));
  }
  // what is taken up on the way comes before what is set down where he is going
  const gone = (id) => [...S.out, ...shed()].find((i) => i.id === id && i.gone), room = () => S.pack.length < roomOf({ pack: S.pack });
  const wants = takesHome(r, C.m), homeward = wants.slice(0, Math.max(0, roomOf({ pack: C.pack }) - C.pack.length)); if (homeward.length < wants.length) C.problems.push(`PICK UP: your arms are full, and ${wants.slice(homeward.length).map((id) => ((shed().find((i) => i.id === id) || {}).name || id)).join(' and ')} had to stay on the shelf. Set something down first to have room.`); // what he says he will take home, he takes
  for (const id of [...new Set([...moveIds(r.picks, null, 8), ...homeward])]) {
    const o = S.out.find((i) => i.id === id) || S.creations.find((c) => c.id === id), k = o ? null : shed().find((i) => i.id === id && ['bench', 'shelf'].includes(i.where) && !i.button), it = o || k, s = o && Number.isFinite(o.x) ? lies(o) : { k: 'workshop', x: W.x, z: W.z };
    if (!it || (k && bookIn(k)) || (o && Number.isFinite(o.x) && life.ashore(o) !== over) || (k && over) || (inReach(here, s) && C.pack.length < roomOf({ pack: C.pack }))) { picks.push(id); continue; }
    if (tried.has(id)) continue; // he fetches that for what he is going to try with it
    if (!room()) { C.problems.push('PICK UP: your pack is full. Set something down first.'); break; }
    const spot = where(id), lost = gone(id); if (go([], [id], s) || lost || !said.length) job('take', s, { ids: [id] }, it, spot); else C.problems.push(...said);
  }
  jobs.sort((a, b) => (b.carry ? 1 : 0) - (a.carry ? 1 : 0)); return { puts, picks, jobs, m: C.m, stays: [...onHim, ...puts.flatMap((x) => x.ids), ...picks] };
}

// ---- the steps ----
const doing = (j) => { const what = j.names.length > 1 ? 'a few things' : `the ${bare(j.names[0])}`.slice(0, 30); return j.k === 'take' ? `picking up ${what}`.replace(/^picking up/, 'taking up') : j.s.k === 'workshop' ? `setting ${what} on the workshop shelf` : `setting ${what} down`; };
const stepOf = (j, from) => { const at = j.s.k === 'workshop' ? life.reachFor(W, from) : j.spot ? life.reachFor(j.spot, from) : { x: j.s.x, z: j.s.z }; return { a: 'work', x: at.x, z: at.z, face: j.spot ? { x: j.spot.x, z: j.spot.z } : { x: j.s.x, z: j.s.z }, minutes: 0.5, hold: j.id, act: j.k === 'take' ? 'pick' : 'put', doing: doing(j) }; };
// the way he comes to each: from where he will be after the one before it
const stepsOf = (jobs, from) => { let at = from; return jobs.map((j) => { const q = stepOf(j, at); at = q; return q; }); };
// what is seen in his hands for the piece he is at. What stands on the workshop shelf is seen there till he has it, and one he brings there is in his hands till it stands there
const handsOf = (j, now) => { if (!j || !j.item || (j.k === 'take' && j.s.k === 'workshop')) return null; const p = j.spot || j.s; return { id: j.id, act: j.k === 'take' ? 'pick' : 'put', at: now, x: p.x, z: p.z, ...(p.y ? { y: p.y } : {}), ...(p.up ? { up: p.up } : {}), item: j.item, shows: j.item.id, trip: true, ...(j.s.k === 'workshop' ? { shelf: true } : {}) }; };
const inFront = (queue, steps) => { const q = queue || [], n = q.findIndex((x) => !x.warmup && !x.why && !(x.hold && !isStep(x))), k = n < 0 ? q.length : n; return [...q.slice(0, k), ...steps, ...q.slice(k)].slice(0, 12); };
// a new plan: what was under way goes on, unless he has now said something else about the same thing
export function setOut(sim, m, jobs, now, hands = null, settled = []) {
  const T = m.moves, ids = new Set([...settled, ...jobs.flatMap((j) => j.moves.flatMap((x) => x.ids))]), old = T ? T.jobs.map((j) => ({ ...j, moves: j.moves.filter((x) => !x.ids.some((i) => ids.has(i))) })).filter((j) => j.moves.length) : [];
  const fresh = jobs.map((j, n) => ({ ...j, id: `${MARK}${now.toString(36)}.${n}` })), all = [...old, ...fresh], rest = (sim.queue || []).filter((q) => !isStep(q)); if (!all.length) return { m: T ? { ...m, moves: null } : m, queue: T ? rest : sim.queue, hands: hands && hands.trip ? null : hands };
  const act = ((sim.act || {}).segs || []).map((s) => s.hold), left = all.filter((j) => !act.includes(j.id)); // the one he is at just now is not begun again
  return { m: { ...m, moves: { at: fresh.length ? now : T.at, again: 0, jobs: all } }, queue: inFront(rest, stepsOf(left, life.pose(sim, now))), hands: hands && !hands.trip ? hands : handsOf(all[0], now) };
}
// he takes some of these up to try something with: then he fetches them for that, and not for this as well
export function lessFor(sim, m, ids) {
  if (!m.moves) return { sim, m }; const jobs = m.moves.jobs.filter((j) => j.k !== 'take' || j.carry || !j.moves.every((x) => x.ids.some((i) => ids.includes(i)))); if (jobs.length === m.moves.jobs.length) return { sim, m }; const keep = new Set(jobs.map((j) => j.id));
  return { sim: { ...sim, queue: (sim.queue || []).filter((q) => !isStep(q) || keep.has(q.hold)) }, m: { ...m, moves: jobs.length ? { ...m.moves, jobs } : null, ...(m.hands && m.hands.trip && !keep.has(m.hands.id) ? { hands: null } : {}) } };
}

// ---- and as he does them ----
const PART = { take: 0.85, put: 0.7 }, atIt = (sim, j) => ((sim.act || {}).segs || []).find((s) => s.k === 'do' && s.hold === j.id);
const done = (sim, j, now) => { if ((sim.handled || []).includes(j.id)) return true; const s = atIt(sim, j); return !!s && now >= s.start + (s.end - s.start) * PART[j.k]; };
// when the piece he is at will be done, so that the clock can look again just then (index.js)
export function dueAt(sim, m, now) { const j = m.moves && m.moves.jobs[0], s = j && atIt(sim, j), t = s && s.start + (s.end - s.start) * PART[j.k]; return t && t > now ? t : null; }
function commit(sim, m, j, now) {
  let events = m.events || []; const problems = [], ids = j.moves.flatMap((x) => x.ids), add = (label, kind, text = null) => { events = [...events, { t: now, kind, label, text }].slice(-400); }, here = { x: j.s.x, z: j.s.z }, had = new Set((m.pack || []).map((i) => i.id));
  const C = { sim, next: { ...sim, queue: [] }, m, pack: m.pack || [], out: m.out || [], creations: m.creations || [], packNext: m.packNext || 1, now, over: life.ashore(j.s), problems, add: j.carry ? () => {} : add, inHands: () => {}, workshop: null, here, seedAt: m.moves.at };
  const T = moveThings(C, j.k === 'put' ? j.moves.filter((x) => x.ids.some((i) => had.has(i) || (m.out || []).some((o) => o.id === i && o.place === 'burrow'))) : [], j.k === 'take' ? ids : []); // what he no longer has with him, he cannot set down
  if (j.carry) { const got = T.pack.filter((i) => ids.includes(i.id) && !had.has(i.id)); if (got.length) add(`took up ${listed(got.map((i) => i.name))} at home, to carry over to the workshop`, 'make'); }
  for (const x of problems.slice(0, 2)) events = [...events, { t: now, kind: 'refused', text: x.slice(0, 220) }].slice(-400);
  return { ...T.m, pack: T.pack, out: T.out, creations: T.creations, packNext: T.packNext, ...(T.shelfed ? { workshop: T.shelfed } : {}), events };
}
export function moveStep(sim, m, now) {
  const tidy = (s) => ((s.handled || []).some((h) => !(m.moves && m.moves.jobs.some((j) => j.id === h))) ? { ...s, handled: s.handled.filter((h) => m.moves && m.moves.jobs.some((j) => j.id === h)) } : s);
  if (!m.moves) return { sim: tidy(sim), m: m.hands && m.hands.trip ? { ...m, hands: null } : m };
  while (m.moves && done(sim, m.moves.jobs[0], now)) { const [j, ...jobs] = m.moves.jobs; m = commit(sim, m, j, now); m = { ...m, moves: jobs.length ? { ...m.moves, again: 0, jobs } : null, hands: m.hands && !m.hands.trip ? m.hands : null }; }
  sim = tidy(sim); if (!m.moves) return { sim, m };
  const [j] = m.moves.jobs, under = !!atIt(sim, j) || (sim.queue || []).some((q) => q.hold === j.id);
  if (!under) { // called away, by the cold or a bird or something new to do: it is all where it was, and he goes on with it, but not for ever
    if (now - m.moves.at > LONG || m.moves.again >= AGAIN || life.atSail(sim)) return { sim: { ...sim, queue: (sim.queue || []).filter((q) => !isStep(q)) }, m: { ...m, moves: null, hands: m.hands && m.hands.trip ? null : m.hands } };
    sim = { ...sim, queue: inFront((sim.queue || []).filter((q) => !isStep(q)), stepsOf(m.moves.jobs, life.pose(sim, now))) }; m = { ...m, moves: { ...m.moves, again: m.moves.again + 1 } };
  }
  return { sim, m: m.hands ? m : { ...m, hands: handsOf(j, now) } };
}
// what he is told of it: what is still to come, so that he does not think it done
export function moveLine(m) {
  if (!m.moves) return []; const J = m.moves.jobs, has = (j) => j.moves.some((x) => x.ids.some((i) => (m.pack || []).some((p) => p.id === i)));
  return [`You are in the middle of moving things, and it is not done yet: ${J.map((j) => (j.k === 'take' ? `${listed(j.names)}: you have not got to ${j.names.length > 1 ? 'them' : 'it'} yet` : `${listed(j.names)}: ${has(j) ? 'with you now, on the way' : 'to go'} to ${j.s.k === 'workshop' ? 'the workshop shelf' : j.s.k === 'burrow' ? 'your burrow' : (life.PLACES[j.s.k] || {}).name || 'where you said'}`)).join('; ')}.`];
}
