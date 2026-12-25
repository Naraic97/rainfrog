// Leaving him something from the page itself. Only somebody who knows the passphrase can; it goes to the part of him that is always on, and nowhere else.
// The frog cannot change this file.
const giftEl = document.getElementById('gift');
export function keyGet() { try { return localStorage.getItem('frogKey') || ''; } catch (e) { return ''; } }
export function keySet(v) { try { localStorage.setItem('frogKey', v); } catch (e) { /* not kept; it will ask again */ } }

// el: makes a bit of page. at: where the part of him that is always on can be reached, once that is known. onGifts: is the list of gifts being looked at
export function buildGiftBox(el, at, onGifts) {
  let mindUrl = null; const ready = () => { mindUrl = at(); return mindUrl; };
  if (!giftEl) return;
  const open = el('button', 'link', 'Send him a message'), openThing = el('button', 'link', 'Leave him an object');
  const form = el('div', 'giftform'), thing = el('div', 'giftform');
  const openParcel = el('button', 'link', 'Give him the Christmas parcel'), parcel = el('div', 'giftform'), key3 = document.createElement('input'), giveIt = el('button', '', 'leave it at the shrine'), msg3 = el('div', 'quiet');
  form.hidden = true; thing.hidden = true; parcel.hidden = true; openParcel.hidden = true;
  const text = document.createElement('textarea');
  text.rows = 3; text.maxLength = 500; text.placeholder = 'A fact, a question, something to wonder about, a story...';
  const key = document.createElement('input');
  key.type = 'password'; key.placeholder = 'passphrase'; key.autocomplete = 'off'; key.value = keyGet();
  const key2 = key.cloneNode(); key2.value = key.value;
  key3.type = 'password'; key3.placeholder = 'passphrase'; key3.autocomplete = 'off'; key3.value = key.value;
  const send = el('button', '', 'send it');
  const msg = el('div', 'quiet'), msg2 = el('div', 'quiet');
  const item = document.createElement('select');
  item.append(new Option('or hand him something made for him…', ''), new Option('a hand mirror', 'mirror'));
  const hand = el('button', '', 'hand it over');
  const offName = document.createElement('input'); offName.placeholder = 'what the object is (seeds, paints, a tool, anything)'; offName.maxLength = 60;
  const offNote = document.createElement('textarea'); offNote.rows = 3; offNote.placeholder = 'what it is like (optional, as long as you like)'; offNote.maxLength = 700;
  const offer = el('button', '', 'leave it at the shrine');
  form.append(el('p', 'quiet', 'Words for him to read and think about. Start with @quill to write to Quill instead.'), text, key, send, msg);
  thing.append(el('p', 'quiet', 'Something real, which appears at his shrine. He can pick it up, use it, or leave it.'), offName, offNote, key2, offer, item, hand, msg2);
  parcel.append(el('p', 'quiet', 'A bright red parcel with a green bow. In it are a snow globe with a tiny island, and two old how-to books: The Book of Camp-Lore and Woodcraft (fire, cooking, tools) and Shelters, Shacks and Shanties (building shelters). There is only one, and he has to get it open himself.'), key3, giveIt, msg3);
  // only there until it has been given
  let given = false; window.addEventListener('frog-mind', (e) => { const L = e.detail; if (!L || !('parcel' in L)) return; openParcel.hidden = !!L.parcel || given; if (L.parcel && !given) parcel.hidden = true; });
  giveIt.addEventListener('click', async () => {
    msg3.textContent = '';
    if (!ready()) { msg3.textContent = 'The always-on part is not reachable yet.'; return; }
    giveIt.disabled = true;
    try {
      const r = await fetch(mindUrl + '/grant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: 'parcel', key: key3.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { given = true; keySet(key3.value); openParcel.hidden = true; key3.hidden = true; giveIt.hidden = true; msg3.textContent = 'It is on the shrine. He will go and see what has come.'; setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); return; }
      msg3.textContent = j.error || 'That did not work.';
    } catch (e) { msg3.textContent = 'Could not reach it just now.'; }
    giveIt.disabled = false;
  });
  offer.addEventListener('click', async () => {
    msg2.textContent = '';
    if (!ready()) { msg2.textContent = 'The always-on part is not reachable yet.'; return; }
    if (!offName.value.trim()) { msg2.textContent = 'Say what the object is first.'; return; }
    offer.disabled = true;
    try {
      const r = await fetch(mindUrl + '/offer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: offName.value, note: offNote.value, key: key2.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { keySet(key2.value); msg2.textContent = 'It has appeared at the offering shrine. He will go and look, and decide what to do with it.'; offName.value = ''; offNote.value = ''; setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
      else msg2.textContent = j.error || 'That did not work.';
    } catch (e) { msg2.textContent = 'Could not reach it just now.'; }
    offer.disabled = false;
  });
  hand.addEventListener('click', async () => {
    msg2.textContent = '';
    if (!ready()) { msg2.textContent = 'The always-on part is not reachable yet.'; return; }
    if (!item.value) { msg2.textContent = 'Pick something to give it first.'; return; }
    hand.disabled = true;
    try {
      const r = await fetch(mindUrl + '/grant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: item.value, key: key2.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { keySet(key2.value); msg2.textContent = 'Handed over. He will go and try it out.'; item.value = ''; setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
      else msg2.textContent = j.error || 'That did not work.';
    } catch (e) { msg2.textContent = 'Could not reach it just now.'; }
    hand.disabled = false;
  });
  open.addEventListener('click', () => { form.hidden = !form.hidden; thing.hidden = true; parcel.hidden = true; if (!form.hidden) text.focus(); });
  openThing.addEventListener('click', () => { thing.hidden = !thing.hidden; form.hidden = true; parcel.hidden = true; if (!thing.hidden) offName.focus(); });
  send.addEventListener('click', async () => {
    msg.textContent = '';
    if (!ready()) { msg.textContent = 'The always-on part is not reachable yet.'; return; }
    if (!text.value.trim()) { msg.textContent = 'Write something first.'; return; }
    send.disabled = true;
    try {
      const r = await fetch(mindUrl + '/gift', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text.value, key: key.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { keySet(key.value); text.value = ''; msg.textContent = j.whispered ? 'Whispered to Mizzle. Nobody else heard.' : 'Given. He will read it when he next has a moment.'; if (onGifts()) setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
      else msg.textContent = j.error || 'That did not work.';
    } catch (e) { msg.textContent = 'Could not reach it just now.'; }
    send.disabled = false;
  });
  openParcel.addEventListener('click', () => { parcel.hidden = !parcel.hidden; form.hidden = true; thing.hidden = true; });
  giftEl.append(openParcel, open, openThing, parcel, form, thing);
}
