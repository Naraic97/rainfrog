// What he does with a pack full of things he is not using. What matters to him he takes home to the burrow, and materials and the rest go on a shelf in the workshop,
// so that there is room left when he sets out. Which things matter is for him to say (MATTERS TO ME), and he can say that he wants one with him wherever he goes.
import * as life from '../../docs/life.js';
import * as bedding from './bedding.js';
import * as weathering from './weathering.js';
import * as carry from './carry.js';
import * as shelf from './shelf.js';
import { fits, piledUp } from './piles.js';
import { roomOf } from './sewing.js';
import { isCarrier } from './basket.js';
import { openOnes } from './projects.js';
import { handle } from './hands.js';
const MIN = 60_000, H = 60 * MIN, W = life.PLACES.workshop;
export const ROOM = 4, EVERY = 2 * H, IDLE = 3 * H, STEP = 'putting things away in the workshop'; // ROOM: with less than this to spare he makes a trip of it
const lower = (s) => String(s || '').toLowerCase(), listed = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const NONE = /^\W*(?:none|no|nothing)\b/i;
// "p4 | burrow | why", "p4 | with me | why", or "p4 | no" for a thing that no longer matters
export const readDear = (section) => String(section || '').split('\n').filter((l) => l.trim() && !NONE.test(l)).slice(0, 8).flatMap((l) => {
  const [what, where, why] = l.split('|').map((x) => x.trim()), ids = [...new Set((lower(what).match(/\b[po]\d+\b/g) || []))], w = lower(where);
  if (!ids.length || (!w && !why)) return []; const off = /^(?:no\b|not\b|workshop|shelf)/.test(w), on = /\b(?:with me|on me|pack|carry)\b/.test(w);
  return ids.map((id) => ({ id, off, on, why: String(why || (off || on || /burrow|home/.test(w) ? '' : where) || '').replace(/^(?:a few words|why)$/i, '').slice(0, 160) }));
});
// what he says of a thing stays with it, wherever it is put. Whatever was in his pack while he thought has been weighed up once, said or not
export function feelFor(m, said) {
  const by = new Map((said || []).map((d) => [d.id, d])), put = (i) => { const d = by.get(i.id); if (!d) return i; const { dear, ...rest } = i; return d.off ? rest : { ...rest, dear: { why: d.why, ...(d.on ? { on: true } : {}) } }; };
  return { ...m, pack: (m.pack || []).map((i) => ({ ...put(i), weighed: true })), out: by.size ? (m.out || []).map((i) => (i.wild ? i : put(i))) : m.out, ...(by.size && m.workshop ? { workshop: { ...m.workshop, items: m.workshop.items.map(put) } } : {}) };
}
export const askDear = (m) => ((m.pack || []).length ? ['=== MATTERS TO ME ===  (optional: things in your pack that matter to you, whatever your reason. What matters to you goes home with you to the burrow. What you want to have on you wherever you go stays on you. When you are not using them, materials and everything else go on a shelf in the workshop, where you can always fetch them. One line for each)', 'p1 | burrow, with me, or no if it does not matter any more | why, in a few words'] : []);
const headOf = (n) => (lower(n).split(',')[0].replace(/^.*\b(?:pieces?|scraps?|lumps?|bits?|bundles?|heaps?|tufts?|flakes?|pads?|sheets?|loops?|few) of /, '').replace(/\b(?:of|with|in|on|from|tied|lashed|called)\b.*$/, '').match(/[a-z]+/g) || []).at(-1) || '';
// of what he is at over many days, what it needs now: what it is, what he lacks for it, and the last thing he did if that was a short while ago. Everything he ever tried for it is written down
// there as well, and once that counted he kept every cup, chip and peg of it on him for good
const nowIn = (p, now) => [p.name, p.next, ...(p.lacks || []).filter((l) => !l.got && !l.done).map((l) => l.text), ...(p.steps || []).slice(-1).filter((s) => now - s.at < IDLE).map((s) => s.did)].filter(Boolean).join(' ');
// what he has no use for in what he is doing now
// sorting: he has sat down at home to go through his pack, so what he put in it an hour ago is weighed up as well
export function idle(m, now, sorting = false) {
  const pack = m.pack || [], t = (m.thoughts || []).at(-1), said = lower([t && now - t.at < 2 * H ? t.text : '', ...openOnes(m).map((p) => nowIn(p, now))].join(' ')), busy = JSON.stringify([m.pendingTry || 0, m.tryNext || [], m.pendingDraw || 0, m.pendingMark || 0, m.hands || 0, m.moves || 0]);
  const wait = sorting ? 0.5 * H : pack.length >= roomOf(m) - 1 ? H : IDLE;
  return pack.filter((i) => { const h = headOf(i.name).replace(/s$/, ''); return i.weighed && !(i.dear && i.dear.on) && !i.sewn && !isCarrier(i) && !i.ember && !i.flame && now - Math.max(i.at || 0, i.tookAt || 0, i.lastUsedAt || 0) > wait && !busy.includes(`"${i.id}"`) && !(h.length > 2 && new RegExp(`\\b${h}s?\\b`).test(said)); });
}
const free = (sim, m) => !(sim.queue || []).length && !m.pendingTry && !(m.tryNext || []).length && !m.hands && !m.moves;
export function tidyStep(sim, m, now, spotFor) {
  if (!(m.pack || []).length || life.atSail(sim)) return m;
  const p = life.pose(sim, now); if (p.sleeping || p.mode === 'walk' || p.mode === 'nap' || life.ashore(p)) return m;
  const shed = life.inShed(p) || Math.hypot(p.x - W.x, p.z - W.z) < 1.5, home = !shed && life.inHome(p); let rest;
  if (shed) {
    const tidying = p.use === 'work' && sim.act?.intent?.doing === STEP;
    // Being close to a shelf is not permission to reorganise the pack
    // during another task or while a pending action needs those materials.
    if (!tidying && (!free(sim,m) || !['sit','idle','think','look'].includes(p.mode))) return m;
    rest = idle(m, now).filter((i) => !i.dear && !i.homeTool); if (!rest.length) return m;
    let w = m.workshop || shelf.emptyWorkshop(m.started || 0), pack = m.pack; const done = [];
    for (const i of rest) { if (!fits(w.items, shelf.MAX_SHELF, i)) continue; const { weighed, tookAt, ...it } = i; pack = pack.filter((x) => x !== i); w = { ...w, nextId: w.nextId + 1, items: [...w.items, { ...it, id: `o${w.nextId}`, from: 'pack', where: 'shelf', at: now, looked: 0, ignored: 0 }] }; done.push(`${i.name}${piledUp(w.items, w.items.at(-1).id) ? ' (with the others like it)' : ''}`); }
    if (!done.length) return m;
    return { sim: { ...sim, queue: (sim.queue || []).filter((q) => q.doing !== STEP) }, m: { ...m, pack, workshop: w, events: [...(m.events || []), { t: now, kind: 'make', label: `put ${listed(done)} away on the workshop shelf, to have room in my pack`, text: null }].slice(-400) } };
  }
  if (home && (p.stay === 'pack' || (free(sim,m) && ['sit','idle','think','look'].includes(p.mode))) && (rest = idle(m, now, p.stay === 'pack').filter((i) => i.dear || i.homeTool)).length) {
    let o = m, first = null; const done = [];
    for (const i of rest) {
      const s = spotFor(o.out, o.creations, false, i); if (!s) break; const { weighed, tookAt, homeTool, ...it } = i, at2 = bedding.atOf({ ...s, place: 'burrow' }), c = weathering.conditionOf(it), why = i.dear ? i.dear.why || 'It matters to him.' : 'He uses it here.';
      o = { ...o, pack: o.pack.filter((x) => x !== i), ...(it.was && !(it.done || []).length ? { creations: [...(o.creations || []), carry.setAgain(it, { x: s.x, z: s.z, y: s.y, near: 'the burrow' })] } : { out: [...(o.out || []), { ...it, x: s.x, z: s.z, y: s.y, place: 'burrow', at2, leftAt: now, why, seen: { key: c.key, text: c.text, at: now } }] }) };
      first = first || [i, s]; done.push(i.name);
    }
    if (!done.length) return m; const [i, s] = first, h = free(sim, m) ? handle('put', i, s, p, now, i.was ? i.was.id : i.id) : null;
    o = { ...o, ...(h ? { hands: h.hands } : {}), events: [...(m.events || []), { t: now, kind: 'make', label: `put ${listed(done)} away in the burrow, ${rest.every((i) => i.dear) ? `because ${done.length > 1 ? 'they matter' : 'it matters'} to me` : 'where I use it'}`, text: null }].slice(-400) };
    return { sim: h ? { ...sim, queue: [h.step] } : sim, m: o };
  }
  // with little room left, and nothing else to do, he takes what he has no use for over to the workshop
  if (roomOf(m) - m.pack.length >= ROOM || now - (m.tidyAt || 0) < EVERY || !free(sim, m) || !['sit', 'idle', 'think'].includes(p.mode) || (m.warm < 52) || Math.min(sim.needs.belly, sim.needs.rest) < 30) return m;
  if (!idle(m, now).some((i) => !i.dear && !i.homeTool && fits((m.workshop || {}).items, shelf.MAX_SHELF, i))) return m;
  return { sim: { ...sim, queue: [{ a: 'work', x: W.x, z: W.z, minutes: 2, doing: STEP }] }, m: { ...m, tidyAt: now } };
}
