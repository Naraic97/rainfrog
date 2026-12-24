// The yellow and the white of the black hill, put together. Loose, the powder only flashes. Shut up tight inside something and lit, it has nowhere to go, and it goes everywhere.
// Nobody tells him. He is told what he saw, heard and felt, and what he makes of it is his. It cannot kill him: a singe, a fright and ears that sing for a while.
import * as life from '../../docs/life.js';
import { nearWater, underBuilding } from '../../docs/terrain.js';
import { hurt } from './injuries.js';
import { isSulphur, isNitre } from './minerals.js';
import { startle } from './heron.js';
import { wetOf } from './weathering.js';
const MIN = 60_000, H = 3600_000, KEEP = 400, r2 = (v) => Math.round(v * 100) / 100, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bare = (n) => String(n || '').replace(/^(a|an|some|the|one)\s+/i, '');
export const isMix = (i) => i.mineral === 'mix';
export const isPacked = (i) => !!i.charge;
const MIX = /\b(mix\w*|stir\w*|crush\w*|grind\w*|ground|pound\w*|rub\w*|together|combin\w*|blend\w*)\b/i, PACK = /\b(pack\w*|fill\w*|stuff\w*|pour\w*|press\w*|tamp\w*|cram\w*|seal\w*|stop\w*|plug\w*|clos\w*|shut\w*|inside|into)\b/i;
const HOLDS = /\b(canes?|bamboo|gourds?|pots?|cups?|jars?|bowls?|shells?|nuts?|reeds?|horns?|bones?|tubes?)\b/i, WEAK = /\b(bowls?|cups?|reeds?|nuts?|shells?)\b/i, SOLID = /\b(shelter|chips?|flakes?|drill|mat|music box|bundle|nutshell bits)\b/i;
const COAL = /\bcharcoal\b/i, LIGHT = /\b(put\w*|feed\w*|add\w*|lay\w*|throw\w*|toss\w*|drop\w*|set\w*|place\w*|push\w*|roll\w*|light\w*|lit|burn\w*|heat\w*|hold\w*|poke\w*)\b/i;
// he means to be well out of the way when it goes
const BACK = /\b(run\w*|back (?:away|off|up)|stand\w* (?:back|well|far)|step\w* back|far (?:away|off|back)|from (?:far|a distance|behind)|hid(?:e|es|ing)|behind|long (?:stick|pole|reed|cane)|get away|keep\w* (?:away|back|clear)|cover (?:my|his) (?:ears|eyes)|trail|fuse|line of (?:the )?powder)\b/i;
// one end left open: it cannot burst, and all of it comes out of the hole
const OPEN = /\b(open (?:end|at|on)|(?:end|top|mouth|one side) (?:left )?open|leav\w* (?:\w+ ){0,4}open|(?:small|little|tiny|round) hole|not (?:stop|plug|seal|clos)\w*|without (?:stopp|plugg|seal|clos)\w*)\b/i;
// what it can break: set hard up against it, or down in a crack of it
const AGAINST = /\b(under\w*|beneath|against|beside|next to|crack\w*|split\w*|break\w*|burst\w*|between|inside|apart)\b/i, FLINT = /\b(flint|obsidian|glassy|black glass)\b/i, STONE = /\b(stones?|rocks?|cobbles?|slabs?|slate|limestone|quartz)\b/i, LOG = /\b(logs?|stump|thick stick|length of (?:oak|pine|ash|birch|yew|willow|hazel)|deadwood)\b/i;

// mixing it, and shutting it up in something. The same answer shape as the other handiwork: used, made, edit, fact
export function work(req, items) {
  const t = String(req.intent || ''), y = items.filter(isSulphur), w = items.filter(isNitre), mix = items.find(isMix), raw = y.length > 0 && w.length > 0; if (!mix && !raw) return null;
  const coal = items.filter((i) => COAL.test(i.name || '')), dark = mix ? mix.strong : coal.length > 0, box = items.find((i) => HOLDS.test(i.name || '') && !SOLID.test(i.name || '') && !isPacked(i) && !i.sea && ![...y, ...w, mix, ...coal].includes(i));
  const damp = Math.max(0, ...[mix, ...(raw ? [...y, ...w] : [])].filter(Boolean).map(wetOf)) > 45, used = [...(mix ? [mix] : [...y, ...w, ...coal])].map((i) => i.id), R = (o) => ({ used, edit: {}, made: [], ...o });
  if (box && PACK.test(t)) {
    if (damp) return R({ used: [], fact: 'It was damp, and went in as a paste that stuck to his fingers and to nothing else. He scraped it out again.' });
    if (OPEN.test(t)) { const n0 = bare(box.name).slice(0, 30); return R({ used: [...used, box.id], made: [{ name: `a ${n0} of ${dark ? 'dark' : 'pale'} powder, open at one end`, note: 'Pushed in tight. One end is stopped and the other is not, and the grey of it can be seen in the hole.', traits: ['heavy', 'dry', 'burns'], wet: Math.min(12, wetOf(box)), kept: { fountain: dark ? 1 : 0.5 } }], fact: `He pushed the powder down into the ${n0} until it was nearly full, and left the one end as it was.` }); }
    const weak = WEAK.test(box.name), n = bare(box.name).slice(0, 34);
    return R({ used: [...used, box.id], made: [{ name: `a ${n} packed with ${dark ? 'dark' : 'pale'} powder`.replace(/^a (?=[aeiou])/i, 'an '), note: 'Pushed in tight and stopped at the open end. It is heavier than it was, and nothing moves in it when it is shaken.', traits: ['heavy', 'dry', 'burns'], wet: Math.min(12, wetOf(box)), kept: { charge: r2((dark ? 1 : 0.45) * (weak ? 0.6 : 1)), ...(box.fired ? { fired: true } : {}) } }], fact: `He pushed the powder into the ${n} a pinch at a time until no more would go, and stopped up the end.` });
  }
  if (raw && !mix && MIX.test(t)) return R({ made: [{ name: dark ? 'some dark gritty powder' : 'some pale gritty powder', note: dark ? 'Yellow, white and black all ground into one grey. It comes off on everything and smells faintly of bad eggs.' : 'Yellow and white ground together until neither could be picked out again.', traits: ['light', 'small', 'dry', 'burns'], wet: Math.min(damp ? 60 : 8, 60), kept: { mineral: 'mix', strong: dark } }], fact: `He crushed them small and turned them over and over until they were all one colour. It lay there and did nothing.` });
  return null;
}
// lit. Null when he has none of it or is not lighting it. bang: how hard, 0 when it only flashes
export function lit(req, items) {
  const t = `${req.intent || ''} ${(req.on || []).join(' ')}`; if (!LIGHT.test(req.intent || '')) return null; const box = items.find(isPacked), jet = items.find((i) => i.fountain), mix = items.find(isMix); if (!box && !mix && !jet) return null;
  const it = box || jet || mix, back = BACK.test(t); if (wetOf(it) > 45) return { used: [it.id], bang: 0, flare: 0, back, fact: 'It hissed and spat and steamed and stank, and after a while it was only wet black muck in the fire.' };
  if (!box && jet) return { used: [jet.id], bang: 0, jet: jet.fountain, flare: 0, back, fact: jet.fountain > 0.7 ? 'It caught at the open end and roared. A tall stream of gold sparks stood up out of it, higher than the workshop roof, and hissed, and lit the ground all round and the underside of its own smoke. It went on for longer than he could hold his breath. Then it coughed and was empty.' : 'It caught at the open end, and a weak yellow jet hissed out of it with a great deal of smoke. A few sparks fell. It went out before it was empty.' };
  if (!box) return { used: [it.id], bang: 0, flare: 1, back, fact: 'It went up all at once with a rushing hiss and a light too bright to look at, and a fat white cloud rolled away over the ground. Then there was only the fire again, and a strong smell of bad eggs.' };
  const k = box.charge, by = AGAINST.test(t) && k >= 0.4 ? items.find((i) => i !== box && (FLINT.test(i.name || '') || STONE.test(i.name || '') || LOG.test(i.name || ''))) : null;
  if (by) return { used: [box.id, by.id], bang: k, flare: 0, back, ...broken(by, k), fact: `${k > 0.8 ? 'There was a crack like the sky breaking, and he felt it in his belly.' : 'It burst with a hard bang.'} When the smoke had thinned the ${bare(by.name)} was not one thing any more. ${broken(by, k).says}` };
  return { used: [it.id], bang: k, flare: 0, back, fact: k > 0.8 ? `Nothing happened for a breath or two. Then the ${bare(box.name).split(' packed ')[0]} was not there any more. There was a crack like the sky breaking, and he felt it in his belly. The fire was thrown all over the ground, bits pattered down for a long time, and white smoke stood where it had been.` : k > 0.4 ? 'It fizzed at one end, and then it burst with a hard bang. Burning bits flew out of the fire, and there was white smoke everywhere.' : 'It fizzed, jumped clean out of the fire and went off with a sharp crack, smaller than he had feared.' };
}
const broken = (i, k) => (FLINT.test(i.name) ? { made: [{ name: 'a sharp flint flake', note: 'Thrown off by the bang, and not struck. Its edge is keen, and cracks run back into it from one side.', traits: ['sharp', 'hard', 'brittle'], wet: 5 }, { name: 'a few flint chips', note: 'Thin and sharp, too small to hold as a blade.', traits: ['sharp', 'small', 'brittle'], wet: 5 }], says: 'It lay in sharp pieces, most of them too small to be any use, and still warm.' }
  : LOG.test(i.name) ? { made: [{ name: 'a handful of thin split sticks', note: 'Torn apart down the grain. One side is black.', traits: ['stiff', 'small', 'light', 'burns'], wood: i.wood, wet: Math.min(30, wetOf(i)) }], says: 'It had opened along its own lines, from one end to the other.' }
    : { made: [{ name: 'some fresh broken stones', note: 'The broken faces are clean, and paler than the outside. Some of the corners would cut.', traits: ['hard', 'heavy', 'rough', 'sharp'], wet: 5 }], says: k > 0.8 ? 'It had come apart along a line that he had never seen in it.' : 'A corner had come off it, and there was a crack through the rest.' });
// a tall stream of sparks. Nobody is hurt by it, and everybody who is awake can see it
export function fountain(sim, m, f, k, now) {
  const p = life.pose(sim, now), n = { ...sim.needs }, o = { ...m, bang: { ...(m.bang || {}), n: (m.bang || {}).n || 0, jetAt: now, x: f.x, z: f.z, k: r2(k), at: (m.bang || {}).at || 0 }, ...(m.quill && !life.ashore(f) ? { quill: { ...m.quill, sawSparks: now } } : {}) };
  if (d2(p, f) < 6) { n.curiosity = Math.min(100, (n.curiosity ?? 60) + 14 * k); n.comfort = Math.min(100, (n.comfort ?? 60) + 6 * k); } return { m: k > 0.7 && !m.jets ? { ...o, jets: 1, events: [...(m.events || []), { t: now + 1, kind: 'fire', label: 'made a fountain of sparks for the first time', text: null }].slice(-KEEP) } : { ...o, jets: (m.jets || 0) + 1 }, needs: n };
}
// everything a bang does where it happens
export function go(sim, m, f, k, back, now, rnd = Math.random) {
  const p = life.pose(sim, now), at = { x: f.x, z: f.z }, n = ((m.bang || {}).n || 0) + 1, reach = 1.4 + 2.2 * k, say = (o, kind, label, text = null, t = now) => ({ ...o, events: [...(o.events || []), { t, kind, label, text }].slice(-KEEP) });
  let o = { ...m, bang: { jetAt: (m.bang || {}).jetAt || 0, at: now, x: r2(at.x), z: r2(at.z), k: r2(k), n }, ears: now + Math.round((6 + 24 * k) * MIN * (back ? 0.4 : 1)), scorch: [...(m.scorch || []).filter((s) => d2(s, at) > 0.5), { x: r2(at.x), z: r2(at.z), r: r2(0.5 + 0.75 * k), at: now }].slice(-4) };
  // the fire is scattered, and what is left of it only glows
  o = { ...o, fires: (o.fires || []).map((x) => (x.id === f.id ? { ...x, state: 'embers', fuel: 0, emberUntil: now + 8 * MIN, ring: 0, last: now } : x)) };
  // loose things near it are thrown outwards, and are still themselves. What he has built stands
  o = { ...o, out: (o.out || []).map((i) => { const d = d2(i, at); if (!Number.isFinite(i.x) || d > reach || i.up || i.place === 'burrow' || life.inHome(i) || /\b(heap|big|shelter|roof)\b/i.test(i.name || '')) return i; const a = d > 0.05 ? Math.atan2(i.z - at.z, i.x - at.x) : rnd() * 6.283, to = d + (0.7 + 1.1 * rnd()) * k, x = r2(at.x + Math.cos(a) * to), z = r2(at.z + Math.sin(a) * to); return nearWater(x, z, 0.3) || underBuilding(x, z, 0.3) || life.inHome({ x, z }) ? i : { ...i, x, z, y: 0 }; }) };
  if (n === 1) o = say(o, 'fire', 'made something go off with a bang for the first time', null, now + 1);
  let needs = { ...sim.needs }; const near = d2(p, at) < 5; if (near) needs = { ...needs, comfort: Math.max(8, (needs.comfort ?? 60) - Math.round((back ? 5 : 14) * k)), curiosity: Math.min(100, (needs.curiosity ?? 60) + 8) };
  if (near && rnd() < (back ? 0.08 : 0.7) * k) { const hand = rnd() < 0.6; o = say(hurt(o, { part: hand ? 'hand' : 'leg', kind: 'burn', deep: 0.12 + 0.22 * k * rnd() + 0.08 * k, by: 'the bang' }, now), 'hurt', hand ? 'singed his hand' : 'singed his leg', 'Something burning had landed on him, and he only found it afterwards.', now + 2); }
  o = startle(o, now, `${'the tall grey bird'} went straight up at the bang, and did not come back`);
  // Quill hears it wherever he is on this side of the water
  if (o.quill && !life.ashore(at)) o = { ...o, quill: { ...o.quill, heardBang: now, doing: null } };
  return { m: o, needs };
}
export const earLine = (m, now) => (m.ears > now ? ['Your ears are ringing from the bang. Everything else sounds small and a long way off.'] : []);
export const quillLine = (q, now) => (q && q.sawSparks && now - q.sawSparks < 14 * H && !(q.heardBang > q.sawSparks) ? 'Not long ago a tall stream of gold sparks stood up over by the frog\'s place, hissing, higher than the hedge, and then it was gone. It did not burn anything. There has never been one before that anybody here remembers.' : q && q.heardBang && now - q.heardBang < 14 * H ? `${now - q.heardBang < H ? 'A little while ago' : 'Earlier today'} there was one enormous bang from over by the frog's place. There was no storm. Every spine stood up, and it smelled of smoke and bad eggs afterwards. Nobody has said what it was.` : '');
export const bangPublic = (m, now) => ({ bang: m.bang && (m.bang.at || m.bang.jetAt) ? { jetAt: m.bang.jetAt || 0, at: m.bang.at, x: m.bang.x, z: m.bang.z, k: m.bang.k } : null, scorch: (m.scorch || []).filter((s) => now - s.at < 6 * 24 * H) });
