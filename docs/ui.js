const nameEl = document.getElementById('name');
const metaEl = document.getElementById('meta');
const panel = document.getElementById('journal');
const button = document.getElementById('open');

button.addEventListener('click', () => {
  const open = panel.classList.toggle('open');
  button.textContent = open ? 'close' : 'journal';
});

function dayLabel(born, wakes) {
  if (!born) return 'not woken yet';
  const d = Math.max(1, Math.floor((Date.now() - new Date(born).getTime()) / 86400000) + 1);
  return 'day ' + d + ', woken ' + wakes + ' times';
}

fetch('memory/state.json').then((r) => r.json()).then((s) => {
  if (s.name) { nameEl.textContent = s.name; document.title = s.name; }
  metaEl.textContent = dayLabel(s.born, s.wakes || 0);
}).catch(() => {});

fetch('memory/journal.md').then((r) => (r.ok ? r.text() : '')).then((t) => {
  const parts = t.split(/^## /m).filter((p) => p.trim()).reverse().slice(0, 14);
  if (!parts.length) { panel.textContent = 'Nothing written yet.'; return; }
  for (const p of parts) {
    const lines = p.split('\n');
    const e = document.createElement('div');
    e.className = 'entry';
    const h = document.createElement('h2');
    h.textContent = lines[0];
    const b = document.createElement('p');
    b.textContent = lines.slice(1).join('\n').trim();
    e.append(h, b);
    panel.append(e);
  }
}).catch(() => {});
