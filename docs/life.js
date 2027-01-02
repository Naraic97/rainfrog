// The island's rules. Pure functions: the page, the wake engine and (later) a server all import this
// file, so they always agree about where the frog is and what it is doing.
// Nothing here knows what the clock says: time is always passed in. Chance comes from a seeded hash.
// This file is read-only for the frog (it is the rules of the world, not part of the world).

import { MEADOW } from './meadow.js';
import { STANDING } from './standing.js?v=20261221zzzzzzzzzzzzt';
import { wide, narrow, K, LAND, inland, seaward, wetGround, coastInset, coveCrosses, coveWet, ravineHard, ravineCrosses, MARSH_CENTRE, marshBogAt, marshCrosses, marshWalkFactor } from './widen.js?v=20261221zzzzzzzzzzzzt';
export { LAND, inland, seaward, marshBogAt, marshWalkFactor };
export const MIN = 60000;
export const HOUR = 3600000;
export const DAY = 86400000;
export const SPEED = 1.2; // walking speed, units per second
let SLOW = 1; // 1 normally; less when his head is strange (set from the state at the start of advance)
export const ISLAND_RADIUS = LAND.r; // from the middle of the land, which is not (0, 0) (widen.js). (Every distance from the middle that is written `* K` was measured on the first, smaller drawing of the island: widen.js)
// There is other land, a long way out over the water from the stony shore. It cannot be seen for what it is from here, nobody tells him it is there, and there is no walking to it.
export const ISLE = { x: 84, z: 18, r: 14 };
export const ashore = (p) => !!p && p.x > 45; // which side of the water somebody is on
// the ground that lies further out than the island was first drawn, all round but in the east. It is a long way from home
// The high peak in the north-west (terrain.js makes the ground of it from this), and the one way up it: it starts on the south side, by the ridge, and winds twice round to the top.
// Everywhere else its sides are too steep for anybody without claws. h: how high it stands. k: how far along the way, 0 to 150
export const PEAK = { x: -25.4, z: -22.2, r: 10.8, h: 17 };
// Keep the plan-view route stable (saved journeys use its waypoints), but distribute
// the steep final ascent over the preceding bends rather than climbing a near-vertical lip.
export const PEAK_WAY = (() => {
  const points = Array.from({ length: 151 }, (_, i) => { const u = i / 150, a = 1.45 + u * Math.PI * 4.2, r = 9.6 - 9 * u; return { x: PEAK.x + Math.cos(a) * r, z: PEAK.z + Math.sin(a) * r, y: 2.4 + (PEAK.h - 2.4) * u ** 1.4 }; });
  for (let i = points.length - 2; i >= 0; i--) { const a=points[i],b=points[i+1],run=Math.hypot(b.x-a.x,b.z-a.z); a.y=Math.max(a.y,b.y-0.60*run); }
  return points;
})();
const PEAK_FOOT = 9.9, wayWide = (k) => (k > 115 ? 0.4 : 0.58), offPeak = (p) => Math.hypot(p.x - PEAK.x, p.z - PEAK.z);
export function onWay(p) { let d = Infinity, k = 0; for (let i = 0; i < 151; i++) { const q = PEAK_WAY[i], e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (e < d) { d = e; k = i; } } return { d: Math.sqrt(d), k, y: PEAK_WAY[k].y }; }
// (the first stretch of the way stands on a bank of its own, and he does not climb up that either: he gets on where it starts)
export const steepAt = (p) => { const r = offPeak(p); if (r > 11.3) return false; const w = onWay(p); return w.d > wayWide(w.k) && (r < PEAK_FOOT || (w.k > 3 && w.k < 30 && w.d < 1.75)); };
const footOf = (p, by = 0.1) => { const r = offPeak(p) || 1, to = (k) => ({ x: PEAK.x + (p.x - PEAK.x) * k / r, z: PEAK.z + (p.z - PEAK.z) * k / r }), q = to(PEAK_FOOT + by); return steepAt(q) ? to(11.3 + by) : q; };
// how far up it he is: 0 anywhere else, and 1 on the top
export const upPeak = (p) => (p && Number.isFinite(p.x) && offPeak(p) < PEAK_FOOT ? (onWay(p).y - PEAK_WAY[0].y) / (PEAK.h - PEAK_WAY[0].y) : 0);
// up there it is colder, and the wind has nothing in its way
export const peakAir = (p, w) => { const k = upPeak(p); return k && w ? { ...w, tempC: (Number.isFinite(w.tempC) ? w.tempC : 10) - 6 * k, windKmh: (Number(w.windKmh) || 0) * (1 + 0.8 * k) } : w; };
// low cloud: the top of it is in it, and whoever stands there sees nothing at all
export const topInCloud = (w) => !!w && (!['clear', 'partly', 'overcast'].includes(w.kind) || (w.kind === 'overcast' && Number(w.humidity) >= 88));
export const farOut = (p) => { if (!p || ashore(p) || Math.hypot(p.x, p.z) < 21) return false; const q = narrow(p.x, p.z); return Math.hypot(q.x, q.z) > 21.6; };
export const sameSide = (a, b) => ashore(a) === ashore(b);
export const midOf = (p) => (ashore(p) ? ISLE : LAND);

export const NEEDS = ['belly', 'rest', 'social', 'curiosity', 'comfort'];
export const START_NEED = 80;
// hours for a need to run from 80 to 0 while awake
export const NEED_HOURS = { belly: 4, rest: 16, social: 6, curiosity: 4, comfort: 8 };

// Where the frog stands for each place. Each use is something the place is for.
// The internet cafe is a building he can walk into. It faces the middle of the island; this is its frame, so the page, the world
// and the solid walls all agree where the door, the computer desk and the reading nook are.
const CAFE_FRONT = { x: -5.2, z: -2.4 }; // where the cafe door used to be
const cafeAt = (put) => {
  const r = Math.hypot(CAFE_FRONT.x, CAFE_FRONT.z), ox = CAFE_FRONT.x / r, oz = CAFE_FRONT.z / r;
  const c = put(CAFE_FRONT.x + ox * 2.9, CAFE_FRONT.z + oz * 2.9), a = Math.atan2(-ox, -oz), cs = Math.cos(a), sn = Math.sin(a);
  const w = (lx, lz) => ({ x: Math.round((c.x + lx * cs + lz * sn) * 100) / 100, z: Math.round((c.z - lx * sn + lz * cs) * 100) / 100 });
  const local = (p) => { const dx = p.x - c.x, dz = p.z - c.z; return { x: dx * cs - dz * sn, z: dx * sn + dz * cs }; };
  return { c, a, hw: 3.0, hd: 2.2, door: 1.15, w, local, pc: w(-1.5, -0.7), pcVia: w(-1.5, 0.4), nook: w(1.8, -0.1), nookVia: w(0.8, -0.1), doorIn: w(0, 1.2), doorOut: w(0, 3.4) };
};
export const CAFE = cafeAt(wide), CAFE_DRAWN = cafeAt((x, z) => ({ x, z })); // where it is, and where it was on the first drawing of the island (widen.js)
export const inCafe = (p, pad = 0.25) => { const l = CAFE.local(p); return Math.abs(l.x) < CAFE.hw - pad && Math.abs(l.z) < CAFE.hd - pad; };

export const PLACES = {
  burrow: { name: 'the burrow', x: 5.5, z: -4.5, uses: {
    nap: { doing: 'napping in the burrow', minutes: 30, cooldown: 90, restores: { rest: 35, comfort: 10 } },
  } },
  bugpatch: { name: 'the bug patch', x: -3.5, z: 4.8, uses: {
    feed: { doing: 'eating at the bug patch', minutes: 10, cooldown: 90, restores: { belly: 45 } },
  } },
  puddle: { name: 'the puddle', x: 4.2, z: 5.8, uses: {
    soak: { doing: 'sitting in the puddle', minutes: 15, cooldown: 5, restores: { comfort: 35, belly: 5 } },
  } },
  hill: { name: 'the hill', x: 7.2, z: 1.2, uses: {
    lookout: { doing: 'looking out from the hill', minutes: 6, cooldown: 5, restores: { curiosity: 18 } },
  } },
  cafe: { name: 'the internet cafe', x: CAFE.pc.x, z: CAFE.pc.z, uses: {
    browse: { doing: 'at the cafe, looking things up', minutes: 5, cooldown: 5, restores: { curiosity: 35, social: 10 }, requires: 'cafe' },
  } },
  nook: { name: 'the reading nook', x: CAFE.nook.x, z: CAFE.nook.z, uses: {
    readbook: { doing: 'reading a book in the cafe', minutes: 8, cooldown: 10, restores: { curiosity: 30, comfort: 12, social: 4 }, requires: 'library' },
  } },
  mirror: { name: 'the hand mirror', x: -1.7, z: 2.3, uses: {
    gaze: { doing: 'looking in the hand mirror', minutes: 4, cooldown: 5, restores: { curiosity: 25, social: 15, comfort: 5 }, requires: 'mirror' },
  } },
  shallows: { name: 'the pond shallows', x: 6.6, z: -11.2, uses: {
    forage: { doing: 'hunting tadpoles and water beetles in the shallows', minutes: 8, cooldown: 60, restores: { belly: 24, curiosity: 12, comfort: 3 } },
  } },
  log: { name: 'the old log', x: 12, z: -3, uses: {
    grub: { doing: 'turning over the bark on the old log for woodlice, grubs and snails', minutes: 5, cooldown: 50, restores: { belly: 20, curiosity: 6 } },
  } },
  berrybush: { name: 'the berry bush', x: 10.5, z: 6, uses: {
    pick: { doing: 'picking berries from the bush', minutes: 6, cooldown: 75, restores: { belly: 20, comfort: 6 } },
  } },
  pond: { name: 'the pond', x: 9.0, z: -8.4, uses: {
    swim: { doing: 'swimming in the pond', minutes: 10, cooldown: 5, restores: { comfort: 30, curiosity: 12, belly: 4 } },
  } },
  workshop: { name: 'the workshop', x: -9.3, z: 2.6, uses: {
    workbench: { doing: 'working at the workbench', minutes: 8, cooldown: 5, restores: { curiosity: 22, comfort: 4 } },
  } },
  radio: { name: 'the radio', x: -7.3, z: 5.6, uses: {
    listen: { doing: 'listening to the radio', minutes: 20, cooldown: 3, restores: { curiosity: 10, social: 8, comfort: 6 } },
  } },
  shrine: { name: 'the offering shrine', x: -4.5, z: -9.6, uses: {
    offerings: { doing: 'looking over what was left at the shrine', minutes: 4, cooldown: 5, restores: { curiosity: 14, comfort: 4 } },
  } },
  mailbox: { name: 'the mailbox', x: -0.6, z: -6.6, uses: {
    mail: { doing: 'checking the mailbox', minutes: 3, cooldown: 30, restores: { social: 20 } },
  } },
  // Further out. He does not know these are there until he has walked to them (see `knows`), and nothing may tell him first.
  // `look` is only what anyone standing near would see. The name is what it is called until he gives it one of his own.
  shore: { wild: true, name: 'the stony shore', x: 20.6, z: 4.4, look: 'a long bank of grey stones going down to moving water, with pale bent wood and dark wet weed along it', uses: {
    comb: { doing: 'turning over stones along the water', minutes: 8, cooldown: 50, restores: { belly: 16, curiosity: 14 } },
  } },
  wood: { wild: true, name: 'the deep wood', x: -6, z: -20, look: 'tall trees standing close together, dim underneath, with a deep floor of old leaves', uses: {
    rootle: { doing: 'rootling for beetles through the deep leaves under the trees', minutes: 8, cooldown: 55, restores: { belly: 18, comfort: 8 } },
  } },
  marsh: { wild: true, name: 'the marsh', x: 3, z: 20.4, look: 'low soft ground with dark still pools, tall reeds and humps of coarse grass', uses: {
    wade: { doing: 'wading about between the pools', minutes: 8, cooldown: 20, restores: { comfort: 26, curiosity: 10 } },
  } },
  stream: { wild: true, name: 'the running water', x: -14.0, z: 4.6, look: 'quick clear water running over stones in a narrow bed', uses: {
    dip: { doing: 'sitting with his feet in the running water', minutes: 8, cooldown: 15, restores: { comfort: 24, curiosity: 10 } },
  } },
  ridge: { wild: true, name: 'the high ridge', x: -19.8, z: -3, look: 'a high back of bare rock, banded grey, white and rusty red, with wind-bent trees', uses: {
    lookout: { doing: 'looking out from the high rocks', minutes: 7, cooldown: 15, restores: { curiosity: 26 } },
  } },
  // And over the water. New places go at the end, because the order of these settles some of his small choices.
  blackshore: { wild: true, isle: true, name: 'the black beach', x: 71.6, z: 15.3, look: 'a beach of fine black sand running down to the water, with lumps of dark glassy stone shining in it and grey stones full of tiny holes along the tide line', uses: {
    comb: { doing: 'turning over what the tide left on the black sand', minutes: 8, cooldown: 50, restores: { belly: 16, curiosity: 16 } },
  } },
  grove: { wild: true, isle: true, name: 'the tall canes', x: 81, z: 9, look: 'smooth green canes in joints, hollow when you tap them and far taller than any reed, with fat round gourds hanging on vines, a low tree of knobbly orange fruit, and a small clear cold pool in among them', uses: {
    pick: { doing: 'eating knobbly orange fruit under the tall canes', minutes: 6, cooldown: 60, restores: { belly: 26, comfort: 5, curiosity: 4 } },
  } },
  springs: { wild: true, isle: true, name: 'the steaming pools', x: 81, z: 26.4, look: 'round pools, clear blue in the middle and orange at the rim, with steam standing over them and soft mud all round in yellow, red and white', uses: {
    soak: { doing: 'sitting in warm water up to his chin', minutes: 15, cooldown: 10, restores: { comfort: 45, rest: 6 } },
  } },
  vents: { wild: true, isle: true, name: 'the smoking hill', x: 87.1, z: 16.2, look: 'the rim of a steep black hill that is open at the top, with hot breath hissing up between the stones, yellow crusts round the cracks, and some heavy stones with a bright green skin on them', uses: {
    lookout: { doing: 'looking out from the rim of the black hill', minutes: 7, cooldown: 15, restores: { curiosity: 28 } },
  } },
  hollow: { wild: true, isle: true, name: 'the black hollow', x: 94.6, z: 22.6, look: 'a smooth dry hollow in the black rock, like the inside of an egg, with a ring of stones on the floor round old cold charcoal and rows of small marks scratched on the wall, and low down where it is driest a thin fur of fine white needles', uses: {
    nap: { doing: 'napping in the hollow in the black rock', minutes: 30, cooldown: 90, restores: { rest: 32, comfort: 8 } },
  } },
  sands: { wild: true, name: 'the pale sand', x: 18.6, z: -10.2, look: 'a wide curve of soft pale sand going down so gently that it is hard to say where the land stops and the water starts, with stiff grass on the humps behind it, a wavy line of dry weed and shells, rows of small ridges where the sand is wet, and at one end a low back of dark rock with weed on it, going down into the water', uses: {
    dig: { doing: 'digging in the wet sand for cockles', minutes: 8, cooldown: 50, restores: { belly: 16, curiosity: 10, comfort: 6 } },
  } },
  mounds: { wild: true, isle: true, thing: true, name: 'the red towers', x: 75.7, z: 23.6, look: 'knobbly towers of hard red earth standing among dry yellow grass, some of them twice as tall as you, with thin covered tunnels of the same earth running away over the ground and soft pale insects going in and out, and one old tower that has broken open and has nobody in it', uses: {
    dig: { doing: 'licking up soft pale insects at the foot of a red tower', minutes: 8, cooldown: 60, restores: { belly: 34, curiosity: 8, comfort: 4 } },
  } },
  antheap: { wild: true, thing: true, name: 'the ant heap', x: 12.8, z: 13, look: 'a low round heap of dry needles, twigs and crumbs of earth, not so high that you cannot see over it, with the whole outside of it moving: ants, thousands of them, and thin dark lines of more ants coming and going through the grass, and a green hill going up on either side of it', uses: {
    feed: { doing: 'licking up ants at the ant heap', minutes: 8, cooldown: 90, restores: { belly: 32, curiosity: 6 } },
  } },
  // and out west behind the high ridge, where the land goes on. west: it was not on the first drawing, so it is given as it lies now
  meadow: { wild: true, west: true, name: 'the coastal meadow', x: MEADOW.x, z: MEADOW.z, look: 'low grassy ground between the sea, purple heath and the brook, with winding bare ways, seed heads, tufts of grass and little colonies of wildflowers; small insects hide among the stems', uses: {
    rootle: { doing: 'looking for small beetles and grubs among the meadow stems', minutes: 7, cooldown: 65, restores: { belly: 18, curiosity: 7 } },
  } },
  heath: { wild: true, west: true, name: 'the open heath', x: -35.6, z: -4.6, look: 'a broad open back of ground, deep in springy purple cushions, with thin sandy ways between them, low wiry bushes with small dark berries, and one great stone leaning on another with a dry hollow underneath', uses: {
    pick: { doing: 'eating small dark berries low down among the purple cushions', minutes: 6, cooldown: 60, restores: { belly: 26, comfort: 5, curiosity: 6 } },
  } },
  lake: { wild: true, west: true, name: 'the wide water', x: -27.7, z: 11.5, look: 'a wide sheet of still water lying in a hollow, so clear at the edge that you can see the stones on the bottom, with a small green hump of land out in it, a brook coming in on one side and another going out, and an old tree on the bank with its roots standing over a dry space', uses: {
    wade: { doing: 'turning over stones in the clear shallows and eating what was under them', minutes: 8, cooldown: 45, restores: { belly: 24, comfort: 14, curiosity: 8 } },
  } },
  peak: { wild: true, west: true, name: 'the high peak', x: Math.round(PEAK_WAY[149].x * 100) / 100, z: Math.round(PEAK_WAY[149].z * 100) / 100, look: 'the bare grey top of a mountain, hardly wider than you are long, with nothing growing on it and the ground falling away on every side', uses: {
    lookout: { doing: 'looking out from the top of the mountain', minutes: 8, cooldown: 60, restores: { curiosity: 32 } },
  } },
};
// Those are the spots on the first drawing of the island. DRAWN keeps them, for whatever is still worked out on that drawing (the ground, and all that was placed by dice); PLACES has them where they are
export const DRAWN = Object.fromEntries(Object.entries(PLACES).filter(([, p]) => !p.west).map(([id, p]) => [id, id === 'cafe' ? { ...p, ...CAFE_DRAWN.pc } : id === 'nook' ? { ...p, ...CAFE_DRAWN.nook } : { ...p }]));
for (const [id, p] of Object.entries(PLACES)) if (id !== 'cafe' && id !== 'nook' && !p.west) { const q = id === 'stream' ? wide(-14.5, p.z) : wide(p.x, p.z); p.x = Math.round(q.x * 100) / 100; p.z = Math.round(q.z * 100) / 100; } // (at the stream he stands as near the water as he did)
// what he has found by walking there, and what he calls it
// thing: something he comes across, and not a place with a name of its own. It is on no list of places, and he is not asked what he calls it
export const WILDS = Object.keys(PLACES).filter((id) => PLACES[id].wild);
const PLAIN_NAME = Object.fromEntries(WILDS.map((id) => [id, PLACES[id].name]));
export const knows = (s, id) => !!PLACES[id] && (!PLACES[id].wild || ((s && s.found) || []).includes(id));
// the ones he knows on this side of the water, which are the only ones his feet can take him to
export const canReach = (s, id) => knows(s, id) && !!PLACES[id].isle === ashore(s && s.pos);
export const knownPlaces = (s) => Object.fromEntries(Object.entries(PLACES).filter(([id]) => canReach(s, id)));
export function applyNames(s) { for (const id of WILDS) PLACES[id].name = (s && s.names && typeof s.names[id] === 'string' && s.names[id]) || PLAIN_NAME[id]; }
// which way he can set off. x runs east, z runs south.
const H = Math.SQRT1_2;
export const COMPASS = { north: [0, -1], northeast: [H, -H], east: [1, 0], southeast: [H, H], south: [0, 1], southwest: [-H, H], west: [-1, 0], northwest: [-H, -H] };
export const octant = (x, z) => Object.entries(COMPASS).sort((a, b) => (b[1][0] * x + b[1][1] * z) - (a[1][0] * x + a[1][1] * z))[0][0];
// how far that way the ground goes: to the place that lies there if there is one, or else nearly to the water
export function wayOut(dir, from, found = []) {
  const [dx, dz] = COMPASS[dir];
  if (ashore(from)) { const at = WILDS.map((id) => PLACES[id]).filter((p) => p.isle).find((p) => ((p.x - ISLE.x) * dx + (p.z - ISLE.z) * dz) / Math.hypot(p.x - ISLE.x, p.z - ISLE.z) > 0.92); return at ? { x: at.x, z: at.z } : { x: ISLE.x + dx * 11.5, z: ISLE.z + dz * 11.5 }; }
  // where one place lies behind another he comes to the nearer one first, and after that he goes on to the further one
  const l = WILDS.filter((id) => id !== 'stream' && !PLACES[id].isle).map((id) => ({ id, ...PLACES[id] })).filter((p) => (p.west ? octant(p.x, p.z) === dir : (p.x * dx + p.z * dz) / Math.hypot(p.x, p.z) > 0.9)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)), w = l.find((p) => !found.includes(p.id)) || l.at(-1), out = seaward(dx, dz) - 3 * K;
  return w ? { x: w.x, z: w.z } : { x: dx * out, z: dz * out };
}

// The burrow is his home, and it is hollow. ox, oz point away from the middle of the island, so the door is on the other side.
export const HOME = (() => { const b = PLACES.burrow, r = Math.hypot(b.x, b.z); return { x: b.x, z: b.z, r: 2.5, lift: 0.1, ox: b.x / r, oz: b.z / r }; })();
// where things stand in it: seven spots along the earth ledge at the back, then six on the floor. 'bed' is where he sleeps.
export const HOME_SPOTS = 13;
export function homeSpot(i) {
  const at = (a, r, y) => { const c = Math.cos(a), s = Math.sin(a), fx = -HOME.ox, fz = -HOME.oz; return { x: Math.round((HOME.x + (fx * c - fz * s) * r) * 100) / 100, z: Math.round((HOME.z + (fz * c + fx * s) * r) * 100) / 100, y }; };
  if (i === 'bed') return at(Math.PI, 0.33, 0.06); // far enough from the ledge that the back of him, 1.27 at the widest, does not go into it or what stands on it
  if (i < 7) return at(Math.PI + [0, 0.52, -0.52, 1.04, -1.04, 1.56, -1.56][i], 1.98, 0.47);
  return at([1.45, -1.45, 0.95, -0.95, 2.05, -2.05][(i - 7) % 6], i > 10 ? 1.4 : 1.45, 0.05);
}


// What it can do with the things on the island (the things it has made, or been given). Each has a pose and what it does for it.
export const THING_USES = {
  bench: { use: 'sitbench', doing: 'sitting on the bench', minutes: 6, restores: { rest: 15, comfort: 12 } },
  flower: { use: 'smell', doing: 'smelling the flower', minutes: 2, restores: { curiosity: 8, comfort: 5 } },
  plant: { use: 'smell', doing: 'looking over the plant', minutes: 2, restores: { curiosity: 6, comfort: 5 } },
  mushroom: { use: 'smell', doing: 'inspecting the mushroom', minutes: 2, restores: { curiosity: 10 } },
  cairn: { use: 'tinker', doing: 'adding a stone to the cairn', minutes: 3, restores: { curiosity: 6, comfort: 4 } },
  lantern: { use: 'sitbench', doing: 'resting by the lantern', minutes: 5, restores: { comfort: 12, rest: 6 } },
  sign: { use: 'read', doing: 'reading the sign', minutes: 2, restores: { curiosity: 12 } },
  chime: { use: 'tinker', doing: 'ringing the wind chime', minutes: 2, restores: { social: 6, curiosity: 6, comfort: 4 } },
  mound: { use: 'dig', doing: 'digging in the mound', minutes: 4, restores: { belly: 20, curiosity: 6 } },
  own: { use: 'tinker', doing: 'looking over something it made itself', minutes: 3, restores: { curiosity: 12, comfort: 5 } },
  build: { use: 'tinker', doing: 'looking over what it has built', minutes: 3, restores: { curiosity: 10, comfort: 5 } },
};
// bigger buildings it can only put up once it has the skills and the interest for them
Object.assign(THING_USES, {
  hut: { use: 'sitbench', doing: 'resting in its hut', minutes: 12, restores: { rest: 30, comfort: 18 } },
  garden: { use: 'dig', doing: 'tending the garden', minutes: 6, restores: { belly: 16, comfort: 8, curiosity: 4 } },
  library: { use: 'read', doing: 'reading in the library', minutes: 8, restores: { curiosity: 30, comfort: 6 } },
  workshop: { use: 'tinker', doing: 'tinkering in the workshop', minutes: 8, restores: { curiosity: 18, comfort: 6, social: 4 } },
  observatory: { use: 'read', doing: 'watching the sky from the observatory', minutes: 8, restores: { curiosity: 24, comfort: 8 } },
});
THING_USES.plant.doing = 'tending the plant';
const THING_COOLDOWN = 45 * MIN;

// ---------- skills ----------
// Its skills are its interests. Every interest it really holds (strength 2 or more) is something it can get good at, with its own level 0 to 5,
// and it only gets better at things it cares about. Nothing is a skill until it has picked it up as an interest.
const XP_STEPS = [0, 8, 24, 55, 105, 180]; // xp needed for level 0 to 5
export const levelOf = (xp) => { let l = 0; for (let i = 1; i < XP_STEPS.length; i++) if (xp >= XP_STEPS[i]) l = i; return l; };
export const nextLevelXp = (xp) => XP_STEPS.find((x) => x > xp) ?? null;
export const xpForLevel = (l) => XP_STEPS[Math.min(5, Math.max(0, l))];
export const interestKey = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const wordsOf = (s) => interestKey(s).split(' ').filter(Boolean);
const round2 = (n) => Math.round(n * 100) / 100;
// is an interest, by its name, about any of these things? Stems are matched at the start of a word ("garden" fits "gardening").
export const relatesTo = (name, stems) => wordsOf(name).some((w) => stems.some((x) => w.startsWith(x)));
// does a bit of text (a thought, a search) talk about an interest?
export function mentions(text, name) {
  const said = wordsOf(text);
  return wordsOf(name).filter((w) => w.length >= 4).some((w) => { const stem = w.length > 5 ? w.slice(0, w.length - 2) : w; return said.some((x) => x.startsWith(stem)); });
}
export const CODE_WORDS = ['code', 'coding', 'program', 'software', 'comput', 'script', 'tech', 'machine', 'robot', 'engine', 'invent', 'algorithm', 'gadget'];
// what each kind of practice is about, and how much it teaches per full use. An interest only learns from practice that is about it.
export const USE_TOPICS = {
  dig: { xp: 3, words: ['garden', 'plant', 'grow', 'soil', 'dirt', 'earth', 'seed', 'worm', 'root', 'nature', 'green'] },
  smell: { xp: 1.5, words: ['flower', 'plant', 'garden', 'grow', 'scent', 'smell', 'nature', 'green', 'leaf', 'moss', 'mushroom', 'fung', 'bloom'] },
  tinker: { xp: 2.5, words: ['build', 'tool', 'craft', 'machine', 'invent', 'fix', 'repair', 'engine', 'robot', 'wood', 'stone', 'rock', 'gadget', 'tinker', 'construct', 'architect', 'stack'] },
  read: { xp: 2.5, words: ['book', 'read', 'stor', 'learn', 'knowledge', 'science', 'histor', 'word', 'language', 'write', 'poem', 'myth'] },
  feed: { xp: 1.5, words: ['bug', 'insect', 'beetle', 'snail', 'food', 'eat', 'cook', 'forag', 'hunt', 'worm', 'fly', 'flies', 'cricket'] },
  soak: { xp: 1.5, words: ['water', 'rain', 'puddle', 'weather', 'wet', 'mud'] },
  swim: { xp: 2, words: ['water', 'swim', 'pond', 'float', 'lily', 'fish', 'wet', 'dive'] },
  lookout: { xp: 2, words: ['view', 'sky', 'star', 'cloud', 'weather', 'hill', 'land', 'map', 'explor', 'travel', 'horizon', 'sun', 'moon', 'space'] },
  nap: { xp: 1, words: ['sleep', 'dream', 'rest', 'nap', 'night', 'burrow', 'cosy', 'cozy', 'warm'] },
  sitbench: { xp: 1, words: ['rest', 'sit', 'calm', 'quiet', 'cosy', 'cozy', 'view', 'watch', 'wood', 'relax', 'peace'] },
  gaze: { xp: 2, words: ['mirror', 'self', 'face', 'reflect', 'identity'] },
  mail: { xp: 1, words: ['letter', 'mail', 'post', 'message', 'friend', 'write', 'word'] },
};
// What a thing needs before it can be made. `level` is a level in one of its interests. Some things need an interest about something
// (`words`); the simple markers (`any`) can be made for anything it has got good at. Flowers and mushrooms are open to it from the start.
export const MAKE_REQS = {
  flower: { level: 0, words: ['flower', 'plant', 'garden', 'grow', 'bloom', 'green'] },
  mushroom: { level: 0, words: ['mushroom', 'fung', 'moss', 'forest', 'nature', 'damp'] },
  mound: { level: 1, any: true },
  own: { level: 1, any: true },
  cairn: { level: 1, any: true },
  bench: { level: 1, any: true },
  sign: { level: 1, any: true },
  lantern: { level: 2, any: true },
  plant: { level: 1, words: ['plant', 'garden', 'flower', 'grow', 'green', 'leaf', 'seed', 'moss'] },
  chime: { level: 2, words: ['sound', 'music', 'wind', 'song', 'chime', 'noise', 'rain', 'bell'] },
  garden: { level: 3, words: ['plant', 'garden', 'flower', 'grow', 'food', 'bug', 'seed', 'nature'] },
  build: { level: 2, any: true },
  hut: { level: 3, words: ['home', 'house', 'shelter', 'build', 'burrow', 'cosy', 'cozy', 'warm', 'rain', 'architect'] },
  library: { level: 3, words: ['book', 'read', 'stor', 'knowledge', 'learn', 'histor', 'science', 'word', 'language', 'wiki'] },
  workshop: { level: 2, words: ['code', 'coding', 'program', 'machine', 'robot', 'tool', 'engine', 'invent', 'comput', 'tech', 'software', 'craft'] },
  observatory: { level: 2, words: ['star', 'sky', 'space', 'moon', 'planet', 'astronom', 'cloud', 'night', 'telescope', 'weather'] },
};
export const BIG_KINDS = ['hut', 'garden', 'library', 'workshop', 'observatory', 'build'];
// the bonus on top of practised xp: every time an interest has come back at a reflection, and any coding done (for interests about code)
export function skillExtra(interests, practice = {}, coding = 0) {
  const out = {};
  for (const i of interests || []) {
    const k = interestKey(i.name);
    if (!k) continue;
    out[k] = (practice[k] || 0) + (relatesTo(i.name, CODE_WORDS) ? coding || 0 : 0);
  }
  return out;
}
// its skills: one per real interest, strongest first
// Near-duplicates are one skill: "rain frog calls", "rain frogs", "youtube: rain frog call recording" and "sounds: rain frog call" are all the same
// interest, written differently (where a lookup came from is not part of what the interest is). They are merged into one, keeping the best name and the most xp.
const SOURCE_PREFIX = /^\s*(youtube|sounds?|wikipedia|news|books?|library|poetry|dictionary)\s*:\s*/i;
const FILLER = new Set(['and', 'of', 'the', 'a', 'to', 'for', 'in', 'on', 'with', 'call', 'record', 'recording', 'sound', 'video', 'clip', 'noise', 'youtube']);
const stemOf = (w) => (w.length > 4 ? w.replace(/(ings?|es|s)$/, '') : w.replace(/s$/, ''));
export const cleanInterestName = (n) => String(n || '').replace(SOURCE_PREFIX, '').trim();
const groupKey = (name) => {
  const clean = cleanInterestName(name);
  const stems = [...new Set(wordsOf(clean).map(stemOf))].filter((w) => !FILLER.has(w)).sort();
  return stems.length ? stems.join(' ') : interestKey(clean);
};
// groups of items whose names are about the same thing: the same words once fillers and plurals are ignored, or one name is the other plus a word
// ("rain frog" and "strawberry rain frog"). Returns arrays of the original items.
export function groupSimilar(items) {
  const info = items.map((it) => { const key = groupKey(it.name); return { it, key, stems: new Set(key.split(' ')) }; });
  const parent = info.map((_, i) => i);
  const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const sub = (a, b) => a.stems.size >= 2 && b.stems.size - a.stems.size <= 1 && [...a.stems].every((w) => b.stems.has(w));
  for (let i = 0; i < info.length; i++) for (let j = i + 1; j < info.length; j++) if (info[i].key === info[j].key || sub(info[i], info[j]) || sub(info[j], info[i])) parent[find(j)] = find(i);
  const out = new Map();
  info.forEach((x, i) => { const r = find(i); out.set(r, [...(out.get(r) || []), x.it]); });
  return [...out.values()];
}
export function skillList(interests, xp = {}, extra = {}) {
  const real = (interests || []).filter((i) => interestKey(i.name) && (i.strength === undefined ? 3 : i.strength) >= 2)
    .map((i) => { const key = interestKey(i.name); return { key, name: cleanInterestName(i.name) || i.name, xp: round2((xp[key] || 0) + (extra[key] || 0)), prefixed: SOURCE_PREFIX.test(String(i.name)) }; });
  return groupSimilar(real).map((g) => {
    const best = g.slice().sort((a, b) => (a.prefixed - b.prefixed) || (b.xp - a.xp) || (a.name.length - b.name.length))[0];
    const total = Math.max(...g.map((x) => x.xp));
    return { key: best.key, name: best.name, xp: total, level: levelOf(total) };
  }).sort((a, b) => b.xp - a.xp);
}
// the same for the plain list of interests it holds: one entry per real interest, strongest first
export function mergeInterests(list) {
  return groupSimilar(list || []).map((g) => { const best = g.slice().sort((a, b) => ((b.strength || 0) - (a.strength || 0)) || (a.name.length - b.name.length))[0]; return { ...best, name: cleanInterestName(best.name) || best.name, strength: Math.max(...g.map((x) => x.strength || 0)) }; });
}
// bigger abilities that are earned the same way, from a level in an interest about the right thing
export const SKILL_GATES = {
  sound: { level: 1, words: ['sound', 'music', 'song', 'call', 'noise', 'voice', 'listen', 'hear', 'audio', 'melody', 'rhythm', 'croak', 'chirp', 'chime', 'tune'] },
};
// how good it is at anything to do with sound (0 to 5); this decides how rich the sounds it writes can be
export const soundLevel = (skills) => (skills || []).filter((s) => relatesTo(s.name, SKILL_GATES.sound.words)).reduce((n, s) => Math.max(n, levelOf(s.xp || 0)), 0);
export const canUnlock = (id, skills) => (SKILL_GATES[id] ? meets(SKILL_GATES[id], skills) : { ok: false, missing: ['that is not something that can be unlocked'] });
// can it make this kind now? skills = skillList(...)
export function canMake(kind, skills) {
  const r = MAKE_REQS[kind];
  if (!r) return { ok: false, missing: ['that is not something you know how to make'] };
  return meets(r, skills);
}
// how well he does a thing, as he would know it himself
export const skillWord = (n) => ['only just begun', 'still clumsy at it', 'getting the feel of it', 'good at it', 'very good at it', 'you could do it in the dark'][Math.max(0, Math.min(5, Math.round(n) || 0))];
function meets(r, skills) {
  if (!r.level) return { ok: true, missing: [] };
  const list = (skills || []).map((s) => ({ name: s.name, lv: levelOf(s.xp || 0) }));
  const pool = r.any ? list : list.filter((s) => relatesTo(s.name, r.words));
  const top = pool.slice().sort((a, b) => b.lv - a.lv)[0];
  if (top && top.lv >= r.level) return { ok: true, missing: [] };
  let need;
  if (!top && r.any) need = `an interest of your own that you have practised up to level ${r.level}`;
  else if (!top) need = `an interest in something to do with ${r.words.slice(0, 4).join(', ')}, practised up to level ${r.level}`;
  else if (r.any) need = `one of your interests practised up to level ${r.level} (your best, ${top.name}, is at ${top.lv})`;
  else need = `your interest in ${top.name} practised up to level ${r.level} (it is at ${top.lv})`;
  return { ok: false, missing: [need] };
}
// What a thing he made is there for by what it is, going by the thing itself in its name ("a drying rack for hides" is a rack). It gives him no more than being there does:
// a hearth is only warm when there is a fire in it (worker/src/warmth.js), and what he finds when he looks is what is there (worker/src/everyday.js)
const ROLES = [
  ['lee', /\b(?:wind ?(?:screen|break)|(?:wind|reed|woven|wattle|willow|stone|low|mud|clay) (?:screen|wall|panel)|screen|hurdle|lean-?to|shelter|porch|fence)s?$/, { use: 'sitbench', stand: true, doing: 'sitting in the lee of', minutes: 5, restores: { comfort: 6, rest: 6 } }],
  ['hearth', /\b(?:hearth|fire ?(?:pit|ring|place)|oven|kiln|stove|furnace)s?$/, { use: 'sitbench', stand: true, doing: 'sitting by', minutes: 6, restores: { comfort: 5, rest: 6 } }],
  ['rack', /\b(?:rack|drying (?:frame|line|pole)|airer)s?$/, { use: 'tinker', doing: 'feeling what is on', minutes: 2, restores: { curiosity: 6 } }],
  ['trap', /\b(?:trap|creel|weel|net|snare|fish ?pot)s?$/, { use: 'smell', doing: 'looking into', minutes: 2, restores: { curiosity: 8 } }],
  ['boat', /\b(?:raft|boat|canoe|coracle|punt)s?$/, { use: 'tinker', doing: 'going over the joints of', minutes: 3, restores: { curiosity: 8, comfort: 3 } }],
  ['bridge', /\b(?:bridge|walkway|jetty|stepping stones|causeway)s?$/, { use: 'tinker', doing: 'trying the footing of', minutes: 2, restores: { curiosity: 8, comfort: 3 } }],
  ['table', /\b(?:table|workbench|chopping block|anvil)s?$/, { use: 'tinker', doing: 'clearing the top of', minutes: 3, restores: { comfort: 6, curiosity: 4 } }],
  ['marks', /\b(?:tally (?:stone|stick|board)|tally|marker|waymark|sundial|shadow (?:stick|stone))s?$/, { use: 'smell', doing: 'looking over the marks on', minutes: 2, restores: { curiosity: 10 } }],
  ['door', /\b(?:door|gate|flap|curtain|shutter)s?$/, { use: 'tinker', doing: 'opening and shutting', minutes: 2, restores: { curiosity: 5, comfort: 4 } }],
];
const roleIn = (th) => { if (!th || !['own', 'build'].includes(th.kind)) return null; const n = String(th.name || '').toLowerCase().replace(/\s+\b(?:for|with|of|by|on|in|at|to|from|that|which|made|tied|bound|and|over|beside|near|propped)\b.*$/, '').trim(); return ROLES.find(([, re]) => re.test(n)) || null; };
export const roleOf = (th) => (roleIn(th) || [null])[0];
// What using something it invented does follows what it said the thing is for, not just that it made one.
// the first that matches wins, so the most specific come first
const PURPOSE_USES = [
  { words: ['drum', 'tap', 'beat', 'rhythm', 'play', 'music', 'sound', 'song', 'call', 'sing', 'tune', 'listen'], use: 'tinker', doing: 'playing', restores: { social: 10, curiosity: 12, comfort: 4 } },
  { words: ['rest', 'sit', 'sleep', 'nap', 'lie', 'warm', 'shelter', 'cosy', 'cozy'], use: 'sitbench', doing: 'resting at', restores: { rest: 16, comfort: 12 } },
  { words: ['drink', 'water', 'rain', 'puddle', 'wet', 'cup', 'bowl'], use: 'tinker', doing: 'catching the rain with', restores: { comfort: 14, curiosity: 6 } },
  { words: ['keep', 'store', 'hold', 'save', 'shelf', 'carry', 'hide'], use: 'tinker', doing: 'tidying things into', restores: { comfort: 12, curiosity: 4 } },
  { words: ['look', 'watch', 'see', 'mirror', 'view', 'reflect'], use: 'smell', doing: 'looking closely at', restores: { curiosity: 16, comfort: 4 } },
];
// An instrument he made that really works. A drum needs a hollow body, a skin stretched over it and something holding the skin on; the rest play as they are.
const INSTR_RE = /\b(drum|tabor|tom-?tom|bodhran|darbuka|udu|djembe|bongos?|whistle|ocarina|flute|pipes?|panpipes?|recorder|rattle|shaker|maracas?|chimes?|bells?|gong|horn|lyre|harp|zither|clappers?|xylophone|marimba)\b/i;
export function drumBits(c) {
  const parts = (c && c.model && c.model.parts) || [];
  const mats = new Set([...((c && c.mats) || []), ...parts.map((q) => q.mat)]);
  const t = `${(c && c.name) || ''} ${(c && c.desc) || ''}`;
  const has = (re) => re.test(t);
  return {
    body: ['clay', 'firedclay', 'planks', 'stone', 'sticks'].some((k) => mats.has(k)) || has(/\b(hollow|log|pot|bowl|body|shell|frame)\b/i),
    head: mats.has('rawhide') || mats.has('leather') || has(/\b(skin|hide|rawhide|head|membrane|stretched)\b/i),
    lashing: mats.has('cord') || has(/\b(cord|lash\w*|lac\w*|sinew|thong|string|tied|bound)\b/i),
  };
}
export function playable(c) {
  if (!c || !INSTR_RE.test(`${c.name || ''}`)) return false;
  if (/\b(drum|tabor|tom-?tom|bodhran|darbuka|udu|djembe|bongos?)\b/i.test(c.name || '')) { const b = drumBits(c); return !!(b.body && b.head && b.lashing); }
  return true;
}
export function cleanPattern(p) { return String(p || '').replace(/[^xXo.\- ]/g, '').replace(/[ \-]/g, '.').slice(0, 16); }
export function usesOf(th) {
  const base = THING_USES[th.kind];
  const role = roleIn(th); if (role) return { ...role[2], doing: `${role[2].doing} ${th.name}`, named: true };
  if (th.kind !== 'own' || !th.for) return base;
  const said = wordsOf(`${th.for}`);
  const hit = PURPOSE_USES.find((p) => p.words.some((w) => said.some((x) => new RegExp(`^${w}(?:e?s|\\w?(?:ing|ed|ers?|y)|th|al|ions?|fall)?$`).test(x))));
  return hit ? { use: hit.use, doing: `${hit.doing} ${th.name || 'something it made'}`, minutes: 3, restores: hit.restores } : base;
}
function practise(s, use, done, thing) {
  const t = USE_TOPICS[use];
  if (!t || !(s.interests && s.interests.length)) return;
  const extra = thing ? [thing.kind, ...((MAKE_REQS[thing.kind] && MAKE_REQS[thing.kind].words) || []), ...wordsOf(thing.name).filter((w) => w.length >= 4), ...wordsOf(thing.for).filter((w) => w.length >= 4)] : [];
  const stems = [...t.words, ...extra];
  s.xp = s.xp || {};
  for (const it of s.interests) if (relatesTo(it.name, stems)) s.xp[it.key] = round2((s.xp[it.key] || 0) + t.xp * done);
}
// Going back to a thing is only a wait when there is a real reason in the world for one: food takes time to come back, and post does not come twice in an hour.
// A bench, a cup, a cafe or a pond is never "cooling down". (The waits still steer what he does by himself, so that he does not go round in a ring.)
const EATEN = (n) => `you ate at ${n} not long ago, and there is little left there until more comes`;
// still water that is ice on top (worker/src/ice.js): he cannot get into it. He goes there, and stands on it
const ON_ICE = { puddle: ['puddle', 'sitting on top of the puddle, which is hard'], pond: ['pond', 'out on the hard top of the pond'], shallows: ['pond', 'looking down through the hard top of the shallows'], lake: ['lake', 'standing on the hard edge of the wide water'] };
export const iced = (s, place) => (ON_ICE[place] && s && s.ice && s.ice[ON_ICE[place][0]]) || 0;
const RUNS_OUT = { feed: EATEN, dig: EATEN, forage: EATEN, grub: EATEN, pick: EATEN, comb: EATEN, rootle: EATEN, nap: () => 'you have only just had a nap and are not sleepy', mail: () => 'you looked in the mailbox a little while ago and nothing has come since' };
export const runsOut = (use) => !!RUNS_OUT[use];
function thingsHere(s) { return (s.things || []).filter((x) => x && THING_USES[x.kind] && x.state !== 'dead' && (x.at === undefined || x.at <= s.t)); }
export function thingsList(s, now) {
  const here = thingsHere({ ...s, t: now });
  if (!here.length) return [];
  return ['Things you made or were given, which you can touch with a step like "touch bench" or "touch <its name>":',
    ...here.slice(0, 14).map((x) => {
      const u = usesOf(x);
      return `- ${x.kind}${x.name ? ` "${x.name}"` : ''}: ${u.doing}${playable(x) ? ' [it really plays: "play <its name> x.xX.x.o." lets you choose the rhythm, x a beat, X a hard one, o a soft tap, . a rest]' : ''}${x.state === 'wilting' ? ' [wilting: it needs water, and tending it waters it]' : ''}`;
    })];
}
// find a thing by its id, its name, or its kind (the nearest one that is free)
export function findThing(s, q) {
  const key = String(q || '').toLowerCase().trim();
  if (!key) return null;
  const things = thingsHere(s);
  const exact = things.find((x) => x.id === q || String(x.name || '').toLowerCase() === key);
  if (exact) return exact;
  const hits = things.filter((x) => x.kind === key || String(x.name || '').toLowerCase().includes(key));
  const free = hits.filter((x) => (s.cooldowns[`touch:${x.id}`] || 0) <= s.t);
  return (free.length ? free : hits).sort((a, b) => Math.hypot(s.pos.x - a.x, s.pos.z - a.z) - Math.hypot(s.pos.x - b.x, s.pos.z - b.z))[0] || null;
}

const ACTIONS = {
  wander: { doing: 'wandering about', minutes: 3, cooldown: 8, restores: { curiosity: 6 } },
  amble: { doing: 'ambling about', restores: { curiosity: 1 } },
  think: { doing: 'sitting and thinking', minutes: 6, cooldown: 30, restores: { curiosity: 8 } },
};

// ---------- time of day ----------

// A day on the island is six real hours, so four island days (and four nights) pass in each real day.
// Island midnight is at 00:00, 06:00, 12:00 and 18:00 UTC. The sky and the frog's sleeping both follow this clock.
export const ISLAND_DAY = 6 * HOUR;
export const DAYS_PER_DAY = DAY / ISLAND_DAY;
const minutesOfDay = (t) => ((((t % ISLAND_DAY) + ISLAND_DAY) % ISLAND_DAY) / ISLAND_DAY) * 1440; // island minutes, 0 to 1440
// which island day it is, counting from `born` (a date or timestamp) as day 1
export function islandDay(t, born) {
  const b = typeof born === 'number' ? born : Date.parse(born);
  return Number.isFinite(b) ? Math.max(1, Math.floor((t - b) / ISLAND_DAY) + 1) : 1;
}
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export function daylight(t) {
  const m = minutesOfDay(t);
  return Math.max(0, Math.min(1, smooth(360, 420, m) - smooth(1080, 1140, m)));
}
export function partOfDay(t) {
  const h = minutesOfDay(t) / 60;
  if (h >= 6 && h < 8) return 'dawn';
  if (h >= 8 && h < 12) return 'morning';
  if (h >= 12 && h < 15) return 'midday';
  if (h >= 15 && h < 17.5) return 'afternoon';
  if (h >= 17.5 && h < 20) return 'dusk';
  return 'night';
}
// Night makes sleep more appealing, but a rested frog is not sent to bed by the clock.
// The body and the words used in his prompt agree on what well rested means.
export const WELL_RESTED = 60;
const SLEEP_SHOULDER = 52, SLEEP_WHILE_BUSY = 45, SLEEP_WORN_OUT = 22;
const purposefulNext = (s) => {
  const q = (s.queue || []).find((x) => x && !['say', 'think'].includes(x.a));
  return !!q && !q.idle && !q.warmup && ['go', 'use', 'walk', 'explore', 'touch', 'play', 'greet', 'work', 'snack'].includes(q.a) && q.place !== 'burrow';
};
export function sleepy(s) {
  const h = minutesOfDay(s.t) / 60, rest = s.needs.rest;
  if (s.needs.belly < 12 && rest > 6) return false; // an empty belly keeps him up
  const threshold = h >= 23 || h < 5 ? WELL_RESTED : h >= 20.5 || h < 5.5 ? SLEEP_SHOULDER : SLEEP_WORN_OUT;
  // At an action boundary he may finish his intended business before bed.
  // Once he is properly tired, or has no worthwhile next step, sleep comes first.
  return rest < (purposefulNext(s) ? Math.min(threshold, SLEEP_WHILE_BUSY) : threshold);
}
// the more tired he is the longer it is, from ten real minutes to twenty-four
export const sleepFor = (rest) => Math.round(Math.max(10, Math.min(24, (100 - rest) / 3))) * MIN;

// ---------- weather ----------
// The island makes its own weather (worker/src/climate.js); it is stored on the state as `weather`. The codes are the WMO ones.
export function weatherKind(code) {
  const c = Number(code);
  if (c === 0 || c === 1) return 'clear';
  if (c === 2) return 'partly';
  if (c === 3) return 'overcast';
  if (c === 45 || c === 48) return 'fog';
  if (c >= 51 && c <= 57) return 'drizzle';
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
  if (c >= 95) return 'storm';
  return 'overcast';
}
const WEATHER_WORDS = { clear: 'clear', partly: 'partly cloudy', overcast: 'overcast', fog: 'foggy', drizzle: 'drizzling', rain: 'raining', snow: 'snowing', storm: 'stormy' };
export function weatherInfo(w) {
  if (!w || typeof w !== 'object') return null;
  const kind = WEATHER_WORDS[w.kind] ? w.kind : weatherKind(w.code);
  const t = Number.isFinite(w.tempC) ? w.tempC : 10;
  return { kind, tempC: t, wet: kind === 'drizzle' || kind === 'rain' || kind === 'storm', cold: t < 3 || kind === 'snow', hot: t > 24, word: WEATHER_WORDS[kind] };
}
export const snowing = (w) => !!w && (w.kind === 'snow' || (w.kind === 'storm' && Number(w.tempC) <= 1)); // a storm in the cold brings snow and not rain
export function weatherSentence(w) {
  const i = weatherInfo(w);
  return i ? `${i.kind === 'storm' && snowing(i) ? 'snowstorm' : i.word}, ${Math.round(i.tempC)}°C${windWord(w) ? `, ${windWord(w)}` : ''}` : null;
}
// the same, as he and the others are told it: that it is calm is said, and not only left out
export const weatherTold = (w) => { const t = weatherSentence(w); return t && Number.isFinite(Number(w.windKmh)) && !windWord(w) ? `${t}, hardly any wind${['clear', 'partly', 'overcast'].includes(w.kind) ? ', and nothing falling' : ''}` : t; };
// the wind, in a word, if there is enough of it to feel
export const windWord = (w) => { const k = Number(w && w.windKmh) || 0; return k >= 55 ? 'a gale' : k >= 38 ? 'very windy' : k >= 24 ? 'windy' : k >= 12 ? 'a light breeze' : ''; };


// ---------- visitors ----------
// Small creatures turn up now and then and stay about an hour. Which one, where, and when all come from the clock,
// so every viewer sees the same visitor.
export const VISITORS = ['snail', 'moth', 'hedgehog', 'robin', 'beetle', 'mouse', 'toad'];
// who comes by day, and who by night
const BY_DAY = ['robin', 'snail', 'beetle', 'robin', 'mouse'], BY_NIGHT = ['moth', 'toad', 'mouse', 'snail', 'beetle', 'moth'];
const VISIT_SLOT = 90 * MIN;
// the hedgehog (Quill, a friend with a mind of its own) comes by every other slot, about every three hours; everything else is chance
export const isQuillSlot = (slot) => ((slot % 2) + 2) % 2 === 1;
// Quill has a life of his own. Between visits he potters about the hedgerow ring, foraging, sniffing about and sitting,
// and he sleeps in his den in the small hours. When it is a visiting time he is wherever the visit is. Everything comes from the clock.
const MERE = wide(9.2, -8.6); // the middle of the pond (terrain.js)
const outsidePond = (x, z) => (Math.hypot(x - MERE.x, z - MERE.z) < 4.6 ? [-x, -z] : [x, z]);
export function quillDen(seed = 1337, home = null) { if (home && Number.isFinite(home.x) && Number.isFinite(home.z)) return { x: home.x + 0.9, z: home.z + 0.6 }; const a = rnd(seed, 9001, 81) * Math.PI * 2, [x, z] = outsidePond(Math.cos(a) * 12.2 * K, Math.sin(a) * 12.2 * K); return { x, z }; }
// a spot nobody has built on, for standing about
export const openGround = (x, z) => { const c = CAFE.local({ x, z }); return Math.hypot(x, z) < 13.6 * K && Math.hypot(x - MERE.x, z - MERE.z) > 4 && !(Math.abs(c.x) < CAFE.hw + 0.9 && Math.abs(c.z) < CAFE.hd + 0.9) && [['workshop', 3.4], ['burrow', 2.7], ['radio', 1.9], ['shrine', 1.8], ['mailbox', 1.4], ['log', 1.5], ['berrybush', 1.7]].every(([k, r]) => Math.hypot(x - PLACES[k].x, z - PLACES[k].z) > r); };
// a visit. He comes to where he means to say hello and waits there a little; after that he potters about, has a look at things, and now and then goes over to be near the frog.
// ctx.frog: where the frog is, if whoever asks can see him. ctx.meeting: the two of them are saying hello
function visitAt(v, t, seed, ctx) {
  const at = { id: v.id, x: v.x, z: v.z, mode: 'visit', label: 'visiting the frog', visiting: true, asleep: false, start: v.start, end: v.end };
  if (ctx.meeting || t - v.start < 5 * MIN) return at;
  const leg = Math.floor(t / 32000), r = (k) => rnd(seed, leg * 60000, 800 + k), F = ctx.frog, by = F && !inHome(F) && !inCafe(F, 0) && Math.hypot(F.x, F.z) < 15 * K && r(1) < 0.4 ? { x: Math.round(F.x / 1.5) * 1.5, z: Math.round(F.z / 1.5) * 1.5, near: true } : { x: v.x, z: v.z };
  for (let k = 0; k < 8; k++) { const a = r(10 + k) * 6.283, d = by.near ? 2.2 + r(20 + k) * 0.8 : 1 + r(20 + k) * 4.2, x = by.x + Math.cos(a) * d, z = by.z + Math.sin(a) * d; if (!openGround(x, z)) continue; const m = Math.floor(r(3) * 4); return { ...at, x, z, ...(by.near ? { mode: 'sit', label: 'keeping the frog company' } : { mode: ['forage', 'sniff', 'sit', 'forage'][m], label: ['snuffling about while he visits', 'having a nose at everything', 'having a sit down', 'turning over leaves'][m] }) }; }
  return at;
}
// a hedgehog stands on the bank, not on the water, whatever he has gone to the pond for (unless it was to swim)
export const onBank = (q) => { const dx = q.x - MERE.x, dz = q.z - MERE.z, d = Math.hypot(dx, dz); if (d >= 4.7 || q.doing === 'swim') return q; const h = Math.hypot(MERE.x, MERE.z), ux = d > 0.8 ? dx / d : -MERE.x / h, uz = d > 0.8 ? dz / d : -MERE.z / h, p = { x: MERE.x + ux * 4.8, z: MERE.z + uz * 4.8 }, far = Math.hypot(p.x, p.z) > 13.2 * K, k = far ? { x: MERE.x - (MERE.x / h) * 4.8, z: MERE.z - (MERE.z / h) * 4.8 } : p; return { ...q, ...offHome(k) }; };
// the bank runs close behind the burrow. Whoever is at the pond stands on the open bank there, and not in the frog's room
const offHome = (p) => { const by = (o) => Math.hypot(o.x - HOME.x, o.z - HOME.z) < HOME.r + 0.9; if (!by(p)) return p; const a = Math.atan2(p.z - MERE.z, p.x - MERE.x); for (let k = 1; k <= 30; k++) { const b = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.2, o = { x: MERE.x + Math.cos(b) * 4.8, z: MERE.z + Math.sin(b) * 4.8 }; if (!by(o) && Math.hypot(o.x, o.z) <= 13.2 * K) return o; } return p; };
// where he lives: the home that was made for him, or else the far place he has moved out to (worker/src/quillcamp.js). null is the old nest under the hedge
export const quillLives = (q) => (q && q.stay && q.stay.state === 'settled' ? q.stay.home : q && q.camp && q.camp.home ? { x: r2(q.camp.x - 0.9), z: r2(q.camp.z - 0.6), name: 'a place of his own, far off', own: true } : null);
const r2 = (v) => Math.round(v * 100) / 100;
// a long way from home on business of his own: he does not turn round for a visit, and nobody has him to say hello to
// fetching something from his old nest: first he is there, getting it out, and then he is on his way home with it
export const fetchBack = (D, t) => t >= D.start + (D.end - D.start) * 0.45;
export const FAR_DEEDS = ['trip', 'camp', 'campsleep', 'move'];
export const quillAway = (D, t) => !!(D && FAR_DEEDS.includes(D.kind) && t >= D.start && t < D.end);
// and never inside a tree or a boulder: in the deep wood most of the spots he might pick would be. The last few are kept, since this is asked many times a second
// the frog has asked him in, and he has come: he sits just inside the burrow until he is warm (worker/src/guest.js)
// The frog is at home: a visit is then a call at the mouth of the burrow, and not somewhere out in the open. When they have talked he goes on his way (left)
export const callSpot = () => { const p = homeDoor(3.15); return { x: r2(p.x), z: r2(p.z) }; };
const callAt = (D, t) => { const C = D && (D.kind === 'call' ? D : D.kind === 'guest' && t < D.start ? D.door : null); return C && t < D.end ? C : null; };
const guestAt = (D, t) => (D && D.kind === 'guest' && Number.isFinite(D.x) && t >= D.start && t < D.end ? { id: `d${D.start}`, x: D.x, z: D.z, mode: 'sit', label: D.label, visiting: false, asleep: false, doing: 'guest' } : null);
export const guestIn = (s, t) => guestAt(((s && s.qctx) || {}).doing, t);
export function quillAt(t, seed = 1337, ctx = {}) {
  const G = guestAt(ctx.doing, t); if (G) return G;
  const q = onBank(quillSpot(t, seed, ctx)); if (q.doing === 'swim') return q; const k = `${q.x},${q.z}`; let s = QUILL_AT.get(k);
  if (!s) { const c = dryBy(slimSpot({ x: q.x, z: q.z })); if (QUILL_AT.size > 200) QUILL_AT.clear(); QUILL_AT.set(k, s = { x: c.x, z: c.z }); } return s.x === q.x && s.z === q.z ? q : { ...q, x: s.x, z: s.z };
}
const QUILL_AT = new Map();
// He does not stand about in water either: not in the bed of the stream or a brook, a marsh pool, the lake or the sea
const inWet = (x, z) => inland(x, z) < 1.6 || wetGround(x, z);
function dryBy(p) {
  if (ashore(p) || inHome(p) || !inWet(p.x, p.z)) return p;
  for (let r = 0.3; r < 7; r += 0.3) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }; if (inWet(q.x, q.z) || inHome(q) || inCafe(q, 0)) continue; const c = slimSpot(q); if (Math.hypot(c.x - q.x, c.z - q.z) < 0.05) return q; }
  return p;
}
function quillSpot(t, seed = 1337, ctx = {}) {
  const v = visitorAt(t, seed);
  const C = callAt(ctx.doing, t);
  if (C && C.left) return { ...quillSpot(t, seed, { ...ctx, doing: null, gone: true }), doing: 'call' };
  if (C && v && v.id === C.visit) return { id: v.id, x: C.x, z: C.z, mode: 'visit', label: C.label || 'at the mouth of the frog\'s burrow', visiting: true, asleep: false, doing: 'call', start: v.start, end: v.end };
  if (v && v.kind === 'hedgehog' && !ctx.gone && !quillAway(ctx.doing, t)) return visitAt(v, t, seed, ctx);
  const dAng = rnd(seed, 9001, 81) * Math.PI * 2;
  // once he lives on the island his den is the home that was made for him, and he potters about close to it
  const H = ctx.home && Number.isFinite(ctx.home.x) && Number.isFinite(ctx.home.z) ? ctx.home : null;
  const [dx, dz] = H ? [H.x + 0.9, H.z + 0.6] : outsidePond(Math.cos(dAng) * 12.2 * K, Math.sin(dAng) * 12.2 * K);
  const hour = new Date(t).getUTCHours();
  // now and then he sleeps out, at his other place (worker/src/quillcamp.js)
  { const D = ctx.doing; if (D && D.out && Number.isFinite(D.x) && t >= D.start && t < D.end) return { id: `d${D.start}`, x: D.x, z: D.z, mode: 'sleep', label: D.label, visiting: false, asleep: true, doing: D.kind }; }
  // on a long walk he keeps going through the small hours, and noses about from one spot to the next
  { const D = ctx.doing; if (D && D.kind === 'trip' && quillAway(D, t)) { const leg = Math.floor((t - D.start) / 90_000), a = rnd(seed, leg * 60000, 88) * 6.283, d = leg % 3 ? rnd(seed, leg * 60000, 89) * 1.4 : 0, part = Math.floor(leg / 5), b = rnd(seed, part * 60000, 90) * 6.283, far = part ? 1.5 + rnd(seed, part * 60000, 91) * 4 : 0; /* every seven or eight minutes he goes on to another part of it */ return { id: `d${D.start}`, x: D.x + Math.cos(b) * far + Math.cos(a) * d, z: D.z + Math.sin(b) * far + Math.sin(a) * d, mode: D.mode, label: D.label, visiting: false, asleep: false, doing: 'trip' }; } }
  if (hour >= 1 && hour < 5 && !quillAway(ctx.doing, t)) return { id: 'den', x: dx, z: dz, mode: 'sleep', label: 'asleep in his den', visiting: false, asleep: true };
  // something he has chosen to do (worker/src/quillife.js)
  const D = ctx.doing; if (D && D.kind === 'fetch' && D.from && t >= D.start && t < D.end && !fetchBack(D, t)) return { id: `d${D.start}`, x: D.from.x, z: D.from.z, mode: 'forage', label: 'getting something out of his old nest', visiting: false, asleep: false, doing: D.kind };
  if (D && Number.isFinite(D.x) && t >= D.start && t < D.end) return { id: `d${D.start}`, x: D.x, z: D.z, mode: D.mode === 'sleep' ? 'sleep' : D.mode, label: D.label, visiting: false, asleep: D.mode === 'sleep', doing: D.kind };
  // when Mizzle is listening to the radio, Quill usually wanders over and listens with him
  if (ctx.frogListens && rnd(seed, Math.floor(t / (6 * MIN)) * 60000, 87) < 0.7) {
    const R = PLACES.radio, d = Math.hypot(R.x, R.z) || 1, off = 1.5;
    return { id: `qr${Math.floor(t / (6 * MIN))}`, x: R.x + (R.x / d) * off, z: R.z + (R.z / d) * off, mode: 'sit', label: 'sitting by the radio, listening with the frog', visiting: false, asleep: false, radio: true };
  }
  // he never stays put long: every half minute or so he picks a new spot a few steps from the last, drifting around the hedgerow ring
  const STEP = 28000, leg = Math.floor(t / STEP);
  const ang0 = rnd(seed, 9002, 85) * Math.PI * 2;
  const a = ang0 + (Math.floor(t / (20 * MIN)) * 0.9) + Math.sin(leg * 0.7) * 0.5 + rnd(seed, leg * 60000, 82) * 0.5;
  const r = H ? 1.6 + rnd(seed, leg * 60000, 83) * 2.4 : (10 + rnd(seed, leg * 60000, 83) * 3.2) * K;
  const spot = (b) => (H ? [H.x + Math.cos(b) * r, H.z + Math.sin(b) * r] : outsidePond(Math.cos(b) * r, Math.sin(b) * r)), bare = ([x, z]) => { const c = CAFE.local({ x, z }), q = clearSpot({ x, z }); return !(Math.abs(c.x) < CAFE.hw + 0.7 && Math.abs(c.z) < CAFE.hd + 0.7) && !inHome({ x, z }) && Math.hypot(q.x - x, q.z - z) < 0.05; };
  let [x, z] = spot(a); for (let k = 1; k <= 16 && !bare([x, z]); k++) [x, z] = spot(a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.12); // the hedge runs behind the cafe and the shed: he does not forage inside them
  const k = Math.floor(rnd(seed, leg * 60000, 84) * 6);
  const M = ['forage', 'forage', 'sniff', 'forage', 'forage', 'sit'][k], Lb = (H ? ['foraging near his home', 'turning over leaves by his home', 'sniffing about', 'having a sit by his door', 'tidying round his home', 'sniffing at the roots'] : ['foraging under the hedge', 'turning over leaves', 'sniffing about', 'having a sit', 'snuffling along the hedge', 'sniffing at the roots'])[k];
  return { id: `q${leg}`, x, z, mode: M, label: Lb, visiting: false, asleep: false };
}
// the dice are thrown afresh for every visit. (Before this moment they only fell differently once a day, so it was the same visitor in the same place all day long.)
const AFRESH = Math.floor(Date.UTC(2026, 11, 24, 13, 30) / VISIT_SLOT);
// from here on they call less often: Quill two or three times a day, so each of the two has time to himself, and the others about twice
const SELDOM = Math.floor(Date.UTC(2026, 11, 24, 15, 0) / VISIT_SLOT);
// and from here on the small ones come by more: about seven of them in a day. Quill keeps to his own time as before
const SMALL_ONES = Math.floor(Date.UTC(2026, 11, 27, 0, 0) / VISIT_SLOT);
export function visitorAt(t, seed = 1337) {
  const slot = Math.floor(t / VISIT_SLOT), die = slot >= AFRESH ? slot * 60_000 : slot * 60;
  const quill = isQuillSlot(slot);
  if (slot >= SELDOM) { if (rnd(seed, die, 71) > (quill ? 0.34 : slot >= SMALL_ONES ? 0.9 : 0.26)) return null; }
  else if (!quill && rnd(seed, die, 71) > (slot >= AFRESH ? 0.62 : 0.45)) return null;
  const start = slot * VISIT_SLOT + (8 + rnd(seed, die, 72) * 12) * MIN;
  const end = start + (quill ? 18 + rnd(seed, die, 73) * 12 : 40 + rnd(seed, die, 73) * 30) * MIN; // Quill has things of his own to be getting on with
  if (t < start || t >= end) return null;
  const ang = rnd(seed, die, 74) * Math.PI * 2, rad = (3.5 + rnd(seed, die, 75) * 9) * K;
  let vx = Math.cos(ang) * rad, vz = Math.sin(ang) * rad;
  if (Math.hypot(vx - MERE.x, vz - MERE.z) < 4.6) { vx = -vx; vz = -vz; } // not in the pond
  if (slot >= AFRESH) for (let i = 0; i < 24; i++) { const a = rnd(seed, die, 400 + i) * Math.PI * 2, r = (4 + Math.sqrt(rnd(seed, die, 430 + i)) * 7.5) * K, x = Math.cos(a) * r, z = Math.sin(a) * r, c = clearSpot({ x, z }); if (openGround(x, z) && Math.hypot(c.x - x, c.z - z) < 0.05) { vx = x; vz = z; break; } } // somewhere out in the open, and not in anybody's house
  const who = daylight(start) > 0.4 ? BY_DAY : BY_NIGHT;
  return { id: `v${slot}`, kind: quill ? 'hedgehog' : who[Math.floor(rnd(seed, die, 76) * who.length)], x: vx, z: vz, start, end };
}
// somebody who hardly ever turns up, and never to call: he can only run into it, out by the water (worker/src/stray.js). While it is about, it is the one he goes over to
export const strayAt = (s, t) => (s && s.stray && t >= s.stray.start && t < s.stray.end ? s.stray : null);
// Quill is at something of his own, awake and near enough to go up to: that is not a visit, and he does not stay for a talk, but a hello is a hello
export const HAIL_NEAR = 9, HAIL_AGAIN = 90 * MIN;
// A nearby Quill is observable even when he is busy with his own business, not formally visiting.
export function quillHere(s, t) {
  if (!s || !s.qctx || ashore(s.pos) || atSail(s)) return null;
  const q = quillAt(t, s.seed || 1337, s.qctx);
  return !q.asleep && q.doing !== 'swim' && dist(q, s.pos) <= HAIL_NEAR ? q : null;
}
// Recognise explicit search/company goals only, never possessions or a project merely mentioning Quill.
// Separate a mixed errand rather than throwing away the other thing he meant to do.
const QUILL_GOAL = /^(?:to\s+)?(?:find|look for|search for|meet|visit|see|greet|say hello to|talk (?:to|with)|chat (?:to|with)|catch up with|spend time with|check on)\s+(?:my friend\s+)?Quill(?:\s+(?:there|out there|in the (?:deep )?wood))?[.!?]*$/i;
export function quillSearch(reason) {
  const parts = String(reason || '').trim().split(/\s*(?:,\s*and\s+|\s+and\s+(?:then\s+)?|;\s*)/i);
  if (!parts.some(p => QUILL_GOAL.test(p))) return null;
  const rest = parts.filter(p => !QUILL_GOAL.test(p));
  // Leave ambiguous follow-up purposes for his own reflection rather than rewriting what he meant.
  if (rest.some(p => !/^(?:look|inspect|check|investigate|watch|gather|collect|fetch|pick up|bring|make|build|repair|eat|drink|forage|learn|read|listen|visit|explore|test|try)\b/i.test(p) || /\b(?:Quill|him|his)\b/i.test(p))) return null;
  return { other: rest.join(' and ') };
}
export function quillNear(s, t) { if (!s || !s.qctx || ashore(s.pos) || atSail(s)) return null; const q = quillAt(t, s.seed || 1337, s.qctx); return q.visiting || q.asleep || ['camp', 'swim', 'guest'].includes(q.doing) || dist(q, s.pos) > HAIL_NEAR ? null : q; }
// how much good it does him to go over to one of the others: any of them is company, and one that he knows well is as good as Quill
export const bondWith = (s, kind) => Math.max(0, Math.min(100, Number(((s && s.bonds) || {})[kind]) || 0));
export const companyOf = (s, kind) => (kind === 'stranger' ? 35 : 25) + Math.min(10, bondWith(s, kind) / 7.8);
export const atSail = (s) => !!(s && s.act && s.act.kind === 'sail'); // out on the water
export const callerAt = (s, t) => { if (atSail(s)) return null; if (ashore(s && s.pos)) { const w = strayAt(s, t); return w && w.isle && dist(w, s.pos) < 11 ? w : null; } const w = strayAt(s, t), v = (w && !w.isle && w.kind !== 'hare' ? w : null) || visitorAt(t, s.seed || 1337); if (!v || v.kind !== 'hedgehog') return v; const D = (s.qctx || {}).doing, C = callAt(D, t); return quillAway(D, t) || (C && C.left) ? null : C && C.visit === v.id ? { ...v, x: C.x, z: C.z, door: true } : v; }; // whoever comes by comes to the home island

// ---------- feelings ----------

// strain: what is weighing on him, 0 to 100 (worker/src/nerves.js)
// How cold he is, in steps, each worse than the one before. This is the one scale for it: what he is told, what he looks like, how he feels and what he does all go by it.
export const SHIVERS = 36, NUMB = 26; // shivering is hard and he can still work; numb, he cannot do anything but get out of the cold
const COLD = [[46, 0, ''], [40, 0.4, 'a bit chilly'], [SHIVERS, 0.7, 'chilly'], [26, 1, 'cold and shivering'], [16, 2, 'very cold, and shaking'], [-1, 3, 'frozen through']];
const chillOf = (sim) => { const c = typeof sim === 'number' ? sim : sim && sim.chill; return Number.isFinite(c) ? COLD.find(([at]) => c >= at) || COLD.at(-1) : COLD[0]; };
export const coldOf = (sim) => chillOf(sim)[1];
export const coldWords = (sim) => chillOf(sim)[2];
// what the cold takes off his spirits: nothing while he is warm, a little at first, and nearly everything in the end
export const coldLoss = (c) => (Number.isFinite(c) && c < 46 ? 0.12 + ((46 - c) / 46) * 1.45 : 0);
const EASY = 70;
export function moodOf(needs, strain = 0, chill) {
  const w = { belly: 0.5, social: 0.4, rest: 0.3, curiosity: 0.25, comfort: 0.25 };
  let m = 0.6;
  for (const n of NEEDS) if (needs[n] < EASY) m -= ((EASY - needs[n]) / EASY) * w[n]; // half empty already tells on him a little: cheerful is for when he is well off
  return Math.max(-1, Math.min(1, m - Math.max(0, (strain || 0) - 12) * 0.0105 - coldLoss(chill)));
}
// how he is, in a word: what weighs on him comes first when it is a lot, and nobody is cheerful who is shaking with cold
export const feeling = (sim) => { const v = (sim && sim.strain) || 0, c = coldOf(sim), cw = coldWords(sim); if (v >= 72) return 'frightened'; const w = v >= 50 ? 'on edge' : v >= 30 ? 'uneasy' : moodLabel(moodOf(sim.needs, v, sim.chill)); return !c ? w : c < 1 ? `${w} and ${cw}` : c >= 2 && c < 3 ? `very cold, shaking and ${w}` : v >= 30 || c >= 3 ? `${cw}, and ${w}` : cw; };
// What he says himself that he feels, at the end of a thought (worker/src/brain.js, FEELING). His body and his nerves cannot tell that he is lonely, or proud of something: only he can.
// Each word says how good or bad it is to feel so, from -1 to 1.
export const FEELINGS = { delighted: 0.9, happy: 0.7, proud: 0.7, excited: 0.7, cheerful: 0.6, fond: 0.5, grateful: 0.5, content: 0.4, hopeful: 0.4, curious: 0.4, relieved: 0.4, calm: 0.35, puzzled: 0.05, restless: -0.05, tired: -0.1, bored: -0.15, wistful: -0.15, hungry: -0.2, cold: -0.2, wary: -0.2, uneasy: -0.25, sore: -0.3, grumpy: -0.3, disappointed: -0.35, worried: -0.35, frustrated: -0.4, lonely: -0.4, sad: -0.5, frightened: -0.7, miserable: -0.9 };
export const FELT_FOR = 45 * MIN; // a thought comes about every quarter of an hour. Long after the last one, his body and nerves speak for him again
// the feelings named in what he wrote, two at most, or null
export const readFelt = (text) => { const out = [...new Set(String(text || '').toLowerCase().replace(/\b(?:not|never|no longer|isn't|less)\s+(?:very |so |really |at all )?[a-z]+/g, ' ').match(/[a-z]+/g) || [])].filter((w) => Object.hasOwn(FEELINGS, w)).slice(0, 2); return out.length ? out : null; };
export const feltNow = (sim) => { const f = sim && sim.felt; return f && Array.isArray(f.words) && f.words.length && sim.t - f.at < FELT_FOR ? f.words.filter((w) => Object.hasOwn(FEELINGS, w)) : []; };
// How he is, for anybody looking at him: his own words while they are fresh, and what his body and nerves say beside them when that is a lot. He himself is only ever told `feeling`, so that his own word is not handed back to him as a fact.
export function feelingShown(sim) {
  const own = feltNow(sim); if (!own.length) return feeling(sim);
  const v = (sim && sim.strain) || 0, c = coldOf(sim), cw = coldWords(sim); if (v >= 72) return 'frightened';
  const words = own.filter((w) => !(c && w === 'cold')), good = words.length > 0 && words.every((w) => FEELINGS[w] > 0), nerves = v >= 50 ? 'on edge' : v >= 30 && good ? 'uneasy' : '';
  const said = words.join(' and '), all = nerves && !words.includes(nerves) ? (said ? `${said}, but ${nerves}` : nerves) : said;
  return !c ? all : !all ? cw : `${cw}, and ${all}`;
}
// and how happy that is, -1 to 1: half what he says, half what his body and nerves say
export const moodShown = (sim) => { const own = feltNow(sim), b = moodOf(sim.needs, sim.strain, sim.chill); return own.length ? (b + own.reduce((a, w) => a + FEELINGS[w], 0) / own.length) / 2 : b; };
export function moodLabel(m) {
  if (m > 0.7) return 'delighted';
  if (m > 0.5) return 'cheerful';
  if (m > 0.25) return 'content';
  if (m > 0) return 'a bit flat';
  if (m > -0.4) return 'glum';
  return 'miserable';
}

// ---------- seeded chance ----------

export function rnd(seed, t, salt = 0) {
  let h = (Math.imul(seed | 0, 374761393) + Math.imul(Math.floor(t / 1000) | 0, 668265263) + Math.imul(salt | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- state ----------

export function initialState(now, seed = 1337, abilities = []) {
  return {
    spaced: 1, // (widen.js)
    t: now,
    pos: { x: 0, z: 0 },
    yaw: 0.5,
    needs: Object.fromEntries(NEEDS.map((n) => [n, START_NEED])),
    cooldowns: {},
    things: [],
    xp: {},
    tended: {},
    queue: [],
    recent: [],
    act: null,
    seed,
    abilities,
  };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// dist(a, b) < r, for where it is asked very often: the squares settle it, and only when it is too close to call is it measured out
const nearer = (a, b, r) => { const dx = a.x - b.x, dz = a.z - b.z, d2 = dx * dx + dz * dz, r2 = r * r; return d2 < r2 * (1 - 1e-12) || (d2 <= r2 * (1 + 1e-12) && Math.hypot(dx, dz) < r); };
export const clampIsland = (p) => {
  const c = midOf(p), dx = p.x - c.x, dz = p.z - c.z, r = Math.hypot(dx, dz);
  const edge=c===LAND?c.r-coastInset(Math.atan2(dz,dx)):c.r;
  return r > edge ? { x: c.x + (dx / r) * edge, z: c.z + (dz / r) * edge } : p;
};
const OVER = 'that is on the other side of the water';
// where a step would take him, if that is a long way out and he is not out there already
const LONG_WAY = 'and it is a long way out there and back';
function setsOut(s, i) {
  const to = i.a === 'explore' ? COMPASS[i.dir] && wayOut(i.dir, s.pos, s.found) : ['use', 'go'].includes(i.a) ? PLACES[i.place] : i.a === 'walk' && Number.isFinite(i.x) ? i : null;
  if (!to || ashore(s.pos) || farOut(s.pos) || !farOut(to)) return null;
  if (coldOf(s) >= 1) return `you are shivering, ${LONG_WAY}`; if (s.needs.belly < 25) return `your belly is empty, ${LONG_WAY}`; return s.needs.rest < 22 ? `you are worn out, ${LONG_WAY}` : null;
}

function useOf(placeId, useId) { return PLACES[placeId]?.uses?.[useId]; }
function firstUse(placeId) { const u = PLACES[placeId]?.uses; return u ? Object.keys(u)[0] : null; }

const HOT = new Set(['springs']); // water that is warm by itself
export const FULL = 75;
// A visit with a single, explicit feeding goal means using the food spot,
// not merely looking at it. Leave mixed errands and experiments untouched.
const foodVisit = intent => intent.a === 'go' && !intent.gather && PLACES[intent.place] && isFood(intent.place) &&
  /^(?:to\s+)?(?:find (?:some )?food|look for (?:some )?food|forage(?: for (?:some )?food)?|eat(?: (?:some )?(?:food|bugs|beetles|tadpoles|ants))?|feed(?: myself)?|catch (?:some )?(?:bugs|beetles|tadpoles|ants))\s*[.!?]*$/i.test(String(intent.for || '').trim());
const purposefulVisit = intent => foodVisit(intent) ? { ...intent, a:'use' } : intent;
export function refusal(s, intent) {
  intent = purposefulVisit(intent);
  const t = s.t;
  if (intent.a === 'amble') return null;
  if (intent.a === 'stay' || (intent.a === 'use' && intent.place === 'burrow')) return canReach(s, 'burrow') ? null : OVER; // home is always open to him
  { const far = setsOut(s, intent); if (far) return far; }
  if (s.bookRest > t && ['use', 'go'].includes(intent.a) && intent.place === 'nook') return 'you have not long put the book down, and your eyes are tired of small print';
  // An explicitly food-seeking trip to visibly frozen water cannot feed
  // him. Ordinary visits to inspect or try breaking the ice stay available.
  if (['use','go'].includes(intent.a) && iced(s,intent.place) && foodVisit({ ...intent, a:'go' })) return 'the water at ' + PLACES[intent.place].name + ' is frozen over; there is no food within reach through the ice';
  if (intent.a === 'use') {
    const useId = firstUse(intent.place);
    const u = useOf(intent.place, useId);
    if (!u || !knows(s, intent.place)) return `there is no place called ${intent.place}`;
    if (!canReach(s, intent.place)) return OVER;
    if (u.requires && !s.abilities.includes(u.requires)) return `${PLACES[intent.place].name} is not open to you yet`;
    if ((s.cooldowns[`${intent.place}:${useId}`] || 0) > t && RUNS_OUT[useId]) return RUNS_OUT[useId](PLACES[intent.place].name);
    if (coldOf(s) >= 1 && ['soak', 'swim'].includes(useId) && !HOT.has(intent.place) && !iced(s, intent.place)) return 'the water is too cold for you, shivering as you are';
    if (s.needs.belly >= FULL && (u.restores.belly || 0) >= 18) return 'you are not hungry'; // nobody sits down to eat on a full belly
  } else if (intent.a === 'go') {
    if (!knows(s, intent.place)) return `there is no place called ${intent.place}`;
    if (!canReach(s, intent.place)) return OVER;
  } else if ((intent.a === 'work' || intent.a === 'play') && Number.isFinite(intent.x) && !sameSide(intent, s.pos)) { return OVER;
  } else if (intent.a === 'explore') {
    if (!COMPASS[intent.dir]) return 'to set off somewhere you need a direction, such as north or south-west';
    if ((s.cooldowns.explore || 0) > t) return 'you only just came back from a long walk';
  } else if (intent.a === 'walk') {
    if (!Number.isFinite(intent.x) || !Number.isFinite(intent.z)) return 'you could not tell where that would be';
    if (!sameSide(intent, s.pos)) return OVER;
  } else if (intent.a === 'sleepout') {
    if (coldOf(s) >= 1) return 'you are shivering, and you would not sleep out here like this';
    if (s.needs.rest > 82) return 'you are not sleepy';
  } else if (intent.a === 'greet') {
    const v = callerAt(s, t);
    if (!v && !intent.idle && quillNear(s, t)) return (s.cooldowns['greet:quill'] || 0) > t ? 'you have already said hello to Quill, and he has gone back to what he was doing' : null;
    if (guestIn(s, t) && (!v || v.kind === 'hedgehog')) return 'Quill is in your burrow already, and the two of you have said hello';
    if (!v) return 'nobody is visiting right now, and Quill is not close by';
    // of his own accord he goes over once. If he means to go back to them a while later, he can (not to Quill, who comes to him)
    const left = (s.cooldowns[`greet:${v.id}`] || 0) - t; if (left > 0 && (intent.idle || v.kind === 'hedgehog' || left > 3 * HOUR - 15 * MIN)) return 'you have only just been to say hello to this visitor';
  } else if (intent.a === 'say' && /^\s*(?:oh[ ,]+|hello[ ,]+|hey[ ,]+)?quill(?:[,!:?]|\s*$)/i.test(intent.text || '') && !quillHere(s,t) && !quillNear(s,t)) {
    return 'Quill is not close enough to hear you right now';
  } else if (intent.a === 'touch') {
    const th = findThing(s, intent.thing);
    if (!th) return `there is nothing called "${String(intent.thing || '').slice(0, 30)}" to touch${thingsHere(s).length ? ` (things you can touch: ${thingsHere(s).map((x) => x.name || x.kind).slice(0, 8).join(', ')})` : ' (you have not made anything yet)'}`;
    if (!sameSide(th, s.pos)) return OVER;
    if (intent.pattern !== undefined && !playable(th)) return `${th.name || 'that'} makes no real sound to play a rhythm on (it only goes thud, or nothing)`;
  } else if (intent.a === 'wander' || intent.a === 'think') {
    if ((s.cooldowns[intent.a] || 0) > t) return intent.a === 'think' ? 'you have only just been sitting and thinking' : 'you are only just back from a wander';
  }
  if (['use', 'wander', 'think'].includes(intent.a)) { // walking somewhere is not repeating oneself
    const kind = intent.a === 'use' ? 'use:' + intent.place : intent.a;
    if (s.recent.slice(-6).filter((k) => k === kind).length >= 3) return `you have done ${kind} too often just now`;
  }
  return null;
}

function stepRates(s, seg) {
  const r = {};
  for (const n of NEEDS) r[n] = START_NEED / (NEED_HOURS[n] * HOUR);
  if (seg.k === 'walk') r.rest *= 2 * (seg.snowEffort || 1);
  if (seg.k === 'do' && seg.use === 'sleep') r.belly *= 0.2;
  // the weather only touches it when it is outside: rain suits a rain frog, cold and heat do not
  const w = weatherInfo(s.weather);
  const sheltered = seg.k === 'do' && (['sleep', 'nap', 'stay'].includes(seg.use) || (seg.use === 'readbook' && seg.place === 'burrow'));
  if (w && !sheltered) {
    if (w.wet) r.comfort *= 0.5;
    if (w.kind === 'storm' || w.cold) r.comfort *= 1.5;
    if (w.hot) r.comfort *= 1.6;
    if (w.cold) r.rest *= 1.2;
  }
  return r;
}
function stepNeeds(s, act, a, b) {
  for (const seg of act.segs) {
    const x = Math.max(a, seg.start), y = Math.min(b, seg.end);
    if (y <= x) continue;
    const r = stepRates(s, seg);
    for (const n of NEEDS) s.needs[n] = Math.max(0, s.needs[n] - r[n] * (y - x));
    // eating, resting and the rest give their benefit as it happens, so the bars climb while he does it
    if (seg.k === 'do' && seg.restores) { const f = (y - x) / (seg.planned || 1); for (const n of NEEDS) if (seg.restores[n]) s.needs[n] = Math.min(100, s.needs[n] + seg.restores[n] * f); }
  }
}

// ---------- the ground he walks on ----------
// Where he goes often the grass wears thin, then bare, and it is easier going. Where he no longer goes it grows over again.
// Kept in his state as squares a step wide, with how worn each was at `at`: { at, c: { "x,z": 0..1 } }. Older states have none, and that is ground nobody has walked.
export const PATHS = { cell: 1, most: 512, half: 7 * DAY, tread: 0.08, least: 0.02 };
const wornCell = (p) => `${Math.floor(p.x / PATHS.cell)},${Math.floor(p.z / PATHS.cell)}`;
const growsBack = (s, t) => (s.paths && t > s.paths.at ? Math.pow(0.5, (t - s.paths.at) / PATHS.half) : 1);
export const wornAt = (s, p, t = s.t) => { const w = s && s.paths && s.paths.c && s.paths.c[wornCell(p)]; return w > 0 ? Math.min(1, w) * growsBack(s, t) : 0; };
// ground with something growing on it: not floors, water, bare sand, the path up the mountain or the black island
const wears = (p) => !ashore(p) && !inHome(p) && !inCafe(p, 0) && !inShed(p) && upPeak(p) <= 0 && lakeAt(p) > 1 && inland(p.x, p.z) > 1.2 && Math.hypot(p.x - WATER.x, p.z - WATER.z) > 3.6;
// Snow tracks are separate from grass wear. New snow fills them; summer paths
// do not magically remove a new blanket of snow.
export function snowDepthAt(s, p) {
  if (!s?.snowGround || !wears(p)) return 0;
  const deep = Math.max(0, Number(s.snowGround.deep)||0);
  if (deep < .012) return 0;
  return Math.max(0,deep - snowReliefAt(s,p));
}
export function snowReliefAt(s,p) {
  const k=wornCell(p), f=s?.snowGround?.fallen||0;
  const left=r=>Math.max(0,(r?.reduction||0)-Math.max(0,f-(r?.fallen||0)));
  return Math.max(left(s?.snowTracks?.[k]),left(s?.snowGround?.cleared?.[k]));
}
export function snowWalkingFactor(s, from, to) {
  if (!s?.snowGround?.deep) return 1;
  let depth=0; for(let i=0;i<=8;i++) depth += snowDepthAt(s,{x:from.x+(to.x-from.x)*i/8,z:from.z+(to.z-from.z)*i/8})/9;
  return 1+Math.min(.9,Math.max(0,depth-.02)*3.2);
}
export function treadSnow(s, cells) {
  if (!(s.snowGround?.deep >= .04)) { if(s.snowGround && s.snowGround.deep<.012) delete s.snowTracks; return; }
  const c={...(s.snowTracks||{})}, fallen=s.snowGround.fallen||0, deep=s.snowGround.deep;
  for (const k of cells) {
    const old=c[k], remaining=Math.max(0,(old?.reduction||0)-Math.max(0,fallen-(old?.fallen||0)));
    c[k]={fallen,reduction:Math.min(deep*.8,remaining+deep*.24),at:s.t};
  }
  s.snowTracks=Object.fromEntries(Object.entries(c).filter(([,r])=>r.reduction-Math.max(0,fallen-r.fallen)>.003).sort((a,b)=>b[1].at-a[1].at).slice(0,PATHS.most));
}

// what he has just walked, once it is done: each square he crossed on the way is trodden once more
function tread(s, act) {
  const on = new Set();
  for (const seg of act.segs) {
    if (seg.k !== 'walk' || seg.sail || !(seg.end <= s.t)) continue; const L = dist(seg.from, seg.to), n = Math.ceil(L / (PATHS.cell / 4)); if (L < 0.3) continue;
    for (let i = 0; i <= n; i++) { const p = { x: seg.from.x + (seg.to.x - seg.from.x) * i / n, z: seg.from.z + (seg.to.z - seg.from.z) * i / n }; if (wears(p)) on.add(wornCell(p)); }
  }
  treadSnow(s,on);
  if (!on.size) return; const g = growsBack(s, s.t), c = {}, r3 = (v) => Math.round(v * 1000) / 1000;
  for (const [k, w] of Object.entries((s.paths && s.paths.c) || {})) { const v = r3(Math.min(1, w) * g); if (v >= PATHS.least) c[k] = v; }
  for (const k of on) c[k] = r3(Math.min(1, (c[k] || 0) + PATHS.tread));
  const l = Object.entries(c); if (l.length > PATHS.most) { l.sort((a, b) => b[1] - a[1] || (on.has(b[0]) ? 1 : 0) - (on.has(a[0]) ? 1 : 0) || (a[0] < b[0] ? -1 : 1)); l.length = PATHS.most; }
  s.paths = { at: s.t, c: Object.fromEntries(l) };
}

function walkSeg(from, to, start, s = null) {
  // out past the ground he has worn flat it is rough going: thick grass, roots, stones
  let rough = 0; for (let i = 0; i <= 8; i++) { const p = { x: from.x + (to.x - from.x) * i / 8, z: from.z + (to.z - from.z) * i / 8 }; if (Math.hypot(p.x, p.z) > 15.5 * K) rough += (1 - wornAt(s, p, start)) / 9; } // (and as much easier as it is worn)
  if (ashore(from)) rough = 0.35; // black rock and loose sand: slow, but nowhere is it far
  const steep = Math.min(1, Math.abs(upPeak(from) - upPeak(to)) * PEAK.h / (dist(from, to) || 1)); // and up or down the mountain it is slower again
  const snowEffort = snowWalkingFactor(s,from,to), bogEffort = marshWalkFactor(s?.marshState,from,to);
  const ms = Math.max(1000, (dist(from, to) / (SPEED * SLOW)) * 1000 * (1 + 1.6 * rough + 3 * steep) * Math.max(snowEffort,bogEffort));
  return { k: 'walk', start, end: start + ms, from: { ...from }, to: { ...to }, ...(snowEffort>1?{snowEffort}: {}), ...(bogEffort>1.08?{bogEffort}: {}) };
}

// going to the internet cafe is going to use it: he does not have to say "use" for the screen to be of any use to him,
// however lately he was last there: the screen does not need a rest
function cafeReady(s, place = 'cafe') {
  const id = firstUse(place), u = useOf(place, id);
  return !!u && (!u.requires || s.abilities.includes(u.requires));
}

// does the straight walk a -> b cross the cafe's walls (a box a little bigger than the building)?
function crossesCafe(a, b, pad = 0.55) {
  const A = CAFE.local(a), B = CAFE.local(b), hx = CAFE.hw + pad, hz = CAFE.hd + pad;
  let t0 = 0, t1 = 1;
  for (const [p, d, h] of [[A.x, B.x - A.x, hx], [A.z, B.z - A.z, hz]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) return false; continue; }
    let u = (-h - p) / d, v = (h - p) / d; if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
  }
  return true;
}
// walk round the outside of the building instead of through it (round one corner, or two when it is the far side)
function detour(a, b) {
  if (!crossesCafe(a, b)) return [b];
  const cx = CAFE.hw + 1.15, cz = CAFE.hd + 0.95, cf = CAFE.hd + 2.9; // at the front he goes round the tables too
  const corners = [[-cx, -cz], [cx, -cz], [cx, cf], [-cx, cf]].map(([x, z]) => CAFE.w(x, z));
  const len = (pts) => pts.reduce((sum, p, i) => sum + (i ? dist(pts[i - 1], p) : 0), 0);
  let best = null;
  const tryPath = (mid) => {
    const pts = [a, ...mid, b];
    for (let i = 1; i < pts.length; i++) if (crossesCafe(pts[i - 1], pts[i], 0.3)) return;
    const l = len(pts); if (!best || l < best.l) best = { l, mid };
  };
  for (let i = 0; i < 4; i++) { tryPath([corners[i]]); tryPath([corners[i], corners[(i + 1) % 4]]); tryPath([corners[(i + 1) % 4], corners[i]]); }
  return best ? [...best.mid, b] : [b];
}
// what sitting still looks like depends on where he is: at the cafe screen he is reading it, not idling
function waitingAt(p) {
  if (p && inCafe(p) && dist(p, CAFE.pc) < 1.2) return 'reading what is on the cafe screen';
  if (p && inCafe(p) && dist(p, CAFE.nook) < 1.4) return 'sitting in the nook, thinking over what he read';
  return 'sitting quietly';
}
// The burrow is hollow and its walls are solid: he goes in and out by its mouth, and round it when it is in the way.
const HOME_WALL = HOME.r + 0.55, HOME_STAND = HOME.r + 0.88; // the turf is thick at the foot, and he is wide: he may brush past it, but where he stops he keeps the whole of himself out of it
const homeDoor = (r) => ({ x: HOME.x - HOME.ox * r, z: HOME.z - HOME.oz * r });
export const inHome = (p) => Math.hypot(p.x - HOME.x, p.z - HOME.z) < HOME.r - 0.05;
const atMouth = (p) => { const dx = p.x - HOME.x, dz = p.z - HOME.z, r = Math.hypot(dx, dz) || 1; return (dx * -HOME.ox + dz * -HOME.oz) / r > 0.93; };
// The shed is a box and the shrine and the radio are lumps: he walks round those too. Sizes are with room for his own round body.
const stands = (id, d) => { const p = PLACES[id], r = Math.hypot(p.x, p.z) || 1; return { x: p.x + (p.x / r) * d, z: p.z + (p.z / r) * d, ox: p.x / r, oz: p.z / r }; };
export const SHED = { ...stands('workshop', 2.1), hw: 2.35, hd: 2.05 };
const shedLocal = (p) => { const dx = p.x - SHED.x, dz = p.z - SHED.z; return { x: dx * SHED.oz - dz * SHED.ox, z: dx * SHED.ox + dz * SHED.oz }; };
const shedWorld = (x, z) => ({ x: SHED.x + x * SHED.oz + z * SHED.ox, z: SHED.z - x * SHED.ox + z * SHED.oz });
export const inShedAt = (x, z) => shedWorld(x, z); // a spot in it, from its middle: z goes to the back
export const outside = (p) => (inShed(p) ? { x: PLACES.workshop.x, z: PLACES.workshop.z } : p); // where he goes out to with something that belongs on the open ground
export const inShed = (p, pad = 0) => { const l = shedLocal(p); return Math.abs(l.x) < SHED.hw - pad && Math.abs(l.z) < SHED.hd - pad; };
function crossesShed(a, b) {
  const p = shedLocal(a), q = shedLocal(b); let t0 = 0, t1 = 1;
  for (const [s, d, h] of [[p.x, q.x - p.x, SHED.hw - 0.02], [p.z, q.z - p.z, SHED.hd - 0.02]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(s) >= h) return false; continue; } const u = (-h - s) / d, v = (h - s) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
  return t1 - t0 > 1e-4;
}
function roundShed(a, b) {
  if (!crossesShed(a, b)) return [b];
  const w = SHED.hw + 0.1, d = SHED.hd + 0.1, C = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => shedWorld(x, z)), len = (l) => l.reduce((n, p, i) => n + (i ? dist(l[i - 1], p) : 0), 0);
  let best = null;
  for (let i = 0; i < 4; i++) for (const mid of [[C[i]], [C[i], C[(i + 1) % 4]], [C[(i + 1) % 4], C[i]]]) { const l = [a, ...mid, b]; if (l.some((p, k) => k && crossesShed(l[k - 1], p))) continue; const n = len(l); if (!best || n < best.n) best = { n, mid }; }
  return best ? [...best.mid, b] : [b];
}
// some places are a thing, and he stands beside it to use it: at the long side of the old log, and on the near side of the berry bush
// in the workshop he stands on its floor, at the bench, under the roof. The one way in and out is the open front
export const BENCH = shedWorld(-0.1, -0.62);
const SHED_MOUTH = shedWorld(0, -2.35);
export const inBay = (p) => { const l = shedLocal(p); return Math.abs(l.x) < 0.95 && l.z > -SHED.hd && l.z < 0.2; };
export const atBench = (p) => dist(p, BENCH) < 0.5;
const BESIDE = { log: wide(12.84, -1.46), berrybush: wide(8.84, 5.05), workshop: BENCH };
const FACES = { workshop: shedWorld(-0.1, 1) }; // what he is turned to there, where it is not the middle of the place
const BLOCK = Object.fromEntries(['shrine', 'mailbox'].map((id) => [id, stands(id, 0.9)])); // what stands there is a little way behind the spot he uses it from
// what he is turned to while he does something: what he has walked up to, and not the way he happened to come
const turnedTo = (seg) => seg.face || (BESIDE[seg.place] && dist(seg.at, BESIDE[seg.place]) < 0.4 ? FACES[seg.place] || PLACES[seg.place] : atBench(seg.at) ? FACES.workshop : Object.keys(BLOCK).filter((id) => dist(seg.at, PLACES[id]) < 0.4).map((id) => (seg.use === 'work' ? { x: 2 * PLACES[id].x - BLOCK[id].x, z: 2 * PLACES[id].z - BLOCK[id].z } : BLOCK[id]))[0] || null); // at work on something of his own he has his back to it, and room for his hands
const TOP = { hill: wide(10.85, 1.81) }; // looking out from the hill is done from the top of it
export const standAt = (place) => BESIDE[place] || TOP[place] || PLACES[place];
const LUMPS = [{ x: PLACES.log.x, z: PLACES.log.z, r: 1.42 }, { x: PLACES.berrybush.x, z: PLACES.berrybush.z, r: 1.5 }, { ...stands('shrine', 0.9), r: 0.86 }, { ...stands('radio', 0.9), r: 0.86 }, { ...stands('mailbox', 0.9), r: 0.86 },
  ...[-1, 1].map((s) => ({ ...CAFE.w(s * 2.65, CAFE.hd + 1.33), r: 1.32, open: CAFE.w(s * 2.8, CAFE.hd + 3.15) }))]; // the last two are the tables and stools in front of the cafe
// walls he has put up himself: he goes round those too
let WALLS = [], MADE = []; // and round what he has made, unless that is what he is going to
export function setWalls(l0) { MADE = (l0 || []).filter((w) => Number.isFinite(w.x) && Number.isFinite(w.z) && w.r > 0); const l = (l0 || []).filter((w) => !w.r); WALLS = (l || []).filter((w) => Number.isFinite(w.x) && Number.isFinite(w.z)).map((w) => ({ x: w.x, z: w.z, c: Math.cos(w.yaw || 0), s: Math.sin(w.yaw || 0), h: w.h || 1.7 })); }
const alongWall = (w, p) => { const dx = p.x - w.x, dz = p.z - w.z; return { u: dx * w.c - dz * w.s, v: dx * w.s + dz * w.c }; }, offWall = (w, u, v) => ({ x: w.x + u * w.c + v * w.s, z: w.z - u * w.s + v * w.c });
function roundWall(w, a, b) {
  const A = alongWall(w, a), B = alongWall(w, b), e = w.h + 0.6; if ((A.v > 0) === (B.v > 0)) return [b]; const k = A.v / (A.v - B.v), u = A.u + (B.u - A.u) * k; if (Math.abs(u) >= e - 0.05) return [b];
  const len = (q) => Math.hypot(q - A.u, A.v) + Math.hypot(q - B.u, B.v); return [offWall(w, len(e) < len(-e) ? e : -e, 0), b];
}
function roundLump(c, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (L * L))), nx = a.x + dx * u - c.x, nz = a.z + dz * u - c.z, n = Math.hypot(nx, nz);
  if (n >= c.r - 0.01 || u <= 0 || u >= 1) return [b];
  if (c.open && dist(a, c.open) > 0.3 && dist(b, c.open) > 0.3 && CAFE.local({ x: c.x + nx, z: c.z + nz }).z < CAFE.hd + 1.5) return [c.open, b]; // the side away from the cafe wall: he does not fit between
  const k = (c.r + 0.45) / (n || 1), via = n > 0.02 ? { x: c.x + nx * k, z: c.z + nz * k } : { x: c.x - (dz / L) * (c.r + 0.45), z: c.z + (dx / L) * (c.r + 0.45) };
  return [via, b];
}
// a spot he can really stand on: anything inside a wall is moved out to its nearest side
// (moving out of one thing can put him in the next, so it is looked at until he stands clear of them all)
// (bench: it is he who goes there, and may stand on the floor of the workshop. Nobody else is sent in)
export function clearSpot(p, bench = false) { let q = p; for (let i = 0; i < 4; i++) { const n = clearOnce(q, bench); if (n === q || Math.hypot(n.x - q.x, n.z - q.z) < 0.02) return n; q = n; } return q; }
// where to stand to work at a thing that lies somewhere: a step short of it on the side he comes from. What is in the workshop he works at from the bench
export function reachFor(t, from) {
  if (inShed(t)) return { x: BENCH.x, z: BENCH.z };
  const a = inHome(t) ? HOME : from, d = Math.hypot(a.x - t.x, a.z - t.z), k = d < 0.3 ? 0 : Math.min(0.85, d), r2 = (v) => Math.round(v * 100) / 100, q = clearSpot({ x: t.x + (d ? ((a.x - t.x) / d) * k : 0), z: t.z + (d ? ((a.z - t.z) / d) * k : 0) });
  return { x: r2(q.x), z: r2(q.z) };
}
// the lake (terrain.js): 1 is the edge of it, and less is in the water. He wades in at the edge, but the middle is over his head and he does not go in there
const MEER = { x: -32.6, z: 15.9, rx: 6.6, rz: 4.6 }, lakeAt = (p) => Math.hypot((p.x - MEER.x) / MEER.rx, (p.z - MEER.z) / MEER.rz);
function clearOnce(p, bench) {
  if (steepAt(p)) { const w = PEAK_WAY[onWay(p).k], f = footOf(p); return dist(p, f) < dist(p, w) ? f : { x: w.x, z: w.z }; } // nobody stands on the steep of the mountain
  { const d = lakeAt(p); if (d < 0.86) { const k = d > 0.05 ? 0.98 / d : 0; return k ? { x: MEER.x + (p.x - MEER.x) * k, z: MEER.z + (p.z - MEER.z) * k } : { x: MEER.x + MEER.rx * 0.98, z: MEER.z }; } }
  if (inHome(p)) { const dx = p.x - HOME.x, dz = p.z - HOME.z, r = Math.hypot(dx, dz); return r > 1.75 && !atMouth(p) ? { x: HOME.x + (dx / r) * 1.75, z: HOME.z + (dz / r) * 1.75 } : p; } // indoors he stands clear of the earth wall
  if (p.x === PLACES.hill.x && p.z === PLACES.hill.z) return { ...TOP.hill }; // only when the hill is where he means to go: passing the foot of it is not going up it
  if (bench && atBench(p)) return p;
  for (const id in BESIDE) if ((bench || id !== 'workshop') && dist(p, PLACES[id]) < 0.4) return { ...BESIDE[id] }; // the middle of the log is not a place to stand
  { // in the cafe he keeps to the open floor, clear of the counter, the desk and the shelves, unless he is going to one of his own spots there; and nobody stands in its walls
    const l = CAFE.local(p), own = [CAFE.pc, CAFE.pcVia, CAFE.nook, CAFE.nookVia, CAFE.doorIn, CAFE.doorOut].some((q) => dist(p, q) < 0.3), W = CAFE.hw + 0.7, D = CAFE.hd + 0.7;
    if (own) return p;
    if (Math.abs(l.x) < CAFE.hw && Math.abs(l.z) < CAFE.hd) return CAFE.w(Math.max(-1.35, Math.min(1.0, l.x)), Math.max(-0.55, Math.min(1.25, l.z)));
    if (Math.abs(l.x) < W && Math.abs(l.z) < D) p = W - Math.abs(l.x) < D - Math.abs(l.z) ? CAFE.w(Math.sign(l.x || 1) * W, l.z) : CAFE.w(l.x, l.z > 0 && Math.abs(l.x) > 1.2 ? CAFE.hd + 2.95 : Math.sign(l.z || 1) * D); // in front, beyond the tables
  }
  let { x, z } = p;
  if (inShed(p)) { const l = shedLocal(p), ex = SHED.hw - Math.abs(l.x), ez = SHED.hd - Math.abs(l.z), q = ex < ez ? shedWorld(Math.sign(l.x || 1) * SHED.hw, l.z) : shedWorld(l.x, Math.sign(l.z || 1) * SHED.hd); x = q.x; z = q.z; }
  for (const c of [...LUMPS, { x: HOME.x, z: HOME.z, r: HOME_STAND }]) { const dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, dz) || 1; if (r < c.r && c.r === HOME_STAND && atMouth({ x, z })) ({ x, z } = homeDoor(HOME_STAND + 0.05)); else if (r < c.r) { x = c.x + (dx / r) * c.r; z = c.z + (dz / r) * c.r; } }
  for (const c of MADE) { const dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, dz) || 1; if (r < c.r && (r > c.r * 0.9 || (c.big && r > 0.3))) { x = c.x + (dx / r) * c.r; z = c.z + (dz / r) * c.r; } }
  for (const w of WALLS) { const q = alongWall(w, { x, z }); if (Math.abs(q.u) < w.h + 0.2 && Math.abs(q.v) < 0.75) ({ x, z } = offWall(w, q.u, q.v < 0 ? -0.75 : 0.75)); }
  return x === p.x && z === p.z ? p : { x, z };
}
function roundHome(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(1, ((HOME.x - a.x) * dx + (HOME.z - a.z) * dz) / (L * L)));
  if (Math.hypot(a.x + dx * u - HOME.x, a.z + dz * u - HOME.z) >= HOME_WALL - 0.05) return [b];
  const R1 = HOME_WALL + 0.35, a0 = Math.atan2(a.z - HOME.z, a.x - HOME.x), a1 = Math.atan2(b.z - HOME.z, b.x - HOME.x), turn = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), n = Math.ceil(Math.abs(turn) / 0.6), out = [];
  for (let i = 1; i < n; i++) { const t = a0 + (turn * i) / n; out.push({ x: HOME.x + Math.cos(t) * R1, z: HOME.z + Math.sin(t) * R1 }); }
  return [...out, b];
}
// among the things he has made: the shortest way with room for him, by the open spots round each of them
const passes = (c, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1e-9, u = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / L)); return Math.hypot(a.x + dx * u - c.x, a.z + dz * u - c.z) >= c.r - 0.01; };
const openWay = (a, b) => detour(a, b).length === 1 && roundShed(a, b).length === 1 && roundHome(a, b).length === 1 && WALLS.every((w) => roundWall(w, a, b).length === 1) && LUMPS.every((c) => roundLump(c, a, b).length === 1);
function amongMade(a, b) {
  const C = MADE.filter((c) => dist(c, a) >= c.r && dist(c, b) >= c.r); if (C.every((c) => passes(c, a, b))) return [b];
  const near = C.filter((c) => { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1e-9, u = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / L)); return Math.hypot(a.x + dx * u - c.x, a.z + dz * u - c.z) < c.r + 3; }), N = [a, b];
  for (const c of near) for (let k = 0; k < 10; k++) { const t = k / 10 * Math.PI * 2, p = { x: c.x + Math.cos(t) * (c.r + 0.12), z: c.z + Math.sin(t) * (c.r + 0.12) }; if (C.every((q) => dist(q, p) >= q.r + 0.02) && dist(clearSpot(p), p) < 0.02) N.push(p); }
  const D = N.map(() => Infinity), from = N.map(() => -1), done = N.map(() => false); D[0] = 0;
  for (;;) { let i = -1; for (let k = 0; k < N.length; k++) if (!done[k] && D[k] < Infinity && (i < 0 || D[k] + dist(N[k], b) < D[i] + dist(N[i], b))) i = k; if (i < 0) return [b]; if (i === 1) break; done[i] = true; for (let k = 1; k < N.length; k++) { if (done[k]) continue; const d = D[i] + dist(N[i], N[k]); if (d < D[k] && C.every((c) => passes(c, N[i], N[k])) && openWay(N[i], N[k])) { D[k] = d; from[k] = i; } } }
  const out = []; for (let i = 1; i > 0; i = from[i]) out.unshift({ x: N[i].x, z: N[i].z }); out[out.length - 1] = b; return out;
}
// What grows and lies about the island is in his way too (standing.js): the page will not let him walk through it. He looks for the shortest way between it all
// on a grid of the island. Leaves, the pond and the sea can be gone through at a pinch, and count as much further, so that there always is a way, also out of a thicket.
const GROWN = STANDING.map(([x, z, r]) => ({ x, z, r })), SLIM = 0.37, GROWN_SLIM = STANDING.map(([x, z, , own]) => ({ x, z, r: own + SLIM })), CELL = 0.2, SPAN = 2 * Math.ceil(LAND.r / CELL) + 1, // (the middle of it is the middle of the land)
  HALF = (SPAN - 1) / 2, SHUT = 255, STEEP = 254; // (STEEP: up the side of the mountain, which is worse than any way round)
const cellAt = (p) => { const f = (v) => Math.max(0, Math.min(SPAN - 1, Math.round(v / CELL) + HALF)); return f(p.z - LAND.z) * SPAN + f(p.x - LAND.x); }, spotOf = (i) => ({ x: LAND.x + ((i % SPAN) - HALF) * CELL, z: LAND.z + (Math.floor(i / SPAN) - HALF) * CELL });
let GROUND = null, GROUND_SLIM = null, REACH = null; // how hard each bit of it is to cross. It never changes, so it is worked out once, the first time he needs it
const shutHere = (p) => inHome(p) || Math.hypot(p.x - HOME.x, p.z - HOME.z) < HOME_WALL || crossesCafe(p, p) || inShed(p) || LUMPS.some((c) => dist(c, p) < c.r);
function ground() {
  if (GROUND) return GROUND; GROUND = new Uint8Array(SPAN * SPAN).fill(1);
  for (let i = 0; i < GROUND.length; i++) { const p = spotOf(i); const lake = lakeAt(p); if (inland(p.x, p.z) < 0 || coveWet(p.x,p.z) || Math.hypot(p.x - WATER.x, p.z - WATER.z) < 3.6 || lake < 1) GROUND[i] = 8; if(ravineHard(p.x,p.z)) GROUND[i]=75; if (lake < 0.8 || shutHere(p)) GROUND[i] = SHUT; if (steepAt(p)) GROUND[i] = STEEP; }
  GROUND_SLIM = GROUND.slice(); for (const c of GROWN) mark(GROUND, c, 14); for (const c of GROWN_SLIM) mark(GROUND_SLIM, c, SHUT); return GROUND;
}
// Quill is not half as wide as the frog (docs/quill.js: BODY), and goes between trunks that the frog has to go round. Where he can get to on foot: all that hangs together with the open ground by the log
function reach() {
  if (REACH) return REACH; ground(); REACH = new Uint8Array(SPAN * SPAN); const l = [cellAt(openSpot(BESIDE.log || PLACES.log))]; REACH[l[0]] = 1;
  while (l.length) { const i = l.pop(); for (const d of [1, -1, SPAN, -SPAN]) { const m = i + d; if (m >= 0 && m < REACH.length && !REACH[m] && GROUND_SLIM[m] < STEEP) { REACH[m] = 1; l.push(m); } } } return REACH;
}
// the nearest spot to p where he can stand, not in a trunk and not in a gap that nothing leads to
export function slimSpot(p) {
  if (offPeak(p) < PEAK_FOOT || steepAt(p)) p = footOf(p, 0.3); // Quill keeps to the foot of the mountain
  const good = (q) => reach()[cellAt(q)] === 1 && GROWN_SLIM.every((c) => (c.x - q.x) ** 2 + (c.z - q.z) ** 2 >= c.r * c.r);
  if (ashore(p) || inHome(p) || inCafe(p, 0) || inland(p.x, p.z) < 0 || good(p) || !GROWN_SLIM.some((c) => nearer(c, p, c.r + 0.3))) return p;
  const out = Math.max(13.9 * K, Math.hypot(p.x, p.z) + 0.5); // and from the hedge he is not sent out to the far side of it
  for (let r = 0.1; r < 4; r += 0.1) for (let k = 0; k < 24; k++) { const q = { x: p.x + Math.cos(k * 0.2618) * r, z: p.z + Math.sin(k * 0.2618) * r }; if (Math.hypot(q.x, q.z) <= out && good(q)) return q; } return p;
}
function mark(g, c, v) { const n = Math.ceil(c.r / CELL), m = cellAt(c); for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) { const i = m + j * SPAN + k; if (i >= 0 && i < g.length && g[i] < v && g[i] !== STEEP && nearer(spotOf(i), c, c.r)) g[i] = v; } }
// does the straight way from a to b keep clear of every one of these? Asked very often, so it is plain sums (the same as in `passes`)
function allPass(list, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1e-9;
  for (let i = 0; i < list.length; i++) { const c = list[i], ox = c.x - a.x, oz = c.z - a.z; let u = (ox * dx + oz * dz) / L; u = u < 0 ? 0 : u > 1 ? 1 : u; const x = dx * u - ox, z = dz * u - oz, r = c.r - 0.01; if (x * x + z * z < r * r) return false; }
  return true;
}
// the straight way over the mountain is no way at all, unless it keeps to the path
function besidePeak(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1e-9, u = Math.max(0, Math.min(1, ((PEAK.x - a.x) * dx + (PEAK.z - a.z) * dz) / L)); if (offPeak({ x: a.x + dx * u, z: a.z + dz * u }) >= 11.3) return true;
  const n = Math.ceil(Math.sqrt(L) / 0.15); for (let i = 1; i < n; i++) if (steepAt({ x: a.x + dx * i / n, z: a.z + dz * i / n })) return false; return true;
}
function amongThings(a, b, also = [], slim = false, marsh = null) {
  const grew = slim ? GROWN_SLIM.map((c) => { const d = dist(c, a); return d < c.r ? { ...c, r: Math.max(0, d - 0.01) } : c; }) : GROWN; // he may set out from right up against a trunk
  const made = [...MADE, ...also].filter((c) => dist(c, a) >= c.r && dist(c, b) >= c.r), all = [...made, ...grew], clear = (p, q) => allPass(all, p, q);
  if (clear(a, b) && openWay(a, b) && besidePeak(a, b) && !coveCrosses(a,b) && !ravineCrosses(a,b) && !marshCrosses(a,b,marsh)) return [b];
  const g = (ground(), slim ? GROUND_SLIM : GROUND).slice(), s = cellAt(a), e = cellAt(b); for (const c of made) mark(g, c, SHUT);
  if(marsh && ((Number(marsh.ground)||0)>=.55 || (Number(marsh.flood)||0)>=.15)){
    // Only update cells in the marsh; leave permanent obstacles and the
    // cached island grid untouched. Deep bog is expensive, never forbidden.
    const centre=cellAt(MARSH_CENTRE), radius=Math.ceil(7.4/CELL), cx=centre%SPAN, cz=Math.floor(centre/SPAN);
    for(let z=Math.max(0,cz-radius);z<=Math.min(SPAN-1,cz+radius);z++) for(let x=Math.max(0,cx-radius);x<=Math.min(SPAN-1,cx+radius);x++){
      const i=z*SPAN+x;if(g[i]>=STEEP)continue;const p=spotOf(i), bog=marshBogAt(p.x,p.z,marsh);
      if(bog>.48)g[i]=Math.min(STEEP-1,g[i]+Math.round(1+12*((bog-.48)/.52)**2));
    }
  }
  for (const w of WALLS) { const n = Math.ceil((w.h + 1) / CELL), m = cellAt(w); for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) { const i = m + j * SPAN + k; if (i < 0 || i >= g.length) continue; const q = alongWall(w, spotOf(i)); if (Math.abs(q.u) < w.h + 0.5 && Math.abs(q.v) < 0.3) g[i] = SHUT; } }
  const D = new Float32Array(g.length).fill(Infinity), from = new Int32Array(g.length).fill(-1), done = new Uint8Array(g.length), ex = e % SPAN, ez = Math.floor(e / SPAN), F = [], I = []; // F and I: a heap, soonest there first
  const push = (i, f) => { let k = F.length; F.push(f); I.push(i); while (k) { const u = (k - 1) >> 1; if (F[u] <= f) break; F[k] = F[u]; I[k] = I[u]; k = u; } F[k] = f; I[k] = i; };
  const pop = () => { const top = I[0], f = F.pop(), i = I.pop(), n = F.length; if (n) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && F[c + 1] < F[c]) c++; if (F[c] >= f) break; F[k] = F[c]; I[k] = I[c]; k = c; } F[k] = f; I[k] = i; } return top; };
  D[s] = 0; push(s, 0);
  while (F.length) {
    const i = pop(); if (i === e) break; if (done[i]) continue; done[i] = 1; const x = i % SPAN, z = (i - x) / SPAN;
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const nx = x + k, nz = z + j; if ((!j && !k) || nx < 0 || nz < 0 || nx >= SPAN || nz >= SPAN) continue; const m = nz * SPAN + nx; if (done[m]) continue;
      const d = D[i] + (j && k ? 1.4142 : 1) * (g[m] === SHUT ? 100 : g[m] === STEEP ? 5000 : g[m]); if (d < D[m] - 1e-4) { const u = Math.abs(nx - ex), v = Math.abs(nz - ez); D[m] = d; from[m] = i; push(m, d + Math.max(u, v) + 0.4142 * Math.min(u, v)); }
    }
  }
  if (from[e] < 0) return [b];
  // and then pulled tight: from each spot straight to the furthest one that can be reached without brushing anything
  const line = [b]; for (let i = from[e]; i !== s && i >= 0; i = from[i]) line.unshift(spotOf(i)); line.unshift(a);
  // (only what lies near the way is looked at, and it goes on from each spot for as long as the straight line holds)
  const hard = line.map((p, n) => n > 0 && n < line.length - 1 && g[cellAt(p)] >= 8), out = [];
  const beside = all.filter((c) => line.some((p, n) => n % 4 === 0 && nearer(c, p, c.r + 3))), sees = (p, q) => allPass(beside, p, q) && allPass(all, p, q) && openWay(p, q) && besidePeak(p, q) && !coveCrosses(p,q) && !ravineCrosses(p,q) && !marshCrosses(p,q,marsh);
  for (let i = 0; i < line.length - 1;) {
    let to = i + 1; for (let k = i + 2, miss = 0; k < line.length && miss < 12 && !hard[k - 1]; k++) if (sees(line[i], line[k])) { to = k; miss = 0; } else miss++;
    if (to === i + 1) while (to < line.length - 1 && hard[to] && dist(line[i], line[to]) < 0.8) to++;
    out.push(line[to]); i = to;
  }
  return out;
}
// when he is only going somewhere to be there, the nearest open ground to it will do, rather than the middle of a thicket
export function openSpot(p) {
  const good = (q) => !GROWN.some((c) => nearer(c, q, c.r)) && !MADE.some((c) => nearer(c, q, c.r)) && dist(clearSpot(q), q) < 0.02 && dist(clampIsland(q), q) < 0.02; if (ashore(p) || good(p)) return p;
  for (let r = 0.3; r < 5; r += 0.3) for (let k = 0; k < 16; k++) { const q = { x: p.x + Math.cos(k * 0.3927) * r, z: p.z + Math.sin(k * 0.3927) * r }; if (good(q)) return q; } return p;
}
// `also`: more round things to keep clear of, such as somebody who stands in the way. `slim`: for a body as narrow as Quill's
export function route(from, to, also = [], slim = false, marsh = null) {
  const l = plainRoute(from, to, slim), inside = (p) => inHome(p) || inCafe(p, 0) || inBay(p), out = []; let at = from;
  for (let i = 0; i < l.length; i++) {
    if (ashore(at) || inside(at) || inside(l[i])) { out.push(...(MADE.length && !inside(at) && !inside(l[i]) ? amongMade(at, l[i]) : [l[i]])); at = l[i]; continue; }
    while (i + 1 < l.length && !inside(l[i + 1])) i++; // out of doors it is all one walk, from door to door
    out.push(...amongThings(at, l[i], also, slim, marsh)); at = l[i];
  }
  return out;
}
function plainRoute(from, to, slim = false) {
  to = clearSpot(to, !slim);
  const inF = inHome(from), inT = inHome(to), outOf = inBay(from), into = atBench(to);
  if ((inF && inT) || (outOf && into)) return [to];
  const start = inF ? [homeDoor(1.5), homeDoor(3.2)] : outOf ? [SHED_MOUTH] : [], end = inT ? [homeDoor(3.2), homeDoor(1.5), to] : into ? [SHED_MOUTH, to] : [to];
  const goal = end[0], legs = []; let at = start.length ? start[start.length - 1] : from;
  let path = cafeRoute(at, goal);
  for (let pass = 0; pass < 5; pass++) { // going round one thing can put another in the way, so it is looked over again
    const next = []; let q = at, changed = false;
    for (const p of path) { let leg = [p]; for (const f of [(a, b) => (inCafe(a) || inCafe(b) ? [b] : detour(a, b)), roundShed, roundHome, ...WALLS.map((w) => (a, b) => roundWall(w, a, b)), ...LUMPS.map((c) => (a, b) => roundLump(c, a, b))]) { const l2 = []; let w = q; for (const r of leg) { l2.push(...f(w, r)); w = r; } if (l2.length !== leg.length) changed = true; leg = l2; } next.push(...leg); q = p; }
    path = next; if (!changed) break;
  }
  legs.push(...path);
  return [...((inF || outOf) && dist(from, start[0]) > 0.3 ? start : start.slice(1)), ...legs, ...end.slice(1)];
}
function cafeRoute(from, to) {
  const inF = inCafe(from), inT = inCafe(to);
  const via = dist(to, CAFE.pc) < 0.2 ? [CAFE.pcVia] : dist(to, CAFE.nook) < 0.2 ? [CAFE.nookVia] : [];
  const around = (pts) => { const out = []; let at = from; for (const p of pts) { if (!inCafe(at) && !inCafe(p)) out.push(...detour(at, p)); else out.push(p); at = p; } return out; };
  if (inT && !inF) return around([CAFE.doorOut, CAFE.doorIn, ...via, to]);
  if (inT && inF) return [...via, to];
  if (!inT && inF) return around([CAFE.doorIn, CAFE.doorOut, to]);
  return around([to]);
}

// a place to stand at a thing he has made: near enough to have his hands on it and not in it, with room for the whole of him, and nothing at his back
export function besideOf(th, from) {
  const gap = { own: 1.28, cairn: 1.2, bench: 1.25, hut: 1.9, build: 1.9, tower: 1.4 }[th.kind] || 0.95, a0 = Math.atan2(from.z - th.z, from.x - th.x); let best = null; if (inHome(th)) return { x: th.x + Math.cos(a0) * 0.85, z: th.z + Math.sin(a0) * 0.85 };
  for (let k = 0; k <= 24; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.262, p = { x: th.x + Math.cos(a) * gap, z: th.z + Math.sin(a) * gap }, l = CAFE.local(p), q = clearSpot(p), wall = Math.max(0, 1.05 - Math.max(Math.abs(l.x) - CAFE.hw, Math.abs(l.z) - CAFE.hd)), bad = dist(p, q) * 2 + wall * 2 + MADE.reduce((n, c) => n + (dist(c, th) < 0.2 ? 0 : Math.max(0, c.r - dist(c, p))), 0) + Math.max(0, Math.hypot(p.x - midOf(p).x, p.z - midOf(p).z) - midOf(p).r); if (bad < 0.03) return p; if (!best || bad + k * 0.01 < best.bad) best = { ...q, bad: bad + k * 0.01 }; }
  return { x: best.x, z: best.z };
}
// how long he stops on a long walk, in minutes, on new ground and on ground he knows; how far apart, and how far from the middle of home it begins
const HALT = { every: 6, fresh: 1.5, known: 0.4, from: 18 };
const GATHER_MS = 50_000;
function buildAct(s, intent, cap = Infinity) {
  const t = s.t;
  // Old queued plans may have classified any mention of leaves as bedding work
  // or any mention of rain as a visit to the mouth. Reclassify their own words.
  if (intent.a === 'stay' && ['bed', 'door'].includes(intent.what) && intent.said) intent = { ...intent, what: stayKind(intent.said) };
  if (intent.a === 'go' && (intent.place === 'cafe' || intent.place === 'nook') && cafeReady(s, intent.place)) intent = { ...intent, a: 'use' };
  // nobody walks all the way to the shrine or the mailbox and does not look at what is there
  // home, and not tired: he is in, and finds something quiet to do there
  if (intent.a === 'use' && intent.place === 'burrow' && s.needs.rest >= TIRED) intent = { ...intent, stay: quietChoice(s) };
  if (intent.a === 'go' && (intent.place === 'shrine' || (intent.place === 'mailbox' && !((s.cooldowns['mailbox:mail'] || 0) > s.t)))) intent = { ...intent, a: 'use' };
  const segs = [];
  let at = { ...s.pos };
  let cursor = t;
  let place = null;
  const walkTo = (to) => {
    if (dist(at, to) > 0.3) { const w = walkSeg(at, to, cursor, s); segs.push(w); cursor = w.end; at = { ...to }; }
  };
  // in and out of the cafe by its door, and up to the desk or the nook head on, so he never walks through a wall or backs into furniture
  // A long way out he does not go in one breath. Past the ground he lives on he stops now and then: for a good look round where he has not stood lately, for a breath where he has
  const addWalk = (to) => {
    if (dist(at, to) < 0.3 || !sameSide(at, to)) return; const line = route(at, to, s.heatZones || [], false, s.marshState); if (dist(at, to) < 10 || !farOut(to)) { for (const p of line) walkTo(p); return; }
    const L = line.reduce((n, p, i) => n + dist(i ? line[i - 1] : at, p), 0); let gone = 0, since = 0;
    for (const p of line) for (;;) {
      const d = dist(at, p), need = HALT.every - since; if (gone + need > L - 4 || need > d) { walkTo(p); gone += d; since += d; break; }
      const q = need >= d - 0.35 ? p : { x: at.x + (p.x - at.x) * need / d, z: at.z + (p.z - at.z) * need / d }, moved = dist(at, q); walkTo(q); gone += moved; since += moved;
      if (Math.hypot(at.x, at.z) > HALT.from) { const fresh = !trodLately(s, at); addDo({ ms: (fresh ? HALT.fresh : HALT.known) * MIN, extra: { use: 'look', halt: true, doing: fresh ? 'stopping to look at ground he does not know' : 'stopping for a breath on the way', restores: { curiosity: fresh ? 7 : 1 } } }); since = 0; } else since = Math.max(0, HALT.every - 1);
      if (q === p) break;
    }
  };
  // a stroll has nowhere it must get to, so of a few spots he takes the first with an easy way there: not round the back of the cafe or through a door for something three steps off
  const strollTo = (spots) => {
    let best = null;
    for (const to of spots) {
      if (inCafe(to, 0) || inHome(to)) continue; const d = dist(at, to), line = route(at, to, [], false, s.marshState), L = line.reduce((n, p, i) => n + dist(i ? line[i - 1] : at, p), 0), k = d < 0.8 ? 9 : L / d;
      if (!best || k < best.k) best = { to, k }; if (k < 1.3) break;
    }
    return best ? best.to : spots[0];
  };
  const addDo = (d) => { segs.push({ k: 'do', start: cursor, end: cursor + d.ms, at: { ...at }, planned: d.ms, ...d.extra }); cursor += d.ms; };

  // only swimming and working in the water happen out in the pond: to look round it, sit or think, he is on the bank
  const POOL = MERE, bank = () => { const d = dist(at, POOL); return onBank(d > 0.8 ? { x: POOL.x + (at.x - POOL.x) / d, z: POOL.z + (at.z - POOL.z) / d } : { ...POOL }); };
  if (['wait', 'think'].includes(intent.a) && dist(at, POOL) < 4) addWalk(bank());

  // sitting quietly does not tire him, and lying still rests him a little: nothing like a sleep. Looking on is only new the first time in a while
  if (intent.a === 'stay' || intent.stay) {
    const P = stayPlan(s, intent.stay || intent.what || 'sit', !!intent.idle, !!intent.put), ms = Math.min(20, Math.max(1, intent.minutes || P.minutes)) * MIN, k = ms / (STAY_MIN * MIN); place = 'burrow'; addWalk(P.at);
    addDo({ ms, extra: { use: P.read ? 'readbook' : 'stay', what: P.what, place, doing: P.doing, ...(P.hold ? { hold: P.hold } : {}), ...(P.face ? { face: P.face } : {}), ...(intent.text ? { text: intent.text } : {}), restores: P.read ? { comfort: 12, curiosity: 26, rest: 0.7 * k } : { comfort: ((s.indoors || {}).cramped ? 4 : 10) * k, rest: (P.what === 'lie' ? 2.5 : ['sit', 'warmfeet', 'think', 'door', 'watchin'].includes(P.what) ? 0.7 : 0) * k, ...(['sit', 'lie', 'warmfeet'].includes(P.what) || intent.idle || (s.cooldowns['burrow:in'] || 0) > s.t ? {} : { curiosity: 5 * k }) }, ...(intent.idle ? {} : { cooldownKey: 'burrow:in', cooldownMs: 25 * MIN }) } });
    s.stayed = P.what;
    if (['door', 'watchin'].includes(P.what)) s.weatherWatch = { at: s.t, kind: weatherWatchKind(s) };
  } else if (intent.a === 'use') {
    const useId = firstUse(intent.place);
    const u = useOf(intent.place, useId);
    place = intent.place;
    addWalk(standAt(place));
    const heap = place === 'antheap', bugs = useId === 'feed' ? (heap ? 'ants' : bugsAt(s, cursor)) : null;
    // in the shallows he eats what he catches, and no more than that
    const ice = iced(s, place) > 0;
    const pond = useId === 'forage' && !ice ? pondOdds(s) : null, caught = pond ? pondCount({ start: cursor, end: cursor + u.minutes * MIN, odds: pond }, s.seed) : null;
    let gives = caught ? { ...u.restores, belly: Math.round(5 + 34 * (caught.hits / Math.max(1, caught.tries))) } : u.restores;
    // and anywhere else he eats until he has had enough
    if (['soak', 'swim'].includes(useId) && !HOT.has(place) && coldOf(s) > 0) gives = { ...gives, comfort: Math.round((gives.comfort || 0) * 0.15) }; // cold water does a cold frog no good
    const bite = !caught && (u.restores.belly || 0) >= 18 ? Math.max(0.3, Math.min(1, (100 - s.needs.belly) / u.restores.belly)) : 1;
    if (ice) addDo({ ms: 4 * MIN, extra: { use: 'onice', place, doing: ON_ICE[place][1], restores: { curiosity: 6 }, cooldownKey: `ice:${place}`, cooldownMs: 60 * MIN } });
    else addDo({ ms: Math.round(u.minutes * MIN * bite), extra: { use: useId, place, doing: bugs && !heap ? `${u.doing}, ${BUGS[bugs].eat}` : u.doing, ...(bugs ? { bugs } : {}), ...(heap ? { roam: { x: PLACES.antheap.x, z: PLACES.antheap.z, face: Math.atan2(0.85, 0.99) } } : {}), restores: bite < 1 ? Object.fromEntries(Object.entries(gives).map(([k, v]) => [k, v * bite])) : gives, ...(pond ? { odds: pond } : {}), cooldownKey: `${place}:${useId}`, cooldownMs: u.cooldown * MIN } });
  } else if (intent.a === 'touch') {
    const th = findThing(s, intent.thing);
    const pat = intent.pattern !== undefined ? (cleanPattern(intent.pattern) || 'x.x.xx..') : null;
    const u = pat ? { use: 'tinker', doing: `playing a rhythm (${pat}) on`, minutes: 4, restores: { social: 12, curiosity: 14, comfort: 6 } } : usesOf(th);
    const dx = s.pos.x - th.x, dz = s.pos.z - th.z, dl = Math.hypot(dx, dz) || 1;
    addWalk(u.use === 'sitbench' && !u.stand ? { x: th.x + (dx / dl) * 0.85, z: th.z + (dz / dl) * 0.85 } : besideOf(th, s.pos));
    addDo({ ms: u.minutes * MIN, extra: { use: u.use, doing: `${th.state === 'wilting' && th.kind === 'plant' ? 'watering the wilting plant' : th.kind === 'own' && /\b(drum|tabor|whistle|flute|pipes?|panpipes?|rattle|shaker|maracas?|chimes?|bells?|gong|lyre|harp|zither|horn|xylophone|marimba|clappers?)\b/i.test(th.name || '') ? (th.bare ? 'tapping on it' : 'making music on it') : u.doing}${th.name && !u.named ? ' (' + th.name + ')' : ''}`, restores: u.restores, cooldownKey: `touch:${th.id}`, cooldownMs: THING_COOLDOWN, thing: th.id, ...(u.use === 'sitbench' ? {} : { face: { x: th.x, z: th.z } }), ...(pat ? { pattern: pat } : {}) } });
  } else if (intent.a === 'greet') {
    const v = callerAt(s, t), Q = v ? null : quillNear(s, t);
    if (Q) { const d = dist(at, Q) || 1; if (d > 2) addWalk(clampIsland({ x: Q.x + ((at.x - Q.x) / d) * 1.9, z: Q.z + ((at.z - Q.z) / d) * 1.9 })); addDo({ ms: 40_000, extra: { use: 'greet', hail: true, face: { x: Q.x, z: Q.z }, doing: 'saying hello to Quill', restores: { social: 8 }, cooldownKey: 'greet:quill', cooldownMs: HAIL_AGAIN } }); }
    else {
    const friend = v.kind === 'hedgehog', gap = friend || v.isle ? 1.9 : 1.4, dl = dist(at, v) || 1; // up to him from where he was, and not into him
    if (v.door && inHome(at)) addWalk(homeDoor(1.1)); // he is at the door: not out to him, only as far as the front of the room
    else addWalk(clampIsland(dl > 0.05 ? { x: v.x + ((at.x - v.x) / dl) * gap, z: v.z + ((at.z - v.z) / dl) * gap } : { x: v.x + gap, z: v.z }));
    addDo({ ms: (v.kind === 'beetle' ? 1.5 : 4) * MIN, extra: { use: 'greet', doing: friend ? 'chatting with the hedgehog' : v.kind === 'beetle' ? 'having a good look at a beetle' : v.isle ? 'with the round one with the pale brow' : `with a ${v.kind} that has come by`, restores: { social: friend ? 35 : companyOf(s, v.kind), curiosity: 10 }, cooldownKey: `greet:${v.id}`, cooldownMs: 3 * HOUR, visitor: v.id } });
    }
  } else if (intent.a === 'go') {
    place = intent.place;
    const fresh = PLACES[place].west && !trodLately(s, standAt(place)); addWalk(place === 'pond' ? bank() : standAt(place));
    if (fresh || !intent.gather) addDo({ ms: fresh || intent.for || intent.words ? 2 * MIN : 20000, /* (come for something, he stops long enough to think of it) */ extra: { ...(fresh ? { restores: { curiosity: 16 } } : {}), use: 'look', place, doing: 'having a look around at ' + PLACES[place].name } });
    if (intent.gather) addDo({ ms: GATHER_MS, extra: { use: 'gather', place, gather: String(intent.gather).slice(0, 60), doing: `gathering ${String(intent.gather).replace(/^(?:the|his|my)\s+/i, '')}`.slice(0, 70) } }); // he is seen to pick it up, and does not only walk there and back
  } else if (intent.a === 'walk') {
    // anywhere he can see: ground that he has not stood on lately holds him longer than ground he knows
    const to = openSpot(clampIsland({ x: intent.x, z: intent.z })), fresh = !trodLately(s, to); addWalk(to);
    addDo({ ms: (fresh ? 2 : 0.7) * MIN, extra: { use: 'look', doing: `having a look round${intent.by ? `, ${/^(between|behind|beyond|north|south|east|west|some|a little|where)/.test(intent.by) ? intent.by : `by ${intent.by}`}` : ''}`.slice(0, 90), ...(intent.face ? { face: { x: Number(intent.face.x) || 0, z: Number(intent.face.z) || 0 } } : {}), restores: { curiosity: fresh ? 9 : 2 } } });
  } else if (intent.a === 'work') {
    // up to something that stands somewhere, to work at it with his hands
    addWalk(clampIsland({ x: Number(intent.x) || 0, z: Number(intent.z) || 0 }));
    addDo({ ms: Math.min(12, Math.max(0.3, intent.minutes || 6)) * MIN, extra: { use: 'work', ...(intent.face ? { face: { x: Number(intent.face.x) || 0, z: Number(intent.face.z) || 0 } } : {}), ...(intent.hold ? { hold: String(intent.hold), act: intent.act || null } : {}), doing: String(intent.doing || 'working at something').slice(0, 60) } });
  } else if (intent.a === 'snack') {
    // a few mouthfuls of what he has come across
    const b = BUGS[intent.bugs] ? intent.bugs : 'beetles', q = { x: Number(intent.x) || 0, z: Number(intent.z) || 0 }; addWalk(clampIsland(q));
    addDo({ ms: 3 * MIN, extra: { use: 'feed', doing: `${BUGS[b].eat} by ${PLACES[intent.place] ? PLACES[intent.place].name : 'the path'}`, bugs: b, roam: q, restores: { belly: b === 'swarm' ? 26 : 14, curiosity: 6, comfort: 2 } } });
  } else if (intent.a === 'play') {
    // making music, where he is or beside the thing if it stands somewhere. What he plays goes along with the step, so that whoever looks on sees and hears the same
    if (Number.isFinite(intent.x)) addWalk(clampIsland({ x: intent.x, z: intent.z })); const P = intent.play || {};
    addDo({ ms: Math.min(6 * MIN, Math.max(20000, intent.ms || 90000)), extra: { use: 'play', play: P, doing: String(intent.doing || 'making music').slice(0, 90), restores: { comfort: 12, social: 10, curiosity: 12 }, ...(intent.face ? { face: intent.face } : {}) } });
  } else if (intent.a === 'explore') {
    // a long walk: out to where the ground he knows stops, a pause, then on
    const to = wayOut(intent.dir, at, s.found), r = Math.hypot(to.x, to.z), look = (min, doing) => addDo({ ms: min * MIN, extra: { use: 'look', doing, restores: { curiosity: 8 * min / 4 } } });
    if (dist(at, to) > 9 * K && !ashore(at) && !farOut(at)) { addWalk(openSpot({ x: to.x * 14.6 * K / r, z: to.z * 14.6 * K / r })); look(1, 'stopping to look at the ground ahead'); }
    addWalk(openSpot(clampIsland({ x: to.x + (rnd(s.seed, t, 61) - 0.5) * 2, z: to.z + (rnd(s.seed, t, 62) - 0.5) * 2 })));
    addDo({ ms: 4 * MIN, extra: { use: 'look', doing: 'having a slow look round, a long way from home', restores: { curiosity: 14 }, cooldownKey: 'explore', cooldownMs: 12 * MIN } });
    addDo({ ms: 15000, extra: { use: 'look', doing: 'looking back the way he came', cooldownKey: `stray:${intent.dir}`, cooldownMs: 6 * DAY } }); addDo({ ms: 10000, extra: { use: 'look', doing: 'looking back the way he came', cooldownKey: 'stray', cooldownMs: 5 * HOUR } });
  } else if (intent.a === 'sail') {
    // out on the water, on something that floats. `legs` is where the water takes him, and whether he is still on it or in the sea (worker/src/crossing.js decides)
    for (const l of (intent.legs || []).slice(0, 6)) { const to = { x: Number(l.x) || 0, z: Number(l.z) || 0 }, ms = Math.max(5000, (Number(l.minutes) || 1) * MIN); segs.push({ k: 'walk', start: cursor, end: cursor + ms, from: { ...at }, to, sail: l.swim ? 'swim' : 'raft', doing: String(l.doing || 'out on the water').slice(0, 80), ...(intent.craft && !l.swim ? { craft: String(intent.craft) } : {}) }); cursor += ms; at = to; }
    addDo({ ms: 2 * MIN, extra: { use: 'look', doing: String(intent.after || 'getting his breath back on the stones').slice(0, 80), restores: { curiosity: intent.over ? 30 : 8 } } });
  } else if (intent.a === 'wander') {
    // a real wander: off one way, a pause to look at something, then on another way. Not round and round the same spot
    const a = ACTIONS.wander, stops = 4, share = Object.fromEntries(Object.entries(a.restores).map(([k, v]) => [k, v / stops])); let way = rnd(s.seed, t, 7) * Math.PI * 2;
    for (let i = 0; i < stops; i++) {
      const rad = 2 + rnd(s.seed, t, 80 + i) * 3, home = !ashore(at) && Math.hypot(at.x, at.z) < 14 * K, c = home ? { x: 0, z: 0 } : midOf(at), edge = home ? 14 * K : LAND.r - 3, off = (p) => Math.hypot(p.x - c.x, p.z - c.z), r = off(at); let to = { x: at.x + Math.cos(way) * rad, z: at.z + Math.sin(way) * rad };
      if (off(to) > (c === ISLE ? 10 : edge) && off(to) > r) { way = Math.atan2(c.z - at.z, c.x - at.x) + (rnd(s.seed, t, 90 + i) - 0.5) * 1.6; to = { x: at.x + Math.cos(way) * rad, z: at.z + Math.sin(way) * rad }; } // he turns back before he is at the edge of things
      addWalk(strollTo([0, 0.7, -0.7, 1.4, -1.4, 2.3, -2.3].map((b) => (b ? { x: at.x + Math.cos(way + b) * rad, z: at.z + Math.sin(way + b) * rad } : to)).filter((p, k) => !k || off(p) <= Math.max(c === ISLE ? 10 : edge, r)).map((p) => openSpot(clampIsland(p)))));
      addDo({ ms: (a.minutes * MIN) / stops, extra: { use: 'wander', doing: a.doing, restores: share, ...(i === stops - 1 ? { cooldownKey: 'wander', cooldownMs: a.cooldown * MIN } : {}) } });
      way += (rnd(s.seed, t, 100 + i) - 0.5) * 2.4;
    }
  } else if (intent.a === 'amble') {
    // a short stroll to somewhere nearby, a pause to look about, then on to the next thing
    const ang = rnd(s.seed, t, 31) * Math.PI * 2;
    const rad = 2 + rnd(s.seed, t, 32) * 3.5;
    addWalk(strollTo([0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI].map((b) => openSpot(clampIsland({ x: at.x + Math.cos(ang + b) * rad, z: at.z + Math.sin(ang + b) * rad })))));
    addDo({ ms: (12 + rnd(s.seed, t, 33) * 22) * 1000, extra: { use: 'amble', doing: ACTIONS.amble.doing, restores: ACTIONS.amble.restores } });
  } else if (intent.a === 'think') {
    const a = ACTIONS.think;
    addDo({ ms: a.minutes * MIN, extra: { use: 'think', doing: a.doing, restores: a.restores, cooldownKey: 'think', cooldownMs: a.cooldown * MIN, text: intent.text || null } });
  } else if (intent.a === 'say') {
    // longer words stay up longer, so they can be read
    addDo({ ms: Math.min(16000, Math.max(6000, String(intent.text || '').length * 80)), extra: { use: 'say', doing: 'saying something', text: intent.text || '' } });
  } else {
    const m = Math.min(6, Math.max(1, intent.minutes || 3)); // while he sits he does not think of the next thing, so he never sits long
    addDo({ ms: m * MIN, extra: { use: 'wait', doing: intent.by === 'fire' ? 'sitting close to his fire' : waitingAt(at), ...(intent.face ? { face: intent.face } : {}) } });
  }

  // nothing runs into a sleep: cut the activity at the start of the next one
  for (const seg of segs) {
    if (intent.a === 'sail') break; // nobody nods off half way over
    if (seg.start >= cap) seg.dead = true;
    else if (seg.end > cap) seg.end = cap;
  }
  const live = segs.filter((g) => !g.dead);
  if (!live.length) live.push({ k: 'do', start: t, end: Math.min(cap, t + MIN), at: { ...s.pos }, planned: MIN, use: 'wait', doing: waitingAt(s.pos) });
  const last = live[live.length - 1];
  return { kind: intent.a, place, segs: live, start: t, end: last.end, intent };
}

// dry places that nobody built: under the leaning stone on the heath, and in among the roots of the old alder by the lake (terrain.js: LEANER, ALDER). Neither rain nor wind gets in there
export const SHELTERS = { heath: { x: PLACES.heath.x - 1.9, z: PLACES.heath.z - 1.4, under: 'under the leaning stone' }, lake: { x: PLACES.lake.x + 2.3, z: PLACES.lake.z - 1.9, under: 'among the roots of the old tree' }, peak: { x: Math.round((PEAK_WAY[117].x + (PEAK.x - PEAK_WAY[117].x) * 0.1) * 100) / 100, z: Math.round((PEAK_WAY[117].z + (PEAK.z - PEAK_WAY[117].z) * 0.1) * 100) / 100, under: 'under the rock that juts out over the path' } };
export const underRoof = (p) => Object.values(SHELTERS).find((q) => dist(p, q) < 1) || null;
// Out for the night, because he said so: he lies down where he is, and stays there till it is light. When he shivers, or is hungry, he gets up and goes home like anybody
const campNow = (s) => (s.camp && !inHome(s.camp) && s.t < s.camp.until && coldOf(s) < 1 && !ashore(s.pos) && s.needs.belly >= 15 ? s.camp : null);
function campHere(s) { if (inHome(s.pos)) { delete s.camp; return; } /* "sleep here", said at home, is his own bed and not the open air */ const t = s.t, roof = Object.values(SHELTERS).find((q) => dist(q, s.pos) < 7), p = roof || openSpot(clampIsland(s.pos)); let until = t + 40 * MIN; if (daylight(t) < 0.4 || daylight(t + 40 * MIN) < 0.4) for (until = t + 40 * MIN; until < t + 4 * HOUR && daylight(until) < 0.4;) until += 5 * MIN; s.camp = { x: r2(p.x), z: r2(p.z), at: t, until, ...(roof ? { under: roof.under } : {}) }; }
// the ground in squares of eight, and when he last stood on each
export const squareOf = (p) => `${Math.floor(p.x / 8)},${Math.floor(p.z / 8)}`;
export const trodLately = (s, p) => s.t - (((s.trod || {})[squareOf(p)]) || 0) < 4 * DAY;

function sleepAct(s) {
  const t = s.t, camp = campNow(s);
  const away = ashore(s.pos), home = camp ? { x: camp.x, z: camp.z } : !away ? PLACES.burrow : knows(s, 'hollow') ? PLACES.hollow : clampIsland(s.pos), bed = camp ? null : !away ? 'burrow' : knows(s, 'hollow') ? 'hollow' : null; // over the water there is no burrow: the dry hollow if he has found it, or else where he is
  const segs = [];
  let cursor = t;
  const at = { ...s.pos };
  if (dist(at, home) > 0.3) {
    let from = at;
    for (const p of route(at, home, [], false, s.marshState)) { if (dist(from, p) < 0.05) continue; const wk = walkSeg(from, p, cursor, s); segs.push(wk); cursor = wk.end; from = p; }
  }
  const ms = sleepFor(s.needs.rest);
  segs.push({ k: 'do', start: cursor, end: cursor + ms, at: { x: home.x, z: home.z }, planned: ms, use: 'sleep', ...(bed ? { place: bed } : {}), doing: bed === 'burrow' ? 'asleep in the burrow' : bed ? 'asleep in the hollow in the black rock' : camp ? (camp.under ? `asleep ${camp.under}` : 'asleep out in the open') : 'asleep in the open, tucked in against a rock', restores: { rest: 3 * (ms / MIN), comfort: camp && !camp.under ? 8 : 16 } });
  return { kind: 'sleep', place: bed, segs, start: t, end: cursor + ms, intent: { a: 'sleep' } };
}

// ---------- being in at home ----------
// Home is somewhere to be, and not only somewhere to sleep. He lies down for a nap when he is tired; in out of the cold and rested, he does one of the
// quiet things there are to do in there. What there is to do comes from what he really has (s.indoors, set by worker/src/quiet.js).
export const TIRED = 45, STAY_MIN = 8, STAY_COLD_MIN = 12;
// Bedding is a target of actual maintenance, not any mention of where he sits.
const BED_WORD = /\b(?:bed(?:ding)?|mat|leaves|fur|where i sleep|sleeping place)\b/i;
const BED_WORK = /(?:^|[,;]|\band\b)\s*(?:(?:to|then|just|gently|now|first)\s+)*(?:turn(?:ing)?|fluff(?:ing)?|shak(?:e|ing)|air(?:ing)?|drying|dry(?=\s+(?:out|the|my|this|that|some)\b)|spread(?:ing)?|smooth(?:ing)?|arrang(?:e|ing)|rearrang(?:e|ing)|adjust(?:ing)?|tuck(?:ing)?|tidy(?:ing)?)\s+(?:(?:over|out|up)\s+)?(?:\w+\s+){0,7}(?:bed(?:ding)?|mat|leaves|fur|sleeping place)\b/i;
const STAYS = [
  ['lie', /^(?:(?:to|just|quietly|now|first)\s+)*(?:lie|lying|lay down|rest(?:ing)?|curl(?:ing)? up|settle(?: down)?|settling down)\b/i],
  ['book', /^(?:(?:to|just|quietly|now|first|and|go(?:ing)? on|carry(?:ing)? on|keep|sit(?:ting)?(?: down)?|curl(?:ing)? up|settl(?:e|ing)(?: down)?) +)*(?:with (?:my|the|a) (?:\w+ )?book\b|read(?:ing)?\b(?! about))/i],
  ['pack', /\b(?:pack|sort\w*|tidy\w*|put\w* (?:\w+ ){0,3}away|go(?:ing)? (?:over|through) (?:my|his|the) things|my things|(?:his|her) things)\b/i],
  ['door', /\b(?:doors?|doorway|mouth|look(?:ing)? out|watch(?:ing)? (?:the |this )?(?:weather|rain|snow|wind|sky|clouds?|drips?|outside)|listen(?:ing)? (?:to|for) (?:the )?(?:rain|wind|storm|thunder|drips?))\b/i],
  ['think', /\b(?:think\w*|thought|read|book|page|wonder\w*|remember\w*|turn\w* (?:it )?over|work out)\b/i],
];
const AT_DOOR = /\b(?:at|in|from|by|near) (?:the |my )?(?:burrow )?(?:mouth|door(?:way)?|entrance)\b/i;
const WARM_FEET = /\b(?:warm(?:ing)? (?:up|(?:my|his|the) (?:feet|toes|belly))|(?:keep|keeping|let|letting) (?:my|his) feet|(?:my|his) feet (?:warm|on)|stay(?:ing)? put)\b/i;
const LOOK_OUT = /\b(?:watch(?:ing)?|look(?:ing)? out|listen(?:ing)?)\b/i;
export function stayKind(text) {
  const t = String(text || '');
  if (STAYS[1][1].test(t) || /\b(?:and|to) read\b(?! about)/i.test(t)) return 'book';
  if (STAYS[0][1].test(t)) return 'lie';
  // Require an affirmative maintenance action; dry leaves by themselves are a place to rest.
  if (BED_WORK.test(t)) return 'bed';
  if (AT_DOOR.test(t)) return 'door';
  if (WARM_FEET.test(t) || BED_WORD.test(t) && /\b(?:sit(?:ting)?|rest(?:ing)?|keep(?:ing)?|stay(?:ing)?|feet|belly|on|under)\b/i.test(t)) {
    return LOOK_OUT.test(t) ? 'watchin' : WARM_FEET.test(t) ? 'warmfeet' : 'sit';
  }
  return (STAYS.slice(2).find(([, re]) => re.test(t)) || ['sit'])[0];
}
// Looking at the same weather twice in quick succession is less novel, but
// a change in the sky makes it interesting again. This is a preference, not a prohibition.
const weatherWatchKind = (s) => { const w = weatherInfo(s.weather); return w && snowing(w) ? 'snow' : w?.kind || 'unknown'; };
const watchedRecently = (s) => !!s.weatherWatch && s.weatherWatch.kind === weatherWatchKind(s) && s.t >= s.weatherWatch.at && s.t - s.weatherWatch.at < 30 * MIN;
const doorSpot = () => ({ x: HOME.x - HOME.ox * 1.45, z: HOME.z - HOME.oz * 1.45 }), bedSpot = () => ({ x: HOME.x - HOME.ox * 0.95, z: HOME.z - HOME.oz * 0.95 });
// he is sitting right in the mouth of the burrow, half out of it, and not further in
export const inMouth = (p) => inHome(p) && (HOME.x - p.x) * HOME.ox + (HOME.z - p.z) * HOME.oz > 1.2;
function doorDescription(s) {
  const w = weatherInfo(s.weather) || {};
  return `sitting in the mouth of the burrow, ${snowing(w) ? 'watching the snow' : w.wet ? 'watching the rain' : daylight(s.t) < 0.25 ? 'looking out at the dark' : 'looking out'}`;
}
export function stayPlan(s, what, idle = false, put = false) {
  const I = s.indoors || {}, chill = Number.isFinite(s.chill) ? s.chill : 70, G = guestIn(s, s.t);
  if (G && what === 'door') what = 'watchin'; // somebody is sitting there
  if (what === 'bed' && idle && I.damp === false) what = 'sit'; // an explicit bedding task is still real handwork
  if (what === 'pack' && !(I.pack || []).length && !put) what = 'sit';
  if (what === 'book' && !I.book) what = I.read ? 'think' : 'sit'; // there is no book in there with him, or his eyes are tired of print
  if (what === 'think' && idle && !I.read) what = 'sit';
  if (what === 'turn' && !I.lap || what === 'fiddle' && !I.fiddle) what = 'sit';
  const doing = { turn: I.lap && `turning ${I.lap.name} over in his hands`, fiddle: I.fiddle && I.fiddle.doing, book: `reading ${I.book} at home in the burrow`, pack: put ? 'putting his things away in the burrow' : 'looking over what he is carrying', bed: I.bed ? `turning over ${I.bed} where he sleeps` : 'smoothing the earth where he sleeps', think: I.read ? `sitting in the burrow, thinking over what he read in ${I.read}` : 'sitting in the burrow, thinking',
    door: doorDescription(s), watchin: 'sitting sheltered in the burrow, watching the mouth from inside', warmfeet: 'sitting quietly in the burrow, keeping his feet warm', sit: !idle && (s.queue || []).some((q) => q && !['stay', 'think', 'wait'].includes(q.a)) && chill < warmTo(s) ? 'sitting in the burrow, getting warm before he goes on' : 'sitting quietly in the burrow', lie: chill < warmTo(s) ? 'lying still at the back of the burrow, to get warm' : 'lying still at the back of the burrow, resting' }[what];
  return { what, doing, ...(what === 'turn' ? { hold: `lap:${I.lap.id}` } : what === 'fiddle' ? { hold: `fiddle:${I.fiddle.k}` } : {}), at: G ? { x: homeSpot('bed').x, z: homeSpot('bed').z } : what === 'door' ? doorSpot() : what === 'bed' ? bedSpot() : { x: HOME.x, z: HOME.z }, ...(what === 'book' ? { read: true } : {}), face: ['door', 'watchin'].includes(what) ? { x: HOME.x - HOME.ox * 8, z: HOME.z - HOME.oz * 8 } : G && ['sit', 'think', 'warmfeet'].includes(what) ? { x: G.x, z: G.z } : what === 'bed' ? homeSpot('bed') : null, minutes: what === 'book' ? 8 : ['turn', 'fiddle'].includes(what) ? 4 : ['door', 'watchin'].includes(what) && watchedRecently(s) ? 3 : idle ? 4 : put && (s.queue || []).length && chill >= CHILLED ? 3 : chill < warmTo(s) ? STAY_COLD_MIN : STAY_MIN };
}
// left to himself he takes one or another of them, and not the one he has just done
export function quietChoice(s) {
  const I = s.indoors || {}, all = ['door', 'door', 'sit', 'sit', ...((I.pack || []).length ? ['pack'] : []), ...(I.damp ? ['bed'] : []), ...(I.read ? ['think', 'think'] : []), ...(I.book ? ['book', 'book', 'book'] : []), ...(I.lap ? ['turn', 'turn', 'turn'] : []), ...(I.fiddle ? ['fiddle', 'fiddle'] : [])], cold = Number.isFinite(s.warmTo) && s.chill < s.warmTo, recent = watchedRecently(s);
  const some = all.filter((k) => k !== s.stayed && !((cold || recent) && k === 'door'));
  const productive = some.filter(k => ['book', 'turn', 'fiddle', 'think', 'pack', 'bed'].includes(k));
  const options = (cold || recent) && productive.length && s.needs.rest > 30 && rnd(s.seed, s.t, 72) < .75 ? productive : some;
  return options.length ? options[Math.floor(rnd(s.seed, s.t, 71) * options.length)] : 'sit';
}

// the weather nudges where it likes to be: out in the wet, in the burrow when it is cold
function weatherPull(s, useId) {
  const w = weatherInfo(s.weather);
  if (!w) return 0;
  if ((useId === 'soak' || useId === 'swim') && (w.wet || w.hot) && s.needs.comfort < 95) return (w.wet ? 8 : 6) + (useId === 'swim' && w.hot ? 3 : 0);
  if (useId === 'nap' && (w.cold || w.kind === 'storm') && s.needs.rest < 70) return 4; // in, and there he naps or not as he is tired
  return 0;
}

// Where to eat is not only how filling it is. What he has had over and over is less tempting, what he says he is tired of less still,
// and some days one thing just sounds better than another. Only when he is starving does he go for whatever fills him most.
export const isFood = (id) => (PLACES[id].uses[firstUse(id)].restores.belly || 0) >= 10;
function appetite(s, pid) {
  const fill = PLACES[pid].uses[firstUse(pid)].restores.belly || 0;
  if (s.needs.belly < 10) return fill;
  const had = (s.ate || []).filter((x) => x === pid).length, last = (s.ate || []).at(-1) === pid ? 4 : 0;
  return 10 + fill * 0.3 - had * 4 - last + (s.taste ? s.taste[pid] || 0 : 0) + rnd(s.seed, s.t, 300 + Object.keys(PLACES).indexOf(pid)) * 5;
}

// a chill on him and a cold day out: with nothing of his own in mind he stays in where it is warmer, or goes there, until it has gone off. Hunger comes first
// How warm is warm enough to go out again: more than usual on a bitter day, when it goes out of him in minutes (s.warmTo, set by worker/src/warmth.js)
const CHILLED = 46, WARMED = 52, warmTo = (s) => (Number.isFinite(s.warmTo) ? s.warmTo : WARMED);
function warmFirst(s) {
  const c = Number.isFinite(s.chill) ? s.chill : 70, home = inHome(s.pos);
  if (c >= (home ? warmTo(s) : CHILLED) || ashore(s.pos) || s.needs.belly < INSTINCT.belly || (c >= SHIVERS && (!s.weather || !(Number(s.weather.tempC) < 9))) || (s.fireAt && dist(s.pos, s.fireAt) < 5) || (c >= SHIVERS && inCafe(s.pos))) return null; // a little warmth in the cafe will do him, unless he is shivering
  if (home) return { a: 'stay', what: c < SHIVERS ? 'lie' : quietChoice(s), idle: true }; // shivering he only lies still
  return { a: 'work', x: HOME.x, z: HOME.z, minutes: 1.5, idle: true, doing: 'back in the burrow, out of the cold' };
}

// he has been in, or has slept, a little while ago: his feet do not take him back there for nothing. If he means to go home he always can
const inLately = (s) => ((s.cooldowns['burrow:in'] || 0) > s.t && s.needs.rest >= TIRED) || (s.cooldowns['burrow:nap'] || 0) > s.t;
const farDay = (s, dark) => !dark && daylight(s.t + 25 * MIN) > 0.5 && (Number.isFinite(s.chill) ? s.chill : 70) >= 55 && s.needs.social >= 60 && !callerAt(s, s.t);
// and up the mountain only when he can see the top of it, it is not blowing hard, and there is light enough left to come down by
const peakDay = (s, dark) => farDay(s, dark) && !topInCloud(s.weather) && (Number((s.weather || {}).windKmh) || 0) < 28 && daylight(s.t + 70 * MIN) > 0.5 && (Number.isFinite(s.chill) ? s.chill : 70) >= 62;
function autopilot(s) {
  const t = s.t, dark = daylight(t) < 0.25, inFirst = warmFirst(s); if (inFirst) return inFirst;
  const wx = weatherInfo(s.weather), exposed = coldOf(s) >= 1 || wx?.kind === 'storm' || Number(s.weather?.windKmh) >= 55;
  let best = null;
  for (const [pid, p] of Object.entries(PLACES)) {
    for (const uid of Object.keys(p.uses)) {
      const intent = { a: 'use', place: pid };
      if (refusal(s, intent) || (pid === 'burrow' && inLately(s)) || iced(s, pid)) continue;
      if (pid === 'peak' && !peakDay(s, dark)) continue;
      if (p.west && !farOut(s.pos) && !farDay(s, dark)) continue; // left to himself he does not set out on a long way late, or with a chill on him, or when he wants company or has it
      const u = p.uses[uid];
      let value = 0;
      for (const n of NEEDS) value += (n === 'belly' && isFood(pid) ? Math.max(4, appetite(s, pid) * 1.7) : u.restores[n] || 0) * Math.max(0, (75 - s.needs[n]) / 75);
      value -= dist(s.pos, p) * 0.15;
      value += weatherPull(s, uid);
      const water = ['soak', 'swim', 'forage', 'wade', 'dip'].includes(uid), spare = (Number.isFinite(s.chill) ? s.chill : 70) >= 58; if (water && !spare && s.weather && Number(s.weather.tempC) < 9 && s.needs.belly >= 22) continue; // bitter water, and little warmth to spare: left to himself he keeps out of it
      // A rain frog sees in the dark: food, tools, friends and sheltered work do not become less useful at night.
      // A scenic lookout is less informative, and exposed weather still makes optional outdoor visits less appealing.
      if (dark && uid === 'lookout') value -= 3;
      if (exposed && !['burrow', 'cafe', 'nook', 'hollow', 'workshop'].includes(pid) && !(isFood(pid) && s.needs.belly < 45)) value -= 9;
      if (!best || value > best.value) best = { value, intent };
    }
  }
  // a visitor is worth going to see, most of all when it is lonely
  const vis = callerAt(s, t);
  if (vis && !refusal(s, { a: 'greet', idle: true })) {
    const value = 8 + (vis.kind === 'hedgehog' ? 14 : bondWith(s, vis.kind) * 0.14) + 25 * Math.max(0, (75 - s.needs.social) / 75) - dist(s.pos, vis) * 0.15;
    if (value >= 6 && (!best || value > best.value)) best = { value, intent: { a: 'greet' } };
  }
  // things it has made are worth a visit too
  for (const th of thingsHere(s)) {
    if ((s.cooldowns[`touch:${th.id}`] || 0) > t || !sameSide(th, s.pos)) continue;
    const u = usesOf(th);
    let value = 1.5 + (th.state === 'wilting' ? 11 : 0);
    for (const n of NEEDS) value += (u.restores[n] || 0) * Math.max(0, (75 - s.needs[n]) / 75);
    value -= dist(s.pos, th) * 0.15 + (exposed && !inHome(th) && !inCafe(th) ? 9 : 0);
    if (value >= 6 && (!best || value > best.value)) best = { value, intent: { a: 'touch', thing: th.id } };
  }
  if (best && best.value >= 6) return best.intent;
  // A chosen camp is still his choice. Otherwise darkness alone is not a reason to take shelter.
  { const C = campNow(s); if (C) return { a: 'work', x: C.x, z: C.z, minutes: 4, idle: true, doing: dark ? 'lying low in the open, listening to the night' : 'sitting where he slept, waking up' }; }
  if (exposed && !(s.fireAt && dist(s.pos, s.fireAt) < 5)) {
    if (ashore(s.pos)) { const h = knows(s, 'hollow') ? PLACES.hollow : s.pos; return { a: 'work', x: h.x, z: h.z, minutes: 4, idle: true, doing: knows(s, 'hollow') ? 'sitting in the mouth of the hollow, out of the weather' : 'keeping low among the black rocks, out of the weather' }; }
    if (inCafe(s.pos) && coldOf(s) < 1) return { a: 'wait', minutes: 4, idle: true };
    if (!inHome(s.pos)) return { a: 'work', x: HOME.x, z: HOME.z, minutes: 1.5, idle: true, doing: 'back in the burrow, out of the weather' };
    return { a: 'stay', what: quietChoice(s), idle: true };
  }
  // nothing pressing, a whole day in front of him and nothing the matter with him: now and then his feet simply keep going, some way that they have not gone lately
  if (!ashore(s.pos) && daylight(t) > 0.55 && daylight(t + 20 * MIN) > 0.5 && NEEDS.every((n) => s.needs[n] >= 50) && !((s.cooldowns.stray || 0) > t) && !((s.cooldowns.explore || 0) > t) && !['storm', 'snow'].includes((weatherInfo(s.weather) || {}).kind) && (Number.isFinite(s.chill) ? s.chill : 70) >= 50 && rnd(s.seed, t, 11) < 0.16) {
    const here = octant(s.pos.x, s.pos.z), ways = Object.keys(COMPASS).filter((d) => !((s.cooldowns[`stray:${d}`] || 0) > t)); if (ways.length) return { a: 'explore', dir: ways.includes(here) && Math.hypot(s.pos.x, s.pos.z) > 5 ? here : ways[Math.floor(rnd(s.seed, t, 12) * ways.length)] };
  }
  // potter about. Mostly short strolls and visits, only now and then a proper sit.
  const r = rnd(s.seed, t, 1);
  if (r < 0.5) return { a: 'amble' };
  if (r < 0.72) {
    const ids = Object.keys(PLACES).filter((id) => canReach(s, id) && (!PLACES[id].west || farDay(s, dark)) && (id !== 'peak' || peakDay(s, dark)));
    const pick = ids[Math.floor(rnd(s.seed, t, 3) * ids.length)];
    return !pick || refusal(s, { a: 'go', place: pick }) ? { a: 'amble' } : { a: 'go', place: pick };
  }
  if (r < 0.92 && !refusal(s, { a: 'wander' })) return { a: 'wander' };
  return r < 0.96 ? { a: 'amble' } : { a: 'wait', minutes: 1 };
}

// When a need gets very low the body deals with it before carrying on with the plan, the way a real animal would.
const INSTINCT = { belly: 30, rest: 18, comfort: 25, curiosity: 20, social: 20 };
const FEELING = { belly: 'hungry', rest: 'worn out', comfort: 'uncomfortable', curiosity: 'bored', social: 'lonely' };

function instinct(s) {
  let worst = null;
  // An urgent need for food or rest comes before an automatic diversion for loneliness or restlessness.
  // While shivering and sheltering, do not let those automatic diversions undo the body's warm-up.
  // His own plans remain available; he can still choose to make, investigate or see someone.
  const sheltering = coldOf(s) >= 1 && (inHome(s.pos) || (s.queue || []).some((q) => q.warmup));
  for (const [need, limit] of Object.entries(INSTINCT)) {
    if (s.needs[need] >= limit || (sheltering && ['comfort', 'curiosity', 'social'].includes(need))) continue;
    let best = null;
    // somebody is here: that is where a lonely animal goes, before any letter box
    if (need === 'social') { const v = callerAt(s, s.t); if (v && v.kind !== 'beetle' && !refusal(s, { a: 'greet', idle: true })) best = { score: companyOf(s, v.kind), intent: { a: 'greet' } }; }
    if (!best)
    for (const [pid, p] of Object.entries(PLACES)) {
      const intent = { a: 'use', place: pid };
      if (refusal(s, intent) || (pid === 'burrow' && inLately(s)) || iced(s, pid)) continue;
      const gain = p.uses[firstUse(pid)].restores[need] || 0;
      if (gain < 10) continue;
      const score = need === 'belly' ? appetite(s, pid) - dist(s.pos, p) * ((Number.isFinite(s.chill) ? s.chill : 70) < CHILLED && s.needs.belly >= 10 ? 1.4 : 0.35) : /* with a chill on him, near is worth more */ gain - dist(s.pos, p) * 0.8;
      if (!best || score > best.score) best = { score, intent };
    }
    if (!best) continue;
    const deficit = (limit - s.needs[need]) / limit, priority = need === 'belly' || need === 'rest' ? 1 : 0;
    if (!worst || priority > worst.priority || (priority === worst.priority && deficit > worst.deficit)) worst = { deficit, priority, intent: best.intent, need };
  }
  return worst;
}

function takeIntent(s, events) {
  while (s.queue.length) {
    let intent = purposefulVisit(s.queue.shift());
    // Recheck a named friend at the moment of departure, not at the time the plan was written.
    // An independent reason to visit the old destination (e.g. a fire) remains his own.
    const search = intent.a === 'go' && !intent.gather && quillSearch(intent.for);
    const q = search && quillHere(s, s.t), dest = q && PLACES[intent.place];
    if (dest && dist(q, dest) > HAIL_NEAR) {
      const other = search.other, v = callerAt(s, s.t), greeting = { a: 'greet' };
      const canGreet = (v ? v.kind === 'hedgehog' && dist(v, s.pos) <= HAIL_NEAR : !!quillNear(s, s.t))
        && (coldOf(s) < 1 || dist(q, s.pos) <= 3)
        && !refusal(s, greeting);
      events.push({ t: s.t, kind: 'folk', label: 'noticed Quill nearby before setting out to find him', text: other ? 'Quill was already here; the other reason to go still stands.' : 'Quill was already here, so there was no need to seek him elsewhere.' });
      if (other) {
        intent = { ...intent, for: other };
        if (canGreet) { s.queue.unshift(intent); return greeting; }
      } else if (canGreet) return greeting;
      else continue;
    }
    const why = refusal(s, intent);
    if (!why) return intent;
    events.push({ t: s.t, kind: 'refused', text: why });
  }
  return null;
}

function startNext(s, events) {
  let act; if (s.camp && !campNow(s)) delete s.camp;
  if (sleepy(s)) act = sleepAct(s);
  else {
    let inst = instinct(s);
    // hungry, and he has already settled where to eat: he goes there, now, and his body does not choose another place for him
    if (inst && inst.need === 'belly') { const i = s.queue.findIndex((q) => q && q.a === 'use' && PLACES[q.place] && isFood(q.place) && !iced(s, q.place) && !refusal(s, q)); if (i >= 0) { s.queue.unshift(...s.queue.splice(i, 1)); inst = null; } }
    if (inst) events.push({ t: s.t, kind: 'instinct', text: `feeling ${FEELING[inst.need]}, so it went to ${inst.intent.a === 'greet' ? 'whoever had come by' : PLACES[inst.intent.place].name} before carrying on` });
    const intent = inst ? inst.intent : takeIntent(s, events) || autopilot(s);
    if (intent.a === 'sleepout') campHere(s);
    act = intent.a === 'sleepout' ? sleepAct(s) : buildAct(s, intent); if (inst || intent.why) act.why = inst ? inst.need : intent.why; // it was his body that sent him, and not his plan
    const kind = intent.a === 'use' ? 'use:' + intent.place : intent.a;
    if (['use', 'wander', 'think', 'go', 'greet', 'touch', 'explore'].includes(intent.a)) s.recent = [...s.recent, kind].slice(-8);
  }
  if (act.kind === 'use' && act.place && isFood(act.place) && act.segs.some(g => g.k === 'do' && (g.restores?.belly || 0) > 0)) s.ate = [...(s.ate || []), act.place].slice(-6);
  s.act = act;
  const doSeg = act.segs.find((g) => g.k === 'do');
  events.push({
    t: act.start,
    kind: act.kind,
    place: act.place || null,
    label: doSeg ? doSeg.doing : 'walking',
    ...(act.kind === 'use' && doSeg ? { use: doSeg.use } : {}),
    text: doSeg && doSeg.text ? doSeg.text : null,
    ...(act.kind==='say' && doSeg && inHome(doSeg.at) && s.qctx?.doing?.kind==='call' && !s.qctx.doing.left && s.t<s.qctx.doing.end ? {toQuill:s.qctx.doing.visit,sayEnds:doSeg.end} : {}),
  });
}

function finish(s, act) {
  tread(s, act);
  for (const seg of act.segs) {
    if (seg.k !== 'do') continue;
    const done = Math.min(1, Math.max(0, (seg.end - seg.start) / (seg.planned || 1)));
    if (seg.cooldownKey && done > 0) s.cooldowns[seg.cooldownKey] = seg.end + seg.cooldownMs;
    if (done > 0.5 && seg.use) practise(s, seg.use, done, seg.thing ? (s.things || []).find((x) => x && x.id === seg.thing) : null);
    if (seg.hold && done > 0.5 && seg.use === 'work') s.handled = [...(s.handled || []), seg.hold].slice(-16); // done to the end, and not broken off (worker/src/carryover.js)
    if (seg.halt && done > 0.5) s.trod = { ...(s.trod || {}), [squareOf(seg.at)]: seg.end };
    if (done > 0.5 && seg.thing) { s.tended = s.tended || {}; s.tended[seg.thing] = seg.end; }
  }
  const last = act.segs[act.segs.length - 1];
  s.pos = last.k === 'walk' ? { ...last.to } : { ...last.at };
  if (!ashore(s.pos)) s.trod = { ...(s.trod || {}), [squareOf(s.pos)]: s.t };
  const lastWalk = [...act.segs].reverse().find((g) => g.k === 'walk');
  if (lastWalk) s.yaw = Math.atan2(lastWalk.to.x - lastWalk.from.x, lastWalk.to.z - lastWalk.from.z);
  s.act = null;
}

// Bring the state forward to `now`. Returns a new state and the things that happened on the way.
export function advance(state, now) {
  setWalls(state && state.walls);
  const s = structuredClone(state);
  applyNames(s);
  SLOW = Math.min(1, Math.max(0.3, Number(s.slow) || 1));
  const events = [];
  if (now - s.t > 3 * DAY) { s.t = now - 3 * DAY; s.act = null; }
  let guard = 0;
  while (s.t < now && guard++ < 4000) {
    if (!s.act) startNext(s, events);
    const act = s.act;
    const stop = Math.min(act.end, now);
    stepNeeds(s, act, s.t, stop);
    s.t = stop;
    if (stop >= act.end) finish(s, act);
    else break;
  }
  if (s.t < now) s.t = now;
  return { state: s, events };
}

// ---------- small movements and mannerisms ----------
// Nothing here changes the state. It is all worked out from the clock, so every viewer sees the same frog.

// how far it potters about while it waits, thinks, or has a look round (in island units)
const STROLL = { comb: 1.3, rootle: 1.1, wade: 1.6, wander: 0.7, look: 0.8, say: 0.3, amble: 1.0 }; // waiting and thinking are done sitting still
const GAIT = 0.38; // how often it stops and starts while pottering (radians per second)

// where it is, and which way it is heading, as it potters about around `seg.at`
function stroll(seg, now, seed) {
  const R = STROLL[seg.use];
  if (!R) return null;
  const dur = (seg.end - seg.start) / 1000;
  const t = Math.min((now - seg.start) / 1000, dur);
  const p1 = rnd(seed, seg.start, 41) * 6.283, p2 = rnd(seed, seg.start, 42) * 6.283;
  const at = (tt) => {
    // time runs in fits and starts: it stops, then goes, then stops
    const tau = 0.5 * tt - (0.5 / GAIT) * (Math.cos(GAIT * tt) - 1);
    const env = smooth(0, 5, tt) * (1 - smooth(dur - 5, dur, tt));
    return { x: Math.sin(tau * 0.42 + p1) * R * env, z: Math.cos(tau * 0.33 + p2) * R * env, tau };
  };
  const thing = turnedTo(seg), near = (q) => (thing ? { ...q, x: q.x * 0.3, z: q.z * 0.3 } : q); // busy with something in front of him, he keeps to it
  const o = near(at(t));
  const o2 = near(at(t + 0.4));
  const vx = (o2.x - o.x) / 0.4, vz = (o2.z - o.z) / 0.4;
  const speed = Math.hypot(vx, vz);
  // which way it faces comes from where the path is heading, even while it has paused
  const tau = o.tau;
  const dx = Math.cos(tau * 0.42 + p1) * 0.42 * R, dz = -Math.sin(tau * 0.33 + p2) * 0.33 * R;
  // walls and trees turn him aside, so where he ends up is worked out for now and for a moment later, and he looks the way he really goes
  const put = (q) => { let x = seg.at.x + q.x, z = seg.at.z + q.z;
  // pottering about beside the burrow he does not drift through its wall, nor out through it when he is inside
  { const hx = x - HOME.x, hz = z - HOME.z, r = Math.hypot(hx, hz) || 1, inside = inHome(seg.at); if (inside ? r > HOME.r - 0.9 : r < HOME_WALL && !atMouth({ x, z })) { const k = (inside ? HOME.r - 0.9 : HOME_WALL) / r; x = HOME.x + hx * k; z = HOME.z + hz * k; } }
  if (!inHome(seg.at) && !inCafe(seg.at, 0)) ({ x, z } = clearSpot({ x, z }, atBench(seg.at)));
    return { x, z }; };
  const { x, z } = put(o); if (thing) return { x, z, speed, yaw: Math.atan2(thing.x - x, thing.z - z) + Math.sin(tau * 0.5) * 0.25 };
  const n1 = put(o2), rx = (n1.x - x) / 0.4, rz = (n1.z - z) / 0.4, real = Math.hypot(rx, rz), w = Math.min(1, real / 0.06); // going, he faces along it, also on the way back to where he began; standing, the way he will go next
  return { x, z, speed: Math.min(speed, real), yaw: Math.atan2(dx / Math.hypot(dx, dz) * (1 - w) + rx / (real || 1) * w, dz / Math.hypot(dx, dz) * (1 - w) + rz / (real || 1) * w) };
}

// ---------- the bugs ----------
// Each sort lives where it would: flies, small beetles and in warm weather crickets in the long grass of the patch (only the beetles when it is wet, cold or dark), ants at
// their heap, woodlice and grubs under the bark of the old log, beetles in the leaves of the deep wood. A few more turn up now and then somewhere else, for an hour or so,
// one sort at a time, each in its own weather and hour. On a mild day when the rain has just stopped it is ants with wings.
export const BUGS = {
  flies: { eat: 'snapping at flies', here: 'flies', air: true }, ants: { eat: 'licking up a line of ants', here: 'a line of ants' }, beetles: { eat: 'crunching small beetles', here: 'small beetles' },
  crickets: { eat: 'going after small crickets', here: 'small crickets, which stop singing when you move' }, moths: { eat: 'catching moths', here: 'pale moths', air: true }, grubs: { eat: 'digging out fat white grubs', here: 'fat white grubs, just under the ground' },
  woodlice: { eat: 'turning up woodlice', here: 'woodlice, a whole crowd of them' }, worms: { eat: 'pulling up small worms', here: 'small worms, coming up out of the wet' }, specks: { eat: 'dabbing up tiny grey things that jump', here: 'tiny grey things that jump' },
  swarm: { eat: 'eating ants with wings', here: 'small things with wings, hundreds of them, going up out of the ground all at once', air: true },
};
export const SWARM_MS = 70 * MIN, BUG_TURN = 2 * HOUR, BUG_OUT = 4 * HOUR;
const bugAir = (s, t) => { const w = (s && s.weather) || {}; return { c: Number.isFinite(w.tempC) ? w.tempC : 12, wet: ['drizzle', 'rain', 'storm'].includes(w.kind), snow: w.kind === 'snow', light: daylight(t), dry: s && s.rainAt ? t - s.rainAt : Infinity }; };
export function bugsAt(s, t) {
  const o = bugAir(s, t); if (o.wet || o.snow || o.c < 3 || o.light < 0.35) return 'beetles';
  const l = o.c >= 11 ? ['flies', 'crickets', 'beetles', 'flies'] : ['flies', 'beetles']; return l[Math.floor(rnd((s && s.seed) || 1337, Math.floor(t / BUG_TURN) * BUG_TURN, 611) * l.length) % l.length];
}
let bugSpot = {}; // finding open ground takes a while, and this is asked for in every picture
const TURNS_UP = [
  ['moths', ['mailbox', 'shrine', 'berrybush', 'log'], (o) => o.light < 0.3 && !o.wet && !o.snow && o.c >= 3], ['grubs', ['hill', 'shrine'], (o) => o.c < 9],
  ['worms', ['hill', 'mailbox', 'berrybush'], (o) => o.wet && o.c >= 2], ['crickets', ['hill', 'berrybush', 'meadow'], (o) => !o.wet && o.light > 0.3 && o.c >= 11], ['specks', ['puddle', 'shrine'], (o) => o.c < 7],
];
// what has turned up somewhere just now, and where: { id, kind, place, x, z }, or null, which it is most of the time
export function bugsOut(s, t) {
  const o = bugAir(s, t), seed = (s && s.seed) || 1337, at = (kind, homes, key) => { const place = homes[Math.floor(rnd(seed, key, 616) * homes.length) % homes.length], p = PLACES[place], a = rnd(seed, key, 617) * 6.283; const id = `${kind}${key}`, mark = `${id}|${seed}|${MADE.length}`; if (bugSpot.mark !== mark) bugSpot = { mark, ...openSpot({ x: p.x + Math.cos(a) * 2.2, z: p.z + Math.sin(a) * 2.2 }) }; return { id, kind, place, x: bugSpot.x, z: bugSpot.z }; };
  if (!o.wet && !o.snow && o.c >= 8 && o.light > 0.3 && o.dry > 4 * MIN && o.dry < SWARM_MS) return at('swarm', ['antheap', 'bugpatch', 'hill'], s.rainAt);
  const k = Math.floor(t / BUG_OUT) * BUG_OUT, from = k + rnd(seed, k, 613) * 2 * HOUR; if (t < from || t > from + (45 + 60 * rnd(seed, k, 614)) * MIN) return null;
  const [kind, homes, when] = TURNS_UP[Math.floor(rnd(seed, k, 615) * TURNS_UP.length) % TURNS_UP.length]; return when(o) ? at(kind, homes, k) : null;
}
// ---------- the tide ----------
// The sea goes out and comes in again twice in every island day and a little later each time, and further when the moon and the sun pull together. All of it follows from the clock.
export const TIDE_MS = ISLAND_DAY * 0.5175, SPRING_MS = ISLAND_DAY * 14.77, POOLS_BARE = 0.15, WELL_OUT = -0.3;
export const tideAt = (t) => (0.8 + 0.2 * Math.cos((t / SPRING_MS) * 6.28319)) * Math.cos((t / TIDE_MS) * 6.28319); // 1 at the very top of it, -1 right out
export const tideNo = (t) => Math.floor(t / TIDE_MS); // from one high water to the next, with the low in the middle
export const goingOut = (t) => t / TIDE_MS - tideNo(t) < 0.5;
// what each low water has left in the hollow of the rock at the end of the pale sand. Never quite the same twice, and some of it hardly ever. by: which part of the day it is about in
const POOLS = 1; // as many as ROCK_POOLS in terrain.js
export const POOL_KINDS = { crab: { w: 5 }, shrimps: { w: 5 }, anemone: { w: 5 }, winkles: { w: 5 }, limpets: { w: 4 }, blenny: { w: 4 }, hermit: { w: 4 }, star: { w: 3 }, urchin: { w: 2 }, brittle: { w: 2, by: 'night' }, slug: { w: 1.2 }, pipefish: { w: 1 }, octopus: { w: 0.5, by: 'night' } };
export function poolsAt(s, t) {
  if (tideAt(t) > POOLS_BARE) return null; const seed = (s && s.seed) || 1337, n = tideNo(t), low = (n + 0.5) * TIDE_MS, dark = daylight(low) < 0.35, left = Object.entries(POOL_KINDS).map(([k, o]) => [k, o.by === 'night' ? (dark ? o.w * 2 : o.w * 0.3) : o.w]), out = [];
  for (let i = 0; i < POOLS; i++) { let r = rnd(seed, n * 60_000, 641 + i) * left.reduce((a, x) => a + x[1], 0); const at = Math.max(0, left.findIndex((x) => (r -= x[1]) <= 0)); out.push(left[at][0]); left.splice(at, 1); }
  return { n, in: out, until: Math.round(low + (Math.acos(Math.max(-1, Math.min(1, POOLS_BARE / -(0.8 + 0.2 * Math.cos((low / SPRING_MS) * 6.28319))))) / 6.28319) * TIDE_MS) };
}
// one that goes on the ground: slowly, and never far
export function crawlAt(i, ts, p = PLACES.bugpatch) { const a = ts * (0.045 + 0.008 * i) + i * 1.05, r = (0.75 + 0.35 * Math.sin(ts * 0.05 + i * 2.1) + 0.1 * i) * (p.k || 1); return { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }; }

// ---------- flies at the bug patch ----------
// Real flies buzz about above the patch. To eat it has to hunt one: stalk, snap its tongue, and sometimes miss.
export const FLIES = 6;
export const HUNT_MS = 14000;
export const STRIKE = { d: 0.8, y: 0.62 }; // where a fly it is about to catch hangs, in front of its mouth
export function flyAt(i, ts, p = PLACES.bugpatch) {
  const a = ts * (0.35 + 0.05 * i) + i * 1.9;
  const r = 0.9 + 0.5 * Math.sin(ts * 0.31 + i * 2.3) + 0.12 * i;
  return { x: p.x + Math.cos(a) * r, y: 0.8 + 0.4 * Math.sin(ts * 0.8 + i * 1.7) + 0.2 * Math.sin(ts * 2.1 + i), z: p.z + Math.sin(a * 1.15) * r };
}
// where the hunt is at `now` in a feeding segment: which fly, whether the snap lands, and the stage it is in
export function huntAt(seg, now, seed) {
  const el = now - seg.start;
  if (el < 0) return null;
  const k = Math.floor(el / HUNT_MS), u = (el - k * HUNT_MS) / HUNT_MS;
  const fly = Math.floor(dice(seed, k + Math.floor(seg.start / 1000), 31) * FLIES) % FLIES;
  const hit = dice(seed, k + Math.floor(seg.start / 1000), 32) < 0.68;
  const stage = u < 0.55 ? 'stalk' : u < 0.68 ? 'snap' : u < 0.9 ? (hit ? 'gulp' : 'miss') : 'rest';
  return { k, u, fly, hit, stage };
}

// ---------- the chase in the shallows ----------
// He rummages under the weed, whatever was hiding there bolts, and he goes after one of them. Sometimes he gets it and sometimes it is
// under the lily pads and gone. All of it follows from the clock, so everyone watching sees the same chase.
export const CHASE_MS = 24000;
const IN_WATER = 2.3, WATER = { ...MERE, r: 2.95 }; // the pond's middle, and how far out a tadpole will go (terrain.js)
const POND_MID = (() => { const p = PLACES.shallows, d = Math.hypot(WATER.x - p.x, WATER.z - p.z) || 1; return { x: p.x + ((WATER.x - p.x) / d) * 1.5, z: p.z + ((WATER.z - p.z) / d) * 1.5 }; })();
// how likely a pounce is to land: better with practice at hunting or water, better still with something of his own to catch them in
export function pondOdds(s) {
  const lv = (s.skills || []).filter((k) => relatesTo(k.name, ['hunt', 'catch', 'tadpole', 'beetle', 'pond', 'fish', 'forag', 'swim', 'net', 'trap'])).reduce((a, k) => Math.max(a, k.level || levelOf(k.xp || 0)), 0);
  return Math.min(0.85, 0.4 + lv * 0.05 + (s.gear ? 0.22 : 0));
}
const chaseKey = (seg, k) => k + Math.floor(seg.start / 1000);
// a fresh throw of the dice for each round (rounds next to each other must not come out alike)
function dice(seed, a, b) { let h = 2166136261 ^ (seed || 1); for (const x of [a, b, a >>> 7]) { h = Math.imul(h ^ (x & 0xffff), 16777619); h = Math.imul(h ^ (x >>> 16), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
export const chaseHit = (seg, k, seed) => dice(seed, chaseKey(seg, k), 61) < (seg.odds || 0.45);
export function pondCount(seg, seed) { const tries = Math.floor((seg.end - seg.start) / CHASE_MS); let hits = 0; for (let k = 0; k < tries; k++) if (chaseHit(seg, k, seed)) hits += 1; return { tries, hits }; }
// where he rummages in round k
function rummageSpot(seg, k, seed) { const a = dice(seed, chaseKey(seg, k), 62) * 6.283, r = 0.25 + dice(seed, chaseKey(seg, k), 63) * 0.55; return { x: POND_MID.x + Math.cos(a) * r, z: POND_MID.z + Math.sin(a) * r }; }
// where creature j of round k is, u through the round: hidden, then off in a zigzag. j = 0 is the one he is after.
export function critterAt(seg, k, j, u, seed, zig = 0.2) {
  const s = rummageSpot(seg, k, seed), key = chaseKey(seg, k) * 7 + j, a0 = dice(seed, key, 64) * 6.283, turn = (dice(seed, key, 65) - 0.5) * 3.2;
  const f = smooth(0.22, 0.7, u), far = (1.5 + dice(seed, key, 66) * 0.5) * f, a = a0 + turn * f;
  let x = s.x + Math.cos(a) * far + Math.cos(a + 1.571) * Math.sin(f * 15 + j) * zig * f * (1 - f * 0.6), z = s.z + Math.sin(a) * far + Math.sin(a + 1.571) * Math.sin(f * 15 + j) * zig * f * (1 - f * 0.6);
  const dx = x - WATER.x, dz = z - WATER.z, d = Math.hypot(dx, dz); if (d > WATER.r) { x = WATER.x + (dx / d) * WATER.r; z = WATER.z + (dz / d) * WATER.r; } // they keep to the water
  return { x, z, kind: dice(seed, key, 67) < 0.7 ? 'tadpole' : 'beetle', out: u > 0.215 };
}
export function chaseAt(seg, now, seed) {
  const el = now - seg.start; if (el < 0) return null;
  const n = Math.max(1, Math.floor((seg.end - seg.start) / CHASE_MS)), k = Math.min(n - 1, Math.floor(el / CHASE_MS)), u = Math.min(0.999, (el - k * CHASE_MS) / CHASE_MS), hit = chaseHit(seg, k, seed);
  const stage = u < 0.22 ? 'rummage' : u < 0.29 ? 'bolt' : u < 0.7 ? 'chase' : u < 0.76 ? 'pounce' : u < 0.9 ? (hit ? 'gulp' : 'miss') : 'wade';
  const spot = rummageSpot(seg, k, seed), at = (v) => {
    if (v < 0.29) return spot;
    const c = critterAt(seg, k, 0, Math.max(0.22, Math.min(v, 0.76) - 0.045), seed, 0.03), g = smooth(0.29, 0.4, v), x = spot.x + (c.x - spot.x) * g, z = spot.z + (c.z - spot.z) * g;
    if (v < 0.9) return { x, z };
    const nx = k + 1 < n ? rummageSpot(seg, k + 1, seed) : seg.at, w = smooth(0.9, 1, v); return { x: x + (nx.x - x) * w, z: z + (nx.z - z) * w };
  };
  const keep = (o) => { const dx = o.x - WATER.x, dz = o.z - WATER.z, d = Math.hypot(dx, dz); return d > IN_WATER ? { x: WATER.x + (dx / d) * IN_WATER, z: WATER.z + (dz / d) * IN_WATER } : o; }; // the whole of him stays in the water while he is after something in it
  const p = keep(at(u)), q = keep(at(Math.min(0.999, u + 0.012))), on = keep(at(Math.min(0.999, u + 0.07))), first = k === 0 ? smooth(0, 0.12, u) : 1;
  const c = critterAt(seg, k, 0, Math.min(u, 0.76), seed), speed = Math.hypot(q.x - p.x, q.z - p.z) / (0.012 * CHASE_MS / 1000);
  return { k, u, hit, stage, kind: c.kind, x: seg.at.x + (p.x - seg.at.x) * first, z: seg.at.z + (p.z - seg.at.z) * first, speed, yaw: stage === 'rummage' ? Math.atan2(POND_MID.x - p.x, POND_MID.z - p.z) : stage !== 'pounce' && Math.hypot(on.x - p.x, on.z - p.z) > 0.12 ? Math.atan2(on.x - p.x, on.z - p.z) : Math.atan2(c.x - p.x + 1e-4, c.z - p.z) }; // he looks where he is going, and not at every flick of its tail
}

const FIDGETS = {
  idle: [['look', 36], ['sniff', 16], ['croak', 14], ['yawn', 0]],
  feed: [['snap', 55], ['hop', 10], ['look', 12], ['croak', 8]],
  soak: [['splash', 50], ['croak', 25], ['look', 15]],
  swim: [['splash', 45], ['look', 25], ['croak', 15]],
  smell: [['sniff', 90]],
  comb: [['sniff', 40], ['look', 25]], rootle: [['sniff', 60], ['hop', 8]], wade: [['splash', 40], ['croak', 15], ['look', 15]],
  read: [['look', 40]],
  lookout: [['croak', 20], ['hop', 8]],
  browse: [['look', 20]],
  mail: [['hop', 35], ['look', 20]],
  nap: [['yawn', 60]],
  gaze: [['croak', 30], ['look', 10]],
  // sitting quietly, thinking, listening or sitting on the bench: still, with only a glance or a slow sniff now and then. No hopping about.
  wait: [['look', 30], ['sniff', 8], ['yawn', 0]],
  stay: [['look', 30], ['sniff', 8], ['yawn', 0]],
  think: [['look', 30], ['sniff', 6], ['yawn', 0]],
  listen: [['look', 30], ['yawn', 0]],
  sitbench: [['look', 30], ['sniff', 8], ['yawn', 0]],
};
const QUIET = new Set(['stay', 'wait', 'think', 'listen', 'sitbench']);
const FIDGET_SLOT = 7000;

// every few seconds there may be a little something: a glance, a sniff, a croak, a hop...
function fidget(seg, now, seed, needs) {
  if (seg.use === 'nap' && now - seg.start > 45000 && seg.end - now > 45000) return null; // a yawn going down and one getting up, and nothing in between
  const slot = Math.floor(now / FIDGET_SLOT);
  if (rnd(seed, slot, 51) > (QUIET.has(seg.use) ? 0.3 : 0.7)) return null;
  const startAt = slot * FIDGET_SLOT + rnd(seed, slot, 52) * 0.45 * FIDGET_SLOT;
  const dur = 1300 + rnd(seed, slot, 53) * 1900;
  const u = (now - startAt) / dur;
  if (u < 0 || u > 1) return null;
  const table = (FIDGETS[seg.use] || FIDGETS.idle).map(([k, w]) => [k, k === 'yawn' && seg.use !== 'nap' ? Math.max(0, (50 - needs.rest) * 0.6) : w]);
  const total = table.reduce((a, [, w]) => a + w, 0);
  if (!total) return null;
  let pick = rnd(seed, slot, 54) * total;
  for (const [k, w] of table) { pick -= w; if (pick <= 0) return { kind: k, u }; }
  return null;
}

// Where the frog is and what it is doing at `now` (the state must already be advanced to `now`).
export function pose(state, now) {
  const a = state.act;
  const energy = Math.min(1, Math.max(0, state.needs.rest / 100));
  const mood = moodOf(state.needs, state.strain, state.chill);
  const base = { energy, mood, fidget: null, speed: 0, patch: bugsAt(state, now), bugsOut: bugsOut(state, now) };
  if (!a) return { ...base, x: state.pos.x, z: state.pos.z, yaw: state.yaw || 0, mode: 'sit', label: 'resting', text: null, sleeping: false };
  const seg = a.segs.find((g) => now >= g.start && now < g.end) || a.segs[a.segs.length - 1];
  if (seg.k === 'walk') {
    const f = Math.min(1, Math.max(0, (now - seg.start) / (seg.end - seg.start)));
    const dx = seg.to.x - seg.from.x, dz = seg.to.z - seg.from.z;
    const where = a.place ? PLACES[a.place].name : null;
    if (seg.sail) return { ...base, x: seg.from.x + dx * f, z: seg.from.z + dz * f, yaw: Math.atan2(dx, dz), mode: seg.sail === 'swim' ? 'swim' : 'sit', sail: seg.sail, craft: seg.craft || null, u: f, label: seg.doing, text: null, sleeping: false };
    return { ...base, x: seg.from.x + dx * f, z: seg.from.z + dz * f, yaw: Math.atan2(dx, dz), mode: 'walk', label: seg.bogEffort >= 1.35 ? (where ? `picking his way through the bog towards ${where}` : 'picking his way through the bog') : where ? `walking to ${where}` : 'walking', text: null, sleeping: false, speed: Math.min(SPEED, Math.hypot(dx, dz) / Math.max(1, (seg.end - seg.start) / 1000)) };
  }
  const prevWalk = [...a.segs].reverse().find((g) => g.k === 'walk' && g.end <= seg.start);
  const by = turnedTo(seg); // turned to what he has walked up to
  const yaw = by ? Math.atan2(by.x - seg.at.x, by.z - seg.at.z) : prevWalk ? Math.atan2(prevWalk.to.x - prevWalk.from.x, prevWalk.to.z - prevWalk.from.z) : state.yaw || 0;
  const modes = { sleep: 'sleep', feed: 'catch', think: 'think', lookout: 'look', say: 'talk', wait: 'sit', nap: 'nap', browse: 'type', mail: 'reach', soak: 'soak', swim: 'swim', sitbench: 'bench', readbook: 'readbook', forage: 'catch', grub: 'dig', comb: 'dig', rootle: 'dig', wade: 'look', onice: 'look', dip: 'soak', pick: 'pick', gather: 'gather', smell: 'smell', tinker: 'tinker', workbench: 'tinker', work: 'tinker', offerings: 'smell', listen: 'think', read: 'readsign', dig: 'dig', gaze: 'mirror', greet: 'talk', play: 'play' };
  const out = {
    ...base,
    x: seg.at.x, z: seg.at.z, yaw,
    ...(seg.use === 'stay' ? { stay: seg.what } : {}),
    mode: seg.use === 'work' && /^watchfire:/.test(seg.hold || '') ? 'sit' : seg.use === 'stay' ? { pack: 'tinker', bed: 'tinker', fiddle: 'tinker', door: 'look', watchin: 'look', think: 'think' }[seg.what] || 'sit' : seg.use === 'work' && seg.act ? (seg.act === 'make' ? 'sit' : 'place') : modes[seg.use] || 'sit',
    ...(seg.hold ? { hold: seg.hold, act: seg.act } : {}), u: Math.min(1, Math.max(0, (now - seg.start) / Math.max(1, seg.end - seg.start))),
    label: seg.use === 'stay' && seg.what === 'door' ? doorDescription(state) : seg.doing,
    text: seg.text && now - seg.start < (seg.use === 'say' ? seg.end - seg.start : 9000) ? seg.text : null,
    sleeping: seg.use === 'sleep',
    use: seg.use,
    thing: seg.thing || null, ...(seg.use === 'gather' ? { gather: seg.gather } : {}), ...(seg.use === 'pick' ? { place: seg.place } : {}), ...(seg.play ? { play: { ...seg.play, start: seg.start } } : {}),
    pattern: seg.pattern || null, ...(seg.hail ? { hail: true } : {}), ...(seg.use === 'greet' && (seg.hail || seg.doing === 'chatting with the hedgehog') ? { withQuill: true } : {}), // it is Quill he is saying hello to, and not one of the others
   
  };
  if (seg.use === 'feed') { out.hunt = huntAt(seg, now, state.seed); if (seg.bugs) out.bugs = seg.bugs; if (seg.roam) out.roam = seg.roam; }
  if (out.sleeping) {
    // what it does as the sleep goes on: drifts off, sleeps deeply, dreams (twitching), then stirs
    const f = (now - seg.start) / Math.max(1, seg.end - seg.start);
    out.sleepPhase = f < 0.12 ? 'drifting' : f < 0.3 ? 'deep' : f < 0.68 ? 'dreaming' : f < 0.88 ? 'deep' : 'stirring';
    out.label = { drifting: 'curled up in the burrow, asleep and drifting off', deep: 'fast asleep in the burrow', dreaming: 'asleep and dreaming in the burrow', stirring: 'asleep, stirring in the burrow' }[out.sleepPhase];
    if (!ashore(seg.at) && !seg.place && !inHome(seg.at)) { out.away = true; out.label = { drifting: 'curled up in the open, drifting off', deep: 'fast asleep out in the open', dreaming: 'asleep and dreaming out in the open', stirring: 'asleep in the open, stirring' }[out.sleepPhase]; }
    if (ashore(seg.at)) { out.away = true; out.label = `${{ drifting: 'drifting off', deep: 'fast asleep', dreaming: 'asleep and dreaming', stirring: 'asleep, stirring' }[out.sleepPhase]} ${seg.place ? 'in the hollow in the black rock' : 'out among the black rocks'}`; }
    return out;
  }
  if (seg.use === 'forage') {
    const c = chaseAt(seg, now, state.seed);
    if (c) {
      out.x = c.x; out.z = c.z; out.yaw = c.yaw; out.chase = c; out.speed = 0;
      if (c.stage === 'rummage') out.mode = 'dig';
      else if (c.stage === 'chase' || c.stage === 'wade') { out.mode = 'walk'; out.speed = Math.min(1.4, c.speed); } else if (c.stage === 'bolt') out.mode = 'look';
      else { out.mode = 'catch'; out.hunt = c.stage === 'pounce' ? { stage: 'snap', hit: c.hit, u: 0.55 + ((c.u - 0.7) / 0.06) * 0.13 } : { stage: c.stage, hit: c.hit, u: 0.68 + ((c.u - 0.76) / 0.14) * 0.22 }; }
      const kind = c.kind === 'beetle' ? 'water beetle' : 'tadpole';
      out.label = { rummage: 'rummaging under the weed in the shallows', bolt: `a ${kind} bolted out from under his hands`, chase: `chasing a ${kind} round the shallows`, pounce: `pouncing on a ${kind}`, gulp: `got it: gulping down a ${kind}`, miss: `missed, and the ${kind} got away under the lily pads`, wade: 'wading off to look somewhere else' }[c.stage];
      return out;
    }
  }
  const st = stroll(seg, now, state.seed);
  if (st) {
    out.x = st.x; out.z = st.z; out.yaw = st.yaw; out.speed = st.speed;
    // moving: it walks. Paused: it stands about and may fidget.
    if (st.speed > 0.1 && !out.text) out.mode = 'walk'; // while it is saying a thought it keeps still
  }
  if (out.mode !== 'walk') out.fidget = fidget(seg, now, state.seed, state.needs);
  return out;
}

export function describeNow(state, now) {
  const p = pose(state, now);
  return p.label;
}

// ---------- out over the sea ----------
// he is on the water from this moment, whatever he had been about to do
export function setSail(state, intent, now = state.t) { setWalls(state.walls); const s = { ...structuredClone(state), t: now, act: null }; s.act = buildAct(s, intent); return s; }
// On a very clear, still day, and not on many of those, there is something to be made out where the sea stops. Everybody looking sees it on the same days.
export const farClear = (t, seed, w) => !!w && ['clear', 'partly'].includes(w.kind) && (Number(w.windKmh) || 0) < 24 && daylight(t) > 0.35 && rnd(seed || 1337, Math.floor(t / (6 * HOUR)) * 6 * HOUR, 2407) < 0.3;
