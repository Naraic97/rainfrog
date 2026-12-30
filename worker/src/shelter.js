// What he builds to keep the wind out of his home stands where that would work: beside the way in, on the side the wind has, with room to go past it.
import * as life from '../../docs/life.js';
import { kindOf } from '../../docs/drawn.js';
const H = life.HOME, r2 = (v) => Math.round(v * 100) / 100;
export const SCREEN = /\b(wind ?(?:screen|break|wall)|screen|low wall|stone wall|hurdle|fence|porch|shield)\b/i;
export const forHome = (spec) => !!spec && spec.kind === 'build' && SCREEN.test(`${spec.name || ''}`) && (spec.where === 'burrow' || /burrow/.test(spec.near || ''));
// the mouth looks toward the middle of the island. Side: 1 or -1, which side of it
// (out from the mound far enough that he can walk between the two)
export function mouthSpot(side = 1) { const a = Math.atan2(-H.ox, -H.oz) + 0.54 * side, d = H.r + 2.2; return { x: r2(H.x + Math.sin(a) * d), z: r2(H.z + Math.cos(a) * d), yaw: r2(a) }; }
export const placeScreen = (have) => { const free = (p) => !(have || []).some((c) => c.yaw !== undefined && Math.hypot(c.x - p.x, c.z - p.z) < 1.2); return [1, -1].map(mouthSpot).find(free) || null; };
// how much of the draught it stops: a screen that is half up stops half of it
export const upSoFar = (c) => (c.kind !== 'build' || c.done ? 1 : Math.min(1, (c.stage || 0) / 6));
export const progress = (c) => { if (!c || c.kind !== 'build' || c.done) return ''; const k = c.stage || 0; return k < 1 ? ' (only marked out so far, nothing of it is up)' : k < 3 ? ' (you have only begun on it)' : k < 5 ? ' (about half of it is up, it is not finished)' : ' (nearly up, not quite finished)'; };
// one that was meant for his doorway and was set down away in the grass goes where he meant it
export function screenStep(m) { const l = (m.creations || []).filter((c) => forHome(c) && !(c.yaw !== undefined && [1, -1].map(mouthSpot).some((q) => q.x === c.x && q.z === c.z))); if (!l.length) return m; let have = m.creations.map((c) => (l.includes(c) ? { ...c, yaw: undefined } : c)); for (const c of l) { const at = placeScreen(have); have = have.map((x) => (x.id === c.id ? { ...x, ...(at || { yaw: 0 }) } : x)); } return { ...m, creations: have }; }
// At the open workshop front, a screen can stand along either side of the way in.
// Only an explicitly requested build for the workshop gets this placement. Old things stay where he left them.
const WORKSHOP_SCREEN = /\b(?:wind[ -]?(?:screen|break)|draught screen|draft screen|(?:woven|wattle|reed|wooden|stone|mud|clay) (?:screen|panel|wall))s?\b/i;
export const forWorkshop = (spec) => spec?.kind === 'build' && spec.where === 'workshop' && WORKSHOP_SCREEN.test(spec.name || '');
export function placeWorkshopScreen(have, clear = () => true) {
  const yaw = r2(Math.atan2(-life.SHED.oz, life.SHED.ox)); // along the side of the shed, not across its entrance
  return [1, -1].map((side) => {
    const p = life.inShedAt(side * 2.2, -3.0);
    return { x: r2(p.x), z: r2(p.z), yaw, workshopScreen: true };
  }).find((p) => clear(p) && !(have || []).some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 1.8)) || null;
}
// what stands there is in the way, and he goes round the end of it
const ROOM = { own: 0.93, cairn: 0.9, bench: 0.95, lantern: 0.75, chime: 0.75, tower: 1, hut: 1.3, build: 1.3 }, EDGE = /\b(rim|edge|ring of stones|border)\b/i;
// a fire that burns or glows is gone round, and not walked through
export const wallsOf = (m) => [...(m.fires || []).filter((f) => !f.tree && !f.buried && (f.state === 'flames' || f.state === 'embers') && Math.hypot(f.x - H.x, f.z - H.z) > H.r + 0.6).map((f) => ({ x: f.x, z: f.z, r: 0.9 })), ...(m.creations || []).filter((c) => ROOM[c.kind] && (c.yaw === undefined || c.oven) && !c.up && !c.y && !EDGE.test(c.name || '') && !(c.kind === 'build' && !(c.stage > 0)) && Math.hypot(c.x - H.x, c.z - H.z) > H.r + 0.6).map((c) => ({ x: c.x, z: c.z, r: ROOM[c.kind] })), ...(m.out || []).filter((o) => kindOf(o.name) === 'slab' && !o.water).map((o) => ({ x: o.x, z: o.z, r: 1.42, big: 1 })), ...(m.creations || []).filter((c) => forHome(c) && c.yaw !== undefined && (c.stage || 0) > 0).map((c) => ({ x: c.x, z: c.z, yaw: c.yaw, h: 1.7 })), ...(m.creations || []).filter((c) => c.workshopScreen && !c.dismantleAt && Number.isFinite(c.yaw) && upSoFar(c) > 0).map((c) => ({ x: c.x, z: c.z, yaw: c.yaw, h: 1.7 }))];
// a wish that he has met by himself is not a wish any more
const last = (n) => String(n || '').toLowerCase().replace(/\b(to|for|with|that|which|of)\b.*$/, '').trim().split(/[^a-z]+/).filter(Boolean).at(-1) || '', one = (w) => w.replace(/ies$/, 'y').replace(/s$/, ''), words = (n) => new Set(String(n || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !/^(some|spare|more|small|little|piece|good|rough|with|that|from)$/.test(w)).map(one));
export const meets = (wish, thing) => { const a = one(last(wish)), b = one(last(thing)); if (!a || a !== b) return false; const x = [...words(wish)].filter((w) => w !== a), y = words(thing); return !x.length || x.some((w) => y.has(w)); };
export function wishStep(m, names) { const W = m.wishes || [], keep = W.filter((w) => !['open', 'later', undefined].includes(w.status) || !names.some((n) => meets(w.name, n))); return keep.length === W.length ? m : { ...m, wishes: keep }; }
