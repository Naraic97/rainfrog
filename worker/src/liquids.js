// How ash water, white paste and colour look: in a pot, and on whatever they were put on. Only words and colours. What happens to them is in ashwater.js and paint.js.
const rgb = (h) => [1, 3, 5].map((a) => parseInt(h.slice(a, a + 2), 16)), hex = (c) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
const WORDS = [['black', '#2b2724'], ['white', '#ece8dc'], ['grey', '#8f8c86'], ['red', '#a5532a'], ['red', '#8f3a2a'], ['yellow', '#c2922e'], ['yellow', '#e3b41c'], ['orange', '#d5562c'], ['dark red', '#8c2242'], ['purple', '#4b1f52'], ['blue', '#6f67bd'], ['pink', '#cf6a92'], ['green', '#5d7a38'], ['blue-green', '#3f6470'], ['brown', '#5a3d2a'], ['pale red', '#c98f74'], ['pale yellow', '#dfc68e']];
export const mixOf = (a, b, k) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * k)); };
export const colourWord = (c) => { const p = rgb(c); return WORDS.map(([w, h]) => [w, rgb(h).reduce((s, v, i) => s + (v - p[i]) ** 2, 0)]).sort((a, b) => a[1] - b[1])[0][0]; };
// how strong the ash water is: what came out of the ash, in as much water as is left. About 1 is as strong as it should be
export const strengthOf = (s) => Math.round(((s.ash.k * 100) / Math.max(12, s.water)) * 100) / 100;
export const thickOf = (s) => Math.min(1, (s.paint.load * 45) / Math.max(12, s.water));
export const extraColor = (s) => (s.ash ? (s.ash.clear ? '#d8cfa8' : '#9d9a92') : s.paint ? (thickOf(s) < 0.35 ? mixOf('#8dbccb', s.paint.c, 0.55) : s.paint.c) : null);
export const extraName = (s) => (s.ash ? 'cloudy ash water'.replace(s.ash.clear ? 'cloudy ' : '\0', '') : `${colourWord(s.paint.c)} ${s.paint.dust ? 'paint' : 'ink'}`);
export const extraLook = (s) => {
  if (s.ash) { if (!s.ash.clear) return 'Grey and cloudy, with black crumbs floating on it.'; const k = strengthOf(s); return `${k < 0.35 ? 'Nearly clear, with a little grey mud at the bottom.' : k > 1.6 ? 'Brown and clear, and slippery as slime between two fingers. Grey mud lies at the bottom.' : 'Clear and a little yellow, and slippery between two fingers. Grey mud lies at the bottom.'}`; }
  const t = thickOf(s), p = s.paint; return `${t < 0.35 ? 'Thin. A finger dipped in it comes out only stained.' : t < 0.75 ? 'It runs, and covers well enough.' : 'Thick, and it stays where it is put.'}${p.grit ? ' There are hard crumbs in it.' : ''}${p.bind > 0.7 ? ' It is a little sticky.' : ''}`;
};
// on a thing he has painted. a: how much of it is still there, 0 to 1
export const paintText = (i) => { const p = i && i.painted; if (!p) return ''; const w = colourWord(p.c); return p.a > 0.7 ? `, ${p.lime ? 'with a smooth white coat on it' : `painted ${w}`}` : p.a > 0.35 ? `, painted ${w}, and paler than it was` : `, with a little ${w} left on it`; };
