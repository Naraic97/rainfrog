// What comes of joining two things at the bench is made of those two things and nothing else. No cord turns up that was not lying there, nothing is alight that was not lit, and what
// is told has to be about the things that he really put together. Once a speaker and its paper label were written down as a fire drill, with a red point in it that never went out.
import { underPress } from './flames.js';
const BINDER = /\b(cords?|twine|string|rope|thread|vines?|withy|withies|strips?|strands?|sinew|thong|ribbon|lace|resin|pitch|glue|tar|clay|mud|wire)\b/i;
const TIED = /(?:,?\s*(?:and|then|and then))?\s*\b(?:(?:I|he)\s+)?(?:lash|bind|bound|t(?:ie|ied|ying)\b|glu|sew|stitch|knot|wound|wrapp)\w*\b[^.,;!?]*/gi;
const HOT = /\b(?:red point|embers?|flames?|alight|burning|smok(?:e|ed|es|ing|y)|sparks?|glow(?:s|ed|ing)?|shavings (?:went|go|turn\w*) (?:dark|black|brown))\b/i;
const LIT = (i) => !!(i.ember || i.flame || i.lit || i.magic) || /\b(ember|lamp|lantern|torch|candle|glow-?worm|globe)\b/i.test(i.name || '');
const NOT_ITS_OWN = new Set(['with', 'from', 'that', 'some', 'very', 'small', 'little', 'piece', 'pieces', 'short', 'long', 'hard', 'soft', 'heavy', 'light', 'made', 'smooth', 'round', 'flat']);
const wordsOf = (n) => String(n || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !NOT_ITS_OWN.has(w)).map((w) => w.replace(/s$/, ''));
const speaksOf = (text, i) => { const t = String(text).toLowerCase(); return wordsOf(i.name).some((w) => new RegExp(`\\b${w}`).test(t)); };
// things that he might have had in his hands, and that one of the two would have to be
const OTHER = /\b(sticks?|twigs?|pegs?|bow|bowstring|notch|shavings|stones?|pebbles?|flint|flakes?|cup|bowl|clay|reeds?|grass|leaves|bark|feathers?|bones?|drum|cap|spindle|hoof)\b/g;
const sentences = (s) => (String(s || '').match(/[^.!?]+(?:[.!?]+["”')]*|$)\s*/g) || []).map((x) => x.trim()).filter(Boolean);
// nothing glows, smokes or burns in what he sees at the bench, unless the thing itself is alight
export const cold = (text, ...things) => (things.some(LIT) ? text : sentences(text).filter((s) => !HOT.test(s)).join(' '));
// what he says he put together, held to the two things that were there. { error } when it is not about them at all
export function joinTold(item, other, name, result) {
  const said = `${name} ${result}`, had = [item, other].map((i) => `${i.name} ${i.note || ''} ${(i.parts || []).map((p) => p.name).join(' ')}`).join(' ').toLowerCase(), else2 = (said.toLowerCase().match(OTHER) || []).some((w) => !had.includes(w.replace(/s$/, '')));
  if (else2 && !speaksOf(said, item) && !speaksOf(said, other)) return { error: `what you told was not about ${item.name} and ${other.name}. Only those two were in your hands` };
  let note = cold(result, item, other); const ties = [item, other].some((i) => BINDER.test(i.name || ''));
  if (!ties && note.search(TIED) >= 0) note = `${sentences(note.replace(TIED, '')).map((s) => s.replace(/\s+([.,;!?])/g, '$1')).filter((s) => /[a-z]{2}/i.test(s)).join(' ')} Nothing ties the two together: the one rests on the other.`.trim();
  return { note };
}

// ---- one time: the things on his shelf that this got wrong ----
const DRILL = 1798352018308, PRESS = 1798349406324, STICK = '#9a7a52', VINE = '#7f8a45', P = (shape, size, pos, rot, color, seg = 0) => ({ shape, size, pos, rot, color, metal: 0, glow: false, seg });
// two sticks across each other with vine round the middle, and on the crossing the round top of the old sound button, hollow side down
export const PRESS_MODEL = { v: 3, parts: [
  P('cylinder', [0.075, 1.0, 0.075], [0, 0.04, 0], [0, 0.42, 1.5708], STICK), P('cylinder', [0.07, 0.94, 0.07], [0, 0.105, 0], [0, -0.62, 1.5708], '#866544'),
  ...[[0.98, -0.022], [0.98, 0.022], [2.62, -0.022], [2.62, 0.022]].map(([a, k]) => P('torus', [0.17, 0.13, 0.17], [Math.round(Math.sin(a) * k * 1000) / 1000, 0.077, Math.round(Math.cos(a) * k * 1000) / 1000], [0, a, 0], VINE)), P('capsule', [0.016, 0.2, 0.016], [0.13, 0.012, 0.12], [1.5708, 0, 0.8], VINE),
  P('cylinder', [0.3, 0.06, 0.3], [0, 0.195, 0], [0, 0, 0], '#a83c30', 28), P('dome', [0.27, 0.05, 0.27], [0, 0.224, 0], [0, 0, 0], '#b5483b'),
] };
const PRESS_NOTE = 'I set the top cap down over the crossing of the two sticks, and it sits there. Nothing ties it on. When I pushed on the cross, the cap took the weight and the peg stayed in its notch, so my shaking arms did not have to do all the pushing.';
const MIX = [{ n: 'two sticks lashed in a cross with vine', was: 'it was what he had come to call his peg press', stuff: ['wood', 'vine'] }, { n: 'top cap', was: 'it was the round plastic top of the old rain frog sound button', stuff: ['plastic'] }];
const MIX_HOW = 'He made it from two things. One was two sticks that he had tied across each other with vine, on 23 December. The other was the round plastic top of the old rain frog sound button, which he took apart on 26 December. He holds it on top of a peg, to keep the peg upright while the bow turns it.';
// it was told as if both halves of a broken stick had gone round at once
const BOTH = /so he stood the (?=two short pieces)/g, oneOf = (s) => (typeof s === 'string' ? s.replace(BOTH, 'so he stood one of the ') : s);
function oneAtATime(m) {
  const on = (l, k) => (l ? l.map((x) => (x && typeof x[k] === 'string' && x[k].search(BOTH) >= 0 ? { ...x, [k]: oneOf(x[k]) } : x)) : l);
  return { ...m, benchTrue2: 1, ...(m.tries ? { tries: on(m.tries, 'what') } : {}), ...(m.events ? { events: on(m.events, 'text') } : {}), ...(m.lessons ? { lessons: on(m.lessons, 'text') } : {}) };
}
export function benchTrue(m0) {
  const m = m0.benchTrue2 ? m0 : oneAtATime(m0); if (m.benchTrue1) return m; const o = { ...m, benchTrue1: 1 }, W = m.workshop, isPress = (i) => i && i.src && i.src.at === PRESS && /\bpeg press\b/i.test(i.name || ''), press = (i) => (isPress(i) ? { ...i, note: PRESS_NOTE, seen: undefined, mix: MIX, mixHow: MIX_HOW, model: PRESS_MODEL, handDrawn: true } : i);
  const drill = W && (W.items || []).find((i) => i.src && i.src.at === DRILL && i.name === 'fire drill'), false2 = /\bfire drill\b/i;
  if (m.pack) o.pack = m.pack.map(press); if (m.out) o.out = m.out.map(press);
  if (W) {
    let n = W.nextId || 1; const back = drill ? (drill.parts || []).map((p) => ({ from: 'made', ...p, id: `n${n++}`, where: drill.where, at: drill.at, looked: 0, ignored: 0 })) : [];
    o.workshop = { ...W, nextId: n, items: (W.items || []).filter((i) => i !== drill).map(press).concat(back), ...(W.history ? { history: W.history.filter((h) => !false2.test(`${h.item} ${h.text}`)) } : {}) };
  }
  if (m.events) o.events = m.events.filter((e) => !(e.kind === 'workshop' && false2.test(e.label || '')));
  // what he really found out, and when: the bow and the short stick had made his first fire the day before
  const FIRST = Date.UTC(2026, 11, 26, 12, 12); if (m.story) o.story = m.story.map((s) => (s && s.kind === 'first' && false2.test(s.text || '') ? { ...s, at: FIRST, text: 'Found out a bow drill.' } : s)).sort((a, b) => (a.at || 0) - (b.at || 0));
  if (m.crafted && m.crafted.drill && drill) o.crafted = { ...m.crafted, drill: FIRST };
  if (m.craftedBy && false2.test(m.craftedBy.drill || '')) o.craftedBy = { ...m.craftedBy, drill: undefined };
  if (m.craftedBy && /\bpeg press\b/i.test(m.craftedBy.carve || '')) o.craftedBy = { ...(o.craftedBy || m.craftedBy), carve: undefined };
  // two goes at spinning the press itself: what went round was the short stick, with the press on top of it
  const at = new Map((m.tries || []).filter(Boolean).map((t) => [t.t, t.t > PRESS ? underPress(t, (t.names || []).map((name) => ({ name }))) : '']).filter(([, u]) => u)), put = (t, s) => (at.has(t) && typeof s === 'string' ? at.get(t) + s : s);
  if (at.size) {
    o.tries = m.tries.map((t) => (t && at.has(t.t) ? { ...t, what: put(t.t, t.what) } : t)); o.events = o.events && o.events.map((e) => (e.kind === 'make' && at.has(e.t) ? { ...e, text: put(e.t, e.text) } : e));
    if (m.lessons) o.lessons = m.lessons.map((l) => { const k = String(l.text).indexOf(': '); return l.by === 'hands' && at.has(l.at) && k > 0 ? { ...l, text: `${l.text.slice(0, k + 2)}${put(l.at, l.text.slice(k + 2))}` } : l; });
  }
  return o;
}
