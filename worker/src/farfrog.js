// Somebody lives on the far side of the sea who is made as he is. It keeps to its own land and he to his, unless he goes. Nobody tells him that it is there. What there is to
// go by is a sound: on a rare still night three short bright notes come over the water, and he can hear for himself that they are like his own. What made them he is never told.
// Over there it lives in a hole under the tall canes, sleeps most of the day in the ground, and comes out when it is dim or wet, or when it hears somebody about. While it is
// out by him it is sim.stray, so the page, the talk and the greeting find it where they find the crab (stray.js). It has never met another one either, and has no answers.
import * as life from '../../docs/life.js';
import { openIsle, FAR_HOLE } from '../../docs/terrain.js';
import { atSea } from './salt.js';
const H = 3600_000, MIN = 60_000, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100;
export const CALL_GAP = 60 * H, ANSWER_GAP = 24 * H, FAMILIAR = 25;
const say = (m, now, kind, label, text) => ({ ...m, events: [...(m.events || []), { t: now, kind, label, text }].slice(-400) }), soon = (m, now) => Math.min(m.nextThinkAt || now, now + MIN);
const far = (m) => m.far || {}, own = (m) => m.voice === 'rainfrog';
export const met = (m) => !!far(m).met;
// a night on which something small can be heard a very long way off
export const still = (w, now) => !!w && life.daylight(now) < 0.4 && (Number(w.windKmh) || 0) < 14 && !(life.weatherInfo(w) || {}).wet && !['storm', 'snow', 'hail', 'sleet'].includes(w.kind);
const NOTES = 'a short bright chirp, in a little group of three';
const LIKE = (m) => (own(m) ? 'It was the same sound that comes out of him when he calls. He had not called.' : 'It was very like the sound that he makes himself. He had not made it.');
// the question that has been at him: what he has heard gives it somewhere to go, and meeting it lets go of it
const HEARD = 'something out past the sea that calls the way you call, and you do not know what it is';
const turned = (m) => (m.nerves ? { ...m, nerves: { ...m.nerves, jolts: (m.nerves.jolts || []).map((j) => (j.id === 'big:only' ? { ...j, w: r2(j.w * 0.5), what: HEARD } : j)) } } : m);
const settled = (m) => (m.nerves ? { ...m, nerves: { ...m.nerves, jolts: (m.nerves.jolts || []).filter((j) => j.id !== 'big:only').map((j) => (['big', 'own'].includes(j.kind) ? { ...j, w: r2(j.w * 0.3) } : j)) } } : m);
const noted = (m, now, text) => { const O = m.oversea || {}, k = (O.marks || []).filter((x) => x.how !== 'call'); return { ...m, oversea: { ...O, marks: [...k, { how: 'call', text, at: now }].slice(-12) } }; };

function callStep(sim, m, p, now, rnd) {
  const F = far(m), w = sim.weather || m.weather; if (!m.started || p.sleeping || !still(w, now)) return m;
  const shore = atSea(p), done = (label, text, note, o) => { const x = { ...say(m, now, 'farcall', label, text), far: { ...F, heard: (F.heard || 0) + 1, calledAt: now, ...o }, nextThinkAt: soon(m, now) }; return met(m) ? x : turned(noted(x, now, note)); };
  // he has called out, down by the sea in the dark
  if (shore && p.text && p.text !== F.said) {
    if (now - (F.answeredAt || 0) < ANSWER_GAP || rnd() >= 0.35) return { ...m, far: { ...F, said: p.text } };
    return done('called out by the sea in the dark, and a long while after, very faint, something out there called back', met(m) ? `${NOTES[0].toUpperCase()}${NOTES.slice(1)}. He knew who that was.` : `${NOTES[0].toUpperCase()}${NOTES.slice(1)}, from a very long way out. ${own(m) ? 'It was the same sound that comes out of him.' : 'It was very like the sound that he makes himself.'} He called again, and there was only the water.`, 'in the dark by the shore he called, and from far out over the sea the same call came back', { said: p.text, answeredAt: now });
  }
  if (now - (F.calledAt || 0) < CALL_GAP || rnd() >= (shore ? 0.12 : 0.02)) return m;
  const where = shore ? 'from far out, where there is only water,' : 'when everything else had gone quiet, very faint, from the side where the sun comes up,';
  return done(`heard ${where} ${NOTES}`, met(m) ? 'He knew who that was. It is a long way for so small a sound.' : `${LIKE(m)} He listened for a long time and it did not come again.`, `one still night ${NOTES} came from ${shore ? 'far out over the sea' : 'the side where the sun comes up, where the sea is'}, and it was like his own call, and he had not made it`, {});
}
// clear ground near him over there
export function byHim(p, rnd = Math.random, from = 2.4, to = 3.8) { for (let i = 0; i < 80; i++) { const a = rnd() * 6.283, r = from + rnd() * (to - from + i * 0.04), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (openIsle(x, z)) return { x: r2(x), z: r2(z) }; } return null; }
export function farStep(sim, m, now, rnd = Math.random) {
  const p = life.pose(sim, now), S = sim.stray, here = life.ashore(p) && !life.atSail(sim), F = far(m), bond = ((m.folk || {}).stranger || {}).bond || 0;
  if (S && S.isle) {
    if (!here) return { sim: { ...sim, stray: null }, m }; // he has gone, and it has not
    const d = d2(S, p); if (now >= S.end || bond < FAMILIAR || p.sleeping || p.mode === 'walk' || p.use === 'greet' || d < 4.5) return { sim, m };
    const at = byHim(p, rnd); return at ? { sim: { ...sim, stray: { ...S, ...at } }, m } : { sim, m }; // once it is used to him it keeps by him
  }
  if (!here) return life.atSail(sim) ? { sim, m } : { sim, m: callStep(sim, m, p, now, rnd) };
  const by = d2(p, FAR_HOLE) < 4.5; if (by && !F.hole && !p.sleeping) return { sim, m: { ...say(m, now, 'found', 'found a round hole in the soft earth at the foot of the tall canes', 'It was just as wide as he is. The earth had been thrown out behind, a little at a time, the way it goes when he digs with his back feet. He put his nose in, and the air that came up was warm.'), far: { ...F, hole: now }, nextThinkAt: soon(m, now) } };
  const L = (m.oversea || {}).landed || now, w = sim.weather || {}; if (S || p.sleeping || p.mode === 'walk' || w.kind === 'storm' || now - L < 25 * MIN) return { sim, m };
  const dim = life.daylight(now) < 0.5 || ['rain', 'drizzle'].includes(w.kind), first = !F.met, gap = bond >= 50 ? 2 * H : bond >= FAMILIAR ? 3 * H : 4 * H; if (!first && now - (F.last || 0) < gap) return { sim, m };
  if (rnd() >= (dim || by ? 0.08 : 0.012)) return { sim, m }; const at = byHim(p, rnd); if (!at) return { sim, m };
  const stray = { id: `far${Math.floor(now / MIN)}`, kind: 'stranger', isle: true, ...at, start: now, end: now + (45 + rnd() * 20) * MIN }, out = { ...m, far: { ...F, met: F.met || now, last: now }, nextThinkAt: soon(m, now) };
  return { sim: { ...sim, stray }, m: first
    ? settled(say(out, now, 'found', 'came face to face with somebody made as he is', 'It was round, and its legs were short, and its mouth went down at the ends. Until now he had only seen that shape in still water. But the colours were not his: it was dark, with a pale mark over the brow, and when he moved it did not move. Then it called, a short bright chirp, in a little group of three.'))
    : say(out, now, 'folk', bond >= FAMILIAR ? 'the round one with the pale brow came over the black stones, straight to where he was' : 'the round one with the pale brow came out from among the stones, not far from him', null) };
}
