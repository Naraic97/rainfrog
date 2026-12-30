// Tiny 3D models for the objects on the workbench. The always-on part asks the model to design each object out of a few simple
// shapes (data only, never code); this file makes sure the description is safe and turns it into something the page can draw.
// The frog cannot change this file.
import { handPart, blockPart, bodyOf, dryWall, isDryWall, byName, drawAnyway, ropeThing, ropeOk } from './handmade.js?v=20261221zzzzzzzzzzzzt';
import { roundBox } from './found.js?v=20261221zzzzzzzzzzzzt';
import { buildPot, cleanPot } from './pots.js?v=20261221zzzzzzzzzzzzt';
import { buildBit, cleanBit } from './bits.js?v=20261221zzzzzzzzzzzzt';
export const SHAPES = ['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'frustum', 'dome', 'wrap', 'sheet', 'chip', 'bent', 'bowl', 'plait'];
export const MAX_PARTS = 32;
export const MODEL_VERSION = 3;
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const vec = (v, lo, hi, d) => [0, 1, 2].map((i) => num(Array.isArray(v) ? v[i] : undefined, lo, hi, d[i]));

// ---------- what things are made of ----------
// Everything he makes is built from named materials, each with its own colour, so a made thing can only look like what he really has.
export const MATERIALS = {
  sticks: { label: 'sticks and twigs', color: '#7a5a3a', hint: 'thin: posts, rails, frames and legs no thicker than 0.12' },
  planks: { label: 'cut planks', color: '#a9743f', hint: 'boards and beams, cut with a knife or saw' },
  reeds: { label: 'reeds and grass', color: '#c9a85a', hint: 'thatch, mats, baskets, bundles' },
  clay: { label: 'soft clay', color: '#b5714a', hint: 'pots, bowls, bricks, lumps, shaped by hand' },
  firedclay: { label: 'fired clay', color: '#9b5b4a', hint: 'hard pots and tiles, only after a kiln' },
  mud: { label: 'dried mud', color: '#6b4f3a', hint: 'walls, floors, plaster' },
  stone: { label: 'stones', color: '#8f8f86', hint: 'heavy and solid: footings, cairns, hearths, weights' },
  leaves: { label: 'leaves and moss', color: '#5c8a47', hint: 'soft cover, bedding, a living roof' },
  rawhide: { label: 'dried rawhide', color: '#cdb890', hint: 'a hide scraped, stretched and dried: drum heads and stiff lashings; pale and hard, and it spoils if it gets wet' },
  leather: { label: 'leather', color: '#8a5a3a', hint: 'skins stretched or stitched' },
  cord: { label: 'cord and string', color: '#d8c9a0', hint: 'thin ties, strings, bindings' },
  metal: { label: 'metal', color: '#9aa3ab', metal: 0.9, hint: 'worked metal, only with a forge' },
  glass: { label: 'glass', color: '#9fd3e6', hint: 'clear panes and lenses' },
  bark: { label: 'bark', color: '#b8a892', hint: 'thin bendy sheets: cups, boxes, roof tiles' },
  bone: { label: 'bone', color: '#e4dcc6', hint: 'small hard pieces: needles, hooks, toggles, beads' },
  feather: { label: 'feathers', color: '#a7a298', hint: 'light trimmings and soft filling' },
  cloth: { label: 'woven cloth', color: '#cbbd98', hint: 'thin soft sheets, hung, wrapped or spread' },
  paper: { label: 'reed sheets', color: '#dccb95', hint: 'thin pale flat sheets that take a mark' },
  resin: { label: 'resin and pitch', color: '#a8691f', hint: 'small dark sticky joins and seals' },
  charcoal: { label: 'charcoal', color: '#26221f', hint: 'black marks and dark lumps' },
  ochre: { label: 'red ochre', color: '#9c4a2c', hint: 'red colour on other things' },
  lime: { label: 'lime plaster', color: '#e9e5da', hint: 'smooth white coats on walls and floors' },
  plastic: { label: 'plastic', color: '#d9573f', hint: 'smooth and shiny, any colour' },
  rubber: { label: 'rubber', color: '#3a3a3c', hint: 'dull and springy, any colour' },
  food: { label: 'something to eat', color: '#c08a4a', hint: 'bread, cake, fruit, cheese, any colour' },
  light: { label: 'a lit flame', color: '#ffd98a', glow: true, hint: 'only a small flame in a lantern or lamp' },
};
export const BASE_MATERIALS = ['sticks', 'reeds', 'clay', 'mud', 'stone', 'leaves'];
const FALLBACK = { planks: 'sticks', firedclay: 'clay', rawhide: 'reeds', leather: 'reeds', cord: 'reeds', metal: 'stone', glass: 'clay', light: 'clay', bark: 'reeds', bone: 'stone', feather: 'leaves', cloth: 'reeds', paper: 'reeds', resin: 'clay', charcoal: 'mud', ochre: 'clay', lime: 'clay', plastic: 'clay', rubber: 'resin', food: 'clay' };
const shade = (hex, i) => {
  const k = 1 + (((i * 37) % 13) - 6) / 100; // a little natural variety, the same every time
  return '#' + [1, 3, 5].map((a) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(a, a + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
};
// every part made of one of the materials he has: its colour, shine and glow come from the material, not from the model's guess
// a part that was not given a material takes the one whose colour it is closest to (never plain grey stone by default)
const rgbOf = (hex) => (/^#[0-9a-f]{6}$/i.test(hex || '') ? [1, 3, 5].map((a) => parseInt(hex.slice(a, a + 2), 16)) : null);
export function nearestMat(color, ok) {
  const c = rgbOf(color);
  if (!c) return ok.includes('clay') ? 'clay' : ok[0];
  let best = ok[0], bd = Infinity;
  for (const k of ok) { const m = rgbOf(MATERIALS[k].color); const d = m ? (m[0] - c[0]) ** 2 + (m[1] - c[1]) ** 2 + (m[2] - c[2]) ** 2 : Infinity; if (d < bd) { bd = d; best = k; } }
  return best;
}
export function applyMaterials(parts, allowed) {
  const ok = (allowed || []).filter((k) => MATERIALS[k]);
  if (!ok.length) return parts;
  return parts.map((p, i) => {
    let mat = MATERIALS[p.mat] ? p.mat : nearestMat(p.color, ok);
    for (let n = 0; n < 3 && !ok.includes(mat); n++) mat = FALLBACK[mat] || 'stone';
    if (!ok.includes(mat)) mat = ok[0];
    const d = MATERIALS[mat];
    return { ...p, mat, color: shade(d.color, i), metal: d.metal || 0, glow: !!d.glow };
  });
}
// the rules for what somebody has given him or he has come across: it can be anything at all, from anywhere, so every material is there, and each part says which it is and what colour
export const GIVEN_MATERIALS = Object.keys(MATERIALS).filter((k) => !['ochre', 'lime', 'light', 'flesh'].includes(k));
export function givenRules() {
  return [
    `Give every part a "mat" as well as its color: exactly one of ${GIVEN_MATERIALS.join(', ')}. The mat decides how its surface looks (glass can be seen through, metal shines, cloth is soft, wood has grain: use planks for smooth wood and sticks for rough), and the color is the real color of that part.`,
    'It may be anything: something from a shop, a toy, food, a tool, a thing with a made-up name. Draw what the words most plainly mean, as people would picture it at once. If you do not know the word, draw the everyday thing it is most like. If the real one is far too big to pick up (a car, a house, a whale, the moon), draw a neat little toy of it. If it is something that cannot be seen (a song, a hug, good luck), draw a small folded card with one simple shape on its front. If there are several things in it, draw each once, close together, touching. Never draw words or letters.',
    'All his things look as if one careful person had made the models: one clear main body, rounded and a little chunky, 5 to 16 parts, three or four colours that go together and are never glaring, every part sunk a little into the one it is fixed to. The front faces +z.',
    'A raw lump, a stone, a nugget or a piece of ore is ONE big uneven body that fills most of the space, and never a cluster of balls. A crust or a skin on it is one or two wide low pieces lying close on one side of that body and sunk nearly all the way into it, and where it is broken the flat faces are set close against the body.',
    'Example, a rubber duck: {"look":"a fat round body with a round head on its front half, wider than tall","parts":[{"is":"body","shape":"sphere","size":[0.72,0.44,0.52],"oval":true,"pos":[0,0.22,0],"color":"#e8c23a","mat":"rubber"},{"is":"tail","shape":"cone","size":[0.2,0.24,0.2],"pos":[-0.35,0.34,0],"rot":[0,0,0.9],"color":"#e8c23a","mat":"rubber"},{"is":"head","shape":"sphere","size":[0.36,0.36,0.36],"pos":[0.19,0.55,0],"color":"#e8c23a","mat":"rubber"},{"is":"beak","shape":"sphere","size":[0.18,0.06,0.16],"oval":true,"pos":[0.39,0.52,0],"color":"#d9772c","mat":"rubber"},{"is":"left eye","shape":"sphere","size":[0.05,0.05,0.05],"pos":[0.3,0.61,0.12],"color":"#2a2a2a","mat":"plastic"},{"is":"right eye","shape":"sphere","size":[0.05,0.05,0.05],"pos":[0.3,0.61,-0.12],"color":"#2a2a2a","mat":"plastic"}]}',
  ].join('\n');
}
// the rules added to a design brief when he made the thing himself
export function materialRules(allowed) {
  const ok = (allowed || []).filter((k) => MATERIALS[k]);
  return [
    'THE WORLD HE LIVES IN (these rules matter more than anything above, and where they disagree these win):',
    'He is a small frog on an island with no shop. He can only make things from the materials he really has. Give every part a "mat" with exactly one of these names, and do not set colours, because the colour comes from the material:',
    ...ok.map((k) => `- ${k}: ${MATERIALS[k].label}, ${MATERIALS[k].hint}`),
    'Nothing is made of anything else: no paint, no plastic, no steel unless it is on the list. If the thing is usually made of something he does not have, make the nearest honest version out of what he does have (a clay pot instead of a metal one, a stick frame instead of a plank door).',
    'Each material is already drawn the way it really looks when it has been worked by hand: stones are worn and uneven, sticks bend and taper and show their pale cut ends, clay is thick and a little lopsided, reeds are laid in bundles, leaves are heaps of leaves. So give the plain shapes of the thing and never add bits to suggest texture. Leave seg at 0: nothing made by hand has corners like a coin or a slice of cake. A pot, bowl, cup, dish or basin is ONE frustum, narrower at the foot, and it comes out hollow with a thick rim by itself: do not put a lid, a disc or anything else across its opening.',
    'Real-world rules: gravity works. Every part must touch the ground or touch another part that is held up, so nothing floats and nothing hangs in mid air. Roofs sit on walls, walls on a floor or footing, a heavy part sits on something wide enough to hold it. Joints overlap a little so they really connect. Stay simple and sturdy, built the way one small frog could build it by hand.',
  ].join('\n');
}

// ---------- physics: nothing floats ----------
// Each part is boxed in (turned the way it is turned); parts that touch are held together; a group that is not held up either is
// nudged to the thing it nearly touches, or falls until it lands. Run on every model, so old and new ones are the same.
export function rotation(rot) {
  const [a, b, c] = rot; const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  return [[cb * cc, -cb * sc, sb], [ca * sc + cc * sa * sb, ca * cc - sa * sb * sc, -cb * sa], [sa * sc - ca * cc * sb, cc * sa + ca * sb * sc, ca * cb]];
}
function boxOf(p) {
  const [x, y, z] = p.size;
  let h, c = [0, 0, 0];
  if (['box', 'sheet', 'chip', 'bent'].includes(p.shape)) h = [x / 2, y / 2, z / 2];
  else if (p.shape === 'sphere') h = p.oval ? [x / 2, y / 2, z / 2] : [x / 2, x / 2, x / 2];
  else if (p.shape === 'dome') { h = [x / 2, y / 2, x / 2]; c = [0, y / 2, 0]; }
  else if (p.shape === 'torus') { const t = Math.max(0.01, y / 5); h = [x / 2 + t, x / 2 + t, t]; }
  else { const r = Math.max(x, z) / 2; h = [r, y / 2, r]; }
  const R = rotation(p.rot || [0, 0, 0]);
  const min = [], max = [];
  for (let i = 0; i < 3; i++) {
    const centre = p.pos[i] + R[i][0] * c[0] + R[i][1] * c[1] + R[i][2] * c[2];
    const half = Math.abs(R[i][0]) * h[0] + Math.abs(R[i][1]) * h[1] + Math.abs(R[i][2]) * h[2];
    min.push(centre - half); max.push(centre + half);
  }
  return { min, max };
}
const gapOf = (a, b) => [0, 1, 2].map((i) => Math.max(a.min[i] - b.max[i], b.min[i] - a.max[i]));
// A ring is drawn standing on its edge unless it is turned. One that is meant to go round the body (a rim, a band, a lashing) and was left standing
// is laid flat round it; and a beater or a loose stick beside a drum lies on the ground, not in the air. Then everything comes down to where it rests.
const HANDLED = /\b(basket|bucket|pail|kettle|bag|creel|handle\w*|mirror|hoop|wheel|loop|ring)\b/i, STRUCK = /\b(drum|tabor|tom-?tom|bodhran|darbuka|udu|djembe|bongos?|gong)\b/i;
export function mendParts(parts, name = '') {
  if (!Array.isArray(parts) || parts.length < 3) return parts;
  const up = (p) => Math.abs((p.rot || [0])[0]) < 0.2 && Math.abs((p.rot || [0, 0, 0])[2]) < 0.2;
  const bodies = parts.filter((p) => ['cylinder', 'frustum'].includes(p.shape) && up(p) && Math.max(p.size[0], p.size[2]) > 0.25 && p.size[1] > 0.12).sort((a, b) => b.size[0] * b.size[0] * b.size[1] - a.size[0] * a.size[0] * a.size[1]), B = bodies[0];
  if (!B) return parts;
  const wide = Math.max(B.size[0], B.size[2]); let hit = false;
  const flat = HANDLED.test(name) ? parts : parts.map((p) => { const ex = p.pos[0] - B.pos[0], ez = p.pos[2] - B.pos[2]; if (p.shape === 'torus' && !up(p) && p.size[0] < wide * 0.6 && Math.hypot(ex, ez) > wide * 0.36 && Math.abs(Math.abs(p.rot[0]) - Math.PI / 2) < 0.2) { hit = true; const d = Math.hypot(ex, ez), at = Math.max(0, Math.min(1, (p.pos[1] - B.pos[1]) / B.size[1] + 0.5)), wall = (B.shape === 'frustum' ? B.size[0] + (B.size[2] - B.size[0]) * at : wide) / 2, far = Math.max(d, wall + p.size[0] * 0.42); return { ...p, pos: [B.pos[0] + (ex / d) * far, p.pos[1], B.pos[2] + (ez / d) * far], rot: [0, -Math.atan2(ez, ex), 0] }; } // an ear on the side of a pot stands out from it, on its edge
    if (p.shape !== 'torus' || !up(p) || p.size[0] < wide * 0.75 || p.size[0] > wide * 1.45 || Math.hypot(p.pos[0] - B.pos[0], p.pos[2] - B.pos[2]) > wide * 0.2) return p; hit = true; return { ...p, rot: [Math.PI / 2, 0, 0] }; });
  if (!STRUCK.test(name)) {
    if (!hit) return parts; const l = settleParts(flat), ears = l.filter((p, i) => p.shape === 'torus' && flat[i] !== parts[i] && p.size[0] < wide * 0.6 && Math.hypot(p.pos[0] - B.pos[0], p.pos[2] - B.pos[2]) > wide * 0.3);
    // the little thumb-rest on an ear sits on top of it
    return l.map((p, i) => { if (!['sphere', 'dome', 'box'].includes(p.shape) || p.size[0] > 0.2) return p; const was = parts[i], e = ears.find((q) => { const w = parts[l.indexOf(q)]; return Math.hypot(was.pos[0] - w.pos[0], was.pos[2] - w.pos[2]) < 0.16 && was.pos[1] > w.pos[1]; }); return e ? { ...p, pos: [e.pos[0], e.pos[1] + e.size[0] / 2 + p.size[1] * 0.3, e.pos[2]] } : p; });
  }
  // the drum itself is put on the ground first, and then what is loose is laid beside it
  const lying = (p) => ['cylinder', 'capsule'].includes(p.shape) && p.size[1] > wide * 0.42 && p.size[0] < 0.12 && (Math.abs(Math.abs((p.rot || [0, 0, 0])[2]) - Math.PI / 2) < 0.35 || Math.abs(Math.abs((p.rot || [0])[0]) - Math.PI / 2) < 0.35);
  const beater = flat.filter((p) => lying(p) && p.pos[1] + p.size[0] < Math.max(...flat.filter((q) => !lying(q)).map((q) => boxOf(q).max[1])) - 0.08), S = beater[0]; if (!S && !hit) return parts;
  const knob = (p) => S && p.shape === 'sphere' && p.size[0] < 0.2 && Math.hypot(p.pos[0] - S.pos[0], p.pos[1] - S.pos[1], p.pos[2] - S.pos[2]) < S.size[1] * 0.75, loose = (p) => beater.includes(p) || knob(p);
  const drum = settleParts(flat.filter((p) => !loose(p))), out = [...drum]; if (!S) return out;
  // lying a little way off, slantwise, its knob on its end
  const r = wide / 2, a = 0.55, len = S.size[1], cx = B.pos[0] + 0.1, cz = B.pos[2] + r + len * 0.18 + 0.12, k = flat.find((p) => knob(p)), kr = k ? k.size[0] / 2 : 0, tilt = k ? Math.asin(Math.max(0, Math.min(0.4, (kr - S.size[0] / 2) / len))) : 0;
  out.push({ ...S, pos: [cx, S.size[0] / 2 + (k ? Math.sin(tilt) * len / 2 : 0), cz], rot: [0, a, Math.PI / 2 + tilt] });
  if (k) out.push({ ...k, pos: [cx + Math.cos(a) * len / 2, kr, cz - Math.sin(a) * len / 2] });
  return out;
}
export function settleParts(parts, tol = 0.03, snap = 0.14) {
  if (!Array.isArray(parts) || !parts.length) return parts;
  const P = parts.map((p) => ({ ...p, pos: [...p.pos] }));
  let B = P.map(boxOf);
  const low = Math.min(...B.map((b) => b.min[1]));
  if (low < -tol) { for (const p of P) p.pos[1] -= low; B = P.map(boxOf); }
  for (let it = 0; it < P.length * 3 + 5; it++) {
    const root = P.map((_, i) => i);
    const find = (i) => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i]; } return i; };
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (gapOf(B[i], B[j]).every((g) => g <= tol)) root[find(i)] = find(j);
    const comps = new Map();
    P.forEach((_, i) => { const r = find(i); if (!comps.has(r)) comps.set(r, []); comps.get(r).push(i); });
    const floating = [...comps.values()].filter((c) => !c.some((i) => B[i].min[1] <= tol));
    if (!floating.length) break;
    floating.sort((a, b) => Math.min(...a.map((i) => B[i].min[1])) - Math.min(...b.map((i) => B[i].min[1])));
    const C = floating[0], inC = new Set(C);
    let best = null;
    for (const i of C) for (let j = 0; j < P.length; j++) {
      if (inC.has(j)) continue;
      const g = gapOf(B[i], B[j]).map((v) => Math.max(0, v)), d = Math.hypot(...g);
      if (!best || d < best.d) best = { i, j, d };
    }
    let move = [0, 0, 0];
    if (best && best.d <= snap) {
      for (let k = 0; k < 3; k++) {
        const a = B[best.i], b = B[best.j];
        if (a.min[k] > b.max[k]) move[k] = -(a.min[k] - b.max[k]) - 0.005;
        else if (b.min[k] > a.max[k]) move[k] = b.min[k] - a.max[k] + 0.005;
      }
    } else {
      let drop = Math.min(...C.map((i) => B[i].min[1]));
      for (const i of C) for (let j = 0; j < P.length; j++) {
        if (inC.has(j)) continue;
        const a = B[i], b = B[j];
        const over = a.min[0] < b.max[0] - 0.005 && a.max[0] > b.min[0] + 0.005 && a.min[2] < b.max[2] - 0.005 && a.max[2] > b.min[2] + 0.005;
        if (over && b.max[1] <= a.min[1] + tol) drop = Math.min(drop, Math.max(0, a.min[1] - b.max[1]));
      }
      move = [0, -Math.max(0, drop) - 0.004, 0];
    }
    if (!move.some((v) => Math.abs(v) > 1e-6)) break;
    for (const i of C) { for (let k = 0; k < 3; k++) P[i].pos[k] += move[k]; B[i] = boxOf(P[i]); }
  }
  return P.map((p) => ({ ...p, pos: p.pos.map((v) => Math.round(v * 1000) / 1000) }));
}

// whatever came back from the model, made safe. Returns null when there is nothing usable.
function cleanWith(json, lim, allowed) {
  const parts = json && Array.isArray(json.parts) ? json.parts : [];
  let out = [];
  for (const p of parts.slice(0, lim.max)) {
    if (!p || !SHAPES.includes(p.shape)) continue;
    const pos = vec(p.pos, -lim.xz, lim.xz, [0, 0, 0]);
    pos[1] = num(Array.isArray(p.pos) ? p.pos[1] : undefined, lim.ylo, lim.yhi, 0);
    out.push({
      shape: p.shape,
      size: vec(p.size, 0.02, lim.size, [0.3, 0.3, 0.3]),
      pos,
      rot: vec(p.rot, -Math.PI, Math.PI, [0, 0, 0]),
      color: typeof p.color === 'string' && /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#8f8f86',
      metal: num(p.metal, 0, 1, 0.1),
      glow: p.glow === true, ...(p.liq ? { liq: num(p.liq, 0, 1, 0.5) } : {}),
      seg: Math.round(num(p.seg, 3, 24, 0)) || 0, ...(p.oval === true && p.shape === 'sphere' ? { oval: true } : {}), // oval: a round that is flatter one way than another
      ...(lim.is && typeof p.is === 'string' ? { is: p.is.slice(0, 30) } : {}),
      ...(typeof p.mat === 'string' && MATERIALS[p.mat] ? { mat: p.mat } : {}),
    });
  }
  if (allowed) out = applyMaterials(out, allowed);
  if (out.length && lim.settle) out = settleParts(out);
  return out.length ? { v: MODEL_VERSION, ...(json.since ? { since: 1 } : {}), ...(json.open === true ? { open: true } : {}), ...(json.wide > 0 ? { wide: num(json.wide, 0.12, 1.4, 0.62) } : {}), parts: out } : null;
}
// a thing that is used up a little at a time says how big it still is (worker/src/flint.js): 1 is a whole one. The size it is shown at goes by that
const bigOf = (m) => (m && Number.isFinite(m.big) ? Math.max(0.05, Math.min(1, m.big)) : null), shownAt = (m) => (bigOf(m) === null ? 1 : bigOf(m) ** 0.75);
export const cleanModel = (json, allowed) => { const m = cleanAny(json, allowed), big = bigOf(json); return big === null ? m : { ...(m || { v: MODEL_VERSION, parts: [] }), big, ...(Number.isFinite(json.n) ? { n: json.n } : {}) }; };
const cleanAny = (json, allowed) => json && json.rope ? { v: MODEL_VERSION, rope: ropeOk(json.rope), parts: [] } : json && json.pot && cleanPot(json.pot) ? { v: MODEL_VERSION, pot: cleanPot(json.pot), parts: [] } : json && json.bit && cleanBit(json.bit) ? { v: MODEL_VERSION, bit: cleanBit(json.bit), parts: [] } : cleanWith(json, { max: MAX_PARTS, xz: 1.5, ylo: -1.5, yhi: 1.5, size: 2, settle: true }, allowed);
// a little building is bigger than an object: about 2.4 across and 2.4 tall, made at real size, grown a few parts at a time
export const MAX_BUILD_PARTS = 40;
export const cleanBuilding = (json) => cleanWith(json, { max: MAX_BUILD_PARTS, xz: 1.6, ylo: 0, yhi: 3.2, size: 3, settle: true });

// the first JSON object in a reply
function jsonIn(text) {
  const t = String(text || '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
}
export function modelFromText(text, allowed, is = false) { return is ? cleanWith(jsonIn(text), { max: MAX_PARTS, xz: 1.5, ylo: -1.5, yhi: 1.5, size: 2, is: true }, allowed) : cleanModel(jsonIn(text), allowed); }
// the few new parts the model proposes for a building (the earlier parts are never touched)
export function buildingPartsFromText(text, room = MAX_BUILD_PARTS, allowed) {
  const m = cleanWith(jsonIn(text), { max: MAX_BUILD_PARTS, xz: 1.6, ylo: 0, yhi: 3.2, size: 3 }, allowed);
  return m ? m.parts.slice(0, Math.max(0, Math.min(room, 5))) : null;
}

// something round and straight-sided, with its two rims rubbed a little round
function turnedBar(THREE, r0, r1, h) { const e = Math.min(h * 0.2, r0 * 0.14 + 1e-4, r1 * 0.14 + 1e-4, 0.03), P = [[0, -h / 2]]; for (const [r, s] of [[r0, -1], [r1, 1]]) for (let i = 0; i <= 3; i++) { const a = (s < 0 ? i : 3 - i) / 3 * Math.PI / 2; P.push([r - e + Math.sin(a) * e, s * (h / 2 - e + Math.cos(a) * e)]); } P.push([0, h / 2]); return new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), 32); }
// a group of meshes, shrunk or grown so the whole thing is about `fit` tall, sitting on y = 0
function partsGroup(THREE, model, name = '', laid = false) {
  const g = new THREE.Group(), body = bodyOf(model.parts, model.open ? `${name} pot` : name); // open: hollow, and open at the top
  for (const [i, p0] of model.parts.entries()) {
    const p = { ...p0 };
    let [x, y, z] = p.size;
    if (p.liq && body >= 0) { const B = model.parts[body], fr = B.shape === 'frustum', r1 = (fr ? B.size[2] : B.size[0]) / 2, r0 = B.size[0] / 2, solid = !['clay', 'firedclay', 'mud', 'bark', 'stone'].includes(B.mat), f = solid ? 1.012 : 0.45 + 0.42 * Math.min(1, p.liq), m = new THREE.Mesh(new THREE.CircleGeometry(solid ? r1 * 0.86 : (r0 + (r1 - r0) * f) * 0.93, 32), new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.12, transparent: true, opacity: 0.93 })); m.rotation.x = -Math.PI / 2; m.position.set(B.pos[0], B.pos[1] - B.size[1] / 2 + B.size[1] * f, B.pos[2]); g.add(m); continue; } // what is in it lies inside it, as high as there is of it
    if (body >= 0 && i !== body) { const B = model.parts[body], rim = B.shape === 'frustum' ? B.size[2] : B.size[0], over = Math.hypot(p.pos[0] - B.pos[0], p.pos[2] - B.pos[2]) < rim * 0.18, y1 = B.pos[1] + B.size[1] * (B.shape === 'dome' ? 1 : 0.5), high = Math.abs(p.pos[1] - y1) < B.size[1] * 0.35; if (over && high && p.shape !== 'torus' && y < B.size[1] * 0.3 && x > rim * 0.45 && x < rim * 1.15 && !/\b(lid|cover\w*|full|of water|of \w+)\b/i.test(name)) continue; if (over && high && p.shape === 'torus' && x > rim * 1.12) { p.size = [rim * 1.02, y, rim * 1.02]; [x, y, z] = p.size; } }
    // what is made by hand out of what the island gives is drawn the way that stuff is; the rest keeps its plain shapes. Nothing round has corners
    let hand = null; try { hand = blockPart(THREE, p, i) || handPart(THREE, p, i, { hollow: i === body, laid }); } catch { hand = null; }
    if (hand && hand.length) { const h = hand.length === 1 ? hand[0] : new THREE.Group(); if (hand.length > 1) h.add(...hand); h.position.set(...p.pos); h.rotation.set(...(p.rot || [0, 0, 0])); g.add(h); continue; }
    const seg = p.seg >= 4 && p.seg < 9 && (p.metal || 0) < 0.4 && x > 0.12 ? 22 : p.seg || 22, see = p.mat === 'glass' && !p.glow, gloss = { glass: 0.06, plastic: 0.32, rubber: 0.6, food: 0.7, metal: 0.3 }[p.mat];
    const geo = p.shape === 'box' ? roundBox(THREE, x, y, z)
      : p.shape === 'sphere' ? new THREE.SphereGeometry(x / 2, 28, 20)
      : p.shape === 'cylinder' ? (seg < 9 ? new THREE.CylinderGeometry(x / 2, x / 2, y, seg) : turnedBar(THREE, x / 2, x / 2, y))
      : p.shape === 'cone' ? new THREE.ConeGeometry(x / 2, y, seg < 9 ? seg : 30)
      : p.shape === 'frustum' ? (seg < 9 ? new THREE.CylinderGeometry(z / 2, x / 2, y, seg) : turnedBar(THREE, x / 2, z / 2, y))
      : p.shape === 'dome' ? new THREE.SphereGeometry(x / 2, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2)
      : p.shape === 'torus' ? new THREE.TorusGeometry(x / 2, Math.max(0.01, y / 5), 12, 36)
      : new THREE.CapsuleGeometry(x / 2, Math.max(0.01, y - x), 8, 20);
    const shine = p.mat === 'metal' ? Math.min(0.45, p.metal || 0.45) : p.metal || 0, mat = p.glow ? new THREE.MeshBasicMaterial({ color: p.color }) : new THREE.MeshStandardMaterial({ color: p.color, roughness: gloss ?? 0.75 - (p.metal || 0) * 0.4, metalness: shine, ...(see ? { transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide } : {}) });
    const m = new THREE.Mesh(geo, mat); if (see) m.renderOrder = 2;
    if (p.shape === 'dome') m.scale.y = y / Math.max(0.001, x / 2);
    if (p.oval && p.shape === 'sphere') m.scale.set(1, y / x, z / x); // a flattened or drawn-out round
    m.position.set(...p.pos);
    m.rotation.set(...(p.rot || [0, 0, 0]));
    g.add(m);
  }
  return g;
}
// a building is drawn at its real size, standing on the ground
export function buildStructure(THREE, model, name = '') {
  const g = isDryWall(model.parts, name) ? dryWall(THREE, model.parts) : partsGroup(THREE, model, name, true);
  const wrap = new THREE.Group();
  wrap.add(g);
  return wrap;
}
// a natural thing whose drawing does not say what it is made of: its name does
const BY_NAME = [['clay', /\bclay\b/i], ['stone', /\b(stones?|pebbles?|flint|rock|slate)\b/i], ['leather', /\bleather\b/i], ['rawhide', /\b(raw)?hide\b/i], ['bark', /\bbark\b/i], ['reeds', /\b(reed|grass|straw|basket)\b/i], ['leaves', /\b(leaf|leaves|moss)\b/i], ['bone', /\bbone\b/i]];
function withMats(model, name) { if (!name || model.parts.some((p) => p.mat)) return model; const m = BY_NAME.find(([, re]) => re.test(name)); return m ? { ...model, parts: model.parts.map((p) => ((p.metal || 0) > 0.3 || p.glow || (p.color === '#d8c9a0' && p.shape === 'torus') ? p : { ...p, mat: m[0] })) } : model; }
export function buildModel(THREE, model0, fit = 0.26, name = '') {
  const named = model0 && model0.rope ? ropeThing(THREE, model0.rope) : model0 && model0.pot && cleanPot(model0.pot) ? buildPot(THREE, cleanPot(model0.pot)) : model0 && model0.bit && cleanBit(model0.bit) ? buildBit(THREE, cleanBit(model0.bit), (parts, big) => buildModel(THREE, { parts }, big)) : byName(THREE, name, model0) || (name && !(model0 && model0.parts && model0.parts.length) ? drawAnyway(THREE, name) : null); if (!named && !(model0 && model0.parts)) return null; const model = named ? model0 : withMats(model0, name);
  const parts = named ? null : mendParts(model.parts, name), g = named || partsGroup(THREE, parts === model.parts ? model : { ...model, parts }, name);
  const box = new THREE.Box3().setFromObject(g);
  const size = box.getSize(new THREE.Vector3());
  const k = (fit * shownAt(model0) * (g.userData.share || 1)) / Math.max(size.x, size.y, size.z, 0.001);
  g.scale.setScalar(k);
  g.position.y -= box.min.y * k;
  const wrap = new THREE.Group();
  wrap.add(g);
  if (bigOf(model0) !== null) wrap.userData.whole = fit; // a picture of it is taken from as far off as one of a whole one, so that a small piece looks small
  return wrap;
}

// how the model is asked to design an object (shared, so every object is drawn from the same careful instructions)
export const DESIGN_SYSTEM = [
  'You are a careful 3D modeller. You build a small, charming, instantly recognisable model of ONE object out of simple shapes. Reply with ONE JSON object and nothing else.',
  '{"look":"one sentence, written first: its outline as you would draw it with one line, how wide against how tall, and what holds up what","parts":[{"is":"which part of the object this is, in one to three words","shape":"box|sphere|cylinder|cone|torus|capsule|frustum|dome|bowl|wrap|bent|sheet|chip|plait","size":[x,y,z],"pos":[x,y,z],"rot":[x,y,z],"color":"#rrggbb","metal":0-1,"glow":false,"seg":0}]}',
  'It has to be able to stand there. Work it out as you would with your hands: what rests on the ground, what rests on that, and what holds each part where it is. Every part touches the ground, or touches a part that is held up. The weight of the whole is over what it stands on. A long thin thing with nothing to hold it up lies down. A thing leaning on nothing falls. Loose stones rest with their middles over the stones below. What is joined by tying has a wrap where it is tied, and the two parts cross or touch inside it. Parts do not pass through each other except where they are joined.',
  'Draw ONLY the object itself, as if somebody had picked it up, wiped it and set it on a bare table. No ground or soil under it, no plants, no water or drops, no animals or people, no signs, arrows or pictures, nothing it is used for, nothing it makes one think of, and nothing lying beside it unless the name says there is more than one thing. Seeds are only seeds. A stone is one stone. If the object is simple, use few parts: a plain thing drawn plainly is right. Think about the real object first: its silhouette, its proportions, what sticks out, what is round, what is flat. Get the proportions right before anything else: a drum is as wide as it is tall or wider, a bowl is twice as wide as it is deep, a bench is low and long, legs are at the corners and reach the ground. Parts that belong in a row or a ring are the same size, evenly spaced, and touch. Then build it in layers: the main body, then the details that make it what it is (handle, lid, cap, tip, band, buttons, hands, bristles, strap), then small accents. Use as many parts as the thing really has, up to 32: spend them on the joints, edges, rims, lashings and worn places that somebody would see holding it in their hand, never on repeating the same bit. If a description is given, every feature it mentions must be visible in the model (a cracked compass has a visible crack line, a music box has its winding key hole and lid, a jar of buttons has the buttons inside). Real colours and materials, as the object really is.',
  'Space: the whole object fits in about 1 unit across, y is up, and it rests on the ground at y = 0, so a part of height h that sits on the ground has pos y = h / 2. pos is the CENTRE of each part. rot is in radians.',
  'Shapes: box = [width, height, depth]. sphere = [diameter, diameter, diameter]. cylinder = [diameter, height, diameter], upright along y. cone = [diameter of the base, height, diameter], point up. frustum = [bottom diameter, height, top diameter] (a cup, a lamp shade, a bucket, a tapered tip). dome = [diameter, height, diameter], a half sphere with its flat side down (a lid, a cap, a hill). torus = [outer diameter, tube thickness x5, outer diameter] standing upright on its edge like a coin on its rim (a handle over the top); for a band, a rim or a lashing that goes ROUND a pot or a drum turn it flat with rot [1.5708, 0, 0]. capsule = [diameter, length, diameter], upright, round at both ends. To lay a cylinder, cone or capsule on its side, rotate it by 1.5708 around z (or around x). bowl = [diameter across the top, height, diameter of the foot], a hollow round pot, open at the top, with a thick rim. wrap = [diameter, height, diameter], cord wound tightly round something, upright along y: give it the diameter of what is inside it, and the same position and rotation. bent = [distance between its two ends, how high it rises between them, thickness], a stick bent into an arch, both ends down (turn it over for a handle that hangs). sheet = [width, thickness, depth], a skin, cloth or big leaf lying flat in soft folds. chip = [length, thickness, width], a sharp struck blade of stone lying flat, its point toward +x. plait = [thickness, length, thickness], a twisted cord, upright along y. Use these wherever the real thing has them: never a plain cylinder for a lashing or a plain box for a skin. seg (3 to 24) is how many sides a cylinder, cone or frustum has: seg 6 is a hexagon, seg 4 a square post, 3 a triangle, 0 is smooth.',
  'Colour like the real thing: natural wood #a9743f, dark wood #6b4426, brass #b5893b, steel #9aa3ab, red paint #b4382f, cream #efe6cf, leaf green #4f8a4a, glass #9fd3e6, black #2a2a2a. Use metal near 0.9 for shiny metal and 0 for cloth, wood, clay and paper. glow true only for something that gives off light.',
  'Example, a pencil lying down: {"parts":[{"shape":"cylinder","size":[0.08,0.9,0.08],"pos":[0,0.04,0],"rot":[0,0,1.5708],"color":"#f2c230","seg":6},{"shape":"cone","size":[0.08,0.14,0.08],"pos":[0.52,0.04,0],"rot":[0,0,-1.5708],"color":"#e8c9a0"},{"shape":"cone","size":[0.03,0.05,0.03],"pos":[0.62,0.04,0],"rot":[0,0,-1.5708],"color":"#2a2a2a"},{"shape":"cylinder","size":[0.085,0.09,0.085],"pos":[-0.45,0.04,0],"rot":[0,0,1.5708],"color":"#b9bec4","metal":0.9},{"shape":"cylinder","size":[0.08,0.07,0.08],"pos":[-0.53,0.04,0],"rot":[0,0,1.5708],"color":"#e07a8a"}]}',
  'Example, a pocket watch lying flat: {"parts":[{"shape":"cylinder","size":[0.5,0.1,0.5],"pos":[0,0.05,0],"color":"#c9a24a","metal":0.9},{"shape":"cylinder","size":[0.43,0.02,0.43],"pos":[0,0.105,0],"color":"#f4efe0"},{"shape":"box","size":[0.02,0.01,0.14],"pos":[0,0.12,-0.06],"color":"#2a2a2a"},{"shape":"box","size":[0.015,0.01,0.19],"pos":[0.07,0.12,0.03],"rot":[0,0.7,0],"color":"#2a2a2a"},{"shape":"cylinder","size":[0.07,0.08,0.07],"pos":[0,0.05,-0.29],"rot":[1.5708,0,0],"color":"#c9a24a","metal":0.9},{"shape":"torus","size":[0.2,0.1,0.2],"pos":[0,0.05,-0.4],"rot":[1.5708,0,0],"color":"#c9a24a","metal":0.9}]}',
].join('\n');

// how the model is asked to add to a building (a few parts at a time, in the same coordinates as the parts already there)
export const BUILD_STAGES = 6;
export const BUILD_SYSTEM = [
  'You are a careful 3D modeller helping a small rain frog build a little structure, a few parts at a time. Reply with ONE JSON object and nothing else.',
  '{"parts":[{"shape":"box|sphere|cylinder|cone|torus|capsule|frustum|dome","size":[x,y,z],"pos":[x,y,z],"rot":[x,y,z],"color":"#rrggbb","metal":0-1,"glow":false,"seg":0}]}',
  'You are given what the structure is, how far along it is, and the parts already built. Add ONLY the 2 to 5 NEW parts for this stage. Never repeat or move the existing parts.',
  'Space: the structure stands on the ground at y = 0 and fits in about 2.4 units across (x and z from -1.2 to 1.2) and about 2.4 tall. y is up, pos is the CENTRE of each part, so a part of height h on the ground has pos y = h / 2. Parts rest on or against the parts below them with no gaps. Shapes: box = [width, height, depth]; cylinder = [diameter, height, diameter]; cone = [base diameter, height, diameter]; frustum = [bottom diameter, height, top diameter]; dome = [diameter, height, diameter]. rot is in radians, so [0,0,0.6] leans a plank.',
  'Stages, in order: 1 a floor or footing and its first posts; 2 the frame and the first walls; 3 the rest of the walls, leaving a doorway or an opening; 4 the roof frame; 5 the roof; 6 the details that make it homely (a door, a window with glow true, a step, a lantern, a flower pot). If it is not a house (a bridge, a wall, a tower, a hide), use the same idea: base, frame, body, top, details.',
  'Use the same colours and materials as the parts already there so it looks like one thing, with natural variety (wood #a9743f and #6b4426, stone #9a9a8c, thatch #c9a85a, clay roof #9b5b4a, moss #5c8a47, cream #efe6cf). Keep it simple, sturdy and charming, like a toy.',
].join('\n');
