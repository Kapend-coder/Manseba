import * as THREE from 'three';
import { ProceduralTextureSet, createReflectiveVestTexture } from './textures3d';

export interface AnimatedActorUserData {
  wheels?: THREE.Object3D[];
  leanPivot?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  spinTarget?: THREE.Object3D;
  sirenBeacon?: THREE.Mesh;
  warningRing?: THREE.Mesh;
}

function addWheel(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  radius: number,
  width: number,
  wheels: THREE.Object3D[]
): void {
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(x, y, z);

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.88,
    metalness: 0.05,
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wheelGroup.add(tire);

  const rimGeo = new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.25,
    metalness: 0.88,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  wheelGroup.add(rim);

  parent.add(wheelGroup);
  wheels.push(wheelGroup);
}

function addContactShadow(
  parent: THREE.Group,
  shadowMap: THREE.Texture,
  width: number,
  depth: number
): void {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.02;
  parent.add(mesh);
}

export function buildMotoWewa3D(
  shadowMap: THREE.Texture,
  isPlayer: boolean,
  riderName = 'WEWA'
): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 1.35, 2.5);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  addWheel(leanPivot, 0, 0.34, -0.78, 0.34, 0.16, wheels);
  addWheel(leanPivot, 0, 0.34, 0.76, 0.34, 0.18, wheels);

  // DRC Blue & Yellow commuter moto livery
  const bikeBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.24,
    metalness: 0.55,
    clearcoat: 0.9,
  });
  const bikeYellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.35,
    clearcoat: 0.85,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.65,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.92,
  });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 1.45), chassisMat);
  frame.position.set(0, 0.56, 0);
  frame.castShadow = true;
  leanPivot.add(frame);

  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.56), bikeBlueMat);
  tank.position.set(0, 0.84, -0.26);
  tank.castShadow = true;
  leanPivot.add(tank);

  // Yellow mudguard & side stripe
  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.42), bikeYellowMat);
  frontFender.position.set(0, 0.64, -0.74);
  leanPivot.add(frontFender);

  const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.46), bikeYellowMat);
  rearFender.position.set(0, 0.74, 0.78);
  leanPivot.add(rearFender);

  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.16, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.05 })
  );
  seat.position.set(0, 0.82, 0.32);
  leanPivot.add(seat);

  // Exhaust pipe
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.05, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.2, 0.36, 0.4);
  leanPivot.add(exhaust);

  // Front fork & handlebars
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 10), chromeMat);
  fork.position.set(0, 0.72, -0.66);
  fork.rotation.x = 0.26;
  leanPivot.add(fork);

  const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.07), chromeMat);
  handlebar.position.set(0, 1.06, -0.56);
  leanPivot.add(handlebar);

  // Headlight & red taillight
  const headLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  headLamp.position.set(0, 0.94, -0.74);
  leanPivot.add(headLamp);

  const tailLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.09, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.3,
    })
  );
  tailLamp.position.set(0, 0.78, 0.88);
  leanPivot.add(tailLamp);

  // Realistic Motard Wewa Rider with High-Vis Reflective Vest + Player Name on Back
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c3824, roughness: 0.68, metalness: 0.02 });
  const vestTexture = createReflectiveVestTexture(isPlayer ? riderName : 'WEWA');
  const vestBackMat = new THREE.MeshStandardMaterial({
    map: vestTexture,
    emissive: 0xd9f99d,
    emissiveMap: vestTexture,
    emissiveIntensity: 0.28,
    roughness: 0.38,
    metalness: 0.22,
  });
  const vestSideMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.2,
    roughness: 0.45,
    metalness: 0.15,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85, metalness: 0.02 });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: isPlayer ? 0x1d4ed8 : 0xdc2626,
    roughness: 0.2,
    metalness: 0.25,
    clearcoat: 1.0,
  });

  // Rider torso (index 4 = +Z back face facing the GTA chase camera!)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.6, 0.28), [
    vestSideMat,
    vestSideMat,
    vestSideMat,
    vestSideMat,
    vestBackMat,
    vestSideMat,
  ]);
  torso.position.set(0, 1.22, 0.14);
  torso.rotation.x = 0.2;
  torso.castShadow = true;
  leanPivot.add(torso);

  // Reflective shoulder trim strips for extra gleam
  const reflStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.06, 0.295),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.82,
    })
  );
  reflStrip.position.set(0, 1.02, 0.19);
  reflStrip.rotation.x = 0.2;
  leanPivot.add(reflStrip);

  // Dark-skinned arms gripping handlebars & blue pants
  [-0.26, 0.26].forEach((sideX) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.54, 8), skinMat);
    arm.position.set(sideX * 1.1, 1.18, -0.22);
    arm.rotation.x = 1.15;
    arm.rotation.z = sideX > 0 ? 0.18 : -0.18;
    leanPivot.add(arm);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.52, 8), pantsMat);
    leg.position.set(sideX * 0.95, 0.68, 0.15);
    leg.rotation.x = -0.35;
    leanPivot.add(leg);
  });

  // Helmet (Blue with Yellow stripe for player, Red for traffic) + dark visor
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 16), helmetMat);
  helmet.position.set(0, 1.65, 0.02);
  helmet.castShadow = true;
  leanPivot.add(helmet);

  const helmetStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.22, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 })
  );
  helmetStripe.position.set(0, 1.72, 0.03);
  leanPivot.add(helmetStripe);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.1, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 })
  );
  visor.position.set(0, 1.63, -0.11);
  leanPivot.add(visor);

  let sirenBeacon: THREE.Mesh | undefined;
  if (isPlayer) {
    sirenBeacon = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      })
    );
    sirenBeacon.rotation.x = -Math.PI / 2;
    sirenBeacon.position.y = 0.06;
    sirenBeacon.visible = false;
    root.add(sirenBeacon);
  }

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon };
  return root;
}

export function buildTaxiOrSedan3D(
  shadowMap: THREE.Texture,
  colorHex: string,
  isTaxi: boolean,
  isPlayer: boolean
): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.25, 4.15);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  const wheelOffsets = [
    [-0.86, 0.34, -1.2],
    [0.86, 0.34, -1.2],
    [-0.86, 0.34, 1.2],
    [0.86, 0.34, 1.2],
  ];
  wheelOffsets.forEach(([x, y, z]) => addWheel(leanPivot, x, y, z, 0.34, 0.24, wheels));

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.25,
    metalness: 0.45,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.72,
    metalness: 0.25,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  });

  // Lower body shell
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.56, 3.76), bodyPaint);
  lowerBody.position.set(0, 0.62, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  leanPivot.add(lowerBody);

  // Bumpers
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 0.24), trimMat);
  bumperF.position.set(0, 0.4, -1.86);
  leanPivot.add(bumperF);

  const bumperR = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 0.24), trimMat);
  bumperR.position.set(0, 0.4, 1.86);
  leanPivot.add(bumperR);

  // Cabin greenhouse — Congo Yellow & Blue livery for taxis!
  const cabinRoofColor = isTaxi ? 0x1d4ed8 : new THREE.Color(colorHex).getHex();
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.48, 1.86),
    new THREE.MeshPhysicalMaterial({
      color: cabinRoofColor,
      roughness: 0.28,
      metalness: 0.3,
      clearcoat: 0.8,
    })
  );
  cabin.position.set(0, 1.12, 0.14);
  cabin.castShadow = true;
  leanPivot.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.42, 0.1), glassMat);
  windshield.position.set(0, 1.08, -0.78);
  windshield.rotation.x = 0.52;
  leanPivot.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.4, 0.1), glassMat);
  rearGlass.position.set(0, 1.08, 1.08);
  rearGlass.rotation.x = -0.5;
  leanPivot.add(rearGlass);

  const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 1.48), glassMat);
  sideWindows.position.set(0, 1.12, 0.14);
  leanPivot.add(sideWindows);

  // DRC Yellow & Blue Stripe + Roof TAXI Sign
  if (isTaxi) {
    const stripeColor =
      colorHex.toUpperCase() === '#1D4ED8' || colorHex.toUpperCase() === '#1E3A8A'
        ? 0xfacc15
        : 0x1d4ed8;
    const sideStripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.79, 0.16, 3.3),
      new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.35 })
    );
    sideStripe.position.set(0, 0.64, 0);
    leanPivot.add(sideStripe);

    const taxiSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.18, 0.26),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.9,
      })
    );
    taxiSign.position.set(0, 1.44, -0.1);
    leanPivot.add(taxiSign);
  }

  // Headlights & Taillights
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.4,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.3,
  });

  [-0.62, 0.62].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headMat);
    hl.position.set(lx, 0.66, -1.89);
    leanPivot.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), tailMat);
    tl.position.set(lx, 0.68, 1.89);
    leanPivot.add(tl);
  });

  let sirenBeacon: THREE.Mesh | undefined;
  if (isPlayer) {
    sirenBeacon = new THREE.Mesh(
      new THREE.RingGeometry(1.35, 1.75, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      })
    );
    sirenBeacon.rotation.x = -Math.PI / 2;
    sirenBeacon.position.y = 0.06;
    sirenBeacon.visible = false;
    root.add(sirenBeacon);
  }

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon };
  return root;
}

export function buildSuv3D(shadowMap: THREE.Texture, isPlayer: boolean): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.55, 4.4);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  [
    [-0.95, 0.42, -1.32],
    [0.95, 0.42, -1.32],
    [-0.95, 0.42, 1.32],
    [0.95, 0.42, 1.32],
  ].forEach(([x, y, z]) => addWheel(leanPivot, x, y, z, 0.42, 0.28, wheels));

  // DRC Blue & Yellow 4x4 livery
  const suvPaint = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.3,
    metalness: 0.55,
    clearcoat: 0.75,
  });
  const yellowAccentMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.35,
    metalness: 0.25,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.72,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    clearcoat: 1.0,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.72, 4.08), suvPaint);
  body.position.set(0, 0.78, 0);
  body.castShadow = true;
  leanPivot.add(body);

  const sideYellowStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.97, 0.16, 3.85),
    yellowAccentMat
  );
  sideYellowStripe.position.set(0, 0.78, 0);
  leanPivot.add(sideYellowStripe);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.64, 2.4), suvPaint);
  cabin.position.set(0, 1.42, 0.25);
  cabin.castShadow = true;
  leanPivot.add(cabin);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.44, 2.15), glassMat);
  glass.position.set(0, 1.4, 0.24);
  leanPivot.add(glass);

  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.36, 0.2), steelMat);
  bullbar.position.set(0, 0.68, -2.08);
  leanPivot.add(bullbar);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 1.65), yellowAccentMat);
  rack.position.set(0, 1.79, 0.28);
  leanPivot.add(rack);

  // Tail lights
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.3,
  });
  [-0.75, 0.75].forEach((lx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.08), tailMat);
    tl.position.set(lx, 0.88, 2.05);
    leanPivot.add(tl);
  });

  let sirenBeacon: THREE.Mesh | undefined;
  if (isPlayer) {
    sirenBeacon = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 1.9, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      })
    );
    sirenBeacon.rotation.x = -Math.PI / 2;
    sirenBeacon.position.y = 0.06;
    sirenBeacon.visible = false;
    root.add(sirenBeacon);
  }

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon };
  return root;
}

export function buildHiace3D(shadowMap: THREE.Texture): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.4, 4.4);

  const wheels: THREE.Object3D[] = [];
  [
    [-0.88, 0.36, -1.25],
    [0.88, 0.36, -1.25],
    [-0.88, 0.36, 1.25],
    [0.88, 0.36, 1.25],
  ].forEach(([x, y, z]) => addWheel(root, x, y, z, 0.36, 0.25, wheels));

  // Authentic yellow-and-blue Congolese Hiace bus livery
  const lowerBlue = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.62, 4.15),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.25 })
  );
  lowerBlue.position.set(0, 0.68, 0);
  lowerBlue.castShadow = true;
  root.add(lowerBlue);

  const upperYellow = new THREE.Mesh(
    new THREE.BoxGeometry(1.82, 0.96, 4.08),
    new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      roughness: 0.3,
      metalness: 0.2,
      clearcoat: 0.65,
    })
  );
  upperYellow.position.set(0, 1.46, 0.02);
  upperYellow.castShadow = true;
  root.add(upperYellow);

  const windows = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.44, 3.35),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.4 })
  );
  windows.position.set(0, 1.48, -0.05);
  root.add(windows);

  // Roof rack + red taillights
  const rack = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.12, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.6 })
  );
  rack.position.set(0, 2.0, 0.25);
  root.add(rack);

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.2,
  });
  [-0.72, 0.72].forEach((lx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), tailMat);
    tl.position.set(lx, 0.85, 2.09);
    root.add(tl);
  });

  (root.userData as AnimatedActorUserData) = { wheels };
  return root;
}

export function buildMiningTruck3D(shadowMap: THREE.Texture): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 3.0, 6.4);

  const wheels: THREE.Object3D[] = [];
  [
    [-1.15, 0.52, -2.05],
    [1.15, 0.52, -2.05],
    [-1.15, 0.52, 0.75],
    [1.15, 0.52, 0.75],
    [-1.15, 0.52, 2.0],
    [1.15, 0.52, 2.0],
  ].forEach(([x, y, z]) => addWheel(root, x, y, z, 0.52, 0.34, wheels));

  const cabMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.45, metalness: 0.35 });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7, metalness: 0.6 });

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.45, 5.7),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
  );
  chassis.position.set(0, 0.7, 0);
  root.add(chassis);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.75, 1.75), cabMat);
  cab.position.set(0, 1.72, -1.85);
  cab.castShadow = true;
  root.add(cab);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.65, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 })
  );
  windshield.position.set(0, 2.0, -2.72);
  root.add(windshield);

  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.45, 3.65), bedMat);
  bed.position.set(0, 1.65, 1.0);
  bed.castShadow = true;
  root.add(bed);

  // Copper/malachite ore load inside truck bed
  const ore = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.15, 1),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 })
  );
  ore.scale.set(1, 0.55, 1.35);
  ore.position.set(0, 2.38, 1.0);
  root.add(ore);

  (root.userData as AnimatedActorUserData) = { wheels };
  return root;
}

export function buildVendor3D(shadowMap: THREE.Texture, variant = 0): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 1.15, 1.15);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c3824, roughness: 0.7 });
  const pagneColors = [0xe11d48, 0x059669, 0xd97706];
  const pagneMat = new THREE.MeshStandardMaterial({
    color: pagneColors[variant % pagneColors.length],
    roughness: 0.85,
  });
  const blouseMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.75 });

  // Animated legs
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.55, 8), skinMat);
  leftLeg.position.set(-0.12, 0.28, 0);
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.55, 8), skinMat);
  rightLeg.position.set(0.12, 0.28, 0);
  root.add(rightLeg);

  // Pagne wrap skirt & blouse
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.65, 12), pagneMat);
  skirt.position.set(0, 0.72, 0);
  skirt.castShadow = true;
  root.add(skirt);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.28), blouseMat);
  torso.position.set(0, 1.24, 0);
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
  head.position.set(0, 1.62, 0);
  root.add(head);

  const headWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.14, 12), pagneMat);
  headWrap.position.set(0, 1.72, 0);
  root.add(headWrap);

  // Large vegetable basin (bassine) balanced on head with tomatoes & greens
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.28, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 })
  );
  basin.position.set(0, 1.9, 0);
  basin.castShadow = true;
  root.add(basin);

  const veggies = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 })
  );
  veggies.scale.set(1.1, 0.55, 1.1);
  veggies.position.set(0, 2.02, 0);
  root.add(veggies);

  const tomatoes = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
  );
  tomatoes.position.set(0.14, 2.09, 0.08);
  root.add(tomatoes);

  (root.userData as AnimatedActorUserData) = { leftLeg, rightLeg };
  return root;
}

export function buildTroublemaker3D(
  shadowMap: THREE.Texture,
  isKolwezi: boolean
): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 1.9, 1.9);

  // Ground warning ring so Kuluna / Biongozis are unmistakably readable in 3D
  const ringMat = new THREE.MeshBasicMaterial({
    color: isKolwezi ? 0xf97316 : 0xef4444,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
  });
  const warningRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.12, 24), ringMat);
  warningRing.rotation.x = -Math.PI / 2;
  warningRing.position.y = 0.05;
  root.add(warningRing);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x4b2c1d, roughness: 0.72 });
  const hoodieMat = new THREE.MeshStandardMaterial({
    color: isKolwezi ? 0x27272a : 0x18181b,
    roughness: 0.88,
  });
  const bandanaMat = new THREE.MeshStandardMaterial({
    color: isKolwezi ? 0xea580c : 0xdc2626,
    emissive: isKolwezi ? 0x9a3412 : 0x7f1d1d,
    emissiveIntensity: 0.4,
    roughness: 0.65,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });

  // Build a pair of street troublemakers (main + accomplice) for gang look
  const offsets = [
    { ox: -0.34, oz: 0.1, scale: 1.0 },
    { ox: 0.38, oz: -0.15, scale: 0.94 },
  ];

  let mainLeftLeg: THREE.Object3D | undefined;
  let mainRightLeg: THREE.Object3D | undefined;

  offsets.forEach((off, idx) => {
    const fig = new THREE.Group();
    fig.position.set(off.ox, 0, off.oz);
    fig.scale.setScalar(off.scale);

    const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.62, 8), pantsMat);
    lLeg.position.set(-0.12, 0.31, 0);
    fig.add(lLeg);

    const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.62, 8), pantsMat);
    rLeg.position.set(0.12, 0.31, 0);
    fig.add(rLeg);

    if (idx === 0) {
      mainLeftLeg = lLeg;
      mainRightLeg = rLeg;
    }

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.28), hoodieMat);
    torso.position.set(0, 0.9, 0);
    torso.castShadow = true;
    fig.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
    head.position.set(0, 1.32, 0);
    fig.add(head);

    const bandana = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12), bandanaMat);
    bandana.position.set(0, 1.38, 0);
    fig.add(bandana);

    // Raised club/bat prop
    const club = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.055, 0.72, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    club.position.set(0.32, 1.18, -0.15);
    club.rotation.z = -0.45;
    club.rotation.x = 0.35;
    fig.add(club);

    root.add(fig);
  });

  (root.userData as AnimatedActorUserData) = {
    leftLeg: mainLeftLeg,
    rightLeg: mainRightLeg,
    warningRing,
  };
  return root;
}

export function buildObstacle3D(kind: 'pothole' | 'roadwork' | 'roundabout'): THREE.Group {
  const root = new THREE.Group();

  if (kind === 'pothole') {
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.08, 14),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 })
    );
    rim.scale.set(1.1, 1, 0.8);
    rim.position.y = 0.03;
    root.add(rim);

    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.6, 0.09, 12),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.98 })
    );
    hole.scale.set(1.05, 1, 0.75);
    hole.position.y = 0.04;
    root.add(hole);
    return root;
  }

  if (kind === 'roadwork') {
    const barrier = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.65, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 })
    );
    barrier.position.set(0, 0.45, 0);
    barrier.castShadow = true;
    root.add(barrier);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 0.22, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    stripe.position.set(0, 0.45, 0);
    root.add(stripe);

    [-0.9, 0.9].forEach((cx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.65, 10),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 })
      );
      cone.position.set(cx, 0.32, -0.45);
      cone.castShadow = true;
      root.add(cone);
    });
    return root;
  }

  // Roundabout island
  const curb = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.85, 0.35, 24),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
  );
  curb.scale.set(0.95, 1, 3.2);
  curb.position.y = 0.17;
  curb.castShadow = true;
  root.add(curb);

  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.5, 0.4, 24),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 })
  );
  grass.scale.set(0.92, 1, 3.0);
  grass.position.y = 0.21;
  root.add(grass);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 2.6, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.3 })
  );
  pillar.position.y = 1.45;
  pillar.castShadow = true;
  root.add(pillar);

  return root;
}

export function buildMedianBlock3D(concreteMap: THREE.Texture): THREE.Group {
  const root = new THREE.Group();

  // Authentic concrete Jersey barrier cross-section (séparateur en bloc ciment)
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, 0);
  shape.lineTo(0.34, 0);
  shape.lineTo(0.34, 0.14);
  shape.lineTo(0.17, 0.34);
  shape.lineTo(0.11, 0.86);
  shape.lineTo(-0.11, 0.86);
  shape.lineTo(-0.17, 0.34);
  shape.lineTo(-0.34, 0.14);
  shape.closePath();

  const blockGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 3.1,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  blockGeo.translate(0, 0, -1.55);

  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteMap,
    color: 0xcbd5e1,
    roughness: 0.9,
    metalness: 0.04,
  });
  const blockMesh = new THREE.Mesh(blockGeo, concreteMat);
  blockMesh.castShadow = true;
  blockMesh.receiveShadow = true;
  root.add(blockMesh);

  // Reflective yellow/black hazard cap on both ends so oncoming motorists see the divider clearly
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });
  const topReflector = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.65), capMat);
  topReflector.position.set(0, 0.88, 0);
  root.add(topReflector);

  // Steel lifting-pin / drain gap notches at base
  const baseCurb = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.06, 3.22),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.95 })
  );
  baseCurb.position.y = 0.03;
  root.add(baseCurb);

  return root;
}

export function buildPickup3D(kind: 'fuel' | 'coin'): THREE.Group {
  const root = new THREE.Group();
  const spinTarget = new THREE.Group();
  root.add(spinTarget);

  if (kind === 'fuel') {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.45,
      roughness: 0.32,
      clearcoat: 0.6,
    });
    const can = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.46), bodyMat);
    can.position.y = 0.72;
    can.castShadow = true;
    spinTarget.add(can);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    cap.position.set(0.18, 1.24, 0);
    spinTarget.add(cap);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 20),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    root.add(ring);
  } else {
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.4,
      roughness: 0.22,
      metalness: 0.88,
    });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 18), coinMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.y = 0.78;
    coin.castShadow = true;
    spinTarget.add(coin);
  }

  (root.userData as AnimatedActorUserData) = { spinTarget };
  return root;
}

export function buildScenery3D(
  kind:
    | 'tree'
    | 'palm'
    | 'shop'
    | 'building'
    | 'vendor_stall'
    | 'kiosk'
    | 'billboard'
    | 'lamp'
    | 'sign'
    | 'mine_hill'
    | 'house',
  side: 'left' | 'right',
  colorHex: string,
  scale: number,
  variant: number,
  textures: ProceduralTextureSet,
  isKolwezi: boolean,
  text?: string
): THREE.Group {
  const root = new THREE.Group();
  const inwardDir = side === 'left' ? 1 : -1;

  if (kind === 'building') {
    const width = 6.4 + (variant % 2) * 1.4;
    const depth = 6.8 + (variant % 3) * 1.2;
    const height = (isKolwezi ? 8.2 : 11.8) * scale + (variant % 3) * 2.8;
    const tex = textures.facadeMaps[variant % textures.facadeMaps.length];

    const bldgMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.8,
      metalness: 0.06,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.88,
    });

    const bldg = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), [
      bldgMat,
      bldgMat,
      roofMat,
      roofMat,
      bldgMat,
      bldgMat,
    ]);
    bldg.position.set(-inwardDir * (width * 0.35), height / 2, 0);
    bldg.castShadow = true;
    bldg.receiveShadow = true;
    root.add(bldg);

    // Ground-floor colonnade / galerie porch canopy + pillars facing the street
    const canopyMat = new THREE.MeshStandardMaterial({
      color: variant % 2 === 0 ? 0x1d4ed8 : 0xb45309,
      roughness: 0.6,
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, depth * 0.96), canopyMat);
    canopy.position.set(inwardDir * (width * 0.14 + 0.7), 3.15, 0);
    canopy.rotation.z = inwardDir * -0.14;
    canopy.castShadow = true;
    root.add(canopy);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
    [-depth * 0.36, 0, depth * 0.36].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 8), pillarMat);
      col.position.set(inwardDir * (width * 0.14 + 1.3), 1.55, pz);
      col.castShadow = true;
      root.add(col);
    });

    // Rooftop blue/black plastic water tank (château d'eau) on steel stand + dish
    const tankStand = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.9, 1.25),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.45 })
    );
    tankStand.position.set(-inwardDir * (width * 0.35), height + 0.45, -0.6);
    root.add(tankStand);

    const waterTank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 1.25, 12),
      new THREE.MeshStandardMaterial({
        color: variant % 2 === 0 ? 0x1d4ed8 : 0x0f172a,
        roughness: 0.4,
        metalness: 0.15,
      })
    );
    waterTank.position.set(-inwardDir * (width * 0.35), height + 1.5, -0.6);
    root.add(waterTank);

    return root;
  }

  if (kind === 'house') {
    // Authentic Congolese Maison de Parcelle: clôture parpaing + portail + barza + toit tôle ondulée
    const fenceMat = new THREE.MeshStandardMaterial({
      map: textures.parpaingMap,
      color: 0xd6d3d1,
      roughness: 0.92,
    });
    const wallColors = [0xe7d3b4, 0xd4a373, 0xcbd5e1, 0xfde68a];
    const houseWallMat = new THREE.MeshStandardMaterial({
      color: wallColors[variant % wallColors.length],
      roughness: 0.86,
    });
    const tinColors = [0x9a3412, 0x94a3b8, 0x1e3a8a, 0x166534];
    const roofMat = new THREE.MeshStandardMaterial({
      map: textures.roofTinMap,
      color: tinColors[variant % tinColors.length],
      roughness: 0.55,
      metalness: 0.48,
    });

    // Main residential house body
    const houseW = 4.6;
    const houseH = 3.1 * scale;
    const houseD = 5.4;
    const houseBody = new THREE.Mesh(new THREE.BoxGeometry(houseW, houseH, houseD), houseWallMat);
    houseBody.position.set(-inwardDir * 2.1, houseH / 2, 0);
    houseBody.castShadow = true;
    houseBody.receiveShadow = true;
    root.add(houseBody);

    // Pitched corrugated tin roof (toit en tôle ondulée)
    const roofPeak = new THREE.Mesh(new THREE.ConeGeometry(3.9, 1.55, 4), roofMat);
    roofPeak.rotation.y = Math.PI / 4;
    roofPeak.scale.set(0.95, 1, 1.15);
    roofPeak.position.set(-inwardDir * 2.1, houseH + 0.72, 0);
    roofPeak.castShadow = true;
    root.add(roofPeak);

    // Front barza / covered veranda facing road
    const barzaRoof = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 3.6), roofMat);
    barzaRoof.position.set(-inwardDir * 0.1, 2.35, 0);
    barzaRoof.rotation.z = inwardDir * -0.18;
    root.add(barzaRoof);

    [-1.4, 1.4].forEach((pz) => {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 2.35, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
      );
      col.position.set(inwardDir * 0.45, 1.17, pz);
      root.add(col);
    });

    // Shuttered windows & wooden front door
    const winMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 });
    [-1.55, 1.55].forEach((wz) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.95), winMat);
      win.position.set(inwardDir * 0.22, 1.65, wz);
      root.add(win);
    });

    // Compound perimeter fence (clôture en bloc ciment) along sidewalk + painted steel gate (portail)
    const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.75, 2.2), fenceMat);
    wallLeft.position.set(inwardDir * 1.15, 0.87, -2.0);
    wallLeft.castShadow = true;
    root.add(wallLeft);

    const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.75, 2.2), fenceMat);
    wallRight.position.set(inwardDir * 1.15, 0.87, 2.0);
    wallRight.castShadow = true;
    root.add(wallRight);

    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.7, 1.85),
      new THREE.MeshStandardMaterial({
        color: variant % 2 === 0 ? 0x1d4ed8 : 0xeab308,
        roughness: 0.45,
        metalness: 0.55,
      })
    );
    gate.position.set(inwardDir * 1.15, 0.85, 0);
    root.add(gate);

    return root;
  }

  if (kind === 'shop') {
    const roofMat = new THREE.MeshStandardMaterial({
      map: textures.roofTinMap,
      color: 0x64748b,
      roughness: 0.55,
      metalness: 0.45,
    });
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 3.9 * scale, 5.2),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex), roughness: 0.82 })
    );
    shop.position.set(-inwardDir * 1.35, 1.95 * scale, 0);
    shop.castShadow = true;
    shop.receiveShadow = true;
    root.add(shop);

    // Sloped corrugated roof overhanging shop
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.16, 5.5), roofMat);
    roof.position.set(-inwardDir * 1.25, 3.95 * scale, 0);
    roof.rotation.z = inwardDir * -0.08;
    root.add(roof);

    // Yellow/Blue front storefront signboard + striped awning
    const signBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.65, 4.7),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 })
    );
    signBand.position.set(inwardDir * 0.96, 3.15 * scale, 0);
    root.add(signBand);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.14, 4.8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 })
    );
    awning.position.set(inwardDir * 1.55, 2.38, 0);
    awning.rotation.z = inwardDir * -0.25;
    awning.castShadow = true;
    root.add(awning);

    // Beverage crates / cooler outside shop
    const cooler = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.95, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
    );
    cooler.position.set(inwardDir * 1.35, 0.48, -1.6);
    root.add(cooler);

    return root;
  }

  if (kind === 'kiosk') {
    // Iconic Congolese Mobile Money / Transfert Street Cabine (Yellow/Blue or Red/White)
    const isYellowBlue = variant % 2 === 0;
    const baseColor = isYellowBlue ? 0xfacc15 : 0xdc2626;
    const trimColor = isYellowBlue ? 0x1d4ed8 : 0xf8fafc;

    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 2.25, 1.55),
      new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.5 })
    );
    booth.position.y = 1.12;
    booth.castShadow = true;
    root.add(booth);

    const band = new THREE.Mesh(
      new THREE.BoxGeometry(1.39, 0.42, 1.59),
      new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.45 })
    );
    band.position.y = 1.85;
    root.add(band);

    const windowOpening = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.72, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 })
    );
    windowOpening.position.set(inwardDir * 0.66, 1.25, 0);
    root.add(windowOpening);

    const roofCap = new THREE.Mesh(
      new THREE.ConeGeometry(1.25, 0.45, 4),
      new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.6 })
    );
    roofCap.rotation.y = Math.PI / 4;
    roofCap.position.y = 2.46;
    root.add(roofCap);

    return root;
  }

  if (kind === 'vendor_stall') {
    // Detailed Étalage: wooden plank table + colorful bassines + tomatoes/greens/bananas + makala sacks + parasol
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 2.35), woodMat);
    tableTop.position.y = 0.76;
    tableTop.castShadow = true;
    root.add(tableTop);

    [
      [-0.55, -0.95],
      [0.55, -0.95],
      [-0.55, 0.95],
      [0.55, 0.95],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.1), woodMat);
      leg.position.set(lx, 0.37, lz);
      root.add(leg);
    });

    // 3 plastic basins (bassines) on table with tomatoes, greens & plantains
    const produceSpecs = [
      { z: -0.72, basin: 0x2563eb, item: 0xdc2626 }, // Tomatoes
      { z: 0.0, basin: 0xeab308, item: 0x16a34a }, // Sombe / légumes
      { z: 0.72, basin: 0xdc2626, item: 0xfacc15 }, // Plantains / bananes
    ];
    produceSpecs.forEach((p) => {
      const basin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.26, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: p.basin, roughness: 0.45 })
      );
      basin.position.set(0, 0.89, p.z);
      root.add(basin);

      const pile = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshStandardMaterial({ color: p.item, roughness: 0.8 })
      );
      pile.scale.set(1.0, 0.55, 1.0);
      pile.position.set(0, 0.98, p.z);
      root.add(pile);
    });

    // Charcoal sacks (sacs de makala) + yellow oil jerrycans beside the stall
    const sackMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.95 });
    const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.62, 10), sackMat);
    sack.position.set(inwardDir * 0.4, 0.31, -1.38);
    sack.castShadow = true;
    root.add(sack);

    const jerrycan = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.42, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    jerrycan.position.set(inwardDir * 0.35, 0.21, 1.32);
    root.add(jerrycan);

    // Market parasol
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.45, 8),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7 })
    );
    pole.position.y = 1.22;
    root.add(pole);

    const umbrella = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 0.58, 8),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex), roughness: 0.7 })
    );
    umbrella.position.y = 2.48;
    umbrella.castShadow = true;
    root.add(umbrella);
    return root;
  }

  if (kind === 'billboard') {
    // Tall Steel Roadside Panneau Publicitaire with top lights & realistic printed ad canvas
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.75,
      roughness: 0.38,
    });
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 6.2, 10), steelMat);
    pylon.position.set(-inwardDir * 0.35, 3.1, 0);
    pylon.castShadow = true;
    root.add(pylon);

    const boardGroup = new THREE.Group();
    boardGroup.position.set(-inwardDir * 0.2, 6.6, 0);
    boardGroup.rotation.y = inwardDir * -0.42;
    root.add(boardGroup);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(5.15, 2.75, 0.22), steelMat);
    backing.castShadow = true;
    boardGroup.add(backing);

    const adTex = textures.billboardMaps[variant % textures.billboardMaps.length];
    const adMat = new THREE.MeshStandardMaterial({
      map: adTex,
      roughness: 0.4,
      emissive: 0xffffff,
      emissiveMap: adTex,
      emissiveIntensity: 0.18,
    });
    const adFace = new THREE.Mesh(new THREE.PlaneGeometry(4.95, 2.55), adMat);
    adFace.position.set(0, 0, 0.125);
    boardGroup.add(adFace);

    // Top spotlight arms
    [-1.4, 1.4].forEach((lx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.7), steelMat);
      arm.position.set(lx, 1.44, 0.35);
      boardGroup.add(arm);
    });

    return root;
  }

  if (kind === 'palm') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.32, 5.2 * scale, 8),
      new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.95 })
    );
    trunk.position.y = 2.6 * scale;
    trunk.castShadow = true;
    root.add(trunk);

    const frondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
    for (let i = 0; i < 5; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 5), frondMat);
      const angle = (i / 5) * Math.PI * 2;
      frond.position.set(Math.cos(angle) * 0.9, 5.1 * scale, Math.sin(angle) * 0.9);
      frond.rotation.z = Math.cos(angle) * 1.15;
      frond.rotation.x = Math.sin(angle) * 1.15;
      frond.castShadow = true;
      root.add(frond);
    }
    return root;
  }

  if (kind === 'tree') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.32, 2.6 * scale, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c3824, roughness: 0.95 })
    );
    trunk.position.y = 1.3 * scale;
    trunk.castShadow = true;
    root.add(trunk);

    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.7 * scale, 1),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex), roughness: 0.88 })
    );
    crown.scale.set(1.2, 0.78, 1.2);
    crown.position.y = 3.2 * scale;
    crown.castShadow = true;
    root.add(crown);
    return root;
  }

  if (kind === 'mine_hill') {
    // Copper-rich Katanga terril / mining slag hill + headframe accent
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(5.8 * scale, 6.2 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.95 })
    );
    hill.position.set(-inwardDir * 3.5, 3.0 * scale, 0);
    hill.castShadow = true;
    root.add(hill);

    if (variant % 2 === 0) {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 8.5, 1.1),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.7 })
      );
      tower.position.set(-inwardDir * 3.5, 4.25, 0);
      root.add(tower);
    }
    return root;
  }

  if (kind === 'lamp') {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.8, 8), poleMat);
    pole.position.y = 2.4;
    root.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), poleMat);
    arm.position.set(inwardDir * 0.55, 4.75, 0);
    root.add(arm);

    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.1, 0.18),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.2,
      })
    );
    bulb.position.set(inwardDir * 1.0, 4.66, 0);
    root.add(bulb);
    return root;
  }

  // Readable Green Avenue & Direction Sign (Pancarte)
  const postMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.35 });
  [-0.7, 0.7].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 3.25, 8), postMat);
    post.position.set(px, 1.62, 0);
    post.castShadow = true;
    root.add(post);
  });

  const signTex = textures.getSignTexture(text || 'AV. LUMUMBA', isKolwezi);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.42,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 0.12,
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.15, 0.1), [
    frameMat,
    frameMat,
    frameMat,
    frameMat,
    faceMat,
    frameMat,
  ]);
  board.position.set(0, 3.05, 0);
  board.castShadow = true;
  root.add(board);

  return root;
}
