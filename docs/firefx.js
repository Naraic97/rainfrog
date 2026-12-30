// Fire as it looks: flames that lean and lick, sparks, smoke, a red glow when it dies down, black ground after. Also the light of it, his breath on a cold day,
// and the sky when there is a real storm. Only drawing. The frog cannot change this file.
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { treeById } from './trees.js?v=20261221zzzzzzzzzzzzt';
import { shearOn } from './resting.js?v=20261221zzzzzzzzzzzzt';
export function makeFireFx(THREE, scene) {
  const flameG = new THREE.ConeGeometry(0.16, 0.7, 7, 4, true); flameG.translate(0, 0.35, 0);
  const vs = 'varying float h; uniform float t; uniform float k; void main(){ h = uv.y; vec3 p = position; float s = h * h; p.x += (sin(t * 6.0 + k + h * 5.0) * 0.07 + sin(t * 11.0 + k * 2.0 + h * 9.0) * 0.03) * s * 2.0; p.z += cos(t * 7.3 + k * 1.7 + h * 6.0) * 0.06 * s * 2.0; p.y *= 0.86 + 0.2 * sin(t * 8.0 + k * 3.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }';
  const fs = 'varying float h; uniform float o; uniform float y; void main(){ vec3 c = mix(vec3(1.0, 0.86, 0.42), vec3(0.98, 0.42, 0.08), smoothstep(0.05, 0.6, h)); c = mix(c, vec3(0.75, 0.13, 0.03), smoothstep(0.6, 1.0, h)); c = mix(c, vec3(1.0, 0.78, 0.1) * (1.15 - 0.5 * h), y); gl_FragColor = vec4(c, o * (1.0 - smoothstep(0.55, 1.0, h)) * (0.55 + 0.45 * smoothstep(0.0, 0.12, h))); }';
  const puffT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, ...o }), rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); };
  const logG = new THREE.CylinderGeometry(0.06, 0.07, 0.8, 7), stoneG = new THREE.DodecahedronGeometry(0.14, 0), coalG = new THREE.IcosahedronGeometry(0.06, 0), ashG = new THREE.CircleGeometry(1, 26); ashG.rotateX(-Math.PI / 2);
  function one() {
    const g = new THREE.Group(), flames = [], puffs = [], sparks = [], coals = [], logs = [], stones = [], resin = []; scene.add(g);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(flameG, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { t: { value: 0 }, k: { value: i * 1.9 }, o: { value: 1 }, y: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); g.add(m); flames.push(m); }
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0x9a978f, transparent: true, opacity: 0, depthWrite: false })); g.add(s); puffs.push(s); }
    for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xffb347, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.05); g.add(s); sparks.push(s); }
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.05 + 0.2 * Math.sqrt(i / 13), m = new THREE.Mesh(coalG, new THREE.MeshStandardMaterial({ color: 0x2a211c, emissive: 0xff4a10, emissiveIntensity: 0, roughness: 1 })); m.position.set(Math.cos(a) * r, 0.05 + rnd(i, 2) * 0.04, Math.sin(a) * r); m.scale.setScalar(0.7 + rnd(i, 1) * 0.8); g.add(m); coals.push(m); }
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(logG, std(i % 2 ? 0x4a3526 : 0x3a2a20)), a = i * 1.047 + 0.3; m.position.set(Math.cos(a) * 0.19, 0.15, Math.sin(a) * 0.19); m.rotation.set(0, -a, 1.0); g.add(m); logs.push(m); }
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(coalG,std(0x20150e,{emissive:0xff9f21,emissiveIntensity:0})); m.visible=false;g.add(m);resin.push(m); }
    for (let i = 0; i < 9; i++) { const a = i * 0.698, m = new THREE.Mesh(stoneG, std(i % 3 ? 0x7d7a74 : 0x6a6862, { flatShading: true })); m.position.set(Math.cos(a) * 0.52, 0.05, Math.sin(a) * 0.52); m.scale.set(1.1, 0.8, 0.9 + rnd(i, 5) * 0.4); m.rotation.y = i; g.add(m); stones.push(m); }
    const ash = new THREE.Mesh(ashG, new THREE.MeshStandardMaterial({ color: 0x2c2825, roughness: 1, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 })); ash.position.y = 0.025; ash.scale.setScalar(0.45); g.add(ash);
    // what he has heaped over it: earth, or its own ash
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x5b4630, { flatShading: true })); { const P = mound.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.09 * Math.sin(x * 23 + z * 17) + 0.05 * Math.sin(z * 41 - x * 9); P.setXYZ(i, x * k, y * k, z * k); } mound.geometry.computeVertexNormals(); } mound.visible = false; g.add(mound);
    const light = new THREE.PointLight(0xff9a45, 0, 9, 1.5); light.position.y = 0.7; g.add(light);
    return { g, flames, puffs, sparks, coals, logs, stones, resin, ash, mound, light, big: 0, id: null };
  }
  const pool = [one(), one(), one()], breath = [...Array(3)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xf4f8fa, transparent: true, opacity: 0, depthWrite: false })); scene.add(s); return s; });
  // the white breath off a pot that is close to the fire
  const steams = [...Array(12)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xf2f6f8, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); return s; });
  const boltM = new THREE.MeshBasicMaterial({ color: 0xf4f6ff, transparent: true, opacity: 0 }), bolt = new THREE.Group(); scene.add(bolt); let boltAt = 0, flash = 0, seen = null, nextFar = 0;
  function strike(x, z) { bolt.clear(); let p = new THREE.Vector3(x + 3, 26, z - 2); const end = new THREE.Vector3(x, heightAt(x, z) + 2.2, z); for (let i = 1; i <= 13; i++) { const q = p.clone().lerp(end, i === 13 ? 1 : 1 / (14 - i)); if (i < 13) q.add(new THREE.Vector3((Math.random() - 0.5) * 1.5, 0, (Math.random() - 0.5) * 1.5)); const L = p.distanceTo(q), m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, L, 5), boltM); m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()); bolt.add(m); p = q; } }
  return {
    // how bright the sky is lit just now, 0 to 1
    get flash() { return flash; },
    update(t, dt, now, d) { // d: { fires, cold, frog: {x,y,z,yaw}, storm, bolt, thunder, breathe }
      const list = d.fires || [], pots = (d.pots || []).slice(0, 2);
      steams.forEach((s, i) => { const q = pots[i % 2]; s.visible = !!q; if (!q) return; const u = (t * 0.34 + i / 12 + (i % 2) * 0.05) % 1; s.position.set(q.x + Math.sin(t * 0.9 + i * 2) * 0.09 * u, heightAt(q.x, q.z) + 0.34 + u * 0.95, q.z + Math.cos(t * 0.7 + i) * 0.09 * u); s.scale.setScalar(0.12 + u * 0.4); s.material.opacity = 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.15)); });
      pool.forEach((o, i) => {
        const f = list[i]; o.g.visible = !!f; if (!f) { o.light.intensity = 0; o.big = 0; o.id = null; return; }
        if (o.id !== f.id) { o.id = f.id; o.big = 0; } const tree = f.tree && treeById(f.tree), y = heightAt(f.x, f.z);
        o.g.position.set(f.x, tree ? y + 0.12 : y, f.z); o.g.rotation.y = i * 1.3; if (tree) o.g.matrixAutoUpdate = true; else shearOn(o.g, 0.5); // its ring of stones and its ash go with the ground
        const P = f.combustion || {}, coal = f.state === 'flames' ? Math.min(1, Math.max(0, (f.coalFuel || 0) / Math.max(0.001, f.fuel))) : 0, want = f.state === 'flames' ? (0.55 + 0.6 * Math.min(1, f.fuel / 5)) * (P.flame ?? (1 - 0.65 * coal)) : 0; o.big += (want - o.big) * Math.min(1, dt * 1.2); const B = o.big, R = tree ? tree.thick * 0.62 : 0.17;
        o.flames.forEach((m, k) => { m.visible = B > 0.04; const a = k * 2.4, r = tree ? tree.thick * 0.5 + 0.07 : k ? R * Math.sqrt(k / 8) : 0; m.position.set(Math.cos(a) * r, tree ? rnd(k, 3) * 0.75 : 0.04, Math.sin(a) * r); const s = B * (k ? 0.62 + rnd(k, 1) * 0.5 : 1.15) * (tree ? 0.75 : 1); m.scale.set(s, s * (1 + 0.25 * Math.sin(t * 9 + k * 2)), s); m.uniforms = m.material.uniforms; m.material.uniforms.t.value = t; m.material.uniforms.y.value += ((f.tint > now ? 0.9 : Math.min(.75,(P.resin||0)*(.38+.35*Math.sin(t*7+k)))) - m.material.uniforms.y.value) * Math.min(1, dt * 1.5); m.material.uniforms.o.value = Math.min(1, B * 1.6); m.rotation.y = k; });
        const glow = f.state === 'embers' ? 0.9 + 0.45 * Math.sin(t * 1.3 + i) : f.state === 'flames' ? 1.5 * (P.glow ?? 1) + 1.2 * coal : 0; o.coals.forEach((m, k) => { m.visible = !tree && f.state !== 'out'; m.material.emissiveIntensity += (glow * (0.5 + 0.5 * Math.sin(t * 2.1 + k * 1.7)) - m.material.emissiveIntensity) * 0.1; m.material.color.set(f.state === 'out' ? 0x3a3835 : 0x2a211c); });
        o.logs.forEach((m, k) => { m.visible = !tree && (f.state === 'flames' ? k < 2 + f.fuel * (1 - coal) * 1.3 : k < 2 && (f.state !== 'out' || !!f.wood)); m.scale.setScalar(f.state === 'flames' ? 1 : 0.6); }); o.stones.forEach((m, k) => { m.visible = !tree && k < f.ring * 3; }); o.ash.visible = !tree && !f.bare; o.ash.scale.setScalar(f.state === 'out' ? 0.55 : 0.45); // what lies on a cold fire is really there to be taken (creations.js draws it)
        o.mound.visible = !!f.over; if (f.over) { const e = f.over === 'earth'; o.mound.material.color.set(e ? 0x5b4630 : 0x8d8a84); o.mound.scale.set(e ? 1 : 0.72, e ? 0.72 : 0.36, e ? 1 : 0.72); o.logs.forEach((m) => { m.visible = false; }); o.coals.forEach((m) => { m.visible = false; }); }
        o.puffs.forEach((s, k) => { const u = (t * (f.state === 'flames' ? 0.17 : 0.09) + k / 9) % 1, thick = f.state === 'flames' ? Math.min(.62,.07 + .36 * (P.smoke ?? .3)) * Math.min(1.3,.55+f.fuel/2) : f.state === 'embers' ? (f.over === 'ash' ? 0.03 : 0.1) : 0; s.position.set(Math.sin(t * 0.6 + k) * 0.12 + u * u * 0.9, 0.5 + u * 3.6, Math.cos(t * 0.5 + k * 2) * 0.12); s.scale.setScalar(0.25 + u * 1.3); s.material.color.set((P.wet||0)>.45 ? 0xd8d4cb : (P.smoke||0)>.6 ? 0x5f5a55 : 0xa39b91); s.material.opacity = thick * Math.sin(u * Math.PI); });
        o.sparks.forEach((s, k) => { const u = (t * 0.6 + k * 0.37) % 1; s.visible = B > 0.15 && k < Math.ceil(8*(P.sparks??.5)); s.position.set(Math.sin(k * 9 + t) * 0.2 * (1 + u), 0.3 + u * 1.9, Math.cos(k * 7 + t * 1.3) * 0.2 * (1 + u)); s.material.opacity = 1 - u; });
        o.resin.forEach((m,k)=>{ const u=(t*.55+k*.31)%1, l=o.logs[k]; m.visible=!tree && f.state==='flames' && l.visible && k<Math.ceil((P.resin||0)*6) && u>.12; const a=k*1.047+.3; m.position.set(l.position.x+Math.cos(a)*.22, Math.max(.075,l.position.y+.18-u*.26),l.position.z+Math.sin(a)*.22); m.scale.setScalar(.28+.35*Math.sin(Math.PI*u)); m.material.emissiveIntensity=u>.82?(u-.82)*9:0; });
        o.light.intensity = f.state === 'flames' ? (4.2 + 1.1 * Math.sin(t * 11 + i) * Math.sin(t * 7.3)) * (B + 0.4 * coal) * (1.25 - 0.6 * (d.day || 0)) : f.state === 'embers' && !f.over ? 0.9 : 0; o.light.distance = f.state === 'flames' ? 10 : 4;
      });
      // his breath, when it is cold enough to see
// three small puffs one after another, that leave his mouth, slow down, swell and go up.
      breath.forEach((s, k) => { const u = (t * 0.3 + k * 0.075) % 1, on = d.breathe && u < 0.5; s.visible = !!on; if (!on) return; const v = u / 0.5, go = (1 - (1 - v) ** 2) * 0.62, out = 0.86 + go, side = (k - 1) * 0.1 * v; s.position.set(d.frog.x + Math.sin(d.frog.yaw) * out + Math.cos(d.frog.yaw) * side, d.frog.y + 0.6 + v * v * 0.42 + k * 0.03, d.frog.z + Math.cos(d.frog.yaw) * out - Math.sin(d.frog.yaw) * side); s.scale.setScalar(0.12 + v * 0.26); s.material.opacity = 0.5 * Math.sin(Math.min(1, v * 1.15) * Math.PI) ** 0.8; });
      // the sky
      let clap = 0; if (d.storm && t > nextFar) { if (nextFar) { flash = Math.max(flash, 0.45); clap = 0.4; } nextFar = t + 28 + Math.random() * 60; }
      const th = d.thunder; if (th && th.at !== seen) { if (seen !== null && now - th.at < 90_000) { flash = 0.5 + th.loud * 0.5; clap = 0.4 + th.loud * 0.6; } seen = th.at; } else if (!th && seen === null) seen = 0;
      if (d.bolt && d.bolt.at !== boltAt) { if (boltAt && now - d.bolt.at < 120_000) { strike(d.bolt.x, d.bolt.z); boltM.opacity = 1; flash = 1; clap = 1; } boltAt = d.bolt.at; }
      flash *= Math.exp(-dt * 5); boltM.opacity *= Math.exp(-dt * 3.2); bolt.visible = boltM.opacity > 0.02;
      return clap;
    },
  };
}
