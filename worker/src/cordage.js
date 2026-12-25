// Making cord by hand: plant fibres worked into a length that holds a knot. Mostly it works; sometimes the fibres just come apart.
import { srcOf, cordOf } from './thread.js';
export const TWIST_EVERY_MS = 15 * 60_000;
export const CORD = { name: 'a length of twisted cord', note: 'twisted from plant fibre. It holds a knot' };
const GOOD = /\b(hemp|vines?|fibres?|fibers?|nettles?|bast|flax|inner bark|roots?)\b/i; // long tough fibres
const POOR = /\b(grass\w*|reeds?|rush\w*)\b/i; // they can be twisted, but they break more
export const isFibre = (p) => (GOOD.test(p.name || '') || POOR.test(p.name || '')) && !/cord|rope|string|twine/i.test(p.name || '');
export const fibreIn = (m) => (m.pack || []).find(isFibre) || null;

export function canTwist(m, now) {
  const f = fibreIn(m);
  if (!f) return { error: 'TWIST: you have no plant fibre in your pack' };
  if (now - (m.twistAt || 0) < TWIST_EVERY_MS) return { error: 'TWIST: your fingers are still sore from twisting, so you did not. The fibre is as you left it.' };
  return { fibre: f };
}

// roll is a number from 0 up to 1
export function twist(m, now, roll, fibre = fibreIn(m)) {
  let pack = m.pack || [], packNext = m.packNext || 1;
  const chance = GOOD.test(fibre.name) ? 0.8 : 0.55;
  const left = typeof fibre.left === 'number' ? fibre.left : null;
  pack = left !== null && left > 1 ? pack.map((p) => (p.id === fibre.id ? { ...p, left: left - 1, lastUsedAt: now } : p)) : pack.filter((p) => p.id !== fibre.id);
  // flint chips are too small for a blade but are sharp enough to split fibre fine: one is used up, and the cord holds more often
  const heap = pack.find((p) => /\bflint chips\b/i.test(p.name || '') && (p.chips || 0) > 0);
  let chipped = false;
  if (heap) {
    chipped = true;
    pack = heap.chips > 1 ? pack.map((p) => (p === heap ? { ...p, chips: heap.chips - 1, note: `${heap.chips - 1} thin chips knocked off flint. Too small to hold as a blade, but each has an edge`, lastUsedAt: now } : p)) : pack.filter((p) => p !== heap);
  }
  const hold = Math.min(0.95, chance + (chipped ? 0.12 : 0));
  const how = chipped ? 'split it fine with a flint chip and ' : '';
  let sentence, outcome;
  if (roll < hold) {
    outcome = 'cord';
    const C = cordOf(srcOf(fibre)), have = pack.find((p) => p.name === C.name);
    if (have) pack = pack.map((p) => (p === have ? { ...p, left: Math.min(6, (p.left || 1) + 1) } : p));
    else { pack = [...pack, { id: `p${packNext}`, name: C.name, note: C.note, at: now, uses: 0, left: 1, ...(srcOf(fibre) ? { of: srcOf(fibre) } : {}) }]; packNext += 1; }
    sentence = `${how}twisted ${fibre.name.replace(/^an? /, '')} into a length of cord that held a knot`;
  } else {
    outcome = 'frayed';
    sentence = `${how}twisted ${fibre.name.replace(/^an? /, '')}, but the fibres frayed and came apart`;
  }
  return { pack, packNext, sentence, outcome, twistAt: now };
}
