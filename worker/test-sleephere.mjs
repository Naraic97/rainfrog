// "Sleep here", said in his own burrow, is sleep in the burrow. Out in the open it is a camp, as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as mind from '../engine/mind.mjs';
const T = Date.UTC(2026, 11, 29, 16, 0), base = (p) => ({ ...life.initialState(T, 1337), t: T, pos: p, act: null, needs: { belly: 80, rest: 50, social: 80, curiosity: 60, comfort: 80 }, chill: 70, weather: { kind: 'overcast', tempC: 6, windKmh: 5 }, queue: mind.parsePlan('sleep here', 3).intents });
const at = (s) => { const n = life.advance(s, T + 60_000).state; return { n, p: life.pose(n, T + 60_000) }; };
test('sleep here, at home', () => { const { n, p } = at(base({ x: life.HOME.x, z: life.HOME.z })); assert.ok(p.sleeping); assert.match(p.label, /burrow/); assert.ok(!p.away); assert.equal(n.camp, undefined); assert.equal(n.act.place, 'burrow'); });
test('a sleep at home that was begun as one in the open is told as what it is', () => { const H = { x: life.HOME.x, z: life.HOME.z }, s = { ...base(H), queue: [], camp: { ...H, at: T, until: T + 9e6 }, act: { kind: 'sleep', place: null, segs: [{ k: 'do', use: 'sleep', at: H, start: T - 6e4, end: T + 9e5, doing: 'asleep out in the open' }], start: T - 6e4, end: T + 9e5, intent: { a: 'sleep' } } }, p = life.pose(s, T); assert.match(p.label, /in the burrow/); assert.ok(!p.away); });
test('and out in the open', () => { const { n, p } = at(base(life.clearSpot({ x: -6, z: 14 }))); assert.ok(p.sleeping && p.away); assert.match(p.label, /open/); assert.ok(n.camp); });
