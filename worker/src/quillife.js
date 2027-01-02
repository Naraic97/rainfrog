import {meadowGather} from './stock.js';
// What Quill does with himself. He picks one thing at a time from what a hedgehog could really do just then; his body goes and does it, the
// island decides what comes of it, and that is what he has to think and talk about. A plan he cannot carry out is dropped.
import { K } from '../../docs/widen.js';
import { slowOf as herbSlow } from './herbs.js';
import { dropAt } from './happenings.js';
import { COUNTED, countUp, toCount, settleCount } from './counts.js';
import { work, readIdea, STUFF, isHunt } from './quillhome.js';
import { nosedBark, loosened } from './bark.js';
import { BY, wentFar, canCamp, canSleepOut, canMove, moveIn, wanted, found, build, slept } from './quillcamp.js';
import { livesOut, leaving, leave, loadDue, nextLoad, carried } from './quilloldnest.js';
import * as life from '../../docs/life.js';
import { quillTakes } from './leaves.js';
import { canGather, canMake, gatherAt, gathered, attempt, makeStale, fetchStuff, meansToTie, giftOf } from './quillmake.js';
import { raises } from './quilllearn.js';
import { atIt, builtShown, meansToDig, digWhere, dug, cameApart, roofFound, shown } from './quilldoes.js';
const MIN = 60_000, H = 3600_000;
const pick = (l, r) => l[Math.floor(r() * l.length)];
// where his rounds take him. He knows all of it: he was walking it before there was a frog here
const ROUNDS = { hedge: null, log: 'the old log', pond: 'the edge of the pond', hill: 'the hill', bugpatch: 'the long grass', berrybush: 'the thorn bush', wood: 'the trees', marsh: 'the wet ground', shore: 'the stones by the big water', ridge: 'the high bare rocks', meadow:'the coastal meadow' };
// where the thing he has in mind is, going by his own words
const SPOTS = [['meadow', /\b(?:meadow|wildflower field)\b/i], ['pond', /\b(pond|near bank|far bank|reeds?|big puddle)\b/i], ['shore', /\b(shore|sea|beach|stones by the)\b/i], ['marsh', /\b(marsh|wet ground|bog)\b/i], ['ridge', /\b(ridge|high (?:bare )?rocks)\b/i], ['hill', /\bhill\b/i], ['log', /\blogs?\b/i], ['berrybush', /\b(thorn\w*|bramble\w*|berr\w+)\b/i], ['bugpatch', /\b(long )?grass\b/i], ['wood', /\b(woods?|trees?|leaves|moss|bark|sticks?|twigs?|owl)\b/i], ['den', /\b(nest|den|bed|bowl|home|hollow)\b/i], ['bugpatch', /\b(slugs?|beetles?)\b/i]]; // what he hopes to eat on the way comes last
export const spotOf = (t) => (SPOTS.find(([, re]) => re.test(String(t || '').replace(/\b(?:from|leave) the [a-z]+/gi, ''))) || ['hedge'])[0];
// the hole is where he says he will dig, and not where he gets the stick
const digSpot = (t) => { const s = digWhere(t), at = spotOf(s); return at !== 'hedge' || /\b(?:hedge|bank)\b/i.test(s) ? at : spotOf(t); };
const FETCH = /\b(bring|fetch|carry|drag|take|get|pick|gather|collect|pull|line|pad|patch|mend|build|make|put|pile)\b/i, HOMEWARD = /\b(home|nest|bed|bowl|den|hollow|back|lining|doorway|entrance|roof|wall)\b/i;
// what comes of an errand of his own: what he means to drag home is dragged home, what he means to count is counted, and for the rest he has been there and seen to it
function errand(m, q, o, now, c, rnd) {
  const text = o.text || '', want = Object.keys(COUNTED).find((k) => new RegExp(`\\b${k.replace(/s$/, '')}s?\\b`, 'i').test(text)), fetches = !isHunt(text) && FETCH.test(text) && HOMEWARD.test(text) && STUFF.some((s) => s.re.test(text));
  const counted = want && (/\b(count|check|how many|still|missing|gone|fallen)\b/i.test(text)) ? countUp(m, q, COUNTED[want].where, now, rnd, want) : null; let out = { ...q }, came = '', sc = null;
  if (nosedBark(text)) return { q: out, came: '', bark: true }; if (counted) { out = settleCount({ ...out, tally: counted.tally }, counted.k); came = counted.came; }
  if (!came && meansToDig(text)) return dug(out, o.where, text, { ...c, m, now, rnd });
  if (fetches) { const cut = text.search(FETCH), idea = readIdea(`${text.slice(Math.max(0, cut)).replace(/\|/g, ' ')} | ${/\b(bowl|bed|lining|line|pad)\b/i.test(text) ? 'inside' : (/\b(?:over (?:my|the) (?:nest|bed|den|home|roof)|on the roof|at the (?:front|back|door|side)|(?:in|by) the doorway|round the (?:door|back))\b[^.]*/i.exec(text) || ['inside'])[0]} | ${text}`), far = livesOut(out), r = (far ? build : work)({ ...out, idea }, now, c, rnd); sc = builtShown(far ? out.camp : out, far ? r.q.camp : r.q, idea, r.came); out = r.q; came = `${came} ${r.came}`.trim(); }
  if (!came && meansToTie(text)) came = pick(['Got there and set about it, and it would not stay tied. It came undone as fast as he did it, and he left it.', 'The stalks snapped, one after the other, and in the end there was nothing left to tie with.'], rnd); // he has no thumbs
  // hunting, following, watching and swimming come out as they do on any other night
  const like = came ? null : isHunt(text) ? 'hunt' : /\b(?:follow|track|trail)\w*\b/i.test(text) ? 'follow' : /\b(?:swim|paddle)\w*\b/i.test(text) ? 'swim' : /\b(?:watch|listen|wait|sit still)\w*\b/i.test(text) ? 'watch' : null;
  if (like) return { q: like === 'hunt' ? { ...out, fat: Math.min(100, (out.fat ?? 45) + DEEDS.hunt.fat(c)) } : out, came: DEEDS[like].came(c, rnd) };
  return { q: out, sc, came: came || pick(['Got there and had a good smell round. It was much as he had left it.', 'Went to it and stood there a while. He is no further on with it than he was.', 'Nosed about in it, and nothing was settled by it.'], rnd) }; // nothing is said to have come of it, since nothing has
}
// the frog's own handiwork, as somebody with a good nose and no manners finds it
const made = (m) => (m.creations || []).filter((x) => x.name && x.kind !== 'plant' && Number.isFinite(x.x) && !life.inHome(x));
function nosed(m, o, rnd) {
  const x = made(m).find((y) => y.id === o.on); if (!x) return 'It had gone. Somebody had moved it, or eaten it.'; const n = `the frog's ${String(x.name).replace(/^(a|an|the)\s+/i, '')}`, w = (x.clay || {}).wet, s = (x.clay || {}).slump || 0;
  if (x.clay && s >= 0.4) return `Went round ${n} twice. It has sagged on one side since it was made. He put a paw on it and the paw stayed there after he had taken it away.`; if (x.clay && w > 34) return `Put his nose on ${n}. It was cold and soft, and now it has a nose in it.`; if (x.clay) return `Knocked on ${n} with a claw. It has gone hard, and it answered.`;
  return pick([`Smelled ${n} all over. Frog, mostly, and wet frog underneath.`, `Got under ${n} to see what holds it up, and it held.`, `Leaned on ${n} to see what it would do. It did nothing, so he leaned harder, and then left it alone.`], rnd);
}
export const DEEDS = {
  errand: { say: 'seeing to something he has been meaning to do', mode: 'forage', min: 12, at: ['hedge'], what: 'go and do what you have been meaning to do', plan: true, when: (c) => !!c.plan, came: () => '' },
  own: { say: 'busy with an idea of his own', mode: 'forage', min: 11, at: ['hedge'], what: 'something else, of your own (say what under OWN)', own: true, came: () => '' },
  nosey: { say: 'going over the frog\'s handiwork', mode: 'sniff', min: 7, at: ['hedge'], what: 'go and have a good nose round one of the things the frog has made, while it is not looking', when: (c) => c.made > 0, nose: true, came: () => '' },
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
  trip: { say: 'off on a long way round, further than usual', mode: 'sniff', min: 140, at: ['shore', 'wood', 'marsh', 'ridge','meadow'], what: 'go a long way off, further than you usually do, and be gone a good while to see what is there',
    came: (c, r) => pick(FAR[c.where] || FAR.wood, r) },
  camp: { say: 'busy at his other place, a long way from home', mode: 'forage', min: 40, at: ['camp'], what: 'go out to your other place', camp: true, when: (c) => c.camp, came: () => '' },
  campsleep: { say: 'asleep at his other place, a long way from home', mode: 'sleep', min: 110, at: ['camp'], what: 'sleep at your other place', out: true, when: (c) => c.sleepOut, came: () => '' },
  move: { say: 'moving house, one mouthful at a time', mode: 'forage', min: 70, at: ['camp'], what: 'go and live at your other place', when: (c) => c.move, came: () => '' },
  fetch: { say: 'fetching something from his old nest', mode: 'forage', min: 10, at: ['camp'], what: 'go back to your old nest for something you want out here', when: (c) => c.fetch, came: () => '' },
  doze: { say: 'dozing in his den with one ear up', mode: 'sleep', min: 25, at: ['den'], what: 'go back to your nest and doze', when: (c) => c.day || c.cold,
    came: (c, r) => c.cold ? 'Rolled up tight in the leaves till his nose stopped hurting.' : pick(['Slept badly. Somebody was singing, and it was a wren, and it was about nothing.', 'Slept well until the light found the gap.'], r) },
  sort: { say: 'putting his things in order', mode: 'sit', min: 7, at: ['den'], what: 'go home and put the things you keep in order', when: (c) => c.things > 1,
    came: (c, r) => pick(['Smallest to largest. Then by smell. By smell is right.', 'One of them has moved and he did not move it.'], r) },
  gather: { say: 'fetching what he needs for something he means to make', mode: 'forage', min: 11, at: ['wood'], what: 'fetch what you need for the thing you mean to make', when: (c) => c.gather, came: () => '' },
  make: { say: 'trying to make something', mode: 'sit', min: 12, at: ['den'], what: 'try to make the thing you mean to make', when: (c) => c.make, came: () => '' },
  guest: { say: 'getting warm in the frog\'s burrow', mode: 'sit', min: 20, at: ['den'], what: 'sit in the frog\'s burrow', when: () => false, came: () => 'It was out of the wind.' }, // only when he has been asked (guest.js)
  bring: { say: 'carrying something over to the frog', mode: 'forage', min: 8, at: ['shrine'], what: 'take one of the things you keep to the frog and leave it for him', when: (c) => c.gift && c.sinceGift > 20, give: true,
    came: (c, r) => 'Left it and went before anybody could make a thing of it.' },
};
// what happens to him a long way from home, by where he went
const FAR = { meadow:['The grass was long and the little seed heads rattled in the wind. He nosed through the stems before going home.'],
  shore: ['The water went back a long way and left the stones shining. He walked out further than he has ever been, and it came back behind him.', 'Every pool between the rocks had somebody in it. One was a red blob with arms that shut when he breathed on it.', 'A long line of weed and shells lies where the water stopped, and further up an older line. It was higher once.'],
  wood: ['Under the biggest tree there is no rain and no wind, and the ground is soft as his own bed. He stayed longer than he meant to.', 'A tree has fallen and pulled its roots up with it, and under them is a hole with old black earth, and no one in it.', 'Somebody has been hammering nuts into a crack in the bark and leaving them there. Not him. He took one.'],
  marsh: ['Bubbles come up through the black water by themselves, and they smell. He watched a great many of them.', 'Found a place where the ground quakes all round when you stamp. He stamped a lot and then left quickly.', 'The tall stems are hollow. The wind going over a broken one made a low note and he could not find who was making it.'],
  ridge: ['From the top the water goes all the way round. He had not known there was an edge in every direction.', 'The rock up there is banded, red over grey over white, and the red comes off on his nose.', 'The wind nearly had him over. A flat stone up there was still warm when everything else was cold.'],
};
// what may turn up when he really looks, by where he is looking
const TROVE = { shore: [['a stone with a hole right through it', 'You can look through it, or put a paw in.'], ['a curl of dry black weed', 'It rattles. There are hard little cases on the ends.'], ['a bit of something clear and green', 'Smooth all over, like ice that has forgotten how to melt.']], wood: [['an owl\'s leavings, dry', 'A grey felty lump with tiny bones packed in it, all in order.'], ['a jay\'s blue feather', 'Striped blue and black, very small, much brighter than it needs to be.'], ['a hollow nut with a neat round hole', 'Somebody with good teeth has been in it.'], ['a sheet of birch bark', 'White, thin and papery. It curls up again when you let it go.']], hill: [['a chewed bit of antler', 'Hard as stone, with a point left on it.'], ['a stone shaped like a heart', 'Or like a potato. It depends which way it is held.']], marsh: [['a clump of white marsh fluff', 'So light it goes off if you breathe.'], ['a black stick from under the mud', 'It has been down there so long it has gone hard as horn.']], log: [['a beetle\'s wing case', 'Green and gold and purple when it is tipped.'], ['a rubbery ear of fungus', 'Cold and soft, and shaped exactly like an ear.']] };
// Unusual seeds can be found on Quill's own rounds; rarer plants also arrive through gifts.
for (const [place, name, note] of [['wood','some sage seeds','Dry seeds caught beneath a leafy plant.'],['wood','some lemon balm seeds','Small brown seeds under a fragrant plant.'],['ridge','some lavender seeds','Small dark seeds beneath a fragrant purple plant.'],['hill','some chamomile seeds','Tiny seeds in dry flower heads.'],['wood','some deadly nightshade seeds','A few unfamiliar dark seeds.'],['ridge','some henbane seeds','Tiny seeds in a dry capsule.'],['shore','some blue lotus seeds','A strange packet washed up among the reeds.'],['shore','some coca seeds','A few unfamiliar seeds washed ashore.'],['wood','some sage leaves','A little green sprig with a sharp smell.'],['hill','some chamomile flowers','Small pale flowers, faintly scented.'],['ridge','some lavender sprigs','A little fragrant purple sprig.'],['wood','some lemon balm leaves','A bright leafy scent.'],['wood','some deadly nightshade berries','Unfamiliar dark berries.'],['ridge','some henbane leaves','An unfamiliar harsh-smelling leaf.']]) (TROVE[place] ||= []).push([name,note]);
const cond = (sim, m, q, now) => { const w = sim.weather || {}; return { cold: !!q.shivers, frost: Number(w.tempC) < 0, wet: ['rain', 'drizzle', 'storm'].includes(w.kind) || ((m.hap && m.hap.wet) || 0) > 3, day: life.daylight(now) > 0.6, fire: sim.fireAt && !['rain', 'storm'].includes(w.kind), things: (q.things || []).length, gift: !!giftOf(q), gather: canGather(q), make: canMake(q), plan: q.plan && !q.plan.done, made: made(m).length, camp: canCamp(q, now), sleepOut: canSleepOut(q, now), move: canMove(q, now), fetch: loadDue(q, now), sinceGift: (now - (q.gaveAt || 0)) / H }; };
// Every night of his life a hedgehog walks a long way. When he has not been far for a while his legs settle it, whatever is on his mind: he only picks which way.
const FAR_GAP = 10 * H;
export const lastFar = (q) => Math.max(q.farAt || 0, ...(q.did || []).filter((d) => life.FAR_DEEDS.includes(d.kind)).map((d) => d.at));
export const longWalk = (sim, m, q, now) => !q.shivers && (q.fat ?? 45) >= 30 && life.daylight(now) <= 0.6 && now - lastFar(q) > FAR_GAP;
// what he could do just now: a handful, never what he has just been doing
export function choices(sim, m, q, now, rnd = Math.random) {
  const c = cond(sim, m, q, now), last = (q.did || []).slice(-3).map((d) => d.kind);
  const want = toCount(q), stale = !want || now - ((((q.tally || {})[want]) || {}).at || 0) < 24 * H, counted = (q.did || []).some((d) => d.kind === 'count' && now - d.at < 12 * H); // once in a while, or to settle something he cannot leave alone
  const all = Object.keys(DEEDS).filter((k) => (!last.includes(k) || k === 'gather') && !(k === 'count' && counted && stale) && (!DEEDS[k].when || DEEDS[k].when(c)));
  if (longWalk(sim, m, q, now)) { const his = ['move', 'campsleep', 'camp'].filter((k) => DEEDS[k].when(c)); return wanted(q, now) ? [...his, 'trip'] : ['trip', ...his]; } // a plan can wait; it is still there when he gets back
  if (c.fetch && (q.fat ?? 45) >= 30) return ['fetch']; // he has left things behind that he wants
  if (c.move && !last.includes('move')) return ['move', ...all.filter((k) => k !== 'move').sort(() => rnd() - 0.5).slice(0, 4)];
  if ((q.fat ?? 45) >= 30 && !c.plan) { // his other place, when it has been on his mind; and to sleep there, when the night is coming on
    const h = new Date(now).getUTCHours(), first = [c.sleepOut && !last.includes('campsleep') && (h >= 21 || h < 1 || c.day) ? 'campsleep' : null, c.camp && !last.includes('camp') ? 'camp' : null].filter(Boolean);
    if (first.length) return [...first, ...all.filter((k) => !['camp', 'campsleep'].includes(k)).sort(() => rnd() - 0.5).slice(0, 4)];
  }
  if ((q.fat ?? 45) < 30 && !last.includes('hunt')) return ['hunt', ...all.filter((k) => k !== 'hunt').sort(() => rnd() - 0.5).slice(0, 3)];
  return (c.day || c.cold ? ['doze', ...all.filter((k) => k !== 'doze')] : all).map((k) => [k === 'doze' && c.cold ? -3 : k === 'doze' && c.day ? -1 : k === 'errand' ? -2 : k === 'make' || k === 'gather' ? -1.5 : k === 'own' ? 0.02 : k === 'home' ? rnd() * 0.5 : rnd(), k]).filter(([, k]) => all.includes(k)).sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => x[1]);
}
export function begin(q, kind, sim, now, rnd = Math.random, m = null) {
  const d = DEEDS[kind]; if (!d) return q; if (d.camp || d.out) q = found(q, now, rnd); const den = life.quillDen(sim.seed || 1337, life.quillLives(q));
  const been = (q.did || []).slice(-3).map((x) => x.where), told = kind === 'trip' && wanted(q, now), opts = told ? [told] : d.at.filter((a) => !been.includes(a)), count = kind === 'count' ? toCount(q) : null, where0 = count ? COUNTED[count].where : pick(opts.length ? opts : d.at, rnd), a = rnd() * 6.283;
  const text = d.plan ? (q.plan || {}).text : d.own ? q.own : null, mine = d.nose && m ? pick(made(m), rnd) : null, F = where0 === 'fire' && (sim.fireAt || null), G = kind === 'gather' ? gatherAt(q) : null, where = G ? G.where : text ? (meansToDig(text) ? digSpot(text) : spotOf(text)) : mine ? near(mine) : where0;
  let p = F ? F : mine ? mine : where === 'camp' ? q.camp : where === 'den' ? den : where === 'hedge' ? (q.camp && q.camp.home && !(q.stay && q.stay.state === 'settled') ? { x: den.x + Math.cos(a) * 2.5, z: den.z + Math.sin(a) * 2.5 } : { x: Math.cos(a) * 12.6 * K, z: Math.sin(a) * 12.6 * K }) : life.PLACES[where]; const r = where === 'den' ? 0.5 : where === 'camp' ? (d.out ? 0 : 1.5) : 1.2 + rnd() * 1.2;
  p = life.clearSpot({ x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r });
  const use = atIt(q, kind, text), other = d.camp || d.out ? `his second nest, ${BY[(q.camp || {}).place] || 'a long way off'}` : null;
  const until = d.out ? untilLight(now, now + d.min * MIN * (0.8 + rnd() * 0.5)) : now + d.min * MIN * (0.8 + rnd() * 0.5) / herbSlow(q, now);
  return { ...q, doing: { kind, where, x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, start: now, end: life.FAR_DEEDS.includes(kind) ? roundVisits(q, now, until, sim.seed || 1337, d.out) : until, mode: d.mode, ...(d.out ? { out: true } : {}), label: count ? `counting the ${count}` : G ? `looking for ${G.word}, for something he means to make` : kind === 'make' && q.making ? `trying to make ${q.making.name}` : d.camp ? `building ${other}` : d.out ? `asleep in ${other}` : d.say, ...(use ? { use } : {}), ...(kind === 'fetch' ? nextLoad(q, life.quillDen(sim.seed || 1337)) : {}), ...(count ? { count } : {}), ...(text ? { text } : {}), ...(mine ? { on: mine.id, name: mine.name } : {}) }, ...(d.own ? { own: null } : {}) };
}
// A far errand and a visit do not mix: he misses the visit and comes home after it. But if the two of them have not talked for most of a day, he turns back in time for it
const MISS_YOU = 18 * H;
export function roundVisits(q, now, end, seed, out = false) {
  for (let t = now; t <= end; t = t < end ? Math.min(end, t + 5 * MIN) : Infinity) { const v = life.visitorAt(t, seed); if (!v || v.kind !== 'hedgehog') continue; if (!out && v.start - now > 30 * MIN && v.start - (q.lastTalkAt || 0) > MISS_YOU) return v.start; if (v.end > end) return v.end; }
  return end;
}
// begun late in the evening, a night out goes on until the morning
const untilLight = (now, end) => { const h = new Date(now).getUTCHours(), day = new Date(now); day.setUTCHours(5, 0, 0, 0); const five = day.getTime() + (h >= 5 ? 24 * H : 0); return h >= 21 || h < 5 ? Math.max(end, five) : end; };
const near = (p) => Object.keys(ROUNDS).filter((k) => life.PLACES[k]).sort((a, b) => Math.hypot(life.PLACES[a].x - p.x, life.PLACES[a].z - p.z) - Math.hypot(life.PLACES[b].x - p.x, life.PLACES[b].z - p.z))[0];
const TIPPED = /\b(?:flint|stone|slate)[- ](?:tipped|headed)\b/i;
// his own words, cut only between words and never on one that leads nowhere
const inShort = (t) => { const s = String(t).replace(/[.\s]+$/, ''); return s.length <= 150 ? s : `${s.slice(0, 151).replace(/\s+\S*$/, '').replace(/(?:[\s,;]+(?:the|a|an|my|and|or|to|of|in|on|with|under|for|it|its|beneath|into))+$/i, '')}…`; };
// when he has done with it, what came of it. Returns the mind, and whether something new has happened to him
export function deedStep(sim, m, now, give, rnd = Math.random) {
  let q = makeStale(m.quill || {}, now); if (!m.quill || !q.doing) return m;
  // called away, or gone to bed: he drops it, and nothing comes of it
  if (now < q.doing.end) { const at = life.quillAt(now, sim.seed || 1337, { home: life.quillLives(q), doing: q.doing }); return at.doing || now < q.doing.start ? m : { ...m, quill: { ...q, doing: null, lastThinkAt: 0, thinkTryAt: 0, ...(q.doing.kind === 'own' && q.doing.text && !(q.plan && !q.plan.done) ? { plan: { text: q.doing.text, at: now } } : {}) } }; } // and goes back to it afterwards
  if (!DEEDS[q.doing.kind]) return { ...m, quill: { ...q, doing: null } }; // a call at the burrow (guest.js) comes to nothing by itself
  const o = q.doing, d = DEEDS[o.kind], c = { ...cond(sim, m, q, now), where: o.where, raises: raises(q, m), house: !!((m.crafted || {}).house) }; let out = m;
  // what he builds with is fetched from where it lies, and is gone from there
  c.fetch = (kind, word) => { const r = fetchStuff(out, kind, word, now, o.where === 'camp' || livesOut(q) ? (q.camp || {}).place : null); if (!r.got) return false; out = r.m; if (kind === 'leaves' && !r.dry) c.wet = true; return true; };
  // the leaves he drags home come from under a tree, and are gone from there. Where none lie, or only sodden ones, his nest is no better for the walk
  const lf = o.kind === 'nest' && m.litter ? quillTakes(m, o, now) : null; if (lf && !lf.none) { out = lf.m; if (!lf.dry) c.wet = true; } const more = d.den && !(lf && lf.none) ? d.den(c) : 0;
  let sc = null, came = lf && lf.none ? 'Went all round under the trees there. What leaves there were have gone to black crumbs, and there was not a mouthful worth carrying.' : d.came(c, rnd);
  q = { ...q, doing: null, fat: Math.max(0, Math.min(100, (q.fat ?? 45) + (d.fat ? d.fat(c) : 0) - 0.4)), ...(d.den && livesOut(q) ? { camp: { ...q.camp, den: Math.min(6, (q.camp.den || 1) + more) } } : { den: Math.min(6, (q.den || 1) + more) }) };
  if (o.kind === 'nest') sc = { act: 'build', parts: [{ name: 'dry leaves', kind: 'leaves' }], end: more > 0 ? 'held' : lf && lf.none ? 'none' : 'fell' };
  if (/fox dung/.test(came)) out = dropAt(out, 'dung', { x: Math.round((o.x + 0.5) * 100) / 100, z: Math.round((o.z + 0.4) * 100) / 100, place: o.where }, now); // it is really there, and he leaves some
  if (d.plan || d.own) { const r = errand(m, q, o, now, c, rnd); came = r.came; q = r.q; sc = r.sc || null; if (r.bark) { const b = loosened(out, o, now, rnd); out = b.m; came = b.came; } if (d.plan && q.plan) q = { ...q, plan: { ...q.plan, done: now } }; }
  if (o.kind === 'gather' && q.making) { const r = gathered(out, q, now, c); out = r.m; sc = r.sc || null; q = r.q; came = r.came; }
  if (o.kind === 'make' && q.making) { const r = attempt(q, now, rnd, m); q = r.q; sc = r.sc; came = r.came; if (r.made) out = { ...out, events: [...(out.events || []), { t: now, kind: 'talk', label: `${q.name} made ${r.made.name}`, text: null }].slice(-400) }; }
  if (d.nose) came = nosed(m, o, rnd);
  if (life.FAR_DEEDS.includes(o.kind)) q = { ...q, farAt: now };
  if (o.kind === 'trip') q = wentFar(q, o.where);
  if (o.kind === 'move' && q.camp) { const r = moveIn(q, now); came = r.came; q = r.q; }
  if (d.camp && q.camp) { const r = build(q, now, c, rnd); came = r.came; sc = builtShown(q.camp, r.q.camp, q.idea || (o.use && o.use.parts[0] ? { use: o.use.parts[0].name, kind: o.use.parts[0].kind } : null), came); q = r.q; }
  if (d.out && q.camp) { const r = slept(q, now, c); came = r.came; q = r.q; }
  if (d.home) { const own = q.camp && q.camp.home && life.quillLives(q).own, r = (own ? build : work)(q, now, c, rnd); came = r.came; sc = q.idea ? builtShown(own ? q.camp : q, own ? r.q.camp : r.q, q.idea, came) : null; q = r.q; }
  if (o.kind === 'fetch' && q.nest && livesOut(q)) { const r = carried(q, o, now); came = r.came; q = r.q; }
  if (q.camp && q.camp.home && !(m.quill.camp || {}).home) { const r = leaving(q, now, life.quillDen(sim.seed || 1337)); q = r.q; out = leave(out, r.left, now); } // the day he moved
  if (d.count) { const n = countUp(m, m.quill, o.where, now, rnd, o.count); came = n.came; q = settleCount({ ...q, tally: n.tally }, n.k); }
  if ((d.find || o.kind==='trip') && o.where==='meadow') {
    const got=meadowGather(out,pick(['flax seeds','chamomile flowers','lavender sprigs','long grass','clover flowers','yarrow flowers'],rnd),now);
    if(got){out=got.m;if(got.item){q={...q,things:[...(q.things||[]),{...got.item,at:now,from:'found'}].slice(-12)};came='Found '+got.item.name+'. '+got.fact;sc={act:'fetch',parts:[shown(got.item)],end:'got'};}else{came=got.fact;sc={act:'fetch',parts:[],end:'none'};}}
  } else if (d.find) {
    // whatever is really lying about near there is what he finds; otherwise now and then there is something
    const l = (m.lying || []).find((x) => !x.magic && Math.hypot(x.x - o.x, x.z - o.z) < 5), had = [...(q.things || []), ...(q.given || []).map((n) => ({ name: n }))].map((t) => t.name), t = (TROVE[o.where] || []).filter(([n]) => !had.includes(n));
    const got = l ? [l.name, l.note, l.model] : t.length && rnd() < 0.45 ? pick(t, rnd) : null;
    if (l) out = { ...out, lying: m.lying.filter((x) => x !== l) };
    if (got) { q = { ...q, things: [...(q.things || []), { name: got[0], note: got[1], at: now, from: 'found', ...(got[2] ? { model: got[2] } : {}) }].slice(-12) }; came = `Found ${got[0]}. ${got[1]} Took it home.`; sc = { act: 'fetch', parts: [shown({ name: got[0], model: got[2] })], end: 'got' }; } else sc = { act: 'fetch', parts: [], end: 'none' };
  }
  if (d.give && (q.things || []).length) { const t = giftOf(q), r = t && give({ ...out, quill: q }, t); if (r) { out = r; sc = { act: 'bring', parts: [shown(t)], end: 'left' }; q = { ...r.quill, things: (q.things || []).filter((x) => x !== t), gaveAt: now, doing: null }; came = `Left ${t.name} for the frog and went before anybody could make a thing of it.`; } else came = 'Got there and thought better of it. Brought it home again.'; }
  const A = d.mode !== 'sleep' && (['den', 'hedge', 'camp'].includes(o.where) || TIPPED.test(o.text || '') || o.kind === 'fetch') ? cameApart(q, now) : null; if (A) q = { ...A.q, did: [...(q.did || []), A.did] }; // when he next has it in his mouth
  const F = ['den', 'hedge'].includes(o.where) && !livesOut(q) ? roofFound(q, now) : null; if (F) q = { ...F.q, did: [...(q.did || []), F.did] };
  q = { ...q, did: [...(q.did || []), { at: now, kind: o.kind, where: o.where, what: `${o.text ? `went to do what he had in mind (${inShort(o.text)})` : o.name ? `had a nose round the frog's ${String(o.name).replace(/^(a|an|the)\s+/i, '')}` : ['gather', 'make', 'camp', 'campsleep'].includes(o.kind) && o.label ? o.label : d.say}${ROUNDS[o.where] ? ` by ${ROUNDS[o.where]}` : o.where === 'hedge' ? ' along the hedge' : ''}`, came, ...(sc ? { sc } : {}) }].slice(-10), lastThinkAt: 0, thinkTryAt: 0 }; // done, or awake again: he makes up his mind what is next there and then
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
