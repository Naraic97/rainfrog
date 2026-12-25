import { isLot, countOf, tied, sticksModel, woodsOf } from './sticks.js';
// A few objects are drawn by hand, because the model that designs the rest keeps getting them wrong.
// Each is a list of simple parts, in the same format as every other model (about 1 unit across, resting on y = 0).
const G = '#4f8a4a', GD = '#3c6e38', GL = '#6aa35d', FIB = '#e3d6b1', TIE = '#d8c9a0', CUT = '#c9b886', LEAF = '#5c8a47';
const lie = (shape, size, pos, color, extra = {}) => ({ shape, size, pos, rot: [0, 0, 1.5708], color, metal: 0, glow: false, seg: 8, ...extra });

// a bundle of long vines lying on the ground, tied once with cord, one end frayed into pale fibres, a loose curl and two leaves
const VINES = [
  lie('cylinder', [0.07, 0.95, 0.07], [0, 0.035, 0], G),
  lie('cylinder', [0.06, 0.9, 0.06], [0.03, 0.035, 0.085], GD),
  lie('cylinder', [0.065, 0.92, 0.065], [-0.02, 0.035, -0.085], GL),
  lie('cylinder', [0.06, 0.85, 0.06], [0, 0.098, 0.043], G),
  lie('cylinder', [0.055, 0.8, 0.055], [0.05, 0.098, -0.043], GD),
  { shape: 'torus', size: [0.23, 0.1, 0.23], pos: [-0.14, 0.085, 0], rot: [0, 1.5708, 0], color: TIE, metal: 0, glow: false, seg: 0 },
  { shape: 'torus', size: [0.23, 0.1, 0.23], pos: [-0.105, 0.085, 0], rot: [0, 1.5708, 0], color: TIE, metal: 0, glow: false, seg: 0 },
  { shape: 'sphere', size: [0.05, 0.05, 0.05], pos: [-0.12, 0.2, 0], rot: [0, 0, 0], color: TIE, metal: 0, glow: false, seg: 0 },
  lie('cylinder', [0.07, 0.012, 0.07], [-0.476, 0.035, 0], CUT, { seg: 8 }),
  lie('cylinder', [0.065, 0.012, 0.065], [-0.496, 0.035, -0.085], CUT, { seg: 8 }),
  { shape: 'box', size: [0.2, 0.012, 0.012], pos: [0.56, 0.05, 0.03], rot: [0, 0.22, 0.03], color: FIB, metal: 0, glow: false, seg: 0 },
  { shape: 'box', size: [0.18, 0.012, 0.012], pos: [0.55, 0.07, -0.03], rot: [0, -0.28, -0.05], color: FIB, metal: 0, glow: false, seg: 0 },
  { shape: 'box', size: [0.17, 0.012, 0.012], pos: [0.55, 0.035, 0], rot: [0, 0.05, 0.1], color: FIB, metal: 0, glow: false, seg: 0 },
  { shape: 'torus', size: [0.24, 0.1, 0.24], pos: [0.26, 0.02, 0.28], rot: [1.5708, 0, 0.4], color: G, metal: 0, glow: false, seg: 0 },
  { shape: 'box', size: [0.13, 0.008, 0.07], pos: [-0.3, 0.145, 0.04], rot: [0, 0.5, 0.1], color: LEAF, metal: 0, glow: false, seg: 0 },
  { shape: 'box', size: [0.12, 0.008, 0.065], pos: [0.26, 0.135, -0.05], rot: [0, -0.6, -0.05], color: GL, metal: 0, glow: false, seg: 0 },
];

// a cut willow twig: slender, greenish-brown, gently curved, a clean pale cut at one end and small buds set alternately along it
const BARK = '#7d8449', BARK2 = '#8f9455', BUD = '#c9b45c';
const TWIG = [
  { shape: 'cylinder', size: [0.05, 0.36, 0.05], pos: [-0.33, 0.04, 0.03], rot: [0, 0.16, 1.5708], color: BARK, metal: 0, glow: false, seg: 8 },
  { shape: 'cylinder', size: [0.043, 0.36, 0.043], pos: [0, 0.04, 0], rot: [0, 0, 1.5708], color: BARK2, metal: 0, glow: false, seg: 8 },
  { shape: 'frustum', size: [0.036, 0.36, 0.018], pos: [0.33, 0.045, 0.03], rot: [0, -0.16, -1.5], color: BARK, metal: 0, glow: false, seg: 8 },
  { shape: 'cylinder', size: [0.048, 0.012, 0.048], pos: [-0.51, 0.04, 0.06], rot: [0, 0.16, 1.5708], color: '#e6dcae', metal: 0, glow: false, seg: 8 },
  ...[-0.36, -0.2, -0.05, 0.1, 0.24, 0.37].map((x, i) => ({ shape: 'capsule', size: [0.026, 0.075, 0.026], pos: [x, 0.066, i % 2 ? 0.026 : -0.016], rot: [i % 2 ? 0.35 : -0.35, 0, -1.05], color: BUD, metal: 0, glow: false, seg: 0 })),
];
// a small heap of river pebbles: worn round and a little flat, every one a different size and grey, a few rolled off to the side
const PEB = ['#8d9092', '#a3a29b', '#74797c', '#b2aca0', '#868a86', '#9a948a', '#6c7276'];
const PEBBLES = [[0, 0.09, 0, 0.3, 0.18, 0.25], [-0.27, 0.08, 0.07, 0.26, 0.16, 0.22], [0.25, 0.075, 0.1, 0.24, 0.15, 0.2], [0.08, 0.07, -0.24, 0.25, 0.14, 0.2], [-0.17, 0.065, -0.2, 0.2, 0.13, 0.17], [-0.05, 0.07, 0.27, 0.23, 0.14, 0.18], [0.1, 0.21, 0.02, 0.23, 0.14, 0.19], [-0.13, 0.2, 0.04, 0.19, 0.12, 0.17], [0.46, 0.05, -0.1, 0.15, 0.1, 0.13], [-0.45, 0.045, -0.12, 0.13, 0.09, 0.11], [0.34, 0.045, 0.36, 0.13, 0.09, 0.12]]
  .map(([x, y, z, a, b, c], i) => ({ shape: 'sphere', size: [a, b, c], pos: [x, y, z], rot: [0, i * 1.3, (i % 3 - 1) * 0.12], color: PEB[i % PEB.length], metal: 0, glow: false, seg: 0 }));
// a piece of charcoal: a short burnt end of branch, cracked across, with greyer broken ends and a few crumbs
const COAL = '#26262a', ASH = '#55555a';
const CHARCOAL = [
  { shape: 'frustum', size: [0.215, 0.26, 0.13], pos: [-0.2, 0.1, 0.03], rot: [0, 0.14, 1.52], color: COAL, metal: 0, glow: false, seg: 7 },
  { shape: 'cylinder', size: [0.222, 0.2, 0.222], pos: [0.015, 0.108, 0], rot: [0.3, 0.02, 1.57], color: '#303035', metal: 0, glow: false, seg: 6 },
  { shape: 'frustum', size: [0.215, 0.24, 0.16], pos: [0.225, 0.105, 0.02], rot: [0, -0.12, -1.55], color: COAL, metal: 0, glow: false, seg: 7 },
  { shape: 'cylinder', size: [0.13, 0.02, 0.12], pos: [0.345, 0.1, 0.034], rot: [0, -0.12, 1.55], color: ASH, metal: 0, glow: false, seg: 6 },
  { shape: 'cylinder', size: [0.1, 0.02, 0.1], pos: [-0.33, 0.095, 0.046], rot: [0, 0.14, 1.52], color: ASH, metal: 0, glow: false, seg: 6 },
  { shape: 'box', size: [0.09, 0.05, 0.07], pos: [0.36, 0.025, 0.22], rot: [0, 0.6, 0.1], color: COAL, metal: 0, glow: false, seg: 0 },
  { shape: 'box', size: [0.05, 0.035, 0.045], pos: [-0.2, 0.018, 0.27], rot: [0, 1.1, 0], color: '#333338', metal: 0, glow: false, seg: 0 },
];
// a hand drum somebody made with care: a low round frame, a cream skin drawn over it, pegs all round the rim and a loop of strap to hold it by
const HP = (shape, size, pos, rot, mat, color) => ({ shape, size, pos, rot, mat, color, metal: 0, glow: false, seg: 0 });
const HAND_DRUM = [HP('cylinder', [0.9, 0.24, 0.9], [0, 0.12, 0], [0, 0, 0], 'planks', '#8a5f38'), HP('cylinder', [0.94, 0.03, 0.94], [0, 0.255, 0], [0, 0, 0], 'rawhide', '#e6d9b8'), HP('torus', [0.95, 0.12, 0.95], [0, 0.235, 0], [1.5708, 0, 0], 'rawhide', '#d8c79f'),
  ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 + 0.2; return HP('cylinder', [0.05, 0.13, 0.05], [Math.cos(a) * 0.48, 0.16, Math.sin(a) * 0.48], [0, -a, 1.35], 'sticks', '#6b4a2c'); }), HP('torus', [0.24, 0.12, 0.24], [-0.54, 0.12, 0], [0, 0, 0], 'leather', '#7a4c2e')];
const STONE_CUP = [HP('frustum', [0.5, 0.34, 0.78], [0, 0.17, 0], [0, 0, 0], 'stone', '#8c8f8c')];
// a stick with a stone on the end of it, a stick that flies, and a bent stick with a cord. Long and thin, lying down, the point to the right
const WOODY = { hazel: ['#8a6a48', 1], birch: ['#dcd6c8', 1], oak: ['#5c4735', 1.35], pine: ['#94583a', 1], willow: ['#c9b98a', 0.8], ash: ['#8d8a7c', 1.05], yew: ['#7d4a36', 1.05], holly: ['#d9d3bd', 1], beech: ['#8f938f', 1.1], lime: ['#7d7a63', 1] };
const LB = (n, x0, step, d, y) => Array.from({ length: n }, (_, k) => HP('torus', [d, 0.045, d], [x0 + k * step, y, 0], [0, 1.5708, 0], 'cord', TIE));
const shaftOf = (d0, len, x, y, [color, k] = ['#8a6a45', 1], knobs = false, d = d0 * k) => [...(knobs ? [-0.27, 0.05, 0.21].map((q, i) => HP('sphere', [d * 1.35, d * 1.2, d * 1.35], [x + q, y + (i % 2 ? -0.2 : 0.2) * d, d * (i % 2 ? 0.25 : -0.25)], [0, 0, 0], undefined, color)) : []), { ...HP('frustum', [d, len, d * 0.88], [x, y, 0], [0, 0, -1.5708], 'sticks', color), seg: 9 }], STONE_TIP = (len, w, x, y) => HP('chip', [len, 0.03, w], [x, y, 0], [0, 0, 0], undefined, '#4a4f55');
const vane = (z, tilt, y) => HP('sheet', [0.2, 0.008, 0.055], [-0.4, y + (z ? 0.012 : 0.035), z], [tilt, 0, 0], undefined, '#8f9296');
const SPEAR = (w, k) => [...shaftOf(0.036, 1.12, -0.12, 0.03, w, k), STONE_TIP(0.2, 0.085, 0.52, 0.032), ...LB(5, 0.38, 0.015, 0.04, 0.032)];
const ARROW = (tip, plume, w, k) => [...shaftOf(0.022, 0.96, 0, 0.04, w, k), ...(tip ? [STONE_TIP(0.09, 0.055, 0.51, 0.04), ...LB(3, 0.45, 0.01, 0.025, 0.04)] : []), ...(plume ? [vane(0.032, 0.35, 0.04), vane(-0.032, -0.35, 0.04), vane(0, 1.5708, 0.04), ...LB(2, -0.3, 0.01, 0.025, 0.04), ...LB(2, -0.5, 0.01, 0.025, 0.04)] : [])];
const BOW = ([color, k] = ['#8a6a45', 1]) => [HP('bent', [1.1, 0.26, 0.042 * k], [0, 0.03, 0], [-1.5708, 0, 0], undefined, color), HP('cylinder', [0.01, 1.08, 0.01], [0, 0.03, 0.13], [0, 0, 1.5708], 'cord', TIE), HP('torus', [0.05, 0.05, 0.05], [-0.535, 0.03, 0.12], [0, 1.5708, 0], 'cord', TIE), HP('torus', [0.05, 0.05, 0.05], [0.535, 0.03, 0.12], [0, 1.5708, 0], 'cord', TIE), ...[-0.02, 0, 0.02].map((x) => HP('torus', [0.05, 0.05, 0.05], [x, 0.03, -0.128], [0, 1.5708, 0], 'cord', TIE))];
const STONED = /\b(flint|stone|chip|flake|tipped|tip)\b/i, NOT_ONE = /\b(broken|snapped|cracked|bundle|arrows|spears|nothing)\b/i;
const longThing = (n, note, wood) => { const w = WOODY[wood], k = wood === 'oak'; if (NOT_ONE.test(n)) return null; const t = `${n} ${note}`; if (/\barrow\b(?!\s*head)|\bfeathered stick\b/i.test(n)) return ARROW(STONED.test(t), /feather|fletch/i.test(t), w, k); if (/\b(spear|harpoon|flint-tipped stick)\b/i.test(n) && STONED.test(t)) return SPEAR(w, k); return /\bbow$|\bbow (?:with|strung)\b/i.test(n) && !/\b(drill|ribbon|tied in|hair)\b/i.test(n) ? BOW(w) : null; };
// a sheaf of cut nettles: long stalks with toothed-looking leaves in pairs; the same with the leaves off; a little heap of soft tops
const NET = (leaves) => [...Array.from({ length: 6 }, (_, i) => HP('cylinder', [0.026, 0.94, 0.026], [0, 0.03 + (i % 2) * 0.035, (i - 2.5) * 0.045], [0, (i - 2.5) * 0.05, 1.5708], undefined, i % 2 ? '#6b8745' : '#5a7a3c')), ...(leaves ? Array.from({ length: 16 }, (_, i) => HP('cone', [0.1, 0.17, 0.018], [-0.36 + Math.floor(i / 2) * 0.105, 0.075 + (i % 3) * 0.02, (i % 2 ? 1 : -1) * (0.13 + (i % 4) * 0.014)], [i % 2 ? 1.35 : -1.35, 0, i % 3 ? 0.2 : -0.2], undefined, ['#2f5c30', '#3f7238', '#4c8040'][i % 3])) : [HP('cylinder', [0.02, 0.3, 0.02], [0.3, 0.06, 0.12], [0, 0.6, 1.5708], undefined, '#7d9a52')])];
const TOPS = Array.from({ length: 20 }, (_, i) => { const a = i * 2.4, r = 0.055 * Math.sqrt(i); return HP('cone', [0.13, 0.2, 0.022], [Math.cos(a) * r, 0.05 + (20 - i) * 0.006, Math.sin(a) * r], [1.15 * Math.sin(a), -a, -1.15 * Math.cos(a)], undefined, ['#3f7238', '#5a9048', '#76a658'][i % 3]); });
export const HAND_MODELS = [{ re: /\bbunch of nettles\b/i, parts: NET(true) }, { re: /\bbare nettle stalks\b/i, parts: NET(false) }, { re: /\bnettle tops\b/i, parts: TOPS }, { re: /\bhand drum\b/i, parts: HAND_DRUM }, { re: /\bstone cup$/i, parts: STONE_CUP }, { re: /\b(heap|pile|handful|clutch|few|lot|some|cluster)\b.*\bpebbles\b|^(smooth |river |round |small )*pebbles$/i, parts: PEBBLES }, { re: /\b(piece|lump|stick|bit|stub|nub) of (\w+ )?charcoal\b|^charcoal$/i, parts: CHARCOAL }, { re: /\bwillow (cutting|twig)\b/i, parts: TWIG }, { re: /\bvines?\b/i, parts: VINES }];
export const handParts = (name, note = '', wood, of = {}) => { const it = { name: String(name || ''), note, ...(of.woods ? { woods: of.woods } : {}), ...(of.loose ? { loose: true } : {}) }; if (isLot(it)) return sticksModel(countOf(it), tied(it), woodsOf(it)); const l = longThing(it.name, note || '', wood); if (l) return l; const h = HAND_MODELS.find((x) => x.re.test(String(name || ''))); return h ? h.parts : null; };
