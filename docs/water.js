// How water looks: small waves that move, the sky lying on it where you look along it, the bottom showing where it is shallow, light wobbling on
// the bottom, and a wet broken line where it meets the land. Only drawing. The frog cannot change this file.
const clock = { value: 0 };
export const tickWater = (t) => { clock.value = t % 3600; };
// how much higher the sea stands than its middle (terrain.js, seaAt). Only what is made with tide: true knows of it
const tide = { value: 0 }, still = { value: 0 };
export const setTide = (y) => { tide.value = y; };
// a round sheet of water that knows how deep it is everywhere
export function waterDisc(THREE, cx, cz, y, r0, r1, heightAt, around = 96, out = 26) {
  const g = new THREE.RingGeometry(Math.max(0.001, r0), r1, around, out); g.rotateX(-Math.PI / 2); return withDepth(THREE, g, cx, cz, y, heightAt);
}
export function withDepth(THREE, g, cx, cz, y, heightAt) {
  const p = g.attributes.position, d = new Float32Array(p.count); for (let i = 0; i < p.count; i++) d[i] = y - heightAt(cx + p.getX(i), cz + p.getZ(i));
  g.setAttribute('depth', new THREE.BufferAttribute(d, 1)); return g;
}
// o: shallow and deep colours, clear: how deep before the bottom is lost, wave: how rough, scale: how big the waves are, foam, sky: a colour to mirror, thick: under 1 for a little water that hides less
export function waterMaterial(THREE, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0, transparent: true, depthWrite: false });
  const u = { wTime: clock, wTide: o.tide ? tide : still, wShallow: { value: new THREE.Color(o.shallow ?? 0x8fc4bf) }, wDeep: { value: new THREE.Color(o.deep ?? 0x2f6f86) }, wSky: { value: o.sky || new THREE.Color(0xdfe6dc) }, wClear: { value: o.clear ?? 0.42 }, wWave: { value: o.wave ?? 0.16 }, wScale: { value: o.scale ?? 1 }, wFoam: { value: o.foam ?? 0.5 }, wThick: { value: o.thick ?? 1 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float depth; uniform float wTide; varying float wDepth; varying vec3 wPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nwDepth = depth + wTide; wPos = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float wDepth; varying vec3 wPos;
uniform float wTime, wClear, wWave, wScale, wFoam, wThick; uniform vec3 wShallow, wDeep, wSky;
float wHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float wNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float wHeight(vec2 p) { return wNoise(p * 1.7 + vec2(wTime * 0.32, wTime * 0.21)) * 0.55 + wNoise(p * 3.6 - vec2(wTime * 0.4, -wTime * 0.28)) * 0.3 + wNoise(p * 7.4 + vec2(-wTime * 0.5, wTime * 0.62)) * 0.15; }
float wNet(vec2 p) { float a = wNoise(p * 2.6 + wTime * 0.35), b = wNoise(p * 2.6 + 17.0 - wTime * 0.3); return pow(1.0 - abs(a - b), 14.0); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 wp = wPos.xz / wScale; float wSoft = 1.0 / (1.0 + length(vViewPosition) * 0.035 / wScale);
float wd = max(0.0, wDepth), wk = smoothstep(0.0, wClear, wd);
diffuseColor.rgb = mix(wShallow, wDeep, wk) + wNet(wp) * (1.0 - wk) * 0.22 * wSoft + (wHeight(wp * 0.7) - 0.5) * 0.1;
float wEdge = wDepth + (wNoise(wp * 5.0 + wTime * 0.25) - 0.5) * 0.03 + sin(wTime * 0.8 + wNoise(wp * 1.3) * 6.0) * 0.008;
float wLine = (1.0 - smoothstep(0.012, 0.045, wEdge)) * wFoam;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.98, 0.97), wLine);
diffuseColor.a = smoothstep(-0.004, 0.02, wEdge) * mix(0.5, 0.94, wk) * wThick;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float e = 0.06, h = wHeight(wp), hx = wHeight(wp + vec2(e, 0.0)), hz = wHeight(wp + vec2(0.0, e)); vec3 wn = normalize(vec3(-(hx - h) / e * wWave * wSoft, 1.0, -(hz - h) / e * wWave * wSoft)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`)
      .replace('#include <opaque_fragment>', `float wFres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
outgoingLight = mix(outgoingLight, wSky, clamp(0.06 + wFres * 0.8, 0.0, 0.72)); diffuseColor.a = max(diffuseColor.a * (0.88 + 0.12 * wFres), 0.0);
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
