// Bark that has come off a tree: whose doing it was, and how much. A hedgehog's nose shifts only what is loose already, low down, and now and then a slab of it
// is left lying at the foot. The tree keeps the bare place. Nobody is told that it is good for anything.
import { TREES } from '../../docs/trees.js';
import { PLACES } from '../../docs/life.js';
import { tidy, isHunt } from './quillhome.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100, KIND = ['oak', 'pine', 'birch', 'ash', 'yew', 'willow', 'beech', 'lime'];
const PULLS = /\b(?:pull|peel|strip|lift|tug|prise|scratch|tear|push|nose|root)\w*\b[^.]*\bbark\b/i, HOME = /\b(?:bring|fetch|carry|drag|home|nest|den|bed|roof)\b/i;
// he means to get in under the bark, and not to take it home with him
export const nosedBark = (t) => PULLS.test(t || '') && !HOME.test(t || '');
const SLAB = { oak: ['a piece of rough grey bark', 'As thick as a toe, with deep ridges on one side, and dark and smooth on the other.', '#54402f'], other: ['a piece of loose bark', 'It came away in one piece. There are the marks of small feet on the inside.', '#6d5440'] };
const slab = (c) => [{ shape: 'box', size: [0.5, 0.05, 0.3], pos: [0, 0.035, 0], rot: [0, 0.2, 0.04], color: c, metal: 0, glow: false, seg: 0 }, ...[-0.1, -0.03, 0.05, 0.11].map((z, i) => ({ shape: 'box', size: [0.46 - 0.04 * (i % 3), 0.035, 0.035], pos: [0.01 * i, 0.068, z], rot: [0, 0.2 + 0.05 * (i % 2), 0.04], color: i % 2 ? '#7a6450' : '#66523f', metal: 0, glow: false, seg: 0 }))];
export function loosened(m, o, now, rnd = Math.random) {
  const said = KIND.find((k) => new RegExp(`\\b${k}\\b`, 'i').test(o.text || '')), T = m.trees || {}, up = TREES.filter((t) => !(T[t.id] || {}).down && t.kind !== 'hazel').map((t) => [near(t, o), t]).filter(([d]) => d < (said ? 12 : 8)).sort((a, b) => a[0] - b[0]).map((x) => x[1]), t = (said && up.find((x) => x.kind === said)) || (said ? null : up[0]);
  if (!t) return { m, came: 'Every trunk he tried had its bark on tight, and his nose was sore by the end of it.' };
  const S = T[t.id] || {}; if (S.low && S.low.n >= 3) return { m, came: 'He had had all the loose bark off that one already. What is left is on for good.' };
  const n = ((S.low || {}).n || 0) + 1, side = S.low ? S.low.side : r2(Math.atan2(o.x - t.x, o.z - t.z)); let out = { ...m, trees: { ...T, [t.id]: { ...S, low: { n, side, at: now, by: 'quill' } } } };
  const q = SLAB[t.kind] || SLAB.other, a = side + 0.5, x = r2(t.x + Math.sin(a) * (t.thick + 0.55)), z = r2(t.z + Math.cos(a) * (t.thick + 0.55));
  if (m.hap && (n === 1 || rnd() < 0.3)) out = { ...out, hap: { ...m.hap, n: m.hap.n + 1 }, lying: [...(m.lying || []), { id: `w${m.hap.n}`, of: 'bark', name: q[0], note: q[1], at: now, uses: 0, goneAt: now + 400 * 3600_000, wood: t.kind, traits: ['stiff', 'flat', 'burns'], model: { v: 1, parts: slab(q[2]) }, x, z, y: 0, place: 'open' }] };
  return { m: out, came: n > 1 ? 'More of the bark came away beside where he had been at it before, and there was a beetle, and then there was not.' : 'The loose bark came away low down, a piece as wide as himself, and there was a beetle under it with nowhere to go.' };
}
// He went under the bark of the wet oak bank for a beetle, and it was written down as something he had built. The oak has the mark of it now, and his walls do not
export function setRight(m, now) {
  const q = tidy(m.quill); if (q === m.quill) return m; const was = [...(m.quill.built || []), ...(((m.quill || {}).camp || {}).built || [])].find((b) => b.kind === 'bark' && isHunt(b.use)), o = { ...m, quill: q }, t = was && TREES.filter((x) => x.kind === 'oak' && !((m.trees || {})[x.id] || {}).down).sort((a, b) => near(a, PLACES.pond) - near(b, PLACES.pond))[0];
  if (!t || ((m.trees || {})[t.id] || {}).low) return o; const a = Math.atan2(PLACES.pond.x - t.x, PLACES.pond.z - t.z); return loosened(o, { x: t.x + Math.sin(a), z: t.z + Math.cos(a), text: 'under the bark of the oak' }, was.at || now, () => 1).m;
}
// what is to be seen on the tree
export const barkOff = (S) => (S && S.low ? `, with ${S.low.n > 1 ? 'a good deal of' : 'a patch of'} the bark off it low down` : '');
