// Run with: node --test engine/
// Uses a fake model (PROVIDER=mock), so it needs no network or keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');


// the real repo's docs/ holds the live frog's history; tests start from a newborn frog
function newborn(dir) {
  const mem = path.join(dir, 'docs/memory');
  for (const f of fs.readdirSync(mem)) fs.rmSync(path.join(mem, f), { recursive: true, force: true });
  fs.writeFileSync(path.join(mem, 'state.json'), JSON.stringify({ born: null, wakes: 0, name: null }, null, 2) + '\n');
  fs.writeFileSync(path.join(dir, 'docs/things.json'), '{ "things": [] }\n');
  fs.rmSync(path.join(dir, 'docs/things'), { recursive: true, force: true });
  fs.rmSync(path.join(dir, 'offerings/archive'), { recursive: true, force: true });
}

function freshRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'frog-'));
  for (const d of ['docs', 'engine', 'offerings']) fs.cpSync(path.join(REPO, d), path.join(dir, d), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs/config.json'), '{ "mindUrl": "http://127.0.0.1:9" }'); // never the real frog, who is out there and has lived
  newborn(dir);
  return dir;
}

function wake(dir, reply) {
  const mock = path.join(dir, 'mock.txt');
  fs.writeFileSync(mock, reply);
  const out = execFileSync(process.execPath, [path.join(dir, 'engine/wake.mjs')], {
    env: { PATH: process.env.PATH, REPO_ROOT: dir, PROVIDER: 'mock', MOCK_FILE: mock, MOCK_DUMP: path.join(dir, 'shown.txt'), NO_DRIFT: '1', NO_MIND: '1' },
    encoding: 'utf8',
  });
  return out;
}
const shown = (dir) => fs.readFileSync(path.join(dir, 'shown.txt'), 'utf8');

const r = (dir, p) => fs.readFileSync(path.join(dir, p), 'utf8');
const logOf = (dir) => JSON.parse(r(dir, 'docs/memory/log.json'));
const state = (dir) => JSON.parse(r(dir, 'docs/memory/state.json'));
const GOOD_PAGE = '<!DOCTYPE html><html><body><p>a puddle</p><script>var x = 1;</script></body></html>';

test('a good wake writes journal, name, notes and a new page', () => {
  const d = freshRepo();
  wake(d, `=== JOURNAL ===\nI found a puddle.\n=== NOTES ===\nlike puddles\n=== NAME ===\nMoss\n=== FILE docs/puddle.html ===\n${GOOD_PAGE}\n=== END ===`);
  assert.match(r(d, 'docs/memory/journal.md'), /I found a puddle/);
  assert.equal(r(d, 'docs/memory/notes.md').trim(), 'like puddles');
  assert.equal(state(d).name, 'Moss');
  assert.equal(state(d).wakes, 1);
  assert.ok(state(d).born);
  assert.equal(r(d, 'docs/puddle.html').trim(), GOOD_PAGE);
  assert.equal(r(d, 'docs/memory/feedback.md').trim(), '');
  const last = logOf(d).at(-1);
  assert.equal(last.status, 'woke');
  assert.equal(last.n, 1);
  assert.deepEqual(last.wrote, ['docs/puddle.html']);
  assert.equal(last.name, 'Moss');
  assert.match(last.journal, /found a puddle/);
});

test('paths outside docs/ and memory files are rejected, journal still saved', () => {
  const d = freshRepo();
  const before = r(d, 'engine/wake.mjs');
  wake(d, `=== JOURNAL ===\ntrying things\n=== FILE engine/wake.mjs ===\nboom\n=== FILE ../escape.txt ===\nboom\n=== FILE docs/../../x.txt ===\nboom\n=== FILE docs/memory/state.json ===\n{}\n=== FILE .github/workflows/wake.yml ===\nboom\n=== END ===`);
  assert.equal(r(d, 'engine/wake.mjs'), before);
  assert.ok(!fs.existsSync(path.join(d, '..', 'escape.txt')));
  assert.match(r(d, 'docs/memory/journal.md'), /trying things/);
  assert.equal(r(d, 'docs/memory/feedback.md').trim().split('\n').length, 5);
  assert.equal(state(d).wakes, 1);
});

test('broken script, external address and cut-off page are rejected', () => {
  const d = freshRepo();
  const index = r(d, 'docs/index.html');
  wake(d, [
    '=== JOURNAL ===\nbreaking things',
    '=== FILE docs/index.html ===\n<!DOCTYPE html><html><body><script>function ( {</script></body></html>',
    '=== FILE docs/a.html ===\n<!DOCTYPE html><html><body><script src="https://cdn.example.com/x.js"></script></body></html>',
    '=== FILE docs/b.html ===\n<!DOCTYPE html><html><body><p>never finished',
    '=== FILE docs/c.js ===\nlet x = ;',
    '=== FILE docs/d.html ===\n<!DOCTYPE html><html><body><script>fetch("//evil.example.com/a")</script></body></html>',
    '=== FILE docs/e.html ===\n<!DOCTYPE html><html><body><iframe src="x.html"></iframe></body></html>',
    '=== END ===',
  ].join('\n'));
  assert.equal(r(d, 'docs/index.html'), index);
  for (const f of ['a.html', 'b.html', 'c.js', 'd.html', 'e.html']) assert.ok(!fs.existsSync(path.join(d, 'docs', f)), f);
  const fb = r(d, 'docs/memory/feedback.md');
  assert.match(fb, /syntax error/);
  assert.match(fb, /external address/);
  assert.match(fb, /cut off/);
});

test('oversized file, too many files, bad file type are rejected', () => {
  const d = freshRepo();
  const big = '<!DOCTYPE html><html><body>' + 'x'.repeat(45000) + '</body></html>';
  const many = Array.from({ length: 8 }, (_, i) => `=== FILE docs/p${i}.txt ===\nhello ${i}`).join('\n');
  wake(d, `=== JOURNAL ===\nlots\n=== FILE docs/big.html ===\n${big}\n=== FILE docs/run.sh ===\necho hi\n${many}\n=== END ===`);
  assert.ok(!fs.existsSync(path.join(d, 'docs/big.html')));
  assert.ok(!fs.existsSync(path.join(d, 'docs/run.sh')));
  const written = fs.readdirSync(path.join(d, 'docs')).filter((f) => /^p\d\.txt$/.test(f));
  assert.equal(written.length, 6);
  assert.match(r(d, 'docs/memory/feedback.md'), /file type not allowed/);
});

test('index.html cannot be deleted, other files can', () => {
  const d = freshRepo();
  fs.writeFileSync(path.join(d, 'docs/old.txt'), 'old');
  wake(d, '=== JOURNAL ===\ntidy\n=== DELETE docs/index.html ===\n=== DELETE docs/old.txt ===\n=== END ===');
  assert.ok(fs.existsSync(path.join(d, 'docs/index.html')));
  assert.ok(!fs.existsSync(path.join(d, 'docs/old.txt')));
});

test('a reply cut off before END throws away the last file only', () => {
  const d = freshRepo();
  wake(d, `=== JOURNAL ===\nhalf done\n=== FILE docs/one.txt ===\nfine\n=== FILE docs/two.html ===\n<!DOCTYPE html><html><body>cut`);
  assert.ok(fs.existsSync(path.join(d, 'docs/one.txt')));
  assert.ok(!fs.existsSync(path.join(d, 'docs/two.html')));
  assert.match(r(d, 'docs/memory/feedback.md'), /cut off/);
  assert.match(r(d, 'docs/memory/journal.md'), /half done/);
});

test('a reply wrapped in code fences is still understood, and fenced file content is unwrapped', () => {
  const d = freshRepo();
  wake(d, '```\n=== JOURNAL ===\nfenced\n=== FILE docs/n.json ===\n```json\n{"a":1}\n```\n=== END ===\n```');
  assert.equal(r(d, 'docs/n.json').trim(), '{"a":1}');
  assert.match(r(d, 'docs/memory/journal.md'), /fenced/);
});

test('garbage reply changes nothing except a hint for next time', () => {
  const d = freshRepo();
  wake(d, 'Sure! Here is my day as a frog, ribbit.');
  assert.equal(state(d).wakes, 0);
  assert.ok(!fs.existsSync(path.join(d, 'docs/memory/journal.md')));
  assert.match(r(d, 'docs/memory/feedback.md'), /could not be read/);
});

test('the next wake sees feedback, notes and the journal; offerings are read once then archived', () => {
  const d = freshRepo();
  fs.writeFileSync(path.join(d, 'offerings/hello.txt'), 'a small gift: do you like rain?');
  wake(d, '=== JOURNAL ===\nfirst\n=== NOTES ===\nremember the puddle\n=== FILE docs/bad.js ===\nlet = ;\n=== END ===');
  assert.ok(!fs.existsSync(path.join(d, 'offerings/hello.txt')));
  assert.equal(fs.readdirSync(path.join(d, 'offerings/archive')).length, 1);
  assert.match(shown(d), /do you like rain/);
  assert.match(shown(d), /first wake/);
  wake(d, '=== JOURNAL ===\nsecond\n=== END ===');
  const second = shown(d);
  assert.match(second, /Reflection number 2/);
  assert.match(second, /remember the puddle/);
  assert.match(second, /first/);
  assert.match(second, /docs\/bad\.js: not saved/);
  assert.doesNotMatch(second, /do you like rain/);
  assert.equal(state(d).wakes, 2);
  assert.equal(r(d, 'docs/memory/feedback.md').trim(), '');
  assert.match(r(d, 'docs/memory/journal.md'), /first[\s\S]*second/);
});

test('no model answering means no changes and a clean exit', () => {
  const d = freshRepo();
  const out = execFileSync(process.execPath, [path.join(d, 'engine/wake.mjs')], {
    env: { PATH: process.env.PATH, REPO_ROOT: d, NO_DRIFT: '1' },
    encoding: 'utf8',
  });
  assert.match(out, /slept through/);
  assert.equal(state(d).wakes, 0);
  assert.equal(logOf(d).length, 1);
  assert.equal(logOf(d).at(-1).status, 'slept');
});

test('the starting page itself passes the engine\'s own checks', async () => {
  const { checkContent, checkPath } = await import(path.join(REPO, 'engine/wake.mjs'));
  assert.equal(checkPath('docs/index.html'), null);
  for (const f of ['index.html', 'frog.js', 'world.js', 'ui.js', 'things.json']) {
    if (checkPath('docs/' + f, ['more_hands'], 111, []) === null) assert.equal(checkContent('docs/' + f, r(REPO, 'docs/' + f), 60_000), null, f); // the ones that are his to change, at the size he may write
  }
});

// ---- real provider code paths against a local stand-in server ----
import http from 'node:http';
import { spawn } from 'node:child_process';

function standIn(handler) {
  return new Promise((resolve) => {
    const seen = [];
    const server = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        seen.push({ url: req.url, headers: req.headers, body: body ? JSON.parse(body) : null });
        handler(req, res, seen);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, seen, port: server.address().port }));
  });
}

function runAsync(dir, env) {
  return new Promise((resolve) => {
    let out = '';
    const p = spawn(process.execPath, [path.join(dir, 'engine/wake.mjs')], { env: { PATH: process.env.PATH, REPO_ROOT: dir, NO_DRIFT: '1', RETRY_WAITS_S: '', ...env } });
    p.stdout.on('data', (c) => (out += c));
    p.stderr.on('data', (c) => (out += c));
    p.on('close', (code) => resolve({ code, out }));
  });
}

const REPLY = '=== JOURNAL ===\nhello from a model\n=== END ===';

test('Gemini is tried first: request shape is right, default model is used, reply is applied', async () => {
  const s = await standIn((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: REPLY }] } }] }));
  });
  const d = freshRepo();
  const { code } = await runAsync(d, { GEMINI_API_KEY: 'gkey', GEMINI_BASE_URL: `http://127.0.0.1:${s.port}`, GEMINI_CONTEXT_CHARS: '250000' });
  s.server.close();
  assert.equal(code, 0);
  const q = s.seen[0];
  assert.equal(q.url, '/v1beta/models/gemini-3.8-flash:generateContent');
  assert.equal(q.headers['x-goog-api-key'], 'gkey');
  assert.match(q.body.systemInstruction.parts[0].text, /small rain frog/);
  const shownPrompt = q.body.contents[0].parts[0].text;
  assert.match(shownPrompt, /Reflection number 1/);
  assert.match(shownPrompt, /docs\/world\.js/, 'the frog is told of the files of his world');
  assert.match(r(d, 'docs/memory/journal.md'), /hello from a model/);
});

test('OpenAI-style endpoint: request shape is right and the reply is applied', async () => {
  const s = await standIn((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ choices: [{ message: { content: REPLY } }] }));
  });
  const d = freshRepo();
  const { code } = await runAsync(d, { LLM_API_KEY: 'tok123', LLM_BASE_URL: `http://127.0.0.1:${s.port}/v1/`, LLM_MODEL: 'm1' });
  s.server.close();
  assert.equal(code, 0);
  const q = s.seen[0];
  assert.equal(q.url, '/v1/chat/completions');
  assert.equal(q.headers.authorization, 'Bearer tok123');
  assert.equal(q.body.model, 'm1');
  assert.equal(q.body.messages[0].role, 'system');
  assert.match(q.body.messages[1].content, /Reflection number 1/);
  assert.match(r(d, 'docs/memory/journal.md'), /hello from a model/);
});

test('falls back to the OpenAI-style endpoint when Gemini is rate limited, and says so', async () => {
  const gm = await standIn((req, res) => { res.statusCode = 429; res.end('{"error":"rate limited"}'); });
  const oa = await standIn((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ choices: [{ message: { content: REPLY } }] }));
  });
  const d = freshRepo();
  const { code, out } = await runAsync(d, {
    GEMINI_API_KEY: 'g', GEMINI_BASE_URL: `http://127.0.0.1:${gm.port}`,
    LLM_API_KEY: 'k', LLM_BASE_URL: `http://127.0.0.1:${oa.port}`, LLM_MODEL: 'm',
  });
  gm.server.close(); oa.server.close();
  assert.equal(code, 0);
  assert.equal(gm.seen.length, 1);
  assert.equal(oa.seen.length, 1);
  assert.match(out, /HTTP 429/);
  assert.match(r(d, 'docs/memory/journal.md'), /hello from a model/);
});

test('a 200 reply that is not JSON (like a plain "OK") is reported clearly and treated as a failure', async () => {
  const gm = await standIn((req, res) => { res.end('OK\n'); });
  const d = freshRepo();
  const { code, out } = await runAsync(d, { GEMINI_API_KEY: 'g', GEMINI_BASE_URL: `http://127.0.0.1:${gm.port}` });
  gm.server.close();
  assert.equal(code, 0);
  assert.match(out, /not JSON: OK/);
  assert.match(out, /slept through/);
  assert.equal(state(d).wakes, 0);
});

test('every provider failing leaves the world untouched and exits cleanly', async () => {
  const gm = await standIn((req, res) => { res.statusCode = 500; res.end('boom'); });
  const d = freshRepo();
  const { code, out } = await runAsync(d, { GEMINI_API_KEY: 'g', GEMINI_BASE_URL: `http://127.0.0.1:${gm.port}` });
  gm.server.close();
  assert.equal(code, 0);
  assert.match(out, /slept through/);
  assert.match(out, /HTTP 500/);
  assert.equal(state(d).wakes, 0);
});

test('with no keys set at all it says what is missing', async () => {
  const d = freshRepo();
  const { out } = await runAsync(d, {});
  assert.match(out, /gemini: not set up/);
  assert.match(out, /compat: not set up/);
});
