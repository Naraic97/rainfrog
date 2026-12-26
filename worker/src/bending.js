// How far a stick goes before it breaks is a matter of the wood, and not of how anybody tells it. Which does what stands in sticks.js (BEARS).
// Nothing here is told to him: the island only keeps to it when the try is put into words.
import * as sticks from './sticks.js';
import { woodOf } from './points.js';
import { wetOf } from './weathering.js';
const BENDS = /\b(bend\w*|bent|bow(?!l)|bows|curv\w*|flex\w*|arch\w*|lean\w* on|spring(?:y|s)?)\b/i, MEANS_IT = /\b(snap\w*|break\w*|broken|crack\w*|split\w*|in (?:two|half)|as far as (?:it|they)|until (?:it|they)|hard as)\b/i;
const GONE = /\b(snap(?:s|ped)?|cracks?|cracked|broke|breaks|splinter(?:s|ed)?|in two|two (?:\w+ )?(?:pieces|halves))\b/i, OF_WOOD = /\b(stick|sticks|wood|branch|rod|bow|it)\b/i, OTHER = /\b(ribbon|cord|vine|string|twine|knot|thread|reed)s? (?:\w+ )?(?:snap|crack|broke|break)/i;
const sound = (i) => wetOf(i) < 60 && !(i.marks || []).some((x) => ['split', 'rotten'].includes(x)) && !/\b(short|broken|snapped|pieces|cracked)\b/i.test(i.name || '') && !(i.done || []).some((d) => GONE.test(d.now)); // a stub has no length to bend
const isStick = (i) => /\b(sticks?|branch\w*|rods?|poles?|shaft|sapling)\b/i.test(i.name || '');
// the stick he bends or tries to break in this go
export function bent(req, items) { const said = String(req.intent || ''); if (!BENDS.test(said) && !/\b(snap|break)(?:s|ing)?\b/i.test(said)) return null; const l = items.filter((i) => isStick(i) && !(i.n > 1)); return l.length === 1 ? l[0] : null; }
const bears = (i) => (i && sound(i) && sticks.BEARS[woodOf(i)]) || null, soaked = (i) => wetOf(i) > 34;
// what is settled before anybody tells it. A springy one breaks only if he means it to; a stiff one not even then
const whole = (req, i) => { const k = (bears(i) || [])[0]; return k === 'holds' || (k === 'springs' && !MEANS_IT.test(String(req.intent || ''))) ? k : null; };
export function facts(req, items) {
  const i = bent(req, items), b = bears(i); if (!b) return []; const k = whole(req, i), S = 'HOW THE STICK BEARS BENDING IS DECIDED BY THE WOOD, so keep to it:';
  if (k === 'springs') return [`${S} ${i.id} gives in an easy curve when he leans on it, pushes back, and springs straight when it is let go. It does not crack or snap in this go. Whether a knot holds, and whether his hands are enough, is for you to say.`];
  if (k === 'holds') return [`${S} ${i.id} hardly gives at all, however hard he leans, and his hands are not strong enough to break it.`];
  return b[0] === 'springs' ? [`${S} ${i.id} goes a long way round before it cracks, and then it splits along its length and hangs together by long strands.`] : soaked(i) ? [] : [`${S} ${i.id}, if it is really bent, ${b[2]}.`];
}
// and if it was told as snapped all the same, that is not what happened
export function keepWhole(v, req, items) {
  const i = v && bent(req, items), k = i && whole(req, i); if (!k) return v; const told = [...String(v.what || '').split(/(?<=[.!?])\s+/), ...(v.changes || []).filter((c) => c.id === i.id).map((c) => `it ${c.now}`)];
  if (!told.some((s) => GONE.test(s) && OF_WOOD.test(s) && !OTHER.test(s) && !/\b(?:not|never|without)\b[^.]*\b(?:snap|crack|break|broke)/i.test(s))) return v;
  const tie = items.find((x) => x !== i && /\b(ribbon|cord|vines?|string|twine|thong|strip)\b/i.test(x.name || '')), what = k === 'holds' ? 'He leaned on the stick with all he had, and it hardly gave. His hands gave out before it did. There is not a mark on it.' : `The stick gave in an easy curve when he leaned on it, and pushed back against his hands. ${tie ? 'Before he could make the other end fast the first knot slid along it and came off, and the stick jumped straight again.' : 'When he let go it jumped straight again.'} It is not hurt.`;
  return { ...v, what, changes: (v.changes || []).filter((c) => c.id !== i.id), usedUp: (v.usedUp || []).filter((id) => !items.some((x) => x.id === id)), items: [], build: [], got: false };
}
// a stick bent round with something tied from one end of it to the other: that is a bow, if the wood gives. He has it from then on
const TIE = /\b(cord|string|rope|twine|thong|ribbon)\b/i, TIES_IT = /\b(bend\w*|bent|curv\w*|t(?:ie|ied|ies|ying)|string|strung|mak(?:e|ing)|knot\w*)\b/i;
// only when a bow is what he is after. The same stick and ribbon can be for anything else, and a ribbon tied in a bow is not one
const FOR_BOW = /\b(?:as|for|into|like|mak(?:e|ing)|build(?:ing)?|string(?:ing)?|becomes?)\s+(?:(?:a|an|the|my|his)\s+)?(?:[\w-]+\s+){0,2}?bow\b/i, NOT_BOW = /\b(?:tie|tied|tying|knot\w*)\b[^,;.:]*\b(?:in|into|with)\s+(?:a|the)\s+(?:\w+\s+)?bow\b|\b(?:tie|tying|make|making) (?:a|the|my) (?:\w+ )?bow (?:in|of|with|out of) (?:the |my )?(?:\w+ )?ribbon\b|\b(?:tie|tying) (?:a|the) (?:\w+ )?bow\b|\b(?:not|no|instead of|rather than|without)\s+(?:(?:a|the|making|having)\s+){0,2}bow\b/i;
export const bowOf = (stick, tie) => { const of = plainly(tie.name).split(' ').at(-1); return { name: 'a small strung bow', note: `A springy stick held in a curve by a ${of} tied from one end to the other. It pushes back when it is pulled.`, traits: ['springy', 'long', 'light'], wet: wetOf(stick), ...(woodOf(stick) ? { wood: woodOf(stick) } : {}) }; };
const plainly = (n) => String(n || '').replace(/^(?:a|an|some|the|two|three)\s+/i, '');
export function work(req, items) {
  const said = String(req.intent || ''); if (!FOR_BOW.test(said) || NOT_BOW.test(said) || !TIES_IT.test(said) || items.some((i) => /\bbow\b/i.test(i.name || ''))) return null;
  const tie = items.find((i) => TIE.test(i.name || '') && !isStick(i)), can = items.filter((i) => isStick(i) && !(i.n > 1) && bears(i)), i = can.find((x) => bears(x)[0] === 'springs') || can[0]; if (!tie || !i) return null;
  const t = plainly(tie.name).split(' ').at(-1), R = (o) => ({ used: [], edit: {}, made: [], ...o }), [k, , breaks] = bears(i);
  if (k === 'springs') return R({ used: [i.id, tie.id], made: [bowOf(i, tie)], got: true, fact: strungSays(t, items.some((x) => x !== i && x !== tie)) });
  if (k === 'holds') return R({ got: false, fact: `He tied the ${t} to one end of the stick and leaned on it with all he had. It hardly gave. The ${t} hung slack from end to end, and there was no bow.` });
  return R({ got: false, used: [i.id], made: [{ name: 'two short pieces of stick', note: 'Broken across, with white splintery ends.', traits: ['stiff', 'burns', 'small'], wet: wetOf(i), ...(woodOf(i) ? { wood: woodOf(i) } : {}) }], fact: `He tied the ${t} to one end of the stick and bent it round. It ${breaks}. There are two short pieces now, and no bow.` });
}
const strungSays = (t, more) => `He tied the ${t} to one end of the stick, leaned on it until it curved, and tied the other end down. It took him several goes, for the knot kept sliding. Then it held, and he let go, and it stayed bent.${more ? ' That was as far as he got this time.' : ''}`;
// what happened to one stick out of a bundle happened to that one. It comes out of the bundle, and the rest are as they were
export function setApart(i, lot, items, now, id, worked, text) {
  const k = lot.k, held = items.find((x) => x.id === lot.id) || {}, rest = sticks.fewer(i, k, lot.left ? { woods: lot.left } : {}); if (!rest) return null;
  const { model: _m, hand: _h, handDrawn: _d, modelRev: _r, base: _b, done: _o, seen: _s, ...kept } = i, broke = k === 1 && GONE.test(text), name = held.name || 'a stick', wood = held.wood && k === 1 ? { wood: held.wood } : {};
  const off = { ...kept, id, at: now, lastUsedAt: now, n: k > 1 ? k : undefined, loose: k > 1 ? true : undefined, woods: k > 1 ? held.woods : undefined, ...wood, worn: 0, name: broke ? `two short pieces of ${name.replace(/^an? /, '')}` : name, note: broke ? 'Broken across, with white splintery ends.' : held.note, traits: broke ? ['stiff', 'burns', 'small'] : ['stiff', 'long', 'burns'], model: { v: 3, parts: sticks.sticksModel(broke ? 2 : k, false, held.wood ? Array(broke ? 2 : k).fill(held.wood) : held.woods) } };
  return [rest, broke ? off : worked(off, text, now)];
}
// a single stick that went in two is two short pieces from then on
export function inTwo(i, text) {
  if (!isStick(i) || i.n > 1 || sticks.isLot(i) || !sound(i) || !/\b(?:snapped|broken?|broke)\b[^.]*\b(?:across|two|half|halves|pieces|through|apart)\b|\bin(?:to)? (?:two|half)\b/i.test(text) || /\b(?:not|hangs? together|hung together)\b/i.test(text)) return null;
  const { model: _m, hand: _h, handDrawn: _d, modelRev: _r, base: _b, done: _o, seen: _s, ...kept } = i, w = woodOf(i);
  return { ...kept, worn: 0, name: `two short pieces of ${i.name.replace(/^an? /, '')}`, note: 'Broken across, with white splintery ends.', traits: ['stiff', 'burns', 'small'], model: { v: 3, parts: sticks.sticksModel(2, false, w && sticks.BEARS[w] ? [w, w] : undefined) } };
}
// one time: a dry ash stick was told as if it had snapped at the first bend, and the mark of it was put on the whole bundle, of which none was missing
const AT = 1798284590738, SO = 'He tied one end of the long ribbon round the top of the grey stick and leaned on it. The stick gave in an easy curve and pushed back against his hands. Before he could bring the other end down to the bottom the knot slid along it and came off, and the stick jumped straight. It is not hurt, and there is no bow.';
export function unsnapped(m) {
  if (m.unsnapped1) return m; const W = m.workshop, mine = (i) => (i.done || []).some((d) => d.at === AT && GONE.test(d.now));
  const whole = (i) => { if (!mine(i)) return i; const done = i.done.filter((d) => d.at !== AT); return { ...i, done, worn: Math.max(0, (i.worn || 0) - 1), note: `${i.base || ''}${done.map((d) => ` ${d.now[0].toUpperCase()}${d.now.slice(1)}.`).join('')}`.trim() || i.note }; };
  // the grey one is his again, whole, even if what was taken for its two halves has been burnt or lost since
  const told = (m.tries || []).some((t) => t && t.t === AT) || (m.events || []).some((e) => e.t === AT), ash = (i) => i.wood === 'ash' && isStick(i) && sound(i) || (i.woods || []).includes('ash'), has = !told || [...(m.pack || []), ...(m.out || []), ...((W && W.items) || [])].some(ash), n = m.packNext || 1, back = has ? [] : [{ id: `p${n}`, ...sticks.ofTree('ash'), at: AT, uses: 0, wet: 14 }];
  return { ...m, unsnapped1: 1, ...(has ? {} : { packNext: n + 1 }), pack: [...(m.pack || []).map(whole), ...back], ...(m.out ? { out: m.out.map(whole) } : {}), ...(W ? { workshop: { ...W, items: (W.items || []).map(whole) } } : {}),
    tries: (m.tries || []).map((t) => (t && t.t === AT ? { ...t, what: SO, got: false, ...(t.sc ? { sc: { ...t.sc, end: 'slipped', after: 'The knot slid along it and came off, and the stick jumped straight.' } } : {}) } : t)),
    events: (m.events || []).map((e) => (e.t === AT && e.kind === 'make' ? { ...e, text: SO } : e)), lessons: (m.lessons || []).map((l) => (l.at === AT && l.by === 'hands' ? { ...l, text: `${String(l.text).split(': ')[0]}: ${SO}` } : l)) };
}
// one time: he meant to bend the grey stick with the ribbon for its string, and it was told as if he had never bent it. The wood would have let him, so he has his bow.
// And what was written over two of his tries was put in words that nobody could follow
const BOW_AT = 1798285655543, clear = (x) => (typeof x === 'string' ? x.replace(/\bthe idea of (an? [\w -]+?), with none made yet,(\s*:)?/g, (_, n, c) => (c ? `to make ${n}:` : `to copy ${n} without having one,`)) : x);
export function bowMade(m) {
  if (m.bowMade1) return m; const told = (m.tries || []).find((t) => t && t.t === BOW_AT), pack = m.pack || [], lot = pack.find((i) => (i.woods || []).includes('ash') && isStick(i)), one = pack.find((i) => i.wood === 'ash' && isStick(i) && !(i.n > 1) && sound(i)), tie = pack.find((i) => /\bribbon\b/i.test(i.name || '')), stick = one || (lot && { ...lot, n: undefined, wood: 'ash', name: 'a grey stick with black buds' }), n = m.packNext || 1;
  const give = !!(told && stick && tie && !pack.some((i) => /\bbow\b/i.test(i.name || ''))), what = give ? strungSays('ribbon', true) : null, left = give && lot && !one ? lot.woods.filter((_, k) => k !== lot.woods.indexOf('ash')) : null;
  const bow = give && { id: `p${n}`, at: BOW_AT, uses: 0, made: true, ...bowOf(stick, tie) };
  return { ...m, bowMade1: 1, ...(m.nerves && Array.isArray(m.nerves.why) ? { nerves: { ...m.nerves, why: m.nerves.why.filter((w) => !/none made yet/.test(w)) } } : {}), ...(give ? { packNext: n + 1, pack: [...pack.filter((i) => i !== tie && i !== one).flatMap((i) => (left && i === lot ? [sticks.fewer(i, 1, { woods: left })].filter(Boolean) : [i])), bow] } : {}),
    tries: (m.tries || []).map((t) => (!t ? t : { ...t, intent: clear(t.intent), ...(give && t.t === BOW_AT ? { what, made: [bow.name], got: true, ...(t.sc ? { sc: { ...t.sc, act: 'tie', end: 'made', mood: 'proud', work: { id: stick.id, name: stick.name, wood: 'ash' }, tool: { id: tie.id, name: tie.name }, got: { id: bow.id, name: bow.name } } } : {}) } : {}) })),
    events: (m.events || []).map((e) => (e.kind !== 'make' ? e : { ...e, label: clear(e.label), ...(give && e.t === BOW_AT ? { text: `${what} Now holding: ${bow.name}.`, ids: [bow.id] } : {}) })),
    lessons: (m.lessons || []).map((l) => (l.by !== 'hands' ? l : { ...l, text: give && l.at === BOW_AT ? `to make a bow drill out of the grey stick and the long ribbon: ${what}` : clear(l.text) })) };
}
// and one time more: he had another go before that was put right, and it was told as if there were no bow
const NO_BOW = /\bnothing bent to hold the two ends apart\b/i, DREW = 'He wound the string of the bow once round the short stick and drew the bow to and fro. The stick turned half round each way and fell over, every time, for he had no hand left to keep it standing. It did not even grow warm.', DREW_AT = "to use the bow for a bow drill, the short stick spun in the hoof's notch over the shavings";
export function bowKept(m) {
  if (m.bowKept1 || !m.bowMade1) return m; const has = (m.tries || []).some((t) => t && t.t === BOW_AT && (t.made || []).length), late = new Set(has ? (m.tries || []).filter((t) => t && t.t > BOW_AT && NO_BOW.test(t.what || '')).map((t) => t.t) : []);
  return { ...m, bowKept1: 1, tries: (m.tries || []).map((t) => (t && late.has(t.t) ? { ...t, intent: DREW_AT, what: DREW } : t)), events: (m.events || []).map((e) => (e.kind === 'make' && late.has(e.t) ? { ...e, label: `tried ${DREW_AT}`, text: DREW, ids: (e.ids || []).filter((x) => (m.pack || []).some((i) => i.id === x && !(i.woods || []).length)) } : e)), lessons: (m.lessons || []).map((l) => (l.by === 'hands' && late.has(l.at) ? { ...l, text: `${DREW_AT}: ${DREW}` } : l)) };
}
