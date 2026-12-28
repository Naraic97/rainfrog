// What the instruments he has made sound like. The sound is worked out from what the thing is (a drum, a whistle, a rattle...),
// what it is made of (a clay drum is deep and warm, a stone one clacks) and how big it is, so no two sound quite alike.
// It only returns plain notes; sound.js plays them safely and quietly, and only after a visitor switches sound on. The frog cannot change this file.
import { isFired } from './music.js?v=20261221zzzzzzzzzzzzt';
const FAMILIES = [
  ['drum', /\b(drum|tabor|tom-?tom|bodhran|tambour\w*|darbuka|udu|ghatam|djembe|bongos?)\b/i],
  ['whistle', /\b(whistle|ocarina|flageolet)\b/i],
  ['flute', /\b(flute|pipes?|panpipes?|recorder|fife|reed horn)\b/i],
  ['horn', /\b(horn|trumpet|conch|didgeridoo)\b/i],
  ['rattle', /\b(rattle|shaker|maracas?|seed pod)\b/i],
  ['chime', /\b(chimes?|bells?|gong|glockenspiel)\b/i],
  ['strings', /\b(lyre|harp|zither|fiddle|lute|banjo|guitar|string instrument)\b/i],
  ['clack', /\b(xylophone|marimba|clappers?|clackers?|bones|lithophone|tambourine)\b/i],
];
export const instrumentFamily = (c) => { const t = `${(c && c.name) || ''} ${(c && c.desc) || ''}`; const f = FAMILIES.find(([, re]) => re.test(t)); return f ? f[0] : null; };
const hash = (s) => { let h = 7; for (const ch of String(s || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];

// the main material decides the voice
function stuffOf(c) {
  const m = (c && c.mats) || [];
  const t = `${c.name || ''} ${c.desc || ''}`;
  if (m.includes('clay') || m.includes('firedclay') || /\bclay\b/i.test(t)) return 'clay';
  if (m.includes('stone') || /\b(stone|pebble)s?\b/i.test(t)) return 'stone';
  if (m.includes('planks') || m.includes('sticks') || /\b(wood|wooden|stick|bamboo)\b/i.test(t)) return 'wood';
  if (m.includes('reeds') || /\b(reed|grass)\b/i.test(t)) return 'reed';
  return 'other';
}
// bigger things are deeper
function sizeK(c) {
  const parts = (c && c.model && c.model.parts) || [];
  if (!parts.length) return 1;
  const big = Math.max(...parts.map((p) => Math.max(...(p.size || [0.3]))));
  return clamp(0.55 / Math.max(0.1, big), 0.65, 1.6);
}

export function instrumentNotes(c) {
  const fam = instrumentFamily(c);
  if (!fam) return null;
  const stuff = stuffOf(c), k = sizeK(c), h = hash(c.id || c.name), v = h % 3;
  const N = [];
  const tone = (wave, from, to, at, dur, gain, extra = {}) => N.push({ wave, from, to, at, dur, gain, ...extra });
  if (fam === 'drum' && (c.bare || (c.kind === 'own' && stuff === 'clay' && !c.skin && !isFired(c) && /\b(udu|ghatam|pot)\b/i.test(c.name || '')))) {
    // only a hollow shell: a dull knock with a finger, twice. Short, with no one note to it, and nothing deep, or it sounds like a drum with a skin
    for (const [at, vel] of [[0, 1], [0.55, 0.7]]) {
      if (stuff !== 'clay') [[430, 0.16, 0.035], [632, 0.15, 0.03], [899, 0.11, 0.025]].forEach(([f, g, d]) => tone('sine', f * Math.sqrt(k), f * Math.sqrt(k), at, d, g * vel));
      tone('noise', 0, 0, at, 0.025, 0.2 * vel, { low: stuff === 'clay' ? 900 : 2600, high: stuff === 'clay' ? 200 : 350 }); // unfired clay has no ring in it at all
    }
  } else if (fam === 'drum') {
    // a deep thump with the pitch dropping, and a soft slap of the hand or stick on the skin
    const base = ({ clay: 125, wood: 165, stone: 230, reed: 150, other: 145 })[stuff] * k;
    const ring = stuff === 'clay' ? 0.42 : stuff === 'stone' ? 0.16 : 0.3;
    const pat = [[[0, 1], [0.5, 0.7], [0.95, 1]], [[0, 1], [0.3, 0.6], [0.6, 0.6], [1.0, 1]], [[0, 1], [0.7, 0.8], [1.1, 0.7]]][v];
    for (const [at, vel] of pat.slice(0, 3)) {
      tone('sine', base * 2.1, base, at, ring, 0.75 * vel, { low: stuff === 'clay' ? 500 : 900 });
      tone('noise', 0, 0, at, 0.05, 0.22 * vel, { low: stuff === 'clay' ? 1100 : 2600, high: 200 });
      if (stuff === 'clay') tone('sine', base * 1.5, base * 1.48, at, 0.5, 0.09 * vel); // the hollow pot keeps humming
    }
  } else if (fam === 'whistle') {
    const f = (1050 + v * 140) * k;
    [[0, f, f * 1.25], [0.45, f * 1.25, f * 1.1], [0.9, f * 1.1, f * 1.4]].forEach(([at, a, b]) => { tone('sine', a, b, at, 0.38, 0.35, { trill: v === 2 ? 14 : 0 }); tone('noise', 0, 0, at, 0.38, 0.05, { high: 2800 }); });
  } else if (fam === 'flute') {
    const f = 330 * k;
    const tune = [[0, 2, 3], [1, 3, 2], [2, 4, 1], [0, 1, 3]][v] || [0, 2, 3];
    [0, 1, 2, 3, 4].forEach((i) => { const step = PENTA[(tune[i % 3] + i) % PENTA.length]; tone('triangle', f * step, f * step, i * 0.34, 0.3, 0.3, { trill: 5 }); });
    tone('noise', 0, 0, 0, 1.6, 0.03, { high: 2500 });
  } else if (fam === 'horn') {
    const f = 130 * k;
    tone('sawtooth', f, f * 1.05, 0, 0.9, 0.3, { low: 650 });
    tone('sawtooth', f * 1.5, f * 1.5, 1.0, 0.8, 0.26, { low: 650 });
  } else if (fam === 'rattle') {
    for (let i = 0; i < 9; i++) tone('noise', 0, 0, i * 0.065 + (i % 3 === 2 ? 0.03 : 0), 0.05, 0.32 - i * 0.015, { high: stuff === 'stone' ? 1800 : 3200, low: 9000 });
  } else if (fam === 'chime') {
    const f = (680 + v * 90) * k;
    tone('sine', f, f, 0, 1.8, 0.3); tone('sine', f * 2.76, f * 2.76, 0, 1.1, 0.14); tone('sine', f * 5.4, f * 5.4, 0, 0.6, 0.07);
    tone('sine', f * 1.5, f * 1.5, 0.7, 1.5, 0.22);
  } else if (fam === 'strings') {
    const f = 260 * k;
    [0, 2, 3, 4, 3].forEach((s, i) => { const x = f * PENTA[(s + v) % PENTA.length]; tone('triangle', x, x * 0.99, i * 0.3, 0.5, 0.32, { low: 2400 }); });
  } else if (fam === 'clack') {
    const f = (700 + v * 120) * k;
    [0, 0.25, 0.5, 0.9].forEach((at, i) => { tone('noise', 0, 0, at, 0.04, 0.4, { high: 600, low: 3500 }); tone('sine', f * PENTA[(i * 2) % 5], f * PENTA[(i * 2) % 5] * 0.9, at, 0.14, 0.25); });
  }
  return N.slice(0, 12);
}

// A rhythm he chose, as separate strikes: x a beat, X a hard one, o a soft tap on the rim, . a rest.
// Drums use their own voice (clay deep, wood tighter, stone clacky); other instruments play their usual notes on each beat.
export const STEP = 0.24;
export function rhythmHits(c, pattern) {
  const fam = instrumentFamily(c);
  if (!fam) return [];
  const stuff = stuffOf(c), k = sizeK(c);
  const hits = [];
  const base = ({ clay: 125, wood: 165, stone: 230, reed: 150, other: 145 })[stuff] * k;
  const ring = stuff === 'clay' ? 0.4 : stuff === 'stone' ? 0.15 : 0.28;
  const one = instrumentNotes(c) || [];
  String(pattern || '').slice(0, 16).split('').forEach((ch, i) => {
    if (ch === '.' || !'xXo'.includes(ch)) return;
    const vel = ch === 'X' ? 1 : ch === 'o' ? 0.35 : 0.7, at = i * STEP;
    if (fam === 'drum') {
      const f = ch === 'o' ? base * 1.9 : base;
      hits.push({ at, notes: [
        { wave: 'sine', from: f * 2.1, to: f, at: 0, dur: ch === 'o' ? 0.1 : ring, gain: 0.8 * vel, low: stuff === 'clay' ? 500 : 900 },
        { wave: 'noise', from: 0, to: 0, at: 0, dur: 0.05, gain: 0.24 * vel, low: stuff === 'clay' ? 1100 : 2600, high: 200 },
      ] });
    } else {
      const n = one[(i % Math.max(1, one.length))];
      if (n) hits.push({ at, notes: [{ ...n, at: 0, gain: Math.min(1, (n.gain || 0.3) * (0.6 + vel * 0.6)) }] });
    }
  });
  return hits.slice(0, 16);
}
