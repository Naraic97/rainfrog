// Making pictures. He says what he wants to show, on what, and with what; the marks he makes are drawn for real. What he can use is only what
// he has: charcoal, clay, juice, petals, a sharp edge, his own claws. The more he draws, the more marks he can manage.
import { prepareDrawing } from '../../docs/art.js';
import * as weathering from './weathering.js';
import * as life from '../../docs/life.js';
import * as mind from '../../engine/mind.mjs';
import { dress, empty } from './salt.js';
import { isCoal, rubbed, leftSay } from './coals.js';
import { readPlain, plainMarks, sayPlain, countOf } from './plainmarks.js';

export const DRAW_EVERY_MS = 40 * 60_000, KEEP_ART = 48, WALL_SPOTS = 17;
const PIGMENTS = [
  [/\byellow (?:earth|ochre|clay|powder|mud)\b/i, '#c2922e'], [/\bcharcoal|\bsoot|\bburnt\b|\bblack ink\b/i, '#2b2724'], [/\bash(es)?\b/i, '#8f8c86'], [/\bchalk\b|white (stone|clay)/i, '#ece8dc'], [/\bochre\b|\brust|\bred (?:earth|rock|clay|powder|mud)\b/i, '#a5532a'],
  [/\b(black|purple|blue|elder)\w*berr|purple berr/i, '#4b1f52'], [/\bberr(y|ies)\b/i, '#8c2242'], [/\bbuttercup|dandelion/i, '#e3b41c'], [/\bpopp(y|ies)/i, '#d5562c'], [/\bbluebell/i, '#6f67bd'], [/\bcampion/i, '#cf6a92'], [/\b(petals?|flowers?)\b/i, '#c2739b'],
  [/\b(grass|leaf|leaves|moss|nettles?|ferns?)\b/i, '#5d7a38'], [/\bmud\b/i, '#54402d'], [/\bclay\b/i, '#b0683f'],
];
export const pigmentOf = (it) => { if (it.pig) return it.pig.c; if (it.sea) return it.sea.paint && it.sea.water > 4 ? it.sea.paint.c : null; if (weathering.kindOf(it.name).id === 'clay' && weathering.wetOf(it) < 18) return null; const p = PIGMENTS.find(([re]) => re.test(it.name)); return p ? p[1] : null; };
const isSharp = (it) => weathering.traitsNow(it).includes('sharp');
// what a thing is like to draw on (null: there is nowhere on it to draw)
export function surfaceOf(it) {
  const k = weathering.kindOf(it.name).id;
  if (/\bbark\b/i.test(it.name)) return 'bark';
  if (k === 'clay' || k === 'pot') return weathering.wetOf(it) >= 88 ? null : weathering.wetOf(it) < 18 ? 'dryclay' : 'clay';
  if (k === 'hide' || k === 'leather') return 'hide';
  if (k === 'stone') return /\b(flat|slab|slate|tile|tablet|big|large|wide|smooth)\b/i.test(it.name) && !/\b(flake|chips?|heap)\b/i.test(it.name) ? 'stone' : null;
  if (/\b(board|plank|slab|wood)\b/i.test(it.name)) return 'wood';
  if (/\bleaf\b/i.test(it.name)) return 'leaf';
  if (it.reedpaper) return weathering.wetOf(it) >= 45 ? null : 'paper'; // damp, it would tear
  return null;
}
// what a mark means to him, in his own words and no more than a line of them. The words the page asks with are not an answer
export const meant = (t) => { const s = String(t || '').replace(/^\s*meaning\s*:/i, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160).trim(); return /^(?:none|nothing|no|n\/a|what it means to you)?[.]?$/i.test(s) ? '' : s; };
// "the wall | p3, p5 | the rain coming in over the hill" -> { on, with, what }, and what it means to him, if he says so at the end
export function parseDraw(section) {
  const rows = String(section || '').split('\n'), under = (rows[1] || '').replace(/^[\s|]+/, ''), l = rows[0].split('|').map((x) => x.trim()).filter((x, i, all) => x || i < all.length - 1);
  const k = l.findIndex((x, i) => i > 2 && /^meaning\s*:/i.test(x)), meaning = k > 0 ? meant(l.splice(k).join(' ')) : /^meaning\s*:/i.test(under) ? meant(under) : '';
  if (l.length < 3 || /^(none|no|nothing)\b/i.test(l[0]) || l[2].length < 4) return null;
  const id = (l[0].match(/\b[powsn]\d+\b/i) || [])[0];
  const on = id ? id.toLowerCase() : /\b(wall|burrow|home)\b/i.test(l[0]) ? 'wall' : /\b(ground|earth|mud|sand|soil|floor)\b/i.test(l[0]) ? 'ground' : null;
  return { on, ids: [...new Set((l[1].match(/\b[powsn]\d+\b/gi) || []).map((x) => x.toLowerCase()))].slice(0, 5), what: l.slice(2).join(' ').replace(/\s+/g, ' ').slice(0, 260), ...(meaning ? { meaning } : {}) };
}
// `onto`: he is adding to what is there already, and so it needs no bare place and no wait
// what lies in his burrow is as good as on him, for a picture he makes in there. On the ground outside he has only what he carries
const homeThings = (m) => (m.out || []).filter((o) => o.place === 'burrow' && !o.gone);
export const drawnAtHome = (m, r) => r.on === 'wall' || (r.on !== 'ground' && [r.on, ...r.ids].some((id) => homeThings(m).some((o) => o.id === id)));
export function canDraw(m, r, now, onto = null) {
  const E = (x) => ({ error: `DRAW: ${x}` });
  if (!r.on) return E('say what you are drawing on: the wall of your burrow, the ground, or something in your pack by its id');
  if (!onto && now - (m.drawAt || 0) < DRAW_EVERY_MS) return E('it is not long since your last picture, so this one is still to do. You can make it later.');
  const indoors = !onto && drawnAtHome(m, r), pack = [...(m.pack || []), ...(indoors ? homeThings(m) : [])], tools = r.ids.filter((x) => x !== r.on).map((x) => pack.find((p) => p.id === x));
  if (tools.some((x) => !x)) return E(indoors ? 'one of those things is not in your pack or in your burrow' : 'one of those things is not in your pack');
  let surface = r.on === 'wall' ? 'earth' : 'ground', item = null;
  if (onto) { const it = pack.find((p) => p.art === onto.id); surface = (it && surfaceOf(it)) || onto.surface; }
  else if (r.on !== 'wall' && r.on !== 'ground') { item = pack.find((p) => p.id === r.on); if (!item) return E('that is not in your pack or in your burrow'); surface = surfaceOf(item); if (!surface) return E(`there is nowhere on ${item.name} to draw`); if (item.art) return E(`${item.name} already has a picture on it`); }
  if (!onto && (m.art || []).filter((a) => !a.gone).length >= KEEP_ART) return E('there are as many pictures of yours about as you can keep in mind. You could rub one out');
  if (!onto && r.on === 'wall' && (m.art || []).filter((a) => a.on === 'wall' && !a.gone).length >= WALL_SPOTS) return E('there is no bare wall left. You could rub something out');
  const pig = tools.map((t) => [t, pigmentOf(t)]).filter(([, c]) => c), sharp = tools.find(isSharp);
  const soft = ['earth', 'ground', 'clay', 'leaf'].includes(surface);
  if (!pig.length && !sharp && !soft) return E('nothing you are using leaves a mark on it');
  const DARK = { earth: '#4a3526', ground: '#4d4028', clay: '#6d3f28', leaf: '#3c5226', stone: '#e0ddd2', dryclay: '#8a5c40', bark: '#d9b98c', hide: '#8d6b43', paper: '#a08a5c', wood: '#6b4a28' };
  const scratch = !pig.length, colours = pig.length ? [...new Set(pig.map(([, c]) => c))] : [DARK[surface]];
  return { surface, item, scratch, colours, pots: pig.map(([t]) => t).filter((t) => t.sea).map((t) => t.id), lasts: pig.length ? { hold: Math.min(...pig.map(([t]) => (t.sea ? t.sea.paint.bind : 0))), keep: Math.min(...pig.map(([t]) => (t.sea ? t.sea.paint.keep : 1))) } : null, coals: pig.map(([t]) => t).filter(isCoal).map((t) => t.id), tools: pig.length ? pig.map(([t]) => t.name) : sharp ? [sharp.name] : ['his claws'], names: pig.map(([t, c]) => `${colours.indexOf(c)}: ${t.name}`) };
}
// practice counts too: what his claw has done in the earth floor, sitting at home (lapwork.js)
export const marksAllowed = (m) => Math.min(90, 14 + 5 * (m.art || []).length + Math.min(12, Math.floor((((m.fiddles || {}).marks || {}).n || 0) / 3)));

export function drawPrompt(m, r, can) {
  const n = (m.art || []).length + 1, max = marksAllowed(m), before = (m.art || []).slice(-5).map((a) => `"${a.title}" (${a.what})`).join('; ');
  const system = [
    'You are the hand of a small rain frog making a picture. You draw what he means, in his own way: plain, observed, and a bit wonky, by someone who has only ever seen one small island. Not a cartoon, not clip art, never writing or letters, never a signature.',
    `This is picture number ${n} of his life. ${n <= 2 ? 'He has hardly done this before: few marks, big and unsure.' : n <= 8 ? 'He is getting the feel of it: shapes are clearer, and he is starting to fill the space.' : 'He has his own way of doing it by now: he plans the whole space, layers marks, and repeats shapes he likes.'} Use between ${r.meaning ? 1 : Math.min(6, max)} and ${max} marks.${r.meaning ? ' It may be a sign and not a picture: if so make just the marks he describes, as many as he says, and nothing else.' : ''}`,
    'The space is 100 wide and 100 tall, 0,0 at the top left. Leave 8 units of bare space around all edges. Marks go down in order, later ones on top. Four kinds:',
    '{"t":"line","p":[[x,y],...],"w":2,"c":0} a stroke through the points (curves come out smooth; use 4 to 20 points for a curve), w is thickness 1 to 8',
    '{"t":"fill","p":[[x,y],...],"c":0} a filled shape, points in order round its edge',
    '{"t":"dot","x":50,"y":50,"r":2,"c":0} a dab',
    '{"t":"ellipse","x":40,"y":50,"rx":16,"ry":9,"angle":0,"w":2,"c":0,"fill":false} a closed oval, useful for heads, stones, petals, bowls, eyes or other rounded shapes.',
    'Think first about the whole picture: what is big, what is small, where the ground is, what is left empty. Draw the main subject as complete, distinct, connected outlines with a few characteristic details. If it is a scene, place the smaller things around it and show how they relate. Avoid unexplained straight slashes, giant isolated marks and random dots unless they are expressly intended. Do not crop the subject; leave breathing room. Use only the pigments provided; do not draw an imaginary colour. If it is a sign or map, preserve its intended simple shapes rather than embellishing.',
    'Reply with strict JSON only: {"title":"two to six plain words","marks":[...],"mine":"one sentence, first person, what he thinks of how it came out"}',
  ].join('\n');
  const user = [`What he wants to show: ${r.what}`, `He is drawing on ${can.surface === 'earth' ? 'the earth wall of his burrow' : can.surface === 'ground' ? 'the bare ground' : (can.item?.name || can.surface)}, ${can.scratch ? `scratching with ${can.tools[0]}, so there is one colour (0) and only lines and dots really show` : `with these colours (the number is c): ${can.names.join(', ')}`}.`,
    before ? `Pictures he made before: ${before}. This one is its own thing.` : '', (m.interests || []).length ? `What is on his mind lately: ${(m.interests || []).slice(-4).map((i) => i.name).join(', ')}.` : ''].filter(Boolean).join('\n');
  return { system, user };
}
export function readDrawing(text, colours, max, least = 3, scratch=false) {
  const raw = String(text || ''), a = raw.indexOf('{'), b = raw.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  let j; try { j = JSON.parse(raw.slice(a, b + 1)); } catch { return null; }
  const marks = prepareDrawing(j.marks, max, colours, scratch);
  if (marks.length < least) return null;
  const clip = (s, n) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  return { title: clip(j.title, 60) || 'a picture', marks, mine: clip(j.mine, 220) };
}
// carry out a picture he set out to make, once he is where he means to make it
export async function drawStep(sim, m, now, env, ask, fetchFn = fetch, keep = 400) {
  const p = m.pendingDraw;
  if (!p || now < (p.tryAt || 0)) return m;
  if (now - p.at > 60 * 60_000) return { ...m, pendingDraw: null };
  if (drawnAtHome(m, p.r)) { const h = life.pose(sim, now); if (Math.hypot(h.x - life.HOME.x, h.z - life.HOME.z) > life.HOME.r) return m; }
  const can = canDraw({ ...m, drawAt: 0 }, p.r, now);
  if (can.error) return { ...m, pendingDraw: null };
  const d = await drawn(m, p.r, can, env, ask, fetchFn);
  if (!d) return { ...m, pendingDraw: (p.n || 0) >= 2 ? null : { ...p, n: (p.n || 0) + 1, tryAt: now + 3 * 60_000 } };
  return { ...hung(sim, m, p.r, can, d, now, keep), pendingDraw: null };
}
async function drawn(m, r, can, env, ask, fetchFn) {
  const l = readPlain(r.what); if (l) { const what = sayPlain(l); return { title: what[0].toUpperCase() + what.slice(1), what, marks: plainMarks(l), mine: '', plain: l, cells: countOf(l) }; } // these are only what he says they are (plainmarks.js)
  const q = drawPrompt(m, r, can), res = await ask(q.system, q.user, env, fetchFn, { design: true, feature: 'art' });
  return res && res.text ? readDrawing(res.text, can.colours.length, marksAllowed(m), r.meaning ? 1 : 3, can.scratch) : null;
}
// what he draws with is used up by it, and what he draws on has the picture on it from then on
export function spent(m, can, id = null) {
  let ended = null; // what he draws with in charcoal wears away as he does it
  const wear = (l) => (l || []).flatMap((i) => { if (id && can.item && i.id === can.item.id) return [{ ...i, art: id, name: `${i.name} with a picture on it`.slice(0, 80), made: true }]; if (can.pots.includes(i.id)) { const left = i.sea.water - 14; return [left > 4 ? dress(i, { ...i.sea, water: left, paint: { ...i.sea.paint, load: i.sea.paint.load * left / i.sea.water } }) : { ...i, ...empty(i.sea) }]; } if (!can.coals.includes(i.id)) return [i]; const r = rubbed(i); if (r.gone) ended = leftSay(r.it); return r.it ? [r.it] : []; });
  return { pack: wear(m.pack), out: wear(m.out), ended };
}
// more pictures than are kept: those that are gone from the island go first, the longest gone before the others
export function keepArt(list, max = KEEP_ART) { let over = list.length - max; return over > 0 ? list.filter((a) => !(a.gone && over-- > 0)) : list; }
// the picture is there from now on, on what he drew it on
function hung(sim, m, r, can, d, now, keep) {
  const here = life.outside(life.pose(sim, now)), id = `a${now.toString(36)}`, used = new Set((m.art || []).filter((a) => a.on === 'wall' && !a.gone).map((a) => a.spot));
  const a = { id, at: now, title: d.title, what: d.what || r.what, ...(r.meaning ? { meaning: r.meaning } : {}), ...(d.plain ? { plain: d.plain, cells: d.cells } : {}), mine: d.mine, on: can.item ? 'item' : r.on, surface: can.surface, scratch: can.scratch, colours: can.colours, ...(can.lasts && can.pots.length ? { hold: can.lasts.hold, keep: can.lasts.keep } : {}), with: can.tools, marks: d.marks, fade: 0, where: can.item ? `on ${can.item.name}` : r.on === 'wall' ? 'on the wall of his burrow' : 'on the ground' };
  if (a.on === 'wall') a.spot = [...Array(WALL_SPOTS).keys()].find((i) => !used.has(i));
  if (a.on === 'ground') { a.x = Math.round((here.x + 1.2) * 100) / 100; a.z = Math.round((here.z + 0.5) * 100) / 100; }
  const { pack, out, ended } = spent(m, can, id);
  return { ...m, pack, ...(m.out ? { out } : {}), art: keepArt([...(m.art || []), a]), drawAt: now, events: [...m.events, { t: now, kind: 'make', label: `made ${a.plain ? 'marks' : 'a picture'} ${a.where}: “${a.title}”`, text: d.mine || null }, ...(ended ? [{ t: now, kind: 'make', label: 'wore a piece of charcoal down to nothing', text: ended }] : [])].slice(-keep) };
}
// ---- a picture he sets about as a go with his hands ----  "draw the low grass house on the wall with the charcoal" is a picture, and is there afterwards like any other.
// Drawing a bow, a cord or water is not, and neither is pulling charcoal along the wall only to see whether it leaves a mark.
const SKETCH = /^(?:i(?:'ll| will| want to| mean to| am going to| would like to)\s+|to\s+|try(?:ing)?\s+(?:to\s+)?)*(?:(?:draw|sketch|scratch)(?:ing)?\s+|(?:make|making|do|doing)\s+(?=(?:an?|the|my|another)\s+(?:\w+\s+){0,2}(?:picture|drawing|sketch)\b))(?=\S)/i;
const NO_PICTURE = /^(?:(?:the|a|an|my|some|this|it|them|one|two|three)\s+)*(?:(?:\w+\s+){0,2}(?:charcoal|chalk|ochre|bow(?:string)?|cord|string|thread|twine|stick|water|breath|sap|splinter|thorn|back|out|up|off|along|across|over|down|near|close)\b|(?:(?:clean|dark|black|single|short|long|thin|few|test|straight)\s+)*(?:lines?|marks?|streaks?|strokes?|smears?)\b(?!\s+(?:of|for|like)\b))/i;
const ON_WALL = /\b(?:on|onto|into|in|across|along|over)\s+(?:(?:the|my|this|a|bare|earth|clay|inside|smooth)\s+)*(?:(?:burrow|home)(?:'s)?\s+)?walls?\b/i, ON_GROUND = /\b(?:on|onto|into|in|across)\s+(?:(?:the|a|some|bare|wet|damp|soft|smooth)\s+)*(?:ground|earth|sand|mud|soil|floor)\b/i;
const WITH = /[,]?\s+(?:with|using)\s+(?:(?:the|a|an|my|some|this|one|small|dry|black)\s+)*(?:piece\s+of\s+|bit\s+of\s+|lump\s+of\s+)?(?:charcoal|chalk|ochre|clay|paint|ink|juice|claws?|fingers?|flake|flint)\b/i;
export function sketchOf(req, items = []) {
  const said = String((req && req.intent) || '').replace(/\s+/g, ' ').trim(), at = SKETCH.exec(said); if (!at) return null; const rest = said.slice(at[0].length); if (NO_PICTURE.test(rest)) return null;
  const all = `${rest} ${(req.on || []).map((x) => `on the ${x}`).join(' ')}`, face = items.find((i) => surfaceOf(i) && !pigmentOf(i) && new RegExp(`\\b(?:on|onto|into|across)\\s+(?:\\w+\\s+){0,4}${String(i.name).toLowerCase().match(/[a-z]+/g).at(-1)}\\b`, 'i').test(all));
  const on = ON_WALL.test(all) ? 'wall' : face ? face.id : ON_GROUND.test(all) ? 'ground' : null; if (!on) return null;
  const what = rest.replace(/,?\s+(?:(?:and|to)\s+(?:see|watch|find out|learn)|so\s+(?:that\s+)?I)\b.*$/i, '').replace(WITH, '').replace(/\s+/g, ' ').replace(/[\s.,;:]+$/, '').trim(); if (what.length < 4) return null;
  return { on, ids: (req.ids || []).filter((x) => x !== on), what: what.slice(0, 260) };
}
// null: this is no picture. { problem }: it could not be made. Else the mind with the picture in it, and what is to be said of it
export async function drawTry(sim, m, req, items, now, env, ask, fetchFn = fetch, keep = 400) {
  const r = sketchOf(req, items); if (!r) return null; if (r.on === 'wall' && !atWall(life.pose(sim, now))) return null;
  const can = canDraw({ ...m, drawAt: 0 }, r, now); if (can.error) return /leaves a mark/.test(can.error) ? null : { problem: can.error };
  let d = null; try { d = await drawn(m, r, can, env, ask, fetchFn); } catch { /* it did not come to him */ } if (!d) return { problem: 'TRY: nothing came of it this time. You can try again soon.' };
  return { m: hung(sim, m, r, can, d, now, keep), what: `The picture is there ${can.item ? `on ${can.item.name}` : r.on === 'wall' ? 'on the wall of the burrow' : 'on the ground'}, done with ${can.tools.map((t) => t.replace(/^(?:A|An|The|Some) /, (x) => x.toLowerCase())).join(' and ')}. ${d.mine}`.trim() };
}
const atWall = (p) => life.inHome(p) || Math.hypot(p.x - life.HOME.x, p.z - life.HOME.z) <= life.HOME.r;
export const wallSketch = (req) => (sketchOf(req) || {}).on === 'wall';
// rain takes a picture off anything it can reach, unless it was scratched into something hard; soft clay that slumps loses it too
export function artWeather(m, now, keep = 400) {
  const list = m.art || []; if (!list.length) return { ...m, artAt: now };
  const h = Math.min(6, (now - (m.artAt || now)) / 3600_000); if (h < 0.08) return m.artAt ? m : { ...m, artAt: now };
  const events = [], find = (a) => (m.out || []).find((o) => o.art === a.id) || (m.pack || []).find((o) => o.art === a.id) || ((m.workshop && m.workshop.items) || []).find((o) => o.art === a.id);
  const art = list.map((a) => {
    if (a.gone || a.on === 'wall') return a;
    const it = a.on === 'item' ? find(a) : null, place = a.on === 'ground' ? 'open' : it && it.place ? it.place : null;
    let gone = a.on === 'item' && (!it || (it.marks || []).includes('slumped')), fade = a.fade || 0;
    if (place && !gone) { const air = weathering.airAt(m.weather, place), hard = a.scratch && ['stone', 'dryclay', 'bark', 'wood', 'hide'].includes(a.surface); if (!hard) fade += h * (air.water ? 0.6 : air.rain * 0.16) * (1 - 0.9 * (a.hold || 0)) + h * 0.012 * life.daylight(now) * (1 - (a.keep ?? 1)) + (a.on === 'ground' ? h * 0.02 : 0); if (fade >= 1) gone = true; }
    if (gone) events.push({ t: now, kind: 'weathered', label: a.on === 'ground' || fade >= 1 ? `the picture “${a.title}” has washed away` : `the picture “${a.title}” is gone with the thing it was on`, text: null });
    return gone ? { ...a, fade: Math.min(1, fade), gone: true } : fade !== a.fade ? { ...a, fade: Math.round(fade * 1000) / 1000 } : a;
  });
  return { ...m, art, artAt: now, ...(events.length ? { events: [...m.events, ...events].slice(-keep) } : {}) };
}
export function artLines(m) {
  const l = (m.art || []).filter((a) => !a.gone).slice(-6);
  return [...(l.length ? [`Pictures you have made: ${l.map((a) => `${a.id ? `[${a.id}] ` : ''}“${a.title}” ${a.where}${(a.with || []).length ? `, done with ${a.with.map((w) => w.replace(/^(?:A|An|The|Some) /, (x) => x.toLowerCase()).replace(/^his /, 'your ')).join(' and ')}` : ''}${a.fade > 0.25 ? ' (fading)' : ''}${a.meaning ? ' (it stands for something: you see what when you go and look at it)' : ''}`).join('; ')}.`] : []), ...(m.pendingDraw ? [`You are about to make a picture: ${m.pendingDraw.r.what}.`] : [])];
}

