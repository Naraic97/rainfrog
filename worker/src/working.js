// What his hands are busy with just now, for the page to show. It follows from the last thing he really worked at.
import { kindOfWork } from '../../docs/workfx.js';
import { alight } from './fire.js';
import { inHome } from '../../docs/life.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const WORK_MIN = 1.2;
export const atWork = (p, doing = 'working something with his hands') => ({ a: 'work', x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, minutes: WORK_MIN, doing });
// in plain words, what he can be seen to be busy with: the things themselves, and not only "something"
// intent: what he said he would do with them. Of three things or more, those his hands are really on come first: a bow that he spins with, and the stick in its loop
export function busyWith(names0, intent = '') {
  const names = [...(names0 || [])].filter(Boolean), bow = /\b(spin\w*|twirl\w*|drill\w*|saw\w*)\b/i.test(intent) && names.find((x) => /\bbow\b/i.test(x)), stick = bow && names.find((x) => x !== bow && /\b(stick|spindle|twig|rod|stem)\b/i.test(x)); if (bow) names.sort((a, b) => (b === bow) - (a === bow) || (b === stick) - (a === stick));
  const n = [...new Set(names.filter(Boolean).map((x) => String(x).replace(/^(?:a|an|the|some|my)\s+/i, '').replace(/^a big heap/i, 'big heap').toLowerCase()))].slice(0, 2);
  const short = (x) => x.replace(/,.*$/, '').replace(/\s+(?:off|from|with|made of|in) .*$/, ''), long = `working with the ${n.join(' and the ')}`; if (long.length > 60) { const two = `working with the ${n.map(short).join(' and the ')}`; return two.length <= 60 ? two : `working with the ${short(n[0])}`.slice(0, 60); }
  return n.length ? `working with the ${n.join(' and the ')}`.slice(0, 60).replace(/\s+\S*$/, (t) => (`working with the ${n.join(' and the ')}`.length > 60 ? '' : t)) : 'working something with his hands';
}
export const triedWith = (tries) => { const t = (tries || []).at(-1) || {}; return [t.names, t.intent]; };
// which things he has in his hands for it: first the one that is worked, then the one he works it with
export function inHands(t) {
  const L = (t.ids || []).map((id, i) => ({ id, name: String((t.names || [])[i] || '').toLowerCase() })), s = String(t.intent || '').toLowerCase(), tool = (s.match(/\b(?:with|using) (.*)$/) || [])[1] || '';
  const last = (x) => x.name.replace(/[^a-z ]+/g, ' ').trim().split(/\s+/).at(-1), used = L.length > 1 && L.find((x) => last(x) && tool.split(/,|\b(?:to|and|so|then|until)\b/)[0].includes(last(x)));
  return L.length ? { ids: (used ? [...L.filter((x) => x !== used), used] : L).map((x) => x.id).filter((x, i, a) => i === 0 || i === a.length - 1) } : {};
}
export function workingOn(m, p, now) {
  // sitting at home with his pack in front of him: one thing after another, each in his hands for a minute
  if (p.stay === 'pack' && (m.pack || []).length) return { at: now, kind: 'sort', ids: [m.pack[Math.floor(now / 60_000) % m.pack.length].id] };
  const fire = !inHome(p) && (m.fires || []).some((f) => alight(f) && near(f, p) < 4), h = m.hands; if (h && h.act === 'make') return { at: h.at, kind: kindOfWork('shape', [h.item && h.item.name], false) };
  const names = (ids) => (ids || []).map((id) => ((m.pack || []).find((i) => i.id === id) || {}).name).filter(Boolean), q = m.pendingTry && m.pendingTry.req, last = (m.tries || []).at(-1);
  const did = last && (last.at || last.t);
  const all = [q && { at: m.pendingTry.at, kind: kindOfWork(q.intent, names(q.ids), fire) }, last && { at: did, kind: last.sc?.hearth && fire ? 'feed' : kindOfWork(last.intent, last.names, fire), ...inHands(last), ...(last.sc ? { scene: did } : {}) }, m.strikeAt && { at: m.strikeAt, kind: 'knap' }, m.twistAt && { at: m.twistAt, kind: 'weave' }, m.codeAt && { at: m.codeAt, kind: 'slate' }].filter((x) => x && now - x.at < 40 * 60_000);
  const best=all.sort((a,b)=>b.at-a.at)[0]; return best && !fire && ['feed','blow','bake'].includes(best.kind) ? {...best,kind:'hands'} : best||null;
}
