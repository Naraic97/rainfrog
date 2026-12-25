// Writes docs/standing.js: every tree, boulder and bush on the island that a body has to go round, so that the island's rules can plan a way between them.
// The page makes them from fixed seeds while it draws, and the rules (docs/life.js) cannot draw. Run it after changing where anything grows or lies:
//   node scripts/standing.mjs           write it
//   node scripts/standing.mjs --check   only say whether it is still right (worker/test.mjs does this)
import { register } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const docs = new URL('../docs/', import.meta.url), file = new URL('standing.js', docs);
// "three" is the page's own copy, and the ?v= on the page's imports is left off, so that everything here shares one of each module
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { if (s === 'three') return { url: ${JSON.stringify(new URL('vendor/three.min.js', docs).href)}, format: 'module', shortCircuit: true }; const r = await n(s, c); return r.url.includes('/docs/') ? { ...r, url: r.url.split('?')[0], format: 'module' } : r; }`));
const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {}, data: new Uint8ClampedArray(4 * 512 * 512) })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ getContext: () => pen, style: {} }) }; globalThis.window = { addEventListener() {}, dispatchEvent() {} };
const at = (f) => import(new URL(f, docs).href), THREE = await import('three'), scene = new THREE.Scene();
const { addSolids, grown, BODY } = await at('solid.js');
addSolids((await at('wilds.js')).makeWilds(THREE, scene, {}).solids); addSolids((await at('flora.js')).makeFlora(THREE, scene).solids); addSolids((await at('trees.js')).makeTrees(THREE, scene).solids); // each keeps to its own dice, so the order does not matter
(await at('things/scenery.js')).default({ THREE, scene, frog: new THREE.Group(), onFrame() {} });
const list = grown().map((c) => [c.x, c.z, c.r + (c.wide ? BODY.wide : BODY.slim) + 0.03, c.r].map((v) => Math.round(v * 100) / 100)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const text = `// Trees, boulders and bushes, as [x, z, how near his middle can come, how thick it is itself]. Written by scripts/standing.mjs: do not change it by hand.\nexport const STANDING = ${JSON.stringify(list)};\n`;
if (process.argv.includes('--check')) { const same = readFileSync(file, 'utf8') === text; console.log(same ? 'docs/standing.js is right' : 'docs/standing.js is out of date: run node scripts/standing.mjs'); process.exit(same ? 0 : 1); }
writeFileSync(file, text); console.log(`${list.length} things standing`); process.exit(0);
