// Setting right what wear and weather have done to a thing. A blunt edge can be worked again if there is stone left in it, and a join that has gone loose can be drawn up or tied over. It stays
// the same thing: its name, what it was made of and what he did with it before go on with it. An edge that is worked again costs stone, and does not last for ever. He is told what he
// saw and felt, and never that a thing wants mending. What he can see of it afterwards is put beside what he saw of it before, and whether it was worth the trouble is for him to say.
import { wetOf, kindOf } from './weathering.js';
import { traitsOf } from './props.js';
import { looseness, slackWet } from './pieces.js';
import { isPiece, cutOf, wearOf, usesOf, tipCut } from './flint.js';
const nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|his)\s+/i, ''), r2 = (v) => Math.round(v * 100) / 100, H = 3600_000;
const R = (o) => ({ used: [], edit: {}, made: [], ...o });
export const MOST = 5; // how many times the same edge can be worked before it is all back and no edge
const SHARPEN = /\b(?:re-?)?(?:sharpen\w*|whet\w*|hon(?:e|es|ed|ing))\b/i, AFRESH = /\b(?:grind\w*|rub\w*|chip\w*|knock\w*|press\w*|flak\w*|work\w*)\b[^.;]{0,50}\bedge\b/i, NEW = /\b(?:new|fresh|again|sharp|keen|back)\b/i, FIRE = /\b(?:sparks?|fire|flames?|embers?|tinder)\b/i;
const RETIE = /\b(?:tighten\w*|re-?ti(?:e|es|ed)|re-?tying|re-?bind\w*|re-?lash\w*|mend\w*|repair\w*|(?:draw|pull)\w* (?:\w+ ){0,5}tight\w*)\b/i, FASTEN = /\b(?:ti(?:e|es|ed)|tying|bind\w*|lash\w*|wedge\w*|push\w*|fix\w*|secur\w*|fasten\w*|wrap\w*)\b/i, AGAIN = /\b(?:again|back|loose\w*|firm\w*|tight\w*|steady|wobbl\w*)\b/i, UNDO = /\b(?:untie|undo|unpick|take (?:it |them )?(?:apart|off)|loosen)\b/i;
const TIE = (i) => ['cord', 'hide', 'withy'].includes(kindOf(nm(i)).id) || (kindOf(nm(i)).id === 'fibre' && wetOf(i) >= 20);
const STONE = /\b(?:flint|obsidian|chert|stone|slate|quartz|axe|adze|hatchet|chopper)\b/i;
// ---------- edges ----------
const most = (t) => (t.small ? 3 : 6);
// only an edge that has been worn, on stone. How sharp it is, 0 to 1
const edgeOf = (i) => (i.tip ? i.tip.edge / most(i.tip) : Number.isFinite(i.edge) || (isPiece(i) && i.worn) ? r2(Math.min(i.edge ?? 1, isPiece(i) ? 1 - (i.worn || 0) / usesOf(i) : 1)) : null);
const hardEnough = (i) => { const t = traitsOf(i); return t.includes('hard') && !t.includes('brittle') && !t.includes('sharp') && ['stone', 'bone'].includes(kindOf(nm(i)).id); };
// what is to be made sharp comes straight after the word for it: a stick sharpened with a flake is a matter for the stick
const meansEdge = (said, i, items) => { const own = [...bare(nm(i)).toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2), 'edge', 'blade', 'it'], hit = SHARPEN.exec(said); if (!hit) return AFRESH.test(said) && NEW.test(said) && !FIRE.test(said);
  const after = said.slice(hit.index + hit[0].length).split(/\b(?:with|on|against|using|by|so|to|until|and)\b|[,.;]/i)[0].toLowerCase().split(/[^a-z]+/).filter(Boolean); return own.includes(after.at(-1)) && !(after.at(-1) === 'it' && items.some((x) => ['wood', 'bone'].includes(kindOf(nm(x)).id) && x !== i)); };
function sharpen(said, items) {
  const it = items.find((i) => STONE.test(`${nm(i)} ${i.note || ''}`) && edgeOf(i) !== null && edgeOf(i) < 0.7 && meansEdge(said, i, items)); if (!it) return null;
  const by = items.find((i) => i !== it && hardEnough(i)), was = edgeOf(it), n = it.honed || 0; if (!by) return R({ got: false, fact: 'He rubbed along the edge with his thumb and pushed at it with his claws. It stayed just as it was.' });
  if (n >= MOST || (isPiece(it) && cutOf(it) * (1 - 0.6 * wearOf(it)) < 0.16)) return R({ got: false, fact: `Small bits came off ${nm(it)}, but there was not enough stone left behind the edge. It came out as thick as it had been.` });
  const keen = r2(Math.max(0.4, 0.95 - 0.1 * n)); if (keen <= was) return R({ got: false, fact: `He went along the edge with ${nm(by)}. Dust came off, and it was no keener than before.` });
  // the stone that comes off is gone: it is a smaller thing afterwards than it was with the old edge on it
  const left = (wear) => 1 - 0.6 * wear, smaller = (cut, from, to) => r2(cut * Math.min(1, left(from) / left(to)) * 0.95), note = String(it.note || '').replace(/^(?:Its edge is chipped and blunt now|The stone on the end is chipped blunt|It is a good deal smaller than it was, and the edge is crushed in places)\.\s*/i, '');
  const edit = { honed: n + 1, unproved: was <= 0 ? 'blunt' : 'dull', note, traits: [...new Set([...traitsOf(it).filter((t) => t !== 'blunt'), 'sharp'])], ...(it.tip ? { tip: { ...it.tip, edge: Math.max(1, Math.round(keen * most(it.tip))), cut: smaller(tipCut(it.tip), 1 - was, 1 - keen) } } : { edge: keen, ...(isPiece(it) ? { cut: smaller(cutOf(it), wearOf(it), 0.8 * (1 - keen)), worn: 0 } : {}) }) };
  return R({ got: true, spare: true, edit: { [it.id]: edit }, fact: `He pushed ${nm(by)} along the edge, a little at a time, and small bits of stone came away from it. The round part went with them. When he drew it over his claw it caught. ${/s$/i.test(nm(it)) ? 'They are' : 'It is'} a little smaller than before.` });
}
// ---------- joins ----------
function tighten(said, items, now) {
  const it = items.find((i) => i.asm && i.asm.some((p) => p.join && looseness(p, i) >= 0.45)); if (!it || UNDO.test(said) || !(RETIE.test(said) || (FASTEN.test(said) && AGAIN.test(said)))) return null;
  const others = items.filter((i) => i !== it), tie = others.find(TIE); if (others.some((i) => i !== tie)) return null; // anything more than that is making something new of it
  const loose = it.asm.map((p, k) => [p, k]).filter(([p]) => p.join && looseness(p, it) >= 0.45), can = loose.filter(([p]) => tie || p.join.how === 'tied' || p.join.how === 'wedged'); if (!can.length) return R({ got: false, fact: `He pushed the ${bare(loose[0][0].was.name)} back where it had been. When he let go it moved again. There was nothing to hold it.` });
  const wet = Math.max(1, wetOf(it)), asm = it.asm.map((p, k) => { if (!can.some(([, n]) => n === k)) return p; const { weak, told, base, ...j } = p.join; return { ...p, join: { ...j, ...(tie ? { how: 'tied', by: nm(tie), wet: Math.round(wetOf(tie)) } : { wet: Math.round(slackWet(p.join, it)) }), base: wet, again: now } }; });
  const names = can.map(([p]) => bare(p.was.name)).join(' and the '), many = can.length > 1;
  return R({ got: true, used: tie ? [tie.id] : [], edit: { [it.id]: { asm } }, fact: tie ? `He went round the ${names} with ${nm(tie)}, over the old place and across it, and pulled. When he shook it, nothing moved.` : `He took up the slack, drew ${many ? 'the joins' : 'the join'} down tight again and shook it. The ${names} stayed where ${many ? 'they were' : 'it was'}.` });
}
export const work = (req, items, now) => { const said = String(req.intent || ''); return sharpen(said, items) || tighten(said, items, now); };
// ---------- before and after ----------
export const learn = (m, now, text) => ({ ...m, lessons: [...(m.lessons || []).filter((l) => l.text !== text), { at: now, by: 'hands', times: 1, text }].slice(-200) });
// the first cut with an edge that he has worked again, beside how it had been
export function firstCut(m, tool, saw, now) {
  const it = tool && (m.pack || []).find((i) => i.id === tool.id); if (!it || !it.unproved) return m; const { unproved, ...rest } = it;
  return learn({ ...m, pack: m.pack.map((i) => (i === it ? rest : i)) }, now, `${bare(nm(it)).replace(/^\w/, (c) => c.toUpperCase())}, since its edge was worked again: before that it was ${unproved === 'blunt' ? 'blunt, and slid and crushed more than it cut' : 'losing its edge'}. The first time he cut with it afterwards: ${saw}`.slice(0, 520));
}
// a join that he has drawn up again, some while on, if he has it on him
const LATER = 12 * H;
export function joinsLater(m, now) {
  const due = (p) => p.join && p.join.again && now - p.join.again >= LATER; if (!(m.pack || []).some((i) => i.asm && i.asm.some(due))) return m; let o = m;
  const pack = m.pack.map((i) => { if (!i.asm || !i.asm.some(due)) return i; for (const p of i.asm.filter(due)) o = learn(o, now, `The ${bare(p.was.name)} on ${nm(i)} was loose, and he fastened it again. A good while on, ${looseness(p, i) >= 0.45 ? 'it has begun to move about again' : 'it still does not move when he shakes it'}.`); return { ...i, asm: i.asm.map((p) => { if (!due(p)) return p; const { again, ...join } = p.join; return { ...p, join }; }) }; });
  return { ...o, pack };
}
