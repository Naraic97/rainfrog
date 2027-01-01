// The HUD must show local air as the frog travels, not the island-wide forecast.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ISLAND_DAY, snowing, peakAir, PEAK_WAY } from '../docs/life.js';

const hud = readFileSync(new URL('../docs/islandhud.js', import.meta.url), 'utf8')
  .replace(/^import .* from .*;\r?\n/, '');
function setup() {
  const nodes = new Map(), listeners = new Map();
  const node = () => ({
    textContent: '', hidden: false, classList: { contains: () => false },
    style: { setProperty() {} }, setAttribute() {}, append() {},
    querySelector() { return null; },
  });
  const getElementById = id => {
    if (!nodes.has(id)) nodes.set(id, node());
    return nodes.get(id);
  };
  // The rings' meter is the only child used by update().
  const createElement = () => {
    const n = node(), meter = node();
    n.querySelector = () => meter;
    return n;
  };
  vm.runInNewContext(hud, {
    ISLAND_DAY, snowing, peakAir,
    window: { addEventListener: (name, fn) => listeners.set(name, fn) },
    document: { getElementById, createElement, addEventListener() {} },
    MutationObserver: class { observe() {} },
    setInterval() {},
  });
  return {
    send(name, detail) { listeners.get(name)({ detail }); },
    readings() { return getElementById('weatherValues').textContent; },
    kind() { return getElementById('readings').textContent; },
  };
}

const atBase = { x: 0, z: 0 };
const mid = PEAK_WAY.reduce((best, p) => Math.abs(p.y - 9.7) < Math.abs(best.y - 9.7) ? p : best);
const summit = PEAK_WAY.at(-1);
const weather = Object.freeze({ kind: 'clear', tempC: 6, windKmh: 24 });
const ui = setup();
const move = p => ui.send('frog-status', { ...p, weather });
assert.equal(ui.readings(), 'Waiting for weather');
move(atBase);
assert.equal(ui.readings(), '6°C · Wind 24 km/h');
move(mid);
assert.equal(ui.readings(), '3°C · Wind 34 km/h');
move(summit);
assert.equal(ui.readings(), '0°C · Wind 43 km/h');
move(atBase);
assert.equal(ui.readings(), '6°C · Wind 24 km/h');
assert.deepEqual(weather, { kind: 'clear', tempC: 6, windKmh: 24 });

const snapshot = setup();
snapshot.send('frog-mind', { sim: { pos: summit }, weather });
assert.equal(snapshot.readings(), '0°C · Wind 43 km/h');
snapshot.send('frog-mind', { sim: { pos: summit }, weather: { kind: 'clear' } });
assert.equal(snapshot.readings(), 'Waiting for weather');
snapshot.send('frog-mind', { sim: { pos: summit }, weather: { kind: 'clear', tempC: 6 } });
assert.equal(snapshot.readings(), '0°C');

ui.send('frog-status', { ...summit, weather: { ...weather, kind: 'storm' } });
assert.equal(ui.kind(), 'Storm'); // precipitation is unchanged, only air readings are local
assert.equal(ui.readings(), '0°C · Wind 43 km/h');
console.log('Local weather HUD: ascent, descent, initial snapshot, missing data and unchanged precipitation passed.');
