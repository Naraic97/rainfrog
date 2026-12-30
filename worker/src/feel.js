// Going to have a feel of something he is keeping: a pot left to dry, a hide, a bundle on the shelf. He goes to where it is, takes it in his hands, and finds out how it is now.
// He used to be told that there was no such thing to touch, because it was not one of those he had set up on the island.
import * as life from '../../docs/life.js';
import * as weathering from './weathering.js';
import { isSet, isTrap } from './fish.js';
import { layTried, whereIn } from './bedding.js';
const bare = (n) => String(n || '').toLowerCase().replace(/^(?:the|a|an|my|some|his)\s+/, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
function where(m, q, p = null) { // the thing he means, and where it is: with him, in the workshop, or lying out
  const w = bare(q); if (w.length < 3) return null; const at = (l, k) => { const c = (l || []).filter((i) => i && i.name && !i.button), e = c.find((i) => bare(i.name) === w || i.id === q) || c.find((i) => bare(i.name).includes(w) || (w.includes(bare(i.name)) && bare(i.name).length > 3)); return e ? { i: e, k } : null; };
  return at(m.pack, 'pack') || at((m.workshop || {}).items, 'shed') || at((m.out || []).filter((i) => Number.isFinite(i.x)).sort((a, b) => (a.wild ? 1 : 0) - (b.wild ? 1 : 0) || (p ? Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z) : 0)), 'out'); // what he put down himself comes before what only lies about, and then the nearest
}
export function asFeel(sim, m, step) {
  if (step.a !== 'touch' || life.findThing({ ...sim, things: m.creations || [] }, step.thing)) return step; const f = where(m, step.thing, life.pose(sim, sim.t || Date.now())); if (!f) return step;
  const p = life.pose(sim, sim.t || Date.now()), W = life.PLACES.workshop, at = f.k === 'shed' ? { x: W.x, z: W.z } : f.k === 'out' ? life.reachFor(f.i, p) : null, name = bare(f.i.name);
  return { a: 'work', ...(at || { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 }), ...(f.k === 'out' ? { face: { x: f.i.x, z: f.i.z } } : {}), minutes: 1.2, hold: `feel:${f.i.id}`, doing: `having a feel of the ${name}`.slice(0, 60) };
}
// and what is in it, when it is a thing that holds something
function inside(i) {
  if (i.sea) return i.sea.water > 0 ? `, and there is ${i.sea.water > 55 ? 'a good deal of' : 'some'} water in it` : '';
  if (isTrap(i) && isSet(i)) { const n = (i.caught || []).length; return n ? `, and there ${n > 1 ? 'are live things' : 'is something alive'} moving about in it` : ', and there is nothing in it but water'; }
  const l = (i.holds || []).filter((x) => !x.gone); return i.lid ? `, with the ${bare(i.lid.name)} over it` : l.length ? `, and in it there is ${l.map((x) => x.name).join(', ')}` : '';
}
export function feelStep(sim, m, now) {
  const g = sim.act && (sim.act.segs || []).find((s) => s.use === 'work' && /^feel:/.test(s.hold || '') && now >= s.start + 15_000); if (!g || m.felt === `${g.hold}@${Math.round(g.start)}`) return m; const id = g.hold.slice(5), i = [...(m.pack || []), ...((m.workshop || {}).items || []), ...(m.out || [])].find((x) => x.id === id), key = `${g.hold}@${Math.round(g.start)}`; if (!i) return { ...m, felt: key };
  const c = weathering.conditionOf(i), name = bare(i.name); return { ...m, felt: key, ...(m.out ? { out: m.out.map((x) => (x.id === id ? { ...x, seen: { key: c.key, text: c.text, at: now } } : x)) } : {}), events: [...(m.events || []), { t: now, kind: 'touch', label: `had a feel of the ${name}: it is ${c.text}${inside(i)}`, text: null }].slice(-400) };
}
// "Lying at the back with the brown fur under my belly": if it is there in the burrow, or with him, he pulls it under him as he lies down. He used to be told that he lay on it while it was still up on the ledge
const UNDER = /\bwith (?:the |my |that |a )?([a-z' -]{3,50}?) (?:laid |spread |tucked |pulled )?(?:under|underneath|beneath) (?:my |me\b|his |him\b)/i;
const LIES_ON = /\b(?:on|upon) (?:the |my )([a-z' -]{3,50}?)(?=[,.;]| at | in | by | with | and |$)/i;
export function pullUnder(sim, m, now) {
  const p = life.pose(sim, now); if (p.stay !== 'lie' || !life.inHome(p)) return m;
  const said = [sim.act && sim.act.intent, ...(sim.queue || [])].filter((q) => q && q.a === 'stay' && q.said).map((q) => UNDER.exec(q.said) || LIES_ON.exec(q.said)).find(Boolean); if (!said) return m;
  const f = where({ pack: m.pack, out: (m.out || []).filter((i) => i.place === 'burrow' && !i.gone) }, said[1], p); if (!f || (f.k === 'out' && whereIn(f.i) === 'bed')) return m;
  const o = layTried(m, { ids: [f.i.id], intent: `lay the ${bare(f.i.name)} under my belly where I sleep` }, p, now), it = (o.out || []).find((i) => i.id === f.i.id); if (!it || whereIn(it) !== 'bed') return m;
  return { ...o, events: [...(o.events || []), { t: now, kind: 'make', label: `pulled the ${bare(f.i.name)} under him where he lies`, text: null }].slice(-400) };
}
