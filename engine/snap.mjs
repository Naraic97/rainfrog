#!/usr/bin/env node
// Takes pictures of the island from where Mizzle is standing (four ways round, and the whole island from above),
// plus close looks at what he made lately, has a vision model say plainly what is in each, and keeps the words
// in docs/memory/sight.json so he can read what he saw. Never fails the wake: with no browser or no key it just leaves the old file.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import * as life from '../docs/life.js';

const ROOT = path.resolve(process.env.REPO_ROOT || process.cwd());
const DOCS = path.join(ROOT, 'docs');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.md': 'text/plain', '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const OUT = path.join(DOCS, 'memory', 'sight.json');

export const viewList = (pose, creations, now) => {
  const { x, z, yaw } = pose;
  const eye = (name, a) => ({ id: name, label: name, q: `shot=eye&x=${x.toFixed(2)}&z=${z.toFixed(2)}&yaw=${a.toFixed(3)}` });
  const views = [
    eye('ahead', yaw), eye('to your right', yaw - Math.PI / 2), eye('behind you', yaw + Math.PI), eye('to your left', yaw + Math.PI / 2),
    { id: 'above', label: 'the whole island from high above (you are the small frog; the water is the pond)', q: 'shot=top' },
  ];
  const made = (creations || []).filter((c) => c && Number.isFinite(c.x) && Number.isFinite(c.z) && !(c.at && c.at > now)).slice(-2);
  for (const c of made) views.push({ id: `made:${c.name || c.kind}`, label: `something you made: your ${c.kind}${c.name ? ` "${c.name}"` : ''}, close up`, q: `shot=focus&x=${c.x.toFixed(2)}&z=${c.z.toFixed(2)}&yaw=${Math.atan2(-c.x, -c.z).toFixed(3)}`, made: c });
  return views;
}

export const parseDescriptions = (text, views) => {
  const out = {};
  const parts = String(text || '').split(/^\s*###\s*/m).map((s) => s.trim()).filter(Boolean);
  for (const p of parts) {
    const nl = p.indexOf('\n');
    const n = Number((p.slice(0, nl < 0 ? p.length : nl).match(/^(\d+)/) || [])[1]);
    if (!Number.isFinite(n) || n < 1 || n > views.length) continue;
    out[views[n - 1].id] = p.slice(nl < 0 ? p.length : nl).replace(/\s+/g, ' ').trim().slice(0, 420);
  }
  return out;
};

const SYSTEM = 'You are helping a small rain frog who lives alone on a round island understand what he is looking at. You are given pictures of his island taken from where he stands. For each picture write two or three plain sentences about only what you can actually see: shapes, colours, sizes next to a frog, how near or far, light and weather. Name objects as a child would (a hut, a mound, a tree, a pool). Do not guess what anything is for, do not say what he should do, and do not invent anything that is not in the picture. If a picture is mostly sky or empty ground, say so. Reply with one block per picture, each starting with a line "### N" (the picture number), then its sentences.';

async function describe(images, views, env) {
  const content = [];
  views.forEach((v, i) => {
    content.push({ type: 'text', text: `Picture ${i + 1}: ${v.label}` });
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: images[i] } });
  });
  content.push({ type: 'text', text: 'Now one "### N" block for each picture.' });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.CLAUDE_FAST_MODEL || env.CLAUDE_MODEL || 'claude-haiku-5-5', max_tokens: 1400, temperature: 0.2, system: SYSTEM, messages: [{ role: 'user', content }] }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!r.ok) throw new Error(`vision call failed: ${r.status} ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return (j.content || []).map((b) => b.text || '').join('');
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

export async function main(env = process.env) {
  if (!env.ANTHROPIC_API_KEY && !env.SNAP_DRY) return console.log('snap: no ANTHROPIC_API_KEY, keeping the old pictures');
  const cfg = JSON.parse(fs.readFileSync(path.join(DOCS, 'config.json'), 'utf8'));
  const state = env.SNAP_STATE_FILE ? JSON.parse(fs.readFileSync(env.SNAP_STATE_FILE, 'utf8')) : await (await fetch(`${String(cfg.mindUrl).replace(/\/$/, '')}/state`, { signal: AbortSignal.timeout(15_000) })).json();
  if (!state || !state.sim || typeof state.sim.t !== 'number') return console.log('snap: no body to look through yet');
  const now = Date.now();
  const sim = life.advance(state.sim, now).state;
  const pose = life.pose(sim, now);
  const views = viewList(pose, state.creations, now);

  const { chromium } = await import('playwright-core');
  const exe = [env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean).find((p) => fs.existsSync(p));
  if (!exe) return console.log('snap: no Chrome here');
  const { server, port } = await serve();
  const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const images = [];
    const ctx = await browser.newContext({ viewport: { width: 640, height: 480 } });
    for (const v of views) {
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${port}/index.html?${v.q}`, { waitUntil: 'load', timeout: 30_000 });
      await page.waitForFunction(() => window.__shot && window.__shot.ready, null, { timeout: 20_000 });
      await page.waitForTimeout(700);
      images.push((await page.screenshot({ type: 'jpeg', quality: 72 })).toString('base64'));
      await page.close();
    }
    if (env.SNAP_DRY) { images.forEach((b, i) => fs.writeFileSync(path.join(env.SNAP_DRY, `view${i}.jpg`), Buffer.from(b, 'base64'))); return console.log('snap: dry run, pictures saved to ' + env.SNAP_DRY + ' for ' + views.map((v) => v.id).join(', ')); }
    const said = parseDescriptions(await describe(images, views, env), views);
    if (!Object.keys(said).length) return console.log('snap: nothing came back to keep');
    const here = Object.values(life.PLACES).map((p) => ({ n: p.name, d: Math.hypot(p.x - pose.x, p.z - pose.z) })).sort((a, b) => a.d - b.d)[0];
    const file = {
      at: now, x: Math.round(pose.x * 100) / 100, z: Math.round(pose.z * 100) / 100, yaw: Math.round(pose.yaw * 100) / 100,
      near: here && here.d < 3 ? here.n : null, inCafe: life.inCafe(pose, 0),
      views: Object.fromEntries(views.filter((v) => !v.made).map((v) => [v.id, said[v.id] || null]).filter(([, t]) => t)),
      made: views.filter((v) => v.made && said[v.id]).map((v) => ({ id: v.made.id || null, kind: v.made.kind, name: v.made.name || null, text: said[v.id] })),
    };
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(file, null, 2) + '\n');
    console.log(`snap: kept ${Object.keys(file.views).length} views and ${file.made.length} close looks`);
  } finally {
    await browser.close().catch(() => {});
    server.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch((e) => { console.log(`snap: skipped (${String(e && e.message || e).slice(0, 200)})`); });
}
