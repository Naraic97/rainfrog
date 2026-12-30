// The viewer draws a prefix. Gathering takes the nearest visible pieces from its end.
import { PLACES as NOW } from './life.js?v=20261221zzzzzzzzzzzzt';
import { TREES } from './trees.js?v=branch31';
import { underBuilding as beneathRoof, inWater, heightAt as groundAt, SEA_Y } from './terrain.js?v=20261221zzzzzzzzzzzzt';
let cache;
export function windfalls() {
  if (cache) return cache;
  const result = {};
  let seed = 78123;
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [place, count, inner, outer] of [
    ['wood',60,1,6], ['log',16,1.3,3.6], ['hill',5,1,3],
    ['workshop',20,3.4,5.2], ['blackshore',10,0.8,3.2]
  ]) {
    const beach = place === 'blackshore', p = NOW[place], pieces = [];
    for (let i = 0; i < count * 20 && pieces.length < count; i++) {
      const a = next() * Math.PI * 2, r = Math.sqrt(inner**2 + next() * (outer**2 - inner**2));
      const x = p.x + r*Math.cos(a), z = p.z + r*Math.sin(a), y = groundAt(x,z);
      if (!Number.isFinite(y) || y < SEA_Y + 0.04 || inWater(x,z) || beneathRoof(x,z,0.45) ||
          pieces.some(t => Math.hypot(x-t.x,z-t.z) < 0.6)) continue;
      const ry = next()*Math.PI, length = (beach ? 0.9 : 0.52) + next()**2 * 0.94;
      const dx = Math.cos(ry)*length/2, dz = -Math.sin(ry)*length/2;
      const ends = [groundAt(x-dx,z-dz), groundAt(x+dx,z+dz)];
      if (ends.some(h => !Number.isFinite(h) || Math.abs(h-y)>0.22)) continue;
      const width = length * (beach ? 1.16 : 0.76);
      pieces.push({x,z,y:y+width*0.045, sx:length, sy:width, sz:width, yx:true, ry,
        c: 0xd2bda1});
    }
    const distance = t => Math.hypot(t.x-p.x,t.z-p.z);
    pieces.sort((a,b) => distance(b)-distance(a));
    if (!beach) for (const piece of pieces) {
      const d = t => Math.hypot(piece.x-t.x,piece.z-t.z);
      piece.tree = TREES.reduce((a,b) => d(a) <= d(b) ? a : b);
    }
    result[place] = pieces;
  }
  cache = result;
  return cache;
}
export function gatheredWoods(place, left, amount) {
  const pieces = windfalls()[place];
  if (!pieces?.[0]?.tree) return [];
  const end = Math.min(pieces.length,Math.floor(left));
  return pieces.slice(Math.max(0,end-amount),end).reverse().map(p => p.tree.kind);
}
