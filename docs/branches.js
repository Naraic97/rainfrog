// The bare wood of a tree that sheds: boughs that fork and fork again and thin away to twigs, each kind in its own way, the same every time it is drawn.
// It takes over where the limbs and the trunk of the tree (trees.js) end. The frog cannot change this file.
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, G = 6.2832;
// up: how hard a branch turns up (or, below nought, down) as it goes. open: how wide it forks. bend: how crooked it runs. long: how far the crown reaches.
// fine: the colour of the thinnest twigs. droop: how far the last twigs hang. most: how many boughs go up from the top of the trunk
const WAYS = {
  oak: { up: 0.05, open: 0.95, bend: 0.4, long: 0.5, most: 6, fine: 0x6d5a48, droop: 0 }, beech: { up: 0.1, open: 0.8, bend: 0.16, long: 0.52, most: 6, fine: 0x80695a, droop: 0 },
  ash: { up: 0.16, open: 0.72, bend: 0.18, long: 0.52, most: 5, fine: 0x8b8c7c, droop: 0 }, lime: { up: 0.12, open: 0.75, bend: 0.2, long: 0.5, most: 6, fine: 0x8c5546, droop: 0 },
  birch: { up: 0.16, open: 0.55, bend: 0.16, long: 0.4, most: 4, fine: 0x5a3f3a, droop: 0.14 }, willow: { up: 0.02, open: 0.75, bend: 0.22, long: 0.36, most: 5, fine: 0xb59a4a, droop: 0.42 },
  hazel: { up: 0.24, open: 0.5, bend: 0.2, long: 0.36, most: 0, fine: 0x846a4e, droop: 0 },
};
const mix = (a, b, k) => [16, 8, 0].reduce((o, s) => o | (Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s), 0);
const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// a direction turned aside from d by an angle, at a turn round it
function aside(d, by, turn) { const a = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = unit([d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]]), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], s = Math.sin(by), c = Math.cos(by), p = Math.cos(turn) * s, q = Math.sin(turn) * s; return unit([0, 1, 2].map((i) => d[i] * c + u[i] * p + v[i] * q)); }
// all: the parts of the tree in leaf. Gives { wood: parts of kind 'twig', tips: where the last twigs end and which way they point, stop: how much of the trunk is left }
export function branches(kind, id, all) {
  const W = WAYS[kind], r = dice(Number(String(id).replace(/\D/g, '')) * 6151 + 29), wood = [], tips = [], bark = all[0].c;
  const twig = (a, d, len, R, k) => wood.push({ geo: 'twig', x: a[0], y: a[1], z: a[2], sx: R, sy: len * 1.03, sz: R, ry: Math.atan2(-d[2], d[0]), rz: -Math.acos(Math.max(-1, Math.min(1, d[1]))), c: k });
  function grow(at, dir, R, len, deep) {
    const n = deep > 1 ? 3 : 2, step = len / n; let p = at, d = dir; const kids = [];
    for (let i = 0; i < n; i++) {
      d = aside(d, W.bend * r(), r() * G); d = unit([d[0], d[1] + (deep ? W.up : W.up - W.droop) * (0.6 + 0.8 * r()), d[2]]);
      const w = Math.max(0.0042, R * Math.pow(0.72, i)); twig(p, d, step, w, mix(bark, W.fine, Math.min(1, (3 - deep) * 0.36)));
      p = [p[0] + d[0] * step, p[1] + d[1] * step, p[2] + d[2] * step]; if (deep && i < n - 1) kids.push([p, d, w * 0.6, 1]); else if (deep) kids.push([p, d, w * 0.74, 2]);
    }
    if (!deep) { tips.push({ p, d }); return; }
    let turn = r() * G; for (const [q, e, w, many] of kids) for (let j = 0; j < many; j++) { turn += 2.4; grow(q, aside(e, W.open * (0.55 + 0.6 * r()) * (many > 1 ? 0.75 : 1), turn), w, len * (0.6 + 0.22 * r()), deep - 1); }
  }
  // the trunk stops lower than it does in leaf, where the crown hides the top of it, and forks there
  const trunk = all[0], stop = kind === 'birch' || kind === 'hazel' ? 1 : 0.8, top = trunk.sy * stop, limbs = all.filter((x) => x.geo === 'limb' && x.sy > 0.35 && x.c === bark && (kind === 'hazel' || x.y > 0.25));
  const end = (x) => { const a = x.ry || 0, l = -(x.rz || 0), d = [Math.cos(a) * Math.sin(l), Math.cos(l), -Math.sin(a) * Math.sin(l)]; return [[x.x + d[0] * x.sy * 0.97, x.y + d[1] * x.sy * 0.97, x.z + d[2] * x.sy * 0.97], d]; };
  if (kind === 'hazel') { for (const x of all) if (x.geo === 'limb') { const [p, d] = end(x); grow(p, d, 0.028 * x.sx, W.long * (0.75 + 0.4 * r()), 2); } return { wood, tips, stop }; }
  for (const x of limbs.length ? limbs : all.filter((o) => o.geo === 'limb' && o.y > 0.4 && o.sx < 0.7)) { const [p, d] = end(x); grow(p, d, 0.028 * x.sx, W.long * (0.8 + 0.3 * r()), kind === 'birch' ? 1 : 2); }
  // out of the top of the trunk: the leader goes on, and the rest fork away from just under it. A birch runs up in one fine point instead
  const spire = kind === 'birch' ? all.find((x) => x.geo === 'limb') : null, head = spire ? spire.y + spire.sy * 0.98 : top, wide = spire ? 0.028 * spire.sx : 0.083 * trunk.sx, a0 = r() * G;
  grow([0, head - 0.02, 0], unit([0.1 * (r() - 0.5), 1, 0.1 * (r() - 0.5)]), wide * (spire ? 1 : 0.92), W.long * 1.15, spire ? 2 : 3);
  for (let k = 0; k < W.most; k++) { const a = a0 + k * (G / W.most), l = W.open * (0.75 + 0.35 * r()), y = spire ? spire.y + spire.sy * (0.1 + 0.2 * k) : head - 0.05 - 0.04 * (k % 3); grow([0, y, 0], unit([Math.cos(a) * Math.sin(l), Math.cos(l), Math.sin(a) * Math.sin(l)]), spire ? 0.017 * trunk.sx : wide * 0.5, W.long * (spire ? 0.8 : 1.05), 2); }
  return { wood, tips, stop };
}
