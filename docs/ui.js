// Everything a visitor sees about what the frog is doing: name, last/next wake, and the panel with
// Activity, Journal, Notes and World tabs. Reads only the files in memory/ and things.json.

// UTC times of the scheduled wakes (keep in step with .github/workflows/wake.yml)
const WAKES_UTC = ['06:17', '11:43', '17:17', '22:43'];

const nameEl = document.getElementById('name');
const doingEl = document.getElementById('doing');
const needsEl = document.getElementById('needs');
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

let data = { log: [], journal: '', notes: '', things: [], interests: { interests: [], wants: [], pastWants: [] }, events: [], abilities: { wake: 0, list: [] } };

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
      if (e.unlocked && e.unlocked.length) box.append(line('Unlocked:', ...e.unlocked.map((x) => el('span', '', x))));
      if (e.plan && e.plan.length) box.append(line('Planned:', el('span', '', e.plan.join(' → '))));
      if (e.lookedUp && e.lookedUp.length) box.append(line('Looked up at the cafe:', ...e.lookedUp.map((x) => el('span', '', x))));
      if (e.interests && e.interests.length) box.append(line('Interests:', ...e.interests.map((x) => el('span', '', x))));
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

const dots = (n) => '●'.repeat(n) + '○'.repeat(5 - n);

function renderInterests() {
  view.replaceChildren();
  const d = data.interests;
  const wake = (data.abilities && data.abilities.wake) || 0;
  view.append(el('p', 'quiet', 'What it says it is interested in, and what it wants. It restates these each wake, so you can see them grow and fade.'));
  if (!d.interests.length) view.append(el('p', '', 'Nothing yet. It has not said it is interested in anything.'));
  for (const i of d.interests) {
    const box = el('div', 'entry');
    const h = el('h2', '', `${dots(i.strength)} · since wake ${i.first} · last said wake ${i.last}${wake && i.last < wake - 3 ? ' · fading' : ''}`);
    box.append(h, el('p', '', i.name));
    if (i.why) box.append(el('p', 'quiet', i.why));
    if (i.history && i.history.length > 1) box.append(el('p', 'quiet', 'over time: ' + i.history.map((x) => `w${x[0]}:${x[1]}`).join('  ')));
    view.append(box);
  }
  const wants = el('div', 'entry');
  wants.append(el('h2', '', 'WANTS'));
  if (!d.wants.length) wants.append(el('p', 'quiet', 'Nothing it wants right now.'));
  for (const w of d.wants) wants.append(el('p', '', `${w.text} (since wake ${w.first})`));
  if (d.pastWants && d.pastWants.length) { wants.append(el('p', 'k', 'No longer wanted:')); for (const w of d.pastWants.slice().reverse()) wants.append(el('p', 'quiet', w.text)); }
  view.append(wants);
}

let live = null; // what the always-on part last told us

function renderLife() {
  view.replaceChildren();
  if (live) {
    const m = live.mind || {};
    view.append(el('p', 'quiet', `Running all the time. It thinks every so often when it is awake and has little planned${m.lastModel ? ` (last used ${m.lastModel})` : ''}. ${m.thinksToday || 0} live thoughts today.`));
    if (m.lastError) view.append(el('p', 'quiet', 'The model was busy at its last try, so it is waiting a while before thinking again.'));
    for (const t of (live.thoughts || []).slice().reverse().slice(0, 12)) {
      const box = el('div', 'entry');
      box.append(el('h2', '', new Date(t.at).toISOString().slice(11, 16) + ' UTC · thought'));
      box.append(el('p', '', t.text));
      if (t.plan && t.plan.length) box.append(el('p', 'quiet', 'then: ' + t.plan.join(', ')));
      view.append(box);
    }
  }
  view.append(el('p', 'quiet', 'What its body has been doing, by the rules of the island.'));
  const ev = (live && live.events && live.events.length ? live.events : data.events).slice().reverse().slice(0, 60);
  if (!ev.length) { view.append(el('p', '', 'Nothing recorded yet.')); return; }
  for (const e of ev) {
    const t = new Date(e.t).toISOString().slice(11, 16) + ' UTC';
    const box = el('div', 'entry');
    box.append(el('h2', '', t + (e.kind === 'refused' ? ' · refused' : '')));
    box.append(el('p', e.kind === 'refused' ? 'quiet' : '', e.kind === 'refused' ? e.text : e.label + (e.text ? ` — "${e.text}"` : '')));
    view.append(box);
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
  const ab = el('div', 'entry');
  ab.append(el('h2', '', 'UNLOCKS'));
  const wake = (data.abilities && data.abilities.wake) || 0;
  for (const a of data.abilities.list || []) {
    ab.append(el('p', a.unlocked ? '' : 'quiet', (a.unlocked ? 'Unlocked: ' : `Wake ${a.wake}: `) + a.label));
    ab.append(el('p', 'quiet', a.desc));
  }
  if (!(data.abilities.list || []).length) ab.append(el('p', 'quiet', 'Nothing recorded yet.'));
  view.append(ab);
  const box = el('div', 'entry');
  box.append(el('h2', '', 'WHAT IT HAS ADDED'));
  box.append(el('p', '', data.things.length ? `${data.things.length} thing${data.things.length === 1 ? '' : 's'}:` : 'It has not added anything yet.'));
  for (const t of data.things) { const p = el('p'); p.append(fileLink('docs/' + t)); box.append(p); }
  view.append(box);
}

const TABS = [['Activity', renderActivity], ['Interests', renderInterests], ['Life', renderLife], ['Journal', renderJournal], ['Notes', renderNotes], ['World', renderWorld]];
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

// a way to leave the frog something: opens a new issue on the project, which the frog reads at its next wake
const giftEl = document.getElementById('gift');
if (repo && giftEl) {
  const a = el('a', '', 'leave it something');
  a.href = repo + '/issues/new?title=' + encodeURIComponent('For the frog') + '&body=' + encodeURIComponent('Write anything here: a fact, a question, a topic to wonder about, a story. The frog reads it at its next wake, then this note is closed.');
  a.target = '_blank'; a.rel = 'noopener';
  giftEl.append(a, el('span', 'quiet', '  (it reads notes from the project owner only)'));
}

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

Promise.all([getJson('memory/state.json'), getJson('memory/log.json'), getText('memory/journal.md'), getText('memory/notes.md'), getJson('things.json'), getJson('memory/interests.json'), getJson('memory/events.json'), getJson('memory/abilities.json')]).then(([state, log, journal, notes, things, interests, events, abilities]) => {
  state = state || {};
  data = {
    log: Array.isArray(log) ? log : [], journal, notes, things: (things && things.things) || [],
    interests: interests && interests.interests ? interests : { interests: [], wants: [], pastWants: [] },
    events: (events && events.events) || [], abilities: abilities && abilities.list ? abilities : { wake: 0, list: [] },
  };
  if (state.name) { nameEl.textContent = state.name; document.title = state.name; }
  hud(state);
  if (panel.classList.contains('open')) show(current);
});

// live status from the island's rules: what it is doing now, and how its needs are
const NEED_ROWS = {};
for (const n of ['belly', 'rest', 'social', 'curiosity', 'comfort']) {
  const label = el('span', '', n);
  const track = el('i');
  const fill = el('b');
  track.append(fill);
  needsEl.append(label, track);
  NEED_ROWS[n] = fill;
}
window.addEventListener('frog-mind', (e) => {
  live = e.detail;
  if (panel.classList.contains('open') && TABS[current][0] === 'Life') show(current);
});
window.addEventListener('frog-status', (e) => {
  const s = e.detail;
  document.documentElement.classList.toggle('night', !!s.dark);
  doingEl.textContent = `${s.label} · feeling ${s.mood} · ${s.part}`;
  for (const n of Object.keys(NEED_ROWS)) {
    const v = Math.max(0, Math.min(100, s.needs[n]));
    NEED_ROWS[n].style.width = v + '%';
    NEED_ROWS[n].style.background = v > 55 ? '#6aa88a' : v > 30 ? '#d6a74f' : '#c9684f';
  }
});
