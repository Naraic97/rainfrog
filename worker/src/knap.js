// Striking flint. The frog knocks his flint with a harder stone and the island decides what comes of it:
import { roomOf } from './sewing.js';
import { isFlint, spentOf, flakeFrom, isSmall, chipHeap, STRIKES } from './flint.js';
// a sharp flake (about half the time), only a useless chip, or the flint breaking up. Nothing here is told to him in advance.

export const STRIKE_EVERY_MS = 60_000; // stone does not need to rest: this only stops two blows landing in the same breath
export const HAMMER_NEAR = 7; // how close to the workshop's stones he has to be, if he is not holding one
export const FLINT_STRIKES = STRIKES; // a piece of flint gives out after this many strikes
export const MAX_PACK = 8;
export const FLAKE = { name: 'a sharp flint flake', note: 'struck off a piece of flint. It has a thin, sharp edge' };

export { isFlint };
export const isHammer = (p) => /\b(stones?|pebbles?|cobbles?|rocks?|hammerstone)\b/i.test(p.name || '') && !/flint|flake/i.test(p.name || '');
export const flintIn = (m) => (m.pack || []).find(isFlint) || null;

export const isRiverStone = (p) => isHammer(p) && /worn round and smooth by running water|\bquartzite\b/i.test(`${p.name} ${p.note || ''}`);

// can he strike right now? `nearStones` is true when he is close to the stones by the workshop.
export function canStrike(m, nearStones, now) {
  const flint = flintIn(m);
  if (!flint) return { error: 'STRIKE: you have no flint in your pack' };
  if (now - (m.strikeAt || 0) < STRIKE_EVERY_MS) return { error: 'STRIKE: you had only just struck it, and were still looking at what came off. The stone is as you left it.' };
  if (!nearStones && !(m.pack || []).some(isHammer)) return { error: 'STRIKE: you have no stone to strike it with. Pick one up, or be where the stones are.' };
  if ((m.pack || []).length >= roomOf(m)) return { error: 'STRIKE: your pack is full. Use something from it first.' };
  return { flint };
}

// roll is a number from 0 up to 1
export function strike(m, now, roll, flint = flintIn(m)) {
  let pack = m.pack || [], packNext = m.packNext || 1;
  const strikes = (flint.strikes || 0) + 1, spent = spentOf(flint) + 1, cut = flakeFrom(flint);
  // a tough round stone out of running water lands where it is aimed: cleaner breaks, and the flint is less often lost
  if (pack.some(isRiverStone)) roll = roll < 0.7 ? roll * (0.55 / 0.7) : roll < 0.93 ? 0.55 + ((roll - 0.7) / 0.23) * 0.3 : 0.85 + (roll - 0.93);
  const wear = (p) => pack.map((x) => (x.id === flint.id ? { ...x, strikes, lastUsedAt: now } : x));
  let sentence, got = null, outcome;
  if (roll < 0.55) {
    outcome = 'flake';
    got = { id: `p${packNext}`, name: isSmall(cut) ? 'a small sharp flint flake' : FLAKE.name, note: FLAKE.note, at: now, uses: 0, made: true, cut }; // no bigger than what it came off
    packNext += 1;
    pack = wear();
    pack = spent >= FLINT_STRIKES ? pack.filter((x) => x.id !== flint.id) : pack;
    pack = [...pack, got];
    sentence = `struck my flint with a stone and a sharp flake came away${spent >= FLINT_STRIKES ? '. The flint is spent now' : ''}`;
  } else if (roll < 0.85) {
    outcome = 'chip';
    pack = spent >= FLINT_STRIKES ? pack.filter((x) => x.id !== flint.id) : wear();
    // a chip is too small to be a blade, but it is not nothing: they gather into one small heap in the pack
    const heap = pack.find((x) => /\bflint chips?\b/i.test(x.name || ''));
    if (heap) {
      const n = (heap.chips || 2) + 1;
      pack = pack.map((x) => (x.id === heap.id ? { ...x, ...chipHeap(n), lastUsedAt: now } : x));
    } else {
      pack = [...pack, { id: `p${packNext}`, ...chipHeap(2), at: now, uses: 0, made: true }];
      packNext += 1;
    }
    sentence = `struck my flint with a stone and only thin chips came off. Too small for a blade, but I kept them${spent >= FLINT_STRIKES ? '. The flint is spent now' : ''}`;
  } else {
    outcome = 'shatter';
    pack = pack.filter((x) => x.id !== flint.id);
    if (spent < FLINT_STRIKES - 1 && !/small piece/i.test(flint.name)) {
      pack = [...pack, { id: `p${packNext}`, name: 'a small piece of flint', note: 'what was left when the flint broke', at: now, uses: 0, strikes: FLINT_STRIKES - 2 }];
      packNext += 1;
      sentence = 'struck my flint and it broke. One small piece was big enough to keep';
    } else sentence = 'struck my flint and it broke into crumbs, with nothing left to hold';
  }
  return { pack, packNext, sentence, outcome, got, strikeAt: now };
}
