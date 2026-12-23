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
export const HAND_MODELS = [{ re: /\bwillow (cutting|twig)\b/i, parts: TWIG }, { re: /\bvines?\b/i, parts: VINES }];
export const handParts = (name, note = '') => { const it = { name: String(name || ''), note }; if (isLot(it)) return sticksModel(countOf(it), tied(it), woodsOf(it)); const h = HAND_MODELS.find((x) => x.re.test(String(name || ''))); return h ? h.parts : null; };
