// What Mizzle can see around him right now, in plain words, worked out from where he stands and which way he faces.
// It says only what is there and how far, never what any of it is for.
import { K } from '../docs/widen.js';
import * as life from '../docs/life.js';
import { POND, heightAt, nearWater } from '../docs/terrain.js';

// how each fixed thing looks (appearance only)
const LOOKS = {
  burrow: 'your home: a turf mound with an arched mouth, and a round earth room inside',
  bugpatch: 'a patch of long grass with small flies drifting over it',
  puddle: 'a shallow puddle in the grass',
  hill: 'a round green hill',
  pond: 'the pond, still water with reeds round the edge',
  shallows: 'a muddy bank where the pond is shallow, with reeds and stepping stones',
  log: 'a fallen log with moss on top and small toadstools along its side',
  berrybush: 'a dark green bush hung with small red and purple berries',
  mirror: 'a hand mirror',
  workshop: 'a low shed with a bench in front of it',
  radio: 'a box with a dial and a speaker, sitting on a crate',
  shrine: 'a small stone shrine with a flat ledge',
  mailbox: 'a post with a box on top',
};
const CAFE_LOOK = 'a little hut with low walls, glass above them, a striped awning and a door; light glows inside';

const rad = (d) => (d * Math.PI) / 180;
export function bearing(from, yaw, to) {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz);
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const rx = -fz, rz = fx; // his right hand (x grows to the left when facing +z)
  const rel = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz) * (180 / Math.PI); // + is right
  return { d, rel };
}
export function side(rel) {
  const a = Math.abs(rel), s = rel >= 0 ? 'right' : 'left';
  if (a < 30) return 'straight ahead';
  if (a < 75) return `ahead to your ${s}`;
  if (a < 115) return `off to your ${s}`;
  if (a < 160) return `behind you to the ${s}`;
  return 'behind you';
}
export function far(d) {
  if (d < 1.3) return 'right beside you';
  if (d < 3.5) return 'a few hops away';
  if (d < 7) return 'a little way off';
  return 'a long way off';
}

// from up high the land lies open: which way his places are, and which ground stands higher than he does. Heights are the ones of the ground itself
const HIGH = 1.2, LANDMARKS = ['burrow', 'pond', 'workshop', 'cafe', 'log', 'berrybush'], ways = (d) => d.replace(/(north|south)(east|west)/, '$1-$2');
export function fromUpHigh(sim, m, pos, dark) {
  const h = heightAt(pos.x, pos.z); if (h < HIGH || life.ashore(pos) || life.upPeak(pos) > 0.02) return null; // (on the mountain itself: worker/src/peak.js)
  if (dark) return 'You are up high, but it is dark, and you cannot make out how the land lies from here.';
  if (((m && m.weather) || sim.weather || {}).kind === 'fog') return 'You are up high, but there is nothing to see from here except fog.';
  const to = (id) => { const p = life.PLACES[id], x = p.x - pos.x, z = p.z - pos.z; return { id, d: Math.hypot(x, z), way: ways(life.octant(x, z)), up: heightAt(p.x, p.z) - h }; };
  const known = [...LANDMARKS, ...life.WILDS.filter((id) => !life.PLACES[id].isle && life.knows(sim, id))].map(to).filter((q) => q.d > 5).sort((a, b) => a.d - b.d);
  const w = (m && m.weather) || sim.weather, afar = (q) => (q.id === 'peak' ? `${life.knows(sim, 'peak') ? life.PLACES.peak.name : 'a great grey mountain, all bare rock,'}${life.topInCloud(w) ? ' with its top gone in the cloud,' : ((m && m.snow) || {}).top > 0.04 ? ' white at the top,' : ''}` : life.knows(sim, q.id) ? life.PLACES[q.id].name : life.PLACES[q.id].look);
  const lie = known.map((q) => `${life.PLACES[q.id].name} to the ${q.way}${q.d < 12 ? ', close by' : q.d > 25 ? ', far off' : ''}`), over = life.WILDS.filter((id) => !life.PLACES[id].isle).map(to).filter((q) => q.up > 0.15);
  const top = over.length ? over.map((q) => `${afar(q)} to the ${q.way} stands ${q.up > 6 ? 'far ' : q.up > 0.8 ? 'much ' : ''}higher than you do here`).join(', and ') : 'no ground anywhere round you stands higher than this';
  return `You are up high and can see over the grass. You can make out ${lie.join('; ')}. And ${top}.`;
}

export function lookAround(sim, m, now, opts = {}) {
  const p = life.pose(sim, now);
  if (!p || !Number.isFinite(p.x)) return null;
  if (p.sleeping) return 'You are asleep, so you cannot see anything.';
  if (life.atSail(sim)) return 'What you can see from where you are: water on every side of you, moving, and the sky.';
  const pos = { x: p.x, z: p.z }, yaw = p.yaw || 0;
  const dark = life.daylight(now) < 0.22 && !life.inCafe(life.pose(sim, now), 0);
  const up = life.upPeak(pos), reach = dark || (up > 0.55 && life.topInCloud((m && m.weather) || sim.weather)) ? 4 : 11;
  const inside = life.inCafe(pos, 0);
  const out = [];
  const add = (what, at, extra = '') => {
    const { d, rel } = bearing(pos, yaw, at);
    if (d > reach) return;
    out.push({ d, text: `${what}, ${side(rel)}, ${far(d)}${extra}` });
  };

  if (inside) {
    add('the doorway', life.CAFE.doorIn);
    add('a desk with a glowing screen and a stool', life.CAFE.pc);
    add('a corner with a rug, a pouf and a full bookcase', life.CAFE.nook);
    add('a counter with a kettle and cups', life.CAFE.w(-life.CAFE.hw + 0.45, 1.0));
  } else {
    add(`the cafe: ${CAFE_LOOK}`, life.CAFE.c);
  }
  for (const [id, look] of Object.entries(LOOKS)) {
    const pl = life.PLACES[id];
    if (!pl) continue;
    if (id === 'pond') { add(look, { x: POND.x, z: POND.z }); continue; }
    add(look, pl);
  }
  for (const id of life.WILDS) {
    const pl = life.PLACES[id];
    if (id === 'peak') { // its top is not beside him because he stands near the foot of it. From the side it starts on he can see the path
      const d = Math.hypot(pos.x - life.PEAK.x, pos.z - life.PEAK.z); if (up > 0.02 || d > 19) { if (up > 0.93) add(pl.look, pl); continue; } const foot = life.PEAK_WAY[0], by = Math.hypot(pos.x - foot.x, pos.z - foot.z);
      out.push({ d: Math.max(0.5, d - 10), text: `the foot of a great mountain of bare grey rock, too steep to climb, ${side(bearing(pos, yaw, life.PEAK).rel)}, ${far(Math.max(1.4, d - 10))}` }); if (by < reach) add('a narrow path that starts up the side of the mountain and goes round it out of sight', foot); continue;
    }
    if (id === 'stream' && !(sim.flow > 0.02)) { add('a dry stony dip running down through the grass', pl); continue; }
    add(life.knows(sim, id) && sim.names && sim.names[id] ? `${pl.name}: ${pl.look}` : pl.look, pl);
  }
  for (const t of (sim.things || [])) {
    if (!t || !Number.isFinite(t.x) || (t.at && t.at > now)) continue;
    add(`your ${t.kind}${t.name ? ` "${t.name}"` : ''}${t.state === 'wilting' ? ', drooping' : ''}`, t);
  }
  try {
    const q = life.quillAt(now, sim.seed || 1337, sim.qctx || {});
    if (q && Number.isFinite(q.x)) add('Quill, the hedgehog', q);
    const v = life.visitorAt(now, sim.seed || 1337);
    if (v && v.kind !== 'hedgehog' && Number.isFinite(v.x)) add(`a visitor (${v.kind})`, v);
    const w = life.strayAt(sim, now); if (w) add(w.isle ? 'the round one with the pale brow, made as you are' : w.kind === 'hare' ? 'somebody with long ears, sitting quite still' : `a stranger (${w.kind})`, w);
  } catch (e) { /* no visitors to see */ }

  out.sort((a, b) => a.d - b.d);
  const lines = [];
  const mid = life.midOf(pos), r = life.ashore(pos) ? Math.hypot(pos.x - mid.x, pos.z - mid.z) + 9.5 * K : Math.hypot(pos.x, pos.z);
  lines.push(inside ? 'You are inside the cafe.' : nearWater(pos.x, pos.z, 0.9) ? 'You are at the water\'s edge.' : (life.ashore(pos) ? r > 21.5 * K : life.inland(pos.x, pos.z) < 2.5 * K) ? 'You are at the far edge of the land; open water lies beyond.' : r > 15.5 * K && !life.ashore(pos) && up < 0.02 ? 'You are out past the ground you know well. The grass is long and nothing has worn a path.' : null);
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const hereH = heightAt(pos.x, pos.z), aheadH = heightAt(pos.x + fx * 2.2, pos.z + fz * 2.2);
  if (!inside && aheadH - hereH > 0.35) lines.push('The ground rises ahead of you.');
  else if (!inside && hereH - aheadH > 0.35) lines.push('The ground slopes away ahead of you.');
  if (dark) lines.push('It is dark; you can only make out what is close.');
  { const high = inside ? null : fromUpHigh(sim, m, pos, dark); if (high) lines.push(high); }
  const seen = out.slice(0, opts.max || 7).map((o) => o.text);
  if (seen.length) lines.push(`Around you: ${seen.join('; ')}.`);
  else lines.push(up > 0.02 ? 'Nothing but rock and loose stones around you.' : 'Nothing but open ground and grass around you.');
  return `What you can see from where you stand: ${lines.filter(Boolean).join(' ')}`;
}

// what the last pictures showed, as words he can read (from docs/memory/sight.json); nothing if they are old or missing
export function seenText(file, now) {
  if (!file || !file.views || !Number.isFinite(file.at) || now - file.at > 14 * 3600_000) return '';
  const mins = Math.max(1, Math.round((now - file.at) / 60000));
  const ago = mins < 90 ? `${mins} minutes ago` : `${Math.round(mins / 60)} hours ago`;
  const where = file.inCafe ? 'inside the cafe' : file.near ? `near ${file.near}` : 'out on the island';
  const order = ['ahead', 'to your right', 'behind you', 'to your left']; // (nothing seen from above: his eyes have never been up there)
  const lines = order.filter((k) => file.views[k]).map((k) => `- ${k}: ${file.views[k]}`);
  for (const mk of file.made || []) lines.push(`- your ${mk.kind}${mk.name ? ` "${mk.name}"` : ''}, close up: ${mk.text}`);
  if (!lines.length) return '';
  return `What you really saw when you last looked about you (${ago}, ${where}; you may have moved since). This is seeing, not being told:\n${lines.join('\n')}`;
}
