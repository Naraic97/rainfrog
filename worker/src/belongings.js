// What he has, and where each thing is, in one plain list that is always as it is this minute. Also how he says what he sets down and picks up:
// he used to be able to move one thing at a time, once every thought, and emptying his pack took him the best part of an hour.
import * as life from '../../docs/life.js';
import { atOf } from './bedding.js';
import { stems } from './remember.js';
const ID = /\b(?:[powsn]\d+|c[a-z0-9]{7,11})\b/gi, NONE = /^(?:none|no|nothing)\b/i;
export const readMoves = (section, kind) => String(section || '').split('\n').map((l) => l.replace(/^\s*(?:[-*•]|\d[.)])\s+/, '')).filter((l) => l.trim() && !NONE.test(l.trim())).slice(0, 4).map((l) => {
  const [what, b, c] = l.split('|').map((x) => x.trim()), ok = kind === 'put' ? /^[powsn]\d+$/ : /^(?:[powsn]\d+|c[a-z0-9]*\d[a-z0-9]*)$/, ids = [...new Set((what.match(ID) || []).map((x) => x.toLowerCase()))].filter((x) => ok.test(x)).slice(0, 8);
  const all = kind === 'put' && /\b(?:all|everything|the rest)\b/i.test(what), but = /\b(?:but|except|besides|apart from)\b/i.test(what);
  return { ids: all ? [] : ids, ...(all ? { all: but ? ids : [] } : {}), where: kind === 'put' ? b || '' : '', why: String((kind === 'put' ? c : b) || '').replace(/^(a few words|why)$/i, '').slice(0, 160) };
}).filter((x) => x.ids.length || x.all);
// "p92 | with me | I spin with it" is not a place to put a thing down: it stays on him. A place nobody knows is taken for the workshop shelf, and so his bow went there
const ON_HIM = /^(?:(?:it |they )?(?:keep|keeps|kept|stay|stays|staying|keeping|carry|hold)\b)?(?: (?:it|them|this))?\s*(?:(?:right |close |here )?(?:with|on|by|near|beside) (?:me|myself)|(?:(?:in|inside) )?(?:my |the )?(?:pack|hands?|lap|arms))?(?: (?:always|wherever i go|for now|all the time))?$/;
export const staysOn = (where) => { const w = String(where || '').toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim(); return !!w && ON_HIM.test(w); };
export const keptOn = (moves) => new Set((moves || []).filter((x) => staysOn(x.where)).flatMap((x) => x.ids));
// What he finds lying about keeps the id it had there (o115, w20), and he could not set down, use or draw on a thing like that at all: it stayed in his pack for good.
// The things he is shown an example of all begin with p, so the number alone will do, when only one thing he carries has it
export const inPack = (id, pack) => { if (!pack || pack.some((p) => p.id === id)) return id; const same = /^p\d+$/.test(id) ? pack.filter((p) => /^[owsn]\d+$/.test(p.id) && p.id.slice(1) === id.slice(1)) : []; return same.length === 1 ? same[0].id : id; };
// the ids he means. "Everything but p2" is all he carries, without that one
export const moveIds = (moves, pack, max) => [...new Set((moves || []).flatMap((x) => (x.all && pack ? pack.map((p) => p.id).filter((id) => !x.all.includes(id)) : x.ids.map((id) => inPack(id, pack)))))].slice(0, max);
const line = (a) => a.map((i) => `[${i.id}] ${i.name}${i.dear ? ` (it matters to you${i.dear.why ? `: ${i.dear.why}` : ''}${i.dear.on ? '; you want it with you' : ''})` : ''}${i.holds ? ` (${i.holds.length ? `in it: ${i.holds.map((x) => x.name).join(', ')}` : 'empty'}${i.lid ? `; covered with ${i.lid.name}` : ''})` : ''}`).join('; ');
export function whereAll(m, max) {
  const pack = m.pack || [], shed = ((m.workshop || {}).items || []).filter((i) => (i.where === 'bench' || i.where === 'shelf') && !i.button), out = (m.out || []).filter((i) => !i.wild && Number.isFinite(i.x)), by = {};
  for (const i of out) { const k = atOf(i) || 'out on the island'; (by[k] = by[k] || []).push(i); }
  return `Where your things are this minute. This is always right, whatever you thought, planned or wrote down earlier:\n- in your pack (${pack.length} of ${max}): ${line(pack) || 'nothing'}\n- in the workshop: ${line(shed) || 'nothing'}${Object.entries(by).map(([k, v]) => `\n- ${k}: ${line(v)}`).join('')}`;
}
// ---- how much he is told of each thing ----
// Everything he has is in the list above, every time, by name and place. How each thing was when he last looked, and what it is like to the touch, is told as well for what he has to do with now:
// what lies near him, what is on his mind (cue: the words of it), what matters to him, what is wet, and what he set down not long ago. For the rest it comes back when he goes there or thinks of it.
const NEAR = 7, LATELY = 6 * 3600_000, DAMP = /\b(?:wet|damp|soaked|soggy|not quite dry|nearly dry|drying|frozen|ice|icy)\b/i;
export function inFocus(sim, now, cue) {
  const at = life.pose(sim, now), plan = [...(sim.queue || []), ...((sim.act && [sim.act.intent || {}]) || [])].some((q) => q && /workshop/.test(`${q.place || ''} ${q.at || ''} ${q.id || ''}`)) || [...stems('workshop')].some((w) => cue.has(w)), shed = life.PLACES.workshop, atShed = plan || Math.hypot(at.x - shed.x, at.z - shed.z) < NEAR;
  const minded = (i) => !!i.dear || [...stems(i.name)].some((w) => cue.has(w));
  return { shelf: (i) => atShed || minded(i), out: (i) => minded(i) || !!(i.unseen && i.unseen.of) || Math.hypot(i.x - at.x, i.z - at.z) < NEAR || (!i.wild && (now - (i.leftAt || 0) < LATELY || DAMP.test((i.seen || {}).text || ''))) };
}
// what is not his is not in the list of his things, so what is left out of the telling is still named here, with the place
export function strayLine(l) {
  const by = {}; for (const i of l) (by[i.at2 || 'out on the island'] ||= []).push(i); if (!l.length) return null;
  return `Not yours, only lying where you came across it: ${Object.entries(by).map(([k, v]) => `${k}: ${v.map((i) => `[${i.id}] ${i.name}`).join(', ')}`).join('; ')}`;
}
// ---- what he goes on thinking he has with him ----
// He put it down an hour ago, and his last thoughts still speak of it as in his pack. Read back to him, that was enough to make him say it again, whatever the list said.
const PLAIN = new Set('piece pieces some small little short long flat smooth loose bundle handful scrap lump few pair several more black white grey brown pale other thing things'.split(' '));
const stem = (w) => w.replace(/(?:es|s)$/, ''), wordsOf = (n) => (String(n || '').toLowerCase().split(/\b(?:with|from|for|that|on|in)\b/)[0].match(/[a-z]{3,}/g) || []).filter((w) => !PLAIN.has(w)), headOf = (n) => { const w = wordsOf(n).at(-1); return w ? stem(w) : null; };
const HAS = '(?:in my pack|(?:that |which )?I (?:still |now )?(?:carry|am carrying|have with me|have on me)|with me in my pack|(?:is|are) (?:still |now )?(?:in|on) my (?:hands|arms|back))\\b', BETWEEN = '(?:(?!\\b(?:not|never|no longer|nor|into|back|out|from|and|but|to)\\b)[^.!?;,]){0,40}?';
const MEANS = /\b(?:put|putting|take|taking|gather|gathering|fetch|fetching|get|getting|pick|bring|bringing|room for|want|wish|could|would|if|no|without|had)\b[^.!?;,]*$/i;
// the things of his that this sentence has in his pack, and that lie somewhere else: only when nothing of the kind is on him
export function notOnHim(m, sentence) {
  const s = String(sentence || ''), on = new Set((m.pack || []).flatMap((i) => [i, ...(i.holds || [])]).concat(((m.workshop || {}).items || []).filter((i) => i.where === 'carried')).flatMap((i) => wordsOf(i.name).map(stem))), seen = new Set(), out = [];
  const lies = [...((m.workshop || {}).items || []).filter((i) => !i.button && ['bench', 'shelf'].includes(i.where)).map((i) => [i, 'in the workshop']), ...(m.out || []).filter((i) => !i.gone && !i.wild && Number.isFinite(i.x)).map((i) => [i, atOf(i) || 'out on the island'])];
  for (const [i, where] of lies) {
    const h = headOf(i.name); if (!h || on.has(h)) continue;
    const hit = new RegExp(`\\b${h}(?:es|s)?\\b${BETWEEN}\\b${HAS}`, 'i').exec(s) || new RegExp(`\\bmy pack (?:still )?(?:has|holds)\\b${BETWEEN}\\b${h}(?:es|s)?\\b`, 'i').exec(s);
    if (!hit || MEANS.test(s.slice(0, hit.index).split(/[,;]/).at(-1))) continue;
    if (!seen.has(`${h}|${where}`)) { seen.add(`${h}|${where}`); out.push({ h, word: (new RegExp(`\\b${h}(?:es|s)?\\b`, 'i').exec(hit[0]) || [h])[0].toLowerCase(), where }); }
  }
  return out;
}
export function packLines(m, back = 3) {
  const by = new Map(); for (const t of (m.thoughts || []).slice(-back)) for (const s of String(t.text || '').split(/(?<=[.!?])\s+/)) for (const x of notOnHim(m, s)) by.set(x.h, { word: x.word, at: new Set([...((by.get(x.h) || {}).at || []), x.where]) });
  return [...by.values()].map(({ word, at }) => `You have been thinking that you have ${word} with you. You have put it down since, and there is none on you now. Where it is: ${[...at].join('; ')}.`);
}
