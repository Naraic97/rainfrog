// Up on the high peak: how he fares on the way, what he sees from the top of it, and that in low cloud he sees nothing. Nobody tells him that there is anything to see. All he gets is what
// is in front of him. Once he has stood up there in clear air he knows how the whole island lies, and that stays with him.
import * as life from '../../docs/life.js';
import { heightAt } from '../../docs/terrain.js';
const MIN = 60_000, r2 = (v) => Math.round(v * 100) / 100, dash = (d) => d.replace(/(north|south)(east|west)/, '$1-$2');
export const TOP = 0.93, atTop = (p) => life.upPeak(p) > TOP;
const add = (m, now, kind, label, text) => ({ ...m, events: [...(m.events || []), { t: now, kind, label, text }].slice(-400) });
// what a place he has never been to looks like from up there: only its outline and its colour
const FROM_ABOVE = { cove: 'a pale crescent of shingle tucked in below the western rocks', wood: 'dark trees standing close together', ridge: 'a long back of bare banded rock', heath: 'a wide purple-brown back of ground with no trees on it', lake: 'a wide sheet of still water', shore: 'a grey edge of stones where the land stops', sands: 'a long pale curve along the edge of the land', marsh: 'flat ground that shines between the reeds', stream: 'a thin line that glints and goes down to the edge of the land' };
export function layOfLand(sim, p) {
  const seen = Object.keys(FROM_ABOVE).filter((id) => id !== 'stream' || sim.flow > 0.02).map((id) => { const q = life.PLACES[id], x = q.x - p.x, z = q.z - p.z; return { id, d: Math.hypot(x, z), way: dash(life.octant(x, z)), known: life.knows(sim, id) }; }).sort((a, b) => a.d - b.d);
  return { known: seen.filter((q) => q.known), not: seen.filter((q) => !q.known) };
}
const far = (d) => (d < 20 ? 'below you' : d < 38 ? 'some way off' : 'far off');
export function peakLines(sim, m, now) {
  const p = life.pose(sim, now), k = life.upPeak(p), out = [], w = m.weather || sim.weather || {}, dark = life.daylight(now) < 0.22; if (p.sleeping) return out;
  if (k > 0.02) {
    const cloud = life.topInCloud(w) && k > 0.55, roof = life.underRoof(p);
    out.push(roof ? 'You are on the mountain, under a great slab that juts out of the side of it over the path. It is dry here, and the wind goes by outside.' : atTop(p) ? 'You are on the very top of the mountain. There is no higher ground to go to.' : `You are on a narrow path that winds round the side of a mountain${k > 0.55 ? ', high up' : ''}. On one hand the rock goes up and on the other it drops away, too steep to climb. The path is the only way, up or down.`);
    if (cloud) out.push(`You are in the cloud. It is grey on every side, it wets your skin, and you cannot see further than a few steps${atTop(p) ? '. Whatever there is to see from up here, there is none of it today' : ''}.`);
    if (!roof && k > 0.3) out.push(`It is colder here than it was at the foot${(Number(w.windKmh) || 0) > 6 ? ', and there is nothing to stop the wind' : ''}.`);
    if (!cloud && dark && atTop(p)) out.push('It is dark down there. You can make out where the land stops, because the sea is a little less black.');
    if (!cloud && !dark && atTop(p)) {
      const L = layOfLand(sim, p), say = (q, n) => `${n} ${q.way}, ${far(q.d)}`;
      out.push(`You can see all of it. The land is round, with water the whole way about it, and it is smaller than it feels when you walk it. The land goes on furthest to the south-east. Your burrow is a small hump to the ${dash(life.octant(life.HOME.x - p.x, life.HOME.z - p.z))}, a long way below you, and the pond beside it is no bigger than your hand.${L.known.length ? ` There lie the places you know: ${L.known.map((q) => say(q, life.PLACES[q.id].name)).join('; ')}.` : ''}${L.not.length ? ` And there is ground down there that you have never stood on: ${L.not.map((q) => say(q, FROM_ABOVE[q.id])).join('; ')}.` : ''}`);
    }
    const s = m.snow || {}; if ((s.top || 0) > 0.03 && k > 0.6 && !roof) out.push('There is snow lying up here.');
  } else if (!life.ashore(p)) {
    const P = m.peak || {};
    if (P.view && life.farOut(p)) { const L = layOfLand(sim, life.PLACES.peak); if (L.not.length) out.push(`From the top of the mountain you saw ground you have never stood on: ${L.not.map((q) => { const t = life.PLACES[q.id]; return `${FROM_ABOVE[q.id]}, to the ${dash(life.octant(t.x, t.z))} of the middle of the island`; }).join('; ')}.`); }
    else if (!P.top && P.best > 0.1 && Math.hypot(p.x - life.PEAK.x, p.z - life.PEAK.z) < 20) out.push(`You have been part of the way up the mountain here, ${P.best > 0.7 ? 'nearly to the top' : P.best > 0.4 ? 'about half of it' : 'not very far'}, by a narrow path that starts on the side toward the rocks and winds round it. You did not get to the top.`);
  }
  return out;
}
export function peakStep(sim, m, now) {
  const p = life.pose(sim, now), k = life.ashore(p) ? 0 : life.upPeak(p), was = m.peak || {}; if (k <= 0.02 && !was.on) return { sim, m };
  const w = m.weather || sim.weather || {}; let P = { ...was };
  if (k > 0.02) {
    if (!P.on) P = { ...P, on: now, high: 0, saw: false }; P.high = Math.max(P.high, r2(k)); P.best = Math.max(P.best || 0, P.high);
    // the top of it, and whether there was anything to see. He has to stop there and look: passing over it is not enough
    if (atTop(p) && p.mode !== 'walk' && !p.sleeping) {
      if (!P.top) P.top = now;
      if (!P.saw && !life.topInCloud(w) && life.daylight(now) > 0.3) { const first = !P.view; P.saw = true; P.view = P.view || now;
        m = add(m, now, 'found', first ? 'saw the whole island at once, from the top of the mountain' : 'looked down on the whole island again', first ? 'It is round, and there is water all the way about it. Everything he has ever walked to lay down there, and all of it was small.' : null); if (first) m = { ...m, nextThinkAt: Math.min(m.nextThinkAt || now, now + 90_000) }; }
      else if (!P.saw && !P.grey && life.topInCloud(w)) { P.grey = true; m = add(m, now, 'weather', 'stood on top of the mountain in the cloud, and saw nothing', 'It was grey on every side of him, and he could not see down.'); }
    }
    return { sim, m: { ...m, peak: P } };
  }
  // down again
  if (!P.top && P.high > 0.1) m = add(m, now, 'feeling', 'turned back on the mountain', `He had got ${P.high > 0.7 ? 'nearly to the top' : P.high > 0.4 ? 'about half way up' : 'a little way up'}.`);
  const { on, high, saw, grey, ...keep } = P; return { sim, m: { ...m, peak: keep } };
}
