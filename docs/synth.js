// The sound of his instruments, worked out from how each one really makes it: a skin rings in several ways at once and drops in pitch as it is let go, a pot breathes
// through its hole, a tube holds a column of air, a string is a wave going to and fro. Every sound is made once as plain numbers (so it can be checked without
// any speakers), kept, and played from there. The frog cannot change this file.
import { hash, isRaw } from './music.js?v=20261221zzzzzzzzzzzzf';
const TAU = Math.PI * 2, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dice = (seed) => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
// add one ringing tone: f may slide from f*(1+bend) down to f
function ring(out, sr, f, amp, decay, { at = 0, bend = 0, fall = 0.03, attack = 0.0015, phase = 0 } = {}) {
  const i0 = Math.floor(at * sr), n = Math.min(out.length, i0 + Math.floor(sr * decay * 7)); let ph = phase; const dt = 1 / sr;
  for (let i = i0; i < n; i++) { const t = (i - i0) * dt; ph += TAU * f * (1 + bend * Math.exp(-t / fall)) * dt; out[i] += Math.sin(ph) * amp * Math.exp(-t / decay) * (t < attack ? t / attack : 1); }
}
// a burst of rustle through a narrow window of pitch
function hiss(out, sr, R, f, q, amp, decay, { at = 0, attack = 0.0008, shape = null, len = 0 } = {}) {
  const i0 = Math.floor(at * sr), n = Math.min(out.length, i0 + Math.floor(sr * (len || decay * 7))), w = TAU * clamp(f, 30, sr * 0.45) / sr, a = Math.sin(w) / (2 * q), a0 = 1 + a, b0 = a / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - a) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = i0; i < n; i++) { const t = (i - i0) / sr, x = R() * 2 - 1, y = b0 * x - b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] += y * amp * (shape ? shape(t) : Math.exp(-t / decay) * (t < attack ? t / attack : 1)); }
}
// a plucked string: a burst sent round and round a loop, losing its brightness as it goes
function string(out, sr, R, f, amp, decay, bright, pluck = 0.18) {
  const N = sr / f, n = Math.floor(N), fr = N - n, buf = new Float32Array(n + 1), keep = Math.pow(0.001, 1 / (f * decay)); let lp = 0; const k = 0.25 + 0.7 * bright;
  for (let i = 0; i <= n; i++) { lp += k * ((R() * 2 - 1) - lp); buf[i] = lp; } const p = Math.max(1, Math.floor(n * pluck)), b2 = Float32Array.from(buf); for (let i = 0; i <= n; i++) buf[i] = b2[i] - b2[(i + p) % (n + 1)]; // plucked away from the middle
  let m = 0, last = 0, dc = 0; for (let i = 0; i < out.length; i++) { const a = buf[m], b = buf[(m + 1) % (n + 1)], y = a * (1 - fr) + b * fr; const v = (y * (0.5 + bright * 0.42) + last * (0.5 - bright * 0.42)) * keep; last = y; buf[m] = v; m = (m + 1) % (n + 1); dc += 0.002 * (y - dc); out[i] += (y - dc) * amp; }
}
// how loud it is through a held note: a start, a long middle and an end
const held = (dur, up, down) => (t) => (t < up ? t / up : t > dur - down ? Math.max(0, (dur - t) / down) : 1);
const SKIN = [[1, 1, 1], [1.594, 0.55, 0.62], [2.136, 0.36, 0.5], [2.296, 0.3, 0.42], [2.653, 0.2, 0.36], [2.918, 0.16, 0.3], [3.5, 0.1, 0.24]];
const STEPS = [0, 2, 4, 7, 9, 12, 14], semis = (k) => 2 ** (k / 12);
// notes put there by eye and not by a rule: each a little off, always the same amount
const degree = (n, s) => semis(STEPS[clamp(n - 1, 0, 6)] + ((hash(`${s.tune}:${n}`) % 41) - 20) / 100 * (s.rough ? 3 : 1));

// v: which sound. dur: how long it is held, for those that can be. vary: 0 to 2, so that the same stroke twice is never quite the same
export function render(s, v, dur = 0.4, sr = 44100, vary = 0) {
  const R = dice(hash(`${s.kind}|${v}|${s.tune}|${vary}`)), z = s.size, slack = s.slack || 0, n = Number(v) || 0, K = s.kind, make = (len) => new Float32Array(Math.floor(sr * len)), wob = 1 + (vary - 1) * 0.008; let o;
  const wall = { fired: [1, 1], clay: [0.82, 0.3], stone: [1.25, 0.5], wood: [0.7, 0.42], bone: [1.1, 0.4], shell: [1.3, 0.6], metal: [1.4, 3.4], reed: [0.75, 0.22] }[s.stuff] || [1, 0.5]; // how high and how long the stuff itself rings
  if (v === 'foot') { o = make(0.35); ring(o, sr, 62, 0.75, 0.05, { bend: 0.7, fall: 0.02 }); hiss(o, sr, R, 240, 0.8, 0.8, 0.03); }
  else if (/^h\d$/.test(v)) { // his own voice, with the mouth shut: a small round body and not much of a chest
    const f = 196 * semis(STEPS[Number(v[1]) - 1]) * wob, L = dur + 0.12; o = make(L); const env = held(L, 0.07, 0.14); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; ph += TAU * f * (1 + 0.006 * Math.sin(TAU * 5.1 * t) * Math.min(1, t * 2.5) - 0.03 * Math.exp(-t / 0.05)) / sr; o[i] = (Math.sin(ph) + 0.42 * Math.sin(2 * ph + 0.4) + 0.16 * Math.sin(3 * ph) + 0.05 * Math.sin(4 * ph)) * 0.34 * env(t); } hiss(o, sr, R, 500, 1, 0.02, 1, { shape: env, len: L });
  } else if (K === 'drum' || K === 'friction' && false) {
    const base = 118 / z * (1 - 0.32 * slack) * wob, long = (s.stuff === 'clay' || s.stuff === 'fired' ? 0.34 : 0.25) * z * (1 - 0.72 * slack); o = make(1.3);
    const hit = (amp, mix, dec, bend) => SKIN.forEach(([r, a, d], i) => ring(o, sr, base * r, amp * a * mix(i), long * d * dec, { bend, fall: 0.028, phase: i * 0.7 }));
    if (v === 'd') { hit(0.95, (i) => (i === 0 ? 1 : i === 3 ? 0.7 : 0.28), 1.1, 0.2); hiss(o, sr, R, 420, 0.7, 0.8 * (1 - 0.5 * slack), 0.012); ring(o, sr, base * 0.62, 0.3, long * 0.7); }
    else if (v === 'e') { hit(0.62, (i) => (i === 0 ? 0.16 : 1.25), 0.95, 0.05); hiss(o, sr, R, 2100, 0.9, 0.55 * (1 - 0.6 * slack), 0.012); }
    else if (v === 's') { hit(0.4, (i) => (i < 2 ? 0.4 : 1.6), 0.4, 0.1); hiss(o, sr, R, 2900, 0.7, 1.7 * (1 - 0.75 * slack), 0.026); hiss(o, sr, R, 1200, 1.2, 0.8, 0.018); }
    else if (v === 'm') { hit(0.8, (i) => (i === 0 ? 1 : 0.3), 0.17, 0.3); hiss(o, sr, R, 330, 0.8, 0.8, 0.018); }
    else for (let k = 0; k < 5; k++) { const at = k * 0.052 + R() * 0.006, g = 0.24 + 0.11 * k; SKIN.slice(0, 5).forEach(([r, a, d], i) => ring(o, sr, base * r * 1.02, g * a * (i ? 0.9 : 0.4), long * d * 0.5, { at })); hiss(o, sr, R, 2300, 1, g * 0.8, 0.009, { at }); }
  } else if (isRaw(s)) { // clay that has only dried and never been in a fire hardly sounds at all, whatever has been made of it: a dead pat, a little grit, and a crumb or two coming away
    o = make(0.6); const low = (1 - 0.3 * slack) * (0.92 + (s.tune % 100) / 620) * wob / z, dry = 1 - 0.85 * slack, puff = K === 'pot' && (v === 'd' || v === 'g');
    const pat = (sharp, amp = 1, at = 0) => { // sharp: struck at an edge or a neck, where it is thinner
      hiss(o, sr, R, (sharp ? 900 : 520) * low, 0.6, amp, sharp ? 0.005 : 0.011, { at, attack: 0.0025 }); hiss(o, sr, R, (sharp ? 2100 : 1000) * low, 0.5, (sharp ? 0.3 : 0.12) * dry * amp, 0.004, { at, attack: 0.0012 });
      for (let k = 0; k < 4; k++) hiss(o, sr, R, 1200 + 1300 * R(), 1.5, (0.02 + 0.05 * R()) * dry * amp, 0.0025, { at: at + 0.016 + 0.036 * R() });
    }, sharp = K === 'pot' ? v === 'k' : K === 'clappers' || v === 'e' || v === 'k' || n > 2;
    if (K === 'pot' && v === 'r') for (let k = 0; k < 4; k++) pat(k % 2, 0.5 + 0.15 * k, k * 0.066 + R() * 0.006);
    else if (puff) { pat(false, 0.55); hiss(o, sr, R, 300 * low, 0.7, 0.35, v === 'g' ? 0.05 : 0.022, { at: 0.004, attack: 0.012 }); } // the walls drink up the air that would have swung in it
    else pat(sharp);
    const soft = 1 - Math.exp(-TAU * (sharp ? 1500 : 950) / sr); let a = 0, b = 0; for (let i = 0; i < o.length; i++) { a += soft * (o[i] - a); b += soft * (a - b); o[i] = b; } // it takes the edge off everything
  } else if (K === 'pot') {
    const air = 92 / z * wob, clay = 640 / z * wall[0] * wob, dull = slack ? 0.15 : wall[1], tap = (amp, at = 0, up = 1) => { [1, 1.52, 2.11, 2.64, 3.37].forEach((r, i) => ring(o, sr, clay * r * up, amp * [0.55, 0.42, 0.26, 0.16, 0.1][i], (0.13 - i * 0.017) * (0.25 + dull) * (s.rough ? 0.6 : 1), { at })); hiss(o, sr, R, 1900 * up, 1.2, amp * 0.7, 0.006, { at }); };
    // the hand shuts the hole and springs away: the air inside swings, and climbs as the hole opens
    const breath = (rise, open, long, amp) => { let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, u = 1 - Math.exp(-t / open), f = air * (1 + rise * u); ph += TAU * f / sr; const e = Math.min(1, t / 0.006) * Math.exp(-t / long); o[i] += (Math.sin(ph) + 0.2 * Math.sin(2 * ph) * Math.exp(-t / 0.05)) * amp * e; } };
    o = make(1.5); if (v === 't') tap(0.7); else if (v === 'k') { tap(0.7, 0, 1.55); breath(0.2, 0.02, 0.07, 0.25); } else if (v === 'd') { breath(0.42, 0.05, 0.26, 1); tap(0.12); hiss(o, sr, R, 260, 0.7, 0.7, 0.02); } else if (v === 'g') { breath(1.15, 0.24, 0.42, 0.95); hiss(o, sr, R, 240, 0.7, 0.5, 0.02); } else for (let k = 0; k < 4; k++) tap(0.3 + 0.1 * k, k * 0.066 + R() * 0.006, 1 + (k % 2) * 0.12);
  } else if (K === 'struck') { o = make(1.6); const f = (v === 'd' ? 205 : 330) / z * wall[0] * wob; [1, 1.83, 2.71, 4.2].forEach((r, i) => ring(o, sr, f * r, [0.8, 0.3, 0.16, 0.08][i], (0.05 + 0.3 * wall[1]) / (1 + i * 0.8) * (1 - 0.6 * slack))); hiss(o, sr, R, 1100, 1, 0.6, 0.009); }
  else if (K === 'shell') { // no skin, so nothing that swings and no note to it: a finger on a thick wall that stops almost as soon as it starts. Several ways of ringing at odd distances, none of them the main one, and damp clay swallows most of that too
    o = make(0.3); const rim = v !== 'd', f = (rim ? 1180 : 430) / z * wall[0] * wob * (0.94 + (s.tune % 100) / 830) * (1 - 0.3 * slack), long = (rim ? 0.0065 : 0.013) * (0.6 + 1.2 * wall[1]) * (1 - 0.55 * slack), grit = 1 - 0.75 * slack;
    [[1, 0.42, 1], [1.47, 0.4, 0.85], [2.09, 0.3, 0.7], [2.83, 0.2, 0.55], [3.96, 0.1, 0.4]].forEach(([r, a, d], i) => ring(o, sr, f * r, a * (i > 1 ? grit : 1), long * d, { attack: 0.0004, phase: i * 1.3 }));
    hiss(o, sr, R, rim ? 2600 : 760, 0.9, rim ? 0.9 : 1.3, rim ? 0.003 : 0.007, { attack: 0.0003 }); hiss(o, sr, R, rim ? 5200 : 3100, 0.8, 0.45 * grit, 0.002, { attack: 0.0002 }); // the fingertip, and the dry face of the clay
  }
  else if (K === 'slit') { o = make(0.9); const f = { d: 172, e: 236, k: 520 }[v] / z * wob; [1, 2.76, 4.9].forEach((r, i) => ring(o, sr, f * r, [0.85, 0.25, 0.1][i], (v === 'k' ? 0.05 : 0.17) / (1 + i * 1.4), { bend: 0.02 })); ring(o, sr, f * 1.012, 0.3, 0.12); hiss(o, sr, R, 900, 1, 0.7, 0.008); }
  else if (K === 'rattle') { // grains thrown against a wall, each one a tiny knock
    const L = v === 'w' ? Math.max(0.6, dur) : v === 'k' ? 0.16 : 0.3; o = make(L + 0.12); const hz = (s.stuff === 'clay' || s.stuff === 'fired' ? 2700 : s.stuff === 'metal' ? 5200 : 3900) / Math.sqrt(z), N = v === 'w' ? Math.floor(L * 210) : v === 'k' ? 26 : 46; for (let k = 0; k < N; k++) { const u = R(), at = v === 'w' ? u * L : v === 'k' ? 0.03 + u * u * 0.06 : 0.02 + Math.pow(u, 0.6) * 0.17, g = v === 'w' ? 0.28 * Math.sin(Math.PI * u) + 0.06 : 0.55 * Math.exp(-Math.abs(at - 0.11) / 0.06); hiss(o, sr, R, hz * (0.7 + R() * 0.8), 5, g * (0.5 + R()) * 1.7, 0.006, { at }); }
  } else if (K === 'rasp') { const L = v === 's' ? 0.34 : 0.15; o = make(L + 0.1); const N = v === 's' ? 19 : 10; for (let k = 0; k < N; k++) { const u = k / N, at = (v === 's' ? Math.pow(u, 0.85) : u) * L; hiss(o, sr, R, (1500 + 900 * u) * wall[0], 4, 0.9 * (0.6 + 0.4 * Math.sin(Math.PI * u)), 0.007, { at }); ring(o, sr, 760 * wall[0] * (1 + u * 0.2), 0.16, 0.012, { at }); } }
  else if (K === 'clappers') { o = make(0.4); const f = 1650 / z * wall[0] * wob; [1, 1.38, 2.62].forEach((r, i) => ring(o, sr, f * r, [0.7, 0.5, 0.2][i], (v === 'm' ? 0.012 : 0.05) * (0.5 + wall[1]))); hiss(o, sr, R, 3200, 1, 0.8, 0.005); }
  else if (['stones', 'bars', 'chimes'].includes(K)) {
    const f = { stones: 590, bars: 262, chimes: 880 }[K] / z * degree(n, s) * wob, M = { stones: [[1, 0.8, 0.5], [2.71, 0.3, 0.24], [5.15, 0.13, 0.1]], bars: [[1, 0.9, 0.3], [3.9, 0.2, 0.08], [9.2, 0.07, 0.03]], chimes: [[1, 0.6, 1], [2.4, 0.4, 0.7], [4.1, 0.2, 0.4], [6.3, 0.1, 0.2]] }[K], q = K === 'chimes' ? 0.35 + wall[1] * 0.45 : 1; o = make(clamp(M[0][2] * q * 5, 0.8, 4)); M.forEach(([r, a, d]) => { ring(o, sr, f * r, a, d * q); ring(o, sr, f * r * 1.0035, a * 0.3, d * q); }); hiss(o, sr, R, K === 'bars' ? 1100 : 3400, 1, 0.5, 0.005);
  } else if (['flute', 'whistle', 'panpipe'].includes(K)) {
    const f = { flute: 392, whistle: 1040, panpipe: 330 }[K] / z * degree(n, s), L = dur + 0.1, br = { flute: 0.1, whistle: 0.06, panpipe: 0.2 }[K] * (s.stuff === 'reed' ? 1.25 : 1) * (s.rough ? 2.2 : 1), H = K === 'panpipe' ? [1, 0.06, 0.24, 0.02, 0.06] : K === 'whistle' ? [1, 0.12, 0.04] : [1, 0.32, 0.14, 0.06, 0.03]; o = make(L); const env = held(L, 0.045, 0.09); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, vib = Math.sin(TAU * 4.9 * t) * clamp((t - 0.22) * 2.6, 0, 1); ph += TAU * f * (1 + 0.005 * vib - 0.035 * Math.exp(-t / 0.022)) / sr; let y = 0; for (let h = 0; h < H.length; h++) y += H[h] * Math.sin(ph * (h + 1)); o[i] = y * 0.4 * env(t) * (1 + 0.1 * vib); } hiss(o, sr, R, f * 1.02, 6, br * 5, 1, { shape: env, len: L }); hiss(o, sr, R, f * 3.2, 1, br * 0.8, 1, { shape: env, len: L }); hiss(o, sr, R, 2600, 0.8, br * 3.4, 0.022);
  } else if (K === 'horn') {
    const f = 152 / z * [1, 1.5, 2][clamp(n - 1, 0, 2)], L = Math.max(0.35, dur) + 0.18; o = make(L); const env = held(L, 0.09, 0.2); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, e = env(t), br = 0.35 + 0.65 * e; ph += TAU * f * (1 + 0.004 * Math.sin(TAU * 4.3 * t) - 0.05 * Math.exp(-t / 0.05)) / sr; let y = 0; for (let h = 1; h <= 11; h++) y += Math.sin(ph * h) * Math.pow(0.4 + 0.42 * br, h - 1) / (1 + 0.12 * h); o[i] = y * 0.24 * e; } hiss(o, sr, R, 900, 0.8, 0.12, 1, { shape: env, len: L });
  } else if (K === 'bow') { o = make(clamp(0.7 + dur, 0.9, 2.4)); const f = 98 / z * semis([0, 3, 5, 7, 10][clamp(n - 1, 0, 4)]) * (1 - 0.1 * slack) * wob; string(o, sr, R, f, 0.9, 1.5 * (1 - 0.7 * slack), 0.62, 0.12); let a = 0, b = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, w = TAU * (420 + 520 * Math.exp(-t / 0.35)) / sr; a += w * (o[i] - a - 0.25 * b); b += w * a; o[i] = o[i] * 0.45 + b * 0.75; } hiss(o, sr, R, 1300, 1, 0.3, 0.005); } // the mouth of the pot, or his own, shapes it as it dies away
  else if (K === 'strings') { o = make(clamp(1 + dur, 1.2, 2.4)); string(o, sr, R, 220 / z * degree(n, s) * (1 - 0.08 * slack) * wob, 0.95, 1.4 * (1 - 0.7 * slack), 0.72, 0.21); ring(o, sr, 210, 0.05, 0.05); }
  else if (K === 'roarer') { const L = Math.max(1.1, dur) + 0.3, fast = v === 'r'; o = make(L); const env = held(L, 0.3, 0.35); let ph = 0, sp = 0, lp = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, u = t / L, rot = fast ? 2.4 + 2.2 * u : 1.7; sp += TAU * rot / sr; const near = 0.5 + 0.5 * Math.sin(sp), f = (fast ? 74 + 44 * u : 66) / z * (1 + 0.09 * Math.sin(sp + 1.2)); ph += TAU * f / sr; let y = 0; for (let h = 1; h < 9; h++) y += Math.sin(ph * h + h) / Math.pow(h, 0.85); lp += 0.09 * ((R() * 2 - 1) - lp); o[i] = (y * 0.3 + lp * 0.9) * env(t) * (0.3 + 0.7 * near * near); } }
  else if (K === 'friction') { const L = v === 'g' ? Math.max(0.45, dur) + 0.1 : 0.2; o = make(L); const env = held(L, 0.05, 0.08), f0 = 96 / z; let ph = 0, lp = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, u = t / L; ph += f0 * (1 + 0.35 * Math.sin(Math.PI * u)) / sr; const saw = 2 * (ph % 1) - 1; lp += 0.11 * (saw + (R() - 0.5) * 0.4 - lp); o[i] = lp * 0.95 * env(t); } }
  else if (v === 'c') { o = make(0.3); for (const at of [0, 0.009, 0.019]) hiss(o, sr, R, 1250, 1.3, at ? 1.5 : 0.8, at > 0.01 ? 0.035 : 0.005, { at }); } // a clap of small damp hands
  else if (v === 's') { o = make(0.45); ring(o, sr, 58, 0.95, 0.075, { bend: 0.8, fall: 0.02 }); hiss(o, sr, R, 200, 0.7, 1.2, 0.04); hiss(o, sr, R, 1500, 0.7, 0.16, 0.03); }
  else if (v === 'p') { o = make(0.4); [1, 1.8, 2.7].forEach((r, i) => ring(o, sr, 168 * r * wob, [0.75, 0.25, 0.1][i], 0.05, { bend: 0.25, fall: 0.02 })); hiss(o, sr, R, 700, 0.9, 0.8, 0.012); }
  else { const L = clamp(dur, 0.16, 0.5); o = make(L + 0.05); let ph = 0, a = 0, b = 0, c = 0, d = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, u = Math.min(1, t / L), rate = 62 + 26 * u; ph += rate / sr; const x = (ph % 1) < 0.1 ? 1 : -0.11, w1 = TAU * 1150 / sr, w2 = TAU * 2300 / sr; a += w1 * (x - a * 0.16 - b); b += w1 * a; c += w2 * (x - c * 0.2 - d); d += w2 * c; o[i] = (b * 0.1 + d * 0.05) * Math.sin(Math.PI * u) * 1.7; } } // a croak: quick clicks rung through a throat
  // all of them to about the same loudness, and no click at either end
  let peak = 1e-6; for (const x of o) { const a = Math.abs(x); if (a > peak) peak = a; } const want = { foot: 0.5 }[v] || (isRaw(s) && !/^h\d$/.test(v) ? 0.29 : { rattle: 0.55, rasp: 0.55, clappers: 0.62, roarer: 0.8, stones: 0.62, chimes: 0.5, whistle: 0.42, flute: 0.62 }[K] || 0.85) * (/^h\d$/.test(v) ? 0.55 : 1) * (1 - 0.35 * slack) * (isRaw(s) ? 1 : K === 'shell' ? 0.55 : 1), g = (want * (s.rough ? 0.8 : 1)) / peak, tail = Math.min(o.length, Math.floor(sr * 0.012)); for (let i = 0; i < o.length; i++) o[i] *= g; for (let i = 0; i < tail; i++) o[o.length - 1 - i] *= i / tail; o[0] = 0; return o;
}

// ---------- through the speakers ----------
export function makeBand(getAudio) {
  let ac = null, bus = null, room = null; const kept = new Map(), live = new Set();
  function open() {
    const A = getAudio(); if (!A) return false; if (ac === A.ac) return true; ac = A.ac; kept.clear(); bus = ac.createGain(); bus.gain.value = 2.1; const wet = ac.createGain(); wet.gain.value = 0.2; room = ac.createConvolver();
    const n = Math.floor(ac.sampleRate * 0.9), ir = ac.createBuffer(2, n, ac.sampleRate), R = dice(77); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate; lp += (0.5 - 0.4 * (i / n)) * ((R() * 2 - 1) - lp); d[i] = lp * Math.exp(-t / 0.17) * (t < 0.012 ? 0 : 1); } for (const [t, g] of [[0.019, 0.6], [0.031, 0.42], [0.047, 0.3]]) d[Math.floor((t + c * 0.003) * ac.sampleRate)] += g; } // the ground, a few trunks, and the open air
    room.buffer = ir; bus.connect(A.out); bus.connect(room); room.connect(wet); wet.connect(A.out); return true;
  }
  const bufferOf = (s, v, dur, vary) => { const d = /^h\d$/.test(v) || ['flute', 'whistle', 'panpipe', 'horn', 'bow', 'strings', 'roarer', 'friction', 'rattle', 'self'].includes(s.kind) ? Math.round(clamp(dur, 0.12, 4) * 8) / 8 : 0.4, k = `${s.kind}|${s.stuff}|${s.size}|${s.slack}|${s.rough || 0}|${s.tune}|${v}|${d}|${vary}`; let b = kept.get(k); if (!b) { const x = render(s, v, d, ac.sampleRate, vary); b = ac.createBuffer(1, x.length, ac.sampleRate); b.getChannelData(0).set(x); kept.set(k, b); if (kept.size > 160) kept.delete(kept.keys().next().value); } return b; };
  return {
    // one sound, `inS` seconds from now. pan: -1 to 1, gain: how near he is
    hit(s, e, inS = 0, { gain = 1, pan = 0 } = {}) {
      if (!open()) return false; const src = ac.createBufferSource(), g = ac.createGain(), quiet = Math.pow(e.vel ?? 0.7, 1.5) * (e.weak ? 0.45 : 1) * gain, t = ac.currentTime + Math.max(0, inS), f = ac.createBiquadFilter(); src.buffer = bufferOf(s, e.v, e.dur || 0.4, Math.floor((e.t || 0) * 97) % 3); f.type = 'lowpass'; f.frequency.value = 1800 + 14000 * Math.pow(e.vel ?? 0.7, 1.6); // a soft stroke is a duller one
      g.gain.value = quiet; src.connect(f); f.connect(g); if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan + (e.by === 0 ? -0.12 : e.by === 1 ? 0.12 : 0), -1, 1); g.connect(p); p.connect(bus); } else g.connect(bus); src.start(t); live.add(src); src.onended = () => live.delete(src); return true;
    },
    warm(s, list) { if (!open()) return; for (const e of list) bufferOf(s, e.v, e.dur || 0.4, Math.floor((e.t || 0) * 97) % 3); },
    hush() { for (const x of live) { try { x.stop(); } catch (e) { /* it had finished */ } } live.clear(); },
  };
}
