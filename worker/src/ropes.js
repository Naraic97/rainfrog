// What a tied, knotted or coiled thing looks like is worked out from what is so of it: how many strands, whether the knot in it holds, how dry it has got, whether it has been
// split. So when he ties a knot there is a knot, and when it slides open it is seen to (docs/ropes.js draws it).
import * as flint from './flint.js';
import { slack, SLIPS, GIVES } from './knots.js';
import { justColour, wetOf, feelOf } from './weathering.js';
import { potOf } from './pots.js';
import { srcOf } from './thread.js';
import { isCone, coneModel, coneNote } from './pines.js';
import { lookAt, saysNow } from './pieces.js';
import { wovenNow, saysWoven } from './basket.js';
import { trapNow } from './fish.js';
import { isLot, countOf, tied, woodColors, kindsOf } from './sticks.js';
const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, few: 3, some: 3, several: 4 }, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const HEAD = /\b(vines?|tendrils?|creepers?|cords?|twine|string|rope|thread|yarn|cordage|fib(?:re|er)s?|strands?|thongs?|laces?|sinews?|strips? of (?:\w+ )?(?:hide|rawhide|leather|skin))\b(?:\s*,?\s*(?:tied|knotted|twisted|split|coiled|joined|with (?:a|the) knot|in a (?:coil|hank|knot))\b.*)?$/i, NOT = /\b(drum|basket|net|mat|bag|necklace|bracelet|bow|sling|snare|trap|basketry|ladder|fringe|tangle|tuft|frayed|on a|wrapped in)\b/i;
export function ropeOf(i) {
  const n = String((i && i.name) || ''), text = `${n}. ${i.note || ''}`; if (!n || i.art) return null; const wet = wetOf(i), dry = Math.round(clamp(1 - (wet - 14) / 42, 0, 1) * 100) / 100, s = i.knot ? slack(i) : 0, knot = i.knot ? (s >= SLIPS ? 'open' : s >= GIVES ? 'loose' : 'tight') : /\bknot(?:ted)?\b/i.test(n) ? 'tight' : null, stuff = (t) => (/\b(vines?|tendrils?|creepers?|wither?y|withies)\b/i.test(t) ? 'vine' : /\b(hide|rawhide|sinews?)\b/i.test(t) ? 'hide' : /\b(leather|thongs?|laces?)\b/i.test(t) ? 'thong' : /\bgrass\b/i.test(t) ? 'grass' : /\bfib(?:re|er)s?|strands?\b/i.test(t) && !/\bcord|twine|string|rope\b/i.test(t) ? 'fibre' : 'cord');
  if (/\bsticks?\b.*\b(?:lashed|crossed|bound|tied)\b.*\b(?:cross|crossed|x)\b/i.test(n)) return { k: stuff(n.replace(/^.*\b(?:cross|crossed|x)\b/i, '') || text), as: 'cross', dry, knot: /\b(loose|wobbl\w*|slack|slid\w*)\b/i.test(i.note || '') ? 'loose' : 'tight', woods: woodColors(i, 2), ...kindsOf(i, 2) };
  // reeds are drawn as reeds, held together with cord only if he has tied them
  if (/^(?:an? |some |the |(?:two|three|four) )?(?:\w+ )?(?:tied )?(?:bundles?|armfuls?|sheaf|sheaves) of (?:\w+ )?reeds$/i.test(n)) return { k: 'cord', as: 'reeds', n: Math.min(4, i.sheaf || 1), dry, ...(i.sheaf || /\btied\b/i.test(n) ? { knot: 'tight' } : {}) };
  if (isLot(i) && tied(i) && countOf(i) > 1) return { k: /\bfib(?:re|er)|cord|twine\b/i.test(text) ? 'cord' : stuff(text), as: 'bundle', n: countOf(i), dry, knot: /\b(loose\w*|slack)\b/i.test(i.note || '') ? 'loose' : 'tight', woods: woodColors(i, countOf(i)), ...kindsOf(i, countOf(i)) };
  // untied, they are still each their own: what is drawn is the ones that are left, and not a heap of any sticks
  if (isLot(i) && !tied(i) && countOf(i) > 1 && /\b(?:sticks|branches|rods|twigs)$/i.test(n)) return { k: 'cord', as: 'pile', n: countOf(i), dry, woods: woodColors(i, countOf(i)), ...kindsOf(i, countOf(i)) };
  if (/^(?:an? |some )?lashed (?:\w+ )?sticks?(?: \w+)?$|\bsticks? (?:tangle|lashing)$|^(?:an? )?lashed frame$/i.test(n)) return { k: /\bvine/i.test(text) ? 'vine' : 'cord', as: 'tangle', n: 3, dry, knot: 'tight', woods: woodColors(i, 3), ...kindsOf(i, 3) };
  if (/\bloop of (?:\w+ )*grass\b/i.test(n)) return { k: 'grass', as: 'loop', dry };
  const head = n.split(/\s*,?\s*\b(?:bound|tied|wrapped|lashed|held|hung|woven|with|on|in|from|over|under|round|and)\b/i)[0]; if (!HEAD.test(head) || NOT.test(n)) return null; const k = stuff(head), // it is the thing itself that has to be the cord, and not what it is bound with
    m = /^(?:the |his |a |an )?(?:\w+ )??(one|two|three|four|five|few|some|several)\b/i.exec(n), many = m ? NUM[m[1].toLowerCase()] : /s\b/i.test(n.match(/\b(vines|cords|strips|thongs|laces|tendrils|creepers|strands)\b/i)?.[0] || '') ? 3 : 1;
  const of = /\b(cord|twine|string|rope|thread|yarn|fib(?:re|er)s?|laces?)\b/i.test(head) ? srcOf(i) : null, thin = /\b(thread|yarn)\b/i.test(head) || i.lace, two = /\b(double|doubled|two-strand)\b/i.test(n) || /\btwo (?:\w+ ){0,2}strands\b/i.test(i.note || ''), rough = /\b(crude|uneven|lumpy)\b/i.test(i.note || ''), slips = /\bend\b[^.]*\b(slips?|unwinds?|loose|slid\w*)\b/i.test(i.note || '');
  return { ...(of ? { of } : {}), ...(thin ? { thin: true } : {}), ...(two ? { two: true } : {}), ...(rough ? { rough: true } : {}), ...(slips ? { slips: true } : {}), k: of && /\bfib(?:re|er)s?\b/i.test(head) ? 'fibre' : of && /\b(cord|twine|string|rope|thread|yarn)\b/i.test(head) ? 'cord' : k, n: k === 'vine' ? many : Math.min(many, 3), dry, ...(knot ? { knot } : {}), ...(/\b(split|peeled|frayed|pulled apart)\b/i.test(`${n} ${(i.done || []).map((d) => d.now).join(' ')}`) ? { split: true } : {}) };
}
// what needs nobody to draw it, since what is so of it says it all
const LUMP = /\b(?:lump|heap) of (?:soft |wet |dry )?clay$|^(?:some )?(?:wet |raw )?clay$/i;
export function lumpOf(i) {
  const n = String((i && i.name) || ''); if (!LUMP.test(n) || i.art) return null; const t = `${i.note || ''} ${(i.done || []).map((d) => d.now).join(' ')}`, w = wetOf(i);
  return { state: i.fired ? 'baked' : w > 52 ? 'wet' : w > 24 ? 'damp' : 'dry', ...(/\b(line|cut|groove|scratch)\b/i.test(t) ? { line: 1 } : {}), ...(/\bfeather/i.test(t) ? { feather: 1 } : {}) };
}
export const known = (i) => (i && i.asm && i.asm.length > 1) || ropeOf(i) || potOf(i);
// one stick with no drawing of its own yet looks like a stick of the tree it came off, and not like a lump
const ONE = /^(?:an? |the |his |one )?(?:[\w-]+ ){0,4}(?:stick|branch|rod|twig|pole|stake|log)$/i;
const oneStick = (i) => (!i.model && !i.art && ONE.test(i.name || '') && !/\b(?:flint|stone|tipped|bow|drum|fire)\b/i.test(i.name) ? { k: 'cord', as: 'pile', n: 1, dry: Math.round(clamp(1 - (wetOf(i) - 14) / 42, 0, 1) * 100) / 100, woods: woodColors(i, 1), ...kindsOf(i, 1) } : null);
const CHIPPED = (i) => !!i && /\bflat\b.*\bstone$/i.test(i.name || '') && /\bchip (?:knocked|broken|struck|gone|missing)\b/i.test(i.note || ''); // a flat stone with a piece out of its edge, if its words say so
// flint is drawn as big as what is left of it
export const look = (i) => { const o = trapNow(lookBare(i)), model = i && o.model !== undefined || flint.sizeOf(i) !== null ? flint.sized(i, o.model) : undefined; return model && model !== o.model ? { ...o, model } : o; };
// a stick that broke is two pieces, whatever drawing it still has from when it was one
const HALVES = (i) => !!i && /\bpieces of (?:[\w-]+ )*stick$/i.test(i.name || '') && (!i.model || !!i.model.rope && i.model.rope.n === 1);
const lookBare = (i) => { if (HALVES(i)) return { ...i, model: undefined }; if (i && i.wv) return wovenNow(i); if (i && i.asm && i.asm.length > 1) return lookAt(i); if (isCone(i)) return { ...i, model: coneModel(i) }; const R = ropeOf(i) || oneStick(i), P = R ? null : potOf(i); return R ? { ...i, model: { v: 3, rope: R, parts: [] } } : P ? { ...i, model: { v: 3, pot: P, parts: [] } } : lumpOf(i) ? { ...i, model: { v: 3, lump: lumpOf(i), parts: [] } } : CHIPPED(i) ? { ...i, model: { v: 3, parts: [], chip: 1 } } : i; };
// words written when it was fresh are left out once it no longer is, and the other way about
const FRESH = /\b(green|bendy|supple|fresh|juicy|damp|wet|springy)\b/i, OLD = /\b(dry|dried|brittle|stiff|crisp|crackl\w*|rustl\w*)\b/i;
// The words are put in the order somebody would want them: what it is, and then what has been done to it. Nothing stops in the middle of a word, and what only a maker of pictures would say is left out
// what was written when he made it says how wet or stiff it was then. Once that is no longer so it is left out, and the rest of the sentence stays
const STATE = 'dry|wet|damp|stiff|limp|soft|soaked|bendy|crisp|brittle', NOWS = new RegExp(`\\b(It|They) (?:is|are) ((?:${STATE})(?:(?:,? and |, )(?:${STATE}))*)(?:(?:,? and|, but|,) (?:it|they) |(?=[.!]))`, 'g');
function stillSo(t, i) {
  const f = feelOf(i); if (!f || !Number.isFinite(i.wet)) return t; const is = `${f.dry} ${f.hard || ''}`, no = (w) => (w === 'dry' ? f.dry !== 'dry' && !/^dry/.test(f.dry) : /^(wet|damp|soaked)$/.test(w) ? !/wet|damp|soaked|sodden|water/.test(f.dry) : /^(stiff|crisp|brittle)$/.test(w) ? !/stiff|hard|crisp|snaps/.test(is) : /^(limp|bendy|soft)$/.test(w) ? /^(hard|stiff)/.test(f.hard || '') : false);
  return t.replace(NOWS, (all, who, l) => (l.split(/[^a-z]+/i).some(no) ? (/[a-z] $/i.test(all) ? `${who} ` : '') : all)).replace(/(^|[.!?]\s+)[.!]\s*/g, '$1').trim();
}
const whole = (t) => (t.length < 200 || /[.!?…]["”')]*$/.test(t) ? t : /[.!?]["”']?\s/.test(t) ? t.replace(/([.!?]["”']?)\s+[^.!?]*$/, '$1') : t);
function inOrder(i) {
  const t = String(i.note || ''), marks = (i.done || []).map((d) => String(d.now || '').trim()).filter(Boolean), base = String(i.base || '').trim(), own = /\b(I|me|my|mine|myself)\b/.test(base), up = (s) => s[0].toUpperCase() + s.slice(1), stop = (s) => (/[.!?…]["”')]*$/.test(s) ? s : `${s}.`);
  const say = (x) => stop(up(x.replace(/^has\b/i, 'it has'))), at = marks.length ? t.toLowerCase().indexOf(marks[0].toLowerCase()) : 0, worn = at > 0 ? t.slice(0, at).trim() : '';
  const all = marks.length && base ? (own ? [...marks.map(say), base] : [stop(up(base)), ...marks.map(say), worn]).join(' ') : t.replace(/^has\b/, 'It has');
  return whole(all.replace(/\s*\((?:thin |flat |short |tall )?(?:cylinder|sphere|box|cone|torus|capsule|frustum|dome|disc)[^)]*(?:\)|$)/gi, '')).replace(/^What was (?=([^.]+)\.)/, (x, n) => `It used to be ${/^(an?|the|some|his)\s/i.test(n) ? '' : 'the '}`).replace(/([a-z]) (Made by Quill|Quill left it)\./, '$1. $2.').trim();
}
// a few came with no words of their own but who left them: how they look, then
const PLAIN = [[/\bsnail shell\b/i, 'Round and smooth, and wound round and round to a point in the middle.'], [/\bstone cup$/i, 'A small cup of grey stone, hollow in the middle.'], [/\bmat of\b.*\boak leaves\b/i, 'Brown oak leaves pressed flat, one over another.'], [/^(?:an? )?speaker$/i, 'Small and round, with rows of little holes in the front.']];
export function noteNow(i) { const t = noteThen(i), p = /^\s*(?:(?:A gift from|Quill left it|Made by)[^.]*\.?)?\s*$/i.test(t || '') && PLAIN.find(([re]) => re.test(i.name || '')); return p ? p[1] : t; }
function noteThen(i) { if (isCone(i)) return coneNote(i); if (i.wv) return [inOrder(i), saysWoven(i)].filter(Boolean).join(' '); if (i.asm) { const { asm, ...rest } = i; return [noteNow(rest), saysNow(i)].filter(Boolean).join(' '); } let t = stillSo(inOrder(i), i); if (/\bclay\b/i.test(i.name || '') && Number.isFinite(i.wet) && i.wet < 45) t = t.replace(/\bsoft,? (?=(?:unfired )?clay\b)/gi, '').replace(/,? still wet\b(?=[,.])/gi, ''); if (!t || !Number.isFinite(i.wet)) return t; const bad = i.wet < 22 ? FRESH : i.wet > 55 ? OLD : null; if (!bad) return t; const keep = (t.match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) || []).filter((x) => !bad.test(justColour(i.name) ? x.replace(/\bgreen\b/gi, '') : x) || /\b(was|were|had been)\b/i.test(x)); return keep.join('').trim(); }
