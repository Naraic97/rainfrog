// Something he tried, played from beginning to end: he takes it up and looks, does what he did as often and as hard as he did it, sees what came of it, and says so.
// The same steps are used on the island while it happens and for looking at it again later (watch.js). Only drawing: it decides nothing. The frog cannot change this file.
const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); }, mix = (a, b, u) => a + (b - a) * u;
// how long one go of each takes, how often it is done when he did not say, what is heard when it lands, and what flies off it
export const ACT = {
  hit: { beat: 1.35, n: 3, snd: 'thud', fx: 'pound' }, tap: { beat: 0.8, n: 4, snd: 'thud', fx: 'tap', light: 1 }, chop: { beat: 1.7, n: 4, snd: 'thock', fx: 'chop' }, scrape: { beat: 0.95, n: 7, snd: 'scrape', fx: 'carve' }, rub: { beat: 0.6, n: 10, snd: 'rub', fx: 'grind' }, drill: { beat: 0.7, n: 12, snd: 'rub', fx: 'rub' },
  tie: { beat: 1.5, n: 5, snd: 'rustle', fx: 'weave' }, dip: { beat: 2.4, n: 2, snd: 'splash', fx: 'wash' }, bend: { beat: 2.2, n: 2, snd: null }, pull: { beat: 1.8, n: 3, snd: 'rustle' }, blow: { beat: 2.4, n: 2, snd: 'breath' }, taste: { beat: 2, n: 2, snd: null }, smell: { beat: 1.8, n: 2, snd: null }, press: { beat: 1.6, n: 3, snd: null },
  drop: { beat: 2.2, n: 1, snd: 'thud' }, shake: { beat: 0.45, n: 8, snd: 'rustle' }, join: { beat: 2.6, n: 2, snd: null }, look: { beat: 3.2, n: 2, snd: null }, throw: { beat: 2.6, n: 1, snd: null }, shoot: { beat: 3.4, n: 1, snd: 'rustle' },
};
const BOW = 1.6; // the string goes round the stick, and he has it by the end
const TAKE = 3, SEE = 2.6, AFTER = 5.5, LIVE_AFTER = 12;
export const goes = (sc) => Math.max(1, sc.n || (ACT[sc.act] || ACT.look).n);
export const lengthOf = (sc) => TAKE + goes(sc) * (ACT[sc.act] || ACT.look).beat + SEE + AFTER;
// where he is in it, s seconds after it began. Given more time than it needs, he does it over again, with a look in between
export function clock(sc, s, dur = 0) {
  const A = ACT[sc.act] || ACT.look, one = goes(sc) * A.beat, rest = 2.2, after = dur > 40 ? LIVE_AFTER : AFTER, room = Math.max(one, dur - TAKE - SEE - after), times = Math.max(1, Math.floor((room + rest) / (one + rest))), busy = times * (one + rest) - rest;
  if (s < TAKE) return { part: 'take', u: Math.max(0, s) / TAKE, go: 0, h: 0, k: 0 }; s -= TAKE;
  if (s < busy) { const c = s % (one + rest), r = Math.floor(s / (one + rest)); return c < one ? { part: 'do', u: s / busy, go: r * goes(sc) + Math.floor(c / A.beat), h: (c / A.beat) % 1, k: 1 } : { part: 'pause', u: (c - one) / rest, go: (r + 1) * goes(sc) - 1, h: 0, k: 0 }; } s -= busy;
  if (s < SEE) return { part: 'see', u: s / SEE, go: times * goes(sc) - 1, h: 0, k: 0 }; s -= SEE;
  return { part: 'after', u: Math.min(1, s / after), go: times * goes(sc) - 1, h: 0, k: 0 };
}
// up slowly, down fast, and a small bounce where it lands. 1 is right up, 0 is on it
export const LANDS = 0.62;
const swing = (h) => (h < 0.44 ? smooth(h / 0.44) : h < LANDS ? 1 - ((h - 0.44) / (LANDS - 0.44)) ** 2 : 0.13 * Math.sin(Math.min(1, (h - LANDS) / 0.3) * Math.PI));
// Where the two things and his two hands are, as he stands: x to his right hand, y up, z in front of him, in his own size (he is about 2 high)
export function stand(sc, C, t) {
  const F = sc.hard || 1, ground = !!sc.on, W = { x: -0.1, y: ground ? 0.3 : sc.up ? 0.85 : 0.62, z: ground ? 1.75 : sc.up ? 1.7 : 1.36, rx: 0.1, ry: 0, rz: 0 }, T = { x: 0.62, y: 0.72, z: 1.2, rx: 0.1, ry: 0.4, rz: 0 }, doing = C.part === 'do', h = C.h, wob = Math.sin(t * 1.4) * 0.012;
  let bend = 0.06, nod = 0, sway = 0, jolt = 0, lean = 0, puff = 0, mouth = 0, apart = 0, hl = null, hr = null, look = { x: 0.05, y: -0.42 };
  if (C.part === 'take') { const u = smooth(C.u * 1.6); if (!ground) { W.y = mix(0.12, 0.78, u); W.ry = Math.sin(C.u * 5) * 0.35 * u; } T.y = mix(0.1, 0.8, smooth(C.u * 2 - 0.7)); bend = 0.3 * (1 - u) + 0.08; }
  else if (C.part === 'see' || C.part === 'pause') { W.y += ground ? 0 : 0.2; W.ry = Math.sin(C.u * Math.PI * 2) * 0.5; W.rx = 0.25; T.y = 0.42; T.x = 0.85; bend = 0.12; sway = Math.sin(C.u * 6.3) * 0.05; }
  else if (C.part === 'after') { const glad = sc.mood === 'proud', low = sc.mood === 'down'; if (!ground) W.y = glad ? mix(0.8, 1.02, smooth(C.u * 4)) + wob : low ? mix(0.8, 0.4, smooth(C.u * 3)) : 0.72 + wob; W.ry = glad ? Math.sin(t * 1.3) * 0.4 : 0; T.y = 0.4; T.x = 0.85; bend = glad ? -0.05 : low ? 0.2 : 0.05; look = glad ? { x: 0, y: -0.1 } : low ? { x: 0, y: -0.5 } : null; }
  else if (doing) {
    const s = swing(h), a = Math.sin(h * Math.PI * 2), on = smooth(Math.min(h, 1 - h) * 5);
    switch (sc.act) {
      case 'hit': case 'chop': case 'tap': {
        const k = sc.act === 'tap' ? 0.3 : 0.62 + 0.4 * F, top = W.y + 0.2; if (h >= LANDS) jolt = Math.exp(-(h - LANDS) * 16) * F * (sc.act === 'tap' ? 0.3 : 1);
        if (sc.tool) { T.x = mix(W.x + 0.12, 0.5, s); T.y = top + s * 0.95 * k; T.z = mix(W.z - 0.02, 1.02, s * k); T.rx = -0.9 * s * k; T.ry = 0; if (sc.act === 'chop') { hl = [T.x - 0.28, T.y - 0.05, T.z - 0.14]; } }
        else if (!ground) { W.y = 0.16 + s * 0.8 * k; W.rx = -0.5 * s; } // with nothing to hit it with, he knocks the thing itself on the ground
        else hr = [0.1, top + s * 0.7 * k, W.z - 0.15];
        W.y -= sc.tool ? jolt * 0.07 : 0; W.rz = jolt * 0.16 * Math.sin(t * 70); bend = 0.16 - 0.16 * s * k + jolt * 0.08; break; }
      case 'scrape': { const g = h < 0.65 ? h / 0.65 : 1 - (h - 0.65) / 0.35; T.x = mix(0.34, -0.3, smooth(g)); T.y = W.y + 0.13 + (h > 0.65 ? 0.12 * Math.sin(((h - 0.65) / 0.35) * Math.PI) : 0); T.z = W.z + 0.02; T.rx = 0.5; T.ry = 0.2; W.rz = -0.05; bend = 0.16; sway = (g - 0.5) * 0.06; break; }
      case 'rub': T.x = W.x + 0.1 + a * 0.2; T.y = W.y + 0.13; T.z = W.z + Math.cos(h * Math.PI * 2) * 0.06; bend = 0.18; sway = a * 0.03; break;
      case 'drill': { const spin = Math.sin(h * Math.PI * 2) * 5; W.y = 0.14; T.x = W.x + 0.05; T.y = 0.66; T.z = W.z; T.rx = 0; T.rz = Math.PI / 2; T.spin = spin; if (sc.bow) { const saw = Math.sin(h * Math.PI * 2) * 0.34; return done({ W, T, B: { x: T.x + saw, y: 0.62, z: T.z + 0.17, rx: 0, ry: Math.PI, rz: 0 }, L: [T.x, 1.12, T.z - 0.04], R: [T.x + BOW * 0.46 + saw, 0.62, T.z + 0.02], bend: 0.26, sway: saw * 0.08 }); } const down = 0.86 - 0.3 * (((C.go + h) / 3) % 1); hl = [T.x - 0.09, down, T.z - a * 0.13]; hr = [T.x + 0.09, down, T.z + a * 0.13]; bend = 0.24; break; } // the stick stands upright between his palms, which work their way down it
      case 'tie': { const b = h * Math.PI * 2; T.x = W.x + 0.1 + Math.cos(b) * 0.24; T.y = W.y + 0.02 + Math.sin(b) * 0.2; T.z = W.z + 0.04; T.rx = b; bend = 0.14; break; }
      case 'dip': { const d = 0.5 - 0.5 * Math.cos(h * Math.PI * 2); W.y = mix(0.72, 0.06, d); W.rx = 0.4 * d; bend = 0.1 + 0.26 * d; break; }
      case 'bend': { const d = smooth(Math.sin(h * Math.PI)); apart = d * 0.55 * F; W.y = 0.72; hl = [W.x - 0.5, W.y - 0.12 * d, W.z + 0.02 - 0.2 * d]; hr = [W.x + 0.5, W.y - 0.12 * d, W.z + 0.02 - 0.2 * d]; bend = 0.1 + 0.05 * d; break; }
      case 'pull': { const d = smooth(Math.sin(h * Math.PI)); hl = [W.x - 0.3 - 0.14 * d, W.y, W.z]; hr = [W.x + 0.3 + 0.24 * d, W.y + 0.04, W.z]; W.x += 0.03 * d; lean = d * 0.06; bend = 0.08 - 0.1 * d; break; }
      case 'blow': W.y = 0.98; W.z = 1.3; puff = h < 0.55 ? smooth(h / 0.55) : 1 - smooth((h - 0.55) / 0.3); mouth = h > 0.5 ? 0.25 : 0; bend = 0.08 + (h > 0.5 ? 0.07 : 0); break;
      case 'taste': W.y = mix(0.7, 1.02, on); W.z = mix(1.36, 1.2, on); mouth = on * (0.25 + 0.2 * Math.abs(Math.sin(t * 7))); bend = 0.04; break;
      case 'smell': W.y = mix(0.7, 1.12, on); W.z = 1.3; bend = 0.1 * on; nod = Math.sin(t * 14) * 0.012 * on; break;
      case 'press': { const d = smooth(Math.sin(h * Math.PI)); W.y = 0.3; hl = [W.x - 0.14, W.y + 0.36 - 0.18 * d, W.z - 0.08]; hr = [W.x + 0.18, W.y + 0.36 - 0.18 * d, W.z - 0.08]; W.squash = 1 - 0.14 * d; bend = 0.14 + 0.16 * d; break; }
      case 'drop': { const f = Math.max(0, h - 0.4) / 0.6; W.y = h < 0.4 ? 0.95 : Math.max(0.12, 0.95 - f * f * 4.4); hl = [W.x - 0.34, 0.95, W.z - 0.05]; hr = [W.x + 0.34, 0.95, W.z - 0.05]; bend = 0.1 * f; jolt = h > 0.67 ? Math.exp(-(h - 0.67) * 14) : 0; break; }
      case 'shake': W.x += a * 0.08; W.y = 0.92; W.rz = a * 0.2; sway = a * 0.03; look = { x: 0.2, y: -0.2 }; break;
      case 'join': { const u = smooth(Math.min(1, h * 1.5)); T.x = mix(0.66, W.x + 0.14, u); T.y = mix(0.85, W.y + 0.16, u); T.z = mix(1.2, W.z, u); T.ry = mix(0.5, 0, u); bend = 0.14; break; }
      case 'throw': { const u = h; if (sc.tool === null) { /* the thing itself is thrown */ } const back = smooth(Math.min(1, u / 0.45)), fwd = u > 0.45 ? smooth((u - 0.45) / 0.13) : 0, X = sc.tool || ground ? T : W; X.x = 0.72; X.y = mix(0.8, 1.7, back) - 0.25 * fwd; X.z = mix(1.1, 0.25, back) + 1.3 * fwd; X.rx = 0; X.ry = -Math.PI / 2; if (u > 0.56) { const f = (u - 0.56) / 0.44; X.fly = f; X.z = 1.55 + f * 7 * F; X.y = 1.45 + f * 1.1 - f * f * 2.5; hr = [0.6, 0.9, 1.35]; } bend = -0.14 * back + 0.34 * fwd; look = { x: 0.1, y: 0.1 }; break; }
      case 'shoot': { const d = h < 0.6 ? smooth(h / 0.55) : 0; W.x = -0.25; W.y = 1.05; W.z = 1.5; W.rz = Math.PI / 2; W.ry = Math.PI; T.x = -0.18; T.y = 1.05; T.z = 1.55 - 0.42 * d; T.ry = -Math.PI / 2; T.rx = 0; hr = [-0.05, 1.05, 1.24 - 0.3 * d]; hl = [-0.3, 1.05, 1.42]; if (h > 0.6) { const f = (h - 0.6) / 0.4; T.fly = f; T.z = 1.6 + f * 10; T.y = 1.05 + f * 0.7 - f * f * 1.5; } bend = -0.03; look = { x: 0.1, y: 0.05 }; break; }
      default: W.y = 0.82; W.ry = Math.sin(h * Math.PI * 2) * 1.1; W.rx = 0.2 + 0.4 * Math.sin(h * Math.PI * 2 + 1); sway = Math.sin(h * Math.PI * 2) * 0.05; bend = 0.1;
    }
  }
  return done({});
  function done(o) { const free = ground || !sc.work; // the thing stands by itself: his left hand steadies it, or hangs
  return { W, T, B: null, L: hl || [W.x - (free ? 0.2 : 0.3), W.y + (free ? 0.1 : -0.04), W.z - (free ? 0.3 : 0.1)], R: hr || (sc.tool ? [T.x + 0.06, T.y - 0.05, T.z - 0.12] : [W.x + 0.34, W.y - 0.04, W.z - 0.1]), bend, nod, sway: sway + lean, puff, mouth, jolt, apart, look, feel: C.part === 'after' ? sc.mood : C.part === 'see' ? 'curious' : 'busy', ...o }; }
}
// whether something has landed since the last look, and with how much force
export const landed = (sc, was, C) => (C.part === 'do' && was && (sc.act === 'hit' || sc.act === 'chop' || sc.act === 'tap' || sc.act === 'drop') ? C.h >= LANDS && !(was.part === 'do' && was.go === C.go && was.h >= LANDS) : C.part === 'do' && was && was.go !== C.go);
// what a knock sounds like comes from the two things that meet
export function soundOf(sc) {
  const w = `${(sc.on || sc.work || {}).name || ''}`, tl = `${(sc.tool || {}).name || ''}`, hard = /\b(stone|rock|flint|flake|slate|pebble|hoof)\b/i; if (!['hit', 'tap', 'chop', 'drop'].includes(sc.act)) return (ACT[sc.act] || {}).snd || null;
  if (/\b(drum|tabor|tambour)\b/i.test(w)) return /\b(clay|pot)\b/i.test(w) ? 'claydrum' : 'drum'; if (/\b(pot|bowl|cup|clay|tile|brick)\b/i.test(w)) return 'pottery'; if (hard.test(w) && hard.test(tl)) return 'clack'; if (/\b(stick|wood|wooden|log|branch|bark|plank|pole|tree)\b/i.test(w)) return 'thock'; return 'thud';
}
// The two things themselves, on a stage or on the island. build: draws a thing (creations.js). At the end they are what came of it: something new, two halves, or the same
export function makeProps(THREE, scene, build) {
  let key = '', G = {}; const holder = new THREE.Group(); holder.visible = false; scene.add(holder);
  const fit = (o, big, full) => { let g; try { g = build(o); } catch { g = build({ ...o, model: null, art: null }); } const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), m = Math.max(size.x, size.y, size.z), a = new THREE.Group(), b = new THREE.Group(); g.position.sub(mid); b.add(g); a.add(b); b.scale.setScalar(m > big || full ? big / m : 1); a.userData = { inner: b, len: Math.min(m, big), long: size.x >= size.z ? 'x' : 'z' }; return a; };
  const clear = () => { for (const g of Object.values(G)) holder.remove(g); G = {}; };
  return {
    group: holder, get on() { return holder.visible; },
    hide() { if (!holder.visible) return; holder.visible = false; clear(); key = ''; },
    // at: { x, y, z, yaw, size } of the frog; stood: draw what stands on the ground as well (on the island it is there already)
    update(id, sc, S, C, at, stood) {
      if (key !== id) { clear(); key = id; const add = (k, o, big, full) => { if (o) { G[k] = fit(o, big, full); holder.add(G[k]); } }; const long = /\b(spear|javelin)\b/i.test((sc.tool || {}).name || ''), shot = sc.act === 'shoot'; add('work', sc.work, shot ? 2 : 1.05, shot); add('tool', sc.tool, long ? 2.1 : shot ? 1.25 : 1.05, long || shot); add('bow', sc.bow, BOW, true); // a bow is as long as he is wide, and a spear is longer than he is high
        if (stood) add('on', sc.on, 1.5); if (sc.got) add('got', sc.got, 1.05); if (sc.end === 'broke' && sc.work) add('half', sc.work, 1.05); }
      holder.visible = true; holder.position.set(at.x, at.y, at.z); holder.rotation.set(0, at.yaw, 0); holder.scale.setScalar(at.size);
      const late = C.part === 'see' || C.part === 'after', put = (g, P) => { if (!g) return; g.visible = true; g.position.set(P.x, P.y, P.z); g.rotation.set(P.rx || 0, P.ry || 0, P.rz || 0, 'YXZ'); g.userData.inner.rotation.x = P.spin || 0; g.scale.set(1, P.squash || 1, 1); if (P.fly > 0.98) g.visible = false; };
      for (const g of Object.values(G)) g.visible = false;
      if (G.on) put(G.on, S.W); else if (late && G.got) put(G.got, S.W); else if (late && G.half) { put(G.work, { ...S.W, x: S.W.x - 0.26, rz: 0.35 }); put(G.half, { ...S.W, x: S.W.x + 0.26, rz: -0.35 }); for (const k of ['work', 'half']) G[k].scale.x = 0.52; } else { put(G.work, S.W); if (G.work && S.apart) G.work.scale.y = 1 + S.apart * 0.12; }
      if (G.bow) put(G.bow, S.B || { x: 1.0, y: 0.06, z: 1.25, ry: 0.5 });
      if (!(late && sc.got && sc.act !== 'hit' && sc.act !== 'tap' && sc.act !== 'scrape' && sc.act !== 'chop') && !(late && (sc.act === 'throw' || sc.act === 'shoot'))) put(G.tool, S.T);
    },
  };
}
// what he is told to do with himself for it (frog.js)
export const motionOf = (S, k = 1) => ({ play: { k, hands: [S.L, S.R], bend: S.bend, nod: S.nod, sway: S.sway, puff: S.puff, foot: 0, mouth: S.mouth }, gaze: S.look, feel: S.feel });
// his face while he is at it
export const faceFor = (feel, base) => (feel === 'down' ? { ...base, sad: Math.max(base.sad, 0.75) } : feel === 'ouch' ? { ...base, fright: Math.max(base.fright, 0.35), worry: Math.max(base.worry, 0.6) } : base);
// what of it is to be seen now: the piece of work he is at, if the try it belongs to is known
export function sceneNow(p, sim, L, now) {
  const w = L && L.work, seg = p.use === 'work' && !p.hold && !p.sleeping && sim.act && sim.act.segs && sim.act.segs.find((g) => g.use === 'work' && now >= g.start && now < g.end); if (!seg || !w || !w.scene || !(w.scene > seg.start - 15 * 60_000 && w.scene < seg.end)) return null;
  const sc = (L.scenes || []).find((x) => x.at === w.scene); return sc ? { sc, C: clock(sc, (now - seg.start) / 1000, (seg.end - seg.start) / 1000) } : null;
}
