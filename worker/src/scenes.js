// What a try looked like, for the page to play: what he had in his hands, what he did with it, how often and how hard, and what came of it.
// All of it is read out of the try itself, after it has been settled. It changes nothing on the island and he is not told of it.
import { deed } from './deed.js';
import { look } from './ropes.js';
import { twirls } from './fire.js';
import { sized } from './flint.js';
import { matterOf, struckPair } from '../../docs/matter.js';
import { handParts } from './handmodels.js';
import { woodOf } from './points.js';
import { treeStick } from './sticks.js';
import { legsOf, heatOf } from './legs.js';
import { asFire, meansFire } from './flames.js';
import { FEEDS, NEAR, goesOn, nearest } from './fire.js';
import { isCoal, bitsOf, saidPieces } from './coals.js';
import * as life from '../../docs/life.js';
const KEEP = 12, BIG = 3600;
// the first word of doing in what he meant to do says what his hands do
const ACTS = [
  ['drill', /\b(drill\w*|spin\w*|spun|twirl\w*|bore|boring)\b/i],
  ['throw', /\b(throw\w*|threw|hurl\w*|fling\w*|toss\w*)\b/i],
  ['shoot', /\b(shoot\w*|shot|let (?:it |the arrow |an arrow )?fly)\b/i],
  ['chop', /\b(chop\w*|fell(?:ing)?|hew\w*)\b/i],
  ['tap', /\b(tap\w*|knock\w*|rap(?:ping|ped)?|flick\w*|drum on|play)\b/i],
  ['hit', /\b(hit\w*|strik\w*|struck|bang\w*|whack\w*|beat\w*|hammer\w*|pound\w*|smash\w*|crack\w*|knap\w*|chip\w*|split\w*|break\w*|crush\w*|thump\w*|bash\w*)\b/i],
  ['tie', /\b(tie|tying|bind\w*|lash\w*|knot\w*|wrap\w*|wind|weav\w*|plait\w*|braid\w*|twist\w*|sew\w*|stitch\w*|thread\w*|coil\w*)\b/i],
  ['dip', /\b(dip\w*|soak(?!ed)\w*|(?<!\b(?:the|my|a|his|some|six|still|this|that|these|those|is|are) )wet(?!\s+(?:charcoal|wood|sticks?|clay|leaves|grass|moss|sand|stones?|reeds?|pieces?|ones?|things?)\b)|wash\w*|rins\w*|dunk\w*|float\w*|fill\w*)\b/i],
  ['scrape', /\b(scrap\w*|shav\w*|carv\w*|whittl\w*|cut\w*|saw\w*|sharpen\w*|trim\w*|notch\w*|peel\w*|strip\w*|slic\w*|scratch\w*|score)\b/i],
  ['rub', /\b(rub\w*|grind\w*|polish\w*|smooth\w*|smear\w*|spread\w*|paint\w*)\b/i],
  ['bend', /\b(bend\w*|bent|flex\w*|fold\w*|curl\w*)\b/i],
  ['pull', /\b(pull\w*|tug\w*|stretch\w*|tear\w*|part(?:ing)?|pluck\w*)\b/i],
  ['blow', /\b(blow\w*|breathe)\b/i],
  ['taste', /\b(tast\w*|lick\w*|nibbl\w*|bite|chew\w*|sip\w*|drink\w*|eat\w*)\b/i],
  ['smell', /\b(smell\w*|sniff\w*)\b/i],
  ['press', /\b(press\w*|push\w*|squeez\w*|knead\w*|pat|poke\w*|stand on|sit on)\b/i],
  ['drop', /\b(drop\w*|let (?:it |them )?(?:go|fall))\b/i],
  ['shake', /\b(shak\w*|rattl\w*)\b/i],
  ['join', /\b(put|set|fit\w*|push .* into|stand|stack\w*|lean|balance|lay|place|hang)\b/i],
  ['look', /\b(look\w*|turn\w*|hold\w*|held|feel\w*|listen\w*|weigh\w*|lift\w*|tip\w*|see)\b/i],
];
const SPINRUB = /\brub\w*\s+(?:(?:the|my|a|that|this|one|his)\s+)?(?:[\w-]+\s+){0,2}?(?:stick|twig|spindle)\b[^.]*\b(?:hollow|notch|hole|hoof|smok\w*|fire|ember\w*|hot|warm\w*|heat\w*)\b/i;
const SPUN = /\b(?:spin|spins|spinning|twirl\w*|drill(?:s|ing)?)\s+(?:(?:the|my|a|that|this|one|his)\s+)?(?:[\w-]+\s+){0,2}?(?:stick|twig|spindle)\b/i, STICKISH = /\b(stick|sticks|twig|twigs|spindle|rod|stem|shaft|drill)\b/i;
// spinning a stick he names shows a stick, whether or not one was listed with what he took up, and it stands in the wood
const spun = (sc) => (sc.tool && STICKISH.test(sc.tool.name || '') ? sc : { ...sc, work: sc.work && !/\b(flint|flake)\b/i.test(sc.work.name || '') ? sc.work : sc.tool, tool: oneStick(sc.tool || { id: 'stick' }) });
export function actOf(intent) {
  if (/\bover (?:his|my|a) knee\b/i.test(intent || '')) return 'bend';
  if (twirls(intent || '') || SPINRUB.test(intent || '') || SPUN.test(intent || '') || /\b(?:stick|twig|spindle) (?:\w+ )?(?:spun|twirled)\b/i.test(intent || '')) return 'drill'; // a stick worked for heat stands between his palms and turns
  if (/^\W*(?:to )?warm(?:ing)? (?:my|his) (?:hands|paws)\b/i.test(intent || '') && !/\b(?:rub\w*|fire)\b/i.test(intent)) return 'look'; // the thing only lies in his lap
  const s = String(intent || '').replace(/^\W*(?:to|try to|i will|and see)\s+/i, '').split(/\b(?:to see|so that|because|and see|until|in case|hoping)\b/i)[0]; let best = null;
  for (const [k, re] of ACTS) { const m = s.match(re); if (m && (!best || m.index < best.i)) best = { k, i: m.index }; }
  return best ? best.k : 'look';
}
const COUNT = [[/\bonce\b|\bone (?:hard |light |good |sharp )?(?:tap|knock|blow|hit)\b/i, 1], [/\btwice\b|\btwo times\b/i, 2], [/\b(?:three|3) times\b|\bthree\b (?:\w+ )?(?:taps|knocks|blows|hits)\b/i, 3], [/\b(?:four|five|4|5) times\b/i, 5]];
export const timesOf = (s) => (COUNT.find(([re]) => re.test(s || '')) || [0, 0])[1];
export const forceOf = (s) => (/\b(gently|gentle|softly|soft|lightly|light|careful\w*|slowly|a little)\b/i.test(s || '') ? 0.45 : /\b(hard|harder|whack\w*|smash\w*|bash\w*|with all|strong\w*|heav\w*)\b/i.test(s || '') ? 1.35 : 1);
const plainly = (t) => String(t || '').replace(/\b(?:did|does|do|would|could|has|had|is|was|were)(?: not|n[’']t)\b(?:(?!\b(?:and|but|though)\b)[^.,;])*|\b(?:nothing|never|no|not a|without)\b(?:(?!\b(?:and|but|though)\b)[^.,;])*/gi, ' ');
// how the thing itself came out of it: only what is said to have happened, and not what did not
export function endOf(what, made = []) {
  const s = plainly(what); if (made.length) return 'made';
  return /\b(broke\w*|snapped|shatter\w*|went to bits|came apart|fell apart|split (?:in|right|apart)|cracked right through|in two|to pieces|tore)\b/i.test(s) ? 'broke' : /\b(crack\w*|dent\w*|chip\w*|split|notch|scratch\w*|flake\w*|marks?)\b/i.test(s) ? 'marked' : /\b(slip\w*|came (?:loose|undone)|let go|fell (?:off|over|out|down)|rolled|slid)\b/i.test(s) ? 'slipped' : 'same';
}
export const moodOf = (end, what) => (end === 'made' || /\bsmall flame stood up\b/i.test(what || '') && !/\b(?:burned down before|it was gone)\b/i.test(what) ? 'proud' : /\b(bitter|foul|rancid|rank|sour|vile|nasty|reek\w*|stinks?|stank|tastes? (?:bad|awful|horrible))\b/i.test(plainly(what)) ? 'yuck' : /\b(hurt|stung|burn(?:t|ed) (?:him|his)|sore|jumped back)\b/i.test(plainly(what)) ? 'ouch' : end === 'broke' || end === 'slipped' || /\b(?:would not|did not) (?:hold|work|stay|catch|light|come|go|break|cut|take)\b/i.test(what || '') ? 'down' : 'curious');
const mine = (t) => t.replace(/\bhimself\b/gi, 'myself').replace(/\bhis\b/gi, (x) => (x[0] === 'H' ? 'My' : 'my')).replace(/\bhim\b/gi, 'me');
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1), end = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
// all of it, never cut off. What he put as something he was doing ("scraping a hollow") is something he will try doing
export const saysBefore = (intent) => { const s = mine(whole(deed(intent)).replace(/^\W*(?:to\s+)/i, '').replace(/^(?:i will|i want to|i mean to|try to|trying to)\s+/i, '').replace(/^try(?:ing)?\s+(?=the |a |an |my |out |to |\w+ing\b)(?:to )?/i, (x, k, all) => (/^try(?:ing)?\s+(?:to |\w+ing\b)/i.test(all) ? '' : 'try '))); const l = s.charAt(0).toLowerCase() + s.slice(1); return s ? end(/^(?:(?:sitting|staying|settling)\b[^,]*,\s*)?\w{2,}ing\b/i.test(s) && !/^(?:bring|sing|ring|swing|cling|fling|string|spring)\b/i.test(s) || /^(?:the|a|an|my|some|its|that|this|two)\b/i.test(s) ? `I will try ${l}` : `I will ${l}`) : null; };
// one kept when there was only room for so many letters lost its end: it stops at the last whole part of it
const whole = (t) => (t.length === 200 && !/[.!?]$/.test(t) ? t.replace(/\s+\S*$/, '').replace(/\s+(?:to see\b.*|to|and|then|in|on|the|a|it)$/i, '') : t);
// he says only what can be said in his own voice: a sentence that has him in it as "he" is left out, and not turned about
export const saysAfter = (what) => { const l = String(what || '').split(/(?<=[.!?])\s+/).filter((x) => x.length > 6 && !/\b(he|he'd|he's|mizzle)\b/i.test(x)); return l.length ? cap(mine(l.length > 1 && l[0].length < 60 ? `${l[0]} ${l[1]}` : l[0])) : null; };
// What more is to be seen of it than the first thing his hands did: tying something on and then bending it, how far it would bend, which of the two broke, and whether a piece of it fell
const last = (x) => String((x && x.name) || '').toLowerCase().replace(/\b(?:of|with|off|from|very|that)\b.*$/, '').replace(/[^a-z ]+/g, ' ').trim().split(/\s+/).at(-1), STIFF = /\b(?:barely|hardly|scarcely) (?:gives?|gave|bends?|bent|moves?|moved)\b|\b(?:would not|will not|does not|did not|won't|doesn't|didn't) (?:bend|give)\b|\btoo stiff\b/i, SUPPLE = /\beasy curve\b|\bjump(?:s|ed) straight\b|\b(?:a long|a good) way\b|\b(?:bends?|bent|curves?|curved|gives?|gave) (?:easily|right round|a long way|double|well|nicely)\b|\b(?:supple|springy)\b/i;
export function more(intent, what, sc) {
  const said = String(intent || ''), seen = String(what || ''), out = {};
  if (sc.act === 'tie' && /\b(?:bend(?:s|ing)?|flex(?:es|ing)?)\b(?! (?:of|in|where)\b)/i.test(said)) out.then = 'bend';
  if (sc.act === 'bend' || out.then) out.give = STIFF.test(seen) ? 0.3 : SUPPLE.test(seen) ? 1 : 0.6;
  if ((sc.act === 'bend' || out.then) && /\bhangs? together\b|\bhung together\b|\bheld (?:together )?by (?:\w+ ){0,2}(?:strands?|splinters?|bark)\b/i.test(seen)) { out.end = 'broke'; out.hangs = 1; } // split, and not parted
  if (sc.act === 'join' && /\b(?:blow\w*|breathe)\b/i.test(said)) out.then = 'blow';
  if (sc.act === 'drill' || sc.legs) Object.assign(out, heatOf(plainly(seen)));
  if (sc.legs && sc.end === 'broke' && /\bwent to bits in his hand\b/i.test(seen) && !/\bcracked right through\b/i.test(seen)) { out.end = /\bslip\w*/i.test(seen) ? 'slipped' : 'same'; return out; } // the flint he scraped with gave out, and nothing that he spun
  if (sc.end === 'broke') {
    const w = last(sc.work), t = last(sc.tool), at = seen.split(/(?<=[.!?])\s+/).filter((x) => endOf(x) === 'broke'), of = (n) => !!n && at.some((x) => x.toLowerCase().includes(n));
    if (sc.tool && !of(w) && (!sc.work || of(t) || at.some((x) => /\bin his hand\b/i.test(x)))) out.broke = 'tool';
    if (at.some((x) => /\b(?:falls?|fell|drops?|dropped)\b/i.test(x))) out.fell = 1;
  }
  return out;
}
// Compact the saved drawing rather than replacing it with a coloured sack.
// Round insignificant coordinates and omit non-geometric descriptive labels;
// preserve the actual parts, colour, orientation, scale and material.
const hueOf = (o) => (((o.model || {}).parts || [])[0] || {}).color;
const compactModel = model => {
  if (!model || !Array.isArray(model.parts)) return model;
  const round = xs => Array.isArray(xs) ? xs.map(x => Number.isFinite(x) ? Math.round(x*1000)/1000 : x) : xs;
  return {...model,parts:model.parts.map(({is, ...p})=>({...p,size:round(p.size),pos:round(p.pos),...(p.rot ? {rot:round(p.rot)} : {})}))};
};
const single = (o) => { const m = o && treeStick(o); return m ? { ...o, model: m } : o; };
// A thing as it was then. For exceptional elaborate models retain as many
// original visible parts as fit the bounded replay budget (largest first).
export function asWas(i0) {
  if (!i0) return null;
  const i = i0.done && !Array.isArray(i0.done) ? i0 : look(i0), o = { id:i.id,name:i.name };
  for (const k of ['model','state','kind','wood','woods','art','tip','fletch','traits']) if (i[k] !== undefined && i[k] !== null) o[k]=i[k];
  if (!o.model && !o.art) { const p=handParts(i.name,i.note||'',woodOf(i),i); if(p) o.model=sized(i,{v:3,parts:p}); }
  if (o.model && JSON.stringify(o).length > 1800) { const c=hueOf(o); if(c)o.color=c; }
  if (JSON.stringify(o).length > BIG && o.model) {
    const c=hueOf(o); o.model=compactModel(o.model);
    if(JSON.stringify(o).length>BIG && o.model.parts?.length>1) {
      const volume=p=>(p.size||[]).reduce((n,v)=>n*(Number(v)||1),1);
      const parts=[...o.model.parts].sort((a,b)=>volume(b)-volume(a)); o.model={...o.model,parts};
      while(parts.length>1 && JSON.stringify(o).length>BIG) parts.pop();
    }
    if(JSON.stringify(o).length>BIG){delete o.model;if(c)o.color=c;}
  }
  return single(o);
}
// a ribbon or a cord wound round what he spins is pulled to and fro, and is not what he spins it in
const isLine = (o) => !!o && /\b(ribbons?|cords?|twine|string|rope|thread|yarn|vines?|laces?|thongs?|strips?|strands?|sinews?)\b/i.test(String(o.name || '').split(/\b(?:with|tied|bound|on|and|in|from|round)\b/i)[0]) && !STICKISH.test(o.name || '');
// what he named and had by him all along, for the place it is spun in
const namedIn = (m, says, not) => { const t = String(says || '').toLowerCase(); return (m.pack || []).find((i) => !not.some((x) => x && x.id === i.id) && !STICKISH.test(i.name || '') && !isLine(i) && (matterOf(i) || {}).kind !== 'loose' && last(i).length > 2 && new RegExp(`\\b${last(i)}\\b`).test(t)) || null; };
// of several sticks, the one he says he spins ("the short stick spun in the notch")
const spunOne = (says, l) => { const m = /\b(\w+) (?:stick|twig|spindle)\b(?: \w+)? (?:spun|spinning|turned|twirled)\b|\b(?:spin|spinning|twirl|twirling|turn|turning) (?:the|my|a) (\w+) (?:stick|twig|spindle)\b/i.exec(says || ''), w = m && (m[1] || m[2]).toLowerCase(); return (w && w.length > 2 && l.find((x) => x && STICKISH.test(x.name || '') && x.name.toLowerCase().includes(w))) || null; };
// which of them is worked, and which he works it with
// out of a lot of sticks he works one
const oneStick = (i) => ({ id: i.id, name: 'a thin stick', model: { v: 3, parts: [{ shape: 'cylinder', size: [0.07, 0.66, 0.07], pos: [0, 0.035, 0], rot: [0, 0, 1.5708], color: '#a98a5f', metal: 0, glow: false, seg: 8 }, { shape: 'cylinder', size: [0.04, 0.09, 0.04], pos: [0.15, 0.08, 0], rot: [0, 0, 0.6], color: '#8f7049', metal: 0, glow: false, seg: 6 }] } });
export function handsOf(intent, items, on, act = '', other = false) {
  const bow = items.find((x) => /\bbow\b/i.test(x.name || '')), rest = items.filter((x) => x !== bow);
  if (bow && act === 'shoot') return { work: bow, tool: rest.find((x) => /\b(arrow|shaft|spear|stick|dart)\b/i.test(x.name || '')) || rest[0] || null };
  if (act === 'throw') return { work: null, tool: items.find((x) => /\b(spear|javelin|dart|arrow)\b/i.test(x.name || '')) || items[0] || null };
  if (act === 'drill') { const up = spunOne(intent, rest) || rest.find((x) => /\b(stick|spindle|drill|stem|shaft|rod|twig)\b/i.test(x.name || '')) || rest[0] || null; const line = bow ? null : rest.find((x) => x !== up && isLine(x)), others = rest.filter((x) => x !== up && x !== line), wood = others.find((x) => !/\b(flint|flake|stone|rock|knife|axe|blade)\b/i.test(x.name || '')); return { work: wood || others[0] || null, tool: up && /\b(sticks|twigs|rods)\b/i.test(up.name || '') ? oneStick(up) : up, ...(bow ? { bow } : line ? { cord: line } : {}) }; } // one of them stands in the other wood, not the whole lot
  if (['hit', 'tap', 'chop'].includes(act) && items.length > 2) { const p = struckPair(items, intent); if (p && p[0].i !== p[1].i) items = [p[0].i, p[1].i]; } // what only lies there under the blows is not what he strikes with
  const last = (x) => String(x.name || '').toLowerCase().replace(/[^a-z ]+/g, ' ').trim().split(/\s+/).at(-1), tool = (String(intent || '').toLowerCase().match(/\b(?:with|using|against|on|by) (.*)$/) || [])[1] || '';
  if (on || (other && items.length === 1 && ['hit', 'chop', 'tap', 'scrape', 'rub'].includes(act))) return { work: null, tool: items[0] || null }; // what he works at stands on the island: a tree, a rock, something he made
  if (items.length < 2) return { work: items[0] || null, tool: null };
  const by = items.find((x) => last(x) && (tool.split(/,|\b(?:to|and|so|then|until)\b/)[0] || '').includes(last(x))), t = by || items.find((x) => /\b(stone|rock|flake|flint|axe|knife|hammer|blade|spine|needle)\b/i.test(x.name || '')) || items[1];
  return { work: items.find((x) => x !== t), tool: t };
}
const bare = (n) => String(n || '').toLowerCase().replace(/^(a|an|the)\s+/, '');
// something he made that stands on the island, if that is what he is at
export const standing = (m, req) => (req.on || []).map((w) => (m.creations || []).find((c) => Number.isFinite(c.x) && (c.id === String(w).toLowerCase() || (c.name && bare(c.name) === bare(w))))).find(Boolean);
// he goes up to it, near enough to reach
export function upTo(c, p) { const d = Math.hypot(p.x - c.x, p.z - c.z) || 1; return d > 7 ? {} : { x: Math.round((c.x + ((p.x - c.x) / d) * 1.25) * 100) / 100, z: Math.round((c.z + ((p.z - c.z) / d) * 1.25) * 100) / 100, face: { x: c.x, z: c.z } }; }
const handsAlone = (items) => ({ work: (items || []).find((i) => (matterOf(i) || {}).kind !== 'loose') || (items || [])[0] || null, tool: null });
// a go of several pieces is played piece by piece. One that is a single piece is only put right: the peg turns, and what it stands in lies still
// the stick that he works in is drawn whole, with its notch, also when its own drawing is too long to keep: a stick out of a heap of them could not be seen lying there by itself
const plainStick = (o, i) => { const r = o && o.model && o.model.rope; if (!r || r.as !== 'pile' || r.n !== 1) return o; const c = o.color || (r.woods || [])[0] || '#a98a5f', cyl = (size, pos, color) => ({ shape: 'cylinder', size, pos, rot: [0, 0, 1.5708], color, metal: 0, glow: false, seg: 10 }), notched = /\bnotch\w*\b/i.test(`${i.name || ''} ${i.note || ''}`);
  return { ...o, model: { v: 3, parts: [cyl([0.13, 0.95, 0.13], [0, 0.065, 0], c), cyl([0.12, 0.01, 0.12], [0.48, 0.065, 0], '#e6d6b0'), cyl([0.12, 0.01, 0.12], [-0.48, 0.065, 0], '#e6d6b0'), ...(notched ? [{ shape: 'box', size: [0.07, 0.05, 0.1], pos: [0, 0.11, 0.035], rot: [0, 0, 0], color: '#1c1512', metal: 0, glow: false, seg: 0 }] : [])] } }; };
const kept = (l) => ({ ...l, ...Object.fromEntries(['work', 'tool', 'bow', 'cord', 'heap', 'cap', 'slab', 'bed'].filter((k) => l[k]).map((k) => [k, l[k].model && ['curls', 'bed'].includes(l[k].id) ? l[k] : k === 'work' ? plainStick(asWas(l[k]), l[k]) : asWas(l[k])])) });
const inTurn = (sc, legs) => { if (!legs || sc.on) return sc; const L = legs.map(kept), { bow, cord, work, tool, ...rest } = sc, { n, ...one } = L[0]; return { ...rest, ...one, work: one.work || null, tool: one.tool || null, legs: L }; };
// what he had in his hands for one that is past, as far as it is still to be found, and by its name where it is not
const hadThen = (m, t) => (t.ids || []).map((id, k) => { const name = (t.names || [])[k], own = ['work', 'tool', 'bow', 'cord'].map((w) => t.sc[w]).find((x) => x && x.id === id && (x.model || x.art)); if (own) return own; const i = [...(m.pack || []), ...((m.workshop || {}).items || []), ...(m.out || [])].find((x) => x.id === id && x.name === name); return i || (name ? { id, name } : null); }).filter(Boolean);
// a bow, and nothing for it to turn: he turns the bow itself over in his hands, and there is nothing that could make dust
const BOW_ALONE = (i) => !!i && /\bbow\b/i.test(i.name || '') && !/\b(?:stick|drill)\b/i.test(i.name || '');
export const justBow = (sc) => { if (!['rub', 'drill'].includes(sc.act) || sc.on || sc.legs || sc.cord) return sc; const all = [sc.work, sc.tool, sc.bow].filter(Boolean); if (!all.length || !all.every(BOW_ALONE)) return sc; const { bow, smoke, ...rest } = sc; return { ...rest, act: 'look', work: all[0], tool: null }; };
// Compact, immutable context captured at the time of the actual action, not from
// today's weather or the place he happens to be in when the scene is watched.
export function sceneEnvironment(sim, m, now) {
  const p = life.pose(sim, now), w = life.weatherInfo(sim.weather || m.weather);
  const id = life.inHome(p) ? 'burrow' : life.inCafe(p,0) ? 'cafe' : life.inShed(p) ? 'workshop' : Object.entries(life.knownPlaces(sim)).filter(([,q])=>q && Math.hypot(q.x-p.x,q.z-p.z)<4).sort(([,a],[,b])=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]?.[0];
  return { x:Math.round(p.x*100)/100, z:Math.round(p.z*100)/100, place:id||'open', label:id && life.PLACES[id]?.name ? `${id === 'burrow' && !life.inHome(p) ? 'outside ' : ''}${life.PLACES[id].name}` : 'out on the island', sheltered:life.inHome(p) || life.inCafe(p,0) || !!life.inShed(p), ...(w ? {weather:life.weatherSentence(sim.weather||m.weather), falling:life.snowing(w)?'snow':w.wet?'rain':'none'} : {}), snow: Math.max(0,Math.min(1,Number(m.snow?.deep)||0)), light: Math.max(0,Math.min(1,life.daylight(now))) };
}
// Something laid on a fire that burns, or his breath on it: the fire is in the picture, and what he had goes onto it a piece at a time
const SPINS = /\b(?:spin\w*|spun|twirl\w*|drill\w*|rub\w*)\b/i, FIRE_SAID = /\b(?:fire|embers?|flames?|coals|red)\b/i, BLOWS = /\b(?:blow\w*|breathe|fan)\b/i, COLD = /\b(?:cold ash|quite cold|nothing there is alight|hissed)\b/i, MANY = /\b(?:sticks|twigs|pieces|bits|branches|bundle|heap|shavings|curls|cones|leaves)\b/i;
const NO_HEARTH = /\b(?:no (?:exposed )?fire|not within reach|nothing (?:glows|caught|there is alight)|cold clay|cold ash|still sealed|quite cold)\b/i;
export function byFire(sc, says, what, items, state, actual = null) {
  // A settled charcoal feed is authoritative: do not infer its count, prop, or
  // final fire state from the judge's prose. Old replays can still be recovered.
  if (!actual && NO_HEARTH.test(what || '')) return sc;
  const onlyCoal = (items || []).filter(isCoal), coal = actual?.coal || (FEEDS.test(says || '') && onlyCoal.length && (items || []).every(isCoal) && /\b(?:glow\w*|fire climbed|flame ran|red at the edges)\b/i.test(what || '') ? onlyCoal.reduce((a, i) => a + (saidPieces(says, bitsOf(i)) || bitsOf(i)), 0) : 0);
  if (coal && onlyCoal.length && (!actual || actual.ids.every(id=>onlyCoal.some(i=>i.id===id)))) {
    const w = onlyCoal[0], blow = BLOWS.test(says || '') ? 2 : 0, { bow, cord, up, then, smoke, red, lit, on, legs, ...rest } = sc;
    const one = { id: w.id, kind: 'coal', name: 'a small piece of charcoal' };
    return { ...rest, act: 'feed', n: coal + blow, work: coal > 1 ? asWas(w) : null, tool: asWas(one), hearth: { from: actual?.from || state || 'flames', to: actual?.to || 'flames', lay: coal, coal, blow, ...(actual?.profile ? { profile: actual.profile } : {}) } };
  }
  const s = String(says || ''), l = (items || []).filter(i=>i && (!actual || actual.ids.includes(i.id))), feeds = (actual || FEEDS.test(s)) && l.length > 0, blow = BLOWS.test(s); if (!actual && (sc.legs || sc.on || sc.got || /\bglowing (?:end|edge)\b/i.test(s) || SPINS.test(s) || COLD.test(what || '') || !(feeds || (blow && FIRE_SAID.test(s))) || l.some((i) => !goesOn(i, s) && !/\b(?:hoof|bracket|fungus)\b/i.test(i.name || '')))) return sc;
  const w = l.find((i) => /\b(?:sticks?|twigs?|branch\w*|logs?|wood)\b/i.test(i.name || '')) || l[0] || null, many = !!w && MANY.test(w.name || ''), lay = !feeds ? 0 : many ? 3 : Math.min(2, l.length), one = many ? { ...oneStick(w), ...(/\b(?:stick|twig|branch|wood)/i.test(w.name) ? {} : { name: w.name }) } : w, { bow, cord, up, then, smoke, red, lit, ...rest } = sc;
  return { ...rest, act: 'feed', n: lay + (blow ? 2 : 0), work: feeds ? (many ? asWas(w) : l.find((i) => i !== w) ? asWas(l.find((i) => i !== w)) : null) : null, tool: feeds ? asWas(one) : null, hearth: { from: actual?.from || state || (/\b(?:embers?|glow\w*|red|coals)\b/i.test(s) ? 'embers' : 'flames'), to: actual?.to || (/\b(?:flames?|flared|yellow|blaz\w*|burn(?:s|ed|ing)? (?:up|bright\w*))\b/i.test(plainly(what)) ? 'flames' : 'embers'), lay, blow: blow ? 2 : 0, ...(actual?.profile ? {profile:actual.profile} : {}), ...(coal ? {coal} : {}) } };
}
const fireBy = (m, req) => {
  const e = req.sceneEnv;
  // Old scene calls stored coordinates only. Do not treat those as a recorded
  // indoor setting; the settled result still decides whether anything burned.
  return e && !(e.sheltered === true && e.place === 'burrow') ? nearest(m, e, NEAR, true) : null;
};
export const sceneOf = (m, req, ...a) => {
  const actual = a[1]?.fireFeed, f = fireBy(m, req), sc = justBow(sceneAs(m, req, ...a));
  const result = actual || f ? byFire(sc, req.intent, a[1]?.what, a[0], f?.state, actual) : sc;
  // Only add an observation when we have one. Ordinary handwork keeps its
  // immutable environment intact, and legacy recordings retain unknown context.
  const hearth = result.hearth ? true : NO_HEARTH.test(a[1]?.what || '') ? false : undefined;
  const environment = req.sceneEnv && (hearth === undefined ? req.sceneEnv : { ...req.sceneEnv, hearth });
  return { ...result, ...(environment ? { environment } : {}) };
};
function sceneAs(m, req, items, verdict, made = []) {
  const says = req.intent, on = standing(m, req), act0 = /^He tied\b.*\bThat was as far as he got\b/i.test(verdict.what || '') ? 'tie' : actOf(says), noStick = act0 === 'drill' && !SPUN.test(says) && !on && !(items || []).some((i) => STICKISH.test(i.name || '')), act = noStick ? 'rub' : act0, bareHands = noStick ? handsAlone(items) : null, // with no stick there is nothing to spin, and he is only rubbing
    h = bareHands || handsOf(says, items || [], on, act, !!(req.on || []).length), e = endOf(verdict.what, made);
  const at = act === 'drill' && SPUN.test(says) ? spun({ work: h.work, tool: h.tool }) : h; if (act === 'drill' && !on && (!at.work || h.cord && STICKISH.test(at.work.name || ''))) at.work = namedIn(m, says, [at.tool, h.cord]) || at.work;
  const legs = made.length ? null : legsOf(says, items, verdict.what), S = inTurn({ act, work: at.work, tool: at.tool, ...(h.bow ? { bow: h.bow } : {}), ...(h.cord ? { cord: h.cord } : {}), on }, legs);
  if (legs && !on) { const { on: _on, ...seen } = S; return { n: timesOf(says), hard: forceOf(says), end: e, ...more(says, verdict.what, { ...S, end: e }), mood: moodOf(e, verdict.what), say: saysBefore(says), after: saysAfter(verdict.what), ...seen }; }
  return { act, n: timesOf(says), hard: forceOf(says), end: e, ...more(says, verdict.what, { act, end: e, work: at.work, tool: at.tool }), mood: moodOf(e, verdict.what), say: saysBefore(says), after: saysAfter(verdict.what), work: asWas(at.work), tool: asWas(at.tool), ...(h.bow ? { bow: asWas(h.bow) } : {}), ...(h.cord ? { cord: asWas(h.cord) } : {}), ...(!on && !h.work && h.tool && (req.on || []).length ? { up: 1 } : {}), ...(on ? { on: { ...asWas(on), x: on.x, z: on.z } } : {}), ...(made.length ? { got: asWas(made[0]) } : {}) };
}
// only the last few are kept whole, so that it does not grow
export const thin = (tries) => { let left = KEEP; const out = []; for (const t of [...tries].reverse()) { if (t && t.sc && left-- <= 0) { const { sc, ...rest } = t; out.push(rest); } else out.push(t); } return out.reverse(); };
// (his words are put together afresh from what was kept of the try, so that one kept before they were put right is right too)
const hued = (m, o0) => { const o = single(o0); if (!o || o.model || o.color || o.art) return o; const p = (m.pack || []).find((x) => x.id === o.id && x.name === o.name), c = p && hueOf(p); return c ? { ...o, color: c } : o; };
export const scenesPublic = (m) => (m.tries || []).filter((t) => t && t.sc).map((t) => { const spins = t.intent && SPUN.test(t.intent); const none = !spins && t.sc.act === 'drill' && !t.sc.on && ![t.sc.tool, t.sc.work].some((i) => i && STICKISH.test(i.name || '')); let sc = spins ? spun({ ...t.sc, act: 'drill' }) : none ? { ...t.sc, act: 'rub', ...handsAlone([t.sc.work, t.sc.tool].filter(Boolean)) } : t.sc; if (sc.act === 'drill' && !sc.on && !sc.bow && !sc.cord && isLine(sc.work)) sc = { ...sc, cord: sc.work, tool: asWas(spunOne(t.intent, m.pack || [])) || sc.tool, work: asWas(namedIn(m, t.intent, [sc.tool])) }; // one from before such a go was counted, that was only said to be for a fire: what came of it tells that he spun the peg, and that is what is shown
    if (!sc.legs && !sc.on && !sc.got && t.ids && meansFire(t) && /\bspun the peg in the notch\b/i.test(t.what || '')) { const by = { ...m, pack: [...(m.pack || []), ...((m.workshop || {}).items || [])] }, q = asFire(by, { ids: [], intent: t.intent }), legs = q.ids.length ? legsOf(q.intent, q.ids.map((id) => by.pack.find((i) => i.id === id)), t.what) : null; if (legs) sc = inTurn(sc, legs); }
    if (!sc.legs && !sc.on && !sc.got && t.ids) { const legs = legsOf(t.intent, hadThen(m, t), t.what); if (legs) sc = inTurn(sc, legs); } sc = justBow(sc); if (!sc.hearth && t.ids && sc.environment?.hearth !== false && /\b(?:embers?|flames?|glow\w*|smoke\w*|fire (?:climbed|grew|took))\b/i.test(t.what || '')) { const f = byFire(sc,t.intent,t.what,hadThen(m,t)); if (f !== sc) sc = f.environment?.sheltered && f.environment.hearth === undefined ? { ...f, environment: { ...f.environment, sheltered: false, label: `outside ${f.environment.label}` } } : f; } return { at: t.t, ...sc, ...(sc.cord ? { cord: hued(m, sc.cord) } : {}), ...(sc.work ? { work: hued(m, sc.work) } : {}), ...(sc.tool ? { tool: hued(m, sc.tool) } : {}), ...more(t.intent, t.what, sc), ...(t.intent ? { say: saysBefore(t.intent) } : {}), ...(t.what ? { after: saysAfter(t.what) } : {}), ...(sc.tool && sc.tool.name === 'a thin stick' ? { tool: oneStick(sc.tool) } : {}) }; });
