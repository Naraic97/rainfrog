#!/usr/bin/env node
// Opens the frog's page in a real (headless) browser. If the page errors, is missing a
// file or comes up blank, this undoes the frog's file changes from this wake (memory stays)
// and tells the frog why on its next wake. Needs: git, Chrome, and `npm install --prefix engine`.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(process.env.REPO_ROOT || process.cwd());
const DOCS = path.join(ROOT, 'docs');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.md': 'text/plain', '.txt': 'text/plain' };

function summary(lines) {
  const text = lines.join('\n');
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) { try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n'); } catch {} }
}

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = path.join(DOCS, rel === '/' ? 'index.html' : rel);
      if (!file.startsWith(DOCS + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.statusCode = 404; res.end('not found'); return; }
      res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
      res.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function findChrome() {
  const list = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
  return list.find((p) => fs.existsSync(p));
}

async function checkWorld(chromium, exe) {
  const { server, port } = await serve();
  const browser = await chromium.launch({
    executablePath: exe,
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    const hasGL = await page.evaluate(() => { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); });
    if (!hasGL) return { skipped: 'this machine has no WebGL, so the 3D page cannot be tested' };

    const problems = [];
    page.on('pageerror', (e) => problems.push(`error in your page: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`error message from your page: ${m.text().slice(0, 300)}`); });
    page.on('response', (r) => {
      const u = new URL(r.url());
      if (r.status() >= 400 && u.pathname !== '/favicon.ico' && !u.pathname.startsWith('/memory/')) problems.push(`file not found: ${u.pathname}`);
    });
    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load', timeout: 20_000 });
    await page.waitForTimeout(2500);

    const shot = (await page.screenshot({ type: 'png' })).toString('base64');
    const colors = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      const x0 = Math.floor(img.width * 0.2), y0 = Math.floor(img.height * 0.2);
      const d = x.getImageData(x0, y0, Math.floor(img.width * 0.6), Math.floor(img.height * 0.6)).data;
      const seen = new Set();
      for (let i = 0; i < d.length; i += 4 * 7) seen.add(((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3));
      return seen.size;
    }, shot);
    if (colors < 12) problems.push('the middle of your page looks blank or empty');
    return { problems: [...new Set(problems)] };
  } finally {
    await browser.close();
    server.close();
  }
}

function revertWorld() {
  const out = execFileSync('git', ['status', '--porcelain', '--untracked-files=all', '--', 'docs'], { cwd: ROOT, encoding: 'utf8' });
  const undone = [];
  for (const line of out.split('\n').filter(Boolean)) {
    const code = line.slice(0, 2);
    const file = line.slice(3);
    if (file.startsWith('docs/memory/') || file.startsWith('docs/vendor/')) continue;
    if (code === '??') fs.rmSync(path.join(ROOT, file), { force: true });
    else execFileSync('git', ['checkout', 'HEAD', '--', file], { cwd: ROOT });
    undone.push(file);
  }
  return undone;
}

async function main() {
  let playwright;
  try { playwright = await import('playwright-core'); } catch {
    summary(['Browser check skipped: playwright-core is not installed (run npm install --prefix engine).']);
    return;
  }
  const exe = findChrome();
  if (!exe) { summary(['Browser check skipped: no Chrome found on this machine.']); return; }

  const first = await checkWorld(playwright.chromium, exe);
  if (first.skipped) { summary([`Browser check skipped: ${first.skipped}.`]); return; }
  if (!first.problems.length) { summary(['Browser check passed: the world loads and shows something.']); return; }

  const undone = revertWorld();
  const second = await checkWorld(playwright.chromium, exe);
  const fbPath = path.join(DOCS, 'memory', 'feedback.md');
  const old = fs.existsSync(fbPath) ? fs.readFileSync(fbPath, 'utf8') : '';
  const note = [
    '- Your last changes made your page fail in a browser, so they were undone. Your journal and notes were kept.',
    ...first.problems.map((p) => `  - ${p}`),
    undone.length ? `  - undone: ${undone.join(', ')}` : '  - (there was nothing of yours to undo, so the starting page itself may have a problem)',
  ].join('\n');
  fs.mkdirSync(path.dirname(fbPath), { recursive: true });
  fs.writeFileSync(fbPath, (old.trim() ? old.trimEnd() + '\n' : '') + note + '\n');
  // mark the latest wake in the activity log so the site shows it was undone
  try {
    const logPath = path.join(DOCS, 'memory', 'log.json');
    const all = JSON.parse(fs.readFileSync(logPath, 'utf8'));
    if (all.length) { all[all.length - 1].undone = { problems: first.problems, files: undone }; fs.writeFileSync(logPath, JSON.stringify(all, null, 1) + '\n'); }
  } catch {}

  summary([
    'Browser check FAILED, so the frog\'s file changes were undone:',
    ...first.problems.map((p) => `- ${p}`),
    `Undone: ${undone.join(', ') || 'nothing'}`,
    second.problems?.length ? `WARNING: the world still has problems after the undo: ${second.problems.join('; ')}` : 'After the undo the world loads fine.',
  ]);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
