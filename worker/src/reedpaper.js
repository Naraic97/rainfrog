// A sheet out of reeds: thin wet strips laid close, more of them laid across, and all of it pressed or beaten until the sap holds it together. It is damp when he has made it, and
// pale and stiff once it has dried, and then it takes a mark. Dry stems split and will not bite together. It all comes of what he does; he is told none of it.
import { wetOf } from './weathering.js';
const nm = (i) => String((i && i.name) || ''), HOLD = 30;
export const isReed = (i) => !i.reedpaper && /\b(reeds?|bulrush\w*|rush(?:es)?|cattails?|pith)\b/i.test(nm(i)) && !/\b(mats?|cord|thread|string|rope|roof|basket|flute|pipe|whistle|screen|sheet|bed|raft|pen)\b/i.test(nm(i));
const LAY = /\b(cross\w*|criss-?cross\w*|across|over and under|both ways|other way|on top of each other|side by side|layers?|sheets?|paper)\b/i, PRESS = /\b(press\w*|beat\w*|pound\w*|hammer\w*|flatten\w*|squash\w*|squeez\w*|stamp\w*|roll\w*|thump\w*|weigh\w* down)\b/i, STRIP = /\b(strips?|peel\w*|split\w*|slic\w*|pith|inside|flat)\b/i, NOT = /\b(eat|taste|burn|fire|roof|thatch|lash|blow|raft|cord|twist)\b/i;
const HEAVY = /\b(stones?|rock|pebble|cobble|mallet|beater|club|slab|slate)\b/i;
export const lookOf = (o = {}) => ({ v: 1, parts: [], bit: { k: 'reedsheet', rough: o.rough ? 1 : 0 } });
export function work(m, sim, req, items) {
  const said = `${(req.on || []).join(' ')} ${req.intent || ''}`, reed = items.find(isReed); if (!reed || NOT.test(said) || !LAY.test(said) || !PRESS.test(said) || !(STRIP.test(said) || /\bpaper|sheet\b/i.test(said))) return null;
  const R = (o) => ({ used: [], edit: {}, made: [], ...o }), by = items.find((i) => i !== reed && HEAVY.test(nm(i)));
  if (wetOf(reed) < HOLD) return R({ fact: 'The stems were dry. They split into hard slips, and when he laid some across the others and pressed, they lay as they were and slid apart when he lifted them.' });
  return R({ used: [reed.id], made: [{ name: 'a pale sheet of reed strips', note: by ? 'Thin strips, close together, with more laid across them, and all one piece. Held up to the light, the lines show both ways.' : 'Strips laid one way and then the other, and pressed into one piece. It is lumpy, and there are gaps at the edges where they did not take.', traits: ['flat', 'light', 'bendy'], model: lookOf({ rough: !by }), wet: 52, kept: { reedpaper: true } }],
    fact: `He peeled the green off and pulled the white inside into strips, and laid them close, and more across them. ${by ? `Under the ${nm(by).replace(/^(a|an|some|the)\s+/i, '')} wet came out of them and they went flat, and` : 'He leaned on them with both hands until wet came out, and'} when he lifted a corner the rest came with it.${by ? '' : ' Some of the edges did not.'}` });
}
