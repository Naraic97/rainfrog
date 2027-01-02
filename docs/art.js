// His pictures. A picture is only data: a list of marks (lines, filled shapes, dots) and the colours he had to hand. This file draws them,
// rough and grainy like charcoal, clay and juice on earth or stone. Used by the island, his home and the Art tab.
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Math.max(-5, Math.min(105, Number(v))) : d);
export const SURFACES = { earth: ['#8a6b4f', '#7a5d43'], stone: ['#a3a197', '#8f8d83'], clay: ['#b98262', '#a87253'], dryclay: ['#cfae92', '#c09d80'], bark: ['#8b6b4c', '#75583d'], hide: ['#d6bd95', '#c7ab80'], paper: ['#e9dfb4', '#d8cb96'], wood: ['#b08a5a', '#9c774a'], leaf: ['#7f9a56', '#6c8746'], ground: ['#8b7a56', '#7b6b4a'] };
// what may be drawn: anything else in the data is dropped
export function cleanMarks(list, maxMarks = 90, colours = 1) {
  const out = []; let pts = 0;
  for (const m of Array.isArray(list) ? list : []) {
    if (out.length >= maxMarks || pts > 1600) break;
    const c = Math.max(0, Math.min(colours - 1, Math.floor(Number(m && m.c) || 0))), w = Math.max(0.6, Math.min(9, Number(m && m.w) || 2));
    if (m && m.t === 'dot') { out.push({ t: 'dot', x: num(m.x), y: num(m.y), r: Math.max(0.5, Math.min(14, Number(m.r) || 1.5)), c }); pts += 1; continue; }
    const p = (Array.isArray(m && m.p) ? m.p : []).filter((q) => Array.isArray(q) && q.length >= 2).slice(0, 60).map((q) => [Math.round(num(q[0]) * 10) / 10, Math.round(num(q[1]) * 10) / 10]);
    if (p.length < 2) continue;
    out.push({ t: m.t === 'fill' && p.length > 2 ? 'fill' : 'line', p, w, c }); pts += p.length;
  }
  return out;
}
// Only new pictures use this preparation step. Saved pictures are kept exactly
// as they were made. Closed ovals are easier for a model to specify accurately
// than twenty handwritten points; they become ordinary, imperfect pen strokes.
export function prepareDrawing(list, max=90, colours=1, scratch=false) {
  const expanded = (Array.isArray(list) ? list : []).slice(0,max).flatMap(m => {
    if (!m || typeof m !== 'object') return [];
    if (m.t !== 'ellipse') return [scratch && m.t==='fill' ? {...m,t:'line'} : m];
    const {x,y,rx,ry}=m;
    if (![x,y,rx,ry].every(Number.isFinite) || rx<=0 || ry<=0 || rx>100 || ry>100) return [];
    const a=Number.isFinite(m.angle)?m.angle*Math.PI/180:0, p=[];
    for(let k=0;k<=32;k++){const b=k*Math.PI/16,u=rx*Math.cos(b),v=ry*Math.sin(b);p.push([x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)]);}
    return [{t:m.fill===true&&!scratch?'fill':'line',p,w:m.w,c:m.c}];
  });
  const marks=cleanMarks(expanded,max,colours);
  if(!marks.length)return marks;
  // Fit the actual drawing inside the surface, including thick strokes and
  // dots. Preserve proportions and the artist's relative arrangement.
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const m of marks)for(const [x,y] of m.t==='dot'?[[m.x,m.y]]:m.p){const r=m.t==='dot'?m.r:(m.w||2)*.65;x0=Math.min(x0,x-r);y0=Math.min(y0,y-r);x1=Math.max(x1,x+r);y1=Math.max(y1,y+r);}
  const scale=Math.min(1,88/Math.max(1,x1-x0),88/Math.max(1,y1-y0));
  const tx=Math.min(94-x1*scale,Math.max(6-x0*scale,50-(x0+x1)*scale/2)),ty=Math.min(94-y1*scale,Math.max(6-y0*scale,50-(y0+y1)*scale/2));
  if(x0>=6&&y0>=6&&x1<=94&&y1<=94)return marks;
  return marks.map(m=>m.t==='dot'?{...m,x:m.x*scale+tx,y:m.y*scale+ty,r:m.r*scale}:{...m,w:m.w*scale,p:m.p.map(([x,y])=>[x*scale+tx,y*scale+ty])});
}
function dice(seed) { let s = seed % 2147483646 + 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const hash = (t) => { let h = 7; for (const c of String(t)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h; };
function path(x, p, k, kx, ky, close, j) { // a hand-drawn line through the points
  const q = p.map(([a, b]) => [a * kx + j(), b * ky + j()]);
  x.beginPath(); x.moveTo(q[0][0], q[0][1]);
  if (q.length === 2) x.lineTo(q[1][0], q[1][1]); else { for (let i = 1; i < q.length - 1; i++) if (close && (p[i][0] < 1 || p[i][0] > 99 || p[i][1] < 1 || p[i][1] > 99)) x.lineTo(q[i][0], q[i][1]); else x.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); const l = q.at(-1); x.lineTo(l[0], l[1]); }
  if (close) x.closePath();
}
// draw a picture onto a canvas. `bare` leaves the surface out (it is drawn straight onto a wall or the ground).
export function paint(canvas, art, bare = false) {
  const W = canvas.width, H = canvas.height, x = canvas.getContext('2d'), rnd = dice(hash(art.id)), kx = W / 100, ky = H / 100, u = Math.min(W, H) / 100;
  x.clearRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
  const base = SURFACES[art.surface] || SURFACES.earth;
  if (!bare) {
    x.fillStyle = base[0]; x.fillRect(0, 0, W, H);
    const grainy = art.surface === 'bark' || art.surface === 'wood';
    for (let i = 0; i < 26; i++) { const r = u * (14 + rnd() * 30), px = rnd() * W, py = rnd() * H, gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, rnd() > 0.5 ? base[1] : base[0]); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 0.5; x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2); }
    for (let i = 0; i < 2600; i++) { const v = rnd(); x.globalAlpha = 0.05 + rnd() * 0.13; x.fillStyle = v > 0.6 ? '#2a2018' : v > 0.3 ? base[1] : '#fff6e4'; const r = u * (0.15 + rnd() * rnd() * 0.9); x.fillRect(rnd() * W, rnd() * H, r * (grainy ? 0.5 : 1.3), r * (grainy ? 12 : 1)); }
    for (let i = 0; i < 5; i++) { let px = rnd() * W, py = rnd() * H, an = rnd() * 6.3; x.globalAlpha = 0.16; x.strokeStyle = '#2a2018'; x.lineWidth = u * 0.3; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { an += (rnd() - 0.5) * 1.1; px += Math.cos(an) * u * 4; py += Math.sin(an) * u * 4; x.lineTo(px, py); } x.stroke(); }
  }
  const cols = art.colours && art.colours.length ? art.colours : ['#2e2a27'], fade = 1 - Math.max(0, Math.min(1, art.fade || 0)) * 0.85;
  for (const m of cleanMarks(art.marks, 200, cols.length)) {
    const col = cols[m.c] || cols[0], scratch = art.scratch;
    x.strokeStyle = x.fillStyle = col;
    if (m.t === 'dot') { for (let k = 0; k < 3; k++) { x.globalAlpha = 0.4 * fade; x.beginPath(); x.ellipse(m.x * kx + (rnd() - 0.5) * u * 0.6, m.y * ky + (rnd() - 0.5) * u * 0.6, m.r * u * (0.85 + rnd() * 0.25), m.r * u * (0.85 + rnd() * 0.25), rnd() * 3, 0, 6.3); x.fill(); } continue; }
    if (m.t === 'fill') { // rubbed on: a thin stain with rough strokes over it
      x.save(); path(x, m.p, 0, kx, ky, true, () => (rnd() - 0.5) * u * 0.5); x.globalAlpha = 0.42 * fade; x.fill(); x.clip();
      const xs = m.p.map((q) => q[0] * kx), ys = m.p.map((q) => q[1] * ky), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), lean = (rnd() - 0.5) * 0.7, gap = u * 1.7;
      for (let yy = y0 - Math.abs(lean) * (x1 - x0); yy < y1 + Math.abs(lean) * (x1 - x0); yy += gap * (0.6 + rnd() * 0.8)) { x.globalAlpha = (0.12 + rnd() * 0.3) * fade; x.lineWidth = u * (0.8 + rnd() * 1.6); x.beginPath(); x.moveTo(x0 + rnd() * u * 3, yy); x.quadraticCurveTo((x0 + x1) / 2, yy + lean * (x1 - x0) * 0.5 + (rnd() - 0.5) * u * 3, x1 - rnd() * u * 3, yy + lean * (x1 - x0)); x.stroke(); }
      x.restore(); continue;
    }
    if (scratch) { x.globalAlpha = 0.55 * fade; x.lineWidth = m.w * u * 0.7; path(x, m.p, 0, kx, ky, false, () => (rnd() - 0.5) * u * 0.3); x.stroke(); x.strokeStyle = 'rgba(255,240,215,.6)'; x.globalAlpha = 0.5 * fade; x.lineWidth = m.w * u * 0.22; x.save(); x.translate(u * 0.45, u * 0.45); path(x, m.p, 0, kx, ky, false, () => 0); x.stroke(); x.restore(); continue; }
    for (let k = 0; k < 4; k++) { x.globalAlpha = (0.24 + rnd() * 0.16) * fade; x.lineWidth = m.w * u * (0.35 + rnd() * 0.6); path(x, m.p, 0, kx, ky, false, () => (rnd() - 0.5) * u * (0.5 + m.w * 0.22)); x.stroke(); }
  }
  if (bare) { // the edges of a picture on a wall or the ground are ragged, not a cut rectangle
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
    for (let i = 0; i < 520; i++) { const side = i % 4, along = rnd(), deep = rnd() * rnd() * 7 * u, r = u * (0.6 + rnd() * 2.4); x.globalAlpha = 0.35 + rnd() * 0.5; x.beginPath(); x.arc(side < 2 ? along * W : side === 2 ? deep : W - deep, side === 0 ? deep : side === 1 ? H - deep : along * H, r, 0, 6.3); x.fill(); }
  }
  // grain: the roughness of what is underneath shows through
  x.globalCompositeOperation = bare ? 'destination-out' : 'source-over'; x.fillStyle = bare ? '#000' : base[0];
  for (let i = 0; i < 900; i++) { x.globalAlpha = 0.12 + rnd() * 0.3; const r = u * (0.12 + rnd() * 0.42); x.fillRect(rnd() * W, rnd() * H, r, r); }
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  return canvas;
}
export const artSig = (a) => `${a.id}|${(a.marks || []).length}|${Math.round((a.fade || 0) * 8)}`;
export function artTexture(THREE, art, bare, w = 384, h = 288) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(paint(c, art, bare)); if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// a thing with a picture on it: a slab of whatever it is, leaning back a little so it can be seen
export function pictureSlab(THREE, art, w = 0.72) {
  const g = new THREE.Group(), h = w * 0.75, base = SURFACES[art.surface] || SURFACES.stone, side = new THREE.MeshStandardMaterial({ color: base[1], roughness: 0.95 }), face = new THREE.MeshStandardMaterial({ map: artTexture(THREE, art, false), roughness: 0.95 });
  const thin = art.surface === 'hide' || art.surface === 'leaf' || art.surface === 'paper' ? 0.015 : art.surface === 'bark' ? 0.035 : 0.075;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, thin), [side, side, side, side, face, side]); const lean = 0.62; m.position.y = (h / 2) * Math.cos(lean) + 0.02; m.rotation.x = -lean; g.add(m);
  return g;
}
// a picture straight on a wall or the ground
export function pictureFlat(THREE, art, w) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.75, 16, 12), new THREE.MeshStandardMaterial({ map: artTexture(THREE, art, true, 512, 384), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); return m; }

// the Art tab: everything he has made pictures of, newest first
export function renderArt(view, L, el, ago) {
  const list = ((L && L.art) || []).slice().reverse();
  const d = el('div', 'entry'); d.append(el('h2', '', 'HIS PICTURES'));
  if (!list.length) { d.append(el('p', 'quiet', 'He has not made any pictures yet. If he does, they will be here, drawn the way he drew them.')); view.append(d); return; }
  view.append(d);
  for (const a of list) {
    const e = el('div', 'entry'), c = document.createElement('canvas'); c.width = 640; c.height = 480; c.style.cssText = 'width:100%;max-width:460px;border-radius:6px;display:block;margin:.3em 0'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', a.title || 'a picture');
    try { paint(c, a); } catch (err) { /* leave it blank */ }
    e.append(el('h3', '', a.title || 'Untitled'), c, el('p', 'quiet', `${ago(a.at)}, ${a.where}, ${a.scratch ? 'scratched with' : 'with'} ${(a.with || []).join(' and ') || 'his claws'}.${a.rubbed ? ' He has rubbed it out.' : a.gone ? ' It is gone now.' : a.fade > 0.25 ? ' The rain is taking it.' : ''}`));
    if (a.mine) e.append(el('p', '', `“${a.mine}”`));
    if (a.meaning) e.append(el('p', '', `What it means to him: “${a.meaning}”`));
    view.append(e);
  }
}

