// When his body has gone and seen to something before what he had in mind, whoever is watching is told so. Otherwise his last thought and what he does would seem to have nothing to do with each other.
const WHY = { belly: 'he got too hungry to wait', rest: 'he got worn out', comfort: 'his skin got too sore to wait', curiosity: 'he grew restless', social: 'he got lonely', cold: 'he got cold enough to shiver' };
export function bodyFirst(sim, thought) {
  const act = sim && sim.act; if (!act || !thought || !(act.start > thought.at)) return '';
  const why = act.kind === 'sleep' ? 'he got sleepy' : WHY[act.why]; if (!why) return '';
  return `Since that thought ${why}, so this comes first.`;
}
