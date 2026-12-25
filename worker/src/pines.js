// What a pine and a birch have to give besides wood: cones that shut in the damp and open when they dry, the dark heavy wood where a branch has been, full of resin, that burns
// even when it is wet; and white bark that folds without cracking while it is warm, and keeps water in. In early spring a birch with a cut in it drips. He is told none of this:
// he sees what comes of what he does.
import { wetOf } from './weathering.js';
import { alight } from './fire.js';
import { toolIn, WOODS } from './timber.js';
import { isPoint, isThread } from './sewing.js';
import { isResin, isTar } from './tar.js';
const nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|one|two|his)\s+/i, ''), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), r2 = (v) => Math.round(v * 100) / 100;
const H = 3600_000, D = 24 * H, R = (o) => ({ used: [], edit: {}, made: [], ...o }), part = (shape, size, pos, color, rot = [0, 0, 0]) => ({ shape, size: size.map(r2), pos: pos.map(r2), rot: rot.map(r2), color });

// ---------- cones ----------
export const isCone = (i) => /\b(?:pine|fir) ?cones?\b/i.test(nm(i));
// 0 shut tight, 1 wide open. It goes by how wet they are and by nothing else
export const openOf = (i) => clamp((46 - wetOf(i)) / 26);
export const coneState = (i) => { const o = openOf(i); return o > 0.7 ? 'open' : o < 0.3 ? 'shut' : 'between'; };
export const coneModel = (i) => ({ v: 3, bit: { k: 'cone', open: Math.round(openOf(i) * 4) / 4, n: /\b(two|pair|some|few|cones)\b/i.test(nm(i)) ? 2 : 1 }, parts: [] });
export const coneNote = (i) => ({ open: 'Every scale stands out from the next, and there is dark space between them.', shut: 'Every scale is folded down flat over the one below. It is as hard and close as an egg.', between: 'The scales are neither open nor shut.' })[coneState(i)] + (i.picked ? ' There is nothing left between them.' : '');
// he notices when one that he has by him has changed since he last looked
export function coneStep(m, now, keep = 400) {
  if (!(m.pack || []).some(isCone)) return m; const events = []; const pack = m.pack.map((i) => {
    if (!isCone(i)) return i; const s = coneState(i); if (s === 'between' || i.cone === s) return i;
    if (i.cone) events.push({ t: now, kind: 'weathered', label: `noticed that ${i.name} in my pack ${/s$/i.test(i.name) ? 'have' : 'has'} ${s === 'open' ? 'opened' : 'shut'}`, text: s === 'open' ? 'All the scales stand out again. Nobody did it.' : 'The scales have folded down flat, every one. It is damp out.' }); return { ...i, cone: s };
  });
  return pack.some((i, k) => i !== m.pack[k]) ? { ...m, pack, ...(events.length ? { events: [...(m.events || []), ...events].slice(-keep) } : {}) } : m;
}
const DRY = /\b(warm\w*|dry\w*|heat\w*|near the fire|by the fire|next to the fire|beside the fire|close to the fire|open\w*)\b/i, SEEDS = /\b(shak\w*|tap\w*|knock\w*|pick\w*|pull\w*|pr(?:y|ise|ising|ying)\b|bang\w*|seeds?|between|inside|look in|empty|bend|break\w*)\b/i, INTO = /\b(?:in|into|on|onto)\b[^.]{0,14}\b(?:fire|flames?|embers?)\b/i;
function cones(m, req, items, fire) {
  const c = items.find(isCone); if (!c || INTO.test(req.intent)) return null; const said = req.intent, s = coneState(c), many = /s$/i.test(nm(c)), it = many ? 'them' : 'it';
  if (fire && DRY.test(said) && s !== 'open') return R({ edit: { [c.id]: { wet: 12, cone: 'open' } }, fact: `He set ${it} down where the warmth came. For a while there was nothing. Then a tick, and another, and one by one the scales lifted and stood out, until ${many ? 'they were' : 'it was'} twice as big round as before.` });
  if (/\b(dip|soak|wet|water|puddle|pond|stream)\w*/i.test(said) || !SEEDS.test(said)) return null;
  if (s !== 'open') return R({ fact: `Nothing came out. The scales lay flat and tight over each other, and when he got a claw under one it sprang back.` });
  if (c.picked) return R({ fact: 'Nothing fell out this time.' });
  return R({ edit: { [c.id]: { picked: true } }, made: [{ name: 'a few small winged seeds', note: 'They were lying in pairs between the scales. Each has a thin brown wing on it, and when one is dropped it spins all the way down. Under the skin they are white, and taste faintly of the tree.', traits: ['small', 'light'], model: { v: 3, bit: { k: 'seeds' }, parts: [] }, wet: 12 }], fact: 'Small things fell out from between the scales, and did not drop straight. They came down spinning.' });
}

// ---------- the wood that is full of resin ----------
const KNOT = /\b(knots?|knotty|dead branch\w*|old branch\w*|broken branch\w*|branch (?:end|stub)s?|stubs?|dark(?:er|est)? (?:wood|part|bit|heart)|orange wood|red(?:der)? wood|sticky (?:wood|part|bit|splinters?)|heart\w*|heav(?:y|ier) (?:wood|bit|part)|where (?:a|the|its|old) \w*\s?branch\w*)\b/i, CUTS = /\b(cut\w*|chop\w*|split\w*|carv\w*|dig\w*|pris\w*|pry\w*|hack\w*|take|get|shav\w*|slic\w*|break\w*|lever\w*|chip\w*|knock\w*|work\w*|scrap\w*)\b/i;
export const isFat = (i) => !!(i && i.fat);
const SPLINTERS = { v: 1, parts: [[-0.09, 0.1, 0.05], [0, -0.05, -0.02], [0.1, 0.12, 0.1], [0.05, 0.02, -0.1], [-0.04, -0.12, 0.08]].map(([z, a, y], k) => part('box', [0.44 - 0.03 * k, 0.04, 0.035], [0.01 * k, 0.03 + Math.max(0, y) * 0.5, z], ['#a8521f', '#c06a2a', '#8c3f19', '#b85f22', '#9c4a1c'][k], [0, a, 0])) };
function heart(m, tree, req, items, now, room) {
  if (!tree || tree.kind !== 'pine') return null; const S = (m.trees || {})[tree.id] || {}, stump = S.down && !(S.logs > 0), old = stump && now - S.down > 2 * D; if (!CUTS.test(req.intent) || !(KNOT.test(req.intent) || (old && /\bstump|root\b/i.test(`${req.intent} ${(req.on || []).join(' ')}`)))) return null;
  const tool = toolIn(items); if (!tool || tool.power < 0.05) return null; const edge = { [tool.item.id]: { edge: r2(Math.max(0, (tool.item.edge ?? 1) - 0.12)) } };
  if (S.fat && now - S.fat < 6 * D) return R({ edit: edge, fact: 'He went round it looking for more. What is left there is pale and light, and only a little sticky.' });
  if (room < 1) return R({ fact: 'He found the place, dark and hard, but he had no hand free to carry anything off.' });
  return R({ edit: edge, trees: { ...(m.trees || {}), [tree.id]: { ...S, fat: now } }, made: [{ name: 'some dark sticky splinters', note: `${stump ? 'Out of the middle of an old stump.' : 'From the place where a branch used to be.'} Orange-red, much heavier than the rest of the wood, and nearly see-through at the thin edges. They smell so sharp that it gets behind his eyes.`, traits: ['sticky', 'heavy', 'burns'], model: SPLINTERS, wet: 10, kept: { fat: 1, wood: 'pine' } }], fact: `${stump ? 'The outside of the stump crumbled away under the edge. Inside it was hard, and dark orange.' : 'The pale wood stopped, and there was a hard dark orange place where the branch had grown out.'} The edge gummed up. It came off in long heavy splinters, and drops of water stood on them and would not go in.` });
}

// ---------- white bark ----------
export const isBirchBark = (i) => !i.box && !i.dressed && /\bbark\b/i.test(nm(i)) && (i.wood === 'birch' || /\b(birch|white|papery)\b/i.test(nm(i))) && !/\b(cord|thread|string|twine|pad|fibres?|shreds?|strands?|strips?|cup|bowl|box|basket|pouch|mitten)\b/i.test(nm(i));
const STICK = (i) => /\b(sticks?|branch|rod|pole|stake|handle|shaft|stave)\b/i.test(nm(i)) && !/\b(bow|arrow|spear|drum|drill)\b/i.test(nm(i)), BIND = (i) => isThread(i) || /\b(cord|string|twine|vines?|strips?|laces?|rawhide|sinew|withy|withies|roots?)\b/i.test(nm(i));
const HOLDS = [['sewn', (l) => l.some(isPoint) && l.some(isThread), 'stitched'], ['tied', (l) => l.some((i) => BIND(i) && !isBirchBark(i)), 'tied'], ['stuck', (l) => l.some((i) => isTar(i) || isResin(i)), 'stuck'], ['pinned', (l) => l.some((i) => /\b(thorns?|spines?|pegs?|splinters?|split sticks?|twigs?|clips?)\b/i.test(nm(i))), 'pinned']];
const FOLD = /\b(fold\w*|bend\w*|crease\w*|roll\w*|curl\w*|shape\w*|turn\w* up|tuck\w*|make|form\w*|into a)\b/i, THING = /\b(box|cup|bowl|basket|dish|tray|tub|trough|case|pot|scoop|vessel|container|bucket|something to (?:hold|carry|keep|drink))\b/i;
// no two come out alike: it goes by the sheet, by what he said he wanted, and by what holds it
const seed = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
export function boxModel(B) {
  const { w, d, h, round, held, tar } = B; if (round) return { v: 3, bit: { k: 'round', w, h, held, ...(tar ? { tar: 1 } : {}) }, parts: [] };
  const out = '#e9e2d3', ins = '#c9925c', line = '#6b5a4a', t = 0.022, parts = [];
  parts.push(part('box', [w, t, d], [0, t / 2, 0], ins)); for (const s of [1, -1]) { parts.push(part('box', [w, h, t], [0, h / 2, (s * d) / 2], out, [s * 0.1, 0, 0]), part('box', [t, h, d], [(s * w) / 2, h / 2, 0], out, [0, 0, -s * 0.1]), part('box', [w * 0.94, h * 0.92, t * 0.5], [0, h / 2, (s * d) / 2 - s * t * 0.7], ins, [s * 0.1, 0, 0]), part('box', [t * 0.5, h * 0.92, d * 0.94], [(s * w) / 2 - s * t * 0.7, h / 2, 0], ins, [0, 0, -s * 0.1])); for (const [x, y] of [[-0.3, 0.35], [0.1, 0.65], [0.32, 0.3]]) parts.push(part('box', [0.07, 0.01, 0.006], [x * w, h * y, s * (d / 2 + 0.013)], line)); for (const z of [1, -1]) parts.push(part('box', [w * 0.2, h * 0.75, t], [(s * w * 0.42), h * 0.45, z * (d / 2 + 0.018)], '#ddd3bf', [z * 0.1, 0, s * 0.18])); }
  if (held === 'tied') for (const s of [1, -1]) parts.push(part('box', [w * 1.07, 0.028, 0.022], [0, h * 0.72, s * (d / 2 + 0.04)], '#8a7446'), part('box', [0.022, 0.028, d * 1.07], [s * (w / 2 + 0.03), h * 0.72, 0], '#8a7446'));
  else if (held === 'sewn') for (let i = 0; i < 5; i++) parts.push(part('cylinder', [0.012, 0.06, 0.012], [w * 0.36, h * (0.15 + i * 0.17), d / 2 + 0.035], '#8f7d5a', [0, 0, i % 2 ? 0.6 : -0.6]));
  else if (held === 'pinned') for (const s of [1, -1]) parts.push(part('cylinder', [0.02, 0.15, 0.02], [s * w * 0.4, h * 0.8, d / 2 + 0.04], '#7a5c3a', [0, 0, 1.2]));
  if (tar || held === 'stuck') for (const s of [1, -1]) parts.push(part('box', [0.05, h * 0.85, 0.02], [s * w * 0.45, h / 2, d / 2 + 0.028], '#2a1f19'));
  return { v: 1, parts };
}
function folding(m, sim, req, items, fire) {
  const b = items.find(isBirchBark); if (!b || !FOLD.test(req.intent) || !THING.test(req.intent)) return null; const said = req.intent, rest = items.filter((i) => i !== b), warm = fire || Number((sim.weather || {}).tempC ?? 10) >= 20 || /\b(hot|warm)\b[^.]*\bwater\b/i.test(said);
  if (!warm && wetOf(b) < 45) return R({ edit: { [b.id]: { name: 'a cracked sheet of white bark', cracked: true, wood: 'birch' } }, fact: 'It bent, and bent, and then it cracked straight across along the fold with a sound like a snapped twig. It was as stiff as a shell in the cold.' });
  if (b.cracked) return R({ fact: 'It folded again along the old crack and the piece came off in his hand. It will not hold a corner.' });
  const held = (HOLDS.find(([, f]) => f(rest)) || [])[0]; if (!held) return R({ fact: `${fire ? 'In the warmth it went limp, and folded over like a leaf, and did not crack.' : 'It folded over like a leaf, and did not crack.'} The corners stood up as long as he held them. When he let go they came slowly open again.` });
  const s = seed(`${b.id}${b.at || ''}`), small = /\b(small|little|tiny|cup|scoop)\b/i.test(said), deep = /\b(deep|tall|high|bucket)\b/i.test(said), flat = /\b(flat|shallow|tray|dish|wide)\b/i.test(said), round = /\b(round|roll\w*|curl\w*|cup|cone|scoop)\b/i.test(said), k = small ? 0.62 : 1, tar = rest.some(isTar) && held !== 'stuck';
  const B = { w: r2((0.46 + 0.16 * s) * k), d: r2((0.32 + 0.14 * ((s * 7) % 1)) * k), h: r2((deep ? 0.42 : flat ? 0.12 : 0.22 + 0.08 * ((s * 13) % 1)) * (small ? 0.85 : 1)), round, held, ...(tar ? { tar: 1 } : {}) }, tight = held === 'stuck' || tar || (!round && held !== 'sewn');
  const what = round ? (deep ? 'bark bucket' : 'bark cup') : flat ? 'flat bark tray' : 'folded bark box', spent = rest.filter((i) => held === 'tied' ? BIND(i) : held === 'stuck' ? isTar(i) || isResin(i) : held === 'pinned' ? /\b(thorns?|spines?|pegs?|splinters?|split sticks?|twigs?|clips?)\b/i.test(nm(i)) : isThread(i)).slice(0, 1), edit = {}, used = [b.id];
  for (const i of [...spent, ...(tar ? rest.filter(isTar).slice(0, 1) : [])]) { const n = i.tar || i.left; if (n > 1) edit[i.id] = i.tar ? { tar: n - 1 } : { left: n - 1 }; else if (!used.includes(i.id)) used.push(i.id); }
  const by = { sewn: 'The edge is sewn down.', tied: `It is held round the outside with ${bare(nm(spent[0]))}.`, stuck: 'The seams are stuck down, black and shining.', pinned: `The corners are pinned with ${bare(nm(spent[0]))}.` }[held];
  return R({ used, edit, made: [{ name: `a ${small && !round ? 'small ' : ''}${what}`, note: `${round ? 'One sheet of white bark curled round on itself, with the brown side in.' : 'One sheet of white bark with the corners folded over and not cut, brown side in.'} ${by} ${tight ? 'Water stays in it.' : 'Water finds its way out, a drop at a time, where the bark is joined.'}`, traits: ['light', 'hollow', ...(tight ? ['watertight'] : [])], model: boxModel(B), wet: 12, kept: { box: { ...B, tight }, wood: 'birch' } }], fact: `${fire ? 'In the warmth it went limp' : 'It went limp'}, and folded over without a crack. He turned it up ${round ? 'into a round' : 'at the corners'} and ${{ sewn: 'sewed it down', tied: 'tied it', stuck: 'stuck it down', pinned: 'pinned it' }[held]}, and when he let go it stayed as it was.${tight ? '' : ' Held up to the sky, there are small lights along the join.'}` });
}

// ---------- something to hold a flame ----------
const DRESS = /\b(tie|tied|ties|tying|bind\w*|bound|wrap\w*|wind\w*|wound|roll\w*|wedg\w*|push\w*|stick\w*|fix\w*|fasten\w*|lash\w*|put\w*|jam\w*|cover\w*|dress\w*|split\w*)\b/i, LIGHTS = /\b(torch|light\w*|flame|burn\w*|fire|glow\w*|dark|see (?:by|with|at night))\b/i, ON = /\b(?:on|onto|round|around|to|in|into|at)\b[^.]{0,30}\b(?:end|top|tip|stick|branch|rod|pole|split|cleft)\b/i;
export const BURNS = { fat: 1.5, tar: 2.5, bark: 0.6 }; // hours each kind of head burns for
function dressing(req, items) {
  const stick = items.find((i) => STICK(i) && !i.dressed && !i.ember), said = req.intent; if (!stick || !DRESS.test(said) || !(LIGHTS.test(said) || ON.test(said))) return null;
  const fat = items.find((i) => i !== stick && isFat(i)), bark = items.find((i) => i !== stick && isBirchBark(i)), head = fat || bark; if (!head || THING.test(said)) return null;
  const cord = items.find((i) => i !== stick && i !== head && BIND(i)), split = /\b(split|cleft|wedge\w*|push\w*|jam\w*)\b/i.test(said); if (!cord && !split) return R({ fact: `He laid the ${bare(nm(head))} against the end of the stick. It stayed as long as he held it there, and then it was on the ground.` });
  const kind = fat ? 'fat' : 'bark', name = fat ? 'a stick with dark splinters bound to its end' : 'a stick with white bark rolled round its end', col = '#7d6244', h = 0.92;
  return R({ used: [head.id, ...(cord && !split ? (cord.left > 1 ? [] : [cord.id]) : [])], edit: { ...(cord && !split && cord.left > 1 ? { [cord.id]: { left: cord.left - 1 } } : {}), [stick.id]: { name, dressed: kind, wood: stick.wood, note: `${split ? 'The end of the stick is split, and it is wedged in the split.' : `Bound on with ${bare(nm(cord))}, tight.`} ${fat ? 'The splinters stick out all round, orange and shining.' : 'It goes round many times, like a bud.'}`, model: { v: 1, parts: [part('cylinder', [0.05, h, 0.05], [-0.1, 0.04, 0], col, [0, 0, 1.5708]), ...(fat ? [0, 1, 2, 3, 4, 5].map((k) => part('box', [0.36, 0.035, 0.03], [0.4, 0.05 + 0.04 * Math.sin(k * 1.05), 0.045 * Math.cos(k * 1.05)], k % 2 ? '#a8521f' : '#c06a2a', [0, 0.06 * Math.cos(k * 1.05), 0])) : [part('cylinder', [0.17, 0.3, 0.17], [0.4, 0.085, 0], '#e9e2d3', [0, 0, 1.5708]), part('cylinder', [0.12, 0.31, 0.12], [0.4, 0.085, 0], '#c9925c', [0, 0, 1.5708]), part('box', [0.1, 0.012, 0.03], [0.4, 0.172, 0.01], '#6b5a4a')]), ...(split ? [] : [0.3, 0.46].map((x) => part('cylinder', [fat ? 0.14 : 0.185, 0.03, fat ? 0.14 : 0.185], [x, fat ? 0.05 : 0.085, 0], '#8a7446', [0, 0, 1.5708])))] } } }, fact: `${split ? 'He split the end of the stick a little way down and wedged it in, and the wood closed on it.' : 'He wound it on and pulled it tight.'} He shook it, and it stayed on.` });
}
// the kind of head that is on it, if it would go on burning with a flame while he walks
export const headOf = (stick, others) => stick.dressed || (stick.tarred ? 'tar' : null) || (isFat(stick) ? 'fat' : null) || (others.some((i) => i.tar || /\b(resin|pitch)\b/i.test(nm(i))) ? 'tar' : null);

// ---------- what drips in spring ----------
export const sapUp = (now) => { const d = new Date(now), k = d.getUTCMonth() * 31 + d.getUTCDate(); return k >= 31 + 20 && k <= 3 * 31 + 8; }; // from about the twentieth of February to the eighth of April
const SAP = /\b(hol(?:e|es)|drip\w*|sap|drink\w*|lick\w*|tast\w*|catch\w*|bore\w*|pierc\w*|prick\w*)\b/i;
function sap(m, tree, req, items, now) {
  if (!tree || tree.kind !== 'birch' || !sapUp(now) || !SAP.test(req.intent) || /\b(down|through|fell)\b/i.test(req.intent)) return null; const S = (m.trees || {})[tree.id] || {}; if (S.down) return null;
  const open = S.sap && now - S.sap < 4 * D; if (!open && !(toolIn(items) || {}).power && !items.some(isPoint)) return null;
  return R({ trees: { ...(m.trees || {}), [tree.id]: { ...S, sap: open ? S.sap : now, cut: S.cut || 0.02, side: S.side ?? 0 } }, belly: 3, wets: 9, fact: `${open ? 'The cut is still wet.' : 'He had hardly got through the bark when it began to run.'} Clear drops came one after another, quick as a slow count, and he put his mouth under them. It is water, and then a moment after it is a little sweet.` });
}

// one go at any of it. tree: the tree he is at, if there is one
export function work(m, sim, req, items, targets, here, tree, now, room) {
  if ((targets || []).some((t) => t.type === 'made')) return null; const fire = (m.fires || []).some((f) => alight(f) && Math.hypot(f.x - here.x, f.z - here.z) < 4);
  return cones(m, req, items, fire) || heart(m, tree, req, items, now, room) || folding(m, sim, req, items, fire) || dressing(req, items) || sap(m, tree, req, items, now);
}
