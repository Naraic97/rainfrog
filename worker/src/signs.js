// Marks that stand for something. What a mark means to him is his, is kept with the mark itself, and is known to him again only by going to it and looking. If the rain has had it, it is gone.
// Nothing here says what to record or that he ought to. Nothing asks the model for anything: what he sees when he looks is there the next time he has a thought anyway.
import * as life from '../../docs/life.js';
import { canDraw, spent, meant } from './art.js';
import { readPlain, plainMarks, sayPlain, plus, countOf, roomFor } from './plainmarks.js';
const MIN = 60_000, NEAR = 1.5, FAINT = 0.25, HARD = ['stone', 'dryclay', 'bark', 'wood', 'hide'];
const live = (m) => (m.art || []).filter((a) => !a.gone);
const near = (p, o) => Number.isFinite(o.x) && Number.isFinite(o.z) && Math.hypot(p.x - o.x, p.z - o.z) <= NEAR;
const at = (m, a) => { const is = (i) => i.art === a.id && !i.gone, k = (m.pack || []).find(is); if (k) return { it: k, in: 'pack' }; const o = (m.out || []).find(is); if (o) return { it: o, in: 'out' }; const s = ((m.workshop || {}).items || []).find((i) => is(i) && !i.button && ['bench', 'shelf', 'carried'].includes(i.where)); return s ? { it: s, in: s.where === 'carried' ? 'pack' : 'shed' } : null; };
// whether it is where he can see it, from where he is
export function reach(sim, m, now, a) {
  if (!a || a.gone) return false; const p = life.pose(sim, now); if (p.sleeping) return false;
  if (a.on === 'wall') return life.inHome(p); if (a.on === 'ground') return near(p, a);
  const w = at(m, a); return !!w && (w.in === 'pack' || (w.in === 'out' ? near(p, w.it) : life.inShed(p)));
}
export function recordAt(sim, m, now, id) {
  const a = (m.art || []).find((x) => x.id === id && x.meaning); return a && (a.fade || 0) <= FAINT && reach(sim, m, now, a) ? { id: a.id, shape: a.what, meaning: a.meaning } : null;
}

// ---- what he writes
export const SECTION = (m) => (live(m).length && !m.pendingMark ? ['=== MARKS ===  (optional: something to do with a picture or marks you have made already. You go to it to do it. One line, one of: look | its id (to look at it again, and at what you meant by it, if you meant something) | add | its id | what you do it with (pack ids, or claws) | the plain marks you add, and how many | means | its id | what it means to you | rub out | its id)', 'look | its id'] : []);
const VERB = [['look', /^(?:look(?: at)?|read)$/i], ['add', /^add(?: to)?$/i], ['means', /^means?$/i], ['rub', /^rub(?: it)? out$/i]];
export function readMarks(section) {
  const l = String(section || '').split('\n')[0].split('|').map((x) => x.trim()), v = VERB.find(([, re]) => re.test(l[0])), id = ((l[1] || '').match(/\ba[0-9a-z]{6,}\b/i) || [])[0]; if (!v || !id) return null;
  const r = { do: v[0], id: id.toLowerCase() };
  if (r.do === 'means') { const t = meant(l.slice(2).join(' ')); return t ? { ...r, meaning: t } : null; }
  if (r.do === 'add') { if (!l[3]) return null; const k = l.findIndex((x, i) => i > 3 && /^meaning\s*:/i.test(x)), t = k > 0 ? meant(l.slice(k).join(' ')) : ''; return { ...r, ids: [...new Set((l[2].match(/\b[powsn]\d+\b/gi) || []).map((x) => x.toLowerCase()))].slice(0, 5), what: l.slice(3, k > 0 ? k : undefined).join(' ').slice(0, 160), ...(t ? { meaning: t } : {}) }; }
  return r;
}
// what stands in the way of it, if anything does
function why(m, r, now) {
  const a = (m.art || []).find((x) => x.id === r.id); if (!a) return 'you have made nothing with that id'; if (a.gone || a.on === 'item' && !at(m, a)) return `“${a.title}” is not there any more`;
  if (r.do === 'rub' && a.scratch && HARD.includes(a.surface)) return `“${a.title}” is cut into what it is on, and does not rub out`;
  if (['add', 'means'].includes(r.do) && (a.fade || 0) > FAINT) return `too much of “${a.title}” has washed away for that`;
  if (r.do !== 'add') return null;
  const l = readPlain(r.what); if (!l) return 'only plain marks can be added to what is there, with how many of them: lines, dots, rings, crosses, squares, triangles, spirals, zigzags';
  if ((a.cells || 0) + countOf(l) > roomFor(!a.plain || !!a.base)) return `there is not the room left on “${a.title}” for that`;
  const can = canDraw(m, { on: a.on, ids: r.ids }, now, a); return can.error ? can.error.replace(/^DRAW: /, '') : null;
}
// what he means to do: the mind with it in, the steps that take him there, and what stands in the way
export function want(sim, m, r, now) {
  if (!r) return { m, steps: [] }; const no = why(m, r, now); if (no) return { m, steps: [], problem: `MARKS: ${no}` };
  const a = m.art.find((x) => x.id === r.id), w = a.on === 'item' ? at(m, a) : null, o = a.on === 'ground' ? a : w && w.in === 'out' ? w.it : null, work = { a: 'work', minutes: 3, doing: r.do === 'look' ? 'looking at marks he made' : r.do === 'rub' ? 'rubbing out marks he made' : 'at the marks he made' };
  const steps = a.on === 'wall' ? [{ a: 'go', place: 'burrow' }, { a: 'wait', minutes: 3 }] : o ? [{ ...work, x: o.x, z: o.z }] : w.in === 'shed' ? [{ a: 'go', place: 'workshop' }, { a: 'wait', minutes: 3 }] : [];
  const far = steps.length ? life.refusal(sim, steps[0]) : null; if (far) return { m, steps: [], problem: `MARKS: ${far}` };
  return { m: { ...m, pendingMark: { r, at: now } }, steps };
}

// ---- once he is there
export function markStep(sim, m, now, keep = 400) {
  const p = m.pendingMark; if (!p) return m; const r = p.r, off = { ...m, pendingMark: null }; if (now - p.at > 150 * MIN || why(m, r, now)) return off;
  const a = m.art.find((x) => x.id === r.id); if (!reach(sim, m, now, a)) return m;
  const put = (x, label, text, more = {}) => ({ ...off, ...more, art: m.art.map((y) => (y === a ? x : y)), events: [...(m.events || []), { t: now, kind: 'make', label, text: text || null }].slice(-keep) }), where = a.where;
  if (r.do === 'look') {
    const rec = recordAt(sim, m, now, a.id), faint = (a.fade || 0) > FAINT, text = `${a.title}: ${faint ? 'the wet has been at it, and you cannot make it all out any more' : a.what}.${rec ? ` What you meant by it: ${rec.meaning}` : a.meaning ? ' It meant something to you, and you cannot tell what from what is left of it.' : ''}`;
    return { ...put(a, `looked again at “${a.title}” ${where}`), looked: { id: a.id, at: now, text } };
  }
  if (r.do === 'means') return put({ ...a, meaning: r.meaning }, `settled what “${a.title}” means to him`); // what it is stays with the mark, and is not told to anyone here
  if (r.do === 'rub') { const bare = (i) => { if (i.art !== a.id) return i; const { art, ...rest } = i; return { ...rest, name: i.name.replace(/ with a picture on it$/, '') }; }; return put({ ...a, gone: true, rubbed: now }, `rubbed out “${a.title}” ${where}`, null, { pack: (m.pack || []).map(bare), out: (m.out || []).map(bare), ...(m.workshop ? { workshop: { ...m.workshop, items: (m.workshop.items || []).map(bare) } } : {}) }); }
  const can = canDraw(m, { on: a.on, ids: r.ids }, now, a), l = readPlain(r.what), picture = !a.plain || !!a.base, base = picture ? a.base || a.what : null, plain = plus(a.plain, l), had = a.colours || [], colours = had.includes(can.colours[0]) ? had : [...had, can.colours[0]], s = spent(m, can);
  const cap = (t) => t[0].toUpperCase() + t.slice(1), x = { ...a, title: !base && a.title === cap(sayPlain(a.plain)) ? cap(sayPlain(plain)) : a.title, plain, ...(base ? { base } : {}), what: base ? `${base}. Added to it since: ${sayPlain(plain)}` : sayPlain(plain), cells: (a.cells || 0) + countOf(l), colours, marks: [...a.marks, ...plainMarks(l, a.cells || 0, colours.indexOf(can.colours[0]), picture)], addedAt: now, ...(r.meaning ? { meaning: r.meaning } : {}) }, n = put(x, `added ${sayPlain(l)} to “${a.title}” ${where}`, null, { pack: s.pack });
  return s.ended ? { ...n, events: [...n.events, { t: now, kind: 'make', label: 'wore a piece of charcoal down to nothing', text: s.ended }].slice(-keep) } : n;
}

// ---- what he knows of them when he thinks: which there are, and that a thing meant something, but not what
export function markLines(sim, m, now) {
  const l = live(m), last = new Set(l.slice(-6)), also = l.filter((a) => !last.has(a) && reach(sim, m, now, a)), k = m.looked, out = [];
  if (also.length) out.push(`Older pictures of yours that are right here: ${also.map((a) => `[${a.id}] “${a.title}”${a.meaning ? ' (it stands for something)' : ''}`).join('; ')}.`);
  if (k && now - k.at < 30 * MIN) out.push(`You have just looked again at something you made. ${k.text}`);
  if (m.pendingMark) { const a = l.find((x) => x.id === m.pendingMark.r.id); if (a) out.push(`You are about to go to “${a.title}” to ${{ look: 'look at it again', add: 'add to it', means: 'settle what it means to you', rub: 'rub it out' }[m.pendingMark.r.do]}.`); }
  return out;
}
