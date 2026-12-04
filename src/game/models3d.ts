import * as THREE from 'three';
import {
  buildAtelierMujing3D,
  buildBoutiqueFabrice3D,
  buildPharmacyJoel3D,
  buildResidenceKalend3D,
} from './landmarks3d';
import {
  ProceduralTextureSet,
  createCartoonFaceTexture,
  createReflectiveVestTexture,
} from './textures3d';

export interface AnimatedActorUserData {
  wheels?: THREE.Object3D[];
  leanPivot?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  spinTarget?: THREE.Object3D;
  sirenBeacon?: THREE.Mesh;
  warningRing?: THREE.Mesh;
  underglow?: THREE.Mesh;
  lampGlow?: THREE.Mesh;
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

  // Rounded automotive rubber tire (torus profile + inner sidewall)
  const tubeR = Math.min(radius * 0.28, width * 0.42);
  const tireRingGeo = new THREE.TorusGeometry(radius - tubeR * 0.72, tubeR, 10, 22);
  tireRingGeo.rotateY(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
    metalness: 0.06,
  });
  const tireRing = new THREE.Mesh(tireRingGeo, tireMat);
  tireRing.castShadow = true;
  wheelGroup.add(tireRing);

  const coreGeo = new THREE.CylinderGeometry(radius * 0.78, radius * 0.78, width * 0.86, 16);
  coreGeo.rotateZ(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(coreGeo, tireMat));

  // Alloy rim dish & 5-spoke star pattern
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.22,
    metalness: 0.9,
  });
  const rimGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width * 0.92, 14);
  rimGeo.rotateZ(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(rimGeo, rimMat));

  const spokeGeo = new THREE.BoxGeometry(width * 0.98, radius * 0.96, radius * 0.14);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (i * Math.PI) / 5;
    wheelGroup.add(spoke);
  }

  const centerCap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.17, radius * 0.17, width * 1.04, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.8 })
  );
  centerCap.rotation.z = Math.PI / 2;
  wheelGroup.add(centerCap);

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

function addMotoWheel(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  outerRadius: number,
  tubeRadius: number,
  wheels: THREE.Object3D[]
): void {
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(x, y, z);

  // Sculpted rubber motorcycle tire (torus profile in Y-Z plane)
  const tireGeo = new THREE.TorusGeometry(outerRadius - tubeRadius, tubeRadius, 12, 24);
  tireGeo.rotateY(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.86,
    metalness: 0.06,
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wheelGroup.add(tire);

  // Chrome wheel rim ring
  const rimGeo = new THREE.TorusGeometry(outerRadius - tubeRadius * 1.9, 0.024, 8, 22);
  rimGeo.rotateY(Math.PI / 2);
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.9,
  });
  wheelGroup.add(new THREE.Mesh(rimGeo, chromeMat));

  // Center axle hub & brake disc
  const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, tubeRadius * 1.8, 12);
  hubGeo.rotateZ(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(hubGeo, chromeMat));

  const discGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16);
  discGeo.rotateZ(Math.PI / 2);
  const disc = new THREE.Mesh(
    discGeo,
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.88 })
  );
  disc.position.x = -0.055;
  wheelGroup.add(disc);

  // Wire spokes
  const spokeLen = (outerRadius - tubeRadius * 1.8) * 1.95;
  const spokeGeo = new THREE.CylinderGeometry(0.01, 0.01, spokeLen, 5);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(spokeGeo, chromeMat);
    spoke.rotation.x = (i * Math.PI) / 6;
    wheelGroup.add(spoke);
  }

  parent.add(wheelGroup);
  wheels.push(wheelGroup);
}

export function buildMotoWewa3D(
  shadowMap: THREE.Texture,
  isPlayer: boolean,
  riderName = 'WEWA'
): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 1.45, 2.75);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  addMotoWheel(leanPivot, 0, 0.36, -0.84, 0.36, 0.085, wheels);
  addMotoWheel(leanPivot, 0, 0.37, 0.84, 0.37, 0.095, wheels);

  // DRC Blue & Yellow Moto Wewa livery materials
  const bikeBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.22,
    metalness: 0.58,
    clearcoat: 0.92,
  });
  const bikeYellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.26,
    metalness: 0.35,
    clearcoat: 0.85,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.72,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.92,
  });
  const blackRubberMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
    metalness: 0.05,
  });
  const engineMetalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.82,
  });

  // Tubular cradle chassis + rear swingarm
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.32, 10), chassisMat);
  spine.rotation.x = Math.PI / 2 - 0.1;
  spine.position.set(0, 0.68, -0.05);
  leanPivot.add(spine);

  [-0.12, 0.12].forEach((sx) => {
    const swingarm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.82), chassisMat);
    swingarm.position.set(sx, 0.4, 0.46);
    leanPivot.add(swingarm);

    // Rear chrome coil-over shock absorber
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.44, 10), chromeMat);
    shock.position.set(sx * 1.15, 0.62, 0.6);
    shock.rotation.x = 0.42;
    leanPivot.add(shock);

    // Rider footpeg
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), blackRubberMat);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(sx * 2.1, 0.38, 0.14);
    leanPivot.add(peg);
  });

  // Sculpted Engine crankcase & finned cylinder block
  const crankcase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.38), engineMetalMat);
  crankcase.position.set(0, 0.44, -0.06);
  crankcase.castShadow = true;
  leanPivot.add(crankcase);

  const cylinder = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.2), chassisMat);
  cylinder.position.set(0, 0.62, -0.14);
  cylinder.rotation.x = -0.25;
  leanPivot.add(cylinder);

  // Swept chrome exhaust pipe + angled muffler canister on right side
  const headerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.7, 10), chromeMat);
  headerPipe.rotation.x = Math.PI / 2 - 0.25;
  headerPipe.position.set(0.18, 0.34, 0.12);
  leanPivot.add(headerPipe);

  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.62, 12), chromeMat);
  muffler.rotation.x = Math.PI / 2 + 0.12;
  muffler.position.set(0.21, 0.42, 0.72);
  muffler.castShadow = true;
  leanPivot.add(muffler);

  // Sculpted curved DRC Blue fuel tank with Yellow racing stripes
  const tankGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.56, 14);
  tankGeo.rotateX(Math.PI / 2 - 0.14);
  tankGeo.scale(1.05, 0.85, 1);
  const tank = new THREE.Mesh(tankGeo, bikeBlueMat);
  tank.position.set(0, 0.88, -0.24);
  tank.castShadow = true;
  leanPivot.add(tank);

  [-0.17, 0.17].forEach((tx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.42), bikeYellowMat);
    stripe.position.set(tx, 0.87, -0.24);
    leanPivot.add(stripe);
  });

  // Stepped moto leather saddle
  const seatFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.11, 0.42), blackRubberMat);
  seatFront.position.set(0, 0.81, 0.18);
  leanPivot.add(seatFront);
  const seatRear = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.36), blackRubberMat);
  seatRear.position.set(0, 0.85, 0.52);
  seatRear.rotation.x = -0.1;
  leanPivot.add(seatRear);

  // Rear chrome luggage rack (porte-bagages Wewa), mudguard, license plate, taillight & blinkers
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.28), chromeMat);
  rack.position.set(0, 0.88, 0.84);
  leanPivot.add(rack);

  const rearFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 0.2, 14, 1, false, -0.65, 1.3),
    bikeYellowMat
  );
  rearFender.rotation.z = Math.PI / 2;
  rearFender.rotation.y = Math.PI / 2;
  rearFender.position.set(0, 0.42, 0.84);
  leanPivot.add(rearFender);

  const rearMudFlap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.03), blackRubberMat);
  rearMudFlap.position.set(0, 0.56, 1.12);
  rearMudFlap.rotation.x = -0.28;
  leanPivot.add(rearMudFlap);

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.11, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 })
  );
  plate.position.set(0, 0.65, 1.07);
  plate.rotation.x = -0.25;
  leanPivot.add(plate);

  const tailLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.5,
    })
  );
  tailLamp.position.set(0, 0.81, 0.98);
  leanPivot.add(tailLamp);

  const amberBlinkerMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
  });
  [-0.17, 0.17].forEach((bx) => {
    const rBlinker = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), amberBlinkerMat);
    rBlinker.position.set(bx, 0.81, 0.97);
    leanPivot.add(rBlinker);
  });

  // Twin front telescopic forks, front fender, round headlight cowl & blinkers
  [-0.11, 0.11].forEach((fx) => {
    const forkTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.78, 10), chromeMat);
    forkTube.position.set(fx, 0.72, -0.68);
    forkTube.rotation.x = 0.34;
    leanPivot.add(forkTube);
  });

  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.39, 0.18, 14, 1, false, -0.8, 1.6),
    bikeYellowMat
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.rotation.y = Math.PI / 2;
  frontFender.position.set(0, 0.38, -0.84);
  leanPivot.add(frontFender);

  // Round chrome headlight housing + glowing glass lens + mini windscreen
  const headHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.09, 0.14, 14),
    chromeMat
  );
  headHousing.rotation.x = Math.PI / 2;
  headHousing.position.set(0, 0.98, -0.74);
  leanPivot.add(headHousing);

  const headLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 1.6,
      roughness: 0.15,
    })
  );
  headLens.position.set(0, 0.98, -0.8);
  leanPivot.add(headLens);

  const windscreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.16, 0.03),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.72,
    })
  );
  windscreen.position.set(0, 1.13, -0.65);
  windscreen.rotation.x = -0.45;
  leanPivot.add(windscreen);

  [-0.17, 0.17].forEach((bx) => {
    const fBlinker = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), amberBlinkerMat);
    fBlinker.position.set(bx, 0.98, -0.72);
    leanPivot.add(fBlinker);
  });

  // Wide handlebars, rubber grips, & twin rearview mirrors (rétroviseurs)
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.84, 10), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.09, -0.56);
  leanPivot.add(handlebar);

  [-0.36, 0.36].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.15, 10), blackRubberMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 1.09, -0.55);
    leanPivot.add(grip);

    // Mirror stalk & glass housing
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), chromeMat);
    stalk.position.set(gx * 0.88, 1.18, -0.57);
    stalk.rotation.z = gx > 0 ? -0.35 : 0.35;
    leanPivot.add(stalk);

    const mirrorCase = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.035), blackRubberMat);
    mirrorCase.position.set(gx * 0.98, 1.25, -0.57);
    leanPivot.add(mirrorCase);
  });

  // --- Cartoon Motard Wewa Rider (Anatomical Riding Pose + Reflective Vest + Open Helmet + Cartoon Face) ---
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.64, metalness: 0.02 });
  const vestTexture = createReflectiveVestTexture(isPlayer ? riderName : 'WEWA');
  const vestBackMat = new THREE.MeshStandardMaterial({
    map: vestTexture,
    emissive: 0xd9f99d,
    emissiveMap: vestTexture,
    emissiveIntensity: 0.25,
    roughness: 0.38,
    metalness: 0.22,
  });
  const vestSideMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.18,
    roughness: 0.45,
    metalness: 0.15,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.82, metalness: 0.04 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.15 });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: isPlayer ? 0x1d4ed8 : 0xdc2626,
    roughness: 0.18,
    metalness: 0.3,
    clearcoat: 1.0,
  });

  // Pelvis seated on saddle
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.26), pantsMat);
  pelvis.position.set(0, 0.92, 0.24);
  leanPivot.add(pelvis);

  // Tapered Rider Torso (back face +Z shows reflective vest & player name clearly to chase camera!)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.26), [
    vestSideMat,
    vestSideMat,
    vestSideMat,
    vestSideMat,
    vestBackMat,
    vestSideMat,
  ]);
  torso.position.set(0, 1.24, 0.13);
  torso.rotation.x = 0.28;
  torso.castShadow = true;
  leanPivot.add(torso);

  // Broad shoulder yoke
  const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 10), vestSideMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.set(0, 1.46, 0.06);
  leanPivot.add(shoulders);

  // Two-segment arms gripping handlebars + gloved hands, and bent legs + boots on footpegs
  [-1, 1].forEach((side) => {
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.3, 10), shirtMat);
    upperArm.position.set(side * 0.26, 1.33, -0.08);
    upperArm.rotation.x = 0.95;
    upperArm.rotation.z = side * 0.2;
    leanPivot.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.044, 0.32, 10), skinMat);
    forearm.position.set(side * 0.33, 1.18, -0.34);
    forearm.rotation.x = 1.25;
    forearm.rotation.z = -side * 0.12;
    leanPivot.add(forearm);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), blackRubberMat);
    glove.position.set(side * 0.35, 1.09, -0.54);
    leanPivot.add(glove);

    // Thigh + Knee + Shin + Boot resting on footpeg
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.36, 10), pantsMat);
    thigh.position.set(side * 0.22, 0.78, 0.06);
    thigh.rotation.x = 1.08;
    thigh.rotation.z = side * 0.2;
    leanPivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.38, 10), pantsMat);
    shin.position.set(side * 0.25, 0.56, 0.01);
    shin.rotation.x = -0.36;
    leanPivot.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.22), bootMat);
    boot.position.set(side * 0.26, 0.39, 0.09);
    leanPivot.add(boot);
  });

  // Neck + Cartoon Rider Head with expressive cartoon face texture & Open-Face DRC Helmet
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 10), skinMat);
  neck.position.set(0, 1.54, 0.03);
  leanPivot.add(neck);

  const faceTexture = createCartoonFaceTexture();
  const headMat = new THREE.MeshStandardMaterial({
    map: faceTexture,
    roughness: 0.55,
    metalness: 0.02,
  });
  const cartoonHead = new THREE.Mesh(new THREE.SphereGeometry(0.168, 20, 16), headMat);
  cartoonHead.position.set(0, 1.69, 0.02);
  // Rotate so u=0.5 (centered cartoon face) faces -Z forward
  cartoonHead.rotation.y = Math.PI / 2;
  cartoonHead.castShadow = true;
  leanPivot.add(cartoonHead);

  // Subtle 3D cartoon ears on sides so silhouette reads immediately as a human rider
  [-0.16, 0.16].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
    ear.position.set(ex, 1.68, 0.03);
    leanPivot.add(ear);
  });

  // Open-face DRC Blue & Yellow Moto Wewa Helmet wrapping back, top, and sides (leaving cartoon face visible!)
  const helmetShellGeo = new THREE.SphereGeometry(
    0.205,
    20,
    16,
    -Math.PI * 0.15,
    Math.PI * 1.3,
    0,
    Math.PI * 0.78
  );
  const helmetShell = new THREE.Mesh(helmetShellGeo, helmetMat);
  helmetShell.position.set(0, 1.71, 0.03);
  // Orient open opening toward -Z (back/top/sides covered)
  helmetShell.rotation.y = -Math.PI / 2;
  helmetShell.castShadow = true;
  leanPivot.add(helmetShell);

  const helmetStripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.34), bikeYellowMat);
  helmetStripe.position.set(0, 1.88, 0.04);
  leanPivot.add(helmetStripe);

  // Flipped-up clear-tinted protective visor crest
  const visorCrest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.21, 0.11, 14, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.1,
      metalness: 0.25,
      transparent: true,
      opacity: 0.76,
      side: THREE.DoubleSide,
    })
  );
  visorCrest.position.set(0, 1.79, 0.01);
  visorCrest.rotation.y = Math.PI;
  visorCrest.rotation.x = -0.35;
  leanPivot.add(visorCrest);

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
  addContactShadow(root, shadowMap, 2.35, 4.35);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  const wheelOffsets = [
    [-0.86, 0.34, -1.24],
    [0.86, 0.34, -1.24],
    [-0.86, 0.34, 1.24],
    [0.86, 0.34, 1.24],
  ];
  wheelOffsets.forEach(([x, y, z]) => addWheel(leanPivot, x, y, z, 0.34, 0.24, wheels));

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.22,
    metalness: 0.48,
    clearcoat: 0.94,
    clearcoatRoughness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.72,
    metalness: 0.25,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.92,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
  });

  // Central chassis & door-side lower body
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.46, 3.84), bodyPaint);
  lowerBody.position.set(0, 0.56, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  leanPivot.add(lowerBody);

  // Sloped aerodynamic hood & rear trunk deck
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.26), bodyPaint);
  hood.position.set(0, 0.74, -1.25);
  hood.rotation.x = 0.08;
  hood.castShadow = true;
  leanPivot.add(hood);

  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.24, 0.88), bodyPaint);
  trunk.position.set(0, 0.76, 1.44);
  trunk.rotation.x = -0.05;
  leanPivot.add(trunk);

  // Wheel arch flares (passages de roue)
  wheelOffsets.forEach(([wx, , wz]) => {
    const flare = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.76), trimMat);
    flare.position.set(wx > 0 ? 0.89 : -0.89, 0.44, wz);
    leanPivot.add(flare);
  });

  // Wrap-around bumpers, chrome front grille & license plates
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.26), trimMat);
  bumperF.position.set(0, 0.36, -1.9);
  leanPivot.add(bumperF);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.2, 0.08), chromeMat);
  grille.position.set(0, 0.6, -1.94);
  leanPivot.add(grille);

  const bumperR = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.26), trimMat);
  bumperR.position.set(0, 0.38, 1.9);
  leanPivot.add(bumperR);

  const plateMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 });
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.04), plateMat);
  plateF.position.set(0, 0.38, -2.03);
  leanPivot.add(plateF);
  const plateR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.04), plateMat);
  plateR.position.set(0, 0.58, 1.94);
  leanPivot.add(plateR);

  // Sculpted cabin greenhouse with roof, sloped front/rear glass & A/B/C pillars
  const cabinColor = isTaxi ? 0x1d4ed8 : new THREE.Color(colorHex).getHex();
  const cabinMat = new THREE.MeshPhysicalMaterial({
    color: cabinColor,
    roughness: 0.26,
    metalness: 0.35,
    clearcoat: 0.85,
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 1.48), cabinMat);
  roof.position.set(0, 1.32, 0.12);
  roof.castShadow = true;
  leanPivot.add(roof);

  // Tinted glass core recessed behind pillars
  const glassCore = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.44, 1.66), glassMat);
  glassCore.position.set(0, 1.07, 0.12);
  leanPivot.add(glassCore);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 0.08), glassMat);
  windshield.position.set(0, 1.08, -0.74);
  windshield.rotation.x = 0.64;
  leanPivot.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.46, 0.08), glassMat);
  rearGlass.position.set(0, 1.08, 0.98);
  rearGlass.rotation.x = -0.62;
  leanPivot.add(rearGlass);

  // A, B, C window pillars on both sides + side mirrors & door handles
  [-0.74, 0.74].forEach((sx) => {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.09), cabinMat);
    aPillar.position.set(sx, 1.09, -0.66);
    aPillar.rotation.x = 0.56;
    leanPivot.add(aPillar);

    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.1), trimMat);
    bPillar.position.set(sx, 1.09, 0.1);
    leanPivot.add(bPillar);

    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.12), cabinMat);
    cPillar.position.set(sx, 1.09, 0.88);
    cPillar.rotation.x = -0.52;
    leanPivot.add(cPillar);

    // Side rearview mirror
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), bodyPaint);
    mirror.position.set(sx > 0 ? 0.94 : -0.94, 0.92, -0.56);
    leanPivot.add(mirror);

    // Door handles
    [-0.12, 0.56].forEach((hz) => {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.15), chromeMat);
      handle.position.set(sx > 0 ? 0.89 : -0.89, 0.72, hz);
      leanPivot.add(handle);
    });
  });

  // Exhaust tip
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.48, 0.26, 1.94);
  leanPivot.add(exhaust);

  // DRC Yellow & Blue Stripe + Illuminated Roof TAXI Sign
  if (isTaxi) {
    const stripeColor =
      colorHex.toUpperCase() === '#1D4ED8' || colorHex.toUpperCase() === '#1E3A8A'
        ? 0xfacc15
        : 0x1d4ed8;
    const sideStripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.79, 0.13, 3.4),
      new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.35 })
    );
    sideStripe.position.set(0, 0.58, 0);
    leanPivot.add(sideStripe);

    const taxiSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.17, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.95,
      })
    );
    taxiSign.position.set(0, 1.44, -0.05);
    leanPivot.add(taxiSign);
  }

  // Headlights, Taillights & Amber Blinkers
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.45,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.35,
  });
  const blinkMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.85,
  });

  [-0.64, 0.64].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headMat);
    hl.position.set(lx, 0.61, -1.92);
    leanPivot.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), tailMat);
    tl.position.set(lx, 0.66, 1.92);
    leanPivot.add(tl);

    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), blinkMat);
    bl.position.set(lx > 0 ? 0.8 : -0.8, 0.56, 1.92);
    leanPivot.add(bl);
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
  addContactShadow(root, shadowMap, 2.6, 4.65);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  const wheelOffsets = [
    [-0.95, 0.42, -1.36],
    [0.95, 0.42, -1.36],
    [-0.95, 0.42, 1.36],
    [0.95, 0.42, 1.36],
  ];
  wheelOffsets.forEach(([x, y, z]) => addWheel(leanPivot, x, y, z, 0.42, 0.3, wheels));

  // DRC Blue & Yellow 4x4 livery
  const suvPaint = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.28,
    metalness: 0.55,
    clearcoat: 0.8,
  });
  const yellowAccentMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.32,
    metalness: 0.25,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.72,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    clearcoat: 1.0,
  });

  // Main body + sloped muscular hood
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.62, 4.18), suvPaint);
  body.position.set(0, 0.76, 0);
  body.castShadow = true;
  leanPivot.add(body);

  const hoodBulge = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.15), suvPaint);
  hoodBulge.position.set(0, 1.1, -1.38);
  hoodBulge.rotation.x = 0.06;
  leanPivot.add(hoodBulge);

  const sideYellowStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.97, 0.15, 3.85),
    yellowAccentMat
  );
  sideYellowStripe.position.set(0, 0.76, 0);
  leanPivot.add(sideYellowStripe);

  // Fender flares & side running boards (marchepieds)
  wheelOffsets.forEach(([wx, , wz]) => {
    const flare = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.9), steelMat);
    flare.position.set(wx > 0 ? 0.98 : -0.98, 0.56, wz);
    leanPivot.add(flare);
  });
  [-0.98, 0.98].forEach((sx) => {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 1.78), chromeMat);
    step.position.set(sx, 0.36, 0);
    leanPivot.add(step);
  });

  // SUV Greenhouse with roof, sloped windshield, side windows & A/B/C/D pillars
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, 2.36), suvPaint);
  roof.position.set(0, 1.68, 0.26);
  roof.castShadow = true;
  leanPivot.add(roof);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 2.34), glassMat);
  glass.position.set(0, 1.38, 0.28);
  leanPivot.add(glass);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.08), glassMat);
  windshield.position.set(0, 1.36, -0.92);
  windshield.rotation.x = 0.44;
  leanPivot.add(windshield);

  [-0.86, 0.86].forEach((sx) => {
    const aP = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.1), suvPaint);
    aP.position.set(sx, 1.38, -0.84);
    aP.rotation.x = 0.4;
    leanPivot.add(aP);

    const bP = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.54, 0.12), steelMat);
    bP.position.set(sx, 1.38, -0.04);
    leanPivot.add(bP);

    const cP = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.54, 0.14), suvPaint);
    cP.position.set(sx, 1.38, 0.72);
    leanPivot.add(cP);

    const dP = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.54, 0.18), suvPaint);
    dP.position.set(sx, 1.38, 1.42);
    leanPivot.add(dP);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.14), suvPaint);
    mirror.position.set(sx > 0 ? 1.04 : -1.04, 1.15, -0.76);
    leanPivot.add(mirror);
  });

  // Heavy front bull-bar, chrome grille, twin headlights, roof rack & LED lightbar
  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.42, 0.22), steelMat);
  bullbar.position.set(0, 0.62, -2.14);
  leanPivot.add(bullbar);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.08), chromeMat);
  grille.position.set(0, 0.88, -2.1);
  leanPivot.add(grille);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.1, 1.85), steelMat);
  rack.position.set(0, 1.79, 0.34);
  leanPivot.add(rack);

  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.1, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.2 })
  );
  lightBar.position.set(0, 1.82, -0.62);
  leanPivot.add(lightBar);

  // Tailgate mounted full-size spare tire (roue de secours arrière) + rear bumper & license plate
  const spareTire = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.11, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 })
  );
  spareTire.position.set(0, 0.96, 2.18);
  leanPivot.add(spareTire);

  const spareHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.18, 16),
    yellowAccentMat
  );
  spareHub.rotation.x = Math.PI / 2;
  spareHub.position.set(0, 0.96, 2.18);
  leanPivot.add(spareHub);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 0.24), steelMat);
  rearBumper.position.set(0, 0.46, 2.12);
  leanPivot.add(rearBumper);

  // Dual exhaust tips & headlights/taillights
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.4,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.35,
  });
  [-0.72, 0.72].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.08), headMat);
    hl.position.set(lx, 0.88, -2.11);
    leanPivot.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.08), tailMat);
    tl.position.set(lx * 1.1, 0.88, 2.11);
    leanPivot.add(tl);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(lx * 0.72, 0.34, 2.16);
    leanPivot.add(exhaust);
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
  addContactShadow(root, shadowMap, 2.45, 4.55);

  const wheels: THREE.Object3D[] = [];
  [
    [-0.88, 0.36, -1.32],
    [0.88, 0.36, -1.32],
    [-0.88, 0.36, 1.32],
    [0.88, 0.36, 1.32],
  ].forEach(([x, y, z]) => addWheel(root, x, y, z, 0.36, 0.25, wheels));

  const blueBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.34,
    metalness: 0.35,
    clearcoat: 0.65,
  });
  const yellowBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.22,
    clearcoat: 0.75,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.75 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.25,
    clearcoat: 0.9,
  });

  // Lower blue commuter apron + upper yellow coach body
  const lowerBlue = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.6, 4.24), blueBodyMat);
  lowerBlue.position.set(0, 0.64, 0);
  lowerBlue.castShadow = true;
  root.add(lowerBlue);

  const upperYellow = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.88, 4.1), yellowBodyMat);
  upperYellow.position.set(0, 1.38, 0.04);
  upperYellow.castShadow = true;
  root.add(upperYellow);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, 3.85), yellowBodyMat);
  roof.position.set(0, 1.86, 0.08);
  root.add(roof);

  // Sloped front cab-over windshield & nose grille
  const frontWindshield = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.56, 0.1), glassMat);
  frontWindshield.position.set(0, 1.44, -2.02);
  frontWindshield.rotation.x = 0.22;
  root.add(frontWindshield);

  const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.5, 0.08), glassMat);
  rearWindow.position.set(0, 1.42, 2.09);
  root.add(rearWindow);

  // Side windows divided by black pillars + side mirrors
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.46, 3.38), glassMat);
  sideGlass.position.set(0, 1.42, 0.06);
  root.add(sideGlass);

  [-0.92, 0.92].forEach((sx) => {
    [-1.12, -0.25, 0.65, 1.52].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.12), trimMat);
      pillar.position.set(sx, 1.42, pz);
      root.add(pillar);
    });
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.1), trimMat);
    mirror.position.set(sx > 0 ? 1.02 : -1.02, 1.24, -1.85);
    root.add(mirror);
  });

  // Front & Rear Bumpers, Grille, Headlights & Tall Commuter Taillights
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.22), trimMat);
  bumperF.position.set(0, 0.38, -2.14);
  root.add(bumperF);
  const bumperR = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.22), trimMat);
  bumperR.position.set(0, 0.38, 2.14);
  root.add(bumperR);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.08), chromeMat);
  grille.position.set(0, 0.72, -2.13);
  root.add(grille);

  // Rooftop luggage rack + wrapped cargo parcels
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.12, 2.55), trimMat);
  rack.position.set(0, 1.98, 0.25);
  root.add(rack);
  const parcel = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.24, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.85 })
  );
  parcel.position.set(0, 2.14, 0.45);
  root.add(parcel);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.35,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.25,
  });
  [-0.72, 0.72].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.08), headMat);
    hl.position.set(lx, 0.74, -2.13);
    root.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.08), tailMat);
    tl.position.set(lx * 1.04, 0.85, 2.13);
    root.add(tl);
  });

  (root.userData as AnimatedActorUserData) = { wheels };
  return root;
}

export function buildMiningTruck3D(shadowMap: THREE.Texture): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 3.1, 6.5);

  const wheels: THREE.Object3D[] = [];
  [
    [-1.15, 0.52, -2.05],
    [1.15, 0.52, -2.05],
    [-1.15, 0.52, 0.72],
    [1.15, 0.52, 0.72],
    [-1.15, 0.52, 2.02],
    [1.15, 0.52, 2.02],
  ].forEach(([x, y, z]) => addWheel(root, x, y, z, 0.52, 0.38, wheels));

  const cabMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2410c,
    roughness: 0.38,
    metalness: 0.4,
    clearcoat: 0.5,
  });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.68, metalness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.55 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.42, 5.8), steelMat);
  chassis.position.set(0, 0.68, 0);
  root.add(chassis);

  // Fuel tanks & step rails between axles
  [-1.02, 1.02].forEach((tx) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.25, 12), chromeMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(tx, 0.62, -0.65);
    root.add(tank);
  });

  // Heavy cab-over cabin with sloped windshield, grille, bumper, mirrors & vertical exhaust stack
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.72, 1.76), cabMat);
  cab.position.set(0, 1.72, -1.86);
  cab.castShadow = true;
  root.add(cab);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 0.64, 0.1),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.1, clearcoat: 1.0 })
  );
  windshield.position.set(0, 2.02, -2.74);
  root.add(windshield);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.56, 0.08), chromeMat);
  grille.position.set(0, 1.32, -2.75);
  root.add(grille);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.34, 0.28), steelMat);
  frontBumper.position.set(0, 0.72, -2.8);
  root.add(frontBumper);

  [-1.22, 1.22].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.12), steelMat);
    mirror.position.set(mx, 1.98, -2.35);
    root.add(mirror);
  });

  // Vertical chrome exhaust smokestack
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.25, 10), chromeMat);
  stack.position.set(1.06, 2.2, -0.82);
  root.add(stack);

  // Amber roof warning beacons
  [-0.7, 0.7].forEach((bx) => {
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 1.2 })
    );
    beacon.position.set(bx, 2.66, -2.1);
    root.add(beacon);
  });

  // Ribbed steel dump bed + cab guard canopy + rear mudflaps + taillights
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.44, 3.72), bedMat);
  bed.position.set(0, 1.66, 1.02);
  bed.castShadow = true;
  root.add(bed);

  const cabCanopy = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.14, 0.95), bedMat);
  cabCanopy.position.set(0, 2.64, -1.25);
  root.add(cabCanopy);

  [-1.23, 1.23].forEach((rx) => {
    [-0.1, 0.9, 1.9].forEach((rz) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.44, 0.16), steelMat);
      rib.position.set(rx, 1.66, rz);
      root.add(rib);
    });
  });

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.3,
  });
  [-0.86, 0.86].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), tailMat);
    tl.position.set(tx, 0.88, 2.91);
    root.add(tl);
  });

  // Copper/malachite ore load inside truck bed
  const ore = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.16, 1),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 })
  );
  ore.scale.set(1, 0.55, 1.38);
  ore.position.set(0, 2.38, 1.02);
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
    | 'house'
    | 'residence_kalend'
    | 'pharmacy_joel'
    | 'boutique_fabrice'
    | 'atelier_mujing',
  side: 'left' | 'right',
  colorHex: string,
  scale: number,
  variant: number,
  textures: ProceduralTextureSet,
  isKolwezi: boolean,
  text?: string
): THREE.Group {
  if (kind === 'residence_kalend') {
    return buildResidenceKalend3D(side, textures);
  }
  if (kind === 'pharmacy_joel') {
    return buildPharmacyJoel3D(side, textures);
  }
  if (kind === 'boutique_fabrice') {
    return buildBoutiqueFabrice3D(side, textures);
  }
  if (kind === 'atelier_mujing') {
    return buildAtelierMujing3D(side, textures);
  }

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
    // Tall Steel Roadside Panneau Publicitaire angled TOWARD the road (+inwardDir) for clear reading
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.72,
      roughness: 0.38,
    });
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 4.3, 10), steelMat);
    pylon.position.set(inwardDir * 0.15, 2.15, 0);
    pylon.castShadow = true;
    root.add(pylon);

    const boardGroup = new THREE.Group();
    boardGroup.position.set(inwardDir * 0.65, 4.55, 0);
    // Positive Y rotation tilts +Z normal to +X (right/road center for left-side billboards)
    boardGroup.rotation.y = inwardDir * 0.34;
    root.add(boardGroup);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.95, 0.22), steelMat);
    backing.castShadow = true;
    boardGroup.add(backing);

    const adTex = textures.billboardMaps[variant % textures.billboardMaps.length];
    const adMat = new THREE.MeshBasicMaterial({
      map: adTex,
      toneMapped: false,
    });
    const adFace = new THREE.Mesh(new THREE.PlaneGeometry(5.38, 2.72), adMat);
    adFace.position.set(0, 0, 0.16);
    boardGroup.add(adFace);

    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(5.38, 2.72), adMat);
    backFace.position.set(0, 0, -0.16);
    backFace.rotation.y = Math.PI;
    boardGroup.add(backFace);

    // Top spotlight arms
    [-1.5, 1.5].forEach((lx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.65), steelMat);
      arm.position.set(lx, 1.54, 0.34);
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

    // Soft warm ground halo revealed at night / rain (zero per-lamp light cost)
    const haloGeo = new THREE.CircleGeometry(3.8, 16);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const lampGlow = new THREE.Mesh(haloGeo, haloMat);
    lampGlow.position.set(inwardDir * 1.8, 0.05, 0);
    lampGlow.visible = false;
    root.add(lampGlow);
    (root.userData as AnimatedActorUserData) = { lampGlow };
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
  const faceMat = new THREE.MeshBasicMaterial({
    map: signTex,
    toneMapped: false,
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.32, 0.12), [
    frameMat,
    frameMat,
    frameMat,
    frameMat,
    faceMat,
    faceMat,
  ]);
  board.position.set(0, 3.0, 0);
  board.rotation.y = inwardDir * 0.22;
  board.castShadow = true;
  root.add(board);

  return root;
}

/**
 * Superbike Katanga GT — Stylized-realistic next-gen racing motorcycle
 * Ruby-red & 24k gold clearcoat fairings, dual titanium exhausts, tinted windscreen,
 * gold alloy rims, twin LED headlights, and rider wearing reflective vest with player's name.
 */
export function buildSuperbike3D(
  shadowMap: THREE.Texture,
  riderName = 'WEWA'
): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 1.55, 2.95);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  const addSportWheel = (z: number, outerR: number, tubeR: number) => {
    const wg = new THREE.Group();
    wg.position.set(0, outerR, z);
    const tireGeo = new THREE.TorusGeometry(outerR - tubeR, tubeR, 12, 26);
    tireGeo.rotateY(Math.PI / 2);
    wg.add(
      new THREE.Mesh(
        tireGeo,
        new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.78, metalness: 0.08 })
      )
    );
    const goldRimMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      roughness: 0.16,
      metalness: 0.92,
      clearcoat: 1.0,
    });
    const rimRing = new THREE.TorusGeometry(outerR - tubeR * 1.85, 0.028, 8, 24);
    rimRing.rotateY(Math.PI / 2);
    wg.add(new THREE.Mesh(rimRing, goldRimMat));
    const spokeGeo = new THREE.BoxGeometry(tubeR * 1.2, (outerR - tubeR * 1.7) * 1.9, 0.045);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(spokeGeo, goldRimMat);
      sp.rotation.x = (i * Math.PI) / 5;
      wg.add(sp);
    }
    leanPivot.add(wg);
    wheels.push(wg);
  };

  addSportWheel(-0.92, 0.37, 0.1);
  addSportWheel(0.88, 0.39, 0.125);

  const rubyPaint = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.12,
    metalness: 0.62,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.38,
    metalness: 0.55,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.95,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.95,
  });
  const visorGlass = new THREE.MeshPhysicalMaterial({
    color: 0x020617,
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  });

  // Sculpted aerodynamic side fairings & belly pan
  const lowerBelly = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 1.38), carbonMat);
  lowerBelly.position.set(0, 0.42, -0.02);
  lowerBelly.castShadow = true;
  leanPivot.add(lowerBelly);

  const mainFairing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 1.24), rubyPaint);
  mainFairing.position.set(0, 0.72, -0.22);
  mainFairing.rotation.x = -0.14;
  mainFairing.castShadow = true;
  leanPivot.add(mainFairing);

  // Gold racing side stripes
  [-0.29, 0.29].forEach((sx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 1.08), goldMat);
    stripe.position.set(sx, 0.74, -0.24);
    stripe.rotation.x = -0.16;
    leanPivot.add(stripe);
  });

  // Sharp aerodynamic nose cowl + tinted bubble windscreen
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.62), rubyPaint);
  nose.position.set(0, 0.86, -0.84);
  nose.rotation.x = 0.34;
  nose.castShadow = true;
  leanPivot.add(nose);

  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.05), visorGlass);
  screen.position.set(0, 1.12, -0.82);
  screen.rotation.x = 0.72;
  leanPivot.add(screen);

  // Sculpted gold-fork tubes
  [-0.14, 0.14].forEach((fx) => {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.72, 8), goldMat);
    fork.position.set(fx, 0.64, -0.78);
    fork.rotation.x = 0.34;
    leanPivot.add(fork);
  });

  // Sculpted fuel tank & sharp racing tail
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.62), rubyPaint);
  tank.position.set(0, 0.96, -0.22);
  tank.rotation.x = 0.1;
  leanPivot.add(tank);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.78), rubyPaint);
  tail.position.set(0, 0.92, 0.68);
  tail.rotation.x = -0.22;
  tail.castShadow = true;
  leanPivot.add(tail);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.56), carbonMat);
  seat.position.set(0, 0.88, 0.24);
  leanPivot.add(seat);

  // Dual upswept titanium exhaust pipes
  [-0.24, 0.24].forEach((ex) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.76, 10), chromeMat);
    pipe.rotation.x = Math.PI / 2 - 0.28;
    pipe.position.set(ex, 0.54, 0.62);
    leanPivot.add(pipe);
  });

  // Aggressive twin LED headlights & rear LED tail strip
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.2,
  });
  [-0.13, 0.13].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.05), hlMat);
    hl.position.set(hx, 0.84, -1.14);
    leanPivot.add(hl);
  });
  const tailLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.06, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xef4444, emissiveIntensity: 2.0 })
  );
  tailLed.position.set(0, 1.0, 1.05);
  leanPivot.add(tailLed);

  // Clip-on handlebars
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 8), carbonMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.02, -0.56);
  leanPivot.add(bar);

  // Sporty crouched cartoon rider with reflective vest showing player's name
  const riderGroup = new THREE.Group();
  riderGroup.position.set(0, 0.92, 0.22);
  riderGroup.rotation.x = -0.34;
  leanPivot.add(riderGroup);

  const vestTex = createReflectiveVestTexture(riderName || 'WEWA');
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const vestBackMat = new THREE.MeshStandardMaterial({
    map: vestTex,
    roughness: 0.35,
    emissive: 0xfacc15,
    emissiveMap: vestTex,
    emissiveIntensity: 0.28,
  });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.28), [
    jacketMat,
    jacketMat,
    jacketMat,
    jacketMat,
    vestBackMat,
    jacketMat,
  ]);
  torso.position.set(0, 0.28, 0);
  torso.castShadow = true;
  riderGroup.add(torso);

  // Arms gripping clip-ons
  [-0.25, 0.25].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.54, 8), rubyPaint);
    arm.position.set(ax, 0.26, -0.26);
    arm.rotation.x = Math.PI / 2 - 0.18;
    riderGroup.add(arm);
  });

  // Legs tucked neatly
  [-0.2, 0.2].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.52, 8), carbonMat);
    leg.position.set(lx, -0.18, 0.06);
    leg.rotation.x = 0.55;
    riderGroup.add(leg);
  });

  // Racing helmet with glossy shell + gold stripe + cartoon face peeking inside
  const helmetGroup = new THREE.Group();
  helmetGroup.position.set(0, 0.68, -0.04);
  helmetGroup.rotation.x = 0.28;
  riderGroup.add(helmetGroup);

  const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), rubyPaint);
  helmetShell.castShadow = true;
  helmetGroup.add(helmetShell);

  const helmetStripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.38), goldMat);
  helmetStripe.position.set(0, 0.05, 0);
  helmetGroup.add(helmetStripe);

  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 14, 10, -Math.PI * 0.35, Math.PI * 0.7, 0.75, 0.75),
    visorGlass
  );
  visor.rotation.y = Math.PI;
  helmetGroup.add(visor);

  // Subtle red/gold underglow visible at night
  const ugGeo = new THREE.PlaneGeometry(1.1, 2.3);
  ugGeo.rotateX(-Math.PI / 2);
  const underglow = new THREE.Mesh(
    ugGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  underglow.position.y = 0.04;
  underglow.visible = false;
  root.add(underglow);

  const sirenBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.32, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  sirenBeacon.rotation.x = -Math.PI / 2;
  sirenBeacon.position.y = 0.06;
  sirenBeacon.visible = false;
  root.add(sirenBeacon);

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon, underglow };
  return root;
}

/**
 * Cabriolet Luxe — Open-top luxury convertible (décapotable)!
 * Metallic azure & gold clearcoat body, open cockpit with cream leather bucket seats,
 * steering wheel, roll hoops, and stylized cartoon driver visible inside!
 */
export function buildConvertible3D(
  shadowMap: THREE.Texture,
  _riderName = ''
): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.55, 4.75);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  const wheelOffsets = [
    [-0.92, 0.35, -1.34],
    [0.92, 0.35, -1.34],
    [-0.92, 0.36, 1.32],
    [0.92, 0.36, 1.32],
  ];
  wheelOffsets.forEach(([x, y, z]) => addWheel(leanPivot, x, y, z, 0.35, 0.28, wheels));

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.1,
    metalness: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const goldTrim = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.9,
    clearcoat: 0.95,
  });
  const leatherCream = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.62,
    metalness: 0.05,
  });
  const dashDark = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.35,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.96,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.52,
  });

  // Low sculpted chassis floor + side doors surrounding open cockpit
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.28, 4.12), bodyPaint);
  floor.position.set(0, 0.42, 0);
  floor.castShadow = true;
  leanPivot.add(floor);

  // Front long sculpted hood (sloped sports roadster nose)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.34, 1.56), bodyPaint);
  hood.position.set(0, 0.68, -1.28);
  hood.rotation.x = 0.08;
  hood.castShadow = true;
  leanPivot.add(hood);

  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 1.48), goldTrim);
  hoodStripe.position.set(0, 0.86, -1.28);
  hoodStripe.rotation.x = 0.08;
  leanPivot.add(hoodStripe);

  // Rear deck / trunk (with folded soft-top tonneau cover)
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.38, 1.18), bodyPaint);
  trunk.position.set(0, 0.72, 1.46);
  trunk.castShadow = true;
  leanPivot.add(trunk);

  const lipSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 0.18), goldTrim);
  lipSpoiler.position.set(0, 0.94, 1.98);
  leanPivot.add(lipSpoiler);

  // Left & Right sculpted door panels (leaving cockpit open!)
  [-0.84, 0.84].forEach((sx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 1.44), bodyPaint);
    door.position.set(sx, 0.72, 0.16);
    door.castShadow = true;
    leanPivot.add(door);

    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 3.65), goldTrim);
    sideTrim.position.set(sx > 0 ? 0.95 : -0.95, 0.56, 0.02);
    leanPivot.add(sideTrim);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.12), bodyPaint);
    mirror.position.set(sx > 0 ? 1.02 : -1.02, 0.92, -0.5);
    leanPivot.add(mirror);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.18), chromeMat);
    handle.position.set(sx > 0 ? 0.95 : -0.95, 0.78, 0.32);
    leanPivot.add(handle);
  });

  // Interior cream leather cockpit: tub, dashboard, center console, 2 bucket seats, roll hoops
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 1.38), dashDark);
  carpet.position.set(0, 0.56, 0.18);
  leanPivot.add(carpet);

  const dashboard = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.34), dashDark);
  dashboard.position.set(0, 0.82, -0.44);
  leanPivot.add(dashboard);

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 1.24), leatherCream);
  consoleBox.position.set(0, 0.66, 0.16);
  leanPivot.add(consoleBox);

  [-0.4, 0.4].forEach((sx) => {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.48), leatherCream);
    cushion.position.set(sx, 0.62, 0.24);
    leanPivot.add(cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.12), leatherCream);
    backrest.position.set(sx, 0.88, 0.48);
    backrest.rotation.x = -0.18;
    leanPivot.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.1), leatherCream);
    headrest.position.set(sx, 1.16, 0.54);
    leanPivot.add(headrest);

    // Chrome twin sport roll-hoops behind headrests
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 16, Math.PI), chromeMat);
    hoop.position.set(sx, 0.96, 0.74);
    leanPivot.add(hoop);
  });

  // Steering wheel (left-hand drive like DRC)
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 16), dashDark);
  steerWheel.position.set(-0.4, 0.92, -0.2);
  steerWheel.rotation.x = 0.42;
  leanPivot.add(steerWheel);

  // Stylized cartoon driver sitting inside the open convertible!
  const driver = new THREE.Group();
  driver.position.set(-0.4, 0.72, 0.24);
  leanPivot.add(driver);

  const shirt = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.36, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
  );
  shirt.position.set(0, 0.18, 0.06);
  driver.add(shirt);

  const faceTex = createCartoonFaceTexture();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.55 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), [skinMat]);
  head.position.set(0, 0.48, 0.06);
  driver.add(head);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.158, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.85 })
  );
  hairCap.position.set(0, 0.5, 0.06);
  driver.add(hairCap);

  const sunglasses = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.06, 0.06),
    new THREE.MeshPhysicalMaterial({ color: 0x020617, roughness: 0.05, clearcoat: 1.0 })
  );
  sunglasses.position.set(0, 0.48, -0.07);
  driver.add(sunglasses);
  void faceTex;

  // Raked chrome-framed panoramic convertible windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.52, 0.05), glassMat);
  windshield.position.set(0, 1.08, -0.58);
  windshield.rotation.x = 0.62;
  leanPivot.add(windshield);

  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.055, 0.07), chromeMat);
  topFrame.position.set(0, 1.29, -0.43);
  leanPivot.add(topFrame);

  [-0.84, 0.84].forEach((px) => {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.54, 0.07), chromeMat);
    aPillar.position.set(px, 1.08, -0.58);
    aPillar.rotation.x = 0.62;
    leanPivot.add(aPillar);
  });

  // Luxury chrome grille, bumpers, quad exhaust & LED lights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.2, 0.08), chromeMat);
  grille.position.set(0, 0.56, -2.07);
  leanPivot.add(grille);

  const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 0.24), dashDark);
  frontSplitter.position.set(0, 0.3, -2.04);
  leanPivot.add(frontSplitter);

  const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.16, 0.22), dashDark);
  rearDiffuser.position.set(0, 0.34, 2.02);
  leanPivot.add(rearDiffuser);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.0,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xef4444,
    emissiveIntensity: 1.9,
  });
  [-0.68, 0.68].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.08), headMat);
    hl.position.set(lx, 0.66, -2.06);
    leanPivot.add(hl);
  });

  // Full-width glowing luxury rear LED bar
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.11, 0.07), tailMat);
  tailBar.position.set(0, 0.76, 2.06);
  leanPivot.add(tailBar);

  [-0.58, -0.44, 0.44, 0.58].forEach((ex) => {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8), chromeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, 0.32, 2.12);
    leanPivot.add(tip);
  });

  // Subtle azure underglow active at night
  const ugGeo = new THREE.PlaneGeometry(2.15, 4.1);
  ugGeo.rotateX(-Math.PI / 2);
  const underglow = new THREE.Mesh(
    ugGeo,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  underglow.position.y = 0.04;
  underglow.visible = false;
  root.add(underglow);

  const sirenBeacon = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.85, 28),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82,
    })
  );
  sirenBeacon.rotation.x = -Math.PI / 2;
  sirenBeacon.position.y = 0.06;
  sirenBeacon.visible = false;
  root.add(sirenBeacon);

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon, underglow };
  return root;
}

/**
 * Légende V12 — Flagship next-gen exotic hypercar in Obsidian Black & 24k Gold
 * Low wedge silhouette, glossy canopy, carbon GT wing spoiler, side intakes,
 * glowing rear LED signature & gold underglow at night.
 */
export function buildHypercar3D(shadowMap: THREE.Texture): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.65, 4.85);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  [
    [-0.96, 0.34, -1.36],
    [0.96, 0.34, -1.36],
    [-0.98, 0.36, 1.34],
    [0.98, 0.36, 1.34],
  ].forEach(([x, y, z]) => addWheel(leanPivot, x, y, z, 0.35, 0.31, wheels));

  const obsidianPaint = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const goldPaint = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.14,
    metalness: 0.92,
    clearcoat: 1.0,
  });
  const canopyGlass = new THREE.MeshPhysicalMaterial({
    color: 0x020617,
    roughness: 0.04,
    metalness: 0.3,
    clearcoat: 1.0,
  });
  const cyanLed = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.2,
  });

  // Wide low sculpted body
  const baseBody = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.38, 4.32), obsidianPaint);
  baseBody.position.set(0, 0.46, 0);
  baseBody.castShadow = true;
  leanPivot.add(baseBody);

  // Sloped wedge nose
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.24, 1.48), obsidianPaint);
  nose.position.set(0, 0.56, -1.46);
  nose.rotation.x = 0.14;
  nose.castShadow = true;
  leanPivot.add(nose);

  // Rear haunches & mid-engine louvered deck
  const engineDeck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 1.38), obsidianPaint);
  engineDeck.position.set(0, 0.76, 1.24);
  engineDeck.rotation.x = -0.08;
  engineDeck.castShadow = true;
  leanPivot.add(engineDeck);

  // Twin gold center racing stripes
  [-0.14, 0.14].forEach((gx) => {
    const sFront = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 1.46), goldPaint);
    sFront.position.set(gx, 0.69, -1.44);
    sFront.rotation.x = 0.14;
    leanPivot.add(sFront);

    const sRear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 1.25), goldPaint);
    sRear.position.set(gx, 0.92, 1.22);
    sRear.rotation.x = -0.08;
    leanPivot.add(sRear);
  });

  // Teardrop glossy fighter-jet canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.4, 1.72), canopyGlass);
  canopy.position.set(0, 0.88, -0.08);
  leanPivot.add(canopy);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.09, 1.18), obsidianPaint);
  roofCap.position.set(0, 1.09, 0.02);
  roofCap.castShadow = true;
  leanPivot.add(roofCap);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 0.06), canopyGlass);
  windshield.position.set(0, 0.88, -0.96);
  windshield.rotation.x = 0.82;
  leanPivot.add(windshield);

  // Gold side aero skirts & aggressive air intake blades
  [-1.02, 1.02].forEach((sx) => {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 2.5), goldPaint);
    skirt.position.set(sx, 0.24, 0);
    leanPivot.add(skirt);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.65), goldPaint);
    blade.position.set(sx > 0 ? 0.97 : -0.97, 0.62, 0.42);
    leanPivot.add(blade);
  });

  // Carbon + Gold GT Rear Wing Spoiler
  [-0.58, 0.58].forEach((px) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.22), goldPaint);
    strut.position.set(px, 1.04, 1.82);
    strut.rotation.x = -0.22;
    leanPivot.add(strut);
  });
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.07, 0.36), obsidianPaint);
  wing.position.set(0, 1.24, 1.88);
  wing.rotation.x = 0.09;
  wing.castShadow = true;
  leanPivot.add(wing);

  [-0.99, 0.99].forEach((ex) => {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.4), goldPaint);
    endplate.position.set(ex, 1.22, 1.88);
    leanPivot.add(endplate);
  });

  // Front gold aero splitter & LED headlights
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.07, 0.28), goldPaint);
  splitter.position.set(0, 0.22, -2.14);
  leanPivot.add(splitter);

  [-0.68, 0.68].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), cyanLed);
    hl.position.set(hx, 0.5, -2.18);
    leanPivot.add(hl);
  });

  // Signature twin-layer rear LED strip (red + electric gold-cyan)
  const tailRed = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.09, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xff1e42, emissive: 0xef4444, emissiveIntensity: 2.3 })
  );
  tailRed.position.set(0, 0.68, 2.17);
  leanPivot.add(tailRed);

  const exhaustGlow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.08), cyanLed);
  exhaustGlow.position.set(0, 0.36, 2.17);
  leanPivot.add(exhaustGlow);

  // Subtle gold underglow active at night
  const ugGeo = new THREE.PlaneGeometry(2.25, 4.3);
  ugGeo.rotateX(-Math.PI / 2);
  const underglow = new THREE.Mesh(
    ugGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  underglow.position.y = 0.04;
  underglow.visible = false;
  root.add(underglow);

  const sirenBeacon = new THREE.Mesh(
    new THREE.RingGeometry(1.48, 1.94, 28),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  sirenBeacon.rotation.x = -Math.PI / 2;
  sirenBeacon.position.y = 0.06;
  sirenBeacon.visible = false;
  root.add(sirenBeacon);

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon, underglow };
  return root;
}

