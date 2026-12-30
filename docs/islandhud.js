import { ISLAND_DAY, snowing } from './life.js?v=20261221zzzzzzzzzzzzt';

const byId = id => document.getElementById(id);
const weather = byId('sky');
const clock = byId('clock');
const readings = byId('readings');
const row = byId('rings');
const detail = byId('reading');
const names = { belly:'Food', water:'Water', warmth:'Warmth', rest:'Rest', social:'Social', curiosity:'Curiosity', comfort:'Comfort' };
const paths = [
  'M5 10Q12 5 19 10C23 18 15 23 12 20C9 23 1 18 5 10ZM12 8Q12 3 18 3Q18 8 12 8Z',
  'M12 2Q5 12 5 15A7 7 0 0 0 19 15Q19 12 12 2ZM9 15Q9 18 12 18',
  'M11 2Q20 10 19 15A7 7 0 0 1 5 15L7 9L10 13Q14 9 11 2ZM12 21Q7 19 13 14Q17 19 12 21',
  'M19 16A9 9 0 0 1 9 4A9 9 0 1 0 19 16ZM17 4V10M14 7H20',
  'M12 20L4 12C-1 5 8 1 12 8C16 1 25 5 20 12Z',
  'M16 16L21 21M18 10A7.5 7.5 0 1 1 3 10A7.5 7.5 0 1 1 18 10ZM8 10Q8 7 11 7',
  'M3 11L12 3L21 11M6 9V21H18V9M10 20V14H14V20'
];
const values = {};
let live = {}, status = {}, selected;
const buttons = Object.keys(names).map((key,i) => {
  const b = document.createElement('button');
  b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>';
  b.onclick = () => { selected = selected === key ? null : key; describe(); };
  row.append(b);
  return [key,b];
});
function describe() {
  detail.hidden = !selected;
  if (selected) detail.textContent = names[selected] + ' · ' + (values[selected] == null ? 'No reading yet' : values[selected] + '% full');
  for (const [key,b] of buttons) b.setAttribute('aria-pressed', String(selected === key));
}
function update() {
  const needs = {...status.needs, water:live.water, warmth:live.warm};
  for (const [key,b] of buttons) {
    const v = Number.isFinite(needs[key]) ? Math.round(Math.min(100,Math.max(0,needs[key]))) : null;
    if (values[key] === v) continue;
    values[key] = v;
    b.style.setProperty('--fill',(v ?? 0)+'%');
    b.style.setProperty('--tone',v > 55 ? '#398066' : v > 30 ? '#bd7c18' : '#c34831');
    b.title = names[key] + (v == null ? ' unavailable' : ' '+v+'%');
    b.setAttribute('aria-label',b.title);
    if (key === selected) describe();
  }
  row.hidden = !status.needs;
}
function sky() {
  const minutes = Math.floor(Date.now() % ISLAND_DAY / ISLAND_DAY * 1440);
  const two = n => String(n).padStart(2,'0');
  clock.textContent = two(Math.floor(minutes/60))+':'+two(minutes%60);
  const w = live.weather;
  if (!w) return;
  const kind = snowing(w) ? 'snow' : w.kind;
  const icon = ({snow:'❄',rain:'☂',drizzle:'☂',storm:'ϟ',cloud:'☁',cloudy:'☁',clear:status.dark?'☾':'☀'})[kind] || '';
  readings.textContent = [icon,kind,Number.isFinite(w.tempC)?Math.round(w.tempC)+'°C':'',Number.isFinite(w.windKmh)?'· '+Math.round(w.windKmh)+' km/h':''].filter(Boolean).join(' ');
}
weather.title = 'Island time, weather and wind speed';
window.addEventListener('frog-mind', e => { live = e.detail; update(); sky(); });
window.addEventListener('frog-status', e => { status = e.detail; update(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { selected = null; describe(); } });
sky();
setInterval(sky, 10000);
