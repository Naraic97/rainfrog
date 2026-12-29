// Going back to a thing he has put up, and what he finds there. What it is good for is in docs/life.js (roleOf); this is what is really so of it when he has been:
// the gaps in a screen, what hangs on a rack, whether there is anything in the hearth. He is told that and no more.
import * as life from '../../docs/life.js';
import { alight } from './fire.js';
import { conditionOf } from './weathering.js';
import { wallish, tight } from './mud.js';
import { upSoFar } from './shelter.js';
const KEEP = 400, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), nameOf = (c) => String(c.name || 'the thing').replace(/^(?:the|a|an|my|his)\s+/i, ''), listed = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
function found(sim, m, c) {
  const role = life.roleOf(c), wind = Number((sim.weather || m.weather || {}).windKmh) || 0;
  if (c.kind === 'build' && upSoFar(c) < 1) return c.stage > 0 ? 'part of it is up, and the rest is not' : 'it is only marked out on the ground';
  if (role === 'lee' && wallish(c)) return c.daub && c.daub.cracked ? 'the mud on it has cracked, and there are thin gaps again' : tight(c) > 0.8 ? 'there are no gaps left in it that a finger would go into' : wind > 8 ? 'the wind comes through it in thin cold lines' : 'he can see light through the gaps in it';
  if (role === 'hearth') { const f = (m.fires || []).filter((x) => near(x, c) < 1.8).sort((a, b) => near(a, c) - near(b, c))[0]; return !f ? (c.oven ? null : 'there is no fire in it') : f.buried ? 'the heap over the fire is warm to the hand' : f.state === 'flames' ? 'there are flames in it, and it is hot to sit by' : alight(f) ? 'there is a red glow in it, with grey over it' : 'what is in it is grey and black, and cold'; }
  if (role === 'rack') { const l = (m.out || []).filter((i) => i && i.name && !i.gone && !i.wild && Number.isFinite(i.x) && near(i, c) < 1.2).slice(0, 3); return l.length ? listed(l.map((i) => `${i.name} is ${conditionOf(i).text}`)) : 'there is nothing on it'; }
  return null;
}
export function everydayStep(sim, m, now) {
  const seen = m.wentOver; if (!Number.isFinite(seen)) return { ...m, wentOver: now }; const T = sim.tended || {}, l = (m.creations || []).filter((c) => T[c.id] > seen && c.kind !== 'plant' && !c.dismantleAt); if (!l.length) return m;
  const says = l.map((c) => [c, found(sim, m, c)]).filter(([, t]) => t);
  return { ...m, wentOver: Math.max(...l.map((c) => T[c.id])), ...(says.length ? { events: [...(m.events || []), ...says.map(([c, t], i) => ({ t: now + i, kind: 'touch', label: `looked over the ${nameOf(c)}: ${t}`, text: null }))].slice(-KEEP) } : {}) };
}
