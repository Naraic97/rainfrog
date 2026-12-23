// Plants worth growing, besides hemp and willow. Each seed gets to the island the way such seeds do (the sea, a bird, a mouse, the wind), looks like nothing much,
// and has to be put in the ground and waited for. `grown` counts good hours: warmth and damp make them, cold and drought do not. What it is, he finds out by growing it.
import * as life from '../../docs/life.js';
const H = 3600_000;
export const CROPS = {
  barley: { re: /\bflat striped grains?\b|\bbarley\b/i, ripe: 100, annual: true, look: ['thin green blades, like coarse grass', 'a clump of grass with a green bristly head coming out of each stem', 'dry and golden, every head full and bowed over with its own weight'],
    gives: [{ name: 'a handful of flat striped grains', note: 'Hard and dry, each in its own pale striped skin with a long bristle on the end. There are many more than went into the ground.', crop: 'barley', wet: 12 }, { name: 'a bundle of golden straw', note: 'Long hollow shiny stems.', wet: 10 }], gather: 'The stems snapped, and the heads shook dry grains all over his feet.' },
  flax: { re: /\bflat shiny brown seeds?\b|\b(flax|linseed)\b/i, ripe: 88, annual: true, look: ['a tuft of thin upright stems with narrow leaves', 'tall thin stems, each with one small sky-blue flower that shuts in the afternoon', 'yellow-brown stems with a round dry seed case on every tip, rattling'],
    gives: [{ name: 'a bundle of long thin stalks', note: 'Woody and stiff, and where one is broken there are long pale threads in it that will not break.', wet: 40, crop: undefined, fibre: true }, { name: 'some flat shiny brown seeds', note: 'Slippery as if they were wet. They go slimy in water.', crop: 'flax', wet: 9 }], gather: 'They pulled up whole, roots and all, with the dry cases rattling.' },
  elder: { re: /\bsmall hard seeds\b|\belder/i, ripe: 190, again: 110, look: ['a soft green shoot with leaves in fives', 'a lanky bush with flat plates of tiny cream flowers that smell sweet and a little of cat', 'a bush hung with heavy flat bunches of small black berries on red stalks'],
    gives: [{ name: 'a bunch of small black berries', note: 'Dozens on one stalk, tight with dark purple juice that stains whatever it touches. There is a dusty bloom on the skins.', wet: 86 }], gather: 'The whole bunch came away at once and stained his hands purple.' },
  apple: { re: /\b(shiny brown )?pips?\b|\bapple\b.*\bseeds?\b/i, ripe: 330, again: 170, look: ['one thin stem with a few toothed leaves', 'a thin crooked little tree with pink and white flowers on it', 'a small crooked tree with hard round fruits on it, green and red'],
    gives: [{ name: 'three small hard round fruits', note: 'Green on one side and red on the other. So sour that his eyes shut by themselves, and sweet a while after.', wet: 84, fruit: true }], gather: 'He twisted one and it came off in his hand, and two more fell on him.' },
  hop: { re: /\bpapery green cones?\b|\bhops?\b/i, ripe: 150, again: 120, look: ['a rough shoot feeling about in the air for something to hold', 'a long rough climbing stem, winding round whatever is near it, always the same way', 'a tangle of climbing stems hung all over with papery green cones'],
    gives: [{ name: 'some papery green cones', note: 'Light and papery, with sticky yellow dust between the scales. It smells strong, green and bitter, and it makes him want to yawn.', crop: 'hop', wet: 40 }], gather: 'They came off by the handful and left yellow dust on his fingers.' },
  hemp: { re: /\b(hemp|cannabis|marijuana|weed)\b.*\bseeds?\b|\bseeds?\b.*\b(hemp|cannabis|marijuana)\b/i, ripe: 36, again: 18, look: ['a straight stem with toothed leaves, five and seven fingers to each', 'a tall stem with leaves like open hands, and pale tufts starting where they join it', 'taller than he is, with thick sticky heads that he can smell from the path'],
    gives: [{ name: 'hemp stalks', note: 'Long and green, and stringy when they are pulled.', wet: 70, fibre: true }, { name: 'cannabis flowers (fresh)', note: 'Sticky green heads with a strong smell.', wet: 78 }, { name: 'some small round hemp seeds', note: 'Grey-brown and marbled, each no bigger than a grain of grit. They fell out of the heads.', crop: 'hemp', wet: 10 }], gather: 'The stalks were too tough to snap. He bent them over and worried them until they came, and the heads left his hands sticky.' },
};
export const cropOf = (it) => (it && CROPS[it.crop] ? it.crop : Object.keys(CROPS).find((k) => CROPS[k].re.test((it && it.name) || '')) || null);
export const share = (c) => (c.grown || 0) / CROPS[c.species].ripe;
export const isRipe = (c) => !!(c && CROPS[c.species]) && !c.dud && c.cond !== 'dead' && share(c) >= 1;
export function cropLook(c) { const L = CROPS[c.species].look, s = share(c); return s < 0.07 ? 'a patch of bare earth with something just showing' : s < 0.5 ? L[0] : s < 1 ? L[1] : L[2]; }
export function cropGrow(c, w, damp, dt) { const t = w && Number.isFinite(w.tempC) ? w.tempC : 10; return Math.min(CROPS[c.species].ripe * 1.05, (c.grown || 0) + dt * (c.cond === 'wilting' ? 0 : (0.75 + 0.45 * Math.min(1, damp)) * (t < 1 ? 0.2 : t < 6 ? 0.55 : t < 12 ? 0.9 : 1.25))); }
// he takes what is ripe
export function cut(req, targets) {
  const t = targets.find((x) => x.type === 'made' && x.c && x.c.kind === 'plant' && CROPS[x.c.species]); if (!t || !/\b(pick\w*|gather\w*|cut\w*|harvest\w*|pull\w*|take|collect\w*|reap\w*|strip\w*|shake)\b/i.test(req.intent)) return null; const K = CROPS[t.c.species];
  if (!isRipe(t.c)) return { fact: `There was nothing on it to take yet. It is ${cropLook(t.c)}.` };
  return { fact: K.gather, made: K.gives.map((g) => ({ traits: [], ...g })), plant: t.c.id, gone: !!K.annual, back: K.annual ? 0 : K.ripe - K.again };
}
export const cutPlant = (creations, r) => (r && r.plant ? creations.flatMap((c) => (c.id !== r.plant ? [c] : r.gone ? [] : [{ ...c, grown: r.back }])) : creations);
