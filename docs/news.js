// Island news: a line for whoever looks on when something has come to the island in the night (worker/src/arrivals.js). It stays for two days, or until it is closed.
// All of it can be read again in the story on the Journey tab. The frog cannot change this file.
const KEY = 'frogNews', KEEP = 48 * 3600_000;
const closed = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
let shown = '', shut = [];
export function showNews(L, el) {
  const box = document.getElementById('news'); if (!box) return;
  const done = [...closed(), ...shut], n = ((L && L.news) || []).filter((x) => Date.now() - x.at < KEEP && !done.includes(x.id)).at(-1), id = n ? n.id : '';
  if (id === shown) return; shown = id; box.hidden = !n; if (!n) return box.replaceChildren();
  const text = el('div'), x = el('button', '', '×'); x.setAttribute('aria-label', 'Close the island news'); text.append(el('b', '', 'Island news'), el('p', '', n.say));
  x.addEventListener('click', () => { shut.push(n.id); try { localStorage.setItem(KEY, JSON.stringify([...closed(), n.id].slice(-40))); } catch (e) { /* closed until the page is opened again */ } showNews(L, el); });
  box.replaceChildren(text, x);
}
