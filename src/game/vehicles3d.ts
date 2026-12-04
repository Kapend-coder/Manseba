import * as THREE from 'three';
import { AnimatedActorUserData } from './models3d';
import { createCartoonFaceTexture, createReflectiveVestTexture } from './textures3d';

/**
 * Helper: extrude a 2D automotive side profile (z from front - to rear +, y height)
 * centered along world X with smooth realistic bevels.
 */
function createSideProfileGeo(
  points: Array<[number, number]>,
  width: number,
  bevel = 0.08,
  bevelSegments = 3
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.04, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.72,
    bevelSegments,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  // rotateY(-PI/2): x_2d -> world z (front stays -Z, rear stays +Z), depth -> world x
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function addContactShadow(
  parent: THREE.Group,
  shadowMap: THREE.Texture,
  width: number,
  depth: number,
  opacity = 0.62
): void {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.022;
  parent.add(mesh);
}

function addDetailedCarWheel(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  radius: number,
  width: number,
  wheels: THREE.Object3D[],
  rimColor = 0xe2e8f0,
  spokes = 5,
  isOffroad = false
): void {
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(x, y, z);

  // Matte rubber tire carcass (rounded torus shoulder + wide flat tread core)
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0e1116,
    roughness: 0.92,
    metalness: 0.03,
  });
  const tubeR = Math.min(radius * (isOffroad ? 0.34 : 0.27), width * 0.44);
  const treadGeo = new THREE.TorusGeometry(radius - tubeR * 0.74, tubeR, 12, 26);
  treadGeo.rotateY(Math.PI / 2);
  const tread = new THREE.Mesh(treadGeo, tireMat);
  tread.castShadow = true;
  wheelGroup.add(tread);

  const sidewallGeo = new THREE.CylinderGeometry(radius * 0.88, radius * 0.88, width * 0.84, 22);
  sidewallGeo.rotateZ(Math.PI / 2);
  wheelGroup.add(new THREE.Mesh(sidewallGeo, tireMat));

  // Recessed dark brake barrel
  const barrelGeo = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width * 0.9, 18);
  barrelGeo.rotateZ(Math.PI / 2);
  wheelGroup.add(
    new THREE.Mesh(
      barrelGeo,
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65, metalness: 0.5 })
    )
  );

  // Ventilated brake rotor disc visible inside spokes
  const sideSign = x >= 0 ? 1 : -1;
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, 0.03, 18);
  rotorGeo.rotateZ(Math.PI / 2);
  const rotor = new THREE.Mesh(
    rotorGeo,
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.88 })
  );
  rotor.position.x = sideSign * width * 0.14;
  wheelGroup.add(rotor);

  // Outer machined alloy lip ring
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: rimColor,
    roughness: 0.16,
    metalness: 0.92,
    clearcoat: 0.85,
  });
  const lipGeo = new THREE.TorusGeometry(radius * 0.58, 0.026, 8, 24);
  lipGeo.rotateY(Math.PI / 2);
  const outerLip = new THREE.Mesh(lipGeo, rimMat);
  outerLip.position.x = sideSign * width * 0.43;
  wheelGroup.add(outerLip);

  // Sculpted alloy spokes (visible rotation as car speeds along)
  const spokeGeo = new THREE.BoxGeometry(width * 0.16, radius * 1.12, radius * 0.12);
  for (let i = 0; i < spokes; i++) {
    const sp = new THREE.Mesh(spokeGeo, rimMat);
    sp.position.x = sideSign * width * 0.38;
    sp.rotation.x = (i * Math.PI) / spokes;
    wheelGroup.add(sp);
  }

  // Center hub & lug nut cap
  const capGeo = new THREE.CylinderGeometry(radius * 0.16, radius * 0.18, width * 0.22, 12);
  capGeo.rotateZ(Math.PI / 2);
  const cap = new THREE.Mesh(
    capGeo,
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.85 })
  );
  cap.position.x = sideSign * width * 0.4;
  wheelGroup.add(cap);

  parent.add(wheelGroup);
  wheels.push(wheelGroup);
}

function addDetailedMotoWheel(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  outerRadius: number,
  tubeRadius: number,
  wheels: THREE.Object3D[],
  rimColor = 0xe2e8f0,
  isSport = false
): void {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);

  // Matte black rounded rubber motorcycle tire
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0d1015,
    roughness: 0.9,
    metalness: 0.04,
  });
  const tireGeo = new THREE.TorusGeometry(outerRadius - tubeRadius, tubeRadius, 14, 28);
  tireGeo.rotateY(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wg.add(tire);

  // Inner tire bead
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: rimColor,
    roughness: 0.15,
    metalness: 0.94,
    clearcoat: 0.9,
  });
  const rimR = outerRadius - tubeRadius * 1.82;
  const rimRing = new THREE.TorusGeometry(rimR, isSport ? 0.028 : 0.024, 10, 26);
  rimRing.rotateY(Math.PI / 2);
  wg.add(new THREE.Mesh(rimRing, rimMat));

  // Center axle hub
  const hubGeo = new THREE.CylinderGeometry(0.068, 0.068, tubeRadius * 1.85, 14);
  hubGeo.rotateZ(Math.PI / 2);
  wg.add(new THREE.Mesh(hubGeo, rimMat));

  // Brake disc rotor + colored caliper detail
  const discGeo = new THREE.CylinderGeometry(rimR * 0.68, rimR * 0.68, 0.018, 18);
  discGeo.rotateZ(Math.PI / 2);
  const disc = new THREE.Mesh(
    discGeo,
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.9 })
  );
  disc.position.x = -tubeRadius * 0.72;
  wg.add(disc);

  if (isSport) {
    const spokeGeo = new THREE.BoxGeometry(tubeRadius * 0.85, rimR * 1.94, 0.042);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.rotation.x = (i * Math.PI) / 5;
      wg.add(sp);
    }
  } else {
    // Classic crisp wire spokes for Moto Wewa
    const spokeGeo = new THREE.CylinderGeometry(0.009, 0.009, rimR * 1.96, 5);
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.rotation.x = (i * Math.PI) / 8;
      wg.add(sp);
    }
  }

  parent.add(wg);
  wheels.push(wg);
}

function makeSirenRing(innerR: number, outerR: number): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(innerR, outerR, 28),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.84,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  ring.visible = false;
  return ring;
}

/**
 * Detailed Sculpted Sedan / DRC Yellow-Blue Taxi
 */
export function buildDetailedTaxiOrSedan3D(
  shadowMap: THREE.Texture,
  colorHex: string,
  isTaxi: boolean,
  isPlayer: boolean
): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.45, 4.55, 0.62);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  const wheelCoords: Array<[number, number, number]> = [
    [-0.86, 0.34, -1.26],
    [0.86, 0.34, -1.26],
    [-0.86, 0.34, 1.24],
    [0.86, 0.34, 1.24],
  ];
  wheelCoords.forEach(([x, y, z]) => addDetailedCarWheel(leanPivot, x, y, z, 0.34, 0.25, wheels));

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.14,
    metalness: 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const stripeColor = colorHex.toUpperCase() === '#1D4ED8' ? 0xfacc15 : 0x1d4ed8;
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: stripeColor,
    roughness: 0.2,
    metalness: 0.4,
    clearcoat: 0.88,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x11161f,
    roughness: 0.72,
    metalness: 0.22,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.96,
    clearcoat: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a1424,
    roughness: 0.04,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.6,
  });

  // 1. Sculpted beveled lower sedan body (sloped aerodynamic nose -> hood -> beltline -> trunk lip)
  const lowerGeo = createSideProfileGeo(
    [
      [-2.02, 0.34],
      [-2.04, 0.56],
      [-1.88, 0.78],
      [-0.88, 0.94],
      [1.22, 0.96],
      [1.92, 0.9],
      [2.02, 0.72],
      [1.98, 0.36],
      [1.62, 0.3],
      [-1.65, 0.3],
    ],
    1.78,
    0.09,
    3
  );
  const lowerBody = new THREE.Mesh(lowerGeo, bodyPaint);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  leanPivot.add(lowerBody);

  // 2. Sculpted beveled greenhouse cabin (tapered inward for realistic sedan silhouette)
  const cabinGeo = createSideProfileGeo(
    [
      [-0.86, 0.9],
      [-0.32, 1.46],
      [0.62, 1.46],
      [1.28, 0.92],
    ],
    1.46,
    0.07,
    3
  );
  const cabin = new THREE.Mesh(cabinGeo, bodyPaint);
  cabin.castShadow = true;
  leanPivot.add(cabin);

  // 3. Reflective tinted glass wrap (slightly extruded proud of pillars)
  const glassGeo = createSideProfileGeo(
    [
      [-0.78, 0.97],
      [-0.3, 1.4],
      [0.58, 1.4],
      [1.2, 0.97],
    ],
    1.5,
    0.03,
    2
  );
  const sideGlass = new THREE.Mesh(glassGeo, glassMat);
  leanPivot.add(sideGlass);

  // Crisp front windshield & rear fastback glass planes for strong specular sky reflection
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.58, 0.04), glassMat);
  windshield.position.set(0, 1.19, -0.61);
  windshield.rotation.x = 0.74;
  leanPivot.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.56, 0.04), glassMat);
  rearGlass.position.set(0, 1.2, 0.94);
  rearGlass.rotation.x = -0.82;
  leanPivot.add(rearGlass);

  // B-pillars, side mirrors on stalks, chrome door handles, lower rocker skirts
  [-0.76, 0.76].forEach((sx) => {
    const sign = sx > 0 ? 1 : -1;
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.1), trimMat);
    bPillar.position.set(sx, 1.19, 0.14);
    leanPivot.add(bPillar);

    const aTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.07), bodyPaint);
    aTrim.position.set(sign * 0.71, 1.2, -0.58);
    aTrim.rotation.x = 0.74;
    leanPivot.add(aTrim);

    const cTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.11), bodyPaint);
    cTrim.position.set(sign * 0.71, 1.2, 0.92);
    cTrim.rotation.x = -0.82;
    leanPivot.add(cTrim);

    // Rearview mirror + stalk
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.05), trimMat);
    stalk.position.set(sign * 0.88, 1.0, -0.62);
    leanPivot.add(stalk);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.11), bodyPaint);
    mirrorCap.position.set(sign * 0.97, 1.02, -0.6);
    leanPivot.add(mirrorCap);

    // Chrome door handles (front & rear doors)
    [-0.18, 0.52].forEach((hz) => {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.036, 0.16), chromeMat);
      handle.position.set(sign * 0.91, 0.8, hz);
      leanPivot.add(handle);
    });

    // Lower side rocker trim
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 1.72), trimMat);
    skirt.position.set(sign * 0.88, 0.31, 0);
    leanPivot.add(skirt);
  });

  // Sculpted wheel-arch brows
  wheelCoords.forEach(([wx, , wz]) => {
    const sign = wx > 0 ? 1 : -1;
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.41, 0.048, 6, 14, Math.PI),
      trimMat
    );
    arch.rotation.y = Math.PI / 2;
    arch.position.set(sign * 0.88, 0.36, wz);
    leanPivot.add(arch);
  });

  // DRC Yellow-Blue taxi livery stripes + illuminated roof TAXI box
  if (isTaxi) {
    const beltStripe = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.14, 3.68), accentMat);
    beltStripe.position.set(0, 0.64, 0.0);
    leanPivot.add(beltStripe);

    const hoodBand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.02, 0.88), accentMat);
    hoodBand.position.set(0, 0.9, -1.36);
    hoodBand.rotation.x = 0.14;
    leanPivot.add(hoodBand);

    const taxiBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.26), accentMat);
    taxiBase.position.set(0, 1.54, 0.08);
    leanPivot.add(taxiBase);

    const taxiSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.15, 0.22),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      })
    );
    taxiSign.position.set(0, 1.63, 0.08);
    leanPivot.add(taxiSign);
  }

  // Front & rear molded bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.2), trimMat);
  frontBumper.position.set(0, 0.36, -2.01);
  leanPivot.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.22, 0.2), trimMat);
  rearBumper.position.set(0, 0.38, 1.99);
  leanPivot.add(rearBumper);

  // Slatted chrome front grille + lower intake
  const grilleBg = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.06), trimMat);
  grilleBg.position.set(0, 0.61, -2.06);
  leanPivot.add(grilleBg);
  [-0.06, 0, 0.06].forEach((gy) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.025, 0.07), chromeMat);
    slat.position.set(0, 0.61 + gy, -2.07);
    leanPivot.add(slat);
  });

  // License plates (front & rear)
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.03), plateMat);
  plateF.position.set(0, 0.37, -2.11);
  leanPivot.add(plateF);
  const plateR = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.03), plateMat);
  plateR.position.set(0, 0.56, 2.08);
  leanPivot.add(plateR);

  // Headlights (bright LED projector + amber turn corner) & wraparound taillights
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 2.0,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.1,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.85,
  });
  [-0.64, 0.64].forEach((lx) => {
    const sign = lx > 0 ? 1 : -1;
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headMat);
    hl.position.set(lx, 0.64, -2.04);
    leanPivot.add(hl);

    const blinker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.09), amberMat);
    blinker.position.set(sign * 0.81, 0.64, -2.01);
    leanPivot.add(blinker);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.08), tailMat);
    tl.position.set(lx * 1.02, 0.72, 2.05);
    leanPivot.add(tl);

    const revLight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.09), plateMat);
    revLight.position.set(lx * 0.85, 0.69, 2.05);
    leanPivot.add(revLight);
  });

  // Chrome exhaust pipe
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.22, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.56, 0.26, 2.09);
  leanPivot.add(exhaust);

  const sirenBeacon = isPlayer ? makeSirenRing(1.3, 1.72) : undefined;
  if (sirenBeacon) root.add(sirenBeacon);

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon };
  return root;
}

/**
 * Detailed Sculpted 4x4 / Camionnette (DRC Blue & Yellow off-road SUV)
 */
export function buildDetailedSuv3D(shadowMap: THREE.Texture, isPlayer: boolean): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.7, 4.85, 0.65);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  const wheelCoords: Array<[number, number, number]> = [
    [-0.96, 0.43, -1.36],
    [0.96, 0.43, -1.36],
    [-0.96, 0.43, 1.34],
    [0.96, 0.43, 1.34],
  ];
  wheelCoords.forEach(([x, y, z]) =>
    addDetailedCarWheel(leanPivot, x, y, z, 0.43, 0.32, wheels, 0xdbeafe, 6, true)
  );

  const suvPaint = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.16,
    metalness: 0.56,
    clearcoat: 0.96,
    clearcoatRoughness: 0.08,
  });
  const yellowAccent = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.85,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x161d29,
    roughness: 0.52,
    metalness: 0.68,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.14,
    metalness: 0.95,
    clearcoat: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x091322,
    roughness: 0.05,
    metalness: 0.28,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });

  // 1. Sculpted beveled 4x4 lower hull
  const lowerGeo = createSideProfileGeo(
    [
      [-2.08, 0.44],
      [-2.1, 0.92],
      [-1.92, 1.09],
      [-0.96, 1.14],
      [1.96, 1.14],
      [2.08, 1.04],
      [2.08, 0.48],
      [1.72, 0.38],
      [-1.72, 0.38],
    ],
    1.94,
    0.08,
    3
  );
  const lowerBody = new THREE.Mesh(lowerGeo, suvPaint);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  leanPivot.add(lowerBody);

  // Sculpted hood power-bulge
  const hoodBulge = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.09, 0.98), suvPaint);
  hoodBulge.position.set(0, 1.19, -1.42);
  hoodBulge.rotation.x = 0.05;
  leanPivot.add(hoodBulge);

  // 2. Sculpted beveled SUV greenhouse
  const cabinGeo = createSideProfileGeo(
    [
      [-0.96, 1.1],
      [-0.64, 1.76],
      [1.68, 1.76],
      [1.96, 1.1],
    ],
    1.68,
    0.07,
    3
  );
  const cabin = new THREE.Mesh(cabinGeo, suvPaint);
  cabin.castShadow = true;
  leanPivot.add(cabin);

  // Reflective tinted side windows + front windshield + rear tailgate window
  const sideGlassGeo = createSideProfileGeo(
    [
      [-0.86, 1.17],
      [-0.58, 1.69],
      [1.6, 1.69],
      [1.82, 1.17],
    ],
    1.72,
    0.025,
    2
  );
  leanPivot.add(new THREE.Mesh(sideGlassGeo, glassMat));

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.64, 0.04), glassMat);
  windshield.position.set(0, 1.44, -0.82);
  windshield.rotation.x = 0.46;
  leanPivot.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.54, 0.04), glassMat);
  rearGlass.position.set(0, 1.44, 1.84);
  rearGlass.rotation.x = -0.36;
  leanPivot.add(rearGlass);

  // Yellow DRC side stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 3.86), yellowAccent);
  stripe.position.set(0, 0.78, 0);
  leanPivot.add(stripe);

  // Wheel-arch flares + chrome side running boards
  wheelCoords.forEach(([wx, , wz]) => {
    const sign = wx > 0 ? 1 : -1;
    const flare = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.068, 7, 16, Math.PI),
      steelMat
    );
    flare.rotation.y = Math.PI / 2;
    flare.position.set(sign * 0.96, 0.45, wz);
    leanPivot.add(flare);
  });

  [-0.87, 0.87].forEach((sx) => {
    const sign = sx > 0 ? 1 : -1;
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 1.76), chromeMat);
    step.position.set(sign * 1.0, 0.36, 0);
    leanPivot.add(step);

    // Pillars (B, C, D)
    [-0.02, 0.78, 1.54].forEach((pz, i) => {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.56, i === 2 ? 0.16 : 0.11),
        i === 0 ? steelMat : suvPaint
      );
      p.position.set(sx, 1.43, pz);
      leanPivot.add(p);
    });

    // Side mirrors on stalks
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), steelMat);
    stalk.position.set(sign * 0.98, 1.18, -0.74);
    leanPivot.add(stalk);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.12), suvPaint);
    mirror.position.set(sign * 1.08, 1.22, -0.72);
    leanPivot.add(mirror);

    // Roof rails
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 2.08), steelMat);
    rail.position.set(sign * 0.7, 1.84, 0.48);
    leanPivot.add(rail);
  });

  // Expedition roof rack + bright LED lightbar
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.06, 1.84), steelMat);
  rack.position.set(0, 1.88, 0.48);
  leanPivot.add(rack);
  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.09, 0.12),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 1.8,
    })
  );
  lightBar.position.set(0, 1.86, -0.48);
  leanPivot.add(lightBar);

  // Heavy tubular front bull-bar + multi-slat chrome grille
  const bullTop = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.64, 10), steelMat);
  bullTop.rotation.z = Math.PI / 2;
  bullTop.position.set(0, 0.88, -2.22);
  leanPivot.add(bullTop);
  const bullMid = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.24, 0.18), steelMat);
  bullMid.position.set(0, 0.56, -2.18);
  leanPivot.add(bullMid);
  [-0.5, 0.5].forEach((bx) => {
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.12), steelMat);
    upright.position.set(bx, 0.72, -2.2);
    leanPivot.add(upright);
  });

  const grilleBg = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.28, 0.06), steelMat);
  grilleBg.position.set(0, 0.88, -2.13);
  leanPivot.add(grilleBg);
  [-0.08, 0, 0.08].forEach((gy) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.032, 0.07), chromeMat);
    slat.position.set(0, 0.88 + gy, -2.14);
    leanPivot.add(slat);
  });

  // Tailgate mounted full-size spare tire with yellow hard cover
  const spareTire = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.12, 10, 22),
    new THREE.MeshStandardMaterial({ color: 0x0e1116, roughness: 0.9 })
  );
  spareTire.position.set(0, 0.96, 2.2);
  leanPivot.add(spareTire);
  const spareCover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.2, 18),
    yellowAccent
  );
  spareCover.rotation.x = Math.PI / 2;
  spareCover.position.set(0, 0.96, 2.21);
  leanPivot.add(spareCover);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 0.24), steelMat);
  rearBumper.position.set(0, 0.46, 2.13);
  leanPivot.add(rearBumper);

  // Headlights, taillights & dual chrome exhaust tips
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 2.0,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.85,
  });
  [-0.72, 0.72].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.08), headMat);
    hl.position.set(lx, 0.89, -2.12);
    leanPivot.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.08), tailMat);
    tl.position.set(lx * 1.12, 0.92, 2.12);
    leanPivot.add(tl);

    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.24, 10), chromeMat);
    ex.rotation.x = Math.PI / 2;
    ex.position.set(lx * 0.76, 0.34, 2.2);
    leanPivot.add(ex);
  });

  const sirenBeacon = isPlayer ? makeSirenRing(1.45, 1.92) : undefined;
  if (sirenBeacon) root.add(sirenBeacon);

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon };
  return root;
}

/**
 * Detailed Sculpted Bus Hiace (DRC Blue & Yellow commuter minibus)
 */
export function buildDetailedHiace3D(shadowMap: THREE.Texture): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.55, 4.75, 0.62);

  const wheels: THREE.Object3D[] = [];
  [
    [-0.88, 0.36, -1.32],
    [0.88, 0.36, -1.32],
    [-0.88, 0.36, 1.32],
    [0.88, 0.36, 1.32],
  ].forEach(([x, y, z]) => addDetailedCarWheel(root, x, y, z, 0.36, 0.26, wheels));

  const blueMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.22,
    metalness: 0.42,
    clearcoat: 0.85,
  });
  const yellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.28,
    clearcoat: 0.9,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x141923, roughness: 0.72 });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.16,
    metalness: 0.94,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x091322,
    roughness: 0.05,
    metalness: 0.25,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
  });

  // Sculpted beveled lower blue apron
  const lowerGeo = createSideProfileGeo(
    [
      [-2.14, 0.36],
      [-2.14, 0.98],
      [2.12, 0.98],
      [2.12, 0.36],
    ],
    1.86,
    0.07,
    3
  );
  const lower = new THREE.Mesh(lowerGeo, blueMat);
  lower.castShadow = true;
  root.add(lower);

  // Sculpted beveled upper yellow coach with sloped cab-over nose & rounded roof crown
  const upperGeo = createSideProfileGeo(
    [
      [-2.1, 0.96],
      [-1.82, 1.84],
      [-1.56, 1.94],
      [1.82, 1.94],
      [2.06, 1.8],
      [2.1, 0.96],
    ],
    1.8,
    0.08,
    3
  );
  const upper = new THREE.Mesh(upperGeo, yellowMat);
  upper.castShadow = true;
  root.add(upper);

  // Flush sloped front windshield, side window ribbon & rear hatch glass
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.64, 0.05), glassMat);
  frontGlass.position.set(0, 1.44, -2.01);
  frontGlass.rotation.x = 0.28;
  root.add(frontGlass);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 0.05), glassMat);
  rearGlass.position.set(0, 1.44, 2.1);
  root.add(rearGlass);

  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.83, 0.52, 3.44), glassMat);
  sideGlass.position.set(0, 1.44, 0.08);
  root.add(sideGlass);

  [-0.92, 0.92].forEach((sx) => {
    const sign = sx > 0 ? 1 : -1;
    [-1.12, -0.25, 0.65, 1.52].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.54, 0.11), trimMat);
      pillar.position.set(sx, 1.44, pz);
      root.add(pillar);
    });
    // Tall commuter rearview mirrors
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.1), trimMat);
    mirror.position.set(sign * 1.03, 1.32, -1.86);
    root.add(mirror);
  });

  // Bumpers, chrome grille, roof luggage rack + cargo parcel
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.2), trimMat);
  bumperF.position.set(0, 0.36, -2.16);
  root.add(bumperF);
  const bumperR = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.2), trimMat);
  bumperR.position.set(0, 0.36, 2.15);
  root.add(bumperR);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.07), chromeMat);
  grille.position.set(0, 0.72, -2.17);
  root.add(grille);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.1, 2.55), trimMat);
  rack.position.set(0, 2.02, 0.22);
  root.add(rack);
  const parcel = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.24, 1.08),
    new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.82 })
  );
  parcel.position.set(0, 2.18, 0.42);
  root.add(parcel);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 1.8,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.7,
  });
  [-0.72, 0.72].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), headMat);
    hl.position.set(lx, 0.72, -2.16);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.08), tailMat);
    tl.position.set(lx * 1.06, 0.86, 2.15);
    root.add(tl);
  });

  (root.userData as AnimatedActorUserData) = { wheels };
  return root;
}

/**
 * Detailed Realistic Moto Wewa (DRC Blue & Yellow + cartoon motard + player name on vest)
 */
export function buildDetailedMotoWewa3D(
  shadowMap: THREE.Texture,
  isPlayer: boolean,
  riderName = 'WEWA'
): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 1.45, 2.8, 0.62);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  addDetailedMotoWheel(leanPivot, 0, 0.37, -0.88, 0.37, 0.09, wheels, 0xe2e8f0, false);
  addDetailedMotoWheel(leanPivot, 0, 0.38, 0.86, 0.38, 0.105, wheels, 0xe2e8f0, false);

  const bluePaint = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.14,
    metalness: 0.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const yellowPaint = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.38,
    clearcoat: 0.92,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.45,
    metalness: 0.75,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.96,
    clearcoat: 0.9,
  });
  const engineMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.34,
    metalness: 0.82,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x14161a,
    roughness: 0.82,
    metalness: 0.06,
  });

  // Curved front & rear mudguard fenders hugging the tires
  const frontFender = new THREE.Mesh(
    new THREE.TorusGeometry(0.41, 0.055, 8, 16, Math.PI * 0.58),
    yellowPaint
  );
  frontFender.rotation.y = Math.PI / 2;
  frontFender.rotation.z = Math.PI * 0.22;
  frontFender.position.set(0, 0.37, -0.88);
  leanPivot.add(frontFender);

  const rearFender = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.06, 8, 16, Math.PI * 0.55),
    bluePaint
  );
  rearFender.rotation.y = Math.PI / 2;
  rearFender.rotation.z = Math.PI * 0.12;
  rearFender.position.set(0, 0.38, 0.86);
  leanPivot.add(rearFender);

  // Twin telescopic chrome front forks + triple clamp
  [-0.13, 0.13].forEach((fx) => {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.82, 10), chromeMat);
    fork.position.set(fx, 0.72, -0.73);
    fork.rotation.x = 0.34;
    leanPivot.add(fork);

    const gaiter = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 8), frameMat);
    gaiter.position.set(fx, 0.62, -0.77);
    gaiter.rotation.x = 0.34;
    leanPivot.add(gaiter);
  });
  const tripleClamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.12), frameMat);
  tripleClamp.position.set(0, 1.06, -0.58);
  leanPivot.add(tripleClamp);

  // Rear swingarm + dual red/chrome coil shock absorbers
  [-0.14, 0.14].forEach((sx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.68), frameMat);
    arm.position.set(sx, 0.4, 0.54);
    leanPivot.add(arm);

    const shock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.46, 8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.65 })
    );
    shock.position.set(sx, 0.62, 0.68);
    shock.rotation.x = -0.32;
    leanPivot.add(shock);
  });

  // Sculpted tubular frame + finned air-cooled engine block
  const engineCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.38), engineMat);
  engineCore.position.set(0, 0.46, -0.02);
  engineCore.castShadow = true;
  leanPivot.add(engineCore);

  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.24), frameMat);
    fin.position.set(0, 0.5 + i * 0.052, -0.06);
    leanPivot.add(fin);
  }

  // Sculpted beveled teardrop fuel tank + yellow side racing stripes
  const tankGeo = createSideProfileGeo(
    [
      [-0.56, 0.78],
      [-0.48, 0.99],
      [-0.22, 1.04],
      [0.06, 0.92],
      [0.06, 0.76],
    ],
    0.42,
    0.07,
    3
  );
  const tank = new THREE.Mesh(tankGeo, bluePaint);
  tank.castShadow = true;
  leanPivot.add(tank);

  [-0.22, 0.22].forEach((tx) => {
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.36), yellowPaint);
    badge.position.set(tx, 0.89, -0.25);
    leanPivot.add(badge);
  });

  // Side battery fairings
  const sideCover = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.42), yellowPaint);
  sideCover.position.set(0, 0.72, 0.22);
  leanPivot.add(sideCover);

  // Sculpted stepped stitched leather saddle
  const seatGeo = createSideProfileGeo(
    [
      [0.02, 0.78],
      [0.04, 0.88],
      [0.42, 0.89],
      [0.52, 0.95],
      [0.86, 0.94],
      [0.88, 0.8],
    ],
    0.34,
    0.045,
    2
  );
  const seat = new THREE.Mesh(seatGeo, leatherMat);
  seat.castShadow = true;
  leanPivot.add(seat);

  // Chrome rear cargo rack
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.28), chromeMat);
  rack.position.set(0, 0.9, 1.0);
  leanPivot.add(rack);

  // Long sculpted chrome exhaust muffler with header pipe
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.94, 12), chromeMat);
  muffler.rotation.x = Math.PI / 2 - 0.1;
  muffler.position.set(0.22, 0.42, 0.56);
  leanPivot.add(muffler);

  // Handlebars, rubber grips, twin analog dials & mirrors
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 8), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.14, -0.55);
  leanPivot.add(handlebar);

  [-0.36, 0.36].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 8), leatherMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 1.14, -0.55);
    leanPivot.add(grip);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), chromeMat);
    stem.position.set(gx * 0.75, 1.24, -0.56);
    leanPivot.add(stem);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.03), frameMat);
    mirror.position.set(gx * 0.85, 1.33, -0.56);
    leanPivot.add(mirror);
  });

  // Classic round chrome headlight with bright LED lens + nose cowl
  const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.16, 16), chromeMat);
  hlHousing.rotation.x = Math.PI / 2;
  hlHousing.position.set(0, 0.98, -0.82);
  leanPivot.add(hlHousing);
  const hlLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.098, 16),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef9c3,
      emissiveIntensity: 2.3,
    })
  );
  hlLens.rotation.y = Math.PI;
  hlLens.position.set(0, 0.98, -0.905);
  leanPivot.add(hlLens);

  // Rear red tail light & amber blinkers
  const tailLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.09, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xef4444, emissiveIntensity: 2.1 })
  );
  tailLight.position.set(0, 0.82, 1.12);
  leanPivot.add(tailLight);

  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.3,
  });
  [-0.17, 0.17].forEach((bx) => {
    const blkR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), amberMat);
    blkR.position.set(bx, 0.82, 1.09);
    leanPivot.add(blkR);
    const blkF = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), amberMat);
    blkF.position.set(bx * 1.1, 0.98, -0.8);
    leanPivot.add(blkF);
  });

  // Articulated Motard Rider with reflective vest (player name on back) & open-face helmet
  const rider = new THREE.Group();
  rider.position.set(0, 0.92, 0.24);
  rider.rotation.x = -0.14;
  leanPivot.add(rider);

  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.62 });
  const vestTex = createReflectiveVestTexture(isPlayer ? riderName || 'WEWA' : 'WEWA');
  const vestBackMat = new THREE.MeshStandardMaterial({
    map: vestTex,
    roughness: 0.35,
    emissive: 0xfacc15,
    emissiveMap: vestTex,
    emissiveIntensity: 0.3,
  });
  const vestFrontMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.4,
    emissive: 0xfacc15,
    emissiveIntensity: 0.12,
  });

  // Pelvis / seated hips
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.28), jeansMat);
  hips.position.set(0, 0.02, 0);
  rider.add(hips);

  // Torso with reflective vest + custom name on back (+Z face is index 4)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.26), [
    vestFrontMat,
    vestFrontMat,
    vestFrontMat,
    vestFrontMat,
    vestBackMat,
    vestFrontMat,
  ]);
  torso.position.set(0, 0.34, 0);
  torso.castShadow = true;
  rider.add(torso);

  // Shoulders, angled arms & gloved hands reaching to grips
  [-0.27, 0.27].forEach((ax) => {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), jacketMat);
    shoulder.position.set(ax, 0.54, -0.02);
    rider.add(shoulder);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.34, 8), jacketMat);
    upperArm.position.set(ax * 1.08, 0.42, -0.2);
    upperArm.rotation.x = 1.05;
    rider.add(upperArm);

    const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.36, 8), jacketMat);
    foreArm.position.set(ax * 1.24, 0.3, -0.48);
    foreArm.rotation.x = 1.38;
    rider.add(foreArm);
  });

  // Bent legs + boots on footpegs
  [-0.22, 0.22].forEach((lx) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.07, 0.38, 8), jeansMat);
    thigh.position.set(lx, -0.08, -0.18);
    thigh.rotation.x = 1.1;
    rider.add(thigh);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.42, 8), jeansMat);
    calf.position.set(lx * 1.04, -0.34, -0.22);
    calf.rotation.x = -0.15;
    rider.add(calf);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.22), leatherMat);
    boot.position.set(lx * 1.04, -0.54, -0.26);
    rider.add(boot);
  });

  // Neck + Cartoon Head + Glossy Open-Face Helmet with visor
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.76, -0.02);
  headGroup.rotation.x = 0.12;
  rider.add(headGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.52 });
  const faceTex = createCartoonFaceTexture();
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 10), skinMat);
  neck.position.set(0, -0.14, 0);
  headGroup.add(neck);

  const headSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 16, 14),
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.45 })
  );
  headSphere.rotation.y = Math.PI;
  headGroup.add(headSphere);

  // Glossy open-face helmet shell (blue with yellow center racing stripe)
  const helmetShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.68),
    bluePaint
  );
  helmetShell.position.set(0, 0.02, 0.01);
  helmetShell.castShadow = true;
  headGroup.add(helmetShell);

  const hStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.26, 0.36),
    yellowPaint
  );
  hStripe.position.set(0, 0.12, 0.02);
  headGroup.add(hStripe);

  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.208, 14, 8, -Math.PI * 0.34, Math.PI * 0.68, 0.58, 0.55),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
    })
  );
  visor.rotation.y = Math.PI;
  visor.position.set(0, 0.02, 0);
  headGroup.add(visor);

  const sirenBeacon = isPlayer ? makeSirenRing(0.95, 1.32) : undefined;
  if (sirenBeacon) root.add(sirenBeacon);

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon };
  return root;
}

/**
 * Detailed Aerodynamic Superbike GT (ExtrudeGeometry racing fairing + gold rims + rider vest)
 */
export function buildDetailedSuperbike3D(
  shadowMap: THREE.Texture,
  riderName = 'WEWA'
): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 1.55, 2.95, 0.64);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  addDetailedMotoWheel(leanPivot, 0, 0.37, -0.92, 0.37, 0.105, wheels, 0xfacc15, true);
  addDetailedMotoWheel(leanPivot, 0, 0.39, 0.88, 0.39, 0.13, wheels, 0xfacc15, true);

  const rubyPaint = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.1,
    metalness: 0.66,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.36,
    metalness: 0.58,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.14,
    metalness: 0.92,
    clearcoat: 1.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.96,
  });
  const visorGlass = new THREE.MeshPhysicalMaterial({
    color: 0x020617,
    roughness: 0.04,
    metalness: 0.28,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });

  // Sculpted beveled aerodynamic shark-nose racing fairing & tail silhouette
  const fairingGeo = createSideProfileGeo(
    [
      [-1.16, 0.78],
      [-0.86, 1.06],
      [-0.48, 0.98],
      [-0.22, 1.06],
      [0.12, 0.88],
      [0.52, 0.88],
      [1.08, 1.06],
      [1.14, 0.96],
      [0.64, 0.74],
      [0.36, 0.34],
      [-0.68, 0.32],
      [-0.96, 0.58],
    ],
    0.5,
    0.075,
    3
  );
  const fairing = new THREE.Mesh(fairingGeo, rubyPaint);
  fairing.castShadow = true;
  leanPivot.add(fairing);

  // Lower carbon belly pan & gold racing side accents
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 1.02), carbonMat);
  belly.position.set(0, 0.34, -0.16);
  leanPivot.add(belly);

  [-0.26, 0.26].forEach((sx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, 0.96), goldMat);
    stripe.position.set(sx, 0.68, -0.32);
    stripe.rotation.x = -0.22;
    leanPivot.add(stripe);
  });

  // Inverted USD gold forks & carbon front fender
  [-0.14, 0.14].forEach((fx) => {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.74, 10), goldMat);
    fork.position.set(fx, 0.64, -0.78);
    fork.rotation.x = 0.34;
    leanPivot.add(fork);
  });
  const frontFender = new THREE.Mesh(
    new THREE.TorusGeometry(0.41, 0.055, 8, 14, Math.PI * 0.5),
    carbonMat
  );
  frontFender.rotation.y = Math.PI / 2;
  frontFender.rotation.z = Math.PI * 0.24;
  frontFender.position.set(0, 0.37, -0.92);
  leanPivot.add(frontFender);

  // Tinted bubble windscreen
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.04), visorGlass);
  screen.position.set(0, 1.15, -0.8);
  screen.rotation.x = 0.76;
  leanPivot.add(screen);

  // Dual upswept titanium exhaust mufflers
  [-0.23, 0.23].forEach((ex) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.82, 10), chromeMat);
    pipe.rotation.x = Math.PI / 2 - 0.3;
    pipe.position.set(ex, 0.56, 0.64);
    leanPivot.add(pipe);
  });

  // Aggressive twin LED headlights & LED tail bar
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.4,
  });
  [-0.13, 0.13].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.05), hlMat);
    hl.position.set(hx, 0.8, -1.16);
    leanPivot.add(hl);
  });
  const tailLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.06, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xef4444, emissiveIntensity: 2.3 })
  );
  tailLed.position.set(0, 1.0, 1.14);
  leanPivot.add(tailLed);

  // Crouched racing rider with custom reflective vest
  const rider = new THREE.Group();
  rider.position.set(0, 0.92, 0.24);
  rider.rotation.x = -0.38;
  leanPivot.add(rider);

  const vestTex = createReflectiveVestTexture(riderName || 'WEWA');
  const vestBack = new THREE.MeshStandardMaterial({
    map: vestTex,
    roughness: 0.34,
    emissive: 0xfacc15,
    emissiveMap: vestTex,
    emissiveIntensity: 0.32,
  });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.27), [
    carbonMat,
    carbonMat,
    carbonMat,
    carbonMat,
    vestBack,
    carbonMat,
  ]);
  torso.position.set(0, 0.28, 0);
  torso.castShadow = true;
  rider.add(torso);

  [-0.25, 0.25].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.54, 8), rubyPaint);
    arm.position.set(ax, 0.28, -0.26);
    arm.rotation.x = Math.PI / 2 - 0.16;
    rider.add(arm);
  });

  [-0.21, 0.21].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.5, 8), carbonMat);
    leg.position.set(lx, -0.18, 0.06);
    leg.rotation.x = 0.62;
    rider.add(leg);
  });

  // Full-face glossy racing helmet
  const helmet = new THREE.Group();
  helmet.position.set(0, 0.68, -0.05);
  helmet.rotation.x = 0.34;
  rider.add(helmet);
  helmet.add(new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), rubyPaint));
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.39, 0.39), goldMat);
  stripe.position.set(0, 0.04, 0);
  helmet.add(stripe);
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.216, 14, 10, -Math.PI * 0.36, Math.PI * 0.72, 0.72, 0.72),
    visorGlass
  );
  visor.rotation.y = Math.PI;
  helmet.add(visor);

  const ugGeo = new THREE.PlaneGeometry(1.15, 2.35);
  ugGeo.rotateX(-Math.PI / 2);
  const underglow = new THREE.Mesh(
    ugGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  underglow.position.y = 0.04;
  underglow.visible = false;
  root.add(underglow);

  const sirenBeacon = makeSirenRing(0.95, 1.35);
  root.add(sirenBeacon);

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon, underglow };
  return root;
}

/**
 * Detailed Open-Top Luxury Convertible (Décapotable)
 */
export function buildDetailedConvertible3D(shadowMap: THREE.Texture): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.6, 4.8, 0.64);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  [
    [-0.92, 0.35, -1.34],
    [0.92, 0.35, -1.34],
    [-0.92, 0.36, 1.32],
    [0.92, 0.36, 1.32],
  ].forEach(([x, y, z]) => addDetailedCarWheel(leanPivot, x, y, z, 0.35, 0.28, wheels, 0xf1f5f9, 5));

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.09,
    metalness: 0.7,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const goldTrim = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.14,
    metalness: 0.92,
    clearcoat: 1.0,
  });
  const leatherCream = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.58 });
  const dashDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.4 });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.1,
    metalness: 0.98,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.04,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.52,
  });

  // Sculpted beveled side flanks leaving cockpit open
  const sideGeo = createSideProfileGeo(
    [
      [-2.08, 0.3],
      [-2.1, 0.54],
      [-1.82, 0.78],
      [-0.64, 0.92],
      [0.88, 0.94],
      [1.98, 0.92],
      [2.08, 0.72],
      [2.02, 0.34],
    ],
    0.26,
    0.06,
    3
  );
  [-0.81, 0.81].forEach((sx) => {
    const flank = new THREE.Mesh(sideGeo, bodyPaint);
    flank.position.x = sx;
    flank.castShadow = true;
    leanPivot.add(flank);

    const sign = sx > 0 ? 1 : -1;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.06, 3.62), goldTrim);
    trim.position.set(sign * 0.95, 0.56, 0.0);
    leanPivot.add(trim);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.12), bodyPaint);
    mirror.position.set(sign * 1.02, 0.94, -0.54);
    leanPivot.add(mirror);
  });

  // Sculpted front hood, rear tonneau deck & chassis floor
  const hoodGeo = createSideProfileGeo(
    [
      [-2.08, 0.3],
      [-2.1, 0.54],
      [-1.8, 0.78],
      [-0.58, 0.92],
      [-0.58, 0.3],
    ],
    1.56,
    0.05,
    2
  );
  const hood = new THREE.Mesh(hoodGeo, bodyPaint);
  hood.castShadow = true;
  leanPivot.add(hood);

  const trunkGeo = createSideProfileGeo(
    [
      [0.82, 0.3],
      [0.82, 0.94],
      [1.98, 0.92],
      [2.08, 0.72],
      [2.02, 0.32],
    ],
    1.56,
    0.05,
    2
  );
  const trunk = new THREE.Mesh(trunkGeo, bodyPaint);
  trunk.castShadow = true;
  leanPivot.add(trunk);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 1.56), dashDark);
  floor.position.set(0, 0.42, 0.14);
  leanPivot.add(floor);

  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 1.24), goldTrim);
  hoodStripe.position.set(0, 0.87, -1.24);
  hoodStripe.rotation.x = 0.11;
  leanPivot.add(hoodStripe);

  const lipSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.18), goldTrim);
  lipSpoiler.position.set(0, 0.96, 1.98);
  leanPivot.add(lipSpoiler);

  // Cream leather interior: dashboard, console, 2 bucket seats, roll hoops
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 0.34), dashDark);
  dash.position.set(0, 0.84, -0.46);
  leanPivot.add(dash);

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 1.24), leatherCream);
  consoleBox.position.set(0, 0.64, 0.14);
  leanPivot.add(consoleBox);

  [-0.38, 0.38].forEach((sx) => {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.48), leatherCream);
    cushion.position.set(sx, 0.6, 0.2);
    leanPivot.add(cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.12), leatherCream);
    backrest.position.set(sx, 0.88, 0.46);
    backrest.rotation.x = -0.18;
    leanPivot.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.1), leatherCream);
    headrest.position.set(sx, 1.16, 0.52);
    leanPivot.add(headrest);

    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.026, 8, 16, Math.PI), chromeMat);
    hoop.position.set(sx, 0.96, 0.72);
    leanPivot.add(hoop);
  });

  // Steering wheel & cartoon driver inside open cockpit
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 16), dashDark);
  sw.position.set(-0.38, 0.92, -0.22);
  sw.rotation.x = 0.42;
  leanPivot.add(sw);

  const driver = new THREE.Group();
  driver.position.set(-0.38, 0.72, 0.2);
  leanPivot.add(driver);
  const shirt = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.36, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
  );
  shirt.position.set(0, 0.18, 0.06);
  driver.add(shirt);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.5 })
  );
  head.position.set(0, 0.48, 0.06);
  driver.add(head);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.158, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.85 })
  );
  hair.position.set(0, 0.5, 0.06);
  driver.add(hair);
  const shades = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.06, 0.06),
    new THREE.MeshPhysicalMaterial({ color: 0x020617, roughness: 0.04, clearcoat: 1.0 })
  );
  shades.position.set(0, 0.48, -0.07);
  driver.add(shades);

  // Raked chrome-framed convertible windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 0.04), glassMat);
  windshield.position.set(0, 1.08, -0.58);
  windshield.rotation.x = 0.66;
  leanPivot.add(windshield);
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.05, 0.065), chromeMat);
  topFrame.position.set(0, 1.29, -0.42);
  leanPivot.add(topFrame);
  [-0.84, 0.84].forEach((px) => {
    const ap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.065), chromeMat);
    ap.position.set(px, 1.08, -0.58);
    ap.rotation.x = 0.66;
    leanPivot.add(ap);
  });

  // Grille, splitter, diffuser, LED lights & quad exhaust
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.2, 0.08), chromeMat);
  grille.position.set(0, 0.52, -2.12);
  leanPivot.add(grille);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 0.22), dashDark);
  splitter.position.set(0, 0.28, -2.08);
  leanPivot.add(splitter);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.16, 0.22), dashDark);
  diffuser.position.set(0, 0.34, 2.04);
  leanPivot.add(diffuser);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.2,
  });
  [-0.68, 0.68].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.08), headMat);
    hl.position.set(lx, 0.62, -2.08);
    leanPivot.add(hl);
  });
  const tailBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.11, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xef4444, emissiveIntensity: 2.1 })
  );
  tailBar.position.set(0, 0.76, 2.09);
  leanPivot.add(tailBar);

  [-0.58, -0.44, 0.44, 0.58].forEach((ex) => {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8), chromeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, 0.32, 2.15);
    leanPivot.add(tip);
  });

  const ugGeo = new THREE.PlaneGeometry(2.15, 4.15);
  ugGeo.rotateX(-Math.PI / 2);
  const underglow = new THREE.Mesh(
    ugGeo,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  underglow.position.y = 0.04;
  underglow.visible = false;
  root.add(underglow);

  const sirenBeacon = makeSirenRing(1.42, 1.88);
  root.add(sirenBeacon);

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon, underglow };
  return root;
}

/**
 * Detailed Exotic Hypercar Légende V12 (Obsidian Black & 24k Gold sculpted wedge)
 */
export function buildDetailedHypercar3D(shadowMap: THREE.Texture): THREE.Group {
  const root = new THREE.Group();
  addContactShadow(root, shadowMap, 2.7, 4.9, 0.68);

  const leanPivot = new THREE.Group();
  root.add(leanPivot);

  const wheels: THREE.Object3D[] = [];
  [
    [-0.96, 0.35, -1.36],
    [0.96, 0.35, -1.36],
    [-0.98, 0.37, 1.34],
    [0.98, 0.37, 1.34],
  ].forEach(([x, y, z]) => addDetailedCarWheel(leanPivot, x, y, z, 0.36, 0.32, wheels, 0xfacc15, 5));

  const obsidianPaint = new THREE.MeshPhysicalMaterial({
    color: 0x0b1120,
    roughness: 0.07,
    metalness: 0.8,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });
  const goldPaint = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.13,
    metalness: 0.94,
    clearcoat: 1.0,
  });
  const canopyGlass = new THREE.MeshPhysicalMaterial({
    color: 0x020617,
    roughness: 0.03,
    metalness: 0.35,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
  });
  const cyanLed = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.3,
  });

  // Sculpted beveled wedge hypercar body
  const bodyGeo = createSideProfileGeo(
    [
      [-2.18, 0.24],
      [-2.16, 0.44],
      [-1.72, 0.68],
      [-0.86, 0.78],
      [0.48, 0.84],
      [1.36, 0.94],
      [2.12, 0.82],
      [2.16, 0.42],
      [1.92, 0.24],
    ],
    2.02,
    0.09,
    3
  );
  const body = new THREE.Mesh(bodyGeo, obsidianPaint);
  body.castShadow = true;
  leanPivot.add(body);

  // Sculpted teardrop jet canopy
  const canopyGeo = createSideProfileGeo(
    [
      [-1.08, 0.74],
      [-0.36, 1.14],
      [0.44, 1.14],
      [1.26, 0.86],
    ],
    1.34,
    0.06,
    3
  );
  leanPivot.add(new THREE.Mesh(canopyGeo, canopyGlass));

  // Twin 24k gold center racing stripes
  [-0.14, 0.14].forEach((gx) => {
    const sF = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 1.1), goldPaint);
    sF.position.set(gx, 0.74, -1.42);
    sF.rotation.x = 0.16;
    leanPivot.add(sF);
    const sR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.9), goldPaint);
    sR.position.set(gx, 0.92, 1.56);
    sR.rotation.x = -0.1;
    leanPivot.add(sR);
  });

  // Gold side aero skirts & dramatic side intake blades
  [-1.02, 1.02].forEach((sx) => {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.52), goldPaint);
    skirt.position.set(sx, 0.23, 0);
    leanPivot.add(skirt);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.68), goldPaint);
    blade.position.set(sx > 0 ? 0.98 : -0.98, 0.62, 0.42);
    leanPivot.add(blade);
  });

  // Swan-neck carbon & gold GT rear wing
  [-0.58, 0.58].forEach((px) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.22), goldPaint);
    strut.position.set(px, 1.06, 1.84);
    strut.rotation.x = -0.2;
    leanPivot.add(strut);
  });
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.07, 0.38), obsidianPaint);
  wing.position.set(0, 1.26, 1.9);
  wing.rotation.x = 0.1;
  wing.castShadow = true;
  leanPivot.add(wing);
  [-1.01, 1.01].forEach((ex) => {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.42), goldPaint);
    ep.position.set(ex, 1.24, 1.9);
    leanPivot.add(ep);
  });

  // Front gold splitter & cyan LED eyes
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.07, 0.28), goldPaint);
  splitter.position.set(0, 0.21, -2.18);
  leanPivot.add(splitter);
  [-0.68, 0.68].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), cyanLed);
    hl.position.set(hx, 0.46, -2.2);
    leanPivot.add(hl);
  });

  // Signature twin-layer rear LED bar + cyan diffuser glow
  const tailRed = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.09, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xff1e42, emissive: 0xef4444, emissiveIntensity: 2.4 })
  );
  tailRed.position.set(0, 0.72, 2.18);
  leanPivot.add(tailRed);
  const exhaustGlow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.08), cyanLed);
  exhaustGlow.position.set(0, 0.38, 2.18);
  leanPivot.add(exhaustGlow);

  const ugGeo = new THREE.PlaneGeometry(2.28, 4.35);
  ugGeo.rotateX(-Math.PI / 2);
  const underglow = new THREE.Mesh(
    ugGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  underglow.position.y = 0.04;
  underglow.visible = false;
  root.add(underglow);

  const sirenBeacon = makeSirenRing(1.48, 1.96);
  root.add(sirenBeacon);

  (root.userData as AnimatedActorUserData) = { wheels, leanPivot, sirenBeacon, underglow };
  return root;
}
