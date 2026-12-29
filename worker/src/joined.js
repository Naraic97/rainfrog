// When he fastens things together they are one thing, and the pieces that went into it are not lying about as well. What an old mark says about being on or in something else is only so while it is.
import { K } from '../../docs/widen.js';
import * as sticks from './sticks.js';
import { wordOf } from './thread.js';
import { PLACES, clearSpot, openGround, route } from '../../docs/life.js';
import { TREES } from '../../docs/trees.js';
import { kindOf } from '../../docs/drawn.js';
import { fits } from './piles.js';
import { MAX_SHELF } from './shelf.js';
const HOLD = /\b(lashed|bound|tied|wound|wrapped|pegged|wedged|threaded|fastened|fixed|knotted|stuck|glued|pushed)\b/i, FAIL = /\b(slip(?:s|ped)|fell (?:apart|off|away)|came (?:loose|undone|apart|away)|would not (?:hold|stay|tie|bend)|did not hold|snapped|sprang (?:apart|open)|let go)\b/i;
const BINDER = /\b(vines?|cord|twine|string|strips?|strands?|thong|rope|fib(?:re|er)s?|withy|withies|tendril|lace)\b/i, ON = /\b(pushed|wound|wrapped|tied|bound|lashed|threaded|pegged|wedged|fitted|hung|sits?|crossed)\b[^.]*\b(through|round|around|into|onto|over|to|on|in an? x|at the middle|together|crossed)\b/i;
const bare = (n) => String(n || '').replace(/^(an?|the|some)\s+/i, '').trim(), cap = (s) => s[0].toUpperCase() + s.slice(1), cut = (s, n) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, ''));
const stuffIn = (n) => (/\b(cord|rope|twine|string|thread)\b/i.test(n) && wordOf({ name: n })) || '', threadOf = (n) => (stuffIn(n) ? `${stuffIn(n)} ${/\bthread\b/i.test(n) ? 'thread' : 'cord'}` : /vine/i.test(n) ? 'vine' : /twine/i.test(n) ? 'twine' : /cord|rope/i.test(n) ? 'cord' : /thong|strip/i.test(n) ? 'a strip' : (BINDER.exec(n) || ['cord'])[0].toLowerCase());
// a handful is fewer when one of them has been used
export function oneLess(i) { const n = String(i.name || ''); return /\b(?:an? )?(handful|bunch|bundle|coil) of\b/i.test(n) ? { ...i, name: n.replace(/\b(?:an? )?(handful|bunch|bundle|coil) of\b/i, 'a few') } : /^(a few|some|several)\b/i.test(n) ? { ...i, name: `one ${n.replace(/^(a few|some|several)\s+/i, '').replace(/\b(vine|strip|strand|cord|fibre|fiber)s\b/i, '$1')}` } : null; }
const nameFor = (body, tie, crossed, isLot) => { const b = bare(body.name); return isLot && crossed ? `${b} lashed in a cross with ${threadOf(tie.name)}` : /\b(pebbles|stones|heap)\b/i.test(b) ? `${cut(b, 30)} bound with ${threadOf(tie.name)}` : `${cut(b, 30)} tied with ${threadOf(tie.name)}`; };
export function settle(v, items, lot, req) {
  if (!v || v.items.length || !v.changes.length || FAIL.test(v.what)) return v;
  const ids = new Set(items.map((i) => i.id)), hit = v.changes.filter((c) => HOLD.test(c.now)); if (!hit.length || hit.some((c) => !ids.has(c.id)) || v.changes.some((c) => !ids.has(c.id))) return v; // fastened to something that stands there: that is a change to it
  const tie = items.find((i) => BINDER.test(i.name) && !sticks.isLot(i)), bodies = items.filter((i) => i !== tie && !/\b(flint|flake|knife|blade|stone edge)\b/i.test(i.name)), body = bodies.find((i) => hit.some((c) => c.id === i.id)) || (hit.some((c) => tie && c.id === tie.id && ON.test(c.now)) ? bodies[0] : null); if (!tie || !body || v.usedUp.includes(body.id)) return v;
  const isLot = !!lot && lot.id === body.id, crossed = /\b(cross\w*|an x)\b/i.test(`${req.intent} ${v.what} ${hit.map((c) => c.now).join(' ')}`), left = oneLess(tie), said = cap(hit.find((c) => c.id === body.id)?.now || hit[0].now).replace(/[.\s]*$/, '.');
  return { ...v, joined: left ? { id: tie.id, name: left.name } : null, usedUp: [...new Set([...v.usedUp, body.id, ...(left ? [] : [tie.id])])], changes: v.changes.filter((c) => c.id !== body.id && c.id !== tie.id), items: [{ name: nameFor(body, tie, crossed, isLot), note: said, traits: ['stiff', 'light'] }] };
}
// a mark that says a thing is on, in or round something else goes when it has been taken off it
export function apart(i) { if (!(i.done || []).some((d) => ON.test(d.now))) return i; const done = i.done.filter((d) => !ON.test(d.now)); return { ...i, done, note: `${done.map((d) => `${cap(d.now)}.`).join(' ')} ${i.base || ''}`.trim() }; }
// when the speaker came off its flat stone, its thin front was written down as a stretched skin, and a drum was made with that. He never had such a skin: the stone and the speaker are what there is
export const WAS = 'by putting stone foot together with thin stretched skin';
// his day log said a wire was bent into a loop and hung on a twig, and nothing had been made: it says what came of it
const LOOPED = /^Used small bright wire to make a small bent wire loop\b/;
export function unlooped(m) {
  const E = m.events || [], W = m.workshop, H = (W && W.history) || [], text = 'Meant to make a loop out of small bright wire, but it came to nothing', told = (h) => LOOPED.test(cap(String(h.text || '') || ' '));
  if (!E.some((e) => LOOPED.test(e.label || '')) && !H.some(told)) return m;
  return { ...m, events: E.map((e) => (LOOPED.test(e.label || '') ? { ...e, label: text, text: null } : e)), ...(W ? { workshop: { ...W, history: H.map((h) => (told(h) ? { ...h, text: text[0].toLowerCase() + text.slice(1) } : h)) } } : {}) };
}
function unskin(m, now) {
  const W = m.workshop, drum = W && W.items.find((i) => i.src && i.src.how === WAS); if (!drum) return m;
  let n = W.nextId; const back = (name, src) => ({ id: `n${n++}`, name, note: '', from: 'made', where: 'bench', at: now, looked: 0, ignored: 0, src });
  const items = [...W.items.filter((i) => i !== drum && !(i.name === 'small bright wire' && i.src && i.src.how === 'stone-footed speaker')), back('flat stone', { by: 'apart', how: 'the stone-footed speaker' }), back('speaker', { by: 'apart', how: APART })]; // the wire was the speaker's own
  return { ...m, workshop: { ...W, nextId: n, items }, events: [...(m.events || []), { t: now, kind: 'workshop', label: `${drum.name} came apart on the bench, back into flat stone and speaker`, text: null }], lessons: [...(m.lessons || []), { at: now, by: 'hands', times: 1, text: 'what was over the stone in the rain drum was only the thin front of the speaker, and it was not hide' }].slice(-200) };
}
const APART = 'the worn-out rain frog sound button';
export function joinStep(m, now) {
  let o = m; const pack = o.pack || [], lot = pack.find((i) => sticks.isLot(i) && (i.done || []).some((d) => /\blashed\b.*\b(x|cross\w*)\b/i.test(d.now)));
  if (lot && sticks.countOf(lot) > 2) { // two of them were lashed into a cross, and the whole bundle was marked with it
    const tie = pack.find((i) => i !== lot && BINDER.test(i.name) && (i.done || []).some((d) => /\bcross/i.test(d.now))), mark = lot.done.find((d) => /\blashed\b/i.test(d.now)), made = { name: `two sticks lashed in a cross with ${tie ? threadOf(tie.name) : 'vine'}`, note: cap(mark.now).replace(/[.\s]*$/, '.'), at: mark.at || now, uses: 0, traits: ['stiff', 'light'], made: true, ...(sticks.woodsOf(lot) ? { woods: sticks.woodsOf(lot).slice(-2) } : {}) }, room = pack.length < 8, all = sticks.woodsOf(lot), left = all && all.slice(0, -2), less = tie && oneLess(tie);
    const rest = pack.flatMap((i) => (i === lot ? [sticks.fewer(apart(lot), 2, left ? { woods: left } : {})].filter(Boolean) : i === tie ? [{ ...apart(tie), ...(less ? { name: less.name } : {}) }] : [i]));
    o = room ? { ...o, pack: [...rest, { id: `p${o.packNext || 1}`, ...made }], packNext: (o.packNext || 1) + 1 } : { ...o, pack: rest, workshop: o.workshop ? { ...o.workshop, nextId: o.workshop.nextId + 1, items: [...o.workshop.items, { id: `o${o.workshop.nextId}`, ...made, from: 'pack', where: 'bench', looked: 0, ignored: 0 }] } : o.workshop };
  }
  o = unskin(o, now);
  o = unlooped(o);
  const W = o.workshop; if (W && W.items.some((i) => (i.done || []).some((d) => ON.test(d.now)) || (i.from === 'made' && (!i.src || i.src.by === 'unknown') && /^(button|speaker|label)$/i.test(i.name)))) o = { ...o, workshop: { ...W, items: W.items.map((i) => (i.from === 'made' && (!i.src || i.src.by === 'unknown') && /^(button|speaker|label)$/i.test(i.name) ? { ...i, src: { by: 'apart', how: APART }, note: i.note || { button: 'A round push button. It goes down and does not come up again by itself.', speaker: '', label: 'A bit of stuck-on paper. The print on it says: THIS IS A RAIN FROG IN THE WILD.' }[i.name.toLowerCase()] } : apart(i))) } };
  return setOutside(backOnShelf(o, now), now);
}
// what is big enough to crouch under does not go on a bench: it stands outside, by the workshop
// What it is goes by, and not where it came from: a hoof off a dead tree is a hoof, and stays on the shelf where he put it
const WHERE_FROM = /[\s,]+(?:of|off|from|with|in|on|at|by|for|to|out|under|near|beside|like|that|which|shaped|made|cut|broken|found|left)\b.*$/i;
const tooBig = (i) => { const n = String(i.name || '').replace(WHERE_FROM, ''); return kindOf(n) === 'slab' || /\b(shelter|boulder|hut|log|bench|tree)$/i.test(n); };
// where something that big can stand and be no trouble to anybody: open ground near where it belongs, clear of what is there already, of the trees, and of the ways he walks
const WAYS = (() => { const P = ['burrow', 'puddle', 'workshop', 'radio', 'shrine', 'mailbox', 'log', 'berrybush', 'bugpatch', 'pond', 'hill', 'mirror'].map((k) => PLACES[k]), out = []; return () => { if (!out.length) for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { let a = { x: P[i].x, z: P[i].z }; for (const q of route(a, { x: P[j].x, z: P[j].z })) { const n = Math.max(1, Math.ceil(Math.hypot(q.x - a.x, q.z - a.z) / 0.5)); for (let k = 0; k <= n; k++) out.push([a.x + (q.x - a.x) * k / n, a.z + (q.z - a.z) * k / n]); a = q; } } return out; }; })();
export function standFor(m, near, r = 1.4) {
  const taken = [...(m.creations || []).map((c) => [c.x, c.z, c.kind === 'plant' ? 1.1 : 1.9]), ...(m.out || []).filter((o) => o.place !== 'burrow').map((o) => [o.x, o.z, kindOf(o.name) === 'slab' ? 5 : 1.2]), ...TREES.map((t) => [t.x, t.z, 1.7]), ...Object.values(PLACES).map((p) => [p.x, p.z, 2.4])]; let best = null;
  for (let d = 2.4; d < 7; d += 0.4) for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, x = near.x + Math.cos(a) * d, z = near.z + Math.sin(a) * d; if (!openGround(x, z) || Math.hypot(x, z) > 12.4 * K) continue; const s = clearSpot({ x, z }); if (Math.hypot(s.x - x, s.z - z) > 0.02) continue; const free = Math.min(...taken.map(([a1, b1, q]) => Math.hypot(a1 - x, b1 - z) - q)), way = Math.min(...WAYS().map(([a1, b1]) => Math.hypot(a1 - x, b1 - z))) - r, score = Math.min(0, free) * 4 + Math.min(0, way) * 3 - d * 0.12; if (!best || score > best.score) best = { x, z, score }; }
  return best || clearSpot({ x: near.x + 3, z: near.z });
}
const SPOTS = [['pond', 'by the pond, where the drips can be heard'], ['berrybush', 'by the berry bush'], ['log', 'by the old log']];
// Small things that were once taken for a tree or a log, by the last word of their name, and stood outside: back on the shelf where he had put them, just as they are
export function backOnShelf(m, now) {
  const W = m.workshop, lost = W ? (m.out || []).filter((o) => /^o\d/.test(o.id || '') && /\b(shelter|boulder|hut|log|bench|tree)$/i.test(o.name || '') && !tooBig(o) && SPOTS.some(([p, at2]) => o.place === p && o.at2 === at2)) : []; let o = m;
  for (const i of lost) { if (!fits(o.workshop.items, MAX_SHELF, i)) break; const { x, z, y, place, at2, leftAt, seen, ...it } = i, n = o.workshop.nextId || 1; o = { ...o, out: o.out.filter((x) => x !== i), workshop: { ...o.workshop, nextId: n + 1, items: [...o.workshop.items, { ...it, id: `o${n}`, at: now, where: 'shelf', looked: 0, ignored: 0 }] } }; }
  return o;
}
export function setOutside(m, now) {
  const W = m.workshop, big = W ? W.items.filter((i) => tooBig(i) && ['bench', 'shelf'].includes(i.where)) : [], stray = (m.out || []).filter((o) => kindOf(o.name) === 'slab' && o.place === 'workshop'); if (!big.length && !stray.length) return m;
  let o = { ...m, out: (m.out || []).filter((x) => !stray.includes(x)), ...(W ? { workshop: { ...W, items: W.items.filter((i) => !big.includes(i)) } } : {}) };
  for (const i of [...stray, ...big]) { const { where, looked, ignored, ...it } = i, n = o.out.filter((x) => kindOf(x.name) === 'slab').length, [place, at2] = SPOTS[n % SPOTS.length], at = standFor(o, PLACES[place]); o = { ...o, out: [...o.out, { ...it, x: Math.round(at.x * 100) / 100, z: Math.round(at.z * 100) / 100, y: 0, place, at2, leftAt: now, seen: { key: 'dry', text: 'standing where you left it', at: now } }] }; }
  return o;
}
