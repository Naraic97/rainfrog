import { ISLAND_DAY, snowing, peakAir } from './life.js?v=20261221zzzzzzzzzzzzt';

const byId = id => document.getElementById(id);
const clock = byId('clock'), readings = byId('readings'), row = byId('rings');
const resident = byId('resident'), friend = byId('friend'), toggleNeeds = byId('needsToggle'), notice = byId('needNotice');
const options = byId('fieldOptions'), menu = byId('fieldMenu');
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

let live = {}, status = {}, active = 'mizzle', expanded = false;
const cap = text => typeof text === 'string' ? text.charAt(0).toUpperCase() + text.slice(1) : '';
const number = v => Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0,v))) : null;
const tone = v => v == null ? '#65766b' : v <= 30 ? '#a43e31' : v <= 55 ? '#976522' : '#39785d';
const rows = Object.keys(names).map((key, i) => {
  const d = document.createElement('div'); d.className = 'need-row';
  const head = document.createElement('div'); head.className = 'need-label';
  const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('viewBox','0 0 24 24'); icon.setAttribute('aria-hidden','true');
  const path = document.createElementNS(icon.namespaceURI,'path'); path.setAttribute('d',paths[i]); icon.append(path);
  const label = document.createElement('span'); label.textContent = names[key];
  const value = document.createElement('b'); value.textContent = '—';
  head.append(icon, label, value);
  const track = document.createElement('div'); track.className = 'need-track'; track.setAttribute('aria-hidden','true');
  const fill = document.createElement('i'); track.append(fill); d.append(head,track); row.append(d);
  return { key, value, fill };
});
function render() {
  const q = live.quill, isQuill = active === 'quill' && !!q;
  if (!isQuill) active = 'mizzle';
  document.documentElement.dataset.rfPerson = active;
  resident.setAttribute('aria-pressed',String(!isQuill));
  friend.hidden = !q; friend.setAttribute('aria-pressed',String(isQuill));
  if (q) byId('qname').textContent = q.name || 'Quill';
  const qa = byId('qcard').querySelector('.act')?.textContent || q?.activity;
  byId('activity').textContent = cap(isQuill ? qa || 'On the island' : status.label || 'On the island');
  // Quill supplies a friendship stage, not a fabricated mood or seven-need reading.
  const secondary = isQuill ? cap((q.stage || '').replace(/^(are|is) /,'')) : cap(status.mood || '');
  byId('mood').textContent = isQuill && secondary ? 'Friendship · ' + secondary : secondary;
  byId('mood').classList.toggle('relationship',isQuill);

  const needs = {...live.sim?.needs, ...status.needs};
  if (Number.isFinite(live.water)) needs.water = live.water;
  if (Number.isFinite(live.warm)) needs.warmth = live.warm;
  const readings = rows.map(({key,value,fill}) => {
    const v = number(needs[key]);
    value.textContent = v == null ? '—' : v + '%';
    value.style.color = tone(v);
    fill.style.width = (v ?? 0) + '%'; fill.style.background = tone(v);
    return {key,v};
  });
  const available = readings.some(x => x.v != null);
  // Surface the lowest actual need; otherwise keep the island quiet.
  const low = readings.filter(x => x.v != null && x.v <= 55).sort((a,b)=>a.v-b.v)[0];
  notice.hidden = isQuill || !low;
  if (low) {
    const key = low.key;
    byId('noticeIcon').setAttribute('d',paths[Object.keys(names).indexOf(key)]);
    byId('noticeValue').textContent = low.v+'%';
    notice.style.color = tone(low.v); notice.title = names[key]+' · '+low.v+'%';
    notice.setAttribute('aria-label', names[key]+' '+low.v+'%, show needs');
  }
  toggleNeeds.hidden = !isQuill && !available;
  toggleNeeds.querySelector('span').textContent = isQuill ? 'Details' : 'Needs';
  toggleNeeds.setAttribute('aria-controls',isQuill?'journal':'rings');
  toggleNeeds.setAttribute('aria-expanded',String(!isQuill && available && expanded));
  notice.setAttribute('aria-expanded',String(!isQuill && available && expanded));
  row.hidden = isQuill || !available || !expanded;
}
function choose(person) {
  if (person === 'quill' && !live.quill) return;
  active = person; expanded = false; render();
}
resident.addEventListener('click',()=>choose('mizzle'));
friend.addEventListener('click',()=>choose('quill'));
toggleNeeds.addEventListener('click',()=>{
  if (active === 'quill') window.dispatchEvent(new CustomEvent('rf-section',{detail:'Quill'}));
  else { expanded = !expanded; render(); }
});
notice.addEventListener('click',()=>{expanded = !expanded;render()});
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
  byId('soundLabel').textContent = on ? 'Sound on' : 'Sound off';
}
toggle.onclick = () => audio.click();
new MutationObserver(syncSound).observe(audio,{attributes:true,attributeFilter:['class']});
syncSound();
function setMenu(open, restoreFocus = false) {
  menu.hidden = !open; options.setAttribute('aria-expanded',String(open));
  if (restoreFocus) options.focus({preventScroll:true});
}
options.addEventListener('click',()=>setMenu(menu.hidden));
menu.addEventListener('click',e=>{if(e.target.closest('button'))setMenu(false)});
byId('quiet').addEventListener('click',()=>setMenu(false));
document.addEventListener('pointerdown',e=>{
  if(!menu.hidden && !byId('fieldbar').contains(e.target))setMenu(false);
});
byId('tuneRadio').addEventListener('click',()=>window.dispatchEvent(new CustomEvent('rf-section',{detail:'Radio'})));
new MutationObserver(render).observe(byId('qcard'),{childList:true});
window.addEventListener('frog-mind',e=>{live=e.detail;render();sky()});
window.addEventListener('frog-status',e=>{status=e.detail;render();sky()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') {
    if(!menu.hidden)setMenu(false,true);
    else if(expanded){expanded=false;render();toggleNeeds.focus({preventScroll:true})}
  }
});
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--hud-height',byId('hud').offsetHeight+'px');
}).observe(byId('hud'));
render(); sky(); setInterval(sky,10000);
