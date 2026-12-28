// What he means to do next, in plain words: "read in the nook" and not "use nook". The frog cannot change this file.
import { PLACES } from './life.js?v=20261221zzzzzzzzzzzzn';

// what he goes to each place for. A place that is not here is only gone to
const FOR = {
  burrow: 'go home to the burrow', bugpatch: 'eat at the bug patch', puddle: 'sit in the puddle', hill: 'look out from the hill', cafe: 'look something up at the cafe', nook: 'read in the nook',
  mirror: 'look in the hand mirror', shallows: 'hunt for food in the pond shallows', log: 'look for grubs at the old log', berrybush: 'pick berries from the bush', pond: 'swim in the pond', workshop: 'work at the workbench',
  radio: 'listen to the radio', shrine: 'look over what was left at the shrine', mailbox: 'check the mailbox',
  shore: 'turn over stones at @', wood: 'look for beetles in @', marsh: 'wade about in @', stream: 'sit with his feet in @', ridge: 'look out from @', peak: 'climb up and look out from @', heath: 'eat berries on @', lake: 'turn over stones in the shallows at @', blackshore: 'look over what the tide left at @', grove: 'eat fruit at @',
  springs: 'sit in the warm water at @', vents: 'look out from @', hollow: 'nap in @', sands: 'dig for cockles at @', mounds: 'eat at @', antheap: 'eat at @',
};
const nameOf = (id) => (PLACES[id] ? PLACES[id].name : String(id || 'somewhere'));
const thing = (s) => { const n = String(s || '').trim(); return !n ? 'something he made' : /^(the|a|an|his|my|some)\b/i.test(n) ? n.replace(/^my\b/i, 'his') : `the ${n}`; };
const PLAIN = { think: 'think', say: 'say something', wait: 'rest a while', greet: 'say hello', wander: 'wander about', amble: 'amble about', touch: 'do something with a thing he made', play: 'play something he made', explore: 'go exploring', sleepout: 'sleep out in the open', sleep: 'sleep', sail: 'go out on the water' };

// a step as the island keeps it ({ a: 'use', place: 'nook' }) or as it is written down after a thought ('use nook')
export function planWords(step) {
  if (!step) return '';
  if (typeof step === 'string') { const m = step.trim().match(/^(\S+)\s*(.*)$/); if (!m) return ''; const [, a, rest] = m; return a === 'use' || a === 'go' ? planWords({ a, place: rest }) : a === 'stay' ? planWords({ a, said: rest.replace(/^in\b[:\s]*/, '') }) : a === 'walk' ? planWords({ a, by: rest }) : a in PLAIN ? planWords({ a, thing: a === 'touch' || a === 'play' ? rest : '', dir: a === 'explore' ? rest : '' }) : step.trim(); }
  const { a, place } = step;
  if (a === 'stay') { const t = String(step.said || '').trim().replace(/\bmyself\b/gi, 'himself').replace(/\bmy\b/gi, 'his').replace(/\bme\b/gi, 'him').replace(/\bI\b/g, 'he').replace(/[.\s]+$/, ''); return `stay in at home${t ? `: ${t}` : ''}`; }
  if (a === 'use') return FOR[place] ? FOR[place].replace('@', nameOf(place)) : `go to ${nameOf(place)}`;
  if (a === 'go' && step.gather) return `gather ${String(step.gather).replace(/^(?:my|the)\s+/i, '')} at ${nameOf(place)}`;
  if (a === 'go') return `go to ${nameOf(place)}`;
  if (a === 'walk') { const b = String(step.by || step.to || '').replace(/\bmy\b/gi, 'his'); return `walk ${/^(between|behind|beyond|past|some|a |north|south|east|west)/.test(b) ? b : `over to ${b || 'somewhere'}`}`; }
  if (a === 'work') return step.doing || 'do something with his hands';
  if (a === 'touch' && step.thing) return /^feel:/.test(step.hold || '') ? `feel ${thing(step.thing)}` : `${step.pattern ? 'play' : 'go to'} ${thing(step.thing)}`;
  if (a === 'play' && step.thing) return `play ${thing(step.thing)}`;
  if (a === 'explore' && step.dir) return `explore to the ${String(step.dir).replace(/^(north|south)(east|west)$/, '$1-$2')}`;
  return PLAIN[a] || String(a || '');
}
// several steps in a row. The same step twice is said once
export const planLine = (steps) => (steps || []).map(planWords).filter((w, i, all) => w && w !== all[i - 1]).join(', then ');
