// Charcoal is so many pieces, and there are fewer of them as he uses them. How many a fire leaves goes by how much wood was on it, with a little chance either way, and is settled once,
// when the fire is cold. One piece goes into a thing he makes; marking and drawing wear a piece away bit by bit; what he lays on a fire burns. He is told only what lies there to be seen.
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], r3 = (v) => Math.round(v * 1000) / 1000;
const COAL = /(?:\b(?:pieces?|crumbs?|heap|handful|lumps?|bits?) of charcoal|^(?:some |the |old |cold )*charcoal)$/i, SINGLE = /\b(?:piece|lump|bit|crumb) of charcoal$/i;
export const isCoal = (i) => !!i && !i.art && !i.button && COAL.test(i.name || '');
export const RUBS = 3; // so many times of marking or drawing, and a piece of it is gone
// 3 to 7: more wood, more pieces. wood: in hours of fire (fire.js). r: the chance in it, 0 to 1
export const piecesOf = (wood, r) => Math.max(3, Math.min(7, Math.round(3 + 3.2 * Math.min(1, (wood || 0) / 10) + (r * 2 - 1))));
const toss = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 100003; return (h % 1000) / 1000; };
export function bitsOf(i) {
  if (Number.isFinite(i.bits)) return i.bits; const n = String(i.name || ''); if (SINGLE.test(n)) return 1;
  const k = WORDS.findIndex((w, j) => j > 1 && new RegExp(`\\b${w}\\b`, 'i').test(n)); return k > 0 ? k : /\bheap\b/i.test(n) ? 7 : /\bcrumbs\b/i.test(n) ? 3 : 3 + Math.floor(toss(`${i.id}${i.src ? i.src.at : ''}`) * 5);
}
// The remaining heat belongs to the stack, not to its name. Legacy stacks have a
// fixed total until their first split; thereafter each piece keeps its share.
export const coalFuel = (i) => Number.isFinite(i.char) ? Math.max(0, i.char) : bitsOf(i) > 1 ? 0.5 : 0.2;
// how it is called. char: the hours of fire in all of it, if that is known
export const coalCalled = (n, char) => { const small = Number.isFinite(char) && char / n < 0.05 ? 'small ' : ''; return n < 2 ? 'a small piece of charcoal' : n > 12 ? 'a heap of charcoal' : `${WORDS[n]} ${small}pieces of charcoal`; };
export const counted = (i) => { if (!isCoal(i) || Number.isFinite(i.bits)) return i; const n = bitsOf(i); return { ...i, bits: n, ...(n > 1 ? { name: coalCalled(n, i.char) } : {}), ...(i.worn >= RUBS ? { worn: 1 } : {}) }; };
// what is there when k pieces have gone, or null
export function fewer(i, k = 1) {
  const had = bitsOf(i), n = had - k; if (n <= 0) return null; const { model, art, hand, handDrawn, modelRev, worn, done, base, ...rest } = i, char = r3(coalFuel(i) * n / had);
  return { ...rest, ...(base ? { note: base } : {}), bits: n, name: coalCalled(n, char), char };
}
// it was marked or drawn with. Gives { it, gone }: it is null when that was the last of it
export function rubbed(i) { const w = (i.worn || 0) + 1; return w < RUBS ? { it: { ...i, worn: w }, gone: false } : { it: fewer(i), gone: true }; }
export const leftSay = (it) => (!it ? 'That was the last of the charcoal.' : bitsOf(it) > 12 ? 'There is a heap of charcoal left.' : `There ${bitsOf(it) === 1 ? 'is one piece' : `are ${WORDS[bitsOf(it)]} pieces`} of charcoal left.`);
// how many he says he means, or null when he does not say
export function saidPieces(text, n) {
  const s = String(text || ''); if (/\b(?:all (?:of )?(?:the|my|this|that|it|them)|every|the whole|the lot|the rest)\b/i.test(s)) return n;
  if (/\bhalf\b/i.test(s)) return Math.max(1, Math.round(n / 2)); if (/\b(?:some|a few) of (?:the|my) (?:\w+ )?charcoal\b/i.test(s)) return Math.min(n, 3);
  const m = /\b(an?|one|another|single|two|a couple of|three|a few|some|four|five|six|seven)\s+(?:of (?:the|my|these|those)\s+)?(?:\w+\s+){0,2}?(?:pieces?|lumps?|bits?)\b(?!\s+of (?!(?:the |my )?(?:charcoal|coal)))/i.exec(s); if (!m) return null;
  const w = m[1].toLowerCase(), k = /^(an?|one|another|single)$/.test(w) ? 1 : /couple/.test(w) ? 2 : /few|some/.test(w) ? 3 : WORDS.indexOf(w); return Math.min(n, k);
}
// every lot of it that has no number yet gets one, wherever it is and wherever it came from. After that the number only goes down
export function countCoals(m) {
  const f = (l) => (l && l.some((i) => isCoal(i) && !Number.isFinite(i.bits)) ? l.map(counted) : l), pack = f(m.pack), out = f(m.out), lying = f(m.lying), items = m.workshop && f(m.workshop.items);
  if (pack === m.pack && out === m.out && lying === m.lying && (!m.workshop || items === m.workshop.items)) return m;
  return { ...m, ...(pack ? { pack } : {}), ...(out ? { out } : {}), ...(lying ? { lying } : {}), ...(m.workshop ? { workshop: { ...m.workshop, items } } : {}) };
}
