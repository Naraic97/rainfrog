// What there is to hear where he is. Only what a frog sitting there would hear.
import * as life from '../../docs/life.js';
import { TREES } from '../../docs/trees.js';
import { nearWater } from '../../docs/terrain.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function hearingLines(sim, m, now) {
  const p = life.pose(sim, now), w = m.weather || sim.weather || {}, out = []; if (p.sleeping) return out; const wind = Number(w.windKmh) || 0, home = life.inHome(p), roof = life.inShed(p) || life.inCafe(p, 0), rain = life.snowing(w) ? 0 : { drizzle: 1, rain: 2, storm: 3 }[w.kind] || 0;
  const down = (m.trees || {}), t = TREES.filter((x) => !(down[x.id] || {}).down).map((x) => [near(x, p) - x.s * 0.9, x]).sort((a, b) => a[0] - b[0])[0], under = t && t[0] < 0.6, close = t && t[0] < 5, needles = t && ['pine', 'yew'].includes(t[1].kind);
  if (rain && home) out.push(`You can hear the rain through the earth over you, ${rain > 1 ? 'dull and steady' : 'only just'}.`);
  else if (rain && roof) out.push(`The rain is ${rain > 2 ? 'roaring' : rain > 1 ? 'drumming' : 'ticking'} on the roof over you.`);
  else if (rain && under) out.push(`The rain is falling on the ${needles ? 'needles' : 'leaves'} right over your head, and you can hear it: ${rain > 2 ? 'a roar, with wind in it' : rain > 1 ? 'a loud pattering that never stops, and big late drops that run together first and land with a tock' : needles ? 'a soft fine hiss' : 'a fine whisper, and now and then one fat drop that lands with a tock'}. ${rain < 3 ? 'Not much of it reaches you here.' : ''}`);
  else if (rain && close) out.push(`You can hear the rain on the ${needles ? 'needles' : 'leaves'} of the trees round you, ${rain > 1 ? 'a steady pattering from every side, louder than it is on the grass' : 'a fine whisper from every side'}.`);
  else if (rain && nearWater(p.x, p.z, 1.4)) out.push(`The rain is falling on the water beside you, ${rain > 1 ? 'thousands of small plinks run into one' : 'a plink here and a plink there'}.`);
  else if (life.snowing(w) && !home && !roof && w.kind === 'snow') out.push('It is snowing, and there is hardly a sound. Everything is closer and quieter than it was.');
  else if (!rain && wind > 24 && close) out.push(`The wind is in the trees: ${needles ? 'a long low sigh' : 'a rush that comes, and goes, and comes again'}.`);
  return out;
}
// the first time he hears each of these for himself, he knows that he has: it goes in the log, and among what he has found out
const FIRST = [['leaves', /rain (?:is falling )?on the leaves/i, 'heard the rain falling on the leaves', 'I have heard rain on leaves for myself, standing by the trees'], ['needles', /rain (?:is falling )?on the needles/i, 'heard the rain in the pine needles', 'Rain on pine needles is a soft fine hiss, quieter than on leaves'], ['roof', /on the roof over you/i, 'heard the rain on a roof', 'Under a roof the rain is louder than it is out in it'], ['earth', /rain through the earth/i, 'heard the rain through the ground from inside his burrow', 'From inside the burrow the rain is a dull sound a long way up'], ['wind', /wind is in the trees/i, 'stood and listened to the wind in the trees', 'Wind in the trees comes, and goes, and comes again']];
const mine = (t) => t.replace(/\bYou\b/g, 'I').replace(/\b(over|round|beside|of|reaches) you\b/g, '$1 me').replace(/\byou\b/g, 'I').replace(/\byour\b/g, 'my');
export function hearStep(sim, m, now, keep = 400) {
  const have = m.heardHere || {}; if (FIRST.every(([id]) => have[id])) return m; const said = hearingLines(sim, m, now)[0]; if (!said) return m; const f = FIRST.find(([id, re]) => !have[id] && re.test(said)); if (!f) return m;
  return { ...m, heardHere: { ...have, [f[0]]: now }, events: [...m.events, { t: now, kind: 'found', label: f[2], text: mine(said) }].slice(-keep), lessons: [...(m.lessons || []), { at: now, by: 'hands', text: `${f[3]}: ${mine(said)}` }].slice(-200) };
}
