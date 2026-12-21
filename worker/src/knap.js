// Striking flint. The frog knocks his flint with a harder stone and the island decides what comes of it:
// a sharp flake (about half the time), only a useless chip, or the flint breaking up. Nothing here is told to him in advance.

export const STRIKE_EVERY_MS = 20 * 60_000;
export const HAMMER_NEAR = 7; // how close to the workshop's stones he has to be, if he is not holding one
export const FLINT_STRIKES = 5; // a piece of flint gives out after this many strikes
export const MAX_PACK = 6;
export const FLAKE = { name: 'a sharp flint flake', note: 'struck off a piece of flint. It has a thin, sharp edge' };

export const isFlint = (p) => /\bflint\b/i.test(p.name || '') && !/flake|blade|edge|knife|scraper|splinter|chips?\b/i.test(p.name || '');
export const isHammer = (p) => /\b(stones?|pebbles?|cobbles?|rocks?|hammerstone)\b/i.test(p.name || '') && !/flint|flake/i.test(p.name || '');
export const flintIn = (m) => (m.pack || []).find(isFlint) || null;

// can he strike right now? `nearStones` is true when he is close to the stones by the workshop.
export function canStrike(m, nearStones, now) {
  const flint = flintIn(m);
  if (!flint) return { error: 'STRIKE: you have no flint in your pack' };
  if (now - (m.strikeAt || 0) < STRIKE_EVERY_MS) return { error: 'STRIKE: you struck a little while ago. Give it a while.' };
  if (!nearStones && !(m.pack || []).some(isHammer)) return { error: 'STRIKE: you have no stone to strike it with. Pick one up, or be where the stones are.' };
  if ((m.pack || []).length >= MAX_PACK) return { error: 'STRIKE: your pack is full. Use something from it first.' };
  return { flint };
}

// roll is a number from 0 up to 1
export function strike(m, now, roll, flint = flintIn(m)) {
  let pack = m.pack || [], packNext = m.packNext || 1;
  const strikes = (flint.strikes || 0) + 1;
  const wear = (p) => pack.map((x) => (x.id === flint.id ? { ...x, strikes, lastUsedAt: now } : x));
  let sentence, got = null, outcome;
  if (roll < 0.55) {
    outcome = 'flake';
    got = { id: `p${packNext}`, name: FLAKE.name, note: FLAKE.note, at: now, uses: 0 };
    packNext += 1;
    pack = wear();
    pack = strikes >= FLINT_STRIKES ? pack.filter((x) => x.id !== flint.id) : pack;
    pack = [...pack, got];
    sentence = `struck my flint with a stone and a sharp flake came away${strikes >= FLINT_STRIKES ? '. The flint is spent now' : ''}`;
  } else if (roll < 0.85) {
    outcome = 'chip';
    pack = wear();
    sentence = 'struck my flint with a stone and only a thin chip came off, too small to hold';
  } else {
    outcome = 'shatter';
    pack = pack.filter((x) => x.id !== flint.id);
    if (strikes < FLINT_STRIKES - 1 && !/small piece/i.test(flint.name)) {
      pack = [...pack, { id: `p${packNext}`, name: 'a small piece of flint', note: 'what was left when the flint broke', at: now, uses: 0, strikes: FLINT_STRIKES - 2 }];
      packNext += 1;
      sentence = 'struck my flint and it broke. One small piece was big enough to keep';
    } else sentence = 'struck my flint and it broke into crumbs, with nothing left to hold';
  }
  return { pack, packNext, sentence, outcome, got, strikeAt: now };
}
