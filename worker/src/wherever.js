// Going anywhere. A place with a name is only one way to say where: he can walk to a tree he likes the look of, to where he left a thing, a little way north, or in behind the workshop.
// What he writes is read here and turned into a spot on the ground. If it cannot be told where he means he is told so, and stays where he is. And what lies about at such a spot, out where
// nothing has a name, is what really is there: grass and flowers anywhere, sticks and leaves only under the trees that drop them, wet clay only by the stream.
import * as life from '../../docs/life.js';
import { fireApproaches } from './fireapproach.js';
import { TREES } from '../../docs/trees.js';
import { streamAt, lakeOut, heightAt } from '../../docs/terrain.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100;
const DIRS = { northeast: 1, northwest: 1, southeast: 1, southwest: 1, north: 1, south: 1, east: 1, west: 1 };
const DIR = '(north|south)[ -]?(east|west)|north|south|east|west', dirOf = (s) => String(s).replace(/[ -]/g, '');
const FAR_WORD = { few: 2.5, little: 3.5, bit: 3.5, short: 3.5, some: 6, long: 12, far: 12, good: 9 };
const OTHER_NAMES = { cove: /\b(cove|inlet)\b/, cafe: /\bcaf[eé]\b/, workshop: /\b(work ?shop|shed)\b/, burrow: /\b(burrow|home|my door)\b/, hill: /\b(hill|look ?out)\b/, log: /\b(old|fallen) log\b|\bthe log\b/, berrybush: /\bberry ?bush\b|\bberries\b/, bugpatch: /\bbug ?patch\b/, stream: /\b(stream|brook)\b/, shore: /\b(stony )?(shore|beach)\b/, sands: /\b(pale )?sands?\b/, wood: /\b(deep )?woods?\b/, marsh: /\bmarsh\b/, ridge: /\b(high )?ridge\b/, peak: /\b(peak|mountain(?: ?top)?|summit)\b/, pond: /\bpond\b/, heath: /\b(heath|heather|moor)\b/, lake: /\blake\b/, puddle: /\bpuddle\b/, radio: /\bradio\b/, shrine: /\bshrine\b/, mailbox: /\b(mail|letter) ?box\b/ };
const KINDS = [...new Set(TREES.map((t) => t.kind))];
const STOP = new Set('the a an my his of to at by near where left i put down some that which old new small little big it is'.split(' '));
const words = (t) => String(t || '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
// one thing he can point at: a place he knows, something of his that stands or lies somewhere, a fire, or a tree
function thingAt(sim, m, text, from) {
  const t = String(text || '').toLowerCase().trim(); if (!t) return null; const known = Object.entries(life.knownPlaces(sim)).filter(([, p]) => Number.isFinite(p.x));
  const plain = t.replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  // by the name he gave it, or its plain one: the longest that fits
  const named = known.map(([id, p]) => { const n = String(p.name || id).toLowerCase().replace(/^the /, ''); return { id, p, n: n.length > 2 && plain.includes(n) ? n.length : OTHER_NAMES[id] && OTHER_NAMES[id].test(plain) ? 3 : 0 }; }).filter((x) => x.n).sort((a, b) => b.n - a.n)[0];
  const own = [...(m.creations || []), ...(m.out || [])].filter((o) => o && Number.isFinite(o.x) && !life.inHome(o) && life.ashore(o) === life.ashore(from)).map((o) => { const w = words(o.name), q = words(plain); return { o, n: w.length ? w.filter((x) => q.includes(x)).length : 0, all: w.length > 0 && q.includes(w.at(-1)) }; }).filter((x) => x.all).sort((a, b) => b.n - a.n || near(a.o, from) - near(b.o, from))[0];
  if (own && (!named || own.n >= 2)) return { x: own.o.x, z: own.o.z, gap: 1.3, name: `the ${String(own.o.name).replace(/^(a|an|the|some|my)\s+/i, '')}` };
  if (named) { const p = life.standAt(named.id); return { x: p.x, z: p.z, gap: 0, place: named.id, name: named.p.name }; }
  if (/\b(fire|hearth)\b/.test(plain)) { const f = (m.fires || []).filter((x) => life.ashore(x) === life.ashore(from)).sort((a, b) => near(a, from) - near(b, from))[0]; if (f) return { x: f.x, z: f.z, gap: 1.7, name: 'the fire' }; }
  if (/\bquill/.test(plain) && m.quill && m.quill.denAt) return { x: m.quill.denAt.x, z: m.quill.denAt.z, gap: 2, name: 'where Quill lives' };
  const kind = KINDS.find((k) => new RegExp(`\\b${k}(?:e?s)?\\b`).test(plain));
  if ((kind || /\btrees?\b/.test(plain)) && !life.ashore(from)) { const T = TREES.filter((x) => !kind || x.kind === kind).sort((a, b) => near(a, from) - near(b, from))[0]; if (T) return { x: T.x, z: T.z, gap: 1.6, tree: T.id, name: kind ? `the ${kind}` : 'the tree' }; }
  return null;
}
// Rising ground that has no name of its own. The hill he looks out from is the only one that is a place, so "the hill by the ant heap" once sent him right across the island to that one.
// The tops within reach of a spot, nearest first
const RISE = '(?:hill(?:ock|side)?|rise|slope|high(?:er)? ground)', LOW = 0.7;
export function risesBy(p, reach = 8) {
  const out = [], S = 0.8, n = Math.ceil(reach / S), H = new Map(), h = (i, j) => { const k = i * 1000 + j; if (!H.has(k)) H.set(k, heightAt(p.x + i * S, p.z + j * S)); return H.get(k); };
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const y = h(i, j); if (Math.hypot(i, j) * S > reach || y < LOW) continue; let top = true;
    for (let a = -1; a <= 1 && top; a++) for (let b = -1; b <= 1; b++) if ((a || b) && h(i + a, j + b) > y) { top = false; break; }
    const q = { x: p.x + i * S, z: p.z + j * S }; if (top && near(q, life.standAt('hill')) > 3.5) out.push({ ...q, y });
  }
  return out.sort((a, b) => near(a, p) - near(b, p));
}
// "the hill by the ant heap", "up the slope south of the pond", "up this hill". Null when it is the hill with the name that he means, or none of these
function riseFor(sim, m, t, from) {
  if (life.ashore(from) || !new RegExp(`\\b${RISE}\\b`).test(t)) return null;
  const by = t.match(new RegExp(`\\b${RISE}\\b.*?\\b(?:(${DIR}) of|by|near|beside|next to|close to|behind|beyond|past|above|over) (.+)$`));
  if (by) {
    const a = thingAt(sim, m, by.at(-1), from); if (!a || a.place === 'hill') return null; const d = by[1] && life.COMPASS[dirOf(by[1])];
    const r = risesBy(a).find((q) => !d || ((q.x - a.x) * d[0] + (q.z - a.z) * d[1]) / (near(q, a) || 1) > 0.5); return r ? { x: r.x, z: r.z, name: `the hill ${by[1] ? `${by[1]} of` : 'by'} ${a.name}` } : null;
  }
  // with nothing said of where it is, it is the one he stands at, if he says so
  if (!new RegExp(`\\b(?:this|that|next|nearest|near|nearby|other) (?:\\w+ ){0,2}${RISE}\\b|\\b(?:rise|slope|hillock|hillside|high(?:er)? ground)\\b`).test(t) || new RegExp(`\\b(?:${DIR})\\b`).test(t)) return null;
  const r = risesBy(from).find((q) => near(q, from) > 0.8); return r ? { x: r.x, z: r.z, name: 'the top of the rise' } : null;
}
const middle = (p) => life.midOf(p);
const settle = (p, from) => { const q = life.openSpot(life.clampIsland(life.onBank({ x: p.x, z: p.z }))); return life.ashore(q) === life.ashore(from) ? { x: r2(q.x), z: r2(q.z) } : null; };
// where he means: { x, z, name }, or null. `from`: where he stands
export function spotFor(sim, m, said, now) {
  const from = life.pose(sim, now), t = String(said || '').toLowerCase().replace(/["“”.]/g, ' ').replace(/\s+/g, ' ').trim(); if (!t || life.atSail(sim)) return null;
  const done = (p, name, more = {}) => { const s = p && settle(p, from); return s ? { ...s, name: String(name).slice(0, 60), ...more } : null; };
  // These are the same perceptible fires described by the warmth prompt.
  // Resolve the actual fire before the generic tree and named-place rules.
  const fireWords = t.match(/^(?:to |by |beside |close to |near |up to )?(?:the |my )?(burning tree|lit fire|glowing embers|fire)$/);
  if (fireWords) {
    const what = fireWords[1], o = fireApproaches(sim, m, now).find(({ fire }) => what === 'burning tree' ? fire.tree && fire.state === 'flames' : what === 'lit fire' ? fire.state === 'flames' : what === 'glowing embers' ? fire.state === 'embers' : true);
    if (o) return { x: o.spot.x, z: o.spot.z, name: 'the fire', face: { x: o.fire.x, z: o.fire.z } };
    if (what !== 'fire') return null; // don't send him to a cold fire or ordinary tree
  }
  if (/^(?:right )?(?:here|where i am|where i stand|this spot)$/.test(t)) return { x: r2(from.x), z: r2(from.z), name: 'where he was', here: true };
  { const r = riseFor(sim, m, t, from); if (r) return done(r, r.name); }
  // between two things
  let k = t.match(/\b(?:halfway |half way )?between (.+?) and (.+)$/); if (k) { const a = thingAt(sim, m, k[1], from), b = thingAt(sim, m, k[2], from); return a && b ? done({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, `between ${a.name} and ${b.name}`) : null; }
  // on one side of a thing, or beyond it
  k = t.match(new RegExp(`\\b(${DIR}) (?:side )?(?:of|from) (.+)$`)); if (k) { const a = thingAt(sim, m, k.at(-1), from), d = life.COMPASS[dirOf(k[1])], far = /\b(long way|far)\b/.test(t) ? 10 : 4.5; if (a && d) return done({ x: a.x + d[0] * far, z: a.z + d[1] * far }, `${k[1]} of ${a.name}`); }
  k = t.match(/\b(past|beyond|behind|in back of|the other side of|the far side of|further than)\b (.+)$/); if (k) { const a = thingAt(sim, m, k[2], from); if (a) { const back = /behind|back/.test(k[1]), o = back || near(a, from) < 1 ? middle(a) : from, d = near(a, o) || 1, g = (back ? 3.4 : 5); return done({ x: a.x + ((a.x - o.x) / d) * g, z: a.z + ((a.z - o.z) / d) * g }, `${back ? 'behind' : 'beyond'} ${a.name}`); } }
  // some way in a direction, from where he is
  k = t.match(new RegExp(`\\b(${DIR})(?:wards?|erly)?\\b`)); const thing = thingAt(sim, m, t, from);
  if (k && !(thing && !thing.tree)) { const d = life.COMPASS[dirOf(k[1])], n = t.match(/\b(\d{1,3}) (?:steps|paces|hops|strides)\b/), w = Object.keys(FAR_WORD).find((x) => new RegExp(`\\b${x}\\b`).test(t)), far = n ? Math.min(20, Number(n[1]) * 0.4) : FAR_WORD[w] || 6; return d ? done({ x: from.x + d[0] * far, z: from.z + d[1] * far }, `${w === 'little' || w === 'bit' || w === 'few' || w === 'short' ? 'a little way' : 'some way'} ${k[1]}`) : null; }
  if (thing) { if (!thing.gap) return done(thing, thing.name, { place: thing.place }); const d = near(thing, from) || 1; return done({ x: thing.x + ((from.x - thing.x) / d) * thing.gap, z: thing.z + ((from.z - thing.z) / d) * thing.gap }, thing.name, { ...(thing.tree ? { tree: thing.tree } : {}), face: { x: r2(thing.x), z: r2(thing.z) } }); }
  return null;
}
// "stay in: sitting close to the fire", and the fire burns out at the door: he goes and sits by it. If he says he keeps out of the wind, or in his burrow, he stays in
const BY_FIRE = /\b(?:sit\w*|stay\w*|rest\w*|warm\w*|keep\w*|crouch\w*)\b[^.;]{0,40}\b(?:close to|near|beside|by|next to|at|in front of)\b(?: \w+){0,3} (?:fire|embers|flames?|coals)\b/i, INDOORS = /\b(?:out of the (?:wind|snow|cold|weather)|burrow|mouth|indoors|inside|at home|bed|back wall)\b/i;
// the steps he wrote, with the walks in them turned into spots. One that ends at a named place is a plain walk to that place, and what cannot be placed is said
export function placed(sim, m, steps, now) {
  const problems = [], out = [];
  for (const s of steps || []) {
    if (s.a === 'stay' && BY_FIRE.test(s.said || '') && !INDOORS.test(s.said)) { const o = fireApproaches(sim, m, now).find(({ fire }) => !life.inHome(fire)); if (o) { const face = { x: o.fire.x, z: o.fire.z }; out.push({ a: 'walk', to: 'the fire', x: o.spot.x, z: o.spot.z, by: 'the fire', face }, { a: 'wait', by: 'fire', face, minutes: 8 }); continue; } }
    if (s.a !== 'walk' || Number.isFinite(s.x)) { out.push(s); continue; } const p = spotFor(sim, m, s.to, now);
    if (!p) problems.push(`walk: you could not tell where "${String(s.to).slice(0, 40)}" would be. A direction, or something that stands there, would say it`); else if (p.place) out.push({ a: 'go', place: p.place }); else if (!p.here) out.push({ a: 'walk', to: s.to, x: p.x, z: p.z, by: p.name, ...(p.face ? { face: p.face } : {}) });
  }
  return { steps: out, problems };
}
// ---------- what lies about where nothing has a name ----------
const CELL = 8, cellOf = (p) => `g${Math.floor(p.x / CELL)}_${Math.floor(p.z / CELL)}`;
const UNDER = { cones: ['pine', 'fir', 'spruce'], needles: ['pine', 'fir', 'spruce'], nuts: ['oak', 'beech', 'hazel', 'chestnut'] };
export function groundAt(p, kind) {
  const t = TREES.filter((x) => near(x, p) < 5).sort((a, b) => near(a, p) - near(b, p)), by = (kinds) => t.some((x) => !kinds || kinds.includes(x.kind));
  const ok = ['grass', 'flowers', 'stones', 'worms', 'roots', 'ground', 'feathers', 'thorns'].includes(kind) || (kind === 'sticks' && by()) || (kind === 'moss' && by()) || (UNDER[kind] && by(UNDER[kind])) || (['clay', 'mud'].includes(kind) && (streamAt(p.x, p.z).d < 2 || lakeOut(p.x, p.z) < 2));
  return ok ? { at: cellOf(p), tree: t[0] || null } : null;
}
