// Colour he makes. Earth, charcoal, burnt bone and chalk are dust: ground fine they cover, coarse they scratch, and they sit on top of a thing and rub off unless something sticky went in
// with them. Juice of berries, petals and leaves soaks in, and the light takes it away again; earth and black never fade. Ash water turns the red of berries blue-green. With white paste in it
// earth colour sets like stone. All of it is worked out here from what went in; he is told none of it beforehand.
import * as life from '../../docs/life.js';
import { kindOf, wetOf, airAt, liesAt } from './weathering.js';
import { freshAt, isFresh, holds } from './fresh.js';
import { dress, empty, atSea } from './salt.js';
import { pigmentOf } from './art.js';
import { isCoal, fewer, rubbed } from './coals.js';
import { portionsLeft } from './shelf.js';
import { isAsh, isPutty } from './ashwater.js';
import { mixOf, colourWord, thickOf, paintText } from './liquids.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|his)\s+/i, ''), R = (o) => ({ used: [], edit: {}, made: [], ...o });
const join = (a, b) => ({ ...a, ...b, used: [...(a.used || []), ...(b.used || [])], edit: { ...(a.edit || {}), ...(b.edit || {}) } });
const BLUE = '#3f6470';
// dust: it has to be ground. keep: how it stands up to light, 1 is for ever. sticks: how well its own juice holds it
const SORTS = [
  [/\bblack ink\b/i, { dust: 0, keep: 0.9, sticks: 0.6 }], [/\b(charcoal|soot|burnt bone)\b/i, { dust: 1, keep: 1, sticks: 0 }], [/\b(ochre|rust\w*|(?:red|yellow|orange) (?:earth|rock|clay|powder|mud))\b/i, { dust: 1, keep: 1, sticks: 0 }], [/\bchalk\b/i, { dust: 1, keep: 1, sticks: 0 }],
  [/berr(?:y|ies)\b/i, { dust: 0, keep: 0.35, sticks: 0.5, berry: 1 }], [/\b(petals?|flowers?|poppy|poppies|buttercups?|dandelions?|bluebells?|campions?)\b/i, { dust: 0, keep: 0.2, sticks: 0.3 }], [/\b(grass|leaf|leaves|nettles?|ferns?|moss)\b/i, { dust: 0, keep: 0.25, sticks: 0.3 }],
];
export function colourIn(i) {
  if (!i || i.sea || i.brew || i.art || i.button || i.painted || i.made && /\b(mat|basket|roof|hat|bed|cup|bowl|nest|drum|rope|cord|pad)\b/i.test(nm(i))) return null; if (i.pig) return { ...i.pig, fine: 1 };
  if (/\b(sticks?|stones?|wood|half-burnt|bark|tree|seeds?|bush|branch|mat|basket|roof|hat|nest)\b/i.test(nm(i)) && !/\b(ochre|red earth|yellow earth)\b/i.test(nm(i))) return null;
  const s = SORTS.find(([re]) => re.test(nm(i))), c = s && pigmentOf(i); return c ? { ...s[1], c } : null;
}
const BINDS = (i) => !!i && !i.sea && (!!i.fat || /\b(eggs?|honey|gum|glue|tallow|fat)\b/i.test(nm(i))), HARD = (i) => ['stone', 'pot'].includes(kindOf(nm(i)).id) && !colourIn(i);
const GRIND = /\b(grind\w*|ground|crush\w*|pound\w*|powder\w*|mash\w*|squash\w*|squeez\w*|press\w*|smash\w*|rub\w*)\b/i, MIX = /\b(mix\w*|stir\w*|add\w*|put\w*|pour\w*|drop\w*|make|making|thin\w*|wet\w*|blend\w*|work\w*|steep\w*|soak\w*)\b/i, FOR = /\b(paints?|painting|ink|dyes?|dyeing|pigment|colou?r\w*|stains?|staining|tint\w*)\b|\b(?:turns?|goes|go|make it|make the water) (?:red|black|purple|yellow|blue|dark)\b/i, SHOWS = /\b(?:leaves?|leaving|make|makes|making|see) (?:a |any |some )?(?:\w+ )?marks?\b/i, DUSTY = /\b(powder|dust|fine)\b/i;
const ONTO = /\b(paint\w*|colou?r\w*|stain\w*|dye|dyeing|smear\w*|rub\w*|coat\w*|cover\w*|spread\w*|brush\w*|dab\w*|daub\w*|stripes?|dip\w*|put\w*|mark\w*|spots?)\b/i, PICTURE = /\b(draw\w*|picture|a map|shapes? of)\b/i, DRINK = /\b(drink\w*|sip\w*|tast\w*|swallow\w*|lick\w*|eat\w*)\b/i, SOAKS = ['wood', 'withy', 'hide', 'leather', 'bark', 'clay', 'mud', 'cord', 'paper', 'gourd', 'drum', 'grass', 'fibre', 'feather'], NOT = ['food', 'seed', 'flower', 'coal', 'salt', 'resin', 'moss', 'shavings'];
// one lot of it is used
const wear = (i) => { if (!isCoal(i)) return lessOf(i); const w = rubbed(i); return w.it ? { edit: { [i.id]: { ...w.it, model: undefined } } } : { used: [i.id] }; };
const lessOf = (i) => { if (isCoal(i)) { const f = fewer(i); return f ? { edit: { [i.id]: { bits: f.bits, name: f.name, char: f.char, model: undefined } } } : { used: [i.id] }; } if (i.pig) return i.pigLeft > 1 ? { edit: { [i.id]: { pigLeft: i.pigLeft - 1 } } } : { used: [i.id] }; const n = portionsLeft(i); return n > 1 ? { edit: { [i.id]: { left: n - 1 } } } : { used: [i.id] }; };
const heap = (c) => ({ v: 1, parts: [{ shape: 'dome', size: [0.36, 0.13, 0.34], pos: [0, 0, 0], color: c }, { shape: 'dome', size: [0.14, 0.06, 0.13], pos: [0.13, 0.01, 0.1], color: mixOf(c, '#ffffff', 0.12) }] });

export function work(m, sim, req, items, targets, p, now) {
  const said = String(req.intent || ''), full = items.find((i) => i.sea && i.sea.paint), made = (targets || []).find((t) => t.type === 'made' && t.c && t.c.kind !== 'plant'); if ((targets || []).some((t) => t.type === 'fire' && !(m.fires || []).some((f) => f.id === t.id && f.state === 'out')) || items.some((i) => i.felt)) return null;
  if (full && full.sea.water <= 4) return /\b(water|wet\w*|fill\w*)\b/i.test(said) && (freshAt(p, m) || items.some(isFresh)) ? R({ edit: { [full.id]: dress(full, { ...full.sea, water: 30 }) }, fact: 'The dry skin in the bottom went soft and gave its colour back.' }) : null;
  const cols = items.filter((i) => i !== full).map((i) => [i, colourIn(i)]).filter(([, c]) => c), pot = full || items.find((i) => isFresh(i) && !i.sea.tea && !i.sea.steep && !i.sea.inside) || items.find((i) => i.sea && i.sea.ash) || null, ash = items.find(isAsh), putty = items.find(isPutty), binder = items.find(BINDS), stone = items.find((i) => HARD(i) && i !== pot);
  const other = items.find((i) => i !== full && !colourIn(i) && !(i.sea) && !isAsh(i) && !isPutty(i) && !BINDS(i) && !NOT.includes(kindOf(nm(i)).id) && !i.brew && !i.art);
  if (full && DRINK.test(said)) return R({ comfort: -3, fact: 'It tasted of what was in it, and of the pot. His tongue stayed that colour for the rest of the day.' });
  // on to something
  if (full && ONTO.test(said) && !PICTURE.test(said) && (made || other) && !cols.length && !binder && !ash && !putty) {
    const s = full.sea, t = thickOf(s), P = s.paint, big = made && ['build', 'hut'].includes(made.c.kind), need = made ? (big ? 60 : 30) : 16, left = r2(s.water - need), fewerPot = { [full.id]: left > 4 ? dress(full, { ...s, water: left, paint: { ...P, load: r2(P.load * left / s.water) } }) : empty(s) }, on = made ? made.c : other;
    if (made && (!['own', 'build', 'cairn', 'bench', 'chime', 'lantern', 'hut'].includes(on.kind) || on.kind === 'build' && !on.done && !(on.stage > 0))) return null;
    const soaks = made ? !(on.mats || []).every((k) => ['stone', 'firedclay', 'metal', 'glass', 'bone'].includes(k)) || !(on.mats || []).length : SOAKS.includes(kindOf(nm(on)).id), hold = P.bind > 0.7 ? 0.92 : r2(Math.min(0.9, Math.max(P.bind, soaks ? (P.dust ? 0.5 : 0.65) : 0.12)));
    if (on.tarred && P.bind < 0.7) return R({ fact: 'It ran together into beads and rolled off. The black under it was as black as before.' });
    const a = r2(Math.min(1, (0.3 + 0.75 * t) * Math.min(1, s.water / need) * (P.grit ? 0.8 : 1))), base = on.painted && on.painted.a > 0.3 ? mixOf(on.painted.c, P.c, Math.min(1, a + 0.15)) : P.c, painted = { c: base, a: Math.max(a, 0.3), hold, keep: P.keep, at: now, ...(P.dust ? { dust: 1 } : {}) };
    const fact = `He put it on with his fingers, ${big ? 'as high as he could reach' : 'and turned it to get at the other side'}. ${t < 0.35 ? `It was thin, and only left a ${colourWord(P.c)} stain.` : P.grit ? `It went on ${colourWord(P.c)}, in scratches, with bare places between them where the crumbs had dragged.` : `It is ${colourWord(base)} now, wet and shining, with the lines of his fingers in it.`}${soaks ? ' It sank in as he watched.' : ' It lay on top and did not sink in.'}`;
    return made ? R({ edit: fewerPot, patch: { id: on.id, painted }, fact }) : R({ edit: { ...fewerPot, [on.id]: { painted } }, fact });
  }
  // dry colour rubbed straight on to a thing
  if (!pot && cols.length && other && !stone && ONTO.test(said) && !PICTURE.test(said) && /\b(paint\w*|colou?r\w*|stain\w*|dye|all over)\b/i.test(said) && !/\b(?:a|any|its|the) marks?\b/i.test(said)) { const [i, c] = cols[0], wetly = !c.dust; return join(R(wear(i)), { edit: { [other.id]: { painted: { c: c.c, a: wetly ? 0.6 : 0.45, hold: wetly ? (SOAKS.includes(kindOf(nm(other)).id) ? 0.55 : 0.1) : 0.05, keep: c.keep, at: now, ...(c.dust ? { dust: 1 } : {}) } } }, fact: wetly ? `The juice ran where it liked, and most of it was on his hands. The ${bare(nm(other))} is ${colourWord(c.c)} in patches.` : `It left some of itself behind, ${colourWord(c.c)} and dusty. When he drew a finger over it, the finger was ${colourWord(c.c)} as well.` }); }
  if (!cols.length && !(full && (ash || putty || binder))) return null;
  const wants = !!full || FOR.test(said), said2 = GRIND.test(said) || MIX.test(said); if (!said2) return null;
  // ground dry between stones
  if (!pot && cols.some(([, c]) => c.dust && !c.fine) && GRIND.test(said) && (wants && !/\brub\w*\b/i.test(said) || DUSTY.test(said)) && !(items.some(holds) && /\b(water|wet)\b/i.test(said))) {
    if (!stone) return R({ fact: 'He pressed it in his hands. It broke into crumbs and coloured his palms, and the crumbs would not get any smaller.' });
    const [i, c] = cols.find(([, x]) => x.dust && !x.fine), w = colourWord(c.c), { fine, ...pig } = c; return join(R(lessOf(i)), { made: [{ name: `some fine ${w} powder`, note: 'Ground until there was no grit left in it to feel. It goes into every line of his fingers.', traits: ['soft', 'light', 'dry'], wet: 5, model: heap(c.c), kept: { pig, pigLeft: 3 } }], fact: `He rubbed it round and round under the ${bare(nm(stone))}. It squeaked at first, and then it whispered, and then there was only ${w} dust, as soft as flour.` });
  }
  if (!wants || !full && SHOWS.test(said) && !/\b(paint|ink|dye)\b/i.test(said) || !pot && !/\b(in|into|inside|water|juice)\b|\b(?:mak\w*|for|as) (?:\w+ ){0,3}(?:paint|ink|dye|colou?r)/i.test(said)) return null; // pressing a berry on a thing to see what it leaves is another matter
  // in water, or in its own juice
  let use = {}, v = pot, how = ''; const source = freshAt(p, m), vessel = v || items.find((i) => holds(i));
  if (!vessel) { if (!GRIND.test(said) && !/\b(water|wet)\b/i.test(said)) return null; return join(R(cols[0] ? lessOf(cols[0][0]) : {}), { fact: `It made a wet ${cols[0] ? colourWord(cols[0][1].c) : ''} smear, and ran off the edge, and there was nothing for it to stay in. His hands are ${cols[0] ? colourWord(cols[0][1].c) : 'wet'} up to the wrists.` }); }
  if (!v && kindOf(nm(vessel)).id === 'clay' && !vessel.fired && !vessel.tarred) return R({ fact: 'The wet went into the side of it, and the side went soft under his thumb. He stopped, and tipped it out before it could go through.' });
  const juicy = cols.some(([, c]) => !c.dust), s0 = v ? v.sea : { pot: vessel.name, model: vessel.model || null, salt: 0, at: now, water: 0 }; let P = s0.paint ? { ...s0.paint } : null, water = s0.water;
  if (!v) { if (cols.every(([, c]) => c.dust)) { if (!source || atSea(p) && !source) return R({ fact: 'It lay in the bottom, dry. It would not go together into anything.' }); water = 45; how = `He dipped a little water into the ${bare(vessel.name)}. `; } else water = juicy ? 26 : 45; }
  for (const [i, c] of cols) {
    const grit = c.dust && !c.fine && !(stone && GRIND.test(said)) ? 1 : 0, had = P ? P.load : 0; use = join(use, lessOf(i));
    P = { c: P ? mixOf(P.c, c.c, c.c === '#ece8dc' ? 0.5 : 0.8 / (had + 0.8)) : c.c, load: r2(had + (grit ? 0.45 : 0.75)), keep: P ? Math.min(P.keep, c.keep) : c.keep, bind: Math.max(P ? P.bind : 0, c.sticks), dust: (P && P.dust) || c.dust ? 1 : 0, ...(grit || (P && P.grit) ? { grit: 1 } : {}), ...(c.berry || (P && P.berry) ? { berry: 1 } : {}) };
  }
  if (P && stone && GRIND.test(said) && P.grit) P = { ...P, grit: undefined };
  let turned = false; if (P.berry && !P.blue && (ash || s0.ash)) { turned = true; P = { ...P, c: mixOf(P.c, BLUE, P.dust ? 0.5 : 0.85), blue: 1 }; } if (ash) use = join(use, { used: [ash.id] });
  if (binder) { P = { ...P, bind: 0.95 }; use = join(use, { used: [binder.id] }); }
  if (putty) { P = { ...P, bind: P.dust ? 1 : P.bind, c: mixOf(P.berry ? BLUE : P.c, '#ece8dc', 0.45), ...(P.berry ? { keep: 0.1 } : {}), load: r2(P.load + 0.4) }; use = join(use, putty.putty > 1 ? { edit: { [putty.id]: { putty: putty.putty - 1 } } } : { used: [putty.id] }); }
  const next = { ...s0, water: Math.max(water, 20), fresh: undefined, ash: undefined, paint: P }, w = colourWord(P.c), t = thickOf(next), names = cols.map(([i]) => (isCoal(i) ? 'charcoal' : bare(nm(i)))).join(' and ');
  const went = turned ? `As he stirred, the red went out of it. It turned ${w}, all in a moment, from where the ${ash ? 'ash' : 'grey water'} was outward.` : putty ? `The white took up the colour, and it is a thick ${w} cream now.` : binder && !cols.length ? 'It went thicker, and clung to his finger in a string.' : juicy ? `The skins burst, and the juice ran out ${w}.` : P.grit ? 'Some of it coloured the water, and the rest sank to the bottom in crumbs.' : `It went in, and the water turned ${w} all the way through.`;
  return join(R(use), { edit: { [vessel.id]: dress(vessel, next) }, fact: `${how}${cols.length ? `He ${GRIND.test(said) ? 'crushed and stirred' : 'stirred'} the ${names} in. ` : ''}${went} ${t < 0.35 ? 'It is thin, and drops ran off his finger and left hardly anything.' : 'What was on his finger stayed there when he shook it.'}` });
}
// what he sees of his own colour on what stands about him
export function paintLines(sim, m, now) { const p = life.pose(sim, now); return p.sleeping ? [] : (m.creations || []).filter((c) => c.painted && Number.isFinite(c.x) && near(c, p) < 4).slice(0, 3).map((c) => `[${c.id}] ${c.name || 'what you made'} is ${paintText(c).replace(/^, (?:with|painted) ?/, (x) => (/with/.test(x) ? 'standing there with ' : 'painted '))}.`); }
export const facts = (items) => [
  ...(items.some((i) => i.sea && i.sea.paint) ? ['- The coloured stuff in the pot marks whatever it touches. Earth and charcoal in plain water dry to dust that rubs off anything smooth; with something sticky in it, it holds. Juice only stains.'] : []),
  ...items.filter((i) => i.painted).map((i) => `- ${i.id} is coloured already${paintText(i)}. That is only on its outside.`),
];

// ---- what becomes of it ---- rain takes off what does not hold, and light what does not last. h: hours
export function worn(P, air, day, h, baked) {
  if (baked && !P.baked) return P.keep >= 1 && P.c !== '#2b2724' && P.dust || P.lime ? { ...P, hold: 1, baked: 1 } : null; // a fire burns juice and black away, and earth into the clay
  const off = h * ((air.water ? 1.5 : air.rain * 0.09) * (1 - Math.min(1, P.hold)) + day * 0.022 * (1 - P.keep)), a = P.a - off; return off <= 0 ? P : a < 0.08 ? null : { ...P, a: Math.round(a * 10000) / 10000 };
}
export function paintStep(sim, m, now) {
  const h = Math.min(3, (now - (m.paintAt || now)) / H), some = (l) => (l || []).some((i) => i.painted), items = m.workshop && m.workshop.items; if (!some(m.pack) && !some(m.out) && !some(items) && !some(m.creations)) return m.paintAt ? { ...m, paintAt: undefined } : m; if (m.paintAt && h < 0.08) return m;
  const p = life.pose(sim, now), w = m.weather || {}, light = life.daylight(now); let events = m.events || [];
  const f = (carried) => (i) => {
    if (!i.painted) return i; const roof = carried || life.inHome(i) || life.inShed(i) || life.inCafe(i, 0) || i.place === 'burrow', air = airAt(w, roof ? 'indoors' : liesAt({ place: 'open', ...i })), P = worn(i.painted, { ...air, water: !roof && air.water }, roof ? light * 0.15 : light, h, !!i.fired && !!i.painted.at && i.at > i.painted.at); if (P === i.painted) return i;
    if (!P && !carried && !p.sleeping && Number.isFinite(i.x) && near(i, p) < 5) events = [...events, { t: now, kind: 'weathered', label: `saw that the ${colourWord(i.painted.c)} has gone from ${i.name || 'what he painted'}`, text: i.painted.keep < 0.9 && !air.rain ? 'It was paler every day, and now there is none.' : 'The rain has had it. There is a little colour on the ground underneath.' }].slice(-400);
    return { ...i, painted: P || undefined };
  };
  const g = (l, c) => (some(l) ? l.map(f(c)) : l); return { ...m, paintAt: now, events, ...(m.pack ? { pack: g(m.pack, true) } : {}), ...(m.out ? { out: g(m.out, false) } : {}), ...(m.creations ? { creations: g(m.creations, false) } : {}), ...(m.workshop ? { workshop: { ...m.workshop, items: g(items, true) } } : {}) };
}
