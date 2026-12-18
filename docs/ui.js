// Everything a visitor sees about what the frog is doing: name, last/next wake, and the panel with
// Activity, Journal, Notes and World tabs. Reads only the files in memory/ and things.json.

// UTC times of the scheduled wakes (keep in step with .github/workflows/wake.yml)
const WAKES_UTC = ['06:17', '11:43', '17:17', '22:43'];

const nameEl = document.getElementById('name');
const metaEl = document.getElementById('meta');
const panel = document.getElementById('journal');
const button = document.getElementById('open');
const tabsEl = document.getElementById('tabs');
const view = document.getElementById('view');

// Links back to this project's own source on GitHub (the only outside address this page uses).
const repo = (() => {
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  const seg = location.pathname.split('/').filter(Boolean)[0];
  return m && seg ? 'https:' + '//' + 'github' + '.com/' + m[1] + '/' + seg : null;
})();

const getJson = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const getText = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : '')).catch(() => '');

function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 90) return 'just now';
  if (s < 5400) return Math.round(s / 60) + ' min ago';
  if (s < 129600) return Math.round(s / 3600) + ' h ago';
  return Math.round(s / 86400) + ' days ago';
}
function inFuture(ms) {
  const m = Math.round(ms / 60000);
  return m < 90 ? `${m} min` : `${Math.round(m / 60)} h`;
}
function nextWake() {
  const now = new Date();
  const times = [];
  for (const d of [0, 1]) for (const t of WAKES_UTC) {
    const [h, mi] = t.split(':').map(Number);
    times.push(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + d, h, mi));
  }
  return times.find((x) => x > now.getTime());
}
const hhmm = (iso) => new Date(iso).toISOString().slice(11, 16) + ' UTC';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function fileLink(rel) {
  const name = rel.replace(/^docs\//, '');
  if (!repo) return el('span', '', name);
  const a = el('a', '', name);
  a.href = `${repo}/blob/main/${rel.startsWith('docs/') ? rel : 'docs/' + rel}`;
  a.target = '_blank'; a.rel = 'noopener';
  return a;
}
function line(label, ...parts) {
  const p = el('p');
  p.append(el('span', 'k', label + ' '));
  parts.forEach((x, i) => { if (i) p.append(', '); p.append(x); });
  return p;
}

let data = { log: [], journal: '', notes: '', things: [] };

function renderActivity() {
  view.replaceChildren();
  if (!data.log.length) { view.append(el('p', 'quiet', 'Nothing has happened yet.')); return; }
  for (const e of data.log.slice().reverse().slice(0, 40)) {
    const box = el('div', 'entry');
    const h = el('h2', '', (e.n ? `Wake ${e.n}` : e.status === 'slept' ? 'Tried to wake' : 'Wake') + ` · ${ago(e.at)} · ${hhmm(e.at)}`);
    h.append(el('span', 'badge ' + e.status, e.status === 'woke' ? 'woke' : e.status === 'slept' ? 'slept' : 'unreadable'));
    if (e.undone) h.append(el('span', 'badge undone', 'changes undone'));
    box.append(h);
    if (e.status === 'slept') {
      box.append(el('p', '', 'No model answered, so nothing happened this time.'));
      for (const a of e.attempts || []) box.append(el('p', 'quiet', a));
    } else if (e.status === 'unreadable') {
      box.append(el('p', '', 'The reply could not be read, so nothing changed.'));
    } else {
      if (e.model) box.append(line('Thought with', el('span', '', e.model + (e.seconds ? ` (${e.seconds}s)` : ''))));
      if (e.drift) box.append(line('Read about', el('span', '', e.drift)));
      if (e.offerings && e.offerings.length) box.append(line('Gifts read:', ...e.offerings.map((f) => el('span', '', f))));
      if (e.wrote && e.wrote.length) box.append(line('Wrote', ...e.wrote.map(fileLink)));
      if (e.removed && e.removed.length) box.append(line('Removed', ...e.removed.map(fileLink)));
      if (!(e.wrote && e.wrote.length) && !(e.removed && e.removed.length)) box.append(el('p', 'quiet', 'Changed nothing in its world.'));
      if (e.turnedAway && e.turnedAway.length) { box.append(el('p', 'k', 'Turned away:')); for (const t of e.turnedAway) box.append(el('p', 'quiet', t)); }
      if (e.undone) box.append(el('p', 'quiet', 'The browser check failed (' + (e.undone.problems || []).join('; ') + '), so its file changes were rolled back.'));
      if (e.name) box.append(line('Name:', el('span', '', e.name)));
      if (e.journal) box.append(el('p', '', e.journal));
    }
    view.append(box);
  }
  if (repo) {
    const p = el('p', 'quiet');
    const a = el('a', '', 'full history on GitHub');
    a.href = repo + '/commits/main'; a.target = '_blank'; a.rel = 'noopener';
    p.append(a);
    view.append(p);
  }
}

function renderJournal() {
  view.replaceChildren();
  const parts = data.journal.split(/^## /m).filter((p) => p.trim()).reverse();
  if (!parts.length) { view.append(el('p', 'quiet', 'Nothing written yet.')); return; }
  for (const p of parts) {
    const lines = p.split('\n');
    const box = el('div', 'entry');
    box.append(el('h2', '', lines[0]), el('p', '', lines.slice(1).join('\n').trim()));
    view.append(box);
  }
}

function renderNotes() {
  view.replaceChildren();
  view.append(el('p', 'quiet', 'What it keeps in mind between wakes.'));
  const box = el('div', 'entry');
  box.append(el('p', '', data.notes.trim() || 'Nothing yet.'));
  view.append(box);
}

function renderWorld() {
  view.replaceChildren();
  const box = el('div', 'entry');
  box.append(el('p', '', data.things.length ? `${data.things.length} thing${data.things.length === 1 ? '' : 's'} it has added:` : 'It has not added anything yet.'));
  for (const t of data.things) { const p = el('p'); p.append(fileLink('docs/' + t)); box.append(p); }
  view.append(box);
}

const TABS = [['Activity', renderActivity], ['Journal', renderJournal], ['Notes', renderNotes], ['World', renderWorld]];
let current = 0;
function show(i) {
  current = i;
  [...tabsEl.children].forEach((b, j) => b.classList.toggle('on', j === i));
  TABS[i][1]();
}
TABS.forEach(([label], i) => { const b = el('button', '', label); b.addEventListener('click', () => show(i)); tabsEl.append(b); });

button.addEventListener('click', () => {
  const open = panel.classList.toggle('open');
  button.textContent = open ? 'close' : 'activity';
  if (open) show(current);
});
button.textContent = 'activity';

function hud(state) {
  const last = data.log.slice().reverse().find((e) => e.status === 'woke');
  const lastTry = data.log[data.log.length - 1];
  const bits = [];
  if (!state.born) bits.push('not woken yet');
  else {
    const d = Math.max(1, Math.floor((Date.now() - new Date(state.born).getTime()) / 86400000) + 1);
    bits.push(`day ${d}, woken ${state.wakes || 0} ${state.wakes === 1 ? "time" : "times"}`);
  }
  if (last) bits.push('last woke ' + ago(last.at));
  if (lastTry && lastTry.status !== 'woke') bits.push('(last try: slept)');
  bits.push('next in about ' + inFuture(nextWake() - Date.now()));
  metaEl.textContent = bits.join(' · ');
}

Promise.all([getJson('memory/state.json'), getJson('memory/log.json'), getText('memory/journal.md'), getText('memory/notes.md'), getJson('things.json')]).then(([state, log, journal, notes, things]) => {
  state = state || {};
  data = { log: Array.isArray(log) ? log : [], journal, notes, things: (things && things.things) || [] };
  if (state.name) { nameEl.textContent = state.name; document.title = state.name; }
  hud(state);
  if (panel.classList.contains('open')) show(current);
});
