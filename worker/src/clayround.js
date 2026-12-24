// One round of the island, gathering up what the rain has made soft: he goes to each of his soft clay things in turn, pushes it back into plain clay and carries
// it off, an armful at a time, to one heap under the workshop roof, where it keeps. What is dry and hard, or fired, he leaves standing.
import * as life from '../../docs/life.js';
import { soft } from './claywear.js';
import { upNow } from './notice.js';
import { partsMadeOf, RECOVER } from './brain.js';
const MIN = 60_000, KEEP = 400, ARMFUL = 3, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100, W = life.PLACES.workshop, HEAP = 'a big heap of soft clay';
const isLump = (i) => /\blump of (?:soft )?clay$/i.test(i.name || '') && (i.wet ?? 60) >= 34, the = (n) => (/^(a|an|the|his)\b/i.test(n) ? n.replace(/^an? /i, 'the ') : `the ${n}`);
export const softThings = (m) => (m.creations || []).filter((c) => soft(c) && Number.isFinite(c.x));
// set going once, when there are a good many of them standing about soft
export function startRound(m, now) { if (m.clayRound !== undefined) return m; const l = softThings(m); return l.length < 3 ? m : { ...m, clayRound: { from: now, n: 0, load: 0, wet: 0, k: 0, names: [] } }; }
const heapSpot = () => { const p = life.inShedAt(-0.75, -0.35); return { x: r2(p.x), z: r2(p.z) }; };
function knead(m, c, now) {
  const R = m.clayRound, w = (c.clay || {}).wet ?? 60, rest = [...new Set(partsMadeOf(c))].filter((x) => x !== 'clay' && x !== 'mud' && RECOVER[x]); let next = m.packNext || 1;
  const left = rest.map((x) => ({ id: `p${next++}`, name: RECOVER[x], note: `It came out of the ${String(c.name).replace(/^(a|an|the) /i, '')}.`, at: now, uses: 0, x: r2(c.x + 0.4), z: r2(c.z + 0.2), y: 0, place: 'open', at2: `where the ${String(c.name || 'thing').replace(/^(a|an|the) /i, '')} stood`, leftAt: now, seen: { key: 'made', text: 'as you left it', at: now } }));
  return { ...m, packNext: next, creations: m.creations.filter((x) => x.id !== c.id), out: [...(m.out || []), ...left], clayRound: { ...R, n: R.n + 1, load: R.load + 1, wet: R.wet + w, names: [...R.names, c.name || 'something of clay'], hold: null },
    events: [...(m.events || []), { t: now, kind: 'make', label: `pushed ${the(c.name || 'something of clay')} back into plain clay and took it up`, text: `It gave way under his hands and lost its shape. He folded it over on itself until there was no seam left in it.${left.length ? ` ${left.map((x) => x.name).join(' and ')} came out of it, and he laid that to one side.` : ''}` }].slice(-KEEP) };
}
// one squashed lump for each thing that went into it, piled up from the bottom
export function heapModel(n) {
  const S = [[0, 0, 0], [0.24, 0, 0.08], [-0.22, 0, 0.1], [0.05, 0, -0.24], [0.08, 0, 0.27], [-0.2, 0, -0.16], [0.26, 0, -0.17], [0.03, 1, 0.03], [-0.13, 1, 0.09], [0.15, 1, -0.06], [0.02, 2, 0.02], [-0.04, 1, -0.14]];
  return { v: 3, parts: S.slice(0, Math.max(1, Math.min(S.length, n))).map(([x, l, z], i) => ({ shape: 'sphere', size: [0.34 - l * 0.03, 0.24 - l * 0.02, 0.32 - l * 0.02].map((v, k) => r2(v + ((i * (k + 3)) % 4) * 0.015)), pos: [x, r2(0.1 + l * 0.14), z], rot: [0, (i * 47) % 180, 0], mat: 'clay', color: i % 2 ? '#8f6a55' : '#87614d', metal: 0, glow: false, seg: 0 })) };
}
function heapUp(m, now) {
  const R = m.clayRound, at = heapSpot(), had = (m.out || []).find((o) => o.name === HEAP), n = R.load * 2, wet = Math.round(Math.max(46, Math.min(86, R.wet / R.load))), all = [...R.names]; let next = m.packNext || 1;
  const it = { ...(had || { id: `p${next++}`, at: now, uses: 0, made: true, y: 0, ...at, place: 'workshop', at2: 'on the floor of the workshop, under the roof', leftAt: now, traits: ['soft', 'heavy', 'wet'] }), name: HEAP, left: (had ? had.left || 0 : 0) + n, wet: had ? Math.round((had.wet * (had.left || 1) + wet * n) / ((had.left || 1) + n)) : wet, model: heapModel(all.length), note: `Plain clay, out of ${all.length} things that had gone soft. It has his finger marks all over it.`, seen: { key: 'soft', text: 'soft and cool, and it takes any mark', at: now } };
  return { ...m, packNext: next, out: had ? m.out.map((o) => (o === had ? it : o)) : [...(m.out || []), it], clayRound: { ...R, load: 0, wet: 0, hold: null }, events: [...(m.events || []), { t: now, kind: 'make', label: had ? 'put more clay on the heap in the workshop' : 'started a heap of clay on the workshop floor, under the roof', text: null }].slice(-KEEP) };
}
export function roundStep(sim, m0, now) {
  let m = startRound(m0, now), R = m.clayRound; if (!R || R.done) return { sim, m }; const p = life.pose(sim, now), n = sim.needs || {};
  if (R.hold) {
    const seg = ((sim.act || {}).segs || []).find((s) => s.hold === R.hold), queued = (sim.queue || []).some((q) => q.hold === R.hold);
    if (seg && now >= seg.start + 100_000) { const c = R.id && (m.creations || []).find((x) => x.id === R.id); m = R.id ? (c && soft(c) ? knead(m, c, now) : { ...m, clayRound: { ...R, hold: null } }) : heapUp(m, now); R = m.clayRound; }
    else if (seg) return { sim, m }; else if (queued) return { sim: (sim.queue || [])[0].hold === R.hold ? upNow(sim, now) : sim, m }; else R = { ...R, hold: null };
  }
  const left = softThings(m);
  if (!left.length && !R.load) return { sim, m: { ...m, clayRound: { ...R, done: now }, nextThinkAt: Math.min(m.nextThinkAt || now, now), lessons: [...(m.lessons || []), { at: now, by: 'hands', times: 1, text: `went round and pushed ${R.n} clay things that the rain had made soft back into plain clay, and heaped it in the workshop: soft clay that has been shaped once can be made into something else` }].slice(-200) } };
  // his body comes first: he stops for sleep, food, cold and the dark, and for anything that he is in the middle of
  if (p.sleeping || (sim.act && sim.act.kind === 'sleep') || m.pendingTry || m.hands || m.dial || (n.belly ?? 60) < 22 || (n.rest ?? 60) < 18 || (m.warm ?? 60) < 40 || life.daylight(now) < 0.25 || (sim.queue || []).some((q) => q.hold)) return { sim, m: { ...m, clayRound: R } };
  const drop = R.load >= ARMFUL || !left.length, from = { x: p.x, z: p.z }, c = drop ? null : left.sort((a, b) => near(a, from) - near(b, from))[0], at = drop ? { x: W.x, z: W.z } : life.besideOf(c, from), hold = `clay${R.k}`;
  const step = { a: 'work', x: r2(at.x), z: r2(at.z), minutes: drop ? 2 : 3, hold, act: 'make', doing: drop ? 'heaping up clay in the workshop' : `pushing ${the(c.name || 'something of clay')} back into plain clay` };
  return { sim: { ...upNow(sim, now), queue: [step, ...(sim.queue || [])].slice(0, 8) }, m: { ...m, clayRound: { ...R, k: R.k + 1, hold, id: c ? c.id : null } } };
}
export function roundLines(m) { const R = m.clayRound; if (!R || R.done) return []; const l = softThings(m).length; return [`You are going round your clay things that the rain has made soft, pushing each one back into plain clay and heaping it on the workshop floor, under the roof. ${R.n ? `${R.n} done` : 'You have just begun'}${l ? `, ${l} still standing` : ''}. You go on with it between other things until it is finished.`]; }
