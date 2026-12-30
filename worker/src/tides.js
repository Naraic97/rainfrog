// The edge of the sea. It goes out and comes in (tideAt in docs/life.js), leaves a pool in the rock at the end of the pale sand with somebody different in it each time, and leaves things
// along the top of the sand (washed.js). Nobody tells him that there is a tide, or why: he can only come back and find it otherwise than he left it.
// And two who hardly ever come: a great turtle out of the open sea, and a terrapin out of the mud of the pond.
import * as life from '../../docs/life.js';
import { ROCKS, ROCK_POOLS } from '../../docs/terrain.js';
import { tideLine } from './happenings.js';
import { WASHED, MOST_WAITING, chanceOf, pickWashed } from './washed.js';
import { waterAt } from './fish.js';
import { besideHim } from './stray.js';
const H = 3600_000, MIN = 60_000, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100, IDS = new Set(WASHED.map((h) => h.id));
const IN_POOL = {
  crab: 'a small green crab that backs in under the weed with both claws up', shrimps: 'shrimps so clear that only their shadows show', anemone: 'a dark red blob that has opened into a ring of soft waving fingers', winkles: 'fat black winkles going along at no speed at all, each leaving a line',
  limpets: 'limpets clamped down hard, each one sitting in a ring worn in the rock to its own shape', blenny: 'a small blotchy fish that props itself up on its front fins and looks back at you', hermit: 'a striped whelk shell that gets up on orange legs and walks off', star: 'an orange thing with five arms, holding on with hundreds of tiny feet',
  urchin: 'a round purple ball of spines, and every spine moves by itself', brittle: 'a thing with five arms as thin as thread that pours itself away under a stone', slug: 'a soft white creature covered in blue-tipped fingers, no longer than your thumb', pipefish: 'what you took for a strand of weed, until it turned a long thin face and looked at you', octopus: 'an eye, and round the eye a stone that is not a stone: it goes pale, and then dark, and folds itself into a crack much too small for it',
};
const listed = (l) => (l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join('; ')}; and ${l.at(-1)}`), told = (p) => listed(p.in.map((k) => IN_POOL[k]));
const STAND = { x: r2(ROCKS.x - ROCKS.ux * 1.05 + ROCKS.uz * 0.1), z: r2(ROCKS.z - ROCKS.uz * 1.05 - ROCKS.ux * 0.1) };
const levelOf = (t) => { const v = life.tideAt(t); return v < life.WELL_OUT ? 'out' : v > 0.4 ? 'in' : 'half'; };
const atBeach = (p) => d2(p, life.PLACES.sands) < 6.5, busy = (sim, m) => (m.warm ?? 60) < 46 || !!m.pendingTry || !!m.bookRun || (sim.queue || []).some((q) => ['work', 'snack', 'sail'].includes(q.a));
// what the judge knows of the pool, when he tries something there
export const poolLife = (sim, now) => { const p = life.poolsAt(sim, now); return p ? `. The tide is out and one small rock pool is open. In it now: ${told(p)}` : '. The tide is in, and the sea washes over the rock and its pool'; };

export function shoreStep(sim, m, now, rnd = Math.random, keep = 400) {
  const S = m.shore || {}, n = life.tideNo(now), say = (o, label, text) => ({ ...o, events: [...(o.events || []), { t: now, kind: 'found', label, text }].slice(-keep) }); let out = m, s = S;
  // the top of a tide: it may leave something behind
  if (s.n !== n) {
    s = { ...s, n }; const sea = (m.hap || {}).sea || 0, w = m.weather || {}, lying = m.lying || [], waiting = lying.filter((l) => IDS.has(l.of));
    if (S.n !== undefined && m.hap && waiting.length < MOST_WAITING && rnd() < chanceOf(sea)) {
      const last = s.last || {}, h = pickWashed({ sea, wind: Number(w.windKmh) || 0, month: new Date(now).getUTCMonth() }, last, [...lying, ...(m.out || [])].map((l) => l.of), now, rnd), at = h && tideLine(rnd() < 0.65 ? 'sands' : 'shore', rnd);
      if (at) { const it = { id: `w${m.hap.n}`, of: h.id, name: h.name, note: h.note, traits: h.traits, at: now, uses: 0, goneAt: now + h.life * H, model: { v: 1, wide: h.wide, parts: h.model }, ...at }; s = { ...s, last: { ...last, [h.id]: now } }; out = { ...out, hap: { ...m.hap, n: m.hap.n + 1 }, lying: [...lying, it] }; }
    }
  }
  if (s.tracks) { const wx = (m.weather || {}).kind, T = s.tracks; if (now >= T.until) s = { ...s, tracks: null }; else if (['rain', 'storm'].includes(wx) && T.until > now + 90 * MIN) s = { ...s, tracks: { ...T, until: now + 90 * MIN } }; }
  const done = (sm = sim) => ({ sim: sm, m: s === S ? out : { ...out, shore: s } }), p = life.pose(sim, now); if (p.sleeping || life.atSail(sim) || life.ashore(p) || !atBeach(p)) return done();
  // how he finds it, beside how he last saw it. A visit is over when he has been gone for a while
  const lv = levelOf(now), was = s.saw; if (!was || now - was.at > 25 * MIN) s = { ...s, saw: { lv, at: now, from: was ? was.lv : null } }; else if (now - was.at > 4 * MIN || was.lv !== lv) s = { ...s, saw: { ...was, lv, at: now } };
  if (s.tracks && !s.tracks.seen && !s.tracks.met) { s = { ...s, tracks: { ...s.tracks, seen: now } }; out = { ...say(out, 'came across a great track in the sand, with nobody at the end of it', TRACK), nextThinkAt: Math.min(out.nextThinkAt || now, now + 60_000) }; }
  // the pool: he goes over to it when it is bare and he has nothing else in hand, once for each time the sea goes out
  const P = life.poolsAt(sim, now); if (!P || !life.knows(sim, 'sands')) return done();
  if (d2(p, ROCKS) < 2.4 && p.mode !== 'walk' && (s.pools || {}).n !== P.n) {
    const seen = s.seen || {}, fresh = P.in.filter((k) => !seen[k]); s = { ...s, pools: { n: P.n, at: now, in: P.in }, seen: { ...seen, ...Object.fromEntries(P.in.map((k) => [k, (seen[k] || 0) + 1])) } };
    out = say(out, fresh.length ? `looked into the pool in the rock and found ${fresh.length > 1 ? 'things' : 'something'} he had never seen` : 'looked into the pool in the rock', `In it: ${told(P)}.`);
    const N = sim.needs || {}; return done({ ...sim, needs: { ...N, curiosity: Math.min(100, (N.curiosity || 0) + 6 + 5 * fresh.length), comfort: Math.min(100, (N.comfort || 0) + 3) } });
  }
  if ((s.pools || {}).n !== P.n && s.went !== P.n && P.until - now > 4 * MIN && life.daylight(now) > 0.2 && !busy(sim, m) && (sim.needs || {}).belly > 30) { s = { ...s, went: P.n }; const q = ROCK_POOLS[0]; return done({ ...sim, queue: [{ a: 'work', ...STAND, face: { x: r2(q.x), z: r2(q.z) }, minutes: 2.5, doing: 'looking into the pool in the rock' }, ...(sim.queue || [])].slice(0, 6) }); }
  return done();
}
const TRACK = 'Two rows of great curved scoops, as far apart as he is long three times over, with a smooth wide band between them where something heavy was dragged. It comes straight up out of the water, goes round once, and goes back in. Whoever it was has gone.';
export function shoreLines(sim, m, now) {
  const p = life.pose(sim, now), s = m.shore || {}, out = []; if (p.sleeping || life.ashore(p) || life.atSail(sim)) return out;
  if (atBeach(p)) {
    const lv = levelOf(now), P = life.poolsAt(sim, now), from = (s.saw || {}).from;
    out.push({ out: 'The sea is a long way down the sand just now. There is wide wet ribbed sand where it might be, with small coils on it.', half: `The edge of the sea is about half way up the sand, and each wave ${life.goingOut(now) ? 'stops a little short of the one before' : 'comes a little further than the one before'}.`, in: 'The sea is right up, close under the line of weed, and there is only a narrow strip of sand.' }[lv] + (from && from !== lv && [from, lv].every((x) => x !== 'half') ? ` It was not like this when you were last here: it was ${from === 'out' ? 'far down the sand' : 'right up by the weed'}.` : ''));
    if (P) { const looked = (s.pools || {}).n === P.n; out.push(looked ? `At the end of the sand the dark rock stands clear, and there is water left in a hollow of it. In it this time: ${told(P)}.${Object.values(s.seen || {}).reduce((a, b) => a + b, 0) > 3 ? ' It is not the same as it was before.' : ''}` : 'At the end of the sand the dark rock stands clear, and there is water left in a hollow of it. You have not looked in.'); } else out.push('The sea is all round the dark rock at the end of the sand, and washes over it.');
    if (s.tracks) out.push(`There are marks in the sand. ${s.tracks.met ? 'They are the ones that the great turtle made.' : TRACK.replace('as he is long', 'as you are long')}`);
  } else if (d2(p, life.PLACES.shore) < 5 && s.saw) out.push(levelOf(now) === 'out' ? 'The sea has drawn back from the stones here, and the lowest ones are bare and dripping.' : levelOf(now) === 'in' ? 'The sea is well up among the stones here.' : 'The sea is about half way down the stones here.');
  return out;
}
export const shorePublic = (m, now) => ({ tracks: m.shore && m.shore.tracks && now < m.shore.tracks.until ? m.shore.tracks : null });

// ---------- two who hardly ever come ----------
// The turtle comes up on the pale sand. Mostly it does so in the night with nobody there, and all there is of it in the morning is where it went. The terrapin comes up out of the pond, the stream or
// the marsh to lie in the sun, and so only by day, when it is dry, bright and not cold. chance: for each time that he goes there. gap: days before the same one again
export const RARE = { turtle: { chance: 0.05, gap: 14 }, terrapin: { chance: 0.03, gap: 9 } }, NIGHT = 0.035, TRACKS_GAP = 5;
const turtleSpot = (a) => { const P = life.PLACES.sands, w = Math.atan2(P.z, P.x) + a, r = 20.5; return { x: r2(Math.cos(w) * r), z: r2(Math.sin(w) * r), from: r2(w) }; };
export function turtleStep(sim, m, now, rnd = Math.random) {
  const R = m.rare || { last: {} }, n = life.tideNo(now), wx = (m.weather || sim.weather || {}), p = life.pose(sim, now), free = !life.strayAt(sim, now) && !sim.stray && !life.visitorAt(now, sim.seed || 1337) && !life.visitorAt(now + 30 * MIN, sim.seed || 1337), days = (k, d) => now - ((R.last || {})[k] || 0) > d * 24 * H, a = () => -0.1 - rnd() * 0.08; let r = R;
  // once in each tide, in the dark, near the top of it, with nobody about
  if (life.daylight(now) < 0.3 && life.tideAt(now) > 0.3 && r.n !== n) { r = { ...r, n }; if (wx.kind !== 'storm' && d2(p, life.PLACES.sands) > 11 && !(m.shore || {}).tracks && days('turtle', TRACKS_GAP) && days('tracks', TRACKS_GAP) && rnd() < NIGHT) return { sim, m: { ...m, rare: { ...r, last: { ...r.last, tracks: now } }, shore: { ...(m.shore || {}), tracks: { at: now, until: now + 16 * H, a: r2(a()) } } } }; }
  const out = (sm = sim, mm = m) => ({ sim: sm, m: r === R ? mm : { ...mm, rare: r } }); if (p.sleeping || p.mode === 'walk' || life.inHome(p) || life.ashore(p) || life.atSail(sim)) return out();
  const w = atBeach(p) ? 'turtle' : ['pond', 'stream', 'marsh'].includes(waterAt(p, m)) ? 'terrapin' : null, was = r.was; if (!w) return was && now - was.at > 25 * MIN ? ((r = { ...r, was: null }), out()) : out();
  const same = was && was.w === w && now - was.at <= 25 * MIN; if (same && now - was.at < 4 * MIN) return out(); r = { ...r, was: { w, at: now } }; if (same) return out();
  const t = Number(wx.tempC), fit = w === 'turtle' ? wx.kind !== 'storm' : life.daylight(now) > 0.6 && life.daylight(now + 25 * MIN) > 0.5 && ['clear', 'partly'].includes(wx.kind) && !(Number(wx.cloud) > 65) && t >= 8;
  if (!free || !fit || !days(w, RARE[w].gap) || rnd() >= RARE[w].chance) return out();
  const at = w === 'turtle' ? turtleSpot(a()) : besideHim(p, rnd); if (!at) return out(); const met = ((m.folk || {})[w] || {}).visits > 0, start = now, end = now + (w === 'turtle' ? 40 : 34) * MIN;
  const stray = { id: `${w}${Math.floor(now / MIN)}`, kind: w, odd: true, ...at, start, end, slow: w === 'turtle' ? 6 : 2, ...(w === 'turtle' ? { far: 3.1 } : {}) }, label = w === 'turtle' ? (met ? 'the turtle with the ridged back came up out of the sea again' : 'something enormous came up out of the sea, very slowly, and lay down on the sand') : met ? 'the terrapin with the notched shell came up to lie in the sun again' : 'what he had taken for a flat dark stone put out a long stripy neck and looked at him';
  r = { ...r, last: { ...r.last, [w]: now } };
  const mm = { ...m, nextThinkAt: Math.min(m.nextThinkAt || now, now + 60_000), events: [...(m.events || []), { t: now, kind: 'folk', label, text: null }].slice(-400), ...(w === 'turtle' ? { shore: { ...(m.shore || {}), tracks: { at: now, until: end + 14 * H, a: r2(at.from - Math.atan2(life.PLACES.sands.z, life.PLACES.sands.x)), met: true, live: end } } } : {}) };
  return out({ ...sim, stray }, mm);
}
