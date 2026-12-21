// Loads the page in a real browser with the always-on part blocked, and checks the pieces that have broken before:
// no script errors, the status event carries what the page needs (rhythm, at-the-screen), and the overlays exist.
// Run: node tests/page-smoke.mjs   (needs playwright and a Chrome; CI installs both)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(new URL('../docs/', import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;
const errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*workers.dev/**', (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/index.html?mode=type&pos=-1.5,-0.7&yaw=0.6&pitch=0.5&dist=6`);
  await page.evaluate(() => { window.__status = null; window.addEventListener('frog-status', (e) => { window.__status = e.detail; }); });
  await page.waitForFunction(() => window.__status, null, { timeout: 30000 });
  const detail = await page.evaluate(() => window.__status);
  for (const k of ['label', 'mode', 'pattern', 'atScreen', 'thing', 'sleeping']) if (!(k in detail)) errors.push(`status event is missing "${k}"`);
  for (const id of ['zzz', 'fxread', 'fxline', 'cafe']) if (!(await page.$(`#${id}`))) errors.push(`missing #${id}`);
  // the overlay modules load on their own without throwing
  const loaded = await page.evaluate(async () => {
    try { const m = await import('./readfx.js'); return typeof m.updateReadFx === 'function' ? 'ok' : 'no export'; } catch (e) { return String(e); }
  });
  if (loaded !== 'ok') errors.push(`readfx.js: ${loaded}`);
} finally { await browser.close(); server.close(); }
if (errors.length) { console.error('page smoke test failed:\n- ' + errors.join('\n- ')); process.exit(1); }
console.log('page smoke test passed');
