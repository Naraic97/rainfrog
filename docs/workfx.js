// What comes off the work: sparks, chips, dust, clay, steam. What kind it is follows from what he is really working and how, so new crafts get their own look
// by adding a line to KINDS. Only drawing and a little noise; it changes nothing on the island. The frog cannot change this file.
// n: how many bits a stroke, hz: strokes a second, up/out: how they fly, g: how fast they fall, size, col: colours, life: seconds
// shape: bit (a chip), curl (a shaving), dust, drop, spark, thread. glow: light at the work. smoke: how much. pose: how his hands go. sound: noise it makes
import { struckPair, sparksOf } from './matter.js?v=20261221zzzzzzzzzzzze';
export const KINDS = {
  forge: { n: 26, hz: 1.3, up: 2.1, out: 2.0, g: 5.5, size: 0.034, col: [0xffe9a0, 0xffa63c, 0xff6a1a], life: 0.75, shape: 'spark', glow: 0xff7a26, smoke: 0.2, sound: 'clang' },
  melt: { n: 4, hz: 2, up: 0.9, out: 0.3, g: 3, size: 0.05, col: [0xffc04a, 0xff7a1a], life: 0.6, shape: 'spark', glow: 0xff8a30, smoke: 0.6, sound: 'hiss' },
  quench: { n: 7, hz: 3, up: 1.3, out: 0.5, g: 4, size: 0.04, col: [0xd8eef6, 0xffffff], life: 0.6, shape: 'drop', smoke: 1.6, steam: true, sound: 'hiss' },
  strike: { n: 9, hz: 1.1, up: 1.2, out: 1.5, g: 5, size: 0.026, col: [0xfff1b8, 0xffb648], life: 0.42, shape: 'spark', also: 'knap', sound: 'clack' },
  knap: { n: 6, hz: 1.1, up: 1.1, out: 1.1, g: 7, size: 0.036, col: [0x3c4046, 0x6d7278, 0xb9bcbf], life: 0.8, shape: 'bit', sound: 'clack' },
  chop: { n: 8, hz: 1.2, up: 1.5, out: 1.2, g: 6, size: 0.05, col: [0xd9b27c, 0xc39560, 0x8a6744], life: 1.0, shape: 'bit', sound: 'thock' },
  carve: { n: 3, hz: 1.7, up: 0.6, out: 0.6, g: 2.6, size: 0.085, col: [0xe6c795, 0xd2a86e], life: 1.2, shape: 'curl', sound: 'scrape' },
  shave: { n: 2, hz: 1.7, up: 0.35, out: 0.3, g: 2.6, size: 0.042, col: [0xe6c795, 0xd2a86e], life: 1.0, shape: 'curl', sound: 'scrape' }, // off a small stick
  peel: { n: 2, hz: 1, up: 0.5, out: 0.7, g: 2.4, size: 0.12, col: [0xa88a68, 0xe9e2d2, 0x6f5a41], life: 1.4, shape: 'curl', sound: 'scrape' },
  rub: { n: 4, hz: 3, up: 0.25, out: 0.35, g: 1.5, size: 0.02, col: [0x4a3627, 0x7a5a3c], life: 0.7, shape: 'dust', smoke: 1.5, sound: 'rub' },
  rubdry: { n: 3, hz: 3, up: 0.25, out: 0.35, g: 1.5, size: 0.02, col: [0x8a6a48, 0xa98a62], life: 0.7, shape: 'dust', sound: 'rub' }, // it only grows warm
  ember: { n: 1, hz: 0.4, up: 0.5, out: 0.1, g: -0.2, size: 0.01, col: [0x8d8a86], life: 1, shape: 'dust', smoke: 1.4 }, // he has stopped, and it smokes by itself
  drill: { n: 9, hz: 2.6, up: 0.3, out: 0.5, g: 2.5, size: 0.018, col: [0xcfc6b4, 0xa99a80], life: 0.8, shape: 'dust', sound: 'rub' },
  grind: { n: 14, hz: 1.6, up: 0.35, out: 0.5, g: 0.8, size: 0.024, col: [0xd6d0c2, 0xb7b0a2], life: 1.3, shape: 'dust', sound: 'rub' },
  pound: { n: 12, hz: 1.4, up: 0.8, out: 0.8, g: 3.5, size: 0.026, col: [0xc8bfa8, 0x9d9480], life: 0.8, shape: 'dust', sound: 'thud' },
  char: { n: 13, hz: 1.5, up: 0.5, out: 0.6, g: 1.4, size: 0.024, col: [0x1c1a19, 0x3a3633], life: 1.1, shape: 'dust', sound: 'rub' },
  clay: { n: 3, hz: 1.5, up: 0.5, out: 0.45, g: 5, size: 0.055, col: [0x8b7b6b, 0xa08a74, 0x75685b], life: 0.7, shape: 'drop', pose: 'knead', sound: 'squelch' },
  dig: { n: 8, hz: 1.05, up: 1.7, out: 1.0, g: 6, size: 0.045, col: [0x5a4330, 0x6f543b, 0x46382a], life: 0.95, shape: 'bit', sound: 'dig' },
  weave: { n: 2, hz: 2, up: 0.45, out: 0.5, g: 0.9, size: 0.09, col: [0xc7b873, 0x9aa35c, 0xded3a0], life: 1.5, shape: 'thread', pose: 'bind', sound: 'rustle' },
  hide: { n: 4, hz: 1.8, up: 0.4, out: 0.6, g: 3, size: 0.04, col: [0xe0c9ae, 0xb79673], life: 0.9, shape: 'curl', sound: 'scrape' },
  wash: { n: 14, hz: 1.8, up: 1.0, out: 0.7, g: 5.5, size: 0.028, col: [0xbfe0ea, 0xe8f6fa], life: 0.7, shape: 'drop', pose: 'dip', sound: 'splash' },
  pan: { n: 11, hz: 1.4, up: 0.6, out: 0.7, g: 5, size: 0.026, col: [0xbfe0ea, 0x6b5f50, 0x2a2724], life: 0.7, shape: 'drop', sound: 'splash' },
  feed: { n: 14, hz: 0.6, up: 2.2, out: 0.5, g: -0.4, size: 0.026, col: [0xffb347, 0xff7a26], life: 1.5, shape: 'spark', smoke: 0.5, at: 'fire', sound: 'crackle' },
  blow: { n: 5, hz: 0.7, up: 1.1, out: 0.5, g: -0.2, size: 0.022, col: [0xffc56b, 0xff8a3a], life: 1.0, shape: 'spark', glow: 0xff7a2a, smoke: 0.5, at: 'fire', sound: 'breath' },
  bake: { n: 2, hz: 0.7, up: 1.1, out: 0.2, g: -0.3, size: 0.024, col: [0xffb347], life: 1.2, shape: 'spark', smoke: 0.4, at: 'fire', sound: 'crackle' },
  paint: { n: 3, hz: 1.4, up: 0.35, out: 0.4, g: 4, size: 0.04, col: [0x9c4a2c, 0xd19a3c, 0x2c2724, 0xe9e2d2], life: 0.7, shape: 'drop', sound: 'rub' },
  crush: { n: 5, hz: 1.4, up: 0.7, out: 0.6, g: 4.5, size: 0.042, col: [0x6d8f3a, 0x8fae4e, 0x46632b], life: 0.8, shape: 'bit', sound: 'squelch' },
  sticky: { n: 2, hz: 0.9, up: 0.3, out: 0.3, g: 3, size: 0.05, col: [0xc98a2c, 0xe0a848], life: 0.9, shape: 'drop', sound: 'squelch' },
  tap: { n: 1, hz: 1.2, up: 0.2, out: 0.3, g: 2.5, size: 0.016, col: [0xb7a98a], life: 0.6, shape: 'dust', pose: 'tap', sound: 'thud' },
  slate: { n: 4, hz: 1.6, up: 0.25, out: 0.4, g: 1.2, size: 0.018, col: [0xd7dade, 0xa9adb3], life: 1.0, shape: 'dust', sound: 'scrape' },
  hands: { n: 4, hz: 1.2, up: 0.4, out: 0.5, g: 2.2, size: 0.022, col: [0xb7a98a, 0x8d8268], life: 0.9, shape: 'dust', sound: 'rustle' },
};
const has = (re, s) => re.test(s), METAL = /\b(iron|copper|bronze|tin|metal|steel|gold|silver|ore|nail|ingot)\b/i, STONE = /\b(flint|obsidian|chert|quartz)\b/i, ROCK = /\b(stones?|rocks?|slate|chalk|pebbles?|limestone)\b/i, WOOD = /\b(wood\w*|sticks?|branch\w*|logs?|twigs?|poles?|trees?|trunk|plank|pole|bow)\b/i;
// what is worked, how, and whether there is a fire by him: which kind of work is it?
export function kindOfWork(intent, names = [], fire = false) {
  const s = String(intent || ''), n = (Array.isArray(names) ? names : [names]).join(' '), a = `${s} ${n}`;
  if (fire && has(METAL, a) && has(/\b(hammer\w*|beat\w*|forg\w*|smith\w*|strik\w*|hit\w*|shape|flatten\w*|draw\w* out)\b/i, s)) return 'forge';
  if (fire && has(/\b(melt\w*|smelt\w*|cast\w*|pour\w*)\b/i, s) && has(/\b(iron|copper|bronze|tin|metal|gold|silver|ore|resin|wax|sand|glass)\b/i, a)) return 'melt';
  if (has(/\b(quench\w*|douse|put (?:the )?fire out|put (?:it )?out)\b/i, s) || (has(/\b(hot|glowing)\b/i, a) && has(/\bwater\b/i, s))) return 'quench';
  if (has(/^\W*(?:(?:to|then|and|i will|gently|softly)\s+)*(?:tap|knock on|rap)\w*\b/i, s) && !has(/\bsparks?\b/i, s)) return 'tap';
  if (has(/\b(pan(?:ning|ned)?|swirl\w*)\b/i, s) && has(/\b(gravel|sand|grit|stream|water|gold)\b/i, a)) return 'pan';
  if (has(/\b(blow\w*|fan(?:ning|ned)?|breathe)\b/i, s) && has(/\b(fire|embers?|glow\w*|coals?|flames?|smoke)\b/i, a)) return 'blow';
  // sparks fly only off things that give them, whatever he hopes for
  const struck = has(/\b(strik\w*|struck|hit\w*|knock\w*|bang\w*|sparks?)\b/i, s) && struckPair(names.map((name) => ({ name })), s); if (struck && sparksOf(struck[0].m, struck[1].m).kind === 'hot') return 'strike';
  if (struck && has(/\bsparks?\b/i, s) && has(/\b(strik\w*|struck|hit\w*|knock\w*|bang\w*)\b/i, s)) return struck.some((x) => ['soft', 'loose'].includes(x.m.kind)) ? 'pound' : 'knap';
  if (has(/\b(knap\w*|flak\w+|chip\w*)\b/i, s) || (has(/\b(strik\w*|hit\w*|split\w*|break\w*|crack\w*)\b/i, s) && (has(STONE, a) || (has(ROCK, a) && !has(WOOD, a))))) return 'knap';
  if (has(/\b(rub\w*|spin\w*|twirl\w*|friction|drill\w*)\b/i, s) && has(WOOD, a) && has(/\b(smoke|fire|hot|warm|ember|glow|together)\b/i, s)) return 'rub';
  if (fire && has(/\b(bake|baking|fire it|harden\w*|roast\w*|cook\w*|toast\w*|dry)\b/i, s)) return 'bake';
  if (fire && has(/\b(put|lay|feed\w*|add|throw|set)\b/i, s) && has(/\b(on|onto|in|into|to)\b.*\b(fire|flames?|embers?)\b/i, s)) return 'feed';
  if (has(/\b(paint\w*|dye\w*|stain\w*|colou?r\w*|draw|smear\w*.*\bochre|mark\w* with)\b/i, s)) return 'paint';
  if (has(/\b(dig\w*|dug|scoop\w*|trench|channel|hole in the ground|bury)\b/i, s)) return 'dig';
  if (has(/\b(peel\w*|strip\w*)\b/i, s) || has(/\bbark\b/i, s) && has(/\b(pull|take|cut)\w*\b/i, s)) return 'peel';
  if (has(/\b(scrap\w*|stretch\w*|tan(?:ning|ned)?|flesh)\b/i, s) && has(/\b(hide|skin|leather|pelt|drum)\b/i, a)) return 'hide';
  if (has(/\b(bore|boring|drill\w*|pierc\w*|make a hole|twist\w* .*into)\b/i, s)) return 'drill';
  if (has(/\b(chop\w*|fell|hew\w*|axe|cut\w* (?:the |a |it )?(?:tree|down|log|trunk|branch|length)|split\w*)\b/i, s) && has(WOOD, a)) return 'chop';
  if (has(/\b(carv\w*|whittl\w*|shav\w*|sharpen\w*|scrap\w*|notch\w*|cut\w*|saw\w*|point)\b/i, s) && has(WOOD, a)) return 'carve';
  if (has(/\b(charcoal|charred|soot|ash(?:es)?)\b/i, a) && has(/\b(crush\w*|grind\w*|rub\w*|pound\w*|mark\w*)\b/i, s)) return 'char';
  if (has(/\b(weav\w*|plait\w*|braid\w*|twist\w*|tie|tying|bind\w*|lash\w*|knot\w*|coil\w*|wrap\w*|wind|thread\w*|sew\w*)\b/i, s)) return 'weave';
  if (has(/\b(clay|mud)\b/i, a) && !has(/\b(fired|baked)\b/i, n)) return 'clay';
  if (has(/\b(resin|sap|pitch|wax|glue|gum)\b/i, a)) return 'sticky';
  if (has(/\b(crush\w*|mash\w*|squeez\w*|bruis\w*)\b/i, s) && has(/\b(berr\w+|leaves|leaf|flowers?|roots?|stems?|nettles?|mint|fruit)\b/i, a)) return 'crush';
  if (has(/\b(grind\w*|polish\w*|sand|smooth\w*|sharpen\w*|rub\w*)\b/i, s)) return 'grind';
  if (has(/\b(pound\w*|beat\w*|hammer\w*|crush\w*|smash\w*|strik\w*|hit\w*|knock\w*|tap\w*)\b/i, s)) return 'pound';
  if (has(/\b(wash\w*|rins\w*|soak\w*|dip\w*|wet|fill\w*|float\w*|pour\w*|water)\b/i, s)) return 'wash';
  return 'hands';
}
export function makeWorkFx(THREE, scene, say = () => {}) {
  const N = 150, geo = { bit: new THREE.TetrahedronGeometry(1, 0), curl: new THREE.TorusGeometry(0.62, 0.17, 4, 8, 4.4), dust: new THREE.IcosahedronGeometry(0.7, 0), drop: new THREE.SphereGeometry(0.6, 6, 5), spark: new THREE.BoxGeometry(0.34, 0.34, 1.8), thread: new THREE.BoxGeometry(0.13, 0.13, 2.1) };
  const mats = {}, matOf = (s) => (mats[s] = mats[s] || (s === 'spark' ? new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }) : new THREE.MeshStandardMaterial({ roughness: s === 'drop' ? 0.35 : 0.95, flatShading: s === 'bit', side: THREE.DoubleSide })));
  const pools = {}, O = new THREE.Object3D(), C = new THREE.Color(), V = new THREE.Vector3();
  const pool = (s) => { if (pools[s]) return pools[s]; const m = new THREE.InstancedMesh(geo[s], matOf(s), N); m.frustumCulled = false; m.count = N; for (let i = 0; i < N; i++) { O.scale.setScalar(0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.set(0xffffff)); } scene.add(m); return (pools[s] = { m, next: 0, live: 0, b: Array.from({ length: N }, () => ({ on: false })) }); };
  const puffT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const puffs = Array.from({ length: 9 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); return s; }), light = new THREE.PointLight(0xff7a26, 0, 5, 1.6); scene.add(light);
  let beat = -1, smoke = 0, steam = false;
  function burst(k, at, yaw, floor) { const o = pool(k.shape), few = Math.round(k.n * (0.6 + Math.random() * 0.8)); for (let i = 0; i < few; i++) { const b = o.b[o.next], a = Math.random() * 6.283, r = Math.random(); o.next = (o.next + 1) % N;
    Object.assign(b, { on: true, down: false, t: 0, life: k.life * (0.6 + Math.random() * 0.8), x: at.x + (Math.random() - 0.5) * 0.12, y: at.y, z: at.z + (Math.random() - 0.5) * 0.12, vx: Math.cos(a) * k.out * r + Math.sin(yaw) * k.out * 0.3, vz: Math.sin(a) * k.out * r + Math.cos(yaw) * k.out * 0.3, vy: k.up * (0.5 + Math.random() * 0.8), g: k.g, size: k.size * (0.6 + Math.random() * 0.8), rx: Math.random() * 6, ry: Math.random() * 6, spin: (Math.random() - 0.5) * 14, floor, lies: k.shape === 'bit' || k.shape === 'curl' || k.shape === 'thread' }); o.live = 1; o.m.setColorAt((o.next + N - 1) % N, C.set(k.col[Math.floor(Math.random() * k.col.length)])); } if (o.m.instanceColor) o.m.instanceColor.needsUpdate = true; }
  return {
    // one stroke that has just landed at a spot, with its own noise
    once(w, at, yaw, floor, sound) { const k = w && KINDS[w]; if (k) { burst(k, at, yaw, floor); if (k.also) burst(KINDS[k.also], at, yaw, floor); } if (sound) say(sound); },
    // w: the kind of work, or null. frog: { x, y, z, yaw }. fire: where one burns by him, if one does
    update(t, dt, w, frog, fire) {
      const k = w && KINDS[w], step = Math.min(0.05, dt); let on = 0;
      if (k) { const f = k.at === 'fire' && fire, x = f ? fire.x : frog.x + Math.sin(frog.yaw) * 0.74, z = f ? fire.z : frog.z + Math.cos(frog.yaw) * 0.74, y = frog.y + (f ? 0.3 : w === 'dig' ? 0.08 : 0.42), n = Math.floor(t * k.hz); V.set(x, y, z); on = 1;
        if (n !== beat) { beat = n; if (n % 9 < 7) { burst(k, V, frog.yaw, frog.y); if (k.also) burst(KINDS[k.also], V, frog.yaw, frog.y); if (k.sound) say(k.sound); } } // now and then he stops to look at it
        light.position.set(x, y + 0.25, z); if (k.glow) light.color.set(k.glow); steam = !!k.steam; }
      const beatOn = k ? Math.exp(-((t * k.hz) % 1) * 3) : 0; light.intensity += ((k && k.glow ? 0.9 + 2.2 * beatOn : 0) - light.intensity) * Math.min(1, dt * 14); light.visible = light.intensity > 0.02;
      smoke += ((k && k.smoke ? k.smoke : 0) - smoke) * Math.min(1, dt * 1.5);
      puffs.forEach((s, i) => { s.visible = smoke > 0.03; if (!s.visible) return; const u = (t * (steam ? 0.55 : 0.32) + i / 9) % 1; s.position.set(light.position.x + Math.sin(i * 5 + t * 0.7) * 0.1 * (1 + u * 2), light.position.y - 0.2 + u * (steam ? 1.5 : 1.2), light.position.z + Math.cos(i * 3 + t * 0.6) * 0.1 * (1 + u * 2)); s.scale.setScalar(0.12 + u * (steam ? 0.7 : 0.42)); s.material.color.set(steam ? 0xffffff : 0xc9c6bf); s.material.opacity = Math.sin(u * Math.PI) * Math.min(0.55, 0.32 * smoke); });
      for (const key of Object.keys(pools)) { const o = pools[key]; if (!o.live) continue; let live = 0;
        for (let i = 0; i < N; i++) { const b = o.b[i]; if (!b.on) continue; b.t += step; const left = b.life * (b.lies ? 3.2 : 1) - b.t; if (left <= 0) { b.on = false; O.scale.setScalar(0); O.updateMatrix(); o.m.setMatrixAt(i, O.matrix); continue; } live += 1;
          if (!b.down) { b.vy -= b.g * step; b.x += b.vx * step; b.y += b.vy * step; b.z += b.vz * step; b.rx += b.spin * step; b.ry += b.spin * 0.7 * step; if (b.y < b.floor + 0.025) { b.y = b.floor + 0.025; if (key === 'spark' && b.vy < -0.8) { b.vy *= -0.4; b.vx *= 0.6; b.vz *= 0.6; } else b.down = true; } }
          O.position.set(b.x, b.y, b.z); if (key === 'spark' && !b.down) { V.set(b.x + b.vx, b.y + b.vy, b.z + b.vz); O.lookAt(V); } else O.rotation.set(b.rx, b.ry, 0); O.scale.setScalar(b.size * Math.min(1, left / 0.3)); O.updateMatrix(); o.m.setMatrixAt(i, O.matrix); }
        o.live = live; o.m.instanceMatrix.needsUpdate = true; o.m.visible = live > 0; }
      return on;
    },
  };
}
