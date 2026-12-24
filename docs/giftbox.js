// Leaving him something from the page itself. Only somebody who knows the passphrase can; it goes to the part of him that is always on, and nowhere else.
// The frog cannot change this file.
const giftEl = document.getElementById('gift');
export function keyGet() { try { return localStorage.getItem('frogKey') || ''; } catch (e) { return ''; } }
export function keySet(v) { try { localStorage.setItem('frogKey', v); } catch (e) { /* not kept; it will ask again */ } }

// el: makes a bit of page. at: where the part of him that is always on can be reached, once that is known. onGifts: is the list of gifts being looked at
export function buildGiftBox(el, at, onGifts) {
  let mindUrl = null; const ready = () => { mindUrl = at(); return mindUrl; };
  if (!giftEl) return;
  const open = el('button', 'link', 'Leave him something');
  const form = el('div', 'giftform');
  form.hidden = true;
  const text = document.createElement('textarea');
  text.rows = 3; text.maxLength = 500; text.placeholder = 'A fact, a question, something to wonder about, a story...';
  const key = document.createElement('input');
  key.type = 'password'; key.placeholder = 'passphrase'; key.autocomplete = 'off'; key.value = keyGet();
  const send = el('button', '', 'give it');
  const msg = el('div', 'quiet');
  const item = document.createElement('select');
  item.append(new Option('or hand him something…', ''), new Option('a hand mirror', 'mirror'));
  const hand = el('button', '', 'hand it over');
  const offName = document.createElement('input'); offName.placeholder = 'an object to leave at his offering shrine (seeds, paints, a tool, anything)'; offName.maxLength = 60;
  const offNote = document.createElement('textarea'); offNote.rows = 3; offNote.placeholder = 'what it is like (optional, as long as you like)'; offNote.maxLength = 700;
  const offer = el('button', '', 'leave it at the shrine');
  form.append(text, key, send, item, hand, offName, offNote, offer, msg);
  offer.addEventListener('click', async () => {
    msg.textContent = '';
    if (!ready()) { msg.textContent = 'The always-on part is not reachable yet.'; return; }
    if (!offName.value.trim()) { msg.textContent = 'Say what the object is first.'; return; }
    offer.disabled = true;
    try {
      const r = await fetch(mindUrl + '/offer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: offName.value, note: offNote.value, key: key.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { keySet(key.value); msg.textContent = 'It has appeared at the offering shrine. He will go and look, and decide what to do with it.'; offName.value = ''; offNote.value = ''; setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
      else msg.textContent = j.error || 'That did not work.';
    } catch (e) { msg.textContent = 'Could not reach it just now.'; }
    offer.disabled = false;
  });
  hand.addEventListener('click', async () => {
    msg.textContent = '';
    if (!ready()) { msg.textContent = 'The always-on part is not reachable yet.'; return; }
    if (!item.value) { msg.textContent = 'Pick something to give it first.'; return; }
    hand.disabled = true;
    try {
      const r = await fetch(mindUrl + '/grant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: item.value, key: key.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { keySet(key.value); msg.textContent = 'Handed over. He will go and try it out.'; item.value = ''; setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
      else msg.textContent = j.error || 'That did not work.';
    } catch (e) { msg.textContent = 'Could not reach it just now.'; }
    hand.disabled = false;
  });
  open.addEventListener('click', () => { form.hidden = !form.hidden; if (!form.hidden) text.focus(); });
  send.addEventListener('click', async () => {
    msg.textContent = '';
    if (!ready()) { msg.textContent = 'The always-on part is not reachable yet.'; return; }
    if (!text.value.trim()) { msg.textContent = 'Write something first.'; return; }
    send.disabled = true;
    try {
      const r = await fetch(mindUrl + '/gift', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text.value, key: key.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { keySet(key.value); text.value = ''; msg.textContent = j.whispered ? 'Whispered to Quill. Nobody else heard.' : 'Given. He will read it when he next has a moment.'; if (onGifts()) setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
      else msg.textContent = j.error || 'That did not work.';
    } catch (e) { msg.textContent = 'Could not reach it just now.'; }
    send.disabled = false;
  });
  giftEl.append(open, form);
}
