// Drums. A hollow shell is one thing and a skin drawn tight over it is another, and having the hide is not the same as having done it. What he sets down
// as a drum is a shell, open at the top, until he has really got a skin to go over one and stay: worked out with his own hands, on that shell.
// Nothing here is told to him. A drum somebody gave him, ready made, is what it is.
import { kindOf, wetOf } from './weathering.js';
import { honest } from './spend.js';
export const DRUM = /\b(drum|tabor|tom-?tom|bodhran|darbuka|djembe|bongos?)s?\b(?! ?(?:sticks?|beaters?|skins?|heads?|pegs?))/i;
export const isDrum = (c) => !!c && (c.kind === 'own' || c.kind === undefined) && DRUM.test(c.name || '');
export const isShell = (c) => isDrum(c) && !c.skin;
const SOFT = ['rawhide', 'leather', 'cord'];
const topOf = (p) => p.pos[1] + p.size[1] / 2;
// what is there without the skin: the shell itself, and the stick beside it. The drawing he first had of it is kept, only not shown
function shellParts(parts) {
  const hard = parts.filter((p) => !SOFT.includes(p.mat) && !(p.mat === 'sticks' && p.size[1] < 0.2)), body = hard.filter((p) => ['cylinder', 'frustum', 'dome'].includes(p.shape) && p.mat !== 'sticks').sort((a, b) => b.size[0] ** 2 * b.size[1] - a.size[0] ** 2 * a.size[1])[0];
  if (!body) return hard;
  return hard.filter((p) => p === body || !(['cylinder', 'frustum', 'dome'].includes(p.shape) && p.size[1] < 0.12 && p.size[0] > body.size[0] * 0.6 && topOf(p) > topOf(body) - 0.08)); // a lid under the skin goes with it
}
function skinParts(parts, skin) {
  if (parts.some((p) => p.mat === 'rawhide')) return parts;
  const body = parts.filter((p) => ['cylinder', 'frustum'].includes(p.shape)).sort((a, b) => b.size[0] ** 2 * b.size[1] - a.size[0] ** 2 * a.size[1])[0]; if (!body) return parts;
  const w = (body.shape === 'frustum' ? body.size[2] : body.size[0]), y = topOf(body), [x, , z] = body.pos, col = skin.kind === 'leather' ? '#8a5a3a' : skin.tight ? '#cdb890' : '#a8906a', P = (shape, size, pos, rot, mat, color) => ({ shape, size, pos, rot, mat, color, metal: 0, glow: false, seg: 0 });
  return [...parts, P('cylinder', [w * 1.05, 0.03, w * 1.05], [x, y + 0.015, z], [0, 0, 0], skin.kind || 'rawhide', col), P('torus', [w * 1.06, 0.1, w * 1.06], [x, y - 0.05, z], [1.5708, 0, 0], skin.kind || 'rawhide', col), P('torus', [w * 1.04, 0.08, w * 1.04], [x, y - 0.12, z], [1.5708, 0, 0], 'cord', '#b9a878')];
}
// a thing he has made, as it stands there now
export function view(c0) {
  const c = honest(c0);
  if (!isDrum(c) || c.kind === undefined) return c;
  const parts = c.model && c.model.parts, m = (f, open) => (parts ? { model: { ...c.model, ...(open ? { open: true } : {}), parts: f(parts) } } : {});
  if (c.skin) return { ...c, ...m((l) => skinParts(l, c.skin)), mats: [...new Set([...(c.mats || []), c.skin.kind || 'rawhide', 'cord'])], ...(c.skin.tight ? {} : { bare: true, desc: c.skin.kind === 'leather' ? 'a shell with a soft skin tied over the top' : 'a shell with a damp skin tied over the top' }) };
  return { ...c, bare: true, desc: 'a hollow shell, open at the top', ...(c.mats ? { mats: c.mats.filter((k) => !SOFT.includes(k)) } : {}), ...m(shellParts, true) };
}
export const item = (i) => (i && i.was && isShell(i.was) ? { ...i, ...(i.model && i.model.parts ? { model: { ...i.model, open: true, parts: shellParts(i.model.parts) } } : {}) } : i);
export const lookOf = (c) => (!isDrum(c) ? '' : !c.skin ? ' (a hollow shell, open at the top)' : c.skin.tight ? ' (with a dry skin tight over it)' : c.skin.kind === 'leather' ? ' (with a soft skin tied over it)' : ' (with a damp skin tied over it)');
// what a new drum starts out as
export const start = (m, c) => (isDrum(c) && m.skinned && [...(m.pack || []), ...((m.workshop && m.workshop.items) || [])].some((i) => kindOf(i.name).id === 'hide') ? { skin: { kind: 'rawhide', at: c.madeAt, wet: 0, tight: true } } : {});

const TO = /\b(stretch\w*|over|across|cover\w*|tie|tied|tying|lash\w*|lac(?:e|ed|ing)|bind|bound|fasten\w*|fit\w*|pull\w*|put|top|head)\b/i, SMALL = /\b(scraps?|strips?|bits?|small|patch|corner)\b/i;
export function work(req, items, targets, now) {
  if (!TO.test(String(req.intent || ''))) return null;
  const t = (targets || []).find((x) => x.type === 'made' && isDrum(x.c) && !(x.c.skin && x.c.skin.kind !== 'leather')), hide = items.find((i) => ['hide', 'leather'].includes(kindOf(i.name).id) && !DRUM.test(i.name || ''));
  if (!t || !hide) return null;
  const R = (fact, o = {}) => ({ used: [], edit: {}, made: [], fact, ...o }), leather = kindOf(hide.name).id === 'leather', wet = wetOf(hide);
  if (SMALL.test(hide.name)) return R(`He laid ${hide.name} over the open top. It covered one side of the hole, and when he drew it across to cover the other, the first side was open again.`);
  if (!leather && wet < 45) return R('It would not go down over the edge. It is as stiff as a piece of bark, and when he pressed one side of it to the rim the other side stood up.');
  const tie = items.find((i) => i.id !== hide.id && ['cord', 'fibre'].includes(kindOf(i.name).id) || i.id !== hide.id && /\b(thong|sinew|lace)\b/i.test(i.name || ''));
  if (!tie) return R('It went over the top and hung down all round. For as long as he held the edges down it lay flat. He let go of one side to reach for the other, and the middle sank in.');
  if (kindOf(tie.name).id === 'fibre' && wetOf(tie) < 20) return R(`The skin went over, but ${tie.name} would not go round the rim. It cracked at the first bend.`);
  return R(`He drew the ${leather ? 'soft' : 'wet'} skin down over the rim and went round it with ${tie.name}, and round again, and pulled, and it stayed when he let go. When he tapped it, it gave under his fingers and made hardly any sound.`, { used: [hide.id, tie.id], head: { id: t.c.id, skin: { kind: leather ? 'leather' : 'rawhide', at: now, wet: leather ? 0 : 80, tight: false } } });
}
// a raw skin draws up as it dries, over some hours, and loosens again in long rain. A tanned one never does
export function step(sim, m, now) {
  const L = m.creations || [], dt = Math.min(1, (now - (m.skinAt || now)) / 3600_000); if (!L.some((c) => c.skin && c.skin.kind === 'rawhide' && !c.skin.given && (!c.skin.tight || c.skin.wet > 0))) return m.skinAt ? { ...m, skinAt: undefined } : m;
  if (m.skinAt && dt < 0.04) return m; if (!m.skinAt) return { ...m, skinAt: now };
  const w = sim.weather || {}, rain = ['rain', 'storm'].includes(w.kind); let events = m.events || [], skinned = m.skinned;
  const creations = L.map((c) => { if (!c.skin || c.skin.kind !== 'rawhide' || c.skin.given) return c; const wet = Math.max(0, Math.min(100, c.skin.wet + dt * (rain ? 10 : w.kind === 'drizzle' ? 2 : Number(w.tempC) < 6 ? -5 : -9))), tight = c.skin.tight ? wet < 60 : wet <= 15; if (tight && !c.skin.tight) { events = [...events, { t: now, kind: 'weathered', label: `the skin on the ${String(c.name || 'drum').replace(/^(a|the) /, '')} dried`, text: 'It has pulled itself flat, and it answers when it is touched.' }]; skinned = skinned || now; } return { ...c, skin: { ...c.skin, wet: Math.round(wet * 10) / 10, tight } }; });
  return { ...m, creations, events, skinAt: now, ...(skinned ? { skinned } : {}) };
}
