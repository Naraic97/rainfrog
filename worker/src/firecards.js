// What a fire is doing, for the people who watch: how long it will burn, how hot it is, what keeps it going, and what it left. He is told none of it. That is why it is kept here
// and not in docs/, whose files he can read. The numbers are the same ones the fire itself goes by (fire.js), so the card cannot say one thing and the fire do another.
import * as life from '../../docs/life.js';
import { treeById } from '../../docs/trees.js';
import { alight, eats, glowHours, fuelOf, isWood } from './fire.js';
import { wetOf } from './weathering.js';
import { leavings, coalGuess, ashName } from './leavings.js';
const H = 3600_000, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// hours as people say them
export function long(h) {
  const min = Math.max(0, Math.round(h * 60)); if (min < 3) return 'a minute or two'; if (min < 58) return `${min < 10 ? min : Math.round(min / 5) * 5} min`;
  const q = Math.round(min / 5) * 5, hh = Math.floor(q / 60), mm = q % 60; return `${hh} h${mm ? ` ${mm} min` : ''}`;
}
const WOODS = { oak: 'Oak', ash: 'Ash wood', yew: 'Yew', hazel: 'Hazel', birch: 'Birch', pine: 'Pine', willow: 'Willow', beech: 'Beech', lime: 'Lime' };
// how long each wood feeds a fire, dry and on a still day: a stick of it, and a thick length. The longest first
export const BURNS = Object.fromEntries(Object.keys(WOODS).map((w) => [w, [{ name: 'a dry stick', wood: w }, { name: 'a length of wood', wood: w }].map(fuelOf)]).sort((a, b) => b[1][0] - a[1][0]));
export const burnsPublic = () => Object.fromEntries(Object.entries(BURNS).map(([w, [a, b]]) => [w, [['A dry stick burns for', `about ${long(a)}`], ['A thick length', `about ${long(b)}`]]]));
const table = () => ['How long wood burns, a stick or a thick length', Object.entries(BURNS).map(([w, [a, b]]) => [WOODS[w], `${long(a)}, or ${long(b)}`])];
// what lies in the ash: what he has come across (it has a card of its own), and what he has not seen yet
export function leftIn(m, f) {
  const by = (l) => l.place === 'fire' && near(l, f) < (f.tree ? 2.5 : 0.6), seen = (m.out || []).filter((o) => o.wild && by(o)), unseen = (m.lying || []).filter(by);
  return { seen: seen.map((o) => o.id), unseen: unseen.map((l) => l.name) };
}
// what of all he put on it still feeds the flames: the last of it, as much as there is left to burn
export function onIt(f) {
  let left = f.fuel || 0; const out = []; if (f.state !== 'flames') return out;
  for (const x of [...(f.laid || [])].reverse()) { if (left <= 0.02) break; out.push(...x.names); left -= x.h; } return [...new Set(out)];
}
// dry wood that he could lay on it: loose wood only, and nothing that he has made or works with
const LOOSE = /\b(?:sticks?|twigs?|branch\w*|logs?|kindling|driftwood|deadwood|firewood)\b/i, MADE = /\b(?:lash\w*|crossed|bow|pegs?|press|holder|tangle|drum|frame|hoop|spear|arrow|rod|spindle|notch\w*|cup|torch)\b/i;
export function woodReady(m) {
  const ok = (i) => i && !i.gone && isWood(i) && LOOSE.test(i.name) && !MADE.test(i.name) && !i.dear && wetOf(i) <= 45 && fuelOf(i) > 0;
  return [...(m.pack || []).filter(ok).map((i) => [i, 'with him']), ...(m.out || []).filter((i) => i.place === 'burrow' && ok(i)).map((i) => [i, 'in the burrow']), ...((m.workshop || {}).items || []).filter((i) => ['shelf', 'bench'].includes(i.where) && ok(i)).map((i) => [i, 'in the workshop'])];
}
export function fireCard(sim, m, f, now) {
  const t = f.tree && treeById(f.tree), facts = [], about = [], good = [], bad = [], began = f.litAt || f.at, e = eats(sim, m, f), late = Math.max(0, now - (f.last || now)) / H, left = leftIn(m, f);
  const will = (how, g) => { const l = leavings(how === 'out' ? { ...f, burnt: (f.burnt || 0) + (f.fuel || 0), fuel: 0 } : f, how, g), n = [coalGuess(l.coal, (f.burnt || 0) + (f.fuel || 0)), ashName(l.ash)].filter(Boolean); return n.length ? n.map((x) => x.replace('soft grey ', '')).join(', ') : 'hardly anything'; };
  if (f.buried) {
    about.push('He has heaped earth over his fire. With no air under there, the wood turns to charcoal and does not burn away.'); facts.push(['Done in', `about ${long(Math.max(0, (f.emberUntil - now) / H))}`]);
    const l = f.leave || {}, n = [coalGuess(l.coal || 0, (f.burnt || 0) + (f.fuel || 0)), ashName(l.ash || 0)].filter(Boolean); if (n.length) facts.push(['It will leave', n.map((x) => x.replace('soft grey ', '')).join(', ')]); if (e.wet > 0) good.push('The rain does not reach it');
  } else if (f.state === 'flames') {
    const flames = Math.max(0, f.fuel / e.rate - late), glow = glowHours(f);
    about.push(t ? 'Lightning set this tree alight, and it is burning from the inside.' : 'His fire is burning.');
    facts.push(['Flames for', `about ${long(flames)} more`], ['Then it glows for', `about ${long(glow)}`]); if (f.hot) facts.push(['Heat', `about ${Math.round(f.hot / 10) * 10}°C`]);
    if (!t) facts.push(['It will leave', will('out', 0)]);
    if (!t) { about.push('These times are for if nothing more is put on it.'); }
    if (e.wind >= 12) bad.push('The wind makes it burn faster'); if (e.wet > 0) bad.push(e.wet >= 1 ? 'The rain eats into it, and can put it out when it is low' : 'The damp makes it burn away a little faster');
  } else if (f.state === 'embers') {
    about.push(f.banked ? 'He has heaped ash over the glow. It burns slower there, so it lasts about three times as long.' : `${t ? 'The tree' : 'His fire'} has burned down to a red glow under the ash.`); facts.push(['Glows for', `about ${long(Math.max(0, (f.emberUntil - now) / H))} more`], ['Heat', `about ${f.hot || 300}°C`]);
    if (!t) facts.push(['It will leave', will('out', 0)]);
    if (!t) good.push('Dry wood laid on it now would bring the flames back'); if (e.wet >= 1) bad.push('The rain can put it out at any moment');
  } else {
    about.push(t ? 'Lightning set this tree alight. It is cold now.' : 'A fire of his burned here. It is cold now.');
    if (began && f.outAt > began) facts.push(['It burned for', `about ${long((f.outAt - began) / H)}, with the glow`]); if (f.unburnt > 0) about.push(`There is still wood in it that did not burn, enough for about ${long(f.unburnt)}.`);
    about.push(left.seen.length ? `What it left is still lying here${left.unseen.length ? `, and also ${left.unseen.join(' and ')} that he has not come across yet` : ''}.` : left.unseen.length ? `It left ${left.unseen.join(' and ')}, which he has not come across yet.` : 'Nothing is left here that he could take.');
  }
  if (!t && !f.buried && alight(f)) {
    const on = onIt(f), ready = woodReady(m); if (on.length) facts.unshift(['Burning on it now', on.slice(0, 4).join(', ')]);
    facts.push(['Dry wood he has ready', ready.length ? `enough for about ${long(ready.reduce((a, [i]) => a + fuelOf(i), 0) / e.rate)}: ${ready.slice(0, 4).map(([i, at]) => `${i.name} (${at})`).join(', ')}${ready.length > 4 ? `, and ${ready.length - 4} more` : ''}` : 'none']);
  }
  if (WOODS[f.wood]) facts.push(['Wood', WOODS[f.wood]]);
  return { title: f.buried ? 'His covered fire' : alight(f) ? (t ? 'A burning tree' : 'His fire') : t ? 'Where the tree burned' : 'Where his fire was', facts, about, ...(t ? {} : { table: table() }), good, bad, left: left.seen, rows: [...(f.state === 'out' && f.outAt ? [[f.outAt, 'it went out']] : []), ...[...(f.laid || [])].reverse().filter((x) => x.t !== began).map((x) => [x.t, `put on ${x.names.join(', ')}`]), ...(began ? [[began, t ? 'lightning struck' : `he lit it${((x) => (x ? ` with ${x.names.join(', ')}` : ''))((f.laid || []).find((x) => x.t === began))}`]] : [])] };
}
export const fireCards = (sim, m, now) => Object.fromEntries((m.fires || []).map((f) => [f.id, fireCard(sim, m, f, now)]));
