// Puts a version on every script and style the page loads, so that a browser never mixes old ones with new. The version is made from what is in those files, so it only
// changes when one of them does, and not when he has written in his journal. The workflows run this just before the page is published; nothing it writes is committed,
// so there is no version to bump by hand and nothing for two branches to disagree about.
// usage: node scripts/stamp.mjs [folder]   (docs, unless told otherwise)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root = path.resolve(process.argv[2] || new URL('../docs', import.meta.url).pathname), OLD = /\?v=2026[0-9a-z]+/g;
const files = fs.readdirSync(root, { recursive: true }).map(String).filter((f) => /\.(?:js|css|html)$/.test(f) && !f.startsWith('memory')).sort();
const hash = createHash('sha256'), text = new Map();
for (const f of files) { const t = fs.readFileSync(path.join(root, f), 'utf8'); text.set(f, t); hash.update(f).update('\0').update(t.replace(OLD, '')).update('\0'); }
const version = `2026${hash.digest('hex').slice(0, 12)}`; let n = 0;
for (const [f, t] of text) { const s = t.replace(OLD, () => { n += 1; return `?v=${version}`; }); if (s !== t) fs.writeFileSync(path.join(root, f), s); }
if (!n || !text.get('index.html')) { console.error('nothing to put a version on: has the way files are named changed?'); process.exit(1); }
console.log(`version ${version} in ${n} places`);
