// The Mind tab's sections about its own little world: radio, workshop, friend, reading and dreams.
// Kept apart from ui.js so that file stays small enough for the frog to edit.
import { PLACES as LAND } from './life.js?v=20261221zzzzzzzq';
import { BANDS } from './radio.js?v=20261221zzzzzzzq';
const clip = (t, n) => { t = String(t == null ? '' : t); if (t.length <= n) return t; const c = t.slice(0, n); const i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); if (i > n * 0.5) return c.slice(0, i + 1); const j = c.lastIndexOf(' '); return (j > n * 0.5 ? c.slice(0, j) : c).replace(/[,;:\s]+$/, '') + '…'; };

export function addWorldSections(view, L, el, ago, ctx = {}) {
  // what is in his home, where each thing came from, and why he has it
  { const day = (t) => (t ? `, ${ago(t)}` : ''), from = (s) => (!s || s.by === 'unknown' ? 'Nobody wrote down where it came from' : s.by === 'quill' ? `Quill gave it to him${day(s.at)}` : s.by === 'you' ? `You left it for him${day(s.at)}` : s.by === 'found' ? `He found it${s.where ? ` ${s.where}` : ''}${day(s.at)}` : s.by === 'made' ? `He made it${s.how ? ` ${s.how}` : ''}${s.how && s.how.length > 60 ? `. That was ${ago(s.at)}` : day(s.at)}` : 'It was there when he came');
    const H = { x: LAND.burrow.x, z: LAND.burrow.z }, things = [...(L.out || []).filter((p) => p.home), ...(L.creations || []).filter((c) => c.kind !== 'plant' && Math.hypot(c.x - H.x, c.z - H.z) < 2.5).map((c) => ({ name: c.name || c.kind, src: { by: 'made', at: c.madeAt }, why: c.for || null, now: null }))], he = el('div', 'entry');
    he.append(el('h2', '', 'IN HIS BURROW')); for (const p of things) { he.append(el('p', 'k', p.name)); he.append(el('p', '', `${from(p.src)}.${p.leftAt ? ` He put it here ${ago(p.leftAt)}.` : ''}${p.now ? ` It is ${p.now}.` : ''}`)); he.append(el('p', 'quiet', p.why ? `Why: ${p.why}` : 'He has not said why he keeps it here.')); }
    if (!things.length) he.append(el('p', 'quiet', 'Nothing yet. Whatever is in here, he will have brought in himself.')); view.append(he); }
  // the workshop and the radio
  if (L.radio) {
    const R = L.radio, W = L.workshop || { items: [], history: [] };
    const wr = el('div', 'entry');
    wr.append(el('h2', '', 'RADIO'));
    wr.append(el('p', '', `Level ${R.level} of 7: it ${R.words}.${R.next ? ` ${R.next} more listens to the next level.` : ''}`));
    if (R.favourites && R.favourites.length) wr.append(el('p', 'quiet', `It keeps coming back to: ${R.favourites.map((b) => BANDS[b].name).join(', ')}.`));
    if (R.schedule && Object.keys(R.schedule).length) wr.append(el('p', 'quiet', `Its own listening schedule: ${Object.entries(R.schedule).map(([p, b]) => `${p}: ${BANDS[b].name}`).join(', ')}.`));
    if (R.found && R.found.length) wr.append(el('p', 'quiet', `Distant stations it has found: ${R.found.map((b) => BANDS[b].name).join(', ')}.`));
    if (R.programme) { wr.append(el('p', 'q', `On air today: ${R.programme.title}`)); if (R.programme.text) wr.append(el('p', 'quiet', R.programme.text)); }
    if (R.shows && R.shows.length) wr.append(el('p', '', `Its shows: ${R.shows.map((s) => `${s.title} around ${String(s.hour).padStart(2, '0')}:00`).join(', ')}. It walks over to listen when the time comes.`));
    for (const c of (R.catalogue || []).slice().reverse()) {
      const p = el('p', 'quiet', `Saved (${c.station ? c.station.name : BANDS[c.band].name}): ${c.title}${c.note ? ' — ' + c.note : ''} `);
      const b = el('button', 'replay', '▶ play');
      b.addEventListener('click', () => window.dispatchEvent(new CustomEvent('radio-play', { detail: { id: 'saved' + c.at, band: c.band, freq: c.freq || 90, topic: c.topic, title: c.title, extract: (c.lines || []).join(' '), lines: c.lines || [], stream: c.stream, station: c.station, nowPlaying: c.nowPlaying, digits: c.digits, morse: c.morse } })));
      p.append(b); wr.append(p);
    }
    const rec = (R.recent || []).slice().reverse().slice(0, 4);
    if (rec.length) { wr.append(el('p', 'k', 'Lately it listened to:')); for (const e of rec) wr.append(el('p', 'quiet', `${ago(e.at)}: ${BANDS[e.band].name}${e.title ? ' · ' + e.title : ''}${e.solved ? ' (worked out the signal)' : ''}`)); }
    if (R.follow && R.follow.live) { wr.append(el('p', 'k', `Following along on ${R.follow.station}:`)); for (const n of R.follow.notes.slice(-4)) wr.append(el('p', 'quiet', n.text)); }
    if ((R.programmes || []).length) { wr.append(el('p', 'k', 'What it has sat and listened to:')); for (const p of R.programmes.slice().reverse()) { wr.append(el('p', '', `${ago(p.at)}, ${p.station}, ${p.minutes} minutes. ${p.text}`)); for (const k of p.kept || []) wr.append(el('p', 'k', `kept: ${k}`)); if (p.wonder) wr.append(el('p', 'k', `wants to know: ${p.wonder}`)); if (p.mine) wr.append(el('p', 'quiet', `“${p.mine}”`)); } }
    view.append(wr);
    const wk = el('div', 'entry');
    wk.append(el('h2', '', 'WORKSHOP'));
    const names = (where) => { const n = new Map(); for (const i of W.items.filter((i) => i.where === where)) n.set(i.name, (n.get(i.name) || 0) + 1); return [...n].map(([k, v]) => (v > 1 ? `${k} (×${v})` : k)); };
    const line = (label, arr) => { if (arr.length) wk.append(el('p', '', `${label}: ${arr.join(', ')}.`)); };
    if ((L.pack || []).length) wk.append(el('p', '', `In his pack: ${L.pack.map((p) => `${p.name}${p.now ? ` (${p.now})` : ''}${p.src && p.src.by === 'quill' ? ', from Quill' : p.src && p.src.by === 'you' ? ', from you' : ''}`).join('; ')}.`));
    const left = (L.out || []).filter((p) => p.place && !p.home); if (left.length) wk.append(el('p', '', `Left out on the island: ${left.map((p) => `${p.name}, ${p.place} (${p.now})`).join('; ')}.`));
    line('Waiting at the shrine', names('offered'));
    line('On the bench', names('bench'));
    line('Kept on the shelves', names('shelf'));
    if (!W.items.length) wk.append(el('p', 'quiet', 'The bench is empty. Leave something at the shrine and he may carry it here.'));
    for (const h of (W.history || []).slice().reverse().slice(0, 5)) wk.append(el('p', 'quiet', `${ago(h.at)}: ${h.text}`));
    view.append(wk);
  }

  // things he wishes for: leaving them on the offer table meets the wish
  if ((L.wishes || []).length) {
    const wi = el('div', 'entry'); wi.append(el('h2', '', 'WHAT HE WOULD LIKE'));
    for (const w of L.wishes.slice().reverse()) wi.append(el('p', 'k', `${w.name}${w.why ? `: ${w.why}` : ''}${w.times > 1 ? ` (wished ${w.times} times)` : ''}${w.status && w.status !== 'open' ? ` · ${w.status}` : ''}`));
    wi.append(el('p', 'quiet', 'Answer a wish, or leave something for him on the offer table, in the Gifts tab.'));
    view.append(wi);
  }
  // what the pictures from his last look round showed, in words (taken each wake, from where he stood)
  if (!addWorldSections.sight && !addWorldSections.asked) { addWorldSections.asked = true; fetch('memory/sight.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((j) => { addWorldSections.sight = j; }).catch(() => {}); }
  if (addWorldSections.sight && addWorldSections.sight.views) {
    const sg = addWorldSections.sight, se = el('div', 'entry'); se.append(el('h2', '', 'WHAT HE LAST SAW'));
    se.append(el('p', 'k', `${ago(sg.at)}, ${sg.inCafe ? 'inside the cafe' : sg.near ? `near ${sg.near}` : 'out on the island'}`));
    for (const [k, t] of Object.entries(sg.views)) se.append(el('p', '', `${k === 'above' ? 'from above' : k}: ${t}`));
    for (const mk of sg.made || []) se.append(el('p', '', `his ${mk.kind}${mk.name ? ` “${mk.name}”` : ''}: ${mk.text}`));
    view.append(se);
  }
  // the slate: the small programs he has written and what they did
  if (L.lab) {
    const sl = el('div', 'entry'); sl.append(el('h2', '', 'THE SLATE'));
    if (!L.lab.files.length) sl.append(el('p', 'quiet', 'Nothing written on it yet.'));
    for (const f of L.lab.files.slice().sort((a, b) => b.at - a.at)) {
      sl.append(el('p', 'k', `${f.name} · run ${f.runs}x · ${ago(f.at)}`));
      sl.append(el('pre', 'codeblock', f.code));
      sl.append(el('pre', 'codeblock out' + (f.error ? ' bad' : ''), f.error ? `stopped: ${f.error}` : f.out.length ? f.out.join('\n') : '(it printed nothing)'));
      if (f.dots) sl.append(el('pre', 'codeblock grid', f.dots.join('\n').replace(/\./g, '·')));
      if (f.notes && f.notes.length) sl.append(el('p', 'quiet', '♪ ' + f.notes.map((n) => `${n.hz} Hz for ${n.ms} ms`).join(', ')));
    }
    view.append(sl);
  }
  // how far his making has come, like the first people's, one craft from the last
  if (L.tech) {
    const te = el('div', 'entry'); te.append(el('h2', '', 'HOW FAR HE HAS COME'));
    te.append(el('p', 'k', L.tech.era));
if (L.tech.groups) { const n = L.tech.groups.flatMap((g) => g.items), d = n.filter((x) => x.done).length; te.append(el('p', 'quiet', `${d} of ${n.length} crafts found out so far. He is not shown this list.`));
      for (const g of L.tech.groups) { const got = g.items.filter((x) => x.done).map((x) => `✓ ${x.label}${x.by ? ` (${x.by})` : ''}`), not = g.items.filter((x) => !x.done).map((x) => x.label); te.append(el('p', 'k', `${g.name} (${got.length}/${g.items.length})`)); if (got.length) te.append(el('p', '', got.join(' · '))); if (not.length) te.append(el('p', 'quiet', not.join(' · '))); }
    } else te.append(el('p', 'quiet', L.tech.steps.map((x) => `${x.done ? '✓' : '·'} ${x.label}`).join('   ')));
    if ((L.materials || []).length) {
      const need = { planks: ['planks', 'a saw or an axe, or split wood'], firedclay: ['fired clay', 'a hot fire'], leather: ['leather', 'a tanned skin'], cord: ['cord', 'twisted fibre'], cloth: ['cloth', 'thread and weaving'], paper: ['papyrus', 'reed strips, pressed'], bone: ['bone'], bark: ['bark'], resin: ['resin'], charcoal: ['charcoal', 'a burnt-down fire'], ochre: ['ochre'], lime: ['lime', 'chalk in great heat'], glass: ['glass', 'sand, ash and great heat'], metal: ['metal', 'ore, charcoal and great heat'], light: ['a flame', 'fire'] };
      const have = new Set(L.materials.map((x) => x.id));
      te.append(el('h2', '', 'WHAT HE HAS TO MAKE THINGS FROM'));
      te.append(el('p', '', `Always lying about: ${L.materials.filter((x) => !(x.from || []).length).map((x) => x.label).join(', ')}.`)); for (const x of L.materials.filter((x) => (x.from || []).length)) te.append(el('p', '', `${x.label[0].toUpperCase()}${x.label.slice(1)}: ${x.from.join('; ')}.`));
      const lack = Object.keys(need).filter((k) => !have.has(k));
      if (lack.length) te.append(el('p', 'quiet', 'None of these just now: ' + lack.map((k) => (need[k][1] ? `${need[k][0]} (needs ${need[k][1]})` : need[k][0])).join(', ')));
    }
    view.append(te);
  }
  // real recordings it has listened to at the booth, and what it made of them
  if ((L.heard || []).length) {
    const hd = el('div', 'entry'); hd.append(el('h2', '', 'WHAT HE HAS HEARD AND WATCHED'));
    for (const h of L.heard.slice().reverse().filter((h, i, l) => l.findIndex((o) => o.what === h.what && o.desc === h.desc) === i)) { hd.append(el('p', 'k', `${ago(h.at)}: ${h.kind === 'video' ? h.what : `a recording of ${h.what}`}`)); hd.append(el('p', 'quiet', h.desc || 'He could not put it into words.')); }
    view.append(hd);
  }
  // what it is reading
  const books = (L.reading || []);
  if (books.length) {
    const rd = el('div', 'entry');
    rd.append(el('h2', '', 'READING'));
    for (const bk of books.slice(0, 4)) rd.append(el('p', bk.done ? 'quiet' : '', `${bk.title}${bk.done ? ' (finished)' : ' (partway through)'}, ${ago(bk.at)}`));
    view.append(rd);
  }

  // what it has dreamed
  const dreams = (L.dreams || []).slice(-4).reverse();
  const dr = el('div', 'entry');
  dr.append(el('h2', '', 'DREAMS'));
  if (!dreams.length) dr.append(el('p', 'quiet', 'Nothing yet. It dreams once each sleep, about what has been on its mind.'));
  for (const d of dreams) dr.append(el('p', 'q', `${ago(d.at)}: “${d.text}”`));
  view.append(dr);
}

// The Quill tab: everything about the hedgehog in one place. What he is doing, how he and the frog get on, what he is into,
// what he has been thinking, what they have said to each other, and what you have said to him.
import * as life from './life.js?v=20261221zzzzzzzq';
import { voiceSupported, voiceOn, setVoice } from './voice.js?v=20261221zzzzzzzq';
export function renderQuillTab(view, L, el, ago, ctx = {}) {
  view.replaceChildren();
  const Q = L && L.quill;
  if (!Q) { view.append(el('p', 'quiet', 'Quill has not been heard from yet. The always-on part has to answer first.')); return; }
  const box = (title) => { const d = el('div', 'entry'); d.append(el('h2', '', title)); view.append(d); return d; };

  const now = box(Q.name.toUpperCase());
  now.append(el('p', '', Q.activity ? `Right now he is ${Q.activity.replace(/^(having|foraging|sniffing|turning|asleep|visiting)/, '$1')}.` : 'He is somewhere in the hedgerow.'));
  now.append(el('p', 'quiet', 'A hedgehog with a life of his own. He lives in the hedgerow, comes to see the frog every few hours, and nobody told him what to like.'));

  // what he has really been up to: what he chose to do, and what came of it
  const rc = box('WHAT HE HAS BEEN UP TO');
  if (!(Q.did || []).length) rc.append(el('p', 'quiet', 'Nothing finished yet. What he does will be written here, with what came of it.'));
  for (const d of (Q.did || []).slice().reverse()) { rc.append(el('p', 'k', `${ago(d.at)}, ${d.what}`)); rc.append(el('p', '', d.came)); }
  if (voiceSupported()) {
    const vb = el('button', '', voiceOn() ? 'voices: on' : 'voices: off');
    vb.addEventListener('click', () => { setVoice(!voiceOn()); vb.textContent = voiceOn() ? 'voices: on' : 'voices: off'; });
    rc.append(el('p', 'quiet', 'Switch voices on to hear Quill (low and gruff) and the frog (squeaky) speak aloud when they talk.'), vb);
  }

  const fr = box('FRIENDSHIP');
  const bar = el('div', 'bondbar'); const fill = el('i'); fill.style.width = Math.max(2, Math.min(100, Q.bond)) + '%'; bar.append(fill);
  if (Q.stay === 'asked') fr.append(el('p', '', `${Q.name} has said he would like to stay on the island, and has nowhere to live yet.`));
  if (Q.home) fr.append(el('p', '', `${Q.name} lives on the island now, in ${Q.home.name || 'a home made for him'}.`));
  fr.append(el('p', '', `They ${Q.stage}.`), bar, el('p', 'quiet', `${Q.bond} of 100. It grows when they talk and fades if they do not meet for a long time.${Q.gifts ? ` He has brought ${Q.gifts} gift${Q.gifts > 1 ? 's' : ''}.` : ''}`));

  const it = box('WHAT HE IS INTO');
  if (!(Q.interests || []).length) it.append(el('p', 'quiet', 'Nothing yet. Interests only come from what he really notices and does, so they take a while to show up.'));
  for (const i of (Q.interests || [])) {
    const row = el('p', '', ''); row.append(el('b', '', i.name), document.createTextNode(`  ${'●'.repeat(i.strength)}${'○'.repeat(Math.max(0, 5 - i.strength))}`));
    it.append(row);
    if (i.why) it.append(el('p', 'quiet', i.why));
  }

  if ((Q.watched || []).length) { const wv = box('WHAT HE HAS WATCHED'); for (const w of Q.watched.slice().reverse()) { wv.append(el('p', 'k', `${ago(w.at)}, a video called ${w.title}`)); wv.append(el('p', 'quiet', w.desc)); } }
  const th = box('WHAT HE HAS BEEN THINKING');
  const thoughts = (Q.thoughts || []).slice().reverse();
  if (!thoughts.length) th.append(el('p', 'quiet', 'No thoughts yet. He has one every half hour or so.'));
  for (const t of thoughts) th.append(el('p', 'q', `${ago(t.at)}: “${t.text}”`));

  const cv = box('WHAT THEY HAVE SAID TO EACH OTHER');
  const talks = (Q.talks || []).slice().reverse();
  if (!talks.length) cv.append(el('p', 'quiet', `${Q.name} calls by every few hours. They have not really talked yet.`));
  talks.forEach((tk, n) => {
    cv.append(el('p', 'k', `${ago(tk.at)}, about ${tk.topic}${tk.shared ? ' (something they both like)' : ''}${tk.gift ? ` · he brought: ${tk.gift}` : ''}`));
    if (n < 3) for (const l of (tk.lines || [])) cv.append(el('p', 'quiet', `${l.who === 'quill' ? Q.name : 'Frog'}: ${l.text}`));
  });

  const you = box(`TALK TO ${Q.name.toUpperCase()}`);
  if (Q.waiting) you.append(el('p', 'quiet', `He has ${Q.waiting} thing${Q.waiting > 1 ? 's' : ''} to answer and is thinking about it.`));
  for (const rp of (Q.replies || []).slice().reverse().slice(0, 4)) { you.append(el('p', 'quiet', `You: “${clip(rp.to || '', 220)}”`)); you.append(el('p', 'q', `${Q.name}: “${rp.text}”`)); }
  if (ctx.mindUrl) {
    const row = el('div', 'tellrow');
    const said = document.createElement('input'); said.placeholder = `say something to ${Q.name}`; said.maxLength = 300;
    const key = document.createElement('input'); key.type = 'password'; key.placeholder = 'passphrase'; key.value = (ctx.getKey && ctx.getKey()) || ''; key.autocomplete = 'off';
    const go = el('button', '', 'tell him'); const note = el('span', 'quiet', '');
    go.addEventListener('click', async () => {
      if (!said.value.trim()) return;
      go.disabled = true; note.textContent = '';
      try {
        const r = await fetch(ctx.mindUrl + '/tell-quill', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: said.value, key: key.value }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok) { if (ctx.setKey) ctx.setKey(key.value); said.value = ''; note.textContent = 'He heard you. He will answer in a minute or so.'; for (const d of [4000, 20000, 45000, 90000]) setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), d); } else note.textContent = j.error || 'That did not work.';
      } catch (e) { note.textContent = 'Could not reach him just now.'; }
      go.disabled = false;
    });
    row.append(said, key, go, note); you.append(row);
    // leave something for him in particular: he decides whether to keep it, give it to the frog, take it to the frog's bench or wait
    const gift = box(`LEAVE SOMETHING FOR ${Q.name.toUpperCase()}`);
    gift.append(el('p', 'quiet', `He chooses what to do with it: keep it, give it to the frog, take it to the workshop bench, or wait.${Q.shelf ? ` He has ${Q.shelf} waiting to think about.` : ''}`));
    const grow = el('div', 'tellrow');
    const gname = document.createElement('input'); gname.placeholder = 'what is it'; gname.maxLength = 60;
    const gnote = document.createElement('input'); gnote.placeholder = 'what it is like (optional)'; gnote.maxLength = 300;
    const ggo = el('button', '', 'leave it'); const gmsg = el('span', 'quiet', '');
    ggo.addEventListener('click', async () => {
      if (!gname.value.trim()) return;
      ggo.disabled = true; gmsg.textContent = '';
      try {
        const r = await fetch(ctx.mindUrl + '/offer-quill', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: gname.value, note: gnote.value, key: key.value }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok) { if (ctx.setKey) ctx.setKey(key.value); gname.value = ''; gnote.value = ''; gmsg.textContent = 'Left. He will look at it when he next wakes his mind.'; }
        else gmsg.textContent = j.error || 'That did not work.';
      } catch (e) { gmsg.textContent = 'Could not reach him just now.'; }
      ggo.disabled = false;
    });
    grow.append(gname, gnote, ggo, gmsg); gift.append(grow);
  }
  if (Q.plan) { const pl = box(`WHAT ${Q.name.toUpperCase()} MEANS TO DO`); pl.append(el('p', '', Q.plan)); }
  if ((Q.journal || []).length) { const jn = box(`${Q.name.toUpperCase()}'S JOURNAL`); for (const j of Q.journal.slice().reverse()) jn.append(el('p', 'quiet', `${ago(j.at)}: ${j.text}`)); }
  if ((Q.things || []).length) { const th = box(`WHAT ${Q.name.toUpperCase()} KEEPS`); th.append(el('p', '', Q.things.map((t) => t.name).join(', ') + '.')); }
  if ((Q.read || []).length) { const rd = box(`WHAT ${Q.name.toUpperCase()} READ`); for (const r of Q.read.slice().reverse()) rd.append(el('p', 'quiet', `${ago(r.at)}: ${r.title}`)); }
}

// The little card on screen: who Quill is right now at a glance. Click it for his whole page.
let qcardData = null;
export function renderQuillCard(card, L, el, ago, open) {
  if (!card) return;
  qcardData = L && L.quill ? L : null;
  if (!card.dataset.wired) { card.dataset.wired = '1'; card.addEventListener('click', () => open && open()); setInterval(() => drawCard(card, el, ago), 15000); }
  drawCard(card, el, ago);
}
function drawCard(card, el, ago) {
  const Q = qcardData && qcardData.quill;
  card.classList.toggle('on', !!Q);
  if (!Q) return;
  const qa = life.quillAt(Date.now(), 1337, { home: Q.home, doing: Q.doing });
  const label = qa.visiting ? 'visiting the frog' : qa.asleep ? 'asleep in his den' : qa.label;
  card.classList.toggle('asleep', !!qa.asleep); card.classList.toggle('visiting', !!qa.visiting);
  card.replaceChildren();
  const h = el('h2', '', Q.name); h.append(el('small', '', Q.stage));
  const act = el('p', 'act'); act.append(el('i'), document.createTextNode(label));
  const bar = el('div', 'bondbar'); const fill = el('i'); fill.style.width = Math.max(3, Math.min(100, Q.bond)) + '%'; bar.append(fill);
  const bond = el('div', 'bond'); bond.append(bar, el('span', '', `friendship ${Q.bond}`));
  card.append(h, act, bond);
  const top = (Q.interests || []).slice(0, 3);
  if (top.length) { const c = el('div', 'chips'); for (const i of top) { const sp = el('span', '', i.name); sp.append(el('em', '', '●'.repeat(i.strength))); c.append(sp); } card.append(c); }
  const t = Q.thought;
  if (t) { card.append(el('q', '', `“${t.text}”`)); card.append(el('small', '', `thought ${ago(t.at)}${Q.waiting ? ` · ${Q.waiting} to answer` : ''}`)); }
}

// what it has wished for, with a way to answer: it came true, not yet, or no. It hears back as something that happened to it.
export function renderWishes(view, L, el, ctx = {}) {
  const list = ((L && L.wishes) || []).filter((w) => w.id).slice().reverse();
  if (!list.length) return;
  const wrap = el('div', 'entry');
  wrap.append(el('h2', '', 'WISHES'));
  const key = document.createElement('input');
  key.type = 'password'; key.placeholder = 'passphrase'; key.autocomplete = 'off'; key.value = ctx.getKey();
  wrap.append(key);
  const msg = el('div', 'quiet');
  const STATUS = { open: 'waiting', later: 'told: not yet', granted: 'came true', declined: 'told: no' };
  for (const w of list) {
    const box = el('div', 'entry');
    box.append(el('p', 'k', `${w.name}${w.times > 1 ? ` (wished ${w.times} times)` : ''} · ${STATUS[w.status || 'open'] || w.status}`));
    if (w.why) box.append(el('p', '', w.why));
    if (w.reply) box.append(el('p', 'quiet', 'Told: ' + w.reply));
    const text = document.createElement('input'); text.maxLength = 240; text.placeholder = w.status === 'granted' ? 'already came true' : 'what happened, or what to tell it (needed for "came true")';
    box.append(text);
    for (const [action, label] of [['grant', 'it came true'], ['later', 'not yet'], ['decline', 'no']]) {
      const b = el('button', '', label);
      b.addEventListener('click', async () => {
        msg.textContent = '';
        if (!ctx.mindUrl) { msg.textContent = 'The always-on part is not reachable yet.'; return; }
        b.disabled = true;
        try {
          const r = await fetch(ctx.mindUrl + '/wish-reply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: w.id, action, text: text.value, key: key.value }) });
          const j = await r.json().catch(() => ({}));
          if (r.ok) { ctx.setKey(key.value); msg.textContent = 'Told. It will find out.'; setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
          else msg.textContent = j.error || 'That did not work.';
        } catch (e) { msg.textContent = 'Could not reach it just now.'; }
        b.disabled = false;
      });
      box.append(b);
    }
    wrap.append(box);
  }
  wrap.append(msg);
  view.append(wrap);
}

// what he thinks of his food, in his own words
export function renderTastes(view, L, el) {
  { // the places he found by walking out past what he knew, by the names he gave them
    const sim = (L && L.sim) || {}, found = (sim.found || []).filter((id) => LAND[id]);
    const d = el('div', 'entry'); d.append(el('h2', '', 'PLACES HE HAS FOUND'));
    if (!found.length) d.append(el('p', 'quiet', 'He has not been past the ground he knows yet. There is more out there, and he has to walk to it to find it.'));
    for (const id of found) d.append(el('p', '', `${(sim.names && sim.names[id]) || 'Not named yet'}: ${LAND[id].look}.`));
    if (found.length && found.length < Object.values(LAND).filter((p) => p.wild && (!p.isle || found.some((id) => LAND[id].isle))).length) d.append(el('p', 'quiet', 'There is still more he has not found.'));
    view.append(d);
  }
  const list = ((L && L.tastes) || []).filter((t) => t.note);
  if (!list.length) return;
  const d = el('div', 'entry'); d.append(el('h2', '', 'WHAT HE THINKS OF HIS FOOD'));
  for (const t of list) d.append(el('p', '', `${t.place}: ${t.note}`));
  view.append(d);
}

// how the model calls are going today: which are failing, what answered, how many were made
export function renderHealth(view, L, el) {
  const h = L && L.health;
  if (!h || !h.day) return;
  const d = el('div', 'entry'); d.append(el('h2', '', 'HOW THINGS ARE RUNNING'));
  const counts = Object.entries(h.counts || {}).map(([k, n]) => `${k} ${n}`).join(' · ');
  d.append(el('p', 'quiet', `Model calls today: ${counts || 'none yet'}. Tries today: ${h.triesToday || 0} (${h.triesKept || 0} kept).`));
  const errs = Object.entries(h.errors || {});
  if (!errs.length) d.append(el('p', 'quiet', 'No problems with the last call of each kind.'));
  for (const [k, e] of errs) d.append(el('p', '', `${k}: ${e.msg}`));
  const models = Object.entries(h.models || {}).map(([k, v]) => `${k}: ${v}`).join(' · ');
  if (models) d.append(el('p', 'quiet', `Answered by ${models}`));
  view.append(d);
}
