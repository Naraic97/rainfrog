// Where each of his things came from, and why he has it, for the people who watch. It is worked out once, from what happened, and then stays with the thing.
const bare = (n) => String(n || '').toLowerCase().replace(/^(a|an|some|the)\s+/i, '').trim();
import { whole } from './shelf.js';
// a note that was cut off in the middle of a sentence before notes were kept whole
const cutOff = (i) => { const t = String((i && i.note) || ''); return t.length >= 290 && !/[.!?…"')]$/.test(t); };
// how he came to make it, out of what he meant to do at the time, told of him and not by him, and never stopping in the middle of a word
const HIM = { i: 'he', me: 'him', my: 'his', mine: 'his', myself: 'himself', "i'm": 'he is', "i'll": 'he will', am: 'is' };
export function howOf(intent) {
  let t = String(intent || '').replace(/\s+/g, ' ').trim().replace(/^(?:(?:and|then|next|first|now|so)\b[, ]*)+/i, ''); const want = /^(?:i )?(?:want|hope|would like|wish) to (?:see|know|find out|learn)\b/i.test(t) || /^to (?:see|know|find out|learn)\b/i.test(t);
  t = t.replace(/^(?:i (?:will|shall|am going to|mean to|want to|hope to|would like to)|i'll|to|want to|hope to)\s+/i, '').split(/(?<=[.!?])\s/)[0].replace(/[.!?\s]+$/, ''); if (!t || !/^[a-z]/i.test(t)) return null;
  t = t.replace(/\b(?:I'm|I'll|I|me|my|mine|myself|am)\b/g, (w) => HIM[w.toLowerCase()]); t = t[0].toLowerCase() + t.slice(1);
  if (t.length > 150) { const c = t.slice(0, 150), k = Math.max(c.lastIndexOf(', '), c.lastIndexOf('; ')); t = k > 40 ? c.slice(0, k) : `${c.slice(0, c.lastIndexOf(' '))}…`; }
  return `${want ? 'when he wanted to' : 'when he set out to'} ${t}`;
}
const badHow = (s) => !!(s && s.by === 'made' && s.how && !/^(?:when he|by |from )/i.test(s.how));
export function whence(i, m) {
  const n = bare(i.name), note = String(i.note || ''), ev = (m.events || []).filter((e) => String(e.label || '').toLowerCase().includes(n));
  const put = ev.map((e) => /^put (.+) together with (.+) and made /i.exec(e.label)).find((x) => x); if (put && i.from === 'made') return { by: 'made', at: i.at, how: `by putting ${put[1]} together with ${put[2]}` };
  const out = /^it came out of (?:the |a )?(.+?)\.?$/i.exec(note); if (out) return { by: 'apart', at: i.at, how: `the ${out[1]}, when he pushed it back into clay` };
  if (i.from === 'quill' || /\bmade by quill\b|\bquill (?:made|brought|found|gave)\b/i.test(note) || ev.some((e) => new RegExp(`(quill|hedgehog)[^.]*(brought|left|gave|made)`, 'i').test(e.label))) return { by: 'quill', at: (ev[0] || i).at || (ev[0] || {}).t || i.at };
  if (i.from === 'visitor' || ev.some((e) => /^someone left\b/i.test(e.label))) return { by: 'you', at: i.at };
  if (i.wild || ev.some((e) => /^came across\b/i.test(e.label))) return { by: 'found', at: i.at, where: i.at2 || null };
  const g = /^picked up at (?:the )?([^.,]+)/i.exec(note); if (g) return { by: 'found', at: i.at, where: `at the ${g[1]}` };
  if (/^from taking apart\b|^from the old pieces\b/i.test(note)) return { by: 'made', at: i.at, how: note.slice(0, 90) };
  if (i.made || i.was) { const t = (m.tries || []).filter((x) => (x.made || []).some((k) => bare(k) === n)).at(-1); return { by: 'made', at: i.at, ...(t && howOf(t.intent) ? { how: howOf(t.intent) } : {}) }; }
  if (/^s\d/.test(i.id || '')) return { by: 'start', at: i.at }; return i.id && /^o\d/.test(i.id) && i.from !== 'pack' ? { by: 'you', at: i.at } : { by: 'unknown', at: i.at };
}
export function whenceStep(m) {
  if (m.workshop && (m.workshop.items || []).some(cutOff)) m = { ...m, workshop: { ...m.workshop, items: m.workshop.items.map((i) => (cutOff(i) ? { ...i, note: whole(`${i.note} -`, i.note.length) } : i)) } };
  const on = (l) => (l || []).map((i) => (i.src && i.src.by !== 'unknown' && !badHow(i.src) ? i : (() => { const src = whence(i, m); if (badHow(i.src)) return { ...i, src: src.by === 'made' ? { ...src, at: i.src.at } : { by: 'made', at: i.src.at } }; return i.src && src.by === 'unknown' ? i : { ...i, src }; })()));
  if (![m.pack, m.out, m.workshop && m.workshop.items].some((l) => (l || []).some((i) => !i.src || i.src.by === 'unknown' || badHow(i.src)))) return m;
  return { ...m, pack: on(m.pack), ...(m.out ? { out: on(m.out) } : {}), ...(m.workshop ? { workshop: { ...m.workshop, items: on(m.workshop.items) } } : {}) };
}
