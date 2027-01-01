import { snowReliefAt } from './life.js?v=20261221zzzzzzzzzzzzt';
// Snow that has settled: white on whatever faces up out of doors, ground that rises as it gets deeper, and the marks of whoever has walked there.
// How deep it lies and where they walked come from the always-on part (worker/src/snow.js). This is only the drawing. The frog cannot change this file.
import { inland, lakeOut } from './widen.js?v=20261221zzzzzzzzzzzzt';
import * as THREE from 'three';
import { heightAt, bareHeight, inWater, streamAt, brookAt, POND, MARSH_POOLS, peakWaterDist } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { PEAK, PLACES, HOME, CAFE, SHED, inHome, inShed, inCafe } from './life.js?v=20261221zzzzzzzzzzzzt';
const FILLS = 0.07, clamp = (v) => Math.min(1, Math.max(0, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const RISE = 0.75; // how much of the depth is drawn as height: he sinks in up to his feet, and not out of sight
// x: how much of a level place is covered, y: how high the ground has come up, z: how wet it is
const U = { value: new THREE.Vector4(0, 0, 0, 0) };
// the high peak has snow of its own, before the rest and after it. x: how far down it comes, y: how much of a level place it covers
const UP = { value: new THREE.Vector2(99, 0) };
const f = (v) => v.toFixed(4), NOISE = `
uniform vec4 uSnow; uniform vec2 uPeak;
float snHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float snNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(snHash(i), snHash(i + vec2(1.0, 0.0)), f.x), mix(snHash(i + vec2(0.0, 1.0)), snHash(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 snWhite(vec3 at, float wet) { float g = snNoise(at.xz * 2.3) * 0.5 + snNoise(at.xz * 9.0) * 0.5; return mix(vec3(0.86, 0.9, 0.95), vec3(0.95, 0.965, 0.98), g) * mix(1.0, 0.9, wet); }
// under a roof, and in his home, everything is left as it is
float snOpen(vec3 p) {
  if (p.x > 45.0) return 0.0; // over the water it is always too warm
  vec3 h = (p - vec3(${f(HOME.x)}, ${f(heightAt(HOME.x, HOME.z) + HOME.lift)}, ${f(HOME.z)})) / vec3(${f(HOME.r)}, 2.55, ${f(HOME.r)}); if (h.y > -0.05 && dot(h, h) < 0.68) return 0.0; // in his home, under the earth
  if (p.y > 1.8) return 1.0; vec2 a = p.xz - vec2(${f(SHED.x)}, ${f(SHED.z)}), b = p.xz - vec2(${f(CAFE.c.x)}, ${f(CAFE.c.z)});
  a = abs(vec2(dot(a, vec2(${f(SHED.oz)}, ${f(-SHED.ox)})), dot(a, vec2(${f(SHED.ox)}, ${f(SHED.oz)})))) - vec2(1.42, 1.12); b = abs(vec2(dot(b, vec2(${f(Math.cos(CAFE.a))}, ${f(-Math.sin(CAFE.a))})), dot(b, vec2(${f(Math.sin(CAFE.a))}, ${f(Math.cos(CAFE.a))})))) - vec2(${f(CAFE.hw)}, ${f(CAFE.hd)});
  return step(0.0, max(a.x, a.y)) * step(0.0, max(b.x, b.y));
}
`;
// what it does to one thing: the colour changes where the surface faces up. Nothing at or under the water takes it
function patch(sh, ground) {
  sh.uniforms.uSnow = U; sh.uniforms.uPeak = UP;
  if (ground) sh.vertexShader = 'uniform vec4 uSnow; attribute float snowHere; varying float vSnowHere;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnowHere = snowHere; transformed.y += uSnow.y * snowHere;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${NOISE}${ground ? 'varying float vSnowHere;' : ''}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (uSnow.x > 0.001 || uPeak.y > 0.001) {
  vec3 snAt = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz; float snUp = (vec4(normal, 0.0) * viewMatrix).y;
  float snN = snNoise(snAt.xz * ${ground ? '1.1) * 0.55 + snNoise(snAt.xz * 5.3) * 0.45' : '3.7 + snAt.y * 2.0) * 0.55 + snNoise(snAt.xz * 13.0 + snAt.y * 9.0) * 0.45'};
  float snK = ${ground ? 'uSnow.x * vSnowHere' : 'uSnow.x * smoothstep(0.1, 0.8, snUp) * smoothstep(-0.14, -0.02, snAt.y) * snOpen(snAt)'};
  if (uPeak.y > 0.001 && snAt.y > 3.0 && distance(snAt.xz, vec2(${f(PEAK.x)}, ${f(PEAK.z)})) < ${f(PEAK.r)}) snK = max(snK, uPeak.y * ${ground ? 'vSnowHere * ' : ''}smoothstep(-1.2, 1.2, snAt.y - uPeak.x + (snNoise(snAt.xz * 0.8) - 0.5) * 2.6 - max(0.0, 0.66 - snUp) * 7.0));
  snK = smoothstep(snN - 0.12, snN + 0.12, snK * 1.24 - 0.12);
  diffuseColor.rgb = mix(diffuseColor.rgb, snWhite(snAt, uSnow.z), snK * ${ground ? '0.97' : '0.93'}); roughnessFactor = mix(roughnessFactor, 0.85 - 0.3 * uSnow.z, snK);
}`);
}
const done = new WeakSet();
function snowy(mat, ground = false) {
  if (!mat || done.has(mat) || !mat.isMeshStandardMaterial) return; done.add(mat); if ((mat.transparent && mat.roughness < 0.45) || (mat.emissiveIntensity > 0 && mat.emissive && mat.emissive.getHex())) return; // water, glass and what gives light
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey.call(mat); mat.onBeforeCompile = (sh, r) => { before.call(mat, sh, r); patch(sh, ground); }; mat.customProgramCacheKey = () => `snow${ground ? 'G' : ''}|${key}`; mat.needsUpdate = true;
}
const each = (o, fn) => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) fn(m); for (const c of o.children) each(c, fn); };
// how much of it a bit of ground gets: none in water, on the wet sand, in the earth of his home or under a floor
export function takes(x, z) {
  const h = bareHeight(x, z); let k = ease(-0.16, 0.0, h) * ease(0.65, 2.45, inland(x,z));
  if (x < -18) k *= ease(0.16,0.48,peakWaterDist(x,z));
  if (x < -18) k *= ease(0,0.42,lakeOut(x,z)) * ease(0.18,0.58,brookAt(x,z).d); if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.1) k = 0;
  k *= ease(HOME.r - 0.25, HOME.r + 0.05, Math.hypot(x - HOME.x, z - HOME.z)); if (x < 6 && z > -6) k *= ease(0.25, 0.6, streamAt(x, z).d);
  for (const p of MARSH_POOLS) k *= ease(p.r - 0.05, p.r + 0.25, Math.hypot(x - p.x, z - p.z));
  const l = CAFE.local({ x, z }), out = Math.max(Math.abs(l.x) - CAFE.hw, Math.abs(l.z) - CAFE.hd); k *= ease(0, 0.4, out); k *= ease(0.7, 1.5, Math.hypot(x - PLACES.puddle.x, z - PLACES.puddle.z) - 0.4);
  const a = (x - SHED.x) * SHED.oz - (z - SHED.z) * SHED.ox, b = (x - SHED.x) * SHED.ox + (z - SHED.z) * SHED.oz; return k * ease(0, 0.12, Math.max(Math.abs(a) - 1.4, Math.abs(b) - 1.1));
}

// ---------- the marks ----------
// Reuse the ground cells under each print, shaded as if it were a hollow. shape 0: his foot, 1: the furrow his belly leaves, 2: Quill's foot, 3: a small light foot
const MAX = 3600, STRIDE = 0.4;
function makePrints(scene, grid, here) {
  const { width, widthSegments: cols } = grid.parameters;
  const P = grid.attributes.position, row = cols + 1, cell = width / cols;
  const x0 = P.getX(cols * row / 2), z0 = P.getZ(cols / 2);
  const capacity = MAX * 6;
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2); const ig = new THREE.InstancedBufferGeometry(); ig.index = geo.index; ig.attributes.position = geo.attributes.position; ig.attributes.normal = geo.attributes.normal; ig.attributes.uv = geo.attributes.uv;
  const A = { iAt: 4, iWay: 4, iTip: 3, iX: 4, iY: 4, iZ: 4, iCover: 4 }, buf = {}; for (const k in A) { buf[k] = new THREE.InstancedBufferAttribute(new Float32Array(capacity * A[k]), A[k]); buf[k].setUsage(THREE.DynamicDrawUsage); ig.setAttribute(k, buf[k]); } ig.instanceCount = 0;
  const now = { value: 0 }, mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  // iAt: x, y, z and how much had fallen. iWay: which way (sin, cos), how big, which shape. iTip: how the ground tips there, and how much snow it takes
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSnow = U; sh.uniforms.uFallen = now;
    sh.vertexShader = 'uniform vec4 uSnow; uniform float uFallen; attribute vec4 iAt, iWay, iX, iY, iZ, iCover; attribute vec3 iTip; varying vec2 vP; varying float vShape, vLeft; varying vec4 vTurn;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      vec2 sz = iWay.w > 0.5 && iWay.w < 1.5 ? vec2(0.72, 1.0) : vec2(1.0); // PlaneGeometry uses the same diagonal and corner order as groundmesh.
      vec4 corner = position.z < 0.0
        ? (position.x < 0.0 ? vec4(1,0,0,0) : vec4(0,1,0,0))
        : (position.x < 0.0 ? vec4(0,0,1,0) : vec4(0,0,0,1));
      float cover = dot(corner, iCover);
      vec3 transformed = vec3(dot(corner,iX), dot(corner,iY) + uSnow.y * cover, dot(corner,iZ));
      vec2 delta = transformed.xz - iAt.xz;
      vP = 2.0 * vec2(dot(delta, vec2(iWay.y,-iWay.x)), dot(delta,iWay.xy)) / (sz * iWay.z);
      vShape = iWay.w;
      vLeft = clamp(1.0 - (uFallen - iAt.w) / ${FILLS.toFixed(3)}, 0.0, 1.0) * cover; vTurn = vec4(iWay.xy, iTip.xy);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${NOISE}
varying vec2 vP; varying float vShape, vLeft; varying vec4 vTurn;
float snDip(vec2 p) { // how deep the hollow is at a spot of the patch: 1 at the bottom, a little under 0 on the rim that was pushed up round it
  float d;
  if (vShape > 0.5 && vShape < 1.5) { float u = abs(p.x) / 0.8 + (snNoise(p * 2.0 + vTurn.xy * 9.0) - 0.5) * 0.2; return 0.42 * exp(-u * u * 2.6); }
  if (vShape < 0.5) { d = length((p - vec2(0.0, -0.18)) / vec2(0.44, 0.5)); for (int i = 0; i < 4; i++) { float a = (float(i) - 1.5) * 0.44; vec2 c = vec2(sin(a), cos(a)) * 0.6 + vec2(0.0, -0.05); d = min(d, length((p - c) / vec2(0.15, 0.2))); } }
  else { d = length((p - vec2(0.0, -0.16)) / vec2(0.36, 0.46)); for (int i = 0; i < 3; i++) { float a = (float(i) - 1.0) * 0.5; vec2 c = vec2(sin(a), cos(a)) * 0.62; d = min(d, length((p - c) / vec2(0.1, 0.17))); } }
  return (1.0 - smoothstep(0.62, 1.0, d)) - 0.22 * smoothstep(0.9, 1.08, d) * (1.0 - smoothstep(1.08, 1.45, d));
}`).replace('#include <color_fragment>', `#include <color_fragment>
      if (max(abs(vP.x), abs(vP.y)) > 1.0) discard;
      float snEnd = vShape > 0.5 && vShape < 1.5 ? (1.0 - smoothstep(0.1, 1.0, abs(vP.y))) * (1.0 - smoothstep(0.6, 1.0, abs(vP.x))) * 0.8 : 1.0 - smoothstep(0.8, 1.0, length(vP));
      float snD = snDip(vP), snE = 0.05, snGx = (snDip(vP + vec2(snE, 0.0)) - snDip(vP - vec2(snE, 0.0))) / (2.0 * snE), snGz = (snDip(vP + vec2(0.0, snE)) - snDip(vP - vec2(0.0, snE))) / (2.0 * snE);
      diffuseColor.rgb = mix(vec3(0.93, 0.95, 0.98), vec3(0.6, 0.69, 0.82), clamp(snD, 0.0, 1.0) * mix(0.75, 1.0, uSnow.w)) * mix(1.0, 0.92, uSnow.z);
      diffuseColor.a = clamp(abs(snD) * 1.5, 0.0, 1.0) * snEnd * vLeft * smoothstep(0.1, 0.7, uSnow.x);
      if (diffuseColor.a < 0.01) discard;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 g = vec2(snGx, snGz) * 0.3; vec3 n = vec3(g.x * vTurn.y + g.y * vTurn.x - vTurn.z, 1.0, -g.x * vTurn.x + g.y * vTurn.y - vTurn.w); normal = normalize((viewMatrix * vec4(n, 0.0)).xyz); }`);
  };
  mat.customProgramCacheKey = () => 'rf-snowprints'; const mesh = new THREE.Mesh(ig, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 1; scene.add(mesh);
  let n = 0, count = 0;
  function put(x, z, yaw, size, shape, fallen) {
    if (count >= MAX) return; const k = takes(x, z); if (k < 0.4 || inWater(x, z)) return; const s = 0.18, gx = (heightAt(x + s, z) - heightAt(x - s, z)) / (2 * s), gz = (heightAt(x, z + s) - heightAt(x, z - s)) / (2 * s);
    const r = size * Math.SQRT1_2;
    const ix = Math.max(0, Math.floor((x-r-x0)/cell)), ex = Math.min(cols-1, Math.floor((x+r-x0)/cell));
    const iz = Math.max(0, Math.floor((z-r-z0)/cell)), ez = Math.min(cols-1, Math.floor((z+r-z0)/cell));
    if (ix > ex || iz > ez || n + (ex-ix+1)*(ez-iz+1) > capacity) return;
    count++;
    for (let j=iz; j<=ez; j++) for (let i=ix; i<=ex; i++) {
      const a = j*row+i, b = a+1, c = a+row, d = c+1;
      buf.iX.setXYZW(n,P.getX(a),P.getX(b),P.getX(c),P.getX(d));
      buf.iY.setXYZW(n,P.getY(a),P.getY(b),P.getY(c),P.getY(d));
      buf.iZ.setXYZW(n,P.getZ(a),P.getZ(b),P.getZ(c),P.getZ(d));
      buf.iCover.setXYZW(n,here[a],here[b],here[c],here[d]);
      buf.iAt.setXYZW(n,x,0,z,fallen);
      buf.iWay.setXYZW(n,Math.sin(yaw),Math.cos(yaw),size,shape);
      buf.iTip.setXYZ(n,gx,gz,k);
      n++;
    }
  }
  return { mesh, now, put, start() { count = n = 0; }, end() { ig.instanceCount = n; for (const k in buf) buf[k].needsUpdate = true; }, get n() { return count; } };
}
// what each of them leaves: how far apart the feet are, how big, how far to each side, and whether the belly drags
const GAIT = { frog: { side: 0.36, size: 0.46, shape: 0, stride: STRIDE, belly: 1 }, quill: { side: 0.17, size: 0.24, shape: 2, stride: 0.27 }, toad: { side: 0.16, size: 0.2, shape: 0, stride: 0.24 }, mouse: { side: 0.05, size: 0.1, shape: 2, stride: 0.13 }, robin: { side: 0.05, size: 0.12, shape: 2, stride: 0.16 } };

export function makeSnow(scene, ground) {
  const P = ground.geometry.attributes.position, here = new Float32Array(P.count); for (let i = 0; i < P.count; i++) here[i] = takes(P.getX(i), P.getZ(i)); ground.geometry.setAttribute('snowHere', new THREE.BufferAttribute(here, 1));
  const baseSnow = here.slice(); let trackState=null, trackSig='';
  const coverAt=(x,z,k=takes(x,z))=> {const d=trackState?.snowGround?.deep||0; return d>0 ? k*Math.max(0,1-snowReliefAt(trackState,{x,z})/d) : k;};
  let deep = 0, top = 0, set = null, known = false, prints = null, onAt = -9, count = 0, marks = { m: [], q: [] }, sig = '', seen = [], fresh = [], dirty = false, furrow = false; const legs = new Map();
  // from one spot on a walk to the next, foot after foot
  function step(who, x, z, fallen, keep, broken = false) {
    const G = GAIT[who]; if (!G) return; let L = legs.get(who); if (!L || broken || Math.hypot(x - L.x, z - L.z) > 6) { L = { x, z, foot: 1 }; legs.set(who, L); return; }
    for (let g = 0; g < 40; g++) { const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); if (d < G.stride) return; const ux = dx / d, uz = dz / d, yaw = Math.atan2(ux, uz); L.x += ux * G.stride; L.z += uz * G.stride; L.foot = -L.foot;
      const l = [[L.x + uz * G.side * L.foot, L.z - ux * G.side * L.foot, yaw + 0.2 * L.foot, G.size, G.shape, fallen], ...(G.belly && furrow ? [[L.x, L.z, yaw, 0.95, 1, fallen]] : [])]; for (const a of l) keep(a); }
  }
  function draw(fallen) {
    prints.start(); const feet = [], put = (a) => { if (fallen - a[5] >= FILLS) return; if (a[4] === 1) prints.put(...a); else feet.push(a); }; const was = new Map(legs);
    for (const [who, list] of [['quill', marks.q], ['frog', marks.m]]) { legs.delete(who); let skip = false; for (const [x, z, f, t, b] of list) { if (seen.some(([a, e]) => t * 1000 >= a && t * 1000 <= e)) { skip = true; continue; } step(who, x, z, f, put, !!b || skip); skip = false; } }
    for (const a of fresh) put(a); for (const a of feet) prints.put(...a); legs.clear(); for (const [k, v] of was) legs.set(k, v); prints.end(); dirty = false;
  }
  return {
    get deep() { return deep; }, rise: (x, z) => U.value.y * coverAt(x,z),
    // from the always-on part
    sync(s, m, tracks) { set = s || null;
      const nextTracks=tracks ? {snowGround:{deep:s?.deep,fallen:s?.fallen,cleared:tracks.snowGround?.cleared},snowTracks:tracks.snowTracks} : null;
      const ts=JSON.stringify(nextTracks); if(ts!==trackSig){dirty=true;trackSig=ts;trackState=nextTracks;for(let i=0;i<P.count;i++) here[i]=baseSnow[i]?coverAt(P.getX(i),P.getZ(i),baseSnow[i]):0;ground.geometry.attributes.snowHere.needsUpdate=true;} if (set && !known) { known = true; deep = set.deep || 0; top = set.top || 0; U.value.y = deep * RISE; } // as it is when the page is opened, and after that a little at a time
      if (set && (set.deep > 0.09) !== furrow) { furrow = set.deep > 0.09; dirty = true; } const k = JSON.stringify(m || null); if (k !== sig) { sig = k; marks = { m: (m && m.m) || [], q: (m && m.q) || [] }; dirty = true; } },
    // roots: whatever stands out of doors. who: [kind, x, z, on the ground or not] of everybody about
    update(t, dt, now, light, roots, who) {
      const want = set ? set.deep || 0 : 0, k = 1 - Math.exp(-dt * 0.25); deep += (want - deep) * k; if (want === 0 && deep < 0.001) deep = 0; const high = set ? set.top || 0 : 0; top += (high - top) * k; if (high === 0 && top < 0.001) top = 0; UP.value.set(16.5 - 9 * ease(0.01, 0.26, top), ease(0.004, 0.03, top)); const fallen = set ? set.fallen || 0 : 0;
      U.value.set(ease(0.002, 0.05, deep), deep * RISE, set ? set.wet || 0 : 0, light);
      if (deep <= 0.001 && top > 0.004) { if (!ground.material.userData.high) { ground.material.userData.high = true; snowy(ground.material, true); for (const o of roots()) if (o && !(o.position.x > 45)) each(o, snowy); } }
      if (deep <= 0.001) { if (prints) { prints.mesh.visible = false; fresh = []; seen = []; } return; }
      const all = roots(); if (t - onAt > 2 || all.length !== count) { onAt = t; count = all.length; for (const o of all) if (o && !(o.position.x > 45)) each(o, snowy); snowy(ground.material, true); } // things he makes or puts down come and go
      if (!prints) { prints = makePrints(scene, ground.geometry, here); dirty = true; } prints.mesh.visible = true; prints.now.value = fallen;
      const span = seen.at(-1); if (span && now - span[1] < 4000) span[1] = now; else { seen.push([now, now]); seen = seen.slice(-30); legs.clear(); dirty = true; }
      let added = false; const f = fallen; for (const [kind, x, z, down] of who) { const out = down && !inHome({ x, z }) && !inShed({ x, z }) && !inCafe({ x, z }, 0); step(kind, x, z, f, (a) => { if (!out) return; fresh.push(a); added = true; if (!dirty) prints.put(...a); }, !out); }
      if (fresh.length > 900) { fresh = fresh.slice(-700); dirty = true; } if (prints.n > MAX - 20) dirty = true;
      if (dirty) draw(fallen); else if (added) prints.end();
    },
  };
}
