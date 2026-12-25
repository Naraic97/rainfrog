// What a tied, knotted or coiled thing looks like is worked out from what is so of it: how many strands, whether the knot in it holds, how dry it has got, whether it has been
// split. So when he ties a knot there is a knot, and when it slides open it is seen to (docs/ropes.js draws it).
import { slack, SLIPS, GIVES } from './knots.js';
import { justColour, wetOf } from './weathering.js';
import { potOf } from './pots.js';
import { isLot, countOf, tied, woodColors } from './sticks.js';
const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, few: 3, some: 3, several: 4 }, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const HEAD = /\b(vines?|tendrils?|creepers?|cords?|twine|string|rope|thread|yarn|cordage|fib(?:re|er)s?|strands?|thongs?|laces?|sinews?|strips? of (?:\w+ )?(?:hide|rawhide|leather|skin))\b(?:\s*,?\s*(?:tied|knotted|twisted|split|coiled|joined|with (?:a|the) knot|in a (?:coil|hank|knot))\b.*)?$/i, NOT = /\b(drum|basket|net|mat|bag|necklace|bracelet|bow|sling|snare|trap|basketry|ladder|fringe|tangle|tuft|frayed|on a|wrapped in)\b/i;
export function ropeOf(i) {
  const n = String((i && i.name) || ''), text = `${n}. ${i.note || ''}`; if (!n || i.art) return null; const wet = wetOf(i), dry = Math.round(clamp(1 - (wet - 14) / 42, 0, 1) * 100) / 100, s = i.knot ? slack(i) : 0, knot = i.knot ? (s >= SLIPS ? 'open' : s >= GIVES ? 'loose' : 'tight') : /\bknot(?:ted)?\b/i.test(n) ? 'tight' : null, stuff = (t) => (/\b(vines?|tendrils?|creepers?|wither?y|withies)\b/i.test(t) ? 'vine' : /\b(hide|rawhide|sinews?)\b/i.test(t) ? 'hide' : /\b(leather|thongs?|laces?)\b/i.test(t) ? 'thong' : /\bgrass\b/i.test(t) ? 'grass' : /\bfib(?:re|er)s?|strands?\b/i.test(t) && !/\bcord|twine|string|rope\b/i.test(t) ? 'fibre' : 'cord');
  if (/\bsticks?\b.*\b(?:lashed|crossed|bound|tied)\b.*\b(?:cross|crossed|x)\b/i.test(n)) return { k: stuff(n.replace(/^.*\b(?:cross|crossed|x)\b/i, '') || text), as: 'cross', dry, knot: /\b(loose|wobbl\w*|slack|slid\w*)\b/i.test(i.note || '') ? 'loose' : 'tight', woods: woodColors(i, 2) };
  if (isLot(i) && tied(i) && countOf(i) > 1) return { k: /\bfib(?:re|er)|cord|twine\b/i.test(text) ? 'cord' : stuff(text), as: 'bundle', n: countOf(i), dry, knot: /\b(loose\w*|slack)\b/i.test(i.note || '') ? 'loose' : 'tight', woods: woodColors(i, countOf(i)) };
  if (/\bloop of (?:\w+ )*grass\b/i.test(n)) return { k: 'grass', as: 'loop', dry };
  const head = n.split(/\s*,?\s*\b(?:bound|tied|wrapped|lashed|held|hung|woven|with|on|in|from|over|under|round|and)\b/i)[0]; if (!HEAD.test(head) || NOT.test(n)) return null; const k = stuff(head), // it is the thing itself that has to be the cord, and not what it is bound with
    m = /^(?:the |his |a |an )?(?:\w+ )??(one|two|three|four|five|few|some|several)\b/i.exec(n), many = m ? NUM[m[1].toLowerCase()] : /s\b/i.test(n.match(/\b(vines|cords|strips|thongs|laces|tendrils|creepers|strands)\b/i)?.[0] || '') ? 3 : 1;
  return { k, n: k === 'vine' ? many : Math.min(many, 3), dry, ...(knot ? { knot } : {}), ...(/\b(split|peeled|frayed|pulled apart)\b/i.test(`${n} ${(i.done || []).map((d) => d.now).join(' ')}`) ? { split: true } : {}) };
}
// what needs nobody to draw it, since what is so of it says it all
export const known = (i) => ropeOf(i) || potOf(i);
export const look = (i) => { const R = ropeOf(i), P = R ? null : potOf(i); return R ? { ...i, model: { v: 3, rope: R, parts: [] } } : P ? { ...i, model: { v: 3, pot: P, parts: [] } } : i; };
// words written when it was fresh are left out once it no longer is, and the other way about
const FRESH = /\b(green|bendy|supple|fresh|juicy|damp|wet|springy)\b/i, OLD = /\b(dry|dried|brittle|stiff|crisp)\b/i;
export function noteNow(i) { const t = String(i.note || ''); if (!t || !Number.isFinite(i.wet)) return t; const bad = i.wet < 22 ? FRESH : i.wet > 55 ? OLD : null; if (!bad) return t; const keep = (t.match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) || []).filter((x) => !bad.test(justColour(i.name) ? x.replace(/\bgreen\b/gi, '') : x) || /\b(was|were|had been)\b/i.test(x)); return keep.join('').trim(); }
