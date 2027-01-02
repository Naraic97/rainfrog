// What Quill has done, as it can be shown: what he had in his mouth or in front of him, what he did with it, and what became of it. It is read from the same record
// as his own words about it, so the two cannot disagree. Here too is what he does with an idea of his own that is digging, and how an old stick of his comes apart.
import { STUFF, isHunt, PRISES } from './quillhome.js';
import { leaned } from './quilllearn.js';
const H = 3600_000, BIG = 1800;
// a thing with its own drawing, if that is not too much to keep
export const shown = (t) => (t ? { name: t.name, ...(t.kind ? { kind: t.kind } : {}), ...(t.model && JSON.stringify(t.model).length <= BIG ? { model: t.model } : {}) } : null);
const stuffIn = (text) => STUFF.map((s) => [s.re.exec(text || ''), s]).filter(([x]) => x).sort((a, b) => a[0].index - b[0].index).map(([x, s]) => ({ name: x[0].toLowerCase(), kind: s.id }));
const kept = (q, name) => shown((q.things || []).find((t) => t.name === name)) || { name };
export const partsShown = (q, M) => (M ? M.parts.map((p) => (p.thing ? kept(q, p.thing) : { name: p.word, kind: p.kind })) : []);
// what he is at now. How it will come out nobody knows yet
export function atIt(q, kind, text = null) {
  const M = q.making;
  if (kind === 'gather' && M) { const p = M.parts.find((x) => !x.have); return p ? { act: 'fetch', parts: [{ name: p.word, kind: p.kind }] } : null; }
  if (kind === 'make' && M) return { act: 'press', ...(M.way !== 'press' ? { way: M.way } : {}), parts: partsShown(q, M) };
  if (['home', 'camp'].includes(kind) && q.idea && q.idea.kind) return { act: 'build', parts: [{ name: q.idea.use, kind: q.idea.kind }] };
  if (kind === 'nest') return { act: 'build', parts: [{ name: 'dry leaves', kind: 'leaves' }] };
  if (text && meansToDig(text)) return { act: 'dig', parts: [] };
  return null;
}
// what he dragged home or out to his other place: it stayed, it came down again, or there was none
const count = (l) => (l || []).reduce((a, b) => a + b.n, 0);
export function builtShown(before, after, idea, came) {
  const at = (after.built || []).find((b) => { const o = (before.built || []).find((x) => x.kind === b.kind && x.side === b.side); return b.n > (o ? o.n : 0) || !!o && b.at !== o.at; }), held = !!at || count(after.built) > count(before.built) || (after.den || 1) > (before.den || 1);
  const part = at ? { name: at.use, kind: at.kind } : idea && idea.kind ? { name: idea.use, kind: idea.kind } : null; if (!part) return null;
  return { act: 'build', parts: [part], ...(at ? { side: at.side } : {}), end: held ? 'held' : /none worth the carrying|shut hard with frost/.test(came) ? 'none' : 'fell' };
}

// ---------- digging ----------
const DIGS = /\b(?:dig(?:s|ging)?|scrap(?:e|es|ing)|burrow(?:s|ing)?|hollow(?:s|ing)? out|deepen(?:s|ing)?)\b/i;
const RAKES = /\bscrap(?:e|es|ing)\b (?:\w+ ){0,3}?(?:leaves|leaf|moss|grass|litter)\b/gi; // that is gathering
export const meansToDig = (text) => (DIGS.test(String(text || '').replace(RAKES, '')) || PRISES.test(text || '')) && !isHunt(text);
// where the hole is to be, if he says so after the word for digging
export const digWhere = (text) => { const s = String(text || ''), i = s.search(DIGS); return i < 0 ? s : s.slice(i).replace(/\b(?:hollow|hole|scrape)s?\b/gi, ''); };
const WITH = /\b(?:digging )?(stick|root|bone|antler|wedge|scraper|flint|shell|tool)\b/i;
const DEEP = ['', 'a dip as deep as his nose is long', 'deep enough to lie in, with his back out of it', 'deep enough to turn round in, and nothing of him sticks out'];
// He has two good front paws for it. A stick he has brought is something to push about, until he has come upon what else it does (quilllearn.js)
export function dug(q, where, text, c = {}) {
  const holes = q.holes || {}, had = holes[where] || 0, w = (WITH.exec(String(text || '').replace(/\b\w+[- ](?:tipped|headed) /gi, '')) || [])[1], tool = w ? [{ name: w.toLowerCase(), kind: (stuffIn(w)[0] || {}).kind || 'sticks' }] : [];
  const long = w && /stick|root|bone|antler/i.test(w), soft = !c.frost && !['marsh', 'pond', 'shore', 'ridge'].includes(where), L = long && soft ? leaned(q, c.m, w.toLowerCase(), c.now || 0, c.rnd || Math.random) : null; // only firm earth teaches him anything about a stick
  if (L) q = L.q; const pre = L ? L.said : w ? `Pushed the ${w.toLowerCase()} about with his nose, and it lay where he left it. He used his paws. ` : 'Dug with his front paws. ', out = (came, end, n = had) => ({ q: n === had ? q : { ...q, holes: { ...holes, [where]: n } }, came: pre + came, sc: { act: 'dig', parts: tool, end, ...(L && L.held ? { held: L.ok ? 'digs' : 'slips' } : {}) } });
  if (c.frost) return out('The ground was shut hard with frost. Two scratches and a sore paw.', 'none');
  if (where === 'marsh' || where === 'pond') return out('It filled with black water as fast as he threw the earth out.', 'none');
  if (where === 'shore') return out('The sides ran down into it as fast as he dug, and then there was no hole.', 'none');
  if (where === 'ridge') return had ? out('It is rock under there, a claw down, wherever he tries, and it is no deeper than it was.', 'none') : out('A claw down it was all rock. There is a dent up there now, and that is all there will be.', 'dug', 1);
  if (had >= 3) return out('Then there were roots as thick as himself. It is as deep as it will go.', 'none');
  const to = Math.min(3, had + (L && L.ok ? 2 : 1)); return out(`Earth went out behind him for a good while. It is ${DEEP[to]}.`, 'dug', to); // with the earth loosened it goes quicker
}

// ---------- the old stick ----------
// From before he had to make things honestly he has a flint tied to a stick with fresh grass. Grass shrinks as it dries and goes soft when it rots, and either way it lets go.
// He does not know how to put it back
const TIPPED = /\b(?:flint|stone|slate)[- ](?:tipped|headed)\b/i, GRASS = /\b(?:tied|lashed|bound|wrapped|held)\b[^.]*\b(?:grass|reeds?|stalks?|stems?)\b/i;
const STICK = { v: 3, parts: [{ shape: 'cylinder', size: [0.07, 0.66, 0.07], pos: [0, 0.035, 0], rot: [0, 0, 1.5708], color: '#8b867c', metal: 0, glow: false, seg: 8 }, { shape: 'cylinder', size: [0.04, 0.09, 0.04], pos: [0.15, 0.08, 0], rot: [0, 0, 0.6], color: '#77726a', metal: 0, glow: false, seg: 6 }] };
export function cameApart(q, now) {
  const t = (q.things || []).find((x) => !x.of && x.from !== 'found' && TIPPED.test(x.name) && GRASS.test(x.note || '') && now - (x.at || 0) > 24 * H); if (!t) return null;
  const wet = (t.wet || 0) > 50, two = [{ name: 'a stiff grey stick', note: 'As long as his body, and smooth at one end.', model: STICK }, { name: 'a sharp flake of flint', note: 'Grey, gritty and cold, with one sharp edge.', model: { v: 3, parts: [], n: 1 } }].map((x) => ({ ...x, at: now, from: 'apart', ...(t.old ? { old: true, x: t.x, z: t.z } : {}) }));
  const came = `${wet ? 'The grass round it had gone black and soft in the wet' : 'The grass round it had dried and shrunk'}, and the flint dropped out on the ground. It is a stick and a stone now. He pushed the one against the other, and they stayed two things.`;
  return { q: { ...q, things: q.things.flatMap((x) => (x === t ? two : [x])).slice(-12) }, did: { at: now - 1000, kind: 'apart', where: 'den', what: `picked up ${/^(?:a|an|the|his)\b/i.test(t.name) ? t.name.replace(/^(?:a|an|the|his)\s+/i, 'the ') : `the ${t.name}`}`, came, sc: { act: 'apart', parts: [shown(t)], got: two.map(shown), end: 'apart' } } };
}

// ---------- the old roof ----------
// From the same time he has a roof of bracken, bound with a bramble thread. Bramble goes brittle as it dries, and a roof is more than he can make or mend. It has let go, and
// lies there as what it was made of. He finds that out when he is next at home
const ROOF = /\b(?:roof|thatch)\b/i, BOUND = /\b(?:bound|tied|lashed|held)\b[^.]*\b(?:bramble|thread|grass|stalks?|stems?|reeds?)\b/i;
export function roofDown(m, now) {
  const q = m.quill, t = ((q || {}).things || []).find((x) => !x.of && x.from !== 'found' && ROOF.test(x.name) && BOUND.test(x.note || '') && now - (x.at || 0) > 24 * H); if (!t) return m;
  const { model, note, ...kept } = t, w = (stuffIn(t.name)[0] || { name: 'bracken' }).name;
  return { ...m, quill: { ...q, things: q.things.map((x) => (x === t ? { ...kept, name: `a heap of loose ${w}`, note: 'Dry brown fronds, all anyhow, with bits of brittle bramble in among them.', from: 'apart' } : x)), roofFell: now } };
}
export const roofFound = (q, now) => (q.roofFell ? { q: { ...q, roofFell: null }, did: { at: now - 2000, kind: 'apart', where: 'den', what: 'came home and looked for his roof', came: 'The bramble round it had dried and snapped, and it had come down in a heap. He walked over it twice. It is bracken again, and he does not know how to make it a roof.' } } : null);
