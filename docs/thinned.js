// What lies about in a place gets less as it is picked up. Each batch of small things knows which place and which kind of thing it is; the island says what part of it is still
// there (worker/src/stock.js), and only that part is drawn. The ones nearest to where one stands go first, so a bare patch opens there and widens.
import { PLACES } from './life.js?v=20261221zzzzzzzzzzzzn';
const batches = []; let share = {};
// the same list, nearest last. several: so many that lie one after another in the list belong together and go together
export function nearestLast(place, list, several = 1) {
  const p = PLACES[place], lots = []; for (let i = 0; i < list.length; i += several) lots.push(list.slice(i, i + several));
  return lots.map((l) => [Math.hypot(l[0].x - p.x, l[0].z - p.z), l]).sort((a, b) => b[0] - a[0]).flatMap((x) => x[1]);
}
const part = (place, kind) => { const s = (share[place] || {})[kind]; return s && Number.isFinite(s.share) ? Math.min(1, Math.max(0, s.share)) : 1; };
const show = (b) => { if (b.each) return b.each.forEach((o, i) => { o.visible = i < Math.round(b.each.length * part(b.place, b.kind)); }); const n = Math.round((b.all / b.several) * part(b.place, b.kind)) * b.several; if (n === b.im.count) return; b.im.count = n; if (b.changed) b.changed(n); };
// a batch drawn from such a list. changed: told how many are left, whenever that is not what it was
export function thins(im, place, kind, several = 1, changed = null) { if (im) { const b = { im, place, kind, several, all: im.count, changed }; batches.push(b); show(b); } return im; }
// the same for a few things that are drawn one by one
export function thinsEach(each, place, kind) { const b = { each, place, kind }; batches.push(b); show(b); }
export function setStock(s) { share = s || {}; batches.forEach(show); }
