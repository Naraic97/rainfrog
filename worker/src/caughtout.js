// What happened to him when he was caught out: cold on the way home, wood he had left in the wet. It is kept as what happened, and comes back to him
// when it is cold. Other things that go wrong are kept beside it, and come back when he has their subject in mind. Nothing here says what to do about it: whether to be quick, to fetch ahead, or where to keep wood is for him to work out.
import * as life from '../../docs/life.js';
import { kindOf, wetOf } from './weathering.js';
import { openOnes } from './projects.js';
import { foggy } from './high.js';
import * as brew from './brew.js';
const H = 3600_000, DAY = 24 * H, KEEP = 6, MIN = 60_000, BURNS = ['wood', 'shavings', 'bark'];
// what is said when a thing gives out in his hands (trial.js, points.js)
const BROKE = /It went to bits in his hand, too small to hold\.|It parted at the thin place, and then at the next one\.|It cracked right through\.|The edge of the stone has gone\./, GONE_BAD = /^(?:noticed that|went back to) (.+?)(?: in my pack is now |, left .*: it is )(?:gone bad|rotted)/;
const at = (o) => Number.isFinite(o.x), near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const FIRST = ['cold', 'wet'], isFirst = (x) => FIRST.includes(x.kind);
// being cold and finding wood wet are kept as they always were, and the rest beside them, a few of each, so that none crowds out another
const remember = (C, t, kind, text) => { const l = C.list || [], had = [...l.filter((x) => isFirst(x) && !(x.kind === kind && t - x.t < 6 * H)), { t, kind, text }].slice(-KEEP); return [...l.filter((x) => !isFirst(x)), ...had].sort((a, b) => a.t - b.t); };

// ---- other things that go wrong ---- each is read out of what he saw happen and nowhere else: what went on while he was away or asleep is not here until he comes upon it.
// `on` is what has to be on his mind for it to come back to him, `n` how it is said when it has happened more than once
const OTHERS = {
  fire: { see: (e) => e.kind === 'fire' && /^(?:watched the rain put the fire out|found the last of the fire gone grey and cold)$/.test(e.label), on: /\b(?:fires?|flames?|embers?|hearth|kindling|firewood)\b/i, n: 'a fire went out while you were by it' },
  tool: { see: (e) => e.kind === 'make' && (BROKE.exec(e.text || '') || [])[0], on: /\b(?:tools?|flints?|flakes?|blades?|axe|knife|spears?|edge|sharp\w*|cord|cut|cutting|carv\w*|chop\w*)\b/i, n: 'something you were working with broke or went blunt in your hands' },
  mice: { see: (e) => e.kind === 'found' && /there was nothing there$|some of what he had put there was gone$/.test(e.label), on: FOODS(), n: 'food you had put by was gone when you came back to it' },
  spoilt: { see: (e) => { const x = GONE_BAD.exec(e.kind === 'weathered' ? e.label : ''); return !!x && kindOf(x[1]).id === 'food'; }, on: FOODS(), n: 'food you had kept went bad' },
  rot: { see: (e) => { const x = GONE_BAD.exec(e.kind === 'weathered' ? e.label : ''); return !!x && kindOf(x[1]).id !== 'food'; }, on: /\b(?:rot\w*|weather|shelter\w*|store|storing|dry|damp|leave (?:it|them) out(?:side)?|outside)\b/i, n: 'a thing of yours had rotted in the damp' },
  loose: { see: (e) => e.kind === 'workshop' && /\bcame away from\b/.test(e.label), on: /\b(?:ti(?:e|es|ed)|tying|bind\w*|bound|lash\w*|knots?|fasten\w*|cord|vines?|joins?|joints?|loose)\b/i, n: 'a piece came away from something you had put together' },
  drip: { see: (e) => e.kind === 'found' && /^water began to drip through the roof/.test(e.label), on: /\b(?:roof|drip\w*|leak\w*|burrow|my home)\b/i, n: 'water came through the roof of your home' },
};
function FOODS() { return /\b(?:food|eat|eating|berr(?:y|ies)|mushrooms?|nuts?|seeds|store|storing|larder|hungry|mice|mouse)\b/i; }
const EACH = 4, APART = 6 * H, OVERLAP = 10 * MIN;
const toYou = (t) => String(t).replace(/\bhe had\b/gi, 'you had').replace(/\bhis\b/g, 'your').replace(/\bmy\b/g, 'your').replace(/\bhe\b/g, 'you'), clip = (t, n) => (t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, '')}\u2026`);
// the same trouble again within a few hours is one time. Reading over the same happening twice changes nothing
function keep1(list, t, kind, text) { if (list.some((x) => x.kind === kind && Math.abs(x.t - t) < APART)) return list; const l = [...list, { t, kind, text }].sort((a, b) => a.t - b.t), of = l.filter((x) => x.kind === kind); return of.length > EACH ? l.filter((x) => x !== of[0]) : l; }
export const caughtNow = (m, now, kind, text) => { const C = m.caught || {}, list = keep1(C.list || [], now, kind, text); return list === C.list ? m : { ...m, caught: { ...C, list } }; };
function fromEvents(list, m, since, now) {
  for (const e of m.events || []) { if (!e || !(e.t > since) || e.t > now + MIN || now - e.t > 10 * DAY || !e.label) continue;
    for (const [kind, o] of Object.entries(OTHERS)) { const hit = o.see(e); if (!hit) continue; const what = toYou(clip(e.label, 150)); list = keep1(list, e.t, kind, `${/^(?:watched|found|went|looked|noticed|tried)\b/.test(what) ? `you ${what}`.replace(/^y/, 'Y') : what.replace(/^\w/, (c) => c.toUpperCase())}.${typeof hit === 'string' ? ` ${toYou(hit)}` : ''}`); break; } }
  return list;
}
export function caughtStep(sim, m, now, keep = 400) {
  const p = life.pose(sim, now), C = m.caught || {}, away = life.ashore(p) || life.atSail(sim), home = life.inHome(p) || p.sleeping;
  let list = fromEvents(C.list || [], m, (C.read || 0) - OVERLAP, now), events = m.events || [];
  const tell = (kind, label, text) => { list = remember({ list }, now, kind, text); events = [...events, { t: now, kind: 'feeling', label, text }].slice(-keep); };
  // when he set out, and whether he was already chilled then
  const out = home || away ? null : C.out || { at: now, chilled: (m.warm ?? 70) < 46 };
  if (out && m.coldNow && m.coldNow.at === now && now - out.at < 3 * H) {
    const mins = Math.max(1, Math.round((now - out.at) / MIN));
    tell('cold', 'was shivering before he got home', `${out.chilled ? 'You set out with a chill already on you, and' : 'You were warm when you left home, and'} ${mins < 3 ? 'almost at once' : `about ${mins} minutes later`} you were shivering, still out.`);
  }
  // wood he put down dry, out of his home, and finds soaked
  const wood = (m.out || []).filter((o) => at(o) && !o.gone && BURNS.includes(kindOf(o.name).id)), inside = (o) => o.place === 'burrow';
  const dry = new Set(C.dry || []);
  for (const o of wood) if (!inside(o) && wetOf(o) < 30) dry.add(o.id);
  const found = !home && !p.sleeping && !away ? wood.filter((o) => !inside(o) && dry.has(o.id) && wetOf(o) >= 60 && near(o, p) < 3) : [];
  if (found.length) {
    const kept = wood.some((o) => inside(o) && wetOf(o) < 30);
    tell('wet', `found ${found[0].name} soaked where he had left it`, `You had left ${found[0].name} ${found[0].at2 || 'out'} dry, and when you came back to it, it was soaked through.${kept ? ' What you had in your burrow was still dry.' : ''}`);
    for (const o of found) dry.delete(o.id);
  }
  return { ...m, caught: { list: list.some((x) => now - x.t > 10 * DAY && !isFirst(x)) ? list.filter((x) => isFirst(x) || now - x.t <= 10 * DAY) : list, read: now, out, dry: [...dry].filter((id) => wood.some((o) => o.id === id)) }, ...(events !== m.events ? { events } : {}) };
}
const when = (t, now) => (now - t < 3 * H ? 'Not long ago' : now - t < DAY ? 'Earlier' : now - t < 2 * DAY ? 'A day or so ago' : 'Some days ago');
// what has happened more than once, apart: the same trouble within a few hours is one time, not two. Only the count is told, and nothing of what it means
export function recurringCaught(list, now) {
  const episodes = (list || []).filter((x) => x && Number.isFinite(x.t) && now - x.t > 5 * MIN && now - x.t < 10 * DAY).sort((a, b) => a.t - b.t);
  const counts = {};
  for (const kind of ['cold', 'wet']) {
    let last = -Infinity, n = 0, latest = 0;
    for (const e of episodes.filter((x) => x.kind === kind)) {
      if (e.t - last < 6 * H) continue; // the same episode is not counted again
      last = e.t; latest = e.t; n++;
    }
    if (n >= 2) counts[kind] = { n, latest };
  }
  const hit = Object.entries(counts).sort((a, b) => b[1].latest - a[1].latest)[0];
  if (!hit) return '';
  const [kind, { n }] = hit;
  return kind === 'cold'
    ? `On ${n} separate occasions you remember lately, you began shivering while still away from home.`
    : `On ${n} separate occasions you remember lately, wood you had left dry was soaked when you came back to it.`;
}
// the other things, when what he is thinking of, means to do or has taken on has to do with them: only what has happened more than once, and one of them at a time
function related(sim, m, now, list) {
  if (foggy(m, now) || brew.foggy(m)) return ''; const mind = [...(m.thoughts || []).slice(-2).map((t) => t.text), ...(sim.queue || []).map((q) => q.text || q.thing), ...openOnes(m).map((p) => `${p.name} ${p.why || ''}`)].filter(Boolean).join(' '); if (!mind) return '';
  const hits = Object.entries(OTHERS).filter(([, o]) => o.on.test(mind)).map(([kind, o]) => [o, list.filter((x) => x.kind === kind && now - x.t < 10 * DAY && now - x.t > 5 * MIN)]).filter(([, l]) => l.length >= 2).sort((a, b) => b[1].at(-1).t - a[1].at(-1).t); if (!hits.length) return '';
  const [o, l] = hits[0], last = l.at(-1); return `On ${l.length} separate occasions you remember lately, ${o.n}. ${when(last.t, now)}: ${last.text}`;
}
export function caughtLines(sim, m, now) {
  const p = life.pose(sim, now), w = sim.weather || m.weather || {}; if (p.sleeping) return []; const all = (m.caught || {}).list || [], also = related(sim, m, now, all);
  const cold = (Number.isFinite(w.tempC) && w.tempC < 5) || (m.warm ?? 70) < 52; if (!cold) return also ? [also] : [];
  const list = all.filter(isFirst), pattern = recurringCaught(list, now);
  const details = list.filter((x) => now - x.t < 10 * DAY && now - x.t > 5 * MIN).slice(pattern ? -2 : -3).map((x) => `${when(x.t, now)}: ${x.text}`);
  const lines = pattern ? [pattern, ...details] : details; if (!also) return lines;
  return [...(lines.length < 3 ? lines : pattern ? [pattern, details.at(-1)] : details.slice(1)), also]; // never more than three
}
