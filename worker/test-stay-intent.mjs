import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { parsePlan } from '../engine/mind.mjs';
import * as quiet from './src/quiet.js';
import * as trial from './src/trial.js';

const T = Date.UTC(2026, 11, 29, 0, 15);
const actual = 'keep my feet on the dry oak leaves and watch the mouth of the burrow for the wind to ease';
const step = said => parsePlan('stay in: ' + said, 5).intents[0];
const mat = { id: 'p24', name: 'a flat mat of crisp oak leaves pressed', place: 'burrow', ...life.homeSpot('bed'), wet: 8 };
const watch = { id: 'o3', name: 'a mechanical pocket watch', where: 'shelf' };
const mind = { pack: [], out: [mat], workshop: { items: [watch] }, events: [] };
const start = () => quiet.quietStep({ ...life.initialState(T, 42), pos: { x: life.HOME.x, z: life.HOME.z }, weather: { kind: 'storm', tempC: -1, windKmh: 25 }, chill: 49, warmTo: 52, needs: { belly: 59, rest: 94, social: 48, curiosity: 100, comfort: 100 } }, mind, T).sim;

test('observed snowy stay stays sheltered rather than turning dry bedding or fetching a watch', () => {
  const i = step(actual);
  assert.equal(i.what, 'watchin');
  const reply = { intents: [i] };
  assert.equal(quiet.handwork(reply, mind).try, undefined);
  assert.equal(trial.meantTry(mind, [i], T), null);
  const r = life.advance({ ...start(), queue: [i], act: null }, T + 60_000);
  const pose = life.pose(r.state, T + 60_000);
  assert.equal(pose.stay, 'watchin');
  assert.equal(pose.mode, 'look');
  assert.match(pose.label, /watching the mouth from inside/);
  assert.ok(life.inHome(pose) && !life.inMouth(pose));
  assert.equal(quiet.quietStep(r.state, mind, T + 60000).m.out[0].wet, 8);
  assert.equal(quiet.quietStep(r.state, mind, T + 60000).m.turnedBed, undefined);
});
test('old queued bed intents are reclassified by their original words', () => {
  const r = life.advance({ ...start(), queue: [{ a: 'stay', what: 'bed', said: actual }], act: null }, T + 60_000);
  assert.equal(life.pose(r.state, T + 60_000).stay, 'watchin');
});
test('passive warmth, rest, actual bedding care, and explicit doorway visits remain distinct', () => {
  for (const said of ['stay put and let my feet warm', 'warming my feet on the oak leaves', 'keep my feet on the leaves']) assert.equal(step(said).what, 'warmfeet', said);
  for (const said of ['rest on the mat', 'lie down on the oak leaves', 'curl up on my bed']) assert.equal(step(said).what, 'lie', said);
  for (const said of ['turn over the flat mat of crisp oak leaves', 'air out the bedding', 'fluff the mat', 'dry the leaves']) assert.equal(step(said).what, 'bed', said);
  assert.equal(step('watch the rain from the door').what, 'door');
  assert.equal(step('sit on the mat and listen to the storm').what, 'watchin');
  assert.equal(step('sit on the dry leaves').what, 'sit');
  const r = life.advance({ ...start(), queue: [step('turn over the flat mat of crisp oak leaves')], act: null }, T + 60000);
  assert.equal(life.pose(r.state, T + 60000).stay, 'bed');
  const damp = { ...mind, out: [{ ...mat, wet: 65 }] };
  assert.ok(quiet.quietStep(r.state, damp, T + 60000).m.out[0].wet < 65);
});
test('winding a real watch and real handwork still apply', () => {
  const r = quiet.handwork({ intents: [step('wind the pocket watch')] }, mind);
  assert.deepEqual(r.try.ids, ['o3']);
  const cord = { ...mind, pack: [{ id: 'p4', name: 'a crossed stick lashing' }] };
  assert.deepEqual(quiet.handwork({ intents: [step('mend the crossed stick lashing')] }, cord).try.ids, ['p4']);
});
