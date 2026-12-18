// The radio in the workshop: what it can pick up, how it levels up, and how it sounds on the page.
// The rules half is pure and shared with the Worker. The sound half only runs in a visitor's browser, only after they switch it on,
// and makes everything itself (no audio files, no outside addresses). It cannot be changed by the frog.

export const BANDS = {
  nature: { name: 'Wild Air', blurb: 'birdsong, rain, the sea', topics: ['blackbird', 'song thrush', 'robin', 'wren', 'nightingale', 'tawny owl', 'house cricket', 'tree frog', 'thunderstorm', 'rain', 'monsoon', 'waterfall', 'ocean waves', 'humpback whale song', 'cuckoo', 'skylark', 'dawn chorus', 'barn owl', 'wind'] },
  music: { name: 'Midland Music', blurb: 'tunes from everywhere', topics: ['jazz', 'blues', 'folk music', 'violin', 'cello', 'accordion', 'harp', 'bagpipes', 'banjo', 'piano', 'flute', 'steel drum', 'gamelan', 'didgeridoo', 'lullaby', 'waltz', 'ukulele', 'church organ'] },
  history: { name: 'Long Ago', blurb: 'short accounts of things that happened', topics: ['Great Fire of London', 'Apollo 11', 'Roman Britain', 'Silk Road', 'Stonehenge', 'Black Death', 'Magna Carta', 'Industrial Revolution', 'Ironbridge', 'Viking Age', 'Egyptian pyramids', 'Library of Alexandria', 'transit of Venus', 'Birmingham canals', 'Bronze Age'] },
  curious: { name: 'The Curious Frequency', blurb: 'strange discoveries and inventions', topics: ['periscope', 'penicillin', 'semaphore', 'astrolabe', 'Antikythera mechanism', 'pendulum clock', 'kaleidoscope', 'barometer', 'telescope', 'magnetic compass', 'bioluminescence', 'tardigrade', 'lightning rod', 'difference engine', 'Leyden jar', 'orrery'] },
  stories: { name: 'Storytime', blurb: 'folklore and old tales', topics: ['Baba Yaga', 'Anansi', 'selkie', 'Brothers Grimm', "Aesop's Fables", 'kitsune', 'Mabinogion', 'Tam Lin', 'Puss in Boots', 'Jack and the Beanstalk', 'Thumbelina', 'One Thousand and One Nights', 'tanuki', 'Green Man', 'Robin Hood', 'Anansi the spider'] },
  signal: { name: 'Unknown Signals', blurb: 'numbers, beeps and puzzles', topics: [] },
  // found only once it has built an antenna
  sky: { name: 'High Static', blurb: 'the sky and what is beyond it', far: true, topics: ['aurora', 'meteor shower', 'Milky Way', 'pulsar', 'Jupiter', 'solar eclipse', 'Saturn rings', 'comet', 'Voyager 1', 'black hole'] },
  deep: { name: 'Deep Water', blurb: 'the bottom of the sea', far: true, topics: ['anglerfish', 'hydrothermal vent', 'giant squid', 'Mariana Trench', 'coral reef', 'jellyfish', 'blobfish', 'kelp forest'] },
  faraway: { name: 'Faraway Voices', blurb: 'other places and ways of living', far: true, topics: ['Iceland', 'Mongolia', 'Amazon rainforest', 'Sahara', 'Kyoto', 'Patagonia', 'Madagascar', 'Venice', 'Himalayas'] },
};
export const BASE_BANDS = Object.keys(BANDS).filter((b) => !BANDS[b].far);
export const FAR_BANDS = Object.keys(BANDS).filter((b) => BANDS[b].far);

// listens needed for each level (the first is where it starts)
export const LEVEL_AT = [0, 3, 8, 15, 25, 40, 60];
export const LEVEL_WORDS = [
  'picks up random broadcasts',
  'tunes the dial itself',
  'saves favourite stations',
  'has built an antenna and finds distant stations',
  'records and catalogues what it hears',
  'keeps its own listening schedule',
  'broadcasts a programme of its own',
];
export function radioLevel(listens) {
  let n = 1;
  for (let i = 1; i < LEVEL_AT.length; i++) if (listens >= LEVEL_AT[i]) n = i + 1;
  return n;
}
export function untilNext(listens) {
  const n = radioLevel(listens);
  return n >= LEVEL_AT.length ? null : LEVEL_AT[n] - listens;
}

export function emptyRadio() {
  return { listens: 0, counts: {}, periods: {}, found: [], catalogue: [], log: [], now: null, programme: null, level: 1 };
}

export function period(now) {
  const h = new Date(now).getUTCHours();
  return h < 5 ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : h < 23 ? 'evening' : 'night';
}

// the dial wanders about by itself through the day; this is where it sits at a given moment
export const freqOf = (band) => Math.round((88.5 + Object.keys(BANDS).indexOf(band) * 2.7) * 10) / 10;
export function dialAt(now, extra = []) {
  const bands = [...BASE_BANDS, ...extra];
  const slot = Math.floor(now / (25 * 60_000));
  const h = Math.imul(slot ^ 0x9e3779b9, 2654435761) >>> 0;
  const band = bands[h % bands.length];
  return { band, freq: freqOf(band) };
}

const top = (obj, n = 1) => Object.entries(obj || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);

export const favouritesOf = (radio) => (radioLevel(radio.listens) >= 3 ? top(radio.counts, 3).filter((b) => (radio.counts[b] || 0) >= 2) : []);
export const scheduleOf = (radio) => {
  if (radioLevel(radio.listens) < 6) return {};
  const out = {};
  for (const [p, c] of Object.entries(radio.periods || {})) { const b = top(c)[0]; if (b && c[b] >= 2) out[p] = b; }
  return out;
};

// choose a band for this listen. r1 and r2 are random numbers from 0 to 1.
// What it picks over and over becomes what it prefers, but there is always some chance of something new.
export function pickBand(radio, now, r1, r2) {
  const level = radioLevel(radio.listens);
  const pool = [...BASE_BANDS, ...(level >= 4 ? radio.found || [] : [])];
  let discovered = null;
  if (level >= 4) {
    const unseen = FAR_BANDS.filter((b) => !(radio.found || []).includes(b));
    if (unseen.length && r2 < 0.3) { discovered = unseen[Math.floor((r1 * 997) % unseen.length)]; return { band: discovered, discovered }; }
  }
  if (level < 2 || r2 > 0.8) return { band: pool[Math.floor(r1 * pool.length) % pool.length] };
  const sched = scheduleOf(radio)[period(now)];
  if (sched && r2 < 0.55) return { band: sched };
  const total = pool.reduce((n, b) => n + 1 + 3 * (radio.counts[b] || 0), 0);
  let x = r1 * total;
  for (const b of pool) { x -= 1 + 3 * (radio.counts[b] || 0); if (x <= 0) return { band: b }; }
  return { band: pool[0] };
}

export function pickTopic(band, radio, r) {
  const topics = BANDS[band].topics;
  if (!topics.length) return null;
  const recent = new Set((radio.log || []).slice(-6).map((e) => e.topic));
  const fresh = topics.filter((t) => !recent.has(t));
  const list = fresh.length ? fresh : topics;
  return list[Math.floor(r * list.length) % list.length];
}

// a puzzle signal: made up from numbers alone, so there is nothing to fetch and nothing to go wrong
const SECRETS = ['rain', 'frog', 'home', 'moss', 'star', 'seed', 'moon', 'pond', 'warm', 'owl', 'bell', 'mist'];
const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..' };
export function signalContent(r) {
  const answer = SECRETS[Math.floor(r * 1000) % SECRETS.length];
  if (r < 0.5) {
    const nums = [...answer].map((c) => String(c.charCodeAt(0) - 96).padStart(2, '0'));
    return { kind: 'numbers', title: 'A numbers station', answer, extract: `A flat voice reads out numbers in pairs: ${nums.join(' ')}. Then it starts again. (a=01, b=02 ...)`, digits: nums.join(' ') };
  }
  const code = [...answer].map((c) => MORSE[c]).join(' / ');
  return { kind: 'morse', title: 'A beeping signal', answer, extract: `Short and long beeps, with gaps: ${code}. Then silence, then the same again.`, morse: code };
}

// what a listen adds to the radio's memory
export function noteListen(radio, entry, now) {
  const counts = { ...radio.counts, [entry.band]: (radio.counts[entry.band] || 0) + 1 };
  const p = period(now);
  const periods = { ...radio.periods, [p]: { ...(radio.periods[p] || {}), [entry.band]: ((radio.periods[p] || {})[entry.band] || 0) + 1 } };
  const found = entry.discovered && !(radio.found || []).includes(entry.discovered) ? [...(radio.found || []), entry.discovered] : radio.found || [];
  const listens = radio.listens + 1;
  return { ...radio, listens, level: radioLevel(listens), counts, periods, found, log: [...(radio.log || []), entry].slice(-30) };
}

// ---------- the sound ----------
export function makeRadioAudio() {
  let ac = null, out = null, on = false, cur = null, pending = null;
  const supportsSpeech = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  function noiseBuf(seconds = 2) {
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.97 * b0 + 0.03 * w; d[i] = (w * 0.6 + b0 * 8) * 0.5; }
    return buf;
  }
  function track() {
    const nodes = [], timers = [];
    return {
      add(n) { nodes.push(n); return n; },
      later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; },
      every(fn, ms) { const t = setInterval(fn, ms); timers.push(t); return t; },
      stop() { for (const t of timers) { clearTimeout(t); clearInterval(t); } for (const n of nodes) { try { n.stop && n.stop(); } catch (e) { /* already stopped */ } try { n.disconnect(); } catch (e) { /* already gone */ } } },
    };
  }
  function gainTo(dest, v) { const g = ac.createGain(); g.gain.value = v; g.connect(dest); return g; }
  function loopNoise(T, dest, type, freq, gain, q = 0.7) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf(3); s.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = gainTo(dest, gain);
    s.connect(f); f.connect(g); s.start();
    T.add(s); T.add(f); T.add(g);
    return g;
  }
  function lfo(T, param, rate, depth) {
    const o = ac.createOscillator(); o.frequency.value = rate;
    const g = ac.createGain(); g.gain.value = depth;
    o.connect(g); g.connect(param); o.start(); T.add(o); T.add(g);
  }
  function tone(T, dest, { type = 'sine', f0, f1, t = ac.currentTime, dur = 0.2, gain = 0.2, attack = 0.01, lp }) {
    const o = ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = o;
    if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); n = f; }
    n.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  // the little crackle and hiss of any radio
  function crackle(T, dest, r) {
    loopNoise(T, dest, 'bandpass', 2600, 0.014, 0.5);
    T.every(() => { if (r() < 0.5) tone(T, dest, { type: 'square', f0: 900 + r() * 2000, t: ac.currentTime, dur: 0.01 + r() * 0.015, gain: 0.025 }); }, 700);
  }

  function nature(T, dest, topic, r) {
    const wet = /rain|storm|monsoon|waterfall/.test(topic), sea = /ocean|whale|wave/.test(topic), night = /owl|cricket|frog|nightingale/.test(topic), wind = /wind/.test(topic);
    if (wet) { const g = loopNoise(T, dest, 'highpass', 1100, 0.3); lfo(T, g.gain, 0.17, 0.06); loopNoise(T, dest, 'lowpass', 400, 0.12); }
    if (sea) { const g = loopNoise(T, dest, 'lowpass', 650, 0.4); lfo(T, g.gain, 0.11, 0.28); }
    if (wind) { const g = loopNoise(T, dest, 'bandpass', 500, 0.35, 1.4); lfo(T, g.gain, 0.07, 0.2); }
    if (/thunder|storm/.test(topic)) T.every(() => { if (r() < 0.5) loopBurst(T, dest, 200, 2.8, 0.5); }, 6000);
    if (/whale/.test(topic)) T.every(() => { const t = ac.currentTime, f = 120 + r() * 200; tone(T, dest, { f0: f, f1: f * (r() < 0.5 ? 1.8 : 0.5), t, dur: 2.2 + r() * 1.5, gain: 0.16, attack: 0.4 }); }, 5000);
    if (night && !sea) {
      // crickets and frogs: fast pulsing high notes, an owl now and then
      const o = ac.createOscillator(); o.frequency.value = 3800 + r() * 500;
      const g = gainTo(dest, 0); o.connect(g); o.start(); T.add(o); T.add(g);
      lfo(T, g.gain, 14 + r() * 6, 0.02);
      if (/owl/.test(topic)) T.every(() => { const t = ac.currentTime; tone(T, dest, { f0: 420, t, dur: 0.5, gain: 0.14, attack: 0.08 }); tone(T, dest, { f0: 360, t: t + 0.7, dur: 0.9, gain: 0.14, attack: 0.1 }); }, 7000);
    }
    if (!wet && !sea && !wind && !night) {
      // birdsong: runs of little glides
      T.every(() => {
        if (r() < 0.25) return;
        const base = 1800 + r() * 2600, n = 2 + Math.floor(r() * 5);
        for (let i = 0; i < n; i++) tone(T, dest, { f0: base * (0.85 + r() * 0.4), f1: base * (0.7 + r() * 0.8), t: ac.currentTime + i * (0.09 + r() * 0.08), dur: 0.05 + r() * 0.11, gain: 0.07 });
      }, 1100);
    }
  }
  function loopBurst(T, dest, freq, dur, gain) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf(dur);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ac.createGain(); const t = ac.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur); T.add(s);
  }

  function music(T, dest, topic, r) {
    const blues = /jazz|blues/.test(topic), folk = /folk|banjo|accordion|bagpipe|ukulele|gamelan|steel/.test(topic), minor = /lullaby|cello|organ|didgeridoo/.test(topic);
    const scale = blues ? [0, 3, 5, 6, 7, 10, 12] : folk ? [0, 2, 4, 7, 9, 12] : minor ? [0, 2, 3, 5, 7, 8, 10, 12] : [0, 2, 4, 5, 7, 9, 11, 12];
    const root = 45 + Math.floor(r() * 10);
    const plucked = /harp|piano|banjo|ukulele|steel|gamelan/.test(topic);
    const drone = /bagpipe|didgeridoo|organ/.test(topic);
    const beat = 60 / (74 + Math.floor(r() * 46)) * (/waltz/.test(topic) ? 1 : /lullaby/.test(topic) ? 1.4 : 1);
    const per = /waltz/.test(topic) ? 3 : 4;
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let i = Math.floor(r() * scale.length), step = 0;
    const next = () => {
      const t = ac.currentTime + 0.05;
      const move = r(); i = move < 0.35 ? i + 1 : move < 0.7 ? i - 1 : move < 0.8 ? i + 2 : move < 0.9 ? i - 2 : i;
      i = Math.max(0, Math.min(scale.length + 3, i));
      const m = root + 12 + scale[i % scale.length] + (i >= scale.length ? 12 : 0);
      const long = r() < 0.3;
      if (r() < 0.82) {
        if (plucked) tone(T, dest, { type: 'triangle', f0: hz(m), t, dur: beat * (long ? 3 : 1.6), gain: 0.2, attack: 0.005 });
        else { const d = beat * (long ? 2.2 : 1.1); tone(T, dest, { type: 'sawtooth', f0: hz(m), t, dur: d, gain: 0.09, attack: 0.07, lp: 1700 }); tone(T, dest, { type: 'sine', f0: hz(m), t, dur: d, gain: 0.07, attack: 0.07 }); }
      }
      if (step % per === 0) tone(T, dest, { type: drone ? 'sawtooth' : 'sine', f0: hz(root + (step % (per * 2) === 0 ? 0 : 7) - 12), t, dur: beat * per * 0.9, gain: drone ? 0.07 : 0.16, attack: 0.03, lp: drone ? 600 : undefined });
      step++;
    };
    next(); T.every(next, beat * 1000);
  }

  function pad(T, dest, r) {
    for (const f of [110, 165.5, 220.4]) { const o = ac.createOscillator(); o.frequency.value = f * (0.99 + r() * 0.02); const g = gainTo(dest, 0.018); o.connect(g); o.start(); T.add(o); T.add(g); }
  }

  function say(T, text, { pitch = 1, rate = 0.92, again = false } = {}) {
    if (!supportsSpeech()) return;
    const go = () => {
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-GB'; u.pitch = pitch; u.rate = rate; u.volume = 0.8;
        if (again) u.onend = () => { if (cur && cur.T === T) T.later(() => { if (cur && cur.T === T) { const v = new SpeechSynthesisUtterance(text); v.lang = 'en-GB'; v.pitch = pitch; v.rate = rate; v.volume = 0.8; window.speechSynthesis.speak(v); } }, 8000); };
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      } catch (e) { /* no voice available */ }
    };
    T.later(go, 1100);
  }

  function stopCur() {
    if (!cur) return;
    const c = cur; cur = null;
    try { c.fade.gain.cancelScheduledValues(ac.currentTime); c.fade.gain.setTargetAtTime(0, ac.currentTime, 0.12); } catch (e) { /* closed */ }
    setTimeout(() => c.T.stop(), 600);
    if (supportsSpeech()) { try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
  }

  function start(st) {
    const T = track();
    const fade = ac.createGain(); fade.gain.value = 0; fade.connect(out);
    fade.gain.setTargetAtTime(1, ac.currentTime + 0.5, 0.35);
    T.add(fade);
    cur = { id: st.id, T, fade };
    const r = rng(hash(st.id + st.title));
    // turning the dial: a sweep of static
    const sweep = ac.createBufferSource(); sweep.buffer = noiseBuf(1.2);
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(400, ac.currentTime); bp.frequency.exponentialRampToValueAtTime(3500, ac.currentTime + 0.9);
    const sg = ac.createGain(); sg.gain.setValueAtTime(0.22, ac.currentTime); sg.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.1);
    sweep.connect(bp); bp.connect(sg); sg.connect(out); sweep.start(); sweep.stop(ac.currentTime + 1.2); T.add(sweep);
    const dest = ac.createGain(); dest.gain.value = 1; dest.connect(fade); T.add(dest);
    crackle(T, dest, r);
    const topic = String(st.topic || st.title || '').toLowerCase();
    if (st.band === 'nature') nature(T, dest, topic, r);
    else if (st.band === 'music') music(T, dest, topic, r);
    else if (st.band === 'signal') {
      pad(T, dest, r);
      if (st.morse) {
        const unit = 0.11; let t = ac.currentTime + 1.4;
        for (const ch of st.morse) { if (ch === '.' || ch === '-') { const d = ch === '.' ? unit : unit * 3; tone(T, dest, { f0: 690, t, dur: d, gain: 0.18, attack: 0.005 }); t += d + unit; } else t += ch === '/' ? unit * 3 : unit * 2; }
      } else say(T, String(st.digits || '').replace(/\d/g, (d) => d + ' ').replace(/ {2,}/g, ' . '), { pitch: 0.55, rate: 0.7, again: true });
    } else {
      pad(T, dest, r);
      say(T, st.speech || '', { pitch: st.band === 'stories' ? 1.1 : 0.95 });
    }
  }

  function tune(st) {
    pending = st;
    if (!on || !ac) return;
    if (cur && cur.id === st.id) return;
    stopCur();
    start(st);
  }
  return {
    get enabled() { return on; },
    async enable(want) {
      if (want) {
        if (!ac) {
          const C = window.AudioContext || window.webkitAudioContext;
          if (!C) return false;
          ac = new C();
          out = ac.createGain(); out.gain.value = 0.55;
          const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 200;
          const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4800;
          const comp = ac.createDynamicsCompressor();
          out.connect(hp); hp.connect(lp); lp.connect(comp); comp.connect(ac.destination);
        }
        try { await ac.resume(); } catch (e) { /* needs another tap */ }
        on = true;
        if (pending) { const p = pending; cur = null; tune(p); }
      } else { on = false; stopCur(); }
      return on;
    },
    tune,
    stop() { pending = null; stopCur(); },
  };
}
