// The lives of caterpillars, butterflies and moths. Each is one animal with its own traits, from egg to wings, at the pace the real temperature allows. Butterflies
// need warmth; the moths of the cold months fly on winter nights. Two that meet leave eggs, and the young take after both.
// He is told only what can be seen. That the crawling thing and the flying thing are one is for him to work out.
import * as life from '../../docs/life.js';
import { underBuilding, nearWater } from '../../docs/terrain.js';
import { wingAt, awake } from '../../docs/flutter.js';
const H = 3600_000, r3 = (v) => Math.round(v * 1000) / 1000, frac = (v) => ((v % 1) + 1) % 1;
export function traits(rnd = Math.random, cold = false) {
  const h = rnd(), step = [0, 0.08, 0.33, 0.5, 0.58][Math.floor(rnd() * 5)], q = cold ? 0.4 : 1, dark = rnd() < 0.75;
  return { s: 1 + Math.floor(rnd() * 1e6), cold, c: [[r3(cold ? 0.05 + h * 0.1 : h), r3((0.5 + rnd() * 0.45) * q), r3(cold ? 0.45 + rnd() * 0.3 : 0.5 + rnd() * 0.3)], [r3(cold ? 0.04 + frac(h + step) * 0.12 : frac(h + step)), r3((0.5 + rnd() * 0.45) * q), r3(0.45 + rnd() * 0.35)], [r3(cold ? 0.06 + rnd() * 0.05 : rnd()), cold ? 0.2 : 0.3, r3(dark ? 0.1 + rnd() * 0.08 : 0.25)], [r3(0.08 + rnd() * 0.1), r3(rnd() * 0.7 * q), r3(0.82 + rnd() * 0.12)]], pat: Math.floor(rnd() * 5), wing: Math.floor(rnd() * 3), eyes: rnd() < 0.3, num: 2 + Math.floor(rnd() * 4), fat: r3(rnd()), edge: r3(rnd()), size: r3((cold ? 0.75 : 0.85) + rnd() * 0.45), wool: rnd() < (cold ? 0.5 : 0.25), bitter: rnd() < 0.35 };
}
// each trait comes from one parent or the other, and now and then from neither
export function young(a, b, rnd = Math.random) {
  const f = traits(rnd, a.cold), g = { s: f.s, cold: a.cold }, from = () => (rnd() < 0.08 ? f : rnd() < 0.5 ? a : b);
  for (const k of ['pat', 'wing', 'eyes', 'num', 'fat', 'edge', 'size', 'wool', 'bitter']) g[k] = from()[k];
  g.c = [0, 1, 2, 3].map((i) => { const c = from().c[i]; return [r3(frac(c[0] + (rnd() - 0.5) * 0.04)), r3(c[1]), r3(Math.max(0.06, Math.min(0.95, c[2] + (rnd() - 0.5) * 0.06)))]; }); return g;
}
const hue = ([h, s, l]) => (l > 0.86 && s < 0.5 ? 'white' : l < 0.2 ? 'black' : s < 0.14 ? 'grey' : h < 0.03 || h > 0.96 ? 'red' : h < 0.11 ? (s < 0.45 || l < 0.45 ? 'brown' : 'orange') : h < 0.18 ? (s < 0.4 ? 'buff' : 'yellow') : h < 0.42 ? 'green' : h < 0.54 ? 'blue-green' : h < 0.68 ? 'blue' : h < 0.8 ? 'purple' : 'pink');
export function look(b) {
  const g = b.g, a = hue(g.c[0]), c = hue(g.c[1]), two = a === c ? a : `${a} and ${c}`;
  if (b.stage === 'cat') return `a ${(b.grow || 0) < 0.35 ? 'very small ' : (b.grow || 0) > 0.8 ? 'fat ' : ''}${g.wool ? 'hairy' : 'smooth'} crawling thing, ${g.pat === 1 || g.pat === 4 ? `ringed ${two}` : g.pat === 2 ? `${a} with dark spots` : a}`;
  if (b.stage === 'pupa') return 'a hard little case hanging from a stem by a thread, quite still';
  if (b.stage === 'empty') return 'a thin dry case hanging from a stem, split down one side, with nothing in it';
  return `a ${g.size > 1.1 ? 'big ' : g.size < 0.85 ? 'small ' : ''}${g.cold ? 'soft furry' : 'thin bright'} flying thing with ${two} wings${g.eyes ? ' and a round eye painted on each' : g.pat === 1 ? ', banded' : g.pat === 2 ? ', spotted' : g.pat === 0 ? ', with dark lines like leaf veins' : ''}${g.wing === 1 ? ', and a little tail on each side' : ''}`;
}
const HOMES = ['berrybush', 'bugpatch', 'log', 'hill', 'wood', 'puddle', 'meadow'];
function home(rnd) { for (let i = 0; i < 30; i++) { const p = life.PLACES[HOMES[Math.floor(rnd() * HOMES.length)]], a = rnd() * 6.283, r = 1.6 + rnd() * 1.6, x = Math.round((p.x + Math.cos(a) * r) * 100) / 100, z = Math.round((p.z + Math.sin(a) * r) * 100) / 100; if (!underBuilding(x, z, 0.5) && !nearWater(x, z, 0.3) && !life.inHome({ x, z })) return { x, z }; } return null; }
const alike = (a, b) => hue(a.c[0]) === hue(b.c[0]) && hue(a.c[1]) === hue(b.c[1]);
const KEEP = 400, MAX = 9;
export function broodStep(sim, m, now, rnd = Math.random) {
  const w = m.weather || {}, t = Number.isFinite(w.tempC) ? w.tempC : 9, day = life.daylight(now), wet = ['rain', 'storm', 'snow'].includes(w.kind), dt = Math.min(3, (now - (m.broodAt || now)) / H);
  let list = m.brood || [], n = m.broodN || 1, events = m.events || [], needs = sim.needs, saw = m.sawWing || null, bitter = m.bitter || []; const fresh = [], made = (stage, g, at, extra = {}) => { const o = { id: `b${n}`, n, stage, g, at: now, grow: 0, ...at, ...extra }; n += 1; return o; };
  const say = (label, text, kind = 'found') => { events = [...events, { t: now, kind, label, text }].slice(-KEEP); };
  list = list.flatMap((b) => {
    const age = (now - b.at) / H;
    if (b.stage === 'egg') return age > (t >= 4 ? 30 : 60) ? [{ ...b, stage: 'cat', at: now, grow: 0.05 }] : [b];
    if (b.stage === 'cat') { const grow = Math.min(1, b.grow + (dt / 44) * Math.max(0, Math.min(1.3, (t - 1) / 12))); return grow >= 1 ? [{ ...b, stage: 'pupa', grow: 1, at: now }] : [{ ...b, grow }]; }
    if (b.stage === 'pupa') { const ready = age > 30 && !wet && (b.g.cold ? t >= 0 && t <= 13 && day < 0.4 : t >= 11 && day > 0.5); return ready ? [{ ...b, stage: 'adult', at: now, until: now + (60 + rnd() * 60) * H, seen: null }, { ...b, id: `${b.id}e`, stage: 'empty', at: now, seen: null }] : [b]; }
    if (b.stage === 'empty') return age < 60 ? [b] : [];
    if (now > b.until || (t < -3 && !b.g.cold)) return [];
    // two of a kind on the wing at once: eggs, one time each
    const o = !b.laid && age > 8 && list.find((x) => x.stage === 'adult' && x.id !== b.id && x.g.cold === b.g.cold);
    if (o && list.length + fresh.length < MAX) { const at = home(rnd); if (at) fresh.push(made('egg', young(b.g, o.g, rnd), at)); return [{ ...b, laid: true }]; }
    return [b];
  });
  list = [...list, ...fresh];
  // now and then one comes over from somewhere else
  const alive = list.filter((b) => b.stage !== 'empty').length;
  if (alive < 5 && rnd() < dt * (alive < 2 ? 0.5 : 0.06) || !m.broodAt) { const at = home(rnd), cold = t < 9 ? rnd() < 0.85 : rnd() < 0.15; if (at) { const u = rnd(), fly = cold ? t >= 0 : t >= 11; list = [...list, u < 0.4 && fly ? made('adult', traits(rnd, cold), at, { until: now + 70 * H }) : made('cat', traits(rnd, cold), at, { grow: r3(0.2 + rnd() * 0.6) })]; } }
  // what he can see from where he is, and what his mouth does about it
  const p = life.pose(sim, now);
  if (!p.sleeping && !life.inHome(p)) for (const b of list) {
    const up = b.stage === 'adult' && awake(b, day), at = b.stage === 'adult' ? wingAt(b, now, up) : b, d = Math.hypot(at.x - p.x, at.z - p.z);
    if (b.stage === 'egg' || d > (up ? 4 : 2.4)) continue;
    if (b.seen !== b.stage) { const known = b.seen, words = look(b); list = list.map((x) => (x === b ? { ...b, seen: b.stage } : x));
      say(`${b.stage === 'adult' ? (up ? 'watched' : 'found') : 'found'} ${words}${b.stage === 'adult' ? (up ? ' go by' : ', asleep with its wings folded') : ''}`, b.stage === 'pupa' && known === 'cat' ? `It is on the same stem where ${look({ ...b, stage: 'cat', grow: 0.6 })} was feeding.` : b.stage === 'empty' ? 'Whatever was in it has gone.' : b.stage === 'cat' ? 'It was eating a leaf from the edge in, and there was not much leaf left.' : null);
      saw = { words, stage: b.stage, same: b.stage === 'pupa' && known === 'cat', at: now }; break; }
    if (b.stage === 'cat' && (sim.needs || {}).belly < 70 && /feed|forage|comb|rootle/.test(String(p.mode)) && !bitter.some((g) => alike(g, b.g)) && rnd() < 0.05) {
      if (b.g.bitter) { bitter = [...bitter, b.g].slice(-8); say(`snapped up ${look(b)} and spat it straight out again`, 'Bitter, right to the back of the tongue. It walked off.'); }
      else { list = list.filter((x) => x !== b); needs = { ...needs, belly: Math.min(100, needs.belly + 5 + b.grow * 9) }; say(`ate ${look(b)}`, 'Soft, and full of leaf.'); } break; }
  }
  return { sim: needs === sim.needs ? sim : { ...sim, needs }, m: { ...m, brood: list, broodN: n, broodAt: now, events, sawWing: saw, bitter } };
}
export function wingLines(m, now) {
  const s = m.sawWing, out = [], b = (m.bitter || []).slice(-3);
  if (s && now - s.at < 90 * 60_000) out.push(`Not long ago you saw ${s.words}.${s.same ? ' It is on the very stem where the crawling thing had been eating.' : ''} Nobody has told you what it is or what it does.`);
  if (b.length) out.push(`Crawling things that tasted foul: ${b.map((g) => `${hue(g.c[0])} and ${hue(g.c[1])}`).join('; ')}.`);
  return out;
}
export const broodPublic = (m) => (m.brood || []).map(({ id, n, stage, g, at, grow, x, z }) => ({ id, n, stage, g, at, grow: r3(grow || 0), x, z }));
