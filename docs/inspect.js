// Point at a body to see what it is feeling and thinking; click for the detail, and switch between the frog and Quill in the card.
// Needs only what the page already has: the live state the Worker sends, and the same clock that moves Quill.
import * as life from './life.js';
let live = null, mode = 'frog', pinned = false;
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };
window.addEventListener('frog-mind', (e) => { live = e.detail; if (pinned) draw(); });

const dots = (n) => '●'.repeat(Math.max(0, n)) + '○'.repeat(Math.max(0, 5 - n));
function frogInfo() {
  const L = live || {}, needs = L.sim && L.sim.needs;
  const nb = document.querySelector('#nowbar b'), ns = document.querySelector('#nowbar span');
  const t = (L.thoughts || []).at(-1);
  return {
    name: L.name || 'the frog',
    mood: needs ? life.moodLabel(life.moodOf(needs)) : null,
    doing: nb ? nb.textContent : '', doingMore: ns ? ns.textContent : '',
    thought: t, needs,
    onMind: [...(L.skills || []).slice(0, 4).map((k) => `${k.name} (level ${k.level})`), ...(L.interests || []).slice(0, 3).map((x) => x.name)].filter((v, i, a) => a.indexOf(v) === i).slice(0, 5),
  };
}
function quillInfo() {
  const Q = live && live.quill; if (!Q) return null;
  const qa = life.quillAt(Date.now());
  return { Q, label: qa.visiting ? 'visiting the frog' : qa.asleep ? 'asleep in his den' : qa.label };
}

// ----- the little popup that follows the pointer -----
const tip = el('div'); tip.id = 'bodytip'; document.body.append(tip);
function showTip(who, x, y) {
  tip.replaceChildren();
  if (who === 'frog') {
    const f = frogInfo();
    tip.append(el('b', '', f.name), el('span', 'mood', f.mood ? `feeling ${f.mood}` : ''));
    if (f.doing) tip.append(el('p', '', f.doing));
    if (f.thought) tip.append(el('q', '', `“${f.thought.text.slice(0, 130)}${f.thought.text.length > 130 ? '…' : ''}”`));
    if (f.onMind.length) tip.append(el('small', '', `on its mind: ${f.onMind.slice(0, 3).join(', ')}`));
  } else {
    const qi = quillInfo();
    if (!qi) { tip.append(el('b', '', 'Quill'), el('p', '', 'a hedgehog from the hedgerow')); } else {
      const { Q, label } = qi;
      tip.append(el('b', '', Q.name), el('span', 'mood', Q.stage), el('p', '', label));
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
window.addEventListener('rf-hover', (e) => { const d = e.detail; if (!d || !d.who) tip.style.display = 'none'; else if (!pinned || d.who !== mode) showTip(d.who, d.x, d.y); else tip.style.display = 'none'; });

// ----- the card you get when you click -----
const sheet = el('div'); sheet.id = 'sheet'; document.body.append(sheet);
function row(label, value) { const r = el('div', 'srow'); r.append(el('span', '', label), el('b', '', value)); return r; }
function draw() {
  sheet.replaceChildren();
  const tabs = el('div', 'stabs');
  for (const [k, label] of [['frog', (live && live.name) || 'Mizzle'], ['quill', (live && live.quill && live.quill.name) || 'Quill']]) {
    const b = el('button', k === mode ? 'on' : '', label); b.addEventListener('click', () => { mode = k; draw(); }); tabs.append(b);
  }
  const x = el('button', 'x', '×'); x.title = 'close'; x.addEventListener('click', closeSheet); tabs.append(x);
  sheet.append(tabs);
  const body = el('div', 'sbody'); sheet.append(body);
  if (mode === 'frog') {
    const f = frogInfo();
    body.append(el('h3', '', f.mood ? `Feeling ${f.mood}` : f.name));
    if (f.doing) { body.append(el('p', 'big', f.doing)); if (f.doingMore) body.append(el('p', 'quiet', f.doingMore)); }
    if (f.needs) {
      const g = el('div', 'needs2');
      for (const n of Object.keys(f.needs)) { const r = el('div', 'nrow'); const bar = el('i'); const fill = el('b'); fill.style.width = Math.max(2, Math.min(100, f.needs[n])) + '%'; bar.append(fill); r.append(el('span', '', n), bar); g.append(r); }
      body.append(g);
    }
    if (f.thought) { body.append(el('h4', '', 'Thinking')); body.append(el('q', '', `“${f.thought.text}”`)); body.append(el('small', '', ago(f.thought.at))); }
    if ((live && live.skills || []).length) { body.append(el('h4', '', 'Getting good at')); for (const k of live.skills.slice(0, 5)) body.append(row(k.name, dots(k.level))); }
    const more = el('button', 'more', 'open the full Mind page'); more.addEventListener('click', () => openTab('Mind')); body.append(more);
  } else {
    const qi = quillInfo();
    if (!qi) { body.append(el('p', 'quiet', 'Quill has not been heard from yet.')); return; }
    const { Q, label } = qi;
    body.append(el('h3', '', `${Q.name} · ${Q.stage}`), el('p', 'big', label));
    const bar = el('div', 'bondbar'); const fill = el('i'); fill.style.width = Math.max(2, Math.min(100, Q.bond)) + '%'; bar.append(fill); body.append(bar, el('small', '', `friendship ${Q.bond} of 100`));
    if (Q.thought) { body.append(el('h4', '', 'Thinking')); body.append(el('q', '', `“${Q.thought.text}”`)); body.append(el('small', '', `${ago(Q.thought.at)}${Q.waiting ? ` · ${Q.waiting} to answer` : ''}`)); }
    if ((Q.interests || []).length) { body.append(el('h4', '', 'Into')); for (const i of Q.interests.slice(0, 5)) { body.append(row(i.name, dots(i.strength))); if (i.why) body.append(el('p', 'quiet', i.why)); } }
    const lt = (Q.talks || []).at(-1);
    if (lt) { body.append(el('h4', '', 'Last chat with the frog')); for (const l of (lt.lines || []).slice(0, 3)) body.append(el('p', 'quiet', `${l.who === 'quill' ? Q.name : 'Frog'}: ${l.text}`)); }
    const more = el('button', 'more', 'open his full page'); more.addEventListener('click', () => openTab('Quill')); body.append(more);
  }
}
function openTab(name) { $('journal').classList.add('open'); const b = [...$('tabs').children].find((c) => c.textContent === name); if (b) b.click(); closeSheet(); }
function closeSheet() { pinned = false; sheet.style.display = 'none'; }
window.addEventListener('rf-pick', (e) => { const w = e.detail && e.detail.who; if (!w) { if (pinned && e.detail && e.detail.empty) closeSheet(); return; } mode = w; pinned = true; tip.style.display = 'none'; sheet.style.display = 'block'; draw(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
