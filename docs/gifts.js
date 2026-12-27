// The Gifts tab: everything that was left for him, day by day, with objects, messages and pictures told apart. The frog cannot change this file.
import { byName, saidThings, wholeName } from './thingcards.js?v=20261221zzzzzzzzzzzzc';
const cap = (t) => { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }, some = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const EVERY = 60_000; let list = null, at = 0, mark = '', asking = false;
// the whole list is asked for only while somebody looks at this tab, and again when something in the newest ones has changed
export function askGifts(url, L, done) {
  const now = JSON.stringify(((L && L.gifts) || []).slice(-3).map((g) => [g.id, g.seenAt, g.answer])); if (!url || asking || (list && now === mark && Date.now() - at < EVERY)) return;
  asking = true; fetch(`${url}/gifts`).then((r) => (r.ok ? r.json() : null)).then((j) => { if (!j || !Array.isArray(j.gifts)) return; const was = JSON.stringify(list); list = j.gifts; mark = now; if (JSON.stringify(list) !== was) done(); }).catch(() => {}).finally(() => { asking = false; at = Date.now(); });
}
// until the whole list has come, the newest ones that are always there
const newest = (L) => ((L && L.gifts) || []).map((g) => { if (!g.item) return { ...g, kind: g.picture ? 'picture' : 'message', to: g.toQuill ? 'quill' : undefined }; const m = /^(.+?), left (?:on the offer table|in his pack)(?:: ([\s\S]*))?$/.exec(g.text) || [0, g.text, '']; return { id: g.id, at: g.at, kind: 'thing', name: m[1], note: m[2] || '' }; });
export const giftList = (L) => list || newest(L);
const LONDON = { timeZone: 'Europe/London' }, dayOf = (t) => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...LONDON }), timeOf = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...LONDON });
export const badgeOf = (g) => (g.kind === 'thing' ? (g.by === 'quill' ? 'Object from Quill' : g.to === 'quill' ? 'Object for Quill' : g.from === 'parcel' ? 'Object from the parcel' : 'Object') : g.kind === 'picture' ? 'Picture shown' : g.to === 'quill' ? 'Message to Quill' : 'Message');
export const countOf = (l) => { const n = (k) => l.filter((g) => g.kind === k).length; return [[n('thing'), 'object'], [n('message'), 'message'], [n('picture'), 'picture']].filter((x) => x[0]).map(([k, w]) => some(k, w)).join(', '); };
function row(L, el, g, go) {
  const r = el('div', `giftrow ${g.kind}`), top = el('p', 'gtop'), body = el('div', 'gbody'); top.append(el('b', 'gkind', badgeOf(g)), el('span', 'when', timeOf(g.at)));
  if (g.kind === 'thing') {
    const t = byName(L, g.name); if (t) body.append(saidThings(L, el, [t], go)); else { const s = el('p', 'gname', cap(wholeName(g.name))); s.append(el('small', '', /\bred parcel$/i.test(g.name) && giftList(L).some((x) => x.from === 'parcel') ? 'He has opened it' : 'Used up or changed since')); body.append(s); } if (g.note) body.append(el('p', 'quiet', cap(g.note)));
  } else {
    const p = /^([\s\S]*?)\s*\[a picture: ([\s\S]*)\]$/.exec(g.text || ''), words = p ? p[1] : g.text, say = (c, lead, text) => { const q = el('p', c); if (lead) q.append(el('b', '', lead), ' '); q.append(text); body.append(q); };
    if (words) say('gsaid', '', `“${words}”`); if (p) say('quiet', 'What the picture showed:', p[2]);
    if (g.answer) { const Q = /^\(([^)]+)\)\s*/.exec(g.answer); say('', `${Q ? Q[1] : 'He'} answered:`, Q ? g.answer.slice(Q[0].length) : g.answer); }
    if (g.reaction) say('quiet', 'He thought:', g.reaction); if (!g.seenAt) body.append(el('p', 'quiet', 'Not read yet.'));
  }
  r.append(top, body); return r;
}
export function renderGifts(view, L, el, want, go) {
  view.replaceChildren(); const all = giftList(L).filter((g) => want === 'all' || (want === 'thing') === (g.kind === 'thing')).sort((a, b) => b.at - a.at);
  if (!all.length) { view.append(el('p', 'quiet', want === 'thing' ? 'No objects have been left yet.' : 'Nothing has been left yet.')); return; }
  const days = new Map(); for (const g of all) { const k = dayOf(g.at); if (!days.has(k)) days.set(k, []); days.get(k).push(g); }
  for (const [day, gs] of days) { const box = el('div', 'entry'); box.append(el('h2', '', `${day}: ${countOf(gs)}`), ...gs.map((g) => row(L, el, g, go))); view.append(box); }
}
