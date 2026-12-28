// Reeds on a frame. Laid loose they slide off a slope; tied in bundles and tied down they stay, and when each row lies over the ends of the row below, rain runs from one to the next
// and off the edge. Green stems make a poor tie, because they shrink as they dry. Nobody puts a roof up for him and nothing here is told to him: he sees what stayed, what slid, and where it drips.
import * as life from '../../docs/life.js';
import { airAt, weather1, kindOf, wetOf } from './weathering.js';
import { SCREEN } from './shelter.js';
import { learn } from './mend.js';
const H = 3600_000, KEEP = 400, NEAR = 1.9, r2 = (v) => Math.round(v * 100) / 100, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, ''), N = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
export const THATCH = /\bthatch\w*\b/i;
const HOUSE = /\b(shelter|house|hut|home|lean-?to|roof\w*|den|cabin|tent|porch|bothy|canopy|awning|frame)\b/i, HARD = /\b(stones?|slate|clay|mud|brick|bark|snow)\b/i, STICKS = /\b(sticks?|branch(?:es)?|poles?|wattle|woven|twigs?|frame)\b/i, TOPPED = /\b(stones?|slate|brick|bark|snow)\b/i, SMALL = /\b(drum|picture|loom|door|bed|kite|hide|skin|drying|fish)\b/i;
// a frame of sticks that a roof could go on. Something piled out of stone or roofed in bark already has its top. A hut of sticks and mud has mud in its walls, and its top is as open as any other
export const frame = (c) => !!c && !c.dismantleAt && !c.oven && ['own', 'build'].includes(c.kind) && HOUSE.test(c.name || '') && !(HARD.test(c.name || '') && (TOPPED.test(c.name || '') || !STICKS.test(c.name || ''))) && !SMALL.test(c.name || '') && !SCREEN.test(c.name || '') && (c.kind === 'build' || !(c.mats || []).length || c.mats.includes('sticks'));
const up = (c) => c.kind !== 'build' || c.done || (c.stage || 0) >= 4;
const isReeds = (i) => kindOf(i.name).id === 'grass' && /\b(reeds?|rush(?:es)?|straw|hay|grass|sedges?|bracken|bulrush\w*)\b/i.test(i.name || '') && !/\b(mat|nest|loop|ring|rope|basket|bowl|ball|seeds?|woven|plaited|drum)\b/i.test(i.name || '');
const isLeafy = (i) => ['grass', 'moss'].includes(kindOf(i.name).id) && /\b(leaf|leaves|moss)\b/i.test(i.name || '') && !/\b(mat|nest)\b/i.test(i.name || '');
const isTie = (i) => (['cord', 'withy'].includes(kindOf(i.name).id) || (kindOf(i.name).id === 'fibre' && !/\b(roots?|bark|pad)\b/i.test(i.name || ''))) && !i.model?.rope && !/\b(net|bow|basket)\b/i.test(i.name || '');
const tiesLeft = (i) => Math.max(1, Math.round(i.left || 1)), sheaves = (i) => i.sheaf || 1;
const TIE = /\b(ti(?:e|es|ed)|tying|bind\w*|bound|bundl\w*|lash\w*|wrap\w*|knot\w*|fasten\w*|secur\w*)\b/i, LAY = /\b(lay\w*|put\w*|set\w*|cover\w*|spread\w*|pile\w*|heap\w*|place\w*|add\w*|hang\w*|roof\w*|thatch\w*|patch\w*|mend\w*|fill\w*|over|on top)\b/i, ELSE = /\b(mats?|brooms?|brush|torch|raft|boat|rope|basket|door|screen|float|weav\w*|twist\w*|plait\w*|braid\w*|burn\w*|broken)\b/i;
const DOWN = /\b(from the (?:top|ridge)|(?:start|begin)\w* (?:at|from|with) the (?:top|ridge)|(?:top|ridge) (?:row )?first|top (?:row )?down)\b/i;
const R = (o) => ({ used: [], edit: {}, made: [], ...o });
const sheafName = (n, of) => (n > 1 ? `${N[n]} tied bundles of ${of}` : `a tied bundle of ${of}`), stuffOf = (i) => { const w = /\b(straw|hay|grass|bracken|rushes|sedge)\b/i.exec(i.name || ''); return w ? w[1].toLowerCase() : 'reeds'; };
const P = (shape, size, pos, color, rot = [0, 0, 0], mat = 'reeds') => ({ shape, size: size.map(r2), pos: pos.map(r2), rot, color, mat, metal: 0, glow: false, seg: 0 });
const sheafModel = (n) => ({ v: 3, parts: Array.from({ length: Math.min(4, n) }, (_, k) => { const y = 0.09 + (k > 2 ? 0.15 : 0), z = k > 2 ? 0 : (k - (Math.min(3, n) - 1) / 2) * 0.19, L = [0, 0, 1.5708]; return [P('cylinder', [0.16, 0.8, 0.16], [0, y, z], '#c9a85a', L), P('frustum', [0.2, 0.24, 0.15], [-0.48, y, z], '#b8964a', [0, 0, -1.5708]), P('cylinder', [0.18, 0.05, 0.18], [0.1, y, z], '#7d6a48', L, 'cord')]; }).flat() });
// so much of what ties is used up
function spend(ties, need, per) { let n = need; const used = [], edit = {}; let green = 0, got = 0; for (const t of ties) { if (n <= 0) break; const k = Math.min(tiesLeft(t), Math.ceil(n / per)), does = Math.min(n, k * per); if (k >= tiesLeft(t)) used.push(t.id); else edit[t.id] = { left: tiesLeft(t) - k }; if (kindOf(t.name).id === 'fibre' && wetOf(t) > 45) green += does; got += does; n -= does; } return { used, edit, got, green }; }
export function work(m, sim, req, items, targets, now) {
  const said = String(req.intent || ''), reeds = items.filter((i) => isReeds(i) && !(i.marks || []).includes('rotten')), leafy = items.find(isLeafy), c = targets.filter((t) => t.type === 'made').map((t) => t.c).find(frame); if (!reeds.length && !(c && leafy)) return null;
  if (targets.some((t) => t.type === 'fire' || (t.type === 'made' && t.c !== c)) || items.some((i) => kindOf(i.name).id === 'mud')) return null;
  const all = items.filter(isTie), stiff = all.find((i) => kindOf(i.name).id === 'fibre' && wetOf(i) < 20), ties = all.filter((i) => i !== stiff).sort((a, b) => (kindOf(b.name).id === 'cord') - (kindOf(a.name).id === 'cord'));
  const SPLIT = 'It would not go round. At the first bend the skin split, at the second the whole stem did, and there were two stiff ends in his hands.';
  if (!c) {
    const raw = reeds.filter((i) => !i.sheaf); if (!raw.length || !all.length || !TIE.test(said) || ELSE.test(said) || targets.some((t) => t.type === 'made') || items.length !== all.length + reeds.length) return null; if (!ties.length) return R({ fact: SPLIT });
    const s = spend(ties, raw.length, 2), n = s.got; return R({ used: [...raw.slice(0, n).map((i) => i.id), ...s.used], edit: s.edit, made: [{ name: sheafName(n, stuffOf(raw[0])), note: `${n > 1 ? 'Each as' : 'As'} thick as his arm, tied round once near the top. The other end spreads.`, traits: ['long', 'light', 'burns'], wet: Math.round(raw.reduce((a, i) => a + wetOf(i), 0) / raw.length), model: sheafModel(n), kept: { sheaf: n, ...(s.green / n > 0.4 ? { green: 1 } : {}) } }], fact: `He knocked the ends level on the ground, put the ${bare(ties[0].name)} round and pulled. ${n > 1 ? 'They drew' : 'It drew'} in tight at the middle and stood out at the ends, and when he shook ${n > 1 ? 'them' : 'it'} no stem came loose.` });
  }
  if (!LAY.test(said) && !TIE.test(said)) return null; if (!up(c)) return R({ fact: 'There is nothing of it standing yet to lay it on.' });
  if (!reeds.length) return ties.length ? null : R({ fact: 'They lay on the sticks as long as he held them there. Then they went through, or over the edge, a few at a time.' });
  const T = c.thatch || { coat: 0, green: 0, wet: 60 }; if (T.coat >= 0.98 && !(T.down && !DOWN.test(said))) return R({ fact: 'He looked for a place to put it and there was none. No light comes through anywhere.' });
  const bundled = reeds.filter((i) => i.sheaf), whole = reeds.every((i) => i.sheaf);
  if (!ties.length) return R({ fact: stiff ? SPLIT : whole ? 'It lay on the slope until he took his hand away. Then it slid off all in one piece and lay in the grass, still tied.' : 'They lay on the slope as long as his hands were on them. Then they slid, a few and then all of them, and went into a heap at the foot. Two stems stayed up, where they had caught behind a crossed stick.' });
  const of = stuffOf(reeds[0]);
  // turning a roof that was laid the wrong way about is a matter of lifting it and laying it again
  const relay = T.down && !DOWN.test(said), room = Math.max(1, Math.ceil(r2((1 - T.coat) * 4))), have = reeds.reduce((a, i) => a + sheaves(i), 0), want = Math.min(room, have), s = spend(ties, want, bundled.length ? 4 : 2), n = Math.min(want, s.got); let need = n; const used = [], edit = {};
  for (const i of [...bundled, ...reeds.filter((x) => !x.sheaf)]) { if (need <= 0) break; const k = Math.min(need, sheaves(i)); need -= k; if (k >= sheaves(i)) used.push(i.id); else edit[i.id] = { sheaf: sheaves(i) - k, name: sheafName(sheaves(i) - k, stuffOf(i)), model: sheafModel(sheaves(i) - k) }; }
  const coat = r2(Math.min(1, T.coat + n * 0.25)), down = DOWN.test(said) ? 1 : 0, green = r2((T.green * T.coat * 4 + Math.max(s.green, bundled.some((i) => i.green) ? n : 0)) / Math.max(1, coat * 4));
  return R({ used: [...used, ...s.used], edit: { ...s.edit, ...edit }, patch: { id: c.id, thatch: { coat, down, green: Math.min(1, green), wet: green > 0 ? 60 : 12, at: T.at || now, of: T.of || of }, mats: [...new Set([...(c.mats || []), 'reeds', 'cord'])] },
    fact: `${relay ? 'He lifted what was there and laid it again from the edge up, and then the new ones. ' : ''}${down ? 'He began along the top and worked down, pushing each row up close under the one before' : `He began along the bottom edge, where he could reach, and each row came down over the ${T.coat ? 'heads of the last' : 'knots of the one below'}`}. He tied every bundle to the sticks. ${coat >= 0.98 ? 'He put his head in under it and looked up, and there was no sky in it.' : `That covered ${coat > 0.6 ? 'most of it' : coat > 0.3 ? 'about half of it' : 'one corner of it'}. Over the rest he can see the sky between the sticks.`}` });
}

// ---- what it does ---- how much of the rain stays off what is under it, 0 to 1. With the rows the wrong way about the drops run in under each one
export const shed = (c) => (c && c.thatch ? Math.min(1, c.thatch.coat) * (c.thatch.down ? 0.45 : 1) : 0);
export const keptOff = (m, p) => (Number.isFinite(p.x) ? Math.max(0, ...(m.creations || []).filter((c) => c.thatch && !c.dismantleAt && near(c, p) < NEAR).map(shed)) : 0);
// the weather as it is for something under it
export const under = (m, p, w) => { const k = keptOff(m, p); return k < 0.05 || !w ? w : k > 0.85 && ['rain', 'drizzle', 'storm', 'snow'].includes(w.kind) ? { ...w, kind: 'overcast', rainMm: 0 } : { ...w, kind: ['rain', 'storm'].includes(w.kind) && k > 0.3 ? 'drizzle' : w.kind, rainMm: (Number(w.rainMm) || 0) * (1 - k) }; };
const LOOK = (c) => { const T = c.thatch, W = T.of || 'reeds'; return `${T.coat > 0.9 ? `${W} all over the top` : T.coat > 0.55 ? `${W} over most of the top` : T.coat > 0.3 ? `${W} over half of the top` : `${W} over one corner of the top`}${T.slid ? ', with gaps where some have slid out' : ''}`; };
const WET = ['rain', 'drizzle', 'storm'];
// what he saw of it in the rain is kept with the thing, and when it is otherwise the next time it rains on it, the two are put side by side
function seenInRain(sim, m, now) {
  if (!['rain', 'storm'].includes((m.weather || {}).kind)) return m; const p = life.pose(sim, now); if (p.sleeping) return m; let o = m;
  for (const c of m.creations || []) { if (!frame(c) || !up(c) || (c.at || 0) > now || near(c, p) >= 4) continue; const is = inRain(c); if (c.rained === is) continue; if (c.rained) o = learn(o, now, `Under ${c.name}, in the rain. Before: ${c.rained} Now: ${is}`); o = { ...o, creations: o.creations.map((x) => (x.id === c.id ? { ...x, rained: is } : x)) }; }
  return o;
}
export function step(sim, m, now) {
  if (!(m.creations || []).some((c) => c.thatch)) return seenInRain(sim, m, now); const last = m.thatchAt || now, due = !m.thatchAt || now - last >= 6 * 60_000; if (!due) return m; const dt = Math.min(6, (now - last) / H), p = life.pose(sim, now); let events = m.events || [];
  const creations = m.creations.map((c) => {
    if (!c.thatch || (c.at || 0) > now) return c; let T = c.thatch;
    if (T.green > 0 && !T.set) { const wet = r2(weather1({ name: 'a vine', wet: T.wet, marks: [] }, airAt(m.weather, 'open'), dt).wet); T = { ...T, wet, ...(wet <= 28 ? { coat: r2(T.coat * (1 - 0.5 * T.green)), slid: 1, set: 1, green: 0 } : {}) }; }
    let o = { ...c, thatch: T }; const look = LOOK(o); if (!p.sleeping && near(c, p) < 4 && c.thatchLook !== look) { if (c.thatchLook && T.slid && !/slid out/.test(c.thatchLook)) events = [...events, { t: now, kind: 'found', label: `saw that some of the ${c.thatch.of || 'reeds'} have slid off ${c.name}`, text: 'The green stems he tied them with have dried and gone thin, and the knots hang open on them.' }].slice(-KEEP); o = { ...o, thatchLook: look }; }
    return o;
  });
  return seenInRain(sim, { ...m, creations, events, thatchAt: now }, now);
}
// how it is under there when it rains
const inRain = (c) => { const k = shed(c); return k > 0.85 ? 'The rain runs from one row to the next and falls off the edge, and the ground under it is dry.' : c.thatch && c.thatch.down ? 'The drops run down each row and in under the top of the next, and it drips all along there.' : k > 0.2 ? 'Where it is covered it is dry underneath, and through the rest the rain comes in.' : 'The rain comes straight in between the sticks at the top, and the ground under it is as wet as the rest.'; };
export function thatchLines(sim, m, now) {
  const p = life.pose(sim, now); if (p.sleeping) return []; const wet = WET.includes((m.weather || {}).kind);
  return (m.creations || []).filter((c) => frame(c) && up(c) && (c.at || 0) <= now && near(c, p) < 4).slice(0, 2).flatMap((c) => { const says = c.thatch ? `[${c.id}] ${c.name}: ${LOOK(c)}.` : wet ? `[${c.id}] ${c.name}:` : ''; if (!says) return [];
    return [!wet ? says : `${says} ${inRain(c)}`]; });
}
// asked for all in one go, there is nothing for it to lie on
export const atOnce = (spec) => ['own', 'build', 'hut'].includes(spec.kind) && THATCH.test(`${spec.name || ''}`);
// how far a shelter gets by being built: what goes over the top of it he lays himself
export const drawBare = (c) => (frame({ ...c, kind: 'build' }) ? '\nThe top of this one stays open. For the roof draw only its bare sticks: a ridge pole, sloping rafters and a few thin sticks tied across them, with sky between them. Do not draw reeds, straw, leaves, thatch, boards or any other covering on the roof, at any stage. Nobody has laid one yet.' : '');
// what the page is given
export const view = (c) => (c.thatch ? { ...c, thatch: { coat: c.thatch.coat, down: !!c.thatch.down, at: c.thatch.at }, coated: `${c.coated || ''}t${Math.round(c.thatch.coat * 20)}${c.thatch.down ? 'd' : ''}` } : c);
