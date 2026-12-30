// The roof of his home is earth under turf. Turf sheds a shower, but long rain and melting snow soak down through it, and dry days draw the water out again.
// Soaked earth goes dark, then lets drops through, then sags. It does not fall. What keeps water off or out is what would: clay or mud pressed over the place,
// bundles of reeds or slabs of bark laid to shed it, a stick set under what is sagging to hold it (which stops no water). Nobody tells him any of this: he sees and feels what happens.
import * as life from '../../docs/life.js';
import { kindOf, wetOf } from './weathering.js';
import { isSoft, whereIn, bulkOf, isFur } from './bedding.js';
import { learn } from './mend.js';
const H = 3600_000, r3 = (v) => Math.round(v * 1000) / 1000, clamp = (v) => Math.max(0, Math.min(1, v)), KEEP = 400;
// how wet the earth has to be for each: 1 a dark patch, 2 it drips, 3 it sags
export const AT = [0.4, 0.62, 0.85];
export const SOAK = 0.012, DRY_H = 48, MELT = 0.022 / 4; // one mm of rain, the hours it takes most of the water to drain and dry out, and snow depth that soaks in as much: it goes in slowly, and more of it than of rain
export const stageOf = (damp, had = 0) => AT.reduce((s, at, i) => (damp >= at - (had > i ? 0.07 : 0) ? i + 1 : s), 0); // a little up and down round an edge is no change
// how much of what falls is kept out by what he has put there
export const covered = (R) => clamp((R.clay || 0) + (R.mud || 0) + (R.reeds || 0) + (R.bark || 0) + (R.leaves || 0));

export function soak(R, w, melted, h) {
  const kind = (w && w.kind) || 'overcast', t = Number.isFinite(w && w.tempC) ? w.tempC : 8, wind = Number(w && w.windKmh) || 0, falls = ['rain', 'drizzle', 'storm'].includes(kind);
  const mm = falls ? Math.min(6, Number(w.rainMm) || 0) * h : 0, thaw = t > 0.3 || falls ? Math.max(0, melted) / MELT : 0, keep = 1 - 0.85 * covered(R);
  // water goes in less and less as the earth fills, and drains and dries all the while, quicker in a warm wind
  const dry = falls ? 0.35 : 1 + Math.max(0, t - 6) * 0.05 + wind / 60;
  let damp = (R.damp || 0) + (mm + thaw) * SOAK * keep * (1 - 0.5 * (R.damp || 0));
  damp = clamp(damp * Math.exp((-h * dry) / DRY_H));
  // what he put there does not stay for ever: mud washes, leaves and loose grass blow off, a gale takes bark
  const wash = (v, by) => (v ? r3(Math.max(0, v - by)) : v);
  return { ...R, damp: r3(damp), clay: wash(R.clay, mm * 0.0004), mud: wash(R.mud, mm * (R.temper ? 0.001 : 0.004)), leaves: wash(R.leaves, wind * h * 0.0006), reeds: wash(R.reeds, h * 0.0002), bark: wash(R.bark, wind > 40 ? h * 0.01 : 0) };
}

const SEEN = [null,
  ['saw a dark patch in the earth over his bed', 'It is darker than the rest, and cold to touch, and it smells of wet soil.'],
  ['water began to drip through the roof of his home', 'A drop, a long wait, another drop. It lands at the back, where he sleeps.'],
  ['saw that the roof of his home had begun to sag', 'The wet earth at the back hangs lower than it did, and crumbs of it have come down on the floor.']];
export function roofStep(sim, m, now) {
  const was = m.roof, snow = (m.snow && m.snow.deep) || 0;
  if (!was) return { ...m, roof: { damp: 0, at: now, snow, seen: 0 } };
  const h = Math.min(6, (now - was.at) / H); if (h <= 0) return m;
  let R = { ...soak(was, m.weather || sim.weather || {}, (was.snow || 0) - snow, h), at: now, snow };
  R.stage = stageOf(R.damp, was.stage || 0);
  const p = life.pose(sim, now), home = life.inHome(p) && !p.sleeping; let events = m.events || [], out = m.out;
  // what drips comes down on what lies at the back, and soft things there do not dry while it does
  if (R.stage >= 2 && (out || []).some((o) => whereIn(o) === 'bed' && isSoft(o) && wetOf(o) < 60)) out = out.map((o) => (whereIn(o) === 'bed' && isSoft(o) ? { ...o, wet: Math.min(60, Math.round((wetOf(o) + 40 * h) * 10) / 10) } : o));
  // he notices when he is in there, and it has changed since he last saw it
  if (home && R.stage !== (was.seen || 0)) {
    const tell = (label, text) => { events = [...events, { t: now, kind: 'found', label, text }].slice(-KEEP); };
    if (R.stage > (was.seen || 0)) tell(...SEEN[R.stage]);
    else if (R.stage === 0) tell('the roof of his home was dry again', null);
    else if (R.stage === 1 && was.seen >= 2) tell('the dripping in his home had stopped', 'The patch is still there, but nothing comes off it.');
    R.seen = R.stage;
  }
  const o = { ...m, roof: R, events, ...(out ? { out } : {}) }; if (!R.mended) return o;
  // what he did to it, and how it was before and is now, put side by side once. Dry days mend a roof as well, so what fell on it in between is told with it
  const falls = ['rain', 'drizzle', 'storm'].includes((m.weather || sim.weather || {}).kind) ? Math.min(6, Number((m.weather || sim.weather).rainMm) || 0) * h : 0, M = { ...R.mended, mm: r3((R.mended.mm || 0) + falls) };
  if (!home || now - M.at < H || (M.mm < 4 && R.stage === M.was)) return { ...o, roof: { ...R, mended: M } };
  const { mended, ...rest } = R; return learn({ ...o, roof: rest }, now, `The roof of his home, since he worked on it. Before: ${HOW[M.was]}. Now: ${HOW[R.stage]}. ${M.mm >= 4 ? 'It has rained a good deal in between' : M.mm > 0.3 ? 'It has rained a little in between' : 'There has been no rain in between'}.`);
}
const HOW = ['dry', 'a dark wet patch in it', 'water coming through and dripping', 'sagging, with water coming through'];

// ---------- what he sees, hears and feels ----------
// Interior lining only works while it is dry, and cannot be made out of an unlimited supply.
export const liningWarmth = m => Math.min(3, Math.max(0, (m.roof?.lining || 0) * (1 - (m.roof?.damp || 0))));
export function lineWall(m, req, items, here, now) {
  const said = String(req.intent || '');
  if (!life.inHome(here) || life.inMouth(here) || !/\b(?:line|lining|pad|insulat\w*|pack)\b/i.test(said) || !/\b(?:interior|inside|inner|back)\s+(?:earth\s+)?walls?\b|\bwalls?\s+(?:of|in)\s+(?:the |my )?burrow\b/i.test(said) || /\b(?:not|never|if|might)\b/i.test(said)) return null;
  const R = {...(m.roof || {damp:0, at:now, snow:m.snow?.deep||0, seen:0})};
  const material = items.find(i => isSoft(i) && !i.wearing && !i.dear && !i.sewn && wetOf(i)<45);
  if (!material) return {used:[],made:[],edit:{},got:false,fact:'Nothing dry and soft in his hands would stay packed against the earth.'};
  if ((R.lining||0)>=3) return {used:[],made:[],edit:{},got:false,fact:'The wall was lined already. The rest would not hold there.'};
  R.lining = r3(Math.min(3,(R.lining||0)+bulkOf(material)*(isFur(material)?1.2:.65)));
  return {used:[material.id],made:[],edit:{},roof:R,got:true,fact:'He pressed the dry soft material into the inside wall, until it held. The earth no longer met his back there.'};
}
export const roofChill = (m) => [0, 0.5, 1.5, 2.2][(m.roof && m.roof.stage) || 0];
const laid = (R) => [R.clay > 0.05 && 'clay pressed over the top', R.mud > 0.05 && 'mud pressed over the top', R.reeds > 0.05 && 'reeds laid over the top', R.bark > 0.05 && 'slabs of bark laid over the top', R.leaves > 0.05 && 'leaves and grass spread over the top', R.prop && 'a stick stood under the back of the roof'].filter(Boolean);
export function roofWords(m) {
  const R = m.roof; if (!R) return ''; const s = R.stage || 0, on = laid(R);
  const now = s === 3 ? 'The roof at the back hangs low, dark and heavy with water, and drops come off it one after another.' : s === 2 ? 'Water comes through the roof at the back and drips where you sleep.' : s === 1 ? 'There is a dark wet patch in the roof at the back, over where you sleep.' : '';
  return [now, s === 3 && R.prop ? 'The stick under it holds it from coming lower.' : '', on.length ? `You have ${on.join(', ')}.` : '', R.lining > 0 ? 'There is soft material packed against the inside wall.' : ''].filter(Boolean).join(' ');
}
export function roofLines(sim, m, now) {
  const p = life.pose(sim, now); if (p.sleeping || !life.inHome(p)) return []; const words = roofWords(m); return words ? [words] : [];
}

// ---------- what his hands can do about it ----------
const ROOF = /\b(roof|ceiling|overhead|over my head|leak\w*|drip\w*|sag\w*|damp patch|wet patch|top of (?:the |my )?(?:burrow|home|mound))\b/i;
const DO = /\b(put|press|push|pack|plug|plaster|daub|smear|spread|cover|lay|laying|set|stand|wedge|prop\w*|shore|hold|patch|mend|fix|stop|seal|line|pile|heap|thatch)\w*/i;
const PLACE = /\b(?:wet|damp|dark|soft|sagging|dripping|leaky|cold)(?:,? (?:wet|damp|dark|soft))? patch(?:es)?\b/gi; // the patch he sees is no patching: to poke at it or feel it is to look into it
const NOTMINE = /\b(hut|shelter|lean-?to|workshop|cafe|nest|quill)\b/i;
export const wants = (req, targets = []) => { const t = `${(req && req.intent) || ''} ${((req && req.on) || []).join(' ')}`; return ROOF.test(t) && DO.test(t.replace(PLACE, 'place')) && !NOTMINE.test(t) && !targets.some((x) => x.type === 'made' || x.type === 'fire'); };
const isStick = (i) => kindOf(i.name).id === 'wood' && /\b(sticks?|branch\w*|poles?|post|stake|log)\b/i.test(i.name || '') && !/\b(bow|shavings|drill|peg)\b/i.test(i.name || '');
const what = (i) => (isStick(i) && !/\bbark$/i.test(i.name || '') ? 'prop' : /\b(?:sticks?|branch\w*|poles?) with\b/i.test(i.name || '') && isStick(i) ? 'prop' : i.sheaf || (/\b(reeds?|rush\w*|straw|sedge)\b/i.test(i.name) && /\bbundles?\b/i.test(i.name)) ? 'reeds' : kindOf(i.name).id === 'clay' && !i.fired ? 'clay' : kindOf(i.name).id === 'mud' && !i.fired ? 'mud' : kindOf(i.name).id === 'bark' || /\bslabs? of bark\b|\bbark$/i.test(i.name) ? 'bark' : /\b(leaf|leaves|grass\w*|moss|reeds?|rush\w*|straw|hay|bracken|ferns?)\b/i.test(i.name) && !/\b(mat|basket|cord|rope)\b/i.test(i.name) ? 'leaves' : isStick(i) ? 'prop' : null);
export function work(m, sim, req, items, targets, here, now) {
  if (!wants(req, targets)) return null; const B = life.PLACES.burrow; if (Math.hypot(here.x - B.x, here.z - B.z) > 4.5) return null;
  const use = items.map((i) => [what(i), i]).filter(([k]) => k); if (!use.length) return null;
  const R = { ...(m.roof || { damp: 0, at: now, snow: 0, seen: 0 }) }, used = [], edit = {}, said = [];
  for (const [k, i] of use) {
    if (k === 'prop') { if (R.prop) continue; R.prop = 1; used.push(i.id); said.push((R.stage || 0) >= 3 ? 'He stood the stick on the floor and worked its top end up under the sag, and leaned on it until it bit. The earth stopped where it was. The drops still come.' : 'He stood the stick on the floor under the back of the roof and wedged it tight. It holds, though there is nothing much for it to hold just now.'); continue; }
    if (covered(R) >= 0.98) { said.push('He went over the top looking for a place for it, and there was none left bare.'); break; }
    if (k === 'clay' || k === 'mud') {
      const n = Math.max(1, Math.round((k === 'clay' ? i.left : i.lumps) || (k === 'clay' ? 2 : 1))), dry = wetOf(i) < 34;
      if (dry) { said.push(`It was dry and hard, and broke into bits that rolled off the turf.`); continue; }
      const take = Math.min(n, 3); R[k] = r3(Math.min(1, (R[k] || 0) + take * (k === 'clay' ? 0.3 : 0.22))); if (k === 'mud' && i.temper) R.temper = 1;
      if (take >= n) used.push(i.id); else edit[i.id] = k === 'clay' ? { left: n - take } : { lumps: n - take };
      said.push(`He climbed up over the back of the mound, parted the grass and pressed the ${k} down into the turf with the heels of his hands, smoothing each edge into the next.`); continue;
    }
    if (k === 'reeds') { const n = i.sheaf || 1, take = Math.min(n, 4); R.reeds = r3(Math.min(1, (R.reeds || 0) + take * 0.25)); if (take >= n) used.push(i.id); else edit[i.id] = { sheaf: n - take }; said.push('He laid the bundles over the back of the mound, lowest first, each one lapping the heads of the one below, and pushed their tied ends into the turf.'); continue; }
    if (k === 'bark') { R.bark = r3(Math.min(1, (R.bark || 0) + 0.3)); used.push(i.id); said.push('He laid the bark over the back of the mound with its curve down the slope, and trod the top edge into the turf.'); continue; }
    R.leaves = r3(Math.min(0.3, (R.leaves || 0) + 0.12)); used.push(i.id); said.push('He spread it over the back of the mound and patted it flat. Some of it slid. Some of it stayed.');
  }
  if (!said.length) return null;
  if (used.length || Object.keys(edit).length) R.mended = { at: now, was: R.mended ? R.mended.was : R.stage || 0, mm: 0 };
  return { used, edit, made: [], roof: R, fact: [...new Set(said)].join(' '), sure: true };
}
// what the page is given
export const roofView = (m) => { const R = m.roof; return R && (R.stage || laid(R).length) ? { stage: R.stage || 0, damp: R.damp, clay: R.clay || 0, mud: R.mud || 0, reeds: R.reeds || 0, bark: R.bark || 0, leaves: R.leaves || 0, prop: R.prop ? 1 : 0 } : null; };
