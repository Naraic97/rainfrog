// Everything that has ever been left for him, kept for good and apart from his own mind: his mind holds only the newest notes, and his day log only about a day.
// A thing left, a message and a picture are told apart, and so is who it was from and who it was for. Only the page reads this; he is never shown it.
import { BEFORE } from './giftsbefore.js';
import { openedGifts } from './present.js';
const KEY = 'giftlog:', LEFT = /^someone left (.+) (on the offer table|in your pack)$/, FORQ = /^someone left (.+) for (?:Quill|the hedgehog)$/i, GIVEN = /^was given (.+)$/, own = (n) => String(n || '').replace(/\s*(?:A gift from Quill|Made by Quill|Quill left it)\.?\s*$/i, '').trim();
const month = (t) => new Date(t).toISOString().slice(0, 7);
// what his mind still knows of
export function giftsNow(m) {
  const E = m.events || [], items = [...((m.workshop && m.workshop.items) || []), ...(m.pack || [])], out = [];
  for (const g of m.gifts || []) out.push({ id: g.id, at: g.at, kind: g.picture ? 'picture' : 'message', text: g.text, ...(g.toQuill ? { to: 'quill' } : {}), ...(g.seenAt ? { seenAt: g.seenAt } : {}), ...(g.reaction ? { reaction: g.reaction } : {}), ...(g.answer ? { answer: g.answer } : {}) });
  for (const e of E) {
    const l = e.label || '', a = LEFT.exec(l), b = !a && FORQ.exec(l), c = !a && !b && e.kind === 'gift' && GIVEN.exec(l), hit = a || b || c; if (!hit) continue;
    const it = a ? items.find((i) => i.name === a[1] && Math.abs((i.at || 0) - e.t) < 5000) : null, q = a && ((it && it.from === 'quill') || E.some((x) => x.kind === 'talk' && Math.abs(x.t - e.t) <= 10 && x.label.startsWith('Quill') && x.label.includes(a[1])));
    out.push({ id: `item${e.t}`, at: e.t, kind: 'thing', name: hit[1], note: it ? own(it.note) : '', ...(q ? { by: 'quill' } : {}), ...(b ? { to: 'quill' } : {}) });
  }
  return [...out, ...openedGifts(m)];
}
// newer words about the same one win, but a note once known is not lost when the thing has gone
export function joinGifts(...lists) {
  const all = new Map(); for (const g of lists.flat()) { const was = all.get(g.id); all.set(g.id, was ? { ...was, ...g, ...(was.note ? { note: was.note } : {}) } : g); }
  return [...all.values()].sort((a, b) => a.at - b.at);
}
const kept = async (s) => { const months = (await s.get(`${KEY}months`)) || []; return { months, list: (await Promise.all(months.map((k) => s.get(KEY + k)))).flatMap((x) => x || []) }; };
// after each step: what is new, or answered since, is written down. Nothing is written when nothing changed
export async function keepGifts(s, m) {
  const by = new Map(); for (const g of giftsNow(m)) { const k = month(g.at); if (!by.has(k)) by.set(k, []); by.get(k).push(g); }
  for (const [k, list] of by) {
    const was = (await s.get(KEY + k)) || [], now = joinGifts(was, list); if (JSON.stringify(was) === JSON.stringify(now)) continue;
    const months = (await s.get(`${KEY}months`)) || []; await s.put(KEY + k, now); if (!months.includes(k)) await s.put(`${KEY}months`, [...months, k].sort());
  }
}
export const allGifts = async (s, m) => joinGifts(BEFORE, (await kept(s)).list, giftsNow(m));
