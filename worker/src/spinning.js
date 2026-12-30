// What comes of spinning wood on wood, told so that there is something in it to learn from: what he could see and feel that held it back, and never what to do about it.
// How far each way of doing it has got is his own memory, counted out of his own goes.
import { forFire, howFar } from './flames.js';
import { WOODY } from './heat.js';
const H = 3600_000;
const SLOW = /\b(?:slow(?:ly)?|gentl[ey]|gently|one (?:even |steady |slow )?(?:stroke|turn)(?: at a time)?|unhurried|careful(?:ly)?)\b/i, FAST = /\b(?:fast(?:er)?|quick(?:ly|er)?|hard(?:er)?|speed\w*|as (?:fast|hard|long) as|without stopping|not stop(?:ping)?|keep (?:on|going|it going|spinning)|longer)\b/i;
// blowing gently, or leaning in slowly, says nothing of how he spins
const TURNS = /\b(?:spin\w*|twirl\w*|drill\w*|saw\w*|draw\w*|turn\w*|bow|rub\w*|strokes?)\b/i, partsOf = (s) => String(s || '').split(/[,;.]|\b(?:and (?:then )?(?:blow|lean|see|watch)|if a red|until)\b/i).filter((x) => TURNS.test(x) && !/\b(?:blow|lean)\w*\b/i.test(x)).join(' , ');
export const paceOf = (intent) => { const s = partsOf(intent).replace(/\bhard (?:grey |old |outside|wood|peg|stick|wall|stone)\w*/gi, ' '); return SLOW.test(s) ? 'slow' : FAST.test(s) ? 'fast' : null; };
export const PACE = { slow: 0.8, fast: 1.05 };
// it smoked, and no glow came of it: why it went no further
export const stopped = ({ pace, notch, by }) => pace === 'slow' ? 'Each time he drew back for the next slow stroke, the smoke thinned, and it had cooled a little by the time the wood went round again.'
  : notch ? `He had to stop for breath before there was any red in it, and the smoke thinned and was gone.${by ? ` The ${by} ${/s$/.test(by) ? 'were' : 'was'} still pale and dry: no glow had come that far.` : ''}` : `The dust lay thin and scattered all round, and when he stopped it was cold at once.`;
// what lay by the glow and did not take it
export const untaken = (i, plain) => (i ? `It lay against the ${plain}, which is ${/\b(?:cord|string|rope|twine|thong)\b/i.test(plain) ? 'twisted hard and smooth' : 'thick and close'}, and only marked it brown` : 'It lay on bare wood with nothing to take it');
// ---- how far each way has got ----
const WAYS = [['in a stone cup or bowl', /\b(?:cup|bowl)\b/i, /\bnotch\b/i], ['in the hoof', /\bhoof\b/i], ['in the notch of a stick', /\bnotch\w*\b/i], ['on a flat stone, with no notch', /\bstone\b/i]], REACHED = ['nothing came of it', 'it only grew warm', 'it smoked', 'there was a red point', 'a flame stood up'];
export const wayOf = (s) => { const w = WAYS.find(([, re, not]) => re.test(s) && !(not && not.test(s))); return w ? w[0] : null; };
export function countGoes(m) {
  const c = { ...(m.spun || {}) }, since = m.spunAt || 0; let at = since;
  for (const t of m.tries || []) { if (!t || t.t <= since || !forFire(t) || /\b(?:not|without) (?:\w+ )?spinning\b/i.test(t.intent)) continue; at = Math.max(at, t.t); const w = wayOf(t.intent); if (!w) continue; const o = c[w] || { n: 0, best: 0, times: 0 }, k = howFar(t.what), best = Math.max(o.best, k); c[w] = { n: o.n + 1, best, times: k === best ? (best === o.best ? o.times : 0) + 1 : o.times }; }
  return at === since ? m : { ...m, spun: c, spunAt: at };
}
export function goesSoFar(m) {
  const l = Object.entries(m.spun || {}).filter(([, o]) => o.n > 1); return l.length ? [`Your own goes at spinning wood for fire, and the furthest each way has got:\n${l.map(([w, o]) => `- ${w}: ${o.n} goes. ${o.best < 2 ? `Every time, ${REACHED[o.best]} and no more` : `${REACHED[o.best][0].toUpperCase()}${REACHED[o.best].slice(1)} in ${o.times} of them`}.`).join('\n')}`] : [];
}
// one time: a cup of stone draws the heat away and cannot make smoke, but four goes at it were told as smoke, and one as a red point. And a loop that slipped was only a way of saying
// that it had come to nothing, so he set about mending a bow that had nothing wrong with it. What he thought about it since is his own and stays
const CUP = 'The end of the wood went round in the stone cup, wore blunt, and grew a little warm. The fresh shavings under it were ground to pale dust. The stone cup stayed cold, and no smoke came.', SLIP = /\s*Then the (?:\w+ )?loop slip(?:ped|s)(?: out of place)?,? and (?:it|everything|the spinning) stop(?:ped|s)\.|, then the loop slips and it stops\./gi;
const IN_CUP = (s) => /\bstone cup\b/i.test(s || '') && !/\bnotch\b/i.test(s || '') && /\bsp[iu]n/i.test(s || '');
const right = (did, came) => (typeof came !== 'string' ? came : IN_CUP(did) && howFar(came) > 1 ? CUP : came.replace(SLIP, (x) => (x[0] === ',' ? '. ' : ' ') + 'When he stopped, the dust was cold at once.'));
// the first fire he ever made had dropped out of the few that he remembers, and with it that a plain stick had done it
const FIRST = { at: Date.UTC(2026, 11, 26, 12, 12), did: 'spin the short stick in the notch of the hoof with the strung bow, with the shavings beneath', took: 'shavings' };
const first = (m) => ((m.flames || []).some((f) => f.at > FIRST.at + H && f.at < FIRST.at + 24 * H) && !m.flames.some((f) => Math.abs(f.at - FIRST.at) < H) ? [FIRST, ...m.flames] : m.flames);
// one time: "only a pinch of dust" was said of the burnt dust under the peg, and he took it for his shavings and blamed those, and the fungus. What had really stopped him was his breath
const PINCH = /(?:He had|There was|There had been) only a pinch of dust[^.]*\./gi, BREATH = 'He had to stop for breath before there was any red in it, and the smoke thinned and was gone.', unpinch = (s) => (typeof s === 'string' ? s.replace(PINCH, BREATH) : s);
export function trueDust(m) {
  if (m.trueDust1) return m; const l = (a, ...ks) => (Array.isArray(a) ? a.map((x) => (x && ks.some((k) => typeof x[k] === 'string' && unpinch(x[k]) !== x[k]) ? { ...x, ...Object.fromEntries(ks.filter((k) => typeof x[k] === 'string').map((k) => [k, unpinch(x[k])])) } : x)) : a), o = { ...m, trueDust1: 1 };
  if (m.tries) o.tries = l(m.tries, 'what'); if (m.events) o.events = l(m.events, 'text'); if (m.lessons) o.lessons = l(m.lessons, 'text'); if (m.story) o.story = l(m.story, 'text');
  if (m.projects && m.projects.list) o.projects = { ...m.projects, list: m.projects.list.map((p) => ({ ...p, ...(p.steps ? { steps: l(p.steps, 'came') } : {}) })) };
  return o;
}
// on 30 December the glowing bracket that he laid to the fire with two sticks was taken for his dinner and set to roast. He has it again, as it was when he laid it there
// 30 December, 18:39: what he laid on the fire from inside the burrow was gone and had fed nothing. The fire has it now, also if the snow has put it out since: that was counted as rain by mistake, and the diary does not say he never got to it. Once
const FED = 1798655955708;
export function fedLate(m) {
  if (m.fedLate1 || !(m.tries || []).some((t) => t && t.t === FED)) return m; const f = (m.fires || []).find((x) => x.id === 'f7' && !x.buried && (x.state === 'flames' || x.state === 'embers')), dead = !f && (m.fires || []).find((x) => x.id === 'f7' && x.state === 'out' && x.outAt > FED && x.outAt < FED + 3 * 3600_000), wrong = (e) => e.kind === 'later' && (e.t === FED || /^did not get to it yet: guess:/.test(e.label || ''));
  return { ...m, fedLate1: 1, ...(f ? { fires: m.fires.map((x) => (x === f ? { ...x, state: 'flames', fuel: Math.round(((x.fuel || 0) + 1) * 1000) / 1000 } : x)) } : {}), ...(dead ? { fires: m.fires.map((x) => (x === dead ? { ...x, state: 'flames', fuel: 1, unburnt: 0, outAt: undefined, leave: undefined, had: undefined, last: undefined } : x)) } : {}), ...(m.events ? { events: m.events.filter((e) => !wrong(e) && !(dead && e.kind === 'fire' && Math.abs(e.t - dead.outAt) < 5000)) } : {}), ...(m.interruptedTries ? { interruptedTries: m.interruptedTries.filter((x) => !/^guess:|loose sticks/i.test(x.text || '')) } : {}) };
}
// 30 December, 18:56: a sound glow in dry fungus and dry curls, blown to a flame in his burrow, and he was made to set it down on the snow that lay on his fire of a minute before. It took there, as it would have. Once
const ONSNOW = 1798656993025, TOOK = 'He put the glowing end to the bark curls and blew, and a small flame stood up. He laid it on the black ground where his fire had been, and the fire took hold again.';
export function snowTook(m) {
  if (m.snowTook1 || !(m.tries || []).some((t) => t && t.t === ONSNOW)) return m; const f = (m.fires || []).find((x) => x.id === 'f7'), say = (t) => String(t || '').replace(/, spinning a peg in the notch\b.*$/, ''), bark = (m.tries.find((t) => t && t.t === ONSNOW).ids || []).includes('p109') && ![...(m.pack || []), ...(m.out || [])].some((i) => i.id === 'p109');
  return { ...m, snowTook1: 1, fedLate1: 1, ...(f && f.state === 'out' ? { fires: m.fires.map((x) => (x === f ? { ...x, state: 'flames', fuel: 1, unburnt: 0, outAt: undefined, leave: undefined, had: undefined, last: undefined } : x)) } : {}),
    tries: m.tries.map((t) => (!t || t.t !== ONSNOW ? t : { ...t, intent: say(t.intent), what: TOOK, got: true, ...(t.sc ? { sc: { ...t.sc, act: 'join', then: 'blow', mood: 'proud', after: TOOK, work: { id: 'p120', name: 'a piece of dried bracket fungus' }, tool: { id: 'p109', name: 'curls of white bark' }, bow: undefined, cord: undefined, legs: undefined, smoke: undefined, red: undefined } } : {}) })),
    events: (m.events || []).map((e) => (e.t === ONSNOW && e.kind === 'make' ? { ...e, label: say(e.label), text: TOOK } : e)), lessons: (m.lessons || []).map((l) => (l.at === ONSNOW && /set it down on the snow/.test(l.text || '') ? { ...l, text: `lay the bark curls against the glowing end of the bracket fungus and blow gently, to make a small flame: ${TOOK}` } : l)),
    ...(bark ? { pack: [...(m.pack || []), { id: 'p109', name: 'a stick with its white bark peeled off', note: 'Pale, dry and light. The curls that came off it went into the fire.', wood: 'birch', wet: 14 }] } : {}) };
}
// what went on the fire of 30 December before it was written down on the fire itself. Once
export function fedSeed(m) {
  const f = (m.fires || []).find((x) => x.id === 'f7' && !x.tree); if (m.fedSeed1 || !f || !(m.tries || []).some((t) => t && t.t === FED)) return m;
  return { ...m, fedSeed1: 1, fires: m.fires.map((x) => (x !== f ? x : { ...x, laid: [{ t: FED, names: ['four loose sticks'], h: 1 }, { t: 1798656096685, names: ['two short pieces of stick'], h: 0.35 }, { t: ONSNOW, names: ['curls of white bark'], h: 0.1 }, ...(x.laid || [])].slice(-8) })) };
}
export function notDinner(m) {
  if (m.notDinner1) return m; const b = (m.baking || []).find((x) => x.item && x.heat === 'cooked' && WOODY(x.item)), un = (i) => (/\b(?:cooked|burnt|black\w*)\b.*\bbracket\b/i.test(i.name || '') ? { ...i, cooked: undefined, wet: 14, name: 'a piece of dried bracket fungus', note: 'A tough, dry fungus that once grew on the side of a tree. It is black and scorched along one edge. A gift from Quill.', traits: undefined, model: undefined } : i);
  return { ...m, notDinner1: 1, ...(b ? { baking: m.baking.filter((x) => x !== b), pack: [...(m.pack || []), b.item] } : {}), ...((m.pack || []).some((i) => un(i) !== i) ? { pack: m.pack.map(un) } : {}), ...((m.out || []).some((i) => un(i) !== i) ? { out: m.out.map(un) } : {}) };
}
export function trueReasons(m) {
  if (m.trueReasons1) return m; const o = { ...m, trueReasons1: 1, ...(m.flames ? { flames: first(m) } : {}) }, by = new Map((m.tries || []).filter(Boolean).map((t) => [t.t, t.intent]));
  if (m.tries) o.tries = m.tries.map((t) => { if (!t) return t; const what = right(t.intent, t.what); return what === t.what ? t : { ...t, what, ...(t.sc ? { sc: { ...t.sc, end: t.sc.end === 'slipped' ? 'same' : t.sc.end, after: what === CUP ? 'The stone cup stayed cold, and no smoke came.' : 'When he stopped, the dust was cold at once.' } } : {}) }; });
  if (m.events) o.events = m.events.map((e) => (e.kind === 'make' ? { ...e, text: right(by.get(e.t) || e.label, e.text) } : e));
  if (m.lessons) o.lessons = m.lessons.map((l) => { if (l.by !== 'hands') return l; const k = String(l.text).indexOf(': '), did = String(l.text).slice(0, k), came = right(by.get(l.at) || did, String(l.text).slice(k + 2)); return k < 0 ? l : { ...l, text: `${did}: ${came}` }; });
  if (m.projects && m.projects.list) o.projects = { ...m.projects, list: m.projects.list.map((p) => ({ ...p, steps: (p.steps || []).map((s) => ({ ...s, came: right(by.get(s.at) || s.did, s.came) })) })) };
  if (m.story) o.story = m.story.map((s) => (s && s.kind === 'failed' ? { ...s, text: right(s.text, s.text) === CUP ? `${String(s.text).split('. ')[0]}. ${CUP}` : right(s.text, s.text) } : s));
  return o;
}
