// Sea water, and what is in it. Water goes off into the air and what was dissolved in it stays behind: slowly on a dry windy day, fast over a fire, and hardly at all in
// a wet winter, when the rain puts back more than the air takes. What is left draws the wet out of anything it lies on, and small lives cannot work without wet.
// So a salted thing keeps; a salted plant thirsts; ice with it on goes to water. All of it is settled here, and none of it is told to him beforehand.
import { steepColor, steepLook, steepName } from './boughs.js';
import { isNitre } from './minerals.js';
import { extraColor, extraLook, extraName } from './liquids.js';
import * as life from '../../docs/life.js';
import { kindOf, airAt, wetOf } from './weathering.js';
import { heightAt, SEA_Y, POND } from '../../docs/terrain.js';
import { alight } from './fire.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, '');
export const POT = /\b(flasks?|bowls?|cups?|pots?|jars?|jugs?|vessels?|basins?|gourds?|troughs?|buckets?|beakers?|dish(?:es)?|pans?|trays?|saucers?|plates?|shells?|scoops?)\b/i;
export const FLAT = /\b(dish(?:es)?|pans?|trays?|saucers?|plates?|slate)\b/i;
export const LEAKS = /\b(basket|net|reed|grass|crushed|broken|snail|cracked)\b/i;
export const SALT = /\b(sea crystals?|sea ?salt|salt)\b/i, isSalt = (i) => !!i.salt || (SALT.test(i.name || '') && !/\b(salted|water|crusted)\b/i.test(i.name || ''));
const KEEPS = (i) => !isSalt(i) && !i.sea && !i.brew && (['food', 'hide', 'leather'].includes(kindOf(i.name).id) || !!i.fungus || i.cooked);
const CRYSTALS = { v: 1, parts: [{ shape: 'dome', size: [0.42, 0.13, 0.42], pos: [0, 0, 0], color: '#f1f1ec' }, ...Array.from({ length: 17 }, (_, i) => { const a = i * 2.4, d = 0.052 * Math.sqrt(i + 0.3), z = 0.05 - (i % 4) * 0.006; return { shape: 'box', size: [z, z, z], pos: [Math.round(Math.cos(a) * d * 100) / 100, Math.round((0.012 + 0.125 * Math.sqrt(Math.max(0, 1 - (d / 0.215) ** 2))) * 1000) / 1000, Math.round(Math.sin(a) * d * 100) / 100], rot: [i * 0.3, i * 1.1, i * 0.2], color: ['#ffffff', '#dfe5e4', '#f7f3ea'][i % 3] }; })] };
const BOWL = [{ shape: 'frustum', size: [0.32, 0.26, 0.5], pos: [0, 0.13, 0], color: '#a9714d' }];
// the pot as it looks with this much in it
export function potModel(pm, s) { const parts = (pm && Array.isArray(pm.parts) && pm.parts.length ? pm.parts : BOWL).slice(0, 9); const wide = Math.min(0.42, Math.max(0.2, ...parts.map((p) => (Array.isArray(p.size) ? Math.max(p.size[0], p.size[2] || 0) * 0.72 : 0)))), top = Math.max(...parts.map((p) => ((p.pos || [])[1] || 0) + (Array.isArray(p.size) ? p.size[1] / 2 : 0.1)));
  const y = top + 0.006, more = []; if (s.water > 4) more.push({ liq: Math.round(Math.min(1, s.water / 90) * 100) / 100, shape: 'cylinder', size: [wide * (0.72 + 0.28 * Math.min(1, s.water / 62)), 0.02, wide], pos: [0, y, 0], color: extraColor(s) || (s.tea ? '#7f8f3a' : s.steep ? steepColor(s) : s.fresh ? '#8dbccb' : s.water < 40 ? '#c9d6d3' : '#8fb4b8') }); if (s.fresh || s.ash || s.paint) return { v: 1, parts: [...parts, ...more, ...(s.fresh || s.water > 4 ? [] : [{ liq: 0.05, shape: 'cylinder', size: [wide * 0.7, 0.012, wide], pos: [0, y - 0.02, 0], color: s.paint ? s.paint.c : '#d5d1c5' }])] }; if (s.water < 62) more.push({ shape: 'torus', size: [wide * (0.7 + 0.3 * s.water / 62), 0.07, 0.1], pos: [0, y + 0.012, 0], rot: [1.5708, 0, 0], color: '#f1f1ec' });
  if (s.water <= 4) more.push({ shape: 'cylinder', size: [wide * 0.98, 0.018, wide], pos: [0, y, 0], color: '#f1f1ec' }, ...CRYSTALS.parts.slice(1, 10).map((p) => ({ ...p, pos: [p.pos[0], y + 0.015, p.pos[2]] }))); return { v: 1, parts: [...parts, ...more] }; }
// sweet water in it, and nothing else
const lookFresh = (s) => (s.water > 80 ? 'Clear water, right up to the brim.' : s.water > 48 ? 'The water has gone down below the rim.' : s.water > 20 ? 'It is less than half full.' : 'There is only a mouthful left in the bottom.');
const lookTea = (s) => `${s.water > 60 ? 'Green and clear, with dark limp leaves at the bottom.' : s.water > 20 ? 'Green, and half gone. The leaves lie in the bottom.' : 'A last green mouthful, and the leaves.'} It smells of wet woods.`;
export const look = (s) => ((s.ash || s.paint) ? (s.water > 4 ? extraLook(s) : s.ash ? 'The water has gone. There is a damp greyish crust over the bottom.' : 'It has dried to a skin over the bottom, cracked like mud.') : s.tea && s.water > 4 ? lookTea(s) : s.steep && s.water > 4 ? steepLook(s) : s.fresh ? lookFresh(s) : s.water > 85 ? 'Sea water, cold and clear.' : s.water > 55 ? 'There is less in it than there was, and a thin white line round the inside where it used to come to.' : s.water > 22 ? 'It has sunk low and gone thick, and the white line round it is wide enough to feel.' : s.water > 4 ? 'Only a little is left. There is a skin on it of tiny square wafers that sink when they are touched.' : 'The water has gone. All over the bottom there is a white crust of little square grains.');
const nameOf = (s) => ((s.ash || s.paint) ? `${bare(s.pot)} ${s.water > 4 ? `of ${extraName(s)}` : s.ash ? 'with a grey crust in it' : `with dry ${extraName(s)} in it`}` : s.tea && s.water > 4 ? `${bare(s.pot)} of nettle tea` : s.steep && s.water > 4 ? `${bare(s.pot)} of ${steepName(s)}` : s.fresh ? `${bare(s.pot)} of water` : s.water > 4 ? `${bare(s.pot)} of sea water` : `${bare(s.pot)} crusted with white`);
export const dress = (i, s) => (s.fresh && s.water <= 4 ? { ...i, ...empty(s, 30) } : { ...i, name: `a ${nameOf(s)}`.slice(0, 60), note: look(s), sea: s, model: potModel(s.model, s), wet: s.water > 4 ? 90 : 20 });
export const empty = (s, wet = 30) => ({ name: s.pot, note: 'Empty.', sea: undefined, model: s.model || undefined, wet, ...(s.inside ? { note: 'The water has gone. Something lies in the bottom.', holds: [s.inside.it] } : {}) });
const inPond = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.8; // the pond is deep in the middle, and it is not the sea
export const atSea = (p) => { for (let a = 0; a < 6.28; a += 0.52) { const x = p.x + Math.cos(a) * 3.4, z = p.z + Math.sin(a) * 3.4; if (heightAt(x, z) < SEA_Y && !inPond(x, z) && (life.ashore(p) || life.inland(x, z) < 3)) return true; } return d2(p, life.PLACES.shore) < 4; };
const crystals = (n) => ({ name: 'some white sea crystals', note: 'Small and square, every one. A single grain on the tongue is so strong that his mouth filled with water.', traits: ['hard', 'dry', 'brittle'], salt: Math.max(1, Math.round(n)), model: CRYSTALS, wet: 4 });
// one try to do with it
export function work(m, sim, req, items, targets, p, now) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }), full = items.find((i) => i.sea && !i.sea.fresh && !i.sea.ash && !i.sea.paint), salt = items.find(isSalt), w = sim.weather || m.weather || {}, onFire = targets.find((t) => t.type === 'fire'), plant = targets.find((t) => t.type === 'made' && t.c.kind === 'plant');
  const spend = (o) => { const n = (salt.salt || 1) - 1; return n > 0 ? { ...o, edit: { ...(o.edit || {}), [salt.id]: { salt: n } } } : { ...o, used: [...(o.used || []), salt.id] }; };
  // filling something at the edge of the sea
  const pot = full || items.find((i) => (POT.test(i.name || '') || /\bslate\b/i.test(i.name || '')) && (!LEAKS.test(i.name || '') || i.tarred) && !i.brew && !isSalt(i) && !KEEPS(i) && !(i.sea && (i.sea.fresh || i.sea.ash || i.sea.paint)));
  if (pot && atSea(p) && /\b(fill\w*|scoop\w*|dip\w*|collect\w*|gather\w*|catch\w*|carry|fetch\w*|take|get|bring|draw)\b/i.test(said) && (/\b(water|sea|waves?|brine)\b/i.test(said) || /\bfill/i.test(said)) && !/\b(sand|stones?|weed|seaweed|shrimps?|hoppers?|crabs?|fish)\b/i.test(said)) {
    if (kindOf(pot.name).id === 'clay' && !pot.fired && !pot.tarred) return R({ edit: { [pot.id]: { wet: 82, marks: [...new Set([...(pot.marks || []), 'slumped'])] } }, fact: 'It held for as long as it took to turn round. Then the clay drank it, went soft at the bottom, and let it all out over his feet.' });
    const old = pot.sea, flat = FLAT.test(old ? old.pot : pot.name), s = { pot: old ? old.pot : pot.name, model: old ? old.model : pot.model || null, flat, water: 100, salt: r2((old ? old.salt : 0) + (flat ? 1 : 2) * (1 - (old ? old.water : 0) / 100)), at: now };
    return R({ edit: { [pot.id]: dress(pot, s) }, fact: old && old.salt > 0.5 && old.water < 60 ? 'He filled it up again on top of what was in it, and the white went cloudy and then was gone.' : 'A wave filled it for him, and the next one tried to take it back. It is full to the brim, and clear.' });
  }
  if (full) {
    const s = full.sea; if (onFire && /\b(out|douse|quench\w*)\b/i.test(said)) return null;
    if (plant && /\b(pour\w*|water\w*|give|tip\w*|empty|wet)\b/i.test(said) && s.water > 4) return R({ edit: { [full.id]: empty(s) }, plant: { id: plant.c.id, salted: 1 }, fact: 'It drank it in. The leaves stood up for a little, and there was a faint white bloom on the earth where it had been.' });
    if (onFire && !/\b(out|douse|quench)\b/i.test(said) && /\b(on|over|by|near|beside|in|into|at|put|set|hang|boil\w*|heat\w*|warm\w*|dry)\b/i.test(said)) {
      const f = (m.fires || []).find((x) => x.id === onFire.id); if (!f || !alight(f)) return R({ fact: 'He set it down in the cold ash. Nothing there was in any hurry.' });
      return R({ leave: { id: full.id, x: r2(f.x + 0.42), z: r2(f.z + 0.3), place: 'fire', at2: 'by the fire' }, fact: 'He pushed it in close against the red with a stick and let go. After a while it began to tick, and then a little white breath went up from the top of it.' });
    }
    if (/\b(drink\w*|sip\w*|taste\w*|swallow\w*|lick\w*|gulp\w*)\b/i.test(said)) return R(s.water > 4 ? { comfort: /\b(drink|gulp|swallow)/i.test(said) ? -14 : -3, fact: `${s.water < 55 ? 'It was far stronger than the sea.' : 'It tasted as the wind does at the shore, only much more.'} His tongue drew back by itself, and he was thirstier than before.` } : { fact: 'One grain, and his whole mouth filled with water. It is the taste of the sea with the sea gone out of it.' });
    const food = items.find((i) => i !== full && KEEPS(i));
    if (food && s.water > 4 && /\b(put|soak\w*|steep\w*|sink|dip\w*|lay|keep|cover\w*|drop|leave)\b/i.test(said)) return cure(food, s.salt >= 1.5 && s.water < 70 ? 1 : 0.45, R, { [full.id]: dress(full, { ...s, salt: r2(Math.max(0, s.salt - 0.6)) }) }, [], 'He pushed it under and held it there until it stopped coming up.');
    if (/\b(empty|pour\w*|tip\w*|throw|spill\w*)\b/i.test(said)) return R({ edit: { [full.id]: s.water > 4 ? empty(s) : dress(full, s) }, fact: s.water > 4 ? 'It ran away between the stones, and what was in it ran away too.' : 'He turned it over, and nothing fell out. It has stuck fast to the bottom.' });
    if (/\b(scrap\w*|scratch\w*|collect\w*|gather\w*|brush\w*|knock\w*|pick\w*|chip\w*|loosen|rub\w*|take|lift|get|peel\w*)\b/i.test(said)) return s.water > 4 ? R({ fact: 'He felt about in it. There was water, and what he could feel in it would not stay between his fingers.' }) : s.salt < 0.4 ? R({ edit: { [full.id]: empty(s, 8) }, fact: 'It was hardly a stain. It came away on his finger and that was the end of it.' }) : R({ edit: { [full.id]: empty(s, 8) }, made: [crystals(s.salt)], fact: 'It came up in crumbs and little square grains, with a squeak.' });
    return null;
  }
  if (!salt) return null;
  const food = items.find((i) => i !== salt && KEEPS(i)), ice = items.find((i) => /\b(ice|snow|frost)\b/i.test(i.name || '')), glazed = onFire && items.some((i) => i !== salt && i.fired);
  if (food && /\b(rub\w*|cover\w*|pack\w*|sprinkl\w*|salt\w*|bury|roll\w*|press\w*|put|coat\w*|keep\w*|lay|cure|dry|on it|over it|into)\b/i.test(said) && !/\b(eat|taste|swallow)\b/i.test(said)) { const r = spend({}); return cure(food, 1, R, r.edit || {}, r.used || [], 'He pressed them in all over. They clung, and went grey, and wherever they were the wet came up out of it in beads.'); }
  if (ice || (/\b(ice|frozen|frost)\b/i.test(said) && Number(w.tempC) <= 0)) return R(spend({ ...(ice ? { used: [ice.id] } : {}), fact: 'Wherever a grain lay a small hole went down, straight as a worm\'s, and filled with water. The water did not freeze again. It was so cold that it hurt his hand to touch it.' }));
  if (plant && /\b(put|sprinkl\w*|feed\w*|give|scatter\w*|pour\w*|bury|dig|rub\w*)\b/i.test(said)) return R(spend({ plant: { id: plant.c.id, salted: 2 }, fact: 'They lay on the earth round it and went damp, and sank in.' }));
  if (onFire && !glazed && /\b(throw|put|drop|sprinkl\w*|feed\w*|scatter\w*|into?|on)\b/i.test(said)) { const f = (m.fires || []).find((x) => x.id === onFire.id); return f && alight(f) ? R(spend({ tint: f.id, fact: 'They cracked and jumped like something alive. Then the whole flame went yellow, a hard bright yellow with no red left in it, and slowly forgot it again.' })) : null; }
  if (/\b(water)\b/i.test(said) && /\b(put|drop|stir\w*|mix\w*|in|into)\b/i.test(said) && !food) return R(spend({ fact: 'They were there, and then they were smaller, and then there was only water. It had the taste of them, all the way through.' }));
  return null;
}
function cure(food, k, R, edit, used, how) {
  const off = (food.marks || []).includes('rotten'); if (off) return R({ edit, used, fact: `${how} It smelled just as bad afterwards.` });
  return R({ used, edit: { ...edit, [food.id]: { salted: Math.max(food.salted || 0, k), name: /^(a |an |some |the )?salted\b/i.test(food.name) ? food.name : `${/^some\b/i.test(food.name) ? 'some' : /^(a|an)\b/i.test(food.name) ? 'a' : ''} salted ${bare(food.name).replace(/^(raw|fresh)\s+/i, '')}`.trim().slice(0, 60), wet: Math.min(wetOf(food), k >= 1 ? 48 : 70) } }, fact: how });
}
// rain that salt cannot stand up to, and what it does when nothing else happens: the water in every pot, going or coming
export function saltStep(sim, m, now) {
  const all = [...(m.pack || []), ...(m.out || [])], dt = Math.min(2, (now - (m.seaAt || now)) / H); if (!all.some((i) => i.sea || isSalt(i) || isNitre(i))) return m.seaAt ? { ...m, seaAt: undefined } : m; if (m.seaAt && dt < 0.04) return m;
  const w = m.weather || {}, p = life.pose(sim, now); let events = m.events || [], lost = [];
  const one = (carried) => (i) => {
    // loose, in the rain or the pond, it goes back to water
    if (!i.sea) { if (!carried && (isSalt(i) || isNitre(i)) && wetOf(i) > 82) { lost.push(i.id); events = [...events, { t: now, kind: 'weathered', label: `${i.name} went away in the wet`, text: 'There was a pale patch where they had been, and then the rain had that as well.' }].slice(-400); } return i; }
    const s = i.sea, fire = !carried && (m.fires || []).find((f) => alight(f) && d2(f, i) < 2.2), close = fire && d2(fire, i) < 0.9, under = !carried && (life.inHome(i) || life.inShed(i) || life.inCafe(i, 0)), air = airAt(w, carried ? 'pack' : under ? 'indoors' : i.place === 'burrow' ? 'burrow' : 'hill');
    if (!carried && ['puddle', 'pond', 'shallows'].includes(i.place)) return i;
    const slow = carried ? 0 : Math.max(0, air.drying) * 1.75, hot = fire ? (fire.state === 'flames' ? (close ? 150 : 34) : close ? 50 : 9) : 0, gone = (slow + hot) * (s.flat ? 2.6 : 1) * dt, came = carried || under ? 0 : (air.rain || 0) * 9 * dt;
    let water = s.water - gone + came, salt = s.salt; if (water > 100) { salt = salt * (100 / water); water = 100; } water = Math.max(0, water);
    if (close && water < 3 && fire.state === 'flames' && ['wood', 'bark', 'fibre', 'withy'].includes(kindOf(s.pot).id)) { lost.push(i.id); events = [...events, { t: now, kind: 'weathered', label: `${s.pot} boiled dry in the fire and burned`, text: 'While there was water in it the fire could not touch it. Then there was not.' }].slice(-400); return i; }
    if (s.fresh && water <= 4) return { ...i, ...empty(s, 30), steam: undefined }; const n = { ...s, water: r2(water), salt: Math.round(salt * 1000) / 1000 }, was = look(s), is = look(n), steam = hot > 30 && n.water > 2 ? 1 : undefined; if (was === is && i.steam === steam) return { ...i, sea: n, ...(steam ? { steam } : {}) };
    if (was !== is && !carried && d2(p, i) < 4 && !p.sleeping) events = [...events, { t: now, kind: 'weathered', label: `saw that the water in ${s.pot} has changed`, text: is }].slice(-400); return { ...dress(i, n), steam }; };
  const pack = (m.pack || []).map(one(true)), out = (m.out || []).map(one(false)).filter((i) => !lost.includes(i.id)); return { ...m, seaAt: now, pack, out, events };
}
export const plantSalted = (c, now, k) => ({ ...c, watered: Math.min(c.watered || now, now) - (k >= 2 ? 36 : 32) * H, salt: { at: now, k } });
