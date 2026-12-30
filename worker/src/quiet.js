// Being in at home without going to sleep: what there is for him to do in there, what he remembers of how cold each place was, which work he would not do where he
// sleeps, and noticing that a thing he wants is not in there with him. He is told how it is. What he does about it is his own affair.
import * as life from '../../docs/life.js';
import * as trial from './trial.js';
import { EDGE } from './kindle.js';
import { homeBook } from './loans.js';
import { restsTill } from './bookshelf.js';
import { wetOf } from './weathering.js';
import { indoorsStep, legsLines } from './weatherwas.js';
import { storeStep, crampedLines } from './stores.js';
import { homePiles } from './piles.js';
import { atHand, lapStep, lapLines } from './lapwork.js';
const MIN = 60_000, H = 60 * MIN, DAY = 24 * H, lower = (s) => String(s || '').toLowerCase(), W = life.PLACES.workshop;
const bedding = (m) => (m.out || []).filter((o) => o.place === 'burrow' && !o.gone && Math.hypot(o.x - life.homeSpot('bed').x, o.z - life.homeSpot('bed').z) < 0.7 && !(o.y > 0.3));
const the = (n) => `the ${lower(n).replace(/^(?:a|an|the|some|my) /, '')}`;

// what his body goes by when it is in there with nothing else in mind (docs/life.js), and what his hands really do to the bed when he sees to it
export function quietStep(sim, m, now) {
  const p = life.pose(sim, now); m = storeStep(m, now, life.inHome(p) && !p.sleeping, homePiles(m.out));
  m = lapStep(sim, m, now); const bed = bedding(m), last = Object.values(m.reading || {}).filter((b) => b.title && now - (b.at || 0) < 8 * H).sort((a, b) => b.at - a.at)[0];
  const indoors = { pack: (m.pack || []).map((i) => i.id), bed: bed.length ? the(bed[0].name).slice(0, 40) : null, damp: bed.some((o) => wetOf(o) > 35), read: last ? String(last.title).slice(0, 50) : null, ...(homeBook(m) && !(((m.reading || {})[homeBook(m).id] || {}).done) && now >= restsTill(m) ? { book: `“${homeBook(m).title}”` } : {}), ...(m.cramped ? { cramped: true } : {}), ...atHand(m) };
  m = indoorsStep(m, p, now, waitedOnWind(m, now));
  const s = JSON.stringify(sim.indoors) === JSON.stringify(indoors) ? sim : { ...sim, indoors };
  // turned over, damp bedding gives up some of its wet to the air. Once for each time he does it
  if (p.stay === 'bed' && sim.act && m.turnedBed !== sim.act.start) { const ids = new Set(bed.map((o) => o.id)); m = { ...m, turnedBed: sim.act.start, out: (m.out || []).map((o) => (ids.has(o.id) && wetOf(o) > 25 ? { ...o, wet: Math.max(25, Math.round(wetOf(o) * 0.8 * 100) / 100) } : o)) }; }
  // a small tool he has just worked with in here belongs in here, until he works with it somewhere else
  const inside = life.inHome(p) && !p.sleeping; if ((m.pack || []).some((i) => tool(i) && now - (i.lastUsedAt || 0) < 6 * MIN && !!i.homeTool !== inside)) m = { ...m, pack: m.pack.map((i) => { if (!tool(i) || now - (i.lastUsedAt || 0) >= 6 * MIN) return i; const { homeTool, ...rest } = i; return inside ? { ...rest, homeTool: true } : rest; }) };
  return { sim: s, m };
}

// ---- how cold it was, where he has been ----
export function feltPlace(m, p, x, now) {
  const k = life.inHome(p) ? 'home' : life.inCafe(p, 0) ? 'cafe' : life.inShed(p) || Math.hypot(p.x - W.x, p.z - W.z) < 1.5 ? 'shed' : null; return k ? { ...m, feltAt: { ...(m.feltAt || {}), [k]: { at: now, f: Math.round(x.f * 10) / 10 } } } : m;
}
const word = (f) => (f < 0 ? 'bitterly cold' : f < 4 ? 'very cold' : f < 7 ? 'cold' : 'cool');

// ---- what he would not do where he sleeps ----
const STONEWORK = /\b(?:knap\w*|(?:strik\w*|struck|knock\w*|hit\w*|chip\w*|flak(?:e|ing)|split\w*|break\w*|smash\w*) (?:\w+ ){0,6}(?:flint|stones?|rocks?|slate|pebbles?|flakes?)|grind\w*)\b/i, WETWORK = /\b(?:knead\w*|daub\w*|(?:shap|mould|mold|press|roll|smear|coil|squeez|pinch|work)\w* (?:\w+ ){0,5}(?:clay|mud)|soak\w*|rins\w*|wash\w*)\b/i, BIGWORK = /\b(?:chop\w*|saw(?:ing)?|fell(?:ing)?|build\w*|raise|planks?|logs?|beams?|shelter|raft|boat)\b/i;
export function messy(req, m) {
  const t = String(req.intent || ''), names = [...(m.pack || []), ...((m.workshop || {}).items || []), ...(m.out || [])].filter((i) => (req.ids || []).includes(i.id));
  if (/\bburrow|\bhome\b|\bwall\b/i.test(`${t} ${(req.on || []).join(' ')}`) && !STONEWORK.test(t)) return false; // it is the burrow itself he is working on
  const softClay = names.some((i) => /\b(?:clay|mud)\b/i.test(i.name || '') && wetOf(i) > 40) && !/\b(?:look|smell|touch|feel|draw)\b/i.test(t);
  return STONEWORK.test(t) || WETWORK.test(t) || BIGWORK.test(t) || softClay || names.some((i) => /\b(?:big heap|boulder|slab|log)\b/i.test(i.name || ''));
}

// ---- what is in there with him, and what is not ----
const KINDS = [['something with a sharp edge', EDGE], ['cord to tie with', (i) => /\b(?:cord|string|twine|thread|vines?|thongs?|rope)\b/i.test(i.name || '')], ['something that leaves a mark', (i) => /\b(?:charcoal|chalk|ochre)\b/i.test(i.name || '')]];
export const tool = (i) => EDGE(i) || /\b(?:needle|awl|scraper|hammerstone|drill|charcoal|bone point)\b/i.test(i.name || '');
const shelved = (m) => ((m.workshop || {}).items || []).filter((i) => ['shelf', 'bench'].includes(i.where) && !i.button);
// home, and what he means to work with is on a shelf at the workshop. He notices, and thinks again. If he means it all the same, he goes back for it
// If the workshop is where he is off to next by his own plan, there is nothing to think again about: he said that he would do it there
const OFF = new Set(['workshop', 'workbench']), PLACED = new Set(['go', 'use', 'walk', 'explore', 'sleepout']);
export const offThere = (plan) => OFF.has(((plan || []).find((i) => i && PLACED.has(i.a)) || {}).place);
export function notHere(sim, m, aim, now, plan = []) {
  if (offThere(plan)) return null;
  const p = life.pose(sim, now), f = aim.pend && aim.pend.fetch, it = f && trial.onShelf(m, f); if (!it || !life.inHome(p) || !(m.warm < 42)) return null; // only when he is really cold, and going out for it would matter
  if (m.lacked && m.lacked.name === it.name && now - m.lacked.at < 2 * H) return null;
  return { problem: `TRY: you are in at home, and ${the(it.name)} is not here with you. It is on the shelf in the workshop`, lacked: { name: it.name, at: now } };
}
// how often lately he has put a thing off until the wind drops
const FOR_WIND = /\b(?:when|until|till|once|after) (?:the|this|that) (?:wind|storm|snow)\b|\bwind to (?:drop|ease|die)|\buntil it (?:drops|eases|blows over)\b/i;
export const waitedOnWind = (m, now) => (m.thoughts || []).filter((t) => t && t.at <= now && now - t.at < 8 * H && FOR_WIND.test(t.text || '')).length;
export const homeLines = (sim, m, now) => [...crampedLines(sim, m, now, homePiles(m.out)), ...lapLines(m, now), ...aboutHome(sim, m, now)];
function aboutHome(sim, m, now) {
  const p = life.pose(sim, now), out = legsLines(sim, m, now), t = Number((sim.weather || {}).tempC), F = m.feltAt || {}, home = life.inHome(p); if (life.ashore(p) || p.sleeping || !(t < 10)) return out;
  if (F.shed && F.home && now - F.shed.at < 2 * DAY && F.home.f - F.shed.f > 1.5) out.push(`${life.inShed(p) ? `It is ${word(F.shed.f)} in the workshop: the front of it is open and the wind comes through` : `The last time you were in the workshop it was ${word(F.shed.f)} in there: the front of it is open and the wind comes through`}. Your burrow, when you were last in it, was ${F.home.f - F.shed.f > 5 ? 'a good deal' : 'a little'} less cold than that.`);
  if (home) { const bed = bedding(m); if (bed.length && bed.every((o) => wetOf(o) <= 25)) { const turns = (m.events || []).filter((e) => e.t <= now && now - e.t < 12 * H && e.kind === 'stay' && /turning over .*where he sleeps/i.test(e.label || '')).length; if (turns >= 2) out.push('The bedding where you sleep is already dry. You have turned it over several times, and it is still dry; turning it over again will not dry it further.'); } }
  if (home && life.windWord(sim.weather) && Number((sim.weather || {}).windKmh) >= 20) { const n = waitedOnWind(m, now); out.push(`The wind is outside. Away from the mouth it does not reach in here, and nothing you do with your hands in here has to wait for it to drop.${n >= 3 ? ` You have put things off until it drops in ${n} of your thoughts these last hours, and it is still blowing. There is no telling from in here when it will stop.` : ''}`); }
  if (waitedOnWind(m, now) >= 3 && Number((sim.weather || {}).windKmh) < 14 && !['snow', 'storm'].includes((sim.weather || {}).kind)) out.push('The wind you were waiting on has dropped. It is nearly still out there now, and nothing is falling. How long that lasts nobody can say.');
  out.push('In the burrow there is room to sit with something small in your lap, to tie it, mend it, cut at it or draw on it. Splinters of flint, wet clay and anything big would be all over the floor you sleep on, and in the workshop they do not matter.');
  const near = [...(m.pack || []), ...(m.out || []).filter((o) => o.place === 'burrow' && !o.gone)], far = shelved(m);
  const lines = KINDS.map(([what, is]) => { const here = near.filter(is).map((i) => the(i.name)), there = far.filter(is).map((i) => the(i.name)); return here.length ? `${what}: ${here[0]}, ${(m.pack || []).some((i) => is(i)) ? 'on you' : 'in the burrow'}` : there.length ? `${what}: none on you or in the burrow. ${there[0].replace(/^t/, 'T')} is in the workshop` : null; }).filter(Boolean);
  if (lines.length) out.push(`${home ? 'In here' : 'At home'} you have only what is on you or already there. ${lines.map((l) => l[0].toUpperCase() + l.slice(1)).join('. ')}.`);
  return out;
}

// "stay in, and mend the crossed sticks" is a thing to do with his hands, and not only to sit with: it becomes a go at it, there
const HANDWORK = /\b(?:mend|fix|repair|tie|bind|lash|knot|carve|whittle|scrape|cut(?= (?:the|a|an|it|them|some|off|through|into)\b)|shave|sew|stitch|twist|weave|plait|braid|sharpen|bore|untie|rewind|tighten|retie|(?:mend|fix|repair|bind|lash|carv|whittl|scrap|shav|sew|stitch|twist|weav|plait|braid|sharpen|tighten)ing|cutting|knotting|tying)\b/i;
// The wind at the burrow mouth is weather, not a request to wind his watch.
const WIND_ITEM = /(?:^|[,;]|\band\b)\s*(?:(?:to|then|just|now)\s+)*wind(?:ing)?\s+(?:up\s+)?(?:(?:my|the|a|an|some|this|that)\s+)?(?:\w+\s+){0,2}(?:watch|clock|cord|string|thread|twine|rope|yarn)\b/i;
const headOf = (n) => (lower(n).replace(/\b(?:of|with|in|on|from)\b.*$/, '').match(/[a-z]+/g) || []).at(-1) || '';
export function handwork(r, m) {
  if (r.try) { return (r.intents || []).some((i) => i.a === 'stay') && !(r.intents || []).slice(0, (r.intents || []).findIndex((i) => i.a === 'stay')).some((i) => ['use', 'go', 'wander', 'explore'].includes(i.a)) ? { ...r, try: { ...r.try, home: true } } : r; }
  const k = (r.intents || []).findIndex((i) => i.a === 'stay' && !trial.deferredHandwork(i.said) && (HANDWORK.test(i.said || '') || WIND_ITEM.test(i.said || ''))); if (k < 0) return r;
  // "walk to the flint flake, then stay in and shave the stick with it": the flake is what he goes out for, so it comes home with him (aimTry fetches it). Anything else he means to do first is done first
  const said = r.intents[k].said, words = new Set(lower(said).match(/[a-z]+/g) || []), first = r.intents.slice(0, k), far = (o) => Math.hypot(o.x - life.HOME.x, o.z - life.HOME.z), about = (m.out || []).filter((o) => !o.gone && o.place !== 'burrow' && Number.isFinite(o.x)).sort((a, b) => far(a) - far(b));
  const goesFor = (s) => { if (s.a !== 'walk' || !s.to) return null; const w = new Set(lower(s.to).match(/[a-z]+/g) || []); const fit = about.filter((o) => { const h = headOf(o.name); return h.length > 2 && w.has(h) && words.has(h); }); return (!w.has('burrow') && (fit.find((o) => EDGE(o) && !/\bcrushed\b/i.test(o.note || '')) || fit.find(EDGE))) || fit[0] || null; }; // of two alike, the one with an edge still on it
  const fetched = first.map(goesFor); if (first.some((i, n) => !fetched[n] && !['say', 'think', 'stay'].includes(i.a))) return r;
  const have = [...(m.pack || []), ...(m.out || []).filter((o) => o.place === 'burrow' && !o.gone), ...shelved(m)], hits = fetched.filter(Boolean);
  for (const i of have) { const w = (lower(i.name).match(/[a-z]{4,}/g) || []), h = headOf(i.name), n = w.filter((x) => words.has(x) || words.has(`${x}s`) || words.has(x.replace(/s$/, ''))).length; if ((n >= 2 || (n && (words.has(h) || words.has(`${h}s`)))) && !hits.some((x) => lower(x.name) === lower(i.name))) hits.push(i); }
  if (!hits.length) return r;
  return { ...r, intents: r.intents.filter((_, n) => !fetched[n]), try: { ids: hits.slice(0, 4).map((i) => i.id), intent: said, home: true } };
}
