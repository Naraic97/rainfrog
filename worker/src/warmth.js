// How warm he is. A rain frog likes cool and damp, but frost, wind and wet skin in the dark get into him. It wears him down a little, never past what a rest will mend,
// and never on top of another trouble. What helps is real: walls, dry soft things to lie in, something across the door, dry skin, fire.
import * as life from '../../docs/life.js';
import { alight } from './fire.js';
import { wetOf } from './weathering.js';
import { isSick } from './fungi.js';
import { forHome, upSoFar } from './shelter.js';
import { leeOf, tight, ovenWarm } from './mud.js';
import { keptOff } from './thatch.js';
import { bedWarmth, wetUnder } from './bedding.js';
import * as quiet from './quiet.js';
import { keepsOff, isHat, isWorn } from './hat.js';
const H = 3600_000, clamp = (v) => Math.max(0, Math.min(100, v)), near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), hot = (p) => life.ashore(p) && near(p, life.PLACES.springs) < 3;
const DOOR = /\b(door|screen|flap|curtain|hurdle|shutter|(?:woven|wattle) panel)\b/i, WRAP = /\b(cloak|cape|blanket|wrap|coat|shawl|jacket|jerkin|tunic|vest|poncho|robe)\b/i, BITS = /\b(hat|hood|cap to wear|scarf|mittens?|gloves?|boots?|shoes?|socks?|leggings)\b/i;
export function feel(sim, m, now) {
  const p = life.pose(sim, now), w = sim.weather || {}, t = Number.isFinite(w.tempC) ? w.tempC : 10, away = life.ashore(p), roof = away ? null : life.underRoof(p), cave = away ? near(p, life.PLACES.hollow) < 2.4 : !!roof, home = life.inHome(p) || (p.sleeping && !p.away), shed = life.inShed(p) || life.inCafe(p, 0) || cave, at = home ? life.HOME : p, why = {};
  let f = home ? 7 + (t - 7) * 0.45 : t - (life.daylight(now) < 0.3 ? 1.5 : 0) - (shed ? 0 : (Number(w.windKmh) || 0) / 13);
  if (home) { why.bed = bedWarmth(m); // only what is under him, and as much as there is of it
    why.door = 2.5 * Math.max(0, ...[...(m.creations || []), ...(m.out || [])].filter((o) => (DOOR.test(o.name || '') || forHome(o)) && near(o, life.HOME) < life.HOME.r + 2.7).map((o) => upSoFar(o) * (1 + 0.7 * tight(o)))); f += why.bed + why.door; }
  else if (hot(p)) { f += 12; why.hot = 1; }
  else if (!shed) { const l = leeOf(m, p); if (l) { why.lee = l.k; f += ((Number(w.windKmh) || 0) / 13) * l.k; } if (['rain', 'storm', 'snow'].includes(w.kind)) f -= (w.kind === 'storm' ? 3.5 : 2) * (1 - Math.max(keptOff(m, p), 0.7 * keepsOff(m))); } // a hat keeps the wet off his head and back, and not off his feet
  if (roof) { f += 1; why.roof = roof.under; } // dry earth, and no wind
  if (now - (m.dipAt || 0) < 25 * 60_000) f -= 3; if ((m.pack || []).some((i) => WRAP.test(i.name || '') && wetOf(i) < 45)) { f += 3; why.wrap = 3; }
  { const n = Math.min(3, (m.pack || []).filter((i) => BITS.test(i.name || '') && (!isHat(i) || isWorn(i)) && wetOf(i) < 45).length); if (n) { f += n * 0.8; why.bits = n; } }
  for (const x of m.fires || []) if (alight(x)) { const d = near(x, at); if (d < (home ? 5 : 4)) { const g = (x.state === 'flames' ? 13 : x.banked ? 3 : 7) * (home ? 0.3 : 1 - Math.max(0, d - 1.4) / 3.4); why.fire = Math.max(why.fire || 0, g); } }
  { const g = ovenWarm(m, at) * (home ? 0.3 : 1); if (g > (why.fire || 0)) { why.oven = g; why.fire = g; } }
  return { f: f + (why.fire || 0), home, sleeping: !!p.sleeping, why, t };
}
export const WARMED = 52;
// a new plan does not send him out again while he is still getting warm: it waits until he is (warmthStep lets go of it)
export const stayWarm = (sim, steps, max = 8) => { const held = (sim.queue || []).filter((q) => q.warmup); return held.length ? [...held, ...steps].slice(0, max + held.length) : steps; };
// he is small, and near freezing it goes out of him quicker: up to twice as fast. In milder weather nothing changes
const bitter = (aim) => 1 + Math.max(0, Math.min(1, (life.SHIVERS - aim) / 16));
export function warmthStep(sim, m, now, keep = 400) {
  const p = life.pose(sim, now), wading = (['soak', 'swim'].includes(p.mode) && !hot(p)) || Math.hypot(p.x - life.PLACES.puddle.x, p.z - life.PLACES.puddle.z) < 1.5; if (wading) m = { ...m, dipAt: now }; // sitting quietly in the puddle is still sitting in the puddle
  const x = feel(sim, m, now), aim = clamp((x.f + 4) * 6.25), was = Number.isFinite(m.warm) ? m.warm : 70, dt = Math.min(1, (now - (m.warmAt || now)) / H), v = was + (aim - was) * (1 - Math.exp(-dt * (aim > was ? 3.2 : 1.5 * bitter(aim))));
  let events = m.events || [], needs = sim.needs, sim2 = sim, cold = m.coldNow || null; const say = (label, text = null) => { events = [...events, { t: now, kind: 'feeling', label, text }].slice(-keep); };
  const gentle = isSick(m, now) || (m.trip && !m.trip.over) ? 0.4 : 1, bite = Math.max(0, 38 - v) / 38 * gentle;
  if (bite > 0) { const low = 24, d = (n, r) => (n > low ? Math.max(low, n - r * dt * bite) : n); needs = { ...needs, comfort: d(needs.comfort, 60), rest: d(needs.rest, 16), belly: d(needs.belly, 9) }; }
  if (x.sleeping && x.f < 4.6) needs = { ...needs, comfort: Math.max(24, needs.comfort - 60 * dt), rest: Math.max(24, needs.rest - 90 * dt) }; // a cold bed gives less rest
  if (x.why.fire > 5 && !x.sleeping) needs = { ...needs, comfort: Math.min(100, needs.comfort + 14 * dt) };
  if (!cold && v < life.SHIVERS) { cold = { at: now }; if (!x.sleeping) say('began to shiver', x.home ? 'Even in here. It comes in at the door and up out of the floor.' : 'It is in his feet and working upward.'); }
  else if (cold && v > 48) { say('stopped shivering', x.why.fire ? `He sat as near to the ${x.why.oven ? 'oven' : 'fire'} as he dared, and it went all the way in.` : null); cold = null; }
  // nobody sits on in cold water once he shivers: he gets out of it
  if (v < life.SHIVERS && wading && p.mode !== 'walk' && !x.sleeping && !p.hold && !life.atSail(sim)) { const P = life.PLACES.puddle, d = Math.hypot(p.x - P.x, p.z - P.z), out = d < 2 ? { x: P.x + (d > 0.2 ? (p.x - P.x) / d : -0.7) * 2.7, z: P.z + (d > 0.2 ? (p.z - P.z) / d : -0.7) * 2.7 } : null, next = (sim2.queue || [])[0];
    sim2 = { ...sim2, act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim.yaw, ...(out && !(next && next.a === 'go') ? { queue: [{ a: 'work', ...out, minutes: 1, doing: 'shaking the water off' }, ...(sim2.queue || [])].slice(0, 8) } : {}) }; say('got out of the water', 'It had gone from cool to cold, and his skin was tight with it.'); }
  // nothing he is only passing the time with keeps him out in it once he shivers: not a book, not turning stones over, not a walk that leads somewhere else. Work in his hands he finishes, and starving he goes on looking for food
  const act = sim.act, upNow = act && !['work', 'greet', 'sail'].includes(act.kind) && !(act.intent && act.intent.place === 'burrow') && !p.hold && !x.sleeping && !life.atSail(sim) && (sim.needs || {}).belly >= 22 ? { act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim.yaw } : {};
  // colder than that, his body does what it can by itself: in out of it, or to the fire
  // a long way out he feels it sooner, and turns round while it is still easy
  const soon = life.farOut(p) && aim < v && !p.hold ? life.SHIVERS + 8 : life.SHIVERS;
  if (v < soon && !x.home && !x.sleeping && !life.atSail(sim) && !(x.why.fire > 5) && !hot(p) && now - (m.fledAt || 0) > (v < 22 ? 0.4 : 1) * H && (sim.queue || []).slice(0, 2).every((q) => q.place !== 'burrow') && !(sim.queue || []).some((q) => q.hold)) { const f = (m.fires || []).filter(alight).sort((a, b) => near(a, p) - near(b, p))[0], step = f && near(f, p) < near(life.HOME, p) ? { a: 'work', x: f.x + (p.x - f.x) / (near(f, p) || 1) * 1.5, z: f.z + (p.z - f.z) / (near(f, p) || 1) * 1.5, minutes: 9, doing: 'sitting close to the fire', why: 'cold' } : { a: 'go', place: !life.ashore(p) ? 'burrow' : ['springs', 'hollow', 'blackshore'].find((id) => life.knows(sim, id)) || 'blackshore', why: 'cold' }; sim2 = { ...sim2, queue: [step, ...(step.place === 'burrow' ? [1, 2, 3].map(() => ({ a: 'stay', what: 'lie', minutes: 8, warmup: true })) : [{ a: 'wait', minutes: 6 }]), ...(sim.queue || [])].slice(0, 8), ...upNow }; m = { ...m, fledAt: now }; }
  // and if home is already the next thing he means to do, he goes now
  else if (v < life.SHIVERS && !x.home && !(x.why.fire > 5) && !hot(p) && (sim.queue || [])[0]?.place === 'burrow') sim2 = { ...sim2, ...upNow };
  // warm through, he has no more to stay in for, and gets on with what he meant to do. Nor does he lie there and starve
  if ((v >= WARMED || (needs.belly < 22 && v >= life.SHIVERS)) && (sim2.queue || []).some((q) => q.warmup)) sim2 = { ...sim2, queue: sim2.queue.filter((q) => !q.warmup) };
  // how a night was, on waking
  // his sleeps are short and there are several in a day, so it is the bed that counts: how cold it is where he lies
  let night = m.night || null; if (x.sleeping) night = { at: now, f: Math.min(night && now - night.at < 20 * 60_000 && !night.told ? night.f : 99, x.f), said: night && night.said }; else if (night && !night.told && now - night.at < 20 * 60_000) { const bad = night.f < 4.6; if (bad && now - (night.said || 0) > 10 * H) { say('slept badly for the cold', 'He kept waking and turning round, and there was no warm side.'); night = { ...night, said: now }; } night = { ...night, told: true, bad }; }
  return { sim: { ...sim2, needs, chill: Math.round(v) }, m: { ...(x.sleeping ? m : quiet.feltPlace(m, p, x, now)), warm: Math.round(v * 100) / 100, warmAt: now, coldNow: cold, events, night } };
}
export function warmthLines(sim, m, now) {
  const v = m.warm, x = feel(sim, m, now), out = []; if (!Number.isFinite(v) || x.sleeping) return out;
  if (v < 22) out.push('You are very cold. You cannot stop shaking, your hands are slow, and it is hard to think of anything else.'); else if (v < life.SHIVERS) out.push('You are cold, and shivering.'); else if (v < 46) out.push('There is a chill on you.');
  if (v >= 46 && v < 58 && !x.home && !(x.why.fire > 5) && life.daylight(now) < 0.3) out.push('It is dark, and the warmth is going out of you a little at a time. ' + (life.ashore(life.pose(sim, now)) ? 'The black rock still gives a little back.' : life.windWord(sim.weather) ? 'Your burrow is out of the wind.' : 'Your burrow holds a little warmth.'));
  if (v < 46 && !x.home && !(x.why.fire > 5)) out.push(`It is not going off by itself, ${life.inCafe(life.pose(sim, now), 0) ? 'in the cafe. The roof keeps the wet off you, and it is no warmer under it' : `out here${m.sat && now - m.sat.end < 15 * 60_000 && now >= m.sat.end - 1000 ? ', and it did not go off while you sat in the cafe' : ''}`}.${life.ashore(life.pose(sim, now)) ? '' : life.windWord(sim.weather) ? ' Your burrow is out of the wind.' : ' Your burrow holds a little warmth.'} The colder you are, the lower you feel and the worse your hands work.`); else if (x.why.fire > 5) out.push(`You are warm all through, more on the side toward the ${x.why.oven ? 'oven' : 'fire'}.`);
  if (x.why.wrap && x.t < 12) out.push('What you have round your shoulders keeps the wind off your back.');
  if (x.home && x.t < 12) out.push(x.why.bed >= 2.8 ? 'What lies on the floor where you sleep is dry, and you do not feel the cold of the earth through it.' : x.why.bed >= 1.2 ? 'What lies on the floor where you sleep is dry. It takes the worst of the cold off you, and some still comes up through it.' : x.why.bed ? 'There is something soft and dry on the floor where you sleep. One small part of your belly is warm on it, and the rest is on the cold earth.' : wetUnder(m) ? 'What lies on the floor where you sleep is wet, and the cold comes up through it into your belly.' : 'The floor where you sleep is bare earth, and you feel the cold of it coming up into your belly.');
  if (x.home && x.f < 5.5) out.push(`It is cold in your home.${x.why.door ? '' : ' You can feel the air moving in at the open door.'}`);
  if (m.night && m.night.bad && now - m.night.at < 3 * H) out.push('You slept badly last night because of the cold.');
  return out;
}
