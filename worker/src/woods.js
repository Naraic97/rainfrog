// What every wood is good for and where it lets him down, and which of that he has found out with his own hands.
// The people who watch can read all of it. He is only ever told what he has found out himself, in the words he would have for it, and never a name.
// That is why it is kept here and not in docs/, whose files he can read.
import * as life from '../../docs/life.js';
import { TREES } from '../../docs/trees.js';
const H = 3600_000;
// id: what it is about. good: a strength or a drawback. text: for whoever watches. his: how he has it, once he knows
const P = (id, good, text, his) => ({ id, good, text, his });
export const CARDS = {
  birch: { name: 'Birch', about: 'Medium hard. A slim white tree.', props: [
    P('cut', true, 'Easy to carve while it is fresh, and firm once it has dried', 'cuts clean and easily'), P('bark', true, 'Bark comes off in wide sheets that keep water out, and sews and folds when warm', 'has skin that peels off wide and thin, and water runs off it'), P('barkfire', true, 'The bark catches fire even when it is damp', 'has skin that takes a flame even damp'),
    P('rot', false, 'Rots fast out of doors. A log goes to mush inside its own bark', 'goes soft and falls apart if it lies in the wet'), P('move', false, 'Twists a little as it dries', 'does not stay straight when it dries'), P('burn', false, 'Burns bright, but is soon gone', 'burns bright and is soon gone')] },
  hazel: { name: 'Hazel', about: 'Thin, straight and bendy.', props: [
    P('bend', true, 'Bends without breaking while it is green, and stays springy', 'bends a long way and comes back'), P('cut', true, 'Quick to cut', 'is quick to cut through'), P('split', true, 'Splits cleanly down its length', 'splits straight down the middle'), P('size', false, 'Never grows thick enough for a post or a boat', 'never comes any thicker than a finger'), P('rot', false, 'Rots in wet ground after a few seasons', 'goes soft and falls apart if it lies in the wet')] },
  willow: { name: 'Willow', about: 'The lightest and softest.', props: [
    P('weight', true, 'Weighs very little, and floats high', 'weighs next to nothing'), P('bend', true, 'Shoots weave like string', 'has shoots that bend right round'), P('ember', true, 'Dry, it gives a fine dust that glows easily when it is rubbed', 'makes a fine dark dust that gets hot quickly'), P('soft', false, 'Dents and wears away quickly', 'dents if it is only leaned on'), P('rot', false, 'Rots fast in the wet', 'goes soft and falls apart if it lies in the wet'), P('burn', false, 'Burns away fast, with little heat', 'is soon gone in a fire')] },
  pine: { name: 'Pine', about: 'Light, straight and full of resin.', props: [
    P('weight', true, 'Light for its size and straight, so it makes a good first boat', 'is straight, and light for its size'), P('resin', true, 'Full of sticky resin, for glue, sealing and tar', 'has sticky stuff in it that will not come off his hands'), P('burn', true, 'Wood soaked with resin burns hot and long, even damp', 'burns hot, with black smoke'), P('split', true, 'Splits easily', 'splits straight down the middle'), P('rot', false, 'The outer wood rots. Only the heart, full of resin, lasts in the wet', 'goes soft on the outside if it lies in the wet'), P('snap', false, 'Knots are weak places, and it snaps there', 'snaps at the knots')] },
  ash: { name: 'Ash', about: 'Strong and springy.', props: [
    P('bend', true, 'Takes a hard knock without cracking, and springs back', 'gives when it is leaned on, and jumps back'), P('split', true, 'Splits straight along its length', 'splits straight down the middle'), P('burn', true, 'Burns well even when it is freshly cut', 'burns even when it is fresh'), P('cut', false, 'Hard work to cut', 'is hard work to cut'), P('rot', false, 'Rots quickly in wet ground', 'goes soft and falls apart if it lies in the wet')] },
  yew: { name: 'Yew', about: 'Dense, and the best for bows.', props: [
    P('bend', true, 'Bends far and springs back hard', 'bends slowly and comes back hard'), P('lasts', true, 'Lasts for years in wet ground', 'stays hard even in the wet'), P('weight', false, 'Heavy', 'is heavy'), P('cut', false, 'Slow to cut', 'is very slow to cut'), P('poison', false, 'Poisonous to eat, so no good for cups or spoons', 'made him ill when it was in his mouth')] },
  oak: { name: 'Oak', about: 'Very strong and very heavy.', props: [
    P('strong', true, 'Very strong: it takes weight and does not give', 'does not give at all'), P('lasts', true, 'The heart of it lasts for years in the wet', 'stays hard even in the wet'), P('burn', true, 'Burns slowly for hours', 'burns slowly, and for a long time'), P('tan', true, 'Bark turns skins into leather that does not rot', 'has bitter bark that turns water brown'), P('weight', false, 'Heavy to carry, and a boat of it sits low', 'is very heavy'), P('cut', false, 'Hard to cut, and it blunts his edges', 'is like stone to cut'), P('move', false, 'Cracks if it dries too quickly', 'cracks if it dries too fast')] },
  beech: { name: 'Beech', about: 'Hard, heavy and smooth.', props: [
    P('smooth', true, 'Hard and smooth, with no grain to catch, so it is kind to the hand', 'is very smooth all over'), P('strong', true, 'Strong, and good for things that are hit or held', 'is hard, and does not give'), P('burn', true, 'Burns hot and steadily', 'burns hot and steadily'), P('soak', false, 'Drinks up water', 'drinks up water'), P('move', false, 'Warps and cracks as it dries, and moves with every wet and dry spell', 'goes crooked and cracks when it dries'), P('rot', false, 'Rots very fast out of doors', 'goes soft and falls apart if it lies in the wet'), P('weight', false, 'Heavy, so it makes a poor boat', 'is heavy')] },
  lime: { name: 'Lime', about: 'Soft, light and even.', props: [
    P('cut', true, 'The easiest of all to carve, in any direction', 'cuts any way he likes'), P('bast', true, 'Inner bark, soaked for weeks, gives long soft fibre for thread and rope', 'has bark that comes apart into long soft strands'), P('weight', true, 'Light, so it makes a good boat', 'is light'), P('move', true, 'Hardly warps as it dries', 'stays straight when it dries'), P('soft', false, 'Dents and wears away quickly', 'dents if it is only leaned on'), P('rot', false, 'Rots fast in the wet', 'goes soft and falls apart if it lies in the wet'), P('burn', false, 'Gives a poor fire', 'makes a poor fire')] },
};
// how it is in the damp. rot: hours of being warm and damp before it goes. drinks: how fast it takes water up. moves: how it bears drying out
const DAMP = { birch: [500, 1, 0.45], hazel: [650, 1, 0.3], willow: [480, 1.3, 0.25], pine: [900, 0.8, 0.3], ash: [600, 1, 0.4], yew: [4000, 0.6, 0.2], oak: [3600, 0.7, 0.55], beech: [420, 1.6, 0.95], lime: [460, 1.3, 0.15], holly: [500, 1, 0.6] };
export const dampOf = (i) => { const d = i && !/\bbark\b/i.test(i.name || '') && DAMP[i.wood]; return d ? { rot: d[0] * (i.fat ? 5 : 1), drinks: d[1] * (i.fat ? 0.3 : 1), moves: d[2] } : null; };
// how a claw finds it
export const HARDNESS = { willow: 'soft for wood: a claw dents it', lime: 'soft for wood: a claw dents it', pine: 'fairly soft', birch: 'fairly hard', hazel: 'fairly hard', ash: 'hard', beech: 'very hard and smooth', yew: 'very hard', oak: 'very hard', holly: 'very hard' };

// ---------- finding it out ----------
const has = (kind, id) => CARDS[kind] && CARDS[kind].props.some((p) => p.id === id);
export function learn(m, kind, ids, now, how) {
  const K = (m.woodKnow || {})[kind] || {}, fresh = ids.filter((id) => has(kind, id) && !K[id]); if (!fresh.length) return m;
  return { ...m, woodKnow: { ...(m.woodKnow || {}), [kind]: { ...K, ...Object.fromEntries(fresh.map((id) => [id, { at: now, how: String(how || '').slice(0, 160) }])) } } };
}
// what plainly shows in what came of it. Only a wood that is really like that can show it
const SHOWS = {
  cut: /\b(cut|carved?|whittled|shav\w+|scraped)\b[^.]*\b(easily|clean(?:ly)?|slow(?:ly)?|hardly|barely|tough|hard work)\b|\b(blunt\w*|like hitting stone|came away (?:pale and )?clean|would not bite|gave up very little)\b/i,
  weight: /\b(heav(?:y|ier)|weighs|very light|light in (?:his|the) hands?|lighter than)\b/i, bend: /\b(sprang|springs?|jumped) back\b|\bbent\b(?!.*\bsnapp)|\bbends\b|\bspringy\b/i, snap: /\bsnapp(?:ed|s)\b[^.]*\bknot|\bknots?\b[^.]*\b(snapp|broke|gave)/i, split: /\bsplit\b[^.]*\b(straight|clean\w*|down|along|lengthw\w*)\b/i,
  soft: /\b(dent(?:s|ed)?|crushed|soft wood|bruised)\b/i, strong: /\b(did not (?:give|bend|move|crack)|does not give|held (?:firm|his weight)|not a mark)\b/i, smooth: /\bsmooth\b/i, soak: /\b(soaked (?:it )?up|drank|drinks?|swell\w*|swollen|went dark with (?:the )?wet)\b/i, resin: /\b(sticky|resin|tacky)\b/i, ember: /\b(dark|fine|brown|black) (?:dust|powder)\b/i, bark: /\bbark\b[^.]*\b(peel\w*|sheets?|came (?:off|away)|fold\w*|water ran)\b|\bpeeled\b/i, bast: /\b(strands?|fib(?:re|er)s?|strips?)\b/i, tan: /\bbitter\b|\bbrown water\b|\bwater\b[^.]*\bbrown\b/i,
};
export function fromTry(m, req, items, tree, o, now) {
  const kinds = [...new Set([...items.map((i) => i.wood), tree && tree.kind].filter((k) => CARDS[k]))]; if (kinds.length !== 1) return m;
  const [k] = kinds, text = String(o.what || ''), ids = Object.entries(SHOWS).filter(([, re]) => re.test(text)).map(([id]) => id);
  if (o.chopped) ids.push('cut', ...(k === 'hazel' ? ['size'] : [])); if (o.burnt) ids.push('burn'); if (o.barkBurnt) ids.push('barkfire'); if (o.ill) ids.push('poison');
  return learn(m, k, ids, now, text.split(/(?<=[.!?])\s/)[0]);
}
// what the weather has done to his things shows when he has them by him
const MARKS = { rotten: ['rot'], warped: ['move'], split: ['move'] };
export function seeStep(sim, m, now) {
  if (now - (m.woodSeenAt || 0) < H / 4) return m; let o = { ...m, woodSeenAt: now }; const p = life.pose(sim, now); if (p.sleeping) return m;
  const by = [...(m.pack || []), ...(m.out || []).filter((i) => !i.gone && Math.hypot((i.x ?? 99) - p.x, (i.z ?? 99) - p.z) < 3)];
  for (const i of by) if (CARDS[i.wood]) { const ids = (i.marks || []).flatMap((x) => MARKS[x] || []); if (['oak', 'yew'].includes(i.wood) && (i.dampH || 0) > 1000) ids.push('lasts'); if (i.wood === 'lime' && (i.peak || 0) > 60 && i.wet < 20) ids.push('move'); if (i.wood === 'beech' && i.wet > 75) ids.push('soak'); if (ids.length) o = learn(o, i.wood, ids, now, `He saw it on ${i.name}.`); }
  return o;
}
// laying sticks beside each other tells his hands how they weigh and how they give
const FELT = { hazel: ['bend'], oak: ['weight', 'strong'], willow: ['weight', 'soft'], birch: ['bark'], pine: ['resin'], ash: ['bend'], yew: ['weight', 'bend'], beech: ['weight', 'smooth'], lime: ['weight', 'soft'] };
export const fromHands = (m, kinds, now) => kinds.reduce((o, k) => learn(o, k, FELT[k] || [], now, 'He laid sticks side by side and went over them with his hands.'), m);

// ---------- what he has to go on ----------
// Species recognition is a distinct threshold of observed traits. Keep original
// names/IDs for matching and crafting; annotate the familiar raw material.
export const recognises = (m,k)=>!!CARDS[k] && Object.values((m.woodKnow||{})[k]||{}).filter(Boolean).length >= 2;
export const named = (m,i)=>recognises(m,i.wood) && /\b(?:stick|sticks|twig|twigs|branch|branches|log|logs|wood|bark)\b/i.test(i.name||'') && !/\b(?:lashed|tangle|bow|drum|frame|handle|peg|notch|carved|tool|bound|tied)\b/i.test(i.name||'') && (!i.woods||i.woods.every(k=>k===i.wood)) && !new RegExp('\\b'+i.wood+'\\b','i').test(i.name) ? i.name+' ('+i.wood+')' : i.name;
export const LOOK = { hazel: 'the straight smooth brown wood', oak: 'the dark, rough, heavy wood', willow: 'the pale, very light wood', birch: 'the wood with white peeling bark', pine: 'the reddish wood that smells of sap', ash: 'the grey wood with black buds', yew: 'the red-brown wood', beech: 'the smooth grey wood with long thin buds', lime: 'the pale wood with fat red buds' };
export function knownLines(sim, m, now, near = []) {
  const K = m.woodKnow || {}, kinds = (l) => new Set((l || []).flatMap((i) => [i.wood, ...(i.woods || [])])), on = kinds(m.pack), shelf = kinds([...(m.workshop || {}).items || [], ...(m.out||[]).filter(i=>!i.gone&&i.place==='burrow')]), grows = new Set(near.map((t) => t.kind)), all = Object.keys(K).filter((k) => CARDS[k]);
  const say = (l) => l.map((k) => `${LOOK[k]}${recognises(m,k)?' (you recognise it as '+k+')':''} ${CARDS[k].props.filter((p) => K[k][p.id]).map((p) => p.his).join(', and ')}`).join('; '), here = all.filter((k) => on.has(k)), there = all.filter((k) => !on.has(k) && shelf.has(k)), stands = all.filter((k) => !on.has(k) && !shelf.has(k) && grows.has(k));
  return [here.length ? `What your own hands and eyes have told you about the wood you have on you: ${say(here)}.` : '', there.length ? `Of wood that is at the workshop or your burrow, and not on you: ${say(there)}.` : '', stands.length ? `Of wood that grows close by, and is not on you: ${say(stands)}.` : ''].filter(Boolean);
}

// ---------- for the people who watch ----------
const MARKED = ['wood', 'ridge', 'marsh', 'stream', 'pond', 'hill', 'log', 'berrybush', 'burrow', 'workshop', 'shrine', 'radio', 'mailbox', 'shore', 'heath', 'lake'];
const placesOf = (kind) => { const l = TREES.filter((t) => t.kind === kind), c = {}; for (const t of l) { const n = MARKED.map((id) => [Math.hypot(life.PLACES[id].x - t.x, life.PLACES[id].z - t.z), id]).sort((a, b) => a[0] - b[0])[0]; c[n[1]] = (c[n[1]] || 0) + 1; } return { trees: l.length, near: Object.entries(c).sort((a, b) => b[1] - a[1]).map(([id]) => id) }; };
const GROW = Object.fromEntries(Object.keys(CARDS).map((k) => [k, placesOf(k)]));
// a place out west that he has not found is not named as where a tree stands
export const woodsPublic = (m, sim = null) => Object.entries(CARDS).map(([id, c]) => { const K = (m.woodKnow || {})[id] || {}; return { id, name: c.name, recognised: recognises(m,id), about: c.about, trees: GROW[id].trees, near: GROW[id].near.filter((k) => !life.PLACES[k].west || life.knows(sim || {}, k)).slice(0, 2).map((k) => life.PLACES[k].name), props: c.props.map((p) => ({ good: p.good, text: p.text, ...(K[p.id] ? { at: K[p.id].at, how: K[p.id].how } : {}) })) }; });
