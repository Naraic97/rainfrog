// Clay he has shaped and only let dry: hard while it is dry, and never safe from rain. A shower softens the skin of it, days of wet make it sag, frost cracks it if it is damp.
// Nothing is ever lost: soft clay can be pushed back into shape. Under a roof it keeps. Fired, it is done with all that.
import * as life from '../../docs/life.js';
import { airAt, weather1 } from './weathering.js';
import { keptOff } from './thatch.js';
const H = 3600_000, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const isRaw = (c) => !!c && c.kind === 'own' && !c.fired && !c.oven && !c.dismantleAt && !/\b(fired|stone)\b/i.test(c.name || '') && (/\bclay\b/i.test(c.name || '') || (c.mats || [])[0] === 'clay' || (c.mats || []).length > 0 && c.mats.every((x) => ['clay', 'mud'].includes(x)));
export const covered = (c) => !!c.cover || life.inHome(c) || life.inShed(c, 0.85) || life.inCafe(c, 0) || (c.up > 0.5 && c.up < 1.2); // the slab of the shrine has its little roof over it
export function lookOf(c) {
  const y = c.clay; if (!y) return ''; if (y.slump >= 3) return y.wet > 42 ? 'fallen in: a low heap of soft clay where it stood' : 'fallen in: a low heap of hard dry clay where it stood'; const s = y.slump || 0, w = y.wet;
  return `${w > 70 ? (s > 1.5 ? 'soft and shapeless, sagging into itself' : s > 0.4 ? 'soft all over, its edges gone round and beginning to lean' : 'dark and slick on the outside, and a finger would sink into it') : w > 42 ? `dark with damp, and it gives under a finger${s > 0.4 ? '. It has sagged' : ''}` : `dry and hard${s > 1.5 ? ', but set in a slumped shape' : s > 0.4 ? ', with its edges worn round' : ''}`}${y.cracked ? ', with cracks in it' : ''}`;
}
export function clayStep(sim, m, now, keep = 400) {
  if (!(m.creations || []).some(isRaw)) return m; const last = m.clayAt || now, due = !m.clayAt || now - last >= 10 * 60_000, dt = Math.min(6, (now - last) / H), w = m.weather, p = life.pose(sim, now); let events = m.events || [], saw = m.sawClay || null, moved = false;
  const creations = m.creations.map((c) => {
    if (!isRaw(c) || (c.at || 0) > now) return c; let y = c.clay || { wet: 12, slump: 0 }; // everything he has made so far counts as properly dry
    if (due) { const roof = covered(c) || keptOff(m, c) > 0.85, air = airAt(w, roof ? 'workshop' : 'hill'), n = weather1({ name: 'clay', wet: y.wet, marks: [] }, air, dt * 0.4), wet = Math.round(n.wet * 10) / 10; // a thick standing piece takes its time
      y = { wet, slump: Math.round(Math.min(3, (y.slump || 0) + (wet > 76 && !roof ? dt / 26 : 0)) * 1000) / 1000, ...(y.cracked || (air.temp <= -1 && wet > 45) ? { cracked: true } : {}) }; moved = true; }
    let o = moved || !c.clay ? { ...c, clay: y } : c; const look = lookOf(o);
    if (!p.sleeping && near(c, p) < 3.4) { if (c.clayLook && c.clayLook !== look) { const worse = y.wet > 42 || y.slump > ((c.claySaw || {}).slump || 0) + 0.2; events = [...events, { t: now, kind: worse ? 'weathered' : 'found', label: `saw that ${c.name} has changed`, text: `It was ${c.clayLook}. Now it is ${look}.` }].slice(-keep); saw = { id: c.id, name: c.name, was: c.clayLook, is: look, at: now }; } if (c.clayLook !== look) o = { ...o, clayLook: look, claySaw: { slump: y.slump } }; }
    return o;
  });
  return { ...m, creations, clayAt: due ? now : last, events, sawClay: saw };
}
export function clayLines(m, now) { const s = m.sawClay; return s && now - s.at < 80 * 60_000 ? [`You passed ${s.name} (${s.id}) not long ago, and it is not as it was. It was ${s.was}. Now it is ${s.is}.`] : []; }
const MEND = /\b(press\w*|push\w*|smooth\w*|mend\w*|fix\w*|re-?shap\w*|shape|mould\w*|mold\w*|rebuild\w*|build it up|straighten\w*|repair\w*|save|pinch\w*|make it (?:right|good|whole))\b/i, COVER = /\b(cover\w*|shelter\w*|roof\w*|over it|on top of it|keep (?:the )?(?:rain|wet) off|hat|lid)\b/i, SHEET = /\b(bark|slate|slab|flat|hide|leather|leaf|leaves|mat|board|sheet|shell|thatch|reeds?|bundle)\b/i, WET = /\b(wet\w*|water|soak\w*|damp\w*)\b/i;
const ROLL = /\b(?:in ?to|to|as)\s+(?:just\s+)?(?:a |an |the |one |some )?(?:[a-z]+,? ){0,3}(?:lump|ball|heap|wad)\b|\bback\s+(?:in ?to|to)\s+(?:plain |soft |raw |wet |usable )*clay\b|\b(?:squash|knead|wedge|mash)\w*\b/i;
export const soft = (c) => isRaw(c) && !!c.clay && c.clay.wet >= 34;
// soft clay is clay: pushed together again it is one lump, lying where he worked it, and more goes onto what is there
export function intoLump(m, ids, at, now) {
  const gone = (m.creations || []).filter((c) => ids.includes(c.id)); if (!gone.length) return m; const wet = Math.round(gone.reduce((a, c) => a + ((c.clay || {}).wet ?? 12), 0) / gone.length), out = m.out || [], hard = wet < 34, had = hard ? null : out.find((o) => /\blump of (?:soft )?clay$/i.test(o.name || '') && near(o, at) < 8 && !o.up), n = gone.length * 2 + (had ? had.left || 2 : 0), name = hard ? 'a heap of dry clay bits' : n >= 4 ? 'a big lump of soft clay' : 'a lump of soft clay', x = Math.round((had ? had.x : at.x) * 100) / 100, z = Math.round((had ? had.z : at.z) * 100) / 100, pid = Object.keys(life.PLACES).filter((k) => !life.PLACES[k].wild).sort((a, b) => near(life.PLACES[a], { x, z }) - near(life.PLACES[b], { x, z }))[0];
  const it = { ...(had || { id: `p${m.packNext || 1}`, at: now, uses: 0, made: true, y: 0 }), name, note: `It used to be ${gone.map((c) => (c.name ? (/^(an?|the|some|his)\s/i.test(c.name) ? c.name : `the ${c.name}`) : 'something of clay')).join(', and ')}. ${hard ? 'It came apart in hard bits and dust.' : 'It has his finger marks all over it.'}`, left: Math.min(12, n), wet: had ? Math.round((had.wet ?? wet) * 0.5 + wet * 0.5) : wet, traits: hard ? ['dry', 'crumbly'] : ['soft', 'heavy', 'wet'], x, z, place: pid, at2: `near ${life.PLACES[pid].name}`, leftAt: now, seen: { key: 'soft', text: hard ? 'dry and crumbly' : 'soft, and cold to the hand', at: now } };
  return { ...m, packNext: (m.packNext || 1) + (had ? 0 : 1), creations: m.creations.filter((c) => !ids.includes(c.id)), out: had ? out.map((o) => (o === had ? it : o)) : [...out, it] };
}
// working on one of them with his hands. Returns null when it is something else
export function tend(c, req, items) {
  if (!isRaw(c) || !c.clay) return null; const y = c.clay, sheet = items.find((i) => SHEET.test(i.name || ''));
  if (sheet && COVER.test(req.intent)) return { patch: { cover: { name: sheet.name, model: sheet.model || null } }, used: [sheet.id], fact: `He set ${sheet.name} over it and weighed the edges down. It sits a little crooked. The next drops ran off it to the ground.` };
  if (ROLL.test(req.intent)) return y.wet >= 34 ? { patch: {}, used: [], rolled: true, fact: 'It gave way under his hands and lost its shape. He folded it over on itself and leaned on it, again and again, until there was no seam left in it, and it was a lump of clay.' } : WET.test(req.intent) ? { patch: { clay: { ...y, wet: 55 } }, used: [], fact: 'It was set hard and would not roll. He wetted it, a little at a time, and the dry clay drank it with a small ticking sound and went dark, and the outside began to give.' } : { patch: {}, used: [], fact: 'It was set hard and would not move. It broke at one edge into dry crumbs, and the crumbs would not stick to each other.' };
  const heap = (y.slump || 0) >= 3; if (!MEND.test(req.intent) && !(heap && /\b(make|making|build|again|use)\b/i.test(req.intent))) return null; const hurt = (y.slump || 0) > 0.15 || y.cracked;
  if (y.wet < 34) return WET.test(req.intent) ? { patch: { clay: { ...y, wet: 55 } }, used: [], fact: 'He wetted it with his hands, a little at a time. The dry clay drank it with a small ticking sound and went dark, and the outside began to give.' } : { patch: {}, used: [], fact: hurt ? 'It was set hard. It would not move under his hands, and a crumb came off the edge.' : 'It was hard and dry and quite as it should be.' };
  return { patch: { clay: { wet: y.wet, slump: 0 }, clayLook: null }, used: [], fact: heap ? 'He gathered the heap together, squeezed the grit out of it and built it up again from the bottom. It is not quite as it was, but it is that again, and soft.' : hurt ? 'It was soft enough to move. He pushed it up, pinched the edges out again and closed the cracks with a wet thumb. It stands as it did, and it is still just as soft.' : 'It was soft on the outside. He smoothed the skin of it and it holds its shape for now.' };
}
export const clayPublic = (c) => (c.clay ? { wet: Math.round(c.clay.wet), slump: c.clay.slump || 0, cracked: !!c.clay.cracked, cover: !!c.cover } : null);
