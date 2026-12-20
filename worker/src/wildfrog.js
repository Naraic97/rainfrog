// A wild frog lives in the reeds by the pond. It is part of the island, not a screen or a radio: it calls now and then, mostly in the
// rain and at night, and Mizzle hears it only when he is near the water. He is given plain words about the sound and nothing else:
// no name for it and no meaning. Sometimes it answers when he calls near the pond.
import * as life from '../../docs/life.js';

const KEEP_EVENTS = 400;
export const HEARING_RANGE = 11; // how close to the pond he has to be to hear it
export const CALL_EVERY_MS = 25 * 60_000; // at most one call by itself in this time
export const ANSWER_EVERY_MS = 4 * 60_000;

// plain descriptions of a small frog's call, in the words a creature with no names for things would use
const CALLS = {
  rain: [
    'from the reeds comes a low, soft croak, three times in a row, a little rattly, like a wet stick drawn across a rough stone',
    'out of the wet reeds, a quick run of soft clicks, then one long low note that sags at the end',
    'in the reeds something croaks, slow and deep, and stops, and a little later croaks again, as if answering itself',
    'from the pond edge, a rolling purr that rises, holds, then breaks into small wet pops',
  ],
  night: [
    'in the dark by the pond, a low croak, two slow notes, and then the reeds go quiet',
    'from the black water, a soft rattling croak, again and again, never quite the same twice',
    'a deep, dry croak from the reeds, and after a gap, a higher one that sounds further off',
  ],
  day: [
    'from the reeds, one short croak, low and rough, and then nothing',
    'something in the reeds gives a quick burst of soft clicks and goes still',
  ],
};
const ANSWERS = [
  'from the reeds, a croak comes back, low and rough, as soon as you stop',
  'something in the reeds answers you with one slow croak, then waits, as if listening',
  'the reeds croak back at you, twice, the second note higher than the first',
  'a soft rattle answers from the pond edge, close to the sound you made',
];

const hourOf = (t) => new Date(t).getUTCHours();
const pick = (arr, r) => arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
const addEvent = (m, e) => ({ ...m, events: [...m.events, e].slice(-KEEP_EVENTS) });
const near = (x, z) => Math.hypot(x - life.PLACES.pond.x, z - life.PLACES.pond.z) <= HEARING_RANGE;

// the island's side of it: when it calls by itself, and whether it answers
export function wildFrogStep(sim, m, now, rnd = Math.random) {
  const w = m.wild || { lastCallAt: 0, lastAnswerAt: 0, heard: 0, answers: 0, seenText: null };
  const asleep = !!(sim.act && sim.act.kind === 'sleep');
  if (asleep) return m;
  const p = life.pose(sim, now);
  const here = near(p.x, p.z);
  const wet = (life.weatherInfo(sim.weather) || {}).wet;
  const night = hourOf(now) >= 19 || hourOf(now) < 5;
  // it answers when he calls from near the water, and a better caller is answered more often
  if (here && p.text && p.text !== w.seenText) {
    const level = Math.min(5, Math.max(0, ((m.levels || {})[Object.keys(m.levels || {}).find((k) => /call|croak|sound|voice/i.test(k))] || 0)));
    const chance = 0.25 + 0.1 * level;
    let next = { ...w, seenText: p.text };
    if (now - w.lastAnswerAt >= ANSWER_EVERY_MS && rnd() < chance) {
      next = { ...next, lastAnswerAt: now, lastCallAt: now, heard: w.heard + 1, answers: w.answers + 1 };
      return addEvent({ ...m, wild: next }, { t: now, kind: 'wildfrog', label: pick(ANSWERS, rnd()), text: null });
    }
    return { ...m, wild: next };
  }
  // by itself: when it is wet or dark, now and then (more in the rain), and only heard when he is by the water
  const every = wet ? CALL_EVERY_MS : night ? 2 * CALL_EVERY_MS : 6 * CALL_EVERY_MS;
  if (now - w.lastCallAt < every) return m;
  if (rnd() > 0.35) return { ...m, wild: { ...w, lastCallAt: now - every + 5 * 60_000 } }; // not this time; try again in five minutes
  const set = wet ? CALLS.rain : night ? CALLS.night : CALLS.day;
  const label = pick(set, rnd());
  if (!here) return { ...m, wild: { ...w, lastCallAt: now } }; // it called, but he was too far to hear it
  return addEvent({ ...m, wild: { ...w, lastCallAt: now, heard: w.heard + 1 } }, { t: now, kind: 'wildfrog', label, text: null });
}
