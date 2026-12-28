// Keeping the island standing. Every system runs in its own slot: if one breaks, only that one is skipped, what went wrong is written down, and life goes on.
// After each round the state is looked over and anything impossible is put right, so one bad number cannot spread into everything that reads it.
import * as life from '../../docs/life.js';
import { roomOf } from './sewing.js';
import { isCarrier } from './basket.js';
import { spotIn, atOf } from './bedding.js';
export const KEEP_EVENTS = 400;
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), REST = 10 * 60_000, STRIKES = 4;
const wrote = (m, name, now, e) => { const f = (m.faults || {})[name] || { n: 0, run: 0 }; return { ...m, faults: { ...(m.faults || {}), [name]: { n: f.n + 1, run: f.run + 1, at: now, msg: String((e && e.message) || e).slice(0, 160) } } }; };
const resting = (m, name, now) => { const f = (m.faults || {})[name]; return !!f && f.run >= STRIKES && now - f.at < REST; };
const fine = (m, name) => { const f = (m.faults || {})[name]; return f && f.run ? { ...m, faults: { ...m.faults, [name]: { ...f, run: 0 } } } : m; };
// fn gets (sim, m) and gives back a new mind, or { sim, m }, or nothing for no change
const take = (s, r) => { if (r === undefined || r === null) return s; const n = 'm' in r && 'sim' in r ? { sim: r.sim, m: r.m } : { sim: s.sim, m: r }; if (!isObj(n.sim) || !isObj(n.m) || !isObj(n.sim.needs) || !Array.isArray(n.m.events)) throw new Error('gave back something that is not a state'); return n; };
export function run(s, name, now, fn) { if (resting(s.m, name, now)) return s; try { const n = take(s, fn(s.sim, s.m)); return { sim: n.sim, m: fine(n.m, name) }; } catch (e) { return { sim: s.sim, m: wrote(s.m, name, now, e) }; } }
export async function runAsync(s, name, now, fn) { if (resting(s.m, name, now)) return s; try { const n = take(s, await fn(s.sim, s.m)); return { sim: n.sim, m: fine(n.m, name) }; } catch (e) { return { sim: s.sim, m: wrote(s.m, name, now, e) }; } }

const num = (v, d) => (Number.isFinite(v) ? v : d), LISTS = ['pack', 'out', 'lying', 'creations', 'fires', 'brood', 'baking'], CAPS = { events: KEEP_EVENTS, thoughts: 150, lessons: 200, read: 160, talks: 60, lying: 40, fires: 4, brood: 14, baking: 6, beds: 40 };
// numbers that are not numbers are taken out wherever they are
function scrub(x, path, hits, depth = 0) {
  if (typeof x === 'number') { if (Number.isFinite(x)) return x; hits.push(path); return undefined; }
  if (!x || typeof x !== 'object' || depth > 9) return x;
  if (Array.isArray(x)) { let c = null; for (let i = 0; i < x.length; i++) { const v = scrub(x[i], `${path}[]`, hits, depth + 1); if (v !== x[i]) { c = c || [...x]; c[i] = v; } } return c ? c.filter((v) => v !== undefined) : x; }
  let c = null; for (const k of Object.keys(x)) { const v = scrub(x[k], `${path}.${k}`, hits, depth + 1); if (v !== x[k]) { c = c || { ...x }; if (v === undefined) delete c[k]; else c[k] = v; } } return c || x;
}
export function mend(sim0, m0, now) {
  const fixed = []; let sim = scrub(sim0, 'sim', fixed), m = scrub(m0, 'mind', fixed); const say = (t) => fixed.push(t);
  const needs = {}; let off = false; for (const k of ['belly', 'rest', 'social', 'curiosity', 'comfort']) { const v = num(sim.needs && sim.needs[k], 60), c = Math.max(0, Math.min(100, v)); needs[k] = c; if (!sim.needs || sim.needs[k] !== c) off = true; } if (off) { sim = { ...sim, needs: { ...sim.needs, ...needs } }; say('needs'); }
  if (!sim.pos || !Number.isFinite(sim.pos.x) || !Number.isFinite(sim.pos.z) || Math.hypot(sim.pos.x - life.midOf(sim.pos).x, sim.pos.z - life.midOf(sim.pos).z) > life.midOf(sim.pos).r + 2) { sim = { ...sim, pos: { x: 1, z: 2 }, act: null, queue: [] }; say('where he is'); }
  if (sim.act && !(Array.isArray(sim.act.segs) && sim.act.segs.length && Number.isFinite(sim.act.end))) { sim = { ...sim, act: null }; say('what he is doing'); }
  if (!Array.isArray(sim.queue) || sim.queue.length > 8 || sim.queue.some((q) => !q || typeof q.a !== 'string')) { sim = { ...sim, queue: (Array.isArray(sim.queue) ? sim.queue : []).filter((q) => q && typeof q.a === 'string').slice(0, 8) }; say('his plans'); }
  // waits that are over are let go of, or they pile up for ever
  if (sim.cooldowns && Object.keys(sim.cooldowns).length > 60) sim = { ...sim, cooldowns: Object.fromEntries(Object.entries(sim.cooldowns).filter(([, t]) => Number(t) > now)) };
  // the lists of things: every entry a thing, with an id of its own, somewhere on the island
  for (const k of LISTS) {
    if (m[k] === undefined) continue; if (!Array.isArray(m[k])) { m = { ...m, [k]: [] }; say(k); continue; }
    const seen = new Set(); let bad = false; const l = m[k].filter((i) => { if (!isObj(i)) { bad = true; return false; } if (i.id !== undefined && i.id !== null) { if (seen.has(i.id)) { bad = true; return false; } seen.add(i.id); } return true; }).map((i) => { if (['out', 'lying', 'creations', 'fires'].includes(k) && !(Number.isFinite(i.x) && Number.isFinite(i.z))) { bad = true; return { ...i, x: 2, z: 2.5 }; } return i; });
    if (bad) { m = { ...m, [k]: l }; say(k); }
  }
  // one thing is in one place: what is in his pack is not also lying about
  { const mine = new Set((m.pack || []).map((i) => i.id)); if ((m.out || []).some((i) => mine.has(i.id))) { m = { ...m, out: m.out.filter((i) => !mine.has(i.id)) }; say('a thing in two places'); } }
  // what he is in the middle of using stays with him; what goes down in his home is in his home, and not out in the rain
  if ((m.pack || []).length > roomOf(m)) { const use = (m.pendingTry && m.pendingTry.req && m.pendingTry.req.ids) || [], first = (i) => use.includes(i.id) || isCarrier(i) || !!(i.sewn && i.sewn.as === 'pouch'), order = [...m.pack.filter(first), ...m.pack.filter((i) => !first(i))], spill = order.slice(roomOf(m)), at = (() => { try { return life.pose(sim, now); } catch { return sim.pos; } })(), home = life.inHome(at); let out = m.out || [];
    for (const [n, i] of spill.entries()) { const p = home ? spotIn('ledge', i, out, m.creations) || spotIn('floor', i, out, m.creations) : null, it = { ...i, ...(p || { x: Math.round((at.x + 0.5 + n * 0.3) * 100) / 100, z: at.z, y: 0 }), ...(p ? { place: 'burrow' } : {}), leftAt: now, at2: 'where you put it down when your pack was too full' }; out = [...out, { ...it, at2: atOf(it) }]; }
    m = { ...m, pack: m.pack.filter((i) => !spill.includes(i)), out }; say('a pack too full'); }
  const top = (l) => Math.max(0, ...(l || []).map((i) => Number((/^p(\d+)$/.exec(i.id) || [])[1]) || 0)), hi = Math.max(top(m.pack), top(m.out)); if ((m.packNext || 1) <= hi) { m = { ...m, packNext: hi + 1 }; say('numbering'); }
  for (const [k, n] of Object.entries(CAPS)) if (Array.isArray(m[k]) && m[k].length > n) { m = { ...m, [k]: m[k].slice(-n) }; if (k !== 'events') say(`${k} too long`); }
  if (!Array.isArray(m.events)) { m = { ...m, events: [] }; say('events'); }
  // fires need a place in time as well: one with no last look at it would burn for ever or not at all
  if ((m.baking || []).some((b) => !b.item)) { m = { ...m, baking: m.baking.filter((b) => b.item) }; say('baking'); }
  if (fixed.length) m = { ...m, mended: [...(m.mended || []), { at: now, what: [...new Set(fixed)].slice(0, 6) }].slice(-12) };
  return { sim, m, fixed };
}
// how much there is to remember. The store holds two million letters in one go: well before that, the oldest talk and history goes
export const ROOM = 1_300_000;
// of his pictures, those that are gone from the island go first, and one that is still there is let go of last of all
export function fit(m, room = ROOM) {
  let size = JSON.stringify(m).length, cut = 0; const LONG = ['events', 'thoughts', 'talks', 'lessons', 'diary', 'browse', 'reads', 'heard'];
  while (size > room && cut < 6) { cut += 1; const o = { ...m }; if (Array.isArray(o.art)) o.art = cut < 5 ? o.art.filter((a) => !a.gone) : o.art.length > 20 ? o.art.slice(-Math.ceil(o.art.length * 0.65)) : o.art; for (const k of LONG) if (Array.isArray(o[k]) && o[k].length > 20) o[k] = o[k].slice(-Math.ceil(o[k].length * 0.65)); if (o.quill) { o.quill = { ...o.quill }; for (const k of ['talks', 'thoughts', 'journal', 'finds']) if (Array.isArray(o.quill[k]) && o.quill[k].length > 10) o.quill[k] = o.quill[k].slice(-Math.ceil(o.quill[k].length * 0.65)); } m = o; size = JSON.stringify(m).length; }
  return { m, size };
}
