// How far on a growing thing is, in stages that can be seen. Used by the drawing, by the card, and by the island itself. The frog cannot change this file.
// Each: hours of good growing when it begins, and what it is then.
export const STAGES = {
  willow: [[0, 'a bare twig with small buds'], [4, 'fat buds with green tips'], [15, 'first small leaves and thin shoots'], [84, 'a small bush of upright shoots'], [150, 'a young tree'], [250, 'a tree with hanging branches'], [336, 'a full-grown weeping willow']],
  barley: [[0, 'in the ground'], [5, 'two small blades'], [25, 'a tuft like coarse grass'], [50, 'green heads coming'], [100, 'ripe and golden']],
  flax: [[0, 'in the ground'], [5, 'two seed leaves'], [22, 'thin upright stems'], [44, 'in blue flower'], [88, 'ripe, with dry seed cases']],
  elder: [[0, 'in the ground'], [10, 'two seed leaves'], [40, 'a leafy shoot'], [95, 'a bush in flower'], [190, 'hung with black berries']],
  apple: [[0, 'in the ground'], [16, 'two seed leaves'], [70, 'a thin leafy stem'], [165, 'a little tree in blossom'], [330, 'a small tree with fruit']],
  hop: [[0, 'in the ground'], [8, 'two seed leaves'], [35, 'a shoot looking for something to climb'], [75, 'a climbing vine'], [150, 'hung with green cones']],
  hemp: [[0, 'in the ground'], [3, 'two seed leaves'], [7, 'first toothed leaves'], [15, 'a tall stem with leaves like open hands'], [26, 'pale flower heads starting'], [36, 'full grown, heavy with sticky flowers']],
  greypoppy: [[0, 'in the ground'], [6, 'two thin seed leaves'], [20, 'a low clump of wavy grey-blue leaves'], [42, 'a tall stem with one wide pale flower'], [70, 'hung with round smooth seed heads']],
  plant: [[0, 'in the ground'], [3, 'two seed leaves'], [12, 'a leafy young plant'], [40, 'full grown, in flower']],
};
for(const [k,h] of Object.entries({thrift:65,trefoil:55,clover:52,yarrow:72,poppy:65,daisy:52,campion:58,buttercup:53,chamomile:60,lavender:95})){
  STAGES[k]=[[0,'in the ground'],[5,'two seed leaves'],[Math.round(h*.35),'leafy young plant'],[Math.round(h*.7),'in flower'],[h,'mature with seed heads']];
}
export const hoursOf = (c, now) => (STAGES[c.species] ? Number(c.grown) || 0 : Math.max(0, now - (c.madeAt || now)) / 3600_000);
export function growth(c, now) {
  const L = STAGES[c.species] || STAGES.plant, h = hoursOf(c, now); let i = 0; while (i < L.length - 1 && h >= L[i + 1][0]) i += 1;
  return { n: i + 1, of: L.length, name: L[i][1], next: L[i + 1] ? L[i + 1][1] : null, left: L[i + 1] ? Math.max(1, Math.round(L[i + 1][0] - h)) : 0, share: Math.min(1, h / L.at(-1)[0]), sprout: c.species !== 'willow' && i <= 1, up: i >= 1 };
}
