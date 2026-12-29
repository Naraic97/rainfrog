// Where one thing meets another. Each rule is small, names the two things that meet, and changes only what it must. A new part of the world gets its meetings here,
// so that it touches what is already on the island and is not just set down beside it. The numbers come from how such things really go. He is told none of it.
import * as life from '../../docs/life.js';
import { alight } from './fire.js';
import { wetOf, weather1 } from './weathering.js';
import { isRaw } from './claywear.js';

const H = 3600_000, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100, HEAT = { water: false, temp: 32, rh: 0.25, rain: 0, sun: 0, drying: 1.4, rest: 5 };
const say = (m, now, label, text = null, kind = 'found') => ({ ...m, events: [...m.events, { t: now, kind, label, text }].slice(-400) });
export const RULES = [
  { id: 'fire and wet things', at: (s, m) => (m.fires || []).some(alight), do: (s, m, now, dt) => { // what lies near a fire dries, and raw clay standing by it too
    const warm = (o) => m.fires.some((f) => alight(f) && !f.tree && near(f, o) < 2.2), out = (m.out || []).map((o) => (warm(o) && wetOf(o) > 6 ? { ...o, ...weather1(o, HEAT, dt), x: o.x, z: o.z } : o));
    return { ...m, out, creations: (m.creations || []).map((c) => (isRaw(c) && c.clay && c.clay.wet > 10 && warm(c) ? { ...c, clay: { ...c.clay, wet: r2(Math.max(10, c.clay.wet - dt * 16)) } } : c)) }; } },
  { id: 'fire and moths', at: (s, m, now) => life.daylight(now) < 0.45 && (m.brood || []).some((b) => b.stage === 'adult' && b.g.cold) && (m.fires || []).some((f) => f.state === 'flames'), do: (s, m, now, dt, rnd) => { // a night flier goes to the light
    const f = m.fires.find((x) => x.state === 'flames'); let n = m; if (!m.brood.some((b) => b.lit) && rnd() < dt * 3) { const b = m.brood.find((x) => x.stage === 'adult' && x.g.cold); n = { ...m, brood: m.brood.map((x) => (x === b ? { ...x, x: r2(f.x + 0.7), z: r2(f.z + 0.5), lit: now } : x)) }; const p = life.pose(s, now); if (!p.sleeping && near(p, f) < 6) n = say(n, now, 'saw a soft grey flying thing come out of the dark to the fire', 'It went round and round it, closer each time, and would not go away.'); } return n; } },
  { id: 'ash and plants', at: (s, m) => (m.fires || []).some((f) => f.state === 'out' && !f.fed), do: (s, m, now) => { // old ash is good to a plant that stands in it
    const ids = m.fires.filter((f) => f.state === 'out' && !f.fed && now - (f.outAt || now) > 12 * H); if (!ids.length) return m; return { ...m, fires: m.fires.map((f) => (ids.includes(f) ? { ...f, fed: true } : f)), creations: (m.creations || []).map((c) => (c.kind === 'plant' && ids.some((f) => near(f, c) < 1.6) ? { ...c, ash: now, grown: Number.isFinite(c.grown) ? r2(c.grown + 6) : c.grown } : c)) }; } },
  { id: 'fire and plants', at: (s, m) => (m.fires || []).some((f) => f.state === 'flames' && !f.tree) && (m.creations || []).some((c) => c.kind === 'plant'), do: (s, m, now, dt) => { // too close to the flames a plant dries out
    return { ...m, creations: m.creations.map((c) => (c.kind === 'plant' && Number.isFinite(c.watered) && m.fires.some((f) => f.state === 'flames' && !f.tree && near(f, c) < 1.2) ? { ...c, watered: c.watered - dt * 5 * H } : c)) }; } },
  { id: 'the hedgehog and caterpillars', at: (s, m, now) => !!(m.quill && m.quill.doing && m.quill.doing.kind === 'hunt') && (m.brood || []).some((b) => b.stage === 'cat'), do: (s, m, now, dt, rnd) => { // he eats what he meets, and the hairy ones not
    const q = m.quill.doing, b = m.brood.find((x) => x.stage === 'cat' && !x.g.wool && near(x, q) < 2.4); if (!b || rnd() > dt * 2.5) return m; return { ...m, brood: m.brood.filter((x) => x !== b), quill: { ...m.quill, fat: Math.min(100, (m.quill.fat ?? 45) + 3), ate: { at: now, what: 'a fat green sort of a thing off a leaf' } } }; } },
  { id: 'frost and mushrooms', at: (s, m) => Number((m.weather || {}).tempC) < -3 && (m.lying || []).some((l) => l.fungus), do: (s, m, now, dt, rnd) => { // hard frost ends most of them
    return { ...m, lying: m.lying.filter((l) => !l.fungus || ['velvet', 'hoof', 'shelf'].includes(l.fungus) || rnd() > dt / 5) }; } },
  { id: 'rain and coals', at: (s, m) => ['rain', 'storm'].includes((m.weather || {}).kind) && (m.pack || []).some((i) => i.ember), do: (s, m, now, dt, rnd) => { const p = life.pose(s, now); if (life.inHome(p) || life.inShed(p) || life.inCafe(p, 0)) return m; // a glowing thing carried through rain
    const hit = m.pack.filter((i) => i.ember > now && !(['fat', 'tar'].includes(i.flame) && (m.weather || {}).kind !== 'storm') && rnd() < dt * 2); return hit.length ? say({ ...m, pack: m.pack.map((i) => (hit.includes(i) ? { ...i, ember: 0, flame: undefined } : i)) }, now, `the rain got to the glowing end of ${hit[0].name}`, 'It hissed, and was only black.') : m; } },
  { id: 'coals and time', at: (s, m, now) => (m.pack || []).some((i) => i.ember && i.ember <= now), do: (s, m, now) => { // a stick that has burned down is a burnt stick
    return { ...m, pack: m.pack.map((i) => (i.ember && i.ember <= now ? { ...i, ember: undefined, flame: undefined, dressed: undefined, ...(i.flame ? { model: undefined, note: 'The end is black and burned down short.' } : {}), name: /charred|burnt/i.test(i.name) ? i.name : i.flame ? 'a charred stick' : `a charred ${i.name.replace(/^(a|an|some)\s+/i, '')}`, wet: 3 } : i)) }; } },
  { id: 'thunder and small things', at: (s, m, now) => !!(m.thunder && now - m.thunder.at < 90_000 && m.thunder.loud > 0.6 && m.quill && m.quill.doing && !['guest', 'call'].includes(m.quill.doing.kind)), do: (s, m) => ({ ...m, quill: { ...m.quill, doing: null } }) },
  { id: 'smoke and wings', at: (s, m) => (m.fires || []).some((f) => f.state === 'flames') && (m.brood || []).some((b) => b.stage === 'adult' && !b.g.cold), do: (s, m) => ({ ...m, brood: m.brood.map((b) => { const f = b.stage === 'adult' && !b.g.cold && m.fires.find((x) => x.state === 'flames' && near(x, b) < 3); if (!f) return b; const d = near(b, f) || 1; return { ...b, x: r2(b.x + ((b.x - f.x) / d) * 2), z: r2(b.z + ((b.z - f.z) / d) * 2) }; }) }) },
];
export function react(sim, m, now, rnd = Math.random, onFault = null) {
  const dt = Math.min(1, (now - (m.reactAt || now)) / H); let o = m;
  for (const r of RULES) { try { if (r.at(sim, o, now)) { const n = r.do(sim, o, now, dt, rnd); if (n && Array.isArray(n.events)) o = n; } } catch (e) { if (onFault) onFault(r.id, e); else throw e; } }
  return { ...o, reactAt: now };
}
