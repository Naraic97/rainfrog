// Who is on the island at this moment, and where: him, Quill, whoever has dropped by, and the owl if it is up in its tree. It goes by the same clock as the island itself,
// so it says what is really there to be seen. Pressing a name takes the view to them. The frog cannot change this file.
import { map, svg, MAP_BOUNDS } from './journey.js?v=20261221zzzzzzzzzzzzt';
import { thumb } from './thumbs.js?v=20261221zzzzzzzzzzzzt';
import * as life from './life.js?v=20261221zzzzzzzzzzzzt';
import { owlAt } from './owl.js?v=20261221zzzzzzzzzzzzt';
import { heronAt } from './heron-move.js?v=20261221zzzzzzzzzzzzt';
const KEEP = ['burrow', 'pond', 'puddle', 'hill', 'mailbox', 'workshop', 'radio', 'cafe', 'shrine', 'log', 'berrybush', 'bugpatch', 'wood', 'shore', 'marsh', 'stream', 'ridge', 'blackshore', 'grove', 'springs', 'vents', 'hollow', 'sands', 'heath', 'lake', 'peak', 'cove'];
const about = (ms) => { const m = Math.max(1, Math.round(ms / 60_000)); return m === 1 ? 'a minute' : `${m} minutes`; };
export function whereabouts(p) {
  const near = KEEP.map((k) => life.PLACES[k]).filter((q) => q && Number.isFinite(q.x) && !!q.isle === life.ashore(p)).map((q) => [Math.hypot(q.x - p.x, q.z - p.z), q.name]).sort((a, b) => a[0] - b[0])[0]; if (!near) return 'somewhere on the island';
  return near[0] < 3.6 ? `by ${near[1]}` : near[0] < 9 ? `not far from ${near[1]}` : `a good way out past ${near[1]}`;
}
export function whoIsHere(live, now) {
  if (!live || !live.sim || !live.sim.needs) return []; const sim = now - live.sim.t > 1000 && now - live.sim.t < 6 * 3600_000 ? life.advance(live.sim, now).state : live.sim; const out = [], seed = sim.seed || 1337, p = life.pose(sim, now), Q = live.quill, folk = (k) => (live.folk || []).find((f) => f.kind === k), called = (k) => { const f = folk(k); return f && f.visits ? `The ${f.name.replace(/^the /i, '')}` : `A ${k}`; };
  out.push({ who: 'frog', name: live.name || 'Mizzle', doing: p.sleeping && !p.away ? 'asleep in his burrow' : p.label || 'about', at: p });
  if (Q) { const q = life.quillAt(now, seed, { home: Q.home, doing: Q.doing, frog: p, frogListens: p.use === 'listen', meeting: !!p.withQuill }); out.push({ who: 'quill', name: Q.name || 'Quill', doing: q.label, where: whereabouts(q), at: q }); }
  const into = (k) => { const f = folk(k); return f && f.into && f.into[0] ? `taken up with ${f.into[0].name}` : k === 'beetle' ? 'dinner, if he is quick' : 'visiting'; };
  const v = life.visitorAt(now, seed); if (v && v.kind !== 'hedgehog') out.push({ who: `visitor:${v.kind}`, name: called(v.kind), doing: into(v.kind), where: whereabouts(v), left: v.end - now, at: v });
  const w = life.strayAt(sim, now); if (w) out.push({ who: `visitor:${w.kind}`, name: called(w.kind), doing: into(w.kind), where: whereabouts(w), left: w.end - now, at: w });
  const o = owlAt(now, seed, live.trees || {}); if (o) out.push({ who: 'visitor:owl', name: called('owl'), doing: o.perched ? `up in ${/^[aeiou]/.test(o.kind) ? 'an' : 'a'} ${o.kind} tree` : o.leaving ? 'flying off' : 'flying in', where: whereabouts(o), left: o.end - now, at: o });
  const h = live.heron, b = h && heronAt(h, now); if (b && !b.gone) out.push({ who: 'visitor:heron', name: 'A heron', doing: h.phase === 'leaving' ? 'flying off' : b.fly ? 'flying in' : h.phase === 'stalking' ? 'stalking' : h.phase === 'eating' ? 'swallowing something' : { sneak: 'after something in the grass', eye: 'looking at something in the grass', grab: 'after something in the grass', hold: 'with the toad in its beak', spit: 'shaking its head', wipe: 'wiping its beak on the grass', hop: 'flying over to other water', wade: 'wading', back: 'walking back to the water', swallow: 'swallowing something', rest: 'resting on one leg', preen: 'seeing to its feathers' }[b.do] || 'fishing', where: whereabouts(b), left: 0, at: b });
  return out;
}
// goes back to the island, with the view on whoever was pressed
const go = (who) => { const open = document.getElementById('open'), panel = document.getElementById('journal'); if (panel && panel.classList.contains('open') && open) open.click(); window.dispatchEvent(new CustomEvent('rf-follow', { detail: who })); };
const COLOUR = { frog: '#b98a55', quill: '#6b4a33', owl: '#f0ead8', robin: '#c2502e', mouse: '#8d857a', moth: '#cbb98f', toad: '#6f6a35', snail: '#c79a62', beetle: '#1d1d22', crab: '#5f7a4a', turtle: '#3c4a55', terrapin: '#4c4a2c', stranger: '#5a4a52', hare: '#ddd8cc', heron: '#8fa3b0', hedgehog: '#6b4a33' };
// everybody drawn on the map where they really are, with a name beside each that keeps clear of the others
function people(s, here) {
  for (const g of [...s.querySelectorAll('.who')]) g.remove(); const taken = [...s.querySelectorAll('text')].map((t) => [Number(t.getAttribute('x')), Number(t.getAttribute('y')), t.textContent.length * 0.9]);
  for (const h of here) { const p = h.at; if (!p || !Number.isFinite(p.x) || life.ashore(p)) continue; const kind = h.who.replace('visitor:', ''), name = h.name.replace(/^the /i, '').split(' with ')[0], wide = name.length * 1.05 + 0.6, x = p.x, z = p.z;
    const at = [[0, -2.3], [0, 3.6], [wide / 2 + 2, 0.6], [-wide / 2 - 2, 0.6], [0, -4.6], [0, 5.9]].map(([a, b]) => [Math.max(MAP_BOUNDS.x + wide / 2, Math.min(MAP_BOUNDS.x+MAP_BOUNDS.w-wide/2,x+a)), z + b]).find(([a, b]) => b > MAP_BOUNDS.z+1 && b < MAP_BOUNDS.z+MAP_BOUNDS.w-1 && !taken.some(([c, d, e]) => Math.abs(a - c) < (wide + e) / 2 && Math.abs(b - d) < 2)) || [x, z - 2.3]; taken.push([...at, wide], [x, z, 1.6]);
    const g = svg('g', { class: 'who', style: 'cursor:pointer' }); g.append(svg('circle', { cx: x, cy: z, r: 1.35, fill: COLOUR[kind] || '#7a6a55', stroke: '#fff6dc', 'stroke-width': 0.42 }), svg('text', { x: at[0], y: at[1], 'text-anchor': 'middle', 'font-size': 1.95, 'font-weight': 'bold', fill: '#16211a', stroke: '#f4f7ee', 'stroke-width': 0.6, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, name)); g.addEventListener('click', () => go(h.who)); s.append(g); }
}
export function renderWho(view, getLive, el, ago) {
  const both = el('div', 'entry whomap'), pic = el('div'), box = el('div'), list = el('div'), gone = el('p', 'quiet'); box.append(el('h2', '', 'Who is here now'), list, gone); both.append(pic, box); view.append(both); let was = '', s = null, land = '';
  function draw() {
    const live = getLive() || {}, now = Date.now(), here = whoIsHere(live, now), known = JSON.stringify([(live.sim || {}).found, (live.sim || {}).names]); if (!s || known !== land) { land = known; s = map(live,null,true); const me = s.querySelector('#jme'); if (me) me.remove(); s.setAttribute('aria-label', 'A map of the island, with everybody who is on it'); pic.replaceChildren(s); } people(s, here);
    const key = JSON.stringify(here.map((h) => [h.who, h.doing, h.where, Math.round((h.left || 0) / 60_000)])); if (key === was) return; was = key; list.replaceChildren();
    if (!here.length) { list.append(el('p', 'quiet', 'Looking…')); return; }
    for (const h of here) { const b = el('button', 'whorow'); b.type = 'button'; const dot = el('i'); dot.style.background = COLOUR[h.who.replace('visitor:', '')] || '#7a6a55';
      const t = el('span'); t.append(el('b', '', h.name), el('small', 'quiet', [h.doing, h.where, h.left > 0 ? `here for about ${about(h.left)} more` : ''].filter(Boolean).join(', '))); b.append(dot, t, el('span', 'op', 'Look')); b.addEventListener('click', () => go(h.who)); list.append(b); }
    const on = new Set(here.map((h) => h.who.replace('visitor:', ''))), away = [...(live.folk || []), ...(live.heronCard ? [live.heronCard] : [])].filter((f) => f.visits && f.last && !on.has(f.kind)).sort((a, b) => b.last - a.last); gone.textContent = away.length ? `Not here just now: ${away.map((f) => `the ${f.kind} (${ago(f.last)})`).join(', ')}.` : '';
  }
  draw(); const tick = setInterval(() => { if (!box.isConnected) clearInterval(tick); else draw(); }, 4000);
}
// every creature that comes to the island: who it is, how it gets on with him, and what has happened between them
export function renderFolk(view, live, el, ago) {
  const F = (live && live.folk) || [], cap = (t) => { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }, met = F.filter((f) => f.visits).sort((a, b) => (b.here ? 1 : 0) - (a.here ? 1 : 0) || (b.last || 0) - (a.last || 0)), not = F.filter((f) => !f.visits), Q = live && live.quill, name = (live && live.name) || 'Mizzle';
  if (!F.length) { view.append(el('p', 'quiet', 'Nobody has been heard of yet.')); return; }
  const card = (kind, title) => { const d = el('div', 'entry folk'); d.append(thumb({ creature: kind }), el('h2', '', title)); return d; }, how = { 'seen about': `${name} has seen it about.`, 'a stranger': `It is still a stranger to ${name}.` };
  if (Q) { const d = card('quill', Q.name || 'Quill'); d.append(el('p', '', `The hedgehog next door. He lives here, and has a tab of his own. He and ${name} ${Q.stage}.`)); const b = el('button', '', 'Go to him'); b.type = 'button'; b.addEventListener('click', () => go('quill')); d.append(b); view.append(d); }
  const bird = live.heronCard, times = (n) => (n === 1 ? 'once' : `${n} times`);
  const heron = () => { const f = bird, d = card('heron', `The ${f.name}`); d.append(el('p', '', f.about), el('p', 'quiet', `${f.here ? 'Here now' : `Last here ${ago(f.last)}`}. It has come ${times(f.visits)}.`), el('p', 'quiet', [f.saw ? `${name} has seen it.` : `${name} has not noticed it yet.`, f.hits ? `It has caught hold of him ${times(f.hits)}.` : '', f.won ? `He has driven it off ${times(f.won)}.` : '', f.fed ? `It has taken food from him ${times(f.fed)}.` : ''].filter(Boolean).join(' ')));
    if (f.here) { const b = el('button', '', 'Go and look'); b.type = 'button'; b.addEventListener('click', () => go('visitor:heron')); d.append(b); }
    const ul = el('ul', 'moments'); for (const x of (f.moments || []).slice(0, 4)) { const li = el('li', '', x.text.replace(/[.\s]*$/, '.')); li.append(el('small', '', ` ${ago(x.at)}`)); ul.append(li); } if (ul.children.length) d.append(ul); view.append(d); };
  if (bird && bird.visits && bird.here) heron();
  for (const f of met) { const d = card(f.kind, cap(f.name)); d.append(el('p', '', f.about), el('p', 'quiet', `${f.here ? 'Here now' : `Last here ${ago(f.last)}`}. It has come ${f.visits === 1 ? 'once' : `${f.visits} times`}.`), el('p', 'quiet', `${how[f.stage] || `To ${name} it is ${f.stage}.`}${f.quill ? ` Quill ${f.quill}.` : ''}`));
    if (f.here) { const b = el('button', '', 'Go and look'); b.type = 'button'; b.addEventListener('click', () => go(`visitor:${f.kind}`)); d.append(b); }
    const ul = el('ul', 'moments'), said = new Set(); for (const x of f.moments || []) { if (said.has(x.text) || said.size >= 4) continue; said.add(x.text); const li = el('li', '', `It ${x.text}`.replace(/[.\s]*$/, '.')); li.append(el('small', '', ` ${ago(x.at)}${x.seen ? '' : `, and ${name} did not see it`}`)); ul.append(li); } if (said.size) d.append(ul);
    if (f.said && f.said.text) d.append(el('p', 'q', `${name}: “${f.said.text}”`)); if (f.quillSaid && f.quillSaid.text) d.append(el('p', 'q', `Quill: “${f.quillSaid.text}”`)); view.append(d); }
  if (bird && bird.visits && !bird.here) heron();
  if (bird && !bird.visits) not.push(bird);
  if (not.length) { const d = el('div', 'entry'); d.append(el('h2', '', 'Not met yet')); for (const f of not) { const r = el('div', 'notmet'); r.append(thumb({ creature: f.kind }), el('span', '', `${cap(f.name)}. ${f.about}`)); d.append(r); } view.append(d); }
}
