// A home fills up. What stands in it that is made to keep things in or on (a rack, a box, a basket) takes one place and gives room for four, and a full home feels cramped.
// Nobody tells him that: he is told how many places are free and how it feels to live in there. What he does about it, if anything, is his own affair.
import * as life from '../../docs/life.js';
const H = 3600_000, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), lower = (s) => String(s || '').toLowerCase();
export const HOLDS = 4;
const KEEPS = /\b(baskets?|creel|box|crate|chest|rack|shelf|shelves|cupboard|tray|trough|bin|trunk|coffer)\b/i, NOT = /\b(music|broken|crushed|toy|tiny|picture|drawing|mushrooms?|fungus|fish|trap|sound|stock|for (?:a|the) rack)\b/i;
export const isStore = (o) => !!o && KEEPS.test(o.name || '') && !NOT.test(o.name) && !['plant', 'mound', 'cairn', 'lantern', 'chime', 'sign'].includes(o.kind) && !o.sea && !o.brew && !(o.holds && o.holds.length);
const inHome = (o) => Number.isFinite(o.x) && near(o, life.HOME) < life.HOME.r, stands = (o) => o && !o.gone && !o.dismantleAt && inHome(o) && !(o.kind === 'build' && !o.done);
const sameSpot = (a, b) => near(a, b) < 0.02;
export const storesIn = (out, creations) => [...(creations || []), ...(out || [])].filter((o) => stands(o) && isStore(o)).filter((o, i, l) => l.findIndex((q) => sameSpot(q, o)) === i);
export const inStore = (s, out) => (out || []).filter((o) => o !== s && o.id !== s.id && o.place === 'burrow' && !o.gone && Number.isFinite(o.x) && sameSpot(o, s));
export const storeOf = (o, out, creations) => storesIn(out, creations).find((s) => s.id !== o.id && sameSpot(s, o)) || null;
const bare = (n) => String(n || '').replace(/^(?:an?|the|my|some)\s+/i, ''), headOf = (s) => lower((KEEPS.exec(s.name) || [])[1]).replace(/s$/, '').replace(/^shelve$/, 'shelf');
// the one he names, if he names one that stands there. "The shelf" on its own is as likely the workshop's
export const namedStore = (where, out, creations) => { const t = lower(where); return storesIn(out, creations).find((s) => t.includes(lower(bare(s.name))) || (headOf(s) !== 'shelf' && new RegExp(`\\b${headOf(s)}\\b`).test(t))) || null; };
export const roomInStores = (out, creations, it = null) => storesIn(out, creations).reduce((n, s) => n + Math.max(0, HOLDS - inStore(s, out).filter((o) => !it || o.id !== it.id).length), 0);
// a place in one of them: the one he names, or the first with room. A store does not go into a store
export function storeSpot(it, out, creations, where = '') {
  if (isStore(it)) return null; const all = storesIn(out, creations).filter((s) => !it || s.id !== it.id), n = where && namedStore(where, out, creations), s = [...(n ? [n] : []), ...(n ? [] : all)].find((q) => inStore(q, out).filter((o) => !it || o.id !== it.id).length < HOLDS);
  return s ? { x: s.x, z: s.z, y: s.y || 0, inn: bare(s.name) } : null;
}
// and there is always room for the store itself: it goes where something lies on the floor, and what lay there goes in it
export function underThings(it, out, creations) {
  if (!isStore(it)) return null; const taken = [...(creations || []), ...(out || []).filter((o) => isStore(o))].filter(stands);
  return [9, 10, 7, 8, 11, 12].map(life.homeSpot).find((p) => { const l = (out || []).filter((o) => stands(o) && near(o, p) < 0.4); return l.length && l.length <= HOLDS && l.every((o) => sameSpot(o, p)) && !taken.some((c) => near(c, p) < 0.4); }) || null;
}
// ---- how it is to live in there ----
// What lies about on the floor and has not been used for days is in his way. What he has out to look at, what matters to him, what serves for something and what he
// works with are not, nor is what he lies on. A pile is one thing.
const DAYS = 2 * 24 * H, MANY = 4, STALE = 3, FOR = /\b(?:look(?:ing)? at|i like|pretty|nice|beautiful|colou?rs?|decorat\w*|matters?|remind\w*|to (?:sit|stand|step|lie|sleep|work|lean|eat) (?:on|at|against)|table|seat|door(?:way|stop)?|hearth|wall)\b/i;
export function lastTouched(o, m) {
  const id = o.id, n = lower(o.name); let at = Math.max(o.lastUsedAt || 0, o.at || 0, (o.src || {}).at || 0); if (!at) at = o.leftAt || 0;
  for (const t of m.tries || []) if ((t.ids || []).includes(id) || (t.names || []).some((x) => lower(x) === n)) at = Math.max(at, t.t || t.at || 0); return at;
}
export function underfoot(m, now, pileOf = new Map()) {
  const bed = life.homeSpot('bed'), S = storesIn(m.out, m.creations), on = (m.out || []).filter((o) => o.place === 'burrow' && !o.gone && inHome(o) && !((o.y || 0) > 0.3) && near(o, bed) >= 0.72 && !isStore(o) && !S.some((s) => sameSpot(s, o))), seen = new Set();
  const heaps = on.filter((o) => { const k = pileOf.get(o.id); if (!k) return true; if (seen.has(k)) return false; seen.add(k); return true; });
  return { all: heaps.length, stale: heaps.filter((o) => !o.dear && !o.art && !FOR.test(o.why || '') && now - lastTouched(o, m) >= DAYS) };
}
export const messy = (u) => u.all >= MANY && u.stale.length >= STALE;
// what lies in a store says so, for as long as it stands there; and he notices when it has become too much
export function storeStep(m, now, home, pileOf) {
  let o = m; const S = storesIn(m.out, m.creations), innOf = (i) => { const s = i.place === 'burrow' && S.find((q) => q.id !== i.id && sameSpot(q, i)); return s ? bare(s.name) : undefined; };
  if ((m.out || []).some((i) => i.inn !== innOf(i))) o = { ...o, out: m.out.map((i) => { const n = innOf(i); if (i.inn === n) return i; const { inn, at2, ...rest } = i; return n ? { ...i, inn: n, at2: `in the ${n} in the burrow` } : rest; }) };
  const is = messy(underfoot(o, now, pileOf)); if (is === !!o.cramped) return o;
  if (!is) { const { cramped, ...rest } = o; return rest; } if (!home) return o;
  return { ...o, cramped: now, ...(now - (o.crampedSaid || 0) > 12 * H ? { crampedSaid: now, events: [...(o.events || []), { t: now, kind: 'feeling', label: 'felt cramped at home', text: 'There was something underfoot whichever way he turned, and most of it he had not touched for days.' }].slice(-400) } : {}) };
}
export function crampedLines(sim, m, now, pileOf) {
  const p = life.pose(sim, now); if (!m.cramped || !life.inHome(p) || p.sleeping) return []; const l = underfoot(m, now, pileOf).stale.map((o) => o.name).slice(0, 6); if (!l.length) return [];
  return [`It is cramped in here, and it bothers you. Whichever way you turn there is something underfoot, and you cannot settle as you would like to. Some of it has lain about on the floor for days without your using it: ${l.join(', ')}.`];
}
