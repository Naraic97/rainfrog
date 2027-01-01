// Water on the island: how wet the ground is, the stream, and the channels he digs. All of it comes from the real rain, and from the snow when it goes.
// When much snow melts at once, or rain keeps on falling on ground that can hold no more, the stream comes over its banks and the marsh spreads. When the water drops it leaves silt
// behind, and for some days things come up thickly (stock.js). He is told only what he sees of it.
import { airAt, kindOf } from './weathering.js';
import { STREAM, streamAt, heightAt, POND, MARSH_POOLS, lakeOut, brookAt, FALLS } from '../../docs/terrain.js';
import * as life from '../../docs/life.js';
const clamp = (v) => Math.min(1, Math.max(0, v)), r2 = (v) => Math.round(v * 100) / 100, HOUR = 3600_000;
export const BURST = 5; // how much rain has to have gone into the ground before runoff is sufficient to feed the mountain stream
export const MAX_CHANNELS = 6;
const FLOATS = new Set(['wood', 'withy', 'grass', 'flower', 'feather', 'paper', 'seed', 'moss', 'cord', 'fibre', 'drum']);

export function waterStep(sim, m, now, keep = 400) {
  const s = m.stream || { soak: 3, level: 0, on: false, ground: 0.4, at: now, rainAt: now }, h = Math.min(6, (now - s.at) / HOUR);
  if (h < 0.05 && m.stream) return { sim: { ...sim, flow: s.level, marshState: { ground: s.ground ?? .4, flood: s.flood || 0 } }, m };
  const air = airAt(m.weather, 'open'), rain = air.rain || 0, rainAt = rain > 0.3 ? now : s.rainAt || now, dry = (now - rainAt) / HOUR;
  // the snow that has gone since last looked, low down and on the mountain. (In a hard frost what goes has only settled, or blown off)
  const t = Number.isFinite((m.weather || {}).tempC) ? m.weather.tempC : 8, deep = (m.snow && m.snow.deep) || 0, top = (m.snow && m.snow.top) || 0;
  const melted = t > 0.6 ? Math.max(0, (s.deep ?? deep) - deep) + 0.7 * Math.max(0, (s.top ?? top) - top) : 0;
  const soak = Math.max(0, Math.min(12, s.soak + rain * h + melted * 10 - (rain ? 0 : 0.02 * h)));
  const spate = Math.min(1.4, (s.spate || 0) * Math.exp(-h / 18) + melted * 8 + (soak >= 9 && t > 0.6 ? rain * 0.03 * h : 0)), flood = r2(clamp((spate - 0.35) / 0.6));
  const on = s.on || (soak >= BURST && (rain > 0.3 || melted > 0)) || flood > 0;
  // it lives on what is in the ground: up after rain, low after a dry fortnight, but once the catchment has filled the stream never quite stops
  const base = 0.05 + 0.2 * Math.exp(-dry / 240), level = !on ? 0 : flood > 0 ? 1 : s.on ? clamp(base + (s.level - base) * Math.exp(-h / 30) + rain * 0.1 * h) : 0.3;
  const ground = clamp(s.ground + rain * 0.25 * h) * Math.exp(-h * (air.drying || 0.3) / 45);
  // what it leaves: silt, once a real flood has dropped, and a flush of growth that waits for warmth and wears off over some days
  const highest = Math.max(s.highest || 0, flood), dropped = highest >= 0.3 && flood < 0.05;
  const flush = r2(clamp(melted > 0 || flood > 0 ? (s.flush || 0) + melted * 3 + flood * h * 0.04 : (s.flush || 0) * (t > 4 ? Math.exp(-h / 120) : 1)));
  const stream = { ...s, soak, on, level, ground: Math.max(ground, flood), at: now, rainAt, deep, top, spate, flood, highest: dropped ? 0 : highest, flush, ...(dropped ? { silt: now } : {}), ...(on && !s.on ? { since: now } : {}) };
  let out = m.out, events = m.events || [];
  const p = life.pose(sim, now), near = (id) => Math.hypot(life.PLACES[id].x - p.x, life.PLACES[id].z - p.z) < 3.5, say = (label) => { events = [...events, { t: now, kind: 'weathered', label, text: null }].slice(-keep); };
  if (flood >= 0.3 && (s.flood || 0) < 0.3 && (near('stream') || near('marsh')) && !p.sleeping) say('the water came up over its banks');
  // the first time he comes on the old ice where the stream begins (nothing tells him it is there)
  let source = m.source; if (!source && !p.sleeping && !life.atSail(sim) && Math.hypot(FALLS.foot.x - p.x, FALLS.foot.z - p.z) < 3.2) { source = now; events = [...events, { t: now, kind: 'found', label: 'found where the running water comes from: a waterfall on the steep of the mountain', text: 'Two thin streams come down from old ice high up, meet, and drop into a pool. Their water follows a narrow rocky ravine through the ridge.' }].slice(-keep); }
  // a light thing left in running water does not stay: it goes down to the marsh. A flood takes what lies near the banks as well
  out = (out || []).map((i) => {
    if (!i.carried && !i.setAt && ((i.place === 'stream' && level > 0.12 && now - (i.leftAt || now) > 0.7 * HOUR) || (flood >= 0.3 && Number.isFinite(i.x) && streamAt(i.x, i.z).d < 0.8 + 1.4 * flood)) && FLOATS.has(kindOf(i.name).id)) { const q = MARSH_POOLS[1]; return { ...i, place: 'marsh', x: r2(q.x - 0.9), z: r2(q.z + 0.4), carried: true }; }
    if (i.carried && !i.lost && near('stream')) { say(`${i.name} is not where I left it in the water`); return { ...i, lost: true }; }
    if (i.carried && near('marsh')) { say(`found ${i.name} lying at the edge of a pool, a long way from where I left it`); const { carried, lost, ...rest } = i; return { ...rest, at2: 'at the edge of a pool', leftAt: now }; }
    return i;
  });
  return { sim: { ...sim, flow: r2(level), marshState: { ground: r2(stream.ground), flood: stream.flood } }, m: { ...m, stream, ...(m.out ? { out } : {}), events, ...(source ? { source } : {}), channels: runWater(m.channels, stream) } };
}
// how far the water gets along each channel: it comes in at the first end, and stops where the floor of the channel stands higher than it does
export const DEEP = 0.3;
export function runWater(channels, s) {
  return (channels || []).map((c) => {
    const y = c.from === 'stream' ? (s && s.on && s.level > 0.02 ? c.y - 0.09 + 0.12 * s.level : -9) : c.y; let wet = 0;
    for (const q of c.pts) { if (heightAt(q.x, q.z) - DEEP > y - wet * 0.004) break; wet += 1; }
    return wet === c.wet ? c : { ...c, wet };
  });
}
// how damp the ground is at a spot, 0 to 1
export function soilAt(m, x, z) {
  const s = m.stream || { ground: 0.4, level: 0 }, by = (d, r, k = 1) => k * clamp(1 - Math.max(0, d - 0.5) / r), chan = (m.channels || []).flatMap((c) => c.pts.slice(0, c.wet || 0));
  return clamp(Math.max(s.ground || 0, s.level > 0.02 ? by(streamAt(x, z).d, 2.8 + 2 * (s.flood || 0), 0.55 + 0.45 * s.level) : 0, by(Math.hypot(x - POND.x, z - POND.z) - POND.r, 2.6), by(lakeOut(x, z), 2.6), by(brookAt(x, z).d, 2), by(Math.hypot(x - life.PLACES.marsh.x, z - life.PLACES.marsh.z) - 4, 2.5), by(Math.hypot(x - life.PLACES.puddle.x, z - life.PLACES.puddle.z) - 1, 2), ...chan.map((q) => by(Math.hypot(q.x - x, q.z - z), 1.7, 0.85))));
}
export const soilWord = (v) => (v > 0.8 ? 'wet, dark ground' : v > 0.5 ? 'damp ground' : v > 0.22 ? 'fairly dry ground' : 'dry, pale ground');

// He dug: if he was leading water somewhere, there is a channel now. From the water nearest to him (or the end of one he began), toward what he
// was working on, or straight away from the water. With only hands it is short; something to dig with goes further.
const DUG = /\b(channel|ditch|trench|furrow|gully|gutter|groove|runnel|canal)\b/i, LEAD = /\b(dig|dug|scrap\w*|scoop\w*|cut|carv\w*|claw\w*)\b[^.]*\b(water|stream|pond|pool)\b|\b(lead|bring|let|make|turn|send|guide)\b[^.]*\b(water|stream)\b/i;
const TOOL = /\b(shovel|spade|trowel|scoop|digging|antler|hoe|flat stone|slab|sharp stick|pointed stick|shell)\b/i;
export function digChannel(m, here, intent, targets, items, now) {
  if (!DUG.test(intent) && !LEAD.test(intent)) return null;
  const list = m.channels || [], st = streamAt(here.x, here.z), len = items.some((i) => TOOL.test(i.name)) ? 2.4 : 1.3, step = 0.3;
  const open = list.map((c) => ({ c, e: c.pts.at(-1) })).filter((o) => Math.hypot(o.e.x - here.x, o.e.z - here.z) < 4.5).sort((a, b) => b.c.at - a.c.at)[0];
  const goal = (targets || []).find((t) => t.type === 'made' && Number.isFinite(t.x));
  let c, a;
  if (open) { c = open.c; a = open.e; } else {
    if (list.length >= MAX_CHANNELS) return null;
    const dp = Math.hypot(here.x - POND.x, here.z - POND.z);
    if (st.d < 4.5 && m.stream && m.stream.on) { const i = Math.round(st.k), p = STREAM[Math.min(STREAM.length - 1, i)]; a = { x: p.x, z: p.z }; c = { id: `ch${now.toString(36)}`, from: 'stream', y: p.y, pts: [{ x: r2(p.x), z: r2(p.z) }] }; }
    else if (dp < POND.r + 3) { const ux = (here.x - POND.x) / (dp || 1), uz = (here.z - POND.z) / (dp || 1); a = { x: POND.x + ux * (POND.r - 0.1), z: POND.z + uz * (POND.r - 0.1) }; c = { id: `ch${now.toString(36)}`, from: 'pond', y: -0.1, pts: [{ x: r2(a.x), z: r2(a.z) }] }; }
    else return null;
  }
  const prev = c.pts.at(-2), away = prev ? { x: a.x - prev.x, z: a.z - prev.z } : { x: here.x - a.x, z: here.z - a.z }, to = goal ? { x: goal.x - a.x, z: goal.z - a.z } : away, L = Math.hypot(to.x, to.z) || 1, go = goal ? Math.min(len, Math.max(0, L - 0.5)) : len;
  if (go < step) return null;
  const pts = [...c.pts]; for (let d = step; d <= go + 0.01; d += step) pts.push({ x: r2(a.x + (to.x / L) * d), z: r2(a.z + (to.z / L) * d) });
  const [done] = runWater([{ ...c, pts: pts.slice(0, 60), at: now, wet: -1 }], m.stream), all = done.wet >= done.pts.length;
  const saw = all ? 'The water came along it behind his hands and filled it to the end.' : done.wet > 1 ? 'The water came part of the way along it and stopped, where the ground is higher.' : 'It stayed dry. The water did not come into it.';
  return { channels: [...list.filter((x) => x.id !== c.id), done], saw };
}
export function waterLines(sim, m, now) {
  const p = life.pose(sim, now), out = [], s = m.stream;
  if (s && s.on && (sim.found || []).includes('stream')) { const d = Math.hypot(p.x - life.PLACES.stream.x, p.z - life.PLACES.stream.z); if (d < 5) out.push(`The running water is ${s.level > 0.65 ? 'high and loud, brown at the edges' : s.level > 0.3 ? 'quick and clear' : s.level > 0.14 ? 'low, talking quietly over its stones' : 'only a thread between the stones'} today.`); }
  if (s) {
    const banks = streamAt(p.x, p.z).d < 5 || Math.hypot(p.x - life.PLACES.marsh.x, p.z - life.PLACES.marsh.z) < 6;
    if (banks && s.flood >= 0.2) out.push('The water is over its banks, brown and loud, and it has spread out across the low ground. What was grass is under it.');
    else if (s.silt && now - s.silt < 6 * 24 * HOUR && Math.hypot(p.x - life.PLACES.marsh.x, p.z - life.PLACES.marsh.z) < 6) out.push('The marsh is thick with soft brown silt the water left behind. Your feet sink into it, and the pools are half filled at their edges.');
    else if (banks && s.silt && now - s.silt < 3 * 24 * HOUR) out.push('A skin of fine wet silt lies over the grass where the water was, and the stems are all laid one way.');
    if (banks && s.flush > 0.35 && !(s.flood >= 0.2) && ((m.weather || {}).tempC ?? 8) > 4) out.push('New shoots are coming up thickly along here.');
  }
  if (Math.hypot(FALLS.foot.x - p.x, FALLS.foot.z - p.z) < 4.5) out.push('Above, two thin streams come down the rock from old ice, grey and white in a shaded cleft, meet, and fall into a pool. The water runs on from there, along a narrow rocky ravine through the ridge.');
  const brook=brookAt(p.x,p.z); if(brook.n===2&&brook.d<2.5&&p.z>-11.2&&p.z<-2.2)out.push(s?.on?'Water runs between steep, layered rock banks. The shallower stony stretches at each end are easier to cross.':'A dry rocky channel winds through the ridge; its bed is lined with pale stones.');
  for (const c of m.channels || []) if (Math.hypot(c.pts.at(-1).x - p.x, c.pts.at(-1).z - p.z) < 5) out.push(`The channel you dug is ${c.wet >= c.pts.length ? 'full of water to its end' : c.wet > 1 ? 'wet only part of the way' : 'dry'}.`);
  return out;
}
