// The frog's voice. docs/sounds.json holds sound recipes that the frog writes for itself once it has got good at something to do with sound.
// This file turns the recipes into sound, safely: every number is clamped, it is quiet, and it only plays after a visitor switches sound on.
// It cannot be changed by the frog. Pure apart from makeSound(), so the wake can use check() to tell the frog what is wrong with a recipe.
import { growlSound } from './belly.js?v=20261221zzzzzzzzzzzzt';
import { burstSound } from './unsteady.js?v=20261221zzzzzzzzzzzzt';
export const LIMITS = { sounds: 16, notes: 12, dur: 3, at: 4, fmin: 20, fmax: 6000 };
export const WAVES = ['sine', 'triangle', 'square', 'sawtooth', 'noise'];
// what a sound can be made of grows with how good it is at sound (level 1 to 5)
export const TIERS = {
  1: { sounds: 2, notes: 2, waves: ['sine', 'triangle'], trill: false },
  2: { sounds: 3, notes: 4, waves: ['sine', 'triangle'], trill: false },
  3: { sounds: 6, notes: 6, waves: ['sine', 'triangle', 'square'], trill: true },
  4: { sounds: 10, notes: 9, waves: ['sine', 'triangle', 'square', 'sawtooth'], trill: true },
  5: { sounds: 16, notes: 12, waves: WAVES, trill: true },
};
export const tierOf = (level) => TIERS[Math.min(5, Math.max(1, level || 1))];
// the little call it is born able to make. Nobody tells it; the first time it speaks it surprises itself.
// keyboard clatter for when it sits at the cafe computer: short bursts of filtered noise at uneven gaps
const KEYS = Array.from({ length: 15 }, (_, i) => { const at = Math.round((i * 0.16 + Math.abs(Math.sin(i * 7.3)) * 0.07) * 100) / 100; return { wave: 'noise', at, dur: 0.028 + (i % 3) * 0.008, gain: 0.22 + (i % 4) * 0.05, high: 1400 + (i % 5) * 500, low: 6500 }; });
export const FIRST_CALL = { on: { say: 'peep', type: 'keys' }, sounds: { keys: { notes: KEYS }, peep: { notes: [
  { wave: 'sine', from: 900, to: 1500, at: 0, dur: 0.12, gain: 0.5 },
  { wave: 'sine', from: 1500, to: 1100, at: 0.14, dur: 0.1, gain: 0.4 },
] } } };
// What the rain frog sound button plays, and what his own voice becomes once it gives out. Not a field recording: a sound built from
// measurements of a squeaking rain frog (pitch near 2 kHz that rises and then falls over a third of a second, a second tone near 3.5 kHz
// above it, a fast pulsing at about 25 times a second, squeaks a quarter to half a second apart, usually in a little run of three).
const squeak = (at, f, gain = 0.5) => [
  { wave: 'sine', from: f * 0.85, to: f * 1.1, at, dur: 0.14, gain, trill: 25 },
  { wave: 'sine', from: f * 1.1, to: f * 0.9, at: at + 0.14, dur: 0.17, gain, trill: 25 },
  { wave: 'sine', from: f * 1.75, to: f * 1.65, at, dur: 0.31, gain: gain * 0.45, trill: 25 },
];
const run = (at, f, gain) => [[0, 1], [0.58, 0.97], [1.16, 1.03]].flatMap(([d, k]) => squeak(at + d, f * k, gain));
export const WILD_CALL = { notes: [
  ...run(0.2, 2000, 0.5),
  { wave: 'noise', at: 0, dur: 2, gain: 0.07, high: 3500 }, // rain behind it
  { wave: 'sine', from: 1500, to: 1900, at: 1.9, dur: 0.14, gain: 0.12, trill: 25 }, // another one, further off
  { wave: 'sine', from: 1900, to: 1600, at: 2.04, dur: 0.17, gain: 0.12, trill: 25 },
] };
export const RAIN_FROG_CALL = { notes: run(0, 2000, 0.45) };

// Real recording behind the button and his voice: Walter Wallner, xeno-canto XC1162628 (Breviceps adspersus, South Africa), CC BY-NC-SA 4.0.
// Trimmed, filtered and level-matched (see docs/audio/CREDITS.txt). Until the clips have loaded, or if they cannot, the synthesised versions above play.
// the tongue flick when he snaps at a fly, and the gulp when it lands. Built in, so his own sound files cannot change them.
export const TONGUE = { notes: [
  { wave: 'sine', from: 280, to: 1500, at: 0, dur: 0.09, gain: 0.5 },
  { wave: 'triangle', from: 1500, to: 520, at: 0.09, dur: 0.07, gain: 0.34 },
  { wave: 'noise', from: 3000, at: 0.085, dur: 0.035, gain: 0.22, high: 2500 },
] };
export const GULP = { notes: [
  { wave: 'sine', from: 240, to: 120, at: 0, dur: 0.09, gain: 0.45 },
  { wave: 'sine', from: 170, to: 85, at: 0.11, dur: 0.11, gain: 0.4 },
] };

export const CLIPS = { wild: 'audio/xc1162628-wild.mp3?v=1', raincall: 'audio/xc1162628-call.mp3?v=1' };

// when a sound can play: when it says something, when its body starts one of these things, and while it rains
export const TRIGGERS = ['say', 'catch', 'dig', 'soak', 'swim', 'sleep', 'type', 'look', 'mirror', 'reach', 'smell', 'rain'];

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi, d) => (isNum(v) ? Math.min(hi, Math.max(lo, v)) : d);

// what is wrong with a recipe file, in words for the frog. An empty list means it is fine.
export function check(json, level = 5) {
  const tier = tierOf(level);
  const out = [];
  if (!json || typeof json !== 'object' || Array.isArray(json)) return ['sounds.json must be an object like { "on": {...}, "sounds": {...} }'];
  const sounds = json.sounds && typeof json.sounds === 'object' && !Array.isArray(json.sounds) ? json.sounds : {};
  const names = Object.keys(sounds);
  if (names.length > tier.sounds) out.push(`at your level you can have ${tier.sounds} sounds (you have ${names.length}); getting better at sound lets you have more`);
  for (const n of names) {
    if (!/^[a-z0-9_-]{1,24}$/i.test(n)) out.push(`sound name "${n}": use letters, numbers, - or _ (24 at most)`);
    const notes = sounds[n] && sounds[n].notes;
    if (!Array.isArray(notes) || !notes.length) { out.push(`sound "${n}" needs a "notes" list`); continue; }
    if (notes.length > tier.notes) out.push(`sound "${n}": at your level a sound can have ${tier.notes} notes`);
    notes.forEach((x, i) => {
      const at = `sound "${n}" note ${i + 1}`;
      if (!x || typeof x !== 'object') { out.push(`${at} must be an object`); return; }
      if (!WAVES.includes(x.wave)) out.push(`${at}: wave must be one of ${WAVES.join(', ')}`);
      else if (!tier.waves.includes(x.wave)) out.push(`${at}: at your level you can only use ${tier.waves.join(' and ')} (better sound skill opens up more waves)`);
      if (x.trill && !tier.trill) out.push(`${at}: trill (a pulsing croak) comes with better sound skill`);
      if (x.wave !== 'noise' && !isNum(x.from)) out.push(`${at}: needs a "from" frequency in Hz (${LIMITS.fmin} to ${LIMITS.fmax})`);
      for (const k of ['from', 'to']) if (x[k] !== undefined && (!isNum(x[k]) || x[k] < LIMITS.fmin || x[k] > LIMITS.fmax)) out.push(`${at}: ${k} must be between ${LIMITS.fmin} and ${LIMITS.fmax} Hz`);
      if (!isNum(x.dur) || x.dur <= 0 || x.dur > LIMITS.dur) out.push(`${at}: "dur" is the length in seconds, over 0 and at most ${LIMITS.dur}`);
      if (x.at !== undefined && (!isNum(x.at) || x.at < 0 || x.at > LIMITS.at)) out.push(`${at}: "at" is when it starts in seconds, 0 to ${LIMITS.at}`);
      if (x.gain !== undefined && (!isNum(x.gain) || x.gain < 0 || x.gain > 1)) out.push(`${at}: gain is 0 to 1`);
      if (x.trill !== undefined && (!isNum(x.trill) || x.trill < 0 || x.trill > 40)) out.push(`${at}: trill is a pulsing speed, 0 to 40 per second`);
    });
  }
  const on = json.on && typeof json.on === 'object' && !Array.isArray(json.on) ? json.on : {};
  for (const [k, v] of Object.entries(on)) {
    if (!TRIGGERS.includes(k)) out.push(`"on" can only use: ${TRIGGERS.join(', ')} (not "${k}")`);
    else if (!sounds[v]) out.push(`"on": "${k}" plays "${v}", which is not one of your sounds`);
  }
  return out.slice(0, 6);
}

// the same file with every number made safe, ready to play
export function clean(json) {
  const out = { on: {}, sounds: {} };
  if (!json || typeof json !== 'object') return out;
  const sounds = json.sounds && typeof json.sounds === 'object' ? json.sounds : {};
  for (const n of Object.keys(sounds).slice(0, LIMITS.sounds)) {
    const notes = (sounds[n] && Array.isArray(sounds[n].notes) ? sounds[n].notes : []).slice(0, LIMITS.notes).filter((x) => x && WAVES.includes(x.wave));
    out.sounds[n] = {
      notes: notes.map((x) => ({
        wave: x.wave,
        from: clamp(x.from, LIMITS.fmin, LIMITS.fmax, 220),
        to: isNum(x.to) ? clamp(x.to, LIMITS.fmin, LIMITS.fmax, 220) : null,
        at: clamp(x.at, 0, LIMITS.at, 0),
        dur: clamp(x.dur, 0.02, LIMITS.dur, 0.2),
        gain: clamp(x.gain, 0, 1, 0.5),
        trill: clamp(x.trill, 0, 40, 0),
        low: isNum(x.low) ? clamp(x.low, 40, 12000, 12000) : null,
        high: isNum(x.high) ? clamp(x.high, 20, 8000, 20) : null,
      })),
    };
  }
  const on = json.on && typeof json.on === 'object' ? json.on : {};
  for (const [k, v] of Object.entries(on)) if (TRIGGERS.includes(k) && out.sounds[v]) out.on[k] = v;
  return out;
}

export function makeSound() {
  let ac = null, master = null, enabled = false, tuned = false, recipes = { on: { ...FIRST_CALL.on }, sounds: { ...FIRST_CALL.sounds } };
  let written = null, busyUntil = 0;
  const clipBuf = {};
  async function loadClips() {
    for (const [name, url] of Object.entries(CLIPS)) {
      if (clipBuf[name] || !ac) continue;
      try { const r = await fetch(url); if (r.ok) clipBuf[name] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (e) { /* the synthesised call stays */ }
    }
  }
  const build = () => {
    const r = clean(written);
    recipes = { on: { ...FIRST_CALL.on, ...r.on }, sounds: { ...FIRST_CALL.sounds, ...r.sounds, wild: clean({ sounds: { wild: WILD_CALL } }).sounds.wild, ...clean({ sounds: { tongue: TONGUE, gulp: GULP } }).sounds } };
    // once the button has given out, his own voice is a rain frog's
    if (tuned) { recipes.sounds.raincall = clean({ sounds: { raincall: RAIN_FROG_CALL } }).sounds.raincall; recipes.on.say = 'raincall'; }
  };
  build();
  const lastAt = {};
  let playing = 0;

  function note(x, t0) {
    const t = t0 + x.at, end = t + x.dur;
    let src;
    if (x.wave === 'noise') {
      const buf = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * x.dur)), ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      src = ac.createBufferSource(); src.buffer = buf;
    } else {
      src = ac.createOscillator(); src.type = x.wave;
      src.frequency.setValueAtTime(x.from, t);
      if (x.to) src.frequency.exponentialRampToValueAtTime(x.to, end);
    }
    let node = src;
    if (x.low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = x.low; node.connect(f); node = f; }
    if (x.high && x.high > 21) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = x.high; node.connect(f); node = f; }
    const env = ac.createGain();
    const rise = Math.min(0.03, x.dur / 3);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(x.gain, t + rise);
    env.gain.setValueAtTime(x.gain, Math.max(t + rise, end - 0.05));
    env.gain.linearRampToValueAtTime(0, end);
    node.connect(env); node = env;
    if (x.trill > 0) {
      // a pulsing loudness, the way a frog trills
      const tr = ac.createGain(); tr.gain.value = 0.5;
      const lfo = ac.createOscillator(); lfo.frequency.value = x.trill;
      const depth = ac.createGain(); depth.gain.value = 0.5;
      lfo.connect(depth); depth.connect(tr.gain);
      node.connect(tr); node = tr;
      lfo.start(t); lfo.stop(end + 0.05);
    }
    node.connect(master);
    src.start(t); src.stop(end + 0.05);
  }

  const api = {
    get enabled() { return enabled; },
    get audio() { return ac && enabled ? { ac, out: master } : null; }, // for the instruments (synth.js)
    // the small noises of work. f: pitch, q: how pure, len: seconds, v: how loud, ring: a clear note in it as well
    work(name) {
      const W = { clang: [2600, 6, 0.5, 0.16, 1480], clack: [2300, 3, 0.07, 0.3, 0], crack: [1700, 1.1, 0.11, 0.6, 310], thock: [520, 4, 0.12, 0.42, 190], scrape: [3100, 1.2, 0.22, 0.09, 0], rub: [1300, 0.9, 0.2, 0.08, 0], thud: [210, 1.5, 0.14, 0.4, 0], squelch: [560, 2.5, 0.16, 0.16, 0], dig: [760, 0.8, 0.2, 0.18, 0], rustle: [4200, 0.7, 0.18, 0.06, 0], splash: [1700, 0.8, 0.26, 0.12, 0], hiss: [5200, 0.5, 0.5, 0.08, 0], crackle: [2900, 5, 0.05, 0.2, 0], breath: [900, 0.6, 0.55, 0.08, 0], drum: [190, 5, 0.34, 0.5, 118], claydrum: [330, 5, 0.26, 0.45, 205], pottery: [1250, 9, 0.16, 0.3, 980] }[name];
      if (!ac || !enabled || !W) return; const [hz, q, len, v, ring] = W, n = Math.floor(ac.sampleRate * len), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0), slow = ['scrape', 'rub', 'breath', 'hiss', 'rustle', 'splash', 'dig'].includes(name), t0 = ac.currentTime;
      for (let i = 0; i < n; i++) { const u = i / n; d[i] = (Math.random() * 2 - 1) * (slow ? Math.sin(Math.PI * u) : Math.exp(-u * 7)); }
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; f.type = 'bandpass'; f.frequency.value = hz * (0.9 + Math.random() * 0.2); f.Q.value = q; g.gain.value = v; src.connect(f); f.connect(g); g.connect(master); src.start(t0);
      if (ring) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = ring * (0.98 + Math.random() * 0.04); og.gain.setValueAtTime(v * 0.35, t0); og.gain.exponentialRampToValueAtTime(0.0005, t0 + len); o.connect(og); og.connect(master); o.start(t0); o.stop(t0 + len); }
    },
    // thunder: a crack if it is close, then a long low roll. k: how near, 0 to 1
    thunder(k) {
      if (!ac || !enabled) return; const n = Math.floor(ac.sampleRate * 5), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); let v = 0;
      for (let i = 0; i < n; i++) { const s = i / ac.sampleRate; v = v * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = v * (Math.exp(-s * 0.9) * (0.6 + 0.4 * Math.sin(s * 5 + Math.sin(s * 2.3) * 3)) + (k > 0.8 ? Math.exp(-s * 14) * 1.6 : 0)); }
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 160 + 700 * k; g.gain.value = 1.1 * k + 0.3; src.connect(f); f.connect(g); g.connect(master); src.start(ac.currentTime + (1 - k) * 2.4 + 0.05);
    },
    // rain, always there while it falls. r: how hard (0 to 1.4), leaves: how near the trees are (0 to 1), roof: he is under one. A soft wash, and single drops on leaves
    rain(r, leaves, roof) {
      if (!ac || !enabled) { if (this.w) this.w.out.gain.value = 0; return; }
      if (!this.w) { if (!(r > 0)) return; const n = Math.floor(ac.sampleRate * 11), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.9; const src = ac.createBufferSource(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), out = ac.createGain(); src.buffer = buf; src.loop = true; hp.type = 'highpass'; hp.frequency.value = 900; lp.type = 'lowpass'; out.gain.value = 0; src.connect(hp); hp.connect(lp); lp.connect(out); out.connect(master); src.start(); this.w = { out, lp }; }
      const T = ac.currentTime; this.w.lp.frequency.setTargetAtTime(roof ? 1300 : 3200 + 3800 * leaves, T, 0.8); this.w.out.gain.setTargetAtTime(r > 0 ? (0.012 + 0.03 * r) * (roof ? 0.8 : 0.7 + 0.8 * leaves) : 0, T, 0.9);
      if (!(r > 0)) return; const k = Math.min(14, Math.round((1 + 9 * r) * (0.15 + leaves + (roof ? 0.7 : 0)) * (0.6 + Math.random() * 0.8)));
      for (let i = 0; i < k; i++) { const at = T + Math.random() * 0.42, big = Math.random() < 0.14, o = ac.createOscillator(), g = ac.createGain(), f = roof ? 380 + Math.random() * 500 : big ? 700 + Math.random() * 500 : 2100 + Math.random() * 3200; o.type = 'triangle'; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 0.6, at + 0.03); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime((big ? 0.045 : 0.014) * (0.5 + Math.random()), at + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, at + (big ? 0.07 : 0.025)); o.connect(g); g.connect(master); o.start(at); o.stop(at + 0.09); }
    },
    // the wind: a low breath that swells and drops, with a dry hush of leaves on top of it near the trees. b: how hard it blows (0 still, 1 a gale)
    blow(b, leaves, roof) {
      if (!ac || !enabled) { if (this.g) this.g.out.gain.value = this.g.top.gain.value = 0; return; } const on = Math.max(0, b - 0.12);
      if (!this.g) { if (!on) return; const n = Math.floor(ac.sampleRate * 9), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * 0.97 + (Math.random() * 2 - 1) * 0.2; d[i] = v; } const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), out = ac.createGain(), top = ac.createGain(); src.buffer = buf; src.loop = true; bp.type = 'bandpass'; bp.Q.value = 0.8; hp.type = 'highpass'; hp.frequency.value = 2400; out.gain.value = top.gain.value = 0; src.connect(bp); bp.connect(out); out.connect(master); src.connect(hp); hp.connect(top); top.connect(master); src.start(); this.g = { bp, out, top, swell: 0.5 }; }
      const G = this.g, T = ac.currentTime; G.swell += (Math.random() - 0.5) * 0.34 + (0.5 - G.swell) * 0.08; G.swell = Math.max(0.12, Math.min(1, G.swell)); G.bp.frequency.setTargetAtTime((190 + 330 * b * G.swell) * (roof ? 0.6 : 1), T, 0.7); G.out.gain.setTargetAtTime(on * (0.05 + 0.2 * G.swell) * (roof ? 0.45 : 1), T, 0.6); G.top.gain.setTargetAtTime(roof ? 0 : on * (0.1 + 0.9 * leaves) * G.swell * 0.35, T, 0.5);
    },
    // the owl in the dark: one long note, a wait, then a shaking one. k: how near
    hoot(k) {
      if (!ac || !enabled) return; const T = ac.currentTime + 0.05, note = (at, len, f, shake) => { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.94, at); o.frequency.linearRampToValueAtTime(f, at + 0.09); o.frequency.linearRampToValueAtTime(f * 0.93, at + len); l.frequency.value = 9; lg.gain.value = shake ? 0.5 : 0; const a = ac.createGain(); a.gain.value = 1; l.connect(lg); lg.connect(a.gain); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.13 * k, at + 0.08); g.gain.setValueAtTime(0.13 * k, at + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(a); a.connect(g); g.connect(master); o.start(at); l.start(at); o.stop(at + len + 0.05); l.stop(at + len + 0.05); };
      note(T, 0.75, 430, false); note(T + 2.1, 0.16, 415, false); note(T + 2.45, 1.5, 440, true);
    },
    // running water, as loud as he is near it: a low soft wash out of two long stretches of different lengths, so that no loop can be heard,
    // and single bubbles that come when they come. It sinks into the background when he stays beside it, as it does for anybody
    brook(g) {
      if (!ac || !enabled) { if (this.b) this.b.out.gain.value = 0; return; }
      if (!this.b) { if (!(g > 0)) return;
        const out = ac.createGain(), low = ac.createBiquadFilter(), top = ac.createBiquadFilter(); out.gain.value = 0; low.type = 'highpass'; low.frequency.value = 160; top.type = 'lowpass'; top.frequency.value = 1100; top.Q.value = 0.3; low.connect(top); top.connect(out); out.connect(master);
        for (const [len, w1, w2] of [[13.7, 0.31, 0.83], [19.3, 0.23, 0.57]]) { const n = Math.floor(ac.sampleRate * len), f = Math.floor(ac.sampleRate * 1.5), raw = new Float32Array(n + f); let v = 0; for (let i = 0; i < n + f; i++) { const s = i / ac.sampleRate; v = v * 0.95 + (Math.random() * 2 - 1) * 0.16; raw[i] = v * (0.72 + 0.16 * Math.sin(s * w1 * 6.2832 + 1) + 0.12 * Math.sin(s * w2 * 6.2832)); }
          const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) { const k = i / f; d[i] = k < 1 ? raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k) : raw[i]; } // the end runs over into the beginning
          const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(low); src.start(); }
        this.b = { out, used: 0 }; }
      const T = ac.currentTime, b = this.b, near = Math.max(0, Math.min(1, g)); b.used += ((near > 0.05 ? 1 : 0) - b.used) * (near > 0.05 ? 0.01 : 0.03);
      const loud = Math.pow(near, 1.5) * (1 - 0.45 * b.used); b.out.gain.setTargetAtTime(0.35 * loud, T, 0.9); if (loud < 0.02) return;
      for (let i = 0, n = Math.random() < 0.55 ? 1 + Math.floor(Math.random() * 2.4) : 0; i < n; i++) { const at = T + Math.random() * 0.4, f = 330 + Math.random() * Math.random() * 900, len = 0.03 + 22 / f + Math.random() * 0.03, o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * (1.15 + Math.random() * 0.5), at + len); e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(0.06 * loud * (0.3 + Math.random() * 0.7) + 0.0002, at + 0.008); e.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(e); e.connect(master); o.start(at); o.stop(at + len + 0.02); }
    },
    // his empty belly (docs/belly.js), quieter the further off the view is
    growl(g) {
      if (!ac || !enabled || !g || !(g.near > 0.03)) return; const d = growlSound(g, ac.sampleRate), buf = ac.createBuffer(1, d.length, ac.sampleRate), src = ac.createBufferSource(), v = ac.createGain();
      buf.getChannelData(0).set(d); src.buffer = buf; v.gain.value = (0.2 + 0.6 * g.k) * g.near; src.connect(v); v.connect(master); src.start();
    },
    // the jumps in his chest, and the wind that comes up (docs/unsteady.js)
    burst(e) {
      if (!ac || !enabled || !e || !(e.near > 0.03)) return; const d = burstSound(e, ac.sampleRate), buf = ac.createBuffer(1, d.length, ac.sampleRate), src = ac.createBufferSource(), v = ac.createGain();
      buf.getChannelData(0).set(d); src.buffer = buf; v.gain.value = (0.18 + 0.4 * e.k) * e.near; src.connect(v); v.connect(master); src.start();
    },
    get names() { return Object.keys(recipes.sounds); },
    // what it has written, on top of the little call it already has
    load(json) { written = json; build(); },
    // true once the rain frog sound button has given out: what he says now sounds like a real rain frog
    setTuned(v) { if (!!v !== tuned) { tuned = !!v; build(); } },
    get tuned() { return tuned; },
    async enable(v) {
      enabled = !!v;
      if (enabled && !ac) {
        const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!AC) { enabled = false; return false; }
        ac = new AC();
        master = ac.createGain(); master.gain.value = 0.28; // kept quiet
        const lim = ac.createDynamicsCompressor();
        master.connect(lim); lim.connect(ac.destination);
        loadClips();
      }
      // iOS can report "interrupted" after a lock, another app or a call,
      // even though our sound button is still on. A fresh tap must resume it.
      if (ac && enabled && ac.state !== 'running') {
        try { await ac.resume(); } catch { enabled = false; }
        if (ac.state !== 'running') enabled = false;
      }
      return enabled;
    },
    play(name, force = false) {
      if ((!enabled && !force) || !ac || playing >= 6) return false;
      if (name === 'farcall') { // his own kind of call, a very long way off: low, and with the top taken off it by the distance
        if (!clipBuf.raincall) return false; const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = clipBuf.raincall; f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = 0.55; src.connect(f); f.connect(g); g.connect(master); src.start(ac.currentTime + 0.02); return true;
      }
      const r = recipes.sounds[name];
      if (!r) return false;
      if (clipBuf[name] && (name === 'wild' || (name === 'raincall' && tuned))) { // the real recording
        const src = ac.createBufferSource(); src.buffer = clipBuf[name];
        const g = ac.createGain(); g.gain.value = name === 'wild' ? 2.2 : 3;
        src.connect(g); g.connect(master); src.start(ac.currentTime + 0.02);
        playing++; setTimeout(() => { playing--; }, 1500);
        return true;
      }
      const t0 = ac.currentTime + 0.02;
      for (const n of r.notes) note(n, t0);
      playing++;
      setTimeout(() => { playing--; }, 1500);
      return true;
    },
    // plain notes made elsewhere (what an instrument he made sounds like), kept safe the same way
    playNotes(notes) {
      if (!enabled || !ac || playing >= 6) return false;
      const r = clean({ sounds: { x: { notes } } }).sounds.x;
      if (!r || !r.notes.length) return false;
      const t0 = ac.currentTime + 0.02;
      for (const n of r.notes) note(n, t0);
      playing++;
      setTimeout(() => { playing--; }, 2000);
      return true;
    },
    // a rhythm he chose: a handful of separate strikes laid out in time, kept as safe as any other sound
    playPattern(hits) {
      if (!enabled || !ac || busyUntil > Date.now()) return false;
      const list = (Array.isArray(hits) ? hits : []).slice(0, 16);
      if (!list.length) return false;
      const t0 = ac.currentTime + 0.03;
      let last = 0;
      for (const h of list) {
        const at = clamp(h && h.at, 0, 5, 0);
        const r = clean({ sounds: { x: { notes: (h && h.notes) || [] } } }).sounds.x;
        for (const n of r.notes) note({ ...n, at: n.at + at }, t0);
        last = Math.max(last, at);
      }
      busyUntil = Date.now() + (last + 0.5) * 1000;
      return true;
    },
    // something happened (it spoke, it started swimming, it is raining): play whatever the frog tied to that
    trigger(key) {
      const name = recipes.on[key];
      if (!name || !enabled) return false;
      const now = Date.now();
      if (now - (lastAt[key] || 0) < 2500) return false;
      lastAt[key] = now;
      return api.play(name);
    },
  };
  if (typeof window !== 'undefined') window.addEventListener('rf-rustle', () => { api.work('rustle'); setTimeout(() => api.work('rustle'), 130); });
  return api;
}
