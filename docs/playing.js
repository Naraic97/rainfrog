// Him playing: the thing in his lap, at his mouth or in his hands, and his hands on it at the very moment of each sound. The same list of strokes moves his arms and is
// heard, so what is seen and what is heard cannot come apart. The frog cannot change this file.
import { KINDS, perform, whereIn, lengthOf, soundsIn } from './music.js?v=20261221zzzzzzzv';
import { buildInstrument } from './instrumodels.js?v=20261221zzzzzzzv';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), AHEAD = 0.28;
// for each way of holding a thing: where it is, in front of him, how it is tipped, and how far he is bent over it. His hands go to places on it
const HOLD = {
  lap: { at: [0, 0.05, 1.36], tilt: 0.22, bend: 0.13 }, pot: { at: [0, 0.03, 1.4], tilt: 0.1, bend: 0.1 }, blow: { at: [0, 0.98, 1.03], tilt: 0.55, bend: -0.02 }, shake: { at: [0.5, 0.75, 1.2], tilt: 0.35, bend: 0 }, rub: { at: [0, 0.72, 1.3], tilt: 0, bend: 0.06 },
  clap: { at: [0, 0.8, 1.28], tilt: 0, bend: 0.02 }, strike: { at: [0, 0.3, 1.45], tilt: 0, bend: 0 }, pluck: { at: [0, 0.45, 1.3], tilt: 0.2, bend: 0.05 }, whirl: { at: [0, 0, 0], tilt: 0, bend: -0.03 }, self: { at: null, tilt: 0, bend: 0.02 },
};
export function makePlaying(THREE, scene, ownModel) {
  let tall = 0.3, shk = [0, 0], shown = null, sig = '', on = 0, key = '', evs = [], cursor = 0, round = -9, state = null, whirl = 0; const at = new THREE.Vector3(), rings = [];
  const ringMat = () => new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), hand = [[-0.5, 0.6, 1.1], [0.5, 0.6, 1.1]];
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), ringMat()); m.visible = false; m.rotation.x = -Math.PI / 2; scene.add(m); rings.push({ m, t: 9, vel: 0 }); }
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 5), new THREE.MeshStandardMaterial({ color: 0xc2ab77, roughness: 0.9 })), A0 = new THREE.Vector3(), B0 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); cord.visible = false; scene.add(cord);
  const cordTo = ([hx, hz], hy) => { A0.set(hx, hy, hz); B0.copy(shown.position); cord.position.copy(A0).add(B0).multiplyScalar(0.5); B0.sub(A0); cord.scale.y = B0.length(); cord.quaternion.setFromUnitVectors(UP, B0.normalize()); cord.visible = true; };
  // a pot he pinched himself is the one that he plays, as tall as his hands expect it to be
  const hisPot = (item, s) => { const m = ownModel && ownModel(item); let pot = null; if (m) m.traverse((o) => { if (o.userData.pot) pot = o; }); if (!pot) return null; const g = new THREE.Group(), b = new THREE.Box3(); pot.position.set(0, 0, 0); pot.rotation.set(0, 0, 0); pot.scale.setScalar(1); b.setFromObject(pot); pot.scale.setScalar(0.74 / Math.max(0.2, b.max.y - b.min.y)); g.add(pot); g.scale.setScalar(s.size || 1); g.userData.kind = 'pot'; return g; };
  const drop = () => { cord.visible = false; if (shown) scene.remove(shown); shown = null; sig = ''; };
  function hold(play) {
    const s = play.sound, k = `${play.item.id}|${JSON.stringify(s)}`; if (k === sig) return; drop(); sig = k; if (s.kind === 'self') return;
    shown = (['drum', 'shell', 'struck'].includes(s.kind) && ownModel && ownModel(play.item)) || (s.kind === 'pot' && hisPot(play.item, s)) || buildInstrument(THREE, s); shown.userData.own = !shown.userData.kind; { const b = new THREE.Box3().setFromObject(shown), h = b.max.y - b.min.y; tall = h / (s.size || 1); shown.userData.low = b.min.y; } scene.add(shown);
  }
  return {
    get item() { return state && state.item ? state.item.id : null; },
    // p: what he is doing. frog: where he is and which way he faces. Returns what his body does about it, or null
    update(t, dt, p, f, now, near = 1) {
      const play = p && p.use === 'play' ? p.play : null; on += ((play ? 1 : 0) - on) * (1 - Math.exp(-dt * 5)); state = play || null;
      for (const r of rings) { if (r.t > 1) { r.m.visible = false; continue; } r.t += dt * 1.9; r.m.visible = true; r.m.scale.setScalar(0.18 + r.t * (0.5 + r.vel * 0.5)); r.m.material.opacity = Math.max(0, 1 - r.t) * 0.34 * r.vel; }
      if (!play) { if (on < 0.03) drop(); if (key) { key = ''; window.dispatchEvent(new CustomEvent('rf-music', { detail: { stop: true } })); } return on > 0.03 ? { k: on, hands: hand, bend: 0, sway: 0, puff: 0, foot: 0, nod: 0 } : null; }
      hold(play); const s = play.sound, K = KINDS[s.kind], H = HOLD[K.pose], w = whereIn(play, now - play.start), k0 = `${play.start}`; if (key !== k0) { key = k0; round = -9; }
      if (w.round !== round) { round = w.round; evs = round >= 0 && w.t < lengthOf(play.tune) + 1.4 ? perform(play.tune, s, play.ease, `${play.start}:${round}`) : []; cursor = evs.findIndex((e) => e.t >= w.t - 0.02); if (cursor < 0) cursor = evs.length; if (evs.length) window.dispatchEvent(new CustomEvent('rf-music', { detail: { warm: evs, sound: s } })); }
      while (cursor < evs.length && evs[cursor].t < w.t + AHEAD) { const e = evs[cursor++]; window.dispatchEvent(new CustomEvent('rf-music', { detail: { sound: s, hit: e, inS: e.t - w.t, near } })); }
      // where each hand is: it lifts before a stroke and is down on it at the moment of the sound
      let foot = 0, blowing = 0, humming = 0, last = null, pitch = 0; const best = [0, 0], edge = [0, 0], span = 0.16;
      for (const e of evs) { const d = w.t - e.t; if (d < -0.4) break; if (e.by === 'foot') { if (d > -0.16 && d < 0.05) foot = Math.max(foot, Math.sin(Math.PI * clamp((d + 0.16) / 0.21, 0, 1))); continue; } if (e.by === 'mouth') { if (d > -0.05 && d < e.dur) humming = 1; continue; } if (d >= -0.03 && d < e.dur) { last = e; if (K.pose === 'blow') { blowing = 1; pitch = Number(e.v) || 1; } } if (d > 0.35) continue;
        const i = e.by === 0 ? 0 : 1, lift = d < 0 ? Math.sin(Math.PI * clamp((d + span * 1.7) / (span * 1.7), 0, 1)) * (0.35 + 0.65 * e.vel) : -Math.exp(-d / 0.07) * 0.38 * e.vel; if (Math.abs(lift) > Math.abs(best[i])) { best[i] = lift; edge[i] = ['e', 's', 'k'].includes(e.v) ? 1 : 0; } if (d >= 0 && d < dt * 1.5 + 0.02 && !e.seen) { e.seen = 1; const r = rings.find((x) => x.t > 1); if (r && K.pose !== 'blow') { r.t = 0; r.vel = e.vel; r.m.position.copy(at); r.m.position.y += 0.22; } } }
      const beat = w.round >= 0 ? w.t : 0, sz = (s.size || 1) / (f.scale || 1), T = [[0, 0, 0], [0, 0, 0]], P = H.at || [0, 0.8, 1.2]; let sway = Math.sin(beat * 1.5) * 0.045, bend = H.bend, nod = last ? 0.05 * last.vel : 0; const d0 = last ? w.t - last.t : 9, v = last && last.v, up = (i) => Math.max(0, best[i]), dn = (i) => Math.max(0, -best[i]);
      const note = (n) => { const c = s.notes || 4; return (n - 1 - (c - 1) / 2) * 0.15 * sz; };
      if (K.pose === 'lap' || K.pose === 'strike') { const row = ['stones', 'bars', 'chimes'].includes(s.kind), top = (row ? (s.kind === 'chimes' ? 0.45 : 0.13) : s.kind === 'slit' ? 0.36 : tall) * sz; for (const i of [0, 1]) { const S = i ? 1 : -1, e = evs.find((q) => q.by === i && w.t < q.t + 0.12 && q.t - w.t < 0.6), x = row ? (e ? note(Number(e.v)) : S * 0.24) : s.kind === 'slit' ? S * 0.3 : S * (0.09 + 0.17 * edge[i]) * sz; T[i] = [x, P[1] + top + 0.13 + up(i) * 0.42 - dn(i) * 0.2, P[2] - 0.05 - up(i) * 0.12 + (row ? 0.06 : 0)]; } }
      else if (K.pose === 'pot') { const open = (v === 'd' ? clamp(d0 / 0.16, 0, 1) : v === 'g' ? clamp(d0 / 0.5, 0, 1) : 1), on2 = v === 'd' || v === 'g' ? 1 - Math.sin(Math.PI * 0.5 * open) : 0, soon = evs.find((q) => ['d', 'g'].includes(q.v) && q.t > w.t && q.t - w.t < 0.22), shut = soon ? 1 - (soon.t - w.t) / 0.22 : on2; T[1] = [(0.24 + 0.2 * (1 - shut)) * sz, P[1] + (0.27 + 0.05 * (1 - shut)) * sz, P[2] + (0.3 + 0.16 * (1 - shut)) * sz]; T[0] = v === 'k' && d0 < 0.3 ? [-0.14 * sz, P[1] + 0.62 * sz + up(0) * 0.2, P[2]] : [-(0.36 + up(0) * 0.3 + up(1) * (soon ? 0 : 0.2)) * sz, P[1] + 0.32 * sz, P[2] + 0.02]; }
      else if (K.pose === 'blow') { const n = s.notes || 3, l = (s.kind === 'panpipe' || s.kind === 'horn' ? 0.16 : s.kind === 'whistle' ? 0.12 : 0.3) * sz, wd = s.kind === 'panpipe' ? 0.13 * sz : s.kind === 'horn' ? 0.17 * sz : 0.05, tap = Math.sin(w.t * 11) * 0.012; for (const i of [0, 1]) { const S = i ? 1 : -1, z = l * (i ? 1.25 : 0.72); T[i] = [S * wd, P[1] - Math.sin(H.tilt) * z - 0.02 + tap * S * blowing, P[2] + Math.cos(H.tilt) * z]; } sway = Math.sin(beat * 1.1) * 0.08; bend += -0.06 * (pitch / n) * blowing; }
      else if (K.pose === 'shake') { const q = v === 'w' && d0 < last.dur ? [Math.cos(w.t * 15) * 0.09, Math.sin(w.t * 15) * 0.09] : [0, (up(0) + up(1) - dn(0) - dn(1)) * 0.3]; shk = q; T[1] = [P[0] + q[0], P[1] + 0.1 + q[1], P[2] - 0.05]; T[0] = [-0.72, 0.42, 0.72]; }
      else if (K.pose === 'rub') { const u = last ? clamp(d0 / Math.max(0.14, last.dur * 0.7), 0, 1) : 0.5, go = v === 'k' ? 1 - u : u; if (s.kind === 'friction') { T[1] = [0.05, 0.62 * sz + go * 0.2, P[2]]; T[0] = [-0.3 * sz, 0.24, P[2]]; } else { T[0] = [-0.42 * sz, P[1], P[2]]; T[1] = [(-0.12 + go * 0.4) * sz, P[1] + 0.12, P[2]]; } }
      else if (K.pose === 'clap') { const q = Math.max(up(0), up(1)); for (const i of [0, 1]) T[i] = [(i ? 1 : -1) * (0.1 + q * 0.34), P[1] + q * 0.08, P[2]]; shk = [q, 0]; }
      else if (K.pose === 'pluck') { const n = Number(v) || 1; T[0] = s.kind === 'bow' ? [(-0.36 + 0.07 * n) * sz, P[1] + 0.05, P[2]] : [-0.3 * sz, P[1] + 0.05, P[2]]; T[1] = [0.12 * sz, P[1] + 0.1 + (d0 < 0.2 ? Math.sin(Math.PI * d0 / 0.2) * 0.12 : 0) + up(1) * 0.06, P[2] + 0.02 - (s.kind === 'strings' ? 0 : 0.05)]; }
      else if (K.pose === 'whirl') { whirl += dt * Math.PI * 2 * (last ? (v === 'r' ? 2.4 + 2.2 * clamp(d0 / last.dur, 0, 1) : 1.7) : 0.5); T[1] = [0.55 + Math.cos(whirl) * 0.13, 2.25, 0.35 + Math.sin(whirl) * 0.13]; T[0] = [-0.85, 0.45, 0.4]; }
      else if (v === 'p') for (const i of [0, 1]) T[i] = [(i ? 1 : -1) * 0.3, 0.62, 1.13 + up(i) * 0.3]; else if (v === 'c' || !last) { const soon = Math.max(up(0), up(1)); for (const i of [0, 1]) T[i] = [(i ? 1 : -1) * (0.05 + (d0 < 0.12 ? 0 : 0.2) + soon * 0.3), 0.95, 1.22]; } else for (const i of [0, 1]) T[i] = [(i ? 1 : -1) * 0.75, 0.5, 0.75];
      if (s.kind === 'self') { const soon = evs.find((q) => q.v === 's' && q.t > w.t && q.t - w.t < 0.2); if (soon) foot = Math.max(foot, 1 - (soon.t - w.t) / 0.2); if (v === 'r' && d0 < 0.4) blowing = 0.9 * (1 - d0 / 0.4); }
      // the thing itself
      if (shown) { const c = Math.cos(f.yaw), n = Math.sin(f.yaw), [x, y, zz] = H.at, sc = f.scale || 1; shown.visible = on > 0.35; const wx = (lx, lz) => [f.x + (lx * c + lz * n) * sc, f.z + (-lx * n + lz * c) * sc];
        shown.rotation.order = 'YXZ'; if (K.pose === 'whirl') { const R = 1.5, a = whirl, [px, pz] = wx(0.55 + Math.cos(a) * R, 0.35 + Math.sin(a) * R); shown.position.set(px, f.y + 2.3 * sc, pz); shown.rotation.set(0.12, f.yaw - a + Math.PI / 2 + Math.PI / 2, w.t * 31); cordTo(wx(T[1][0], T[1][2]), f.y + T[1][1] * sc); } else {
          const jolt = (dn(0) + dn(1)) * 0.02, dx = K.pose === 'shake' ? shk[0] : 0, dy = K.pose === 'shake' ? shk[1] : 0, [px, pz] = wx(x + dx, zz); shown.position.set(px, f.y + (y + dy - jolt) * sc - (shown.userData.own ? shown.userData.low : 0), pz); shown.rotation.set(K.pose === 'shake' ? 0.5 - dy * 1.2 : H.tilt, f.yaw, s.kind === 'horn' ? 0.3 : 0); cord.visible = false;
          if (s.kind === 'clappers') for (const n2 of ['left', 'right']) { const q = shown.getObjectByName(n2); if (q) q.position.x = (n2 === 'left' ? -1 : 1) * (0.034 + shk[0] * 0.24); } }
        at.copy(shown.position); if (!shown.userData.own && s.notes && last) { const q = shown.getObjectByName(`n${last.v}`); if (q && ['stones', 'bars', 'chimes'].includes(s.kind)) q.position.y += Math.sin((w.t - last.t) * 60) * 0.004 * Math.exp(-(w.t - last.t) * 9); } } else at.set(f.x + Math.sin(f.yaw) * 0.9, f.y + 0.5, f.z + Math.cos(f.yaw) * 0.9);
      if (!shown || K.pose !== 'whirl') cord.visible = false; const e = 1 - Math.exp(-dt * 38); for (const i of [0, 1]) for (const a of [0, 1, 2]) hand[i][a] += (T[i][a] - hand[i][a]) * e;
      return { k: on, hands: hand, bend, sway, nod, foot, puff: Math.max(blowing * 0.75, humming * 0.35 + humming * Math.sin(w.t * 9) * 0.05), blow: blowing };
    },
  };
}
export const soundsOf = soundsIn;
