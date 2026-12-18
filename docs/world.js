import * as THREE from 'three';
import { makeFrog } from './frog.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const sky = new THREE.Color(0xdfe6dc);
scene.background = sky;
scene.fog = new THREE.Fog(sky, 16, 34);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
scene.add(new THREE.HemisphereLight(0xffffff, 0xa9b8a5, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(4, 8, 5);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.CylinderGeometry(7, 7.4, 0.6, 56),
  new THREE.MeshStandardMaterial({ color: 0x9fb592, roughness: 1 }),
);
ground.position.y = -0.3;
scene.add(ground);

const shadow = new THREE.Mesh(
  new THREE.CircleGeometry(1.35, 40),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16 }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.01;
scene.add(shadow);

const frog = makeFrog();
scene.add(frog.group);

const view = { yaw: 0.45, pitch: 0.26, dist: 7.2 };
let touched = false;
let drag = null;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; touched = true; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  view.yaw -= (e.clientX - drag.x) * 0.008;
  view.pitch = clamp(view.pitch + (e.clientY - drag.y) * 0.006, 0.04, 1.25);
  drag = { x: e.clientX, y: e.clientY };
});
const release = () => { drag = null; };
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('wheel', (e) => { view.dist = clamp(view.dist + e.deltaY * 0.006, 4, 14); touched = true; e.preventDefault(); }, { passive: false });

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const frameFns = [];
const ctx = { THREE, scene, camera, renderer, frog: frog.group, onFrame: (fn) => frameFns.push(fn) };

async function loadThings() {
  let list = [];
  try { list = (await (await fetch('things.json')).json()).things || []; } catch (e) { console.error('things.json could not be read', e); }
  for (const p of list) {
    try { await (await import('./' + p)).default(ctx); } catch (e) { console.error('thing failed to load: ' + p, e); }
  }
}
loadThings();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;
  frog.update(t, dt, camera);
  for (let i = frameFns.length - 1; i >= 0; i--) {
    try { frameFns[i](t, dt); } catch (e) { console.error('frame function removed after an error', e); frameFns.splice(i, 1); }
  }
  const aspect = camera.aspect;
  const dist = view.dist * (aspect < 0.9 ? 1.5 : 1);
  const yaw = view.yaw + (touched ? 0 : Math.sin(t * 0.25) * 0.12);
  camera.position.set(
    dist * Math.cos(view.pitch) * Math.sin(yaw),
    1.1 + dist * Math.sin(view.pitch),
    dist * Math.cos(view.pitch) * Math.cos(yaw),
  );
  camera.lookAt(0, 1.0, 0);
  renderer.render(scene, camera);
});
