// What Quill counts is really there to be counted. Each number comes from the island as it is, and "last time" is what he really counted last time.
import * as life from '../../docs/life.js';
import { reedsUp } from '../../docs/reeds.js';
const DAY = 6 * 3600_000, few = (n, one, many) => (n === 0 ? `No ${many}` : n === 1 ? `One ${one}` : `${n} ${many}`);
export const COUNTED = {
  snails: { where: 'log', one: 'snail under the board', many: 'snails under the board', of: (m, now) => { const t = Number((m.weather || {}).tempC); return Math.max(0, 8 + Math.round(2 * Math.sin(Math.floor(now / DAY) * 1.7)) - (t < 0 ? 4 : 0)); } },
  webs: { where: 'hedge', one: 'web along the hedge', many: 'webs along the hedge', of: (m, now) => { const w = m.weather || {}, r = life.rnd(1337, Math.floor(now / DAY) * DAY, 733); return Math.max(0, Math.round(5 + 6 * r - (['rain', 'storm'].includes(w.kind) ? 4 : 0) - (Number(w.windKmh) > 30 ? 3 : 0) - (Number(w.tempC) < 0 ? 3 : 0))); } },
  reeds: { where: 'pond', one: 'reed standing up', many: 'reeds standing up', of: (m, now) => reedsUp(m.reedCuts, now) },
  toadstools: { where: 'log', one: 'toadstool about the place', many: 'toadstools about the place', of: (m) => (m.lying || []).filter((l) => l.fungus).length },
  stones: { where: 'hedge', one: 'stone in the wall by the gap', many: 'stones in the wall by the gap', of: () => 14 },
  caterpillars: { where: 'bugpatch', one: 'caterpillar', many: 'caterpillars', of: (m) => (m.brood || []).filter((b) => b.stage === 'cat').length },
};
// one round of counting: what he says of it, and the tally he keeps
export function countUp(m, q, where, now, rnd = Math.random) {
  const here = Object.keys(COUNTED).filter((k) => COUNTED[k].where === where), k = here[Math.min(here.length - 1, Math.floor(rnd() * here.length))] || 'reeds', c = COUNTED[k], n = c.of(m, now), was = (q.tally || {})[k], say = few(n, c.one, c.many);
  const old = (q.did || []).some((d) => d.kind === 'count' && /reeds/.test(d.came || '')) || (q.interests || []).some((i) => /reeds/i.test(i.name || ''));
  const came = was ? (n === was.n ? `${say}. The same as last time, which is how it should be.` : `${say}. Last time it was ${was.n}. ${n > was.n ? 'Nobody has said where the extra came from.' : k === 'webs' ? 'The weather has been at them.' : 'Somebody has had some.'}`)
    : k === 'reeds' && old ? `${say}. He went all the way round this time and did the far bank as well. None are missing. It was the counting.` : `${say}. Went round twice to be sure.`;
  return { came, tally: { ...(q.tally || {}), [k]: { n, at: now } } };
}
