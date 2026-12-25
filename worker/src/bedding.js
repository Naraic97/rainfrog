// Whereabouts in his home a thing is: up on the earth ledge, on the floor, or on the floor at the back where he sleeps. What is soft and dry keeps the
// cold of the earth off him only if it is under him. Nobody lays it there for him and nothing here is told to him: he is told where things are, and what he feels.
import * as life from '../../docs/life.js';
import { wetOf } from './weathering.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (x) => Math.round(x * 100) / 100, BED = life.homeSpot('bed');
const SOFT = /\b(leaf|leaves|moss|grass|hay|straw|fluff|down|feathers?|fur|wool|nest|bracken|ferns?|bed|bedding|blanket|mat|hide|pelt|heather)\b/i, NOT_SOFT = /\b(loop|ring|cord|rope|necklace|picture)\b/i;
export const isSoft = (o) => SOFT.test((o && o.name) || '') && !NOT_SOFT.test(o.name);
export const whereIn = (o) => (!o || !Number.isFinite(o.x) || near(o, life.HOME) >= life.HOME.r ? null : (o.y || 0) > 0.3 ? 'ledge' : near(o, BED) < 0.6 ? 'bed' : 'floor');
export const underHim = (m) => [...(m.out || []), ...(m.creations || [])].filter((o) => !o.gone && !o.dismantleAt && isSoft(o) && whereIn(o) === 'bed' && wetOf(o) < 45);
const AT = { ledge: 'on the ledge in the burrow', floor: 'on the floor of the burrow', bed: 'on the floor at the back of the burrow' };
// where a thing lies, in words. What was put in his home before this was written down is put right here
export const atOf = (o) => (o.place === 'burrow' && AT[whereIn(o)]) || o.at2;
// whereabouts he means, by his own words: the place he names first, and only then what he says it is for
const LEDGE = /\b(ledge|shelf)\b/i, FLOOR = /\b(floor|ground|bare earth)\b/i;
const SLEEP = /\bwhere (?:i|he) (?:\w+ )?(?:sleep|lie|rest|nap|curl)\w*|\b(?:sleeping|resting) (?:place|spot|hollow|corner)\b|\b(?:my|a|the) bed\b|\bas (?:a )?bed(?:ding)?\b|\b(?:under|beneath|below) (?:me|myself|my (?:body|belly|feet))\b|\b(?:sleep|lie|rest|nap|curl up|sit) (?:down )?(?:on|in|upon)\b/i;
const NOT = /\b(?:do not|don't|not|never|off|instead of|away from)\b[^,.;]*$/i;
const says = (re, t) => { const x = re.exec(t); return !!x && !NOT.test(t.slice(0, x.index)); };
const meant = (t) => (says(SLEEP, t) ? 'bed' : says(LEDGE, t) ? 'ledge' : says(FLOOR, t) ? 'floor' : null);
export const whereabouts = (where, why = '') => meant(String(where || '')) || meant(String(why || ''));
// the first free bit of it: on the floor at the back things lie close together, one half over the next; soft things that go on the floor go there
const LAID = [[0, -0.2], [0.34, -0.1], [-0.34, -0.1], [0.24, 0.2], [-0.24, 0.2]];
export function spotIn(want, it, out, creations) {
  const all = [...(out || []), ...(creations || [])].filter((o) => o !== it && o.id !== (it || {}).id && Number.isFinite(o.x)), H = life.HOME;
  if (want !== 'ledge' && isSoft(it)) for (const [i, [a, b]] of LAID.entries()) { const p = { x: r2(BED.x - H.oz * a + H.ox * b), z: r2(BED.z + H.ox * a + H.oz * b), y: 0.05 + i * 0.012 }; if (!all.some((o) => near(o, p) < 0.13)) return p; }
  for (let i = want === 'ledge' ? 0 : 7; i < (want === 'ledge' ? 7 : life.HOME_SPOTS); i++) { const p = life.homeSpot(i); if (!all.some((o) => near(o, p) < 0.4)) return p; }
  return null;
}
// laying something down in his home as part of something he tries: it is where he laid it afterwards, and not back on the ledge or in his pack
const LAY = /\b(?:lay|laying|put|putting|spread|spreading|place|placing|set|setting|move|moving|drag|dragging|pull|pulling|slide|sliding|bring|bringing|carry|carrying|pile|piling|heap|heaping|line|lining|cover|covering|make|making)\b/i;
export const layingIn = (req) => { const t = String((req && req.intent) || ''); if (!LAY.test(t)) return null; const w = meant(t); return w === 'ledge' && says(FLOOR, t) && !/\b(?:on|onto|to|up on) (?:the |my )?(?:earth )?ledge\b/i.test(t) ? 'floor' : w; };
// is it his own floor he is talking of, though he is somewhere else just now
export const homeWork = (req) => { const w = layingIn(req), t = `${(req && req.intent) || ''} ${((req && req.on) || []).join(' ')}`; return !!w && (/\b(burrow|home)\b/i.test(t) || w === 'bed'); };
export function layTried(m, req, here, now) {
  const want = life.inHome(here) ? layingIn(req) : null; if (!want) return m;
  let o = m;
  for (const id of req.ids || []) {
    const it = (o.pack || []).find((i) => i.id === id) || (o.out || []).find((i) => i.id === id && i.place === 'burrow'); if (!it || !isSoft(it) || whereIn(it) === (want === 'ledge' ? 'ledge' : 'bed')) continue;
    const p = spotIn(want, it, o.out, o.creations); if (!p) continue;
    const { up, ...rest } = it, laid = { ...rest, ...p, place: 'burrow', leftAt: now, seen: it.seen || { key: 'made', text: 'as you left it', at: now } }; laid.at2 = atOf(laid);
    o = { ...o, pack: (o.pack || []).filter((i) => i.id !== id), out: [...(o.out || []).filter((i) => i.id !== id), laid] };
  }
  return o;
}
