export default function (ctx) {
  const { THREE, scene } = ctx;

  const mat = new THREE.MeshStandardMaterial({
    color: 0x828075,
    roughness: 0.95,
  });

  const geom = new THREE.DodecahedronGeometry(1, 1);

  const stones = [
    { pos: [1.35, 0.1, 0.85], scale: [0.26, 0.16, 0.22], rot: [0.1, 0.5, -0.1] },
    { pos: [1.6, 0.07, 0.7], scale: [0.17, 0.11, 0.15], rot: [-0.2, 0.9, 0.1] },
    { pos: [-1.25, 0.09, 1.05], scale: [0.22, 0.13, 0.19], rot: [0.3, -0.4, 0.2] },
  ];

  for (const s of stones) {
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(...s.pos);
    mesh.scale.set(...s.scale);
    mesh.rotation.set(...s.rot);
    scene.add(mesh);
  }
}
