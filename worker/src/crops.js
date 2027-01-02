// Plants worth growing, besides hemp and willow. Each seed gets to the island the way such seeds do (the sea, a bird, a mouse, the wind), looks like nothing much,
// and has to be put in the ground and waited for. `grown` counts good hours: warmth and damp make them, cold and drought do not. What it is, he finds out by growing it.
import * as life from '../../docs/life.js';
import { STAGES, growth } from '../../docs/growth.js';
const H = 3600_000;
export const CROPS = {
  barley: { re: /\bflat striped grains?\b|\bbarley\b/i, ripe: 100, annual: true, look: ['thin green blades, like coarse grass', 'a clump of grass with a green bristly head coming out of each stem', 'dry and golden, every head full and bowed over with its own weight'],
    gives: [{ name: 'a handful of flat striped grains', note: 'Hard and dry, each in its own pale striped skin with a long bristle on the end. There are many more than went into the ground.', crop: 'barley', wet: 12 }, { name: 'a bundle of golden straw', note: 'Long hollow shiny stems.', wet: 10 }], gather: 'The stems snapped, and the heads shook dry grains all over his feet.' },
  flax: { re: /\bflat shiny brown seeds?\b|\b(flax|linseed)\b/i, ripe: 88, annual: true, look: ['a tuft of thin upright stems with narrow leaves', 'tall thin stems, each with one small sky-blue flower that shuts in the afternoon', 'yellow-brown stems with a round dry seed case on every tip, rattling'],
    gives: [{ name: 'a bundle of long thin stalks', note: 'Woody and stiff, and where one is broken there are long pale threads in it that will not break.', wet: 40, crop: undefined, fibre: true }, { name: 'some flat shiny brown seeds', note: 'Slippery as if they were wet. They go slimy in water.', crop: 'flax', wet: 9 }], gather: 'They pulled up whole, roots and all, with the dry cases rattling.' },
  elder: { re: /\bsmall hard seeds\b|\belder/i, winter: true, ripe: 190, again: 110, look: ['a soft green shoot with leaves in fives', 'a lanky bush with flat plates of tiny cream flowers that smell sweet and a little of cat', 'a bush hung with heavy flat bunches of small black berries on red stalks'],
    gives: [{ name: 'a bunch of small black berries', note: 'Dozens on one stalk, tight with dark purple juice that stains whatever it touches. There is a dusty bloom on the skins.', wet: 86 }], gather: 'The whole bunch came away at once and stained his hands purple.' },
  apple: { re: /\b(shiny brown )?pips?\b|\bapple\b.*\bseeds?\b/i, ripe: 330, again: 170, look: ['one thin stem with a few toothed leaves', 'a thin crooked little tree with pink and white flowers on it', 'a small crooked tree with hard round fruits on it, green and red'],
    gives: [{ name: 'three small hard round fruits', note: 'Green on one side and red on the other. So sour that his eyes shut by themselves, and sweet a while after.', wet: 84, fruit: true }], gather: 'He twisted one and it came off in his hand, and two more fell on him.' },
  hop: { re: /\bpapery green cones?\b|\bhops?\b/i, ripe: 150, again: 120, look: ['a rough shoot feeling about in the air for something to hold', 'a long rough climbing stem, winding round whatever is near it, always the same way', 'a tangle of climbing stems hung all over with papery green cones'],
    gives: [{ name: 'some papery green cones', note: 'Light and papery, with sticky yellow dust between the scales. It smells strong, green and bitter, and it makes him want to yawn.', crop: 'hop', wet: 40 }], gather: 'They came off by the handful and left yellow dust on his fingers.' },
  greypoppy: { re: /\bround dry seed heads?\b|\btiny blue-grey seeds\b|\b(?:opium|grey) poppy seeds?\b/i, ripe: 70, annual: true, look: ['a low clump of wavy leaves, grey-blue and waxy, not like any on the island', 'a tall grey-blue stem with one wide pale lilac flower, nearly black at the heart, nothing like the orange poppies', 'tall grey-blue stems, each holding up a round smooth head with a flat ribbed lid'],
    gives: [{ name: 'two round dry seed heads', note: 'Smooth and hollow, each with a flat ribbed lid and little holes under it. When they are tipped, tiny blue-grey seeds pour out like sand.', crop: 'greypoppy', wet: 10 }, { name: 'a grey-poppy sample', note: 'An unfamiliar bitter-smelling part of the grey poppy.', wet: 75, herb: 'poppy' }], gather: 'The heads snapped off with their stalks.' },
  sage: { re: /\bsage seeds?\b/i, ripe: 70, again: 42, look: ["soft grey-green wrinkled leaves","muted violet flowers","muted violet flowers above soft grey-green wrinkled leaves"], gives: [{ name: "some sage leaves", note: "Sharp and aromatic.", herb: 'sage', wet: 65 }, { name: 'some sage seeds', note: 'Small dry seeds.', crop: 'sage', wet: 10 }], gather: 'He gathered what had grown and kept some of the seeds.' },
  chamomile: { re: /\bchamomile seeds?\b/i, ripe: 60, again: 36, look: ["fine feathery green leaves","small white flowers with yellow centres","small white flowers with yellow centres above fine feathery green leaves"], gives: [{ name: "some chamomile flowers", note: "A faint sweet scent.", herb: 'chamomile', wet: 65 }, { name: 'some chamomile seeds', note: 'Small dry seeds.', crop: 'chamomile', wet: 10 }], gather: 'He gathered what had grown and kept some of the seeds.' },
  lavender: { re: /\blavender seeds?\b/i, ripe: 95, again: 57, look: ["narrow fragrant grey-green leaves","purple flower spikes","purple flower spikes above narrow fragrant grey-green leaves"], gives: [{ name: "some lavender sprigs", note: "A soft lingering scent.", herb: 'lavender', wet: 65 }, { name: 'some lavender seeds', note: 'Small dry seeds.', crop: 'lavender', wet: 10 }], gather: 'He gathered what had grown and kept some of the seeds.' },
  lemonbalm: { re: /\blemon balm seeds?\b/i, ripe: 68, again: 41, look: ["bright crinkled green leaves","tiny pale flowers","tiny pale flowers above bright crinkled green leaves"], gives: [{ name: "some lemon balm leaves", note: "A bright lemony smell.", herb: 'lemonbalm', wet: 65 }, { name: 'some lemon balm seeds', note: 'Small dry seeds.', crop: 'lemonbalm', wet: 10 }], gather: 'He gathered what had grown and kept some of the seeds.' },
  lotus: { re: /\bblue lotus seeds?\b/i, ripe: 115, again: 69, look: ["broad rounded leaves","blue violet flowers","blue violet flowers above broad rounded leaves"], gives: [{ name: "some blue lotus flowers", note: "Deep blue petals and a pale centre.", herb: 'lotus', wet: 65 }, { name: 'some blue lotus seeds', note: 'Small dry seeds.', crop: 'lotus', wet: 10 }], gather: 'He gathered what had grown and kept some of the seeds.' },
  coca: { re: /\bcoca seeds?\b/i, ripe: 145, again: 87, look: ["a small shrub with smooth green leaves","small pale flowers","small pale flowers above a small shrub with smooth green leaves"], gives: [{ name: "some coca leaves", note: "Smooth oval green leaves.", herb: 'coca', wet: 65 }, { name: 'some coca seeds', note: 'Small dry seeds.', crop: 'coca', wet: 10 }], gather: 'He gathered what had grown and kept some of the seeds.' },
  nightshade: { re: /\bdeadly nightshade seeds?\b/i, ripe: 90, again: 54, look: ["dark leaves on branching stems","dusky flowers and dark berries","dusky flowers and dark berries above dark leaves on branching stems"], gives: [{ name: "some deadly nightshade berries", note: "Shiny dark berries, unfamiliar.", herb: 'nightshade', wet: 65 }, { name: 'some deadly nightshade seeds', note: 'Small dry seeds.', crop: 'nightshade', wet: 10 }], gather: 'He gathered what had grown and kept some of the seeds.' },
  henbane: { re: /\bhenbane seeds?\b/i, ripe: 90, again: 54, look: ["low grey-green uneven leaves","pale veined flowers","pale veined flowers above low grey-green uneven leaves"], gives: [{ name: "some henbane leaves", note: "A harsh unfamiliar smell.", herb: 'henbane', wet: 65 }, { name: 'some henbane seeds', note: 'Small dry seeds.', crop: 'henbane', wet: 10 }], gather: 'He gathered what had grown and kept some of the seeds.' },
  hemp: { re: /\b(hemp|cannabis|marijuana|weed)\b.*\bseeds?\b|\bseeds?\b.*\b(hemp|cannabis|marijuana)\b/i, ripe: 36, again: 18, look: ['a straight stem with toothed leaves, five and seven fingers to each', 'a tall stem with leaves like open hands, and pale tufts starting where they join it', 'taller than he is, with thick sticky heads that he can smell from the path'],
    gives: [{ name: 'hemp stalks', note: 'Long and green, and stringy when they are pulled.', wet: 70, fibre: true }, { name: 'cannabis flowers (fresh)', note: 'Sticky green heads with a strong smell.', wet: 78 }, { name: 'some small round hemp seeds', note: 'Grey-brown and marbled, each no bigger than a grain of grit. They fell out of the heads.', crop: 'hemp', wet: 10 }], gather: 'The stalks were too tough to snap. He bent them over and worried them until they came, and the heads left his hands sticky.' },
};
// Wild meadow seeds can be cultivated away from their original patch.
for (const [k,ripe,look,flower] of [
 ['thrift',65,'wiry leaves and pink round heads','some sea thrift flowers'],
 ['trefoil',55,'small yellow clusters','some yellow trefoil flowers'],
 ['clover',52,'three-leaved stems with pink heads','some clover flowers'],
 ['yarrow',72,'finely divided leaves with pale flowers','some yarrow flowers'],
 ['poppy',65,'papery orange flowers','some orange poppy petals'],
 ['daisy',52,'white flowers with yellow middles','some daisy flowers'],
 ['campion',58,'notched pink petals','some campion flowers'],
 ['buttercup',53,'shiny yellow flowers','some buttercup flowers'],
]) {
  CROPS[k]={re:new RegExp('\\b'+k+' seeds?\\b','i'),ripe,again:Math.round(ripe*.6),look:['a small leafy shoot',look,look+' and dry seed heads'],gives:[{name:flower,note:'Fresh from the plant.',wet:65},{name:'some '+k+' seeds',note:'Small dry seeds.',crop:k,wet:10}],gather:'He picked what was ready and kept some seeds.'};
}
export const cropOf = (it) => (it && CROPS[it.crop] ? it.crop : Object.keys(CROPS).find((k) => CROPS[k].re.test((it && it.name) || '')) || null);
export const share = (c) => (c.grown || 0) / CROPS[c.species].ripe;
export const isRipe = (c) => !!(c && CROPS[c.species]) && !c.dud && c.cond !== 'dead' && share(c) >= 1;
// a seed that needs a winter over it lies where it is until spring: the first of March at least eight weeks after it went in
const spring = (t) => { const from = t + 56 * 24 * H, y = new Date(from).getUTCFullYear(), march = Date.UTC(y, 2, 1); return new Date(from).getUTCMonth() >= 2 && new Date(from).getUTCMonth() <= 4 ? from : from < march ? march : Date.UTC(y + 1, 2, 1); };
export const asleep = (c, now) => !!(CROPS[c.species] && CROPS[c.species].winter && !(c.grown > 0) && now < spring(c.madeAt || c.at || 0));
export function cropLook(c) {
  const L = CROPS[c.species].look, s = share(c), stage = STAGES[c.species] ? growth(c, c.madeAt || c.at || 0) : null;
  if (c.sodden || !(c.grown > 0) || (stage ? !stage.up : s < 0.05)) return 'bare ground where seeds were pressed in, with nothing showing';
  if (stage ? stage.sprout : s < 0.1) return 'a patch of bare earth with something just showing';
  return s < 0.5 ? L[0] : s < 1 ? L[1] : L[2];
}
export function cropGrow(c, w, damp, dt) { const t = w && Number.isFinite(w.tempC) ? w.tempC : 10; return Math.min(CROPS[c.species].ripe * 1.05, (c.grown || 0) + dt * (c.cond === 'wilting' ? 0 : (0.75 + 0.45 * Math.min(1, damp)) * (t < 1 ? 0.2 : t < 6 ? 0.55 : t < 12 ? 0.9 : 1.25))); }
// he takes what is ripe
export function cut(req, targets) {
  const t = targets.find((x) => x.type === 'made' && x.c && x.c.kind === 'plant' && CROPS[x.c.species]); if (!t || !/\b(pick\w*|gather\w*|cut\w*|harvest\w*|pull\w*|take|collect\w*|reap\w*|strip\w*|shake)\b/i.test(req.intent)) return null; const K = CROPS[t.c.species];
  if (!isRipe(t.c)) return { fact: `There was nothing on it to take yet. It is ${cropLook(t.c)}.` };
  return { fact: K.gather, made: K.gives.map((g) => ({ traits: [], ...g })), plant: t.c.id, gone: !!K.annual, back: K.annual ? 0 : K.ripe - K.again };
}
export const cutPlant = (creations, r) => (r && r.plant ? creations.flatMap((c) => (c.id !== r.plant ? [c] : r.gone ? [] : [{ ...c, grown: r.back }])) : creations);
