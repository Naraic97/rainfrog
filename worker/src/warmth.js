// How warm he is. A rain frog likes cool and damp, but frost, wind and wet skin in the dark get into him. It wears him down a little, never past what a rest will mend,
// and never on top of another trouble. What helps is real: walls, dry soft things to lie in, something across the door, dry skin, fire.
import * as life from '../../docs/life.js';
import { alight } from './fire.js';
import { coveredHeat } from './leavings.js';
import { fireDistance, fireReflex, fireApproaches, walkingSeconds } from './fireapproach.js';
import { wetOf } from './weathering.js';
import { isSick } from './fungi.js';
import { forHome, upSoFar } from './shelter.js';
import { leeOf, tight, ovenWarm, workshopCover } from './mud.js';
import { keptOff } from './thatch.js';
import { bedWarmth, wetUnder } from './bedding.js';
import { beats } from '../../docs/chat.js';
import * as quiet from './quiet.js';
import { keepsOff } from './hat.js';
import { roofChill, liningWarmth } from './roof.js';
import { protection } from './clothing.js';
import { coldKeeps, coldBites } from './body.js';
import { onlyRest, thinkAgain } from './interrupted.js';
import { putOffLines } from './putoff.js';
const H = 3600_000, clamp = (v) => Math.max(0, Math.min(100, v)), near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), hot = (p) => life.ashore(p) && near(p, life.PLACES.springs) < 3;
const DOOR = /\b(door|screen|flap|curtain|hurdle|shutter|(?:woven|wattle) panel)\b/i;
// the lamps, the screen and the walls take the edge off the cold in the cafe: a little warmth, and on a warm day none at all
export const cafeWarmth = (t) => Math.max(t, 7.5 + (t - 7.5) * 0.4);
// Close beside a fire the heat goes straight into him, and he warms two or three times as fast as he does lying in his bed (why.beside, for warmthStep)
export function feel(sim, m, now) {
  const p = life.pose(sim, now), w = life.peakAir(p, sim.weather) || {}, t = Number.isFinite(w.tempC) ? w.tempC : 10, away = life.ashore(p), roof = away ? null : life.underRoof(p), cave = away ? near(p, life.PLACES.hollow) < 2.4 : !!roof, home = life.inHome(p) || (p.sleeping && !p.away), shed = life.inShed(p) || life.inCafe(p, 0) || cave, at = home ? life.HOME : p, why = {};
  let f = home ? 7 + (t - 7) * 0.45 : t - (life.daylight(now) < 0.3 ? 1.5 : 0) - (shed ? 0 : (Number(w.windKmh) || 0) / 13);
  if (!home && !away && life.inCafe(p, 0)) { f = cafeWarmth(t); why.cafe = 1; }
  if (home) { why.bed = bedWarmth(m); // only what is under him, and as much as there is of it
    why.door = 2.5 * Math.max(0, ...[...(m.creations || []), ...(m.out || [])].filter((o) => (DOOR.test(o.name || '') || forHome(o)) && near(o, life.HOME) < life.HOME.r + 2.7).map((o) => upSoFar(o) * (1 + 0.7 * tight(o)))); why.lining = liningWarmth(m); f += why.bed + why.door + why.lining; if (roofChill(m)) { why.damp = roofChill(m); f -= why.damp; } }
  // in the mouth of the burrow he is half out in it: off his bedding, and the wind and the wet reach him. Further in it is as warm as ever (x.deep)
  const deep = f; if (home && !p.sleeping && life.inMouth(p)) { const out = t - (life.daylight(now) < 0.3 ? 1.5 : 0) - (Number(w.windKmh) || 0) / 13 - (w.kind === 'storm' ? 3.5 : ['rain', 'snow'].includes(w.kind) ? 2 : 0); f -= why.bed; f += Math.min(0, out - f) * 0.35; why.mouth = 1; why.bed = 0; }
  if (home) { /* walls round him */ }
  else if (hot(p)) { f += 12; why.hot = 1; }
  else if (!shed) { const l = leeOf(m, p); if (l) { why.lee = l.k; f += ((Number(w.windKmh) || 0) / 13) * l.k; } if (['rain', 'storm', 'snow'].includes(w.kind)) f -= (w.kind === 'storm' ? 3.5 : 2) * (1 - Math.max(keptOff(m, p), 0.7 * keepsOff(m))); } // a hat keeps the wet off his head and back, and not off his feet
  else if (life.inShed(p)) { why.draught = ((Number(w.windKmh) || 0) / 13) * 0.4 * (1 - workshopCover(m)); f -= why.draught; } // three walls and a roof: what comes in at the open front
  if (home && life.guestIn(sim, now)) { f += 0.8; why.company = 1; } // a warm-blooded somebody in a small room
  if (roof) { f += 1; why.roof = roof.under; } // dry earth, and no wind
  if (now - (m.dipAt || 0) < 25 * 60_000) f -= 3;
  const clothing = protection(m); if (clothing.body) { f += clothing.body; why.wrap = clothing.body; } if (clothing.bits) { f += clothing.bits; why.bits = clothing.bits; }
  if (!home && !shed && clothing.wind) f += clothing.wind * (Number(w.windKmh) || 0) / 13;
  for (const x of m.fires || []) if (alight(x)) { const d = near(x, at), extra = Math.max(0, fireDistance(x, now) - 1.8); if (d < (home ? 5 : 4 + extra)) { const g = (x.state === 'flames' ? 16 : x.banked ? 3 : 8) * (home ? 0.3 : 1 - Math.max(0, d - extra - 1.4) / 3.4); if (!home && d < 2.7 + extra && !x.banked) why.beside = Math.max(why.beside || 0, x.state === 'flames' ? 7.5 : 5); why.fire = Math.max(why.fire || 0, g); } }
  // The covered mound gives a faint local warmth, never the fast direct heat of exposed fire.
  for (const x of m.fires || []) {
    const heat = coveredHeat(x, now), d = near(x, p);
    if (heat > 0 && life.sameSide(x, p) && d < 2.5) {
      const g = heat * Math.max(0, 1 - Math.max(0, d - 0.9) / 1.6) * (home ? 0.3 : 1);
      if (g > 0) { why.earth = Math.max(why.earth || 0, g); why.fire = Math.max(why.fire || 0, g); }
    }
  }
  { const g = ovenWarm(m, at) * (home ? 0.3 : 1); if (g > (why.fire || 0)) { why.oven = g; why.fire = g; } }
  return { f: f + (why.fire || 0), deep: deep + (why.fire || 0), home, sleeping: !!p.sleeping, why, t };
}
export const COMFORTABLE = 46, WARMED = 52, WARM_THROUGH = 58;
// on a bitter day he stays in until he has some warmth to spare, or as near to it as his burrow will bring him: out there it would be gone again in minutes. Not longer than that: kept in until 65 he was lonely and bored, and shivered no less
export function warmTo(sim, x, m = {}, now = sim.t) {
  const w = sim.weather || {}, out = (Number.isFinite(w.tempC) ? w.tempC : 10) - (Number(w.windKmh) || 0) / 13;
  // If even exposed lowland air can sustain comfortable body warmth, no
  // need to hold him in for a reserve he will not lose. Keep the old reserve
  // for colder weather, wet skin, or a genuinely exposed mountain trip.
  const outside = out - (Number.isFinite(now) && life.daylight(now) < 0.3 ? 1.5 : 0)
    - (w.kind === 'storm' ? 3.5 : ['rain', 'snow'].includes(w.kind) ? 2 : 0)
    - (Number.isFinite(now) && m.dipAt && now - m.dipAt < 25 * 60_000 ? 3 : 0);
  const safeLowland = x.home && clamp((outside + 4) * 6.25) >= COMFORTABLE;
  const target = safeLowland ? COMFORTABLE : out >= 1 ? WARMED : WARM_THROUGH;
  // Do not wait for an impossible temperature in a cold burrow: when lying still brings him no further than a shiver, more of it is no use to him,
  // and what he meant to do goes on, shivering or not. Numb with cold he stays in all the same: out there it is only worse
  const reach = clamp((x.deep + 4) * 6.25); // the last few degrees come so slowly that they are not worth lying still for, as long as he no longer shivers
  return x.home ? Math.max(life.NUMB, Math.min(target, Math.max(Math.min(life.SHIVERS, reach - 4), reach - 6))) : target;
}
// a new plan does not send him out again while he is still getting warm: it waits until he is (warmthStep lets go of it)
export const stayWarm = (sim, steps, max = 8) => { const held = (sim.queue || []).filter((q) => q.warmup); return held.length ? [...held, ...steps].slice(0, max + held.length) : steps; };
// he is small, and near freezing it goes out of him quicker: up to twice as fast. In milder weather nothing changes
const bitter = (aim) => 1 + Math.max(0, Math.min(1, (life.SHIVERS - aim) / 16));
// An estimate for ordinary trips near home only. The outer island involves stops
// on rough ground and crossings, so never apply this quick-walk estimate there.
// Use the same routed walk and speed as life, not straight-line distance.
export function roundTripSeconds(sim, from, to) {
  if (![from?.x, from?.z, to?.x, to?.z].every(Number.isFinite) || !life.sameSide(from, to) || life.ashore(from) || life.farOut(from) || life.farOut(to)) return null;
  life.setWalls(sim.walls);
  const slow = Math.min(1, Math.max(0.3, Number(sim.slow) || 1));
  let total = 0;
  for (const [start, end] of [[from, to], [to, from]]) {
    let at = start;
    for (const q of life.route(start, end)) {
      // No mountain or outer-island estimates. Allow a little extra for
      // obstacles, rough footing and the few seconds at the door.
      if (life.farOut(q) || life.upPeak(q) > 0) return null;
      const d = near(at, q);
      if (d > 0.3) total += Math.max(1, d / (life.SPEED * slow)) * 1.5 * life.snowWalkingFactor(sim,at,q);
      at = q;
    }
  }
  return Math.ceil(total);
}

export function coldWindow(sim, m, now) {
  const w = sim.weather || {};
  if (!Number.isFinite(w.tempC) || !Number.isFinite(m.warm)) return null;
  // Assume continuously exposed, with no fire, shelter, dry wraps or other
  // bonuses. This is deliberately conservative, not a promise about weather.
  const f = w.tempC - (life.daylight(now) < 0.3 ? 1.5 : 0) - (Number(w.windKmh) || 0) / 13
    - (w.kind === 'storm' ? 3.5 : ['rain', 'snow'].includes(w.kind) ? 2 : 0)
    - (now - (m.dipAt || 0) < 25 * 60_000 ? 3 : 0);
  const aim = clamp((f + 4) * 6.25), reserve = life.SHIVERS + 8;
  if (aim >= reserve) return null;
  const minutesTo = (threshold) => m.warm <= threshold ? 0 : aim >= threshold ? Infinity : (60 / (1.5 * bitter(aim) * coldKeeps(m))) * Math.log((m.warm - aim) / (threshold - aim));
  return { minutes: minutesTo(life.SHIVERS), reserveMinutes: minutesTo(reserve), numbMinutes: minutesTo(life.NUMB) };
}

// how far it is, as he would know it from walking there: he does not count minutes
const timeWords = (seconds) => (seconds < 15 ? 'a few steps' : seconds < 45 ? 'a short walk' : seconds < 110 ? 'a fair walk' : 'a long walk');
export function shortTripLines(sim, m, now) {
  const p = life.pose(sim, now), out = [];
  if (p.sleeping || life.ashore(p) || life.atSail(sim)) return out;
  if ((sim.abilities || []).includes('mirror')) {
    out.push('Your hand mirror is on its stand at its own spot near the middle of the island. It is a place you can go to and look in, not a possession you can pick up or move into the burrow.');
  }
  const window = coldWindow(sim, m, now);
  if (!life.inHome(p) || !window) return out;
  if (window.minutes < 2) {
    out.push('At your present warmth you have little warmth to spare for going out. If a useful errand must wait, you can keep it in mind and reconsider when you are warmer or the weather eases.');
    return out;
  }
  const base = [...((sim.abilities || []).includes('cafe') ? ['cafe'] : []), 'workshop', 'mailbox', 'shrine', 'bugpatch', 'hill', 'log', 'puddle'];
  if ((sim.abilities || []).includes('mirror')) base.unshift('mirror');
  base.push(...['shallows', 'berrybush', 'radio', 'antheap', 'stream'].filter((id) => life.PLACES[id]));
  const trips = base.filter(id => life.knows(sim, id)).flatMap(id => {
    const seconds = roundTripSeconds(sim, p, life.standAt(id));
    return seconds == null ? [] : [`${life.PLACES[id].name}: ${timeWords(seconds)}${id === 'mirror' ? ' (looking in it takes a while longer)' : id === 'cafe' ? ` (${(m.feltAt || {}).cafe && now - m.feltAt.cafe.at < 14 * 24 * H ? 'there is a roof over you once you are there, and the last time it was a little warm inside' : 'there is a roof over you once you are there, and the lamps are lit in it'})` : ''}`];
  });
  // Name a few real belongings, prioritising ones he cares about or has
  // recently left out, without confusing wild finds or missing items with his.
  const items = (m.out || []).filter(i => !i.gone && !i.wild && Number.isFinite(i.x) && Number.isFinite(i.z) && !life.inHome(i) && i.name)
    .filter(i => !life.ashore(i) && !life.farOut(i))
    .sort((a, b) => Number(!!b.dear) - Number(!!a.dear) || (b.leftAt || 0) - (a.leftAt || 0)).slice(0, 4).flatMap(i => {
      const seconds = roundTripSeconds(sim, p, i);
      return seconds == null ? [] : [`${i.name} [${i.id}]: ${timeWords(seconds + 24)}, there and back`];
    });
  // what his own body tells him, and no numbers: how long it is until he shivers, and not the end of a margin. Told "three minutes", he stayed in from a walk of two, there and back
  const left = window.minutes, door = (m.fires || []).some((f) => alight(f) && near(f, life.HOME) < 5);
  out.push(`At today's cold${life.windWord(sim.weather) ? ' and wind' : ', with hardly any wind'}, you feel you have ${left < 5 ? 'warmth enough for a short errand and back before you begin to shiver, and not for a long stay' : left < 14 ? 'warmth enough to go out, fetch something and come back before you begin to shiver' : 'plenty of warmth for a good while outside'}. Shivering is unpleasant and tires you, and it goes again when you are warm. Wet feet, a storm or difficult ground can change things. A short trip to bring something useful back is different from staying out there for a long while. You do not need to be perfectly warm to do something worthwhile, and you can come back inside to warm yourself afterwards.${door ? ' Your fire is by the door, and its warmth is there when you come back.' : ''}`);
  if (trips.length) out.push('How far it is there and back again into the burrow, without what you do there: ' + trips.join('; ') + '.');
  // Give a specific feasible sheltered errand, not merely a list of distances.
  // Reserve 90 seconds for handling and uncertainty, on top of both routed walks.
  const workshopSeconds = life.knows(sim, 'workshop') ? roundTripSeconds(sim, p, life.standAt('workshop')) : null;
  if (m.warm >= life.SHIVERS && workshopSeconds != null && left * 60 >= workshopSeconds + 90) out.push('You have enough warmth for a brief visit to the roofed workshop, including time to pick up or set down a few things and return before shivering. Its open front is draughty, but the covered bench and shelf are out of the rain. You need not wait for warmer weather to make that brief trip. Long spells outdoors are different.');
  if (items.length) out.push('A few of your things outside, including a little time to pick them up: ' + items.join('; ') + '.');
  return out;
}
// Compare what it would actually feel like at the fire and deep inside the
// burrow. The fire's heat and the storm's wind/wet all count, rather than
// treating home as the only source of relief or flames as guaranteed warmth.
function warmingOptions(sim, m, now) {
  const p = life.pose(sim, now);
  if (life.ashore(p) || life.atSail(sim) || p.sleeping) return [];
  return fireApproaches(sim, m, now).map(o => {
    const at = feel({ ...sim, act: null, pos: o.spot }, m, now);
    return { ...o, aim: clamp((at.f + 4) * 6.25) };
  });
}
function nearbyWarmthLines(sim, m, now, x) {
  const p = life.pose(sim, now);
  if (x.home || life.ashore(p) || (m.warm >= 58 && x.t > 5)) return [];
  const options = warmingOptions(sim, m, now);
  if (!options.length) return [];
  const home = life.homeSpot('bed'), seconds = walkingSeconds(sim, p, home);
  const shelter = feel({ ...sim, act: null, pos: home }, m, now);
  const homeAim = clamp((shelter.f + 4) * 6.25), o = options[0];
  const name = o.fire.tree && o.fire.state === 'flames' ? 'the burning tree' : o.fire.state === 'flames' ? 'the lit fire' : 'the glowing embers';
  return [`${name[0].toUpperCase() + name.slice(1)} ${o.seconds <= 3 ? 'is right beside you' : `is ${timeWords(o.seconds)} away`}; the burrow is ${timeWords(seconds)} away. There is open ground beside the ${o.fire.state === 'flames' ? 'flames' : 'embers'} (walk ${name}).`,
    `The ${o.fire.state === 'flames' ? 'fire' : 'embers'} ${o.aim > m.warm + 2 ? 'could warm you' : o.aim >= m.warm - 2 ? 'could help you keep what warmth you have' : 'would not be enough to warm you in this weather'}. The burrow keeps the wind off; ${homeAim > o.aim + 5 ? 'it is warmer deep inside' : o.aim > homeAim + 5 ? 'the heat beside the fire is stronger' : 'the warmth in the two spots is much alike'}. It burns in the open, where the weather gets at it.`];
}
// What he set out for in earnest: food when he wants it, something to fetch or bring, a place to see to, a go with his hands. Not a stroll, not company, not looking about
const EARNEST = /\b(?:fetch\w*|gather\w*|collect\w*|bring\w*|get|pick(?:ing)? up|carry\w*|mend\w*|repair\w*|fix\w*|patch\w*|cover\w*|lay|build\w*|feed(?:ing)?|firewood|clay|sticks?|reeds?|bark|leaves|try\w*|check\w*|find|work\w*|mak(?:e|ing)|cut\w*|strik\w*|shav\w*|scrap\w*|spin\w*|see (?:what|whether|if|how)|look (?:at|for|in|into|over)|left for)\b/i;
const ERRAND = new Set(['shrine', 'workshop', 'mailbox', 'bench']);
export function inEarnest(sim, m, q) {
  if (!q || q.warmup || q.idle) return false; const P = q.place && life.PLACES[q.place];
  if (q.gather) return true;
  if (q.a === 'use') return ERRAND.has(q.place) || (!!P && life.isFood(q.place) && (sim.needs || {}).belly < 45);
  if (m.pendingTry && q.a === 'go' && q.place && q.place === m.pendingTry.place) return true;
  return ['go', 'walk'].includes(q.a) && q.place !== 'burrow' && EARNEST.test(q.for || '');
}
// Shivering is a warning and no more: he may see through what he set out for as long as he would still be home again before the cold has got the better of him
export function canFinish(sim, m, now, v, aim, p) {
  if (v < life.NUMB || life.farOut(p) || life.ashore(p)) return false; if (aim >= life.NUMB) return true;
  const left = (3600 / (1.5 * bitter(aim) * coldKeeps(m))) * Math.log((v - aim) / (life.NUMB - aim)), back = walkingSeconds(sim, p, life.homeSpot('bed'));
  return Number.isFinite(back) && left > back * 1.3 + 90;
}
// whoever is speaking gets to the end of what they are saying, and the rest is not said: how the talk stands then, and when that is
function brokenOff(talk, now) {
  for (let n = 1; n <= talk.lines.length; n++) { const until = beats(talk.lines.slice(0, n), talk.start).at(-1)?.until; if (until > now) return { until, lines: talk.lines.slice(0, n) }; }
  return null;
}
// Getting warm keeps him from going out, and from nothing else: whatever he means to do in his own burrow he does at once, since he warms up there as well with a drum in his lap as flat on his belly
const INSIDE = (q) => !q.idle && (q.a === 'stay' ? !['door', 'watchin'].includes(q.what) : ['play', 'say', 'think'].includes(q.a));
export function insideFirst(sim) {
  const q = sim.queue || [], held = q.filter((s) => s.warmup), rest = q.filter((s) => !s.warmup), lies = !!(sim.act && sim.act.intent && sim.act.intent.warmup); if (!held.length && !lies) return sim;
  const k = rest.findIndex((s) => !INSIDE(s)), first = k < 0 ? rest : rest.slice(0, k); if (!first.length || (!lies && !q[0].warmup)) return sim;
  return { ...sim, queue: [...first, ...held, ...rest.slice(first.length)] , ...(lies ? { act: null } : {}) };
}
export function warmthStep(sim, m, now, keep = 400) {
  sim = fireReflex(sim, m, now);
  const p = life.pose(sim, now), wading = (['soak', 'swim'].includes(p.mode) && !hot(p)) || (Math.hypot(p.x - life.PLACES.puddle.x, p.z - life.PLACES.puddle.z) < 1.5 && !life.iced(sim, 'puddle')); if (wading) m = { ...m, dipAt: now }; // sitting quietly in the puddle is still sitting in the puddle
  const x = feel(sim, m, now), aim = clamp((x.f + 4) * 6.25), was = Number.isFinite(m.warm) ? m.warm : 70, dt = Math.min(1, (now - (m.warmAt || now)) / H), v = was + (aim - was) * (1 - Math.exp(-dt * (aim > was ? x.why.beside || 3.2 : 1.5 * bitter(aim) * coldKeeps(m))));
  if (!!m.warming !== aim > v + 1) m = { ...m, warming: aim > v + 1 }; // it is going off by itself where he is
  let events = m.events || [], needs = sim.needs, sim2 = sim, cold = m.coldNow || null; const say = (label, text = null) => { events = [...events, { t: now, kind: 'feeling', label, text }].slice(-keep); };
  const gentle = isSick(m, now) || (m.trip && !m.trip.over) ? 0.4 : 1, bite = Math.max(0, 38 - v) / 38 * gentle * coldBites(m);
  if (bite > 0) { const low = 24, d = (n, r) => (n > low ? Math.max(low, n - r * dt * bite) : n); needs = { ...needs, comfort: d(needs.comfort, 60), rest: d(needs.rest, 16), belly: d(needs.belly, 9) }; }
  if (x.sleeping && x.f < 4.6) needs = { ...needs, comfort: Math.max(24, needs.comfort - 60 * dt), rest: Math.max(24, needs.rest - 90 * dt) }; // a cold bed gives less rest
  if (x.why.fire > 5 && !x.sleeping) needs = { ...needs, comfort: Math.min(100, needs.comfort + 14 * dt) };
  if (!cold && v < life.SHIVERS) { cold = { at: now }; if (!x.sleeping) say('began to shiver', x.home ? 'Even in here. It comes in at the door and up out of the floor.' : 'It is in his feet and working upward.'); }
  else if (cold && v >= life.SHIVERS + 4) { say('stopped shivering', x.why.earth && x.why.fire === x.why.earth ? 'A little warmth came through the earth.' : x.why.fire ? `He sat as near to the ${x.why.oven ? 'oven' : 'fire'} as he dared, and it went all the way in.` : null); cold = null; }
  // nobody sits on in cold water once he shivers: he gets out of it
  if (v < life.SHIVERS && wading && p.mode !== 'walk' && !x.sleeping && !p.hold && !life.atSail(sim)) { const P = life.PLACES.puddle, d = Math.hypot(p.x - P.x, p.z - P.z), out = d < 2 ? { x: P.x + (d > 0.2 ? (p.x - P.x) / d : -0.7) * 2.7, z: P.z + (d > 0.2 ? (p.z - P.z) / d : -0.7) * 2.7 } : null, next = (sim2.queue || [])[0];
    sim2 = { ...sim2, act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim.yaw, ...(out && !(next && next.a === 'go') ? { queue: [{ a: 'work', ...out, minutes: 1, doing: 'shaking the water off' }, ...(sim2.queue || [])].slice(0, 8) } : {}) }; say('got out of the water', 'It had gone from cool to cold, and his skin was tight with it.'); }
  // nothing he is only passing the time with keeps him out in it once he shivers: not a book, not turning stones over, not a walk that leads somewhere else. Work in his hands he finishes, and starving he goes on looking for food
  // Company is no reason to sit in it either: he lets whoever is speaking finish the sentence, and goes
  const act = sim.act, q0 = sim.queue || [], shivers = v < life.SHIVERS, hungry = (sim.needs || {}).belly < 22, to = warmTo(sim, x, m, now);
  const greets = act && act.kind === 'greet' ? (act.segs || []).find((g) => g.use === 'greet' && g.visitor && now >= g.start && now < g.end) : null, last = greets && m.quill && (m.quill.talks || []).at(-1);
  const talk = greets && [m.folkTalk, last].find((k) => k && k.visit === greets.visitor), up = act && !['work', 'sail'].includes(act.kind) && act.place !== 'burrow' && !(act.intent && act.intent.place === 'burrow') && !p.hold && !x.sleeping && !life.atSail(sim) && !hungry, line = talk && brokenOff(talk, now);
  const leave = !up ? {} : line ? { act: { ...act, end: Math.min(act.end, line.until), segs: act.segs.map((g) => (g === greets ? { ...g, end: Math.min(g.end, line.until) } : g)) } } : { act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim.yaw };
  const hush = () => { if (!up || !line) return; const short = { ...talk, lines: line.lines }; m = talk === last ? { ...m, quill: { ...m.quill, talks: [...m.quill.talks.slice(0, -1), short] } } : { ...m, folkTalk: short }; };
  // colder than that, his body does what it can by itself: in out of it, or to the fire. Every time, unless he is starving: then it leaves him an hour to find something
  // a long way out he feels it sooner, and turns round while it is still easy
  const soon = life.farOut(p) && aim < v && !p.hold ? life.SHIVERS + 8 : life.SHIVERS, lies = Array.from({ length: to > WARMED ? 4 : 3 }, () => ({ a: 'stay', what: 'lie', minutes: 8, warmup: true }));
  const earnest = inEarnest(sim, m, act ? act.intent : q0[0]), sees = earnest && canFinish(sim, m, now, v, aim, p),
    // cut short on the way there, it is not forgotten: it comes after he has warmed up, once
    broke = act && earnest && !act.intent.again && !act.intent.gather && (act.segs || []).some((g) => g.k === 'walk' && now >= g.start && now < g.end) ? [{ ...act.intent, again: 1 }] : [], rested = now - (m.fledAt || 0) > (hungry ? (v < 22 ? 0.4 : 1) * H : 5 * 60_000), first = q0[0] && q0[0].place === 'burrow', going = act && (act.place === 'burrow' || (act.intent && act.intent.place === 'burrow'));
  if (v < soon && !sees && !x.home && !x.sleeping && !life.atSail(sim) && !(x.why.fire > 5) && !hot(p) && rested && !going && !q0.some((q) => q.warmup) && !q0.some((q) => q.hold)) {
    const f = warmingOptions(sim, m, now).find(o => o.aim > Math.max(v + 2, life.SHIVERS) && o.seconds < walkingSeconds(sim, p, life.homeSpot('bed')));
    const step = f ? { a: 'work', ...f.spot, face: { x: f.fire.x, z: f.fire.z }, minutes: 9, doing: 'sitting close to the fire', why: 'cold' } : { a: 'go', place: !life.ashore(p) ? 'burrow' : ['springs', 'hollow', 'blackshore'].find((id) => life.knows(sim, id)) || 'blackshore', why: 'cold' };
    sim2 = { ...sim2, queue: [step, ...(step.place === 'burrow' ? lies : [{ a: 'wait', minutes: 6 }]), ...broke, ...(first && step.place === 'burrow' ? q0.slice(1) : q0)].slice(0, 8), ...leave }; hush(); m = { ...m, fledAt: now };
  }
  // and if home is already the next thing he means to do, he goes now
  else if (shivers && !sees && !x.home && !(x.why.fire > 5) && !hot(p) && first) { sim2 = { ...sim2, ...leave }; hush(); }
  // shivering in the mouth of the burrow, he goes further in
  else if (shivers && x.why.mouth && !(x.why.fire > 5) && !hungry && p.mode !== 'walk' && act && act.kind !== 'work') sim2 = { ...sim2, act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim.yaw, queue: [...lies, ...q0.filter((q) => !q.warmup)].slice(0, 8) };
  // warm through, he has no more to stay in for, and gets on with what he meant to do. Nor does he lie there and starve
  const recovered = v >= to || (needs.belly < 22 && v >= life.SHIVERS);
  const automaticLie = (a) => a?.kind === 'stay' && (a.intent?.warmup || a.intent?.idle && a.intent?.what === 'lie');
  if (recovered) {
    if ((sim2.queue || []).some((q) => q.warmup)) sim2 = { ...sim2, queue: sim2.queue.filter((q) => !q.warmup) };
    // A reflexive warming action can outlive its queued companions. Stop only
    // that automatic stay when it has done its job, not chosen rest or sleep.
    if (x.home && !x.sleeping && !p.hold && automaticLie(sim2.act)) {
      sim2 = { ...sim2, act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim2.yaw };
    } else if (x.home && !x.sleeping && v >= to && sim2.act?.kind === 'stay' && sim2.act.intent?.what === 'lie') {
      // Chosen rest stays chosen; only the old thermal description changes.
      sim2 = { ...sim2, act: { ...sim2.act, segs: sim2.act.segs.map(g => g.doing === 'lying still at the back of the burrow, to get warm' ? { ...g, doing: 'lying still at the back of the burrow, resting' } : g) } };
    }
  }
  // A thought from the peak may have described cold. Current bodily state
  // supersedes that physical sensation, without erasing the thought or his
  // other feelings.
  if (v >= COMFORTABLE && sim2.felt?.words?.includes('cold')) {
    const words = sim2.felt.words.filter(w => w !== 'cold');
    sim2 = { ...sim2, felt: words.length ? { ...sim2.felt, words } : null };
  }
  if (x.home && !x.why.mouth && !x.sleeping && !p.hold && p.mode !== 'walk' && v >= life.NUMB) { const o = insideFirst(sim2); if (o !== sim2) sim2 = o.act === null ? { ...o, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim.yaw } : o; }
  // he was too cold for what he had in mind, and now he is not: he thinks again soon, if there is nothing else he means to do
  if (x.home && !x.sleeping && ((sim.queue || []).some(q => q.warmup) || automaticLie(act)) && !(sim2.queue || []).some((q) => q.warmup) && v >= to && onlyRest(sim2)) m = thinkAgain(m, now + 30_000, now);
  // how a night was, on waking
  // his sleeps are short and there are several in a day, so it is the bed that counts: how cold it is where he lies
  let night = m.night || null; if (x.sleeping) night = { at: now, f: Math.min(night && now - night.at < 20 * 60_000 && !night.told ? night.f : 99, x.f), said: night && night.said }; else if (night && !night.told && now - night.at < 20 * 60_000) { const bad = night.f < 4.6; if (bad && now - (night.said || 0) > 10 * H) { say('slept badly for the cold', 'He kept waking and turning round, and there was no warm side.'); night = { ...night, said: now }; } night = { ...night, told: true, bad }; }
  return { sim: { ...sim2, needs, chill: Math.round(v), warmTo: Math.round(to) }, m: { ...(x.sleeping || x.why.mouth ? m : quiet.feltPlace(m, p, x, now)), warm: Math.round(v * 100) / 100, warmAt: now, coldNow: cold, events, night } };
}
export function warmthLines(sim, m, now) {
  const v = m.warm, x = feel(sim, m, now), out = []; if (!Number.isFinite(v) || x.sleeping) return out;
  if (v < 22) out.push('You are very cold. You cannot stop shaking, your hands are slow, and it is hard to think of anything else.'); else if (v < life.SHIVERS) out.push('You are cold, and shivering.'); else if (v < 46) out.push('There is a chill on you.');
  const choices = nearbyWarmthLines(sim, m, now, x), aim = clamp((x.f + 4) * 6.25);
  if (v >= 46 && x.home && !x.why.mouth) out.push('You feel no chill in your body now. Your present warmth is enough for ordinary dry work under cover; the wind and temperature outside can still cool you. You may still rest or wait for calmer weather if you want to.');
  if (v >= 46 && v < 58 && aim < v - 1 && !x.home && !(x.why.fire > 5) && life.daylight(now) < 0.3) out.push('It is dark, and the warmth is going out of you a little at a time. ' + (life.ashore(life.pose(sim, now)) ? 'The black rock still gives a little back.' : choices.length ? '' : life.windWord(sim.weather) ? 'Your burrow is out of the wind.' : 'Your burrow holds a little warmth.'));
  if (x.why.cafe && x.t < 10 && !(x.why.fire > 5)) out.push(`The lamps and the screen make a little warmth in the cafe, and the wind and the wet stay outside.${m.warming ? ' The chill is going out of you slowly while you are in here.' : v < 58 ? ' You are not losing any more of your warmth in here, and not gaining much either.' : ''}`);
  else if (v < 46 && !x.home && !(x.why.fire > 5) && Number.isFinite(sim.weather?.tempC) && aim > v + 1) out.push('The chill is going out of you slowly where you are.');
  else if (v < 46 && !x.home && !(x.why.fire > 5)) out.push(`It is not going off by itself, out here.${life.ashore(life.pose(sim, now)) || choices.length ? '' : life.windWord(sim.weather) ? ' Your burrow is out of the wind.' : ' Your burrow holds a little warmth.'} The colder you are, the lower you feel and the worse your hands work.`); else if (x.why.fire > 5) out.push(v >= WARMED ? `You are warm all through, more on the side toward the ${x.why.oven ? 'oven' : 'fire'}.` : `You feel heat on the side toward the ${x.why.oven ? 'oven' : 'fire'}, though the cold is still in you.`);
  if (x.why.earth && x.why.fire === x.why.earth) out.push(x.why.earth > 0.8 ? 'A little warmth is coming through the heap of earth over the fire, but much less than when the flames were uncovered.' : 'The earth over the fire gives off only a faint warmth.');
  if (x.why.damp && x.home && !x.why.mouth && x.t < 12) out.push(x.why.damp > 1 ? 'Cold comes down off the wet earth of the roof, and the room does not hold its warmth the way it did when the roof was dry.' : 'A little cold comes down off the damp patch in the roof.');
  if (x.why.lining && x.home && x.t < 12) out.push('The lining against the earth wall takes a little of the cold off the room.');
  if (x.why.wrap && x.t < 12) out.push('What you have round your shoulders keeps the wind off your back.');
  if (x.why.mouth && x.deep - x.f > 2) out.push(`You are in the mouth of your burrow, and the cold${life.windWord(sim.weather) ? ' and the wind come' : ' comes'} in on you there. Further in it is stiller, and not so cold.`);
  if (x.home && !x.why.mouth && x.t < 12) out.push(x.why.bed >= 2.8 ? 'What lies on the floor where you sleep is dry, and you do not feel the cold of the earth through it.' : x.why.bed >= 1.2 ? 'What lies on the floor where you sleep is dry. It takes the worst of the cold off you, and some still comes up through it.' : x.why.bed ? 'There is something soft and dry on the floor where you sleep. One small part of your belly is warm on it, and the rest is on the cold earth.' : wetUnder(m) ? 'What lies on the floor where you sleep is wet, and the cold comes up through it into your belly.' : 'The floor where you sleep is bare earth, and you feel the cold of it coming up into your belly.');
  if (x.why.company && !x.why.mouth && x.t < 10) out.push('With Quill in here the air is a little less cold than it was.');
  if (x.home && !x.why.mouth && x.f < 5.5) out.push(`It is cold in your home.${x.why.door ? '' : ' You can feel the air moving in at the open door.'}`);
  if (x.home && !x.why.mouth && v < WARMED && clamp((x.f + 4) * 6.25) < WARMED) out.push('Even after lying still, this spot may not get you properly warm in this weather. The burrow keeps the wind off, but it does not make heat by itself.');
  if (m.night && m.night.bad && now - m.night.at < 3 * H) out.push('You slept badly last night because of the cold.');
  return [...out, ...putOffLines(sim, m, now, clamp((x.f + 4) * 6.25)), ...choices, ...shortTripLines(sim, m, now)];
}
