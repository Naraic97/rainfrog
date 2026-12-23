// How warm he is. A rain frog likes cool and damp, but frost, wind and wet skin in the dark get into him. It wears him down a little, never past what a rest will mend,
// and never on top of another trouble. What helps is real: walls, dry soft things to lie in, something across the door, dry skin, fire.
import * as life from '../../docs/life.js';
import { alight } from './fire.js';
import { wetOf } from './weathering.js';
import { isSick } from './fungi.js';
const H = 3600_000, clamp = (v) => Math.max(0, Math.min(100, v)), near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const SOFT = /\b(leaf|leaves|moss|grass|hay|straw|fluff|down|feathers?|fur|wool|nest|bracken|ferns?|bed|bedding|blanket|mat|hide|pelt|heather)\b/i, DOOR = /\b(door|screen|flap|curtain|hurdle|shutter|(?:woven|wattle) panel)\b/i, WRAP = /\b(cloak|cape|blanket|wrap|coat|shawl)\b/i;
export function feel(sim, m, now) {
  const p = life.pose(sim, now), w = sim.weather || {}, t = Number.isFinite(w.tempC) ? w.tempC : 10, home = life.inHome(p) || p.sleeping, shed = life.inShed(p) || life.inCafe(p, 0), at = home ? life.HOME : p, why = {};
  let f = home ? 7 + (t - 7) * 0.45 : t - (life.daylight(now) < 0.3 ? 1.5 : 0) - (shed ? 0 : (Number(w.windKmh) || 0) / 13);
  if (home) { const in_ = [...(m.out || []), ...(m.creations || [])].filter((o) => near(o, life.HOME) < life.HOME.r), soft = in_.filter((o) => SOFT.test(o.name || '') && wetOf(o) < 45).length; why.bed = Math.min(4.5, soft * 1.7);
    why.door = [...(m.creations || []), ...(m.out || [])].some((o) => DOOR.test(o.name || '') && near(o, life.HOME) < life.HOME.r + 1.6) ? 2.5 : 0; f += why.bed + why.door; }
  else if (!shed && ['rain', 'storm', 'snow'].includes(w.kind)) f -= w.kind === 'storm' ? 3.5 : 2;
  if (now - (m.dipAt || 0) < 25 * 60_000) f -= 3; if ((m.pack || []).some((i) => WRAP.test(i.name || '') && wetOf(i) < 45)) f += 3;
  for (const x of m.fires || []) if (alight(x)) { const d = near(x, at); if (d < (home ? 5 : 4)) { const g = (x.state === 'flames' ? 13 : 7) * (home ? 0.3 : 1 - Math.max(0, d - 1.4) / 3.4); why.fire = Math.max(why.fire || 0, g); } }
  return { f: f + (why.fire || 0), home, sleeping: !!p.sleeping, why, t };
}
export function warmthStep(sim, m, now, keep = 400) {
  const p = life.pose(sim, now); if (['soak', 'swim'].includes(p.mode)) m = { ...m, dipAt: now };
  const x = feel(sim, m, now), aim = clamp((x.f + 4) * 6.25), was = Number.isFinite(m.warm) ? m.warm : 70, dt = Math.min(1, (now - (m.warmAt || now)) / H), v = was + (aim - was) * (1 - Math.exp(-dt * (aim > was ? 3.2 : 1.5)));
  let events = m.events || [], needs = sim.needs, sim2 = sim, cold = m.coldNow || null; const say = (label, text = null) => { events = [...events, { t: now, kind: 'feeling', label, text }].slice(-keep); };
  const gentle = isSick(m, now) || (m.trip && !m.trip.over) ? 0.4 : 1, bite = Math.max(0, 38 - v) / 38 * gentle;
  if (bite > 0) { const low = 24, d = (n, r) => (n > low ? Math.max(low, n - r * dt * bite) : n); needs = { ...needs, comfort: d(needs.comfort, 60), rest: d(needs.rest, 16), belly: d(needs.belly, 9) }; }
  if (x.sleeping && x.f < 4.6) needs = { ...needs, comfort: Math.max(24, needs.comfort - 60 * dt), rest: Math.max(24, needs.rest - 90 * dt) }; // a cold bed gives less rest
  if (x.why.fire > 5 && !x.sleeping) needs = { ...needs, comfort: Math.min(100, needs.comfort + 14 * dt) };
  if (!cold && v < 32) { cold = { at: now }; if (!x.sleeping) say('began to shiver', x.home ? 'Even in here. It comes in at the door and up out of the floor.' : 'It is in his feet and working upward.'); }
  else if (cold && v > 48) { say('stopped shivering', x.why.fire ? 'He sat as near to the fire as he dared, and it went all the way in.' : null); cold = null; }
  // nobody sits on in cold water once he shivers: he gets out of it
  if (v < 32 && ['soak', 'swim'].includes(p.mode) && !x.sleeping && !p.hold) { sim2 = { ...sim2, act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim.yaw }; say('got out of the water', 'It had gone from cool to cold, and his skin was tight with it.'); }
  // colder than that, his body does what it can by itself: in out of it, or to the fire
  if (v < 20 && !x.home && !x.sleeping && now - (m.fledAt || 0) > 3 * H && !(sim.queue || []).some((q) => q.hold)) { const f = (m.fires || []).filter(alight).sort((a, b) => near(a, p) - near(b, p))[0], step = f && near(f, p) < near(life.HOME, p) ? { a: 'work', x: f.x + (p.x - f.x) / (near(f, p) || 1) * 1.5, z: f.z + (p.z - f.z) / (near(f, p) || 1) * 1.5, minutes: 9, doing: 'sitting close to the fire' } : { a: 'go', place: 'burrow' }; sim2 = { ...sim2, queue: [step, { a: 'wait', minutes: 6 }, ...(sim.queue || [])].slice(0, 8) }; m = { ...m, fledAt: now }; }
  // how a night was, on waking
  // his sleeps are short and there are several in a day, so it is the bed that counts: how cold it is where he lies
  let night = m.night || null; if (x.sleeping) night = { at: now, f: Math.min(night && now - night.at < 20 * 60_000 && !night.told ? night.f : 99, x.f), said: night && night.said }; else if (night && !night.told && now - night.at < 20 * 60_000) { const bad = night.f < 4.6; if (bad && now - (night.said || 0) > 10 * H) { say('slept badly for the cold', 'He kept waking and turning round, and there was no warm side.'); night = { ...night, said: now }; } night = { ...night, told: true, bad }; }
  return { sim: { ...sim2, needs, chill: Math.round(v) }, m: { ...m, warm: Math.round(v * 100) / 100, warmAt: now, coldNow: cold, events, night } };
}
export function warmthLines(sim, m, now) {
  const v = m.warm, x = feel(sim, m, now), out = []; if (!Number.isFinite(v) || x.sleeping) return out;
  if (v < 22) out.push('You are very cold. You cannot stop shaking, your hands are slow, and it is hard to think of anything else.'); else if (v < 38) out.push('You are cold, and shivering.'); else if (v < 48) out.push('There is a chill on you.'); else if (x.why.fire > 5) out.push('You are warm all through, more on the side toward the fire.');
  if (x.home && x.f < 5.5) out.push(`It is cold in your home.${x.why.door ? '' : ' You can feel the air moving in at the open door.'}${x.why.bed ? '' : ' The floor is bare earth and draws the heat out of you.'}`);
  if (m.night && m.night.bad && now - m.night.at < 3 * H) out.push('You slept badly last night because of the cold.');
  return out;
}
