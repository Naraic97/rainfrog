// What his hands are busy with just now, for the page to show. It follows from the last thing he really worked at.
import { kindOfWork } from '../../docs/workfx.js';
import { alight } from './fire.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const WORK_MIN = 1.2;
export const atWork = (p, doing = 'working something with his hands') => ({ a: 'work', x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, minutes: WORK_MIN, doing });
// in plain words, what he can be seen to be busy with: the things themselves, and not only "something"
export function busyWith(names) {
  const n = [...new Set((names || []).filter(Boolean).map((x) => String(x).replace(/^(?:a|an|the|some|my)\s+/i, '').replace(/^a big heap/i, 'big heap').toLowerCase()))].slice(0, 2);
  return n.length ? `working with the ${n.join(' and the ')}`.slice(0, 60).replace(/\s+\S*$/, (t) => (`working with the ${n.join(' and the ')}`.length > 60 ? '' : t)) : 'working something with his hands';
}
export function workingOn(m, p, now) {
  const fire = (m.fires || []).some((f) => alight(f) && near(f, p) < 4), h = m.hands; if (h && h.act === 'make') return { at: h.at, kind: kindOfWork('shape', [h.item && h.item.name], false) };
  const names = (ids) => (ids || []).map((id) => ((m.pack || []).find((i) => i.id === id) || {}).name).filter(Boolean), q = m.pendingTry && m.pendingTry.req, last = (m.tries || []).at(-1);
  const all = [q && { at: m.pendingTry.at, kind: kindOfWork(q.intent, names(q.ids), fire) }, last && { at: last.at, kind: kindOfWork(last.intent, last.names, fire) }, m.strikeAt && { at: m.strikeAt, kind: 'knap' }, m.twistAt && { at: m.twistAt, kind: 'weave' }, m.codeAt && { at: m.codeAt, kind: 'slate' }].filter((x) => x && now - x.at < 40 * 60_000);
  return all.sort((a, b) => b.at - a.at)[0] || null;
}
