// Somebody besides Quill. A creature that has got to know him comes by of its own accord now and then, on top of the times when chance brings it: seldom at first, and
// oftener the better it knows him. It comes over to where he is, and once it is used to him it keeps by him. Nobody tells him that it will, and it never comes in the middle of
// a visit from somebody else. While it is here it is sim.stray, so the page, the talk and the greeting all find it where they find the crab (stray.js).
import { K } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
import { owlAt } from '../../docs/owl.js';
import { here as heronHere } from './heron.js';
import { FOLK } from './folk.js';
const MIN = 60_000, H = 3600_000, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100;
export const FAMILIAR = 25, EASY = 50, OLD = 78; // the same steps as knows() in folk.js
// when each of them is about. The toad likes the wet and the dark, and the mouse any time that is dry and has no owl in it
export const FRIENDS = {
  toad: { likes: (c) => c.wet || c.light < 0.5, came: 'came up out of the wet leaves', back: 'came plodding back, straight over to where he was', when: 'It mostly comes in the wet, or when it is getting dark.' },
  mouse: { likes: (c) => !c.wet && !c.owl, came: 'came out from under a root', back: 'came running back, straight over to where he was', when: 'It never comes when it is raining.' },
};
export const APART = 5 * H; // two such calls are never closer together than this: he has things of his own to be getting on with
export const gapOf = (bond) => (bond < 8 ? Infinity : bond < FAMILIAR ? 22 * H : bond < EASY ? 20 * H : bond < OLD ? 16 * H : 12 * H);
const bondOf = (m, k) => ((m.folk || {})[k] || {}).bond || 0;
// open ground near him, with nothing standing on it
export function nearHim(p, rnd = Math.random, from = 1.7, to = 3.2) {
  for (let i = 0; i < 60; i++) { const a = rnd() * 6.283, r = from + rnd() * (to - from + i * 0.05), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, c = life.clearSpot({ x, z }); if (life.openGround(x, z) && d2(c, { x, z }) < 0.05) return { x: r2(x), z: r2(z) }; }
  return null;
}
const freeFor = (from, to, seed) => { for (let t = from; t <= to; t += 4 * MIN) if (life.visitorAt(t, seed)) return false; return !life.visitorAt(to, seed); };
export function friendStep(sim0, m, now, rnd = Math.random) {
  const bonds = Object.fromEntries(Object.entries(m.folk || {}).filter(([, r]) => r.bond >= 1).map(([k, r]) => [k, Math.round(r.bond)])); // how he goes up to them depends on it (life.js)
  const sim = JSON.stringify(bonds) === JSON.stringify(sim0.bonds || {}) ? sim0 : { ...sim0, bonds }, seed = sim.seed || 1337, p = life.pose(sim, now), S = sim.stray;
  if (S) { // one that is used to him goes along when he goes off somewhere
    const d = d2(S, p); if (!S.friend || now >= S.end || bondOf(m, S.kind) < FAMILIAR || p.sleeping || p.mode === 'walk' || p.use === 'greet' || life.ashore(p) || d < 4.5 || d > 16) return { sim, m };
    const k = Math.min(1, 5 / d), at = nearHim(k < 1 ? { x: S.x + (p.x - S.x) * k, z: S.z + (p.z - S.z) * k } : p, rnd, k < 1 ? 0.2 : 1.6, k < 1 ? 1.5 : 3); return at && d2(at, p) < d ? { sim: { ...sim, stray: { ...S, ...at } }, m } : { sim, m };
  }
  if (!m.started || p.sleeping || p.mode === 'walk' || life.ashore(p) || life.atSail(sim) || Math.hypot(p.x, p.z) > 15 * K || heronHere(m, now) || ['storm', 'snow'].includes((m.weather || {}).kind) || now - ((m.friends || {}).last || 0) < APART) return { sim, m };
  const c = { wet: ['rain', 'drizzle'].includes((m.weather || {}).kind), light: life.daylight(now), owl: !!owlAt(now, seed, m.trees || {}) }, indoors = life.inHome(p) || life.inCafe(p, 0);
  const can = Object.keys(FRIENDS).filter((k) => { const r = (m.folk || {})[k]; return r && r.visits && now - (r.last || 0) >= gapOf(r.bond || 0) && FRIENDS[k].likes(c) && (!indoors || r.bond >= FAMILIAR); });
  if (!can.length || rnd() > 0.03) return { sim, m };
  const kind = can.sort((a, b) => m.folk[a].last - m.folk[b].last)[0], end = now + (35 + rnd() * 20) * MIN; if (!freeFor(now, end, seed)) return { sim, m };
  const at = nearHim(p, rnd); if (!at) return { sim, m }; const F = FRIENDS[kind];
  return { sim: { ...sim, stray: { id: `fr${Math.floor(now / MIN)}`, kind, friend: true, ...at, start: now, end } }, m: { ...m, friends: { ...(m.friends || {}), last: now }, nextThinkAt: Math.min(m.nextThinkAt || now, now + MIN), events: [...(m.events || []), { t: now, kind: 'folk', label: `${FOLK[kind].name} ${bondOf(m, kind) >= FAMILIAR ? F.back : `${F.came}, not far off`}`, text: null }].slice(-400) } };
}
// when he would like some company and there is nobody: the ones he knows, and how long it is since he saw them. Only what he has seen for himself
export function missedLines(sim, m, now) {
  if (((sim.needs || {}).social ?? 60) >= 38 || life.callerAt(sim, now) || life.ashore(sim.pos)) return [];
  const known = Object.keys(FRIENDS).filter((k) => bondOf(m, k) >= FAMILIAR && now - (m.folk[k].last || 0) > 3 * H).sort((a, b) => bondOf(m, b) - bondOf(m, a)); if (!known.length) return [];
  const ago = (t) => { const h = (now - t) / H; return h < 9 ? 'some hours ago' : h < 30 ? 'a good while ago' : 'days ago'; };
  return known.map((k) => `You know ${FOLK[k].name}, and it knows you. You last saw it ${ago(m.folk[k].last)}. ${FRIENDS[k].when}`);
}
