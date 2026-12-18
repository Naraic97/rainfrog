// The Mind tab's sections about its own little world: radio, workshop, friend, reading and dreams.
// Kept apart from ui.js so that file stays small enough for the frog to edit.
import { BANDS } from './radio.js';

export function addWorldSections(view, L, el, ago) {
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
      const p = el('p', 'quiet', `Saved (${BANDS[c.band].name}): ${c.title}${c.note ? ' — ' + c.note : ''} `);
      const b = el('button', 'replay', '▶ play');
      b.addEventListener('click', () => window.dispatchEvent(new CustomEvent('radio-play', { detail: { id: 'saved' + c.at, band: c.band, freq: c.freq || 90, topic: c.topic, title: c.title, extract: (c.lines || []).join(' '), lines: c.lines || [], digits: c.digits, morse: c.morse } })));
      p.append(b); wr.append(p);
    }
    const rec = (R.recent || []).slice().reverse().slice(0, 4);
    if (rec.length) { wr.append(el('p', 'k', 'Lately it listened to:')); for (const e of rec) wr.append(el('p', 'quiet', `${ago(e.at)}: ${BANDS[e.band].name}${e.title ? ' · ' + e.title : ''}${e.solved ? ' (worked out the signal)' : ''}`)); }
    view.append(wr);
    const wk = el('div', 'entry');
    wk.append(el('h2', '', 'WORKSHOP'));
    const names = (where) => W.items.filter((i) => i.where === where).map((i) => i.name);
    const line = (label, arr) => { if (arr.length) wk.append(el('p', '', `${label}: ${arr.join(', ')}.`)); };
    line('Waiting for its decision', names('offered'));
    line('On the bench', names('bench'));
    line('Kept on the shelves', names('shelf'));
    if (!W.items.length) wk.append(el('p', 'quiet', 'The bench is empty. Leave it something to look at.'));
    for (const h of (W.history || []).slice().reverse().slice(0, 5)) wk.append(el('p', 'quiet', `${ago(h.at)}: ${h.text}`));
    view.append(wk);
  }

  // its friend the hedgehog
  const Q = L.quill;
  if (Q) {
    const qd = el('div', 'entry');
    qd.append(el('h2', '', Q.name.toUpperCase() + ', THE HEDGEHOG'));
    qd.append(el('p', '', `They ${Q.stage}.`));
    const bar = el('div', 'bondbar'); const fill = el('i'); fill.style.width = Math.max(2, Math.min(100, Q.bond)) + '%'; bar.append(fill);
    qd.append(bar, el('p', 'quiet', `Friendship ${Q.bond} of 100`));
    if (Q.interests && Q.interests.length) qd.append(el('p', '', `${Q.name} is into: ${Q.interests.map((i) => i.name).join(', ')}.`));
    if (Q.thought) qd.append(el('p', 'q', `${ago(Q.thought.at)}: “${Q.thought.text}”`));
    for (const tk of (Q.talks || []).slice().reverse().slice(0, 4)) qd.append(el('p', 'quiet', `${ago(tk.at)}: talked about ${tk.topic}${tk.shared ? ' (something they both like)' : ''}${tk.gift ? `, and brought a gift: ${tk.gift}` : ''}`));
    const last = Q.talk;
    if (last && last.lines) { qd.append(el('p', 'k', 'Last conversation:')); for (const l of last.lines) qd.append(el('p', 'quiet', `${l.who === 'quill' ? Q.name : 'Frog'}: ${l.text}`)); }
    if (!(Q.talks || []).length) qd.append(el('p', 'quiet', `${Q.name} calls by every few hours. They have not really talked yet.`));
    view.append(qd);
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
