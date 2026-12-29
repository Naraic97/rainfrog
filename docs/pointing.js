// Pointing at things, and whom the view follows. A tap on a body, a building or something he made opens its card; the view goes to a body that is tapped, and back again.
// The frog cannot change this file.
import * as THREE from 'three';
import { plantAt } from './plantspots.js?v=20261221zzzzzzzzzzzzt';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import * as life from './life.js?v=20261221zzzzzzzzzzzzt';
// the buildings and places that can be pointed at: where, how far out the thing stands, how big, how high
const PLACE_HIT = { cafe: [0, 3.2, 1.0], shallows: [0, 1.3, 0.3], log: [0, 1.2, 0.3], berrybush: [0, 1.2, 0.7], workshop: [2.1, 1.9, 1.0], radio: [0.9, 0.9, 0.6], shrine: [0.9, 1.1, 0.9], mailbox: [0.9, 0.7, 0.8], burrow: [0, 1.1, 0.3], puddle: [0, 1.1, 0.1], pond: [0, 2.8, 0], hill: [0, 1.8, 0.3], bugpatch: [0, 1.0, 0.2], mirror: [0, 0.6, 0.4] };
const OPEN = new Set(['shallows', 'log', 'pond', 'hill', 'puddle', 'bugpatch'].map((id) => `place:${id}`));
const say = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
// bodies(): [[who, group]], things(): what he has made, now(): the time
// small(): what is lying about, and his pictures: { id, x, y, z, r }
// shelf(ray): the bookcase and the books in it (bookcase.js)
// plants(): what grows, and where (plantspots.js)
export function makePointing({ canvas, camera, bodies, things, small, plants, now, shelf }) {
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), V = new THREE.Vector3(), W = new THREE.Vector3(); let hover = null, down = null, focus = 'frog', into = null;
  const back = document.createElement('button'); back.id = 'backto'; back.style.cssText = 'position:fixed;display:none;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom));z-index:2;padding:7px 16px;border-radius:999px;border:1px solid #8f9ac4;background:rgba(38,44,72,.88);color:#eef0e6;font:14px Georgia,serif;cursor:pointer'; back.textContent = 'back to Mizzle'; back.addEventListener('click', () => follow('frog')); document.body.append(back);
  const css = document.createElement('style'); css.textContent = 'body:has(#sheet[style*="block"]) #backto { visibility: hidden; }'; document.head.append(css); let up = 0;
  function follow(who) { focus = who; back.style.display = who === 'frog' ? 'none' : 'block'; }
  function spot() {
    let best = null; const see = (x, y, z, r, who) => { V.set(x, y, z); const d = ray.ray.distanceToPoint(V); if (d < r && (!best || d < best.d)) best = { d, t: ray.ray.origin.distanceTo(V), who }; };
    for (const c of things()) if (c && Number.isFinite(c.x) && Number.isFinite(c.z) && now() >= (c.at || 0)) see(c.x, heightAt(c.x, c.z) + 0.3, c.z, life.BIG_KINDS && life.BIG_KINDS.includes(c.kind) ? 1.0 : 0.5, `thing:${c.id}`);
    // a small thing is what is meant when the tap lands on it, even with something big behind it
    { let b = null; for (const o of (small ? small() : [])) { V.set(o.x, o.y, o.z); const d = ray.ray.distanceToPoint(V), r = o.r || 0.45; if (d < r && (!b || d / r < b.k)) b = { k: d / r, d, t: ray.ray.origin.distanceTo(V), who: o.id }; } if (b && (!best || b.t < best.t + 0.6)) return b; }
    if (best) return best;
    for (const [id, [out, r, h]] of Object.entries(PLACE_HIT)) { const P = life.PLACES[id]; if (!P) continue; const rr = Math.hypot(P.x, P.z) || 1, x = P.x + (P.x / rr) * out, z = P.z + (P.z / rr) * out; see(x, heightAt(x, z) + h, z, r, `place:${id}`); if (best && best.who === `place:${id}`) best.r = r; }
    // a plant is meant before the open ground it grows in, and before a building it stands in front of
    const p = plants ? plantAt(ray.ray, plants(), V, W) : null; return p && (!best || OPEN.has(best.who) || p.t < best.t - best.r) ? { ...p, plant: true } : best;
  }
  function pick(ev) {
    const r = canvas.getBoundingClientRect(); ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera);
    // whatever is nearest along the pointer wins, so a body standing behind a building does not steal the building's popup
    const hits = bodies().filter(([, g]) => g).map(([who, g]) => { const h = ray.intersectObject(g, true); return h.length ? { who, d: h[0].distance } : null; }).filter(Boolean), B = shelf && shelf(ray); if (B) hits.push(B); hits.sort((a, b) => a.d - b.d); const s = spot();
    return hits.length && (!s || s.plant || hits[0].d - 0.6 < s.t) ? hits[0].who : s ? s.who : null;
  }
  canvas.addEventListener('pointermove', (ev) => { if (ev.buttons) return; const who = pick(ev); canvas.style.cursor = who ? 'pointer' : ''; if (who !== hover || who) say('rf-hover', who ? { who, x: ev.clientX, y: ev.clientY } : null); hover = who; });
  canvas.addEventListener('pointerleave', () => { hover = null; say('rf-hover', null); });
  canvas.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY }; });
  canvas.addEventListener('pointerup', (ev) => { if (!down || Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) return; const who = pick(ev); if (who && !/^(place|thing|item|art|plant|pad):/.test(who)) follow(who); say('rf-pick', who ? { who } : { empty: true }); });
  window.addEventListener('rf-follow', (e) => follow(e.detail)); window.addEventListener('rf-look', (e) => { into = e.detail; });
  // the body the view is on, or null for the frog. Somebody who has gone home is let go
  // on a phone the card covers the middle, so whoever is looked at is shown in the space above it
  function lift(dt) { const sh = document.getElementById('sheet'), want = sh && sh.style.display === 'block' && canvas.clientWidth < 900 ? 0.32 : 0; up += (want - up) * Math.min(1, dt * 5); const w = canvas.clientWidth, h = canvas.clientHeight; if (up > 0.004) camera.setViewOffset(w, h, 0, h * up, w, h); else if (camera.view && camera.view.enabled) camera.clearViewOffset(); }
  return { lift, get focus() { return focus; }, get into() { return into; }, body() { if (focus === 'frog') return null; const b = bodies().find(([who, g]) => who === focus && g && g.visible); if (!b) { follow('frog'); return null; } return b[1]; } };
}
