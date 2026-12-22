// What a mirror shows. The frog cannot change this file.
// The picture in the glass is really drawn, small, from where the glass is, so his own face looks back at him.
export function makeMirror(THREE, renderer, scene) {
  const rt = new THREE.WebGLRenderTarget(256, 256, { samples: 2 }), cam = new THREE.PerspectiveCamera(62, 1, 0.03, 40);
  rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.repeat.x = -1; rt.texture.offset.x = 1; // left stays left, as in a real mirror
  const glass = new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xeef4f5 });
  const at = new THREE.Vector3(), to = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3();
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
  };
}
