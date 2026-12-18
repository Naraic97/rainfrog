export default function (ctx) {
  const { THREE, scene, onFrame } = ctx;

  const group = new THREE.Group();
  group.position.set(1.42, 0, 0.62);

  const mat = new THREE.MeshStandardMaterial({
    color: 0x6e9655,
    roughness: 0.8,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x7da85d,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });

  // Stalk curving slightly upward
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.02, 0.11, 0.01),
    new THREE.Vector3(0.01, 0.22, -0.01),
    new THREE.Vector3(-0.02, 0.3, 0.02),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.014, 8), mat);
  group.add(stem);

  // Two rounded leaves at the tip
  for (const dir of [-1, 1]) {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 8),
      leafMat
    );
    leaf.scale.set(1.3, 0.2, 0.75);
    leaf.position.set(-0.02 + dir * 0.05, 0.3, 0.02);
    leaf.rotation.set(0.2, dir * 0.6, dir * 0.45);
    group.add(leaf);
  }

  scene.add(group);

  onFrame((t) => {
    group.rotation.z = Math.sin(t * 1.7) * 0.035;
    group.rotation.x = Math.cos(t * 1.3) * 0.025;
  });
}
