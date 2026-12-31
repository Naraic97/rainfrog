// Things that happen on the island by themselves. Every one has a cause that is really there (the wind, the rain, the frost, the sea, an animal
// going by), happens where it could happen, and leaves something behind. Nobody tells the frog. He finds a thing only by passing close to it, and
// what nobody finds rots, melts or blows away.
import { wide, K } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
import { nearWater, underBuilding, bareHeight, heightAt } from '../../docs/terrain.js';
import { TREES as REAL, clearingLayout } from '../../docs/trees.js';

const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const S = (shape, size, pos, color, rot = [0, 0, 0], seg = 8) => ({ shape, size, pos, rot: rot.map(wrap), color, metal: 0, glow: false, seg });
const ring = (n, r, y, s, cols, tilt = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return S('cylinder', s, [Math.cos(a) * r, y + (i % 3) * 0.015, Math.sin(a) * r], cols[i % cols.length], [1.5708, 0, a + tilt + (i % 2 ? 0.25 : -0.2)], 5); });
// real trees, where they stand: x, z, and the place they are nearest to
const TREES = [[-1.2, -12.6, "shrine"], [-2.9, -13.8, "shrine"], [-7.3, 9.9, "radio"], [0.4, 9.8, "puddle"], [1.6, -10.7, "mailbox"], [3, -13.6, "shallows"], [-10.1, 10.6, "radio"], [-12.2, 8.4, "radio"], [8.5, 10.6, "berrybush"], [0, 5.4, "bugpatch"], [-5, 9.9, "radio"], [0.9, -13.3, "shallows"], [-1.9, 9.8, "bugpatch"], [2.1, 11.1, "puddle"], [-5.4, 11.4, "radio"], [-13.4, -4.4, "workshop"], [5.6, 11.5, "puddle"], [-14.6, -0.5, "workshop"], [-8.4, -12, "shrine"], [2.7, 8.9, "puddle"]].map(([x, z, by]) => { const p = wide(x, z); return [p.x, p.z, by]; });
const shroom = (x, z, h, tilt) => [S('cylinder', [0.045, h, 0.045], [x, h / 2, z], '#e6e0cf', [tilt, 0, tilt * 0.6]), S('dome', [0.2, 0.1, 0.2], [x + tilt * 0.05, h - 0.01, z + tilt * 0.1], '#a79ac6', [tilt, 0, 0]), S('torus', [0.17, 0.09, 0.17], [x + tilt * 0.05, h - 0.005, z + tilt * 0.1], '#4a63a8', [1.5708 + tilt, 0, 0]), S('sphere', [0.045, 0.045, 0.045], [x + tilt * 0.05, h + 0.09, z + tilt * 0.1], '#d8cfe8')];
export const MAGIC_RE = /\bblue-stained mushrooms?\b/i;
export const isMagic = (it) => !!(it && (it.magic || MAGIC_RE.test(it.name || '')));

// c: wind (km/h now), blow (hours of strong wind lately), wet (mm of rain in about the last twelve hours), frost (hours below freezing), t (temperature), month, night, sea (hours of rough sea)
// p: chance in an hour while it could happen. gap: hours before it can happen again. life: hours until it is gone.
// One candidate per orange patch (FLOWERS index 4).
const patches = new Map();
for (const f of clearingLayout().flowers) {
  if (f.col !== 4 || patches.has(f.patch)) continue;
  const { x, z } = wide(f.x, f.z);
  if (!underBuilding(x, z, .4) && !nearWater(x, z, .1) && !life.inHome({ x, z })) patches.set(f.patch, { x, z });
}
const poppies = [...patches.values()];
export const HAPPENS = [
  { id: 'poppy-bloom', crop: 'greypoppy', from: 'poppies', independent: true, p: .0075, gap: 72, life: 72, when: () => poppies.length > 0,
    name: 'a grey poppy with a dry seed head', note: 'One pale lilac flower among the orange poppies. A round seed head rattles on the grey stem beside it.',
    model: [S('cylinder', [.018,.64,.018], [0,.32,0], '#849c88'), S('cylinder', [.014,.46,.014], [.09,.23,0], '#849c88'),
      S('sphere', [.09,.11,.09], [.09,.48,0], '#b7b39a'), ...[0,1,2,3].map(i => S('sphere', [.16,.055,.16], [.07*Math.cos(i*1.571),.65,.07*Math.sin(i*1.571)], '#dbbde5')),
      S('sphere', [.075,.055,.075], [0,.68,0], '#49395b')] },
  { id: 'nest', once: true, from: 'tree', p: 0.12, life: 400, when: (c) => c.wind >= 24 && (c.month >= 8 || c.month <= 2), name: "an empty bird's nest", note: 'Small and round and light. Thin twigs, dry grass, moss and fine hairs go round and round, over and under each other. Nothing is tied, and it holds.', model: [S('dome', [0.62, 0.09, 0.62], [0, 0, 0], '#5b4830'), S('torus', [0.5, 0.42, 0.5], [0, 0.09, 0], '#6d563a', [1.5708, 0, 0]), S('torus', [0.47, 0.34, 0.47], [0.01, 0.15, 0], '#836844', [1.5708, 0, 0]), ...ring(13, 0.29, 0.07, [0.03, 0.34, 0.03], ['#7a5c3c', '#8f7048', '#5f4a30']), ...ring(12, 0.27, 0.15, [0.026, 0.32, 0.026], ['#b3965f', '#6f553a', '#a08450'], 0.4), S('sphere', [0.13, 0.13, 0.13], [0.1, 0.09, 0.08], '#7d8f52'), S('sphere', [0.11, 0.11, 0.11], [-0.09, 0.09, -0.05], '#d9cdb4')] },
  { id: 'branch', from: 'tree', p: 0.14, gap: 60, life: 200, when: (c) => c.wind >= 34, name: 'a torn branch', note: 'As long as you and still green inside, with a ragged end where it came away.', model: [S('frustum', [0.1, 1.0, 0.05], [0, 0.07, 0], '#6a4d36', [0, 0, 1.5]), S('cylinder', [0.04, 0.4, 0.04], [0.2, 0.12, 0.13], '#745740', [0.9, 0, 1.2]), S('sphere', [0.22, 0.22, 0.22], [0.42, 0.14, 0.1], '#5b8c50'), S('sphere', [0.16, 0.16, 0.16], [0.28, 0.15, 0.27], '#6a9455')] },
  { id: 'dung', from: 'ground', p: 0.05, gap: 70, life: 90, at: ['hill', 'log', 'wood', 'berrybush'], when: (c) => c.night, name: 'a twist of fox dung', note: 'Dark, twisted to a point at one end, with fur and tiny bones in it. The smell of it goes right up into the head.', model: [S('capsule', [0.13, 0.34, 0.13], [0, 0.07, 0], '#3b3128', [0, 0.3, 1.5]), S('capsule', [0.12, 0.24, 0.12], [0.16, 0.07, 0.12], '#463a2e', [0, -0.5, 1.5]), S('cone', [0.1, 0.16, 0.1], [-0.24, 0.07, -0.05], '#332a22', [0, 0.3, 1.5]), S('box', [0.05, 0.015, 0.015], [0.05, 0.14, 0.02], '#d8d0bd', [0, 0.6, 0.2])] },
  { id: 'cones', from: 'pine', p: 0.14, gap: 40, life: 300, when: (c) => c.wind >= 20 || (c.wind >= 12 && c.hour % 8 === 0), name: 'two pine cones', note: 'Woody and open, every scale the same as the last and set round in a twist.', model: [0, 1].flatMap((k) => [0, 1, 2, 3].map((i) => S('cone', [0.2 - i * 0.035, 0.1, 0.2 - i * 0.035], [k * 0.27 - 0.13, 0.06 + i * 0.05, k * 0.08], i % 2 ? '#8a6240' : '#6f4c31'))) },
  { id: 'keys', from: 'tree', p: 0.06, gap: 120, life: 200, when: (c) => c.wind >= 18 && (c.month >= 8 || c.month <= 1), name: 'a bunch of winged seeds', note: 'Flat brown seeds, each with one thin wing. They turn as they fall.', model: Array.from({ length: 6 }, (_, i) => S('box', [0.24, 0.012, 0.07], [Math.cos(i * 1.05) * 0.14, 0.03 + i * 0.012, Math.sin(i * 1.05) * 0.14], i % 2 ? '#b08a52' : '#8f6b3d', [0.1, -i * 1.05, 0.15])) },
  { id: 'feather', at: ['hill', 'puddle', 'shrine', 'mailbox', 'log', 'pond'], p: 0.03, gap: 70, life: 90, when: (c) => !c.night && c.wind < 40, name: 'a long grey feather', note: 'Stiff down the middle and soft at the edges. If the edge is pulled apart it closes again under a finger. The end of the shaft is hollow.', model: [S('cylinder', [0.025, 0.72, 0.025], [0, 0.03, 0], '#e9e4d6', [0, 0, 1.5708]), S('box', [0.5, 0.012, 0.09], [0.09, 0.03, 0.05], '#7d8590', [0, 0.05, 0]), S('box', [0.48, 0.012, 0.07], [0.1, 0.032, -0.045], '#959ca6', [0, -0.05, 0]), S('box', [0.13, 0.013, 0.13], [0.33, 0.034, 0], '#5c636d', [0, 0.78, 0])] },
  { id: 'fur', at: ['berrybush'], p: 0.2, gap: 40, life: 90, when: (c) => c.night, name: 'a tuft of soft brown fur', note: 'Caught on the thorns. Very fine, warm to hold, and it clings to itself when it is rolled.', model: [S('sphere', [0.26, 0.26, 0.26], [0, 0.1, 0], '#a5825c'), S('sphere', [0.2, 0.2, 0.2], [0.14, 0.09, 0.05], '#b8966d'), S('sphere', [0.17, 0.17, 0.17], [-0.13, 0.08, -0.04], '#8f6e4b')] },
  { id: 'spine', at: 'quill', p: 0.16, gap: 160, life: 200, when: (c) => c.quill, name: 'one loose hedgehog spine', note: 'Banded pale and dark, stiff, light and very sharp at the end. Hollow, by the weight of it.', model: [S('frustum', [0.035, 0.3, 0.03], [-0.13, 0.03, 0], '#3f2e22', [0, 0, 1.5708]), S('frustum', [0.03, 0.18, 0.024], [0.1, 0.03, 0], '#d8c19a', [0, 0, 1.5708]), S('cone', [0.024, 0.16, 0.024], [0.27, 0.03, 0], '#3f2e22', [0, 0, -1.5708])] },
  { id: 'washed-flint', at: ['hill', 'burrow', 'shrine'], p: 0.12, gap: 170, life: 900, when: (c) => c.wet >= 6, name: 'a knobbly flint', note: 'The rain has washed the earth off it. White and chalky outside, and where one knob is broken, black and smooth as water.', model: [S('sphere', [0.34, 0.34, 0.34], [0, 0.14, 0], '#d8d3c6'), S('sphere', [0.24, 0.24, 0.24], [0.2, 0.12, 0.05], '#c9c3b4'), S('sphere', [0.2, 0.2, 0.2], [-0.16, 0.12, 0.1], '#e0dccf'), S('cylinder', [0.17, 0.03, 0.17], [0.31, 0.13, 0.06], '#26282c', [0, 0, 1.4])] },
  { id: 'blue-clay', at: ['puddle', 'shallows'], p: 0.12, gap: 200, life: 240, when: (c) => c.wet >= 8, name: 'a lump of blue-grey clay', note: 'A bank has slipped in the wet and there it was. Finer than the red clay and quite another colour.', model: [S('sphere', [0.4, 0.4, 0.4], [0, 0.13, 0], '#7f8f9e'), S('sphere', [0.26, 0.26, 0.26], [0.2, 0.1, 0.08], '#8d9cab'), S('sphere', [0.22, 0.22, 0.22], [-0.2, 0.08, -0.05], '#73828f')] },
  { id: 'ice', at: ['puddle'], p: 0.35, gap: 60, life: 60, melts: true, when: (c) => c.frost >= 3, name: 'a sheet of clear ice', note: 'Come away whole from the edge of the puddle. Everything behind it looks bent. It is so cold it sticks to a wet hand.', model: [S('box', [0.62, 0.035, 0.46], [0, 0.03, 0], '#cfe6ee', [0, 0.2, 0]), S('box', [0.34, 0.034, 0.4], [0.3, 0.032, 0.1], '#dcf0f5', [0, 0.7, 0])] },
  { id: 'shell', at: ['log', 'mailbox', 'burrow'], p: 0.05, gap: 150, life: 400, when: (c) => c.wet >= 2, name: 'an empty snail shell', note: 'Nobody in it. The line on it goes round and round into the middle and never crosses itself.', model: [S('sphere', [0.26, 0.26, 0.26], [0, 0.12, 0], '#c79a63'), S('torus', [0.17, 0.12, 0.17], [0, 0.13, 0.1], '#8a5f38'), S('torus', [0.08, 0.12, 0.08], [0, 0.13, 0.13], '#6f4a2b'), S('sphere', [0.13, 0.13, 0.13], [0.13, 0.07, 0], '#dcbd8f')] },
  { id: 'drift', at: ['shore', 'sands'], p: 0.16, gap: 90, life: 500, when: (c) => c.sea >= 3, name: 'a piece of driftwood', note: 'Grey, smooth and salty, and much lighter than it looks. There is a hole right through it.', model: [S('frustum', [0.16, 0.8, 0.1], [0, 0.09, 0], '#b8ab98', [0, 0, 1.5]), S('torus', [0.13, 0.14, 0.13], [0.1, 0.13, 0.03], '#8f8371', [1.35, 0, 0]), S('frustum', [0.07, 0.3, 0.04], [-0.2, 0.17, 0.05], '#c7bba8', [0.6, 0, 0.7])] },
  { id: 'big-shell', at: ['shore', 'sands'], p: 0.1, gap: 260, life: 900, when: (c) => c.sea >= 4, name: 'a big curled sea shell', note: 'Heavy and pink inside. When it is held close there is a sound in it, like the water but further off.', model: [S('cone', [0.32, 0.4, 0.32], [0.05, 0.15, 0], '#e6d2b8', [0, 0, -1.3], 12), S('sphere', [0.34, 0.34, 0.34], [-0.12, 0.16, 0], '#d9bd9b'), S('torus', [0.24, 0.16, 0.24], [-0.14, 0.17, 0.12], '#e8a99a', [0.2, 0.3, 0])] },
  // from further off. They come in on the same water as everything else, and nobody says where from
  { id: 'pumice', at: ['shore', 'sands'], p: 0.06, gap: 420, life: 900, when: (c) => c.sea >= 2, name: 'a pale grey stone full of tiny holes', note: 'It weighs next to nothing, and it lies on top of the water like a leaf. No other stone he has met does that.', model: [S('sphere', [0.36, 0.24, 0.3], [0, 0.12, 0], '#a9a8a2'), S('sphere', [0.24, 0.18, 0.22], [0.13, 0.12, 0.07], '#b6b5ae'), ...Array.from({ length: 9 }, (_, i) => S('sphere', [0.035, 0.03, 0.035], [Math.cos(i * 2.4) * 0.12, 0.205 - (i % 3) * 0.02, Math.sin(i * 2.4) * 0.1], '#77766f'))] },
  { id: 'gourd', at: ['shore', 'sands'], p: 0.035, gap: 800, life: 700, when: (c) => c.sea >= 3, name: 'a round hollow gourd', note: 'Hard-skinned, brown and as big as his body, with a crooked stem. Something rattles in it. It came in riding high on top of the waves.', model: [S('sphere', [0.5, 0.46, 0.5], [0, 0.22, 0], '#a87b3c', [0, 0, 0], 14), S('sphere', [0.26, 0.26, 0.26], [0.2, 0.4, 0], '#b58846', [0, 0, 0], 12), S('cylinder', [0.05, 0.16, 0.05], [0.31, 0.54, 0], '#5f4a26', [0, 0, -0.6])] },
  { id: 'cut-cane', once: true, at: ['shore', 'sands'], p: 0.03, life: 900, when: (c) => c.sea >= 3, name: 'a length of thick jointed cane', note: 'Yellow-green, smooth and hollow, and thicker than any reed. One end has broken. The other end has been cut, all round and quite neatly, a long time ago.', model: [S('cylinder', [0.11, 0.4, 0.11], [-0.25, 0.06, 0], '#a9ab55', [0, 0, 1.5708], 10), S('cylinder', [0.11, 0.4, 0.11], [0.16, 0.06, 0], '#b5b45f', [0, 0, 1.5708], 10), S('torus', [0.13, 0.16, 0.13], [-0.045, 0.06, 0], '#7d7d3a', [0, 1.5708, 0]), S('torus', [0.13, 0.16, 0.13], [0.35, 0.06, 0], '#7d7d3a', [0, 1.5708, 0]), S('cylinder', [0.085, 0.012, 0.085], [-0.455, 0.06, 0], '#4d4a22', [0, 0, 1.5708], 10)] },
  { id: 'reed', at: ['marsh', 'pond'], p: 0.08, gap: 130, life: 200, when: (c) => c.wind >= 28, name: 'a snapped dry reed', note: 'Broken off clean. It is a tube, with nothing inside but air, and closed at the joints.', model: [S('cylinder', [0.055, 0.42, 0.055], [-0.22, 0.03, 0], '#cdb87a', [0, 0, 1.5708]), S('cylinder', [0.05, 0.42, 0.05], [0.22, 0.03, 0.02], '#d8c68c', [0, 0.08, 1.5708]), S('cylinder', [0.066, 0.025, 0.066], [0, 0.03, 0], '#9c874f', [0, 0, 1.5708])] },
  { id: 'paper-nest', once: true, from: 'tree', p: 0.05, life: 300, when: (c) => c.wind >= 28 && (c.month >= 9 || c.month <= 2), name: 'a grey papery ball', note: 'Torn open and empty. Thin striped skin outside, and inside row on row of little rooms, every one with six sides.', model: [S('sphere', [0.46, 0.46, 0.46], [0, 0.2, 0], '#b9b1a4'), S('torus', [0.42, 0.12, 0.42], [0, 0.22, 0], '#8f877b', [1.5708, 0, 0]), S('torus', [0.32, 0.12, 0.32], [0, 0.32, 0], '#a49b8e', [1.5708, 0, 0]), S('cylinder', [0.2, 0.05, 0.2], [0.05, 0.4, 0.05], '#6d6458', [0.2, 0, 0.2], 6)] },
  // seeds that come the way seeds do. None of them says what it is
  { id: 'grain', crop: 'barley', at: ['shore', 'sands'], p: 0.09, gap: 400, life: 260, when: (c) => c.sea >= 3, name: 'a few flat striped grains', note: 'Caught in the weed at the edge of the sea. Each is as long as a fingernail, pale and hard, with a broken bristle at one end.', model: Array.from({ length: 7 }, (_, i) => S('sphere', [0.07, 0.04, 0.15], [Math.cos(i * 2.4) * 0.03 * i, 0.03, Math.sin(i * 2.4) * 0.03 * i], i % 2 ? '#d3b270' : '#c09a57', [0, i * 1.7, 0])) },
  { id: 'flaxseed', crop: 'flax', at: ['shore', 'marsh'], p: 0.05, gap: 700, life: 260, when: (c) => c.sea >= 2 || c.wet >= 8, name: 'a few flat shiny brown seeds', note: 'Small, flat and so smooth that they slide off a finger. The wet ones have a slippery skin of their own.', model: Array.from({ length: 9 }, (_, i) => S('sphere', [0.06, 0.02, 0.1], [Math.cos(i * 2.4) * 0.028 * i, 0.02, Math.sin(i * 2.4) * 0.028 * i], i % 2 ? '#6b4423' : '#7d5430', [0, i * 1.3, 0])) },
  { id: 'hopcone', crop: 'hop', at: ['wood', 'marsh', 'log'], p: 0.05, gap: 600, life: 300, when: (c) => c.wind >= 24 && (c.month >= 7 || c.month <= 1), name: 'two papery green cones', note: 'As light as nothing. Under every papery scale there is sticky yellow dust and a tiny seed, and the smell is strong and bitter.', model: [0, 1].flatMap((k) => [0, 1, 2, 3].map((i) => S('cone', [0.17 - Math.abs(i - 1) * 0.035, 0.1, 0.17 - Math.abs(i - 1) * 0.035], [k * 0.24 - 0.12, 0.05 + i * 0.05, k * 0.06], i % 2 ? '#9fb06a' : '#8a9c55', [3.14, 0, 0]))) },
  // a poppy that is not like the others. Only somebody who has taken to growing things gives it a second look, and not for a while yet
  { id: 'greypoppy', crop: 'greypoppy', at: ['hill', 'burrow', 'shrine', 'mailbox'], p: 0.03, gap: 900, life: 500, when: (c) => c.green, name: 'a tall grey stalk with a round dry head', note: 'Not from any of the orange poppies. The stalk is blue-grey and waxy, and the head is as big as his eye, with a flat ribbed lid. When it tips, tiny blue-grey seeds pour from little holes under the lid.', model: [S('cylinder', [0.035, 0.7, 0.035], [-0.12, 0.04, 0], '#8fa89a', [0, 0, 1.5708]), S('sphere', [0.22, 0.2, 0.22], [0.3, 0.1, 0], '#b7b39a'), S('cylinder', [0.19, 0.025, 0.19], [0.42, 0.1, 0], '#8c8468', [0, 0, 1.5708]), S('sphere', [0.035, 0.035, 0.035], [0.46, 0.02, 0.09], '#5f6b84'), S('sphere', [0.035, 0.035, 0.035], [0.5, 0.02, 0.03], '#5f6b84'), S('sphere', [0.035, 0.035, 0.035], [0.47, 0.02, -0.07], '#6d7892')] },
  // Rare in every season. An uncollected patch blocks another.
  { id: 'magic', magic: true, at: ['wood', 'marsh', 'log', 'hill'], independent: true, p: .005, dampP: .0075, gap: 0, life: 34, when: () => true, name: 'three blue-stained mushrooms', note: 'Thin and pale with lilac caps that end in a point. Where one has been knocked it has gone dark blue, and they seem to be a slightly different colour each time you look.', model: [...shroom(0, 0, 0.42, 0.08), ...shroom(0.16, 0.08, 0.3, -0.12), ...shroom(-0.14, 0.1, 0.34, 0.16)] },
];

export const GREEN_FROM = Date.UTC(2027, 0, 7), GREEN_RE = /\b(plants?|seeds?|seedlings?|flowers?|grow\w*|garden\w*|leaves|herbs?|roots?|sprouts?|sow\w*|poppy|poppies)\b/i;
export const MAX_A_DAY = 2, SPACE_H = 4;
const LIFE_SEEN = 34 * H; // they stand until he has found them, and only then begin to go
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const nearestPlace = (x, z) => Object.keys(life.PLACES).filter((id) => !['cafe', 'nook'].includes(id) && !life.PLACES[id].thing).sort((a, b) => near(life.PLACES[a], { x, z }) - near(life.PLACES[b], { x, z }))[0];
// where the top of the tide leaves things: along the line of weed, clear of the water and of the rocks
export function tideLine(id, rnd) {
  const p = life.DRAWN[id], mid = Math.atan2(p.z, p.x); // (the sand and the stones move whole, so the line is found on the first drawing: docs/widen.js)
  for (let i = 0; i < 60; i++) { const a = mid + (rnd() - 0.5) * 0.3, r = 19.6 + rnd() * 3, q = wide(Math.cos(a) * r, Math.sin(a) * r), x = r2(q.x), z = r2(q.z), h = bareHeight(x, z), high = id === 'shore' ? r > 21.2 && r < 22.2 : h > -0.29 && h < -0.14; if (high && heightAt(x, z) - h < 0.01) return { x, z, place: id }; }
  return null;
}
// where it comes to rest: under a real tree, or close by the place, on open ground
export function restingPlace(h, rnd, quill) {
  if (h.from === 'poppies') {
    const spot = poppies[Math.floor(rnd() * poppies.length)];
    return spot ? { ...spot, place: nearestPlace(spot.x, spot.z) } : null;
  }
  if (h.from === 'tree') { const t = TREES[Math.floor(rnd() * TREES.length)]; for (let i = 0; i < 12; i++) { const a = rnd() * 6.283, x = r2(t[0] + Math.cos(a) * 0.95), z = r2(t[1] + Math.sin(a) * 0.95); if (!nearWater(x, z, 0.3) && !underBuilding(x, z, 0.3)) return { x, z, place: t[2], under: true }; } return null; }
  if (h.from === 'pine') { const l = REAL.filter((t) => t.kind === 'pine' && Math.hypot(t.x, t.z) < 15 * K), t = l[Math.floor(rnd() * l.length)]; for (let i = 0; t && i < 12; i++) { const a = rnd() * 6.283, r = 0.8 + rnd() * 0.7, x = r2(t.x + Math.cos(a) * r), z = r2(t.z + Math.sin(a) * r); if (!nearWater(x, z, 0.3) && !underBuilding(x, z, 0.3)) return { x, z, place: nearestPlace(x, z), under: true }; } return null; }
  if (h.at === 'quill') return quill ? { x: r2(quill.x + 0.4), z: r2(quill.z + 0.3), place: nearestPlace(quill.x, quill.z) } : null;
  const id = h.at[Math.floor(rnd() * h.at.length)], p = life.PLACES[id]; if (id === 'sands' || id === 'shore') return tideLine(id, rnd);
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.283, r = 1.3 + rnd() * 1.1, x = r2(p.x + Math.cos(a) * r), z = r2(p.z + Math.sin(a) * r); if (life.inland(x, z) > 1.2 && !underBuilding(x, z, 0.4) && (id === 'pond' || id === 'shallows' || !nearWater(x, z, 0.1)) && !life.inHome({ x, z })) return { x, z, place: id }; }
  return null;
}
// the tree that the sky set alight was never a fire of his
const OWN_ASH = 'in the ash where your fire was', TREE_ASH = 'in the ash at the foot of a burnt tree', byTree = (m, l) => (m.fires || []).some((f) => f.tree && Math.hypot(f.x - l.x, f.z - l.z) < 2.5);
export function burntTree(m) { // what was told before that was put right
  const wrong = (m.out || []).filter((i) => i.at2 === OWN_ASH && byTree(m, i)); if (!wrong.length) return m; const names = wrong.map((i) => i.name);
  return { ...m, out: m.out.map((i) => (wrong.includes(i) ? { ...i, at2: TREE_ASH, ...(i.src && i.src.where === OWN_ASH ? { src: { ...i.src, where: TREE_ASH } } : {}) } : i)), events: (m.events || []).map((e) => (e.label && /in the ash where (?:your|his) fire was$/.test(e.label) && names.some((n) => e.label.includes(n)) ? { ...e, label: e.label.replace(/in the ash where (?:your|his) fire was$/, TREE_ASH) } : e)) };
}
const atWords = (l, m = {}) => { if (!life.PLACES[l.place]) return l.place === 'fire' ? (byTree(m, l) ? TREE_ASH : OWN_ASH) : 'on the ground'; const n = life.PLACES[l.place].name; return l.under ? `under a tree near ${n}` : `by ${n}`; };

export function happenStep(sim, m, now, rnd = Math.random, keep = 400) {
  const w = m.weather || {}, s = m.hap || { at: now, wet: 0, blow: 0, sea: 0, frost: 0, last: {}, days: [], n: 1 }, dt = Math.min(3, (now - s.at) / H);
  let lying = m.lying || [], out = m.out || [], events = m.events || [], extra = {};
  const p = life.pose(sim, now), q = life.quillAt(now, sim.seed || 1337, sim.qctx || {});
  // what has not been found does not wait for ever, and nor does what he saw and left where it lay
  const t = Number.isFinite(w.tempC) ? w.tempC : 9, alive = (l) => (now < l.goneAt || (l.magic && !l.seen)) && !(l.melts && t > 1.5);
  lying = lying.filter(alive); if (out.some((o) => o.wild && !alive(o))) out = out.filter((o) => !o.wild || alive(o));
  // he passes close by: now he has seen it
  if (!p.sleeping) for (const l of lying) if (near(l, p) < 3.2) {
    const { goneAt, melts, under, ...it } = l;
    lying = lying.filter((x) => x !== l);
    out = [...out, { ...it, wild: true, goneAt: l.magic ? now + LIFE_SEEN : goneAt, melts, at2: atWords(l, m), leftAt: l.at, seen: { key: 'found', text: 'just as you found it', at: now } }];
    events = [...events, { t: now, kind: 'found', label: `came across ${l.name} lying ${atWords(l, m).replace('your fire', 'his fire')}`, text: l.note }].slice(-keep);
    extra = { cameAcross: { id: l.id, at: now } };
  }
  // the blue-stained ones come so seldom: if he left them where they stood, they cross his mind once more some hours later, and then no more.
  // counted from when he first found them, since passing by them again puts seen.at back to now
  { const l = extra.cameAcross || p.sleeping || (m.cameAcross && !m.cameAcross.thought) ? null : out.find((o) => o.wild && o.magic && !o.again && now - (o.goneAt - LIFE_SEEN) > 5 * H && o.goneAt - now > 2 * H && near(o, p) > 3.2); if (l) { out = out.map((o) => (o === l ? { ...o, again: true } : o)); extra = { cameAcross: { id: l.id, at: now, again: true } }; } }
  if (dt < 0.15 && m.hap) return { ...m, lying, ...(out !== m.out && (m.out || out.length) ? { out } : {}), events, ...extra };
  const wind = Number(w.windKmh) || 0, fade = Math.exp(-dt / 12), mm = { drizzle: 0.3, rain: 1.4, storm: 4, snow: 0.3 }[w.kind] || 0;
  const n = { ...s, at: now, wet: (s.wet + Math.max(mm, Number(w.rainMm) || 0) * dt) * fade, blow: wind >= 24 ? s.blow + dt : 0, sea: wind >= 26 ? s.sea + dt : Math.max(0, s.sea - dt * 0.5), frost: t <= -0.3 ? s.frost + dt : Math.max(0, s.frost - dt * 2), last: { ...s.last }, days: s.days.filter((x) => now - x < 24 * H) };
  const hour = new Date(now).getUTCHours(), c = { wind, wet: n.wet, sea: n.sea, frost: n.frost, t, month: new Date(now).getUTCMonth(), night: life.daylight(now) < 0.3, hour, quill: !!q.visiting, green: now >= GREEN_FROM && (m.interests || []).some((i) => GREEN_RE.test(i.name || '') && (i.strength || 0) >= 2) };
  const eligible = h => h.when(c) && !(h.once && n.last[h.id]) &&
    now - (n.last[h.id] || 0) >= (h.gap || 0) * H &&
    !lying.some(l => l.of === h.id || (h.magic && l.magic)) &&
    !(h.independent && out.some(o => o.wild && (o.of === h.id || (h.magic && o.magic))));
  const damp = n.wet >= 1 || ['rain', 'drizzle', 'storm', 'mist', 'fog'].includes(w.kind);
  function trySpawn(h) {
      const rate = damp && h.dampP ? h.dampP : h.p;
    if (rnd() >= 1 - Math.pow(1 - rate, dt)) return false;
    const spot = restingPlace(h, rnd, q); if (!spot) return false;
    const it = { id: `w${n.n}`, of: h.id, name: h.name, note: h.note, ...(h.crop ? { crop: h.crop } : {}), at: now, uses: 0, goneAt: now + h.life * H, ...(h.melts ? { melts: true } : {}), ...(h.magic ? { magic: true } : {}), model: { v: 1, parts: h.model }, ...spot };
    n.n += 1; n.last[h.id] = now; if (!h.independent) n.days.push(now); lying = [...lying, it];
    if (['tree', 'pine'].includes(h.from) && !p.sleeping && near(it, p) < 7) events = [...events, { t: now, kind: 'weathered', label: 'something came down out of a tree close by', text: null }].slice(-keep);
    return true;
  }
  // These two rolls neither consume nor wait for ordinary discovery slots.
  for (const h of HAPPENS) if (h.independent && eligible(h)) trySpawn(h);
  if (n.days.length < MAX_A_DAY && !(n.days.length && now - Math.max(...n.days) < SPACE_H * H)) {
    const can = HAPPENS.filter(h => !h.independent && eligible(h)).sort(() => rnd() - 0.5);
    for (const h of can) if (trySpawn(h)) break;
  }
  return { ...m, hap: n, lying, ...(out !== m.out && (m.out || out.length) ? { out } : {}), events, ...extra };
}
// bugs that have turned up somewhere: he sees them if he comes by, and stops for a few mouthfuls if he has room for them and nothing else in hand
export function bugStep(sim, m, now, keep = 400) {
  const b = life.bugsOut(sim, now), p = life.pose(sim, now); if (!b || m.bugsSeen === b.id || p.sleeping || life.atSail(sim) || life.ashore(p) || life.inHome(p) || near(b, p) > (b.kind === 'swarm' ? 8 : 3.6)) return { sim, m };
  const P = life.PLACES[b.place], where = P.thing && !life.knows(sim, b.place) ? 'the trees' : P.name, eats = (sim.needs || {}).belly < 82 && !m.pendingTry && !m.bookRun && !(sim.queue || []).some((q) => ['work', 'snack', 'sail'].includes(q.a));
  return { sim: eats ? { ...sim, queue: [{ a: 'snack', bugs: b.kind, place: b.place, x: r2(b.x), z: r2(b.z) }, ...(sim.queue || [])].slice(0, 6) } : sim, m: { ...m, bugsSeen: b.id, events: [...(m.events || []), { t: now, kind: 'found', label: `came across ${life.BUGS[b.kind].here.replace(/, which.*$/, '')} by ${where}`, text: null }].slice(-keep) } };
}
export function foundLines(m) {
  const c = m.cameAcross; if (!c || c.thought) return [];
  const it = (m.out || []).find((o) => o.id === c.id); if (!it) return [];
  if (c.again) return [`Something you saw earlier has come back into your head: [${it.id}] ${it.name}, ${it.at2}. You left them where they were. You find you are wondering whether they are still the colour they were. It is only a thought. You can go and look, let it go, or PICK UP (its id).`];
  const and = it.came && c.and && (m.out || []).find((o) => o.id === c.and); if (and) return [`You have just come across two things that were not here before, ${it.at2}: [${and.id}] ${and.name} (${and.note}) and [${it.id}] ${it.name} (${it.note}) You do not know how they came there.`];
  if (it.came) return [`You have just come across something that was not here before: [${it.id}] ${it.name}, ${it.at2}. ${it.note} You do not know how it came there.`];
  return [`You have just come across something that was not here before: [${it.id}] ${it.name}, lying ${it.at2}. ${it.note} Nobody left it for you. It is only there. You can look, leave it, or PICK UP (its id).`];
}

// one of them, let fall just here by somebody passing
export function dropAt(m, id, at, now) {
  const h = HAPPENS.find((x) => x.id === id), s = m.hap; if (!h || !s || (m.lying || []).some((l) => l.of === id)) return m;
  return { ...m, hap: { ...s, n: s.n + 1 }, lying: [...(m.lying || []), { id: `w${s.n}`, of: id, name: h.name, note: h.note, at: now, uses: 0, goneAt: now + h.life * H, model: { v: 1, parts: h.model }, x: at.x, z: at.z, y: 0, place: at.place || 'open' }] };
}

// a bed of them that one of them planted has come up, all by itself, at that place
export function cropAt(m, place, now = Date.now(), rnd = Math.random) {
  const h = HAPPENS.find((x) => x.magic), spot = restingPlace({ at: [place] }, rnd, null); if (!spot) return m; const s = m.hap;
  return { ...m, hap: { ...s, n: s.n + 1 }, lying: [...(m.lying || []), { id: `w${s.n}`, of: h.id, name: h.name, note: h.note, at: now, uses: 0, goneAt: now + h.life * H, magic: true, model: { v: 1, parts: h.model }, ...spot }] };
}
