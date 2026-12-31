// The Mind tab's sections about its own little world: radio, workshop, friend, reading and dreams.
// Kept apart from ui.js so that file stays small enough for the frog to edit.
import { pictureBit } from './bookview.js?v=20261221zzzzzzzzzzzzt';
const clip = (t, n) => { t = String(t == null ? '' : t); if (t.length <= n) return t; const c = t.slice(0, n); const i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); if (i > n * 0.5) return c.slice(0, i + 1); const j = c.lastIndexOf(' '); return (j > n * 0.5 ? c.slice(0, j) : c).replace(/[,;:\s]+$/, '') + '…'; };

// one book: how far he is, how he feels about it and what stood out last, and the rest of what he keeps of it opened with a press
export function bookNotes(bk, el, ago, more) {
  const box = el('div', 'entry'), kept = (bk.kept || []).slice().reverse(), rest = el('div'), said = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  box.append(el('p', '', bk.title), el('p', 'quiet', `${bk.done ? 'Finished' : bk.far ? `${bk.far}% through` : 'Partway through'}, ${ago(bk.at)}${bk.upNext ? `. The one he wants to ${bk.done ? 'read again' : 'go on with'} next` : bk.done || !bk.soFar ? '' : bk.eager ? bk.later ? '. He means to read on, but has another in mind first' : '. He wants to read on' : '. Enough of it for now'}`));
  if (bk.feel) box.append(el('p', 'q', `“${bk.feel}”`));
  if (!bk.soFar && !kept.length) { box.append(el('p', 'quiet', 'He has not noted anything from it yet.')); return box; }
  if (kept.length) { box.append(el('p', 'k', 'What stood out:')); for (const x of kept.slice(0, 2)) box.append(el('p', '', said(x))); }
  if (bk.wonder) rest.append(el('p', 'k', 'What it makes him wonder:'), el('p', 'q', `“${bk.wonder}”`));
  if (bk.soFar) rest.append(el('p', 'k', bk.done ? 'The book, as he understood it:' : 'The book so far, as he understands it:'), el('p', '', bk.soFar));
  { const pic = pictureBit(bk.pic, 'The last picture he looked at in it. What he saw:'); if (pic) rest.append(pic); }
  if (kept.length > 2) { rest.append(el('p', 'k', 'What else he kept from it:')); for (const x of kept.slice(2)) rest.append(el('p', '', said(x))); }
  if (rest.children.length) { box.append(rest); if (more) box.append(more(el, `book|${bk.title}`, 'More of what he made of it', 'Show less', (on) => rest.classList.toggle('fold', !on))); }
  return box;
}

// his own books: all of them or one sort, in the order wished for. The sorts are for whoever looks on; the shelves, if he has named any, are his
let sort = '', order = 'sort';
const ORDERS = { sort: 'By type', new: 'Newest', far: 'How far read', pile: 'His shelves' };
export function ownBooks(list, el, ago) {
  const box = el('div', 'entry hisbooks'), sorts = [...new Set(list.map((b) => b.sort))].sort(), piled = list.some((b) => b.pile);
  const draw = () => {
    if (sort && !sorts.includes(sort)) sort = ''; if (order === 'pile' && !piled) order = 'sort';
    const chips = el('div', 'bchips'), pick = el('div', 'bchips'), chip = (to, t, on, f) => { const b = el('button', on ? 'on' : '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.addEventListener('click', () => { f(); draw(); }); to.append(b); };
    chip(chips, `All (${list.length})`, !sort, () => { sort = ''; }); for (const s of sorts) chip(chips, `${s} (${list.filter((b) => b.sort === s).length})`, sort === s, () => { sort = s; });
    for (const [k, t] of Object.entries(ORDERS)) if (k !== 'pile' || piled) chip(pick, t, order === k, () => { order = k; });
    const by = { sort: (a, b) => a.sort.localeCompare(b.sort) || a.title.localeCompare(b.title), new: (a, b) => b.came - a.came, far: (a, b) => (b.far || 0) - (a.far || 0) || a.title.localeCompare(b.title), pile: (a, b) => (a.pile ? 0 : 1) - (b.pile ? 0 : 1) || String(a.pile).localeCompare(String(b.pile)) || a.title.localeCompare(b.title) }[order];
    const rows = el('div'); let head = null;
    for (const b of list.filter((x) => !sort || x.sort === sort).sort(by)) {
      const h = order === 'sort' && !sort ? b.sort : order === 'pile' ? (b.pile ? `“${b.pile}”` : 'Not on a shelf he has named') : null; if (h !== head) { head = h; if (h) rows.append(el('p', 'k', h)); }
      const r = el('div', 'brow'); r.append(el('span', '', b.title), el('small', '', b.home ? 'At home with him' : b.waiting ? 'He has not found it yet' : b.far >= 100 ? 'Finished' : b.far ? `${b.far}% read` : 'Not opened yet')); rows.append(r);
    }
    box.replaceChildren(el('h2', '', 'HIS OWN BOOKS'), chips, pick, rows);
    for (const c of [chips, pick]) { const on = c.querySelector('.on'); if (on) c.scrollLeft = on.offsetLeft - c.offsetLeft - 40; }
  };
  draw(); return box;
}

export function addWorldSections(view, L, el, ago, ctx = {}) {
  // the workshop
  if (L.radio) {
    const W = L.workshop || { items: [], history: [] };
    const wk = el('div', 'entry');
    wk.append(el('h2', '', 'WHAT HE HAS DONE AT THE BENCH'));
    for (const h of (W.history || []).slice().reverse().slice(0, 5)) { const r = el('div', 'benchrow'); r.append(el('p', 'quiet', `${ago(h.at)}: ${h.text}`)); if (ctx.things) r.append(ctx.things(h)); wk.append(r); }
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
  // what he has to make things from. How far his making has come is in the Journey tab
  if (L.tech) {
    const te = el('div', 'entry');
    if ((L.materials || []).length) {
      const need = { planks: ['planks', 'a saw or an axe, or split wood'], firedclay: ['fired clay', 'a hot fire'], leather: ['leather', 'a tanned skin'], cord: ['cord', 'twisted fibre'], cloth: ['cloth', 'thread and weaving'], paper: ['papyrus', 'reed strips, pressed'], bone: ['bone'], bark: ['bark'], resin: ['resin'], charcoal: ['charcoal', 'a burnt-down fire'], ochre: ['ochre'], lime: ['lime', 'chalk in great heat'], glass: ['glass', 'sand, ash and great heat'], metal: ['metal', 'ore, charcoal and great heat'], light: ['a flame', 'fire'] };
      const have = new Set(L.materials.map((x) => x.id));
      te.append(el('h2', '', 'WHAT HE HAS TO MAKE THINGS FROM'));
      te.append(el('p', '', `Always lying about: ${L.materials.filter((x) => !(x.from || []).length).map((x) => x.label).join(', ')}.`)); for (const x of L.materials.filter((x) => (x.from || []).length)) te.append(el('p', '', `${x.label[0].toUpperCase()}${x.label.slice(1)}: ${x.from.join('; ')}.`));
      const lack = Object.keys(need).filter((k) => !have.has(k));
      if (lack.length) te.append(el('p', 'quiet', 'None of these just now: ' + lack.map((k) => (need[k][1] ? `${need[k][0]} (needs ${need[k][1]})` : need[k][0])).join(', ')));
    }
    if (te.children.length) view.append(te);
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
    rd.append(el('h2', '', 'READING')); if (L.loan) rd.append(el('p', 'k', `Borrowed from the cafe ${ago(L.loan.at)}: ${L.loan.title}`));
    for (const bk of books.slice(0, 6)) rd.append(bookNotes(bk, el, ago, ctx.more));
    view.append(rd);
  }

  // every book of his own, by sort
  if ((L.bookcase || []).length > 2) view.append(ownBooks(L.bookcase, el, ago));

  // what it has dreamed
  const dreams = (L.dreams || []).slice(-4).reverse();
  const dr = el('div', 'entry');
  dr.append(el('h2', '', 'DREAMS'));
  if (!dreams.length) dr.append(el('p', 'quiet', 'Nothing yet. He dreams once each sleep, about what has been on his mind.'));
  for (const d of dreams) dr.append(el('p', 'q', `${ago(d.at)}: “${d.text}”`));
  view.append(dr);
}

// The Quill tab: everything about the hedgehog in one place. What he is doing, how he and the frog get on, what he is into,
// what he has been thinking, what they have said to each other, and what you have said to him.
import * as life from './life.js?v=20261221zzzzzzzzzzzzt';
import { voiceSupported, voiceOn, setVoice } from './voice.js?v=20261221zzzzzzzzzzzzt';
// what he did with a thing in it can be seen again (quillwatch.js), which is only fetched when it is asked for
const WATCHED = ['hunt', 'follow', 'count', 'swim', 'froth', 'watch', 'dig', 'nosey', 'sort'];
export function watchButton(el, d, ago) {
  if (!d.sc && !WATCHED.includes(d.kind)) return null; const b = el('button', 'more', 'Watch it'); b.type = 'button'; b.dataset.key = `quill|${d.at}`; b.setAttribute('aria-label', `Watch it: ${d.what}`);
  b.addEventListener('click', async () => { b.disabled = true; try { const { watchQuill } = await import('./quillwatch.js?v=20261221zzzzzzzzzzzzt'); if (!watchQuill(d, ago(d.at))) b.textContent = 'It cannot be shown here'; } finally { b.disabled = false; } }); return b;
}
export function renderQuillTab(view, L, el, ago, ctx = {}) {
  view.replaceChildren();
  const Q = L && L.quill;
  if (!Q) { view.append(el('p', 'quiet', 'Quill has not been heard from yet. The always-on part has to answer first.')); return; }
  const box = (title) => { const d = el('div', 'entry'); d.append(el('h2', '', title)); view.append(d); return d; };

  // what he has really been up to: what he chose to do, and what came of it
  const rc = box('WHAT HE HAS BEEN UP TO');
  if (!(Q.did || []).length) rc.append(el('p', 'quiet', 'Nothing finished yet. What he does will be written here, with what came of it.'));
  if (Q.did?.length && ctx.openRows) rc.append(ctx.openRows(el,'quill-did',Q.did.slice().reverse().map(d=>({
    key:d.at, name:d.what, side:ago(d.at), body:()=>[el('p','',d.came),watchButton(el,d,ago)].filter(Boolean)
  })),3));
  else for (const d of (Q.did || []).slice().reverse()) { rc.append(el('p', 'k', `${ago(d.at)}, ${d.what}`)); rc.append(el('p', '', d.came)); const b = watchButton(el, d, ago); if (b) rc.append(b); }
  if ((Q.learning || []).length) { const lr = box('WHAT HE IS LEARNING'); for (const l of Q.learning) { lr.append(el('p', '', l.say.charAt(0).toUpperCase() + l.say.slice(1))); lr.append(el('p', 'quiet', !l.n ? 'He has only noticed it so far, and has not tried.' : `Tried ${l.n === 1 ? 'once' : `${l.n} times`}, ${l.ok ? `and it came off ${l.ok === 1 ? 'once' : `${l.ok} times`}` : 'and it has not come off yet'}.${l.level === 'knows' ? ' He has the way of it now.' : ''}`)); } }
  if (voiceSupported()) {
    const vb = el('button', '', voiceOn() ? 'voices: on' : 'voices: off');
    vb.addEventListener('click', () => { setVoice(!voiceOn()); vb.textContent = voiceOn() ? 'voices: on' : 'voices: off'; });
    rc.append(el('p', 'quiet', 'Hear their conversations aloud.'), vb);
  }

  const fr = box('FRIENDSHIP');
  const bar = el('div', 'bondbar'); const fill = el('i'); fill.style.width = Math.max(2, Math.min(100, Q.bond)) + '%'; bar.append(fill);
  if (Q.stay === 'asked' && !Q.home) fr.append(el('p', '', `${Q.name} has said he would like to stay on the island, and has nowhere to live yet.`));
  if (Q.home && Q.home.own) fr.append(el('p', '', `${Q.name} has moved out to a place of his own, a long way off. He still comes by.`));
  else if (Q.home) fr.append(el('p', '', `${Q.name} lives on the island now, in ${Q.home.name || 'a home made for him'}.`));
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
  if (thoughts.length && ctx.openRows) th.append(ctx.openRows(el,'quill-thoughts',thoughts.map(t=>({
    key:t.at, name:t.text.length>66?t.text.slice(0,63).trimEnd()+'…':t.text, side:ago(t.at), body:()=>[el('p','q',t.text)]
  })),3));
  else for (const t of thoughts) th.append(el('p', 'q', `${ago(t.at)}: “${t.text}”`));

  const cv = box('WHAT THEY HAVE SAID TO EACH OTHER');
  const talks = (Q.talks || []).slice().reverse();
  if (!talks.length) cv.append(el('p', 'quiet', `${Q.name} calls by every few hours. They have not really talked yet.`));
  talks.forEach((tk, n) => {
    cv.append(el('p', 'k', `${ago(tk.at)}, about ${tk.topic}${tk.shared ? ' (something they both like)' : ''}${tk.gift ? ` · he brought: ${tk.gift}` : ''}`));
    if (n < 3) for (const l of (tk.lines || [])) cv.append(el('p', 'quiet', `${l.who === 'quill' ? Q.name : 'Frog'}: ${l.text}`));
  });

  const you = box(`TALK TO ${Q.name.toUpperCase()}`);
  if (Q.waiting) you.append(el('p', 'quiet', `He has ${Q.waiting} thing${Q.waiting > 1 ? 's' : ''} to answer and is thinking about it.`));
  const key = document.createElement('input');
  if (ctx.mindUrl) {
    const row = el('div', 'tellrow');
    const said = document.createElement('input'); said.placeholder = `say something to ${Q.name}`; said.maxLength = 300;
    key.type = 'password'; key.placeholder = 'passphrase'; key.value = (ctx.getKey && ctx.getKey()) || ''; key.autocomplete = 'off';
    const go = el('button', '', 'tell him'); const note = el('span', 'quiet', '');
    go.addEventListener('click', async () => {
      if (!said.value.trim()) return;
      go.disabled = true; note.textContent = '';
      try {
        const r = await fetch(ctx.mindUrl + '/tell-quill', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: said.value, key: key.value }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok) { if (ctx.setKey) ctx.setKey(key.value); said.value = ''; note.textContent = j.whispered ? 'Whispered to Quill. Nobody else heard.' : 'He heard you. He will answer in a minute or so.'; for (const d of [4000, 20000, 45000, 90000]) setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), d); } else note.textContent = j.error || 'That did not work.';
      } catch (e) { note.textContent = 'Could not reach him just now.'; }
      go.disabled = false;
    });
    row.append(said, key, go, note); you.append(row);
  }
  for (const rp of (Q.replies || []).slice().reverse().slice(0, 4)) { you.append(el('p', 'quiet', `You: “${clip(rp.to || '', 220)}”`)); you.append(el('p', 'q', `${Q.name}: “${rp.text}”`)); }
  if (ctx.mindUrl) {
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
  const label = qa.visiting ? (qa.label || 'visiting the frog') : qa.asleep ? 'asleep in his den' : qa.label;
  card.classList.toggle('asleep', !!qa.asleep); card.classList.toggle('visiting', !!qa.visiting);
  card.replaceChildren();
  const h = el('h2', '', Q.name); h.append(el('small', '', String(Q.stage).replace(/^(are|is) /, '')));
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
    const text = document.createElement('input'); text.maxLength = 240; text.placeholder = w.status === 'granted' ? 'already came true' : 'what happened, or what to tell him (needed for "came true")';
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
          if (r.ok) { ctx.setKey(key.value); msg.textContent = 'Told. He will find out.'; setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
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
  const list = ((L && L.tastes) || []).filter((t) => t.note);
  if (!list.length) return;
  const d = el('div', 'entry'); d.append(el('h2', '', 'WHAT HE THINKS OF HIS FOOD'));
  for (const t of list) d.append(el('p', '', `${t.place}: ${t.note}`));
  view.append(d);
}

// where the tokens go: what each kind of asking costs, what a thought is made of, what set the thoughts off, and how big his memory is (worker/src/gauge.js)
const LIST = { 'claude-haiku-5-5': { in: 0.1, kept: 0.01, put: 0.2, out: 0.5 }, 'claude-sonnet-5-6': { in: 2, kept: 0.1, put: 4, out: 10 } };
export const costOf = (x, p) => (p ? (Math.max(0, x.i - (x.r || 0) - (x.w || 0)) * p.in + (x.r || 0) * p.kept + (x.w || 0) * p.put + x.o * p.out) / 1e6 : 0);
const short = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}m` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n))), money = (x) => (x > 0 && x < 0.01 ? 'under 1c' : `$${x.toFixed(2)}`), part = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '0%');
export function spendingLines(h, log = []) {
  const prices = h.prices || LIST, days = Object.keys(h.tokens || {}).sort().slice(-3).reverse(), out = [];
  for (const day of days) {
    const jobs = Object.entries(h.tokens[day]).map(([k, x]) => { const [job, model] = k.split('|'); return { job, model, ...x, cost: costOf(x, prices[model]) }; }).sort((a, b) => b.cost - a.cost), sum = (f) => jobs.reduce((a, j) => a + (f(j) || 0), 0), lines = [];
    lines.push(`${sum((j) => j.n)} calls, about ${money(sum((j) => j.cost))}. Read ${short(sum((j) => j.i))} tokens (${part(sum((j) => j.r), sum((j) => j.i))} remembered from before), wrote ${short(sum((j) => j.o))}.`);
    for (const j of jobs) lines.push(`${j.job}: ${j.n} calls, ${money(j.cost)}, ${short(j.i / j.n)} read and ${short(j.o / j.n)} written each${j.r ? `, ${part(j.r, j.i)} remembered` : ''}${j.c ? `, ${j.c} cut off at the limit` : ''} (${j.model.replace('claude-', '')})`);
    const sat = (Array.isArray(log) ? log : []).filter((x) => x && x.tokens && String(x.at).startsWith(day));
    if (sat.length) { const i = sat.reduce((a, x) => a + (x.tokens.i || 0), 0), o = sat.reduce((a, x) => a + (x.tokens.o || 0), 0); lines.push(`Not in the total above, sitting down to write: ${sat.length} times, ${short(i / sat.length)} read and ${short(o / sat.length)} written each.`); }
    const g = (h.gauge || {})[day];
    if (g && g.n) {
      const all = Object.values(g.chars || {}).reduce((a, b) => a + b, 0);
      lines.push(`What a thought is made of, over ${g.n} thoughts: ${Object.entries(g.chars || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${part(n, all)}`).join(', ')}.${g.of ? ` ${part(g.same, g.of)} was word for word as in the thought before.` : ''}`);
      lines.push(`What set them off: ${Object.entries(g.why || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}. Nothing had happened since the last one: ${g.quiet || 0}.`);
    }
    if (g && g.habit) lines.push(`Done without asking: ${Object.entries(g.habit).map(([k, n]) => `${k} ${n}`).join(', ')}.`);
    if (g && g.held) lines.push(`The day's allowance was spent for: ${Object.entries(g.held).map(([k, t]) => `${k} (from ${new Date(t).toISOString().slice(11, 16)} UTC)`).join(', ')}. ${g.held.drawings ? 'New drawings of things wait for the next day. ' : ''}${g.held.thoughts || g.held.quill ? 'Thoughts come further apart. ' : ''}Notes and talks are never held back.`);
    if (g && g.store) lines.push(`His memory: ${short(g.store.all)} letters.${Number.isFinite(g.store.stored) ? ` In the store it takes ${short(g.store.stored)} of the 3m bytes where the oldest is moved to the archive.` : ''}${Number.isFinite(g.store.utf8Bytes) ? ` Measured JSON size: ${short(g.store.utf8Bytes)} UTF-8 bytes.` : ''} Most room: ${Object.entries(g.store.most).slice(0, 5).map(([k, n]) => `${k} ${short(n)}`).join(', ')}.`);
    if (g && g.archive) lines.push(`Retired memory records written: ${g.archive.written || 0}; ${short(g.archive.bytes || 0)} bytes written; failed: ${g.archive.failed || 0}. Handwork index writes: ${g.archive.indexed || 0}; failed: ${g.archive.indexFailed || 0}.`);
    out.push({ day, lines });
  }
  return out;
}
function spending(d, h, el, log) {
  for (const { day, lines } of spendingLines(h, log)) { const x = el('details', 'quiet'); x.append(el('summary', '', `${day}: ${lines[0]}`)); for (const l of lines.slice(1)) x.append(el('p', 'quiet', l)); d.append(x); }
}

// how the model calls are going today: which are failing, what answered, how many were made
export function renderHealth(view, L, el, log = []) {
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
  spending(d, h, el, log);
  view.append(d);
}
