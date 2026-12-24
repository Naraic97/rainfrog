// Who is on the island at this moment, and where: him, Quill, whoever has dropped by, and the owl if it is up in its tree. It goes by the same clock as the island itself,
// so it says what is really there to be seen. Pressing a name takes the view to them. The frog cannot change this file.
import * as life from './life.js?v=20261221zzzzzzzv';
import { owlAt } from './owl.js?v=20261221zzzzzzzv';
import { heronAt } from './heron-move.js?v=20261221zzzzzzzv';
const KEEP = ['burrow', 'pond', 'puddle', 'hill', 'mailbox', 'workshop', 'radio', 'cafe', 'shrine', 'log', 'berrybush', 'bugpatch', 'wood', 'shore', 'marsh', 'stream', 'ridge', 'blackshore', 'grove', 'springs', 'vents', 'hollow'];
const about = (ms) => { const m = Math.max(1, Math.round(ms / 60_000)); return m === 1 ? 'a minute' : `${m} minutes`; };
export function whereabouts(p) {
  const near = KEEP.map((k) => life.PLACES[k]).filter((q) => q && Number.isFinite(q.x) && !!q.isle === life.ashore(p)).map((q) => [Math.hypot(q.x - p.x, q.z - p.z), q.name]).sort((a, b) => a[0] - b[0])[0]; if (!near) return 'somewhere on the island';
  return near[0] < 3.6 ? `by ${near[1]}` : near[0] < 9 ? `not far from ${near[1]}` : `a good way out past ${near[1]}`;
}
export function whoIsHere(live, now) {
  if (!live || !live.sim || !live.sim.needs) return []; const sim = now - live.sim.t > 1000 && now - live.sim.t < 6 * 3600_000 ? life.advance(live.sim, now).state : live.sim; const out = [], seed = sim.seed || 1337, p = life.pose(sim, now), Q = live.quill, folk = (k) => (live.folk || []).find((f) => f.kind === k), called = (k) => { const f = folk(k); return f && f.visits ? `The ${f.name.replace(/^the /i, '')}` : `A ${k}`; };
  out.push({ who: 'frog', name: live.name || 'Mizzle', doing: p.sleeping && !p.away ? 'asleep in his burrow' : p.label || 'about', at: p });
  if (Q) { const q = life.quillAt(now, seed, { home: Q.home, doing: Q.doing, frog: p, frogListens: p.use === 'listen', meeting: p.use === 'greet' }); out.push({ who: 'quill', name: Q.name || 'Quill', doing: q.label, where: whereabouts(q), at: q }); }
  const into = (k) => { const f = folk(k); return f && f.into && f.into[0] ? `taken up with ${f.into[0].name}` : k === 'beetle' ? 'dinner, if he is quick' : 'visiting'; };
  const v = life.visitorAt(now, seed); if (v && v.kind !== 'hedgehog') out.push({ who: `visitor:${v.kind}`, name: called(v.kind), doing: into(v.kind), where: whereabouts(v), left: v.end - now, at: v });
  const w = life.strayAt(sim, now); if (w) out.push({ who: `visitor:${w.kind}`, name: called(w.kind), doing: into(w.kind), where: whereabouts(w), left: w.end - now, at: w });
  const o = owlAt(now, seed, live.trees || {}); if (o) out.push({ who: 'visitor:owl', name: called('owl'), doing: o.perched ? `up in ${/^[aeiou]/.test(o.kind) ? 'an' : 'a'} ${o.kind} tree` : o.leaving ? 'flying off' : 'flying in', where: whereabouts(o), left: o.end - now, at: o });
  const h = live.heron, b = h && heronAt(h, now); if (b && !b.gone) out.push({ who: 'visitor:heron', name: 'A heron', doing: h.phase === 'leaving' ? 'flying off' : b.fly ? 'flying in' : h.phase === 'stalking' ? 'stalking' : h.phase === 'eating' ? 'swallowing something' : 'fishing', where: whereabouts(b), left: 0, at: b });
  return out;
}
export function renderWho(view, getLive, el, ago) {
  const box = el('div', 'entry'), list = el('div'), gone = el('p', 'quiet'); box.append(el('h2', '', 'WHO IS HERE NOW'), list, gone); view.append(box); let was = '';
  const go = (who) => { const open = document.getElementById('open'), panel = document.getElementById('journal'); if (panel && panel.classList.contains('open') && open) open.click(); window.dispatchEvent(new CustomEvent('rf-follow', { detail: who })); };
  function draw() {
    const live = getLive() || {}, now = Date.now(), here = whoIsHere(live, now), key = JSON.stringify(here.map((h) => [h.who, h.doing, h.where, Math.round((h.left || 0) / 60_000)])); if (key === was) return; was = key; list.replaceChildren();
    if (!here.length) { list.append(el('p', 'quiet', 'Looking…')); return; }
    for (const h of here) { const b = el('button', 'whorow'); b.type = 'button'; b.style.cssText = 'display:flex;width:100%;gap:10px;align-items:center;justify-content:space-between;text-align:left;font:inherit;color:inherit;background:rgba(255,255,255,.35);border:1px solid #b9c4b7;border-radius:12px;padding:9px 13px;margin:0 0 7px;cursor:pointer';
      const t = el('span'); t.append(el('b', '', h.name), el('small', 'quiet', [h.doing, h.where, h.left > 0 ? `here for about ${about(h.left)} more` : ''].filter(Boolean).join(', '))); t.lastChild.style.cssText = 'display:block;margin-top:2px'; b.append(t, el('span', 'quiet', 'look')); b.addEventListener('click', () => go(h.who)); list.append(b); }
    const on = new Set(here.map((h) => h.who.replace('visitor:', ''))), away = (live.folk || []).filter((f) => f.visits && f.last && !on.has(f.kind)).sort((a, b) => b.last - a.last); gone.textContent = away.length ? `Not here just now: ${away.map((f) => `the ${f.kind} (${ago(f.last)})`).join(', ')}.` : '';
  }
  draw(); const tick = setInterval(() => { if (!box.isConnected) clearInterval(tick); else draw(); }, 4000);
}
