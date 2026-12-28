// Water that freezes. Still water gives up its heat to the cold air, the little and shallow first, and ice comes on it from the edges in and thickens slower and slower, for the ice itself
// keeps the cold off. White lying on it keeps the cold off too. Water that runs comes out of the ground too warm and moves too much: it only gets a rim. The sea is too salt, and it is never
// cold enough on the far island. All of it follows from the weather, and none of it is told to him before he meets it.
import * as life from '../../docs/life.js';
import { POND, MARSH_POOLS, lakeOut, nearWater, streamAt, brookAt } from '../../docs/terrain.js';
import { climate } from './climate.js';
import { snowing } from '../../docs/life.js';
import { POT, dress } from './salt.js';
import { alight } from './fire.js';
import { liesAt } from './weathering.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// slow: hours in which it goes most of the way to the warmth of the air. most: how thick the ice can get before there is no water left under it (cm). bed: warmth that comes up from the ground under it
export const WATERS = {
  puddle: { name: 'the puddle', slow: 4, most: 7, bed: 0.1 }, marsh: { name: 'the dark pools', slow: 9, most: 25, bed: 0.3 },
  pond: { name: 'the pond', slow: 20, most: 40, bed: 0.4 }, lake: { name: 'the wide water', slow: 48, most: 60, bed: 0.5 },
};
export const HARD = 1; // cm. From here on it carries a small frog, and keeps him out of the water
const OF = { puddle: 'puddle', pond: 'pond', shallows: 'pond', marsh: 'marsh', lake: 'lake' };
const START = { t: 6, h: 0, snow: 0 };
// one stretch of weather for one water
export function chill(s, K, w, hours) {
  const air = (Number.isFinite(w.tempC) ? w.tempC : 8) - (w.day === false && Number(w.cloud) < 40 ? 2 : 0) + K.bed, mm = Number(w.rainMm) || 0, snow = snowing(w); // under an open sky at night water loses more than the air does
  let { t, h, snow: on } = s;
  if (h <= 0) { t += (air - t) * (1 - Math.exp(-hours / K.slow)); if (snow) t -= Math.min(t > 0 ? t : 0, 0.6 * mm * hours / K.slow); if (t > 0 || air >= 0) return { t: Math.max(t, 0), h: 0, snow: 0 }; t = 0; }
  // (thin ice goes down under more white than it can bear, and what gets wet freezes on to it: only the rest keeps the cold off)
  if (air < 0) h += (0.25 * -air * hours) / (h + 2.5) / (1 + 12 * Math.min(on, h * 0.08)); else h -= (0.035 * air + (snow ? 0 : 0.012 * mm * air)) * hours * (on > 0.02 ? 0.5 : 1);
  on = h > 0.3 ? clamp(on * (1 - 0.008 * hours) + (snow ? Math.min(3, mm) * 0.022 * hours : 0) - Math.max(0, air - 0.6) * 0.006 * hours, 0, 0.32) : 0;
  return h <= 0 ? { t: 0.4, h: 0, snow: 0 } : { t: 0, h: Math.min(K.most, h), snow: on };
}
const all = (I, w, hours) => Object.fromEntries(Object.keys(WATERS).map((k) => { const was = I[k] || START, n = chill(was, WATERS[k], w, hours); let hole = n.h > 0 ? was.hole : null, dent = n.h > 0 ? was.dent : 0;
  if (hole) { const c = chill({ t: 0, h: hole.h || 0.001, snow: 0 }, WATERS[k], w, hours); hole = c.h >= Math.min(HARD, n.h) ? null : { ...hole, h: r4(Math.max(0, c.h)) }; } // it closes again by itself
  return [k, { t: r4(n.t), h: r4(n.h), snow: r4(n.snow), ...(hole ? { hole } : {}), ...(dent ? { dent } : {}) }]; }));
const STEP = H / 2;
function since(I, from, to, seed) { for (let t = from; t < to; t += STEP) I = all(I, climate(t, seed), Math.min(STEP, to - t) / H); return I; }
// running water: how much of each side of it is rim, 0 to 1. Only hard frost does it, and a low stream more than a full one
const rimOf = (was, w, level, h) => { const t = Number.isFinite(w.tempC) ? w.tempC : 8, want = clamp((-t - 0.8) / 5, 0, 0.7) * (1.2 - 0.6 * (level || 0)); return r4(was + (want - was) * (1 - Math.exp(-h / (want > was ? 8 : 3)))); };

// ---------- asking about it ----------
export const waterKey = (place) => OF[place] || null;
export const thick = (m, place) => { const s = m && m.ice && m.ice[OF[place]]; return s ? s.h : 0; };
export const holed = (m, place) => { const s = m && m.ice && m.ice[OF[place]]; return !!(s && s.hole); };
export const shut = (m, place) => thick(m, place) >= HARD && !holed(m, place); // no way down to the water
export const sealed = (m, place) => thick(m, place) >= HARD;
// which still water he is at the edge of
export function stillAt(p) {
  if (!p || life.ashore(p)) return null; const P = life.PLACES;
  if (near(p, P.puddle) < 2.6) return 'puddle'; if (streamAt(p.x, p.z).d < 1.2 || brookAt(p.x, p.z).d < 1.2) return null; if (lakeOut(p.x, p.z) < 1.8) return 'lake';
  if (near(p, P.marsh) < 6 || MARSH_POOLS.some((q) => near(p, q) < q.r + 1.2)) return 'marsh'; return nearWater(p.x, p.z, 1.8) || near(p, P.shallows) < 2.5 ? 'pond' : null;
}
// what the rest of the island (docs/life.js, and the page) goes by: only what is hard enough to matter. A hole in the puddle is as good as the puddle
export const forSim = (m) => { const o = {}; for (const k in WATERS) if (sealed(m, k) && !(k === 'puddle' && holed(m, k))) o[k] = r2(m.ice[k].h); return o; };
export const icePublic = (m) => { const I = m.ice; if (!I) return null; const o = { rim: r2(I.rim || 0) }; for (const k in WATERS) if (I[k] && I[k].h > 0.02) o[k] = { h: r2(I[k].h), snow: r2(I[k].snow), ...(I[k].hole ? { hole: { x: I[k].hole.x, z: I[k].hole.z } } : {}) }; return o; };

// ---------- the passing of time ----------
const stageOf = (h) => (h >= HARD ? 2 : h > 0.12 ? 1 : 0), Cap = (s) => s.replace(/^\w/, (x) => x.toUpperCase());
export function iceStep(sim, m, now, keep = 400) {
  const was = m.ice, dt = was ? now - was.at : Infinity; if (dt < 60_000) return { sim: { ...sim, ice: forSim(m) }, m };
  const w = m.weather || climate(now), level = (m.stream && m.stream.level) || 0, h = Math.min(dt, 6 * H) / H;
  let I = !was ? since({}, now - 5 * 24 * H, now) : dt > H ? since(was, Math.max(was.at, now - 8 * 24 * H), now) : all(was, w, dt / H);
  for (const k in WATERS) if (I[k].h >= HARD) I[k] = { ...I[k], hard: (was && was[k] && was[k].hard) || now }; // since when it has been shut
  I = { ...I, rim: rimOf((was && was.rim) || 0, w, level, h), at: now, seen: (was && was.seen) || {} };
  // what he sees of it changing, when he is by it
  const p = life.pose(sim, now), k = m.started && !p.sleeping && !life.atSail(sim) && stillAt(p); let events = m.events || [];
  if (k) { const st = stageOf(I[k].h), had = I.seen[k] || 0, N = WATERS[k].name;
    if (st !== had && !(st < had && I[k].h > [0, 0.06, HARD * 0.8][had])) { I.seen = { ...I.seen, [k]: st };
      const [label, text] = st === 2 ? [`${N} had gone hard on top`, 'He put a foot down on it, and the foot stayed where it was, on top.'] : st === 1 && had === 0 ? [`there was a clear skin on ${N}`, 'It was at the edge, thinner than a leaf and stiff, and it cracked when he leaned on it.'] : st === 1 ? [`the hard top of ${N} was going thin and grey`, 'There was water lying on it.'] : [`the last of the hard top was gone from ${N}`, null];
      events = [...events, { t: now, kind: 'weather', label, text }].slice(-keep); } }
  const n = { ...m, ice: I, events }; return { sim: { ...sim, ice: forSim(n) }, m: n };
}

// ---------- what he sees of it ----------
export function iceLines(sim, m, now) {
  const p = life.pose(sim, now), out = []; if (!m.ice || p.sleeping || life.inHome(p)) return out; const k = stillAt(p), s = k && m.ice[k];
  if (s && s.h > 0.05) { const N = WATERS[k].name, warm = Number((m.weather || {}).tempC) > 1;
    out.push(s.h < HARD ? `${Cap(N)} ${k === 'marsh' ? 'have' : 'has'} a clear skin of ice on ${k === 'marsh' ? 'them' : 'it'}, ${s.h < 0.4 ? 'at the edges, thinner than a leaf. It cracks under one finger' : 'from side to side, with white bubbles in it. It bends and creaks under your hand'}.` : `The top of ${N} is ice, hard from side to side and ${s.h < 2.5 ? 'as thick as your finger' : s.h < 6 ? 'as thick as your hand' : 'thicker than your hand'}. ${k === 'puddle' && s.h >= WATERS.puddle.most - 0.5 ? 'There is no water left under it.' : s.snow > 0.03 ? 'White lies on it, as flat as a floor.' : 'It is dark, and there is water under it.'}`);
    if (warm) out.push('It is wet on top, and going grey.'); if (s.hole) out.push(`There is a hole in it, and black water in the hole${s.hole.h > 0.1 ? ', with a new thin skin coming over it' : ''}.`); }
  if (m.ice.rim > 0.08 && (streamAt(p.x, p.z).d < 3.5 && (sim.found || []).includes('stream') && m.stream && m.stream.level > 0.02 || brookAt(p.x, p.z).d < 2.5)) out.push('The running water has ice along both its edges, in thin white shelves, and runs open between them.');
  return out;
}
export const forJudge = (m, p) => { const k = stillAt(p), h = k ? m.ice && m.ice[k] && m.ice[k].h : 0; return !h || h < 0.05 ? '' : `. The top of ${WATERS[k].name} is frozen: ice ${h < HARD ? 'as thin as a leaf' : `${Math.round(h)} cm thick, which holds him up`}${m.ice[k].hole ? ', with one hole in it down to the water' : h >= HARD ? ', and nothing here can reach the water under it unless it is broken' : ''}`; };

// ---------- what he does with it ----------
const BREAKS = /\b(break\w*|smash\w*|crack\w*|hit\w*|strik\w*|knock\w*|chip\w*|hack\w*|pound\w*|stamp\w*|jump\w*|hammer\w*|punch\w*|pok\w*|peck\w*|chop\w*|cut\w*|make|bash\w*|drop\w*|throw\w*|dig)\b/i, IT = /\b(ice|icy|hole|frozen|(?:hard|clear) (?:water|top|skin|surface)|surface|(?:through|on|at|into) (?:the |its )?(?:hard |frozen )?(?:top|puddle|pond|pool|water|skin))\b/i;
const HEAVY = /\b(axe|hammer|pick|cobble|big (?:round )?stone|rock)\b/i, HARDS = /\b(stones?|flints?|antler|spear|bone|slab|slate|pebbles?|quartz|greenstone|tooth|horn)\b/i, STICK = /\b(stick|branch|pole|staff|wood|bough)\b/i;
const SLIDES = /\b(slid\w*|skat\w*|glid\w*|skim\w*)\b/i, STANDS = /\b(walk\w*|stand\w*|step\w*|sit|sitting|lie|lying|cross\w*|climb\w*|go out)\b/i, ON = /\b(ice|frozen|hard|pond|puddle|pool|water|top|surface|it)\b/i;
const REACHES = /\b(drink\w*|sip\w*|fill\w*|scoop\w*|soak\w*|dip\w*|wash\w*|rins\w*|wet|swim\w*|bath\w*|dunk\w*|submerge\w*|steep\w*|mud|fish\w*|net|spear\w*|tadpoles?|beetles?|shrimps?|under(?:neath)?|(?:in|into) (?:the )?(?:\w+ )?(?:water|puddle|pond|pool|shallows)|set (?:the |my |a )?(?:\w+ )?(?:trap|basket))\b/i;
export const isIce = (i) => /\b(?:sheet|piece|lump|shard|bit|splinter|slab)s? of (?:clear |thin |thick |broken )?ice\b/i.test((i && i.name) || '');
const S = (shape, size, at, color, turn) => ({ shape, size, at, color, ...(turn ? { turn } : {}) });
export function work(m, sim, req, items, p, now, room = 1) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }), w = m.weather || {};
  // cold white or ice in a pot by a fire: a potful of it is a mouthful of water
  const pot = items.find((i) => POT.test(i.name || '') && !i.sea && !i.brew && !(i.holds && i.holds.length)), lump = items.find(isIce), white = /\bsnow\b|\bthe white\b/i.test(said) && m.snow && m.snow.deep > 0.04;
  const fire = (m.fires || []).some((f) => alight(f) && near(f, p) < 3), leaky = pot && /\bclay\b/i.test(pot.name) && !pot.fired && !pot.tarred;
  if (pot && !leaky && (lump || white) && fire) return R({ used: lump ? [lump.id] : [], edit: { [pot.id]: dress(pot, { pot: pot.name, model: pot.model || null, fresh: true, water: lump ? 35 : 22, salt: 0, at: now }) }, fact: 'It sank down on itself in the warm, and went grey, and then there was only water, and a great deal less of it than there had been of the other.' });
  const k = stillAt(p), s = k && m.ice && m.ice[k]; if (!s || s.h < 0.05) return null; const N = WATERS[k].name, hard = s.h >= HARD, put = (o) => ({ ...m.ice, [k]: { ...s, ...o } });
  if (BREAKS.test(said) && IT.test(said) && !/\b(?:not|without|never) (?:to )?(?:break|crack)/i.test(said) && !s.hole) {
    const by = items.find((i) => HEAVY.test(i.name)) || items.find((i) => HARDS.test(i.name)) || items.find((i) => STICK.test(i.name)), does = !by ? 0.7 : HEAVY.test(by.name) ? 4 : HARDS.test(by.name) ? 2.2 : 0.9, dent = (s.dent || 0) + does;
    if (dent < s.h) return R({ got: false, ice: put({ dent: r2(dent) }), fact: `${by ? 'It jumped back in his hands.' : 'It hurt.'} ${does >= 2 ? 'White dust flew up, and there was a white star where he had hit it, and a hollow in the middle of the star.' : 'There was one white scratch to show for it.'} Under that it was as hard as before.` });
    const gone = k === 'puddle' && s.h >= WATERS.puddle.most - 0.5, x = r2(p.x + (k === 'puddle' ? (life.PLACES.puddle.x - p.x) * 0.6 : k === 'pond' ? (POND.x - p.x) * 0.3 : 0)), z = r2(p.z + (k === 'puddle' ? (life.PLACES.puddle.z - p.z) * 0.6 : k === 'pond' ? (POND.z - p.z) * 0.3 : 0));
    const piece = hard && room > 0 ? [{ name: 'a piece of clear ice', note: 'Clear, with a string of white bubbles in it, and sharp along the broken side. It is so cold it sticks to a wet hand.', traits: ['cold', 'hard', 'brittle', 'slippery'], wet: 60, model: { v: 1, parts: [S('box', [0.42, 0.05, 0.3], [0, 0.03, 0], '#cfe6ee', [0, 0.3, 0]), S('box', [0.2, 0.045, 0.24], [0.18, 0.03, 0.08], '#dcf0f5', [0, 0.9, 0])] } }] : [];
    if (gone) return R({ ice: put({ dent: 0 }), made: piece, fact: 'A piece came away, and there was more of the same under it, and then the ground. There was no water anywhere in it.' });
    return R({ ice: put({ dent: 0, hole: { x, z, h: 0, at: now } }), made: piece, fact: hard ? 'It gave a long groan that ran away from him to the other side. Then a piece tipped up, and black water came up through the gap and lay round his feet.' : 'It broke like a snail\'s shell, in flat bits that floated, and there was the water.' });
  }
  if (!hard) return null;
  if (SLIDES.test(said) && ON.test(said)) { const thing = items.find((i) => new RegExp(`\\b${String(i.name).split(/\s+/).at(-1).replace(/[^a-z]/gi, '')}\\b`, 'i').test(said)); return s.snow > 0.05 ? R({ fact: 'The white on top of it took hold of everything that moved, and nothing went further than it was pushed.' }) : R({ comfort: 3, curiosity: 8, fact: thing ? 'He let go of it and it did not stop. It went right across with a thin singing sound, turning, much further than anything goes on the ground.' : 'His feet went away in front of him, and he came down on his belly and kept going, round and round, until the bank stopped him.' }); }
  if (s.hole || STANDS.test(said) && ON.test(said) && !REACHES.test(said)) return s.hole ? null : R({ curiosity: 6, fact: 'It held him. It ticked once under his weight and was quiet. He could feel the cold come up through the soles of his feet.' });
  if (REACHES.test(said) && !items.some((i) => i.sea || /\b(full of|of) (?:\w+ )?(?:water|rain)\b/i.test(i.name || '')) && !MELTED.test(said)) return R({ got: false, fact: `His hand stopped at the top of ${N}. It was ice, hard all the way across, and the water was ${k === 'puddle' && s.h >= WATERS.puddle.most - 0.5 ? 'gone' : 'on the other side of it'}.` });
  return null;
}
const MELTED = /\b(rain|snow|stream|running water|brook|sea)\b/i;
// what was lying in the water when the ice came over it stays there until there is a way down. What he puts there afterwards lies on top
export const holdsFast = (m, i) => { const k = i && ['puddle', 'pond', 'shallows'].includes(i.place) && liesAt(i) === i.place ? OF[i.place] : i && i.setAt ? OF[i.place] : null; return !!k && shut(m, k) && (i.leftAt || i.setAt || 0) < (m.ice[k].hard || 0); };
export const HELD = 'He could see it down there, under the ice. His fingers slid over the place where it was.';

// ---------- a piece of it, taken away ---------- it goes to water in the warm, and a hand and a pack are warm
export function meltStep(m, now, keep = 400) {
  const from = m.meltAt || now, h = Math.min(6, (now - from) / H); if (m.meltAt && h < 0.05) return m;
  const has = (l) => (l || []).some(isIce); if (!has(m.pack) && !has(m.out) && !has((m.workshop || {}).items)) return { ...m, meltAt: now };
  const t = Number((m.weather || {}).tempC), air = Number.isFinite(t) ? t : 8; let events = m.events || [];
  const go = (l, warmth, mine) => (l || []).flatMap((i) => { if (!isIce(i)) return [i]; const left = (i.iceLeft ?? 1) - Math.max(0, warmth(i)) * h * 0.02; if (left > 0) return [left === i.iceLeft ? i : { ...i, iceLeft: r4(left) }]; if (mine) events = [...events, { t: now, kind: 'weathered', label: `${i.name} was not in my pack any more`, text: 'There was only a wet place where it had been, and it was cold.' }].slice(-keep); return []; });
  const fire = (i) => (m.fires || []).some((f) => alight(f) && near(f, i) < 2.2), pack = go(m.pack, () => Math.max(12, air), true), out = go(m.out, (i) => (Number.isFinite(i.x) && fire(i) ? 60 : life.inHome(i) ? Math.max(8, air) : air), false), shelf = m.workshop && m.workshop.items && go(m.workshop.items, () => air, false);
  return { ...m, pack, ...(m.out ? { out } : {}), ...(shelf ? { workshop: { ...m.workshop, items: shelf } } : {}), events, meltAt: now };
}
