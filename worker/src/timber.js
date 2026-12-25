// Wood. Nine kinds of tree, each with its own hardness, and what cutting really takes. How far a cut gets is worked out here from the wood, the thickness and
// what is in his hands; the judge only puts it into words. He is told how a tree looks and how it feels to cut, never its name or what it is good for.
import * as life from '../../docs/life.js';
import { TREES, treeById } from '../../docs/trees.js';
import { traitsOf } from './props.js';
import { barkOff } from './bark.js';
const H = 3600_000, D = 24 * H;
export const WOODS = {
  birch: { hard: 1, look: 'a slim tree with white bark that peels in papery curls', piece: 'pale even wood with a scrap of white bark on it', bites: 'The chips came away pale and clean.',
    fact: 'Even, medium hard wood that carves easily while it is fresh and is firm once it is dry. It rots fast on wet ground, and a log of it goes to mush inside its bark. The white bark peels in wide, thin, bendy, waterproof sheets, which fold without cracking when warm, and it takes flame even when damp because of the oil in it.' },
  hazel: { hard: 0.6, look: 'a clump of thin straight stems coming up from one root, with smooth brown bark', piece: 'straight and brown, no thicker than a finger, and very bendy', bites: 'The stems parted without much fuss.',
    fact: 'Straight rods that bend and even twist without breaking while green, split cleanly down the middle, and stay springy. Green rods hold a shape they are woven into as they dry.' },
  willow: { hard: 0.7, look: 'a grey-barked tree with long thin hanging branches', piece: 'very light, soft, whitish wood', bites: 'It was soft and stringy, and tore as much as it cut.',
    fact: 'Very light and soft. The thin shoots are the bendiest there are and can be woven like string. Dry, the wood powders easily when it is rubbed, and that powder is fine and dark and gets hot fast. The bark comes off in long tough strips and is bitter.' },
  pine: { hard: 0.9, look: 'a straight tree with needles and flaky orange bark, sticky where it is cracked', piece: 'yellowish wood, sticky at the ends, that smells sharp and clean', bites: 'It cut easily between the knots and not at all at them, and his hands came away sticky.',
    fact: 'Light, straight, splits easily, full of sticky resin. It snaps at the knots. The pale outer wood rots in the wet, and the dark heart full of resin does not. Knots and old stumps soaked with resin burn hot and long with black smoke. Resin is hard and brittle when cold, runs when warm, and sticks to anything; alone it cracks, and with ash or crushed charcoal mixed in while warm it does not.' },
  ash: { hard: 1.7, look: 'a tall tree with smooth grey bark and stout black buds', piece: 'long-grained pale wood, heavy, that springs back when it is bent', bites: 'It was tough. The edge went in and the wood pushed it out again.',
    fact: 'Tough and springy: it takes a blow without cracking and gives without breaking, splits straight along the grain, and burns well even when freshly cut.' },
  yew: { hard: 2.2, look: 'a dark low tree with flaky red bark and flat soft needles', piece: 'dense wood, orange-red inside with a pale skin', bites: 'It was slow, close wood, red as a cut underneath, and gave up very little.',
    fact: 'Dense, fine and very strong. The red heart resists being squeezed and the pale outside resists being stretched, so a long piece with both bends far and springs back hard. It lasts for years in wet ground. Every part of it is poisonous to eat.' },
  oak: { hard: 2.8, look: 'a broad heavy tree with thick grey bark in deep ridges', piece: 'very heavy brown wood with a coarse grain', bites: 'It was like hitting stone. The shock went up both arms.',
    fact: 'Very hard, strong and heavy, blunts edges, hardly rots, cracks if it is dried fast, and burns slowly for hours once it catches. It splits along the grain if something is driven in, much more easily than it is cut across. The bark is bitter and draws the mouth tight; soaked in water it turns the water dark brown, and raw skin left in that for many days goes brown, tough and does not rot.' },
  beech: { hard: 2.3, look: 'a tall tree with smooth bark, grey as a wet stone, and long thin pointed buds', piece: 'heavy, close, pinkish wood with tiny brown flecks, very smooth where it was cut', bites: 'It was hard all through, and the same whichever way he cut. The cut face was as smooth as a pebble.',
    fact: 'Hard, heavy, strong and very smooth, with no splinters. It drinks up water quickly, swells, and then warps and cracks as it dries, so anything that is wetted and dried goes crooked and leaks. Out of doors it rots faster than almost any other. It burns hot and steadily. The bark is thin and hard and does not peel: it comes off only in small stiff bits.' },
  lime: { hard: 0.6, look: 'a round-topped tree with grey bark in fine lines, fat red buds, and a thicket of thin shoots round its foot', piece: 'very pale, light, even wood', bites: 'It cut like firm mud, any way he turned the edge.',
    fact: 'Soft, light and even: it carves in any direction without splitting and hardly warps as it dries. It dents under a claw, wears away fast, rots in the wet and makes a poor fire. Under the bark there is a thick layer of long fibres. Fresh, it peels in stiff wide strips; only after weeks under water does it come apart into thin soft ribbons that make very good string.' },
};
const COMES_AGAIN = new Set(['hazel', 'willow', 'ash', 'oak', 'birch', 'yew', 'beech', 'lime']); // from the old root. A pine does not: only a seedling
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clean = (n) => Math.round(n * 1000) / 1000;
const stateOf = (m, t) => (m.trees || {})[t.id] || null;
const young = (S) => !!(S && S.down && S.grown > 0.03 && !(S.logs > 0));
// how much work it is to get through the trunk
export const workOf = (t) => (t.kind === 'hazel' ? 2.2 : WOODS[t.kind].hard * 10 * t.s * t.s * (t.big ? 1.7 : 1));
const girth = (t) => (t.kind === 'hazel' ? 'each about as thick as a finger' : t.thick < 0.27 ? 'about as thick as your arm' : t.thick < 0.42 ? 'as thick as your leg' : t.thick < 0.62 ? 'nearly as thick as you are' : 'thicker than you could put your arms round');
export function lookOf(m, t) {
  const S = stateOf(m, t), base = WOODS[t.kind].look; if (!S) return `${base}, ${girth(t)}`;
  if (S.struck && !S.down) return `${base}, ${girth(t)}, split down one side by the sky and burned black inside`;
  if (S.down) return S.logs > 0 ? `${base}, lying where it fell${S.logs < S.logs0 ? ', with some of it gone' : ''}` : `the cut ${t.kind === 'hazel' ? 'stems' : 'stump'} of ${base}${S.grown > 0.03 ? S.seedling ? ', and a tiny new one beside it' : ', with new shoots coming from it' : ''}`;
  const c = S.cut || 0; return `${base}, ${girth(t)}${c > 0.75 ? ', cut nearly through and leaning' : c > 0.4 ? ', cut about half through' : c > 0.12 ? ', with a notch you cut in it' : c > 0 ? ', with some marks of yours in its bark' : ''}${S.bare ? ', some of its bark gone' : ''}${barkOff(S)}`;
}
export function around(m, p, within = 5, n = 4) { const seen = new Set(); return TREES.map((t) => [near(t, p), t]).filter(([d]) => d < within).sort((a, b) => ((stateOf(m, b[1]) ? 1 : 0) - (stateOf(m, a[1]) ? 1 : 0)) || a[0] - b[0]).map((x) => x[1]).filter((t) => stateOf(m, t) || !seen.has(t.kind) && seen.add(t.kind)).slice(0, n); }
export function treeLines(sim, m, now) {
  const p = life.pose(sim, now); if (p.sleeping || life.inHome(p) || life.inCafe(p, 0)) return []; const l = around(m, p); if (!l.length) return [];
  return [`Trees within a few steps of you: ${l.map((t) => `[${t.id}] ${lookOf(m, t)}`).join('; ')}.`];
}
const WORDS = [['birch', /\b(birch|white|papery|pale|slim)\b/i], ['hazel', /\b(hazel|clump|rods?|stems)\b/i], ['willow', /\b(willow|hanging|drooping|weeping)\b/i], ['pine', /\b(pine|needles?|sticky|orange|resin|fir)\b/i], ['ash', /\b(ash tree|black buds?|smooth grey)\b/i], ['beech', /\b(beech|smooth bark|wet stone|pointed buds?)\b/i], ['lime', /\b(lime|linden|red buds?|round-topped)\b/i], ['yew', /\b(yew|red bark|dark low)\b/i], ['oak', /\b(oak|ridged|broad)\b/i]];
const TREEISH = /\b(trees?|trunks?|saplings?|bark|branch\w*|boughs?|birch|hazel|willow|pine|ash tree|yew|oak|beech|lime tree|linden|logs?|stump|resin)\b/i;
// which tree he means, if any: by its mark, else by how he describes it, else the nearest
export function treeFor(req, m, p) {
  const said = (req.on || []).join(' , '), id = (said.match(/\bt\d{1,3}\b/i) || req.intent.match(/\bt\d{1,3}\b/i) || [])[0], t = id && treeById(id.toLowerCase()); if (t) return near(t, p) < 26 ? t : null;
  if (!TREEISH.test(said) || (m.creations || []).some((c) => c.name && said.toLowerCase().includes(String(c.name).toLowerCase()))) return null;
  const l = TREES.map((x) => [near(x, p), x]).filter(([d]) => d < 9).sort((a, b) => a[0] - b[0]).map((x) => x[1]), w = WORDS.find(([, re]) => re.test(said)), lying = /\b(logs?|fallen|lying|felled)\b/i.test(said);
  return (lying && l.find((x) => (stateOf(m, x) || {}).logs > 0)) || (w && l.find((x) => x.kind === w[0])) || (w ? null : l[0]) || null;
}
// what he has to cut with. A stone in a handle is worth far more than the same stone in the hand
const HANDLED = /\b(handle|haft\w*|lashed|bound|tied|wedged|split (?:stick|rod|branch))\b/i;
export function toolIn(items) {
  const rate = (i) => { const tr = traitsOf(i), n = i.name || '', keen = !(i.edge !== undefined && i.edge <= 0) && !tr.includes('blunt') && !/\bblunt/i.test(n);
    const [kind, power] = (/\b(axe|hatchet|adze)\b/i.test(n) && !/\bhand ?-?axe\b/i.test(n)) || (tr.includes('sharp') && tr.includes('heavy') && HANDLED.test(`${n} ${i.note || ''}`)) ? ['axe', /\b(polished|ground|smooth)\b/i.test(`${n} ${i.note || ''}`) ? 9 : 7] : /\b(hand ?-?axe|chopper|cleaver|biface)\b/i.test(n) || (tr.includes('sharp') && tr.includes('heavy') && !HANDLED.test(`${n} ${i.note || ''}`)) ? ['chopper', 3] : /\bsaw\b/i.test(n) ? ['saw', 5] : tr.includes('sharp') ? ['flake', tr.includes('small') ? 0.2 : 0.45] : tr.includes('hard') && tr.includes('heavy') ? ['lump', 0] : [null, 0];
    return { item: i, kind, power: keen ? power : power * 0.2, keen }; };
  return items.map(rate).sort((a, b) => b.power - a.power)[0] || null;
}
const CHOPS = /\b(cut|cuts|cutting|chop\w*|fell\w*|hack\w*|hew\w*|saw\w*|slash\w*|(?:bring|take|knock|get) (?:it|the \w+|this|one) down|down the tree|through the trunk|notch\w*)\b/i, SMALL = /\b(bark|peel\w*|strip|branch\w*|twigs?|leaf|leaves|needles?|resin|sap|berr\w+|nuts?|catkins?|bend|climb|listen|lean|smell|taste|touch|feel|look)\b/i;
const clip = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
// the cutting itself. Returns nothing if this is not about cutting it through, so the judge decides as usual
export function chop(m, t, req, items, now, room = 2, from = null) {
  const S0 = stateOf(m, t) || {}, W = WOODS[t.kind], tool = toolIn(items), wants = CHOPS.test(req.intent) && !(SMALL.test(req.intent) && !/\b(tree|trunk|down|rods?|stems?|through)\b/i.test(req.intent)); if (!wants) return null;
  const set = (S) => ({ ...(m.trees || {}), [t.id]: clip({ ...S0, ...S }) }), got = (name, note, traits) => ({ name, note: `${note}: ${W.piece}`, traits, wood: t.kind });
  if (young(S0) || (S0.down && !(S0.logs > 0))) return { trees: m.trees, fact: 'There was only the low stump left, and nothing on it worth cutting.', items: [], tool: null };
  if (!tool || tool.power < 0.05) return { trees: m.trees, fact: tool && tool.kind ? 'He hit it with the stone. The bark bruised and went wet underneath, and the tree did not notice.' : 'He had nothing that would cut it. His hands slid on the bark.', items: [], tool: null };
  const cost = { axe: 0.045, chopper: 0.07, saw: 0.05, flake: 0.26 }[tool.kind] || 0.1, edge = clean(Math.max(0, (tool.item.edge ?? 1) - cost * W.hard * (tool.keen ? 1 : 0))), wear = { id: tool.item.id, edge, gone: edge <= 0 && tool.keen }, dull = wear.gone ? ' By the end the edge had gone: it was chipped and round and slid instead of biting.' : edge < 0.4 && tool.keen ? ' The edge is not what it was.' : !tool.keen ? ' The edge was already blunt and mostly it crushed.' : '';
  if (S0.down) { // lying: it can be cut into lengths he can lift
    if (tool.power < W.hard) return { trees: m.trees, fact: `He worked at the fallen trunk and only marked it. ${W.bites}${dull}`, items: [], tool: wear };
    if (room < 1) return { trees: m.trees, fact: 'He could have cut a length off it, but he had no hand free to carry one.', items: [], tool: null };
    return { trees: set({ logs: S0.logs - 1 }), fact: `He cut a length off the fallen trunk. ${W.bites}${dull}`, items: [got('a length of wood', 'cut from a tree he brought down', ['heavy', 'long', 'stiff', 'tough', 'burns'])], tool: wear };
  }
  // a flake is a small thing: it goes through a stem and gets nowhere in a trunk
  const force = tool.kind === 'flake' && t.kind !== 'hazel' ? tool.power * (W.hard > 1.3 || t.thick > 0.3 ? 0.12 : 0.5) : tool.power, cut = clean((S0.cut || 0) + force / workOf(t)), side = S0.side ?? (from ? clean(Math.atan2(from.x - t.x, from.z - t.z)) : 0);
  if (cut < 1) {
    const how = cut - (S0.cut || 0) < 0.02 ? 'It scratched through the bark and hardly into the wood.' : cut < 0.15 ? 'It made a small notch.' : cut < 0.4 ? 'The notch is deeper now, with clean sides.' : cut < 0.75 ? 'It is about half through.' : 'It is nearly through. The tree creaks when he leans on it.';
    return { trees: set({ cut, side }), fact: `${how} ${W.bites}${dull}`, items: t.kind === 'hazel' && cut > 0.18 && room > 0 ? [got('a few straight green rods', 'cut from a clump of thin stems', ['long', 'straight', 'springy', 'tough'])] : [], tool: wear };
  }
  const hz = t.kind === 'hazel', logs = hz ? 0 : Math.max(2, Math.round(2 + t.s * 2 * Math.sqrt(t.thick / (0.26 * t.s))));
  return { trees: set({ cut: undefined, side: undefined, bare: undefined, down: now, dir: 0, logs, logs0: logs, grown: 0, ...(COMES_AGAIN.has(t.kind) ? {} : { seedling: true }) }), fell: true, items: hz && room > 0 ? [got('a bundle of straight green rods', 'the last of a clump of thin stems', ['long', 'straight', 'springy', 'tough'])] : [], tool: wear,
    fact: hz ? `The last of the stems came away, and there is only the low cut clump left. ${W.bites}${dull}` : `It cracked, leaned, and came down with a noise he felt in his feet, away from him. Then it was very quiet, and there was more sky than before. The trunk lies there, far too heavy to move whole.${dull}` };
}
// cut trees come again, slowly
export function growStep(m, now) {
  const T = m.trees; if (!T || now - (m.treesAt || 0) < H) return m; const dt = (now - (m.treesAt || now)) / D, w = m.weather || {}, warm = Math.max(0.15, Math.min(1.2, ((Number.isFinite(w.tempC) ? w.tempC : 9) + 2) / 14)), out = {};
  for (const [id, S] of Object.entries(T)) { const t = treeById(id); if (!t) continue; if (!S.down) { out[id] = S; continue; }
    if (now - S.down < 3 * D) { out[id] = S; continue; } const days = t.kind === 'hazel' ? 16 : t.kind === 'willow' ? 24 : COMES_AGAIN.has(t.kind) ? 45 : 70, grown = clean((S.grown || 0) + (dt / days) * warm); if (grown < 0.98) out[id] = { ...S, grown, ...(S.logs > 0 && now - S.down > 40 * D ? { logs: 0 } : {}) }; }
  return { ...m, trees: out, treesAt: now };
}
// what the judge is told, about the tree he is at and any wood in his hands
export function facts(t, m, items) {
  const kinds = new Set([...(t ? [t.kind] : []), ...items.map((i) => i.wood).filter(Boolean)]);
  return [...(t ? [`The tree he is working at (${t.id}): ${lookOf(m, t)}.`] : []), ...[...kinds].map((k) => `What this wood is really like (never name the tree or say what it is good for; only show it): ${WOODS[k].look}: ${WOODS[k].fact}`)];
}
// wood picked up off the ground is from whatever stands there
export const kindAt = (place) => { const p = life.PLACES[place]; if (!p) return null; const l = TREES.filter((t) => near(t, p) < 9).sort((a, b) => near(a, p) - near(b, p)); return l.length ? l[0].kind : null; };
export const LOOSE = /\b(sticks?|twigs?|branch\w*|wood|bark|logs?|rods?|kindling|poles?)\b/i;
export const standBy = (t, from) => { const d = near(t, from) || 1, r = t.thick / 2 + 0.75; return { x: clean(t.x + ((from.x - t.x) / d) * r), z: clean(t.z + ((from.z - t.z) / d) * r) }; };
