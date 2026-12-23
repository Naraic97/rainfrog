// When he fastens things together they are one thing, and the pieces that went into it are not lying about as well. What an old mark says about being on or in something else is only so while it is.
import * as sticks from './sticks.js';
import { PLACES, clearSpot } from '../../docs/life.js';
import { kindOf } from '../../docs/drawn.js';
const HOLD = /\b(lashed|bound|tied|wound|wrapped|pegged|wedged|threaded|fastened|fixed|knotted|stuck|glued|pushed)\b/i, FAIL = /\b(slip(?:s|ped)|fell (?:apart|off|away)|came (?:loose|undone|apart|away)|would not (?:hold|stay|tie|bend)|did not hold|snapped|sprang (?:apart|open)|let go)\b/i;
const BINDER = /\b(vines?|cord|twine|string|strips?|strands?|thong|rope|fib(?:re|er)s?|withy|withies|tendril|lace)\b/i, ON = /\b(pushed|wound|wrapped|tied|bound|lashed|threaded|pegged|wedged|fitted|hung|sits?|crossed)\b[^.]*\b(through|round|around|into|onto|over|to|on|in an? x|at the middle|together|crossed)\b/i;
const bare = (n) => String(n || '').replace(/^(an?|the|some)\s+/i, '').trim(), cap = (s) => s[0].toUpperCase() + s.slice(1), cut = (s, n) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, ''));
const threadOf = (n) => (/vine/i.test(n) ? 'vine' : /twine/i.test(n) ? 'twine' : /cord|rope/i.test(n) ? 'cord' : /thong|strip/i.test(n) ? 'a strip' : (BINDER.exec(n) || ['cord'])[0].toLowerCase());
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
const APART = 'the worn-out rain frog sound button';
export function joinStep(m, now) {
  let o = m; const pack = o.pack || [], lot = pack.find((i) => sticks.isLot(i) && (i.done || []).some((d) => /\blashed\b.*\b(x|cross\w*)\b/i.test(d.now)));
  if (lot && sticks.countOf(lot) > 2) { // two of them were lashed into a cross, and the whole bundle was marked with it
    const tie = pack.find((i) => i !== lot && BINDER.test(i.name) && (i.done || []).some((d) => /\bcross/i.test(d.now))), mark = lot.done.find((d) => /\blashed\b/i.test(d.now)), made = { name: `two sticks lashed in a cross with ${tie ? threadOf(tie.name) : 'vine'}`, note: cap(mark.now).replace(/[.\s]*$/, '.'), at: mark.at || now, uses: 0, traits: ['stiff', 'light'], made: true }, room = pack.length < 8, less = tie && oneLess(tie);
    const rest = pack.flatMap((i) => (i === lot ? [sticks.fewer(apart(lot), 2)].filter(Boolean) : i === tie ? [{ ...apart(tie), ...(less ? { name: less.name } : {}) }] : [i]));
    o = room ? { ...o, pack: [...rest, { id: `p${o.packNext || 1}`, ...made }], packNext: (o.packNext || 1) + 1 } : { ...o, pack: rest, workshop: o.workshop ? { ...o.workshop, nextId: o.workshop.nextId + 1, items: [...o.workshop.items, { id: `o${o.workshop.nextId}`, ...made, from: 'pack', where: 'bench', looked: 0, ignored: 0 }] } : o.workshop };
  }
  const W = o.workshop; if (W && W.items.some((i) => (i.done || []).some((d) => ON.test(d.now)) || (i.from === 'made' && (!i.src || i.src.by === 'unknown') && /^(button|speaker|label)$/i.test(i.name)))) o = { ...o, workshop: { ...W, items: W.items.map((i) => (i.from === 'made' && (!i.src || i.src.by === 'unknown') && /^(button|speaker|label)$/i.test(i.name) ? { ...i, src: { by: 'apart', how: APART }, note: i.note || { button: 'A round push button. It goes down and does not come up again by itself.', speaker: '', label: 'A bit of stuck-on paper. The print on it says: THIS IS A RAIN FROG IN THE WILD.' }[i.name.toLowerCase()] } : apart(i))) } };
  if (o.workshop && o.workshop.items.some((i) => tooBig(i) && ['bench', 'shelf'].includes(i.where))) o = setOutside(o, now);
  return o;
}
// what is big enough to crouch under does not go on a bench: it stands outside, by the workshop
const tooBig = (i) => kindOf(i.name) === 'slab' || /\b(shelter|boulder|hut|log|bench|tree)$/i.test(i.name || '');
const ROUND = [[2.6, 1.6], [2.9, -0.6], [1.0, 3.0], [3.9, 0.6], [3.6, 2.6], [-0.8, 3.4]];
export function setOutside(m, now) {
  const W = m.workshop, big = W.items.filter((i) => tooBig(i) && ['bench', 'shelf'].includes(i.where)), out = [...(m.out || [])], P = PLACES.workshop;
  for (const i of big) { const at = ROUND.map(([x, z]) => clearSpot({ x: P.x + x, z: P.z + z })).find((q) => !out.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 1.1)) || clearSpot({ x: P.x + 3, z: P.z + 3.5 }), { where, looked, ignored, ...it } = i; out.push({ ...it, x: Math.round(at.x * 100) / 100, z: Math.round(at.z * 100) / 100, y: 0, place: 'workshop', at2: 'outside the workshop', leftAt: now, seen: { key: 'dry', text: 'standing where you left it', at: now } }); }
  return { ...m, out, workshop: { ...W, items: W.items.filter((i) => !big.includes(i)) } };
}
