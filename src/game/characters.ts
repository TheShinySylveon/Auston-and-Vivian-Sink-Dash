import * as THREE from 'three';

export interface AustonRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  carryAnchor: THREE.Object3D;
  towelMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh;
}

export interface VivianRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  topKnotPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  mouthMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh;
}

/**
 * High-likeness stylized 3D Auston modeled closely on both source photos:
 * - Relaxed home look (Photo 1): cozy crew-neck black t-shirt, dark charcoal knee shorts,
 *   broad sturdy dad build with fuller chest/belly, bare feet with sculpted toes
 * - Facial likeness (Photo 2): painted warm skin & cheek-blush face texture, high rounded
 *   forehead with soft wispy crown strands, fluffy wavy shoulder-flaring medium-dark brown
 *   side/back hair locks, thick high-arched expressive dark eyebrows, bright brown eyes with
 *   eyelids & catchlights, soft rounded nose with nostrils, wide joyful laughing grin (upper
 *   teeth + tongue), full thick dark-brown jawline & chin beard with curved mustache leaving
 *   upper cheeks clean, AND iconic hollow black stretched ear gauges!
 */
export function createAustonModel(
  contactShadowTex: THREE.Texture,
  faceTex?: THREE.Texture
): AustonRig {
  const root = new THREE.Group();
  root.name = 'Auston';

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c3a1,
    roughness: 0.72,
    metalness: 0.0,
  });
  const headSkinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: faceTex ?? null,
    roughness: 0.68,
    metalness: 0.0,
  });
  if (!faceTex) headSkinMat.color.setHex(0xf1c3a1);

  const blackTeeMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c20,
    roughness: 0.88,
    metalness: 0.02,
  });
  const teeRibMat = new THREE.MeshStandardMaterial({
    color: 0x24272c,
    roughness: 0.92,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: 0x2a2e35,
    roughness: 0.86,
    metalness: 0.02,
  });
  const hairDarkMat = new THREE.MeshStandardMaterial({
    color: 0x452d1d,
    roughness: 0.82,
    metalness: 0.04,
  });
  const hairHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e29,
    roughness: 0.8,
    metalness: 0.04,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0x261810,
    roughness: 0.92,
    metalness: 0.02,
  });
  const gaugeMat = new THREE.MeshStandardMaterial({
    color: 0x101114,
    roughness: 0.18,
    metalness: 0.35,
  });
  const gaugeHoleMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a22,
    roughness: 0.9,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.16 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.15 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x15100d, roughness: 0.08 });
  const mouthInnerMat = new THREE.MeshStandardMaterial({ color: 0x6f232c, roughness: 0.55 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xd96e72, roughness: 0.45 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xfdf9f3, roughness: 0.22 });
  const towelMat = new THREE.MeshStandardMaterial({ color: 0x4cb5a8, roughness: 0.92 });

  // Ground contact shadow
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, 1.16),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Legs (relaxed knee-length dark athletic shorts + sturdy calves + bare feet from Photo 1)
  const makeLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.64, 0);

    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.128, 0.32, 14), shortsMat);
    shortLeg.position.y = -0.14;
    shortLeg.castShadow = true;
    legGroup.add(shortLeg);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 10), skinMat);
    knee.position.y = -0.3;
    legGroup.add(knee);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.072, 0.34, 12), skinMat);
    calf.position.y = -0.45;
    calf.castShadow = true;
    legGroup.add(calf);

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.13, 6, 10), skinMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.25, 1, 0.72);
    foot.position.set(0, -0.60, 0.055);
    foot.castShadow = true;
    legGroup.add(foot);

    return legGroup;
  };

  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  bodyPivot.add(leftLeg, rightLeg);

  // Shorts pelvis
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.275, 0.25, 16), shortsMat);
  hips.position.y = 0.67;
  hips.scale.set(1.06, 1, 0.94);
  hips.castShadow = true;
  bodyPivot.add(hips);

  // Broad cozy dad torso in relaxed black t-shirt (natural organic silhouette!)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.31, 0.62, 18), blackTeeMat);
  torso.position.y = 1.04;
  torso.scale.set(1.12, 1, 0.92);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Subtle natural dad chest/belly fullness under the relaxed tee
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 14), blackTeeMat);
  belly.position.set(0, 0.93, 0.07);
  belly.scale.set(1.08, 0.85, 0.92);
  belly.castShadow = true;
  bodyPivot.add(belly);

  // Rounded broad shoulders
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 14), blackTeeMat);
  shoulders.position.y = 1.24;
  shoulders.scale.set(1.22, 0.5, 0.9);
  shoulders.castShadow = true;
  bodyPivot.add(shoulders);

  // Crewneck collar rib
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 8, 18), teeRibMat);
  collar.rotation.x = Math.PI / 2 + 0.12;
  collar.position.set(0, 1.37, 0.02);
  bodyPivot.add(collar);

  // Kitchen dish towel draped over right shoulder
  const towelMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 0.17), towelMat);
  towelMesh.position.set(0.27, 1.23, 0.13);
  towelMesh.rotation.z = -0.15;
  towelMesh.castShadow = true;
  bodyPivot.add(towelMesh);

  // Arms with relaxed black sleeves + muscular dad forearms + thumbs
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.41, 1.26, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.124, 0.114, 0.26, 14), blackTeeMat);
    sleeve.position.y = -0.1;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.082, 0.14, 12), skinMat);
    upperArm.position.y = -0.25;
    arm.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.068, 0.28, 12), skinMat);
    forearm.position.y = -0.4;
    forearm.castShadow = true;
    arm.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), skinMat);
    hand.scale.set(0.95, 1.05, 0.8);
    hand.position.y = -0.55;
    hand.castShadow = true;
    arm.add(hand);

    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Carry anchor in front of Auston's chest
  const carryAnchor = new THREE.Object3D();
  carryAnchor.position.set(0, 0.94, 0.52);
  bodyPivot.add(carryAnchor);

  // Sturdy neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.14, 0.16, 14), skinMat);
  neck.position.y = 1.42;
  bodyPivot.add(neck);

  // ================= AUSTON HEAD (HIGH LIKENESS TO PHOTO 2) =================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0.02);
  bodyPivot.add(headGroup);

  // Main cranium with UV-mapped warm face texture (rotated -PI/2 so U=0.5 faces +Z!)
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.245, 28, 24), headSkinMat);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.scale.set(0.96, 1.14, 0.98);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Soft sculpted cheekbones so his smile lifts his cheeks warmly like Photo 2!
  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), skinMat);
    cheek.position.set(side * 0.125, -0.025, 0.165);
    cheek.scale.set(1.0, 0.82, 0.72);
    headGroup.add(cheek);
  }

  // Sculpted Ears + Iconic Hollow Black Stretched Ear Gauges (Photo 2!)
  for (const side of [-1, 1] as const) {
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), skinMat);
    earOuter.position.set(side * 0.232, -0.005, -0.015);
    earOuter.scale.set(0.52, 1.05, 0.78);
    headGroup.add(earOuter);

    // Stretched lobe ring holding the tunnel gauge
    const lobe = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.014, 8, 16), skinMat);
    lobe.position.set(side * 0.238, -0.055, 0.0);
    lobe.rotation.y = Math.PI / 2;
    headGroup.add(lobe);

    // Glossy black tunnel gauge rim
    const gaugeRim = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.011, 10, 18), gaugeMat);
    gaugeRim.position.set(side * 0.244, -0.055, 0.004);
    gaugeRim.rotation.y = Math.PI / 2;
    headGroup.add(gaugeRim);

    // Dark tunnel center depth
    const gaugeCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 12), gaugeHoleMat);
    gaugeCenter.position.set(side * 0.242, -0.055, 0.004);
    gaugeCenter.rotation.z = Math.PI / 2;
    headGroup.add(gaugeCenter);
  }

  // Sculpted friendly dad nose (bridge + soft rounded tip + nostril wings)
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.045, 6, 8), skinMat);
  noseBridge.position.set(0, 0.018, 0.228);
  noseBridge.rotation.x = -0.22;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), skinMat);
  noseTip.position.set(0, -0.018, 0.245);
  noseTip.scale.set(1.08, 0.85, 0.92);
  headGroup.add(noseTip);

  for (const side of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skinMat);
    wing.position.set(side * 0.032, -0.028, 0.228);
    headGroup.add(wing);
  }

  // Expressive Eyes with curved upper eyelids, brown iris, pupil & glossy catchlight!
  for (const side of [-1, 1] as const) {
    const ex = side * 0.082;
    const ey = 0.056;

    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), eyeWhiteMat);
    eyeWhite.position.set(ex, ey, 0.205);
    eyeWhite.scale.set(1.08, 1.0, 0.65);
    headGroup.add(eyeWhite);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), irisMat);
    iris.position.set(ex, ey, 0.226);
    iris.scale.set(1, 1, 0.55);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), pupilMat);
    pupil.position.set(ex, ey, 0.236);
    pupil.scale.set(1, 1, 0.45);
    headGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), eyeWhiteMat);
    glint.position.set(ex - 0.008, ey + 0.009, 0.243);
    headGroup.add(glint);

    // Subtle upper eyelid crease
    const lid = new THREE.Mesh(
      new THREE.TorusGeometry(0.04, 0.009, 6, 12, Math.PI),
      skinMat
    );
    lid.position.set(ex, ey + 0.006, 0.222);
    lid.rotation.z = side * -0.08;
    headGroup.add(lid);
  }

  // Thick, expressive, arched dark eyebrows (raised cheerfully like Photo 2!)
  const browGeo = new THREE.CapsuleGeometry(0.015, 0.075, 5, 10);
  browGeo.rotateZ(Math.PI / 2);

  const leftBrow = new THREE.Mesh(browGeo, beardMat);
  leftBrow.position.set(-0.084, 0.126, 0.222);
  leftBrow.rotation.z = 0.16;
  headGroup.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, beardMat);
  rightBrow.position.set(0.084, 0.126, 0.222);
  rightBrow.rotation.z = -0.16;
  headGroup.add(rightBrow);

  // Joyful wide open laugh/grin from Photo 2!
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mouthInnerMat);
  mouthCavity.position.set(0, -0.102, 0.195);
  mouthCavity.scale.set(1.35, 0.72, 0.55);
  headGroup.add(mouthCavity);

  const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.026, 0.03), teethMat);
  upperTeeth.position.set(0, -0.086, 0.222);
  headGroup.add(upperTeeth);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), tongueMat);
  tongue.position.set(0, -0.122, 0.214);
  tongue.scale.set(1.2, 0.55, 0.6);
  headGroup.add(tongue);

  // Iconic Full Dark-Brown Chin & Jawline Beard + Curved Mustache (Photo 2!)
  // Sculpted lower jaw beard horseshoe (leaves upper cheeks clear & rosy!)
  const chinBeardMain = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), beardMat);
  chinBeardMain.position.set(0, -0.175, 0.065);
  chinBeardMain.scale.set(1.12, 0.88, 0.92);
  chinBeardMain.castShadow = true;
  headGroup.add(chinBeardMain);

  const beardTip = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), beardMat);
  beardTip.position.set(0, -0.255, 0.095);
  beardTip.scale.set(1.06, 0.76, 0.82);
  beardTip.castShadow = true;
  headGroup.add(beardTip);

  // Fluffy jawline beard tufts curving cleanly up to the sideburns
  const jawTufts: [number, number, number, number][] = [
    [-0.145, -0.155, 0.105, 0.075],
    [0.145, -0.155, 0.105, 0.075],
    [-0.195, -0.095, 0.065, 0.07],
    [0.195, -0.095, 0.065, 0.07],
    [-0.205, -0.03, 0.03, 0.058],
    [0.205, -0.03, 0.03, 0.058],
    [-0.085, -0.215, 0.145, 0.068],
    [0.085, -0.215, 0.145, 0.068],
    [0, -0.185, 0.175, 0.062], // soul patch / under-lip beard
  ];
  for (const [bx, by, bz, br] of jawTufts) {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(br, 10, 10), beardMat);
    tuft.position.set(bx, by, bz);
    headGroup.add(tuft);
  }

  // Expressive curving mustache connecting down into the beard
  const stacheLeft = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.072, 6, 10), beardMat);
  stacheLeft.position.set(-0.048, -0.058, 0.228);
  stacheLeft.rotation.z = 1.24;
  stacheLeft.rotation.y = -0.22;
  headGroup.add(stacheLeft);

  const stacheRight = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.072, 6, 10), beardMat);
  stacheRight.position.set(0.048, -0.058, 0.228);
  stacheRight.rotation.z = -1.24;
  stacheRight.rotation.y = 0.22;
  headGroup.add(stacheRight);

  // Fluffy Wavy Medium-Dark Brown Hair (flaring outward on sides & back, wispy high-forehead crown!)
  const sideAndBackWaves: [number, number, number, number, number, boolean][] = [
    // Left side flaring wavy locks (matching Photo 2!)
    [-0.24, 0.09, -0.03, 0.115, 0.1, false],
    [-0.275, 0.02, -0.05, 0.105, 0.35, true],
    [-0.26, -0.06, -0.08, 0.095, 0.5, false],
    [-0.22, 0.17, -0.07, 0.108, -0.2, true],
    [-0.15, 0.23, -0.1, 0.102, -0.35, false],
    // Right side flaring wavy locks
    [0.24, 0.09, -0.03, 0.115, -0.1, false],
    [0.275, 0.02, -0.05, 0.105, -0.35, true],
    [0.26, -0.06, -0.08, 0.095, -0.5, false],
    [0.22, 0.17, -0.07, 0.108, 0.2, true],
    [0.15, 0.23, -0.1, 0.102, 0.35, false],
    // Back wavy mane volume
    [0, 0.22, -0.17, 0.14, 0, false],
    [-0.12, 0.12, -0.21, 0.132, 0.2, true],
    [0.12, 0.12, -0.21, 0.132, -0.2, true],
    [0, 0.02, -0.23, 0.135, 0, false],
    [-0.14, -0.05, -0.18, 0.115, 0.3, false],
    [0.14, -0.05, -0.18, 0.115, -0.3, false],
    [0, -0.09, -0.21, 0.11, 0, true],
  ];
  for (const [hx, hy, hz, hr, tilt, isHi] of sideAndBackWaves) {
    const lock = new THREE.Mesh(
      new THREE.SphereGeometry(hr, 12, 10),
      isHi ? hairHighlightMat : hairDarkMat
    );
    lock.position.set(hx, hy, hz);
    lock.scale.set(1.08, 0.88, 1.12);
    lock.rotation.z = tilt;
    lock.castShadow = true;
    headGroup.add(lock);
  }

  // Soft wispy stray hair tufts curving gently over the top/crown (authentic to Photo 2's sunlit wisps!)
  const wispOffsets: [number, number, number, number][] = [
    [-0.08, 0.27, -0.03, 0.3],
    [0.0, 0.285, -0.05, 0.0],
    [0.08, 0.27, -0.03, -0.3],
    [-0.15, 0.24, 0.02, 0.55],
    [0.15, 0.24, 0.02, -0.55],
  ];
  for (const [wx, wy, wz, rz] of wispOffsets) {
    const wisp = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI * 0.85),
      hairHighlightMat
    );
    wisp.position.set(wx, wy, wz);
    wisp.rotation.set(0.25, 0, rz);
    headGroup.add(wisp);
  }

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftBrow,
    rightBrow,
    carryAnchor,
    towelMesh,
    shadowMesh,
  };
}

/**
 * High-likeness stylized 3D Vivian modeled closely on Photo 1:
 * - Adorable plump toddler silhouette with chubby lower cheeks, rosy blush & painted face map
 * - Densely spotted warm oatmeal-tan leopard-print crewneck long-sleeve shirt & dark charcoal
 *   toddler leggings, cute tiny bare feet
 * - Iconic voluminous curly light golden-brown / honey-blonde hair: layered curly ringlets
 *   puffed out around her ears/neck, soft forehead baby curls, AND a big fluffy messy
 *   pineapple top-knot bun perched right on top of her head!
 */
export function createVivianModel(
  leopardTex: THREE.Texture,
  contactShadowTex: THREE.Texture,
  faceTex?: THREE.Texture
): VivianRig {
  const root = new THREE.Group();
  root.name = 'Vivian';

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf7ceb5,
    roughness: 0.68,
    metalness: 0.0,
  });
  const headSkinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: faceTex ?? null,
    roughness: 0.64,
    metalness: 0.0,
  });
  if (!faceTex) headSkinMat.color.setHex(0xf7ceb5);

  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xf4a99d,
    roughness: 0.72,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: leopardTex,
    roughness: 0.86,
    metalness: 0.0,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xbda07c,
    roughness: 0.9,
  });
  const leggingsMat = new THREE.MeshStandardMaterial({
    color: 0x26282e,
    roughness: 0.88,
  });
  // Two-tone honey-blonde / light golden-brown curly toddler hair (matches Photo 1!)
  const hairBaseMat = new THREE.MeshStandardMaterial({
    color: 0x9e7d52,
    roughness: 0.82,
    metalness: 0.02,
  });
  const hairLightMat = new THREE.MeshStandardMaterial({
    color: 0xb99666,
    roughness: 0.8,
    metalness: 0.02,
  });
  const hairTieMat = new THREE.MeshStandardMaterial({
    color: 0xd98fa3,
    roughness: 0.65,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x563f2a, roughness: 0.14 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x16110e, roughness: 0.08 });

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.76),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Cute chubby toddler legs in dark leggings + tiny bare feet (Photo 1!)
  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.29, 0);

    const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.056, 0.23, 14), leggingsMat);
    pant.position.y = -0.11;
    pant.castShadow = true;
    leg.add(pant);

    const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skinMat);
    ankle.position.y = -0.22;
    leg.add(ankle);

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.065, 6, 10), skinMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.2, 1.0, 0.78);
    foot.position.set(0, -0.255, 0.038);
    foot.castShadow = true;
    leg.add(foot);

    return leg;
  };

  const leftLeg = makeLeg(-0.092);
  const rightLeg = makeLeg(0.092);
  bodyPivot.add(leftLeg, rightLeg);

  // Cute padded toddler hips in dark leggings
  const toddlerHips = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), leggingsMat);
  toddlerHips.position.set(0, 0.31, 0);
  toddlerHips.scale.set(1.06, 0.75, 0.96);
  bodyPivot.add(toddlerHips);

  // Plump cozy toddler torso in densely-spotted leopard-print pullover!
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.215, 18, 16), shirtMat);
  torso.position.y = 0.46;
  torso.scale.set(1.04, 1.14, 0.98);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Cute shirt hem & ribbed crewneck collar
  const shirtHem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.215, 0.06, 16), shirtMat);
  shirtHem.position.y = 0.34;
  bodyPivot.add(shirtHem);

  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 16), collarMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.set(0, 0.65, 0.01);
  bodyPivot.add(neckCollar);

  // Chubby long-sleeve leopard-print arms + ribbed cuffs + tiny hands
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.21, 0.57, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.23, 14), shirtMat);
    sleeve.position.y = -0.1;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.032, 12), collarMat);
    cuff.position.y = -0.215;
    arm.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skinMat);
    hand.position.y = -0.255;
    hand.castShadow = true;
    arm.add(hand);

    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // ================= VIVIAN HEAD (HIGH LIKENESS TO PHOTO 1) =================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.81, 0.015);
  bodyPivot.add(headGroup);

  // Plump round toddler head with UV-mapped peaches-and-cream painted face
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.215, 26, 22), headSkinMat);
  head.rotation.y = -Math.PI / 2;
  head.scale.set(1.06, 0.98, 1.02);
  head.castShadow = true;
  headGroup.add(head);

  // Signature super-plump, adorable chubby toddler lower cheeks (Photo 1!)
  for (const side of [-1, 1] as const) {
    const plumpCheek = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), cheekMat);
    plumpCheek.position.set(side * 0.115, -0.062, 0.145);
    plumpCheek.scale.set(1.06, 0.88, 0.72);
    headGroup.add(plumpCheek);
  }

  // Soft toddler chin fullness
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), skinMat);
  chin.position.set(0, -0.13, 0.125);
  chin.scale.set(1.2, 0.72, 0.82);
  headGroup.add(chin);

  // Tiny upturned toddler button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), skinMat);
  nose.position.set(0, -0.018, 0.215);
  nose.scale.set(1.15, 0.85, 0.95);
  headGroup.add(nose);

  // Sweet wide sparkling toddler eyes with iris, dark lashes & double catchlight!
  for (const side of [-1, 1] as const) {
    const ex = side * 0.075;
    const ey = 0.025;

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.043, 14, 12), eyeWhiteMat);
    eye.position.set(ex, ey, 0.182);
    eye.scale.set(1.04, 1.06, 0.62);
    headGroup.add(eye);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), irisMat);
    iris.position.set(ex, ey, 0.198);
    iris.scale.set(1, 1, 0.55);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), pupilMat);
    pupil.position.set(ex, ey, 0.21);
    pupil.scale.set(1, 1, 0.45);
    headGroup.add(pupil);

    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), eyeWhiteMat);
    glint1.position.set(ex - 0.009, ey + 0.012, 0.219);
    headGroup.add(glint1);

    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), eyeWhiteMat);
    glint2.position.set(ex + 0.009, ey - 0.007, 0.218);
    headGroup.add(glint2);

    // Cute subtle upper lash line
    const lash = new THREE.Mesh(
      new THREE.TorusGeometry(0.042, 0.006, 6, 12, Math.PI * 0.85),
      pupilMat
    );
    lash.position.set(ex, ey + 0.006, 0.198);
    lash.rotation.z = side * -0.1;
    headGroup.add(lash);
  }

  // Adorable rosy toddler mouth (giggle/pout animated via mouthMesh.scale.y!)
  const mouthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xd96872, roughness: 0.42 })
  );
  mouthMesh.position.set(0, -0.088, 0.195);
  mouthMesh.scale.set(1.18, 0.82, 0.48);
  headGroup.add(mouthMesh);

  // ================= VOLUMINOUS CURLY HONEY-BLONDE HAIR (PHOTO 1!) =================
  // Big fluffy halo of curly ringlets puffing out around her sides, ears, and back of neck!
  const curlPuffs: [number, number, number, number, boolean][] = [
    // Puffy curly side-halo (wide fluffy curls framing her chubby cheeks like Photo 1!)
    [-0.22, 0.06, -0.02, 0.095, false],
    [-0.245, -0.02, -0.05, 0.098, true],
    [-0.225, -0.1, -0.06, 0.088, false],
    [-0.185, 0.14, -0.02, 0.092, true],
    [-0.16, -0.12, -0.12, 0.092, true],

    [0.22, 0.06, -0.02, 0.095, false],
    [0.245, -0.02, -0.05, 0.098, true],
    [0.225, -0.1, -0.06, 0.088, false],
    [0.185, 0.14, -0.02, 0.092, true],
    [0.16, -0.12, -0.12, 0.092, true],

    // Fluffy curly cloud at the back of her head
    [0, 0.16, -0.14, 0.12, false],
    [-0.12, 0.08, -0.18, 0.115, true],
    [0.12, 0.08, -0.18, 0.115, true],
    [0, -0.02, -0.21, 0.118, false],
    [-0.12, -0.08, -0.18, 0.105, false],
    [0.12, -0.08, -0.18, 0.105, false],
    [0, -0.12, -0.17, 0.095, true],

    // Soft curly hairline & wispy forehead baby curls!
    [-0.11, 0.175, 0.09, 0.072, true],
    [0.11, 0.175, 0.09, 0.072, true],
    [-0.04, 0.19, 0.11, 0.068, false],
    [0.04, 0.19, 0.11, 0.068, true],
    [0, 0.2, 0.04, 0.085, false],
  ];
  for (const [cx, cy, cz, cr, isLight] of curlPuffs) {
    const curl = new THREE.Mesh(
      new THREE.SphereGeometry(cr, 10, 10),
      isLight ? hairLightMat : hairBaseMat
    );
    curl.position.set(cx, cy, cz);
    curl.castShadow = true;
    headGroup.add(curl);
  }

  // Spiral curly ringlet loops sticking out playfully around her ears & temples!
  const ringlets: [number, number, number, number, number][] = [
    [-0.25, 0.01, 0.02, 0.2, 0.6],
    [-0.24, -0.07, 0.01, -0.3, 0.8],
    [0.25, 0.01, 0.02, -0.2, -0.6],
    [0.24, -0.07, 0.01, 0.3, -0.8],
    [-0.12, 0.15, 0.14, 0.4, 0.3],
    [0.12, 0.15, 0.14, 0.4, -0.3],
  ];
  for (const [rx, ry, rz, rotX, rotZ] of ringlets) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.015, 6, 12, Math.PI * 1.4),
      hairLightMat
    );
    loop.position.set(rx, ry, rz);
    loop.rotation.set(rotX, 0, rotZ);
    headGroup.add(loop);
  }

  // Iconic Big Fluffy Messy Pineapple Top-Knot Bun perched high on top-front of head (Photo 1!)
  const topKnotPivot = new THREE.Group();
  topKnotPivot.position.set(0, 0.22, 0.045);
  headGroup.add(topKnotPivot);

  const scrunchie = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.018, 8, 16), hairTieMat);
  scrunchie.rotation.x = Math.PI / 2;
  scrunchie.position.y = 0.014;
  topKnotPivot.add(scrunchie);

  // Layered messy curly puffs & fountain-loops spilling out of the top-knot!
  const bunPuffs: [number, number, number, number, boolean][] = [
    [0, 0.095, 0, 0.092, false],
    [-0.068, 0.105, 0.025, 0.074, true],
    [0.068, 0.108, -0.015, 0.074, true],
    [0.01, 0.155, 0.02, 0.072, false],
    [-0.035, 0.145, -0.035, 0.065, true],
    [0.045, 0.142, 0.035, 0.064, false],
    [0, 0.085, -0.062, 0.068, false],
    [0, 0.092, 0.062, 0.066, true],
  ];
  for (const [bx, by, bz, br, isLight] of bunPuffs) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(br, 10, 10),
      isLight ? hairLightMat : hairBaseMat
    );
    puff.position.set(bx, by, bz);
    puff.castShadow = true;
    topKnotPivot.add(puff);
  }

  // Messy curly loop strands crowning the bun!
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    const strand = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.016, 6, 12, Math.PI * 1.3),
      i % 2 === 0 ? hairLightMat : hairBaseMat
    );
    strand.position.set(Math.cos(ang) * 0.042, 0.125, Math.sin(ang) * 0.042);
    strand.rotation.set(0.45, ang, 0.3);
    topKnotPivot.add(strand);
  }

  return {
    root,
    bodyPivot,
    headGroup,
    topKnotPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    mouthMesh,
    shadowMesh,
  };
}

export interface NarutoRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  bandTailLeft: THREE.Mesh;
  bandTailRight: THREE.Mesh;
  rasenganGroup: THREE.Group;
  rasenganRingA: THREE.Mesh;
  rasenganRingB: THREE.Mesh;
  shadowMesh: THREE.Mesh;
}

/**
 * Composite procedural 3D Naruto Uzumaki:
 * - Signature bright orange & matte-black ninja jacket with tall collar, silver zipper,
 *   Uzumaki red swirl crest on back, orange shinobi pants with white thigh bandage & kunai pouch,
 *   and dark-blue open-toed shinobi sandals
 * - Iconic whiskered grin face map, bright blue eyes, metallic Konoha forehead protector with
 *   etched Hidden Leaf symbol & fluttering navy cloth ribbons, and 15 sculpted golden-blonde hair spikes
 * - Glowing spinning cyan Rasengan chakra sphere mounted in his right hand!
 */
export function createNarutoModel(
  contactShadowTex: THREE.Texture,
  faceTex?: THREE.Texture,
  plateTex?: THREE.Texture,
  swirlTex?: THREE.Texture
): NarutoRig {
  const root = new THREE.Group();
  root.name = 'Naruto';

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf5c599,
    roughness: 0.68,
    metalness: 0.0,
  });
  const headSkinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: faceTex ?? null,
    roughness: 0.65,
    metalness: 0.0,
  });
  if (!faceTex) headSkinMat.color.setHex(0xf5c599);

  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xf46b1a,
    roughness: 0.78,
    metalness: 0.02,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x1c1e24,
    roughness: 0.85,
    metalness: 0.04,
  });
  const navyClothMat = new THREE.MeshStandardMaterial({
    color: 0x1b335c,
    roughness: 0.82,
    metalness: 0.04,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plateTex ?? null,
    roughness: 0.18,
    metalness: 0.9,
  });
  const swirlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: swirlTex ?? null,
    roughness: 0.75,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0xf6c933,
    roughness: 0.68,
    metalness: 0.05,
  });
  const hairHighlightMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    roughness: 0.62,
    metalness: 0.06,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf5f2eb,
    roughness: 0.76,
  });
  const silverZipMat = new THREE.MeshStandardMaterial({
    color: 0xd6dee6,
    roughness: 0.25,
    metalness: 0.88,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14 });
  const blueIrisMat = new THREE.MeshStandardMaterial({
    color: 0x2688e8,
    roughness: 0.12,
    emissive: 0x0b3c70,
    emissiveIntensity: 0.25,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x10141c, roughness: 0.08 });
  const grinMat = new THREE.MeshStandardMaterial({ color: 0xfffaf4, roughness: 0.2 });

  // Ground contact shadow
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 1.02),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.016;
  root.add(shadowMesh);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Legs: orange ninja pants, right-thigh white bandage wrap + kunai pouch, blue shinobi sandals
  const makeLeg = (xOffset: number, hasKunaiPouch: boolean) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.58, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.095, 0.3, 14), orangeMat);
    thigh.position.y = -0.14;
    thigh.castShadow = true;
    leg.add(thigh);

    if (hasKunaiPouch) {
      const bandage = new THREE.Mesh(
        new THREE.CylinderGeometry(0.111, 0.104, 0.11, 14),
        whiteTrimMat
      );
      bandage.position.y = -0.13;
      leg.add(bandage);

      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.125, 0.095), blackMat);
      pouch.position.set(0.11, -0.13, 0.01);
      pouch.castShadow = true;
      leg.add(pouch);
    }

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.068, 0.24, 12), orangeMat);
    shin.position.y = -0.37;
    shin.castShadow = true;
    leg.add(shin);

    // Shinobi sandal cuff + dark-blue boot + open toe skin peek
    const sandalWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.066, 0.12, 12),
      navyClothMat
    );
    sandalWrap.position.y = -0.49;
    leg.add(sandalWrap);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.055, 0.22), navyClothMat);
    sole.position.set(0, -0.555, 0.045);
    sole.castShadow = true;
    leg.add(sole);

    const toes = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
    toes.scale.set(1.15, 0.6, 0.9);
    toes.position.set(0, -0.555, 0.14);
    leg.add(toes);

    return leg;
  };

  const leftLeg = makeLeg(-0.13, false);
  const rightLeg = makeLeg(0.13, true);
  bodyPivot.add(leftLeg, rightLeg);

  // Hips & belt pouch
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.22, 16), orangeMat);
  hips.position.y = 0.62;
  hips.castShadow = true;
  bodyPivot.add(hips);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 16), blackMat);
  belt.position.y = 0.72;
  bodyPivot.add(belt);

  const backPouch = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.08), blackMat);
  backPouch.position.set(0.08, 0.71, -0.22);
  bodyPivot.add(backPouch);

  // Shippuden-style orange lower jacket + black upper chest/shoulders yoke!
  const torsoOrange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.34, 16), orangeMat);
  torsoOrange.position.y = 0.89;
  torsoOrange.scale.set(1.06, 1, 0.88);
  torsoOrange.castShadow = true;
  bodyPivot.add(torsoOrange);

  const torsoBlackTop = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.245, 0.25, 16), blackMat);
  torsoBlackTop.position.y = 1.13;
  torsoBlackTop.scale.set(1.1, 1, 0.9);
  torsoBlackTop.castShadow = true;
  bodyPivot.add(torsoBlackTop);

  // Bright silver center jacket zipper
  const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.56, 0.03), silverZipMat);
  zipper.position.set(0, 0.99, 0.215);
  bodyPivot.add(zipper);

  // Tall iconic popped ninja jacket collar (black outer + orange inner lining)
  const collarOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.175, 0.14, 16, 1, true),
    blackMat
  );
  collarOuter.position.y = 1.29;
  bodyPivot.add(collarOuter);

  const collarRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 18), orangeMat);
  collarRim.rotation.x = Math.PI / 2;
  collarRim.position.y = 1.355;
  bodyPivot.add(collarRim);

  // Iconic red Uzumaki spiral emblem patch on back of jacket!
  const backEmblem = new THREE.Mesh(new THREE.CircleGeometry(0.135, 18), swirlMat);
  backEmblem.position.set(0, 1.03, -0.225);
  backEmblem.rotation.y = Math.PI;
  bodyPivot.add(backEmblem);

  // Arms: black shoulder cap + orange sleeve + black wristband + hand
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.31, 1.18, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), blackMat);
    shoulder.castShadow = true;
    arm.add(shoulder);

    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.08, 0.22, 12), blackMat);
    upperSleeve.position.y = -0.11;
    upperSleeve.castShadow = true;
    arm.add(upperSleeve);

    const lowerSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.068, 0.22, 12),
      orangeMat
    );
    lowerSleeve.position.y = -0.31;
    lowerSleeve.castShadow = true;
    arm.add(lowerSleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.045, 12), blackMat);
    cuff.position.y = -0.43;
    arm.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), skinMat);
    hand.position.y = -0.49;
    hand.castShadow = true;
    arm.add(hand);

    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Glowing Swirling Rasengan Chakra Sphere mounted in Naruto's right hand!
  const rasenganGroup = new THREE.Group();
  rasenganGroup.position.set(0, -0.58, 0.1);
  rasenganGroup.visible = false;
  rightArm.add(rasenganGroup);

  const rasenganCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0xe6fbff })
  );
  rasenganGroup.add(rasenganCore);

  const rasenganGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 16, 14),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  rasenganGroup.add(rasenganGlow);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const rasenganRingA = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 24), ringMat);
  const rasenganRingB = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 8, 24), ringMat);
  rasenganRingB.rotation.x = Math.PI / 2;
  rasenganGroup.add(rasenganRingA, rasenganRingB);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.14, 12), skinMat);
  neck.position.y = 1.34;
  bodyPivot.add(neck);

  // ================= NARUTO HEAD =================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0.01);
  bodyPivot.add(headGroup);

  // Whiskered stylized head sphere (rotated -PI/2 so U=0.5 faces +Z)
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.215, 24, 20), headSkinMat);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.scale.set(0.98, 1.05, 0.98);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), skinMat);
    ear.position.set(side * 0.205, -0.01, -0.01);
    ear.scale.set(0.45, 0.95, 0.72);
    headGroup.add(ear);
  }

  // Sharp anime nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.015, 0.218);
  headGroup.add(nose);

  // Bright Sky-Blue Determined Anime Eyes!
  for (const side of [-1, 1] as const) {
    const ex = side * 0.074;
    const ey = 0.028;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), eyeWhiteMat);
    sclera.position.set(ex, ey, 0.184);
    sclera.scale.set(1.12, 0.92, 0.58);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), blueIrisMat);
    iris.position.set(ex, ey, 0.202);
    iris.scale.set(1, 1, 0.52);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), pupilMat);
    pupil.position.set(ex, ey, 0.212);
    pupil.scale.set(1, 1, 0.45);
    headGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), eyeWhiteMat);
    glint.position.set(ex - 0.008, ey + 0.009, 0.219);
    headGroup.add(glint);
  }

  // Confident wide toothy "Believe it!" ninja grin
  const grin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.03), grinMat);
  grin.position.set(0, -0.088, 0.194);
  headGroup.add(grin);

  // Konoha Forehead Protector (navy cloth band + brushed metallic Leaf plate + fluttering back tails!)
  const headbandCloth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.218, 0.216, 0.082, 24),
    navyClothMat
  );
  headbandCloth.position.set(0, 0.1, 0);
  headGroup.add(headbandCloth);

  const metalPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.072, 0.026),
    plateMat
  );
  metalPlate.position.set(0, 0.1, 0.212);
  headGroup.add(metalPlate);

  // Knot & two fluttering cloth tails at the back of the headband
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), navyClothMat);
  knot.position.set(0, 0.1, -0.225);
  headGroup.add(knot);

  const tailGeo = new THREE.BoxGeometry(0.042, 0.28, 0.014);
  tailGeo.translate(0, -0.14, 0); // pivot from the knot!
  const bandTailLeft = new THREE.Mesh(tailGeo, navyClothMat);
  bandTailLeft.position.set(-0.02, 0.1, -0.23);
  bandTailLeft.rotation.set(0.6, 0, -0.24);
  headGroup.add(bandTailLeft);

  const bandTailRight = new THREE.Mesh(tailGeo, navyClothMat);
  bandTailRight.position.set(0.02, 0.1, -0.23);
  bandTailRight.rotation.set(0.75, 0, 0.28);
  headGroup.add(bandTailRight);

  // Signature Golden-Blonde Spiky Hair (15 dynamic angled spikes above & framing the headband!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat
  );
  hairCap.position.set(0, 0.075, -0.01);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // [x, y, z, radius, height, rotX, rotZ, isHighlight]
  const spikes: [number, number, number, number, number, number, number, boolean][] = [
    // Front forehead crown spikes bursting upward & outward
    [0, 0.28, 0.08, 0.068, 0.23, 0.22, 0, true],
    [-0.09, 0.26, 0.07, 0.064, 0.22, 0.18, 0.45, false],
    [0.09, 0.26, 0.07, 0.064, 0.22, 0.18, -0.45, false],
    // Side spikes flaring above the headband
    [-0.18, 0.2, 0.02, 0.06, 0.2, 0.05, 0.95, true],
    [0.18, 0.2, 0.02, 0.06, 0.2, 0.05, -0.95, true],
    [-0.2, 0.11, 0.06, 0.044, 0.16, 0.25, 1.38, false], // temple cheek-framing spike
    [0.2, 0.11, 0.06, 0.044, 0.16, 0.25, -1.38, false],
    // Top-center & back crown spikes
    [-0.05, 0.3, -0.04, 0.072, 0.24, -0.25, 0.22, true],
    [0.05, 0.3, -0.04, 0.072, 0.24, -0.25, -0.22, false],
    [-0.16, 0.24, -0.09, 0.066, 0.22, -0.45, 0.72, false],
    [0.16, 0.24, -0.09, 0.066, 0.22, -0.45, -0.72, true],
    [0, 0.24, -0.17, 0.074, 0.23, -0.82, 0, true],
    [-0.13, 0.15, -0.19, 0.062, 0.2, -1.05, 0.45, false],
    [0.13, 0.15, -0.19, 0.062, 0.2, -1.05, -0.45, false],
    [0, 0.06, -0.2, 0.058, 0.18, -1.35, 0, false],
  ];

  for (const [sx, sy, sz, sr, sh, rx, rz, isHi] of spikes) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(sr, sh, 6),
      isHi ? hairHighlightMat : hairMat
    );
    spike.position.set(sx, sy, sz);
    spike.rotation.set(rx, 0, rz);
    spike.castShadow = true;
    headGroup.add(spike);
  }

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    bandTailLeft,
    bandTailRight,
    rasenganGroup,
    rasenganRingA,
    rasenganRingB,
    shadowMesh,
  };
}

