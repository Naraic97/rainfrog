// How water looks: small waves that move, the sky lying on it where you look along it, the bottom showing where it is shallow, light wobbling on
// the bottom, and a wet broken line where it meets the land. Only drawing. The frog cannot change this file.
const clock = { value: 0 };
export const tickWater = (t) => { clock.value = t % 3600; };
// how much higher the sea stands than its middle (terrain.js, seaAt). Only what is made with tide: true knows of it
const tide = { value: 0 }, still = { value: 0 };
export const setTide = (y) => { tide.value = y; };
// ice on still water (worker/src/ice.js says how thick it is, how much white lies on it, and where there is a hole). It comes from the edges in. x: how much of it there is, y: white on it, z and w: the hole
const ices = {}, NONE = { value: { x: 0, y: 0, z: 1e4, w: 1e4 } }, iceOf = (id) => (id ? ices[id] || (ices[id] = { value: { x: 0, y: 0, z: 1e4, w: 1e4 } }) : NONE);
export const setIce = (ice) => { for (const id of ['puddle', 'marsh', 'pond', 'lake']) { const s = (ice && ice[id]) || { h: 0, snow: 0 }, v = iceOf(id).value; v.x = s.h; v.y = s.snow || 0; v.z = s.hole ? s.hole.x : 1e4; v.w = s.hole ? s.hole.z : 1e4; } };
export const iceOn = (id) => iceOf(id).value;
// a round sheet of water that knows how deep it is everywhere
export function waterDisc(THREE, cx, cz, y, r0, r1, heightAt, around = 96, out = 26, near = null) {
  r0=Math.max(.001,r0);
  const g = new THREE.RingGeometry(r0, r1, around, out); g.rotateX(-Math.PI / 2);
  // Concentrate the depth samples where the sea meets land, rather than
  // spending most of the triangles on featureless water far offshore.
  if(near&&near.edge>r0&&near.edge<r1&&near.steps>0&&near.steps<out){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),row=Math.round((r-r0)/(r1-r0)*out);
      const wanted=row<=near.steps?r0+(near.edge-r0)*row/near.steps:near.edge+(r1-near.edge)*(row-near.steps)/(out-near.steps);
      p.setX(i,x*wanted/r);p.setZ(i,z*wanted/r);
    }
    g.computeBoundingSphere();
  }
  return withDepth(THREE, g, cx, cz, y, heightAt);
}
export function withDepth(THREE, g, cx, cz, y, heightAt) {
  const p = g.attributes.position, d = new Float32Array(p.count); for (let i = 0; i < p.count; i++) d[i] = y - heightAt(cx + p.getX(i), cz + p.getZ(i));
  g.setAttribute('depth', new THREE.BufferAttribute(d, 1)); return g;
}
// o: shallow and deep colours, clear: how deep before the bottom is lost, wave: how rough, scale: how big the waves are, foam, sky: a colour to mirror, thick: under 1 for a little water that hides less
export function waterMaterial(THREE, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0, transparent: true, depthWrite: false });
  const u = { wTime: clock, wTide: o.tide ? tide : still, wShallow: { value: new THREE.Color(o.shallow ?? 0x8fc4bf) }, wDeep: { value: new THREE.Color(o.deep ?? 0x2f6f86) }, wSky: { value: o.sky || new THREE.Color(0xdfe6dc) }, wClear: { value: o.clear ?? 0.42 }, wWave: { value: o.wave ?? 0.16 }, wScale: { value: o.scale ?? 1 }, wFoam: { value: o.foam ?? 0.5 }, wThick: { value: o.thick ?? 1 }, wIce: iceOf(o.ice), wFar: { value: o.far ?? 0.4 }, wOceanEdge: {value: new THREE.Vector3(o.seabed?.x||0,o.seabed?.z||0,o.seabed?.r||0)} };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float depth; uniform float wTide; varying float wDepth; varying vec3 wPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nwDepth = depth + wTide; wPos = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float wDepth; varying vec3 wPos;
uniform vec4 wIce; uniform vec3 wOceanEdge; uniform float wFar; uniform float wTime, wClear, wWave, wScale, wFoam, wThick; uniform vec3 wShallow, wDeep, wSky;
float wHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float wNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float wHeight(vec2 p) { return wNoise(p * 1.7 + vec2(wTime * 0.32, wTime * 0.21)) * 0.55 + wNoise(p * 3.6 - vec2(wTime * 0.4, -wTime * 0.28)) * 0.3 + wNoise(p * 7.4 + vec2(-wTime * 0.5, wTime * 0.62)) * 0.15; }
float wNet(vec2 p) { float a = wNoise(p * 2.6 + wTime * 0.35), b = wNoise(p * 2.6 + 17.0 - wTime * 0.3); return pow(1.0 - abs(a - b), 14.0); }
float wIceAt() { if (wIce.x < 0.02) return 0.0; vec2 p = wPos.xz; float d = clamp(wDepth / wFar, 0.0, 1.0) + (wNoise(p * 2.2) - 0.5) * 0.3, k = smoothstep(d - 0.04, d + 0.04, wIce.x * 1.45 - 0.05); return k * smoothstep(0.3, 0.36, distance(p, wIce.zw) + (wNoise(p * 9.0) - 0.5) * 0.16); }
float wCrack(vec2 p) { vec2 q = p + (vec2(wNoise(p * 1.9), wNoise(p * 1.9 + 31.0)) - 0.5) * 0.8; float a = abs(wNoise(q * 0.9 + 5.0) - 0.5), b = abs(wNoise(q * 1.7 + 47.0) - 0.5); return max((1.0 - smoothstep(0.0, 0.012, a)) * 0.9, (1.0 - smoothstep(0.0, 0.014, b)) * 0.5); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 wp = wPos.xz / wScale; float wSoft = 1.0 / (1.0 + length(vViewPosition) * 0.035 / wScale);
float wd = max(0.0, wDepth), wk = smoothstep(0.0, wClear, wd);
// The main island terrain ends just offshore. Finish the transition to
// opaque ocean *before* that edge, so shallow-water transparency cannot
// reveal its circular mesh boundary against the sky. Other pools unaffected.
float offshore = wOceanEdge.z > 0.0 ? smoothstep(wOceanEdge.z - 1.65, wOceanEdge.z - 0.08, distance(wPos.xz, wOceanEdge.xy)) : 0.0;
wk = max(wk, offshore * 0.85);
diffuseColor.rgb = mix(wShallow, wDeep, wk) + wNet(wp) * (1.0 - wk) * 0.22 * wSoft + (wHeight(wp * 0.7) - 0.5) * 0.1;
float wEdge = wDepth + (wNoise(wp * 5.0 + wTime * 0.25) - 0.5) * 0.03 + sin(wTime * 0.8 + wNoise(wp * 1.3) * 6.0) * 0.008;
float wLine = (1.0 - smoothstep(0.012, 0.045, wEdge)) * wFoam;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.98, 0.97), wLine);
diffuseColor.a = smoothstep(-0.004, 0.02, wEdge) * mix(mix(0.5, 0.94, wk), 1.0, offshore) * wThick;
float wIk = wIceAt(), wIs = 0.0;
if (wIk > 0.001) {
  vec2 ip = wPos.xz; float ih = clamp(wIce.x / 4.0, 0.0, 1.0), cloud = wNoise(ip * 1.1) * 0.6 + wNoise(ip * 3.7) * 0.4;
  vec3 ic = mix(diffuseColor.rgb * 0.8, vec3(0.66, 0.78, 0.84), 0.42 + 0.3 * ih + 0.22 * (cloud - 0.5));
  ic += wCrack(ip) * (0.12 + 0.3 * smoothstep(0.6, 2.0, wIce.x)); ic += smoothstep(0.8, 0.88, wNoise(ip * 19.0)) * smoothstep(0.5, 0.75, cloud) * 0.22;
  ic = mix(ic, vec3(0.9, 0.95, 0.97), (1.0 - smoothstep(0.0, 0.09, distance(ip, wIce.zw) - 0.36)) * 0.7 * step(distance(ip, wIce.zw), 2.0));
  wIs = smoothstep(cloud - 0.16, cloud + 0.16, smoothstep(0.0, 0.07, wIce.y) * 1.4 - 0.2); ic = mix(ic, mix(vec3(0.86, 0.9, 0.95), vec3(0.95, 0.965, 0.98), cloud), wIs * 0.96);
  diffuseColor.rgb = mix(diffuseColor.rgb, ic, wIk); diffuseColor.a = mix(diffuseColor.a, smoothstep(-0.004, 0.012, wDepth) * mix(0.62 + 0.33 * ih, 1.0, wIs), wIk);
} else if (distance(wPos.xz, wIce.zw) < 0.5) diffuseColor.rgb *= 0.45;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float e = 0.06, h = wHeight(wp), hx = wHeight(wp + vec2(e, 0.0)), hz = wHeight(wp + vec2(0.0, e)); float wq = 1.0 - wIceAt(); vec3 wn = normalize(vec3(-(hx - h) / e * wWave * wSoft * wq, 1.0, -(hz - h) / e * wWave * wSoft * wq)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`)
      .replace('#include <opaque_fragment>', `float wFres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
outgoingLight = mix(outgoingLight, wSky, clamp(0.06 + wFres * 0.8, 0.0, 0.72) * (1.0 - wIk * mix(0.35, 0.95, wIs))); diffuseColor.a = max(diffuseColor.a * mix(0.88 + 0.12 * wFres, 1.0, offshore), 0.0);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rf-water'; return m;
}

// a ring on the water: soft at both edges, and gone before it gets to the bank
export function ringMaterial(THREE, inner, pond) {
  const m = new THREE.MeshBasicMaterial({ color: 0xe4f1f4, transparent: true, opacity: 0, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.uniforms.uPond = { value: new THREE.Vector3(pond.x, pond.z, pond.r) }; s.uniforms.uIn = { value: inner };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWld; varying float vRad;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRad = length(position.xy); vWld = (modelMatrix * vec4(position, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPond; uniform float uIn; varying vec2 vWld; varying float vRad;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float e = (vRad - (1.0 + uIn) * 0.5) / ((1.0 - uIn) * 0.5), d = distance(vWld, uPond.xy); diffuseColor.a *= max(0.0, 1.0 - e * e); if (d < uPond.z + 3.0) diffuseColor.a *= 1.0 - smoothstep(uPond.z - 0.75, uPond.z - 0.2, d); }');
  };
  return m;
}
