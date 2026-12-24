// A sharp stone on the end of a stick, and a stick that flies. Whether he ever puts one on the other is up to him: nothing here is told to him, and there is no recipe.
// When the island has said that a thing held, this keeps it one thing, remembers how well it was fastened, and settles how it does in the water and in the air.
import { oneLess } from './joined.js';
import { traitsOf } from './props.js';
import { kindOf, wetOf } from './weathering.js';
const DAY = 86_400_000, r2 = (v) => Math.round(v * 100) / 100, bare = (n) => String(n || '').replace(/^(an?|the|some|my|his)\s+/i, '').trim(), cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const TIPPED = /\b(?:spears?|harpoons?|arrows?(?!\s*heads?\b)|\w+-tipped|tipped with)\b/i; // one of these is a stick with something on it, whatever it is tipped with
const STONEY = /\b(flint|flakes?|chips?|chipped stone|obsidian|slate|quartz|stone (?:tip|point|head)|arrow ?heads?)\b/i;
const BINDER = /\b(vines?|cord|twine|string|strips?|strands?|thong|rope|fib(?:re|er)s?|sinews?|gut|rawhide|withy|withies|tendril|lace)\b/i, GLUE = /\b(resin|pitch|sap|gum|glue|wax|tar)\b/i, FEATHER = /\bfeathers?\b/i;
const FAIL = /\b(slip(?:s|ped)|fell (?:apart|off|away|out)|came (?:loose|undone|apart|away|off)|would not (?:hold|stay|tie)|(?:did|does) not (?:hold|stay)|snapped|let go|dropped off)\b/i;
const HOLD = /\b(lashed|bound|tied|wound|wrapped|wedged|fastened|fixed|stuck|glued|pushed|jammed|set|seated|tipped|hafted|holds?|held)\b/i, FASTEN = /\b(tie|tying|bind|binding|lash\w*|fasten\w*|attach\w*|fix\w*|wedg\w*|haft\w*|stick (?:it|the|a|one)|put|push|set|glue|jam|wind|wrap|join\w*|make|making|spear|arrow|tip|head)\b/i;
export const isArrow = (i) => !!i && /\barrows?\b(?!\s*heads?)/i.test(i.name || '') && !/\b(broken|snapped)\b/i.test(i.name) || !!(i && i.fletch);
export const isSpear = (i) => !!i && !isArrow(i) && (/\b(spear|harpoon)\b/i.test(i.name || '') && !/\b(broken|snapped)\b/i.test(i.name) || !!i.tip);
export const isBow = (i) => !!i && /\bbow\b/i.test(i.name || '') && !/\b(drill|broken|cracked|unstrung|ribbon|fiddle|snapped)\b/i.test(i.name);
const isShaft = (i) => !!i && !(i.n > 1) && !isBow(i) && /\b(stick|shaft|rod|pole|branch|twig|sapling|reed|stem|arrow|spear)\b/i.test(i.name || '') && !/\b(bundle|cross|sticks)\b/i.test(i.name);
const isPoint = (i) => !!i && !TIPPED.test(i.name || '') && STONEY.test(i.name || '') && (traitsOf(i).includes('sharp') || /\b(flakes?|chips?|heads?|point)\b/i.test(i.name));
// what is on the end of it. One that was named and not remembered is taken to be middling
export const tipOf = (i) => (!i ? null : i.tip !== undefined ? i.tip : TIPPED.test(i.name || '') && STONEY.test(`${i.name} ${i.note || ''}`) ? { fast: 0.5, edge: 4, small: isArrow(i), tie: 'cord' } : null);
const feathered = (i) => !!(i && (i.fletch || /\b(feather\w*|fletch\w*)\b/i.test(`${i.name} ${i.note || ''}`)));
// how tight it sits now: green stems shrink as they dry and leave the stone rattling; skin and sinew draw up
export const grip = (t, now) => (!t ? 0 : Math.max(0, Math.min(1, t.fast + (t.tie === 'green' && now - (t.at || now) > 3 * DAY ? -0.25 : t.tie === 'hide' && now - (t.at || now) > DAY ? 0.15 : 0))));
const tieKind = (i) => (!i ? null : /\b(rawhide|hide|sinews?|gut)\b/i.test(i.name) ? 'hide' : kindOf(i.name).id === 'fibre' && wetOf(i) > 40 ? 'green' : 'cord');
const chipHeap = (n) => ({ chips: n, note: `${n} thin chip${n > 1 ? 's' : ''} knocked off flint. Too small to hold as a blade, but each has an edge` });

// after the island has spoken: if the stone or the feather stayed on, it is one thing now, and the pieces are in it
export function join(v, items, req) {
  if (!v) return v; const said = String(req.intent || ''), told = [v.what, ...v.items.flatMap((x) => [x.name, x.note]), ...v.changes.map((c) => c.now)].join('. '); if (FAIL.test(told)) return v;
  const shaft = items.find((i) => i.tip || i.fletch || isArrow(i) || isSpear(i)) || items.find(isShaft); if (!shaft || shaft.n > 1) return v;
  const point = items.find((i) => i !== shaft && isPoint(i)), quill = items.find((i) => i !== shaft && FEATHER.test(i.name || '')), tie = items.find((i) => i !== shaft && i !== point && BINDER.test(i.name || '') && !(i.n > 1)), glue = items.find((i) => i !== shaft && GLUE.test(i.name || '')), had = tipOf(shaft);
  // only held fast if it is said to be: a flake that cut a notch in the stick is still a flake in his hand
  const seen = [...v.items.flatMap((x) => [x.name, x.note]), ...v.changes.map((c) => c.now), v.what].join('. '), on = (i, re) => !!i && (v.usedUp.includes(i.id) || (FASTEN.test(said) && re.test(seen) && HOLD.test(seen) && !!(tie || glue || /\b(split|notch\w*|slot|cleft)\b/i.test(`${said} ${shaft.name} ${shaft.note || ''}`)) && !/^\W*(?:to )?(?:cut|carve|whittle|shave|scrape|sharpen|saw|split|notch)\b(?!.*\b(?:tie|bind|lash|fasten|fix|attach|wedge|push|set)\b)/i.test(said)));
  const stone = on(point, STONEY), plume = on(quill, /\b(feather\w*|fletch\w*|quill|vane)\b/i), again = !stone && !plume && had && tie && HOLD.test(seen) && /\b(tie|bind|lash|wind|wrap|tighten|fasten|again|re-?\w*)\b/i.test(said);
  if (!stone && !plume && !again && !((had || shaft.fletch) && v.usedUp.includes(shaft.id) && v.items.length)) return v;
  const notch = /\b(split|notch\w*|slot|cleft)\b/i.test(`${said} ${v.what} ${shaft.note || ''}`), kind = tieKind(tie), fast = r2(Math.min(0.95, 0.45 + (kind === 'cord' || kind === 'hide' ? 0.15 : 0) + (notch ? 0.2 : 0) + (glue ? 0.2 : 0)));
  const small = stone && /\b(chips?|small|tiny|heads?)\b/i.test(point.name), tip = stone ? { fast, edge: small ? 3 : 6, small, tie: kind || 'cord', at: req.now || 0 } : had ? { ...had, ...(again ? { fast: Math.max(fast, had.fast), tie: kind || had.tie, at: req.now || 0 } : {}) } : null, fletch = plume || feathered(shaft);
  const arrow = fletch || isArrow(shaft) || (/\barrow\b/i.test(said) && !/\bspear\b/i.test(said)), best = v.items.find((x) => TIPPED.test(x.name) || /\b(stick|shaft|rod|pole)\b/i.test(x.name)) || v.items[0], left = tie && !v.usedUp.includes(tie.id) ? oneLess(tie) : null;
  const name = best ? best.name : again ? shaft.name : arrow && (/\barrow\b/i.test(said) || isArrow(shaft) && /arrow/i.test(shaft.name)) ? (tip ? 'a flint-tipped arrow' : 'a feathered arrow') : fletch ? (tip ? 'a feathered stick with a flint tip' : 'a feathered stick') : /\bspear\b/i.test(said) ? 'a flint-tipped spear' : 'a flint-tipped stick';
  const note = best && best.note ? best.note : `${cap((v.changes.find((c) => c.id === shaft.id) || v.changes[0] || { now: v.what }).now).replace(/[.\s]*$/, '.')}`, own = (best && best.traits.length ? best.traits : ['long', 'stiff']).filter((t) => t !== 'hard' && t !== 'blunt');
  // of a little heap of chips only one goes in
  const heap = stone && point.chips > 1, gone = [shaft.id, ...(stone && !heap ? [point.id] : []), ...(plume ? [quill.id] : []), ...(tie && !left ? [tie.id] : []), ...(glue && v.usedUp.includes(glue.id) ? [glue.id] : [])];
  return { ...v, joined: left ? { id: tie.id, name: left.name } : null, usedUp: [...new Set([...v.usedUp.filter((id) => !(heap && id === point.id)), ...gone])], worn: v.worn.filter((id) => !gone.includes(id)), changes: v.changes.filter((c) => ![shaft.id, point && point.id, quill && quill.id, tie && tie.id].includes(c.id)),
    items: [{ name, note, traits: [...new Set([...own, ...(tip ? ['sharp'] : [])])].slice(0, 5) }, ...v.items.filter((x) => x !== best)].slice(0, 2), points: { name, tip, fletch, edit: heap ? { [point.id]: chipHeap(point.chips - 1) } : {} } };
}
// put what is known of it on the thing itself, and take the one chip out of the heap
export const settleIn = (pack, made, P) => { const it = made.find((x) => x.name === P.name); return pack.map((i) => (it && i.id === it.id ? { ...i, tip: P.tip, ...(P.fletch ? { fletch: true } : {}) } : P.edit[i.id] ? { ...i, ...P.edit[i.id] } : i)); };

// the stone after a knock: it chips, works loose, and in the end comes off
export function knock(i, now, rnd, hard) {
  const t = tipOf(i); if (!t) return null; const g = grip(t, now);
  if (rnd() < (1 - g) * (hard ? 0.4 : 0.2)) return { off: true, patch: { tip: null, name: isArrow(i) ? 'an arrow with nothing on the end' : 'a stick with slack binding round one end', note: 'The binding is still there. What it was wound round is not.', traits: traitsOf(i).filter((x) => x !== 'sharp'), model: undefined, handDrawn: false, hand: false, done: [], base: undefined } };
  const edge = Math.max(0, t.edge - (hard ? 1 : rnd() < 0.35 ? 1 : 0)), fast = r2(Math.max(0.1, t.fast - 0.04)), dull = edge === 0 && t.edge > 0;
  return { off: false, dull, patch: { tip: { ...t, edge, fast }, ...(dull ? { note: `The stone on the end is chipped blunt. ${i.note || ''}`.slice(0, 240), traits: [...traitsOf(i).filter((x) => x !== 'sharp'), 'blunt'] } : {}) } };
}
// how much better than a bare point it goes in and stays in
export const bite = (i, now) => { const t = tipOf(i); return !t ? 1 : t.edge > 0 ? 1.25 + 0.6 * grip(t, now) : 0.8; };

const SHOOT = /\b(shoot\w*|shot|loose (?:it|the|an|one)|let (?:it |the arrow |an arrow |one )?(?:fly|go)|fire (?:it|the|an|one|at)|send (?:it|the|an|one)|draw\w*|aim\w*)\b/i, THROW = /\b(throw\w*|hurl\w*|cast|fling\w*|toss\w*)\b/i, MAKING = /\b(tie|bind|lash|fasten|fix|attach|carve|whittle|sharpen|glue|make (?:a|an|the|another)|picture|drawing|spin\w*|twirl\w*|drill\w*|rub\w*|smok\w*|embers?|(?:light|make|start) (?:a )?fire|across|pluck\w*|hum\w*|sounds?|notes?|music)\b/i;
const QUILL = /\b(quill|hedgehog|frog|visitor|somebody|someone)\b/i, BEAST = /\b(birds?|jay|gull|crow|robin|wren|owl|heron|ducks?|hares?|rabbits?|mouse|mice|voles?|fox|deer|squirrel|snails?|beetles?|fl(?:y|ies)|moths?|butterfl\w+|fish|crabs?|animals?|creatures?)\b/i;
// loosing an arrow or throwing a spear. How it goes comes from how the thing is built, the wind, and how often he has done it. Nothing alive is ever hit
export function work(m, req, items, targets, weather, now, rnd = Math.random) {
  const said = String(req.intent || ''); if (MAKING.test(said)) return null;
  const bow = items.find(isBow), dart = items.find((i) => i !== bow && isArrow(i)) || items.find((i) => i !== bow && (isSpear(i) || isShaft(i))), shoot = !!bow && SHOOT.test(said), hurl = !shoot && THROW.test(said) && !!dart && (isSpear(dart) || isArrow(dart)); if (!dart || !(shoot || hurl)) return null;
  const n = (m.shots || {})[shoot ? 'bow' : 'arm'] || 0, R = (fact, o = {}) => ({ used: [], edit: {}, made: [], fact, shots: { ...(m.shots || {}), [shoot ? 'bow' : 'arm']: n + 1 }, ...o });
  if (QUILL.test(said) && !/\b(show|with quill|quill (?:watch\w*|see|sees)|for quill)\b/i.test(said)) return { ...R(`He had it up and ready, and saw who was at the other end of it, and put it down again.`), shots: m.shots || {} };
  if (shoot) { const t = traitsOf(bow), dead = t.includes('brittle') && !t.includes('springy'), slack = t.includes('soft') || /\b(slack|loose|sagging)\b/i.test(`${bow.name} ${bow.note || ''}`);
    if (dead && rnd() < 0.5) return R('He drew it back, and there was a crack like a nut, and the two halves of the bow hung from the cord.', { used: [bow.id], made: [{ name: 'a broken bow with its cord still on', note: 'Snapped across the middle, with dry white splinters.', traits: ['brittle', 'light', 'burns'], wet: wetOf(bow) }] });
    if (slack) return R('He drew it back and let go. The cord flapped, and the arrow fell off it onto his foot.'); }
  const mark = targets.find((t) => t.type !== 'fire'), name = mark ? bare(mark.name) : (/\bat (?:the|a|an|my|that|some) ((?:\w+ ){0,2}?\w+?)(?=$|[,.;]| (?:to|and|from|with|by|on|so|until)\b)/i.exec(said) || [])[1] || null, what = isArrow(dart) ? 'arrow' : isSpear(dart) ? 'spear' : 'stick';
  if (BEAST.test(name || '') || (!name && BEAST.test(said))) return R(`${shoot ? 'The cord hummed' : 'It left his hand'}, and whatever he had been looking at was already somewhere else. The ${what} stood in the ground where it had been.`);
  const tip = tipOf(dart), plume = feathered(dart), wind = (Number(weather.windKmh) || 0) > 30;
  // a bare stick has no weight in front and nothing to hold its tail straight
  if (shoot && !plume && rnd() < 0.75) return R(tip ? `It went off with its head down and its tail swinging round after it, and hit the ground side on, not far off.` : `It went end over end like a thrown twig, and came down flat.`);
  const skill = 1 - Math.exp(-n / 14), chance = Math.min(0.85, (0.1 + 0.6 * skill) * (shoot ? 1.1 : 1) * (tip ? 1.15 : 0.9) * (wind ? 0.6 : 1)), hit = !!name && rnd() < chance;
  const hard = hit && /\b(stone|rock|cairn|boulder|wall|slab|pebble|shrine)\b/i.test(name), k = hit || rnd() < 0.3 ? knock(dart, now, rnd, hard) : null, edit = k ? { [dart.id]: k.patch } : {}, after = !k ? '' : k.off ? ` When he ${hit ? 'pulled it out' : 'picked it up'} there was nothing on the end of it.` : k.dull ? ' The edge of the stone has gone.' : '';
  const back = k && k.off && !tip.small && rnd() < 0.6 ? [{ name: 'a sharp flint flake', note: 'struck off a piece of flint. It has a thin, sharp edge', traits: ['sharp', 'hard', 'brittle'], wet: 5 }] : [];
  if (hit) return R(`${shoot ? 'The cord hummed against his arm, and the arrow went' : `The ${what} went`} straight${plume && shoot ? ', turning a little as it flew' : ''}. ${hard ? `It struck the ${name} with a crack and sprang off.` : tip && tip.edge > 0 ? `It went into the ${name} and stood there, shaking.` : `It knocked against the ${name} and dropped.`}${after}${back.length ? ' He felt about in the grass until he found the stone.' : ''}`, { edit, made: back });
  if (!name) return R(`${shoot ? 'The cord hummed, and the arrow' : `The ${what}`} went up and over and came down a long way off, and he had to go and look for it.${after}`, { edit, made: back });
  if (shoot && rnd() < 0.12) return R(`It went wide of the ${name} and into the long stuff behind. He looked until he had looked everywhere twice.`, { used: [dart.id] });
  return R(`It went ${wind ? 'straight until the wind got hold of it, and then past' : rnd() < 0.5 ? 'over' : 'past'} the ${name}${shoot ? ', and the cord stung the inside of his arm' : ' and slid along the ground'}. He walked after it and brought it back.${after}`, { edit, made: back });
}
