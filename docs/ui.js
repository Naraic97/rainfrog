// Everything a visitor sees about what the frog is doing: name, last/next wake, and the panel with
// Activity, Journal, Notes and World tabs. Reads only the files in memory/ and things.json.
import { weatherSentence, islandDay, ISLAND_DAY } from './life.js';


// UTC times of the scheduled wakes (keep in step with .github/workflows/wake.yml)
const WAKES_UTC = ['00:17', '03:43', '06:17', '09:43', '12:17', '15:43', '18:17', '21:43'];

const nameEl = document.getElementById('name');
const doingEl = document.getElementById('doing');
const mindEl = document.getElementById('mind');
const cafeEl = document.getElementById('cafe');
let cafeKey = '';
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

let data = { state: {}, log: [], journal: '', notes: '', things: [], interests: { interests: [], wants: [], pastWants: [] }, events: [], abilities: { wake: 0, list: [] } };

function renderActivity() {
  view.replaceChildren();
  if (!data.log.length) { view.append(el('p', 'quiet', 'Nothing has happened yet.')); return; }
  for (const e of data.log.slice().reverse().slice(0, 40)) {
    const box = el('div', 'entry');
    const h = el('h2', '', (e.n ? `Reflection ${e.n}` : e.status === 'slept' ? 'Tried to reflect' : 'Reflection') + ` · ${ago(e.at)} · ${hhmm(e.at)}`);
    h.append(el('span', 'badge ' + e.status, e.status === 'woke' ? 'done' : e.status === 'slept' ? 'missed' : 'unreadable'));
    if (e.undone) h.append(el('span', 'badge undone', 'changes undone'));
    box.append(h);
    if (e.status === 'slept') {
      box.append(el('p', '', 'The model could not be reached for this reflection, so nothing changed. Its body and live thoughts carried on as normal.'));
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
  view.append(el('p', 'quiet', 'What it says it is interested in, and what it wants. It restates these each reflection, so you can see them grow and fade.'));
  if (!d.interests.length && !((live && live.interests) || []).length) view.append(el('p', '', 'Nothing yet. It has not said it is interested in anything.'));
  for (const i of d.interests) {
    const box = el('div', 'entry');
    const h = el('h2', '', `${dots(i.strength)} · since reflection ${i.first} · last said in reflection ${i.last}${wake && i.last < wake - 3 ? ' · fading' : ''}`);
    box.append(h, el('p', '', i.name));
    if (i.why) box.append(el('p', 'quiet', i.why));
    if (i.history && i.history.length > 1) box.append(el('p', 'quiet', 'over time: ' + i.history.map((x) => `w${x[0]}:${x[1]}`).join('  ')));
    view.append(box);
  }
  // things that caught its eye live, which the next reflection adds to the list above
  const known = new Set(d.interests.map((x) => x.name.toLowerCase()));
  const fresh = ((live && live.interests) || []).filter((x) => !known.has(String(x.name).toLowerCase()));
  if (fresh.length) {
    view.append(el('p', 'quiet', 'Caught its eye live, since the last reflection:'));
    for (const i of fresh) {
      const box = el('div', 'entry');
      box.append(el('h2', '', `${dots(i.strength)} · ${ago(i.at)}`), el('p', '', i.name));
      if (i.why) box.append(el('p', 'quiet', i.why));
      view.append(box);
    }
  }
  const wants = el('div', 'entry');
  wants.append(el('h2', '', 'WANTS'));
  if (!d.wants.length) wants.append(el('p', 'quiet', 'Nothing it wants right now.'));
  for (const w of d.wants) wants.append(el('p', '', `${w.text} (since reflection ${w.first})`));
  if (d.pastWants && d.pastWants.length) { wants.append(el('p', 'k', 'No longer wanted:')); for (const w of d.pastWants.slice().reverse()) wants.append(el('p', 'quiet', w.text)); }
  view.append(wants);
}

let live = null; // what the always-on part last told us

// every moment of the frog's days, newest first, grouped by island day
const QUIET_KINDS = new Set(['amble', 'wait', 'refused']);
function dayLog() {
  const out = [];
  const L = live || {};
  for (const e of L.events && L.events.length ? L.events : data.events) {
    if (QUIET_KINDS.has(e.kind)) continue;
    if (e.kind === 'think' && e.text) { out.push({ t: e.t, kind: 'say', text: e.text }); continue; }
    out.push({ t: e.t, kind: e.kind, text: e.label + (e.text ? ` — "${e.text}"` : '') });
  }
  for (const t of L.thoughts || []) out.push({ t: t.at, kind: 'thought', text: t.text, more: t.plan && t.plan.length ? 'then: ' + t.plan.join(', ') : '' });
  for (const g of L.gifts || []) {
    out.push({ t: g.at, kind: 'note', text: `Someone left it a note: “${g.text}”` });
    if (g.seenAt && g.reaction) out.push({ t: g.seenAt, kind: 'thought', text: g.reaction, more: 'in answer to the note' });
  }
  for (const c of L.creations || []) out.push({ t: c.madeAt, kind: 'make', text: `Made a ${c.kind}${c.name ? ` called “${c.name}”` : ''}${c.near ? ` near ${c.near}` : ''}` });
  for (const r of data.log) if (r.status === 'woke' && r.journal) out.push({ t: Date.parse(r.at), kind: 'reflection', text: r.journal, more: `Reflection ${r.n}` });
  const seen = new Set();
  return out.filter((e) => Number.isFinite(e.t)).sort((a, b) => b.t - a.t).filter((e) => { const k = `${Math.round(e.t / 1000)}|${e.kind}|${e.text}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

const KIND_LABEL = { thought: 'thought', say: 'said', note: 'note', make: 'made', weather: 'weather', name: 'name', gift: 'given', reflection: 'reflection', instinct: 'body', sleep: 'asleep' };

function renderLife() {
  view.replaceChildren();
  if (live) {
    const m = live.mind || {};
    view.append(el('p', 'quiet', `Running all the time. It thinks every so often when it is awake and has little planned${m.lastModel ? ` (last used ${m.lastModel})` : ''}. ${m.thinksToday || 0} live thoughts today.`));
    if (m.lastError) view.append(el('p', 'quiet', 'The model was busy at its last try, so it is waiting a while before thinking again.'));
    if (live.weather) view.append(el('p', 'quiet', `The real weather where the island is: ${weatherSentence(live.weather)}. Rain suits it; cold and heat wear it down.`));
  }
  const entries = dayLog();
  if (!entries.length) { view.append(el('p', '', 'Nothing recorded yet.')); return; }
  const born = (data.state && data.state.born) || null;
  const diaries = new Map(((live && live.diary) || []).map((d) => [d.day, d]));
  let lastDay = null, box = null;
  const dayHeader = (k) => {
    const start = k * ISLAND_DAY;
    const label = `Island day ${born ? islandDay(start, born) : '?'} · ${new Date(start).toISOString().slice(5, 10)} ${new Date(start).toISOString().slice(11, 16)}–${new Date(start + ISLAND_DAY).toISOString().slice(11, 16)} UTC`;
    const h = el('div', 'entry day');
    h.append(el('h2', '', label));
    const d = diaries.get(k);
    if (d) { h.append(el('p', 'k', 'Its diary for the day:')); h.append(el('p', '', d.text)); }
    return h;
  };
  for (const e of entries) {
    const k = Math.floor(e.t / ISLAND_DAY);
    if (k !== lastDay) { lastDay = k; view.append(dayHeader(k)); }
    const row = el('div', 'logrow ' + e.kind);
    row.append(el('span', 'when', new Date(e.t).toISOString().slice(11, 16)));
    const body = el('div', 'what');
    body.append(el('span', e.kind === 'thought' || e.kind === 'say' ? 'q' : '', e.text));
    if (e.more) body.append(el('small', 'quiet', e.more));
    if (KIND_LABEL[e.kind]) row.append(el('span', 'badge', KIND_LABEL[e.kind]));
    row.append(body);
    view.append(row);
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
  view.append(el('p', 'quiet', 'What it keeps in mind between reflections.'));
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
    ab.append(el('p', a.unlocked ? '' : 'quiet', (a.unlocked ? 'Unlocked: ' : `Reflection ${a.wake}: `) + a.label));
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

function renderGifts() {
  view.replaceChildren();
  view.append(el('p', 'quiet', 'Notes that have been left for it, and what it made of them.'));
  const list = ((live && live.gifts) || []).slice().reverse();
  if (!list.length) { view.append(el('p', '', 'Nothing has been left yet.')); return; }
  for (const g of list) {
    const box = el('div', 'entry');
    const when = new Date(g.at).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
    box.append(el('h2', '', g.seenAt ? `${when} · read` : `${when} · waiting`));
    box.append(el('p', '', g.text));
    if (g.reaction) box.append(el('p', 'quiet', 'It thought: ' + g.reaction));
    view.append(box);
  }
}

const TABS = [['Activity', renderActivity], ['Interests', renderInterests], ['Gifts', renderGifts], ['Day log', renderLife], ['Journal', renderJournal], ['Notes', renderNotes], ['World', renderWorld]];
let current = 0;
const GIFTS_TAB = 2;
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

// leaving the frog something, from the page itself. It goes to the always-on part, which reads it within minutes.
// Only someone with the passphrase can leave a note; anyone can read what has been left.
let mindUrl = null;
fetch('config.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((c) => { if (c && typeof c.mindUrl === 'string') mindUrl = c.mindUrl.replace(/\/$/, ''); }).catch(() => {});

const giftEl = document.getElementById('gift');
function keyGet() { try { return localStorage.getItem('frogKey') || ''; } catch (e) { return ''; } }
function keySet(v) { try { localStorage.setItem('frogKey', v); } catch (e) { /* not kept; it will ask again */ } }

function buildGiftBox() {
  if (!giftEl) return;
  const open = el('button', 'link', 'leave it something');
  const form = el('div', 'giftform');
  form.hidden = true;
  const text = document.createElement('textarea');
  text.rows = 3; text.maxLength = 500; text.placeholder = 'A fact, a question, something to wonder about, a story...';
  const key = document.createElement('input');
  key.type = 'password'; key.placeholder = 'passphrase'; key.autocomplete = 'off'; key.value = keyGet();
  const send = el('button', '', 'give it');
  const msg = el('div', 'quiet');
  const item = document.createElement('select');
  item.append(new Option('or hand it something…', ''), new Option('a hand mirror', 'mirror'));
  const hand = el('button', '', 'hand it over');
  form.append(text, key, send, item, hand, msg);
  hand.addEventListener('click', async () => {
    msg.textContent = '';
    if (!mindUrl) { msg.textContent = 'The always-on part is not reachable yet.'; return; }
    if (!item.value) { msg.textContent = 'Pick something to give it first.'; return; }
    hand.disabled = true;
    try {
      const r = await fetch(mindUrl + '/grant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: item.value, key: key.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { keySet(key.value); msg.textContent = 'Handed over. It will go and try it out.'; item.value = ''; setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
      else msg.textContent = j.error || 'That did not work.';
    } catch (e) { msg.textContent = 'Could not reach it just now.'; }
    hand.disabled = false;
  });
  open.addEventListener('click', () => { form.hidden = !form.hidden; if (!form.hidden) text.focus(); });
  send.addEventListener('click', async () => {
    msg.textContent = '';
    if (!mindUrl) { msg.textContent = 'The always-on part is not reachable yet.'; return; }
    if (!text.value.trim()) { msg.textContent = 'Write something first.'; return; }
    send.disabled = true;
    try {
      const r = await fetch(mindUrl + '/gift', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text.value, key: key.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { keySet(key.value); text.value = ''; msg.textContent = 'Given. It will read it when it next has a moment.'; if (current === GIFTS_TAB) setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
      else msg.textContent = j.error || 'That did not work.';
    } catch (e) { msg.textContent = 'Could not reach it just now.'; }
    send.disabled = false;
  });
  giftEl.append(open, form);
}
buildGiftBox();

function hud(state) {
  const last = data.log.slice().reverse().find((e) => e.status === 'woke');
  const lastTry = data.log[data.log.length - 1];
  const bits = [];
  if (!state.born) bits.push('just arrived');
  else {
    bits.push(`island day ${islandDay(Date.now(), state.born)}`);
    const n = state.wakes || 0;
    bits.push(`${n} ${n === 1 ? 'reflection' : 'reflections'} so far`);
  }
  if (last) bits.push('last one ' + ago(last.at));
  if (lastTry && lastTry.status !== 'woke') bits.push('(the latest was missed)');
  bits.push('next in about ' + inFuture(nextWake() - Date.now()));
  metaEl.textContent = bits.join(' · ');
}

Promise.all([getJson('memory/state.json'), getJson('memory/log.json'), getText('memory/journal.md'), getText('memory/notes.md'), getJson('things.json'), getJson('memory/interests.json'), getJson('memory/events.json'), getJson('memory/abilities.json')]).then(([state, log, journal, notes, things, interests, events, abilities]) => {
  state = state || {};
  data = {
    state,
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
// what is on its mind right now: its latest thought, and what it means to do next
function stepWords(i) {
  if (!i) return '';
  if (i.a === 'use') return `use ${i.place}`;
  if (i.a === 'go') return `go to ${i.place}`;
  if (i.a === 'think') return 'think';
  if (i.a === 'say') return 'say something';
  if (i.a === 'wait') return 'rest a while';
  if (i.a === 'amble') return 'amble about';
  return i.a;
}
function showMind() {
  if (!live) return;
  const t = (live.thoughts || []).at(-1);
  const q = (live.sim && live.sim.queue) || [];
  mindEl.replaceChildren();
  if (t) {
    mindEl.append(el('q', '', `“${t.text}”`));
    const next = q.slice(0, 3).map(stepWords).filter(Boolean);
    mindEl.append(el('small', '', `thought ${ago(t.at)}${next.length ? ' · next: ' + next.join(', then ') : ''}`));
  } else mindEl.append(el('small', '', 'no thoughts yet, it is just getting on with things'));
}


// the cafe screen: when it sits at the computer, show what it searched for and what it is reading
function showCafe(atScreen) {
  const b = live && live.browsing;
  const on = !!(atScreen && b && b.at && Date.now() - b.at < 15 * 60000);
  cafeEl.classList.toggle('on', on);
  if (!on) return;
  const key = `${b.at}|${b.topic}`;
  if (key === cafeKey) return;
  cafeKey = key;
  const bar = el('div', 'bar');
  bar.append(el('i'), el('i'), el('i'), el('span', 'url', b.url ? b.url.replace(/^https:\/\//, '') : (b.source || 'search') + ': ' + (b.query || b.topic)));
  const body = el('div', 'body');
  body.append(el('div', 'q', b.query || b.topic));
  if (b.results && b.results.length) {
    const ul = el('ul');
    b.results.forEach((r, i) => ul.append(el('li', i === 0 ? 'open' : '', r)));
    body.append(ul);
  }
  if (b.error) body.append(el('p', 'err', b.error));
  if (b.title) {
    body.append(el('h3', '', b.title));
    if (b.thumb && /^https:\/\/(upload\.wikimedia\.org|i\.ytimg\.com)\//.test(b.thumb)) { const im = document.createElement('img'); im.src = b.thumb; im.alt = ''; body.append(im); }
    body.append(el('p', '', b.extract || ''));
  }
  cafeEl.replaceChildren(bar, body);
}

let weatherText = '';
window.addEventListener('frog-mind', (e) => {
  live = e.detail;
  // a name it chose live shows straight away
  if (live.name) { nameEl.textContent = live.name; document.title = live.name; }
  weatherText = live.weather ? weatherSentence(live.weather) || '' : '';
  showMind();
  if (panel.classList.contains('open') && ['Day log', 'Gifts', 'Interests'].includes(TABS[current][0])) show(current);
});
window.addEventListener('frog-status', (e) => {
  const s = e.detail;
  showCafe(s.mode === 'type');
  if (live) showMind(); // keeps the "thought 3 min ago" fresh
  document.documentElement.classList.toggle('night', !!s.dark);
  doingEl.textContent = `${s.label} · feeling ${s.mood} · ${s.part}${weatherText ? ' · ' + weatherText : ''}`;
  for (const n of Object.keys(NEED_ROWS)) {
    const v = Math.max(0, Math.min(100, s.needs[n]));
    NEED_ROWS[n].style.width = v + '%';
    NEED_ROWS[n].style.background = v > 55 ? '#6aa88a' : v > 30 ? '#d6a74f' : '#c9684f';
  }
});
