// "show it a picture": the owner picks a photo, it is shrunk here in the browser, and only a small copy is sent.
// The island looks at it once and keeps nothing but the words about it. Same passphrase as leaving a note.
let mindUrl = null;
fetch('config.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((c) => { if (c && typeof c.mindUrl === 'string') mindUrl = c.mindUrl.replace(/\/$/, ''); }).catch(() => {});
const keyGet = () => { try { return localStorage.getItem('frogKey') || ''; } catch (e) { return ''; } };
const keySet = (v) => { try { localStorage.setItem('frogKey', v); } catch (e) { /* asks again next time */ } };

function shrink(file, max = 1024) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let q = 0.82, out = c.toDataURL('image/jpeg', q);
      while (out.length > 520_000 && q > 0.4) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
      resolve(out.replace(/^data:image\/jpeg;base64,/, ''));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('not a picture the browser can open')); };
    img.src = url;
  });
}

function build() {
  const box = document.getElementById('gift');
  if (!box || document.getElementById('picform')) return;
  const open = document.createElement('button'); open.className = 'link'; open.textContent = 'Show him a picture'; open.style.marginLeft = '10px';
  const form = document.createElement('div'); form.id = 'picform'; form.className = 'giftform'; form.hidden = true;
  const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*';
  const cap = document.createElement('textarea'); cap.rows = 2; cap.maxLength = 200; cap.placeholder = 'what you would like to say about it (optional)';
  const key = document.createElement('input'); key.type = 'password'; key.placeholder = 'passphrase'; key.autocomplete = 'off'; key.value = keyGet();
  const send = document.createElement('button'); send.textContent = 'show it';
  const msg = document.createElement('div'); msg.className = 'quiet';
  const note = document.createElement('div'); note.className = 'quiet'; note.textContent = 'It is looked at once and then dropped: only the words about it are kept, and those are shown in the Gifts tab.';
  form.append(file, cap, key, send, note, msg);
  open.addEventListener('click', () => { form.hidden = !form.hidden; });
  send.addEventListener('click', async () => {
    msg.textContent = '';
    if (!mindUrl) { msg.textContent = 'The always-on part is not reachable yet.'; return; }
    if (!file.files || !file.files[0]) { msg.textContent = 'Choose a picture first.'; return; }
    send.disabled = true;
    try {
      msg.textContent = 'Looking at it…';
      const image = await shrink(file.files[0]);
      const r = await fetch(mindUrl + '/picture', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image, caption: cap.value, key: key.value }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { keySet(key.value); file.value = ''; cap.value = ''; msg.textContent = 'He has been shown it. When he next has a moment he will think about what he saw.'; setTimeout(() => window.dispatchEvent(new Event('frog-refresh')), 1500); }
      else msg.textContent = j.error || 'That did not work.';
    } catch (e) { msg.textContent = e && e.message ? 'Could not use that: ' + e.message : 'Could not reach it just now.'; }
    send.disabled = false;
  });
  box.append(open, form);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(build, 0)); else setTimeout(build, 0);
