// Everything he has or has made, where each is, and which of it a line of writing speaks of. The frog cannot change this file.
import * as life from './life.js?v=20261221zzzzzzzzzzzzt';
export const bare = (n) => String(n || '').toLowerCase().replace(/^(a|an|the|some)\s+/, '').replace(/\s+\((?:oak|ash|birch|beech|pine|hazel|willow|lime|yew|holly)\)$/,'').trim();
const at = (id) => { const p = life.PLACES[id]; return { x: p.x, z: p.z }; };
// everything there is, each with where it is in words and on the map
export function everything(L) {
  const sim = L.sim || {}, me = sim.needs ? life.pose(sim, Date.now()) : sim.pos || null, out = [];
  for (const o of L.pack || []) out.push({ o, who: `item:${o.id}`, set: 'pack', where: 'with him', p: me });
  for (const o of L.out || []) { const q = /^q\d+-/.test(o.id); out.push({ o, who: `item:${o.id}`, set: o.home && !q ? 'burrow' : q ? 'quill' : /bookcase/.test(o.place || '') ? 'nook' : 'out', where: o.home && !q ? 'in his burrow' : o.place || (q ? 'by Quill\'s nest' : 'out on the island'), p: { x: o.x, z: o.z } }); }
  for (const o of (L.workshop && L.workshop.items) || []) out.push({ o, who: `item:${o.id}`, set: o.where === 'offered' ? 'shrine' : o.where === 'carried' ? 'pocket' : 'shop', where: { bench: 'on his workbench', shelf: 'on a workshop shelf', offered: 'waiting at the shrine', carried: 'in his pocket' }[o.where] || 'in the workshop', p: o.where === 'carried' ? me : at(o.where === 'offered' ? 'shrine' : 'workshop') });
  for (const o of L.creations || []) out.push({ o, who: `thing:${o.id}`, set: life.inHome(o) ? 'burrow' : 'stands', where: life.inHome(o) ? 'in his burrow' : o.near ? `near ${o.near}` : 'out on the island', p: { x: o.x, z: o.z } });
  return out;
}
// names were once cut at forty letters, in the middle of a word: such a one ends at its last whole word
export const wholeName = (n) => (String(n || '').length === 40 ? String(n).replace(/\s+\S*$/, '').replace(/(?:[\s,]+(?:maybe|or|and|a|an|the|of|with|for|to|in|on))+$/i, '') : n);
// the things a line of the diary talks about, as they are now: the longest names first, no more than three. A name of one word counts only where he is handling things
export function mentions(L) {
  const E = new Map(); for (const t of everything(L)) { const n = bare(wholeName(t.o.name || '')); if (n.length > 3 && !E.has(n)) E.set(n, t); }
  const names = [...E.keys()].sort((a, b) => b.length - a.length).map((n) => [n, new RegExp(`(?<![\\w-])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`, 'gi')]);
  return (text, handling = false) => { let left = String(text || ''); const got = []; for (const [n, re] of names) { if (!handling && !/\s/.test(n)) continue; const at = left.search(re); if (at < 0) continue; got.push([at, E.get(n)]); left = left.replace(re, (x) => ' '.repeat(x.length)); } return got.sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[1]); };
}
