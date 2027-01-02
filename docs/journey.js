// The Journey tab: what he is at now, his paths and his story, all in one place. It draws what the always-on part has worked out and adds nothing of its own.
// The frog cannot change this file.
import { K, coastInset } from './widen.js?v=20261221zzzzzzzzzzzzt';
import { PLACES, applyNames, LAND, farOut } from './life.js?v=20261221zzzzzzzzzzzzt';
import { HEATH, LAKE, ISLET, BROOKS, PEAK } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { planWords } from './planwords.js?v=20261221zzzzzzzzzzzzt';
import { aim, ofHim, planned, hisNames } from './matter.js?v=20261221zzzzzzzzzzzzt';
const CSS = `
.jy { color: #26302a; font-size: 15.5px; line-height: 1.5; margin: 0 -18px -20px; container-type: inline-size; } .jy p, .jy h2, .jy h3 { margin: 0; } .jy h2 { font-weight: normal; font-size: clamp(22px, 3.6cqw, 30px); line-height: 1.15; } .jy h3 { font-size: 16px; font-weight: bold; }
.jy section { padding: 26px 24px 28px; } .jy .now { background: #24392e; color: #f2f5ec; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(330px, 100%), 1fr)); gap: 18px 32px; align-items: center; } .jy .now svg { display: block; width: 100%; max-height: 400px; }
.jy .now dl { display: grid; grid-template-columns: 82px minmax(0, 1fr); gap: 9px 12px; margin: 14px 0 18px; } .jy dt { color: #c6d3c5; } .jy dd { margin: 0; overflow-wrap: anywhere; } .jy .where { color: #f0b98c; }
.jy .go { background: #d9752e; color: #1c1108; border: 0; border-radius: 8px; padding: 11px 18px; min-height: 44px; font: bold 15.5px Georgia, serif; cursor: pointer; }
.jy .stuck { background: #f3dcc6; } .jy .stuck h2 { color: #5a2a0c; } .jy .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 16px 28px; margin-top: 12px; }
.jy .paths { background: #ecf1e9; } .jy .story { background: #fbfcf8; padding-bottom: 50px; } .jy .key { display: flex; flex-wrap: wrap; gap: 5px 16px; font-size: 14px; margin: 12px 0 14px; } .jy .key span { display: inline-flex; gap: 6px; align-items: center; } .jy i.pip { display: block; box-sizing: border-box; height: 13px; border-radius: 3px; border: 2px solid; }
.jy .key i.pip { width: 18px; } .jy .done { background: #2f6146; border-color: #2f6146 !important; color: #fff; } .jy .next { background: #fff; border-color: #2f6146 !important; color: #1f4530; } .jy .later { background: #c3cebf; border-color: #c3cebf !important; color: #2b352e; }
.jy .path { border-top: 1px solid #b3c0b0; } .jy .path > button { width: 100%; background: none; border: 0; text-align: left; color: inherit; font: inherit; cursor: pointer; padding: 11px 0; min-height: 52px; display: flex; flex-wrap: wrap; gap: 5px 18px; align-items: center; } .jy .path b { flex: 1 1 170px; font-weight: normal; font-size: 19px; line-height: 1.2; }
.jy .pips { flex: 2 1 220px; display: flex; gap: 3px; } .jy .pips i { flex: 1 1 0; max-width: 28px; } .jy .st { flex: 1 1 170px; font-size: 14.5px; } .jy .busy { color: #9a3f0a; } .jy .ready { color: #2f5a41; } .jy .wait { color: #4f5c52; } .jy .op { flex: 0 0 44px; text-align: right; text-decoration: underline; font-size: 14.5px; color: #2f5a41; }
.jy .box { background: #fbfcf8; border-radius: 10px; padding: 16px 18px 18px; margin-bottom: 16px; } .jy .box .cols { margin: 0; } .jy .box h3 { font-weight: normal; font-size: 14px; color: #4f5c52; } .jy .box small { display: block; font-size: 14px; color: #4a564d; margin-top: 4px; } .jy .miss { background: #e3ecdf; border-radius: 8px; padding: 10px 14px; margin: 16px 0 14px !important; }
.jy .chips { display: flex; flex-wrap: wrap; gap: 7px; } .jy .chips span { border: 2px solid; border-radius: 6px; padding: 3px 9px; font-size: 13.5px; } .jy .foot { border-top: 1px solid #b3c0b0; padding-top: 14px; }
.jy .pick { display: flex; flex-wrap: wrap; gap: 6px; margin: 14px 0 16px; } .jy .pick button { border: 1px solid #2f6146; border-radius: 8px; padding: 8px 13px; min-height: 44px; font: 14.5px Georgia, serif; background: none; color: #1f4530; cursor: pointer; } .jy .pick button[aria-pressed=true] { background: #2f6146; color: #fff; }
.jy .day { border-top: 1px solid #c9d3c5; padding: 12px 0; } .jy .day h3 { font-weight: normal; font-size: 18px; margin-bottom: 6px; } .jy .ev { display: grid; grid-template-columns: 44px 76px minmax(0, 1fr); gap: 0 10px; align-items: baseline; padding: 4px 0; } .jy .ev time { font-size: 13.5px; color: #4f5c52; } .jy .ev p { overflow-wrap: anywhere; } .jy .ev b { font-size: 14px; } .jy .failed { color: #9a3f0a; } .jy .first, .jy .made { color: #2f6146; } .jy .found { color: #27566b; }
.jy .sub { margin: 18px 0 6px !important; } .jy .use { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 0 28px; } .jy .use li { border-top: 1px solid #dbe3d7; padding: 6px 0; font-size: 14.5px; } .jy .path .use b { font-weight: normal; font-size: 15px; line-height: 1.4; display: block; } .jy .use span { color: #4a564d; font-size: 14px; } .jy .use .got span { color: #2f6146; font-weight: bold; }
.jy .woods { background: #efe7d6; } .jy .wtop { display: grid; grid-template-columns: minmax(0, 170px) minmax(0, 1fr); gap: 6px 18px; align-items: center; margin-bottom: 14px; } .jy .wtop canvas { width: 100%; height: auto; } .jy .wtop h3 { font-size: 20px !important; color: #26302a !important; } .jy .use.one { grid-template-columns: 1fr; margin-top: 6px; } .jy .use b { font-weight: normal; display: block; }
.jy .explore { background: #d5e2dc; } .jy .ex { display: grid; grid-template-columns: minmax(0, 340px) minmax(0, 1fr); gap: 10px 28px; align-items: start; margin-top: 6px; } .jy .ex svg { width: 100%; display: block; margin-top: 14px; } .jy .spots { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 12px; } .jy .spot { background: #fbfcf8; border-radius: 10px; padding: 13px 15px; } .jy .spot h3 { font-weight: normal; font-size: 18px; } .jy .spot small { font-size: 13.5px; color: #4a564d; display: block; } .jy .spot p { margin: 6px 0; } @container (max-width: 700px) { .jy .ex { grid-template-columns: minmax(0, 1fr); } }
.jy .work { background: #f4f1e2; } .jy .proj { border-top: 1px solid #cfc9ac; padding: 14px 0 16px; margin-top: 14px; } .jy .proj h3 { font-size: 18px; font-weight: normal; overflow-wrap: anywhere; } .jy .proj .st { font-size: 14px; } .jy .proj .steps { list-style: none; margin: 10px 0 0; padding: 0; } .jy .proj .steps li { border-left: 3px solid #b9c4a6; padding: 2px 0 10px 12px; overflow-wrap: anywhere; } .jy .proj small { display: block; font-size: 14px; color: #4a564d; } .jy .proj .old { background: none; border: 0; padding: 6px 0; min-height: 44px; font: 14.5px Georgia, serif; text-decoration: underline; color: #1f4530; cursor: pointer; } .jy .put { font-size: 14.5px; margin-top: 12px !important; overflow-wrap: anywhere; }
.jy button:focus-visible { outline: 3px solid #d9752e; outline-offset: 2px; }
@media (max-width: 760px) { .jy { margin: 0 -14px -24px; } .jy section { padding: 20px 16px 24px; } }
`;
// how a thing that is mentioned is shown, with its picture: given by the page, so that this file does not need the models
let tag = null, pic = null; export const useTags = (f, p = null) => { tag = f; pic = p; };
let styled = false, open = null, pick = 'all', land = 'new', tree = null, steps = '', drawn = '', host = null;
const NS = 'http://www.w3.org/2000/svg', cap = (t) => { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }, list = (l) => (l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const word = (s) => new RegExp(`\\b(?:${s})\\b`, 'i');
export function svg(tag, o, text) { const e = document.createElementNS(NS, tag); for (const k of Object.keys(o)) e.setAttribute(k, o[k]); if (text) e.textContent = text; return e; }
// ---- the map: the land, the places he knows, and him
const SHAPE = {
  burrow: [['path', { d: 'M-2.2 .9C-2-2.2 2-2.2 2.2 .9Z', fill: '#7b5b3f' }], ['path', { d: 'M-.8 .9C-.7-.7 .7-.7 .8 .9Z', fill: '#2c2119' }]], workshop: [['path', { d: 'M-2.7-.6L0-2.5L2.7-.6Z', fill: '#8a4b32' }], ['rect', { x: -2.1, y: -0.6, width: 4.2, height: 2, fill: '#d9b98a' }]],
  cafe: [['path', { d: 'M-2.5-.6L0-2.4L2.5-.6Z', fill: '#b5483a' }], ['rect', { x: -2, y: -0.6, width: 4, height: 1.9, fill: '#efe6d2' }]], pond: [['ellipse', { rx: 3, ry: 2.6, fill: '#5f97a3' }]], puddle: [['ellipse', { rx: 1.6, ry: 1, fill: '#6ea3ac' }]], hill: [['path', { d: 'M-2.4 .9C-1.8-2 1.8-2 2.4 .9Z', fill: '#6f905d' }]], shrine: [['path', { d: 'M-1 .9L0-1.3L1 .9Z', fill: '#e2decf' }]], berrybush: [['circle', { r: 1.2, fill: '#4f7446' }], ['circle', { cx: -0.4, cy: -0.3, r: 0.25, fill: '#a8324a' }], ['circle', { cx: 0.4, cy: 0.3, r: 0.25, fill: '#a8324a' }]],
};
// what the ground is there, once he has been
const line = (L) => L.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.z.toFixed(1)}`).join(''), GROUND = { meadow: [['ellipse',{cx:-40,cy:6,rx:4.0,ry:6.4,fill:'#a1b46a'}]], peak: [[10.4, '#8b8d85'], [7.4, '#9fa19b'], [4.4, '#b9bcb8'], [2, '#eef1f2']].map(([r, fill]) => ['circle', { cx: PEAK.x, cy: PEAK.z, r, fill }]), heath: [['ellipse', { cx: HEATH.x, cy: HEATH.z, rx: 5.6, ry: 7.4, fill: '#9a8199' }]], lake: [...BROOKS.map((b) => ['path', { d: line(b), fill: 'none', stroke: '#5f97a3', 'stroke-width': 0.8 }]), ['ellipse', { cx: LAKE.x, cy: LAKE.z, rx: LAKE.rx, ry: LAKE.rz, fill: '#5f97a3' }], ['circle', { cx: ISLET.x, cy: ISLET.z, r: ISLET.r, fill: '#7f9f6d' }]] };
// Follow the same coastline as the 3D terrain and pathfinding rather than
// continuing to show a circle that fills in the two new coves.
const landOutline=Array.from({length:360},(_,i)=>{const a=i/360*Math.PI*2,r=LAND.r-coastInset(Math.atan2(Math.sin(a),Math.cos(a)));return {x:LAND.x+r*Math.cos(a),z:LAND.z+r*Math.sin(a)};});
const coastPath=line(landOutline)+'Z',mapR=LAND.r+2.4;
export function map(L, all = null) {
  const s = svg('svg', { viewBox: `${LAND.x-mapR} ${LAND.z-mapR} ${mapR*2} ${mapR*2}`, role: 'img', 'aria-label': 'A map of the island, with where he is', 'font-family': 'Georgia, serif', 'font-size': 1.95 }), sim = (L && L.sim) || {}; applyNames(sim);
  s.append(svg('path', { d: coastPath, transform:'translate(.3 1.2)', fill:'#182820' }), svg('path', {d:coastPath,fill:all?'#7f9f6d':'#55705c'}));
  // the ground he has walked is light, and what he has not come to yet stays dark
  const cut = svg('clipPath', { id: 'jland' }), walked = svg('g', { 'clip-path': 'url(#jland)' }); cut.append(svg('path', {d:coastPath})); s.append(cut, walked);
  if (!all) { walked.append(svg('circle', { r: 23.4 * K, fill: '#7f9f6d' })); for (const k of Object.keys(sim.trod || {})) { const [x, z] = k.split(',').map((v) => Number(v) * 8 + 4); if (farOut({ x, z })) walked.append(svg('circle', { cx: x, cy: z, r: 6.4, fill: '#7f9f6d' })); } for (const id of sim.found || []) if (PLACES[id] && PLACES[id].west) walked.append(svg('circle', { cx: PLACES[id].x, cy: PLACES[id].z, r: 9, fill: '#7f9f6d' })); }
  for (const [id, ground] of Object.entries(GROUND)) if ((sim.found || []).includes(id)) for (const [t, o] of ground) walked.append(svg(t, o));
  s.append(svg('circle', { r: 14.4 * K, fill: '#a3c08d' }));
  const seen = [...Object.keys(SHAPE).filter((id) => !PLACES[id].wild), ...(sim.found || [])].filter((id) => PLACES[id] && !PLACES[id].isle && !PLACES[id].thing), drop = { pond: 0.6, burrow: 2.6, cafe: -3, workshop: 3.4, puddle: 2.8, stream: -2.2 }, side = { puddle: -1.4, berrybush: 1.6, stream: -3.5 }, words = [];
  for (const id of seen) { const q = PLACES[id], g = svg('g', { transform: `translate(${q.x} ${q.z})` }); for (const [t, o] of SHAPE[id] || [['circle', { r: 0.6, fill: '#e2decf' }]]) g.append(svg(t, o)); words.push(svg('text', { x: q.x + (side[id] || 0), y: q.z + (drop[id] === undefined ? 3 : drop[id]), 'text-anchor': 'middle', fill: '#16211a' }, (sim.names || {})[id] || q.name.replace(/^the (?:internet |offering |pond )?/, ''))); s.append(g); }
  if (all) { s.append(...words); return s; }
  const me = svg('g', { id: 'jme' }); for (const [t, o] of [['circle', { r: 2.4, fill: 'none', stroke: '#fff6dc', 'stroke-width': 0.32 }], ['ellipse', { rx: 1.5, ry: 1.25, fill: '#b98a55' }], ['ellipse', { cy: 0.45, rx: 1, ry: 0.7, fill: '#ead2a6' }], ['circle', { cx: -0.55, cy: -0.8, r: 0.34, fill: '#1c1712' }], ['circle', { cx: 0.55, cy: -0.8, r: 0.34, fill: '#1c1712' }]]) me.append(svg(t, o));
  s.append(me, ...words); return s;
}
const near = (p) => Object.entries(PLACES).filter(([, q]) => !q.wild).map(([id, q]) => [Math.hypot(q.x - p.x, q.z - p.z), q.name, id]).sort((a, b) => a[0] - b[0])[0];
// what changes from one moment to the next, put in place without drawing the rest again
export function journeyNow(L, s, ago) {
  const $ = (id) => document.getElementById(id); if (!$('jnow') || !s) return;
  const put = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; }, away = s.x > 45, n = near(s), J = (L && L.journey) || {}, th = ((L && L.thoughts) || []).at(-1), q = ((L && L.sim && L.sim.queue) || [])[0];
  put('jnow', cap(s.label)); put('jwhere', away ? 'Away over the water' : n[0] < 4 ? `By ${n[1]}` : 'Out on the island');
  const me = $('jme'); if (me) { me.setAttribute('transform', `translate(${s.x} ${s.z})`); me.style.display = away ? 'none' : ''; }
  put('jmind', th ? `“${th.text}” (${ago(th.at)})` : 'Nothing just now.');
  put('jlast', J.last ? `${cap(ofHim(aim(`tried ${J.last.tried}`)))}, ${ago(J.last.at)}. ${J.last.failed ? 'It did not work. ' : ''}${J.last.came}` : 'Nothing with his hands lately.');
  put('jnext', !q ? 'Nothing planned.' : `${cap(planned(planWords(q), hisNames(L)))}.`);
}
// which of his interests and skills belong to which path: the first one that fits has them, and the rest are about company
export function share(P, all) { const out = Object.fromEntries(P.map((p) => [p.id, []])), rest = []; for (const x of all) { const p = P.find((q) => word(q.like).test(x.name) && !(q.not && word(q.not).test(x.name))); (p ? out[p.id] : rest).push(x); } return [out, rest]; }
const cache = (o) => JSON.stringify(o);
export function renderJourney(view, L, data, status, el, ago, close) {
  if (!styled) { styled = true; const c = document.createElement('style'); c.textContent = CSS; document.head.append(c); }
  const J = L && L.journey; if (!J || !J.paths) { drawn = ''; view.replaceChildren(el('p', 'quiet', L ? 'His journey is not here yet. It comes with the next update of the part of him that is always on.' : 'Waiting to hear from him.')); return; }
  const ints = new Map(), add = (i) => { const k = String(i.name || '').toLowerCase(); if (k && !ints.has(k)) ints.set(k, i); }, mem = data.interests || {}, wake = (data.abilities && data.abilities.wake) || 0;
  for (const i of mem.interests || []) if (!wake || !i.last || i.last >= wake - 12) add(i); for (const i of L.interests || []) if (!(mem.interests || []).some((x) => String(x.name).toLowerCase() === String(i.name).toLowerCase())) add(i);
  const P = J.paths, [into] = share(P, [...ints.values()].sort((a, b) => (b.strength || 0) - (a.strength || 0) || (b.last || 0) - (a.last || 0))), skills = L.skills || [], [good, company] = share(P, skills);
  if (open === null) open = (P.find((p) => J.key && p.steps.some((s) => s.is === 'next' && s.label === J.key.label)) || P.find((p) => p.tone === 'busy') || P[0]).id;
  const key = cache([L.projects || 0, steps, J.paths, J.key, J.stuck, J.story.length, (L.news || []).length, (J.story.at(-1) || {}).at, J.count, [...ints.keys()], skills.map((k) => [k.name, k.level]), (L.sim && L.sim.found) || [], J.places && J.places.count, open, pick, land, tree, L.woods || 0]);
  if (key === drawn && host && host.isConnected) { journeyNow(L, status, ago); return; }
  const focus = document.activeElement && document.activeElement.id, top = view.parentElement ? view.parentElement.scrollTop : 0; drawn = key;
  const again = () => renderJourney(view, L, data, status, el, ago, close), btn = (id, f) => { const b = el('button'); b.type = 'button'; b.id = id; b.addEventListener('click', f); return b; }, root = el('div', 'jy');
  // now
  { const s = el('section', 'now'), d = el('div'), dl = el('dl'), w = el('p', 'where'), h = el('h2'), go = btn('jgo', close); w.id = 'jwhere'; h.id = 'jnow'; go.className = 'go'; go.textContent = 'Go and watch him';
    for (const [t, id] of [['His mind', 'jmind'], ['Last try', 'jlast'], ['Next', 'jnext']]) { const v = el('dd'); v.id = id; dl.append(el('dt', '', t), v); }
    d.append(w, h, dl, go); s.append(map(L), d); root.append(s); }
  // what he has taken on himself, and each thing he has done for it. A server that does not know of it yet says nothing, and nothing is shown
  if (Array.isArray(L.projects)) { const s = el('section', 'work'), at = L.projects.filter((p) => p.is === 'open'), rest = [['aside', 'Set aside'], ['done', 'Finished'], ['gone', 'Let go']], end = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`); s.append(el('h2', '', 'What he\'s working on'));
    if (!at.length) s.append(el('p', '', 'Nothing just now. He takes something on only when he wants to, and in his own words.'));
    for (const p of at) { const d = el('div', 'proj'), n = p.count || p.steps.length, all = steps === p.id, show = p.steps.slice().reverse().slice(0, all ? 12 : 3), u = el('ul', 'steps'); d.append(el('h3', '', `“${end(p.name)}”`)); if (p.why) d.append(el('p', '', `Why: “${end(p.why)}”`));
      d.append(el('p', `st ${p.same ? 'busy' : p.keen ? 'ready' : 'wait'}`, `Taken on ${ago(p.at)}. ${!n ? 'Not begun yet.' : `${n} ${n === 1 ? 'thing' : 'things'} done for it.`}${p.same ? ` The last came out the same ${p.same} times.` : p.keen ? ' He\'s really into it.' : ''}`)); if (p.lacks.length) d.append(el('p', 'put', `He says he's missing: ${list(p.lacks)}.`));
      for (const x of show) { const li = el('li'); li.append(el('div', '', end(cap(x.did))), el('small', '', [x.came ? end(x.came) : '', ago(x.at)].filter(Boolean).join(' '))); u.append(li); } if (show.length) d.append(u);
      if (p.steps.length > 3) { const b = btn(`jk-${p.id}`, () => { steps = all ? '' : p.id; again(); }); b.className = 'old'; b.textContent = all ? 'Show less' : 'Show more of what he did'; d.append(b); } s.append(d); }
    for (const [is, t] of rest) { const l = L.projects.filter((p) => p.is === is).slice(-6).reverse(); if (l.length) s.append(el('p', 'put', `${t}: ${l.map((p) => `“${p.name}”${p.end ? ` (${p.end})` : ''}`).join('; ')}.`)); } root.append(s); }
  if (J.stuck.length) { const s = el('section', 'stuck'), c = el('div', 'cols'); for (const x of J.stuck) { const d = el('div'); d.append(el('h3', '', x.title), el('p', '', x.text)); c.append(d); } s.append(el('h2', '', 'Where he is stuck'), c); root.append(s); }
  // his paths
  { const s = el('section', 'paths'), k = el('div', 'key'); s.append(el('h2', '', J.key ? `${cap(J.key.label)} would move ${J.key.helps.length} paths on` : 'His paths'), el('p', '', `${J.count[0]} of ${J.count[1]} crafts found out so far. He is not shown any of this.`));
    for (const [c, t] of [['done', 'Done'], ['next', 'Next'], ['later', 'Not yet']]) { const x = el('span'); x.append(el('i', `pip ${c}`), t); k.append(x); } s.append(k);
    for (const p of P) {
      const on = open === p.id, box = el('div', 'path'), b = btn(`jp-${p.id}`, () => { open = on ? '' : p.id; again(); }), pips = el('span', 'pips'); b.setAttribute('aria-expanded', String(on)); pips.setAttribute('aria-hidden', 'true'); for (const x of p.steps) pips.append(el('i', `pip ${x.is}`));
      b.append(el('b', '', p.title), pips, el('span', `st ${p.tone}`, p.status), el('span', 'op', on ? 'Close' : 'Open')); box.append(b);
      if (on) {
        const d = el('div', 'box'), c = el('div', 'cols'), I = into[p.id], S = good[p.id].slice().sort((a, z) => z.level - a.level), col = (t, main, small) => { const x = el('div'); x.append(el('h3', '', t), el('p', '', main)); if (small) x.append(el('small', '', small)); c.append(x); };
        const why = I.find((i) => i.why);
        col('What he\'s into →', I.length ? cap(list(I.slice(0, 4).map((i) => (/quill|kipling/i.test(i.name) ? i.name : i.name.toLowerCase())))) : 'Nothing on this path lately', why ? `“${why.why}”` : '');
        col('What he knows most about →', S.length ? cap(list(S.slice(0, 4).map((x) => x.name.toLowerCase()))) : 'Nothing on this path yet', p.tried && p.tried.n ? `${p.tried.n} ${p.tried.n === 1 ? 'try' : 'tries'} with his hands lately` : '');
        col('What he\'s made →', p.made.length ? `${p.made.length} ${p.made.length === 1 ? 'thing' : 'things'}, shown below` : 'Nothing yet', '');
        col('What comes next', p.next ? cap(p.next) : 'Every craft on this path is found out', p.after.length ? `After that: ${p.after.join(', ')}` : '');
        d.append(c); if (p.missing) { const m = el('p', 'miss'); m.append(el('strong', '', 'What\'s missing: '), p.missing); d.append(m); }
        const chips = el('div', 'chips'); if (!p.missing) chips.style.marginTop = '14px'; for (const x of p.steps) { const e = el('span', x.is, x.label + (x.is === 'next' ? ' (next)' : '')); if (x.by) e.title = `Shown by: ${x.by}`; chips.append(e); } d.append(chips);
        if (p.made.length) { const tags = el('div', 'tags'); for (const n of p.made) { if (/ on his wall$/.test(n)) tags.append(el('span', 'ttag plain', cap(n))); else tags.append(tag ? tag(L, el, n) : el('span', 'ttag plain', cap(n))); } d.append(el('h3', 'sub', 'What he has made, and where it is'), tags); }
        if ((p.use || []).length) { const u = el('ul', 'use'); for (const x of p.use) { const li = el('li', x.has ? 'got' : ''); li.append(el('b', '', cap(x.what)), el('span', '', x.has ? 'he has some' : !x.where.length ? 'not to be had just now' : `${x.known ? 'by' : 'he has not been there yet:'} ${x.where.join(' and ')}`)); u.append(li); } d.append(el('h3', 'sub', 'What it is made from, and where it is'), u); }
        if ((p.helps || []).length) { const u = el('ul', 'use'); for (const x of p.helps) { const li = el('li', x.is ? 'got' : ''); li.append(el('b', '', cap(x.what)), el('span', '', `helps with ${x.to} (${x.path})`)); u.append(li); } d.append(el('h3', 'sub', 'How it helps his other paths'), u); } box.append(d);
      }
      s.append(box);
    }
    if (company.length) s.append(el('p', 'foot', `About company, and not making: ${list(company.map((x) => x.name.toLowerCase()))}.`)); root.append(s); }
  // every wood: what it is good for, where it lets him down, and which of that he has found out
  if (Array.isArray(L.woods) && L.woods.length) { const W = L.woods, s = el('section', 'woods'), row = el('div', 'pick'), knows = (x) => x.props.filter((p) => p.at).length, all = W.reduce((n, x) => n + x.props.length, 0), got = W.reduce((n, x) => n + knows(x), 0); if (!tree || !W.some((x) => x.id === tree)) tree = W.slice().sort((a, b) => knows(b) - knows(a))[0].id;
    s.append(el('h2', '', 'What each wood is like'), el('p', '', `He has found out ${got} of ${all} things about them. He is not shown the rest.`)); for (const x of W) { const b = btn(`jt-${x.id}`, () => { tree = x.id; again(); }); b.textContent = x.name; b.setAttribute('aria-pressed', String(tree === x.id)); row.append(b); } s.append(row);
    const x = W.find((q) => q.id === tree), d = el('div', 'box'), top2 = el('div', 'wtop'), words = el('div'), c = el('div', 'cols'); if (pic) top2.append(pic({ id: `wood-${x.id}`, name: `${x.id} stick`, model: { rope: { k: 'cord', as: 'pile', n: 1, dry: 1, kinds: [x.id] } } })); words.append(el('h3', '', x.name), el('p', '', x.about), el('small', '', `${x.trees} on the island${x.near.length ? `, mostly by ${x.near.join(' and ')}` : ''}`)); top2.append(words); d.append(top2);
    for (const [good, t] of [[true, 'Strengths'], [false, 'Drawbacks']]) { const q = el('div'), u = el('ul', 'use one'); q.append(el('h3', '', t)); for (const p of x.props.filter((y) => y.good === good)) { const li = el('li', p.at ? 'got' : ''); li.append(el('b', '', p.text), el('span', '', p.at ? `He found out ${ago(p.at)}` : 'He has not found out yet')); if (p.at && p.how) li.append(el('small', '', `“${p.how}”`)); u.append(li); } q.append(u); c.append(q); } d.append(c); s.append(d); root.append(s); }
  // where he has been, and what is still out there
  if (J.places) { const W = J.places, s = el('section', 'explore'), g = el('div', 'ex'), right = el('div'), row = el('div', 'pick'), sets = { new: ['Not found yet', W.list.filter((p) => p.wild && !p.been)], been: ['Been there', W.list.filter((p) => p.wild && p.been)], home: ['Near home', W.list.filter((p) => !p.wild)] };
    if (!sets[land] || !sets[land][1].length) land = sets.new[1].length ? 'new' : 'been'; s.append(el('h2', '', `He has found ${W.count[0]} of the ${W.count[1]} wild places`));
    for (const [k, [t, l]] of Object.entries(sets)) { if (!l.length) continue; const b = btn(`jw-${k}`, () => { land = k; again(); }); b.textContent = `${t} (${l.length})`; b.setAttribute('aria-pressed', String(land === k)); row.append(b); }
    const u = el('div', 'spots'); for (const p of sets[land][1]) { const d = el('div', 'spot'); d.append(el('h3', '', cap(p.his || p.name)), el('small', '', p.been ? [p.his ? p.name : '', p.way, p.wild ? 'he has been there' : ''].filter(Boolean).join(', ') : 'he has not been there')); if (p.has.length) d.append(el('p', '', cap(list(p.has)) + '.')); if (p.serves.length) d.append(el('small', '', `Good for: ${p.serves.join(' · ')}`)); u.append(d); }
    right.append(row, u); g.append(map(L, W.list), right); s.append(g); root.append(s); }
  // his story, newest first
  { const s = el('section', 'story'), row = el('div', 'pick'), names = { first: 'First', made: 'Made', failed: 'Failed', found: 'Found out', told: 'Heard', read: 'Read', island: 'Island' }; s.append(el('h2', '', 'His story so far'));
    for (const [k, t] of [['all', 'Everything'], ['first', 'Firsts'], ['made', 'Made'], ['failed', 'Failures'], ['found', 'Discoveries'], ['told', 'From friends'], ['read', 'From books'], ...((L.news || []).length ? [['island', 'Island news']] : [])]) { const b = btn(`jf-${k}`, () => { pick = k; again(); }); b.textContent = t; b.setAttribute('aria-pressed', String(pick === k)); row.append(b); } s.append(row);
    let day = null, box = null; const evs = [...J.story, ...((L.news || []).map((n) => ({ at: n.at, kind: 'island', text: n.say })))].sort((a, b) => a.at - b.at).filter((e) => pick === 'all' || e.kind === pick).slice().reverse(); if (!evs.length) s.append(el('p', '', 'Nothing of that kind yet.'));
    for (const e of evs) { const t = new Date(e.at), k = t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }); if (k !== day) { day = k; box = el('div', 'day'); box.append(el('h3', '', k)); s.append(box); } const r = el('div', 'ev'); r.append(el('time', '', t.toISOString().slice(11, 16)), el('b', e.kind, names[e.kind] || cap(e.kind)), el('p', '', e.text)); box.append(r); }
    root.append(s); }
  host = root; view.replaceChildren(root); if (view.parentElement) view.parentElement.scrollTop = top; if (focus && /^j[pfgwkt]/.test(focus)) { const f = document.getElementById(focus); if (f) f.focus({ preventScroll: true }); }
  journeyNow(L, status, ago);
}
