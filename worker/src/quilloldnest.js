// The nest under the hedge, after Quill has gone to live somewhere else. He comes back for a few mouthfuls of dry leaves and for the things he likes best, a load at a time.
// What he does not want he leaves lying where it is, for whoever comes by. The nest itself falls in, flattens and blows about, and in a week or two there is nothing of it.
import * as life from '../../docs/life.js';
import { STANDING } from '../../docs/standing.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100;
const LEAF_LOADS = 3, BEST = 3, BETWEEN = 3.5 * H, DAYS = 14;
export const livesOut = (q) => !!(life.quillLives(q) || {}).own;
// the things he keeps lie in a row by his nest
const clear = (p) => !STANDING.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r - 0.6); // not in the middle of a bush
const rowSpot = (den, i) => { const a = Math.atan2(-den.x, -den.z) + 0.75 + i * 0.3; return { x: r2(den.x + Math.sin(a) * 1.55), z: r2(den.z + Math.cos(a) * 1.55) }; };
export function rowOf(den, i) { let n = -1; for (let k = 0; k < 15; k++) { const p = rowSpot(den, k); if (clear(p) && ++n === i) return p; } return rowSpot(den, i); }
// what the camp was built with is in the camp now, and is not lying at home as well
const words = (n) => String(n || '').toLowerCase().replace(/\b(?:for|to|with|from)\b.*$/, '').split(/[^a-z]+/).filter((w) => w.length > 2 && !/^(?:the|and|sheet|piece|some|few|thin|flat|neat)$/.test(w));
const says = (t, name) => { const w = words(name); return w.length > 1 && w.every((x) => new RegExp(`\\b${x.replace(/s$/, '')}s?\\b`, 'i').test(t)); };
export const spent = (q) => { const t = ((q.camp || {}).built || []).map((b) => `${b.use}. ${b.how || ''}`), left = (q.things || []).filter((x) => !t.some((s) => says(s, x.name))); return left.length === (q.things || []).length ? q : { ...q, things: left }; };
// the day he moves: what he means to come back for, and what he leaves. Gives { q, left }
export function leaving(q0, now, den) {
  const lay = (q0.things || []).slice(-7).map((t, i) => ({ ...t, ...rowOf(den, i) })), q = spent({ ...q0, things: lay }), all = q.things, mind = [q.plan && q.plan.text, ...(q.thoughts || []).slice(-6).map((t) => t.text)].filter(Boolean).join(' ');
  const best = all.slice().sort((a, b) => (says(mind, b.name) - says(mind, a.name)) || (!!b.made - !!a.made) || (b.at || 0) - (a.at || 0)).slice(0, BEST), leaves = Math.min(LEAF_LOADS, Math.max(0, (q.den || 1) - 1)), loads = [];
  for (let i = 0; i < Math.max(leaves, best.length); i++) { if (i < leaves) loads.push('leaves'); if (i < best.length) loads.push('thing'); }
  return { q: { ...q, things: all.filter((t) => best.includes(t)).map((t) => ({ ...t, old: true })), nest: { at: now, wear: 0, loads } }, left: all.filter((t) => !best.includes(t)) };
}
// what he left is only there, like anything else that lies about, and it does not go by itself
export function leave(m, left, now) {
  if (!left || !left.length) return m; const n = (m.hap && m.hap.n) || 1;
  const lying = left.map((t, i) => ({ id: `w${n + i}`, of: `quill${n + i}`, name: t.name, note: t.note || '', at: now, uses: 0, goneAt: now + 3650 * 24 * H, src: { by: 'quill', at: now }, ...(t.model ? { model: t.model } : {}), x: t.x, z: t.z, y: 0, place: 'radio' }));
  return { ...m, ...(m.hap ? { hap: { ...m.hap, n: n + left.length } } : {}), lying: [...(m.lying || []), ...lying] };
}
// is there a load to go back for just now?
const olds = (q) => (q.things || []).filter((t) => t.old);
export const loadDue = (q, now) => livesOut(q) && !!q.nest && q.nest.loads.length > 0 && now - (q.nest.loadAt || q.nest.at) > BETWEEN && (q.nest.loads[0] === 'leaves' ? (q.nest.wear || 0) < 0.8 : true);
export const nextLoad = (q, den) => { const t = q.nest && q.nest.loads[0] === 'thing' ? olds(q)[0] : null; return t ? { load: 'thing', thing: { name: t.name, note: t.note, ...(t.model ? { model: t.model } : {}) }, from: { x: t.x, z: t.z } } : { load: 'leaves', from: { x: r2(den.x + 0.7), z: r2(den.z - 0.5) } }; };
export function carried(q, o, now) {
  const nest = { ...q.nest, loads: q.nest.loads.slice(1), loadAt: now };
  if (o.load === 'thing') return { q: { ...q, nest, things: (q.things || []).map((t) => { if (!t.old || t.name !== o.thing.name) return t; const { old, x, z, ...rest } = t; return rest; }) }, came: `Went back to the old nest for ${o.thing.name} and carried it all the way out. It lies by the new one now, where he can smell it.` };
  return { q: { ...q, nest, den: Math.max(1, (q.den || 1) - 1), camp: { ...q.camp, den: Math.min(6, (q.camp.den || 1) + 1) } }, came: 'Went back to the old nest, pulled out as many dry leaves as he could hold and carried them all the way out. The old one has a dent in it now, and the new one is thicker.' };
}
// wind takes it apart and wet flattens it: about two weeks if it is still and dry, and one if it is not
export function nestStep(m, now) {
  const q = m.quill, N = q && q.nest; if (!N || N.gone || !livesOut(q)) return m; const dt = now - (N.stepAt || N.at); if (dt < H) return m;
  const w = m.weather || {}, wind = Number(w.windKmh) || 0, wet = ['rain', 'drizzle', 'storm', 'snow'].includes(w.kind), k = (wind >= 38 ? 2.6 : wind >= 24 ? 1.7 : 1) * (wet ? 1.5 : 1), wear = Math.min(1, (N.wear || 0) + (Math.min(dt, 24 * H) / (DAYS * 24 * H)) * k);
  return { ...m, quill: { ...q, nest: { ...N, stepAt: now, wear: Math.round(wear * 1e4) / 1e4, ...(wear >= 1 ? { gone: now, loads: N.loads.filter((l) => l !== 'leaves') } : {}) } } };
}
export const nestPublic = (q) => (q.nest && livesOut(q) ? { nest: { wear: Math.round((q.nest.wear || 0) * 20) / 20, gone: !!q.nest.gone } } : {});
