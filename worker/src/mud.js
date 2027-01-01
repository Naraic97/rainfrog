// Mud. It lies where water lies, there is more of it after rain, and in a dry spell it bakes hard where it is. Wet, it runs out between the fingers. Drying, it shrinks, and by itself
// it cracks; anything stringy worked through it holds it together. So it makes bricks, a skin for a woven wall, and an oven that goes on being hot when the fire in it is out. And the black
// kind, off the bottom of still water, is good for what grows. Nothing here is a recipe: he sees what came of what he did, and a few blades of grass where a crack stopped.
import * as life from '../../docs/life.js';
import { airAt, weather1, kindOf, wetOf } from './weathering.js';
import { alight } from './fire.js';
import { outcome } from './heat.js';
import { soilAt } from './water.js';
import { shut } from './ice.js';
import { isShelter } from './crafts.js';
import { SCREEN, upSoFar } from './shelter.js';
import { rotation } from '../../docs/shapes.js';
const H = 3600_000, KEEP = 400, r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bare = (n) => String(n || '').replace(/^(a|an|some|the|two|three|a few)\s+/i, ''), Cap = (s) => s.replace(/^\w/, (x) => x.toUpperCase());

// ---- where it is ----
const BED = { marsh: 0.7, shallows: 0.55, pond: 0.5, puddle: 0.32, stream: 0.4, lake: 0.45 }, BLACK = ['marsh', 'shallows', 'pond'], ENOUGH = 0.42;
// how much there is to be had at a place just now, 0 to 1. Anywhere else there is only what heavy rain has made of the path
export function mudAt(m, place) { if (place === 'springs') return 0.75; if (shut(m, place)) return 0; if ((life.PLACES[place] || {}).isle) return 0; const s = m.stream || {}, g = Number.isFinite(s.ground) ? s.ground : 0.4; if (place === 'stream' && !s.on) return g > 0.75 ? 0.45 : 0; return BED[place] ? clamp(BED[place] + 0.45 * g, 0, 1) : ['burrow', 'workshop', 'cafe', 'nook', 'shore', 'sands', 'ridge', 'peak', 'heath'].includes(place) ? 0 : g > 0.75 ? 0.45 : 0; }
export const MUD = /\bmud\b/i, isMud = (i) => !!i && !i.fired && kindOf(i.name).id === 'mud' && !/\b(stick|wood|from under the mud)\b/i.test(i.name || '');
export const isBricks = (i) => !!i && i.bricks > 0, lumpsOf = (i) => (isBricks(i) ? i.bricks / 4 : i.lumps || 1);
const CARRY = /\b(bowls?|cups?|pots?|jars?|jugs?|basins?|buckets?|baskets?|creels?|bark|hides?|leather|dish(?:es)?|troughs?|gourds?|bag|pouch|big (?:flat )?lea(?:f|ves)|slate|shells?|mat)\b/i, FULL = (i) => i.holds || i.sea || i.brew || i.lid, DIGS = /\b(shovel|spade|trowel|scoop|antler|hoe|flat stone|slab|pointed stick|sharp stick|shell)\b/i;
export const carrier = (items) => (items || []).find((i) => CARRY.test(i.name || '') && !FULL(i) && !/\b(crushed|broken|net|drum|snail|scrap|bits?)\b/i.test(i.name || '')) || null;
// the earth of the red towers. What built them has mixed it already, so it dries without cracking. Only the old empty one gives any: the others are lived in
export const TOWER = /\b(mud|earth|clay|soil|dirt|crumbs?|dust|towers?|mounds?)\b/i;
const towerEarth = (items) => { const by = carrier(items), lumps = by ? 4 : 2; return { item: { name: 'some red tower mud', note: `Knocked off the old empty tower. ${lumps > 2 ? `As much as the ${bare(by.name)} would hold` : 'Two armfuls'}, all in hard crumbs, fine and gritty with smooth bits of passage in it.`, traits: ['hard', 'dry', 'heavy', 'rough'], wet: 6, lumps, rich: true, temper: 1, tower: 1 }, fact: 'The living towers he left alone: something with a big dark head had come out to look at him. The old one was as hard as a stone, and gave way at its broken edge in crumbs and curved bits, with smooth little rooms inside it.' }; };
// what he comes away with. Wet mud in bare hands is one good lump by the time he has got anywhere
export function scoop(m, place, items) {
  if (place === 'mounds') return towerEarth(items);
  if (shut(m, place)) return { fact: 'The mud was under the ice. Where it came up to the bank it was as hard as a stone, with splinters of ice all through it.' };
  const a = mudAt(m, place); if (a < ENOUGH) return { fact: (life.PLACES[place] || {}).isle || ['burrow', 'workshop', 'cafe', 'nook', 'shore', 'sands', 'ridge', 'peak'].includes(place) ? 'There is no mud here to take.' : BED[place] && (m.stream || {}).ground < 0.25 ? 'What was mud has baked hard here. It has split into plates with their edges curled up, and it came away as dust.' : 'The ground here is only earth. It crumbled in his hand and fell through.' };
  const by = carrier(items), dig = (items || []).some((i) => DIGS.test(i.name || '')), black = BLACK.includes(place), lumps = by ? (a > 0.75 ? 4 : 3) : dig && a > 0.75 ? 2 : 1;
  return { item: { name: black ? 'some black mud' : place === 'springs' ? 'some warm yellow mud' : 'some brown mud', note: `${black ? 'Black, fine and slippery, with a smell of old leaves.' : place === 'springs' ? 'Smooth as cream and still warm. It colours whatever it touches.' : 'Brown and heavy, with grit in it.'} ${lumps > 2 ? `As much as the ${bare(by.name)} would hold.` : lumps > 1 ? 'Two good lumps of it.' : 'One lump, as much as stayed in his hands.'}`, traits: ['soft', 'wet', 'sticky', 'heavy'], wet: a > 0.85 ? 84 : 76, lumps, ...(black ? { rich: true } : {}) },
    fact: by ? `It came up with a suck, and he slapped it into the ${bare(by.name)} until that was full. Hardly any was lost.` : `It came up with a suck and at once began to run out between his fingers. What he has left is ${lumps > 1 ? 'two lumps' : 'one lump'}, and two arms black to the elbow.` };
}
export function gather(m, place, items) { const s = scoop(m, place, items); if (!s.item) return s; const { lumps, rich, ...i } = s.item; return { ...s, item: { ...i, lumps, ...(rich ? { rich } : {}) } }; }
// what the black mud of still water and the earth of the towers have in common
const feeds = (i) => (i.tower ? 'the red earth' : i.rich ? 'the black mud' : 'the mud');

// ---- ground that stands in water ---- not the rain that falls everywhere, but the edge of the pool itself. A channel only makes a place damp
export const bogged = (m, c) => soilAt({ stream: { ground: 0, level: 0 }, channels: [] }, c.x, c.z) > 0.9;
export const ROT_H = 20;
// for a crop, each round: hours its roots have stood in water, and whether that was the end of it
export function bogStep(m, c, share, dt) { if (!bogged(m, c)) return c.bog ? { bog: Math.max(0, c.bog - dt) } : {}; const bog = (c.bog || 0) + dt; return share < 0.15 && bog > ROT_H ? { bog, dud: true, rotted: true } : { bog }; }
export const bogRate = (c, share = 1) => (!((c.bog || 0) > 0) ? 1 : share < 0.15 ? 0.1 : c.bog > 6 ? 0.5 : 1); // a seed in water hardly stirs, so a warm spell does not carry it past rotting
export const bogLook = (c) => (c.rotted ? '' : (c.bog || 0) > 14 ? ', yellow low down, with its feet standing in water' : '');
// black mud he has worked into the ground somewhere is there for what he plants in it
export const fedBy = (m, c, now) => { if (c.fed) return null; const b = (m.mudBeds || []).find((q) => near(q, c) < 2.4 && now < q.until); return b ? { at: now, from: now + 10 * H, until: b.until } : null; };

// ---- what his hands do with it ----
const TAKE = /\b(scoop\w*|dig\w*|dug|gather\w*|collect\w*|take|get|fill\w*|pick\w*|fetch|grab\w*|bring)\b/i, MIX = /\b(mix\w*|knead\w*|tread\w*|trampl\w*|stir\w*|work\w*|press\w*|push\w*|fold\w*|stamp\w*|add\w*|put\w*|chop\w*|combin\w*|squash\w*|mash\w*|blend\w*)\b/i, SHAPE = /\b(bricks?|blocks?)\b/i, WETTING = /\b(wet\w*|soak\w*|soften\w*|damp\w*|water)\b/i;
const SMEAR = /\b(daub\w*|smear\w*|plaster\w*|cover\w*|press\w*|spread\w*|coat\w*|fill\w*|plug\w*|seal\w*|stop up|push\w*|pack\w*|slap\w*|put\w*|rub\w*|line|stuff\w*|build\w*|lay\w*|stack\w*|set\w*|pile\w*|mend\w*|patch\w*|fix\w*|close\w*|thicken\w*)\b/i, FEED = /\b(put|spread|dig|bury|feed|give|scatter|mix|lay|pile|heap|push|work|pack|press|tuck|cover)\w*\b/i, SOIL = /\b(ground|earth|soil|bed|patch|garden|where i(?:'ll| will)? plant)\b/i, BAKES = /\b(bak\w*|cook\w*|roast\w*|heat\w*|warm\w*|put\w*|set\w*|leav\w*|push\w*|slid\w*|lay\w*|dry\w*|plac\w*)\b/i, INFIRE = /\b(in|into|on|onto|by|over)\b[^.]{0,14}\b(fire|flames?|embers?)\b/i, DITCH = /\b(channel|ditch|trench|furrow|gully|gutter|canal)\b/i;
const stringy = (i) => !isMud(i) && !i.model?.rope && (['grass', 'fibre', 'moss', 'shavings'].includes(kindOf(i.name).id) || /\b(fur|wool|hair|down|fluff|straw|grass|reeds?|fib(?:re|er)s?)\b/i.test(i.name || '')) && !/\b(mat|basket|nest|rope|loop|cord|ring|bark|seeds?|drum|bow|cup|roots?)\b/i.test(i.name || '') && kindOf(i.name).id !== 'mud';
const isFood = (i) => (kindOf(i.name).id === 'food' || !!i.fungus || (kindOf(i.name).id === 'seed' && /\bnuts?\b/i.test(i.name || ''))) && !i.cooked && !i.brew;
export const wallish = (c) => !!c && !c.dismantleAt && !c.oven && ['own', 'build', 'hut'].includes(c.kind) && (isShelter(c) || SCREEN.test(c.name || '') || c.kind === 'hut' || c.kind === 'build' || /\b(wall|panel|door|wattle|lean-?to|shelter|hut|partition)\b/i.test(c.name || ''));
const named = (o) => (o.tower ? (o.bricks ? 'some red mud bricks' : 'some red tower mud') : o.bricks ? (o.temper ? 'some shaggy mud bricks' : 'some mud bricks') : o.temper ? 'some shaggy mud' : o.rich ? 'some black mud' : 'some brown mud');
const HAIRY = 'Bits of stem stick out of it all over.';
const lumpItem = (o) => ({ name: named(o), note: `${o.temper ? `Stiff, and it hangs together when he pulls at it. ${HAIRY}` : 'Smooth and heavy.'}`, traits: ['soft', 'sticky', 'heavy'], wet: r2(o.wet), kept: { lumps: o.lumps, mud: 1, ...(o.temper ? { temper: 1 } : {}), ...(o.rich ? { rich: true } : {}) } });
const brickItem = (o) => { const n = Math.max(2, Math.round(o.lumps * 4)); return { name: named({ ...o, bricks: n }), note: `${n} of them, as long as his hand and none quite like the next. ${o.temper && !o.tower ? HAIRY : 'Smooth on every side, with his finger marks along them.'}`, traits: ['soft', 'heavy'], wet: r2(o.wet), model: bricksModel(n, o.temper, o.tower), kept: { bricks: n, mud: 1, ...(o.temper ? { temper: 1 } : {}), ...(o.tower ? { tower: 1 } : {}) } }; };
const R = (o) => ({ used: [], edit: {}, made: [], ...o });
// takes so many lumps' worth out of a thing he holds
const less = (i, n) => { const left = r2(lumpsOf(i) - n); return left < 0.25 ? { used: [i.id] } : { edit: { [i.id]: isBricks(i) ? { bricks: Math.round(left * 4) } : { lumps: Math.max(1, Math.round(left)) } } }; };
const ruined = (i) => isBricks(i) && !i.fired && (i.marks || []).includes('slumped');
// Clay does on a wall, and with grass in it, what mud does. It is reckoned in lumps here, and in portions where he keeps it
const clayLump = (i) => !!i && !i.fired && !i.model?.pot && kindOf(i.name).id === 'clay' && /^(?:an? |some |the )?(?:(?:big|small|low|soft|wet|damp|grey|brown|plain|good|large|little) )*(?:(?:lump|heap|handful|ball)s? of )?(?:(?:soft|wet|damp|grey|brown) )*clay$/i.test(i.name || '');
export function work(m, sim, req, items, targets, here, place, now, room = 1) {
  const clay = items.find(clayLump), onWall = targets.some((t) => t.type === 'made' && wallish(t.c)), withGrass = !targets.length && items.length > 1 && items.some((i) => i !== clay && stringy(i)) && MIX.test(String(req.intent || ''));
  if (!clay || items.some((i) => isMud(i) || isBricks(i)) || !(onWall || withGrass)) return workMud(m, sim, req, items, targets, here, place, now, room);
  const got = workMud(m, sim, req, items.map((i) => (i === clay ? { ...i, name: 'some mud', lumps: Math.max(1, Math.round(i.left || 2)), left: undefined } : i)), targets, here, place, now, room), e = got && got.edit && got.edit[clay.id]; if (!got) return null;
  return { ...got, fact: String(got.fact || '').replace(/\binto the mud\b/g, 'into the clay').replace(/\bmud again\b/g, 'clay again'), ...(e && e.lumps ? { edit: { ...got.edit, [clay.id]: { left: e.lumps } } } : {}) };
}
function workMud(m, sim, req, items, targets, here, place, now, room = 1) {
  const said = String(req.intent || ''), all = `${(req.on || []).join(' ')} ${said}`, mud = items.find((i) => isMud(i) || isBricks(i)), made = targets.filter((t) => t.type === 'made').map((t) => t.c), oven = made.find((c) => c.oven);
  if (targets.some((t) => t.type === 'fire') || (!oven && INFIRE.test(said))) return null;
  if (oven && !mud) return intoOven(m, oven, req, items, now);
  if (!mud) { if (!(MUD.test(all) || (place === 'mounds' && TOWER.test(all))) || !(TAKE.test(said) || (place === 'mounds' && /\b(break\w*|chip\w*|knock\w*|scrap\w*|crumbl\w*|pull\w*|prise|hit\w*)\b/i.test(said))) || DITCH.test(said) || /\b(find|look|see|hear|creature|beetle|worm|tadpole)\w*\b/i.test(said)) return null; const s = scoop(m, place, items); if (!s.item) return R({ fact: s.fact }); if (room < 1) return R({ fact: 'It came up with a suck, and he had nowhere to put it. He let it go again.' }); const { lumps, rich, temper, tower, ...i } = s.item; return R({ made: [{ ...i, kept: { lumps, mud: 1, ...(rich ? { rich } : {}), ...(tower ? { temper, tower } : {}) } }], fact: s.fact }); }
  const w = wetOf(mud), brick = isBricks(mud) && !ruined(mud), N = lumpsOf(mud), wetHere = ['pond', 'puddle', 'shallows', 'marsh', 'stream'].includes(place) || items.some((i) => i.sea) || ['rain', 'storm'].includes((sim.weather || {}).kind);
  const plant = made.find((c) => c.kind === 'plant');
  if (plant) { if (brick || !FEED.test(said)) return null; if (w < 34) return R({ fact: 'It was dry, and lay round the stem in hard bits.' }); return R({ ...less(mud, 1), ...(mud.rich ? { plant: { id: plant.id, fed: { at: now, from: now + 14 * H, until: now + 110 * H } } } : {}), fact: `He pressed ${feeds(mud)} into the earth round it with both hands and smoothed it over. The plant did nothing. It does not do things while anybody is looking.` }); }
  if (!made.length && !brick && SOIL.test(said) && FEED.test(said) && !SHAPE.test(said)) return w < 34 ? R({ fact: 'It broke into hard bits and lay on top.' }) : R({ ...less(mud, 1), ...(mud.rich ? { bed: { x: r2(here.x), z: r2(here.z), at: now, until: now + 240 * H } } : {}), fact: `He spread it out over the ground and worked it down with his hands until the earth had taken it. The place is ${mud.rich ? 'darker than the ground round it' : 'much the same as the ground round it'}.` });
  if (oven) return ontoOven(oven, mud, said, w);
  const wall = made.find(wallish);
  if (wall) return SMEAR.test(all) ? ontoWall(wall, mud, brick, w) : null;
  if (made.length) return null;
  if (brick) return null; // what else he does with a brick is his own affair, and the judge's
  const grass = items.find((i) => i !== mud && stringy(i)), mixing = grass && !mud.temper && MIX.test(said), shaping = SHAPE.test(said);
  if (w < 34) { if (!mixing && !shaping && !WETTING.test(said)) return null; if (!wetHere) return R({ fact: 'It was dry and hard, and only broke into smaller bits. There was nothing here to wet it with.' }); if (!mixing && !shaping) return R({ edit: { [mud.id]: { wet: 72, marks: undefined } }, fact: 'It drank the water with a ticking sound, went dark, and slid apart under his hands into mud again.' }); }
  const o = { lumps: N, temper: !!mud.temper || !!mixing, rich: mud.rich, ...(mud.tower ? { tower: 1 } : {}), wet: w < 34 ? 72 : Math.min(w, 80) };
  if (mixing) { const lead = `He trod the ${bare(grass.name)} into the mud with both feet and folded it over, again and again, until there was some of it everywhere. It pulled at his toes, and it was stiffer than before.`; return shaping ? R({ used: [mud.id, grass.id], made: [brickItem(o)], fact: `${lead} Then he pressed it into ${Math.max(2, Math.round(N * 4))} blocks and set them in a row. They are soft still.` }) : R({ used: [mud.id, grass.id], made: [lumpItem(o)], fact: lead }); }
  if (shaping) return w >= 88 ? R({ fact: 'He pressed it into a block, and when he took his hands away it sank and ran. It was more water than mud.' }) : R({ used: [mud.id], made: [brickItem(o)], fact: `He pressed it into ${Math.max(2, Math.round(N * 4))} blocks, patted their sides flat and set them in a row. They are soft still${o.temper && !o.tower ? ', with ends of stem sticking out of them' : ', and very smooth'}.` });
  return null;
}
function ontoWall(c, mud, brick, w) {
  const D = c.daub || { coat: 0, wet: 0 }, n = Math.min(lumpsOf(mud), Math.max(0, 1 - D.coat) / 0.34), of = (c.mats || []).includes('stone') && !(c.mats || []).includes('sticks') ? 'the stones' : 'the sticks'; if (!(c.stage > 0) && c.kind === 'build' && !c.done) return R({ fact: 'There is nothing of it standing yet to put it on.' });
  if (D.coat >= 0.98 && !D.cracked) return R({ fact: 'There was no gap left in it anywhere to press it into.' });
  if (brick) { if (w > 30) return R({ fact: 'They were still soft, and the lower ones spread under the upper ones. He took them down again.' }); if ((mud.marks || []).includes('cracked') && !mud.temper) return R({ ...less(mud, lumpsOf(mud) / 2), fact: 'Half of them came in two along their cracks as he set them down, and the row would not stand.' }); }
  else if (w < 34) return R({ fact: 'It was dry, and would not stick to anything.' }); else if (w > 88) return R({ fact: 'It ran down as fast as he put it on, and lay in a puddle at the foot.' });
  const patch = Math.min(1, D.coat + n * 0.34), take = D.cracked && n < 0.8 ? 0.8 : n, coat = r2(D.cracked ? Math.min(1, D.coat + take * 0.5) : patch), temper = brick || !!mud.temper;
  return R({ ...less(mud, Math.max(0.8, take)), patch: { id: c.id, daub: { ...D, coat, wet: r2(brick ? Math.max(D.wet, 10) : Math.max(D.wet, Math.min(w, 80))), temper: temper && (D.coat < 0.05 || !!D.temper || !!D.cracked) ? 1 : 0, cracked: false, ...(brick ? { laid: 1 } : {}), ...(mud.tower ? { tower: 1 } : {}) }, mats: [...new Set([...(c.mats || []), 'mud'])] },
    fact: `${brick ? `He laid them one on another close up against ${bare(c.name || 'it')}` : `He pressed it in between ${of} with the flat of his hand, from both sides, until the two sides met`}. ${coat >= 0.98 ? `${brick ? 'There' : 'It is one smooth wet wall now, and there'} is no light coming through it anywhere.` : `That did ${coat > 0.6 ? 'most of it' : coat > 0.3 ? 'about half of it' : 'one corner of it'}. The rest he can still see through.`}` });
}

// ---- an oven ---- anything hollow he has built of mud, clay or bricks to have a fire in
export const OVEN = /\b(ovens?|kilns?|furnaces?)\b/i, NEED = 3;
const isShop = (p) => p === 'workshop', earthy = (i) => (isMud(i) || isBricks(i) ? lumpsOf(i) : kindOf(i.name).id === 'clay' && !i.fired && /\b(lump|heap|handful|ball|clay)\b/i.test(i.name || '') && !/\b(bowl|cup|pot|face|figure|drum|dish|jar|tile|bead|disc|whistle)\b/i.test(i.name || '') ? i.left || 2 : 0);
// what there is to build it of: what is on him, and what lies where it is going to stand. Mud with something stringy in it, and dry bricks, before anything else
export function ovenStock(m, at, place) {
  const l = [...(m.pack || []).map((i) => ({ i, k: 'pack' })), ...(m.out || []).filter((i) => Number.isFinite(i.x) && !i.gone && near(i, at) < 5).map((i) => ({ i, k: 'out' })), ...(isShop(place) ? ((m.workshop || {}).items || []).filter((i) => ['bench', 'shelf'].includes(i.where)).map((i) => ({ i, k: 'shed' })) : [])].filter(({ i }) => earthy(i) > 0).sort((a, b) => (isBricks(b.i) + !!b.i.temper) - (isBricks(a.i) + !!a.i.temper));
  const total = l.reduce((a, x) => a + earthy(x.i), 0); if (total < NEED) return { short: total }; let want = 4, wet = 0, good = 0, got = 0, burnt = 0, red = 0; const cut = new Map();
  for (const { i } of l) { if (want <= 0.01) break; const n = Math.min(want, earthy(i)); want -= n; got += n; wet += n * (isBricks(i) ? Math.min(30, wetOf(i)) : Math.max(60, wetOf(i))); if (i.temper || i.fired) good += n; if (i.fired && isBricks(i)) burnt += n; if (i.tower) red += n; cut.set(i.id, n); }
  const f = (list) => (list || []).flatMap((i) => { const n = cut.get(i.id); if (!n) return [i]; const left = earthy(i) - n; return left < 0.25 ? [] : [isBricks(i) ? { ...i, bricks: Math.round(left * 4) } : isMud(i) ? { ...i, lumps: Math.max(1, Math.round(left)) } : { ...i, left: Math.max(1, Math.round(left)) }]; });
  return { oven: { wet: r2(wet / got), temper: good / got >= 0.5 ? 1 : 0, heat: 10, thick: 0, cracked: false, fired: 0, ...(burnt / got >= 0.5 ? { brick: 1 } : {}), ...(red / got >= 0.5 ? { tower: 1 } : {}) }, spent: (o) => ({ ...o, pack: f(o.pack), ...(o.out ? { out: f(o.out) } : {}), ...(o.workshop ? { workshop: { ...o.workshop, items: isShop(place) ? f(o.workshop.items) : o.workshop.items } } : {}) }) };
}
export const faceOf = (c) => r2(Math.atan2(-c.x, -c.z)), mouthOf = (c) => ({ x: r2(c.x + Math.sin(c.yaw ?? faceOf(c)) * 0.64), z: r2(c.z + Math.cos(c.yaw ?? faceOf(c)) * 0.64) });
export const ovenNear = (m, p, d = 3) => (m.creations || []).filter((c) => c.oven && !c.dismantleAt && near(c, p) < d).sort((a, b) => near(a, p) - near(b, p))[0] || null;
const inIt = (m, c) => (m.fires || []).find((f) => !f.tree && near(f, c) < 1.4 && alight(f)) || null;
// how much hotter a fire burns for being in it. A wet one spends the fire on its own water, and a cracked one lets it out
export function ovenHot(c) { const base = /\b(kiln|furnace)\b/i.test(c.name || '') ? 280 : 190, o = c.oven; if (!o) return 280 * upSoFar(c); return Math.round((base + 25 * (o.thick || 0) + (o.brick ? 40 : 0)) * (o.wet > 45 ? 0.3 : o.wet > 30 ? 0.7 : 1) * (o.cracked ? 0.6 : 1)); }
function ontoOven(c, mud, said, w) {
  const o = c.oven; if (!SMEAR.test(said)) return null; if (isBricks(mud) && w > 30) return R({ fact: 'They were still soft, and slid off the curve of it.' }); if (!isBricks(mud) && w < 34) return R({ fact: 'It was dry, and would not stick.' });
  if (!o.cracked && (o.thick || 0) >= 2) return R({ fact: 'It is as thick as he can reach round already. What he put on slid off again.' });
  return R({ ...less(mud, 1), patch: { id: c.id, oven: { ...o, wet: r2(isBricks(mud) ? o.wet : Math.max(o.wet, 46)), cracked: false, ...(mud.temper || mud.fired ? { temper: 1 } : {}), thick: o.cracked ? o.thick || 0 : (o.thick || 0) + 1 } }, fact: o.cracked ? 'He pushed it down into the cracks with his thumb until it would take no more, and wiped it smooth.' : 'He laid it on all over, a second skin as thick as his hand, and patted it down.' });
}
function intoOven(m, c, req, items, now) {
  const food = items.find(isFood), f = inIt(m, c), o = c.oven, said = String(req.intent || ''); if (!food || !BAKES.test(said) || /\b(eat|ate|swallow)\b/i.test(said)) return null; const hot = Math.max(o.heat || 0, f ? 250 : 0);
  if (hot < 110) return R({ fact: `It was ${hot > 45 ? 'hardly warmer than his hand' : 'cold'} in there. He put the ${bare(food.name)} in and took it out again, and it was just as it had been.` }); if ((o.in || []).length >= 4) return R({ fact: 'There was no room left on the floor of it.' });
  const { x, z, place, at2, leftAt, seen, ...it } = food; return R({ used: [food.id], patch: { id: c.id, oven: { ...o, in: [...(o.in || []), { item: it, at: now, hours: 0, over: 0 }] } }, fact: `${hot > 430 ? 'The heat in the mouth of it made him shut his eyes.' : 'A steady heat came out of the walls of it.'} He pushed the ${bare(food.name)} in on the floor of it, as far as he could reach.` });
}

// ---- time ----
const LOOK = (c) => { const D = c.daub, o = c.oven; if (o) return `${o.wet > 45 ? 'dark and damp still, and a finger marks it' : o.fired >= 1.5 ? 'burnt hard and reddish inside' : 'dry and hard'}${o.cracked ? ', with cracks in it that he can see through' : ''}`; return `${D.coat > 0.9 ? 'mud all over' : D.coat > 0.5 ? 'mud over most of it' : 'mud on part of it'}, ${D.wet > 45 ? 'soft and dark' : D.wet > 28 ? 'nearly dry' : 'dry and hard'}${D.cracked ? ', cracked across and fallen out in places' : ''}`; };
const CRACK = 'It shrank as it dried. Cracks run all through it, except in one place where some blades of grass had got into the mud, and there it is whole.', WHOLE = 'It has gone pale and hard, all in one piece, with ends of stem standing out of it like hairs.';
export function step(sim, m, now) {
  const last = m.mudAt || now, due = !m.mudAt || now - last >= 6 * 60_000, dt = Math.min(6, (now - last) / H); if (!due && m.mudAt) return m; const p = life.pose(sim, now), out0 = m.out || []; let events = m.events || [], add = [], any = false;
  const say = (label, text = null) => { events = [...events, { t: now, kind: 'found', label, text }].slice(-KEEP); }, sees = (c) => !p.sleeping && near(c, p) < 4;
  const creations = (m.creations || []).map((c0) => {
    let c = c0; if ((c.at || 0) > now) return c;
    if (!c.oven && !c.dismantleAt && ['own', 'build'].includes(c.kind) && (c.kind === 'own' || c.done) && OVEN.test(c.name || '')) { any = true; const st = /\bstones?\b/i.test(c.name); return { ...c, oven: { wet: st ? 10 : 62, temper: 0, heat: 10, thick: 0, cracked: false, fired: 0, ...(st ? { stone: 1 } : {}) } }; }
    if (!c.daub && !c.oven) return c; any = true; const dry = life.inShed(c, 0.85) || life.inHome(c) || !!c.cover;
    if (c.daub) { const D = c.daub, n = weather1({ name: 'mud', wet: D.wet, marks: [] }, airAt(m.weather, dry ? 'workshop' : 'hill'), dt * 0.45), wet = Math.round(n.wet * 10) / 10; let d = { ...D, wet };
      if (D.wet > 30 && wet <= 30) { if (!D.temper && !D.set) d = { ...d, cracked: true, coat: r2(D.coat * 0.55) }; d.set = 1; } c = { ...c, daub: d }; } // once it has dried it has done its shrinking
    if (c.oven) { const o = c.oven, f = inIt(m, c), blaze = f && f.state === 'flames', n = o.fired >= 1.5 || o.stone ? { wet: Math.max(5, o.wet - dt * 8) } : weather1({ name: 'mud', wet: o.wet, marks: [] }, airAt(m.weather, dry ? 'workshop' : 'open'), dt * 0.4); let q = { ...o, wet: n.wet };
      if (blaze) { q.wet = Math.max(4, Math.min(q.wet, o.wet) - dt * 34); if (o.wet > (o.temper ? 74 : 45) && !o.cracked && f.hot > 420) { q.cracked = true; if (sees(c)) say(`saw steam come out of the sides of ${c.name}`, 'It ticked, and a crack ran up it from the mouth with smoke coming out along it.'); }
        if (f.hot >= 600 && q.wet < 30) q.fired = r2((o.fired || 0) + dt); }
      if (o.wet > 30 && q.wet <= 30 && !o.temper && !o.set && !q.cracked) q.cracked = true; if (q.wet <= 30) q.set = 1; q.wet = Math.round(q.wet * 10) / 10;
      const to = blaze ? Math.min(f.hot, 900) * (q.wet > 45 ? 0.35 : 0.85) : f ? 260 : Number((m.weather || {}).tempC) || 10, rate = to > (o.heat || 10) ? 1.5 : 1 / (3.2 * (1 + 0.4 * (o.thick || 0)) * (o.cracked ? 0.45 : 1) * (o.stone ? 0.6 : 1)); q.heat = Math.round((to + ((o.heat || 10) - to) * Math.exp(-dt * rate)) * 10) / 10;
      const keep = []; for (const b of o.in || []) { const h = b.hours + (q.heat >= 110 ? dt : 0), ov = b.over + (q.heat > 430 ? dt : 0); if (ov > 0.2 || h >= 0.3 || q.heat < 110) { const done = ov > 0.2 ? outcome({ heat: 'cooked', item: b.item, hours: 9, hot: 500 }) : h >= 0.15 ? { ...outcome({ heat: 'cooked', item: b.item, hours: 0.3, hot: 300 }), note: 'Brown all over and soft right through, and not black anywhere. The smell of it filled the oven.' } : {};
          const at = mouthOf(c), it = { ...b.item, ...done, id: `v${b.at.toString(36)}${b.item.id}`, at: now, uses: 0, ...(done.cooked ? { wet: 55, made: true, marks: undefined } : {}), x: r2(at.x + 0.35 + add.length * 0.2), z: r2(at.z + 0.2), y: 0, place: 'open', at2: 'in the mouth of your oven', leftAt: now, seen: { key: 'made', text: 'in the mouth of the oven', at: now } }; add.push(it); if (near(c, p) < 8 && !p.sleeping) say(`${it.name} ${/s$/.test(it.name) ? 'are' : 'is'} done in the oven`, it.note); } else keep.push({ ...b, hours: r2(h), over: r2(ov) }); }
      if (o.in) q.in = keep.length ? keep : undefined; c = { ...c, oven: q }; }
    const look = LOOK(c); if (sees(c) && c.mudLook !== look) { const D = c.daub || c.oven, was0 = (c0.daub || c0.oven).cracked, wasDry = c.mudDry; if (c.mudLook && D.cracked && !c.mudCrack) say(`saw that ${c.name || 'the wall'} has cracked`, c.oven && was0 ? null : CRACK); else if (c.mudLook && D.wet <= 28 && !D.cracked && !wasDry && D.temper) say(`saw that the mud on ${c.name || 'the wall'} has dried`, WHOLE); c = { ...c, mudLook: look, mudCrack: !!D.cracked, mudDry: D.wet <= 28 }; }
    return c;
  });
  const beds = (m.mudBeds || []).filter((b) => now < b.until);
  return { ...m, mudAt: now, events, ...(any ? { creations } : {}), ...(add.length ? { out: [...out0, ...add], ...(add.some((i) => i.cooked) ? { cookedAt: m.cookedAt || now } : {}) } : {}), ...(m.mudBeds ? { mudBeds: beds } : {}) };
}

// ---- what it does for him ---- how much of the wind a wall he has put up keeps off somebody beside it
export const tight = (c) => (c.daub ? c.daub.coat * (c.daub.cracked ? 0.7 : 1) : 0);
// how much of the wind at the open front of the workshop is stopped by what he has standing there: by how much of it is up, and how close the gaps in it are.
// Only a wall that stands by the front counts. The way in stays open, so some of it always comes through
const FRONT = life.inShedAt(0, -life.SHED.hd - 0.5);
export const atFront = (c) => wallish(c) && (c.workshopScreen || near(c, FRONT) < 2.5);
export const workshopCover = (m) => Math.min(0.9, (m.creations || []).filter(atFront).reduce((n, c) => n + upSoFar(c) * (0.3 + 0.35 * tight(c)), 0));
export function leeOf(m, p) { let best = null; for (const c of m.creations || []) { if (!wallish(c) || near(c, p) > 2.7) continue; const k = upSoFar(c) * (0.35 + 0.6 * tight(c)); if (!best || k > best.k) best = { k, c }; } return best; }
export const ovenWarm = (m, p) => Math.max(0, ...(m.creations || []).filter((c) => c.oven && c.oven.heat > 60 && near(c, p) < 3).map((c) => Math.min(9, c.oven.heat / 45) * (1 - Math.max(0, near(c, p) - 1.4) / 2.4)));
export function mudLines(sim, m, now) {
  const p = life.pose(sim, now), out = []; if (p.sleeping) return out; const wind = Number((m.weather || {}).windKmh) || 0, s = m.stream || {};
  const bog = life.marshBogAt(p.x,p.z,s); if(bog>.62) out.push(bog>.85 ? 'The low ground is sodden; each step sinks and the grassy humps give better footing.' : 'The marsh is soft and pulls at your feet; the raised grass is easier going.');
  const at = Object.keys(BED).find((k) => (k !== 'stream' || s.on) && life.knows(sim, k) && near(life.PLACES[k], p) < 3.6); if (at) { const a = mudAt(m, at); if (a > 0.8) out.push('The mud is deep here today, and comes up between your toes.'); else if (a < ENOUGH) out.push('The mud here has baked hard and split into plates.'); }
  for (const c of (m.creations || []).filter((c) => c.mudLook && near(c, p) < 4)) out.push(`[${c.id}] ${c.name}: ${c.mudLook}.${c.oven && c.oven.heat > 110 ? ` ${inIt(m, c) ? 'There is fire in it, and' : 'There is no fire in it, and yet'} it is ${c.oven.heat > 430 ? 'fiercely hot' : 'hot'} to stand near.` : c.oven && c.oven.heat > 45 ? ' It is still warm to the hand.' : ''}`);
  if (wind > 12 && life.inShed(p)) { const l = (m.creations || []).filter(atFront).filter((c) => upSoFar(c) > 0.3).sort((a, b) => tight(b) - tight(a))[0]; if (l) out.push(tight(l) > 0.8 ? `The air in the workshop is stiller than it was. The wind comes in only by the gap that is left beside ${l.name || 'the wall'}.` : `The wind gets into the workshop at the open front, and in thin cold lines through ${l.name || 'the wall'}.`); }
  else if (wind > 12) { const home = life.inHome(p), l = home ? { c: (m.creations || []).find((c) => wallish(c) && near(c, life.HOME) < life.HOME.r + 2.7) } : leeOf(m, p); if (l && l.c && upSoFar(l.c) > 0.6) out.push(tight(l.c) > 0.8 ? `Behind ${l.c.name || 'the wall'} the air is quite still, though you can hear the wind.` : `The wind comes through ${l.c.name || 'the wall'} in thin cold lines, wherever there is a gap in it.`); }
  return out;
}

// ---- how it looks ----
const P = (shape, size, pos, color, rot = [0, 0, 0], mat = 'mud') => ({ shape, size: size.map(r2), pos: pos.map(r2), rot, color, mat, metal: 0, glow: false, seg: 0 });
export function bricksModel(n, temper, tower) { const c = tower ? ['#9c5638', '#8d4b30'] : temper ? ['#8a7351', '#7f6a4a'] : ['#6b5543', '#614c3b'], k = Math.min(12, n); return { v: 3, parts: Array.from({ length: k }, (_, i) => P('box', [0.3, 0.13, 0.17], [((i % 6) % 3 - 1) * 0.34, 0.065 + Math.floor(i / 6) * 0.13, (Math.floor((i % 6) / 3) - 0.5) * 0.21], c[i % 2], [0, (((i * 5) % 7) - 3) * 0.03, 0])) }; }
const shade = (wet, temper, fired) => (wet > 45 ? '#4d3d2e' : wet > 28 ? '#6a5641' : fired ? '#9a6146' : temper ? '#a08a66' : '#87725a');
const crackAt = (list) => list.map(([x, y, z, len, turn, yaw = 0]) => P('box', [0.022, len, 0.03], [x, y, z], '#2a211a', [0, yaw, turn]));
export function ovenModel(o) { const c = shade(o.wet, o.temper, o.fired >= 1.5); return { v: 3, parts: [P('cylinder', [1, 0.14, 1], [0, 0.07, 0], '#8a857b', [0, 0, 0], 'stone'), P('dome', [0.92, 0.62 + 0.06 * (o.thick || 0), 0.92], [0, 0.12, 0], c), P('sphere', [0.35, 0.36, 0.24], [0, 0.31, 0.35], '#1c1512'), P('torus', [0.34, 0.3, 0.34], [0, 0.31, 0.41], c, [-0.2, 0, 0]), P('cylinder', [0.17, 0.1, 0.17], [0, 0.75 + 0.06 * (o.thick || 0), 0], c), ...(o.cracked ? crackAt([[0.3, 0.42, 0.29, 0.34, 0.35, 0.8], [-0.3, 0.38, 0.3, 0.3, -0.4, -0.8], [-0.43, 0.3, 0.02, 0.28, 0.2, -1.5]]) : [])] }; }
// a wall with mud on it is drawn as that: what was woven goes under the mud from the ground up, as far as he has got
export function daubed(c) {
  const D = c.daub, parts = c.model && c.model.parts; if (!D || !parts || !parts.length || D.coat < 0.05) return c; const col = shade(D.wet, D.temper), half = (q, k) => rotation(q.rot || [0, 0, 0])[k].reduce((t, v, i) => t + Math.abs(v) * ((q.shape === 'torus' && i === 2 ? 0.06 : q.shape === 'torus' ? q.size[0] : q.size[i]) / 2), 0), box = (k, s) => Math[s < 0 ? 'min' : 'max'](...parts.map((q) => q.pos[k] + s * half(q, k))), W = [box(0, 1) - box(0, -1), box(1, 1), box(2, 1) - box(2, -1)], mid = (k) => (box(k, 1) + box(k, -1)) / 2, thin = Math.min(W[0], W[2]) < 0.5 * Math.max(W[0], W[2]);
  if (thin) { const h = Math.max(0.12, W[1] * 0.9 * D.coat), x = W[0] >= W[2], s = x ? [W[0] * 0.95, h, Math.max(0.12, W[2] * 0.8)] : [Math.max(0.12, W[0] * 0.8), h, W[2] * 0.95], skin = (x ? s[2] : s[0]) / 2 + 0.005; return { ...c, model: { ...c.model, parts: [...parts, P('box', s, [mid(0), h / 2, mid(2)], col), ...(D.cracked ? [-0.28, 0.05, 0.3].flatMap((k, i) => [-1, 1].map((q) => P('box', x ? [0.02, h * 0.6, 0.02] : [0.02, h * 0.6, 0.02], x ? [mid(0) + k * W[0], h * 0.5, mid(2) + q * skin] : [mid(0) + q * skin, h * 0.5, mid(2) + k * W[2]], '#2a211a', x ? [0, 0, (i - 1) * 0.35] : [(i - 1) * 0.35, 0, 0]))) : [])] } }; }
  const top = W[1] * 0.72 * D.coat + 0.02; return { ...c, model: { ...c.model, parts: parts.map((q) => (['sticks', 'reeds', 'leaves', 'stone', 'clay'].includes(q.mat) && q.pos[1] <= top && q.size.filter((v) => v > 0.28).length >= 2 && q.pos[1] > 0.12 ? { ...q, mat: 'mud', color: col, shape: q.shape === 'sheet' ? 'box' : q.shape, size: q.size.map((v) => (v < 0.1 ? 0.1 : v)) } : q)) } };
}
// what the page is given: the thing as it is now
export const view = (c) => { if (c.oven && !c.oven.stone && c.kind === 'own') { const { in: inside, ...o } = c.oven; return { ...c, model: ovenModel(o) }; } if (c.daub) { const d = daubed(c); return { ...d, ...(d !== c && d.model ? { model: { ...d.model, since: 1 } } : {}), coated: `${Math.round(c.daub.coat * 20)}${shade(c.daub.wet, c.daub.temper)}${c.daub.cracked ? 'x' : ''}` }; } return c; };
