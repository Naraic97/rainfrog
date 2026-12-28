// Plain marks. "Three short lines" is not a picture: it is three short lines, and that is what is there when he has made them. Nobody is asked to draw them, and nothing is added.
// Only words that say all of what is to be there are taken in this way. Anything else is a picture, and is drawn as one (art.js).
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const SHAPE = { line: 'line', stroke: 'line', scratch: 'line', notch: 'line', mark: 'line', dash: 'dash', dot: 'dot', dab: 'dot', spot: 'dot', circle: 'ring', ring: 'ring', cross: 'cross', square: 'square', triangle: 'triangle', zigzag: 'zigzag', spiral: 'spiral' };
const HOW = new Set(['short', 'long', 'small', 'little', 'big', 'large', 'thick', 'thin', 'straight', 'plain', 'single', 'upright', 'flat', 'level', 'slanting', 'wavy']);
const PIECE = /^(?:(an?|\d{1,2}|[a-z]+)\s+)?((?:[a-z]+\s+)*?)([a-z]+)$/;
const one = (w) => (SHAPE[w] ? w : w === 'notches' || w === 'dashes' || w === 'crosses' || w === 'scratches' ? w.slice(0, -2) : SHAPE[w.replace(/s$/, '')] ? w.replace(/s$/, '') : null);
const many = (w) => w + (/(?:ch|sh|ss)$/.test(w) ? 'es' : 's');
export const CELLS = 32;
// "two dots and a ring" -> [{ n: 2, how: '', w: 'dot' }, { n: 1, how: '', w: 'ring' }]; null when it is anything more than that
export function readPlain(what) {
  const said = String(what || '').toLowerCase().replace(/[.!]+\s*$/, '').replace(/,?\s+(?:all\s+)?(?:in a row|side by side|next to each other)$/, '').trim(), out = [];
  for (const bit of said.split(/\s*,\s*(?:and\s+)?|\s+and\s+/)) {
    const g = PIECE.exec(bit.replace(/^(?:just|only)\s+/, '').trim()); if (!g) return null;
    const w = one(g[3]); let n = 1, how = g[2].trim().split(/\s+/).filter(Boolean); if (!w) return null;
    if (/^\d/.test(g[1] || '')) n = Number(g[1]); else if (NUM.indexOf(g[1]) > 0) n = NUM.indexOf(g[1]); else if (g[1] === 'another') n = 1; else if (g[1] && HOW.has(g[1])) { how = [g[1], ...how]; if (g[3] !== w) return null; } else if (g[1] && !/^an?$/.test(g[1])) return null; else if (!g[1] && g[3] !== w) return null; // "lines" does not say how many
    how = how.filter((x) => x !== 'more'); if (n < 1 || how.some((x) => !HOW.has(x))) return null; out.push({ n, how: how.join(' '), w });
  }
  return out.length && countOf(out) <= CELLS ? out : null;
}
export const countOf = (l) => (l || []).reduce((s, x) => s + x.n, 0);
export const sayPlain = (l) => { const p = l.map((x) => `${x.n === 1 ? (/^[aeiou]/.test(x.how || x.w) ? 'an' : 'a') : NUM[x.n] || x.n} ${x.how ? `${x.how} ` : ''}${x.n === 1 ? x.w : many(x.w)}`); return p.length > 1 ? `${p.slice(0, -1).join(', ')} and ${p.at(-1)}` : p[0]; };
export const plus = (a, b) => b.reduce((l, x) => { const i = l.findIndex((y) => y.w === x.w && y.how === x.how); return i < 0 ? [...l, x] : l.map((y, k) => (k === i ? { ...y, n: y.n + x.n } : y)); }, a || []);
// where the next ones go: along in rows from the left, the way there is room for them. On a picture there is only the edge above and below it
const ROWS = [36, 62, 88, 11], EDGES = [93, 7], X = (i) => 10 + 11.4 * (i % 8);
export const roomFor = (picture) => (picture ? 16 : CELLS);
export function plainMarks(list, from = 0, c = 0, picture = false) {
  const out = []; let i = from; const r1 = (v) => Math.round(v * 10) / 10;
  for (const s of list) for (let k = 0; k < s.n; k++, i++) {
    const x = X(i), y = (picture ? EDGES : ROWS)[Math.floor(i / 8)], h = (picture ? 4 : 8) * (/short|small|little/.test(s.how) ? 0.65 : /long|big|large/.test(s.how) ? 1.35 : 1), wd = Math.min(5, h * 0.62), w = /thick/.test(s.how) ? 4 : /thin/.test(s.how) ? 1.2 : 2.2;
    const j = (q) => (((i * 7 + q * 5) % 9) - 4) * 0.13, P = (l) => l.map(([a, b], q) => [r1(x + a + j(q)), r1(y + b + j(q + 3))]), line = (l) => out.push({ t: 'line', p: P(l), w, c }), kind = SHAPE[s.w], round = (f) => Array.from({ length: 13 }, (_, q) => { const a = q / 12 * Math.PI * 2 * f, r = f > 1 ? q / 12 : 1; return [Math.sin(a) * wd * r, -Math.cos(a) * wd * r]; });
    if (kind === 'dot') out.push({ t: 'dot', x: r1(x + j(0)), y: r1(y + j(1)), r: r1(Math.max(1, h * 0.28)), c });
    else if (kind === 'ring') line(round(1)); else if (kind === 'spiral') line(round(2.2));
    else if (kind === 'cross') { line([[-wd, -wd], [wd, wd]]); line([[wd, -wd], [-wd, wd]]); }
    else if (kind === 'square') for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) line([a.map((v) => v * wd), b.map((v) => v * wd)]);
    else if (kind === 'triangle') for (const [a, b] of [[[0, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [0, -1]]]) line([a.map((v) => v * wd), b.map((v) => v * wd)]);
    else if (kind === 'zigzag') for (let q = 0; q < 4; q++) line([[(q % 2 ? 1 : -1) * wd, -h + q * h / 2], [(q % 2 ? -1 : 1) * wd, -h + (q + 1) * h / 2]]);
    else if (/wavy/.test(s.how)) line([-1, -0.6, -0.2, 0.2, 0.6, 1].map((v, q) => [q % 2 ? 1.6 : -1.6, v * h]));
    else if (kind === 'dash' || /flat|level/.test(s.how)) line([[-wd, 0], [wd, 0]]);
    else if (/slanting/.test(s.how)) line([[wd * 0.7, -h], [-wd * 0.7, h]]);
    else line([[0, -h], [0, h]]);
  }
  return out;
}
