// What comes out of a pine, and out of birch bark, when it is hot. Resin flares. Shut up in a fired pot with fire round it, wood full of resin cannot burn, so it sweats
// black tar instead; and resin alone gives off a thin clear oil that gathers under whatever lies over it. Tar sticks, and water runs off it. He is told none of this.
import { alight } from './fire.js';
import { kindOf } from './weathering.js';
const t = (i) => i.name || '', bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, '');
export const RESIN = /\b(resin|pine sap|sap|pitch)\b/i, TAR = /\btar\b/i, OIL = /\bclear oil\b/i;
export const isResin = (i) => RESIN.test(t(i)) && !TAR.test(t(i)), isTar = (i) => !!i && !!i.tar, isOil = (i) => OIL.test(t(i));
const WOODY = /\b(sticks?|twigs?|branch\w*|logs?|wood|kindling|stump|roots?|splinters|shavings?|curls|length)\b/i;
export const isPitchy = (i) => !i.tar && !i.tarred && ((i.wood === 'birch' || /\b(birch|white|papery)\b/i.test(t(i))) && /\bbark\b/i.test(t(i)) || i.wood === 'pine' && WOODY.test(t(i)) || /\bpine\b.*\b(cones?|sticks?|wood|knots?|stump|bark)\b/i.test(t(i)));
// how fiercely it goes up when it is given to a fire, in minutes of flaring
export const flareOf = (i) => (isOil(i) ? 6 : isResin(i) || i.tar ? 25 : i.fat ? 14 : i.tarred ? 15 : (i.wood === 'birch' || /\bbirch\b/i.test(t(i))) && /\bbark\b/i.test(t(i)) ? 8 : 0);
export const flareSays = (items) => (items.some(isOil) ? 'It never reached the wood. The whole of it went up in the air at once with a thump, and he sat down backwards. It smelled of pines.' : items.some((i) => isResin(i) || i.tar) ? 'It bubbled, ran, and went up in a tall yellow flame that roared, with black smoke rolling off the top. He had to move back from it.' : 'It curled up as if it were alive, crackled, and burned bright yellow with black smoke.');
const POTTED = (i) => (i.fired || /\b(fired|baked)\b/i.test(t(i))) && /\b(pots?|jars?|bowls?|cups?|jugs?|vessels?)\b/i.test(t(i)) && !i.brew && !i.sea && !i.holds;
const COVER = /\b(slate|slabs?|flat (?:\w+ )?stones?|lid|dish|plate|clay)\b/i, INTO = /\b(put\w*|fill\w*|pack\w*|cover\w*|shut\w*|seal\w*|heat\w*|cook\w*|bak\w*|burn\w*|warm\w*|melt\w*|set\w*|lay\w*|push\w*|bury|plac\w*|boil\w*|roast\w*|leav\w*|keep\w*)\b/i;
// a pot with something resinous in it, put into the fire. What is laid over it stays his: it is only lent
export function inPot(items, req) {
  const pot = items.find(POTTED); if (!pot || !INTO.test(req.intent || '')) return null; const wood = items.find((i) => i !== pot && isPitchy(i)), resin = items.find((i) => i !== pot && isResin(i)); if (!wood && !resin) return null;
  const lid = items.find((i) => i !== pot && i !== wood && i !== resin && COVER.test(t(i)) && !WOODY.test(t(i))) || items.find((i) => i !== pot && POTTED(i));
  return { used: [pot.id, (wood || resin).id], bake: { item: pot, heat: wood ? 'tar' : 'oil', ...(lid ? { lid: bare(lid.name) } : {}) }, fact: `He pushed the ${bare(pot.name)} in with a stick, with the ${bare(t(wood || resin))} in it${lid ? ` and the ${bare(lid.name)} lying over the top` : ', open at the top'}, and raked the red up round it.${lid ? '' : ' Before long there was a flame standing in the mouth of it.'}` };
}
const LOOK = { v: 1, parts: [{ shape: 'dome', size: [0.3, 0.1, 0.26], pos: [0, 0, 0], color: '#1c1512' }, { shape: 'dome', size: [0.15, 0.09, 0.14], pos: [0.12, 0, 0.09], color: '#2a1d16' }, { shape: 'sphere', size: [0.05, 0.02, 0.04], pos: [-0.05, 0.095, 0.03], color: '#6b5a4c' }] };
const OILY = { v: 1, parts: [{ shape: 'cylinder', size: [0.26, 0.05, 0.2], pos: [0, 0.03, 0], color: '#cfa277' }, { shape: 'cylinder', size: [0.21, 0.012, 0.21], pos: [0, 0.056, 0], color: '#efe3a8' }] };
export const tarOf = (n) => ({ name: 'some black sticky tar', note: 'Thick and shining, and it strings out like a web when he lifts a finger. It smells of smoke and trees, and it will not wash off. When it is cold it goes hard.', traits: ['sticky', 'soft'], tar: n, model: LOOK, wet: 5 });
// what is there when the pot has cooled: the pot, always, and whatever has come out
export function rakedOut(b, hours, hot) {
  const enough = hours >= 0.5 && hot >= 330, pot = { ...b.item, wet: 3 }, black = 'Smoked black outside.'; if (b.heat === 'oil') return enough && b.lid ? { pot: { ...pot, note: `${black} There is a hard dark crust in the bottom.` }, also: [{ name: 'a little clear oil', note: `Thin as water. It had gathered in drops under the ${b.lid} and run together. It smells so sharply of pines that his eyes watered, and a drop of it takes tar off his fingers.`, traits: ['wet', 'small'], model: OILY, wet: 5 }, { name: 'a lump of dark pitch', note: 'What was left when the thin part had gone. Hard, glossy and brittle when cold, and it runs when it is warm.', traits: ['hard', 'brittle'], wet: 5 }] } : enough ? { pot: { ...pot, note: `${black} What was in it burned with a tall flame, and only a black skin is left.` }, also: [] } : { pot: { ...pot, note: `${black} What was in it has run together and set again.` }, also: [{ name: 'a lump of resin', note: 'Melted and gone hard again, in the shape of the bottom of a pot.', traits: ['sticky'], wet: 5 }] };
  return enough ? { pot: { ...pot, note: `${black}${b.lid ? ' The inside shines.' : ' Most of what was in it burned away.'}` }, also: [tarOf(b.lid ? 4 : 1), ...(b.lid ? [{ name: 'some pieces of charcoal', note: 'Black, very light, and shaped just like what he had put in.', traits: ['light', 'brittle'], wet: 4 }] : [])] } : { pot: { ...pot, note: `${black} What was in it is brown and smells of smoke, and a few black drops stand on it.` }, also: [] };
}
// ---- smeared on something ----
const SMEAR = /\b(smear\w*|rub\w*|coat\w*|cover\w*|seal\w*|paint\w*|spread\w*|dip\w*|put\w*|daub\w*|wipe\w*|waterproof\w*|line|fill\w*|plug\w*|close\w*)\b/i, WASH = /\b(clean\w*|wash\w*|rub\w*|wip\w*|dissolv\w*|take\w*|off)\b/i, NOT = ['food', 'seed', 'flower', 'coal', 'resin', 'salt', 'mud', 'moss', 'shavings', 'drum'];
export function work(m, sim, req, items, targets, p) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }), tar = items.find(isTar), oil = items.find(isOil), fire = (m.fires || []).some((f) => alight(f) && Math.hypot(f.x - p.x, f.z - p.z) < 4);
  if (oil && !tar) { const on = items.find((i) => i.tarred); return on && WASH.test(said) && !(targets || []).some((x) => x.type === 'fire') ? R({ used: [oil.id], edit: { [on.id]: { tarred: undefined } }, fact: 'The black went thin and brown and ran, and he wiped it away. Underneath it was as it had been before.' }) : null; }
  if (!tar || !SMEAR.test(said) || (targets || []).some((x) => x.type === 'made') || /\b(tie|bind|lash\w*|fasten\w*|attach\w*|haft\w*|stick (?:it|the|them|a)|join\w*|glue|draw|picture)\b/i.test(said) || /\b(in|into|on|onto)\b[^.]{0,12}\b(fire|flames?|embers?)\b/i.test(said)) return null;
  const on = items.find((i) => i !== tar && !i.tar && !NOT.includes(kindOf(i.name).id) && !i.art && !i.brew && !i.sea && !i.cooked); if (!on || items.length > 2 && items.some((i) => /\b(flakes?|chips?|feathers?)\b/i.test(t(i)))) return null;
  if (!fire && Number((sim.weather || {}).tempC ?? 10) < 20) return R({ fact: 'It had gone hard with the cold. It cracked off in shiny black bits, and would not spread at all.' });
  const left = tar.tar - 1, wet = kindOf(on.name).id === 'clay' && Number.isFinite(on.wet) && on.wet > 45; if (wet) return R({ fact: 'It would not take hold. The clay was still wet, and the black slid about on top of it.' });
  return R({ ...(left > 0 ? { edit: { [tar.id]: { tar: left }, [on.id]: { tarred: 1 } } } : { used: [tar.id], edit: { [on.id]: { tarred: 1 } } }), fact: `It had gone soft in the warmth, and he spread it over the ${bare(on.name)} until it was black and shining all over. So are his hands.` });
}
export const tarText = (i) => (i.tarred ? ', with a skin of black tar on it that water runs off' : '');
