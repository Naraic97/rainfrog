// The island was first drawn smaller than it is. This is how the old drawing lies on the land as it is now: everything is K times as far from the middle as it was, but a building,
// the pond, the log and the like, with what stands close round them, are moved whole and keep their size. The room goes in between.
// wide() takes a spot in the old drawing to where it is now, and narrow() takes it back. Whatever was placed by dice is still thrown in the old drawing and moved afterwards,
// so that every tree is still the same tree. Nothing here changes while the island is running. The frog cannot change this file.
export const K = 1.2;
// The land now reaches further out to the west, the north and the south, and is round about another middle: the east coast is where it always was. The old middle, (0, 0), is still the middle
// of the ground he knows, and what is measured from there still is. How far in from the sea a spot is comes from here.
export const LAND = { x: -9, z: -1, r: 38 };
// Later the wild west was given more room: the mountain, the lake and the heath each stand further out than they were first put. (The east coast is still where it was.)
export const FURTHER = { peak: { x: -4.5, z: -5.2 }, lake: { x: -4.6, z: 1.9 }, heath: { x: -3.6, z: 1.4 } };
// what was lying, or standing, round one of the places that moved goes with it, once
const OLD = [['peak', -20.9, -17, 11.5], ['lake', -28, 14, 7.5], ['heath', -32, -6, 7.6]], along = (x, z) => { for (const [k, cx, cz, r] of OLD) if (Math.hypot(x - cx, z - cz) < r) return FURTHER[k]; return null; };
function carried(o) {
  if (Array.isArray(o)) return o.map(carried);
  if (!o || typeof o !== 'object') return o;
  const out = {}; for (const k of Object.keys(o)) out[k] = INSIDE.includes(k) ? o[k] : carried(o[k]);
  if (Number.isFinite(o.x) && Number.isFinite(o.z)) { const d = along(o.x, o.z); if (d) { out.x = Math.round((o.x + d.x) * 1000) / 1000; out.z = Math.round((o.z + d.z) * 1000) / 1000; } }
  return out;
}
export const stretched = (o) => (!o || o.stretched ? o : { ...carried(o), stretched: 1 });
// Two small coves in formerly featureless coastal stretches. The profile is
// shared by terrain, tide depth, navigation, placement rules and exploration.
export const NORTH_COVES = Object.freeze([
  Object.freeze({ angle: -2.74, left: 0.105, right: 0.089, depth: 1.75 }),
  Object.freeze({ angle: -1.81, left: 0.112, right: 0.141, depth: 2.25 }),
]);
const coastEase = (t) => { t = Math.max(0, Math.min(1, t)); return t*t*(3-2*t); };
export function coastInset(a) {
  let inset = 0;
  for (const c of NORTH_COVES) {
    const u = (a - c.angle) / (a < c.angle ? c.left : c.right);
    if (Math.abs(u) < 1) inset = Math.max(inset, c.depth * (1 - coastEase(Math.abs(u))));
  }
  return inset;
}
export function inland(x, z) {
  const dx=x-LAND.x, dz=z-LAND.z, d=LAND.r-Math.hypot(dx,dz);
  // Do not alter inland ground, the mountain, existing buildings or the east.
  if (dz>=0 || d>=7) return d;
  return d-coastInset(Math.atan2(dz,dx))*(1-coastEase((d-4)/3));
}
// A straight land-to-land walk should go around the inlets rather than
// shorten the walk by cutting through the water. Intentional sea visits still
// work as before. The inside of the smaller disk is convex and needs no scan.
const COVE_CLEARANCE=.6; // stay above the high-tide strip on an ordinary walk
export function coveWet(x,z){
  return z<LAND.z&&inland(x,z)<COVE_CLEARANCE&&coastInset(Math.atan2(z-LAND.z,x-LAND.x))>0;
}
export function coveCrosses(a,b) {
  const ar=Math.hypot(a.x-LAND.x,a.z-LAND.z),br=Math.hypot(b.x-LAND.x,b.z-LAND.z);
  if(Math.max(ar,br)<=LAND.r-2.9||Math.min(a.z,b.z)>=LAND.z||inland(a.x,a.z)<COVE_CLEARANCE||inland(b.x,b.z)<COVE_CLEARANCE)return false;
  const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.16);
  for(let i=1;i<n;i++){
    const x=a.x+dx*i/n,z=a.z+dz*i/n;
    if(coveWet(x,z)&&Math.hypot(x-LAND.x,z-LAND.z)<LAND.r)return true;
  }
  return false;
}
// how far it is from the old middle to the sea along (dx, dz)
export function seaward(dx, dz) {
  const L = Math.hypot(dx,dz)||1, ux=dx/L, uz=dz/L, b=LAND.x*ux+LAND.z*uz;
  const end=b+Math.sqrt(LAND.r**2-(LAND.x*uz-LAND.z*ux)**2);
  if (inland(ux*end,uz*end)>=-1e-7) return end;
  let lo=end-4, hi=end;
  for(let i=0;i<24;i++){const m=(lo+hi)/2;if(inland(ux*m,uz*m)>0)lo=m;else hi=m;}
  return (lo+hi)/2;
}
// what moves whole, in the old drawing: x, z, how far round it nothing is stretched, and where the stretching is as it is everywhere else (or several such rings that move as one)
const WHOLE = [
  [-7.86, -3.63, 3.9, 6.2], // the cafe, with the tables in front of it
  [7.35, -6.55, 0, 0, [[5.5, -4.5, 2.7, 4.6], [9.2, -8.6, 3.75, 5.8]]], // the burrow and the pond: they touch, so they move as one
  [-11.32, 3.17, 2.95, 4.1], // the shed
  [-8.01, 6.15, 1.0, 1.7], // the radio
  [-4.88, -10.42, 1.1, 2.4], // the shrine
  [-0.68, -7.5, 1.1, 2.4], // the mailbox
  [-3.5, 4.8, 1.5, 2.6], // the bug patch
  [4.2, 5.8, 1.5, 2.8], // the puddle
  [-1.7, 2.3, 0.4, 1.0], // the hand mirror
  [10.85, 1.81, 1.6, 3.0], // the top of the hill
  [12, -3, 1.5, 2.6], // the old log
  [13.7, -5.1, 1.0, 1.8], // the toothed plants by it
  [10.5, 6, 1.5, 2.6], // the berry bush
  [13.65, 13.99, 0.8, 2.4], // the ants' heap
  [3, 20.4, 4.4, 6.4], // the marsh
  [20.6, 4.4, 3.0, 6.0], // the stony shore
  [18.6, -10.2, 4.3, 5.8], // the pale sand
  [-19.8, -3, 3.6, 5.6], // the high ridge
].map(([x, z, a, b, of = [[x, z, a, b]]]) => ({ x, z, of }));
const FAR = 45; // the land over the water stays where it was
// how much each of them holds of the ground at a spot. One that holds it altogether leaves nothing for the others, so they never add up to more than the whole
// (which of them reach into each square of the ground is kept, so that only those are looked at: this is asked millions of times)
const EDGE = 1 + Math.ceil(Math.max(...WHOLE.flatMap((c) => c.of.map(([x, z, , b]) => Math.max(Math.abs(x), Math.abs(z)) + b)))), WIDTH = 2 * EDGE, SQUARES = new Array(WIDTH * WIDTH), NOTHING = [0, 0];
const reaching = (i, j) => WHOLE.filter((c) => c.of.some(([x, z, , b]) => Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - z, 0, z - j - 1)) <= b + 1e-6));
function pull(x, z) {
  const i = Math.floor(x), j = Math.floor(z); if (!(i >= -EDGE && i < EDGE && j >= -EDGE && j < EDGE)) return NOTHING;
  const at = (j + EDGE) * WIDTH + i + EDGE, here = SQUARES[at] || (SQUARES[at] = reaching(i, j)); if (!here.length) return NOTHING;
  let sx = 0, sz = 0; const near = [];
  for (const c of here) {
    let free = 1; for (const [cx, cz, a, b] of c.of) { const d2 = (x - cx) ** 2 + (z - cz) ** 2; if (d2 >= b * b) continue; const t = Math.min(1, Math.max(0, (b - Math.sqrt(d2)) / (b - a))); free *= 1 - t * t * (3 - 2 * t); }
    if (free < 1) near.push([x - c.x, z - c.z, 1 - free]);
  }
  for (let i = 0; i < near.length; i++) { let w = near[i][2]; for (let j = 0; j < near.length; j++) if (j !== i) w *= 1 - near[j][2]; sx += w * near[i][0]; sz += w * near[i][1]; }
  return [sx, sz];
}
export function wide(x, z) { if (x > FAR) return { x, z }; const [px, pz] = pull(x, z); return { x: K * x - (K - 1) * px, z: K * z - (K - 1) * pz }; }
export function narrow(x, z) {
  if (x > FAR) return { x, z };
  let u = x / K, v = z / K; const h = 1e-4;
  for (let i = 0; i < 12; i++) {
    const p = wide(u, v), ex = p.x - x, ez = p.z - z; if (ex * ex + ez * ez < 1e-16) break;
    const a = wide(u + h, v), b = wide(u, v + h), xx = (a.x - p.x) / h, zx = (a.z - p.z) / h, xz = (b.x - p.x) / h, zz = (b.z - p.z) / h, D = xx * zz - xz * zx;
    u -= (zz * ex - xz * ez) / D; v -= (xx * ez - zx * ex) / D;
  }
  return { x: u, z: v };
}
// a thing that lies somewhere, moved to where that is now
export const moved = (o) => ({ ...o, ...wide(o.x, o.z) });
// What was already lying about, built or lived in when the land was spaced out goes along with it, once: every spot in his state (x and z together), but not the insides of a
// drawing, which are measured from the thing itself. What is on the land over the water stays. Something that has been moved says so (`spaced`), and is left alone from then on.
const INSIDE = ['model', 'art', 'parts', 'feel', 'madeOf'], r3 = (v) => Math.round(v * 1000) / 1000;
export function shifted(o) {
  if (Array.isArray(o)) return o.map(shifted);
  if (!o || typeof o !== 'object') return o;
  const out = {}; for (const k of Object.keys(o)) out[k] = INSIDE.includes(k) ? o[k] : shifted(o[k]);
  if (Number.isFinite(o.x) && Number.isFinite(o.z)) { const p = wide(o.x, o.z); out.x = r3(p.x); out.z = r3(p.z); }
  return out;
}
const prints = (l) => (l || []).map((a) => { const p = wide(a[0], a[1]); return [r3(p.x), r3(p.z), ...a.slice(2)]; });
// one part of what is kept: how he is (sim), or all the rest (mind)
export function spaced(o) {
  if (!o || o.spaced) return o; const out = shifted(o); if (o.marks && !Array.isArray(o.marks)) out.marks = { ...o.marks, m: prints(o.marks.m), q: prints(o.marks.q) };
  return { ...out, spaced: 1 };
}
// all of it as the page is given it, from a server that has not moved it yet
export const spacedState = (d) => (!d || !d.sim || d.sim.spaced ? d : { ...spaced(d), sim: spaced(d.sim) });
// ---------- where water runs or stands ----------
// The lines the stream and the brooks follow, the pools of the marsh and the edge of the lake. How high the ground and the water are there is worked out in terrain.js; that somebody is standing in it can be asked here.
// The stream and the marsh are in the old drawing, the brooks and the lake as they lie now.
export const STREAM_COURSE = [[-17.6, -1.0], [-16.4, 1.6], [-15.3, 4.4], [-15.7, 7.8], [-14.6, 11.2], [-11.0, 13.6], [-7.0, 15.0], [-3.4, 17.0], [-0.6, 19.0], [0.9, 21.6], [1.6, 25.2]], STREAM_MOUTH = [[1.8, 26.4], [2.1, 27.6], [2.3, 28.9], [2.5, 30.3]];
export const RAVINE_JOIN_Y=.70, RAVINE_JOIN=wide(...STREAM_COURSE[0]);
export const BROOK_COURSES = [[[-35.3, -20.8, 1.3], [-36.2, -16, 1.05], [-35.2, -10.5, 0.85], [-33.7, -4.8, 0.7], [-32.9, -0.66, 0.62], [-33.5, 1.74, 0.46], [-34.6, 4.14, 0.34], [-34.8, 6.78, 0.24], [-33.9, 9.42, 0.14], [-33.7, 12.18, 0.06]], [[-30.81, 19.8, 0.05], [-30.17, 21.7, -0.02], [-31.2, 22.9, -0.1], [-30.3, 24.9, -0.2], [-29.2, 27.1, -0.32], [-28.6, 29.3, -0.40], [-28, 31.5, -0.43], [-27.5, 33.0, -0.47]], [[-26.55, -14.6, 1.95], [-26.3, -13, 1.6], [-25.4, -11.8, 1.15], [-24.8, -11.2, 0.85], [-23.55,-9.8,.83], [-23.20,-8.5,.81], [-23.75,-6.65,.78], [-22.85,-5.4,.76], [-21.55,-3.8,.74], [-21.40,-2.5,.72], [RAVINE_JOIN.x,RAVINE_JOIN.z,RAVINE_JOIN_Y]]];
export const MARSH_ROUND = [[-2.6, -1.2, 1.25], [2.4, -1.7, 0.95], [-1.5, 2.1, 1.05], [2.9, 1.5, 1.35], [-4.6, 0.9, 0.8], [0.4, -3.6, 0.8]];
export const LAKE = { x: -32.6, z: 15.9, rx: 6.6, rz: 4.6, y: 0.06, deep: 0.95 };
export const lakeOut = (x, z) => { const dx = (x - LAKE.x) / LAKE.rx, dz = (z - LAKE.z) / LAKE.rz, d = Math.hypot(dx, dz); if (d > 3) return (d - 1) * LAKE.rz; const a = Math.atan2(dz, dx), n = d / (1 + 0.05 * Math.sin(a * 3 + 0.6) + 0.035 * Math.sin(a * 5 + 2)); return (n - 1) * (LAKE.rx * LAKE.rz) / Math.hypot(LAKE.rz * Math.cos(a), LAKE.rx * Math.sin(a)); };
const bend = (L, n) => { const at = (i) => L[Math.max(0, Math.min(L.length - 1, i))], out = []; for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push({ x: f(0), z: f(1) }); } out.push({ x: L.at(-1)[0], z: L.at(-1)[1] }); return out; };
const offLine = (L, x, z) => { let d2 = Infinity; for (let i = 0; i < L.length - 1; i++) { const a = L[i], dx = L[i + 1].x - a.x, dz = L[i + 1].z - a.z, u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); d2 = Math.min(d2, (a.x + dx * u - x) ** 2 + (a.z + dz * u - z) ** 2); } return Math.sqrt(d2); };
let beds = null; const bedsNow = () => beds || (beds = { stream: [...bend(STREAM_COURSE, 9), ...STREAM_MOUTH.map(([x, z]) => ({ x, z }))].map(moved), brooks: BROOK_COURSES.map((L) => bend(L, 7)), pools: MARSH_ROUND.map(([x, z, r]) => ({ ...wide(3 + x, 20.4 + z), r })) });
// Only the incised middle reach is difficult to cross. The approaches make
// natural shallow fords; walking in search of the water is still permitted.
export function ravineHard(x,z){
  return x>-25.6&&x<-20.2&&z>-9.25&&z<-3.2&&offLine(bedsNow().brooks[2],x,z)<.78*coastEase((z+9.25)/.65)*coastEase((-3.2-z)/.65);
}
export function ravineCrosses(a,b){
  if(Math.max(a.x,b.x)<-25.6||Math.min(a.x,b.x)>-20.2||Math.max(a.z,b.z)<-9.25||Math.min(a.z,b.z)>-3.2||ravineHard(a.x,a.z)||ravineHard(b.x,b.z))return false;
  const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.18);
  for(let i=1;i<n;i++){const u=i/n;if(ravineHard(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u))return true;}
  return false;
}
// Dynamic marsh footing, separate from the permanently wet pool/stream geometry.
// The same severity is used for simulation, route cost and the ground tint.
export const MARSH_CENTRE = wide(3,20.4);
const bogClamp = v => Math.max(0,Math.min(1,v));
export function marshBogAt(x,z,water) {
  if(!water) return 0;
  const r=Math.hypot(x-MARSH_CENTRE.x,z-MARSH_CENTRE.z);
  if(r>=7.4 || inland(x,z)<.5) return 0;
  const pools=bedsNow().pools;
  const edge=Math.min(...pools.map(p=>Math.hypot(x-p.x,z-p.z)-p.r));
  const fringe=1-coastEase((r-4.7)/2.7), basin=1-coastEase((edge-.2)/2.4);
  const hummock=.09*(Math.sin(x*1.4+z*.8)+Math.sin(x*.5-z*1.7));
  const ground=bogClamp(Number(water.ground)||0), flood=bogClamp(Number(water.flood)||0);
  return bogClamp(fringe*(.06+.26*basin+ground*(.38+.30*basin)+flood*(.32+.25*basin)-hummock));
}
export function marshWalkFactor(water,a,b) {
  if(!water) return 1;
  const n=Math.max(1,Math.min(100,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.45)));
  let total=0; for(let i=0;i<=n;i++){
    const u=i/n, bog=marshBogAt(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u,water);
    total+=Math.max(0,(bog-.28)/.72)*(i===0||i===n?.5:1);
  }
  return 1+Math.min(.9,.9*total/n);
}
// Test the interior of a shortcut, allowing journeys that genuinely need to
// enter or leave the wet ground, but keeping a dry detour from being straightened.
export function marshCrosses(a,b,water) {
  if(!water || (Number(water.ground)||0)<.55 && (Number(water.flood)||0)<.15) return false;
  const threshold=Math.max(.59,marshBogAt(a.x,a.z,water)+.08,marshBogAt(b.x,b.z,water)+.08);
  const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.4));
  for(let i=1;i<n;i++){const u=i/n;if(marshBogAt(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u,water)>threshold) return true;}
  return false;
}
// ground that nobody stands about on: a bed that water runs in, a marsh pool, the lake. Toward its mouth the bed is broad and the tide comes up into it
export const wetGround = (x, z) => { if (x > FAR) return false; const b = bedsNow(); return offLine(b.stream, x, z) < 0.95 + 0.7 * Math.max(0, Math.min(1, (z - 26) / 2)) || (x < -18 && b.brooks.some((L) => offLine(L, x, z) < 0.85)) || b.pools.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 0.35) || lakeOut(x, z) < 0.35; };
