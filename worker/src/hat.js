// A woven hat that somebody has left for him. It is plain and loosely woven, so it keeps most of the rain off and not all of it. He can put it on and take it off, and what he does to it
// comes out as it would with real reeds: damp stems go in between the rows, dry ones crack, leaves and bark turn the water. He is told what he sees and feels, and never what would make it better.
import * as life from '../../docs/life.js';
import { wetOf, onceDry } from './weathering.js';
import { weaveOf, isBind, lookOf } from './basket.js';
const nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|one|two|his)\s+/i, ''), has = (i, k) => (i.marks || []).includes(k);
export const isHat = (i) => !!(i && i.wv && i.wv.as === 'hat'), isWorn = (i) => isHat(i) && !!i.wv.on;
export const hatOn = (m) => (m.pack || []).find(isWorn) || null;
// ---------- what he is given ----------
const GIVEN = /\bhat$/i, WOVEN = /\b(reeds?|rush(?:es)?|straw|grass|sedge)\b/i, NOT = /\b(toy|tiny|doll'?s?|broken|wool\w*|felt|paper|picture)\b/i;
const START = { as: 'hat', of: 'reed', on: 0, loop: 1, rough: 0.6, c: '#b7a45c', c2: '#c9b972', t: '#8f8a5e', s: 41 };
const listed = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
export function noteOf(h) {
  const more = [h.cover === 'bark' && 'Pieces of bark lie over the top of it, tucked under the rows.', h.cover === 'leaf' && 'Leaves lie over the top of it, one over the edge of the next, tucked under the rows.', h.pad && 'There is something soft inside, where it sits on his head.', h.trim && `${h.trim === 'feather' ? 'A feather' : 'A flower'} is stuck in at one side.`].filter(Boolean);
  return ['Wide and shallow, woven of pond reeds, with a cord of plant fibre to tie under the chin.', h.close ? 'More reeds have been worked in between the rows, and hardly any light comes through.' : 'The weave is loose: held up to the sky, it shows small spots of light.', ...more].join(' ');
}
const given = (i) => (i.from === 'visitor' || (i.src && i.src.by === 'you')) && !i.wv && !i.made && GIVEN.test(nm(i)) && WOVEN.test(`${nm(i)} ${i.note || ''}`) && !NOT.test(nm(i));
const become = (i) => ({ ...i, wv: { ...START }, note: noteOf(START), model: lookOf(START), wet: 14, peak: undefined, dampH: 0 }); // the reeds were dried before anybody wove them
export function hatStep(m) {
  const fix = (l, held) => { let hit = false; const o = (l || []).map((i) => { const x = given(i) ? become(i) : isWorn(i) && !held ? { ...i, wv: { ...i.wv, on: 0 } } : i; if (x !== i) hit = true; return x; }); return hit ? o : l; }; // only what he has with him can be on his head
  const pack = fix(m.pack, true), out = fix(m.out), items = m.workshop && fix(m.workshop.items);
  return pack === m.pack && out === m.out && (!m.workshop || items === m.workshop.items) ? m : { ...m, pack, out, ...(m.workshop ? { workshop: { ...m.workshop, items } } : {}) };
}
// ---------- what it does ----------
const soaked = (i) => !i.tarred && wetOf(i) > 70;
// how much of the rain it keeps off him, 0 to 1
export function keepsOff(m) {
  const i = hatOn(m); if (!i || has(i, 'rotten')) return 0; const h = i.wv;
  return i.tarred ? 0.9 : Math.max(0.1, (h.cover === 'bark' ? 0.8 : h.cover === 'leaf' ? 0.65 : 0.35) + (h.close ? 0.15 : 0) - (soaked(i) && h.cover !== 'bark' ? 0.2 : 0));
}
const RAINS = ['rain', 'storm', 'drizzle'];
const through = (i) => { const h = i.wv; return i.tarred || (h.cover && h.close) ? 'It ran down the outside and dripped off the edge, and none of it came through' : h.cover ? 'It ran down the outside and dripped off the edge. One drop found its way in at the side' : h.close ? 'Most of it ran down to the edge. After a while the reeds went dark, and it began to come through slowly' : 'Some of it ran down to the edge and dripped off. The rest came through the gaps, a drop here and a drop there'; };
export function hatLines(sim, m, now) {
  const i = hatOn(m); if (!i) return []; const p = life.pose(sim, now), rain = !life.underRoof(p) && !life.inHome(p) && !life.inShed(p) && !life.inCafe(p, 0) && RAINS.includes((sim.weather || {}).kind);
  return [`You have the ${bare(nm(i))} on your head, tied under your chin.${rain ? ` The rain is falling on it. ${through(i).replace(/\bran\b/g, 'runs').replace('dripped', 'drips').replace('found', 'finds').replace(/\bcame\b/g, 'comes').replace('went dark, and it began', 'go dark, and it begins')}.` : ''}${soaked(i) ? ' It is full of water and heavy.' : ''}`];
}
// ---------- what he does with it ----------
const PUT_ON = /\b(?:put(?:ting)?|try(?:ing)?|pull(?:ing)?|set(?:ting)?|plac(?:e|ing)|sit|tie|tying|have)\b[^.;]*\b(?:on|head|chin)\b|\bwear(?:ing)?\b|\bdon\b/i, OFF = /\b(?:take|taking|pull|pulling|lift|lifting|get)\b[^.;]*\boff\b(?! the (?:ground|shelf|table|shrine|ledge|floor))|\bremov\w*|\buntie\b/i;
const FASTEN = /\b(weav\w*|tuck\w*|tie|tying|sew\w*|stitch\w*|push\w*|cover\w*|line|lining|lay\w*|put\w*|add\w*|fix\w*|fasten\w*|thread\w*|stick\w*|fill\w*|patch\w*|improv\w*|mend\w*|layer\w*|press\w*|stuff\w*|decorat\w*|work\w*|clos\w*|pack\w*|pad\w*|plug\w*|join\w*|attach\w*|make|better|keep\w*)\b/i, HARM = /\b(cut\w*|burn\w*|break\w*|unpick\w*|tear\w*|rip\w*|scrap\w*|fire|flame\w*)\b/i, WATER = /\b(water|pour\w*|drip\w*|rain|splash\w*|dunk\w*|wet)\b/i;
const kindOf = (i) => { const n = nm(i); return i.tar || /\btar\b/i.test(n) ? 'tar' : /\bfeathers?\b/i.test(n) ? 'feather' : /\b(flowers?|blossoms?)\b/i.test(n) ? 'flower' : /\b(moss|fur|wool|down|fluff|felt)\b/i.test(n) ? 'soft' : /\bbark\b/i.test(n) && !/\b(cord|rope|string|twine|thread|strips?|basket)\b/i.test(n) ? 'bark' : /\b(lea(?:f|ves)|fronds?|ferns?|bracken)\b/i.test(n) ? 'leaf' : weaveOf(i) ? 'reed' : isBind(i) || /\bthread\b/i.test(n) ? 'cord' : 'other'; };
const one = /\b(?:a|an|one|single)\b(?!.*\b(?:heap|handful|bundle|armful|pile|few|bunch)\b)/i;
export function work(m, req, items, rnd = Math.random) {
  const it = items.find(isHat), said = String(req.intent || ''); if (!it) return null; const h = it.wv, R = (o) => ({ used: [], edit: {}, made: [], ...o }), re = (nw) => ({ wv: nw, note: noteOf(nw), base: undefined, done: [], model: lookOf(nw), modelRev: undefined });
  const with1 = items.filter((i) => i !== it); if (HARM.test(said)) return null;
  if (!with1.length) {
    if (OFF.test(said) && !/\b(?:not|never|without)\b/i.test(said)) return h.on ? R({ got: true, edit: { [it.id]: { wv: { ...h, on: 0, habit: 0 } } }, fact: 'He pulled the cord loose from under his chin and lifted it off. The top of his head felt the air again.' }) : R({ got: false, fact: 'It was not on his head. He had it in his hands.' });
    if (PUT_ON.test(said)) return h.on ? R({ got: false, fact: 'It was on his head already. He pulled the cord a little tighter.' }) : R({ got: true, edit: { [it.id]: { wv: { ...h, on: 1 } } }, fact: `It sat down on his head like a lid, with the edge standing out past his eyes all round. He tied the cord under his chin and shook his head, and it stayed.${h.pad ? ' It was soft where it touched him.' : ' The reeds were a little scratchy where they touched him.'}` });
    if (WATER.test(said)) return R({ got: true, edit: { [it.id]: { wet: Math.max(wetOf(it), it.tarred ? 0 : 55) } }, fact: `He let water run over it. ${through(it)}.` });
    return null;
  }
  if (!FASTEN.test(said)) return null; const x = with1.find((i) => !['cord', 'tar', 'other'].includes(kindOf(i))) || with1.find((i) => kindOf(i) === 'other') || with1[0], k = kindOf(x), n = bare(nm(x)); if (k === 'tar') return null; // tar.js knows how that goes
  const spend = () => { const left = Number.isFinite(x.left) ? x.left : 1; return left > 1 ? { edit: { [x.id]: { left: left - 1 } } } : { used: [x.id] }; }, add = (nw, fact) => { const s = spend(); return R({ got: true, ...s, edit: { ...(s.edit || {}), [it.id]: re({ ...h, ...nw }) }, fact }); }, no = (fact) => R({ got: false, fact });
  if (k === 'reed') { if (h.close) return no('There was no gap left that a stem would go into.'); if (wetOf(x) < 28) return no(`The ${n} would not bend. Each stem cracked where it had to go under a row, and stood out from the side.`); return add({ close: 1 }, 'He worked the stems in between the rows, over one and under the next, all the way round. When he held it up there were only a few spots of light left in it.'); }
  if (k === 'leaf' || k === 'bark') {
    if (h.cover) return no(`There were things tucked in all over it already, and the ${n} would not go under with them.`);
    if (one.test(nm(x)) && k === 'leaf') return no('He tucked it under a row near the top. It covered one gap, and there were a great many others. It slid out again when he turned the hat round.');
    if (k === 'leaf' && (wetOf(x) < 22 || onceDry(x) && wetOf(x) < 45)) return no('They were too dry. They broke up as he pushed them under the reeds, and most of them ended up on his feet.');
    if (rnd() < (k === 'leaf' ? 0.25 : 0.15)) return no(`He started at the top and went down, and each new row of them pushed the last one out. The ${n} lay round him on the ground.`);
    return add({ cover: k }, k === 'bark' ? 'He pushed the pieces under the reeds from the edge upward, until each one lay over the top of the one below. They held.' : 'He started at the edge and went up, tucking the stalks under the reeds, so that each row lay over the one below. They held when he shook it.');
  }
  if (k === 'soft') return h.pad ? no('There was something soft in it already, and with more it would not go down on his head.') : add({ pad: 1 }, `He pushed the ${n} up into the top of it, under the reeds, and it stayed there. It did not scratch any more.`);
  if (k === 'feather' || k === 'flower') return h.trim ? no('There is one stuck in it already.') : add({ trim: k }, `He pushed the end of it in between two rows at the side. It stood up, and nodded when the hat moved.`);
  if (k === 'cord') return no('It has a cord on it already, and there was nothing for another one to hold.');
  return no(`There was nothing for the ${n} to hold on by. The side of the hat slopes, and it slid down and off the edge.`);
}
// at the bench the same things come of it as in his hands
export function atBench(item, other, d) {
  if (!isHat(item) && !isHat(other)) return null; const h = isHat(item) ? item : other, o = h === item ? other : item;
  return (o && work({}, { intent: `to work ${nm(o)} into the hat to make it better` }, [h, o])) || { used: [], edit: {}, fact: 'He turned it round and round in his hands, and it was as it had been.' };
}
// "I put the hat on" is a thing he does, whether he wrote it down as a try, as a use, or only as what he is doing now
const LATER = /\b(?:not|never|without|if|when|until|before|after|once|could|might|maybe|would|should|tomorrow|later|whether|wonder|next time)\b/i;
const wants = (r, it) => {
  const t = r.try, alone = t && (t.ids || []).length === 1 && t.ids[0] === it.id && !(t.on || []).length; if (r.use && r.use.item === it.id) return 'on';
  if (alone && !HARM.test(t.intent || '')) { if (OFF.test(t.intent) && !/\b(?:not|never|without)\b/i.test(t.intent)) return 'off'; if (PUT_ON.test(t.intent)) return 'on'; }
  for (const s of String(r.thought || '').split(/(?<=[.;!?])\s+|,\s+(?=and |so |then )/)) { if (!/\bhat\b/i.test(s) || LATER.test(s)) continue; if (it.wv.on && /\b(?:take|taking|pull|lift)\b[^.;]*\boff\b/i.test(s)) return 'off'; if (!it.wv.on && /\b(?:put|putting|pull|pulling)\b[^.;]{0,30}\bhat\b[^.;]{0,12}\bon\b|\b(?:put|putting|pull|pulling) on\b[^.;]{0,30}\bhat\b|\bhat\b[^.;]{0,12}\b(?:goes|going) on\b|\b(?:i will|i'll|i am going to|let me|i want to) wear\b/i.test(s)) return 'on'; }
  return null;
};
// It takes no trying out, and he can do it as often as he likes. Gives back what is left of his plan, and his mind with the hat where it is now
export function wearing(r, m, now) {
  const it = (m.pack || []).find(isHat), to = it && wants(r, it); if (!to) return { r, m };
  const alone = r.try && (r.try.ids || []).length === 1 && r.try.ids[0] === it.id, left = { ...r, ...(r.use && r.use.item === it.id ? { use: null } : {}), ...(alone ? { try: null } : {}) }, x = work(m, { intent: `to ${to === 'on' ? 'put on' : 'take off'} the hat` }, [it]);
  if (!!it.wv.on === (to === 'on')) return { r: left, m }; const n = { ...it, wv: { ...x.edit[it.id].wv, habit: 0, ...(to === 'off' ? { offAt: now } : {}) } }; // if he took it off himself, he wants it off
  return { r: left, m: { ...m, pack: m.pack.map((i) => (i === it ? n : i)), events: [...(m.events || []), { t: now, kind: 'make', label: `${to === 'on' ? 'put on' : 'took off'} the ${bare(nm(it))}`, text: x.fact, ids: [it.id] }].slice(-400) } };
}
// ---------- a habit ----------
// Once he has had it on in the rain he knows what it is for. After that, when rain catches him outside with it in his pack, he reaches for it without having to think, and hangs it up again at home
export function habitStep(sim, m, now) {
  const it = (m.pack || []).find(isHat); if (!it) return m; const p = life.pose(sim, now), home = life.inHome(p), under = home || life.underRoof(p) || life.inShed(p) || life.inCafe(p, 0), rain = !under && RAINS.includes((sim.weather || {}).kind), h = it.wv, set = (nw, e) => ({ ...m, pack: m.pack.map((i) => (i === it ? { ...i, wv: { ...h, ...nw } } : i)), ...(e ? { events: [...(m.events || []), { t: now, kind: 'feeling', ...e }].slice(-400) } : {}) });
  if (h.on && rain && !h.knows) return set({ knows: 1 });
  if (h.on && h.habit && home) return set({ on: 0, habit: 0 });
  if (!h.on && h.knows && rain && now - (h.offAt || 0) > 3600_000 && !p.sleeping && !['swim', 'soak'].includes(p.mode) && !life.atSail(sim) && !has(it, 'rotten')) return set({ on: 1, habit: 1 }, { label: `put on the ${bare(nm(it))}`, text: 'The first drops came down, and he had it on before he had thought about it.' });
  return m;
}
