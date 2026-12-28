// The radio in the workshop: what it can pick up, how it levels up, and how it sounds on the page.
// The rules half is pure and shared with the Worker. The sound half only runs in a visitor's browser, only after they switch it on,
// and makes everything itself (no audio files, no outside addresses). It cannot be changed by the frog.

export const BANDS = {
  nature: { name: 'Wild Air', blurb: 'birdsong, rain, the sea', topics: ['blackbird', 'song thrush', 'robin', 'wren', 'nightingale', 'tawny owl', 'house cricket', 'tree frog', 'thunderstorm', 'rain', 'monsoon', 'waterfall', 'ocean waves', 'humpback whale song', 'cuckoo', 'skylark', 'dawn chorus', 'barn owl', 'wind'] },
  music: { name: 'Midland Music', blurb: 'tunes and a friendly voice', topics: ['jazz', 'blues', 'folk music', 'violin', 'cello', 'accordion', 'harp', 'bagpipes', 'banjo', 'piano', 'flute', 'steel drum', 'gamelan', 'didgeridoo', 'lullaby', 'waltz', 'ukulele', 'church organ'] },
  history: { name: 'Old Favourites', blurb: 'old tunes, a bit crackly', topics: ['waltz', 'music hall song', 'ragtime', 'sea shanty', 'hymn tune', 'brass band', 'barn dance', 'lullaby', 'dance band', 'jig'] },
  curious: { retired: true, name: 'Chatterbox FM', blurb: 'a presenter chatting, the weather and the time', topics: ['the weather', 'a dedication', 'a competition', 'a joke', 'the time', 'a jingle', 'a request'] },
  stories: { retired: true, name: 'Storytime', blurb: 'little made-up tales', topics: ['a small fox', 'a lost button', 'a sleepy hedgehog', 'a puddle', 'a lantern', 'a kind owl', 'a long walk', 'a boat made of leaves'] },
  signal: { name: 'Unknown Signals', blurb: 'numbers, beeps and puzzles', topics: [] },
  // found only once it has built an antenna
  sky: { name: 'High Static', blurb: 'slow, spacey humming', far: true, topics: ['humming', 'drifting', 'twinkling', 'far-off drone'] },
  deep: { name: 'Deep Water', blurb: 'slow bubbling sounds', far: true, topics: ['bubbling', 'a slow tide', 'a low call'] },
  faraway: { name: 'Faraway Voices', blurb: 'music from a long way off', far: true, topics: ['folk music', 'gamelan', 'bagpipes', 'steel drum', 'accordion', 'harp'] },
};
export const BASE_BANDS = Object.keys(BANDS).filter((b) => !BANDS[b].far && !BANDS[b].retired);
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

// shows it has set itself to tune in to, once it keeps its own schedule (level 6)
export const showsOf = (radio) => (radioLevel(radio.listens) >= 6 ? radio.shows || [] : []);
export const showNow = (radio, now) => showsOf(radio).find((s) => s.hour === new Date(now).getUTCHours()) || null;
export function addShow(radio, e, now) {
  const shows = radio.shows || [];
  if (shows.some((s) => s.band === e.band && s.topic === e.topic)) return radio;
  const hour = new Date(now).getUTCHours();
  return { ...radio, shows: [...shows.filter((s) => s.hour !== hour), { id: `${e.band}:${e.topic}`, band: e.band, topic: e.topic, title: e.title, hour, at: now }].slice(-4) };
}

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

// every station he has had on: how many times, and when last. Before this was kept it is counted from what is still written down
export function tunedTo(radio) {
  if (radio.tuned) return radio.tuned; const out = {}; for (const e of radio.log || []) if (e.station) out[e.station] = [((out[e.station] || [0])[0]) + 1, e.at];
  for (const c of [...(radio.catalogue || []).map((c) => [c.station && c.station.name, c.at]), ...(radio.programmes || []).map((p) => [p.station, p.at])]) if (c[0] && !out[c[0]]) out[c[0]] = [1, c[1]];
  return out;
}
// what a listen adds to the radio's memory
export function noteListen(radio, entry, now) {
  const counts = { ...radio.counts, [entry.band]: (radio.counts[entry.band] || 0) + 1 };
  const p = period(now);
  const periods = { ...radio.periods, [p]: { ...(radio.periods[p] || {}), [entry.band]: ((radio.periods[p] || {})[entry.band] || 0) + 1 } };
  const found = entry.discovered && !(radio.found || []).includes(entry.discovered) ? [...(radio.found || []), entry.discovered] : radio.found || [];
  const listens = radio.listens + 1, was = tunedTo(radio), tuned = entry.station ? { ...was, [entry.station]: [((was[entry.station] || [0])[0]) + 1, entry.at || now] } : was;
  return { ...radio, listens, tuned, level: radioLevel(listens), counts, periods, found, log: [...(radio.log || []), entry].slice(-30) };
}


// ---------- what is on: an ordinary radio, music and a friendly voice, the weather and the time, little tales. No facts. ----------
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const seeded = (r) => { let a = Math.floor(r * 4294967296) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const WORDS = { night: 'in the middle of the night', morning: 'this morning', afternoon: 'this afternoon', evening: 'this evening' };
export function broadcast(band, topic, r, ctx = {}) {
  const g = seeded(r), pickOne = (arr) => arr[Math.floor(g() * arr.length) % arr.length];
  const when = WORDS[ctx.period] || 'right now';
  const weather = ctx.weather ? `Outside, ${ctx.weather.replace(/\.$/, '')}.` : 'Outside, well, have a look for yourself.';
  const B = BANDS[band];
  let title = topic ? cap(topic) : B.name, lines = [];
  if (band === 'nature') {
    lines = [pickOne(['A long stretch of it, with nothing else.', 'Soft and steady.', 'Somewhere far off, then closer.', 'Just the sound, and the dark.', 'Not a word, only the air.'])];
    return { title, extract: `${cap(topic)}. ${lines[0]}`, lines: [], speech: '' };
  }
  if (band === 'music' || band === 'history' || band === 'faraway') {
    const intro = band === 'history' ? `${B.name}. Dusting off a ${topic} from long ago.` : band === 'faraway' ? `Faraway Voices. A ${topic} from a long way off. Hold on to your hat.` : `You are listening to ${B.name}. Here is a bit of ${topic} for you.`;
    lines = [intro, pickOne(['That was lovely. Stay with us.', 'Still here, still playing. Something gentle coming up.', `It is ${when} on ${B.name}, and the kettle is on.`, 'Turn it up a little, if you like.']), weather, pickOne(['More music in a moment.', 'Do not go anywhere.', 'And now, back to the tunes.'])];
  } else if (band === 'curious') {
    const hr = ctx.hour == null ? null : ctx.hour % 12 || 12;
    const bits = {
      'the weather': ['Time for the weather.', weather, 'That is all from me.'],
      'a dedication': ['This next one goes out to everyone who is awake right now.', 'You know who you are.'],
      'a competition': ['Today is competition time.', 'What is the smallest thing you can see from where you are sitting? Ring in with your answer. The lines are open.'],
      'a joke': [pickOne(['What do you call a puddle with big ideas? A pond.', 'Why are clouds never lonely? They always drift about in a crowd.', 'What did the moss say to the stone? Do not mind me, I will just sit here.', 'Why did the snail take the ladder? It was in no hurry to get down.'])],
      'the time': [hr ? `It is about ${hr} o'clock ${when}.` : `It is ${when}.`, 'Plenty of day left, or plenty of night, depending.'],
      'a jingle': ['Chatterbox, Chatterbox, always on, never off!', 'Chatterbox FM.'],
      'a request': ['A request has come in for something slow and warm.', 'We will see what we can do.'],
    }[topic] || ['Chatterbox FM. Stay with us.'];
    lines = ['You are listening to Chatterbox FM.', ...bits, pickOne(['And now, the music.', 'More chat after this.', 'Do not touch that dial.'])];
    title = `Chatterbox FM: ${topic}`;
  } else if (band === 'stories') {
    lines = [`Storytime. Tonight, a tale about ${topic}.`,
      `Once there was ${topic}. One evening, ${topic} set off to find ${pickOne(['somewhere warm to sleep', 'the end of the rain', 'a song that had gone missing', 'a friend who lived beyond the hill', 'the sound of the sea'])}.`,
      `On the way it met ${pickOne(['a very slow snail', 'a talkative crow', 'a puddle that would not move', 'two moths arguing about the moon'])}, who said, ${pickOne(['"Take your time."', '"It is nearer than you think."', '"Have you tried looking behind you?"'])}`,
      `In the end, ${pickOne(['it found it, and it was smaller than expected', 'it did not find it, but it found something better', 'it found it, and it was exactly where it had started', 'it fell asleep first, which turned out to be the answer'])}. The end.`];
  } else {
    lines = [`${B.name}. ${cap(topic || 'a low hum')}, drifting in from somewhere a long way off.`];
  }
  return { title, extract: lines.join(' ').slice(0, 520), lines, speech: lines[0] };
}

// when nobody is listening the radio is still playing something: the dial wanders by itself, so this is what it is on
// real streams that play almost everywhere, used when the chosen station will not play in a visitor's browser
// SomaFM runs several servers and two formats; when one will not play on someone's phone, the others often do
// the BBC's own addresses for the same stations, for when the public list that points at them does not answer
const BBC_POOL = { bbc_radio_four_extra: 26173715, bbc_radio_fourfm: 55057080, bbc_radio_two: 74208725, bbc_6music: 81827798 };
// the BBC keeps some programmes for the UK. A listener who is in the UK can have the UK sending; anywhere else it is refused, and the one for the world is used
export const homeFeed = (url) => { const b = /^https:\/\/lsn\.lv\/bbcradio\.m3u8\?station=(\w+)/.exec(url || ''); return b ? `https://lsn.lv/bbcradio.m3u8?station=${b[1]}&bitrate=320000&uk=1` : null; };
// other addresses of the long wave stations, for when the usual one does not answer
const SPARE = {
  'https://icecast.radiofrance.fr/franceinter-midfi.mp3': ['https://icecast.radiofrance.fr/franceinter-hifi.aac', 'https://stream.radiofrance.fr/franceinter/franceinter_hifi.m3u8'],
  'https://stream.europe1.fr/europe1.mp3': ['https://europe1.lmn.fm/europe1.mp3'],
  'https://live-icy.gss.dr.dk/A/A03H.mp3': ['https://drliveradio2.akamaized.net/hls/live/2118698/p1/masterab.m3u8'],
};
export function alternates(url) {
  if (SPARE[url]) return SPARE[url];
  if (/musicradio\.com\/LBCLondon$/.test(url || '')) return ['https://media-ssl.musicradio.com/LBCUK', 'https://media-ssl.musicradio.com/LBC973MP3Low']; if (/planetradio\.co\.uk\/net2national\.aac$/.test(url || '')) return ['https://stream-mz.planetradio.co.uk/net2national.mp3', 'https://stream-al.planetradio.co.uk/net2national.aac'];
  const b = /^https:\/\/lsn\.lv\/bbcradio\.m3u8\?station=(\w+)/.exec(url || ''); if (b && BBC_POOL[b[1]]) return [`https://as-hls-ww-live.akamaized.net/pool_${BBC_POOL[b[1]]}/live/ww/${b[1]}/${b[1]}.isml/${b[1]}-audio%3d96000.norewind.m3u8`];
  const m = /^https:\/\/ice\d\.somafm\.com\/([\w-]+?)-\d+-(?:mp3|aac)$/.exec(url || '');
  if (!m) return [];
  return [`https://ice2.somafm.com/${m[1]}-128-mp3`, `https://ice4.somafm.com/${m[1]}-128-mp3`, `https://ice1.somafm.com/${m[1]}-128-aac`].filter((u) => u !== url);
}
// hls.js, fetched only when a station needs it (a BBC one in a browser that cannot play HLS itself)
let hlsLoad = null;
const loadHls = () => hlsLoad || (hlsLoad = new Promise((res) => {
  try {
    if (typeof window === 'undefined') return res(null);
    if (window.Hls) return res(window.Hls);
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.light.min.js';
    sc.onload = () => res(window.Hls || null); sc.onerror = () => { hlsLoad = null; res(null); };
    document.head.append(sc);
  } catch (e) { res(null); }
}));
const deadHosts = new Map();
export const BACKUP_STREAMS = [
  { url: 'https://stream.radioparadise.com/mp3-128', name: 'Radio Paradise', country: 'the United States' },
  { url: 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128', name: 'Radio Swiss Classic', country: 'Switzerland' },
  { url: 'https://stream.srg-ssr.ch/m/rsj/mp3_128', name: 'Radio Swiss Jazz', country: 'Switzerland' },
  { url: 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service', name: 'BBC World Service', country: 'the United Kingdom' },
];

export function houseStation(now, ctx = {}) {
  const d = dialAt(now, []);
  const slot = Math.floor(now / (25 * 60_000));
  const r = ((Math.imul(slot ^ 0x85ebca6b, 2246822519) >>> 0) % 100000) / 100000;
  const topic = d.band === 'signal' ? null : pickTopic(d.band, emptyRadio(), r);
  if (d.band === 'signal') { const sig = signalContent(r); return { id: `house${slot}`, band: 'signal', freq: d.freq, title: sig.title, extract: sig.extract, digits: sig.digits, morse: sig.morse, kind: sig.kind, lines: [] }; }
  return { id: `house${slot}`, band: d.band, freq: d.freq, topic, ...broadcast(d.band, topic, r, ctx) };
}

// ---------- the sound ----------
export function makeRadioAudio() {
  let ac = null, out = null, on = false, cur = null, pending = null;
  // one audio element, started during a tap, is reused for every stream after: phones only let a tapped element play, so a station the frog tunes by himself would otherwise be refused
  let shared = null, sharedOwner = null;
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=';
  function unlockShared() { try { if (typeof Audio === 'undefined') return; if (!shared) { shared = new Audio(); shared.preload = 'none'; } shared.src = SILENT; const p = shared.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no sound element */ } }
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

  function say(T, text, { pitch = 1, rate = 0.92, again = false, delay = 1100 } = {}) {
    if (!supportsSpeech()) return;
    const go = () => {
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-GB'; u.pitch = pitch; u.rate = rate; u.volume = 0.8;
        if (again) u.onend = () => { if (cur && cur.T === T) T.later(() => { if (cur && cur.T === T) { const v = new SpeechSynthesisUtterance(text); v.lang = 'en-GB'; v.pitch = pitch; v.rate = rate; v.volume = 0.8; window.speechSynthesis.speak(v); } }, 8000); };
        window.speechSynthesis.speak(u);
      } catch (e) { /* no voice available */ }
    };
    T.later(go, delay);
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
    // a real station: just play the stream. If it will not play here, fall back to something made up so it is never silent.
    // Some stations will not play in some browsers, so other real stations are tried before anything made up is used.
    if (st.stream && /^https:\/\//.test(st.stream) && typeof Audio !== 'undefined') {
      const tries = [...(homeFeed(st.stream) ? [{ url: homeFeed(st.stream), name: null, alt: true, home: true }] : []), { url: st.stream, name: null }, ...alternates(st.stream).map((url) => ({ url, name: null, alt: true })), ...BACKUP_STREAMS.filter((b) => b.url !== st.stream)];
      // a server that gave this device nothing a moment ago is not waited for again
      const quiet = (u) => { try { return (deadHosts.get(new URL(u).host) || 0) > Date.now() - 20 * 60000; } catch (e) { return false; } };
      { const live = tries.filter((t) => t.name || !quiet(t.url)); tries.length = 0; tries.push(...live); }
      let i = 0, el = null, hls = null, again = 0;
      const kill = () => { try { if (hls) { hls.destroy(); hls = null; } } catch (e) { /* gone */ } try { if (el && el === shared && sharedOwner !== T) { el = null; return; } if (el) { el.onerror = null; el.onplaying = null; el.pause(); el.removeAttribute('src'); el.load(); } } catch (e) { /* gone */ } };
      T.add({ stop: kill, disconnect() {} });
      let why = '';
      const codeText = (e) => (e && e.code === 2 ? 'network error' : e && e.code === 3 ? 'could not decode' : e && e.code === 4 ? 'not supported or blocked' : e && e.code === 1 ? 'aborted' : 'failed');
      const tell = (state, name) => { try { if (typeof window !== 'undefined' && cur && cur.T === T) window.dispatchEvent(new CustomEvent('radio-state', { detail: { state, name: name || null, why } })); } catch (e) { /* no page */ } };
      const giveUp = () => { if (cur && cur.T === T) { tell('fallback'); T.stop(); start({ ...st, stream: null, topic: st.topic || st.band }); } };
      const next = () => {
        kill();
        if (!cur || cur.T !== T) return;
        if (i >= tries.length) return giveUp();
        const t = tries[i++];
        try {
          const mine = shared || new Audio(); el = mine; if (mine === shared) sharedOwner = T; mine.onerror = null; mine.volume = 0.75; mine.preload = 'none';
          // the BBC's stations, and some others, are HLS playlists: Safari and iPhones play them as they are, other browsers need a small helper
          const needsHls = /\.m3u8(\?|$)/i.test(t.url) && !(mine.canPlayType && mine.canPlayType('application/vnd.apple.mpegurl'));
          if (!needsHls) mine.src = t.url;
          const mark = i; // which try this is, so a late error from an earlier one is ignored
          mine.onerror = () => { if (el === mine && i === mark) { if (!tries[mark - 1].name) why = `${new URL(t.url).host}: ${codeText(mine.error)}`; next(); } };
          // a live station can drop out later on (a phone that locks, or goes from wifi to mobile data): when nothing has come for a while it is asked for again
          let at = -1, since = Date.now(), heard = false; const began = Date.now();
          const watch = () => { if (el !== mine || i !== mark || !cur || cur.T !== T) return; const c = mine.currentTime || 0, hid = typeof document !== 'undefined' && document.hidden; if (c !== at || hid) { if (c !== at && at >= 0) { heard = true; if (Date.now() - began > 60000) again = 0; } at = c; since = Date.now(); }
            if (heard && !hid && Date.now() - since > 9000) { why = `${new URL(t.url).host}: it stopped`; if (again < 3) { again += 1; i -= 1; } return next(); }
            T.later(watch, 3000); };
          T.later(watch, 3000);
          mine.onended = () => { if (el === mine && i === mark && mine.currentSrc !== SILENT && (heard || at > 0)) { if (again < 3) { again += 1; i -= 1; } next(); } };
          mine.onplaying = () => { if (el === mine && i === mark) tell(t.name ? 'backup' : 'playing', t.name); };
          tell('connecting');
          T.later(() => { if (el === mine && i === mark && (mine.paused || mine.readyState < 3)) { if (!t.home) deadHosts.set(new URL(t.url).host, Date.now()); if (!t.name) why = `${new URL(t.url).host}: no sound after ${t.alt ? 8 : 12}s`; next(); } }, t.alt ? 8000 : 12000); // never waits for ever on a stream that goes nowhere
          if (needsHls) {
            loadHls().then((Hls) => {
              if (el !== mine || i !== mark) return;
              if (!Hls || !Hls.isSupported()) return next();
              const h = new Hls({ lowLatencyMode: false }); hls = h;
              h.on(Hls.Events.ERROR, (ev, d) => { if (d && d.fatal && el === mine && i === mark) next(); });
              h.on(Hls.Events.MANIFEST_PARSED, () => { const q = mine.play(); if (q && q.catch) q.catch((e) => { if (el !== mine || i !== mark) return; if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') giveUp(); else next(); }); });
              h.loadSource(t.url); h.attachMedia(mine);
            });
          } else {
          const p = mine.play(); if (p && p.catch) p.catch((e) => { if (el !== mine || i !== mark) return; if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') giveUp(); else next(); });
          }
          if (t.name && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('radio-backup', { detail: { name: t.name, country: t.country } }));
        } catch (e) { next(); }
      };
      next();
      return;
    }
    const dest = ac.createGain(); dest.gain.value = 1; dest.connect(fade); T.add(dest);
    // between stations on the dial: only static
    if (st.band === 'static') { loopNoise(T, dest, 'bandpass', 2400, 0.26, 0.5); loopNoise(T, dest, 'highpass', 5000, 0.07); crackle(T, dest, r); return; }
    crackle(T, dest, r);
    const topic = String(st.topic || st.title || '').toLowerCase();
    // a presenter talks now and then, line by line, while the music or the hum carries on underneath
    const talk = (gap = 30000) => { (st.lines || []).forEach((ln, i) => say(T, ln, { pitch: st.band === 'stories' ? 1.1 : 0.95, delay: 1100 + i * gap })); };
    if (st.band === 'nature') nature(T, dest, topic, r);
    else if (st.band === 'music' || st.band === 'history' || st.band === 'faraway') { music(T, dest, topic, r); talk(26000); }
    else if (st.band === 'signal') {
      pad(T, dest, r);
      if (st.morse) {
        const unit = 0.11; let t = ac.currentTime + 1.4;
        for (const ch of st.morse) { if (ch === '.' || ch === '-') { const d = ch === '.' ? unit : unit * 3; tone(T, dest, { f0: 690, t, dur: d, gain: 0.18, attack: 0.005 }); t += d + unit; } else t += ch === '/' ? unit * 3 : unit * 2; }
      } else say(T, String(st.digits || '').replace(/\d/g, (d) => d + ' ').replace(/ {2,}/g, ' . '), { pitch: 0.55, rate: 0.7, again: true });
    } else {
      pad(T, dest, r);
      if (st.band === 'deep') { const g = loopNoise(T, dest, 'lowpass', 300, 0.25); lfo(T, g.gain, 0.2, 0.12); }
      if (st.band === 'curious') music(T, dest, 'waltz', r);
      talk(st.band === 'stories' ? 15000 : 22000);
    }
  }

  function tune(st) {
    pending = st;
    if (!on || !ac) return;
    if (cur && cur.id === st.id) return;
    stopCur();
    start(st);
  }
  // back from another app, the phone may have put the sound to sleep
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (document.hidden || !on || !ac) return; try { if (ac.state !== 'running') ac.resume().catch(() => {}); if (shared && shared.paused && shared.src && sharedOwner && cur && cur.T === sharedOwner) { const p = shared.play(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* no sound */ } });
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
        unlockShared();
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
