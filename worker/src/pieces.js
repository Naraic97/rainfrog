// A thing made of more than one piece is kept as its pieces: which they were, where he put each one, and what holds it there. The picture is drawn from that, and so is what happens to it
// afterwards: green stems shrink and let go, skin draws up tight, a stick jammed in wet wood drops out when the wood has dried. When a join has let go, that piece comes off and lies by
// itself again. And if he said why he picked something, that is kept with it, in his own words. He is told only what he can see of it.
import { slack, SLIPS } from './knots.js';
import { wetOf } from './weathering.js';
import { kindOf } from '../../docs/drawn.js';
import { STUFF, srcOf } from './thread.js';
import { isLot, woodColors } from './sticks.js';
import { isTar, isResin } from './tar.js';
const nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|one|two|his)\s+/i, ''), r2 = (v) => Math.round(v * 100) / 100, cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const LIES = ['flat', 'upright', 'across', 'along', 'leaning', 'round'], WHERE = ['middle', 'end', 'far end', 'top', 'bottom'], HELD = ['tied', 'stuck', 'pegged', 'wedged', 'resting'];
// ---------- why he picked it ----------
const WHY = /\b(because|since|as (?=(?:it|they|this|that|the)\b)|for (?=(?:it is|it's|they are)\b)|it is the (?:one|only)|i (?:have )?(?:noticed|found|seen|learned|know|remember))\b/i;
export function whyIn(text) { // the part of what he wrote that gives a reason, and nothing if it gives none
  const t = String(text || '').replace(/\s+/g, ' ').trim(), k = t.search(WHY); if (k < 0) return ''; const s = t.slice(k).split(/(?<=[.!?])\s/)[0].replace(/[\s,;:.]+$/, ''); return s.split(/\s+/).length >= 4 ? `${cap(s).slice(0, 180)}.` : '';
}
// ---------- the pieces ----------
const TIE = /\b(vines?|creepers?|cords?|twine|string|rope|strips?|strands?|thongs?|laces?|fib(?:re|er)s?|sinews?|thread|yarn|withy|withies|tendrils?)\b/i, SHAPE = [['flake', /\b(flakes?|blade|sliver|chips?)\b/i], ['feather', /\bfeathers?\b/i], ['sheet', /\b(hide|rawhide|leather|skin|cloth|felt|(?:sheet|strip|piece)s? of (?:\w+ )?bark|leaf|leaves|mat)\b/i], ['bundle', /\b(bundle|reeds?|grass|straw|rushes|bracken|heather|moss)\b/i], ['slab', /\b(flat stone|slate|slab|plank|board|tile)\b/i], ['stick', /\b(sticks?|rods?|branch(?:es)?|twigs?|poles?|logs?|stake|shaft|length of wood|wood|bones?|canes?|bamboo|driftwood|reed stem|splinters?)\b/i], ['shell', /\bshells?\b/i], ['cup', /\b(cup|bowl|pot|gourd)\b/i], ['stone', /\b(stones?|pebbles?|cobble|flint|rock|quartz|clay|lump|cones?|nut|ball)\b/i]];
export const shapeOf = (i) => { const hit = SHAPE.find(([, re]) => re.test(nm(i))); return hit ? hit[0] : null; };
const COLOR = { flake: '#4b5057', feather: '#7d858c', bundle: '#c9b26a', slab: '#6f7478', shell: '#e6dccb', cup: '#9b6a4a', stone: '#8f8a80' };
const colorOf = (i, s) => (s === 'stick' ? (/\bbones?\b/i.test(nm(i)) ? '#e4dcc6' : /\b(cane|bamboo)\b/i.test(nm(i)) ? '#b9ad62' : woodColors(i, 1)[0]) : s === 'sheet' ? (/\bbark\b/i.test(nm(i)) ? (i.wood === 'birch' ? '#e9e2d3' : '#7a5a40') : /\bleather\b/i.test(nm(i)) ? '#8a5a34' : /\blea(?:f|ves)\b/i.test(nm(i)) ? '#5c8a47' : /\bfelt\b/i.test(nm(i)) ? '#96683d' : '#d9c79c') : /\b(red|ochre)\b/i.test(nm(i)) ? '#9b5b45' : /\b(white|chalk|quartz)\b/i.test(nm(i)) ? '#e0dcd0' : /\bplank|board\b/i.test(nm(i)) ? woodColors(i, 1)[0] : COLOR[s] || '#8f8a80');
const longOf = (i) => (/\b(long|pole|big|thick|log|length)\b/i.test(nm(i)) ? 1.25 : /\b(short|small|twigs?|peg|little)\b/i.test(nm(i)) ? 0.6 : 1), thickOf = (i) => (/\b(thick|log|big|heavy|length)\b/i.test(nm(i)) ? 1.7 : /\b(thin|twigs?|splinters?|straight rod)\b/i.test(nm(i)) ? 0.7 : 1);
const joinOf = (held, by) => (held === 'tied' ? { how: 'tied', by: by ? nm(by) : 'a length of cord' } : held === 'stuck' ? { how: 'stuck', by: by ? nm(by) : 'resin' } : { how: held });
// what the judge says of how it was put together, checked: only pieces he really had, each fastened to one that was there before it
export function readBuild(raw, ids) {
  const ok = new Set(ids), out = []; for (const x of Array.isArray(raw) ? raw.slice(0, 8) : []) { const id = String((x && x.id) || '').toLowerCase().trim(); if (!ok.has(id)) continue; const pick = (v, l, d) => { const t = String(v || '').toLowerCase().trim(); return l.includes(t) ? t : d; };
    out.push({ id, lies: pick(x.lies, LIES, out.length ? 'across' : 'flat'), on: String(x.on || '').toLowerCase().trim(), where: pick(x.where, [...WHERE, 'both ends'], 'middle'), held: pick(x.held, HELD, 'resting'), with: ok.has(String(x.with || '').toLowerCase().trim()) ? String(x.with).toLowerCase().trim() : null, firm: x.firm !== false }); }
  return out;
}
// where he said a piece should go, in his own words, which count for more than anybody's guess
function saidOf(i, text) { const words = bare(nm(i)).toLowerCase().split(/\s+/), last = words.at(-1).replace(/s$/, ''), m = last.length > 2 && new RegExp(`\\b${last.replace(/[^a-z]/g, '')}\\w*\\b([^,.;]{0,46})`, 'i').exec(text), t = m ? m[1] : ''; const lies = /\b(across|crossways|crosswise)\b/i.test(t) ? 'across' : /\b(upright|standing|straight up)\b/i.test(t) ? 'upright' : /\b(along|beside|alongside|next to)\b/i.test(t) ? 'along' : /\b(round|around|over)\b/i.test(t) && ['sheet', 'bundle'].includes(shapeOf(i)) ? 'round' : /\b(leaning|slantwise|at a slant)\b/i.test(t) ? 'leaning' : null, where = /\b(?:at|to|on|in|near|across|over|round) (?:the|one|its) (?:\w+ )?(?:end|tip)\b/i.test(t) ? 'end' : /\bmiddle\b/i.test(t) ? 'middle' : /\bon top\b/i.test(t) ? 'top' : /\bbottom\b/i.test(t) ? 'bottom' : null; return { ...(lies ? { lies } : {}), ...(where ? { where } : {}) }; }
export function piecesOf(v, items, req) {
  const used = items.filter((i) => (v.usedUp || []).includes(i.id) || (v.build || []).some((b) => b.id === i.id)), said = `${req.intent || ''} ${req.why || ''}`; let list = v.build || []; const ties = new Set(list.map((b) => b.with).filter(Boolean));
  if (!list.length) { const tie = used.find((i) => TIE.test(nm(i)) && !isLot(i) && shapeOf(i) !== 'stick') || used.find((i) => isTar(i) || isResin(i)), rest = used.filter((i) => i !== tie); if (!tie || rest.length < 2) return null; ties.add(tie.id); const cross = /\b(cross\w*|an x)\b/i.test(`${said} ${v.what}`); list = rest.map((i, k) => ({ id: i.id, lies: k ? (cross ? 'across' : 'along') : 'flat', on: rest[0].id, where: 'middle', held: TIE.test(nm(tie)) ? 'tied' : 'stuck', with: tie.id, firm: true })); }
  list = list.filter((b) => !ties.has(b.id) && items.some((i) => i.id === b.id)); if (list.length < 2 || list.length > 5) return null;
  const out = [], at = new Map(); for (const [k, b] of list.entries()) { const i = items.find((x) => x.id === b.id), s = shapeOf(i); if (!s || at.has(b.id)) return null; const w = k ? saidOf(i, said) : /\bupright|standing\b/i.test(saidOf(i, said).lies || '') ? { lies: 'upright' } : {}, by = b.with && items.find((x) => x.id === b.with);
    const join = k ? { ...joinOf(b.held === 'tied' && by && !TIE.test(nm(by)) && (isTar(by) || isResin(by)) ? 'stuck' : b.held, by), on: at.has(b.on) ? at.get(b.on) : 0, at: w.where || (b.where === 'both ends' ? 'middle' : b.where), ...(b.held === 'tied' ? { wet: Math.round(by ? wetOf(by) : 14), c: by ? (STUFF[srcOf(by)] || { color: /\bvine|creeper|tendril/i.test(nm(by)) ? '#7f8a45' : '#b89b62' }).color : '#b89b62' } : b.held === 'wedged' ? { wet: Math.round(wetOf(i)) } : b.held === 'stuck' ? { c: by && isTar(by) ? '#1d1512' : '#b5792c' } : {}), ...(b.firm ? {} : { weak: 1 }) } : null;
    at.set(b.id, out.length); out.push({ s, c: colorOf(i, s), l: r2(longOf(i)), t: r2(thickOf(i)), lies: w.lies || b.lies, ...(join ? { join } : {}), was: { name: isLot(i) ? `one of ${/\b(sticks|branches|rods|twigs)\b/i.test(nm(i)) ? 'the sticks' : 'them'}` : nm(i), note: String(i.note || '').slice(0, 200), ...(i.wood ? { wood: i.wood } : {}), ...(i.traits ? { traits: i.traits } : {}) } }); }
  return out;
}
// ---------- how the joins are now ----------
// how wet what holds it is now. `base` is how wet the whole thing was when that join was last drawn up, if it has been since the thing was made
export const slackWet = (j, i) => { const all = Number.isFinite(i.wet) ? i.wet : 14, from = j.base || i.asmWet; return from > 0 && Number.isFinite(j.wet) ? Math.min(100, j.wet * Math.min(1.3, all / from)) : all; };
// 0 is fast, 1 has let go
export function looseness(p, i) {
  const j = p.join; if (!j || j.off) return j ? 1 : 0; const wet = slackWet(j, i); let s = j.weak ? 0.45 : 0.05;
  if (j.how === 'tied') s += Math.max(-0.4, slack({ name: j.by, knot: { wet: j.wet }, wet }) / SLIPS) * 0.95; else if (j.how === 'wedged') s += Math.max(0, (j.wet - wet) / 60); else if (j.how === 'resting') s += 0.2;
  return r2(Math.max(0, Math.min(1, s + 0.06 * Math.min(6, i.worn || 0))));
}
export const modelOf = (i) => ({ v: 3, parts: [], bit: { k: 'asm', p: i.asm.map((p) => ({ s: p.s, c: p.c, l: p.l, t: p.t, lies: p.lies, ...(p.join ? { on: p.join.on, at: p.join.at, how: p.join.how, ...(p.join.c ? { jc: p.join.c } : {}), slack: Math.round(looseness(p, i) * 10) / 10 } : {}) })) } });
const SITS = { flat: 'lies flat', upright: 'stands up', across: 'goes across', along: 'lies along', leaning: 'leans on', round: 'goes round' };
// for the people who watch: each piece, where it is, what holds it, and how that is just now
export function joinsPublic(i) {
  if (!i.asm) return null; return i.asm.map((p, k) => { const j = p.join, on = j && i.asm[j.on], s = looseness(p, i); if (!j) return { name: bare(p.was.name), text: i.asm.length > 2 ? 'the piece the others are fastened to' : 'the piece the other is fastened to' }; const at = { middle: 'at the middle', end: 'at one end', 'far end': 'at the far end', top: 'at the top', bottom: 'at the bottom' }[j.at], held = { tied: `tied with ${j.by}`, stuck: `stuck with ${j.by}`, pegged: 'held by a peg', wedged: 'pushed in tight', resting: 'only resting there' }[j.how];
    return { name: bare(p.was.name), text: `${SITS[p.lies]}${['across', 'along', 'leaning', 'round'].includes(p.lies) ? ` the ${bare(on.was.name)}` : ` on the ${bare(on.was.name)}`}${p.lies === 'round' ? '' : `, ${at}`}, ${held}`, now: s >= 1 ? 'come off' : s >= 0.45 ? 'loose' : 'firm' }; });
}
export const lookAt = (i) => (i.asm && i.asm.length > 1 ? { ...i, model: modelOf(i) } : i);
// after a try: the new thing keeps its pieces, and his reason, if he gave one
export function settleIn(pack, made, v, items, req) {
  if (!made.length) return pack; const why = req.why || whyIn(req.intent), it = made[0], own = (v.build || []).length > 1 || (v.usedUp || []).length > 1, asm = own && !kindOf(it.name) && !/\b(spear|arrow|bow|drum|rattle|whistle|flute|basket|net|mat|necklace|axe|adze|knife|sling|trap|torch|cup|bowl|pot|pouch|mitten|cone)\b/i.test(it.name) ? piecesOf(v, items, req) : null;
  if (!why && !asm) return pack; return pack.map((i) => (i.id !== it.id ? i : { ...i, ...(why ? { chose: why } : {}), ...(asm ? { asm, asmWet: Math.max(1, Number.isFinite(i.wet) ? i.wet : 14) } : {}) }));
}
// Time passes over what he has put together. It is seen to loosen before it lets go
export function joinsStep(m, now) {
  let o = m, did = false; const events = [], fallen = [];
  const go = (i, home) => { if (!i.asm) return i; let x = i; for (const [k, p] of i.asm.entries()) { if (!p.join || p.join.off) continue; const s = looseness(p, i); if (s >= 0.6 && !p.join.told) { x = { ...x, asm: x.asm.map((q, n) => (n === k ? { ...q, join: { ...q.join, told: 1 } } : q)) }; events.push({ t: now, kind: 'workshop', label: `the ${bare(p.was.name)} on ${i.name} has gone loose`, text: null }); did = true; }
      if (s >= 1) { const kids = x.asm.some((q, n) => n > k && q.join && q.join.on === k); if (kids || x.asm.length < 2) continue; x = { ...x, asm: x.asm.filter((_, n) => n !== k).map((q) => (q.join && q.join.on > k ? { ...q, join: { ...q.join, on: q.join.on - 1 } } : q)) }; fallen.push({ p, i, home }); events.push({ t: now, kind: 'workshop', label: `the ${bare(p.was.name)} came away from ${i.name}`, text: p.join.how === 'tied' ? `${cap(p.join.by)} had gone thin and slack round it.` : null }); did = true; break; } }
    if (x.asm && x.asm.length === 1) { const w = x.asm[0].was, { asm, asmWet, chose, mix, mixHow, model, ...rest } = x; x = { ...rest, name: w.name.replace(/^one of the sticks$/, 'a stick'), note: `${w.note || ''} It was part of ${i.name} until that came apart.`.trim(), base: undefined, done: [], ...(w.wood ? { wood: w.wood } : {}), ...(w.traits ? { traits: w.traits } : {}) }; } return x; };
  const list = (l, home) => { const n = (l || []).map((i) => go(i, home)); return n.some((x, k) => x !== l[k]) ? n : l; }, pack = list(m.pack, 'pack'), out = list(m.out, 'out'), shelf = m.workshop && list(m.workshop.items, 'shelf'); if (!did) return m;
  o = { ...o, pack, out, ...(shelf ? { workshop: { ...m.workshop, items: shelf } } : {}), events: [...(m.events || []), ...events].slice(-400) };
  for (const { p, i, home } of fallen) { const q = { name: p.was.name.replace(/^one of the sticks$/, 'a stick'), note: `${p.was.note || ''} It came away from ${i.name}.`.trim(), at: now, uses: 0, ...(p.was.wood ? { wood: p.was.wood } : {}), ...(p.was.traits ? { traits: p.was.traits } : {}), wet: i.wet, made: true };
    if (home === 'shelf') { const W = o.workshop; o = { ...o, workshop: { ...W, nextId: W.nextId + 1, items: [...W.items, { id: `o${W.nextId}`, ...q, from: 'pack', where: i.where || 'bench', looked: 0, ignored: 0 }] } }; } else { const it = { id: `p${o.packNext || 1}`, ...q }; o = { ...o, packNext: (o.packNext || 1) + 1, ...(home === 'pack' ? { pack: [...o.pack, it] } : { out: [...o.out, { ...it, x: r2(i.x + 0.35), z: r2(i.z + 0.2), y: i.y || 0, ...(i.place ? { place: i.place } : {}), ...(i.at2 ? { at2: i.at2 } : {}), leftAt: now }] }) }; } }
  return o;
}
// what he can see and feel of a thing he put together, when he looks at what he has
export function saysNow(i) { if (!i.asm) return ''; const l = i.asm.filter((p) => p.join && looseness(p, i) >= 0.45).map((p) => bare(p.was.name)); return l.length ? `The ${l.join(' and the ')} ${l.length > 1 ? 'move' : 'moves'} about in ${l.length > 1 ? 'their' : 'its'} place when he shakes it.` : ''; }
