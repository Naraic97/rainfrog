// What Quill does with himself. He picks one thing at a time from what a hedgehog could really do just then; his body goes and does it, the
// island decides what comes of it, and that is what he has to think and talk about. A plan he cannot carry out is dropped.
import { dropAt } from './happenings.js';
import { COUNTED, countUp, toCount, settleCount } from './counts.js';
import { work } from './quillhome.js';
import * as life from '../../docs/life.js';
const MIN = 60_000, H = 3600_000;
const pick = (l, r) => l[Math.floor(r() * l.length)];
// where his rounds take him. He knows all of it: he was walking it before there was a frog here
const ROUNDS = { hedge: null, log: 'the old log', pond: 'the edge of the pond', hill: 'the hill', bugpatch: 'the long grass', berrybush: 'the thorn bush', wood: 'the trees', marsh: 'the wet ground', shore: 'the stones by the big water' };
export const DEEDS = {
  hunt: { say: 'hunting beetles and slugs', mode: 'forage', min: 9, at: ['log', 'bugpatch', 'wood', 'berrybush', 'hedge'], what: 'hunt for beetles, slugs and worms',
    came: (c, r) => c.frost ? pick(['The ground was too hard. One beetle, and it was mostly legs.', 'Nothing moving. Licked frost off a leaf and went without.'], r) : c.wet ? pick(['Slugs everywhere. Ate until lying down was the only thing left to do.', 'Nine worms, one of them longer than himself, and it did not want to come.'], r) : pick(['Four beetles, crunchy, and a slug that tasted of nettles.', 'Heard a beetle under the bark for ages. It heard him too. It won.', 'Six woodlice. They roll up as well, and it does them no good.'], r), fat: (c) => (c.frost ? 1 : c.wet ? 7 : 4) },
  follow: { say: 'following a smell', mode: 'sniff', min: 11, at: ['wood', 'marsh', 'shore', 'hill', 'hedge', 'log'], what: 'follow a smell and see where it goes',
    came: (c, r) => pick(['It was fox, and fresh, and it went straight across his own path as if the path were nobody\'s.', 'It went round a tree three times and stopped. Whoever it was either flew or is still up there.', 'It ended at a hole that breathes warm air. He put his nose in and something breathed back.', 'It was his own, from two nights ago. He had forgotten going that way.', 'Another hedgehog, not from here, with a bad foot. It had slept in his second-best place.', 'It went into the water and did not come out on the other side.'], r) },
  nest: { say: 'dragging leaves home', mode: 'forage', min: 12, at: ['wood', 'hedge', 'log'], what: 'fetch dry leaves for your nest and pack them in',
    came: (c, r) => c.wet ? 'The leaves were sodden and he brought them anyway, and now that side is worse.' : pick(['Eleven mouthfuls. It is thicker on the windy side now and it holds its shape when he turns round in it.', 'Good crisp ones. They make a noise like somebody coming, which he does not care for at night.'], r), den: (c) => (c.wet ? 0 : 1) },
  home: { say: 'working on his home', mode: 'forage', min: 14, at: ['den'], what: 'do something to your home, whatever you would like it to have (say what under HOME)', home: true, came: () => '' },
  dig: { say: 'digging', mode: 'forage', min: 10, at: ['hill', 'berrybush', 'log', 'hedge'], what: 'dig a hole, for no reason you could give',
    came: (c, r) => pick(['A foot down there is a different colour of earth and it smells of nothing at all.', 'Roots, then a stone too big to be anybody\'s, then more roots. Left it open. Somebody may fall in.', 'Found an old bone, dry as a stick, with something else\'s teeth marks on it.', 'Found the hole he dug last time. It has a spider in it who would not discuss it.'], r) },
  count: { say: 'going round counting things', mode: 'sniff', min: 8, at: ['hedge', 'log', 'pond', 'bugpatch'], what: 'go round and count something, to see if it is the same as before',
    count: true, came: () => '' }, // what he counts is really there: see counts.js
  swim: { say: 'swimming, badly, on purpose', mode: 'sniff', min: 6, at: ['pond', 'marsh'], what: 'go for a swim', when: (c) => !c.frost,
    came: (c, r) => pick(['Across and back. Nobody saw, which was the idea.', 'It was colder than it looked and he said a word his mother used.', 'A thing with a great many legs swam alongside for a while and then thought better of it.'], r) },
  froth: { say: 'frothing and licking his own spines', mode: 'sit', min: 5, at: ['berrybush', 'log', 'wood', 'marsh'], what: 'put your nose right into something that smells new and strong',
    came: (c, r) => pick(['It was fox dung, and it was magnificent. He wore it for the rest of the night.', 'Crushed mint and something rotten under it. Came to himself with his back leg over his head and no idea how long it had been.', 'A mushroom he did not know. He did not eat it. He only wore a bit.'], r) },
  watch: { say: 'sitting under a bush, watching something', mode: 'sit', min: 10, at: ['hill', 'pond', 'hedge', 'wood'], what: 'sit quite still somewhere and watch what goes on when nobody is there',
    came: (c, r) => pick(['Two mice moved a whole pile of seeds from one hole to another and then moved it back.', 'Nothing came. The nothing had a good many small noises in it.', 'A moth walked up a stem, fell off, and did it again until he had to leave.'], r) },
  search: { say: 'nosing about for something worth having', mode: 'forage', min: 12, at: ['shore', 'wood', 'hill', 'marsh', 'log'], what: 'look for something worth keeping', find: true,
    came: (c, r) => 'Nothing worth carrying.' },
  warm: { say: 'sitting by the frog\'s fire, not too near', mode: 'sit', min: 12, at: ['fire'], what: 'go and sit by that hot bright thing of the frog\'s', when: (c) => !!c.fire, came: (c, r) => pick(['Warm on one side only. Turned round. Warm on the other. It ate a stick and spat.', 'A spark landed on his spines and thought about it. He moved back a step, and then half of it forward again.', 'It smells like the end of the world and it is the most comfortable he has been since summer.'], r) },
  doze: { say: 'dozing in his den with one ear up', mode: 'sleep', min: 25, at: ['den'], what: 'go back to your nest and doze', when: (c) => c.day,
    came: (c, r) => pick(['Slept badly. Somebody was singing, and it was a wren, and it was about nothing.', 'Slept well until the light found the gap.'], r) },
  sort: { say: 'putting his things in order', mode: 'sit', min: 7, at: ['den'], what: 'go home and put the things you keep in order', when: (c) => c.things > 1,
    came: (c, r) => pick(['Smallest to largest. Then by smell. By smell is right.', 'One of them has moved and he did not move it.'], r) },
  bring: { say: 'carrying something over to the frog', mode: 'forage', min: 8, at: ['shrine'], what: 'take one of the things you keep to the frog and leave it for him', when: (c) => c.things > 0 && c.sinceGift > 20, give: true,
    came: (c, r) => 'Left it and went before anybody could make a thing of it.' },
};
// what may turn up when he really looks, by where he is looking
const TROVE = { shore: [['a stone with a hole right through it', 'You can look through it, or put a paw in.'], ['a curl of dry black weed', 'It rattles. There are hard little cases on the ends.'], ['a bit of something clear and green', 'Smooth all over, like ice that has forgotten how to melt.']], wood: [['an owl\'s leavings, dry', 'A grey felty lump with tiny bones packed in it, all in order.'], ['a jay\'s blue feather', 'Striped blue and black, very small, much brighter than it needs to be.'], ['a hollow nut with a neat round hole', 'Somebody with good teeth has been in it.'], ['a sheet of birch bark', 'White, thin and papery. It curls up again when you let it go.']], hill: [['a chewed bit of antler', 'Hard as stone, with a point left on it.'], ['a stone shaped like a heart', 'Or like a potato. It depends which way it is held.']], marsh: [['a clump of white marsh fluff', 'So light it goes off if you breathe.'], ['a black stick from under the mud', 'It has been down there so long it has gone hard as horn.']], log: [['a beetle\'s wing case', 'Green and gold and purple when it is tipped.'], ['a rubbery ear of fungus', 'Cold and soft, and shaped exactly like an ear.']] };
const cond = (sim, m, q, now) => { const w = sim.weather || {}; return { frost: Number(w.tempC) < 0, wet: ['rain', 'drizzle', 'storm'].includes(w.kind) || ((m.hap && m.hap.wet) || 0) > 3, day: life.daylight(now) > 0.6, fire: sim.fireAt && !['rain', 'storm'].includes(w.kind), things: (q.things || []).length, sinceGift: (now - (q.gaveAt || 0)) / H }; };
// what he could do just now: a handful, never what he has just been doing
export function choices(sim, m, q, now, rnd = Math.random) {
  const c = cond(sim, m, q, now), last = (q.did || []).slice(-3).map((d) => d.kind);
  const want = toCount(q), stale = !want || now - ((((q.tally || {})[want]) || {}).at || 0) < 24 * H, counted = (q.did || []).some((d) => d.kind === 'count' && now - d.at < 12 * H); // once in a while, or to settle something he cannot leave alone
  const all = Object.keys(DEEDS).filter((k) => !last.includes(k) && !(k === 'count' && counted && stale) && (!DEEDS[k].when || DEEDS[k].when(c)));
  if ((q.fat ?? 45) < 30 && !last.includes('hunt')) return ['hunt', ...all.filter((k) => k !== 'hunt').sort(() => rnd() - 0.5).slice(0, 3)];
  return (c.day ? ['doze', ...all.filter((k) => k !== 'doze')] : all).map((k) => [k === 'doze' && c.day ? -1 : k === 'home' ? rnd() * 0.5 : rnd(), k]).filter(([, k]) => all.includes(k)).sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => x[1]);
}
export function begin(q, kind, sim, now, rnd = Math.random) {
  const d = DEEDS[kind]; if (!d) return q; const den = life.quillDen(sim.seed || 1337, q.stay && q.stay.state === 'settled' ? q.stay.home : null);
  const been = (q.did || []).slice(-3).map((x) => x.where), opts = d.at.filter((a) => !been.includes(a)), count = kind === 'count' ? toCount(q) : null, where = count ? COUNTED[count].where : pick(opts.length ? opts : d.at, rnd), a = rnd() * 6.283;
  const F = where === 'fire' && (sim.fireAt || null);
  let p = F ? F : where === 'den' ? den : where === 'hedge' ? { x: Math.cos(a) * 12.6, z: Math.sin(a) * 12.6 } : life.PLACES[where]; const r = where === 'den' ? 0.5 : 1.2 + rnd() * 1.2;
  p = life.clearSpot({ x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r });
  return { ...q, doing: { kind, where, x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, start: now, end: now + d.min * MIN * (0.8 + rnd() * 0.5), mode: d.mode, label: count ? `counting the ${count}` : d.say, ...(count ? { count } : {}) } };
}
// when he has done with it, what came of it. Returns the mind, and whether something new has happened to him
export function deedStep(sim, m, now, give, rnd = Math.random) {
  let q = m.quill; if (!q || !q.doing) return m;
  // called away, or gone to bed: he drops it, and nothing comes of it
  if (now < q.doing.end) { const at = life.quillAt(now, sim.seed || 1337, { home: q.stay && q.stay.state === 'settled' ? q.stay.home : null, doing: q.doing }); return at.doing || now < q.doing.start ? m : { ...m, quill: { ...q, doing: null } }; }
  const o = q.doing, d = DEEDS[o.kind], c = cond(sim, m, q, now); let came = d.came(c, rnd), out = m;
  q = { ...q, doing: null, fat: Math.max(0, Math.min(100, (q.fat ?? 45) + (d.fat ? d.fat(c) : 0) - 0.4)), den: Math.min(6, (q.den || 1) + (d.den ? d.den(c) : 0)) };
  if (/fox dung/.test(came)) out = dropAt(out, 'dung', { x: Math.round((o.x + 0.5) * 100) / 100, z: Math.round((o.z + 0.4) * 100) / 100, place: o.where }, now); // it is really there, and he leaves some
  if (d.home) { const r = work(q, now, c, rnd); came = r.came; q = r.q; }
  if (d.count) { const n = countUp(m, m.quill, o.where, now, rnd, o.count); came = n.came; q = settleCount({ ...q, tally: n.tally }, n.k); }
  if (d.find) {
    // whatever is really lying about near there is what he finds; otherwise now and then there is something
    const l = (m.lying || []).find((x) => !x.magic && Math.hypot(x.x - o.x, x.z - o.z) < 5), had = [...(q.things || []), ...(q.given || []).map((n) => ({ name: n }))].map((t) => t.name), t = (TROVE[o.where] || []).filter(([n]) => !had.includes(n));
    const got = l ? [l.name, l.note, l.model] : t.length && rnd() < 0.45 ? pick(t, rnd) : null;
    if (l) out = { ...out, lying: m.lying.filter((x) => x !== l) };
    if (got) { q = { ...q, things: [...(q.things || []), { name: got[0], note: got[1], at: now, from: 'found', ...(got[2] ? { model: got[2] } : {}) }].slice(-7) }; came = `Found ${got[0]}. ${got[1]} Took it home.`; }
  }
  if (d.give && (q.things || []).length) { const t = q.things[0], r = give({ ...out, quill: q }, t); if (r) { out = r; q = { ...r.quill, things: (q.things || []).slice(1), gaveAt: now, doing: null }; came = `Left ${t.name} for the frog and went before anybody could make a thing of it.`; } else came = 'Got there and thought better of it. Brought it home again.'; }
  q = { ...q, did: [...(q.did || []), { at: now, kind: o.kind, where: o.where, what: `${d.say}${ROUNDS[o.where] ? ` by ${ROUNDS[o.where]}` : o.where === 'hedge' ? ' along the hedge' : ''}`, came }].slice(-10), lastThinkAt: 0 };
  if (q.plan && now - q.plan.at > 8 * H) q = { ...q, plan: null };
  return { ...out, quill: q };
}
export const didLines = (q, n = 3) => (q.did || []).slice(-n).map((d) => `${d.what}: ${d.came}`);
// One time: the stone he could never find, and everything that had grown round it, is let go
export function unstick(m, now) {
  const q = m.quill; if (!q || q.unstuck) return m;
  return { ...m, quill: { ...q, unstuck: now, plan: null, journal: [], thoughts: (q.thoughts || []).map((t) => ({ ...t, old: true })), talks: q.talks, finds: [], interests: (q.interests || []).filter((i) => !/strand|vine|cold[- ]dust|stone|roof|root/i.test(i.name)) } };
}
// a hard night coming: he feels it before anybody
export const coldNose = (m, now) => { const w = m.weather || {}; return Number.isFinite(w.tempC) && w.tempC < 3.5 && !['rain', 'storm'].includes(w.kind) ? 'The cold is coming up through the leaves tonight, and it means it. You know that smell.' : ''; };
