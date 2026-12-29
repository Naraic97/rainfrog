// Snow that lies. It builds up while it falls in the cold, packs down, and goes again in warm air and rain. Whoever walks in it leaves marks, and new snow fills them.
// Depth is in the island's own measure (0.1 is over his feet). Nobody tells him what any of it is: he gets only what he would see and feel.
import * as life from '../../docs/life.js';
import { underBuilding, inWater } from '../../docs/terrain.js';
import { climate } from './climate.js';
import { keptOff } from './thatch.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, r6 = (v) => Math.round(v * 1e6) / 1e6, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const MOST = 0.32, SHOWS = 0.012, LIES = 0.04, DEEP = 0.12, FILLS = 0.07; // a white dusting, a white island, over his feet, and how much new snow it takes to fill a mark
const KEEP = { m: 320, q: 160 }, KEEP_EVENTS = 400;
const { snowing } = life;
// what `h` hours of this weather do to it. deep: how deep it lies, fallen: all that has ever come down (so that a mark knows how much has fallen since)
export function lay(s, w, h) {
  const t = Number.isFinite(w.tempC) ? w.tempC : 8, mm = Number(w.rainMm) || 0, down = snowing(w) ? Math.min(3, mm) * 0.022 * h : 0;
  const melt = (Math.max(0, t - 0.6) * 0.006 + (!snowing(w) && ['drizzle', 'rain', 'storm'].includes(w.kind) ? Math.min(4, mm) * 0.004 * Math.max(0, t) : 0)) * h;
  const deep = Math.min(MOST, Math.max(0, (s.deep || 0) * (1 - 0.008 * h) + down - melt)), k = Math.min(1, h * 1.2), soft = t > 0.4 ? 1 : 0;
  return { ...s, deep: deep < 0.0008 && !down ? 0 : deep, fallen: (s.fallen || 0) + down, wet: (s.wet || 0) + (soft - (s.wet || 0)) * k };
}
// the first time, and after a long gap, it is worked out from the weather there has been
function since(s, from, to, seed) { const STEP = H / 2; for (let t = from; t < to; t += STEP) s = lay(s, climate(t, seed), Math.min(STEP, to - t) / H); return s; }
// On the high peak it is some six degrees colder, so it comes there first and goes last. `top` is how deep it lies at the very top. It is kept by itself, and reaches further back
const UP = 6, chilled = (w) => { const t = (Number.isFinite(w.tempC) ? w.tempC : 8) - UP; return { ...w, tempC: t, kind: t <= 1 && ['drizzle', 'rain', 'storm'].includes(w.kind) ? 'snow' : w.kind }; };
const layTop = (deep, w, h) => lay({ deep }, chilled(w), h).deep;
function topOf(was, m, now) {
  if (was && Number.isFinite(was.top) && now - was.at <= H) return layTop(was.top, m.weather || climate(now), (now - was.at) / H);
  const STEP = H; let d = (was && was.top) || 0; for (let t = Math.max(now - 40 * 24 * H, was && Number.isFinite(was.top) ? was.at : 0); t < now; t += STEP) d = layTop(d, climate(t), Math.min(STEP, now - t) / H); return d;
}
export const lieAt = (m, p) => { const s = m.snow, k = life.upPeak(p); return !s ? 0 : k > 0.5 ? Math.max(s.deep, (s.top || 0) * Math.min(1, (k - 0.5) * 2.5)) : s.deep; };
export function snowStep(sim, m, now, keep = KEEP_EVENTS) {
  const was = m.snow, dt = was ? now - was.at : Infinity; if (dt <= 0) return m;
  let s = !was ? since({ deep: 0, fallen: 0, wet: 0 }, now - 3 * 24 * H, now) : dt > H ? since(was, Math.max(was.at, now - 6 * 24 * H), now) : lay(was, m.weather || climate(now), dt / H);
  if (s.deep < SHOWS) delete s.cleared;
  s = { ...s, deep: r6(s.deep), fallen: r6(s.fallen), wet: r6(s.wet), top: r6(topOf(was, m, now)), at: now };
  // what he sees of it changing, if he is out in it on the home island
  const p = life.pose(sim, now), sees = m.started && !p.sleeping && !life.ashore(p) && !life.atSail(sim) && !life.inHome(p), stage = s.deep >= DEEP ? 3 : s.deep >= LIES ? 2 : s.deep >= SHOWS ? 1 : 0, had = (was && was.seen) || 0; let events = m.events || [];
  if (sees && stage !== had) {
    // a little up and down round the edge of a stage is no news
    const firm = stage > had || s.deep < [0, SHOWS, LIES, DEEP][had] * 0.6, tell = (label, text) => { events = [...events, { t: now, kind: 'weather', label, text }].slice(-keep); };
    if (firm) { s.seen = stage;
      if (stage > had && stage === 1) tell('the ground was going white', null); else if (stage > had && stage === 2) tell('everything had gone white', 'The ground, the tops of the stones and the upper side of every branch.'); else if (stage === 3) tell('the white lay deeper than his feet', null);
      else if (stage < had && stage === 1) tell('the ground was showing through the white', null); else if (stage < had && stage === 0) tell('the last of the white was gone from the ground', null); } }
  return { ...m, snow: s, events };
}
// ---------- marks ----------
// [x, z, how much had fallen when it was made, when (whole seconds), 1 if it does not go on from the one before]
const holds = (x, z) => life.inland(x, z) > 1.9 && !inWater(x, z) && !underBuilding(x, z, 0.1) && !life.inHome({ x, z }) && !life.inShed({ x, z }) && !life.inCafe({ x, z }, 0);
function walked(list, at, from, to, fallen, step, gap) {
  let last = list.at(-1), broken = !last || from - last[3] * 1000 > gap; const out = [];
  for (let t = from; t <= to; t += step) { const p = at(t); if (!p || !holds(p.x, p.z)) { broken = true; continue; }
    const d = last ? Math.hypot(p.x - last[0], p.z - last[1]) : 9; if (d < 0.45) continue; last = [r2(p.x), r2(p.z), Math.round(fallen * 1e4) / 1e4, Math.round(t / 1000), ...(broken || d > 6 ? [1] : [])]; broken = false; out.push(last); }
  return out.length ? [...list, ...out] : list;
}
// once before he is moved on and once after, so that neither the end of one walk nor the start of the next is lost
export function marksStep(sim, m, now) {
  const s = m.snow; if (!s) return m; const M = m.marks || { m: [], q: [], at: now }; if (s.deep < SHOWS) return M.m.length || M.q.length || !m.marks ? { ...m, marks: { m: [], q: [], at: now } } : { ...m, marks: { ...M, at: now } };
  const act = sim.act, from = Math.max(M.at || now, now - 10 * 60_000, act ? act.start : now), to = Math.min(now, act ? act.end : now); let mine = M.m;
  if (act && to > from && !life.ashore(sim.pos)) mine = walked(mine, (t) => { const p = life.pose(sim, t); return p.sail || p.sleeping || ['swim', 'soak'].includes(p.mode) ? null : p; }, from, to, s.fallen, 400, 5000);
  const at = Math.max(M.at || now, Math.min(now, to));
  // Quill is always somewhere, by the clock
  const Q = sim.qctx || {}, qf = Math.max(M.qat || now, now - 10 * 60_000); let his = M.q; if (now - qf > 5000) his = walked(his, (t) => { const q = life.quillAt(t, sim.seed || 1337, { home: Q.home, doing: Q.doing }); return q.asleep || q.doing === 'guest' ? null : q; }, qf, now, s.fallen, 5000, 90_000);
  const left = (l, n) => { const k = l.filter((x) => s.fallen - x[2] < FILLS).slice(-n); return k.length === l.length ? l : k; };
  return { ...m, marks: { m: left(mine, KEEP.m), q: left(his, KEEP.q), at, qat: now - qf > 5000 || !M.qat ? now : M.qat } };
}
// ---------- what he sees and feels of it ----------
export function snowLines(sim, m, now) {
  const p = life.pose(sim, now), out = [], s = m.snow && { ...m.snow, deep: lieAt(m, p) }; if (!s || s.deep < SHOWS || p.sleeping || life.ashore(p) || life.atSail(sim) || life.inHome(p) || life.inShed(p) || life.inCafe(p, 0)) return out;
  const w = m.weather || {}, bare = keptOff(m, p) > 0.6;
  if (bare) return ['All round you the ground is white. Under here, where nothing comes through, it is bare and dark.'];
  out.push(s.deep >= DEEP ? 'The ground is gone. There is white over all of it, deeper than your feet, and it closes round your legs and touches your belly. Low things are only humps now.' : s.deep >= LIES ? 'The ground is white wherever you look, and so are the tops of the stones and the upper side of every branch.' : 'There is a thin white over the ground, and the grass still comes through it.');
  if (s.deep >= LIES && life.snowReliefAt(sim,p) > s.deep*.35) out.push('The snow under your feet is packed down here. The untouched snow beside it is deeper and harder going.');
  if (s.deep >= LIES) out.push(s.wet > 0.55 ? 'It is wet and heavy. What you press in your hand stays pressed, with your fingers in it, and water runs down your wrist.' : 'It is dry and light. It squeaks when you put your foot down, and what you pick up runs out between your fingers.');
  const M = m.marks || { m: [], q: [] }, fresh = (l) => l.filter((x) => now - x[3] * 1000 > 30_000 && Math.hypot(x[0] - p.x, x[1] - p.z) < 4), mine = fresh(M.m), his = fresh(M.q), fill = (l) => l.every((x) => s.fallen - x[2] > FILLS * 0.45);
  if (mine.length > 3) out.push(`${s.deep >= DEEP ? 'Where you have been there is a furrow as wide as your belly, with a row of holes down each side of it' : 'Where you have walked there is a row of marks on the ground, the size of your feet, one side and then the other'}${fill(mine) ? ', and their edges have gone soft and they are filling in' : ''}.`);
  if (his.length > 2) out.push(`There is another row of marks here that you did not make. They are narrow, with small scratches at the front of each${fill(his) ? ', and nearly filled in' : ''}. They go off toward ${toward(his)}.`);
  if (Number(w.tempC) > 1.5 && !snowing(w)) out.push('Everything drips. It is thinner than it was.');
  return out;
}
const toward = (l) => { const e = l.at(-1), P = Object.entries(life.PLACES).filter(([, q]) => !q.isle).map(([, q]) => [near(q, { x: e[0], z: e[1] }), q]).sort((a, b) => a[0] - b[0])[0]; return P[1].name; };
export const snowPublic = (m) => (m.snow ? { deep: Math.round(m.snow.deep * 1e4) / 1e4, top: Math.round((m.snow.top || 0) * 1e3) / 1e3, fallen: m.snow.fallen, wet: r2(m.snow.wet), at: m.snow.at } : null);
export const marksPublic = (m) => { const M = m.marks || {}; return { m: M.m || [], q: M.q || [] }; };

// One little patch at his feet, not a whole route cleared by saying it.
export const wantsClear = req => /^(?:to )?(?:clear|brush|sweep|scrap[e]?|push|shovel|dig)(?:ing|s)?\b[^.;]{0,60}\bsnow\b/i.test(String(req.intent||'')) && !/\b(?:fire|ember|tinder|not|never|if|might)\b/i.test(String(req.intent||''));
export function clearWork(m, sim, req, items, here, now) {
  if (!wantsClear(req)) return null;
  if (!holds(here.x,here.z) || !(m.snow?.deep>=LIES)) return {used:[],edit:{},made:[],got:false,fact:'There was no lying snow there to clear.'};
  const k=`${Math.floor(here.x/life.PATHS.cell)},${Math.floor(here.z/life.PATHS.cell)}`, fallen=m.snow.fallen||0, cleared={...(m.snow.cleared||{})};
  const old=cleared[k]; if (old && old.reduction-Math.max(0,fallen-old.fallen)>=m.snow.deep*.9) return {used:[],edit:{},made:[],got:false,fact:'The little patch was already clear.'};
  cleared[k]={reduction:m.snow.deep,fallen,at:now};
  return {used:[],edit:{},made:[],got:true,snowClear:{...m.snow,cleared:Object.fromEntries(Object.entries(cleared).filter(([,v])=>v.reduction-Math.max(0,fallen-v.fallen)>.003).sort((a,b)=>b[1].at-a[1].at).slice(0,life.PATHS.most))},fact:'He pushed the snow to either side of the patch where he stood. Bare ground showed under his feet.'};
}
