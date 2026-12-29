// What lies at home and is to stand on the workshop shelf goes there with him: he takes it up where it lies, walks over with it, and it is on the shelf when he has set it down.
// It used to be on the shelf the moment he had decided it, and whoever watched saw it jump across the island.
import * as life from '../../docs/life.js';
import * as shelf from './shelf.js';
import { roomOf } from './sewing.js';
import { fits } from './piles.js';
const MIN = 60_000, bare = (n) => String(n).replace(/^(?:the|a|an|my|some)\s+/i, ''), listed = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const say = (m, now, label) => ({ ...m, events: [...(m.events || []), { t: now, kind: 'make', label, text: null }].slice(-400) });
export function setOut(m, items, from, now) {
  const at = life.reachFor(items[0], from), W = life.PLACES.workshop, what = items.length > 1 ? 'a few things' : `the ${bare(items[0].name)}`.slice(0, 32), pick = `taking up ${what} for the workshop`, put = `setting ${what} on the workshop shelf`;
  return { m: { ...m, shedRun: { ids: items.map((i) => i.id), at: now, pick, put } }, steps: [{ a: 'work', x: at.x, z: at.z, face: { x: items[0].x, z: items[0].z }, minutes: 0.8, doing: pick }, { a: 'work', x: W.x, z: W.z, minutes: 0.8, doing: put }] };
}
export function haulStep(sim, m, now) {
  const run = m.shedRun; if (!run) return m; const p = life.pose(sim, now), doing = p.mode === 'walk' ? '' : (((sim.act || {}).segs || []).find((s) => s.k === 'do' && now >= s.start && now < s.end) || {}).doing, W = life.PLACES.workshop;
  const next = (d) => (sim.queue || []).some((q) => q.doing === d) || ((sim.act || {}).segs || []).some((s) => s.doing === d && now < s.end);
  if (!run.have) {
    if (doing !== run.pick) return next(run.pick) && now - run.at < 90 * MIN ? m : { ...m, shedRun: null }; // he has thought better of it, and it lies where it lay
    const room = Math.max(1, roomOf(m) - (m.pack || []).length), take = (m.out || []).filter((o) => run.ids.includes(o.id) && o.place === 'burrow' && !o.gone).slice(0, room); if (!take.length) return { ...m, shedRun: null };
    const packed = take.map(({ x, z, y, up, place, at2, leftAt, why, seen, inn, wild, ...it }) => ({ ...it, tookAt: now }));
    return say({ ...m, pack: [...(m.pack || []), ...packed], out: m.out.filter((o) => !take.includes(o)), shedRun: { ...run, ids: take.map((i) => i.id), have: true } }, now, `took up ${listed(take.map((i) => i.name))} at home, to carry over to the workshop`);
  }
  if (now - run.at > 3 * 60 * MIN) return { ...m, shedRun: null }; // it is in his pack, and stays there till he says otherwise
  if (doing !== run.put && (p.mode === 'walk' || next(run.put) || Math.hypot(p.x - W.x, p.z - W.z) > 4)) return m;
  let w = m.workshop || shelf.emptyWorkshop(m.started || 0); const down = [];
  for (const i of (m.pack || []).filter((x) => run.ids.includes(x.id))) { if (!fits(w.items, shelf.MAX_SHELF, i)) break; const { tookAt, ...it } = i; down.push(i); w = { ...w, nextId: w.nextId + 1, items: [...w.items, { ...it, id: `o${w.nextId}`, from: 'pack', where: 'shelf', at: now, looked: 0, ignored: 0 }] }; }
  const o = { ...m, workshop: w, pack: m.pack.filter((i) => !down.includes(i)), shedRun: null }; return down.length ? say(o, now, `set ${listed(down.map((i) => i.name))} down on the workshop shelf, carried over from the burrow`) : o;
}
