// Making small wood out of big wood: curls scraped from a stick with an edge, dry sticks snapped up, a log split along its grain. What comes off depends on
// the edge, how wet the wood is and what wood it is. Nothing here says what any of it is good for.
import { kindOf, wetOf } from './weathering.js';
import { isWood } from './fire.js';
import { EDGED } from './legs.js';
import { isChips } from './flint.js';
const r2 = (v) => Math.round(v * 100) / 100;
export const EDGE = EDGED;
const SHAVE = /\b(shav\w*|scrap\w*|whittl\w*|pare|paring|plane|curls?|feather\w*)\b/i, FINE = /\b(shavings?|curls?|scrapings?|thin (?:bits?|pieces|strips|slivers)|slivers?|splinters?|fluff|dust|small (?:bits?|pieces)|fine)\b/i, SNAP = /\b(snap\w*|break\w*|broke)\b/i, SPLIT = /\b(split\w*|chop\w*|hew\w*)\b/i, SMALL = /\b(small\w*|short\w*|bits|pieces|thin\w*|kindling|up)\b/i;
const THING = /\b(point|sharpen\w*|spear|peg|spoon|bowl|notch|groove|hole|hollow|flat|smooth|shape|carve|whistle|flute|bark)\b/i;
const DULL = /\b(?:blunt|crushed)\b/i;
const BIG = /\b(length|logs?|stump|big|thick|heavy)\b/i;
const curls = (col) => ({ v: 1, parts: Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, d = 0.05 * Math.sqrt(i), z = 0.1 - (i % 5) * 0.013; return { shape: 'torus', size: [z, 0.034, z], pos: [r2(Math.cos(a) * d), r2(0.03 + 0.09 * Math.max(0, 1 - d / 0.24)), r2(Math.sin(a) * d)], rot: [r2(0.4 + i * 0.9), r2(i * 1.3), r2(i * 0.6)], color: col[i % col.length] }; }) });
const bits = (col) => ({ v: 1, parts: Array.from({ length: 9 }, (_, i) => ({ shape: 'box', size: [0.05, 0.045, 0.52 - (i % 3) * 0.06], pos: [r2(((i % 4) - 1.5) * 0.075), r2(0.03 + Math.floor(i / 4) * 0.05), r2((i % 2) * 0.03)], rot: [0, r2(((i * 7) % 5 - 2) * 0.09), 0], color: col[i % col.length] })) });
const PALE = { beech: ['#dcb594', '#c99f7d'], lime: ['#f0e4c8', '#e0d0ac'], oak: ['#c79d68', '#b58850'], ash: ['#e6d5b2', '#d8c49b'], yew: ['#c98550', '#e2c08c'], birch: ['#ead9b8', '#dcc79f'], pine: ['#e8c98b', '#d9b36c'], willow: ['#ecdcbf', '#dccaa6'], hazel: ['#e3cda4', '#d2b98b'] }, pale = (w) => PALE[w] || ['#dfc79b', '#cdb182'];
export function work(req, items, space = 1) {
  const said = String(req.intent || ''), wood = items.find((i) => isWood(i) && !/\b(shavings?|curls?|splinters?|kindling|split)\b/i.test(i.name)), edge = items.find((i) => i !== wood && EDGE(i)); if (!wood || THING.test(said)) return null;
  const R = (o) => ({ used: [], edit: {}, made: [], ...o }), wet = wetOf(wood), big = BIG.test(wood.name), cut = (wood.cut || 0) + 1, last = cut >= (big ? 8 : 3), take = last ? { used: [wood.id] } : { edit: { [wood.id]: { cut } } }, W = wood.wood || null;
  const shave = SHAVE.test(said) && (FINE.test(said) || /\b(shav|whittl|pare|paring)\w*/i.test(said) || !!edge && /\bscrap\w*/i.test(said)), snap = SNAP.test(said) && SMALL.test(said), split = SPLIT.test(said) && (big || SMALL.test(said));
  if (!shave && !snap && !split) return null;
  if (space < 1) return R({ fact: 'It began to come away, and there was nowhere left to put any of it. He let it be.' });
  if (shave) {
    // it was the flint he held to it, not his claws, and he is told what the flint did
    const dull = edge ? null : items.find((i) => i !== wood && !isChips(i) && DULL.test(`${i.name} ${i.note || ''}`) && EDGE({ ...i, note: '', name: String(i.name).replace(DULL, '') }));
    if (dull) return R({ fact: `The edge of ${String(dull.name).replace(/^(?:a|an|the|my)\s+/i, 'the ')} is crushed, and it slid and skidded along the wood. A little pale dust came up under it, and nothing curled away.` });
    if (!edge) return R({ fact: items.some(isChips) ? 'The little chips slipped between his fingers. They scratched the surface, but were too small to hold as a blade, and no shavings came away.' : 'His claws went along it and left pale lines, and a little dust came up under them. The wood is harder than they are.' });
    const tail = last ? ' There is no more of the stick than he can hold on to.' : '';
    if (wet > 45) return R({ ...take, made: [{ name: 'some damp strings of wood', note: 'They came off in soft wet strings, and lie flat.', traits: ['soft', 'small'], wood: W, wet, model: curls(pale(W)) }], fact: `The edge dragged. What came off was damp and stringy, and stuck to his fingers.${tail}` });
    return R({ ...take, made: [{ name: 'some thin wood shavings', note: 'Curled up tight, so thin that light comes through them. They weigh nothing.', traits: ['light', 'small', ...(wet < 26 ? ['dry', 'burns'] : [])], wood: W, wet, model: curls(pale(W)) }], fact: `He pushed the edge along the grain, and a thin curl came up in front of it, and then another. They lie in a heap and stir when he breathes.${W === 'pine' ? ' They smell sharp and clean.' : W === 'oak' ? ' It is hard work. They are short and thick.' : ''}${tail}` });
  }
  if (snap && !big) return wet > 45 ? R({ fact: 'It bent, and bent further, and would not break. It has a white crease in it now.' }) : R({ used: [wood.id], made: [{ name: 'a handful of small dry sticks', note: 'Snapped short. White and splintery at every end.', traits: ['stiff', 'small', 'light', 'burns'], wood: W, wet, model: bits(pale(W)) }], fact: 'It broke with a crack, and each half broke again, until the pieces were too short to break.' });
  if (split) {
    if (!edge) return R({ fact: big ? 'He turned it round, and pulled at it, and stood on it. It is all one piece and means to stay so.' : 'He picked at the end of it with his claws. There is a line there where it might open, and nothing to open it with.' });
    if (wet > 60) return R({ fact: 'The edge went in and the wet wood closed on it. It took a long time to get it out again.' });
    return R({ ...take, made: [{ name: 'a handful of thin split sticks', note: 'Split down the grain, flat on two sides, and rough.', traits: ['stiff', 'small', 'light', ...(wet < 26 ? ['burns'] : [])], wood: W, wet, model: bits(pale(W)) }], fact: `He set the edge across the end and leaned, and knocked it. It opened along its own lines with a tearing sound, and long thin pieces came away.${last ? ' That was all of it.' : ''}` });
  }
  return big && snap ? R({ fact: 'He leaned all of his weight on it. It did not notice.' }) : null;
}
