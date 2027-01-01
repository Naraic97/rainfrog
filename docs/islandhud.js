import { ISLAND_DAY, snowing, peakAir } from './life.js?v=20261221zzzzzzzzzzzzt';

const byId = id => document.getElementById(id);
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
  b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" stroke="currentColor" opacity=".16" stroke-width="4"/><circle class="meter" cx="22" cy="22" r="18" stroke-width="4" transform="rotate(-90 22 22)" stroke-dasharray="0 114"/><path transform="translate(10 10)" d="'+paths[i]+'"/></svg>';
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
  const needs = {...live.sim?.needs, ...status.needs};
  if (Number.isFinite(live.water)) needs.water = live.water;
  if (Number.isFinite(live.warm)) needs.warmth = live.warm;
  for (const [key,b] of buttons) {
    const v = Number.isFinite(needs[key]) ? Math.round(Math.min(100,Math.max(0,needs[key]))) : null;
    if (values[key] === v) continue;
    values[key] = v;
    b.querySelector('.meter').setAttribute('stroke-dasharray', ((v ?? 0)*Math.PI*0.36)+' 114');
    b.style.setProperty('--tone',v > 55 ? '#398066' : v > 30 ? '#bd7c18' : '#c34831');
    b.title = names[key] + (v == null ? ' unavailable' : ' '+v+'%');
    b.setAttribute('aria-label',b.title);
    if (key === selected) describe();
  }
  row.hidden = !status.needs && !live.sim?.needs;
}
function sky() {
  const minutes = Math.floor(Date.now() % ISLAND_DAY / ISLAND_DAY * 1440);
  clock.textContent = (Math.floor(minutes/60)%12 || 12)+':'+String(minutes%60).padStart(2,'0')+(minutes<720?' am':' pm');
  const w = status.weather || live.weather;
  const baseTemp = w?.tempC ?? live.weather?.tempC, baseWind = w?.windKmh ?? live.weather?.windKmh;
  // Show the air where Mizzle is, using the same altitude rule as his body.
  // Keep the island's precipitation/icon unchanged and don't invent missing readings.
  const pos = Number.isFinite(status.x) && Number.isFinite(status.z) ? status : live.sim?.pos;
  const local = peakAir(pos, { ...w, tempC: baseTemp, windKmh: baseWind });
  const temp = Number.isFinite(baseTemp) ? local.tempC : undefined;
  const wind = Number.isFinite(baseWind) ? local.windKmh : undefined;
  const kind = !w ? '' : snowing(w) ? 'snow' : w.kind;
  readings.textContent = kind ? kind[0].toUpperCase()+kind.slice(1) : 'Island time';
  const symbol = /snow|sleet|blizzard/i.test(kind) ? 'snow' : /storm|thunder/i.test(kind) ? 'storm' : /drizzle/i.test(kind) ? 'drizzle' : /rain/i.test(kind) ? 'wet' : /fog|mist/i.test(kind) ? 'fog' : /cloud|overcast/i.test(kind) ? 'cloud' : status.dark ? 'moon' : 'sun';
  byId('weatherIcon').setAttribute('href','#wx-'+symbol);
  const values = [Number.isFinite(temp) ? Math.round(temp)+'°C' : '', Number.isFinite(wind) ? 'Wind '+Math.round(wind)+' km/h' : ''].filter(Boolean).join(' · ');
  const line = byId('weatherValues');
  if (line) line.textContent = values || 'Waiting for weather';
}
const audio = byId('sound'), toggle = byId('listen');
function syncSound() {
  const on = audio.classList.contains('on');
  toggle.setAttribute('aria-pressed',String(on));
  toggle.setAttribute('aria-label',on?'Mute sound':'Enable sound');
}
toggle.onclick = () => audio.click();
new MutationObserver(syncSound).observe(audio,{attributes:true,attributeFilter:['class']});
syncSound();
const qcard = byId('qcard');
function quill() {
  const q = live.quill;
  byId('friend').hidden = !q;
  if (!q) return;
  byId('qname').textContent = q.name || 'Quill';
  byId('qdoing').textContent = qcard.querySelector('.act')?.textContent || q.activity || 'In the hedgerow';
  byId('qstage').textContent = (q.stage || '').replace(/^(are|is) /,'');
}
new MutationObserver(quill).observe(qcard,{childList:true});
for (const [id,label] of [['friend','Quill'],['resident','Mind'],['tuneRadio','Radio']]) {
  byId(id).onclick = e => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('rf-section',{detail:label})); };
}
window.addEventListener('frog-mind', e => { live = e.detail; update(); sky(); quill(); });
window.addEventListener('frog-status', e => {
  if (status.dark!==e.detail.dark || status.weather?.kind!==e.detail.weather?.kind ||
      status.weather?.tempC!==e.detail.weather?.tempC || status.weather?.windKmh!==e.detail.weather?.windKmh ||
      status.x!==e.detail.x || status.z!==e.detail.z) {status=e.detail;sky();}
  status=e.detail;
  const label = status.label || 'On the island';
  if (byId('activity').textContent !== label) byId('activity').textContent = label;
  byId('mood').textContent = status.mood || '';
  update();
});
document.addEventListener('keydown', e => {
  if (e.key==='Escape') { selected=null;describe(); }
});
sky();
setInterval(sky, 10000);
