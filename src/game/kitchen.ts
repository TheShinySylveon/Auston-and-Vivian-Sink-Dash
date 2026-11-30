import * as THREE from 'three';
import { RectObstacle } from './types';
import {
  createCountertopTexture,
  createHardwoodFloorTexture,
  createMonitorScreenTexture,
  createPlayRugTexture,
  createSubwayTileTexture,
  createWindowViewTexture,
  loadFamilyPhotoTexture,
} from './textures';

export interface KitchenEnvironment {
  group: THREE.Group;
  obstacles: RectObstacle[];
  sinkCenter: THREE.Vector3;
  sinkStandSpot: THREE.Vector3;
  rugCenter: THREE.Vector3;
  computerSeatSpot: THREE.Vector3;
  computerDeskPos: THREE.Vector3;
  faucetHandle: THREE.Group;
  waterStream: THREE.Mesh;
  basinWater: THREE.Mesh;
  stoolGroup: THREE.Group;
  rugHighlightRing: THREE.Mesh;
  sinkDangerRing: THREE.Mesh;
  computerHighlightRing: THREE.Mesh;
  disposables: { dispose: () => void }[];
}

const BASE_URL = import.meta.env.BASE_URL || './';
export const PHOTO_TOGETHER_URL =
  `${BASE_URL}assets/aistudio/70EA8A44-CFC9-4DCD-8130-F75A12C6B388_4_5005_c_f6d0adec.jpeg`;
export const PHOTO_AUSTON_URL = `${BASE_URL}assets/aistudio/image_ac1353cb.png`;

/**
 * Builds the sunlit family kitchen arena with:
 * - Warm hardwood floor, cream walls, sunlit window & back counter
 * - Gleaming stainless sink, chrome arched gooseneck faucet, dish soap & sponge
 * - Central kitchen island (great Benny-Hill chase loop!)
 * - Stainless fridge with family Polaroids & toddler magnets
 * - Cozy Play Rug safe zone with wooden blocks & Easter-egg Pink Toy VW Beetle!
 * - Movable toddler step-stool ("The Stool of Destiny")
 */
export function buildKitchenEnvironment(
  maxAnisotropy: number,
  contactShadowTex: THREE.Texture
): KitchenEnvironment {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const floorTex = createHardwoodFloorTexture(maxAnisotropy);
  const tileTex = createSubwayTileTexture(maxAnisotropy);
  const counterTex = createCountertopTexture(maxAnisotropy);
  const rugTex = createPlayRugTexture(maxAnisotropy);
  const windowTex = createWindowViewTexture(maxAnisotropy);
  const monitorTex = createMonitorScreenTexture(maxAnisotropy);
  disposables.push(floorTex, tileTex, counterTex, rugTex, windowTex, monitorTex);

  // Shared PBR Materials (varied roughness & metalness across adjacent surfaces)
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.58,
    metalness: 0.04,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf4eee4,
    roughness: 0.9,
    metalness: 0.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
  });
  const cabinetMat = new THREE.MeshStandardMaterial({
    color: 0xebe5da,
    roughness: 0.52,
    metalness: 0.02,
  });
  const islandCabMat = new THREE.MeshStandardMaterial({
    color: 0x627c77, // Warm kitchen sage
    roughness: 0.55,
    metalness: 0.03,
  });
  const counterMat = new THREE.MeshStandardMaterial({
    map: counterTex,
    roughness: 0.24,
    metalness: 0.06,
  });
  const backsplashMat = new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: 0.22,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a853,
    roughness: 0.28,
    metalness: 0.88,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf2,
    roughness: 0.14,
    metalness: 0.95,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd2,
    roughness: 0.3,
    metalness: 0.82,
  });
  const woodShelfMat = new THREE.MeshStandardMaterial({
    color: 0xb68152,
    roughness: 0.65,
  });

  // 1. Floor (11m x 9m)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 9.4), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Extended subtle exterior apron beneath walls so no void shows
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 1.0 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.05;
  group.add(apron);

  // 2. Kitchen Walls (Back + Left + Low wainscoting Right so camera stays open)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 3.8, 0.25), wallMat);
  backWall.position.set(0, 1.9, -4.4);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 9.4), wallMat);
  leftWall.position.set(-5.55, 1.9, 0.18);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Baseboards
  const backBase = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.18, 0.05), trimMat);
  backBase.position.set(0, 0.09, -4.25);
  group.add(backBase);

  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 9.4), trimMat);
  leftBase.position.set(-5.41, 0.09, 0.18);
  group.add(leftBase);

  // Subway tile backsplash along back counter
  const backsplash = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.35, 0.04), backsplashMat);
  backsplash.position.set(0.3, 1.62, -4.24);
  backsplash.receiveShadow = true;
  group.add(backsplash);

  // 3. Sunlit Kitchen Window directly over the sink!
  const windowGroup = new THREE.Group();
  windowGroup.position.set(0, 2.22, -4.22);
  const windowGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 1.5),
    new THREE.MeshBasicMaterial({ map: windowTex })
  );
  windowGlass.position.z = 0.02;
  windowGroup.add(windowGlass);

  // Window frame & mullions
  const frameBars: [number, number, number, number, number][] = [
    [2.75, 0.12, 0.1, 0, 0.78],
    [2.75, 0.14, 0.14, 0, -0.78],
    [0.12, 1.64, 0.1, -1.32, 0],
    [0.12, 1.64, 0.1, 1.32, 0],
    [0.06, 1.5, 0.06, 0, 0],
    [2.56, 0.06, 0.06, 0, 0.05],
  ];
  for (const [w, h, d, fx, fy] of frameBars) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat);
    bar.position.set(fx, fy, 0.04);
    bar.castShadow = true;
    windowGroup.add(bar);
  }
  group.add(windowGroup);

  // 4. Back Counter & THE LEGENDARY KITCHEN SINK!
  const backCounterBase = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.92, 0.95), cabinetMat);
  backCounterBase.position.set(0.35, 0.46, -3.76);
  backCounterBase.castShadow = true;
  backCounterBase.receiveShadow = true;
  group.add(backCounterBase);

  // Cabinet drawer doors & brass handles
  for (let i = -3; i <= 4; i++) {
    const cx = i * 1.02 - 0.15;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.04), cabinetMat);
    door.position.set(cx, 0.46, -3.28);
    group.add(door);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), brassMat);
    handle.position.set(cx + (i % 2 === 0 ? 0.34 : -0.34), 0.56, -3.24);
    group.add(handle);
  }

  // Countertop slabs flanking the sink basin opening (at x = 0)
  const leftCounterTop = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 1.04), counterMat);
  leftCounterTop.position.set(-2.35, 0.96, -3.73);
  leftCounterTop.receiveShadow = true;
  leftCounterTop.castShadow = true;
  group.add(leftCounterTop);

  const rightCounterTop = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.08, 1.04), counterMat);
  rightCounterTop.position.set(2.7, 0.96, -3.73);
  rightCounterTop.receiveShadow = true;
  rightCounterTop.castShadow = true;
  group.add(rightCounterTop);

  const sinkFrontStrip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.18), counterMat);
  sinkFrontStrip.position.set(0, 0.96, -3.3);
  group.add(sinkFrontStrip);

  const sinkBackStrip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.22), counterMat);
  sinkBackStrip.position.set(0, 0.96, -4.14);
  group.add(sinkBackStrip);

  // Stainless steel sink rim & recessed basin
  const sinkCenter = new THREE.Vector3(0, 0.98, -3.72);
  const sinkStandSpot = new THREE.Vector3(0, 0, -2.72);

  const basinBottom = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 0.66), steelMat);
  basinBottom.position.set(0, 0.78, -3.72);
  basinBottom.receiveShadow = true;
  group.add(basinBottom);

  const basinBack = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.22, 0.05), steelMat);
  basinBack.position.set(0, 0.88, -4.04);
  group.add(basinBack);

  const basinLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.66), steelMat);
  basinLeft.position.set(-0.68, 0.88, -3.72);
  group.add(basinLeft);

  const basinRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.66), steelMat);
  basinRight.position.set(0.68, 0.88, -3.72);
  group.add(basinRight);

  // Drain strainer
  const drain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.02, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b4148, metalness: 0.8, roughness: 0.35 })
  );
  drain.position.set(0, 0.815, -3.72);
  group.add(drain);

  // Rising soapy basin water plane (visible when faucet runs)
  const basinWater = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.6),
    new THREE.MeshStandardMaterial({
      color: 0x7dd9ff,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.75,
    })
  );
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.set(0, 0.825, -3.72);
  basinWater.visible = false;
  group.add(basinWater);

  // Tall Arched Chrome Gooseneck Faucet (TubeGeometry!)
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.99, -4.08),
    new THREE.Vector3(0, 1.48, -4.06),
    new THREE.Vector3(0, 1.6, -3.91),
    new THREE.Vector3(0, 1.53, -3.74),
    new THREE.Vector3(0, 1.38, -3.72),
  ]);
  const faucetPipe = new THREE.Mesh(new THREE.TubeGeometry(faucetCurve, 24, 0.032, 12, false), chromeMat);
  faucetPipe.castShadow = true;
  group.add(faucetPipe);

  const faucetBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.08, 16), chromeMat);
  faucetBase.position.set(0, 1.03, -4.08);
  group.add(faucetBase);

  // Interactive Faucet Handle (flips up when running!)
  const faucetHandle = new THREE.Group();
  faucetHandle.position.set(0.14, 1.08, -4.08);
  const handleKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.09, 12), chromeMat);
  handleKnob.rotation.z = Math.PI / 2;
  faucetHandle.add(handleKnob);
  const handleLever = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.16, 10), chromeMat);
  handleLever.position.set(0.05, 0.06, 0);
  handleLever.rotation.z = -0.35;
  faucetHandle.add(handleLever);
  group.add(faucetHandle);

  // Animated water stream shooting down from faucet nozzle
  const waterStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.036, 0.56, 12),
    new THREE.MeshStandardMaterial({
      color: 0x8be2ff,
      emissive: 0x2277aa,
      emissiveIntensity: 0.3,
      roughness: 0.08,
      transparent: true,
      opacity: 0.82,
    })
  );
  waterStream.position.set(0, 1.1, -3.72);
  waterStream.visible = false;
  group.add(waterStream);

  // Dish soap bottle & yellow sponge beside sink
  const soapBottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.068, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0x24b4a5, roughness: 0.25, metalness: 0.05 })
  );
  soapBottle.position.set(-0.92, 1.12, -3.96);
  soapBottle.castShadow = true;
  group.add(soapBottle);

  const soapPump = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 10), trimMat);
  soapPump.position.set(-0.92, 1.27, -3.96);
  group.add(soapPump);

  const sponge = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.045, 0.095),
    new THREE.MeshStandardMaterial({ color: 0xf7d046, roughness: 0.95 })
  );
  sponge.position.set(0.9, 1.02, -3.86);
  sponge.rotation.y = 0.22;
  group.add(sponge);

  // Subtle floor danger ring right in front of sink (shows when Vivian approaches/splashes)
  const sinkDangerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.76, 32),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  sinkDangerRing.rotation.x = -Math.PI / 2;
  sinkDangerRing.position.set(0, 0.025, -2.72);
  group.add(sinkDangerRing);

  // Upper cabinets flanking the window
  for (const cx of [-2.85, 2.95]) {
    const upperCab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 0.52), cabinetMat);
    upperCab.position.set(cx, 2.75, -4.02);
    upperCab.castShadow = true;
    upperCab.receiveShadow = true;
    group.add(upperCab);
  }

  // Warm wooden open shelf on right wall with Easter-egg Pink Toy VW Beetle (from Photo 1!)
  const toyShelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 0.36), woodShelfMat);
  toyShelf.position.set(3.5, 1.9, -4.08);
  toyShelf.castShadow = true;
  group.add(toyShelf);

  const shelfCar = createPinkBeetleToy();
  shelfCar.position.set(3.45, 1.94, -4.06);
  shelfCar.rotation.y = -0.3;
  group.add(shelfCar);

  // 5. Central Kitchen Island (Benny-Hill chase loop!)
  const islandGroup = new THREE.Group();
  islandGroup.position.set(-0.35, 0, 0.32);

  const islandBase = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.9, 1.32), islandCabMat);
  islandBase.position.y = 0.45;
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  islandGroup.add(islandBase);

  const islandTop = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.09, 1.48), counterMat);
  islandTop.position.y = 0.945;
  islandTop.castShadow = true;
  islandTop.receiveShadow = true;
  islandGroup.add(islandTop);

  // Fruit bowl with apples + Auston's coffee mug + Goldfish cracker jar on the island
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.14, 0.11, 18),
    woodShelfMat
  );
  bowl.position.set(-0.62, 1.045, 0.06);
  bowl.castShadow = true;
  islandGroup.add(bowl);

  const appleMat = new THREE.MeshStandardMaterial({ color: 0xda3f3a, roughness: 0.35 });
  const greenAppleMat = new THREE.MeshStandardMaterial({ color: 0x86c440, roughness: 0.35 });
  const appleCoords: [number, number, number, boolean][] = [
    [-0.68, 1.11, 0.04, true],
    [-0.56, 1.11, 0.1, false],
    [-0.61, 1.13, -0.02, true],
  ];
  for (const [ax, ay, az, isRed] of appleCoords) {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), isRed ? appleMat : greenAppleMat);
    a.position.set(ax, ay, az);
    islandGroup.add(a);
  }

  // Snack cracker jar (matches Vivian munching in Photo 1!)
  const snackJar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0xf6b34b, roughness: 0.3, transparent: true, opacity: 0.88 })
  );
  snackJar.position.set(0.75, 1.11, -0.18);
  snackJar.castShadow = true;
  islandGroup.add(snackJar);

  const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.04, 14), woodShelfMat);
  jarLid.position.set(0.75, 1.24, -0.18);
  islandGroup.add(jarLid);

  // Auston's coffee mug
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.056, 0.12, 14),
    new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.32 })
  );
  mug.position.set(0.25, 1.05, 0.24);
  mug.castShadow = true;
  islandGroup.add(mug);

  // Framed photo of Auston on the island corner!
  const counterFrame = createPhotoFrame(PHOTO_AUSTON_URL, maxAnisotropy, 0.28, 0.28);
  counterFrame.position.set(0.98, 1.14, 0.35);
  counterFrame.rotation.y = -0.55;
  counterFrame.rotation.x = -0.15;
  islandGroup.add(counterFrame);

  group.add(islandGroup);

  // 6. Stainless Steel Refrigerator on Left Wall with REAL Family Photos & Magnets!
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(-4.72, 0, -2.05);

  const fridgeBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.38, 1.32), steelMat);
  fridgeBody.position.y = 1.19;
  fridgeBody.castShadow = true;
  fridgeBody.receiveShadow = true;
  fridgeGroup.add(fridgeBody);

  // Fridge handles (facing +X into the kitchen!)
  for (const hz of [-0.08, 0.08]) {
    const fHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.82, 10), chromeMat);
    fHandle.position.set(0.63, 1.56, hz);
    fridgeGroup.add(fHandle);
  }

  // Polaroid family photo of Auston & Vivian magnetized right onto the fridge door!
  const fridgePhoto1 = createPhotoFrame(PHOTO_TOGETHER_URL, maxAnisotropy, 0.44, 0.54);
  fridgePhoto1.position.set(0.605, 1.62, 0.36);
  fridgePhoto1.rotation.y = Math.PI / 2;
  fridgePhoto1.rotation.x = 0.06;
  fridgeGroup.add(fridgePhoto1);

  const fridgePhoto2 = createPhotoFrame(PHOTO_AUSTON_URL, maxAnisotropy, 0.38, 0.38);
  fridgePhoto2.position.set(0.605, 1.14, -0.34);
  fridgePhoto2.rotation.y = Math.PI / 2;
  fridgePhoto2.rotation.x = -0.08;
  fridgeGroup.add(fridgePhoto2);

  // Colorful toddler fridge magnets
  const magnetColors = [0xf43f5e, 0xfbbf24, 0x38bdf8, 0x34d399, 0xa855f7];
  for (let m = 0; m < 5; m++) {
    const mag = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.02, 12),
      new THREE.MeshStandardMaterial({ color: magnetColors[m], roughness: 0.4 })
    );
    mag.rotation.z = Math.PI / 2;
    mag.position.set(0.605, 1.98 - (m % 2) * 0.14, -0.42 + m * 0.2);
    fridgeGroup.add(mag);
  }
  group.add(fridgeGroup);

  // 7. Auston's Cozy Computer Station (Front-Left Bonus Objective Nook!)
  const computerDeskPos = new THREE.Vector3(-4.82, 0.88, 2.38);
  const computerSeatSpot = new THREE.Vector3(-3.92, 0, 2.38);

  const deskGroup = new THREE.Group();
  deskGroup.position.set(-4.82, 0, 2.38);

  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x6f4a2e, roughness: 0.56 });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x242830,
    roughness: 0.38,
    metalness: 0.72,
  });
  const pcCaseMat = new THREE.MeshStandardMaterial({
    color: 0x1d2128,
    roughness: 0.35,
    metalness: 0.45,
  });
  const chairFabricMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.86 });

  // Desk top & metal legs
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 1.62), walnutMat);
  deskTop.position.y = 0.78;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  for (const [lx, lz] of [
    [-0.36, -0.74],
    [0.36, -0.74],
    [-0.36, 0.74],
    [0.36, 0.74],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.76, 0.05), darkMetalMat);
    leg.position.set(lx, 0.38, lz);
    leg.castShadow = true;
    deskGroup.add(leg);
  }

  // Widescreen Monitor facing +X (toward Auston when seated!)
  const monitorStand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.14), darkMetalMat);
  monitorStand.position.set(-0.24, 0.92, 0);
  deskGroup.add(monitorStand);

  const monitorFoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.28), darkMetalMat);
  monitorFoot.position.set(-0.22, 0.82, 0);
  deskGroup.add(monitorFoot);

  const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.54, 0.88), darkMetalMat);
  monitorFrame.position.set(-0.2, 1.18, 0);
  monitorFrame.castShadow = true;
  deskGroup.add(monitorFrame);

  const monitorScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.48),
    new THREE.MeshStandardMaterial({
      map: monitorTex,
      emissive: 0x38bdf8,
      emissiveMap: monitorTex,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    })
  );
  monitorScreen.rotation.y = Math.PI / 2;
  monitorScreen.position.set(-0.17, 1.18, 0);
  deskGroup.add(monitorScreen);

  // Mechanical Keyboard + subtle glowing keycap backlight strip + Mousepad & Mouse
  const deskPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.01, 0.88),
    new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.92 })
  );
  deskPad.position.set(0.14, 0.815, 0.02);
  deskGroup.add(deskPad);

  const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.44), pcCaseMat);
  keyboard.position.set(0.14, 0.83, -0.06);
  keyboard.castShadow = true;
  deskGroup.add(keyboard);

  const keyGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.008, 0.39),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    })
  );
  keyGlow.position.set(0.14, 0.846, -0.06);
  deskGroup.add(keyGlow);

  const mouse = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.04, 6, 8), pcCaseMat);
  mouse.rotation.z = Math.PI / 2;
  mouse.position.set(0.16, 0.832, 0.3);
  deskGroup.add(mouse);

  // Mini PC Tower with subtle cyan accent stripe on right end of desk
  const pcTower = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.2), pcCaseMat);
  pcTower.position.set(-0.08, 1.03, -0.62);
  pcTower.castShadow = true;
  deskGroup.add(pcTower);

  const pcLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.34, 0.024),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
    })
  );
  pcLed.position.set(0.112, 1.03, -0.62);
  deskGroup.add(pcLed);

  // Swivel Desk Chair positioned right in front of the desk (facing -X toward monitor)
  const chairGroup = new THREE.Group();
  chairGroup.position.set(0.88, 0, 0);

  const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 14), darkMetalMat);
  chairBase.position.y = 0.05;
  chairGroup.add(chairBase);

  const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.42, 10), darkMetalMat);
  chairStem.position.y = 0.26;
  chairGroup.add(chairStem);

  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.56), chairFabricMat);
  chairSeat.position.y = 0.48;
  chairSeat.castShadow = true;
  chairGroup.add(chairSeat);

  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.64, 0.52), chairFabricMat);
  chairBack.position.set(0.24, 0.82, 0);
  chairBack.castShadow = true;
  chairGroup.add(chairBack);

  for (const az of [-0.26, 0.26]) {
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.06), darkMetalMat);
    armrest.position.set(0.02, 0.67, az);
    chairGroup.add(armrest);
  }
  deskGroup.add(chairGroup);
  group.add(deskGroup);

  // Subtle floor ring at Auston's Computer Chair (highlights bonus objective!)
  const computerHighlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.7, 32),
    new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  computerHighlightRing.rotation.x = -Math.PI / 2;
  computerHighlightRing.position.set(computerSeatSpot.x, 0.025, computerSeatSpot.z);
  group.add(computerHighlightRing);

  // 8. Toddler Play Rug Safe Zone (Front-Right: drop Vivian here!)
  const rugCenter = new THREE.Vector3(3.15, 0, 2.05);
  const rugMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.03, 2.45),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94 })
  );
  rugMesh.position.set(rugCenter.x, 0.018, rugCenter.z);
  rugMesh.receiveShadow = true;
  group.add(rugMesh);

  // Drop-off guidance ring around play rug (brightens when Auston carries Vivian!)
  const rugHighlightRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.32, 36),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  rugHighlightRing.rotation.x = -Math.PI / 2;
  rugHighlightRing.position.set(rugCenter.x, 0.038, rugCenter.z);
  group.add(rugHighlightRing);

  // Toys on the Play Rug (blocks + another pink toy beetle!)
  const rugBeetle = createPinkBeetleToy();
  rugBeetle.position.set(rugCenter.x + 0.58, 0.035, rugCenter.z - 0.46);
  rugBeetle.rotation.y = -2.2;
  rugBeetle.scale.setScalar(1.15);
  group.add(rugBeetle);

  const blockColors = [0xf26457, 0xf6c244, 0x54a8e8, 0x56c297];
  const blockPos: [number, number, number][] = [
    [rugCenter.x - 0.62, 0.11, rugCenter.z + 0.52],
    [rugCenter.x - 0.42, 0.11, rugCenter.z + 0.62],
    [rugCenter.x - 0.52, 0.27, rugCenter.z + 0.57],
    [rugCenter.x + 0.68, 0.11, rugCenter.z + 0.48],
  ];
  blockPos.forEach(([bx, by, bz], idx) => {
    const blk = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.16, 0.16),
      new THREE.MeshStandardMaterial({ color: blockColors[idx], roughness: 0.6 })
    );
    blk.position.set(bx, by, bz);
    blk.rotation.y = idx * 0.45;
    blk.castShadow = true;
    group.add(blk);
  });

  // 9. Movable Toddler Step-Stool ("The Stool of Destiny")
  const stoolGroup = createStepStool(contactShadowTex);
  stoolGroup.position.set(1.65, 0, -2.05);
  group.add(stoolGroup);

  // Collision boxes (static furniture)
  const obstacles: RectObstacle[] = [
    // Back counter
    { id: 'back_counter', minX: -4.2, maxX: 5.0, minZ: -4.4, maxZ: -3.12 },
    // Kitchen island
    { id: 'island', minX: -1.78, maxX: 1.08, minZ: -0.45, maxZ: 1.1 },
    // Refrigerator
    { id: 'fridge', minX: -5.45, maxX: -4.02, minZ: -2.85, maxZ: -1.32 },
    // Auston's computer desk (chair sits freely in front so Auston can sit!)
    { id: 'computer_desk', minX: -5.45, maxX: -4.34, minZ: 1.52, maxZ: 3.24 },
  ];

  return {
    group,
    obstacles,
    sinkCenter,
    sinkStandSpot,
    rugCenter,
    computerSeatSpot,
    computerDeskPos,
    faucetHandle,
    waterStream,
    basinWater,
    stoolGroup,
    rugHighlightRing,
    sinkDangerRing,
    computerHighlightRing,
    disposables,
  };
}

function createStepStool(contactShadowTex: THREE.Texture): THREE.Group {
  const stool = new THREE.Group();
  stool.name = 'StepStool';

  const birchMat = new THREE.MeshStandardMaterial({ color: 0xe6c391, roughness: 0.62 });
  const mintMat = new THREE.MeshStandardMaterial({ color: 0x5cc4b4, roughness: 0.48 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x3b484a, roughness: 0.92 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.72),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  stool.add(shadow);

  // Side cheeks
  for (const sx of [-0.28, 0.28]) {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.52), mintMat);
    sidePanel.position.set(sx, 0.22, 0);
    sidePanel.castShadow = true;
    sidePanel.receiveShadow = true;
    stool.add(sidePanel);
  }

  // Top step platform
  const topStep = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.3), birchMat);
  topStep.position.set(0, 0.42, -0.1);
  topStep.castShadow = true;
  topStep.receiveShadow = true;
  stool.add(topStep);

  // Lower front step
  const lowStep = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.24), birchMat);
  lowStep.position.set(0, 0.2, 0.14);
  lowStep.castShadow = true;
  lowStep.receiveShadow = true;
  stool.add(lowStep);

  // Non-slip rubber tread strips
  const gripTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.08), gripMat);
  gripTop.position.set(0, 0.452, -0.06);
  stool.add(gripTop);

  const gripLow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.07), gripMat);
  gripLow.position.set(0, 0.23, 0.16);
  stool.add(gripLow);

  return stool;
}

function createPinkBeetleToy(): THREE.Group {
  const car = new THREE.Group();
  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xf4a9bc,
    roughness: 0.25,
    metalness: 0.15,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdff4ff,
    roughness: 0.15,
    metalness: 0.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xf8f8f8, roughness: 0.3 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.2), pinkMat);
  body.position.y = 0.09;
  body.castShadow = true;
  car.add(body);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), pinkMat);
  dome.position.set(-0.01, 0.15, 0);
  dome.scale.set(1.2, 0.85, 0.84);
  dome.castShadow = true;
  car.add(dome);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.175), glassMat);
  windshield.position.set(0.01, 0.165, 0);
  car.add(windshield);

  const wheelCoords: [number, number][] = [
    [-0.11, 0.1],
    [0.11, 0.1],
    [-0.11, -0.1],
    [0.11, -0.1],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.036, 12), tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.052, wz);
    car.add(wheel);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 10), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(wx, 0.052, wz);
    car.add(rim);
  }

  return car;
}

function createPhotoFrame(
  url: string,
  maxAnisotropy: number,
  width: number,
  height: number
): THREE.Group {
  const frameGroup = new THREE.Group();
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.06, height + 0.1, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xfdfcf9, roughness: 0.72 })
  );
  frameGroup.add(backing);

  const photoMat = new THREE.MeshBasicMaterial();
  const initialTex = loadFamilyPhotoTexture(url, maxAnisotropy, (loaded) => {
    photoMat.map = loaded;
    photoMat.needsUpdate = true;
  });
  photoMat.map = initialTex;

  const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), photoMat);
  photoPlane.position.set(0, 0.02, 0.013);
  frameGroup.add(photoPlane);

  return frameGroup;
}
