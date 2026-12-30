// The small stage for looking at something again: its light and its ground, and the window it is shown in. Used for the frog (watch.js) and for Quill (quillwatch.js).
const CSS = '.watchbox{position:fixed;inset:0;margin:auto;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);box-sizing:border-box;padding:12px;border:0;border-radius:14px;background:#fbfcf7;color:#22301f;font:16px/1.45 Georgia,serif;overflow:auto}.watchbox::backdrop{background:rgba(20,28,20,.55)}.watchbox canvas{display:block;width:100%;height:min(52dvh,380px);border-radius:10px;touch-action:pan-y}.watchsaid{min-height:4.4em;margin:10px 2px;text-wrap:pretty}.watchrow{display:grid;grid-template-columns:max-content minmax(0,1fr) max-content;gap:8px;align-items:center}.watchrow button{min-height:44px;padding:0 16px;font:15px Georgia,serif;color:#22301f;background:#eef2e6;border:1px solid #b9c6ae;border-radius:10px;cursor:pointer;white-space:nowrap}.watchrow button:focus-visible{outline:2px solid #2f6b4a;outline-offset:2px}.watchwhen{font-size:13px;color:#5d695e;overflow-wrap:anywhere}@media(max-width:480px){.watchrow{grid-template-columns:1fr 1fr}.watchwhen{grid-row:1;grid-column:1/-1}.watchrow button{width:100%;padding:0 10px}.watchsaid{min-height:3.2em}}';
export function openStage(THREE, shadeR = 1.25) {
  const canvas = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas, antialias: true }); R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); const stage = new THREE.Scene(); stage.background = new THREE.Color(0xdfe9df);
  const hemi = new THREE.HemisphereLight(0xfffbee, 0x8a7a5a, 2.0); stage.add(hemi); const s = new THREE.DirectionalLight(0xfff1d6, 2.4); s.position.set(3, 5, 4); stage.add(s); const b = new THREE.DirectionalLight(0xbfd4ff, 0.7); b.position.set(-3, 2, -3); stage.add(b);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: 0x86a673, roughness: 1 })); floor.rotation.x = -Math.PI / 2; stage.add(floor);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(shadeR, 32), new THREE.MeshBasicMaterial({ color: 0x2f3d2c, transparent: true, opacity: 0.2, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.01; stage.add(shade); return { R, stage, canvas, shade, floor, hemi, sun:s, fill:b };
}
// New experiment scenes carry their recorded weather and setting. An old scene
// without that context uses a neutral stage rather than inventing a grassy past.
export function replayEnvironment(env) {
  if (!env) return {ground:0x999893,sky:0xd8d8d3,light:1,label:'Setting was not recorded'};
  const p=env.place, indoor=env.sheltered, snow=!indoor && (env.falling==='snow'||env.snow>0.08);
  const ground=snow?0xe4e6e8:['burrow','workshop','wood','marsh'].includes(p)?0x876950:p==='cafe'?0xb6a48d:p==='sands'?0xd9c6a0:['blackshore','vents','hollow','ridge','peak'].includes(p)?0x696a6a:['shore','stream','lake'].includes(p)?0x9b9b88:0x86a673;
  const light=Math.min(1,Math.max(0,Number(env.light)||0)), sky=indoor?0xb6a891:light<0.25?0x555b69:env.falling==='snow'||env.falling==='rain'?0x9fa9b0:0xdfe9df;
  return {ground,sky,light,label:[env.label,env.weather,indoor?'sheltered':null].filter(Boolean).join(' · ')};
}
export function applyReplayEnvironment(stage, env) {
  const p=replayEnvironment(env);
  stage.stage.background.setHex(p.sky); stage.floor.material.color.setHex(p.ground);
  stage.hemi.intensity=0.9+p.light*1.1; stage.sun.intensity=0.45+p.light*1.95; stage.fill.intensity=0.7;
  return p;
}
// a finger drawn across it turns the picture
export function turnable(canvas, S) { let from = null; canvas.addEventListener('pointerdown', (e) => { from = e.clientX; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (from !== null) { S.turn -= (e.clientX - from) * 0.01; from = e.clientX; } }); for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event, () => { from = null; }); }
// as large as the window gives it room for
export function fit(R, canvas, cam) { const w = canvas.clientWidth, h = canvas.clientHeight, p = R.getPixelRatio(); if (w && h && (canvas.width !== Math.floor(w * p) || canvas.height !== Math.floor(h * p))) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
// The window. draw(s, dt, t) draws the moment s seconds in and gives the words that belong to it; again() is called each time it begins anew
export function showIn(canvas, { label, when = '', total, draw, again }) {
  const old = document.getElementById('watch'); if (old) old.close(); const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }, back = document.activeElement;
  const box = el('dialog', 'watchbox'), said = el('p', 'watchsaid'), row = el('div', 'watchrow'), more = el('button', 'more', 'Play it again'), shut = el('button', 'more', 'Close'), css = el('style'); box.id = 'watch'; box.setAttribute('aria-label', label); more.type = shut.type = 'button'; said.setAttribute('aria-live', 'polite'); css.textContent = CSS;
  row.append(more, el('span', 'watchwhen', when), shut); box.append(css, canvas, said, row); document.body.append(box); let t0 = performance.now(), last = t0, words = null; again();
  box.addEventListener('close', () => { box.remove(); if (!document.querySelector('dialog.watchbox[open]') && back && back.isConnected) back.focus({ preventScroll: true }); }); shut.addEventListener('click', () => box.close()); box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); more.addEventListener('click', () => { t0 = performance.now(); again(); }); box.showModal();
  const step = (ms) => { if (!canvas.isConnected || !box.open) return; requestAnimationFrame(step); if (ms - last < 24) return; const dt = Math.min(0.1, (ms - last) / 1000), s = Math.min(total, Math.max(0, (ms - t0) / 1000)); last = ms; const w = draw(s, dt, ms / 1000) || ''; if (w !== words) { words = w; said.textContent = w; } };
  requestAnimationFrame(step); return true;
}
