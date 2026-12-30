// What goes with a go at making fire, besides the fire itself (fire.js): what he speaks of and has on him is in his hands, what he speaks of and has not is missed, nothing is told that
// did not happen, and the goes that ended in a flame stay with him. He is told none of the rest.
import { twirls, freshCurls, chipShavingsBlocked, wantsEdge, isEdge, isWood } from './fire.js';
import { MAX_TRY_ITEMS, saidPlain } from './trial.js';
import { isEmptyAnswer, clip } from '../../engine/mind.mjs';
const name = (i) => String((i && i.name) || '');
const SPUN = /\b(rub\w*|drill\w*|spin\w*|twirl\w*|bow)\b/i, WANTS = /\b(smok\w*|fire|flames?|ember\w*|glow\w*|red (?:point|glow)|tinder|alight|catch\w*)\b/i, CORDS = /\b(into|make|making|for)\b[^.;,]{0,24}\b(cord|thread|string|twine|yarn|rope)\b/i;
export const forFire = (req) => { const s = String((req && req.intent) || ''); return (SPUN.test(s) || twirls(s)) && WANTS.test(s) && !CORDS.test(s); };
// ---- what he speaks of ----
export const PARTS = [
  ['shavings', /\b(shavings?|curls)\b/i], ['grass', /\b(grass|hay|straw)\b/i], ['moss', /\bmoss\b/i], ['fluff', /\b(fluff|thistledown)\b/i], ['bark', /\bbark\b/i], ['leaves', /\b(leaf|leaves)\b/i], ['fibres', /\bfib(?:re|er)s?\b/i],
  ['hoof', /\bhoof\b/i], ['peg', /\bpegs?\b(?! (?:press|holder))/i], ['short stick', /\bshort (?:[\w-]+ )?(?:sticks?|pieces? of stick)\b/i, /\bshort\b.*\bsticks?\b/i], ['bow', /\bbow\b/i],
];
export const LOOSE = new Set(['shavings', 'grass', 'moss', 'fluff', 'bark', 'leaves', 'fibres']), GETS = /\b(scrap\w*|shav(?:e|ing) (?!s)|whittl\w*|peel\w*|cut\w*|gather\w*|fetch\w*|find\w*|without|no more|instead of)\b/i;
// what is on him and named in what he means to do is in his hands with the rest
export function withNamed(m, req, items) {
  if (!forFire(req)) { const i = items.some((x) => x.ember) && wantsEdge(req.intent, items) && (m.pack || []).find((x) => isEdge(x) && !items.includes(x)); return i ? [...items, i] : items; } const out = [...items];
  for (const [, said, is = said] of PARTS) if (out.length < MAX_TRY_ITEMS + 1 && said.test(req.intent) && !out.some((i) => is.test(name(i)))) { const i = (m.pack || []).find((x) => is.test(name(x)) && !out.includes(x)); if (i) out.push(i); }
  // he can only write down five things, and the flake was the sixth: with one on him he does not scrape with his bare fingers
  if (wantsEdge(req.intent, out)) { const i = (m.pack || []).find((x) => isEdge(x) && !out.includes(x)); if (i) out.push(i); }
  return out;
}
// "Trying the fire on the flat stone" is a go at it as much as any, though he does not say how. With a bow, something that stands up and something with a notch by him he does it the way he
// always has, and it comes out as that comes out. Said that way it is also counted with his other goes
const TRIES_FIRE = /\b(?:try\w*|mak\w*|start\w*|light\w*|get\w*|work\w* (?:on|at)|hav\w* (?:a|another) go at|see (?:if|whether))\b[^.;]{0,30}\b(?:fires?|flames?)\b/i, OTHERWISE = /\b(?:strik\w*|struck|knock\w*|sparks? (?:from|off|out)|feed\w*|bak\w*|cook\w*|roast\w*|put\w* out|cover\w*|ember\w*|draw\w*|look\w* (?:at|for)|read\w*|fire ?(?:pit|place|ring))\b/i;
export const meansFire = (req) => { const s = String((req && req.intent) || ''); return TRIES_FIRE.test(s) && !OTHERWISE.test(s) && !SPUN.test(s) && !twirls(s); };
const HAS_NOTCH = (i) => /\bnotch\w*\b/i.test(`${name(i)} ${i.note || ''}`) && !/\b(?:pegs?|arrows?|bow)\b/i.test(name(i));
export function asFire(m, req) {
  if (!meansFire(req) || /\b(?:glowing|still (?:red|glows)|red (?:end|edge)|embers?)\b/i.test(String(req.intent)) && /\b(?:blow\w*|breathe|lay\w*|against)\b/i.test(String(req.intent))) return req; /* with something that glows in his hands he has no need to spin for it */ const shelf = [...athome(m), ...((m.workshop || {}).items || []).filter((i) => ['shelf', 'bench'].includes(i.where) && !i.button)], all = [...(m.pack || []), ...shelf, ...(m.out || [])], held = (req.ids || []).map((id) => all.find((i) => i.id === id)).filter(Boolean), said = String(req.intent).toLowerCase();
  const find = (is) => held.find(is) || shelf.find((i) => is(i) && said.includes(calledSo(i))) || (m.pack || []).find(is), bow = find((i) => /\bbow\b/i.test(name(i))), low = find((i) => HAS_NOTCH(i)), up = find((i) => i !== low && /\bpegs?\b(?! (?:press|holder))/i.test(name(i))) || find((i) => i !== low && /\bshort\b.*\bsticks?\b/i.test(name(i)));
  if (!bow || !low || !up) return req; const kit = [low, up, bow].map((i) => i.id), one = /\bpegs\b/i.test(name(up)) ? 'a peg' : `the ${calledSo(up)}`;
  return { ...req, ids: [...kit, ...(req.ids || []).filter((id) => !kit.includes(id))].slice(0, MAX_TRY_ITEMS), intent: `${String(req.intent).replace(/[.\s]+$/, '')}, spinning ${one} in the notch of the ${calledSo(low)} with the ${calledSo(bow)}` };
}
// a red point that nothing took: whoever puts it into words may leave that out, and it is the one thing there was to see
export function withWhy(told, so) {
  const w = /\bIt lay (?:on bare wood with nothing to take it|against [^.]*?marked it brown)/.exec(String(so || '')); if (!w || /\bnothing\b[^.]{0,30}\b(?:take|catch|hold)\b|\bbare wood\b|\bmarked it brown\b/i.test(told || '')) return told;
  return `${String(told || '').trim()} The red point ${w[0].replace(/^It lay/, 'had lain')}.`;
}
// and what he names that is on a shelf in the workshop belongs to the go as well: he fetches it, or takes it down if he is there. Otherwise he spins the wood on whatever he
// happens to have on him, and is told that it came to nothing
const calledSo = (i) => name(i).split(/,| with /i)[0].replace(/^(?:an?|the|some|his|my) /i, '').trim().toLowerCase();
const athome = (m) => (m.out || []).filter((i) => i.place === 'burrow' && !i.gone && Number.isFinite(i.x));
export function withShelved(m, req) {
  // what lies in his burrow is no further off than that, and it is what he means when he speaks of the notch and has nothing with a notch on him
  if (!req || !forFire(req)) return req; const said = String(req.intent).toLowerCase(), shelf = [...athome(m), ...((m.workshop || {}).items || []).filter((i) => ['shelf', 'bench'].includes(i.where) && !i.button)], all = [...(m.pack || []), ...shelf, ...(m.out || [])], ids = [...(req.ids || [])], has = (is) => all.some((i) => (ids.includes(i.id) || (m.pack || []).includes(i)) && is(i));
  const add = (is) => { const i = ids.length < MAX_TRY_ITEMS && !has(is) && shelf.find(is); if (i) ids.push(i.id); };
  for (const i of shelf) { const c = calledSo(i); if (c.includes(' ') && new RegExp(`\\b${c.replace(/[^a-z0-9 ]/g, '.')}\\b`).test(said)) add((x) => calledSo(x) === c); }
  if (/\bnotch\b/.test(said) && !/\b(?:cut\w*|carv\w*|mak\w*|whittl\w*|hoof)\b/.test(said)) add((i) => HAS_NOTCH(i) && isWood(i));
  for (const [w, re, is = re] of PARTS) if (re.test(said) && !(LOOSE.has(w) && GETS.test(said))) add((i) => is.test(name(i)));
  return ids.length > (req.ids || []).length ? { ...req, ids } : req;
}
// the go as it is made: his words with the names of things in them, and everything that he speaks of and has on him in his hands
export function inHand(m, req) {
  const has = [...(m.pack || []), ...((m.workshop || {}).items || []), ...(m.out || [])], intent = saidPlain(req.intent, has), r = { ...req, intent, ...(req.why ? { why: saidPlain(req.why, has) } : {}), ...(req.guess ? { guess: saidPlain(req.guess, has) } : {}) }, items = (req.ids || []).map((id) => has.find((i) => i.id === id)); if (items.some((i) => !i)) return r;
  return { ...r, ids: withNamed(m, r, items).map((i) => i.id) };
}
// a thing that he speaks of in what he means to do: it is not the one to put down when his hands are full
const LAST = (s) => (String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').trim().split(/\s+/).at(-1) || '').replace(/s$/, '');
export const spokenOf = (intent, i) => [LAST(name(i)), LAST(name(i).split(/\b(?:with|of|on|in|from|tied|bound)\b/i)[0])].some((w) => w.length > 2 && new RegExp(`\\b${w}s?\\b`, 'i').test(String(intent || '')));
// the peg he speaks of is not with him, so it is a stick that he stands up and spins, and it is told so
const PEG = /\bpegs?\b(?! (?:press|holder))/i, NO_PEG = /\b(?:carv\w*|whittl\w*|cut\w*|mak\w*|shap\w*|sharpen\w*)\b[^.;,]{0,30}\bpegs?\b/i;
// a press is only what he pushes down with. It is a stick under it that goes round, or a peg if he has one there
const PRESSED = /\b(?:spin\w*|spun|twirl\w*|turn\w*|drill\w*)\b[^,;.]{0,40}\bpeg (?:press|holder)\b/i;
export const underPress = (req, items) => { const up = PRESSED.test(req.intent) && items.some((i) => /\bpeg (?:press|holder)\b/i.test(name(i))) && (items.find((i) => PEG.test(name(i))) || items.find((i) => /\bshort\b.*\bsticks?\b/i.test(name(i))) || items.find((i) => /\bsticks?\b/i.test(name(i)) && !/\bbow\b/i.test(name(i)))); return up ? `The press has nothing in it that goes round, so he stood ${PEG.test(name(up)) ? 'a peg' : /\b(?:pieces|sticks|twigs)\b/i.test(name(up)) ? `one of the ${name(up).replace(/^(?:an?|the|his|some) /i, '')}` : `the ${name(up).replace(/^(?:an?|the|his) /i, '')}`} under it and spun that. ` : ''; };
// he speaks of a notch in the peg, and it is the stick that has it: so he can see it for himself
const PEG_NOTCH = /\bnotch (?:of|in) (?:the |a |my |one )?(?:[\w-]+ ){0,2}pegs?\b/i;
const whoseNotch = (req, items) => { const peg = items.find((i) => PEG.test(name(i))), low = items.find((i) => HAS_NOTCH(i) && isWood(i)); return peg && low && forFire(req) && PEG_NOTCH.test(req.intent) && !/\bnotch\w*\b/i.test(`${name(peg)} ${peg.note || ''}`) ? `There is no notch in the peg. The notch is in the ${calledSo(low)}, and that is where he stood the peg. ` : ''; };
export function withoutPeg(req, items, what) {
  { const n = whoseNotch(req, items); if (n && !String(what || '').startsWith(n)) return n + (what || ''); }
  { const u = forFire(req) ? underPress(req, items) : ''; if (u && !String(what || '').startsWith(u)) return u + (what || ''); }
  if (!forFire(req) || !PEG.test(req.intent) || NO_PEG.test(req.intent) || items.some((i) => PEG.test(name(i))) || !items.some((i) => /\bsticks?\b/i.test(name(i)) && !/\bbow\b/i.test(name(i)))) return what;
  return `There was no peg with him, so he stood a stick up in its place. ${String(what || '').replace(/\b(?:(?:rough|small|short|hard|wooden|soft) )*pegs?\b(?! (?:press|holder))/gi, 'stick')}`;
}
// one time: he had scraped shavings for the glow to go into, and was told that it lay on bare wood
const BARE = /\bon (?:the )?bare wood with nothing to (?:take|catch|hold) it\b/gi;
export function onShavings(m) {
  if (m.onShavings1) return m; const o = { ...m, onShavings1: 1 }, at = new Set((m.tries || []).filter((t) => t && String(t.what || '').search(BARE) >= 0 && freshCurls(t.intent, (t.names || []).map((n, k) => ({ id: `n${k}`, name: n })))).map((t) => t.t)); if (!at.size) return o;
  const put = (s) => (typeof s === 'string' ? s.replace(BARE, 'on the fresh shavings, and they did not take') : s);
  o.tries = m.tries.map((t) => (t && at.has(t.t) ? { ...t, what: put(t.what), ...(t.sc && t.sc.after ? { sc: { ...t.sc, after: put(t.sc.after) } } : {}) } : t)); if (m.events) o.events = m.events.map((e) => (at.has(e.t) ? { ...e, text: put(e.text) } : e)); if (m.lessons) o.lessons = m.lessons.map((l) => (at.has(l.at) ? { ...l, text: put(l.text) } : l));
  if (m.projects && m.projects.list) o.projects = { ...m.projects, list: m.projects.list.map((p) => ({ ...p, steps: (p.steps || []).map((s) => (at.has(s.at) ? { ...s, came: put(s.came) } : s)) })) }; return o;
}
// what he counts on to catch the glow, and has not got
export function missed(req, items) {
  if (!forFire(req)) return '';
  if (chipShavingsBlocked(req.intent, items)) return 'The flint chips were too small to hold as a blade, so he made no fresh shavings.';
  if (wantsEdge(req.intent, items)) return 'He had nothing with an edge on him to scrape with, so there were no fresh shavings.';
  if (GETS.test(req.intent)) return ''; const gone = PARTS.filter(([w, said]) => LOOSE.has(w) && said.test(req.intent) && !items.some((i) => said.test(name(i)))).map(([w]) => w);
  return gone.length ? `He felt about for the ${gone.join(' and the ')}, and there was none with him.` : '';
}
// ---- nothing is told that did not happen ----
const STEPS = [/\bwarm\w*|\bheat\w*/i, /\bsmok\w*|\bscorch\w*|\bchar(?:s|red|ring)?\b/i, /\bglow\w*|\bember\w*|\bred (?:point|spot|speck|dot|heart|eye)\b/i, /\bflames?\b|\bcaught fire\b|\bfire (?:catches|caught|takes|took)\b/i];
const NOT = /\b(?:no|not|never|without|nor|neither|nothing)\b[^.;]*/gi;
export const howFar = (text) => { const s = String(text || '').replace(NOT, ' '); return STEPS.reduce((a, re, i) => (re.test(s) ? i + 1 : a), 0); };
export const PLAIN_END = 'He kept at it for a good while. What he had in his hands grew a little warm, and that was all.';
// told: how it was put into words. so: the plain facts, when they were worked out. A telling that goes further than they do is not used
export const truly = (told, so) => (howFar(told) > (so ? howFar(so) : 1) ? so || PLAIN_END : told);
// ---- the goes that ended in a flame ----
const STOOD = /\ba small flame stood up\b/i, KEEP = 6, tidy = (s) => clip(String(s || '').replace(/^(?:tried |I(?:'ll| will| mean to) )?(?:to )?/i, '').replace(/,? (?:to see|and (?:watch|see))\b.*$/i, '').replace(/[….\s]+$/, ''), 170);
const took = (s) => { const x = /\bspread into the ([^,.]+),/i.exec(s || ''); return x ? x[1].trim() : null; };
export const keepFlame = (m, now, intent, fact) => ({ ...m, flames: [...(m.flames || []), { at: now, did: tidy(intent), ...(took(fact) ? { took: took(fact) } : {}) }].slice(-KEEP) });
// one time: the flames he had before they were kept. They are still in his record, in his tries, his days and his long work
export function oldFlames(m) {
  if (m.flames) return m;
  const all = [...((m.projects || {}).list || []).flatMap((p) => (p.steps || []).map((s) => ({ at: s.at, did: s.did, came: s.came }))), ...(m.events || []).filter((e) => e.kind === 'make').map((e) => ({ at: e.t, did: e.label, came: e.text })), ...(m.tries || []).map((t) => ({ at: t.t, did: t.intent, came: t.what }))].filter((x) => x.at && x.did && STOOD.test(x.came || ''));
  const by = new Map(); for (const x of all) { const k = [...by.keys()].find((t) => Math.abs(t - x.at) < 60_000) ?? x.at, old = by.get(k); if (!old || tidy(x.did).length > old.did.length) by.set(k, { at: x.at, did: tidy(x.did), ...(took(x.came) ? { took: took(x.came) } : {}) }); }
  return { ...m, flames: [...by.values()].sort((a, b) => a.at - b.at).slice(-KEEP) };
}
export const flameLines = (m) => ((m.flames || []).length ? [`Goes of yours that did end in a flame:\n${m.flames.map((f) => `- ${f.did}.${f.took ? ` The glow went into the ${f.took}.` : ''}`).join('\n')}`] : []);
// one time: "leave empty" was a blank left blank, and was taken for the name of a place, a wish and an interest. And what he came across is told of him, not to him
export function noBlankNames(sim, m) {
  if (m.blankNames1) return { sim, m }; const kept = (o) => o && Object.fromEntries(Object.entries(o).filter(([k]) => !isEmptyAnswer(k)));
  const names = sim.names && Object.fromEntries(Object.entries(sim.names).filter(([, n]) => !isEmptyAnswer(n)));
  const events = (m.events || []).filter((e) => !/^named the place he found: \(?leave (?:it )?(?:empty|blank)\)?$/i.test(e.label || '')).map((e) => (e.kind === 'found' && /^came across .* where your fire was$/.test(e.label || '') ? { ...e, label: e.label.replace('your fire', 'his fire') } : e));
  return { sim: { ...sim, ...(names ? { names } : {}), ...(sim.xp ? { xp: kept(sim.xp) } : {}) }, m: { ...m, blankNames1: 1, events, ...(m.practice ? { practice: kept(m.practice) } : {}), wishes: (m.wishes || []).filter((w) => !isEmptyAnswer(w.name)), interests: (m.interests || []).filter((i) => !isEmptyAnswer(i.name)) } };
}
