// Point at a body to see what it is feeling and thinking; click for the detail, and switch between the frog and Quill in the card.
// Needs only what the page already has: the live state the Worker sends, and the same clock that moves Quill.
import { renderShelf, choose, bookBy, howFar } from './shelfview.js?v=20261221zzzzzzzzzzzzt';
import { renderDesk } from './croakpad.js?v=20261221zzzzzzzzzzzzt';
import { bodyFirst } from './bodyfirst.js?v=20261221zzzzzzzzzzzzt';
import * as life from './life.js?v=20261221zzzzzzzzzzzzt';
import { growth } from './growth.js?v=20261221zzzzzzzzzzzzt';
import { portrait } from './portrait.js?v=20261221zzzzzzzzzzzzt';
import * as THREE from 'three';
import { plantParts, plantMaterial, KINDS as GROWN } from './plants.js?v=20261221zzzzzzzzzzzzt';
import { treeById, burntBy } from './trees.js?v=20261221zzzzzzzzzzzzt';
import { REEDS } from './reeds.js?v=20261221zzzzzzzzzzzzt';
import { NETTLES } from './nettles.js?v=20261221zzzzzzzzzzzzt';
import { buildModel, MATERIALS } from './shapes.js?v=20261221zzzzzzzzzzzzt';
import { noteParts, howSaid, noticed, clayNow, happenedAt } from './itemwords.js?v=20261221zzzzzzzzzzzzt';
import { paint } from './art.js?v=20261221zzzzzzzzzzzzt';
import { watchButton } from './mindviews.js?v=20261221zzzzzzzzzzzzt';
import { mailSummary, startMail } from './mailbox.js?v=20261221zzzzzzzzzzzzt';
const clip = (t, n) => { t = String(t == null ? '' : t); if (t.length <= n) return t; const c = t.slice(0, n); const i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); if (i > n * 0.5) return c.slice(0, i + 1); const j = c.lastIndexOf(' '); return (j > n * 0.5 ? c.slice(0, j) : c).replace(/[,;:\s]+$/, '') + '…'; };
let live = null, mode = 'frog', pinned = false;
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };
window.addEventListener('frog-mind', (e) => { live = e.detail; if (pinned) draw(); });

// ----- places and things: what has been going on there lately -----
const PLACE_NAMES = { cafe: 'The internet cafe', workshop: 'The workshop', radio: 'The radio', shrine: 'The offering shrine', mailbox: 'The mailbox', pond: 'The pond', puddle: 'The puddle', bugpatch: 'The bug patch', burrow: 'The burrow', hill: 'The hill', mirror: 'The hand mirror', berrybush: 'The berry bush', log: 'The old log', shallows: 'The shallows' };
// where Quill has been: his wandering is a pure function of the time, so the last few hours can be replayed
const NEAR = { cafe: [0, 4.4], shallows: [0, 3], log: [0, 2.8], berrybush: [0, 2.8], nook: [0, 2.4], workshop: [2.1, 3.5], radio: [0.9, 2.8], shrine: [0.9, 2.8], mailbox: [0.9, 2.5], burrow: [0, 2.8], puddle: [0, 2.8], pond: [0, 5], hill: [0, 3.2], bugpatch: [0, 2.8], mirror: [0, 2.2] };
function quillRows(id, Q, L, thing) {
  const rows = [], seed = (L.sim && L.sim.seed) || 1337, nowT = Date.now();
  let cx, cz, rad;
  if (thing) { cx = thing.x; cz = thing.z; rad = 2.6; } else {
    const P = life.PLACES[id], n = NEAR[id]; if (!P || !n) return rows;
    const d = Math.hypot(P.x, P.z) || 1; cx = P.x + (P.x / d) * n[0]; cz = P.z + (P.z / d) * n[0]; rad = n[1];
  }
  let run = null;
  const flush = () => { if (run) { const mins = Math.max(1, Math.round((run.end - run.start) / 60000)); rows.push([run.start, `${run.label}${mins > 1 ? ` (about ${mins} min)` : ''}`]); run = null; } };
  for (let t = nowT - 5 * 3600000; t <= nowT; t += 70000) {
    const q = life.quillAt(t, seed);
    const near = (q.visiting || q.radio) && !q.asleep && Math.hypot(q.x - cx, q.z - cz) < rad;
    if (near) { if (run && run.label === q.label) run.end = t; else { flush(); run = { start: t, end: t, label: q.label }; } } else flush();
  }
  flush();
  if (id === 'radio') for (const e of (L.events || [])) if (/radio|listen/i.test(String(e.label || '')) && nowT - e.t < 5 * 3600000) { const q = life.quillAt(e.t, seed, { frogListens: true }); if (q.radio) rows.push([e.t, 'sat by the radio and listened along with Mizzle']); }
  if (!thing) for (const e of (Q.did || [])) if (e.where === id && nowT - e.at < 24 * 3600000) rows.push([e.at, e.what]); // where he really went, and nothing guessed
  if (id === 'cafe') for (const w of (Q.watched || [])) rows.push([w.at, `watched “${String(w.title || '').slice(0, 60)}” on the glowing screen`]);
  rows.sort((a, b) => b[0] - a[0]);
  return rows.slice(0, 5);
}
// where a thing came from, and why it is where it is
const fromWhom = (src, L) => { const S = src || {}, q = (L.quill && L.quill.name) || 'Quill'; return { quill: `${q} gave it to him`, you: 'you gave it to him', found: 'he found it', made: `he made it${S.how ? ` ${howSaid(S.how)}` : ''}`, start: 'it was here from the beginning', apart: `it came out of ${S.how || 'something he took apart'}` }[S.by] || 'nobody wrote down where it came from'; };
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
// what it is made of, if it is of one wood: the name for it, and its strongest and weakest sides. He knows only what he has found out
const woodRows = (o, L) => { const x = (L.woods || []).find((q) => q.id === o.wood); if (!x || new Set((o.model && o.model.rope && o.model.rope.kinds) || []).size > 1) return []; const of = (good) => x.props.filter((p) => p.good === good).slice(0, 2).map((p) => p.text.charAt(0).toLowerCase() + p.text.slice(1)).join('; '); return [['Wood', x.name], ['Good', of(true)], ['Not so good', of(false)]]; };
// his own telling of what he saw is given as his, in quotation marks. Anything else is told about him
const ofHis = (l) => { const own = /^([^:“]*\blooked closely at [^:]*): ([^“].*\b(?:I|my|me)\b.*)$/is.exec(l); return own ? `${own[1]}: “${own[2]}”` : l.replace(/^tried I (?:mean|want) to /, 'tried to ').replace(/\byou put\b/g, 'he put').replace(/\b(?:your|my)\b/g, 'his').replace(/\bme\b/g, 'him'); };
const BROKE = (o) => /\bpieces of\b/i.test(o.name || '') && /^(?:[^.]*\. )*Broken across\b/.test(o.note || '');
function itemInfo(id, L) {
  const rows = [], now = [], lies = (L.out || []).find((x) => x.id === id), mine = lies ? null : (L.pack || []).find((x) => x.id === id), kept = lies || mine ? null : ((L.workshop && L.workshop.items) || []).find((x) => x.id === id), o = lies || mine || kept; if (!o) return { title: 'Something small', now: ['It has gone from here.'], rows, single: true };
  const told = !!(o.src && o.src.by && o.src.by !== 'unknown'); const plain = noteParts(o).plain; if (plain) now.push(cap(plain)); if (o.now && !(o.feel && (o.now === o.feel.dry || o.now === `${o.feel.dry} and light`))) now.push(`Right now ${/^(?:two|three|four|five|six|some|a few) /i.test(o.name || '') ? 'they are' : 'it is'} ${o.now.replace(/\bit snaps\b/, /^(?:two|three|four|five|six|some|a few) /i.test(o.name || '') ? 'they snap' : 'it snaps').replace(/\bit breaks\b/, /^(?:two|three|four|five|six|some|a few) /i.test(o.name || '') ? 'they break' : 'it breaks')}.`); now.push(BROKE(o) ? 'It was one stick, and it broke in two while he was working with it.' : o.madeOf && o.madeOf.how ? o.madeOf.how : told ? cap(`${fromWhom(o.src, L)}.`) : ''); if (lies && /^q\d+-/.test(id)) now[now.length - 1] = `It belongs to ${(L.quill && L.quill.name) || 'Quill'}, and lies by his nest.`;
  if (lies) { now.push(o.home ? `It is ${o.place || 'in the burrow'}.` : o.place ? `It is lying ${String(o.place).replace(/\byour\b/g, 'his').replace(/\byou\b/g, 'he')}.` : /^q\d+-/.test(id) || o.why ? '' : 'It is lying on the ground. He has not picked it up yet.'); if (o.why) now.push(`Why it is here: “${o.why}”`); else if (o.home) now.push('He has not said why he keeps it here.'); } else if (kept) now.push({ bench: 'It is on his workbench.', shelf: kept.pile ? 'It is on a shelf in the workshop, in a pile with others like it.' : 'It is on a shelf in the workshop.', offered: 'It is waiting at the shrine. He has not made up his mind about it.', carried: 'It is in his pocket, separate from his pack.' }[kept.where] || ''); else now.push(o.wv && o.wv.on ? 'He is wearing it.' : 'He is carrying it with him.');
  if (o.full) now.push('There is something in it.'); if (o.leftAt && !o.wild) rows.push([o.leftAt, `${/^where\b/.test(o.place || '') ? 'laid' : 'put'} it ${o.place || (o.home ? 'in the burrow' : 'down here')}`]); const key = String(o.name || '').toLowerCase().replace(/^(a|an|the|some)\s+/, '').slice(0, 16);
  // what he tried with it comes with what came of it, whatever he called it at the time. Reaching for it is left out, since he is said to have picked it up
  // "came across" is only for how he first found it: never for a thing he made or was given, and not for a later one of the same name
  const first = o.src && o.src.by === 'found' ? (L.events || []).find((e) => e.t >= o.src.at && /^came across /.test(e.label) && e.label.toLowerCase().includes(key)) : null;
  for (const e of (L.events || [])) { const l = String(e.label || ''), tried = /^tried /.test(l) && ((e.ids || []).includes(id) || (e.t === o.lastUsedAt && !e.ids)); if (tried || (key.length > 3 && l.toLowerCase().includes(key) && !/^picking up /.test(l) && (!/^came across /.test(l) || e === first))) rows.push([e.t, `${ofHis(o.wild ? l.replace(/^(went back (?:to|for) .*?), left /, '$1, lying ') : l)}${tried && e.text ? `${/[.!?…]$/.test(l) ? '' : '.'} ${e.text}` : ''}`]); } rows.sort((a, b) => b[0] - a[0]); const saw = noticed(o, rows.slice(0, 7).map((x) => x[1])); if (saw) now.push(`What he noticed: “${saw}”`); if (o.chose) now.push(`Why he picked what he did: “${o.chose}”`); for (const j of o.joins || []) now.push(`${cap(j.name)}: ${j.text}${j.now && j.now !== 'firm' ? `. It is ${j.now} now` : ''}.`); return { title: cap(o.feel && /damp|soaked/.test(o.feel.dry) ? String(o.name).replace(/\bcrisp /i, '') : o.name), model: (o.model && o.model.parts) || o.name ? { key: id, name: o.name, model: o.model } : null, back: kept && kept.where !== 'offered' ? ['place:workshop', 'everything in the workshop'] : null, now: now.filter(Boolean), facts: [['Made of', o.madeOf && o.madeOf.what], ['How dry', o.feel && o.feel.dry], ['Hard or soft', o.feel && o.feel.hard], ...(o.feel ? woodRows(o, L) : [])].filter(([, v]) => v), rows: rows.slice(0, 7), single: true };
}
function artInfo(id, L) {
  const a = (L.art || []).find((x) => x.id === id); if (!a) return { title: 'A picture', now: ['It has faded away.'], rows: [], single: true };
  return { title: a.title ? `“${a.title}”` : 'A picture', art: a, now: [a.mine || a.what || '', a.meaning ? `What it means to him: “${a.meaning}”` : '', a.with ? `Made with ${Array.isArray(a.with) ? a.with.join(' and ') : a.with}.` : '', a.fade > 0.25 ? 'It is fading.' : ''].filter(Boolean), rows: a.at || a.t ? [[a.at || a.t, `made it ${{ wall: 'on the wall of his burrow', ground: 'on the ground' }[a.on] || 'on something of his'}`]] : [], single: true };
}
// a piece of flint is drawn again once it has got smaller
const sizeSig = (m) => (!m ? '' : `${m.big ? `:${m.big},${m.n || 0}` : ''}${(m.parts || []).filter((p) => p.shape === 'chip').map((p) => `:${p.size}`).join('')}`);
// what is in a place, each a button that opens it
const atWork = (L, where) => ((L.workshop && L.workshop.items) || []).filter((i) => i.where === where).map((i) => [`item:${i.id}`, i.name]);
const insideOf = (id, L) => (id === 'cafe' ? [['case:books', 'his bookcase'], ['pad:computer', 'his computer']] : id === 'nook' ? [['case:books', 'his bookcase']] : id === 'shrine' ? atWork(L, 'offered') : id !== 'burrow' ? [] : [...(L.out || []).filter((o) => o.home).map((o) => [`item:${o.id}`, o.name]), ...(L.creations || []).filter((c) => life.inHome(c)).map((c) => [`thing:${c.id}`, c.name || c.kind]), ...(L.art || []).filter((a) => a.on === 'wall' && !a.gone).map((a) => [`art:${a.id}`, a.title ? `picture: ${a.title}` : 'a picture'])]);
export function targetInfo(who) {
  const L = live || {}, rows = [], now = [];
  if (who.startsWith('case:')) return { title: 'His bookcase', now: ['Every book he has, and how he got on with it.'], rows: [], single: true };
  if (who.startsWith('book:')) { const b = bookBy(L, who.slice(5)), k = b && b.kept ? b.kept.at(-1) : ''; return b ? { title: b.title, now: [`${howFar(b)}.`, k ? `He kept: ${clip(k, 130)}` : b.far ? 'Nothing kept from it yet.' : `By ${b.by}.`], rows: [], single: true } : { title: 'A book', now: [], rows: [], single: true }; }
  if (who.startsWith('pad:')) return { title: 'His computer', now: [], rows: [], single: true };
  if (who.startsWith('item:')) return itemInfo(who.slice(5), L);
  if (who.startsWith('plant:')) return plantInfo(who.slice(6), L);
  if (who.startsWith('art:')) return artInfo(who.slice(4), L);
  if (who.startsWith('thing:')) {
    const c = (L.creations || []).find((x) => x.id === who.slice(6));
    if (!c) return { title: 'Something he made', now: [], rows: [] };
    const kind = c.kind === 'own' ? 'something he invented' : `a ${c.kind}`;
    now.push(`${c.name ? `"${c.name}", ` : ''}${kind}${c.near ? `, near ${c.near}` : ''}`);
    if (c.bare && c.desc) now.push(`It is ${c.desc}.`);
    const hard = clayNow(c); if (hard) now.push(hard);
    if ((c.mats || []).length) { const lab = {}; for (const [k, x] of Object.entries(MATERIALS)) lab[k] = x.label; now.push(`made of ${c.mats.map((k) => (hard && k === 'clay' ? 'clay' : lab[k] || k)).join(', ')}`); }
    if (c.kind === 'plant') { if (c.cond === 'dead') now.push('It has died.'); else { const G = growth(c, Date.now()); now.push(`Stage ${G.n} of ${G.of}: ${G.name}${c.cond === 'wilting' ? ', and wilting' : ''}.`); if (G.next) now.push(`Next: ${G.next}, in about ${G.left < 48 ? `${G.left} h` : `${Math.round(G.left / 24)} days`} (sooner in warm wet weather).`); } }
    if (c.madeAt) rows.push([c.madeAt, c.kind === 'plant' ? 'he planted it' : 'he made it']);
    for (const e of (L.events || [])) if (c.name && String(e.label || '').toLowerCase().includes(String(c.name).toLowerCase().slice(0, 14))) rows.push([e.t, e.label]);
    return { title: c.name || `A ${c.kind}`, model: c.kind === 'own' && (c.model && c.model.parts || c.name) ? { key: c.id, name: c.name, model: c.model || null } : null, now, rows, quill: quillRows(null, L.quill || {}, L, c) };
  }
  const id = who.slice(6);
  for (const e of (L.events || [])) if (happenedAt(id, e)) rows.push([e.t, e.label]);
  { const word = (s) => (s <= 0.02 ? 'none left' : s < 0.25 ? 'hardly any left' : s < 0.6 ? 'about half left' : 'most still here'); for (const x of Object.values((L.stock || {})[id] || {})) if (x.share < 0.98) now.push(`He has been taking ${x.say} from here: ${word(x.share)}${x.back ? '' : ', and no more will come'}.`); }
  if (id === 'cafe') { for (const b of (L.browsed || []).slice(-5)) rows.push([b.at, `looked up ${b.topic}${b.title ? `: ${b.title}` : ''}`]); for (const h of (L.heard || []).slice(-3)) rows.push([h.at, `${h.kind === 'video' ? 'watched' : 'listened to'} ${h.what}`]); if ((L.quill && L.quill.watched || []).length) { const w = L.quill.watched.at(-1); rows.push([w.at, `Quill watched ${w.title}`]); } }
  if (id === 'workshop') { for (const h of ((L.workshop && L.workshop.history) || []).slice(-5)) rows.push([h.at, h.text]); }
  if (id === 'radio') { const R = L.radio || {}; if (R.house && R.house.station) now.push(`tuned to ${R.house.station.name}${R.house.nowPlaying ? `, playing ${R.house.nowPlaying}` : ''}`); for (const e of (R.recent || []).slice(-5)) rows.push([e.at, `${e.station}${e.title && e.title !== e.station ? `: ${e.title}` : ''}`]); }
  if (id === 'shrine') { const o = ((L.workshop && L.workshop.items) || []).filter((i) => i.where === 'offered').map((i) => i.name); now.push(o.length ? `waiting here: ${o.join(', ')}` : 'nothing is waiting here'); for (const h of ((L.workshop && L.workshop.history) || []).slice(-4)) if (/shrine/i.test(h.text)) rows.push([h.at, h.text]); }
  if (id === 'mailbox') { now.push(mailSummary()); for (const g of (L.gifts || []).slice(-4)) rows.push([g.at, `a note: ${String(g.text || '').slice(0, 60)}`]); }
  rows.sort((a, b) => b[0] - a[0]);
  const seen = new Set(); const out = rows.filter((r) => { const k = String(r[1]); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 7);
  if(id==='meadow')now.unshift(life.PLACES.meadow.look); const B = id === 'berrybush' && L.plants && L.plants.kinds.berry; if (B) now.push(B.about);
  return { title: PLACE_NAMES[id] || cap(life.PLACES[id]?.name) || 'A place', now, ...(B ? { good: B.good, bad: B.bad } : {}), inside: insideOf(id, L), groups: id === 'workshop' ? [['On the bench', atWork(L, 'bench')], ['On the shelves', atWork(L, 'shelf')]] : [], rows: out, quill: quillRows(id, (L.quill || {}), L) };
}
// what grows. What is said of it all comes from the island (worker/src/plantcards.js), so nothing about it stands here
function plantInfo(id, L) {
  if (id.startsWith('fire@')) { const c = (L.fireCards || {})[id.slice(5)]; return c ? { title: c.title, facts: c.facts, now: c.about, good: c.good, bad: c.bad, table: c.table, rows: c.rows, single: true, inside: (L.out || []).filter((o) => c.left.includes(o.id)).map((o) => [`item:${o.id}`, o.name]) } : { title: 'A fire', now: ['There is nothing left of it.'], rows: [], single: true }; }
  const G = L.plants || { kinds: {}, boughs: {} }, none = { title: 'A plant', now: [], rows: [], single: true };
  if (id.startsWith('tree:')) {
    const t = treeById(id.slice(5)), w = t && (L.woods || []).find((x) => x.id === t.kind), S = (t && (L.trees || {})[t.id]) || {}; if (!w) return { ...none, title: 'A tree' };
    const on = S.down ? [] : (G.boughs || {})[t.kind] || [], knows = w.props.filter((p) => p.at).length, now = [w.about];
    if (S.down) now.push(S.logs > 0 ? 'It has been cut down, and lies where it fell.' : S.grown > 0.03 ? 'It was cut down, and is growing again.' : 'It has been cut down. Only the stump is left.'); else if (S.cut > 0.02) now.push('It has been cut into, but still stands.');
    if (S.struck) now.push(S.down ? 'Lightning struck it once.' : burntBy(S, L.now || Date.now()).k < 1 ? 'Lightning has struck it.' : 'Lightning struck it, and it burned from the inside. One side of it is black, and the branches there are dead.'); if (!S.down && (S.bare || S.low)) now.push('Some of its bark has been pulled off.'); if (on.length) now.push(`On it just now: ${on.join(', ')}.`);
    return { ...none, title: w.name, facts: (L.burns || {})[t.kind], now, good: [...w.props.filter((p) => p.good).map((p) => p.text), ...((G.gives || {})[t.kind] || [])], bad: w.props.filter((p) => !p.good).map((p) => p.text), his: knows ? `He has found out ${knows} of ${w.props.length} things about its wood so far.` : 'He has not found out anything about it yet.' };
  }
  const [kind, place] = id.split('@'), p = place ? (L.scenery || {})[kind] || (G.kinds || {})[kind] : (G.kinds || {})[kind];
  // A new scenery model can reach the page before the Worker has published its
  // card. Keep the actual visible object's identity instead of a blank generic card.
  const label = ({ sticks: 'Fallen sticks', meadowgrass: 'Coastal grass', thrift: 'Sea thrift', trefoil: "Bird's-foot trefoil", boulder: 'Rock', beachgrass: 'Beach grass', lakewater: 'Lake', lakestones: 'Lake stones', cobbles: 'Stream stones', windpine: 'Wind-bent pine', bogpool: 'Marsh pool', fallentrunk: 'Fallen trunk', shellrock: 'Shell rock', seapool: 'Still pool', leaningstone: 'Leaning stone', oldalder: 'Old alder', wormcast: 'Worm cast', rockpool: 'Rock pool', tiderock: 'Weedy rock', blackglass: 'Black glass', coldspring: 'Cold spring', hotpool: 'Hot pool', greenstone: 'Green-skinned stone' })[kind] || cap(kind.replace(/[-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'));
  if (!p) return { ...none, title: label || none.title, now: [place && life.PLACES[place] ? `Here at ${life.PLACES[place].name}.` : '', 'Further details are not available yet.'].filter(Boolean) }; const left = !place && id === 'nettle' && Number.isFinite(L.nettles) ? [L.nettles, NETTLES.length] : id === 'reeds' && Number.isFinite(L.reeds) ? [L.reeds, REEDS.length] : null, now = [p.about, p.nowIs, (p.left || {})[place]].filter(Boolean); if(place==='meadow'){const share=L.stock?.meadow?.['meadow_'+kind]?.share;if(Number.isFinite(share)&&share<.98)now.push(share<.05?'This patch has been picked bare.':share<.4?'Not much of this patch is left.':'Some have been gathered here.');}
  if (left) now.push(left[0] >= left[1] ? `All ${left[1]}${id === 'reeds' ? ' by the pond' : ''} are standing.` : `${left[0]} of ${left[1]}${id === 'reeds' ? ' by the pond' : ''} are standing. The rest have been picked, and will grow back.`);
  const re = new RegExp(`\\b(?:${p.words})\\b`, 'i'), rows = (L.events || []).filter((e) => e.kind !== 'wildfrog' && re.test(String(e.label || ''))).map((e) => [e.t, e.label]).sort((a, b) => b[0] - a[0]).slice(0, 5);
  return { ...none, title: p.name, now, rows, good: p.good, bad: p.bad, his: p.his, grown: GROWN[kind] ? kind : null };
}
const growing = (kind) => { const g = new THREE.Group(), parts = plantParts(kind, 0), mat = plantMaterial(); for (const geo of [parts.green, parts.bloom]) g.add(new THREE.Mesh(geo, mat)); return g; };
const dots = (n) => '●'.repeat(Math.max(0, n)) + '○'.repeat(Math.max(0, 5 - n));
function frogInfo() {
  const L = live || {}, needs = L.sim && L.sim.needs;
  const nb = document.querySelector('#nowbar b'), ns = document.querySelector('#nowbar span');
  const t = (L.thoughts || []).at(-1);
  return {
    name: L.name || 'the frog',
    mood: needs ? life.feelingShown({ ...L.sim, t: Date.now() }) : null, nerves: L.nerves, hurts: L.hurts,
    doing: nb ? nb.textContent : '', doingMore: ns ? ns.textContent : '',
    thought: t, first: bodyFirst(L.sim, t), needs: needs && { ...needs, ...(L.water >= 0 ? { water: L.water } : {}), ...(L.warm >= 0 ? { warmth: L.warm } : {}) },
    onMind: [...(L.skills || []).slice(0, 4).map((k) => k.name), ...(L.interests || []).slice(0, 3).map((x) => x.name)].filter((v, i, a) => a.indexOf(v) === i).slice(0, 5),
  };
}
function quillInfo() {
  const Q = live && live.quill; if (!Q) return null;
  const qa = life.quillAt(Date.now(), (live && live.sim && live.sim.seed) || 1337, live && live.quill ? { home: live.quill.home, doing: live.quill.doing } : {});
  return { Q, label: qa.visiting ? (qa.label || 'visiting the frog') : qa.asleep ? 'asleep in his den' : qa.label };
}

// ----- the little popup that follows the pointer -----
const tip = el('div'); tip.id = 'bodytip'; document.body.append(tip);
function showTip(who, x, y) {
  tip.replaceChildren();
  if (/^(place|thing|item|art|plant|pad|case|book):/.test(who)) {
    const t = targetInfo(who);
    tip.append(el('b', '', t.title));
    for (const n of t.now.slice(0, 2)) tip.append(el('p', '', n));
    if (/^plant:fire@/.test(who)) for (const [k, v] of (t.facts || []).slice(0, 2)) tip.append(el('p', '', `${k}: ${v}`));
    for (const [head, list] of [['Good', t.good], ['Not so good', t.bad]]) if ((list || []).length) tip.append(el('small', '', `${head}: ${list.slice(0, 2).map((x) => x[0].toLowerCase() + x.slice(1)).join('; ')}`));
    const n1 = (live && live.name) || 'Mizzle', n2 = (live && live.quill && live.quill.name) || 'Quill';
    if (t.rows[0]) tip.append(el('small', '', `${n1}, ${ago(t.rows[0][0])}: ${clip(t.rows[0][1], 100)}`));
    if (t.quill && t.quill[0]) tip.append(el('small', '', `${n2}, ${ago(t.quill[0][0])}: ${clip(t.quill[0][1], 100)}`));
    if (!t.single && !t.rows[0] && !(t.quill && t.quill[0])) tip.append(el('small', '', 'Nothing much here lately'));
  } else if (/^visitor:/.test(who)) {
    const f = folkOf(who); tip.append(el('b', '', f ? f.name : who === 'visitor:heron' ? 'a heron' : 'a visitor'), el('span', 'mood', f ? f.stage : '')); if (f && f.moments[0]) tip.append(el('p', '', `it ${clip(f.moments[0].text, 100)}`));
  } else if (who === 'frog') {
    const f = frogInfo();
    tip.append(el('b', '', f.name), el('span', 'mood', f.mood ? `feeling ${f.mood}` : ''));
    if (f.doing) tip.append(el('p', '', f.doing));
    if (f.thought) tip.append(el('q', '', `“${f.thought.text.slice(0, 130)}${f.thought.text.length > 130 ? '…' : ''}”`));
    if (f.onMind.length) tip.append(el('small', '', `on its mind: ${f.onMind.slice(0, 3).join(', ')}`));
  } else {
    const qi = quillInfo();
    if (!qi) { tip.append(el('b', '', 'Quill'), el('p', '', 'a hedgehog from the hedgerow')); } else {
      const { Q, label } = qi;
      tip.append(el('b', '', Q.name), el('span', 'mood', String(Q.stage).replace(/^(are|is) /, '')), el('p', '', label));
      if (Q.thought) tip.append(el('q', '', `“${Q.thought.text.slice(0, 130)}${Q.thought.text.length > 130 ? '…' : ''}”`));
      if ((Q.interests || []).length) tip.append(el('small', '', `into: ${Q.interests.slice(0, 3).map((i) => i.name).join(', ')}`));
    }
  }
  tip.append(el('small', 'hint', 'click for more'));
  tip.style.display = 'block';
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x + 16)) + 'px';
  tip.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, y + 14)) + 'px';
}
let rest = 0, over = null; window.addEventListener('pointerdown', () => clearTimeout(rest), true); // a plant says what it is once the pointer has rested on it, so that crossing a wood is not a storm of cards
window.addEventListener('rf-hover', (e) => { const d = e.detail; clearTimeout(rest); if (d && d.who && d.who.startsWith('plant:') && over !== d.who) { tip.style.display = 'none'; rest = setTimeout(() => { over = d.who; if (!pinned || d.who !== mode) showTip(d.who, d.x, d.y); }, 180); return; } over = d && d.who; if (!d || !d.who) tip.style.display = 'none'; else if (!pinned || d.who !== mode) showTip(d.who, d.x, d.y); else tip.style.display = 'none'; });

// ----- the card you get when you click -----
const sheet = el('div'); sheet.id = 'sheet'; document.body.append(sheet);
const folkOf = (who) => ((live && live.folk) || []).find((f) => `visitor:${f.kind}` === who) || null;
const bar2 = (label, v, words) => { const d = el('div'), b = el('div', 'bondbar'), f = el('i'); f.style.width = Math.max(2, Math.min(100, v)) + '%'; b.append(f); d.append(b, el('small', '', `${label}: ${words}`)); return d; };
const lines = (body, list) => { for (const [at, text] of list) { const r = el('div', 'arow'); r.append(el('span', 'when', ago(at)), el('span', 'what', clip(text, 300))); body.append(r); } };
const about = (list, re, by) => { for (const t of (list || []).slice().reverse()) { const s = (String(t.text || '').match(/[^.!?]+[.!?]+/g) || []).map((x) => x.trim()).find((x) => re.test(x)); if (s) return { at: t.at, text: s, by }; } return null; };
const quoteOf = (body, name, q, none) => { body.append(el('h4', '', `What ${name} says`)); if (q) body.append(el('q', '', `“${q.text}”`), el('small', '', ago(q.at))); else body.append(el('p', 'quiet', none)); };
// the others who come by: a row of names that open their cards
function company(body) { const known = ((live && live.folk) || []).filter((f) => f.visits).sort((a, b) => (b.here ? 1 : 0) - (a.here ? 1 : 0) || (b.last || 0) - (a.last || 0)); if (!known.length) return; body.append(el('h4', '', 'Who comes by')); const w = el('div'); w.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;margin-top:4px'; for (const f of known) { const b = el('button', '', f.here ? `${f.kind} · here now` : `${f.kind} · gone, ${ago(f.last)}`); b.style.cssText = 'border:1px solid #b3c0b0;border-radius:999px;background:#ecf1e9;padding:4px 11px;font:inherit;font-size:12.5px;color:#26302a;cursor:pointer' + (f.here ? ';border-color:#2f6146;font-weight:600' : ';opacity:.62'); b.addEventListener('click', () => { mode = `visitor:${f.kind}`; if (f.here) window.dispatchEvent(new CustomEvent('rf-follow', { detail: mode })); draw(); sheet.scrollTop = 0; }); w.append(b); } body.append(w); }
// things as a row of buttons, each opening its own card
function chips(body, list) { const w = el('div'); w.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:5px 0 4px'; for (const [who, name] of list) { const b = el('button', '', clip(name, 60)); b.style.cssText = 'border:1px solid #b3c0b0;border-radius:14px;background:#ecf1e9;padding:6px 12px;font:inherit;font-size:13px;color:#26302a;text-align:left;cursor:pointer'; b.addEventListener('click', () => { mode = who; draw(); }); w.append(b); } body.append(w); }
function row(label, value) { const r = el('div', 'srow'); r.append(el('span', '', label), el('b', '', value)); return r; }
let peering = null; const peer = (on) => { if (peering !== on) { peering = on; window.dispatchEvent(new CustomEvent('rf-look', { detail: on })); } };
function draw() {
  sheet.replaceChildren(); peer(mode === 'place:workshop' || (/^item:/.test(mode) && ((live && live.workshop && live.workshop.items) || []).some((i) => `item:${i.id}` === mode && i.where !== 'offered')) ? 'workshop' : null); sheet.style.maxHeight = peering ? '40vh' : ''; sheet.classList.toggle('wide', mode === 'case:books');
  const tabs = el('div', 'stabs');
  const isTarget = /^(place|thing|item|art|plant|pad|case|book):/.test(mode), F = /^visitor:/.test(mode) ? folkOf(mode) : null, n1 = (live && live.name) || 'Mizzle', n2 = (live && live.quill && live.quill.name) || 'Quill';
  for (const [k, label] of [['frog', (live && live.name) || 'Mizzle'], ['quill', (live && live.quill && live.quill.name) || 'Quill'], ...(isTarget ? [[mode, targetInfo(mode).title]] : F ? [[mode, `The ${F.kind}`]] : [])]) {
    const b = el('button', k === mode ? 'on' : '', label); b.addEventListener('click', () => { mode = k; if (k === 'frog' || k === 'quill') window.dispatchEvent(new CustomEvent('rf-follow', { detail: k })); draw(); }); tabs.append(b);
  }
  const x = el('button', 'x', '×'); x.title = 'close'; x.addEventListener('click', closeSheet); tabs.append(x);
  sheet.append(tabs);
  const body = el('div', 'sbody'); sheet.append(body);
  const head = el('div', 'shead'); if (!isTarget) { const c = portrait(F ? F.kind : mode, window.rfBody); if (c) head.append(c); body.append(head); }
  if (/^visitor:/.test(mode)) {
    if (mode === 'visitor:heron') { head.append(el('h3', '', 'The heron')); body.append(el('p', 'quiet', 'It comes to fish the shallows, now and then, and it is not fussy about what it catches. It is nobody\'s friend.')); company(body); return; }
    if (!F) { body.append(el('p', 'quiet', 'Nobody knows anything about it yet.')); return; }
    head.append(el('h3', '', `The ${F.name}`), el('p', '', F.about)); body.append( bar2(`with ${n1}`, F.bond, F.stage)); if (F.quill) body.append(row(`${n2}`, F.quill)); body.append(row('Visits', String(F.visits))); if (F.first) body.append(row('First seen', ago(F.first))); body.append(row('Now', F.here ? 'on the island' : F.last ? `last came ${ago(F.last)}` : 'not come yet'));
    if (F.into) { body.append(el('h4', '', 'What it is taken up with')); for (const i of F.into) { const r = row(i.name, '●'.repeat(i.strength) + '○'.repeat(5 - i.strength)); body.append(r); if (i.why) body.append(el('small', '', i.why)); } if (F.since) body.append(el('h4', '', 'What it is turning over'), el('q', '', `“${F.since}”`)); }
    else if (F.quiet) body.append(el('p', 'quiet', `It has something on its mind, and ${n1} has not talked to it yet.`));
    for (const k of F.talks || []) { body.append(el('h4', '', `They talked about ${k.topic}, ${ago(k.at)}`)); for (const l of k.lines) { const q = el('p'); q.style.margin = '2px 0'; q.append(el('b', '', l.who === 'frog' ? `${n1}: ` : `${F.kind[0].toUpperCase()}${F.kind.slice(1)}: `), document.createTextNode(l.text)); body.append(q); } }
    body.append(el('h4', '', 'Between them')); if (F.moments.length) lines(body, F.moments.map((x) => [x.at, `It ${x.text}.${x.seen ? '' : ` (${n1} did not see.)`}`])); else body.append(el('p', 'quiet', 'Nothing yet.'));
    quoteOf(body, n1, F.said, 'Nothing about it so far.'); quoteOf(body, n2, F.quillSaid, 'Nothing about it so far.'); company(body);
  } else if (isTarget) {
    const t = targetInfo(mode);
    if (!/^(pad|case):/.test(mode)) body.append(el('h3', '', t.title));
    if (t.art) { const c = document.createElement('canvas'); c.width = 560; c.height = 420; c.style.cssText = 'width:100%;border-radius:10px;margin:4px 0 6px;display:block'; try { paint(c, t.art, false); body.append(c); } catch { /* no picture then */ } }
    if (t.model) { const c = portrait(`it:${t.model.key}:${((t.model.model && t.model.model.parts) || []).length}${t.model.model && (t.model.model.rope || t.model.model.pot || t.model.model.lump || t.model.model.bit) ? JSON.stringify(t.model.model.rope || t.model.model.pot || t.model.model.lump || t.model.model.bit) : ''}${sizeSig(t.model.model)}`, () => buildModel(THREE, t.model.model, 1, t.model.name || '')); if (c) body.append(c); }
    if (t.grown) { const c = portrait(`it:plant-${t.grown}`, () => growing(t.grown)); if (c) body.append(c); }
    for (const [k, v] of t.facts || []) body.append(row(k, cap(v)));
    if (mode !== 'case:books') for (const n of t.now) body.append(el('p', 'big', n));
    for (const [head, list] of [['Good', t.good], ['Not so good', t.bad]]) if ((list || []).length) { body.append(el('h4', '', head)); for (const x of list) body.append(el('p', '', `${x}.`)); }
    if (t.table) { body.append(el('h4', '', t.table[0])); for (const [k, v] of t.table[1]) body.append(row(k, v)); }
    for (const [head, list] of t.groups || []) { body.append(el('h4', '', `${head} (${list.length})`)); if (list.length) chips(body, list); else body.append(el('p', 'quiet', 'Nothing just now.')); }
    if (mode === 'place:mailbox') {
      startMail();
      const post = el('button', 'more go', 'Open letters');
      post.addEventListener('click', () => {
        closeSheet();
        window.dispatchEvent(new CustomEvent('rf-open-mail'));
      });
      body.append(post);
    }
    if (mode === 'case:books') { const at = el('div'); renderShelf(at, live || {}, el, ago); body.append(at); return; }
    if (mode === 'pad:computer') { const screen = el('div'); renderDesk(screen, live || {}, el, ago, draw); body.append(screen); return; }
    if ((t.inside || []).length) { body.append(el('h4', '', 'In here')); chips(body, t.inside); }
    else if (mode === 'place:burrow') body.append(el('p', 'quiet', 'Nothing is in here yet but him.'));
    if (t.back) chips(body, [[t.back[0], `‹ ${t.back[1]}`]]);
    const who1 = (live && live.name) || 'Mizzle', who2 = (live && live.quill && live.quill.name) || 'Quill';
    for (const [name, list, none] of [[who1, t.rows, 'Nothing much has happened here lately.'], ...(t.single ? [] : [[who2, t.quill || [], 'Has not been here lately.']])]) {
      if (t.single && !list.length) continue; // nothing to tell is not worth a line
      body.append(el('h4', '', name));
      if (name === who1 && t.his) body.append(el('p', '', t.his)); else if (!list.length) body.append(el('p', 'quiet', none));
      for (const [at, text] of list) { const r = el('div', 'arow'); r.append(el('span', 'when', ago(at)), el('span', 'what', clip(String(text || '').replace(/ set out on the island to \./g, '.'), 420))); body.append(r); }
    }
  } else if (mode === 'frog') {
    const f = frogInfo();
    head.append(el('h3', '', f.doing || f.name), el('p', '', f.mood ? `Feeling ${f.mood}` : '')); if (f.nerves && f.nerves.v >= 14 && f.nerves.why.length) body.append(el('p', 'quiet', `On his nerves: ${f.nerves.why.join('; ')}.`)); if (f.hurts && f.hurts.now.length) body.append(el('p', 'quiet', `Hurt: ${f.hurts.now.map((h) => h.text).join('; ')}.`));
    if (f.thought) { body.append(el('h4', '', 'Thinking')); body.append(el('q', '', `“${f.thought.text}”`)); body.append(el('small', '', ago(f.thought.at))); if (f.first) body.append(el('p', 'quiet', f.first)); }
    if (f.needs) {
      body.append(el('h4', '', 'How he is')); const g = el('div', 'needs2');
      for (const n of Object.keys(f.needs)) { const r = el('div', 'nrow'); const bar = el('i'); const fill = el('b'); fill.style.width = Math.max(2, Math.min(100, f.needs[n])) + '%'; bar.append(fill); r.append(el('span', '', n), bar); g.append(r); }
      body.append(g);
    }
    { const P = (live && live.pack) || []; body.append(el('h4', '', P.length ? `Carrying (${P.length} of ${(live && live.room) || 8})` : 'Carrying')); if (P.length) chips(body, P.map((x) => [`item:${x.id}`, x.name])); else body.append(el('p', 'quiet', 'Nothing. His hands and his pack are empty.')); }
    company(body);
    for (const [t, tab] of [['See his journey', 'Journey'], ['Everything on his mind', 'Mind']]) { const more = el('button', `more${tab === 'Journey' ? ' go' : ''}`, t); more.addEventListener('click', () => openTab(tab)); body.append(more); }
    if ($('meta') && $('meta').textContent) body.append(el('small', 'foot', $('meta').textContent));
  } else {
    const qi = quillInfo();
    if (!qi) { body.append(el('p', 'quiet', 'Quill has not been heard from yet.')); return; }
    const { Q, label } = qi;
    head.append(el('h3', '', label), el('p', '', String(Q.stage).replace(/^(are|is) /, '')));
    const bar = el('div', 'bondbar'); const fill = el('i'); fill.style.width = Math.max(2, Math.min(100, Q.bond)) + '%'; bar.append(fill); body.append(bar, el('small', '', `friendship ${Q.bond} of 100`));
    if (Q.doing?.kind === 'call' && !Q.doing.left && Q.doing.callText) body.append(el('q', '', Q.doing.callText));
    body.append(row('Fed', Q.fat > 70 ? 'round as a stone' : Q.fat > 40 ? 'well enough' : Q.fat > 20 ? 'could eat' : 'hungry'), row('His nest', (Q.home && Q.home.own && Q.camp ? Q.camp.den : Q.den) > 4 ? 'deep and dry' : (Q.home && Q.home.own && Q.camp ? Q.camp.den : Q.den) > 2 ? 'coming on' : 'a thin heap of leaves'), row('Things he keeps', String((Q.things || []).length)), row('Talks with the frog', String((Q.talks || []).length >= 5 ? 'many' : (Q.talks || []).length)));
    if ((Q.built || []).length && !(Q.home && Q.home.own)) { body.append(el('h4', '', 'His home, his way')); for (const b of Q.built.slice(-6)) { body.append(row(b.use, { over: b.up ? 'over the top' : b.lean ? (b.kind === 'sticks' ? 'leaning over the back' : 'on the leaning sticks') : 'laid across the back', inside: 'inside', front: 'by the way in', back: 'at the back', left: 'on the left', right: 'on the right' }[b.side] || '')); if (b.how) body.append(el('p', 'quiet', `“${b.how}”`)); } }
    if (Q.camp) { body.append(el('h4', '', Q.camp.home ? 'Where he lives now' : 'His other place')); body.append(row('Where', { shore: 'above the stony shore', wood: 'under the big trees', marsh: 'on a dry hump in the marsh', ridge: 'below the high rocks' }[Q.camp.place] || 'far off'), row('Nights there', String(Q.camp.nights || 0)), row('Does the frog know?', Q.camp.known === 'saw' ? 'he has seen it' : Q.camp.known ? 'he has been told' : 'no')); for (const b of (Q.camp.built || []).slice(-5)) body.append(row(b.use, { over: b.up ? 'over the top' : b.lean ? (b.kind === 'sticks' ? 'leaning over the back' : 'on the leaning sticks') : 'laid across the back', inside: 'inside', front: 'by the way in', back: 'at the back', left: 'on the left', right: 'on the right' }[b.side] || '')); }
    if (Q.thought) { body.append(el('h4', '', 'Thinking')); body.append(el('q', '', `“${Q.thought.text}”`)); body.append(el('small', '', `${ago(Q.thought.at)}${Q.waiting ? ` · ${Q.waiting} to answer` : ''}`)); }
    if ((Q.interests || []).length) { body.append(el('h4', '', 'Into')); for (const i of Q.interests.slice(0, 5)) { body.append(row(i.name, dots(i.strength))); if (i.why) body.append(el('p', 'quiet', i.why)); } }
    if ((Q.did || []).length) { body.append(el('h4', '', 'What he has been doing')); for (const d of Q.did.slice(-4).reverse()) { lines(body, [[d.at, `${d.what[0].toUpperCase()}${d.what.slice(1)}. ${d.came}`]]); const b = watchButton(el, d, ago); if (b) body.lastElementChild.querySelector('.what').append(' ', b); } }
    quoteOf(body, n1, about(live.thoughts, /\b(quill|hedgehog)\b/i), 'Nothing about him lately.'); quoteOf(body, `${Q.name} (about ${n1})`, about(Q.thoughts, /\b(frog|mizzle)\b/i), 'Nothing he would admit to.');
    { const F2 = (live.folk || []).filter((f) => f.visits); if (F2.length) { body.append(el('h4', '', 'What he makes of the others')); for (const f of F2) body.append(row(`the ${f.kind}`, f.quill)); } }
    const lt = (Q.talks || []).at(-1);
    if (lt) { body.append(el('h4', '', 'Last chat with the frog')); for (const l of (lt.lines || []).slice(0, 3)) body.append(el('p', 'quiet', `${l.who === 'quill' ? Q.name : 'Frog'}: ${l.text}`)); }
    const more = el('button', 'more', 'open his full page'); more.addEventListener('click', () => openTab('Quill')); body.append(more);
  }
}
function openTab(name) { if (!$('journal').classList.contains('open')) $('open').click(); const b = [...$('tabs').children].find((c) => c.textContent === name); if (b) b.click(); closeSheet(); }
window.addEventListener('rf-mail', () => { if (pinned && mode === 'place:mailbox') draw(); });
function closeSheet() { pinned = false; peer(null); sheet.style.display = 'none'; }
window.addEventListener('rf-pick', (e) => { const w = e.detail && e.detail.who; if (!w) { if (pinned && e.detail && e.detail.empty) closeSheet(); return; } if (w.startsWith('book:')) choose(w.slice(5)); else if (w === 'case:books') choose(null); mode = w.startsWith('book:') ? 'case:books' : w; pinned = true; tip.style.display = 'none'; sheet.style.display = 'block'; draw(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
{ const q = $('qbubble'); if (q) q.addEventListener('click', () => window.dispatchEvent(new CustomEvent('rf-pick', { detail: { who: 'quill' } }))); } // the rest of what he was thinking is on his card

// ----- a page left open does not know that the island has been drawn anew. It looks now and then, and says so -----
{
  const mine = (document.querySelector('script[src*="world.js"]') || {}).src || '', ver = (t) => (/world\.js\?v=([0-9a-z]+)/.exec(t) || [])[1], had = ver(mine) || ver(document.documentElement.innerHTML); let hidAt = 0, note = null;
  const busy = () => { const a = document.activeElement; return pinned || (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)); };
  const look = async (back) => {
    if (!had || document.hidden || note) return; let now = null; try { const r = await fetch(`index.html?fresh=${Date.now()}`, { cache: 'no-store' }); if (r.ok) now = ver(await r.text()); } catch { return; }
    if (!now || now === had) return; const go = () => { const u = new URL(location.href); u.searchParams.set('n', now); location.replace(u.href); }; if (back && !busy() && new URL(location.href).searchParams.get('n') !== now) { go(); return; }
    note = el('button', '', 'The island has been updated. Tap to see it'); note.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(196px + env(safe-area-inset-bottom));z-index:4;padding:9px 18px;border-radius:999px;border:1px solid #b3c0b0;background:#fbf7ec;color:#3b3326;font:14px Georgia,serif;box-shadow:0 2px 10px rgba(0,0,0,.25);cursor:pointer;white-space:nowrap'; note.addEventListener('click', go); document.body.append(note);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) hidAt = Date.now(); else look(Date.now() - hidAt > 20_000); }); setInterval(() => look(false), 150_000);
}
