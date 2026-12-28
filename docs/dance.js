// How much Mizzle moves to what is on the radio. Nothing here listens to the audio (a stream from another site cannot be
// analysed), so it is worked out from what the station is, what the track is called, his mood and what he is into.
// The same station and track always get the same answer, so it looks like taste, not noise.
import { relatesTo } from './life.js?v=20261221zzzzzzzzzzzze';

const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const UPBEAT = /pop|soul|funk|reggae|oldies|indie|rock|disco|dance|urban|world|folk|salsa|latin|ska|swing|bollywood|african|cumbia|tango|anime|asian|eclectic|jazz|electronic|k-pop|music hall|waltz/i;
const CALM = /classical|ambient|mellow|chill|lounge|piano|drone|lullaby|space|meditation|nature|drama|stories|welsh|gaelic|hymn/i;
const TALK = /talk|news|local|speech|sport/i;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// beats per minute for the kind of music (a steady guess, nudged a little by the track)
export function tempoOf(genre, key) {
  const g = String(genre || '');
  const base = /reggae|folk|waltz|soul|mellow|lounge/i.test(g) ? 80 : /classical|ambient|drone|chill/i.test(g) ? 68 : /dance|disco|pop|electronic|urban|k-pop/i.test(g) ? 118 : /rock|funk|indie|ska|salsa|latin|swing/i.test(g) ? 104 : 96;
  return base + (hash(key) % 17) - 8;
}

// returns { amount 0..1, bpm } or null when there is nothing to move to
export function danceFor({ genre, title, station, mood, skills = [], t = 0 }) {
  const g = `${genre || ''}`.trim();
  const key = `${station || ''}|${title || ''}`;
  if (!g && !title && !station) return null;
  if (TALK.test(g) && !UPBEAT.test(g)) return { amount: 0.1 + (hash(key) % 8) / 100, bpm: 60 }; // just listening, now and then a nod
  let a = UPBEAT.test(g) ? 0.55 : CALM.test(g) ? 0.25 : 0.4;
  // what he is into
  const words = [g, ...String(title || '').toLowerCase().split(/\W+/).filter((w) => w.length > 3), ...String(station || '').toLowerCase().split(/\W+/).filter((w) => w.length > 3)].filter(Boolean);
  const into = skills.filter((k) => relatesTo(k.name, words.map((w) => w.slice(0, 5)))).length;
  a += Math.min(0.3, into * 0.15);
  a += ((hash(key + 'x') % 100) / 100 - 0.5) * 0.4; // this song, this much
  a += /cheer|happy|excit|joy|playful/i.test(mood || '') ? 0.1 : /sad|tired|low|gloom|lonely/i.test(mood || '') ? -0.12 : 0;
  a *= 0.88 + 0.12 * Math.sin(t / 17 + (hash(key) % 7)); // it comes and goes a little through the song
  return { amount: clamp(a, 0.08, 1), bpm: tempoOf(g, key) };
}

// what his hands do while he makes something: shape clay and mud, set stones, or lash sticks and reeds
export function craftKindOf(th) {
  const count = {};
  for (const q of (th.model && th.model.parts) || []) count[q.mat || ''] = (count[q.mat || ''] || 0) + 1;
  const top = Object.keys(count).sort((a, b) => count[b] - count[a])[0] || (th.mats || [])[0] || '';
  const k = th.kind || '';
  if (top === 'stone' || k === 'cairn') return 'stack';
  if (top === 'sticks' || top === 'reeds' || top === 'cord' || top === 'leaves' || k === 'bench' || k === 'sign') return 'bind';
  return 'knead';
}
