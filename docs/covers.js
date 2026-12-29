// The covers of his own books. The frog cannot change this file.
// the books that came later: which one, its colour, how thick, and the picture on the front as lines from point to point (gold, or dark on a pale cover)
const TREE = [[0, 0.28, 0, -0.28], [0, 0.06, -0.2, -0.1], [0, 0.06, 0.2, -0.1], [0, -0.08, -0.15, -0.22], [0, -0.08, 0.15, -0.22], [-0.12, 0.28, 0.12, 0.28]], GRAIN = [[0, 0.3, 0, -0.3], ...[-0.2, -0.1, 0, 0.1].flatMap((z) => [[0, z, -0.11, z - 0.1], [0, z, 0.11, z - 0.1]])],
  LEAF = [[0, 0.3, 0, -0.26], [0, -0.26, 0.16, -0.06], [0.16, -0.06, 0, 0.18], [0, 0.18, -0.16, -0.06], [-0.16, -0.06, 0, -0.26], [0, 0.04, 0.1, -0.06], [0, 0.04, -0.1, -0.06]], ROOT = [[-0.24, 0.04, 0.24, 0.04], [0, 0.26, 0, -0.26], [0, -0.1, -0.15, -0.24], [0, -0.1, 0.15, -0.24], [0, 0.06, -0.15, 0.24], [0, 0.06, 0.15, 0.24]],
  WHEEL = Array.from({ length: 12 }, (_, i) => i * Math.PI / 6).flatMap((a) => [[Math.cos(a) * 0.24, Math.sin(a) * 0.24, Math.cos(a + Math.PI / 6) * 0.24, Math.sin(a + Math.PI / 6) * 0.24], [0, 0, Math.cos(a) * 0.24, Math.sin(a) * 0.24]].slice(0, Math.round(a / (Math.PI / 6)) % 2 ? 1 : 2));
const WATER = [-0.18, -0.02, 0.14].flatMap((z) => [[-0.24, z, -0.12, z - 0.08], [-0.12, z - 0.08, 0, z], [0, z, 0.12, z - 0.08], [0.12, z - 0.08, 0.24, z]]);
const PEAKS = [[-0.27, 0.2, 0.27, 0.2], [-0.27, 0.2, -0.15, -0.05], [-0.15, -0.05, -0.08, 0.08], [-0.08, 0.08, 0.02, -0.22], [0.02, -0.22, 0.13, 0.06], [0.13, 0.06, 0.18, -0.04], [0.18, -0.04, 0.27, 0.2]];
export const COVERS = [
  [/willows/i, '#35604f', 0.15, [[-0.24, 0.16, -0.27, -0.26], [-0.18, 0.16, -0.17, -0.34], [-0.12, 0.16, -0.07, -0.2], [-0.27, 0.22, 0.27, 0.22], [-0.27, 0.3, 0.27, 0.3], [0, 0.14, 0.2, 0.14], [-0.06, 0.04, 0, 0.14], [0.26, 0.04, 0.2, 0.14], [-0.06, 0.04, 0.26, 0.04]]],
  [/rocks and minerals/i, '#6d7276', 0.13, PEAKS],
  [/american fungi/i, '#7c2f2b', 0.17, [[-0.22, 0, 0.22, 0], [-0.22, 0, -0.17, -0.13], [-0.17, -0.13, 0, -0.22], [0, -0.22, 0.17, -0.13], [0.17, -0.13, 0.22, 0], [-0.05, 0, -0.06, 0.24], [0.05, 0, 0.06, 0.24], [-0.06, 0.24, 0.06, 0.24]]],
  [/properties of wood/i, '#9a7146', 0.12, TREE],
  [/cultivated plants/i, '#a8862f', 0.18, GRAIN],
  [/under domestication/i, '#2f4a6b', 0.18, [[-0.2, -0.02, 0.05, 0.12], [0.05, 0.12, 0.16, 0], [0.16, 0, 0.14, -0.12], [0.14, -0.12, 0.05, -0.08], [0.05, -0.08, -0.2, -0.02], [0.16, -0.07, 0.24, -0.05], [0, 0.1, 0, 0.24], [0.06, 0.12, 0.06, 0.24]]],
  [/vegetable kingdom/i, '#5a3f68', 0.22, LEAF],
  [/field, forest and farm/i, '#4d7a3f', 0.15, TREE],
  [/first book of farming/i, '#5f4630', 0.14, ROOT],
  [/principal species of wood/i, '#b08a5a', 0.13, TREE],
  [/botanist's companion/i, '#6f8468', 0.16, LEAF],
  [/agriculture for beginners/i, '#b0632a', 0.15, GRAIN],
  [/farm mechanics/i, '#33363a', 0.13, WHEEL],
  [/manures and the principles of manuring/i, '#4a3426', 0.18, ROOT],
  [/short history of english agriculture/i, '#6a2436', 0.18, GRAIN],
  [/tobacco; its history/i, '#8f6a2c', 0.18, LEAF],
  [/seasoning of wood/i, '#a99455', 0.15, TREE],
  [/grasses: a handbook/i, '#7d9a5c', 0.12, GRAIN],
  [/geological history of plants/i, '#4c5f70', 0.16, LEAF],
  [/distillation of alcohol/i, '#94502f', 0.14, GRAIN],
  [/preparation of plantation rubber/i, '#2c3d33', 0.17, TREE],
  [/curiosities of science/i, '#3f3f66', 0.18, WHEEL],
  [/clovers and how to grow them/i, '#3f7a4f', 0.15, ROOT],
  [/dry-farming/i, '#c08a4a', 0.14, GRAIN],
  [/farm drainage/i, '#3e6470', 0.17, WATER],
  [/wood and forest/i, '#5c6b38', 0.14, TREE],
  [/natural history of clay/i, '#a4523a', 0.13, WATER],
  [/useful knowledge/i, '#565a2c', 0.16, LEAF],
  [/conquest of nature/i, '#41586e', 0.16, WHEEL],
  [/deserts: geology and resources/i, '#c7a56a', 0.08, WATER],
  [/dry rot in timber/i, '#6a5d50', 0.16, TREE],
  [/crops and methods for soil improvement/i, '#7d4a2b', 0.13, ROOT],
  [/studies on fermentation/i, '#a8742c', 0.19, GRAIN],
  [/irrigation works/i, '#356a86', 0.13, WATER],
  [/brief history of forestry/i, '#2f5a3c', 0.18, TREE],
  [/cultivation and manufacture of tea/i, '#5b7f3a', 0.17, LEAF],
  [/getting gold/i, '#26304e', 0.15, PEAKS],
];
// how thick each is as it is drawn, shut (the first two came in the Christmas parcel)
export const thickOf = (name) => (/camp-lore/i.test(name) ? 0.2 : (COVERS.find(([re]) => re.test(name)) || [0, 0, 0.12])[2]);
