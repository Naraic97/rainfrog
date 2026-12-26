// The night the sea drew back. The island was smaller once. The land that lies further out to the west, the north and the south came up when a great wind took the sea off it, and this is
// that wind: it comes once and never again. It is only weather that he hears from indoors. Nothing of his is moved or harmed by it, it takes nothing out of him, and nobody tells him
// what it has done. Afterwards the sea sounds further off, and the rest he finds with his own feet. An island that is new has always been as it is, and has no such night.
import * as life from '../../docs/life.js';
const MIN = 60_000;
export const LASTS = 45 * MIN;
export const blowing = (m, now) => !!(m.coast && m.coast.from && !m.coast.done && now < m.coast.until);
export function galeStep(sim, m, now, keep = 400) {
  if (!m.spaced || (m.coast && m.coast.done)) return { sim, m }; const p = life.pose(sim, now), home = life.inHome(p), say = (o, label, text) => ({ ...o, events: [...(o.events || []), { t: now, kind: 'feeling', label, text }].slice(-keep) });
  if (!m.coast) {
    if (life.ashore(p) || life.atSail(sim)) return { sim, m }; // he is over the water: it waits until he is home again
    m = say({ ...m, coast: { from: now, until: now + LASTS } }, 'heard a great wind get up over the sea', home ? 'It went over the top of the burrow like something very large going by, and none of it came in.' : 'He felt it in the ground before he heard it.');
  }
  if (now >= m.coast.until) return { sim, m: { ...say(m, 'the great wind had blown itself out', 'It was very quiet. The hush of the sea came from much further off than it did.'), coast: { ...m.coast, done: now }, nextThinkAt: now } };
  // it is no weather to be out in, and his feet know it. What he had in mind he goes on with afterwards
  const act = sim.act, going = act && (act.kind === 'sleep' || (act.intent && (act.intent.place === 'burrow' || act.intent.why === 'gale')));
  if (home || p.sleeping || p.hold || going || (sim.needs || {}).belly < 22 || life.ashore(p) || now - (m.coast.sent || 0) < 4 * MIN) return { sim, m };
  const queue = (sim.queue || [])[0]; if (queue && queue.place === 'burrow') return { sim, m };
  return { sim: { ...sim, act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim.yaw, queue: [{ a: 'use', place: 'burrow', why: 'gale' }, ...(sim.queue || [])].slice(0, 8) }, m: { ...m, coast: { ...m.coast, sent: now } } };
}
export function galeLines(sim, m, now) {
  if (blowing(m, now)) return [life.inHome(life.pose(sim, now)) ? 'A great wind is blowing outside, bigger than any you remember. In here it is only a noise. The earth round you does not move.' : 'A great wind is blowing, bigger than any you remember. Your burrow is out of it.'];
  const c = m.coast; return c && c.done > 1 && now - c.done < 24 * 60 * MIN && !(m.outer || []).length ? ['Since the great wind the sea sounds further off than it did, everywhere but in the east.'] : [];
}
