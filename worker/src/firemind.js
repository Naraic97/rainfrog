// The cold and the fires he has had belong together in his head. When the cold has been at him and nothing of his burns, what he remembers of his own fires comes back to him now and then:
// that it was warm there, what he had in his hands and where that is now, and what he once kept from a book about bark and fire. All of it is his own, and nothing says what he should do.
// Used by fire.js (told), brain.js (that it was told).
import { PARTS, LOOSE, forFire } from './flames.js';
import { conditionOf } from './weathering.js';
import * as heron from './heron.js';
import * as high from './high.js';
import * as brew from './brew.js';
import * as life from '../../docs/life.js';
const H = 3600_000, EVERY = 3 * H, TRIED = 3 * H, name = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(?:an?|the|some|his|my) /i, '');
// 3 hours, then 6, then 12: left alone it comes back less and less, until he has another go
const gap = (b) => EVERY * 2 ** Math.min(2, Math.max(0, (b.n || 1) - 1));
export function fireBack(sim, m, now) {
  const t = Number((sim.weather || m.weather || {}).tempC), v = m.warm ?? 70, n = sim.needs || {}; if (!(m.flames || []).length || (m.fires || []).some((f) => f.state === 'flames' || f.state === 'embers') || !(t <= 5)) return false;
  if (v < 22 || n.belly < 25 || n.rest < 22 || heron.alarmed(m, now) || high.foggy(m, now) || brew.foggy(m) || life.pose(sim, now).sleeping || life.ashore(life.pose(sim, now))) return false; // shaking too hard to think of anything, or something else comes first
  if (!(v < 50 || now - (m.fledAt || 0) < 2 * H)) return false; // it is the cold that brings it back
  const last = Math.max(0, ...(m.tries || []).filter((x) => x && forFire(x)).map((x) => x.t)); if (now - last < TRIED) return false;
  const b = m.fireBack; return !b || last > b.at || now - b.at >= gap(b);
}
export function backShown(sim, m, now) {
  if (!fireBack(sim, m, now)) return m; const b = m.fireBack, again = b && !(m.tries || []).some((x) => x && x.t > b.at && forFire(x)); return { ...m, fireBack: { at: now, n: again ? (b.n || 1) + 1 : 1 } };
}
// what he worked with then, where it is, and how it was when he last had it before him
const NOTCHED = /\bpale stick\b/i, KIT = [...PARTS.filter(([w]) => !LOOSE.has(w)), ['pale stick', NOTCHED]];
function kept(m) {
  const did = m.flames.map((f) => f.did).join('. '), all = [...(m.pack || []).map((i) => [i, 'on you']), ...(m.out || []).filter((o) => o.place === 'burrow' && !o.gone).map((i) => [i, 'in the burrow']), ...((m.workshop || {}).items || []).filter((i) => !i.button).map((i) => [i, 'in the workshop'])], got = [];
  for (const [, said, is = said] of KIT) { if (!said.test(did)) continue; const x = all.find(([i]) => is.test(name(i)) && !got.some(([g]) => g === i)); if (x) got.push(x); }
  return { all, list: got.map(([i, at]) => { const c = at === 'on you' ? conditionOf(i).text : (i.seen || {}).text; return `${bare(name(i))} (${at}${c ? `, ${c}` : ''})`; }) };
}
// his own notes from a book, word for word
const BURNS = /\b(?:tinder|burns?|catch(?:es)?|light(?:s|ing)?|start(?:s|ing)?|kindl\w*|flames?|fire)\b/i, BARK = /\bbark\b/i, NOT = /\b(?:hearth|roof|shelter|floor|never|does not burn)\b/i;
export function barkNotes(m) {
  const l = [...(m.lessons || []).filter((x) => x.by === 'page').map((x) => String(x.text)), ...Object.values(m.reading || {}).flatMap((r) => (r.kept || []).map((k) => `${r.title}: ${k}`))].filter((s) => BARK.test(s) && BURNS.test(s) && !NOT.test(s)), out = [];
  for (const s of l) if (!out.some((o) => o.slice(-40) === s.slice(-40))) out.push(s); return out.slice(-2);
}
export function backLines(sim, m, now) {
  if (!fireBack(sim, m, now)) return []; const { all, list } = kept(m), took = PARTS.filter(([w, said]) => LOOSE.has(w) && m.flames.some((f) => said.test(f.took || ''))), none = took.filter(([, said]) => !all.some(([i]) => said.test(name(i)))).map(([w]) => w), notes = barkNotes(m);
  return [`With the cold in you, the fires you had come back to you: how warm it was close to them, all down the side of you that was turned to it.${list.length ? ` Of what you had in your hands those times you still have: ${list.join('; ')}.` : ''}${none.length ? ` You have no ${none.join(none.length > 2 ? ', no ' : ' and no ')} now.` : ''}`,
    ...(notes.length ? [`And something you once kept from a book:\n${notes.map((s) => `- ${s}`).join('\n')}`] : [])];
}
