// A stick with its end alight, held up beside him as he goes: the stick, what is burning on it, the flame leaning back when he walks, a thread of smoke, and the light it gives.
// Whether he has one, and what burns on it, comes from the island (worker/src/fire.js, pines.js). Only drawing. The frog cannot change this file.
export const HAND = [0.92, 0.88, 0.92]; // where he holds it, in his own measure
const LOOK = { fat: { size: 0.8, smoke: 0.3, head: 0x2a1a10 }, tar: { size: 1, smoke: 0.42, head: 0x120d0a }, bark: { size: 1.1, smoke: 0.25, head: 0x3a2c20 } };
export const torchOf = (pack, now) => (pack || []).find((i) => i.flame && i.ember > now) || null;
export function makeTorch(THREE, scene) {
  const g = new THREE.Group(), std = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.95, 7), std(0x7d6244)), head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), std(0x2a1a10)); rod.position.y = 0.2; head.position.y = 0.72; head.scale.set(1, 1.5, 1); g.add(rod, head); g.visible = false; g.userData.inHands = true; scene.add(g);
  const cone = new THREE.ConeGeometry(0.1, 0.42, 9, 5, true); cone.translate(0, 0.2, 0); const T = { value: 0 }, back = { value: 0 };
  const flame = (inner, k) => new THREE.Mesh(cone, new THREE.ShaderMaterial({ uniforms: { t: T, back, k: { value: k }, a: { value: new THREE.Color(inner[0]) }, b: { value: new THREE.Color(inner[1]) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float h; uniform float t; uniform float k; uniform float back; void main(){ h = uv.y; vec3 p = position; float s = h * h; p.x += (sin(t * 7.0 + k + h * 5.0) * 0.05 + sin(t * 12.0 + k * 2.0) * 0.02) * s; p.z += cos(t * 8.0 + k) * 0.04 * s - back * 0.3 * s; p.y *= 0.88 + 0.16 * sin(t * 9.0 + k * 3.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'varying float h; uniform vec3 a; uniform vec3 b; void main(){ gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 0.8, h)), (1.0 - smoothstep(0.5, 1.0, h)) * (0.5 + 0.5 * smoothstep(0.0, 0.15, h))); }' }));
  const fl = [flame([0xffc24a, 0xd8480c], 0), flame([0xffb03a, 0xe05a10], 2), flame([0xffefb0, 0xffb347], 4)]; fl[1].rotation.y = 1.5; fl[1].scale.setScalar(0.8); fl[2].scale.setScalar(0.55); const F = new THREE.Group(); F.position.y = 0.77; F.add(...fl); g.add(F);
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 1, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); const map = new THREE.CanvasTexture(c);
  const puffs = [0, 1, 2, 3].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0x3a3633, transparent: true, opacity: 0, depthWrite: false })); g.add(s); return s; }), light = new THREE.PointLight(0xffa552, 0, 9, 1.5); light.position.y = 0.95; g.add(light); let up = 0;
  return { // at: { x, y, z, yaw, size }
    update(t, dt, item, at, day, walking) {
      up += ((item ? 1 : 0) - up) * Math.min(1, dt * 5); g.visible = !!item; if (!item) { light.intensity = 0; return; }
      const L = LOOK[item.flame] || LOOK.fat, s = Math.sin(at.yaw), k = Math.cos(at.yaw), [hx, hy, hz] = HAND.map((v) => v * at.size); g.position.set(at.x + s * hz + k * hx, at.y + hy, at.z + k * hz - s * hx); g.rotation.set(0.12, at.yaw, -0.14); g.rotation.order = 'YXZ';
      T.value = t; back.value += ((walking ? 1 : 0) - back.value) * Math.min(1, dt * 4); F.scale.setScalar(L.size * (0.3 + 0.7 * up)); head.material.color.set(L.head);
      puffs.forEach((p, i) => { const u = (t * 0.4 + i / 4) % 1; p.position.set(Math.sin(t + i * 2) * 0.05 * u, 1.05 + u * 0.9, -back.value * u * 0.6); p.scale.setScalar(0.1 + 0.28 * u); p.material.opacity = L.smoke * Math.sin(u * Math.PI); });
      light.intensity = up * L.size * (3.1 + 0.5 * Math.sin(t * 11) * Math.sin(t * 7.3)) * (1.25 - 0.8 * day);
    },
  };
}
