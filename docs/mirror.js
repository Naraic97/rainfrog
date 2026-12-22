// What a mirror shows, and what it does with the sun. The frog cannot change this file.
// The picture in the glass is really drawn, small, from where the glass is, so his own face looks back at him.
export function makeMirror(THREE, renderer, scene) {
  const rt = new THREE.WebGLRenderTarget(256, 256, { samples: 2 }), cam = new THREE.PerspectiveCamera(62, 1, 0.03, 40);
  rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.repeat.x = -1; rt.texture.offset.x = 1; // left stays left, as in a real mirror
  const glass = new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xeef4f5 });
  const at = new THREE.Vector3(), to = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3();
  // a flat mirror only throws the light somewhere else: a bright patch that jumps about with his hand
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,250,225,.95)'); g.addColorStop(0.7, 'rgba(255,246,205,.7)'); g.addColorStop(1, 'rgba(255,246,205,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  patch.rotation.x = -Math.PI / 2; scene.add(patch);
  let frame = 0;
  return {
    // face: the glass being looked at; hide: what must not be in its own picture
    draw(face, hide) {
      if (!face) return;
      if (face.material !== glass) face.material = glass;
      if (frame++ % 2) return;
      face.updateWorldMatrix(true, false); face.getWorldPosition(at); n.set(0, 0, 1).transformDirection(face.matrixWorld); up.set(0, 1, 0).transformDirection(face.matrixWorld);
      cam.position.copy(at).addScaledVector(n, 0.02); cam.up.copy(up); cam.lookAt(to.copy(at).add(n));
      const was = hide ? hide.visible : true; if (hide) hide.visible = false;
      const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(old);
      if (hide) hide.visible = was;
    },
    sunPatch(on, t, px, pz, heading, groundAt) {
      const o = patch.material; o.opacity += ((on || 0) * 0.5 - o.opacity) * 0.08; patch.visible = o.opacity > 0.02; if (!patch.visible) return;
      const a = heading + 0.9 + Math.sin(t * 0.9) * 0.5, r = 2.6 + Math.sin(t * 1.3) * 0.5, X = px + Math.sin(a) * r, Z = pz + Math.cos(a) * r;
      patch.position.set(X, groundAt(X, Z) + 0.06, Z);
    },
  };
}
