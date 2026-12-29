// What he has in his head in full, and what he only knows is there. Everything keeps its name every time, so he can reach for any of it. The long telling of a book, a far place, a page or the radio
// comes when he is there, on his way there, or has it on his mind (his last two thoughts, a new note, his plan, what he wants, what he has taken on). Worked out from words and distances; nothing is asked.
import * as life from '../../docs/life.js';
import { stems, cueOf } from './remember.js';
const H = 3600_000, NEAR = 11;
// without a mind (null) all is told in full, as it was
export function toMind(sim, m, now, wants = []) {
  const cue = cueOf(sim, { ...m, pack: [] }, wants), said = cueOf(sim, { ...m, pack: [] }), at = life.pose(sim, now);
  const going = [...(sim.queue || []), (sim.act && sim.act.intent) || null, m.pendingTry && { place: m.pendingTry.place }].filter(Boolean).map((q) => String(q.place || q.at || q.to || '').toLowerCase());
  const hits = (text, of = cue) => { let n = 0; for (const w of stems(text)) if (of.has(w)) n++; return n; };
  const by = (id, r = NEAR) => { const p = life.PLACES[id]; return !!p && Math.hypot(p.x - at.x, p.z - at.z) < r; };
  return { cue, hits, by, said: (text) => hits(text, said), at: (id, r) => by(id, r) || going.some((g) => g === id) };
}
const gist = (s) => { const t = String(s || '').split(/[,;:]/)[0].trim(); return t.length >= 12 ? t : String(s || ''); };

// the places he has found: those that matter now as they look, the rest by name and the first thing one sees of them
export function placeLooks(ids, mind) {
  const P = life.PLACES; if (!mind) return new Map(ids.map((id) => [id, P[id].look]));
  const many = {}; for (const id of ids) for (const w of stems(P[id].look)) many[w] = (many[w] || 0) + 1;
  // a word that is said of one place only (berries, reeds) brings that place back; stones and water are everywhere
  return new Map(ids.map((id) => [id, mind.at(id, 14) || mind.hits(`${id} ${P[id].name}`) || [...stems(P[id].look)].some((w) => many[w] === 1 && mind.cue.has(w)) ? P[id].look : gist(P[id].look)]));
}
// the book he is in: all of it at the cafe, for a while after he has read, and when he thinks of it. Otherwise only those of his notes from it that have to do with what is on his mind
const KEPT_FOR = 2.5 * H;
export function bookInMind(r, m, now, mind) {
  if (!mind || mind.at('nook') || mind.at('cafe') || (r.at && now - r.at < KEPT_FOR) || mind.said(r.title) >= 2) return { full: true, kept: (r.kept || []).slice(-5) };
  return { full: false, kept: (r.kept || []).filter((x) => mind.hits(x) >= 2).slice(-3) };
}
export const pagesInMind = (R, mind) => { if (!mind || mind.at('cafe') || mind.at('nook') || R.length <= 14) return { told: R, more: 0 }; const late = new Set(R.slice(-10)), told = R.filter((r) => late.has(r) || mind.hits(r.title)); return { told, more: R.length - told.length }; };
export const radioInMind = (mind) => !mind || mind.at('radio') || mind.at('workshop') || mind.hits('radio station dial tune listening voices music song wave hiss broadcast programme') > 0;
export const soundsInMind = (mind) => !mind || mind.at('cafe') || mind.at('booth') || mind.hits('croak call recording frog sound voice peep chirp') > 0;
export const dreamInMind = (d, now, mind) => !mind || now - d.at < 3 * H || mind.hits('dream dreamed') > 0 || mind.said(d.text) >= 4;
// what he took on: all he has lately done for it when it is what he is about; otherwise the last two, and the last that something came of
export function stepsInMind(p, why, S, mind) {
  if (!mind || why === 'keen' || why === 'went on' || mind.said(`${p.name} ${p.why || ''}`) >= 2) return S;
  const last = S.slice(-2), good = [...S].reverse().find((s) => (s.made || []).length || s.got); return S.filter((s) => last.includes(s) || s === good);
}
