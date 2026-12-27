// His belly growls when there is little in it, and he hears it as anybody near him would (docs/belly.js says when). Only that it did: what to make of it is his affair.
import * as life from '../../docs/life.js';
import { lastGrowl } from '../../docs/belly.js';
const SAID = /\b(?:growl|grumbl|rumbl|gurgl)\w*/i;
export function growlLines(sim, m, now) {
  const p = life.pose(sim, now); if (p.sleeping || p.sail || p.mode === 'swim') return [];
  if ((m.thoughts || []).slice(-2).some((t) => SAID.test(t.text || ''))) return []; // he has just written about it
  const g = lastGrowl(sim, now); return !g ? [] : [g.k > 0.6 ? 'Your belly growled a moment ago, a long one, and loud enough for anybody near you to hear.' : 'Your belly gave a small grumble a moment ago.'];
}
