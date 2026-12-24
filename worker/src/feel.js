// Going to have a feel of something he is keeping: a pot left to dry, a hide, a bundle on the shelf. He goes to where it is, takes it in his hands, and finds out how it is now.
// He used to be told that there was no such thing to touch, because it was not one of those he had set up on the island.
import * as life from '../../docs/life.js';
import * as weathering from './weathering.js';
const bare = (n) => String(n || '').toLowerCase().replace(/^(?:the|a|an|my|some|his)\s+/, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
function where(m, q) { // the thing he means, and where it is: with him, in the workshop, or lying out
  const w = bare(q); if (w.length < 3) return null; const at = (l, k) => { const c = (l || []).filter((i) => i && i.name && !i.button), e = c.find((i) => bare(i.name) === w || i.id === q) || c.find((i) => bare(i.name).includes(w) || (w.includes(bare(i.name)) && bare(i.name).length > 3)); return e ? { i: e, k } : null; };
  return at(m.pack, 'pack') || at((m.workshop || {}).items, 'shed') || at((m.out || []).filter((i) => Number.isFinite(i.x)), 'out');
}
export function asFeel(sim, m, step) {
  if (step.a !== 'touch' || life.findThing({ ...sim, things: m.creations || [] }, step.thing)) return step; const f = where(m, step.thing); if (!f) return step;
  const p = life.pose(sim, sim.t || Date.now()), W = life.PLACES.workshop, at = f.k === 'shed' ? { x: W.x, z: W.z } : f.k === 'out' ? life.reachFor(f.i, p) : null, name = bare(f.i.name);
  return { a: 'work', ...(at || { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 }), ...(f.k === 'out' ? { face: { x: f.i.x, z: f.i.z } } : {}), minutes: 1.2, hold: `feel:${f.i.id}`, doing: `having a feel of the ${name}`.slice(0, 60) };
}
export function feelStep(sim, m, now) {
  const g = sim.act && (sim.act.segs || []).find((s) => s.use === 'work' && /^feel:/.test(s.hold || '') && now >= s.start + 15_000); if (!g || m.felt === `${g.hold}@${Math.round(g.start)}`) return m; const id = g.hold.slice(5), i = [...(m.pack || []), ...((m.workshop || {}).items || []), ...(m.out || [])].find((x) => x.id === id), key = `${g.hold}@${Math.round(g.start)}`; if (!i) return { ...m, felt: key };
  const c = weathering.conditionOf(i), name = bare(i.name); return { ...m, felt: key, ...(m.out ? { out: m.out.map((x) => (x.id === id ? { ...x, seen: { key: c.key, text: c.text, at: now } } : x)) } : {}), events: [...(m.events || []), { t: now, kind: 'touch', label: `had a feel of the ${name}: it is ${c.text}`, text: null }].slice(-400) };
}
