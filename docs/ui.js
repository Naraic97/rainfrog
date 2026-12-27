// What a visitor sees of what the frog is doing: name, last/next wake, and the panel with
// Activity, Journal, Notes and World tabs. Reads only memory/ and things.json.
import { writing, doing, showPad, shutPad, renderPad } from './croakpad.js?v=20261221zzzzzzzzzzzt';
import { bodyFirst } from './bodyfirst.js?v=20261221zzzzzzzzzzzt';
import { ofHim, deedLabel, aim, planned, hisNames } from './matter.js?v=20261221zzzzzzzzzzzt';
import { snowing, weatherSentence, islandDay, ISLAND_DAY, NEED_HOURS, moodShown, mergeInterests, weatherInfo, feelingShown, feltNow, coldWords } from './life.js?v=20261221zzzzzzzzzzzt';
import { makeSound } from './sound.js?v=20261221zzzzzzzzzzzt';
import { showBook, shutBook } from './bookview.js?v=20261221zzzzzzzzzzzt';
import { updateReadFx, screenOf } from './readfx.js?v=20261221zzzzzzzzzzzt';
import { wireMusic, renderMusic, stopTune } from './musicui.js?v=20261221zzzzzzzzzzzt';
import { makeRadioUI } from './radioui.js?v=20261221zzzzzzzzzzzt';
import { dialText } from './dial.js?v=20261221zzzzzzzzzzzt';
import { renderWho, renderFolk } from './whoshere.js?v=20261221zzzzzzzzzzzt';
import { buildGiftBox, keyGet, keySet } from './giftbox.js?v=20261221zzzzzzzzzzzt';
import { renderArt } from './art.js?v=20261221zzzzzzzzzzzt';
import { renderInterestsTab } from './interests.js?v=20261221zzzzzzzzzzzt';
import { renderThings, thingTag, saidThings, benchThings } from './thingcards.js?v=20261221zzzzzzzzzzzt';
import { renderGifts, askGifts, giftList, countOf } from './gifts.js?v=20261221zzzzzzzzzzzt';
import { mentions } from './named.js?v=20261221zzzzzzzzzzzt';
import { renderSkills } from './skills.js?v=20261221zzzzzzzzzzzt';
import { radioBand, renderOnNow, renderStations, renderHeard, renderSaved } from './radiotab.js?v=20261221zzzzzzzzzzzt';
import { thumb } from './thumbs.js?v=20261221zzzzzzzzzzzt';
import { renderJourney, journeyNow, useTags } from './journey.js?v=20261221zzzzzzzzzzzt';
import { planLine as inWords } from './planwords.js?v=20261221zzzzzzzzzzzt';
import { page, inUse, dayCard, longText, turnTo, more } from './pages.js?v=20261221zzzzzzzzzzzt';
import { addWorldSections, renderQuillTab, renderQuillCard, renderWishes, renderTastes, renderHealth } from './mindviews.js?v=20261221zzzzzzzzzzzt';


// UTC times of the scheduled wakes (keep in step with .github/workflows/wake.yml)
const clip = (t, n) => { t = String(t == null ? '' : t); if (t.length <= n) return t; const c = t.slice(0, n); const i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); if (i > n * 0.5) return c.slice(0, i + 1); const j = c.lastIndexOf(' '); return (j > n * 0.5 ? c.slice(0, j) : c).replace(/[,;:\s]+$/, '') + '…'; };
const WAKES_UTC = ['00:17', '03:43', '06:17', '09:43', '12:17', '15:43', '18:17', '21:43'];

const nameEl = document.getElementById('name');
const doingEl = document.getElementById('doing');
const nowBar = document.getElementById('nowbar');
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
    const h = el('h2', '', (e.n ? `Reflection ${e.n}` : e.status === 'slept' ? 'Tried to reflect' : 'Reflection') + `, ${ago(e.at)}`);
    if (e.status !== 'woke') h.append(el('span', 'badge ' + e.status, e.status === 'woke' ? 'done' : e.status === 'slept' ? 'missed' : 'unreadable'));
    if (e.undone) h.append(el('span', 'badge undone', 'changes undone'));
    box.append(h);
    if (e.status === 'slept') {
      box.append(el('p', '', 'The model could not be reached for this reflection, so nothing changed. Its body and live thoughts carried on as normal.'));
      for (const a of e.attempts || []) box.append(el('p', 'quiet', a));
    } else if (e.status === 'unreadable') {
      box.append(el('p', '', 'The reply could not be read, so nothing changed.'));
    } else {
      if (e.journal) for (const x of e.journal.split(/\n\s*\n/)) box.append(el('p', '', x.trim()));
      const how = el('details'); how.append(el('summary', '', 'How it went'));
      if (e.model) how.append(line('Thought with', el('span', '', e.model + (e.seconds ? ` (${e.seconds}s)` : ''))));
      if (e.drift) how.append(line('Read about', el('span', '', e.drift)));
      if (e.offerings && e.offerings.length) how.append(line('Gifts read:', ...e.offerings.map((f) => el('span', '', f))));
      if (e.unlocked && e.unlocked.length) how.append(line('Unlocked:', ...e.unlocked.map((x) => el('span', '', x))));
      if (e.plan && e.plan.length) how.append(line('Planned:', el('span', '', planLine(e.plan))));
      if (e.lookedUp && e.lookedUp.length) how.append(line('Looked up at the cafe:', ...e.lookedUp.map((x) => el('span', '', x))));
      if (e.interests && e.interests.length) how.append(line('Interests:', ...e.interests.map((x) => el('span', '', x))));
      if (e.wrote && e.wrote.length) how.append(line('Wrote', ...e.wrote.map(fileLink)));
      if (e.removed && e.removed.length) how.append(line('Removed', ...e.removed.map(fileLink)));
      if (!(e.wrote && e.wrote.length) && !(e.removed && e.removed.length)) how.append(el('p', 'quiet', 'Changed nothing in its world.'));
      if (e.turnedAway && e.turnedAway.length) { how.append(el('p', 'k', 'Turned away:')); for (const t of e.turnedAway) how.append(el('p', 'quiet', t)); }
      if (e.undone) how.append(el('p', 'quiet', 'The browser check failed (' + (e.undone.problems || []).join('; ') + '), so its file changes were rolled back.'));
      if (e.name) how.append(line('Name:', el('span', '', e.name)));
      box.append(how);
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

const dots = (n) => '●'.repeat(n = Math.max(0, Math.min(5, Math.round(n) || 0))) + '○'.repeat(5 - n);

// what he can do and knows, with the sounds he has written there to be heard
function skillsPart() {
  const names = sound.names.filter((x) => !['wild', 'raincall', 'tongue', 'gulp'].includes(x)); let box = null;
  if (names.length) { box = el('div', 'entry'); box.append(el('h2', '', 'Sounds he has written')); const row = el('p');
    for (const n of names) { const b = el('button', 'play', n); b.addEventListener('click', async () => { if (!sound.enabled) { await sound.enable(true); if (soundBtn) { soundBtn.textContent = 'sound on'; soundBtn.classList.add('on'); } } sound.play(n, true); }); row.append(b); } box.append(row); }
  renderSkills(view, live || {}, el, box);
}
function renderInterests() { view.replaceChildren(); renderInterestsTab(view, data, live || {}, el, ago, mergeInterests); }


// ---------- the Mind tab: how it feels, what it needs most, what it is up to ----------
let lastStatus = null;
const FIXES = { belly: 'the bug patch', rest: 'the burrow, or a nap', social: 'the mailbox, the hand mirror, or a visitor', curiosity: 'the cafe or the hill', comfort: 'the puddle', water: 'the puddle or the stream', warm: 'the burrow, or a fire' };
const NEED_WORDS = { belly: 'belly', rest: 'rest', social: 'social', curiosity: 'curiosity', comfort: 'comfort', water: 'water', warm: 'warmth' }; // a full bar is a good thing, so each is named for what he has and not for what he lacks
const LOW_WORDS = { belly: 'food in his belly', social: 'company' };
const meter = (pct, color) => { const o = el('div', 'meter'); const f = el('i'); f.style.width = Math.max(2, Math.min(100, pct)) + '%'; f.style.background = color; o.append(f); return o; };
const hoursWords = (h) => (h < 1 ? 'under an hour' : h < 10 ? `about ${Math.round(h)} h` : `${Math.round(h)} h`);
function renderMind() {
  view.replaceChildren();
  if (!lastStatus) { view.append(el('p', 'quiet', 'Waiting for the island to answer.')); return; }
  const needs = { ...lastStatus.needs, ...(live && live.water >= 0 ? { water: live.water } : {}), ...(live && live.warm >= 0 ? { warm: live.warm } : {}) };
  const self = { ...((live && live.sim) || {}), t: Date.now(), needs, strain: live && live.nerves ? live.nerves.v : 0, chill: needs.warm }, mood = moodShown(self), own = feltNow(self);
  const low = Object.keys(needs).filter((n) => needs[n] < 40).length;
  const N = (live && live.nerves) || { v: 0, word: 'calm', why: [] }, stress = N.v;
  const happy = Math.round(((mood + 1) / 2) * 100);

  const feel = el('div', 'entry');
  feel.append(el('h2', '', 'HOW HE FEELS'));
  feel.append(el('p', '', cap1(feelingShown(self))));
  if (own.length) feel.append(el('p', 'quiet', `In his own words, ${ago(self.felt.at)}: ${own.join(' and ')}. His nerves: ${N.word}.`));
  else feel.append(el('p', 'quiet', `Going by his body and his nerves.`));
  const row1 = el('div', 'mrow'); row1.append(el('span', '', 'happiness'), meter(happy, happy > 55 ? '#6aa88a' : happy > 35 ? '#d6a74f' : '#c9684f'), el('b', '', `${happy}`));
  const row2 = el('div', 'mrow'); row2.append(el('span', '', 'stress'), meter(stress, stress < 30 ? '#6aa88a' : stress < 55 ? '#d6a74f' : '#c9684f'), el('b', '', `${stress}`));
  feel.append(row1, row2, el('p', 'quiet', low ? `${low} of his needs ${low > 1 ? 'are' : 'is'} running low.` : 'Nothing is running low right now.'), ...(N.why.length ? [el('p', 'quiet', `On his nerves: ${N.why.join('; ')}.`)] : []), ...(live && live.hurts && live.hurts.now.length ? [el('p', 'quiet', `Hurt: ${live.hurts.now.map((h) => h.text).join('; ')}.`)] : []));
  view.append(feel);

  const pri = el('div', 'entry');
  pri.append(el('h2', '', 'WHAT HE NEEDS MOST'));
  const order = Object.keys(needs).sort((a, b) => needs[a] - needs[b]);
  order.forEach((n, i) => {
    const v = Math.max(0, Math.min(100, needs[n]));
    const hrs = Math.max(0, (v / 80) * (NEED_HOURS[n] || 10));
    const r = el('div', 'mrow');
    r.append(el('span', '', `${i + 1}. ${NEED_WORDS[n]}`), meter(v, v > 55 ? '#6aa88a' : v > 30 ? '#d6a74f' : '#c9684f'), el('b', '', `${Math.round(v)}`));
    pri.append(r);
    if (i === 0) pri.append(el('p', 'quiet', n === 'warm' ? `${coldWords(v) ? `He is ${coldWords(v)}` : 'Warm enough'}. The lower it goes the worse he feels: chilly under 46, shivering under 36, very cold under 26, frozen through under 16. Once he shivers he heads for ${FIXES.warm}.` : `${v < 40 ? 'His first priority' : 'Next to run low'}: ${LOW_WORDS[n] || NEED_WORDS[n]}, all used up in ${hoursWords(hrs)} if ignored. He would head for ${FIXES[n]}.`));
  });
  view.append(pri);

  const L = live || {};
  const q = (L.sim && L.sim.queue) || [];
  const now = el('div', 'entry');
  now.append(el('h2', '', 'RIGHT NOW'), el('p', '', lastStatus.label));
  const t = (L.thoughts || []).at(-1);
  if (t) now.append(el('p', 'quiet', `Last thought, ${ago(t.at)}: “${t.text}”`)); { const b = bodyFirst(L.sim, t); if (b) now.append(el('p', 'quiet', b)); }
  if (lastStatus && lastStatus.sleeping && L.dream && L.dream.text) now.append(el('p', 'q', `Dreaming: “${L.dream.text}”`));
  if (q.length) now.append(el('p', '', 'Plan: ' + planLine(q.slice(0, 5))));
  else now.append(el('p', 'quiet', 'Nothing planned. He is following his instincts and needs.'));
  const b = L.browsing;
  if (b && b.at && Date.now() - b.at < 6 * 3600000) now.append(el('p', 'quiet', `Last looked up at the cafe: ${b.title || b.query}`));
  view.append(now);

  const inText = mentions(L); addWorldSections(view, L, el, ago, { more, things: (h) => benchThings(L, el, h, inText, toThing), mindUrl, getKey: keyGet, setKey: keySet }); renderTastes(view, L, el);


}

let live = null; // what the always-on part last told us
const planLine = (steps) => planned(inWords(steps), hisNames(live)); // a tool he has only thought of is not told as if he had it

// every moment of the frog's days, newest first, grouped by island day
const QUIET_KINDS = new Set(['amble', 'wait', 'refused']);
function dayLog() {
  const out = [];
  const L = live || {};
  for (const e of L.events && L.events.length ? L.events : data.events) {
    if (QUIET_KINDS.has(e.kind)) continue;
    if (e.kind === 'think' && e.text) { out.push({ t: e.t, kind: 'say', text: e.text }); continue; }
    if (e.kind === 'make' && e.text && /^tried\b/i.test(e.label || '')) { out.push({ t: e.t, kind: e.kind, text: cap1(ofHim(aim(e.label))), came: e.text }); continue; } // what he meant to do, and then what came of it
    out.push({ t: e.t, kind: e.kind, text: (e.kind === 'make' ? ofHim(e.label) : e.label) + (e.text ? ` — "${e.text}"` : '') });
  }
  for (const t of L.thoughts || []) out.push({ t: t.at, kind: 'thought', text: t.text, more: t.plan && t.plan.length ? 'then: ' + planLine(t.plan) : '' });
  for (const g of L.gifts || []) {
    if (g.item) continue; // the thing itself is in his log already
    out.push({ t: g.at, kind: 'note', text: `Someone ${g.picture ? 'showed him a picture' : g.toQuill ? 'left Quill a message' : 'left him a message'}: “${g.text}”` });
    if (g.seenAt && g.reaction) out.push({ t: g.seenAt, kind: 'thought', text: g.reaction, more: 'in answer to the note' });
  }
  for (const c of L.creations || []) out.push({ t: c.madeAt, kind: 'make', text: `Made a ${c.kind}${c.name ? ` called “${c.name}”` : ''}${c.near ? ` near ${c.near}` : ''}` });
  for (const r of data.log) if (r.status === 'woke' && r.journal) out.push({ t: Date.parse(r.at), kind: 'reflection', text: r.journal, more: `Reflection ${r.n}` });
  const seen = new Set();
  return out.filter((e) => Number.isFinite(e.t)).sort((a, b) => b.t - a.t).filter((e) => { const k = `${Math.round(e.t / 1000)}|${e.kind}|${e.text}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

const KIND_LABEL = { learned: 'took away', thought: 'thought', say: 'said', note: 'note', make: 'made', pad: 'wrote', weather: 'weather', name: 'name', gift: 'given', wish: 'wish', wildfrog: 'heard', farcall: 'heard', reflection: 'reflection', instinct: 'body', sleep: 'asleep', dream: 'dream', radio: 'radio', workshop: 'workshop', talk: 'friend', fire: 'fire', feeling: 'body' };
const badgeOf = (e) => { const w = e.kind === 'make' ? deedLabel(`${e.text} ${e.came || e.more || ''}`) : KIND_LABEL[e.kind]; return w ? w.charAt(0).toUpperCase() + w.slice(1) : ''; };

function renderLife() {
  view.replaceChildren();
  const entries = dayLog();
  if (!entries.length) { view.append(el('p', '', 'Nothing recorded yet.')); return; }
  const thingsIn = mentions(live || {});
  const born = (data.state && data.state.born) || null;
  const diaries = new Map(((live && live.diary) || []).map((d) => [d.day, d]));
  const days = new Map(); for (const e of entries) { const k = Math.floor(e.t / ISLAND_DAY); if (!days.has(k)) days.set(k, []); days.get(k).push(e); }
  const all = el('button', 'more', everyStep ? 'Show only what mattered' : 'Show every small step too'); all.type = 'button'; all.dataset.key = 'every'; all.addEventListener('click', () => { everyStep = !everyStep; show(current); }); view.append(all);
  const at = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  [...days].forEach(([k, list], n) => {
    const start = k * ISLAND_DAY, d = diaries.get(k), kept = everyStep ? list : list.filter((e) => KIND_LABEL[e.kind]);
    const label = `Island day ${born ? islandDay(start, born) : '?'}, ${new Date(start).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}, ${at(start)} to ${at(start + ISLAND_DAY)}`;
    if (!kept.length && !d) return;
    let nth = 0; const shown = new Map(); // a thing he keeps coming back to is not shown again on every line
    view.append(dayCard(el, label, d && d.text, () => (nth = 0, shown.clear(), kept).map((e) => {
      const row = el('div', 'logrow ' + e.kind), body = el('div', 'what'), said = el('span', e.kind === 'thought' || e.kind === 'say' ? 'q' : '', e.text); row.append(el('span', 'when', at(e.t)));
      body.append(said); { const m = longText(el, said, `log|${e.t}|${e.kind}`); if (m) body.append(m); } if (e.more) body.append(el('small', 'quiet', e.more)); if (e.came) { const c = el('p', 'came', e.came); body.append(c); const m = longText(el, c, `came|${e.t}`); if (m) body.append(m); }
      nth += 1; const things = thingsIn(`${e.text} ${e.came || e.more || ''}`, /^(make|workshop|touch|work|weathered)$/.test(e.kind)).filter((t) => !(nth - shown.get(t.who) < 8)); for (const t of things) shown.set(t.who, nth); if (things.length) body.append(saidThings(live || {}, el, things, toThing));
      { const sc = ((live && live.scenes) || []).find((x) => Math.abs(x.at - e.t) < 1500); if (sc && /^tried\b/i.test(e.text)) { const b = el('button', 'more', 'Watch it'); b.type = 'button'; b.dataset.key = `watch|${e.t}`; b.addEventListener('click', async () => { b.disabled = true; try { const { watch } = await import('./watch.js?v=20261221zzzzzzzzzzzt'); if (!watch(sc, at(e.t))) b.textContent = 'It cannot be shown here'; } finally { b.disabled = false; } }); body.append(b); } }
      row.append(el('span', 'badge', badgeOf(e)), body); return row;
    }), n === 0, `${kept.length} thing${kept.length === 1 ? '' : 's'}`));
  });
}
let everyStep = false;
function toThing() { turnTo('Mind', 'His things'); show(TABS.findIndex((x) => x[0] === 'Mind')); const d = view.querySelector('.tdetail'); if (d) d.previousElementSibling.scrollIntoView({ block: 'start' }); panel.scrollTop -= 70; }

function renderNotes() {
  view.replaceChildren();
  const box = el('div', 'entry'); box.append(el('h2', '', 'What he keeps in mind'));
  for (const l of (data.notes.trim() || 'Nothing yet.').split('\n')) if (l.trim() && !/^# /.test(l)) box.append(/^#/.test(l) ? el('h2', '', l.replace(/^#+\s*/, '')) : el('p', '', l.replace(/^\s*[-*]\s+/, '')));
  view.append(box);
}

// how the whole thing runs, for whoever looks after it
const ADDED = { places: 'the six places', scenery: 'grass and bushes', pebble: 'a pebble', sprout: 'a sprout', raincatcher: 'a rain catcher', rainrings: 'rings where rain falls', raintick: 'the tick of rain', leafdrip: 'drips off leaves', poolrim: 'a rim round the pool', bowlbeads: 'beads of water in a bowl', secondpool: 'a second pool', wetmarks: 'wet marks where he has walked' };
function renderRunning() {
  view.replaceChildren(); renderHealth(view, live || {}, el);
  const box = el('div', 'entry'); box.append(el('h2', '', 'Files that build the island'));
  for (const t of data.things) { const k = t.replace(/^.*\//, '').replace(/\.js$/, ''), p = el('p', '', ADDED[k] ? `${cap1(ADDED[k])}: ` : ''); p.append(fileLink('docs/' + t)); box.append(p); }
  if (!data.things.length) box.append(el('p', 'quiet', 'None yet.')); view.append(box);
}

const giftPart = (want) => () => { askGifts(mindUrl, live, () => { if (current === GIFTS_TAB && !inUse(view)) show(current); }); renderGifts(view, live || {}, el, want, toThing); };
function wishPart() { view.replaceChildren(); renderWishes(view, live || {}, el, { mindUrl, getKey: keyGet, setKey: keySet }); }

const cap1 = (t) => { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }, plural = (n, w) => `${n || 'no'} ${w}${n === 1 ? '' : 's'}`;
const paged = (name, band, parts) => [name, () => page(view, el, name, band, parts)];
const TABS = [
  ['Journey', () => renderJourney(view, live, data, lastStatus, el, ago, () => button.click())],
  paged('Mind', () => { const t = ((live && live.thoughts) || []).at(-1); return [lastStatus ? `${cap1(lastStatus.label)}, feeling ${lastStatus.mood}` : 'His mind', t ? `“${clip(t.text, 220)}” (${ago(t.at)})${bodyFirst(live && live.sim, t) ? `. ${bodyFirst(live.sim, t)}` : ''}` : '']; }, [
    ['How he is', renderMind, /^(HOW HE FEELS|WHAT HE NEEDS MOST|RIGHT NOW|WHAT HE WOULD LIKE|WHAT HE LAST SAW|WHAT HE THINKS OF HIS FOOD|DREAMS)$/], ['Skills', skillsPart, null, 'full'], ['Interests', renderInterests, null, 'full'], ['His things', () => renderThings(view, live || {}, el, () => show(current)), null, 'full'], ['Materials', renderMind, /^(WHAT HE HAS DONE AT THE BENCH|WHAT HE HAS TO MAKE THINGS FROM)$/], ['Reading', renderMind, /^(READING|WHAT HE HAS HEARD AND WATCHED|THE SLATE)$/]]),
  paged('Quill', () => { const Q = live && live.quill; return Q ? [`${Q.name} is ${Q.activity || 'somewhere in the hedgerow'}`, `He and ${(live && live.name) || 'the frog'} ${Q.stage}. A hedgehog with a life of his own.`] : ['Quill', '']; }, [
    ['Lately', quillTab, /^(WHAT HE HAS BEEN UP TO|WHAT QUILL MEANS TO DO|WHAT HE HAS BEEN THINKING|QUILL'S JOURNAL)$/], ['The two of them', quillTab, /^(FRIENDSHIP|WHAT THEY HAVE SAID TO EACH OTHER)$/], ['What he likes', quillTab, /^(WHAT HE IS INTO|WHAT HE HAS WATCHED|WHAT QUILL KEEPS|WHAT QUILL READ)$/], ['Talk to him', quillTab, /^(TALK TO|LEAVE SOMETHING FOR)/]]),
  paged('Made', () => ['What he has made', `${cap1(plural(((live && live.art) || []).length, 'picture'))} and ${plural(((live && live.music && live.music.tunes) || []).length, 'tune')} so far.`], [['Pictures', () => { view.replaceChildren(); renderArt(view, live || {}, el, ago); }], ['Music', () => renderMusic(view, live || {}, el, ago, { sound, turnOn: async () => { await sound.enable(true); if (soundBtn) { soundBtn.textContent = 'sound on'; soundBtn.classList.add('on'); } } })]]),
  paged('Radio', () => radioBand(live), [['On now', () => renderOnNow(view, live || {}, el, ago, radioUI.dock)], ['Stations', () => (radioUI.dock(null), renderStations(view, live || {}, el, ago, () => show(current))), null, 'full'], ['What he heard', () => (radioUI.dock(null), renderHeard(view, live || {}, el, ago))], ['Saved', () => (radioUI.dock(null), renderSaved(view, live || {}, el, ago))]]),
  paged('Diary', () => [data.state.born ? `Island day ${islandDay(Date.now(), data.state.born)}` : 'His days', metaEl.textContent.replace(/^island day \d+ · /, '').replace(/^./, (c) => c.toUpperCase()).replaceAll(' · ', ', ') + '.'], [['Day by day', renderLife, null, true], ['Reflections', renderActivity, null, true], ['Notes to himself', renderNotes, null, true], ['Croakpad', () => renderPad(view, live || {}, el, ago, () => show(current)), null, true]]),
  paged('Island', () => ['The island', live && live.weather ? cap1(weatherSentence(live.weather)) + '.' : ''], [['Map', () => { view.replaceChildren(); renderWho(view, () => live, el, ago); }, null, 'full'], ['Creatures', () => { view.replaceChildren(); renderFolk(view, live, el, ago); }], ['How it runs', renderRunning]]),
  paged('Gifts', () => { const all = giftList(live), first = all.length ? Math.min(...all.map((g) => g.at)) : 0; return ['Left for him', first ? `${countOf(all)} since ${new Date(first).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Europe/London' })}.` : '']; }, [['Everything', giftPart('all'), null, true], ['Objects', giftPart('thing'), null, true], ['Messages', giftPart('said'), null, true], ['Wishes', wishPart, null, true]]),
];
function quillTab() { view.replaceChildren(); renderQuillTab(view, live || {}, el, ago, { mindUrl, getKey: keyGet, setKey: keySet }); }
useTags(thingTag, thumb); let current = 0, radioUI = null;
const GIFTS_TAB = TABS.findIndex((x) => x[0] === 'Gifts');
function show(i) {
  stopTune(); if (radioUI) radioUI.dock(null); current = i; document.documentElement.classList.toggle('ongifts', i === GIFTS_TAB);
  [...tabsEl.children].forEach((b, j) => b.classList.toggle('on', j === i));
  { const b = tabsEl.children[i]; if (b) tabsEl.scrollLeft = b.offsetLeft - (tabsEl.clientWidth - b.offsetWidth) / 2; }
  TABS[i][1]();
}
TABS.forEach(([label], i) => { const b = el('button', '', label); b.addEventListener('click', () => { show(i); panel.scrollTop = 0; }); tabsEl.append(b); });

button.addEventListener('click', () => {
  const open = panel.classList.toggle('open');
  button.textContent = open ? 'close' : 'activity';
  document.documentElement.classList.toggle('panelopen', open);
  if (open) show(current); else radioUI.dock(null);
});
button.textContent = 'activity';

// leaving the frog something, from the page itself. It goes to the always-on part, which reads it within minutes.
// Only someone with the passphrase can leave a note; anyone can read what has been left.
let mindUrl = null;
fetch('config.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((c) => { if (c && typeof c.mindUrl === 'string') mindUrl = c.mindUrl.replace(/\/$/, ''); if (mindUrl && current === GIFTS_TAB && panel.classList.contains('open')) show(current); }).catch(() => {});

buildGiftBox(el, () => mindUrl, () => current === GIFTS_TAB);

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
for (const n of ['belly', 'rest', 'social', 'curiosity', 'comfort', 'warmth', 'water']) {
  const label = el('span', '', n);
  const track = el('i');
  const fill = el('b');
  track.append(fill);
  needsEl.append(label, track);
  NEED_ROWS[n] = fill;
}
// a caption under the frog: what it is doing right now, and the detail behind it
function showNow(s) {
  if (!nowBar) return;
  const L = live || {};
  const q = (s.label || '').trim();
  nowBar.firstElementChild.textContent = q ? q.charAt(0).toUpperCase() + q.slice(1) : '';
  let sub = '';
  const recent = (list, ms) => (list || []).filter((x) => Date.now() - (x.at || 0) < ms).slice(-1)[0];
  if (s.sleeping) sub = L.dream && L.dream.text ? `dreaming: “${L.dream.text}”` : 'sleeping';
  else if (/radio/.test(q) && L.radio && L.radio.now) { const r = L.radio.now; sub = `${r.station ? r.station.name : 'the radio'} · ${dialText(r.wave || 'FM', r.freq)}${r.title && (!r.station || r.title !== r.station.name) ? ' · ' + r.title : ''}`; }
  else if (/workbench/.test(q)) { const h = recent(L.workshop && L.workshop.history, 25 * 60000); sub = h ? h.text : 'deciding what to do with the things on the bench'; }
  else if (s.mode === 'type' && writing(L)) sub = doing(writing(L));
  else if (s.mode === 'type' && screenOf(L.browsing) && Date.now() - L.browsing.at < 15 * 60000) sub = L.browsing.title ? `reading about ${L.browsing.title}` : `searching for ${L.browsing.topic}`;
  else {
    const t = (L.thoughts || []).at(-1);
    const queue = planLine(((L.sim && L.sim.queue) || []).slice(0, 2));
    if (t && Date.now() - t.at < 8 * 60000) sub = `“${clip(t.text, 150)}”`;
    else if (queue) sub = 'next: ' + queue;
  }
  nowBar.lastElementChild.textContent = sub;
}
function showMind() {
  if (!live) return;
  const t = (live.thoughts || []).at(-1);
  const q = (live.sim && live.sim.queue) || [];
  mindEl.replaceChildren();
  if (t) {
    mindEl.append(el('q', '', `“${t.text}”`));
    const next = planLine(q.slice(0, 3));
    const did = (live.events || []).filter((e) => e.kind === 'make' && e.label && e.t >= t.at && e.t - t.at < 5000).map((e) => ofHim(aim(e.label)));
    if (did.length) mindEl.append(el('small', '', `then he ${did.slice(0, 2).join(', and ')}`)); // what came of the thought, so it does not read as if it were still to do
    { const b = bodyFirst(live.sim, t); if (b) mindEl.append(el('small', '', b)); }
    mindEl.append(el('small', '', `thought ${ago(t.at)}${next ? ' · next: ' + next : ''}`));
  } else mindEl.append(el('small', '', 'no thoughts yet, he is just getting on with things'));
  renderQuillCard(document.getElementById('qcard'), live, el, ago, () => { if (!panel.classList.contains('open')) button.click(); show(TABS.findIndex((x) => x[0] === 'Quill')); });
  const skl = document.getElementById('skillsline');
  if (skl) skl.textContent = (live.skills || []).slice(0, 4).map((k) => `${k.name} L${k.level}`).join(' · ');
}


// the cafe screen: when it sits at the computer, show what it searched for and what it is reading
function showCafe(atScreen, reading = false) {
  if (reading) { shutPad(cafeEl); cafeEl.classList.add('on'); showBook(cafeEl, live); return; } // with a book he sits in the nook, and it is the pages that are shown
  if (shutBook(cafeEl)) cafeKey = '';
  const b0 = screenOf(live && live.browsing);
  // sitting at the computer always shows the screen: the last page he looked at, or a waiting page if he has not looked anything up yet
  cafeEl.classList.toggle('on', !!atScreen);
  if (!atScreen) { if (shutPad(cafeEl)) cafeKey = ''; return; }
  { const on = writing(live); if (on) { showPad(cafeEl, el, live.pad, on); return; } if (shutPad(cafeEl)) cafeKey = ''; } // he writes first, and looks things up after
  const b = b0 && b0.at ? b0 : { at: 0, topic: 'waiting', query: 'looking something up…', source: 'search', results: [], extract: '' };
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
    if (b.article) body.append(el('small', '', `${b.article.of > 1 ? `Part ${b.article.part} of ${b.article.of} · ` : ''}${b.source === 'craft' ? 'an old book, Project Gutenberg' : 'from Wikipedia, CC BY-SA'}`));
    body.append(el('p', b.book || b.source === 'poetry' ? 'passage' : '', b.extract || ''));
    if (b.seen) body.append(el('p', 'quiet', 'What he saw in the picture: ' + b.seen));
    // a real recording: the frog is given the description, and you can hear the clip it is listening to
    if (b.audio && /^https:\/\/(upload\.wikimedia\.org|static\.inaturalist\.org|inaturalist-open-data\.s3\.amazonaws\.com)\//.test(b.audio)) {
      const btn = el('button', 'hear', '▶ hear what it is listening to');
      let au = null;
      btn.addEventListener('click', () => {
        if (au && !au.paused) { au.pause(); btn.textContent = '▶ hear what it is listening to'; return; }
        au = au || new Audio(b.audio); au.volume = 0.8; au.onended = () => { btn.textContent = '▶ hear what it is listening to'; };
        au.play().then(() => { btn.textContent = '■ stop'; }).catch(() => { btn.textContent = 'could not play that one'; });
      });
      body.append(btn);
    }
  }
  cafeEl.replaceChildren(bar, body);
  // the search is typed out letter by letter, and the page appears once it is done
  clearInterval(cafeTyper);
  const q = body.querySelector('.q');
  if (q && b.at) {
    const full = q.textContent; let i = 0;
    q.textContent = ''; q.classList.add('typing');
    for (const k of Array.from(body.children)) if (k !== q) k.style.visibility = 'hidden';
    cafeTyper = setInterval(() => {
      i += 1; q.textContent = full.slice(0, i);
      if (i >= full.length) { clearInterval(cafeTyper); q.classList.remove('typing'); for (const k of Array.from(body.children)) k.style.visibility = ''; }
    }, Math.max(35, Math.min(110, 2600 / Math.max(1, full.length))));
  }
}
let cafeTyper = 0;

let weatherText = '';
window.addEventListener('frog-mind', (e) => {
  live = e.detail;
  buttonSounds(live); farSounds(live);
  // a name it chose live shows straight away
  if (live.name) { nameEl.textContent = live.name; document.title = live.name; }
  weatherText = live.weather ? weatherSentence(live.weather) || '' : '';
  showMind();
  if (panel.classList.contains('open') && TABS[current][0] !== 'Made' && !inUse(view)) show(current);
});
// ---------- the radio lives in radioui.js ----------
radioUI = makeRadioUI({ getLive: () => live, getStatus: () => lastStatus });
const showRadio = () => radioUI.show();

// ---------- sound: only what the frog has made for itself, and only when a visitor switches it on ----------
const sound = makeSound();
const soundBtn = document.getElementById('sound');
async function loadSounds() {
  try {
    const r = await fetch('sounds.json?v=' + Math.floor(Date.now() / 60000));
    if (r.ok) sound.load(await r.json());
  } catch {}
  if (soundBtn) soundBtn.style.display = 'block';
}
loadSounds();
setInterval(loadSounds, 10 * 60000);
if (soundBtn) soundBtn.addEventListener('click', async () => {
  const on = await sound.enable(!sound.enabled);
  soundBtn.textContent = on ? 'sound on' : 'sound off';
  soundBtn.classList.toggle('on', on);
  if (radioUI.listen) radioUI.listen(on); // one press for all the sound, the radio too
});
// the rain frog sound button: each time he presses it the recording plays (one press, one recording); once it has given out his own voice is a rain frog's
let buttonSeen = null;
function buttonSounds(d) {
  try {
    sound.setTuned(d.voice === 'rainfrog');
    const b = ((d.workshop && d.workshop.items) || []).find((i) => i.button);
    if (!b || !b.pressedAt) return;
    if (buttonSeen === null) { buttonSeen = b.pressedAt; return; } // already pressed before this page opened
    if (b.pressedAt === buttonSeen) return;
    buttonSeen = b.pressedAt;
    if (sound.enabled) sound.play('wild');
  } catch {}
}
// the call that comes over the sea on a rare still night: the same recording as his own voice, a very long way off
let farSeen = null;
function farSounds(d) { const at = (d.far && d.far.calledAt) || 0; if (farSeen !== null && at > farSeen && Date.now() - at < 10 * 60_000 && sound.enabled) sound.play('farcall'); farSeen = at; }
let lastMode = null, lastRain = 0;
wireMusic(sound);
window.addEventListener('frog-say', () => sound.trigger('say'));
window.addEventListener('rf-rain', (e) => { if (sound.rain) sound.rain(e.detail.r, e.detail.leaves, e.detail.roof); if (sound.blow) sound.blow(e.detail.b || 0, e.detail.leaves, e.detail.roof); });
window.addEventListener('rf-owl', (e) => sound.hoot && sound.hoot(e.detail));
window.addEventListener('rf-work', (e) => sound.work && sound.work(e.detail));
window.addEventListener('rf-thunder', (e) => sound.thunder && sound.thunder(e.detail));
window.addEventListener('frog-tongue', () => sound.play('tongue'));
window.addEventListener('stream-near', (e) => sound.brook(e.detail));
window.addEventListener('rf-burst', (e) => sound.burst && sound.burst(e.detail));
window.addEventListener('rf-growl', (e) => sound.growl && sound.growl(e.detail));
window.addEventListener('frog-gulp', () => sound.play('gulp'));
window.addEventListener('frog-status', (e) => {
  const s = e.detail;
  lastStatus = s;
  updateReadFx(live, s);
  if (s.mode !== lastMode) { lastMode = s.mode; sound.trigger(s.mode); }
  if (s.mode === 'type') sound.trigger('type'); // keeps clattering while it types
  wireMusic.live = live;
  if (live && live.weather && weatherInfo(live.weather).wet && !snowing(live.weather) && Date.now() - lastRain > 14000) { lastRain = Date.now(); sound.trigger('rain'); }
  if (panel.classList.contains('open') && TABS[current][0] === 'Mind' && Date.now() - (renderMind.at || 0) > 8000 && !inUse(view)) { renderMind.at = Date.now(); show(current); }
  if (panel.classList.contains('open') && TABS[current][0] === 'Journey') journeyNow(live, s, ago);
  showCafe(s.mode === 'type' || !!s.atScreen, s.mode === 'readbook' && !s.sleeping);
  showRadio();
  showNow(s);
  if (live) showMind(); // keeps the "thought 3 min ago" fresh
  document.documentElement.classList.toggle('night', !!s.dark);
  { const more = ` · feeling ${s.mood} · ${s.part}${weatherText ? ' · ' + weatherText : ''}`; if (doingEl.dataset.was !== s.label + more) { doingEl.dataset.was = s.label + more; doingEl.replaceChildren(el('b', '', s.label), el('span', 'dot', ' · '), el('span', '', more.slice(3))); } }
  const low = [];
  for (const n of Object.keys(NEED_ROWS)) {
    const v = Math.max(0, Math.min(100, n === 'warmth' ? (live && live.warm) ?? 70 : n === 'water' ? (live && live.water) ?? 70 : s.needs[n]));
    NEED_ROWS[n].style.width = v + '%';
    if (v < 35) low.push(n);
    NEED_ROWS[n].style.background = v > 55 ? '#6aa88a' : v > 30 ? '#d6a74f' : '#c9684f';
  }
  { const e = document.getElementById('lowneeds'), t = low.length ? `Running low: ${low.join(', ')}` : ''; if (e && e.textContent !== t) e.textContent = t; }
});
