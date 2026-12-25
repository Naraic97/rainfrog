// He turns out what he has, lays the like things side by side and goes over them with his hands: how each one bends, weighs, smells and looks beside the next.
// It is only ever what a body can tell by handling a thing. What any of it is good for is not said here, or hinted at: that is his to wonder about.
// He does it when he has come by something of a kind that he has not laid beside the others yet, and never by the clock.
import * as life from '../../docs/life.js';
import { fromHands } from './woods.js';
import { isLot, woodsOf, countOf, tied, tieOf } from './sticks.js';
const H = 3600_000, KEEP = 400, cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const WOOD = {
  hazel: 'the straight brown one, with pale specks, gives a good way when he leans on it and comes back straight', oak: 'the dark knobbly one is the heaviest by a long way, and does not give at all, and his claw leaves no mark on it',
  willow: 'the pale one weighs next to nothing, and his claw goes into it and leaves a dent', birch: 'the white one sheds thin curls that are dry and a bit greasy between the toes, and it creaks when it is leaned on',
  pine: 'the reddish one is tacky, and the smell of it stays on his hands', ash: 'the grey one with the black buds is hard to bend, and jumps back when he lets it go', yew: 'the red-brown one is heavy and very smooth inside, and bends slowly', beech: 'the smooth grey one is heavy, and there is not a rough place on it anywhere', lime: 'the one with fat red buds is light and pale inside, and his claw goes into it whichever way he pushes',
  holly: 'the pale hard one is heavy for how thin it is',
};
const all = (m) => { const at = (l, where) => (l || []).filter((i) => i && i.name).map((i) => ({ i, where })), P = life.PLACES.workshop; return [...at(m.pack, 'pack'), ...at((m.workshop || {}).items, 'shelf'), ...at((m.out || []).filter((o) => !o.wild && Math.hypot((o.x ?? 99) - P.x, (o.z ?? 99) - P.z) < 5), 'near')]; };
function sticks(L) {
  const kinds = new Set(), odd = []; let n = 0, bound = false, dry = true;
  for (const { i } of L) { const nm = String(i.name).toLowerCase(); if (isLot(i)) { n += countOf(i); bound = bound || tied(i); for (const w of woodsOf(i) || []) kinds.add(w); } else if (i.wood && /\b(stick|branch|rod|twig|pole)\b/.test(nm)) { n += 1; kinds.add(i.wood); } else if (/\bblack stick\b/.test(nm)) { n += 1; odd.push('black'); } else continue; if (i.wet > 26) dry = false; }
  const ks = [...kinds].filter((k) => WOOD[k]); if (ks.length + odd.length < 2) return null;
  const text = `No two kinds are alike. ${ks.map((k) => cap(WOOD[k])).join('. ')}.${odd.length ? ' The black one from under the mud is soft right through, and marks his hands.' : ''}${dry ? ' They are all dry, and knock together with a clean sound, and not all with the same one.' : ' Some of them are damp, and make a dull sound when they knock together.'}`;
  return { key: `sticks:${[...ks, ...odd].sort().join()}`, what: bound ? 'the sticks in the bundle' : 'the sticks', text };
}
const BINDS = [
  ['cord', (i) => /\b(cord|string|twine)\b/i.test(i.name) && !isLot(i), () => 'the cord is a lot of thin pale threads going round each other, and one of them alone is nothing, and he can pull on all of them together as hard as he likes'],
  ['cord', (i) => isLot(i) && tied(i), (i) => `the ${tieOf(i)} round the sticks is a lot of thin pale threads going round each other, and it goes tight when he pulls and does not get longer`],
  ['fibre', (i) => /\bfib(?:re|er)s?\b/i.test(i.name) && !isLot(i), () => 'the loose fibres are fine and long, and slide over one another, and come apart if he only pulls'],
  ['vine', (i) => /\bvines?\b/i.test(i.name), (i) => `the vine is one thick piece and not many, ${i.wet > 40 ? 'and it is green and bends anywhere' : i.wet > 18 ? 'and it is half dry, so the skin creases where he folds it, and at the broken end there are threads' : 'and it is dry and stiff, and it cracks along the skin where he folds it, and at the broken end there are threads'}`],
  ['leather', (i) => /\bleather\b/i.test(i.name), (i) => `the leather ${i.wet > 40 ? 'is wet and slack, and' : ''} bends any way at all, and gives a little when it is pulled`.replace(/\s+/g, ' ')],
  ['rawhide', (i) => /\b(rawhide|hide)\b/i.test(i.name), (i) => (i.wet > 40 ? 'the hide is slippery and soft, and stretches' : 'the hide is hard as a chip of wood, and rattles')],
  ['grass', (i) => /\bgrass\b/i.test(i.name), () => 'the grass snaps if it is bent sharply'],
];
function binds(L) {
  const got = new Map(); for (const [k, f, say] of BINDS) for (const { i } of L) if (!got.has(k) && f(i)) got.set(k, say(i)); if (got.size < 2) return null;
  return { key: `binds:${[...got.keys()].sort().join()}`, what: 'the long bendy things', text: `${[...got.values()].map(cap).join('. ')}.` };
}
function flint(L) {
  const f = L.filter(({ i }) => /\bflint\b/i.test(i.name) && !/\b(tip|tipped|spear|arrow)\b/i.test(i.name)); if (!f.length) return null; const flakes = f.filter(({ i }) => /\bflake|blade|splinter/i.test(i.name)), chips = f.some(({ i }) => /\bchips?\b/i.test(i.name)), lump = f.some(({ i }) => !/\bflake|blade|splinter|chips?\b/i.test(i.name)), pebble = L.some(({ i }) => /\b(pebbles?|stones?)\b/i.test(i.name) && !/flint/i.test(i.name)), blunt = flakes.some(({ i }) => (i.traits || []).includes('blunt'));
  const s = []; if (flakes.length) s.push(`the ${flakes.length > 1 ? 'flakes are' : 'flake is'} smooth as wet skin on one face, with faint rings in it, like the rings on a puddle`, 'one edge is so thin that the light comes through it, and the back of it is thick and does not bite', ...(blunt ? ['one has little bites out of its edge, and does not catch on his skin any more'] : [])); if (flakes.length > 1) s.push('no two of them are the same shape, and one sits in the hand better than the other');
  if (chips) s.push('the chips are too small to hold, and even so each one has an edge'); if (lump) s.push('the lump is heavy, with a rough white skin, and black and glassy where it is broken'); if (pebble) s.push('beside them the pebbles are dull and round, and have no edge anywhere');
  return { key: `flint:${[flakes.length > 1 ? 'flakes' : flakes.length ? 'flake' : '', chips && 'chips', lump && 'lump', pebble && 'pebble', blunt && 'blunt'].filter(Boolean).join()}`, what: 'the flint', text: `${s.map(cap).join('. ')}.` };
}
// the things that came from who knows where. He goes over those too: cold or warm to the hand, heavy or light, and what they do when they are moved
const ODD = [
  [/\bmusic box\b/i, 'the box is cold, and heavier than a stone that size, and something inside it ticks once when it is tipped. There is a small square hole in the side'], [/\bcompass\b/i, 'the round thing with the crack in it has a thin needle inside that shivers and swings, and always comes to rest the same way round however he turns it'],
  [/\bpocket watch|\bwatch\b/i, 'the round shut thing on the shelf is cold and smooth, and opens like a mussel, and is full of tiny toothed wheels that fit into each other'], [/\bbuttons?\b/i, 'the buttons are all flat and round, and every one has little holes through the middle. Some are shell and cold, and some are wood and not cold'],
  [/\bsnail shell\b/i, 'the snail shell weighs nothing, and the sea is not in it, but a sort of breath is'], [/\bacorn[- ]cup\b/i, 'the acorn-cup stone has a dip in it that the tip of a toe fits'], [/\bflat stone\b/i, 'the flat stones lie still on top of one another and do not rock'], [/\brawhide cap\b/i, 'the stiff cap keeps its shape when he presses it, and booms a little'], [/\bseeds?\b/i, 'the seeds are hard and round and run away when he lets go of them'], [/\bcharcoal\b/i, 'the black piece is so light that it might be a dry leaf, and it leaves itself on everything'],
];
function odds(L) {
  const got = ODD.filter(([re]) => L.some(({ i, where }) => where === 'shelf' && re.test(i.name || ''))); if (got.length < 2) return null;
  return { key: `odds:${got.map(([re]) => re.source.replace(/\W|b/g, '').slice(0, 6)).join()}`, what: 'the odd things off his shelves', text: `${got.map(([, t]) => cap(t)).join('. ')}.` };
}
export function laidOut(m) { const L = all(m); return [sticks(L), binds(L), flint(L), odds(L)].filter(Boolean); }
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
// sitting, listening and strolling can wait: he gets up from them when his hands want something
const IDLE = ['listen', 'wait', 'think', 'amble', 'wander', 'look'];
export function upNow(sim, now, also = []) {
  const segs = (sim.act && sim.act.segs) || [], cur = segs.find((s) => now >= s.start && now < s.end); if (!cur || cur.k !== 'do' || ![...IDLE, ...also].includes(cur.use) || now - cur.start < 60_000) return sim;
  const p = life.pose(sim, now); return { ...sim, act: null, pos: { x: p.x, z: p.z } };
}
// a good while with nothing in his hands: they get restless. It is how it feels, and not what to do about it
export function restless(m, now) { const last = Math.max(0, m.tryAt || 0, ...(m.events || []).slice(-60).filter((e) => e.kind === 'make' && !/^(?:chased|left|set|took|noticed|caught)\b/i.test(e.label || '')).map((e) => e.t)), T = (m.thoughts || []).filter((t) => t.at > last).length; return now - last > 60 * 60_000 && T >= 3 && !((m.warm ?? 60) < 46); }
export function noticeStep(sim, m, now) {
  const N = m.noticed || { keys: [], at: 0 }, P = life.PLACES.workshop, seg = N.hold && sim.act && (sim.act.segs || []).find((s) => s.hold === N.hold), queued = N.hold && (sim.queue || []).some((q) => q.hold === N.hold);
  if (N.hold) {
    if (queued && !seg && (sim.queue || []).findIndex((q) => q.hold === N.hold) <= 1) { const up = upNow(sim, now); if (up !== sim) return { sim: up, m }; }
    if (seg && now >= seg.start + 90_000) {
      const g = laidOut(m).filter((x) => !N.keys.includes(x.key)); if (!g.length) return { sim, m: { ...m, noticed: { ...N, hold: null } } };
      const les = g.map((x) => ({ at: now, by: 'hands', times: 1, text: `laid ${x.what} side by side: ${x.text}` })), old = (l) => g.some((x) => String(l.text).startsWith(`laid ${x.what} side by side:`));
      return { sim, m: { ...fromHands(m, [...new Set(all(m).flatMap(({ i }) => [i.wood, ...(isLot(i) ? woodsOf(i) || [] : [])]).filter(Boolean))], now), nextThinkAt: Math.min(m.nextThinkAt || now, now), noticed: { keys: [...N.keys, ...g.map((x) => x.key)].slice(-40), at: now, hold: null, last: g.map(({ what, text }) => ({ what, text })) }, lessons: [...(m.lessons || []).filter((l) => !old(l)), ...les].slice(-200), events: [...(m.events || []), { t: now, kind: 'found', label: `laid out ${listOf(g.map((x) => x.what))}, and went over them one at a time`, text: g.map((x) => x.text).join(' ') }].slice(-KEEP) } };
    }
    return seg || queued || now - N.since < 40 * 60_000 ? { sim, m } : { sim, m: { ...m, noticed: { ...N, hold: null, at: now - 11 * H } } };
  }
  if ((N.at && now - N.at < 12 * H) || m.pendingTry || m.hands || (m.warm ?? 60) < 46 || life.daylight(now) < 0.4 || !sim.act || sim.act.kind === 'sleep' || (sim.queue || []).some((q) => q.hold) || (sim.needs || {}).belly < 25) return { sim, m };
  const g = laidOut(m).filter((x) => !N.keys.includes(x.key)); if (!g.length) return { sim, m };
  const hold = `n${now.toString(36)}`; return { sim: { ...upNow(sim, now), queue: [{ a: 'go', place: 'workshop' }, { a: 'work', x: P.x, z: P.z, minutes: 5, hold, doing: 'laying his things out side by side' }, ...(sim.queue || [])].slice(0, 8) }, m: { ...m, noticed: { ...N, hold, since: now } } };
}
// what it was like, while it is fresh
export function noticeLines(m, now) {
  const N = m.noticed, itch = restless(m, now) ? ['You have mostly sat, listened, looked and thought for a good long while, and your hands have had nothing in them. They are restless. They want to be at something, and you have plenty lying about to be at it with.'] : []; if (!N || !N.last || now - N.at > 3 * H) return itch;
  return [...itch, `You turned out your things ${now - N.at < 20 * 60_000 ? 'just now' : 'a while ago'}, laid them side by side, and went over them one at a time with your hands:\n${N.last.map((x) => `- ${cap(x.what)}. ${x.text}`).join('\n')}\nThey are yours, and nobody has said anything about them. What you make of them is up to you, but looking at a thing only tells you so much, and your hands are itching to find out the rest.`];
}
