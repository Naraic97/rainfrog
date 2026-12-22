// What his small programs can feel, and the ones he leaves running. The machine itself (lab.js) is sealed: it is handed plain facts and hands back plain words, and can reach nothing else.
import * as life from '../../docs/life.js';
import * as lab from './lab.js';
import { alight } from './fire.js';
import { feel } from './warmth.js';
import { soilAt } from './water.js';
import { heft } from './mechanics.js';
const n0 = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : 0; }, DAY = 6 * 3600_000;
export const MAX_RUNNING = 3, WRITE_GAP = DAY;
export function facts(sim, m, now, needs = sim.needs || {}) {
  const p = life.pose(sim, now), w = m.weather || sim.weather || {}, warm = feel({ ...sim, weather: w }, m, now), s = m.stream || {}, made = m.creations || [];
  return { belly: n0(needs.belly), rest: n0(needs.rest), social: n0(needs.social), curiosity: n0(needs.curiosity), comfort: n0(needs.comfort),
    hour: Math.floor(((now % DAY) / DAY) * 24), minute: Math.floor((((now % DAY) / DAY) * 1440) % 60), day: life.islandDay(now, m.born || '2026-12-18'), weather: Object.keys(w).length ? life.weatherSentence(w) : '', things: made.length,
    cold: n0(w.tempC, 1), skin: n0(warm.f, 1), wind: n0(w.windKmh), rain: n0(w.rainMm, 1), light: n0(life.daylight(now), 2), ground: n0(soilAt(m, p.x, p.z), 2), stream: s.on ? n0(s.level, 2) : 0,
    fire: (m.fires || []).some(alight), turning: made.filter((c) => c.turning > 0).length, pack: (m.pack || []).length, load: n0((m.pack || []).reduce((a, i) => a + heft(i), 0), 1), asleep: !!p.sleeping, x: n0(p.x, 1), z: n0(p.z, 1) };
}
// one run, and the page of the slate it leaves behind
export function runFile(file, island, now) {
  const res = lab.run(file.code, island, undefined, file.kept || null);
  return { ...file, out: res.out, error: res.error, dots: res.dots, notes: res.notes, kept: res.kept || null, every: res.error ? file.every || null : res.every || null, at: now, runs: (file.runs || 0) + 1, bad: res.error ? (file.bad || 0) + 1 : 0 };
}
// the ones that ask to be run again are, one at a time, for as long as they do not stop with an error three times running
export function slateStep(sim, m, now, keep = 400) {
  const files = (m.lab && m.lab.open && m.lab.files) || [], live = files.filter((f) => f.every && (f.bad || 0) < 3).slice(-MAX_RUNNING), due = live.filter((f) => now - f.at >= f.every * 60_000).sort((a, b) => a.at - b.at)[0];
  if (!due) return m; const f = runFile(due, facts(sim, m, now), now), news = f.out.join('\n') !== (due.out || []).join('\n') && f.out.length && now - (due.toldAt || 0) > WRITE_GAP; if (news) f.toldAt = now;
  return { ...m, lab: { ...m.lab, files: files.map((x) => (x === due ? f : x)) }, ...(news ? { events: [...m.events, { t: now, kind: 'make', label: `“${f.name}” ran by itself on the slate`, text: `It printed: ${f.out.slice(0, 3).join(' / ')}`.slice(0, 400) }].slice(-keep) } : {}) };
}
