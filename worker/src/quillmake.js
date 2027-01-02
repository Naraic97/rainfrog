// What Quill makes with his paws. He has an idea; he goes and fetches what it takes, a mouthful at a time, from where it really lies; and then it comes off or it does not.
// He begins with what a hedgehog knows: pressing, packing and piling, as he does for his bed. Folding, gnawing and tying emerge from his own work
// with suitable materials (quilllearn.js). More advanced toolmaking still needs a physical action resolver.
import * as life from '../../docs/life.js';
import * as stock from './stock.js';
import { quillTakes } from './leaves.js';
import { STUFF, TYING, TIED, needsHands } from './quillhome.js';
import { partsShown, shown } from './quilldoes.js';
import { sharedWay, sharedPlan, sharedGather, sharedAttempt } from './quillcraft.js';
import { mayTry, chanceOf, practised, notices } from './quilllearn.js';
const H = 3600_000;
export const GIVES_UP = 30 * H, MOST_KINDS = 3, KEEPS = 12;
const CHIPPING = /\b(?:knap\w*|chip(?:s|ped|ping)?|flak(?:e|es|ed|ing)|(?:flint|stone|slate|shell)[- ](?:tipped|headed|bladed|knife|blade|axe|point)|knife|knives|axe|spears?|arrows?|drill\w*|bor(?:e|ed|ing))\b/i;
const FIRED = /\b(?:fired|fire[- ]hardened|baked?|burnt?|kiln|pottery|metal|wire|glass|glued?)\b/i;
const GNAWING = /\b(?:gnaw\w*|strip(?:s|ped|ping)?|peel\w*|rub(?:s|bed|bing)?|sharp\w*|scrap\w*|carv\w*|whittl\w*|wedge|pegs?|point(?:ed)?|worn|bit(?:e|es|ten|ing)|scratch\w*|hollow(?:ed)?)\b/i;
const FOLDING = /\b(?:fold\w*|curl\w*|bend\w*|bent|tuck\w*|hoops?|rings?|roll(?:s|ed|ing)?|cups?|cradle|cone|wrap\w*|twist\w*)\b/i;
// a thing to live in or under is not a small thing to be made and put by: it is built where it stands, a bit at a time (quillhome.js)
const BIG = /\b(?:roofs?|thatch\w*|shelters?|huts?|houses?|sheds?|walls?|fences?|doors?|windbreaks?|wind ?screens?|screens?|rafts?|boats?|beds?|nests?|dens?|camps?|floors?|canopy)\b/i;
const NAMES_FOR = /\b(?:for|to|from|of|under|over|by) (?:the|my|his|a|our)?\s*[\w' -]*$/i; // "a pad for the nest" is a pad
const headOf = (name) => String(name || '').replace(NAMES_FOR, '') || String(name || '');
export const isBig = (name) => BIG.test(headOf(name));
// something he means to do that is tying or weaving, by the doing words only: a woven mat can be carried by anybody
export const meansToTie = (text) => TYING.test(String(text || '').replace(/\b(?:the|a|an|some|this|that|my|of) (?:\w+ )?(?:threads?|strings?|loops?|knots?|braids?|twine|binding|stitch(?:es)?|weaving|tie)\b/gi, ''));
// nobody comes upon a thing like that lying in the grass
export const handmade = (name, note = '') => TIED.test(name) && !/\bbound by\b/i.test(name) || /\b(?:woven|stitched|sewn|braided|plaited|lashed|knotted|carved|sharpened|bound together|tied (?:together|up|round|with))\b/i.test(`${name} ${note}`) || CHIPPING.test(name) || isBig(name) && /\broof|thatch|hut|shelter|raft|boat|windbreak/i.test(name);
export function wayOf(name, how, note) {
  const said = `${name} ${how || ''}`;
  if (needsHands(said) || TIED.test(note || '')) return 'tie'; if (CHIPPING.test(said)) return 'chip'; if (FIRED.test(said)) return 'fire';
  if (GNAWING.test(how || name)) return 'gnaw'; if (FOLDING.test(said)) return 'fold'; return 'press';
}

// ---------- where what he needs lies ----------
const FROM = { log: ['wood', 'sticks'], bark: ['wood', 'bark'], sticks: ['wood', 'sticks'], stones: ['hill', 'stones'], moss: ['wood', 'moss'], reeds: ['bugpatch', 'grass'], feathers: ['wood', 'feathers'], flowers: ['hill', 'flowers'], earth: ['hill', 'ground'], leaves: ['wood', 'leaves'] };
const OTHERS = { reeds: ['marsh', 'reeds'], ferns: ['wood', 'ferns'], shells: ['shore', 'shells'], flint: ['shore', 'flint'], slate: ['ridge', 'slate'], berries: ['berrybush', 'berries'], nuts: ['wood', 'nuts'], cones: ['wood', 'cones'], clay: ['pond', 'clay'], mud: ['pond', 'mud'], thorns: ['berrybush', 'thorns'] };
const placeOf = (kind, word) => OTHERS[stock.kindOf(word)] || FROM[kind];
// he takes a mouthful. He leaves a place that has been picked over alone, and goes without
export function fetchStuff(m, kind, word, now, at = null) {
  const [far, id] = placeOf(kind, word);
  if (kind === 'leaves') { if (!m.litter) return { m, got: true, dry: true }; for (const p of [at && life.PLACES[at], life.PLACES[far]].filter(Boolean)) { const r = quillTakes(m, p, now); if (!r.none) return { m: r.m, got: true, dry: r.dry }; } return { m, got: false }; }
  for (const p of [...new Set([at, far].filter((x) => x && life.PLACES[x]))]) {
    const s = stock.leftOf(m, p, id); if (!s) return { m, got: true, dry: true }; if (s.left < 2 || s.share < 0.25) continue;
    const saw = ((m.stock || {})[`${p}/${id}`] || {}).saw ?? 1, t = stock.take(m, p, id, 1, now), e = t.m.stock[`${p}/${id}`]; // the frog has not seen it, so how it was when he last looked stays as it was
    return { m: { ...t.m, stock: { ...t.m.stock, [`${p}/${id}`]: { ...e, saw } } }, got: true, dry: true };
  }
  return { m, got: false };
}

// ---------- the idea ----------
const KEYS = (t) => String(t || '').toLowerCase().replace(/\b(?:for|to|with|from)\b.*$/, '').split(/[^a-z]+/).filter((w) => w.length > 3);
// what it is to be made of: things he keeps, and what grows or lies about. Nothing else exists
export function partsOf(q, of) {
  const out = []; let rest = ` ${String(of || '').toLowerCase()} `;
  for (const t of q.things || []) { const w = KEYS(t.name); if (w.length && w.every((x) => rest.includes(x))) { out.push({ thing: t.name }); for (const x of w) rest = rest.replace(x, ' '); } }
  for (const s of STUFF) { const hit = s.re.exec(rest); if (hit) out.push({ kind: s.id, word: hit[0].trim() }); }
  return out.slice(0, MOST_KINDS);
}
export const TOOLS = /\btools?\b|\b(?:digging|digger|scraping) (?:stick|root|bone|thing)\b|\b(?:scrapers?|spades?|shovels?|knife|knives|axes?|spears?|arrows?|hammers?)\b/i;
// begin something. Nothing is made yet: he has only thought of it
export function plan(q, make, now, give = false) {
  if (!make || !make.name || q.making || isBig(make.name)) return null; if (sharedWay(make)) return sharedPlan(q, make, now, give); if (TOOLS.test(make.name)) return null; const said = partsOf(q, make.of), parts = said.length ? said : partsOf(q, `${make.name} ${make.note || ''}`); if (!parts.length) return null;
  const way = wayOf(make.name, make.how, make.note); if (!mayTry(q, way)) return null; return { name: make.name, note: make.note || '', how: make.how || '', way, parts: parts.map((p) => ({ ...p, have: !!p.thing })), at: now, misses: 0, ...(give ? { give: true } : {}) };
}
const missing = (M) => M && M.parts.find((p) => !p.have);
export const canGather = (q) => !!missing(q.making);
export const canMake = (q) => !!q.making && !missing(q.making);
export const gatherAt = (q) => { const p = missing(q.making); return p ? { where: p.where || placeOf(p.kind, p.word)[0], word: p.word } : null; };
export const gatherText = (q) => `go and fetch ${(missing(q.making) || {}).word || 'what you need'} for the thing you mean to make (${q.making.name})`;
export const makeText = (q) => `sit down with what you have fetched and try to make ${q.making.name}`;
export const line = (q) => { const M = q.making; if (!M) return ''; const have = M.parts.filter((p) => p.have).map((p) => p.word || p.thing), want = M.parts.filter((p) => !p.have).map((p) => p.word); return `You mean to make ${M.name}. ${have.length ? `You have ${have.join(' and ')} for it.` : 'You have nothing for it yet.'}${want.length ? ` You still have to find ${want.join(' and ')}.` : ' You have not begun on it.'}`; };
export const flopLine = (q) => ((q.flops || []).length ? `What you tried to make and what became of it: ${q.flops.slice(-3).map((f) => `${f.name}: ${f.came}`).join(' / ')}` : '');

// ---------- what comes of it ----------
export function gathered(m, q, now, c = {}) {
  const M = q.making, p = missing(M); if (!p) return { m, q, came: 'Forgot what he had come for.' }; if (M.shared) return sharedGather(m, q, now);
  const sc = { act: 'fetch', parts: [{ name: p.word, kind: p.kind }] }, none = (came) => { const misses = M.misses + 1; return { m, sc: { ...sc, end: 'none' }, ...(misses >= 3 ? { q: { ...q, making: null }, came: `${came} He let the whole idea go.` } : { q: { ...q, making: { ...M, misses } }, came }) }; };
  if (p.kind === 'earth' && c.frost) return none('The ground was shut hard with frost, and none of it would come up.');
  const r = fetchStuff(m, p.kind, p.word, now); if (!r.got) return none(`Went all over for ${p.word} and there was none worth the carrying.`);
  const soggy = p.kind === 'leaves' ? !r.dry : !!c.wet && ['reeds', 'moss', 'feathers'].includes(p.kind), done = { ...M, parts: M.parts.map((x) => (x === p ? { ...x, have: true, ...(soggy ? { wet: true } : {}) } : x)) };
  return { m: r.m, q: { ...q, making: done }, sc: { ...sc, end: 'got', ...(soggy ? { wet: true } : {}) }, came: `Brought back ${p.word}, a mouthful of it${soggy ? ', wet through' : ''}.${missing(done) ? ' It wants more than that.' : ''}` };
}
const FAILS = {
  press: ['It held its shape until he picked it up.', 'He pressed it flat, and it got up again.'],
  fold: ['He bent it over, and it opened again as soon as his paw was off it.', 'It cracked along the bend and was two pieces.'],
  gnaw: ['It split up the middle and he was left with splinters.', 'He bit too far, and the end he wanted came off.'],
  tie: ['He went round it twice with the long end, and it slid off when he let go.', 'It held while he had the end in his mouth. When he opened his mouth it all came undone.'],
};
export function attempt(q, now, rnd = Math.random, m = null) {
  if (q.making?.shared) return sharedAttempt(q, now, rnd);
  const M = q.making, wet = M.parts.some((p) => p.wet), lost = M.parts.find((p) => p.thing && !(q.things || []).some((t) => t.name === p.thing)), parts = partsShown(q, M), end = (came, sc, extra = {}) => ({ q: { ...q, making: null, ...extra }, came, sc: { act: 'press', ...(M.way !== 'press' ? { way: M.way } : {}), parts, ...sc } });
  const fails = FAILS[M.way] || FAILS.press, what = M.parts.map((p) => p.word || p.thing), after = (r, ok) => { const p = practised(r.q, M.way, ok, now), n = notices(p, m, M.way, what, now, rnd); return { ...r, q: n ? n.q : p, came: n ? `${r.came} ${n.came}` : r.came }; };
  if (lost) return { ...end(`Went to get ${lost.thing} for it, and it was not there any more.`), sc: null };
  if (rnd() >= chanceOf(q, M.way) * (wet ? 0.4 : 1)) { const came = wet ? 'It was too wet to hold together. It slid apart and lay there.' : fails[Math.floor(rnd() * fails.length) % fails.length]; return after(end(`Tried to make ${M.name}. ${came}`, { end: 'fell' }, { flops: [...(q.flops || []), { at: now, name: M.name, came }].slice(-5) }), false); } // what he spoiled is spoiled; a thing of his own that he keeps he takes home again
  const used = new Set(M.parts.map((p) => p.thing).filter(Boolean)), thing = { name: M.name, note: M.note, at: now, from: 'made', made: true, of: M.parts.map((p) => p.word || p.thing), ...(M.give ? { forFrog: true } : {}) };
  return { ...after(end(`Made ${M.name}. It holds.`, { end: 'made', got: shown(thing) }, { things: [...(q.things || []).filter((t) => !used.has(t.name)), thing].slice(-KEEPS) }), true), made: thing };
}
export const makeStale = (q, now) => (q.making && (now - q.making.at > GIVES_UP || (!q.making.shared && (!mayTry(q, q.making.way) || TOOLS.test(q.making.name)))) ? { ...q, making: null } : q);

// ---------- what he may give away ----------
// Before he had to make things honestly he had some that no hedgehog could have made. They stay his, and he does not hand them to the frog, who has to find that out for himself
export const canGive = (t) => !!t && !(t.from === 'made' && !t.of && (isBig(t.name) || needsHands(`${t.name} ${t.note || ''}`) || CHIPPING.test(t.name)));
export const giftOf = (q) => { const l = (q.things || []).filter(canGive); return l.find((t) => t.forFrog) || l[0] || null; };
