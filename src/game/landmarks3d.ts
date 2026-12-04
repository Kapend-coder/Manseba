import * as THREE from 'three';
import { ProceduralTextureSet } from './textures3d';

const signTextureCache = new Map<string, THREE.CanvasTexture>();

interface SignSpec {
  key: string;
  bg: string;
  ribbonBg: string;
  ribbonText: string;
  ribbonColor: string;
  title: string;
  titleColor: string;
  subtitle: string;
  subtitleColor: string;
  borderColor: string;
  icon?: 'cross' | 'gear' | 'hanger' | 'home';
}

function getOrCreateSignTexture(spec: SignSpec): THREE.CanvasTexture {
  const existing = signTextureCache.get(spec.key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 440;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Rich dark or branded background
    ctx.fillStyle = spec.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle vertical sheen gradient
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, 'rgba(255,255,255,0.10)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Outer frame border
    ctx.strokeStyle = spec.borderColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    // Top ribbon bar
    ctx.fillStyle = spec.ribbonBg;
    ctx.fillRect(20, 20, canvas.width - 40, 102);

    // Ribbon text
    ctx.fillStyle = spec.ribbonColor;
    ctx.font = '900 44px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.ribbonText, canvas.width / 2, 72, canvas.width - 90);

    // Optional left medical cross badge for pharmacy
    if (spec.icon === 'cross') {
      const cx = 108;
      const cy = 248;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(cx - 14, cy - 38, 28, 76);
      ctx.fillRect(cx - 38, cy - 14, 76, 28);
    }

    // Main title (auto-scaled to fit cleanly with maxWidth)
    const textCenterX = spec.icon === 'cross' ? canvas.width / 2 + 48 : canvas.width / 2;
    const textMaxW = spec.icon === 'cross' ? canvas.width - 220 : canvas.width - 90;

    ctx.fillStyle = spec.titleColor;
    ctx.font = '900 76px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.fillText(spec.title, textCenterX, 232, textMaxW);

    // Subtitle
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = spec.subtitleColor;
    ctx.font = '700 42px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText(spec.subtitle, textCenterX, 344, textMaxW);

    // Bottom accent rule
    ctx.fillStyle = spec.borderColor;
    ctx.fillRect(140, 392, canvas.width - 280, 7);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  signTextureCache.set(spec.key, tex);
  return tex;
}

/**
 * Adds a crisp, luminous angled roadside signpost facing the approaching player (+Z)
 * so the custom name is immediately readable at driving speed, day and night.
 */
function addRoadsideSignpost(
  root: THREE.Group,
  inwardDir: number,
  tex: THREE.CanvasTexture,
  frameHex: number,
  boardW = 4.9,
  boardH = 2.15,
  postH = 3.9,
  zOffset = 2.2
): void {
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.72,
    roughness: 0.35,
  });

  const postX = inwardDir * 1.45;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, postH, 8), poleMat);
  pole.position.set(postX, postH * 0.5, zOffset);
  pole.castShadow = true;
  root.add(pole);

  const boardGroup = new THREE.Group();
  boardGroup.position.set(postX + inwardDir * 0.25, postH + boardH * 0.34, zOffset);
  // Positive Y rotation turns the +Z normal inward toward road center for left-side signs
  boardGroup.rotation.y = inwardDir * 0.30;
  root.add(boardGroup);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.18, boardH + 0.18, 0.2),
    new THREE.MeshStandardMaterial({ color: frameHex, roughness: 0.42, metalness: 0.45 })
  );
  frame.castShadow = true;
  boardGroup.add(frame);

  const faceMat = new THREE.MeshBasicMaterial({
    map: tex,
    toneMapped: false,
  });
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), faceMat);
  frontFace.position.set(0, 0, 0.16);
  boardGroup.add(frontFace);

  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), faceMat);
  backFace.position.set(0, 0, -0.16);
  backFace.rotation.y = Math.PI;
  boardGroup.add(backFace);
}

/** 1. Résidence Famille KALEND NGUZ Jean-Claude (route de Kolwezi) */
export function buildResidenceKalend3D(
  side: 'left' | 'right',
  textures: ProceduralTextureSet
): THREE.Group {
  const root = new THREE.Group();
  const inwardDir = side === 'left' ? 1 : -1;

  const signTex = getOrCreateSignTexture({
    key: 'residence_kalend',
    bg: '#13213c',
    ribbonBg: '#facc15',
    ribbonText: 'RÉSIDENCE · KOLWEZI',
    ribbonColor: '#0f172a',
    title: 'Famille KALEND NGUZ',
    titleColor: '#ffffff',
    subtitle: 'Jean-Claude',
    subtitleColor: '#fde047',
    borderColor: '#facc15',
  });

  // Ground floor villa body (warm ivory plaster)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5ead8, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTinMap,
    color: 0x881337,
    roughness: 0.48,
    metalness: 0.35,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a5f,
    roughness: 0.15,
    metalness: 0.25,
    clearcoat: 0.9,
  });

  const groundBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.2, 7.6), wallMat);
  groundBody.position.set(-inwardDir * 2.55, 1.6, 0);
  groundBody.castShadow = true;
  groundBody.receiveShadow = true;
  root.add(groundBody);

  // Upper floor (modern R+1 residence)
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.75, 6.8), wallMat);
  upperBody.position.set(-inwardDir * 2.75, 4.55, 0);
  upperBody.castShadow = true;
  upperBody.receiveShadow = true;
  root.add(upperBody);

  // Decorative stone/terracotta horizontal band
  const band = new THREE.Mesh(new THREE.BoxGeometry(5.95, 0.28, 7.75), trimMat);
  band.position.set(-inwardDir * 2.55, 3.2, 0);
  root.add(band);

  // Upper balcony deck & dark iron railing
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 4.6), wallMat);
  balcony.position.set(-inwardDir * 0.1, 3.2, 0);
  root.add(balcony);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.3 });
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.55), railMat);
  topRail.position.set(inwardDir * 0.55, 4.05, 0);
  root.add(topRail);
  [-2.1, -1.05, 0, 1.05, 2.1].forEach((rz) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.06), railMat);
    bar.position.set(inwardDir * 0.55, 3.65, rz);
    root.add(bar);
  });

  // Grand pitched hip roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 1.9, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(0.92, 1, 1.18);
  roof.position.set(-inwardDir * 2.75, 6.85, 0);
  roof.castShadow = true;
  root.add(roof);

  // Windows (ground & upper)
  [-2.2, 0, 2.2].forEach((wz) => {
    const winUp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 1.15), glassMat);
    winUp.position.set(-inwardDir * 0.12, 4.6, wz);
    root.add(winUp);
    if (wz !== 0) {
      const winLow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 1.25), glassMat);
      winLow.position.set(inwardDir * 0.36, 1.75, wz);
      root.add(winLow);
    }
  });

  // White veranda columns
  [-2.1, 2.1].forEach((cz) => {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.19, 3.1, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
    );
    col.position.set(inwardDir * 0.45, 1.55, cz);
    root.add(col);
  });

  // Compound perimeter wall (parpaing crépi + pilastres) & Prestige black/gold gate
  const fenceMat = new THREE.MeshStandardMaterial({
    map: textures.parpaingMap,
    color: 0xe7e5e4,
    roughness: 0.88,
  });
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.05, 2.65), fenceMat);
  wallLeft.position.set(inwardDir * 1.4, 1.02, -2.65);
  wallLeft.castShadow = true;
  root.add(wallLeft);

  const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.05, 2.65), fenceMat);
  wallRight.position.set(inwardDir * 1.4, 1.02, 2.65);
  wallRight.castShadow = true;
  root.add(wallRight);

  // Gate pillars with warm glowing globe lamps
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfacc15,
    emissiveIntensity: 1.1,
  });
  [-1.32, 1.32].forEach((pz) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 2.45, 0.52), trimMat);
    pillar.position.set(inwardDir * 1.4, 1.22, pz);
    root.add(pillar);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), globeMat);
    globe.position.set(inwardDir * 1.4, 2.62, pz);
    root.add(globe);
  });

  // Black & gold steel gate
  const gate = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 2.05, 2.45),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.72, roughness: 0.32 })
  );
  gate.position.set(inwardDir * 1.4, 1.02, 0);
  root.add(gate);

  const gateGoldBand = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.16, 2.35),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.3 })
  );
  gateGoldBand.position.set(inwardDir * 1.4, 1.42, 0);
  root.add(gateGoldBand);

  // Facade plaque facing the road directly on the front wall
  const facadeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.8),
    new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })
  );
  facadeSign.position.set(inwardDir * 0.42, 3.25, 0);
  facadeSign.rotation.y = inwardDir > 0 ? Math.PI / 2 : -Math.PI / 2;
  root.add(facadeSign);

  // Crisp angled roadside plaque facing approaching player (+Z)
  addRoadsideSignpost(root, inwardDir, signTex, 0xfacc15, 5.2, 2.25, 2.75, 2.5);

  return root;
}

/** 2. Pharmacie Joël MUKATSHILAND */
export function buildPharmacyJoel3D(
  side: 'left' | 'right',
  textures: ProceduralTextureSet
): THREE.Group {
  const root = new THREE.Group();
  const inwardDir = side === 'left' ? 1 : -1;

  const signTex = getOrCreateSignTexture({
    key: 'pharmacy_joel',
    bg: '#064e3b',
    ribbonBg: '#ffffff',
    ribbonText: 'PHARMACIE · 24H/24',
    ribbonColor: '#15803d',
    title: 'Joël MUKATSHILAND',
    titleColor: '#ffffff',
    subtitle: 'Santé & Produits Médicaux',
    subtitleColor: '#86efac',
    borderColor: '#22c55e',
    icon: 'cross',
  });

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 });
  const glowGreenMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.0, 4.4, 6.2), whiteMat);
  body.position.set(-inwardDir * 1.55, 2.2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  // Sloped roof + clean green fascia parapet
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 0.18, 6.5),
    new THREE.MeshStandardMaterial({
      map: textures.roofTinMap,
      color: 0x475569,
      roughness: 0.5,
      metalness: 0.5,
    })
  );
  roof.position.set(-inwardDir * 1.5, 4.48, 0);
  root.add(roof);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 6.26), greenMat);
  parapet.position.set(inwardDir * 0.98, 4.15, 0);
  root.add(parapet);

  // Illuminated glass storefront
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.1, 4.2),
    new THREE.MeshStandardMaterial({
      color: 0xdcfce7,
      emissive: 0x86efac,
      emissiveIntensity: 0.25,
      roughness: 0.18,
    })
  );
  glass.position.set(inwardDir * 0.96, 1.35, 0);
  root.add(glass);

  // Green & white awning
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 5.8), greenMat);
  awning.position.set(inwardDir * 1.6, 2.75, 0);
  awning.rotation.z = inwardDir * -0.22;
  awning.castShadow = true;
  root.add(awning);

  // Iconic luminous 3D green cross mounted on side facing approaching drivers (+Z)
  const crossGroup = new THREE.Group();
  crossGroup.position.set(inwardDir * 1.45, 5.45, 0);
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.35, 0.22), glowGreenMat);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.36, 0.22), glowGreenMat);
  crossGroup.add(vBar, hBar);
  root.add(crossGroup);

  // Facade signboard
  const facadeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.55),
    new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })
  );
  facadeSign.position.set(inwardDir * 1.18, 3.85, 0);
  facadeSign.rotation.y = inwardDir > 0 ? Math.PI / 2 : -Math.PI / 2;
  root.add(facadeSign);

  // Crisp angled roadside signpost facing driver (+Z)
  addRoadsideSignpost(root, inwardDir, signTex, 0x22c55e, 5.1, 2.2, 2.7, 2.3);

  return root;
}

/** 3. Boutique d'habillement Fabrice MUZANG */
export function buildBoutiqueFabrice3D(
  side: 'left' | 'right',
  textures: ProceduralTextureSet
): THREE.Group {
  const root = new THREE.Group();
  const inwardDir = side === 'left' ? 1 : -1;

  const signTex = getOrCreateSignTexture({
    key: 'boutique_fabrice',
    bg: '#1e1b4b',
    ribbonBg: '#f59e0b',
    ribbonText: "BOUTIQUE D'HABILLEMENT",
    ribbonColor: '#0f172a',
    title: 'Fabrice MUZANG',
    titleColor: '#ffffff',
    subtitle: 'Mode · Prêt-à-porter · Style',
    subtitleColor: '#fde68a',
    borderColor: '#f59e0b',
  });

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.52 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.6,
    roughness: 0.32,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.0, 4.35, 6.2), wallMat);
  body.position.set(-inwardDir * 1.55, 2.17, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(5.35, 0.16, 6.45),
    new THREE.MeshStandardMaterial({
      map: textures.roofTinMap,
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.45,
    })
  );
  roof.position.set(-inwardDir * 1.5, 4.42, 0);
  root.add(roof);

  // Warm illuminated display showcase window
  const showcase = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 2.25, 4.6),
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.3,
      roughness: 0.16,
    })
  );
  showcase.position.set(inwardDir * 0.96, 1.38, 0);
  root.add(showcase);

  // Stylized colorful mannequins behind glass
  const outfitColors = [0xe11d48, 0x0284c7, 0xfacc15];
  [-1.4, 0, 1.4].forEach((mz, idx) => {
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.24, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: outfitColors[idx], roughness: 0.55 })
    );
    torso.position.set(inwardDir * 1.07, 1.08, mz);
    root.add(torso);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    head.position.set(inwardDir * 1.07, 1.76, mz);
    root.add(head);
  });

  // Chic burgundy awning with gold trim
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 5.8), accentMat);
  awning.position.set(inwardDir * 1.62, 2.76, 0);
  awning.rotation.z = inwardDir * -0.24;
  awning.castShadow = true;
  root.add(awning);

  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 5.84), goldMat);
  goldTrim.position.set(inwardDir * 2.38, 2.58, 0);
  root.add(goldTrim);

  // Facade signboard
  const facadeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.5),
    new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })
  );
  facadeSign.position.set(inwardDir * 1.06, 3.68, 0);
  facadeSign.rotation.y = inwardDir > 0 ? Math.PI / 2 : -Math.PI / 2;
  root.add(facadeSign);

  // Angled roadside signpost
  addRoadsideSignpost(root, inwardDir, signTex, 0xf59e0b, 5.1, 2.2, 2.7, 2.3);

  return root;
}

/** 4. Atelier Électromécanicien MUJING IRUNG */
export function buildAtelierMujing3D(
  side: 'left' | 'right',
  textures: ProceduralTextureSet
): THREE.Group {
  const root = new THREE.Group();
  const inwardDir = side === 'left' ? 1 : -1;

  const signTex = getOrCreateSignTexture({
    key: 'atelier_mujing',
    bg: '#0c2444',
    ribbonBg: '#facc15',
    ribbonText: 'ATELIER ÉLECTROMÉCANICIEN',
    ribbonColor: '#0f172a',
    title: 'MUJING IRUNG',
    titleColor: '#ffffff',
    subtitle: 'Électricité · Mécanique · Dépannage',
    subtitleColor: '#7dd3fc',
    borderColor: '#38bdf8',
  });

  const steelBlueMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.62 });
  const safetyYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  const garageDoorMat = new THREE.MeshStandardMaterial({
    map: textures.roofTinMap,
    color: 0x94a3b8,
    metalness: 0.55,
    roughness: 0.42,
  });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(5.4, 4.45, 6.8), steelBlueMat);
  hall.position.set(-inwardDir * 1.75, 2.22, 0);
  hall.castShadow = true;
  hall.receiveShadow = true;
  root.add(hall);

  // Yellow safety stripe near base
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.48, 0.34, 6.88), safetyYellowMat);
  stripe.position.set(-inwardDir * 1.75, 0.65, 0);
  root.add(stripe);

  // Industrial corrugated roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 7.2), garageDoorMat);
  roof.position.set(-inwardDir * 1.55, 4.55, 0);
  roof.rotation.z = inwardDir * -0.1;
  roof.castShadow = true;
  root.add(roof);

  // Wide rolling garage bay door
  const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.65, 3.8), garageDoorMat);
  bayDoor.position.set(inwardDir * 0.98, 1.32, -0.35);
  root.add(bayDoor);

  // Outdoor workbench / industrial generator & cable drum prop
  const generator = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.9, 1.25),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.3 })
  );
  generator.position.set(inwardDir * 1.55, 0.45, -2.2);
  generator.castShadow = true;
  root.add(generator);

  const cableDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.5, 12),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
  );
  cableDrum.rotation.z = Math.PI / 2;
  cableDrum.position.set(inwardDir * 1.5, 0.42, 1.9);
  root.add(cableDrum);

  // Facade signboard
  const facadeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.5),
    new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })
  );
  facadeSign.position.set(inwardDir * 1.06, 3.65, 0);
  facadeSign.rotation.y = inwardDir > 0 ? Math.PI / 2 : -Math.PI / 2;
  root.add(facadeSign);

  // Angled roadside signpost
  addRoadsideSignpost(root, inwardDir, signTex, 0x38bdf8, 5.1, 2.2, 2.7, 2.4);

  return root;
}
