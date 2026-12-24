// The Interests tab: what he is into now, which way each is going, and what he has really done about it. The frog cannot change this file.
import { mentions } from './life.js?v=20261221zzzzzzzw';
const num = (n) => '\u25cf'.repeat(n) + '\u25cb'.repeat(5 - n);
// a small line of how strong it has been, reflection by reflection
function spark(history) {
  const h = (history || []).slice(-24); if (h.length < 4 || h.every((x) => x[1] === h[0][1])) return null;
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), l = document.createElementNS(NS, 'polyline'), W = 120, H = 22;
  const set = (e, o) => { for (const k of Object.keys(o)) e.setAttribute(k, o[k]); };
  set(s, { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' }); s.style.cssText = 'display:block;margin:4px 0 2px;color:#6f8a6d';
  set(l, { points: h.map((x, i) => `${(2 + (i / (h.length - 1)) * (W - 4)).toFixed(1)},${(H - 3 - ((x[1] - 1) / 4) * (H - 6)).toFixed(1)}`).join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  s.append(l); return s;
}
function trend(i, wake) {
  const h = i.history || []; if (wake && i.first >= wake - 4) return 'new';
  const last = h.slice(-1)[0], before = h.slice(-6)[0]; if (!last || !before) return 'steady';
  return last[1] > before[1] ? 'growing' : last[1] < before[1] ? 'fading' : 'steady';
}
// what he has done about it lately, newest first (thinking about it does not count)
function doings(name, L) {
  const hit = (t) => mentions(String(t || ''), name);
  return [
    ...(L.lessons || []).map((x) => ({ at: x.at, t: x.text, s: `${x.by === 'hands' ? 'Tried' : x.by === 'radio' ? 'Heard' : x.by === 'page' ? 'Read' : 'Was told'}: ${String(x.text || '').split(':')[0]}` })),
    ...(L.art || []).map((x) => ({ at: x.at, t: `${x.title} ${x.what || ''}`, s: `Drew \u201c${x.title}\u201d` })),
    ...(L.events || []).filter((x) => ['make', 'browse', 'radio', 'found'].includes(x.kind)).map((x) => ({ at: x.t, t: `${x.label} ${x.text || ''}`, s: x.label.charAt(0).toUpperCase() + x.label.slice(1) })),
  ].filter((x) => x.at && hit(x.t)).sort((a, b) => b.at - a.at).filter((x, i, a) => a.findIndex((y) => y.s.replace(/^\w+:? /, '').slice(0, 24) === x.s.replace(/^\w+:? /, '').slice(0, 24)) === i).slice(0, 2);
}
export function renderInterestsTab(view, data, L, el, ago, merge) {
  const d = data.interests, wake = (data.abilities && data.abilities.wake) || 0, all = merge(d.interests || []);
  const now = all.filter((i) => !wake || i.last >= wake - 3), past = all.filter((i) => !now.includes(i));
  const known = new Set((d.interests || []).map((x) => x.name.toLowerCase())), fresh = (L.interests || []).filter((x) => !known.has(String(x.name).toLowerCase()));
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  if (d.wants && d.wants.length) { const w = el('div', 'entry'); w.append(el('h2', '', 'WHAT HE WANTS')); for (const x of d.wants) w.append(el('p', '', cap(x.text))); view.append(w); }
  if (!now.length && !fresh.length) view.append(el('p', '', 'Nothing yet. He has not said he is interested in anything.'));
  for (const i of now) {
    const b = el('div', 'entry'); b.append(el('h2', '', cap(i.name)), el('p', 'k', `${num(i.strength || 1)} \u00b7 ${trend(i, wake)}`));
    const sp = spark(i.history); if (sp) b.append(sp);
    if (i.why) b.append(el('p', 'quiet', i.why));
    const did = doings(i.name, L);
    if (did.length) for (const x of did) b.append(el('p', 'k', `${x.s.length > 110 ? x.s.slice(0, 107) + '...' : x.s} (${ago(x.at)})`)); else b.append(el('p', 'k', 'Only thinking about it lately.'));
    view.append(b);
  }
  if (fresh.length) { const b = el('div', 'entry'); b.append(el('h2', '', 'JUST CAUGHT HIS EYE')); for (const i of fresh) { b.append(el('p', '', cap(i.name))); if (i.why) b.append(el('p', 'quiet', i.why)); } view.append(b); }
  if (past.length) { const b = el('div', 'entry'); b.append(el('h2', '', 'GONE QUIET'), el('p', 'quiet', past.map((i) => i.name).join(' \u00b7 ')), el('p', 'k', 'Any of these can come back if something stirs it.')); view.append(b); }
  if (d.pastWants && d.pastWants.length) { const b = el('details', 'entry'), s = document.createElement('summary'); s.textContent = 'Things he wanted before'; b.append(s, el('p', 'k', 'Some of these he has done, and some he let go of for now. He keeps what he learned, and any of them can come back to him.')); for (const w of d.pastWants.slice().reverse()) b.append(el('p', 'quiet', cap(w.text))); view.append(b); }
}
