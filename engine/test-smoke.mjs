// Run with: node --test engine/test-smoke.mjs
// Needs Chrome and `npm install --prefix engine`. Skips itself if either is missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const haveChrome = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', process.env.CHROME_PATH].some((p) => p && fs.existsSync(p));
const havePw = fs.existsSync(path.join(REPO, 'engine/node_modules/playwright-core'));
const skip = !haveChrome || !havePw ? 'needs Chrome and playwright-core' : false;


// the real repo's docs/ holds the live frog's history; tests start from a clean frog that is past wake 8, so the core files are unlocked
function newborn(dir) {
  const mem = path.join(dir, 'docs/memory');
  for (const f of fs.readdirSync(mem)) fs.rmSync(path.join(mem, f), { recursive: true, force: true });
  fs.writeFileSync(path.join(mem, 'state.json'), JSON.stringify({ born: '2026-12-01', wakes: 10, name: null }, null, 2) + '\n');
  fs.writeFileSync(path.join(dir, 'docs/things.json'), '{ "things": [] }\n');
  fs.rmSync(path.join(dir, 'docs/things'), { recursive: true, force: true });
  fs.rmSync(path.join(dir, 'offerings/archive'), { recursive: true, force: true });
}

function freshGitRepo(things = {}) { // things: what stands on the island already, since nothing new comes out of a reflection
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'frogsmoke-'));
  for (const d of ['docs', 'engine', 'offerings']) fs.cpSync(path.join(REPO, d), path.join(dir, d), { recursive: true, filter: (s) => !s.includes('node_modules') });
  fs.writeFileSync(path.join(dir, 'docs/config.json'), '{ "mindUrl": "http://127.0.0.1:9" }'); // never the real frog, who is out there and has lived
  newborn(dir);
  for (const [f, text] of Object.entries(things)) { fs.mkdirSync(path.join(dir, 'docs/things'), { recursive: true }); fs.writeFileSync(path.join(dir, 'docs/things', f), text + '\n'); }
  if (Object.keys(things).length) fs.writeFileSync(path.join(dir, 'docs/things.json'), JSON.stringify({ things: Object.keys(things).map((f) => `things/${f}`) }) + '\n');
  fs.symlinkSync(path.join(REPO, 'engine/node_modules'), path.join(dir, 'engine/node_modules'));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: dir, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\n');
  git('add', '-A');
  git('commit', '-qm', 'base');
  return dir;
}

function wake(dir, reply) {
  fs.writeFileSync(path.join(dir, 'mock.txt'), reply);
  execFileSync(process.execPath, [path.join(dir, 'engine/wake.mjs')], {
    env: { PATH: process.env.PATH, REPO_ROOT: dir, PROVIDER: 'mock', MOCK_FILE: path.join(dir, 'mock.txt'), NO_DRIFT: '1' },
  });
}

function smoke(dir, env = {}) {
  const r = spawnSync(process.execPath, [path.join(dir, 'engine/smoke.mjs')], { env: { PATH: process.env.PATH, CHROME_PATH: process.env.CHROME_PATH, REPO_ROOT: dir, ...env }, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

const read = (d, p) => fs.readFileSync(path.join(d, p), 'utf8');
const WORLD = read(REPO, 'docs/world.js');
// world.js has grown past what a wake may write, so a broken one is put there directly
const breakWorld = (d, text) => fs.writeFileSync(path.join(d, 'docs/world.js'), text);

test('the starting world passes the browser check', { skip, timeout: 60000 }, () => {
  const d = freshGitRepo();
  const r = smoke(d);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /passed|skipped/);
});

test('a script that throws at runtime is undone, journal is kept, frog is told', { skip, timeout: 60000 }, () => {
  const d = freshGitRepo();
  wake(d, `=== JOURNAL ===\ntrying something\n=== FILE docs/extra.txt ===\nhello\n=== END ===`);
  breakWorld(d, `${WORLD}\nundefinedThing.explode();\n`);
  assert.match(read(d, 'docs/world.js'), /undefinedThing/);
  const r = smoke(d);
  assert.equal(r.code, 0, r.out);
  if (/skipped/.test(r.out)) return;
  assert.match(r.out, /FAILED/);
  assert.equal(read(d, 'docs/world.js'), WORLD);
  assert.ok(!fs.existsSync(path.join(d, 'docs/extra.txt')));
  assert.match(read(d, 'docs/memory/journal.md'), /trying something/);
  assert.match(read(d, 'docs/memory/feedback.md'), /undone/);
  assert.match(read(d, 'docs/memory/feedback.md'), /undefinedThing/);
  assert.match(r.out, /loads fine/);
  const last = JSON.parse(read(d, 'docs/memory/log.json')).at(-1);
  assert.equal(last.status, 'woke');
  assert.ok(last.undone && last.undone.files.includes('docs/world.js'), JSON.stringify(last));
});

test('a missing import is caught', { skip, timeout: 60000 }, () => {
  const d = freshGitRepo();
  breakWorld(d, `import './nothing-here.js';\n${WORLD}`);
  const r = smoke(d);
  if (/skipped/.test(r.out)) return;
  assert.match(r.out, /FAILED/);
  assert.equal(read(d, 'docs/world.js'), WORLD);
});

test('a page that renders nothing is caught', { skip, timeout: 60000 }, () => {
  const d = freshGitRepo();
  wake(d, '=== JOURNAL ===\nemptying\n=== FILE docs/world.js ===\nconsole.log("nothing to see");\n=== END ===');
  const r = smoke(d);
  if (/skipped/.test(r.out)) return;
  assert.match(r.out, /FAILED/);
  assert.match(r.out, /blank or empty/);
  assert.equal(read(d, 'docs/world.js'), WORLD);
});

test('a good change to a thing that stands there already is kept', { skip, timeout: 60000 }, () => {
  const thing = 'export default function (ctx) { const { THREE, scene } = ctx; const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), new THREE.MeshStandardMaterial({ color: 0x6aa0d8 })); m.position.set(2.5, 0.4, 0.5); scene.add(m); ctx.onFrame((t) => { m.position.y = 0.4 + Math.abs(Math.sin(t)) * 0.3; }); }';
  const d = freshGitRepo({ 'ball.js': thing });
  wake(d, `=== JOURNAL ===\nmade the ball smaller\n=== FILE docs/things/ball.js ===\n${thing.replace('0.4, 16', '0.3, 16')}\n=== END ===`);
  const r = smoke(d);
  assert.equal(r.code, 0, r.out);
  if (/skipped/.test(r.out)) return;
  assert.match(r.out, /passed/);
  assert.match(read(d, 'docs/things/ball.js'), /0\.3, 16/);
  assert.match(read(d, 'docs/things.json'), /ball/);
});

test('a thing that a change has broken is caught and put back as it was', { skip, timeout: 60000 }, () => {
  const good = 'export default function () {}', d = freshGitRepo({ 'bad.js': good });
  wake(d, '=== JOURNAL ===\nbad change\n=== FILE docs/things/bad.js ===\nexport default function (ctx) { ctx.nothing.here(); }\n=== END ===');
  const r = smoke(d);
  if (/skipped/.test(r.out)) return;
  assert.match(r.out, /FAILED/);
  assert.equal(read(d, 'docs/things/bad.js').trim(), good);
});

test('a check that cannot finish still lets the wake be saved, with the unchecked changes undone', { skip, timeout: 60000 }, () => {
  const d = freshGitRepo();
  wake(d, '=== JOURNAL ===\na slow day\n=== FILE docs/extra.txt ===\nhello\n=== END ===');
  const r = smoke(d, { SMOKE_SHOT_MS: '1' });
  assert.equal(r.code, 0, r.out);
  if (/skipped/.test(r.out)) return;
  assert.match(r.out, /could not finish/);
  assert.ok(!fs.existsSync(path.join(d, 'docs/extra.txt')));
  assert.match(read(d, 'docs/memory/journal.md'), /a slow day/);
  assert.match(read(d, 'docs/memory/feedback.md'), /could not be checked/);
  const last = JSON.parse(read(d, 'docs/memory/log.json')).at(-1);
  assert.ok(last.undone.files.includes('docs/extra.txt'), JSON.stringify(last));
});
