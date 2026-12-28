// The Skills page: what he can really do, told by what he has made and done, and apart from that what he has read, heard and thought most about. The frog cannot change this file.
import { share } from './journey.js?v=20261221zzzzzzzzzzzzn';
import { thingTag } from './thingcards.js?v=20261221zzzzzzzzzzzzn';
import { openRows } from './pages.js?v=20261221zzzzzzzzzzzzn';
const cap = (t) => { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); };
export function renderSkills(view, L, el, sounds) {
  view.replaceChildren(); const J = L.journey, P = (J && J.paths) || [], skills = L.skills || [];
  const can = el('div', 'entry'); can.append(el('h2', '', 'What he can do')); view.append(can);
  if (!P.length) can.append(el('p', 'quiet', 'Waiting to hear from him.'));
  else {
    can.append(el('p', '', `${J.count[0]} things he has really made or done, out of ${J.count[1]} there are to find out.`));
    const rows = P.map((p) => { const done = p.steps.filter((s) => s.is === 'done'), t = p.tried || { n: 0, made: 0 };
      return { name: p.title, pips: [done.length, p.steps.length], side: done.length ? `${done.length} of ${p.steps.length}` : 'Nothing yet', n: done.length / p.steps.length, body: () => { const ul = el('ul'); for (const s of done) { const li = el('li', '', cap(s.label)); if (s.by) li.append(thingTag(L, el, s.by)); ul.append(li); }
        return [...(done.length ? [ul] : []), ...(p.next ? [el('p', '', `Next to find out: ${p.next}.`)] : []), el('p', 'quiet', t.n ? `He has tried ${t.n === 1 ? 'one thing' : `${t.n} things`} here with his hands lately, and ${t.made ? `${t.made === t.n ? 'every one' : t.made} made something` : 'none has made anything yet'}.` : 'He has not tried anything here with his hands lately.')]; } }; }).sort((a, b) => b.n - a.n);
    can.append(openRows(el, 'can', rows, 12));
  }
  // points for reading, hearing, thinking and using: what he is at home with, which is not the same as being able to do it
  if (skills.length) {
    const know = el('div', 'entry'), [by, rest] = share(P, skills), top = Math.max(...skills.map((s) => s.xp || 0)), grid = el('div', 'two'); know.append(el('h2', '', 'What he knows most about'), el('p', 'quiet', 'This grows when he reads, listens, thinks or handles things, so it does not mean that he can do it.'));
    const groups = [...P.map((p) => [p.title, by[p.id]]), ['Company, calls and other things', rest]].filter(([, l]) => l.length).map(([t, l]) => [t, l.slice().sort((a, b) => b.xp - a.xp)]).sort((a, b) => b[1][0].xp - a[1][0].xp);
    for (const [t, l] of groups) { const d = el('div', 'know'), bar = el('div', 'meter'), f = el('i'); f.style.width = `${Math.max(3, Math.round((l[0].xp / top) * 100))}%`; bar.append(f); d.append(el('b', '', t), bar, el('small', '', l.slice(0, 6).map((x) => x.name.toLowerCase()).join(', ') + (l.length > 6 ? ` and ${l.length - 6} more` : ''))); grid.append(d); }
    know.append(grid); view.append(know);
  }
  if (sounds) view.append(sounds);
}
