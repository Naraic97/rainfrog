// A mountain hare that is up on the high peak some days and most days not. Nobody is told of it, it keeps to no hours, and it is there or not by chance alone: he may come across it sitting on
// the path, or only its marks in the snow, or a wisp of fur that it left on a stone, or go up a dozen times and never know. It does not come to call, and it does not wait for him.
import * as life from '../../docs/life.js';
import { lieAt } from './snow.js';
import { folkStep } from './folk.js';
const H = 3600_000, MIN = 60_000, DAY = 24 * H, r2 = (v) => Math.round(v * 100) / 100, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// seen: for each time he is up there. gap: never twice in as many days. marks: for each time, when there is snow for them. fur: for each day that goes by. Shedding its coat it leaves twice as much
export const CHANCE = { seen: 0.1, gap: 5, marks: 0.25, fur: 0.02 };
const month = (now) => new Date(now).getUTCMonth();
// white from December to March. It turns brown in April and May, and white again in October and November
export const coatOf = (now) => ([11, 0, 1, 2].includes(month(now)) ? 'white' : [3, 4, 9, 10].includes(month(now)) ? 'patched' : 'brown');
export const shedding = (now) => [3, 4, 9, 10].includes(month(now));
const loses = (now) => ([11, 0, 1, 2, 3, 4].includes(month(now)) ? 'white' : 'brown'); // what falls is the coat it had
const say = (m, now, label, text = null) => ({ ...m, nextThinkAt: Math.min(m.nextThinkAt || now, now + 60_000), events: [...(m.events || []), { t: now, kind: 'folk', label, text }].slice(-400) });
const wisp = (color) => ({ v: 1, parts: Array.from({ length: 7 }, (_, i) => ({ shape: 'sphere', size: [0.05, 0.03, 0.15 - 0.01 * i], pos: [Math.cos(i * 2.4) * 0.045, 0.025 + 0.007 * i, Math.sin(i * 2.4) * 0.045], rot: [0, i * 0.8, 0.2], color: i % 3 ? color : color === '#f1efe9' ? '#dcd8cf' : '#a58a68' })) });
export function hareStep(sim, m, now, rnd = Math.random) {
  let R = m.hare || { day: 0, last: 0 }; const day = Math.floor(now / DAY), w = m.weather || sim.weather || {}, p = life.pose(sim, now), k = life.ashore(p) || life.atSail(sim) ? 0 : life.upPeak(p), out = () => ({ sim, m: R === m.hare ? m : { ...m, hare: R } });
  // the fur. It lies where it caught until he comes by or the wind has it
  if (R.day !== day) { R = { ...R, day }; const mine = (m.lying || []).filter((l) => l.of === 'harefur');
    if (m.hap && !mine.length && (m.lying || []).length < 9 && !['storm'].includes(w.kind) && rnd() < CHANCE.fur * (shedding(now) ? 2 : 1)) {
      const q = life.PEAK_WAY[25 + Math.floor(rnd() * 105)], c = loses(now), up = d2(q, life.PEAK) || 1, x = r2(q.x + (life.PEAK.x - q.x) / up * 0.42), z = r2(q.z + (life.PEAK.z - q.z) / up * 0.42);
      if (d2({ x, z }, p) > 6) m = { ...m, hap: { ...m.hap, n: m.hap.n + 1 }, lying: [...(m.lying || []), { id: `w${m.hap.n}`, of: 'harefur', name: `a wisp of ${c} fur`, note: `Caught on the edge of a stone. Soft, ${c === 'white' ? 'white all the way down' : 'brown at the tips and grey further in'}, and so light that breathing on it moves it.`, traits: ['soft', 'light', 'fibrous'], bulk: 0.15, at: now, uses: 0, goneAt: now + (3 + rnd() * 5) * DAY, model: wisp(c === 'white' ? '#f1efe9' : '#8d7355'), x, z, y: 0, place: 'peak' }] };
    } }
  if ((Number(w.windKmh) || 0) > 38 && (m.lying || []).some((l) => l.of === 'harefur')) m = { ...m, lying: m.lying.filter((l) => l.of !== 'harefur') };
  // it is sitting there. Somebody who comes hurrying up to it sees the back of it
  const S = sim.stray; if (S && S.kind === 'hare') {
    if (!S.fled && d2(p, S) < 3 && p.mode === 'walk') { sim = { ...sim, stray: { ...S, fled: now, end: Math.min(S.end, now + 12_000) } }; m = say(m, now, 'the hare was off up the path before he had taken another step', null); }
    return out();
  }
  if (k <= 0.12) { if (R.up && now - R.up > 10 * MIN) R = { ...R, up: 0, tracks: null }; return out(); }
  // once for each time that he goes up
  if (R.up) {
    if (!R.looked && k > 0.66 && p.mode !== 'walk' && !p.sleeping && !life.underRoof(p) && life.daylight(now) > 0.3) { R = { ...R, looked: true };
      if (lieAt(m, p) > 0.03 && rnd() < CHANCE.marks) { R = { ...R, tracks: { k: Math.max(8, Math.min(128, life.onWay(p).k + 3)), at: now } }; m = say(m, now, 'came across marks in the snow on the mountain that were not his', 'Two long ones side by side in front, and two small ones one behind the other, and then a gap longer than he is, and the same again.'); } }
    if (!R.rolled && p.mode !== 'walk' && !p.sleeping && k > 0.25) { R = { ...R, rolled: true };
    const lit = life.daylight(now) > 0.3, me = life.onWay(p).k, ahead = me + (me > 118 ? -14 : 11), q = life.PEAK_WAY[Math.max(8, Math.min(146, ahead))];
    if (lit && !p.sleeping && w.kind !== 'storm' && !life.underRoof(p) && !sim.stray && !life.visitorAt(now, sim.seed || 1337) && now - (R.last || 0) > CHANCE.gap * DAY && rnd() < CHANCE.seen) {
      const met = ((m.folk || {}).hare || {}).visits > 0, c = coatOf(now); R = { ...R, last: now };
      sim = { ...sim, stray: { id: `hare${Math.floor(now / MIN)}`, kind: 'hare', odd: true, coat: c, x: r2(q.x), z: r2(q.z), start: now - 9000, end: now + (4 + rnd() * 7) * MIN } };
      m = say(m, now, met ? 'the hare was sitting on the path ahead of him again, quite still' : `what he had taken for a ${c === 'brown' ? 'brown' : 'white'} stone on the path had two long ears, and was looking at him`, null);
    } }
    return out(); }
  R = { ...R, up: now, rolled: false, looked: false }; return out();
}
export const hareAbout = (sim, now) => { const w = life.strayAt(sim, now); return w && w.kind === 'hare' ? w : null; };
export function hareLines(sim, m, now) {
  const p = life.pose(sim, now), h = hareAbout(sim, now), out = []; if (p.sleeping || life.upPeak(p) < 0.05) return out; const R = m.hare || {}, met = ((m.folk || {}).hare || {}).visits > 1;
  if (h && d2(h, p) < 11) out.push(`${met ? 'The hare is' : 'Somebody with two long ears, black at the tips, is'} sitting on the path a little way from you, ${h.coat === 'white' ? 'as white as the snow' : h.coat === 'brown' ? 'the same brown as the stones' : 'half white and half brown'}, and has not moved. Only its nose goes.`);
  else if (R.tracks && now - R.tracks.at < 40 * MIN && lieAt(m, p) > 0.02) out.push('There are marks in the snow on the path here that you did not make: two long ones side by side, then two small ones, then nothing for longer than you are, and then the same again. They go on along the path.');
  return out;
}
export const harePublic = (m, now) => { const T = (m.hare || {}).tracks; return T && now - T.at < 3 * H && ((m.snow || {}).top || 0) > 0.02 ? { tracks: { k: T.k } } : null; };
