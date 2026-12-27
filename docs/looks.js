// What each feeling looks like on him, drawn large enough to be told apart from across the garden. Everything not named is 0, which is his plain face. The frog cannot change this file.
// brows: bl, br how high the left and the right one are, tl, tr how they lean (up in the middle below 0, down in the middle above it), b how much they show at all
// eyes: big, lid how far the upper lid is down, slant the lid's own lean, cheek how far the lower lid is up (a smile that reaches the eyes), wink one eye shut half, pup the pupil, glint the light in it, gx, gy where they look, dart
// mouth: grin, lop (one corner up), small, frown, wavy, flat, open. body: roll, lean (forward above 0), low, bounce, sway, shake
const L = {
  delighted: { b: 1, bl: 0.09, br: 0.09, cheek: 0.55, glint: 0.8, pup: 0.1, grin: 1, open: 0.75, bounce: 1, lean: -0.06 },
  happy: { cheek: 0.6, glint: 0.4, grin: 1, sway: 0.6, lean: -0.03 },
  excited: { b: 1, bl: 0.14, br: 0.14, big: 0.17, glint: 0.9, pup: 0.14, grin: 0.9, open: 0.9, bounce: 1.6 },
  proud: { b: 1, bl: 0.05, br: 0.05, tl: -0.06, tr: -0.06, lid: 0.42, grin: 0.5, lop: 0.5, gy: 0.1, lean: -0.17, low: -0.08 },
  cheerful: { cheek: 0.35, grin: 0.75, sway: 0.35 },
  fond: { lid: 0.3, cheek: 0.25, pup: 0.16, glint: 0.7, grin: 0.5, roll: 0.13, sway: 0.4 },
  grateful: { b: 1, bl: 0.05, br: 0.05, tl: -0.4, tr: -0.4, lid: 0.25, cheek: 0.2, glint: 0.8, grin: 0.6, lean: 0.1 },
  content: { lid: 0.45, cheek: 0.5, grin: 0.35, sway: 0.2 },
  hopeful: { b: 1, bl: 0.13, br: 0.13, tl: -0.5, tr: -0.5, big: 0.17, pup: 0.1, glint: 1.1, gy: 0.42, grin: 0.55, lean: -0.1, low: -0.05 },
  curious: { b: 1, bl: 0, br: 0.2, tl: 0.02, tr: -0.2, big: 0.1, pup: 0.2, glint: 0.3, wink: 0.24, gx: 0.3, gy: -0.1, small: 1, lop: 0.8, roll: 0.2, lean: 0.12 },
  relieved: { b: 1, bl: 0.07, br: 0.07, tl: -0.35, tr: -0.35, lid: 0.6, grin: 0.45, low: 0.09 },
  calm: { lid: 0.86, grin: 0.05, small: 0.35 },
  puzzled: { b: 1, bl: 0.17, br: 0, tl: -0.3, tr: 0.3, gx: -0.35, gy: 0.35, wavy: 1, small: 0.4, roll: -0.16 },
  restless: { b: 0.9, bl: 0.02, br: 0.02, dart: 1, flat: 0.9, sway: 1.8 },
  tired: { b: 0.8, bl: 0, br: 0, tl: -0.3, tr: -0.3, lid: 0.72, small: 0.6, flat: 0.5, low: 0.1, lean: 0.08, sway: 0.3 },
  bored: { b: 1, bl: 0, br: 0, lid: 0.55, gx: 0.4, gy: 0.12, flat: 1, lop: 0.2, roll: 0.09, low: 0.06 },
  wistful: { b: 1, bl: 0.05, br: 0.05, tl: -0.45, tr: -0.45, lid: 0.3, glint: 0.7, gx: -0.4, gy: 0.4, small: 0.7, grin: 0.05, roll: -0.09 },
  hungry: { b: 1, bl: 0.04, br: 0.04, tl: -0.35, tr: -0.35, gy: -0.38, wavy: 0.8, low: 0.03 },
  wary: { b: 1, bl: 0, br: 0, tl: 0.15, tr: 0.15, lid: 0.42, cheek: 0.3, gx: 0.42, dart: 0.25, flat: 1, small: 0.4, lean: -0.1, low: 0.12 },
  uneasy: { b: 1, bl: 0.05, br: 0.05, tl: -0.42, tr: -0.42, dart: 0.8, wavy: 0.9, small: 0.3, low: 0.07 },
  sore: { b: 1, bl: -0.01, br: 0.06, tl: 0.3, tr: -0.5, wink: 0.75, wavy: 1, low: 0.08, roll: -0.08 },
  grumpy: { b: 1.2, bl: -0.02, br: -0.02, tl: 0.5, tr: 0.5, lid: 0.5, slant: 0.4, frown: 0.9, small: 0.3, low: 0.09 },
  frustrated: { b: 1.3, bl: -0.01, br: -0.01, tl: 0.62, tr: 0.62, lid: 0.35, cheek: 0.3, slant: 0.5, wavy: 0.7, flat: 0.5, shake: 0.5, lean: 0.07 },
  disappointed: { b: 1, bl: 0, br: 0, tl: -0.5, tr: -0.5, lid: 0.35, slant: -0.25, gy: -0.45, frown: 0.75, low: 0.12, lean: 0.12 },
  worried: { b: 1.1, bl: 0.1, br: 0.1, tl: -0.65, tr: -0.65, big: 0.1, pup: -0.12, dart: 0.45, wavy: 0.6, frown: 0.6, low: 0.06 },
  lonely: { b: 1, bl: 0.04, br: 0.04, tl: -0.6, tr: -0.6, lid: 0.25, slant: -0.25, glint: 1, gx: 0.38, gy: 0.12, frown: 0.6, small: 0.5, roll: 0.1, low: 0.12 },
  sad: { b: 1, bl: 0.02, br: 0.02, tl: -0.65, tr: -0.65, lid: 0.32, slant: -0.35, glint: 1, gy: -0.3, frown: 1, low: 0.13, lean: 0.1 },
  frightened: { b: 1, bl: 0.19, br: 0.19, tl: -0.5, tr: -0.5, big: 0.26, pup: -0.35, dart: 0.5, wavy: 1, shake: 0.6, low: 0.14, lean: -0.1 },
  miserable: { b: 1, bl: 0.01, br: 0.01, tl: -0.75, tr: -0.75, lid: 0.55, slant: -0.4, glint: 1.2, gy: -0.4, frown: 1, wavy: 0.35, low: 0.18, lean: 0.16, shake: 0.12 },
  // not feelings he can name, but how his face goes when his head is not steady
  squiffy: { b: 1, bl: 0.12, br: 0.02, tl: -0.15, tr: -0.25, lid: 0.5, slant: -0.1, cheek: 0.3, glint: 0.6, pup: 0.08, grin: 0.6, lop: 0.7, gx: 0.15, roll: 0.06, sway: 1.2 },
  maudlin: { b: 1, bl: 0.06, br: 0.06, tl: -0.7, tr: -0.7, lid: 0.45, slant: -0.3, glint: 1.4, gy: 0.2, wavy: 0.9, frown: 0.3, roll: 0.1, sway: 0.9 },
  noddy: { b: 0.7, tl: -0.2, tr: -0.2, lid: 0.85, small: 0.6, lop: 0.3, low: 0.1, lean: 0.12, sway: 0.7 },
  thickhead: { b: 1.1, bl: -0.02, br: -0.02, tl: 0.3, tr: 0.3, lid: 0.68, cheek: 0.35, slant: 0.2, wavy: 0.7, frown: 0.5, low: 0.14, lean: 0.1 },
};
export const LOOKS = L;
export const PARTS = [...new Set(Object.values(L).flatMap(Object.keys))];
const TURN = 7; // two feelings at once: he goes from one to the other and back, each long enough to be read
export function lookOf(words, t) { const l = (words || []).filter((w) => Object.hasOwn(L, w)); return l.length ? L[l[Math.floor(t / TURN) % l.length]] : null; }
