// Run with: node --test engine/test-recap.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { keep, moments, recapText } from './recap.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), T = 1_000_000_000_000, at = (min) => T + min * 60_000;
const ev = (min, kind, label, text = null) => ({ t: at(min), kind, label, text });
const push = (min, what) => ev(min, 'make', `pushed the ${what} back into plain clay and took it up`, 'It gave way under his hands and lost its shape.');
const sag = (min, what) => ev(min, 'weathered', `saw that ${what} has changed`, 'It was dry and hard. Now it is soft all over, its edges gone round and beginning to lean.');

test('many of the same thing are told as one, with how many', () => {
  const l = moments([sag(1, 'clay bench'), sag(1, 'hill drum'), push(2, 'clay drum'), push(5, 'clay drum'), push(8, 'clay bench')], T, at(60));
  assert.equal(l.length, 2);
  assert.match(l[0], /soft or sagged: clay bench, hill drum\.$/);
  assert.match(l[1], /^You pushed 3 of your clay things back into plain clay, after the rain had made them soft: clay drum \(2\) and clay bench\.$/);
});

test('everyday things are left out, and only what came after his last notes is told', () => {
  const l = moments([ev(-5, 'fire', 'made fire for the first time'), ev(1, 'use', 'eating at the bug patch'), ev(2, 'radio', 'turned the radio off'), ev(3, 'make', 'set stone cup down on the workshop shelf to keep it safe and make room in my pack'), ev(4, 'hurt', 'cut his hand', 'The edge slipped. It bled, and then it hurt.')], T, at(60));
  assert.deepEqual(l, ['You cut your hand. The edge slipped. It bled, and then it hurt.']);
});

test('a busy day keeps the biggest, in the order they happened', () => {
  const tries = Array.from({ length: 20 }, (_, i) => ev(i + 2, 'make', `tried to tap ${'abcdefghijklmnopqrst'[i].repeat(6)}`, `It went ${'abcdefghijklmnopqrst'[i].repeat(5)}.`));
  const l = moments([ev(1, 'fire', 'made fire for the first time', 'A small flame stood up.'), ...tries, ev(40, 'found', 'came to a place he had never been before', 'Water, running.')], T, at(60));
  assert.equal(l.length, 8);
  assert.match(l[0], /^You made fire for the first time/);
  assert.match(l[7], /^You came to a place you had never been before\. Water, running\.$/);
});

test('the same try that went the same way is told once, and one that went another way is told by itself', () => {
  const tap = (min, how) => ev(min, 'make', `tried tap the crude clay pot's side with the smooth flat stone, ${how}`, 'The blow gives only a dull thud, and the soft wall takes a dent.');
  const l = moments([tap(1, 'to hear whether its hole rings'), tap(9, 'close to the ragged hole'), ev(20, 'make', 'tried tap the crude clay pot with the smooth flat stone', 'It rang, high and clear, for a long moment.')], T, at(60));
  assert.equal(l.length, 2); assert.match(l[0], /\(2 times\)$/); assert.match(l[1], /It rang, high and clear/);
});

test('it says what happened and never that it settles anything', () => {
  const text = recapText([push(1, 'clay drum'), push(2, 'clay bowl')], T, at(60));
  assert.doesNotMatch(text, /answer|question|wonder|so you know|this means/i);
  assert.equal(recapText([], T, at(60)), '');
});

test('what is about Quill still says he', () => {
  assert.match(moments([ev(1, 'talk', 'Quill said he would like to stay on the island')], T, at(60))[0], /^Quill said he would like to stay/);
});

test('big moments are put by after the live record has let go of them', () => {
  const kept = keep([], [push(1, 'clay drum'), ev(2, 'use', 'eating at the bug patch')], T, at(10));
  assert.equal(kept.length, 1);
  const later = keep(kept, [ev(400, 'hurt', 'cut his hand')], T, at(500));
  assert.equal(moments(later, T, at(500)).length, 2);
  assert.equal(keep(later, [], at(450), at(500)).length, 0);
});

// ---- a whole reflection, with the copy of his world that is kept ----
function reflect(dir, reply, port) {
  fs.writeFileSync(path.join(dir, 'mock.txt'), reply);
  return new Promise((done, fail) => {
    const p = spawn(process.execPath, [path.join(dir, 'engine/wake.mjs')], { env: { PATH: process.env.PATH, REPO_ROOT: dir, PROVIDER: 'mock', MOCK_FILE: path.join(dir, 'mock.txt'), MOCK_DUMP: path.join(dir, 'shown.txt'), NO_DRIFT: '1', MIND_URL: `http://127.0.0.1:${port}` } });
    let err = ''; p.stderr.on('data', (c) => (err += c)); p.on('close', (c) => (c ? fail(new Error(err)) : done(fs.readFileSync(path.join(dir, 'shown.txt'), 'utf8'))));
  });
}

test('he is told until he has written his notes, and his notes are only ever changed by him', async () => {
  const life = await import('../docs/life.js'), now = Date.now(), ago = (min) => now - min * 60_000;
  let events = [{ t: ago(30), kind: 'make', label: 'pushed the clay drum back into plain clay and took it up', text: 'It gave way.' }, { t: ago(25), kind: 'make', label: 'pushed the clay bench back into plain clay and took it up', text: 'It gave way.' }];
  let typed = 0;
  const s = http.createServer((q, r) => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify({ now, sim: life.initialState(ago(1), 1337, ['cafe']), events, thoughts: [], pad: { typed } })); });
  await new Promise((r) => s.listen(0, r)); const port = s.address().port;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-')); for (const k of ['docs', 'engine', 'offerings']) fs.cpSync(path.join(REPO, k), path.join(d, k), { recursive: true });
  fs.writeFileSync(path.join(d, 'docs/config.json'), '{ "mindUrl": "http://127.0.0.1:9" }'); // never the real frog, who is out there and has lived
  const M = (f) => path.join(d, 'docs/memory', f), told = /You pushed 2 of your clay things back/;
  fs.writeFileSync(M('state.json'), JSON.stringify({ born: '2026-12-18', wakes: 20, name: 'Moss', at: ago(60) })); fs.writeFileSync(M('notes.md'), '- Does firm clay go soft again?\n'); fs.rmSync(M('moments.json'), { force: true });
  try {
    assert.match(await reflect(d, '=== JOURNAL ===\nhi\n=== END ===', port), told);
    assert.equal(fs.readFileSync(M('notes.md'), 'utf8'), '- Does firm clay go soft again?\n');
    events = []; // the live record has moved on
    assert.match(await reflect(d, '=== JOURNAL ===\nhi\n=== NOTES ===\n- mine\n=== END ===', port), told);
    // what he wrote is still in his head: the notes at the cafe are the old ones until he has typed it there
    assert.equal(fs.readFileSync(M('notes.md'), 'utf8'), '- Does firm clay go soft again?\n');
    const held = JSON.parse(fs.readFileSync(M('notes-new.json'), 'utf8')); assert.equal(held.text, '- mine');
    assert.match(await reflect(d, '=== JOURNAL ===\nhi\n=== END ===', port), /not typed up yet\n- mine/);
    assert.equal(fs.readFileSync(M('notes.md'), 'utf8'), '- Does firm clay go soft again?\n');
    typed = held.at;
    assert.doesNotMatch(await reflect(d, '=== JOURNAL ===\nhi\n=== END ===', port), /not typed up yet/);
    assert.equal(fs.readFileSync(M('notes.md'), 'utf8'), '- mine\n'); assert.equal(fs.existsSync(M('notes-new.json')), false);
    const after = await reflect(d, '=== JOURNAL ===\nhi\n=== END ===', port); assert.doesNotMatch(after, told); assert.doesNotMatch(after, /since you last rewrote them/);
    // notes that have been left a long time: he is told how old they are, and only that
    fs.writeFileSync(M('state.json'), JSON.stringify({ born: '2026-12-18', wakes: 23, name: 'Moss', at: ago(60), notesFrom: ago(13 * 60) }));
    for (let i = 0; i < 2; i++) { const old = await reflect(d, '=== JOURNAL ===\nhi\n=== END ===', port); assert.match(old, /Written 13 hours ago/); assert.match(old, /It is 13 hours since you last rewrote them\. They stay just as they are until you do/); }
  } finally { s.close(); fs.rmSync(d, { recursive: true, force: true }); }
});
