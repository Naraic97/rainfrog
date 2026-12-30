// A go that is more than one piece of work: he scrapes shavings off a stick, packs them into something, and then spins a peg in them with his bow. Each piece is
// played in its turn, with the things that belong to it (docs/scene.js). It is all read out of what he meant to do and what he had in his hands, and changes nothing.
import { matterOf } from '../../docs/matter.js';
import { footing } from './footing.js';
import { isChips } from './flint.js';
const SPIN = /\b(?:spin(?:s|ning)?|spun|twirl\w*|drill(?:s|ing)?|saw(?:s|ing)? (?:the|my|a) (?:\w+ ){0,3}bow)\b/i, UNSPUN = /\b(?:without|not|never|no|instead of)\s+(?:\w+\s+){0,2}?(?:spin|twirl|drill)\w*/gi;
const SHAVE = /\b(?:scrap(?:e|es|ing)|shav(?:e|es|ing)|whittl(?:e|es|ing))\b/i, PACK = /\b(?:pack(?:s|ed|ing)?|tuck\w*|stuff(?:s|ed|ing)?|nestle\w*)\b/i, CURLS = /\b(?:shavings?|curls?|scrapings?|dust|powder)\b/i;
const LOOSE = ['shavings?|curls', 'grass|hay|straw', 'moss', 'fluff|down', 'fibres?', 'lea(?:f|ves)', 'dust'].map((w) => new RegExp(`\\b(?:${w})\\b`, 'i'));
const nameOf = (i) => String((i && i.name) || ''), head = (i) => nameOf(i).split(/\b(?:with|tied|bound|on|in|from|for)\b/i)[0];
export const isPeg = (i) => /\bpegs?\b(?! (?:press|holder))/i.test(head(i)), isBow = (i) => /\bbow\b/i.test(head(i)) && !/\bstick\b/i.test(head(i));
const isStick = (i) => /\b(?:sticks?|twigs?|rods?|spindle|branch|shaft)\b/i.test(head(i)) && !isBow(i) && !isPeg(i), many = (i) => /\b(?:sticks|twigs|rods|pegs|pieces|two|three|four|few)\b/i.test(nameOf(i));
// A little chip can split fibres, but it is too small to grip and shave wood with.
export const EDGED = (i) => !!i && !isChips(i) && !/\b(?:blunt|crushed(?! in places))\b/i.test(`${nameOf(i)} ${i.note || ''}`) && ((i.traits || []).includes('sharp') || /\b(?:flakes?|blades?|kni(?:fe|ves)|edges?|chisel|scraper|razor|axe|adze|hatchet)\b/i.test(nameOf(i)));
const HOOFS = /\bhoof(?:'s)? (?:\w+ )?notch\b|\bnotch (?:of|in) (?:the|my|a) (?:\w+ ){0,2}hoof\b/i;
const HOLDS = /\b(?:cup|bowl|dish|mortar)\b/i, BARK = { hazel: '#8a6a48', birch: '#dcd6c8', oak: '#5c4735', pine: '#94583a', willow: '#c9b98a', ash: '#8d8a7c', yew: '#7d4a36', beech: '#8f938f', lime: '#7d7a63' }, PALE = { beech: '#dcb594', lime: '#f0e4c8', oak: '#c79d68', ash: '#e6d5b2', yew: '#e2c08c', birch: '#ead9b8', pine: '#e8c98b', willow: '#ecdcbf' };
const P = (shape, size, pos, rot, color) => ({ shape, size, pos, rot, color, metal: 0, glow: false, seg: 8 }), hue = (i, by, or) => by[i.wood] || or;
// a stick that is known only by its name is still one stick
const bareStick = (i) => (isStick(i) && !many(i) && !i.model && !i.art ? { ...i, model: { v: 3, parts: [P('cylinder', [0.08, 0.9, 0.08], [0, 0.04, 0], [0, 0, 1.5708], hue(i, BARK, /\bpale\b/i.test(nameOf(i)) ? '#c9b98a' : '#a98a5f'))] } } : i);
// one out of several of them, and it is that one that turns
const oneOf = (i) => (isPeg(i) ? { id: i.id, name: 'a wooden peg', model: { v: 3, parts: [P('cylinder', [0.085, 0.56, 0.085], [0.05, 0.045, 0], [0, 0, 1.5708], hue(i, BARK, '#9a7a52')), P('cone', [0.085, 0.12, 0.085], [-0.29, 0.045, 0], [0, 0, 1.5708], hue(i, PALE, '#dfc79b'))] } }
  : many(i) ? { id: i.id, name: 'a short piece of stick', model: { v: 3, parts: [P('cylinder', [0.075, 0.6, 0.075], [0, 0.04, 0], [0, 0, 1.5708], hue(i, BARK, '#a98a5f')), P('cylinder', [0.066, 0.02, 0.066], [0.305, 0.04, 0], [0, 0, 1.5708], hue(i, PALE, '#dfc79b'))] } } : bareStick(i));
const curlsOf = (i) => ({ id: 'curls', name: 'thin wood shavings', model: { v: 1, parts: Array.from({ length: 9 }, (_, k) => { const a = k * 2.4, d = 0.05 * Math.sqrt(k), z = 0.11 - (k % 4) * 0.014, r = (v) => Math.round(v * 100) / 100; return { shape: 'torus', size: [r(z), 0.036, r(z)], pos: [r(Math.cos(a) * d), r(0.1 - d * 0.35), r(Math.sin(a) * d)], rot: [r(0.4 + k * 0.9), r(k * 1.3), r(k * 0.6)], color: hue(i || {}, PALE, k % 2 ? '#dfc79b' : '#cdb182') }; }) } });
// clay or earth patted out flat, a little uneven, as wide as what stands on it
const GROUNDS = { clay: ['#a9714f', '#9a6546'], sand: ['#cdb98a', '#bda878'], earth: ['#5b4634', '#4e3b2b'] };
const bedOf = ({ of, item }) => { const own = item && (((item.model || {}).parts || [])[0] || {}).color, [a, b] = own ? [own, own] : GROUNDS[of] || GROUNDS.earth; return { id: 'bed', name: `a flat bed of ${of}`, model: { v: 3, parts: [P('cylinder', [0.62, 0.05, 0.5], [0, 0.025, 0], [0, 0, 0], a), P('cylinder', [0.4, 0.05, 0.36], [0.13, 0.03, 0.07], [0, 0.5, 0], b), P('cylinder', [0.34, 0.05, 0.3], [-0.16, 0.03, -0.05], [0, 0.9, 0], a)] } }; };
// what he does in this go, one piece after another. Null: there is nothing in it but what is seen already
export function legsOf(intent, items, what = '') {
  if (/\bThat was as far as he got\b/i.test(what)) return null; // he never came to the spinning
  const said = String(intent || '').replace(UNSPUN, ' '), spin = SPIN.exec(said), all = (items || []).filter(Boolean); if (!spin) return null;
  const bow = all.find(isBow), pegs = all.find(isPeg), sticks = all.filter(isStick), wantsPeg = /\bpegs?\b(?! press)/i.test(said); if (!sticks.length && !pegs) return null;
  const s = SHAVE.exec(said), wood = sticks[0] || pegs, edge = all.find((i) => i !== wood && EDGED(i)), scrapes = !!s && s.index < spin.index && CURLS.test(said) && !!edge, packs = PACK.exec(said);
  const foot = footing(said, all);
  const up = wantsPeg && pegs ? pegs : sticks.find((i) => /\bshort\b/i.test(nameOf(i))) || wood, others = sticks.filter((i) => i !== up), cup = all.find((i) => HOLDS.test(head(i)) && HOLDS.test(said)), flat = all.find((i) => i !== edge && !(foot && foot.stone === i) && ['glint', 'crumbly'].includes((matterOf(i) || {}).kind) && !isBow(i)), soft = (/\bhoof\b/i.test(said) && all.find((i) => /\bhoof\b/i.test(head(i)))) || all.find((i) => (matterOf(i) || {}).id === 'fungus'); // of two fungi it is the hoof that he spins in, when he says the hoof
  const under = (HOOFS.test(said) ? soft : null) || (/\bnotch\b/i.test(said) ? others[0] : null) || cup || (/\bhoof\b/i.test(said) ? soft : null) || others[0] || soft || (up === wood && !isPeg(up) && many(up) ? up : null) || flat || null;
  const found = scrapes ? null : all.find((i) => (matterOf(i) || {}).kind === 'loose' && LOOSE.some((re) => re.test(nameOf(i)) && re.test(said))) || null, loose = scrapes ? curlsOf(wood) : found && CURLS.test(nameOf(found)) ? { ...curlsOf(found), id: found.id } : found, line = bow ? null : all.find((i) => /\b(?:cord|string|twine|thong|ribbon|vine)\b/i.test(head(i)));
  const cap = all.find((i) => /\bpeg (?:press|holder)\b|\bcap\b/i.test(nameOf(i)) && i !== up);
  if (!scrapes && !foot && !loose && !cap && !cup && !(wantsPeg && pegs)) return null; // an ordinary go at spinning a stick is seen well enough
  const slab = foot && foot.stone, bed = foot && foot.bed ? bedOf(foot.bed) : null, on = { ...(slab ? { slab } : {}), ...(bed ? { bed } : {}) };
  return [...(scrapes ? [{ act: 'scrape', n: 5, work: oneOf(wood), tool: edge }] : []), ...(loose && packs && under ? [{ act: 'pack', n: 3, work: under, tool: loose, ...on }] : []), { act: 'drill', n: 12, work: under && bareStick(under), tool: oneOf(up), ...(bow ? { bow } : line ? { cord: line } : {}), ...(loose ? { heap: loose } : {}), ...(bow && cap ? { cap } : {}), ...on }];
}
// what is to be seen of the heat: dust that smokes, a red point in it, a flame. A smell of smoke is none
export function heatOf(plain) {
  const s = String(plain || '').replace(/\bsmell\w* (?:\w+ ){0,2}smoke\b/gi, ' '), lit = /\bflame stood up\b/i.test(s), red = lit || /\bred (?:point|spot|speck|dot|glow)\b|\bglow(?:ed|ing) red\b/i.test(s);
  return { ...(red || /\bsmok(?:e|ed|es|ing)\b/i.test(s) ? { smoke: 1 } : {}), ...(red ? { red: 1 } : {}), ...(lit ? { lit: 1 } : {}) };
}
