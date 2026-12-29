// The creatures that come by. Each is one particular animal, and it comes back. What passes between it, Mizzle, Quill and the island really happens, out of what is there,
// and is remembered. How well they know each other grows out of that and nothing else.
import { guestLines } from './guest.js';
import { LUMP_NOTE } from './pellets.js';
import * as life from '../../docs/life.js';
import { alight } from './fire.js';
import { isFood, isGift } from './larder.js';
import { owlAt } from '../../docs/owl.js';
import { hasMind, talkLines, mindPublic } from './minds.js';
const H = 3600_000, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v) => Math.max(0, Math.min(100, Math.round(v * 10) / 10));
export const FOLK = {
  snail: { name: 'the snail with the chipped shell', re: /\bsnails?\b/i, about: 'Slow, damp and hard to hurry. There is a pale chip out of the top of its shell.' },
  moth: { name: 'the moth with the torn wing', re: /\bmoths?\b/i, about: 'Comes in the dark and goes to whatever is bright. A piece is gone from its left wing.' },
  robin: { name: 'the robin with one white feather', re: /\brobins?\b/i, about: 'Bold, quick, and sure the whole island is his. One white feather in his wing.' },
  beetle: { name: 'a big black beetle', re: /\bbeetles?\b/i, about: 'Fat, shiny and slow. There is always another one. It has nothing to say, and it is very good to eat.' },
  mouse: { name: 'the mouse with the nicked ear', re: /\bmouse|mice\b/i, about: 'Never still, and never far from something to get under. A nick out of one ear.' },
  toad: { name: 'the toad with the yellow stripe', re: /\btoads?\b/i, about: 'Old, heavy and in no hurry at all. A yellow line runs down its back.' },
  crab: { name: 'the crab with the furry claws', re: /\bcrabs?\b/i, about: 'Hardly ever seen, and always by itself. Broad and greenish, with a brush of dark fur round each claw, and one claw bigger than the other. It walks up out of the water sideways, stays a little, and goes.' },
  turtle: { name: 'the turtle with the ridged back', re: /\bturtles?\b/i, about: 'Enormous, dark and slow, with pale spots all over and long ridges down a back like wet leather. There is a pink mark on the top of its head. It belongs to the open sea, and almost never comes out of it.' },
  terrapin: { name: 'the terrapin with the notched shell', re: /\bterrapins?\b/i, about: 'Low and dark, flecked with yellow, with a stripy neck longer than anybody expects and a notch in the edge of its shell. It lives down in the pond mud and only comes up for a really sunny day, so it is hardly ever met.' },
  hare: { name: 'the hare with the torn ear', re: /\bhares?\b/i, about: 'Lives high up on the mountain and is hardly ever there to be seen. It turns white for the winter and brown for the summer, all but the black tips of its ears, and there is a piece out of the left one. It sits so still that it is taken for a stone, and then it is gone.' },
  stranger: { name: 'the round one with the pale brow', re: /\b(?:round one|pale brow)\b/i, about: 'Another rain frog. It lives by itself on the far side of the sea, in a hole under the tall canes, and never crosses the water. Dark and round, with a pale mark over the brow. On a rare still night its call carries all the way over.' },
  owl: { name: 'the owl with the pale face', re: /\bowls?\b/i, about: 'Comes some nights without a sound, sits in a tree, and turns its whole head to look. It hunts mice.' },
};
const FOOD = /\b(berr\w+|nuts?|acorns?|seeds?|grains?|bread|crumbs?|hazel)\b/i, first = (n) => String(n || '').replace(/^the /, '');
// what the mouse will take in a swap: plain food that he left lying. Never a gift, and nothing that only has the name of a food in its own name, like a flask of berry mead
const NOT_FOOD = /\b(flasks?|bottles?|jars?|jugs?|cups?|pots?|bowls?|baskets?|gourds?|cloths?|drums?|sticks?|stained|painted|paint|ink|dye|juice|wine|mead|beer|cider|string|necklace)\b/i;
export const swappable = (o) => !!o && !o.made && !o.art && !o.gone && FOOD.test(o.name || '') && !NOT_FOOD.test(o.name) && (isFood(o) || /\b(bread|crumbs?)\b/i.test(o.name)) && !isGift(o);
// when: what has to be so. do: what happens { say, bond, quill, m }. near: he is close enough for it to be about him
const dots = (color, n, size) => ({ v: 1, parts: Array.from({ length: n }, (_, i) => ({ shape: 'sphere', size: [size, size * 0.8, size * 1.2], pos: [Math.cos(i * 2.1) * 0.08 * (n > 1), size * 0.4, Math.sin(i * 2.1) * 0.08 * (n > 1)], color })) });
const ACTS = {
  snail: [
    { id: 'foot', when: (c) => c.d < 2.2, go: () => ({ say: 'went over his foot as if it were a stone, and left a shining line on it', bond: 5 }) },
    { id: 'horns', when: (c) => c.d < 4, go: () => ({ say: 'drew in its horns when he moved, had a think, and put them out again one at a time', bond: 2 }) },
    { id: 'leaf', when: (c) => c.plant, go: (c) => ({ say: `ate a neat round hole in a leaf of ${c.plant.name || 'the plant'}`, bond: 0, m: { creations: c.m.creations.map((x) => (x === c.plant ? { ...x, bitten: (x.bitten || 0) + 1 } : x)) } }) },
    { id: 'quill', when: (c) => c.dq < 6, go: () => ({ say: 'shut itself up when Quill came by. Quill turned it over, sniffed, and turned it back', bond: 0, quill: -2 }) },
    { id: 'rain', when: (c) => c.wet, go: () => ({ say: 'came right out in the rain with all its horns up, longer than it has any business being', bond: 1 }) },
  ],
  moth: [
    { id: 'fire', when: (c) => c.fire, go: () => ({ say: 'went round and round the fire until he waved it off with a leaf', bond: 5 }) },
    { id: 'head', when: (c) => c.d < 2.6, go: () => ({ say: 'sat on his head for a while with its wings flat. He kept quite still', bond: 7 }) },
    { id: 'window', when: (c) => c.night, go: () => ({ say: 'beat against the lit window of the cafe, softly, and could not be told', bond: 0 }) },
    { id: 'quill', when: (c) => c.dq < 6, go: () => ({ say: 'flew into Quill\'s face. He sneezed and it was in the next field', bond: 0, quill: -3 }) },
  ],
  robin: [
    { id: 'worm', when: (c) => c.dig, go: () => ({ say: 'followed him while he dug, and had the worm out before he had seen it', bond: 6 }) },
    { id: 'song', when: (c) => c.dusk, go: () => ({ say: 'sang from as high as it could get, thin and clear, until it was answered', bond: 3 }) },
    { id: 'seed', when: (c) => c.lying < 8, go: (c) => ({ say: 'dropped something small and hard and did not come back for it', bond: 3, lie: { of: 'robinseed', crop: 'elder', model: dots('#4a2028', 3, 0.07), name: 'three small hard seeds', note: 'Dark red and hard, with a bit of dried berry still on them. A bird has been at them.' } }) },
    { id: 'close', when: (c) => c.d < 2.6, go: () => ({ say: 'came within a hand of him, looked at him with one eye and then the other, and stayed', bond: 6 }) },
    { id: 'quill', when: (c) => c.dq < 7, go: () => ({ say: 'shouted at Quill for walking past', bond: 0, quill: -4 }) },
  ],
  beetle: [ // a beetle is a beetle: if he is near one and not full, that is that
    { id: 'eaten', when: (c) => c.d < 5 && c.belly < 88 && c.awake, go: () => ({ say: 'came a little too close, and he had it with one flick of his tongue. It crunched', bond: 0, belly: 14 }) },
    { id: 'crumb', when: (c) => c.d >= 5, go: () => ({ say: 'pushed a crumb of earth twice its own size up a slope, backwards, and it rolled down again', bond: 0 }) },
    { id: 'quill', when: (c) => c.dq < 6, go: () => ({ say: 'went under a stone a moment before Quill got there', bond: 0, quill: 3 }) },
  ],
  mouse: [
    { id: 'trade', when: (c) => c.food && c.lying < 8, go: (c) => ({ say: `took ${c.food.name} that he had left out, and left something in the place of it`, bond: 5, m: { out: c.m.out.filter((x) => x !== c.food) }, lie: { of: 'mousegift', ...((c.m.folk || {}).mouse && (c.m.folk.mouse.visits % 2) ? { crop: 'apple', model: dots('#5a3018', 2, 0.09), name: 'two shiny brown pips', note: 'Smooth and pointed at one end, like very small drops. Something has been eaten away from round them.' } : { model: dots('#e6e2d8', 1, 0.2), name: 'a smooth white pebble', note: 'Very round, and about as big as a mouse could manage.' }), at: { x: c.food.x, z: c.food.z } } }) },
    { id: 'wash', when: (c) => c.d < 4, go: () => ({ say: 'washed its face three times and looked at him between each', bond: 4 }) },
    { id: 'grass', when: (c) => c.d < 7, go: () => ({ say: 'ran up a grass stem, which bent slowly over and set it down again', bond: 1 }) },
    { id: 'beside', when: (c) => c.bond >= 25 && c.d < 4, go: () => ({ say: 'sat down right next to him, and did not once look round for the way out', bond: 5 }) },
    { id: 'nut', when: (c) => c.bond >= 50 && c.d < 6 && c.lying < 8, go: () => ({ say: 'rolled a whole nut up to him with its nose, and would not take anything for it', bond: 4, lie: { of: 'mousenut', model: dots('#8a5a2c', 1, 0.16), name: 'a whole hazelnut', note: 'Round and brown and heavy for its size. There are two tiny tooth marks near the top, and it has not been opened.' } }) },
    { id: 'doze', when: (c) => c.bond >= 78 && c.d < 3.5, go: () => ({ say: 'fell asleep against his side with one paw on his foot', bond: 3 }) },
    { id: 'quill', when: (c) => c.dq < 6, go: () => ({ say: 'and Quill met nose to nose and both pretended they had not', bond: 0, quill: 4 }) },
  ],
  crab: [
    { id: 'claw', when: (c) => c.d < 4, go: () => ({ say: 'held one big furry claw up at him, and after a while put it down again', bond: 4 }) },
    { id: 'round', when: (c) => c.d < 5, go: () => ({ say: 'went all the way round him without once turning to face where it was going', bond: 3 }) },
    { id: 'rain', when: (c) => c.wet && c.d < 7, go: () => ({ say: 'blew small bubbles in the rain and did not seem to mind who saw', bond: 3 }) },
  ],
  turtle: [
    { id: 'breath', when: (c) => c.d < 7, go: () => ({ say: 'let out one long breath, as if it had been holding it since the last island', bond: 4 }) },
    { id: 'tears', when: (c) => c.d < 4, go: () => ({ say: 'had thick clear tears running down from its eyes, and did not seem to be sad', bond: 4 }) },
    { id: 'look', when: (c) => c.d < 4, go: () => ({ say: 'turned its whole great head to look at him, and went on looking for a long time', bond: 6 }) },
    { id: 'fell', when: (c) => c.d < 5 && c.lying < 9, go: () => ({ say: 'shook itself, and something that had been caught behind its neck for a very long way fell off on the sand', bond: 4, lie: { of: 'pumice', name: 'a pale grey stone full of tiny holes', note: 'It weighs next to nothing, and one side of it is worn to the shape of somebody\'s neck. No stone here is like it.', model: { v: 1, parts: [{ shape: 'sphere', size: [0.3, 0.18, 0.26], pos: [0, 0.09, 0], color: '#a9a8a2' }, ...Array.from({ length: 9 }, (_, i) => ({ shape: 'sphere', size: [0.03, 0.025, 0.03], pos: [Math.cos(i * 2.4) * 0.1, 0.155 - (i % 3) * 0.015, Math.sin(i * 2.4) * 0.085], color: '#77766f' }))] } } }) },
    { id: 'sand', when: (c) => c.d < 7, go: () => ({ say: 'threw a flipperful of sand over its own back and then lay still', bond: 2 }) },
  ],
  hare: [
    { id: 'nose', when: (c) => c.d < 6, go: () => ({ say: 'did not move at all, except for its nose', bond: 3 }) },
    { id: 'ear', when: (c) => c.d < 6, go: () => ({ say: 'turned one long ear toward him and kept the other on something else', bond: 3 }) },
    { id: 'foot', when: (c) => c.d < 7, go: () => ({ say: 'licked one enormous back foot, slowly, from the heel to the toes', bond: 2 }) },
  ],
  terrapin: [
    { id: 'sun', when: (c) => c.d < 6, go: () => ({ say: 'stretched its neck and all four legs out to the sun as far as they would go, and shut its eyes', bond: 3 }) },
    { id: 'round', when: (c) => c.d < 6, go: () => ({ say: 'shuffled round a very little, and then lay still until the shadow of a stem had come up to its foot, and shuffled round again', bond: 3 }) },
    { id: 'warm', when: (c) => c.d < 3, go: (c) => ({ say: 'moved over. The ground where it had been lying was as warm as a hand, and he sat on it', bond: 6, m: { warm: Math.min(100, (c.m.warm ?? 70) + 8) } }) },
    { id: 'quill', when: (c) => c.dq < 6, go: () => ({ say: 'shut every door it had when Quill came by, and Quill said it was no way to treat a neighbour', bond: 0, quill: 1 }) },
  ],
  stranger: [
    { id: 'puff', when: (c) => c.bond < 25 && c.d < 5, go: () => ({ say: 'blew itself up as round as it would go, and when nothing came of that, let the air out again slowly', bond: 3 }) },
    { id: 'sit', when: (c) => c.d < 5, go: () => ({ say: 'sat down when he sat down, and got up when he got up, and sat down again', bond: 6 }) },
    { id: 'dig', when: (c) => c.d < 6, go: () => ({ say: 'went down backwards into the ground until only its eyes were left, looked at him, and came up again', bond: 4 }) },
    { id: 'call', when: (c) => c.d < 7, go: () => ({ say: 'called, three short ones, and then kept quite still, listening to them come back off the rock', bond: 4 }) },
    { id: 'fruit', when: (c) => c.d < 6 && c.awake, go: () => ({ say: 'pushed half of a knobbly orange fruit over to him with its nose, and ate the other half', bond: 5, belly: 8 }) },
    { id: 'rain', when: (c) => c.wet && c.d < 7, go: () => ({ say: 'laid its belly flat on the wet ground and shut its eyes', bond: 4 }) },
    { id: 'foot', when: (c) => c.bond >= 25 && c.d < 4, go: () => ({ say: 'put its foot down next to his foot, and looked from the one to the other', bond: 6 }) },
    { id: 'doze', when: (c) => c.bond >= 60 && c.d < 4, go: () => ({ say: 'went to sleep with its back against his', bond: 4 }) },
  ],
  toad: [
    { id: 'stare', when: (c) => c.d < 3, go: () => ({ say: 'sat down opposite him for a long time. Neither of them gave way', bond: 7 }) },
    { id: 'rain', when: (c) => c.wet && c.d < 7, go: () => ({ say: 'sat out in the rain with him, and shut its eyes', bond: 6 }) },
    { id: 'fly', when: (c) => c.bond < 50 && c.d < 5, go: () => ({ say: 'took the very fly he had been looking at', bond: 0 }) },
    { id: 'beside', when: (c) => c.bond >= 25 && c.d < 3.5, go: () => ({ say: 'came and sat down beside him this time, and not opposite', bond: 5 }) },
    { id: 'leftfly', when: (c) => c.bond >= 50 && c.d < 5, go: () => ({ say: 'looked at a fat fly, and looked at him, and left it for him', bond: 4 }) },
    { id: 'doze', when: (c) => c.bond >= 78 && c.d < 3.5, go: () => ({ say: 'shut its eyes next to him and breathed very slowly, and was in no hurry to go', bond: 3 }) },
    { id: 'call', when: (c) => c.called, go: () => ({ say: 'answered his call, a good deal lower and after a long think', bond: 8 }) },
    { id: 'quill', when: (c) => c.dq < 6, go: () => ({ say: 'swelled up to twice its size at Quill, who said it did not taste of anything good and he should know', bond: 0, quill: 2 }) },
  ],
};
const none = () => ({ visits: 0, bond: 0, quill: 0, moments: [], acts: 0 });
export function folkStep(sim, m, now, rnd = Math.random, keep = 400, v = life.visitorAt(now, sim.seed || 1337)) {
  if (!v || !ACTS[v.kind]) return m; const F = FOLK[v.kind], all = m.folk || {}; let r = all[v.kind] || none(), out = m, events = m.events;
  const p = life.pose(sim, now), at = life.clearSpot({ x: v.x, z: v.z }), d = p.sleeping ? 99 : d2(p, at), seen = d < 6; const moment = (text, bond, quill = 0) => { r = { ...r, bond: clamp(r.bond + bond), quill: Math.max(-50, Math.min(50, (r.quill || 0) + quill)), moments: [...r.moments, { at: now, text, seen }].slice(-12) }; };
  if (r.lastId !== v.id) { r = { ...r, lastId: v.id, last: now, first: r.first || now, visits: r.visits + 1, acts: 0, actAt: now, did: [] }; out = { ...out, folk: { ...all, [v.kind]: r } }; return out; }
  // he went over and said hello
  const g = sim.act && (sim.act.segs || []).find((s) => s.use === 'greet' && s.visitor === v.id && now >= s.start + 30_000); if (g && r.greeted !== v.id && !hasMind(v.kind)) { r = { ...r, greeted: v.id }; moment('was said hello to', 5); return { ...out, folk: { ...all, [v.kind]: r } }; }
  const dt = Math.min(0.5, (now - (r.actAt || now)) / H); if (r.acts >= 3 || now - (r.actAt || 0) < 8 * 60_000 || rnd() > 0.09) return m;
  const q = life.quillAt(now, sim.seed || 1337, sim.qctx || {}), w = m.weather || {}, last = (m.tries || []).at(-1), light = life.daylight(now), near = (l, k) => (l || []).filter((x) => Number.isFinite(x.x) && d2(x, at) < k), c = { m, d, bond: r.bond || 0, dq: q.asleep ? 99 : d2(q, at), wet: ['rain', 'drizzle', 'storm'].includes(w.kind), night: light < 0.35, dusk: light > 0.2 && light < 0.8, belly: (sim.needs || {}).belly, awake: !p.sleeping, lying: (m.lying || []).length,
    fire: near(m.fires, 9).some((f) => alight(f) && d2(f, p) < 6), plant: near(m.creations, 7).find((x) => x.kind === 'plant' && (x.at || 0) < now), food: near(m.out, 9).find(swappable), dig: p.mode === 'dig' || (last && now - last.at < 20 * 60_000 && /\bdig|dug\b/i.test(last.intent || '')), called: m.events.slice(-12).some((e) => now - e.t < 40 * 60_000 && /\b(called|croak|peep)/i.test(e.label || '')) };
  const can = ACTS[v.kind].filter((a) => !(r.did || []).includes(a.id) && a.when(c)); if (!can.length) return dt > 0.4 ? { ...m, folk: { ...all, [v.kind]: { ...r, actAt: now } } } : m;
  const a = can[Math.min(can.length - 1, Math.floor(rnd() * can.length))], x = a.go(c); moment(x.say, seen ? x.bond : 0, x.quill || 0); r = { ...r, acts: r.acts + 1, actAt: now, did: [...(r.did || []), a.id] };
  if (x.m) out = { ...out, ...x.m }; if (x.belly) out = { ...out, fed: (out.fed || 0) + x.belly };
  if (x.lie && out.hap) { const { at: spot, ...it } = x.lie, s = spot || at; out = { ...out, hap: { ...out.hap, n: out.hap.n + 1 }, lying: [...(out.lying || []), { id: `w${out.hap.n}`, ...it, at: now, uses: 0, goneAt: now + 72 * H, x: Math.round((s.x + 0.4) * 100) / 100, z: Math.round((s.z + 0.3) * 100) / 100, place: Object.keys(life.PLACES).filter((id) => !life.PLACES[id].wild && !['cafe', 'nook'].includes(id)).sort((i, j) => d2(life.PLACES[i], s) - d2(life.PLACES[j], s))[0] }] }; }
  if (seen) events = [...events, { t: now, kind: 'folk', label: `${F.name} ${x.say}`, text: null }].slice(-keep);
  return { ...out, events, folk: { ...all, [v.kind]: r } };
}
// the owl keeps to its tree. Mice go under things when it comes, Quill stands like a stone, and there is something under the branch in the morning
export function owlStep(sim, m, now, rnd = Math.random, keep = 400) {
  const o = owlAt(now, sim.seed || 1337, m.trees || {}); if (!o || !o.perched) return m; const all = m.folk || {}, p = life.pose(sim, now), d = p.sleeping || life.inHome(p) ? 99 : d2(p, o); let r = all.owl || none(), out = m; const at = { x: o.x, z: o.z };
  const put = (text, seen, bond = 0, quill = 0) => { r = { ...r, bond: clamp(r.bond + bond), quill: Math.max(-50, Math.min(50, (r.quill || 0) + quill)), moments: [...r.moments, { at: now, text, seen }].slice(-12) }; }, tell = (label) => { out = { ...out, events: [...out.events, { t: now, kind: 'folk', label, text: null }].slice(-keep) }; }, once = (id) => { if ((r.did || []).includes(id)) return false; r = { ...r, did: [...(r.did || []), id] }; return true; };
  if (r.lastId !== o.id) r = { ...r, lastId: o.id, last: now, first: r.first || now, visits: r.visits + 1, did: [] };
  if (d < 9 && once('seen')) { put('sat on a branch over him and turned its whole head to look at him, and did not blink', true, 5); tell(r.moments.filter((x) => x.seen).length > 1 ? 'saw the owl on its branch, looking at him' : 'saw a big pale bird sitting quite still in a tree, looking straight at him'); }
  const q = m.quill && life.quillAt(now, sim.seed || 1337, sim.qctx || {}); if (q && !q.asleep && !['guest', 'call'].includes(q.doing) && d2(q, o) < 8 && once('quill')) { put('looked at Quill for a long time. Quill looked at a leaf', d < 9, 0, -6); out = { ...out, quill: { ...out.quill, doing: null, did: [...(out.quill.did || []), { at: now, kind: 'owl', where: 'wood', what: 'standing quite still under a tree', came: 'An owl. It looked at him for a long time and he looked at a leaf.' }].slice(-10), lastThinkAt: 0 } }; }
  const v = life.visitorAt(now, sim.seed || 1337); if (v && v.kind === 'mouse' && now - o.start > 4 * 60_000 && once('mouse')) { put('dropped out of the tree without a sound. The mouse was quicker', d < 9); if (d < 9) tell('the owl dropped out of its tree without a sound, and the mouse was quicker'); const M = all.mouse || none(); out = { ...out, folk: { ...(out.folk || {}), mouse: { ...M, moments: [...M.moments, { at: now, text: 'was under a root before the owl touched the ground', seen: d < 9 }].slice(-12) } } }; }
  if (o.end - now < 6 * 60_000 && out.hap && (out.lying || []).length < 9 && once('lump')) { put('left something grey under its branch', false); const s = life.clearSpot({ x: at.x * 0.94, z: at.z * 0.94 }); out = { ...out, hap: { ...out.hap, n: out.hap.n + 1 }, lying: [...(out.lying || []), { id: `w${out.hap.n}`, of: 'owl-lump', name: 'a dry grey felty lump', note: LUMP_NOTE, model: dots('#8d8a83', 1, 0.26), at: now, uses: 0, goneAt: now + 160 * H, x: Math.round(s.x * 100) / 100, z: Math.round(s.z * 100) / 100, place: Object.keys(life.PLACES).filter((id) => !life.PLACES[id].wild && !['cafe', 'nook'].includes(id)).sort((i, j) => d2(life.PLACES[i], s) - d2(life.PLACES[j], s))[0] }] }; }
  return { ...out, folk: { ...(out.folk || all), owl: r } };
}
export function owlLines(sim, m, now) { const o = owlAt(now, sim.seed || 1337, m.trees || {}), p = life.pose(sim, now); if (!o || !o.perched || p.sleeping) return []; const d = d2(p, o), was = ((m.folk || {}).owl || {}).visits || 0; if (d < 9 && !life.inHome(p)) return [`An owl is sitting in a tree close by, quite still, looking at you.${was > 1 ? ' You have seen it here before.' : ''}`]; return d < 26 ? ['Somewhere in the trees an owl is calling: one long low note, a wait, and then a shaking one.'] : []; }
// what each of them has said about it, in their own words, picked out of what they think and say
export function hearsay(sim, m, now) {
  let folk = m.folk; if (!folk) return m; const T = (m.thoughts || []).at(-1), Q = m.quill || {}, QT = (Q.thoughts || []).at(-1), line = (t, re) => { const s = (String(t || '').match(/[^.!?]+[.!?]+/g) || []).map((x) => x.trim()).find((x) => re.test(x)); return s && s.length < 220 ? s : null; };
  for (const k of Object.keys(folk)) { const re = FOLK[k] && FOLK[k].re, r = folk[k]; if (!re) continue; const a = T && T.at > ((r.said || {}).at || 0) && line(T.text, re), b = QT && QT.at > ((r.quillSaid || {}).at || 0) && line(QT.text, re); if (a || b) folk = { ...folk, [k]: { ...r, ...(a ? { said: { at: T.at, text: a } } : {}), ...(b ? { quillSaid: { at: QT.at, text: b } } : {}) } }; }
  return folk === m.folk ? m : { ...m, folk };
}
export const knows = (b, n) => (n < 1 ? 'not met' : b < 8 ? 'a stranger' : b < 25 ? 'seen about' : b < 50 ? 'a familiar face' : b < 78 ? 'easy company' : 'an old friend');
export const quillOn = (v) => (v <= -12 ? 'cannot stand it' : v < -3 ? 'finds it a nuisance' : v <= 3 ? 'has no opinion yet' : v < 14 ? 'puts up with it' : 'would not say so, but likes it');
// what he can see of it now, and what he remembers. Nothing about bonds or numbers
export function folkLines(sim, m, now) {
  const v = life.callerAt(sim, now), F = v && FOLK[v.kind], p = life.pose(sim, now);
  if (p.sleeping) return [];
  const q = life.quillHere({ ...sim, pos: p }, now), close = q ? [`Right now Quill is ${d2(p, q) < 3 ? 'right beside you' : 'nearby'}, ${q.doing === 'guest' ? 'getting warm' : q.label || 'going about his own business'}. This is where he is now, not where a note or an older thought may have placed him. ${!v || v.kind === 'hedgehog' ? 'You can say hello with greet if he is free, or just let him go about his business.' : 'He has his own things to do.'} If you meant to go elsewhere just to find him, you need not make that journey.`] : [];
  close.push(...guestLines(sim, m, now)); if (!F) return [...close, ...talkLines(m, now)]; const at = life.clearSpot({ x: v.x, z: v.z }), d = d2(p, at); if (d > 11) return [...close, ...talkLines(m, now)]; const r = (m.folk || {})[v.kind] || none(), was = r.moments.filter((x) => x.seen && x.text !== 'was said hello to').slice(-2);
  return [`${F.name[0].toUpperCase()}${F.name.slice(1)} is about, ${d < 3 ? 'right by you' : d < 7 ? 'not far off' : 'over there'}. ${r.visits > 1 ? `It has come by ${r.visits} times that you know of.` : 'You have not seen it before.'}${r.bond >= 78 ? ' It is an old friend.' : r.bond >= 50 ? ' You are easy with each other.' : r.bond >= 25 ? ' It knows you by now, and does not make for cover when you move.' : ''}${was.length ? ` You remember that it ${was.map((x) => x.text).join(', and that it ')}.` : ''}${hasMind(v.kind) ? ` It has a mind of its own, and it talks if somebody goes over to it. To go over and say hello, put greet in your plan. It will be gone ${v.odd ? 'in a very little while' : 'within the hour'}.` : ''}`, ...close, ...talkLines(m, now)];
}
// The one who lives over the sea is not spoken of here until he has met it
export function folkPublic(sim, m, now) {
  const v = life.visitorAt(now, (sim && sim.seed) || 1337), w = life.strayAt(sim, now); return Object.keys(FOLK).filter((k) => !['stranger', 'hare'].includes(k) || ((m.folk || {})[k] || none()).visits || (w && w.kind === k)).map((k) => { const r = (m.folk || {})[k] || none(); return { kind: k, name: first(FOLK[k].name), about: FOLK[k].about, visits: r.visits, bond: Math.round(r.bond), stage: knows(r.bond, r.visits), quill: r.visits ? quillOn(r.quill || 0) : null, first: r.first || null, last: r.last || null, here: k === 'owl' ? !!owlAt(now, (sim && sim.seed) || 1337, m.trees || {}) : !!((v && v.kind === k) || (w && w.kind === k)), moments: r.moments.slice(-6).reverse().map(({ at, text, seen }) => ({ at, text, seen })), said: r.said || null, quillSaid: r.quillSaid || null, ...mindPublic(r, k, now) }; });
}
