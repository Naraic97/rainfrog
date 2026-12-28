// What happened to him when he was caught out: cold on the way home, wood he had left in the wet. It is kept as what happened, and comes back to him
// when it is cold. Nothing here says what to do about it: whether to be quick, to fetch ahead, or where to keep wood is for him to work out.
import * as life from '../../docs/life.js';
import { kindOf, wetOf } from './weathering.js';
const H = 3600_000, DAY = 24 * H, KEEP = 6, MIN = 60_000, BURNS = ['wood', 'shavings', 'bark'];
const at = (o) => Number.isFinite(o.x), near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const remember = (C, t, kind, text) => [...(C.list || []).filter((x) => !(x.kind === kind && t - x.t < 6 * H)), { t, kind, text }].slice(-KEEP);
export function caughtStep(sim, m, now, keep = 400) {
  const p = life.pose(sim, now), C = m.caught || {}, away = life.ashore(p) || life.atSail(sim), home = life.inHome(p) || p.sleeping;
  let list = C.list || [], events = m.events || [];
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
  return { ...m, caught: { list, out, dry: [...dry].filter((id) => wood.some((o) => o.id === id)) }, ...(events !== m.events ? { events } : {}) };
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
export function caughtLines(sim, m, now) {
  const p = life.pose(sim, now), w = sim.weather || m.weather || {}; if (p.sleeping) return [];
  const cold = (Number.isFinite(w.tempC) && w.tempC < 5) || (m.warm ?? 70) < 52; if (!cold) return [];
  const list = (m.caught || {}).list || [], pattern = recurringCaught(list, now);
  const details = list.filter((x) => now - x.t < 10 * DAY && now - x.t > 5 * MIN).slice(pattern ? -2 : -3).map((x) => `${when(x.t, now)}: ${x.text}`);
  return pattern ? [pattern, ...details] : details;
}
