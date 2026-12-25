// What he has, and where each thing is, in one plain list that is always as it is this minute. Also how he says what he sets down and picks up:
// he used to be able to move one thing at a time, once every thought, and emptying his pack took him the best part of an hour.
import { atOf } from './bedding.js';
const ID = /\b(?:[powsn]\d+|c[a-z0-9]{7,11})\b/gi, NONE = /^(?:none|no|nothing)\b/i;
export const readMoves = (section, kind) => String(section || '').split('\n').map((l) => l.replace(/^\s*(?:[-*•]|\d[.)])\s+/, '')).filter((l) => l.trim() && !NONE.test(l.trim())).slice(0, 4).map((l) => {
  const [what, b, c] = l.split('|').map((x) => x.trim()), ok = kind === 'put' ? /^p\d+$/ : /^(?:[powsn]\d+|c[a-z0-9]*\d[a-z0-9]*)$/, ids = [...new Set((what.match(ID) || []).map((x) => x.toLowerCase()))].filter((x) => ok.test(x)).slice(0, 8);
  const all = kind === 'put' && /\b(?:all|everything|the rest)\b/i.test(what), but = /\b(?:but|except|besides|apart from)\b/i.test(what);
  return { ids: all ? [] : ids, ...(all ? { all: but ? ids : [] } : {}), where: kind === 'put' ? b || '' : '', why: String((kind === 'put' ? c : b) || '').replace(/^(a few words|why)$/i, '').slice(0, 160) };
}).filter((x) => x.ids.length || x.all);
// the ids he means. "Everything but p2" is all he carries, without that one
export const moveIds = (moves, pack, max) => [...new Set((moves || []).flatMap((x) => (x.all && pack ? pack.map((p) => p.id).filter((id) => !x.all.includes(id)) : x.ids)))].slice(0, max);
const line = (a) => a.map((i) => `[${i.id}] ${i.name}${i.dear ? ` (it matters to you${i.dear.why ? `: ${i.dear.why}` : ''}${i.dear.on ? '; you want it with you' : ''})` : ''}${i.holds ? ` (${i.holds.length ? `in it: ${i.holds.map((x) => x.name).join(', ')}` : 'empty'}${i.lid ? `; covered with ${i.lid.name}` : ''})` : ''}`).join('; ');
export function whereAll(m, max) {
  const pack = m.pack || [], shed = ((m.workshop || {}).items || []).filter((i) => (i.where === 'bench' || i.where === 'shelf') && !i.button), out = (m.out || []).filter((i) => !i.wild && Number.isFinite(i.x)), by = {};
  for (const i of out) { const k = atOf(i) || 'out on the island'; (by[k] = by[k] || []).push(i); }
  return `Where your things are this minute. This is always right, whatever you thought, planned or wrote down earlier:\n- in your pack (${pack.length} of ${max}): ${line(pack) || 'nothing'}\n- in the workshop: ${line(shed.slice(-42)) || 'nothing'}${Object.entries(by).map(([k, v]) => `\n- ${k}: ${line(v)}`).join('')}`;
}
