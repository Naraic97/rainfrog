// Render-only weatherproof timber box. Local +z is the approach/front.
// A hinged flag shows the Worker's confirmed unread-letter count.
export function makePostbox(THREE) {
  const group = new THREE.Group(); group.name = 'mailbox';
  const wood = [0x9a7047, 0xa2794e, 0x8e6341, 0xb0895d].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.94 }));
  const dark = new THREE.MeshStandardMaterial({ color: 0x523c2c, roughness: .92 });
  const edge = new THREE.MeshStandardMaterial({ color: 0x705238, roughness: .91 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb18a51, roughness: .58, metalness: .25 });
  const green = new THREE.MeshStandardMaterial({ color: 0x4e6350, roughness: .88 });
  const roof = [0x62765b, 0x566a53, 0x718064, 0x536650].map(color => new THREE.MeshStandardMaterial({ color, roughness: .92 }));
  const cream = new THREE.MeshStandardMaterial({ color: 0xf1dfb5, roughness: .9 });
  const flagColor = new THREE.MeshStandardMaterial({ color: 0xb35037, roughness: .82 });
  function mesh(parent, geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  const box = (p,w,h,d,mat,x,y,z) => mesh(p,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  const peg = (p,x,y,z) => { const m = mesh(p,new THREE.CylinderGeometry(.017,.017,.023,9),copper,x,y,z); m.rotation.x = Math.PI/2; return m; };
  // Split timber post, a little angled support, and a stone foot.
  box(group,.16,.93,.16,wood[2],0,.46,0);
  box(group,.035,.8,.035,wood[0],-.061,.48,.066);
  const foot = mesh(group,new THREE.CylinderGeometry(.135,.19,.13,7),edge,0,.04,0); foot.rotation.y = .3;
  const support = box(group,.085,.39,.085,dark,0,.75,.16); support.rotation.x = -.66;
  box(group,.57,.075,.42,dark,0,.88,0);
  // Body and individual timber planks, with a dark recessed letter slot and framed front door.
  box(group,.61,.39,.46,dark,0,1.10,0);
  for(let i=0;i<4;i++) {
    const y=.955+i*.096;
    box(group,.61,.087,.024,wood[i],0,y,-.238);
    for(const side of [-1,1]) box(group,.025,.087,.46,wood[(i+(side>0?1:0))%4],side*.315,y,0);
  }
  box(group,.58,.31,.038,green,0,1.06,.246);
  for(const x of [-.292,.292]) box(group,.038,.39,.047,edge,x,1.10,.245);
  box(group,.61,.037,.054,edge,0,.907,.25);
  box(group,.61,.035,.055,edge,0,1.29,.25);
  box(group,.36,.073,.024,dark,0,1.184,.274);
  box(group,.40,.023,.058,copper,0,1.233,.272);
  // Small envelope emblem made from real geometry, not a texture or floating label.
  box(group,.17,.105,.018,cream,0,1.027,.277);
  for (const side of [-1,1]) {
    const mark = box(group,.096,.009,.009,edge,side*.04,1.042,.29);
    mark.rotation.z = side*.47;
  }
  for(const x of [-.23,.23]) { peg(group,x,.95,.279); peg(group,x,1.263,.279); }
  // Overhanging pitched shingle roof keeps the paper dry.
  for(const side of [-1,1]) {
    const slope = side*.34;
    const under = box(group,.384,.06,.60,edge,side*.18,1.35,0); under.rotation.z = -slope;
    for(let i=0;i<4;i++) {
      const z=(i-1.5)*.149;
      const tile=box(group,.385,.035,.151,roof[(i+(side>0?1:0))%4],side*.184,1.386,z);
      tile.rotation.z=-slope;
    }
  }
  box(group,.075,.056,.63,green,0,1.455,0);
  // The flag is attached to the side. Down it lies close to the body; raised it
  // sticks just above the roof. No letter props are invented or placed on the ground.
  const pivot = new THREE.Group(); pivot.position.set(.355,1.09,-.025); group.add(pivot);
  box(pivot,.038,.39,.038,copper,0,.195,0);
  box(pivot,.05,.145,.205,flagColor,0,.36,.082);
  const pin = mesh(group,new THREE.CylinderGeometry(.043,.043,.035,12),copper,.351,1.09,-.025); pin.rotation.z=Math.PI/2;
  let target=Math.PI/2; pivot.rotation.x=target;
  return { group, flag: pivot, setUnread(n) { target = n > 0 ? 0 : Math.PI/2; },
    update(dt) { pivot.rotation.x += (target-pivot.rotation.x)*Math.min(1,Math.max(0,dt)*7); } };
}
